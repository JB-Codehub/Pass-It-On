import { Given, When, Then, After } from "@cucumber/cucumber";
import assert from "node:assert/strict";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import { readFile, mkdir } from "node:fs/promises";
import { createResidentInvitation } from "./admin-login.mjs";
import pg from "pg";
const photo = "src/tests/fixtures/uploads/listing/item-photo.webp";
const other = "src/tests/fixtures/uploads/listing/item-photo.jpg";
Then(
  "a Super Admin can invite and activate another Super Admin without a community",
  async function () {
    const page = this.page;
    await page.goto("/admin?view=admin");
    await page.getByRole("button", { name: "Add admin", exact: true }).click();
    const form = page.getByRole("dialog", { name: "Add administrator" });
    await form.getByLabel("Role", { exact: true }).selectOption("SUPER_ADMIN");
    assert.equal(
      await form.getByLabel("Community", { exact: true }).count(),
      0,
    );
    const name = "Synthetic Platform Delegate";
    const phone = "+1202" + String(randomInt(1000000, 9999999));
    const password = randomBytes(20).toString("hex");
    await form.getByLabel("Full name").fill(name);
    await form.getByLabel("Phone with country code").fill(phone);
    await form
      .getByRole("button", { name: "Add administrator", exact: true })
      .click();
    const activation = page.getByRole("link", {
      name: "Open admin activation link",
    });
    await activation.waitFor();
    const context = await this.context
      .browser()
      .newContext({ baseURL: process.env.PIO_WEB_URL });
    this.extra ??= [];
    this.extra.push(context);
    const delegate = await context.newPage();
    await delegate.goto(await activation.getAttribute("href"));
    await delegate
      .getByRole("heading", {
        name: "Activate your admin account for Pass It On",
      })
      .waitFor();
    await delegate.getByLabel("Phone number with country code").fill(phone);
    await delegate
      .getByLabel("Password (12 or more characters)", { exact: true })
      .fill(password);
    await delegate
      .getByLabel("Confirm password", { exact: true })
      .fill(password);
    await delegate.getByRole("button", { name: "Activate account" }).click();
    await delegate.waitForURL("**/login");
    await delegate.getByLabel("Phone number").fill(phone);
    await delegate.getByLabel("Password", { exact: true }).fill(password);
    await delegate.getByRole("button", { name: "Sign in" }).click();
    await delegate.getByRole("heading", { name: "Admin home" }).waitFor();
    await delegate
      .getByRole("button", { name: "Community", exact: true })
      .first()
      .click();
    await delegate
      .getByRole("button", { name: "Add community", exact: true })
      .waitFor();
  },
);
Then(
  "I can post an item in the admin composer without resident membership",
  async function () {
    const page = this.page;
    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .getByRole("button", { name: "Post & Sell", exact: true })
      .last()
      .click();
    await page.getByRole("button", { name: "Add post", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Add post" });
    await dialog.getByLabel("Item title").fill("Synthetic staff lamp");
    await dialog
      .getByLabel("Description", { exact: true })
      .fill("A lamp listed by the community team.");
    await dialog.getByLabel("Find category").fill("Lighting");
    await dialog
      .getByRole("button", { name: "Add category", exact: true })
      .click();
    await dialog
      .getByRole("button", { name: "Lighting", pressed: true })
      .waitFor();
    await dialog.getByLabel("Listing media").setInputFiles(photo);
    await dialog.getByAltText("item-photo.webp").waitFor();
    await mkdir("reports/portal", { recursive: true });
    await dialog.screenshot({
      path: "reports/portal/staff-listing-mobile.png",
    });
    await dialog
      .getByRole("button", { name: "Submit post", exact: true })
      .click();
    await dialog.waitFor({ state: "hidden" });
    await page
      .locator(".demoRow")
      .filter({ hasText: "Synthetic staff lamp" })
      .getByText("Published", { exact: true })
      .waitFor();
  },
);
async function resident(world, name, href) {
  const context = await world.context
    .browser()
    .newContext({
      baseURL: process.env.PIO_WEB_URL,
      ...(process.env.PIO_SANDBOX_VIDEO && {
        viewport: { width: 1280, height: 800 },
        recordVideo: { dir: process.env.PIO_SANDBOX_VIDEO, size: { width: 1280, height: 800 } },
      }),
    });
  world.extra ??= [];
  world.extra.push(context);
  const page = await context.newPage();
  await page.goto(href);
  const pass = randomBytes(20).toString("hex");
  const phone = "+1202" + String(randomInt(1000000, 9999999));
  world.residentPhones ??= {};
  world.residentPhones[name] = phone;
  world.residentCredentials ??= {};
  world.residentCredentials[name] = { phone, password: pass };
  for (const [key, value] of Object.entries({
    name,
    phone,
    password: pass,
    confirmPassword: pass,
    building: "Test",
    unit: "Synthetic",
  }))
    await page.locator('input[name="' + key + '"]').fill(value);
  await page.locator('select[name="residentType"]').selectOption("OWNER");
  await page.getByRole("button", { name: "Request membership" }).click();
  await page.waitForURL("**/pending");
  await world.page.reload();
  await world.page
    .locator("li")
    .filter({ hasText: name })
    .getByRole("button", { name: "Approve", exact: true })
    .click();
  await world.page
    .locator("li")
    .filter({ hasText: name })
    .getByRole("button", { name: "Approve", exact: true })
    .waitFor({ state: "hidden" });
  await page.goto("/marketplace");
  await page
    .getByRole("heading", { name: "Marketplace", exact: true })
    .waitFor();
  return page;
}
After(async function () {
  for (const c of this.extra ?? []) await c.close();
});
Given(
  "two registered and approved residents of this community",
  async function () {
    this.seller = await resident(this, "Synthetic Seller", this.residentInvite);
    const next = await createResidentInvitation(this.page);
    this.buyer = await resident(this, "Synthetic Neighbour", next);
  },
);
When(
  "the seller adds a category and can select it immediately",
  async function () {
    assert.equal(
      await this.seller
        .getByRole("button", { name: "Add category", exact: true })
        .count(),
      0,
    );
    await this.seller.getByLabel("Find category").fill("Household exchanges");
    await this.seller
      .getByRole("button", { name: "Add category", exact: true })
      .click();
    await this.seller
      .getByRole("button", { name: "Household exchanges", pressed: true })
      .waitFor();
    assert.equal(
      await this.seller.getByText("Category added.", { exact: true }).count(),
      0,
    );
  },
);
When(
  "the seller drops listing photos and a video and submits for review",
  async function () {
    const clip = execFileSync(
      ffmpeg.path,
      [
        "-loglevel",
        "error",
        "-f",
        "lavfi",
        "-i",
        "color=c=green:s=160x120:d=1",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "frag_keyframe+empty_moov",
        "-f",
        "mp4",
        "pipe:1",
      ],
      { windowsHide: true },
    );
    const fixture = [
      {
        name: "Cover.webp",
        type: "image/webp",
        data: await readFile(photo, "base64"),
      },
      {
        name: "Side.jpg",
        type: "image/jpeg",
        data: await readFile(other, "base64"),
      },
      { name: "Demo.mp4", type: "video/mp4", data: clip.toString("base64") },
    ];
    await this.seller
      .getByRole("button", { name: "Choose photos or video" })
      .evaluate((zone, files) => {
        const dataTransfer = new DataTransfer();
        for (const f of files) {
          dataTransfer.items.add(
            new File(
              [Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0))],
              f.name,
              { type: f.type },
            ),
          );
        }
        zone.dispatchEvent(
          new DragEvent("drop", { bubbles: true, dataTransfer }),
        );
      }, fixture);
    await this.seller.getByLabel("Item title").fill("Demo reading lamp");
    const visibility = this.seller.getByRole("checkbox", {
      name: "Show in Global marketplace",
    });
    assert.equal(await visibility.isChecked(), false);
    await visibility.check();
    const original = this.seller.viewportSize();
    const visibilityGroup = this.seller.getByRole("group", {
      name: "Listing visibility",
    });
    await mkdir("reports/portal", { recursive: true });
    for (const width of [390, 1440]) {
      await this.seller.setViewportSize({ width, height: 900 });
      await visibilityGroup.screenshot({
        path: "reports/portal/listing-visibility-" + width + ".png",
      });
      assert.ok(
        await this.seller.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    if (original) await this.seller.setViewportSize(original);
    await this.seller
      .getByLabel("Description", { exact: true })
      .fill("Adjustable reading lamp for collection.");
    await this.seller
      .getByRole("button", { name: "Household exchanges" })
      .click();
    await mkdir("reports/portal", { recursive: true });
    await this.seller.screenshot({ path: "reports/portal/composer.png" });
    await this.seller.getByRole("button", { name: "Save draft" }).click();
    await this.seller.getByRole("heading", { name: "My posts" }).waitFor();

    await this.seller
      .getByRole("button", { name: "Edit", exact: true })
      .click();
    assert.equal(
      await this.seller.getByLabel("Item title").inputValue(),
      "Demo reading lamp",
    );
    await this.seller.getByAltText("Saved listing photo").first().waitFor();
    assert.equal(await visibility.isChecked(), true);
    await this.seller
      .getByLabel("Description", { exact: true })
      .fill("Adjustable reading lamp with collection details.");
    await this.seller
      .getByRole("button", { name: "Submit post", exact: true })
      .click();
    await this.seller
      .getByText("Pending approval", { exact: true })
      .first()
      .waitFor();
  },
);
Then(
  "the neighbour cannot see the listing before publication",
  async function () {
    await this.buyer.reload();
    assert.equal(
      await this.buyer
        .locator(".shopTile")
        .filter({ hasText: "Demo reading lamp" })
        .count(),
      0,
    );
  },
);
When("staff reviews the gallery and publishes the listing", async function () {
  await this.page.reload();
  await this.page.getByText("Inspect listing", { exact: true }).click();
  await this.page.getByRole("heading", { name: "Demo reading lamp" }).waitFor();
  await this.page.getByRole("button", { name: "Publish", exact: true }).click();
  await this.page
    .getByRole("button", { name: "Publish", exact: true })
    .waitFor({ state: "hidden" });
});
Then(
  "a resident from another community can view the opt-in listing in Global marketplace",
  async function () {
    const existingAdminUrl = this.page.url();
    const db = new pg.Client({
      connectionString: process.env.PIO_BDD_DATABASE_URL,
    });
    await db.connect();
    let community;
    try {
      const result = await db.query(
        "SELECT id FROM communities WHERE slug='garden-heights-demo'",
      );
      community = result.rows[0].id;
    } finally {
      await db.end();
    }
    try {
      await this.page.goto("/admin?view=community&community=" + community);
      const invite = await createResidentInvitation(this.page);
      const visitor = await resident(this, "Synthetic Global Visitor", invite);
      await visitor.getByText("No matching items in this community.").waitFor();
      await visitor
        .getByRole("button", { name: "Global marketplace", exact: true })
        .click();
      await visitor
        .locator(".shopTile")
        .filter({ hasText: "Demo reading lamp" })
        .click();
      await visitor
        .getByRole("heading", { name: "Demo reading lamp" })
        .waitFor();
      await visitor
        .getByText("This item is listed in another community.", {
          exact: false,
        })
        .waitFor();
      assert.equal(
        await visitor.getByRole("button", { name: "Chat with seller" }).count(),
        0,
      );
    } finally {
      await this.page.goto(existingAdminUrl);
    }
  },
);

Then(
  "the neighbour can browse its photos and play its private video",
  async function () {
    await this.buyer.reload();
    await this.buyer
      .locator(".shopTile")
      .filter({ hasText: "Demo reading lamp" })
      .click();
    await this.buyer
      .getByRole("heading", { name: "Demo reading lamp" })
      .waitFor();
    await this.buyer.getByRole("button", { name: "Next media" }).click();
    await this.buyer.getByText("2 / 3").waitFor();
    await this.buyer.getByRole("button", { name: "Next media" }).click();
    const video = this.buyer.locator("video");
    this.mediaPath = await video.getAttribute("src");
    const response = await this.buyer.request.get(this.mediaPath, {
      headers: { Range: "bytes=0-31" },
    });
    assert.equal(response.status(), 206);
    assert.equal((await response.body()).length, 32);
    assert.equal(response.headers()["content-type"], "video/mp4");
    await video.evaluate(async (v) => {
      v.muted = true;
      await v.play();
    });
    await this.buyer.setViewportSize({ width: 390, height: 844 });
    await this.buyer.screenshot({ path: "reports/portal/mobile-gallery.png" });
    assert.ok(
      await this.buyer.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  },
);
Then("a guest cannot access its media", async function () {
  const guest = await this.context
    .browser()
    .newContext({ baseURL: process.env.PIO_WEB_URL });
  try {
    assert.equal((await guest.request.get(this.mediaPath)).status(), 401);
  } finally {
    await guest.close();
  }
});
When("the seller changes their profile image", async function () {
  await this.seller
    .getByRole("link", { name: "My profile", exact: true })
    .click();
  await this.seller
    .getByRole("heading", { name: "My profile", exact: true })
    .waitFor();
  await this.seller
    .getByLabel("Profile image", { exact: true })
    .setInputFiles(photo);
  await this.seller
    .getByRole("button", { name: "Save changes", exact: true })
    .click();
  await this.seller.getByText("Profile saved.", { exact: true }).waitFor();
});
Then("their new avatar survives a reload", async function () {
  await this.seller.reload();
  await this.seller
    .getByRole("button", { name: "Remove photo", exact: true })
    .waitFor();
  await this.seller.getByRole("link", { name: "Back to Marketplace" }).click();
  await this.seller
    .getByRole("link", { name: "My profile", exact: true })
    .locator("img")
    .waitFor();
});
Then(
  "the seller can remove the photo and change their password",
  async function () {
    const page = this.seller;
    const credentials = this.residentCredentials["Synthetic Seller"];
    const next = randomBytes(20).toString("hex");
    await page.getByRole("link", { name: "My profile", exact: true }).click();
    await page
      .getByRole("heading", { name: "My profile", exact: true })
      .waitFor();
    const viewport = page.viewportSize();
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await page.screenshot({
        path: "reports/portal/profile-" + width + ".png",
      });
    }
    if (viewport) await page.setViewportSize(viewport);
    await page.getByRole("button", { name: "Remove photo" }).click();
    await page.getByLabel("Change password", { exact: true }).check();
    await page
      .getByLabel("Current password", { exact: true })
      .fill(credentials.password);
    await page.getByLabel("New password", { exact: true }).fill(next);
    await page
      .getByLabel("Confirm password", { exact: true })
      .fill("different-example-password");
    await page
      .getByRole("button", { name: "Save changes", exact: true })
      .click();
    await page.getByText("Passwords must match.", { exact: true }).waitFor();
    await page.getByLabel("Confirm password", { exact: true }).fill(next);
    await page
      .getByRole("button", { name: "Save changes", exact: true })
      .click();
    await page
      .getByText("Profile saved. Your other sessions were signed out.", {
        exact: true,
      })
      .waitFor();
    await page.getByRole("link", { name: "Back to Marketplace" }).click();
    const avatar = page.getByRole("link", { name: "My profile", exact: true });
    await avatar.waitFor();
    assert.equal(await avatar.locator("img").count(), 0);
    credentials.password = next;
  },
);
When(
  "staff adds a cleared provider, a service offer and an announcement",
  async function () {
    const p = this.page;
    const scope = p.getByLabel("Publishing community");
    await p.getByRole("button", { name: "Providers", exact: true }).click();
    await p.getByRole("button", { name: "Add provider", exact: true }).click();
    assert.equal(
      await scope.locator("option:checked").textContent(),
      this.communityName,
    );
    await p.getByLabel("Provider name").fill("Synthetic Repairs");
    await p.getByLabel("Clearance reference").fill("Demo review");
    await p.getByLabel("Clearance valid until").fill("2035-12-01");
    await p.getByRole("button", { name: "Add cleared provider" }).click();
    await p.getByText("Synthetic Repairs", { exact: true }).waitFor();
    await p.getByRole("button", { name: "Services", exact: true }).click();
    await p.getByRole("button", { name: "Add service", exact: true }).click();
    await p.getByLabel("Service title").fill("Lamp repair");
    await p.getByLabel("Service description").fill("Request a repair quote.");
    await p
      .getByLabel("Provider", { exact: true })
      .selectOption({ label: "Synthetic Repairs" });
    await p
      .getByLabel("Service category", { exact: true })
      .selectOption({ label: "Household exchanges" });
    await p.getByRole("button", { name: "Save draft" }).click();
    await p.getByText("DRAFT", { exact: true }).waitFor();
    await p.getByRole("button", { name: "Activate", exact: true }).click();
    await p.getByText("ACTIVE", { exact: true }).waitFor();
    await p.getByRole("button", { name: "Announcements", exact: true }).click();
    await p
      .getByRole("button", { name: "Add announcement", exact: true })
      .click();
    await p.getByLabel("Announcement title").fill("Repair day");
    await p
      .getByLabel("Announcement text")
      .fill("Residents can bring lamps on Saturday.");
    await p.getByLabel("Notify approved residents in this community").check();
    await p.getByRole("button", { name: "Publish announcement" }).click();
    await p.getByText("Repair day", { exact: true }).waitFor();
  },
);
Then("the neighbour sees the offer and announcement", async function () {
  const p = this.buyer;
  await p.reload();
  await p
    .getByRole("button", { name: "Offers & services", exact: true })
    .click();
  await p.getByRole("heading", { name: "Lamp repair" }).waitFor();
  await p.getByRole("button", { name: "Notifications", exact: true }).click();
  const alert = p.locator(".demoRow").filter({ hasText: "Repair day" });
  await alert.getByText("New", { exact: true }).waitFor();
  await alert.getByRole("button", { name: "Open", exact: true }).click();
  await p.getByRole("heading", { name: "Repair day" }).waitFor();
  await p.getByRole("button", { name: "Notifications", exact: true }).click();
  await p.getByRole("button", { name: "Unread", exact: true }).click();
  await p.getByRole("button", { name: "Preferences", exact: true }).click();
  await p.getByLabel("Community announcements", { exact: true }).uncheck();
  await p.getByRole("button", { name: "Save preferences" }).click();
  await p
    .getByText("In-app alerts", { exact: true })
    .waitFor({ state: "hidden" });
});
Then(
  "the platform admin can grant scoped administration to the seller",
  async function () {
    await this.page.getByRole("button", { name: "Admin", exact: true }).click();
    await this.page
      .getByRole("button", { name: "Add admin", exact: true })
      .click();
    await this.page.getByLabel("Full name").fill("Synthetic Seller");
    await this.page
      .getByLabel("Phone with country code")
      .fill(this.residentPhones["Synthetic Seller"]);
    await this.page
      .getByRole("button", { name: "Add administrator", exact: true })
      .click();
    await this.page
      .getByText("Synthetic Seller was added as an administrator.")
      .waitFor();
    await this.seller.goto("/admin");
    await this.seller.getByRole("heading", { name: "Admin home" }).waitFor();
  },
);

Then(
  "the neighbour can search and filter the approved listing",
  async function () {
    const p = this.buyer;
    await p.reload();
    const search = p.getByRole("searchbox", { name: "Search marketplace" });
    await search.fill("unmatched query");
    await p.getByRole("button", { name: "Search listings" }).click();
    await p.getByText("No matching items in this community.").waitFor();
    await search.fill("reading lamp");
    await p.getByRole("button", { name: "Search listings" }).click();
    await p.getByLabel("Sort by").selectOption("low");
    await p
      .locator(".shopTile")
      .filter({ hasText: "Demo reading lamp" })
      .waitFor();
    await p
      .getByRole("button", { name: "Global marketplace", exact: true })
      .click();
    await p
      .locator(".shopTile")
      .filter({ hasText: "Demo reading lamp" })
      .waitFor();
    await p.getByRole("button", { name: "My community", exact: true }).click();
    const categorySearch = p.getByRole("searchbox", { name: "Search categories", exact: true });
    await categorySearch.fill("no such category");
    await p.getByRole("button", { name: "All categories", exact: true }).waitFor();
    await categorySearch.clear();
    await p.getByRole("button", { name: "Fair", exact: true }).click();
    await p.getByText("No matching items in this community.").waitFor();
  },
);

Then("the public landing page shows only the global listing preview", async function () {
  const guest = await this.context.browser().newContext({ baseURL: process.env.PIO_WEB_URL });
  try {
    const page = await guest.newPage();
    const response = await page.goto("/#marketplace");
    assert.equal(response.status(), 200);
    const section = page.locator("#marketplace");
    await section.getByRole("heading", { name: "Demo reading lamp" }).waitFor();
    assert.equal(await section.getByRole("heading", { name: "Synthetic staff lamp" }).count(), 0);
    assert(await section.getByRole("listitem").count() <= 20);
  } finally {
    await guest.close();
  }
});

When(
  "I save community settings and generate a scannable short invitation",
  async function () {
    const page = this.page;
    await page
      .getByRole("button", { name: "Community settings", exact: true })
      .click();
    const settings = page.getByRole("dialog", { name: "Community settings" });
    await settings
      .getByLabel("Address", { exact: true })
      .fill("Synthetic street");
    await settings
      .getByLabel("Community rules", { exact: true })
      .fill("Arrange collection with your neighbour.");
    await page.getByRole("button", { name: "Save community settings" }).click();
    await page.getByText("Synthetic street", { exact: true }).waitFor();
    await page.reload();
    await page
      .getByRole("button", { name: "View QR & link", exact: true })
      .click();
    const share = page.getByRole("dialog", { name: "Share registration" });
    const url = await share.getByLabel("Registration URL").inputValue();
    assert.match(url, /\/join\/[A-Za-z0-9_-]{22}$/);
    assert.equal(url, this.residentInvite);
    await share
      .getByRole("img", { name: "Resident invitation QR code" })
      .waitFor();
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await share.getByRole("button", { name: "Copy link", exact: true }).click();
    await share
      .getByText("Registration link copied.", { exact: true })
      .waitFor();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      url,
    );
    const download = page.waitForEvent("download");
    await share.getByRole("button", { name: "Download QR" }).click();
    assert.equal(
      (await download).suggestedFilename(),
      "community-registration-qr.png",
    );
    await share.getByRole("button", { name: "Close form" }).click();
  },
);
Then(
  "a new admin can activate their scoped account and sign in",
  async function () {
    const admin = this.page;
    await admin.getByRole("button", { name: "Admin", exact: true }).click();
    const name = "Synthetic New Admin";
    const phone = "+1202" + String(randomInt(1000000, 9999999));
    const password = randomBytes(20).toString("hex");
    await admin.getByRole("button", { name: "Add admin", exact: true }).click();
    await admin.getByLabel("Role", { exact: true }).selectOption("SUPER_ADMIN");
    await admin
      .getByLabel("Community", { exact: true })
      .waitFor({ state: "hidden" });
    await admin
      .getByLabel("Role", { exact: true })
      .selectOption("COMMUNITY_ADMIN");
    await admin.getByLabel("Full name").fill("Unsaved administrator");
    await admin.keyboard.press("Escape");
    await admin
      .getByRole("heading", { name: "Discard unsaved changes?" })
      .waitFor();
    await admin.getByRole("button", { name: "Keep editing" }).click();
    assert.equal(
      await admin.getByLabel("Full name").inputValue(),
      "Unsaved administrator",
    );
    await admin.getByLabel("Full name").fill(name);
    await admin.getByLabel("Phone with country code").fill(phone);
    await admin.getByRole("button", { name: "Add administrator" }).click();
    const invite = admin.getByRole("link", {
      name: "Open admin activation link",
    });
    await invite.waitFor();
    const directorySearch = admin.getByRole("search", {
      name: "Administrator directory",
    });
    await directorySearch.getByRole("searchbox").fill(name);
    await directorySearch
      .getByRole("button", { name: "Search", exact: true })
      .click();
    await admin.getByRole("heading", { name, exact: true }).waitFor();
    const context = await this.context
      .browser()
      .newContext({ baseURL: process.env.PIO_WEB_URL });
    this.extra ??= [];
    this.extra.push(context);
    const activate = await context.newPage();
    await activate.goto(await invite.getAttribute("href"));
    await activate.getByLabel("Phone number with country code").fill(phone);
    await activate
      .getByLabel("Password (12 or more characters)", { exact: true })
      .fill(password);
    await activate
      .getByLabel("Confirm password", { exact: true })
      .fill(password);
    await activate
      .getByRole("button", { name: "Show password confirmation", exact: true })
      .click();
    assert.equal(
      await activate
        .getByLabel("Confirm password", { exact: true })
        .getAttribute("type"),
      "text",
    );
    await activate
      .getByRole("button", { name: "Hide password confirmation", exact: true })
      .click();
    await activate.getByRole("button", { name: "Activate account" }).click();
    await activate.waitForURL("**/login");
    await activate.getByLabel("Phone number").fill(phone);
    await activate.getByLabel("Password", { exact: true }).fill(password);
    await activate.getByRole("button", { name: "Sign in" }).click();
    await activate.getByRole("heading", { name: "Admin home" }).waitFor();
    await activate
      .getByRole("button", { name: "Community", exact: true })
      .click();
    await activate
      .getByRole("link", { name: new RegExp(this.communityName) })
      .click();
    await activate
      .getByRole("heading", { name: this.communityName, exact: true })
      .waitFor();
    await activate.getByRole("button", { name: "Admin", exact: true }).click();
    this.scopedAdmin = activate;
  },
);

Then(
  "that community admin can invite a second administrator to the same community",
  async function () {
    const admin = this.scopedAdmin;
    await admin.getByRole("button", { name: "Add admin", exact: true }).click();
    assert.equal(
      await admin
        .getByLabel("Community", { exact: true })
        .locator("option:checked")
        .textContent(),
      this.communityName,
    );
    assert.equal(
      await admin
        .getByLabel("Role", { exact: true })
        .locator("option")
        .allTextContents()
        .then((items) => items.join()),
      "Community Admin",
    );
    await admin.getByLabel("Full name").fill("Synthetic Scoped Delegate");
    await admin
      .getByLabel("Phone with country code")
      .fill("+1202" + String(randomInt(1000000, 9999999)));
    await admin
      .getByRole("button", { name: "Add administrator", exact: true })
      .click();
    const link = admin.getByRole("link", {
      name: "Open admin activation link",
    });
    await link.waitFor();
    const context = await this.context
      .browser()
      .newContext({ baseURL: process.env.PIO_WEB_URL });
    this.extra.push(context);
    const invite = await context.newPage();
    await invite.goto(await link.getAttribute("href"));
    await invite.getByRole("button", { name: "Activate account" }).waitFor();
  },
);

When(
  "the buyer messages the seller and proposes an inspection",
  async function () {
    const buy = this.buyer;
    await buy.setViewportSize({ width: 1280, height: 900 });
    await buy.getByRole("button", { name: "Chat with seller" }).click();
    await buy
      .getByLabel("Message", { exact: true })
      .fill("Is tomorrow suitable for inspection?");
    await buy.getByRole("button", { name: "Send message" }).click();
    await buy
      .getByText("Is tomorrow suitable for inspection?", { exact: true })
      .waitFor();
    await buy.getByRole("button", { name: "Appointment", exact: true }).click();
    function localTime(offsetMinutes) {
      const at = new Date(Date.now() + offsetMinutes * 60000);
      at.setMinutes(at.getMinutes() - at.getTimezoneOffset());
      return at.toISOString().slice(0, 16);
    }
    await buy.getByLabel("Start time").fill(localTime(120));
    await buy.getByLabel("End time").fill(localTime(150));
    await buy.getByRole("button", { name: "Propose appointment" }).click();
    await buy.getByText("PROPOSED", { exact: true }).waitFor();
    await buy.getByRole("button", { name: "Reservation", exact: true }).click();
    await buy.getByText("I agree to the amount and collection terms.").click();
    await buy.getByRole("button", { name: "Request reservation" }).click();
    await buy.getByText("REQUESTED", { exact: true }).waitFor();
  },
);
Then(
  "the seller can confirm the appointment and reservation",
  async function () {
    const sell = this.seller;
    await sell.getByRole("button", { name: "Chat", exact: true }).click();
    await sell
      .getByText("Is tomorrow suitable for inspection?", { exact: true })
      .waitFor();
    await sell
      .getByRole("button", { name: "Appointment", exact: true })
      .click();
    await sell.getByRole("button", { name: "Confirm appointment" }).click();
    await sell.getByText("CONFIRMED", { exact: true }).waitFor();
    await sell
      .getByRole("button", { name: "Reservation", exact: true })
      .click();
    await sell.getByRole("button", { name: "Confirm reservation" }).click();
    await sell.getByText("ACTIVE", { exact: true }).waitFor();
    await this.buyer.getByText("ACTIVE", { exact: true }).waitFor();
  },
);

When("an edit of the published listing returns to review", async function () {
  const p = this.seller;
  await p.reload();
  await p.getByRole("button", { name: "Post & Sell" }).click();
  await p.getByRole("button", { name: "Edit", exact: true }).click();
  await p
    .getByLabel("Description", { exact: true })
    .fill("Adjustable reading lamp with updated pickup details.");
  await p.getByRole("button", { name: "Save changes for review" }).click();
  await p.getByRole("heading", { name: "My posts" }).waitFor();
  await p
    .locator(".demoRow")
    .getByText("Pending approval", { exact: true })
    .waitFor();
  await this.buyer.reload();
  await this.buyer.getByText("No matching items in this community.").waitFor();
  await this.page.reload();
  await this.page.getByText("Inspect listing", { exact: true }).click();
  await this.page
    .getByText("Adjustable reading lamp with updated pickup details.", {
      exact: true,
    })
    .waitFor();
  await this.page.getByRole("button", { name: "Publish", exact: true }).click();
  await this.page
    .getByRole("button", { name: "Publish", exact: true })
    .waitFor({ state: "hidden" });
});

Then(
  "the confirmed appointment changes only when the seller accepts a new time",
  async function () {
    const buyer = this.buyer,
      seller = this.seller;
    await buyer
      .getByRole("button", { name: "Appointment", exact: true })
      .click();
    await seller
      .getByRole("button", { name: "Appointment", exact: true })
      .click();
    const row = (page) =>
      page.locator(".demoRow").filter({ hasText: "CONFIRMED" });
    const original = await row(buyer).locator("small").first().innerText();
    await row(buyer)
      .getByRole("button", { name: "Reschedule", exact: true })
      .click();
    function dateTime(minutes) {
      const now = new Date(Date.now() + minutes * 60000);
      return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
    }
    await buyer.getByLabel("New start time").fill(dateTime(200));
    await buyer.getByLabel("New end time").fill(dateTime(235));
    await buyer
      .getByLabel("Reason (optional)")
      .fill("Synthetic schedule change");
    await buyer.getByRole("button", { name: "Send proposed time" }).click();
    await seller.getByRole("heading", { name: "Proposed new time" }).waitFor();
    assert.equal(
      await row(seller).locator("small").first().innerText(),
      original,
    );
    await seller.getByRole("button", { name: "Accept new time" }).click();
    await seller
      .getByRole("heading", { name: "Proposed new time" })
      .waitFor({ state: "hidden" });
    await buyer
      .getByRole("heading", { name: "Proposed new time" })
      .waitFor({ state: "hidden" });
    assert.notEqual(
      await row(buyer).locator("small").first().innerText(),
      original,
    );
    assert.equal(
      await row(seller).locator("small").first().innerText(),
      await row(buyer).locator("small").first().innerText(),
    );
  },
);

Then(
  "both participants confirm free collection and see the completed transaction",
  async function () {
    const buyer = this.buyer,
      seller = this.seller;
    await buyer
      .getByRole("button", { name: "Reservation", exact: true })
      .click();
    await seller
      .getByRole("button", { name: "Reservation", exact: true })
      .click();
    assert.equal(await buyer.getByLabel("Cash amount in AED").count(), 0);
    await buyer.getByLabel("I received the item.").check();
    await buyer.getByLabel("I confirm these details are correct.").check();
    await buyer
      .getByRole("button", { name: "Confirm handover", exact: true })
      .click();
    await buyer
      .getByText("You confirmed handover. Waiting for the other participant.", {
        exact: true,
      })
      .waitFor();
    await seller
      .getByText("The other participant has confirmed.", { exact: true })
      .waitFor();
    await seller.getByLabel("I handed over the item.").check();
    await seller.getByLabel("I confirm these details are correct.").check();
    await seller
      .getByRole("button", { name: "Confirm handover", exact: true })
      .click();
    await seller.getByText("COMPLETED", { exact: true }).waitFor();
    await buyer
      .getByRole("button", { name: "Transactions", exact: true })
      .click();
    await buyer
      .getByRole("heading", { name: "Transactions", exact: true })
      .waitFor();
    await buyer
      .locator(".demoRow")
      .filter({ hasText: "Demo reading lamp" })
      .getByText("Completed", { exact: true })
      .waitFor();
  },
);

async function exceptionWorkspace(page, mode, scope) {
  const query = new URLSearchParams({ mode });
  if (scope) query.set("community", scope);
  const response = await page.request.get("/api/v1/workspace?" + query);
  assert.equal(response.status(), 200);
  return response.json();
}

function exceptionCommands(page, workspace) {
  return async (operation, fields) => {
    const response = await page.request.post("/api/v1/workspace", {
      headers: {
        Origin: process.env.PIO_WEB_URL,
        "X-CSRF-Token": workspace.csrf,
        "Idempotency-Key": randomUUID(),
      },
      data: { communityId: workspace.scope, operation, ...fields },
    });
    assert.ok(response.ok(), operation + " returned " + response.status());
    return response.json();
  };
}

Given("the residents have confirmed pickups for two items", async function () {
  const seller = await exceptionWorkspace(this.seller, "resident");
  const buyer = await exceptionWorkspace(this.buyer, "resident");
  const staff = await exceptionWorkspace(this.page, "admin", seller.scope);
  const sell = exceptionCommands(this.seller, seller);
  const buy = exceptionCommands(this.buyer, buyer);
  const moderate = exceptionCommands(this.page, staff);
  const category = await sell("suggest", { name: "Synthetic household" });
  const lens = await readFile(photo, "base64");
  const database = new pg.Client({
    connectionString: process.env.PIO_BDD_DATABASE_URL,
  });
  await database.connect();
  try {
    for (const [index, title] of [
      "Pickup fixture chair",
      "Dispute fixture chair",
    ].entries()) {
      const listing = await sell("submit", {
        title,
        description: "Synthetic pickup test fixture.",
        categoryId: category.id,
        condition: "Good",
        priceType: "FREE",
        amount: "0",
        photo: lens,
      });
      await moderate("publish", { id: listing.id, version: 1 });
      const { id: conversationId } = await buy("start-chat", {
        listingId: listing.id,
      });
      await buy("send-message", {
        conversationId,
        body: "Synthetic collection arrangements.",
      });
      await buy("request-reservation", {
        conversationId,
        amount: "0",
        agree: true,
      });
      const reservation = await database.query(
        "SELECT id FROM listing_reservations WHERE conversation_id=$1 AND status='REQUESTED'",
        [conversationId],
      );
      await sell("respond-reservation", {
        conversationId,
        id: reservation.rows[0].id,
        decision: "ACCEPT",
      });
      const clock = (minutes) =>
        new Date(Date.now() + minutes * 60000).toISOString();
      await buy("propose-appointment", {
        conversationId,
        kind: "PICKUP",
        startsAt: clock(15),
        endsAt: clock(45),
      });
      const appointment = await database.query(
        "SELECT id FROM listing_appointments WHERE conversation_id=$1",
        [conversationId],
      );
      await sell("respond-appointment", {
        conversationId,
        id: appointment.rows[0].id,
        decision: "ACCEPT",
      });
      if (index === 0) {
        await database.query(
          "UPDATE listing_appointments SET starts_at=now()-interval '2 hours',ends_at=now()-interval '1 hour' WHERE id=$1",
          [appointment.rows[0].id],
        );
      }
    }
  } finally {
    await database.end();
  }
});

When("the seller reports the first pickup missed", async function () {
  const page = this.seller;
  await page.getByRole("button", { name: "Chat", exact: true }).click();
  await page.getByRole("button", { name: /Pickup fixture chair/ }).click();
  await page.getByRole("button", { name: "Appointment", exact: true }).click();
  await page.getByText("Report missed pickup", { exact: true }).click();
  await page.getByLabel("The pickup did not take place.").check();
  await page.getByRole("button", { name: "Record missed pickup" }).click();
  await page.getByText("Missed pickup", { exact: true }).waitFor();
});

Then("the buyer sees a missed pickup in Transactions", async function () {
  const page = this.buyer;
  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  const row = page
    .locator(".demoRow")
    .filter({ hasText: "Pickup fixture chair" });
  await row.getByText("Missed pickup", { exact: true }).waitFor();
});

When(
  "the buyer reports a handover problem for the second item",
  async function () {
    const page = this.buyer;
    const row = page
      .locator(".demoRow")
      .filter({ hasText: "Dispute fixture chair" });
    await row.getByRole("button", { name: "View handover" }).click();
    await page.getByText("Report a handover problem", { exact: true }).click();
    await page
      .getByLabel("What happened?")
      .fill("Synthetic handover disagreement.");
    await page.getByRole("button", { name: "Submit dispute" }).click();
    await page.getByText("Disputed", { exact: true }).waitFor();
    assert.equal(
      await page.getByRole("button", { name: "Cancel reservation" }).count(),
      0,
    );
    const restricted = await page.request.get("/api/v1/workspace?mode=deals");
    assert.equal(restricted.status(), 403);
  },
);

Then(
  "staff can review the case and release the reservation without a sale",
  async function () {
    const staff = this.page;
    await staff.getByRole("button", { name: "Deal oversight" }).click();
    await staff
      .getByRole("link", { name: /Review case for Dispute fixture chair/ })
      .click();
    await staff
      .getByText("Synthetic handover disagreement.", { exact: true })
      .waitFor();
    await staff
      .getByText("Messages available when the case was opened", { exact: true })
      .click();
    await staff
      .getByText("Synthetic collection arrangements.", { exact: true })
      .waitFor();
    await staff.setViewportSize({ width: 390, height: 844 });
    await mkdir("reports/portal", { recursive: true });
    for (const width of [390, 1440]) {
      await staff.setViewportSize({ width, height: 900 });
      assert.ok(
        await staff.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await staff.screenshot({
        path: "reports/portal/deal-review-" + width + ".png",
      });
    }
    await staff.getByLabel("Action", { exact: true }).selectOption("RELEASE");
    await staff
      .getByLabel("Decision reason")
      .fill("Synthetic resolution after review.");
    await staff.getByLabel("I confirm this decision.").check();
    await staff.getByRole("button", { name: "Save decision" }).click();
    await staff.getByText("Released", { exact: true }).waitFor();
    await this.buyer
      .getByText("Released after review", { exact: true })
      .waitFor();
    await this.buyer
      .getByText(
        "An administrator released this reservation. The exchange remains unconfirmed.",
      )
      .waitFor();
  },
);

Then("the neighbour can save, reopen and remove a listing", async function () {
  const page = this.buyer;
  await page.setViewportSize({ width: 1440, height: 900 });
  const save = page.getByRole("button", {
    name: "Save Demo reading lamp",
    exact: true,
  });
  await save.click();
  await page
    .getByRole("button", { name: "Save Demo reading lamp", pressed: true })
    .waitFor();
  await page.getByRole("button", { name: "Saved items", exact: true }).click();
  await page
    .getByRole("heading", { name: "Saved items", exact: true })
    .waitFor();
  await page.goto("/saved");
  await page.setViewportSize({ width: 390, height: 844 });
  const listing = page
    .locator(".shopTile")
    .filter({ hasText: "Demo reading lamp" });
  await listing.waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: "reports/portal/saved-items-mobile.png" });
  await listing.click();
  await page
    .getByRole("heading", { name: "Demo reading lamp", exact: true })
    .waitFor();
  await save.click();
  await page.getByText("No saved items yet.", { exact: false }).waitFor();
  const denied = await this.page.request.get("/api/v1/favorites");
  assert.equal(denied.status(), 403);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/marketplace");
  await listing.click();
});

