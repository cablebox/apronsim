// The physics and source data stay in SI. Convert only at display boundaries.
export const inch = 0.0254;
export const foot = 12 * inch;
export const feet = (m, digits = 2) => (m / foot).toFixed(digits);
export const inches = (m, digits = 2) => (m / inch).toFixed(digits);
export const speedText = (v) => feet(v) + " ft/s";

export function gaugeText(v, i) {
  if (i === 0)
    return v < foot ? inches(Math.max(v, 0)) + " in" : feet(v) + " ft";
  const text = i === 3 ? v.toFixed(1) : inches(v, 1);
  return (
    (Number(text) > 0 ? "+" : "") +
    (Number(text) === 0 ? "0.0" : text) +
    (i === 3 ? "°" : " in")
  );
}
