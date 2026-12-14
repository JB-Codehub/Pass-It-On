import { When, Then } from "@cucumber/cucumber";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

async function publishNotice(admin, titles) {
  const scope = new URL(admin.url()).searchParams.get("community");
  assert(scope);
  const workspace = await admin.request.get(
    "/api/v1/workspace?mode=admin&community=" + scope,
  );
  assert.equal(workspace.status(), 200);
  const { csrf } = await workspace.json();
  for (const title of titles) {
    const response = await admin.request.post("/api/v1/workspace", {
      headers: {
        origin: process.env.PIO_WEB_URL,
        "X-CSRF-Token": csrf,
        "Idempotency-Key": randomUUID(),
      },
      data: {
        operation: "announce",
        communityId: scope,
        title,
        body: "Synthetic test notice.",
        notify: true,
      },
    });
    assert(response.ok());
  }
}

When("staff sends two real community notifications", async function () {
  const buyer = this.buyer;
  await buyer.getByRole("button", { name: "Notifications", exact: true }).click();
  await buyer.getByRole("button", { name: "All", exact: true }).waitFor();
  await buyer.context().setOffline(true);
  try {
    await publishNotice(this.page, ["Garden notice alpha", "Garden notice beta"]);
  } finally {
    await buyer.context().setOffline(false);
  }
});

Then(
  "the buyer can manage the notification history and resume a trusted link after login",
  async function () {
    const page = this.buyer;
    const bell = page.getByRole("button", {
      name: "Notifications",
      exact: true,
    });
    await bell.locator(".notificationBadge").waitFor();
    const row = page
      .locator(".notificationRow")
      .filter({ hasText: "Garden notice beta" });
    await row.getByRole("button", { name: "Mark read", exact: true }).click();
    await row
      .getByRole("button", { name: "Mark unread", exact: true })
      .waitFor();
    const creds = this.residentCredentials["Synthetic Neighbour"];
    const other = await this.context
      .browser()
      .newContext({ baseURL: process.env.PIO_WEB_URL });
    this.extra ??= [];
    this.extra.push(other);
    const read = await page.request.get("/api/v1/notifications");
    const selected = (await read.json()).items.find(
      (item) => item.title === "Garden notice beta",
    );
    assert.equal(selected.read, true);
    assert.equal(
      (
        await this.seller.request.get(
          "/api/v1/notifications?open=" + selected.id,
        )
      ).status(),
      403,
    );
    const otherPage = await other.newPage();
    await otherPage.goto("/notifications?open=" + selected.id);
    await otherPage
      .getByRole("heading", { name: "Sign in", exact: true })
      .waitFor();
    await otherPage.getByLabel("Phone number").fill(creds.phone);
    await otherPage
      .getByLabel("Password", { exact: true })
      .fill(creds.password);
    await otherPage
      .getByRole("button", { name: "Sign in", exact: true })
      .click();
    await otherPage
      .getByRole("heading", { name: "Announcements", exact: true })
      .waitFor();
    await otherPage.getByText("Garden notice beta", { exact: true }).waitFor();
    await row.getByRole("button", { name: "Mark unread", exact: true }).click();
    await row.getByRole("button", { name: "Mark read", exact: true }).waitFor();
    const synchronized = await otherPage.request.get("/api/v1/notifications");
    assert.equal((await synchronized.json()).items.find((entry) => entry.id === selected.id).read, false);
    await page
      .getByRole("button", { name: "Mark all as read", exact: true })
      .click();
    await page.getByRole("button", { name: "Unread", exact: true }).click();
    await page.getByText("No unread notifications.", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Read", exact: true }).click();
    const remove = page
      .locator(".notificationRow")
      .filter({ hasText: "Garden notice alpha" });
    page.once("dialog", (dialog) => dialog.accept());
    await remove.getByRole("button", { name: "Delete", exact: true }).click();
    await remove.waitFor({ state: "hidden" });
  },
);

Then("a new notification appears as a foreground toast", async function () {
  const buyer = this.buyer;
  await buyer.bringToFront();
  await Promise.all([
    buyer.waitForResponse((response) => response.ok() &&
      new URL(response.url()).pathname === "/api/v1/notifications"),
    buyer.goto("/marketplace"),
  ]);
  await publishNotice(this.page, ["Garden notice live"]);
  const toast = buyer.getByRole("status").filter({ hasText: "Garden notice live" });
  await toast.waitFor({ timeout: 18000 });
  await buyer.getByRole("button", { name: "View notifications", exact: true }).click();
  await buyer.getByRole("heading", { name: "Notifications", exact: true }).waitFor();
});
