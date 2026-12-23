import * as T from "three/webgpu";
import {
  dot,
  float,
  mix,
  normalView,
  positionViewDirection,
  reflectVector,
  sin,
  smoothstep,
  texture,
  uniform,
  vec3,
  vec4,
} from "three/tsl";

const sunDir = uniform(new T.Vector3(-25, 38, 18).normalize());
const skyColor = uniform(new T.Color(0x78b0e5));
const apronColor = uniform(new T.Color(0x858687));
const overcast = uniform(0);
const water = uniform(0);

export function updateFinish({ sun, sky, ground, cloud, wet } = {}) {
  if (sun) sunDir.value.copy(sun).normalize();
  if (sky) skyColor.value.copy(sky);
  if (ground) apronColor.value.copy(ground);
  if (cloud != null) overcast.value = cloud;
  if (wet != null) water.value = wet;
}

// Approximate the low-frequency apron environment in world space. Both
// cameras get the correct sightline without another scene render or PMREM.
const r = reflectVector;
const daylight = smoothstep(0.015, 0.32, skyColor.g);
const sunset = dot(r, sunDir).max(0);
const horizon = r.y.abs().mul(2.8).clamp().oneMinus();
const blue = skyColor.mul(vec3(0.8, 0.89, 1.02));
const mist = skyColor.mul(0.65).add(vec3(0.53, 0.49, 0.42).mul(daylight));
const sky = mix(
  blue,
  mist,
  horizon.mul(0.9).add(overcast.mul(0.35)).clamp(),
).add(
  vec3(1.0, 0.78, 0.51)
    .mul(sunset.pow(16))
    .mul(overcast.oneMinus())
    .mul(daylight)
    .mul(0.42),
);
const ground = mix(apronColor.mul(0.5), sky.mul(0.64), water.mul(horizon));
const background = mix(ground, sky, smoothstep(-0.035, 0.065, r.y));

// The terminal faces the stand. Vary the roofline by azimuth, and soften
// the distant reflected bays on painted panels more than on curved glass.
const height = r.z
  .max(0)
  .mul(0.18)
  .add(sin(r.x.mul(16)).mul(0.018))
  .add(0.052);
const skyline = smoothstep(-0.055, -0.018, r.y).mul(
  smoothstep(height.sub(0.015), height.add(0.012), r.y).oneMinus(),
);
const bays = smoothstep(0.18, 0.6, sin(r.x.mul(134)))
  .mul(smoothstep(0, 0.036, r.y))
  .mul(smoothstep(0.076, 0.096, r.y).oneMinus());
const lights = mix(vec3(0.85, 0.55, 0.3), sky.mul(0.55), daylight);
const facade = sky.mul(0.17).add(lights.mul(bays));
const facing = dot(normalView, positionViewDirection).abs().clamp();
const grazing = facing.oneMinus().pow(5);

// Use the existing diffuse atlas as an opaque RGB + coverage texture.
// The canvas alpha channel is reserved for glazed areas, saving a second
// atlas and avoiding a separate draw call for each passenger window.
export function aircraftFinish(map, { deck = false, fairing = false } = {}) {
  const material = new T.MeshStandardNodeMaterial({
    map,
    vertexColors: fairing,
    side: deck || fairing ? T.DoubleSide : T.FrontSide,
  });
  const sample = texture(map);
  const pane = sample.a.oneMinus().mul(2).clamp();
  material.colorNode = vec4(sample.rgb, 1);
  const rough = mix(float(0.37), float(0.23), water);
  material.roughnessNode = mix(rough, float(0.18), pane);
  const sharpness = mix(water.mul(0.28).add(0.22), float(0.94), pane);
  const environment = mix(background, facade, skyline.mul(sharpness));
  const reflectance = mix(float(0.036), float(deck ? 0.145 : 0.105), pane);
  const fresnel = mix(reflectance, float(0.68), grazing);
  const interior = vec3(1, 0.71, 0.44)
    .mul(daylight.oneMinus())
    .mul(pane)
    .mul(deck ? 0.009 : 0.056);
  material.emissiveNode = environment.mul(fresnel).add(interior);
  return material;
}
