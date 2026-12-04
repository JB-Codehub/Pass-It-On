import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { localUrl, migrate, seed } from "../../database/run.mjs";
test("Foundation: migrations and seeds can run twice in an isolated PostgreSQL database", async () => {
  const url = new URL(await localUrl());
  const admin = new pg.Client({ connectionString: url.href });
  await admin.connect();
  const db = "pio_test_" + randomUUID().replaceAll("-", "");
  try {
    await admin.query("CREATE DATABASE " + db);
    url.pathname = "/" + db;
    const client = new pg.Client({ connectionString: url.href });
    await client.connect();
    try {
      await migrate(client);
      await migrate(client);
      await seed(client);
      await seed(client);
      const { rows } = await client.query(
        "SELECT (SELECT count(*)::int FROM communities) AS communities,(SELECT count(*)::int FROM roles) AS roles,(SELECT count(*)::int FROM categories) AS categories",
      );
      assert.deepEqual(rows[0], { communities: 3, roles: 5, categories: 0 });
    } finally {
      await client.end();
    }
  } finally {
    await admin.query("DROP DATABASE IF EXISTS " + db);
    await admin.end();
  }
});
