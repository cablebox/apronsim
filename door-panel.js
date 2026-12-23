import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { halfBreadth } from "./fleet.js";
import { handleLayout } from "./door-paint.js";

export function doorOutline(x, w, h, sill) {
  const r = 0.145,
    edges = [];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j <= 8; j++) {
      const a = ((i + j / 8) * Math.PI) / 2;
      edges.push(
        new T.Vector2(
          x + (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r) + r * Math.cos(a),
          sill + (i < 2 ? h - r : r) + r * Math.sin(a),
        ),
      );
    }
  }
  return edges;
}

// Clip just the affected hull triangles against the same rounded opening
// traced by the seal. Interpolate the existing normals and atlas coordinates.
export function cutDoor(v, normals, uv, indices, w, h, sill) {
  const edges = doorOutline(0, w, h, sill),
    out = [];
  function split(a, b, t) {
    const k = v.length / 3;
    for (const [attr, n] of [
      [v, 3],
      [normals, 3],
      [uv, 2],
    ])
      for (let j = 0; j < n; j++)
        attr.push(T.MathUtils.lerp(attr[a * n + j], attr[b * n + j], t));
    return k;
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2];
    if (
      Math.min(v[a * 3], v[b * 3], v[c * 3]) >= w / 2 ||
      Math.max(v[a * 3], v[b * 3], v[c * 3]) <= -w / 2 ||
      Math.min(v[a * 3 + 1], v[b * 3 + 1], v[c * 3 + 1]) >= sill + h ||
      Math.max(v[a * 3 + 1], v[b * 3 + 1], v[c * 3 + 1]) <= sill
    ) {
      out.push(a, b, c);
      continue;
    }
    let poly = [a, b, c];
    for (let j = 0; j < edges.length && poly.length; j++) {
      const p = edges[j],
        q = edges[(j + 1) % edges.length];
      const dist = (k) =>
        (q.x - p.x) * (v[k * 3 + 1] - p.y) - (q.y - p.y) * (v[k * 3] - p.x);
      const inside = [],
        outside = [];
      let prev = poly.at(-1),
        d = dist(prev);
      for (const k of poly) {
        const e = dist(k);
        if (e < 0 !== d < 0) {
          const x = split(prev, k, d / (d - e));
          inside.push(x);
          outside.push(x);
        }
        (e < 0 ? outside : inside).push(k);
        prev = k;
        d = e;
      }
      for (let k = 2; k < outside.length; k++)
        out.push(outside[0], outside[k - 1], outside[k]);
      poly = inside;
    }
  }
  return out;
}

export function doorPanel(g, id, material, { mesh, texture }, f) {
  const panel = new T.Group();
  panel.name = "L1Panel";
  g.add(panel);
  const [nose, w, h, delta] = f.doors[0],
    sill = f.sills[f.nominal] + delta;
  const { x, aboveSill, len, pivot } = handleLayout(id, w);
  const y = sill + aboveSill;
  // Refine the skin only at the finger pocket and rounded corners.
  const xs = [],
    ys = [];
  function samples(dst, start, end, step) {
    const count = Math.ceil((end - start) / step);
    for (let i = 0; i <= count; i++)
      dst.push(start + ((end - start) * i) / count);
  }
  samples(xs, -w / 2, w / 2, 0.057);
  samples(ys, sill, sill + h, 0.046);
  for (let j = 1; j <= 8; j++) {
    const inset = 0.145 * (1 - Math.cos((j * Math.PI) / 16));
    ys.push(sill + inset, sill + h - inset);
  }
  for (const s of [-1, 1]) {
    const center = x + s * (len / 2 - 0.009);
    samples(xs, center - 0.018, center + 0.018, 0.003);
  }
  samples(ys, y - 0.049, y + 0.035, 0.003);
  xs.sort((a, b) => a - b);
  ys.sort((a, b) => a - b);
  const pos = [],
    uv = [],
    idx = [];
  for (const Y of ys) {
    const corner = Math.max(0, 0.145 - Math.min(Y - sill, sill + h - Y));
    const width =
      w / 2 - 0.145 + Math.sqrt(Math.max(0, 0.145 ** 2 - corner ** 2));
    for (const X0 of xs) {
      const X = (X0 * width) / (w / 2);
      const dx = Math.max(0, Math.abs(X - x) - len / 2 + 0.024);
      const dy = Math.max(0, Math.abs(Y - y + 0.007) - 0.014);
      const depth =
        0.018 * T.MathUtils.smoothstep(0.024 - Math.hypot(dx, dy), 0, 0.01);
      const k = pos.length / 3;
      pos.push(X, Y, halfBreadth(f, X, Y) - depth);
      uv.push((X + nose) / (8 + nose), 0.5 + (Y - f.center) / f.depth);
      if (k >= xs.length && k % xs.length)
        idx.push(
          k - xs.length - 1,
          k - xs.length,
          k,
          k - xs.length - 1,
          k,
          k - 1,
        );
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mesh(panel, geo, material);

  // A single draw for the closed lever, pivot, hub screw and push pad.
  const parts = [];
  function fitting(
    cx,
    cy,
    width,
    height,
    r,
    front,
    back,
    color,
    label = false,
  ) {
    const a = width / 2,
      b = height / 2;
    const shape = new T.Shape();
    shape.absarc(a - r, b - r, r, 0, Math.PI / 2);
    shape.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
    shape.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
    shape.absarc(a - r, -b + r, r, Math.PI * 1.5, Math.PI * 2);
    const part = new T.ExtrudeGeometry(shape, {
      depth: front - back,
      bevelSize: 0.001,
      bevelThickness: 0.001,
      bevelSegments: 2,
      curveSegments: 4,
    });
    const { position, uv } = part.attributes,
      colors = [],
      paint = new T.Color(color);
    for (let k = 0; k < position.count; k++) {
      const u = position.getX(k),
        v = position.getY(k);
      uv.setXY(
        k,
        label ? 0.5 + u / width : 0.02,
        label ? 0.5 + v / height : 0.02,
      );
      const X = cx + u,
        Y = cy + v;
      position.setXYZ(k, X, Y, halfBreadth(f, X, Y) + back + position.getZ(k));
      colors.push(paint.r, paint.g, paint.b);
    }
    part.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    part.computeVertexNormals();
    parts.push(part);
  }
  const center = y + 0.005;
  fitting(
    x + 0.003,
    center,
    len - 0.049,
    0.031,
    0.007,
    0.001,
    -0.011,
    0xc5cfd5,
  );
  fitting(pivot, center, 0.045, 0.045, 0.022, 0.003, -0.019, 0x788690);
  fitting(pivot, center, 0.035, 0.035, 0.017, 0.005, 0.003, 0xd5dee3);
  fitting(pivot, center, 0.011, 0.011, 0.005, 0.007, 0.005, 0x495866);
  fitting(
    x + len / 2 - 0.057,
    center,
    0.052,
    0.024,
    0.004,
    0.003,
    0.001,
    0xf0f3f5,
    true,
  );
  const map = texture(160, 80, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 160, 80);
    c.fillStyle = "#1c2a35";
    c.font = "bold 42px Arial";
    c.textAlign = "center";
    c.fillText("PUSH", 80, 55);
  });
  mesh(
    panel,
    mergeGeometries(parts),
    new T.MeshStandardMaterial({
      map,
      vertexColors: true,
      roughness: 0.29,
      metalness: 0.24,
    }),
  );
}
