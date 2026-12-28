/* Vestigia – vergeten casusversie? (GitHub draait dit bij elke PR, workflow Tests)
   Vergelijkt de casussen met die op main. Is een casus voor de speler veranderd, dan hoort CASUS_VERSIE omhoog, anders weten we
   later niet welke tekst iemand zag. Telt mee: de waarnemingen, de doorslaggevende waarneming (sl), de toelichting, het weetje,
   en de lengte van de soort (die ziet de speler in de vergelijking, dus dan alle casussen van die soort).
   Telt niet mee: hoofdletters, leestekens en spaties, de bronvermelding en de vergelijkingstekst (x en t).

   Gebruik:  node tools/casusversie.mjs            vergelijkt met origin/main
             node tools/casusversie.mjs <commit>   vergelijkt met een andere commit
   Een echte tikfout zonder andere betekenis? Zet in een commit van de PR een regel ‘Tikfout: das#3, vos#1’. */
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import vm from "vm";
import { ROOT } from "./laad.mjs";

const BASIS = process.argv[2] || "origin/main";
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] });
function lees(haal){
  const ctx = vm.createContext({});
  for (const f of ["data/soorten.js", "data/toelichting.js", "data/weetjes.js"]) vm.runInContext(haal(f), ctx, { filename: f });
  return vm.runInContext("({ SPECIES, TOELICHTING, WEETJES, V: typeof CASUS_VERSIE === 'undefined' ? {} : CASUS_VERSIE })", ctx);
}
const kaal = s => String(s == null ? "" : s).normalize("NFD").replace(/[^\p{L}\p{N}<>+-]+/gu, " ").trim().toLowerCase();
const plat = (d, t, k) => {
  const c = t.cs[k], sl = c.sl || {}, w = d.WEETJES[`${t.id}:${k}`];
  return { waarnemingen: (c.wn || []).map(kaal).join("|"), "doorslaggevende waarneming": `${sl.i}|${kaal(sl.t)}`,
    toelichting: kaal(d.TOELICHTING[`${t.id}:${k}`]), weetje: kaal(w && (w.t || w)), lengte: String(t.l) };
};

let oud, tikfout = new Set();
try {
  const punt = git("merge-base", BASIS, "HEAD").trim();
  oud = lees(f => git("show", `${punt}:${f}`));
  for (const m of git("log", "--format=%B", `${punt}..HEAD`).matchAll(/^Tikfout:\s*(.+)$/gim)) m[1].split(/[,\s]+/).filter(Boolean).forEach(x => tikfout.add(x));
} catch(e){ console.error(`Kan ${BASIS} niet lezen: ${String(e.stderr || e.message).trim().split("\n")[0]}`); process.exit(2); }
const nu = lees(f => fs.readFileSync(path.join(ROOT, f), "utf8"));

const was = new Map(oud.SPECIES.map(t => [t.id, t])), fout = [], goed = [], tik = [];
for (const t of nu.SPECIES){
  const o = was.get(t.id); if (!o) continue;
  for (let k = 0; k < Math.min((t.cs || []).length, (o.cs || []).length); k++){
    const a = plat(oud, o, k), b = plat(nu, t, k), wat = Object.keys(b).filter(x => a[x] !== b[x]);
    const sleutel = `${t.id}#${k + 1}`, vo = oud.V[sleutel] || 1, vn = nu.V[sleutel] || 1;
    if (vn < vo) fout.push(`${sleutel}: de versie gaat omlaag (${vo} → ${vn}); dat mag nooit`);
    if (!wat.length || vn < vo) continue;
    if (vn > vo) goed.push(sleutel);
    else if (tikfout.has(sleutel)) tik.push(sleutel);
    else fout.push(`${sleutel}: ${wat.join(" en ")} veranderd, maar de versie is nog ${vo}. Zet in CASUS_VERSIE "${sleutel}": ${vo + 1}`);
  }
}
for (const r of fout) console.log(process.env.GITHUB_ACTIONS ? `::error file=data/soorten.js::${r}` : "FOUT  " + r);
console.log(`Casusversies: ${goed.length} casus(sen) veranderd met een nieuwe versie, ${tik.length} als tikfout gemeld, ${fout.length} fout(en).`);
if (goed.length || fout.length) console.log("Denk ook aan de rij in casus_versies (Vestigia-database) en het wijzigingslog.");
process.exit(fout.length ? 1 : 0);
