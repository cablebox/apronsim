import { graphics } from "./graphics.js";
import * as T from "three/webgpu";
import { updateFinish } from "./finish.js";

export function generator(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

// Paint a cylindrical cloud band into the common sky for the main view and CCTV.
function skyMap(map, colors, cloud, night) {
  const rnd = generator(619);
  const canvas = map.image,
    c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  const grad = c.createLinearGradient(0, 0, 0, h);
  colors.forEach((col, i) =>
    grad.addColorStop([0, 0.31, 0.437, 0.499, 1][i], "#" + col.getHexString()),
  );
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  const field = document.createElement("canvas");
  field.width = 512;
  field.height = 96;
  const f = field.getContext("2d");
  const data = f.createImageData(512, 96);
  const noise = Array.from({ length: 256 * 256 }, rnd);
  function sample(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j;
    const at = (dx, dy) => noise[((j + dy) & 255) * 256 + ((i + dx) & 255)];
    return (
      ((1 - u) * at(0, 0) + u * at(1, 0)) * (1 - v) +
      ((1 - u) * at(0, 1) + u * at(1, 1)) * v
    );
  }
  for (let j = 0; j < 96; j++)
    for (let i = 0; i < 512; i++) {
      let value = 0;
      for (let k = 1; k <= 32; k *= 2)
        value += sample((k * i) / 30, (k * j) / 9) / k;
      const a = 4 * (j * 512 + i),
        edge = Math.sin((Math.PI * j) / 96);
      const tone = cloud > 0.5 ? Math.round(40 + value * 83) : 247;
      data.data[a] = tone;
      data.data[a + 1] = tone;
      data.data[a + 2] = tone;
      data.data[a + 3] =
        Math.min(1, Math.max(0, (value - 0.84) * 1.7)) *
        edge *
        100 *
        (1 - night * 0.83);
    }
  f.putImageData(data, 0, 0);
  c.drawImage(field, 0, h * 0.233, w, h * 0.259);
  map.needsUpdate = true;
}

const presets = {
  day: [0x356cb1, 0x589cda, 0xa6d2f1, 0xe5eff6, 0xe0e5eb],
  dusk: [0x162449, 0x524f86, 0xe48a73, 0xffcc8d, 0x95645d],
  night: [0x060b1b, 0x101e3e, 0x233657, 0x445171, 0x151e32],
};
export function atmosphere(
  scene,
  sun,
  ground,
  lights,
  buildings,
  texture,
  compact,
) {
  const map = texture(1024, 512, () => {});
  const sky = new T.Mesh(
    new T.SphereGeometry(500, 48, 40),
    new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false }),
  );
  const hemi = new T.HemisphereLight();
  const work = new T.PointLight(0xfff0cf, 0, 13, 1.55);
  const flood = new T.PointLight(0xc8defe, 0, 38, 1.7);
  flood.position.set(-5, 13, 8);
  scene.add(sky, hemi, work, flood);
  // A single batch of depth-tested streaks around the outside of the bridge.
  const rnd = generator(130);
  const count = compact ? 1850 : 4400;
  const drops = Array.from({ length: count }, () => [
    (rnd() - 0.5) * 28,
    rnd() * 14,
    (rnd() - 0.5) * 22,
    0.105 + 0.14 * rnd(),
  ]);
  const geometry = new T.BufferGeometry();
  const attr = new T.BufferAttribute(new Float32Array(count * 6), 3).setUsage(
    T.DynamicDrawUsage,
  );
  geometry.setAttribute("position", attr);
  const rain = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      color: 0xe2f2ff,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  rain.frustumCulled = false;
  scene.add(rain);
  const halo = texture(96, 96, (c) => {
    const glow = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [r, col] of [
      [0, "#fff"],
      [0.1, "#ffeecdcc"],
      [0.3, "#ffe8ba45"],
      [1, "#ffe8ba00"],
    ])
      glow.addColorStop(r, col);
    c.fillStyle = glow;
    c.fillRect(0, 0, 96, 96);
  });
  const glowMat = new T.SpriteMaterial({
    map: halo,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (let x = -90; x < 130; x += 29) {
    const lamp = new T.Sprite(glowMat);
    lamp.position.set(x, 20, -41.42);
    lamp.scale.set(8, 7, 1);
    scene.add(lamp);
  }
  let prev = "";
  function update(s, time) {
    ground.locate(s);
    const light = s.light || "day",
      weather = s.weather || "clear";
    const key = light + weather + graphics.glow + graphics.rain,
      wet = weather === "rain",
      fog = weather === "fog";
    const night = light === "night" ? 1 : light === "dusk" ? 0.48 : 0;
    if (prev !== key) {
      prev = key;
      const cloud = fog ? 0.98 : wet ? 0.88 : 0;
      const colors = presets[light].map((hex, i) => {
        const base = new T.Color(hex);
        const overcast = new T.Color(fog ? 0xc6ced3 : 0x717f91).multiplyScalar(
          (0.36 + 0.15 * Math.min(3, i)) * (1 - night * 0.91),
        );
        return base.lerp(overcast, cloud);
      });
      skyMap(map, colors, cloud, night);
      scene.fog.color.copy(colors[3]);
      scene.fog.density = fog ? 0.052 : wet ? 0.013 : 0.0047;
      hemi.color.setHex(0xe4efff).lerp(new T.Color(0x7496d8), night);
      hemi.groundColor.setHex(0xb0b9c9).lerp(new T.Color(0x605b78), night);
      hemi.intensity = (1.55 + cloud * 0.64) * (1 - 0.46 * night);
      sun.color.setHex(
        light === "day" ? 0xfff1dc : light === "dusk" ? 0xff9d62 : 0x88adff,
      );
      sun.intensity =
        (light === "night" ? 0.26 : light === "dusk" ? 1.47 : 2.15) *
        (1 - 0.91 * cloud);
      sun.position.set(-25, light === "dusk" ? 17 : 38, 18).setLength(49);
      work.intensity = night * 12 + cloud * 3.6;
      flood.intensity = night * 88 + cloud * 18;
      lights.emissiveIntensity = night * 4 + cloud * 0.35;
      glowMat.opacity =
        graphics.glow === "off" ? 0 : night * 0.91 + cloud * 0.21;
      buildings(night);
      ground.update(wet, colors[2], night);
      rain.visible = wet && graphics.rain === "on";
      rain.material.opacity = night > 0.8 ? 0.34 : 0.48;
      updateFinish({
        sun: sun.position.clone().normalize(),
        sky: colors[2],
        ground: new T.Color(wet ? 0x555f6c : 0x93928d).multiplyScalar(
          1 - 0.82 * night,
        ),
        cloud,
        wet: wet ? 1 : 0,
      });
    }
    work.position.set(s.x, s.h + 1.65, s.z - 1.75);
    if (rain.visible) {
      let i = 0;
      for (const [x0, y0, z0, l] of drops) {
        const y = 14 - ((14 - y0 + time * 10.6) % 14);
        const x = x0 - y * 0.14,
          z = z0 + 5;
        const underCover =
          z > s.z - 2.12 &&
          Math.abs(x - s.x) < 1.94 &&
          y < s.h + 2.7 &&
          y > s.h - 0.3;
        // Do not rain through the tunnel or between the operator and the closed seal.
        const covered =
          underCover ||
          (s.seal > 0 &&
            z > 0 &&
            z < s.z &&
            Math.abs(x - s.x) < 1.95 &&
            y > s.h - 0.2 &&
            y < s.h + 2.6);
        if (covered) continue;
        attr.setXYZ(i++, x, y, z);
        attr.setXYZ(i++, x + l * 0.14, y - l, z);
      }
      geometry.setDrawRange(0, i);
      attr.needsUpdate = true;
    }
  }
  return update;
}
