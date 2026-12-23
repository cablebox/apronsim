const storageKey = "apronsim.graphics.v1";
const fields = {
  resolution: [
    "Resolution",
    {
      auto: "Auto",
      1: "1×",
      1.5: "1.5×",
      2: "2×",
      2.5: "2.5×",
      3: "3×",
      native: "Native",
    },
  ],
  shadows: [
    "Shadows",
    { auto: "Auto", off: "Off", medium: "Medium", high: "High" },
  ],
  aa: ["Antialiasing", { auto: "Auto", off: "Off", on: "MSAA" }],
  rain: ["Rain streaks", { on: "On", off: "Off" }],
  glow: ["Light halos", { on: "On", off: "Off" }],
};
const defaults = {
  resolution: "auto",
  shadows: "auto",
  aa: "auto",
  rain: "on",
  glow: "on",
};
export const recovery = new URLSearchParams(globalThis.location?.search).has(
  "compat",
);
export const graphics = { ...defaults };
if (recovery)
  Object.assign(graphics, { resolution: "1", shadows: "off", aa: "off" });
else {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    for (const [key, [, values]] of Object.entries(fields))
      if (typeof saved?.[key] === "string" && Object.hasOwn(values, saved[key]))
        graphics[key] = saved[key];
  } catch {
    /* Private browsing may deny storage. */
  }
}
export function pixelRatio(w, h, mode = graphics.resolution) {
  const phone = matchMedia("(pointer: coarse)").matches;
  if (mode === "auto")
    return Math.min(
      devicePixelRatio,
      phone ? Math.min(3, Math.sqrt(3600000 / (w * h))) : 1.6,
    );
  const requested = mode === "native" ? devicePixelRatio : Number(mode);
  return Math.min(
    requested,
    Math.sqrt((phone ? 5000000 : 10000000) / (w * h)),
    8192 / Math.max(w, h),
  );
}

export function showGraphics(dialog, backend, redraw) {
  const article = dialog.querySelector("article");
  article.innerHTML = `<form class="gfx"><small>Display · ${backend}</small><h2>Graphics</h2>
 <output id="pixels"></output>
 ${Object.entries(fields)
   .map(
     ([key, [title, values]]) =>
       `<label>${title}<select name="${key}">${Object.entries(values)
         .map(([value, label]) => `<option value="${value}">${label}</option>`)
         .join("")}</select></label>`,
   )
   .join("")}
 <p id="gfxHint" role="status"></p>
 <div><button type="button" id="defaults">Defaults</button><button type="submit" id="applyGraphics"></button></div></form>`;
  const form = article.querySelector("form"),
    hint = form.querySelector("#gfxHint"),
    apply = form.querySelector("#applyGraphics");
  const draft = () => Object.fromEntries(new FormData(form));
  const restart = (d) =>
    recovery || d.aa !== graphics.aa || d.shadows !== graphics.shadows;
  function preview() {
    const d = draft(),
      { clientWidth: w, clientHeight: h } = document.querySelector("main");
    const r = pixelRatio(w, h, d.resolution);
    form.querySelector("output").textContent =
      `${Math.floor(w * r)} × ${Math.floor(h * r)} px · ${r.toFixed(2)}×`;
    hint.textContent = restart(d)
      ? "Applying these settings reloads the simulator and resets this run."
      : "Higher resolution sharpens both cameras and may reduce frame rate.";
    apply.textContent = restart(d) ? "Apply & restart" : "Apply";
  }
  function fill(values) {
    for (const [k, v] of Object.entries(values))
      form.elements.namedItem(k).value = v;
    preview();
  }
  form.onchange = preview;
  form.querySelector("#defaults").onclick = () => fill(defaults);
  fill(graphics);
  form.onsubmit = (e) => {
    e.preventDefault();
    const d = draft();
    try {
      localStorage.setItem(storageKey, JSON.stringify(d));
    } catch {
      hint.textContent = "Allow site storage to save graphics settings.";
      return;
    }
    if (restart(d)) {
      const url = new URL(location.href);
      url.searchParams.delete("compat");
      if (recovery) location.replace(url.href);
      else location.reload();
      return;
    }
    Object.assign(graphics, d);
    redraw();
    dialog.close();
  };
  const observer = new ResizeObserver(preview);
  observer.observe(document.querySelector("main"));
  dialog.addEventListener("close", () => observer.disconnect(), { once: true });
  dialog.showModal();
  dialog.scrollTop = 0;
}
