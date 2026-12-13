import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { commands } from "../../apps/api/dist/modules/administration/operations.schema.js";
import { imageBytes } from "../../apps/api/dist/modules/listings/media.js";
import { videoBytes } from "../../apps/api/dist/modules/listings/video.js";
import { updateProfile } from "../../apps/api/dist/modules/identity/profile.schema.js";
test("AC-PROFILE-02 validates profile version, optional photo removal and password confirmation", () => {
  const profile = { name: " Demo User ", version: 1, photo: null };
  const password = {
    current: "old-password",
    next: "new-synthetic-password",
    confirmation: "new-synthetic-password",
  };
  assert.equal(updateProfile.parse(profile).name, "Demo User");
  assert.equal(
    updateProfile.safeParse({ ...profile, userId: randomUUID() }).success,
    false,
  );
  assert.equal(
    updateProfile.safeParse({
      ...profile,
      passwordChange: { ...password, confirmation: "different" },
    }).success,
    false,
  );
  assert.equal(
    updateProfile.safeParse({ ...profile, passwordChange: password }).success,
    true,
  );
});
test("AC-FRM-008-02 requires a community only for Community Admin invitations", () => {
  const invite = {
    operation: "invite-admin",
    name: "Synthetic staff",
    phone: "+12025550198",
    tokenHash: "a".repeat(64),
  };
  assert.equal(
    commands.parse({ ...invite, communityId: randomUUID() }).role,
    "COMMUNITY_ADMIN",
  );
  assert.equal(
    commands.safeParse({ ...invite, communityId: null, role: "SUPER_ADMIN" })
      .success,
    true,
  );
  assert.equal(
    commands.safeParse({
      ...invite,
      communityId: randomUUID(),
      role: "SUPER_ADMIN",
    }).success,
    false,
  );
  assert.equal(
    commands.safeParse({
      ...invite,
      communityId: null,
      role: "COMMUNITY_ADMIN",
    }).success,
    false,
  );
});
const scope = randomUUID(),
  base = {
    operation: "submit",
    communityId: scope,
    title: "Lamp",
    description: "Synthetic",
    categoryId: randomUUID(),
    condition: "Good",
    priceType: "FREE",
    amount: "0",
  };
test("AC-COM-FORM-01 rejects blank names, invalid slugs and invalid QR limits", () => {
  const community = {
    operation: "community",
    name: " Test community ",
    slug: "test-community",
    city: "Dubai",
  };
  assert.equal(commands.parse(community).name, "Test community");
  assert.equal(
    commands.safeParse({ ...community, name: "   " }).success,
    false,
  );
  assert.equal(
    commands.safeParse({ ...community, slug: "Test community" }).success,
    false,
  );
  assert.equal(
    commands.safeParse({
      operation: "invite",
      communityId: scope,
      maxUses: 0,
      expiryDays: 7,
    }).success,
    false,
  );
  assert.equal(
    commands.safeParse({
      operation: "invite",
      communityId: scope,
      maxUses: 1,
      expiryDays: 31,
    }).success,
    false,
  );
});
test("AC-STAFF-SELL-01 listing commands do not accept staff provenance or an approval status", () => {
  const listing = { ...base, photo: "YWJj" };
  assert.equal(commands.safeParse(listing).success, true);
  assert.equal(
    commands.safeParse({ ...listing, staff_sale: true }).success,
    false,
  );
  assert.equal(
    commands.safeParse({ ...listing, status: "PUBLISHED" }).success,
    false,
  );
});
test("AC-LST-001 cover is an image, max one clip and eight media", () => {
  const image = { kind: "image", data: "YWJj" },
    video = { ...image, kind: "video" };
  assert.ok(commands.safeParse({ ...base, media: [image, video] }).success);
  for (const media of [
    [],
    [video],
    [image, video, video],
    Array(9).fill(image),
  ])
    assert.equal(commands.safeParse({ ...base, media }).success, false);
  assert.ok(commands.safeParse({ ...base, photo: image.data }).success);
});
test("FRM-040 and AC-LST-001 reject malformed image and video bytes", async () => {
  await assert.rejects(imageBytes("ZmFrZQ=="));
  assert.throws(() => videoBytes("ZmFrZQ=="));
});
test("FRM-044/046 validate scope, announcement content and clearance date", () => {
  assert.equal(
    commands.safeParse({
      operation: "announce",
      communityId: scope,
      title: " ",
      body: "Body",
    }).success,
    false,
  );
  assert.equal(
    commands.safeParse({
      operation: "provider",
      communityId: scope,
      name: "Test",
      note: "Reviewed",
      until: "2026-13-01",
    }).success,
    false,
  );
});

