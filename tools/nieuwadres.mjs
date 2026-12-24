/* Vestigia – de app klaarzetten voor het nieuwe adres (rij 188). Maakt uit-app/ met alleen de bestanden van de app, en zet het
   nieuwe adres in het deelkaartje (og:url en og:image). Verder precies dezelfde app, met hetzelfde versienummer als op het
   oude adres (risico T3b). Draait in .github/workflows/live.yml, na versie.mjs.   Gebruik:  node tools/nieuwadres.mjs */
import fs from "fs";
import path from "path";
import { ROOT, APP_BESTANDEN } from "./laad.mjs";

const UIT = path.join(ROOT, "uit-app"), OUD = "https://tomhuijnen.github.io/Vestigia/";
const nieuw = (/nieuw:\s*"(https:\/\/[^"]+\/)"/.exec(fs.readFileSync(path.join(ROOT, "config.js"), "utf8")) || [])[1];
if (!nieuw){ console.error("STOP: geen nieuw adres in config.js (verhuizing)"); process.exit(1); }
fs.rmSync(UIT, { recursive: true, force: true });
fs.mkdirSync(UIT);
for (const f of APP_BESTANDEN) fs.cpSync(path.join(ROOT, f), path.join(UIT, f), { recursive: true });
const html = fs.readFileSync(path.join(UIT, "index.html"), "utf8");
if (html.split(OUD).length !== 3){ console.error("STOP: het oude adres hoort twee keer in index.html te staan (og:url en og:image)"); process.exit(1); }
fs.writeFileSync(path.join(UIT, "index.html"), html.replaceAll(OUD, nieuw));
fs.writeFileSync(path.join(UIT, "_headers"), "/sw.js\n  Cache-Control: no-cache\n");
console.log("Klaar voor " + nieuw);
