/* Vestigia – organisaties (rij 190 stap 4 en 5, SQL 116 en 119)
   Zit een speler in een organisatie, dan volgt de app de stand die de manager koos (Rustig, Standaard of Competitief) en de losse
   knoppen: ranglijst en leagues, duels, week- en maandprijzen, meldingen buiten werktijd. Overal in de app vraag je dat met
   orgAan("duels") (js/kern.js); een losse speler heeft altijd alles aan.
   - Aan of uit: config.js, organisatie: true. Staat hij uit, dan vraagt de app niets aan de server en is er niets te zien.
   - Scherm ‘Mijn organisatie’ (menu; met de ranglijst uit ook links in de tabbalk): iedereen ziet het focusthema, de gezamenlijke
     teller en wat de manager wel en niet ziet. Met het recht cijfers_zien het groepsoverzicht, met instellingen de knoppen.
   - De server houdt zich zelf ook aan de knoppen (duels, prijzen, meldingen); de app verbergt alleen wat er niet meer is.
   - Zonder verbinding geldt de laatst bekende stand. Nieuwe stand: bij het openen en bij terugkomen na 10 minuten.
   - Focusthema: bij oefenen met ‘Alle’ komt ongeveer de helft van de casussen uit het thema (focus() in randomFree, js/spel.js).
   Voorbeeld: ?org=demo (manager), met &rol=speler, &stand=rustig, &klein=1 (drie spelers, onder de drempel). */
"use strict";

