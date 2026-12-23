import assert from "node:assert/strict";
import { operatorPanel } from "./controls.js";

const bounds = {
  left: 0,
  top: 0,
  width: 100,
  height: 100,
  right: 100,
  bottom: 100,
};
const element = (id) => ({
  id,
  style: {},
  setPointerCapture() {},
  getBoundingClientRect: () => bounds,
  addEventListener(type, fn) {
    this["on" + type] = fn;
  },
  click() {
    this.onclick();
  },
});
const knob = element();
const stick = { ...element(), querySelector: () => knob };
const stop = element("stop"),
  creep = element("creep");
const lift = { ...element(), dataset: { key: "r" } };
const events = {};
const panel = operatorPanel({
  ownerDocument: {
    addEventListener(type, fn) {
      events[type] = fn;
    },
  },
  setAttribute() {},
  querySelector: (sel) =>
    ({ ".stick": stick, "#creep": creep, "#cctv": element() })[sel],
  querySelectorAll: (sel) => (sel === "[id]" ? [stop, creep] : [lift]),
});
const point = (pointerId, clientX, clientY) => ({
  pointerId,
  clientX,
  clientY,
  button: 0,
  preventDefault() {},
});
const drive = point(1, 50, 18),
  second = point(2, 82, 50);
const read = () => panel.read({});
stick.onpointerdown(drive);
stick.onpointerdown(second);
stick.onpointercancel(second);
assert.equal(read().w, 1);
lift.onpointerdown(second);
assert.equal(read().r, true);
stick.onpointermove(point(1, 66, 34));
assert.ok(read().d > 0 && read().d < 1);
assert.equal(read().w, read().d);
stick.onlostpointercapture(drive);
assert.equal(read().w, undefined);
assert.equal(read().r, true);
lift.onpointercancel(second);
assert.equal(read().r, undefined);
stick.onpointerdown(drive);
const touch = {
  cancelable: true,
  preventDefault() {
    this.prevented = true;
  },
  changedTouches: [second],
};
creep.ontouchend(touch);
assert.ok(touch.prevented);
assert.equal(read().shift, true);
assert.equal(read().w, 1);
events.pointerup(second);
assert.equal(read().w, 1);
events.pointermove({ ...drive, buttons: 0 });
stick.onpointermove(drive);
assert.equal(read().w, undefined);
assert.equal(knob.style.transform, "");
stick.onpointerdown(drive);
lift.onpointerdown(second);
events.pointercancel(second);
assert.equal(read().r, undefined);
assert.equal(read().w, 1);
events.touchend({ touches: [] });
assert.equal(read().w, undefined);
assert.equal(knob.style.transform, "");
stick.onpointerdown(drive);
events.touchcancel({ touches: [] });
assert.equal(read().w, undefined);
const arrow = {
  key: "ArrowLeft",
  type: "keydown",
  preventDefault() {},
  stopPropagation() {},
};
stick.onkeydown(arrow);
assert.equal(read().a, true);
panel.reset();
stick.onkeydown({ ...arrow, repeat: true });
assert.ok(!read().a && !read().shift);
stick.onkeydown(arrow);
stick.onblur();
assert.ok(!read().a);
console.log("Touch and keyboard control checks passed");
