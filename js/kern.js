/* Vestigia – kern: hulpfuncties, soorten, dagschema, opslag, vergelijken.
   Dit bestand gebruikt geen pagina-elementen bij het laden, zodat tools/controle.mjs en tools/dagschema.mjs het ook kunnen draaien. */
"use strict";
const TARGETS = SPECIES.filter(s => s.cs && s.cs.length);       // alleen soorten met een casus kunnen het antwoord zijn
/* kiesbaar bij het determineren: alleen beschermde soorten. Niet-beschermde look-alikes (r = NB) blijven in de data,
   omdat ze in ‘Verwar niet met’ genoemd worden en in oude logboeken kunnen staan. */
const KIESBAAR = SPECIES.filter(s => s.r !== "NB" && !s.lk);      // lk: alleen lijker bij ‘Verwar niet met’ (update 47)
const BY_ID = new Map(SPECIES.map(s => [s.id, s]));
const BY_NAME = new Map(SPECIES.map(s => [s.n, s]));
const MAX = 5;
/* fix 24 november: een gewone melding van de server (status 400–499) tonen we zelf; alleen zonder verbinding (geen status)
   vragen we je internet te controleren. Gaat er bij Vestigia zelf iets mis (500 of hoger), dan zeggen we dat eerlijk. */
const STORING = "Er ging iets mis bij Vestigia. Probeer het zo opnieuw.";
function foutTekst(e, wat, ookMelding = true){
  if (ookMelding && e && e.status && e.status < 500 && e.message) return e.message;
  return (wat ? wat + " " : "") + (e && e.status >= 500 ? STORING : "Controleer je internetverbinding.");
}
const COLS = ["h","a","v","b","w","l","r"];
const COL_LABEL = { h:"Leefgebied", a:"Activiteit", v:"Voedsel", b:"Verblijfplaats", w:"Winter", l:"Lengte", r:"Bescherming" };
const START = Date.UTC(2026,10,6);
const DAY = 864e5;
/* Expert (update 45, staart herzien in update 83): 7 · 6 · 4 · 3 · 1 punten bij 1–5 waarnemingen. Vangnet: na een foute
   gok gaan alle waarnemingen open en heb je nog één gok, goed = 1 punt (twee echte gokken, de tweelinggok telt niet).
   Oude dagcasussen houden hun schaal, net als op de server (_vestigia_expert_punten, SQL 042): vóór dag 13 6 · 5 · 4 · 3 · 2,
   dag 13 t/m 16 (19–22 november) 7 · 6 · 5 · 4 · 3. Oefenen en duel: altijd de nieuwste schaal. Verander je de schaal, zet
   dan de vorige in EXPERT_SCHALEN, een nieuwe EXPERT_VANAF hier én in de SQL, en pas de teksten aan. */
const EXPERT_PUNTEN = [7, 6, 4, 3, 1];
const EXPERT_VANAF = 17;          // ma 23 november 2026 (update 83)
const EXPERT_SCHALEN = [[13, [6, 5, 4, 3, 2]], [EXPERT_VANAF, [7, 6, 5, 4, 3]]];   // [tot dag, schaal]
const EXPERT_POGINGEN = 2;
function expertSchaal(dag){
  if (dag !== undefined && dag !== null) for (const [tot, schaal] of EXPERT_SCHALEN) if (dag < tot) return schaal;
  return EXPERT_PUNTEN;
}
function expertPunten(clues, tries, dag){
  const c = Math.min(MAX, Math.max(1, clues || 1));
  if (tries >= 2) return 1;
  return expertSchaal(dag)[c - 1];
}

/* ---------- hulpfuncties ---------- */
const $ = id => document.getElementById(id);
const norm = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
/* ook de enkele aanhaling (bugjacht 24 november): spelersnamen mogen een ' bevatten, en een tekst tussen '…' in HTML breekt daar anders af */
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* letters in het langste woord; de css maakt een lange soortnaam zo klein dat dat woord op één regel past */
const langsteWoord = n => Math.max(...n.split(/[\s-]/).map(w => w.length));
/* geschatte breedte van het langste woord van een spelersnaam, in em van de kop (rij 310): een W is bijna twee keer zo breed als een a */
const naamBreedte = n => Math.max(1, ...String(n || "").split(/[\s-]/).map(w => [...w].reduce((b, c) => b + (/[MWmw@%]/.test(c) ? 1.1 : /[A-Z0-9]/.test(c) ? .75 : .6), 0)));
/* Lange soortnamen netjes afbreken. Safari kent hyphenate-limit-chars niet en brak daarom midden in een woord af, zonder streepje
   (‘Huisspitsmui/s’). Op elke | komt een zacht afbreekstreepje: alleen te zien als de naam niet past. Een nieuwe soort met een
   woord van 11 letters of meer hoort hier ook in; de test namen-breken-netjes kijkt dat na. */
const NAAM_BREUK = new Map(("Steen|marter Water|vleer|muis Laat|vlieger Water|spits|muis bos|spits|muis Dwerg|spits|muis Huis|spits|muis dwerg|vleer|muis Meer|vleer|muis Franje|staart " +
  "Twee|kleurige groot|oor|vleer|muis Zand|hagedis Levend|barende Muur|hagedis Kam|salamander Rug|streep|pad Knoflook|pad Geel|buik|vuur|pad Vroed|meester|pad " +
  "Vuur|salamander water|salamander Alpen|water|salamander Vin|poot|salamander modder|kruiper Beek|donder|pad Rivier|donder|pad Gestip|pelde Noordzee|houting " +
  "Oever|zwaluw Boeren|zwaluw baard|vleer|muis Ameri|kaanse Rood|wang|schild|pad Bitter|voorn Bastaard|kikker Rood|borst|tapuit Schol|ekster Goud|plevier " +
  "Wit|snuit|dolfijn vliegen|vanger Boom|kruiper Taiga|boom|kruiper Ruig|poot|uil Goud|jakhals Pimpernel|blauwtje Teunis|bloem|pijl|staart weer|schijn|vlinder " +
  "ijs|vogel|vlinder Bos|parelmoer|vlinder Veld|parelmoer|vlinder Geel|spriet|dikkopje Spiegel|dikkopje vuur|vlinder Slee|doorn|page Gentiaan|blauwtje Komma|vlinder " +
  "wit|snuit|libel glazen|maker Gaffel|libel Rivier|rom|bout Beek|rom|bout Plas|rom|bout Bosbeek|juffer Weide|beek|juffer Vermil|joen|kever geel|gerande " +
  "water|roof|kever Rood|kop|vuur|kever").split(" ").map(w => [w.replace(/\|/g, "").toLowerCase(), w]));
