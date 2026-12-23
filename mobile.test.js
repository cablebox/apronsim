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
  const c = await p.context().newCDPSession(p);
  async function point(sel, id, dx = 0, dy = 0) {
    const r = await p.locator(sel).boundingBox();
    return { id, x: r.x + r.width / 2 + dx, y: r.y + r.height / 2 + dy };
  }
  const touch = (type, ...touchPoints) =>
    c.send("Input.dispatchTouchEvent", { type, touchPoints });
  const stick = await point(".stick", 1, 17, -18);
  await touch("touchStart", stick);
  await p.waitForFunction(
    () =>
      parseFloat(document.querySelector("#wheel").textContent) > 0 &&
      parseFloat(document.querySelector("#live").textContent) > 0,
  );
  // Lift only the second finger while the first one keeps driving.
  const creep = await point("#creep", 2);
  await touch("touchStart", stick, creep);
  await touch("touchEnd", creep);
  await p.waitForSelector("#creep[aria-pressed=true]");
  const stop = await point("#stop", 3);
  await touch("touchStart", stick, stop);
  await p.waitForSelector("#state.red");
  await touch("touchEnd", stop);
  await touch("touchEnd");
  await p.waitForSelector("#state.red");
  await p.tap("#stop");
  await p.waitForSelector("#state:not(.red)");
  await p.tap("#drills");
  await p.tap('[data-drill="jam"]');
  await p.tap("#dock");
  await p.tap("#confirm");
  await p.waitForFunction(
    () => document.querySelector("#state").innerText === "Ready",
  );
  const left = await point(".stick", 4, -19, -16);
  await touch("touchStart", left);
  await p.waitForFunction(() =>
    document.querySelector("#notice").innerText.includes("Joystick stuck"),
  );
  await touch("touchEnd");
  await p.waitForSelector('[data-key="a"].down');
  await p.waitForSelector('[data-key="w"].down');
  await p.tap("#stop");
  await p.waitForSelector("#stop:disabled");
  await p.waitForSelector('[data-key="a"]:not(.down)');
  await p.tap("#reset");
  await p.waitForSelector("#stop:enabled");
  console.log("Touch and joystick jam checks passed");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(1600);
  await p.screenshot({ path: "scratch/landscape.jpg" });
} finally {
  await b.close();
}
