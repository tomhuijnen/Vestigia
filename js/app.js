/* Vestigia – app: spelregels, kop, meldingen, installeren, start */
"use strict";
/* ---------- help + soortenlijst ---------- */
const help = $("help");
function openHelp(){ help.hidden = false; $("closeHelp").focus(); }
function closeHelp(){ help.hidden = true; $("menuBtn").focus({ preventScroll: true }); }
$("closeHelp").addEventListener("click", closeHelp);
$("helpUitleg").addEventListener("click", () => { help.hidden = true; Uitleg.start(); });
help.addEventListener("click", e => { if (e.target === help) closeHelp(); });
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!help.hidden) closeHelp();
  else if (!$("modeInfo").hidden) closeModeInfo();
});

/* namen in beeld uit data/teksten.js */
document.querySelectorAll("[data-naam]").forEach(el => { if (NAAM[el.dataset.naam]) el.textContent = NAAM[el.dataset.naam]; });

/* Update 93: het Soortenregister per diergroep (in de volgorde van het Vestiarium), binnen een groep alfabetisch.
   Wetenschappelijke namen staan in een eigen kolom en lijnen uit, ook als een naam over twee regels loopt. */
const sterretje = KIESBAAR.length !== TARGETS.length;
$("splist").classList.add("pergroep");
$("splist").innerHTML = Object.entries(GROUPS).map(([g, lab]) => {
  const soorten = KIESBAAR.filter(x => x.g === g).sort((a, b) => a.n.localeCompare(b.n, "nl"));
  if (!soorten.length) return "";
  return `<section><h3 style="--c:var(--g-${g})">${esc(lab)}<small>${soorten.length} ${soorten.length === 1 ? "soort" : "soorten"}</small></h3>`
    + soorten.map(x => `<div class="${x.cs && sterretje ? "tgt" : ""}"><span>${naamBreuk(x.n)}</span><i>${esc(x.s)}</i></div>`).join("") + `</section>`;
}).join("");
$("listSum").textContent = KIESBAAR.length === TARGETS.length ? `${TARGETS.length} beschermde soorten` : `${KIESBAAR.length} soorten · ${TARGETS.length} met casus (*)`;
/* aantallen in de spelregels en het veldboek komen uit de data, zodat ze kloppen als er soorten bijkomen */
document.querySelectorAll("[data-tel=doelsoorten]").forEach(el => el.textContent = TARGETS.length);
document.querySelectorAll("[data-tel=medailles]").forEach(el => { const w = telwoord(MEDALS.length); el.textContent = el.dataset.hoofd ? w[0].toUpperCase() + w.slice(1) : w; });

