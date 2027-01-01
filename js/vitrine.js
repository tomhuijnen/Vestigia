/* Vestigia – de Vitrine (rij 65 stap 2, Tom 23 december 2026; planning/sparmoment-gamification-14-december.md).
   Het Vestiarium heeft twee tabbladen: ‘Platen’ (standaard) en ‘Vitrine’, waar alle beloningen samenkomen op planken die je
   zijwaarts veegt: trofeeën, medailles, prestaties (met de vroegere mijlpalen als ‘eenmalig’), meesterschap, dwaalgasten,
   veldweken en gehaalde maanddoelen. Bovenaan ‘Bijna behaald’: hooguit drie, vanaf de helft, en alleen wat léren beloont
   (nooit reeks, ranglijst, duels of uitnodigingen). Wie nog nergens op de helft is, ziet ‘Je eerste doelen’.
   Aan vanaf 1 januari 2027, samen met het nieuwe uiterlijk en alleen daarin (Tom, 27 december 2026). ‘Vandaag herhalen’ en het maanddoel
   volgen op 1 februari (Herhaal.START); tot dan staat er niets over maanddoelen in de Vitrine. Vóór 1 januari blijft alles zoals het was.
   Wat je nog niet kent, staat er niet: dwaalgasten en meesterschap pas als je ze hebt, gemiste maanden en veldweken nooit.
   De server geeft de gehaalde maanddoelen (RPC maanddoelen, Vestigia-database 118).
   Voorbeeld: ?uiterlijk=nieuw&vitrine=demo (&leeg=1 voor een nieuwe speler); niets wordt bewaard. */
