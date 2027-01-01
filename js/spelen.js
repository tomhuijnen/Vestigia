/* Vestigia – tabbalk onderin, de speelkring en het oefenkader.
   De tabbalk heeft drie knoppen: Ranglijst · Spelen · Vestiarium. Spelen laat in een halve cirkel bolletjes
   opkomen: Dagcasus en Oefenen, en grijs de minispellen die nog komen. Wat erachter open stond, vervaagt.
   Oefenen begint altijd met alle soorten door elkaar. In het oefenscherm zelf staat een bruin kader waarin je
   een oefengroep kiest (update 79: zoogdieren · reptielen, amfibieën en vissen · vogels · insecten), of alleen soorten
   die nog niet in je Vestiarium staan. Update 117 (c): die keuze blijft bewaard (vestigia:oefenen), ook als je wegklikt,
   een casus afmaakt of de app opnieuw opent; via Spelen › Oefenen ga je verder met je laatste keuze.
   Hier staat ook de uitleg over tweelingsoorten. */
"use strict";

const Spelen = (() => {
  const KEY = "vestigia:oefenen", TWEELING = "vestigia:tweeling-uitleg";
  const lees = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch(e){ return {}; } };
  /* g: diergroep of null (alle), nieuw: alleen soorten die nog niet in je Vestiarium staan */
  function keuze(){ const k = lees(); return { g: oefengroep(k.g), nieuw: !!k.nieuw }; }      // update 79: oefengroepen
  function bewaar(k){ try { localStorage.setItem(KEY, JSON.stringify({ g: oefengroep(k.g), nieuw: !!k.nieuw })); } catch(e){} }
  function omschrijving(k){
    if (k.ids) return "de soorten die je het vaakst verwart";
    const og = oefengroep(k.g), groep = og ? OEFENGROEPEN[og].naam.toLowerCase() : null;
    if (k.nieuw) return groep ? `${groep} die je nog niet hebt` : "soorten die je nog niet hebt";
    return groep ? `alle ${groep}` : "alle soorten";
  }
  const gevonden = id => { const d = (store.get().dex || {})[id]; return !!(d && d.w > 0); };
  const nogOpen = g => TARGETS.filter(t => oefenbaar(t.id) && inOefengroep(t, oefengroep(g)) && !gevonden(t.id)).length;
  /* rij 286: alles uit deze keuze gevonden, en er wacht ook geen soort meer op zijn eerste dagcasus */
  const compleet = g => !TARGETS.some(t => inOefengroep(t, oefengroep(g)) && !gevonden(t.id));
  /* rij 286 (Tom, 25 december): de melding ‘je hebt alles al’ hooguit één keer per keuze; true = nu tonen */
  const GEMELD = "vestigia:oefenen-gemeld";
  function eersteMelding(g){
    let l = []; try { l = JSON.parse(localStorage.getItem(GEMELD)) || []; } catch(e){}
    const k = oefengroep(g) || "alle"; if (l.includes(k)) return false;
    try { localStorage.setItem(GEMELD, JSON.stringify(l.concat(k))); } catch(e){}
    return true;
  }
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- de speelkring ---------- */
  const IC = {
    /* update 21: net zo stevig als het spelersduel. Dagcasus: een kalenderblad met een pootafdruk erop.
       Oefenen: een verrekijker. Wit gevuld; de details in de donkere kleur van het bolletje (--bold). */
    dag: `<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24"><rect x="3" y="4.6" width="18" height="16.6" rx="3.2" fill="currentColor"/><path d="M3 9.4h18" stroke="var(--bold, #2f5a40)" stroke-width="1.3"/><rect x="6.6" y="2.4" width="2.4" height="4.6" rx="1.2" fill="currentColor" stroke="var(--bold, #2f5a40)" stroke-width="1.1"/><rect x="15" y="2.4" width="2.4" height="4.6" rx="1.2" fill="currentColor" stroke="var(--bold, #2f5a40)" stroke-width="1.1"/><g fill="var(--bold, #2f5a40)"><path d="M12 13.9c1.9 0 3.5 1.4 3.5 3 0 1.3-1 1.9-2 1.9-.6 0-1-.3-1.5-.3s-.9.3-1.5.3c-1 0-2-.6-2-1.9 0-1.6 1.6-3 3.5-3Z"/><ellipse cx="8.3" cy="13.4" rx="1.05" ry="1.35" transform="rotate(-20 8.3 13.4)"/><ellipse cx="10.6" cy="11.6" rx="1.05" ry="1.4"/><ellipse cx="13.4" cy="11.6" rx="1.05" ry="1.4"/><ellipse cx="15.7" cy="13.4" rx="1.05" ry="1.35" transform="rotate(20 15.7 13.4)"/></g></svg>`,
    oefen: `<svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24"><g fill="currentColor"><path d="M5.3 5.2c.3-1 1.1-1.6 2.1-1.6h1.5c1.1 0 2 .9 2 2v2.6h2.2V5.6c0-1.1.9-2 2-2h1.5c1 0 1.8.6 2.1 1.6l2.2 8.6-8.6 1.8L11 15.6l-8.6-1.8Z"/><circle cx="6.6" cy="16" r="4.6"/><circle cx="17.4" cy="16" r="4.6"/><rect x="9.6" y="11.6" width="4.8" height="4.4" rx="1"/></g><g fill="var(--bold, #6b4519)"><circle cx="6.6" cy="16" r="2.7"/><circle cx="17.4" cy="16" r="2.7"/></g><g fill="currentColor" opacity=".85"><circle cx="5.6" cy="15" r=".8"/><circle cx="16.4" cy="15" r=".8"/></g></svg>`,
    raadsel: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8.2 8.2a2.9 2.9 0 1 1 4 2.7c-.8.4-1.2 1-1.2 1.9v.6"/><circle cx="11" cy="16.6" r=".4" fill="currentColor"/></svg>`,
    soortenduel: `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="7" height="11" rx="1.5"/><rect x="12.5" y="5" width="7" height="11" rx="1.5"/><path d="M11 3v16" stroke-dasharray="1.5 2.5"/></svg>`,
    /* update 16: twee gekruiste zwaarden; het voorste zwaard heeft een rand in de kleur van het bolletje (--zwaardrand) */
    spelersduel: `<svg aria-hidden="true" width="30" height="30" viewBox="-16 -16 32 32" fill="currentColor"><g transform="rotate(-45)"><path d="M0-14.5L1.9-11V4.2h-3.8V-11Z"/><rect x="-5.6" y="4" width="11.2" height="2.4" rx="1.2"/><rect x="-1.2" y="6.4" width="2.4" height="5.2" rx=".8"/><circle cy="13.2" r="1.9"/></g><g transform="rotate(45)" stroke="var(--zwaardrand, #56344f)" stroke-width="1.6" paint-order="stroke" stroke-linejoin="round"><path d="M0-14.5L1.9-11V4.2h-3.8V-11Z"/><rect x="-5.6" y="4" width="11.2" height="2.4" rx="1.2"/><rect x="-1.2" y="6.4" width="2.4" height="5.2" rx=".8"/><circle cy="13.2" r="1.9"/></g></svg>`
  };
  /* van links naar rechts over de boog; de dagcasus staat bovenaan in het midden */
  const BELLEN = [
    { id: "raadsel", label: "Raadsel", later: true },
    { id: "oefen", label: "Oefenen", go: () => { if (typeof Herhaal !== "undefined" && Herhaal.kaartKlaar() && !openOefen()) kiesEerst(null, true); else startFree(keuze()); } },      // rij 65: is er vandaag een herhaalset, dan eerst die kaart (ook als hij af is: daar staat het maanddoel) · update 117 (c): je laatste keuze, niet weer alles
    { id: "dag", label: "Dagcasus", go: () => { goDaily(); window.scrollTo({ top: 0, behavior: "auto" }); } },
    /* update 16: aan vanaf 23 november (of eerder voor testers); tot dan grijs met ‘binnenkort’ en (update 34) de datum. Rechts naast de dagcasus. */
    { id: "spelersduel", label: "Spelersduel", datum: "23 nov", later: () => !(typeof Duel !== "undefined" && Duel.zichtbaar()), go: () => Duel.open(),
      sub: () => { const n = typeof Duel !== "undefined" ? Duel.aantal() : 0; return n ? `${n} voor jou` : ""; } },
    { id: "soortenduel", label: "Soortenduel", later: true }
  ];
  const heeft = id => id !== "spelersduel" || orgAan("duels") || Duel.zichtbaar();      // rij 190: duels uit bij je organisatie
  const isLater = b => typeof b.later === "function" ? b.later() : !!b.later;
  let terug = null, dicht = null;
  const isOpen = () => !$("speelKring").hidden && $("speelKring").classList.contains("open");
  function open(){
    clearTimeout(dicht);
    terug = document.activeElement;
    closeMenu(true);
    const knop = document.querySelector('#tabbar [data-tab="spelen"]'), ic = knop.querySelector(".ic").getBoundingClientRect();
    if (document.documentElement.classList.contains("nieuw")) tekenKeuze(ic); else tekenBoog(ic);
    $("kringBellen").querySelectorAll("[data-bel]").forEach(b => b.onclick = () => {
      const bel = BELLEN.find(x => x.id === b.dataset.bel);
      if (isLater(bel)){ toast(`${bel.label} komt binnenkort.`); return; }
      sluit(true); bel.go();
    });
    knop.setAttribute("aria-expanded", "true"); knop.classList.add("open");
    document.querySelectorAll("#masthead, #slimbar, .wrap").forEach(el => { el.inert = true; });
    $("speelKring").hidden = false;
    if (reduce()) $("speelKring").classList.add("open");
    else requestAnimationFrame(() => requestAnimationFrame(() => $("speelKring").classList.add("open")));
    $("kringBellen").querySelector('[data-bel="dag"]').focus({ preventScroll: true });
  }
  const dagGespeeld = () => { const st = store.get(), i = todayIndex(); return finished(st, i, false) || finished(st, i, true); };
  /* update 225 (Tom, 22 dec: rond houden, geen blokken): in het nieuwe uiterlijk groeit er een heuvel met hoogtelijnen uit de
     Spelen-knop, met daarop alleen de drie bolletjes die je echt kunt kiezen. Op de laptop komt hij van de onderrand van het venster. */
  let lijnen = "";
  function heuvelLijnen(){
    if (lijnen) return lijnen;
    for (let k = 0; k < 8; k++){
      const r = 62 + k * 28; let d = "";
      for (let i = 0; i < 360; i += 6){
        const a = i * Math.PI / 180, w = r * (1 + .05 * Math.sin(3 * a + k * .5) + .025 * Math.sin(7 * a + k));
        d += (i ? "L" : "M") + (300 + w * Math.cos(a)).toFixed(1) + " " + (300 + w * Math.sin(a)).toFixed(1);
      }
      lijnen += `<path d="${d}Z"/>`;
    }
    return lijnen = `<svg viewBox="0 0 600 600" fill="none" stroke="currentColor" stroke-width="1.3">${lijnen}</svg>`;
  }
  function tekenKeuze(ic){
    const n = typeof Duel !== "undefined" ? Duel.aantal() : 0, gespeeld = dagGespeeld();
    /* laptop: ‘Spelen’ staat bovenin, maar de heuvel komt ook daar van onderen (Tom, 22 dec): midden onder in het venster */
    const los = ic.top < innerHeight / 2, dwars = !los && innerHeight < 500 && innerWidth >= 560;
    const midden = los ? document.documentElement.clientWidth / 2 : ic.left + ic.width / 2, hoogte = los ? innerHeight + 16 : ic.top + ic.height / 2;
    /* plek van het midden van elk bolletje, gerekend vanaf het midden van de heuvel */
    const zij = Math.min(126, innerWidth / 2 - 58);
    const plek = los ? { oefen: [-168, -132], dag: [0, -208], spelersduel: [168, -132] }
      : dwars ? { oefen: [-150, -88], dag: [0, -120], spelersduel: [150, -88] }
      : { oefen: [-zij, -128], dag: [0, -206], spelersduel: [zij, -128] };
    /* rij 190: zonder duels twee bolletjes, dan naast elkaar in het midden */
    if (!heeft("spelersduel")){ const y = dwars ? -100 : -170; plek.oefen = [-76, y]; plek.dag = [76, y]; }
    const sub = { dag: gespeeld ? "gespeeld" : "nog te spelen", oefen: typeof Herhaal !== "undefined" && Herhaal.nog() ? `${Herhaal.nog()} herhalen` : "onbeperkt", spelersduel: n ? `${n} voor jou` : "tegen elkaar" };
    $("kringBellen").innerHTML = `<div class="heuvel${los ? " los" : ""}${dwars ? " dwars" : ""}" style="left:${midden}px;top:${hoogte}px">
      <div class="hv-vlak" aria-hidden="true">${heuvelLijnen()}</div>${["oefen", "dag", "spelersduel"].filter(heeft).map((id, k) => {
        const b = BELLEN.find(x => x.id === id), later = isLater(b), [x, y] = plek[id], onder = later ? "binnenkort" : sub[id];
        return `<button type="button" class="hv ${id}${later ? " later" : ""}" data-bel="${id}" style="--x:${x}px;--y:${y}px;--d:${id === "dag" ? 40 : 90}ms"${later ? ' aria-disabled="true"' : ""}>
          <span class="hv-bol">${IC[id]}${id === "dag" && gespeeld ? `<span class="hv-merk vink" aria-hidden="true">✓</span>` : id === "spelersduel" && n && !later ? `<span class="hv-merk" aria-hidden="true">${n}</span>` : ""}</span>
          <b>${esc(b.label)}</b>${onder ? `<small>${esc(onder)}</small>` : ""}</button>`; }).join("")}${los ? `<button type="button" class="hv-sluit" aria-label="Sluiten"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button>` : ""}</div>`;
    if (los) $("kringBellen").querySelector(".hv-sluit").onclick = () => sluit();
  }
  /* het oude uiterlijk: bolletjes in een halve cirkel */
  function tekenBoog(ic){
    /* het middelpunt van de boog ligt iets boven de knop, zodat ook de buitenste namen boven de tabbalk blijven */
    /* bugcheck nieuw uiterlijk (20 dec): op de laptop staat de tabbalk in het nieuwe uiterlijk bovenin; dan opent de boog naar
       beneden, anders vlogen de bolletjes boven het scherm uit */
    const omlaag = ic.top < innerHeight / 2, z = omlaag ? -1 : 1;
    const cx = ic.left + ic.width / 2, cy = ic.top + ic.height / 2 - 58 * z;
    const R = Math.min(160, innerWidth / 2 - 40), HOEK = [168, 125, 90, 55, 12];   // de buitenste iets lager, zodat geen naam een bolletje raakt
    const i = todayIndex(), gespeeld = dagGespeeld();
    $("kringBellen").innerHTML = BELLEN.map((b, k) => {
      if (!heeft(b.id) || isLater(b) && Org.data()) return "";                 // rij 190: geen ‘binnenkort’ in een organisatie
      b = Object.assign({}, b, { later: isLater(b) });
      const hoek = HOEK[k] * Math.PI / 180;
      const x = Math.round(R * Math.cos(hoek)), y = Math.round(-R * Math.sin(hoek) * z);
      const sub = b.later ? "binnenkort" : b.id === "dag" ? (gespeeld ? "gespeeld" : `#${i + 1}`) : b.sub ? b.sub() : "";
      const stip = !b.later && b.id === "spelersduel" && typeof Duel !== "undefined" && Duel.aantal() ? `<span class="belstip" aria-hidden="true">${Duel.aantal()}</span>` : "";
      return `<button type="button" class="bel ${b.id}${b.later ? " later" : ""}" data-bel="${b.id}" style="left:${cx}px;top:${cy}px;--x:${x}px;--y:${y}px;--d:${Math.abs(k - 2) * 35}ms"${b.later ? ' aria-disabled="true"' : ""}>
        <span class="bol">${IC[b.id]}${b.id === "dag" && gespeeld ? `<span class="belvink" aria-hidden="true">✓</span>` : ""}${stip}</span>
        <span class="bl">${esc(b.label)}</span>${sub ? `<span class="bs">${esc(sub)}</span>` : ""}${b.later && b.datum ? `<span class="bd">${esc(b.datum)}</span>` : ""}</button>`;
    }).join("");
  }
  function sluit(stil){
    if ($("speelKring").hidden) return;
    const knop = document.querySelector('#tabbar [data-tab="spelen"]');
    knop.setAttribute("aria-expanded", "false"); knop.classList.remove("open");
    document.querySelectorAll("#masthead, #slimbar, .wrap").forEach(el => { el.inert = false; });
    $("speelKring").classList.remove("open");
    clearTimeout(dicht);
    dicht = setTimeout(() => { $("speelKring").hidden = true; }, reduce() ? 0 : 220);
    if (!stil && terug && terug.focus) terug.focus({ preventScroll: true });
  }
  $("kringVlak").addEventListener("click", () => sluit());
  /* wordt het venster breder of smaller (of draait de telefoon), dan klopt de plek van de bolletjes niet meer: sluiten */
  let breed = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== breed){ breed = innerWidth; if (isOpen()) sluit(true); } });

  /* ---------- het bruine oefenkader in het oefenscherm ---------- */
  let kaderOpen = false;
  /* update 63: hoeveel soorten uit deze keuze nog niet in je Vestiarium staan (alleen soorten die je al kunt oefenen) */
  function nogRegel(k){
    if (k.ids) return "";
    const n = nogOpen(k.g);
    /* update 121: met het vinkje en minder dan MIN_KEUZE over, krijgen ze voorrang tussen hun lijkers (zie randomFree) */
    if (k.nieuw && n && n < MIN_KEUZE) return `nog ${n} niet in je ${esc(NAAM.vestiarium)} · samen met soorten die erop lijken`;
    return n ? `${n} nog niet in je ${esc(NAAM.vestiarium)}` : `alles in je ${esc(NAAM.vestiarium)}`;
  }
  /* update 117 (d) en 121: mis je in je keuze minder dan MIN_KEUZE soorten, dan zegt het kader dat je die met voorrang
     krijgt, samen met soorten die erop lijken (lijkers en tweelingen), en waarom. */
  function kleinRest(k){
    if (k.ids || !k.nieuw) return "";
    const n = nogOpen(k.g); if (!n || n >= MIN_KEUZE) return "";
    const og = oefengroep(k.g), wat = og ? OEFENGROEPEN[og].naam.toLowerCase() : "soorten";
    return `<p class="spklein"><b>Je mist nog ${n} ${n === 1 ? "soort" : wat}.</b> Je krijgt ${n === 1 ? "die soort" : `die ${n}`} nu vaker, samen met soorten die erop lijken. Zo oefen je gericht, maar weet je het antwoord niet al: Vestigia kiest altijd uit minstens ${MIN_KEUZE} soorten.</p>`;
  }
  /* update 120 (speler via Tom, 27 november): een andere keuze start niet meer meteen een casus. Loopt er een casus,
     dan staat het kader op slot (de vaste oefencasus blijft, tegen farmen, update 82 b). Is hij af, dan zet je je keuze
     goed en tik je op ‘Start oefencasus’. De keuze is bewaard (S.volgende en vestigia:oefenen), dus ook ‘Nieuwe
     oefencasus’ in de uitslag gebruikt hem. */
  let kiesVoor = null, gekozen = null, ookLopend = false;      // ‘Of kies zelf wat je oefent’ na de dagcasus: het kader zonder casus
  const kiest = () => { if (VIEW !== "game") kiesVoor = null; return !!S && kiesVoor === S && (S.status !== "playing" || ookLopend); };      // ookLopend (rij 65): vanuit Spelen › Oefenen ook als de dagcasus nog openstaat
  const klaarMetKiezen = () => { if (kiesVoor){ kiesVoor = null; kaderOpen = false; } };      // rij 65: ‘Dagcasus’ in de speelkring verlaat het keuzescherm
  function stopKiezen(){ klaarMetKiezen(); if (S.mode !== "daily") goDaily(); else showGame(); window.scrollTo({ top: 0, behavior: "auto" }); }
  function oefenKader(){
    const el = $("oefenKader"), kiesNu = kiest(), oefen = !!S && (S.mode === "free" || kiesNu);
    el.hidden = !oefen;
    if (!oefen) return;
    const loopt = S.status === "playing" && !kiesNu;
    const k = kiesNu ? gekozen : !loopt && S.volgende ? S.volgende : { g: S.groep || null, nieuw: !!S.nieuw, ids: S.ids || null };
    /* rij 286: valt er niets meer te vinden, dan staat het vinkje uit en grijs. De keuze zelf blijft staan tot je begint,
       zodat het vinkje terugkomt als je weer een groep kiest die nog niet compleet is. */
    const af = !k.ids && compleet(k.g), nieuwAan = k.nieuw && !af;
    const groepen = [[null, "Alle"]].concat(Object.entries(OEFENGROEPEN).filter(([og]) => TARGETS.some(t => inOefengroep(t, og))).map(([og, o]) => [og, o.naam]));
    const uit = loopt ? " disabled" : "";
    el.open = kaderOpen;
    el.classList.toggle("opslot", loopt);
    el.innerHTML = `
      <summary><span class="caps">Oefenen · telt niet voor de ranglijst</span><span class="okeuze">${esc(omschrijving({ g: k.g, ids: k.ids, nieuw: nieuwAan }).replace(/^./, c => c.toUpperCase()))}</span><span class="onog">${nogRegel(k)}</span></summary>
      ${loopt ? `<p class="spslot">${SLOT}<span>Je keuze aanpassen kan zodra deze casus af is: determineer hem of geef hem op.</span></p>` : ""}
      <div class="spgroepen" role="group" aria-label="Diergroep">${groepen.map(([g, naam]) =>
        `<button type="button" class="chipbtn" data-g="${g || ""}" aria-pressed="${!k.ids && k.g === g}"${uit}>${esc(naam)}${k.nieuw ? ` <small>${nogOpen(g)}</small>` : ""}</button>`).join("")}</div>
      <label class="spnieuw${af ? " af" : ""}"><input type="checkbox" id="spNieuw"${nieuwAan ? " checked" : ""}${af ? " disabled" : uit}> <span>Alleen soorten die nog niet in mijn ${esc(NAAM.vestiarium)} staan${af ? `<small>Je hebt alles uit deze keuze.</small>` : ""}</span></label>
      ${kleinRest(k)}
      ${loopt ? "" : `<button type="button" class="btn spstart" id="spStart">Start oefencasus</button>`}
      ${kiesNu ? `<button type="button" class="linklike spterug" id="spTerug">Terug naar de dagcasus</button>` : ""}`;
    el.ontoggle = () => { kaderOpen = el.open; };
    if (loopt) return;
    const kies = (nieuw, focus) => { bewaar(nieuw); if (kiesNu) gekozen = nieuw; else S.volgende = nieuw; kaderOpen = true; oefenKader(); const f = focus(); if (f) f.focus({ preventScroll: true }); };
    el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => kies({ g: b.dataset.g || null, nieuw: k.nieuw }, () => $("oefenKader").querySelector(`[data-g="${b.dataset.g}"]`)));
    $("spNieuw").onchange = e => kies({ g: k.ids ? null : k.g, nieuw: e.target.checked }, () => $("spNieuw"));
    if (kiesNu) $("spTerug").onclick = stopKiezen;
    $("spStart").onclick = () => { kaderOpen = false; kiesVoor = null; startFree(kiesNu ? gekozen : S.volgende || k); };
  }
  const SLOT = `<svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6.2" width="9" height="6.3" rx="1.4"/><path d="M4.6 6.2V4.6a2.4 2.4 0 0 1 4.8 0v1.6"/></svg>`;
  /* update 120: na de dagcasus eerst kiezen; er start pas een casus bij ‘Start oefencasus’ */
  function kiesEerst(k0, lopend){ ookLopend = !!lopend; if (lopend) showGame(); kiesVoor = S; if (lopend) Actief.pauze(); gekozen = k0 || keuze(); bewaar(gekozen); kaderOpen = true; renderKop(); window.scrollTo({ top: 0, behavior: "auto" }); }
  /* ‘Wijzig’ in de uitslag: naar boven en het kader openen */
  function wijzig(){ kaderOpen = true; $("oefenKader").open = true; window.scrollTo({ top: 0, behavior: reduce() ? "auto" : "smooth" }); setTimeout(() => { const b = $("oefenKader").querySelector('[aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); }, 300); }

  /* ---------- tweelingsoorten ---------- */
  function tweeling(gegokt){
    terug = document.activeElement;
    const nu = $("tweelingNu");
    nu.hidden = !gegokt;
    if (gegokt) nu.innerHTML = `Je gokte de <b>${esc(gegokt.n.toLowerCase())}</b>: de tweelingsoort van het antwoord.`;
    $("tweelingPop").hidden = false; $("tweelingOk").focus({ preventScroll: true });
    if (typeof Vesti !== "undefined") requestAnimationFrame(() => Vesti.melding("tweeling", $("tweelingPop")));   // update 81
  }
  function tweelingSluit(){ if (typeof Vesti !== "undefined") Vesti.weg(); $("tweelingPop").hidden = true; if (terug && terug.focus) terug.focus({ preventScroll: true }); }
  function tweelingEersteKeer(gegokt){
    try { if (localStorage.getItem(TWEELING)) return; localStorage.setItem(TWEELING, "1"); } catch(e){ return; }
    tweeling(gegokt);
  }
  $("tweelingOk").addEventListener("click", tweelingSluit);
  $("tweelingClose").addEventListener("click", tweelingSluit);
  $("tweelingPop").addEventListener("click", e => { if (e.target === $("tweelingPop")) tweelingSluit(); });
  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!$("speelKring").hidden) sluit();
    else if (!$("tweelingPop").hidden) tweelingSluit();
  });

  /* ---------- tabbalk ---------- */
  const TAB = { rank: () => showRank(), org: () => Org.toon(), spelen: () => isOpen() ? sluit() : open(), dex: () => showDex() };
  $("tabbar").addEventListener("click", e => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    if (b.dataset.tab !== "spelen") sluit(true);
    /* update 7: nog een keer op de tab waar je al bent (Ranglijst, Vestiarium) = vloeiend terug naar boven */
    /* update 44: in de ranglijst eerst naar je eigen regel als die niet in beeld is, anders naar boven */
    if (b.dataset.tab !== "spelen" && b.classList.contains("on")){
      const zacht = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      const mij = VIEW === "rank" ? document.querySelector("#rankList li.me") : null;
      if (mij){
        const r = mij.getBoundingClientRect(), kop = $("slimbar").offsetHeight, onder = window.innerHeight - $("tabbar").offsetHeight;
        if (r.top < kop || r.bottom > onder){
          window.scrollTo({ top: Math.max(0, window.scrollY + r.top - (kop + onder - r.height) / 2), behavior: zacht });
          mij.classList.remove("oplicht"); void mij.offsetWidth; mij.classList.add("oplicht");
          return;
        }
      }
      if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: zacht });
      return;
    }
    TAB[b.dataset.tab]();
  });

  return { heuvelLijnen, keuze, bewaar, compleet, eersteMelding, omschrijving, open, sluit, oefenKader, wijzig, kiesEerst, kiest, klaarMetKiezen, tweeling, tweelingEersteKeer };
})();