const naamBreuk = n => esc(n).replace(/[a-zà-ÿ]{10,}/gi, w => {
  const b = NAAM_BREUK.get(w.toLowerCase()); if (!b) return w;
  let i = 0; return [...b].map(c => c === "|" ? "&shy;" : w[i++]).join("");       // hoofdletters blijven zoals in de naam
});
/* Een vliegend doel volgt de pagina (update 19). Eikels, XP en adventvakjes vliegen naar het saldo of de levelring
   rechtsboven; scrol je tijdens de vlucht (of schuift de pagina zelf naar de uitslag), dan verschuift dat doel. Deze lus
   meet het doel elke frame opnieuw en zet het spook (de kopie van de knop) erop. zoek() geeft een DOMRect of null,
   punt(r) het landingspunt. Geeft { xy(): [x, y], stop() }; stop() aanroepen zodra het spook weg is. */
function volgDoel(spook, zoek, punt){
  let xy = null, aan = true;
  const meet = () => { if (typeof document === "undefined") return; const r = zoek(); if (!r) return; spook.style.left = r.left + "px"; spook.style.top = r.top + "px"; xy = punt(r); };
  meet();
  const lus = () => { if (!aan || !spook.isConnected) return; meet(); requestAnimationFrame(lus); };
  requestAnimationFrame(lus);
  return { xy: () => xy, stop: () => { aan = false; } };
}
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed>>>15, 1|seed); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14) >>> 0) / 4294967296; }; }
function shuffled(arr, seed){ const r = rng(seed), a = arr.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; }
const MONTHS = ["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"];
const TEL = ["nul","een","twee","drie","vier","vijf","zes","zeven","acht","negen","tien","elf","twaalf"];
const telwoord = n => TEL[n] || String(n);
const isoDay = ms => new Date(ms).toISOString().slice(0,10);

/* ---------- soorten en casussen ---------- */
/* Zoekt de vaste id bij een sleutel uit opslag: een id, een (oude) Nederlandse naam of een naam uit ALIASES. */
function idOf(key){
  if (BY_ID.has(key)) return key;
  const s = BY_NAME.get(key); if (s) return s.id;
  const a = ALIASES[key]; return a && BY_ID.has(a) ? a : null;
}
const caseOf = (id, k) => { const t = BY_ID.get(id); return t.cs[k] || t.cs[0]; };
/* update 187: versie van casus k (0-gebaseerd) van een soort; zie CASUS_VERSIE in data/soorten.js */
const casusVersie = (id, k) => (typeof CASUS_VERSIE !== "undefined" && CASUS_VERSIE[id + "#" + ((k || 0) + 1)]) || 1;
function caseMonth(c){ const m = c.wn[0].toLowerCase().match(new RegExp(MONTHS.join("|"))); return m ? MONTHS.indexOf(m[0]) : -1; }
/* Update 138 (Tom, 30 november): medailles hangen niet meer aan de zeldzaamheidsklasse. De klasse (zz) zegt nu hoe zeldzaam een
   soort in Nederland is (vogels: broedparen; andere soorten: atlasblokken of getelde dieren) en blijft voorlopig achter de
   schermen. De medaille is een aparte, kleine lijst ‘topvondsten’, zodat medailles schaars blijven. Dezelfde lijst staat op
   de server in de tabel medaille_soorten (SQL 055). Een soort erbij = hier én daar toevoegen, plus een medaille-avatar. */
const MEDAILLE_SOORTEN = ["tweekleurige-vleermuis", "grijze-grootoorvleermuis", "noordse-woelmuis", "knoflookpad", "gestippelde-alver",
                          "europese-steur", "zwarte-wouw", "hop", "kleine-vliegenvanger", "ruigpootuil"];
const isMedal = t => MEDAILLE_SOORTEN.includes(t.id);
const MEDALS = TARGETS.filter(isMedal);

/* ---------- dagschema ----------
   De dagcasussen staan vast in data/dagschema.js (soort#casus per dag, vanaf 6 november 2026). Zo verschuift er niets als er
   soorten of casussen bijkomen. Na het einde van het schema rekent de app verder met dezelfde regel als tools/dagschema.mjs:
   een casus waarvan de maand binnen één maand van vandaag ligt, van een soort die de afgelopen drie weken niet aan de beurt was. */
const DAILY = [];
for (const e of (typeof DAGSCHEMA !== "undefined" ? DAGSCHEMA : [])){
  const [id, k] = String(e).split("#"), t = BY_ID.get(id), ki = (+k || 1) - 1;
  if (!t || !t.cs || !t.cs[ki]) break;            // kan niet als het controlescript groen is; dan vanaf hier verder rekenen
  DAILY.push({ id, k: ki });
}
const DAILY_FIXED = DAILY.length;
/* Voorbeeld van een veldweek: ?veldweek=demo, met &dag=1…7 (de hoeveelste dag van de week vandaag is; standaard 3),
   &dag=-1 of -2 (de aankondiging: morgen of over twee dagen) en &thema=nacht, stad, jagers, water, heide, trek, bos,
   kust, klein, open, winter of planten (standaard nacht). Alleen wat je ziet verandert: de dagcasus blijft gewoon
   de dagcasus van vandaag, en eikels, punten en de echte stempelkaart veranderen niet. */
