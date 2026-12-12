import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import pg from "pg";
import { localUrl, migrate, seed } from "../../database/run.mjs";
import {
  resetMvpData,
  validateResetCredentials,
} from "../../../scripts/reset-mvp-db.mjs";
import { seedAdmin } from "../../../scripts/seed-admin.mjs";

test("AC-DB-MVP-001 resets app data and keeps one owner and 50 approved categories", async () => {
  const url = new URL(await localUrl());
  assert.equal(url.hostname, "127.0.0.1");
  const admin = new pg.Client({ connectionString: url.href });
  await admin.connect();
  const database = "pio_test_" + randomUUID().replaceAll("-", "");
  try {
    await admin.query("CREATE DATABASE " + database);
    url.pathname = "/" + database;
    const client = new pg.Client({ connectionString: url.href });
    await client.connect();
    try {
      await migrate(client);
      await seed(client);
      await seedAdmin(client, "+12025550170", randomUUID());
      const credentials = {
        phone: "+12025550171",
        username: "test.owner",
        password: randomUUID(),
        setupCode: randomUUID(),
      };
      assert.throws(() =>
        validateResetCredentials("passiton", {
          ...credentials,
          setupCode: undefined,
        }),
      );
      await assert.rejects(
        resetMvpData(client, "wrong_database", credentials),
        /does not match/,
      );
      await client.query(
        "CREATE TABLE public.unknown_table(id int PRIMARY KEY)",
      );
      await assert.rejects(
        resetMvpData(client, database, credentials),
        /Unexpected public tables/,
      );
      assert.equal(
        (await client.query("SELECT count(*)::int AS n FROM communities"))
          .rows[0].n,
        3,
      );
      await client.query("DROP TABLE public.unknown_table");
      const result = await resetMvpData(client, database, credentials);
      assert.equal(result.approvedCategories, 50);
      const {
        rows: [state],
      } = await client.query(`
        SELECT (SELECT count(*)::int FROM users) AS users,
               (SELECT login_name FROM users) AS username,
               (SELECT enrollment_key_hash FROM users) AS setup_hash,
               (SELECT count(*)::int FROM communities) AS communities,
               (SELECT count(*)::int FROM categories WHERE status='ACTIVE' AND reviewed_by IS NOT NULL) AS categories,
               (SELECT count(*)::int FROM roles) AS roles,
               (SELECT count(*)::int FROM user_role_assignments WHERE role_code='SUPER_ADMIN') AS super_admins,
               (SELECT count(*)::int FROM community_memberships) AS memberships,
               (SELECT count(*)::int FROM sessions) AS sessions,
               (SELECT count(*)::int FROM listings) AS listings
      `);
      assert.deepEqual(state, {
        users: 1,
        username: credentials.username,
        setup_hash: createHash("sha256")
          .update(credentials.setupCode)
          .digest("hex"),
        communities: 1,
        categories: 50,
        roles: 5,
        super_admins: 1,
        memberships: 0,
        sessions: 0,
        listings: 0,
      });
    } finally {
      await client.end();
    }
  } finally {
    await admin.query("DROP DATABASE IF EXISTS " + database);
    await admin.end();
  }
});