/* ---------- hoogtelijnenkaart in de kop ---------- */
function drawTopo(){
  const cv = $("topo"), box = cv.parentElement.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.ceil(box.width), H = Math.ceil(box.height);
  cv.width = W * dpr; cv.height = H * dpr;
  const cx = cv.getContext("2d"); cx.setTransform(dpr,0,0,dpr,0,0); cx.clearRect(0,0,W,H);
  const r = rng(1988), G = 12, perm = [];
  for (let i = 0; i < 256; i++) perm.push(r());
  const hash = (x, y) => perm[((x * 73856093) ^ (y * 19349663)) & 255];
  const smooth = t => t * t * (3 - 2 * t);
  function noise(x, y){
    const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
    const a = hash(xi, yi), b = hash(xi+1, yi), c = hash(xi, yi+1), d = hash(xi+1, yi+1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  }
  const f = (x, y) => noise(x/260, y/260)*0.62 + noise(x/120 + 9, y/120 + 4)*0.28 + noise(x/55 + 3, y/55 + 7)*0.10;
  const cols = Math.ceil(W / G) + 1, rows = Math.ceil(H / G) + 1, v = [];
  for (let j = 0; j <= rows; j++){ v[j] = []; for (let i = 0; i <= cols; i++) v[j][i] = f(i * G, j * G); }
  const levels = 22;
  for (let L = 1; L < levels; L++){
    const th = 0.18 + L * (0.66 / levels), major = L % 5 === 0;
    cx.beginPath();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++){
      const a = v[j][i], b = v[j][i+1], c = v[j+1][i+1], d = v[j+1][i];
      const idx = (a > th ? 8 : 0) | (b > th ? 4 : 0) | (c > th ? 2 : 0) | (d > th ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const x = i * G, y = j * G, lerp = (p, q) => (th - p) / (q - p);
      const T = [x + G * lerp(a, b), y], R = [x + G, y + G * lerp(b, c)], B = [x + G * lerp(d, c), y + G], Lf = [x, y + G * lerp(a, d)];
      const segs = {1:[Lf,B],2:[B,R],3:[Lf,R],4:[T,R],5:[Lf,T,B,R],6:[T,B],7:[Lf,T],8:[Lf,T],9:[T,B],10:[T,R,Lf,B],11:[T,R],12:[Lf,R],13:[B,R],14:[Lf,B]}[idx];
      for (let s = 0; s < segs.length; s += 2){ cx.moveTo(segs[s][0], segs[s][1]); cx.lineTo(segs[s+1][0], segs[s+1][1]); }
    }
    cx.strokeStyle = major ? "rgba(237,251,226,.38)" : "rgba(255,255,255,.12)";
    cx.lineWidth = major ? 1.3 : 0.8;
    cx.stroke();
  }
}
drawTopo();
let topoT; window.addEventListener("resize", () => { clearTimeout(topoT); topoT = setTimeout(drawTopo, 150); });
document.fonts && document.fonts.ready.then(drawTopo);

/* ---------- start ---------- */
/* Opstartvolgorde: opslag (eenmalig) omzetten en de dagcasus klaarzetten, dan de openingsanimatie,
   dan de uitleg (alleen nieuwe spelers), dan de vraag om een spelersnaam, en pas daarna de actie uit een link
   (meedoen met een league; zie js/league.js). */
function start(){
  store.upgrade();
  startDaily();
  Profiel.start();
  Duel.start();
  Spelerskaart.start();
  Apparaat.start();
  if (Verhuis.start()) return;                                   // rij 188: het verhuisloket staat er, verder start er niets
  if (typeof Inlog !== "undefined") Inlog.start();
  online.wisselMelding();
  /* update 179: vraag de browser om de opslag niet zelf op te ruimen (anders ben je zomaar uitgelogd, zoals Lars op 12 dec).
     Chrome op Android geeft dit meestal stil voor een geïnstalleerde app; Safari vanaf iOS 17. Een ‘nee’ verandert niets. */
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(al => al || navigator.storage.persist()).catch(() => {}); } catch(e){}
  Org.start();                                                   // rij 190
  Push.start();
  /* update 8: daarna hooguit één pop-up uit de wachtrij (adventkalender, avatar kiezen) en, in de kerstperiode, wat sneeuw */
  /* rij 195: verwijderde je je account op een ander apparaat, dan staat dat venster er en start hier niets meer */
  const dicht = () => typeof Account !== "undefined" && Account.dicht() ? new Promise(() => {}) : undefined;
  Opening.run().then(() => online.voortgangKlaar(3000)).then(dicht).then(() => Nodig.eerst()).then(k => k || vraagEerst()).then(() => Uitleg.automatisch()).then(toonWelkom).then(() => League.verwerk()).then(() => Apparaat.verwerkLink()).then(() => Duel.verwerkLink()).then(() => Nodig.verwerk())
    .then(dicht).then(() => { Kerst.sneeuw(); return Wachtrij.start(); });
}
/* ---------- melding in beeld ---------- */
let toastT;
function toast(msg, action){
  const t = $("toast");
  const knop = action && action.label;
  t.innerHTML = `<span>${esc(msg)}</span>` + (knop ? `<button id="toastBtn">${esc(action.label)}</button>` : "");
  t.hidden = false;
  if (knop) $("toastBtn").onclick = action.run;
  clearTimeout(toastT);
  if (!action || action.duur) toastT = setTimeout(() => { t.hidden = true; }, action ? action.duur : 3500);   // duur: ook een melding met knop verdwijnt dan vanzelf
}

/* ---------- installeren en updates ---------- */
/* De knop ‘Installeer als app’ staat er altijd, behalve als Vestigia al als app draait. Alleen Chrome en Edge
   (en Android) sturen een installatievraag (beforeinstallprompt), en ook die pas na wat interactie, niet als
   de app al geïnstalleerd is en een tijd niet nadat iemand ‘nee’ zei. Zonder die vraag tonen we uitleg per browser. */