When(
  "the seller recovers a partial autosave and selects future availability",
  async function () {
    const page = this.seller;
    await page.getByRole("button", { name: "Post & Sell" }).click();
    await page.getByRole("button", { name: "Add post" }).click();
    await page.getByLabel("Item title").fill("Partial fixture");
    await page
      .getByText("Draft saved automatically", { exact: true })
      .waitFor();
    await page.reload();
    await page.getByRole("button", { name: "Post & Sell" }).click();
    await page
      .locator(".demoRow")
      .filter({ hasText: "Partial fixture" })
      .getByRole("button", { name: "Continue draft" })
      .click();
    assert.equal(
      await page.getByLabel("Item title").inputValue(),
      "Partial fixture",
    );
    await page.setViewportSize({ width: 390, height: 844 });
    const from = page.getByRole("button", { name: /Available from/ });
    const until = page.getByRole("button", { name: /Available until/ });
    const [a, b] = await Promise.all([from.boundingBox(), until.boundingBox()]);
    assert.equal(a.y, b.y);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(
      await page
        .locator(".postStudio .scrollChips")
        .first()
        .evaluate((el) => getComputedStyle(el).scrollbarWidth),
      "none",
    );
    await from.click();
    const calendar = page.getByRole("dialog", {
      name: "Choose an availability range",
    });
    assert.equal(
      await calendar
        .getByRole("button", { name: "Previous month" })
        .isDisabled(),
      true,
    );
    const today = calendar.locator('[aria-current="date"]');
    await today.click();
    assert.equal(
      await calendar
        .locator("option")
        .filter({ hasText: /^00:00$/ })
        .first()
        .isDisabled(),
      true,
    );
    const nextMonth = calendar.getByRole("button", { name: "Next month" });
    await nextMonth.click();
    await calendar.locator(".calendarDays button").first().click();
    await mkdir("reports/portal", { recursive: true });
    await page.screenshot({
      path: "reports/portal/post-availability-range-mobile.png",
      animations: "disabled",
    });
    await calendar.getByRole("button", { name: "Apply dates" }).click();
    assert.doesNotMatch(await from.innerText(), /Select date and time/);
    await until.click();
    await calendar.getByRole("button", { name: "Clear range" }).click();
    await page.setViewportSize({ width: 1280, height: 900 });
  },
);

