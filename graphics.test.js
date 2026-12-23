import { webkit, chromium, devices } from "playwright";
import assert from "node:assert/strict";
const desktop = !!process.env.CHROME;
const browser = desktop
  ? await chromium.launch({
      executablePath: process.env.CHROME,
      args: [
        "--enable-unsafe-swiftshader",
        "--use-angle=swiftshader",
        "--disable-webgpu",
      ],
    })
  : await webkit.launch();
try {
  const page = await browser.newPage(
    desktop ? { viewport: { width: 1050, height: 740 } } : devices["iPhone 13"],
  );
  page.setDefaultTimeout(100000);
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e.message);
    errors.push(e.message);
  });
  await page.route("https://test.invalid/**", (r) =>
    r.fulfill({ path: "dist/index.html" }),
  );
  await page.goto("https://test.invalid/");
  const ready = () => page.locator("#loading").waitFor({ state: "detached" });
  await ready();
  const menu = async () => {
    if (desktop) await page.click("#graphics");
    else {
      await page.tap("#more");
      await page.tap("[data-tool=graphics]");
    }
    await page.waitForSelector(".gfx");
  };
  const choose = (name, value) =>
    page.selectOption(".gfx [name=" + name + "]", value);
  await menu();
  console.log("Opened", await page.innerText("#pixels"));
  assert.equal(
    await page
      .locator("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
    true,
  );
  await choose("resolution", "1");
  await choose("glow", "off");
  await choose("rain", "off");
  await page.click("#applyGraphics");
  await page.waitForFunction(() => {
    const c = document.querySelector("main canvas");
    return c.width === c.clientWidth;
  });
  await menu();
  assert.equal(await page.inputValue("[name=glow]"), "off");
  await choose("aa", desktop ? "off" : "on");
  await choose("shadows", desktop ? "off" : "medium");
  assert.match(await page.innerText("#applyGraphics"), /restart/);
  await Promise.all([page.waitForEvent("load"), page.click("#applyGraphics")]);
  await ready();
  console.log("Reloaded");
  await menu();
  assert.equal(await page.inputValue("[name=rain]"), "off");
  assert.equal(
    await page.inputValue("[name=shadows]"),
    desktop ? "off" : "medium",
  );
  assert.equal(
    await page
      .locator("main canvas")
      .evaluate((c) => c.getContext("webgl2").getContextAttributes().antialias),
    !desktop,
  );
  await page.click("#defaults");
  assert.equal(await page.inputValue("[name=resolution]"), "auto");
  assert.equal(await page.inputValue("[name=aa]"), "auto");
  assert.deepEqual(errors, []);
  console.log("Graphics settings passed");
} finally {
  await browser.close();
}
