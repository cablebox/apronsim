import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { hazardModel } from "./hazard-models.js";

// An original facing concourse. Draw the interior lighting separately so
// the windows still read as glass at dusk, without dozens of point lights.
function facade(ctx, w, h, night) {
  const bay = w / 9;
  let state = 387;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const fill = (color, x, y, width, height) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
  function grad(y, bottom, colors) {
    const g = ctx.createLinearGradient(0, y, 0, bottom);
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  }
  fill(night ? "#010407" : "#abb8be", 0, 0, w, h);
  const sky = grad(17, 165, [
    "#293c52",
    "#84a2b3",
    "#52687b",
    "#1c3544",
    "#658393",
  ]);
  const ceiling = grad(19, 159, [
    "#373126",
    "#ffd28e",
    "#bb8c65",
    "#27303b",
    "#6f7666",
  ]);
  for (let i = 0; i < 9; i++) {
    const x = i * bay;
    // Baggage handling level, sectional doors, safety stripes.
    for (let j = 0; j < 5; j++) {
      const dx = x + (j * bay) / 5;
      fill(night ? "#010306" : "#596672", dx + 6, 184, bay / 5 - 12, 72);
      if (j === 0 || j === 3) {
        fill(night ? "#241b10" : "#394c57", dx + 8, 188, bay / 5 - 16, 64);
        for (let r = 0; r < 9; r++)
          fill(
            night ? "#18140d" : "#7a858c",
            dx + 8,
            196 + r * 6,
            bay / 5 - 16,
            4.5,
          );
      } else {
        for (let k = 0; k < 4; k++)
          fill(night ? "#957649" : "#203543", dx + 10 + k * 17, 203, 14, 25);
        fill(night ? "#0d0d0b" : "#b8bfc2", dx + 10, 230, bay / 5 - 19, 26);
      }
      fill(night ? "#ffdd9b" : "#f7f7f7", dx + 29, 188, 32, 4);
      for (let k = 0; k < 3; k++)
        fill(night ? "#120c04" : "#ffba2b", dx + 2, 236 + k * 7, 7, 4);
    }
    for (let j = 0; j < 18; j++) {
      const dx = x + (j * bay) / 18,
        panel = bay / 18;
      const lit = random() > 0.18,
        tint = random() * 0.32;
      fill(night ? ceiling : sky, dx, 17, panel, 147);
      fill(
        night
          ? lit
            ? "#121c2895"
            : "#060e16ef"
          : "rgba(9,26,49," + tint + ")",
        dx,
        17,
        panel,
        147,
      );
      for (let k = 0; k < 3; k++) {
        const a = dx + (k * panel) / 3;
        fill(
          night && lit ? "#ffe2b6" : "#d5e5e437",
          a + 1,
          36 + k * 5,
          panel / 3 - 2,
          1.8,
        );
      }
      if (random() > 0.45) {
        const position = dx + random() * panel;
        fill(night ? "#151d25" : "#243b50b0", position, 103, 5, 31);
        fill(night ? "#151d25" : "#243b50b0", position + 0.5, 97, 4, 5);
      }
      fill(night ? "#0b111a" : "#243e51", dx, 16, 2.8, 149);
      fill(night ? "#383534" : "#b8cbd4", dx + 0.5, 16, 1.2, 149);
      for (const y of [58, 91, 130, 141])
        fill(night ? "#171d24" : "#203746", dx, y, panel, 2);
    }
    // Black gate plates, illuminated yellow characters.
    fill(night ? "#030405" : "#101822", x + 22, 65, 90, 52);
    ctx.font = "bold 41px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffca32";
    ctx.fillText("C" + (20 - i), x + 67, 106);
    fill(night ? "#c5c0a2" : "#d7e2e6", x, 163, bay, 3);
    fill(night ? "#090e18" : "#526575", x, 169, bay, 14);
  }
}

