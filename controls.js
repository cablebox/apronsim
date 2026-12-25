import { feet, speedText } from "./units.js";
import { windHeld } from "./wind.js";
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
  const axes = groups
    .map(
      ([name, pair, ...labels]) => `
    <div class="axis"><b>${name}</b>
      ${[...pair]
        .map(
          (k, i) => `<button aria-label="${name} ${labels[i]}" data-key="${k}">
        <kbd>${k}</kbd><span>${labels[i]}</span>
      </button>`,
        )
        .join("")}
    </div>`,
    )
    .join("");
  footer.innerHTML = `
    <div class="cameraCase">
      <div id="cctv" role="button" tabindex="0" aria-label="Expand wheel camera" title="Expand wheel camera"></div>
      <div class="cameraTrim"><span></span>WHEEL CAM <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 7V2h5M11 2h5v5M2 11v5h5M11 16h5v-5"/></svg></div>
    </div>
    <div class="safety">
      <button id="stop" title="Emergency stop (Space)">E-stop</button>
      <button id="creep" aria-pressed="false" title="Precision speed (Shift)">Creep <span>Off</span></button>
    </div>
    <div class="hmi">
      <div class="hmiBar"><b id="hmiName"></b><span id="mode"></span></div>
      <div class="hmiGraphic">
        <svg viewBox="0 0 200 66" aria-hidden="true">
          <defs>
            <pattern id="corrugation" width="4" height="22" patternUnits="userSpaceOnUse"><rect width="4" height="22" fill="#9cbede"/><path d="M0 0V22" stroke="#377093" stroke-width="2"/></pattern>
          </defs>
          <path d="M4 59H196" stroke="#7596aa" stroke-dasharray="4 2"/>
          <rect x="15" y="30" width="7" height="27" fill="#9bb5c8"/>
          <g id="hmiShaft">
            <rect x="17" y="13" width="66" height="19" fill="url(#corrugation)" stroke="#cacfdc"/>
            <rect id="hmiTunnel" x="58" y="12" width="78" height="22" fill="url(#corrugation)" stroke="#dee5ec"/>
          </g>
          <path d="M6 31V13L11 9H25L28 13V31Z" fill="#b7d5e8" stroke="#e7f0f9"/>
          <path d="M10 14V29M16 14V29M23 14V29" stroke="#527991" stroke-width="2"/>
          <g id="hmiBogie"><rect x="-2" y="16" width="5" height="36" fill="#83a1ad"/><rect x="-9" y="48" width="19" height="5" rx="1" fill="#f5b643"/>
          <g fill="#101a2b" stroke="#a2c3dc" stroke-width="2"><circle r="5" cx="-6" cy="53"/><circle r="5" cx="6" cy="53"/></g></g>
          <g id="hmiCab"><path d="M-6 -12H15L19 -7V12H-6Z" fill="#bfdaef" stroke="white"/><path fill="#365872" d="M5 -9H15V1H5Z"/>
          <path d="M21 -9V13" stroke-width="3" stroke="#f9c14d"/></g>
        </svg>
        <svg viewBox="0 0 76 70" aria-label="Wheel heading indicator">
          <circle cx="38" cy="34" r="30" fill="#9aafb8" stroke="#7398aa"/>
          <circle cx="38" cy="34" r="26" stroke="#416375" stroke-width="4" stroke-dasharray=".9 5.9" fill="none"/>
          <path d="M38 3V12M7 34H16M60 34H69" stroke="white"/>
          <g id="hmiWheel">
            <rect x="27" y="31" width="22" height="6" fill="#153446"/>
            <rect x="22" y="24" width="8" height="20" rx="2" fill="#0a1d29"/>
            <rect x="46" y="24" width="8" height="20" rx="2" fill="#0a1d29"/>
          </g>
          <path d="M38 15L44 28H32Z" fill="#ea252f" stroke="#842128" stroke-width=".7"/>
        </svg>
      </div>
      <div class="hmiValues">
        <div>Length<span id="hmiLength"></span></div>
        <div>Floor<span id="hmiHeight"></span></div>
        <div>Steer<span id="hmiSteer"></span></div>
        <div>Cab<span id="hmiAngle"></span></div>
        <div>Speed<span id="hmiSpeed"></span></div>
        <div>Canopy<span id="hmiSeal"></span></div>
      </div>
      <div id="instruction"></div>
    </div>
    <div class="keyBank">${axes}</div>
    <div class="drivePod">
      <div class="driveLights"><span id="waitLamp">Wait to drive</span><span id="driveLamp">Drive enabled</span></div>
      <div class="stick" role="group" tabindex="0" title="Drag up or down to drive, sideways to steer"
        aria-label="Travel and steering joystick. Hold up or down to drive, left or right to steer."
        aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight">
        <span></span><span></span><span></span><span></span><i></i>
      </div>
    </div>`;
  const find = (id) => footer.querySelector("#" + id);
  const cctv = find("cctv");
  cctv.onclick = () => {
    const views = document.querySelectorAll("nav button");
    views[views[2].classList.contains("selected") ? 0 : 2].click();
  };
  cctv.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.stopPropagation();
      e.preventDefault();
      cctv.click();
    }
  };
  const instruments = Object.fromEntries(
    [...footer.querySelectorAll("[id]")].map((el) => [el.id, el]),
  );
  function set(id, v) {
    if (instruments[id].textContent !== v) instruments[id].textContent = v;
  }
  const pad = footer.querySelector(".stick"),
    knob = pad.querySelector("i"),
    creep = footer.querySelector("#creep");
  const buttons = Array.from(footer.querySelectorAll("[data-key]"));
  const pointers = new Map();
  const arrows = new Set();
  const directions = new Map([
    ["ArrowUp", "w"],
    ["ArrowDown", "s"],
    ["ArrowLeft", "a"],
    ["ArrowRight", "d"],
  ]);
  pad.onkeydown = pad.onkeyup = (e) => {
    const key = directions.get(e.key);
    if (!key) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "keyup") arrows.delete(key);
    else if (!e.repeat) arrows.add(key);
  };
  pad.onblur = () => arrows.clear();
  let owner = null,
    x = 0,
    y = 0,
    slow = false;
  function release() {
    owner = null;
    x = y = 0;
    pointers.clear();
    arrows.clear();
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
    if (!r.width || !r.height) return release();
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
  // Some webviews end a gesture outside its capture target. Release
  // only the ending pointer so a second thumb can keep another axis held.
  const finish = (event) => {
    pointers.delete(event.pointerId);
    if (owner === event.pointerId) pad.onpointerup(event);
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    footer.ownerDocument?.addEventListener(type, finish, true);
  footer.ownerDocument?.addEventListener(
    "pointermove",
    (e) => {
      if (e.buttons === 0) finish(e);
    },
    true,
  );
  for (const type of ["touchend", "touchcancel"])
    footer.ownerDocument?.addEventListener(
      type,
      (e) => {
        if (!e.touches.length) release();
      },
      true,
    );
  pad.onpointermove = move;
  creep.onclick = () => (slow = !slow);
  // Browsers can omit the compatibility click when another thumb is
  // already driving. Activate once on release inside the original button.
  {
    const button = creep;
    button.addEventListener(
      "touchend",
      (e) => {
        if (!e.cancelable) return;
        e.preventDefault();
        const r = button.getBoundingClientRect();
        for (const t of e.changedTouches) {
          if (
            t.clientX >= r.left &&
            t.clientX <= r.right &&
            t.clientY >= r.top &&
            t.clientY <= r.bottom
          ) {
            button.click();
            break;
          }
        }
      },
      { passive: false },
    );
  }
  function read(keys) {
    const input = { ...keys, shift: slow || keys.shift };
    for (const key of pointers.values()) input[key] = true;
    for (const key of arrows) input[key] = true;
    if (x) input[x > 0 ? "d" : "a"] ||= Math.abs(x);
    if (y) input[y > 0 ? "s" : "w"] ||= Math.abs(y);
    return input;
  }
  function display(input, s, controllerHint = "") {
    for (const b of buttons) b.classList.toggle("down", !!input[b.dataset.key]);
    const on = !!input.shift;
    if (creep.getAttribute("aria-pressed") !== String(on)) {
      creep.setAttribute("aria-pressed", String(on));
      creep.querySelector("span").textContent = on ? "On" : "Off";
    }
    const locked =
      windHeld(s) ||
      s.stop ||
      s.failed ||
      s.locked ||
      s.done ||
      s.phase === "parked" ||
      (s.training &&
        (s.training.release ||
          (s.phase === "withdraw" && s.training.stage !== "travel"))) ||
      s.hazard?.phase === "removing" ||
      s.hazard?.mustRelease;
    const waiting = s.phase === "clearance" || s.wait > 0;
    const enabled = !locked && !waiting;
    footer.classList.toggle("legacy", s.m >= 2);
    footer.classList.toggle("stacked", s.m === 1);
    footer.classList.toggle(
      "pressure",
      !!(s.jam?.direction || s.training?.fault),
    );
    instruments.stop.classList.toggle("latched", s.stop);
    instruments.waitLamp.classList.toggle("lit", !!waiting && !locked);
    instruments.driveLamp.classList.toggle("lit", enabled);
    instruments.mode.classList.toggle("fault", !!(s.stop || s.failed));
    set(
      "hmiName",
      ["Jetway A2", "Jetway AT2", "Hydraulic", "Nose Loader"][s.m],
    );
    set(
      "mode",
      s.training?.fault
        ? "Level fault"
        : s.jam?.direction
          ? "Stick fault"
          : windHeld(s) && !s.stop
            ? "Wind hold"
            : s.failed
              ? "Fault"
              : s.stop
                ? "Stop"
                : s.phase === "parked"
                  ? s.training?.stage === "home"
                    ? "HOME"
                    : "Clear"
                  : s.phase === "retract"
                    ? "Retract"
                    : s.locked
                      ? "Auto level"
                      : waiting
                        ? "Standby"
                        : on
                          ? "Creep"
                          : "Operate",
    );
    const length = Math.hypot(s.x - s.px, s.z - s.pz);
    set("hmiLength", feet(length, 1) + " ft");
    set("hmiHeight", feet(s.h, 1) + " ft");
    set("hmiSteer", s.steer.toFixed(1) + "°");
    set("hmiAngle", s.yaw.toFixed(1) + "°");
    set("hmiSpeed", speedText(s.v));
    set("hmiSeal", Math.round(s.seal * 100) + "%");
    // Side elevation with fixed rotunda and moving bogie. Match the true tunnel grade.
    const reach = length * 5.1;
    const grade = Math.atan2(3.55 - s.h, length);
    const cabX = 17 + reach,
      cabY = 23 + reach * Math.tan(grade);
    instruments.hmiTunnel.setAttribute("width", reach - 41);
    instruments.hmiShaft.setAttribute(
      "transform",
      `rotate(${(grade * 180) / Math.PI} 17 23)`,
    );
    instruments.hmiBogie.setAttribute("transform", `translate(${cabX - 13} 0)`);
    instruments.hmiCab.setAttribute("transform", `translate(${cabX} ${cabY})`);
    instruments.hmiWheel.setAttribute("transform", `rotate(${s.steer} 38 34)`);
    set(
      "instruction",
      s.training?.fault
        ? "Tracking lost"
        : s.jam?.direction
          ? s.stop
            ? "Reset drill"
            : "Stick jam · E-stop"
          : windHeld(s) && !s.stop
            ? "Ramp wind hold"
            : s.failed
              ? "Contact · Reset required"
              : s.stop
                ? "Stopped · Press Resume"
                : s.hazard?.phase === "removing"
                  ? "Ramp crew clearing path"
                  : s.phase === "clearance"
                    ? "Begin with Pre-check"
                    : s.wait > 0
                      ? "Wait to drive"
                      : s.phase === "parked"
                        ? s.training && !s.done
                          ? "Wait for sign-off"
                          : "Cycle complete"
                        : s.phase === "withdraw"
                          ? "Reverse 6.6–9.8 ft"
                          : s.limit ||
                            (s.locked
                              ? "Drive locked"
                              : controllerHint || "Hold buttons or drag stick"),
    );
    if (owner === null || s.jam?.direction) {
      const dx = Number(input.d || 0) - Number(input.a || 0),
        dy = Number(input.s || 0) - Number(input.w || 0);
      knob.style.transform =
        dx || dy ? `translate(${dx * 52}%,${dy * 52}%)` : "";
    }
  }
  return { read, display, release, reset };
}
