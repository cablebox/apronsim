import { hazardModel } from "./hazard-models.js";
let obstacle;
import * as T from "three/webgpu";
import { Fn, texture as shadowTexture, vec2 } from "three/tsl";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { aircraft, rad, canopyReach } from "./physics.js";
import { fuselage } from "./fuselage.js";
import { liftingSurfaces } from "./lifting-surfaces.js";
import { landingGear } from "./landing-gear.js";
import { fleet } from "./fleet.js";
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(42, 1, 0.04, 700);
let sun,
  present,
  beacon,
  canopy,
  renderer,
  plane,
  bridge,
  cab,
  bogie,
  tunnel,
  sleeve,
  hoist,
  orbit = 0,
  pitch = 0,
  zoom = 1,
  view = 0;
const V = T.Vector3,
  white = 0xf3f5f6,
  metal = 0x9ca7af,
  dark = 0x28323e,
  rubber = 0x171c22,
  blue = 0x103c78,
  glass = 0x28495e,
  yellow = 0xffbb14;
function group(parent = scene, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const materials = new Map();
function mesh(g, geo, c, x = 0, y = 0, z = 0) {
  if (!materials.has(c))
    materials.set(
      c,
      c.isMaterial
        ? c
        : new T.MeshStandardMaterial({ color: c, roughness: 0.66 }),
    );
  let o = new T.Mesh(geo, materials.get(c));
  o.position.set(x, y, z);
  g.add(o);
  o.castShadow = o.receiveShadow = true;
  return o;
}
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 40, 24),
  rod = new T.CylinderGeometry(1, 1, 1, 32);
