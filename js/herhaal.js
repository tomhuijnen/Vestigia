/* Vestigia – ‘Vandaag herhalen’ en het maanddoel (rij 65, planning/sparmoment-herhaalset-14-december.md).
   Vanaf 1 februari 2027, alleen in het nieuwe uiterlijk.
   - Bovenaan Oefenen: 3 soorten per dag. Vestigia zegt vooraf niet welke; na de casus staat er waarom hij erin zat.
   - De app kiest de soorten (werkt ook zonder internet): één die je de vorige keer miste, één die je meer dan drie weken niet
     zag en één die bijna een nieuwe rand krijgt. De set staat in de opslag (st.herhaal) en gaat mee naar je andere apparaten.
   - Daaronder één maanddoel met een teller (50 eikels). Doel en eikels regelt de server (Vestigia-database 104).
     Zonder 104 of zonder account staat de set er gewoon, zonder doel.
   - Nooit een reeks, nooit iets over gemiste dagen.
   Voorbeeld: ?uiterlijk=nieuw&herhaal=demo (niets wordt bewaard). */
"use strict";

const Herhaal = (() => {
  const START = Math.round((Date.UTC(2027, 1, 1) - Date.UTC(2026, 10, 6)) / 86400000);   // dagnummer, gelijk aan 104
  const AANTAL = 3, VANAF_SOORTEN = 10, LANG = 21 * 86400000, DOEL = "vestigia:maanddoel";
  let demo = null;
  try { const q = new URLSearchParams(location.search); if (q.get("herhaal") === "demo") demo = { set: null, doel: { aan: true, soort: "niveau", doel: 10, stand: 4, eikels: 50 } }; } catch(e){}
  const aan = () => document.documentElement.classList.contains("nieuw") && (!!demo || todayIndex() >= START);
  const REDEN = { fout: "Je had deze soort de vorige keer niet gevonden.", lang: "Je zag deze soort meer dan drie weken niet.",
    bijna: goed => goed ? "Je was nog één dag verwijderd van een nieuwe rand op deze plaat." : "Nog één dag goed en deze plaat krijgt een nieuwe rand.",
    oud: "Dit is een van de soorten die je het langst niet zag." };
  const PIJL = `<span aria-hidden="true">→</span>`;
  const VINK = `<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg>`;
  const bezig = () => !!S && S.mode === "free" && !!S.herhaal;

  /* ---------- welke soorten ---------- */
  /* vaste ‘loting’ per speler en dag: twee apparaten met dezelfde geschiedenis kiezen hetzelfde */
  const loting = tekst => [...tekst].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
  const gespeeld = st => TARGETS.filter(t => { const e = (st.dex || {})[t.id]; return e && e.seen > 0; });
  function kies(st, dag){
    const laatst = new Map(), vandaag = new Date().toDateString();
    for (const e of st.log || []){ const id = idOf(e.s); if (id && (!laatst.has(id) || e.t > laatst.get(id).t)) laatst.set(id, e); }
    const binnenkort = new Set(Array.from({ length: 8 }, (_, i) => daily(dag + i).id));
    const zaad = ((online.enabled && online.account()) || {}).id || "";
    const uit = gespeeld(st).filter(t => oefenbaar(t.id) && !binnenkort.has(t.id) && !(laatst.has(t.id) && new Date(laatst.get(t.id).t).toDateString() === vandaag))
      .sort((a, b) => loting(zaad + dag + a.id) - loting(zaad + dag + b.id));
    const fout = t => laatst.has(t.id) ? !laatst.get(t.id).w : !(st.dex[t.id].w > 0);
    const lang = t => !laatst.has(t.id) || Date.now() - laatst.get(t.id).t > LANG;
    const bijna = t => typeof Meester !== "undefined" && Meester.open(t.g) && [1, 3, 6].includes(Meester.dagen(t.id));
    const set = [], neem = (reden, mag, lijst) => { const t = (lijst || uit).find(t => mag(t) && !set.some(x => x[0] === t.id)); if (t) set.push([t.id, reden]); };
    neem("fout", fout); neem("lang", lang); neem("bijna", bijna);
    /* een lege groep: nog een gemiste, dan nog een lang niet geziene, dan de oudste */
    for (const [reden, mag] of [["fout", fout], ["lang", lang]]) while (set.length < AANTAL){ const n = set.length; neem(reden, mag); if (set.length === n) break; }
    const oudste = [...uit].sort((a, b) => ((laatst.get(a.id) || {}).t || 0) - ((laatst.get(b.id) || {}).t || 0));
    while (set.length < AANTAL){ const n = set.length; neem("oud", () => true, oudste); if (set.length === n) break; }
    return set.sort((a, b) => loting(a[0] + dag) - loting(b[0] + dag));     // de volgorde verraadt de reden niet
  }
  /* de set van vandaag; wordt gemaakt zodra je hem voor het eerst nodig hebt */
  function set(){
    if (!aan()) return null;
    if (demo){
      if (!demo.set) demo.set = { d: todayIndex(), s: TARGETS.filter(t => oefenbaar(t.id)).sort(() => Math.random() - .5).slice(0, AANTAL).map((t, i) => [t.id, ["fout", "lang", "bijna"][i]]), uit: {} };
      return demo.set;
    }
    const st = store.get(), dag = todayIndex();
    let h = st.herhaal;
    if (!h || h.d !== dag){
      if (gespeeld(st).length < VANAF_SOORTEN) return null;
      const s = kies(st, dag); if (!s.length) return null;
      h = st.herhaal = { d: dag, t: Date.now(), s, uit: {} }; store.set(st);
    }
    return h;
  }
  const gedaan = h => h.s.filter(x => x[0] in h.uit).length;
  const nog = () => { const h = set(); return h ? h.s.length - gedaan(h) : 0; };
  const kaartKlaar = () => !!set();                      // is er vandaag een kaart om te laten zien (ook ‘Klaar met herhalen’)
  /* een casus uit de set is af (goed, fout of opgegeven): aangeroepen vanuit recordLog */
  function geteld(){
    if (!bezig()) return;
    const h = set(); if (!h || S.target in h.uit || !h.s.some(x => x[0] === S.target)) return;
    h.uit[S.target] = S.status === "won" ? 1 : 0;
    if (demo) return;
    const st = store.get(); st.herhaal = h; store.set(st);
  }
  /* twee apparaten, dezelfde dag: de set die het verst is telt (bij gelijk: de oudste); uitslagen worden samengevoegd */
  function samen(a, b){
    const goed = h => h && typeof h === "object" && Number.isInteger(h.d) && Array.isArray(h.s) && h.s.every(x => Array.isArray(x) && BY_ID.has(x[0])) && h.uit && typeof h.uit === "object";
    if (!goed(b)) return a; if (!goed(a) || b.d > a.d) return b; if (a.d > b.d) return a;
    const [eerst, ander] = gedaan(b) > gedaan(a) || (gedaan(b) === gedaan(a) && b.t < a.t) ? [b, a] : [a, b];
    const uit = Object.assign({}, eerst.uit);
    for (const [id] of eerst.s) if (!(id in uit) && id in ander.uit) uit[id] = ander.uit[id];
    return Object.assign({}, eerst, { uit });
  }

  /* ---------- het maanddoel ---------- */
  const maandNu = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }).slice(0, 7);
  function doelNu(){
    if (demo) return demo.doel;
    let d = null; try { d = JSON.parse(localStorage.getItem(DOEL)); } catch(e){}
    const a = online.enabled && online.account();
    return d && a && d.speler === a.id && String(d.maand).startsWith(maandNu()) && d.doel ? d : null;
  }
  async function haal(){
    if (demo || !aan() || !online.enabled) return;
    const a = online.account(); if (!a) return;
    try {
      const vorig = doelNu();
      const r = await online.rpc("maanddoel", { p_id: a.id, p_key: a.key });
      if (!r || !r.aan) return;
      try { localStorage.setItem(DOEL, JSON.stringify(Object.assign({ speler: a.id }, r))); } catch(e){}
      if (r.gehaald && vorig && !vorig.gehaald){ toast(`Maanddoel gehaald: +${r.eikels} eikels.`, { duur: 6000 }); if (typeof Profiel !== "undefined") Profiel.naSpel(); }
      if (!vorig || vorig.stand !== r.stand || vorig.gehaald !== r.gehaald) teken();
    } catch(e){}                                  // 104 nog niet gedraaid, of geen internet
  }

  /* het doel telt vanaf het moment dat het vastligt: leg het dus vast bij het openen, vóór de eerste casus van de maand */
  let vastOm = 0;
  function vastleggen(){
    if (document.visibilityState === "hidden" || doelNu() || Date.now() - vastOm < 60000) return;
    vastOm = Date.now(); haal();
  }
  setTimeout(vastleggen, 0);
  document.addEventListener("visibilitychange", vastleggen);

  /* drie vakjes: goed = vinkje, niet gevonden = streepje (geen rood: herhalen mag misgaan), nu = open rand */
  function vakjes(h){
    const klaar = gedaan(h), nu = bezig() && S.status === "playing" ? klaar : -1, uit = h.s.filter(x => x[0] in h.uit).map(x => h.uit[x[0]]);
    return `<span class="hh-vak" role="img" aria-label="${klaar} van ${h.s.length} gedaan">${Array.from({ length: h.s.length }, (_, i) =>
      `<i class="${i < klaar ? (uit[i] ? "goed" : "niet") : i === nu ? "nu" : ""}">${i < klaar ? (uit[i] ? VINK : "–") : i + 1}</i>`).join("")}</span>`;
  }
  function doel(){
    const d = doelNu(); if (!d) return "";
    const vol = d.gehaald || d.stand >= d.doel, stand = vol ? d.doel : d.stand, pct = Math.min(100, 100 * stand / d.doel);
    const maand = new Date().toLocaleDateString("nl-NL", { month: "long" });
    return `<div class="hh-doel${vol ? " vol" : ""}"><div class="hh-dk"><span>${vol ? `Maanddoel gehaald` : `Doel voor ${esc(maand)}`}</span><b class="hh-eik">${vol ? "+" : ""}${d.eikels} ${EIKEL}</b></div>
      <p>${d.doel} soorten ${d.soort === "gemist" ? "goed die je eerder miste" : "naar brons, zilver of goud"}</p>
      <div class="hh-balk"><span role="progressbar" aria-valuemin="0" aria-valuemax="${d.doel}" aria-valuenow="${stand}" aria-label="Maanddoel"><i style="width:${pct}%"></i></span><b>${stand} van ${d.doel}</b></div></div>`;
  }
  function kaart(h){
    const klaar = gedaan(h), af = klaar >= h.s.length, n = h.s.length;
    const open = openOefen(), lopend = open && open.herhaal, eerst = !!open && !lopend;     // eerst: er staat nog een gewone oefencasus open
    return `<div class="hh-kaart${af ? " af" : ""}">
      <div class="hh-kop"><h2>${af ? "Klaar met herhalen" : "Vandaag herhalen"}</h2>${vakjes(h)}</div>
      <p>${af ? "Morgen staat er een nieuwe set klaar. Verder oefenen kan altijd." : eerst ? "Je hebt nog een oefencasus openstaan. Maak die eerst af, dan staat je set klaar." : klaar ? `Nog ${n - klaar} te gaan.` : `${n === 3 ? "Drie soorten" : n === 2 ? "Twee soorten" : "Eén soort"} die je nog eens mag zien, gekozen uit wat jij eerder speelde.`}</p>
      ${af ? "" : `<button type="button" class="btn hh-start" id="hhStart">${lopend ? "Verder" : eerst ? "Naar je oefencasus" : klaar ? "Volgende soort" : "Begin met herhalen"} ${PIJL}</button>`}
      ${doel()}</div>`;
  }
  let gehaaldOm = 0;
  function teken(){
    let el = $("herhaalKaart");
    const h = VIEW === "game" && !!S ? set() : null;
    const kiest = !!h && Spelen.kiest(), speelt = !!h && bezig() && !kiest;
    /* tijdens een casus uit de set: de bolletjes staan in de casuskaart zelf, zodat de waarnemingen niet lager komen */
    let k = $("hhKop"); if (k && !speelt) k.remove();
    if (speelt && $("nwSoort")){
      if (!k){ k = document.createElement("span"); k.id = "hhKop"; $("nwSoort").after(k); }
      k.innerHTML = vakjes(h); $("oefenKader").hidden = true;
    }
    document.body.classList.toggle("herhalen", kiest);
    if (!kiest){ if (el) el.remove(); return; }
    if (!el){ el = document.createElement("section"); el.id = "herhaalKaart"; el.setAttribute("aria-label", "Vandaag herhalen"); $("oefenKader").before(el); }
    el.innerHTML = kaart(h);
    const cap = $("oefenKader").querySelector("summary .caps"); if (cap) cap.textContent = "Of oefen vrij · telt niet voor de ranglijst";
    const st = $("spStart"); if (st) st.classList.toggle("line", gedaan(h) < h.s.length);
    if ($("hhStart")) $("hhStart").onclick = volgende;
    if (Date.now() - gehaaldOm > 60000){ gehaaldOm = Date.now(); haal(); }
  }
  function volgende(){
    const open = openOefen();
    if (open){ startFree(); return; }                    // eerst de casus die nog openstaat
    const h = set(); if (!h) return;
    const item = h.s.find(x => !(x[0] in h.uit)); if (!item) return;
    startFree({ g: null, nieuw: false, soort: item[0] });
    S.herhaal = item[1]; bewaarOefen();
    render(); window.scrollTo({ top: 0, behavior: "auto" });
  }
  /* na de uitslag: waarom deze soort, en door naar de volgende */
  function uitslag(){
    if (!aan() || !S || S.status === "playing") return;
    if (S.mode === "daily"){
      if (!nog()) return;
      /* rij 65 (Tom, 23 dec): opvallender. Meteen in de balk na de dagcasus, en in de uitslag als eerste knop */
      const bk = $("ubBekijk");
      if (bk && !$("ubHerhaal")){ bk.insertAdjacentHTML("afterend", `<button class="btn ubherhaal" type="button" id="ubHerhaal">Herhalen ${PIJL}</button>`); bk.classList.add("line", "ubnieuw"); $("ubHerhaal").onclick = () => Spelen.kiesEerst(); }
      const b = $("vdOefen"); if (!b) return;
      b.classList.remove("line"); const dl = $("copyBtn"); if (dl){ dl.classList.add("line"); dl.style.order = 1; }
      b.innerHTML = `Vandaag herhalen ${PIJL}`; b.onclick = () => Spelen.kiesEerst();
      return;
    }
    if (!bezig()) return;
    const h = set(); if (!h) return;
    const af = !nog(), tekst = af ? "Klaar" : `Volgende ${PIJL}`;
    for (const id of ["ubNieuw", "nieuwBoven"]){ const b = $(id); if (b){ b.innerHTML = tekst; b.onclick = af ? () => Spelen.kiesEerst() : volgende; b.classList.remove("line"); } }
    const deel = $("copyBtn"); if (deel){ deel.classList.add("line"); deel.style.order = 1; }
    const z = document.querySelector("#resultCard .oefenkeuze");
    if (z){ const r = REDEN[S.herhaal]; z.className = "hh-reden"; z.innerHTML = `<b>Waarom deze soort?</b> ${typeof r === "function" ? r(S.status === "won") : r}`; const kopje = document.querySelector("#resultCard h3"); if (kopje) kopje.after(z); }
  }
  /* na elke keer tekenen van de app */
  function na(){ uitslag(); teken(); }
  const r = render; render = function(){ const u = r.apply(this, arguments); na(); return u; };
  const kop = renderKop; renderKop = function(){ const u = kop.apply(this, arguments); teken(); return u; };
  return { doelNu, nog, kaartKlaar, teken, volgende, geteld, samen, haal, START, stand: d => { if (demo){ Object.assign(demo.doel, d.doel || {}); if (d.klaar !== undefined){ const h = set(); h.uit = {}; h.s.slice(0, d.klaar).forEach((x, i) => h.uit[x[0]] = i === 1 ? 0 : 1); } } teken(); } };
})();
