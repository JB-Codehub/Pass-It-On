import type { PoolClient } from "pg";
import { ConflictException } from "@nestjs/common";
import type { Command } from "./operations.schema";
export async function administratorDirectory(
  db: PoolClient,
  actor: string,
  scope: string | null,
  platform: boolean,
) {
  return (
    await db.query(
      `SELECT entry.id,entry.community_id,entry.role,COALESCE(entry.version,0) AS version,
            CASE WHEN entry.status='ACTIVE' AND u.status<>'ACTIVE' THEN 'INACTIVE' ELSE entry.status END AS status,u.name,
            encode(u.avatar,'base64') AS avatar,u.id=$1 AS self,
            (SELECT s.created_at FROM sessions s WHERE s.user_id=u.id ORDER BY s.created_at DESC LIMIT 1) AS last_login
       FROM (
         SELECT r.id,r.user_id,r.community_id,r.role_code AS role,r.version,
                CASE WHEN r.revoked_at IS NOT NULL THEN 'REVOKED' WHEN r.suspended_at IS NOT NULL THEN 'SUSPENDED' ELSE 'ACTIVE' END AS status
           FROM user_role_assignments r
          WHERE (r.role_code='COMMUNITY_ADMIN' AND r.community_id=$2)
             OR (r.role_code='SUPER_ADMIN' AND $3::boolean)
         UNION ALL
         (SELECT DISTINCT ON (i.user_id,i.community_id) i.id,i.user_id,i.community_id,
                CASE WHEN i.community_id IS NULL THEN 'SUPER_ADMIN' ELSE 'COMMUNITY_ADMIN' END,
                NULL::integer,
                CASE WHEN i.revoked_at IS NOT NULL OR i.expires_at<=now() THEN 'EXPIRED' ELSE 'INVITED' END
           FROM invitations i JOIN users invited ON invited.id=i.user_id AND invited.status='INVITED'
          WHERE i.kind='STAFF' AND i.use_count=0 AND (i.community_id=$2 OR (i.community_id IS NULL AND $3::boolean))
          ORDER BY i.user_id,i.community_id,i.expires_at DESC,i.id)
       ) entry JOIN users u ON u.id=entry.user_id
      ORDER BY u.name,entry.status,entry.id`,
      [actor, scope, platform],
    )
  ).rows;
}
export async function communityData(
  db: PoolClient,
  scope: string,
  staff: boolean,
) {
  const providers = staff
    ? (
        await db.query(
          "SELECT id,name,valid_until,contact,clearance_note,valid_until>=CURRENT_DATE AS cleared FROM community_providers WHERE community_id=$1 ORDER BY name",
          [scope],
        )
      ).rows
    : [];
  const offers = (
    await db.query(
      `SELECT s.id,s.title,s.description,s.price_type,s.price_amount,s.status,s.version,p.name AS provider,(s.status='ACTIVE' AND p.valid_until>=CURRENT_DATE AND c.status='ACTIVE') AS visible FROM services s JOIN community_providers p ON p.id=s.provider_id JOIN categories c ON c.id=s.category_id WHERE s.community_id=$1 AND ($2::boolean OR (s.status='ACTIVE' AND p.valid_until>=CURRENT_DATE AND c.status='ACTIVE')) ORDER BY s.created_at DESC LIMIT 100`,
      [scope, staff],
    )
  ).rows;
  const announcements = (
    await db.query(
      "SELECT id,title,body,starts_at,expires_at,pinned,notify,status,version,(status='PUBLISHED' AND starts_at<=now() AND (expires_at IS NULL OR expires_at>now())) AS visible FROM announcements WHERE community_id=$1 AND ($2::boolean OR (status='PUBLISHED' AND starts_at<=now() AND (expires_at IS NULL OR expires_at>now()))) ORDER BY pinned DESC,starts_at DESC LIMIT 100",
      [scope, staff],
    )
  ).rows;
  const {
    rows: [details],
  } = await db.query(
    "SELECT id,address,location,description AS about,rules,member_approval,post_approval,auto_category_id,auto_price_limit,version FROM communities WHERE id=$1",
    [scope],
  );
  const {
    rows: [stats],
  } = staff
    ? await db.query(
        `SELECT
   (SELECT count(*)::int FROM community_memberships WHERE community_id=$1) AS residents,
   (SELECT count(*)::int FROM community_memberships WHERE community_id=$1 AND status='PENDING') AS pending,
   (SELECT count(*)::int FROM listings WHERE community_id=$1 AND status='PUBLISHED') AS published,
   (SELECT count(*)::int FROM listings WHERE community_id=$1 AND status='PENDING_REVIEW') AS review,
   (SELECT count(*)::int FROM listings WHERE community_id=$1 AND status='SOLD') AS sold`,
        [scope],
      )
    : { rows: [] };
  const invitations = staff
    ? (
        await db.query(
          "SELECT id,use_count,max_uses,expires_at,revoked_at,expires_at<=now() AS expired FROM invitations WHERE kind='RESIDENT' AND community_id=$1 ORDER BY expires_at DESC LIMIT 50",
          [scope],
        )
      ).rows
    : [];
  return {
    providers,
    offers,
    announcements,
    details,
    stats,
    invitations,
  };
}
type CommunityCommand = Extract<
  Command,
  {
    operation:
      | "provider"
      | "offer"
      | "announce"
      | "grant"
      | "service-status"
      | "announcement-status";
  }
