import * as T from "three/webgpu";

// One deck map keeps the diagonal paint flush with the grippy surface.
// Its scale is fixed to the cab centerline, independent of the red L1
// door-edge target carried by the cab.
function paintDeck(ctx, w, h) {
  let seed = 42;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const px = w / 2.76;
  const centre = w / 2;
  ctx.fillStyle = "#343c43";
  ctx.fillRect(0, 0, w, h);
  // Rolled tread and the painted warning tape on the leading edge.
  ctx.fillStyle = "#1e2428";
  ctx.fillRect(0, 0, w, 157);
  ctx.save();
  ctx.transform(1, 0, 0.53, 1, centre - 89, 31);
  ctx.fillStyle = "#ffc025";
  for (let j = -7; j <= 7; j++) ctx.fillRect(j * 0.2 * px, 0, 0.1 * px, 120);
  ctx.restore();
  for (let i = 0; i < 1050; i++) {
    const x = random() * w;
    const y = random() * h;
    ctx.fillStyle = random() > 0.5 ? "#dce4dd22" : "#05080955";
    ctx.fillRect(x, y, random() * 7 + 1, random() * 2 + 1);
  }
  // Concentrate scuffs in the passenger walking path and tape edges.
  for (let i = 0; i < 140; i++) {
    const x = (random() + random()) * centre;
    const y = i % 2 ? 146 + random() * 8 : random() * h;
    ctx.strokeStyle = "#22272b63";
    ctx.lineWidth = random() * 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + random() * 48 - 24, y + random() * 12);
    ctx.stroke();
  }
  const grit = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < grit.data.length; i += 4) {
    const delta = (random() - 0.5) * 46;
    for (let k = 0; k < 3; k++) grit.data[i + k] += delta;
  }
  ctx.putImageData(grit, 0, 0);
  // Quarter-foot indices with longer marks at each foot.
  ctx.fillStyle = "#e5e3ce";
  for (let i = -17; i <= 17; i++) {
    const major = i % 4 === 0;
    ctx.fillRect(
      centre + i * 0.0762 * px - 3,
      1,
      major ? 9 : 6,
      major ? 26 : 14,
    );
  }
  ctx.fillStyle = "#141a1f";
  ctx.fillRect(0, 160, w, 5);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = "#252b34";
    ctx.fillRect(0, h - 15 - 14 * i, w, 6);
    ctx.fillStyle = "#677177";
    ctx.fillRect(0, h - 15 - 14 * i, w, 2);
  }
}

export function cabDetails(cab, { mesh, box, texture }) {
  const rubber = 0x171c22,
    steel = 0x9ca7af,
    frame = 0x46505a,
    black = 0x101419,
    trim = 0x667482;

  const plate = new T.MeshStandardMaterial({
    map: texture(2048, 480, paintDeck),
    roughness: 0.91,
  });
  const surface = mesh(
    cab,
    new T.PlaneGeometry(2.76, 0.65),
    plate,
    0,
    0.092,
    -1.447,
  );
  surface.rotation.x = -Math.PI / 2;
  surface.castShadow = false;
  // Recessed backing, flexible bumper lip and two thin extruded ribs.
  box(cab, 0, 0.083, -1.447, 2.76, 0.016, 0.65, rubber);
  for (const z of [-1.803, -1.831])
    box(cab, 0, 0.091, z, 2.7, 0.005, 0.006, black);

  const head = new T.CylinderGeometry(0.012, 0.012, 0.008, 6);
  const washer = new T.CylinderGeometry(0.019, 0.019, 0.005, 14);
  for (const d of [-1, 1]) {
    // Window gasket, interior cap rail and outer retaining channel.
    box(cab, 1.409 * d, 1.658, -1.307, 0.05, 1.43, 0.045, rubber);
    box(cab, 1.398 * d, 0.989, -0.818, 0.091, 0.033, 1.055, trim);
    box(cab, 1.407 * d, 1.006, -0.818, 0.044, 0.025, 1.055, rubber);
    box(cab, 1.405 * d, 2.354, -0.818, 0.048, 0.063, 1.055, rubber);
    box(cab, 1.37 * d, 1.219, -1.367, 0.046, 2.316, 0.069, trim);
    box(cab, 1.348 * d, 1.219, -1.341, 0.012, 2.316, 0.012, steel);
    box(cab, 1.345 * d, 1.219, -1.402, 0.009, 2.316, 0.015, rubber);

    // Dark valleys and raised seams at the joins of the bellows.
    for (let j = 0; j < 4; j++) {
      const z = -1.426 - 0.092 * j;
      box(cab, 1.38 * d, 1.229, z, 0.018, 2.307, 0.011, rubber);
      box(cab, 1.377 * d, 1.229, z + 0.009, 0.012, 2.307, 0.008, frame);
      box(cab, d * 0.683, 2.373, z, 1.366, 0.018, 0.011, rubber);
    }
    box(cab, 1.344 * d, 1.23, -1.771, 0.01, 2.315, 0.016, black);
    for (let j = 0; j < 8; j++) {
      const y = 0.171 + j * 0.301;
      mesh(cab, washer, rubber, 1.344 * d, y, -1.369).rotation.z = Math.PI / 2;
      mesh(cab, head, steel, 1.339 * d, y, -1.369).rotation.z = Math.PI / 2;
    }
    for (const z of [-1.245, -1.508, -1.694]) {
      mesh(cab, washer, black, 1.298 * d, 0.094, z);
      mesh(cab, head, steel, 1.298 * d, 0.098, z);
    }
  }
}
