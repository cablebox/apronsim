import { showPlanning } from "./planning.js";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./style.css";
import {
  createIcons,
  Plane,
  Ruler,
  ChevronDown,
  Orbit,
  Map,
  PanelTop,
  Volume2,
  VolumeX,
  CircleHelp,
  Maximize,
  ScanLine,
  RotateCcw,
  Link2,
  X,
  ShipWheel,
  OctagonAlert,
  Gauge,
  Warehouse,
} from "lucide";
import { aircraft, models, start, metrics, step, advance } from "./physics";
import { init, draw, camera } from "./scene";
const $ = (q) => document.querySelector(q),
  icons = {
    Plane,
    Ruler,
    ChevronDown,
    Orbit,
    Map,
    PanelTop,
    Volume2,
    VolumeX,
    CircleHelp,
    Maximize,
    ScanLine,
    RotateCcw,
    Link2,
    X,
    ShipWheel,
    OctagonAlert,
    Gauge,
    Warehouse,
  };
let s = start(),
  keys = {},
  muted = true,
  audio,
  gain,
  tone,
  backend = "Initializing";
const dialog = $("dialog");
function icon(i) {
  return '<i data-lucide="' + i + '"></i>';
}
function refresh() {
  createIcons({ icons });
}
$("strong").innerHTML = $("strong").innerHTML.replace(
  "ApronSim",
  "Apron<span>Sim</span>",
);
$("#fleet").innerHTML = [
  ["Aircraft", "Plane", aircraft],
  ["Bridge", "Warehouse", models],
]
  .map(
    ([title, i, list]) =>
      "<label>" +
      icon(i) +
      "<div><small>" +
      title +
      "</small><span>" +
      list[0][0] +
      "</span></div>" +
      icon("ChevronDown") +
      '<select aria-label="' +
      title +
      '">' +
      list
        .map(([name], i) => '<option value="' + i + '">' + name + "</option>")
        .join("") +
      "</select></label>",
  )
  .join("");
let selects = document.querySelectorAll("select");
function reset() {
  const id = +selects[0].value;
  s = start(id, +selects[1].value, s.a === id ? s.preset : undefined);
  keys = {};
  setView(0);
}
selects.forEach(
  (el) =>
    (el.onchange = () => {
      el.previousElementSibling.previousElementSibling.querySelector(
        "span",
      ).textContent = el.selectedOptions[0].text;
      el.blur();
      reset();
    }),
);
$("#reset").onclick = reset;
$("#meters").innerHTML = ["Bumper gap", "Lateral", "Height", "Cab angle"]
  .map(
    (label, i) => "<div>" + label + "<em><u></u></em><output></output></div>",
  )
  .join("");
let views = [...document.querySelectorAll("nav button")];
function setView(i) {
  views.forEach((b, j) => b.classList.toggle("selected", i === j));
  camera(i);
}
views.forEach((b, i) => (b.onclick = () => setView(i)));
setView(0);
$("footer").innerHTML =
  [
    ["Travel", "ws", "Forward / Reverse"],
    ["Steer", "ad", "Left / Right"],
    ["Lift", "rf", "Raise / Lower"],
    ["Cab rotate", "qe", "Left / Right"],
    ["Creep", "shift", "Hold for precision"],
  ]
    .map(
      ([label, k, t]) =>
        '<div title="' +
        t +
        '"><div class="keys">' +
        (k === "shift" ? [k] : [...k])
          .map((l) => '<button data-key="' + l + '">' + l + "</button>")
          .join("") +
        "</div><span>" +
        label +
        "</span></div>",
    )
    .join("") + '<button id="stop" data-i="OctagonAlert">E-stop</button>';
document
  .querySelectorAll("[data-i]")
  .forEach((e) => (e.innerHTML = icon(e.dataset.i) + e.innerHTML));
