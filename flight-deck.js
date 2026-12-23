import * as T from "three/webgpu";
import { embGlazing } from "./emb-glazing.js";
import { wideGlazing } from "./wide-glazing.js";

// Boeing D6-38A004 Rev K PDF pp.26,43. The general arrangement in plan
// gives the reversal in sweep between the centre post and side panels.
// Last side glass has a tighter radius at the two aft corners in elevation.
const maxGlazing = [
  [
    [1.925, 4.198, 0.055],
    [2.12, 4.156, 0.716],
    [1.914, 3.79, 0.784],
    [1.51, 3.788, 0.055],
  ],
  [
    [2.165, 4.136, 0.772],
    [2.617, 4.14, 0.907],
    [2.442, 3.655, 1.079],
    [1.972, 3.776, 0.846],
  ],
  [
    [2.674, 4.18, 0.936],
    [3.162, 4.18, 1.075],
    [3.13, 3.819, 1.243],
    [2.516, 3.649, 1.105],
  ],
];
export const glazing = [maxGlazing, embGlazing, wideGlazing[2], wideGlazing[3]];
const V = T.Vector3;
const mix = (a, b, t) => a.clone().lerp(b, t);
const panels = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.55,
  side: T.DoubleSide,
});

function glassPaint(c, id, i, side) {
  const dark = id === 3 || id === 1;
  c.scale(512, 512);
  c.fillStyle = id === 3 ? "#121b25" : "#eef2f4";
  c.fillRect(0, 0, 1, 1);
  // Radii of the corner fillets vary from the almost square MAX centre
  // windshield to the swept aft corner of the 787's single side pane.
  const shape = [
    [
      [0.025, 0.05, 0.04, 0.04],
      [0.055, 0.04, 0.08, 0.04],
      [0.04, 0.23, 0.19, 0.05],
    ],
    [
      [0.08, 0.065, 0.085, 0.05],
      [0.08, 0.17, 0.22, 0.09],
    ],
    [
      [0.12, 0.11, 0.075, 0.075],
      [0.1, 0.41, 0.22, 0.08],
    ],
    [
      [0.1, 0.1, 0.11, 0.105],
      [0.09, 0.12, 0.1, 0.125],
      [0.09, 0.32, 0.33, 0.13],
    ],
  ][id][i];
  for (const [d, col] of [
    [0.004, "#67707a"],
    [0.012, dark ? "#28313b" : "#d6dbdd"],
    [0.022, "#243444"],
    [0.033, "#101720"],
  ]) {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(d, d, 1 - 2 * d, 1 - 2 * d, shape);
    c.fill();
  }
  c.clip();
  const sky = c.createLinearGradient(
    0.45,
    0,
    0.45 + side * (0.07 + 0.06 * i),
    1,
  );
  const colors =
    id === 1
      ? ["#091325", "#0b1830", "#16253b", "#10192a", "#0a1019"]
      : i
        ? ["#081626", "#172a3d", "#34495b", "#243345", "#0c1622"]
        : ["#142637", "#2c465e", "#455c70", "#304052", "#101c28"];
  colors.forEach((col, k) =>
    sky.addColorStop([0, 0.42, 0.69, 0.73, 1][k], col),
  );
  c.fillStyle = sky;
  c.fillRect(0, 0, 1, 1);
  // Shaded flight deck, reflected horizon and terminal mullions.
  c.fillStyle = "#09152095";
  c.beginPath();
  c.moveTo(0, 0.95);
  c.lineTo(0.39, 0.78);
  c.lineTo(1, 0.81);
  c.lineTo(1, 1);
  c.lineTo(0, 1);
  c.fill();
  for (let k = 0; k < 17; k++) {
    c.fillStyle = k % 4 ? "#d1e8f112" : "#0e263648";
    c.fillRect(
      k * 0.063,
      0.69 + 0.009 * (k % 3) + side * (k - 9) * 0.004,
      0.052,
      0.05,
    );
  }
  c.fillStyle = "#d0ecff0c";
  c.beginPath();
  c.moveTo(0.72, 0);
  c.lineTo(0.93, 0);
  c.lineTo(0.45, 1);
  c.lineTo(0.31, 1);
  c.fill();
  c.lineWidth = 0.07;
  c.strokeStyle = "#07111764";
  c.strokeRect(0.04, 0.04, 0.92, 0.92);
}

