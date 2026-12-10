#!/bin/sh
# Packt die Spieldateien (index.html, css, js) in server/site.js, damit der Worker sie selbst ausliefert.
set -e
cd "$(dirname "$0")"
node -e '
const fs = require("fs"), path = require("path");
const files = ["index.html", ...fs.readdirSync("css").map(f => "css/" + f), ...fs.readdirSync("js").filter(f => f.endsWith(".js")).map(f => "js/" + f)];
const out = {}; for (const f of files) out["/" + f] = fs.readFileSync(f, "utf8");
const ver = require("crypto").createHash("sha256").update(JSON.stringify(out)).digest("hex").slice(0, 12);
fs.writeFileSync("server/site.js", "// automatisch erzeugt von build.sh – nicht von Hand bearbeiten\nexport const VERSION = " + JSON.stringify(ver) + ";\nexport default " + JSON.stringify(out) + ";\n");
console.log("Version:", ver);
console.log("site.js:", Object.keys(out).length, "Dateien,", (fs.statSync("server/site.js").size / 1024).toFixed(0), "KB");
'
