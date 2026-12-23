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
  await page.goto(pathToFileURL(resolve("dist/index.html")).href);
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
  const frame = () =>
    page.locator("main canvas").evaluate((canvas) => {
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.drawImage(canvas, 0, 0, 32, 32);
      const pixels = ctx.getImageData(0, 0, 32, 32).data;
      return {
        width: canvas.width,
        height: canvas.height,
        expectedWidth: canvas.clientWidth * devicePixelRatio,
        expectedHeight: canvas.clientHeight * devicePixelRatio,
        brightness:
          pixels.reduce((a, b, i) => (i % 4 === 3 ? a : a + b), 0) / 3072,
        highlight: getComputedStyle(document.querySelector(".stick"))
          .webkitTapHighlightColor,
        preserve: canvas.getContext("webgl2").getContextAttributes()
          .preserveDrawingBuffer,
      };
    });
  await page.waitForTimeout(500);
  for (const state of ["idle", "first touch"]) {
    if (state === "first touch") await page.tap(".stick");
    const sample = await frame();
    console.log(state, sample.width, sample.height);
    assert.equal(sample.width, sample.expectedWidth);
    assert.equal(sample.height, sample.expectedHeight);
    assert.ok(sample.brightness > 15, state + " camera image is dark");
    assert.equal(sample.preserve, true);
    assert.equal(sample.highlight, "rgba(0, 0, 0, 0)");
  }
  await page.tap("#stop");
  await page.waitForSelector("#state.red");
  await page.tap("#stop");
  await page.waitForSelector("#state:not(.red)");
  assert.deepEqual(errors, []);
  console.log("WebKit standalone phone controls passed");
} finally {
  await browser.close();
}