const VW_DEMO = (() => {
  try {
    const q = new URLSearchParams(location.search); if (q.get("veldweek") !== "demo") return null;
    const dag = Math.max(-2, Math.min(7, parseInt(q.get("dag"), 10) || 3)), thema = VELDTHEMAS[q.get("thema")] ? q.get("thema") : "nacht";
    return { dag: dag === 0 ? 1 : dag, thema };
  } catch(e){ return null; }
})();
/* Veldweek: de eerste volledige week (ma–zo) van elke maand, vanaf VELDWEEK_VANAF. Geeft null buiten een veldweek. */
function veldweek(d){
  if (typeof VELDTHEMAS === "undefined" || d < 0) return null;
  if (VW_DEMO){
    const start = VW_DEMO.dag > 0 ? todayIndex() - VW_DEMO.dag + 1 : todayIndex() - VW_DEMO.dag;
    return d >= start && d <= start + 6 ? Object.assign({ start, dag: d - start, id: VW_DEMO.thema, demo: true }, VELDTHEMAS[VW_DEMO.thema]) : null;
  }
  const dt = new Date(START + d * DAY), y = dt.getUTCFullYear(), m = dt.getUTCMonth();
  const eerste = Date.UTC(y, m, 1), maandag = eerste + ((8 - new Date(eerste).getUTCDay()) % 7) * DAY;
  const start = Math.round((maandag - START) / DAY);
  if (start < VELDWEEK_VANAF || d < start || d > start + 6) return null;
  const id = VELDWEEK_PLAN[m];
  return Object.assign({ start, dag: d - start, id }, VELDTHEMAS[id]);
}
/* begint er over 1 of 2 dagen een veldweek? Dan de startdag, anders null */
function veldweekOpkomst(d){ for (const n of [1, 2]){ const v = veldweek(d + n); if (v && v.start === d + n) return v.start; } return null; }
/* Dagschema-regels vanaf dag 14 (vrijdag 20 november 2026); de dagen daarvoor staan vast in data/dagschema.js. */
const SEIZOEN_LOS_VANAF = 14, SEIZOEN_LOS_KANS = 0.3;
/* Update 23: vanaf dag 17 (maandag 23 november 2026) bij een herhaling de andere casus. Dagen daarvoor blijven zoals ze waren. */
const ANDERE_CASUS_VANAF = 17;
const INSTROOM = [
  { van: 14, tot: 50, ids: ["gevlekte-witsnuitlibel", "sierlijke-witsnuitlibel", "rivierrombout", "beekrombout", "bosbeekjuffer", "vermiljoenkever", "vliegend-hert"] },
  { van: 14, tot: 40, ids: ["grote-bosmuis"] },         // update 30: de grote bosmuis, tussen vr 20 november en 16 december
  { van: 31, tot: 58, ids: ["patrijs"] },               // update 47: de patrijs, tussen ma 7 december en zo 3 januari
  /* update 139 + 142: veertien nieuwe soorten, tussen di 8 december en di 9 februari (dag 31 en eerder bleven gelijk) */
  { van: 32, tot: 95, ids: ["kleine-dwergvleermuis", "vale-vleermuis", "sleedoornpage", "iepenpage", "gentiaanblauwtje", "grote-vuurvlinder",
    "bruine-eikenpage", "kommavlinder", "veldparelmoervlinder", "spiegeldikkopje", "groene-glazenmaker", "gaffellibel",
    "oostelijke-witsnuitlibel", "gestreepte-waterroofkever"] }
];
/* Nieuwe soorten eerst als dagcasus (Tom, 15 november 18:58): de grote bosmuis en de patrijs zijn pas te oefenen vanaf
   de dag na hun eerste dagcasus. Tot dan kiest oefenen ze nooit (ook niet via ‘Vaakst verward’ of een filter).
   Gokken mag wel, en wie hem al oefende, houdt zijn plaat. Komt de soort in zijn venster niet langs, dan is hij vrij
   vanaf de dag na het venster. */
/* Update 102 (Tom, 23 november 12:52): ‘regel loslaten’. De grote bosmuis en de patrijs hadden hun melding al gehad, dus
   ze mogen meteen in oefenen en in het duel, ook vóór hun eerste dagcasus. De lijst is leeg; het mechanisme blijft staan
   voor het geval een nieuwe soort ooit wél eerst als dagcasus moet komen. */
const OEFENEN_NA_DAGCASUS = [];
/* Update 79 (Tom, 17 november): oefenen kiest uit vier groepen in plaats van acht diergroepen. Met een kleine diergroep
   (kevers 2, libellen 5, vlinders 6, reptielen 7, vissen 8) wist je het antwoord bijna, en kreeg je de plaat en een
   XP-boost cadeau. Elke oefengroep heeft minstens 13 soorten. Volgorde zoals de plaatnummers. Het Vestiarium houdt
   de acht diergroepen. KORT = in de smalle kop. */
const OEFENGROEPEN = {
  Z:   { naam: "Zoogdieren", g: ["Z"] },
  RAF: { naam: "Reptielen, amfibieën en vissen", kort: "Rept., amf. en vissen", g: ["R", "A", "F"] },
  B:   { naam: "Vogels", g: ["B"] },
  I:   { naam: "Insecten", g: ["V", "L", "K"] }
};
const OEFENGROEP_VAN = { Z: "Z", R: "RAF", A: "RAF", F: "RAF", B: "B", V: "I", L: "I", K: "I" };
/* een oude bewaarde keuze (‘K’ = kevers) wordt de oefengroep waar hij nu in zit (‘I’ = insecten) */
const oefengroep = g => !g ? null : OEFENGROEPEN[g] ? g : OEFENGROEP_VAN[g] || null;
const inOefengroep = (t, og) => !og || !!(OEFENGROEPEN[og] && OEFENGROEPEN[og].g.includes(t.g));
/* Een oefencasus komt altijd uit minstens MIN_KEUZE soorten. Zijn er met ‘alleen nog niet in je Vestiarium’ minder over,
   dan komen die tussen de rest van de groep door; een korte lijst (je verwarde soorten) krijgt er lijkers bij. */
