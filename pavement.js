import * as T from "three/webgpu";
import {
  uniform,
  texture as sample,
  reflectVector,
  positionWorld,
  vec3,
  mix,
  float,
  smoothstep,
} from "three/tsl";
import { fleet } from "./fleet.js";
import { generator } from "./atmosphere.js";

// Draw rubber streaks and concrete aggregate once, with a repeatable seed.
export function wear(c, w, h, rnd) {
  for (let j = 0; j < 20; j++) {
    const x = rnd() * w,
      y = rnd() * h,
      angle = (j % 3 === 1 ? 0.5 : 0) * Math.PI + 0.1 * rnd() - 0.05;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    const length = 110 + rnd() * 620,
      bend = (rnd() - 0.5) * 240;
    for (let k = 0; k < 15; k++) {
      const d = (k % 2) * 114 + 19 * rnd();
      c.beginPath();
      c.moveTo(0, d);
      c.quadraticCurveTo(
        length * 0.52,
        d,
        length * (0.9 + rnd() * 0.11),
        d + bend,
      );
      c.lineWidth = rnd() * 3 + 1;
      c.strokeStyle = "rgba(30,31,34,.036)";
      c.stroke();
    }
    c.restore();
  }
}

export function wetApron(materialTexture, texture) {
  const rnd = generator(9354);
  const water = uniform(0),
    sky = uniform(new T.Color()),
    lamp = uniform(0);
  const wetMap = texture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#202020";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1000; i++) {
      const x = rnd() * w,
        y = rnd() * h,
        r = 2 + 28 * rnd();
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "#ffffff75");
      g.addColorStop(1, "#ffffff00");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  wetMap.colorSpace = T.NoColorSpace;
  wetMap.wrapS = wetMap.wrapT = T.RepeatWrapping;
  wetMap.repeat.set(32, 45);
  const patch = sample(wetMap).r;
  const surface = smoothstep(0.17, 0.85, patch).mul(0.65).add(0.32).mul(water);
  const mat = new T.MeshStandardNodeMaterial({ map: materialTexture });
  mat.roughnessNode = mix(float(0.92), float(0.12), surface);
  const facing = reflectVector.y.abs().oneMinus().clamp();
  const gloss = facing.pow(3).mul(0.54).add(0.08).mul(surface);
  // Streaks below the facing floodlight masts. World-space sightlines also
  // work for the downward camera, without rendering the scene a third time.
  const distance = positionWorld.z.add(42);
  const x = positionWorld.x.add(
    reflectVector.x.mul(distance).div(reflectVector.z.negate().max(0.1)),
  );
  const col = x.add(3).div(29).add(0.5).fract().sub(0.5).abs();
  const flood = col
    .mul(22)
    .add(1)
    .pow(-3)
    .mul(smoothstep(0.1, 0.6, reflectVector.z.negate()))
    .mul(lamp);
  // Soften and suppress sky and lamp light under the hull and active GSE.
  const hull = uniform(new T.Vector4()),
    vehicle = uniform(new T.Vector4());
  function clearance(bounds) {
    const delta = positionWorld.xz.sub(bounds.xy).abs().sub(bounds.zw);
    return smoothstep(-0.35, 0.65, delta.x.max(delta.y));
  }
  const visibility = clearance(hull).mul(clearance(vehicle));
  mat.emissiveNode = sky
    .add(vec3(1, 0.78, 0.52).mul(flood))
    .mul(gloss)
    .mul(visibility);
  mat.colorNode = sample(materialTexture)
    .rgb.mul(mix(vec3(0.28, 0.34, 0.4), vec3(1), water.oneMinus()))
    .mul(visibility.mul(0.39).add(0.61));
  return {
    mat,
    locate(s) {
      const f = fleet[s.a],
        o = s.hazard;
      hull.value.set(
        (s.training?.pushback || 0) * 65 + f.body / 2 - f.doors[0][0],
        0,
        f.body / 2 - 1,
        f.width * 0.42,
      );
      if (o && o.phase !== "clear")
        vehicle.value.set(o.x, o.z, o.width / 2, o.depth / 2);
      else vehicle.value.set(500, 500, 0, 0);
    },
    update(wet, tint, night) {
      water.value = wet ? 1 : 0;
      sky.value.copy(tint);
      lamp.value = night * 4;
    },
  };
}
