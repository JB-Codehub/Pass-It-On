import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import type {
  AuthenticationResponseJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { PoolClient } from "pg";
import { RegistrationService } from "./registration.service";
import { digest, sessionHash } from "./login.service";
export function demoPasswordStaffEnabled() {
  if (
    process.env.PIO_DB_ENV !== "staging" ||
    process.env.DEMO_ALLOW_PASSWORD_STAFF !== "true"
  )
    return false;
  try {
    const database = new URL(process.env.DATABASE_URL ?? "");
    return (
      database.pathname === "/passiton_demo" &&
      database.username === "passiton_demo_app"
    );
  } catch {
    return false;
  }
}
export function passwordStaffEnabled() {
  if (demoPasswordStaffEnabled()) return true;
  return (
    /^postgres(?:ql)?:\/\/(?:[^/@]+@)?(?:localhost|127\.0\.0\.1)(?::\d+)?\//.test(
      process.env.DATABASE_URL ?? "",
    ) &&
    process.env.NODE_ENV !== "production" &&
    ["development", "test"].includes(process.env.PIO_DB_ENV ?? "") &&
    process.env.DEV_ALLOW_PASSWORD_STAFF === "true"
  );
}
function relyingParty() {
  const origin = new URL(process.env.APP_ORIGIN ?? "http://127.0.0.1:3000");
  if (
    (process.env.PIO_DB_ENV === "production" ||
      process.env.NODE_ENV === "production") &&
    origin.protocol !== "https:"
  )
    throw new ForbiddenException(
      "Staff verification requires the configured HTTPS site.",
    );
  return { origin: origin.origin, id: process.env.RP_ID ?? origin.hostname };
}
@Injectable()
export class StaffPasskeys {
  constructor(private readonly registration: RegistrationService) {}
  private async scoped<T>(
    cookie: string,
    callback: (
      db: PoolClient,
      s: {
        id: string;
        user_id: string;
        csrf_token: string;
        name: string;
        enrollment_key_hash: string | null;
      },
    ) => Promise<T>,
  ) {
    if (demoPasswordStaffEnabled())
      throw new ForbiddenException("Staff passkeys are disabled on the demo.");
    const db = await this.registration.db.connect();
    try {
      await db.query("BEGIN");
      const {
        rows: [s],
      } = await db.query(
        `SELECT s.id,s.user_id,s.csrf_token,u.name,u.enrollment_key_hash FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND u.status='ACTIVE' AND s.revoked_at IS NULL AND s.expires_at>now() AND s.created_at>now()-interval '5 minutes' AND EXISTS(SELECT FROM user_role_assignments r WHERE r.user_id=u.id AND r.role_code IN ('SUPER_ADMIN','COMMUNITY_ADMIN') AND r.revoked_at IS NULL AND r.suspended_at IS NULL) FOR UPDATE OF s,u`,
        [sessionHash(cookie)],
      );
      if (!s)
        throw new UnauthorizedException("Sign in again to verify your device.");
      const result = await callback(db, s);
      await db.query("COMMIT");
      return result;
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    } finally {
      db.release();
    }
  }
  info(cookie: string) {
    return this.scoped(cookie, async (db, s) => ({
      csrf: s.csrf_token,
      needsSetupCode: !!s.enrollment_key_hash,
      enrolled: !!(
        await db.query(
          "SELECT FROM passkeys WHERE user_id=$1 AND revoked_at IS NULL",
          [s.user_id],
        )
      ).rowCount,
    }));
  }
  options(cookie: string, csrf: string, setupCode?: string) {
    return this.scoped(cookie, async (db, s) => {
      if (csrf !== s.csrf_token) throw new ForbiddenException();
      const rp = relyingParty();
      const { rows: keys } = await db.query(
        "SELECT credential_id FROM passkeys WHERE user_id=$1 AND revoked_at IS NULL",
        [s.user_id],
      );
      const kind = keys.length ? "AUTH" : "REGISTER";
      if (
        kind === "REGISTER" &&
        s.enrollment_key_hash &&
        (!setupCode ||
          !timingSafeEqual(
            Buffer.from(digest(setupCode)),
            Buffer.from(s.enrollment_key_hash),
          ))
      )
        throw new ForbiddenException("Enter your private setup code.");
      const options =
        kind === "AUTH"
          ? await generateAuthenticationOptions({
              rpID: rp.id,
              userVerification: "required",
              allowCredentials: keys.map((k) => ({ id: k.credential_id })),
            })
          : await generateRegistrationOptions({
              rpID: rp.id,
              rpName: "Pass It On",
              userName: s.name,
              userID: Buffer.from(s.user_id),
              authenticatorSelection: { userVerification: "required" },
              attestationType: "none",
            });
      const {
        rows: [row],
      } = await db.query(
        "INSERT INTO webauthn_challenges(user_id,session_id,kind,challenge,expires_at) VALUES($1,$2,$3,$4,now()+interval '3 minutes') RETURNING id",
        [s.user_id, s.id, kind, options.challenge],
      );
      return { kind, options, id: row.id };
    });
  }
  verify(cookie: string, csrf: string, input: unknown) {
    return this.scoped(cookie, async (db, s) => {
      if (csrf !== s.csrf_token) throw new ForbiddenException();
      const parsed = z
        .object({
          id: z.uuid(),
          credential: z.object({ id: z.string().max(2048) }).passthrough(),
        })
        .safeParse(input);
      if (!parsed.success) throw new BadRequestException();
      const {
        rows: [c],
      } = await db.query(
        "UPDATE webauthn_challenges SET consumed_at=now() WHERE id=$1 AND session_id=$2 AND user_id=$3 AND consumed_at IS NULL AND expires_at>now() RETURNING kind,challenge",
        [parsed.data.id, s.id, s.user_id],
      );
      if (!c) throw new ForbiddenException();
      const rp = relyingParty();
      const verification = {
        expectedOrigin: rp.origin,
        expectedRPID: rp.id,
        expectedChallenge: c.challenge,
        requireUserVerification: true,
      };
      if (c.kind === "REGISTER") {
        if (
          (
            await db.query(
              "SELECT FROM passkeys WHERE user_id=$1 AND revoked_at IS NULL",
              [s.user_id],
            )
          ).rowCount
        )
          throw new ForbiddenException();
        const result = await verifyRegistrationResponse({
          ...verification,
          response: parsed.data
            .credential as unknown as RegistrationResponseJSON,
        }).catch(() => null);
        if (!result?.verified || !result.registrationInfo)
          throw new ForbiddenException("Device verification failed.");
        const credential = result.registrationInfo.credential;
        await db.query(
          "INSERT INTO passkeys(credential_id,user_id,public_key,counter,label) VALUES($1,$2,$3,$4,'Staff passkey')",
          [
            credential.id,
            s.user_id,
            Buffer.from(credential.publicKey),
            credential.counter,
          ],
        );
        await db.query(
          "UPDATE users SET enrollment_key_hash=NULL WHERE id=$1",
          [s.user_id],
        );
        return { authenticated: false };
      }
      const {
        rows: [k],
      } = await db.query(
        "SELECT * FROM passkeys WHERE user_id=$1 AND credential_id=$2 AND revoked_at IS NULL FOR UPDATE",
        [s.user_id, parsed.data.credential.id],
      );
      if (!k) throw new ForbiddenException();
      const result = await verifyAuthenticationResponse({
        ...verification,
        response: parsed.data
          .credential as unknown as AuthenticationResponseJSON,
        credential: {
          id: k.credential_id,
          publicKey: new Uint8Array(k.public_key),
          counter: Number(k.counter),
        },
      }).catch(() => null);
      if (!result?.verified)
        throw new ForbiddenException("Device verification failed.");
      await db.query("UPDATE passkeys SET counter=$2 WHERE credential_id=$1", [
        k.credential_id,
        result.authenticationInfo.newCounter,
      ]);
      const token = randomBytes(32).toString("hex");
      const {
        rows: [session],
      } = await db.query(
        "UPDATE sessions SET token_hash=$2,csrf_token=$3,auth_method='PASSKEY' WHERE id=$1 RETURNING expires_at",
        [s.id, digest(token), randomBytes(32).toString("hex")],
      );
      return {
        authenticated: true,
        token,
        expires: new Date(session.expires_at),
      };
    });
  }
}
