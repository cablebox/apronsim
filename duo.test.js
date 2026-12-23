import { webkit, devices } from "playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
// Safari 27.1 widths, small and large heights from webkit.org/blog/18486/
const sizes = [
  [382, 580],
  [382, 618],
  [594, 368],
  [594, 406],
  [669, 867],
  [669, 902],
  [951, 585],
  [951, 620],
  [385, 571],
  [385, 609],
];
const browser = await webkit.launch();
try {
  const page = await browser.newPage({
    ...devices["iPhone 13"],
    deviceScaleFactor: 1,
  });
  page.setDefaultTimeout(95000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(
    pathToFileURL(resolve(process.env.TEST_PAGE || "dist/index.html")).href,
  );
  await page.locator("#loading").waitFor({ state: "detached" });
  await page.tap('[title="Wheel camera"]');
  async function check(width, height, pose = "") {
    await page.setViewportSize({ width, height });
    if (pose)
      await page.evaluate((pose) => {
        const posture = new EventTarget();
        posture.type = "folded";
        Object.defineProperty(navigator, "devicePosture", {
          value: posture,
          configurable: true,
        });
        const x = innerWidth / 2,
          y = innerHeight / 2;
        const segments =
          pose === "book"
            ? [
                new DOMRect(0, 0, x, innerHeight),
                new DOMRect(x, 0, x, innerHeight),
              ]
            : [
                new DOMRect(0, 0, innerWidth, y),
                new DOMRect(0, y, innerWidth, y),
              ];
        Object.defineProperty(window, "viewport", {
          value: { segments },
          configurable: true,
        });
        window.dispatchEvent(new Event("resize"));
      }, pose);
    await page.waitForTimeout(200);
    const issues = await page.evaluate((pose) => {
      const issues = [];
      const root = document.documentElement;
      if ((root.dataset.fold || "") !== pose) issues.push("pose");
      for (const el of document.querySelectorAll(
        "button,select,.stick,#cctv,#status,section.panel",
      )) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const name = el.id || el.textContent.trim() || el.className;
        if (
          r.left < -0.5 ||
          r.top < -0.5 ||
          r.right > innerWidth + 0.5 ||
          r.bottom > innerHeight + 0.5
        )
          issues.push(name + " bounds");
        if (
          pose === "book" &&
          r.left < innerWidth / 2 &&
          r.right > innerWidth / 2
        )
          issues.push(name + " crease");
        if (
          pose === "laptop" &&
          r.top < innerHeight / 2 &&
          r.bottom > innerHeight / 2
        )
          issues.push(name + " crease");
        if (
          el.matches("button,select,.stick,#cctv") &&
          !el.contains(
            document.elementFromPoint(
              r.left + r.width / 2,
              r.top + r.height / 2,
            ),
          )
        )
          issues.push(name + " covered");
      }
      return issues;
    }, pose);
    console.log(width, height, pose, issues);
    errors.push(...issues);
    if (process.env.CAPTURE && pose)
      await page.screenshot({
        path: "scratch/" + process.env.CAPTURE + pose + ".jpg",
      });
  }
  for (const size of sizes) await check(...size);
  for (const [w, h, pose] of [
    [669, 867, "laptop"],
    [951, 585, "book"],
  ]) {
    await check(w, h, pose);
    await page.tap("#more");
    await page.tap("[data-tool=graphics]");
    const r = await page.locator("dialog").boundingBox();
    assert.ok(pose === "book" ? r.x >= w / 2 : r.y >= h / 2, JSON.stringify(r));
    await page.tap("#close");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
