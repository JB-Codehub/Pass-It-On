import assert from "node:assert/strict";
import { Given, When, Then } from "@cucumber/cucumber";
import { randomUUID, createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { localUrl } from "../../database/run.mjs";
Given(
  "I sign in with the local development administrator account",
  async function () {
    const url = new URL(await localUrl());
    const tag = createHash("sha256")
      .update(url.host + url.pathname)
      .digest("hex")
      .slice(0, 12);
    const credentials = process.env.PIO_BDD_PASSWORD
      ? { phone: "+12025550199", password: process.env.PIO_BDD_PASSWORD }
      : JSON.parse(
          await readFile(
            new URL("../../../.local/admin-" + tag + ".json", import.meta.url),
            "utf8",
          ),
        );
    const origin = new URL(process.env.PIO_WEB_URL ?? "http://127.0.0.1:3000");
    if (!["127.0.0.1", "localhost"].includes(origin.hostname))
      throw Error("Local development test only");
    await this.page.goto("/login");
    await this.page.getByLabel("Phone number").fill(credentials.phone);
    await this.page
      .getByLabel("Password", { exact: true })
      .fill(credentials.password);
    await this.page.getByRole("button", { name: "Sign in" }).click();
    await this.page.getByRole("heading", { name: "Admin home" }).waitFor();
  },
);
When("I create a community from the Community tab", async function () {
  await this.page
    .getByRole("button", { name: "Community", exact: true })
    .click();
  this.communityName = "Test neighbourhood " + randomUUID().slice(0, 8);
  await this.page
    .getByRole("button", { name: "Add community", exact: true })
    .click();
  await this.page.getByLabel("Community name").fill(this.communityName);
  await this.page
    .getByLabel("Community slug")
    .fill(this.communityName.toLowerCase().replaceAll(" ", "-"));
  const dialog = this.page.getByRole("dialog", { name: "Add community" });
  await dialog.getByRole("button", { name: "Save draft" }).click();
  await this.page.getByRole("heading", { name: this.communityName }).waitFor();
  assert.equal(
    await this.page.getByRole("button", { name: "Invite resident" }).count(),
    0,
  );
  await this.page
    .getByRole("link", { name: "All communities", exact: false })
    .click();
  const card = this.page.getByRole("link", {
    name: new RegExp(this.communityName),
  });
  assert.match(await card.innerText(), /Draft/);
  await card.click();
  await this.page.getByRole("button", { name: "Activate community" }).click();
});
Then("the new community can issue a resident invitation", async function () {
  await this.page.getByRole("heading", { name: this.communityName }).waitFor();
  this.residentInvite = await createResidentInvitation(this.page);
});

export async function createResidentInvitation(page) {
  await page
    .getByRole("button", { name: "Invite resident", exact: true })
    .click();
  const form = page.getByRole("dialog", { name: "Invite residents" });
  await form.getByRole("button", { name: "Create QR & link" }).click();
  const share = page.getByRole("dialog", { name: "Share registration" });
  await share
    .getByRole("img", { name: "Resident invitation QR code" })
    .waitFor();
  const url = await share
    .getByRole("link", { name: "Open resident invitation" })
    .getAttribute("href");
  await share.getByRole("button", { name: "Close form" }).click();
  return url;
}

Given("I open the login page with a sample password", async function () {
  await this.page.setViewportSize({ width: 390, height: 844 });
  await this.page.goto("/login");
  this.loginPassword = this.page.getByLabel("Password", { exact: true });
  await this.loginPassword.fill("Synthetic-test-password");
  assert.equal(await this.loginPassword.getAttribute("type"), "password");
});
When("I use the inline password visibility control", async function () {
  const show = this.page.getByRole("button", { name: "Show password" });
  const [field, button] = await Promise.all([
    this.loginPassword.boundingBox(),
    show.boundingBox(),
  ]);
  assert.ok(
    field &&
      button &&
      button.x >= field.x + field.width / 2 &&
      button.x + button.width <= field.x + field.width,
  );
  await show.focus();
  await this.page.keyboard.press("Enter");
  assert.equal(await this.loginPassword.getAttribute("type"), "text");
  assert.equal(
    await this.loginPassword.inputValue(),
    "Synthetic-test-password",
  );
});
Then(
  "the password is hidden again and the login page stays open",
  async function () {
    await this.page.getByRole("button", { name: "Hide password" }).click();
    assert.equal(await this.loginPassword.getAttribute("type"), "password");
    assert.equal(
      await this.loginPassword.inputValue(),
      "Synthetic-test-password",
    );
    assert.equal(new URL(this.page.url()).pathname, "/login");
    assert.equal(
      (
        await this.page
          .locator(".signSpread form")
          .getByRole("alert")
          .textContent()
      ).trim(),
      "",
    );
  },
);

When("sign-in is rejected and then rate limited", async function () {
  const page = this.page;
  const endpoint = "**/api/v1/auth/login";
  await page.getByLabel("Phone number or username").fill("synthetic.resident");
  await page
    .locator("form")
    .evaluate((form) => form.setAttribute("data-same-document", "true"));
  const submit = page.getByRole("button", { name: "Sign in", exact: true });
  this.signInButtonY = (await submit.boundingBox()).y;
  await page.route(endpoint, (route) =>
    route.fulfill({ status: 401, json: { message: "Synthetic response" } }),
  );
  await submit.click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Check your phone number" })
    .waitFor();
  assert.equal((await submit.boundingBox()).y, this.signInButtonY);
  await page.unroute(endpoint);
  await page.route(endpoint, async (route) => {
    await page
      .getByRole("alert")
      .filter({ hasText: "Check your phone number" })
      .waitFor();
    await route.fulfill({
      status: 429,
      json: { message: "Synthetic response" },
    });
  });
  await submit.click();
});

Then(
  "the error and warning use the same space and preserve the form",
  async function () {
    const page = this.page;
    await page
      .getByRole("status")
      .filter({ hasText: "Too many attempts" })
      .waitFor();
    assert.equal(
      (
        await page
          .getByRole("button", { name: "Sign in", exact: true })
          .boundingBox()
      ).y,
      this.signInButtonY,
    );
    assert.equal(
      await page.locator('form[data-same-document="true"]').count(),
      1,
    );
    assert.equal(
      await page.getByLabel("Phone number or username").inputValue(),
      "synthetic.resident",
    );
    assert.equal(
      await page.getByLabel("Password", { exact: true }).inputValue(),
      "Synthetic-test-password",
    );
    assert.equal(new URL(page.url()).pathname, "/login");
  },
);
