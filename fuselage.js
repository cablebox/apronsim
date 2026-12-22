import * as T from "three/webgpu";
import { fleet, halfBreadth } from "./fleet.js";
import { paintDoor } from "./door-paint.js";

const ink = "#112d52",
  aqua = "#11aeb5";
function path(c, points, color, stroke, width = 0.01) {
  c.beginPath();
  points.forEach((p) => c.lineTo(...p));
  if (color) {
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function windowGlass(c, x, y, w, h, shade) {
  c.save();
  c.translate(x, y);
  for (const [d, col] of [
    [0.027, "#fafcff"],
    [0.02, "#8e9ca7"],
    [0.009, "#c6cdd3"],
    [0.004, "#293847"],
    [0, "#101c25"],
  ]) {
    c.beginPath();
    c.roundRect(-w / 2 - d, -h / 2 - d, w + d * 2, h + d * 2, w * 0.48 + d);
    c.fillStyle = col;
    c.fill();
  }
  c.clip();
  const grad = c.createLinearGradient(0, -h / 2, 0, h / 2);
  ["#718ea0", "#30465c", "#182537", "#364d62"].forEach((v, i) =>
    grad.addColorStop([0, 0.46, 0.5, 1][i], v),
  );
  c.fillStyle = grad;
  c.fillRect(-w / 2 + 0.009, -h / 2 + 0.016, w - 0.018, h - 0.026);
  c.fillStyle = "#e3ecf0";
  c.fillRect(-w / 2, -h / 2, w, h * shade);
  c.restore();
}
function flightDeck(c, id, n) {
  // Side projections in fractions of nose length and metres above body axis
  const panels = [
    [
      [0.806, 0.43, 0.807, 0.43],
      [0.707, 0.69, 0.755, 0.14],
      [0.59, 0.76, 0.609, 0.15],
      [0.483, 0.663, 0.493, 0.249],
    ],
    [
      [0.84, 0.35, 0.84, 0.35],
      [0.71, 0.68, 0.76, 0.12],
      [0.592, 0.67, 0.618, 0.13],
      [0.473, 0.54, 0.488, 0.23],
    ],
    [
      [0.859, 0.83, 0.859, 0.83],
      [0.767, 1.26, 0.811, 0.52],
      [0.617, 1.22, 0.65, 0.53],
      [0.531, 1.06, 0.536, 0.68],
    ],
    [
      [0.866, 0.79, 0.866, 0.79],
      [0.766, 1.23, 0.812, 0.5],
      [0.638, 1.22, 0.664, 0.53],
      [0.55, 1.08, 0.559, 0.64],
    ],
  ][id].map(([a, b, d, e]) => [
    [-n * a, -b],
    [-n * d, -e],
  ]);
  c.lineJoin = "round";
  const outline = [
    ...panels.map((p) => p[0]),
    ...panels.map((p) => p[1]).reverse(),
  ];
  if (id === 3) path(c, outline, "#121820", "#141b23", 0.215);
  for (let i = 0; i < 3; i++) {
    const [a, b] = panels[i],
      [d, e] = panels[i + 1];
    let pts = [a, d, e, b],
      grad = c.createLinearGradient(...d, ...e);
    ["#0f1925", "#436379", "#7491a2", "#2a3948", "#182734"].forEach((v, j) =>
      grad.addColorStop([0, 0.29, 0.54, 0.55, 1][j], v),
    );
    path(c, pts, grad, id === 3 ? "#151a1e" : "#e4e7e7", 0.055);
    c.save();
    c.clip();
    path(c, pts, null, "#1b242d", 0.091);
    path(c, pts, null, "#929ca1", 0.068);
    path(c, pts, null, id === 3 ? "#0a111c" : "#dee0de", 0.05);
    c.restore();
  }
  const [x, y] = panels[1][1];
  path(
    c,
    [
      [x + 0.065, y + 0.075],
      [x - 0.034, y - 0.195],
      [x - 0.105, y - 0.245],
    ],
    null,
    "#1a2532",
    0.023,
  );
  path(
    c,
    [
      [x - 0.162, y - 0.39],
      [x - 0.03, y - 0.081],
    ],
    null,
    "#101826",
    0.018,
  );
}
function paint(c, W, H, f, id, side, start, end) {
  const n = f.doors[0][0],
    h = f.sills[f.nominal] - f.center,
    big = id > 1;
  c.scale(W / (end - start), H / f.depth);
  c.translate(-start, f.depth / 2);
  const skin = c.createLinearGradient(0, -f.depth * 0.5, 0, f.depth * 0.5);
  ["#e4e9ed", "#fafbfc", "#f0f3f5", "#c4cdd8", "#9aaaba"].forEach((v, i) =>
    skin.addColorStop([0, 0.225, 0.55, 0.86, 1][i], v),
  );
  c.fillStyle = skin;
  c.fillRect(start, -f.depth / 2, end - start, f.depth);
  const belt = f.depth * 0.285;
  for (let [pad, color] of [
    [0, aqua],
    [0.058, "#f3f7f8"],
    [0.079, ink],
  ]) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-n, belt - 0.78 + pad);
    c.bezierCurveTo(
      -n * 0.5,
      belt + 0.13 + pad,
      1,
      belt + 0.005 + pad,
      8,
      belt + pad,
    );
    c.bezierCurveTo(
      f.body * 0.43,
      belt + pad,
      f.body * 0.63,
      belt + pad,
      f.body * 0.89,
      -f.depth * 0.36 + pad,
    );
    c.lineTo(f.body, 4);
    c.lineTo(-n, 4);
    c.fill();
  }
  for (let x = -n * 0.68; x < f.body; x += 1.08) {
    if (x < start - 1 || x > end) continue;
    path(
      c,
      [
        [x, -4],
        [x, 4],
      ],
      null,
      "#3b536822",
      0.003,
    );
    for (let y = -3; y < 3; y += 0.049) {
      c.fillStyle = "#2038542b";
      c.fillRect(x + 0.013, y, 0.004, 0.005);
    }
  }
  for (let y of [-1.29, -0.065, 0.63])
    path(
      c,
      [
        [-n * 0.72, y],
        [f.body * 0.71, y],
      ],
      null,
      "#172f481c",
      0.004,
    );
  const doors = side < 0 && f.right ? f.right : f.doors;
  for (
    let x = 1.08, j = 0;
    x < f.body * 0.77 - n;
    x += big ? 0.755 : 0.535, j++
  ) {
    if (doors.some(([station, w]) => Math.abs(x + n - station) < w / 2 + 0.22))
      continue;
    windowGlass(
      c,
      x,
      -h - (big ? 1.14 : 1.045),
      [0.222, 0.215, 0.27, 0.257][id],
      [0.334, 0.305, 0.46, 0.39][id],
      [0.05, 0.1, 0, 0.04, 0.2, 0.06, 0.01, 0.5, 0.12][j % 9],
    );
  }
  c.fillStyle = ink;
  c.font = "italic bold " + (big ? 0.806 : 0.52) + "px sans-serif";
  c.save();
  const titleY = -h - (big ? 1.63 : 1.38);
  c.translate(big ? 1.96 : 1.58, titleY);
  c.scale(1.21, 1);
  c.fillText("NORTHSTAR", 0, 0);
  c.restore();
  const scale = big ? 0.44 : 0.3;
  c.save();
  c.translate(big ? 1.38 : 1.13, titleY - scale * 0.59);
  c.scale(scale, scale);
  for (let i = 0; i < 4; i++) {
    path(
      c,
      [
        [0, 0],
        [0.18, -0.21],
        [0, -1],
        [-0.19, -0.21],
      ],
      i % 2 ? ink : aqua,
    );
    c.rotate(Math.PI / 2);
  }
  c.restore();
  c.font = "bold .115px sans-serif";
  c.fillStyle = ink;
  c.fillText(
    ["BOEING 737 MAX 8", "EMBRAER 175", "BOEING 787-9", "AIRBUS A350-900"][id],
    0.96,
    -h + 0.015,
  );
  flightDeck(c, id, n);
  path(
    c,
    [
      [-n * 0.835, -0.95],
      [-n * 0.816, 0.12],
      [-n * 0.844, 2],
    ],
    null,
    "#677683",
    0.009,
  );
  for (let [x, y, w, l] of [
    [-1.38, 0.27, 0.28, 0.19],
    [-1.1, 0.265, 0.075, 0.13],
    [-1.01, 0.265, 0.075, 0.13],
    [-2, 0.52, 0.124, 0.095],
    [-0.48, 0.75, 0.21, 0.106],
  ]) {
    c.beginPath();
    c.roundRect(x, y, w, l, 0.015);
    c.lineWidth = 0.006;
    c.strokeStyle = "#79838c";
    c.stroke();
    c.fillStyle = "#778799";
    c.fillRect(x + 0.015, y + 0.02, 0.027, 0.011);
  }
  for (let [station, w, height, delta] of doors) {
    c.save();
    c.translate(station - n, -h - delta - height);
    paintDoor(c, id, w, height);
    c.restore();
  }
}
export function fuselage(g, id, decals, { mesh, texture, beam, oval }) {
  const f = fleet[id],
    n = f.doors[0][0],
    h = f.sills[f.nominal],
    r = f.width / 2,
    ry = f.depth / 2,
    end = f.body - n;
  for (let side of [1, -1]) {
    const pos = (x, y, d = 0.009) => [x, y, side * (halfBreadth(f, x, y) + d)];
    for (const [start, stop, W, H] of [
      [-n, 8, 4096, 1536],
      [8, end, 3072, 512],
    ]) {
      const map = decals
        ? texture(W, H, (c, w, l) => paint(c, w, l, f, id, side, start, stop))
        : null;
      const geo = new T.BufferGeometry(),
        v = [],
        uv = [],
        idx = [],
        steps = 96;
      const sections = f.profile.filter(([x]) => x >= start && x <= stop);
      if (start === 8) sections.unshift([8, 1, 0]);
      else sections.push([8, 1, 0]);
      for (let [x, s, k] of sections) {
        for (let j = 0; j <= steps; j++) {
          const t = Math.PI * (j / steps - 0.5),
            y = k + s * Math.sin(t),
            i = v.length / 3;
          v.push(x, f.center + ry * y, side * r * s * Math.cos(t));
          uv.push((x - start) / (stop - start), 0.5 + y * 0.5);
          if (j && i > steps) {
            const a = i - steps - 2;
            idx.push(a, i - 1, i, a, i, a + 1);
          }
        }
      }
      if (side < 0) idx.reverse();
      geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      // Use the true section tangent for both halves and the paint seam.
      const normals = geo.attributes.normal;
      sections.forEach(([x, s], row) => {
        for (let j = 0; j <= steps; j++) {
          const i = row * (steps + 1) + j,
            t = Math.PI * (j / steps - 0.5);
          let nx = normals.getX(i),
            l =
              Math.sqrt(Math.max(0, 1 - nx ** 2)) /
              Math.hypot(Math.sin(t) / ry, Math.cos(t) / r);
          normals.setXYZ(
            i,
            nx,
            (l * Math.sin(t)) / ry,
            (side * l * Math.cos(t)) / r,
          );
        }
      });
      mesh(
        g,
        geo,
        decals
          ? new T.MeshStandardMaterial({
              map,
              roughness: 0.39,
              metalness: 0.055,
            })
          : 0xf0f3f5,
      );
    }
    for (let [station, w, height, delta] of side < 0 && f.right
      ? f.right
      : f.doors) {
      const x = station - n,
        base = h + delta;
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const cx = x + (i === 0 || i === 3 ? 1 : -1) * (w / 2 - 0.145),
          cy = base + (i < 2 ? height - 0.145 : 0.145);
        for (let j = 0; j <= 8; j++) {
          const t = ((i + j / 8) * Math.PI) / 2;
          pts.push([cx + 0.145 * Math.cos(t), cy + 0.145 * Math.sin(t)]);
        }
      }
      pts.forEach(([a, b], i) => {
        const [u, v] = pts[(i + 1) % pts.length],
          steps = Math.ceil(Math.hypot(u - a, v - b) / 0.1);
        const pt = (t) => pos(a + (u - a) * t, b + (v - b) * t, -0.008);
        for (let j = 0; j < steps; j++)
          beam(
            g,
            pt(j / steps),
            pt((j + 1) / steps),
            0.026,
            0x586571,
          ).castShadow = false;
      });
    }
    for (let [x, y] of [
      [-0.667, -0.026],
      [-0.59, -0.105],
      [-0.51, -0.041],
    ]) {
      const a = pos(x * n, f.center + y * ry),
        b = [a[0] - 0.066, a[1] - 0.013, a[2] + side * 0.14];
      oval(g, ...a, 0.081, 0.051, 0.016, 0x81909a);
      beam(g, a, b, 0.031, 0x9da9b1);
      beam(g, b, [b[0] - 0.165, b[1], b[2]], 0.018, 0xc8cbd1);
    }
  }
}
