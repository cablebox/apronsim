import { scene, choose, fresh, key, restore, names, titles } from "./ramp.js";
import "./ramp.css";
let current,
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
              r.event,
          )
          .join("\n");
      el("p").style.whiteSpace = "pre-line";
      add("Back", () => {
        if (s.page === "credits") save(choose(s, 0));
        draw();
      });
    } else {
      card.choices.forEach(({ label }, i) => {
        const b = add(label, () => {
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
