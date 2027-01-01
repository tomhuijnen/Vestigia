/* Vestigia – meesterschap per plaat (update 126, sparmoment ‘Na een vol Vestiarium’ 30 november, preview 30 november
   en 7 december 2026).
   - Een plaat krijgt een bronzen, zilveren of gouden rand als je de soort op 2, 4 of 7 verschillende dagen goed hebt
     gedetermineerd. Per soort telt één winst per dag: dagcasus, oefenen en duel tellen alle drie.
   - Pas zichtbaar als je eraan toe bent: meesterschap gaat per diergroep open zodra je de trofee van die groep hebt.
     Bij het openen een moment (‘Je kent de vogels. Ken je ze ook écht?’).
   - Een vol Vestiarium is ‘Laag 2: Meester van het Vestiarium’: een groot moment in vier stappen (Tom 7 december):
     1. een ring die per diergroep in de groepskleuren volloopt (± 3 s, met één tik over te slaan), kleuren lopen in
        elkaar over; 2. stralen en confetti met Vesti (of een gouden trofee zolang Vesti zich nog niet voorstelde);
     3. de lijst ‘Meester van het Vestiarium’ (niet te koop); 4. Laag 2 met de tellers en de goudbalk.
     Wie zijn Vestiarium al vol had, krijgt hetzelfde moment met eigen tekst (‘Afgelopen week maakte je …’ of de datum).
   - Eikels per rand (brons 5, zilver 10, goud 25) rekent de server uit (Vestigia-database 077, meesterschap()).
   Dagen: het hoogste van wat dit apparaat zelf telt (logboek) en wat de server telt (ook duels en andere apparaten).
   Voorbeeld: ?meester=demo (alle groepen open), &stap=groep | laag2 | al voor de momenten. */
"use strict";

