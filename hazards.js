import { equipment } from "./equipment.js";
// Training scenarios. The parked objects obstruct the wheel path from
// the outset. In the incursion drill a cart rolls in during the approach.
export const drills = {
  random: "Random",
  clear: "Clear stand",
  tug: "Parked tug",
  pushback: "Pushback tractor",
  cart: "Baggage cart",
  cone: "Stray cone",
  crossing: "Cart incursion",
  jam: "Stuck joystick",
};
export function setDrill(s, choice, random = Math.random) {
  const deck = [
    "clear",
    "clear",
    "tug",
    "pushback",
    "cart",
    "cone",
    "crossing",
  ];
  const selected =
    choice === "random" ? deck[Math.floor(random() * deck.length)] : choice;
  // Roll once per Random run, independently of stand equipment and frame rate.
  // Half the armed runs wait for a command on final approach.
  s.jam = null;
  if (choice === "jam") s.jam = { held: 0, drill: true };
  else if (choice === "random" && random() < 0.02) {
    s.jam =
      random() < 0.5
        ? { edge: 0.18 + random() * 0.72 }
        : { remaining: 0.5 + random() * 7.5 };
  }
  if (selected === "clear" || selected === "jam") {
    s.hazard = null;
    return;
  }
  const kind = selected === "crossing" ? "cart" : selected;
  const { length: width, width: depth } = equipment[kind];
  const target = s.x + (kind === "cone" ? 1.03 : 0.66);
  const waiting = selected === "crossing";
  s.hazard = {
    kind,
    width,
    depth,
    target,
    x: waiting ? target + 6 + width / 2 : target,
    z: s.z - (waiting ? 3.95 : kind === "cone" ? 1.95 : 1.405 + depth / 2),
    trigger: s.z - 0.65,
    phase: waiting ? "waiting" : "parked",
    delay: 0,
    late: waiting,
  };
}
export function requestRamp(s) {
  const o = s.hazard;
  if (
    s.failed ||
    s.jam?.direction ||
    !o ||
    !["parked", "arriving"].includes(o.phase) ||
    !stopped(s)
  )
    return false;
  o.phase = "removing";
  o.mustRelease = true;
  o.delay = o.kind === "cone" ? 5.6 : 1.4;
  return true;
}
export function stopped(s) {
  return !s.v && !s.lift && !s.spin && !s.turn;
}
// Separating axes of the turning wheel carriage and apron equipment.
export function overlap(s, o) {
  const a = (s.steer * Math.PI) / 180,
    c = Math.cos(a),
    d = Math.sin(a);
  const x = o.x - s.x,
    z = o.z - s.z;
  const hw = 1.45,
    hd = 0.47,
    w = o.width / 2,
    h = o.depth / 2;
  return (
    Math.abs(x) <= w + hw * Math.abs(c) + hd * Math.abs(d) &&
    Math.abs(z) <= h + hw * Math.abs(d) + hd * Math.abs(c) &&
    Math.abs(c * x + d * z) <= hw + w * Math.abs(c) + h * Math.abs(d) &&
    Math.abs(-d * x + c * z) <= hd + w * Math.abs(d) + h * Math.abs(c)
  );
}
export function advanceRamp(s, dt) {
  const o = s.hazard;
  if (!o || s.failed || o.phase === "clear") return;
  if (o.phase === "removing") {
    o.delay -= dt;
    if (o.delay <= 0) {
      if (o.kind === "cone") o.phase = "clear";
      else {
        o.x += dt * 2.4;
        if (o.x > o.target + 6 + o.width / 2) o.phase = "clear";
      }
    }
    if (o.phase === "clear") return;
  }
  if (o.phase === "waiting" && s.z < o.trigger) o.phase = "arriving";
  if (o.phase === "arriving") {
    o.x = Math.max(o.target, o.x - ((6 + o.width / 2) / 3.9) * dt);
    if (o.x === o.target) o.phase = "parked";
  }
  // Conservative equipment prism against the underside of the circular
  // cab base in scene.js. The highest fitting sets the clearance height.
  const dx = Math.max(0, Math.abs(s.x - o.x) - o.width / 2);
  const dz = Math.max(0, Math.abs(s.z - o.z) - o.depth / 2);
  const lowCab =
    s.h - 0.325 <= equipment[o.kind].height && dx * dx + dz * dz <= 1.62 ** 2;
  const wheelHit = overlap(s, o);
  if (wheelHit || lowCab) {
    s.failed =
      (wheelHit ? "Wheel carriage hit " : "Cab underside hit ") +
      {
        cone: "a cone",
        tug: "a tug",
        pushback: "a pushback tractor",
        cart: "a cart",
      }[o.kind];
    s.v = s.lift = s.spin = s.turn = 0;
  }
}
