import { createHash, randomBytes, scryptSync } from "node:crypto";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import pg from "pg";
import { migrate } from "../src/database/run.mjs";

const catalog = Object.values(
  JSON.parse(
    await readFile(
      new URL("../src/seed/mvp-categories.json", import.meta.url),
      "utf8",
    ),
  ),
).flat();

const dataTables = [
  "announcements",
  "audit_logs",
  "categories",
  "command_receipts",
  "communities",
  "community_memberships",
  "community_providers",
  "invitation_redemptions",
  "invitations",
  "listing_appointment_changes",
  "listing_appointments",
  "listing_compose_drafts",
  "listing_conversations",
  "listing_deal_disputes",
  "listing_handover_confirmations",
  "listing_media",
  "listing_messages",
  "listing_reservations",
  "listing_revisions",
  "listing_transactions",
  "listings",
  "login_attempts",
  "moderation_decisions",
  "notification_events",
  "notification_preferences",
  "notification_reads",
  "passkeys",
  "push_delivery",
  "push_subscriptions",
  "saved_listings",
  "services",
  "sessions",
  "user_role_assignments",
  "users",
  "verification_requests",
  "webauthn_challenges",
];

export function validateResetCredentials(
  database,
  { phone, username, password, setupCode },
) {
  if (
    !/^\+[1-9]\d{7,14}$/.test(phone ?? "") ||
    !/^[a-z][a-z0-9._-]{2,49}$/.test(username ?? "") ||
    typeof password !== "string" ||
    password.length < 16 ||
    password.length > 128 ||
    (database === "passiton" &&
      (typeof setupCode !== "string" || setupCode.length < 32))
  ) {
    throw new Error("Invalid Super Admin reset credentials.");
  }
}

export async function resetMvpData(client, database, credentials) {
  validateResetCredentials(database, credentials);
  const { phone, username, password, setupCode } = credentials;
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  }).toString("hex");
  const keyHash = setupCode
    ? createHash("sha256").update(setupCode).digest("hex")
    : null;
  const {
    rows: [target],
  } = await client.query("SELECT current_database() AS name");
  if (target.name !== database)
    throw new Error("Connected database does not match confirmation.");
  await client.query("BEGIN");
  try {
    await client.query("SET LOCAL lock_timeout = '10s'");
    await client.query("SELECT pg_advisory_xact_lock(174029115)");
    const { rows } = await client.query(
      "SELECT tablename FROM pg_tables WHERE schemaname='public'",
    );
    const expected = [...dataTables, "roles", "schema_migrations"].sort();
    const actual = rows.map(({ tablename }) => tablename).sort();
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      throw new Error(
        "Unexpected public tables. Review the reset allowlist before proceeding.",
      );
    }
    // RESTRICT prevents deletion through foreign keys outside the reviewed list.
    await client.query(
      "TRUNCATE " +
        dataTables.map((name) => "public." + name).join(", ") +
        " RESTART IDENTITY RESTRICT",
    );
    const {
      rows: [owner],
    } = await client.query(
      `INSERT INTO users (name, phone, login_name, password_hash, enrollment_key_hash, status)
       VALUES ('Platform administrator', $1, $2, $3, $4, 'ACTIVE') RETURNING id`,
      [phone, username, "scrypt-v1$" + salt + "$" + hash, keyHash],
    );
    const {
      rows: [community],
    } = await client.query(
      `INSERT INTO communities (name, slug, status)
       VALUES ('Pass It On MVP', 'pass-it-on-mvp', 'ACTIVE') RETURNING id`,
    );
    await client.query(
      `INSERT INTO user_role_assignments (user_id, role_code, community_id, assigned_by)
       VALUES ($1, 'SUPER_ADMIN', NULL, NULL), ($1, 'COMMUNITY_ADMIN', $2, $1)`,
      [owner.id, community.id],
    );
    const categories = await client.query(
      `INSERT INTO categories (community_id, name, normalized_name, status, suggested_by, reviewed_by)
       SELECT $1, name, lower(name), 'ACTIVE', $2, $2 FROM unnest($3::text[]) AS seed(name)`,
      [community.id, owner.id, catalog],
    );
    await client.query(
      "INSERT INTO audit_logs (actor_id, community_id, action, resource_id) VALUES ($1, $2, 'RESET_BOOTSTRAP_MVP', $2)",
      [owner.id, community.id],
    );
    await client.query("COMMIT");
    return {
      database,
      users: 1,
      superAdmins: 1,
      communities: 1,
      approvedCategories: categories.rowCount,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const connection = new URL(process.env.DATABASE_URL ?? "");
  const database = connection.pathname.slice(1);
  if (
    !["passiton", "passiton_demo"].includes(database) ||
    process.argv[2] !== "--confirm=" + database
  ) {
    throw new Error(
      "Explicit DATABASE_URL and --confirm=<database> are required.",
    );
  }
  const credentials = JSON.parse(
    await readFile(process.env.PIO_RESET_CREDENTIALS_FILE, "utf8"),
  );
  validateResetCredentials(database, credentials);
  const client = new pg.Client({
    connectionString: connection.href,
    enableChannelBinding: true,
  });
  await client.connect();
  try {
    await migrate(client);
    console.log(await resetMvpData(client, database, credentials));
  } finally {
    await client.end();
  }
}
