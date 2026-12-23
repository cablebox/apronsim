// Keep visual changes independent of the active run. Wind is an optional
// exercise, not a guessed performance limit for any bridge.
export const conditions = { light: "day", weather: "clear", wind: false };
const groups = [
  [
    "light",
    "Time of day",
    [
      ["day", "Day"],
      ["dusk", "Dusk"],
      ["night", "Night"],
    ],
  ],
  [
    "weather",
    "Visibility",
    [
      ["clear", "Clear"],
      ["rain", "Rain"],
      ["fog", "Fog"],
    ],
  ],
  [
    "wind",
    "Wind advisory drill",
    [
      [false, "Off"],
      [true, "Enabled"],
    ],
  ],
];
export function applyConditions(s) {
  s.light = conditions.light;
  s.weather = conditions.weather;
  const btn = document.querySelector("#weather");
  const name = groups.map(
    ([key, , opts]) => opts.find(([v]) => conditions[key] === v)[1],
  );
  btn.title =
    "Conditions · " +
    name.slice(0, 2).join(" · ") +
    (conditions.wind ? " · Wind drill" : "");
  btn.querySelector("span").textContent =
    conditions.weather !== "clear"
      ? name[1]
      : conditions.light !== "day"
        ? name[0]
        : conditions.wind
          ? "Wind"
          : "Weather";
  btn.classList.toggle(
    "active",
    conditions.weather !== "clear" ||
      conditions.light !== "day" ||
      conditions.wind,
  );
}
export function showConditions(dialog, apply) {
  const el = dialog.querySelector("article");
  const next = { ...conditions };
  el.innerHTML =
    '<small>Gate B12</small><h2>Ramp conditions</h2><div class="wx">' +
    groups
      .map(
        ([key, label, opts]) =>
          "<h3>" +
          label +
          '</h3><div class="choices" role="group" aria-label="' +
          label +
          '">' +
          opts
            .map(
              ([v, name]) =>
                "<button data-" +
                key +
                '="' +
                v +
                '" aria-pressed="' +
                (v === next[key]) +
                '">' +
                name +
                "</button>",
            )
            .join("") +
          "</div>",
      )
      .join("") +
    '<p>When enabled, a simulated gust warning stops movement after drive enable. Wait for ramp clearance, release the controls and acknowledge the hold.</p><p id="wxInfo"></p><button id="applyWeather"></button></div>';
  const submit = el.querySelector("#applyWeather");
  function update() {
    const reset = next.wind !== conditions.wind;
    submit.textContent = reset ? "Start new run" : "Apply conditions";
    el.querySelector("#wxInfo").textContent = reset
      ? "Changing the wind drill restarts this approach."
      : "Lighting and visibility can change during a run.";
  }
  for (const [key, , opts] of groups) {
    const buttons = el.querySelectorAll("[data-" + key + "]");
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          next[key] = opts[i][0];
          buttons.forEach((c) =>
            c.setAttribute("aria-pressed", String(c === b)),
          );
          update();
        }),
    );
  }
  update();
  submit.onclick = () => {
    const reset = next.wind !== conditions.wind;
    Object.assign(conditions, next);
    dialog.close();
    apply(reset);
  };
  dialog.showModal();
}