export function airport(g, { group, box, mesh, cyl, beam, texture }) {
  const staticGroup = group(g);
  const shell = 0xdce4e7,
    trim = 0x758692,
    dark = 0x263846,
    black = 0x161d23;
  const yellow = 0xffbb18,
    blue = 0x195582,
    orange = 0xee5c12;
  const day = texture(4096, 256, (...args) => facade(...args, false));
  const windows = texture(4096, 256, (...args) => facade(...args, true));
  const facing = new T.MeshStandardMaterial({
    map: day,
    emissive: 0xfff6df,
    emissiveMap: windows,
    roughness: 0.52,
  });
  const lamps = new T.MeshStandardMaterial({
    color: 0xffecd1,
    emissive: 0xffd194,
  });
  const obstruction = new T.MeshStandardMaterial({
    color: 0xd02e24,
    emissive: 0xff3219,
  });
  const width = 288,
    z = -86;
  const skin = mesh(g, new T.PlaneGeometry(width, 15), facing, 0, 7.5, z);
  skin.castShadow = false;
  const b = (...params) => box(staticGroup, ...params);
  b(0, 7.5, z - 8.1, width, 15, 16, trim);
  b(0, 14.53, z + 0.18, width + 0.7, 0.46, 3.1, dark);
  b(0, 14.91, z + 0.18, width + 1, 0.48, 3.25, shell);
  b(0, 5.34, z + 0.22, width, 0.25, 1.32, shell);
  const lights = group(g);
  for (let i = -4; i <= 4; i++) {
    const x = 32 * i;
    b(x, 15.32, z - 5.5, 27, 0.44, 11, trim);
    for (let j = -1; j <= 1; j++) {
      const a = x + 8 * j;
      b(a, 7.22, z + 0.08, 0.28, 14.42, 0.48, shell);
      b(a, 1.1, z + 0.16, 0.74, 2.2, 0.74, dark);
      for (const s of j === -1 ? [1] : [-1, 1])
        beam(
          staticGroup,
          [a, 5.6, z + 0.4],
          [a + 3.8 * s, 14.27, z + 0.5],
          0.19,
          shell,
        );
      box(lights, a, 5.15, z + 0.81, 2.2, 0.09, 0.19, lamps);
    }
    b(x + 12, 7.28, z + 0.08, 0.26, 14.5, 0.43, trim);
    b(x - 15.4, 7.28, z + 0.08, 0.26, 14.5, 0.43, trim);
    // Roof vents, equipment housings and aerials.
    for (let j = 0; j < 2; j++) {
      const a = x - 11 + j * 4.1 + (i % 2) * 5;
      b(a, 16.29, z - 6, 3.7, 1.55, 4, shell);
      b(a, 16.24, z - 3.97, 3.23, 0.89, 0.09, dark);
      for (let l = 0; l < 3; l++)
        b(a, 16 + j * 0.1 + l * 0.23, z - 3.9, 3.1, 0.059, 0.09, trim);
    }
    if (i % 2 === 0) {
      b(x + 9, 18, z - 2, 0.13, 6, 0.13, trim);
      box(lights, x + 9, 21, z - 2, 0.28, 0.32, 0.28, obstruction);
    }
    if (i % 3 !== 1) {
      // Enclosed boarding corridor with a sloping glazed outer tunnel.
      const finger = group(staticGroup, x + 6, 4.18, z + 0.1);
      finger.rotation.y = (i % 2 ? 1 : -1) * 0.67;
      box(finger, 0, 1.26, 9, 2.72, 2.96, 18, shell);
      for (let s of [-1, 1]) {
        box(finger, 1.37 * s, 1.5, 9, 0.07, 1.56, 17.95, dark);
        for (let k = 1; k < 18; k += 2)
          box(finger, s * 1.42, 1.46, k, 0.08, 1.8, 0.105, trim);
        box(finger, 1.39 * s, 0.46, 9, 0.07, 0.23, 18, blue);
        box(finger, s * 0.92, -1.63, 17, 0.26, 3.7, 0.42, trim);
        box(finger, s * 0.92, -3.58, 17, 0.69, 1.2, 1.09, black);
      }
      box(finger, 0, 5.44 - 4.18, 18.3, 3.51, 3.21, 2.71, shell);
      box(finger, 0, 1.28, 19.78, 3.19, 2.99, 0.4, black);
      box(finger, 0, 1.28, 20, 2.61, 2.55, 0.12, trim);
    }
  }

  // Distant service hangars, with open bays, vents and roof trim.
  for (let i = -6; i <= 6; i++) {
    const x = i * 45,
      z = -154 - 11 * (i % 2),
      h = 18 + 5 * Math.sin(i * 4.27);
    b(x, h / 2, z, 44, h, 18, i % 2 ? shell : trim);
    b(x, h, z, 45, 0.6, 20, dark);
    b(x, 0.44 * h, z + 9.04, 34, 0.88 * h, 0.13, dark);
    b(x + 6, 0.44 * h, z + 9.14, 19, 0.88 * h, 0.12, trim);
    b(x + 6, 0.67 * h, z + 9.22, 18, 2, 0.14, blue);
  }

  // Vehicles sit on the far side of the service road, outside the drills.
  const radial = texture(64, 64, (ctx) => {
    const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    gradient.addColorStop(0, "#000000a0");
    gradient.addColorStop(0.58, "#04091064");
    gradient.addColorStop(1, "#04091000");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  });
  const shadow = new T.MeshBasicMaterial({
    map: radial,
    transparent: true,
    depthWrite: false,
  });
  const pads = [];
  function park(x, depth, angle, length, width) {
    const v = group(staticGroup, x, 0, depth);
    v.rotation.y = angle;
    pads.push(
      new T.Matrix4()
        .makeRotationY(angle)
        .multiply(new T.Matrix4().makeRotationX(-Math.PI / 2))
        .scale(new T.Vector3(length * 1.4, width * 1.5, 1))
        .setPosition(x, 0.012, depth),
    );
    return v;
  }
  function wheels(v, axles, track, radius) {
    for (const x of axles)
      for (const s of [-1, 1]) {
        const z = track * s;
        cyl(v, x, radius, z, radius, radius * 0.75, black, "z");
        cyl(
          v,
          x,
          radius,
          z + s * radius * 0.38,
          radius * 0.58,
          0.055,
          trim,
          "z",
        );
        cyl(
          v,
          x,
          radius,
          z + s * radius * 0.45,
          radius * 0.25,
          0.06,
          dark,
          "z",
        );
      }
  }
  // ALPHA 1 proportions, in metres: 4.862 by 2.184, 2.337 wheelbase.
  function pushback(x, z, a) {
    const v = park(x, z, a, 5, 2.18);
    wheels(v, [-0.8, 1.537], 1, 0.455);
    box(v, 0, 0.617, 0, 4.862, 0.78, 1.61, shell);
    box(v, 0.63, 1.138, 0, 3.43, 0.29, 2.15, shell);
    box(v, -1.726, 0.657, 0, 1.4, 0.73, 2.18, shell);
    box(v, -1.735, 1.39, 0, 1.3, 1.03, 2.08, 0x20394c);
    box(v, -1.735, 1.916, 0, 1.43, 0.1, 2.18, shell);
    box(v, -2.418, 1.33, 0, 0.064, 1.1, 0.053, trim);
    box(v, -2.462, 0.529, 0, 0.19, 0.155, 0.345, orange);
    box(v, -1.34, 2.04, 0.71, 0.14, 0.18, 0.14, orange);
    for (const s of [-1, 1]) {
      box(v, -2.447, 0.724, s * 0.79, 0.065, 0.25, 0.51, dark);
      box(v, -2.49, 0.736, s * 0.82, 0.042, 0.144, 0.25, yellow);
      box(v, -1.735, 0.87, 1.055 * s, 1.31, 0.18, 0.07, orange);
      for (const dx of [-2.36, -1.12])
        box(v, dx, 1.43, s * 1.035, 0.085, 1, 0.09, shell);
      for (let k = 0; k < 6; k++)
        box(v, k * 0.086 + 0.12, 0.69, s * 0.813, 0.04, 0.45, 0.03, trim);
    }
  }
  pushback(-10.6, -17.1, -0.39);
  pushback(12, -38, 2.88);
  function loader(x, z, a) {
    const v = park(x, z, a, 7.9, 2.26);
    wheels(v, [-1.4, 1.4], 0.84, 0.313);
    box(v, 0, 0.62, 0, 4.93, 0.39, 1.76, yellow);
    box(v, -1, 0.931, 0.64, 1.41, 0.38, 0.74, trim);
    box(v, -0.51, 1.34, 0.67, 0.17, 0.68, 0.6, black);
    box(v, -1.4, 1.34, 0.67, 0.2, 0.6, 0.6, dark);
    const belt = group(v, 0, 1.82, -0.31);
    belt.rotation.z = 0.295;
    box(belt, 0, 0, 0, 7.96, 0.31, 0.99, black);
    for (const s of [-1, 1]) {
      box(belt, 0, -0.04, s * 0.52, 8.06, 0.26, 0.12, yellow);
      box(belt, 1.47, 0.73, s * 0.52, 4.75, 0.059, 0.059, shell);
      for (let i = 0; i < 5; i++)
        box(belt, i * 1.14 - 0.84, 0.4, s * 0.52, 0.057, 0.68, 0.057, shell);
      beam(
        v,
        [1, 0.79, s * 0.43 - 0.31],
        [2.45, 2.43, s * 0.43 - 0.31],
        0.121,
        trim,
      );
      beam(
        v,
        [2.03, 0.79, s * 0.43 - 0.31],
        [0.83, 1.94, s * 0.43 - 0.31],
        0.108,
        dark,
      );
    }
  }
  loader(-19, -26, 0.23);
  loader(21, -43, -1.25);
  for (const [x, z, angle] of [
    [-32, -39, 0.12],
    [0, -52, 0.03],
    [13, -22, 2.73],
  ]) {
    const train = park(x, z, angle, 10, 1.73);
    const tractor = hazardModel("tug");
    tractor.position.x = -3.1;
    train.add(tractor);
    for (let i = 0; i < 2; i++) {
      const cart = hazardModel("cart");
      cart.position.x = i * 2.74;
      train.add(cart);
      box(train, i * 2.74 - 1.36, 0.34, 0, 0.68, 0.079, 0.079, trim);
    }
  }
  const occlusion = new T.InstancedMesh(
    new T.PlaneGeometry(),
    shadow,
    pads.length,
  );
  pads.forEach((matrix, i) => occlusion.setMatrixAt(i, matrix));
  g.add(occlusion);

  // Single static vertex-colour buffer keeps the additional buildings and
  // equipment to one opaque draw call, with no work in the sun shadow pass.
  function combine(parent, material, colors = false) {
    parent.updateWorldMatrix(true, true);
    const inv = parent.matrixWorld.clone().invert(),
      list = [];
    parent.traverse((o) => {
      if (!o.isMesh || (!colors && o.material !== material)) return;
      const geo = o.geometry.index
        ? o.geometry.toNonIndexed()
        : o.geometry.clone();
      geo.deleteAttribute("uv");
      geo.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      if (colors && !geo.attributes.color) {
        const attr = new T.BufferAttribute(
          new Float32Array(geo.attributes.position.count * 3),
          3,
        );
        const color = o.material.color;
        for (let i = 0; i < attr.count; i++)
          attr.setXYZ(i, color.r, color.g, color.b);
        geo.setAttribute("color", attr);
      }
      list.push(geo);
    });
    const fixed = mesh(g, mergeGeometries(list), material);
    fixed.castShadow = false;
  }
  combine(
    staticGroup,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71 }),
    true,
  );
  combine(lights, lamps);
  combine(lights, obstruction);
  g.remove(staticGroup, lights);

  function update(night) {
    facing.emissiveIntensity = 0.035 + night * 1.14;
    lamps.emissiveIntensity = 0.18 + night * 2.2;
    obstruction.emissiveIntensity = 0.15 + night * 2.5;
  }
  update(0);
  return update;
}
