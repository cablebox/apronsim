// A scripted ramp-control message. Timings compress the exercise and
// do not represent wind limits, braking rates or airport procedures.
const advisorySeconds = 2;
const holdSeconds = 8;

export function setWind(s, enabled) {
  s.wind = enabled
    ? { phase: "advisory", remaining: advisorySeconds }
    : null;
}

export function windHeld(s) {
  return s.wind?.phase === "hold" || s.wind?.phase === "ack";
}

export function acknowledgeWind(s, input) {
  if (
    s.failed ||
    s.wind?.phase !== "ack" ||
    [..."wsadrfqe"].some((key) => input[key])
  )
    return false;

  // Acknowledging the message never clears an emergency stop, a ramp
  // obstruction or a separate requirement to return controls to neutral.
  s.wind.phase = "clear";
  return true;
}

export function stepWind(s, dt) {
  const wind = s.wind;
  if (!wind || s.failed) return;
  if (wind.phase === "advisory") {
    if (
      s.stop ||
      s.wait > 0 ||
      (s.phase !== "drive" && s.phase !== "withdraw") ||
      s.hazard?.phase === "removing" ||
      s.hazard?.mustRelease
    )
      return;
    wind.remaining -= dt;
    if (wind.remaining > 1e-9) return;

    // Suspend all four axes at the last collision-checked position. No
    // residual hydraulic coast or reversal delay may restart the bridge.
    wind.phase = "hold";
    wind.remaining = holdSeconds;
    s.v = s.turn = s.lift = s.spin = 0;
    s.lash = {};
    s.sway = s.swayRate = 0;
    s.limit = "";
  } else if (wind.phase === "hold") {
    wind.remaining -= dt;
    if (wind.remaining <= 1e-9) {
      wind.remaining = 0;
      wind.phase = "ack";
    }
  }
}
