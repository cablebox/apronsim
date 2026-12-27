import { fleet } from "./fleet.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  inch,
  emergencyStop,
  dockAngles,
  step,
  advance,
  metrics,
  aircraft,
  models,
  rad,
} from "./physics.js";
function run(s, k, t) {
  for (let i = 0; i < Math.round(t * 100); i++) step(s, k, 0.01);
}
for (let a in aircraft)
  for (const preset of fleet[a].sills.keys())
    for (let m in models)
      test(
        aircraft[a][0] +
          " at " +
          fleet[a].sills[preset] +
          " m / " +
          models[m][0],
        () => {
          let s = start(+a, +m, preset),
            [, lag, speed, lift, steer, spin] = models[m];
          if (+m === 0) s.campaign = +a;
          advance(s);
          run(s, {}, 1.3);
          function pulse(key, seconds) {
            run(s, { [key]: true }, seconds);
            run(s, {}, lag * 9);
          }
          const target = dockAngles[a] * rad;
          const travel =
            s.z -
            1.85 * Math.cos(target) -
            halfBreadth(fleet[a], 0, aircraft[a][4] - 0.01);
          let heading =
            Math.atan2(-s.x - 1.85 * Math.sin(target), travel) / rad;
          pulse("d", heading / steer);
          let level = metrics(s).level;
          pulse(level > 0 ? "f" : "r", Math.abs(level) / lift);
          // Advance in small pulses and compensate for the tunnel swing
          for (let i = 0; i < 70 && !metrics(s).ready; i++) {
            let b = metrics(s);
            if (Math.abs(b.angle) > 1)
              pulse(b.angle > 0 ? "q" : "e", Math.abs(b.angle) / spin);
            let error = heading - s.steer;
            if (Math.abs(error) > 0.35)
              pulse(error > 0 ? "d" : "a", Math.abs(error) / steer);
            if (b.edge < 0.22) {
              for (
                let j = 0;
                j < 1500 &&
                metrics(s).edge > 2.5 * inch + lag * Math.max(0, s.v - 0.011);
                j++
              )
                step(s, { w: true, shift: true }, 0.01);
              run(s, {}, 2);
              break;
            }
            pulse("w", Math.min(0.4, Math.max(0.01, b.edge - 0.1)) / speed);
          }
          assert.ok(metrics(s).ready, JSON.stringify(metrics(s)));
          advance(s);
          advance(s);
          run(s, {}, 3.2);
          advance(s);
          assert.ok(s.done);
          run(s, {}, 12);
          assert.equal(Math.abs(s.heave), 0.05);
          assert.ok(
            s.sill + s.heave >= fleet[a].sills[0] - 1e-8 &&
              s.sill + s.heave <= fleet[a].sills.at(-1) + 1e-8,
          );
          assert.ok(Math.abs(metrics(s).level) < 0.055);
          if (s.campaign != null) {
            advance(s);
            assert.equal(s.phase, "service");
            s.gateClear = true;
          }
          advance(s);
          run(s, {}, 3.2);
          assert.equal(s.phase, "withdraw");
          for (let i = 0; i < 5000 && metrics(s).edge < 2.2; i++)
            step(s, { s: true }, 0.01);
          run(s, {}, 5);
          advance(s);
          assert.equal(s.phase, "parked");
        },
      );
