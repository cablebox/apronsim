import { rolldown } from "rolldown";
import { copyFileSync, mkdirSync } from "node:fs";
const out = "dist-api";
const bundle = await rolldown({
  input: "leaderboard/worker.js",
  platform: "neutral",
});
await bundle.write({ file: out + "/server/index.js", format: "esm" });
await bundle.close();
mkdirSync(out + "/drizzle", { recursive: true });
copyFileSync("leaderboard/schema.sql", out + "/drizzle/0000_leaderboard.sql");
