import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";
import { localUrl, migrate, seed } from "../../database/run.mjs";
import {
  derive,
  RegistrationService,
} from "../../apps/api/dist/modules/identity/registration.service.js";
import { ProfileService } from "../../apps/api/dist/modules/identity/profile.controller.js";
import { OperationsService } from "../../apps/api/dist/modules/administration/operations.service.js";
import { seedAdmin } from "../../../scripts/seed-admin.mjs";
import { StaffPasskeys } from "../../apps/api/dist/modules/identity/staff-passkeys.js";
import {
  LoginService,
  digest,
} from "../../apps/api/dist/modules/identity/login.service.js";
test("AC-LST-001 / FRM-040: uploads, scoped media, command retry and revocation", async () => {
  const url = new URL(await localUrl());
  const owner = new pg.Client({ connectionString: url.href });
  await owner.connect();
  const database = "pio_test_" + randomUUID().replaceAll("-", "");
  try {
    await owner.query("CREATE DATABASE " + database);
    url.pathname = "/" + database;
    process.env.DATABASE_URL = url.href;
    process.env.PIO_DB_ENV = "test";
    process.env.DEV_ALLOW_PASSWORD_STAFF = "true";
    const registration = new RegistrationService(),
      ops = new OperationsService(registration);
    const db = registration.db;
    try {
      const fixturePassword = randomBytes(20).toString("hex");
      const c = await db.connect();
      try {
        await migrate(c);
        await seed(c);
        const password = fixturePassword,
          setup = randomBytes(24).toString("hex");
        const oldPhone = "+12025550170",
          newPhone = "+12025550171";
        await seedAdmin(c, oldPhone, password, true);
        const ownerConfig = { login: "test.owner", keyHash: digest(setup) };
        await assert.rejects(
          seedAdmin(c, newPhone, password, true, ownerConfig),
        );
        await seedAdmin(c, newPhone, password, true, ownerConfig, oldPhone);
        await seedAdmin(c, newPhone, password, true, ownerConfig, oldPhone);
        const login = new LoginService(registration);
        await assert.rejects(
          login.login({ phone: oldPhone, password }, "test"),
          (e) => e.status === 401,
        );
        const session = await login.login(
          { phone: "TEST.OWNER", password },
          "test",
        );
        const cookie = "pio_session=" + session.token,
          devices = new StaffPasskeys(registration);
        const { csrf, needsSetupCode } = await devices.info(cookie);
        assert.ok(needsSetupCode);
        process.env.APP_ORIGIN = "https://example.test";
        await assert.rejects(
          devices.options(cookie, csrf, "incorrect"),
          (e) => e.status === 403,
        );
        assert.equal(
          (await devices.options(cookie, csrf, setup)).kind,
          "REGISTER",
        );
      } finally {
        c.release();
      }
      const {
        rows: [area, other],
      } = await db.query("SELECT id FROM communities ORDER BY id");
      async function resident(id, phone) {
        const user = (
          await db.query(
            "INSERT INTO users(name,phone,status) VALUES('Synthetic',$1,'ACTIVE') RETURNING id",
            [phone],
          )
        ).rows[0].id;
        await db.query(
          "INSERT INTO community_memberships(community_id,user_id,resident_type,building,unit,status) VALUES($1,$2,'OWNER','Demo','Demo','APPROVED')",
          [id, user],
        );
        const token = randomBytes(32).toString("hex");
        const csrf = randomUUID();
        await db.query(
          "INSERT INTO sessions(user_id,community_id,token_hash,csrf_token,auth_method,expires_at) VALUES($1,$2,$3,$4,'PASSWORD',now()+interval '1 hour')",
          [user, id, digest(token), csrf],
        );
        return { user, csrf, cookie: "pio_session=" + token };
      }
      const seller = await resident(area.id, "+12025550101"),
        outsider = await resident(other.id, "+12025550102");
      const cat = (
        await db.query(
          "INSERT INTO categories(community_id,name,normalized_name,status,suggested_by) VALUES($1,'Demo','demo','ACTIVE',$2) RETURNING id",
          [area.id, seller.user],
        )
      ).rows[0].id;
      const photo = await readFile(
        new URL("../fixtures/uploads/listing/item-photo.webp", import.meta.url),
        "base64",
      );
      const command = {
        operation: "submit",
        communityId: area.id,
        title: "Lamp",
        description: "Synthetic",
        condition: "Good",
        categoryId: cat,
        priceType: "FREE",
        amount: "0",
        media: [
          { kind: "image", data: photo },
          { kind: "image", data: photo },
        ],
      };
      const platform = new LoginService(registration);
      const profileUser = await resident(area.id, "+12025550187");
      const profiles = new ProfileService(registration);
      const currentPassword = "synthetic-current-password";
      const nextPassword = "synthetic-updated-password";
      const salt = randomBytes(16).toString("hex");
      const initialHash =
        "scrypt-v1$" +
        salt +
        "$" +
        (await derive(currentPassword, salt)).toString("hex");
      await db.query("UPDATE users SET password_hash=$2 WHERE id=$1", [
        profileUser.user,
        initialHash,
      ]);
      const another = await platform.login(
        { phone: "+12025550187", password: currentPassword },
        "test",
      );
      const before = await profiles.get(profileUser.cookie);
      assert.equal(Object.hasOwn(before, "password_hash"), false);
      const profileChange = {
        name: "Updated resident",
        photo,
        version: before.version,
      };
      await assert.rejects(
        profiles.save(profileUser.cookie, "wrong-csrf", profileChange),
        (e) => e.status === 403,
      );
      await assert.rejects(
        profiles.save(profileUser.cookie, profileUser.csrf, {
          ...profileChange,
          passwordChange: {
            current: "wrong",
            next: nextPassword,
            confirmation: nextPassword,
          },
        }),
        (e) => e.status === 400,
      );
      assert.equal((await profiles.get(profileUser.cookie)).name, before.name);
      const changed = await profiles.save(
        profileUser.cookie,
        profileUser.csrf,
        profileChange,
      );
      assert.ok(changed.avatar);
      await assert.rejects(
        profiles.save(profileUser.cookie, profileUser.csrf, profileChange),
        (e) => e.status === 409,
      );
      const removed = await profiles.save(
        profileUser.cookie,
        profileUser.csrf,
        {
          name: changed.name,
          photo: null,
          version: changed.version,
          passwordChange: {
            current: currentPassword,
            next: nextPassword,
            confirmation: nextPassword,
          },
        },
      );
      assert.equal(removed.avatar, null);
      assert.equal(
        (await profiles.get(profileUser.cookie)).name,
        "Updated resident",
      );
      await assert.rejects(
        profiles.get("pio_session=" + another.token),
        (e) => e.status === 401,
      );
      await assert.rejects(
        platform.login(
          { phone: "+12025550187", password: currentPassword },
          "test",
        ),
        (e) => e.status === 401,
      );
      assert.equal(
        (
          await platform.login(
            { phone: "+12025550187", password: nextPassword },
            "test",
          )
        ).redirect,
        "/marketplace",
      );
      const platformSession = await platform.login(
        { phone: "test.owner", password: fixturePassword },
        "test",
      );
      const platformCookie = "pio_session=" + platformSession.token;
      const { csrf: platformCsrf } = await new StaffPasskeys(registration).info(
        platformCookie,
      );
      assert.equal(
        (await ops.view(platformCookie, "admin", other.id)).scope,
        other.id,
      );
      await db.query(
        "INSERT INTO user_role_assignments(user_id,community_id,role_code) SELECT id,$1,'COMMUNITY_ADMIN' FROM users WHERE login_name='test.owner'",
        [area.id],
      );
      const key = randomUUID();
      await assert.rejects(
        ops.execute(seller.cookie, seller.csrf, key, {
          ...command,
          media: [command.media[0], { kind: "image", data: "ZmFrZQ==" }],
        }),
        (e) => e.status === 400,
      );
      assert.equal((await db.query("SELECT FROM listings")).rowCount, 0);
      const first = await ops.execute(seller.cookie, seller.csrf, key, command);
      assert.deepEqual(
        await ops.execute(seller.cookie, seller.csrf, key, command),
        first,
      );
      await assert.rejects(
        ops.execute(seller.cookie, seller.csrf, key, {
          ...command,
          title: "Changed",
        }),
        (e) => e.status === 409,
      );
      const media = (
        await db.query("SELECT id FROM listing_media ORDER BY position")
      ).rows;
      assert.equal(media.length, 2);
      await assert.rejects(
        ops.media(seller.cookie, media[0].id),
        (e) => e.status === 403,
      );
      await db.query("UPDATE listings SET status='PUBLISHED' WHERE id=$1", [
        first.id,
      ]);
      assert.equal(
        (
          await ops.catalog(seller.cookie, {
            community: area.id,
            q: "lamp",
            price: "FREE",
            sort: "low",
          })
        ).total,
        1,
      );
      assert.equal(
        (
          await ops.catalog(seller.cookie, {
            community: area.id,
            condition: "Fair",
          })
        ).total,
        0,
      );
      await assert.rejects(
        ops.catalog(outsider.cookie, { community: area.id }),
        (e) => e.status === 403,
      );
      assert.ok((await ops.media(seller.cookie, media[0].id)).bytes.length > 0);
      // AC-UX-12: bookmarks are personal, scoped and safe after withdrawal.
      const peer = await resident(area.id, "+12025550105");
      const bookmark = {
        operation: "set-saved-item",
        communityId: area.id,
        listingId: first.id,
        saved: true,
      };
      const keyForBookmark = randomUUID();
      const bookmarkResult = await ops.execute(
        peer.cookie,
        peer.csrf,
        keyForBookmark,
        bookmark,
      );
      assert.deepEqual(
        await ops.execute(peer.cookie, peer.csrf, keyForBookmark, bookmark),
        bookmarkResult,
      );
      await ops.execute(peer.cookie, peer.csrf, randomUUID(), bookmark);
      assert.deepEqual(
        (await ops.favorites(peer.cookie, {})).items.map(
          (row) => row.item.title,
        ),
        ["Lamp"],
      );
      assert.equal(
        (await ops.catalog(peer.cookie, { community: area.id })).items.find(
          (item) => item.id === first.id,
        ).saved,
        true,
      );
      assert.deepEqual((await ops.favorites(seller.cookie, {})).items, []);
      assert.deepEqual((await ops.favorites(outsider.cookie, {})).items, []);
      await assert.rejects(
        ops.execute(outsider.cookie, outsider.csrf, randomUUID(), bookmark),
        (e) => e.status === 403,
      );
      await assert.rejects(ops.favorites("", {}), (e) => e.status === 401);
      await db.query(
        "UPDATE community_memberships SET status='SUSPENDED' WHERE community_id=$1 AND user_id=$2",
        [area.id, peer.user],
      );
      await assert.rejects(
        ops.favorites(peer.cookie, {}),
        (e) => e.status === 403,
      );
      await db.query(
        "UPDATE community_memberships SET status='APPROVED' WHERE community_id=$1 AND user_id=$2",
        [area.id, peer.user],
      );
      await db.query("UPDATE listings SET status='WITHDRAWN' WHERE id=$1", [
        first.id,
      ]);
      const [unavailable] = (await ops.favorites(peer.cookie, {})).items;
      assert.deepEqual(Object.keys(unavailable).sort(), [
        "item",
        "listing_id",
        "saved_at",
      ]);
      assert.equal(unavailable.item, null);
      await assert.rejects(
        ops.execute(peer.cookie, peer.csrf, randomUUID(), bookmark),
        (e) => e.status === 404,
      );
      await assert.rejects(
        ops.media(peer.cookie, media[0].id),
        (e) => e.status === 403,
      );
      await ops.execute(peer.cookie, peer.csrf, randomUUID(), {
        ...bookmark,
        saved: false,
      });
      assert.deepEqual((await ops.favorites(peer.cookie, {})).items, []);
      await db.query("UPDATE listings SET status='PUBLISHED' WHERE id=$1", [
        first.id,
      ]);
      await assert.rejects(
        ops.media(outsider.cookie, media[0].id),
        (e) => e.status === 403,
      );
      await assert.rejects(
        ops.execute(outsider.cookie, outsider.csrf, randomUUID(), {
          operation: "grant",
          communityId: other.id,
          memberId: randomUUID(),
        }),
        (e) => e.status === 403,
      );

      const draft = await ops.execute(
        seller.cookie,
        seller.csrf,
        randomUUID(),
        { ...command, draft: true, title: "Free desk" },
      );
      assert.equal(
        (await ops.catalog(seller.cookie, { community: area.id, q: "desk" }))
          .total,
        0,
      );
      await assert.rejects(
        ops.execute(outsider.cookie, outsider.csrf, randomUUID(), {
          operation: "submit-draft",
          communityId: area.id,
          id: draft.id,
          version: 1,
        }),
        (e) => e.status === 403,
      );
      const { media: submittedMedia, ...editFields } = command;
      assert.equal(submittedMedia.length, 2);
      const edit = {
        ...editFields,
        operation: "edit-listing",
        id: draft.id,
        version: 1,
        title: "Edited free desk",
        draft: true,
      };
      await assert.rejects(
        ops.execute(outsider.cookie, outsider.csrf, randomUUID(), edit),
        (e) => e.status === 403,
      );
      const editKey = randomUUID();
      const edited = await ops.execute(
        seller.cookie,
        seller.csrf,
        editKey,
        edit,
      );
      assert.deepEqual(
        await ops.execute(seller.cookie, seller.csrf, editKey, edit),
        edited,
      );
      await assert.rejects(
        ops.execute(seller.cookie, seller.csrf, randomUUID(), edit),
        (e) => e.status === 409,
      );
      const editedRow = (await ops.view(seller.cookie, "resident")).mine.find(
        (row) => row.id === draft.id,
      );
      assert.equal(editedRow.version, 2);
      assert.equal(editedRow.status, "DRAFT");
      assert.equal(editedRow.title, "Edited free desk");
      assert.equal(editedRow.media.length, 2);
      assert.ok(
        (await ops.media(seller.cookie, editedRow.media[0].id)).bytes.length,
      );
      await assert.rejects(
        ops.media(outsider.cookie, editedRow.media[0].id),
        (e) => e.status === 403,
      );
      const settings = {
        operation: "community-settings",
        communityId: area.id,
        id: area.id,
        version: 1,
        postApproval: "HYBRID",
        category: cat,
        limit: "50",
      };
      await ops.execute(platformCookie, platformCsrf, randomUUID(), settings);
      await assert.rejects(
        ops.execute(platformCookie, platformCsrf, randomUUID(), settings),
        (e) => e.status === 409,
      );
      await ops.execute(seller.cookie, seller.csrf, randomUUID(), {
        operation: "submit-draft",
        communityId: area.id,
        id: draft.id,
        version: 2,
      });
      assert.equal(
        (
          await ops.catalog(seller.cookie, {
            community: area.id,
            q: "desk",
            min: "0",
            max: "50",
          })
        ).total,
        1,
      );
      assert.equal(
        (
          await ops.catalog(seller.cookie, {
            community: area.id,
            q: "desk",
            min: "1",
          })
        ).total,
        0,
      );
      const pending = await ops.execute(
        seller.cookie,
        seller.csrf,
        randomUUID(),
        { ...command, title: "Paid desk", priceType: "FIXED", amount: "70" },
      );
      assert.equal(
        (
          await ops.catalog(seller.cookie, {
            community: area.id,
            q: "paid desk",
          })
        ).total,
        0,
      );
      await ops.execute(platformCookie, platformCsrf, randomUUID(), {
        operation: "reject-post",
        communityId: area.id,
        id: pending.id,
        version: 1,
        reason: "Synthetic review",
      });
      assert.ok(
        (await ops.view(seller.cookie, "resident")).mine.some(
          (p) => p.id === pending.id && p.status === "REJECTED",
        ),
      );
      await ops.execute(seller.cookie, seller.csrf, randomUUID(), {
        operation: "retire-post",
        communityId: area.id,
        id: draft.id,
        version: 2,
        action: "WITHDRAWN",
      });
      assert.equal(
        (await ops.catalog(seller.cookie, { community: area.id, q: "desk" }))
          .total,
        0,
      );
      const buyer = await resident(area.id, "+12025550103"),
        otherBuyer = await resident(area.id, "+12025550104");
      const execute = (actor, command) =>
        ops.execute(actor.cookie, actor.csrf, randomUUID(), {
          communityId: area.id,
          ...command,
        });
      const minutes = (n) => new Date(Date.now() + n * 60000).toISOString();
      const listed = await execute(seller, {
        ...command,
        title: "Negotiable chair",
        priceType: "NEGOTIABLE",
        amount: "40",
        availableFrom: minutes(60),
        availableUntil: minutes(360),
        collectBy: minutes(420),
      });
      const thread = await execute(buyer, {
        operation: "start-chat",
        listingId: listed.id,
      });
      const otherThread = await execute(otherBuyer, {
        operation: "start-chat",
        listingId: listed.id,
      });
      const deal = (actor, operation, fields = {}) =>
        execute(actor, { conversationId: thread.id, operation, ...fields });
      await deal(buyer, "send-message", { body: "Synthetic check" });
      assert.deepEqual(
        (await ops.conversations(otherBuyer.cookie)).messages,
        [],
      );
      await assert.rejects(
        deal(otherBuyer, "send-message", { body: "Outside thread" }),
        (e) => e.status === 403,
      );
      await assert.rejects(
        execute(outsider, { operation: "start-chat", listingId: listed.id }),
        (e) => e.status === 403,
      );
      await assert.rejects(
        deal(buyer, "propose-appointment", {
          kind: "INSPECTION",
          startsAt: minutes(10),
          endsAt: minutes(20),
        }),
        (e) => e.status === 409,
      );
      await deal(buyer, "propose-appointment", {
        kind: "INSPECTION",
        startsAt: minutes(120),
        endsAt: minutes(150),
      });
      const appointment = (await ops.conversations(seller.cookie))
        .appointments[0];
      await assert.rejects(
        deal(buyer, "respond-appointment", {
          id: appointment.id,
          decision: "ACCEPT",
        }),
        (e) => e.status === 409,
      );
      await deal(seller, "respond-appointment", {
        id: appointment.id,
        decision: "ACCEPT",
      });
      await assert.rejects(
        execute(otherBuyer, {
          operation: "propose-appointment",
          conversationId: otherThread.id,
          kind: "INSPECTION",
          startsAt: minutes(130),
          endsAt: minutes(170),
        }),
        (e) => e.status === 409,
      );
      await assert.rejects(
        deal(buyer, "request-reservation", { amount: "35.99", agree: true }),
        (e) => e.status === 409,
      );
      await deal(buyer, "request-reservation", { amount: "36", agree: true });
      await execute(otherBuyer, {
        operation: "request-reservation",
        conversationId: otherThread.id,
        amount: "44",
        agree: true,
      });
      const reservations = (await ops.conversations(seller.cookie))
        .reservations;
      const attempts = await Promise.allSettled(
        reservations.map((r) =>
          execute(seller, {
            operation: "respond-reservation",
            id: r.id,
            conversationId: r.conversation_id,
            decision: "ACCEPT",
          }),
        ),
      );
      assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 1);
      assert.equal(
        (
          await ops.catalog(buyer.cookie, {
            community: area.id,
            q: "Negotiable chair",
          })
        ).items[0].reserved,
        true,
      );

      await assert.rejects(
        execute(seller, {
          ...editFields,
          operation: "edit-listing",
          id: listed.id,
          version: 1,
          title: "Reserved item edit",
        }),
        (e) => e.status === 409,
      );

      const proposeChange = {
        appointmentId: appointment.id,
        startsAt: minutes(205),
        endsAt: minutes(235),
        reason: "Synthetic schedule change",
      };
      await assert.rejects(
        deal(otherBuyer, "request-appointment-change", proposeChange),
        (e) => e.status === 403,
      );
      await deal(buyer, "request-appointment-change", proposeChange);
      let change = (await ops.conversations(seller.cookie))
        .appointmentChanges[0];
      await assert.rejects(
        deal(buyer, "respond-appointment-change", {
          id: change.id,
          decision: "ACCEPT",
        }),
        (e) => e.status === 403,
      );
      await assert.rejects(
        deal(buyer, "request-appointment-change", {
          ...proposeChange,
          endsAt: minutes(250),
        }),
        (e) => e.status === 409,
      );
      await deal(seller, "respond-appointment-change", {
        id: change.id,
        decision: "DECLINE",
      });
      assert.deepEqual(
        (await ops.conversations(buyer.cookie)).appointments[0].starts_at,
        appointment.starts_at,
      );
      await deal(buyer, "request-appointment-change", proposeChange);
      change = (await ops.conversations(seller.cookie)).appointmentChanges[0];
      await execute(otherBuyer, {
        operation: "propose-appointment",
        conversationId: otherThread.id,
        kind: "INSPECTION",
        startsAt: minutes(225),
        endsAt: minutes(255),
      });
      const conflicting = (await ops.conversations(otherBuyer.cookie))
        .appointments[0];
      await execute(seller, {
        operation: "respond-appointment",
        conversationId: otherThread.id,
        id: conflicting.id,
        decision: "ACCEPT",
      });
      await assert.rejects(
        deal(seller, "respond-appointment-change", {
          id: change.id,
          decision: "ACCEPT",
        }),
        (e) => e.status === 409,
      );
      assert.deepEqual(
        (await ops.conversations(buyer.cookie)).appointments[0].starts_at,
        appointment.starts_at,
      );
      await deal(buyer, "respond-appointment-change", {
        id: change.id,
        decision: "CANCEL",
      });
      const replacement = {
        ...proposeChange,
        startsAt: minutes(140),
        endsAt: minutes(175),
      };
      await deal(buyer, "request-appointment-change", replacement);
      change = (await ops.conversations(seller.cookie)).appointmentChanges[0];
      await deal(seller, "respond-appointment-change", {
        id: change.id,
        decision: "ACCEPT",
      });
      assert.deepEqual(
        (await ops.conversations(buyer.cookie)).appointments[0].starts_at,
        new Date(replacement.startsAt),
      );
      assert.equal(
        (await ops.conversations(buyer.cookie)).appointmentChanges.length,
        0,
      );

      const hold = (await ops.conversations(seller.cookie)).reservations.find(
        (r) => r.status === "ACTIVE",
      );
      const winner = hold.conversation_id === thread.id ? buyer : otherBuyer;
      const competitor = winner === buyer ? otherBuyer : buyer;
      const competingId = winner === buyer ? otherThread.id : thread.id;
      const handover = {
        operation: "confirm-handover",
        reservationId: hold.id,
        conversationId: hold.conversation_id,
        itemConfirmed: true,
        agree: true,
        cashConfirmed: true,
        amount: hold.amount,
      };
      await assert.rejects(
        execute(competitor, handover),
        (e) => e.status === 403,
      );
      await assert.rejects(
        execute(winner, { ...handover, amount: "1.00" }),
        (e) => e.status === 409,
      );
      await execute(winner, handover);
      assert.equal(
        (
          await db.query(
            "SELECT FROM listing_transactions WHERE reservation_id=$1",
            [hold.id],
          )
        ).rowCount,
        0,
      );
      await db.query(
        "UPDATE listing_reservations SET expires_at=now()-interval '1 second' WHERE id=$1",
        [hold.id],
      );
      assert.equal(
        (
          await ops.catalog(winner.cookie, {
            community: area.id,
            q: "Negotiable chair",
          })
        ).items[0].reserved,
        true,
      );
      await assert.rejects(
        execute(competitor, {
          operation: "request-reservation",
          conversationId: competingId,
          amount: "40",
          agree: true,
        }),
        (e) => e.status === 409,
      );
      await assert.rejects(
        execute(seller, {
          operation: "respond-reservation",
          conversationId: hold.conversation_id,
          id: hold.id,
          decision: "CANCEL",
        }),
        (e) => e.status === 409,
      );
      const completion = await Promise.allSettled([
        execute(seller, handover),
        execute(seller, handover),
      ]);
      assert.equal(
        completion.filter((r) => r.status === "fulfilled").length,
        1,
      );
      assert.deepEqual(
        (
          await db.query(
            "SELECT amount FROM listing_transactions WHERE reservation_id=$1",
            [hold.id],
          )
        ).rows,
        [{ amount: hold.amount }],
      );
      assert.equal(
        (
          await ops.catalog(winner.cookie, {
            community: area.id,
            q: "Negotiable chair",
          })
        ).total,
        0,
      );
      assert.equal(
        (await ops.conversations(winner.cookie)).reservations.find(
          (r) => r.id === hold.id,
        ).status,
        "COMPLETED",
      );
      // FRM-029, FRM-033 and AC-TXN-002: pickup exceptions share the listing lock.
      const exception = await execute(seller, {
        ...command,
        title: "Collection exception",
      });
      const exceptionThread = (
        await execute(buyer, {
          operation: "start-chat",
          listingId: exception.id,
        })
      ).id;
      const coordinateException = (actor, operation, fields) =>
        execute(actor, {
          operation,
          conversationId: exceptionThread,
          ...fields,
        });
      async function bookPickup() {
        await coordinateException(buyer, "request-reservation", {
          amount: "0",
          agree: true,
        });
        const reservation = (
          await ops.conversations(buyer.cookie)
        ).reservations.find(
          (row) =>
            row.conversation_id === exceptionThread &&
            row.status === "REQUESTED",
        );
        await coordinateException(seller, "respond-reservation", {
          id: reservation.id,
          decision: "ACCEPT",
        });
        await coordinateException(buyer, "propose-appointment", {
          kind: "PICKUP",
          startsAt: minutes(20),
          endsAt: minutes(30),
        });
        const appointment = (
          await ops.conversations(buyer.cookie)
        ).appointments.find(
          (row) =>
            row.conversation_id === exceptionThread &&
            row.status === "PROPOSED",
        );
        await coordinateException(seller, "respond-appointment", {
          id: appointment.id,
          decision: "ACCEPT",
        });
        return { reservationId: reservation.id, appointmentId: appointment.id };
      }
      const firstPickup = await bookPickup();
      const miss = (actor, appointmentId) =>
        coordinateException(actor, "report-missed-appointment", {
          appointmentId,
          agree: true,
        });
      await assert.rejects(
        miss(seller, firstPickup.appointmentId),
        (e) => e.status === 409,
      );
      await assert.rejects(
        miss(otherBuyer, firstPickup.appointmentId),
        (e) => e.status === 403,
      );
      async function endPickup(id) {
        await db.query(
          "UPDATE listing_appointments SET starts_at=now()-interval '2 hours',ends_at=now()-interval '1 hour' WHERE id=$1",
          [id],
        );
      }
      await endPickup(firstPickup.appointmentId);
      await miss(seller, firstPickup.appointmentId);
      await assert.rejects(
        miss(buyer, firstPickup.appointmentId),
        (e) => e.status === 409,
      );
      assert.equal(
        (await ops.conversations(buyer.cookie)).reservations.find(
          (r) => r.id === firstPickup.reservationId,
        ).status,
        "NO_SHOW",
      );
      const secondPickup = await bookPickup();
      await endPickup(secondPickup.appointmentId);
      await coordinateException(buyer, "send-message", {
        body: "Snapshot evidence",
      });
      const dispute = {
        operation: "open-handover-dispute",
        communityId: area.id,
        conversationId: exceptionThread,
        reservationId: secondPickup.reservationId,
        reason: "ITEM",
        description: "The item was not collected.",
      };
      await assert.rejects(
        execute(buyer, { ...dispute, reason: "CASH" }),
        (e) => e.status === 409,
      );
      const disputeKey = randomUUID();
      const opened = await ops.execute(
        buyer.cookie,
        buyer.csrf,
        disputeKey,
        dispute,
      );
      assert.deepEqual(
        await ops.execute(buyer.cookie, buyer.csrf, disputeKey, dispute),
        opened,
      );
      await coordinateException(seller, "send-message", {
        body: "Message after opening",
      });
      await db.query(
        "UPDATE listing_reservations SET expires_at=now()-interval '1 hour' WHERE id=$1",
        [secondPickup.reservationId],
      );
      assert.equal(
        (await ops.conversations(seller.cookie)).reservations.find(
          (r) => r.id === secondPickup.reservationId,
        ).status,
        "DISPUTED",
      );
      await assert.rejects(
        miss(seller, secondPickup.appointmentId),
        (e) => e.status === 409,
      );
      await assert.rejects(
        coordinateException(seller, "respond-reservation", {
          id: secondPickup.reservationId,
          decision: "CANCEL",
        }),
        (e) => e.status === 409,
      );
      await assert.rejects(
        coordinateException(buyer, "confirm-handover", {
          reservationId: secondPickup.reservationId,
          agree: true,
          itemConfirmed: true,
        }),
        (e) => e.status === 409,
      );
      const rival = await execute(otherBuyer, {
        operation: "start-chat",
        listingId: exception.id,
      });
      await assert.rejects(
        execute(otherBuyer, {
          operation: "request-reservation",
          conversationId: rival.id,
          amount: "0",
          agree: true,
        }),
        (e) => e.status === 409,
      );
      await db.query(
        "INSERT INTO user_role_assignments(user_id,role_code,community_id) VALUES($1,'COMMUNITY_ADMIN',$2),($3,'COMMUNITY_ADMIN',$4)",
        [outsider.user, other.id, otherBuyer.user, area.id],
      );
      await assert.rejects(
        ops.disputes(buyer.cookie, opened.id),
        (e) => e.status === 403,
      );
      await assert.rejects(
        ops.disputes(outsider.cookie, opened.id),
        (e) => e.status === 403,
      );
      const [caseDetails] = (await ops.disputes(otherBuyer.cookie, opened.id))
        .cases;
      assert.deepEqual(
        caseDetails.evidence.map((message) => message.body),
        ["Snapshot evidence"],
      );
      const review = {
        operation: "review-handover-dispute",
        communityId: area.id,
        id: opened.id,
        version: 1,
        decision: "RELEASE",
        reason: "Synthetic review outcome.",
      };
      await assert.rejects(
        ops.execute(outsider.cookie, outsider.csrf, randomUUID(), review),
        (e) => e.status === 403,
      );
      await execute(otherBuyer, { ...review, decision: "ESCALATE" });
      await assert.rejects(
        execute(otherBuyer, { ...review, version: 2 }),
        (e) => e.status === 409,
      );
      await assert.rejects(
        ops.execute(platformCookie, platformCsrf, randomUUID(), review),
        (e) => e.status === 409,
      );
      await ops.execute(platformCookie, platformCsrf, randomUUID(), {
        ...review,
        version: 2,
      });
      assert.equal(
        (await ops.disputes(platformCookie, opened.id)).cases[0].status,
        "RELEASED",
      );
      assert.equal(
        (
          await db.query(
            "SELECT FROM listing_transactions WHERE listing_id=$1",
            [exception.id],
          )
        ).rowCount,
        0,
      );
      assert.equal(
        (
          await db.query(
            "SELECT FROM audit_logs WHERE resource_id=$1 AND action='review-handover-dispute'",
            [opened.id],
          )
        ).rowCount,
        2,
      );
      await execute(otherBuyer, {
        operation: "request-reservation",
        conversationId: rival.id,
        amount: "0",
        agree: true,
      });

      const draftCommunity = await ops.execute(
        platformCookie,
        platformCsrf,
        randomUUID(),
        {
          operation: "community",
          name: "A draft community",
          slug: "a-draft-community",
          city: "Dubai",
        },
      );
      const draftWorkspace = await ops.view(
        platformCookie,
        "admin",
        draftCommunity.id,
      );
      assert.equal(
        draftWorkspace.communities.find((c) => c.id === draftCommunity.id)
          .status,
        "DRAFT",
      );
      await assert.rejects(
        ops.execute(platformCookie, platformCsrf, randomUUID(), {
          operation: "invite",
          communityId: draftCommunity.id,
          tokenHash: "a".repeat(64),
        }),
        (e) => e.status === 403,
      );
      const activateCommand = {
        operation: "activate-community",
        communityId: draftCommunity.id,
        id: draftCommunity.id,
        version: 1,
      };
      await ops.execute(
        platformCookie,
        platformCsrf,
        randomUUID(),
        activateCommand,
      );
      assert.equal(
        (
          await ops.view(platformCookie, "admin", draftCommunity.id)
        ).communities.find((c) => c.id === draftCommunity.id).status,
        "ACTIVE",
      );
      const newCategory = await execute(seller, {
        operation: "suggest",
        name: "New synthetic category",
      });
      const matching = (
        await ops.view(seller.cookie, "resident")
      ).categories.find((c) => c.id === newCategory.id);
      assert.equal(matching.status, "ACTIVE");
      assert.deepEqual(
        await execute(seller, {
          operation: "suggest",
          name: "NEW synthetic CATEGORY",
        }),
        newCategory,
      );

      const staff = { cookie: platformCookie, csrf: platformCsrf };
      await assert.rejects(
        ops.execute(staff.cookie, staff.csrf, randomUUID(), {
          operation: "community",
          name: "Duplicate",
          slug: "a-draft-community",
          city: "Dubai",
        }),
        (e) => e.status === 409 && /slug is already in use/.test(e.message),
      );
      await db.query(
        "UPDATE communities SET post_approval='MANUAL' WHERE id=$1",
        [area.id],
      );
      const staffTitle = "Synthetic staff lamp";
      const staffDraft = await execute(staff, {
        ...command,
        title: staffTitle,
        draft: true,
        globalMarketplace: true,
      });
      assert.equal(
        (await ops.view(staff.cookie, "admin", area.id)).mine.find(
          (p) => p.id === staffDraft.id,
        ).status,
        "DRAFT",
      );
      await assert.rejects(
        execute(outsider, { ...command, title: staffTitle }),
        (e) => e.status === 403,
      );
      await execute(staff, {
        operation: "submit-draft",
        communityId: area.id,
        id: staffDraft.id,
        version: 1,
      });
      const staffItem = (
        await ops.catalog(seller.cookie, { community: area.id, q: staffTitle })
      ).items[0];
      assert.equal(staffItem.id, staffDraft.id);
      assert.equal(
        (
          await ops.catalog(outsider.cookie, {
            community: other.id,
            q: staffTitle,
            audience: "global",
          })
        ).items[0].id,
        staffItem.id,
      );
      const staffThread = await execute(seller, {
        operation: "start-chat",
        communityId: area.id,
        listingId: staffItem.id,
      });
      assert.equal(
        (await ops.conversations(staff.cookie, area.id)).threads.some(
          (thread) => thread.id === staffThread.id,
        ),
        true,
      );
      await execute(staff, {
        operation: "send-message",
        communityId: area.id,
        conversationId: staffThread.id,
        body: "Collection is available.",
      });
      await execute(staff, {
        operation: "retire-post",
        communityId: area.id,
        id: staffItem.id,
        version: 1,
        action: "WITHDRAWN",
      });
      process.env.INVITATION_SHARE_KEY = randomBytes(32).toString("hex");
      const link = await execute(staff, {
        operation: "invite",
        maxUses: 2,
        expiryDays: 7,
      });
      const shared = await ops.shareInvitation(platformCookie, link.id);
      assert.match(shared.token, /^[A-Za-z0-9_-]{22}$/);
      assert.equal(
        (await ops.shareInvitation(platformCookie, link.id)).token,
        shared.token,
      );
      await assert.rejects(
        ops.shareInvitation(buyer.cookie, link.id),
        (e) => e.status === 403,
      );
      await execute(staff, { operation: "revoke-invite", id: link.id });
      await assert.rejects(
        ops.shareInvitation(platformCookie, link.id),
        (e) => e.status === 403,
      );
      const announcement = {
        operation: "announce",
        title: "Synthetic local notice",
        body: "Visible to the right community.",
        notify: true,
      };
      await assert.rejects(
        execute(outsider, announcement),
        (e) => e.status === 403,
      );
      const saved = await execute(staff, { ...announcement, draft: true });
      assert.equal(
        (await ops.notifications(buyer.cookie)).items.some(
          (n) => n.target === saved.id,
        ),
        false,
      );
      await execute(staff, {
        operation: "announcement-status",
        id: saved.id,
        version: 1,
        status: "PUBLISHED",
      });
      assert.equal(
        (await ops.notifications(outsider.cookie)).items.some(
          (n) => n.target === saved.id,
        ),
        false,
      );
      const alert = (await ops.notifications(buyer.cookie)).items.find(
        (n) => n.target === saved.id,
      );
      assert.equal(alert.read, false);
      await execute(buyer, {
        operation: "read-notification",
        id: alert.id,
        kind: "announcement",
      });
      assert.equal(
        (await ops.notifications(buyer.cookie)).items.find(
          (n) => n.target === saved.id,
        ).read,
        true,
      );
      await execute(buyer, {
        operation: "notification-settings",
        announcements: false,
        chat: true,
        appointments: true,
        reservations: true,
      });
      assert.equal(
        (await ops.notifications(buyer.cookie)).items.some(
          (n) => n.target === saved.id,
        ),
        false,
      );
      assert.equal(
        (await ops.notifications(seller.cookie)).items.some(
          (n) => n.target === saved.id,
        ),
        true,
      );
      const avatar = {
        operation: "avatar",
        communityId: area.id,
        version: 1,
        photo,
      };
      await ops.execute(seller.cookie, seller.csrf, randomUUID(), avatar);
      await assert.rejects(
        ops.execute(seller.cookie, seller.csrf, randomUUID(), avatar),
        (e) => e.status === 409,
      );
      const workingId = randomUUID();
      const partial = {
        operation: "save-compose-draft",
        id: workingId,
        version: 0,
        fields: {
          title: "Autosave fixture",
          description: "",
          categoryId: "",
          condition: "Good",
          priceType: "FREE",
          amount: "",
          availableFrom: "",
          availableUntil: "",
          collectBy: "",
        },
        media: [
          {
            kind: "image",
            name: "fixture.webp",
            url: "data:image/webp;base64," + photo,
          },
        ],
      };
      assert.equal((await execute(seller, partial)).version, 1);
      await assert.rejects(
        ops.composeDraft(buyer.cookie, workingId),
        (e) => e.status === 404,
      );
      await assert.rejects(
        ops.composeDraft(outsider.cookie, workingId),
        (e) => e.status === 404,
      );
      await assert.rejects(execute(seller, partial), (e) => e.status === 409);
      const updated = await execute(seller, {
        ...partial,
        version: 1,
        media: undefined,
        fields: { ...partial.fields, description: "Continued later." },
      });
      const staffWorkingDraft = await execute(staff, {
        ...partial,
        id: randomUUID(),
      });
      assert.equal(
        (await ops.composeDraft(staff.cookie, staffWorkingDraft.id, area.id))
          .version,
        1,
      );
      await assert.rejects(
        ops.composeDraft(outsider.cookie, staffWorkingDraft.id, area.id),
        (e) => e.status === 403,
      );
      assert.equal(updated.version, 2);
      assert.equal(
        (await ops.composeDraft(seller.cookie, workingId)).media[0].name,
        "fixture.webp",
      );
      const promotion = {
        ...command,
        title: "Promoted autosave",
        workingDraft: { id: workingId, version: 2 },
      };
      await assert.rejects(
        execute(seller, {
          ...promotion,
          media: [{ kind: "image", data: "ZmFrZQ==" }],
        }),
        (e) => e.status === 400,
      );
      assert.equal(
        (await ops.composeDraft(seller.cookie, workingId)).version,
        2,
      );
      await execute(seller, promotion);
      await assert.rejects(
        ops.composeDraft(seller.cookie, workingId),
        (e) => e.status === 404,
      );
      assert.equal(
        (
          await db.query(
            "SELECT FROM listings WHERE community_id=$1 AND title='Promoted autosave'",
            [area.id],
          )
        ).rowCount,
        1,
      );
      await db.query(
        "UPDATE communities SET post_approval='MANUAL' WHERE id=$1",
        [area.id],
      );
      const global = await execute(seller, {
        ...command,
        title: "Global test lamp",
        globalMarketplace: true,
      });
      const otherQuery = {
        community: other.id,
        audience: "global",
        q: "Global test lamp",
      };
      const {
        rows: [globalMedia],
      } = await db.query(
        "SELECT id FROM listing_media WHERE listing_id=$1 AND position=0",
        [global.id],
      );
      assert.equal((await ops.catalog(outsider.cookie, otherQuery)).total, 0);
      assert(!(await ops.publicListings()).items.some((item) => item.id === global.id));
      await assert.rejects(
        ops.media(outsider.cookie, globalMedia.id),
        (e) => e.status === 403,
      );
      await execute(staff, {
        operation: "publish",
        communityId: area.id,
        id: global.id,
        version: 1,
      });
      assert.equal(
        (
          await ops.catalog(outsider.cookie, {
            ...otherQuery,
            audience: "community",
          })
        ).total,
        0,
      );
      assert.equal(
        (await ops.catalog(outsider.cookie, otherQuery)).items[0]
          .cross_community,
        true,
      );
      assert.equal(
        (await ops.media(outsider.cookie, globalMedia.id)).content_type,
        "image/webp",
      );
      const guestPreview = (await ops.publicListings()).items.find((item) => item.id === global.id);
      assert.deepEqual(Object.keys(guestPreview).sort(), ["category", "condition", "id", "price_amount", "price_type", "title"]);
      const copies = await db.query(
        `INSERT INTO listings(community_id,seller_id,category_id,title,description,condition,price_type,price_amount,status,global_marketplace)
         SELECT community_id,seller_id,category_id,'Public test item '||n,description,condition,price_type,price_amount,'PUBLISHED',true
         FROM listings CROSS JOIN generate_series(1,21) n WHERE id=$1 RETURNING id`,
        [global.id],
      );
      assert.equal((await ops.publicListings()).items.length, 20);
      await db.query("DELETE FROM listings WHERE id=ANY($1::uuid[])", [copies.rows.map((item) => item.id)]);
      await assert.rejects(
        execute(outsider, {
          operation: "start-chat",
          communityId: other.id,
          listingId: global.id,
        }),
        (e) => e.status === 403 || e.status === 404 || e.status === 409,
      );
      await execute(seller, {
        ...command,
        operation: "edit-listing",
        id: global.id,
        version: 1,
        title: "Global test lamp",
        globalMarketplace: false,
        media: undefined,
      });
      await execute(staff, {
        operation: "publish",
        communityId: area.id,
        id: global.id,
        version: 2,
      });
      assert.equal((await ops.catalog(outsider.cookie, otherQuery)).total, 0);
      assert(!(await ops.publicListings()).items.some((item) => item.id === global.id));

      const token = randomBytes(16).toString("base64url");
      const invite = {
        operation: "invite-admin",
        name: "Scoped test delegate",
        phone: "+12025550196",
        tokenHash: digest(token),
      };
      await assert.rejects(
        execute(outsider, { ...invite, communityId: area.id }),
        (e) => e.status === 403,
      );
      await execute(outsider, { ...invite, communityId: other.id });
      assert.equal((await registration.inspect(token)).staff, true);
      const platformToken = randomBytes(16).toString("base64url");
      const platformInvite = {
        ...invite,
        phone: "+12025550197",
        communityId: null,
        role: "SUPER_ADMIN",
        tokenHash: digest(platformToken),
        photo,
      };
      await assert.rejects(
        execute(outsider, platformInvite),
        (e) => e.status === 403,
      );
      const pendingPlatformAdmin = await execute(staff, platformInvite);
      const pendingCard = (
        await ops.view(staff.cookie, "admin", area.id)
      ).administrators.find((entry) => entry.id === pendingPlatformAdmin.id);
      assert.equal(pendingCard.status, "INVITED");
      assert.equal(pendingCard.role, "SUPER_ADMIN");
      assert.ok(pendingCard.avatar);
      assert.equal(pendingCard.last_login, null);
      assert.equal(
        (
          await ops.view(outsider.cookie, "admin", other.id)
        ).administrators.some((entry) => entry.role === "SUPER_ADMIN"),
        false,
      );
      assert.equal(
        (await registration.inspect(platformToken)).community,
        "Pass It On",
      );
      const password = "synthetic-staff-password";
      await registration.register(
        {
          name: invite.name,
          phone: platformInvite.phone,
          token: platformToken,
          password,
          confirmPassword: password,
          residentType: "TENANT",
          building: "Demo",
          unit: "Demo",
        },
        randomUUID(),
      );
      assert.equal(
        (
          await db.query(
            "SELECT r.role_code FROM user_role_assignments r JOIN users u ON u.id=r.user_id WHERE u.phone=$1",
            [platformInvite.phone],
          )
        ).rows[0].role_code,
        "SUPER_ADMIN",
      );

      const scopedAssignment = (
        await ops.view(staff.cookie, "admin", other.id)
      ).administrators.find(
        (entry) =>
          entry.status === "ACTIVE" && entry.role === "COMMUNITY_ADMIN",
      );
      const scopedCategory = await execute(outsider, {
        operation: "suggest",
        communityId: other.id,
        name: "Scoped staff equipment",
      });
      const scopedTitle = "Post from a Community Admin";
      const scopedPost = await execute(outsider, {
        ...command,
        communityId: other.id,
        categoryId: scopedCategory.id,
        title: scopedTitle,
      });
      assert.equal(
        (
          await ops.catalog(outsider.cookie, {
            community: other.id,
            q: scopedTitle,
          })
        ).items[0].id,
        scopedPost.id,
      );
      const suspend = {
        operation: "admin-status",
        communityId: other.id,
        id: scopedAssignment.id,
        status: "SUSPENDED",
        expectedStatus: "ACTIVE",
        version: scopedAssignment.version,
      };
      await assert.rejects(execute(outsider, suspend), (e) => e.status === 409);
      await execute(staff, suspend);
      assert.equal(
        (
          await ops.catalog(outsider.cookie, {
            community: other.id,
            q: scopedTitle,
          })
        ).total,
        0,
      );
      await assert.rejects(execute(staff, suspend), (e) => e.status === 409);
      await assert.rejects(
        ops.view(outsider.cookie, "admin", other.id),
        (e) => e.status === 403,
      );
      await execute(staff, {
        ...suspend,
        version: suspend.version + 1,
        status: "ACTIVE",
        expectedStatus: "SUSPENDED",
      });
      await execute(staff, {
        ...suspend,
        version: suspend.version + 2,
        status: "REVOKED",
      });
      await assert.rejects(
        ops.view(outsider.cookie, "admin", other.id),
        (e) => e.status === 403,
      );
      await assert.rejects(
        registration.inspect(token),
        (e) => e.status === 410,
      );
      await db.query(
        "UPDATE community_memberships SET status='SUSPENDED' WHERE user_id=$1",
        [seller.user],
      );
      await assert.rejects(
        ops.media(seller.cookie, media[0].id),
        (e) => e.status === 403,
      );
    } finally {
      await registration.onModuleDestroy();
    }
  } finally {
    await owner.query("DROP DATABASE IF EXISTS " + database);
    await owner.end();
  }
});
