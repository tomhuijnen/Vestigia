/* Vestigia – controlescript. Draai dit vóór elke release en na elke wijziging in de soortdata:
     node tools/controle.mjs              controle; stopt met een foutcode als er iets mis is
     node tools/controle.mjs --woorden    toont ook alle woorden die maar bij één soort voorkomen
     node tools/controle.mjs --vastleggen legt id's, platennummers, aantallen casussen en het dagschema vast
                                          (doe dit bij elke release, nadat de controle groen is)
   FOUT = moet opgelost worden. LET OP = nakijken. INFO = ter kennisname. */
import fs from "fs";
import path from "path";
import { laad, ROOT } from "./laad.mjs";

const args = new Set(process.argv.slice(2));
const V = laad();
const fouten = [], letop = [], info = [];
/* update 118: per soort woorden die de soort verraden zonder de soortnaam te noemen */
const VERRADER = { "wilde-kat": /\b(poes|poezen|kater|katers|kitten|kittens|katje|katjes|kat|katten)\b/i };
const FOUT = m => fouten.push(m), LETOP = m => letop.push(m), INFO = m => info.push(m);
const { SPECIES, TARGETS, LABELS, GROUPS, RARITY, ALIASES, BY_ID } = V;
const naam = id => (BY_ID.get(id) || {}).n || id;

