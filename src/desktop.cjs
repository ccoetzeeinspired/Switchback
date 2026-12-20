const fs = require("node:fs");
const read = (f) => fs.readFileSync("assets/" + f, "utf8");
let html = read("index.html")
  .replace("media-src blob:", "img-src 'self' data:; media-src blob:")
  .replace(/<link rel="stylesheet" href="([\w.]+)"\s*\/?>/g, (_, f) => "<style>" + read(f) + "</style>")
  .replace(
    /url\(headland.svg\)/g,
    () => "url(data:image/svg+xml;base64," + Buffer.from(read("headland.svg")).toString("base64") + ")",
  )
  .replace('<script src="engine.js">', '<script src="desktop.js"></script><script src="engine.js">')
  .replace(/<script src="([\w.]+)"><\/script>/g, (_, f) => {
    if (f === "personal.js" && !fs.existsSync("assets/" + f)) return "";
    return "<script>" + read(f).replace(/<\/script/gi, "<\\/script") + "</script>";
  });
fs.writeFileSync("Switchback.html", html);
