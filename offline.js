import { mkdirSync } from "node:fs";
mkdirSync("scratch", { recursive: true });
import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist" + path, "utf8");
const file = read("/index.html")
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, path) =>
      '<script type="module">' +
      read(path).replaceAll(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, path) =>
      "<style>" +
      read(path).replace(
        /url\((\/assets\/[^)]+\.woff2?)\)/g,
        (_, file) =>
          "url(data:font/" +
          file.split(".").pop() +
          ";base64," +
          readFileSync("dist" + file).toString("base64") +
          ")",
      ) +
      "</style>",
  );
if (file.includes('src="/assets/') || file.includes("url(/assets/"))
  throw Error("External assets remain");
writeFileSync("scratch/ApronSim.html", file);

// Keep the simulator functional when an in-app browser does not forward
// authentication to the separate module, stylesheet and font requests.
if (process.argv.includes("--site")) {
  writeFileSync("dist/index.html", file);
  // Only a redirect for old bookmarks. All devices run the same entry.
  writeFileSync(
    "dist/phone.html",
    `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./"><title>ApronSim</title><a href="./">Open ApronSim</a>`,
  );
}
