/* Vestigia – organisaties (rij 190 stap 3, 4 en 5, SQL 116 en 119; uitnodigen en de ledenlijst staan in js/uitnodigen.js,
   het logo en het kwartaalrapport in js/rapport.js)
   Zit een speler in een organisatie, dan volgt de app de stand die de manager koos (Rustig, Standaard of Competitief) en de losse
   knoppen: ranglijst en leagues, duels, week- en maandprijzen, meldingen buiten werktijd. Overal in de app vraag je dat met
   orgAan("duels") (js/kern.js); een losse speler heeft altijd alles aan.
   - Aan of uit: config.js, organisatie: true. Staat hij uit, dan vraagt de app niets aan de server en is er niets te zien.
   - Scherm ‘Mijn organisatie’ (menu; met de ranglijst uit ook links in de tabbalk): iedereen ziet het focusthema, de gezamenlijke
     teller en wat de manager wel en niet ziet. Met het recht cijfers_zien het groepsoverzicht, met instellingen de knoppen.
   - De server houdt zich zelf ook aan de knoppen (duels, prijzen, meldingen); de app verbergt alleen wat er niet meer is.
   - Zonder verbinding geldt de laatst bekende stand. Nieuwe stand: bij het openen en bij terugkomen na 10 minuten.
   - Ranglijst: een lid ziet eerst zijn eigen organisatie (naam en punten, per week en maand). ‘Iedereen’ staat er alleen bij als hij zelf
     op de openbare ranglijst staat: eigen keuze, als de manager het toestaat (openbaar()).
   - Focusthema: loopt 1 of 2 weken, daarna 4 weken rust voor hetzelfde thema. Bij oefenen met ‘Alle’ komt ongeveer de helft van de casussen uit het thema (focus() in randomFree, js/spel.js).
   - Onder de dagcasus: een kaart met het groepsdoel van het focusthema, zolang er een loopt (dagkaart()).
   - Instellen: de drie standen en het focusthema; de losse knoppen staan achter ‘Meer’ (met het aantal dat van de stand afwijkt).
   - Overzicht: vleermuizen (‘ZV’, SQL 125) staan los van de overige zoogdieren, zodat de groep bij een focusthema past.
   Voorbeeld: ?org=demo (manager), met &rol=speler, &stand=rustig, &klein=1 (drie spelers, onder de drempel), &zonder=thema of logo. */
"use strict";

