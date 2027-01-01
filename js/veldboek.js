/* Vestigia – veldboek: trofeeën, voortgangscode, felicitaties, platen */
"use strict";
/* ---------- trofeeën ---------- */
/* Titels, medailles en het bewaren ervan staan in js/kern.js (checkAwards). */
function awardLabel(k){
  if (k.startsWith("W:")) return awardLabel(k.slice(2));
  if (k === "T:ALL") return ["Titel", TITLE_ALL];
  if (k.startsWith("T:")) return ["Titel", TITLES[k.slice(2)]];
  const t = BY_ID.get(k.slice(2));
  return ["Medaille", t ? t.n : k.slice(2)];
}
/* Medaillesoorten: de topvondsten (MEDAILLE_SOORTEN in js/kern.js), plus soorten waarvoor je al eerder een medaille kreeg. */
function medalSpecies(st){
  const ids = new Set(MEDALS.map(t => t.id));
  for (const k of earned(st)) if (k.startsWith("M:") && BY_ID.has(k.slice(2))) ids.add(k.slice(2));
  return TARGETS.filter(t => ids.has(t.id));
}
/* Update 106 (Tom, 23 november): in de groepsmedaille een tekening van een soort uit die groep in plaats van het aantal.
   Uitsnede [midden x, midden y, grootte] binnen de avatartekening (100 × 100). Veldheer (alle soorten): een pootafdruk. */
const TITEL_DIER = { Z: "das", R: "adder", A: "boomkikker", F: "kwabaal", B: "kerkuil", V: "grote-vos", L: "bosbeekjuffer", K: "vliegend-hert" };
const TITEL_CROP = { das: [50, 50, 92], adder: [50, 52, 92], boomkikker: [50, 54, 90], kwabaal: [50, 50, 96], kerkuil: [50, 54, 104],
                     "grote-vos": [50, 50, 96], bosbeekjuffer: [50, 50, 96], "vliegend-hert": [50, 50, 96] };
let rosNr = 0;
function rosetteDier(on, dier){
  const c = "rs" + (++rosNr);
  if (dier === "ALL") return `<g transform="translate(40 41)" fill="${on ? "currentColor" : "#9aa394"}" opacity="${on ? 1 : .6}"><ellipse cx="0" cy="6" rx="8" ry="6.5"/>
    <ellipse cx="-9.5" cy="-4" rx="3.3" ry="4.2"/><ellipse cx="-3.4" cy="-10" rx="3.3" ry="4.4"/><ellipse cx="3.4" cy="-10" rx="3.3" ry="4.4"/><ellipse cx="9.5" cy="-4" rx="3.3" ry="4.2"/></g>`;
  const [cx, cy, size] = TITEL_CROP[dier] || [50, 50, 92], k = 42 / size;
  const tx = 19 - (cx - size / 2) * k, ty = 19 - (cy - size / 2) * k;
  return `<defs><clipPath id="${c}"><circle cx="40" cy="40" r="21"/></clipPath></defs>
    <g clip-path="url(#${c})"${on ? "" : ' opacity=".45" style="filter:grayscale(1)"'}><g style="--av-bg:${on ? "#f7f6f0" : "transparent"}" transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})">${AVATARS[dier].replaceAll("{id}", c)}</g></g>`;
}
function rosette(color, on, label, dier){
  const pts = [];
  for (let i = 0; i < 32; i++){ const r = i % 2 ? 34 : 38, a = Math.PI * i / 16; pts.push((40 + r*Math.cos(a)).toFixed(1) + "," + (40 + r*Math.sin(a)).toFixed(1)); }
  return `<svg viewBox="0 0 80 80" aria-hidden="true"><polygon points="${pts.join(" ")}" fill="${on ? color : "none"}" stroke="${on ? color : "#b9c0b1"}" stroke-width="1.5" ${on ? "" : 'stroke-dasharray="3 3"'}/>
    <circle cx="40" cy="40" r="25" fill="${on ? "#f7f6f0" : "none"}" stroke="${on ? "#f7f6f0" : "#b9c0b1"}" stroke-width="1"/>
    ${dier && (dier === "ALL" || (typeof AVATARS !== "undefined" && AVATARS[dier])) ? `<g style="color:${on ? color : "#9aa394"}">${rosetteDier(on, dier)}</g>`
      : `<text x="40" y="45.5" text-anchor="middle" font-family="Rubik, Arial, sans-serif" font-weight="600" font-size="16" fill="${on ? color : "#b9c0b1"}">${label}</text>`}
    <circle cx="40" cy="40" r="21" fill="none" stroke="${on ? color : "#d3d8cd"}" stroke-width="1"/></svg>`;
}
/* Uitsnede per medaillesoort: [midden x, midden y, grootte] binnen de avatartekening (100 × 100),
   zodat het dier in het midden van de medaille staat en hem vult. */
