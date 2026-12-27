import assert from "node:assert/strict";
import { start, step, advance } from "./physics.js";
import { shiftTick, decide, newShift, sceneCard } from "./standby.js";
const s = start();
const t = (s.story = newShift("all", () => 0));
const tick = (n, k = {}) => {
  for (let i = 0; i < n; i++) {
    step(s, k, 0.01);
    shiftTick(s, 0.01);
  }
};
decide(t, 0);
decide(t, 0);
assert.equal(t.page, null);
advance(s);
tick(200);
assert.equal(t.call, 0);
for (const kind of ["tray", "fuse", "panel"]) {
  tick(400, { d: 1 });
  assert.equal(t.fault, kind);
  assert(s.stop);
  const z = s.z;
  tick(240, { w: 1 });
  assert.equal(s.z, z);
  decide(t, 0);
  decide(t, 0);
  decide(t, 0);
  assert.equal(t.repair, 5);
  tick(510, { w: 1 });
  assert(s.stop);
  assert(!t.fault);
  assert.equal(s.z, z);
  s.stop = false;
}
assert.equal(t.call, 3);
assert.equal(t.hearts, 3);
for (const who of [0, 1]) {
  for (const friendly of [true, false]) {
    const p = newShift("random", () => 0.5);
    assert.deepEqual(p.queue, ["fuse"]);
    decide(p, who);
    decide(p, friendly ? 1 : 0);
    p.page = "dispatch";
    p.fault = "fuse";
    for (const c of [2, 0, 0, 0]) decide(p, c);
    if (!friendly) {
      decide(p, 1);
      decide(p, 0);
    }
    assert.equal(p.page, friendly ? "friends" : "date");
    assert.equal(p.who, who);
    assert(sceneCard(p));
    decide(p, 0);
    assert.equal(p.page, "end");
  }
}
const solo = newShift("tray");
solo.page = "invite";
decide(solo, 2);
decide(solo, 0);
assert.equal(solo.ending, "solo");
console.log(
  "Story routes, motion interlocks, repairs and repeat faults passed",
);
