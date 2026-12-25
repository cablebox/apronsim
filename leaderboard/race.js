import {
  start,
  metrics,
  step,
  advance,
  emergencyStop,
  inch,
} from "../physics.js";
import {
  startTraining,
  trainingStep,
  chooseTraining,
  finishWithdrawal,
} from "../training.js";
import { setDrill } from "../hazards.js";
export const version = 1;
export const limit = 90000;
export const maxEvents = 14500;
export function week(ms = Date.now()) {
  const d = new Date(ms);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
export function challenge(date, mode) {
  const index = Math.floor(Date.parse(date) / 604800000) % 4;
  return { a: index, m: [0, 2, 1, 0][index], fault: mode === "fault" };
}
export function newRace(date, mode) {
  const { a, m, fault } = challenge(date, mode);
  const s = start(a, m);
  setDrill(s, "clear");
  startTraining(s, fault);
  return { s, events: [], ticks: 0, active: 0 };
}
const axes = ["w", "s", "a", "d", "r", "f", "q", "e"];
export function encode(input, view) {
  return [
    view,
    input.shift ? 1 : 0,
    ...axes.map((k) => Math.round(Number(input[k] || 0) * 255)),
  ];
}
export function runTicks(race, count, values) {
  const { s } = race;
  const input = { shift: !!values[1] };
  axes.forEach((k, i) => (input[k] = values[i + 2] / 255));
  for (let i = 0; i < count; i++) {
    if (s.failed || s.done) break;
    if (
      (s.phase === "drive" && s.wait <= 0) ||
      (s.phase === "withdraw" && s.training.stage === "travel")
    )
      race.active++;
    step(s, trainingStep(s, input, 0.01, values[0]), 0.01);
    race.ticks++;
  }
}
export function recordTicks(r, count, input, view) {
  if (!count || r.s.done || r.s.failed) return;
  const values = encode(input, view);
  const last = r.events.at(-1);
  if (last?.length === 11 && values.every((v, i) => v === last[i + 1]))
    last[0] += count;
  else r.events.push([count, ...values]);
  runTicks(r, count, values);
}
export function capture(r, action) {
  if (r.s.phase === "drive" && action === "advance" && metrics(r.s).ready)
    r.alignment = metrics(r.s);
  r.events.push([action]);
}
export function score(r) {
  const b = r.alignment;
  if (
    !b?.ready ||
    !r.s.done ||
    r.s.failed ||
    r.s.training.stage !== "complete" ||
    r.ticks > limit
  )
    throw Error("Incomplete run");
  return {
    errors: r.s.training.errors,
    precision: Math.round(
      1000 *
        (1 -
          Math.max(
            Math.abs(b.offset) / 0.16,
            Math.abs(b.level) / 0.055,
            Math.abs(b.angle) / 3,
          )),
    ),
    time: Math.round(r.active / 10),
    gap: Math.round((b.edge / inch) * 100),
  };
}
export function verify(date, mode, events, elapsed) {
  const r = newRace(date, mode),
    s = r.s;
  if (!Array.isArray(events) || events.length > maxEvents)
    throw Error("Event limit");
  for (const row of events) {
    if (!Array.isArray(row) || s.failed || s.done)
      throw Error("Invalid replay");
    const [a, ...values] = row;
    if (
      values.length === 10 &&
      row.every(Number.isInteger) &&
      a > 0 &&
      r.ticks + a <= limit &&
      values[0] <= 2 &&
      values[1] <= 1 &&
      values.every((v) => v >= 0 && v <= 255)
    ) {
      runTicks(r, a, values);
    } else if (values.length === 0) {
      if (a === "stop") emergencyStop(s);
      else if (a === "resume" && s.stop) s.stop = false;
      else if (s.stop) throw Error("Stopped");
      else if (a === "advance" && ["drive", "level"].includes(s.phase)) {
        capture(r, a);
        advance(s);
      } else if (
        a === "withdraw" &&
        s.phase === "withdraw" &&
        s.training.stage === "travel"
      )
        finishWithdrawal(s);
      else if (Number.isInteger(a) && a >= 0 && a <= 3) chooseTraining(s, a);
      else throw Error("Invalid action");
    } else throw Error("Invalid controls");
  }
  if (r.ticks * 10 > elapsed + 1000) throw Error("Invalid timing");
  return score(r);
}
