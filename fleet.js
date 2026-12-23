// Airport planning data in metres. Stations run aft from the nose.
// See AIRCRAFT.md for source figures, configurations and modeling estimates.
export const fleet = [
  {
    name: "737 MAX 8",
    variant: "Boeing 737-8 · LEAP-1B",
    source: "Boeing D6-38A004 Rev K",
    url: "https://www.boeing.com/content/dam/boeing/v2/airports/acaps/737MAX_RevK.pdf",
    length: 39.47,
    body: 39.12,
    span: 35.92,
    width: 3.76,
    depth: 4.01,
    center: 3.4,
    tail: 12.3,
    stabilizer: 14.35,
    sills: [2.77, 2.92, 3.07],
    nominal: 1,
    // [station, width, height, sill offset relative to L1]
    doors: [
      [5.03, 0.8636, 1.8288, 0],
      [31.88, 0.762, 1.8288, -0.225],
    ],
    right: [
      [4.67, 0.762, 1.65, 0],
      [31.88, 0.762, 1.651, -0.225],
    ],
    gear: {
      nose: 4.09,
      base: 15.6,
      track: 5.72,
      axles: 0,
      noseTire: [0.6858, 0.19685, 0.41],
      mainTire: [1.1303, 0.4191, 0.86],
    },
    engine: { face: 13, offset: 4.82, clearance: 0.495, radius: 1.17 },
    wing: [23.74, 25.34, 5.9],
    turns: [
      ["45° · no slip", 12.2, 19.2, 22.6, 34.1, 25.3, 30.2],
      ["60° · no slip", 5.8, 12.8, 18.6, 27.7, 21.9, 25.6],
      ["78° · no slip", -0.3, 7, 16.5, 22.3, 20.1, 22.6],
    ],
    turnNote:
      "§4.2.2 · Boeing reports a signed inner gear radius at full lock. With 5° slip the effective angle is 73° and the wingtip radius is 23.5 m.",
  },
  {
    name: "E175",
    variant: "Embraer 175 LR · conventional winglets",
    source: "Embraer APM-2259 Rev 13 (archive)",
    url: "https://web.archive.org/web/20190306043428id_/https://www.flyembraer.com/irj/go/km/docs/download_center/Anonymous/Ergonomia/Home%20Page/Documents/APM_175.pdf",
    length: 31.68,
    body: 31.68,
    span: 26,
    width: 3.01,
    depth: 3.35,
    center: 2.94,
    tail: 9.86,
    stabilizer: 10,
    sills: [2.54, 2.59, 2.64],
    nominal: 1,
    doors: [
      [5.085, 0.75, 1.82, 0],
      [23.355, 0.63, 1.71, -0.2],
    ],
    right: [
      [4.575, 0.61, 1.36, 0],
      [23.355, 0.63, 1.37, -0.2],
    ],
    gear: {
      nose: 4.13,
      base: 11.4,
      track: 5.2,
      axles: 0,
      noseTire: [0.6096, 0.19558, 0.4],
      mainTire: [0.9652, 0.3302, 0.71],
    },
    engine: { face: 10.3, offset: 4, clearance: 0.49, radius: 0.8 },
    wing: [17.46, 19.6, 4.5],
    turns: [
      ["45° · no slip", 8.35, 14.6, 16.51, 24.78, 19.45, 22.58],
      ["60° · no slip", 3.5, 9.75, 13.53, 20, 17.05, 19.33],
      ["76° · no slip", 0.23, 6.01, 12.12, 16.58, 15.8, 17.45],
    ],
    turnNote:
      "Fig. 4.1 · Conventional winglets. The enhanced wingtip model has a different span and turning envelope.",
  },
  {
    name: "787-9",
    variant: "Boeing 787-9 · GE engines",
    source: "Boeing D6-58333 Rev Q",
    url: "https://www.boeing.com/content/dam/boeing/v2/airports/acaps/787_ACAP_Rev_Q.pdf",
    length: 62.81,
    body: 62,
    span: 60.12,
    width: 5.77,
    depth: 5.94,
    center: 4.77,
    tail: 17.02,
    stabilizer: 19.81,
    sills: [4.24, 4.52, 4.8],
    nominal: 1,
    doors: [
      [6.3, 1.283, 2.1, 0],
      [18.36, 1.257, 2.1, 0.09],
      [35.43, 1.257, 2.1, 0.23],
      [49.66, 1.257, 2.1, 0.37],
    ],
    gear: {
      nose: 5.41,
      base: 25.83,
      track: 9.8,
      axles: 1.51,
      noseTire: [1.016, 0.4064, 0.72],
      mainTire: [1.3716, 0.5334, 1.52],
    },
    engine: { face: 20.8, offset: 9.91, clearance: 0.725, radius: 1.83 },
    wing: [40.69, 43.36, 6.75],
    turns: [
      ["45° · no slip", 20.1, 32, 37.2, 57.3, 40.5, 47.9],
      ["60° · no slip", 9.1, 21, 30.5, 46.6, 34.7, 40.2],
      ["70° · no slip", 3.7, 15.5, 28.3, 41.5, 32.9, 37.2],
    ],
    turnNote:
      "§4.2.2 · For the separate 180° turn example at 65° effective steering, Boeing gives a 47.2 m pavement width and 43.9 m wingtip radius.",
  },
  {
    name: "A350-900",
    variant: "Airbus A350-900 · Trent XWB-84",
    source: "Airbus A350 AC · July 2026",
    url: "https://mediaassets.airbus.com/pm_38_916_916746-gxtwm2qvq4.pdf?fileName=a350-aircraft-characteristics-airport-and-maintenance-planning.pdf",
    length: 66.8,
    body: 65.26,
    span: 64.75,
    width: 5.96,
    depth: 6.09,
    center: 5.455,
    tail: 17.26,
    stabilizer: 19.24,
    sills: [5.04, 5.08, 5.13, 5.36],
    nominal: 0,
    doors: [
      [6.82, 1.26, 2.16, 0],
      [18.86, 1.26, 2.16, 0.07],
      [37.93, 1.26, 2.11, 0.17],
      [52.55, 1.26, 2.16, 0.24],
    ],
    gear: {
      nose: 4.63,
      base: 28.665,
      track: 10.6,
      axles: 2.04,
      noseTire: [1.05, 0.395, 0.748],
      mainTire: [1.4, 0.53, 1.735],
    },
    engine: { face: 21.97, offset: 10.5, clearance: 0.76, radius: 1.94 },
    wing: [43.8, 46.68, 9.45],
    turns: [
      ["45° · type 2", 25.7, 36.3, 41.8, 63.7, 44.7, 51.7],
      ["60° · type 2", 14.1, 24.7, 34.3, 52.4, 38, 43.5],
      ["72° · type 2", 8.5, 19.1, 31.6, 47, 35.6, 40.2],
      ["72° · type 1", 6.7, 17.3, 30.9, 45.3, 35, 39.2],
    ],
    turnNote:
      "§4-2-0 · Type 1 uses asymmetric thrust with differential braking at initiation. Type 2 uses symmetric thrust without differential braking. At 72° the effective angles are 69.2° and 66.1° respectively.",
  },
];
import { embProfile, embGlass } from "./emb-profile.js";
import { wideProfiles, wideGlass } from "./wide-profile.js";

