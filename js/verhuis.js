/* Vestigia – het verhuisloket (rij 188). Vestigia verhuist naar een eigen adres; dezelfde code draait op het oude én het nieuwe.
   De browser bewaart je sleutel per adres, dus op het nieuwe adres begint de app leeg. Daarom neem je hem hier mee, met een
   koppelcode (js/apparaat.js, SQL 019). Er wordt op het oude adres nooit iets gewist.
   Instellen in config.js (verhuizing): oud = de oude hosts, terug = het oude adres, nieuw = het nieuwe adres, stand =
     "uit"    niets te zien (zo staat het tot de verhuizing);
     "balk"   het oude adres werkt gewoon door, met een balk ‘Verhuis mee’;
     "loket"  op het oude adres kun je alleen nog verhuizen.
   Wie op het oude adres nog niets heeft (nieuwe speler, uitnodiging), gaat bij balk en loket meteen door, met de hele link.
   Dit bestand laadt vóór league.js, duel.js en apparaat.js: die halen hun codes uit het adres.
   iPhone: de app op het beginscherm opent een ander adres in een los venstertje met een eigen geheugen. Een code die daar
   gebruikt wordt, is kwijt. Daarom kopieer je daar een link voor Safari, en zet je de nieuwe app daarna op je beginscherm. */
"use strict";

