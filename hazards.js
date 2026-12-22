// Training scenarios. The first three objects obstruct the wheel path from
// the outset. In the incursion drill a cart rolls in during the approach.
export const drills = {
  random: "Random",
  clear: "Clear stand",
  tug: "Parked tug",
  cart: "Baggage cart",
  cone: "Stray cone",
  crossing: "Cart incursion",
};
export function setDrill(s, choice, random = Math.random) {
  const deck = ["clear", "clear", "tug", "cart", "cone", "crossing"];
  const selected =
    choice === "random" ? deck[Math.floor(random() * deck.length)] : choice;
  if (selected === "clear") {
    s.hazard = null;
    return;
  }
  const kind = selected === "crossing" ? "cart" : selected;
  const [width, depth] = {
    tug: [3.4, 1.55],
    cart: [2.2, 1.25],
    cone: [0.42, 0.42],
  }[kind];
  const target = s.x + (kind === "cone" ? 1.03 : 0.66);
  const waiting = selected === "crossing";
  s.hazard = {
    kind,
    width,
    depth,
    target,
    x: waiting ? target + 7 : target,
    z: s.z - (waiting ? 3.95 : kind === "cone" ? 1.95 : 2.18),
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
    !o ||
    !["parked", "arriving"].includes(o.phase) ||
    !stopped(s)
  )
    return false;
  o.phase = "removing";
  o.mustRelease=true;
  o.delay = 1.4;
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
        if (o.x > o.target + 7) o.phase = "clear";
      }
    }
    return;
  }
  if (o.phase === "waiting" && s.z < o.trigger) o.phase = "arriving";
  if (o.phase === "arriving") {
    o.x = Math.max(o.target, o.x - 1.8 * dt);
    if (o.x === o.target) o.phase = "parked";
  }
  if (overlap(s, o)) {
    s.failed =
      "Wheel carriage hit " +
      { cone: "a cone", tug: "a tug", cart: "a cart" }[o.kind];
    s.v = s.lift = s.spin = s.turn = 0;
  }
}