const MEDAL_CROP = {
  "tweekleurige-vleermuis": [50, 54, 98], "grijze-grootoorvleermuis": [48, 56, 82], "noordse-woelmuis": [52, 64, 76],
  "knoflookpad": [50, 58, 88], "gestippelde-alver": [48, 50, 84], "europese-steur": [51, 52, 94], "zwarte-wouw": [50, 52, 92],
  "hop": [56, 54, 92], "kleine-vliegenvanger": [58, 56, 84], "ruigpootuil": [50, 52, 96]
};
let medalNr = 0;
function medal(on, no, id){
  if (on && id && typeof AVATARS !== "undefined" && AVATARS[id]){
    const [cx, cy, size] = MEDAL_CROP[id] || [50, 50, 90], k = 56 / size, c = "md" + (++medalNr);
    const tx = 12 - (cx - size / 2) * k, ty = 21 - (cy - size / 2) * k;
    return `<svg viewBox="0 0 80 80" aria-hidden="true" class="medal-dier">
    <path d="M28 0 L35 20 L29 23 L21 3 Z" fill="#1c3326"/><path d="M52 0 L45 20 L51 23 L59 3 Z" fill="#4a7a46"/>
    <defs><clipPath id="${c}"><circle cx="40" cy="49" r="28"/></clipPath></defs>
    <circle cx="40" cy="49" r="31.5" fill="#c98d26" stroke="#a8731b" stroke-width="1.6"/>
    <circle cx="40" cy="49" r="28" fill="#fbf4e2"/>
    <g clip-path="url(#${c})"><g color="#7fa88c" style="--av-bg:#fbf4e2" transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${k.toFixed(4)})">${AVATARS[id].replaceAll("{id}", c)}</g></g>
    <circle cx="40" cy="49" r="28" fill="none" stroke="#e8c06a" stroke-width="1.2"/>
    <rect x="27" y="11" width="26" height="11" rx="5.5" fill="#fbfaf4" stroke="#a8731b" stroke-width="1"/>
    <text x="40" y="19.5" text-anchor="middle" font-family="Rubik, Arial, sans-serif" font-weight="700" font-size="8" fill="#6e4a1d">nº${no}</text></svg>`;
  }
  return `<svg viewBox="0 0 80 80" aria-hidden="true">
    <path d="M27 4 L37 34 L30 38 L20 8 Z" fill="${on ? "#1c3326" : "#d3d8cd"}"/><path d="M53 4 L43 34 L50 38 L60 8 Z" fill="${on ? "#4a7a46" : "#e3e3da"}"/>
    <circle cx="40" cy="52" r="23" fill="${on ? "#c98d26" : "none"}" stroke="${on ? "#a8731b" : "#b9c0b1"}" stroke-width="2" ${on ? "" : 'stroke-dasharray="3 3"'}/>
    <circle cx="40" cy="52" r="17" fill="none" stroke="${on ? "#e8c06a" : "#d3d8cd"}" stroke-width="1.2"/>
    <text x="40" y="57" text-anchor="middle" font-family="Rubik, Arial, sans-serif" font-weight="600" font-size="13" fill="${on ? "#fbfaf4" : "#b9c0b1"}">${on ? "nº" + no : "?"}</text></svg>`;
}
/* update 144: tekst onder een gehaalde titel als er soorten bij kwamen (de titel blijft van jou) */
function erbijTekst(nieuw, open){
  nieuw = Math.max(nieuw, open);
  return `<b class="erbijlabel">+${nieuw} nieuw</b> Nog ${open} te gaan om hem weer compleet te maken`;
}
function renderTrophies(st){
  const dex = st.dex || {}, got = id => dex[id] && dex[id].w > 0, have = earned(st);
  const cells = Object.entries(TITLES).map(([g, name]) => {
    const all = TARGETS.filter(t => t.g === g), f = all.filter(t => got(t.id)).length, on = have.includes("T:" + g);
    const erbij = on && f < all.length;   // update 144: titel al gehaald, maar er kwamen soorten bij
    return `<div class="award${on ? " got" : " locked"}${erbij ? " erbij" : ""}" data-award="T:${g}">${rosette(`var(--g-${g})`, on, all.length, TITEL_DIER[g])}<span class="an">${name}</span>
      <span class="ac">${erbij ? erbijTekst(all.length - titelBasis(st, "T:" + g), all.length - f) : on ? "Alle " + GROUPS[g].toLowerCase() + " gedetermineerd" : `${f} van ${all.length} ${GROUPS[g].toLowerCase()}`}</span>
      <span class="ap"><i style="width:${100*f/all.length}%; background:var(--g-${g})"></i></span></div>`;
  });
  const fAll = TARGETS.filter(t => got(t.id)).length, onAll = have.includes("T:ALL"), erbijAll = onAll && fAll < TARGETS.length;
  cells.push(`<div class="award${onAll ? " got" : " locked"}${erbijAll ? " erbij" : ""}" data-award="T:ALL">${rosette("var(--ink)", onAll, TARGETS.length, "ALL")}<span class="an">${TITLE_ALL}</span>
    <span class="ac">${erbijAll ? erbijTekst(TARGETS.length - titelBasis(st, "T:ALL"), TARGETS.length - fAll) : onAll ? `Je ${NAAM.vestiarium} is compleet` : `${fAll} van ${TARGETS.length} soorten`}</span>
    <span class="ap"><i style="width:${100*fAll/TARGETS.length}%; background:var(--ink)"></i></span></div>`);
  $("titleRow").innerHTML = cells.join("");
  const medals = medalSpecies(st);
  $("medalRow").innerHTML = medals.map(t => {
    const on = have.includes("M:" + t.id);
    /* update 75: een verdiende medaille is een knop die hem groot laat zien, net als in de shop */
    return on
      ? `<button type="button" class="award got medaille" data-award="M:${esc(t.id)}" aria-haspopup="dialog" aria-label="Medaille ${esc(t.n)} groot bekijken">${medal(on, dexNo(t.id), t.id)}<span class="an">${esc(t.n)}</span>
      <span class="ac"><i>${esc(t.s)}</i></span></button>`
      : `<div class="award locked" data-award="M:${esc(t.id)}">${medal(on, dexNo(t.id), t.id)}<span class="an">Zeldzame soort</span>
      <span class="ac">Nog niet gevonden</span></div>`;
  }).join("");
  $("medalWord").textContent = telwoord(medals.length);
  $("trophCount").textContent = `${have.length} van ${Object.keys(TITLES).length + 1 + medals.length} behaald`;
  if ($("trofSam")) $("trofSam").textContent = `${Object.keys(TITLES).length + 1} titels · ${medals.length} medailles · ${have.length} van ${Object.keys(TITLES).length + 1 + medals.length} behaald`;
  $("medalRow").querySelectorAll("button.medaille").forEach(b => b.onclick = () => medaillePop(b.dataset.award.slice(2), b));
}

/* ---------- update 75: een verdiende medaille groot bekijken (16 november 2026) ----------
   Zelfde soort pop-up als het grote voorbeeld in de shop (update 39): in het midden, de rest vervaagt erachter.
   Met de datum waarop je hem verdiende, en een knop naar de plaat van de soort. */
let medTerug = null;
const MAANDNAAM = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
function medaillePop(id, van){
  const t = BY_ID.get(id), st = store.get(), d = (st.awards || {})["M:" + id]; if (!t) return;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ""), wanneer = m ? `${+m[3]} ${MAANDNAAM[+m[2] - 1]} ${m[1]}` : "";
  medTerug = van || document.activeElement;
  $("medPopSoort").textContent = `Medaille · nº${dexNo(id)}`;
  $("medPopBeeld").innerHTML = medal(true, dexNo(id), id); $("medPopBeeld").dataset.id = id;
  $("medPopH").textContent = t.n;
  $("medPopTekst").innerHTML = `<i>${esc(t.s)}</i><br>Een van de ${telwoord(medalSpecies(st).length)} meest zeldzame soorten van Vestigia.${wanneer ? ` Verdiend op ${wanneer}.` : ""}`;
  $("medPop").hidden = false;
  $("medPopSluit").focus({ preventScroll: true });
}
function medaillePopSluit(){
  $("medPop").hidden = true;
  if (medTerug && medTerug.isConnected) medTerug.focus({ preventScroll: true }); medTerug = null;
}
$("medPopSluit").onclick = medaillePopSluit;
$("medPopPlaat").onclick = () => { const id = $("medPopBeeld").dataset.id; medTerug = null; $("medPop").hidden = true; showDex(id); };
$("medPop").addEventListener("click", e => { if (e.target === $("medPop")) medaillePopSluit(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("medPop").hidden){ e.preventDefault(); medaillePopSluit(); } });

/* ---------- voortgangscode ---------- */
/* De voortgang als één object, voor de voortgangscode en voor Supabase (save_progress).
   dex staat er ook op Nederlandse naam in, zodat een oudere versie van de app (vóór versie 2) hem nog kan lezen;
   nieuwe versies gebruiken dexId. Het logboek gaat alleen mee naar Supabase, niet in de code om over te typen. */