const alsApp = () => (window.matchMedia && (matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: window-controls-overlay)").matches)) || navigator.standalone === true;
let installEvt = window.__installEvt || null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; $("installBtn").hidden = false; });
$("installBtn").hidden = alsApp();
function welkeBrowser(){
  const ua = navigator.userAgent, mobiel = /Android|iPhone|iPad|iPod/.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua))) return "ios";
  if (/Firefox|FxiOS/.test(ua)) return mobiel ? "android" : "firefox";
  if (/SamsungBrowser/.test(ua)) return "samsung";
  if (/Edg\//.test(ua)) return "edge";
  if (/OPR\/|Opera/.test(ua)) return "opera";
  if (/Chrome|Chromium|CriOS/.test(ua)) return mobiel ? "android" : "chrome";
  if (/Safari/.test(ua) && /Macintosh/.test(ua)) return "safari";
  return "anders";
}
const INSTALL_UITLEG = {
  chrome: ["Chrome", `Klik rechts in de adresbalk op het icoontje <b>App installeren</b> (een schermpje met een pijl). Zie je dat niet, klik dan op <b>⋮</b> rechtsboven → <b>Opslaan en delen</b> (of <b>Casten, opslaan en delen</b>) → <b>Pagina installeren als app</b>.`],
  edge: ["Edge", `Klik rechts in de adresbalk op het icoontje <b>App beschikbaar</b>. Zie je dat niet, klik dan op <b>···</b> rechtsboven → <b>Apps</b> → <b>Deze site als app installeren</b>.`],
  opera: ["Opera", `Opera kan Vestigia niet altijd als app installeren. Open Vestigia in <b>Chrome</b> of <b>Edge</b> en installeer hem daar.`],
  safari: ["Safari", `Kies in de menubalk <b>Archief</b> → <b>Voeg toe aan Dock</b> (vanaf macOS Sonoma). Op een oudere macOS kan dat niet; gebruik dan Chrome of Edge.`],
  firefox: ["Firefox", `Firefox kan op een laptop of pc geen web-apps installeren. Open Vestigia in <b>Chrome</b> of <b>Edge</b> en installeer hem daar. Met de knoppen hieronder neem je je spelersnaam en voortgang mee.`],
  ios: ["iPhone of iPad", `Open Vestigia in <b>Safari</b>, tik op <b>Deel</b> (vierkantje met pijl omhoog) en kies <b>Zet op beginscherm</b>. Let op: de app heeft een eigen geheugen. Kopieer eerst je spelerscode in Mijn profiel als je al een naam hebt.`],
  android: ["Android", `Tik in Chrome op <b>⋮</b> rechtsboven → <b>Toevoegen aan startscherm</b> → <b>Installeren</b>.`],
  samsung: ["Samsung Internet", `Tik in de adresbalk op het icoontje met het <b>pijltje naar beneden</b> en kies <b>Installeren</b>. Zie je dat niet, tik dan op <b>☰</b> rechtsonder → <b>Pagina toevoegen aan</b> → <b>Startscherm</b>.`],
  anders: ["je browser", `Installeren werkt het best in <b>Chrome</b> of <b>Edge</b> (op een laptop of pc) en in Safari op een iPhone.`]
};
/* Firefox: Vestigia openen in Edge (Windows kent de link microsoft-edge:) of een link kopiëren voor Chrome.
   De link draagt je spelers- of koppelcode mee in het #-deel (dat gaat niet naar de server); de andere browser
   koppelt daarmee meteen en haalt je voortgang op. Zonder naam maakt koppelcode() eerst een verborgen account. */