/* ---------- 1. velden en labels ---------- */
const seen = { id: new Map(), n: new Map(), s: new Map(), no: new Map() };
for (const t of SPECIES){
  const wie = t.n || t.id || "(soort zonder naam)";
  if (!t.id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id)) FOUT(`${wie}: id ontbreekt of bevat andere tekens dan kleine letters, cijfers en streepjes`);
  for (const k of ["id","n","s"]){ if (seen[k].has(t[k])) FOUT(`${wie}: ${k} "${t[k]}" komt twee keer voor`); seen[k].set(t[k], t); }
  if (!GROUPS[t.g]) FOUT(`${wie}: onbekende diergroep "${t.g}"`);
  if (!LABELS.r[t.r]) FOUT(`${wie}: onbekend regime "${t.r}"`);
  if (!(typeof t.l === "number" && t.l > 0)) FOUT(`${wie}: lengte ontbreekt`);
  for (const k of ["h","a","v","b","w"]){
    if (!Array.isArray(t[k]) || !t[k].length) { FOUT(`${wie}: kenmerk ${k} ontbreekt`); continue; }
    for (const x of t[k]) if (!LABELS[k][x]) FOUT(`${wie}: onbekend label ${k}:${x}`);
    if (new Set(t[k]).size !== t[k].length) FOUT(`${wie}: label dubbel in ${k}`);
  }
  if (t.zz !== null && t.zz !== undefined && !RARITY[t.zz]) FOUT(`${wie}: onbekende zeldzaamheidsklasse "${t.zz}"`);
  if (t.twin){ if (!BY_ID.has(t.twin)) FOUT(`${wie}: tweelingsoort "${t.twin}" bestaat niet`); else if (t.twin === t.id) FOUT(`${wie}: is zijn eigen tweelingsoort`); }
  const doel = !!(t.cs && t.cs.length);
  if (!doel){
    if (t.no !== null && t.no !== undefined) FOUT(`${wie}: heeft een platennummer maar geen casus`);
    if (t.cs && !t.cs.length) FOUT(`${wie}: cs is leeg; laat het veld weg tot er een casus is`);
    continue;
  }
  /* soorten met een casus */
  if (!Number.isInteger(t.no) || t.no < 1) FOUT(`${wie}: platennummer (no) ontbreekt`);
  else { if (seen.no.has(t.no)) FOUT(`${wie}: platennummer ${t.no} is ook van ${seen.no.get(t.no).n}`); seen.no.set(t.no, t); }
  if (!t.x || !BY_ID.has(t.x)) FOUT(`${wie}: verwarringssoort (x) "${t.x}" bestaat niet`);
  else if (t.x === t.id) FOUT(`${wie}: is zijn eigen verwarringssoort`);
  if (!t.t || t.t.trim().length < 20) FOUT(`${wie}: onderscheidstekst (t) ontbreekt of is erg kort`);
  t.cs.forEach((c, k) => {
    const cn = `${wie}, casus ${k + 1}`;
    if (!c || !Array.isArray(c.wn) || c.wn.length !== 5) { FOUT(`${cn}: moet precies vijf waarnemingen hebben`); return; }
    c.wn.forEach((w, i) => { if (typeof w !== "string" || w.trim().length < 10) FOUT(`${cn}: waarneming ${i + 1} is leeg of erg kort`); });
    if (V.caseMonth(c) < 0) FOUT(`${cn}: waarneming 1 noemt geen maand, dus deze casus kan nooit dagcasus worden`);
    if (k > 0 && !(c.bron && String(c.bron).trim())) FOUT(`${cn}: bron ontbreekt (verplicht voor nieuwe casussen)`);
    /* sl = doorslaggevende waarneming { i: 0–4, t: uitleg }, url = link naar de soortpagina van de bron (beide optioneel) */
    if (c.sl !== undefined && (!Number.isInteger(c.sl.i) || c.sl.i < 0 || c.sl.i > 4 || !c.sl.t || String(c.sl.t).length < 20)) FOUT(`${cn}: sl moet { i: 0–4, t: uitleg van minstens 20 tekens } zijn`);
    if (c.url !== undefined && !/^https:\/\/[\w.-]+\.[a-z]{2,}\//.test(c.url)) FOUT(`${cn}: url moet met https:// beginnen`);
    if (c.wn.some(w => new RegExp("\\b" + t.n.toLowerCase().split(" ").pop() + "\\b", "i").test(w))) LETOP(`${cn}: de soortnaam staat in een waarneming`);
    /* waarneming 1–4 mag de eigen diergroep niet noemen ("een vogel", "een vis"): dat geeft de soortgroep cadeau.
       Nesten, rupsen en sporen mogen wel: dat zijn echte veldsporen. Prooien en andere soorten in de tekst tellen niet mee. */
    const GROEPWOORD = { Z:/\b(vleermuis\w*|myotis|knaagdier\w*|roofdier\w*|zoogdier\w*)\b/i, B:/\b(vogel\w*|roofvogel\w*|zangertje)\b/i,
      F:/\b(vis|vissen|visje\w*|bodemvis|trekvis)\b/i, V:/\b(vlinder\w*|insect\w*)\b/i, A:/\b(kikker\w*|salamander\w*|amfibie\w*)\b/i, R:/\b(slang\w*|hagedis\w*|reptiel\w*)\b/i,
      L:/\b(libel\w*|\w*juffer\w*|insect\w*)\b/i, K:/\b(\w*kever\w*|insect\w*)\b/i };   // update 14: libellen en kevers
    c.wn.slice(0, 4).forEach((w, i) => { const m = GROEPWOORD[t.g] && w.match(GROEPWOORD[t.g]); if (m) FOUT(`${cn}: waarneming ${i + 1} noemt de diergroep ("${m[0]}")`); });
    /* onbekende gebiedsnamen en vakjargon: omschrijf liever (update 6). Bekend genoeg: Veluwe, Oostvaardersplassen, Biesbosch,
       Utrechtse Heuvelrug, Waddenzee, Oosterschelde, de grote regio's en steden. */
    const JARGON = /\b(petgat\w*|legakker\w*|graften|strang(en)?|kribvak\w*|boezemwater\w*|sprengen?\w*|kwel\b|blauwgrasland\w*|slenk(en)?|weerribben|wieden|dwingelderveld|fochtelo\w*|engbertsdijksvenen|drentsche aa|gelderse poort|meijendel|meinweg|millingerwaard|moerputten|veluwezoom|kennemerduinen|lauwersmeer|bargerveen|kampina|groote peel|deelerwoud|alde feanen)\b/i;
    /* update 118: woorden die de soort verraden zonder de soortnaam (wilde kat: ‘poes’, Tom 27 nov) en een precieze
       temperatuur vroeg in de casus (vliegend hert: ‘ruim 17 graden’, Tom 27 nov) */
    c.wn.forEach((w, i) => { const m = VERRADER[t.id] && w.match(VERRADER[t.id]); if (m) LETOP(`${cn}: waarneming ${i + 1} verraadt de soort ("${m[0]}")`); });
    c.wn.slice(0, 3).forEach((w, i) => { const m = w.match(/\d+([.,]\d+)?\s*(graden|°)/i); if (m) LETOP(`${cn}: waarneming ${i + 1} noemt een precieze temperatuur ("${m[0]}"); voor kenners een verraderwoord`); });
    c.wn.forEach((w, i) => { const m = w.match(JARGON); if (m) FOUT(`${cn}: waarneming ${i + 1} gebruikt een onbekende gebiedsnaam of vakterm ("${m[0]}"); omschrijf hem`); });
  });
}
for (const [oud, id] of Object.entries(ALIASES)){
  if (!BY_ID.has(id)) FOUT(`ALIASES: "${oud}" wijst naar onbekende id "${id}"`);
  if (V.BY_NAME.has(oud)) FOUT(`ALIASES: "${oud}" is ook de naam van een huidige soort`);
}
/* Platennummers in blokken per diergroep (update 46, 15 november 2026): zoogdieren 101–199, reptielen 201–299, amfibieën
   301–399, vissen 401–499, vogels 501–599, vlinders 601–699, libellen 701–799, kevers 801–899 (de volgorde van GROUPS).
   Een nieuwe soort krijgt het eerstvolgende nummer van zijn eigen blok; zo schuift er nooit meer een nummer op.
   GERESERVEERD: nummers die vooraf zijn vastgelegd voor een bepaalde soort (nummer → id); die soort mag dat nummer ook
   later nog krijgen, buiten de regel ‘achteraan in het blok’. */