const Verhuis = (() => {
  const C = (window.VESTIGIA_CONFIG || {}).verhuizing || {};
  const K = { in: "vestigia:verhuisIn", oud: "vestigia:verhuisOud", gemeld: "vestigia:verhuisGemeld", hier: "vestigia:verhuisd", na: "vestigia:verhuisNa" };
  const lees = (k, bak) => { try { return JSON.parse((bak || localStorage).getItem(k)); } catch(e){ return null; } };
  const zet = (k, v, bak) => { try { v === null ? (bak || localStorage).removeItem(k) : (bak || localStorage).setItem(k, JSON.stringify(v)); } catch(e){} };
  let stand = C.stand || "uit", nieuw = null;
  try { nieuw = new URL(C.nieuw); } catch(e){ stand = "uit"; }
  /* alleen in de testversie: ?verhuis=balk, loket of uit (om op het oude testadres eerst een speler te maken), tot je de app sluit */
  if ((window.VESTIGIA_CONFIG || {}).test && stand !== "uit") try {
    const w = new URLSearchParams(location.search).get("verhuis");
    if (["balk", "loket", "uit"].includes(w)) sessionStorage.setItem("vestigia:verhuisproef", w);
    stand = sessionStorage.getItem("vestigia:verhuisproef") || stand;
  } catch(e){}
  const oud = stand !== "uit" && (C.oud || []).includes(location.host) && location.host !== nieuw.host;
  const opNieuw = stand !== "uit" && location.host === nieuw.host;
  /* ?haal=1: van het nieuwe adres teruggestuurd om je voortgang op te halen. Dan staat het loket er ook tijdens de balk, en ga je
     niet meteen weer door als er in deze browser niets staat */
  const haal = oud && (() => { try { return new URLSearchParams(location.search).get("haal") === "1"; } catch(e){ return false; } })();
  const loket = () => oud && (stand === "loket" || haal);
  const alsApp = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  const iosApp = () => ios() && alsApp();
  const adres = nieuw ? (nieuw.host + nieuw.pathname).replace(/\/$/, "") : "";

  /* wat er achter het adres stond (uitnodiging, duel, league), zonder resten van het koppelen of de proef */
  const zoek = (() => { try { const u = new URLSearchParams(location.search); u.delete("koppel"); u.delete("verhuis"); u.delete("haal"); const s = u.toString(); return s ? "?" + s : ""; } catch(e){ return ""; } })();
  const naar = hash => nieuw.origin + nieuw.pathname + zoek + (hash || "");
  /* staat hier iets dat mee moet? Een naam, een koppeling, een aanmelding die onderweg is, of voortgang. Die laatste staat
     onder veldcasus:… (STORE_KEY in js/kern.js), ook van wie nooit een naam koos. */
  function leeg(){ return !vorigeHier() && leegNu(); }
  /* de sleutel van wie hier eerder speelde (js/online.js): kan de enige zijn, dus dan nooit vanzelf doorsturen */
  function vorigeHier(){ const l = lees("vestigia:vorigeSpelers"), v = lees("vestigia:vorigeSpeler"); return Array.isArray(l) && l.length > 0 || !!(v && v.schoon); }
  function leegNu(){
    try {
      if (["vestigia:player", "vestigia:sync", "vestigia:aanmelding"].some(k => localStorage.getItem(k))) return false;
      for (let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i); if (!/^veldcasus:/.test(k)) continue;
        const v = lees(k), vol = x => !!x && typeof x === "object" && Object.keys(x).length > 0;
        if (v && (vol(v.games) || vol(v.log) || vol(v.dex) || vol(v.oefen))) return false;
      }
    } catch(e){}
    return true;
  }
  const weg = oud && !haal && !iosApp() && navigator.onLine !== false && leeg();
  if (weg) location.replace(naar(location.hash));

  /* ---------- aankomst op het nieuwe adres: #verhuis=CODE.APPARAATNUMMER, met .app als je de oude app gebruikte ----------
     Het gaat via hetzelfde koppelblad als de QR-code, met een eigen tekst en één knop. */
  if (opNieuw) (function(){
    const m = location.hash.match(/^#verhuis=([A-Za-z0-9]{6})\.([0-9a-f-]{36})(\.app)?$/);
    if (!m){ try { if (!sessionStorage.getItem("vestigia:koppelIn")) zet(K.in, null, sessionStorage); } catch(e){} return; }      // een eerdere aankomst is voorbij
    zet(K.in, { oud: m[2], app: !!m[3] }, sessionStorage);
    try { if (!localStorage.getItem("vestigia:player") && !localStorage.getItem("vestigia:sync")) localStorage.setItem("vestigia:koppelWacht", "1"); sessionStorage.setItem("vestigia:koppelIn", m[1].toUpperCase()); localStorage.setItem("vestigia:tutorial", "1"); localStorage.setItem("vestigia:nav-b", "1"); } catch(e){}
    history.replaceState(null, "", location.pathname + location.search);
  })();
  const aankomst = () => opNieuw ? lees(K.in, sessionStorage) : null;
  const klaar = () => zet(K.in, null, sessionStorage);
  /* de link is van een andere speler dan die hier al speelt: eerst vragen, met de namen erbij. Geeft true of false */
  function andereSpeler(hier, daar){
    return new Promise(kies => {
      Apparaat.blad("Als wie speel je verder?", "Vestigia is verhuisd", `<p>Hier speel je als <b>${esc(hier)}</b>. Je link is van <b>${esc(daar)}</b>.</p>
        <div class="apkeus"><button class="apkeusknop" id="vhDaar" type="button"><b>Verder als ${esc(daar)}</b><small>Met de voortgang van het oude adres</small></button>
        <button class="apkeusknop" id="vhHier" type="button"><b>${esc(hier)} blijven</b><small>Er verandert hier niets</small></button></div>`);
      $("vhDaar").onclick = () => kies(true); $("vhHier").onclick = () => kies(false); $("apX").onclick = () => kies(false);
    });
  }
  /* gekoppeld: het oude apparaatnummer bewaren tot de server het heeft */
  async function gelukt(){
    if (!opNieuw) return;
    const a = aankomst();
    if (a) zet(K.oud, a.oud);
    zet(K.gemeld, null); zet(K.in, null, sessionStorage);
    /* had je de oude app, dan zet je de nieuwe er meteen op. Met een overgetypte code (iPhone) weet alleen de server dat */
    const app = () => { if (!alsApp()) setTimeout(() => Apparaat.app(), 1200); };
    if (a && a.app) app();
    const r = await meld();
    if (r && r.oud && r.app && !(a && a.app)) app();
  }
  /* de link was van een andere speler dan die hier speelde: online.wissel() wist dit apparaat en laadt opnieuw. Wat het verhuizen
     daarna nog nodig heeft, gaat mee: het oude apparaatnummer, of je de oude app had, en een halve casus */
  async function naWissel(b){
    const a = aankomst(); if (!a) return [];
    const prog = await online.rpc("get_progress", { p_id: b.id, p_key: b.key });
    return [[localStorage, K.oud, JSON.stringify(a.oud)], [sessionStorage, K.na, JSON.stringify({ app: !!a.app, bagage: prog && prog.verhuis || null })]];
  }
  function verderNaWissel(){
    const n = lees(K.na, sessionStorage); if (!n) return;
    zet(K.na, null, sessionStorage); pakUit(n.bagage);
    if (n.app && !alsApp()) setTimeout(() => Apparaat.app(), 5000);      // na de openingsanimatie
  }
  /* ---------- een lege app op het nieuwe adres: de weg naar je voortgang (vraagEerst in js/online.js) ---------- */
  function haalOp(){
    if (!iosApp()){ location.assign(C.terug + "?haal=1"); return; }
    Apparaat.blad("Haal je voortgang op", "Vestigia is verhuisd", `<ol class="apstappen">
        <li><b>Open je oude Vestigia</b>: de app op je beginscherm, of het oude adres in Safari.</li>
        <li><b>Tik op ‘Verhuis mee’</b> en volg de stappen in Safari.</li>
        <li><b>Maak in Safari een koppelcode</b>: Mijn profiel → Koppel je apparaten. Typ hem hier in.</li></ol>
      <div class="actions"><button class="btn" id="vhCode" type="button">Ik heb een koppelcode</button></div>`);
    $("vhCode").onclick = () => Apparaat.invoer();
  }
  /* alleen vanuit het loket: daar kun je een halve dagcasus of duelcasus niet meer afmaken, dus de stand reist mee met de
     voortgang (progressData in js/veldboek.js). Anders begon hij hier opnieuw, met wat je al wist. */
  function bagage(){
    if (!oud) return null;
    let thema = null; try { thema = localStorage.getItem("vestigia:thema"); } catch(e){}      // zelf voor licht of donker gekozen
    if (!loket()) return thema ? { thema } : null;
    const i = todayIndex(), games = {};
    for (const [k, g] of Object.entries(store.get().games || {})) if (vanDag(k) === i && bezigMet(g)) games[k] = g;
    const duels = Duel.standen();
    return { games, duels, ...(thema ? { thema } : {}) };
  }
  function pakUit(b){
    if (!opNieuw || !b || typeof b !== "object") return;
    const st = store.get(), i = todayIndex(), stap = g => ((g && g.guesses) || []).length * 10 + ((g && g.revealed) || 1);
    st.games = st.games || {};
    let anders = false;
    for (const [k, g] of Object.entries(b.games || {})) if (vanDag(k) === i && bezigMet(g) && BY_ID.has(g.target)
        && (!st.games[k] || (st.games[k].status === "playing" && stap(g) > stap(st.games[k])))){ st.games[k] = g; anders = true; }
    store.set(st);
    Duel.zetStanden(b.duels);
    try { if (/^(licht|donker)$/.test(b.thema) && !localStorage.getItem("vestigia:thema")) Thema.zet(b.thema); } catch(e){}
    if (anders && S && S.mode === "daily" && S.status === "playing") startDaily();
  }
  /* de link is verlopen of al gebruikt: de weg terug, in plaats van een knop die nooit meer lukt */
  function verlopen(){
    const a = aankomst() || {};
    klaar();
    Apparaat.blad("Deze link werkt niet meer", "Vestigia is verhuisd", `<p>Hij is verlopen of al een keer gebruikt. ${a.app ? "Open je oude app en maak daar een nieuwe link." : "Ga terug naar het oude adres en tik daar nog een keer op <b>Verhuis mee</b>."} Er is niets kwijt.</p>
      ${a.app || !C.terug ? "" : `<div class="actions"><a class="btn" href="${esc(C.terug)}">Naar het oude adres</a></div>`}`);
  }
  let bezig = false;
  async function meld(){
    const a = online.enabled && online.account();
    if (!opNieuw || !a || bezig || (lees(K.gemeld) === a.id && !lees(K.oud))) return null;
    bezig = true;
    try {
      const r = await online.rpc("verhuis_meld", { p_id: a.id, p_key: a.key, p_apparaat: Apparaat.nummer(), p_oud: lees(K.oud) });
      zet(K.gemeld, a.id); zet(K.oud, null);
      return r;
    } catch(e){ return null; } finally { bezig = false; }                 // geen internet: de volgende keer opnieuw
  }

  /* ---------- op het oude adres ---------- */
  const verhuisd = () => { const a = online.account(); return !!a && lees(K.hier) === a.id; };
  async function vraagStand(){
    const a = online.enabled && online.account(); if (!a) return;
    try {
      const r = await online.rpc("verhuis_stand", { p_id: a.id, p_key: a.key, p_apparaat: Apparaat.nummer() });
      const was = verhuisd();
      zet(K.hier, r && r.verhuisd ? a.id : null); teken();
      if (verhuisd() !== was && $("verhuisLoket")) loketTekst();
    } catch(e){}
  }
  function teken(){
    const el = $("verhuisBalk"); if (!el || !oud || loket()) return;
    const al = verhuisd();
    el.innerHTML = `<p>${al ? `<b>Je bent verhuisd.</b> Speel verder op <span class="vh-adres">${esc(adres)}</span>. <button class="linklike" type="button" id="vhBalkNog">Niet gelukt?</button>` : `<b>Vestigia verhuist.</b> Neem je voortgang mee.`}</p>
      <button class="btn" type="button" id="vhGo">${al ? "Openen" : "Verhuis mee"}</button>`;
    el.hidden = false;
    $("vhGo").onclick = () => al && !iosApp() ? location.assign(naar()) : open();
    if (al) $("vhBalkNog").onclick = () => { zet(K.hier, null); open(); };
  }
  const mooi = c => c.slice(0, 3) + " " + c.slice(3);
  const blad = (titel, html) => {
    if (loket()){ $("vhBody").innerHTML = html; const h = $("vhH"); if (h) h.textContent = titel; }
    else Apparaat.blad(titel, "Verhuizen", html);
  };
  /* de dagcasus van vandaag is begonnen maar niet af: die gaat niet mee (rij 218) en zou daar opnieuw beginnen */
  const vanDag = k => +(k.match(/^d(\d+)/) || [, -9])[1];
  const bezigMet = g => !!g && g.status === "playing" && ((g.guesses || []).length > 0 || (g.revealed || 1) > 1);
  const halverwege = () => Object.entries(store.get().games || {}).some(([k, g]) => vanDag(k) === todayIndex() && bezigMet(g));
  let nu = 0;
  async function open(){
    const keer = ++nu;
    if (verhuisd() && iosApp()) return klaarApp();
    if (!loket() && halverwege()){
      blad("Eerst je dagcasus", `<p>Je bent bezig met de dagcasus van vandaag. Een halve casus kan niet mee. Maak hem eerst af en verhuis daarna.</p>
        <div class="actions"><button class="btn" id="vhCasus">Naar de dagcasus</button></div>`);
      $("vhCasus").onclick = () => { Apparaat.sluit(); if (typeof MENU_GO !== "undefined" && MENU_GO.daily) MENU_GO.daily(); };
      return;
    }
    const duel = !loket() && Duel.openCasus();
    if (duel){
      blad("Eerst je duelcasus", `<p>Je bent bezig met een casus in je duel${duel.tegen ? ` tegen <b>${esc(duel.tegen)}</b>` : ""}. Een halve casus kan niet mee. Maak hem eerst af en verhuis daarna.</p>
        <div class="actions"><button class="btn" id="vhDuel">Naar je duel</button></div>`);
      $("vhDuel").onclick = () => { Apparaat.sluit(); Duel.open(); };
      return;
    }
    blad("Verhuis mee", `<p role="status">Je voortgang wordt opgeslagen…</p>`);
    let r;
    try {
      await Duel.verstuurAlles();
      await online.bewaarZeker();
      const a = online.account();
      r = await online.rpc("koppel_maak", { p_id: a.id, p_key: a.key });
      if (!r || !/^[A-Z0-9]{6}$/i.test(r.code || "")) throw new Error("code");
    } catch(e){
      if (keer !== nu) return;
      blad("Dat lukte nu niet", `<p>${e && e.offline ? "Voor het verhuizen is internet nodig." : "Je voortgang kon niet worden opgeslagen."} Er is niets kwijt: alles staat nog op dit apparaat. Probeer het zo opnieuw.</p>
        <div class="actions"><button class="btn" id="vhWeer">Probeer opnieuw</button></div>`);
      $("vhWeer").onclick = open;
      return;
    }
    if (keer !== nu || (!loket() && $("appPop").hidden)) return;           // intussen gesloten: niet alsnog vertrekken
    const link = naar(`#verhuis=${r.code}.${Apparaat.nummer()}${alsApp() ? ".app" : ""}`);
    if (!iosApp()){ location.assign(link); vangnet(link); return; }
    { const a = online.account(); online.rpc("verhuis_start", { p_id: a.id, p_key: a.key, p_apparaat: Apparaat.nummer() }).catch(() => {}); }      // voor wie de code overtypt
    blad("Verhuis mee", `<ol class="apstappen">
        <li><b>Kopieer je link.</b> Hij is 10 minuten geldig en alleen voor jou.</li>
        <li><b>Open Safari</b>, plak de link in de adresbalk en open hem.</li>
        <li><b>Tik op ‘Speel verder’</b> en zet de nieuwe app op je beginscherm.</li></ol>
      <div class="actions"><button class="btn groot" id="vhKopie">Kopieer mijn link</button></div>
      <p class="msg" id="vhMsg" role="status"></p>
      <p class="fine">Lukt plakken niet? Ga in Safari naar <b>${esc(adres)}</b> en vul deze koppelcode in: <b class="vh-code">${esc(mooi(r.code))}</b></p>
      <p class="fine">Haal de oude app pas weg als je voortgang in de nieuwe staat. Link verlopen? <button class="linklike" type="button" id="vhOpnieuw">Maak een nieuwe</button></p>`);
    $("vhOpnieuw").onclick = open;
    $("vhKopie").onclick = () => kopieer(link);
  }
  async function kopieer(link){
    try { await navigator.clipboard.writeText(link); $("vhMsg").textContent = "Gekopieerd. Open nu Safari en plak de link in de adresbalk."; }
    catch(e){ $("vhMsg").innerHTML = `Kopieer deze link zelf:<input class="iplink" readonly value="${esc(link)}">`; const i = $("vhMsg").querySelector("input"); i.focus(); i.select(); }
  }
  /* gaat de pagina niet vanzelf open (sommige geïnstalleerde apps), dan staat er een gewone link */
  function vangnet(link){
    blad("Verhuis mee", `<p>Het nieuwe adres gaat open. Tik daar op <b>Speel verder</b>.</p>
      <div class="actions"><a class="btn" href="${esc(link)}">Open ${esc(adres)}</a></div>
      <p class="fine">De link is 10 minuten geldig en werkt één keer. Deel hem met niemand. <button class="linklike" type="button" id="vhOpnieuw">Maak een nieuwe link</button></p>`);
    $("vhOpnieuw").onclick = open;
  }
  function klaarApp(){
    blad("Je bent verhuisd", `<p>Open voortaan de nieuwe Vestigia op je beginscherm. Staat die er nog niet? Ga in Safari naar <b>${esc(adres)}</b> en zet hem daar op je beginscherm. Deze oude app mag daarna weg.</p>
      <div class="actions"><button class="btn line" id="vhNog">Ik wil nog een keer verhuizen</button></div>`);
    $("vhNog").onclick = () => { zet(K.hier, null); open(); };
  }

  /* het loket: een vast venster over de app; er start verder niets */
  function toonLoket(){
    const el = document.createElement("div");
    el.className = "uitleg welkom"; el.id = "verhuisLoket";
    el.innerHTML = `<div class="wk-kaart vh-kaart apsheet" role="dialog" aria-modal="true" aria-labelledby="vhH"><h2 id="vhH">Vestigia is verhuisd</h2><div id="vhBody"></div></div>`;
    document.documentElement.classList.remove("opent"); document.documentElement.classList.add("geen-opening");      // geen openingsanimatie eroverheen
    for (const x of document.body.children) if (x.tagName !== "SCRIPT") x.inert = true;
    document.body.appendChild(el);
    loketTekst();
  }
  function loketTekst(){
    const p = online.enabled && online.player(), niets = leeg(), al = !niets && verhuisd();
    if (!niets && leegNu()){                                 // alleen wie hier eerder speelde
      $("vhH").textContent = "Vestigia is verhuisd";
      $("vhBody").innerHTML = `<p>Speelde je hier? Tik op je naam en verhuis daarna mee.</p>${Apparaat.vorige(true)}
        <p class="fine">Ben je al verhuisd? <a class="linklike" href="${esc(naar())}">Naar ${esc(adres)}</a></p>`;
      return Apparaat.bindVorige($("vhBody"), loketTekst);
    }
    $("vhH").textContent = haal && niets ? "Hier staat geen voortgang" : "Vestigia is verhuisd";
    $("vhBody").innerHTML = haal && niets
      ? `<p>In deze browser is nog niet gespeeld. Er is niets kwijt: je voortgang staat waar je eerder speelde.</p>
         <p style="margin-top:10px">${ios() ? "Speelde je in de app op je beginscherm? Open die en tik daar op <b>Verhuis mee</b>." : "Speelde je in een andere browser of op een ander apparaat? Open Vestigia daar en tik op <b>Verhuis mee</b>."}</p>
         <div class="actions"><a class="btn" href="${esc(naar())}">Terug naar ${esc(adres)}</a></div>`
      : niets || al
      ? `<p>Je speelt nu op <b>${esc(adres)}</b>.${iosApp() ? " Open dat adres in Safari en zet Vestigia daar op je beginscherm." : ""}</p>${iosApp() ? "" : `<div class="actions"><a class="btn" href="${esc(naar())}">Openen</a></div>`}
         ${niets ? "" : `<p class="fine">Staan je naam en voortgang daar niet? <button class="linklike" id="vhGo2" type="button">Verhuis nog een keer</button></p>`}`
      : `<p>${p ? `Hoi ${esc(p.name)}! ` : ""}Je speelt voortaan op <b>${esc(adres)}</b>. ${p ? "Je naam, platen, eikels en reeks gaan mee." : "Je voortgang gaat mee."}</p>
         <div class="actions"><button class="btn groot" id="vhGo2" type="button">Verhuis mee</button></div>`;
    if (p) $("vhBody").insertAdjacentHTML("beforeend", Apparaat.vorige()), Apparaat.bindVorige($("vhBody"));      // die wisselen hier en verhuizen dan zelf
    const b = $("vhGo2"), eerst = $("vhBody").querySelector(".btn"); if (b) b.onclick = open;
    if (eerst) eerst.focus({ preventScroll: true });
  }
  /* true = de rest van de app start niet (het loket staat er, of je gaat al door naar het nieuwe adres) */
  function start(){
    if (weg) return true;
    if (opNieuw){ verderNaWissel(); Apparaat.meld().catch(() => {}).then(meld); return false; }
    if (!oud) return false;
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !verhuisd()) vraagStand(); });      // terug van het nieuwe adres
    if (loket() || (iosApp() && leeg() && !Apparaat.linkWacht())){ toonLoket(); vraagStand(); return true; }
    teken(); vraagStand();
    return false;
  }
  return { start, open, gelukt, naWissel, haalOp, adres: () => adres, klaar, verlopen, andereSpeler, aankomst, bagage, pakUit,
           opNieuw: () => opNieuw,
           balk: () => oud,                                               // op het oude adres, terwijl de verhuizing loopt
           basis: () => oud ? nieuw.origin + nieuw.pathname : null };     // links die je deelt, wijzen meteen naar het nieuwe adres
})();
