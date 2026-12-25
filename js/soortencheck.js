/* Vestigia – Soortkennischeck (update 176) met de rups als beloning (update 231).
   Een korte check op vaste momenten. De server (Vestigia-database, SQL 090) bepaalt of er een check voor je klaarstaat,
   trekt de vragen en rekent na; de app krijgt nooit te horen wat goed is en toont dat dus ook nooit.
   Regels:
     · je eerste keuze telt; daarna alleen nog hoe zeker je bent (de tijd staat dan stil)
     · 20 seconden per vraag; de klok loopt door in een ander tabblad, en na herladen ga je verder bij de volgende vraag
     · elk antwoord gaat meteen naar de server; lukt dat niet, dan blijft het bewaard en gaat het later alsnog
     · na een nieuw scherm tellen tikken 300 ms niet (dubbeltik)
   Rij 280 (25 december 2026): eerst spelen. De check staat als kaart onder de uitslag van de dagcasus. Alleen in de laatste
   drie dagen, of als je al begonnen was, opent hij vanzelf (wachtrij, los). Na ‘Later’ is het drie dagen stil; op de laatste
   dag vragen we het altijd nog één keer. Voorbeeld zonder server: ?check=demo */
"use strict";
const Soortencheck = (() => {
  const LATER = "vestigia:check-later", OPEN = "vestigia:check-open";
  const DEMO = /[?&]check=demo\b/.test(location.search);
  const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
  const zet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  const wacht = ms => new Promise(r => setTimeout(r, ms));
  const speler = () => online.enabled ? online.player() : null;

  /* ---------- server (of het voorbeeld) ---------- */
  const DEMO_VRAGEN = [
    ["In een weiland staat een dier met een dikke, witte vacht. Het blaat.", ["Schaap", "Koe", "Paard", "Ezel"]],
    ["Op een erf scharrelt een vogel met een rode kam. ’s Ochtends vroeg kraait hij luid.", ["Gans", "Haan", "Kalkoen", "Eend"]],
    ["In een mand ligt een dier met snorharen te spinnen.", ["Hond", "Cavia", "Kat", "Konijn"]] ];
  const demoServer = {
    lw_check_status: () => ({ open: true, meetmoment: "demo", bezig: false, aantal: 16 }),
    lw_check_begin: () => ({ check: "demo", aantal: 3, volgende: 1, seconden: 20 }),
    lw_check_vraag: a => ({ nr: a.p_nr, tekst: DEMO_VRAGEN[a.p_nr - 1][0] + " Welke soort is het?", opties: DEMO_VRAGEN[a.p_nr - 1][1] }),
    lw_check_klaar: () => ({ avatar: "lw-rups", zelfinschatting: true, achtergrond: true })
  };
  async function rpc(fn, extra){
    if (DEMO){ await wacht(120); return demoServer[fn] ? demoServer[fn](extra || {}) : null; }
    const p = speler(); if (!p) throw Object.assign(new Error("Geen speler"), { status: 401 });
    return online.rpc(fn, Object.assign({ p_id: p.id, p_key: p.key }, extra || {}));
  }
  const tijdelijk = e => !e || !e.status || e.status >= 500 || e.status === 429;   // geen internet of storing: later opnieuw

  /* Wat nog naar de server moet: antwoorden, stoppen en ‘ik doe niet mee’. Op volgorde, één tegelijk. */
  let rij = Promise.resolve();
  function bewaar(fn, a){ if (DEMO) return; const l = lees(OPEN) || []; l.push({ fn, a }); zet(OPEN, l); }
  function verstuur(){
    const klus = rij.then(async () => {
      for (;;){
        const l = lees(OPEN) || []; if (!l.length) return;
        try { await rpc(l[0].fn, l[0].a); } catch(e){ if (tijdelijk(e)) throw e; }     // geweigerd: niet eindeloos herhalen
        zet(OPEN, (lees(OPEN) || []).slice(1));
      }
    });
    rij = klus.catch(() => {});
    return klus;
  }

  /* ---------- scherm ---------- */
  let root = null, S0 = null, tik = null, vrijNa = 0, klaarCb = null, stil = [];
  function open(){
    root = document.createElement("div");
    root.id = "soortencheck"; root.className = "sck"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Soortkennischeck");
    stil = [...document.body.children].filter(el => !el.inert && !/^(SCRIPT|STYLE|LINK)$/.test(el.tagName));
    stil.forEach(el => { el.inert = true; });
    document.body.appendChild(root); document.documentElement.classList.add("sck-open");
  }
  function sluit(){
    stopKlok();
    if (root) root.remove(); root = null;
    stil.forEach(el => { el.inert = false; }); stil = [];
    document.documentElement.classList.remove("sck-open");
    const cb = klaarCb; klaarCb = null; if (cb) cb();
  }
  function teken(html, cls){
    root.innerHTML = `<div class="sck-in ${cls || ""}">${html}</div>`;
    root.scrollTop = 0; vrijNa = Date.now() + 300;
    const k = root.querySelector("[data-kop]"); if (k){ k.tabIndex = -1; k.focus({ preventScroll: true }); }
  }
  const el = s => root.querySelector(s);
  /* tik met rem tegen dubbeltikken */
  const op = (s, f) => root.querySelectorAll(s).forEach(b => b.addEventListener("click", e => { if (Date.now() >= vrijNa) f(b, e); }));

  /* ---------- 1. start ---------- */
  function start(st){
    const laatste = over(st) <= 0, later = laatste ? "Later vandaag" : "Later deze week";
    S0 = { st };
    if (st.bezig) teken(`<h1 data-kop>Maak je check af</h1>
      <p class="sck-p">Je was al begonnen met de Soortkennischeck. Je gaat verder bij de volgende vraag.</p>
      <button class="sck-knop" data-ga>Ga verder</button><button class="sck-link" data-later>${later}</button>`);
    else teken(`<h1 data-kop>Doe mee aan de Soortkennischeck</h1>
      <p class="sck-p">${st.aantal} korte vragen, ongeveer 5 minuten. Zo zien we wat spelers in een jaar leren.</p>
      <div class="sck-kaart"><div>Je krijgt 20 seconden per vraag. Je eerste keuze telt.</div>
        <div>Weet je het niet? Gok dan, en kies daarna ‘Gok’. Zoek niets op.</div>
        <div>Sommige vragen en antwoorden gaan over soorten die niet in Vestigia zitten.</div>
        <div>Je ziet geen goed of fout. We gebruiken de antwoorden alleen voor cijfers over de hele groep.</div></div>
      <p class="sck-p">Rond je de check af, dan krijg je een avatar die niet te koop is. Je score telt daarvoor niet mee.</p>
      <button class="sck-knop" data-voorbeeld>Begin met een voorbeeld</button>
      <button class="sck-link" data-later>${later}</button><button class="sck-link" data-niet>Ik doe deze keer niet mee</button>`);
    op("[data-voorbeeld]", voorbeeld);
    op("[data-ga]", begin);
    op("[data-later]", () => { uitstel(st); sluit(); });
    op("[data-niet]", () => { bewaar("lw_check_afslaan", {}); verstuur().catch(() => {}); sluit(); });
  }

  /* ---------- 2. voorbeeldvraag: telt niet mee en gaat niet naar de server ---------- */
  function voorbeeld(){
    S0.voorbeeld = true; S0.nr = 0;
    vraag({ tekst: "In een weiland staat een groot, zwart-wit gevlekt dier te grazen. Het loeit. Welke soort is het?", opties: ["Paard", "Schaap", "Koe", "Geit"] });
  }
  function naVoorbeeld(){
    teken(`<div class="sck-midden"><h1 data-kop>Zo werkt elke vraag</h1>
      <p class="sck-p">Vanaf nu telt het mee. Er komen ${S0.st.aantal} vragen.</p></div>
      <button class="sck-knop" data-ga>Start de check</button>`);
    op("[data-ga]", begin);
  }

  /* ---------- 3. de vragen ---------- */
  /* blijft proberen zolang er geen verbinding is; de tijd van een vraag begint pas als hij in beeld staat */
  async function volhouden(f){
    for (let n = 0; ; n++){
      try { return await f(); }
      catch(e){
        if (!root) return null;
        if (!tijdelijk(e)) throw e;
        const m = el(".sck-laden"); if (m) m.textContent = "Geen verbinding. We proberen het zo opnieuw.";
        await wacht(Math.min(1500 + n * 1000, 5000));
        if (!root) return null;
      }
    }
  }
  const laden = () => teken(`<p class="sck-laden" role="status">Even laden…</p>`);
  function mis(e){
    if (!root) return;
    teken(`<div class="sck-midden"><h1 data-kop>De check kan nu niet verder</h1><p class="sck-p">Probeer het later opnieuw. Wat je al invulde, is bewaard.</p></div><button class="sck-knop" data-dicht>Naar Vestigia</button>`);
    op("[data-dicht]", sluit);
  }
  async function begin(){
    laden();
    try {
      /* eerst de casus van net versturen: de server kiest soorten op wat je al speelde */
      const b = await volhouden(async () => { await verstuur(); if (!DEMO) await online.flush().catch(() => {}); return rpc("lw_check_begin"); });
      if (!b) return;
      Object.assign(S0, { voorbeeld: false, check: b.check, aantal: b.aantal, nr: b.volgende });
      await haalVraag();
    } catch(e){ mis(e); }
  }
  async function haalVraag(){
    try {
      if (S0.nr > S0.aantal) return await klaar();
      const v = await volhouden(async () => { await verstuur(); return rpc("lw_check_vraag", { p_check: S0.check, p_nr: S0.nr }); });
      if (v && root) vraag(v);
    } catch(e){ mis(e); }
  }
  function stopKlok(){ clearInterval(tik); tik = null; }
  const R = 119.4;                                   // omtrek van de ring (straal 19)
  function vraag(v){
    stopKlok();
    const m = /^(.*\S)\s+(Welke soort is (?:het|dit)\?)$/s.exec(v.tekst) || [0, v.tekst, "Welke soort is het?"];
    const n = S0.voorbeeld ? 0 : S0.nr / S0.aantal * 100;
    teken(`<div class="sck-top"><button data-stop>${S0.voorbeeld ? "Terug" : "Stoppen"}</button><span>${S0.voorbeeld ? "Voorbeeld" : `Vraag ${S0.nr} van ${S0.aantal}`}</span>
        <div class="sck-klok" role="timer" aria-label="Tijd over"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="loop" cx="22" cy="22" r="19" stroke-dasharray="${R} 200"/></svg><b>20</b></div></div>
      <div class="sck-balk"><i style="width:${n}%"></i></div>
      ${S0.voorbeeld ? `<p class="sck-vb">Even oefenen, dit telt niet mee</p>` : ""}
      <p class="sck-vraag" data-kop>${esc(m[1])}</p><p class="sck-zin">${esc(m[2])}</p>
      <div class="sck-opties">${v.opties.map((o, i) => `<button data-plek="${i}">${esc(o)}</button>`).join("")}</div><div class="sck-na" aria-live="polite"></div>`);
    const t0 = Date.now(); S0.bezig = true;
    op("[data-stop]", S0.voorbeeld ? () => { stopKlok(); start(S0.st); } : vraagStop);
    op("[data-plek]", b => { if (S0.bezig) gekozen(b, Date.now() - t0); });
    const loop = () => {
      const over = Math.max(0, 20000 - (Date.now() - t0));
      const c = el(".loop"), b = el(".sck-klok b"); if (!c) return stopKlok();
      c.setAttribute("stroke-dasharray", `${(over / 20000 * R).toFixed(1)} 200`); b.textContent = Math.ceil(over / 1000);
      el(".sck-klok").classList.toggle("bijna", over <= 5000);
      if (!over){ c.style.display = "none"; om(); }
    };
    tik = setInterval(loop, 100); loop();
  }
  function antwoord(plek, ms, zek){
    if (S0.voorbeeld) return;
    bewaar("lw_check_antwoord", { p_check: S0.check, p_nr: S0.nr, p_plek: plek, p_ms: ms, p_zekerheid: zek || null });
    verstuur().catch(() => {});
  }
  function verder(){ if (S0.voorbeeld) return naVoorbeeld(); S0.nr++; laden(); haalVraag(); }
  function gekozen(b, ms){
    if (ms > 20000) return om();
    S0.bezig = false; stopKlok(); vrijNa = Date.now() + 300;
    const plek = +b.dataset.plek;
    b.classList.add("aan"); b.setAttribute("aria-pressed", "true");
    el(".sck-opties").classList.add("stil"); root.querySelectorAll("[data-plek]").forEach(x => { x.disabled = true; });
    el(".sck-klok").style.visibility = "hidden";
    antwoord(plek, ms);
    el(".sck-na").innerHTML = `<h2>Hoe zeker ben je?</h2><div class="sck-drie"><button data-zek="zeker">Zeker</button><button data-zek="twijfel">Twijfel</button><button data-zek="gok">Gok</button></div>`;
    op("[data-zek]", z => { vrijNa = Infinity; antwoord(plek, ms, z.dataset.zek); verder(); });
    inBeeld();
  }
  function om(){
    if (!S0.bezig) return;
    S0.bezig = false; stopKlok(); vrijNa = Date.now() + 300;
    el(".sck-opties").classList.add("stil"); root.querySelectorAll("[data-plek]").forEach(x => { x.disabled = true; });
    antwoord(null, null);
    el(".sck-na").innerHTML = `<h2>De tijd is om</h2><button class="sck-knop" data-volgende>${S0.voorbeeld ? "Verder" : S0.nr === S0.aantal ? "Verder" : "Volgende vraag"}</button>`;
    op("[data-volgende]", () => { vrijNa = Infinity; verder(); });
    inBeeld();
  }
  const inBeeld = () => { const n = el(".sck-na"); if (n) n.scrollIntoView({ block: "nearest" }); };

  /* ---------- stoppen: eerst bevestigen; de tijd loopt door ---------- */
  function vraagStop(){
    if (el(".sck-dlg")) return;
    const d = document.createElement("div");
    d.className = "sck-dlg"; d.setAttribute("role", "alertdialog"); d.setAttribute("aria-labelledby", "sckStopH");
    d.innerHTML = `<div><h1 id="sckStopH">Stoppen met de check?</h1><p class="sck-p">Je kunt deze check daarna niet meer afmaken en krijgt de avatar niet. De tijd loopt door.</p>
      <button class="sck-knop" data-door>Ga verder</button><button class="sck-link" data-echt>Stoppen</button></div>`;
    root.appendChild(d); d.querySelector("[data-door]").focus();
    d.querySelector("[data-door]").onclick = () => d.remove();
    d.querySelector("[data-echt]").onclick = () => {
      bewaar("lw_check_stop", { p_check: S0.check }); verstuur().catch(() => {});
      sluit(); toast("Je bent gestopt met de check.");
    };
  }

  /* ---------- 4. over jou en bedankt ---------- */
  async function klaar(){
    const r = await volhouden(async () => { await verstuur(); return rpc("lw_check_klaar", { p_check: S0.check }); });
    if (!r || !root) return;
    if (!DEMO && typeof Profiel !== "undefined") try { Profiel.haalAlles(); } catch(e){}
    if (r.zelfinschatting || r.achtergrond) overJou(r); else bedankt(r);
  }
  function overJou(r){
    let zelf = null, bio = null;
    const twee = r.zelfinschatting && r.achtergrond;
    teken(`<h1 data-kop>${twee ? "Nog twee vragen over jou" : "Nog één vraag over jou"}</h1><p class="sck-p">${twee ? "Allebei vrijwillig." : "Vrijwillig."}</p>
      ${r.zelfinschatting ? `<h2>Hoe zeker voel je je bij het herkennen van beschermde soorten in je werk of in de natuur?</h2>
        <div class="sck-schaal">${[1, 2, 3, 4, 5].map(i => `<button data-zelf="${i}" aria-pressed="false">${i}</button>`).join("")}</div>
        <div class="sck-uit"><span>Heel onzeker</span><span>Heel zeker</span></div>
        <button class="sck-link sck-nvt" data-zelf="0" aria-pressed="false">Weet ik niet of niet van toepassing</button>` : ""}
      ${r.achtergrond ? `<h2>Volg of volgde je een opleiding in de biologie of ecologie, of werk je daarin?</h2>
        <div class="sck-twee"><button data-bio="biologie" aria-pressed="false">Ja</button><button data-bio="geen_biologie" aria-pressed="false">Nee</button></div>` : ""}
      <button class="sck-knop" data-klaar>Klaar</button>`);
    /* nog eens tikken haalt je keuze weer weg: de vragen zijn vrijwillig */
    const kies = (attr, b) => { const uit = b.classList.contains("aan");
      root.querySelectorAll(`[${attr}]`).forEach(x => { x.classList.remove("aan"); x.setAttribute("aria-pressed", "false"); });
      if (uit) return null; b.classList.add("aan"); b.setAttribute("aria-pressed", "true"); return b; };
    op("[data-zelf]", b => { const k = kies("data-zelf", b); zelf = k ? +k.dataset.zelf || null : null; });
    op("[data-bio]", b => { const k = kies("data-bio", b); bio = k ? k.dataset.bio : null; });
    op("[data-klaar]", () => {
      if (zelf || bio){ bewaar("lw_check_overjou", { p_check: S0.check, p_zelfinschatting: zelf, p_achtergrond: bio }); verstuur().catch(() => {}); }
      bedankt(r);
    });
  }
  function bedankt(r){
    const a = AVATARS[r.avatar] ? r.avatar : null, me = Profiel.mijn() || {};
    teken(`<div class="sck-midden">${a ? avatarSVG({ avatar: a, color: me.color }, "sck-av") : ""}<h1 data-kop>Bedankt, je deed mee!</h1>
      <p class="sck-p">${a === "lw-rups" ? "Deze rups is van jou. Hij groeit verder als je ook aan de volgende check meedoet." : a ? "Deze avatar is van jou." : "Je antwoorden zijn binnen."}</p></div>
      ${a ? `<button class="sck-knop" data-kies>Kies als avatar</button><button class="sck-link" data-dicht>Naar Vestigia</button>` : `<button class="sck-knop" data-dicht>Naar Vestigia</button>`}`);
    op("[data-dicht]", sluit);
    op("[data-kies]", async () => {
      vrijNa = Infinity; sluit();
      const ok = DEMO || await Profiel.kiesAvatar(a);
      toast(ok ? "De rups staat nu als je avatar." : "Dat lukte nu niet. Je vindt de rups in de shop bij Avatars, onder Verdiend.");
    });
  }

  /* ---------- wanneer vragen we het? ---------- */
  const RUST = 3, DRINGEND = 2;                    // dagen stil na ‘Later’; vanaf zoveel dagen vóór het einde opent hij vanzelf
  const dagVan = t => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Amsterdam" }).format(new Date(t));
  const eersteDagcasus = () => (store.get().log || []).reduce((a, e) => e && e.m === "daily" && e.t && (!a || e.t < a) ? e.t : a, 0);
  /* hoeveel dagen nog na vandaag. De starttest is persoonlijk: tot zeven dagen na je eerste dagcasus (de server bewaakt dat) */
  function over(st){
    let tot = st.tot || null;
    const e = st.meetmoment === "start" ? eersteDagcasus() : 0;
    if (e){ const eigen = dagVan(e + 6 * DAY); if (!tot || eigen < tot) tot = eigen; }
    return tot ? Math.round((Date.parse(tot) - Date.parse(dagVan(Date.now()))) / DAY) : 99;
  }
  const uitstel = st => { if (!DEMO && over(st) > 0) zet(LATER, todayIndex()); };
  function stilNu(st){
    if (over(st) < 0 && !st.bezig) return true;               // starttest: de laatste dag was gisteren, dan niet nóg een keer
    const l = lees(LATER); if (!Number.isInteger(l)) return false;
    const d = todayIndex() - l; if (d < 0) return false;
    return d === 0 || (d < RUST && !st.bezig && over(st) > 0);
  }
  /* wat de server zegt, hooguit één keer per dag opnieuw gevraagd zolang de app open blijft */
  let klaarStaat = null, gevraagd = null;
  async function haal(opnieuw){
    if (DEMO) return klaarStaat = demoServer.lw_check_status();
    if (!speler() || Date.now() < Date.parse("2027-01-18T00:00:00+01:00")) return null;
    if (!opnieuw && gevraagd === todayIndex()) return klaarStaat;
    if ((lees(OPEN) || []).length) await verstuur();             // geen verbinding: dan ook geen check
    const st = await rpc("lw_check_status");
    gevraagd = todayIndex(); return klaarStaat = st && st.open ? st : null;
  }
  const toon = st => new Promise(res => { klaarCb = () => { gevraagd = null; klaarStaat = null; res(); }; open(); start(st); });

  Wachtrij.voeg({ id: "soortencheck", prio: 1.3,
    async kan(){
      const st = await haal(true);
      if (DEMO) return true;
      return !!st && !stilNu(st) && (!!st.bezig || over(st) <= DRINGEND);
    },
    toon: () => toon(klaarStaat) });

  /* ---------- de kaart onder de uitslag van de dagcasus van vandaag ---------- */
  async function kaart(el, dag){
    if (!el || DEMO || dag !== todayIndex() || !speler()) return;
    const eerste = eersteDagcasus();
    if (!eerste || dagVan(eerste) === dagVan(Date.now())) return;          // niet op je allereerste dag (besluit 19)
    let st = null; try { st = await haal(); } catch(e){ return; }
    if (!st || stilNu(st) || !el.isConnected) return;
    el.innerHTML = `<b>${st.bezig ? "Maak je Soortkennischeck af" : "Doe mee aan de Soortkennischeck"}</b>
      <p>${st.bezig ? "Je gaat verder bij de volgende vraag." : `${st.aantal} korte vragen, ongeveer 5 minuten. Daarna krijg je een avatar die niet te koop is.`}</p>
      <div><button class="btn" type="button" data-mee>${st.bezig ? "Ga verder" : "Doe mee"}</button><button class="linklike" type="button" data-straks>Later</button></div>`;
    el.hidden = false;
    el.querySelector("[data-mee]").onclick = async () => { el.hidden = true; await toon(st); kaart(el, dag); };
    el.querySelector("[data-straks]").onclick = () => { uitstel(st); el.hidden = true; };
  }

  return { toon, kaart };
})();