test("misaligned contact", () => {
  let s = start();
  advance(s);
  // Correct height and angle isolate lateral misalignment.
  s.h = s.sill - 0.1;
  s.yaw = dockAngles[0];
  s.x = 0.34 - 1.85 * Math.sin(s.yaw * rad);
  s.z -= metrics(s).edge - 0.18;
  run(s, { w: true }, 25);
  assert.ok(s.failed);
});
test("emergency stop holds all axes", () => {
  let s = start();
  advance(s);
  s.stop = true;
  let copy = structuredClone(s);
  run(s, { w: true, e: true, r: true }, 4);
  assert.deepEqual(s, copy);
});
test("clearance and one metre guard prevent unaligned approach", () => {
  const s = start();
  run(s, { w: true }, 5);
  assert.equal(s.time, 0);
  advance(s);
  run(s, { w: true }, 25);
  assert.ok(Math.abs(metrics(s).edge - 1) < 0.001);
  assert.ok(!s.failed);
});
test("centred fast strike still fails", () => {
  const s = start();
  advance(s);
  s.wait = 0;
  s.yaw = dockAngles[0];
  s.x = -1.85 * Math.sin(s.yaw * rad);

  s.v = 0.27;
  s.h = aircraft[0][4] - 0.1;
  s.z -= metrics(s).edge - 0.001;
  step(s, { w: true }, 0.01);
  assert.ok(s.failed);
});
test("glass cab stops at published left rotation limit", () => {
  let s = start(0, 1);
  advance(s);
  run(s, { q: true }, 40);
  assert.ok(
    Math.abs(s.yaw - Math.atan2(s.x - s.px, s.pz - s.z) / rad + 32.5) < 1e-6,
  );
});

// Measure actual merged geometry, independently of the configuration values.
// The only excluded geometry is the decorative canvas-textured nameplate.
import { airplane, positionAircraft } from "./scene.js";
import { Box3, Vector3 } from "three/webgpu";
import { canopyReach } from "./physics.js";
import { halfBreadth } from "./fleet.js";
const published = [
  // length, span, nose to L1, tail height, default sill, outline width & height, NLG, wheelbase, track
  [39.47, 35.92, 5.03, 12.3, 2.92, 0.8636, 1.8288, 4.09, 15.6, 5.72],
  [31.68, 26, 5.085, 9.86, 2.59, 0.75, 1.82, 4.13, 11.4, 5.2],
  [62.81, 60.12, 6.3, 17.02, 4.52, 1.283, 2.1, 5.41, 25.83, 9.8],
  [66.8, 64.75, 6.82, 17.26, 5.04, 1.26, 2.16, 4.63, 28.665, 10.6],
];
function near(actual, expected, tolerance = 0.0001) {
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    actual + " vs " + expected,
  );
}
function bounds(group, paint, include) {
  let box = new Box3();
  group.traverse((o) => {
    if (o.material?.color.getHex() !== paint) return;
    let attr = o.geometry.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      let p = new Vector3()
        .fromBufferAttribute(attr, i)
        .applyMatrix4(o.matrixWorld);
      if (include(p)) box.expandByPoint(p);
    }
  });
  assert.ok(!box.isEmpty());
  return box;
}
published.forEach(
  ([length, span, nose, tail, sill, width, height, nlg, base, track], i) => {
    test(fleet[i].name + " mesh and contact surface", () => {
      const model = airplane(i, false);
      const box = new Box3().setFromObject(model, true),
        size = box.getSize(new Vector3());
      near(size.x, length);
      near(size.z, span);
      near(box.max.y, tail);
      near(-box.min.x, nose);
      const gear = model.getObjectByName("gear");
      const front = bounds(gear, 0x171c22, (p) => p.x < 2).getCenter(
        new Vector3(),
      );
      const main = bounds(gear, 0x171c22, (p) => p.x > 2 && p.z > 0).getCenter(
        new Vector3(),
      );
      near(front.x + nose, nlg);
      near(main.x - front.x, base);
      near(main.z * 2, track);
      for (let preset of fleet[i].sills.keys()) {
        let s = start(i, 0, preset);
        positionAircraft(model, s);
        model.updateMatrixWorld(true);
        let door = bounds(model, 0x586571, (p) => p.z > 0 && p.x < 2);
        // The outline has a 26 mm painted stroke.
        near(door.min.y + 0.013, s.sill, 0.004);
        near(door.max.y - 0.013, s.sill + height, 0.004);
        near(door.max.x - 0.013, width / 2, 0.004);
        near(door.min.x + 0.013, -width / 2, 0.004);
        near(new Box3().setFromObject(gear, true).min.y, 0);
        s.h = s.sill - 0.1;
        s.yaw = dockAngles[i];
        s.x = -1.85 * Math.sin(s.yaw * rad);
        s.z -= metrics(s).edge - 2.5 * inch;
        assert.ok(metrics(s).ready);
        for (let u of [-1.365, 0, 1.365]) {
          let v = height + 0.24,
            d = canopyReach(s, u, v);
          const angle = s.yaw * rad;
          near(
            s.z + u * Math.sin(angle) - d * Math.cos(angle),
            halfBreadth(
              fleet[i],
              s.x + u * Math.cos(angle) + d * Math.sin(angle),
              sill - 0.1 + v,
            ),
          );
        }
      }
      model.removeFromParent();
    });
  },
);

