// Embraer E175 LR. APM-2259 Rev 13, Fig 2.7 p. 2-16 (PDF 42).
// Sampled the vector contours of the side and plan views, with the
// L1 forward edge at station 4.71 m per Fig 2.1, p. 2-4. Metric fit
// to the 3.35 × 3.01 m barrel of Fig 2.5, p. 2-13. A smooth vertical
// correction tapers from +0.157 m at the nose to zero at the barrel,
// matching the 2.21 m tip clearance in Table 2.3, p. 2-8 (34 t, 27% MAC).
// These are measurements of illustrations rather than tooling dimensions.
// Station aft of nose, crown above apron, keel above apron, half width (m).
export const embProfile = [
  [0.000, 2.210, 2.210, 0.000],
  [0.016, 2.287, 2.141, 0.071],
  [0.040, 2.331, 2.109, 0.134],
  [0.060, 2.368, 2.082, 0.179],
  [0.100, 2.422, 2.046, 0.242],
  [0.130, 2.461, 2.019, 0.279],
  [0.190, 2.531, 1.979, 0.349],
  [0.220, 2.566, 1.959, 0.384],
  [0.340, 2.685, 1.898, 0.493],
  [0.490, 2.804, 1.836, 0.609],
  [0.610, 2.892, 1.799, 0.674],
  [0.675, 2.940, 1.779, 0.707],
  [0.800, 3.033, 1.742, 0.770],
  [0.960, 3.134, 1.699, 0.844],
  [1.130, 3.235, 1.660, 0.913],
  [1.290, 3.328, 1.630, 0.968],
  [1.460, 3.429, 1.599, 1.026],
  [1.675, 3.535, 1.562, 1.090],
  [1.850, 3.653, 1.534, 1.136],
  [2.000, 3.754, 1.512, 1.172],
  [2.150, 3.855, 1.491, 1.203],
  [2.320, 3.969, 1.472, 1.239],
  [2.440, 4.047, 1.458, 1.263],
  [2.550, 4.114, 1.445, 1.282],
  [2.690, 4.192, 1.430, 1.306],
  [2.825, 4.254, 1.414, 1.327],
  [2.960, 4.312, 1.399, 1.343],
  [3.090, 4.364, 1.387, 1.358],
  [3.350, 4.436, 1.364, 1.388],
  [3.530, 4.476, 1.350, 1.407],
  [3.720, 4.514, 1.337, 1.427],
  [3.980, 4.546, 1.320, 1.445],
  [4.300, 4.578, 1.301, 1.466],
  [4.500, 4.592, 1.290, 1.477],
  [4.710, 4.602, 1.281, 1.484],
  [4.950, 4.606, 1.273, 1.498],
  [5.200, 4.610, 1.268, 1.503],
  [5.420, 4.615, 1.266, 1.505],
  [5.665, 4.615, 1.265, 1.505],
];

// Fig. 2.7, port windscreen and side window. Quadrilateral fits to rounded
// outlines, clockwise from upper left. The lower inboard corner of the
// windscreen is inset 15 mm vertically to stay inside the traced crown.
export const embGlass = [
  [
    [2.348, 3.985],
    [2.628, 3.966],
    [2.242, 3.528],
    [1.712, 3.555],
  ],
  [
    [2.764, 3.961],
    [3.234, 3.934],
    [3.234, 3.434],
    [2.461, 3.519],
  ],
];