>;
export async function changeCommunity(
  db: PoolClient,
  user: string,
  cmd: CommunityCommand,
) {
  switch (cmd.operation) {
    case "grant": {
      const result = await db.query(
        `INSERT INTO user_role_assignments(user_id,role_code,community_id,assigned_by)
 SELECT u.id,'COMMUNITY_ADMIN',$1,$3 FROM community_memberships m JOIN users u ON u.id=m.user_id WHERE m.id=$2 AND m.community_id=$1 AND m.status='APPROVED' AND u.status='ACTIVE' RETURNING id`,
        [cmd.communityId, cmd.memberId, user],
      );
      if (!result.rowCount)
        throw new ConflictException("Select an approved resident.");
      return result.rows[0].id;
    }
    case "announce": {
      const result = await db.query(
        `INSERT INTO announcements(community_id,title,body,author_id,starts_at,expires_at,pinned,notify,status)
        SELECT $1,$2,$3,$4,COALESCE($5::timestamptz,now()),$6,$7,$8,$9
        WHERE $6::timestamptz IS NULL OR $6>greatest(COALESCE($5::timestamptz,now()),now()) RETURNING id`,
        [
          cmd.communityId,
          cmd.title,
          cmd.body,
          user,
          cmd.startsAt ?? null,
          cmd.expiresAt ?? null,
          cmd.pinned,
          cmd.notify,
          cmd.draft ? "DRAFT" : "PUBLISHED",
        ],
      );
      if (!result.rowCount)
        throw new ConflictException(
          "Choose a future end time after publication.",
        );
      return result.rows[0].id;
    }
    case "announcement-status": {
      const result = await db.query(
        `UPDATE announcements SET status=$4,version=version+1 WHERE id=$1 AND community_id=$2 AND version=$3
        AND (($4='ARCHIVED' AND status IN ('DRAFT','PUBLISHED')) OR
        ($4='PUBLISHED' AND status='DRAFT' AND (expires_at IS NULL OR expires_at>now())))`,
        [cmd.id, cmd.communityId, cmd.version, cmd.status],
      );
      if (!result.rowCount)
        throw new ConflictException(
          "The announcement changed or its publication window ended.",
        );
      return cmd.id;
    }
    case "service-status": {
      const result = await db.query(
        `UPDATE services s SET status=$4,version=version+1 WHERE s.id=$1 AND s.community_id=$2 AND s.version=$3 AND s.status<>'ARCHIVED'
         AND (($4='ACTIVE' AND s.status IN ('DRAFT','INACTIVE') AND EXISTS(SELECT FROM community_providers p JOIN categories c ON c.community_id=p.community_id
         WHERE p.id=s.provider_id AND c.id=s.category_id AND p.valid_until>=CURRENT_DATE AND c.status='ACTIVE'))
         OR ($4='INACTIVE' AND s.status='ACTIVE') OR $4='ARCHIVED')`,
        [cmd.id, cmd.communityId, cmd.version, cmd.status],
      );
      if (!result.rowCount)
        throw new ConflictException(
          "The service changed or the provider clearance or category is unavailable.",
        );
      return cmd.id;
    }
    case "provider": {
      const result = await db.query(
        "INSERT INTO community_providers(community_id,name,clearance_note,valid_until,approved_by,contact) SELECT $1,$2,$3,$4,$5,$6 WHERE $4::date>=CURRENT_DATE RETURNING id",
        [
          cmd.communityId,
          cmd.name,
          cmd.note,
          cmd.until,
          user,
          cmd.contact || null,
        ],
      );
      if (!result.rowCount)
        throw new ConflictException("Provider clearance has expired.");
      return result.rows[0].id;
    }
    case "offer": {
      const result = await db.query(
        `INSERT INTO services(community_id,category_id,provider_id,provider_name,title,description,price_type,price_amount,status,handler_id)
 SELECT p.community_id,c.id,p.id,p.name,$4,$5,$7,$8,$9,$6 FROM community_providers p JOIN categories c ON c.community_id=p.community_id WHERE p.community_id=$1 AND p.id=$2 AND c.id=$3 AND c.status='ACTIVE' AND p.valid_until>=CURRENT_DATE RETURNING id`,
        [
          cmd.communityId,
          cmd.providerId,
          cmd.categoryId,
          cmd.title,
          cmd.description,
          user,
          cmd.priceType,
          cmd.amount ?? null,
          cmd.draft ? "DRAFT" : "ACTIVE",
        ],
      );
      if (!result.rowCount)
        throw new ConflictException(
          "Select a cleared provider and active category.",
        );
      return result.rows[0].id;
    }
  }
}
