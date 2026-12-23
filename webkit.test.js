import { webkit, devices } from "playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const browser = await webkit.launch();
try {
  const page = await browser.newPage({ ...devices["iPhone 13"] });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // The embedded browser must not need a second authenticated request.
  await page.route("**/*", (route) =>
    route.request().isNavigationRequest() ? route.continue() : route.abort(),
  );
  await page.goto(pathToFileURL(resolve("dist/phone.html")).href);
  await page.locator("#loading").waitFor({ state: "detached", timeout: 95000 });
  assert.ok(
    await page
      .locator("main canvas")
      .evaluate((c) => c.width > 100 && c.height > 100),
  );
  await page.tap("#drills");
  await page.tap('[data-drill="clear"]');
  await page.tap("#dock");
  await page.tap("#confirm");
  await page.waitForSelector('#state:text("Ready")');
  await page.tap("#creep");
  await page.waitForSelector("#creep[aria-pressed=true]");
  assert.deepEqual(errors, []);
  console.log("WebKit standalone phone controls passed");
} finally {
  await browser.close();
}