const GERESERVEERD = { 128: "grote-bosmuis" };   // in gebruik sinds update 30; blijft staan, zodat de controle klopt
const blokVan = g => (Object.keys(V.GROUPS).indexOf(g) + 1) * 100;
for (const g of Object.keys(V.GROUPS)){
  const b = blokVan(g), lijst = TARGETS.filter(t => t.g === g && Number.isInteger(t.no));
  for (const t of lijst) if (t.no <= b || t.no >= b + 100) FOUT(`${t.n}: platennummer ${t.no} valt buiten het blok van ${V.GROUPS[g]} (${b + 1}–${b + 99})`);
  for (const t of lijst) if (GERESERVEERD[t.no] && GERESERVEERD[t.no] !== t.id) FOUT(`${t.n}: nummer ${t.no} is gereserveerd voor ${GERESERVEERD[t.no]}`);
  const nos = new Set(lijst.map(t => t.no)), hoogste = Math.max(b, ...nos);
  const gaten = []; for (let n = b + 1; n < hoogste; n++) if (!nos.has(n) && !GERESERVEERD[n]) gaten.push(n);
  if (gaten.length) LETOP(`${V.GROUPS[g]}: platennummers lopen niet aaneengesloten (ontbreekt: ${gaten.join(", ")})`);
}

/* ---------- 2. niets mag verschuiven ten opzichte van wat al live staat ---------- */
const VAST = path.join(ROOT, "tools/vastgelegd.json");
const vast = fs.existsSync(VAST) ? JSON.parse(fs.readFileSync(VAST, "utf8")) : null;
if (!vast) LETOP("tools/vastgelegd.json bestaat nog niet; maak hem met --vastleggen");
else {
  /* hoogste vastgelegde nummer per blok: een nieuwe plaat komt achteraan in het blok van zijn eigen diergroep */
  const maxIn = b => Math.max(b, ...Object.values(vast.soorten).map(x => x.no || 0).filter(n => n > b && n < b + 100));
  for (const [id, x] of Object.entries(vast.soorten)){
    const t = BY_ID.get(id);
    if (!t){ FOUT(`Soort "${id}" (${x.n}) is verdwenen; een id mag nooit weg, anders raken spelers hun plaat kwijt`); continue; }
    if (x.no && t.no !== x.no) FOUT(`${t.n}: platennummer veranderd van ${x.no} naar ${t.no}`);
    if ((t.cs || []).length < x.casussen) FOUT(`${t.n}: er zijn casussen verwijderd (was ${x.casussen}); casussen mogen alleen achteraan bijkomen`);
    if (x.n !== t.n && ALIASES[x.n] !== id) LETOP(`${t.n}: heette eerst "${x.n}"; zet die oude naam in ALIASES`);
  }
  for (const t of TARGETS) if (!vast.soorten[t.id] || !vast.soorten[t.id].no){
    const maxNo = maxIn(blokVan(t.g));
    if (t.no <= maxNo && GERESERVEERD[t.no] !== t.id) FOUT(`${t.n}: nieuwe plaat moet achteraan in het blok van ${V.GROUPS[t.g]} komen (nummer hoger dan ${maxNo}), of op een gereserveerd nummer`);
    else INFO(`Nieuwe plaat: nº ${t.no} ${t.n}`);
  }
  const ds = vast.dagschema || [];
  /* Dagen tot en met overmorgen mogen nooit veranderen (gespeeld, of al op een apparaat met de oude versie).
     Verder vooruit mag een bewuste wijziging (zoals update 23); dan een melding, en daarna --vastleggen. */
  const n_ = new Date(), vandaag_ = Math.round((Date.UTC(n_.getFullYear(), n_.getMonth(), n_.getDate()) - V.START) / V.DAY);
  let later = 0, eersteLater = -1;
  for (let i = 0; i < ds.length; i++) if (V.DAGSCHEMA[i] !== ds[i]){
    if (i <= vandaag_ + 2){ FOUT(`Dagschema: dag ${i} is veranderd (${ds[i]} → ${V.DAGSCHEMA[i] || "weg"}); gespeelde en komende dagen mogen nooit veranderen`); break; }
    if (eersteLater < 0) eersteLater = i; later++;
  }
  if (later) LETOP(`Dagschema: ${later} toekomstige dagen veranderd, vanaf dag ${eersteLater} (${new Date(V.START + eersteLater * V.DAY).toISOString().slice(0, 10)}). Bewust? Leg vast met --vastleggen`);
}

