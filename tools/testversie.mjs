/* Vestigia – de testversie van de app (rij 175). Maakt de map uit-test/ met een kopie van de app die:
   - met de TESTdatabase praat (project ‘Vestigia test’, alleen nepspelers), nooit met de echte;
   - bovenaan altijd een balk ‘TEST’ heeft, en op het beginscherm ‘Vestigia TEST’ heet;
   - van de browser alleen verbinding mag maken met de testdatabase (Content-Security-Policy), ook als er iets misgaat.
   De echte app verandert hier niet door: alles gebeurt in de kopie. Draait in .github/workflows/testversie.yml, na versie.mjs.
   Gebruik:  node tools/testversie.mjs */
import fs from "fs";
import path from "path";
import { ROOT, APP_BESTANDEN } from "./laad.mjs";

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
for (const f of APP_BESTANDEN) fs.cpSync(path.join(ROOT, f), uit(f), { recursive: true });

/* het testmenu krijgt net als de scripts het versienummer mee: anders toont een telefoon het oude menu tot je op ‘Vernieuwen’ tikt */
const STAMP = fs.readFileSync(uit("sw.js"), "utf8").match(/"vestigia-(\d+)"/)[1];
fs.writeFileSync(uit("config.js"), `/* TESTVERSIE: praat met de testdatabase, niet met de echte. */
window.VESTIGIA_CONFIG = { versie: "${STAMP}", supabaseUrl: "${ADRES}", supabaseKey: "${SLEUTEL}", test: true, inloggen: true, organisatie: true,
  /* robotcontrole met de openbare testsleutels van Cloudflare: gaat vanzelf goed, tenzij je in het testmenu iets anders koos. Komt er geen mail, dan keurt ook niemand het bewijs */
  captcha: { klik: "3x00000000000000000000FF", fout: "2x00000000000000000000AB" }[localStorage.getItem("vestigia:robotProef")] || "1x00000000000000000000AA",
  /* rij 188: dezelfde testversie staat op twee adressen, zodat het verhuizen echt te proberen is (zie testversie.yml) */
  verhuizing: { stand: "balk", oud: ["oud.vestigia-test.pages.dev"], terug: "https://oud.vestigia-test.pages.dev/", nieuw: "https://vestigia-test.pages.dev/" } };
`);
vervang("index.html", "<title>Vestigia</title>", '<title>TEST – Vestigia</title>\n<meta name="robots" content="noindex">');
vervang("index.html", 'name="apple-mobile-web-app-title" content="Vestigia"', 'name="apple-mobile-web-app-title" content="Vestigia TEST"');
vervang("index.html", `<script src="config.js?v=${STAMP}"></script>`, `<style>
.testbalk{position:fixed; top:0; left:0; right:0; z-index:2147483647; cursor:pointer; padding-top:env(safe-area-inset-top, 0px);
  background:repeating-linear-gradient(135deg, #f2b705 0 14px, #ffcf33 14px 28px); color:#1d1a10; text-align:center;
  font:700 11px/16px Karla, system-ui, sans-serif; letter-spacing:.06em}
.testbalk span{background:#ffcf33; padding:0 8px}
#testmenu{position:fixed; z-index:2147483646; top:calc(16px + env(safe-area-inset-top)); left:0; right:0; max-width:460px; max-height:80vh; overflow:auto; margin:0 auto; padding:6px 16px 16px;
  background:#fffaf0; color:#1d1a10; border-radius:0 0 16px 16px; box-shadow:0 10px 40px rgba(0,0,0,.45); font:500 15px/1.3 Karla, system-ui, sans-serif}
#testmenu h3{margin:14px 0 6px; font:700 13px/1.2 Karla, system-ui, sans-serif; color:#6b5a1a}
#testmenu button{display:block; width:100%; margin:0 0 6px; padding:11px 12px; text-align:left; border:1px solid #e2d3a0; border-radius:10px; background:#fff; color:inherit; font:inherit}
#testmenu .sluit{margin-top:14px; text-align:center; background:#ffcf33; font-weight:700}
/* de smalle koppen 10 px lager, zodat de balk de titel niet raakt */
.kopklein .mh-in{padding-top:calc(18px + env(safe-area-inset-top))}
html.nieuw .mh-in{padding-top:calc(22px + env(safe-area-inset-top))}
.wr-balk{margin-top:14px} .wr-dicht{margin-top:14px}
.rp-bar{padding-top:calc(24px + env(safe-area-inset-top))}
.slimbar{padding-top:calc(17px + env(safe-area-inset-top))}
.dexplak{top:calc(60px + env(safe-area-inset-top))}
html.nieuw.nw-typt .layout:not(.afgerond){padding-top:calc(26px + env(safe-area-inset-top))}
</style>
<div class="testbalk" role="button" aria-label="Testversie, tik voor het testmenu"><span>TEST – tik voor testmenu</span></div>
<script src="testmenu.js?v=${STAMP}"></script>
<script src="config.js?v=${STAMP}"></script>`);
fs.copyFileSync(path.join(ROOT, "tools/testversie/testmenu.js"), uit("testmenu.js"));
vervang("sw.js", '"config.js", ', '"config.js", "testmenu.js", ');   // in ASSETS, dus met hetzelfde versienummer
/* rij 304: een storing kun je op een echt toestel niet opwekken. Alleen in de testversie doet de service worker op verzoek
   (testmenu, 10 minuten) alsof de website een 503 geeft; wat sw.js daarna doet, is de echte code. */
