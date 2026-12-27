import { ramp } from "./ramp-ui.js";
import { stories, guests } from "./passengers.js";
import { incidents, decide, sceneCard, names } from "./standby.js";
import "./standby.css";
const endings = {
  date: "A second date",
  solo: "Last shuttle",
  friends: "Two members",
};
export function showEpisode(dialog, t, start, exit, passengerMenu = false) {
  const menu = !t;
  const card = t && sceneCard(t);
  const ending = t && (t.ending || (endings[t.page] && t.page));
  const speaker = card?.speaker ?? t?.who;
  const guest = speaker >= 3 && speaker <= 5;
  const message = speaker >= 6;
  const name =
    t?.page === "backup"
      ? "Pip"
      : guest
        ? guests[speaker - 3]
        : message
          ? speaker === 6
            ? "Blake · Station manager"
            : "Sam · Shop steward"
          : names[speaker];
  const scene = dialog.querySelector("article");
  scene.innerHTML =
    '<div class="novel"><div class="cast"></div><div class="speech"><small></small><h2></h2><p></p><div class="answers"></div></div></div>';
  const image = scene.querySelector(".cast"),
    title = scene.querySelector("h2"),
    buttons = scene.querySelector(".answers");
  if (passengerMenu || guest) image.classList.add("guestArt");
  if (message) {
    image.classList.add("memo");
    image.textContent = speaker === 6 ? "OPS" : "UNION";
  } else if (!menu) {
    image.classList.add("portrait");
    image.style.backgroundPosition = (speaker % 3) * 50 + "% 30%";
  }
  scene.querySelector("small").textContent = menu
    ? "B12   /   NIGHT SHIFT   ♥"
    : (ending
        ? "ENDING   /   "
        : speaker === 2
          ? "MAINTENANCE   /   CALL " + t.call + "   "
          : speaker === 0
            ? "CUSTOMER SERVICE   "
            : "RAMP   ") +
      (speaker === 2 ? "" : "♥".repeat(t.hearts) + "♡".repeat(3 - t.hearts));
  if (guest || message)
    scene.querySelector("small").textContent = message
      ? "STATION CHAT  /  B12"
      : "PASSENGER  /  " + stories[t.episode].title;
  title.textContent = menu
    ? passengerMenu
      ? "I need your supervisor"
      : "Love on Standby"
    : ending
      ? endings[ending]
      : name;
  scene.querySelector("p").textContent = menu
    ? passengerMenu
      ? "Three passengers. Six shifts. One union contract. Pick a shift with Mina or Jules, then drive B12 or let the relief operator take it."
      : "The only mechanic who understood B12 quit. Pick a breakdown, drive the bridge, and see who’s still around when you clock out."
    : card?.line ||
      (t.handoff
        ? "Relief shift"
        : t.diverted
          ? "Flight diverted"
          : "Bridge parked") +
        " · " +
        (t.episode
          ? stories[t.episode].title + (t.grievance ? " · Grievance filed" : "")
          : t.call + " maintenance call" + (t.call === 1 ? "" : "s")) +
        " · " +
        names[t.who] +
        " " +
        t.hearts +
        "/3 ♥";
  if (card?.clause) {
    const clause = document.createElement("div");
    clause.className = "contract";
    clause.textContent = "Fictional CBA · " + card.clause;
    buttons.before(clause);
  }
  function add(label, fn) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    buttons.append(b);
  }
  if (passengerMenu) {
    for (const [key, e] of Object.entries(stories))
      add(e.title + " · " + names[e.partner], () => start(key));
    add("Back to breakdowns", () => showEpisode(dialog, null, start, exit));
  } else if (menu) {
    for (const [key, [label]] of Object.entries(incidents))
      add(label, () => start(key));
    add("Surprise me", () => start("random"));
    add("The worst shift ever · All three", () => start("all"));
    add("Ramp dating sim · 7 shifts", () => ramp(dialog));
    add("Passenger drama · 6 episodes", () =>
      showEpisode(dialog, null, start, exit, true),
    );
  } else if (card) {
    card.choices.forEach(({ label }, i) =>
      add(label, () => {
        decide(t, i);
        if (!t.page || t.repair) dialog.close();
        else showEpisode(dialog, t, start, exit);
      }),
    );
  } else {
    add("Another shift", () =>
      showEpisode(dialog, null, start, exit, !!t.episode),
    );
    add("Back to practice", exit);
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  buttons.firstChild.focus({ preventScroll: true });
}
export function storyStatus(s) {
  const t = s.story;
  if (!t || s.failed) return;
  if (t.page === "end")
    return ["Shift over", "Review", "Shift complete · " + endings[t.ending]];
  if (t.repair)
    return [
      "Isolated",
      "Repairing",
      "Crew on stand · " + Math.ceil(t.repair) + " s",
      true,
    ];
  if (t.episode && s.phase === "service" && !t.boarded && !s.stop)
    return [
      "Boarding",
      "Gate call",
      "Passenger at the podium · Answer gate call",
    ];
  if (t.page) {
    if (t.page === "dispatch")
      return [
        "Lockout",
        "Call crew",
        incidents[t.fault][0] + " · Drive isolated",
        t.age < 1.3,
      ];
    if (t.diverted || t.handoff || s.done)
      return ["Off duty", "Clock out", "Shift covered · Meet " + names[t.who]];
    return ["Night shift", "Story", "Talk to the night crew"];
  }
  if (s.done && s.phase === "parked")
    return ["Off duty", "Clock out", "Bridge clear · Meet " + names[t.who]];
}
