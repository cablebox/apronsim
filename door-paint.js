// Procedural exterior L1 markings. Coordinates are metres in the door plane.
export function paintDoor(c, id, w, h) {
  c.save();
  const left = -w / 2,
    right = w / 2;
  const navy = "#26333e",
    red = "#c52d29",
    paint = "#f0f3f5";
  const metal = ["#78848d", "#e9edef", "#b3bfc7", "#8796a0", "#d8dfe3"];
  const well = ["#25313c", "#68787e", "#a9b6bf", "#edf1f2"];
  function gradient(x, y, X, Y, colors) {
    const g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    return g;
  }
  const vertical = (y, h, colors) => gradient(0, y, 0, y + h, colors);
  function box(x, y, width, height, r, fill, stroke, size = 0.002) {
    c.beginPath();
    c.roundRect(x, y, width, height, r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = size;
      c.stroke();
    }
  }
  function dot(x, y, r, col) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fillStyle = col;
    c.fill();
  }
  function fastener(x, y, r = 0.0038) {
    dot(x, y + 0.0018, r, "#ffffffbf");
    dot(x, y, r, "#62717f86");
    dot(x, y, r * 0.56, "#d6dce0");
  }
  function text(s, x, y, size, col = navy, max = w * 0.75) {
    c.save();
    c.translate(x, y);
    c.scale(size / 100, size / 100);
    c.font = "bold 100px Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = col;
    c.fillText(s, 0, 0, (max * 100) / size);
    c.restore();
  }

  // Nested highlights and creases along the curved skin and gasket.
  function outline(d, col) {
    box(left + d, d, w - 2 * d, h - 2 * d, 0.145 - d, col);
  }
  outline(0, "#75818b");
  outline(0.003, "#242d34");
  outline(0.012, "#8e9aa1");
  outline(0.016, vertical(0, h, ["#c6cdd1", "#feffff", "#e0e5e9"]));
  outline(
    0.023,
    gradient(left, 0, right, h, [
      "#e4e9ec",
      "#fbfcfd",
      paint,
      "#e7ecf0",
      "#dce2e6",
    ]),
  );
  c.clip();
  for (let x = left + 0.16; x < right - 0.14; x += 0.043) {
    fastener(x, 0.044);
    fastener(x, h - 0.056);
  }
  for (let y = 0.16; y < h - 0.14; y += 0.048) {
    fastener(left + 0.045, y);
    fastener(right - 0.045, y);
  }
  // Flush fittings on the forward edge.
  for (const ratio of id === 1 ? [0.19, 0.51, 0.82] : [0.245, 0.746]) {
    const y = ratio * h;
    box(left + 0.013, y - 0.05, 0.09, 0.1, 0.013, "#d3dce1", "#84909c");
    box(
      left + 0.018,
      y - 0.029,
      0.046,
      0.058,
      0.007,
      vertical(y - 0.029, 0.058, metal),
      "#6d7a85",
    );
    for (const dy of [-0.032, 0, 0.032]) fastener(left + 0.083, y + dy, 0.005);
  }

  // The viewport has a machined rim, recessed rubber bead and blue tinted glass.
  const px = [0, 0, -0.05, -0.065][id] || 0,
    py = Math.max(0.23, h - [1.415, 1.38, 1.5, 1.51][id]);
  const rx = [0.088, 0.078, 0.103, 0.094][id] || 0.09;
  const ry = rx * [1.34, 1.43, 1.33, 1.37][id];
  function windowLayer(extra, col) {
    const a = rx + extra,
      b = ry + extra;
    box(px - a, py - b, 2 * a, 2 * b, a * 0.96, col);
  }
  windowLayer(0.037, "#c1cbd2");
  windowLayer(0.034, vertical(py - ry, 2 * ry, ["#f9fbfc", "#e1e6eb", "#fff"]));
  windowLayer(0.023, vertical(py - ry, 2 * ry, well));
  windowLayer(0.016, "#29353c");
  windowLayer(0.009, "#657582");
  windowLayer(0.005, "#131e27");
  windowLayer(
    0,
    vertical(py - ry, ry * 2, [
      "#0c1d2c",
      "#263d53",
      "#637f92",
      "#385064",
      "#12283b",
    ]),
  );
  c.save();
  c.clip();
  c.fillStyle = "#d3efff26";
  c.beginPath();
  c.moveTo(px - rx, py - ry * 0.58);
  c.lineTo(px + rx, py - ry);
  c.lineTo(px + rx, py - 0.018);
  c.lineTo(px - rx, py + 0.012);
  c.fill();
  c.fillStyle = "#14283b80";
  c.fillRect(px - rx, py + 0.022, rx * 2, 0.009);
  box(px - rx + 0.012, py - ry * 0.56, 0.008, ry * 0.58, 0.004, "#d9eeff5c");
  c.restore();

  // Raised handle, dark finger recess and pivot.
  const y = h - [0.955, 0.974, 0.993, 1.017][id],
    x = id === 3 ? 0.047 : id === 1 ? -0.022 : 0;
  const len = Math.min(w * 0.365, 0.33),
    pivot = x - len * 0.5 + 0.036;
  c.save();
  c.translate(x, y);
  box(
    -len / 2 - 0.014,
    -0.041,
    len + 0.028,
    0.093,
    0.031,
    "#fafbfd",
    "#87939e",
    0.003,
  );
  box(-len / 2, -0.031, len, 0.076, 0.024, vertical(-0.031, 0.076, well), navy);
  box(-len / 2 + 0.021, -0.016, len - 0.035, 0.049, 0.014, "#1a2630");
  box(
    -len / 2 + 0.026,
    -0.022,
    len - 0.044,
    0.034,
    0.008,
    vertical(-0.022, 0.034, metal),
    "#46545f",
  );
  box(len / 2 - 0.073, -0.02, 0.049, 0.03, 0.005, paint, "#72838e");
  text("PUSH", len / 2 - 0.049, -0.005, 0.012, navy, 0.042);
  dot(pivot - x, -0.005, 0.025, navy);
  dot(pivot - x, -0.005, 0.022, vertical(-0.027, 0.044, metal));
  fastener(pivot - x, -0.005, 0.008);
  c.restore();

  const r = len - 0.034;
  c.beginPath();
  c.arc(pivot, y, r, -0.235, -1.23, true);
  c.lineWidth = 0.011;
  c.strokeStyle = red;
  c.stroke();
  c.save();
  c.translate(pivot + r * Math.cos(1.23), y - r * Math.sin(1.23));
  c.rotate(0.34);
  c.fillStyle = red;
  c.beginPath();
  c.moveTo(-0.035, 0);
  c.lineTo(0.009, -0.019);
  c.lineTo(0.009, 0.019);
  c.fill();
  c.restore();
  text("OPEN", pivot + r * 0.66, y - r * 0.45, 0.027, red, 0.092);
  text("TO OPEN", x, y + 0.092, 0.021);
  text("PUSH  •  LIFT HANDLE", x, y + 0.119, 0.016);

  // Small warning decal and threshold screws.
  const dx = right - 0.131,
    dy = h * 0.27;
  box(dx - 0.061, dy - 0.039, 0.122, 0.078, 0.004, paint, "#8996a1");
  box(dx - 0.06, dy - 0.038, 0.12, 0.023, 0.002, red);
  text("WARNING", dx, dy - 0.026, 0.016, "white");
  text("STAND CLEAR", dx, dy, 0.013);
  text("OF DOOR", dx, dy + 0.018, 0.013);
  const span = w - 0.266;
  box(
    -span / 2,
    h - 0.046,
    span,
    0.031,
    0.007,
    vertical(h - 0.046, 0.031, metal),
    "#88949e",
  );
  for (let i = 0; i <= 8; i++)
    fastener((i / 8 - 0.5) * (span - 0.032), h - 0.033, 0.004);
  c.restore();
}
