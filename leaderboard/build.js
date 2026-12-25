import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = "dist/gates";
mkdirSync(out, { recursive: true });
const rows = [];
for (const file of ["major", "additional"]) {
  const csv = readFileSync("leaderboard/airports/" + file + ".csv", "utf8");
  // Match quoted fields (including escaped quotes) before consuming commas.
  for (const line of csv.trimEnd().split(/\r?\n/).slice(1)) {
    const fields = [...line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g)].map(
      (m) => m[1].replace(/^"|"$/g, "").replaceAll('""', '"'),
    );
    assert.equal(fields.length, 10);
    rows.push(fields.slice(0, 5));
  }
}
const ids = new Set(rows.map((row) => row[0]));
assert.equal(ids.size, rows.length);
const directory = JSON.parse(
  readFileSync("leaderboard/gates/gates.json", "utf8"),
);
for (const [id, { gates, nearBridge, repeated }] of Object.entries(directory)) {
  assert(ids.has(id), id);
  assert.equal(new Set(gates).size, gates.length);
  assert([...nearBridge, ...repeated].every((g) => gates.includes(g)));
  assert(!nearBridge.some((g) => repeated.includes(g)));
}
writeFileSync(out + "/airports.json", JSON.stringify(rows));
copyFileSync("leaderboard/gates/gates.json", out + "/gates.json");
copyFileSync("leaderboard/index.html", out + "/index.html");