export function cockpit(g, id, f, side, decals, helpers, sections, steps, map) {
  const { mesh, texture, beam } = helpers;
  const n = f.doors[0][0];
  const panes = glazing[id].map((p) =>
    p.map(([x, y, z]) => new V(x - n, y, z * side)),
  );
  // Planning outlines include the frame. Extend the recessed trim into
  // the pillars, with model-specific paint widths from oblique references.
  const margin = [0.01, 0.045, 0.039, 0.013][id];
  for (let i = 0; i < panes.length - 1; i++) {
    for (const [l, r] of [
      [1, 0],
      [2, 3],
    ]) {
      const a = panes[i][l],
        b = panes[i + 1][r];
      const step = b
        .clone()
        .sub(a)
        .multiplyScalar([0.12, 0.31, 0.22, 0.07][id]);
      a.add(step);
      b.sub(step);
    }
  }
  for (const i of [0, 3]) panes[0][i].z -= side * margin;
  const start = sections.findIndex(([x]) => x + n > (id === 3 ? 1.16 : 0.8));
  const end = sections.findIndex(
    ([x]) => x > panes.at(-1)[2].x + (id < 2 ? 0.76 : 1.13),
  );
  const bottom = steps / 2 - 5;
  const upper = [],
    lower = [];
  const pos = [],
    cols = [],
    index = [];
  const base = new T.Color(0xffffff),
    mask = new T.Color(0x111923);
  const trim = id === 3 ? mask : base;
  function point(p, c = trim) {
    pos.push(p.x, p.y, p.z);
    cols.push(c.r, c.g, c.b);
    return pos.length / 3 - 1;
  }
  function quad(a, b, c, d) {
    index.push(a, b, c, a, c, d);
  }
  function strip(a, b) {
    const [tl, tr, br, bl] = [
      point(a[0]),
      point(b[0]),
      point(b[1]),
      point(a[1]),
    ];
    quad(tl, bl, br, tr);
  }
  const center = panes[0]
    .filter((_, i) => i === 0 || i === 3)
    .map((v) => new V(v.x, v.y, 0));
  upper.push(center[0]);
  lower.push(center[1]);
  let prev = center;
  for (const [i, [a, b, c, d]] of panes.entries()) {
    strip(prev, [a, d]);
    prev = [b, c];
    function surface(u, v) {
      const p = mix(mix(a, b, u), mix(d, c, u), v);
      const curvature = 4 * u * (1 - u);
      if (i === 2 && id === 3) {
        p.x += 0.08 * 4 * v * (1 - v) * u * u;
      }
      if (!i) {
        p.x -= curvature * [0, 0.073 + 0.078 * v, 0.075, 0.058][id];
      } else p.z += side * curvature * [0.002, 0.035, 0.069, 0.028][id];
      return p;
    }
    const geo = new T.BufferGeometry(),
      xyz = [],
      uv = [],
      idx = [];
    const cols = 24,
      rows = 16;
    for (let k = 0; k <= cols; k++) {
      upper.push(surface(k / cols, 0));
      lower.push(surface(k / cols, 1));
      for (let j = 0; j <= rows; j++) {
        const u = k / cols,
          v = j / rows,
          p = surface(u, v),
          q = xyz.length / 3;
        xyz.push(...p.toArray());
        uv.push(u, 1 - v);
        if (j && k)
          idx.push(q - rows - 2, q - rows - 1, q, q - rows - 2, q, q - 1);
      }
    }
    if (side < 0) idx.reverse();
    geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = decals
      ? new T.MeshStandardMaterial({
          map: texture(512, 512, (ctx) => glassPaint(ctx, id, i, side)),
          roughness: 0.22,
          metalness: 0.21,
          side: T.DoubleSide,
        })
      : 0x15293b;
    const glass = mesh(g, geo, m);
    glass.name = "Windshield " + side + " " + i;
    glass.castShadow = false;
    if (!i) {
      const wiper = (u, v) => {
        let p = surface(u, v);
        p.x -= 0.019;
        p.y += 0.011;
        return p.toArray();
      };
      if (id === 1 || id === 2) {
        beam(g, wiper(0.12, 1.11), wiper(0.065, 0.49), 0.019, 0x18212c);
        for (let k = 0; k < 8; k++)
          beam(
            g,
            wiper(0.06, 0.14 + k * 0.096),
            wiper(0.06, 0.14 + (k + 1) * 0.096),
            0.019,
            0x101922,
          );
      } else {
        beam(g, wiper(1.035, 1.075), wiper(0.56, 0.87), 0.016, 0x18212c);
        for (let k = 0; k < 8; k++)
          beam(
            g,
            wiper(0.14 + 0.094 * k, 0.85),
            wiper(0.14 + 0.094 * (k + 1), 0.85),
            0.014,
            0x16202a,
          );
      }
    }
  }
  // Join the surveyed windshield boundary to the round barrel. Work in
  // station and angle around the section so the shoulders retain volume.
  const polar = (p) => {
    let k = 1;
    while (k < sections.length - 1 && sections[k][0] < p.x) k++;
    const a = sections[k - 1],
      b = sections[k],
      t = (p.x - a[0]) / (b[0] - a[0]);
    const top = a[1] + t * (b[1] - a[1]),
      low = a[2] + t * (b[2] - a[2]),
      r = a[3] + t * (b[3] - a[3]);
    return Math.atan2(Math.abs(p.z) / r, (2 * p.y - top - low) / (top - low));
  };
  function skin(x, theta) {
    let k = 1;
    while (k < sections.length - 1 && sections[k][0] < x) k++;
    const a = sections[k - 1],
      b = sections[k],
      t = (x - a[0]) / (b[0] - a[0]);
    const top = a[1] + t * (b[1] - a[1]),
      low = a[2] + t * (b[2] - a[2]),
      r = a[3] + t * (b[3] - a[3]);
    return new V(
      x,
      (top + low + (top - low) * Math.cos(theta)) / 2,
      side * r * Math.sin(theta),
    );
  }
  // Parameterize the windscreen, side panes and back edge separately.
  // In plan, the upper frame turns through nearly 90 degrees at the post.
  const outer = [];
  const boundary = (k, j) =>
    outer.push(skin(sections[k][0], Math.PI * (1 - j / steps)));
  const cap = sections.findIndex(([x]) => x > center[0].x + 0.38);
  for (let k = cap; k < end; k++) boundary(k, steps);
  const crownEnd = outer.length;
  for (let j = steps; j > bottom; j--) boundary(end, j);

  for (let k = end; k > start; k--) boundary(k, bottom);
  const cheekEnd = outer.length;
  for (let j = bottom; j <= steps; j++) boundary(start, j);
  const rear = Array.from({ length: 15 }, (_, k) =>
    mix(prev[0], prev[1], (k + 1) / 16).add(
      new V(id === 3 ? (0.08 * 4 * (k + 1) * (15 - k)) / 256 : 0, 0, 0),
    ),
  );
  const inner = [...upper, ...rear, ...lower.reverse()];
  function fractions(points, breaks) {
    const ts = [0];
    for (let j = 1; j < breaks.length; j++) {
      const l = breaks[j - 1],
        h = breaks[j];
      for (let k = l + 1; k <= h; k++)
        ts.push(ts.at(-1) + points[k].distanceTo(points[k - 1]));
      for (let k = l + 1; k <= h; k++)
        ts[k] = j - 1 + (ts[k] - ts[l]) / (ts[h] - ts[l]);
    }
    return ts;
  }
  const u = fractions(inner, [
    0,
    25,
    upper.length - 1,
    upper.length + 15,
    inner.length - 26,
    inner.length - 1,
  ]);
  const v = fractions(outer, [
    0,
    crownEnd,
    crownEnd + 19,
    crownEnd + 40,
    cheekEnd,
    outer.length - 1,
  ]);
  const samples = [...new Set([...u, ...v])].sort((a, b) => a - b);
  function lookup(list, ts, t) {
    let k = 1;
    while (k < list.length - 1 && ts[k] < t) k++;
    return mix(
      list[k - 1],
      list[k],
      T.MathUtils.clamp((t - ts[k - 1]) / (ts[k] - ts[k - 1]) || 0, 0, 1),
    );
  }
  const blends = [];
  let last;
  for (const t of samples) {
    const p = lookup(inner, u, t),
      q = lookup(outer, v, t),
      a = polar(p),
      b = polar(q);
    const diff = p.clone().sub(skin(p.x, a));
    const line = [];
    for (let k = 0; k <= 14; k++) {
      let w = k / 14;
      if (id === 3) {
        // Taper the paint at the two aft corners of the A350 mask.
        const corner = Math.min(Math.abs(t - 2), Math.abs(t - 3));
        const width = 0.112 - 0.077 * Math.exp(-corner * 15);
        const extent = width / Math.max(0.4, p.distanceTo(q));
        w =
          k < 3
            ? (extent * k) / 2
            : k === 3
              ? extent + 0.003
              : extent + 0.003 + ((1 - extent - 0.003) * (k - 3)) / 11;
      }
      const p0 = skin(p.x + (q.x - p.x) * w, a + (b - a) * w).addScaledVector(
        diff,
        (1 - w) ** 2,
      );
      const color = base.clone();
      if (id === 3 && k <= 2) color.copy(mask);
      const vi = point(p0, color);
      line.push(vi);
      const theta = a + (b - a) * w;
      const tx = skin(p0.x + 0.001, theta).sub(skin(p0.x - 0.001, theta));
      const tt = skin(p0.x, theta + 0.001).sub(skin(p0.x, theta - 0.001));
      blends.push([vi, tt.cross(tx).multiplyScalar(side).normalize(), w]);
      if (last && k) quad(last[k - 1], line[k - 1], line[k], last[k]);
    }
    last = line;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
  if (side < 0) index.reverse();
  geo.setIndex(index);
  geo.computeVertexNormals();
  const attr = geo.attributes.normal;
  for (const [i, norm, t] of blends) {
    const normal = new V().fromBufferAttribute(attr, i);
    if (normal.dot(norm) < 0) normal.negate();
    normal.lerp(norm, 0.37 + 0.63 * t).normalize();
    attr.setXYZ(i, normal.x, normal.y, normal.z);
  }
  const uv = [];
  for (let k = 0; k < pos.length; k += 3)
    uv.push((pos[k] + n) / (8 + n), 0.5 + (pos[k + 1] - f.center) / f.depth);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const fairing = mesh(
    g,
    geo,
    map
      ? new T.MeshStandardMaterial({
          map,
          vertexColors: true,
          side: T.DoubleSide,
          roughness: 0.39,
          metalness: 0.055,
        })
      : panels,
  );
  fairing.name = "Flight deck shell " + side;
  return (row, j) => row > start && row <= end && j > bottom;
}