const MIN_KEUZE = 5;
/* rij 190: staat dit onderdeel aan bij jouw organisatie? Losse spelers hebben altijd alles aan (js/organisatie.js) */
const orgAan = k => typeof Org === "undefined" || Org.aan(k);
const _vrijDag = new Map();
function vrijVanaf(id){
  if (!OEFENEN_NA_DAGCASUS.includes(id)) return 0;
  if (!_vrijDag.has(id)){
    const ins = INSTROOM.find(x => x.ids.includes(id)), tot = ins ? ins.tot : 60;
    let d = 0; while (d <= tot && daily(d).id !== id) d++;
    _vrijDag.set(id, d);
  }
  return _vrijDag.get(id);
}
function oefenbaar(id){ return todayIndex() > vrijVanaf(id); }     // vanaf de dag ná de eerste dagcasus
/* vrijVanaf() verraadt op welke dag een soort dagcasus is: alleen hier gebruiken, nooit in tekst in beeld (tools/controle.mjs) */
function pickDaily(d, history){
  const m = new Date(START + d * DAY).getUTCMonth();
  const recent = new Set(history.slice(Math.max(0, d - 21), d).map(x => x.id));
  const vw = veldweek(d);
  /* Update 23 (vanaf dag ANDERE_CASUS_VANAF): komt een soort terug, dan met de casus die het langst geleden was.
     Een casus die het afgelopen jaar al dagcasus was, valt af zolang er iets anders te kiezen is. Past de andere casus
     niet bij het seizoen, dan wordt het liever een andere soort dan dezelfde casus. */
  const vers = d >= ANDERE_CASUS_VANAF ? new Set(history.slice(Math.max(0, d - 365), d).map(x => x.id + "#" + x.k)) : new Set();
  const nieuw = p => { const q = p.filter(c => !vers.has(c.id + "#" + c.k)); return q.length ? q : p; };
  /* Update 53: een nieuwe soort (instroom) nooit vóór zijn venster, ook niet als het schema later opnieuw wordt ingedeeld */
  const teVroeg = id => INSTROOM.some(x => x.ids.includes(id) && d < x.van);
  const cand = TARGETS.filter(t => (!vw || vw.f(t)) && !teVroeg(t.id)).flatMap(t => t.cs.map((c, k) => ({ id: t.id, k, m: caseMonth(c) })));
  const near = cand.filter(c => c.m >= 0 && Math.min((c.m - m + 12) % 12, (m - c.m + 12) % 12) <= 1);
  if (vw){
    /* binnen een veldweek: nooit twee keer dezelfde soort, liefst passend bij het seizoen en niet net geweest */
    const week = new Set(history.slice(vw.start, d).map(x => x.id));
    const pools = [near.filter(c => !week.has(c.id) && !recent.has(c.id)), near.filter(c => !week.has(c.id)), cand.filter(c => !week.has(c.id))];
    const pool = (d >= ANDERE_CASUS_VANAF ? pools.map(p => p.filter(c => !vers.has(c.id + "#" + c.k))) : []).concat(pools).find(p => p.length);
    if (pool){ const c = pool[Math.floor(rng(20261106 + d * 7919)() * pool.length)]; return { id: c.id, k: c.k }; }
  }
  /* Instroom (update 14): nieuwe soorten komen binnen een paar weken een keer langs. Per dag is de kans twee keer
     ‘nog niet geweest / dagen die nog over zijn’ (zo verspreid over het venster), nooit twee dagen op rij. */
  if (d >= SEIZOEN_LOS_VANAF){
    /* Elk lopend instroomvenster apart (update 30: het venster van de grote bosmuis valt binnen dat van update 14) */
    for (const [nr, ins] of INSTROOM.entries()){
      if (d < ins.van || d > ins.tot) continue;
      const geweest = new Set(history.slice(ins.van, d).map(x => x.id));
      const open = ins.ids.filter(id => !geweest.has(id) && !recent.has(id));
      const gisteren = history[d - 1] && ins.ids.includes(history[d - 1].id);       // niet twee dagen op rij een nieuwe soort
      if (open.length && !gisteren && rng(20261106 + d * 7919 + 2 + nr * 104729)() < 2 * open.length / (ins.tot - d + 1)){
        const id = open[Math.floor(rng(20261106 + d * 7919 + 3)() * open.length)], t = BY_ID.get(id);
        const ks = nieuw(t.cs.map((c, k) => ({ id, k })));
        return ks[Math.floor(rng(20261106 + d * 7919 + 4)() * ks.length)];
      }
    }
  }
  /* Seizoen (vanaf dag 14): meestal een casus uit deze maand (± 1), maar op ruim een kwart van de dagen uit het hele jaar,
     zodat het niet eentonig wordt. */
  const los = d >= SEIZOEN_LOS_VANAF && rng(20261106 + d * 7919 + 1)() < SEIZOEN_LOS_KANS;
  const basis = (los ? cand : near).filter(c => !recent.has(c.id)), ruim = cand.filter(c => !recent.has(c.id));
  const fris = p => p.filter(c => !vers.has(c.id + "#" + c.k));
  const pool = [fris(basis), fris(ruim), basis, ruim, cand].find(p => p.length);
  const c = pool[Math.floor(rng(20261106 + d * 7919)() * pool.length)];
  return { id: c.id, k: c.k };
}
function daily(i){ while (DAILY.length <= i) DAILY.push(pickDaily(DAILY.length, DAILY)); return DAILY[i]; }
/* Bugjacht 24 november: het dagnummer volgt de Nederlandse kalender, net als de server (_vestigia_day) en de adventkalender.
   Eerst telde de datum van het toestel: wie in een andere tijdzone speelde (vakantie in Griekenland, Azië), kreeg na
   middernacht daar al de casus van morgen, en de server weigerde die score (‘Deze dagcasus is verlopen’). Zonder Intl
   (de tools draaien kern.js zonder) blijft de datum van het toestel. */