function box(g, x, y, z, w, h, d, c) {
  let o = mesh(g, cube, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function oval(g, x, y, z, w, h, d, c) {
  let o = mesh(g, ball, c, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
function cyl(g, x, y, z, r, h, c, axis = "y") {
  let o = mesh(g, rod, c, x, y, z);
  o.scale.set(r, h, r);
  if (axis === "x") o.rotation.z = Math.PI / 2;
  if (axis === "z") o.rotation.x = Math.PI / 2;
  return o;
}
function beam(g, a, b, w, c) {
  let A = new V(...a),
    B = new V(...b),
    o = box(g, ...A.clone().lerp(B, 0.5).toArray(), w, w, A.distanceTo(B), c);
  o.quaternion.setFromUnitVectors(new V(0, 0, 1), B.sub(A).normalize());
  return o;
}
function texture(w, h, fn) {
  let el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  fn(el.getContext("2d"), w, h);
  let map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
function label(g, x, y, z, w, h, txt, bg, fg, ry = 0) {
  let map = texture(512, 160, (c, W, H) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, W, H);
    }
    c.fillStyle = fg;
    c.font = "bold 132px Arial";
    c.textAlign = "center";
    c.fillText(txt, 256, 129, 470);
  });
  let m = new T.MeshStandardMaterial({
    map,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  let o = mesh(g, new T.PlaneGeometry(w, h), m, x, y, z);
  o.rotation.y = ry;
  o.castShadow = false;
  return o;
}
function batch(g) {
  g.updateWorldMatrix(true, true);
  let by = new Map(),
    inv = g.matrixWorld.clone().invert();
  g.traverse((o) => {
    if (!o.isMesh || o.material.transparent || o.material.map) return;
    let list = by.get(o.material) || [];
    by.set(o.material, list);
    list.push(o);
  });
  for (let [m, list] of by) {
    if (list.length < 2) continue;
    let geo = mergeGeometries(
      list.map((o) => {
        o.removeFromParent();
        let a = o.geometry.index
          ? o.geometry.toNonIndexed()
          : o.geometry.clone();
        a.deleteAttribute("uv");
        return a.applyMatrix4(inv.clone().multiply(o.matrixWorld));
      }),
    );
    mesh(g, geo, m);
  }
}
// Integrate a separable 1:2:1 tent in light space. The four adjacent texels
// on each axis carry weights [1-t, 2-t, 1+t, t] at fractional position t.
// Pairing them uses four bilinear depth comparisons for the full footprint.
// Unlike a screen-space dither, this stays fixed as the two cameras move.
const apronPCF = Fn(({ depthTexture, shadowCoord, shadow }) => {
  const size = vec2(shadow.mapSize.x, shadow.mapSize.y);
  const pixel = shadowCoord.xy.mul(size).sub(0.5);
  const center = pixel.floor().add(0.5);
  const t = pixel.fract();
  const lo = vec2(3).sub(t.mul(2));
  const hi = t.mul(2).add(1);
  const a = center.sub(t.oneMinus().div(lo)).div(size);
  const b = center.add(1).add(t.div(hi)).div(size);
  const tap = (u, v) =>
    shadowTexture(depthTexture, vec2(u, v)).compare(shadowCoord.z);
  return tap(a.x, a.y)
    .mul(lo.x)
    .mul(lo.y)
    .add(tap(b.x, a.y).mul(hi.x).mul(lo.y))
    .add(tap(a.x, b.y).mul(lo.x).mul(hi.y))
    .add(tap(b.x, b.y).mul(hi.x).mul(hi.y))
    .mul(1 / 16);
});

function apron() {
  scene.fog = new T.FogExp2(0xc2d7e6, 0.0057);
  let sky = texture(16, 512, (c, w, h) => {
    let grad = c.createLinearGradient(0, 0, 0, h);
    ["#3274b6", "#579ed8", "#98cdf1", "#e6eef2", "#d9e8f2"].forEach((v, i) =>
      grad.addColorStop([0, 0.31, 0.444, 0.5, 1][i], v),
    );
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
  });
  scene.add(
    new T.Mesh(
      new T.SphereGeometry(500, 48, 40),
      new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false }),
    ),
  );
  scene.add(new T.HemisphereLight(0xe2f0ff, 0xb9c2d2, 1.63));
  sun = new T.DirectionalLight(0xfff0d6, 2.45);
  sun.position.set(-25, 38, 18);
  sun.castShadow = true;
  // Fixed light-space bounds from the rotunda to the wide-body main gear
  // and both nacelles. Match the map aspect to keep texels square.
  const compact =
    present ||
    !renderer.backend.isWebGPUBackend ||
    matchMedia("(pointer: coarse)").matches;
  const density = compact ? 32 : 64;
  sun.shadow.mapSize.set(36 * density, 52 * density);
  Object.assign(sun.shadow.camera, {
    left: -9,
    right: 27,
    top: 26,
    bottom: -26,
    near: 14,
    far: 80,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.filterNode = apronPCF;
  sun.shadow.bias = -0.32 / (density * 66);
  sun.shadow.normalBias = 0.72 / density;
  sun.shadow.autoUpdate = false;
  scene.add(sun);
  let pavement = texture(1536, 1536, (c, w, h) => {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        let t = Math.random() * 12 + 151;
        c.fillStyle = "rgb(" + t + "," + (t + 2) + "," + (t + 3) + ")";
        c.fillRect(i * 512, j * 512, 512, 512);
        c.strokeStyle = "#565857";
        c.lineWidth = 3;
        c.strokeRect(i * 512, j * 512, 512, 512);
      }
    let im = c.getImageData(0, 0, w, h);
    for (let i = 0; i < im.data.length; i += 4) {
      let v = Math.random() * 36 - 18;
      for (let j = 0; j < 3; j++) im.data[i + j] += v;
    }
    c.putImageData(im, 0, 0);
    for (let i = 0; i < 700; i++) {
      c.fillStyle = "#29211c0a";
      c.fillRect(
        Math.random() * w,
        Math.random() * h,
        Math.random() * 80,
        Math.random() * 8,
      );
    }
  });
  pavement.wrapS = pavement.wrapT = T.RepeatWrapping;
  pavement.repeat.set(32, 32);
  let ground = mesh(
    scene,
    new T.PlaneGeometry(480, 480),
    new T.MeshStandardMaterial({ map: pavement }),
    0,
    0,
    0,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;
  let g = group();
  box(g, 26, 0.008, 0, 97, 0.01, 0.26, dark);
  box(g, 26, 0.016, 0, 97, 0.01, 0.16, yellow);
  for (let i = -4; i < 5; i += 2) box(g, i, 0.023, 0, 0.12, 0.01, 2.2, yellow);
  for (let z of [-14, 14]) {
    box(g, 10, 0.01, z, 40, 0.012, 0.22, white);
    box(g, 10, 0.018, z, 40, 0.01, 0.13, 0xd83b28);
    for (let i = -15; i < 55; i += 3)
      box(g, i, 0.01, z * 1.3, 1.6, 0.01, 0.14, white);
  }
  for (let i = 0; i < 20; i++)
    box(g, -8, 0.012, i - 12, 0.14, 0.01, 0.6, white);
  for (let [x, z] of [
    [-5, 1.8],
    [-5, -1.8],
    [6, 5.8],
    [9, 9],
    [7, -6],
    [-9, 7],
  ]) {
    box(g, x, 0.036, z, 0.37, 0.07, 0.37, rubber);
    mesh(g, new T.CylinderGeometry(0.037, 0.155, 0.55), 0xff4a08, x, 0.34, z);
    mesh(g, new T.CylinderGeometry(0.074, 0.1, 0.119), white, x, 0.395, z);
  }
  for (let i = 0; i < 90; i++) {
    let x = Math.random() * 430 - 215,
      z = -110 - Math.random() * 50;
    box(g, x, 3, z, 16, 6 + Math.random() * 13, 13, i % 2 ? metal : white);
    box(g, x, 5, z + 6.6, 16, 2, 1, glass);
    mesh(
      g,
      new T.ConeGeometry(50, 16 + Math.random() * 22, 7),
      0x657988,
      x,
      0,
      z - 90,
    );
  }
  for (let x = -90; x < 130; x += 29) {
    cyl(g, x, 10, -42, 0.14, 20, metal);
    box(g, x, 20, -42, 2.7, 1, 0.44, dark);
    for (let i = 0; i < 4; i++)
      box(g, x - 1 + i * 0.65, 20, -41.75, 0.52, 0.78, 0.1, white);
  }
  let tower = group(g, -48, 0, -95);
  tower.scale.setScalar(0.64);
  cyl(tower, 0, 13, 0, 2, 26, white);
  for (let [y, r, h, c] of [
    [24, 4, 1, white],
    [26, 4.8, 3, glass],
    [28, 5, 0.6, dark],
    [29, 2, 2, white],
    [32, 0.1, 6, dark],
  ])
    cyl(tower, 0, y, 0, r, h, c);
  for (let x of [-23, 19, 33, -45]) {
    let v = group(g, x, 0, -15 - Math.random() * 12);
    box(v, 0, 0.85, 0, 4, 0.95, 1.9, white);
    box(v, -0.85, 1.6, 0, 1.8, 0.72, 1.75, glass);
    box(v, -0.85, 2, 0, 2, 0.14, 1.94, white);
    box(v, 0, 1, 0, 4, 0.2, 1.94, yellow);
    for (let d of [-1, 1]) cyl(v, d * 1.38, 0.42, 0, 0.42, 2, rubber, "z");
  }
  batch(g);
}
export function airplane(id, decals = true) {
  const g = group(),
    helpers = { mesh, group, box, cyl, oval, beam, texture };
  fuselage(g, id, decals, helpers);
  liftingSurfaces(g, id, helpers);
  batch(g);
  const legs = group(g);
  legs.name = "gear";
  landingGear(legs, id, helpers);
  batch(legs);
  return g;
}
function fitCanopy(skirt, s) {
  if (skirt.userData.seal === s.seal) return;
  skirt.userData.seal = s.seal;
  const pos = skirt.geometry.attributes.position;
  const top = fleet[s.a].doors[0][2] + 0.24;
  skirt.userData.path.forEach(([x, fraction], row) => {
    const reach = s.seal ? canopyReach(s, x, fraction * top) : 1.82;
    for (let j = 0; j <= 16; j++) {
      const u = j / 16;
      const folds = j % 2 ? 0.023 : 0;
      const y = fraction * (2.43 + (top - 2.43) * u * s.seal + folds);
      pos.setXYZ(
        row * 17 + j,
        x * (1 + folds),
        y,
        -1.74 - u * (0.08 + s.seal * (reach - 1.82)),
      );
    }
  });
  pos.needsUpdate = true;
  skirt.geometry.computeVertexNormals();
}
function build(s) {
  for (let g of [plane, bridge])
    if (g) {
      scene.remove(g);
      g.traverse((o) => {
        if (o.isMesh && ![cube, ball, rod].includes(o.geometry))
          o.geometry.dispose();
        if (o === obstacle && o.isMesh) o.material.dispose();
        if (o.parent === obstacle && o.isMesh) o.material.dispose();
        if (o === canopy) {
          o.material.dispose();
          materials.delete(o.material);
        }
        if (o.material?.map) {
          o.material.map.dispose();
          o.material.dispose();
          materials.delete(o.material);
        }
      });
    }
  plane = airplane(s.a);
  bridge = group();
  obstacle = s.hazard ? hazardModel(s.hazard.kind) : null;
  if (obstacle) bridge.add(obstacle);

  let glazed = s.m === 1;
  tunnel = group(bridge);
  sleeve = group(tunnel);
  let fixed = group(tunnel);
  for (let t of [fixed, sleeve]) {
    let outer = t === sleeve,
      l = outer ? 15 : 16,
      w = outer ? 1.37 : 1.24,
      h = outer ? 2.86 : 2.64;
    box(t, 0, 1.25, l / 2, w * 2, h, l, glazed ? glass : 0xc6cdd0);
    for (let side of [-1, 1]) {
      for (let i = 0; i < l * 4; i++) {
        if (glazed && i % 5) continue;
        box(t, side * w, 1.25, i * 0.25, 0.048, h, 0.045, white);
      }
      for (let y of [0.04, 2.46])
        box(t, side * w, y, l / 2, 0.105, 0.26, l, white);
      box(t, side * w, 0.42, l / 2, 0.105, 0.22, l, blue);
      if (outer) {
        label(
          t,
          side * (w + 0.06),
          1.58,
          12.4,
          2.28,
          1.29,
          "B12",
          "#ffc122",
          "#151d23",
          (side * Math.PI) / 2,
        );
        for (let y of [2.92, 3.2])
          box(t, side * (w - 0.15), y, l / 2, 0.048, 0.048, l, metal);
        for (let j = 0; j < l; j += 2)
          box(t, side * (w - 0.15), 2.92, j, 0.047, 0.63, 0.047, metal);
      }
    }
    box(t, 0, 1.26 + h / 2, l / 2, w * 2 + 0.12, 0.135, l, white);
    for (let j = 0; j < l; j += 0.54)
      box(t, 0, 1.34 + h / 2, j, w * 2, 0.041, 0.049, metal);
    for (let z of [0.09, l - 0.09])
      box(t, 0, 1.25, z, w * 2 + 0.16, h + 0.19, 0.16, dark);
    batch(t);
  }
  cab = group(bridge);
  cyl(cab, 0, -0.14, 0, 1.62, 0.37, dark);
  cyl(cab, 0, 2.56, 0, 1.63, 0.22, white);
  cyl(cab, 0, 2.7, 0, 1.48, 0.12, metal);
  box(cab, 0, 1.25, 0.44, 2.98, 2.48, 1.44, white);
  box(cab, 0, -0.06, -0.77, 2.98, 0.12, 1.28, metal);
  box(cab, 0, 2.5, -0.77, 3.02, 0.22, 1.35, white);
  for (let d of [-1, 1]) {
    box(cab, 1.43 * d, 0.48, -0.77, 0.14, 1, 1.28, white);
    box(cab, 1.46 * d, 1.65, -0.83, 0.07, 1.42, 1.15, glass);
    box(cab, 1.46 * d, 1.64, -1.39, 0.11, 1.57, 0.12, metal);
    box(cab, 1.5 * d, 0.36, -0.12, 0.05, 0.22, 2.48, blue);
    for (let i = 0; i < 5; i++) {
      let z = -1.38 - i * 0.092;
      box(cab, 1.456 * d, 1.22, z, 0.14, 2.52, 0.095, i % 2 ? dark : 0x46505a);
      box(cab, 0, 2.45, z, 2.94, 0.15, 0.095, i % 2 ? dark : 0x46505a);
    }
    box(cab, 1.39 * d, 1.22, -1.8, 0.09, 2.49, 0.09, rubber);
    box(cab, 1.19 * d, 2.73, -0.76, 0.36, 0.162, 0.18, dark);
    box(cab, 1.19 * d, 2.73, -0.856, 0.3, 0.12, 0.04, white);
  }
  box(cab, 0, -0.01, -1.45, 2.78, 0.17, 0.7, dark);
  box(cab, 0, 0, -1.79, 2.78, 0.18, 0.12, rubber);
  box(
    cab,
    -fleet[s.a].doors[0][1] / 2,
    0.095,
    -1.485,
    0.034,
    0.02,
    0.58,
    0xff4725,
  );
  for (let j = -6; j <= 6; j++)
    box(cab, j * 0.2, 0.08, -1.67, 0.104, 0.02, 0.15, yellow).rotation.y = 0.45;
  beacon = cyl(cab, 1, 2.84, 0, 0.115, 0.19, 0xff8200);
  for (let d of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      box(cab, d * 1.5, 1.7 + 0.075 * i, 0.52, 0.04, 0.035, 0.64, metal);
    box(cab, d * 1.51, 1.62, -0.31, 0.04, 1.52, 0.06, dark);
    box(cab, d * 1.51, 1.62, -1.34, 0.04, 1.52, 0.06, dark);
    box(cab, d * 1.51, 0.89, -0.82, 0.04, 0.05, 1.08, dark);
    box(cab, d * 1.51, 2.36, -0.82, 0.04, 0.05, 1.08, dark);
    for (let i = 0; i < 5; i++)
      box(
        cab,
        d * 1.52,
        -0.12,
        -1.18 + 0.19 * i,
        0.06,
        0.21,
        0.085,
        yellow,
      ).rotation.x = 0.42;
  }
  batch(cab);
  // A flexible skirt spans both jambs and the roof. Keep vertex order
  // fixed so the GPU can reuse the buffers as the seal follows the skin.
  const path = [];
  for (let i = 0; i < 25; i++) path.push([-1.365, i / 24]);
  for (let i = 1; i <= 24; i++) path.push([-1.365 + (i * 2.73) / 24, 1]);
  for (let i = 1; i <= 24; i++) path.push([1.365, 1 - i / 24]);
  const fabric = new T.PlaneGeometry(1, 1, 16, path.length - 1);
  const coating = new T.MeshStandardMaterial({
    color: rubber,
    side: T.DoubleSide,
    roughness: 0.85,
  });
  canopy = mesh(cab, fabric, coating);
  canopy.userData.path = path;
  canopy.frustumCulled = false;
  bogie = group(bridge);
  hoist = group(bridge);
  for (let d of [-1, 1]) {
    cyl(hoist, d * 1.15, 0.5, 0, 0.135, 1, metal);
    cyl(hoist, d * 1.15, 0.28, 0, 0.21, 0.53, 0x345475);
    for (let j of [-1, 1]) {
      let x = d * 1.05 + j * 0.18;
      cyl(bogie, x, 0.47, 0, 0.47, 0.31, rubber, "x");
      cyl(bogie, x, 0.47, 0, 0.29, 0.33, metal, "x");
      cyl(bogie, x, 0.47, 0, 0.16, 0.35, dark, "x");
    }
  }
  box(bogie, 0, 0.69, 0, 2.89, 0.32, 0.46, 0xe6a615);
  box(hoist, 0, 0.45, 0, 2.35, 0.085, 0.23, dark);
  box(hoist, 0, 0.92, 0, 2.48, 0.11, 0.35, metal);
  for (let d of [-1, 1])
    beam(hoist, [0, 0.45, 0], [1.1 * d, 0.9, 0], 0.094, metal);
  batch(hoist);
  batch(bogie);
}
export function camera(i) {
  orbit = pitch = 0;
  zoom = 1;
  view = i;
}
const wheelCamera = new T.PerspectiveCamera(102, 1, 0.035, 700);
let displayCanvas;

// The instrument face is a transparent window in the console overlay.
// Measure the visible canvas (SwiftShader presents to a second canvas).
function consoleLayout() {
  const canvas = displayCanvas.getBoundingClientRect();
  const panel = document.getElementById("cctv")?.getBoundingClientRect();
  const footer = document.querySelector("footer")?.getBoundingClientRect();
  const width = displayCanvas.clientWidth;
  const height = displayCanvas.clientHeight;
  const visible = footer?.height
    ? T.MathUtils.clamp(Math.round(footer.top - canvas.top), 1, height)
    : height;
  const layout = { width, height, visible };
  if (!panel?.width || !panel.height) return layout;
  const x = Math.max(0, Math.floor(panel.left - canvas.left));
  const y = Math.max(0, Math.floor(panel.top - canvas.top));
  const w = Math.min(width, Math.ceil(panel.right - canvas.left)) - x;
  const h = Math.min(height, Math.ceil(panel.bottom - canvas.top)) - y;
  if (w > 1 && h > 1) layout.screen = [x, y, w, h];
  return layout;
}

function aimWheelCamera(s, camera, aspect) {
  // Fixed to the cab's underside, looking down the travel path with
  // the wheel carriage in the lower foreground as a clearance reference.
  camera.position.copy(cab.localToWorld(new V(0, -0.51, -0.34)));
  camera.rotation.set(-1.21, -s.yaw * rad, 0, "YXZ");
  camera.aspect = aspect;
  camera.fov = aspect < 1 ? 113 : 102;
  camera.updateProjectionMatrix();
}

function renderMonitor(s, { width, height, screen }) {
  if (!screen) return;
  aimWheelCamera(s, wheelCamera, screen[2] / screen[3]);
  // WebGPURenderer uses a top-left viewport on both backends. Preserve
  // main-view color while starting with fresh depth for the second lens.
  const clear = renderer.autoClearColor;
  try {
    renderer.autoClearColor = false;
    renderer.setViewport(...screen);
    renderer.setScissor(...screen);
    renderer.setScissorTest(true);
    renderer.render(scene, wheelCamera);
  } finally {
    renderer.setScissorTest(false);
    renderer.setScissor(0, 0, width, height);
    renderer.setViewport(0, 0, width, height);
    renderer.autoClearColor = clear;
  }
}

export async function init(el) {
  renderer = new T.WebGPURenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  await renderer.init();
  // Headless SwiftShader can produce valid GPU frames but fail to composite them.
  const info = renderer.backend.device?.adapterInfo;
  const software =
    info?.isFallbackAdapter ||
    /swiftshader/i.test(info?.architecture + " " + info?.description);
  const c = software ? document.createElement("canvas") : renderer.domElement;
  displayCanvas = c;
  if (software)
    present = c.getContext("2d", { alpha: false, willReadFrequently: true });
  el.prepend(c);
  function resize() {
    stamp = null;
    let w = el.clientWidth,
      h = el.clientHeight;
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
    renderer.setSize(w, h);
    if (present) {
      // Retain the previous image until the first new frame arrives.
      presented = frameId;
      c.style.width = w + "px";
      c.style.height = h + "px";
    }
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(el);
  resize();

  c.onpointerdown = (e) => c.setPointerCapture(e.pointerId);
  c.onpointermove = (e) => {
    if (c.hasPointerCapture(e.pointerId)) {
      orbit = T.MathUtils.clamp(orbit - e.movementX * 0.005, -1.05, 1.45);
      pitch = T.MathUtils.clamp(pitch + e.movementY * 0.005, -0.33, 1);
    }
  };
  c.onwheel = (e) => {
    zoom = T.MathUtils.clamp(zoom * Math.exp(e.deltaY * 0.001), 0.48, 2.2);
  };
  apron();
  return renderer.backend.isWebGPUBackend ? "WebGPU" : "WebGL 2 compatibility";
}
let last,
  stamp,
  frameId = 0,
  presented = 0,
  pendingFrame = false;
export function draw(s) {
  // Software readback can lag by many frames. Drop stale intermediate
  // renders while keeping operator inputs and physics responsive.
  if (pendingFrame) return;
  const layout = consoleLayout();
  if (!layout.width || !layout.height) return;
  cam.aspect = layout.width / layout.visible;
  if (last !== s) {
    last = s;
    build(s);
    stamp = null;
  }
  let blink = !!(
    !s.stop &&
    (s.wait > 0 || s.v || s.spin || s.turn || s.lift) &&
    Math.floor(performance.now() / 400) % 2
  );
  beacon.material.emissive.setHex(blink ? 0xff9a0a : 0);
  let key = [
    layout.visible,
    layout.screen,
    blink,
    s.hazard?.x,
    s.hazard?.phase,
    s.heave,
    s.x,
    s.z,
    s.yaw,
    s.h,
    s.steer,
    s.seal,
    orbit,
    pitch,
    zoom,
    view,
    cam.aspect,
    renderer.domElement.width,
  ].join();
  if (key === stamp) return;
  stamp = key;
  if (obstacle) {
    obstacle.visible = s.hazard.phase !== "clear";
    obstacle.position.set(s.hazard.x, 0, s.hazard.z);
  }
  positionAircraft(plane, s);
  let ang = Math.atan2(s.px - s.x, s.pz - s.z),
    length = Math.hypot(s.x - s.px, s.z - s.pz);
  tunnel.position.set(s.px, 3.55, s.pz);
  tunnel.rotation.set(Math.atan2(3.55 - s.h, length), ang + Math.PI, 0, "YXZ");
  sleeve.position.z = Math.hypot(length, s.h - 3.55) - 15.55;
  cab.position.set(s.x, s.h, s.z);
  cab.rotation.y = -s.yaw * rad;
  fitCanopy(canopy, s);
  bogie.position.set(s.x, 0.001, s.z);
  bogie.rotation.y = -s.steer * rad;
  hoist.position.set(s.x, 0.68, s.z);
  hoist.rotation.y = ang;
  hoist.scale.y = s.h - 0.82;
  // The wheel feed is a fixed under-cab safety camera.
  cam.fov = Math.min(105, (cam.aspect < 1 ? 89 : 76) * zoom);
  cam.position.copy(cab.localToWorld(new V(-0.14, 1.57, -0.48)));
  cam.rotation.set(
    T.MathUtils.clamp(-(view === 1 ? 0.78 : 0.25) - pitch, -1.42, 0.69),
    -s.yaw * rad - (view === 2 ? 0.84 : 0.08) + orbit,
    0,
    "YXZ",
  );
  if (view === 2) {
    aimWheelCamera(s, cam, cam.aspect);
  }
  // Keep the optical center above the desk as its height changes.
  cam.setViewOffset(
    layout.width,
    layout.visible,
    0,
    0,
    layout.width,
    layout.height,
  );
  // The wheel monitor reuses the main camera's map for the same frame.
  sun.shadow.needsUpdate = true;
  renderer.render(scene, cam);
  renderMonitor(s, layout);
  if (present) {
    pendingFrame = true;
    const id = ++frameId;
    queueMicrotask(() =>
      renderer.domElement.toBlob(
        async (blob) => {
          pendingFrame = false;
          if (!blob || id <= presented) return;
          const img = await createImageBitmap(blob);
          if (id > presented) {
            if (present.canvas.width !== img.width)
              present.canvas.width = img.width;
            if (present.canvas.height !== img.height)
              present.canvas.height = img.height;
            present.drawImage(img, 0, 0);
            presented = id;
          }
          img.close();
        },
        "image/jpeg",
        0.94,
      ),
    );
  }
}

export function positionAircraft(model, s) {
  model.position.y = s.heave + s.sill - aircraft[s.a][4];
  model.getObjectByName("gear").position.y = -model.position.y;
}