/* ---------- ‘al gezien’ voor al je apparaten (16 november 2026) ----------
   Of je een pop-up, uitleg of melding al zag, stond alleen op het apparaat zelf. Wie op zijn telefoon de pop-ups
   (levels, weekpop-up, XP-boost, Pionier, ‘nieuwe soorten’ …) wegklikte, kreeg ze op de laptop opnieuw. Nu gaan deze
   sleutels mee in de voortgang (save_progress/get_progress) en worden ze samengevoegd: een getal (level, week, dag)
   neemt de hoogste waarde, een vlag blijft staan zodra één apparaat hem heeft. Alleen wat over de speler gaat; wat
   per apparaat hoort (pushmeldingen, installeren, thema, openingsanimatie) blijft op het apparaat. */
const GEZIEN_MAX = ["vestigia:xpLevelGezien", "vestigia:boostGezien", "vestigia:weekPop", "vestigia:adventGetoond", "vestigia:dwaalLater"];
const GEZIEN_VLAG = ["vestigia:pionierGezien", "vestigia:tutorial", "vestigia:codeBewaard", "vestigia:tweeling-uitleg", "vestigia:wrapped-gezien"];   // update 81: Wrapped gezien → Vesti aan, op al je apparaten
const GEZIEN_OBJ = ["vestigia:avatarHerinnering"];       // { n, dag }: per veld de hoogste
const isGezien = k => GEZIEN_MAX.includes(k) || GEZIEN_VLAG.includes(k) || GEZIEN_OBJ.includes(k) || /^vestigia:nieuw:[\w-]+$/.test(k);
function gezienData(){
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i); if (!isGezien(k)) continue;
      const v = localStorage.getItem(k); if (v == null) continue;
      if (GEZIEN_MAX.includes(k)){ const n = Number(JSON.parse(v)); if (Number.isFinite(n)) out[k] = n; }
      else if (GEZIEN_OBJ.includes(k)){ try { const o = JSON.parse(v); if (o && typeof o === "object") out[k] = o; } catch(e){} }
      else out[k] = String(v).slice(0, 40);
    }
  } catch(e){}
  return out;
}
let gezienStil = false;                                   // tijdens het samenvoegen niet opnieuw uploaden
function gezienSamenvoegen(g){
  if (!g || typeof g !== "object") return;
  gezienStil = true;
  try {
    for (const [k, v] of Object.entries(g)){
      if (!isGezien(k)) continue;
      const nu = localStorage.getItem(k);
      if (GEZIEN_MAX.includes(k)){
        const n = Number(v); if (!Number.isFinite(n)) continue;
        let m = NaN; try { m = Number(JSON.parse(nu)); } catch(e){}
        if (nu == null || !Number.isFinite(m) || n > m) localStorage.setItem(k, k === "vestigia:adventGetoond" || k === "vestigia:dwaalLater" ? String(n) : JSON.stringify(n));
      } else if (GEZIEN_OBJ.includes(k)){
        if (!v || typeof v !== "object") continue;
        let o = {}; try { o = JSON.parse(nu) || {}; } catch(e){}
        const m = { n: Math.max(+o.n || 0, +v.n || 0), dag: Math.max(+o.dag || 0, +v.dag || 0) };
        if (m.n !== (+o.n || 0) || m.dag !== (+o.dag || 0)) localStorage.setItem(k, JSON.stringify(m));
      } else if (nu == null && v != null) localStorage.setItem(k, String(v));
    }
  } catch(e){} finally { gezienStil = false; }
}
/* zodra een van deze sleutels verandert (pop-up gezien), gaat de voortgang kort daarna naar Supabase */
(() => {
  try {
    const zet = Storage.prototype.setItem;
    Storage.prototype.setItem = function(k, v){
      zet.call(this, k, v);
      try { if (this === window.localStorage && !gezienStil && isGezien(k) && typeof online !== "undefined") online.syncSoon(); } catch(e){}
    };
  } catch(e){}
})();
function progressData(st, withLog){
  const out = { v: STORE_V, dex: dexToNames(st.dex), dexId: st.dex || {}, stats: st.stats || null, statsX: st.statsX || null, awards: st.awards || {} };
  if (withLog){
    out.log = st.log || [];
    /* de dagcasussen van gisteren en vandaag, zodat je andere apparaten weten dat je ze al speelde */
    const i = todayIndex(), g = {};
    for (const [k, v] of Object.entries(st.games || {})) if (v && v.status !== "playing" && +(k.match(/^d(\d+)/) || [, -9])[1] >= i - 1) g[k] = v;
    out.games = g;
    out.gezien = gezienData();
    /* update 82 (b): de open oefencasus, zodat een ander apparaat dezelfde teruggeeft */
    if (st.oefen) out.oefen = st.oefen;
    if (st.oefenKlaar) out.oefenKlaar = st.oefenKlaar;
    if (st.herhaal) out.herhaal = st.herhaal;          // rij 65: de herhaalset van vandaag
  }
  return out;
}
function progressCode(){
  const json = JSON.stringify(progressData(store.get(), false));
  return "VESTIGIA-" + btoa(unescape(encodeURIComponent(json)));
}
/* Voegt voortgang van een ander apparaat of uit Supabase toe. Werkt met het oude formaat (v1, op naam) en het nieuwe (v2).
   Er gaat nooit iets verloren: per plaat het beste van beide, titels blijven, logboeken worden samengevoegd. */
