import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GoneException,
  Injectable,
  UnauthorizedException,
  OnModuleDestroy,
} from "@nestjs/common";
import {
  createHash,
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "pg";
import { z } from "zod";
import { invitationToken, registration } from "./registration.schema";

const digest = (v: string) => createHash("sha256").update(v).digest("hex");
const sign = (secret: string, value: string) =>
  createHmac("sha256", secret).update(value).digest("hex");
const unavailable = () =>
  new GoneException(
    "This invitation is unavailable. Ask your community administrator for a new link.",
  );
export function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
const eligible = `FROM invitations i LEFT JOIN communities c ON c.id=i.community_id
 WHERE i.token_hash=$1 AND i.revoked_at IS NULL
 AND (i.kind='RESIDENT' OR EXISTS(SELECT FROM user_role_assignments r JOIN users u ON u.id=r.user_id
 WHERE r.user_id=i.created_by AND (r.role_code='SUPER_ADMIN' OR
   (r.role_code='COMMUNITY_ADMIN' AND r.community_id=i.community_id))
   AND r.revoked_at IS NULL AND r.suspended_at IS NULL AND u.status='ACTIVE'
 FOR SHARE OF r,u))
 AND i.expires_at>clock_timestamp()
 AND ((i.kind='STAFF' AND i.community_id IS NULL) OR EXISTS(
 SELECT FROM communities active WHERE active.id=i.community_id AND active.status='ACTIVE' FOR SHARE OF active))`;

@Injectable()
export class RegistrationService implements OnModuleDestroy {
  readonly db = new Pool({
    enableChannelBinding: true,
    connectionString:
      process.env.DATABASE_URL ??
      readFileSync(
        join(__dirname, "../../../../../../.local/database-url"),
        "utf8",
      ).trim(),
  });
  async onModuleDestroy() {
    await this.db.end();
  }
  async inspect(token: unknown) {
    if (!invitationToken.safeParse(token).success) throw unavailable();
    const result = await this.db.query(
      "SELECT COALESCE(c.name,'Pass It On') AS name,i.kind " +
        eligible +
        " AND i.use_count<i.max_uses",
      [digest(token as string)],
    );
    if (!result.rowCount) throw unavailable();
    return {
      community: result.rows[0].name,
      ...(result.rows[0].kind === "STAFF" ? { staff: true } : {}),
    };
  }
  async register(input: unknown, key: string) {
    const parsed = registration.safeParse(input);
    if (!parsed.success || !z.uuid().safeParse(key).success)
      throw new BadRequestException(
        "Check the invitation and registration details.",
      );
    const { token, name, phone, password, residentType, building, unit } =
      parsed.data;
    const fingerprint = sign(
      token,
      JSON.stringify([name, phone, residentType, building, unit]),
    );
    const client = await this.db.connect();
    try {
      await client.query("BEGIN");
      const {
        rows: [invite],
      } = await client.query(
        "SELECT i.id,i.community_id,i.use_count,i.max_uses,i.kind,i.user_id,c.member_approval " +
          eligible +
          " FOR UPDATE OF i",
        [digest(token)],
      );
      if (!invite) throw unavailable();
      const {
        rows: [prior],
      } = await client.query(
        `SELECT r.request_hash,u.password_hash,s.expires_at FROM invitation_redemptions r
   JOIN users u ON u.id=r.user_id JOIN sessions s ON s.id=r.session_id
   WHERE r.invitation_id=$1 AND r.request_key=$2 AND u.status='ACTIVE' AND s.revoked_at IS NULL AND s.expires_at>now()`,
        [invite.id, key],
      );
      if (!prior && invite.use_count >= invite.max_uses) throw unavailable();
      const salt = prior
        ? prior.password_hash.split("$")[1]
        : randomBytes(16).toString("hex");
      const hash =
        "scrypt-v1$" +
        salt +
        "$" +
        (await derive(password, salt)).toString("hex");
      const sessionToken = sign(token, JSON.stringify([key, hash]));
      if (prior) {
        if (
          prior.request_hash !== fingerprint ||
          !timingSafeEqual(Buffer.from(prior.password_hash), Buffer.from(hash))
        )
          throw new ConflictException("Registration details changed.");
        await client.query("COMMIT");
        return {
          sessionToken,
          expires: new Date(prior.expires_at),
          staff: invite.kind === "STAFF",
        };
      }
      const {
        rows: [user],
      } =
        invite.kind === "STAFF"
          ? await client.query(
              "UPDATE users SET password_hash=$3,status='ACTIVE' WHERE id=$1 AND phone=$2 AND status='INVITED' AND password_hash IS NULL RETURNING id",
              [invite.user_id, phone, hash],
            )
          : await client.query(
              `INSERT INTO users(name,phone,password_hash,status) VALUES($1,$2,$3,'ACTIVE')
   ON CONFLICT(phone) DO NOTHING RETURNING id`,
              [name, phone, hash],
            );
      if (!user)
        throw new ConflictException(
          "Unable to complete this registration. Contact your community administrator.",
        );
      if (invite.kind === "STAFF") {
        await client.query(
          "INSERT INTO user_role_assignments(user_id,role_code,community_id,assigned_by) SELECT $1,CASE WHEN community_id IS NULL THEN 'SUPER_ADMIN' ELSE 'COMMUNITY_ADMIN' END,community_id,created_by FROM invitations WHERE id=$2",
          [user.id, invite.id],
        );
        await client.query(
          "INSERT INTO audit_logs(actor_id,community_id,action,resource_id) VALUES($1,$2,$3,$1)",
          [
            user.id,
            invite.community_id,
            invite.community_id
              ? "ACTIVATE_COMMUNITY_ADMIN"
              : "ACTIVATE_SUPER_ADMIN",
          ],
        );
      } else {
        await client.query(
          `INSERT INTO community_memberships(community_id,user_id,resident_type,building,unit,status) VALUES($1,$2,$3,$4,$5,$6)`,
          [
            invite.community_id,
            user.id,
            residentType,
            building,
            unit,
            invite.member_approval === "AUTO" ||
            (invite.member_approval === "HYBRID" && invite.max_uses === 1)
              ? "APPROVED"
              : "PENDING",
          ],
        );
        await client.query(
          `INSERT INTO notification_events(community_id,user_id,kind,target,event_key)
           SELECT community_id,user_id,'membership',id,'membership-approved:'||id||':'||version
           FROM community_memberships WHERE community_id=$1 AND user_id=$2 AND status='APPROVED'
           ON CONFLICT DO NOTHING`,
          [invite.community_id, user.id],
        );
      }
      const {
        rows: [session],
      } = await client.query(
        `INSERT INTO sessions(user_id,token_hash,csrf_token,auth_method,expires_at,community_id)
   VALUES($1,$2,$3,'PASSWORD',now()+interval '7 days',$4) RETURNING id, expires_at`,
        [
          user.id,
          digest(sessionToken),
          randomBytes(32).toString("hex"),
          invite.community_id,
        ],
      );
      await client.query(
        "INSERT INTO invitation_redemptions(invitation_id,user_id,request_key,request_hash,session_id) VALUES($1,$2,$3,$4,$5)",
        [invite.id, user.id, key, fingerprint, session.id],
      );
      const used = await client.query(
        "UPDATE invitations SET use_count=use_count+1 WHERE id=$1 AND expires_at>clock_timestamp() AND use_count<max_uses",
        [invite.id],
      );
      if (!used.rowCount) throw unavailable();
      await client.query("COMMIT");
      return {
        sessionToken,
        expires: new Date(session.expires_at),
        staff: invite.kind === "STAFF",
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
  async membership(cookie: string | undefined) {
    const value = cookie
      ?.split(";")
      .map((v) => v.trim())
      .find((v) => v.startsWith("pio_session="))
      ?.slice(12);
    if (!value || !/^[a-f0-9]{64}$/.test(value))
      throw new UnauthorizedException();
    const {
      rows: [member],
    } = await this.db.query(
      `SELECT m.status,c.name AS community,c.status AS "communityStatus" FROM sessions s
  
  JOIN users u ON u.id=s.user_id JOIN community_memberships m ON m.user_id=u.id AND m.community_id=s.community_id
  JOIN communities c ON c.id=m.community_id WHERE s.token_hash=$1 AND s.expires_at>now() AND s.revoked_at IS NULL AND u.status='ACTIVE'`,
      [digest(value)],
    );
    if (!member) throw new UnauthorizedException();
    return member;
  }
  async marketplaceAccess(cookie: string | undefined) {
    const member = await this.membership(cookie);
    if (member.status !== "APPROVED" || member.communityStatus !== "ACTIVE")
      throw new ForbiddenException();
    return { community: member.community };
  }
}
