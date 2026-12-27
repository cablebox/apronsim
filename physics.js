import { inch } from "./units.js";
export { inch } from "./units.js";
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
  ["Jetway A2-72/111", 0.23, 0.3048, 1.1 / 60, 24, 145 / 60, 0.09],
  ["Jetway AT2 66/105", 0.46, 27 / 60, 1.09 / 60, 17, 145 / 60, 0.18],
  ["Legacy Hydraulic", 0.78, 0.58, 0.078, 20, 5, 0.32],
  ["Nose Loader", 0.34, 0.36, 0.053, 14, 3, 0.14],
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
    lash: {},
    engagement: 0,
    sway: 0,
    swayRate: 0,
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
// Local no-contact SOP. Use the nearest point along the bumper, not its midpoint.

export const minGap = 2 * inch,
  maxGap = 3 * inch;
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
  const inBand = edge >= minGap - 1e-9 && edge <= maxGap + 1e-9;
  return {
    offset,
    gap,
    level,
    edge,
    inBand,
    angle: s.yaw - dockAngles[s.a],
    aligned,
    ready:
      aligned && inBand && !s.v && !s.turn && !s.lift && !s.spin && !s.failed,
  };
}
// Actions are separate from motion so no key repeat can skip a stage.
export function advance(s) {
  if (
    s.jam?.direction ||
    s.failed ||
    s.stop ||
    windHeld(s) ||
    s.hazard?.phase === "removing"
  )
    return;
  switch (s.phase) {
    case "clearance":
      s.wait = s.m < 2 ? 1.2 : 0;
      s.phase = "drive";
      break;
    case "drive":
      if (metrics(s).ready) {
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
      if (s.campaign != null && !s.gateClear) return;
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
// Signed clearance is measured in seconds of full motor travel from
// one loaded face to the other. These wear profiles are simulation values.
function takeUp(s, key, input, rate, lag, play, dt) {
  const drive = key === "v";
  const sign = Math.sign(input);
  const half = play / 2;
  // Travel starts centered. The other axes begin with the load seated.
  const gear = (s.lash[key] ??= {
    position: drive ? 0 : null,
    pulse: 0,
    surge: 0,
  });
  let target = input * rate;
  let loadedTime = dt;
  if (sign) {
    gear.position ??= sign * half;
    const remaining = half - sign * gear.position;
    if (remaining > 0) {
      const moved = dt * Math.sqrt(Math.abs(input));
      gear.position = sign * (half - Math.max(0, remaining - moved));
      gear.free = true;
      loadedTime = dt * Math.max(0, 1 - remaining / moved);
      if (loadedTime < 1e-9) target = 0;
    }
    if (target && (gear.free || (drive && !gear.held && !s[key]))) {
      // Release stored torque as the driven face seats. The pulse rises
      // faster than it decays, separately from the main motor response.
      gear.pulse = target * (0.32 + play) * (drive ? 1 : 0.36);
      gear.free = false;
      if (drive) s.engagement++;
    }
  }
  gear.held = !!target;
  // A limit, E-stop or contact can clamp the output between steps.
  if (!s[key]) gear.surge = 0;
  const base = s[key] - gear.surge;
  const kick = target ? gear.pulse * (1 - Math.exp(-loadedTime / 0.032)) : 0;
  gear.pulse = target ? gear.pulse - kick : 0;
  gear.surge = gear.surge * Math.exp(-dt / 0.145) + kick;
  s[key] =
    base * Math.exp(-dt / lag) +
    target * (1 - Math.exp(-loadedTime / lag)) +
    gear.surge;
  // Spring brake grabs the last bit of roll after releasing travel.
  const stopSpeed = drive && !input ? 0.011 : 0.0001;
  if (Math.abs(s[key]) < stopSpeed) s[key] = 0;
  return s[key] * dt;
}

export function emergencyStop(s) {
  s.stop = true;
  s.v = s.lift = s.turn = s.spin = 0;
  s.lash = {};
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
  const previous = s.v;
  move(s, k, dt);
  // Damped fore-aft cab flex, driven by actual acceleration only.
  s.swayRate += (s.v - previous) * 0.55 - (18 * s.swayRate + 270 * s.sway) * dt;
  s.sway += s.swayRate * dt;
  if (Math.abs(s.sway) + Math.abs(s.swayRate) < 0.00001)
    s.sway = s.swayRate = 0;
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
    return takeUp(s, key, input, rate, t, play, dt);
  }
  const clamp = (v, l) => Math.min(l, Math.max(-l, v));
  let before = metrics(s);
  let steer = axis("d", "a"),
    travel = axis("w", "s");
  const jam = s.jam;
  if (jam && !jam.direction) {
    const active = !!(steer || travel);
    if (jam.drill) {
      // In the deliberate exercise hold the same direction for half a second.
      const sign = Math.sign(steer) + 3 * Math.sign(travel);
      jam.held = !active ? 0 : sign === jam.sign ? jam.held + dt : dt;
      jam.sign = sign;
      if (jam.held >= 0.5) jam.direction = { steer, travel };
    } else if (active) {
      if (jam.edge !== undefined) {
        if (s.phase === "drive" && before.edge <= jam.edge)
          jam.direction = { steer, travel };
      } else {
        jam.remaining -= dt;
        if (jam.remaining <= 0) jam.direction = { steer, travel };
      }
    }
  }
  if (jam?.direction) ({ steer, travel } = jam.direction);
  let range = s.m === 3 ? 9 : 85;
  s.steer = clamp(
    s.steer + motor("turn", steer, steering * fine, lag * 0.52),
    range,
  );
  let drive = motor("v", travel, speed * fine * (before.edge < 1 ? 0.36 : 1));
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
    s.limit = "3.28 ft stop · Set height and cab angle";
  }
  // Check after the alignment guard, including contact from cab rotation.
  if (metrics(s).edge <= 1e-9) {
    s.failed = "Unsafe contact";
    s.v = s.turn = s.lift = s.spin = 0;
  }
}
