// Embraer E175 LR, Airport Planning Manual APM-2259 rev. 13.
// Fig. 2.7, p. 2-16 (PDF 42): paired the pane outlines from the side
// and plan vectors at matching stations. Port-side plan coordinates have
// centreline y=481.94 pt, nose x=49.585 pt, scale 15.81 pt/m.
// Cross-check: Fig. 2.1 p. 2-4 (PDF 30) front elevation, centre x=285.374 pt,
// scale ~10.18 pt/m from the gear track. The windscreen has an inboard
// offset of ~59 mm in front view vs ~76 mm in plan, and an outboard
// edge widening from ~0.72 to ~0.94 m. Use the midpoint of those readings.
// Rounded corners are approximated by quadrilateral vertices. Heights
// follow the same nominal loading adjustment as embProfile. The forward
// lower corner of the side pane follows the rounded plan edge at x=88.744 pt.
// [station aft of nose, height above apron, distance from centreline], m.
// Clockwise from upper forward in port elevation. Mirror z for starboard.
export const embGlazing = [
  [
    [2.348, 3.985, 0.068],
    [2.628, 3.966, 0.72],
    [2.242, 3.528, 0.942],
    [1.712, 3.555, 0.068],
  ],
  [
    [2.764, 3.961, 0.81],
    [3.234, 3.934, 1.046],
    [3.234, 3.434, 1.28],
    [2.477, 3.519, 1.038],
  ],
];