$("#sound").innerHTML = icon("VolumeX");
refresh();
function stop() {
  if (s.failed || s.done) return;
  s.stop = !s.stop;
  s.v = s.lift = s.turn = s.spin = 0;
  keys = {};
  $("#stop").lastChild.textContent = s.stop ? "Resume" : "E-stop";
}
$("#stop").onclick = stop;
function dock() {
  if (s.stop || s.failed) return;
  if (s.phase === "clearance" || s.phase === "service") {
    const initial = s.phase === "clearance";
    $("article").innerHTML =
      "<small>Gate B12 · " +
      aircraft[s.a][0] +
      "</small><h2>" +
      (initial ? "Before moving" : "Before withdrawing") +
      "</h2><p>" +
      (initial
        ? "The aircraft is chocked, engines shut down and beacons off. The crew and receiving team have given the all-clear. Verify the bridge path is clear."
        : "Passenger transfer has ended. Confirm the safety shoe is stowed, aircraft door is closed, roller shutter is clear and the withdrawal path is clear.") +
      '</p><button id="confirm">' +
      (initial ? "Confirm all-clear" : "Confirm and retract") +
      "</button>";
    keys = {};
    dialog.showModal();
    let confirm = $("#confirm");
    confirm.onclick = () => {
      dialog.close();
      advance(s);
    };
    confirm.focus();
  } else advance(s);
}
$("#dock").onclick = dock;
function guide() {
  $("article").innerHTML =
    `<small>APRON OPERATIONS &nbsp; / &nbsp; B12</small><h2>Operator guide</h2>
 <p>Bring the bumper to the forward left passenger door (L1). The four gauges show errors from the target. Green means within tolerance.</p>
 <p><b>1 &nbsp; Line up.</b> Select Pre-check and confirm the all-clear. Hold A or D to turn the wheels, then W or S to drive. Steering stays where you leave it. Positive lateral error means the cab is too far right. Start near +19° (+4° on Nose Loader). Adjust as the tunnel swings. Use 1 / 2 / 3 to change views, drag to look around and scroll to zoom.</p>
 <p><b>2 &nbsp; Level and square.</b> R raises, F lowers. Aim for a floor 10 cm below the sill (height error ±5.5 cm). Use Q / E to rotate left / right. Keep angle under 3° and lateral error under 16 cm. Set height and angle before crossing the 1 m guard. These tolerances are simulator settings.</p>
 <p><b>3 &nbsp; Approach slowly.</b> Hold Shift for creep. Release early to coast. Make light bumper contact at less than 0.105 m/s. Hard or off-center contact ends the run. Space toggles the emergency stop.</p>
 <p><b>4 &nbsp; Secure.</b> Use the yellow action button or Enter for each stage. Engage auto-level, deploy the canopy and inspect the seal. After service, retract and reverse 2–3 m to stand clear.</p>
 <h3>Bridge profiles</h3><p>The corrugated Jetway A2 and glass AT2 use published travel, lift and rotation rates. The AT2 has a faster travel drive and less left cab rotation. Legacy Hydraulic coasts heavily and hesitates after reversing. Nose Loader limits steering to ±9° and lateral travel to 75 cm. Changing equipment starts a new run.</p>
 <p>References include <a href="https://oshkoshaerotech.com/products-and-services/gate-equipment/jetway-passenger-boarding-bridges" target="_blank">Oshkosh AeroTech</a> and <a href="https://www.melbourneairport.com.au/corporate/aerobridge-licence-abda" target="_blank">Melbourne Airport</a>. Handling delays are estimates. This is not an operator qualification tool.</p>
 <small>${backend} · Illustrative simulation only</small>`;
  keys = {};
  if (gain) gain.gain.value = 0;
  dialog.showModal();
}
$("#help").onclick = guide;
$("#specs").onclick = () => {
  keys = {};
  if (gain) gain.gain.setTargetAtTime(0, audio.currentTime, 0.02);
  showPlanning(dialog, s, (preset) => {
    s = start(s.a, s.m, preset);
    setView(0);
  });
};
$("#close").onclick = () => dialog.close();
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
$("#sound").onclick = () => {
  muted = !muted;
  if (!audio) {
    audio = new AudioContext();
    gain = audio.createGain();
    tone = audio.createOscillator();
    tone.type = "triangle";
    tone.connect(gain).connect(audio.destination);
    gain.gain.value = 0;
    tone.start();
  }
  audio.resume();
  $("#sound").innerHTML = icon(muted ? "VolumeX" : "Volume2");
  refresh();
};
const buttons = [...document.querySelectorAll("[data-key]")];
for (let b of buttons) {
  b.onpointerdown = (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys[b.dataset.key] = true;
  };
  b.onlostpointercapture = () => (keys[b.dataset.key] = false);
}
window.onkeydown = (e) => {
  if (dialog.open || e.target.tagName === "SELECT") return;
  let key = e.key.toLowerCase();
  if (key === " ") e.preventDefault();
  if (e.repeat) return;
  keys[key] = true;
  if (key === " ") stop();
  if (key === "enter" && e.target.tagName !== "BUTTON") dock();
  if ("123".includes(key)) setView(+key - 1);
  if (key === "?") guide();
};
window.onkeyup = (e) => (keys[e.key.toLowerCase()] = false);
window.onblur = () => (keys = {});
document.addEventListener("click", (e) => e.target.closest("button")?.blur());
let out = document.querySelectorAll("output");
function commands() {
  return ["w", "a", "s", "d", "q", "e", "r", "f"].some((key) => keys[key]);
}
function update() {
  let b = metrics(s);
  [b.edge, b.offset, b.level, s.yaw].forEach((v, i) => {
    let ok = Math.abs(v) < [0.0001, 0.16, 0.055, 3][i],
      o = out[i];
    o.textContent =
      (i && v > 0.004 ? "+" : "") +
      v.toFixed(i === 3 ? 1 : 2) +
      (i === 3 ? "°" : " m");
    o.parentNode.style.setProperty("--accent", ok ? "#53e3ac" : "#ffc541");
    o.previousElementSibling.firstChild.style.left =
      50 + Math.max(-49, Math.min(49, (v / [6, 2, 0.75, 20][i]) * 49)) + "%";
  });
  let action = {
    clearance: "Pre-check",
    drive: "Auto-level",
    level: "Deploy canopy",
    deploy: "Deploying",
    secure: "Confirm seal",
    service: "Undock",
    retract: "Retracting",
    withdraw: "Stand clear",
    parked: "Complete",
  }[s.phase];
  $("#dock").lastChild.textContent = action;
  $("#state").textContent = s.failed
    ? "Contact"
    : s.stop
      ? "Stopped"
      : s.phase === "parked"
        ? "Clear"
        : s.done
          ? "Docked"
          : s.locked
            ? "Docking"
            : b.ready
              ? "Aligned"
              : Math.abs(s.v) > 0.005
                ? "Moving"
                : "Ready";
  $("#state").classList.toggle("red", !!(s.stop || s.failed));
  $("time").textContent = [s.time / 60, s.time % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");
  $("#dock").disabled = !!(
    s.stop ||
    s.failed ||
    ["parked", "deploy", "retract"].includes(s.phase) ||
    (s.phase === "drive" && !b.ready) ||
    (s.phase === "withdraw" &&
      (b.edge < 2 || b.edge > 3 || Math.abs(s.v) >= 0.005))
  );
  $("#stop").lastChild.textContent = s.stop ? "Resume" : "E-stop";
  $("#stop").disabled = !!(s.failed || s.done);
  $("#notice").textContent = s.failed
    ? s.failed + " · Reset to retry"
    : s.stop
      ? "Emergency stop · Space to resume"
      : {
          clearance: commands() ? "Confirm pre-check before moving" : "",
          drive:
            s.wait > 0
              ? "Wait to drive"
              : b.ready
                ? "Light contact · Engage auto-level"
                : s.limit ||
                  (b.edge < 1.2 && !b.aligned
                    ? "Check height, angle and lateral offset"
                    : b.edge < 1
                      ? "Hold Shift to creep into light contact"
                      : ""),
          level: "Auto-level engaged · Deploy canopy",
          deploy: "Deploying canopy…",
          secure: "Inspect the canopy seal around L1",
          service:
            "Docked at L1 · Auto-level active · " + $("time").textContent,
          retract: "Auto-level off · Retracting canopy…",
          withdraw: "Reverse 2–3 m and stop",
          parked: "Bridge clear · Cycle complete",
        }[s.phase];
  $("#live").textContent = Math.abs(s.v).toFixed(2) + " m/s";
  $("#wheel").textContent = (s.steer > 0 ? "+" : "") + s.steer.toFixed(1) + "°";
  for (let b of buttons) b.classList.toggle("down", !!keys[b.dataset.key]);
  if (audio) {
    let power = !!(s.wait > 0 || s.v || s.spin || s.turn || s.lift);
    gain.gain.setTargetAtTime(
      muted || dialog.open || !power ? 0 : 0.055,
      audio.currentTime,
      0.08,
    );
    tone.frequency.value =
      s.wait > 0
        ? 610
        : 68 + Math.abs(s.v) * 95 + Math.abs(s.lift) * 580 + Math.abs(s.turn);
  }
}
$("section").insertAdjacentHTML(
  "beforeend",
  "<aside>" +
    icon("Gauge") +
    '<span id="live"></span>' +
    icon("ShipWheel") +
    '<span id="wheel"></span></aside>',
);
refresh();
let last = performance.now(),
  nextUpdate = 0;
function tick(t) {
  let dt = Math.min(0.25, (t - last) / 1000);
  last = t;
  if (!dialog.open) {
    while (dt > 0) {
      step(s, keys, Math.min(dt, 0.01));
      dt -= 0.01;
    }
    if (t >= nextUpdate) {
      update();
      nextUpdate = t + 45;
    }
    draw(s);
  }
  requestAnimationFrame(tick);
}
try {
  backend = await init($("main"));
  tick(performance.now());
  $("#loading").remove();
} catch (e) {
  console.error(e);
  $("#loading").textContent =
    "Rendering unavailable. Enable graphics acceleration in Chrome and reload.";
}
