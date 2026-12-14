import { spawn } from "node:child_process";
import { once } from "node:events";
import net from "node:net";
import { randomUUID, randomBytes } from "node:crypto";
import pg from "pg";
import { localUrl, migrate, seed } from "../src/database/run.mjs";
import { seedAdmin } from "./seed-admin.mjs";
async function port() {
  const server = net.createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const result = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return result;
}
async function ready(url) {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw Error("Test server did not start");
}
const local = new URL(await localUrl());
if (local.hostname !== "127.0.0.1")
  throw Error("A local PostgreSQL server is required");
const owner = new pg.Client({ connectionString: local.href });
await owner.connect();
const name = "pio_bdd_" + randomUUID().replaceAll("-", "");
const children = [];
try {
  await owner.query("CREATE DATABASE " + name);
  local.pathname = "/" + name;
  const password = randomBytes(24).toString("hex");
  const client = new pg.Client({ connectionString: local.href });
  await client.connect();
  try {
    await migrate(client);
    await seed(client);
    await seedAdmin(client, "+12025550199", password);
  } finally {
    await client.end();
  }
  const api = await port();
  const web = await port();
  const origin = "http://127.0.0.1:" + web;
  const env = {
    ...process.env,
    NODE_ENV: "test",
    PIO_DB_ENV: "test",
    DEV_ALLOW_PASSWORD_STAFF: "true",
    INVITATION_SHARE_KEY: randomBytes(32).toString("hex"),
    DATABASE_URL: local.href,
    PIO_BDD_DATABASE_URL: local.href,
    PIO_BDD_PASSWORD: password,
    APP_ORIGIN: origin,
    PIO_WEB_URL: origin,
    PIO_API_ORIGIN: "http://127.0.0.1:" + api,
    API_PORT: String(api),
  };
  function run(args, envOverride = {}) {
    const child = spawn(process.execPath, args, {
      env: { ...env, ...envOverride },
      stdio: "inherit",
      windowsHide: true,
    });
    children.push(child);
    return child;
  }
  run(["src/apps/api/dist/main.js"]);
  await ready(env.PIO_API_ORIGIN + "/api/v1/health");
  run(
    [
      "node_modules/next/dist/bin/next",
      "start",
      "src/apps/web",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(web),
    ],
    { NODE_ENV: "production" },
  );
  await ready(origin + "/login");
  const task = run(
    process.argv.includes("--screen-gallery")
      ? ["scripts/screen-gallery.mjs"]
      : [
          "node_modules/@cucumber/cucumber/bin/cucumber.js",
          "src/tests/features/*.feature",
          "--import",
          "src/tests/steps/*.mjs",
          ...(process.env.PIO_SANDBOX_VIDEO
            ? ["--name", "Moderate, publish and browse a listing with photos and video"]
            : []),
        ],
  );
  const [code] = await once(task, "exit");
  process.exitCode = code ?? 1;
} finally {
  await Promise.all(
    children.map(async (c) => {
      if (c.exitCode === null && c.signalCode === null) {
        const closed = once(c, "exit");
        c.kill();
        await closed;
      }
    }),
  );
  try {
    await owner.query("DROP DATABASE IF EXISTS " + name + " WITH (FORCE)");
  } finally {
    await owner.end();
  }
}
