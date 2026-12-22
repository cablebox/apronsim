// Pointer capture allows the operator to move two axes at once without
// getting a stuck command when a finger leaves a control.
export function operatorPanel(footer) {
  const groups = [
    ["Travel", "ws", "Forward", "Reverse"],
    ["Steering", "ad", "Left", "Right"],
    ["Lift", "rf", "Raise", "Lower"],
    ["Cab rotation", "qe", "Left", "Right"],
  ];
  footer.setAttribute("aria-label", "Jet bridge controls");
  footer.innerHTML =
    '<div class="consoleBar"><b>Bridge controls</b><span id="instruction"></span></div>' +
    '<div class="stick" title="Drag up or down to drive, sideways to steer" aria-label="Travel and steering joystick"><span>FWD</span><span>L</span><span>R</span><span>REV</span><i></i></div>' +
    groups
      .map(
        ([name, pair, ...labels]) =>
          '<div class="axis"><b>' +
          name +
          "</b>" +
          [...pair]
            .map(
              (k, i) =>
                '<button aria-label="' +
                name +
                " " +
                labels[i] +
                '" data-key="' +
                k +
                '"><kbd>' +
                k +
                "</kbd>" +
                labels[i] +
                "</button>",
            )
            .join("") +
          "</div>",
      )
      .join("") +
    '<div class="safety"><button id="creep" aria-pressed="false">Creep <span>Off</span></button><button id="stop" data-i="OctagonAlert">E-stop</button></div>';
  const pad = footer.querySelector(".stick"),
    knob = pad.querySelector("i"),
    creep = footer.querySelector("#creep");
  const buttons = Array.from(footer.querySelectorAll("[data-key]"));
  const pointers = new Map();
  let owner = null,
    x = 0,
    y = 0,
    slow = false;
  function release() {
    owner = null;
    x = y = 0;
    pointers.clear();
    knob.style.transform = "";
  }
  function reset() {
    release();
    slow = false;
  }
  function bind(el, press, release) {
    el.oncontextmenu = (e) => e.preventDefault();
    el.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      press(e);
    };
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = release;
  }
  for (const b of buttons)
    bind(
      b,
      (e) => pointers.set(e.pointerId, b.dataset.key),
      (e) => pointers.delete(e.pointerId),
    );
  function move(e) {
    if (e.pointerId !== owner) return;
    const r = pad.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width / 2) / (r.width * 0.32);
    const dy = (e.clientY - r.top - r.height / 2) / (r.height * 0.32);
    const scale = Math.max(1, Math.hypot(dx, dy));
    const command = (v) =>
      Math.sign(v) * Math.max(0, (Math.abs(v) - 0.14) / 0.86);
    x = command(dx / scale);
    y = command(dy / scale);
    knob.style.transform =
      "translate(" +
      (dx / scale) * r.width * 0.32 +
      "px," +
      (dy / scale) * r.height * 0.32 +
      "px)";
  }
  bind(
    pad,
    (e) => {
      if (owner === null) {
        owner = e.pointerId;
        move(e);
      }
    },
    (e) => {
      if (owner === e.pointerId) {
        owner = null;
        x = y = 0;
        knob.style.transform = "";
      }
    },
  );
  pad.onpointermove = move;
  creep.onclick = () => (slow = !slow);
  function read(keys) {
    const input = { ...keys, shift: slow || keys.shift };
    for (const key of pointers.values()) input[key] = true;
    if (x) input[x > 0 ? "d" : "a"] ||= Math.abs(x);
    if (y) input[y > 0 ? "s" : "w"] ||= Math.abs(y);
    return input;
  }
  function display(input, s) {
    for (const b of buttons) b.classList.toggle("down", !!input[b.dataset.key]);
    const on = !!input.shift;
    creep.setAttribute("aria-pressed", String(on));
    creep.querySelector("span").textContent = on ? "On" : "Off";
    footer.querySelector("#instruction").textContent = s.failed
      ? "Reset after contact"
      : s.stop
        ? "Stopped · Press Resume"
        : s.phase === "clearance"
          ? "Begin with Pre-check"
          : s.wait > 0
            ? "Wait to drive"
            : s.locked
              ? "Drive locked"
              : s.done
                ? "Cycle complete"
                : "Hold buttons or drag the stick";
  }
  return { read, display, release, reset };
}
