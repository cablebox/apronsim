import * as T from "three/webgpu";

// The steering table and its safety bar turn together. The lifting columns
// stay parallel to the tunnel. Their local Y runs from bearing to cab floor.
export function undercarriage(bogie, hoist, { box, beam, cyl, mesh, batch }) {
  const yellow = 0xffbc12,
    rubber = 0x171c22,
    navy = 0x345475,
    iron = 0x28323e,
    alloy = 0x9ca7af,
    bright = 0xe0e6e7;
  const sides = [-1, 1];
  function hose(parent, path, radius, finish) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)));
    mesh(parent, new T.TubeGeometry(curve, 24, radius, 7), finish);
  }
  // Solid tyres with rounded shoulders and two circumferential channels.
  const profile = [
    [0.25, -0.149],
    [0.37, -0.149],
    [0.418, -0.14],
    [0.44, -0.108],
    [0.44, -0.055],
    [0.425, -0.051],
    [0.425, -0.041],
    [0.44, -0.037],
    [0.44, 0.037],
    [0.425, 0.041],
    [0.425, 0.051],
    [0.44, 0.055],
    [0.44, 0.108],
    [0.418, 0.14],
    [0.37, 0.149],
    [0.25, 0.149],
  ];
  const tyre = new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    36,
  );
  cyl(bogie, 0, 0.44, 0, 0.127, 2.69, iron, "x");
  box(bogie, 0, 0.56, 0, 1.42, 0.38, 0.43, navy);
  box(bogie, 0, 0.748, 0, 1.39, 0.05, 0.53, alloy);
  cyl(bogie, 0, 0.802, 0, 0.427, 0.066, iron);
  cyl(bogie, 0, 0.865, 0, 0.39, 0.07, alloy);
  cyl(hoist, 0, 0.017, 0, 0.423, 0.034, iron);
  box(hoist, 0, 0.07, 0, 2.56, 0.08, 0.36, navy);
  box(hoist, 0, 0.115, 0, 2.62, 0.017, 0.45, alloy);
  box(hoist, 0, 0.913, 0, 2.55, 0.077, 0.42, alloy);
  for (const d of sides) {
    for (const j of sides) {
      const x = d * 1.026 + j * 0.172;
      mesh(bogie, tyre, rubber, x, 0.44, 0).rotation.z = Math.PI / 2;
      cyl(bogie, x, 0.44, 0, 0.267, 0.3, alloy, "x");
      cyl(bogie, x, 0.44, 0, 0.216, 0.309, iron, "x");
      cyl(bogie, x, 0.44, 0, 0.164, 0.316, navy, "x");
    }
    cyl(bogie, d * 1.36, 0.44, 0, 0.097, 0.052, alloy, "x");
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      cyl(
        bogie,
        d * 1.36,
        0.44 + 0.135 * Math.cos(a),
        0.135 * Math.sin(a),
        0.017,
        0.022,
        bright,
        "x",
      );
    }
    // Outer dimensions match the 2.90 x 0.94 m collision rectangle.
    box(bogie, 0, 0.187, d * 0.436, 2.898, 0.117, 0.062, yellow);
    box(bogie, 0, 0.141, d * 0.463, 2.9, 0.028, 0.014, rubber);
    box(bogie, d * 1.417, 0.187, 0, 0.066, 0.117, 0.811, yellow);
    box(bogie, d * 1.412, 0.33, 0, 0.062, 0.3, 0.073, yellow);
    for (const j of sides) {
      box(bogie, d * 0.566, 0.193, j * 0.296, 0.065, 0.078, 0.241, iron);
      box(bogie, d * 0.566, 0.304, j * 0.203, 0.065, 0.287, 0.078, alloy);
      box(bogie, d * 1.235, 0.247, j * 0.436, 0.221, 0.004, 0.049, bright);
      box(bogie, d * 1.235, 0.204, j * 0.468, 0.221, 0.056, 0.004, bright);
      for (let k = 0; k < 3; k++)
        box(
          bogie,
          d * (0.697 + 0.133 * k),
          0.248,
          j * 0.436,
          0.055,
          0.006,
          0.041,
          iron,
        ).rotation.y = 0.44 * d * j;
    }
    // Hydraulic ram, guide rings, return lines and hose retaining clamps.
    const x = d * 1.138;
    cyl(hoist, x, 0.5, 0, 0.126, 0.81, bright);
    cyl(hoist, x, 0.338, 0, 0.186, 0.443, navy);
    for (const y of [0.142, 0.483, 0.56, 0.875])
      cyl(hoist, x, y, 0, 0.201, 0.032, alloy);
    cyl(hoist, x, 0.582, 0, 0.15, 0.018, iron);
    for (const j of sides) {
      cyl(hoist, d * 1.319, 0.325, j * 0.067, 0.018, 0.4, iron);
      box(hoist, d * 1.314, 0.524, j * 0.067, 0.079, 0.026, 0.048, alloy);
    }
    // Electrical service loops hang on the tunnel side of each column.
    box(hoist, d * 0.876, 0.804, 0.095, 0.274, 0.157, 0.234, navy);
    box(hoist, d * 0.876, 0.804, -0.029, 0.24, 0.13, 0.025, alloy);
    for (let k = 0; k < 3; k++) {
      const dx = k * 0.059;
      hose(
        hoist,
        [
          [d * (0.81 + dx), 0.735, 0.146],
          [d * (0.78 + dx), 0.55, 0.21],
          [d * (0.828 + dx), 0.38 + dx, 0.303],
          [d * 1.1, 0.307 + dx, 0.345],
          [d * (1.36 + dx), 0.42 + dx, 0.277],
          [d * (1.34 + dx), 0.737, 0.182],
          [d * 1.184, 0.918, 0.156],
        ],
        0.022,
        k === 1 ? navy : rubber,
      );
    }
    beam(hoist, [d * 0.21, 0.105, 0], [d * 0.977, 0.284, 0], 0.072, alloy);
    hose(
      bogie,
      [
        [d * 0.57, 0.538, -0.192],
        [d * 0.47, 0.48, -0.296],
        [d * 0.236, 0.501, -0.318],
        [d * 0.114, 0.65, -0.186],
      ],
      0.022,
      rubber,
    );
  }
  batch(hoist);
  batch(bogie);
}
