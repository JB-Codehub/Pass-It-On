import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import pg from "pg";
import { localUrl, migrate, seed } from "../../database/run.mjs";
import { issueInvite } from "../../../scripts/resident-invite.mjs";
import { RegistrationService } from "../../apps/api/dist/modules/identity/registration.service.js";
test("AC-FRM-001-01/02/03/04: transaction, retries, final-slot contention and current membership", async () => {
  const url = new URL(await localUrl());
  const admin = new pg.Client({ connectionString: url.href });
  await admin.connect();
  const name = "pio_test_" + randomUUID().replaceAll("-", "");
  try {
    await admin.query("CREATE DATABASE " + name);
    url.pathname = "/" + name;
    process.env.DATABASE_URL = url.href;
    const service = new RegistrationService();
    try {
      const client = await service.db.connect();
      try {
        await migrate(client);
        await seed(client);
      } finally {
        client.release();
      }
      const db = service.db;
      const {
        rows: [community, other],
      } = await db.query("SELECT id FROM communities ORDER BY slug");
      const token = await issueInvite(db, community.id);
      const request = {
        token,
        name: "Demo",
        phone: "+971500000001",
        password: "synthetic-password",
        confirmPassword: "synthetic-password",
        residentType: "OWNER",
        unit: "Demo",
        building: "Demo",
      };
      const keys = [randomUUID(), randomUUID()];
      const requests = [request, { ...request, phone: "+971500000002" }];
      await assert.rejects(
        service.register({ ...request, communityId: other.id }, keys[0]),
        (e) => e.status === 400,
      );
      const outcomes = await Promise.allSettled(
        requests.map((body, i) => service.register(body, keys[i])),
      );
      assert.deepEqual(outcomes.map((r) => r.status).sort(), [
        "fulfilled",
        "rejected",
      ]);
      const i = outcomes.findIndex((r) => r.status === "fulfilled");
      const success = outcomes[i].value;
      assert.equal(outcomes[1 - i].reason.status, 410);
      const replay = await service.register(requests[i], keys[i]);
      assert.equal(replay.sessionToken, success.sessionToken);
      await assert.rejects(
        service.register({ ...requests[i], unit: "changed" }, keys[i]),
        (e) => e.status === 409,
      );
      const cookie = "pio_session=" + success.sessionToken;
      assert.equal((await service.membership(cookie)).status, "PENDING");
      await assert.rejects(
        service.marketplaceAccess(cookie),
        (e) => e.status === 403,
      );
      await assert.rejects(
        service.membership(undefined),
        (e) => e.status === 401,
      );
      const {
        rows: [stored],
      } = await db.query(
        "SELECT u.password_hash,u.phone_verified_at,m.community_id,i.use_count FROM users u JOIN community_memberships m ON u.id=m.user_id JOIN invitations i ON i.community_id=m.community_id",
      );
      assert.match(stored.password_hash, /^scrypt-v1\$/);
      assert.equal(stored.phone_verified_at, null);
      assert.equal(stored.community_id, community.id);
      assert.equal(stored.use_count, 1);
      const {
        rows: [counts],
      } = await db.query(
        "SELECT (SELECT count(*)::int FROM users) AS users,(SELECT count(*)::int FROM sessions) AS sessions,(SELECT count(*)::int FROM invitation_redemptions) AS redemptions",
      );
      assert.deepEqual(counts, { users: 1, sessions: 1, redemptions: 1 });
      const second = await issueInvite(db, other.id);
      await assert.rejects(
        service.register({ ...requests[i], token: second }, randomUUID()),
        (e) => e.status === 409,
      );
      assert.equal(
        (
          await db.query(
            "SELECT use_count FROM invitations WHERE community_id=$1",
            [other.id],
          )
        ).rows[0].use_count,
        0,
      );
      await db.query(
        "UPDATE invitations SET expires_at=now()-interval '1 minute' WHERE community_id=$1",
        [other.id],
      );
      await assert.rejects(service.inspect(second), (e) => e.status === 410);
      await assert.rejects(
        service.inspect(randomBytes(32).toString("base64url")),
        (e) => e.status === 410,
      );
      await db.query("UPDATE community_memberships SET status='APPROVED'");
      assert.ok((await service.marketplaceAccess(cookie)).community);
      await db.query("UPDATE communities SET status='SUSPENDED' WHERE id=$1", [
        community.id,
      ]);
      await assert.rejects(
        service.marketplaceAccess(cookie),
        (e) => e.status === 403,
      );
      await db.query("UPDATE sessions SET revoked_at=now()");
      await assert.rejects(service.membership(cookie), (e) => e.status === 401);
    } finally {
      await service.onModuleDestroy();
    }
  } finally {
    await admin.query("DROP DATABASE IF EXISTS " + name);
    await admin.end();
  }
});
