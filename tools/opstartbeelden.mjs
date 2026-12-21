/* Opstartbeelden voor iPhone en iPad (update 26b, sinds update 127 met hoogtelijnen): het groen van de openingsanimatie, in plaats van het zwarte
   scherm dat iOS anders ~1 seconde laat zien na het tikken op het icoon. iOS gebruikt een opstartbeeld alleen als het
   precies de pixelmaat van het scherm heeft, vandaar één beeld per schermmaat, en een tweede reeks voor de donkere stand
   van het toestel (de opening is daar lichter groen).
   Sinds update 127 is het het nieuwe groen met de hoogtelijnen van icons/hoogtelijnen.svg, precies zoals het eerste beeld
   van de openingsanimatie in het nieuwe uiterlijk; daarom rendert Playwright de beelden (zoals bij tools/test.mjs).
   Daarna zijn ze verkleind tot 32 kleuren (Pillow: quantize, zonder dithering): van ±500 kB naar ±125 kB per beeld.
   Gebruik: node tools/opstartbeelden.mjs   → schrijft icons/opstart/*.png en zet de <link>-regels in index.html
   (tussen <!-- opstartbeelden --> en <!-- /opstartbeelden -->). Komt er een nieuw iPhone-formaat bij: zet het in SCHERMEN. */
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { ROOT } from "./laad.mjs";

/* CSS-breedte × CSS-hoogte (staand) en pixelverhouding */
const SCHERMEN = [
  [440, 956, 3],   // iPhone 16/17 Pro Max
  [420, 912, 3],   // iPhone Air
  [402, 874, 3],   // iPhone 16 Pro, 17, 17 Pro
  [430, 932, 3],   // iPhone 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  [393, 852, 3],   // iPhone 14 Pro, 15, 15 Pro, 16
  [428, 926, 3],   // iPhone 12/13 Pro Max, 14 Plus
  [390, 844, 3],   // iPhone 12, 12 Pro, 13, 13 Pro, 14, 16e
  [375, 812, 3],   // iPhone X, XS, 11 Pro, 12 mini, 13 mini
  [414, 896, 3],   // iPhone XS Max, 11 Pro Max
  [414, 896, 2],   // iPhone XR, 11
  [414, 736, 3],   // iPhone 6/7/8 Plus
  [375, 667, 2],   // iPhone 6/7/8, SE (2e en 3e generatie)
  [320, 568, 2],   // iPhone SE (1e generatie)
  [1024, 1366, 2], // iPad Pro 12,9"
  [1032, 1376, 2], // iPad Pro 13" (M4)
  [834, 1194, 2],  // iPad Pro 11"
  [834, 1210, 2],  // iPad Pro 11" (M4)
  [820, 1180, 2],  // iPad Air, iPad (10e generatie)
  [810, 1080, 2],  // iPad (7e–9e generatie)
  [834, 1112, 2],  // iPad Air (3e generatie)
  [744, 1133, 2],  // iPad mini (6e generatie)
  [768, 1024, 2]   // oudere iPads, iPad mini
];
/* zelfde groen als het openingsscherm in het nieuwe uiterlijk (css/nieuw.css: #opening, licht en donker) */
/* donker eerst en met voorwaarde, licht daarna zonder: zo krijgt een toestel dat de donkere voorwaarde niet kent altijd het lichte beeld */
const KLEUR = { donker: "#2c5c40", licht: "#3f7a57" };

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch(e){ try { ({ chromium } = require(path.join(process.env.NPM_GLOBAL || "/opt/npm-tools/node_modules", "playwright"))); }
  catch(e2){ console.error("Playwright ontbreekt: npm i -g playwright"); process.exit(1); } }
const lijnen = "data:image/svg+xml;base64," + fs.readFileSync(path.join(ROOT, "icons", "hoogtelijnen.svg")).toString("base64");

const map = path.join(ROOT, "icons", "opstart");
fs.mkdirSync(map, { recursive: true });
for (const f of fs.readdirSync(map)) if (f.endsWith(".png")) fs.unlinkSync(path.join(map, f));
const regels = [];
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
for (const [w, h, r] of SCHERMEN){
  const pg = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: r });
  for (const [stand, kleur] of Object.entries(KLEUR)){
    const naam = `${stand}-${w * r}x${h * r}.png`;
    await pg.setContent(`<style>html,body{margin:0;height:100%;background:${kleur} url(${lijnen}) center/cover no-repeat}</style>`);
    await pg.screenshot({ path: path.join(map, naam) });
    regels.push(`<link rel="apple-touch-startup-image" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)${stand === "donker" ? " and (prefers-color-scheme: dark)" : ""}" href="icons/opstart/${naam}">`);
  }
  await pg.close();
}
await browser.close();
const html = path.join(ROOT, "index.html"), oud = fs.readFileSync(html, "utf8");
const nieuw = oud.replace(/<!-- opstartbeelden -->[\s\S]*?<!-- \/opstartbeelden -->/, `<!-- opstartbeelden -->\n${regels.join("\n")}\n<!-- /opstartbeelden -->`);
if (nieuw === oud && !oud.includes("<!-- opstartbeelden -->")) throw new Error("Markering <!-- opstartbeelden --> niet gevonden in index.html");
fs.writeFileSync(html, nieuw);
console.log(`${regels.length} opstartbeelden in icons/opstart/ en in index.html`);