function mergeProgressData(data){
  if (!data || typeof data !== "object" || (typeof data.dex !== "object" && typeof data.dexId !== "object")) throw new Error("ongeldig");
  const st = store.get(); st.dex = st.dex || {};
  const lost = st.dexLost || {};
  const incoming = dexToIds(data.dexId && typeof data.dexId === "object" ? data.dexId : data.dex, lost);
  if (Object.keys(lost).length) st.dexLost = lost;
  for (const [id, e] of Object.entries(incoming)) st.dex[id] = mergeDexEntry(st.dex[id], e);
  for (const k of ["stats","statsX"]) if (data[k] && (!st[k] || (data[k].played || 0) > (st[k].played || 0))) st[k] = data[k];
  st.awards = st.awards || {};
  for (const [k, d] of Object.entries(data.awards || {})){
    const key = k.startsWith("M:") ? "M:" + (idOf(k.slice(2)) || k.slice(2)) : k;
    if (!st.awards[key] || (typeof d === "string" && d < st.awards[key])) st.awards[key] = d;
  }
  if (Array.isArray(data.log)) st.log = mergeLog(st.log, data.log);
  if (data.herhaal && typeof Herhaal !== "undefined") st.herhaal = Herhaal.samen(st.herhaal, data.herhaal);
  if (data.games && typeof data.games === "object"){
    st.games = st.games || {};
    for (const [k, g] of Object.entries(data.games)) if (g && g.status && g.status !== "playing" && (!st.games[k] || st.games[k].status === "playing" && !(st.games[k].guesses || []).length)) st.games[k] = g;
  }
  /* update 82 (b): open oefencasus. De nieuwste telt; een casus die op een van je apparaten al af is, komt niet terug. */
  st.oefenKlaar = Math.max(st.oefenKlaar || 0, +data.oefenKlaar || 0) || undefined;
  const o = data.oefen, voortgang = x => ((x && x.guesses) || []).length * 10 + ((x && x.revealed) || 1);
  if (o && typeof o === "object" && BY_ID.has(o.target) && +o.t > (st.oefenKlaar || 0)
      && (!st.oefen || +o.t > st.oefen.t || (+o.t === st.oefen.t && voortgang(o) > voortgang(st.oefen)))) st.oefen = o;
  if (st.oefen && st.oefen.t <= (st.oefenKlaar || 0)) delete st.oefen;
  if (!st.oefenKlaar) delete st.oefenKlaar;
  checkAwards(st, true);
  store.set(st);
  gezienSamenvoegen(data.gezien);
}
function mergeProgress(code){
  const raw = code.trim().replace(/^VESTIGIA-/, "");
  mergeProgressData(JSON.parse(decodeURIComponent(escape(atob(raw)))));
}
/* Meerdere apparaten: met de online ranglijst een koppelcode (blijft gelijk), anders de oude voortgangscode (eenmalig). */
function renderCarry(){
  const p = online.enabled && online.player(), k = online.enabled && online.koppeling();
  $("carryTekst").innerHTML = !online.enabled
    ? `Zonder spelersnaam staat je ${NAAM.vestiarium} alleen in deze browser. Kopieer je voortgangscode en plak hem op je andere apparaat. Bestaande voortgang daar wordt samengevoegd, niet overschreven.`
    : p ? `Je speelt als <b>${esc(p.name)}</b>. Gebruik op je andere apparaat je spelerscode (in Mijn profiel); daarna blijven je apparaten vanzelf gelijk, elke keer dat je de app opent.`
    : k ? `Dit apparaat is gekoppeld. Kopieer de koppelcode voor nog een apparaat. Je voortgang blijft gelijk, elke keer dat je de app opent. In de ranglijst kom je pas als je een spelersnaam kiest.`
    : `Speel je op meer dan één apparaat? Kopieer de koppelcode en plak hem op je andere apparaat. Daarna blijven ze vanzelf gelijk, elke keer dat je de app opent. Je hebt geen spelersnaam nodig; in de ranglijst kom je pas als je er een kiest.`;
  $("codeCopy").textContent = online.enabled ? "Kopieer koppelcode" : "Kopieer voortgangscode";
  $("codeCopy").hidden = !!p;
  $("codeIn").placeholder = online.enabled ? "Plak hier de code van je andere apparaat" : "Plak hier een voortgangscode";
  $("codeIn").hidden = $("codeLoad").hidden = !!p;
}
$("codeCopy").addEventListener("click", async () => {
  if (online.enabled){
    $("codeMsg").textContent = "Even geduld…";
    try {
      const code = await online.koppelcode(); renderCarry();
      try { await navigator.clipboard.writeText(code); $("codeMsg").textContent = "Gekopieerd. Plak hem op je andere apparaat."; }
      catch(e){ $("codeIn").value = code; $("codeIn").select(); $("codeMsg").textContent = "Selecteer en kopieer de code hieronder."; }
    } catch(e){ $("codeMsg").textContent = foutTekst(e, "Koppelen lukt nu niet.", false); }
    return;
  }
  const code = progressCode();
  try { navigator.clipboard.writeText(code).then(() => { $("codeMsg").textContent = "Gekopieerd."; }, () => { $("codeIn").value = code; $("codeIn").select(); $("codeMsg").textContent = "Selecteer en kopieer de code hieronder."; }); }
  catch(e){ $("codeIn").value = code; $("codeIn").select(); }
});
$("codeLoad").addEventListener("click", async () => {
  if (online.enabled && /^\s*VSP-/i.test($("codeIn").value)){
    try {
      const naam = await online.koppel($("codeIn").value); $("codeIn").value = "";
      $("codeMsg").textContent = naam ? `Je speelt nu als ${naam}.` : "Gekoppeld. Je voortgang van beide apparaten is samengevoegd en blijft gelijk.";
      renderCarry(); renderDex(); renderMenu();
    } catch(e){ $("codeMsg").textContent = e.message === "naam" ? "Je hebt hier al een spelersnaam. Gebruik op je andere apparaat jouw spelerscode." : "Deze code wordt niet herkend. Controleer of je hem volledig hebt geplakt."; }
    return;
  }
  try { mergeProgress($("codeIn").value); $("codeIn").value = ""; $("codeMsg").textContent = "Voortgang toegevoegd."; renderDex(); online.syncSoon(); }
  catch(e){ $("codeMsg").textContent = "Deze code wordt niet herkend. Controleer of je hem volledig hebt geplakt."; }
});

