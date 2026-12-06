import {
  BeforeAll,
  AfterAll,
  Before,
  After,
  Given,
  When,
  Then,
  setDefaultTimeout,
} from "@cucumber/cucumber";
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
setDefaultTimeout(120000);
let browser;
BeforeAll(async () => {
  browser = await chromium.launch(
    process.env.PIO_BROWSER ? { executablePath: process.env.PIO_BROWSER } : {},
  );
});
AfterAll(async () => {
  await browser?.close();
});
Before(async function () {
  this.context = await browser.newContext({
    baseURL: process.env.PIO_WEB_URL || "http://127.0.0.1:3000",
  });
  this.page = await this.context.newPage();
});
After(async function () {
  await this.context.close();
});
Given("a guest opens the Pass It On welcome page", async function () {
  const response = await this.page.goto("/");
  assert.equal(response.status(), 200);
  await this.page.getByRole("heading", { name: "Good things deserve another home." }).waitFor();
});
When("the guest follows the invitation instructions", async function () {
  await this.page.getByRole("link", { name: "How to join" }).click();
  assert.equal(new URL(this.page.url()).hash, "#invitation");
  await this.page.getByText("Open your invitation link", { exact: false }).waitFor();
});
Then("the guest can sign in and the marketplace still requires access", async function () {
  await this.page.locator("#invitation").getByRole("link", { name: "Sign in" }).click();
  await this.page.waitForURL("**/login");
  await this.page.getByRole("heading", { name: "Sign in" }).waitFor();
  const response = await this.page.goto("/marketplace");
  assert.equal(response.status(), 401);
  await this.page.getByRole("heading", { name: "Sign-in required" }).waitFor();
});
Then("the welcome page fits supported widths and the artwork respects motion preferences", async function () {
  await mkdir("reports/reference", { recursive: true });
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await this.page.setViewportSize({ width, height: 900 });
    assert.ok(await this.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Welcome overflow at ${width}px`);
    assert.equal(await this.page.getByRole("navigation", { name: "Welcome" }).evaluate((element) => getComputedStyle(element).position), "static");
    if ([390, 1440].includes(width)) {
      await this.page.screenshot({ path: `reports/reference/welcome-${width}.png`, fullPage: true, animations: "disabled" });
    }
  }
  await this.page.setViewportSize({ width: 1440, height: 900 });
  await this.page.emulateMedia({ reducedMotion: "no-preference" });
  const layers = this.page.locator("[data-tilt-layer]");
  for (const layer of await layers.all()) {
    await layer.scrollIntoViewIfNeeded();
    await layer.hover({ position: { x: 50, y: 50 } });
    assert.ok(await layer.evaluate((element) => Number.parseFloat(element.style.getPropertyValue("--tilt-y")) < 0));
    await this.page.mouse.move(1, 1);
    assert.equal(await layer.evaluate((element) => element.style.getPropertyValue("--tilt-y")), "");
  }
  const hero = layers.first();
  await this.page.emulateMedia({ reducedMotion: "reduce" });
  await hero.scrollIntoViewIfNeeded();
  await hero.hover({ position: { x: 50, y: 50 } });
  assert.equal(await hero.evaluate((element) => getComputedStyle(element).transform), "none");
  assert.equal(await this.page.locator("html").evaluate((element) => getComputedStyle(element).scrollBehavior), "auto");
});
Given("the resident home reference is open", async function () {
  await this.page.goto("/reference/home");
});
When("I explore the marketplace and filter to free items", async function () {
  await this.page.getByRole("link", { name: "Explore marketplace" }).click();
  await this.page.getByLabel("Price", { exact: true }).selectOption("free");
  await this.page.getByRole("button", { name: "Apply" }).click();
});
Then("I can read the plant listing", async function () {
  await this.page.getByRole("link", { name: /Indoor potted plant/i }).click();
  await this.page
    .getByRole("heading", { name: "Indoor potted plant" })
    .waitFor();
});
Given("the preview is running", async function () {
  await this.page.goto("/reference/home");
});
Then("each reference fits the supported screen widths", async function () {
  await mkdir("reports/reference", { recursive: true });
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await this.page.setViewportSize({ width, height: 900 });
    for (const route of [
      "home",
      "marketplace",
      "listing/olive-sofa",
      "sell",
      "admin",
    ]) {
      const response = await this.page.goto("/reference/" + route);
      assert.equal(response.status(), 200);
      await this.page.locator("h1").waitFor();
      assert.ok(
        await this.page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        route + " overflow at " + width,
      );
      await this.page.screenshot({
        path:
          "reports/reference/" + route.replace("/", "-") + "-" + width + ".png",
        animations: "disabled",
      });
    }
  }
});

Given("the listing form reference is open", async function () {
  await this.page.goto("/reference/sell");
});
When("I enter a giveaway and choose a synthetic photo", async function () {
  await this.page.getByLabel("Title", {exact:true}).fill("Test lamp");
  await this.page.getByLabel("Suggest a category").fill("Resident suggestion");
  await this.page.locator('select[name="condition"]').selectOption("Good");
  await this.page.getByLabel("Description").fill("A synthetic listing.");
  await this.page.getByLabel("Item photos").setInputFiles("src/tests/fixtures/uploads/listing/item-photo.webp");
  await this.page.getByRole("button",{name:"Preview listing"}).click();
});
Then("I can preview the giveaway and return to editing", async function () {
  await this.page.getByRole("heading",{name:"Test lamp"}).waitFor();
  await this.page.getByRole("button",{name:"Edit draft"}).click();
  assert.equal(await this.page.getByLabel("Title", {exact:true}).inputValue(),"Test lamp");
});
