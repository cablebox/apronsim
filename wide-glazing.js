// Approximate glazing outlines digitized from manufacturer three-views.
// Metres [station aft of nose, elevation above nominal ground, |z| from
// centerline], clockwise in the nose-left elevation, upper forward first.
// Elevations use the wide-profile.js registration. Four vertices approximate
// each rounded pane. Z uses the plan, checked against the head-on projection.
// These are drawing estimates, with roughly 5–10 cm corner uncertainty.
export const wideGlazing = {
  // Boeing 787-9 D6-58333 Rev Q, §2.2.2 p. 2-6 (PDF 22), plan and front,
  // §2.3.2 p. 2-9 (PDF 25), side. Front crop [287,630,335,690] pt at
  // 11 px/pt: center x=248.5, outermost glass x≈355, ~65 px/m.
  // The rounded rear upper corner is interpolated between the projections.
  2: [
    [
      [2.16, 5.82, 0.08],
      [2.64, 5.84, 0.82],
      [1.98, 5.22, 0.91],
      [1.47, 5.2, 0.08],
    ],
    [
      [2.77, 5.84, 0.96],
      [3.25, 5.79, 1.33],
      [3.43, 5.24, 1.64],
      [2.16, 5.18, 1.06],
    ],
  ],
  // Airbus A350-900 AC July 2026 §2-2-0 pp. 2–3 (PDF 50–51), front,
  // side and plan. Front crop [288,435,330,470] pt at 14 px/pt:
  // center x=285.5, outermost glass x≈407, ~71 px/m. Plan ~65.4 px/m.
  3: [
    [
      [2.41, 6.51, 0.06],
      [2.76, 6.56, 0.73],
      [2.43, 6.1, 0.98],
      [1.91, 5.91, 0.07],
    ],
    [
      [2.88, 6.59, 0.83],
      [3.16, 6.6, 1.07],
      [3.15, 5.81, 1.51],
      [2.51, 5.96, 1.1],
    ],
    [
      [3.25, 6.6, 1.16],
      [3.56, 6.54, 1.28],
      [3.78, 5.94, 1.71],
      [3.25, 5.81, 1.58],
    ],
  ],
};
