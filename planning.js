import { feet } from "./units.js";
import { fleet } from "./fleet.js";

function plan(f) {
  const { length: L, span: S, width: w, gear, engine, doors } = f;
  const r = w / 2,
    nose = doors[0][0],
    tip = f.wing[1],
    tail = f.stabilizer / 2;
  const outline = `M0 0 Q.6 ${-r} ${nose} ${-r} H${L * 0.69} Q${L * 0.88} ${-r} ${f.body} 0 Q${L * 0.88} ${r} ${L * 0.69} ${r} H${nose} Q.6 ${r} 0 0`;
  const side = `<path d="M${L * 0.3} 0 L${f.wing[0]} ${S / 2} H${tip} L${L * 0.52} 0 M${L * 0.81} 0 L${L * 0.96} ${tail} H${L} L${L * 0.94} 0" fill="#6d8598"/>
 <rect x="${engine.face}" y="${engine.offset - engine.radius}" width="${engine.radius * 3}" height="${2 * engine.radius}" rx=".6" fill="#a5bacb"/>`;
  const legs = [
    [gear.nose, 0],
    [gear.nose + gear.base, gear.track / 2],
    [gear.nose + gear.base, -gear.track / 2],
  ];
  return `<svg role="img" aria-label="Aircraft diagram showing L1 in amber and gear centers in blue" viewBox="-1 ${-S / 2 - 1} ${L + 2} ${S + 2}">
 ${side}<g transform="scale(1 -1)">${side}</g>
 <path d="${outline}" fill="#e5ebf1"/>
 ${doors.map(([x, width], i) => `<rect x="${x - width / 2}" y="${r - 0.5}" width="${width}" height=".75" fill="${i ? "#56728a" : "#e19600"}"/>`).join("")}
 ${legs.map(([x, z]) => `<circle cx="${x}" cy="${z}" r="${L * 0.011}" fill="#10649f"/>`).join("")}
 <path d="M${nose} ${r} v${S * 0.15}" stroke="#ffc332" stroke-width=".23"/>
 <circle cx="${nose}" cy="${r}" r="${L * 0.019}" fill="#ffc332"/>
 <text x="${nose}" y="${r + S * 0.24}" text-anchor="middle" font-size="${S * 0.08}" fill="#ffc332">L1</text></svg>`;
}
export function showPlanning(dialog, s, apply) {
  const f = fleet[s.a],
    gear = f.gear,
    [station, w, h] = f.doors[0];
  const stats = [
    ["Length × span", feet(f.length) + " × " + feet(f.span)],
    ["Body width × depth", feet(f.width) + " × " + feet(f.depth)],
    ["Nose to L1 center", feet(station)],
    ["L1 outline", feet(w) + " × " + feet(h) + (s.a === 2 ? "*" : "")],
    ["Nose to front gear", feet(gear.nose)],
    ["Wheelbase", feet(gear.base)],
    ["Main gear track", feet(gear.track)],
  ];
  dialog.querySelector("article").innerHTML = `<div class="planning">
 <small>Airport planning &nbsp; / &nbsp; dimensions in feet</small><h2>${f.variant}</h2>
 <div class="dimensions">${plan(f)}<div>${stats.map(([k, v]) => `<div>${k}<strong>${v}</strong></div>`).join("")}</div></div>
 <h3>Forward door sill</h3>
 <div class="choices">${f.sills.map((v, i) => `<button aria-pressed="${i === s.preset}" data-sill="${i}">${feet(v)} ft</button>`).join("")}</div>
 <p>Choosing a different height restarts the run. The target floor is 3.94 in below the sill.${s.a === 2 ? " *The 787 outline uses the published plan span and estimated height." : ""}</p>
 <h3>Aircraft turning radii</h3><div class="choices">${f.turns.map(([name], i) => `<button data-turn="${i}">${name}</button>`).join("")}</div>
 <div class="radii"></div>
 <p>${f.turnNote} These are planning values for taxiing. The aircraft stays parked in this exercise.</p>
 <a target="_blank" rel="noopener" href="${f.url}">${f.source} ↗</a></div>`;
  const turns = dialog.querySelectorAll("[data-turn]");
  function choose(i) {
    const [, ...radii] = f.turns[i],
      max = Math.max(...radii);
    turns.forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    dialog.querySelector(".radii").innerHTML = [
      "Inner main",
      "Outer main",
      "Nose gear",
      "Wingtip",
      "Nose",
      "Tail",
    ]
      .map(
        (label, j) =>
          `<div>${label}<i style="width:${(Math.abs(radii[j]) * 100) / max}%"></i><strong>${feet(radii[j])} ft</strong></div>`,
      )
      .join("");
  }
  turns.forEach((b, i) => (b.onclick = () => choose(i)));
  choose(turns.length - 1);
  dialog.querySelectorAll("[data-sill]").forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i !== s.preset) {
          dialog.close();
          apply(i);
        }
      }),
  );
  dialog.showModal();
}
