// Each run is [first station aft of nose (m), count, pitch (m)].
// The plans are schematic. Window centres and clear openings are estimates
// scaled from the elevations, interpolated where the wing hides the cabin.
// Actual airline layouts may blank different panes for galleys or lavatories.
const rows = [
  {
    // Boeing D6-38A004 K §§2.2.2, 2.3.2, 2.7.1, 2.7.4 (pp. 2-10,
    // 2-14, 2-26, 2-29). The 737-8 has no -8-200 mid exit. The detailed
    // forward view places pane 1 about 1.06 m aft of L1, .95 m above it.
    width: 0.225,
    height: 0.326,
    aboveSill: 0.95,
    runs: [
      [6.1, 8, 0.508],
      [10.25, 6, 0.55],
      // One isolated pane between the two gaps ahead of the wing.
      [14.13, 1, 0],
      [15.2, 3, 0.5],
      // The two overwing exits are drawn separately at the tabulated stations.
      [18.28, 1, 0],
      [18.89, 17, 0.508],
      [27.76, 6, 0.508],
    ],
  },
  {
    // Embraer APM-2259 rev. 13, figure 2.1 (p. 2-4), side and top views.
    // The fuselage extension creates a longer bay between the runs.
    width: 0.289,
    height: 0.319,
    aboveSill: 1.11,
    runs: [
      [6.81, 9, 0.828],
      [14.44, 10, 0.828],
    ],
  },
  {
    // Boeing D6-58333 Q §2.2.2 (p. 2-6), 787-9 plan and elevation.
    // A skipped bay in the first and final cabin sections.
    width: 0.27,
    height: 0.46,
    aboveSill: 1.21,
    runs: [
      [8.24, 9, 0.61],
      [14.34, 5, 0.61],
      [19.85, 24, 0.61],
      [36.91, 14, 0.61],
      [46.06, 4, 0.61],
    ],
  },
  {
    // Airbus A350 AC Jul 2026 §2-7-0 p. 3 (PDF p. 110), A350-900.
    // Three banks separated by full-size doors, no overwing hatches.
    width: 0.277,
    height: 0.405,
    aboveSill: 1.08,
    runs: [
      [8.34, 15, 0.635],
      [20.46, 25, 0.662],
      [39.61, 19, 0.633],
    ],
  },
];

// Shape coefficients for cubic segments joining the four tangent points.
// Nearly straight sides with tighter corners on the 737, broader crown on the
// E-Jet, tall and gently tapered on the 787, more elliptical on the A350.
const contours = [
  [0.76, 0.84, 0.77, 0.83],
  [0.69, 0.72, 0.7, 0.71],
  [0.68, 0.765, 0.74, 0.79],
  [0.61, 0.675, 0.64, 0.68],
];