"use strict";
const Vitrine = (() => {
  const VANAF = Math.round((Date.UTC(2027, 0, 1) - Date.UTC(2026, 10, 6)) / 86400000);   // dagnummer; gelijk houden met VANAF.vitrine in js/nieuw.js
  const CACHE = "vestigia:maanddoelen";
  let demo = null;
  try { const q = new URLSearchParams(location.search); if (q.get("vitrine") === "demo") demo = q.get("leeg") ? "leeg" : "vol"; } catch(e){}
  const aan = () => document.documentElement.classList.contains("nieuw") && (!!demo || todayIndex() >= VANAF);
  let tab = "platen", lijstOpen = false;

  /* ---------- gegevens ---------- */
  const KORT = { eenkeer: "In één keer goed", expert1: "Na één waarneming goed", reeks: "Dagen op rij", dagen: "Dagcasussen goed", tweeling: "Net naast de tweeling",
    maanden: "Maanden van het jaar", duelgespeeld: "Duels gespeeld", duelperfect: "Perfecte duels", duelspelers: "Spelers verslagen", spelersduel: "Duels gewonnen",
    duel6: "Soortenduel foutloos", raadsel1: "Raadsel in één poging", uitnodiging: "Spelers uitgenodigd", veldwerker: "Complete veldweken" };
  const VOLGORDE = ["Determineren", "Specialist", "Volhouden", "Minigames", "Duels", "Ranglijst", "Samen", "Overig"];
  const NIV = ["", "brons", "zilver", "goud"];
  /* Duels en Ranglijst zijn eigen groepen, zodat ze straks in hun geheel met de schakelaar van een organisatie mee kunnen (besluit 8) */
  const mijlCat = id => /^(podium|winst|maandwinst)_/.test(id) ? "Ranglijst" : /^(duel|revanche)/.test(id) ? "Duels" : "Determineren";
  const prestCat = id => /^(duel(gespeeld|perfect|spelers)|spelersduel)$/.test(id) ? "Duels" : Profiel.vitrine.categorie(id);
  function prestaties(){
    const d = demo ? DEMO_PREST(demo) : Profiel.vitrine.data(); if (!d) return [];
    return (d.pr || []).map(r => { const n = r.niveau, i = Math.min(n, 2), doel = [r.brons, r.zilver, r.goud][i], b = demo ? null : Profiel.vitrine.beloning(r.id);
        return { id: r.id, naam: KORT[r.id] || r.label.split(":")[0], n, w: r.waarde, doel, klaar: n >= 3, f: n >= 3 ? 1 : doel > 0 ? Math.min(1, r.waarde / doel) : 0,
          eik: b ? b[i] : 0, naar: NIV[i + 1], tit: r.goud_titel, cat: prestCat(r.id) }; })
      .concat((d.ml || []).map(m => ({ id: m.id, een: true, naam: m.label, uitleg: m.uitleg, n: m.behaald ? 3 : 0, w: m.waarde, doel: m.drempel, klaar: !!m.behaald,
        f: m.behaald ? 1 : m.drempel > 0 ? Math.min(1, m.waarde / m.drempel) : 0, eik: m.eikels || 0, tit: m.titel, cat: mijlCat(m.id) })));
  }
  const stukVan = a => a.een ? lint(a.klaar) : medaille(a.n);
  /* maanddoelen: alleen de gehaalde, van de server */
  function maanden(){
    if (demo) return demo === "leeg" ? [] : [{ maand: "2027-03-01", soort: "niveau", doel: 9 }, { maand: "2027-02-01", soort: "gemist", doel: 5 }];
    const a = online.enabled && online.account(); if (!a) return [];
    try { const c = JSON.parse(localStorage.getItem(CACHE)); return c && c.speler === a.id && Array.isArray(c.lijst) ? c.lijst : []; } catch(e){ return []; }
  }
  let gehaaldOm = 0;
  async function haal(){
    if (demo || !aan() || !online.enabled || Date.now() - gehaaldOm < 60000) return;
    const a = online.account(); if (!a) return;
    gehaaldOm = Date.now();
    try {
      const r = await online.rpc("maanddoelen", { p_id: a.id, p_key: a.key }); if (!Array.isArray(r)) return;
      const oud = JSON.stringify(maanden());
      try { localStorage.setItem(CACHE, JSON.stringify({ speler: a.id, lijst: r })); } catch(e){}
      if (oud !== JSON.stringify(maanden())) teken();
    } catch(e){}                                    // 118 nog niet gedraaid, of geen internet: de laatst bekende stempels blijven staan
  }

  /* ---------- tekeningen: gestippeld = nog niet van jou ---------- */
  const METAAL = { 1: ["#c98a52", "#8f5528"], 2: ["#cfd6da", "#7f8b92"], 3: ["#ecc457", "#a8731b"] };
  const STER = "M16 9.4l1.7 3.5 3.8.5-2.8 2.6.7 3.8L16 18l-3.4 1.8.7-3.8-2.8-2.6 3.8-.5Z";
  const lintjes = on => `<path d="M9 21L5 38l6-3 4 5 3-14Z" fill="${on ? "#4b7a5e" : "var(--none)"}"/><path d="M23 21l4 17-6-3-4 5-3-14Z" fill="${on ? "#2e5a40" : "var(--none)"}"/>`;
  const medaille = n => { const [v, r] = METAAL[n] || ["none", "#b9c0b1"]; return `<svg class="vt-med" viewBox="0 0 32 40" aria-hidden="true">${lintjes(n > 0)}${n
    ? `<circle cx="16" cy="15" r="12.5" fill="${v}" stroke="${r}" stroke-width="1.8"/><circle cx="16" cy="15" r="8.6" fill="none" stroke="${r}" opacity=".55"/><path d="${STER}" fill="#fff" opacity=".9"/>`
    : `<circle cx="16" cy="15" r="12.5" fill="var(--leaf)" stroke="${r}" stroke-width="1.6" stroke-dasharray="3 3"/>`}</svg>`; };
  /* de trede waar je naartoe werkt: de kleur ervan, maar nog open */
  const medDoel = n => { const [v, r] = METAAL[n]; return `<svg class="vt-med" viewBox="0 0 32 40" aria-hidden="true">${lintjes(false)}<circle cx="16" cy="15" r="12.5" fill="var(--leaf)" stroke="${r}" stroke-width="1.8" stroke-dasharray="3 3"/><path d="${STER}" fill="${v}" stroke="${r}" stroke-width=".7"/></svg>`; };
  const lint = on => `<svg class="vt-med" viewBox="0 0 32 40" aria-hidden="true">${lintjes(on)}<circle cx="16" cy="15" r="12" fill="${on ? "#a3341f" : "var(--leaf)"}" stroke="${on ? "#7a2414" : "#b9c0b1"}" stroke-width="1.6"${on ? "" : ' stroke-dasharray="3 3"'}/>${on ? `<path d="M10.5 15.5l3.6 3.4 7.4-7.6" fill="none" stroke="#fbf4e2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</svg>`;

  /* ---------- bouwstenen ---------- */
  const balk = f => `<span class="vt-balk" aria-hidden="true"><i style="width:${Math.round(100 * f)}%"></i></span>`;
  /* doe = wat een tik doet (data-doe, zie tik()); zonder doe is het geen knop */
  const ding = (sleutel, ic, naam, sub, on, doe) => { const el = doe ? "button" : "span";
    return `<li class="vt-ding${on ? " on" : ""}" data-v="${esc(sleutel)}"><${el}${doe ? ` type="button" data-doe="${esc(doe)}"` : ""}><span class="vt-ic">${ic}</span><b>${esc(naam)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</${el}></li>`; };
  const plank = (id, kop, tel, zin, inhoud, knop) => `<section class="vt-plank" id="vt-${id}" aria-labelledby="vt-${id}-h"><header><h3 id="vt-${id}-h">${kop}</h3>${tel ? `<span class="vt-tel">${tel}</span>` : ""}
    ${knop ? `<button type="button" class="vt-alles" data-doe="${knop[1]}">${knop[0]}</button>` : ""}</header>${zin ? `<p>${zin}</p>` : ""}${inhoud}</section>`;
  const rij = (l, naam, cls = "") => `<ul class="vt-rij ${cls}" tabindex="0" aria-label="${naam}, veeg voor meer">${l.join("")}</ul>`;

  function trofeeen(st, have){
    const dex = st.dex || {}, got = t => !!(dex[t.id] && dex[t.id].w > 0);
    const l = Object.entries(TITLES).map(([g, naam]) => { const alle = TARGETS.filter(t => t.g === g), f = alle.filter(got).length, k = "T:" + g, on = have.includes(k);
      return { k, g, naam, on, f, n: alle.length, erbij: on && f < alle.length, klein: GROUPS[g].toLowerCase(), ic: rosette(`var(--g-${g})`, on, alle.length, TITEL_DIER[g]) }; })
      .sort((a, b) => b.on - a.on || b.f / b.n - a.f / a.n);
    const f = TARGETS.filter(got).length, on = have.includes("T:ALL");
    l.push({ k: "T:ALL", g: "ALL", naam: TITLE_ALL, on, f, n: TARGETS.length, erbij: on && f < TARGETS.length, klein: "soorten", ic: rosette("var(--ink)", on, TARGETS.length, "ALL") });
    return l;
  }
  const NOG = { dagen: "dagcasussen goed", alles1: "soorten in één keer goed", tweelingen_6: "tweelingparen", eenkeer: "keer in één keer goed", expert1: "keer na één waarneming goed" };
  function bijna(trof, prest){
    const uit = trof.filter(t => !t.on && t.g !== "ALL").map(t => ({ f: t.f / t.n, ic: t.ic, kop: t.naam, zin: `Nog ${t.n - t.f} ${t.n - t.f === 1 ? "soort" : "soorten"} bij de ${t.klein}`, st: `${t.f} van ${t.n}`, doe: "groep:" + t.g }));
    for (const a of prest) if (!a.klaar && (a.cat === "Specialist" || NOG[a.id])){
      const n = a.doel - a.w, wat = n === 1 && a.id === "tweelingen_6" ? "tweelingpaar" : n === 1 && a.id === "dagen" ? "dagcasus goed" : NOG[a.id] || "in één keer goed";
      uit.push({ f: a.f, ic: a.een ? lint(false) : medDoel(a.n + 1), kop: a.naam, zin: `Nog ${n} ${wat}${a.een ? "" : ` tot ${a.naar}`}`, st: `${a.w} van ${a.doel}`, doe: "prest:" + a.id });
    }
    const d = demo ? null : Herhaal.doelNu();
    if (d && !d.gehaald && d.stand < d.doel) uit.push({ f: d.stand / d.doel, ic: stempel(d.maand, true), kop: "Maanddoel", zin: `Nog ${d.doel - d.stand} ${d.doel - d.stand === 1 ? "soort" : "soorten"} ${d.soort === "gemist" ? "goed die je eerder miste" : "een rand hoger"}`, st: `${d.stand} van ${d.doel}`, doe: "herhaal" });
    const top = uit.filter(b => b.f >= .5).sort((a, b) => b.f - a.f).slice(0, 3);
    if (top.length) return { kop: "Bijna behaald", l: top };
    /* nieuwe speler: de drie kleinste diergroepen; ‘1 van 54’ is niet bijna */
    return { kop: "Je eerste doelen", l: trof.filter(t => !t.on && t.g !== "ALL").sort((a, b) => (a.n - a.f) - (b.n - b.f)).slice(0, 3)
      .map(t => ({ f: t.f / t.n, ic: t.ic, kop: t.naam, zin: `Determineer alle ${t.n} ${t.klein}`, st: `${t.f} van ${t.n}`, doe: "groep:" + t.g })) };
  }
  const stempel = (maand, open) => { const [j, m] = String(maand).split("-"); return `<span class="vt-stempel${open ? " open" : ""}"><b>${esc(MAANDNAAM[+m - 1].slice(0, 3).replace("maa", "mrt"))}</b><small>${esc(j)}</small></span>`; };
  /* gespeelde veldweken, nieuwste eerst; een week die je helemaal miste, staat er niet */
  function veldweken(st){
    const vandaag = todayIndex(), uit = [];
    if (demo === "vol") return [["Jagers en rovers", "maart 2027", "ok ok mis ok . . ."], ["Stadsnatuur", "januari 2027", "ok ok ok mis ok ok ok"], ["Nachtdieren", "december 2026", "ok ok ok ok ok ok ok"]]
      .map(([titel, wanneer, d]) => ({ titel, wanneer, d: d.split(" ").map(x => x === "." ? "" : x) }));
    if (demo) return [];
    for (let d = VELDWEEK_VANAF; d <= vandaag; d++){ const v = veldweek(d); if (!v || v.start !== d) continue;
      const k = stempelkaart(st, v); if (!k.n) continue;
      uit.push({ titel: v.titel, wanneer: new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(START + v.start * DAY)), d: k.dagen });
    }
    return uit.reverse();
  }

  /* ---------- het tabblad ---------- */
  function overzicht(){
    const st = store.get(), have = demo === "vol" ? DEMO_AWARDS : earned(st), stD = demo ? { dex: DEMO_DEX(demo) } : st;
    const trof = trofeeen(stD, have), prest = prestaties(), b = bijna(trof, prest), uit = [];
    if (b.l.length) uit.push(`<section class="vt-bijna" aria-labelledby="vt-bijna-h"><h3 id="vt-bijna-h">${b.kop}</h3><ul>${b.l.map(x =>
      `<li><button type="button" data-doe="${esc(x.doe)}"><span class="vt-ic">${x.ic}</span><span class="vt-bt"><b>${esc(x.kop)}</b><small>${esc(x.zin)}</small>${balk(x.f)}</span><span class="vt-st">${x.st}</span></button></li>`).join("")}</ul></section>`);
    uit.push(plank("trof", "Trofeeën", `${trof.filter(t => t.on).length} van ${trof.length}`, "", rij(trof.map(t =>
      ding(t.k, t.ic, t.naam, t.erbij ? `${t.n - t.f} nieuw` : t.on ? (t.g === "ALL" ? "alle soorten" : `alle ${t.klein}`) : `${t.f} van ${t.n}`, t.on, "groep:" + t.g)), "Trofeeën")));
    const med = medalSpecies(stD).map(t => ({ t, on: have.includes("M:" + t.id) })).sort((a, c) => c.on - a.on);
    uit.push(plank("med", "Medailles", `${med.filter(m => m.on).length} van ${med.length}`, `Voor de ${telwoord(med.length)} zeldzaamste soorten in Vestigia.`, rij(med.map(({ t, on }) =>
      ding("M:" + t.id, medal(on, dexNo(t.id), t.id), on ? t.n : "Zeldzame soort", on ? "gevonden" : "", on, on ? "med:" + t.id : "")), "Medailles")));
    if (prest.length){
      /* wat je hebt staat vooraan, hoogste trede eerst; daarna wat het dichtstbij is */
      const w = a => a.een ? 1.5 : a.n, top = [...prest.filter(a => a.n).sort((x, y) => w(y) - w(x) || y.f - x.f), ...prest.filter(a => !a.n).sort((x, y) => y.f - x.f)].slice(0, 8);
      uit.push(plank("prest", "Prestaties", `${prest.filter(a => a.n).length} van ${prest.length}`, "", rij(top.map(a =>
        ding("P:" + a.id, stukVan(a), a.naam, a.n ? (a.een ? "eenmalig" : NIV[a.n]) : `${a.w} van ${a.doel}`, a.n > 0, "prest:" + a.id)), "Prestaties"), ["Alles", "lijst"]));
    }
    const m = demo ? (demo === "vol" ? { b: 14, z: 6, g: 2, voor: "reptielen en amfibieën" } : null) : typeof Meester !== "undefined" ? Meester.stand() : null;
    if (m) uit.push(plank("meester", "Meesterschap", "", `Een rand om je plaat als je een soort op 2, 4 of 7 dagen goed hebt. Nu open voor ${esc(m.voor)}.`,
      `<div class="vt-meester">${["b", "z", "g"].map((n, i) => `<span>${Meester.zegel(n)}<b>${m[n]}</b><small>${NIV[i + 1]}</small></span>`).join("")}</div>`, ["Naar je platen", "platen"]));
    const v = demo ? (demo === "vol" ? [{ gast: "lynx", status: "gevonden" }, { gast: "walrus", status: "gevlogen" }] : []) : typeof Dwaalgast !== "undefined" ? Dwaalgast.verzameling() : [];
    if (v.length){
      const per = {}; for (const x of v) per[x.gast] = per[x.gast] === "gevonden" ? "gevonden" : x.status;
      const rang = id => per[id] === "gevonden" ? 0 : per[id] ? 1 : 2, l = DWAALGAST_VOLGORDE.slice().sort((x, y) => rang(x) - rang(y));
      uit.push(plank("dwaal", "Dwaalgasten", `${l.filter(id => !rang(id)).length} van ${l.length}`, "", rij(l.map(id => { const r = rang(id);
        return ding("D:" + id, r ? `<span class="vt-vraag" aria-hidden="true">?</span>` : avatarSVG({ avatar: "dg-" + id, color: "nacht", frame: "dwaalgast" }, "vt-av"), r < 2 ? DWAALGASTEN[id].naam : "Onbekend", ["gevonden", "weggedwaald", ""][r], !r, r < 2 ? "gast:" + id : ""); }), "Dwaalgasten")
        + `<div class="vt-info" id="vtInfo" aria-live="polite" hidden></div>`));
    }
    const vw = veldweken(st);
    if (vw.length){ const vol = vw.filter(w => w.d.every(Boolean)).length;
      uit.push(plank("week", "Veldweken", vol ? `${vol} compleet` : "", "", rij(vw.map(w => { const n = w.d.filter(Boolean).length;
        return `<li class="vt-week${n === 7 ? " on" : ""}"><b>${esc(w.titel)}</b><small>${esc(w.wanneer)}${n === 7 ? " · compleet" : ` · ${n} van 7`}</small><span class="vt-stip" aria-hidden="true">${w.d.map(x => `<i class="${x}"></i>`).join("")}</span></li>`; }), "Veldweken", "weken"))); }
    const md = maanden();
    if (md.length) uit.push(plank("maand", "Maanddoelen", `${md.length} gehaald`, "", rij(md.map(d => ding("G:" + d.maand, stempel(d.maand), `${d.doel} soorten`, d.soort === "gemist" ? "alsnog goed" : "een rand hoger", true, "")), "Maanddoelen")));
    return uit.join("");
  }
  function lijst(){
    const prest = prestaties(), E = Profiel.vitrine.eikel;
    return `<button type="button" class="vt-terug" data-doe="terug"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L5 8l5 5"/></svg>Vitrine</button>
      <h2 class="vt-lk" id="vtLijstH" tabindex="-1">Prestaties</h2><p class="vt-lz">${prest.filter(a => a.n).length} van ${prest.length} behaald. Wat <span class="vt-een">eenmalig</span> is, haal je één keer; de rest groeit van brons naar goud.</p>` +
      VOLGORDE.map(c => { const l = prest.filter(a => (VOLGORDE.includes(a.cat) ? a.cat : "Overig") === c).sort((a, b) => a.klaar - b.klaar || b.f - a.f); if (!l.length) return "";
        return `<section class="vt-cat"><h3>${c}<span>${l.filter(a => a.n).length} van ${l.length}</span></h3><ul>${l.map(a => {
          const tekst = a.klaar ? `${a.een ? "Behaald" : "Goud"}${a.tit ? ` · ondertitel ${a.tit}` : ""}` : a.een ? `${a.uitleg} (${a.w}\u00a0van\u00a0${a.doel})` : `${a.w} van ${a.doel} voor ${a.naar}`;
          return `<li data-v="P:${esc(a.id)}"><span class="vt-ic">${stukVan(a)}</span><span class="vt-bt"><b>${esc(a.naam)}${a.een ? ` <span class="vt-een">eenmalig</span>` : ""}</b><small>${esc(tekst)}</small>${a.klaar ? "" : balk(a.f)}</span>${a.klaar || !a.eik ? "" : `<span class="vt-eik">${E}+${a.eik}</span>`}</li>`; }).join("")}</ul></section>`; }).join("");
  }

  /* ---------- in het Vestiarium zetten ---------- */
  let uitlegP = "";
  function bouw(){
    const kop = document.querySelector("#dexView .dexhead"); if (!kop || $("vtTabs")) return;
    const seg = document.createElement("div"); seg.className = "seg vt-tabs"; seg.id = "vtTabs"; seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Platen of Vitrine");
    seg.innerHTML = `<button type="button" data-tab="platen">Platen</button><button type="button" data-tab="vitrine">Vitrine</button>`;
    kop.firstElementChild.after(seg);
    seg.addEventListener("click", e => { const b = e.target.closest("button"); if (b) kies(b.dataset.tab); });
    const v = document.createElement("div"); v.id = "vitrine"; v.hidden = true; kop.after(v);
    v.addEventListener("click", tik);
    uitlegP = "Elke soort die je determineert, krijgt een plaat.";
    /* spelregels en shop: ‘mijlpaal’ heet voortaan een eenmalige prestatie */
    const h = [...document.querySelectorAll("h3")].find(x => x.textContent === "Prestaties en mijlpalen");
    if (h){ h.textContent = "Vitrine en prestaties";
      h.nextElementSibling.textContent = `Al je beloningen staan in de Vitrine, het tweede tabblad van je ${NAAM.vestiarium}. De meeste prestaties groeien van brons naar zilver en goud; goud levert een ondertitel op. Een eenmalige prestatie haal je één keer, bijvoorbeeld een week in de top 3 van de weekranglijst. Een week telt zodra hij voorbij is. Wat je behaald hebt, raak je nooit meer kwijt.`; }
    const w = document.querySelector("#shopView .dexhead p"); if (w) w.innerHTML = w.innerHTML.replace("prestaties, mijlpalen en", "prestaties en");
  }
  function teken(){
    const ja = aan(); document.documentElement.classList.toggle("vt", ja);
    if (!ja) return;
    bouw(); const v = $("vitrine"); if (!v) return;
    const open = tab === "vitrine"; $("dexView").classList.toggle("vt-open", open); $("dexView").classList.toggle("vt-lijst", open && lijstOpen);
    $("vtTabs").classList.toggle("expert", open);
    $("vtTabs").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.tab === "vitrine") === open)));
    document.querySelector("#dexView .dexhead p").textContent = open ? "Alles wat je verdiende, op één plek." : uitlegP;
    v.hidden = !open; if (!open){ v.innerHTML = ""; return; }
    /* opnieuw tekenen (nieuwe gegevens) laat de planken staan waar je ze geveegd had */
    const veeg = {}; v.querySelectorAll(".vt-plank").forEach(p => { const r = p.querySelector(".vt-rij"); if (r && r.scrollLeft) veeg[p.id] = r.scrollLeft; });
    v.innerHTML = lijstOpen ? lijst() : overzicht();
    for (const [id, x] of Object.entries(veeg)){ const r = $(id) && $(id).querySelector(".vt-rij"); if (r) r.scrollLeft = x; }
  }
  function kies(t, naarLijst){
    tab = t; lijstOpen = !!naarLijst; $("vtTabs") && $("vtTabs").classList.add("klaar");
    teken(); if (t === "vitrine") haal();
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  let terugNaar = 0;
  function tik(e){
    const b = e.target.closest("[data-doe]"); if (!b) return;
    const [wat, id] = b.dataset.doe.split(/:(.*)/);
    if (wat === "groep"){ dexFilter = id; dexOnlyFound = false; dexRand = ""; kies("platen"); renderDex(); naarBalk(); }
    else if (wat === "platen"){ kies("platen"); naarBalk(); }
    else if (wat === "med") medaillePop(id, b);
    else if (wat === "herhaal") Spelen.kiesEerst(null, true);
    else if (wat === "lijst" || wat === "prest"){ terugNaar = window.scrollY; kies("vitrine", true); const h = $("vtLijstH"); if (h) h.focus({ preventScroll: true }); if (id) licht("P:" + id); }
    else if (wat === "terug"){ kies("vitrine"); window.scrollTo(0, terugNaar); const a = document.querySelector("#vt-prest .vt-alles"); if (a) a.focus({ preventScroll: true }); }
    else if (wat === "gast"){
      const box = $("vtInfo"), g = DWAALGASTEN[id]; if (!box || !g) return;
      if (!box.hidden && box.dataset.g === id){ box.hidden = true; return; }     // nog een tik: weer dicht
      box.dataset.g = id; box.hidden = false;
      box.innerHTML = `<b>${esc(g.naam)} in Nederland</b><p>${esc(g.gezien)}</p><p class="fine">Normaal te vinden: ${esc(g.waar)}. Bron: ${esc(g.bron)}</p>`;
    }
  }
  /* de platen meteen in beeld, net onder de kop van de app */
  function naarBalk(){
    const p = $("dexPlak"), kop = $("masthead"); if (!p) return;
    window.scrollTo({ top: Math.max(0, p.getBoundingClientRect().top + scrollY - (kop ? kop.offsetHeight : 0) - 6), behavior: "auto" });
  }
  function licht(sleutel){
    const el = document.querySelector(`#vitrine [data-v="${CSS.escape(sleutel)}"]`); if (!el) return;
    const r = el.closest(".vt-rij"); if (r) r.scrollLeft = Math.max(0, el.offsetLeft - (r.clientWidth - el.offsetWidth) / 2);
    lichtUitEl(el);
  }
  /* vanuit een pop-up: de Vitrine openen en de beloning uitlichten. Geeft false zolang de Vitrine nog niet aan staat. */
  function toon(sleutel){
    if (!aan()) return false;
    showDex(); kies("vitrine"); if (sleutel) licht(sleutel);
    return true;
  }
  /* het Vestiarium opent altijd op de platen; hertekenen verandert niets aan het tabblad */
  const oudShow = showDex; showDex = function(id){ tab = "platen"; lijstOpen = false; teken(); const r = oudShow.apply(this, arguments);
    if (aan() && !id && typeof Nieuw !== "undefined" && Nieuw.gezien("dexweergave")) Nieuw.blokjes("vitrine", [{ na: $("vtTabs"), tekst: "Al je trofeeën, medailles en prestaties staan nu bij elkaar in de Vitrine." }]);
    return r; };
  const oudDex = renderDex; renderDex = function(){ const r = oudDex.apply(this, arguments); teken(); return r; };
  teken();

  /* ---------- voorbeeld ---------- */
  const DEMO_AWARDS = ["T:R", "T:A", "M:hop", "M:knoflookpad", "M:zwarte-wouw"];
  function DEMO_DEX(d){
    const uit = {}, nog = d === "leeg" ? null : { Z: 9, R: 0, A: 0, F: 3, B: 17, V: 5, L: 3, K: 1 };
    for (const g of Object.keys(GROUPS)){ const l = TARGETS.filter(t => t.g === g).sort((a, b) => isMedal(a) - isMedal(b)); for (const t of l.slice(0, nog ? l.length - nog[g] : g === "R" ? 1 : 0)) uit[t.id] = { w: 1 }; }
    return uit;
  }
  function DEMO_PREST(d){
    const v = d === "vol", P = (id, label, b, z, g, w, tit) => ({ id, label, brons: b, zilver: z, goud: g, goud_titel: tit, waarde: v ? w : 0, niveau: v ? [b, z, g].filter(x => w >= x).length : 0 }),
      M = (id, label, uitleg, dr, w, eikels, titel) => ({ id, label, uitleg, drempel: dr, waarde: v ? w : 0, behaald: v && w >= dr, eikels, titel });
    return { pr: [P("dagen", "", 25, 100, 365, 41, "Veldveteraan"), P("spec_Z", "Zoogdierspecialist", 5, 25, 54, 23, "Zoogdierspecialist"), P("spec_R", "Reptielspecialist", 2, 4, 7, 7, "Reptielspecialist"), P("spec_A", "Amfibieënspecialist", 5, 10, 16, 9, "Amfibieënspecialist"),
        P("spec_B", "Vogelspecialist", 5, 30, 60, 21, "Vogelspecialist"), P("tweeling", "", 5, 15, 30, 17, "Tweelingtemmer"), P("reeks", "", 7, 30, 100, 34, "Dauwtrapper"), P("maanden", "", 3, 6, 12, 4, "Jaarrondwaarnemer"), P("veldwerker", "", 1, 3, 6, 2, "Excursieleider"),
        P("spelersduel", "", 5, 25, 50, 21, "Duelleur"), P("duelspelers", "", 3, 10, 25, 6, "Schrik van de veldploeg"), P("uitnodiging", "", 1, 3, 5, 1, "Ambassadeur")],
      ml: [M("tweelingen_6", "Zie ik dubbel?", "Zet van alle zes tweelingparen beide soorten in je Vestiarium", 6, 4, 100, "Tweelingkenner"), M("medaille_5", "Halve medaillekast", "Verdien vijf verschillende medailles in je Vestiarium", 5, 3, 100, null),
        M("podium_1", "Op het podium", "Eindig een week in de top 3 van de weekranglijst", 1, 2, 50, null), M("winst_1", "Weekwinnaar", "Eindig een week als nummer 1 van de weekranglijst", 1, 0, 100, null), M("revanche_1", "Geslaagde revanche", "Win een revanche na een verloren duel tegen dezelfde speler", 1, 1, 50, "Revanchist")] };
  }
  return { aan, toon, kies, teken, haal };
})();