vervang("sw.js", "const net = fetch(e.request).then(", "const net = testNet(e.request).then(");
fs.appendFileSync(uit("sw.js"), `
async function testNet(req){
  const c = await caches.open("vestigia-test-storing"), tot = await c.match("/__storing-tot");
  if (!tot || Date.now() > Number(await tot.text())) return fetch(req);
  const n = await c.match("/__storing-geteld");
  await c.put("/__storing-geteld", new Response(String(1 + (n ? Number(await n.text()) : 0))));
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font:18px system-ui;padding:24px"><h1>Foutpagina (nagebootst)</h1><p>Zie je dit, dan opende de bewaarde app niet.</p><button style="font:inherit;padding:12px" onclick="caches.delete(\\\'vestigia-test-storing\\\').then(function(){location.reload()})">Storing uit</button>', { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
}
`);
/* vooruitkijken (Tom, 22 dec): wat in januari 2027 vanzelf aangaat, staat hier al aan. De echte datums blijven in de app zelf staan. */
vervang("index.html", '>="2027-01-01")n=true}', '>="2026-12-01")n=true}');
/* Vesti niet eerder aanzetten: hij komt na de Wrapped, net als op 1 januari (Tom, 22 dec: anders is de volgorde verkeerd) */
vervang("js/wrapped.js", "return Date.now() >= VANAF && Date.now() < VANZELF_TOT && !lees(GEZIEN) && speeldeAl();", "return !lees(GEZIEN) && speeldeAl();");
vervang("js/wrapped.js", "const beschikbaar = () => demo || (Date.now() >= VANAF && speeldeAl());", "const beschikbaar = () => demo || speeldeAl();");
/* rij 65: ‘Vandaag herhalen’, het maanddoel en de Vitrine staan in de testversie al aan (echt: de Vitrine 1 januari, de rest 1 februari 2027) */
vervang("js/herhaal.js", "const START = Math.round((Date.UTC(2027, 1, 1) - Date.UTC(2026, 10, 6)) / 86400000);", "const START = 1;");
vervang("js/vitrine.js", "const VANAF = Math.round((Date.UTC(2027, 0, 1) - Date.UTC(2026, 10, 6)) / 86400000);", "const VANAF = 1;");
const m = JSON.parse(fs.readFileSync(uit("app.webmanifest"), "utf8"));
fs.writeFileSync(uit("app.webmanifest"), JSON.stringify({ ...m, name: "Vestigia TEST", short_name: "Vestigia TEST" }, null, 2));
/* Cloudflare Pages leest _headers: niet vindbaar in zoekmachines, en alleen verbinding met de testdatabase */
fs.writeFileSync(uit("_headers"), `/*
  X-Robots-Tag: noindex
  Content-Security-Policy: connect-src 'self' ${ADRES}
/sw.js
  Cache-Control: no-cache
`);

/* slot: nergens in de kopie mag het echte adres staan */
const loop = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? loop(path.join(d, e.name)) : [path.join(d, e.name)]);
const alle = loop(UIT);
for (const f of alle) if (fs.readFileSync(f).includes(ECHT)) stop(`${path.relative(UIT, f)} bevat het adres van de echte database`);
console.log(`Testversie klaar in uit-test/: ${alle.length} bestanden.`);
