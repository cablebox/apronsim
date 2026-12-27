// Local coordinates below the cab, viewed by the same underfloor camera as the bogie.
export function breakdown(bridge, { group, box, cyl }) {
  const rig = group(bridge),
    tray = group(rig),
    panel = group(rig);
  const wire = 0x394051,
    steel = 0x9ba6ae;
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.119;
    cyl(tray, 0, 0, z, 0.052, 3.2, steel, "x");
    for (const x of [-1.46, -0.62, 0.61, 1.46])
      cyl(tray, x, 0, z, 0.061, 0.062, wire, "x");
  }
  for (const x of [-1.52, 0, 1.52])
    box(tray, x, -0.065, 0, 0.07, 0.038, 0.54, wire);
  const cables = [-0.16, 0.16].map((z) => cyl(rig, 0, 0, z, 0.024, 1, wire));
  box(panel, 0, 0, 0, 1.12, 0.042, 0.74, 0xced4d4);
  for (const z of [-0.32, 0.32])
    box(panel, 0, 0.038, z, 1.08, 0.05, 0.05, 0x566575);
  box(panel, 0, 0.023, 0, 0.61, 0.01, 0.25, 0xf7ac17);
  for (let i = -2; i <= 2; i++)
    box(panel, i * 0.113, 0.032, 0, 0.046, 0.008, 0.23, 0x181c21).rotation.y =
      0.35;
  for (const x of [-0.48, 0.48])
    for (const z of [-0.23, 0.23]) cyl(panel, x, 0.03, z, 0.022, 0.025, wire);
  return (s) => {
    const t = s.story;
    rig.visible = t.fault === "tray" || t.fault === "panel";
    if (!rig.visible) return;
    const isTray = t.fault === "tray",
      h = s.h - 0.72;
    tray.visible = isTray;
    panel.visible = !isTray;
    rig.position.set(s.x, 0, s.z);
    rig.rotation.y = (-s.yaw * Math.PI) / 180;
    const age = t.age,
      fall = Math.sqrt((2 * (h - 0.105)) / 9.81),
      after = Math.max(0, age - fall);
    const bounce = Math.max(0, 2.1 * after - 4.905 * after ** 2);
    const y = Math.max(0.105, h - 4.905 * age ** 2) + bounce;
    tray.position.set(0, y, -1.69);
    tray.rotation.z = Math.min(0.22, (y - 0.105) / 1.6) * Math.sin(5 * age);
    tray.rotation.y = Math.min(0.15, age * 0.22);
    panel.position.set(-0.44, y - 0.083, -1.92);
    panel.rotation.x = Math.PI * (Math.min(1, age / fall) - 1);
    panel.rotation.y =
      Math.min(age, fall) * 0.48 + Math.min(after, 0.43) * 0.09;
    cables.forEach((c, i) => {
      c.visible = isTray;
      const dx = 0.24 + i * 0.1,
        dy = h - y;
      c.position.set(1.43 - dx / 2, y + dy / 2, -1.92 + (i ? 0.16 : -0.16));
      c.scale.y = Math.hypot(dx, dy);
      c.rotation.z = Math.atan2(dx, dy);
    });
  };
}
