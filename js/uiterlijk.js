/* Vestigia – nieuw uiterlijk 2027 (planning/plan-grafische-opknapbeurt.md). Hoort bij css/nieuw.css.
   Doet alleen iets met html.nieuw (vanaf 1 januari 2027, of eerder met ?uiterlijk=nieuw). Zonder die klasse verandert
   dit bestand niets aan de pagina.
   Fase 2 – speelscherm:
     · reeks als chip in de kop (de vier tegels verdwijnen; eikels en avatar staan er al)
     · dagcasuskaart boven de waarnemingen: welke casus, de datum, klassiek/expert en een balkje met de waarnemingen
     · op de telefoon staat het invoerveld vast onderin boven de tabbalk zolang je speelt; bij een open toetsenbord
       schuift het mee omhoog en gaat de tabbalk even weg
   Review 174: in het Vestiarium staan de platen direct onder de voortgang (zie ‘onder’ hieronder) */
"use strict";
const Uiterlijk = (() => {
  const html = document.documentElement;
  const aan = () => html.classList.contains("nieuw");
  if (!aan()){
    /* Bleef de app openstaan over de jaarwisseling, dan zou hij het oude uiterlijk houden en speelde de Wrapped daarin, zonder
       de zin over het nieuwe jasje. Daarom herlaadt hij één keer, met de opening erbij. Niet midden in een casus of met een
       venster open; de pop-ups wachten zolang (window.__wisselUiterlijk, js/wachtrij.js). */
    const VANAF = Date.parse("2027-01-01T00:00:00+01:00"), AL = "vestigia:wissel";
    let mag = Date.now() < VANAF && !TERUG_NAAR_OUD;
    try { if (sessionStorage.getItem("vestigia:uiterlijk") || sessionStorage.getItem(AL)) mag = false; } catch(e){ mag = false; }
    if (mag){
      const kijk = terug => {
        if (Date.now() < VANAF) return;
        window.__wisselUiterlijk = true;
        if (document.visibilityState !== "visible" || typeof S === "undefined" || !S || Wachtrij.ietsOpen()) return;
        if (S.status === "playing" ? (S.guesses.length || S.revealed > 1 || S.mode === "duel" || $veld()) : !terug) return;
        try { sessionStorage.setItem(AL, "1"); sessionStorage.removeItem("vestigia:geopend"); } catch(e){ return; }
        location.reload();
      };
      const $veld = () => { const v = document.getElementById("gInput"); return !!(v && v.value); };
      document.addEventListener("visibilitychange", () => kijk(true));
      addEventListener("focus", () => kijk(true));
      setInterval(() => kijk(false), 20 * 1000);
    }
    return { aan };
  }
  const $ = id => document.getElementById(id);

  /* ── reeks-chip ── */
  const reeks = document.createElement("span");
  reeks.className = "nw-reeks"; reeks.id = "nwReeks"; reeks.hidden = true;
  $("eikelBtn").before(reeks);
  function tekenReeks(){
    try {
      const s = playStreak(store.get());
      reeks.hidden = false;
      reeks.innerHTML = `${VLAM}<b>${s.cur}</b>`;
      reeks.classList.toggle("uit", s.cur === 0);
      reeks.title = `Reeks: ${s.cur} ${s.cur === 1 ? "dag" : "dagen"} op rij gespeeld` + (s.best > s.cur ? ` (record ${s.best})` : "");
      reeks.setAttribute("aria-label", reeks.title);
    } catch(e){ reeks.hidden = true; }
  }
  /* ── plaatteller (rij 228): vierde chip in de kop, met een mini-ring en je aantal platen; tik = naar het Vestiarium ── */
  const platen = document.createElement("button");
  platen.type = "button"; platen.className = "nw-platen"; platen.id = "nwPlaten"; platen.hidden = true;
  platen.onclick = () => { try { showDex(); } catch(e){} };
  $("eikelBtn").after(platen);
  const OOG = `<svg class="nw-oog" aria-hidden="true" viewBox="0 0 22 22" width="11" height="11" fill="currentColor"><ellipse cx="11" cy="14" rx="4.2" ry="3.6"/><ellipse cx="5.5" cy="8.6" rx="1.7" ry="2.2"/><ellipse cx="9" cy="5.6" rx="1.7" ry="2.3"/><ellipse cx="13" cy="5.6" rx="1.7" ry="2.3"/><ellipse cx="16.5" cy="8.6" rx="1.7" ry="2.2"/></svg>`;
  function tekenPlaten(){
    try {
      const dex = store.get().dex || {};
      const n = DEX.filter(t => dex[t.id] && dex[t.id].w > 0).length, tot = DEX.length;
      platen.hidden = false;
      platen.style.setProperty("--nw-pct", Math.round(100 * n / Math.max(1, tot)));
      platen.innerHTML = `<span class="nw-ring" aria-hidden="true">${OOG}</span><b>${n}<span class="nw-tot">/${tot}</span></b>`;
      platen.setAttribute("aria-label", `${n} van ${tot} platen gedetermineerd. Naar het ${NAAM.vestiarium}`);
      platen.title = `${n} van ${tot} platen gedetermineerd`;
    } catch(e){ platen.hidden = true; }
  }
  /* past de kop niet op één regel (veel chips op een smalle telefoon, bijv. in december), dan worden eerst de chips compacter en
     gaat pas daarna het woord ‘Vestigia’ weg (het logo blijft; de knop heeft zijn eigen aria-label). */
  const bar = document.querySelector(".mh-bar");
  function pasKop(){
    if (!bar) return;
    html.classList.remove("nw-kopsmal", "nw-kopklein");
    if (bar.offsetHeight <= 52) return;
    html.classList.add("nw-kopsmal");            /* eerst: chips en menuknop compacter */
    if (bar.offsetHeight > 52) html.classList.add("nw-kopklein");   /* dan pas: ‘Vestigia’ weg, logo blijft */
  }
  if (bar){
    addEventListener("resize", pasKop);
    if (typeof MutationObserver !== "undefined") new MutationObserver(pasKop).observe(bar, { attributes: true, attributeFilter: ["hidden"], childList: true, characterData: true, subtree: true });
  }
  if (typeof renderTiles === "function"){
    const oud = renderTiles;
    window.renderTiles = function(){ const r = oud.apply(this, arguments); tekenReeks(); tekenPlaten(); pasKop(); return r; };
  }

  /* ── Vestiarium (fase 3): voortgangsring om het aantal, en elke plaat kent de kleur van zijn diergroep ── */
  function dexExtra(){
    const c = $("dexCount"); if (!c) return;
    const m = /(\d+)\D+(\d+)/.exec(c.textContent || "");
    if (m){
      c.style.setProperty("--nw-pct", Math.round(100 * (+m[1]) / Math.max(1, +m[2])));
      const sm = c.querySelector("small"); if (sm && !sm.dataset.nw){ sm.dataset.nw = "1"; sm.textContent = `van ${m[2]}`; c.setAttribute("aria-label", `${m[1]} van ${m[2]} gedetermineerd`); }
    }
    document.querySelectorAll("#dexGrid .plate .band").forEach(b => {
      const k = /var\(--g-(\w+)\)/.exec(b.getAttribute("style") || "");
      if (k) b.closest(".plate").style.setProperty("--gk", `var(--g-${k[1]})`);
    });
  }
  ["renderDex", "renderDexGrid"].forEach(n => {
    if (typeof window[n] !== "function") return;
    const oud = window[n];
    window[n] = function(){ const r = oud.apply(this, arguments); try { dexExtra(); } catch(e){} return r; };
  });
  /* review 174: de platen staan direct onder de voortgang; trofeeën, prestaties, veldweken, dwaalgasten en ‘meer apparaten’ komen
     eronder. De elementen worden echt verplaatst (niet alleen met CSS), zodat de tabvolgorde bij het beeld blijft passen. */
  (() => {
    const raster = $("dexGrid"); if (!raster) return;
    const onder = ["trofRij", "dexPrest", "dexVeldweken", "dexDwaal"].map($).filter(Boolean);
    const carry = document.querySelector("#dexView details.carry"); if (carry) onder.push(carry);
    raster.after(...onder);
    /* rij 174: snelkoppelingen onder de voortgang naar wat nu onder de platen staat. Een knop verschijnt alleen als
       het onderdeel zichtbaar is; trofeeën klappen bij het springen meteen open. */
    const kopje = document.querySelector("#dexView .dexhead"); if (!kopje) return;
    const doelen = [["trofRij", "Trofeeën"], ["dexPrest", "Prestaties"], ["dexVeldweken", "Veldweken"], ["dexDwaal", "Dwaalgasten"]]
      .map(([id, t]) => [$(id), t]).filter(([el]) => el);
    const snel = document.createElement("nav");
    snel.className = "nw-snel"; snel.id = "nwSnel"; snel.setAttribute("aria-label", "Spring naar");
    snel.innerHTML = `<span class="nw-snel-t" aria-hidden="true">Spring naar</span>` +
      doelen.map(([el, t]) => `<button type="button" class="nw-snel-k" data-doel="${el.id}">${t}</button>`).join("");
    kopje.after(snel);
    const bijwerken = () => {
      let n = 0;
      for (const [el] of doelen){ const k = snel.querySelector(`[data-doel="${el.id}"]`); k.hidden = el.hidden; if (!el.hidden) n++; }
      snel.hidden = n === 0;
    };
    bijwerken();
    const let_op = new MutationObserver(bijwerken);
    for (const [el] of doelen) let_op.observe(el, { attributes: true, attributeFilter: ["hidden"] });
    snel.addEventListener("click", e => {
      const k = e.target.closest(".nw-snel-k"); if (!k) return;
      const el = $(k.dataset.doel); if (!el || el.hidden) return;
      if (el.tagName === "DETAILS") el.open = true;
      const plak = $("dexPlak");
      if (plak) html.style.setProperty("--nw-plak", plak.offsetHeight + "px");
      const stil = matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: stil ? "auto" : "smooth", block: "start" });
      const focus = el.tagName === "DETAILS" ? el.querySelector("summary") : el.querySelector("h3");
      if (focus){ if (!focus.hasAttribute("tabindex") && focus.tagName !== "SUMMARY") focus.setAttribute("tabindex", "-1"); focus.focus({ preventScroll: true }); }
    });
  })();
  /* de balk met zoeken en filters plakt onder de kop: hoogte van de kop doorgeven */
  const kop = $("masthead");
  const kopMaat = () => { if (kop) html.style.setProperty("--nw-kop", kop.offsetHeight + "px"); };
  if (kop && typeof ResizeObserver !== "undefined") new ResizeObserver(kopMaat).observe(kop);

  /* ── ranglijst (fase 4): podium voor de top 3. Ook bij een gedeelde plaats (rij 250), zolang plaats 1 t/m 3 samen precies drie
     spelers zijn: 1-2-3, 1-1-3, 1-2-2 of 1-1-1. Bij één winnaar staat die in het midden, anders lopen de plaatsen van links
     naar rechts af. Zelfde plaats = zelfde hoogte. Delen meer spelers een plaats, dan blijft het de gewone lijst. ── */
  if (typeof podium === "function"){
    const oudPodium = podium;
    window.podium = function(list){
      const r = oudPodium.apply(this, arguments);
      try {
        const top = [...list.querySelectorAll(":scope > li.podium")], ja = top.length === 3;
        list.classList.toggle("nw-podium", ja);
        const plek = ja && list.querySelectorAll(":scope > li.podium.p1").length === 1 ? [2, 1, 3] : [1, 2, 3];
        top.forEach((li, i) => { for (const k of [1, 2, 3]) li.classList.toggle("nw-k" + k, ja && plek[i] === k); });
      } catch(e){}
      return r;
    };
  }

  /* ── dagcasuskaart ── */
  const kaart = document.createElement("section");
  kaart.className = "nw-held"; kaart.id = "nwHeld";
  kaart.innerHTML = `<div class="nw-topo" aria-hidden="true"></div>
    <div class="nw-held-in">
      <div class="nw-rij"><span id="nwSoort"></span><span id="nwDatum"></span></div>
      <h1 class="nw-vraag" id="nwVraag">Welke soort zoeken we?</h1>
      <div class="nw-modus"></div>
      <div class="nw-stappen" id="nwStappen"></div>
    </div>`;
  const layout = document.querySelector("#gameView main.layout");
  layout.before(kaart);
  kaart.querySelector(".nw-modus").append(document.querySelector(".modebar"));
  kaart.querySelector(".nw-topo").innerHTML = hoogtelijnen();

  const DATUM = (() => { try { return new Intl.DateTimeFormat("nl-NL", { timeZone: "Europe/Amsterdam", weekday: "long", day: "numeric", month: "short" }); } catch(e){ return null; } })();
  function tekenKaart(){
    if (typeof S === "undefined" || !S) return;
    const dag = S.mode === "daily";
    $("nwSoort").textContent = dag ? `Dagcasus #${S.caseNo}` : ($("fSeries").textContent || (S.mode === "duel" ? "Spelersduel" : "Oefencasus"));
    $("nwDatum").textContent = dag && DATUM ? DATUM.format(new Date()).replace(".", "") : "";
    $("nwVraag").textContent = S.status === "won" ? "Gedetermineerd!" : S.status === "lost" ? "Deze keer niet gevonden" : "Welke soort zoeken we?";
    const m = /(\d+)\s*van\s*(\d+)/.exec($("clueCount").textContent || "") || [0, 1, 5];
    const n = +m[1], max = +m[2];
    $("nwStappen").innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i < n ? "aan" : ""}"></i>`).join("") +
      `<span>${n} van ${max} waarnemingen</span>`;
    kaart.classList.toggle("duel", S.mode === "duel");
  }
  const kijk = new MutationObserver(() => tekenKaart());
  kijk.observe($("clueCount"), { childList: true, characterData: true, subtree: true });
  kijk.observe($("fSeries"), { childList: true, characterData: true, subtree: true });
  kijk.observe(layout, { attributes: true, attributeFilter: ["class"] });

  /* ── invoer vast onderin (telefoon) ── */
  const det = document.querySelector(".det");
  /* kortere tekst in het veld: de lange past niet naast de knop */
  if ($("gInput")) $("gInput").placeholder = "Soort of groep, bijv. uil";
  const zetMaat = () => {
    const tab = $("tabbar"); if (tab) html.style.setProperty("--nw-tab", tab.offsetHeight + "px");
    html.style.setProperty("--nw-dock", det.offsetHeight + "px");
  };
  if (typeof ResizeObserver !== "undefined"){ const ro = new ResizeObserver(zetMaat); ro.observe(det); if ($("tabbar")) ro.observe($("tabbar")); }
  addEventListener("resize", zetMaat);
  /* toetsenbord: op de iPhone blijft de pagina even hoog en schuift alleen het zichtbare deel; het verschil is het toetsenbord.
     Sommige browsers (o.a. een browser binnen een andere app) maken de pagina zelf lager (Tom, 22 dec: 390 × 343). Dan is er
     geen verschil: we vergelijken met de grootste hoogte bij deze breedte, zolang het invoerveld de focus heeft. */
  let kbBreed = innerWidth, kbHoog = innerHeight;
  /* update 270: alleen als je echt in een tekstveld staat. Bij het doorveren aan het eind van de pagina meldt de iPhone ook een
     verschil; dan sprong de balk omhoog en verdween de tabbalk, zonder dat er een toetsenbord was (opname van Tom, 23 dec). */
  const typt = () => { const a = document.activeElement; return !!a && a.matches("input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=range]),textarea,[contenteditable=true]"); };
  const kb = () => {
    if (innerWidth !== kbBreed){ kbBreed = innerWidth; kbHoog = innerHeight; }
    kbHoog = Math.max(kbHoog, innerHeight);
    const vv = window.visualViewport, h = vv && typt() ? Math.max(0, Math.round(innerHeight - vv.height - Math.max(0, vv.offsetTop))) : 0;
    const krap = document.activeElement === $("gInput") && kbHoog - innerHeight > 150 && matchMedia("(pointer: coarse)").matches;
    html.style.setProperty("--nw-kb", h + "px");
    html.classList.toggle("nw-toetsenbord", h > 80 || krap);
  };
  if (window.visualViewport){ visualViewport.addEventListener("resize", kb); visualViewport.addEventListener("scroll", kb); }
  addEventListener("resize", kb);
  ["focusin", "focusout"].forEach(e => document.addEventListener(e, () => setTimeout(kb, 60)));

  /* update 270: tik je op de vaste determineerbalk, dan schuift je nieuwste waarneming boven in beeld; de keuzelijst krijgt de
     ruimte tussen die waarneming en de balk, zodat je de hint blijft lezen terwijl je typt */
  const vast = () => getComputedStyle(det).position === "fixed";
  const nieuwste = () => [...document.querySelectorAll("#clues > li:not(.locked)")].pop();
  const zoneTop = () => { const vv = window.visualViewport, m = $("masthead"); return Math.max(vv ? vv.offsetTop : 0, m ? m.getBoundingClientRect().bottom : 0); };
  const lijstMaat = () => {
    const li = nieuwste(); if (!li || !vast()) return;
    const boven = det.getBoundingClientRect().top, onder = li.getBoundingClientRect().bottom, vrij = boven - Math.max(onder, zoneTop()) - 8;
    /* te weinig plek (lange waarneming, klein scherm): dan gaat de lijst voor */
    html.style.setProperty("--nw-lijst", Math.round(vrij >= 132 ? Math.min(vrij, 400) : Math.max(132, Math.min(220, boven - zoneTop() - 8))) + "px");
  };
  let naarNr = 0;
  function naarWaarneming(){
    if (!vast() || !S || S.status !== "playing") return;
    const nr = ++naarNr;
    /* het toetsenbord schuift in ±0,3 s omhoog en de iPhone schuift zelf ook: daarom twee keer kijken */
    [120, 420].forEach(ms => setTimeout(() => {
      const li = nieuwste(); if (nr !== naarNr || !li || document.activeElement !== $("gInput")) return;
      kb();
      const d = li.getBoundingClientRect().top - zoneTop() - 8;
      if (Math.abs(d) > 4) window.scrollBy({ top: d, behavior: "auto" });
      lijstMaat();
    }, ms));
  }
  if ($("gInput")){
    $("gInput").addEventListener("focus", naarWaarneming);
    $("gInput").addEventListener("click", naarWaarneming);
    $("gInput").addEventListener("input", lijstMaat);
    addEventListener("touchmove", e => { if (!e.target.closest || !e.target.closest(".det")) naarNr++; }, { passive: true });   // zelf scrollen gaat voor
    addEventListener("scroll", () => { if (!$("gOpts").hidden) lijstMaat(); }, { passive: true });
  }

  function hoogtelijnen(){
    let p = "";
    for (let k = 0; k < 13; k++){
      const r = 30 + k * 22; let d = "";
      for (let i = 0; i <= 360; i += 8){
        const a = i * Math.PI / 180, w = r * (1 + .18 * Math.sin(3 * a + k * .4) + .08 * Math.sin(7 * a + k));
        d += (i ? "L" : "M") + (260 + w * Math.cos(a) * 1.5).toFixed(1) + " " + (40 + w * Math.sin(a)).toFixed(1);
      }
      p += `<path d="${d}Z"/>`;
    }
    return `<svg viewBox="0 0 420 260" fill="none" stroke="#fff" stroke-width="1">${p}</svg>`;
  }

  addEventListener("load", () => { tekenReeks(); tekenKaart(); zetMaat(); kopMaat(); });
  return { aan, tekenKaart, tekenReeks };
})();
