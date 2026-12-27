import { models } from "./physics.js";
import { windHeld } from "./wind.js";

// One graph per audio context. All sources feed the caller's mute/pause fader.
// These are illustrative machine sounds, not recordings of OEM warning signals.
export function createSound(context, outputNode) {
  const mix = context.createDynamicsCompressor();
  mix.threshold.value = -17;
  mix.ratio.value = 6;
  mix.knee.value = 8;
  mix.connect(outputNode);
  const rate = context.sampleRate;
  const noise = context.createBuffer(2, rate * 6, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = noise.getChannelData(channel);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  // Keep phases continuous through changes of load, including coast-down.
  function voice(source, pitch, response) {
    const volume = context.createGain();
    volume.gain.value = 0;
    source.connect(volume).connect(mix);
    return (hz, level) => {
      const now = context.currentTime;
      pitch.setTargetAtTime(hz, now, response);
      volume.gain.setTargetAtTime(level, now, response);
    };
  }

  function band(q, response = 0.08) {
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = q;
    source.connect(filter);
    source.start(0, Math.random() * noise.duration);
    return voice(filter, filter.frequency, response);
  }

  // Shaft harmonics and the higher gear-mesh whine share the same speed.
  // A small detune fluctuation keeps the unloaded motor from sounding static.
  function motor(partials, wobble) {
    const rotor = context.createOscillator();
    rotor.setPeriodicWave(
      context.createPeriodicWave(
        new Float32Array(partials.length + 1),
        Float32Array.from([0, ...partials]),
      ),
    );
    const lfo = context.createOscillator();
    const depth = context.createGain();
    lfo.frequency.value = wobble;
    depth.gain.value = 7;
    lfo.connect(depth).connect(rotor.detune);
    lfo.start();
    rotor.start();
    return voice(rotor, rotor.frequency, 0.065);
  }

  const stand = band(0.8, 0.55),
    rain = band(0.65, 0.4);
  const generator = motor([0.5, 1, 0.3, 0.15, 0, 0.1], 0.69);
  const traction = motor([1, 0.6, 0.19, 0.1, 0, 0, 0.16, 0.23], 4.3);
  const tread = band(1.1);
  const pump = motor([0.48, 0.23, 0.05, 0, 0.2, 0.54, 0.13], 6.2);
  const flow = band(2.1);
  const canopy = motor([0.3, 0.8, 0.11, 0.23, 0.07], 3.6);
  const folds = band(0.9);

  // Render short impacts once. Each resonance decays independently.
  function strike(seconds, modes, impact = 0, sustain = 0) {
    const clip = context.createBuffer(1, Math.ceil(seconds * rate), rate);
    const data = clip.getChannelData(0);
    let tap = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      tap = tap * 0.72 + (Math.random() - 0.5);
      let sample = tap * impact * Math.exp(-t / 0.012);
      for (const [hz, level, decay] of modes)
        sample +=
          level *
          Math.sin(2 * Math.PI * hz * t) *
          Math.exp(-Math.max(0, t - sustain) / decay);
      data[i] = sample * Math.min(1, t * 350, (seconds - t) * 80);
    }
    return (pitch = 1, delay = 0) => {
      const source = context.createBufferSource();
      source.buffer = clip;
      source.playbackRate.value = pitch;
      source.connect(mix);
      source.start(context.currentTime + delay);
    };
  }

  const relay = strike(
    0.15,
    [
      [310, 0.045, 0.018],
      [1160, 0.021, 0.011],
    ],
    0.08,
  );
  const brake = strike(
    0.4,
    [
      [94, 0.084, 0.062],
      [177, 0.04, 0.039],
      [435, 0.017, 0.026],
    ],
    0.05,
  );
  const coupling = strike(
    0.32,
    [
      [68, 0.11, 0.068],
      [138, 0.055, 0.042],
      [386, 0.022, 0.025],
    ],
    0.065,
  );
  const clang = strike(
    0.78,
    [
      [292, 0.095, 0.15],
      [656, 0.056, 0.24],
      [1364, 0.048, 0.16],
      [2987, 0.025, 0.115],
    ],
    0.17,
  );
  const pop = strike(
    0.12,
    [
      [89, 0.14, 0.025],
      [2350, 0.06, 0.012],
    ],
    0.42,
  );
  const bell = strike(
    0.96,
    [
      [748, 0.04, 0.23],
      [1214, 0.023, 0.13],
      [2010, 0.012, 0.08],
      [3013, 0.006, 0.06],
    ],
    0.027,
  );
  const buzzer = strike(
    0.19,
    [
      [858, 0.039, 0.012],
      [888, 0.018, 0.012],
      [1716, 0.009, 0.012],
    ],
    0,
    0.118,
  );

  let previous,
    nextCue = 0;
  function update(s, input = {}) {
    const now = context.currentTime;
    const prev = previous?.run === s ? previous : null;
    const [, , speed, rise, steering, rotation] = models[s.m];
    const fault = s.story?.fault;
    if (fault === "fuse" && prev?.fault !== fault) pop();
    const landed =
      fault &&
      fault !== "fuse" &&
      s.story.age >= Math.sqrt((2 * (s.h - 0.825)) / 9.81);
    if (landed && !prev?.landed) {
      clang(fault === "tray" ? 0.72 : 1.2);
      clang(1.42, 0.13);
      relay(0.83, 0.38);
    }
    const hold = windHeld(s);
    const off = s.stop || s.failed || hold || s.hazard?.phase === "removing";
    const manual = !off && !s.locked && !(s.wait > 0);
    const home =
      !off && s.training?.stage === "home"
        ? Math.sin(Math.PI * s.training.home)
        : 0;
    const travel = manual ? Math.abs(s.v) / speed + home : 0;
    const turn = manual ? Math.abs(s.turn) / steering : 0;
    const spin = manual ? Math.abs(s.spin) / rotation : 0;
    const tracking =
      !off &&
      s.phase === "service" &&
      prev?.phase === "service" &&
      !s.training?.fault
        ? Math.min(
            0.35,
            Math.abs(s.h - prev.height) /
              (rise * Math.max(0.01, now - prev.time)),
          )
        : 0;
    const lift = manual ? Math.abs(s.lift) / rise : tracking;
    const hydraulic = Math.max(turn, lift, spin);
    const seal = !off && (s.phase === "deploy" || s.phase === "retract");
    const moving = Math.max(travel, hydraulic) > 0.018;
    const powered = !off && s.phase !== "clearance" && s.phase !== "parked";
    const load = Math.max(travel, hydraulic, seal ? 0.45 : 0);
    const driving = manual && (input.w || input.s) && travel > 0;

    stand(205, (hold ? 0.19 : 0.088) * (1 - 0.35 * s.seal));
    rain(2150, s.weather === "rain" ? 0.045 : 0);
    generator(59.8 - load * 1.2, powered ? 0.009 + 0.009 * load : 0);
    traction(50 + 107 * travel, (driving ? 0.045 : 0.033) * Math.sqrt(travel));
    tread(140 + 220 * travel, 0.18 * Math.sqrt(travel));
    pump(92 + 44 * lift + 23 * turn + 8 * spin, 0.033 * Math.sqrt(hydraulic));
    flow(
      630 + 860 * turn + 460 * lift + 180 * spin,
      0.091 * Math.sqrt(hydraulic),
    );
    canopy(s.phase === "retract" ? 191 : 168, seal ? 0.026 : 0);
    folds(940, seal ? 0.049 + 0.015 * Math.cos(s.seal * 38) : 0);

    if (prev) {
      if (manual && s.engagement !== prev.engagement && s.v)
        coupling(1.1 - models[s.m][6]);
      if ((s.failed && !prev.failed) || (off && !prev.off)) brake(0.81);
      else if (
        seal !== prev.seal ||
        moving !== prev.moving ||
        powered !== prev.powered
      ) {
        if (moving || seal || (powered && !prev.powered)) relay();
        else brake();
      }
    }

    const cue = s.training?.fault
      ? "fault"
      : s.jam?.direction && !off
        ? "jam"
        : powered && s.wait > 0
          ? "warning"
          : travel > 0.025
            ? "travel"
            : "";
    if (cue && (cue !== prev?.cue || now >= nextCue)) {
      if (cue === "fault") {
        buzzer();
        buzzer(1, 0.23);
        nextCue = now + 1.35;
      } else if (cue === "jam") {
        buzzer(0.86);
        nextCue = now + 0.38;
      } else {
        bell();
        nextCue = now + (cue === "warning" ? 0.58 : 1.8);
      }
    }
    previous = {
      fault,
      landed,
      run: s,
      engagement: s.engagement,
      time: now,
      phase: s.phase,
      height: s.h,
      cue,
      moving,
      seal,
      powered,
      off,

      failed: s.failed,
    };
  }
  return { update };
}
