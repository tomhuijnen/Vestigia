/* Vestigia – spelersduel (update 16, aan vanaf maandag 23 november 2026).
   Twee spelers spelen dezelfde drie casussen. De uitdager kiest klassiek of expert. Update 74 (16 november): het duel
   ligt eerst vast en daarna spelen jullie allebei, in je eigen tempo. Rij 182 (SQL 099): de uitgedaagde heeft 48 uur om aan te
   nemen (je eerste casus openen telt als aannemen), daarna hebben jullie allebei 48 uur om te spelen; zaterdag en zondag
   tellen niet mee. Niet aangenomen = vervalt; te laat = verlies; allebei te laat = vervalt. Een link staat op ‘wacht’ tot
   iemand hem aanneemt. Zo kun je niet eerst spelen en dan kiezen wie je
   uitdaagt. De uitslag zie je pas als jullie
   allebei klaar zijn: dan gaan de casussen één voor één open. Per casus punten zoals bij de dagcasus; meeste punten wint, gelijke punten is gelijkspel.
   Beloning per duel: 3 eikels + 1 per punt + 10 bij winst of 5 bij gelijkspel (hooguit 60 per dag). De server kiest de casussen en beslist (techniek/supabase-018-spelersduel.sql en 036).

   Uitdagen kan op naam (zoeken, je leaguegenoten en recente tegenstanders staan bovenaan) of met een link
   (?duel=CODE&van=Naam) voor wie hem als eerste opent. Wie via een link nog geen naam heeft, kiest er eerst een;
   dan telt het ook als uitnodiging.

   Een duelcasus wordt gespeeld in het gewone spelscherm (S.mode = "duel"). De stand van de casus die je speelt,
   staat in localStorage (vestigia:duels), zodat herladen de casus niet opnieuw laat beginnen; een gespeelde casus gaat
   meteen naar de server, en zonder verbinding later alsnog. Een duelcasus telt niet voor de ranglijst, maar levert sinds
   update 102 wel een plaat op (zoals oefenen); eikels en XP komen pas als het duel beslist is.

   Voorbeeld zonder server: ?duel=demo. Dan praat het duel met een nepserver in deze browser (NEP, onderaan): je kunt
   uitdagen, spelen en de uitslag zien; nepspelers spelen hun casussen vanzelf. Er gaat niets naar Supabase, en eikels,
   XP, prestaties en je statistieken veranderen niet. */
"use strict";

