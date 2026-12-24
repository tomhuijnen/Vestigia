/* Vestigia – is de app bereikbaar? (rij 194). Draait elk half uur in .github/workflows/uptime.yml.
   Kijkt alleen, verandert niets: opent de app, een script en de ranglijst van vandaag in de database, zoals een speler doet.
   Pas als iets drie keer achter elkaar faalt, met een minuut ertussen, faalt de taak. GitHub stuurt dan een mail.
   Er komen geen spelersnamen in het logboek (de repo is openbaar). Zelf proberen:  node tools/uptime.mjs */
import fs from "fs";
import path from "path";
import { ROOT } from "./laad.mjs";

const cfg = fs.readFileSync(path.join(ROOT, "config.js"), "utf8");
/* rij 188: tijdens de verhuizing ook het nieuwe adres */
const APPS = [process.env.UPTIME_APP || "https://tomhuijnen.github.io/Vestigia/"];
if (!process.env.UPTIME_APP && !/verhuizing:\s*\{\s*stand:\s*"uit"/.test(cfg)) APPS.push(/nieuw:\s*"([^"]+)"/.exec(cfg)[1]);
const pak = naam => (new RegExp(naam + ':\\s*"([^"]+)"').exec(cfg) || [])[1];
const DB = pak("supabaseUrl"), SLEUTEL = pak("supabaseKey");
const PAUZE = Number(process.env.UPTIME_PAUZE || 60000), KEREN = 3;

const haal = (url, opties = {}) => fetch(url, { ...opties, signal: AbortSignal.timeout(20000), cache: "no-store" });
async function pagina(APP){
  const r = await haal(APP); if (!r.ok) throw new Error(`de app geeft ${r.status}`);
  const html = await r.text(), v = (/js\/app\.js\?v=(\d+)/.exec(html) || [])[1];
  if (!v) throw new Error("de pagina is niet die van Vestigia");
  const s = await haal(new URL("js/app.js?v=" + v, APP)); if (!s.ok) throw new Error(`js/app.js geeft ${s.status}`);
  return "versie " + v;
}
async function database(){
  const dag = Math.floor((Date.now() - Date.UTC(2026, 10, 6)) / 864e5);
  const r = await haal(DB + "/rest/v1/rpc/leaderboard_day", { method: "POST", headers: { apikey: SLEUTEL, "Content-Type": "application/json" }, body: JSON.stringify({ p_day: dag }) });
  if (!r.ok) throw new Error(`de database geeft ${r.status}`);
  if (!Array.isArray(await r.json())) throw new Error("de database geeft een onverwacht antwoord");
  return "ranglijst antwoordt";
}

let mis = 0;
for (const [naam, f] of [...APPS.map((u, i) => [i ? "Nieuw adres" : "App", () => pagina(u)]), ["Database", database]]){
  for (let i = 1; i <= KEREN; i++){
    const t = Date.now();
    try { console.log(`✓ ${naam}: ${await f()} (${Date.now() - t} ms)`); break; }
    catch(e){
      const tekst = e.name === "TimeoutError" ? "geen antwoord binnen 20 seconden" : e.message;
      console.log(`✗ ${naam}, poging ${i} van ${KEREN}: ${tekst}`);
      if (i === KEREN){ mis++; console.log(`::error title=Vestigia: ${naam} onbereikbaar::${tekst}`); }
      else await new Promise(r => setTimeout(r, PAUZE));
    }
  }
}
process.exit(mis ? 1 : 0);