/* ---------- 3. dagschema ---------- */
if (V.DAILY_FIXED < V.DAGSCHEMA.length) FOUT(`Dagschema: dag ${V.DAILY_FIXED} (${V.DAGSCHEMA[V.DAILY_FIXED]}) verwijst naar een onbekende soort of casus`);
const nu = new Date(), vandaag = Math.round((Date.UTC(nu.getFullYear(), nu.getMonth(), nu.getDate()) - V.START) / V.DAY);
const vooruit = V.DAGSCHEMA.length - 1 - vandaag;
const tot = new Date(V.START + (V.DAGSCHEMA.length - 1) * V.DAY).toISOString().slice(0, 10);
if (vooruit < 7) FOUT(`Dagschema loopt nog maar ${vooruit} dagen vooruit (tot ${tot}); vul aan met node tools/dagschema.mjs`);
else if (vooruit < 30) LETOP(`Dagschema loopt nog ${vooruit} dagen vooruit (tot ${tot}); vul binnenkort aan`);
else INFO(`Dagschema: ${V.DAGSCHEMA.length} dagen vast, tot en met ${tot} (${vooruit} dagen vooruit)`);
/* Update 23: dezelfde casus mag niet binnen een jaar terugkomen (vanaf dag 17; de soort zelf mag wel, na 3 weken) */
{
  const laatst = new Map(), dubbel = [];
  V.DAGSCHEMA.forEach((e, i) => { if (i >= 17 && laatst.has(e) && i - laatst.get(e) < 365) dubbel.push(`${new Date(V.START + i * V.DAY).toISOString().slice(0, 10)} ${e}`); laatst.set(e, i); });
  if (dubbel.length) LETOP(`Dagschema: ${dubbel.length}× dezelfde casus binnen een jaar, eerst ${dubbel.slice(0, 3).join(", ")}`);
}
/* Veldweek (7 december 2026): elke dag in een veldweek moet bij het thema passen. Dag 31 (scholekster, ma 7 december) viel
   erbuiten omdat het schema daar al vaststond; gespeelde dagen veranderen nooit, dus die blijft als bekende uitzondering. */
{
  const BEKEND = new Set([31]), mis = [];
  for (let i = 0; i < V.DAILY_FIXED; i++){
    const w = V.veldweek(i); if (!w || BEKEND.has(i)) continue;
    const id = V.DAGSCHEMA[i].split("#")[0];
    if (!w.f(V.BY_ID.get(id))) mis.push(`${new Date(V.START + i * V.DAY).toISOString().slice(0, 10)} ${V.DAGSCHEMA[i]} (${w.titel})`);
  }
  if (mis.length) FOUT(`Dagschema: ${mis.length} dag(en) in een veldweek passen niet bij het thema: ${mis.slice(0, 5).join(", ")}`);
  else INFO("Dagschema: alle veldweekdagen passen bij hun thema");
}
let buiten = 0;
V.DAGSCHEMA.slice(0, V.DAILY_FIXED).forEach((e, i) => {
  const [id, k] = e.split("#"), m = V.caseMonth(BY_ID.get(id).cs[(+k || 1) - 1]), dm = new Date(V.START + i * V.DAY).getUTCMonth();
  if (Math.min((m - dm + 12) % 12, (dm - m + 12) % 12) > 1) buiten++;
});
if (buiten) INFO(`Dagschema: ${buiten} dagen hebben een casus buiten het seizoen (bewust: sinds update 14 komt ongeveer 30% uit het hele jaar; daarvoor waren er soms te weinig casussen voor die maand)`);
const perMaand = V.MONTHS.map((mn, m) => [mn, TARGETS.filter(t => t.cs.some(c => { const cm = V.caseMonth(c); return cm >= 0 && Math.min((cm - m + 12) % 12, (m - cm + 12) % 12) <= 1; })).length]);
const krap = perMaand.filter(([, n]) => n < 22);
if (krap.length) LETOP(`Te weinig soorten voor een seizoensdagcasus zonder herhaling binnen drie weken (minstens 22 nodig) in: ${krap.map(([m, n]) => `${m} (${n})`).join(", ")}`);
INFO(`Soorten per maand (± 1 maand) voor de dagcasus: ${perMaand.map(([m, n]) => m.slice(0, 3) + " " + n).join(" · ")}`);

