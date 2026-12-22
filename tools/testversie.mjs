/* Vestigia – de testversie van de app (rij 175). Maakt de map uit-test/ met een kopie van de app die:
   - met de TESTdatabase praat (project ‘Vestigia test’, alleen nepspelers), nooit met de echte;
   - bovenaan altijd een balk ‘TEST’ heeft, en op het beginscherm ‘Vestigia TEST’ heet;
   - van de browser alleen verbinding mag maken met de testdatabase (Content-Security-Policy), ook als er iets misgaat.
   De echte app verandert hier niet door: alles gebeurt in de kopie. Draait in .github/workflows/testversie.yml, na versie.mjs.
   Gebruik:  node tools/testversie.mjs */
import fs from "fs";
import path from "path";
import { ROOT } from "./laad.mjs";

const ECHT = "qspjhhqpcpfbkwyeejoi", TEST = "pduvmzctxujzmqxbnlky";
const ADRES = `https://${TEST}.supabase.co`, SLEUTEL = "sb_publishable_W73uxy696oBVJQRQdn_zOA_fmb5Uu1U";   // openbaar, mag in de app staan
const UIT = path.join(ROOT, "uit-test"), stop = t => { console.error("STOP: " + t); process.exit(1); };
const uit = f => path.join(UIT, f);
function vervang(f, wat, door){
  const s = fs.readFileSync(uit(f), "utf8");
  if (s.split(wat).length !== 2) stop(`${f}: ‘${String(wat).slice(0, 60)}’ hoort er precies één keer in te staan`);
  fs.writeFileSync(uit(f), s.replace(wat, () => door));
}

fs.rmSync(UIT, { recursive: true, force: true });
fs.mkdirSync(UIT);
/* alleen wat de app zelf nodig heeft */
for (const f of ["index.html", "bibliotheek.html", "app.webmanifest", "sw.js", "css", "data", "icons", "js"]) fs.cpSync(path.join(ROOT, f), uit(f), { recursive: true });

fs.writeFileSync(uit("config.js"), `/* TESTVERSIE: praat met de testdatabase, niet met de echte. */
window.VESTIGIA_CONFIG = { supabaseUrl: "${ADRES}", supabaseKey: "${SLEUTEL}", test: true };
`);
vervang("index.html", "<title>Vestigia</title>", '<title>TEST – Vestigia</title>\n<meta name="robots" content="noindex">');
vervang("index.html", 'name="apple-mobile-web-app-title" content="Vestigia"', 'name="apple-mobile-web-app-title" content="Vestigia TEST"');
vervang("index.html", '<script src="config.js"></script>', `<style>
.testbalk{position:fixed; top:0; left:0; right:0; z-index:2147483647; pointer-events:none; padding-top:env(safe-area-inset-top, 0px);
  background:repeating-linear-gradient(135deg, #f2b705 0 14px, #ffcf33 14px 28px); color:#1d1a10; text-align:center;
  font:700 11px/16px Karla, system-ui, sans-serif; letter-spacing:.06em}
.testbalk span{background:#ffcf33; padding:0 8px}
/* de smalle koppen 10 px lager, zodat de balk de titel niet raakt */
.kopklein .mh-in{padding-top:calc(18px + env(safe-area-inset-top))}
.slimbar{padding-top:calc(17px + env(safe-area-inset-top))}
.dexplak{top:calc(60px + env(safe-area-inset-top))}
</style>
<div class="testbalk" role="note"><span>TEST – telt niet mee</span></div>
<script src="config.js"></script>`);
const m = JSON.parse(fs.readFileSync(uit("app.webmanifest"), "utf8"));
fs.writeFileSync(uit("app.webmanifest"), JSON.stringify({ ...m, name: "Vestigia TEST", short_name: "Vestigia TEST" }, null, 2));
/* Cloudflare Pages leest _headers: niet vindbaar in zoekmachines, en alleen verbinding met de testdatabase */
fs.writeFileSync(uit("_headers"), `/*
  X-Robots-Tag: noindex
  Content-Security-Policy: connect-src 'self' ${ADRES} https://fonts.googleapis.com https://fonts.gstatic.com
/sw.js
  Cache-Control: no-cache
`);

/* slot: nergens in de kopie mag het echte adres staan */
const loop = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? loop(path.join(d, e.name)) : [path.join(d, e.name)]);
const alle = loop(UIT);
for (const f of alle) if (fs.readFileSync(f).includes(ECHT)) stop(`${path.relative(UIT, f)} bevat het adres van de echte database`);
console.log(`Testversie klaar in uit-test/: ${alle.length} bestanden.`);
