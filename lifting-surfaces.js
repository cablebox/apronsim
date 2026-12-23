import * as T from "three/webgpu";
import { fleet } from "./fleet.js";

// A single indexed mesh shares the material across all aircraft and keeps
// the individual fan vanes, fairings and paint bands out of the draw list.
const surface = new T.MeshStandardMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  roughness: 0.45,
  metalness: 0.14,
});
const navy = 0x112d52,
  aqua = 0x11aeb5,
  white = 0xf4f8fa,
  aluminum = 0xb2bdc6,
  graphite = 0x364553,
  black = 0x10161d,
  gray = 0xd6dfe4;
const tau = 2 * Math.PI;
const mix = (a, b, u) => a + (b - a) * u;
const interpolate = (a, b, t) => a.map((n, i) => mix(n, b[i], t));

export function liftingSurfaces(g, id, { mesh }) {
  const f = fleet[id],
    nose = f.doors[0][0],
    L = f.length,
    halfSpan = f.span / 2;
  const [tipLE, tipTE, tipY] = f.wing;
  const vertices = [],
    indices = [],
    colors = [];
  function grid(cols, rows, paint, point) {
    const base = vertices.length / 3,
      c = new T.Color(paint);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        let [x, y, z] = point(i / cols, j / rows, j);
        vertices.push(x - nose, y, T.MathUtils.clamp(z, -halfSpan, halfSpan));
        colors.push(c.r, c.g, c.b);
        if (i < cols && j < rows) {
          const a = base + j * (cols + 1) + i,
            b = a + cols + 1;
          indices.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
  }

  // Each foil station stores leading edge, trailing edge, height, lateral
  // position and half thickness. Horizontal foils thicken vertically.
  function foilPoint(row, t, face, vertical, extra = 0) {
    const [le, te, y, z, h] = row;
    const thick =
      5 *
      h *
      (0.2969 * Math.sqrt(t) -
        0.126 * t -
        0.3516 * t * t +
        0.2843 * t ** 3 -
        0.1036 * t ** 4);
    const offset = face * (2 * thick + extra);
    const camber = vertical ? 0 : 0.035 * (te - le) * t * (1 - t);
    return [
      mix(le, te, t),
      y + (vertical ? 0 : offset + camber),
      z + (vertical ? offset : 0),
    ];
  }
  function loft(rows, vertical, paint, hinge = 0.74) {
    for (const face of [-1, 1]) {
      for (const [a, b, c, n] of [
        [0, 0.025, aluminum, 4],
        [0.025, hinge, paint, 9],
        [hinge, hinge + 0.006, graphite, 1],
        [hinge + 0.006, 1, paint, 4],
      ]) {
        grid(n, rows.length - 1, c, (u, v, j) =>
          foilPoint(rows[j], mix(a, b, u), face, vertical),
        );
      }
    }
    const tip = rows.at(-1);
    grid(18, 1, paint, (u, v) => foilPoint(tip, u, 2 * v - 1, vertical));
  }
  const wingY = f.center - 0.298 * f.depth;
  const root = [L * 0.318, L * 0.578, wingY, 0, L * 0.011];
  const finBase = f.center + f.depth * 0.09;
  const fin = [
    [L * 0.716, L * 0.975, finBase, 0, L * 0.011],
    [L * 0.807, L * 0.969, mix(finBase, f.tail, 0.29), 0, L * 0.007],
    [L * 0.902, L * 0.961, mix(finBase, f.tail, 0.96), 0, L * 0.0031],
    [L * 0.912, L * 0.958, f.tail, 0, L * 0.0026],
  ];
  loft(fin, true, navy, 0.7);
  // Sweep the livery across the actual airfoil profile on both faces.
  for (const sign of [-1, 1]) {
    for (const [a, b, c] of [
      [0.12, 0.18, white],
      [0.218, 0.51, aqua],
      [0.505, 0.552, white],
    ]) {
      grid(10, 18, c, (u, v) => {
        const height = 0.13 + 0.81 * v;
        const j = height < 0.29 ? 0 : 1;
        const t = j ? (height - 0.29) / 0.67 : height / 0.29;
        const chord = mix(mix(a, b, u), 0.87, v ** 1.55);
        return foilPoint(
          interpolate(fin[j], fin[j + 1], t),
          chord,
          sign,
          true,
          0.009,
        );
      });
    }
  }
  for (const side of [-1, 1]) {
    // Straight inner panel, tapered swept outer panel and type-specific tips.
    const ext = id < 2 ? 0.46 : id === 3 ? 1.35 : 0;
    const span = halfSpan - ext;
    const wingTip = [
      tipLE,
      tipTE,
      tipY - [1.78, 1.46, 0, 2.39][id],
      side * span,
      0.04,
    ];
    const knee = [
      mix(root[0], tipLE, 0.335),
      L * 0.56,
      wingY + span * 0.036,
      side * span * 0.34,
      L * 0.007,
    ];
    const outer = interpolate(knee, wingTip, 0.8);
    outer[0] -= id === 2 ? 1.15 : 0.18;
    outer[2] -= id === 2 ? 0.45 : 0.12;
    const wing = [root, knee, outer, wingTip];
    loft(wing, false, gray);
    // Leading edge slat gaps, flap boundaries, flap track canoe fairings.
    for (let i = 0; i < 3; i++) {
      const a = wing[i],
        b = wing[i + 1];
      for (const face of [-1, 1]) {
        grid(1, 1, 0x6b7987, (u, t) =>
          foilPoint(
            interpolate(a, b, t),
            0.126 + u * 0.005,
            face,
            false,
            0.006,
          ),
        );
        const panels = i === 1 ? 5 : 3;
        for (let j = 1; j <= panels; j++) {
          grid(5, 1, 0x687689, (u, t) =>
            foilPoint(
              interpolate(a, b, j / panels - t * 0.003),
              0.74 + 0.25 * u,
              face,
              false,
              0.006,
            ),
          );
        }
      }
    }
    for (const t of [0.035, 0.42, 0.83]) {
      const row = interpolate(knee, outer, t);
      const chord = row[1] - row[0],
        radius = 0.009 * span;
      grid(10, 10, aluminum, (u, v) => {
        const r = radius * Math.sin(v * Math.PI) ** 0.55;
        return [
          row[1] + chord * (v * 0.48 - 0.355),
          row[2] - 0.48 * row[4] + r * Math.cos(tau * u),
          row[3] + r * Math.sin(tau * u),
        ];
      });
    }
    if (ext) {
      const sweep = [0.71, 0.6, 1.45, 0.99][id];
      const tip = [tipLE + sweep, tipTE + 0.14, tipY, side * halfSpan, 0.026];
      const bend = interpolate(wingTip, tip, 0.26);
      bend[2] -= 0.245;
      bend[3] += side * ext * 0.26;
      loft([wingTip, bend, tip], true, navy);
      for (const face of [-1, 1]) {
        grid(9, 2, aqua, (u, t) =>
          foilPoint(
            interpolate(bend, tip, 0.58 + t * 0.13),
            0.07 + u * 0.85,
            face,
            true,
            0.006,
          ),
        );
      }
      if (id === 0)
        loft(
          [wingTip, [tipLE + 0.58, tipLE + 1.2, 2.95, side * halfSpan, 0.02]],
          true,
          navy,
        );
    }
    const tailY = f.center + 0.21 * f.depth;
    loft(
      [
        [0.803 * L, 0.95 * L, tailY, 0, 0.006 * L],
        [
          0.961 * L,
          L,
          tailY + 0.066 * f.stabilizer,
          (side * f.stabilizer) / 2,
          0.035,
        ],
      ],
      false,
      gray,
      0.68,
    );

    // Nacelle stations in outside radii relative to the inlet plane.
    const { face, offset, clearance, radius: R } = f.engine;
    const axle = clearance + R,
      z = side * offset;
    const radial = (x, r, theta) => [
      face + x * R,
      axle + R * r * Math.cos(theta),
      z + (id === 3 ? 1.97 : R) * r * Math.sin(theta),
    ];
    const chevrons = id === 0 || id === 2;
    function shell(profile, color, count = 48) {
      grid(count, profile.length - 1, color, (u, v, j) => {
        const [x, r, tooth = 0] = profile[j];
        return radial(
          x + (chevrons ? tooth * (1 - Math.cos(12 * tau * u)) * 0.5 : 0),
          r,
          u * tau,
        );
      });
    }
    // Rounded metal intake lip, acoustic liner and recessed fan.
    shell(
      [
        [0.4, 0.814],
        [0.21, 0.817],
        [0.105, 0.842],
      ],
      0x576573,
    );
    shell(
      [
        [0.105, 0.842],
        [0.04, 0.852],
        [0.007, 0.875],
        [0, 0.905],
        [0.014, 0.94],
        [0.056, 0.966],
        [0.135, 0.979],
      ],
      0xe1e6e8,
    );
    shell(
      [
        [0.135, 0.979],
        [0.24, 0.992],
        [0.42, 1],
        [0.92, 0.998],
      ],
      navy,
    );
    shell(
      [
        [0.92, 0.998],
        [0.94, 0.998],
      ],
      graphite,
    );
    shell(
      [
        [0.94, 0.998],
        [1.32, 0.976],
        [1.69, 0.928],
        [1.98, 0.865],
        [2.08, 0.837, 0.16],
      ],
      navy,
    );
    shell(
      [
        [2.08, 0.837, 0.16],
        [2.1, 0.825, 0.16],
        [2.09, 0.795, 0.16],
      ],
      aluminum,
    );
    shell(
      [
        [2.09, 0.795, 0.16],
        [1.77, 0.77],
        [1.64, 0.003],
      ],
      black,
    );
    shell(
      [
        [1.69, 0.59],
        [2.1, 0.575],
        [2.49, 0.498],
        [2.6, 0.452],
      ],
      graphite,
    );
    shell(
      [
        [2.6, 0.452],
        [2.66, 0.44],
        [2.66, 0.393],
      ],
      aluminum,
    );
    shell(
      [
        [2.66, 0.393],
        [2.45, 0.33],
        [2.45, 0.002],
      ],
      black,
    );
    shell(
      [
        [2.5, 0.27],
        [2.72, 0.21],
        [3.01, 0.012],
      ],
      0x746f6b,
    );
    shell(
      [
        [0.58, 0.84],
        [0.58, 0],
      ],
      black,
    );
    const blades = [18, 28, 18, 22][id];
    for (let i = 0; i < blades; i++) {
      const blade = (u, v) => {
        const angle =
          ((i + 0.78 * v * v - 0.34 * v + u * (0.82 - 0.16 * v)) * tau) /
          blades;
        return radial(
          0.307 + 0.135 * u + 0.076 * v - 0.042 * Math.sin(Math.PI * u),
          0.17 + 0.647 * v,
          angle,
        );
      };
      grid(3, 7, 0x425364, blade);
      grid(1, 7, 0x8997a3, (u, v) => blade(0.048 * u, v));
    }
    // Spinner meridian and a narrow painted spiral.
    const spinner = (t, a) =>
      radial(0.104 + 0.302 * t, 0.21 * Math.sqrt(t * (2 - t)), a);
    grid(30, 10, 0x202b38, (u, v) => spinner(v, u * tau));
    grid(1, 28, white, (u, v) => {
      const [x, y, z] = spinner(0.012 + v * 0.85, v * 7.8 + u * 0.165);
      return [x - 0.009, y, z];
    });
    // The pylon grows out of the engine crown and tapers into the wing box.
    const wingAtEngine =
      offset < span * 0.34
        ? interpolate(root, knee, offset / (span * 0.34))
        : interpolate(knee, outer, (offset / span - 0.34) / 0.528);
    const join = wingAtEngine[0],
      top = wingAtEngine[2];
    // Longitudinal rings can arc up over the wing's leading edge on low
    // mounts and curve below the wing on high-clearance installations.
    const pylon = [
      [face + 0.52 * R, axle + 0.91 * R, axle + 0.97 * R, 0.04],
      [face + 0.88 * R, axle + 0.81 * R, axle + 1.06 * R, 0.12],
      [face + 1.4 * R, axle + 0.74 * R, axle + 1.1 * R, 0.146],
      [
        join - 0.18 * R,
        axle + 0.54 * R,
        Math.max(axle + 0.99 * R, top + 0.034 * R),
        0.137,
      ],
      [
        join + 0.23 * R,
        Math.min(axle + 0.49 * R, top - 0.17 * R),
        top + 0.13 * R,
        0.11,
      ],
      [join + 1.39 * R, top - 0.24 * R, top + 0.05 * R, 0.032],
    ];
    grid(14, pylon.length - 1, aluminum, (u, v, j) => {
      const [x, low, high, width] = pylon[j];
      return [
        x,
        mix(low, high, 0.5 + 0.5 * Math.cos(tau * u)),
        z + R * width * Math.sin(tau * u),
      ];
    });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  mesh(g, geometry, surface).name = "Lifting surfaces and propulsion";
}