/* ---------- 4. inhoud: tweelingen, zeldzaamheid, bronnen, profielen ---------- */
const zonderZz = TARGETS.filter(t => !t.zz);
if (zonderZz.length) LETOP(`Zeldzaamheidsklasse nog niet bepaald voor ${zonderZz.length} van de ${TARGETS.length} soorten met casus (zie planning/zeldzaamheid.md)`);
if (V.MEDALS.length !== 10) LETOP(`Aantal medaillesoorten is ${V.MEDALS.length} (was 10): klopt medaille_soorten op de server nog (SQL 055)?`);
INFO(`Medaillesoorten (topvondsten): ${V.MEDALS.map(t => t.n).join(", ")}`);
const zonderBron = TARGETS.filter(t => !(t.cs[0].bron && String(t.cs[0].bron).trim())).length;
if (zonderBron) INFO(`Casus 1 zonder vastgelegde bron: ${zonderBron} soorten (geschreven vóór het bronveld bestond)`);
const eenrichting = SPECIES.filter(t => t.twin && BY_ID.get(t.twin) && BY_ID.get(t.twin).twin !== t.id);
if (eenrichting.length) LETOP(`Tweelingsoort in één richting (klopt dat?): ${eenrichting.map(t => `${t.n} → ${naam(t.twin)}`).join("; ")}`);
const lenOk = (p, q) => { const r = p.l / q.l; return r >= 0.85 && r <= 1 / 0.85; };
const hoofd = t => ["h","a","v","b","w"].map(k => t[k][0]).join("|");
const vol = t => ["h","a","v","b","w"].map(k => t[k].slice().sort().join("+")).join("|") + "|" + t.r;
const kand = [], gelijk = [];
for (let i = 0; i < SPECIES.length; i++) for (let j = i + 1; j < SPECIES.length; j++){
  const p = SPECIES[i], q = SPECIES[j];
  if (p.g !== q.g || !lenOk(p, q)) continue;
  if (hoofd(p) === hoofd(q) && p.twin !== q.id && q.twin !== p.id && (p.cs || q.cs)) kand.push(`${p.n} – ${q.n}`);
  if (p.cs && q.cs && vol(p) === vol(q)) gelijk.push(`${p.n} – ${q.n}`);
}
if (kand.length) LETOP(`Mogelijke tweelingsoorten (zelfde hoofdkenmerken en lengte, nog niet als tweeling ingesteld): ${kand.join("; ")}`);
if (gelijk.length) INFO(`Identiek kenmerkenprofiel, ook met nevenwaarden (telt in het kenmerken-raadsel allebei als goed): ${gelijk.join("; ")}`);

/* ---------- 4b. toelichting per casus (data/toelichting.js) ---------- */
{
  const tf = path.join(ROOT, "data/toelichting.js");
  if (fs.existsSync(tf)){
    const TL = new Function(fs.readFileSync(tf, "utf8") + "; return TOELICHTING;")();
    for (const t of TARGETS) t.cs.forEach((c, i) => { if (!TL[`${t.id}:${i}`]) LETOP(`${t.n}, casus ${i + 1}: nog geen toelichting`); });
    for (const k of Object.keys(TL)){ const [id, i] = k.split(":"); if (!BY_ID.has(id) || !(BY_ID.get(id).cs || [])[+i]) FOUT(`toelichting "${k}" hoort bij geen bestaande casus`); }
  }
}

