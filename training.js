import { inches } from "./units.js";
import { advance } from "./physics.js";
import { windHeld } from "./wind.js";

// The exercise compresses radio calls, maintenance handback and HOME travel.
// These decisions are training gates, not a model of an OEM interlock circuit.
const axes = ["x", "z", "h", "yaw", "steer"];
const pose = (s) => Object.fromEntries(axes.map((k) => [k, s[k]]));
const pathBlocked = (s) =>
  ["parked", "arriving", "removing"].includes(s.hazard?.phase);
const pathStage = (stage) => stage === "approach" || stage === "reverse";

export function startTraining(s, faultEnabled = false) {
  s.training = {
    stage: "brief",
    feedback: "",
    faultEnabled,
    fault: false,
    doorOpen: false,
    shoe: 0,
    pushback: 0,
    home: 0,
    target: pose(s),
    elapsed: 0,
    log: [],
    errors: 0,
    remaining: 0,
    camera: false,
    release: false,
  };
}
function record(t, message, error = false) {
  t.log.push({ time: Math.floor(t.elapsed), message, error });
  if (error) t.errors++;
}
function next(t, stage, seconds = 0) {
  t.stage = stage;
  t.remaining = seconds;
  t.camera = false;
  t.feedback = "";
}
function reject(t, why) {
  record(t, why, true);
  t.feedback = why;
}
export function trainingStep(s, input, dt, view) {
  const t = s.training;
  if (!t || s.failed || s.stop || windHeld(s) || s.done) return input;
  t.elapsed += dt;
  const moving = [..."wsadrfqe"].some((k) => input[k]);
  if (!moving) t.release = false;
  if (pathStage(t.stage)) {
    const visible = view === 2 && !pathBlocked(s);
    if (visible && !t.camera) t.feedback = "";
    t.camera = visible;
  }
  if (
    moving &&
    !t.release &&
    (s.phase === "clearance" ||
      (s.phase === "withdraw" && t.stage !== "travel"))
  ) {
    reject(
      t,
      "Motion requested before clearance. Check the route and wait for approval.",
    );
    t.release = true;
  }
  t.remaining = Math.max(0, t.remaining - dt);
  if (t.stage === "pushback") t.pushback = 1 - t.remaining / 8;
  if (t.stage === "home") {
    t.home = 1 - t.remaining / 12;
    const u = t.home * t.home * (3 - 2 * t.home);
    for (const key of axes)
      s[key] = t.from[key] + (t.target[key] - t.from[key]) * u;
  }
  if (t.remaining < 1e-8) {
    switch (t.stage) {
      case "pending":
        record(t, "Receiving agent approved");
        next(t, "approach");
        break;
      case "repair":
        next(t, "seal");
        break;
      case "monitor":
        t.fault = t.faultEnabled;
        next(t, t.fault ? "alarm" : "stow");
        break;
      case "maintenance":
        // External maintenance restores tracking in this exercise.
        s.h = t.floor + s.heave;
        s.followed = s.heave;
        t.fault = false;
        next(t, "stow");
        break;
      case "pushback":
        t.pushback = 1;
        record(t, "Pushback complete");
        next(t, "departed");
        break;
      case "home":
        Object.assign(s, t.target);
        t.home = 1;
        record(t, "HOME confirmed");
        next(t, "shutdown");
        break;
    }
  }
  if (t.release || (s.phase === "withdraw" && t.stage !== "travel")) return {};
  return input;
}

