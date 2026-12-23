// SI units. Each row gives station aft of nose, crown and keel heights
// above nominal ground, and lateral half-width. These are digitized drawing
// estimates. Actual Boeing and Airbus loft coordinates were not available.
// The nominal vertical datum uses the cylindrical center and depth in fleet.js.
// The nose gear doors and dimension leaders interrupt the drawing contours.
// The rows interpolate across these gaps and round away raster stair-steps.
export const wideProfiles = {
  // Boeing 787-9, D6-58333 Rev Q (October 2025). Side from §2.3.2 p. 2-9
  // (PDF 25) at 11 pixels/pt. Nose x=84, L1 x=499, crown/keel y=198/591
  // in the crop [106,154,205,222] pt. Plan from §2.2.2 p. 2-6 (PDF 22)
  // at 9 pixels/pt, crop [100,250,188,300] pt, nose x=35, axis y=262.5,
  // cylindrical half-width 154.5 px. The two drawings have different scales.
  2: [
    [0, 3.5, 3.5, 0],
    [0.03, 3.75, 3.27, 0.21],
    [0.08, 3.87, 3.21, 0.34],
    [0.15, 3.98, 3.13, 0.43],
    [0.25, 4.1, 3.04, 0.55],
    [0.375, 4.25, 2.94, 0.66],
    [0.5, 4.38, 2.87, 0.74],
    [0.75, 4.63, 2.75, 0.91],
    [1, 4.86, 2.65, 1.04],
    [1.25, 5.07, 2.56, 1.16],
    [1.5, 5.28, 2.48, 1.28],
    [1.75, 5.49, 2.42, 1.4],
    [2, 5.71, 2.36, 1.51],
    [2.25, 5.93, 2.31, 1.61],
    [2.5, 6.12, 2.26, 1.7],
    [2.75, 6.28, 2.22, 1.79],
    [3, 6.42, 2.18, 1.87],
    [3.5, 6.65, 2.11, 2.0],
    [4, 6.83, 2.05, 2.12],
    [4.5, 6.99, 2.0, 2.24],
    [5, 7.13, 1.96, 2.35],
    [5.5, 7.25, 1.92, 2.45],
    [6, 7.35, 1.89, 2.55],
    [6.5, 7.44, 1.86, 2.65],
    [7, 7.51, 1.84, 2.73],
    [7.5, 7.57, 1.82, 2.79],
    [8, 7.62, 1.81, 2.83],
    [8.5, 7.66, 1.8, 2.86],
    [9, 7.69, 1.8, 2.875],
    [9.5, 7.71, 1.8, 2.885],
    [10, 7.73, 1.8, 2.885],
    [10.5, 7.74, 1.8, 2.885],
  ],
  // Airbus A350-900 AC (July 2026), §2-2-0 pp. 2–3 (PDF 50–51).
  // Rasterized at 12 pixels/pt. Side crop [130,200,194,238] pt, nose x=60,
  // L1 x=476 and crown/keel y=49/417. Plan crop [118,310,190,359] pt,
  // nose x=63, axis y=299, cylindrical half-width 195 px.
  3: [
    [0, 4, 4, 0],
    [0.03, 4.18, 3.82, 0.17],
    [0.08, 4.3, 3.72, 0.27],
    [0.15, 4.42, 3.63, 0.36],
    [0.25, 4.53, 3.54, 0.47],
    [0.375, 4.68, 3.45, 0.57],
    [0.5, 4.81, 3.37, 0.66],
    [0.75, 5.03, 3.24, 0.82],
    [1, 5.24, 3.13, 0.94],
    [1.25, 5.45, 3.03, 1.06],
    [1.5, 5.65, 2.95, 1.18],
    [1.75, 5.85, 2.88, 1.29],
    [2, 6.1, 2.82, 1.39],
    [2.25, 6.37, 2.77, 1.48],
    [2.5, 6.63, 2.73, 1.57],
    [2.75, 6.87, 2.69, 1.65],
    [3, 7.06, 2.65, 1.73],
    [3.25, 7.22, 2.61, 1.81],
    [3.5, 7.36, 2.57, 1.88],
    [4, 7.58, 2.51, 2.01],
    [4.5, 7.76, 2.47, 2.14],
    [5, 7.91, 2.44, 2.26],
    [5.5, 8.05, 2.42, 2.37],
    [6, 8.16, 2.41, 2.48],
    [6.5, 8.25, 2.41, 2.58],
    [7, 8.33, 2.41, 2.67],
    [7.5, 8.39, 2.41, 2.74],
    [8, 8.43, 2.41, 2.8],
    [8.5, 8.46, 2.41, 2.86],
    [9, 8.49, 2.41, 2.91],
    [9.5, 8.5, 2.41, 2.95],
    [10, 8.5, 2.41, 2.97],
    [10.5, 8.5, 2.41, 2.98],
  ],
};

// Side projection, [station, elevation] clockwise from the upper forward
// corner. Rounded pane corners are approximated by a four-sided outline.
// Same side-view registration as above. Checked against Boeing §2.7.1
// p. 2-16 (PDF 32) and Airbus §2-7-0 p. 2 (PDF 109).
export const wideGlass = {
  2: [
    [
      [2.18, 5.82],
      [2.65, 5.84],
      [1.98, 5.22],
      [1.47, 5.2],
    ],
    [
      [2.79, 5.84],
      [3.28, 5.79],
      [3.43, 5.24],
      [2.16, 5.18],
    ],
  ],
  3: [
    [
      [2.43, 6.51],
      [2.76, 6.56],
      [2.43, 6.1],
      [1.91, 5.91],
    ],
    [
      [2.89, 6.59],
      [3.16, 6.6],
      [3.15, 5.81],
      [2.51, 5.96],
    ],
    [
      [3.25, 6.6],
      [3.57, 6.54],
      [3.78, 5.94],
      [3.25, 5.81],
    ],
  ],
};