/* ---------- 4c. ‘Wist je dat?’ per casus (data/weetjes.js, update 37) ---------- */
{
  const wf = path.join(ROOT, "data/weetjes.js");
  if (fs.existsSync(wf)){
    const WJ = new Function(fs.readFileSync(wf, "utf8") + "; return WEETJES;")();
    const BRONNEN_OK = /^(Sovon|RAVON|Zodion|Vogelbescherming|BIJ12|De Vlinderstichting|EIS)/;
    const gezien = new Map();
    for (const [k, w] of Object.entries(WJ)){
      const [id, i] = k.split(":");
      if (!BY_ID.has(id) || !(BY_ID.get(id).cs || [])[+i]) FOUT(`weetje "${k}" hoort bij geen bestaande casus`);
      if (!w || !w.t || String(w.t).length < 30) FOUT(`weetje "${k}": t moet een zin van minstens 30 tekens zijn`);
      else if (w.t.split(/\s+/).length > 30) LETOP(`weetje "${k}": langer dan 30 woorden (afspraak: één zin van ±15–25 woorden)`);
      if (!w || !w.bron || !BRONNEN_OK.test(w.bron)) FOUT(`weetje "${k}": bron ontbreekt of is geen goedgekeurde bron`);
      if (w && w.t){ if (gezien.has(w.t)) FOUT(`weetje "${k}" is gelijk aan "${gezien.get(w.t)}" (per casus een ander weetje)`); gezien.set(w.t, k); }
    }
    const zonder = TARGETS.reduce((n, t) => n + t.cs.filter((c, i) => !WJ[`${t.id}:${i}`]).length, 0);
    if (zonder) INFO(`‘Wist je dat?’: ${Object.keys(WJ).length} casussen klaar, ${zonder} tonen nog ‘Typisch’`);
  }
}

/* ---------- 4d. verschillen tussen soorten (data/verwar.js) ---------- */
{
  const { DUBBEL, PAREN } = laad();
  const BRON_OK = /^(Zodion|RAVON|Vogelbescherming|De Vlinderstichting|Sovon|BIJ12|EIS)/;
  const kijk = (wat, p) => {
    if (!p.t || p.t.length < 40) FOUT(`${wat}: tekst ontbreekt of is te kort`);
    else { if (p.t.split(/\s+/).length > 45) LETOP(`${wat}: langer dan 45 woorden`); if (/deze (soort|vogel)/i.test(p.t)) FOUT(`${wat}: noem beide soorten bij naam, geen ‘deze soort’`); }
    if (!BRON_OK.test(p.bron || "")) FOUT(`${wat}: bron ontbreekt of is geen goedgekeurde bron`);
  };
  for (const [id, d] of Object.entries(DUBBEL)){
    if (!BY_ID.has(id)) FOUT(`dubbelganger "${id}" hoort bij geen bestaande soort`);
    if (!d.n) FOUT(`dubbelganger "${id}": naam ontbreekt`);
    kijk(`dubbelganger "${id}"`, d);
  }
  for (const [k, p] of Object.entries(PAREN)){
    const [a, b] = k.split("|"), A = BY_ID.get(a), B = BY_ID.get(b);
    if (!A || !B) { FOUT(`paar "${k}" noemt een onbekende soort`); continue; }
    if (a >= b) FOUT(`paar "${k}" staat niet op alfabet`);
    if (A.g !== B.g) FOUT(`paar "${k}": twee verschillende diergroepen`);
    kijk(`paar "${k}"`, p);
  }
}

/* ---------- 5. verraderwoorden ---------- */
const STOP = new Set(("aan alle als bij dan dat die dit door een eens elke en er een geen het hier hij hun in is je kan langs maar met na naar niet nog of om onder op over tegen tot tussen uit van veel voor waar wat wel zijn ze zich zo zonder ook meer twee drie vier vijf eerste vooral").split(" "));
const words = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z\s-]/g, " ").split(/\s+/).filter(w => w.length >= 5 && !STOP.has(w) && !V.MONTHS.includes(w));
const wordSpecies = new Map(), wordCases = new Map();
for (const t of TARGETS) t.cs.forEach((c, k) => { for (const w of new Set(c.wn.flatMap(words))){
  (wordSpecies.get(w) || wordSpecies.set(w, new Set()).get(w)).add(t.id);
  (wordCases.get(w) || wordCases.set(w, new Set()).get(w)).add(t.id + "#" + k);
}});
const uniek = [...wordSpecies].filter(([, s]) => s.size === 1);
const sterk = uniek.filter(([w]) => wordCases.get(w).size > 1);
for (const [w, s] of sterk) LETOP(`Verraderwoord "${w}" staat in meerdere casussen van ${naam([...s][0])} en nergens anders`);
INFO(`${uniek.length} woorden komen maar bij één soort voor${args.has("--woorden") ? "" : " (lijst: --woorden)"}`);
if (args.has("--woorden")){
  const per = new Map();
  for (const [w, s] of uniek){ const id = [...s][0]; (per.get(id) || per.set(id, []).get(id)).push(w); }
  for (const t of TARGETS) if (per.get(t.id)) console.log(`  ${t.n}: ${per.get(t.id).sort().join(", ")}`);
}

