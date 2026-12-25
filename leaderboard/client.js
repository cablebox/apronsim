import {
  newRace,
  recordTicks,
  capture,
  score,
  limit,
  maxEvents,
} from "./race.js";
import { api, remember, stored, summary } from "./api.js";
export function loadChallenge() {
  if (location.hash !== "#ranked") return;
  try {
    const run = JSON.parse(sessionStorage.getItem("apron.run"));
    sessionStorage.removeItem("apron.run");
    history.replaceState(null, "", location.pathname + location.search);
    if (!run?.token) return;
    const race = newRace(run.date, run.mode);
    return { ...race, run, remainder: 0 };
  } catch {
    return;
  }
}
export function simulate(race, dt, input, view) {
  race.remainder += dt * 100;
  const count = Math.floor(race.remainder + 1e-8);
  race.remainder -= count;
  recordTicks(race, count, input, view);
  if (race.ticks > limit || race.events.length > maxEvents)
    race.s.failed = "Ranked run exceeded the replay limit. Start again.";
}
export function rankedResult(race, box) {
  const { run } = race;
  const result = score(race);
  const key = [run.challenge, run.airport, run.gate].join(".");
  if (!race.reviewed) {
    race.reviewed = true;
    race.previous = stored(key);
    const prev = race.previous;
    if (
      !prev ||
      result.errors < prev.errors ||
      (result.errors === prev.errors &&
        (result.precision > prev.precision ||
          (result.precision === prev.precision && result.time < prev.time)))
    )
      remember(key, result);
  }
  const panel = document.createElement("div");
  panel.className = "raceResult";
  panel.innerHTML =
    '<b></b><p></p><p></p><button>Submit to leaderboard</button><p role="status"></p><a href="./gates/">View leaderboard ↗</a>';
  panel.querySelector("b").textContent =
    run.airport +
    " · " +
    run.gate +
    " / " +
    (run.mode === "fault" ? "Fault" : "Full procedure");
  const [now, prev, status] = panel.querySelectorAll("p");
  now.textContent = summary(result);
  prev.textContent = race.previous
    ? "Previous device best · " + summary(race.previous)
    : "First finish on this device";
  const submit = panel.querySelector("button");
  submit.disabled = !!(race.sent || race.pending);
  status.textContent =
    race.sent ||
    "Submit your controls for verification. Your gate and best result will be public.";
  submit.onclick = async () => {
    submit.disabled = race.pending = true;
    status.textContent = "Verifying replay…";
    try {
      const answer = await api("finish", run.mode, {
        challenge: run.challenge,
        token: run.token,
        events: race.events,
      });
      status.textContent = race.sent = answer.best
        ? "Verified · New gate best!"
        : "Verified · Existing gate best retained.";
    } catch (err) {
      status.textContent = err.message + ". Retry before leaving this run.";
      submit.disabled = false;
    } finally {
      race.pending = false;
    }
  };
  box.prepend(panel);
}
export { capture };
