import { chromium } from "playwright";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath:
    process.env.CHROME || resolve("scratch/chrome-linux64/chrome"),
  args: [
    "--enable-unsafe-webgpu",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
    "--enable-features=Vulkan",
    "--use-vulkan=swiftshader",
    "--disable-vulkan-surface",
    "--disable-gpu-compositing",
  ],
});
try {
  const page = await b.newPage({ viewport: { width: 1040, height: 760 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const url = "https://cablebox.github.io/apronsim/";
  await page.route("**/*", (r) => {
    const u = r.request().url();
    if (u.includes(".chatgpt.site/api/board"))
      return r.fulfill({
        headers: { "Access-Control-Allow-Origin": "*" },
        json: {
          rows: [],
          id: "test",
          aircraft: "737",
          bridge: "A2",
          date: "test",
        },
      });
    if (u.includes(".chatgpt.site/api/start"))
      return r.fulfill({
        headers: { "Access-Control-Allow-Origin": "*" },
        json: {
          ...r.request().postDataJSON(),
          date: "2026-12-21",
          token: "test",
          mode: "full",
        },
      });
    if (!u.startsWith(url)) {
      errors.push(u);
      return r.abort();
    }
    return r.fulfill({
      path: resolve("dist", new URL(u).pathname.slice(10) || "index.html"),
    });
  });
  await page.addInitScript(() => {
    window.pad = {
      mapping: "standard",
      id: "synthetic",
      index: 0,
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    };
    Object.defineProperty(navigator, "getGamepads", {
      value: () => [window.pad],
    });
  });
  await page.setViewportSize({ width: 375, height: 680 });
  await page.goto(url + "gates/index.html");
  await page.fill("#airport", "den");
  await page.locator("#results button").first().click();
  await page.fill("#gate", "b12");
  await page.getByRole("button", { name: "B12", exact: true }).click();
  assert.equal(await page.textContent("#tag"), "DEN · B12");
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log("Mobile airport and gate selection passed");
  await page.setViewportSize({ width: 1040, height: 760 });
  await page.click("#start");
  await page.waitForSelector("#status");
  await page.locator("#loading").waitFor({ state: "detached", timeout: 90000 });
  assert.equal(await page.textContent("#status b"), "DEN · B12");
  assert.equal(await page.locator("select:disabled").count(), 2);
  await page.click("#dock");
  await page.getByText("Request receiving approval", { exact: true }).click();
  console.log(
    "Ranked start, team identity, equipment lock and pre-check passed",
  );
  await page.goto(url);
  await page.locator("#loading").waitFor({ state: "detached", timeout: 90000 });
  const frames = () =>
    page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
          ),
        ),
    );
  const press = async (i) => {
    for (const pressed of [true, false]) {
      await page.evaluate(
        ({ i, pressed }) => (pad.buttons[i].pressed = pressed),
        { i, pressed },
      );
      await frames();
    }
  };
  await page.click("#drills");
  await page.click("[data-drill=clear]");
  await frames();
  await press(0);
  await page.waitForSelector("#confirm");
  await press(0);
  await page.waitForFunction(
    () =>
      document.querySelector("#state").innerText === "Ready" &&
      !document.querySelector("#notice").innerText,
  );
  await press(2);
  assert.equal(await page.getAttribute("#creep", "aria-pressed"), "true");
  await page.evaluate(() => (pad.axes = [1, -1, 0, 0]));
  await page.waitForFunction(
    () =>
      parseFloat(document.querySelector("#wheel").innerText) > 0 &&
      parseFloat(document.querySelector("#live").innerText) > 0,
  );
  await press(1);
  await page.waitForSelector("#state.red");
  await press(0);
  assert.ok(await page.$("#state.red"));
  await page.evaluate(() => pad.axes.fill(0));
  await frames();
  await press(0);
  await page.waitForSelector("#state.red", { state: "detached" });
  await page.evaluate(() => (pad.axes[1] = -1));
  await frames();
  await page.evaluate(() => (window.pad = null));
  await page.waitForSelector("#state.red");
  assert.deepEqual(errors, []);
  console.log(
    "Pages controller startup, precheck, creep, driving, steering, E-stop, neutral resume and disconnect passed",
  );
} finally {
  await b.close();
}
