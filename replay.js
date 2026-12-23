import { advance, metrics, step, start, inch, models } from "./physics.js";

// Each row is a sequence of held controls, in 100 ms ticks from drive enable.
// Steer right at t=0. Signed cab ticks use E (+) or Q (−) to account for
// the local hull slope and pivot swing. Return the wheels to straight with A.
// A zero creep distance intentionally leaves W at full travel through impact.
const runs = [
  // aircraft, model, result, D, cab ticks, lift, lift ticks, W start, A start, A ticks, creep at (m)
  [0, 0, "success", 9, 5, "f", 305, 145, 279, 7, 0.24],
  [1, 2, "success", 12, -10, "f", 72, 13, 82, 13, 0.48],
  [2, 2, "failure", 10, 8, "r", 41, 13, 85, 11, 0],
  [3, 1, "failure", 9, 12, "r", 176, 85, 171, 8, 0.21],
];

export function replay(a, m, scenario) {
  const plan = runs.find(
    ([i, j, result]) => i === a && j === m && result === scenario,
  );
  if (!plan) throw new RangeError("Unsupported replay");
  const [, , , right, rotate, lift, liftTime, drive, straighten, left, creep] =
    plan;
  const s = start(a, m);
  const frames = [];

  function hold(count, keys, caption) {
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < 10; j++) step(s, keys, 0.01);
      frames.push(structuredClone({ s, keys, caption }));
    }
  }
  hold(6, {}, "Check the path and confirm clearance");
  advance(s);
  while (s.wait > 0) hold(1, {}, "Wait for the drive warning to clear");

  let released = false;
  for (let t = 0; t < 600 && !s.failed && !metrics(s).ready; t++) {
    const { edge } = metrics(s);
    const keys = {};
    if (t < right) keys.d = true;
    if (t < Math.abs(rotate)) keys[rotate > 0 ? "e" : "q"] = true;
    if (t < liftTime) keys[lift] = true;
    if (
      scenario === "success" &&
      edge <= 2.5 * inch + models[m][1] * Math.max(0, s.v - 0.011)
    )
      released = true;
    if (t >= drive && !released) keys.w = true;
    if (t >= straighten && t < straighten + left) keys.a = true;
    if (edge < creep) keys.shift = true;

    let caption;
    if (t < drive)
      caption =
        lift === "f"
          ? "Lower the cab to the L1 sill target"
          : "Raise the cab to the L1 sill target";
    else if (t < straighten) caption = "Approach the forward left door";
    else if (edge > 1) caption = "Straighten the wheels";
    else if (!creep) caption = "No creep input • Closing too fast";
    else if (scenario === "failure")
      caption = "Cab left of the door centerline";
    else
      caption = keys.shift
        ? "Creep toward a 2–3 inch gap"
        : "Check alignment and leave a gap";
    hold(
      1,
      keys,
      released ? "Controls neutral · Let the bridge settle" : caption,
    );
  }

  if (s.failed) {
    if (scenario !== "failure") throw new Error("Unexpected contact failure");
    const cause = metrics(s).aligned ? "Excess speed" : "Lateral misalignment";
    hold(18, {}, cause + " • Unsafe contact");
  } else {
    if (scenario !== "success" || !metrics(s).ready)
      throw new Error("Unexpected approach result");
    hold(5, {}, "Stopped · 2–3 inch gap");
    advance(s);
    hold(7, {}, "Auto-level engaged");
    advance(s);
    hold(31, {}, "Deploy the canopy");
    if (s.phase !== "secure") throw new Error("Canopy deployment incomplete");
    hold(5, {}, "Inspect the seal");
    advance(s);
    hold(13, {}, "Docked at L1 • Auto-level active");
  }
  return frames;
}
