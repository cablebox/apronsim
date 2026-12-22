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
