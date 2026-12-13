import {
  BadRequestException,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Headers,
  HttpException,
  Injectable,
  Post,
  Body,
  UnauthorizedException,
} from "@nestjs/common";
import { randomBytes, timingSafeEqual } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { derive, RegistrationService } from "./registration.service";
import { digest, sessionHash } from "./login.service";
import { passwordStaffEnabled } from "./staff-passkeys";
import { imageBytes } from "../listings/media";
import { updateProfile } from "./profile.schema";

type Account = {
  id: string;
  session_id: string;
  csrf: string;
  auth_method: string;
  name: string;
  phone: string;
  avatar: string | null;
  version: number;
  password_hash: string | null;
  staff: boolean;
};

async function account(
  db: Pool | PoolClient,
  hash: string,
  lock = false,
): Promise<Account> {
  const {
    rows: [row],
  } = await db.query<Account>(
    `SELECT u.id,s.id AS session_id,s.csrf_token AS csrf,s.auth_method,u.name,u.phone,u.password_hash,
            encode(u.avatar,'base64') AS avatar,u.avatar_version AS version,
            EXISTS(SELECT FROM user_role_assignments r WHERE r.user_id=u.id AND r.role_code IN ('SUPER_ADMIN','COMMUNITY_ADMIN')
                   AND r.revoked_at IS NULL AND r.suspended_at IS NULL) AS staff
       FROM users u JOIN sessions s ON s.user_id=u.id
       WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() AND u.status='ACTIVE'
       ${lock ? "FOR UPDATE OF u" : ""}`,
    [hash],
  );
  if (!row) throw new UnauthorizedException();
  return row;
}

@Injectable()
export class ProfileService {
  constructor(private readonly registration: RegistrationService) {}

  async get(cookie: string) {
    const { name, phone, avatar, version, csrf } = await account(
      this.registration.db,
      sessionHash(cookie),
    );
    return { name, phone, avatar, version, csrf };
  }

  async save(cookie: string, csrf: string, body: unknown) {
    const parsed = updateProfile.safeParse(body);
    if (!parsed.success)
      throw new BadRequestException("Check the profile fields and try again.");
    const { name, version, photo, passwordChange } = parsed.data;
    const hash = sessionHash(cookie);
    const pool = this.registration.db;
    const user = await account(pool, hash);
    if (!csrf || user.csrf !== csrf) throw new ForbiddenException();
    if (passwordChange) {
      if (
        user.staff &&
        user.auth_method !== "PASSKEY" &&
        !passwordStaffEnabled()
      )
        throw new ForbiddenException(
          "Verify your staff passkey before changing your password.",
        );
      const {
        rows: [rate],
      } = await pool.query(
        `INSERT INTO login_attempts(bucket,started,attempts) VALUES($1,now(),1)
         ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN login_attempts.started < now()-interval '10 minutes' THEN 1 ELSE login_attempts.attempts+1 END,
         started=CASE WHEN login_attempts.started < now()-interval '10 minutes' THEN now() ELSE login_attempts.started END RETURNING attempts`,
        [digest("profile-password:" + user.id)],
      );
      if (rate.attempts > 8)
        throw new HttpException(
          "Too many password attempts. Try again in ten minutes.",
          429,
        );
    }
    const bytes =
      typeof photo === "string" ? await imageBytes(photo, 192) : null;
    const db = await pool.connect();
    try {
      await db.query("BEGIN");
      const current = await account(db, hash, true);
      if (current.csrf !== csrf) throw new ForbiddenException();
      if (current.version !== version)
        throw new ConflictException(
          "Your profile changed in another session. Reload and try again.",
        );
      let nextHash: string | null = null;
      if (passwordChange) {
        if (
          current.staff &&
          current.auth_method !== "PASSKEY" &&
          !passwordStaffEnabled()
        )
          throw new ForbiddenException(
            "Verify your staff passkey before changing your password.",
          );
        const [algorithm, salt, hex] = (current.password_hash ?? "").split("$");
        const actual = await derive(
          passwordChange.current,
          salt || "missing-password",
        );
        if (
          algorithm !== "scrypt-v1" ||
          !/^[a-f0-9]{128}$/.test(hex ?? "") ||
          !timingSafeEqual(actual, Buffer.from(hex, "hex"))
        )
          throw new BadRequestException("Current password is incorrect.");
        const nextSalt = randomBytes(16).toString("hex");
        nextHash =
          "scrypt-v1$" +
          nextSalt +
          "$" +
          (await derive(passwordChange.next, nextSalt)).toString("hex");
      }
      const {
        rows: [saved],
      } = await db.query(
        `UPDATE users SET name=$2,avatar=CASE WHEN $3::boolean THEN $4 ELSE avatar END,
           password_hash=COALESCE($5,password_hash),avatar_version=avatar_version+1
         WHERE id=$1 AND avatar_version=$6 AND EXISTS(
           SELECT FROM sessions s WHERE s.id=$7 AND s.token_hash=$8 AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp()
         )
         RETURNING name,phone,encode(avatar,'base64') AS avatar,avatar_version AS version`,
        [
          current.id,
          name,
          photo !== undefined,
          bytes,
          nextHash,
          version,
          current.session_id,
          hash,
        ],
      );
      if (!saved)
        throw new ConflictException(
          "Your session or profile changed. Reload and try again.",
        );
      if (nextHash)
        await db.query(
          "UPDATE sessions SET revoked_at=now() WHERE user_id=$1 AND id<>$2 AND revoked_at IS NULL",
          [current.id, current.session_id],
        );
      await db.query(
        "INSERT INTO audit_logs(actor_id,action,resource_id) VALUES($1,$2,$1)",
        [current.id, nextHash ? "CHANGE_PROFILE_PASSWORD" : "UPDATE_PROFILE"],
      );
      await db.query("COMMIT");
      return { ...saved, csrf };
    } catch (error) {
      await db.query("ROLLBACK");
      throw error;
    } finally {
      db.release();
    }
  }
}

@Controller("profile")
export class ProfileController {
  constructor(private readonly profiles: ProfileService) {}

  @Get()
  @Header("Cache-Control", "private, no-store")
  get(@Headers("cookie") cookie: string) {
    return this.profiles.get(cookie);
  }

  @Post()
  @Header("Cache-Control", "private, no-store")
  save(
    @Headers("cookie") cookie: string,
    @Headers("origin") origin: string,
    @Headers("x-csrf-token") csrf: string,
    @Body() body: unknown,
  ) {
    if (origin !== (process.env.APP_ORIGIN ?? "http://127.0.0.1:3000"))
      throw new ForbiddenException();
    return this.profiles.save(cookie, csrf, body);
  }
}