/* ---------- 5b. zoeken op een groep (data/zoekgroepen.js) ---------- */
{
  const f = path.join(ROOT, "data/zoekgroepen.js");
  if (fs.existsSync(f)){
    const ZG = new Function(fs.readFileSync(f, "utf8") + "; return ZOEKGROEPEN;")();
    const woord = new Map();
    for (const z of ZG){
      if (!z.naam || !Array.isArray(z.w) || !z.w.length) { FOUT(`zoekgroep ${z.naam || "(zonder naam)"}: naam of woorden ontbreken`); continue; }
      if (z.g && !GROUPS[z.g]) FOUT(`zoekgroep ${z.naam}: onbekende diergroep "${z.g}"`);
      if (!z.g && !(z.ids || []).length) FOUT(`zoekgroep ${z.naam}: geen soorten`);
      for (const id of z.ids || []) if (!BY_ID.has(id)) FOUT(`zoekgroep ${z.naam}: soort "${id}" bestaat niet`);
      for (const w of z.w){
        if (w !== w.toLowerCase() || /[^a-z ]/.test(w)) FOUT(`zoekgroep ${z.naam}: woord "${w}" moet in kleine letters zonder accenten`);
        if (woord.has(w) && woord.get(w) !== z.naam) LETOP(`zoekwoord "${w}" staat bij ${woord.get(w)} én ${z.naam}`);
        woord.set(w, z.naam);
      }
      const kies = (z.g ? SPECIES.filter(t => t.g === z.g) : (z.ids || []).map(id => BY_ID.get(id)).filter(Boolean)).filter(t => t.r !== "NB" && !t.lk);
      if (!kies.length) LETOP(`zoekgroep ${z.naam}: geen enkele kiesbare (beschermde) soort`);
      /* update 19: soorten die alleen via hun naam bij een groepswoord passen (‘vogel’ → kleine ijsvogelvlinder) staan in de
         app los onder de groep. Ter kennisname, zodat je ziet of er een soort tussen zit die eigenlijk wél in de groep hoort. */
      const nrm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ");
      const leden = new Set(kies.map(t => t.id));
      const los = SPECIES.filter(t => t.r !== "NB" && !t.lk && !leden.has(t.id) && z.w.some(w => nrm(t.n).includes(w) || nrm(t.s).includes(w)));
      if (los.length) INFO(`zoekgroep ${z.naam}: los eronder, alleen via de naam: ${los.map(t => t.n).join(", ")}`);
      /* update 79: een groepswoord in waarneming 1–4 verraadt de soort als er maar één of twee te raden soorten in die groep zitten
         (‘een grote duif’ = de houtduif, want hij is de enige duif in het spel). Groepen met een hele diergroep vallen onder GROEPWOORD. */
      const raad = kies.filter(t => t.cs && t.cs.length);
      if (!z.g && raad.length && raad.length <= 2) for (const t of raad) t.cs.forEach((c, k) => c.wn.slice(0, 4).forEach((w, i) => {
        const hit = z.w.find(x => new RegExp("\\b" + x + "\\b", "i").test(nrm(w)));
        if (hit) (raad.length === 1 ? FOUT : LETOP)(`${t.n}, casus ${k + 1}: waarneming ${i + 1} noemt ‘${hit}’, en ${raad.length === 1 ? "dat is de enige soort" : "er zijn maar twee soorten"} in de groep ${z.naam}`);
      }));
    }
  }
}

/* ---------- 5c. fotolinks naar waarneming.nl (data/bronnen.js) ---------- */
{
  const f = path.join(ROOT, "data/bronnen.js");
  if (fs.existsSync(f)){
    const WN = new Function(fs.readFileSync(f, "utf8") + "; return WAARNEMING;")();
    for (const id of Object.keys(WN)) if (!BY_ID.has(id)) FOUT(`waarneming.nl-nummer voor onbekende soort "${id}"`);
    const mist = TARGETS.filter(t => !WN[t.id]).map(t => t.n);
    if (mist.length) LETOP(`Geen waarneming.nl-nummer (foto-link valt terug op Wikimedia Commons): ${mist.join(", ")}`);
  }
}

