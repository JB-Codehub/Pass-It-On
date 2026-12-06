import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import pg from "pg";

const origin = new URL(process.env.PIO_WEB_URL);
const dbUrl = new URL(process.env.PIO_BDD_DATABASE_URL);
assert.equal(origin.hostname, "127.0.0.1");
assert.equal(dbUrl.hostname, "127.0.0.1");
assert.match(dbUrl.pathname, /^\/pio_bdd_[a-f0-9]{32}$/);
const output = "docs/14-screen-gallery";
const desktop = { width: 1440, height: 1000 };
const mobile = { width: 390, height: 844 };
const entries = [];
const db = new pg.Client({ connectionString: dbUrl.href });
const browser = await chromium.launch(
  process.env.PIO_BROWSER ? { executablePath: process.env.PIO_BROWSER } : {},
);

const navigate = (page, href) =>
  page.goto(href, { waitUntil: "domcontentloaded" });
const newPage = async () =>
  (
    await browser.newContext({
      baseURL: origin.href,
      viewport: desktop,
      reducedMotion: "reduce",
    })
  ).newPage();
const button = (page, name) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const heading = (page, name) =>
  page
    .getByRole("heading", { name, exact: typeof name === "string" })
    .first()
    .waitFor();
const menu = (page, name) =>
  button(page.getByRole("complementary", { name: "Main menu" }), name).click();

async function call(page, path, body, csrf) {
  const response =
    body === undefined
      ? await page.request.get("/api/v1/" + path)
      : await page.request.post("/api/v1/" + path, {
          headers: {
            Origin: origin.origin,
            "X-CSRF-Token": csrf ?? "",
            "Idempotency-Key": randomUUID(),
          },
          data: body,
        });
  assert.ok(
    response.ok(),
    `${body?.operation ?? path.split("?")[0]} returned ${response.status()}`,
  );
  return response.json();
}

async function capture(page, id, name, source) {
  entries.push({ id, name, source });
  try {
    for (const [size, viewport] of Object.entries({ desktop, mobile })) {
      await page.setViewportSize(viewport);
      await page.evaluate(async () => {
        window.scrollTo(0, 0);
        await document.fonts.ready;
        await Promise.race([
          Promise.allSettled(
            Array.from(document.images, (image) => {
              image.loading = "eager";
              return image.decode();
            }),
          ),
          new Promise((resolve) => setTimeout(resolve, 5000)),
        ]);
      });
      const dialog = page.locator("dialog[open]");
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        id + " exceeds the " + size + " viewport",
      );
      const qr = page.getByRole("img", { name: "Resident invitation QR code" });
      if (id === "share-invitation") {
        const frame = await dialog.boundingBox();
        const code = await qr.boundingBox();
        assert.ok(
          frame &&
            code &&
            code.x >= frame.x &&
            code.x + code.width <= frame.x + frame.width,
          "Registration QR exceeds the " + size + " dialog",
        );
      }
      await page.screenshot({
        path: `${output}/images/${id}-${size}.jpg`,
        type: "jpeg",
        quality: 83,
        fullPage: (await dialog.count()) === 0,
        animations: "disabled",
        mask: [
          page.getByRole("img", { name: /invitation QR code/i }),
          page.getByLabel("Registration URL", { exact: true }),
          page.locator('input[autocomplete="off"][type="password"]'),
        ],
        maskColor: "#dce9dd",
      });
    }
  } finally {
    await page.setViewportSize(desktop);
  }
  console.log(id);
}

