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