test("AC-FRM-018 / AC-FRM-031 validate paired availability and explicit reservation agreement", () => {
  const from = "2030-01-01T10:00:00.000Z",
    until = "2030-01-01T12:00:00.000Z";
  const item = { ...base, photo: "YWJj" };
  assert.ok(
    commands.safeParse({ ...item, availableFrom: from, availableUntil: until })
      .success,
  );
  assert.equal(
    commands.safeParse({ ...item, availableFrom: from }).success,
    false,
  );
  assert.equal(
    commands.safeParse({
      ...item,
      availableFrom: from,
      availableUntil: until,
      collectBy: from,
    }).success,
    false,
  );
  assert.equal(
    commands.safeParse({
      operation: "request-reservation",
      communityId: scope,
      conversationId: randomUUID(),
      amount: "20",
      agree: false,
    }).success,
    false,
  );
});

test("AC-FRM-015 and AC-FRM-044 reject invalid service prices and announcement dates", () => {
  const service = {
    operation: "offer",
    communityId: scope,
    title: "Repair",
    description: "Synthetic",
    providerId: randomUUID(),
    categoryId: randomUUID(),
  };
  assert.equal(
    commands.safeParse({ ...service, priceType: "FIXED", amount: "0" }).success,
    false,
  );
  assert.equal(
    commands.safeParse({ ...service, priceType: "FIXED", amount: "10.25" })
      .success,
    true,
  );
  assert.equal(
    commands.safeParse({ ...service, priceType: "QUOTE", amount: "10" })
      .success,
    false,
  );
  assert.equal(
    commands.safeParse({
      operation: "announce",
      communityId: scope,
      title: "Notice",
      body: "Synthetic",
      startsAt: "2030-01-02T12:00:00Z",
      expiresAt: "2030-01-01T12:00:00Z",
    }).success,
    false,
  );
});

test("AC-FRM-019 validates versioned edits and permits retaining existing media", () => {
  const edit = {
    ...base,
    operation: "edit-listing",
    id: randomUUID(),
    version: 2,
  };
  assert.equal(commands.safeParse(edit).success, true);
  assert.equal(commands.safeParse({ ...edit, version: 0 }).success, false);
  assert.equal(
    commands.safeParse({ ...edit, priceType: "FIXED", amount: "0" }).success,
    false,
  );
});

test("AC-FRM-030 requires a scoped appointment and two valid instants for a reschedule", () => {
  const change = {
    operation: "request-appointment-change",
    communityId: scope,
    conversationId: randomUUID(),
    appointmentId: randomUUID(),
    startsAt: "2034-08-18T09:00:00Z",
    endsAt: "2034-08-18T10:00:00Z",
  };
  assert.equal(commands.safeParse(change).success, true);
  assert.equal(
    commands.safeParse({ ...change, endsAt: undefined }).success,
    false,
  );
  assert.equal(
    commands.safeParse({ ...change, reason: "a".repeat(401) }).success,
    false,
  );
});