const Duel = (() => {
  const demo = (() => { try { return (new URL(location.href).searchParams.get("duel") || "").toLowerCase() === "demo"; } catch(e){ return false; } })();
  const D = demo ? "vestigia:demo:" : "vestigia:";        // het voorbeeld heeft zijn eigen opslag
  const K = { st: D + "duelstatus", lijst: D + "duellijst", spel: D + "duels", link: "vestigia:duel-link",
              pop: D + "duel-pop", van: "vestigia:van" };
  const START_DAG = "2026-11-23";
  const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
  const zet = (k, v) => { try { v === null || v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  const p = () => demo ? (online.player() || { id: "demo", key: "demo", name: "Jij" }) : online.enabled ? online.player() : null;
  const args = extra => Object.assign({ p_id: p().id, p_key: p().key }, extra || {});
  const rpc = (fn, a) => demo ? NEP.rpc(fn, a) : online.rpc(fn, a);
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wacht = ms => new Promise(r => setTimeout(r, ms));
  const fout = e => foutTekst(e, "Dat lukte niet.");
  const modus = d => d.expert ? "expert" : "klassiek";
  const vandaagLokaal = () => { const d = new Date(), p2 = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };

  /* ---------- link lezen: ?duel=CODE (?duel=demo blijft in de adresbalk, zoals de andere voorbeelden) ---------- */
  (function leesLink(){
    let url; try { url = new URL(location.href); } catch(e){ return; }
    const c = (url.searchParams.get("duel") || "").trim();
    if (!c || demo) return;
    if (/^[A-Z2-9]{6}$/i.test(c)) zet(K.link, c.toUpperCase());
    url.searchParams.delete("duel");
    try { history.replaceState(history.state, "", url.pathname + (url.search || "") + url.hash); } catch(e){}
  })();

  /* ---------- stand ---------- */
  const status = () => lees(K.st) || {};
  const cache = () => (p() && lees(K.lijst)) || [];
  /* zichtbaar: vanaf 23 november, eerder voor testers (de server zegt het), of als er al een duel voor jou is */
  function zichtbaar(){
    if (demo) return true;
    const s = status();
    if (!orgAan("duels")) return !!(s.lopend || s.voor_jou || s.uitslagen);      // rij 190: alleen nog afmaken wat loopt
    if (s.actief || s.lopend || s.voor_jou || s.uitslagen || cache().length || lees(K.link)) return true;
    return vandaagLokaal() >= START_DAG;
  }
  const actief = () => demo || orgAan("duels") && (!!status().actief || vandaagLokaal() >= START_DAG);
  const aantal = () => { const s = status(); return (s.voor_jou || 0) + (s.uitslagen || 0); };
  async function haalStatus(){
    if (!p()) return null;
    const r = await rpc("duel_status", args()), s = Array.isArray(r) ? r[0] : r;
    zet(K.st, s || {}); badge();
    /* update 109: het telletje op het app-icoon telt alleen uitnodigingen die je nog niet oppakte; daarvoor is de lijst nodig */
    if (s && s.voor_jou > 0 && VIEW !== "duel") haalLijst().catch(() => {});
    else if (s && !(s.voor_jou > 0)) appIcoon(0);   // niets voor jou: dan ook geen uitnodiging, wat de oude lijst ook zegt
    return s;
  }
  async function haalLijst(){
    const r = await rpc("duel_lijst", args());
    zet(K.lijst, r || []);
    appIcoon();
    return r || [];
  }
  /* ---------- update 109 (Tom, 23 november): een 1'tje op het app-icoon bij een uitnodiging die je nog niet oppakte ----------
     Telt duels waarin jij bent uitgedaagd en nog geen casus opende (niet gespeeld, niet afgewezen). Werkt alleen waar de
     browser het app-icoon mag tekenen (Badging API): de geïnstalleerde app op iPhone/iPad (met meldingen aan), en op de
     laptop in Chrome en Edge. Android kent het niet: daar zet het systeem zelf een stipje bij een pushmelding.
     Is de app dicht, dan zet de service worker het getal bij de pushmelding van een uitdaging (update 70). */
  const isUitnodiging = d => d.status === "bezig" && d.ik === "tegenstander" && !d.link && !(d.mijn || []).length && !(spel(d.id) || {}).t0;
  function appIcoon(vast){
    if (demo || !("setAppBadge" in navigator)) return;
    const n = vast !== undefined ? vast : p() ? cache().filter(isUitnodiging).length : 0;
    try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch(e){}
  }
  /* bolletje op de tab Spelen als er een uitdaging of uitslag op je wacht */
  function badge(){
    const knop = document.querySelector('#tabbar [data-tab="spelen"]'); if (!knop) return;
    let st = knop.querySelector(".duelstip");
    const n = zichtbaar() ? aantal() : 0;
    if (!n){ if (st) st.remove(); return; }
    if (!st){ knop.querySelector(".ic").insertAdjacentHTML("beforeend", `<span class="duelstip" aria-hidden="true"></span>`); st = knop.querySelector(".duelstip"); }
    st.textContent = n > 9 ? "9+" : String(n);
    knop.setAttribute("aria-label", `Spelen, ${n} ${n === 1 ? "duel wacht" : "duels wachten"} op je`);
  }

  /* ---------- profielen van tegenstanders (avatar) ---------- */
  const profielen = new Map();
  async function haalProfielen(namen){
    /* update 69: na 5 minuten opnieuw ophalen, zodat level en ring van een tegenstander niet de hele sessie blijven staan */
    const oud = n => { const r = profielen.get(n.toLowerCase()); return !r || !r.t || Date.now() - r.t > 5 * 60000; };
    const nodig = [...new Set(namen.filter(Boolean))].filter(oud);
    if (!nodig.length) return;
    try { (await rpc("player_profiles", { p_names: nodig.slice(0, 100) }) || []).forEach(r => profielen.set(r.name.toLowerCase(), Object.assign(r, { t: Date.now() }))); } catch(e){ return; }
    nodig.forEach(n => { if (!profielen.has(n.toLowerCase())) profielen.set(n.toLowerCase(), { name: n, t: Date.now() }); });
  }
  function av(naam, cls){
    if (naam === null) return `<span class="duav leeg" aria-hidden="true">?</span>`;
    const pr = naam === true ? Object.assign({}, Profiel.mijn(), { name: (p() || {}).name }) : (profielen.get(String(naam).toLowerCase()) || { name: naam });
    const svg = avatarSVG(pr, "avatar " + (cls || "klein"));
    const ring = naam === true ? Levels.mijnRing(svg, cls || "klein") : Levels.ring(svg, pr.level, pr.pct || 0, cls || "klein");
    /* update 49: vleugels (stil, klein) */
    return `<span class="duav">${pr.vleugels && typeof Vleugels !== "undefined" ? Vleugels.om(ring, pr.vleugels, "klein") : ring}</span>`;
  }

  /* ---------- tijd ---------- */
  function nogTijd(ms){
    const m = Math.max(0, Math.round((ms - Date.now()) / 60000));
    if (m >= 120) return `nog ${Math.floor(m / 60)} uur`;
    if (m >= 60) return `nog 1 uur en ${m - 60} min`;
    return m <= 1 ? "nog even" : `nog ${m} min`;
  }
  /* rij 182: in het weekend staat de klok stil, dus ‘nog 90 uur’ zegt weinig. Meer dan een dag: de dag en tijd zelf. */
  function totWanneer(ms){
    if (ms - Date.now() <= 24 * 3600000) return nogTijd(ms);
    const d = new Date(ms);
    return `tot ${d.toLocaleDateString("nl-NL", { weekday: "long" })} ${d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}`;
  }
  const hoofd = t => t.charAt(0).toUpperCase() + t.slice(1);
  /* nog niet aangenomen (alleen bij de nieuwe regels; een duel van ervoor kent dat niet) */
  const open_ = d => d.regels >= 2 && !d.aangenomen && !(d.ik === "tegenstander" && (spel(d.id) || {}).begon);
  const voorbij = d => !!d.verloopt && d.verloopt <= Date.now();
  /* de server sloot het duel al (te laat, afgewezen, of de ander verwijderde zijn account): geen casus meer beginnen */
  const dicht = d => ["klaar", "verlopen", "geweigerd"].includes(d.status);
  const NIET_GESPEELD = 3600000;

  /* ---------- de casussen moeten in deze versie van de app staan ---------- */
  const kent = d => (d.rondes || []).every(r => BY_ID.has(r.s) && BY_ID.get(r.s).cs && BY_ID.get(r.s).cs[r.k]);
  function teOud(){
    toast("Dit duel heeft een soort die nog niet in deze versie van Vestigia staat. Sluit de app en open hem opnieuw om bij te werken.", { duur: 8000 });
  }

  /* ---------- lokale stand van het duel dat je speelt ---------- */
  const spelAlle = () => lees(K.spel) || {};
  const spel = id => spelAlle()[id] || null;
  function spelZet(id, v){ const a = spelAlle(); if (v) a[id] = v; else delete a[id]; zet(K.spel, a); }
  let huidig = null;            // het duel (zoals de server het gaf) waarvan je nu een casus speelt

  /* Speel de volgende casus van een duel. Na herladen ga je verder waar je was, nooit opnieuw. */
  function speel(d){
    if (!kent(d)) return teOud();
    /* rij 182: na de klok telt een casus niet meer mee, dus dan niet meer laten beginnen */
    if (voorbij(d) || dicht(d)){ toast(dicht(d) ? "Dit duel is al afgelopen." : "De tijd voor dit duel is om.", { duur: 5000 }); return open(); }
    let lok = spel(d.id) || {};
    const r = Math.max((d.mijn || []).length, lok.klaar || 0);
    if (r >= 3) return open();
    /* 23 november: wie via een uitnodiging of link meteen gaat spelen, slaat het duelscherm over. Dan eerst de uitleg,
       maar alleen vóór de eerste casus van een duel (nooit midden in een duel). */
    if (r === 0 && !lok.g && !uitlegGezien()){ sluitPop(); uitleg().then(() => speel(d)); return; }
    const ronde = d.rondes[r];
    S = newGame("duel", !!d.expert, ronde.s, ronde.k, 0);
    S.duel = { id: d.id, ronde: r };
    if (lok.r === r && lok.g && lok.g.s === ronde.s){ S.guesses = lok.g.guesses || []; S.revealed = lok.g.revealed || 1; S.status = lok.g.status || "playing"; S.a = lok.g.a || 0; }
    else { lok = Object.assign({}, lok, { r, t0: Date.now(), g: null, ms: null, klaar: r }); spelZet(d.id, lok); }
    huidig = d;
    if (r === 0 && !lok.begon) meldBegonnen(d.id);
    appIcoon();
    sluitPop();
    showGame(); inBeeld($("gameView")); window.scrollTo({ top: 0, behavior: "auto" });
    if (S.status !== "playing" && !(lok.stuur || []).some(x => x.r === r)) naCasus();     // klaar maar nog niet verstuurd
  }
  /* update 103: de ander ziet ‘is begonnen’ zodra je je eerste casus opent (één keer per duel; mislukt het, dan niet erg) */
  /* fix 23 november: heette ook begin(), net als het starten van een nieuw duel verderop; die won, dus ‘is begonnen’
     werd nooit verstuurd en gaf een fout (knop is null) */
  function meldBegonnen(id){
    if (!p()) return;
    rpc("duel_begin", args({ p_duel: id })).then(() => { const lok = spel(id); if (lok){ lok.begon = true; spelZet(id, lok); }
      return haalLijst(); }).then(ls => { const d = (ls || []).find(x => x.id === id); if (d && huidig && huidig.id === id) huidig = d; }).catch(() => {});   // rij 182: aannemen zet een nieuwe eindtijd
  }
  /* aangeroepen door spel.js na elke gok en extra waarneming */
  function bewaar(){
    if (!S || S.mode !== "duel") return;
    const lok = spel(S.duel.id) || { r: S.duel.ronde, t0: Date.now() };
    lok.r = S.duel.ronde;
    lok.g = { s: S.target, guesses: S.guesses, revealed: S.revealed, status: S.status, a: Actief.waarde() };
    if (S.status !== "playing" && !lok.ms) lok.ms = Date.now() - (lok.t0 || Date.now());
    spelZet(S.duel.id, lok);
  }
  /* een casus is klaar: versturen, en de knop in de uitslag bijwerken */
  let versturen = false;
  async function naCasus(stil){         // stil: opgegeven vanuit de bibliotheek terwijl hij niet in beeld was (6 december)
    if (!S || S.mode !== "duel") return;
    bewaar();
    const id = S.duel.id, r = S.duel.ronde, lok = spel(id);
    const won = S.status === "won", tries = Math.min(usedTries(), MAX);
    lok.stuur = (lok.stuur || []).filter(x => x.r !== r).concat({ r, won, tries: won ? tries : MAX, clues: S.revealed, ms: lok.ms || NIET_GESPEELD, a: Actief.waarde() });
    lok.klaar = r + 1;
    spelZet(id, lok);
    if (!demo) online.syncSoon();        // het logboek (statistieken) gaat mee naar je andere apparaten
    if (!stil) tekenVervolg();
    await stuur(id);
    if (!stil) tekenVervolg();
  }
  /* 6 december 2026: een duelcasus die nog openstaat maar niet in beeld is (half gespeeld en weggeklikt). Alleen bij een duel
     dat volgens de laatst bekende lijst nog loopt, zodat een oud of verlopen duel de bibliotheek nooit blijft blokkeren. */
  function lopendBewaard(){
    if (demo || !p()) return [];
    const a = spelAlle(), ls = cache();
    return Object.keys(a).map(id => {
      const lok = a[id], d = ls.find(x => x.id === id);
      if (!lok || !lok.g || lok.g.status !== "playing" || !d || d.status !== "bezig") return null;
      if (S && S.mode === "duel" && S.duel && S.duel.id === id) return null;      // die is in beeld
      const ronde = (d.rondes || [])[lok.r];
      return ronde && ronde.s === lok.g.s ? { id, d, lok, ronde } : null;
    }).filter(Boolean);
  }
  /* rij 181: het duel met een geopende casus die nog niet af is (ook zonder gok), of null. Voor de casusteksten op je platen.
     Alleen zolang dat duel volgens de laatst bekende lijst loopt en niet verlopen is, zodat een oud duel nooit iets op slot houdt. */
  function openCasus(){
    if (demo || !p()) return null;
    const a = spelAlle();
    return cache().find(d => {
      const lok = a[d.id];
      return lok && lok.t0 && d.status === "bezig" && !(d.verloopt && d.verloopt <= Date.now())
        && lok.r < 3 && (lok.klaar || 0) <= lok.r && (d.mijn || []).length <= lok.r && !(lok.g && lok.g.status !== "playing");
    }) || null;
  }
  /* wat nog niet bij de server is, op volgorde versturen; zonder verbinding de volgende keer */
  async function stuur(id){
    const lok = spel(id); if (!lok || !(lok.stuur || []).length || !p()) return null;
    versturen = true;
    let d = null;
    try {
      for (const x of lok.stuur.slice().sort((a, b) => a.r - b.r)){
        d = await rpc("duel_ronde", args({ p_duel: id, p_ronde: x.r, p_won: x.won, p_tries: x.tries, p_clues: x.clues, p_ms: Math.round(x.ms), ...(Number.isInteger(x.a) && x.a >= 0 ? { p_actief_ms: x.a } : {}) }));
        const nu = spel(id); nu.stuur = (nu.stuur || []).filter(y => y.r !== x.r); spelZet(id, nu);
      }
    } catch(e){
      if (e.status && e.status < 500 && !Account.onbekend(e)){ const nu = spel(id); if (nu){ nu.stuur = []; spelZet(id, nu); } toast(fout(e), { duur: 6000 }); }
    } finally { versturen = false; }
    if (d){
      if (huidig && huidig.id === d.id) huidig = d;
      werkBij(d);
      if ((d.mijn || []).length >= 3) spelZet(id, null);
      haalStatus().catch(() => {});
    }
    return d;
  }
  async function stuurAlles(){ for (const id of Object.keys(spelAlle())) await stuur(id); }
  /* rij 188, voor het verhuizen: gespeelde casussen moeten bij de server zijn. Lukt dat niet, dan een fout */
  async function verstuurAlles(){
    if (demo || !p()) return;
    await stuurAlles();
    if (Object.values(spelAlle()).some(l => l && (l.stuur || []).length)) throw Object.assign(new Error("Duel niet verstuurd"), { offline: navigator.onLine === false });
  }
  const standen = () => demo || !p() ? {} : spelAlle();
  function zetStanden(a){ if (!demo && p() && a && typeof a === "object") zet(K.spel, Object.assign({}, a, spelAlle())); }      // wat hier al staat, gaat voor
  function werkBij(d){ const ls = cache(), i = ls.findIndex(x => x.id === d.id); if (i >= 0) ls[i] = d; else ls.unshift(d); zet(K.lijst, ls); appIcoon(); }

  /* ---------- in de uitslag van een duelcasus: wat nu ---------- */
  function vervolg(){ return `<div class="duelvervolg" id="duelVervolg">${vervolgBinnen()}</div>`; }
  function vervolgBinnen(){
    if (!S || S.mode !== "duel") return "";
    const r = S.duel.ronde, lok = spel(S.duel.id) || {}, wachtOpServer = versturen || (lok.stuur || []).length;
    const d = huidig || {}, tegen = d.tegen ? esc(d.tegen) : "je tegenstander";
    const stip = Array.from({ length: 3 }, (_, i) => `<i class="${i <= r ? "klaar" : ""}"></i>`).join("");
    const kop = `<div class="dvkop"><span class="caps">Spelersduel · ${esc(modus(d))}</span><span class="dustip" aria-label="${r + 1} van 3 casussen gespeeld">${stip}</span></div>`;
    if ((r < 2 && (dicht(d) || voorbij(d))) || (dicht(d) && d.status !== "klaar")) return `${kop}<p>${voorbij(d) || teLaat(d) ? "De tijd voor dit duel is om." : "Dit duel is afgelopen."}</p>
      <div class="actions">${d.status === "klaar" ? `<button class="btn" id="duUitslag">Bekijk de uitslag</button>` : ""}<button class="btn line" id="duNaar">Naar je duels</button></div>`;
    if (r === 0) return `${kop}<p>Casus 1 van 3 gespeeld. Wat ${tegen} deed, zie je pas als jullie allebei klaar zijn.</p>
      <div class="actions"><button class="btn" id="duVolgende">Volgende casus</button></div>`;
    const n = d.hun_aantal || 0;
    if (r === 1) return `${kop}<p>Casus 2 gespeeld. ${n >= 3 ? `Speel er nog één om de score van ${tegen} te zien!` : `Nog één casus. De uitslag zie je zodra ${tegen} ook klaar is.`}</p>
      <div class="actions"><button class="btn" id="duVolgende">Volgende casus</button></div>`;
    const klaar = d.status === "klaar";
    if (klaar || wachtOpServer) return `${kop}<p>Je drie casussen zijn gespeeld. ${klaar ? "De uitslag is binnen." : "Even geduld, je laatste casus wordt verstuurd."}</p>
      <div class="actions"><button class="btn" id="duUitslag"${klaar ? "" : " disabled"}>${klaar ? "Bekijk de uitslag" : "Even geduld…"}</button>${klaar ? `<button class="btn line" id="duNaar">Naar je duels</button>` : ""}</div>`;
    /* klaar, maar de ander nog niet: nog niet begonnen? Dan mag je het hem even laten weten */
    const deelKnop = !n && d.code && d.status === "bezig";
    return `${kop}<p>Je drie casussen zijn gespeeld. ${open_(d) ? `${tegen} heeft het duel nog niet aangenomen. Dat kan ${esc(totWanneer(d.verloopt))}; anders vervalt het.`
        : `${n ? `${tegen} speelde er ${n} van 3.` : `${tegen} is nog niet begonnen.`} De uitslag zie je zodra jullie allebei klaar zijn${d.verloopt ? ` (${esc(totWanneer(d.verloopt))})` : ""}.`}</p>
      <div class="actions">${deelKnop ? `<a class="btn wa" id="duWa" href="${esc(waLink(deelTekst(d)))}" target="_blank" rel="noopener">${WA_IC}WhatsApp</a><button class="btn line" id="duDeel">${deelAnders()}</button><button class="linklike" id="duNaar">Naar je duels</button>` : `<button class="btn line" id="duNaar">Naar je duels</button>`}<span class="msg" id="duMsg"></span></div>`;
  }
  function tekenVervolg(){ const el = $("duelVervolg"); if (!el) return; el.innerHTML = vervolgBinnen(); bindVervolg(); }
  function bindVervolg(){
    if ($("duVolgende")) $("duVolgende").onclick = () => { const d = huidig; if (d) speel(d); };
    if ($("duNaar")) $("duNaar").onclick = () => open();
    if ($("duDeel")) $("duDeel").onclick = () => deel(huidig, $("duMsg"), $("duelVervolg"));
    if ($("duUitslag")) $("duUitslag").onclick = () => onthul(huidig);
  }
  function deelTekst(d){
    const me = p(), m = modus(d);
    /* 23 november (Tom): het duel ligt al vast en jij speelde al (of je werd zelf uitgedaagd)? Dan geen nieuwe
       uitdaging, maar een herinnering dat de ander aan de beurt is. */
    const herinnering = d.tegen && d.status === "bezig" && (d.ik === "tegenstander" || (d.mijn || []).length > 0);
    const tijd = d.verloopt ? open_(d) && d.ik === "uitdager" ? ` Aannemen kan ${totWanneer(d.verloopt)}.` : ` Je hebt ${totWanneer(d.verloopt)}.` : "";
    const text = herinnering
      ? (d.ik === "tegenstander"
          ? `${d.tegen}, ik heb jouw spelersduel in Vestigia (${m}) gespeeld. Nu jij!${tijd} 🐾`
          : `${d.tegen}, ons spelersduel in Vestigia (${m}) staat klaar en ik heb al gespeeld. Nu jij!${tijd} 🐾`)
      : d.tegen
      ? `${d.tegen}, ik daag je uit voor een spelersduel in Vestigia (${m}): drie casussen, wie determineert ze het best?${tijd} 🐾`
      : `Wie durft? Ik daag je uit voor een spelersduel in Vestigia (${m}): drie casussen, wie determineert ze het best? Wie de link als eerste opent, speelt tegen mij. 🐾`;
    return { text, url: appLink({ duel: d.code, van: me && me.name }), kaal: true };
  }
  const deel = (d, msg, box) => { if (d) shareOut(deelTekst(d), msg, box); };

  /* ---------- balk boven de casus ---------- */
  function balk(){
    const el = $("duelBalk"); if (!el) return;
    if (!(S && S.mode === "duel")){ el.hidden = true; el.innerHTML = ""; return; }
    const d = huidig || {}, r = S.duel.ronde;
    const stip = Array.from({ length: 3 }, (_, i) => `<i class="${i < r ? "klaar" : i === r ? "nu" : ""}"></i>`).join("");
    el.hidden = false;
    el.innerHTML = `<div class="dbtekst"><span class="caps">Spelersduel · ${esc(modus(d))}</span>
        <b>${d.tegen ? `Tegen ${esc(d.tegen)}` : "Duel met een link"}</b></div>
      <span class="dustip" aria-label="casus ${r + 1} van 3">${stip}</span>
      <p class="fine">${d.expert ? "Eén determinatie: 7 punten na één waarneming, daarna 6 · 4 · 3 · 1; mis je, dan nog één gok voor 1 punt." : "Vijf pogingen, net als bij de dagcasus."} Elk punt telt: meeste punten na drie casussen wint.</p>`;
  }

  /* ---------- uitleg bij de eerste keer (23 november) ----------
     Eerst bewaarde het openen van het duelscherm de uitleg als gezien, ook in het voorbeeld (?duel=demo) en vóór
     23 november. Wie het duel eerder bekeek of testte, kreeg de uitleg op de startdag dus niet. Nu:
     - pas vanaf START_DAG bewaren, en nooit in het voorbeeld (daar één keer per keer laden);
     - een nieuwe sleutel (duel23), zodat een oude ‘gezien’ van vóór de startdag niet meer telt (ook niet via je andere
       apparaten: sleutels die met vestigia:nieuw: beginnen gaan mee in de voortgang);
     - de uitleg komt op drie plekken: het duelscherm (open), vóór de eerste casus als je via een uitnodiging of link
       meteen speelt (speel), en voor wie al speelde één keer bij het openen van de app (de wachtrij, hieronder). */
  const K_UITLEG = "vestigia:nieuw:duel23";
  let uitlegDemo = false;
  function uitlegGezien(){
    if (demo) return uitlegDemo;
    if (vandaagLokaal() < START_DAG) return true;
    try { return !!localStorage.getItem(K_UITLEG); } catch(e){ return true; }
  }
  const markeerUitleg = () => { if (demo) uitlegDemo = true; else try { localStorage.setItem(K_UITLEG, "1"); } catch(e){} };
  async function uitleg(o){
    if (uitlegGezien()) return;
    markeerUitleg();
    o = o || Nieuw.ONDERDELEN.find(x => x.id === "spelersduel");
    if (o) try { await Nieuw.toon(o); } catch(e){}
  }

  /* vraagteken naast de kop (Tom, 22 december): op het scherm alleen het nodige, de volledige regels achter een tik */
  function regels(){
    const b = $("duelVraag"), w = $("duelRegels"); if (!b || !w) return;
    w.innerHTML = `<p><b>Tijd.</b> 48 uur om aan te nemen, daarna allebei 48 uur om te spelen. Je eerste casus openen telt als aannemen. Zaterdag en zondag tellen niet mee.</p>
      <p><b>Te laat.</b> Niet aangenomen: het duel vervalt. Ben jij te laat en de ander klaar, dan verlies je. Zijn jullie allebei te laat, dan vervalt het.</p>
      <p><b>Beloning.</b> 3 eikels plus 1 per punt, en 10 extra bij winst of 5 bij gelijkspel (hooguit 60 per dag), plus XP. Een soort die je goed hebt, komt in je ${NAAM.vestiarium}. Een duel telt niet voor de ranglijst.</p>
      <p><b>Hoeveel.</b> Vijf duels tegelijk, en één tegelijk met dezelfde speler.</p>`;
    b.onclick = () => { w.hidden = !w.hidden; b.setAttribute("aria-expanded", String(!w.hidden)); };
  }
  regels();

  /* ---------- het scherm Spelersduel ---------- */
  let paneelOpen = false, revanche = null, gekozen = null, kiesExpert = null;
  async function open(opts){
    opts = opts || {};
    setView("duel");
    window.scrollTo({ top: 0, behavior: "auto" });
    if (opts.uitdaag){ paneelOpen = true; gekozen = opts.tegen === undefined ? gekozen : opts.tegen; revanche = opts.revanche || null; if (opts.expert !== undefined) kiesExpert = opts.expert; }
    render();
    /* uitleg bij de eerste keer (ook terug te vinden in de spelregels) */
    await uitleg();
  }
  let laden = 0;
  async function render(){
    const body = $("duelBody");
    if (!online.enabled && !demo){ body.innerHTML = `<p class="rankempty">Het spelersduel werkt alleen met de online ranglijst, en die is nog niet ingesteld voor deze versie.</p>`; return; }
    if (!p()){
      body.innerHTML = `<div class="playerbox"><p><b>Kies eerst een spelersnaam.</b> Dan weet je tegenstander tegen wie hij speelt.</p>
        <div class="row2"><button class="btn" id="duNaam">Kies een spelersnaam</button></div></div>`;
      $("duNaam").onclick = () => MENU_GO.player();
      return;
    }
    const nr = ++laden;
    gepeild = Date.now();             // update 102: net opgehaald, de klok voor het zelf verversen begint opnieuw
    teken(cache(), true);
    try {
      await stuurAlles();
      const [ls] = await Promise.all([haalLijst(), haalStatus()]);
      await haalProfielen(ls.map(d => d.tegen));
      if (nr === laden) teken(ls, false);
    } catch(e){ if (nr === laden) teken(cache(), false, Veld.aan() ? "Veldmodus: zonder internet kun je geen duel spelen. Zodra je weer online bent, kan het weer." : foutTekst(e, "Je duels zijn nu niet bereikbaar.", false)); }
  }
  /* indeling: jouw beurt · uitslag binnen · wacht op de ander · afgelopen */
  function groepen(ls){
    const g = { beurt: [], uitslag: [], wacht: [], klaar: [] };
    for (const d of ls){
      const mijn = Math.max((d.mijn || []).length, (spel(d.id) || {}).klaar || 0);
      if (d.status === "klaar") (d.gezien ? g.klaar : g.uitslag).push(d);
      else if (d.status === "verlopen" || d.status === "geweigerd") g.klaar.push(d);
      else if (d.status === "wacht") g.wacht.push(d);            // linkduel dat nog niemand aannam
      else if (mijn < 3) g.beurt.push(d);
      else g.wacht.push(d);
    }
    /* update 117 (a): afgelopen duels en binnengekomen uitslagen op volgorde van afloop, nieuwste bovenaan (de server
       stuurt ze op volgorde van maken, dus een duel dat je eerder begon maar later uitspeelde zakte onder recentere) */
    const afloop = d => d.klaar || d.gemaakt || 0;
    g.klaar.sort((a, b) => afloop(b) - afloop(a)); g.uitslag.sort((a, b) => afloop(b) - afloop(a));
    return g;
  }
  function teken(ls, bezig, melding){
    const body = $("duelBody"), g = groepen(ls);
    const gewonnen = ls.filter(d => d.uitslag === "gewonnen").length;
    $("duelTotaal").innerHTML = `${gewonnen}<small>${gewonnen === 1 ? "duel" : "duels"} gewonnen</small>`;
    const kan = actief();
    body.innerHTML = `
      ${melding ? `<p class="rankempty">${esc(melding)}</p>` : ""}
      ${demo ? `<p class="duelvoorbeeld"><b>Voorbeeld.</b> Niets wordt opgeslagen of verstuurd. De andere spelers zijn nep en spelen hun casussen vanzelf, een paar seconden nadat jij klaar bent.</p>` : ""}
      <div class="duelstart">
        ${kan ? `<button class="btn" id="duUitdagen" aria-expanded="${paneelOpen}">Daag iemand uit</button>`
              : !orgAan("duels") ? `<p class="fine"><b>Duels staan uit bij jouw organisatie.</b> Wat al loopt, kun je hier afmaken.</p>`
              : `<p class="fine"><b>Het spelersduel begint op maandag 23 november.</b> Word je eerder uitgedaagd door een tester, dan kun je wel al meespelen.</p>`}
      </div>
      <section class="duelpaneel" id="duPaneel"${paneelOpen && kan ? "" : " hidden"}></section>
      ${sectie("Jouw beurt", g.beurt, kaartBeurt)}
      ${sectie("De uitslag is binnen", g.uitslag, kaartUitslag)}
      ${sectie("Wacht op de ander", g.wacht, kaartWacht)}
      ${sectie("Afgelopen", g.klaar.slice(0, 15), kaartKlaar)}
      ${!ls.length ? `<p class="rankempty">${bezig ? "Duels laden…" : "Je hebt nog geen duels gespeeld. Daag een leaguegenoot uit, of deel een link in de groepsapp."}</p>` : ""}`;
    if ($("duUitdagen")) $("duUitdagen").onclick = () => { paneelOpen = !paneelOpen; revanche = null; teken(cache(), false); if (paneelOpen) setTimeout(() => $("duTegen") && $("duTegen").focus(), 50); };
    if (paneelOpen && kan) paneel();
    body.querySelectorAll("[data-du]").forEach(b => b.onclick = () => actie(b.dataset.du, b.dataset.id, b));
  }
  const sectie = (kop, ls, kaart) => ls.length ? `<section class="duelsec"><h3>${esc(kop)} <small>${ls.length}</small></h3><div class="lglist">${ls.map(kaart).join("")}</div></section>` : "";
  const tegenNaam = d => d.tegen ? esc(d.tegen) : "Nog niemand";
  const regelStand = d => d.stand && d.tegen && (d.stand.w + d.stand.v + d.stand.g) ? `<span class="dustand">onderling ${d.stand.w}–${d.stand.v}${d.stand.g ? ` (${d.stand.g} gelijk)` : ""}</span>` : "";
  function kaartBeurt(d){
    const mijn = Math.max((d.mijn || []).length, (spel(d.id) || {}).klaar || 0), ikDaag = d.ik === "uitdager";
    const wie = ikDaag ? ((d.link || (d.regels >= 2 && d.aangenomen)) && !mijn ? `${esc(d.tegen)} nam je duel aan` : `Jij tegen ${tegenNaam(d)}`) : `${esc(d.tegen)} daagt je uit`;
    return `<article class="lgcard duelkaart beurt">
      <div class="dk-top">${av(ikDaag ? (d.tegen || null) : d.tegen)}<div><h4>${wie}</h4><p class="fine">${esc(modus(d))} · ${mijn ? `casus ${mijn + 1} van 3` : "drie casussen"}</p>
        <p class="fine dk-tijd">${open_(d) ? (ikDaag ? `Nog niet aangenomen, kan ${esc(totWanneer(d.verloopt))}` : `Aannemen kan ${esc(totWanneer(d.verloopt))}`) : esc(hoofd(totWanneer(d.verloopt)))}</p></div></div>
      <div class="actions"><button class="btn" data-du="speel" data-id="${esc(d.id)}">${mijn ? "Ga verder" : "Speel"}</button>
        ${!ikDaag && !mijn && (open_(d) || !(d.regels >= 2)) ? `<button class="btn line" data-du="weiger" data-id="${esc(d.id)}">Afwijzen</button>` : ""}<span class="msg"></span></div>${mijnCasussen(d)}</article>`;
  }
  function kaartUitslag(d){
    return `<article class="lgcard duelkaart uitslag">
      <div class="dk-top">${av(d.tegen)}<div><h4>Duel met ${esc(d.tegen)}</h4><p class="fine">${esc(modus(d))} · ${teLaat(d) ? "de tijd is om" : "jullie zijn allebei klaar"}</p></div></div>
      <div class="actions"><button class="btn" data-du="onthul" data-id="${esc(d.id)}">Bekijk de uitslag</button></div></article>`;
  }
  function kaartWacht(d){
    const n = d.hun_aantal || 0, vrij = d.status === "wacht";
    const deelKnoppen = vrij || !n ? `<div class="actions"><a class="btn line wa" href="${esc(waLink(deelTekst(d)))}" target="_blank" rel="noopener">${WA_IC}WhatsApp</a><button class="btn line" data-du="deel" data-id="${esc(d.id)}">${deelAnders()}</button><span class="msg"></span></div>` : "";
    return `<article class="lgcard duelkaart">
      <div class="dk-top">${av(d.tegen || null)}<div><h4>${vrij ? "Duel met een link" : `Wacht op ${esc(d.tegen)}`}</h4>
        <p class="fine">${esc(modus(d))} · ${vrij ? "nog door niemand aangenomen" : open_(d) ? "nog niet aangenomen" : n ? `${esc(d.tegen)} speelde ${n} van 3` : d.hun_begonnen ? `${esc(d.tegen)} is begonnen` : "nog niet begonnen"}</p>
        <p class="fine dk-tijd">${open_(d) ? `Aannemen kan ${esc(totWanneer(d.verloopt))}` : esc(hoofd(totWanneer(d.verloopt)))}</p></div></div>
      ${deelKnoppen}${mijnCasussen(d)}</article>`;
  }
  /* update 107: in een lopend duel je eigen casussen terugzien (soort, goed of niet, punten); van de ander niets */
  function mijnCasussen(d){
    const mijn = (d.mijn || []).slice().sort((a, b) => a.r - b.r);
    if (!mijn.length || !d.rondes) return "";
    const li = mijn.map(x => { const t = BY_ID.get((d.rondes[x.r] || {}).s);
      return `<li><div class="drsoort"><span class="caps">Casus ${x.r + 1}</span><b>${esc(t ? t.n : "?")}</b>${t ? `<i>${esc(t.s)}</i>` : ""}</div><div class="drspeler">${regel(x, d.expert)}</div></li>`; }).join("");
    return `<details class="dumijn"><summary>Mijn casussen <small>${mijn.length} van 3 · ${som(mijn)} ${som(mijn) === 1 ? "punt" : "punten"}</small></summary><ol>${li}</ol></details>`;
  }
  function kaartKlaar(d){
    const pu = som(d.mijn), ph = som(d.hun);
    const laat = teLaat(d);
    const tekst = d.status === "verlopen" ? (!d.tegen ? "Niemand nam de link aan"
        : d.regels >= 2 ? (d.aangenomen ? "Geen van jullie was op tijd klaar" : d.ik === "uitdager" ? `${esc(d.tegen)} nam het duel niet aan` : `Je nam het duel van ${esc(d.tegen)} niet aan`) : (d.mijn || []).length ? `${esc(d.tegen)} speelde niet op tijd` : d.hun_aantal ? "Je speelde niet op tijd" : "Geen van jullie speelde op tijd")
      : d.status === "geweigerd" ? (d.ik === "uitdager" ? `${esc(d.tegen)} zei nee` : "Je zei nee")
      : d.uitslag === "gewonnen" ? `Gewonnen van ${esc(d.tegen)}` : d.uitslag === "verloren" ? `Verloren van ${esc(d.tegen)}` : `Gelijkspel tegen ${esc(d.tegen)}`;
    const kls = d.uitslag === "gewonnen" ? " gewonnen" : d.uitslag === "verloren" ? " verloren" : "";
    return `<article class="lgcard duelkaart${kls}">
      <div class="dk-top">${av(d.tegen || null)}<div><h4>${tekst}</h4><p class="fine">${esc(modus(d))}${d.status === "klaar" ? laat ? ` · ${laat === "ik" ? "je was" : `${esc(d.tegen)} was`} niet op tijd klaar` : ` · ${pu}–${ph} punten` : ""} ${regelStand(d)}</p></div></div>
      ${d.tegen && actief() ? `<div class="actions">${d.status === "klaar" ? `<button class="btn line" data-du="onthul" data-id="${esc(d.id)}">Terugkijken</button>` : ""}<button class="btn line" data-du="revanche" data-id="${esc(d.id)}">${d.status === "klaar" ? "Revanche" : "Nieuw duel"}</button><span class="msg"></span></div>` : ""}</article>`;
  }
  /* rij 182: verloren op tijd. ‘ik’, ‘ander’ of leeg */
  const teLaat = d => d.regels >= 2 && d.status === "klaar" ? ((d.mijn || []).length < 3 ? "ik" : (d.hun || []).length < 3 ? "ander" : "") : "";
  const som = rs => (rs || []).reduce((a, r) => a + (+r.punten || 0), 0);
  async function actie(soort, id, knop){
    const d = cache().find(x => x.id === id); if (!d) return;
    const msg = knop.parentElement.querySelector(".msg");
    if (soort === "speel") return speel(d);
    if (soort === "onthul") return onthul(d);
    if (soort === "deel") return deel(d, msg, knop.closest("article"));
    if (soort === "revanche") return open({ uitdaag: true, tegen: d.tegen, revanche: d.status === "klaar" ? d.id : null, expert: d.expert });
    if (soort === "weiger"){
      if (!knop.dataset.zeker){ knop.dataset.zeker = "1"; knop.textContent = "Zeker weten?"; setTimeout(() => { delete knop.dataset.zeker; knop.textContent = "Afwijzen"; }, 4000); return; }
      try { await rpc("duel_weiger", args({ p_duel: d.id })); toast(`Je hebt het duel van ${d.tegen} afgeslagen.`); render(); }
      catch(e){ if (msg) msg.textContent = fout(e); }
    }
  }

  /* ---------- uitdagen: tegen wie, en welke modus ---------- */
  let zoekT = null;
  function paneel(){
    const el = $("duPaneel"), expert = kiesExpert === null ? pref.expert : kiesExpert;
    el.innerHTML = `
      <label class="flab" for="duTegen">Tegen wie?</label>
      <div class="row2"><input id="duTegen" maxlength="20" placeholder="Zoek een spelersnaam" autocomplete="off" value="${esc(gekozen || "")}"></div>
      <div class="dukeus" id="duKeus" role="group" aria-label="Spelers"></div>
      <label class="dulink"><input type="checkbox" id="duLink"${gekozen === "" ? " checked" : ""}> Of maak een duel met een link: wie hem als eerste opent, speelt tegen je</label>
      <span class="flab">Modus</span>
      <div class="seg duseg${expert ? " expert" : ""} klaar" role="group" aria-label="Modus van het duel">
        <button type="button" id="duKl" aria-pressed="${!expert}">Klassiek</button><button type="button" id="duEx" aria-pressed="${expert}">Expert</button></div>
      <p class="fine" id="duModusUitleg">${expert ? "Expert: één determinatie per casus, tot 7 punten; hoe minder waarnemingen je opent, hoe meer. Mis je, dan nog één gok voor 1 punt." : "Klassiek: vijf pogingen per casus; hoe eerder goed, hoe meer punten."}</p>
      ${revanche ? `<p class="fine">Revanche: dezelfde tegenstander, drie nieuwe casussen.</p>` : ""}
      <div class="actions"><button class="btn" id="duStart">Start het duel</button><button class="linklike" id="duAnnuleer">Annuleren</button><span class="msg" id="duStartMsg"></span></div>
      <p class="fine">Na het aannemen hebben jullie allebei 48 uur. Het weekend telt niet mee.</p>`;
    const inp = $("duTegen"), link = $("duLink");
    const kies = naam => { gekozen = naam; inp.value = naam; link.checked = false; zoek(naam); };
    inp.oninput = () => { gekozen = inp.value.trim(); if (gekozen) link.checked = false; clearTimeout(zoekT); zoekT = setTimeout(() => zoek(inp.value), 250); };
    link.onchange = () => { if (link.checked){ gekozen = ""; inp.value = ""; } else gekozen = null; zoek(""); };
    /* niet opnieuw tekenen: dan schuift de groene keuze niet (zelfde animatie als in de dagcasus) */
    const zetModus = x => {
      kiesExpert = x;
      const seg = el.querySelector(".duseg");
      seg.classList.toggle("expert", x);
      $("duKl").setAttribute("aria-pressed", String(!x)); $("duEx").setAttribute("aria-pressed", String(x));
      $("duModusUitleg").textContent = x ? "Expert: één determinatie per casus, tot 7 punten; hoe minder waarnemingen je opent, hoe meer. Mis je, dan nog één gok voor 1 punt." : "Klassiek: vijf pogingen per casus; hoe eerder goed, hoe meer punten.";
    };
    $("duKl").onclick = () => zetModus(false); $("duEx").onclick = () => zetModus(true);
    $("duAnnuleer").onclick = () => { paneelOpen = false; revanche = null; gekozen = null; teken(cache(), false); };
    $("duStart").onclick = () => begin(link.checked ? "" : inp.value.trim(), kiesExpert === null ? pref.expert : kiesExpert);
    paneel.kies = kies;
    zoek(inp.value);
  }
  let zoekNr = 0;
  async function zoek(q){
    const box = $("duKeus"); if (!box) return;
    const nr = ++zoekNr;
    try {
      const rows = await rpc("duel_zoek", args({ p_q: String(q || "").trim() }));
      if (nr !== zoekNr || !$("duKeus")) return;
      await haalProfielen(rows.map(r => r.name));
      if (nr !== zoekNr || !$("duKeus")) return;
      const bron = { league: "league", recent: "eerder" };
      box.innerHTML = rows.length ? rows.map(r => `<button type="button" class="dukies" data-n="${esc(r.name)}" aria-pressed="${!!gekozen && gekozen.toLowerCase() === r.name.toLowerCase()}">${av(r.name)}<span>${esc(r.name)}${bron[r.bron] ? `<small>${bron[r.bron]}</small>` : ""}</span></button>`).join("")
        : `<p class="fine">${q ? "Geen speler gevonden met deze naam." : "Typ een naam. Je leaguegenoten en wie je eerder uitdaagde, staan hier straks bovenaan."}</p>`;
      box.querySelectorAll(".dukies").forEach(b => b.onclick = () => paneel.kies(b.dataset.n));
    } catch(e){ if (nr === zoekNr && $("duKeus")) box.innerHTML = `<p class="fine">${esc(fout(e))}</p>`; }
  }
  /* de dagcasussen rond vandaag liever niet in een duel (dan zou het duel de dagcasus verklappen, of andersom) */
  function overslaan(){
    const t = todayIndex(), ids = new Set();
    /* update 102: staat er ooit weer een soort in OEFENEN_NA_DAGCASUS, dan ook niet in een duel vóór zijn eerste dagcasus */
    OEFENEN_NA_DAGCASUS.filter(id => !oefenbaar(id)).forEach(id => ids.add(id));
    for (let i = Math.max(0, t - 14); i <= t + 21; i++){ try { ids.add(daily(i).id); } catch(e){} }
    return [...ids].slice(0, 60);
  }
  async function begin(tegen, expert){
    const msg = $("duStartMsg"), knop = $("duStart");
    if (tegen === null || (tegen === "" && !$("duLink").checked)){ msg.textContent = "Kies een speler, of vink aan dat je een link wilt delen."; return; }
    knop.disabled = true; msg.textContent = "De casussen worden gekozen…";
    try {
      await stuurAlles();
      const d = await rpc("duel_maak", args({ p_tegen: tegen || null, p_expert: !!expert, p_skip: overslaan(), p_revanche: revanche }));
      paneelOpen = false; revanche = null; gekozen = null;
      werkBij(d);
      if (d.status === "wacht"){ teken(cache(), false); linkPop(d); }    // eerst de link versturen, spelen kan als iemand hem aanneemt
      else speel(d);
    } catch(e){ knop.disabled = false; msg.textContent = fout(e); }
  }

  /* ---------- de uitslag: casus voor casus open ---------- */
  function regel(r, expert){
    if (!r) return `<span class="dr-niet">niet gespeeld</span>`;
    if (!r.won) return `<span class="dr-mis">✕ niet gevonden</span><b>0</b>`;
    const w = expert ? (r.tries >= 2 ? "via het vangnet" : `${r.clues} ${r.clues === 1 ? "waarneming" : "waarnemingen"}`) : `${r.tries} ${r.tries === 1 ? "poging" : "pogingen"}`;
    return `<span class="dr-goed">✓ ${w}</span><b>${r.punten}</b>`;
  }
  async function onthul(d){
    if (!d) return;
    if (!d.rondes || !kent(d)) return teOud();
    await haalProfielen([d.tegen]);
    const pop = $("duelPop"), body = $("duelPopBody"), mijn = d.mijn || [], hun = d.hun || [];
    const pu = som(mijn), ph = som(hun);
    const naam = esc(d.tegen);
    const oordeel = d.uitslag === "gewonnen" ? "Je wint!" : d.uitslag === "verloren" ? `${naam} wint` : "Gelijkspel";
    const laat = teLaat(d);
    /* rij 182: bij te laat tellen de punten niet, dus dan de reden bovenaan en geen puntentotaal (10–0 voor jou en toch verliezen is verwarrend) */
    const waarom = laat === "ik" ? "Volgende keer beter!" : laat ? "De winst is voor jou." : berichtje(d.uitslag, pu, d.tegen);
    const eik = d.eikels !== undefined && d.eikels !== null ? +d.eikels : 3 + pu + (d.uitslag === "gewonnen" ? 10 : d.uitslag === "gelijk" ? 5 : 0);
    const rondes = d.rondes.map((ro, i) => {
      const t = BY_ID.get(ro.s), a = mijn.find(x => x.r === i), b = hun.find(x => x.r === i);
      const beste = !laat && a && b ? (a.punten > b.punten ? "a" : b.punten > a.punten ? "b" : "") : "";
      return `<li class="duronde" style="--i:${i}"><div class="drsoort"><span class="caps">Casus ${i + 1}</span><b>${esc(t.n)}</b><i>${esc(t.s)}</i></div>
        <div class="drspeler${beste === "a" ? " beste" : ""}"><small>Jij</small>${regel(a, d.expert)}</div>
        <div class="drspeler${beste === "b" ? " beste" : ""}"><small>${naam}</small>${regel(b, d.expert)}</div></li>`;
    }).join("");
    const st = d.stand || { w: 0, v: 0, g: 0 };
    const kls = d.uitslag === "gewonnen" ? "gewonnen" : d.uitslag === "verloren" ? "verloren" : "gelijk";
    body.innerHTML = `
      <div class="top"><span class="caps">Spelersduel · ${esc(modus(d))}${demo ? " · voorbeeld" : ""}</span><button class="iconbtn" id="duPopX" aria-label="Sluiten"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></div>
      <div class="duwie"><div>${av(true, "mid")}<b>Jij</b></div><span class="duvs">tegen</span><div>${av(d.tegen, "mid")}<b>${naam}</b></div></div>
      ${laat ? `<p class="dulaat"><b>${laat === "ik" ? "Je was" : `${naam} was`} niet op tijd klaar.</b> Dan tellen de punten niet.</p>` : ""}
      <ol class="durondes">${rondes}</ol>
      ${laat ? `<div class="dutotaal laat"><div><small>Jij</small><b>${laat === "ik" ? "niet op tijd" : "op tijd"}</b></div><div><small>${naam}</small><b>${laat === "ik" ? "op tijd" : "niet op tijd"}</b></div></div>`
        : `<div class="dutotaal"><div><small>Jij</small><b data-tel="${pu}">0</b></div><span>punten</span><div><small>${naam}</small><b data-tel="${ph}">0</b></div></div>`}
      <div class="duoordeel ${kls}"><h2 id="duelPopH">${oordeel}</h2><p>${esc(waarom)}</p>
        <p class="eikelline" id="duEikels"${!d.gezien && laat !== "ik" ? "" : " hidden"}>${EIKEL} +${eik} ${eik === 1 ? "eikel" : "eikels"} · +${d.uitslag === "gewonnen" ? 20 : 10} XP</p>
        <p class="fine">Onderling: jij ${st.w}, ${naam} ${st.v}${st.g ? `, ${st.g} gelijk` : ""}.</p></div>
      <div class="actions dumidden">${actief() ? `<button class="btn" id="duRevanche">Revanche</button>` : ""}<button class="btn line" id="duPopSluit">Sluiten</button></div>`;
    pop.classList.toggle("stil", reduce());
    pop.classList.remove("af");
    pop.hidden = false;
    $("duPopX").onclick = $("duPopSluit").onclick = sluitPop;
    if ($("duRevanche")) $("duRevanche").onclick = () => { sluitPop(); open({ uitdaag: true, tegen: d.tegen, revanche: d.id, expert: d.expert }); };
    $("duPopSluit").focus({ preventScroll: true });
    const nieuw = !d.gezien;
    /* pas als ‘gezien’ bewaren als je de uitslag zelf sluit: wie meteen op ‘Vernieuwen’ tikt (nieuwe versie), krijgt hem opnieuw */
    sluitHaak = nieuw ? () => {
      rpc("duel_gezien", args({ p_duel: d.id })).then(() => { d.gezien = true; werkBij(d); return haalStatus(); }).then(() => { if (VIEW === "duel") render(); }).catch(() => {});
    } : null;
    /* casussen één voor één, dan de totalen tellen, dan het oordeel */
    const telOp = () => body.querySelectorAll("[data-tel]").forEach(b => { b.textContent = b.dataset.tel; });
    if (reduce()){ telOp(); pop.classList.add("af"); }
    else {
      await wacht(450 + 3 * 700);
      const els = [...body.querySelectorAll("[data-tel]")], t0 = performance.now();
      await new Promise(klaar => { const stap = nu => { const x = Math.min(1, (nu - t0) / 700); els.forEach(b => { b.textContent = String(Math.round(+b.dataset.tel * x)); }); if (x < 1) requestAnimationFrame(stap); else klaar(); }; requestAnimationFrame(stap); });
      await wacht(250);
      if (!pop.hidden) pop.classList.add("af");
    }
    if (nieuw && !demo){ await wacht(reduce() ? 0 : 600); Profiel.naSpel().catch(() => {}); }
  }
  /* een wisselend zinnetje onder ‘Je wint!’, ‘X wint’ of ‘Gelijkspel’ (de punten staan er al boven) */
  const BERICHT = {
    gewonnen: ["Gefeliciteerd, dit duel was jij de betere!", "Netjes gedaan! Nog een potje?", "Sterk gedetermineerd. {x} wil vast revanche.",
               "Gewonnen! Je veldkennis liet zich zien.", "Mooi duel. Deze mag je in je veldboekje schrijven."],
    verloren: ["Deze keer was {x} je de baas. Neem revanche!", "Jammer! Volgende keer beter. Nog een potje?", "Net niet. Wie lacht er na de revanche?",
               "{x} wint dit duel, maar je hebt wel drie soorten geoefend.", "Verloren, maar de stand is nog niet definitief. Revanche?"],
    gelijk:   ["Gelijk opgegaan! Wie beslist het in de revanche?", "Precies even goed als {x}. Spannend!", "Gelijkspel. Een revanche moet de doorslag geven."],
    nul:      ["Geen van jullie vond een soort. Lastige casussen! Nog een poging?"]
  };
  function berichtje(uitslag, punten, tegen){
    const lijst = BERICHT[uitslag === "gelijk" && !punten ? "nul" : uitslag] || BERICHT.gelijk;
    return lijst[Math.floor(Math.random() * lijst.length)].replace("{x}", tegen || "je tegenstander");
  }
  /* sluitHaak: wat er moet gebeuren zodra de speler de pop-up zelf sluit of een keuze maakt */
  let sluitHaak = null;
  function sluitPop(){
    const pop = $("duelPop"), h = sluitHaak; sluitHaak = null;
    if (pop && !pop.hidden){ pop.hidden = true; pop.classList.remove("af"); }
    if (h) h();
  }
  $("duelPop").addEventListener("click", e => { if (e.target === $("duelPop")) sluitPop(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("duelPop").hidden) sluitPop(); });

  /* ---------- pop-up: je duel met een link staat klaar (update 74) ---------- */
  function linkPop(d){
    const pop = $("duelPop"), body = $("duelPopBody");
    body.innerHTML = `
      <div class="top"><span class="caps">Spelersduel · ${esc(modus(d))}</span><button class="iconbtn" id="duPopX" aria-label="Sluiten"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></div>
      <div class="duuitdaging">${av(true, "mid")}<h2 id="duelPopH">Je duel staat klaar!</h2>
        <p>Stuur de link naar wie je wilt uitdagen. Zodra iemand hem aanneemt, spelen jullie allebei dezelfde drie casussen. De link is geldig ${esc(totWanneer(d.verloopt))}.</p></div>
      <div class="actions dumidden"><a class="btn wa" id="duPopWa" href="${esc(waLink(deelTekst(d)))}" target="_blank" rel="noopener">${WA_IC}WhatsApp</a><button class="btn line" id="duPopDeel">${deelAnders()}</button></div>
      <p class="msg" id="duPopMsg"></p>
      <p class="fine">De link staat ook bij je duels, onder ‘Wacht op de ander’.</p>`;
    pop.classList.remove("af"); pop.hidden = false;
    $("duPopX").onclick = sluitPop;
    $("duPopWa").onclick = () => setTimeout(sluitPop, 300);
    $("duPopDeel").onclick = () => shareOut(deelTekst(d), $("duPopMsg"), body);
    $("duPopWa").focus({ preventScroll: true });
  }

  /* ---------- pop-up: je bent uitgedaagd ---------- */
  function uitdagingPop(d, vrij, gezien){
    const pop = $("duelPop"), body = $("duelPopBody");
    const aangenomen = d.ik === "uitdager";        // update 74: iemand nam jouw link aan
    return new Promise(klaar => {
      let gekozen = false;
      const keuze = () => { if (gekozen) return; gekozen = true; if (gezien) gezien(); };
      body.innerHTML = `
        <div class="top"><span class="caps">Spelersduel</span><button class="iconbtn" id="duPopX" aria-label="Sluiten"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></div>
        <div class="duuitdaging">${av(d.tegen, "mid")}<h2 id="duelPopH">${aangenomen ? `${esc(d.tegen)} nam je duel aan!` : `${esc(d.tegen)} daagt je uit!`}</h2>
          <p>${aangenomen ? `Nu kunnen jullie allebei spelen: drie casussen in <b>${esc(modus(d))}</b>. Jullie hebben ${esc(totWanneer(d.verloopt))}.`
               : vrij ? `Drie casussen in <b>${esc(modus(d))}</b>. Neem je de uitdaging aan, dan hebben jullie allebei 48 uur.`
               : open_(d) ? `Drie casussen in <b>${esc(modus(d))}</b>. Aannemen kan ${esc(totWanneer(d.verloopt))}. Tik je op ‘Speel nu’, dan heb je 48 uur.`
               : `Drie casussen in <b>${esc(modus(d))}</b>. ${esc(d.tegen)} speelt dezelfde casussen; jullie hebben ${esc(totWanneer(d.verloopt))}.`}${d.regels >= 2 ? " Te laat is verlies." : ""}</p></div>
        <div class="actions"><button class="btn" id="duJa">${vrij ? "Neem de uitdaging aan" : "Speel nu"}</button>${!vrij && !aangenomen ? `<button class="btn line" id="duNee">Afwijzen</button>` : ""}<button class="linklike" id="duLater">Later</button><span class="msg" id="duPopMsg"></span></div>`;
      pop.hidden = false; $("duJa").focus({ preventScroll: true });
      /* ook sluiten via de achtergrond of Escape telt als een keuze (‘later’) */
      sluitHaak = () => { keuze(); klaar(); };
      const dicht = () => sluitPop();
      $("duPopX").onclick = $("duLater").onclick = dicht;
      $("duJa").onclick = async () => {
        if (!vrij){ keuze(); sluitHaak = null; klaar(); return speel(d); }
        $("duJa").disabled = true; $("duPopMsg").textContent = "Even geduld…";
        try { const n = await rpc("duel_neem", args({ p_code: d.code })); werkBij(n); keuze(); sluitHaak = null; klaar(); speel(n); haalStatus().catch(() => {}); }
        catch(e){ $("duJa").disabled = false; $("duPopMsg").textContent = fout(e); }
      };
      if ($("duNee")){
        const nee = $("duNee");
        nee.onclick = async () => {
          if (!nee.dataset.zeker){ nee.dataset.zeker = "1"; nee.textContent = "Zeker weten?"; return; }
          try { await rpc("duel_weiger", args({ p_duel: d.id })); toast(`Je hebt het duel van ${d.tegen} afgeslagen.`); dicht(); haalStatus().catch(() => {}); }
          catch(e){ $("duPopMsg").textContent = fout(e); }
        };
      }
    });
  }

  /* ---------- een duellink openen ---------- */
  async function verwerkLink(){
    const code = lees(K.link);
    if (!code || !online.enabled || demo) return;
    if (!p()) return;                                  // eerst een naam (welkomstbalk); daarna naNaam()
    zet(K.link, null);
    try {
      const d = await rpc("duel_haal", args({ p_code: code }));
      await haalProfielen([d.tegen]);
      /* niet wachten op de pop-up: zo ziet de wachtrij dat er al iets open staat en toont hij niets anders */
      if (d.ik === "vrij"){ uitdagingPop(d, true); return; }
      werkBij(d);
      if (d.ik === "uitdager") return open();
      if (d.status === "klaar"){ onthul(d); return; }
      if (d.status === "bezig" && (d.mijn || []).length < 3){ if ((d.mijn || []).length) speel(d); else uitdagingPop(d, false); return; }
      return open();
    } catch(e){ toast(fout(e), { duur: 6000 }); }
  }
  function naNaam(){ haalStatus().catch(() => {}); setTimeout(() => verwerkLink(), 600); }
  /* welkomstbalk voor wie via een duellink binnenkomt zonder naam */
  function welkomTekst(){
    if (!lees(K.link)) return null;
    const van = lees(K.van);
    return `<b>${van ? esc(van) + " daagt" : "Iemand daagt"} je uit voor een spelersduel.</b> Kies een spelersnaam, dan kun je meteen spelen: drie casussen, wie determineert ze het best?`;
  }

  /* ---------- wachtrij bij het openen: een uitslag die binnen is, of een nieuwe uitdaging ---------- */
  let kandidaat = null;
  const wachtDuel = { id: "duel", prio: 1.5,
    /* update 160: kwam de duelpop-up niet aan bod, dan een korte melding (een uitdaging vervalt als je hem niet op tijd aanneemt) */
    async rest(){ return (await wachtDuel.kan()) ? "Er staat een duel voor je klaar." : null; },
    async kan(){
      kandidaat = null;
      if (!p() || lees(K.link) || (S && S.mode === "duel")) return false;     // niet midden in een duel
      const s = await haalStatus().catch(() => null);
      if (!s || !(s.voor_jou || s.uitslagen)) return false;
      const ls = await haalLijst();
      await haalProfielen(ls.map(d => d.tegen));
      const g = groepen(ls), getoond = lees(K.pop) || {};
      kandidaat = g.uitslag[0] || g.beurt.find(d => (d.ik === "tegenstander" || d.link || (d.regels >= 2 && d.aangenomen)) && !(d.mijn || []).length && getoond[d.id] !== todayIndex()) || null;
      return !!kandidaat;
    },
    toon(){
      if (kandidaat.status === "klaar") return onthul(kandidaat);
      /* pas als ‘getoond’ bewaren als de speler iets kiest (spelen, later, nee, sluiten).
         Zo komt de uitnodiging terug als je meteen op ‘Vernieuwen’ tikt bij een nieuwe versie. */
      const d = kandidaat;
      return uitdagingPop(d, false, () => { const g = lees(K.pop) || {}; g[d.id] = todayIndex(); zet(K.pop, g); });
    } };
  Wachtrij.voeg(wachtDuel);

  /* ---------- update 102 (Tom, 23 november): zelf zoeken naar nieuws in je duels ----------
     Eerst haalde de app je duels alleen op bij het opstarten, bij het openen van het duelscherm en na iets wat je zelf deed.
     Een nieuwe uitdaging of uitslag zag je dus pas als je toevallig op Spelen tikte. Nu kijkt hij zelf, zoals bij updates
     (js/app.js, zoekUpdates): bij terugkomen in de app (als de vorige keer minstens een minuut geleden is), elke 2 minuten
     op het duelscherm en elke 10 minuten elders, alleen als de app in beeld is en er verbinding is. Eén klein verzoek
     (duel_status); de lijst zelf alleen op het duelscherm.
     - Op het duelscherm: de lijst wordt stil ververst (geen ‘Duels laden…’), alleen als er iets veranderde, en niet terwijl
       het uitdaagpaneel openstaat of er nog een ronde verstuurd wordt.
     - Elders: komt er een uitdaging of uitslag bij, dan dezelfde pop-up als bij het openen (wachtDuel), maar alleen als er
       niets anders open staat, je niet midden in een casus zit, er geen nieuwe versie klaarstaat en de uitleg voor nieuwe
       spelers al gezien is. Anders blijft het bij het bolletje op Spelen, en komt de pop-up bij de volgende keer openen. */
  const PEIL_DUEL = 2 * 60000, PEIL_ELDERS = 10 * 60000, PEIL_TERUG = 60000;
  let gepeild = Date.now(), peilt = false;
  const midInCasus = () => !!S && S.status === "playing" && (S.mode === "duel" || !!(S.guesses && S.guesses.length));
  async function peil(terug){
    if (demo || !online.enabled || !p() || !zichtbaar() || peilt || versturen) return;
    if (document.visibilityState !== "visible" || !navigator.onLine) return;
    if (Date.now() - gepeild < (terug ? PEIL_TERUG : VIEW === "duel" ? PEIL_DUEL : PEIL_ELDERS)) return;
    gepeild = Date.now(); peilt = true;
    try {
      const oud = status(), s = await haalStatus();
      if (!s) return;
      if (VIEW === "duel"){
        if (paneelOpen) return;
        const voor = JSON.stringify(cache()), ls = await haalLijst();
        if (JSON.stringify(ls) === voor) return;
        await haalProfielen(ls.map(d => d.tegen));
        if (VIEW === "duel" && !paneelOpen && !versturen) teken(ls, false);
        return;
      }
      const meer = (s.voor_jou || 0) > (oud.voor_jou || 0) || (s.uitslagen || 0) > (oud.uitslagen || 0);
      if (!meer || Wachtrij.ietsOpen() || midInCasus() || window.__nieuweVersie) return;
      try { if (!localStorage.getItem("vestigia:tutorial")) return; } catch(e){ return; }
      if (await wachtDuel.kan() && !Wachtrij.ietsOpen() && !midInCasus() && VIEW !== "duel") await Wachtrij.reeks([wachtDuel]);
    } catch(e){} finally { peilt = false; }
  }
  setInterval(() => peil(false), 30000);
  document.addEventListener("visibilitychange", () => peil(true));
  window.addEventListener("focus", () => peil(true));

  /* ---------- 23 november: ‘Nieuw: het spelersduel!’ bij het openen, voor wie al een dagcasus speelde vóór de startdag ----------
     In de combi-pop-up ‘Nieuw in Vestigia’, na de losse meldingen (een uitnodiging gaat dus voor). Hooguit 4 weken
     (Nieuw.vers). Wie de uitleg al via het duelscherm of een uitnodiging kreeg, krijgt hem niet nog eens. */
  Wachtrij.voeg({ id: "duelnieuw", prio: 2.55, combi: true, naam: "Spelersduel",
    kan(){
      if (demo || !online.enabled || !orgAan("duels") || vandaagLokaal() < START_DAG || uitlegGezien()) return false;
      return Nieuw.vers("spelersduel") && Nieuw.veteraan("spelersduel");
    },
    toon(){
      markeerUitleg();
      const o = Nieuw.ONDERDELEN.find(x => x.id === "spelersduel");
      return Nieuw.toon(Object.assign({}, o, { actie: { label: "Naar het duel", run: () => open() } }));
    } });

  /* ---------- opstarten ---------- */
  function start(){
    badge(); appIcoon();
    if (demo) NEP.begin();
    if (!p()) return;
    stuurAlles().then(() => haalStatus()).catch(() => {});
  }
  window.addEventListener("online", () => { if (p() && !demo) stuurAlles().catch(() => {}); });

  /* ---------- nepserver voor het voorbeeld (?duel=demo) ----------
     Doet wat supabase-018 en 036 doen, maar in deze browser (sessionStorage): casussen kiezen, rondes opslaan, beslissen.
     Bij het openen staat er een uitdaging van Joris klaar. Daag je iemand op naam uit, dan speelt die zijn casussen een
     paar seconden nadat jij klaar bent; een linkduel wordt na een paar seconden aangenomen door Bram. */
  const NEP = (() => {
    const KEY = "vestigia:demo:server", NAMEN = ["Sanne", "Joris", "Ilse", "Bram", "Femke", "Daan"];
    const PROF = { Sanne: ["ree", "mint", 7, 40], Joris: ["das", "oker", 12, 70], Ilse: ["kerkuil", "nacht", 4, 20], Bram: ["boomkikker", "groen", 9, 55], Femke: ["ijsvogel", "wad", 3, 80], Daan: ["vos", "heide", 15, 10] };
    const lees_ = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch(e){ return null; } };
    const zet_ = v => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch(e){} };
    const ik = () => (online.player() || { name: "Jij" }).name;
    const punten = (ex, r) => !r.won ? 0 : ex ? expertPunten(r.clues, r.tries) : Math.max(1, 6 - r.tries);
    const fout = (msg, status) => { throw Object.assign(new Error(msg), { status: status || 400 }); };
    const nu = () => Date.now();
    /* zoals _vestigia_duel_einde (SQL 099), hier in de tijd van het toestel: 48 uur zonder zaterdag en zondag */
    function einde(ms){
      const d = new Date(ms), dag = () => (d.getDay() + 6) % 7;              // maandag = 0
      if (dag() >= 5){ d.setDate(d.getDate() + 7 - dag()); d.setHours(0, 0, 0, 0); }
      const za = new Date(d); za.setDate(d.getDate() + 5 - dag()); za.setHours(0, 0, 0, 0);
      const e = new Date(d); e.setDate(e.getDate() + 2); if (e > za) e.setDate(e.getDate() + 2);
      return e.getTime();
    }
    function kies(skip){
      const groepen = [...new Set(TARGETS.map(t => t.g))].sort(() => Math.random() - .5), out = [];
      for (const g of groepen){ if (out.length === 3) break;
        const pool = TARGETS.filter(t => t.g === g && !skip.includes(t.id)); if (!pool.length) continue;
        const t = pool[Math.floor(Math.random() * pool.length)]; out.push({ s: t.id, k: Math.floor(Math.random() * t.cs.length) }); }
      return out;
    }
    /* een nepspeler speelt: meestal goed, soms niet */
    function nepSpel(d){
      return d.rondes.map((x, r) => { const won = Math.random() < .8, tries = won ? 1 + Math.floor(Math.random() * 4) : 5, clues = won ? 1 + Math.floor(Math.random() * 4) : 5;
        const o = { r, won, tries: d.expert ? 1 : tries, clues: d.expert ? clues : tries, ms: 20000 + Math.floor(Math.random() * 120000) }; o.punten = punten(d.expert, o); return o; });
    }
    function db(){
      let v = lees_();
      if (!v){
        v = { duels: [] };
        const d = { id: "nep-joris", code: "JORIS1", uitdager: "Joris", tegenstander: ik(), expert: false, rondes: kies([]), status: "bezig", link: false,
          gemaakt: nu() - 3 * 3600e3, start: nu() - 3 * 3600e3, spel: {}, revanche_van: null };
        d.spel.Joris = nepSpel(d).slice(0, 2);          // Joris speelde er al twee
        v.duels.push(d); zet_(v);
      }
      return v;
    }
    const mee = d => [d.uitdager, d.tegenstander].includes(ik());
    function json(d){
      const me = ik(), ikU = d.uitdager === me, ander = ikU ? d.tegenstander : d.uitdager, mijn = d.spel[me] || [], hun = ander ? (d.spel[ander] || []) : [];
      const tegen = db().duels.filter(x => x.status === "klaar" && [x.uitdager, x.tegenstander].includes(ander) && [x.uitdager, x.tegenstander].includes(me));
      const uitslag = d.status !== "klaar" ? null : !d.winnaar ? "gelijk" : d.winnaar === me ? "gewonnen" : "verloren";
      const pu = mijn.reduce((a, r) => a + r.punten, 0);
      return { id: d.id, code: d.code, ik: ikU ? "uitdager" : "tegenstander", tegen: ander, expert: d.expert, rondes: d.rondes, status: d.status, link: !!d.link,
        gemaakt: d.gemaakt, verloopt: ["wacht", "bezig"].includes(d.status) ? einde(d.aangenomen || d.gemaakt) : null, regels: 2, aangenomen: !!d.aangenomen, klaar: d.klaar || null,
        mijn, hun_aantal: hun.length, hun: d.status === "klaar" ? hun : [], hun_begonnen: hun.length > 0 || !!(d.begon || {})[ander], uitslag, gezien: ikU ? !!d.gezien_u : !!d.gezien_t, revanche_van: d.revanche_van,
        stand: { w: tegen.filter(x => x.winnaar === me).length, v: tegen.filter(x => x.winnaar === ander).length, g: tegen.filter(x => !x.winnaar).length },
        eikels: d.status === "klaar" ? 3 + pu + (uitslag === "gewonnen" ? 10 : uitslag === "gelijk" ? 5 : 0) : null };
    }
    function afronden(d){
      const som = n => (d.spel[n] || []).reduce((a, r) => a + r.punten, 0), pu = som(d.uitdager), pt = som(d.tegenstander);
      d.status = "klaar"; d.klaar = nu(); d.winnaar = pu > pt ? d.uitdager : pt > pu ? d.tegenstander : null;
    }
    const ververs = () => haalStatus().then(() => { if (VIEW === "duel") render(); }).catch(() => {});
    /* de tegenstander speelt zijn casussen een paar seconden nadat jij klaar bent */
    function laatSpelen(id){
      setTimeout(() => {
        const v = db(), d = v.duels.find(x => x.id === id); if (!d || d.status !== "bezig") return;
        const ander = d.uitdager === ik() ? d.tegenstander : d.uitdager;
        d.spel[ander] = nepSpel(d); afronden(d); zet_(v);
        ververs();
        toast(`Voorbeeld: ${ander} heeft de drie casussen gespeeld. De uitslag is binnen.`, { label: "Bekijk", duur: 8000, run: () => { $("toast").hidden = true; onthul(json(d)); } });
      }, 7000);
    }
    /* een linkduel wordt na een paar seconden aangenomen door Bram */
    function laatAannemen(id){
      setTimeout(() => {
        const v = db(), d = v.duels.find(x => x.id === id); if (!d || d.status !== "wacht") return;
        d.tegenstander = "Bram"; d.status = "bezig"; d.start = d.aangenomen = nu(); zet_(v);
        ververs();
        toast("Voorbeeld: Bram nam je duel aan. Nu kunnen jullie allebei spelen.", { label: "Speel", duur: 8000, run: () => { $("toast").hidden = true; speel(json(d)); } });
      }, 6000);
    }
    const r = {
      duel_status(){ const v = db(), me = ik();
        return [{ actief: true, vanaf: "2026-11-23",
          voor_jou: v.duels.filter(d => d.status === "bezig" && mee(d) && (d.spel[me] || []).length < 3).length,
          uitslagen: v.duels.filter(d => d.status === "klaar" && ((d.uitdager === me && !d.gezien_u) || (d.tegenstander === me && !d.gezien_t))).length,
          lopend: v.duels.filter(d => ["wacht", "bezig"].includes(d.status) && mee(d)).length }]; },
      duel_lijst(){ return db().duels.filter(mee).sort((a, b) => b.gemaakt - a.gemaakt).map(json); },
      /* update 112: zoals de server, alleen uitgespeelde duels */
      duel_cijfers(){ const me = ik(), ds = db().duels.filter(d => d.status === "klaar" && mee(d)).sort((a, b) => a.klaar - b.klaar);
        const u = d => !d.winnaar ? "g" : d.winnaar === me ? "w" : "v", tegen = new Map();
        let reeks = 0, max = 0;
        for (const d of ds){
          reeks = u(d) === "w" ? reeks + 1 : 0; max = Math.max(max, reeks);
          const naam = d.uitdager === me ? d.tegenstander : d.uitdager, t = tegen.get(naam) || { naam, n: 0, w: 0, g: 0, v: 0 };
          t.n++; t[u(d)]++; tegen.set(naam, t);
        }
        return { gewonnen: ds.filter(d => u(d) === "w").length, gelijk: ds.filter(d => u(d) === "g").length, verloren: ds.filter(d => u(d) === "v").length,
          reeks_max: max, reeks_nu: reeks, tegen: [...tegen.values()].sort((a, b) => b.n - a.n || b.w - a.w) }; },
      duel_haal(a){ const d = db().duels.find(x => x.code === a.p_code || x.id === a.p_code); if (!d) fout("Dit duel bestaat niet (meer)"); return json(d); },
      duel_zoek(a){ const q = String(a.p_q || "").toLowerCase();
        return NAMEN.filter(n => !q ? n === "Sanne" || n === "Joris" || n === "Ilse" : n.toLowerCase().startsWith(q) || (q.length >= 3 && n.toLowerCase().includes(q)))
          .map(n => ({ name: n, bron: n === "Joris" ? "recent" : n === "Sanne" || n === "Ilse" ? "league" : "" })); },
      duel_maak(a){
        const v = db(), me = ik(), tegen = a.p_tegen ? NAMEN.find(n => n.toLowerCase() === a.p_tegen.toLowerCase()) : null;
        if (a.p_tegen && !tegen) fout("Deze speler bestaat niet");
        if (tegen && v.duels.some(d => ["wacht", "bezig"].includes(d.status) && [d.uitdager, d.tegenstander].includes(tegen))) fout("Je hebt al een duel lopen met deze speler. Maak dat eerst af.");
        if (v.duels.some(d => d.status === "bezig" && mee(d) && [1, 2].includes((d.spel[me] || []).length))) fout("Speel eerst het duel af waar je al in begon.");
        const d = { id: "nep-" + nu(), code: Math.random().toString(36).slice(2, 8).toUpperCase(), uitdager: me, tegenstander: tegen, expert: !!a.p_expert,
          rondes: kies(a.p_skip || []), status: tegen ? "bezig" : "wacht", link: !tegen, gemaakt: nu(), start: tegen ? nu() : null, spel: {}, revanche_van: a.p_revanche || null };
        v.duels.push(d); zet_(v);
        if (!tegen) laatAannemen(d.id);
        else setTimeout(() => { const w = db(), x = w.duels.find(y => y.id === d.id); if (x && x.status === "bezig"){ x.begon = Object.assign({}, x.begon, { [tegen]: true }); x.aangenomen = x.aangenomen || nu(); zet_(w); ververs(); } }, 5000);
        return json(d);
      },
      duel_neem(a){ return r.duel_haal(a); },
      duel_ronde(a){
        const v = db(), d = v.duels.find(x => x.id === a.p_duel), me = ik(); if (!d) fout("Dit duel bestaat niet (meer)");
        if (d.status === "wacht") fout("Nog niemand nam je link aan. Zodra dat gebeurt, kunnen jullie allebei spelen.");
        if (d.status !== "bezig") return json(d);
        const mijn = d.spel[me] = d.spel[me] || [];
        if (a.p_ronde < mijn.length) return json(d);
        const o = { r: a.p_ronde, won: !!a.p_won, tries: a.p_tries, clues: a.p_clues, ms: a.p_ms }; o.punten = punten(d.expert, o); mijn.push(o);
        const ander = d.uitdager === me ? d.tegenstander : d.uitdager;
        if (mijn.length === 3){ if ((d.spel[ander] || []).length === 3) afronden(d); else laatSpelen(d.id); }
        zet_(v); return json(d);
      },
      duel_begin(a){ const v = db(), d = v.duels.find(x => x.id === a.p_duel); if (d){ d.begon = Object.assign({}, d.begon, { [ik()]: true }); if (d.tegenstander === ik()) d.aangenomen = d.aangenomen || nu(); zet_(v); } return true; },
      duel_weiger(a){ const v = db(), d = v.duels.find(x => x.id === a.p_duel); if (d){ d.status = "geweigerd"; d.klaar = nu(); zet_(v); } return null; },
      duel_gezien(a){ const v = db(), d = v.duels.find(x => x.id === a.p_duel); if (d){ if (d.uitdager === ik()) d.gezien_u = true; else d.gezien_t = true; zet_(v); } return null; },
      player_profiles(a){ return (a.p_names || []).filter(n => PROF[n]).map(n => ({ name: n, avatar: PROF[n][0], color: PROF[n][1], level: PROF[n][2], pct: PROF[n][3] })); }
    };
    return {
      rpc: async (fn, a) => { await wacht(150); if (!r[fn]) throw Object.assign(new Error("Niet in het voorbeeld"), { status: 404 }); return JSON.parse(JSON.stringify(r[fn](a || {}))); },
      /* wat bij het herladen nog liep, gaat alsnog verder */
      begin(){ for (const d of db().duels){
        if (d.status === "wacht" && d.uitdager === ik()) laatAannemen(d.id);
        const ander = d.uitdager === ik() ? d.tegenstander : d.uitdager;
        if (d.status === "bezig" && (d.spel[ik()] || []).length === 3 && (d.spel[ander] || []).length < 3) laatSpelen(d.id);
      } }
    };
  })();

  /* update 112: duelcijfers voor Statistieken (alle uitgespeelde duels, tegen iedereen). De laatste uitkomst blijft
     bewaard, zodat het blok zonder verbinding of tijdens het laden niet leeg is. */
  async function cijfers(){
    if (!p()) return null;
    try { const c = await rpc("duel_cijfers", args()); if (c) zet(D + "duelcijfers", c); return c; }
    catch(e){ return lees(D + "duelcijfers"); }
  }
  const cijfersBewaard = () => p() ? lees(D + "duelcijfers") : null;

  return { demo, verstuurAlles, standen, zetStanden, zichtbaar, actief, aantal, open, render, speel, bewaar, naCasus, lopendBewaard, openCasus, vervolg, bindVervolg, balk, onthul, verwerkLink, naNaam, welkomTekst, start, badge, cijfers, cijfersBewaard, _groepen: groepen, _zetHuidig: d => { huidig = d; } };      // met _: alleen voor de tests (update 117 a, rij 182)
})();