import { setDrill, requestRamp } from "./hazards.js";
import { replay } from "./replay.js";
for (const kind of ["tug", "pushback", "cart", "cone", "crossing"]) {
  test("Unattended drive reaches " + kind, () => {
    let s = start();
    setDrill(s, kind);
    advance(s);
    run(s, { w: true }, 23);
    assert.match(s.failed, /Wheel carriage/);
    assert.equal(s.v, 0);
  });
  test("Call ramp while stopped clears " + kind, () => {
    let s = start();
    setDrill(s, kind);
    advance(s);
    run(s, { w: true }, 4);
    assert.equal(requestRamp(s), false);
    run(s, {}, 3);
    assert.ok(requestRamp(s));
    const z = s.z;
    run(s, { w: true }, 3);
    assert.equal(s.z, z);
    run(s, {}, 4);
    assert.equal(s.hazard.phase, "clear");
    run(s, { w: true }, 12);
    assert.ok(s.z < z);
    assert.equal(s.failed, "");
  });
}
test("Joystick deflection scales rate and does not retrigger backlash", () => {
  const s = start(0, 2);
  advance(s);
  run(s, { d: 0.3 }, 1);
  run(s, { d: 0.4 }, 1);
  assert.ok(s.steer > 9 && s.steer < 15);
  assert.ok(s.lash.turn.held);
});
for (let i = 0; i < 4; i++)
  test("Filmed operator run " + i, () => {
    const last = replay(i, [0, 2, 2, 1][i], i < 2 ? "success" : "failure").at(
      -1,
    ).s;
    if (i < 2) assert.ok(last.done);
    else assert.equal(last.failed, "Unsafe contact");
  });

for (const [id, f] of fleet.entries()) {
  test(f.name + " nose has no extra bulges or pinches", () => {
    const rows = f.profile.filter((row) => row[0] < 6);
    near(rows[0][1], rows[0][2]);
    near(rows[0][3], 0);
    for (let i = 1; i < rows.length; i++) {
      const [x, high, low, r] = rows[i],
        prev = rows[i - 1];
      assert.ok(
        x > prev[0] && high >= prev[1] && low <= prev[2] && r >= prev[3],
      );
      near(halfBreadth(f, x, (high + low) / 2), r);
    }
    near(rows.at(-1)[3], f.width / 2);
    const a = dockAngles[id] * rad,
      dx = 1.39 * Math.cos(a),
      y = f.sills[f.nominal] - 0.01;
    near(
      halfBreadth(f, dx, y) - halfBreadth(f, -dx, y),
      2.78 * Math.sin(a),
      0.001,
    );
  });
}
test("737 MAX radome and windshield follow Boeing p.26 side and plan silhouettes", () => {
  // Check stations between loft control points. Allow for line thickness
  // and vertical registration to the selected load condition.
  const f = fleet[0];
  for (const [station, top, base, width] of [
    [0.57, 3.41, 2.26, 0.54],
    [1.23, 3.68, 2.0, 0.78],
    [1.72, 4.02, 1.82, 0.94],
    [2.83, 4.67, 1.54, 1.27],
    [4.68, 5.16, 1.4, 1.66],
  ]) {
    const row = f.profile.find(([x]) => x + f.doors[0][0] >= station);
    near(row[1], top, 0.1);
    near(row[2], base, 0.1);
    near(row[3], width, 0.08);
  }
});