// Each card describes choices for a single observation or crew handoff.
// Invalid choices leave the aircraft and bridge untouched.
function card(s) {
  const t = s.training;
  const issue = (label, why) => [label, () => reject(t, why)];
  const go = (label, stage, delay) => [label, () => next(t, stage, delay)];
  const wait = ["Wait on stand", () => "close"];
  const cam = ["Inspect wheel camera", () => "camera"];
  const enter = (label, stage, seconds = 0) => [
    label,
    () => {
      const phase = s.phase;
      advance(s);
      if (s.phase === phase) return "close";
      s.done = false;
      next(t, stage, seconds);
      if (stage === "monitor") t.floor = s.h - s.heave;
      t.release = true;
      return "close";
    },
  ];
  switch (t.stage) {
    case "brief":
      return [
        "Arrival briefing",
        "Chocks in, engines off, beacons off. Aircrew has given the all-clear. The receiving agent has not yet signalled. The apron, tunnel and cab inspection is complete.",
        [
          "Request receiving approval",
          () => {
            next(t, "pending", 5);
            return "close";
          },
        ],
        issue(
          "Accept aircrew clearance alone",
          "The receiving agent must also approve movement.",
        ),
      ];
    case "pending":
      return [
        "Awaiting approval",
        "The receiving agent is still checking the stand. Close this briefing to let the simulation run.",
        wait,
        issue(
          "Start approach",
          "The aircrew signal does not replace receiving approval.",
        ),
      ];
    case "approach":
    case "reverse": {
      const initial = t.stage === "approach";
      return [
        initial ? "Receiving agent approved" : "Withdrawal route",
        (initial
          ? "Leave 2–3 inches between bumper and aircraft. Any touch fails. "
          : "") +
          "Check the apron visually and inspect Wheel cam. If equipment obstructs the route, use Call ramp and inspect again after removal.",
        cam,
        pathBlocked(s)
          ? issue(
              "Confirm route clear",
              "Equipment is still in the movement area. Hold position and call ramp.",
            )
          : !t.camera
            ? issue(
                "Confirm route clear",
                "Select Wheel cam and inspect the route before confirming.",
              )
            : initial
              ? enter("Confirm route clear", "travel")
              : [
                  "Confirm route clear",
                  () => {
                    next(t, "travel");
                    t.release = true;
                    return "close";
                  },
                ],
      ];
    }
    case "travel":
      return [
        "Canopy inspection",
        "The canopy is fully extended. Inspection shows " +
          (t.faultEnabled
            ? "daylight through a folded corner above L1."
            : "a continuous canopy seal around L1 and clearance for the door swing."),
        t.faultEnabled
          ? issue(
              "Accept seal",
              "An open gap leaves the threshold exposed. Hold service and report the defect.",
            )
          : go("Accept seal", "shutter"),
        t.faultEnabled
          ? [
              "Hold service and report gap",
              () => {
                next(t, "repair", 4);
                return "close";
              },
            ]
          : ["Reinspect", () => "close"],
      ];
    case "seal":
      return [
        "Reinspect canopy",
        "Maintenance has released the bridge. The fold is gone, the seal is continuous and the door swing is clear.",
        go("Accept repaired seal", "shutter"),
      ];
    case "shutter":
      return [
        "Bridge entrance",
        "The aircraft door is closed. In this exercise the bridge has a roller shutter and a safety strap.",
        go("Raise shutter and release strap", "crew"),
        issue("Request door opening now", "Clear the shutter and strap first."),
      ];
    case "crew":
      return [
        "Open L1",
        "The opening is clear. Airline policy assigns the aircraft door to the cabin crew.",
        issue(
          "Open L1 yourself",
          "Only the authorised cabin crew may operate L1 in this exercise.",
        ),
        [
          "Request crew opening",
          () => {
            t.doorOpen = true;
            next(t, "shoe");
            return "close";
          },
        ],
      ];
    case "shoe":
      return [
        "Place safety shoe",
        "Crew confirms L1 is fully open. Choose how far to position the shoe underneath the door.",
        ...[40, 100, 200].map((mm) => [
          inches(mm / 1000) + " in",
          () => {
            if (mm < 75 || mm > 150)
              return reject(
                t,
                "Use 2.95–5.91 in underneath the open door for this exercise. This measures insertion depth, not floor height.",
              );
            t.shoe = mm;
            next(t, "inspect");
            return "close";
          },
        ]),
      ];
    case "inspect":
      return [
        "Final inspection",
        "Crew confirms door secured open. The safety shoe extends " +
          inches(t.shoe / 1000) +
          " in under L1. Seal intact, threshold clear, auto-level tracking.",
        enter("Release for service", "monitor", 2),
        ["Hold for another inspection", () => "close"],
      ];
    case "alarm":
      return [
        "Service alarm",
        "The aircraft sill is moving. The cab floor has stopped following it. Tracking error " +
          inches(Math.abs(s.h - s.heave - t.floor)) +
          " in.",
        go("Halt transfer and alert crew", "report"),
        issue(
          "Continue transfer",
          "Hold passengers immediately when the floor stops tracking.",
        ),
      ];
    case "report":
      return [
        "Transfer suspended",
        "Crew has cleared the threshold. What do you report to operations and maintenance?",
        issue(
          "Reset the controller",
          "A reset cannot establish that the fault has been corrected.",
        ),
        [
          "Report loss of auto-level at B12",
          () => {
            next(t, "maintenance", 5);
            return "close";
          },
        ],
        issue(
          "Report a canopy gap",
          "The seal is intact. Compare the sill and floor movement.",
        ),
      ];
    case "stow":
      return [
        "Transfer complete",
        (t.faultEnabled
          ? "Maintenance has restored tracking and released the bridge in this exercise. "
          : "") + "The crew confirms passengers and equipment are clear.",
        issue(
          "Ask crew to close L1",
          "Remove the shoe from underneath the door before closure.",
        ),
        [
          "Stow safety shoe",
          () => {
            t.shoe = 0;
            next(t, "close");
            return "close";
          },
        ],
      ];
    case "close":
      return [
        "Aircraft door",
        "Shoe stowed. The crew is standing by at L1.",
        [
          "Request and verify crew closure",
          () => {
            t.doorOpen = false;
            next(t, "retract");
            return "close";
          },
        ],
        issue(
          "Retract canopy",
          "Keep the canopy deployed until crew confirms L1 closed.",
        ),
      ];
    case "retract":
      return [
        "Disconnect",
        "Crew confirms L1 closed. Canopy travel area is clear.",
        enter("Disengage auto-level and retract", "strap"),
      ];
    case "strap":
      return [
        "Secure bridge entrance",
        "Canopy stowed. The roller shutter and safety strap are open.",
        go("Lower shutter and secure strap", "reverse"),
        issue(
          "Reverse now",
          "Secure the entrance and recheck the route before withdrawal.",
        ),
      ];
    case "departed":
      return [
        "Pushback complete",
        "Ramp confirms the aircraft has departed and the return route is clear. Scripted HOME travel takes 12 seconds.",
        [
          "Command HOME",
          () => {
            t.from = pose(s);
            next(t, "home", 12);
            return "close";
          },
        ],
      ];
    case "pushback":
      return [
        "Aircraft departing",
        "The stand is still occupied. Wait for ramp confirmation.",
        wait,
        issue(
          "Command HOME",
          "Wait for pushback to finish before returning HOME.",
        ),
      ];
    case "shutdown":
      return [
        "HOME confirmed",
        "Bridge in parking position. Controls neutral and entrance secured.",
        go("Shut down and sign off", "walk"),
      ];
    case "walk":
      return [
        "Post-use inspection",
        "Inspect the cab, tunnel, rotunda and apron. All are secure. No new damage is visible.",
        [
          "Record inspection and finish",
          () => {
            s.done = true;
            next(t, "complete");
          },
        ],
      ];
    case "complete":
      return [
        "Exercise complete",
        Math.floor(t.elapsed) +
          " s elapsed · " +
          t.errors +
          " coached decision" +
          (t.errors === 1 ? "" : "s") +
          " · HOME confirmed and signed off.",
        ["Close review", () => "close"],
      ];
  }
}

