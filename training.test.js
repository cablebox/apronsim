import assert from "node:assert/strict";
import { start, step, metrics } from "./physics.js";
import { setDrill, requestRamp } from "./hazards.js";
import {
  startTraining,
  trainingStep,
  trainingStatus,
  trainingAction,
  chooseTraining,
} from "./training.js";

function run(s, seconds, input = {}, view = 0) {
  for (let i = 0; i < seconds * 100; i++)
    step(s, trainingStep(s, input, 0.01, view), 0.01);
}
const quick = start();
assert.equal(trainingStatus(quick), null);
assert.equal(trainingAction(quick, {}), false);
for (const fault of [false, true]) {
  const s = start();
  setDrill(s, fault ? "tug" : "clear");
  startTraining(s, fault);
  const t = s.training;
  const choose = (i) => chooseTraining(s, i);
  choose(0);
  choose(1);
  assert.equal(t.errors, 1);
  run(s, 5, { w: true }, 2);
  assert.equal(s.phase, "clearance");
  assert.equal(t.stage, "approach");
  choose(1);
  assert.equal(s.phase, "clearance");
  if (fault) {
    assert.ok(requestRamp(s));
    run(s, 6);
  }
  run(s, 0.1, {}, 2);
  choose(1);
  assert.equal(s.phase, "drive");
  // Physics tests exercise the manual approach. Resume at full deployment.
  Object.assign(s, { phase: "secure", locked: true, seal: 1, wait: 0 });
  if (fault) {
    choose(0);
    assert.equal(t.stage, "travel");
    choose(1);
    assert.ok(trainingStatus(s).disabled);
    run(s, 4);
  }
  choose(0);
  choose(0);
  choose(1);
  assert.ok(t.doorOpen);
  choose(2);
  assert.equal(t.shoe, 0);
  choose(1);
  assert.equal(t.shoe, 100);
  choose(0);
  assert.equal(s.phase, "service");
  assert.ok(!s.done);
  run(s, 3);
  if (fault) {
    assert.ok(t.fault);
    const h = s.h;
    run(s, 1);
    assert.equal(s.h, h);
    choose(0);
    choose(0);
    assert.equal(t.stage, "report");
    choose(1);
    run(s, 5);
    assert.ok(!t.fault);
    assert.ok(Math.abs(s.h - s.heave - t.floor) < 0.001);
  }
  choose(0);
  assert.ok(t.doorOpen);
  choose(1);
  choose(0);
  assert.ok(!t.doorOpen && !t.shoe);
  choose(0);
  run(s, 4, { s: true });
  assert.equal(s.phase, "withdraw");
  assert.equal(s.v, 0);
  choose(0);
  run(s, 0.1, {}, 2);
  choose(1);
  run(s, 0.2, { s: true });
  assert.equal(s.v, 0);
  run(s, 0.02);
  run(s, 0.2, { s: true });
  assert.ok(s.v < 0);
  s.v = 0;
  s.z += 2.5 - metrics(s).edge;
  trainingAction(s, { clearInputs() {} });
  assert.equal(s.phase, "parked");
  choose(1);
  assert.equal(t.stage, "pushback");
  run(s, 8);
  choose(0);
  run(s, 6);
  s.stop = true;
  const z = s.z;
  run(s, 1);
  assert.equal(s.z, z);
  s.stop = false;
  run(s, 6);
  assert.equal(s.z, t.target.z);
  assert.ok(!s.done);
  choose(0);
  choose(0);
  assert.ok(s.done);
}
console.log("Full procedure and fault exercises passed");

// Re-run the actual control inputs through both procedure and motion gates.
// Skip recorded briefing frames and use this exercise's own authorization.
import { replay } from "./replay.js";
import { advance } from "./physics.js";
for (const [a, m] of [
  [0, 0],
  [1, 2],
]) {
  const s = start(a, m);
  setDrill(s, "clear");
  startTraining(s);
  chooseTraining(s, 0);
  run(s, 5.1, {}, 2);
  chooseTraining(s, 1);
  assert.equal(s.phase, "drive");
  run(s, 1.3);
  const frames = replay(a, m, "success");
  const first = frames.findIndex((f) => f.keys.d);
  for (const f of frames.slice(first)) {
    if (f.s.phase !== "drive") break;
    run(s, 0.1, f.keys);
  }
  assert.equal(s.failed, "");
  assert.ok(metrics(s).ready);
  advance(s);
  advance(s);
  run(s, 3.2);
  assert.equal(s.phase, "secure");
  for (const choice of [0, 0, 1, 1, 0]) chooseTraining(s, choice);
  assert.equal(s.phase, "service");
  assert.ok(s.training.doorOpen);
}
console.log("Manual approach inputs verified through training gates");