const Org = (() => {
  const KEY = "vestigia:org", OPNIEUW = 10 * 60000;
  const Q = new URLSearchParams(location.search), demo = Q.get("org") === "demo";
  const aanstaan = demo || !!(window.VESTIGIA_CONFIG || {}).organisatie && online.enabled;
  const p = () => online.player();
  const lees = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch(e){ return null; } };
  let nep = null, gehaald = 0, meer = false, tabNu = "overzicht", cijfers = null, themas = null, bezig = false, kies = { thema: "", weken: 2 };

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
  /* sta je op de openbare ranglijst? Losse spelers altijd */
  const openbaar = () => { const d = data(); return !d || !!(d.openbaar && d.openbaar.aan); };
  const mag = r => { const d = data(); return !!d && (d.rechten || []).includes(r); };
  /* het lopende thema; ook zonder verbinding stopt het vanzelf op tijd */
  const thema = () => { const f = (data() || {}).focus; return f && Date.parse(f.eind) > Date.now() ? f : null; };
  /* de soorten van het focusthema die je nu kunt oefenen, of null */
  function focus(){
    const f = thema(); if (!f) return null;
    const ids = (f.soorten || []).filter(id => TARGETS.some(t => t.id === id) && oefenbaar(id));
    return ids.length >= MIN_KEUZE ? ids : null;
  }
  const rpc = (f, a) => demo ? NEP().rpc(f, a || {}) : online.rpc(f, Object.assign({ p_id: p().id, p_key: p().key }, a));
  /* eigen ranglijst, in dezelfde vorm als leaderboard_range */
  const ranglijst = (soort, terug) => rpc("organisatie_ranglijst", { p_soort: soort, p_terug: terug || 0 }).then(r => (r || []).map(x => ({ name: x.name, points: +x.points, won: 0 })));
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
      if (typeof Nodig !== "undefined") Nodig.naHaal(d || null);
    } catch(e){}                                                 // geen verbinding: de laatst bekende stand blijft gelden
  }

  /* net lid geworden of weggegaan (js/uitnodigen.js): de server gaf de nieuwe stand al mee */
  function zetData(d){ bewaar(d); cijfers = null; themas = null; meer = false; Nodig.vergeet(); if (VIEW === "profiel") Profiel.naNaam(); pas(); }
  function telAanvragen(n){ const d = data(); if (d && (d.aanvragen || 0) !== n) bewaar(Object.assign({}, d, { aanvragen: n })); telMenu(); }
  const telMenu = () => { const n = mag("uitnodigen") && data().aanvragen || 0; $("menuOrgN").textContent = n ? `${n} ${n === 1 ? "aanvraag" : "aanvragen"}` : ""; };
  /* een collega uitnodigen: wie dat mag, doet het op werkmail; een ander deelt een link en de manager beslist */
  function nodigUit(){ if (!mag("uitnodigen")) return Nodig.collega(); $("leaguePop").hidden = true; tabNu = "leden"; toon(); }

  /* ---------- de rest van de app laten volgen ---------- */
  function pas(){
    const d = data(), rang = aan("ranglijst");
    $("menuOrgRij").hidden = !d;
    if (d) $("menuOrgNaam").textContent = d.naam;
    telMenu();
    document.querySelector('#tabbar [data-tab="rank"]').hidden = !rang;
    document.querySelector('#tabbar [data-tab="org"]').hidden = rang;
    $("menuLeague").closest("li").hidden = !rang;
    if (!rang && (VIEW === "rank" || VIEW === "league") || !d && VIEW === "org" || VIEW === "duel" && !Duel.zichtbaar()){ goDaily(); window.scrollTo({ top: 0, behavior: "auto" }); }
    else if (VIEW === "org") teken();
    renderTiles(); renderMenu(); renderTabbar(); dagkaart(); Rapport.kop();
    if (typeof Push !== "undefined") Push.teken();
    if (typeof Duel !== "undefined") Duel.badge();
  }

  /* ---------- kaart onder de dagcasus (rij 280) ----------
     Het groepsdoel van het focusthema, voor elk lid. Loopt er geen thema, dan is er geen kaart; losse spelers zien nooit iets.
     Een tik start het oefenen met ‘Alle’: het thema komt dan vaker langs, niet altijd (js/spel.js, randomFree). */
  function dagkaart(){
    const held = $("nwHeld"), f = held && typeof S !== "undefined" && S && S.mode === "daily" ? thema() : null;
    let k = $("orgDag");
    if (!f){ if (k) k.remove(); return; }
    if (!k){ k = document.createElement("button"); k.type = "button"; k.id = "orgDag"; k.className = "orgdag"; k.onclick = () => startFree({ g: null, nieuw: false }); held.after(k); }
    const klaar = f.teller >= f.doel;
    const html = `<span class="od-ic" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18.5V5.5l7-2.5v15.5M11 8.5h7v10M2.5 18.5h17M7 8v.01M7 11v.01M7 14v.01M14.5 12v.01M14.5 15v.01"/></svg></span>
      <span class="od-in"><span class="od-deel"><small>Groepsdoel</small><b class="od-naam">Samen ${esc(f.naam.toLowerCase())} oefenen</b></span>
      <span class="od-deel"><span>${klaar ? "Gehaald, met z’n allen!" : "Deze casussen komen vaker voorbij"}</span><span class="od-stand"><span class="orgbalk" aria-hidden="true"><i style="width:${Math.round(100 * Math.min(1, f.doel ? f.teller / f.doel : 0))}%"></i></span><span aria-hidden="true">${f.teller}/${f.doel}</span><span class="sr">, ${f.teller} van ${f.doel} geoefend</span></span></span></span>
      <svg class="od-pijl" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3l5 5-5 5"/></svg>`;
    if (k.dataset.html !== html){ k.dataset.html = html; k.innerHTML = html; }
  }

  /* ---------- scherm ---------- */
  const STANDEN = [
    ["rustig", "Rustig", "Samen leren, zonder wedstrijd. Geen ranglijst, duels of prijzen."],
    ["standaard", "Standaard", "Ranglijst en duels staan aan, zonder prijzen."],
    ["competitief", "Competitief", "Alles aan, ook prijzen en meldingen in de avond."]];
  const KNOPPEN = [
    ["ranglijst", "Ranglijst en leagues", ""],
    ["duels", "Duels", "Een duel dat al loopt, kun je altijd afmaken."],
    ["openbaar", "Openbare ranglijst toestaan", "Spelers kiezen dan zelf of ze daar ook op staan. Wie er al op stond, blijft staan tot hij het zelf uitzet."],
    ["weekprijzen", "Week- en maandprijzen", "Eikels voor de top 10 van de openbare ranglijst, dus alleen voor wie daarop staat."],
    ["meldingen_buiten_werktijd", "Meldingen buiten werktijd", "Uit: alleen maandag t/m vrijdag van 8 tot 18 uur. De herinnering aan de dagcasus komt dan om 16:00."]];
  /* wat elke knop doet in een stand, in de volgorde van KNOPPEN (zelfde als de tabel organisatie_schakelaars) */
  const STAND = { rustig: [0, 0, 0, 0, 0], standaard: [1, 1, 0, 0, 0], competitief: [1, 1, 0, 1, 1] };
  const aangepast = d => KNOPPEN.filter(([id], i) => !!d.schakelaars[id] !== !!STAND[d.stand][i]).length;
  /* een soortgroep in het overzicht en het rapport. ‘ZV’ = vleermuizen (SQL 125); een rapport van vóór die tijd heeft alleen ‘Z’, met alles erin */
  const groepNaam = (g, nieuw = true) => g === "ZV" ? "Vleermuizen" : g === "Z" && nieuw ? "Overige zoogdieren" : GROUPS[g];
  const getal = x => x.toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const datum = (s, o) => new Intl.DateTimeFormat("nl-NL", Object.assign({ timeZone: "UTC", day: "numeric", month: "long" }, o)).format(new Date(s + "T12:00:00Z"));
  const plusDag = (s, n) => new Date(Date.parse(s + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const spelers = n => `${n} ${n === 1 ? "speler" : "spelers"}`;
  /* sterkst, lastigst of ‘meest te winnen’ is een groep pas als minstens de helft van zijn soorten gespeeld is; oudere rapporten hebben geen aantal soorten */
  const genoeg = g => g.goed !== undefined && (g.van === undefined || g.soorten * 2 >= g.van);
  const sec = (kop, inhoud, id) => `<section class="pfsec"${id ? ` id="${id}"` : ""}><h3>${kop}</h3>${inhoud}</section>`;

  const amsDag = t => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
  const laatsteDag = f => datum(amsDag(Date.parse(f.eind) - 1000));       // eind is middernacht
  function focusBlok(){
    const f = thema(); if (!f) return "";
    const vol = Math.min(1, f.doel ? f.teller / f.doel : 0), klaar = f.teller >= f.doel;
    return sec(`Focusthema: ${esc(f.naam.toLowerCase())}`, `
      <div class="orgteller"><b>${f.teller}</b><span>van ${f.doel} casussen samen geoefend</span></div>
      <div class="orgbalk" aria-hidden="true"><i style="width:${Math.round(100 * vol)}%"></i></div>
      <p class="fine">Loopt tot en met ${laatsteDag(f)}. ${klaar ? "Gehaald, met z’n allen! Verder oefenen mag natuurlijk altijd." : "Oefen je met ‘Alle’, dan komt dit thema vaker langs. Elke geoefende casus telt mee, goed of fout."}</p>
      <div class="actions"><button class="btn" type="button" id="orgOefen">Oefenen</button></div>`);
  }
  function wieZiet(d){
    const wel = [aan("duels") && "tegenstanders in een duel", aan("ranglijst") && "leden van je leagues"].filter(Boolean).join(" en ").replace(/^./, c => c.toUpperCase());
    return sec("Wie ziet wat?", `<dl class="orgwie">
      <dt>In het overzicht van je manager</dt><dd>Alleen groepscijfers: hoeveel mensen er speelden, en scores per soortgroep vanaf 5 spelers. In dat overzicht staan geen namen. Na elk kwartaal is er een rapport met dezelfde soort cijfers, dat je manager kan doorsturen, bijvoorbeeld naar de directie.</dd>
      <dt>In de ledenlijst van je manager</dt><dd>${d.werkmail ? `Je werkmail (<span class="inmail">${esc(d.werkmail)}</span>).` : "Je spelersnaam. Neem je later een uitnodiging op je werkmail aan, dan staat alleen die er."}</dd>
      ${aan("ranglijst") ? `<dt>Je collega’s, ook je manager</dt><dd>Je spelersnaam, je profielkaart en je punten per week en per maand.${openbaar() ? "" : " Niet of je vandaag speelde."}</dd>` : ""}
      <dt>Spelers daarbuiten</dt><dd>${openbaar() ? "Je spelersnaam, punten en profielkaart, via de openbare ranglijst. Daar is ook te zien of je vandaag speelde, maar niet waar je werkt." : `Je staat niet op de openbare ranglijst.${wel ? ` ${wel} zien wel je spelersnaam en profielkaart.` : ""}`}</dd>
      <dt>Alleen jij</dt><dd>Je foute antwoorden en je eigen statistieken.</dd></dl>`);
  }
  /* je eigen keuze; uit kan altijd, aan alleen als de manager het toestaat */
  function openbaarBlok(d){
    if (!aan("ranglijst")) return "";
    const op = openbaar(), mag = d.openbaar && d.openbaar.mag;
    return sec("Openbare ranglijst", `<div class="orgknoppen"><button type="button" role="switch" id="orgOpenbaar" aria-checked="${op}"${!op && !mag ? " disabled" : ""}>
      <span>Ik doe ook mee op de openbare ranglijst<small>${!op && !mag ? "Je manager staat dit nu niet toe." : op && !mag ? "Zet je dit uit, dan kun je het pas weer aanzetten als je manager het toestaat." : "Je ziet dan ook hoe je het doet tussen alle spelers van Vestigia."}</small></span><i class="schakel" aria-hidden="true"><b></b></i></button></div>`);
  }
  const nodigBlok = d => mag("uitnodigen") || Nodig.kanMail() ? sec("Collega’s erbij", `<p class="fine">${mag("uitnodigen") ? "Nodig ze uit op hun werkmail." : "Deel een link. Je collega kan meteen spelen en komt erbij zodra je manager het goedkeurt."}</p>
      <div class="actions"><button class="btn line" type="button" id="orgNodig">Nodig een collega uit</button></div>`) : "";
  const wegBlok = d => `<p class="orgweg"><button class="linklike" type="button" id="orgWeg">Ga weg bij ${esc(d.naam)}</button></p>`;
  function overzichtBlok(c){
    if (!c) return `<p class="rankempty">Overzicht laden…</p>`;
    if (c.fout) return `<p class="rankempty">${esc(c.fout)}</p>`;
    const nu = c.weken[c.weken.length - 1] || { actief: 0, leden: c.leden }, max = Math.max(1, ...c.weken.map(w => w.leden));
    const zicht = c.groepen.filter(g => g.goed !== undefined).sort((a, b) => genoeg(b) - genoeg(a)), weinig = c.groepen.filter(g => g.goed === undefined).map(g => groepNaam(g.g));
    const telt = zicht.filter(genoeg), laag = telt.length >= 3 ? telt.slice(0, 2).map(g => groepNaam(g.g).toLowerCase()) : [];
    const e = c.effect;
    return sec("Wie speelt er mee?", `
        <div class="orgteller"><b>${nu.actief} van ${nu.leden}</b><span>${nu.leden === 1 ? "speler" : "spelers"} actief deze week</span></div>
        <ol class="orgweken">${c.weken.map((w, i) => `<li${i === c.weken.length - 1 ? ' class="nu"' : ""}><span class="ow-n">${w.actief}</span>
          <span class="ow-kolom" aria-hidden="true"><i class="leden" style="height:${100 * w.leden / max}%"></i><i style="height:${100 * w.actief / max}%"></i></span>
          <small>${i === c.weken.length - 1 ? "nu" : datum(w.van, { month: "numeric" }).replace("-", "/")}</small></li>`).join("")}</ol>
        <p class="fine">Actieve spelers per week. De lichte balk is het aantal leden.</p>`, "orgActief")
      + sec("Kennis per soortgroep", `${zicht.length ? `
        ${laag.length ? `<p>Het meest te winnen bij <b>${laag.join("</b> en <b>")}</b>.</p>` : ""}
        <p class="fine">‘Goed’ is: gevonden binnen vijf pogingen, ook als daarvoor alle waarnemingen open moesten. Elke soort telt even zwaar mee. Onder elke balk staat na hoeveel waarnemingen het gemiddeld lukte.</p>
        <ul class="orggroepen">${zicht.map(g => `<li><span class="og-n">${groepNaam(g.g)}<small>${g.van !== undefined ? `${g.soorten} van ${g.van} ${g.van === 1 ? "soort" : "soorten"}` : spelers(g.spelers)}</small></span>
          <span class="og-mid"><span class="orgbalk" aria-hidden="true"><i style="width:${g.goed}%"></i></span>${g.wn !== undefined ? `<small>na ${getal(g.wn)} waarnemingen</small>` : ""}</span><b>${g.goed}%<span class="sr"> goed</span></b></li>`).join("")}</ul>` : ""}
        ${telt.length < zicht.length ? `<p class="fine">Van ${zicht.filter(g => !genoeg(g)).map(g => groepNaam(g.g).toLowerCase()).join(" en ")} is nog niet de helft van de soorten gespeeld. De score zegt dan weinig over de hele groep.</p>` : ""}
        ${weinig.length ? `<p class="fine">${zicht.length ? `Nog te weinig spelers: ${weinig.join(", ").toLowerCase()}.` : "Nog te weinig spelers voor cijfers."} Een score verschijnt pas vanaf ${c.drempel} spelers, zodat niemand te herkennen is.</p>` : !zicht.length ? `<p class="fine">Hier verschijnen scores zodra er een hele week gespeeld is.</p>` : ""}
        ${zicht.length ? `<p class="fine">Dagcasus en oefenen, laatste acht weken tot en met ${datum(c.tot)}.</p>` : ""}`, "orgKennis")
      + (e ? sec("Helpt het focusthema?", e.na !== undefined ? `
        <div class="orgeffect"><div><b>${e.voor}%</b><span>goed ervoor<br>${spelers(e.spelers_voor)}</span></div><i aria-hidden="true">→</i><div><b>${e.na}%</b><span>goed vanaf ${datum(e.van)}<br>${spelers(e.spelers_na)}</span></div></div>
        <p class="fine">${esc(e.naam)} bij het oefenen. Een casus telt alleen de eerste keer dat iemand hem speelt, zodat onthouden antwoorden niet meetellen. Een aanwijzing, geen bewijs: het zijn weinig spelers, en niet precies dezelfde casussen.</p>`
        : `<p class="fine">Hier zie je straks ${esc(e.naam.toLowerCase())} vóór en tijdens het thema, zodra in beide periodes minstens ${c.drempel} spelers een casus oefenden die ze nog niet kenden.</p>`, "orgEffect") : "")
      + (c.kaart && c.weken.length > 1 ? sec("Voor het teamoverleg", `<div class="orgkaart" id="orgKaart">${kaartTekst(c).split("\n").map((r, i) => i ? `<p>${esc(r)}</p>` : `<h4>${esc(r)}</h4>`).join("")}</div>
        <div class="actions"><button class="btn line" type="button" id="orgDeel">${kanDelen() ? "Deel" : "Kopieer"}</button></div><span class="msg" id="orgMsg" aria-live="polite"></span>`) : "")
      + (Rapport.blok(c) ? sec("Kwartaalrapport", Rapport.blok(c), "orgRapportSec") : "");
  }
  const kanDelen = () => !!navigator.share && matchMedia("(pointer: coarse)").matches;
  function kaartTekst(c){
    const k = c.kaart, f = k.focus, s = k.soort && BY_ID.get(k.soort);
    return [`Onze week in Vestigia, ${datum(k.van)} t/m ${datum(plusDag(k.van, 6))}`,
      `${k.actief} van de ${spelers(k.leden)} deden mee.`,
      f && `Focusthema ${f.naam.toLowerCase()}: samen ${f.teller} ${f.teller === 1 ? "casus" : "casussen"} geoefend.`,
      k.lastig && `Lastigste soortgroep van de laatste acht weken: ${groepNaam(k.lastig.g).toLowerCase()} (${k.lastig.goed}% goed).`,
      s && `Soort om over te praten: ${s.n.toLowerCase()}. Waaraan herken je die in het veld?`].filter(Boolean).join("\n");
  }
  function instelBlok(d){
    const s = d.schakelaars, anders = aangepast(d);
    return sec("Hoe spelen jullie?", `<p class="fine">Een wijziging geldt meteen voor iedereen bij ${esc(d.naam)}.</p>
        <div class="orgstanden" role="radiogroup" aria-label="Stand">${STANDEN.map(([id, naam, uitleg]) =>
          `<button type="button" role="radio" class="orgstand" data-stand="${id}" aria-checked="${d.stand === id}"><b>${naam}</b><span>${uitleg}</span></button>`).join("")}</div>`)
      + sec("Focusthema", thema() ? `<p><b>${esc(thema().naam)}</b>, tot en met ${laatsteDag(thema())}.</p>
          <p class="fine">Daarna kun je een nieuw thema kiezen. Hetzelfde thema kan pas na vier weken weer.</p>
          <div class="actions"><button class="btn line" type="button" id="orgStop">Stop eerder</button></div>`
        : `<p class="fine">Een thema komt bij het oefenen vaker langs, met een teller voor de hele groep. Daarna rust het vier weken. De dagcasus blijft voor iedereen gelijk.</p>
          <select class="orgkies" id="orgThema" aria-label="Focusthema"><option value="">Kies een thema</option>${(themas || []).map(t => `<option value="${esc(t.thema)}"${t.vanaf ? " disabled" : kies.thema === t.thema ? " selected" : ""}>${esc(t.naam)}${t.vanaf ? ` (weer vanaf ${datum(t.vanaf)})` : ""}</option>`).join("")}</select>
          <div class="dexfilters orgduur" role="group" aria-label="Hoe lang">${[1, 2].map(n => `<button type="button" class="chipbtn" data-weken="${n}" aria-pressed="${kies.weken === n}">${n} ${n === 1 ? "week" : "weken"}</button>`).join("")}</div>
          <div class="actions"><button class="btn" type="button" id="orgStart"${kies.thema ? "" : " disabled"}>Start thema</button></div>`)
      /* de losse knoppen achter ‘Meer’: de meeste managers hebben genoeg aan een stand */
      + `<button type="button" class="orgmeer" id="orgMeer" aria-expanded="${meer}"><span>Meer${anders ? `<small>${anders} ${anders === 1 ? "knop wijkt" : "knoppen wijken"} af van de stand</small>` : ""}</span><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l5 5 5-5"/></svg></button>`
      + (meer ? sec("Losse knoppen", `<p class="fine">Wijk hier af van de stand. Kies je een andere stand, dan gaan de knoppen daarin mee, behalve de openbare ranglijst.</p>
        <div class="orgknoppen">${KNOPPEN.map(([id, naam, uitleg]) => { const dicht = (id === "weekprijzen" || id === "openbaar") && !s.ranglijst;
          return `<button type="button" role="switch" data-knop="${id}" aria-checked="${!dicht && aan(id)}"${dicht ? " disabled" : ""}><span>${naam}<small>${dicht ? "Hoort bij de ranglijst, en die staat uit." : uitleg}</small></span><i class="schakel" aria-hidden="true"><b></b></i></button>`; }).join("")}</div>`, "orgLos") : "");
  }
  function teken(){
    const d = data(); if (!d) return;
    const tabs = [mag("cijfers_zien") && ["overzicht", "Overzicht"], mag("uitnodigen") && ["leden", `Leden${d.aanvragen ? ` (${d.aanvragen})` : ""}`], mag("instellingen") && ["instellen", "Instellen"], ["samen", "Samen"]].filter(Boolean);
    if (!tabs.some(t => t[0] === tabNu)) tabNu = tabs[0][0];
    $("orgH").innerHTML = `${Rapport.logo(d) ? `<img class="orglogo" src="${Rapport.logo(d)}" alt="">` : ""}<span>${esc(d.naam)}</span>`;
    $("orgSub").textContent = `Jullie spelen in de stand ${STANDEN.find(s => s[0] === d.stand)[1]}.`;
    $("orgBody").innerHTML = (demo ? `<p class="duelvoorbeeld"><b>Voorbeeld.</b> Verzonnen organisatie en cijfers; er wordt niets opgeslagen.</p>` : "")
      + (tabs.length > 1 ? `<div class="dexfilters" id="orgTabs">${tabs.map(([k, l]) => `<button type="button" class="chipbtn" data-t="${k}" aria-pressed="${tabNu === k}">${l}</button>`).join("")}</div>` : "")
      + (tabNu === "overzicht" ? overzichtBlok(cijfers) : tabNu === "leden" ? Nodig.leden() : tabNu === "instellen" ? instelBlok(d) : focusBlok() + nodigBlok(d) + openbaarBlok(d) + wieZiet(d) + wegBlok(d));
    if (tabNu === "leden") Nodig.bindLeden(() => { if (VIEW === "org" && tabNu === "leden") teken(); });
    if ($("orgNodig")) $("orgNodig").onclick = nodigUit;
    if ($("orgWeg")) $("orgWeg").onclick = () => Nodig.verlaten($("orgWeg"));
    $("orgBody").querySelectorAll("[data-t]").forEach(b => b.onclick = () => { tabNu = b.dataset.t; meer = false; teken(); laad(); const n = $("orgBody").querySelector(`[data-t="${tabNu}"]`); if (n) n.focus({ preventScroll: true }); });
    $("orgBody").querySelectorAll("[data-stand]").forEach(b => b.onclick = () => {
      const st = b.dataset.stand, door = () => zet("organisatie_instellen", { p_stand: st }, `[data-stand="${st}"]`);
      if (st === data().stand) return;
      st === "rustig" ? rustigVraag(door, b) : door();
    });
    $("orgBody").querySelectorAll("[data-knop]").forEach(b => b.onclick = () => zet("organisatie_instellen", { p_schakelaars: { [b.dataset.knop]: !aan(b.dataset.knop) } }, `[data-knop="${b.dataset.knop}"]`));
    if ($("orgMeer")) $("orgMeer").onclick = () => { meer = !meer; teken(); $("orgMeer").focus({ preventScroll: true }); };
    if ($("orgThema")) $("orgThema").onchange = e => { kies.thema = e.target.value; $("orgStart").disabled = !kies.thema; };
    $("orgBody").querySelectorAll("[data-weken]").forEach(b => b.onclick = () => { kies.weken = +b.dataset.weken; $("orgBody").querySelectorAll("[data-weken]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
    if ($("orgStart")) $("orgStart").onclick = () => zet("organisatie_focus_zet", { p_thema: kies.thema, p_weken: kies.weken }, "#orgStop");
    if ($("orgStop")) $("orgStop").onclick = () => zet("organisatie_focus_zet", { p_thema: null }, "#orgThema");
    if ($("orgOpenbaar")) $("orgOpenbaar").onclick = () => zet("organisatie_openbaar_zet", { p_aan: !openbaar() }, "#orgOpenbaar", openbaar() ? "Je staat niet meer op de openbare ranglijst." : "Je staat nu ook op de openbare ranglijst.");
    if ($("orgOefen")) $("orgOefen").onclick = () => startFree({ g: null, nieuw: false });
    Rapport.bind($("orgBody"));
    if ($("orgDeel")) $("orgDeel").onclick = async () => {
      const tekst = kaartTekst(cijfers);
      if (kanDelen()) return navigator.share({ text: tekst }).catch(() => {});
      try { await navigator.clipboard.writeText(tekst); $("orgMsg").textContent = "Gekopieerd."; } catch(e){ $("orgMsg").textContent = "Kopiëren lukte niet. Selecteer de tekst en kopieer hem zelf."; }
    };
  }
  /* Rustig haalt weg wat het samen spelen draagt: eerst even laten nadenken (Tom, 24 december) */
  function rustigVraag(door, terug){
    const nu = STANDEN.find(s => s[0] === data().stand)[1], pop = $("leaguePop"), dicht = () => { pop.hidden = true; pop.onclick = null; document.removeEventListener("keydown", esc_); terug.focus({ preventScroll: true }); };
    const esc_ = e => { if (e.key === "Escape") dicht(); };
    $("leaguePopBody").innerHTML = `<div class="top"><h2 id="leaguePopH">Weet je het zeker?</h2></div>
      <p>In Rustig verdwijnen de <b>ranglijst, leagues, duels en prijzen</b>. Dat zijn vaak de onderdelen waardoor collega’s elkaar uitdagen, het over de casus hebben en blijven spelen.</p>
      <p>Wat blijft: de dagcasus, het oefenen en het focusthema met de gezamenlijke teller.</p>
      <p class="fine">Stoort maar één onderdeel? Zet dan alleen die knop uit onder Meer. Niemand verliest punten of eikels, en je kunt altijd terug.</p>
      <div class="actions"><button class="btn" type="button" id="orgBlijf">Houd ${nu}</button><button class="btn line" type="button" id="orgToch">Toch Rustig</button></div>`;
    pop.hidden = false; pop.onclick = e => { if (e.target === pop) dicht(); }; document.addEventListener("keydown", esc_);
    $("orgBlijf").onclick = dicht; $("orgToch").onclick = () => { dicht(); door(); };
    $("orgBlijf").focus({ preventScroll: true });
  }
  async function zet(f, a, terug, klaar){
    if (bezig) return; bezig = true;
    try { const d = await rpc(f, a); bewaar(d); if (f === "organisatie_focus_zet"){ cijfers = null; themas = null; kies.thema = ""; } pas(); await laad(); toast(klaar || "Opgeslagen. Dit geldt nu voor iedereen."); }
    catch(e){ teken(); toast(e && e.offline ? "Geen verbinding. Er is niets veranderd." : (e && e.status < 500 && e.message) || "Opslaan lukte niet. Probeer het zo nog eens."); }
    finally { bezig = false; const el = $("orgBody").querySelector(terug); if (el) el.focus({ preventScroll: true }); }
  }
  async function laad(){
    if (tabNu === "overzicht" && mag("cijfers_zien")){
      try { cijfers = await rpc("organisatie_overzicht"); }
      catch(e){ if (!cijfers || cijfers.fout) cijfers = { fout: e && e.offline ? "Geen verbinding. Het overzicht komt terug zodra je weer internet hebt." : "Het overzicht laadt nu niet. Probeer het zo nog eens." }; }
      if (VIEW === "org" && tabNu === "overzicht") teken();
    } else if (tabNu === "leden" && mag("uitnodigen")){
      await Nodig.laadLeden();
      if (VIEW === "org" && tabNu === "leden") teken();
    } else if (tabNu === "instellen" && !themas){
      try { themas = await rpc("organisatie_themalijst"); } catch(e){ return; }
      if (VIEW === "org" && tabNu === "instellen") teken();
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
  /* een verzonnen logo: water, want ‘Voorbeek’ */
  const NEPLOGO = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NCA2NCI+PHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiByeD0iMTQiIGZpbGw9IiMxZjRlNzkiLz48cGF0aCBkPSJNMTQgMjBjOC03IDE2IDcgMjQgMCA1LTQgOS0zIDEyIDBNMTQgMzNjOC03IDE2IDcgMjQgMCA1LTQgOS0zIDEyIDBNMTQgNDZjOC03IDE2IDcgMjQgMCA1LTQgOS0zIDEyIDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI1IiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48Y2lyY2xlIGN4PSI0NiIgY3k9IjE0IiByPSI0IiBmaWxsPSIjZjJiMTM0Ii8+PC9zdmc+";
  function NEP(){
    if (nep) return nep;
    const klein = Q.get("klein") === "1", n = klein ? 3 : 12, ma = weekStartDay(todayIndex()), dag = i => new Date(START + i * DAY).toISOString().slice(0, 10);
    const sch = s => Object.fromEntries(KNOPPEN.map((k, i) => [k[0], !!STAND[s][i]])), stand = STAND[Q.get("stand")] ? Q.get("stand") : "standaard";
    const lijst = [["vleermuizen", "Vleermuizen"], ["marterachtigen", "Marterachtigen"], ["amfibieen", "Amfibieën"], ["roofvogels", "Roofvogels"]].map(([thema, naam]) => ({ thema, naam }));
    const maakThema = (t, w) => t && { thema: t.thema, naam: t.naam, soorten: ZOEKGROEPEN.find(z => z.naam === t.naam).ids || TARGETS.filter(x => x.g === ZOEKGROEPEN.find(z => z.naam === t.naam).g).map(x => x.id), van: dag(ma - 7), eind: new Date(START + (ma + 7) * DAY - 36e5).toISOString(), doel: 5 * n * w, teller: klein ? 11 : 74 };
    nep = { org: { naam: "Adviesbureau De Voorbeek", logo: Q.get("zonder") === "logo" ? undefined : NEPLOGO, stand, schakelaars: sch(stand), rechten: Q.get("rol") === "speler" ? [] : ["uitnodigen", "cijfers_zien", "instellingen"], focus: Q.get("zonder") === "thema" ? undefined : maakThema(lijst[0], 2), openbaar: { aan: false, mag: false } } };
    const mag = o => { o.openbaar.mag = !!(o.schakelaars.openbaar && o.schakelaars.ranglijst); if (!o.openbaar.mag) o.openbaar.aan = false; return o; };
    if (Q.get("openbaar") === "1"){ nep.org.schakelaars.openbaar = true; mag(nep.org); }
    /* de ledenlijst van het voorbeeld */
    const overWeek = new Date(START + (todayIndex() + 6) * DAY + 12 * 36e5).toISOString();
    let nr = 100;
    const nepLeden = { leden: [{ nr: 1, mail: "a.devries@voorbeek.nl", weg: true }, { nr: 2, naam: "Boommarter", weg: true }, { nr: 3, naam: "Dassenburcht", jij: true, rechten: ["uitnodigen", "cijfers_zien", "instellingen"] },
        { nr: 4, mail: "m.bakker@voorbeek.nl", weg: true }, { nr: 5, naam: "Otterspoor", rechten: ["uitnodigen"], weg: true }, { nr: 6, mail: "s.jansen@voorbeek.nl", weg: true },
        /* evenveel leden als in het overzicht */
        { nr: 10, naam: "Veldmuisje", weg: true }, { nr: 11, naam: "Kerkuiltje", weg: true }, { nr: 12, naam: "Libelle12", weg: true }, { nr: 13, naam: "Ree", weg: true },
        { nr: 14, mail: "e.degroot@voorbeek.nl", weg: true }, { nr: 15, mail: "f.peters@voorbeek.nl", weg: true }],
      uitgenodigd: [{ nr: 7, mail: "j.visser@voorbeek.nl", tot: overWeek, verlopen: false }, { nr: 8, mail: "l.smit@voorbeek.nl", tot: overWeek, verlopen: true }], aanvragen: [{ nr: 9, mail: "k.mulder@voorbeek.nl", door: "Libelle12" }] };
    if (klein) nepLeden.leden = nepLeden.leden.slice(0, n);
    if (Q.get("rol") !== "speler") nep.org.aanvragen = 1; else nep.org.werkmail = "s•••@voorbeek.nl";
    /* de laatste volle kwartalen, als eerste maandag van het kwartaal; de nieuwste voorop */
    const eersteMa = (j, k) => { const t = new Date(Date.UTC(j, 3 * k, 1)); t.setUTCDate(1 + (8 - t.getUTCDay()) % 7); return t.toISOString().slice(0, 10); };
    const kwartalen = aantal => { const nu = dag(todayIndex()), uit = []; let j = +nu.slice(0, 4), k = Math.floor((+nu.slice(5, 7) - 1) / 3); if (eersteMa(j, k) > nu) k--; while (uit.length < aantal){ k--; if (k < 0){ k += 4; j--; } uit.push(eersteMa(j, k)); } return uit; };
    const nepRapport = van => {
      const act = klein ? [3, 3, 2, 3, 3, 2, 2, 3, 1, 2, 3, 2, 3] : [12, 11, 11, 10, 8, 9, 7, 9, 10, 9, 11, 10, 9], som = act.reduce((x, y) => x + y, 0);
      return { van, tot: plusDag(van, 90), indeling: 3, leden: n, drempel: 5, gemiddeld: Math.round(som / 13), casussen: klein ? null : 1286, goed: klein ? null : 79, gemaakt: dag(todayIndex()),
        weken: act.map((x, i) => ({ van: plusDag(van, 7 * i), actief: x, leden: n })),
        groepen: klein ? [] : [{ g: "ZV", spelers: 9, goed: 51, soorten: 12, van: 14 }, { g: "V", spelers: 9, goed: 54, soorten: 11, van: 14 }, { g: "Z", spelers: 12, goed: 74, soorten: 37, van: 40 }, { g: "A", spelers: 10, goed: 70, soorten: 15, van: 16 }, { g: "B", spelers: 12, goed: 79, soorten: 52, van: 60 }, { g: "R", spelers: 8, goed: 82, soorten: 7, van: 7 }],
        themas: klein ? [{ naam: "Vleermuizen", van: plusDag(van, 21), tot: plusDag(van, 34) }] : [{ naam: "Vleermuizen", van: plusDag(van, 21), tot: plusDag(van, 34), teller: 143, voor: 58, na: 71, spelers_voor: 9, spelers_na: 10 }, { naam: "Amfibieën", van: plusDag(van, 56), tot: plusDag(van, 69), teller: 118, voor: 66, na: 73, spelers_voor: 8, spelers_na: 9 }],
        leerwinst: klein ? null : { voor: 54, na: 66, spelers: 9 } };
    };
    nep.rpc = async (f, a) => {
      if (f === "organisatie_collega_link") return { code: "VLEERMU2ZN", tot: overWeek };
      if (f === "organisatie_ledenlijst") return JSON.parse(JSON.stringify(nepLeden));
      if (f === "organisatie_uitnodiging_weg"){ nepLeden.uitgenodigd = nepLeden.uitgenodigd.filter(x => x.nr !== a.p_nr); return nep.rpc("organisatie_ledenlijst"); }
      if (f === "organisatie_lid_weg"){ nepLeden.leden = nepLeden.leden.filter(x => x.nr !== a.p_nr); return nep.rpc("organisatie_ledenlijst"); }
      if (f === "organisatie_besluit"){ const x = nepLeden.aanvragen.find(x => x.nr === a.p_nr); nepLeden.aanvragen = []; if (a.p_ja && x) nepLeden.leden.push({ nr: ++nr, mail: x.mail, weg: true }); return Object.assign(await nep.rpc("organisatie_ledenlijst"), { uitkomst: x ? "ok" : "al" }); }
      if (f === "organisatie_nodig_uit") return a.p_mails.map(m => { const mail = m.toLowerCase();
        if (!Inlog.mail.GELDIG.test(mail)) return { mail, reden: "ongeldig" }; if (nepLeden.leden.some(x => x.mail === mail)) return { mail, reden: "lid" }; if (nepLeden.aanvragen.some(x => x.mail === mail)) return { mail, reden: "aanvraag" };
        nepLeden.uitgenodigd = nepLeden.uitgenodigd.filter(x => x.mail !== mail).concat({ nr: ++nr, mail, tot: overWeek, verlopen: false }); return { mail, code: "VLEERMU2ZN", tot: overWeek }; });
      if (f === "organisatie_verlaten") throw Object.assign(new Error("In het voorbeeld kun je niet weg."), { status: 400 });
      const o = JSON.parse(JSON.stringify(nep.org));
      if (f === "organisatie_themalijst") return lijst;
      if (f === "organisatie_ranglijst") return stand === "rustig" ? [] : [["Dassenburcht", 24], ["Veldmuisje", 21], ["Jij", 19], ["Kerkuiltje", 19], ["Boommarter", 15], ["Libelle12", 11], ["Otterspoor", 8], ["Ree", 3]].slice(0, n).map(x => ({ name: x[0], points: x[1] * (a.p_soort === "maand" ? 3 : 1) }));
      if (f === "organisatie_openbaar_zet"){ o.openbaar.aan = a.p_aan; return o; }
      if (f === "organisatie_instellen"){ if (a.p_stand){ const op = o.schakelaars.openbaar; o.stand = a.p_stand; o.schakelaars = sch(a.p_stand); o.schakelaars.openbaar = op; } Object.assign(o.schakelaars, a.p_schakelaars || {}); mag(o); }
      if (f === "organisatie_focus_zet"){ if (o.focus && !a.p_thema) lijst.find(t => t.thema === o.focus.thema).vanaf = dag(todayIndex() + 28); delete o.focus; const t = lijst.find(t => t.thema === a.p_thema); if (t) o.focus = Object.assign(maakThema(t, a.p_weken), { teller: 0, eind: new Date(START + (todayIndex() + 7 * a.p_weken) * DAY - 36e5).toISOString() }); }
      if (f === "organisatie_rapport") return nepRapport(a.p_van);
      if (f !== "organisatie_overzicht") return o;
      const act = klein ? [2, 3, 3, 2] : [11, 12, 11, 8, 9, 7, 10, 11, 9];
      const leden = nepLeden.leden.length, wel = x => Math.min(x, leden);
      return { leden, drempel: 5, rapporten: Q.get("zonder") === "rapport" ? [] : kwartalen(2), rapport_vanaf: "2027-04-05", tot: dag(ma - 1), weken: act.map((x, i) => ({ van: dag(ma - 7 * (act.length - 1 - i)), actief: wel(x), leden })),
        groepen: klein ? [{ g: "ZV" }, { g: "Z" }, { g: "B" }, { g: "A" }] : [{ g: "F", spelers: 5, goed: 40, wn: 4.3, soorten: 3, van: 9 }, { g: "ZV", spelers: 8, goed: 49, wn: 4.1, soorten: 10, van: 14 }, { g: "V", spelers: 8, goed: 52, wn: 3.8, soorten: 9, van: 14 }, { g: "A", spelers: 9, goed: 71, wn: 3, soorten: 13, van: 16 }, { g: "Z", spelers: 12, goed: 72, wn: 3.1, soorten: 31, van: 40 }, { g: "B", spelers: 12, goed: 78, wn: 2.6, soorten: 44, van: 60 }, { g: "R", spelers: 7, goed: 81, wn: 2.4, soorten: 6, van: 7 }, { g: "L" }, { g: "K" }],
        kaart: { van: dag(ma - 7), actief: wel(klein ? 3 : 11), leden, lastig: klein ? null : { g: "ZV", goed: 49 }, focus: { naam: "Vleermuizen", teller: klein ? 6 : 51 }, soort: daily(todayIndex() - 7).id },
        effect: o.focus && !klein ? { naam: o.focus.naam, van: dag(ma - 7), voor: 58, na: 71, spelers_voor: 9, spelers_na: 10 } : o.focus ? { naam: o.focus.naam, van: dag(ma - 7) } : null };
    };
    return nep;
  }
  return { aanstaan, demo, rpc, groepNaam, genoeg, zetData, telAanvragen, nodigUit, start, haal, data, aan, openbaar, ranglijst, focus, toon, pas, dagkaart };
})();
