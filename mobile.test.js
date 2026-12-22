import { chromium } from "playwright";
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
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.on("pageerror", (e) => console.error(e));
  await p.goto(
    process.env.CHECK_URL ||
      "file://" + process.cwd() + "/scratch/ApronSim.html",
  );
  await p.locator("#loading").waitFor({ state: "detached", timeout: 60000 });
  await p.waitForTimeout(2000);
  await p.screenshot({ path: "scratch/portrait.jpg" });
  await p.tap("#drills");
  await p.tap('[data-drill="tug"]');
  await p.tap('[title="Wheel camera"]');
  await p.waitForTimeout(1700);
  await p.screenshot({ path: "scratch/tug.jpg" });
  await p.tap("#radio");
  await p.waitForFunction(
    () => document.querySelector("#notice").innerText.includes("Ramp clear"),
    null,
    { timeout: 90000 },
  );
  await p.tap('[title="Operator view"]');
  await p.tap("#dock");
  await p.tap("#confirm");
  await p.waitForFunction(
    () =>
      document.querySelector("#state").innerText === "Ready" &&
      !document.querySelector("#notice").innerText,
  );
  await p.tap("#creep");
  await p.waitForSelector("#creep[aria-pressed=true]");
  const c = await p.context().newCDPSession(p);
  async function press(sel, dx = 0) {
    const r = await p.locator(sel).boundingBox();
    await c.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: r.x + r.width / 2 + dx, y: r.y + r.height / 2 }],
    });
  }
  async function release() {
    await c.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  await press(".stick", 24);
  await p.waitForFunction(
    () => parseFloat(document.querySelector("#wheel").textContent) > 0,
  );
  await release();
  await press('[data-key="w"]');
  await p.waitForFunction(
    () => parseFloat(document.querySelector("#live").textContent) > 0,
  );
  await release();
  await p.tap("#stop");
  await p.waitForSelector("#state.red");
  console.log("Touch check passed");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(1600);
  await p.screenshot({ path: "scratch/landscape.jpg" });
} finally {
  await b.close();
}
