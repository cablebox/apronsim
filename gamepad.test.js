import assert from "node:assert/strict";
import { Controller } from "./gamepad.js";
const pad = {
  index: 1,
  id: "test",
  mapping: "standard",
  connected: true,
  axes: [1, -1, 0, 0],
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
};
const c = new Controller();
const poll = () => c.poll([null, pad]);
const hold = (i, value = 1) =>
  (pad.buttons[i] = { pressed: value > 0.5, value });
poll();
assert.deepEqual(c.input, {});
hold(1);
assert.equal(poll().stop, true);
assert.ok(!poll().stop);
hold(1, 0);
pad.axes = [0.13, 0, 0, 0];
poll();
assert.ok(c.armed);
pad.axes = [0.58, -1, 1, -1];
hold(6, 0.53);
hold(5);
hold(2);
const frame = poll();
assert.ok(frame.pressed[2] && !poll().pressed[2]);
assert.equal(frame.lookX, 1);
assert.equal(frame.lookY, -1);
assert.equal(c.input.w, 1);
assert.equal(c.input.e, true);
assert.ok(Math.abs(c.input.d - 0.5) < 1e-6 && Math.abs(c.input.f - 0.5) < 1e-6);
assert.equal(frame.neutral, false);
c.release();
poll();
assert.deepEqual(c.input, {});
pad.axes.fill(0);
[2, 5, 6].forEach((i) => hold(i, 0));
poll();
pad.axes = [-1, 1, 0, 0];
hold(7);
hold(4);
poll();
assert.deepEqual(c.input, { s: 1, a: 1, q: true, r: 1 });
pad.id = "replacement";
assert.ok(poll().lost);
assert.deepEqual(c.input, {});
assert.ok(!c.armed);
assert.ok(c.poll([]).lost);
pad.mapping = "";
poll();
assert.equal(c.id, null);
console.log(
  "Gamepad mapping, dead zones, neutral interlock, edges and disconnect passed",
);