export function trainingStatus(s) {
  const t = s.training;
  if (!t || s.failed || s.stop || windHeld(s)) return null;
  const status = (state, action, notice, disabled = false) => ({
    state,
    action,
    notice,
    disabled,
  });
  const countdown = Math.ceil(t.remaining) + " s";
  if (s.phase === "secure")
    return t.stage === "repair"
      ? status(
          "Hold",
          "Repair",
          "Seal reported · Maintenance attending · " + countdown,
          true,
        )
      : status(
          "Doorway",
          "Inspect L1",
          {
            shoe: "L1 open · Place the safety shoe",
            inspect: "Check the doorway before releasing service",
            seal: "Reinspect the repaired seal",
          }[t.stage] || "Check seal, door clearance and safety shoe",
        );
  if (s.phase === "service") {
    if (t.stage === "monitor")
      return status(
        "Service",
        "Monitoring",
        "Passenger transfer · Watch auto-level",
        true,
      );
    if (t.fault)
      return t.stage === "maintenance"
        ? status(
            "Hold",
            "Reported",
            "Scripted maintenance handback · " + countdown,
            true,
          )
        : status(
            "Alarm",
            "Respond",
            t.stage === "report"
              ? "Transfer on hold · Report the fault"
              : "Auto-level alarm · Floor tracking lost",
          );
    return status(
      "Docked",
      "Undock",
      "Transfer complete · Prepare for withdrawal",
    );
  }
  if (
    s.phase === "clearance" ||
    (s.phase === "withdraw" && t.stage !== "travel")
  ) {
    return status(
      "Pre-check",
      "Pre-check",
      t.feedback ||
        (t.stage === "brief"
          ? "Full exercise · Request receiving approval"
          : t.stage === "pending"
            ? "Receiving approval pending · " + countdown
            : t.stage === "strap"
              ? "Secure roller shutter and strap"
              : t.stage === "approach"
                ? "Approval received · Check wheel path"
                : "Check withdrawal path in Wheel cam"),
    );
  }
  if (s.phase === "parked") {
    if (t.stage === "pushback")
      return status("Clear", "Dispatch", "Hold for pushback · " + countdown);
    if (t.stage === "home")
      return status(
        "Parking",
        "Parking",
        "Scripted HOME travel · " + countdown,
        true,
      );
    if (t.stage === "departed")
      return status("Clear", "Park", "Pushback complete · Return HOME");
    if (s.done)
      return status(
        "Complete",
        "Review",
        "Exercise complete · " + t.errors + " coached",
      );
    return status("HOME", "Sign off", "Shut down and inspect the bridge");
  }
  return null;
}

