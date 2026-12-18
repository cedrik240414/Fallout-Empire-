#!/bin/sh
# Packt die Spieldateien (index.html, css, js) in server/site.js, damit der Worker sie selbst ausliefert.
# Alle Spielskripte werden zu einer einzigen, verkleinerten Datei zusammengefasst (der lesbare Quelltext wird nicht ausgeliefert).
set -e
cd "$(dirname "$0")"
[ -d node_modules/esbuild ] || npm install --silent --no-audit --no-fund
node -e '
const fs = require("fs"), crypto = require("crypto"), esbuild = require("esbuild");
let html = fs.readFileSync("index.html", "utf8");
const tags = [...html.matchAll(/<script src="(js\/[a-z0-9_]+\.js)"><\/script>\n?/g)];
if (!tags.length) throw new Error("keine Skripte in index.html gefunden");
const src = tags.map(m => fs.readFileSync(m[1], "utf8")).join("\n;\n");
const js = esbuild.transformSync(src, { minify: true, legalComments: "none", charset: "utf8", target: "es2020" }).code;
const css = esbuild.transformSync(fs.readFileSync("css/style.css", "utf8"), { loader: "css", minify: true }).code;
const h = crypto.createHash("sha256").update(js + css).digest("hex").slice(0, 10);
const first = tags[0][0];
html = html.replace(first, `<script src="/js/app.${h}.js"></script>\n`); for (const m of tags.slice(1)) html = html.replace(m[0], "");
html = html.replace(/href="css\/style\.css[^"]*"/, `href="/css/app.${h}.css"`);
const out = { "/index.html": html, [`/js/app.${h}.js`]: js, [`/css/app.${h}.css`]: css };
const ver = crypto.createHash("sha256").update(JSON.stringify(out)).digest("hex").slice(0, 12);
fs.writeFileSync("server/site.js", "// automatisch erzeugt von build.sh – nicht von Hand bearbeiten\nexport const VERSION = " + JSON.stringify(ver) + ";\nexport default " + JSON.stringify(out) + ";\n");
console.log("Version:", ver);
console.log("site.js:", tags.length, "Skripte gebündelt,", (fs.statSync("server/site.js").size / 1024).toFixed(0), "KB");
'
