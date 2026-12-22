import * as T from "three/webgpu";

const rubber = 0x191e24,
  steel = 0x768594,
  chrome = 0xc3ced4,
  dark = 0x313c48,
  paint = 0xffba18,
  white = 0xf1f5ed,
  red = 0xf43b1e;

// Bake the small, rigid parts into one vertex-coloured mesh per obstacle.
export function hazardModel(kind) {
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

  if (kind === "tug") {
    // Low-profile tow tractor. Cab faces -X, engine deck aft.
    box(dark, 0, 0.35, 0, 3.12, 0.36, 1.01);
    box(paint, 0, 0.655, 0, 3.16, 0.25, 1.49);
    box(dark, 0.65, 0.797, 0, 1.37, 0.035, 1.32);
    box(paint, 0.67, 0.855, 0, 1.34, 0.093, 1.29);
    box(rubber, 0.74, 0.906, 0, 0.81, 0.016, 0.76);
    for (let i = -4; i <= 4; i++)
      box(steel, 0.74 + i * 0.086, 0.922, 0, 0.027, 0.022, 0.74);
    // Raked windscreens and roof frame.
    box(0x1d4055, -0.765, 0.91, 0, 1.05, 0.46, 1.25);
    box(paint, -0.765, 1.156, 0, 1.19, 0.055, 1.395);
    box(steel, -0.765, 1.187, 0, 0.48, 0.009, 0.58);
    box(dark, -0.765, 1.198, 0, 0.42, 0.014, 0.52);
    for (let s of [-1, 1]) {
      for (let end of [-1, 1]) {
        tyre(1.012 * end, 0.616 * s, 0.316, 0.262);
        box(paint, -0.765 + 0.526 * end, 0.959, 0.626 * s, 0.062, 0.36, 0.065);
        box(rubber, 1.601 * end, 0.465, 0.56 * s, 0.15, 0.28, 0.39);
        box(
          end < 0 ? white : red,
          1.581 * end,
          0.694,
          0.57 * s,
          0.028,
          0.082,
          0.215,
        );
      }
      box(dark, -0.735, 0.952, 0.628 * s, 0.034, 0.34, 0.022);
      box(dark, -0.38, 0.817, 0.65 * s, 0.133, 0.026, 0.02);
      box(steel, 0, 0.282, 0.61 * s, 1.12, 0.068, 0.302);
      box(paint, 0, 0.446, 0.613 * s, 0.98, 0.265, 0.24);
      for (let i = 0; i < 4; i++)
        box(dark, 0.17 + i * 0.075, 0.445, 0.741 * s, 0.041, 0.184, 0.016);
      box(white, 0.45, 0.667, 0.749 * s, 1.74, 0.047, 0.016);
      part(unit, rubber, -0.38, 1.194, s * 0.525, 0.068, 0.022, 0.068);
      part(unit, 0xff6a00, -0.38, 1.226, s * 0.525, 0.053, 0.048, 0.053);
      // Rubber buffer, diagonal warning bands and tow pin on each end.
      box(paint, s * 1.59, 0.453, 0, 0.104, 0.27, 0.728);
      for (let i = -2; i <= 2; i++)
        box(rubber, s * 1.645, 0.453, i * 0.128, 0.014, 0.25, 0.069, 0, 0.44);
      box(dark, s * 1.6, 0.294, 0, 0.2, 0.083, 0.3);
      part(unit, chrome, s * 1.652, 0.376, 0, 0.034, 0.129, 0.034);
    }
  } else if (kind === "cart") {
    box(dark, 0, 0.304, 0, 1.89, 0.092, 1);
    box(steel, 0, 0.402, 0, 2.2, 0.113, 1.25);
    for (let s of [-1, 1]) {
      for (let end of [-1, 1]) {
        tyre(0.73 * end, 0.503 * s, 0.165, 0.15);
        box(chrome, 1.056 * end, 0.713, 0.587 * s, 0.059, 0.56, 0.056);
        box(red, 0.882 * end, 0.396, 0.623 * s, 0.196, 0.064, 0.004);
      }
      box(dark, 0, 0.524, 0.59 * s, 2.16, 0.145, 0.045);
      box(chrome, 0, 0.614, 0.59 * s, 2.18, 0.038, 0.049);
      for (let y of [0.625, 0.799, 0.989])
        box(chrome, 1.056 * s, y, 0, 0.055, 0.042, 1.227);
    }
    // Stagger hard-shell luggage, handles, zipper seams and retaining straps.
    const cases = [
      0x205987, 0xb94131, 0x25303f, 0x64536d, 0xc08752, 0x21827f, 0x32536b,
      0xa7473b,
    ];
    function bag(x, y, z, c) {
      box(c, x, y, z, 0.627, 0.268, 0.49);
      box(rubber, x, y, z, 0.632, 0.018, 0.496);
      box(dark, x, y + 0.159, z, 0.138, 0.018, 0.026);
      for (let s of [-1, 1]) {
        box(dark, x + 0.059 * s, y + 0.146, z, 0.017, 0.033, 0.026);
        box(dark, x + 0.188 * s, y, z, 0.027, 0.275, 0.5);
      }
    }
    for (let i = 0; i < 6; i++)
      bag(((i % 3) - 1) * 0.66, 0.594, i < 3 ? -0.267 : 0.267, cases[i]);
    bag(-0.333, 0.9, 0.24, cases[6]);
    bag(0.37, 0.9, -0.254, cases[7]);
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
