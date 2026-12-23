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

const shade = [
  0.05, 0.1, 0, 0.04, 0.2, 0.06, 0.01, 0.5, 0.12, 0.03, 0.11, 0, 0.07,
];

export function cabinWindows(c, id, f, side, windowGlass) {
  const { width, height, aboveSill, runs } = rows[id];
  const doors = side < 0 && f.right ? f.right : f.doors;
  const l1 = f.doors[0][0];
  const y = f.center - f.sills[f.nominal] - aboveSill;
  let j = side < 0 ? 3 : 0;
  // Boeing §2.7.4 shows one additional pane aft of the narrower service door.
  if (id === 0 && side < 0) windowGlass(c, 5.63 - l1, y, width, height, 0.04);
  for (const [station, count, pitch] of runs) {
    for (let i = 0; i < count; i++, j++) {
      const s = station + i * pitch;
      if (doors.some(([d, w]) => Math.abs(d - s) < (w + width) / 2 + 0.065))
        continue;
      windowGlass(c, s - l1, y, width, height, shade[j % shade.length]);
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
    c.fillStyle = "#edf1f4";
    c.fill();
    c.strokeStyle = "#35434e";
    c.lineWidth = 0.015;
    c.stroke();
    c.beginPath();
    c.roundRect(x - 0.236, top + 0.021, 0.472, 0.924, 0.046);
    c.lineWidth = 0.005;
    c.strokeStyle = "#83939d";
    c.stroke();
    for (const dx of [-0.152, 0.085]) {
      c.fillStyle = "#9aa7ae";
      c.fillRect(x + dx, top - 0.004, 0.067, 0.025);
    }
    c.fillStyle = "#46535f";
    c.fillRect(x - 0.073, y + 0.24, 0.146, 0.063);
    c.fillStyle = "#cbd4da";
    c.fillRect(x - 0.066, y + 0.248, 0.132, 0.032);
    c.fillStyle = "#ac2e23";
    c.fillRect(x - 0.048, y + 0.324, 0.096, 0.017);
    windowGlass(c, x, y, width, height, 0);
    c.restore();
  }
}
