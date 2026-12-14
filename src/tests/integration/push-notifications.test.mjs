import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import pg from "pg";
import { localUrl, migrate } from "../../database/run.mjs";
import {
  changeDevice,
  drainPush,
} from "../../apps/api/dist/modules/administration/push-delivery.js";
import { markNotification } from "../../apps/api/dist/modules/administration/notifications.js";

test("PN-070/073/087/095/102/104/105 push outbox persists and handles retries, expiry, ownership and logout", async () => {
  const url = new URL(await localUrl());
  assert.equal(url.hostname, "127.0.0.1");
  const owner = new pg.Client({ connectionString: url.href });
  await owner.connect();
  const name = "pio_push_" + randomUUID().replaceAll("-", "");
  const env = ["VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"];
  const original = env.map((entry) => process.env[entry]);
  let pool;
  try {
    await owner.query("CREATE DATABASE " + name);
    url.pathname = "/" + name;
    pool = new pg.Pool({ connectionString: url.href });
    const db = await pool.connect();
    try {
      await migrate(db);
      const {
        rows: [community],
      } = await db.query(
        "INSERT INTO communities(name,slug) VALUES('Synthetic Push Community','synthetic-push') RETURNING id",
      );
      const {
        rows: [user, other],
      } = await db.query(
        "INSERT INTO users(name,phone,status) VALUES('Example One','+12025550179','ACTIVE'),('Example Two','+12025550180','ACTIVE') RETURNING id",
      );
      await db.query(
        "INSERT INTO community_memberships(community_id,user_id,resident_type,building,unit,status) VALUES($1,$2,'OWNER','Example','101','APPROVED')",
        [community.id, user.id],
      );
      const {
        rows: [session],
      } = await db.query(
        "INSERT INTO sessions(user_id,community_id,token_hash,csrf_token,auth_method,expires_at) VALUES($1,$2,$3,$4,'PASSWORD',now()+interval '1 hour') RETURNING id",
        [user.id, community.id, randomBytes(32).toString("hex"), randomUUID()],
      );
      const subscription = {
        action: "enable",
        endpoint: "https://updates.push.services.mozilla.com/wpush/v2/example",
        keys: { p256dh: "fixture", auth: "fixture" },
      };
      const device = await changeDevice(db, user.id, session.id, subscription);
      assert.equal(
        await changeDevice(db, user.id, session.id, subscription),
        device,
      );
      const target = randomUUID();
      async function event(key) {
        return (
          await db.query(
            "INSERT INTO notification_events(community_id,user_id,kind,target,event_key) VALUES($1,$2,'membership',$3,$4) ON CONFLICT DO NOTHING RETURNING id",
            [community.id, user.id, target, key],
          )
        ).rows[0]?.id;
      }
      await db.query("BEGIN");
      const rolledBack = await event("rolled-back");
      await db.query("ROLLBACK");
      assert.equal(
        (
          await db.query("SELECT FROM push_delivery WHERE event_id=$1", [
            rolledBack,
          ])
        ).rowCount,
        0,
      );
      const id = await event("done-once");
      assert.equal(await event("done-once"), undefined);
      assert.equal(
        (await db.query("SELECT FROM push_delivery WHERE event_id=$1", [id]))
          .rowCount,
        1,
      );
      await assert.rejects(
        markNotification(db, community.id, other.id, id, null, "delete"),
        (error) => error.status === 404,
      );
      env.forEach((key, index) => {
        process.env[key] = [
          "public-test",
          "private-test",
          "https://demo.example",
        ][index];
      });
      let sent = 0;
      assert.equal(
        await drainPush(pool, false, async () => {
          sent++;
          throw { statusCode: 503 };
        }),
        1,
      );
      assert.equal(
        (
          await db.query(
            "SELECT finished_at FROM push_delivery WHERE event_id=$1",
            [id],
          )
        ).rows[0].finished_at,
        null,
      );
      assert.equal(sent, 1);
      await db.query(
        "UPDATE push_delivery SET available_at=now() WHERE event_id=$1",
        [id],
      );
      await drainPush(pool, false, async () => {
        throw { statusCode: 410 };
      });
      assert.equal(
        (
          await db.query(
            "SELECT outcome FROM push_delivery WHERE event_id=$1",
            [id],
          )
        ).rows[0].outcome,
        "expired",
      );
      assert.equal(
        (await db.query("SELECT FROM notification_events WHERE id=$1", [id]))
          .rowCount,
        1,
      );
      await changeDevice(db, user.id, session.id, subscription);
      const logout = await event("logout-event");
      await db.query("UPDATE sessions SET revoked_at=now() WHERE id=$1", [
        session.id,
      ]);
      await drainPush(pool, false, async () => {
        sent++;
      });
      assert.equal(sent, 1);
      assert.equal(
        (
          await db.query(
            "SELECT outcome FROM push_delivery WHERE event_id=$1",
            [logout],
          )
        ).rows[0].outcome,
        "skipped",
      );
    } finally {
      db.release();
    }
  } finally {
    env.forEach((key, index) => {
      if (original[index] === undefined) delete process.env[key];
      else process.env[key] = original[index];
    });
    await pool?.end();
    await owner.query("DROP DATABASE IF EXISTS " + name);
    await owner.end();
  }
});