async function naarAndereBrowser(viaEdge){
  const msg = $("ipMsg");
  msg.textContent = "Je voortgang wordt eerst opgeslagen…";
  let code;
  try { code = await online.koppelcode(); }
  catch(e){ msg.textContent = foutTekst(e, "Dat lukt nu niet.", false); return; }
  const link = (Verhuis.basis() || location.origin + location.pathname) + "#koppel=" + encodeURIComponent(code);
  if (viaEdge){ location.href = "microsoft-edge:" + link; msg.textContent = "Edge wordt geopend. Gebeurt er niets? Kopieer dan de link en plak hem in Edge."; return; }
  try { await navigator.clipboard.writeText(link); msg.textContent = "Link gekopieerd. Plak hem in de adresbalk van Chrome of Edge. Deel hem met niemand: met deze link speel je als jou."; }
  catch(e){ msg.innerHTML = `Kopieer deze link en plak hem in Chrome of Edge. Deel hem met niemand.<input class="iplink" readonly value="${esc(link)}">`; const i = msg.querySelector("input"); i.focus(); i.select(); }
}
/* aankomst met #koppel=…: koppelen en het #-deel meteen uit de adresbalk halen */
function koppelUitLink(){
  const m = location.hash.match(/^#koppel=([^&]+)/);
  if (!m) return;
  history.replaceState(null, "", location.pathname + location.search);
  if (!online.enabled) return;
  /* je kent het spel al uit Firefox: geen uitleg en geen ‘nieuw’-melding die de bevestiging hieronder verdringt */
  try { if (!localStorage.getItem("vestigia:tutorial")) localStorage.setItem("vestigia:tutorial", "1"); localStorage.setItem("vestigia:nav-b", "1"); } catch(e){}
  const code = decodeURIComponent(m[1]), a = online.account(), p = online.player();
  if (a && code.toLowerCase() === ("VSP-" + a.id + "." + a.key).toLowerCase()){ online.haalVoortgang(); return; }
  if (p){ toast(`In deze browser speel je al als ${p.name}. Je voortgang uit Firefox is niet overgezet; gebruik daarvoor dezelfde spelersnaam.`, { label: "Oké", duur: 9000, run: () => { $("toast").hidden = true; } }); return; }
  online.koppel(code).then(
    naam => toast(naam ? `Welkom, ${naam}. Je voortgang staat erin en blijft gelijk met Firefox.` : "Je voortgang staat erin en blijft gelijk met Firefox.",
                  { label: "Oké", duur: 8000, run: () => { $("toast").hidden = true; } }),
    () => toast("Overzetten lukte niet. Kopieer je code in Firefox en plak hem hier in het Vestiarium."));
}
function installUitleg(){
  const soort = welkeBrowser(), [naam, tekst] = INSTALL_UITLEG[soort], box = $("leaguePop");
  const ff = soort === "firefox" && online.enabled, win = /Windows/.test(navigator.userAgent);
  const kruis = `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg>`;
  $("leaguePopBody").innerHTML = `
    <div class="top"><h2 id="leaguePopH">Installeren in ${esc(naam)}</h2><button class="iconbtn" id="ipX" aria-label="Sluiten">${kruis}</button></div>
    <p>${tekst}</p>
    ${ff ? `<div class="row2">${win ? `<button class="btn" id="ipEdge">Open in Edge</button>` : ""}<button class="btn line" id="ipChrome">Kopieer link voor ${win ? "Chrome" : "Chrome of Edge"}</button></div>
    <p class="fine" id="ipMsg" aria-live="polite"></p>` : ""}
    <p class="fine">Staat Vestigia al op je computer? Dan biedt de browser installeren niet nog eens aan. Open hem dan via het Startmenu, het Dock of je taakbalk. Je voortgang en spelersnaam neem je mee, want de app gebruikt hetzelfde geheugen als de browser waarin je hem installeert.</p>
    ${ff ? "" : `<div class="row2"><button class="btn" id="ipOk">Begrepen</button></div>`}`;
  box.hidden = false;
  $("ipX").onclick = () => { box.hidden = true; };
  if ($("ipOk")) $("ipOk").onclick = () => { box.hidden = true; };
  if ($("ipEdge")) $("ipEdge").onclick = () => naarAndereBrowser(true);
  if ($("ipChrome")) $("ipChrome").onclick = () => naarAndereBrowser(false);
}
async function installApp(){
  if (Verhuis.balk()) return Verhuis.open();                     // rij 188: niet meer op het oude adres installeren
  if (!installEvt){ installUitleg(); return; }
  installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = window.__installEvt = null;
}
window.addEventListener("appinstalled", () => { $("installBtn").hidden = true; toast("Vestigia is geïnstalleerd. Je vindt hem bij je apps."); });
/* Nieuwe versie: nooit tegelijk met een pop-up (12 november 2026). De wachtrij wacht op deze controle (window.__swKlaar)
   en toont niets als er een nieuwe versie klaarstaat; staat er toch al iets open, dan komt ‘Vernieuwen’ pas als dat dicht is. */
let swKlaarR; window.__swKlaar = new Promise(r => { swKlaarR = r; setTimeout(r, 4000); });
const swKlaar = () => swKlaarR();      // update 79: lost steeds de laatste controle op (zie zoekUpdates)
/* update 67 (A2.2): een nieuwe speler (nog geen enkel spel op dit apparaat) kreeg ‘Er is een nieuwe versie’ als hij de app
   eerder al eens had geopend, bijvoorbeeld via een uitnodigingslink, en er sindsdien een update was. De melding klopt dan wel,
   maar zegt een nieuwe speler niets. Voor hem gaat de nieuwe versie stil in: geen melding, niet herladen (dat zou de
   openingsanimatie of de uitleg onderbreken); de volgende keer dat hij de app opent, draait de nieuwe versie.
   Bij een eerste bezoek zonder eerdere versie kwam de melding al nooit (dan is er nog geen service worker die de pagina beheert). */
let stilBijgewerkt = false;
const nieuweSpeler = () => { try { return !Object.keys(store.get().games || {}).length; } catch(e){ return false; } };
let wachtendeVersie = null;
function meldNieuweVersie(nw){
  if (nieuweSpeler()){ stilBijgewerkt = true; nw.postMessage("skipWaiting"); return; }
  window.__nieuweVersie = true; wachtendeVersie = nw;
  const open = () => typeof Wachtrij !== "undefined" && Wachtrij.ietsOpen();
  const toon = () => open() ? setTimeout(toon, 800) : toast("Er is een nieuwe versie van Vestigia.", { label: "Vernieuwen", run: () => nw.postMessage("skipWaiting") });
  toon();
}
/* update 79: de melding ‘Vernieuwen’ kan verdwijnen doordat een andere melding hem vervangt. Zolang de nieuwe versie
   klaarstaat, wacht de wachtrij (geen pop-ups); daarom komt hij terug zodra je de app weer in beeld haalt. */
function nogmaalsNieuweVersie(){
  if (wachtendeVersie && wachtendeVersie.state === "installed" && $("toast").hidden) meldNieuweVersie(wachtendeVersie);
}
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")){
  navigator.serviceWorker.register("sw.js").then(reg => {
    const volg = nw => nw && nw.addEventListener("statechange", () => {
      if (nw.state === "installed" && navigator.serviceWorker.controller){ meldNieuweVersie(nw); swKlaar(); }
      else if (nw.state === "redundant" || nw.state === "activated") swKlaar();
    });
    if (reg.waiting && navigator.serviceWorker.controller){ meldNieuweVersie(reg.waiting); swKlaar(); }
    else if (reg.installing) volg(reg.installing);
    reg.addEventListener("updatefound", () => volg(reg.installing));
    if (!reg.installing && !reg.waiting) setTimeout(swKlaar, 2500);   // geen update gevonden: de wachtrij mag
    zoekUpdates(reg);
  }).catch(() => swKlaar());
  /* Alleen herladen bij een update. Bij het allereerste bezoek neemt de service worker de pagina ook over
     (controllerchange), maar dan is er niets te vernieuwen; herladen brak toen de openingsanimatie af. */
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  /* update 18: tik op het seintje terwijl de app al open is → naar de dagcasus */
  navigator.serviceWorker.addEventListener("message", e => {
    if (e.data === "dagcasus" && typeof MENU_GO !== "undefined" && MENU_GO.daily) MENU_GO.daily();
    if (e.data === "duel" && typeof Duel !== "undefined") Duel.open();          // update 70: seintje bij een uitdaging
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded && !stilBijgewerkt){ reloaded = true; location.reload(); } });
}

