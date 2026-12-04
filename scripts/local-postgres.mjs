import EmbeddedPostgres from "embedded-postgres";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const state = new URL("../.local/", import.meta.url);
await mkdir(state, { recursive: true });
const secret = new URL("pg-password", state);
let password;
try {
  password = await readFile(secret, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  password = randomBytes(32).toString("hex");
  await writeFile(secret, password, { flag: "wx", mode: 0o600 });
}
const port = Number(process.env.PIO_PG_PORT || 55432);
const directory = new URL("postgres/", state);
const db = new EmbeddedPostgres({
  databaseDir: fileURLToPath(directory),
  user: "pio_local",
  password,
  port,
  persistent: true,
  authMethod: "scram-sha-256",
  autoRehydrateSymlinks: true,
  postgresFlags: ["-c", "listen_addresses=127.0.0.1"],
});
try {
  await readFile(new URL("PG_VERSION", directory));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  await db.initialise();
}
await db.start();
const client = db.getPgClient("postgres", "127.0.0.1");
await client.connect();
try {
  if (
    !(
      await client.query(
        "SELECT FROM pg_database WHERE datname='pio_development'",
      )
    ).rowCount
  )
    await client.query(
      "CREATE DATABASE pio_development TEMPLATE template0 ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C'",
    );
} finally {
  await client.end();
}
await writeFile(
  new URL("database-url", state),
  "postgresql://pio_local:" +
    password +
    "@127.0.0.1:" +
    port +
    "/pio_development",
  { mode: 0o600 },
);
console.log("Development PostgreSQL ready on loopback port " + port);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, async () => {
    await db.stop();
    process.exit(0);
  });