const NL_DAG = (() => { try { return typeof Intl !== "undefined" ? new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", year: "numeric", month: "numeric", day: "numeric" }) : null; } catch(e){ return null; } })();
let _dagCache = { t: -1, d: 0 };
function todayIndex(){
  const nu = Date.now(), sec = Math.floor(nu / 1000);
  if (_dagCache.t === sec) return _dagCache.d;           // wordt vaak in lussen aangeroepen: hooguit één keer per seconde rekenen
  const d = new Date(nu);
  let j = d.getFullYear(), m = d.getMonth(), dg = d.getDate();
  if (NL_DAG) try {
    const p = {}; for (const x of NL_DAG.formatToParts(d)) p[x.type] = +x.value;
    if (p.year && p.month && p.day){ j = p.year; m = p.month - 1; dg = p.day; }
  } catch(e){}
  _dagCache = { t: sec, d: Math.max(0, Math.round((Date.UTC(j, m, dg) - START) / DAY)) };
  return _dagCache.d;
}
function dailyTarget(i){ return BY_ID.get(daily(i).id); }

/* ---------- opslag ----------
   Alles staat onder één sleutel (veldcasus:v1, de naam blijft). Het veld v is de versie van het formaat. Een nieuwe versie zet
   oude gegevens om; er wordt nooit leeg begonnen. Versie 2 (november 2026): soorten op vaste id in plaats van op naam,
   behaalde titels en medailles bewaard, en een logboek van elk gespeeld spel.
   Bij de omzetting blijft een kopie van de oude gegevens staan onder veldcasus:backup-v1. */
const STORE_KEY = "veldcasus:v1", STORE_V = 2;
/* rij 195: na het verwijderen van je account alles van Vestigia op dit apparaat wissen (js/account.js). Alleen onze eigen sleutels:
   op hetzelfde adres kan een andere site iets bewaren. De keuze licht/donker blijft. Daarna kan deze open pagina niets meer
   bewaren (een antwoord dat nog onderweg was, of het opslaan bij het sluiten), dus er komt ook niets terug. Bewust geen merkje
   voor de volgende keer laden: begon je intussen in een ander tabblad opnieuw, dan zou dat nieuwe account gewist worden. */
const VAN_ONS = /^(vestigia|veldcasus):/;
function wisLokaal(houd, zet){
  const BLIJFT = ["vestigia:thema", "vestigia:uiterlijk", "vestigia:foutwacht"].concat(houd || []);
  for (const s of ["localStorage", "sessionStorage"]) try {
    const o = globalThis[s];
    for (const k of Object.keys(o)) if (VAN_ONS.test(k) && !BLIJFT.includes(k)) o.removeItem(k);
  } catch(e){}
  for (const [bak, k, v] of zet || []) try { bak.setItem(k, v); } catch(e){}      // rij 185: een ander account op dit apparaat
  schrijfstop();
}
/* tot de pagina herlaadt bewaart dit tabblad niets meer van Vestigia */
function schrijfstop(){
  try {
    const schrijf = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){ if (!VAN_ONS.test(String(k))) schrijf.call(this, k, v); };
  } catch(e){}
}
const store = {
  raw(){ try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch(e){ return {}; } },
  get(){ return migrate(this.raw()); },
  set(v){ v.v = STORE_V; try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch(e){} },
  upgrade(){
    const raw = this.raw();
    if ((raw.v || 1) >= STORE_V) return false;
    try {
      if (Object.keys(raw).length && !localStorage.getItem("veldcasus:backup-v1")) localStorage.setItem("veldcasus:backup-v1", JSON.stringify(raw));
    } catch(e){}
    this.set(migrate(raw)); return true;
  }
};

/* Eén plaat in het veldboek samenvoegen met een andere: nooit iets kwijtraken, het beste van beide houden. */
function mergeDexEntry(cur, e){
  cur = cur || { w:0, seen:0 };
  const out = { w: Math.max(+cur.w || 0, +e.w || 0), seen: Math.max(+cur.seen || 0, +e.seen || 0) };
  for (const k of ["b","bx"]){ const vals = [cur[k], e[k]].filter(x => typeof x === "number"); if (vals.length) out[k] = Math.min(...vals); }
  const fs = [cur.f, e.f].filter(x => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x)).sort(); if (fs.length) out.f = fs[0];
  const ks = new Set([].concat(cur.ks || [], e.ks || []).filter(x => Number.isInteger(x) && x >= 0)); if (ks.size) out.ks = [...ks].sort((a, b) => a - b);
  return out;
}
/* Een veldboek (op naam of op id) omzetten naar id's. Wat niet herkend wordt, gaat naar lost en blijft bewaard. */
function dexToIds(dex, lost){
  const out = {};
  for (const [key, e] of Object.entries(dex || {})){
    if (!e || typeof e !== "object") continue;
    const id = idOf(key);
    if (!id){ if (lost) lost[key] = e; continue; }
    if (e.seen > 0 && !e.ks) e.ks = [0];           // vóór versie 2 had elke soort één casus
    out[id] = mergeDexEntry(out[id], e);
  }
  return out;
}
/* Het veldboek op Nederlandse naam, voor oudere versies van de app die de voortgang uit Supabase ophalen. */
function dexToNames(dex){
  const out = {};
  for (const [id, e] of Object.entries(dex || {})){ const t = BY_ID.get(id); if (t){ const { ks, ...rest } = e; out[t.n] = rest; } }
  return out;
}

/* Een oudere versie van de app (bijvoorbeeld nog even uit de cache) kan in een opslag van versie 2 weer namen schrijven.
   Die worden hier alsnog omgezet, zodat er niets verloren gaat. */
function repair(st){
  const dexKeys = Object.keys(st.dex || {}), games = Object.values(st.games || {});
  if (dexKeys.every(k => BY_ID.has(k)) && games.every(g => !g || BY_ID.has(g.target))) return st;
  const out = Object.assign({}, st), lost = Object.assign({}, st.dexLost || {});
  out.dex = dexToIds(st.dex, lost);
  if (Object.keys(lost).length) out.dexLost = lost;
  out.games = {};
  for (const [key, g] of Object.entries(st.games || {})){
    const target = g && idOf(g.target); if (!target) continue;
    out.games[key] = Object.assign({}, g, { target, k: g.k || 0, guesses: (g.guesses || []).map(idOf).filter(Boolean) });
  }
  checkAwards(out, true);
  return out;
}

function migrate(st){
  if (!st || typeof st !== "object") st = {};
  if ((st.v || 1) >= STORE_V) return repair(st);
  const out = Object.assign({}, st, { v: STORE_V });
  const lost = Object.assign({}, st.dexLost || {});
  out.dex = dexToIds(st.dex, lost);
  if (Object.keys(lost).length) out.dexLost = lost;
  /* opgeslagen dagspellen: soortnamen worden id's, casus 1 */
  const games = {};
  for (const [key, g] of Object.entries(st.games || {})){
    if (!g || typeof g !== "object") continue;
    const target = idOf(g.target); if (!target) continue;
    games[key] = Object.assign({}, g, { target, k: g.k || 0, guesses: (g.guesses || []).map(idOf).filter(Boolean) });
  }
  out.games = games;
  out.recent = (st.recent || []).map(idOf).filter(Boolean);
  /* logboek: afgeronde dagcasussen van vóór versie 2 alvast invullen */
  out.log = Array.isArray(st.log) ? st.log.slice() : [];
  for (const [key, g] of Object.entries(games)){
    const m = key.match(/^d(\d+)(x?)$/); if (!m || g.status === "playing") continue;
    const day = +m[1], expert = !!m[2], t = BY_ID.get(g.target), twin = g.guesses.filter(n => n === t.twin).length;
    out.log.push({ t: START + day * DAY + 12 * 36e5, m: "daily", d: day, s: g.target, k: g.k, x: expert, w: g.status === "won",
                   p: Math.min(g.guesses.length - twin, MAX), c: g.revealed, tw: twin, oud: true });
  }
  out.log.sort((a, b) => a.t - b.t);
  /* titels en medailles die al behaald waren, met de datum van de laatste plaat die ervoor nodig was */
  out.awards = Object.assign({}, st.awards || {});
  checkAwards(out, true);
  return out;
}

/* ---------- titels en medailles ----------
   Een behaalde titel of medaille wordt bewaard en nooit meer afgenomen, ook niet als er later soorten bijkomen. */
const TITLES = { Z:"Keutelkoning", R:"Slangenbezweerder", A:"Poelenprofessor", F:"Kieuwenkenner", B:"Braakbalbaron", V:"Rupsenridder",
                 L:"Vleugelvorst", K:"Schildknaap" };   // libellen en kevers: update 14
const TITLE_ALL = "Veldheer van Vestigia";
function earnedNow(dex){
  const got = id => dex[id] && dex[id].w > 0, out = [];
  for (const g of Object.keys(TITLES)) if (TARGETS.filter(t => t.g === g).every(t => got(t.id))) out.push("T:" + g);
  if (TARGETS.every(t => got(t.id))) out.push("T:ALL");
  for (const t of MEDALS) if (got(t.id)) out.push("M:" + t.id);
  return out;
}
/* Voegt nieuw behaalde titels toe aan st.awards en geeft ze terug. Met fromDex wordt de datum uit het veldboek afgeleid. */
function checkAwards(st, fromDex){
  st.awards = st.awards || {};
  const dex = st.dex || {}, fresh = [];
  for (const k of earnedNow(dex)){
    if (st.awards[k]) continue;
    let date = isoDay(Date.now());
    if (fromDex){
      const ids = k === "T:ALL" ? TARGETS.map(t => t.id) : k.startsWith("T:") ? TARGETS.filter(t => t.g === k.slice(2)).map(t => t.id) : [k.slice(2)];
      const fs = ids.map(id => dex[id] && dex[id].f).filter(Boolean).sort();
      if (fs.length) date = fs[fs.length - 1];
    }
    st.awards[k] = date; fresh.push(k);
  }
  return fresh;
}
const earned = st => Object.keys(st.awards || {});
/* Update 144 (Tom, 16 november optie 3, gebouwd 2 december): komen er soorten bij nadat je een titel al had, dan houd je
   hem (goud blijft goud), maar laat de trofee zien hoeveel er sindsdien bij kwamen. Heb je die ook allemaal, dan volgt één
   keer ‘Weer compleet!’ (geen eikels). GROEI: het aantal soorten per titel tot een datum; een titel van vóór die datum is
   gehaald met dat aantal. Komen er later weer soorten bij, zet dan hier een regel bij met de oude aantallen. */
const GROEI = [{ tot: "2026-12-02", T: { Z: 52, R: 7, A: 16, F: 9, B: 60, V: 6, L: 5, K: 2, ALL: 157 } }];
const titelTotaal = k => k === "T:ALL" ? TARGETS.length : TARGETS.filter(t => t.g === k.slice(2)).length;
function titelBasis(st, k){
  const datum = (st.awards || {})[k], nu = titelTotaal(k);
  if (typeof datum !== "string") return nu;
  const g = GROEI.find(x => datum < x.tot);
  return g ? Math.min(nu, g.T[k.slice(2)] || nu) : nu;
}
/* titels die je al had en nu weer helemaal compleet zijn, met soorten erbij die je nog niet vierde */
function weerCompleet(st){
  const nu = new Set(earnedNow(st.dex || {})), uit = [];
  for (const k of earned(st)){
    if (!k.startsWith("T:") || !nu.has(k)) continue;
    const tot = titelTotaal(k), sleutel = "vestigia:weercompleet:" + k;
    if (titelBasis(st, k) >= tot) continue;
    let gevierd = 0; try { gevierd = +localStorage.getItem(sleutel) || 0; } catch(e){}
    if (gevierd >= tot) continue;
    try { localStorage.setItem(sleutel, String(tot)); } catch(e){}
    uit.push("W:" + k);
  }
  return uit;
}

/* ---------- logboek ----------
   Elk afgerond spel, in elke modus. Hieruit worden later de prestaties berekend (stap 6 van het plan).
   t tijd · m modus · d dagnummer (alleen dagcasus) · s soort · k casus · x expert · w gewonnen · p pogingen · c waarnemingen · tw tweelinggokken */
const logKey = e => e.t + ":" + e.m + ":" + e.s + ":" + (e.x ? 1 : 0);
function mergeLog(a, b){
  const seen = new Set(), out = [];
  for (const e of [].concat(a || [], b || [])){
    if (!e || typeof e !== "object" || !e.t || !idOf(e.s)) continue;
    const x = Object.assign({}, e, { s: idOf(e.s) }), key = logKey(x);
    if (seen.has(key)) continue; seen.add(key); out.push(x);
  }
  return out.sort((p, q) => p.t - q.t);
}

/* ---------- vergelijken ---------- */
function cmpSet(g, t, k){
  const gv = g[k], tv = t[k];
  let cls = "no";
  if (gv[0] === tv[0]) cls = "ok";
  else if (tv.includes(gv[0]) || gv.includes(tv[0])) cls = "part";
  return { cls, main: LABELS[k][gv[0]], sec: gv.slice(1).map(x => LABELS[k][x]).join(", ") };
}
/* Lengte klopt alleen binnen dezelfde diergroep (update 104): een ringslang van 90 cm is geen reiger van 95 cm.
   Bij een andere diergroep nooit groen; wel een pijl, behalve als de lengte precies gelijk is. */
function cmpLen(g, t){
  const ratio = t.l / g.l;
  let cls = "no";
  if (ratio >= 0.85 && ratio <= 1/0.85 && g.g === t.g) cls = "ok";
  const arrow = cls === "ok" || t.l === g.l ? "" : (t.l > g.l ? "↑" : "↓");
  const fmt = g.l >= 100 ? (g.l/100).toLocaleString("nl-NL",{maximumFractionDigits:1}) + " m" : g.l.toLocaleString("nl-NL") + " cm";
  return { cls, main: fmt, arrow };
}
function cmpReg(g, t){
  let cls = "no";
  if (g.r === t.r) cls = "ok";
  else if (g.r.startsWith("VR") && t.r.startsWith("VR")) cls = "part";
  return { cls, main: LABELS.r[g.r] };
}
function compare(g, t){
  return { h:cmpSet(g,t,"h"), a:cmpSet(g,t,"a"), v:cmpSet(g,t,"v"), b:cmpSet(g,t,"b"), w:cmpSet(g,t,"w"), l:cmpLen(g,t), r:cmpReg(g,t) };
}

/* ---------- tips: na elke foute gok één ding over de gezochte soort ----------
   Eerst een overeenkomst die nog niet genoemd is (gelijk, dan overlap), daarna een verschil (eerst de lengte).
   Hetzelfde feit over de gezochte soort komt nooit twee keer. Alles volgt alleen uit de soort en de volgorde
   van de gokken, dus wie dezelfde gokken doet, krijgt dezelfde tips. */
const TIP = {
  h: { BOS:"in bos", HALF:"in halfopen landschap", OPEN:"in open agrarisch gebied", HEI:"op heide en hoogveen", DUIN:"in duinen en op kaal zand",
       MOER:"in moeras en riet", STIL:"in en bij stilstaand water", STROOM:"in en bij stromend water", ZEE:"aan zee en de kust", BEB:"in bebouwd gebied" },
  a: { DAG:"overdag", SCHEMER:"in de schemering", NACHT:"'s nachts" },
  v: { PLANT:"plantaardig voedsel", ONG:"ongewervelden", VIS:"vis", GEW:"gewervelde dieren" },
  b: { HOL:"in een hol of burcht", BOOM:"in bomen of boomholtes", GEB:"in gebouwen of bouwwerken", VEG:"in de vegetatie",
       GROND:"op of in de bodem en het strooisel", WATER:"in het water", STEEN:"in muren of rotsen" },
  w: { ACT:"zijn in de winter actief", SLAAP:"houden een winterslaap of winterrust", TREK:"trekken in de winter weg", LARVE:"overwinteren als ei, larve of pop" }
};
const TIP_W_EEN = { ACT:"is in de winter actief", SLAAP:"houdt een winterslaap of winterrust", TREK:"trekt in de winter weg", LARVE:"overwintert als ei, larve of pop" };
const TIP_W_SOMS = { ACT:"De gezochte soort is in de winter soms actief.", SLAAP:"De gezochte soort houdt soms een winterslaap of winterrust.", TREK:"Een deel van de gezochte soort trekt in de winter weg.",
                     LARVE:"De gezochte soort overwintert ook als ei, larve of pop." };
const TIP_W_NIET = { ACT:"is in de winter niet actief", SLAAP:"houdt geen winterslaap of winterrust", TREK:"trekt in de winter niet weg", LARVE:"overwintert niet als ei, larve of pop" };
const deSoort = g => "de " + g.n.toLowerCase();
/* ---------- verschil tussen je gok en het antwoord (data/verwar.js) ----------
   verwarMet: wat er in ‘Verwar niet met’ staat: de echte dubbelganger, anders veld x.
   laatsteLijker: je laatste foute gok in de juiste diergroep waar iets over te zeggen valt, of null.
   verschilMet: de tekst over dat paar. Eerst PAREN, dan veld t in beide richtingen, en anders de kenmerken die echt
   verschillen (hooguit twee). Is er niets te melden, dan "". */
const metLid = s => (/(je|hert|zwijn|konijn|^ree)$/i.test(s.n) ? "het " : "de ") + (/^Europese/.test(s.n) ? s.n : s.n.toLowerCase());
const VERSCHIL_ZIN = { v: x => `eet vooral ${TIP.v[x]}`, b: x => `verblijft vooral ${TIP.b[x]}`, h: x => `leeft vooral ${TIP.h[x]}`,
                       w: x => TIP_W_EEN[x], a: x => `is vooral ${TIP.a[x]} actief` };
function verwarMet(t){
  const d = typeof DUBBEL !== "undefined" && DUBBEL[t.id];
  return d ? { n: d.n, t: d.t } : { n: BY_ID.get(t.x).n, t: t.t };
}
function laatsteLijker(t, gokken){
  return gokken.map(id => BY_ID.get(id)).filter(g => g && g.id !== t.id && g.g === t.g && verschilMet(t, g)).pop() || null;
}
function verschilMet(t, g){
  const paar = typeof PAREN !== "undefined" && PAREN[[t.id, g.id].sort().join("|")];
  if (paar) return paar.t;
  const metNaam = s => s.t.replace(/Deze (soort|vogel)/g, () => { const n = metLid(s); return n[0].toUpperCase() + n.slice(1); }).replace(/deze soort/g, () => metLid(s));
  if (t.x === g.id) return metNaam(t);
  if (g.x === t.id) return metNaam(g);
  const c = compare(g, t), ks = ["v", "b", "h", "w", "a"].filter(k => c[k].cls === "no").slice(0, 2);
  const zinnen = s => ks.map((k, i) => { const z = VERSCHIL_ZIN[k](s[k][0]); return i ? z.replace(" vooral ", " meestal ") : z; });   // niet twee keer ‘vooral’
  const A = zinnen(t), B = zinnen(g);
  if (ks.length < 2 && c.l.cls === "no"){
    const maat = s => { const cm = s.l.toLocaleString("nl-NL"); return s.g === "V" ? `heeft een spanwijdte van ongeveer ${cm} cm` : `is ongeveer ${cm} cm lang`; };   // bij vlinders is l de spanwijdte
    A.push(maat(t)); B.push(maat(g));
  }
  if (!A.length) return "";
  const kop = s => { const n = metLid(s); return n[0].toUpperCase() + n.slice(1); };
  return `${kop(t)} ${A.join(" en ")}. ${kop(g)} ${B.join(" en ")}.`;
}
/* gelijk: beide hebben dezelfde hoofdwaarde */
function tipGelijk(k, g, t){
  const v = t[k][0];
  if (k === "h") return { f: `h=${v}`, k, txt: `Beide leven vooral ${TIP.h[v]}.` };
  if (k === "a") return { f: `a=${v}`, k, txt: `Beide zijn vooral ${TIP.a[v]} actief.` };
  if (k === "v") return { f: `v=${v}`, k, txt: `Beide eten vooral ${TIP.v[v]}.` };
  if (k === "b") return { f: `b=${v}`, k, txt: `Beide verblijven vooral ${TIP.b[v]}.` };
  if (k === "w") return { f: `w=${v}`, k, txt: `Beide ${TIP.w[v]}.` };
  if (k === "l") return { f: "l=", k, txt: `De gezochte soort is ongeveer even groot als ${deSoort(g)}.` };
  if (k === "r") return { f: `r=${t.r}`, k, txt: `Beide hebben dezelfde beschermingsstatus: ${LABELS.r[t.r]}.` };
}
/* overlap: de hoofdwaarde van de ene soort komt ook voor bij de andere */
function tipOverlap(k, g, t){
  if (k === "r") return { f: "r~VR", k, txt: "Beide zijn vogels, maar hun nest is anders beschermd." };
  const gv = g[k][0], tv = t[k][0];
  if (t[k].includes(gv)){
    const x = { h: `De gezochte soort komt ook ${TIP.h[gv]} voor.`, a: `De gezochte soort is soms ook ${TIP.a[gv]} actief.`,
                v: `De gezochte soort eet ook ${TIP.v[gv]}.`, b: `De gezochte soort verblijft soms ook ${TIP.b[gv]}.`, w: TIP_W_SOMS[gv] }[k];
    return { f: `${k}+${gv}`, k, txt: x };
  }
  const x = { h: `De gezochte soort leeft vooral ${TIP.h[tv]}; daar komt ${deSoort(g)} ook voor.`, a: `De gezochte soort is vooral ${TIP.a[tv]} actief; ${deSoort(g)} soms ook.`,
              v: `De gezochte soort eet vooral ${TIP.v[tv]}; ${deSoort(g)} ook, maar minder.`, b: `De gezochte soort verblijft vooral ${TIP.b[tv]}; ${deSoort(g)} soms ook.`,
              w: `De gezochte soort ${TIP_W_EEN[tv]}; ${deSoort(g)} soms ook.` }[k];
  return { f: `${k}=${tv}`, k, txt: x };
}
/* verschil: wat de gezochte soort niet is */
function tipVerschil(k, g, t){
  if (k === "l" && t.l === g.l) return { f: `l~${g.l}`, k, txt: `De gezochte soort is net zo lang als ${deSoort(g)}, maar uit een andere diergroep.` };
  if (k === "l") return { f: `l${t.l > g.l ? ">" : "<"}${g.l}`, k, txt: `De gezochte soort is ${t.l > g.l ? "groter" : "kleiner"} dan ${deSoort(g)}.` };
  if (k === "r") return { f: `r!${g.r}`, k, txt: `De gezochte soort heeft een andere beschermingsstatus dan ${deSoort(g)}.` };
  const gv = g[k][0];
  const x = { h: `De gezochte soort leeft niet vooral ${TIP.h[gv]}.`, a: `De gezochte soort is niet vooral ${TIP.a[gv]} actief.`,
              v: `De gezochte soort eet niet vooral ${TIP.v[gv]}.`, b: `De gezochte soort verblijft niet vooral ${TIP.b[gv]}.`, w: `De gezochte soort ${TIP_W_NIET[gv]}.` }[k];
  return { f: `${k}!${gv}`, k, txt: x };
}
/* één regel per gok: { id, soort: "goed" | "tweeling" | "tip", tip } */
function tipsVoor(targetId, guesses){
  const t = BY_ID.get(targetId), bekend = new Set(), uit = [];
  let fout = 0;
  for (const id of guesses){
    const g = BY_ID.get(id);
    if (id === targetId){ uit.push({ id, soort: "goed" }); continue; }
    if (t.twin === id){ uit.push({ id, soort: "tweeling" }); continue; }
    const c = compare(g, t);
    const volg = COLS.map((k, i) => COLS[(i + fout * 3) % COLS.length]);          // per gok een andere volgorde
    const kand = [].concat(
      volg.filter(k => c[k].cls === "ok").map(k => tipGelijk(k, g, t)),
      volg.filter(k => c[k].cls === "part").map(k => tipOverlap(k, g, t)),
      c.l.cls === "no" ? [tipVerschil("l", g, t)] : [],
      volg.filter(k => k !== "l" && c[k].cls === "no").map(k => tipVerschil(k, g, t)));
    const tip = kand.find(x => !bekend.has(x.f)) || { f: null, k: null, txt: `Geen nieuwe overeenkomst met ${deSoort(g)}.` };
    if (tip.f) bekend.add(tip.f);
    uit.push({ id, soort: "tip", tip });
    fout++;
  }
  return uit;
}

/* De hersteltoken (update 9): een munt van groene jade met een gouden rand en een vierkant gat. Elke tekening krijgt
   eigen id's voor de verlopen, omdat er meer munten tegelijk op het scherm kunnen staan. */
let _muntNr = 0;
function herstelMunt(size, cls){
  const i = "hm" + (++_muntNr);
  return `<svg class="herstelmunt ${cls || ""}" aria-hidden="true" viewBox="0 0 48 48" width="${size}" height="${size}"><defs>`
   + `<linearGradient id="${i}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".35" stop-color="#e2b64e"/><stop offset=".7" stop-color="#a87a26"/><stop offset="1" stop-color="#f0cf78"/></linearGradient>`
   + `<radialGradient id="${i}j" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#d8f3cf"/><stop offset=".4" stop-color="#79c193"/><stop offset=".8" stop-color="#2f7a55"/><stop offset="1" stop-color="#1f5a3e"/></radialGradient>`
   + `<mask id="${i}m"><rect width="48" height="48" fill="#fff"/><rect x="19.5" y="19.5" width="9" height="9" fill="#000"/></mask></defs>`
   + `<g mask="url(#${i}m)"><circle cx="24" cy="24" r="22.4" fill="url(#${i}g)" stroke="#7a5a1c" stroke-width=".8"/>`
   + `<circle cx="24" cy="24" r="18.4" fill="url(#${i}j)" stroke="#7a5a1c" stroke-width=".7"/>`
   + `<path d="M12 30c5-3 8-1 12-4s6-8 11-8" stroke="#e8fbe2" stroke-width=".7" fill="none" opacity=".35"/><path d="M15 14c3 2 4 5 8 5" stroke="#e8fbe2" stroke-width=".6" fill="none" opacity=".3"/>`
   + `<rect x="16.8" y="16.8" width="14.4" height="14.4" fill="url(#${i}g)" stroke="#7a5a1c" stroke-width=".7"/><rect x="18.2" y="18.2" width="11.6" height="11.6" fill="none" stroke="#fff3c4" stroke-width=".5" opacity=".8"/>`
   + `<ellipse cx="17" cy="13.5" rx="7" ry="3.2" transform="rotate(-35 17 13.5)" fill="#fff" opacity=".38"/>`
   + `<path d="M3.5 21a20.8 20.8 0 0 1 10-15.5" stroke="#fffbe8" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".75"/></g></svg>`;
}
/* Het grote moment rond een zeldzame munt: gloed, draaiende stralen en twinkelende sterretjes (uit bij ‘minder beweging’) */
function herstelMuntGroot(size){
  const stralen = Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6, c = 85;
    const p = d => `${(c + 90 * Math.cos(a + d)).toFixed(1)} ${(c + 90 * Math.sin(a + d)).toFixed(1)}`;
    return `<path d="M85 85L${p(-.09)}L${p(.09)}Z"/>`; }).join("");
  const ster = (x, y, s, d) => `<svg class="hm-ster" aria-hidden="true" viewBox="0 0 10 10" width="${s}" height="${s}" style="left:${x}%;top:${y}%;animation-delay:${d}s"><path d="M5 0l1.2 3.8L10 5 6.2 6.2 5 10 3.8 6.2 0 5l3.8-1.2Z" fill="#ffe9a3"/></svg>`;
  return `<div class="hm-podium"><div class="hm-gloed"></div><svg class="hm-stralen" aria-hidden="true" viewBox="0 0 170 170"><g fill="#e8c766" opacity=".35">${stralen}</g></svg>`
    + `<div class="hm-zweef">${herstelMunt(size || 104)}</div>${ster(10, 17, 14, 0)}${ster(82, 13, 10, .6)}${ster(86, 75, 15, 1.1)}${ster(13, 78, 9, 1.6)}${ster(47, 2, 8, .9)}</div>`;
}
