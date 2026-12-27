import { calls, resolveCall, clockOutShift } from "./boarding.js";
import { scene, choose, fresh, key, restore, names, titles } from "./ramp.js";
import "./ramp.css";
let drive,
  current,
  saved = true;
function save(s) {
  current = s;
  try {
    localStorage.setItem(key, JSON.stringify(s));
    saved = true;
  } catch {
    saved = false;
  }
}
export function ramp(dialog) {
  if (!current)
    try {
      current = restore(localStorage.getItem(key));
    } catch {
      current = fresh();
      saved = false;
    }
  const root = dialog.querySelector("article");
  function draw(view = "") {
    const s = current,
      card = scene(s);
    root.innerHTML =
      '<div class="novel ramp"><div class="cast portrait"><div class="station"></div></div><div class="speech"><small></small><h2></h2><div class="crew"></div><p></p><div class="answers"></div><div class="rampTools"></div></div></div>';
    const el = (q) => root.querySelector(q);
    const button = (parent, text, fn) => {
      let b = document.createElement("button");
      b.textContent = text;
      b.onclick = fn;
      el(parent).append(b);
      return b;
    };
    const art = el(".cast");
    const focus = (name) => {
      art.className = "cast portrait " + name;
    };
    focus(card.portrait || names[s.day % 3]);
    el(".station").textContent =
      s.station +
      "   /   " +
      (s.day === 7 ? "EPILOGUE" : "SHIFT 0" + (s.day + 1) + " OF 07");
    el("small").textContent =
      "♥ Love on Standby  /  " +
      (s.page === "roster" ? "Ramp stories" : titles[s.day]);
    el("h2").textContent = card.title;
    for (const name of names) {
      const c = s.people[name];
      const span = document.createElement("span");
      span.textContent = name + " " + c.bond + "♥ · " + c.status;
      if (card.portrait === name) span.className = "active";
      el(".crew").append(span);
    }
    el("p").textContent = card.line;
    const add = (label, fn) => button(".answers", label, fn);
    if (view === "reset") {
      el("h2").textContent = "Start over?";
      el("p").textContent =
        "This clears all seven shifts and relationship history on this browser.";
      add("Keep my save", () => draw());
      add("Erase and start a new season", () => {
        drive(null);
        save(fresh());
        draw();
      });
    } else if (view === "log" || s.page === "credits") {
      el("h2").textContent = "Shift log";
      el("p").textContent =
        (s.bid || "Your first bid is still open.") +
        "\n" +
        s.log
          .map(
            (r, i) =>
              i +
              1 +
              ". " +
              r.name +
              "   /   " +
              r.memory +
              " · " +
              (r.former ? r.former + " · " : "") +
              r.event +
              (r.gate ? " · " + calls[i].title + " · " + r.gate : "") +
              (r.parked ? " · Parked" : ""),
          )
          .join("\n");
      el("p").style.whiteSpace = "pre-line";
      add("Back", () => {
        if (s.page === "credits") save(choose(s, 0));
        draw();
      });
    } else {
      card.choices.forEach(({ label, drive: takeControls }, i) => {
        const b = add(label, () => {
          if (takeControls) {
            drive(s.day);
            dialog.close();
            return;
          }
          save(choose(s, i));
          draw();
        });
        if (!card.portrait) {
          const name = names[i];
          b.className = "rosterChoice " + name;
          b.addEventListener("pointerenter", () => focus(name));
          b.onfocus = () => focus(name);
        }
      });
    }
    if (!view && s.page !== "credits")
      button(".rampTools", "Shift log", () => draw("log"));
    if (view !== "reset")
      button(".rampTools", "Start over", () => draw("reset"));
    const status = document.createElement("span");
    status.textContent = saved
      ? "Autosave · this browser"
      : "Session only · storage unavailable";
    el(".rampTools").append(status);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    el(".answers button").focus({ preventScroll: true });
  }
  draw();
}
export function connectBridge(fn) {
  drive = fn;
}
export function gateAction(run) {
  if (
    run.campaign == null ||
    run.campaign !== current?.day ||
    current.page !== "bridge" ||
    run.failed ||
    run.stop
  )
    return;
  if (run.phase === "service" && !run.gateClear) return "Gate call";
  if (run.phase === "parked" && run.done && run.gateClear) return "Clock out";
}
export function handleGate(dialog, run) {
  const action = gateAction(run);
  if (!action) return false;
  if (action === "Clock out") {
    save(clockOutShift(current, run));
    drive(null);
    ramp(dialog);
    return true;
  }
  const root = dialog.querySelector("article");
  const d = current.day,
    c = calls[d],
    result = current.log.at(-1).gate;
  root.innerHTML =
    '<div class="novel ramp"><div class="cast portrait"></div><div class="speech"><small></small><h2></h2><p></p><div class="answers"></div></div></div>';
  const art = root.querySelector(".cast");
  art.classList.add(
    c.face != null ? "boarding" : c.guest != null ? "guestArt" : "manifest",
  );
  art.style.backgroundPositionX = (c.face ?? c.guest ?? 1) * 50 + "%";
  root.querySelector("small").textContent = "B12 · Gate call / " + c.title;
  root.querySelector("h2").textContent = result || c.name;
  root.querySelector("p").textContent = result
    ? (result === "Lead intervened"
        ? "The lead overrides your call. −1 ♥\n"
        : "Your crew has your back. +1 ♥\n") +
      c.outcome +
      (c.face != null
        ? "\n\n14 CFR § 121.575(c) bars this airline from boarding anyone who appears intoxicated."
        : d === 2
          ? "\n\nFictional airline policy · Only authorized staff handle disclosure requests."
          : "")
    : c.line;
  function add(text, fn) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = fn;
    root.querySelector(".answers").append(b);
  }
  if (result)
    add("Gate clear · Return to undock", () => {
      run.gateClear = true;
      dialog.close();
    });
  else
    (d % 2 ? [c.bad, c.safe] : [c.safe, c.bad]).forEach((text, i) =>
      add(text, () => {
        save(resolveCall(current, i));
        handleGate(dialog, run);
      }),
    );
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  root.querySelector("button").focus({ preventScroll: true });
  return true;
}