/* update 79 (Tom, 17 november): een browser zoekt alleen naar een nieuwe versie als de pagina opnieuw laadt. Een telefoon sluit
   de app vaak zelf, dus daar kwam ‘Vernieuwen’ vanzelf; een app op de laptop die de hele dag openstaat, zag hem pas na opnieuw
   opstarten. Nu zoekt de app zelf: bij terugkomen (als de vorige keer minstens 10 minuten geleden is) en elk halfuur dat hij in
   beeld is. De wachtrij wacht bij terugkomen eerst op die controle (window.__swKlaar), zodat er nooit een pop-up en
   ‘Vernieuwen’ tegelijk komen. Kost één klein verzoek (sw.js) per keer. */
function zoekUpdates(reg){
  const MIN = 10 * 60 * 1000;
  let vorige = Date.now();
  const zoek = (dwing) => {
    if (document.visibilityState !== "visible") return;
    nogmaalsNieuweVersie();
    if (window.__nieuweVersie || (!dwing && Date.now() - vorige < MIN) || !navigator.onLine) return;
    vorige = Date.now();
    window.__swKlaar = new Promise(r => { swKlaarR = r; setTimeout(r, 4000); });
    /* vindt reg.update() iets, dan volgt ‘updatefound’ → volg() de nieuwe versie en roept swKlaar() aan als hij klaarstaat */
    reg.update().then(() => { if (!reg.installing && !reg.waiting) swKlaar(); }).catch(() => swKlaar());
  };
  document.addEventListener("visibilitychange", () => zoek(false));
  window.addEventListener("focus", () => zoek(false));
  setInterval(() => zoek(true), 30 * 60 * 1000);
}
if (!("serviceWorker" in navigator)) swKlaar();
start();
koppelUitLink();
window.__veld = { compare, BY_ID, TARGETS, daily, todayIndex, store, online };   /* voor testen en foutzoeken */