function gradient(c, x, y, u, v, colors) {
  const g = c.createLinearGradient(x, y, u, v);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

// Repeatable per-station variation, including where the two texture maps meet.
function variation(x) {
  const n = Math.sin(x * 13.752 + 118.9) * 7893.821;
  return n - Math.floor(n);
}

export function windowGlass(c, x, y, w, h, shade = 0, id = 0) {
  const [a, b, d, e] = contours[id];
  const u = w / 2,
    v = h / 2,
    seed = variation(x);
  c.save();
  c.translate(x, y);
  function pane(pad, fill, offset = 0) {
    const l = u + pad,
      t = v + pad;
    c.beginPath();
    c.moveTo(0, offset - t);
    c.bezierCurveTo(l * a, offset - t, l, offset - t * b, l, offset);
    c.bezierCurveTo(l, offset + t * e, l * d, offset + t, 0, offset + t);
    c.bezierCurveTo(-l * d, offset + t, -l, offset + t * e, -l, offset);
    c.bezierCurveTo(-l, offset - t * b, -l * a, offset - t, 0, offset - t);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  const bevel = (...colors) => gradient(c, -u * 0.42, -v, u * 0.42, v, colors);
  // A narrow paint lip, a shadowed rebate, the bright bottom edge
  // of the insert and the rubber pressure seal beneath the outer pane.
  pane(0.027, bevel("#bbc5cd", "#d5dde3", "#ffffff"));
  pane(0.024, bevel("#fefefe", "#f6f8fa", "#c6cdd2"));
  pane(0.018, bevel("#76848d", "#adb8c0", "#f4f7f9"));
  pane(0.012, bevel("#424e5b", "#79838e", "#b3bec7"));
  pane(0.009, bevel("#10171d", "#283136", "#47535a"));
  pane(0.003, bevel("#3e4a52", "#1e2a34", "#101722"));
  pane(0, bevel("#0b1521", "#354553", "#536371"));
  c.clip();
  pane(-0.009, bevel("#070f17", "#101f2b", "#273643"), 0.003);
  c.save();
  c.clip();

  // Interior wall lining, opposite pane, and partially obscured seat tops.
  // Keep the interior dim compared to the reflection on the outer glazing.
  const opposite = w * (seed - 0.5) * 2;
  c.fillStyle = bevel("#33495a", "#b9d4e1", "#394754");
  c.globalAlpha = 0.26;
  c.beginPath();
  c.roundRect(opposite - w * 0.105, -0.19 * h, w * 0.21, h * 0.23, 0.018);
  c.fill();
  c.globalAlpha = 1;
  for (let i = -1; i <= 1; i++) {
    const sx = (seed - 0.5) * w * 0.52 + i * w * 0.72;
    c.fillStyle = "#0b141ddb";
    c.beginPath();
    c.roundRect(
      sx - w * 0.306,
      h * (0.036 + variation(x + i) * 0.08),
      w * 0.61,
      h * 0.52,
      0.031,
    );
    c.fill();
  }
  const amount = Math.max(0, Math.min(1, shade));
  if (id === 2) {
    // Dreamliner glazing darkens across the whole pane.
    c.fillStyle = "rgba(10, 36, 68, " + (0.12 + amount * 0.82) + ")";
    c.fillRect(-u, -v, w, h);
  } else if (amount > 0.025) {
    const edge = -v + h * amount;
    c.fillStyle = gradient(c, -u, 0, u, 0, [
      "#59646d",
      "#aeb3b2",
      "#bac0c2",
      "#909ba2",
      "#59646c",
    ]);
    c.fillRect(-u, -v, w, h * amount);
    c.fillStyle = "#243541";
    c.fillRect(-u, edge, w, 0.006);
    c.fillStyle = "#dce2e3";
    c.fillRect(-u, edge - 0.004, w, 0.003);
    c.fillStyle = "#56636c";
    c.fillRect(-0.024, edge - 0.015, 0.048, 0.006);
  }
  // Recessed trim casts a soft shadow across the inner glazing and shade.
  const rim = c.createRadialGradient(0, 0.09, 0, 0, 0.09, 1.16);
  rim.addColorStop(0, "#0b1b2d00");
  rim.addColorStop(0.69, "#0b1b2d00");
  rim.addColorStop(1, "#06101eb8");
  c.save();
  c.scale(u, v);
  c.fillStyle = rim;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
  c.restore();
  // Cool sky, low apron horizon and a faint shifting terminal reflection.
  const horizon = h * (0.013 + 0.03 * Math.sin(x * 0.38));
  c.fillStyle = gradient(c, 0, -v, 0, horizon, [
    "#bfd5e83c",
    "#8bc1e54a",
    "#c3e3f454",
  ]);
  c.fillRect(-u, -v, w, v + horizon);
  c.fillStyle = gradient(c, 0, horizon, 0, v, [
    "#5364762d",
    "#88909539",
    "#8fa9b735",
  ]);
  c.fillRect(-u, horizon, w, v - horizon);
  c.fillStyle = "#1c2c395c";
  for (let i = 0; i < 8; i++) {
    const height = h * (0.018 + 0.048 * variation(4 * x + i));
    c.fillRect(-u + (i * w) / 8, horizon - height, w / 8 + 0.001, height);
  }
  c.transform(1, -0.12, -0.08, 1, 0, 0);
  c.fillStyle = "#e1f5ff19";
  c.fillRect(-u, -v * 0.64, w, h * 0.038);
  c.fillStyle = "#edfaff26";
  c.fillRect(-u + w * (0.17 + 0.56 * seed), -v, 0.004, v);
  c.restore();
}

function shadeAt(s, side, id) {
  const sample = variation(s + side * 1.19);
  if (id === 2) return sample * 0.85;
  if (sample < 0.58) return 0;
  if (sample < 0.88) return 0.08 + 0.18 * variation(s);
  return sample < 0.965 ? 0.36 + 0.29 * variation(s) : 0.97;
}

export function cabinWindows(c, id, f, side) {
  const { width, height, aboveSill, runs } = rows[id];
  const doors = side < 0 && f.right ? f.right : f.doors;
  const l1 = f.doors[0][0];
  const y = f.center - f.sills[f.nominal] - aboveSill;

  // Boeing §2.7.4 shows one additional pane aft of the narrower service door.
  if (id === 0 && side < 0)
    windowGlass(c, 5.63 - l1, y, width, height, 0.04, id);
  for (const [station, count, pitch] of runs) {
    for (let i = 0; i < count; i++) {
      const s = station + i * pitch;
      if (doors.some(([d, w]) => Math.abs(d - s) < (w + width) / 2 + 0.065))
        continue;
      windowGlass(c, s - l1, y, width, height, shadeAt(s, side, id), id);
    }
  }
  if (id !== 0) return;
  // D6-38A004 §2.7.1 rows D and E, and §2.3.2 rows F and G.
  // Sill midpoints at nominal loading. Hatch trim and placards illustrative.
  for (const [station, sill] of [
    [16.71, 3.165],
    [17.68, 3.15],
  ]) {
    const x = station - l1,
      bottom = f.center - sill,
      top = bottom - 0.966;
    c.save();
    c.beginPath();
    c.roundRect(x - 0.257, top, 0.514, 0.966, 0.062);
    c.fillStyle = gradient(c, x, top, x, bottom, [
      "#f4f7fa",
      "#eef3f7",
      "#e0e7ec",
    ]);
    c.fill();
    c.strokeStyle = "#35434e";
    c.lineWidth = 0.011;
    c.stroke();
    c.beginPath();
    c.roundRect(x - 0.236, top + 0.021, 0.472, 0.924, 0.046);
    c.lineWidth = 0.005;
    c.strokeStyle = "#83939d";
    c.stroke();
    for (const dx of [-0.152, 0.085]) {
      c.fillStyle = gradient(c, x, top - 0.004, x, top + 0.021, [
        "#74818b",
        "#e3e8ec",
        "#8593a2",
      ]);
      c.fillRect(x + dx, top - 0.004, 0.067, 0.025);
    }
    c.fillStyle = "#46535f";
    c.fillRect(x - 0.073, y + 0.24, 0.146, 0.063);
    c.fillStyle = gradient(c, x, y + 0.248, x, y + 0.28, [
      "#a6b1b6",
      "#edf1f3",
      "#8d9ba7",
    ]);
    c.fillRect(x - 0.066, y + 0.248, 0.132, 0.032);
    c.fillStyle = "#ac2e23";
    c.fillRect(x - 0.048, y + 0.324, 0.096, 0.017);
    windowGlass(c, x, y, width, height, 0, id);
    c.restore();
  }
}
