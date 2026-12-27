import { equipment } from "./equipment.js";
import * as T from "three/webgpu";

const rubber = 0x191e24,
  steel = 0x768594,
  chrome = 0xc3ced4,
  dark = 0x313c48,
  paint = 0xffba18,
  white = 0xf1f5ed,
  red = 0xf43b1e;

// Bake the small, rigid parts into one vertex-coloured mesh per obstacle.
export function hazardModel(kind, towed = false) {
  const points = [],
    normals = [],
    colors = [];
  const cube = new T.BoxGeometry();
  const unit = new T.CylinderGeometry(1, 1, 1, 20);
  const p = new T.Vector3(),
    n = new T.Vector3(),
    tint = new T.Color();
  function part(
    geometry,
    color,
    x,
    y,
    z,
    w = 1,
    h = 1,
    d = 1,
    roll = 0,
    pitch = 0,
  ) {
    const matrix = new T.Matrix4().makeRotationFromEuler(
      new T.Euler(pitch, 0, roll),
    );
    matrix.scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    const normalMatrix = new T.Matrix3().getNormalMatrix(matrix);
    tint.set(color);
    const { position, normal } = geometry.attributes;
    for (let i = 0; i < geometry.index.count; i++) {
      const j = geometry.index.getX(i);
      p.fromBufferAttribute(position, j).applyMatrix4(matrix);
      n.fromBufferAttribute(normal, j).applyNormalMatrix(normalMatrix);
      points.push(p.x, p.y, p.z);
      normals.push(n.x, n.y, n.z);
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  const box = (...args) => part(cube, ...args);
  function tyre(x, z, r, width) {
    const side = Math.sign(z);
    function disk(c, radius, depth, offset = 0) {
      part(
        unit,
        c,
        x,
        r,
        z + side * offset,
        radius,
        depth,
        radius,
        0,
        Math.PI / 2,
      );
    }
    disk(rubber, r, width);
    disk(steel, r * 0.63, 0.018, width / 2);
    disk(dark, r * 0.48, 0.013, width / 2 + 0.013);
    disk(chrome, r * 0.27, 0.014, width / 2 + 0.021);
  }

  const spec = equipment[kind];
  function hitch(side, y) {
    const reach = (spec.length - spec.body) / 2;
    for (const dy of [-0.06, 0.06])
      box(
        dark,
        side * (spec.body / 2 + reach / 2),
        y + dy,
        0,
        reach,
        0.035,
        0.21,
      );
    part(
      unit,
      chrome,
      side * (spec.length / 2 - 0.052),
      y,
      0,
      0.025,
      0.206,
      0.025,
    );
  }
  function torus(x, y, z, r, t, tilt = 0) {
    part(new T.TorusGeometry(r, t, 6, 28), rubber, x, y, z, 1, 1, 1, 0, tilt);
  }
  if (kind === "tug") {
    // MA-sized open baggage tractor, yellow hood forward (-X).
    box(dark, 0, 0.304, 0, spec.body, 0.278, 0.87);
    box(paint, 0, 0.482, 0, spec.body, 0.128, 1.32);
    box(paint, -0.917, 0.771, 0, 1.036, 0.456, 0.87);
    box(rubber, -0.908, 1.004, 0, 1.046, 0.025, 0.885);
    box(paint, -0.908, 1.042, 0, 1.052, 0.055, 0.9);
    box(dark, -1.436, 0.76, 0, 0.015, 0.34, 0.68);
    for (let i = -3; i <= 3; i++)
      box(steel, -1.448, 0.76 + 0.043 * i, 0, 0.012, 0.013, 0.652);
    box(paint, 1.122, 0.734, 0, 0.626, 0.399, 1.387);
    box(dark, 1.131, 0.938, 0, 0.47, 0.018, 0.81);
    for (let i = -4; i <= 4; i++)
      box(steel, 1.132 + i * 0.048, 0.954, 0, 0.015, 0.015, 0.775);
    box(rubber, 0.14, 0.562, 0, 1.04, 0.04, 1.3);
    for (const s of [-1, 1]) {
      hitch(s, 0.317);
      box(dark, s * 1.366, 0.391, 0, 0.138, 0.185, 1.397);
      for (const side of [-1, 1]) {
        tyre((s * spec.wheelbase) / 2, side * 0.543, 0.318, 0.236);
        box(paint, s * 0.778, 0.69, side * 0.55, 0.853, 0.087, 0.29);
        box(rubber, s * 1.403, 0.632, side * 0.55, 0.064, 0.151, 0.207);
        box(
          s < 0 ? white : red,
          s * 1.438,
          0.63,
          side * 0.55,
          0.012,
          0.096,
          0.15,
        );
      }
      box(steel, 0, 0.31, s * 0.592, 0.7, 0.054, 0.202);
      for (let k = 0; k < 5; k++)
        box(dark, 0.124 * k - 0.25, 0.343, s * 0.592, 0.044, 0.015, 0.19);
      box(white, -0.898, 0.859, s * 0.439, 0.91, 0.062, 0.01);
      // Seat pans, cushions and backrests.
      box(steel, 0.413, 0.69, s * 0.29, 0.374, 0.22, 0.398);
      box(rubber, 0.38, 0.838, s * 0.29, 0.448, 0.104, 0.479);
      box(0x38404a, 0.36, 0.892, s * 0.29, 0.38, 0.036, 0.393);
      box(rubber, 0.615, 1.067, s * 0.29, 0.11, 0.495, 0.478, -0.125);
      box(0x38404a, 0.552, 1.088, s * 0.29, 0.034, 0.378, 0.403, -0.125);
    }
    box(dark, -0.341, 0.83, 0, 0.153, 0.529, 1.057);
    box(steel, -0.176, 1.066, 0.29, 0.049, 0.373, 0.049, -0.75);
    torus(-0.052, 1.2, 0.29, 0.18, 0.019, Math.PI / 2);
    box(rubber, -0.052, 1.2, 0.29, 0.03, 0.029, 0.36);
    box(rubber, -0.052, 1.2, 0.29, 0.36, 0.029, 0.03);
    box(dark, 0.32, 0.846, 0, 0.028, 0.4, 0.028);
    box(red, 0.32, 1.05, 0, 0.055, 0.059, 0.055);
    part(unit, steel, 0.924, 1.204, -0.519, 0.026, 0.54, 0.026);
    part(unit, rubber, 0.924, 1.48, -0.519, 0.085, 0.04, 0.085);
    part(unit, 0xff7000, 0.924, 1.5565, -0.519, 0.069, 0.113, 0.069);
  } else if (kind === "pushback") {
    // Conventional tractor. The forward cab sits ahead of the first axle.
    box(dark, 0, 0.543, 0, spec.body, 0.684, 1.32);
    box(white, -1.789, 0.65, 0, 1.284, 0.854, spec.width);
    box(0x234457, -1.794, 1.451, 0, 1.21, 0.877, 2.113);
    box(rubber, -1.78, 1.88, 0, 1.291, 0.064, 2.159);
    box(white, -1.78, 1.944, 0, 1.302, 0.064, spec.width);
    box(white, 0.64, 1.088, 0, 3.582, 0.266, 2.177);
    box(dark, 0.52, 1.23, 0, 2.915, 0.026, 1.681);
    box(white, 0.495, 1.263, 0, 2.828, 0.043, 1.628);
    box(dark, 1.181, 1.292, 0, 1.134, 0.021, 1.306);
    for (let i = -6; i <= 6; i++)
      box(steel, 1.18 + i * 0.085, 1.31, 0, 0.029, 0.025, 1.286);
    for (let i = -3; i <= 3; i++)
      box(0xd2d9d6, -1.78, 1.985, i * 0.244, 1.049, 0.018, 0.036);
    box(rubber, -2.414, 1.466, 0, 0.033, 0.874, 0.053);
    for (const s of [-1, 1]) {
      hitch(s, 0.445);
      for (const axle of [-0.69, spec.wheelbase - 0.69])
        tyre(axle, s * 0.854, 0.469, 0.405);
      box(white, 0.475, 0.645, s * 0.842, 1.268, 0.624, 0.454);
      box(paint, 0.55, 1.068, s * 1.09, 3.702, 0.123, 0.004);
      for (let i = -4; i <= 4; i++)
        box(dark, 0.475 + i * 0.109, 0.668, s * 1.074, 0.053, 0.376, 0.014);
      for (const x of [-2.367, -1.219])
        box(white, x, 1.46, s * 1.037, 0.071, 0.821, 0.089);
      box(rubber, -2.421, 1.367, s * 0.517, 0.029, 0.637, 0.029, 0, s * 0.84);
      box(dark, -2.417, 0.679, s * 0.754, 0.064, 0.24, 0.495);
      for (const v of [-1, 1])
        box(white, -2.455, 0.688, s * 0.754 + v * 0.097, 0.022, 0.114, 0.139);
      box(red, 2.433, 1.071, s * 0.846, 0.021, 0.099, 0.221);
      for (let k = 0; k < 5; k++)
        box(
          rubber,
          -2.435,
          0.365,
          s * (0.32 + k * 0.162),
          0.02,
          0.223,
          0.076,
          0,
          s * 0.53,
        );
      box(0xff8500, -1.235, 2.035, s * 0.928, 0.124, 0.118, 0.127);
      box(steel, -0.561, 1.299, s * 0.558, 0.462, 0.031, 0.052);
    }
  } else if (kind === "cart") {
    // FAST open cart. The parking brake drawbar folds upright.
    box(dark, 0, 0.434, 0, 2.951, 0.127, 1.19);
    box(steel, 0, 0.562, 0, spec.body, 0.134, spec.width);
    part(unit, dark, -1.0285, 0.391, 0, 0.462, 0.075, 0.462);
    hitch(1, 0.379);
    if (!towed) {
      box(paint, -1.578, 0.883, 0, 0.063, 1.13, 0.052);
      box(dark, -1.581, 0.364, 0, 0.141, 0.098, 0.489);
      torus(-1.564, 1.508, 0, 0.066, 0.021);
    }
    for (const s of [-1, 1]) {
      for (const end of [-1, 1]) {
        tyre((end * spec.wheelbase) / 2, 0.67 * s, 0.203, 0.124);
        box(chrome, 1.478 * end, 0.908, 0.724 * s, 0.065, 0.598, 0.066);
        box(
          end < 0 ? 0xffa800 : red,
          1.314 * end,
          0.566,
          0.757 * s,
          0.19,
          0.064,
          0.01,
        );
      }
      for (const y of [0.708, 0.933, 1.18])
        box(chrome, s * 1.478, y, 0, 0.061, 0.054, 1.46);
      box(dark, 0, 0.724, s * 0.728, 2.931, 0.196, 0.057);
      box(chrome, 0, 0.833, s * 0.728, 2.93, 0.041, 0.061);
      for (let i = -2; i <= 2; i++)
        box(steel, i * 0.577, 0.724, s * 0.728, 0.036, 0.198, 0.068);
    }
    // Stagger hard-shell luggage, handles, zipper seams and retaining straps.
    const cases = [
      0x205987, 0xb94131, 0x25303f, 0x64536d, 0xc08752, 0x21827f, 0x32536b,
      0xa7473b,
    ];
    function bag(x, y, z, c) {
      box(c, x, y, z, 0.627, 0.268, 0.49);
      box(rubber, x, y, z, 0.632, 0.018, 0.496);
      for (let i = -2; i <= 2; i++) {
        box(c, x, y + 0.136, z + i * 0.091, 0.536, 0.012, 0.024);
      }
      box(white, x + 0.088, y + 0.149, z - 0.064, 0.067, 0.01, 0.146);
      box(rubber, x + 0.088, y + 0.155, z - 0.11, 0.056, 0.004, 0.021);
      box(dark, x, y + 0.159, z, 0.138, 0.018, 0.026);
      for (let s of [-1, 1]) {
        box(dark, x + 0.059 * s, y + 0.146, z, 0.017, 0.033, 0.026);
        box(dark, x + 0.188 * s, y, z, 0.027, 0.275, 0.5);
      }
    }
    for (let i = 0; i < 8; i++)
      bag(((i % 4) - 1.5) * 0.701, 0.764, i < 4 ? -0.31 : 0.31, cases[i]);
    bag(-0.333, 1.071, 0.31, cases[6]);
    bag(0.37, 1.071, -0.31, cases[7]);
  } else if (kind === "cone") {
    box(rubber, 0, 0.021, 0, 0.42, 0.042, 0.42);
    const orange = 0xff590e;
    part(unit, orange, 0, 0.054, 0, 0.187, 0.025, 0.187);
    const radius = (y) => 0.171 - (y - 0.064) * 0.212;
    const rings = [0.064, 0.224, 0.317, 0.42, 0.504, 0.666];
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1],
        b = rings[i];
      part(
        new T.CylinderGeometry(radius(b), radius(a), b - a, 24),
        i % 2 ? orange : white,
        0,
        (a + b) / 2,
        0,
      );
    }
    part(unit, dark, 0, 0.667, 0, 0.03, 0.003, 0.03);
  } else {
    throw new RangeError("Unknown apron obstacle " + kind);
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.69 }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  const model = new T.Group();
  model.name = kind;
  model.add(mesh);
  return model;
}