import { cockpit } from "./flight-deck.js";
for (const [id, f] of fleet.entries()) {
  test(f.name + " flight deck panes wrap around the center post", () => {
    const parts = new Map();
    const helpers = {
      mesh(parent, geometry) {
        const part = { geometry };
        parts.set(geometry, part);
        return part;
      },
      beam() {},
    };
    for (const side of [1, -1])
      cockpit(
        null,
        id,
        f,
        side,
        false,
        helpers,
        f.profile.filter(([x]) => x <= 8),
        96,
        null,
      );
    const byName = new Map(
      [...parts.values()].map((p) => [p.name, p.geometry]),
    );
    const count = [3, 2, 2, 3][id];
    assert.equal(byName.size, 2 * (count + 1));
    for (const key of [
      "Flight deck shell",
      ...Array.from({ length: count }, (_, i) => "Windshield @ " + i),
    ]) {
      const part = (side) =>
        byName.get(
          key.includes("@") ? key.replace("@", side) : key + " " + side,
        );
      const port = part(1).attributes,
        star = part(-1).attributes;
      for (const attr of ["position", "normal"]) {
        const a = port[attr],
          b = star[attr];
        assert.equal(a.count, b.count);
        for (let j = 0; j < a.count; j += 5) {
          near(a.getX(j), b.getX(j));
          near(a.getY(j), b.getY(j));
          near(a.getZ(j), -b.getZ(j));
        }
      }
      if (key === "Windshield @ 0") {
        const zs = Array.from({ length: port.position.count }, (_, j) =>
          port.position.getZ(j),
        );
        assert.ok(Math.min(...zs) > 0 && Math.min(...zs) < 0.08);
        assert.ok(Math.max(...zs) > 0.7);
      }
    }
  });
}

import { hazardModel } from "./hazard-models.js";
import { equipment } from "./equipment.js";
import { advanceRamp } from "./hazards.js";
for (const [kind, spec] of Object.entries(equipment)) {
  test(kind + " mesh matches the drill clearance envelope", () => {
    const bounds = new Box3().setFromObject(hazardModel(kind));
    const size = bounds.getSize(new Vector3());
    for (const [actual, expected] of [
      [bounds.min.y, 0],
      [size.x, spec.length],
      [size.y, spec.height],
      [size.z, spec.width],
    ])
      assert.ok(
        Math.abs(actual - expected) < 0.0001,
        actual + " vs " + expected,
      );
    assert.ok(Math.abs(bounds.max.x + bounds.min.x) < 0.0001);
    for (let a = 0; a < fleet.length; a++) {
      const s = start(a, 0, 0);
      setDrill(s, kind);
      assert.ok(requestRamp(s));
      for (let i = 0; i < 360; i++) step(s, {}, 1 / 60);
      assert.equal(s.failed, "");
      assert.equal(s.hazard.phase, "clear");
    }
  });
}
test("Low E175 cab contacts pushback before the wheels touch", () => {
  const s = start(1, 0, 0);
  setDrill(s, "pushback");
  s.h = 2.45;
  advanceRamp(s, 1 / 60);
  assert.equal(s.failed, "");
  s.h = 2.4;
  advanceRamp(s, 1 / 60);
  assert.match(s.failed, /Cab underside/);
});
test("Carriage collision remains active while a tug exits", () => {
  const s = start();
  setDrill(s, "tug");
  s.steer = 30;
  s.hazard.x = s.x - 3.8;
  s.hazard.z = s.z;
  assert.ok(requestRamp(s));
  run(s, {}, 1.4);
  assert.equal(s.failed, "");
  run(s, {}, 1);
  assert.match(s.failed, /Wheel carriage/);
});