Then(
  "resident sign-in returns to the selected landing section",
  async function () {
    const context = await this.context.browser().newContext({
      baseURL: process.env.PIO_WEB_URL,
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    try {
      const page = await context.newPage();
      await page.goto(
        "/login?returnTo=https%3A%2F%2Fexample.test%2F%23services",
      );
      assert.equal(
        await page.getByRole("link", { name: /Back to Pass It On/ }).count(),
        0,
      );
      await page.goto("/#services");
      const header = page.locator(".pio-landing header");
      await header.getByRole("link", { name: "Sign in", exact: true }).click();
      await page.waitForURL(
        (url) =>
          url.pathname === "/login" &&
          url.searchParams.get("returnTo") === "/#services",
      );
      await page.getByRole("link", { name: /Back to Pass It On/ }).click();
      await page.waitForURL(
        (url) => url.pathname === "/" && url.hash === "#services",
      );
      await header.getByRole("link", { name: "Sign in", exact: true }).click();
      const { phone, password } =
        this.residentCredentials["Synthetic Neighbour"];
      await page.getByLabel("Phone number or username").fill(phone);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await page.waitForURL(
        (url) => url.pathname === "/" && url.hash === "#services",
      );
      await page.waitForFunction(() => {
        const section = document.querySelector("#services");
        const top = section?.getBoundingClientRect().top ?? -1;
        return top >= 60 && top <= 115;
      });
      await header
        .getByRole("link", { name: "Open marketplace", exact: true })
        .click();
      await page.waitForURL("**/marketplace");
      await page
        .getByRole("heading", { name: "Marketplace", exact: true })
        .waitFor();
    } finally {
      await context.close();
    }
  },
);
