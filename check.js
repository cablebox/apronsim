import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, statSync } from "node:fs";
mkdirSync("scratch", { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    process.env.GL ? "--disable-webgpu" : "--enable-unsafe-webgpu",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
    "--enable-features=Vulkan",
    "--use-vulkan=swiftshader",
    "--disable-vulkan-surface",
    "--disable-gpu-compositing",
  ],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  let errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await p.goto(process.env.CHECK_URL || "http://localhost:3000");
  await p.locator("#loading").waitFor({ state: "detached", timeout: 60000 });
  console.log(b.version());
  await p.waitForTimeout(4000);
  await p.screenshot({ path: "view.jpg", quality: 92 });
  assert.ok(statSync("view.jpg").size > 75000, "Empty frame");
  await p.click("#specs");
  await p.screenshot({ path: "scratch/planning.jpg", quality: 92 });
  assert.match(await p.textContent(".radii"), /73.16 ft/);
  await p.click('[data-turn="0"]');
  assert.match(await p.textContent(".radii"), /111.88 ft/);
  await p.click('[data-sill="2"]');
  await p.waitForFunction(() =>
    document.querySelectorAll("output")[2].textContent.includes("16.1 in"),
  );
  await p.click("#help");
  let guide = await p.textContent("article");
  assert.ok(guide.includes(process.env.GL ? "WebGL" : "WebGPU"));
  await p.click("#close");
  await p.click("#cctv");
  await p.waitForSelector("#radio");
  await p.click("#cctv");
  await p.waitForSelector("#radio", { state: "hidden" });
  await p.click("#drills");
  await p.click('[data-drill="clear"]');
  await p.click("#modeKey");
  await p.click("#confirm");
  await p.waitForFunction(
    () =>
      document.querySelector("#dock").textContent.includes("Auto-level") &&
      !document.querySelector("#notice").textContent,
  );
  console.log("Drive enabled");
  await p.keyboard.down("d");
  await p.waitForFunction(
    () => parseFloat(document.querySelector("#wheel").textContent) > 0,
  );
  await p.keyboard.up("d");
  assert.ok(parseFloat(await p.textContent("#hmiSteer")) > 0);
  assert.match(
    await p.getAttribute("#hmiWheel", "transform"),
    /^rotate\([1-9.0]+/,
  );
  await p.keyboard.press("Space");
  await p.waitForSelector("#state.red");
  await p.click("#reset");
  console.log("Rendered, cleared, steered and stopped");
  for (let [i, v] of [
    ["1", "2"],
    ["2", "1"],
    ["3", "3"],
  ]) {
    await p.selectOption('[aria-label="Aircraft"]', i);
    await p.selectOption('[aria-label="Bridge"]', i);
    await p.keyboard.press(v);
    await p.waitForTimeout(3500);
    await p.screenshot({ path: "scratch/v" + i + ".jpg" });
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
