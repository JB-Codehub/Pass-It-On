import { Given, When, Then } from "@cucumber/cucumber";
import { randomBytes, randomInt } from "node:crypto";
import assert from "node:assert/strict";
import pg from "pg";
import { localUrl } from "../../database/run.mjs";
import { issueInvite } from "../../../scripts/resident-invite.mjs";
Given("a fresh local resident invitation", async function () {
  const client = new pg.Client({
    connectionString: process.env.PIO_BDD_DATABASE_URL ?? (await localUrl()),
  });
  await client.connect();
  try {
    const {
      rows: [community],
    } = await client.query(
      "SELECT id FROM communities WHERE slug='garden-heights-demo'",
    );
    const token = await issueInvite(client, community.id);
    await this.page.goto("/join/" + token);
  } finally {
    await client.end();
  }
});
async function fill(page, mismatch) {
  const password = randomBytes(16).toString("hex");
  for (const [field, value] of Object.entries({
    name: "Synthetic Resident",
    phone: "+1202555" + String(randomInt(100000, 999999)),
    password,
    confirmPassword: mismatch ? "different value" : password,
    building: "Demo",
    unit: "Demo",
  })) {
    await page.locator('input[name="' + field + '"]').fill(value);
  }
  await page.locator('select[name="residentType"]').selectOption("TENANT");
  await page.getByRole("button", { name: "Request membership" }).click();
}
When("I enter the synthetic resident details and register", async function () {
  await fill(this.page, false);
});
When("I enter mismatched registration passwords", async function () {
  await fill(this.page, true);
});
Then("my pending membership survives a page reload", async function () {
  await this.page.waitForURL("**/pending");
  await this.page.reload();
  await this.page.getByRole("heading", { name: "Pending approval" }).waitFor();
  assert.ok(
    (await this.context.cookies()).some(
      (c) => c.name === "pio_session" && c.httpOnly,
    ),
  );
});
Then("I cannot browse the private marketplace", async function () {
  const response = await this.page.goto("/marketplace");
  assert.equal(response.status(), 403);
  await this.page
    .getByRole("heading", { name: "Community access restricted" })
    .waitFor();
});
Then("the form explains the mismatch and keeps my name", async function () {
  await this.page
    .getByRole("alert")
    .filter({ hasText: "Passwords must match" })
    .waitFor();
  assert.equal(
    await this.page.getByLabel("Full name").inputValue(),
    "Synthetic Resident",
  );
});
When("I open a nonexistent resident invitation", async function () {
  await this.page.goto("/join/" + randomBytes(32).toString("base64url"));
});
Then("registration is unavailable", async function () {
  await this.page
    .getByRole("heading", { name: "Invitation unavailable" })
    .waitFor();
  assert.equal(await this.page.locator("input[type=password]").count(), 0);
});

Then(
  "the empty registration form fits the supported screen widths",
  async function () {
    const { mkdir } = await import("node:fs/promises");
    await mkdir("reports/registration", { recursive: true });
    const password = this.page.getByLabel("Password (12 or more characters)", {
      exact: true,
    });
    const confirmation = this.page.getByLabel("Confirm password", {
      exact: true,
    });
    assert.equal(await password.getAttribute("type"), "password");
    assert.equal(await confirmation.getAttribute("type"), "password");
    await this.page
      .getByRole("button", { name: "Show password", exact: true })
      .click();
    assert.equal(await password.getAttribute("type"), "text");
    assert.equal(await confirmation.getAttribute("type"), "password");
    await this.page
      .getByRole("button", { name: "Hide password", exact: true })
      .click();
    assert.equal(await password.getAttribute("type"), "password");
    await this.page
      .getByRole("button", { name: "Show password confirmation", exact: true })
      .focus();
    await this.page.keyboard.press("Enter");
    assert.equal(await confirmation.getAttribute("type"), "text");
    assert.equal(await password.getAttribute("type"), "password");
    await this.page
      .getByRole("button", { name: "Hide password confirmation", exact: true })
      .click();
    assert.equal(await confirmation.getAttribute("type"), "password");
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await this.page.setViewportSize({ width, height: 900 });
      assert.ok(
        await this.page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await this.page.screenshot({
        path: "reports/registration/invitation-" + width + ".png",
        fullPage: true,
        caret: "initial",
      });
    }
  },
);