/* ---------- felicitatie bij een nieuwe titel of medaille ---------- */
let awardQueue = [];
let awardGetoond = [];
function showAwards(list){ awardQueue = list.slice(); awardGetoond = list.slice(); nextAward(); }
function nextAward(){
  const k = awardQueue.shift();
  if (!k){ $("awardPop").hidden = true; naAwards(); return; }
  let badge, kind, name, text, extra = "";
  if (k.startsWith("M:")){
    const t = BY_ID.get(k.slice(2));
    badge = medal(true, dexNo(t.id), t.id); kind = "Nieuwe medaille"; name = t.n;
    text = `Je hebt de ${esc(t.n.toLowerCase())} (<i>${esc(t.s)}</i>) gedetermineerd, een van de ${telwoord(medalSpecies(store.get()).length)} meest zeldzame soorten van Vestigia. De medaille hangt nu in je ${NAAM.vestiarium}.`;
    /* bij elke medaillesoort hoort een avatar die je alleen zo kunt krijgen (niet te koop) */
    if (typeof AVATARS !== "undefined" && AVATARS[t.id]){
      const metNaam = online.enabled && online.player();
      extra = `<div class="awardavatar">${avatarSVG({ avatar: t.id }, "avatar")}<p><b>Nieuwe avatar vrijgespeeld:</b> de ${esc(t.n.toLowerCase())}. ${metNaam
        ? `Je vindt hem in <button class="linklike" id="awardProf">Mijn profiel</button>.`
        : `Kies een spelersnaam om hem te gebruiken in de ranglijst.`}</p></div>`;
    }
  } else if (k.startsWith("W:")){
    /* update 144: titel al gehaald, nu ook alle soorten die er later bij kwamen. Geen eikels, wel een moment. */
    const t = k.slice(2), g = t.slice(2), n = titelTotaal(t), nieuw = n - titelBasis(store.get(), t);
    badge = t === "T:ALL" ? rosette("#2f3b40", true, n, "ALL") : rosette(`var(--g-${g})`, true, n, TITEL_DIER[g]);
    kind = "Weer compleet!"; name = t === "T:ALL" ? TITLE_ALL : TITLES[g];
    text = t === "T:ALL"
      ? `Er kwamen ${nieuw} nieuwe soorten bij, en ook die heb je nu allemaal. Alle ${n} soorten staan weer in je ${NAAM.vestiarium}.`
      : `Er kwamen ${nieuw} nieuwe ${GROUPS[g].toLowerCase()} bij, en ook die heb je nu allemaal. Je bent weer helemaal ${esc(TITLES[g])}.`;
  } else if (k === "T:ALL"){
    badge = rosette("#2f3b40", true, TARGETS.length, "ALL"); kind = "Eindtitel"; name = TITLE_ALL;
    text = `Alle ${TARGETS.length} soorten staan in je ${NAAM.vestiarium}. Een groter compliment heeft Vestigia niet.`;
    extra = typeof Profiel !== "undefined" ? Profiel.titelZet(TITLE_ALL) : "";
  } else {
    const g = k.slice(2), n = TARGETS.filter(t => t.g === g).length;
    badge = rosette(`var(--g-${g})`, true, n, TITEL_DIER[g]); kind = "Nieuwe titel"; name = TITLES[g];
    text = `Je hebt alle ${n} ${GROUPS[g].toLowerCase()} gedetermineerd. Vanaf nu ben je officieel <b>${esc(TITLES[g])}</b>.`;
    extra = typeof Profiel !== "undefined" ? Profiel.titelZet(TITLES[g]) : "";
  }
  const colors = ["#4b7a5e","#edfbe2","#e2b84e","#7a4e34","#2e7267","#a8731b"];
  const conf = Array.from({length:26}, (_, i) => `<i style="left:${(i*37)%100}%; background:${colors[i % colors.length]}; animation-delay:${(i%9)*0.07}s; transform:rotate(${i*23}deg)"></i>`).join("");
  $("awardSheet").innerHTML = `<div class="confetti" aria-hidden="true">${conf}</div>
    <span class="kind">${kind}</span><div class="badge">${badge}</div>
    <h2 id="awardH">Gefeliciteerd!</h2><p class="nm">${esc(name)}</p><p>${text}</p>${extra}
    <div class="actions"><button class="btn" id="awardNext">${awardQueue.length ? "Volgende" : "Verder spelen"}</button><button class="btn line" id="awardDex">Bekijk ${NAAM.vestiarium}</button>
    ${awardQueue.length ? `<span class="queue">Nog ${awardQueue.length} andere trofee${awardQueue.length > 1 ? "ën" : ""}</span>` : ""}</div>`;
  if (typeof Profiel !== "undefined") Profiel.bindTitelZet($("awardSheet"));
  $("awardPop").hidden = false;
  $("awardNext").focus();
  $("awardNext").onclick = nextAward;
  /* update 75: ‘Bekijk Vestiarium’ scrollt naar de titel of medaille die je net verdiende en licht hem uit */
  $("awardDex").onclick = () => { awardQueue = []; $("awardPop").hidden = true; naAwards();
    if (typeof Vitrine !== "undefined" && Vitrine.toon(k.replace(/^W:/, ""))) return;      // rij 65 stap 2
    showDex(); if ($("trofRij")) $("trofRij").open = true;
    lichtUitEl(document.querySelector(`.trophies [data-award="${CSS.escape(k.replace(/^W:/, ""))}"]`)); };
  if ($("awardProf")) $("awardProf").onclick = () => { awardQueue = []; $("awardPop").hidden = true; naAwards(); showProfiel(); };
}
$("awardPop").addEventListener("click", e => { if (e.target === $("awardPop")) nextAward(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("awardPop").hidden){ awardQueue = []; $("awardPop").hidden = true; naAwards(); } });
/* update 126: na de trofeeën het moment van meesterschap (een groep gaat open, of Laag 2 bij een vol Vestiarium) */
function naAwards(){
  const keys = awardGetoond; awardGetoond = [];
  if (keys.length && typeof Meester !== "undefined") setTimeout(() => Meester.naTrofeeen(keys), 400);
}

/* ---------- veldboek ---------- */
/* Platen in de volgorde van hun vaste nummer (veld no in de soortdata). */
const DEX = TARGETS.slice().sort((a, b) => a.no - b.no);
function dexNo(id){ const t = BY_ID.get(id); return String(t && t.no || 0).padStart(3, "0"); }
let dexFilter = "ALL", dexOnlyFound = false, dexQ = "", dexRand = "";   /* dexQ: zoekveld (update 36) · dexRand: rij 221, "" of 0 geen rand, b, z, g (js/meester.js) */
function showDex(focusId){
  if (focusId){ const t = BY_ID.get(focusId); if (t && dexFilter !== "ALL" && dexFilter !== t.g) dexFilter = "ALL"; dexRand = ""; }   /* dexRand: anders valt de plaat buiten het randfilter en is de lijst leeg (rij 221) */
  setView("dex");
  dexQ = ""; $("dexQ").value = "";   /* elke keer met een leeg zoekveld openen, zodat een uitgelichte plaat er ook staat */
  renderDex(); renderCarry(); Profiel.inVestiarium(); window.scrollTo({ top:0, behavior:"auto" });
  if (focusId) lichtUit(focusId);
  /* update 64: wie de grote platen kende, ziet één keer waar hij ze terugzet */
  else if (typeof Nieuw !== "undefined" && $("dexWeerg")) Nieuw.blokjes("dexweergave", [
    dexNieuw() && $("nwFilter") ? { na: $("dexPlak"), tekst: "Je platen staan compact. Liever grote platen, of alleen wat je al hebt? Dat kies je met de knop naast het zoekveld." } :
    { na: $("dexWeerg"), tekst: "Nieuw: je platen staan nu compact, zodat je sneller door je Vestiarium gaat. Liever de grote platen? Kies hier ‘Groot’; dat onthoudt de app." }
  ]);
}
/* Na 'Open het Vestiarium' bij een nieuwe soort: rustig naar die plaat scrollen en hem even laten oppoppen.
   Update 7: trager, zodat je het met het oog volgt. Eigen scroll (± 1,4 s, zacht in en uit) in plaats van de snelle
   'smooth' van de browser; daarna een langere, dubbele uitlichting. */
function lichtUit(id){
  lichtUitEl(document.querySelector(`#dexGrid .plate[data-n="${CSS.escape(id)}"]`) || document.querySelector(`.plate[data-n="${CSS.escape(id)}"]`));
}
/* update 11: ook voor een dwaalgast in het blok Dwaalgasten */
function lichtUitEl(el){
  if (!el) return;
  const rustig = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pop = () => { el.classList.remove("uitlicht"); void el.offsetWidth; el.classList.add("uitlicht");
    setTimeout(() => el.classList.remove("uitlicht"), 2000); };
  setTimeout(() => {
    const r = el.getBoundingClientRect(), van = window.scrollY;
    const naar = Math.max(0, Math.min(van + r.top - (innerHeight - r.height) / 2, document.documentElement.scrollHeight - innerHeight));
    if (rustig || Math.abs(naar - van) < 4){ window.scrollTo(0, naar); setTimeout(pop, 50); return; }
    const duur = Math.min(1800, 900 + Math.abs(naar - van) * .5), t0 = performance.now();
    const zacht = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const stap = nu => { const x = Math.min(1, (nu - t0) / duur); window.scrollTo(0, van + (naar - van) * zacht(x));
      if (x < 1) requestAnimationFrame(stap); else setTimeout(pop, 150); };
    requestAnimationFrame(stap);
  }, 600);
}
/* ---------- vaakst verward ----------
   Uit het logboek: welke soort gokte je fout, en wat was het echt? Paren tellen in beide richtingen samen
   (boomkruiper voor taigaboomkruiper is hetzelfde paar als andersom). Foute gokken worden bijgehouden sinds update 1.
   Update 19: alleen paren die echt op elkaar lijken tellen. Een paar lijkt als het
   - tweelingsoorten zijn, of
   - de ene soort bij de andere in ‘Verwar niet met’ staat, of
   - ze in dezelfde diergroep zitten en in de vergelijkingstabel op bijna alle kenmerken gelijk zijn: leefgebied,
     activiteit, voedsel, verblijfplaats, winter en lengte; gelijk telt 1, deels gelijk een half, en LIJKT_DREMPEL is
     het minimum (5,5 van de 6). Zo valt een vleermuis gokken bij een vogel weg, ook als het vaker gebeurt.
   De lijst staat sinds update 19 in Statistieken (js/statistiek.js), niet meer in het Vestiarium. */
