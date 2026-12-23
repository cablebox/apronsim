// Safari 27.1 exposes posture and segments only behind optional flags.
// A split window or the outer display uses the regular responsive layout.
export function watchFold(release) {
  const root = document.documentElement;
  let previous;
  function update() {
    const segments = window.viewport?.segments;
    let pose = "",
      start = 0,
      end = 0;
    if (
      segments?.length === 2 &&
      navigator.devicePosture?.type !== "continuous"
    ) {
      const [a, b] = segments;
      if (
        Math.min(a.width, b.width) >= 380 &&
        innerWidth > 760 &&
        innerWidth < 1120 &&
        innerHeight > 530 &&
        Math.abs(a.x - b.x) > Math.abs(a.y - b.y)
      ) {
        pose = "book";
        start = Math.min(a.right, b.right);
        end = Math.max(a.left, b.left);
      } else if (
        Math.min(a.height, b.height) >= 360 &&
        innerWidth <= 760 &&
        innerHeight > innerWidth &&
        Math.abs(a.y - b.y) > Math.abs(a.x - b.x)
      ) {
        pose = "laptop";
        start = Math.min(a.bottom, b.bottom);
        end = Math.max(a.top, b.top);
      }
    }
    const signature = [innerWidth, pose, start, end].join();
    if (signature === previous) return;
    if (previous) release();
    previous = signature;
    if (pose) root.dataset.fold = pose;
    else delete root.dataset.fold;
    root.style.setProperty("--fold-start", start + "px");
    root.style.setProperty("--fold-end", end + "px");
  }
  update();
  window.addEventListener("resize", update);
  navigator.devicePosture?.addEventListener("change", update);
}
