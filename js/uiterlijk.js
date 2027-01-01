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
        try { history.scrollRestoration = "manual"; } catch(e){}     // het nieuwe uiterlijk begint bovenaan, niet op de oude scrollplek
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
  let reeksOud = null, getekend = null;     // rij 130: reeksOud = het getal dat blijft staan tot het vlammetje opvlamt
  function tekenReeks(){
    try {
      const s = playStreak(store.get());
      if (reeksOud !== null) s.cur = Math.min(s.cur, reeksOud);
      reeks.hidden = false;
      if (getekend !== s.cur){ reeks.innerHTML = `${VLAM}<b>${s.cur}</b>`; getekend = s.cur; }     // alleen bij een ander getal, anders begint de animatie opnieuw
      reeks.classList.toggle("uit", s.cur === 0);
      reeks.title = `Reeks: ${s.cur} ${s.cur === 1 ? "dag" : "dagen"} op rij gespeeld` + (s.best > s.cur ? ` (record ${s.best})` : "");
      reeks.setAttribute("aria-label", reeks.title);
    } catch(e){ reeks.hidden = true; }
  }
  /* rij 130: je reeks groeit. reeksVast() houdt het oude getal vast tijdens het schuiven naar de uitslag; reeksGroei() laat het
     vlammetje opvlammen en zet het nieuwe getal neer. Groeide de reeks niet (tweede modus op dezelfde dag), dan gebeurt er niets. */
  let vlamKlok = 0;
  function reeksVast(){ if (getekend === null) return; reeksOud = getekend; clearTimeout(vlamKlok); vlamKlok = setTimeout(() => { reeksOud = null; tekenReeks(); }, 130 * 1000); }
  async function reeksGroei(){
    if (reeksOud === null) return;
    const oud = reeksOud; clearTimeout(vlamKlok); reeksOud = null; tekenReeks();
    if (getekend <= oud || reeks.hidden) return;
    reeks.classList.remove("groeit"); void reeks.offsetWidth; reeks.classList.add("groeit");
    vlamKlok = setTimeout(() => reeks.classList.remove("groeit"), 1500);
    await new Promise(r => setTimeout(r, 1000));
  }
  /* ── plaatteller (rij 228): vierde chip in de kop, met een mini-ring en je aantal platen; tik = naar het Vestiarium ── */
  const platen = document.createElement("button");
  platen.type = "button"; platen.className = "nw-platen"; platen.id = "nwPlaten"; platen.hidden = true;
  platen.onclick = () => { try { showDex(); } catch(e){} };
  $("eikelBtn").after(platen);
  const OOG = `<svg class="nw-oog" aria-hidden="true" viewBox="0 0 22 22" width="11" height="11" fill="currentColor"><ellipse cx="11" cy="14" rx="4.2" ry="3.6"/><ellipse cx="5.5" cy="8.6" rx="1.7" ry="2.2"/><ellipse cx="9" cy="5.6" rx="1.7" ry="2.3"/><ellipse cx="13" cy="5.6" rx="1.7" ry="2.3"/><ellipse cx="16.5" cy="8.6" rx="1.7" ry="2.2"/></svg>`;
  const STER = `<svg class="nw-oog" viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12 3.5l2.3 4.9 5.2.6-3.9 3.6 1.1 5.2L12 15.2l-4.7 2.6 1.1-5.2L4.5 9l5.2-.6z"/></svg>`;
  function tekenPlaten(){
    try {
      const dex = store.get().dex || {};
      const n = DEX.filter(t => dex[t.id] && dex[t.id].w > 0).length, tot = DEX.length;
      platen.hidden = false;
      platen.style.setProperty("--nw-pct", Math.round(100 * n / Math.max(1, tot)));
      platen.innerHTML = `<span class="nw-ring" aria-hidden="true">${OOG}</span><b>${n}<span class="nw-tot">/${tot}</span></b>`;
      kleurRing();
      /* rij 222: alles gedetermineerd, dan telt dit knopje je randen. Komen er soorten bij, dan telt het eerst weer de platen. */
      const m = n === tot && typeof Meester !== "undefined" ? Meester.doel() : null;
      platen.classList.toggle("rand", !!m);
      if (m){
        platen.style.setProperty("--nw-pct", Math.round(100 * m.aantal / m.van)); platen.style.setProperty("--nw-rand", `var(--m-${m.n})`);
        platen.innerHTML = `<span class="nw-ring" aria-hidden="true">${STER}</span><b>${m.aantal}<span class="nw-tot">/${tot}</span></b>`;
        const tekst = `Alle ${tot} platen gedetermineerd. ${m.aantal} van ${tot} met minstens ${m.naam}`.replace("minstens goud", "goud");
        platen.setAttribute("aria-label", `${tekst}. Naar het ${NAAM.vestiarium}`); platen.title = tekst;
        return;
      }
      platen.setAttribute("aria-label", `${n} van ${tot} platen gedetermineerd. Naar het ${NAAM.vestiarium}`);
      platen.title = `${n} van ${tot} platen gedetermineerd`;
    } catch(e){ platen.hidden = true; }
  }
  /* rij 316: het ringetje loopt in 40 seconden langs de kleuren van de diergroepen, in 8 stapjes per seconde. Een vloeiende
     css-animatie liet de browser bij elk beeldje rekenen; aan deze stapjes zie je geen sprongen. ‘Minder beweging’: stil en groen. */
  const GROEPKLEUR = "ZRAFBVLK", PER_GROEP = 40, stil = matchMedia("(prefers-reduced-motion: reduce)");
  let stap = 0;
  function kleurRing(){
    const ring = platen.querySelector(".nw-ring"); if (!ring) return;   // bij ‘minder beweging’ wint de css (groen)
    const i = Math.floor(stap / PER_GROEP), deel = (stap % PER_GROEP) / PER_GROEP * 100;
    ring.style.setProperty("--nw-kl", `color-mix(in srgb, var(--g-${GROEPKLEUR[(i + 1) % GROEPKLEUR.length]}) ${deel}%, var(--g-${GROEPKLEUR[i]}))`);
  }
  setInterval(() => { if (document.hidden || stil.matches) return; stap = (stap + 1) % (GROEPKLEUR.length * PER_GROEP); kleurRing(); }, 125);
  /* past de kop niet op één regel (veel chips op een smalle telefoon, bijv. in december), dan worden eerst de chips compacter,
     daarna de naam iets kleiner en gaat pas als laatste het woord ‘Vestigia’ weg (het logo blijft; de knop heeft zijn eigen aria-label). */
  const bar = document.querySelector(".mh-bar");
  function pasKop(){
    if (!bar) return;
    html.classList.remove("nw-kopsmal", "nw-kopnaam", "nw-kopklein");
    if (bar.offsetHeight <= 52) return;
    html.classList.add("nw-kopsmal");            /* eerst: chips en menuknop compacter */
    if (bar.offsetHeight > 52) html.classList.add("nw-kopnaam");    /* dan: ‘Vestigia’ iets kleiner (1000+ eikels en 100+ dagen op rij) */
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
      $("dexView").classList.toggle("nw-leeg", +m[1] === 0);      /* de uitleg onder de titel staat er tot je eerste plaat */
      const sm = c.querySelector("small"); if (sm && !sm.dataset.nw){ sm.dataset.nw = "1"; sm.textContent = `van ${m[2]}`; c.setAttribute("aria-label", `${m[1]} van ${m[2]} gedetermineerd`); }
    }
    const fk = $("nwFilter"); if (fk){ fk.classList.toggle("aan", dexOnlyFound || !!dexRand); fk.setAttribute("aria-label", "Weergave van de platen" + (dexOnlyFound ? ", alleen gedetermineerd staat aan" : "") + (dexRand ? `, filter op ${Meester.RANDNAAM[dexRand]} staat aan` : "")); }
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
  /* ‘alleen gedetermineerd’ en Groot/Compact achter één knop naast het zoekveld; de diergroep kies je met de balkjes erboven */
  (() => {
    const zoek = document.querySelector("#dexPlak .dexzoek"), weerg = $("dexWeerg"); if (!zoek || !weerg) return;
    const rij = document.createElement("div"); rij.className = "nw-zoekrij"; zoek.before(rij); rij.append(zoek);
    const k = document.createElement("button"); k.type = "button"; k.id = "nwFilter"; k.className = "nw-filter";
    k.setAttribute("aria-label", "Weergave van de platen"); k.setAttribute("aria-controls", "dexWeerg"); k.setAttribute("aria-expanded", "false");
    k.innerHTML = `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h16M6 11h10M9 16h4"/></svg>`;
    rij.append(k); weerg.hidden = true;
    k.onclick = () => { weerg.hidden = !weerg.hidden; k.setAttribute("aria-expanded", String(!weerg.hidden)); };
  })();
  /* de balk met zoeken en filters plakt onder de kop: hoogte van de kop doorgeven */
  const kop = $("masthead");
  const kopMaat = () => { if (kop) html.style.setProperty("--nw-kop", kop.offsetHeight + "px"); };
  if (kop && typeof ResizeObserver !== "undefined") new ResizeObserver(kopMaat).observe(kop);

  /* ── ranglijst: de uitleg achter een vraagteken, op het scherm alleen de stand ── */
  (() => {
    const h = $("rankH"), regel = $("rankRule"); if (!h || !regel) return;
    const uitleg = h.nextElementSibling, rij = document.createElement("div"), wolk = document.createElement("div");
    rij.className = "metvraag"; h.before(rij); rij.append(h);
    rij.insertAdjacentHTML("beforeend", `<button type="button" class="vraag" id="rankVraag" aria-expanded="false" aria-controls="rankUitleg" aria-label="Hoe werkt de ranglijst?">?</button>`);
    wolk.className = "vraagwolk"; wolk.id = "rankUitleg"; wolk.hidden = true;
    document.querySelector("#rankView .dexhead").after(wolk); wolk.append(uitleg, regel);
    $("rankVraag").onclick = () => { wolk.hidden = !wolk.hidden; $("rankVraag").setAttribute("aria-expanded", String(!wolk.hidden)); };
  })();

  /* ── ranglijst (fase 4): podium voor de top 3, op de heuvel van de speelkring. Ook bij een gedeelde plaats (rij 250), zolang plaats 1 t/m 3 samen precies drie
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
        /* de hoogtelijnen als gewone achtergrond (geen masker): dat kost een telefoon niets terwijl de vleugels bewegen */
        if (ja && !html.style.getPropertyValue("--nw-lijnen")){
          const groen = getComputedStyle(html).getPropertyValue("--bos").trim(), svg = d => `url("data:image/svg+xml,${encodeURIComponent(Spelen.heuvelLijnen().replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" stroke-opacity="${d}" `).replace("currentColor", groen))}")`;
          html.style.setProperty("--nw-lijnen", svg(.2)); html.style.setProperty("--nw-lijnen-d", svg(.6));
        }
        /* ‘6 van 7 dagcasussen gedetermineerd’ is lang voor een telefoon; overal kort */
        [...list.children].forEach(li => li.querySelectorAll(".who > span").forEach(x => { const m = /^(\d+ van \d+) dagcasus(sen)? gedetermineerd$/.exec(x.textContent.trim()); if (m){ x.title = x.textContent.trim(); x.textContent = m[1] + " goed"; } }));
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
  /* update 272 (opname van Tom, 23 dec 10:00): met het toetsenbord open schoof de iPhone de pagina én het zichtbare deel, en de balk
     liep daar een paar beelden achteraan. Daarom staat de pagina stil zolang je typt (html.nw-typt): de waarnemingen krijgen een
     eigen vast vak boven de balk en alleen dat vak scrolt. De pagina zelf verschuift niet, dus na het typen sta je waar je was. */
  const vast = () => getComputedStyle(det).position === "fixed";
  const KBKEY = "vestigia:toetsenbord";                       // hoogte van de vorige keer, per schermbreedte
  const kbOud = () => { try { const [b, h] = (localStorage.getItem(KBKEY) || "").split(":").map(Number); return b === innerWidth && h > 80 && h < innerHeight * .7 ? h : 0; } catch(e){ return 0; } };
  let opentTot = 0;                                           // het toetsenbord schuift omhoog: tot dan geldt de vorige hoogte
  const inVeld = () => document.activeElement === $("gInput");
  const kb = () => {
    if (innerWidth !== kbBreed){ kbBreed = innerWidth; kbHoog = innerHeight; }
    kbHoog = Math.max(kbHoog, innerHeight);
    const vv = window.visualViewport, top = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
    let h = vv && typt() ? Math.max(0, Math.round(innerHeight - vv.height - top)) : 0;
    const krap = inVeld() && kbHoog - innerHeight > 150 && matchMedia("(pointer: coarse)").matches;
    if (h > 80 && inVeld() && top < 2 && Date.now() > opentTot){ try { localStorage.setItem(KBKEY, innerWidth + ":" + h); } catch(e){} }
    if (!krap && Date.now() < opentTot && inVeld()) h = Math.max(h, kbOud());
    html.style.setProperty("--nw-kb", h + "px");
    html.style.setProperty("--nw-vt", (h > 80 ? top : 0) + "px");
    html.classList.toggle("nw-toetsenbord", h > 80 || krap);
    zetTypt((h > 80 || krap) && inVeld() && !layout.classList.contains("afgerond") && vast());
  };
  function zetTypt(aan){
    if (html.classList.contains("nw-typt") === aan) return;
    const veld = $("gameView");
    if (aan) veld.style.minHeight = veld.offsetHeight + "px";  // de pagina houdt haar hoogte, dus ook haar plek
    html.classList.toggle("nw-typt", aan);
    if (aan){ layout.scrollTop = 0; naarHint(false); } else veld.style.minHeight = "";
  }
  if (window.visualViewport){ visualViewport.addEventListener("resize", kb); visualViewport.addEventListener("scroll", kb); }
  addEventListener("resize", kb);
  ["focusin", "focusout"].forEach(e => document.addEventListener(e, () => setTimeout(kb, 60)));

  /* update 270: de nieuwste waarneming staat in beeld en de keuzelijst krijgt de ruimte tussen die waarneming en de balk */
  const nieuwste = () => [...document.querySelectorAll("#clues > li:not(.locked)")].pop();
  const vakTop = () => layout.getBoundingClientRect().top + parseFloat(getComputedStyle(layout).paddingTop);
  function naarHint(rustig){
    const li = nieuwste(); if (!li || !html.classList.contains("nw-typt")) return;
    const r = li.getBoundingClientRect(), dek = det.getBoundingClientRect().top;
    /* past alles vanaf het begin, met plek voor een paar soorten? Dan niet schuiven */
    const naar = r.bottom + layout.scrollTop <= dek - 150 ? 0 : layout.scrollTop + r.top - vakTop();
    if (Math.abs(naar - layout.scrollTop) > 2) layout.scrollTo({ top: naar, behavior: rustig && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" });
    lijstMaat();
  }
  function lijstMaat(){
    const li = nieuwste(); if (!li || !vast()) return;
    const typend = html.classList.contains("nw-typt"), top = typend ? vakTop() : $("masthead").getBoundingClientRect().bottom;
    const boven = det.getBoundingClientRect().top, vrij = boven - Math.max(li.getBoundingClientRect().bottom, top) - 8;
    /* te weinig plek (lange waarneming, klein scherm): dan gaat de lijst voor */
    html.style.setProperty("--nw-lijst", Math.round(vrij >= 132 ? Math.min(vrij, 400) : Math.max(132, Math.min(220, boven - top - 8))) + "px");
  }
  const veldIn = $("gInput");
  if (veldIn){
    /* Zelf de focus geven, zonder dat de iPhone de pagina verschuift; de balk staat dan al op de hoogte van de vorige keer */
    let tik = null;
    veldIn.addEventListener("touchstart", e => { tik = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    veldIn.addEventListener("touchend", e => {
      const p = e.changedTouches[0];
      if (!tik || inVeld() || veldIn.disabled || !vast() || Math.hypot(p.clientX - tik[0], p.clientY - tik[1]) > 10) return;
      e.preventDefault();
      if (kbOud()){ opentTot = Date.now() + 900; setTimeout(kb, 950); }
      veldIn.focus({ preventScroll: true });
      kb();
    });
    veldIn.addEventListener("click", () => naarHint(true));
    veldIn.addEventListener("input", lijstMaat);
    addEventListener("nieuwe-waarneming", () => naarHint(true));
    layout.addEventListener("scroll", () => { if (!$("gOpts").hidden) lijstMaat(); }, { passive: true });

    /* zolang je typt scrolt alleen het vak met waarnemingen of de keuzelijst; aan het eind daarvan mag de pagina niet meebewegen */
    let y0 = 0;
    document.addEventListener("touchstart", e => { y0 = e.touches[0].clientY; }, { passive: true });
    document.addEventListener("touchmove", e => {
      if (!html.classList.contains("nw-typt") || !e.cancelable || e.touches.length > 1) return;
      const doel = e.target.closest ? e.target : document.body, y = e.touches[0].clientY, d = y - y0; y0 = y;
      if (doel.closest(".misrij,.tablewrap")) return;
      const vak = doel.closest(".opts") || (doel.closest(".det") ? null : doel.closest(".layout"));
      if (!vak || (d > 0 && vak.scrollTop <= 0) || (d < 0 && vak.scrollTop + vak.clientHeight >= vak.scrollHeight - 1)) e.preventDefault();
    }, { passive: false });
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
  return { aan, tekenKaart, tekenReeks, reeksVast, reeksGroei, hoogtelijnen };
})();
