import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import pg from "pg";

export async function localUrl() {
  return (
    await readFile(new URL("../../.local/database-url", import.meta.url), "utf8")
  ).trim();
}

export async function migrate(client) {
  const dir = new URL("./migrations/", import.meta.url);
  const scripts = (await readdir(dir))
    .filter((name) => /^\d+_[a-z_]+\.sql$/.test(name))
    .sort();
  for (const name of scripts) {
    const sql = await readFile(new URL(name, dir), "utf8");
    const checksum = createHash("sha256")
      .update(sql.replaceAll("\r\n", "\n"))
      .digest("hex");
    await client.query("BEGIN");
    try {
      await client.query("SELECT pg_advisory_xact_lock(1028901101)");
      await client.query(
        "CREATE TABLE IF NOT EXISTS schema_migrations(version text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())",
      );
      const { rows } = await client.query(
        "SELECT checksum FROM schema_migrations WHERE version=$1",
        [name],
      );
      if (rows.length && rows[0].checksum !== checksum)
        throw new Error("Applied migration changed: " + name);
      if (!rows.length) {
        await client.query(sql);
        await client.query(
          "INSERT INTO schema_migrations(version,checksum) VALUES($1,$2)",
          [name, checksum],
        );
      }
      await client.query("COMMIT");
      console.log(name, rows.length ? "already applied" : "applied");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
}

export async function seed(client) {
  const communities = JSON.parse(
    await readFile(new URL("../seed/demo-communities.json", import.meta.url)),
  );
  await client.query("BEGIN");
  try {
    for (const community of communities) {
      if (!community.isDemo) throw new Error("Expected synthetic community");
      const slug = community.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-$/, "");
      await client.query(
        "INSERT INTO communities(name,slug) VALUES($1,$2) ON CONFLICT(slug) DO NOTHING",
        [community.name, slug],
      );
    }
    await client.query("COMMIT");
    console.log("Demo communities seeded.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const command = process.argv[2];
  if (!["migrate", "seed"].includes(command))
    throw new Error("Expected migrate or seed");
  if (
    command === "seed" &&
    (process.env.NODE_ENV === "production" ||
      (process.env.DATABASE_URL &&
        !["development", "test"].includes(process.env.PIO_DB_ENV)))
  )
    throw new Error("Seeds require a development or test database");
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL || (await localUrl()),
  });
  await client.connect();
  try {
    await (command === "migrate" ? migrate : seed)(client);
  } finally {
    await client.end();
  }
}
