import { coordinate, inbox } from "../listings/coordination";
import {
  notifications,
  markNotification,
  notifyConversation,
  notifyListing,
  notifyAnnouncement,
  historyQuery,
  notificationEligible,
} from "./notifications";
import { changeDevice, deviceAction, drainPush, vapid } from "./push-delivery";
import { waitUntil } from "@vercel/functions";
import { randomUUID } from "node:crypto";
import {
  invitationShareToken,
  invitationTokenDigest,
} from "./invitation-share";
import { isCoordination } from "../listings/coordination.schema";
import { activeHold } from "../listings/handover";
import {
  saveComposeDraft,
  archiveComposeDraft,
  composeDraftDetails,
} from "../listings/compose-drafts";
import { savedItems, setSavedItem } from "../listings/saved-items";
import { disputeQueue, reviewDispute } from "../listings/deal-exceptions";
import { browse, catalog, globalMarketplaceAccess } from "../listings/catalog";
import { activeSeller } from "../listings/seller-access";
import { passwordStaffEnabled } from "../identity/staff-passkeys";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type { PoolClient } from "pg";
import { imageBytes } from "../listings/media";
import { videoBytes } from "../listings/video";
import {
  administratorDirectory,
  communityData,
  changeCommunity,
} from "./community-data";
import { z } from "zod";
import { RegistrationService } from "../identity/registration.service";
import { digest, sessionHash } from "../identity/login.service";
import { commands, Command } from "./operations.schema";

interface Actor {
  id: string;
  session: string;
  csrf: string;
  platform: boolean;
  grants: string[];
  resident: string | null;
}
const deny = () => new ForbiddenException("Access restricted.");
const canManage = (actor: Actor, scope: string) =>
  actor.platform || actor.grants.includes(scope);
const conflict = () =>
  new ConflictException("The record has changed. Refresh and try again.");
