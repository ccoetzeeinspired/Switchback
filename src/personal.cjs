// Optional. Keep the user's offline GPX entirely outside source control.
const fs = require("node:fs");
const xml = fs.readFileSync(process.argv[2], "utf8");
if (!xml.includes("<gpx") || xml.length > 8000000) throw Error("Supply a GPX under 8 MB");
fs.writeFileSync("assets/personal.js", "window.privateTrack=" + JSON.stringify(xml) + ";");
