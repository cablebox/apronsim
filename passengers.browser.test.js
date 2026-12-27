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
  await page.goto(url + "?compat=1#passengers");
  const pick = (i) => page.locator(".answers button").nth(i).click();
  const shot = (n) =>
    page.screenshot({ path: "scratch/passenger-" + n + ".jpg" });
  await page.waitForSelector(".novel");
  await shot("menu");
  await pick(0);
  await shot("grant");
  await pick(0);
  await pick(0);
  await pick(0);
  assert.match(await page.innerText(".contract"), /Art. 8/);
  await shot("boss");
  await pick(1);
  await pick(0);
  await pick(1);
  assert.match(await page.innerText(".speech p"), /dinner for two/);
  await pick(1);
  await pick(0);
  assert.match(await page.innerText(".speech p"), /Grievance received/);
  await pick(0);
  await pick(0);
  await pick(0);
  await page.setViewportSize({ width: 390, height: 790 });
  await pick(1);
  await shot("bree");
  for (const i of [1, 1, 0, 0, 1, 0, 0]) await pick(i);
  assert.equal(await page.innerText(".speech h2"), "Two members");
  await pick(0);
  await pick(0);
  await pick(2);
  for (const i of [0, 0, 0, 0, 0]) await pick(i);
  await page.waitForSelector("dialog", { state: "hidden" });
  await page.click("#dock");
  await page.waitForSelector("#confirm");
  assert.deepEqual(errors, []);
  console.log(
    "Group Zero date, steward grievance, friendly reel route and manual bag shift passed",
  );
} finally {
  await b.close();
}
