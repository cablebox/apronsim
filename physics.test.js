import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  step,
  advance,
  metrics,
  aircraft,
  models,
  rad,
} from "./physics.js";
function run(s, k, t) {
  for (let i = 0; i < Math.round(t * 100); i++) step(s, k, 0.01);
}
for (let a in aircraft)
  for (let m in models)
    test(aircraft[a][0] + " / " + models[m][0], () => {
      let s = start(+a, +m),
        [, lag, speed, lift, steer, spin] = models[m];
      advance(s);
      run(s, {}, 1.3);
      function pulse(key, seconds) {
        run(s, { [key]: true }, seconds);
        run(s, {}, lag * 9);
      }
      let heading = Math.atan2(-s.x, 4.87) / rad;
      pulse("d", heading / steer);
      let level = metrics(s).level;
      pulse(level > 0 ? "f" : "r", Math.abs(level) / lift);
      // Advance in small pulses and compensate for the tunnel swing
      for (let i = 0; i < 70 && !metrics(s).ready; i++) {
        let b = metrics(s);
        if (Math.abs(s.yaw) > 1)
          pulse(s.yaw > 0 ? "q" : "e", Math.abs(s.yaw) / spin);
        let error = heading - s.steer;
        if (Math.abs(error) > 0.35)
          pulse(error > 0 ? "d" : "a", Math.abs(error) / steer);
        if (b.edge < 0.22) {
          run(s, { w: true, shift: true }, 15);
          run(s, {}, 2);
          break;
        }
        pulse("w", Math.min(0.4, Math.max(0.01, b.gap - 0.1)) / speed);
      }
      assert.ok(metrics(s).ready, JSON.stringify(metrics(s)));
      advance(s);
      advance(s);
      run(s, {}, 3.2);
      advance(s);
      assert.ok(s.done);
      run(s, {}, 12);
      assert.equal(s.heave, -0.05);
      assert.ok(Math.abs(metrics(s).level) < 0.055);
      advance(s);
      run(s, {}, 3.2);
      assert.equal(s.phase, "withdraw");
      for (let i = 0; i < 5000 && metrics(s).edge < 2.2; i++)
        step(s, { s: true }, 0.01);
      run(s, {}, 5);
      advance(s);
      assert.equal(s.phase, "parked");
    });
test("misaligned contact", () => {
  let s = start();
  advance(s);
  s.z = aircraft[0][3] / 2 + 2.2;
  run(s, { w: true }, 25);
  assert.ok(s.failed);
});
test("emergency stop holds all axes", () => {
  let s = start();
  advance(s);
  s.stop = true;
  let copy = structuredClone(s);
  run(s, { w: true, e: true, r: true }, 4);
  assert.deepEqual(s, copy);
});
test("clearance and one metre guard prevent unaligned approach", () => {
  const s = start();
  run(s, { w: true }, 5);
  assert.equal(s.time, 0);
  advance(s);
  run(s, { w: true }, 25);
  assert.ok(Math.abs(metrics(s).edge - 1) < 0.001);
  assert.ok(!s.failed);
});
test("centred fast strike still fails", () => {
  const s = start();
  advance(s);
  s.wait = 0;
  s.x = 0;
  s.yaw = 0;
  s.z = 1.85 + aircraft[0][3] / 2 + 0.001;
  s.v = 0.27;
  s.h = aircraft[0][4] - 0.1;
  step(s, { w: true }, 0.01);
  assert.ok(s.failed);
});
test("glass cab stops at published left rotation limit", () => {
  let s = start(0, 1);
  advance(s);
  run(s, { q: true }, 40);
  assert.ok(
    Math.abs(s.yaw - Math.atan2(s.x - s.px, s.pz - s.z) / rad + 32.5) < 1e-6,
  );
});