// D6-38A004 Rev K, PDF p.26, general arrangement, checked against
// pp.30 and 43. Scale 24.35 px/m, nose x=226, centreline y=560 in
// plan. Register heights to the nominal L1 sill and full barrel depth.
// Station aft of tip, crown and keel heights, half beam (metres).
const maxProfile = [
  [0, 2.81, 2.81, 0],
  [0.012, 2.906, 2.724, 0.098],
  [0.05, 2.994, 2.65, 0.185],
  [0.12, 3.077, 2.567, 0.264],
  [0.25, 3.175, 2.47, 0.369],
  [0.45, 3.3, 2.35, 0.48],
  [0.75, 3.46, 2.2, 0.6],
  [1.08, 3.61, 2.055, 0.714],
  [1.47, 3.766, 1.9, 0.845],
  [1.925, 4.204, 1.746, 0.988],
  [2.19, 4.399, 1.67, 1.071],
  [2.56, 4.58, 1.585, 1.18],
  [3.06, 4.768, 1.5, 1.32],
  [3.54, 4.908, 1.445, 1.44],
  [4.26, 5.079, 1.405, 1.59],
  [5.03, 5.213, 1.395, 1.717],
  [5.9, 5.314, 1.395, 1.818],
  [6.85, 5.383, 1.395, 1.87],
  [7.8, 5.405, 1.395, 1.88],
];
const maxGlass = [
  [
    [1.925, 4.198],
    [2.116, 4.161],
    [1.915, 3.79],
    [1.51, 3.788],
  ],
  [
    [2.165, 4.136],
    [2.617, 4.14],
    [2.442, 3.655],
    [1.972, 3.776],
  ],
  [
    [2.674, 4.18],
    [3.162, 4.18],
    [3.13, 3.819],
    [2.516, 3.649],
  ],
];