test("AC-FRM-032 requires explicit item and declaration confirmations", () => {
  const handover = {
    operation: "confirm-handover",
    communityId: scope,
    conversationId: randomUUID(),
    reservationId: randomUUID(),
    itemConfirmed: true,
    agree: true,
  };
  assert.equal(commands.safeParse(handover).success, true);
  assert.equal(
    commands.safeParse({ ...handover, agree: false }).success,
    false,
  );
  assert.equal(
    commands.safeParse({ ...handover, itemConfirmed: false }).success,
    false,
  );
  assert.equal(
    commands.safeParse({ ...handover, amount: "1.234", cashConfirmed: true })
      .success,
    false,
  );
});

test("AC-FRM-033 validates residents’ dispute details and requires a versioned staff decision", () => {
  const dispute = {
    operation: "open-handover-dispute",
    communityId: scope,
    conversationId: randomUUID(),
    reservationId: randomUUID(),
    reason: "OTHER",
    description: "A collection problem.",
  };
  assert.equal(commands.safeParse(dispute).success, true);
  assert.equal(
    commands.safeParse({ ...dispute, description: "  " }).success,
    false,
  );
  assert.equal(
    commands.safeParse({ ...dispute, reason: "REFUND" }).success,
    false,
  );
  assert.equal(
    commands.safeParse({ ...dispute, actorId: randomUUID() }).success,
    false,
  );
  const decision = {
    operation: "review-handover-dispute",
    communityId: scope,
    id: randomUUID(),
    version: 1,
    decision: "RELEASE",
    reason: "Reviewed the case.",
  };
  assert.equal(commands.safeParse(decision).success, true);
  assert.equal(commands.safeParse({ ...decision, version: 0 }).success, false);
  assert.equal(commands.safeParse({ ...decision, reason: " " }).success, false);
});

test("AC-FRM-029 requires explicit acknowledgement to record a missed pickup", () => {
  const report = {
    operation: "report-missed-appointment",
    communityId: scope,
    conversationId: randomUUID(),
    appointmentId: randomUUID(),
    agree: true,
  };
  assert.equal(commands.safeParse(report).success, true);
  assert.equal(commands.safeParse({ ...report, agree: false }).success, false);
  assert.equal(
    commands.safeParse({ ...report, appointmentId: "not-an-id" }).success,
    false,
  );
});
test("AC-UX-12 accepts a scoped desired bookmark state and rejects caller identity", () => {
  const bookmark = {
    operation: "set-saved-item",
    communityId: scope,
    listingId: randomUUID(),
    saved: true,
  };
  assert.ok(commands.safeParse(bookmark).success);
  assert.ok(commands.safeParse({ ...bookmark, saved: false }).success);
  assert.ok(!commands.safeParse({ ...bookmark, saved: "toggle" }).success);
  assert.ok(!commands.safeParse({ ...bookmark, userId: randomUUID() }).success);
  assert.ok(!commands.safeParse({ ...bookmark, listingId: "bad" }).success);
});

test("AC-FRM-018-02 accepts partial working drafts without relaxing publishing validation", () => {
  const fields = {
    title: "Partial",
    description: "",
    categoryId: "",
    condition: "Good",
    priceType: "FIXED",
    amount: "2.",
    availableFrom: "",
    availableUntil: "",
    collectBy: "",
  };
  const draft = {
    operation: "save-compose-draft",
    communityId: scope,
    id: randomUUID(),
    version: 0,
    fields,
  };
  assert.equal(commands.safeParse(draft).success, true);
  assert.equal(
    commands.safeParse({ ...draft, listingId: randomUUID() }).success,
    false,
  );
  assert.equal(
    commands.safeParse({
      ...draft,
      fields: { ...fields, availableFrom: "invalid" },
    }).success,
    false,
  );
  assert.equal(
    commands.safeParse({
      ...draft,
      media: [{ name: "x", kind: "image", url: "data:text/html;base64,abcd" }],
    }).success,
    false,
  );
  assert.equal(
    commands.safeParse({ operation: "submit", communityId: scope, ...fields })
      .success,
    false,
  );
});
