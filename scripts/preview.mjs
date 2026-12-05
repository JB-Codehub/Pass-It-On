import { spawn } from "node:child_process";
import { localUrl } from "../src/database/run.mjs";
const db = new URL(await localUrl());
if (db.hostname !== "127.0.0.1" || db.pathname !== "/pio_development")
  throw Error("Local development database required.");
const origin = "http://127.0.0.1:3210";
const env = {
  ...process.env,
  DATABASE_URL: db.href,
  PIO_DB_ENV: "development",
  DEV_ALLOW_PASSWORD_STAFF: "true",
  INVITATION_SHARE_KEY: process.env.INVITATION_SHARE_KEY ?? db.password,
  APP_ORIGIN: origin,
  PIO_API_ORIGIN: "http://127.0.0.1:3211",
  API_PORT: "3211",
};
const run = (args, mode) =>
  spawn(process.execPath, args, {
    stdio: "inherit",
    windowsHide: true,
    env: { ...env, NODE_ENV: mode },
  });
const api = run(["src/apps/api/dist/main.js"], "development");
const web = run(
  [
    "node_modules/next/dist/bin/next",
    "start",
    "src/apps/web",
    "--hostname",
    "127.0.0.1",
    "--port",
    "3210",
  ],
  "production",
);
for (const child of [api, web])
  child.once("exit", (code) => {
    if (api.exitCode === null) api.kill();
    if (web.exitCode === null) web.kill();
    process.exitCode = code ?? 0;
  });