// Shape-preserving piecewise cubic interpolation. Independent tangent
// limits on each ordinate prevent the underside from following the brow.
export function loft(rows, breakAt) {
  const out = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i],
      b = rows[i + 1],
      dx = b[0] - a[0];
    const count = Math.min(32, Math.max(4, Math.ceil(dx / 0.075)));
    for (let j = 0; j < count; j++) {
      const t = j / count;
      out.push(
        a.map((v, k) => {
          if (!k) return v + t * dx;
          const slope = (b[k] - v) / dx;
          const tangent = (p, q) => {
            if (!p || !q || (k === 1 && (p[0] === breakAt || q[0] === breakAt)))
              return slope;
            const other = (q[k] - p[k]) / (q[0] - p[0]);
            return slope * other > 0
              ? (2 * slope * other) / (slope + other)
              : 0;
          };
          const l = tangent(rows[i - 1], a),
            r = tangent(b, rows[i + 2]);
          return (
            v +
            (b[k] - v) * t * t * (3 - 2 * t) +
            dx * t * (1 - t) * ((1 - t) * l - t * r)
          );
        }),
      );
    }
  }
  return [...out, rows.at(-1)];
}
for (const [id, f] of fleet.entries()) {
  const nose = f.doors[0][0],
    end = f.body - nose;
  f.glass = [maxGlass, embGlass, wideGlass[2], wideGlass[3]][id];
  const forward = [maxProfile, embProfile, wideProfiles[2], wideProfiles[3]][
    id
  ];
  const tail = [
    [0.76, 1, 0],
    [0.81, 0.96, 0.035],
    [0.87, 0.75, 0.19],
    [0.94, 0.43, 0.43],
    [1, 0.047, 0.64],
  ].map(([x, s, k]) => [
    x * end,
    f.center + (f.depth / 2) * (k + s),
    f.center + (f.depth / 2) * (k - s),
    (f.width / 2) * s,
  ]);
  f.profile = [
    ...loft(forward, id === 0 ? 1.47 : undefined).map(([x, ...rest]) => [
      x - nose,
      ...rest,
    ]),
    ...loft(tail),
  ];
}
export function halfBreadth(f, x, y) {
  let lo = 1,
    i = f.profile.length - 1;
  while (lo < i) {
    const mid = (lo + i) >> 1;
    if (f.profile[mid][0] < x) lo = mid + 1;
    else i = mid;
  }
  const [a, top, bottom, r] = f.profile[i - 1],
    [b, T, B, R] = f.profile[i];
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  const high = top + (T - top) * t,
    low = bottom + (B - bottom) * t;
  if (y <= low || y >= high) return 0;
  const dy = (2 * (y - low)) / (high - low) - 1;
  return (r + (R - r) * t) * Math.sqrt(Math.max(0, 1 - dy * dy));
}