/* ---------- 6. app en database ---------- */
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const stamp = (sw.match(/const VERSION = "vestigia-([^"]+)"/) || [])[1];
const refs = [...html.matchAll(/(?:src|href)="([\w/.-]+)\?v=([\w-]+)"/g)];
const assets = JSON.parse((sw.match(/const ASSETS = (\[[^\]]*\])/) || [, "[]"])[1].replace(/\s+/g, " "));
if (refs.some(r => r[2] !== stamp)) FOUT(`Versienummer achter de bestanden in index.html is niet gelijk aan VERSION in sw.js; draai node tools/versie.mjs`);
const refSet = new Set(refs.map(r => r[1]));
if (assets.length !== refSet.size || assets.some(a => !refSet.has(a))) FOUT(`ASSETS in sw.js (${assets.join(", ")}) komt niet overeen met de bestanden in index.html (${[...refSet].join(", ")})`);
for (const f of refSet) if (!fs.existsSync(path.join(ROOT, f))) FOUT(`index.html verwijst naar ${f}, maar dat bestand bestaat niet`);
if (TARGETS.length > 500) FOUT(`Er zijn ${TARGETS.length} soorten met casus, maar save_progress kapt het aantal platen af op 500 (supabase-002). Verhoog die grens eerst in Supabase`);
const trofeeen = Object.keys(V.TITLES).length + 1 + V.MEDALS.length;
if (trofeeen > 100) FOUT(`Er zijn ${trofeeen} titels en medailles, maar save_progress kapt het aantal trofeeën af op 100 (supabase-002). Verhoog die grens eerst in Supabase`);

/* ---------- nooit de dagcasus verklappen (16 november 2026) ----------
   Een melding mag nooit zeggen op welke dag een soort dagcasus is (‘Hij is op zondag 6 december voor het eerst dagcasus’,
   ‘Vandaag is hij dagcasus’). vrijVanaf() en datums uit het dagschema horen alleen in js/kern.js. */
for (const f of fs.readdirSync(path.join(ROOT, "js")).filter(f => f.endsWith(".js") && f !== "kern.js")){
  const code = fs.readFileSync(path.join(ROOT, "js", f), "utf8");
  if (/\bvrijVanaf\s*\(/.test(code)) FOUT(`js/${f} gebruikt vrijVanaf(): daarmee kan een melding verklappen op welke dag een soort dagcasus is. Gebruik oefenbaar()`);
  if (/\bdagNaam\s*\(/.test(code)) FOUT(`js/${f} gebruikt dagNaam(): noem nooit de dag waarop een soort dagcasus is`);
  if (/(vandaag|morgen)[^`"\n]{0,40}voor het eerst dagcasus/i.test(code)) FOUT(`js/${f}: een tekst zegt wanneer een soort voor het eerst dagcasus is; dat verklapt de dagcasus`);
}

/* ---------- uitkomst ---------- */
const blok = (kop, lijst) => { if (lijst.length){ console.log(`\n${kop} (${lijst.length})`); for (const m of lijst) console.log("  · " + m); } };
console.log(`Vestigia-controle: ${SPECIES.length} soorten, ${TARGETS.length} met casus, ${TARGETS.reduce((n, t) => n + t.cs.length, 0)} casussen`);
blok("FOUT", fouten); blok("LET OP", letop); blok("INFO", info);

if (args.has("--vastleggen")){
  if (fouten.length){ console.log("\nNiet vastgelegd: los eerst de fouten op."); process.exit(1); }
  const out = { uitleg: "Wat live staat. Het controlescript bewaakt dat id's, platennummers, casussen en het dagschema nooit verschuiven. Bijwerken met: node tools/controle.mjs --vastleggen",
    vastgelegd: new Date().toISOString().slice(0, 10),
    soorten: Object.fromEntries(SPECIES.map(t => [t.id, { n: t.n, no: t.no || null, casussen: (t.cs || []).length }])),
    dagschema: V.DAGSCHEMA };
  /* wat al vastlag, blijft staan, ook als het nu ontbreekt (dan heeft de controle het al als fout gemeld) */
  if (vast) for (const [id, x] of Object.entries(vast.soorten)) if (!out.soorten[id]) out.soorten[id] = x;
  fs.writeFileSync(VAST, JSON.stringify(out, null, 1) + "\n");
  console.log(`\nVastgelegd in tools/vastgelegd.json (${Object.keys(out.soorten).length} soorten, ${out.dagschema.length} dagen).`);
}
console.log(fouten.length ? `\n${fouten.length} fout(en): niet live zetten.` : "\nGeen fouten.");
process.exit(fouten.length ? 1 : 0);