const Meester = (() => {
  const K = { cache: "vestigia:meester", groep: "vestigia:meester:groep:", laag2: "vestigia:meester:laag2" };
  const NODIG = { b: 2, z: 4, g: 7 }, NIV = { b: "brons", z: "zilver", g: "goud" };
  const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
  const zet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  let demo = null;
  try { const q = new URLSearchParams(location.search); if (q.get("meester") === "demo") demo = q.get("stap") || "ja"; } catch(e){}

  const acc = () => typeof online !== "undefined" && online.enabled ? online.player() : null;
  const server = () => lees(K.cache) || {};
  /* demo: vaste nep-dagen per soort, zodat de beelden niet verspringen */
  const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const demoDagen = id => { const h = hash(id) % 20; return h < 6 ? 1 : h < 12 ? 2 : h < 15 ? 3 : h < 17 ? 4 : h < 18 ? 5 : h < 19 ? 6 : 7; };

  /* dagen per soort uit het eigen logboek (elke gewonnen casus, in elke modus) */
  let lokaalCache = null, lokaalLen = -1;
  function lokaal(){
    const log = store.get().log || [];
    if (lokaalCache && lokaalLen === log.length) return lokaalCache;
    const m = new Map();
    for (const e of log){
      if (!e || !e.w || !e.s || !e.t) continue;
      const id = idOf(e.s); if (!id) continue;
      if (!m.has(id)) m.set(id, new Set());
      const d = new Date(e.t); m.get(id).add(d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate());   // eigen dag, niet UTC
    }
    lokaalCache = m; lokaalLen = log.length;
    return m;
  }
  function dagen(id){
    if (demo) return demoDagen(id);
    const l = lokaal().get(id), s = (server().d || {})[id] || 0;
    return Math.max(l ? l.size : 0, s);
  }
  const niveau = d => d >= NODIG.g ? "g" : d >= NODIG.z ? "z" : d >= NODIG.b ? "b" : null;
  const awards = () => store.get().awards || {};
  function vol(){ return !!demo || !!server().vol_op || !!awards()["T:ALL"]; }
  function open(g){ return vol() || (server().open || []).includes(g) || !!awards()["T:" + g]; }
  const openGroepen = () => Object.keys(GROUPS).filter(open);
  const ergens = () => openGroepen().length > 0;
  const vestiKlaar = () => typeof Vesti !== "undefined" && Vesti.aan() && (() => {
    try { return !!(localStorage.getItem("vestigia:nieuw:vesti") || localStorage.getItem("vestigia:wrapped-gezien")); } catch(e){ return false; } })();

  async function haal(){
    if (demo) return null;
    const a = acc(); if (!a) return null;
    try {
      const r = await online.rpc("meesterschap", { p_id: a.id, p_key: a.key });
      if (r && typeof r === "object"){ zet(K.cache, r); verversDex(); if (typeof renderTiles === "function") renderTiles(); }
      return r;
    } catch(e){ return null; }                      // 077 nog niet gedraaid, of geen internet
  }
  function verversDex(){ const d = $("dex"); if (d && !d.hidden && typeof renderDex === "function") renderDex(); }

  /* ---------- in het Vestiarium ---------- */
  const pips = d => {
    const seg = (n, van, cls) => Array.from({ length: n }, (_, i) => `<i class="${van + i < d ? "aan " : ""}${cls}"></i>`).join("");
    return `<span class="mpips" role="img" aria-label="${Math.min(d, 7)} van 7 dagen">${seg(2, 0, "pb")}<u></u>${seg(2, 2, "pz")}<u></u>${seg(3, 4, "pg")}</span>`;
  };
  const zegel = n => `<span class="mzegel mz-${n}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3.5l2.3 4.9 5.2.6-3.9 3.6 1.1 5.2L12 15.2l-4.7 2.6 1.1-5.2L4.5 9l5.2-.6z"/></svg></span>`;
  function tellers(lijst){
    const t = { b: 0, z: 0, g: 0 };
    for (const s of lijst){ const n = niveau(dagen(s.id)); if (n) t[n]++; }
    return t;
  }
  /* rij 221: de rand van een plaat als filter; null = meesterschap telt hier (nog) niet */
  const RANDNAAM = { 0: "nog geen rand", b: "brons", z: "zilver", g: "goud" };
  function rand(t){
    const e = (store.get().dex || {})[t.id];
    return open(t.g) && e && e.w > 0 ? niveau(dagen(t.id)) || "0" : null;
  }
  /* de knoppen in het filterpaneel van het Vestiarium; leeg zolang meesterschap voor geen enkele groep open is */
  function randKnoppen(){
    if (!openGroepen().length){ dexRand = ""; return ""; }
    const n = { 0: 0, b: 0, z: 0, g: 0 }; for (const t of DEX){ const r = dexFilter === "ALL" || t.g === dexFilter ? rand(t) : null; if (r) n[r]++; }
    return `<div class="randfilter" role="group" aria-label="Filter op rand">${["0", "b", "z", "g"].map(r => `<button type="button" data-rand="${r}" aria-pressed="${dexRand === r}">${r === "0" ? `<span class="mzegel mz-leeg" aria-hidden="true"></span>Geen rand` : zegel(r) + NIV[r][0].toUpperCase() + NIV[r].slice(1)} <b>${n[r]}</b></button>`).join("")}</div>`;
  }
  /* rij 222: bij een vol Vestiarium telt de kop je randen: eerst alle platen minstens brons, dan zilver, dan goud */
  function doel(){
    const t = tellers(DEX), met = { b: t.b + t.z + t.g, z: t.z + t.g, g: t.g }, n = ["b", "z", "g"].find(k => met[k] < DEX.length) || "g";
    return { n, naam: NIV[n], aantal: met[n], van: DEX.length };
  }
  function versier(){
    const grid = $("dexGrid"); if (!grid) return;
    const dex = store.get().dex || {};
    grid.querySelectorAll("button.plate").forEach(p => {
      const t = BY_ID.get(p.dataset.n);
      if (!t || !open(t.g) || p.classList.contains("seen")) return;
      const d = dagen(t.id), n = niveau(d);
      p.classList.add("mopen"); if (n) p.classList.add("m-" + n);
      const ft = p.querySelector(".ft");
      if (ft && ft.lastElementChild) ft.lastElementChild.innerHTML = pips(d);
      if (n) p.setAttribute("aria-label", `${t.n}, meesterschap ${NIV[n]}`);
    });
    let s = $("mSam");
    const groepen = openGroepen();
    if (!groepen.length){ if (s) s.remove(); return; }
    const lijst = TARGETS.filter(t => open(t.g) && dex[t.id] && dex[t.id].w > 0), tel = tellers(lijst);
    const wie = vol() ? "alle diergroepen" : groepen.map(g => GROUPS[g].toLowerCase()).join(", ").replace(/, ([^,]*)$/, " en $1");
    if (!s){ s = document.createElement("div"); s.id = "mSam"; s.className = "msam"; grid.parentElement.insertBefore(s, $("dexQuit") || grid); }
    s.innerHTML = `<div class="msam-t"><b>${vol() ? "Laag 2 · Meesterschap" : "Meesterschap"}</b><small>open voor ${esc(wie)}</small></div>
      <div class="msam-n">${["b", "z", "g"].map(n => `<span>${zegel(n)}<b>${tel[n]}</b> ${NIV[n]}</span>`).join("")}</div>`;
  }
  /* rij 65 stap 2: de samenvatting voor de Vitrine; null zolang er nog geen groep open is */
  function stand(){
    const groepen = openGroepen(), dex = store.get().dex || {}; if (!groepen.length) return null;
    const tel = tellers(TARGETS.filter(t => open(t.g) && dex[t.id] && dex[t.id].w > 0));
    return { b: tel.b, z: tel.z, g: tel.g, voor: vol() ? "alle diergroepen" : groepen.map(g => GROUPS[g].toLowerCase()).join(", ").replace(/, ([^,]*)$/, " en $1") };
  }
  function plaatBlok(id){
    const t = BY_ID.get(id), e = (store.get().dex || {})[id];
    if (!t || !open(t.g) || !e || !(e.w > 0)) return "";
    const d = dagen(id), nv = niveau(d), volgende = !nv ? "b" : nv === "b" ? "z" : nv === "z" ? "g" : null;
    const nog = volgende ? NODIG[volgende] - d : 0;
    return `<div class="mblok">
      <div class="mblok-k">${nv ? zegel(nv) : ""}<div><span class="caps">Meesterschap</span><b>${nv ? NIV[nv][0].toUpperCase() + NIV[nv].slice(1) : "Nog geen rand"}</b></div>${pips(d)}</div>
      <p>${!volgende ? "Goud: je hebt deze soort op 7 verschillende dagen goed gedetermineerd."
        : `Op ${d} ${d === 1 ? "dag" : "verschillende dagen"} goed gedetermineerd. Nog ${nog} ${nog === 1 ? "dag" : "dagen"} tot ${NIV[volgende]}.`}</p>
      <p class="fijn">Elke dag telt één keer: in de dagcasus, bij het oefenen of in een duel.</p></div>`;
  }
  /* ---------- update 162: voortgang in de uitslag ----------
     Na een goed gedetermineerde soort uit een groep waar meesterschap open is: hoe ver je bent naar de volgende rand,
     en een klein moment als de plaat net een rand kreeg. Per soort telt één winst per dag; wie dezelfde soort dezelfde
     dag nog eens goed heeft, leest eerlijk dat die dag al telde. De stand is na recordLog(), dus deze casus zit erin.
     Voorbeeld: ?meester=demo&uitslag=rand (net een rand) of &uitslag=dubbel (telde vandaag al). */
  const dagSleutel = ms => { const d = new Date(ms); return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); };
  function vandaagGoed(id){
    const k = dagSleutel(Date.now());
    return (store.get().log || []).filter(e => e && e.w && e.t && idOf(e.s) === id && dagSleutel(e.t) === k).length;
  }
  const EIK = { b: 5, z: 10, g: 25 }, RAND = { b: "bronzen", z: "zilveren", g: "gouden" };
  function uitslagBlok(id, vers){
    const t = BY_ID.get(id);
    if (!t || !open(t.g)) return "";
    let uit = null;
    try { uit = new URLSearchParams(location.search).get("uitslag"); } catch(e){}
    let d = dagen(id);
    const telde = demo && uit === "dubbel" ? false : vandaagGoed(id) <= 1;
    if (demo && uit === "rand") d = NODIG.b;
    if (demo && (uit === "telt" || uit === "dubbel")) d = 3;
    const voor = telde ? Math.max(0, d - 1) : d, nv = niveau(d);
    const nieuw = !!(vers && telde && nv && nv !== niveau(voor));
    const volgende = !nv ? "b" : nv === "b" ? "z" : nv === "z" ? "g" : null;
    const naar = volgende ? `${d} van ${NODIG[volgende]} ${NODIG[volgende] === 1 ? "dag" : "dagen"} naar ${NIV[volgende]}` : "Goud";
    const nog = volgende ? NODIG[volgende] - d : 0;
    const verder = volgende ? ` Nog ${nog} ${nog === 1 ? "juiste determinatie" : "juiste determinaties"} tot ${NIV[volgende]}.` : "";
    let kop, tekst;
    if (nieuw){
      kop = `Nieuwe rand: ${NIV[nv]}!`;
      tekst = `Op ${NODIG[nv]} verschillende dagen goed gedetermineerd. Plaat nº ${dexNo(id)} krijgt een ${RAND[nv]} rand: <b class="nw">+${EIK[nv]} eikels</b>.${verder}`;
    } else if (!volgende){
      kop = "Goud";
      tekst = telde ? "Deze plaat heeft al de gouden rand. Hoger dan goud gaat het niet." : "Deze plaat heeft al de gouden rand.";
    } else if (telde){
      kop = naar;
      tekst = `Goed gedaan!${verder} Elke dag telt één keer: in de dagcasus, bij het oefenen of in een duel.`;
    } else {
      kop = naar;
      tekst = `Deze soort telde vandaag al mee. Per soort telt één keer per dag, dus morgen kan er weer een dag bij.`;
    }
    return `<div class="mres${nieuw ? " nieuw m-" + nv : ""}"${nieuw ? ' role="status"' : ""}>
      <div class="mres-k">${nv ? zegel(nv) : `<span class="mzegel mz-leeg" aria-hidden="true"></span>`}<div><span class="mres-r"><span class="caps">Meesterschap</span>${pips(d)}</span><b>${esc(kop)}</b></div></div>
      <p>${tekst}</p></div>`;
  }

  /* inhaken op het Vestiarium (js/veldboek.js) */
  if (typeof renderDexGrid === "function"){
    const oud = renderDexGrid;
    renderDexGrid = function(){ oud.apply(this, arguments); try { versier(); } catch(e){} };
  }
  if (typeof openPlate === "function"){
    const oudOpen = openPlate;
    openPlate = function(n){
      oudOpen.apply(this, arguments);
      try { const b = plaatBlok(n), note = $("plateSheet").querySelector(".dexnote"); if (b && note) note.insertAdjacentHTML("afterend", b); } catch(e){}
    };
  }

  /* ---------- moment: meesterschap gaat open voor een of meer groepen ---------- */
  const drie = g => `<div class="mdrie" aria-hidden="true">${["b", "z", "g"].map(n =>
    `<span class="mmini m-${n}"><i style="background:var(--g-${g})"></i></span>`).join("")}</div>`;
  const groepNieuw = () => openGroepen().filter(g => !lees(K.groep + g));
  function groepMoment(groepen){
    groepen = groepen || groepNieuw();
    if (!groepen.length) return Promise.resolve();
    groepen.forEach(g => zet(K.groep + g, 1));
    const een = groepen.length === 1, g = groepen[0], nm = GROUPS[g].toLowerCase();
    const n = TARGETS.filter(t => groepen.includes(t.g)).length;
    const brons = TARGETS.filter(t => groepen.includes(t.g) && niveau(dagen(t.id))).length;
    const p = Levels.popup(`
      <span class="caps lvlabel">Nieuw: meesterschap</span>
      <div class="belbadge mbadge">${drie(g)}</div>
      <div class="lvtekst"><h2 id="wachtH">${een ? `Je kent de ${nm}. Ken je ze ook écht?` : "Je kent ze. Ken je ze ook écht?"}</h2>
        <p>${een ? `Je hebt alle ${n} ${nm} gedetermineerd.` : `Je hebt alle ${groepen.map(x => GROUPS[x].toLowerCase()).join(", ").replace(/, ([^,]*)$/, " en $1")} gedetermineerd.`} Daarom gaat nu het volgende doel open: <b>meesterschap</b>.</p></div>
      <ul class="mregels">
        <li>${zegel("b")}<span><b>Brons:</b> op 2 verschillende dagen goed gedetermineerd</span></li>
        <li>${zegel("z")}<span><b>Zilver:</b> op 4 verschillende dagen goed gedetermineerd</span></li>
        <li>${zegel("g")}<span><b>Goud:</b> op 7 verschillende dagen goed gedetermineerd</span></li></ul>
      <p class="mfijn">Elke dag telt één keer per soort: in de dagcasus, bij het oefenen of in een duel. Elke rand levert eikels op.${brons ? ` Wat je eerder al goed had, telt mee: je hebt al <b>${brons} ${brons === 1 ? "rand" : "randen"}</b>.` : ""}</p>
      <div class="mknoppen"><button class="btn" id="lvVerder">${een ? `Bekijk mijn ${nm}` : `Bekijk mijn ${NAAM_V()}`}</button></div>`, "belpop mpop");
    if (vestiKlaar() && typeof Vesti !== "undefined") Vesti.prestatie($("wachtBody"));
    const knop = $("lvVerder");
    if (knop) knop.addEventListener("click", () => setTimeout(() => {
      if (typeof showDex === "function"){ if (een && typeof dexFilter !== "undefined") dexFilter = g; showDex(); }
    }, 50), { once: true });
    return p;
  }
  const NAAM_V = () => (typeof NAAM !== "undefined" && NAAM.vestiarium) || "Vestiarium";

  /* ---------- het grote moment: Laag 2 ---------- */
  const KL = ["#f2c94c", "#f4dc8a", "#d9ad45", "#fff1b8", "#7fd39b", "#e0a774"];
  const confetti = () => `<div class="l2-confetti" aria-hidden="true">${Array.from({ length: 34 }, (_, j) =>
    `<i style="--x:${(j * 37) % 100}%;--y:${3 + (j * 29) % 38}%;--r:${(j * 53) % 360}deg;--d:${(j % 9) * .12}s;background:${KL[j % KL.length]}"></i>`).join("")}</div>`;
  const TROFEE = `<svg viewBox="0 0 120 130" class="l2-trofee"><defs><linearGradient id="l2tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".35" stop-color="#e2b84e"/><stop offset=".65" stop-color="#9c6e1e"/><stop offset="1" stop-color="#ecc865"/></linearGradient></defs>
    <path d="M30 14h60v26c0 22-13 38-30 38S30 62 30 40z" fill="url(#l2tg)" stroke="#6b4a12" stroke-width="2.5"/>
    <path d="M30 22H14c0 18 8 28 20 30M90 22h16c0 18-8 28-20 30" fill="none" stroke="url(#l2tg)" stroke-width="7" stroke-linecap="round"/>
    <path d="M52 78h16l3 18H49z" fill="url(#l2tg)" stroke="#6b4a12" stroke-width="2"/><rect x="34" y="96" width="52" height="14" rx="3" fill="#7a5512"/><rect x="28" y="110" width="64" height="10" rx="3" fill="#5a3f0e"/>
    <path d="M60 28l4.6 9.3 10.3 1.5-7.4 7.3 1.7 10.2L60 51.5l-9.2 4.8 1.7-10.2-7.4-7.3 10.3-1.5z" fill="#fff8dc"/></svg>`;
  const rustig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* de ring: per diergroep een vlak in het midden van zijn stuk, daartussen een overgang naar de volgende groep */
  function ringStops(){
    const N = TARGETS.length, groepen = Object.keys(GROUPS).map(g => [g, TARGETS.filter(t => t.g === g).length]).filter(x => x[1]);
    let al = 0; const stops = [];
    for (const [g, n] of groepen){
      const d = n / N * 360, m = Math.min(d * .3, 6);
      stops.push(`var(--g-${g}) ${(al + m).toFixed(1)}deg`, `var(--g-${g}) ${(al + d - m).toFixed(1)}deg`);
      al += d;
    }
    return stops.join(", ");
  }
  const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
  function volTekst(al){
    const N = TARGETS.length;
    if (!al) return `Alle ${N} beschermde soorten staan in je ${NAAM_V()}. Elke plaat heb je zelf verdiend, casus voor casus.`;
    let d = server().vol_op ? new Date(server().vol_op) : null;
    if (!d){ const a = awards()["T:ALL"]; if (typeof a === "string") d = new Date(a + "T12:00:00"); }
    const wanneer = !d || Date.now() - d.getTime() < 7 * 864e5 ? "Afgelopen week" : `Op ${d.getDate()} ${MAANDEN[d.getMonth()]}`;
    return `${wanneer} maakte je je ${NAAM_V()} vol: alle ${N} beschermde soorten, elke plaat zelf verdiend. Daar hoort vanaf nu een beloning bij.`;
  }

  let l2bezig = false;
  function laag2(al){
    if (l2bezig) return Promise.resolve();
    l2bezig = true;
    zet(K.laag2, 1);
    Object.keys(GROUPS).forEach(g => zet(K.groep + g, 1));   // Laag 2 zet alle groepen open; geen losse groepsmomenten meer
    const N = TARGETS.length, me = typeof Profiel !== "undefined" ? Profiel.mijn() : {};
    const ik = { avatar: me.avatar, color: me.color, niveau: me.niveau, name: me.name || (acc() && acc().name) || "?" };
    const metNaam = !!acc();
    return new Promise(klaar => {
      const o = document.createElement("div");
      o.id = "meesterPop"; o.className = "overlay l2pop"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-labelledby", "l2H");
      document.body.appendChild(o);
      let stap = 0, raf = 0;
      const timers = [];
      const esc_ = e => { if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); dicht(); } };
      document.addEventListener("keydown", esc_, true);
      function dicht(){
        cancelAnimationFrame(raf); timers.forEach(clearTimeout);
        document.removeEventListener("keydown", esc_, true);
        o.remove(); l2bezig = false; klaar();
      }
      function toon(n){
        stap = n; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers.length = 0;
        o.dataset.stap = n;
        if (n === 1){
          o.innerHTML = `<div class="l2 l2-1"><div class="l2-ringvak"><div class="l2-ring" aria-hidden="true"><div class="l2-ringspoor"></div>
              <div class="l2-ringkleur" style="background:conic-gradient(${ringStops()});--tot:0deg"></div><i class="l2-kop"></i></div>
              <div class="l2-midden"><b class="l2-teller" id="l2Tel">0<small> / ${N}</small></b><span>soorten</span></div></div>
            <p class="l2-sub" id="l2H">${esc(`Je ${NAAM_V()} loopt vol…`)}</p>
            <div class="l2-legenda" aria-hidden="true">${Object.keys(GROUPS).map(g => `<span><i style="background:var(--g-${g})"></i>${GROUPS[g]}</span>`).join("")}</div>
            <p class="l2-klein">Tik om verder te gaan</p></div>`;
          const kleur = o.querySelector(".l2-ringkleur"), kop = o.querySelector(".l2-kop"), tel = $("l2Tel"), ring = o.querySelector(".l2-ring");
          const zetF = f => {
            kleur.style.setProperty("--tot", (f * 360).toFixed(1) + "deg");
            kop.style.setProperty("--hoek", (f * 360).toFixed(1) + "deg");
            tel.firstChild.textContent = String(Math.round(f * N));
          };
          const af = () => { zetF(1); ring.classList.add("rond"); $("l2H").textContent = `Je ${NAAM_V()} is vol.`; };
          if (rustig()){ af(); }
          else {
            const t0 = performance.now(), duur = 3000, z = x => 1 - Math.pow(1 - x, 2.2);
            const loop = nu => { const x = Math.min(1, (nu - t0) / duur); zetF(z(x)); if (x < 1) raf = requestAnimationFrame(loop); else af(); };
            raf = requestAnimationFrame(loop);
          }
          o.onclick = () => { if (stap !== 1) return; if (!ring.classList.contains("rond")){ cancelAnimationFrame(raf); af(); timers.push(setTimeout(() => toon(2), 600)); } else toon(2); };
          return;
        }
        o.onclick = null;
        if (n === 2){
          o.innerHTML = `<div class="l2 l2-2"><div class="l2-stralen" aria-hidden="true"></div>${confetti()}
            <div class="l2-vesti" aria-hidden="true">${vestiKlaar() ? VESTI_TEKENING.heel.juicht : TROFEE}</div>
            <div class="l2-tekst"><span class="caps l2-label">${al ? "Nieuw: Laag 2" : `${esc(NAAM_V())} compleet`}</span>
              <h2 id="l2H">Meester van het ${esc(NAAM_V())}</h2><p>${esc(volTekst(al))}</p></div>
            <button class="btn l2-knop" id="l2Verder">Verder</button></div>`;
        }
        if (n === 3){
          const mini = avatarSVG(Object.assign({ frame: "meester" }, ik), "avatar");
          o.innerHTML = `<div class="l2 l2-3"><div class="l2-stralen zacht" aria-hidden="true"></div>
            <span class="caps l2-label">Je beloning</span>
            <div class="l2-avatar">${avatarSVG(Object.assign({ frame: "meester" }, ik), "avatar")}</div>
            <div class="l2-tekst"><h2 id="l2H">Lijst ‘Meester van het ${esc(NAAM_V())}’</h2>
              <p>Een kring van gouden platen om je avatar. Alleen voor wie het hele ${esc(NAAM_V())} vulde: <b>niet te koop</b>.</p></div>
            ${metNaam ? `<div class="l2-rij"><div class="l2-mini">${mini}<span><b>${esc(ik.name)}</b><small>Zo zien anderen je in de ranglijst</small></span></div></div>
            <p class="l2-melding" id="l2Mld" aria-live="polite"></p>
            <div class="l2-knoppen"><button class="btn" id="l2Zet">Zet de lijst aan</button><button class="btn ghost" id="l2Verder">Later</button></div>`
            : `<p class="l2-klein">Kies een spelersnaam om de lijst te gebruiken. Hij wacht op je in Mijn profiel.</p><div class="l2-knoppen"><button class="btn" id="l2Verder">Verder</button></div>`}</div>`;
          const zk = $("l2Zet");
          if (zk) zk.onclick = async () => {
            zk.disabled = true; zk.textContent = "Even geduld…";
            let ok = false;
            for (let i = 0; i < 3 && !ok; i++){
              ok = typeof Profiel !== "undefined" && Profiel.kiesLijst ? await Profiel.kiesLijst("meester") : false;
              if (!ok){ await haal(); await new Promise(r => setTimeout(r, 1200)); }
            }
            if (ok){ zk.textContent = "✓ De lijst staat aan"; $("l2Verder").textContent = "Verder"; }
            else { zk.hidden = true; $("l2Mld").textContent = "Dat lukte nu niet. Je vindt de lijst in Mijn profiel."; $("l2Verder").textContent = "Verder"; }
          };
        }
        if (n === 4){
          const tel = tellers(TARGETS);
          o.innerHTML = `<div class="l2 l2-4"><span class="caps l2-label">Laag 2</span>
            <div class="l2-drie" aria-hidden="true">${["b", "z", "g"].map(x => `<span class="l2-plaat m-${x}"><i></i></span>`).join("")}</div>
            <div class="l2-tekst"><h2 id="l2H">Nu begint het echte meesterschap</h2>
              <p>Laag 1 was alle dieren vinden. In laag 2 verdien je per plaat een rand, tot je elke plaat goud hebt:</p></div>
            <ul class="mregels l2-regels">
              <li>${zegel("b")}<span><b>Brons:</b> op 2 verschillende dagen goed gedetermineerd</span></li>
              <li>${zegel("z")}<span><b>Zilver:</b> op 4 verschillende dagen goed gedetermineerd</span></li>
              <li>${zegel("g")}<span><b>Goud:</b> op 7 verschillende dagen goed gedetermineerd</span></li></ul>
            <div class="mlaag">${["b", "z", "g"].map(x => `<div>${zegel(x)}<b>${tel[x]}</b><small>${NIV[x]}</small></div>`).join("")}</div>
            <div class="mbalk"><i style="width:${Math.max(tel.g ? 2 : 0, tel.g / N * 100).toFixed(1)}%"></i></div>
            <p class="mfijn"><b>${tel.g} van ${N}</b> platen goud. Elke dag telt één keer per soort: in de dagcasus, bij het oefenen of in een duel. Elke rand levert eikels op: brons 5, zilver 10, goud 25.</p>
            <button class="btn l2-knop" id="l2Verder">Naar mijn ${esc(NAAM_V())}</button></div>`;
        }
        const v = $("l2Verder");
        if (v){ v.onclick = () => { if (n < 4) toon(n + 1); else { dicht(); if (typeof showDex === "function") showDex(); } }; v.focus({ preventScroll: true }); }
      }
      toon(1);
    });
  }

  /* ---------- wanneer ---------- */
  const laag2Nodig = () => (demo ? demo === "laag2" || demo === "al" : vol()) && !lees(K.laag2);
  /* na een spel, als de trofeeën (js/veldboek.js) zijn weggeklikt: eerst een vol Vestiarium, anders een geopende groep */
  async function naTrofeeen(keys){
    keys = keys || [];
    await haal().catch(() => null);
    if (laag2Nodig() && keys.includes("T:ALL")) return laag2(false);
    if (laag2Nodig()) return laag2(true);
    if (keys.some(k => /^T:[A-Z]$/.test(k)) && groepNieuw().length) return groepMoment();
  }
  /* bij het openen (wachtrij): wie al vol had of al groepen compleet had toen dit live ging */
  if (typeof Wachtrij !== "undefined"){
    Wachtrij.voeg({ id: "meesterlaag2", prio: 1.32,
      async kan(){ if (!demo && !acc() && !vol()) return false; if (!demo) await haal(); return laag2Nodig(); },
      toon(){ return laag2(demo !== "laag2"); } });
    Wachtrij.voeg({ id: "meestergroep", prio: 1.34,
      async kan(){ if (demo) return demo === "groep"; if (laag2Nodig()) return false; return groepNieuw().length > 0; },
      toon(){ return groepMoment(demo === "groep" ? ["B"] : null); } });
  }
  /* na elk spel de stand van de server ophalen (duels en andere apparaten tellen mee) */
  function naSpel(){ setTimeout(() => haal(), 2500); }

  return { stand, zegel, dagen, niveau, open, vol, haal, naSpel, naTrofeeen, laag2, groepMoment, versier, uitslagBlok, rand, RANDNAAM, randKnoppen, doel };
})();
