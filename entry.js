import * as T from "three/webgpu";
import { halfBreadth } from "./fleet.js";

// Generic galley behind the actual cut-out in the port hull.
// Crew operation is represented by the end states of the door.
export function entry(model, f, { group, box, batch, beam }) {
  const [, w, h] = f.doors[0],
    sill = f.sills[f.nominal],
    z = halfBreadth(f, 0, sill);
  const bay = group(model, 0, sill, z);
  const wall = 0xb4b7bb,
    trim = 0x464d58;
  const liner = new T.MeshBasicMaterial({ color: 0xe9e2d3 });
  const light = new T.MeshBasicMaterial({ color: 0xfff2d7 });
  const end = z + 0.21;
  const depth = z - halfBreadth(f, -1.04, sill + h) + 0.135;
  const inside = end - depth;
  // A tapered reveal follows the hull, stepping back to the galley.
  const surface = (x, y) => halfBreadth(f, x, sill + y) - z - 0.012;
  const faces = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 28; i++) {
      const a = (h * i) / 28,
        b = (h * (i + 1)) / 28,
        x = (side * w) / 2;
      const p = [x, a, surface(x, a)],
        q = [x, b, surface(x, b)],
        r = [side * 1.06, a, -depth],
        t = [side * 1.06, b, -depth];
      faces.push(...p, ...q, ...r, ...q, ...t, ...r);
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = i / 24 - 0.5,
      b = (i + 1) / 24 - 0.5;
    const p = [a * w, h, surface(a * w, h)],
      q = [b * w, h, surface(b * w, h)];
    const r = [a * 2.12, h - 0.04, -depth],
      t = [b * 2.12, h - 0.04, -depth];
    faces.push(...p, ...q, ...r, ...q, ...t, ...r);
  }
  const reveal = new T.BufferGeometry();
  reveal.setAttribute("position", new T.Float32BufferAttribute(faces, 3));
  reveal.computeVertexNormals();
  const lining = new T.Mesh(
    reveal,
    new T.MeshStandardMaterial({ side: T.DoubleSide, color: 0xc7cacf }),
  );
  bay.add(lining);
  for (const m of [liner, light, lining.material]) m.userData.entry = true;

  box(bay, 0, -0.06, -end / 2, 2.3, 0.114, end, 0x323b49);
  box(bay, 0, 0.002, -0.082, w, 0.012, 0.18, 0x919ca5);
  for (let i = 0; i < 5; i++)
    box(bay, 0, 0.011, -0.016 - i * 0.032, w - 0.04, 0.003, 0.006, trim);
  box(bay, 0, h - 0.027, -depth - inside / 2, 2.22, 0.04, inside, liner);
  box(bay, 0, h / 2, -end, 2.3, h, 0.1, trim);
  for (const s of [-1, 1]) {
    box(bay, s * 1.06, h / 2, -depth - inside / 2, 0.09, h, inside, wall);
    box(
      bay,
      s * 0.78,
      h - 0.054,
      -depth - inside / 2,
      0.095,
      0.027,
      inside,
      light,
    );
    box(bay, s * 0.53, h * 0.49, -end + 0.081, 1.036, h * 0.98, 0.056, wall);
    for (const i of [-1, 1]) {
      const x = 0.53 * s + 0.245 * i;
      box(bay, x, 0.47, -end + 0.134, 0.46, 0.88, 0.062, 0x586575);
      box(bay, x, 0.47, -end + 0.167, 0.419, 0.826, 0.013, 0x949b9d);
      box(bay, x, 0.809, -end + 0.181, 0.24, 0.054, 0.023, trim);
      box(bay, x, 0.81, -end + 0.2, 0.18, 0.024, 0.022, wall);
      box(bay, x, 1.451, -end + 0.145, 0.465, 0.574, 0.093, liner);
      box(bay, x, 1.27, -end + 0.197, 0.168, 0.023, 0.016, trim);
    }
    box(bay, s * 0.53, 0.962, -end + 0.174, 1.052, 0.054, 0.326, trim);
    box(bay, s * 0.9, 1.534, -end + 0.205, 0.069, 0.027, 0.025, 0xbe2818);
  }
  batch(bay);
  const shoe = group(model, -w * 0.46, sill, z + 0.09);
  box(shoe, 0, 0, 0, 0.188, 0.037, 0.164, 0xf7b619);
  box(shoe, 0, 0.028, 0, 0.128, 0.019, 0.095, 0x26292e);
  beam(shoe, [-0.082, 0, 0.02], [-0.162, -0.036, 0.22], 0.014, trim);
  const panel = model.getObjectByName("L1Panel");
  return (t) => {
    bay.visible = !!t?.doorOpen;
    if (panel) panel.visible = !bay.visible;
    shoe.visible = !!t?.shoe && bay.visible;
    shoe.position.y = sill - 0.026;
    shoe.position.z = z + 0.19 - (t?.shoe || 0) / 1000;
  };
}