// Crew appear only on an authorized recovery. Keep the parked obstacle's
// measured geometry independent of the crew, including during replay.
export function updateRecovery(model, hazard) {
  const { kind, phase, delay } = hazard;
  if (kind !== "cone" && kind !== "tug") return;
  const object = model.children[0];
  if (phase !== "removing" || (kind === "tug" && delay > 0.43)) {
    object.position.set(0, 0, 0);
    if (model.userData.crew) model.userData.crew.root.visible = false;
    return;
  }
  const crew = (model.userData.crew ??= makeCrew(model, kind === "tug"));
  crew.root.visible = true;
  if (kind === "cone") collectCone(crew, object, 5.6 - delay);
}

function makeCrew(model, seated) {
  function pivot(parent, x, y, z) {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  const root = pivot(
    model,
    seated ? 0.36 : 0,
    seated ? 0.974 : 0.9,
    seated ? 0.29 : 0,
  );
  const torso = pivot(root, 0, 0, 0);
  // Vertex colours allow all articulated parts to share the vehicle material.
  function round(parent, color, x, y, z, w, h, d) {
    const geometry = new T.SphereGeometry(1, 12, 8);
    const c = new T.Color(color);
    const rgb = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    geometry.setAttribute("color", new T.BufferAttribute(rgb, 3));
    const mesh = new T.Mesh(geometry, model.children[0].material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const vest = 0xc8f834,
    uniform = 0x1a3047,
    skin = 0x985b3b;
  round(root, uniform, 0, 0.025, 0, 0.12, 0.116, 0.174);
  round(torso, vest, 0, 0.286, 0, 0.139, 0.323, 0.205);
  for (const y of [0.186, 0.28])
    round(torso, white, 0, y, 0, 0.141, 0.034, 0.208);
  round(torso, skin, 0, 0.562, 0, 0.065, 0.115, 0.063);
  const head = pivot(torso, -0.022, 0.694, 0);
  round(head, skin, 0, 0, 0, 0.103, 0.136, 0.096);
  round(head, rubber, -0.064, 0.011, 0, 0.051, 0.032, 0.099);
  round(head, paint, 0.002, 0.082, 0, 0.118, 0.083, 0.112);
  round(head, paint, -0.036, 0.051, 0, 0.163, 0.012, 0.12);
  const legs = [],
    arms = [];
  for (const d of [-1, 1]) {
    round(head, rubber, 0, 0.003, d * 0.1, 0.054, 0.069, 0.028);
    round(head, red, 0, 0.003, d * 0.119, 0.045, 0.053, 0.02);
    const arm = pivot(torso, 0, 0.49, d * 0.202);
    const elbow = pivot(arm, 0, -0.296, 0);
    round(arm, uniform, 0, -0.136, 0, 0.069, 0.203, 0.069);
    round(arm, vest, 0, -0.05, 0, 0.08, 0.117, 0.074);
    round(elbow, uniform, 0, -0.119, 0, 0.054, 0.18, 0.051);
    round(elbow, rubber, 0, -0.29, 0, 0.061, 0.093, 0.046);
    const thigh = pivot(root, 0, 0, d * 0.098);
    const shin = pivot(thigh, 0, -0.416, 0);
    round(thigh, uniform, 0, -0.196, 0, 0.094, 0.278, 0.08);
    round(shin, uniform, 0, -0.195, 0, 0.077, 0.256, 0.07);
    round(shin, white, 0, -0.3, 0, 0.073, 0.033, 0.068);
    const boot = pivot(shin, 0, -0.421, 0);
    round(boot, rubber, -0.044, 0, 0, 0.133, 0.063, 0.077);
    if (seated) {
      thigh.rotation.z = -1.47;
      shin.rotation.z = 1.36;
      shin.scale.y = 0.72;
      arm.rotation.z = -0.43;
      elbow.rotation.z = -0.93;
    }
    legs.push({ thigh, shin, boot });
    arms.push({ arm, elbow });
  }
  if (seated) head.rotation.y = 1.08;
  return { root, torso, head, legs, arms };
}

function collectCone({ root, torso, head, legs, arms }, cone, t) {
  const smooth = (a, b) => T.MathUtils.smoothstep(t, a, b);
  const bend = smooth(1.78, 2.32) - smooth(2.32, 2.89);
  const reach = smooth(1.7, 2.32);
  const inbound = Math.max(0, 1.84 - t),
    outbound = Math.max(0, t - 3.21);
  const gait = Math.min(1, (inbound + outbound) * 4);
  const cycle = (outbound - inbound) * 6.8;
  const stride = Math.sin(cycle) * gait;
  root.rotation.y = Math.PI * smooth(2.67, 3.32);
  root.position.set(
    0.453 + 1.7 * (inbound + outbound),
    0.9 - 0.074 * bend ** 2 - 0.094 * stride ** 2,
    -0.202,
  );
  torso.rotation.z = 0.64 * bend;
  head.rotation.z = 0.23 * bend;
  for (let i = 0; i < 2; i++) {
    const step = i ? stride : -stride;
    const knee =
      Math.max(0, (i ? -1 : 1) * Math.cos(cycle)) * gait * 0.68 + 0.85 * bend;
    legs[i].thigh.rotation.z = 0.48 * step - 0.5 * knee;
    legs[i].shin.rotation.z = knee;
    legs[i].boot.rotation.z = -legs[i].thigh.rotation.z - knee;
    const holding = i === 1 ? reach : 0;
    arms[i].arm.rotation.z =
      -(1 - holding) * 0.33 * step - holding * (0.74 + 0.18 * bend);
    arms[i].elbow.rotation.z = -0.14 * (1 - holding);
  }
  if (t < 2.32) cone.position.set(0, 0, 0);
  else {
    // Derive the grip in the obstacle's local frame, independent of world pose.
    const glove = arms[1].elbow;
    cone.position.set(0, -0.29, 0);
    for (let g = glove; g !== root.parent; g = g.parent)
      cone.position.applyQuaternion(g.quaternion).add(g.position);
    cone.position.y = Math.max(0, cone.position.y - 0.62);
  }
}

// Pause between pickup and departure to look up and wave with the free hand.
export function updateConeRunner(model, runner) {
  const t = runner.time;
  model.visible = t < 8.5;
  if (!model.visible) return;
  model.position.set(runner.x, 0, runner.z);
  const crew = (model.userData.crew ??= makeCrew(model, false));
  collectCone(
    crew,
    model.children[0],
    t < 2.9 ? t : 2.9 + Math.max(0, t - 5.8),
  );
  const wave =
    T.MathUtils.smoothstep(t, 2.9, 3.35) - T.MathUtils.smoothstep(t, 5.35, 5.8);
  crew.head.rotation.z += 0.63 * wave;
  crew.arms[0].arm.rotation.z -= wave * 1.96;
  crew.arms[0].elbow.rotation.z -= wave * (0.92 + 0.36 * Math.sin(10 * t));
}
