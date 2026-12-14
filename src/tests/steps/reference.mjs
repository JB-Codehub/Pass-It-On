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
    ...(process.env.PIO_SANDBOX_VIDEO && {
      viewport: { width: 1280, height: 800 },
      recordVideo: { dir: process.env.PIO_SANDBOX_VIDEO, size: { width: 1280, height: 800 } },
    }),
  });
  this.page = await this.context.newPage();
});
After(async function () {
  await this.context.close();
});
Given("a guest opens the Pass It On welcome page", async function () {
  const response = await this.page.goto("/");
  assert.equal(response.status(), 200);
  await this.page
    .getByRole("heading", { name: /Good things come around/ })
    .waitFor();
});
Then(
  "Chromium can install the same Pass It On app from welcome and sign-in",
  async function () {
    const cdp = await this.context.newCDPSession(this.page);
    for (const path of ["/", "/login"]) {
      const response = await this.page.goto(path);
      assert.equal(response.status(), 200);
      assert.deepEqual(
        await this.page.locator('link[rel="manifest"]').evaluateAll((links) =>
          links.map((link) => link.getAttribute("href")),
        ),
        ["/manifest.webmanifest"],
      );
      const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
      assert.deepEqual(installabilityErrors, [], path);
    }
    const response = await this.page.request.get("/manifest.webmanifest");
    assert.equal(response.status(), 200);
    const manifest = await response.json();
    assert.equal(manifest.id, "/");
    assert.equal(manifest.start_url, "/");
    assert.equal(manifest.scope, "/");
    assert.equal(manifest.display, "standalone");
    for (const size of [192, 512]) {
      const icon = manifest.icons.find((item) =>
        item.purpose === "any" && item.sizes === size + "x" + size,
      );
      assert.ok(icon);
      assert.deepEqual(await this.page.evaluate(async (url) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }, icon.src), [size, size]);
    }
    await cdp.detach();
  },
);
When("the guest follows the invitation instructions", async function () {
  await this.page
    .locator("#discover")
    .getByRole("link", { name: "Join your community" })
    .click();
  assert.equal(new URL(this.page.url()).hash, "#onboarding");
  await this.page
    .getByText("Open your invitation link", { exact: false })
    .waitFor();
});
Then(
  "the guest can sign in and the marketplace still requires access",
  async function () {
    await this.page
      .locator("#onboarding")
      .getByRole("link", { name: "Sign in" })
      .click();
    await this.page.waitForURL(
      (url) =>
        url.pathname === "/login" &&
        url.searchParams.get("returnTo") === "/#onboarding",
    );
    await this.page.getByRole("heading", { name: "Sign in" }).waitFor();
    const response = await this.page.goto("/marketplace");
    assert.equal(response.status(), 401);
    await this.page
      .getByRole("heading", { name: "Sign-in required" })
      .waitFor();
  },
);
Then(
  "the welcome page fits supported widths and the artwork respects motion preferences",
  async function () {
    await mkdir("reports/landing", { recursive: true });
    const page = this.page;
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Landing overflow at " + width,
      );
      const trust = page.locator("#trust");
      assert.ok(
        await trust.evaluate((el) => el.scrollWidth <= el.clientWidth),
        "Trust cards overflow at " + width,
      );
      assert.equal(
        await page
          .locator("[data-hero-line]")
          .first()
          .evaluate((el) => getComputedStyle(el).opacity),
        "1",
      );
      const hero = page.locator("#discover img").first();
      await hero.evaluate((el) => el.decode());
      if ([390, 1440].includes(width)) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({
          path: "reports/landing/hero-" + width + ".png",
          animations: "disabled",
        });
        await trust.evaluate((element) =>
          element.scrollIntoView({ block: "start", behavior: "instant" }),
        );
        await page.screenshot({
          path: "reports/landing/trust-" + width + ".png",
          animations: "disabled",
        });
      }
    }
    const handover = page.getByAltText(/Dubai neighbours pass a box/);
    await handover.scrollIntoViewIfNeeded();
    await handover.evaluate((image) => image.decode());
    assert.match(await handover.getAttribute("src"), /neighbourhood-handover/);
    await handover.hover();
    assert.equal(
      await handover.evaluate((image) => getComputedStyle(image).scale),
      "none",
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForFunction(() => {
      const image = document.querySelector('img[alt^="Dubai neighbours pass a box"]');
      return image && getComputedStyle(image).scale === "1.035";
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const drawer = page.getByRole("dialog", { name: "Mobile navigation" });
    await drawer.getByRole("link", { name: "Local offers" }).click();
    await page.waitForURL((url) => url.hash === "#offers");
    await drawer.waitFor({ state: "hidden" });
    await page.waitForFunction(() => {
      const top = document.querySelector("#offers")?.getBoundingClientRect().top;
      return top >= 60 && top <= 115;
    }, null, { timeout: 10_000 });
  },
);

Given("the resident home reference is open", async function () {
  await this.page.goto("/reference/home");
});

Then(
  "the refreshed photos decode for each selection and sign-in uses the courtyard artwork across layouts",
  async function () {
    const page = this.page;
    await mkdir("reports/landing", { recursive: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });

    async function verifyPhoto(photo, name, minWidth = 1500) {
      await photo.scrollIntoViewIfNeeded();
      const result = await photo.evaluate(async (element) => {
        await element.decode();
        const optimized = new URL(element.currentSrc);
        const source = optimized.searchParams.get("url") ?? optimized.pathname;
        const original = new Image();
        original.src = source;
        await original.decode();
        return { source, width: original.naturalWidth };
      });
      assert.ok(result.source.endsWith("/" + name + ".webp"), result.source);
      assert.ok(result.width >= minWidth, name + " uses a thumbnail source");
    }

    const offers = page.locator("#offers");
    for (const [category, name] of [
      ["Dining", "offer-courtyard-coffee"],
      ["Groceries", "offer-garden-produce"],
      ["Repairs", "offer-upholstery-restitch"],
      ["Wellness", "offer-plant-repotting"],
    ]) {
      await offers.getByRole("button", { name: category, exact: true }).click();
      const photo = offers.locator("img");
      await verifyPhoto(photo, name);
      if (category === "Groceries")
        await photo.screenshot({ path: "reports/landing/offer-garden.png" });
    }

    const services = page.locator("#services");
    for (const [title, name] of [
      [/In-Community Furniture Shifting/, "service-furniture-shifting"],
      [/Eco-Crate & Fragile Packaging/, "service-eco-packing"],
      [/Deep Upholstery & Sofa Refresh/, "service-upholstery-cleaning"],
      [/Timber & Appliance Tune-Up/, "service-home-repairs"],
      [/Balcony & Garden Care/, "service-balcony-care"],
      [/Same-Day Neighbourhood Van/, "service-local-delivery"],
    ]) {
      await services.getByRole("button", { name: title }).click();
      const photo = services.locator("img");
      await verifyPhoto(photo, name);
      if (name === "service-eco-packing")
        await photo.screenshot({ path: "reports/landing/service-packing.png" });
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const courtyard = page.getByAltText(/Date palms and limestone/).filter({ visible: true });
    await verifyPhoto(courtyard, "chapter-five-courtyard");
    await courtyard.screenshot({ path: "reports/landing/chapter-five-mobile.png" });
    await page.goto("/login");
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const photo = page.locator(".signSpread figure img");
      await verifyPhoto(photo, "signin-courtyard");
      const frame = await photo.boundingBox();
      const spread = page.locator(".signSpread");
      const layout = await spread.boundingBox();
      if (width === 1440) {
        assert.ok(Math.abs(frame.height - layout.height) < 1);
        assert.equal(frame.y, layout.y);
      } else {
        assert.ok(Math.abs(frame.width - layout.width) < 2);
        assert.ok(Math.abs(frame.width / frame.height - 2) < 0.02);
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await spread.screenshot({
        path: "reports/landing/signin-courtyard-" + width + ".png",
      });
    }
  },
);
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
  await this.page.getByLabel("Title", { exact: true }).fill("Test lamp");
  await this.page.getByLabel("Suggest a category").fill("Resident suggestion");
  await this.page.locator('select[name="condition"]').selectOption("Good");
  await this.page.getByLabel("Description").fill("A synthetic listing.");
  await this.page
    .getByLabel("Item photos")
    .setInputFiles("src/tests/fixtures/uploads/listing/item-photo.webp");
  await this.page.getByRole("button", { name: "Preview listing" }).click();
});
Then("I can preview the giveaway and return to editing", async function () {
  await this.page.getByRole("heading", { name: "Test lamp" }).waitFor();
  await this.page.getByRole("button", { name: "Edit draft" }).click();
  assert.equal(
    await this.page.getByLabel("Title", { exact: true }).inputValue(),
    "Test lamp",
  );
});