export function chooseTraining(s, index) {
  const status = trainingStatus(s);
  if (!status || status.disabled) return;
  const t = s.training;
  const option = card(s)?.[index + 2];
  if (!option) return;
  t.feedback = "";
  const inReview = t.stage === "complete";
  const result = option[1]();
  if (!t.feedback && !inReview) record(t, option[0]);
  return result;
}
export function finishWithdrawal(s) {
  advance(s);
  if (s.phase !== "parked") return false;
  s.done = false;
  record(s.training, "Initial withdrawal complete");
  next(s.training, "pushback", 8);
  return true;
}
export function trainingAction(
  s,
  { dialog, setView, clearInputs, onAction, onResult },
) {
  if (!s.training) return false;
  if (s.phase === "withdraw" && s.training.stage === "travel") {
    onAction?.("withdraw");
    if (finishWithdrawal(s)) clearInputs();
    return true;
  }
  const status = trainingStatus(s);
  if (!status) return false;
  if (status.disabled) return true;
  clearInputs();
  function render() {
    const t = s.training;
    const [title, detail, ...choices] = card(s);
    const article = dialog.querySelector("article");
    article.innerHTML =
      '<div class="training"><small>B12 · FULL EXERCISE</small><h2>' +
      title +
      "</h2><p>" +
      detail +
      '</p><div role="status"></div></div>';
    const box = article.firstChild;
    if (t.team)
      box.querySelector("small").textContent =
        t.team + " · RANKED / " + (t.faultEnabled ? "FAULT" : "FULL");
    box.lastChild.textContent = t.feedback;
    if (s.done) {
      const list = document.createElement("ol");
      for (const event of t.log) {
        const li = document.createElement("li");
        li.textContent = event.time + "s · " + event.message;
        if (event.error) li.className = "coached";
        list.append(li);
      }
      box.append(list);
      onResult?.(box);
    }
    choices.forEach(([label], i) => {
      const button = document.createElement("button");
      button.textContent = label;
      button.onclick = () => {
        if (!s.done) onAction?.(i);
        const result = chooseTraining(s, i);
        if (result) {
          dialog.close();
          if (result === "camera") setView(2);
        } else render();
      };
      box.append(button);
    });
    box.querySelector("button").focus();
  }
  render();
  dialog.showModal();
  return true;
}