const LIJKT_DREMPEL = 5.5;
function lijktOp(a, b){
  if (!a || !b) return false;
  if (a.twin === b.id || b.twin === a.id || a.x === b.id || b.x === a.id) return true;
  if (a.g !== b.g) return false;
  const c = compare(a, b);
  return ["h", "a", "v", "b", "w", "l"].reduce((s, k) => s + (c[k].cls === "ok" ? 1 : c[k].cls === "part" ? .5 : 0), 0) >= LIJKT_DREMPEL;
}
function verwarringen(st){
  const tel = new Map();
  for (const e of st.log || []){
    if (!Array.isArray(e.f) || !BY_ID.get(e.s)) continue;
    for (const g of e.f){
      if (!BY_ID.get(g) || g === e.s) continue;
      const [a, b] = [e.s, g].sort(), k = a + "|" + b;
      const r = tel.get(k) || { a, b, n: 0, lijkt: lijktOp(BY_ID.get(a), BY_ID.get(b)), laatst: 0 };
      r.n++; r.laatst = Math.max(r.laatst, e.t || 0); tel.set(k, r);
    }
  }
  return [...tel.values()].filter(p => p.lijkt).sort((p, q) => q.n - p.n || q.laatst - p.laatst);
}
/* stempelkaarten van alle veldweken tot nu toe, nieuwste eerst */
function renderVeldweken(st){
  const sec = $("dexVeldweken"); if (!sec) return;
  const vandaag = todayIndex(), weken = [];
  for (let d = VW_DEMO ? Math.max(0, vandaag - 14) : VELDWEEK_VANAF; d <= vandaag; d++){ const v = veldweek(d); if (v && v.start === d) weken.push(v); }
  sec.hidden = !weken.length;
  if (!weken.length) return;
  const fmt = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  $("vwBody").innerHTML = `<ul class="vwlijst">${weken.reverse().map(v => { const k = stempelkaart(st, v);
    return `<li class="${k.n === 7 ? "compleet" : ""}"><div><b>${esc(v.titel)}</b><span class="fine">week van ${fmt.format(new Date(START + v.start * DAY))}${k.n === 7 ? " · compleet" : ` · ${k.n} van 7`}</span></div>${k.html}</li>`; }).join("")}</ul>`;
}
/* update 64: weergave van de platen. Compact (kleine plaatjes, 4 kolommen op de telefoon, 8 op de laptop) is de
   standaard; de keuze wordt per apparaat onthouden. */
const DEX_WEERG = "vestigia:dexweergave";
function dexKlein(){ try { return localStorage.getItem(DEX_WEERG) !== "groot"; } catch(e){ return true; } }
/* na het kiezen van een diergroep: de platen bovenaan, net onder de balk die blijft staan */
function naarPlaten(){
  const plak = $("dexPlak"), grid = $("dexGrid");
  if (!plak || !grid) return;
  const doel = grid.getBoundingClientRect().top + scrollY - plak.offsetHeight - (parseFloat(getComputedStyle(plak).top) || 0) - 8;
  if (scrollY > doel) window.scrollTo({ top: Math.max(0, doel), behavior: "auto" });
}
const dexNieuw = () => document.documentElement.classList.contains("nieuw");
function renderDex(){
  const st = store.get(), dex = st.dex || {};
  renderVeldweken(st); if (typeof Dwaalgast !== "undefined") Dwaalgast.vestiarium();
  const found = DEX.filter(t => dex[t.id] && dex[t.id].w > 0).length;
  $("dexCount").innerHTML = `${found}<small>van ${DEX.length} gedetermineerd</small>`;
  renderTrophies(st);
  $("groupBars").innerHTML = Object.entries(GROUPS).map(([g, lab]) => {
    const all = TARGETS.filter(t => t.g === g), f = all.filter(t => dex[t.id] && dex[t.id].w > 0).length;
    const balk = `<span>${lab}<i>${f}/${all.length}</i></span><div class="track"><div class="fill" style="width:${100*f/all.length}%; background:var(--g-${g})"></div></div>`;
    /* nieuw uiterlijk: het balkje is ook de filterknop van die diergroep */
    return dexNieuw() ? `<button type="button" class="gbar" data-g="${g}" aria-pressed="${dexFilter === g}" aria-label="${lab}, ${f} van ${all.length}">${balk}</button>` : `<div class="gbar">${balk}</div>`;
  }).join("");
  $("groupBars").classList.toggle("kiest", dexFilter !== "ALL");
  $("groupBars").querySelectorAll("button.gbar").forEach(b => b.onclick = () => { const g = b.dataset.g; dexFilter = dexFilter === g ? "ALL" : g; renderDex(); const n = $("groupBars").querySelector(`[data-g="${g}"]`); if (n) n.focus({ preventScroll: true }); });
  const sl = $("dexFilters").scrollLeft;
  $("dexFilters").innerHTML = [["ALL","Alles"]].concat(Object.entries(GROUPS)).map(([g, lab]) =>
    `<button class="chipbtn" data-g="${g}" aria-pressed="${dexFilter === g}">${lab}</button>`).join("");
  $("dexFilters").scrollLeft = sl;
  $("dexFilters").querySelectorAll(".chipbtn").forEach(b => b.onclick = () => { dexFilter = b.dataset.g; renderDex(); naarPlaten(); });
  /* update 64: ‘alleen gedetermineerd’ en de schakelaar Groot/Compact in één rij onder de diergroepen */
  const klein = dexKlein();
  $("dexWeerg").innerHTML = `<label class="switch-inline"><input type="checkbox" id="onlyFound"${dexOnlyFound ? " checked" : ""}> Alleen gedetermineerd</label>
    <div class="weergseg${klein ? " klein" : ""}" role="group" aria-label="Weergave van de platen"><button type="button" data-w="groot" aria-pressed="${!klein}">Groot</button><button type="button" data-w="klein" aria-pressed="${klein}">Compact</button></div>${typeof Meester !== "undefined" ? Meester.randKnoppen() : ""}`;
  $("dexWeerg").querySelectorAll("[data-rand]").forEach(b => b.onclick = () => { const r = b.dataset.rand; dexRand = dexRand === r ? "" : r; renderDex(); $("dexWeerg").querySelector(`[data-rand="${r}"]`).focus({ preventScroll: true }); });
  $("onlyFound").onchange = e => { dexOnlyFound = e.target.checked; renderDex(); };
  $("dexWeerg").querySelectorAll(".weergseg button").forEach(b => b.onclick = () => {
    const k = b.dataset.w === "klein";
    try { localStorage.setItem(DEX_WEERG, k ? "klein" : "groot"); } catch(e){}
    const seg = $("dexWeerg").querySelector(".weergseg");
    seg.classList.add("klaar"); seg.classList.toggle("klein", k);
    seg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    $("dexGrid").classList.toggle("klein", k);
  });
  $("dexGrid").classList.toggle("klein", klein);
  renderDexGrid();
}
/* ---------- zoeken in het Vestiarium (update 36) ----------
   Zoekt alleen in je eigen platen: op naam vind je soorten die je gedetermineerd of waargenomen hebt (een ‘?’-plaat
   verraadt nooit welke soort het is). Dezelfde zoekregels als bij het raden (js/spel.js): Nederlandse en
   wetenschappelijke naam, oude namen en zoekwoorden uit ALIASES (‘korenwolf’ → hamster), woordstukjes, tikfouten en
   groepen uit data/zoekgroepen.js (‘uil’, ‘vleermuis’). Een getal (‘12’, ‘012’, ‘nº 12’, ‘#12’, ‘plaat 12’) zoekt op
   plaatnummer en toont die plaat altijd, ook als hij nog leeg is. Plaatnummers komen uit `no` in data/soorten.js,
   dus na het hernummeren (update 46) kloppen ze vanzelf. De filters (diergroep, alleen gedetermineerd) blijven gelden. */