const Org = (() => {
  const KEY = "vestigia:org", OPNIEUW = 10 * 60000;
  const Q = new URLSearchParams(location.search), demo = Q.get("org") === "demo";
  const aanstaan = demo || !!(window.VESTIGIA_CONFIG || {}).organisatie && online.enabled;
  const p = () => online.player();
  const lees = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch(e){ return null; } };
  let nep = null, gehaald = 0, tabNu = "overzicht", cijfers = null, themas = null, bezig = false;

  /* ---------- stand ---------- */
  function data(){
    if (!aanstaan) return null;
    if (demo) return NEP().org;
    const c = lees(), ik = p();
    return c && ik && c.id === ik.id ? c.d : null;
  }
  function bewaar(d){
    if (demo){ NEP().org = d; return; }
    try { d ? localStorage.setItem(KEY, JSON.stringify({ id: p().id, d })) : localStorage.removeItem(KEY); } catch(e){}
  }
  /* week- en maandprijzen horen bij de ranglijst: zonder ranglijst zijn ze er ook niet (zelfde regel als op de server) */
  function aan(k){
    const d = data(); if (!d) return true;
    const s = d.schakelaars || {};
    return s[k] !== false && !(k === "weekprijzen" && s.ranglijst === false);
  }
  const mag = r => { const d = data(); return !!d && (d.rechten || []).includes(r); };
  /* de soorten van het focusthema die je nu kunt oefenen, of null */
  function focus(){
    const f = (data() || {}).focus; if (!f) return null;
    const ids = (f.soorten || []).filter(id => TARGETS.some(t => t.id === id) && oefenbaar(id));
    return ids.length >= MIN_KEUZE ? ids : null;
  }
  const rpc = (f, a) => demo ? NEP().rpc(f, a || {}) : online.rpc(f, f === "organisatie_themalijst" ? {} : Object.assign({ p_id: p().id, p_key: p().key }, a));
  /* alles: ook tekenen als er niets veranderde (net een andere speler op dit apparaat) */
  async function haal(alles){
    if (!aanstaan || !demo && !p()) return;
    if (alles === true) pas();
    gehaald = Date.now();
    const id = demo ? null : p().id;
    try {
      const d = await rpc("mijn_organisatie");
      if (!demo && (p() || {}).id !== id) return;               // intussen een ander account
      const voor = JSON.stringify(data()); bewaar(d || null);
      if (JSON.stringify(d || null) !== voor) pas();
    } catch(e){}                                                 // geen verbinding: de laatst bekende stand blijft gelden
  }

  /* ---------- de rest van de app laten volgen ---------- */
  function pas(){
    const d = data(), rang = aan("ranglijst");
    $("menuOrgRij").hidden = !d;
    if (d) $("menuOrgNaam").textContent = d.naam;
    document.querySelector('#tabbar [data-tab="rank"]').hidden = !rang;
    document.querySelector('#tabbar [data-tab="org"]').hidden = rang;
    $("menuLeague").closest("li").hidden = !rang;
    if (!rang && (VIEW === "rank" || VIEW === "league") || !d && VIEW === "org") goDaily();
    else if (VIEW === "duel" && !Duel.zichtbaar()) goDaily();
    else if (VIEW === "org") teken();
    renderTiles(); renderMenu(); renderTabbar();
    if (typeof Push !== "undefined") Push.teken();
    if (typeof Duel !== "undefined") Duel.badge();
  }

  /* ---------- scherm ---------- */
  const STANDEN = [
    ["rustig", "Rustig", "Samen leren, zonder wedstrijd. Geen ranglijst, duels of prijzen."],
    ["standaard", "Standaard", "Ranglijst en duels staan aan, zonder prijzen."],
    ["competitief", "Competitief", "Alles aan, ook prijzen en meldingen in de avond."]];
  const KNOPPEN = [
    ["ranglijst", "Ranglijst en leagues", ""],
    ["duels", "Duels", "Een duel dat al loopt, kun je altijd afmaken."],
    ["weekprijzen", "Week- en maandprijzen", "Eikels voor de top 10. Wat al gewonnen is, blijft staan."],
    ["meldingen_buiten_werktijd", "Meldingen buiten werktijd", "Uit: alleen maandag t/m vrijdag van 8 tot 18 uur. Het seintje van 19:00 komt dan niet."]];
  const datum = (s, o) => new Intl.DateTimeFormat("nl-NL", Object.assign({ timeZone: "UTC", day: "numeric", month: "long" }, o)).format(new Date(s + "T12:00:00Z"));
  const plusDag = (s, n) => new Date(Date.parse(s + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const spelers = n => `${n} ${n === 1 ? "speler" : "spelers"}`;
  const sec = (kop, inhoud, id) => `<section class="pfsec"${id ? ` id="${id}"` : ""}><h3>${kop}</h3>${inhoud}</section>`;

  function focusBlok(d){
    const f = d.focus; if (!f) return "";
    const vol = Math.min(1, f.doel ? f.teller / f.doel : 0), klaar = f.teller >= f.doel;
    return sec(`Focusthema: ${esc(f.naam.toLowerCase())}`, `
      <div class="orgteller"><b>${f.teller}</b><span>van ${f.doel} casussen samen geoefend</span></div>
      <div class="orgbalk" aria-hidden="true"><i style="width:${Math.round(100 * vol)}%"></i></div>
      <p class="fine">${klaar ? "Gehaald, met z’n allen! Verder oefenen mag natuurlijk altijd." : "Oefen je met ‘Alle’, dan komt dit thema vaker langs. Elke geoefende casus telt mee, goed of fout."}</p>
      <div class="actions"><button class="btn" type="button" id="orgOefen">Oefenen</button></div>`);
  }
  function wieZiet(d){
    return sec("Wie ziet wat?", `<dl class="orgwie">
      <dt>Je manager</dt><dd>Alleen groepscijfers: hoeveel mensen er speelden, en scores per soortgroep vanaf 5 spelers. In dat overzicht staan geen namen.</dd>
      <dt>Andere spelers</dt><dd>${aan("ranglijst") ? "Je spelersnaam, je punten en je profielkaart, via de ranglijst. Je manager kan die ook openen." : "Je spelersnaam, je punten en je profielkaart, via de openbare ranglijst. Binnen jullie eigen app staat die uit."}</dd>
      <dt>Alleen jij</dt><dd>Je foute antwoorden en je eigen statistieken.</dd></dl>`);
  }
  function overzichtBlok(c){
    if (!c) return `<p class="rankempty">Overzicht laden…</p>`;
    if (c.fout) return `<p class="rankempty">${esc(c.fout)}</p>`;
    const nu = c.weken[c.weken.length - 1] || { actief: 0, leden: c.leden }, max = Math.max(1, ...c.weken.map(w => w.leden));
    const zicht = c.groepen.filter(g => g.goed !== undefined), weinig = c.groepen.filter(g => g.goed === undefined).map(g => GROUPS[g.g]);
    const laag = zicht.length >= 3 ? zicht.slice(0, 2).map(g => GROUPS[g.g].toLowerCase()) : [];
    const e = c.effect;
    return sec("Wie speelt er mee?", `
        <div class="orgteller"><b>${nu.actief} van ${nu.leden}</b><span>${nu.leden === 1 ? "speler" : "spelers"} actief deze week</span></div>
        <ol class="orgweken">${c.weken.map((w, i) => `<li${i === c.weken.length - 1 ? ' class="nu"' : ""}><span class="ow-n">${w.actief}</span>
          <span class="ow-kolom" aria-hidden="true"><i class="leden" style="height:${100 * w.leden / max}%"></i><i style="height:${100 * w.actief / max}%"></i></span>
          <small>${i === c.weken.length - 1 ? "nu" : datum(w.van, { month: "numeric" }).replace("-", "/")}</small></li>`).join("")}</ol>
        <p class="fine">Actieve spelers per week. De lichte balk is het aantal leden.</p>`, "orgActief")
      + sec("Kennis per soortgroep", `${zicht.length ? `
        ${laag.length ? `<p>Het meest te winnen bij <b>${laag.join("</b> en <b>")}</b>.</p>` : ""}
        <ul class="orggroepen">${zicht.map(g => `<li><span class="og-n">${GROUPS[g.g]}<small>${spelers(g.spelers)}</small></span>
          <span class="orgbalk" aria-hidden="true"><i style="width:${g.goed}%"></i></span><b>${g.goed}%</b></li>`).join("")}</ul>` : ""}
        ${weinig.length ? `<p class="fine">${zicht.length ? `Nog te weinig spelers: ${weinig.join(", ").toLowerCase()}.` : "Nog te weinig spelers voor cijfers."} Een score verschijnt pas vanaf ${c.drempel} spelers, zodat niemand te herkennen is.</p>` : !zicht.length ? `<p class="fine">Hier verschijnen scores zodra er een hele week gespeeld is.</p>` : ""}
        ${zicht.length ? `<p class="fine">Goed gedetermineerd bij de dagcasus en het oefenen, laatste acht weken tot en met ${datum(c.tot)}.</p>` : ""}`, "orgKennis")
      + (e ? sec(`Helpt het focusthema?`, e.na !== undefined ? `
        <div class="orgeffect"><div><b>${e.voor}%</b><span>goed ervoor<br>${spelers(e.spelers_voor)}</span></div><i aria-hidden="true">→</i><div><b>${e.na}%</b><span>goed sinds ${datum(e.van)}<br>${spelers(e.spelers_na)}</span></div></div>
        <p class="fine">${esc(e.naam)} bij het oefenen. Een aanwijzing, geen bewijs: het zijn weinig spelers, en niet precies dezelfde casussen.</p>`
        : `<p class="fine">Hier zie je straks ${esc(e.naam.toLowerCase())} vóór en na de start van het thema, zodra in beide periodes minstens ${c.drempel} spelers oefenden.</p>`, "orgEffect") : "")
      + (c.kaart && c.weken.length > 1 ? sec("Voor het teamoverleg", `<div class="orgkaart" id="orgKaart">${kaartTekst(c).split("\n").map((r, i) => i ? `<p>${esc(r)}</p>` : `<h4>${esc(r)}</h4>`).join("")}</div>
        <div class="actions"><button class="btn line" type="button" id="orgDeel">${kanDelen() ? "Deel" : "Kopieer"}</button></div><span class="msg" id="orgMsg" aria-live="polite"></span>`) : "");
  }
  const kanDelen = () => !!navigator.share && matchMedia("(pointer: coarse)").matches;
  function kaartTekst(c){
    const k = c.kaart, f = (data() || {}).focus, s = k.soort && BY_ID.get(k.soort);
    return [`Onze week in Vestigia, ${datum(k.van)} t/m ${datum(plusDag(k.van, 6))}`,
      `${k.actief} van de ${spelers(k.leden)} deden mee.`,
      f && `Focusthema ${f.naam.toLowerCase()}: samen ${f.teller} van ${f.doel} casussen geoefend.`,
      k.lastig && `Lastigste soortgroep: ${GROUPS[k.lastig.g].toLowerCase()} (${k.lastig.goed}% goed).`,
      s && `Soort om over te praten: ${s.n.toLowerCase()}. Waaraan herken je die in het veld?`].filter(Boolean).join("\n");
  }
  function instelBlok(d){
    const s = d.schakelaars;
    return sec("Hoe spelen jullie?", `<p class="fine">Een wijziging geldt meteen voor iedereen bij ${esc(d.naam)}.</p>
        <div class="orgstanden" role="radiogroup" aria-label="Stand">${STANDEN.map(([id, naam, uitleg]) =>
          `<button type="button" role="radio" class="orgstand" data-stand="${id}" aria-checked="${d.stand === id}"><b>${naam}</b><span>${uitleg}</span></button>`).join("")}</div>`)
      + sec("Losse knoppen", `<p class="fine">Wijk hier af van de stand. Kies je een andere stand, dan gaan de knoppen daarin mee.</p>
        <div class="orgknoppen">${KNOPPEN.map(([id, naam, uitleg]) => { const dicht = id === "weekprijzen" && !s.ranglijst;
          return `<button type="button" role="switch" data-knop="${id}" aria-checked="${aan(id)}"${dicht ? " disabled" : ""}><span>${naam}<small>${dicht ? "Hoort bij de ranglijst, en die staat uit." : uitleg}</small></span><i class="schakel" aria-hidden="true"><b></b></i></button>`; }).join("")}</div>`)
      + sec("Focusthema", `<p class="fine">Dit thema komt bij het oefenen vaker langs, met een teller voor de hele groep. De dagcasus blijft voor iedereen gelijk.</p>
        <select class="orgkies" id="orgThema" aria-label="Focusthema"><option value="">Geen thema</option>${(themas || (d.focus ? [d.focus] : [])).map(t => `<option value="${esc(t.thema)}"${d.focus && d.focus.thema === t.thema ? " selected" : ""}>${esc(t.naam)}</option>`).join("")}</select>`);
  }
  function teken(){
    const d = data(); if (!d) return;
    const tabs = [mag("cijfers_zien") && ["overzicht", "Overzicht"], mag("instellingen") && ["instellen", "Instellen"], ["samen", "Samen"]].filter(Boolean);
    if (!tabs.some(t => t[0] === tabNu)) tabNu = tabs[0][0];
    $("orgH").textContent = d.naam;
    $("orgSub").textContent = `Jullie spelen in de stand ${STANDEN.find(s => s[0] === d.stand)[1]}.`;
    $("orgBody").innerHTML = (demo ? `<p class="duelvoorbeeld"><b>Voorbeeld.</b> Verzonnen organisatie en cijfers; er wordt niets opgeslagen.</p>` : "")
      + (tabs.length > 1 ? `<div class="dexfilters" id="orgTabs">${tabs.map(([k, l]) => `<button type="button" class="chipbtn" data-t="${k}" aria-pressed="${tabNu === k}">${l}</button>`).join("")}</div>` : "")
      + (tabNu === "overzicht" ? overzichtBlok(cijfers) : tabNu === "instellen" ? instelBlok(d) : focusBlok(d) + wieZiet(d));
    $("orgBody").querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tabNu = b.dataset.t; teken(); laad(); const n = $("orgBody").querySelector(`[data-t="${tabNu}"]`); if (n) n.focus({ preventScroll: true }); });
    $("orgBody").querySelectorAll("[data-stand]").forEach(b => b.onclick = () => b.dataset.stand !== data().stand && zet("organisatie_instellen", { p_stand: b.dataset.stand }, `[data-stand="${b.dataset.stand}"]`));
    $("orgBody").querySelectorAll("[data-knop]").forEach(b => b.onclick = () => zet("organisatie_instellen", { p_schakelaars: { [b.dataset.knop]: !aan(b.dataset.knop) } }, `[data-knop="${b.dataset.knop}"]`));
    if ($("orgThema")) $("orgThema").onchange = e => zet("organisatie_focus_zet", { p_thema: e.target.value || null }, "#orgThema");
    if ($("orgOefen")) $("orgOefen").onclick = () => startFree({ g: null, nieuw: false });
    if ($("orgDeel")) $("orgDeel").onclick = async () => {
      const tekst = kaartTekst(cijfers);
      if (kanDelen()) return navigator.share({ text: tekst }).catch(() => {});
      try { await navigator.clipboard.writeText(tekst); $("orgMsg").textContent = "Gekopieerd."; } catch(e){ $("orgMsg").textContent = "Kopiëren lukte niet. Selecteer de tekst en kopieer hem zelf."; }
    };
  }
  async function zet(f, a, terug){
    if (bezig) return; bezig = true;
    try { const d = await rpc(f, a); bewaar(d); if (f === "organisatie_focus_zet") cijfers = null; pas(); toast("Opgeslagen. Dit geldt nu voor iedereen."); }
    catch(e){ teken(); toast(e && e.offline ? "Geen verbinding. Er is niets veranderd." : (e && e.status < 500 && e.message) || "Opslaan lukte niet. Probeer het zo nog eens."); }
    finally { bezig = false; const el = $("orgBody").querySelector(terug); if (el) el.focus({ preventScroll: true }); }
  }
  async function laad(){
    if (tabNu === "overzicht" && mag("cijfers_zien")){
      try { cijfers = await rpc("organisatie_overzicht"); }
      catch(e){ if (!cijfers || cijfers.fout) cijfers = { fout: e && e.offline ? "Geen verbinding. Het overzicht komt terug zodra je weer internet hebt." : "Het overzicht laadt nu niet. Probeer het zo nog eens." }; }
      if (VIEW === "org" && tabNu === "overzicht") teken();
    } else if (tabNu === "instellen" && !themas){
      try { themas = await rpc("organisatie_themalijst"); } catch(e){ return; }
      if (VIEW === "org" && tabNu === "instellen" && document.activeElement !== $("orgThema")) teken();
    }
  }
  function toon(){
    if (!data()) return;
    setView("org"); teken(); laad(); haal();
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  function start(){ if (!aanstaan) return; pas(); haal(); }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - gehaald > OPNIEUW) haal(); });

  /* ---------- nepserver voor het voorbeeld ---------- */
  function NEP(){
    if (nep) return nep;
    const klein = Q.get("klein") === "1", n = klein ? 3 : 12, ma = weekStartDay(todayIndex()), dag = i => new Date(START + i * DAY).toISOString().slice(0, 10);
    const STAND = { rustig: [0, 0, 0, 0], standaard: [1, 1, 0, 0], competitief: [1, 1, 1, 1] };
    const sch = s => Object.fromEntries(KNOPPEN.map((k, i) => [k[0], !!STAND[s][i]])), stand = STAND[Q.get("stand")] ? Q.get("stand") : "standaard";
    const lijst = [["vleermuizen", "Vleermuizen"], ["marterachtigen", "Marterachtigen"], ["amfibieen", "Amfibieën"], ["roofvogels", "Roofvogels"]].map(([thema, naam]) => ({ thema, naam }));
    const thema = t => t && { thema: t.thema, naam: t.naam, soorten: ZOEKGROEPEN.find(z => z.naam === t.naam).ids || TARGETS.filter(x => x.g === ZOEKGROEPEN.find(z => z.naam === t.naam).g).map(x => x.id), van: dag(ma - 14), doel: 10 * n, teller: klein ? 11 : 74 };
    nep = { org: { naam: "Adviesbureau De Voorbeek", stand, schakelaars: sch(stand), rechten: Q.get("rol") === "speler" ? [] : ["uitnodigen", "cijfers_zien", "instellingen"], focus: thema(lijst[0]) } };
    nep.rpc = async (f, a) => {
      const o = JSON.parse(JSON.stringify(nep.org));
      if (f === "organisatie_themalijst") return lijst;
      if (f === "organisatie_instellen"){ if (a.p_stand){ o.stand = a.p_stand; o.schakelaars = sch(a.p_stand); } Object.assign(o.schakelaars, a.p_schakelaars || {}); }
      if (f === "organisatie_focus_zet"){ delete o.focus; const t = lijst.find(t => t.thema === a.p_thema); if (t) o.focus = Object.assign(thema(t), { teller: 0 }); }
      if (f !== "organisatie_overzicht") return o;
      const act = klein ? [2, 3, 3, 2] : [12, 11, 8, 9, 7, 10, 11, 9];
      return { leden: n, drempel: 5, tot: dag(ma - 1), weken: act.map((x, i) => ({ van: dag(ma - 7 * (act.length - 1 - i)), actief: x, leden: n })),
        groepen: klein ? [{ g: "Z" }, { g: "B" }, { g: "A" }] : [{ g: "V", spelers: 8, goed: 52 }, { g: "Z", spelers: 12, goed: 64 }, { g: "A", spelers: 9, goed: 71 }, { g: "B", spelers: 12, goed: 78 }, { g: "R", spelers: 7, goed: 81 }, { g: "L" }, { g: "K" }],
        kaart: { van: dag(ma - 7), actief: klein ? 3 : 11, leden: n, lastig: klein ? null : { g: "V", goed: 48 }, soort: daily(todayIndex() - 7).id },
        effect: o.focus && !klein ? { naam: o.focus.naam, van: dag(ma - 14), voor: 58, na: 71, spelers_voor: 9, spelers_na: 10 } : o.focus ? { naam: o.focus.naam, van: dag(ma - 14) } : null };
    };
    return nep;
  }
  return { start, haal, data, aan, focus, toon, pas };
})();
