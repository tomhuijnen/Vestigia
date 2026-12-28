/* Vestigia – alles over één casus bij elkaar, om hem te herzien zonder een plek te vergeten.
   Gebruik:  node tools/casus.mjs steenuil 2            alles van casus 2, plus elke andere plek waar de soort genoemd wordt
             node tools/casus.mjs steenuil              alle vier
             node tools/casus.mjs steenuil 2 --zoek=knik,grond    markeert ook waar deze woorden (nog) staan bij deze soort
             node tools/casus.mjs --zonder-bron         casussen zonder bronvermelding
   De checkvragen staan in de privérepo: staat Vestigia-database naast deze map (of in VESTIGIA_DB), dan komen ze erbij.
   Zet die uitvoer nooit in een PR, commit of logboek van deze openbare repo. */
import fs from "fs";
import path from "path";
import vm from "vm";
import { ROOT } from "./laad.mjs";

const args = process.argv.slice(2), los = args.filter(a => !a.startsWith("--"));
const zoek = ((args.find(a => a.startsWith("--zoek=")) || "").slice(7)).split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
const ctx = vm.createContext({});
for (const f of ["soorten", "toelichting", "weetjes", "bibliotheek", "bronnen"]) vm.runInContext(fs.readFileSync(path.join(ROOT, "data", f + ".js"), "utf8"), ctx, { filename: f });
const D = vm.runInContext("({ SPECIES, TOELICHTING, WEETJES, BIEB_TEKST, CASUS_VERSIE, CLUE_TYPES })", ctx);
const met = D.SPECIES.filter(t => (t.cs || []).length);

if (args.includes("--zonder-bron")){
  const l = met.flatMap(t => t.cs.map((c, k) => c.bron ? null : `${t.id}#${k + 1}`).filter(Boolean));
  console.log(`${l.length} casussen zonder bron:\n${l.join(" ")}`); process.exit(0);
}
const vraag = (los[0] || "").toLowerCase(), t = met.find(x => x.id === vraag || x.n.toLowerCase() === vraag);
if (!t){ console.error(`Soort ‘${los[0] || ""}’ niet gevonden. ${met.filter(x => vraag && (x.id + x.n.toLowerCase()).includes(vraag)).map(x => x.id).slice(0, 8).join(", ")}`); process.exit(1); }
const nrs = los[1] ? [+los[1]] : t.cs.map((_, k) => k + 1);
if (nrs.some(n => !t.cs[n - 1])){ console.error(`${t.n} heeft casus 1 t/m ${t.cs.length}`); process.exit(1); }

const naam = id => (D.SPECIES.find(x => x.id === id) || { n: id }).n;
const regels = [];
const zeg = (plek, tekst) => { if (tekst == null || tekst === "") return; const s = typeof tekst === "string" ? tekst : JSON.stringify(tekst);
  const raak = zoek.filter(z => s.toLowerCase().includes(z)); if (raak.length) regels.push(`${plek}  [${raak.join(", ")}]`);
  console.log(`  ${raak.length ? "► " : ""}${plek}: ${s}`); };

for (const n of nrs){
  const c = t.cs[n - 1], s = `${t.id}#${n}`;
  console.log(`\n${t.n}, casus ${n} (versie ${D.CASUS_VERSIE[s] || 1}; hierna ${(D.CASUS_VERSIE[s] || 1) + 1})  –  data/soorten.js`);
  c.wn.forEach((w, i) => zeg(`waarneming ${i + 1} (${D.CLUE_TYPES[i]})`, w));
  zeg(`doorslaggevend (waarneming ${c.sl ? c.sl.i + 1 : "?"})`, c.sl && c.sl.t);
  zeg("bron", c.bron || "(geen bronvermelding)");
  zeg("toelichting, data/toelichting.js", D.TOELICHTING[`${t.id}:${n - 1}`]);
  const w = D.WEETJES[`${t.id}:${n - 1}`]; zeg("weetje, data/weetjes.js", w && (w.t || w));
}
console.log(`\nZelfde soort, andere plekken`);
t.cs.forEach((c, k) => { if (nrs.includes(k + 1)) return; zeg(`casus ${k + 1}`, c.wn.join(" / ")); zeg(`casus ${k + 1}, doorslaggevend`, c.sl && c.sl.t); zeg(`casus ${k + 1}, toelichting`, D.TOELICHTING[`${t.id}:${k}`]); });
zeg(`‘Verwar niet met’ (${naam(t.x)})`, t.t);
zeg("lengte in cm", String(t.l));
const b = D.BIEB_TEKST[t.id]; if (b) for (const [k, v] of Object.entries(b)) if (k !== "fam") zeg(`bibliotheek, ${k}`, v);

console.log(`\nAndere soorten die ${t.n} noemen`);
const klein = t.n.toLowerCase(); let n = 0;
for (const o of D.SPECIES) if (o.id !== t.id){
  if (o.x === t.id){ n++; zeg(`${o.n}, ‘Verwar niet met’`, o.t); }
  else if (String(o.t || "").toLowerCase().includes(klein)){ n++; zeg(`${o.n}, vergelijkingstekst`, o.t); }
  (o.cs || []).forEach((c, k) => { const x = D.TOELICHTING[`${o.id}:${k}`] || ""; if (x.toLowerCase().includes(klein)){ n++; zeg(`${o.n} ${k + 1}, toelichting`, x); } });
}
if (!n) console.log("  geen");

const DB = process.env.VESTIGIA_DB || ["Vestigia-database", "vestigia-database"].map(x => path.join(ROOT, "..", x)).find(p => fs.existsSync(p));
console.log("\nCheckvragen (privé, niet in de openbare repo zetten)");
if (!DB) console.log("  Vestigia-database staat niet naast deze map: NIET gecontroleerd. Zet hem ernaast of geef VESTIGIA_DB mee.");
else {
  const map = path.join(DB, "leerwinst"), alle = new Map();
  for (const f of fs.readdirSync(map).filter(f => /^itembank-v\d+\.json$/.test(f)).sort((a, c) => parseInt(a.match(/\d+/)) - parseInt(c.match(/\d+/))))
    for (const i of JSON.parse(fs.readFileSync(path.join(map, f), "utf8"))) if (i.soort_id === t.id) alle.set(i.item_id, i);
  for (const i of alle.values()) zeg(`${i.item_id} (goed: ${i.opties[i.juiste_optie].n})`, i.tekst);
  console.log("  Welke versies nog actief zijn, staat in de tabel lw_items; hier staan ze allemaal.");
}
if (zoek.length) console.log(`\nWoorden ${zoek.map(z => `‘${z}’`).join(", ")} staan op ${regels.length} plek(ken):\n${regels.map(r => "  ► " + r).join("\n") || "  nergens"}`);