const afterMinutes = (n) => new Date(Date.now() + n * 60000).toISOString();
const name = "Courtyard Gardens";
await mkdir(output + "/images", { recursive: true });
await db.connect();
try {
  const guest = await newPage();
  const staff = await newPage();
  await navigate(guest, "/");
  await heading(guest, /Good things deserve another home/);
  await capture(guest, "welcome", "Public welcome", "/");
  await navigate(guest, "/login");
  await heading(guest, "Sign in");
  await capture(guest, "login", "Sign in and password visibility", "/login");
  const loginRequest = "**/api/v1/auth/login";
  const mockFailure = (status) =>
    guest.route(loginRequest, (route) =>
      route.fulfill({ status, json: { message: "Synthetic response" } }),
    );
  await mockFailure(401);
  await guest.getByLabel("Phone number or username").fill("sample.resident");
  await guest.getByLabel("Password", { exact: true }).fill("synthetic-example");
  await button(guest, "Sign in").click();
  await guest
    .getByText("Check your phone number, username, and password.")
    .waitFor();
  await capture(
    guest,
    "sign-in-error",
    "Inline sign-in error",
    "/login → Invalid credentials",
  );
  await guest.unroute(loginRequest);
  await mockFailure(429);
  await button(guest, "Sign in").click();
  await guest.getByText("Too many attempts. Try again later.").waitFor();
  await capture(
    guest,
    "sign-in-warning",
    "Rate-limit warning",
    "/login → Too many attempts",
  );
  await guest.unroute(loginRequest);
  await navigate(guest, "/staff-security");
  await heading(guest, "Verify your staff passkey");
  await capture(
    guest,
    "staff-passkey",
    "Staff passkey prompt",
    "/staff-security (prompt only)",
  );
  await navigate(guest, "/marketplace");
  await heading(guest, "Sign-in required");
  await capture(
    guest,
    "sign-in-required",
    "Sign-in required",
    "Protected market, HTTP 401",
  );
  await navigate(guest, "/join/unavailable");
  await heading(guest, "Invitation unavailable");
  await capture(
    guest,
    "invalid-invite",
    "Unavailable invitation",
    "/join/[token]",
  );
  await navigate(guest, "/screen-gallery-missing");
  await heading(guest, /This page could not be found/);
  await capture(
    guest,
    "not-found",
    "Page not found",
    "Unknown route, HTTP 404",
  );

  await call(staff, "auth/login", {
    phone: "+12025550199",
    password: process.env.PIO_BDD_PASSWORD,
  });
  const admin = await call(staff, "workspace?mode=admin");
  const cover = await readFile(
    "public/assets/banners/community-sharing.webp",
    "base64",
  );
  const { id: scope } = await call(
    staff,
    "workspace",
    {
      operation: "community",
      name,
      slug: "courtyard-gardens",
      city: "Dubai",
      address: "Courtyard Walk",
      location: "Dubai",
      about:
        "A neighbourhood space to find pre-loved items and share what you no longer need.",
      rules:
        "Keep conversations respectful and agree on a pickup time before collection.",
      memberApproval: "MANUAL",
      postApproval: "MANUAL",
      cover,
    },
    admin.csrf,
  );
  const manage = (operation, fields) =>
    call(
      staff,
      "workspace",
      { communityId: scope, operation, ...fields },
      admin.csrf,
    );
  await manage("activate-community", { id: scope, version: 1 });
  const inviteLinks = [];
  for (let i = 0; i < 3; i++) {
    const { id } = await manage("invite", { maxUses: 2 });
    inviteLinks.push((await call(staff, `invitations/${id}/share`)).token);
  }
  await navigate(guest, "/join/" + inviteLinks[0]);
  await heading(guest, "Join " + name);
  await capture(
    guest,
    "resident-registration",
    "Invitation and resident registration",
    "/join/[token]",
  );

  const residents = [];
  for (const [i, person] of [
    "Maya Reed",
    "Sam Park",
    "Nadia Miller",
  ].entries()) {
    const page = await newPage();
    const password = randomBytes(18).toString("hex");
    await call(page, "auth/register", {
      token: inviteLinks[i],
      name: person,
      phone: "+1202555012" + i,
      password,
      confirmPassword: password,
      residentType: "TENANT",
      building: "Courtyard",
      unit: "12",
    });
    residents.push({ page, person });
  }
  const [seller, buyer, pending] = residents.map((r) => r.page);
  await navigate(pending, "/pending");
  await heading(pending, "Pending approval");
  await capture(
    pending,
    "pending-membership",
    "Pending membership",
    "/pending",
  );
  await navigate(pending, "/marketplace");
  await heading(pending, "Community access restricted");
  await capture(
    pending,
    "community-access-restricted",
    "Membership access restricted",
    "Protected market, HTTP 403",
  );
  const communityWorkspace = await call(
    staff,
    "workspace?mode=admin&community=" + scope,
  );
  for (const member of communityWorkspace.members.filter(
    (m) => m.name !== residents[2].person,
  ))
    await manage("approve-member", { id: member.id, version: member.version });

  const sellerState = await call(seller, "workspace?mode=resident");
  const buyerState = await call(buyer, "workspace?mode=resident");
  const send = (page, csrf) => (operation, fields) =>
    call(page, "workspace", { communityId: scope, operation, ...fields }, csrf);
  const sell = send(seller, sellerState.csrf);
  const buy = send(buyer, buyerState.csrf);
  const { id: furniture } = await sell("suggest", { name: "Furniture" });
  const { id: home } = await sell("suggest", { name: "Home & Living" });
  const assets = {
    "Oak side chair": "dining-chair",
    "Reading lamp": "table-lamp",
    "Plant stand": "indoor-plant",
    "Entryway stool": "lounge-chair",
    "Ceramic vase": "indoor-plant",
    "Nesting tables": "coffee-table",
    "Woven storage basket": "book-stack",
  };
  const second = await readFile(
    "src/tests/fixtures/uploads/listing/item-photo.jpg",
    "base64",
  );
  const items = new Map();
  for (const [title, categoryId, priceType, amount, status] of [
    ["Oak side chair", furniture, "NEGOTIABLE", "125", "published"],
    ["Reading lamp", home, "FIXED", "65", "published"],
    ["Plant stand", home, "FREE", "0", "published"],
    ["Entryway stool", furniture, "FREE", "0", "published"],
    ["Ceramic vase", home, "FREE", "0", "published"],
    ["Nesting tables", furniture, "FIXED", "180", "review"],
    ["Woven storage basket", home, "FIXED", "25", "draft"],
  ]) {
    const photo = await readFile(
      `public/assets/listings/${assets[title]}.webp`,
      "base64",
    );
    const { id } = await sell("submit", {
      title,
      categoryId,
      priceType,
      amount,
      condition: "Good",
      description:
        "A well-kept pre-loved piece, available for collection from Courtyard Gardens.",
      draft: status === "draft",
      media: [
        { kind: "image", data: photo },
        { kind: "image", data: second },
      ],
    });
    items.set(title, id);
    if (status === "published") await manage("publish", { id, version: 1 });
  }

  const { id: provider } = await manage("provider", {
    name: "Courtyard Repairs",
    note: "Synthetic provider cleared for this gallery.",
    until: afterMinutes(1440 * 100).slice(0, 10),
  });
  await manage("offer", {
    title: "Furniture tune-up",
    description: "Help tightening joints and refreshing well-used furniture.",
    providerId: provider,
    categoryId: home,
    priceType: "STARTING_FROM",
    amount: "60",
  });
  await manage("announce", {
    title: "Saturday swap table",
    body: "Bring small, clean items to share in the community lounge.",
    notify: true,
    pinned: true,
  });

  async function makeDeal(title, amount, offset) {
    const { id: conversationId } = await buy("start-chat", {
      listingId: items.get(title),
    });
    const actor = (command) => (operation, fields) =>
      command(operation, { conversationId, ...fields });
    const b = actor(buy),
      s = actor(sell);
    await b("send-message", {
      body: "Could we meet in the courtyard for collection?",
    });
    await s("send-message", {
      body: "Yes, the courtyard entrance works for me.",
    });
    await b("request-reservation", { amount, agree: true });
    const {
      rows: [r],
    } = await db.query(
      "SELECT id FROM listing_reservations WHERE conversation_id=$1",
      [conversationId],
    );
    await s("respond-reservation", { id: r.id, decision: "ACCEPT" });
    if (offset) {
      await b("propose-appointment", {
        kind: "PICKUP",
        startsAt: afterMinutes(offset),
        endsAt: afterMinutes(offset + 25),
      });
      const {
        rows: [a],
      } = await db.query(
        "SELECT id FROM listing_appointments WHERE conversation_id=$1",
        [conversationId],
      );
      await s("respond-appointment", { id: a.id, decision: "ACCEPT" });
      if (title === "Entryway stool") {
        await db.query(
          "UPDATE listing_appointments SET starts_at=now()-interval '2 hours',ends_at=now()-interval '1 hour' WHERE id=$1",
          [a.id],
        );
      }
    }
    return { id: r.id, b, s };
  }
  await makeDeal("Oak side chair", "125", 90);
  await makeDeal("Entryway stool", "0", 30);
  const completed = await makeDeal("Ceramic vase", "0");
  const confirmation = {
    reservationId: completed.id,
    itemConfirmed: true,
    agree: true,
  };
  await completed.b("confirm-handover", confirmation);
  await completed.s("confirm-handover", confirmation);
  const dispute = await makeDeal("Plant stand", "0");
  await dispute.b("open-handover-dispute", {
    reservationId: dispute.id,
    reason: "ITEM",
    description:
      "We disagree about whether the item was collected at the agreed time.",
  });

  await navigate(buyer, "/marketplace/home");
  await heading(buyer, "Community home");
  await capture(buyer, "resident-home", "Resident home", "/marketplace/home");
  await navigate(buyer, "/marketplace");
  await heading(buyer, "Marketplace");
  await buyer
    .locator(".shopTile")
    .filter({ hasText: "Reading lamp" })
    .waitFor();
  await capture(buyer, "marketplace", "Marketplace results", "/marketplace");
  await button(buyer, "Filters").click();
  await capture(
    buyer,
    "marketplace-filters",
    "Expanded marketplace filters",
    "Marketplace → Filters",
  );
  await navigate(buyer, "/marketplace");
  await buyer.locator(".shopTile").filter({ hasText: "Reading lamp" }).click();
  await heading(buyer, "Reading lamp");
  await capture(
    buyer,
    "listing-details",
    "Listing details and gallery",
    "Marketplace → listing",
  );
  await button(buyer, "Save Reading lamp").click();
  await buyer
    .getByRole("button", { name: "Save Reading lamp", pressed: true })
    .waitFor();
  await buy("set-saved-item", {
    listingId: items.get("Oak side chair"),
    saved: true,
  });
  await navigate(buyer, "/saved");
  await heading(buyer, "Saved items");
  await buyer
    .locator(".shopTile")
    .filter({ hasText: "Reading lamp" })
    .waitFor();
  await capture(
    buyer,
    "saved-items",
    "Saved items",
    "/saved or resident menu → Saved items",
  );
  await db.query("UPDATE listings SET status='WITHDRAWN' WHERE id=$1", [
    items.get("Reading lamp"),
  ]);
  await buyer.reload({ waitUntil: "domcontentloaded" });
  await buyer.getByText("Listing unavailable", { exact: true }).waitFor();
  await capture(
    buyer,
    "saved-unavailable",
    "Unavailable saved item",
    "Saved items → Unavailable listing",
  );
  await db.query("UPDATE listings SET status='PUBLISHED' WHERE id=$1", [
    items.get("Reading lamp"),
  ]);
  await navigate(buyer, "/marketplace");
  for (const [name, id, label] of [
    ["Offers & services", "resident-services", "Resident offers and services"],
    ["Announcements", "resident-announcements", "Resident announcements"],
  ]) {
    await menu(buyer, name);
    await heading(buyer, name);
    await capture(buyer, id, label, `Marketplace workspace → ${name}`);
  }
  await menu(buyer, "Community");
  await heading(buyer, "About this community");
  await capture(
    buyer,
    "resident-community",
    "Resident community information",
    "Marketplace workspace → Community",
  );
  await button(buyer, "Notifications").click();
  await heading(buyer, "Notifications");
  await capture(
    buyer,
    "notifications",
    "Notifications and alert preferences",
    "Marketplace toolbar → Notifications",
  );
  await buyer
    .getByLabel("Profile image", { exact: true })
    .setInputFiles("public/assets/avatars/resident.webp");
  await button(buyer, "Save photo").waitFor();
  await capture(
    buyer,
    "profile",
    "Profile photo control",
    "Marketplace toolbar → Profile",
  );
  await button(buyer, "Cancel").click();

  await menu(buyer, "Chat");
  await button(buyer, /Oak side chair/).click();
  await heading(buyer, "Oak side chair");
  await capture(
    buyer,
    "chat",
    "Conversation and inbox",
    "Marketplace workspace → Chat",
  );
  await button(buyer, "Appointment").click();
  await buyer.getByText("CONFIRMED", { exact: true }).waitFor();
  await capture(
    buyer,
    "appointment",
    "Confirmed pickup and reschedule action",
    "Chat → Appointment",
  );
  await button(buyer, "Reservation").click();
  await buyer.getByText("Confirm handover", { exact: true }).first().waitFor();
  await capture(
    buyer,
    "handover",
    "Reservation and cash handover form",
    "Chat → Reservation",
  );
  await buyer.getByText("Report a handover problem", { exact: true }).click();
  await capture(
    buyer,
    "dispute-form",
    "Handover dispute form",
    "Chat → Reservation → Report a handover problem",
  );
  await navigate(seller, "/marketplace");
  await menu(seller, "Chat");
  await button(seller, /Entryway stool/).click();
  await button(seller, "Appointment").click();
  await seller.getByText("Report missed pickup", { exact: true }).click();
  await capture(
    seller,
    "missed-pickup-form",
    "Report a missed pickup",
    "Chat → Appointment → Report missed pickup",
  );
  await seller.getByLabel("The pickup did not take place.").check();
  await button(seller, "Record missed pickup").click();
  await seller.getByText("Missed pickup", { exact: true }).waitFor();
  await menu(buyer, "Transactions");
  await buyer.getByText("Missed pickup", { exact: true }).waitFor();
  await capture(
    buyer,
    "transactions",
    "Transaction outcomes including a missed pickup and dispute",
    "Marketplace workspace → Transactions",
  );

  await navigate(seller, "/marketplace/my-posts");
  await heading(seller, "My posts");
  await capture(
    seller,
    "my-posts",
    "My posts and listing workflow status",
    "/marketplace/my-posts",
  );
  await button(seller, "Add post").click();
  await heading(seller, "Add post");
  await capture(
    seller,
    "add-post",
    "Add post and drag-and-drop uploader",
    "My posts → Add post",
  );
  await button(seller, "Back to my posts").click();
  await button(
    seller.locator(".demoRow").filter({ hasText: "Woven storage basket" }),
    "Edit",
  ).click();
  await heading(seller, "Edit post");
  await capture(
    seller,
    "edit-post",
    "Edit an existing draft",
    "My posts → Edit",
  );

  await navigate(staff, "/admin?community=" + scope);
  await heading(staff, "Admin home");
  await capture(staff, "admin-home", "Administration home", "/admin");
  await navigate(staff, "/admin?view=community");
  await heading(staff, "Communities");
  await capture(
    staff,
    "communities",
    "Community directory",
    "/admin?view=community",
  );
  await button(staff, "Add community").click();
  await staff.getByRole("dialog", { name: "Add community" }).waitFor();
  await capture(
    staff,
    "add-community",
    "Add community draft form",
    "Communities → Add community",
  );
  await navigate(staff, `/admin?view=community&community=${scope}`);
  await heading(staff, name);
  await capture(
    staff,
    "community-details",
    "Community details, metrics and invitations",
    "Communities → Community card",
  );
  await staff.getByText("Inspect listing", { exact: true }).click();
  await capture(
    staff,
    "listing-moderation",
    "Listing moderation and rejection form",
    "Community details → Listing review → Inspect listing",
  );
  await staff.getByText("Inspect listing", { exact: true }).click();
  await button(staff, "Community settings").click();
  await staff.getByRole("dialog").waitFor();
  await capture(
    staff,
    "community-settings",
    "Community settings and approval policy",
    "Community details → Community settings",
  );
  await staff.getByRole("button", { name: "Close form" }).click();
  await button(staff, "Invite resident").click();
  await staff.getByRole("dialog", { name: "Invite residents" }).waitFor();
  await capture(
    staff,
    "invite-resident",
    "Invitation options",
    "Community details → Invite resident",
  );
  await button(staff, "Create QR & link").click();
  await staff
    .getByRole("img", { name: "Resident invitation QR code" })
    .waitFor();
  await capture(
    staff,
    "share-invitation",
    "Share invitation with QR and link masked",
    "Invite resident → Create QR & link",
  );
  await button(staff, "Close form").click();
  await menu(staff, "Users");
  await heading(staff, "Users");
  await capture(
    staff,
    "admin-users",
    "User statistics and approval list",
    "Administration → Users",
  );
  await menu(staff, "Admin");
  await heading(staff, "Administrators");
  await capture(
    staff,
    "administrators",
    "Administrator list and add form",
    "Administration → Admin",
  );
  await staff.getByLabel("Full name").fill("Jules West");
  await staff.getByLabel("Phone with country code").fill("+12025550126");
  await button(staff, "Add administrator").click();
  const activation = await staff
    .getByRole("link", { name: "Open admin activation link" })
    .getAttribute("href");
  await navigate(guest, activation);
  await heading(guest, "Activate your admin account for " + name);
  await capture(
    guest,
    "staff-activation",
    "Invited staff activation",
    "/join/[token] → Staff invitation",
  );
  for (const [section, add] of [
    ["Providers", "Add provider"],
    ["Services", "Add service"],
    ["Announcements", "Add announcement"],
  ]) {
    const id = section.toLowerCase();
    await navigate(staff, `/admin?community=${scope}&view=${id}`);
    await heading(staff, section);
    await capture(
      staff,
      "admin-" + id,
      section + " management",
      `Administration → ${section}`,
    );
    await navigate(staff, `/admin?community=${scope}&view=${id}&add=1`);
    await heading(staff, add);
    await capture(
      staff,
      "admin-" + id + "-form",
      add + " form",
      `Administration → ${section} → ${add}`,
    );
  }
  await navigate(staff, "/admin/deals");
  await heading(staff, "Deal oversight");
  await capture(
    staff,
    "deal-oversight",
    "Dispute review queue",
    "/admin/deals",
  );
  await navigate(staff, "/admin/deals?case=" + dispute.id);
  await heading(staff, "Handover details");
  await staff
    .getByText("Messages available when the case was opened", { exact: true })
    .click();
  await capture(
    staff,
    "deal-review",
    "Dispute evidence and decision",
    "Deal oversight → Review case",
  );
  await manage("review-handover-dispute", {
    id: dispute.id,
    version: 1,
    decision: "RELEASE",
    reason:
      "Reviewed the conversation and released the reservation without recording a sale.",
  });
  await staff.reload();
  await heading(staff, "Resolution");
  await capture(
    staff,
    "deal-resolved",
    "Released dispute and recorded outcome",
    "Deal oversight → Released case",
  );

  for (const [id, route, label] of [
    ["reference-home", "/reference/home", "Resident home design"],
    ["reference-marketplace", "/reference/marketplace", "Marketplace design"],
    [
      "reference-listing",
      "/reference/listing/olive-sofa",
      "Listing details design",
    ],
    ["reference-sell", "/reference/sell", "Listing composer design"],
    ["reference-admin", "/reference/admin", "Moderation queue design"],
  ]) {
    await navigate(guest, route);
    await guest.locator("h1").first().waitFor();
    await capture(guest, id, label, route);
  }

  const sections = [
    [
      "Public access",
      (id) =>
        entries.findIndex((x) => x.id === id) <
        entries.findIndex((x) => x.id === "resident-home"),
    ],
    [
      "Resident workspace",
      (id) =>
        entries.findIndex((x) => x.id === id) >=
          entries.findIndex((x) => x.id === "resident-home") &&
        entries.findIndex((x) => x.id === id) <
          entries.findIndex((x) => x.id === "admin-home"),
    ],
    [
      "Administration",
      (id) =>
        !id.startsWith("reference-") &&
        entries.findIndex((x) => x.id === id) >=
          entries.findIndex((x) => x.id === "admin-home"),
    ],
    ["Synthetic design references", (id) => id.startsWith("reference-")],
  ];
  const gallery = [
    "# Pass It On screen gallery",
    "",
    `${entries.length} screens and representative workflow states, each captured at 1440px desktop and 390px mobile.`,
    "",
    "The public access, resident and administration sections show the running local app with isolated synthetic data. The design references use built-in reference fixtures. Invitation credentials and QR codes are masked. Screenshots record visible states at capture time.",
    "",
    "The [page registry](../PAGE_REGISTRY.md) lists the target routes and remaining screens. Several working views open as tabs, dialogs or panels inside the resident or staff workspace. The **Open in the app** column shows those entry points. Pages still planned have no screenshots.",
    "",
    ...sections.flatMap(([title, includes]) => [
      `## ${title}`,
      "",
      "| Screen or state | Open in the app | Desktop | Mobile |",
      "| --- | --- | --- | --- |",
      ...entries
        .filter(({ id }) => includes(id))
        .map(
          ({ id, name, source }) =>
            `| ${name} | ${source} | [Desktop](images/${id}-desktop.jpg) | [Mobile](images/${id}-mobile.jpg) |`,
        ),
      "",
    ]),
    "## Refresh the gallery",
    "",
    "Start the local PostgreSQL service and run `npm run build`. Install Playwright Chromium or set `PIO_BROWSER` to a compatible executable. Run `node scripts/test-portal.mjs --screen-gallery` from the repository root. It creates and removes a disposable local PostgreSQL database and writes the gallery and images here. The runner rejects database and website hosts outside loopback.",
    "",
  ].join("\n");
  await writeFile(output + "/README.md", gallery);
  console.log(
    `${entries.length} screens and ${entries.length * 2} screenshots captured.`,
  );
} finally {
  await db.end();
  await browser.close();
}