@Injectable()
export class OperationsService {
  constructor(private readonly registration: RegistrationService) {}
  async publicListings() {
    const { rows } = await this.registration.db.query(
      `SELECT l.id,l.title,l.condition,l.price_type,l.price_amount::text,c.name AS category
       FROM listings l
       JOIN categories c ON c.id=l.category_id AND c.community_id=l.community_id
       JOIN communities cm ON cm.id=l.community_id
       WHERE l.status='PUBLISHED' AND c.status='ACTIVE' AND cm.status='ACTIVE'
         AND ${globalMarketplaceAccess}
       ORDER BY l.created_at DESC,l.id DESC LIMIT 20`,
    );
    return { items: rows };
  }
  private async transaction<T>(callback: (db: PoolClient) => Promise<T>) {
    const db = await this.registration.db.connect();
    try {
      await db.query("BEGIN");
      const result = await callback(db);
      await db.query("COMMIT");
      return result;
    } catch (e) {
      await db.query("ROLLBACK");
      if ((e as { code?: string }).code === "23505")
        throw new ConflictException("This record already exists.");
      throw e;
    } finally {
      db.release();
    }
  }
  private async actor(db: PoolClient, cookie: string): Promise<Actor> {
    const {
      rows: [s],
    } = await db.query(
      `SELECT u.id,s.id AS session,s.csrf_token,s.auth_method,s.community_id FROM sessions s JOIN users u ON u.id=s.user_id
 WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() AND u.status='ACTIVE' FOR SHARE OF s,u`,
      [sessionHash(cookie)],
    );
    if (!s) throw new UnauthorizedException();
    const roles = await db.query(
      "SELECT role_code,community_id FROM user_role_assignments WHERE user_id=$1 AND revoked_at IS NULL AND suspended_at IS NULL FOR SHARE",
      [s.id],
    );
    const staff = s.auth_method === "PASSKEY" || passwordStaffEnabled();
    const memberships = await db.query(
      "SELECT m.community_id FROM community_memberships m JOIN communities c ON c.id=m.community_id WHERE m.user_id=$1 AND m.community_id=$2 AND m.status='APPROVED' AND c.status='ACTIVE' FOR SHARE OF m,c",
      [s.id, s.community_id],
    );
    return {
      id: s.id,
      session: s.session,
      csrf: s.csrf_token,
      resident: memberships.rows[0]?.community_id ?? null,
      platform: staff && roles.rows.some((r) => r.role_code === "SUPER_ADMIN"),
      grants: staff
        ? roles.rows
            .filter((r) => r.role_code === "COMMUNITY_ADMIN")
            .map((r) => r.community_id)
        : [],
    };
  }
  async shareInvitation(cookie: string, id: string) {
    if (!z.uuid().safeParse(id).success)
      throw new BadRequestException("Invalid invitation.");
    return this.transaction(async (db) => {
      const actor = await this.actor(db, cookie);
      const {
        rows: [invite],
      } = await db.query(
        `SELECT i.id,i.token_hash,i.expires_at,i.max_uses,i.use_count
        FROM invitations i JOIN communities c ON c.id=i.community_id
        WHERE i.id=$1 AND ($3::boolean OR i.community_id=ANY($2::uuid[])) AND c.status='ACTIVE'
          AND i.kind='RESIDENT' AND i.revoked_at IS NULL AND i.expires_at>now() AND i.use_count<i.max_uses`,
        [id, actor.grants, actor.platform],
      );
      if (!invite) throw deny();
      const token = invitationShareToken(id);
      if (!token || invitationTokenDigest(token) !== invite.token_hash)
        throw new ConflictException(
          "This link cannot be reopened. Create a new invitation to share.",
        );
      return {
        token,
        expiresAt: invite.expires_at,
        maxUses: invite.max_uses,
        useCount: invite.use_count,
      };
    });
  }
  async notifications(
    cookie: string,
    raw: {
      community?: string;
      open?: string;
      kind?: string;
      tab?: string;
      before?: string;
      beforeId?: string;
    } = {},
  ) {
    const query = historyQuery.safeParse(raw);
    if (
      !query.success ||
      (raw.community !== undefined &&
        !z.uuid().safeParse(raw.community).success) ||
      (raw.open !== undefined && !z.uuid().safeParse(raw.open).success)
    )
      throw new BadRequestException("Invalid notification filters.");
    return this.transaction(async (db) => {
      const actor = await this.actor(db, cookie);
      const scope = raw.community ?? actor.resident;
      if (raw.open) {
        const {
          rows: [event],
        } = await db.query(
          `SELECT e.id,e.kind,e.target,e.community_id FROM notification_events e
           WHERE e.user_id=$1 AND e.id=$2 AND e.deleted_at IS NULL AND ${notificationEligible}
           AND (e.community_id=$3 OR $4::boolean OR e.community_id=ANY($5::uuid[]))`,
          [actor.id, raw.open, actor.resident, actor.platform, actor.grants],
        );
        if (!event) throw deny();
        return { event, staff: actor.resident !== event.community_id };
      }
      if (!scope || (actor.resident !== scope && !canManage(actor, scope)))
        throw deny();
      return {
        ...(await notifications(
          db,
          scope,
          actor.id,
          query.data,
          actor.session,
        )),
        publicKey: vapid()?.publicKey ?? null,
      };
    });
  }
  async notificationDevice(cookie: string, csrf: string, raw: unknown) {
    const parsed = deviceAction.safeParse(raw);
    if (!parsed.success)
      throw new BadRequestException("Invalid push subscription settings.");
    return this.transaction(async (db) => {
      const actor = await this.actor(db, cookie);
      if (!csrf || actor.csrf !== csrf) throw deny();
      if (parsed.data.action === "enable" && !vapid())
        throw new ConflictException("Push notifications are not configured.");
      if (parsed.data.action === "enable") {
        await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
          "push:" + actor.id,
        ]);
        const live = await db.query(
          "SELECT count(*)::int AS total FROM push_subscriptions p JOIN sessions s ON s.id=p.session_id WHERE p.user_id=$1 AND p.endpoint<>$2 AND p.disabled_at IS NULL AND s.revoked_at IS NULL AND s.expires_at>now()",
          [actor.id, parsed.data.endpoint],
        );
        if (live.rows[0].total >= 20)
          throw new ConflictException(
            "Remove a registered device before adding another.",
          );
      }
      const id = await changeDevice(db, actor.id, actor.session, parsed.data);
      if (!id) throw deny();
      return { id };
    });
  }
  deliverNotifications() {
    return drainPush(this.registration.db, true);
  }
  async conversations(cookie: string, requested?: string) {
    if (requested !== undefined && !z.uuid().safeParse(requested).success)
      throw new BadRequestException("Invalid community.");
    return this.transaction(async (db) => {
      const actor = await this.actor(db, cookie);
      const scope = requested ?? actor.resident;
      if (!scope || (actor.resident !== scope && !canManage(actor, scope)))
        throw deny();
      if (
        !(
          await db.query(
            "SELECT FROM communities WHERE id=$1 AND status='ACTIVE' FOR SHARE",
            [scope],
          )
        ).rowCount
      )
        throw deny();
      return inbox(db, scope, actor.id, actor.resident !== scope);
    });
  }
  async disputes(cookie: string, id?: string) {
    if (id !== undefined && !z.uuid().safeParse(id).success)
      throw new BadRequestException("Invalid case reference.");
    return this.transaction(async (db) => {
      const actor = await this.actor(db, cookie);
      if (!actor.platform && !actor.grants.length) throw deny();
      const cases = await disputeQueue(db, actor, id);
      if (id && !cases.length) throw deny();
      return {
        cases,
        csrf: actor.csrf,
        platform: actor.platform,
        grants: actor.grants,
      };
    });
  }
  async view(cookie: string, mode: string, requested?: string) {
    return this.transaction(async (db) => {
      const a = await this.actor(db, cookie);
      const admin = mode === "admin";
      if (admin ? !a.platform && !a.grants.length : !a.resident) throw deny();
      const communities = (
        await db.query(
          "SELECT id,name,slug,city,status,version,encode(cover_photo,'base64') AS cover FROM communities WHERE (status='ACTIVE' OR (status='DRAFT' AND $3::boolean)) AND ($1::boolean OR id=ANY($2::uuid[])) ORDER BY name,id",
          [admin && a.platform, admin ? a.grants : [a.resident], admin],
        )
      ).rows;
      const scope =
        requested ??
        (admin
          ? communities.find(
              (c) =>
                c.status === "ACTIVE" &&
                (a.platform || a.grants.includes(c.id)),
            )?.id
          : a.resident);
      const profile = (
        await db.query(
          "SELECT name,avatar_version AS version,encode(avatar,'base64') AS avatar FROM users WHERE id=$1",
          [a.id],
        )
      ).rows[0];
      const canBuy = !!scope && a.resident === scope;
      const canPost =
        canBuy ||
        !!(
          admin &&
          scope &&
          canManage(a, scope) &&
          communities.some((c) => c.id === scope && c.status === "ACTIVE")
        );
      const base = {
        profile,
        canPost,
        canBuy,
        csrf: a.csrf,
        platform: a.platform,
        communities: communities.map((c) => ({
          ...c,
          canManage: admin && (a.platform || a.grants.includes(c.id)),
        })),
        scope: scope ?? null,
      };
      if (!scope)
        return {
          ...base,
          members: [],
          categories: [],
          items: [],
          ...(admin
            ? {
                administrators: await administratorDirectory(
                  db,
                  a.id,
                  null,
                  a.platform,
                ),
              }
            : {}),
        };
      if (
        !z.uuid().safeParse(scope).success ||
        !communities.some((c) => c.id === scope) ||
        (admin
          ? !a.platform && !a.grants.includes(scope)
          : a.resident !== scope)
      )
        throw deny();
      const members = admin
        ? (
            await db.query(
              `SELECT m.id,m.version,u.name,m.building,m.unit,m.status,m.resident_type,encode(u.avatar,'base64') AS avatar,
                (SELECT s.created_at FROM sessions s WHERE s.user_id=u.id ORDER BY s.created_at DESC LIMIT 1) AS last_login
               FROM community_memberships m JOIN users u ON u.id=m.user_id WHERE m.community_id=$1
               ORDER BY (m.status='PENDING') DESC,m.created_at DESC LIMIT 100`,
              [scope],
            )
          ).rows
        : [];
      const categories = (
        await db.query(
          "SELECT id,name,status,version FROM categories WHERE community_id=$1 AND (status='ACTIVE' OR (status='PENDING' AND ($2 OR suggested_by=$3))) ORDER BY name",
          [scope, admin, a.id],
        )
      ).rows;
      const items = (
        await db.query(
          `SELECT l.id,l.title,l.description,l.condition,l.price_type,l.price_amount,l.status,l.version,l.available_from,l.available_until,l.collect_by,EXISTS(SELECT FROM listing_reservations h WHERE h.listing_id=l.id AND h.status='ACTIVE' AND ${activeHold}) AS reserved,cat.name AS category,(SELECT json_agg(json_build_object('id',f.id,'type',f.content_type) ORDER BY f.position) FROM listing_media f WHERE f.listing_id=l.id AND f.version=l.version) AS media
 FROM listings l JOIN categories cat ON cat.id=l.category_id AND cat.community_id=l.community_id AND cat.status='ACTIVE'
 JOIN listing_media m ON m.listing_id=l.id AND m.version=l.version AND m.position=0
 WHERE l.community_id=$1 AND (l.status='PUBLISHED' OR ($2 AND l.status='PENDING_REVIEW'))
 ORDER BY l.created_at DESC,l.id LIMIT 30`,
          [scope, admin],
        )
      ).rows;
      return {
        ...base,
        members,
        categories,
        items,
        mine: canPost
          ? (
              await db.query(
                `SELECT l.id,l.title,l.description,l.category_id,l.condition,l.status,l.version,l.price_amount,l.price_type,l.moderation_reason,l.available_from,l.available_until,l.collect_by,l.global_marketplace,
                    EXISTS(SELECT FROM listing_reservations h WHERE h.listing_id=l.id AND h.status='ACTIVE' AND ${activeHold}) AS reserved,
                    COALESCE((SELECT json_agg(json_build_object('id',m.id,'type',m.content_type) ORDER BY m.position) FROM listing_media m WHERE m.listing_id=l.id AND m.version=l.version),'[]') AS media
                    FROM listings l WHERE l.community_id=$1 AND l.seller_id=$2 ORDER BY l.created_at DESC,l.id`,
                [scope, a.id],
              )
            ).rows
          : [],
        composeDrafts: canPost
          ? (
              await db.query(
                `SELECT id,version,listing_id,listing_version,fields->>'title' AS title,updated_at
           FROM listing_compose_drafts WHERE owner_id=$1 AND community_id=$2 AND archived_at IS NULL
           ORDER BY updated_at DESC,id`,
                [a.id, scope],
              )
            ).rows
          : [],
        ...(await communityData(db, scope, admin)),
        ...(admin
          ? {
              administrators: await administratorDirectory(
                db,
                a.id,
                scope,
                a.platform,
              ),
            }
          : {}),
      };
    });
  }
  async composeDraft(cookie: string, id?: string, requested?: string) {
    if (
      !z.uuid().safeParse(id).success ||
      (requested !== undefined && !z.uuid().safeParse(requested).success)
    )
      throw new BadRequestException("Invalid draft reference.");
    return this.transaction(async (db) => {
      const actor = await this.actor(db, cookie);
      const scope = requested ?? actor.resident;
      if (
        !scope ||
        !id ||
        (actor.resident !== scope && !canManage(actor, scope))
      )
        throw deny();
      if (
        !(
          await db.query(
            "SELECT FROM communities WHERE id=$1 AND status='ACTIVE' FOR SHARE",
            [scope],
          )
        ).rowCount
      )
        throw deny();
      return composeDraftDetails(db, actor.id, scope, id);
    });
  }
  async catalog(cookie: string, query: unknown) {
    const parsed = browse.safeParse(query);
    if (!parsed.success)
      throw new BadRequestException("Invalid marketplace filters.");
    return this.transaction(async (db) => {
      const a = await this.actor(db, cookie);
      const resident = a.resident === parsed.data.community;
      const allowed =
        parsed.data.audience === "global"
          ? resident
          : resident || a.platform || a.grants.includes(parsed.data.community);
      if (!allowed) throw deny();
      return catalog(db, parsed.data, resident ? a.id : null);
    });
  }
  async favorites(cookie: string, query: unknown) {
    const parsed = z
      .object({ page: z.coerce.number().int().min(1).max(100000).default(1) })
      .strict()
      .safeParse(query);
    if (!parsed.success)
      throw new BadRequestException("Invalid saved items page.");
    return this.transaction(async (db) => {
      const actor = await this.actor(db, cookie);
      if (!actor.resident) throw deny();
      return savedItems(db, actor.id, actor.resident, parsed.data.page);
    });
  }
  async media(cookie: string, id: string) {
    if (!z.uuid().safeParse(id).success) throw deny();
    return this.transaction(async (db) => {
      const a = await this.actor(db, cookie);
      const {
        rows: [file],
      } = await db.query(
        `SELECT m.bytes,m.content_type FROM listing_media m
        JOIN listings l ON l.id=m.listing_id AND l.version=m.version
        JOIN categories cat ON cat.id=l.category_id AND cat.community_id=l.community_id AND cat.status='ACTIVE'
        JOIN communities c ON c.id=l.community_id AND c.status='ACTIVE'
        WHERE m.id=$1 AND (
          (l.status='PUBLISHED' AND ((l.community_id=$2 AND (NOT l.staff_sale OR ${activeSeller})) OR ($2::uuid IS NOT NULL AND ${globalMarketplaceAccess})))
          OR (l.status='DRAFT' AND l.seller_id=$4 AND (l.community_id=$2 OR (l.staff_sale AND ($5::boolean OR l.community_id=ANY($3::uuid[])))))
          OR (l.status IN ('PUBLISHED','PENDING_REVIEW') AND ($5::boolean OR l.community_id=ANY($3::uuid[])))
        )`,
        [id, a.resident, a.grants, a.id, a.platform],
      );
      if (!file) throw deny();
      return file;
    });
  }
  async execute(cookie: string, csrf: string, key: string, body: unknown) {
    const parsed = commands.safeParse(body);
    if (!parsed.success || !z.uuid().safeParse(key).success)
      throw new BadRequestException("Check the fields and try again.");
    const cmd = parsed.data;
    const completed = await this.transaction(async (db) => {
      const a = await this.actor(db, cookie);
      if (!csrf || a.csrf !== csrf) throw deny();
      const scope =
        cmd.operation === "avatar"
          ? "profile"
          : "communityId" in cmd
            ? (cmd.communityId ?? "platform")
            : "platform";
      if (cmd.operation === "community") {
        if (!a.platform) throw deny();
      } else if (
        cmd.operation === "invite-admin" &&
        cmd.role === "SUPER_ADMIN"
      ) {
        if (!a.platform) throw deny();
      } else if (cmd.operation !== "avatar") {
        const resident =
          cmd.operation === "start-chat" || cmd.operation === "set-saved-item";
        const seller =
          isCoordination(cmd) ||
          cmd.operation === "read-notification" ||
          cmd.operation === "notification-state" ||
          cmd.operation === "notification-settings" ||
          cmd.operation === "suggest" ||
          cmd.operation === "submit" ||
          cmd.operation === "save-compose-draft" ||
          cmd.operation === "archive-compose-draft" ||
          cmd.operation === "edit-listing" ||
          cmd.operation === "submit-draft" ||
          cmd.operation === "retire-post";
        if (cmd.operation === "activate-community" && !a.platform) throw deny();
        if (
          resident
            ? a.resident !== scope
            : !canManage(a, scope) && (!seller || a.resident !== scope)
        )
          throw deny();
        const active = await db.query(
          "SELECT id FROM communities WHERE id=$1 AND (status='ACTIVE' OR ($2::boolean AND status='DRAFT')) " +
            (cmd.operation === "community-settings" ||
            cmd.operation === "activate-community"
              ? "FOR UPDATE"
              : "FOR SHARE"),
          [
            scope,
            cmd.operation === "community-settings" ||
              cmd.operation === "activate-community",
          ],
        );
        if (!active.rowCount) throw deny();
      }
      await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
        a.id + key,
      ]);
      const receipt = [a.id, scope, cmd.operation, key];
      const signature = digest(JSON.stringify(cmd));
      const {
        rows: [prior],
      } = await db.query(
        "SELECT request_hash,result FROM command_receipts WHERE actor_id=$1 AND scope=$2 AND operation=$3 AND request_key=$4",
        receipt,
      );
      if (prior) {
        if (prior.request_hash !== signature) throw conflict();
        return prior.result;
      }
      const id = await this.apply(db, a, cmd);
      if (
        cmd.operation === "announce" ||
        cmd.operation === "announcement-status"
      )
        await notifyAnnouncement(db, id);
      if (
        [
          "submit",
          "submit-draft",
          "edit-listing",
          "publish",
          "reject-post",
        ].includes(cmd.operation)
      )
        await notifyListing(db, id);
      if (cmd.operation === "approve-member")
        await db.query(
          `INSERT INTO notification_events(community_id,user_id,kind,target,event_key)
         SELECT community_id,user_id,'membership',id,'membership-approved:'||id||':'||version FROM community_memberships WHERE id=$1 ON CONFLICT DO NOTHING`,
          [id],
        );
      if (
        cmd.operation === "open-handover-dispute" ||
        (cmd.operation === "review-handover-dispute" &&
          cmd.decision === "ESCALATE")
      )
        await db.query(
          `INSERT INTO notification_events(community_id,user_id,kind,target,event_key)
         SELECT t.community_id,r.user_id,'escalation',h.id,'deal:'||h.id||':'||d.status
         FROM listing_deal_disputes d JOIN listing_reservations h ON h.id=d.reservation_id JOIN listing_conversations t ON t.id=h.conversation_id
         JOIN user_role_assignments r ON ((d.status='OPEN' AND r.role_code='COMMUNITY_ADMIN' AND r.community_id=t.community_id) OR (d.status='ESCALATED' AND r.role_code='SUPER_ADMIN'))
         WHERE h.id=$1 AND r.revoked_at IS NULL AND r.suspended_at IS NULL AND r.user_id NOT IN(t.buyer_id,t.seller_id)
         ON CONFLICT DO NOTHING`,
          [id],
        );
      await db.query(
        "INSERT INTO audit_logs(actor_id,community_id,action,resource_id) VALUES($1,$2,$3,$4)",
        [
          a.id,
          cmd.operation === "community"
            ? id
            : ["profile", "platform"].includes(scope)
              ? null
              : scope,
          cmd.operation,
          id,
        ],
      );
      const result = {
        id,
        ...(cmd.operation === "save-compose-draft"
          ? { version: cmd.version + 1 }
          : {}),
        ...(cmd.operation === "invite-admin"
          ? {
              invitationIssued: !!(
                await db.query(
                  "SELECT FROM invitations WHERE id=$1 AND kind='STAFF'",
                  [id],
                )
              ).rowCount,
            }
          : {}),
      };
      await db.query("INSERT INTO command_receipts VALUES($1,$2,$3,$4,$5,$6)", [
        ...receipt,
        signature,
        result,
      ]);
      return result;
    });
    if (
      vapid() &&
      (isCoordination(cmd) ||
        [
          "announce",
          "announcement-status",
          "submit",
          "submit-draft",
          "edit-listing",
          "publish",
          "reject-post",
          "approve-member",
          "review-handover-dispute",
        ].includes(cmd.operation))
    ) {
      const dispatch = drainPush(this.registration.db).catch(() => {
        console.warn("Scheduled Web Push delivery must retry.");
      });
      if (process.env.VERCEL) waitUntil(dispatch);
    }
    return completed;
  }
  private async apply(db: PoolClient, a: Actor, cmd: Command): Promise<string> {
    if (isCoordination(cmd)) {
      const id = await coordinate(
        db,
        a.id,
        cmd,
        a.resident !== cmd.communityId,
      );
      if (cmd.operation !== "start-chat") {
        const kind =
          cmd.operation === "send-message"
            ? "chat"
            : cmd.operation.includes("appointment")
              ? "appointments"
              : cmd.operation === "confirm-handover"
                ? "transaction"
                : "reservations";
        await notifyConversation(db, id, a.id, kind);
      }
      if (cmd.operation === "confirm-handover")
        await db.query(
          `INSERT INTO notification_events(community_id,user_id,kind,target,event_key)
           SELECT t.community_id,$2,'transaction',t.id,'transaction-completed:'||h.id
           FROM listing_conversations t JOIN listing_reservations h ON h.conversation_id=t.id
           JOIN listing_transactions x ON x.reservation_id=h.id
           WHERE t.id=$1 AND h.id=$3 ON CONFLICT DO NOTHING`,
          [id, a.id, cmd.reservationId],
        );
      if (cmd.operation === "open-handover-dispute") return cmd.reservationId;
      if (cmd.operation === "report-missed-appointment")
        return cmd.appointmentId;
      return id;
    }
    switch (cmd.operation) {
      case "save-compose-draft":
        return saveComposeDraft(db, a.id, cmd);
      case "archive-compose-draft":
        return archiveComposeDraft(
          db,
          a.id,
          cmd.communityId,
          cmd.id,
          cmd.version,
        );
      case "set-saved-item":
        return setSavedItem(db, a.id, cmd);
      case "review-handover-dispute":
        return reviewDispute(db, a, cmd);
      case "community": {
        const {
          rows: [c],
        } = await db.query(
          "INSERT INTO communities(name,slug,city,address,location,description,rules,cover_photo,member_approval,post_approval,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'DRAFT') ON CONFLICT(slug) DO NOTHING RETURNING id",
          [
            cmd.name,
            cmd.slug,
            cmd.city,
            cmd.address,
            cmd.location,
            cmd.about,
            cmd.rules,
            cmd.cover ? await imageBytes(cmd.cover, 480) : null,
            cmd.memberApproval,
            cmd.postApproval,
          ],
        );
        if (!c)
          throw new ConflictException(
            "This community slug is already in use. Choose another slug.",
          );
        await db.query(
          "INSERT INTO user_role_assignments(user_id,community_id,role_code,assigned_by) VALUES($1,$2,'COMMUNITY_ADMIN',$1)",
          [a.id, c.id],
        );
        return c.id;
      }
      case "activate-community": {
        if (cmd.id !== cmd.communityId) throw deny();
        const result = await db.query(
          "UPDATE communities SET status='ACTIVE',version=version+1 WHERE id=$1 AND version=$2 AND status='DRAFT'",
          [cmd.id, cmd.version],
        );
        if (!result.rowCount) throw conflict();
        return cmd.id;
      }
      case "community-settings": {
        if (cmd.id !== cmd.communityId) throw deny();
        if (
          cmd.postApproval === "HYBRID" &&
          !(
            await db.query(
              "SELECT FROM categories WHERE id=$1 AND community_id=$2 AND status='ACTIVE' FOR SHARE",
              [cmd.category, cmd.id],
            )
          ).rowCount
        )
          throw conflict();
        const r = await db.query(
          "UPDATE communities SET address=$3,location=$4,description=$5,rules=$6,cover_photo=COALESCE($7,cover_photo),member_approval=$8,post_approval=$9,auto_category_id=$10,auto_price_limit=$11,version=version+1 WHERE id=$1 AND version=$2 RETURNING id",
          [
            cmd.id,
            cmd.version,
            cmd.address,
            cmd.location,
            cmd.about,
            cmd.rules,
            cmd.cover ? await imageBytes(cmd.cover, 480) : null,
            cmd.memberApproval,
            cmd.postApproval,
            cmd.postApproval === "HYBRID" ? cmd.category : null,
            cmd.postApproval === "HYBRID" ? cmd.limit : null,
          ],
        );
        if (!r.rowCount) throw conflict();
        return cmd.id;
      }
      case "submit-draft": {
        const r = await db.query(
          `UPDATE listings l SET status=CASE WHEN l.staff_sale OR cm.post_approval='AUTO' OR
          (cm.post_approval='HYBRID' AND cm.auto_category_id=l.category_id AND l.price_amount<=cm.auto_price_limit)
          THEN 'PUBLISHED' ELSE 'PENDING_REVIEW' END
          FROM communities cm,categories c WHERE l.id=$1 AND l.community_id=$2 AND l.seller_id=$3
          AND l.version=$4 AND l.status='DRAFT' AND cm.id=l.community_id AND c.id=l.category_id AND c.status='ACTIVE'
          AND (NOT l.staff_sale OR $5::boolean) RETURNING l.staff_sale`,
          [
            cmd.id,
            cmd.communityId,
            a.id,
            cmd.version,
            canManage(a, cmd.communityId),
          ],
        );
        if (!r.rowCount) throw conflict();
        if (r.rows[0].staff_sale)
          await db.query(
            "INSERT INTO moderation_decisions(listing_id,version,actor_id,decision,reason) VALUES($1,$2,$3,'APPROVE','Automatic approval for a staff listing')",
            [cmd.id, cmd.version, a.id],
          );
        return cmd.id;
      }
      case "invite": {
        const id = randomUUID();
        const token = invitationShareToken(id);
        const tokenHash =
          cmd.tokenHash ?? (token && invitationTokenDigest(token));
        if (!tokenHash)
          throw new ConflictException(
            "Registration links are unavailable until invitation sharing is configured.",
          );
        await db.query(
          "INSERT INTO invitations(id,community_id,kind,token_hash,expires_at,created_by,max_uses) VALUES($1,$2,'RESIDENT',$3,now()+$6::int*interval '1 day',$4,$5)",
          [id, cmd.communityId, tokenHash, a.id, cmd.maxUses, cmd.expiryDays],
        );
        return id;
      }
      case "revoke-invite": {
        const result = await db.query(
          "UPDATE invitations SET revoked_at=now() WHERE community_id=$1 AND id=$2 AND kind='RESIDENT' AND revoked_at IS NULL",
          [cmd.communityId, cmd.id],
        );
        if (!result.rowCount) throw conflict();
        return cmd.id;
      }
      case "invite-admin": {
        const avatar = cmd.photo ? await imageBytes(cmd.photo, 192) : null;
        const {
          rows: [target],
        } = await db.query(
          "INSERT INTO users(name,phone,status,avatar) VALUES($1,$2,'INVITED',$3) ON CONFLICT(phone) DO UPDATE SET name=users.name RETURNING id,status,password_hash IS NOT NULL AS activated",
          [cmd.name, cmd.phone, avatar],
        );
        if (target.status === "ACTIVE" && target.activated) {
          const {
            rows: [grant],
          } = await db.query(
            cmd.role === "SUPER_ADMIN"
              ? `INSERT INTO user_role_assignments(user_id,community_id,role_code,assigned_by) VALUES($1,$2,'SUPER_ADMIN',$3) ON CONFLICT(user_id,role_code) WHERE community_id IS NULL AND revoked_at IS NULL DO UPDATE SET user_id=excluded.user_id RETURNING id,suspended_at`
              : `INSERT INTO user_role_assignments(user_id,community_id,role_code,assigned_by) VALUES($1,$2,'COMMUNITY_ADMIN',$3) ON CONFLICT(user_id,role_code,community_id) WHERE community_id IS NOT NULL AND revoked_at IS NULL DO UPDATE SET user_id=excluded.user_id RETURNING id,suspended_at`,
            [target.id, cmd.communityId, a.id],
          );
          if (grant.suspended_at)
            throw new ConflictException(
              "This administrator grant is suspended.",
            );
          return grant.id;
        }
        if (target.status !== "INVITED")
          throw new ConflictException(
            "This phone number belongs to an unavailable account.",
          );
        return (
          await db.query(
            "INSERT INTO invitations(user_id,community_id,kind,token_hash,expires_at,created_by) VALUES($1,$2,'STAFF',$3,now()+interval '1 day',$4) RETURNING id",
            [target.id, cmd.communityId, cmd.tokenHash, a.id],
          )
        ).rows[0].id;
      }
      case "admin-status": {
        const change = await db.query(
          `UPDATE user_role_assignments SET suspended_at=CASE WHEN $3='ACTIVE' THEN NULL WHEN $3='SUSPENDED' THEN now() ELSE suspended_at END,
           revoked_at=CASE WHEN $3='REVOKED' THEN now() ELSE NULL END,version=version+1
           WHERE id=$1 AND community_id=$2 AND role_code='COMMUNITY_ADMIN' AND user_id<>$5 AND revoked_at IS NULL AND version=$6
           AND (suspended_at IS NULL)=($4='ACTIVE') AND $3<>$4`,
          [
            cmd.id,
            cmd.communityId,
            cmd.status,
            cmd.expectedStatus,
            a.id,
            cmd.version,
          ],
        );
        if (!change.rowCount) throw conflict();
        return cmd.id;
      }
      case "approve-member": {
        const r = await db.query(
          "UPDATE community_memberships SET status='APPROVED',version=version+1 WHERE id=$1 AND community_id=$2 AND version=$3 AND status='PENDING'",
          [cmd.id, cmd.communityId, cmd.version],
        );
        if (!r.rowCount) throw conflict();
        return cmd.id;
      }
      case "suggest": {
        const result = await db.query(
          "INSERT INTO categories(community_id,name,normalized_name,suggested_by,status) VALUES($1,$2,$3,$4,'ACTIVE') ON CONFLICT(community_id,normalized_name) DO UPDATE SET status='ACTIVE',version=categories.version+CASE WHEN categories.status='PENDING' THEN 1 ELSE 0 END WHERE categories.status IN ('ACTIVE','PENDING') RETURNING id",
          [
            cmd.communityId,
            cmd.name,
            cmd.name
              .normalize("NFKC")
              .trim()
              .replace(/\s+/g, " ")
              .toLowerCase(),
            a.id,
          ],
        );
        if (!result.rowCount)
          throw new ConflictException("This category is unavailable.");
        return result.rows[0].id;
      }
      case "approve-category": {
        const r = await db.query(
          "UPDATE categories SET status='ACTIVE',version=version+1,reviewed_by=$4 WHERE id=$1 AND community_id=$2 AND version=$3 AND status='PENDING'",
          [cmd.id, cmd.communityId, cmd.version, a.id],
        );
        if (!r.rowCount) throw conflict();
        return cmd.id;
      }
      case "announcement-status":
      case "service-status":
      case "announce":
      case "grant":
      case "offer":
      case "provider":
        return changeCommunity(db, a.id, cmd);
      case "read-notification": {
        await markNotification(db, cmd.communityId, a.id, cmd.id, cmd.kind);
        return cmd.id;
      }
      case "notification-state": {
        await markNotification(
          db,
          cmd.communityId,
          a.id,
          cmd.id ?? null,
          null,
          cmd.action,
        );
        return cmd.id ?? cmd.communityId;
      }
      case "notification-settings": {
        await db.query(
          "INSERT INTO notification_preferences(user_id,announcements,chat,appointments,reservations) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id) DO UPDATE SET announcements=excluded.announcements,chat=excluded.chat,appointments=excluded.appointments,reservations=excluded.reservations",
          [
            a.id,
            cmd.announcements,
            cmd.chat,
            cmd.appointments,
            cmd.reservations,
          ],
        );
        return a.id;
      }
      case "avatar": {
        const result = await db.query(
          "UPDATE users SET avatar=$1,avatar_version=avatar_version+1 WHERE id=$2 AND avatar_version=$3",
          [await imageBytes(cmd.photo, 180), a.id, cmd.version],
        );
        if (!result.rowCount) throw conflict();
        return a.id;
      }
      case "edit-listing":
      case "submit": {
        if (cmd.workingDraft) {
          await archiveComposeDraft(
            db,
            a.id,
            cmd.communityId,
            cmd.workingDraft.id,
            cmd.workingDraft.version,
            cmd.operation === "edit-listing"
              ? { id: cmd.id, version: cmd.version }
              : null,
          );
        }
        const cat = await db.query(
          "SELECT id FROM categories WHERE id=$1 AND community_id=$2 AND status='ACTIVE' FOR SHARE",
          [cmd.categoryId, cmd.communityId],
        );
        if (!cat.rowCount) throw conflict();
        const files =
          cmd.media ?? (cmd.photo ? [{ kind: "image", data: cmd.photo }] : []);
        const values = [
          cmd.communityId,
          a.id,
          cmd.categoryId,
          cmd.title,
          cmd.description,
          cmd.condition,
          cmd.priceType,
          cmd.amount,
          cmd.draft ?? false,
          cmd.availableFrom ?? null,
          cmd.availableUntil ?? null,
          cmd.collectBy ?? null,
          cmd.globalMarketplace ?? null,
        ];
        if (cmd.operation === "edit-listing") {
          const locked = await db.query(
            "SELECT FROM listings WHERE id=$1 AND community_id=$2 AND seller_id=$3 AND version=$4 AND status IN ('PUBLISHED','DRAFT') AND (NOT staff_sale OR $5::boolean) FOR UPDATE",
            [
              cmd.id,
              cmd.communityId,
              a.id,
              cmd.version,
              canManage(a, cmd.communityId),
            ],
          );
          if (!locked.rowCount) throw conflict();
          if (
            (
              await db.query(
                `SELECT FROM listing_reservations h WHERE listing_id=$1 AND status='ACTIVE' AND ${activeHold}`,
                [cmd.id],
              )
            ).rowCount
          )
            throw new ConflictException(
              "This listing has an active reservation.",
            );
        }
        const {
          rows: [item],
        } =
          cmd.operation === "edit-listing"
            ? await db.query(
                `UPDATE listings l SET title=$4,description=$5,category_id=$3,condition=$6,price_type=$7,price_amount=$8,
            available_from=$10,available_until=$11,collect_by=$12,global_marketplace=COALESCE($13,l.global_marketplace),moderation_reason=NULL,version=l.version+1,
            status=CASE WHEN l.staff_sale AND NOT $9::boolean THEN 'PUBLISHED' WHEN l.status='PUBLISHED' THEN 'PENDING_REVIEW' WHEN $9::boolean THEN 'DRAFT'
            WHEN cm.post_approval='AUTO' OR (cm.post_approval='HYBRID' AND cm.auto_category_id=$3::uuid AND $8::numeric<=cm.auto_price_limit)
            THEN 'PUBLISHED' ELSE 'PENDING_REVIEW' END
            FROM communities cm WHERE l.id=$14 AND cm.id=l.community_id AND l.community_id=$1 AND l.seller_id=$2 RETURNING l.*`,
                [...values, cmd.id],
              )
            : await db.query(
                `INSERT INTO listings(community_id,seller_id,category_id,title,description,condition,price_type,price_amount,status,available_from,available_until,collect_by,global_marketplace,staff_sale)
 SELECT $1,$2,$3,$4,$5,$6,$7,$8,CASE WHEN $9::boolean THEN 'DRAFT'
  WHEN $14::boolean OR post_approval='AUTO' OR (post_approval='HYBRID' AND auto_category_id=$3::uuid AND $8::numeric<=auto_price_limit)
  THEN 'PUBLISHED' ELSE 'PENDING_REVIEW' END,$10,$11,$12,COALESCE($13,false),$14 FROM communities WHERE id=$1 RETURNING *`,
                [...values, canManage(a, cmd.communityId)],
              );
        await db.query(
          "INSERT INTO listing_revisions(listing_id,version,snapshot) VALUES($1,$2,$3)",
          [item.id, item.version, item],
        );
        if (item.staff_sale && item.status === "PUBLISHED")
          await db.query(
            "INSERT INTO moderation_decisions(listing_id,version,actor_id,decision,reason) VALUES($1,$2,$3,'APPROVE','Automatic approval for a staff listing')",
            [item.id, item.version, a.id],
          );
        if (cmd.operation === "edit-listing") {
          if (!files.length) {
            const copied = await db.query(
              "INSERT INTO listing_media(listing_id,version,bytes,content_type,position) SELECT listing_id,$2,bytes,content_type,position FROM listing_media WHERE listing_id=$1 AND version=$3",
              [item.id, item.version, cmd.version],
            );
            if (!copied.rowCount)
              throw new ConflictException(
                "Upload a cover photo to save this listing.",
              );
          }
          await db.query(
            "UPDATE listing_reservations SET status='CANCELLED' WHERE listing_id=$1 AND status='REQUESTED'",
            [item.id],
          );
        }
        for (const [position, file] of files.entries()) {
          const video = file.kind === "video";
          const bytes = video
            ? await videoBytes(file.data)
            : await imageBytes(file.data);
          await db.query(
            "INSERT INTO listing_media(listing_id,version,bytes,content_type,position) VALUES($1,$2,$3,$4,$5)",
            [
              item.id,
              item.version,
              bytes,
              video ? "video/mp4" : "image/webp",
              position,
            ],
          );
        }
        return item.id;
      }
      case "retire-post": {
        await db.query(
          "SELECT FROM listings WHERE id=$1 AND community_id=$2 AND seller_id=$3 FOR UPDATE",
          [cmd.id, cmd.communityId, a.id],
        );
        if (
          (
            await db.query(
              `SELECT FROM listing_reservations h WHERE listing_id=$1 AND status='ACTIVE' AND ${activeHold}`,
              [cmd.id],
            )
          ).rowCount
        )
          throw conflict();
        const from =
          cmd.action === "ARCHIVED"
            ? ["DRAFT", "WITHDRAWN", "REJECTED"]
            : ["PENDING_REVIEW", "PUBLISHED"];
        const r = await db.query(
          "UPDATE listings SET status=$5 WHERE id=$1 AND community_id=$2 AND seller_id=$3 AND version=$4 AND status=ANY($6::text[]) AND (NOT staff_sale OR $7::boolean)",
          [
            cmd.id,
            cmd.communityId,
            a.id,
            cmd.version,
            cmd.action,
            from,
            canManage(a, cmd.communityId),
          ],
        );
        if (!r.rowCount) throw conflict();
        return cmd.id;
      }
      case "reject-post": {
        const r = await db.query(
          "UPDATE listings SET status='REJECTED',moderation_reason=$4 WHERE id=$1 AND community_id=$2 AND version=$3 AND status='PENDING_REVIEW'",
          [cmd.id, cmd.communityId, cmd.version, cmd.reason],
        );
        if (!r.rowCount) throw conflict();
        await db.query(
          "INSERT INTO moderation_decisions(listing_id,version,actor_id,decision,reason) VALUES($1,$2,$3,'REJECT',$4)",
          [cmd.id, cmd.version, a.id, cmd.reason],
        );
        return cmd.id;
      }
      case "publish": {
        const r = await db.query(
          `UPDATE listings l SET status='PUBLISHED' FROM categories c
 WHERE l.id=$1 AND l.community_id=$2 AND l.version=$3 AND l.status='PENDING_REVIEW' AND c.id=l.category_id AND c.status='ACTIVE'
 AND EXISTS(SELECT FROM listing_media m WHERE m.listing_id=l.id AND m.version=l.version)
 AND EXISTS(SELECT FROM community_memberships m JOIN users u ON u.id=m.user_id WHERE m.community_id=l.community_id AND m.user_id=l.seller_id AND m.status='APPROVED' AND u.status='ACTIVE')`,
          [cmd.id, cmd.communityId, cmd.version],
        );
        if (!r.rowCount) throw conflict();
        await db.query(
          "INSERT INTO moderation_decisions(listing_id,version,actor_id,decision) VALUES($1,$2,$3,'APPROVE')",
          [cmd.id, cmd.version, a.id],
        );
        return cmd.id;
      }
    }
  }
}