function atGap() {
  const s = start();
  advance(s);
  s.wait = 0;
  s.yaw = dockAngles[0];
  s.h = s.sill - 0.1;
  s.x = -1.85 * Math.sin(s.yaw * rad);
  s.z -= metrics(s).edge - 2.5 * inch;
  return s;
}
test("Only the inclusive 2–3 inch band enables auto-level", () => {
  for (const inches of [0, 1.99, 2, 2.5, 3, 3.01, 4]) {
    const s = atGap();
    s.z += inches * inch - metrics(s).edge;
    advance(s);
    assert.equal(s.locked, inches >= 2 && inches <= 3);
  }
});
test("A moving bridge cannot lock while crossing the target", () => {
  for (const key of ["v", "turn", "spin", "lift"]) {
    const s = atGap();
    s[key] = 0.001;
    advance(s);
    assert.equal(s.phase, "drive");
  }
});
test("Even a gentle touch fails in quick and full practice", () => {
  for (const training of [false, true]) {
    const s = atGap();
    if (training) s.training = {};
    run(s, { w: true, shift: true }, 4);
    assert.equal(s.failed, "Unsafe contact");
    assert.equal(s.v, 0);
  }
});
test("A short positive gap can be corrected by backing away", () => {
  const s = atGap();
  s.z -= inch;
  run(s, { s: true, shift: true }, 1);
  run(s, {}, 1);
  assert.equal(s.failed, "");
  assert.ok(metrics(s).ready);
});
test("Adjusting out of alignment inside one metre inhibits further approach", () => {
  const s = atGap();
  s.z += 0.55;
  run(s, {}, 0.05);
  s.h += 0.08;
  const gap = metrics(s).edge;
  run(s, { w: true }, 2);
  assert.ok(metrics(s).edge >= gap - 0.00001);
  assert.equal(s.v, 0);
  assert.equal(s.failed, "");
});
test("Service tracking responds with lag and E-stop holds the cab", () => {
  const s = atGap();
  s.phase = "service";
  s.locked = true;
  const startH = s.h;
  run(s, {}, 1);
  assert.ok(Math.abs(s.h - startH) < Math.abs(s.heave));
  assert.notEqual(s.h, startH);
  s.stop = true;
  const held = s.h;
  run(s, {}, 2);
  assert.equal(s.h, held);
});

function enabledBridge(m) {
  const s = start(0, m);
  advance(s);
  run(s, {}, 1.3);
  return s;
}
test("Legacy travel takes up slack, breaks free, then settles under load", () => {
  const s = enabledBridge(2);
  const z = s.z;
  run(s, { w: true }, 0.15);
  assert.equal(s.z, z);
  run(s, { w: true }, 0.1);
  const surge = s.v;
  assert.ok(surge > 0.25 && s.sway > 0);
  run(s, { w: true }, 0.2);
  assert.ok(s.v < surge - 0.03);
  run(s, { w: 0.75 }, 1);
  assert.equal(s.engagement, 1);
  run(s, {}, 5);
  assert.equal(s.v, 0);
  assert.equal(s.sway, 0);
});
test("Reversed travel only crosses the remaining slack under power", () => {
  const s = enabledBridge(2);
  run(s, { w: true }, 1);
  run(s, {}, 5);
  const z = s.z;
  run(s, { s: true }, 0.12);
  run(s, {}, 2);
  run(s, { s: true }, 0.19);
  assert.equal(s.z, z);
  run(s, { s: true }, 0.04);
  assert.ok(s.z > z);
  assert.equal(s.engagement, 2);
});
test("Creep scales engagement and emergency stop leaves no stored motion", () => {
  for (let m = 0; m < models.length; m++) {
    const s = enabledBridge(m),
      slow = structuredClone(s);
    run(s, { w: true }, 0.24);
    run(slow, { w: true, shift: true }, 0.24);
    assert.ok(s.v > 0 && Math.abs(slow.v / s.v - 0.23) < 0.001);
    s.stop = true;
    s.v = 0;
    const z = s.z;
    run(s, { w: true }, 0.5);
    s.stop = false;
    run(s, {}, 1);
    assert.equal(s.z, z);
  }
});