Given(
  "the marketplace reference is open for dropdown checks",
  async function () {
    await this.page.setViewportSize({ width: 1440, height: 900 });
    await this.page.goto("/reference/marketplace");
    this.pricePicker = this.page.getByLabel("Price", { exact: true });
    assert.equal(await this.pricePicker.inputValue(), "");
  },
);

When(
  "I use the keyboard to inspect and change the price dropdown",
  async function () {
    const page = this.page;
    const select = this.pricePicker;
    const isEnhanced = await select.evaluate(
      (element) => getComputedStyle(element).appearance === "base-select",
    );
    assert.ok(isEnhanced, "The test browser supports CSS-styled pickers.");
    await select.hover();
    await page.waitForFunction(() => {
      const input = document.querySelector('select[name="price"]');
      return (
        input &&
        getComputedStyle(input).backgroundColor === "rgb(240, 245, 236)"
      );
    });
    await select.focus();
    await page.keyboard.press("Space");
    await page.waitForFunction(() =>
      document.querySelector('select[name="price"]')?.matches(":open"),
    );
    assert.match(
      await select.evaluate(
        (el) => getComputedStyle(el, "::picker(select)").transitionProperty,
      ),
      /opacity/,
    );
    await page.waitForFunction(() => {
      const input = document.querySelector('select[name="price"]');
      return (
        input && getComputedStyle(input, "::picker(select)").opacity === "1"
      );
    });
    await mkdir("reports/reference", { recursive: true });
    await page.screenshot({
      path: "reports/reference/dropdown-desktop.png",
      animations: "disabled",
    });
    await page.keyboard.press("Escape");
    await page.waitForFunction(
      () => !document.querySelector('select[name="price"]')?.matches(":open"),
    );
    assert.equal(await select.inputValue(), "");
    assert.ok(
      await select.evaluate((element) => document.activeElement === element),
    );
    await page.keyboard.press("Space");
    await page.waitForFunction(() =>
      document.querySelector('select[name="price"]')?.matches(":open"),
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    assert.equal(await select.inputValue(), "free");
  },
);

Then(
  "the price filter submits and touch users can select with reduced motion",
  async function () {
    await this.page.getByRole("button", { name: "Apply", exact: true }).click();
    await this.page.waitForURL(
      (url) =>
        url.pathname === "/reference/marketplace" &&
        url.searchParams.get("price") === "free",
    );
    const touch = await browser.newContext({
      baseURL: process.env.PIO_WEB_URL || "http://127.0.0.1:3000",
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    try {
      const page = await touch.newPage();
      await page.goto("/reference/marketplace");
      const select = page.getByLabel("Price", { exact: true });
      await select.tap();
      await page.waitForFunction(() =>
        document.querySelector('select[name="price"]')?.matches(":open"),
      );
      assert.equal(
        await select.evaluate(
          (element) =>
            getComputedStyle(element, "::picker(select)").transitionProperty,
        ),
        "none",
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({
        path: "reports/reference/dropdown-mobile.png",
        animations: "disabled",
      });
      await page.getByRole("option", { name: "Free", exact: true }).tap();
      assert.equal(await select.inputValue(), "free");
      await page.emulateMedia({ forcedColors: "active" });
      assert.equal(
        await select.evaluate((el) => getComputedStyle(el).appearance),
        "auto",
      );
    } finally {
      await touch.close();
    }
  },
);