function dexZoekNummer(v){
  const m = String(v).trim().toLowerCase().match(/^(?:plaat\s*|n[º°o]?\.?\s*|nr\.?\s*|#\s*)?0*(\d{1,3})$/);
  return m ? Number(m[1]) : null;
}
/* geeft de lijst platen voor deze zoekopdracht, beste eerst; null = er wordt niet gezocht */
function dexZoek(v, lijst, dex){
  const nr = dexZoekNummer(v);
  if (nr !== null) return lijst.filter(t => t.no === nr);
  const q = norm(v);
  if (!q) return null;
  const inGroep = new Set(zoekGroepen(q).flatMap(z => [...z.ids]));
  return lijst.filter(t => dex[t.id])
    .map(t => { const s = zoekScore(q, t); return { t, s: inGroep.has(t.id) ? (s < 0 ? 1.5 : Math.min(s, 1.5)) : s }; })
    .filter(o => o.s >= 0).sort((a, b) => a.s - b.s || a.t.no - b.t.no).map(o => o.t);
}
function renderDexGrid(){
  const st = store.get(), dex = st.dex || {};
  const medalIds = new Set(medalSpecies(st).map(t => t.id));
  const randen = dexRand && typeof Meester !== "undefined" ? Meester : null;
  const gefilterd = DEX.filter(t => (!randen || randen.rand(t) === dexRand) && (dexFilter === "ALL" || t.g === dexFilter) && (!dexOnlyFound || (dex[t.id] && dex[t.id].w > 0)));
  const gezocht = dexZoek(dexQ, gefilterd, dex), list = gezocht || gefilterd;
  $("dexQx").hidden = !dexQ;
  const uit = $("dexQuit"), filterAan = dexFilter !== "ALL" || dexOnlyFound || !!randen;
  const binnen = filterAan ? ` binnen ${[dexFilter !== "ALL" ? GROUPS[dexFilter] : "", dexOnlyFound ? "alleen gedetermineerd" : "", randen ? randen.RANDNAAM[dexRand] : ""].filter(Boolean).join(" · ").toLowerCase()}` : "";
  uit.hidden = !gezocht || !gezocht.length;
  if (gezocht && gezocht.length) uit.innerHTML = `<b>${gezocht.length}</b> ${gezocht.length === 1 ? "plaat" : "platen"} gevonden${esc(binnen)}`;
  const leeg = !gezocht && randen ? `<p class="dexempty">Geen platen met ‘${randen.RANDNAAM[dexRand]}’ in deze selectie. <button class="linkbtn dexalles" id="dexAlles">Toon alle platen</button></p>`
    : !gezocht ? `<p class="dexempty">Nog geen platen in deze selectie. Speel een casus om je ${NAAM.vestiarium} te vullen.</p>`
    : dexZoekNummer(dexQ) !== null ? `<p class="dexempty">Er is geen plaat nº ${esc(String(dexZoekNummer(dexQ)).padStart(3, "0"))}${esc(binnen)}.${filterAan ? ` <button class="linkbtn dexalles" id="dexAlles">Zoek in alle platen</button>` : ""}</p>`
    : `<p class="dexempty">Geen eigen plaat gevonden voor ‘${esc(dexQ.trim())}’${esc(binnen)}. Je zoekt alleen in soorten die je al gedetermineerd of waargenomen hebt.${filterAan ? ` <button class="linkbtn dexalles" id="dexAlles">Zoek in alle platen</button>` : ""}</p>`;
  /* nieuw uiterlijk: elke diergroep een kop met een lijn die laat zien hoe ver je bent (niet bij zoeken: dan staat de beste bovenaan) */
  let groep = null;
  const kop = t => {
    if (!dexNieuw() || gezocht || t.g === groep) return "";
    groep = t.g; const all = TARGETS.filter(x => x.g === t.g), f = all.filter(x => dex[x.id] && dex[x.id].w > 0).length;
    return `<div class="nw-groep" style="--gk:var(--g-${t.g}); --f:${(100 * f / all.length).toFixed(1)}%"><h3>${GROUPS[t.g]}</h3><span>${randen ? (n => `${n} ${n === 1 ? "plaat" : "platen"}`)(list.filter(x => x.g === t.g).length) : `${f} van ${all.length}`}${dexFilter !== "ALL" ? ` <button type="button" class="linklike" id="dexAlleGroepen">Alle groepen</button>` : ""}</span></div>`;
  };
  $("dexGrid").innerHTML = list.length ? list.map(t => kop(t) + plaatje(t)).join("") : leeg;
  function plaatje(t){
    const e = dex[t.id], no = dexNo(t.id), band = `<div class="band" style="background:var(--g-${t.g})"><span data-no="${no}">${GROUPS[t.g]}</span><b>nº ${no}</b></div>`;
    if (!e) return `<div class="plate unknown" aria-label="Plaat ${no}: nog niet waargenomen">${band}<div class="mid"><span class="q">?</span><span class="sc">nog niet waargenomen</span></div><div class="ft"><span>&nbsp;</span></div></div>`;
    const won = e.w > 0;
    const best = won ? [e.b ? `beste ${e.b}${e.b <= MAX ? "/" + MAX : ""}` : "", e.bx ? `expert ${e.bx}` : ""].filter(Boolean).join(" · ") : "&nbsp;";   /* de stempel ‘waargenomen’ zegt het al */
    return `<button class="plate${won ? "" : " seen"}${won && medalIds.has(t.id) ? " rare" : ""}" data-n="${esc(t.id)}">${band}<div class="mid"><span class="nm${t.n.length > 19 ? " xl" : t.n.length > 15 ? " l" : ""}">${naamBreuk(t.n)}</span><span class="sc">${esc(t.s)}</span></div>
      <span class="stamp">${won ? "gedetermineerd" : "waargenomen"}</span><div class="ft"><span>${best}</span><span>${won ? `<b>${e.w}×</b>` : ""}</span></div></button>`;
  }
  if ($("dexAlleGroepen")) $("dexAlleGroepen").onclick = () => { dexFilter = "ALL"; renderDex(); naarPlaten(); };
  $("dexGrid").querySelectorAll("button.plate").forEach(b => b.onclick = () => openPlate(b.dataset.n, b));
  const alles = $("dexAlles");
  if (alles) alles.onclick = () => { dexFilter = "ALL"; dexOnlyFound = false; dexRand = ""; renderDex(); };
}
$("dexQ").addEventListener("input", e => { dexQ = e.target.value; renderDexGrid(); });
$("dexQ").addEventListener("keydown", e => {
  if (e.key === "Escape" && dexQ){ e.preventDefault(); e.stopPropagation(); dexZoekLeeg(); }
  if (e.key === "Enter") e.target.blur();   /* op de telefoon: toetsenbord weg, uitkomst in beeld */
});
$("dexQx").addEventListener("click", () => { dexZoekLeeg(); $("dexQ").focus(); });
function dexZoekLeeg(){ dexQ = ""; $("dexQ").value = ""; renderDexGrid(); }

/* ---------- niet spieken (rij 181, besloten 13 december 2026) ----------
   Een casus die je al had, kan terugkomen als dagcasus of in een duel. Daarom zijn alleen de casusteksten op je platen
   dicht zolang de dagcasus van vandaag niet af is, of een duelcasus openstaat: vanaf het openen van die casus tot je hem
   afrondt. Een duel dat alleen klaarstaat, of een pauze tussen twee duelcasussen, houdt niets op slot. De rest van de
   plaat, het Vestiarium en de bibliotheek blijven zoals ze zijn. Geeft null, of { dag, duel }. */
function casusSlot(){
  const dag = eersteModus(store.get(), todayIndex()) === null;
  const duel = S && S.mode === "duel" && S.status === "playing" ? true : typeof Duel !== "undefined" && Duel.openCasus ? Duel.openCasus() : null;
  return dag || duel ? { dag, duel } : null;
}
function casusSlotBlok(slot, n){
  const wat = slot.dag && slot.duel ? "je dagcasus en je duelcasus" : slot.dag ? "je dagcasus" : "je duelcasus";
  return `<h3>Waarnemingen uit ${n > 1 ? "je casussen" : "de casus"}</h3>
    <div class="casusslot">${SLOTJE}<div><p>Na ${wat} weer te lezen</p><button type="button" class="linklike" id="plaatSpeel">${slot.dag ? "Naar je dagcasus" : "Speel verder"}</button></div></div>`;
}

let plateReturn = null;
function openPlate(n, from){
  const t = BY_ID.get(n), e = (store.get().dex || {})[n] || {}, vm = verwarMet(t);
  /* de casussen die je van deze soort hebt gespeeld; zonder gegevens casus 1 */
  const ks = (e.ks && e.ks.length ? e.ks : [0]).filter(k => t.cs[k]);
  const traits = [["Leefgebied","h"],["Activiteit","a"],["Voedsel","v"],["Verblijf","b"],["Winter","w"]]
    .map(([lab,k]) => `<div><dt>${lab}</dt><dd>${t[k].map(x => LABELS[k][x]).join(", ")}</dd></div>`).join("")
    + `<div><dt>Lengte</dt><dd>± ${t.l.toLocaleString("nl-NL")} cm</dd></div>`;
  const slot = casusSlot();
  const fd = e.f ? new Date(e.f + "T12:00:00").toLocaleDateString("nl-NL", { day:"numeric", month:"long", year:"numeric" }) : null;
  $("plateSheet").innerHTML = `
    <div class="top"><span class="grp" style="background:var(--g-${t.g})">${GROUPS[t.g]} · nº ${dexNo(n)}</span><button class="closebtn" id="closePlate">Sluiten</button></div>
    <h2 id="plateH" style="--letters:${langsteWoord(t.n)}">${esc(t.n)}</h2>
    <p style="margin-top:-8px"><i>${esc(t.s)}</i></p>
    <p class="dexnote">${fd ? `Voor het eerst gedetermineerd op ${fd}. ` : "Nog niet gedetermineerd. "}${e.w ? `${e.w}× gedetermineerd${e.b ? `, beste score ${e.b}/${MAX}` : ""}${e.bx ? `, in expertmodus na ${e.bx} waarneming${e.bx > 1 ? "en" : ""}` : ""}.` : ""}</p>
    <h3>Status</h3><p><b>${esc(LABELS.r[t.r])}.</b> ${esc(REGIME_INFO[t.r])}</p>
    <h3>Kenmerken</h3><dl class="traits">${traits}</dl>
    ${slot ? casusSlotBlok(slot, ks.length) : ks.map(k => `<h3>Waarnemingen uit ${ks.length > 1 ? "casus " + (k + 1) : "de casus"}</h3><ol class="cl">${t.cs[k].wn.map((c, i) => `<li><span class="caps" style="color:var(--ink-2)">${CLUE_TYPES[i]}</span><br>${esc(c)}</li>`).join("")}</ol>`).join("")}
    <div class="confuse"><span class="caps">Verwar niet met</span><p><b>${esc(vm.n)}.</b> ${esc(vm.t)}</p></div>
    ${bronRij(t)}
    <button class="reportbtn" id="repFromPlate">Klopt er iets niet? Meld een fout</button>`;
  plateReturn = from || null;
  $("plateView").hidden = false; $("closePlate").focus();
  if (typeof online !== "undefined" && online.bekeken) online.bekeken(n, "plaat");      // update 176: bekeken-log
  $("closePlate").onclick = closePlate;
  if ($("plaatSpeel")) $("plaatSpeel").onclick = () => { plateReturn = null; closePlate();
    if (slot.dag){ goDaily(); window.scrollTo({ top: 0, behavior: "auto" }); } else if (S && S.mode === "duel" && S.status === "playing"){ showGame(); window.scrollTo({ top: 0, behavior: "auto" }); } else Duel.speel(slot.duel); };
  $("repFromPlate").onclick = () => { closePlate(); openReport(n, from, ks[ks.length - 1]); };
}
function closePlate(){ $("plateView").hidden = true; if (plateReturn) plateReturn.focus(); }
$("plateView").addEventListener("click", e => { if (e.target === $("plateView")) closePlate(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("plateView").hidden) closePlate(); });

