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
  const go = async () => {
    await page.goto(url);
    const entry = page.getByRole("button", { name: /Ramp dating sim/i });
    await entry.waitFor();
    for (const [width, height] of [
      [1280, 800],
      [844, 390],
      [390, 790],
    ]) {
      await page.setViewportSize({ width, height });
      await entry.click({ trial: true });
      await page.screenshot({ path: "scratch/ramp-entry-" + width + ".jpg" });
    }
    await entry.tap();
    await page.waitForSelector(".ramp");
  };
  await page.setViewportSize({ width: 390, height: 790 });
  await go();
  const pick = (i) => page.locator(".answers button").nth(i).click();
  const shot = (n) => page.screenshot({ path: "scratch/ramp-" + n + ".jpg" });
  await shot("start");
  await pick(2);
  await shot("alex");
  await pick(1);
  await pick(0);
  await page.reload();
  await page.locator("#rampStart").click();
  await page.waitForSelector(".ramp");
  assert.match(await page.innerText(".crew"), /Alex 2♥ · ex/);
  await page.setViewportSize({ width: 850, height: 650 });
  await shot("assignment");
  await pick(0);
  await page.waitForSelector("dialog", { state: "hidden" });
  await page.click("#dock");
  await page.waitForSelector("#confirm");
  await page.click("#close");
  await page.click("#drills");
  await page.click(".storyStart");
  await page.getByText("Ramp dating sim · 7 shifts", { exact: true }).click();
  await page.getByText("Shift log", { exact: true }).click();
  assert.match(await page.innerText(".speech p"), /breakfasts/);
  await pick(0);
  await page.getByText("Start over", { exact: true }).click();
  await pick(1);
  assert.match(await page.innerText(".crew"), /Alex 0♥ · ex/);
  assert.deepEqual(errors, []);
  console.log("Ramp mobile, desktop, refresh, shift log and reset passed");
} finally {
  await b.close();
}
