import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { localUrl } from "../src/database/run.mjs";
export async function seedAdmin(
  client,
  phone,
  password,
  firstOwnerOnly = false,
  owner = null,
  retirePhone = null,
) {
  if (
    !/^\+[1-9]\d{7,14}$/.test(phone) ||
    password.length < 12 ||
    password.length > 128
  )
    throw Error("Invalid bootstrap credentials");
  const salt = randomBytes(16).toString("hex");
  const derive = (salt) =>
    scryptSync(password, salt, 64, {
      N: 32768,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    });
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(174029115)");
    if (retirePhone) {
      if (
        !firstOwnerOnly ||
        retirePhone === phone ||
        !/^\+[1-9]\d{7,14}$/.test(retirePhone)
      )
        throw Error("Invalid previous owner");
      const {
        rows: [previous],
      } = await client.query(
        "SELECT id,status FROM users WHERE phone=$1 FOR UPDATE",
        [retirePhone],
      );
      if (!previous) throw Error("Previous owner identity does not match");
      if (previous.status !== "ARCHIVED") {
        const grants = await client.query(
          "SELECT FROM user_role_assignments WHERE user_id=$1 AND role_code='SUPER_ADMIN' AND revoked_at IS NULL FOR UPDATE",
          [previous.id],
        );
        if (!grants.rowCount)
          throw Error("Previous identity is not a platform owner");
        await client.query(
          "UPDATE users SET status='ARCHIVED',password_hash=NULL,enrollment_key_hash=NULL WHERE id=$1",
          [previous.id],
        );
        for (const table of ["sessions", "passkeys", "user_role_assignments"])
          await client.query(
            "UPDATE " +
              table +
              " SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL",
            [previous.id],
          );
        await client.query(
          "INSERT INTO audit_logs(action,resource_id) VALUES('RETIRE_PLATFORM_OWNER',$1)",
          [previous.id],
        );
      }
    }
    if (
      firstOwnerOnly &&
      (
        await client.query(
          "SELECT FROM user_role_assignments r JOIN users u ON u.id=r.user_id WHERE r.role_code='SUPER_ADMIN' AND r.revoked_at IS NULL AND u.phone<>$1",
          [phone],
        )
      ).rowCount
    )
      throw Error("A different platform owner already exists.");
    const {
      rows: [existing],
    } = await client.query(
      "SELECT u.id,u.password_hash,u.login_name,EXISTS(SELECT FROM user_role_assignments r WHERE r.user_id=u.id AND role_code='SUPER_ADMIN' AND revoked_at IS NULL AND suspended_at IS NULL) AS granted FROM users u WHERE phone=$1 AND status='ACTIVE'",
      [phone],
    );
    if (existing) {
      const [algorithm, s, hash] = (existing.password_hash ?? "").split("$");
      if (
        !existing.granted ||
        (owner && existing.login_name !== owner.login) ||
        algorithm !== "scrypt-v1" ||
        !hash ||
        !timingSafeEqual(derive(s), Buffer.from(hash, "hex"))
      )
        throw Error(
          "Bootstrap identity already exists with different credentials or role",
        );
    } else {
      const hash = "scrypt-v1$" + salt + "$" + derive(salt).toString("hex");
      const {
        rows: [user],
      } = await client.query(
        "INSERT INTO users(name,phone,password_hash,status,login_name,enrollment_key_hash) VALUES('Platform administrator',$1,$2,'ACTIVE',$3,$4) RETURNING id",
        [phone, hash, owner?.login ?? null, owner?.keyHash ?? null],
      );
      await client.query(
        "INSERT INTO user_role_assignments(user_id,role_code) VALUES($1,'SUPER_ADMIN')",
        [user.id],
      );
      await client.query(
        "INSERT INTO audit_logs(actor_id,action,resource_id) VALUES($1,'BOOTSTRAP_PLATFORM_ADMIN',$1)",
        [user.id],
      );
    }
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (
    process.env.NODE_ENV === "production" ||
    !["development", "test"].includes(process.env.PIO_DB_ENV)
  )
    throw Error("Development/test bootstrap only");
  const url = new URL(process.env.DATABASE_URL || (await localUrl()));
  const tag = createHash("sha256")
    .update(url.host + url.pathname)
    .digest("hex")
    .slice(0, 12);
  await mkdir(new URL("../.local/", import.meta.url), { recursive: true });
  const filename = "admin-" + tag + ".json";
  const file = new URL("../.local/" + filename, import.meta.url);
  let credentials;
  try {
    credentials = JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    credentials = {
      phone: process.env.ADMIN_PHONE || "+12025550199",
      password:
        process.env.ADMIN_PASSWORD || randomBytes(24).toString("base64url"),
    };
    await writeFile(file, JSON.stringify(credentials, null, 2), {
      flag: "wx",
      mode: 0o600,
    });
  }
  const client = new pg.Client({
    connectionString: url.href,
    enableChannelBinding: true,
  });
  await client.connect();
  try {
    await seedAdmin(client, credentials.phone, credentials.password);
    console.log("Admin ready. Credentials file: .local/" + filename);
  } finally {
    await client.end();
  }
}
