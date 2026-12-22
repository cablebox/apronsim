// SI units. Aircraft origin at L1, +x aft, +z toward terminal.
export const aircraft = [
  ["737 MAX 8", 39.52, 35.92, 3.76, 2.68, 3.65, 12.3],
  ["E175", 31.68, 26, 3.01, 2.02, 3.25, 9.73],
  ["787-9", 62.81, 60.12, 5.77, 4.85, 5.5, 17.02],
  ["A350-900", 66.8, 64.75, 5.96, 5.02, 5.8, 17.05],
];
export const models = [
  // name, response time, travel speed, lift speed, steer rate, cab rate, backlash
  ["Jetway A2-72/111", 0.23, 0.3048, 1.1 / 60, 24, 145 / 60, 0],
  ["Jetway AT2 66/105", 0.46, 27 / 60, 1.09 / 60, 17, 145 / 60, 0.12],
  ["Legacy Hydraulic", 0.78, 0.58, 0.078, 20, 5, 0.32],
  ["Nose Loader", 0.34, 0.36, 0.053, 14, 3, 0.08],
];
export const rad = Math.PI / 180;
export function start(a = 0, m = 0) {
  let nose = m === 3;
  return {
    a,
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
    delay: {},
    last: {},
    px: nose ? 0 : m === 1 ? -12.6 : -18,
    pz: aircraft[a][3] / 2 + 24,
  };
}
export function metrics(s) {
  let [, , , width, sill] = aircraft[s.a],
    r = width / 2;
  let angle = s.yaw * rad,
    offset = s.x + 1.85 * Math.sin(angle),
    gap = s.z - 1.85 * Math.cos(angle) - r;
  let level = s.h - sill - s.heave + 0.1,
    edge = gap - 1.38 * Math.abs(Math.sin(angle));
  let aligned =
    Math.abs(offset) < 0.16 && Math.abs(level) < 0.055 && Math.abs(s.yaw) < 3;
  return {
    offset,
    gap,
    level,
    edge,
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
  if (s.failed || s.stop) return;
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
      s.phase = "retract";
      s.done = false;
      break;
    case "withdraw":
      if (
        metrics(s).edge >= 2 &&
        metrics(s).edge <= 3 &&
        Math.abs(s.v) < 0.005
      ) {
        s.phase = "parked";
        s.done = true;
      }
      break;
  }
}
export function step(s, k, dt) {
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
      s.heave = Math.max(-0.05, old - dt * 0.005);
      s.h += s.heave - old;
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
  const axis = (p, n) => +!!k[p] - !!k[n];
  const fine = k.shift ? 0.23 : 1;
  function motor(key, input, rate, t = lag) {
    if (input && s.last[key] && input !== s.last[key]) s.delay[key] = play;
    if (input) s.last[key] = input;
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
    before.edge >= 0.99999 &&
    b.edge < 1 &&
    (Math.abs(b.level) >= 0.055 || Math.abs(s.yaw) >= 3)
  ) {
    s.z += 1 - b.edge;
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
}
