import * as T from "three/webgpu";
import { fleet } from "./fleet.js";

const rubber = 0x171c22,
  shadow = 0x28323e,
  enamel = 0xe0e5e6,
  steel = 0x89959e,
  chrome = 0xb9c5d0,
  yellow = 0xffbb14;
const sides = [-1, 1];

// The cross-section runs from the rim up the sidewall, across the grooved
// tread and back down. Its outer bounds are the fleet tyre dimensions.
function tireGeometry(radius, width) {
  const shoulder = [
    [0.51, -0.42],
    [0.56, -0.47],
    [0.74, -0.5],
    [0.9, -0.45],
    [0.97, -0.38],
    [1, -0.31],
  ];
  const section = [...shoulder];
  for (const groove of [-0.19, 0, 0.19]) {
    section.push([1, groove - 0.023], [0.973, groove], [1, groove + 0.023]);
  }
  section.push(
    ...shoulder
      .slice()
      .reverse()
      .map(([r, z]) => [r, -z]),
  );
  return new T.LatheGeometry(
    section.map(([r, z]) => new T.Vector2(r * radius, z * width)),
    32,
  ).rotateX(Math.PI / 2);
}

function doorNumber(id) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#102d48";
  ctx.font = "bold 112px Arial";
  ctx.textAlign = "center";
  ctx.fillText(["308", "175", "789", "359"][id], 128, 104);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, transparent: true });
}

