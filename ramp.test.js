import assert from "node:assert/strict";
import { clockOutShift, resolveCall } from "./boarding.js";
import { start, advance } from "./physics.js";
import { fresh, restore, choose, scene, names } from "./ramp.js";
function step(s, i = 0) {
  if (s.page === "bridge") s = cycle(s);
  const t = choose(s, i);
  assert.deepEqual(restore(JSON.stringify(t)), JSON.parse(JSON.stringify(t)));
  assert.equal(
    names.filter((n) => t.people[n].status === "dating").length,
    Number(!!t.partner),
  );
  assert.ok(scene(t).line);
  return t;
}
function until(s, page) {
  for (let i = 0; i < 10 && s.page !== page; i++) s = step(s);
  assert.equal(s.page, page);
  return s;
}
for (const [i, n] of names.entries()) {
  for (const airport of [0, 1]) {
    let s = fresh();
    const dates = new Set();
    for (let d = 0; d < 7; d++) {
      for (let j = 0; j < 3; j++) {
        const talk = step(s, j);
        for (const option of [0, 1, 2])
          assert.ok(step(talk, option).people[names[j]].memory[d]);
      }
      s = step(step(step(s, i), i === 2 && !d ? 1 : 0));
      assert.equal(s.partner, n);
      assert.equal(s.page, "moment");
      dates.add(s.message);
      if (d === 6) s = step(until(s, "transfer"), airport);
      s = until(s, d === 6 ? "ending" : "roster");
    }
    assert.equal(dates.size, 7);
    assert.equal(s.station, airport ? "LAX" : "SFO");
    assert.equal(s.log.length, 7);
    assert.equal(step(s).page, "credits");
  }
}
let s = until(step(step(step(fresh()))), "roster");
assert.match(scene(step(s)).line, /door scene/);
s = cycle(step(step(s, 1)));
assert.equal(s.partner, "Mina");
s = until(step(s, 1), "roster");
assert.equal(s.people.Mina.status, "ex");
assert.equal(s.partner, null);
s = until(step(step(step(s, 2))), "roster");
assert.equal(s.partner, "Alex");
assert.equal(s.people.Mina.status, "ex");
assert.deepEqual(restore("bad"), fresh());
console.log(
  "Ramp season, transfers, dates, breakup, callbacks and save round trips passed",
);
function cycle(s) {
  const run = start();
  run.campaign = s.day;
  run.phase = "service";
  run.done = true;
  advance(run);
  assert.equal(run.phase, "service");
  const bad = resolveCall(s, 1 - (s.day % 2));
  assert.equal(bad.log.at(-1).gate, "Lead intervened");
  const handled = resolveCall(s, s.day % 2);
  assert.equal(handled.log.at(-1).gate, "Crew backed");
  assert.equal(resolveCall(handled, 1), handled);
  assert.equal(clockOutShift(handled, run), handled);
  run.gateClear = true;
  advance(run);
  assert.equal(run.phase, "retract");
  assert.equal(clockOutShift(handled, run), handled);
  run.phase = "parked";
  run.done = true;
  assert.equal(clockOutShift(s, run), s);
  assert.equal(clockOutShift(bad, run).page, "reply");
  const t = clockOutShift(handled, run);
  assert.ok(t.log.at(-1).parked);
  return t;
}