test("Deliberate joystick jam and normal steering release", () => {
  for (const choice of ["jam", "clear", "random"]) {
    const s = enabledBridge(0);
    setDrill(s, choice, () => 0.1);
    run(s, { a: true }, 0.55);
    run(s, {}, 1.5);
    if (choice === "jam") {
      assert.ok(s.turn < -20 && s.jam.direction.steer === -1);
      emergencyStop(s);
      const angle = s.steer;
      run(s, { d: true, w: true }, 1);
      assert.equal(s.steer, angle);
      assert.equal(s.turn, 0);
      assert.equal(s.v, 0);
    } else assert.equal(s.turn, 0);
  }
});
test("A bumper corner touching the hull fails even when the middle is clear", () => {
  const s = atGap();
  s.yaw += 2.5;
  s.z -= metrics(s).edge;
  assert.ok(metrics(s).gap > 0);
  step(s, {}, 0.01);
  assert.equal(s.failed, "Unsafe contact");
});

function randomStand(s, ...draws) {
  setDrill(s, "random", () => {
    assert.ok(draws.length);
    return draws.shift();
  });
}
test("Random rolls once per run, independently of the obstruction", () => {
  const s = enabledBridge(0);
  randomStand(s, 0.4, 0.02);
  assert.equal(s.jam, null);
  assert.equal(s.hazard.kind, "tug");
  randomStand(s, 0.4, 0.019, 0.8, 0);
  assert.ok(s.jam);
  assert.equal(s.hazard.kind, "tug");
});
test("Random joystick failure captures either axis and diagonals, including partial deflection", () => {
  for (const steer of [-0.6, 0, 0.6])
    for (const travel of [-0.7, 0, 0.7]) {
      const s = enabledBridge(0);
      randomStand(s, 0, 0, 0.9, 0);
      run(s, {}, 3);
      assert.ok(!s.jam.direction);
      run(
        s,
        {
          a: Math.max(0, -steer),
          d: Math.max(0, steer),
          w: Math.max(0, travel),
          s: Math.max(0, -travel),
        },
        0.6,
      );
      if (!steer && !travel) {
        assert.ok(!s.jam.direction);
        continue;
      }
      assert.deepEqual(s.jam.direction, { steer, travel });
      run(s, { s: true, a: true }, 0.5);
      assert.equal(Math.sign(s.turn), Math.sign(steer));
      assert.equal(Math.sign(s.v), Math.sign(travel));
      emergencyStop(s);
      const { x, z, steer: angle } = s;
      run(s, { w: true }, 2);
      assert.deepEqual([s.x, s.z, s.steer], [x, z, angle]);
    }
});
test("A random forward jam can run through the target unless E-stop intervenes", () => {
  const s = atGap();
  s.z += 0.15;
  randomStand(s, 0, 0, 0.1, 0);
  run(s, { w: true, shift: true }, 0.4);
  assert.ok(!s.jam.direction);
  run(s, { w: true, shift: true }, 1.5);
  assert.equal(s.jam.direction.travel, 1);
  const stopped = structuredClone(s);
  emergencyStop(stopped);
  run(stopped, {}, 10);
  assert.equal(stopped.failed, "");
  assert.ok(metrics(stopped).edge > 0);
  run(s, { shift: true }, 10);
  assert.equal(s.failed, "Unsafe contact");
});
import { gaugeText, speedText, feet } from "./units.js";
test("Imperial instruments retain the close-range precision and sign", () => {
  assert.equal(gaugeText(2.5 * inch, 0), "2.50 in");
  assert.equal(gaugeText(0.6096, 0), "2.00 ft");
  assert.equal(gaugeText(-inch, 1), "-1.0 in");
  assert.equal(gaugeText(0.1016, 2), "+4.0 in");
  assert.equal(speedText(0.3048), "1.00 ft/s");
  assert.equal(feet(22.3), "73.16");
});
