import { stepWind, windHeld } from "./wind.js";
import { advanceRamp } from "./hazards.js";
// SI units. Aircraft origin at L1, +x aft, +z toward terminal.
import { fleet, halfBreadth } from "./fleet.js";
export const aircraft = fleet.map((f) => [
  f.name,
  f.length,
  f.span,
  f.width,
  f.sills[f.nominal],
  f.doors[0][0],
  f.tail,
]);
export const models = [
  // name, response time, travel speed, lift speed, steer rate, cab rate, backlash
  ["Jetway A2-72/111", 0.23, 0.3048, 1.1 / 60, 24, 145 / 60, 0],
  ["Jetway AT2 66/105", 0.46, 27 / 60, 1.09 / 60, 17, 145 / 60, 0.12],
  ["Legacy Hydraulic", 0.78, 0.58, 0.078, 20, 5, 0.32],
  ["Nose Loader", 0.34, 0.36, 0.053, 14, 3, 0.08],
];
export const rad = Math.PI / 180;
// Fit the bumper to the local hull at the target floor height. Use a
// chord across the rubber face, rather than the aircraft centreline.
export const dockAngles = fleet.map((f) => {
  const y = f.sills[f.nominal] - 0.01;
  let angle = 0;
  for (let i = 0; i < 4; i++) {
    const x = 1.39 * Math.cos(angle);
    angle = Math.atan2(halfBreadth(f, x, y) - halfBreadth(f, -x, y), 2 * x);
  }
  return angle / rad;
});
export function start(a = 0, m = 0, preset = fleet[a].nominal) {
  let nose = m === 3;
  return {
    a,
    preset,
    sill: fleet[a].sills[preset],
    m,
    x: nose ? -0.36 : -1.65,
    z: aircraft[a][3] / 2 + 6.8,
    h: aircraft[a][4] + (a < 2 ? 0.46 : -0.42),
    yaw: nose ? -5 : 11,
    steer: 0,
    v: 0,
    lift: 0,
    turn: 0,
    spin: 0,
    time: 0,
    stop: false,
    failed: "",
    seal: 0,
    locked: false,
    phase: "clearance",
    heave: 0,
    wind: null,
    delay: {},
    last: {},
    px: nose ? 0 : m === 1 ? -12.6 : -18,
    pz: aircraft[a][3] / 2 + 24,
  };
}
// Ray from a point in the cab opening along the rotated cab axis.
// The cab is locked within 3 degrees of square before this is called.
export function canopyReach(s, u, v) {
  const f = fleet[s.a],
    angle = s.yaw * rad;
  const y = s.h + v - s.heave - s.sill + aircraft[s.a][4];
  let lo = 1.74,
    hi = 5.6;
  for (let i = 0; i < 16; i++) {
    const d = (lo + hi) / 2;
    const x = s.x + u * Math.cos(angle) + d * Math.sin(angle);
    if (s.z + u * Math.sin(angle) - d * Math.cos(angle) > halfBreadth(f, x, y))
      lo = d;
    else hi = d;
  }
  return hi;
}
export function metrics(s) {
  const f = fleet[s.a],
    sill = s.sill;
  // Check the near face across the full rubber bumper against the same hull as the mesh.
  const center = s.h - s.heave - (sill - aircraft[s.a][4]);
  const height = Math.max(center - 0.09, Math.min(f.center, center + 0.09));
  let angle = s.yaw * rad,
    offset = s.x + 1.85 * Math.sin(angle),
    front = s.z - 1.85 * Math.cos(angle),
    gap = front - halfBreadth(f, offset, height);
  let level = s.h - sill - s.heave + 0.1,
    edge = gap;
  for (let i = -8; i <= 8; i++) {
    const u = (i * 1.39) / 8;
    edge = Math.min(
      edge,
      front +
        u * Math.sin(angle) -
        halfBreadth(f, offset + u * Math.cos(angle), height),
    );
  }
  let aligned =
    Math.abs(offset) < 0.16 &&
    Math.abs(level) < 0.055 &&
    Math.abs(s.yaw - dockAngles[s.a]) < 3;
  return {
    offset,
    gap,
    level,
    edge,
    angle: s.yaw - dockAngles[s.a],
    aligned,
    ready:
      aligned &&
      edge >= -0.001 &&
      edge < 0.0001 &&
      Math.abs(s.v) < 0.025 &&
      Math.abs(s.lift) < 0.012 &&
      Math.abs(s.spin) < 0.45,
  };
}
// Actions are separate from motion so no key repeat can skip a stage.
export function advance(s) {
  if (s.failed || s.stop || windHeld(s) || s.hazard?.phase === "removing")
    return;
  switch (s.phase) {
    case "clearance":
      s.wait = s.m < 2 ? 1.2 : 0;
      s.phase = "drive";
      break;
    case "drive":
      if (metrics(s).ready && !s.contactHeld) {
        s.locked = true;
        s.phase = "level";
        s.v = s.turn = s.lift = s.spin = 0;
      }
      break;
    case "level":
      s.phase = "deploy";
      break;
    case "secure":
      s.phase = "service";
      s.done = true;
      break;
    case "service":
      s.phase = "retract";
      s.done = false;
      break;
    case "withdraw":
      if (
        metrics(s).edge >= 2 &&
        metrics(s).edge <= 3 &&
        Math.abs(s.v) < 0.005 &&
        !s.turn &&
        !s.spin &&
        !s.lift
      ) {
        s.phase = "parked";
        s.done = true;
      }
      break;
  }
}
export function step(s, k, dt) {
  stepWind(s, dt);
  // The hold inhibits the bridge, but moving apron hazards remain live.
  if (windHeld(s) || s.hazard?.phase === "removing") {
    advanceRamp(s, dt);
    return;
  }
  if (s.hazard?.mustRelease) {
    if ([..."wsadrfqe"].some((key) => k[key])) return;
    s.hazard.mustRelease = false;
  }
  move(s, k, dt);
  advanceRamp(s, dt);
}
function move(s, k, dt) {
  if (s.stop || s.failed || s.phase === "clearance" || s.phase === "parked")
    return;
  if (s.wait > 0) {
    s.wait = Math.max(0, s.wait - dt);
    return;
  }
  if (s.locked) {
    if (s.phase === "deploy") {
      s.seal = Math.min(1, s.seal + dt / 3);
      if (s.seal === 1) s.phase = "secure";
    } else if (s.phase === "service") {
      // Follow a gradual simulated 50 mm load change.
      const old = s.heave;
      const direction = s.sill - fleet[s.a].sills[0] < 0.04999 ? 1 : -1;
      s.heave = direction * Math.min(0.05, Math.abs(old) + dt * 0.005);
      // Follow the sensed displacement with a short response lag. This is
      // an exercise parameter, not an OEM tracking or fault threshold.
      s.followed ??= old;
      if (!s.training?.fault) {
        const correction = (s.heave - s.followed) * (1 - Math.exp(-dt / 0.55));
        s.h += correction;
        s.followed += correction;
      }
    } else if (s.phase === "retract") {
      s.seal = Math.max(0, s.seal - dt / 3);
      if (!s.seal) {
        s.phase = "withdraw";
        s.locked = false;
      }
    }
    return;
  }
  const [, lag, speed, rise, steering, rotation, play] = models[s.m];
  const axis = (p, n) => Number(k[p] || 0) - Number(k[n] || 0);
  const fine = k.shift ? 0.23 : 1;
  function motor(key, input, rate, t = lag) {
    if (input && s.last[key] && Math.sign(input) !== s.last[key])
      s.delay[key] = play;
    if (input) s.last[key] = Math.sign(input);
    if (s.delay[key] > 0) {
      s.delay[key] -= dt;
      input = 0;
    }
    s[key] += (input * rate - s[key]) * (1 - Math.exp(-dt / t));
    if (Math.abs(s[key]) < 0.0001) s[key] = 0;
    return s[key] * dt;
  }
  const clamp = (v, l) => Math.min(l, Math.max(-l, v));
  let before = metrics(s);
  let range = s.m === 3 ? 9 : 85;
  s.steer = clamp(
    s.steer + motor("turn", axis("d", "a"), steering * fine, lag * 0.52),
    range,
  );
  let drive = motor(
    "v",
    axis("w", "s"),
    speed * fine * (before.edge < 1 ? 0.36 : 1),
  );
  let dx = drive * Math.sin(s.steer * rad),
    dz = -drive * Math.cos(s.steer * rad);
  let length = Math.hypot(s.x + dx - s.px, s.z + dz - s.pz);
  const [minLength, maxLength] = [
    [19.81, 29.26],
    [17.466, 27.504],
    [19, 29.2],
    [15, 22.75],
  ][s.m];
  s.limit = "";
  if (
    length > maxLength ||
    length < minLength ||
    Math.abs(s.x + dx) > (s.m === 3 ? 0.75 : 5)
  ) {
    s.limit = "Travel limit";
    s.v = 0;
  } else {
    let pivot = Math.atan2(s.x - s.px, s.pz - s.z);
    s.x += dx;
    s.z += dz;
    let change = (Math.atan2(s.x - s.px, s.pz - s.z) - pivot) / rad;
    s.yaw += change;
    s.steer = clamp(s.steer + change, range);
  }
  let yaw = s.yaw + motor("spin", axis("e", "q"), rotation * fine);
  const heading = Math.atan2(s.x - s.px, s.pz - s.z) / rad;
  const [left, right] = [
    [92.5, 32.5],
    [32.5, 92.5],
    [90, 60],
    [12, 12],
  ][s.m];
  s.yaw = Math.max(heading - left, Math.min(heading + right, yaw));
  if (Math.abs(s.yaw - yaw) > 0.000001) {
    s.spin = 0;
    s.limit = "Cab rotation limit";
  }
  let h = s.h + motor("lift", axis("r", "f"), rise * fine);
  if (h < 1.65 || h > 5.65 || Math.abs(h - 3.55) / length > 0.1) {
    s.limit = "Elevation limit";
    s.lift = 0;
  } else s.h = h;
  if (s.time || s.v || s.spin || s.lift || s.turn) s.time += dt;
  let b = metrics(s);
  // Training guard based on Melbourne's 1 m parallel alignment assessment.
  if (
    s.phase === "drive" &&
    (before.edge >= 0.99999 || drive > 0) &&
    b.edge < 1 &&
    (Math.abs(b.level) >= 0.055 || Math.abs(b.angle) >= 3)
  ) {
    s.z += Math.max(0, Math.min(1, before.edge) - b.edge);
    s.v = 0;
    s.limit = "1 m stop · Set height and cab angle";
  } else if (b.edge < 0) {
    if (
      !b.aligned ||
      s.v > 0.105 ||
      Math.abs(s.spin) > 1.2 ||
      Math.abs(s.lift) > 0.025
    )
      s.failed = "Unsafe contact";
    else {
      s.z -= b.edge;
      s.v = Math.min(0, s.v);
    }
  }
  if (s.phase === "drive") {
    s.contactHeld = !!(b.edge < 0.0001 && k.w && !s.failed);
    s.pressTime = s.contactHeld ? (s.pressTime || 0) + dt : 0;
    if (s.training && s.pressTime >= 1.5 && !s.failed) {
      s.failed = "Sustained drive against aircraft";
      s.contactHeld = false;
      s.v = s.turn = s.lift = s.spin = 0;
    }
  }
}
