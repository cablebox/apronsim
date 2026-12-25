import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { newRace, recordTicks, capture, score, verify } from "./race.js";
import { advance, metrics } from "../physics.js";
import { finishWithdrawal, chooseTraining } from "../training.js";
import { replay } from "../replay.js";
import worker from "./worker.js";
function drive(date, mode) {
  const r = newRace(date, mode),
    s = r.s;
  function action(a) {
    capture(r, a);
    if (a === "advance") advance(s);
    else if (a === "withdraw") finishWithdrawal(s);
    else chooseTraining(s, a);
  }
  const tick = (n, input = {}) => recordTicks(r, n, input, 2);
  action(0);
  tick(510);
  action(1);
  tick(130);
  const frames = replay(s.a, s.m, "success");
  for (const f of frames.slice(frames.findIndex((f) => f.keys.d))) {
    if (f.s.phase !== "drive") break;
    tick(10, f.keys);
  }
  assert(metrics(s).ready);
  action("advance");
  action("advance");
  tick(320);
  if (mode === "fault") {
    action(1);
    tick(410);
  }
  for (const i of [0, 0, 1, 1, 0]) action(i);
  tick(300);
  if (mode === "fault") {
    action(0);
    action(1);
    tick(510);
  }
  for (const i of [1, 0, 0]) action(i);
  tick(410);
  action(0);
  tick(15);
  action(1);
  tick(10);
  for (let i = 0; i < 1600 && metrics(s).edge < 2.14; i++) tick(1, { s: true });
  tick(700);
  action("withdraw");
  tick(810);
  action(0);
  tick(1210);
  action(0);
  action(0);
  assert.equal(s.training.stage, "complete");
  assert.deepEqual(verify(date, mode, r.events, 900000), score(r));
  assert.throws(() => verify(date, mode, r.events.slice(1), 900000));
  assert.throws(() => verify(date, mode, r.events, 0));
  return r.events;
}
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("leaderboard/schema.sql", "utf8"));
const DB = {
  prepare(q) {
    const stmt = db.prepare(q);
    return {
      bind(...args) {
        return {
          first: () => stmt.get(...args),
          all: () => ({ results: stmt.all(...args) }),
          run: () => ({ meta: stmt.run(...args) }),
        };
      },
    };
  },
  batch(stmts) {
    return stmts.map((s) => s.run());
  },
};
const date = "2026-12-21",
  events = drive(date, "full");
drive(date, "fault");
drive("2026-12-28", "full");
let now = Date.parse(date);
Date.now = () => now;
const request = async (path, data, status = 200) => {
  const res = await worker.fetch(
    new Request(
      "https://example.org/api/" + path,
      data ? { method: "POST", body: JSON.stringify(data) } : {},
    ),
    { DB },
  );
  const payload = await res.json();
  assert.equal(res.status, status, JSON.stringify(payload));
  return payload;
};
const { id: challenge } = await request("board");
await request("start", { airport: "DEN", gate: "BAD", challenge }, 400);
await request("start", { airport: "DEN", gate: "C53", challenge }, 400);
let previous = false;
for (const gate of ["B12", "B12", "B15"]) {
  const run = await request("start", { airport: "DEN", gate, challenge });
  now += 200000;
  await request("finish", { ...run, events: [[123456789]] }, 400);
  const result = await request("finish", { ...run, events });
  assert.equal(result.best, gate !== "B12" || !previous);
  previous = true;
  assert(result.gap >= 200 && result.gap <= 300);
  await request("finish", { ...run, events }, 409);
}
assert.deepEqual(
  (await request("board")).rows.map((r) => r.place),
  [1, 1],
);
assert.equal((await request("board?airport=SEA")).rows.length, 0);
assert.equal((await request("board?mode=fault")).rows.length, 0);
console.log(
  "Verified full and fault replays, rejected tampering, checked duplicates, ties and airport filters",
);

const expired = await request("start", {
  airport: "DEN",
  gate: "B12",
  challenge,
});
now += 3601000;
await request("finish", { ...expired, events }, 400);
