import test from "node:test";
import assert from "node:assert/strict";
import { advance, start, step } from "./physics.js";
import { setDrill, requestRamp } from "./hazards.js";
import { acknowledgeWind, setWind, windHeld } from "./wind.js";

function tick(s, seconds, keys = {}) {
  for (let i = 0; i < Math.round(seconds * 100); i++) step(s, keys, 0.01);
}

const motion = { w: true, d: 0.45, r: true, q: true };
function position(s) {
  return [s.x, s.z, s.h, s.steer, s.yaw, s.seal];
}
function hold() {
  const s = start(0, 2);
  setWind(s, true);
  advance(s);
  tick(s, 2, motion);
  assert.ok(windHeld(s));
  return s;
}

test("wind advisory waits for clearance and Jetway drive warning", () => {
  const s = start();
  setWind(s, true);
  tick(s, 20, motion);
  assert.equal(s.wind.remaining, 2);
  advance(s);
  tick(s, 1.2, motion);
  assert.equal(s.wind.remaining, 2);
  tick(s, 1.9, motion);
  assert.equal(s.wind.phase, "advisory");
  assert.ok(s.v && s.lift && s.turn && s.spin);
  tick(s, 0.1, motion);
  assert.equal(s.wind.phase, "hold");
  assert.deepEqual([s.v, s.lift, s.turn, s.spin], [0, 0, 0, 0]);
});

test("hold requires elapsed time, neutral controls and positive acknowledgement", () => {
  const s = hold();
  const before = position(s);
  tick(s, 7.99, motion);
  assert.equal(acknowledgeWind(s, {}), false);
  tick(s, 0.01, motion);
  assert.equal(s.wind.phase, "ack");
  for (const key of "wsadrfqe")
    assert.equal(acknowledgeWind(s, { [key]: 0.01 }), false);
  tick(s, 10, motion);
  tick(s, 10);
  assert.deepEqual(position(s), before);
  assert.equal(acknowledgeWind(s, { shift: true }), true);
  assert.equal(acknowledgeWind(s, {}), false);
  tick(s, 1);
  assert.deepEqual(position(s), before);
  tick(s, 0.3, motion);
  assert.notDeepEqual(position(s), before);
  assert.equal(s.wind.phase, "clear");
});

test("hold blocks phase changes, canopy motion and restart under E-stop", () => {
  const s = hold();
  s.phase = "level";
  s.locked = true;
  advance(s);
  assert.equal(s.phase, "level");
  s.phase = "deploy";
  tick(s, 9);
  assert.equal(s.seal, 0);
  s.stop = true;
  assert.ok(acknowledgeWind(s, {}));
  tick(s, 1);
  assert.equal(s.stop, true);
  assert.equal(s.seal, 0);
});

test("obstruction removal and collision checks continue during a wind hold", () => {
  const s = hold();
  setDrill(s, "cone");
  assert.ok(requestRamp(s));
  tick(s, 2);
  assert.equal(s.hazard.phase, "removing");
  tick(s, 3.7); // crew has carried the cone clear
  assert.equal(s.hazard.phase, "clear");
  assert.ok(windHeld(s));
  setDrill(s, "crossing");
  Object.assign(s.hazard, { phase: "arriving", z: s.z });
  tick(s, 9);
  assert.match(s.failed, /Wheel carriage hit a cart/);
  assert.equal(acknowledgeWind(s, {}), false);
});

test("standard runs have no scheduled wind hold", () => {
  const s = start();
  advance(s);
  tick(s, 20);
  assert.equal(windHeld(s), false);
  assert.equal(acknowledgeWind(s, {}), false);
});
