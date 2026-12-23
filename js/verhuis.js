/* Vestigia – het verhuisloket (rij 188). Vestigia verhuist naar een eigen adres; dezelfde code draait op het oude én het nieuwe.
   De browser bewaart je sleutel per adres, dus op het nieuwe adres begint de app leeg. Daarom neem je hem hier mee, met een
   koppelcode (js/apparaat.js, SQL 019). Er wordt op het oude adres nooit iets gewist.
   Instellen in config.js (verhuizing): oud = de oude hosts, nieuw = het nieuwe adres, stand =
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
  const K = { in: "vestigia:verhuisIn", oud: "vestigia:verhuisOud", gemeld: "vestigia:verhuisGemeld", hier: "vestigia:verhuisd" };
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
  const loket = () => oud && stand === "loket";
  const alsApp = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  const iosApp = () => ios() && alsApp();
  const adres = nieuw ? (nieuw.host + nieuw.pathname).replace(/\/$/, "") : "";

  /* wat er achter het adres stond (uitnodiging, duel, league), zonder resten van het koppelen of de proef */
  const zoek = (() => { try { const u = new URLSearchParams(location.search); u.delete("koppel"); u.delete("verhuis"); const s = u.toString(); return s ? "?" + s : ""; } catch(e){ return ""; } })();
  const naar = hash => nieuw.origin + nieuw.pathname + zoek + (hash || "");
  /* staat hier iets dat mee moet? Een naam, een koppeling, een aanmelding die onderweg is, of een gespeeld spel */
  function leeg(){
    try {
      if (["vestigia:player", "vestigia:sync", "vestigia:aanmelding"].some(k => localStorage.getItem(k))) return false;
      for (let i = 0; i < localStorage.length; i++){
        const k = localStorage.key(i); if (!/^vestigia/.test(k)) continue;
        const v = lees(k); if (v && typeof v === "object" && ((v.games && Object.keys(v.games).length) || (v.log && v.log.length))) return false;
      }
    } catch(e){}
    return true;
  }
  const weg = oud && !iosApp() && navigator.onLine !== false && leeg();
  if (weg) location.replace(naar(location.hash));

  /* ---------- aankomst op het nieuwe adres: #verhuis=CODE.APPARAATNUMMER, met .app als je de oude app gebruikte ----------
     Het gaat via hetzelfde koppelblad als de QR-code, met een eigen tekst en één knop. */
  if (opNieuw) (function(){
    const m = location.hash.match(/^#verhuis=([A-Za-z0-9]{6})\.([0-9a-f-]{36})(\.app)?$/);
    if (!m){ try { if (!sessionStorage.getItem("vestigia:koppelIn")) zet(K.in, null, sessionStorage); } catch(e){} return; }      // een eerdere aankomst is voorbij
    zet(K.in, { oud: m[2], app: !!m[3] }, sessionStorage);
    try { sessionStorage.setItem("vestigia:koppelIn", m[1].toUpperCase()); localStorage.setItem("vestigia:tutorial", "1"); localStorage.setItem("vestigia:nav-b", "1"); } catch(e){}
    history.replaceState(null, "", location.pathname + location.search);
  })();
  const aankomst = () => opNieuw ? lees(K.in, sessionStorage) : null;
  /* gekoppeld: het oude apparaatnummer bewaren tot de server het heeft */
  function gelukt(){
    const a = aankomst(); if (!a) return;
    zet(K.oud, a.oud); zet(K.gemeld, null); zet(K.in, null, sessionStorage);
    meld();
    if (a.app && !alsApp()) setTimeout(() => Apparaat.app(), 1200);       // je had de app: zet de nieuwe er meteen op
  }
  let bezig = false;
  async function meld(){
    const a = online.enabled && online.account();
    if (!opNieuw || !a || bezig || (lees(K.gemeld) === a.id && !lees(K.oud))) return;
    bezig = true;
    try {
      await online.rpc("verhuis_meld", { p_id: a.id, p_key: a.key, p_apparaat: Apparaat.nummer(), p_oud: lees(K.oud) });
      zet(K.gemeld, a.id); zet(K.oud, null);
    } catch(e){} finally { bezig = false; }                               // geen internet: de volgende keer opnieuw
  }

  /* ---------- op het oude adres ---------- */
  const verhuisd = () => { const a = online.account(); return !!a && lees(K.hier) === a.id; };
  async function vraagStand(){
    const a = online.enabled && online.account(); if (!a) return;
    try {
      const r = await online.rpc("verhuis_stand", { p_id: a.id, p_key: a.key, p_apparaat: Apparaat.nummer() });
      zet(K.hier, r && r.verhuisd ? a.id : null); teken();
    } catch(e){}
  }
  function teken(){
    const el = $("verhuisBalk"); if (!el || !oud || loket()) return;
    const al = verhuisd();
    el.innerHTML = `<p>${al ? `<b>Je bent verhuisd.</b> Speel verder op <span class="vh-adres">${esc(adres)}</span>` : `<b>Vestigia verhuist.</b> Neem je voortgang mee.`}</p>
      <button class="btn" type="button" id="vhGo">${al ? "Openen" : "Verhuis mee"}</button>`;
    el.hidden = false;
    $("vhGo").onclick = () => al && !iosApp() ? location.assign(naar()) : open();
  }
  const mooi = c => c.slice(0, 3) + " " + c.slice(3);
  const blad = (titel, html) => {
    if (loket()){ $("vhBody").innerHTML = html; const h = $("vhH"); if (h) h.textContent = titel; }
    else Apparaat.blad(titel, "Verhuizen", html);
  };
  /* de dagcasus van vandaag is begonnen maar niet af: die gaat niet mee (rij 218) en zou daar opnieuw beginnen */
  function halverwege(){
    const i = todayIndex();
    return Object.entries(store.get().games || {}).some(([k, g]) => +(k.match(/^d(\d+)/) || [, -9])[1] === i && g && g.status === "playing" && ((g.guesses || []).length || (g.revealed || 1) > 1));
  }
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
    blad("Verhuis mee", `<p role="status">Je voortgang wordt opgeslagen…</p>`);
    let r;
    try {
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
    blad("Verhuis mee", `<ol class="apstappen">
        <li><b>Kopieer je link.</b> Hij is 10 minuten geldig en alleen voor jou.</li>
        <li><b>Open Safari</b>, plak de link in de adresbalk en open hem.</li>
        <li><b>Tik op ‘Speel verder’</b> en zet de nieuwe app op je beginscherm.</li></ol>
      <div class="actions"><button class="btn groot" id="vhKopie">Kopieer mijn link</button></div>
      <p class="msg" id="vhMsg" role="status"></p>
      <p class="fine">Lukt plakken niet? Ga in Safari naar <b>${esc(adres)}</b> en vul deze koppelcode in: <b class="vh-code">${esc(mooi(r.code))}</b></p>
      <p class="fine">Haal de oude app pas weg als je naam en voortgang in de nieuwe staan.</p>`);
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
      <p class="fine">De link is 10 minuten geldig en werkt één keer. Deel hem met niemand.</p>`);
  }
  function klaarApp(){
    blad("Je bent verhuisd", `<p>Open voortaan de nieuwe Vestigia op je beginscherm. Staat die er nog niet? Ga in Safari naar <b>${esc(adres)}</b> en zet hem daar op je beginscherm. Deze oude app mag daarna weg.</p>
      <div class="actions"><button class="btn line" id="vhNog">Ik wil nog een keer verhuizen</button></div>`);
    $("vhNog").onclick = () => { zet(K.hier, null); open(); };
  }

  /* het loket: een vast venster over de app; er start verder niets */
  function toonLoket(){
    const el = document.createElement("div"), niets = leeg(), al = !niets && verhuisd();
    el.className = "uitleg welkom"; el.id = "verhuisLoket";
    el.innerHTML = `<div class="wk-kaart vh-kaart apsheet" role="dialog" aria-modal="true" aria-labelledby="vhH"><h2 id="vhH">Vestigia is verhuisd</h2><div id="vhBody"></div></div>`;
    document.documentElement.classList.remove("opent"); document.documentElement.classList.add("geen-opening");      // geen openingsanimatie eroverheen
    for (const x of document.body.children) if (x.tagName !== "SCRIPT") x.inert = true;
    document.body.appendChild(el);
    const p = online.enabled && online.player();
    $("vhBody").innerHTML = niets || al
      ? `<p>Je speelt nu op <b>${esc(adres)}</b>.${iosApp() ? " Open dat adres in Safari en zet Vestigia daar op je beginscherm." : ""}</p>${iosApp() ? "" : `<div class="actions"><a class="btn" href="${esc(naar())}">Openen</a></div>`}
         ${niets ? "" : `<p class="fine">Staan je naam en voortgang daar niet? <button class="linklike" id="vhGo2" type="button">Verhuis nog een keer</button></p>`}`
      : `<p>${p ? `Hoi ${esc(p.name)}! ` : ""}Je speelt voortaan op <b>${esc(adres)}</b>. Je naam, platen, eikels en reeks gaan mee.</p>
         <div class="actions"><button class="btn groot" id="vhGo2" type="button">Verhuis mee</button></div>`;
    const b = $("vhGo2"), eerst = el.querySelector(".btn"); if (b) b.onclick = open;
    if (eerst) eerst.focus({ preventScroll: true });
  }
  /* true = de rest van de app start niet (het loket staat er, of je gaat al door naar het nieuwe adres) */
  function start(){
    if (weg) return true;
    if (opNieuw){ Apparaat.meld().catch(() => {}).then(meld); return false; }
    if (!oud) return false;
    if (loket() || (iosApp() && leeg() && !Apparaat.linkWacht())){ toonLoket(); vraagStand(); return true; }
    teken(); vraagStand();
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !verhuisd()) vraagStand(); });      // terug van het nieuwe adres
    return false;
  }
  return { start, open, gelukt, aankomst, meld,
           balk: () => oud,                                               // op het oude adres, terwijl de verhuizing loopt
           basis: () => oud ? nieuw.origin + nieuw.pathname : null };     // links die je deelt, wijzen meteen naar het nieuwe adres
})();
