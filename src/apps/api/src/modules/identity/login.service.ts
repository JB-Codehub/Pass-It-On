import {
  BadRequestException,
  HttpException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { RegistrationService, derive } from "./registration.service";
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export function sessionHash(cookie?: string) {
  const token = cookie
    ?.split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith("pio_session="))
    ?.slice(12);
  if (!token || !/^[0-9a-f]{64}$/.test(token))
    throw new UnauthorizedException();
  return digest(token);
}
@Injectable()
export class LoginService {
  constructor(private readonly registration: RegistrationService) {}
  async login(body: unknown, address: string) {
    const fields = z
      .strictObject({
        phone: z
          .string()
          .max(50)
          .transform((v) =>
            v.trim().startsWith("+")
              ? v.replace(/[ ()-]/g, "")
              : v.trim().toLowerCase(),
          )
          .pipe(
            z.string().regex(/^(?:\+[1-9]\d{7,14}|[a-z][a-z0-9._-]{2,49})$/),
          ),
        password: z.string().min(1).max(128),
      })
      .safeParse(body);
    if (!fields.success)
      throw new BadRequestException("Enter a phone number and password.");
    const { phone, password } = fields.data;
    const db = this.registration.db;
    for (const [bucket, limit] of [
      [digest("ip:" + address), 120],
      [digest("phone:" + phone), 12],
    ] as const) {
      const {
        rows: [row],
      } = await db.query(
        `INSERT INTO login_attempts(bucket,started,attempts) VALUES($1,now(),1)
 ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN login_attempts.started < now()-interval '10 minutes' THEN 1 ELSE login_attempts.attempts+1 END,
 started=CASE WHEN login_attempts.started < now()-interval '10 minutes' THEN now() ELSE login_attempts.started END RETURNING attempts`,
        [bucket],
      );
      if (row.attempts > limit)
        throw new HttpException("Too many sign-in attempts. Try later.", 429);
    }
    const {
      rows: [user],
    } = await db.query(
      "SELECT id,password_hash FROM users WHERE (phone=$1 OR login_name=$1) AND status='ACTIVE'",
      [phone],
    );
    const [algorithm, salt, hex] = (user?.password_hash ?? "").split("$");
    const actual = await derive(password, salt || "invalid-account");
    if (
      algorithm !== "scrypt-v1" ||
      hex?.length !== 128 ||
      !timingSafeEqual(actual, Buffer.from(hex, "hex"))
    )
      throw new UnauthorizedException("Incorrect phone number or password.");
    const token = randomBytes(32).toString("hex");
    const csrf = randomBytes(32).toString("hex");
    const {
      rows: [row],
    } = await db.query(
      `INSERT INTO sessions(user_id,community_id,token_hash,csrf_token,auth_method,expires_at)
 SELECT u.id,(SELECT community_id FROM community_memberships WHERE user_id=u.id ORDER BY (status='APPROVED') DESC,created_at,id LIMIT 1),$2,$3,'PASSWORD',now()+interval '7 days'
 FROM users u WHERE u.id=$1 AND u.status='ACTIVE' AND u.password_hash=$4 FOR SHARE OF u
 RETURNING expires_at,EXISTS(SELECT FROM user_role_assignments WHERE user_id=$1 AND role_code IN ('SUPER_ADMIN','COMMUNITY_ADMIN') AND revoked_at IS NULL AND suspended_at IS NULL) AS staff,
 (SELECT status FROM community_memberships WHERE user_id=$1 AND community_id=sessions.community_id) AS membership`,
      [user.id, digest(token), csrf, user.password_hash],
    );
    if (!row) throw new UnauthorizedException();
    return {
      token,
      expires: new Date(row.expires_at),
      redirect: row.staff
        ? "/admin"
        : row.membership === "APPROVED"
          ? "/marketplace"
          : "/pending",
    };
  }
}
