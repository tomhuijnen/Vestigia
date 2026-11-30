/* App-icoon (update 127): rendert de PNG's uit icons/app.svg.
   - app-192.png, app-512.png: het icoon zoals het is (afgeronde hoeken)
   - maskable-512.png, apple-touch-icon.png (180): vierkant zonder afronding; Android en iOS ronden zelf af.
     De poot valt ruim binnen de veilige cirkel (80 %) van een maskable icoon.
   Gebruik: node tools/icoon.mjs   (nodig: Playwright, zoals bij tools/test.mjs) */
import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { ROOT } from "./laad.mjs";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch(e){ try { ({ chromium } = require(path.join(process.env.NPM_GLOBAL || "/opt/npm-tools/node_modules", "playwright"))); }
  catch(e2){ console.error("Playwright ontbreekt: npm i -g playwright"); process.exit(1); } }

const bron = fs.readFileSync(path.join(ROOT, "icons", "app.svg"), "utf8");
const vierkant = bron.replace(/rx="112"/g, 'rx="0"');
const BEELDEN = [["app-192.png", 192, bron], ["app-512.png", 512, bron], ["maskable-512.png", 512, vierkant], ["apple-touch-icon.png", 180, vierkant]];

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const pg = await browser.newPage();
for (const [naam, maat, svg] of BEELDEN){
  await pg.setViewportSize({ width: maat, height: maat });
  await pg.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${maat}px;height:${maat}px}</style>${svg}`);
  await pg.screenshot({ path: path.join(ROOT, "icons", naam), omitBackground: true });
}
await browser.close();
console.log(`${BEELDEN.length} icoonbeelden in icons/`);
