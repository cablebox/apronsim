import { ramp, connectBridge, gateAction, handleGate } from "./ramp-ui.js";
import {
  newShift,
  shiftTick,
  incidents,
  runnerLine,
  canReply,
} from "./standby.js";
import { showEpisode, storyStatus } from "./standby-ui.js";
import {
  loadChallenge,
  simulate,
  rankedResult,
  capture,
} from "./leaderboard/client.js";
import { gaugeText, speedText } from "./units.js";
import { watchFold } from "./fold.js";
import { showGraphics } from "./graphics.js";
import { createSound } from "./sound.js";
import {
  startTraining,
  trainingStep,
  trainingAction,
  trainingStatus,
} from "./training.js";
import "./training.css";
import { conditions, applyConditions, showConditions } from "./conditions.js";
import { setWind, windHeld, acknowledgeWind } from "./wind.js";
import { drills, setDrill, requestRamp, stopped } from "./hazards.js";
import { operatorPanel } from "./controls.js";
import { showPlanning } from "./planning.js";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./style.css";
import "./console.css";
import "./selector.css";
import "./conditions.css";
import "./phone.css";
import {
  createIcons,
  Plane,
  Ruler,
  ChevronDown,
  Video,
  Shuffle,
  CloudSun,
  PanelTop,
  Volume2,
  VolumeX,
  Ellipsis,
  Settings,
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
import {
  aircraft,
  models,
  start,
  metrics,
  step,
  advance,
  inch,
  minGap,
  maxGap,
  emergencyStop,
} from "./physics";
import { Controller } from "./gamepad.js";
import { init, draw, camera, look, refreshGraphics } from "./scene";
const $ = (q) => document.querySelector(q),
  icons = {
    Plane,
    Ruler,
    ChevronDown,
    Video,
    Shuffle,
    CloudSun,

    PanelTop,
    Volume2,
    VolumeX,
    Ellipsis,
    Settings,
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
  sound,
  backend = "Initializing";
let campaignDay,
  shiftKind = null,
  savedWeather;
function changeShift(kind) {
  if (kind && !shiftKind) {
    savedWeather = { ...conditions };
    Object.assign(conditions, { light: "dusk", wind: false });
  }
  if (!kind && shiftKind) Object.assign(conditions, savedWeather);
  shiftKind = kind;
}
let course = "quick",
  selectedDrill = "random",
  activeView = 0,
  radioMessage = "",
  radioUntil = 0;
function setupRun() {
  setDrill(s, selectedDrill);
  if (course !== "quick") startTraining(s, course === "fault");
  setWind(s, conditions.wind);
  applyConditions(s);
  if (shiftKind === "campaign") s.campaign = campaignDay;
  else if (shiftKind) s.story = newShift(shiftKind);
}
const race = loadChallenge();
if (race) {
  s = race.s;
  course = race.run.mode;
  selectedDrill = "clear";
  setWind(s, false);
  applyConditions(s);
} else setupRun();
const dialog = $("dialog");
connectBridge((day) => {
  if (race) return;
  if (day === null) {
    if (shiftKind === "campaign") {
      changeShift(null);
      delete s.campaign;
      if (s.phase !== "parked") reset();
    }
    return;
  }
  if (shiftKind === "campaign" && s.campaign === day && !s.failed) return;
  course = "quick";
  selectedDrill = "clear";
  campaignDay = day;
  changeShift("campaign");
  reset();
});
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
if (race) {
  for (const [index, select] of [...selects].entries()) {
    select.value = String(index ? s.m : s.a);
    select.previousElementSibling.previousElementSibling.querySelector(
      "span",
    ).textContent = select.selectedOptions[0].text;
    select.disabled = true;
  }
  $("#specs").disabled = $("#weather").disabled = true;
  $("#drills span").textContent = "Ranked";
  $("#drills").title =
    "Weekly challenge · " + race.run.airport + " " + race.run.gate;
  s.training.team = race.run.airport + " · " + race.run.gate;
  $("#status b").textContent = race.run.airport + " · " + race.run.gate;
  document.title =
    "Ranked · " + race.run.airport + " " + race.run.gate + " | ApronSim";
}
$("#weather").onclick = () => {
  clearInputs();
  showConditions(dialog, (restart) => (restart ? reset() : applyConditions(s)));
};
function episode(t, reply = false, passengerMenu = false) {
  if (race) return;
  clearInputs();
  function startShift(kind) {
    course = "quick";
    selectedDrill = "clear";
    changeShift(kind);
    reset();
    if (kind) episode(s.story);
    else dialog.close();
  }
  if (reply) t.page = "cone";
  showEpisode(dialog, t, startShift, () => startShift(null), passengerMenu);
}
$("#rampStart").onclick = () => {
  if (race) return;
  clearInputs();
  ramp(dialog);
};
$("#drills").onclick = () => {
  clearInputs();
  if (race) {
    $("article").innerHTML =
      '<small>WEEKLY CHALLENGE</small><h2></h2><p>Finish the full procedure and sign off to submit. Leaving the run discards unsubmitted progress.</p><a class="boardLink" href="./gates/">Leave for leaderboard</a><a href="./">Return to practice</a>';
    $("article h2").textContent = race.run.airport + " · " + race.run.gate;
    dialog.showModal();
    return;
  }
  $("article").innerHTML =
    '<small>Bridge operations</small><h2>Practice scenarios</h2><a class="boardLink" href="./gates/">Weekly leaderboard · Choose a gate ↗</a><button class="storyStart">♥ Love on Standby · Night shift</button><div class="choices" id="courses"><button data-course="quick">Quick practice</button><button data-course="full">Full procedure</button><button data-course="fault">Fault exercise</button></div><p id="courseInfo"></p><h3>Select a stand or drill</h3><div class="choices">' +
    Object.entries(drills)
      .map(
        ([id, name]) =>
          '<button aria-pressed="' +
          (selectedDrill === id) +
          '" data-drill="' +
          id +
          '">' +
          name +
          "</button>",
      )
      .join("") +
    "</div><p>In <b>Stuck joystick</b>, hold any direction for half a second. Random can also jam the stick during travel or steering. Hit E-stop, then Reset.</p><p>Check <b>Wheel cam</b> before moving. If the path is blocked, stop all motion and use <b>Call ramp</b>. Wait for the ground crew to clear the equipment. Check the path again before you resume.</p>";
  if (location.protocol === "file:")
    $(".boardLink").href = "https://cablebox.github.io/apronsim/gates/";
  $(".storyStart").onclick = () => episode(null);
  let draft = course;
  function choose(value) {
    draft = value;
    for (const b of document.querySelectorAll("[data-course]"))
      b.setAttribute("aria-pressed", String(b.dataset.course === draft));
    $("#courseInfo").textContent = {
      quick: "Practice docking and initial withdrawal with a short pre-check.",
      full: "Request clearance, verify the route, protect the doorway, supervise service and return the bridge to park.",
      fault:
        "Full procedure with a seal defect and a tracking failure. Withhold service and report unsafe conditions.",
    }[value];
  }
  choose(course);
  for (const b of document.querySelectorAll("[data-course]"))
    b.onclick = () => choose(b.dataset.course);
  $("article")
    .querySelectorAll("[data-drill]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          changeShift(null);
          course = draft;
          selectedDrill = b.dataset.drill;
          dialog.close();
          reset();
        }),
    );
  dialog.showModal();
};
function reset() {
  if (race) {
    $("#drills").click();
    return;
  }
  const id = +selects[0].value;
  s = start(id, +selects[1].value, s.a === id ? s.preset : undefined);
  clearInputs();
  setupRun();
  radioUntil = 0;
  panel.reset();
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
$("#meters").innerHTML = ["Bumper gap", "Lateral", "Height", "Angle error"]
  .map(
    (label, i) => "<div>" + label + "<em><u></u></em><output></output></div>",
  )
  .join("");
let views = [...document.querySelectorAll("nav button")];
$("#radio").onclick = () => {
  if (s.story?.fault) return dock();
  if (requestRamp(s)) {
    clearInputs();
    radioUntil = 0;
  } else {
    radioMessage = stopped(s)
      ? "Ramp reports path clear"
      : "Stop all motion before calling ramp";
    radioUntil = performance.now() + 2400;
  }
};
function setView(i) {
  activeView = i;
  $("#monitor").hidden = i !== 2;
  views.forEach((b, j) => b.classList.toggle("selected", i === j));
  camera(i);
}
views.forEach((b, i) => (b.onclick = () => setView(i)));
setView(0);
const panel = operatorPanel($("footer"));
const controller = new Controller();
function readInputs() {
  const input = panel.read(keys);
  for (const [key, value] of Object.entries(controller.input))
    input[key] ||= value;
  return input;
}
function clearInputs() {
  controller.release();
  keys = {};
  panel.release();
}
document
  .querySelectorAll("[data-i]")
  .forEach((e) => (e.innerHTML = icon(e.dataset.i) + e.innerHTML));
$("#sound").innerHTML = icon("VolumeX");
refresh();
function stop() {
  if (s.failed || (s.done && s.phase === "parked")) return;
  if (s.story?.fault || s.story?.diverted) return;
  if (s.stop && s.jam?.direction) return;
  if (race && !s.done) capture(race, s.stop ? "resume" : "stop");
  if (s.stop) s.stop = false;
  else emergencyStop(s);
  clearInputs();
  $("#stop").lastChild.textContent = s.stop ? "Resume" : "E-stop";
}
// Latch on press, including a second thumb. A release must never resume.
const stopButton = $("#stop");
let pressedStop = false;
stopButton.onpointerdown = (e) => {
  if (e.button !== 0) return;
  pressedStop = !s.stop;
  if (pressedStop) stop();
};
stopButton.onclick = (e) => {
  if (e.detail && pressedStop) return;
  stop();
};
function dock() {
  if (!dialog.open && gateAction(s)) {
    clearInputs();
    handleGate(dialog, s);
    return;
  }
  const story = storyStatus(s);
  if (story && !dialog.open) {
    if (story[3]) return;
    if (!s.story.page)
      s.story.page =
        s.phase === "service"
          ? "boarding"
          : s.story.friendly
            ? "friends"
            : "invite";
    episode(s.story);
    return;
  }
  if (dialog.open || s.stop || s.failed) return;
  if (canReply(s) && !commands(readInputs())) {
    episode(s.story, true);
    return;
  }
  if (windHeld(s)) {
    acknowledgeWind(s, readInputs());
    return;
  }
  if (
    s.hazard?.phase === "removing" ||
    (["drive", "withdraw"].includes(s.phase) && commands(readInputs()))
  )
    return;
  if (
    trainingAction(s, {
      dialog,
      setView,
      clearInputs,
      onAction: race ? (action) => capture(race, action) : undefined,
      onResult: race ? (box) => rankedResult(race, box) : undefined,
    })
  )
    return;
  if (race && ["drive", "level"].includes(s.phase)) capture(race, "advance");
  if (s.phase === "clearance" || s.phase === "service") {
    const initial = s.phase === "clearance";
    $("article").innerHTML =
      "<small>Gate B12 · " +
      aircraft[s.a][0] +
      "</small><h2>" +
      (initial ? "Before moving" : "Before withdrawing") +
      "</h2><p>" +
      (initial
        ? "The aircraft is chocked, engines shut down and beacons off. The aircrew has given the all-clear. Check Wheel cam for equipment below the cab. If blocked, stop and call ramp before driving. Stop with a 2–3 inch bumper gap. Any touch fails."
        : "Passenger transfer has ended. Confirm the safety shoe is stowed, aircraft door is closed, roller shutter is clear and the withdrawal path is clear.") +
      '</p><button id="confirm">' +
      (initial ? "Confirm all-clear" : "Confirm and retract") +
      "</button>";
    clearInputs();
    dialog.showModal();
    let confirm = $("#confirm");
    confirm.onclick = () => {
      dialog.close();
      advance(s);
    };
    if (initial && activeView !== 2) {
      let inspect = document.createElement("button");
      inspect.textContent = "Inspect wheel camera";
      inspect.onclick = () => {
        dialog.close();
        setView(2);
      };
      $("article").append(inspect);
    }
    confirm.focus();
  } else advance(s);
}
$("#dock").onclick = dock;
$(".keyBank").insertAdjacentHTML(
  "beforebegin",
  `
  <div class="selector">
    <button id="modeKey" title="Operate / auto-level selector">OPERATE<i></i></button>
    <button id="hood" title="Deploy canopy">CANOPY ↓</button>
  </div>`,
);
const modeKey = $("#modeKey"),
  hood = $("#hood");
modeKey.onclick = hood.onclick = () => $("#dock").click();
function guide() {
  $("article").innerHTML =
    `<small>APRON OPERATIONS &nbsp; / &nbsp; B12</small><h2>Operator guide</h2>
 <p>Bring the bumper to the forward left passenger door (L1). The four gauges show errors from the target. Green means within tolerance.</p>
 <p><b>Gamepad</b> · Press a button, then release all controls. Left stick drives and steers. Right stick looks around, click to recenter. RT raises and LT lowers. LB / RB rotate the cab. A / ✕ performs the next action or resumes when centered. B / ○ latches E-stop. X / □ toggles creep. Y / △ cycles cameras. Back calls ramp in Wheel cam. Start opens the guide or closes a dialog. Use D-pad up/down and A to select buttons. Scroll with the right stick.</p>
 <p><b>1 &nbsp; Line up.</b> Select Pre-check and confirm the all-clear. Hold the labelled controls or drag the joystick. Up drives forward, down reverses and sideways input turns the wheels. A/D steer and W/S drive on a keyboard. Steering stays where you leave it. Positive lateral error means the cab is too far right. Start near +15° to +18° (+1° to +4° on Nose Loader). Adjust as the tunnel swings. Use 1 / 2 / 3 for the operator view, bumper and live wheel feed. Check the wheel path before starting. Stop and use Call ramp in Wheel cam if equipment blocks the path. Drills selects a scenario. Drag to look around. Pinch or scroll to zoom. Select the same camera again to reset it.</p>
 <p><b>2 &nbsp; Level and square.</b> R raises, F lowers. Aim for a floor 3.94 in below the sill (height error ±2.17 in). Use Q / E to rotate left / right. Aim for zero angle error relative to the local fuselage taper. Keep the error under 3° and lateral error under 6.30 in. Set height and angle before crossing the 3.28 ft guard. These tolerances are simulator settings.</p>
 <p><b>3 &nbsp; Approach slowly.</b> Tap Creep to toggle precision speed or hold Shift. Reversing takes up slack before the drive catches. Expect a stronger lurch on Legacy Hydraulic. Release early to coast. Stop with the nearest bumper edge 2–3 inches from the hull. Any bumper touch ends the run. The gap gauge switches to inches for the final approach. Space toggles the emergency stop.</p>
 <p><b>4 &nbsp; Secure.</b> Use the yellow action button or Enter for each stage. Engage auto-level, deploy the canopy and inspect the seal. After service, retract and reverse 6.6–9.8 ft to stand clear.</p>
 <h3>Full procedure and faults</h3><p>Open Drills, choose a procedure, then pick a stand. Request approval, check Wheel cam and confirm the path there. Allow the bridge to coast to a full stop in the 2–3 inch band. Use Inspect L1 for crew and safety shoe decisions. In a fault exercise, report the seal defect and respond to loss of tracking. After withdrawal wait for pushback, command HOME and sign off to see the decision log. Pushback, maintenance and HOME travel are scripted. Local procedures vary.</p>
 <h3>Ramp conditions</h3><p>Use the cloud icon to choose day, dusk or night and clear, rainy or foggy conditions. The work light comes on automatically in low light. The optional wind drill uses simulated ramp instructions. It does not apply a real equipment wind limit.</p><h3>Bridge profiles</h3><p>The corrugated Jetway A2 and glass AT2 use published travel, lift and rotation rates. The AT2 has a faster travel drive and less left cab rotation. Legacy Hydraulic coasts heavily and hesitates after reversing. Nose Loader limits steering to ±9° and lateral travel to 2.46 ft. Changing equipment starts a new run.</p>
 <p>References include <a href="https://oshkoshaerotech.com/products-and-services/gate-equipment/jetway-passenger-boarding-bridges" target="_blank">Oshkosh AeroTech</a> and <a href="https://www.melbourneairport.com.au/corporate/aerobridge-licence-abda" target="_blank">Melbourne Airport</a>. Handling delays are estimates. This is not an operator qualification tool.</p>
 <small>${backend} · Illustrative simulation only</small>`;
  clearInputs();
  dialog.showModal();
}
$("#help").onclick = guide;
$("#specs").onclick = () => {
  if (race) return;
  clearInputs();
  showPlanning(dialog, s, (preset) => {
    s = start(s.a, s.m, preset);
    setupRun();
    radioUntil = 0;
    panel.reset();
    setView(0);
  });
};
$("#close").onclick = () => dialog.close();
$("#full").hidden = !document.fullscreenEnabled;
$("#graphics").onclick = () => {
  clearInputs();
  showGraphics(dialog, backend, refreshGraphics);
};
$("#more").onclick = () => {
  clearInputs();
  const items = [
    ["drills", "Shuffle", race ? "Ranked run" : "Drills and leaderboard"],
    ["graphics", "Settings", "Graphics settings"],
    ["specs", "Ruler", "Aircraft data and sill height"],
    ["help", "CircleHelp", "Operator guide"],
  ];
  if (document.fullscreenEnabled)
    items.push([
      "full",
      "Maximize",
      document.fullscreenElement ? "Exit fullscreen" : "Fullscreen",
    ]);
  $("article").innerHTML =
    '<div class="phoneMenu"><small>Gate B12</small><h2>Operator tools</h2>' +
    items
      .map(
        ([id, symbol, label]) =>
          '<button data-tool="' +
          id +
          '">' +
          icon(symbol) +
          label +
          "</button>",
      )
      .join("") +
    "<p>Drag the view to look around. Pinch to zoom. Tap the current view to recenter it. Hold two motion controls together to operate two axes.</p></div>";
  refresh();
  for (const b of dialog.querySelectorAll("[data-tool]"))
    b.onclick = () => {
      dialog.close();
      $("#" + b.dataset.tool).click();
    };
  dialog.showModal();
};
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
$("#sound").onclick = () => {
  muted = !muted;
  if (!audio) {
    audio = new AudioContext();
    gain = audio.createGain();
    gain.connect(audio.destination);
    gain.gain.value = 0;
    sound = createSound(audio, gain);
  }
  audio.resume();
  $("#sound").setAttribute("aria-pressed", String(!muted));
  $("#sound").title = muted ? "Enable simulator audio" : "Mute simulator audio";
  syncSound();
  $("#sound").innerHTML = icon(muted ? "VolumeX" : "Volume2");
  refresh();
};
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
window.onblur = clearInputs;
watchFold(clearInputs);
matchMedia("(orientation: landscape)").addEventListener("change", clearInputs);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearInputs();
});
document.addEventListener("click", (e) => e.target.closest("button")?.blur());
let out = document.querySelectorAll("output");
function commands(input) {
  return ["w", "a", "s", "d", "q", "e", "r", "f"].some((key) => input[key]);
}
function update(input) {
  let b = metrics(s);
  [b.edge, b.offset, b.level, b.angle].forEach((v, i) => {
    let ok = i === 0 ? b.inBand : Math.abs(v) < [0, 0.16, 0.055, 3][i],
      o = out[i];
    o.textContent = gaugeText(v, i);
    o.parentNode.style.setProperty(
      "--accent",
      ok ? "#53e3ac" : !i && v < minGap ? "#ff716f" : "#ffc541",
    );
    o.previousElementSibling.firstChild.style.left =
      50 +
      Math.max(
        -49,
        Math.min(
          49,
          (i
            ? v / [0, 2, 0.75, 20][i]
            : (v - (minGap + maxGap) / 2) / (3 * inch)) * 49,
        ),
      ) +
      "%";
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
    ? race
      ? "Unranked"
      : "Contact"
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
                : s.phase === "clearance"
                  ? "Pre-check"
                  : "Ready";
  $("#state").classList.toggle("red", !!(s.stop || s.failed));
  $("time").textContent = [s.time / 60, s.time % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0"))
    .join(":");
  $("#dock").disabled = !!(
    s.stop ||
    s.failed ||
    ["parked", "deploy", "retract"].includes(s.phase) ||
    (s.phase === "drive" && (!b.ready || commands(input))) ||
    (s.phase === "withdraw" &&
      (b.edge < 2 ||
        b.edge > 3 ||
        Math.abs(s.v) >= 0.005 ||
        s.lift ||
        s.turn ||
        s.spin ||
        commands(input)))
  );
  $("#stop").lastChild.textContent = s.stop ? "Resume" : "E-stop";
  $("#stop").disabled = !!(s.failed || (s.done && s.phase === "parked"));
  $("#notice").textContent = s.failed
    ? s.failed + (race ? " · Open Ranked to retry" : " · Reset to retry")
    : s.stop
      ? "Emergency stop · Press Resume"
      : {
          clearance: commands(input) ? "Confirm pre-check before moving" : "",
          drive:
            s.wait > 0
              ? "Wait to drive"
              : b.ready
                ? "Gap set · Engage auto-level"
                : s.limit ||
                  (b.edge < minGap && !b.inBand
                    ? "Too close · Back off to 2–3 in"
                    : b.inBand && b.aligned
                      ? "Release controls · Let bridge stop"
                      : b.edge < 1.2 && !b.aligned
                        ? "Check height, angle and lateral offset"
                        : b.edge < 1
                          ? "Creep · Stop 2–3 in short"
                          : ""),
          level: "Auto-level engaged · Deploy canopy",
          deploy: "Deploying canopy…",
          secure: "Inspect the canopy seal around L1",
          service:
            "Docked at L1 · Auto-level active · " + $("time").textContent,
          retract: "Auto-level off · Retracting canopy…",
          withdraw: "Reverse 6.6–9.8 ft and stop",
          parked: "Bridge clear · Cycle complete",
        }[s.phase];
  if (!s.stop && !s.failed) {
    const status = trainingStatus(s);
    if (status) {
      $("#notice").textContent = status.notice;
      $("#dock").lastChild.textContent = status.action;
      $("#dock").disabled = status.disabled;
      $("#state").textContent = status.state;
    }
    if (s.phase === "drive" && b.ready && commands(input)) {
      $("#notice").textContent = "Return controls to neutral";
      $("#dock").disabled = true;
    }
  }
  const incident = s.hazard;
  const clearing = incident?.phase === "removing";
  if (incident?.phase === "clear" && incident.mustRelease && commands(input))
    $("#notice").textContent = "Release all motion controls before resuming";
  $("#radio").disabled = !!(clearing || s.failed || s.locked);
  if (clearing) $("#dock").disabled = true;
  if (!s.failed && !s.stop) {
    const monitored = activeView === 2;
    if (clearing)
      $("#notice").textContent = "Ramp crew clearing path · Hold position";
    else if (monitored && performance.now() < radioUntil)
      $("#notice").textContent = radioMessage;
    else if (incident?.late && ["arriving", "parked"].includes(incident.phase))
      $("#notice").textContent = "Ramp alert · Stop and check Wheel cam";
    else if (monitored && incident?.phase === "parked")
      $("#notice").textContent = stopped(s)
        ? "Obstruction · Call ramp"
        : "Obstruction · Stop now";
    else if (
      monitored &&
      incident?.phase === "clear" &&
      !s.training &&
      !incident.mustRelease &&
      !s.stop
    )
      $("#notice").textContent = "Ramp clear · Verify before moving";
  }
  if (!s.failed && !s.stop && s.wind) {
    if (windHeld(s)) {
      const ack = s.wind.phase === "ack";
      $("#notice").textContent = ack
        ? commands(input)
          ? "Release controls to acknowledge"
          : "Ramp clear · Acknowledge wind hold"
        : "Wind hold · Wait for clearance · " +
          Math.ceil(s.wind.remaining) +
          " s";
      $("#state").textContent = "Wind hold";
      $("#dock").lastChild.textContent = ack ? "Acknowledge" : "Wind hold";
      $("#dock").disabled = !ack || commands(input);
    } else if (s.wind.phase === "advisory" && !$("#notice").textContent)
      $("#notice").textContent =
        "Wind advisory · Stand by for ramp instructions";
  }
  if (s.jam?.direction && !s.failed) {
    $("#dock").disabled = true;
    $("#notice").textContent = s.stop
      ? "Joystick stopped · Reset required"
      : "Joystick stuck · Hit E-stop";
    if (s.stop) {
      stopButton.disabled = true;
      stopButton.textContent = "Stopped";
    } else
      input = {
        ...input,
        a: Math.max(-s.jam.direction.steer, 0),
        d: Math.max(s.jam.direction.steer, 0),
        w: Math.max(s.jam.direction.travel, 0),
        s: Math.max(-s.jam.direction.travel, 0),
      };
  }
  $("#live").textContent = speedText(Math.abs(s.v));
  $("#wheel").textContent = (s.steer > 0 ? "+" : "") + s.steer.toFixed(1) + "°";
  const auto = ["level", "deploy", "secure", "service"].includes(s.phase);
  const off = ["clearance", "parked"].includes(s.phase);
  modeKey.style.setProperty("--turn", off ? "-46deg" : auto ? "46deg" : "0deg");
  modeKey.disabled =
    $("#dock").disabled ||
    windHeld(s) ||
    !["clearance", "drive", "service"].includes(s.phase);
  modeKey.setAttribute(
    "aria-label",
    "Mode selector · " +
      (off ? "Off" : auto ? "Auto level" : "Operate") +
      " · " +
      action,
  );
  hood.disabled = $("#dock").disabled || s.phase !== "level";
  panel.display(
    input,
    s,
    controller.id
      ? controller.armed
        ? "Gamepad · B / ○ E-stop"
        : "Center sticks & release buttons"
      : "",
  );
  const procedure = trainingStatus(s);
  if (procedure && !clearing) {
    $("#instruction").textContent = procedure.action;
    $("#mode").textContent = procedure.state;
  }
  $("footer").classList.toggle("fuse", s.story?.fault === "fuse");
  const line = runnerLine(s);
  const chatter = line && !$("#notice").textContent;
  $("#notice").classList.toggle("runner", !!chatter);
  if (chatter) {
    $("#notice").textContent = "Jules  ·  " + line;
    if (stopped(s) && !commands(input)) {
      $("#dock").disabled = false;
      $("#dock").lastChild.textContent = "Reply";
    }
  }
  if (s.story) {
    const status = storyStatus(s);
    if (status) {
      $("#state").textContent = status[0];
      $("#dock").lastChild.textContent = status[1];
      $("#notice").textContent = status[2];
      $("#dock").disabled = !!status[3];
      $("#instruction").textContent = status[2];
    }
    if (s.story.fault) {
      $("#stop").lastChild.textContent = "Locked";
      $("#stop").disabled = true;
      $("#radio").disabled = !!status?.[3];
      if (s.story.page === "dispatch")
        $("#instruction").textContent = incidents[s.story.fault][1];
    } else if (s.story.released && s.stop)
      $("#notice").textContent = "Crew cleared B12 · Resume when ready";
  }
  const gate = gateAction(s);
  if (gate) {
    $("#dock").disabled = false;
    $("#dock").lastChild.textContent = gate;
    $("#notice").textContent =
      gate === "Gate call"
        ? "Boarding paused · Answer the gate call"
        : "Bridge parked · Clock out with your crew";
  }
  if (s.campaign != null && !s.failed && !s.stop && s.phase === "clearance")
    $("#state").textContent = "Shift " + (s.campaign + 1);
  $("#rampStart").hidden = !!(
    race ||
    s.story ||
    s.campaign != null ||
    course !== "quick" ||
    !["clearance", "parked"].includes(s.phase) ||
    (s.phase !== "parked" && $("#notice").textContent)
  );
  if (sound) sound.update(s, input);
}
function syncSound() {
  if (!gain) return;
  const audible = !muted && !document.hidden && !dialog.open;
  gain.gain.cancelScheduledValues(audio.currentTime);
  gain.gain.setTargetAtTime(audible ? 1 : 0, audio.currentTime, 0.035);
}
new MutationObserver(syncSound).observe(dialog, {
  attributes: true,
  attributeFilter: ["open"],
});
document.addEventListener("visibilitychange", syncSound);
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
function pollController(dt) {
  const previousPad = controller.input;
  let pads;
  try {
    pads = navigator.getGamepads?.();
  } catch {
    // Embedded and privacy-restricted browsers may deny access.
  }
  const {
    lost,
    stop: brake,
    pressed,
    neutral,
    lookX,
    lookY,
  } = controller.poll(pads);
  if (lost && (commands(previousPad) || s.jam?.direction || !stopped(s))) {
    if (!s.stop) stop();
    return;
  }
  if (document.hidden || !document.hasFocus()) {
    controller.release();
    return;
  }
  if (brake) {
    if (dialog.open) dialog.close();
    if (!s.stop) stop();
    return;
  }
  if (!pressed) return;
  if (dialog.open) {
    const items = [
      ...dialog.querySelectorAll("button:enabled,select:enabled,input:enabled"),
    ].filter((el) => el.getClientRects().length);
    const current = document.activeElement;
    const direction = pressed[12] ? -1 : pressed[13] ? 1 : 0;
    if (pressed[9]) dialog.close();
    else if (direction && items.length)
      items[
        (items.indexOf(current) + direction + items.length) % items.length
      ].focus();
    else if (pressed[0] && items.includes(current)) current.click();
    else if (lookY) dialog.scrollTop += lookY * dt * 520;
    return;
  }
  if (lookX || lookY) look(lookX * dt * 1.65, lookY * dt * 1.25);
  if (pressed[9]) guide();
  else if (pressed[3]) setView((activeView + 1) % views.length);
  else if (pressed[11]) setView(activeView);
  else if (pressed[2]) $("#creep").click();
  else if (pressed[8] && activeView === 2) $("#radio").click();
  else if (pressed[0] && neutral && !commands(readInputs())) {
    if (s.stop && !storyStatus(s)) stop();
    else dock();
  }
}
dialog.addEventListener("close", () => {
  clearInputs();
  if (["cone", "coffee", "boundary"].includes(s.story?.page))
    s.story.page = null;
});
function tick(t) {
  let dt = Math.min(0.25, (t - last) / 1000);
  last = t;
  pollController(dt);
  if (!dialog.open) {
    const input = readInputs();
    if (race) simulate(race, dt, input, activeView);
    else
      while (dt > 0) {
        const delta = Math.min(dt, 0.01);
        step(
          s,
          s.training ? trainingStep(s, input, delta, activeView) : input,
          delta,
        );
        if (shiftTick(s, delta)) {
          clearInputs();
          if (s.story.fault !== "fuse") setView(2);
        }
        dt -= 0.01;
      }
    if (t >= nextUpdate) {
      update(input);
      nextUpdate = t + 45;
    }
    draw(s);
  }
  requestAnimationFrame(tick);
}
try {
  $("#loadStage").textContent = "Starting graphics…";
  await new Promise((resolve) => requestAnimationFrame(resolve));
  backend = await init($("main"));
  $("#loadStage").textContent = "Preparing the first view…";
  await new Promise((resolve) => requestAnimationFrame(resolve));
  tick(performance.now());
  $("#loading").remove();
  if (!race && location.hash === "#ramp") ramp(dialog);
  if (!race && ["#standby", "#passengers"].includes(location.hash))
    episode(null, false, location.hash === "#passengers");
} catch (e) {
  console.error(e);
  $("#loadStage").textContent =
    "Couldn’t start 3D graphics. This simulator needs WebGPU or WebGL 2.";
}
