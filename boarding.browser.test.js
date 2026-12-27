import { chromium } from "playwright";
import { createServer } from "vite";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, open: false },
});
await server.listen();
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || resolve("scratch/chrome-linux64/chrome"),
});
try {
  const page = await browser.newPage({ viewport: { width: 840, height: 670 } });
  const url = server.resolvedUrls.local[0];
  await page.route(url + "fixture", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: '<meta charset="utf-8"><meta name="viewport" content="width=device-width"><dialog><button id="close">×</button><article></article></dialog>',
    }),
  );
  await page.goto(url + "fixture");
  await page.evaluate(async () => {
    for (const path of ["/style.css", "/standby.css", "/phone.css"])
      await import(path);
    const api = await import("/ramp-ui.js");
    const dialog = document.querySelector("dialog");
    window.api = api;
    api.connectBridge((day) => {
      window.run = { campaign: day, phase: "service", done: true };
    });
    api.ramp(dialog);
  });
  const pick = (i) => page.locator(".answers button").nth(i).click();
  for (let d = 0; d < 7; d++) {
    await pick(0);
    await pick(0);
    await pick(0);
    const gate = () =>
      page.evaluate(() =>
        window.api.handleGate(document.querySelector("dialog"), window.run),
      );
    assert.ok(await gate());
    await page.screenshot({ path: "scratch/gate-" + d + ".jpg" });
    if (!d) {
      await page.setViewportSize({ width: 390, height: 790 });
      await page.screenshot({ path: "scratch/gate-phone.jpg" });
      await page.setViewportSize({ width: 840, height: 670 });
    }
    await pick(d % 2);
    assert.match(await page.innerText(".speech h2"), /Crew backed/);
    await pick(0);
    assert.equal(await gate(), false);
    await page.evaluate(() => (window.run.phase = "parked"));
    assert.ok(await gate());
    await pick(0);
    await pick(0);
    if (d === 6) await pick(0);
    await pick(0);
  }
  assert.match(await page.innerText(".speech h2"), /long distance/);
  console.log("Seven campaign handoffs, service calls and clock-outs passed");
} finally {
  await browser.close();
  await server.close();
}
