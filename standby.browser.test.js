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
  const page = await b.newPage({
    hasTouch: true,
    viewport: { width: 640, height: 510 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const url = "https://cablebox.github.io/apronsim/";
  page.setDefaultTimeout(100000);
  await page.route(url + "**", (r) =>
    r.fulfill({ path: resolve("dist/index.html") }),
  );
  await page.goto(url + "?compat=1#standby");
  page.on("pageerror", (e) => console.log(e.message));
  const choice = async (i) => page.locator(".answers button").nth(i).click();
  const shot = async (n) =>
    page.screenshot({ path: "scratch/standby-" + n + ".jpg" });
  await page.waitForSelector(".novel", { timeout: 90000 });
  await shot("menu");
  await choice(4);
  await shot("mina");
  await choice(0);
  await choice(0);
  await page.click("#dock");
  await page.click("#confirm");
  for (const [n, f] of [
    "Cable tray",
    "Blown drive",
    "Loose access",
  ].entries()) {
    await page.waitForFunction(
      () =>
        document.querySelector("#state").innerText === "Ready" &&
        !document.querySelector("#notice").innerText,
    );
    console.log("ready", n);
    await page.keyboard.down("w");
    if (n === 0) {
      await page.waitForSelector("#notice.runner");
      assert(await page.isDisabled("#dock"));
      await page.waitForFunction(() =>
        document.querySelector("#notice").innerText.includes("wheel cam"),
      );
      await page.keyboard.up("w");
      await page.waitForFunction(
        () => document.querySelector("#dock").innerText === "Reply",
      );
      await shot("jules");
      await page.click("#dock");
      await choice(0);
      await choice(0);
      await page.waitForFunction(() => !document.querySelector("dialog").open);
      await page.waitForTimeout(400);
      await page.keyboard.down("w");
    }
    await page
      .waitForFunction(
        () => document.querySelector("#state").innerText === "Lockout",
        null,
        { timeout: 100000 },
      )
      .catch(async (e) => {
        await shot("issue");
        console.log(await page.innerText("main"));
        throw e;
      });
    await page.keyboard.up("w");
    await page.waitForSelector("#dock:enabled");
    assert((await page.innerText("#notice")).includes(f));
    assert(await page.isDisabled("#stop"));
    await shot(n);
    await page.click("#dock");
    if (n < 2) {
      await choice(0);
      await choice(0);
      await choice(0);
      await page.waitForSelector("#stop:enabled");
      await page.click("#stop");
    } else {
      await page.setViewportSize({ width: 390, height: 755 });
      await shot("kip");
      await choice(2);
      await choice(0);
      await choice(0);
      await choice(0);
      await choice(0);
      assert.equal(await page.innerText(".speech h2"), "A second date");
      await shot("ending");
      await choice(0);
      await choice(1);
      await page.waitForFunction(
        () => document.querySelector("#state").innerText === "Pre-check",
      );
    }
    console.log(f, "passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