export function landingGear(legs, id, { mesh, group, box, cyl, beam }) {
  const f = fleet[id],
    { gear } = f,
    noseX = gear.nose - f.doors[0][0];
  const belly = f.center - f.depth / 2;
  const number = doorNumber(id);
  const fastener = new T.CylinderGeometry(1, 1, 1, 8).rotateX(Math.PI / 2);
  const tires = [gear.noseTire, gear.mainTire].map(([d, w]) =>
    tireGeometry(d / 2, w),
  );

  function hose(g, points, r) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    mesh(g, new T.TubeGeometry(curve, 12, r, 6, false), shadow);
  }

  function wheel(g, main, x, z, R, w, side) {
    mesh(g, tires[+main], rubber, x, R, z);
    // Recessed rim, brake stack and bearing cap.
    cyl(g, x, R, z, 0.535 * R, 0.94 * w, enamel, "z");
    function disk(r, depth, color) {
      cyl(
        g,
        x,
        R,
        z + side * (w * 0.47 + depth * 0.5),
        r * R,
        depth,
        color,
        "z",
      );
    }
    disk(0.465, 0.009, steel);
    disk(0.346, 0.018, chrome);
    disk(0.219, 0.028, shadow);
    disk(0.16, 0.05, enamel);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      mesh(
        g,
        fastener,
        shadow,
        x + 0.395 * R * Math.cos(a),
        R + 0.395 * R * Math.sin(a),
        z + side * (w * 0.47 + 0.012),
      ).scale.set(0.056 * R, 0.056 * R, 0.011);
    }
  }

  function noseDoors(g, R, spacing, w) {
    const panelWidth = R * 1.92,
      panelHeight = R * 1.36;
    const panelBottom = belly - 0.66 * R;
    for (const side of sides) {
      const door = group(
        g,
        -0.47 * R,
        panelBottom,
        side * (spacing + w) * 0.58,
      );
      door.rotation.x = -side * 0.16;
      box(door, 0, panelHeight / 2, 0, panelWidth, panelHeight, 0.038, enamel);
      box(door, 0, 0.027, 0, panelWidth, 0.036, 0.043, steel);
      for (const j of sides)
        box(
          door,
          j * panelWidth * 0.43,
          panelHeight * 0.45,
          -side * 0.026,
          0.028,
          panelHeight * 0.8,
          0.024,
          steel,
        );
      if (number) {
        const decal = mesh(
          door,
          new T.PlaneGeometry(R * 1.28, R * 0.64),
          number,
          0,
          R * 0.38,
          side * 0.021,
        );
        decal.rotation.y = side < 0 ? Math.PI : 0;
        decal.castShadow = false;
      }
    }
    // Paired wedge chocks. The ramp is tangent to the lower sidewall.
    const blockLength = spacing + w + 0.1;
    const outline = new T.Shape();
    outline.moveTo(0.45 * R, 0);
    outline.lineTo(1.02 * R, 0);
    outline.lineTo(0.97 * R, 0.38 * R);
    outline.lineTo(0.82 * R, 0.38 * R);
    outline.closePath();
    const wedge = new T.ExtrudeGeometry(outline, {
      depth: blockLength,
      bevelEnabled: false,
    });
    for (const s of sides) {
      const chock = group(g);
      if (s < 0) chock.rotation.y = Math.PI;
      mesh(chock, wedge, yellow, 0, 0, -blockLength / 2);
      for (const j of sides)
        box(
          chock,
          0.895 * R,
          0.384 * R,
          j * blockLength * 0.32,
          0.14 * R,
          0.01,
          0.06,
          shadow,
        );
    }
    hose(
      g,
      [
        [-0.86 * R, 0.083, blockLength / 2],
        [-0.47 * R, 0.029, blockLength * 0.69],
        [0.34 * R, 0.022, blockLength * 0.72],
        [0.86 * R, 0.083, blockLength / 2],
      ],
      0.012,
    );
  }

  for (const side of [0, ...sides]) {
    const main = side !== 0;
    const g = group(
      legs,
      noseX + (main ? gear.base : 0),
      0,
      (side * gear.track) / 2,
    );
    const [diameter, w, spacing] = main ? gear.mainTire : gear.noseTire;
    const R = diameter / 2;
    const axles = main && gear.axles ? [-gear.axles / 2, gear.axles / 2] : [0];
    if (axles.length === 2) {
      box(g, 0, R, 0, gear.axles, 0.52 * R, 0.45 * R, steel);
      beam(g, [-gear.axles / 2, R, 0], [0, 1.55 * R, 0], 0.16, enamel);
      beam(g, [gear.axles / 2, R, 0], [0, 1.55 * R, 0], 0.16, enamel);
    }
    for (const x of axles) {
      cyl(g, x, R, 0, 0.23 * R, spacing, steel, "z");
      for (const j of sides) wheel(g, main, x, (j * spacing) / 2, R, w, j);
    }

    // The upper leg reaches inside the wing or nose as the airframe
    // moves with load. Axles remain fixed on the apron.
    const rootY = f.center - (0.55 * f.width) / 2;
    const top = main
      ? rootY +
        ((f.wing[2] - (id < 2 ? 1.78 : 0) - rootY) * gear.track) / f.span
      : belly + 0.5;
    const barrel = R * 0.255,
      joint = R * 1.93;
    cyl(g, 0, (R + joint) / 2, 0, barrel * 0.74, joint - R, chrome);
    cyl(g, 0, (joint + top) / 2, 0, barrel, top - joint, enamel);
    for (const y of [R * 1.25, joint, joint + 0.13, top - 0.23])
      cyl(g, 0, y, 0, barrel * 1.15, 0.064, steel);

    // Articulated torque links and brake hydraulic line.
    const knee = [R * 0.56, R * 1.62, 0];
    for (const y of [1.2 * R, 2.04 * R])
      beam(g, [0, y, 0], knee, 0.125 * R, steel);
    cyl(g, ...knee, 0.093 * R, 0.22 * R, enamel, "z");
    hose(
      g,
      [
        [0, top - 0.04, barrel],
        [0, joint, barrel],
        [-0.31 * R, 1.6 * R, barrel],
        [-0.24 * R, 1.17 * R, barrel],
        [0, R, spacing * 0.28],
      ],
      0.033 * R,
    );

    if (main) {
      const pivot = [0, top - 0.48, -side * gear.track * 0.115];
      beam(g, [0, 1.64 * R, 0], pivot, 0.175 * R, enamel);
      beam(g, pivot, [0, rootY, -side * gear.track * 0.31], 0.21 * R, steel);
      beam(g, [0, joint, 0], [-1.15, top, -side * 0.28], 0.18 * R, chrome);
      cyl(g, ...pivot, 0.14 * R, 0.38 * R, shadow, "x");
    } else {
      noseDoors(g, R, spacing, w);
      for (const j of sides)
        beam(
          g,
          [0, joint + 0.06, j * 0.045],
          [R * 2.85, top, j * 0.29],
          0.15 * R,
          enamel,
        );
      box(g, -barrel, 2.32 * R, 0, 0.09, 0.142, 0.296, shadow);
      for (const j of sides)
        cyl(g, -barrel - 0.054, 2.32 * R, j * 0.073, 0.057, 0.044, enamel, "x");
    }
  }
}
