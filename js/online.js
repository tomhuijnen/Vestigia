/* Vestigia – online: ranglijst, synchronisatie */
"use strict";
/* ---------- online: ranglijst, synchronisatie, meldingen ---------- */
const online = (() => {
  const CFG = window.VESTIGIA_CONFIG || {};
  const enabled = !!(CFG.supabaseUrl && CFG.supabaseKey);
  const PKEY = "vestigia:player";
  const player = () => { try { return JSON.parse(localStorage.getItem(PKEY)); } catch(e){ return null; } };
  let hierSpeelt = (player() || {}).id || null;                 // de speler in het geheugen van dit tabblad (andereSpelerHier)
  const setPlayer = p => { try { p ? localStorage.setItem(PKEY, JSON.stringify(p)) : localStorage.removeItem(PKEY); } catch(e){} hierSpeelt = (player() || {}).id || null; };
  /* Koppeling zonder naam: een verborgen account (niet in de ranglijst) waarmee je apparaten gelijk blijven.
     account() = het account waarmee gesynchroniseerd wordt: je spelersnaam, anders de koppeling. */
  const KKEY = "vestigia:sync";
  const koppeling = () => { try { return JSON.parse(localStorage.getItem(KKEY)); } catch(e){ return null; } };
  const setKoppeling = k => { try { k ? localStorage.setItem(KKEY, JSON.stringify(k)) : localStorage.removeItem(KKEY); } catch(e){} };
  const account = () => player() || koppeling();
  /* iPhone/iPad: de app op het beginscherm heeft een eigen geheugen, los van Safari. Wie eerst in Safari een naam koos,
     moet hier zijn spelerscode plakken in plaats van opnieuw een naam te kiezen (anders: 'naam bezet' of een tweede account). */
  const appApart = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && (navigator.standalone === true ||
    (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
  const MET_ANTWOORD = ["get_progress", "submit_games", "submit_result"];
  /* rij 334: een serverfout bij het opslaan melden we één keer per sessie, zonder de tekst van de server (daarin kan iets
     van de speler staan). Geen internet (status 0) is geen melding. */
  let storingGemeld = false;
  function meldStoring(fn, e){
    if (!e || !(e.status >= 500) || storingGemeld || typeof window.__bewaarFout !== "function") return;
    storingGemeld = true;
    window.__bewaarFout(fn + " " + (e.leeg ? "leeg antwoord" : e.status), "syncNu");
  }
  async function rpc(fn, args, pas){                 // pas: het inlogbewijs van js/inlog.js (rij 185)
    if (navigator.onLine === false){ Veld.zet(true); throw Object.assign(new Error("Geen internet"), { status: 0, offline: true }); }
    /* in het veld is het netwerk vaak traag of half: na 10 seconden geven we het op in plaats van te blijven hangen */
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const tijd = ctl ? setTimeout(() => ctl.abort(), 10000) : null;
    let r;
    try {
      r = await fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, {
        method: "POST", signal: ctl ? ctl.signal : undefined,
        headers: Object.assign({ apikey: CFG.supabaseKey, "Content-Type": "application/json" }, pas ? { Authorization: "Bearer " + pas } : /^eyJ/.test(CFG.supabaseKey) ? { Authorization: "Bearer " + CFG.supabaseKey } : {}),
        body: JSON.stringify(args || {})
      });
    } catch(e){ Veld.mislukt(); throw Object.assign(new Error("Geen verbinding"), { status: 0, offline: true }); }
    finally { if (tijd) clearTimeout(tijd); }
    Veld.zet(false);
    const txt = await r.text(); let data = null, onleesbaar = false;
    try { data = txt ? JSON.parse(txt) : null; } catch(e){ onleesbaar = true; }
    if (!r.ok) throw Object.assign(new Error((data && data.message) || r.statusText), { status: r.status });
    /* rij 334: ‘goed’ met iets anders dan gegevens is meestal de inlogpagina van openbare wifi: dat is geen internet.
       ‘Goed’ met niets, waar gegevens horen te komen, is een storing: dan is er niets opgehaald of bewaard. */
    if (onleesbaar) throw Object.assign(new Error("Geen verbinding"), { status: 0, offline: true });
    if (!txt && MET_ANTWOORD.includes(fn)) throw Object.assign(new Error("Leeg antwoord"), { status: 502, leeg: true });
    if (window.__stuurBewaard) window.__stuurBewaard();
    return data;
  }
  /* resultaten die offline zijn gespeeld, worden later alsnog verstuurd */
  const queue = () => { try { return JSON.parse(localStorage.getItem("vestigia:queue")) || []; } catch(e){ return []; } };
  const setQueue = q => { try { localStorage.setItem("vestigia:queue", JSON.stringify(q)); } catch(e){} };
  async function flush(){
    const p = account(); if (!enabled || !p) return;
    const q = queue();
    if (q.length){
      const rest = [];
      for (const item of q){
        try { await rpc("submit_result", Object.assign({ p_id: p.id, p_key: p.key }, item)); }
        catch(e){ meldStoring("submit_result", e); if (!e.status || e.status >= 500 || (typeof Account !== "undefined" && Account.onbekend(e))) rest.push(item); }      // onbekend: de sleutel is net vervangen (rij 185)
      }
      setQueue(rest);
    }
    await uploadLog(p);
  }
  /* Het logboek (elk gespeeld spel, sinds stap 1) gaat naar game_results in Supabase, voor prestaties en eikels.
     Verstuurde spellen krijgen up: 1. Lukt het niet (geen verbinding, of de functie staat nog niet in Supabase),
     dan gewoon de volgende keer opnieuw; de server negeert dubbele spellen. */
  const GAME = { daily: "dagcasus", free: "oefenen", raadsel: "raadsel", soortenduel: "soortenduel", spelersduel: "spelersduel" };
  /* rij 310: loopt er al een verzending, dan wachten we daarop en sturen daarna wat er intussen bij kwam. Zo weet wie
     hierop wacht zeker dat de spellen van nu aangekomen (of mislukt) zijn. */
  let logBezig = null;
  async function uploadLog(p){
    if (!p) return;
    while (logBezig) await logBezig;
    logBezig = stuurLog(p);
    try { await logBezig; } finally { logBezig = null; }
  }
  async function stuurLog(p){
    let verstuurd = false;
    try {
      for (let ronde = 0; ronde < 10; ronde++){
        const open = (store.get().log || []).filter(e => !e.up && GAME[e.m]).slice(0, 200);
        if (!open.length) break;
        const games = open.map(e => { const t = BY_ID.get(e.s);
          return { k: logKey(e), g: GAME[e.m], t: e.t, d: e.d, s: e.s, grp: t ? t.g : null, c: (e.k || 0) + 1,
                   x: !!e.x, w: !!e.w, p: e.p, n: e.c, sc: e.sc, tw: e.tw || 0,
                   /* update 187 en 176 (SQL 083): casusversie en begin van de casus; oude logregels hebben ze niet */
                   ...(e.v ? { v: e.v } : {}), ...(e.b ? { b: e.b } : {}),
                   /* update 227 (SQL 087): actieve speeltijd in ms; oude logregels hebben hem niet */
                   ...(Number.isInteger(e.a) && e.a >= 0 ? { a: e.a } : {}),
                   /* update 29a (SQL 024): de foute gokken, voor Vestigia Wrapped (‘je nemesis’, ‘meest verwarde soorten’) */
                   ...(Array.isArray(e.f) ? { f: e.f.slice(0, 10) } : {}) }; });
        await rpc("submit_games", { p_id: p.id, p_key: p.key, p_games: games });
        verstuurd = true; const sent = new Set(open.map(logKey)), st = store.get();
        st.log = (st.log || []).map(e => sent.has(logKey(e)) ? Object.assign({}, e, { up: 1 }) : e);
        store.set(st);
      }
    } catch(e){ meldStoring("submit_games", e); }
    if (verstuurd && typeof Org !== "undefined" && Org.data()) Org.haal();      // rij 190: je eigen casus telt meteen mee in het groepsdoel
  }
  let syncT, opslagGemeld = false;
  /* bugcheck 15 december (C3): online.js laadt vóór profiel.js; een snel RPC-antwoord bij de eerste keer laden van een
     nieuwe versie gaf ‘Can't find variable: Profiel’. Nu wordt Profiel alleen aangeroepen als het er al is. */
  const prof = (f, ...a) => (typeof Profiel !== "undefined" && typeof Profiel[f] === "function") ? Profiel[f](...a) : undefined;
  const VOORTGANG_MAX = 600000;
  function voortgangVoorServer(prog){
    const log = prog.log || [];
    let n = log.length;
    while (n > 0 && JSON.stringify(prog).length > VOORTGANG_MAX){ n = Math.floor(n * 0.8); prog.log = log.slice(log.length - n); }
    return prog;
  }
  /* rij 256: online.js laadt vóór account.js, en een snel antwoord van de server kan er eerder zijn dan dat script.
     Bij DOMContentLoaded zijn alle scripts geweest, ook als er een niet laadde, dus hier blijft niets op hangen.
     Geeft true als je je account zelf op een ander apparaat verwijderde; Account vraagt dat eerst na bij de server. */
  async function zelfVerwijderd(e, p){
    if (typeof Account === "undefined" && document.readyState === "loading")
      await new Promise(klaar => document.addEventListener("DOMContentLoaded", klaar, { once: true }));
    if (typeof Account === "undefined" || !Account.onbekend(e)) return false;
    return await Account.elders(p) || (typeof Inlog !== "undefined" && await Inlog.uitgelogd(p));      // rij 185: elders ‘log andere apparaten uit’
  }
  /* 27 december 2026: vóór elke keer opslaan eerst ophalen en samenvoegen. De app deed dat één keer per keer openen; stond hij op
     twee apparaten open, dan schreef het ene over de nieuwere voortgang van het andere heen. Hapert het ophalen, dan slaan we niet
     op: lokaal blijft alles staan, de volgende keer opnieuw. Geeft false als er intussen een ander account speelt. */
  async function haalOp(id, key){
    const prog = await rpc("get_progress", { p_id: id, p_key: key });
    return prog && (prog.dex || prog.dexId) ? prog : null;
  }
  async function haalErbij(p){
    const prog = await haalOp(p.id, p.key);
    if ((account() || {}).id !== p.id) return false;
    if (!prog) return true;
    const eerst = JSON.stringify(store.get());
    mergeProgressData(prog);
    if (JSON.stringify(store.get()) !== eerst) naSamenvoegen();
    return true;
  }
  async function syncNu(){
    const p = account(); if (!enabled || !p) return;
    clearTimeout(syncT);
    if (haalBezig) await haalBezig.catch(() => {});
    /* rij 310: eerst de spellen, dan de voortgang, anders telt de server een nieuwe plaat pas de volgende keer. Vóór het
       ophalen, zodat er tussen ophalen en opslaan niets wacht waarin een ander apparaat kan schrijven. Mislukt het, dan
       slaan we toch op. */
    await uploadLog(p);
    try { if (!(await haalErbij(p))) return; }
    catch(e){
      if (await zelfVerwijderd(e, p)) return;
      meldStoring("get_progress", e);
      if (e && e.status >= 400 && e.status < 500 && !opslagGemeld && typeof window.__meldFout === "function"){
        opslagGemeld = true; window.__meldFout("get_progress " + e.status + ": " + (e.message || ""), "syncNu");
      }
      return;
    }
    const st = store.get(), dex = st.dex || {};
    const found = TARGETS.filter(t => dex[t.id] && dex[t.id].w > 0).length;
    /* Supabase accepteert tot 1.000.000 tekens (SQL 082, gemeten als tekst, net als hier). Een heel lang logboek gaat
       ingekort mee tot onder VOORTGANG_MAX; lokaal blijft alles. Bugcheck 15 december (C1): de oude grens van de app
       (150.000 tekens) lag boven die van de server, waardoor de voortgang van de grootste spelers stil niet meer opsloeg. */
    const prog = voortgangVoorServer(progressData(st, true));
    try { await rpc("save_progress", { p_id: p.id, p_key: p.key, p_progress: prog, p_found: found, p_trophies: earned(st).length }); }
    catch(e){
      if (await zelfVerwijderd(e, p)) return;   // rij 195: zelf verwijderd, geen fout
      meldStoring("save_progress", e);
      /* geweigerd door de server (geen netwerkfout): één keer per sessie melden, zodat de beheercheck het ziet */
      if (e && e.status >= 400 && e.status < 500 && !opslagGemeld && typeof window.__meldFout === "function"){
        opslagGemeld = true; window.__meldFout("save_progress " + e.status + ": " + (e.message || ""), "syncNu");
      }
    }
  }
  const zetSleutel = key => { const p = player(); if (p && p.key !== key){ setPlayer(Object.assign({}, p, { key })); setTimeout(() => { flush().catch(() => {}); syncSoon(); }, 300); } };      // rij 185: na ‘log andere apparaten uit’
  /* Alles van dit account op de server zetten en een fout wél laten horen; pas daarna mag dit apparaat leeg. */
  async function allesOpgeslagen(){
    if (typeof Inlog !== "undefined") await Inlog.nieuweToe();
    const p = account(); await haalErbij(p);
    queueRecentDaily(); await flush();
    if (logBezig || queue().length || (store.get().log || []).some(e => !e.up && GAME[e.m])) throw new Error("bewaar");
    await haalErbij(p);
    const st = store.get(), dex = st.dex || {};
    clearTimeout(syncT);
    await rpc("save_progress", { p_id: p.id, p_key: p.key, p_progress: voortgangVoorServer(progressData(st, true)),
      p_found: TARGETS.filter(t => dex[t.id] && dex[t.id].w > 0).length, p_trophies: earned(st).length });
  }
  /* Van de speler die hier nu speelt naar speler b ({ id, key }). Twee spelers worden nooit gemengd: anders kreeg b de platen en de
     dagcasus van de ander, en zag de server platen zonder spellen. Volgorde: kijken of b bestaat, alles van nu op de server, dan
     pas wissen en opnieuw laden. Lukt er iets niet, dan verandert er niets. extra = wat er na het wissen nog bij moet staan. */
  const WISSELTOAST = "vestigia:wisselToast";
  /* Wie hier eerder speelde, de laatste vooraan: { id, key, name, half, duels }. Een sleutel hier kan de enige van die speler zijn, dus
     er valt nooit iemand vanzelf af. Alleen wie zelf elders is uitgelogd of zijn account verwijderde, gaat eruit (houdVorige, waaromWeg).
     vestigia:vorigeSpeler is de oude vorm, voor één speler; zonder ‘schoon’ (van vóór het schone wisselen) blijft hij staan en doet hij niet mee. */
  const VORIGE = "vestigia:vorigeSpeler", VORIGEN = "vestigia:vorigeSpelers";
  function vorigen(){
    const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
    const l = lees(VORIGEN), ls = (Array.isArray(l) ? l : []).filter(x => x && x.id && x.key), v = lees(VORIGE);
    const m = v && v.schoon && String(v.code).match(/^VSP-([0-9a-f-]{36})\.([0-9a-f]{64})$/i);
    return m && !ls.some(x => x.id === m[1]) ? ls.concat({ id: m[1], key: m[2], name: v.name, half: v.half, duels: v.duels }) : ls;
  }
  /* wat er na het wissen weer bij moet staan: de vorige spelers, zonder deze ene */
  function houdVorige(zonder, erbij){
    const ls = (erbij ? [erbij] : []).concat(vorigen().filter(x => x.id !== zonder && !(erbij && x.id === erbij.id)));
    let oud = null; try { oud = localStorage.getItem(VORIGE); } catch(e){}
    return [...(ls.length ? [[localStorage, VORIGEN, JSON.stringify(ls)]] : []),
      ...(oud && !/"schoon":true/.test(oud) && !(zonder && oud.includes(zonder)) ? [[localStorage, VORIGE, oud]] : [])];
  }
  function vergeetVorige(id){
    const op = houdVorige(id);
    try { localStorage.removeItem(VORIGE); localStorage.removeItem(VORIGEN); for (const [bak, k, v] of op) bak.setItem(k, v); } catch(e){}
  }
  /* wat er afgemaakt is. alAfgemaakt(): alles opslaan, en opnieuw zolang er onder het opslaan nog een casus bij komt; geeft de laatste stand */
  const merk = () => { const st = store.get(); return [(st.log || []).length, queue().length, Object.values(st.games || {}).filter(g => g && g.status !== "playing").length].join(); };
  async function alAfgemaakt(duel){
    for (let i = 0; i < 4; i++){
      const voor = merk(); await allesOpgeslagen(); if (duel) await duel.verstuurAlles();
      if (merk() === voor) return voor;
    }
    throw new Error("bewaar");
  }
  async function wissel(b, extra){
    const name = await rpc("player_name", { p_id: b.id, p_key: b.key });
    if (String(name).startsWith("~")) throw new Error("naam");
    const duel = typeof Duel !== "undefined" ? Duel : null;
    /* ook een gespeelde duelcasus moet bij de server zijn, anders kun je hem na het wisselen overdoen */
    let zegel; try { zegel = await alAfgemaakt(duel); } catch(e){ throw new Error("bewaar"); }
    const a = player();                                  // pas nu: het opslaan kan een nieuwe sleutel hebben gezet
    if (typeof Push !== "undefined") await rpc("push_uit", { p_id: a.id, p_key: a.key, p_apparaat: Apparaat.nummer() }).catch(() => {});
    /* intussen nog een casus afgemaakt: die moet ook eerst bij de server zijn. Hierna wacht er niets meer tot het wissen */
    if (merk() !== zegel) try { await alAfgemaakt(duel); } catch(e){ throw new Error("bewaar"); }
    /* een half gespeelde dagcasus staat alleen op dit apparaat: bewaren voor als je terugkomt */
    const half = Object.fromEntries(Object.entries(store.get().games || {}).filter(([, g]) => g && g.status === "playing" && ((g.guesses || []).length || (g.revealed || 1) > 1)));
    /* net op het laatste moment nog een duelcasus afgemaakt: niet wissen, de speler probeert het zo opnieuw */
    const duels = duel ? duel.standen() : {};
    if (Object.values(duels).some(l => l && (l.stuur || []).length)) throw new Error("bewaar");
    const terug = vorigen().find(x => x.id === b.id) || {}, mee = terug.half || null;
    wisLokaal(["vestigia:tutorial", "vestigia:nav-b", "vestigia:apparaat"], [
      [localStorage, PKEY, JSON.stringify({ id: b.id, key: b.key, name })],
      ...houdVorige(b.id, { id: a.id, key: a.key, name: a.name, half, duels }),
      ...(mee ? [[localStorage, STORE_KEY, JSON.stringify({ v: STORE_V, games: mee })]] : []),
      ...(terug.duels && Object.keys(terug.duels).length ? [[localStorage, "vestigia:duels", JSON.stringify(terug.duels)]] : []),
      [sessionStorage, WISSELTOAST, `Je speelt hier nu als ${name}.`], ...(extra || [])]);
    location.reload();
    return new Promise(() => {});                        // de pagina gaat weg
  }
  /* wie hier eerder speelden ({ name, id, key }), de laatste vooraan */
  const vorigeSpelers = () => { const p = player(); return enabled ? vorigen().filter(x => !p || x.id !== p.id).map(({ name, id, key }) => ({ name, id, key })) : []; };
  const vorigeSpeler = () => player() && vorigeSpelers()[0] || null;
  /* staat hier iets van iemand zonder naam? Dan kiest de speler eerst van wie dat is (Apparaat.vorige) */
  const losGespeeld = () => { const st = store.get(); return !player() && (!!koppeling() || (st.log || []).length > 0 || Object.keys(st.dex || {}).length > 0 || !!st.oefen || Object.values(st.games || {}).some(g => g && ((g.guesses || []).length || (g.revealed || 1) > 1 || g.status !== "playing"))); };
  /* weer verder als een vorige speler. Speelt hier al iemand met een naam, dan via wissel(); anders komt die speler gewoon terug.
     Kent de server zijn sleutel niet meer en bevestigt hij waarom, dan bewaren we die ook niet langer. */
  async function terugNaar(v){
    try { if (player()) await wissel(v); else { naKoppel(await koppel("VSP-" + v.id + "." + v.key)); if (VIEW === "profiel") prof("naNaam"); } }
    catch(e){
      if (Account.onbekend(e)) e.weg = await waaromWeg(v);
      throw e;
    }
  }
  async function waaromWeg(v){
    const vraag = (f, a) => rpc(f, a).then(r => r === true, () => false);
    const hoe = await vraag("account_is_verwijderd", { p_id: v.id }) ? "verwijderd" : await vraag("sleutel_ingetrokken", { p_id: v.id, p_key: v.key }) ? "uitgelogd" : null;
    if (hoe) vergeetVorige(v.id);
    return hoe;
  }
  /* Vestigia staat ook in een ander tabblad open en daar is van speler gewisseld: dit tabblad heeft de casus van de vorige speler nog in
     zijn geheugen en zou die bij de nieuwe bewaren. Dus niets meer opslaan en opnieuw laden. Ook als de speler daar gewist is
     (elders uitgelogd of verwijderd): anders komt die casus als ‘zonder naam’ terecht bij wie hier daarna speelt. */
  function andereSpelerHier(){
    const nu = (player() || {}).id || null;
    if (nu === hierSpeelt || (typeof Account !== "undefined" && Account.dicht())) return;
    if (!hierSpeelt){ hierSpeelt = nu; return; }            // hier speelde nog niemand met een naam
    schrijfstop(); location.reload();
  }
  window.addEventListener("storage", e => { if (e.key === PKEY || e.key === null) andereSpelerHier(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") andereSpelerHier(); });
  function wisselMelding(){ try { const t = sessionStorage.getItem(WISSELTOAST); if (t){ sessionStorage.removeItem(WISSELTOAST); toast(t, { duur: 5000 }); } } catch(e){} }
  function syncSoon(){
    if (!enabled || !account()) return;
    clearTimeout(syncT);
    syncT = setTimeout(syncNu, 800);
  }
  /* Na een spel: resultaat, logboek en voortgang versturen, en pas als dat allemaal binnen is de eikels
     opnieuw ophalen, zodat de winst in de uitslag klopt (ook de 5 eikels voor een nieuwe plaat). */
  function afterGame(){
    if (!enabled || !account()) return;
    const klaar = [];
    if (S.mode === "daily" && eersteModus(store.get(), S.caseNo - 1) === !!S.expert){   /* alleen je eerste modus van de dag */
      const q = queue(); q.push({ p_day: S.caseNo - 1, p_expert: S.expert, p_won: S.status === "won", p_tries: Math.min(usedTries(), MAX), p_clues: S.revealed });
      setQueue(q); klaar.push(flush().then(() => refreshWeek()).catch(() => {}));
    } else klaar.push(uploadLog(account()));
    klaar.push(syncNu());
    /* Profiel.naSpel regelt ook de XP (Levels.naSpel), zodat XP, eikels en grote momenten na elkaar komen (update 13) */
    Promise.all(klaar).then(() => { if (typeof Meester !== "undefined") Meester.haal(); if (typeof Herhaal !== "undefined") Herhaal.haal(); return prof("naSpel"); }).catch(() => {});
  }
  /* Wie de dagcasus speelde vóór het kiezen van een naam, krijgt die score alsnog in de ranglijst:
     de afgeronde dagcasussen van vandaag en gisteren (ouder neemt de server niet aan). */
  function queueRecentDaily(){
    const st = store.get(), today = todayIndex(), q = queue();
    for (const i of [today - 1, today]) for (const x of [false, true]){
      if (eersteModus(st, i) !== x) continue;          /* alleen de modus die je die dag als eerste speelde */
      const g = (st.games || {})[dailyKey(i, x)];
      if (!g || g.status === "playing" || i < 0) continue;
      const twin = (BY_ID.get(g.target) || {}).twin, tries = g.guesses.filter(n => n !== twin).length;
      if (!q.some(r => r.p_day === i && r.p_expert === x))
        q.push({ p_day: i, p_expert: x, p_won: g.status === "won", p_tries: Math.min(tries, MAX), p_clues: g.revealed });
    }
    setQueue(q);
  }
  /* ranglijst: Iedereen of een van je leagues (scope), en Vandaag / Deze week / Altijd. De Streeplijst is eruit (november 2026). */
  let rankMode = "week", scope = null, iedereen = false;      /* iedereen: zelf op ‘Iedereen’ getikt (rij 190) */
        /* week: vroeg op de dag staat er bij Vandaag nog weinig */
  function renderScope(){
    const box = $("rankScope"), ls = player() ? League.cached() : [], org = Org.data();
    /* rij 190: in een organisatie begin je bij je eigen ranglijst; ‘Iedereen’ alleen als je daar zelf op staat */
    if (scope === "org" ? !org : scope && !ls.some(l => l.id === scope)) scope = null;
    if (org && !scope && (!Org.openbaar() || !iedereen)) scope = "org";
    if (!ls.length && !(org && Org.openbaar())){ box.hidden = true; box.innerHTML = ""; return; }
    box.hidden = false;
    box.innerHTML = (org ? `<button class="chipbtn" data-s="org" aria-pressed="${scope === "org"}">${esc(org.naam)}</button>` : "") + (Org.openbaar() ? `<button class="chipbtn" data-s="" aria-pressed="${!scope}">Iedereen</button>` : "") +
      ls.map(l => `<button class="chipbtn" data-s="${esc(l.id)}" aria-pressed="${scope === l.id}">${esc(l.name)}</button>`).join("");
    box.querySelectorAll(".chipbtn").forEach(b => b.onclick = () => setScope(b.dataset.s || null));
  }
  function setScope(id){
    scope = id || null; iedereen = !scope;
    if (scope && scope !== "org"){ League.setLast(scope); League.vernieuwTegel().catch(() => {}); }
    renderRank();
  }
  function weekStart(i){ const dow = (new Date(START + i * 864e5).getUTCDay() + 6) % 7; return i - dow; }
  /* Je plaats deze week, voor de tegel in de kop. Bewaard met het weeknummer, zodat hij offline nog te zien is
     (alleen in dezelfde week). */
  async function refreshWeek(){
    const p = player(); if (!enabled || !p) return null;
    const today = todayIndex(), w = weekStart(today);
    const rows = Org.data() ? await Org.ranglijst("week") : await rpc("leaderboard_range", { p_from: w, p_to: today });
    const pos = rows.findIndex(r => r.name === p.name), pl = plaatsen(rows, STAND_SLEUTEL);
    const info = { w, pos: pos >= 0 ? pl[pos].pos : 0, gedeeld: pos >= 0 && pl[pos].gedeeld, n: rows.length, pts: pos >= 0 ? +rows[pos].points : 0 };
    try { localStorage.setItem("vestigia:week", JSON.stringify(info)); } catch(e){}
    renderTiles();
    if (typeof League !== "undefined") League.bijwerken();
    return info;
  }
  const RANK_RULE = {
    day: "Punten uit de dagcasus van vandaag. Oefenen telt niet mee.",
    week: "Punten uit de dagcasussen van deze week (vanaf maandag). Oefenen telt niet mee.",
    all: "Alle punten uit de dagcasussen sinds de start. Oefenen telt niet mee.",
    month: "Punten uit de dagcasussen van deze maand (vanaf de 1e). Oefenen telt niet mee."
  };
  /* update 87 + 119: tot vr 1 januari 2027 Vandaag · Deze week · Altijd. Daarna komt 'Deze maand' erbij en blijft
     'Altijd' staan (Tom, 28 november), maar alleen in de ranglijst van iedereen; in een league Vandaag · Deze week ·
     Deze maand. Kom je vanaf 'Altijd' in een league, dan zie je 'Deze maand'. */
  const RANK_LABEL = { day: "Vandaag", week: `<span class="rt-deze">Deze </span>week`, month: `<span class="rt-deze">Deze </span>maand`, all: "Altijd" };
  function rankTabsVoor(lg){ if (scope === "org") return ["week", "month"]; return !maandAan() ? ["day", "week", "all"] : lg ? ["day", "week", "month"] : ["day", "week", "month", "all"]; }
  function tabDrie(lg){
    const tabs = rankTabsVoor(lg), box = $("rankTabs");
    if (!tabs.includes(rankMode)) rankMode = rankMode === "all" || rankMode === "month" ? (tabs.includes("month") ? "month" : "all") : "week";
    if (box.dataset.tabs !== tabs.join()){
      box.dataset.tabs = tabs.join(); box.dataset.n = tabs.length;
      box.innerHTML = tabs.map(r => `<button class="chipbtn" data-r="${r}" aria-pressed="false">${RANK_LABEL[r]}</button>`).join("");
      box.querySelectorAll(".chipbtn").forEach(b => b.addEventListener("click", () => online.setMode(b.dataset.r)));
    }
  }
  async function renderRank(){
    if (!RANK_RULE[rankMode]) rankMode = "week";     // oude links naar de Streeplijst komen bij Deze week uit
    renderPlayerBox(); renderScope();
    const list = $("rankList"), lg = scope && League.cached().find(l => l.id === scope);
    tabDrie(lg);
    $("rankTabs").querySelectorAll(".chipbtn").forEach(b => b.setAttribute("aria-pressed", b.dataset.r === rankMode));
    $("rankRule").textContent = lg
      ? `Alleen de ${lg.members} ${+lg.members === 1 ? "lid" : "leden"} van ${lg.name}. Iedereen telt mee vanaf de dag dat hij of zij lid werd. ` + RANK_RULE[rankMode]
      : RANK_RULE[rankMode];
    list.classList.remove("nw-podium", "met-av", "met-vl");     // anders staat een melding achter de heuvel van de vorige lijst; podium() zet hem terug
    const eigen = scope === "org";
    if (eigen) $("rankRule").textContent = `Alleen ${Org.data().naam}. Punten uit de dagcasussen van deze ${rankMode === "week" ? "week (vanaf maandag)" : "maand (vanaf de 1e)"}. Oefenen telt niet mee.`;
    if (!enabled && !eigen){ list.innerHTML = `<li class="rankempty" style="display:block">De ranglijst is nog niet ingesteld voor deze versie van Vestigia.</li>`; return; }
    list.innerHTML = `<p class="rankempty">Ranglijst laden…</p>`;
    const me = (player() || {}).name, today = todayIndex();
    try {
      let rows, html;
      if (eigen){
        rows = await Org.ranglijst(rankMode === "month" ? "maand" : "week");
        const pl = plaatsen(rows, STAND_SLEUTEL);
        html = rows.map((r, i) => `<li class="${r.name === me ? "me" : ""}" data-n="${esc(r.name)}" data-pos="${pl[i].pos}">${posHtml(pl[i])}
          <span class="who"><b>${esc(r.name)}</b></span>
          <span class="pts">${r.points}<small>punten</small></span></li>`).join("");
        if (!rows.length) html = `<p class="rankempty">Bij ${esc(Org.data().naam)} heeft deze ${rankMode === "week" ? "week" : "maand"} nog niemand punten. Ben jij de eerste?</p>`;
      } else if (lg){
        const from = rankMode === "day" ? today : rankMode === "week" ? weekStart(today) : rankMode === "month" ? monthStartDay(today) : 0;
        rows = await rpc("league_board", { p_id: player().id, p_key: player().key, p_league: lg.id, p_from: from, p_to: today });
        const pl = plaatsen(rows, STAND_SLEUTEL);
        html = rows.map((r, i) => `<li class="${r.name === me ? "me" : ""}" data-n="${esc(r.name)}" data-pos="${pl[i].pos}">${posHtml(pl[i])}
          <span class="who"><b>${esc(r.name)}</b><span>${rankMode === "day"
            ? (+r.played ? (+r.won ? "gedetermineerd" : "niet gevonden") : "nog niet gespeeld")
            : `${r.won} van ${r.played} ${+r.played === 1 ? "dagcasus" : "dagcasussen"} gedetermineerd`}</span></span>
          <span class="pts">${r.points}<small>punten</small></span></li>`).join("");
      } else if (rankMode === "day"){
        rows = await rpc("leaderboard_day", { p_day: today });
        const pl = plaatsen(rows, DAG_SLEUTEL);
        html = rows.map((r, i) => `<li class="${r.name === me ? "me" : ""}" data-n="${esc(r.name)}" data-pos="${pl[i].pos}">${posHtml(pl[i])}
          <span class="who"><b>${esc(r.name)}</b>${r.expert ? `<span class="xbadge">expert</span>` : ""}<span>${r.won ? (r.expert ? (r.tries >= 2 ? "gedetermineerd via het vangnet" : `gedetermineerd na ${r.clues} waarneming${r.clues > 1 ? "en" : ""}`) : `gedetermineerd in ${r.tries} ${r.tries === 1 ? "poging" : "pogingen"}`) : "niet gevonden"}</span></span>
          <span class="pts">${r.points}<small>punten</small></span></li>`).join("");
        if (!rows.length) html = `<p class="rankempty">Nog niemand heeft dagcasus #${today + 1} gespeeld. Ben jij de eerste?</p>`;
      } else {
        const from = rankMode === "week" ? weekStart(today) : rankMode === "month" ? monthStartDay(today) : 0;
        rows = await rpc("leaderboard_range", { p_from: from, p_to: today });
        const pl = plaatsen(rows, STAND_SLEUTEL);
        html = rows.map((r, i) => `<li class="${r.name === me ? "me" : ""}" data-n="${esc(r.name)}" data-pos="${pl[i].pos}">${posHtml(pl[i])}
          <span class="who"><b>${esc(r.name)}</b><span>${r.won} van ${r.played} ${+r.played === 1 ? "dagcasus" : "dagcasussen"} gedetermineerd</span></span>
          <span class="pts">${r.points}<small>punten</small></span></li>`).join("");
        if (!rows.length) html = `<p class="rankempty">${rankMode === "week" ? "Deze week" : rankMode === "month" ? "Deze maand" : "Tot nu toe"} zijn er nog geen dagcasussen gespeeld.</p>`;
      }
      list.innerHTML = html; list.classList.remove("met-av", "met-vl");
      podium(list);
      if (list.querySelector(".pos.gedeeld")) $("rankRule").textContent += " " + GELIJK_REGEL;
      prof("versier", list);
      if (lg && typeof Week !== "undefined") Week.kroontjes(list, lg);     // update 25: top 3 van vorige week
      if (!lg && !eigen && (rankMode === "week" || rankMode === "month") && typeof Week !== "undefined") Week.beker(list, rankMode);   // update 58: weekprijs, update 87: maandprijs
      if (me){
        const wk = await refreshWeek();
        $("rankMe").innerHTML = `${wk ? wk.pts : 0}<small>jouw punten deze week</small>`;
      }
    } catch(e){
      list.innerHTML = Veld.aan() ? `<p class="rankempty"><b>Veldmodus.</b> Zonder internet kan de ranglijst niet laden. Je speelt gewoon verder; je dagscore wordt verstuurd zodra je weer verbinding hebt.</p>` : `${typeof Vesti !== "undefined" ? Vesti.slaapt() : ""}<p class="rankempty">${esc(e && e.status >= 500 ? "De ranglijst is nu niet bereikbaar. Er ging iets mis bij Vestigia; probeer het later opnieuw." : "De ranglijst is nu niet bereikbaar. Controleer je internetverbinding en probeer het later opnieuw.")}</p>`;
    }
  }
  function renderPlayerBox(){
    const box = $("playerBox"), p = player();
    if (!enabled){ box.hidden = true; return; }
    box.hidden = false;
    if (p){
      /* weg te klikken; daarna komt hij niet terug (Mijn profiel staat ook in het menu) */
      let weg = false; try { weg = localStorage.getItem("vestigia:speeltAlsWeg") === "1"; } catch(e){}
      if (weg){ box.hidden = true; return; }
      box.innerHTML = `<button class="pbsluit" id="pbSluit" aria-label="Sluiten">×</button><p>Je speelt als <b>${esc(p.name)}</b>. Je dagscores en je ${NAAM.vestiarium} worden automatisch bewaard.
        Je avatar, eikels, prestaties en je spelerscode (om op een ander apparaat verder te spelen) staan in <span style="white-space:nowrap"><button class="linklike" id="pcProf">Mijn profiel</button>.</span></p>`;
      $("pcProf").onclick = () => showProfiel();
      $("pbSluit").onclick = () => { try { localStorage.setItem("vestigia:speeltAlsWeg", "1"); } catch(e){} box.hidden = true; };
    } else {
      box.innerHTML = `<p><b>Doe mee aan de ranglijst.</b> Kies een spelersnaam. Je hebt geen account of e-mailadres nodig.</p>
        <div class="row2"><input id="pName" maxlength="20" placeholder="Bijvoorbeeld Tom of Dassenjager" autocomplete="nickname"><button class="btn" id="pJoin">Meedoen</button></div>
        <span class="msg" id="pMsg"></span>
        <div class="pal" id="pAl" hidden aria-live="polite"></div>
        <details id="pCodeBox"${appApart() ? " open" : ""}><summary>Ik speel al op een ander apparaat of in een andere browser</summary>
          <p id="pCodeUitleg" style="margin:8px 0 0;font-size:.9em;opacity:.85">${appApart() ? "Speelde je eerder op de webpagina? De app op je beginscherm heeft een eigen geheugen. Open Vestigia op de webpagina, ga naar Mijn profiel → Koppel je apparaten → Koppel een nieuw apparaat, en typ de code van 6 tekens hier in. Kies dus geen nieuwe naam." : "Maak op je andere apparaat een koppelcode: Mijn profiel → Koppel je apparaten. Typ de 6 tekens hier in, of plak je lange spelerscode."}</p>
          ${typeof Inlog !== "undefined" ? Inlog.link("pMail") : ""}
          <div class="row2" style="margin-top:8px"><input id="pCode" placeholder="ABC 234 of VSP-…" autocapitalize="characters" spellcheck="false"><button class="btn line" id="pLogin">Verder spelen</button></div>
        </details>`;
      $("pJoin").onclick = join;
      $("pName").addEventListener("keydown", e => { if (e.key === "Enter") join(); });
      $("pLogin").onclick = login;
      if ($("pMail")) $("pMail").onclick = () => Inlog.login();
    }
  }
  /* update 62: een aanmelding die onderweg is. De app maakt zelf de sleutel en bewaart hem vóór het versturen,
     zodat opnieuw proberen met dezelfde naam je eigen account teruggeeft (ook als het antwoord de eerste keer
     niet aankwam) in plaats van 'bezet' en een tweede account. Een dag geldig. */
  const AKEY = "vestigia:aanmelding";
  const aanmelding = () => { try { const a = JSON.parse(localStorage.getItem(AKEY)); return a && Date.now() - a.t < 864e5 ? a : null; } catch(e){ return null; } };
  const setAanmelding = a => { try { a ? localStorage.setItem(AKEY, JSON.stringify(a)) : localStorage.removeItem(AKEY); } catch(e){} };
  const nieuweSleutel = () => { const b = new Uint8Array(32); crypto.getRandomValues(b); return Array.from(b, x => x.toString(16).padStart(2, "0")).join(""); };
  const zelfdeNaam = (a, b) => String(a || "").trim().replace(/\s+/g, " ").toLowerCase() === String(b || "").trim().replace(/\s+/g, " ").toLowerCase();
  let toch = "";                                     /* naam waarvoor de speler zei: 'nee, ik ben iemand anders' */
  async function aanmelden(name){
    let a = aanmelding();
    if (!a || !zelfdeNaam(a.name, name)){ a = { name, key: nieuweSleutel(), t: Date.now() }; setAanmelding(a); }
    try {
      const r = await rpc("register_player2", { p_name: name, p_key: a.key, p_toch: zelfdeNaam(toch, name) });
      if (r && r.ok) return { id: r.id, key: a.key, name: r.name || name };
      return r || { ok: false };
    } catch(e){
      if (e.status !== 404) throw e;
      /* SQL 038 nog niet in Supabase: de oude manier */
      const rows = await rpc("register_player", { p_name: name }), r = Array.isArray(rows) ? rows[0] : rows;
      return { id: r.id, key: r.key, name };
    }
  }
  /* bij het openen: kwam een aanmelding van gisteren of vandaag nooit aan in de app, dan haalt de app hem stil op */
  async function herstelAanmelding(){
    const a = aanmelding();
    if (!enabled || player() || !a || koppeling()) return;
    try {
      const r = await rpc("register_player2", { p_name: a.name, p_key: a.key, p_herstel: true });
      if (r && r.ok){ welkom({ id: r.id, key: a.key, name: r.name }); }
      else if (r && r.reden === "bezet") setAanmelding(null);        /* iemand anders heeft die naam: niets te herstellen */
    } catch(e){}
  }
  /* naam gekozen en account binnen: vanaf hier kan de aanmelding niet meer mislukken */
  async function welkom(r){
    setPlayer({ id: r.id, key: r.key, name: r.name }); setAanmelding(null); toch = "";
    const nap = (f) => { try { const x = f(); return x && x.catch ? x.catch(() => {}) : x; } catch(e){} };
    try { $("welcome").hidden = true; $("koppelregel").hidden = true; } catch(e){}
    /* eerst een uitnodiging en league uit een link: de server neemt een uitnodiging alleen aan vóór je eerste resultaat */
    let extra = "";
    try { extra = (await League.naNaam(true)) || ""; } catch(e){}
    let org = ""; try { org = await Nodig.naNaam(); } catch(e){}      // rij 190: ook vóór je eerste resultaat, anders sta je meteen op de openbare ranglijst
    nap(() => prof("naNaam"));
    if (typeof Duel !== "undefined") nap(() => Duel.naNaam());
    nap(queueRecentDaily); nap(syncSoon); nap(() => flush().then(() => refreshWeek()));
    nap(renderRank); nap(renderMenu); nap(() => typeof Inlog !== "undefined" && Inlog.naNaam()); nap(() => Org.haal(true));
    toast(org ? `Welkom, ${r.name}!${org}` : `Welkom, ${r.name}! Je doet nu mee aan de ranglijst.${extra}`);
  }
  /* 'Speel je al als …?': koppelen met de code van 6 tekens, of (alleen bij 'lijkt') toch deze naam */
  function alSpeler(naam, mijnNaam, bezet){
    const box = $("pAl"); if (!box) return;
    box.hidden = false;
    box.innerHTML = `<p><b>Speel je al als ${esc(naam)}?</b> ${bezet ? "Die naam is al bezet." : "Er speelt al iemand met een naam die hier sterk op lijkt."}
      Ben jij dat, in een andere browser of op een ander apparaat? Kies dan geen nieuwe naam, maar koppel dit apparaat:</p>
      <ol><li>Open Vestigia waar je al speelt.</li><li>Ga naar <b>Mijn profiel → Koppel je apparaten → Koppel een nieuw apparaat</b>.</li><li>Typ de code van 6 tekens hieronder in.</li></ol>
      ${bezet ? `<p class="fine">Ben je iemand anders? Kies dan een andere naam.</p>` : `<button class="linklike" id="pToch">Nee, ik ben iemand anders: gebruik toch ‘${esc(mijnNaam)}’</button>`}`;
    if ($("pCodeBox")){ $("pCodeBox").open = true; if ($("pCodeUitleg")) $("pCodeUitleg").hidden = true; }
    if (!bezet) $("pToch").onclick = () => { toch = mijnNaam; box.hidden = true; join(); };
    $("pMsg").textContent = "";
  }
  /* de voortgang van dit apparaat hoort al bij een speler: geen tweede naam, wel de weg naar koppelen */
  function alOpgegaan(naam){
    const box = $("pAl"); if (!box) return;
    box.hidden = false; $("pMsg").textContent = "";
    box.innerHTML = `<p><b>Je voortgang hoort al bij ${esc(naam)}.</b> Met een tweede naam raakt hij verdeeld. Koppel dit apparaat, dan speel je hier ook als ${esc(naam)}.</p>
      <div class="actions"><button class="btn" id="pOpKoppel" type="button">Koppel dit apparaat</button></div>`;
    $("pOpKoppel").onclick = () => Apparaat.invoer();
  }
  /* een naam vastleggen: het account ({ id, key, name }), of { reden, naam } als dat niet kan. Fouten van de server gaan door */
  async function kiesNaam(name){
    const k = koppeling();
    if (!k){ const r = await aanmelden(name); return r.id ? r : { reden: r.reden || "fout", naam: r.naam || name }; }
    if (!zelfdeNaam(toch, name)){
      let lijkt = null; try { lijkt = await rpc("naam_lijkt", { p_name: name }); } catch(e){}
      if (lijkt) return { reden: "lijkt", naam: lijkt };
    }
    try { await rpc("claim_name", { p_id: k.id, p_key: k.key, p_name: name }); }
    catch(e){
      /* kwam het antwoord de vorige keer niet aan, dan heeft dit account de naam al */
      const nu = /al een spelersnaam/i.test(e.message || "") ? await rpc("player_name", { p_id: k.id, p_key: k.key }).catch(() => null) : null;
      const al = (e.message || "").match(/^Deze voortgang hoort al bij ‘(.+)’/);      // SQL 127: ging al op in een speler
      if (al) return { reden: "opgegaan", naam: al[1] };
      if (!nu || !zelfdeNaam(nu, name)) throw e;
    }
    setKoppeling(null); return { id: k.id, key: k.key, name };
  }
  const naamBezet = e => !!e.status && e.status < 500 && /bezet/i.test(e.message || "");
  const naamFout = e => e.status && e.status < 500 ? e.message : e.status >= 500 ? "Aanmelden lukte niet. " + STORING
    : "Aanmelden lukte niet. Controleer je internetverbinding en probeer het met dezelfde naam opnieuw.";
  async function join(){
    if (player()){ renderPlayerBox(); return; }        /* al aangemeld: nooit een tweede account */
    const name = $("pName").value.trim().replace(/\s+/g, " ");
    if (name.length < 2){ $("pMsg").textContent = "Kies een naam van minstens 2 tekens."; return; }
    $("pJoin").disabled = true; $("pMsg").textContent = "Even geduld…"; if ($("pAl")) $("pAl").hidden = true; if ($("pCodeUitleg")) $("pCodeUitleg").hidden = false;
    let r;
    try { r = await kiesNaam(name); }
    catch(e){
      $("pJoin").disabled = false;
      if (naamBezet(e)) alSpeler(name, name, true); else $("pMsg").textContent = naamFout(e);
      return;
    }
    if (!r.id){
      $("pJoin").disabled = false;
      if (r.reden === "bezet" || r.reden === "lijkt") alSpeler(r.naam, name, r.reden === "bezet");
      else if (r.reden === "opgegaan") alOpgegaan(r.naam);
      else $("pMsg").textContent = "Aanmelden lukte niet. Probeer het nog eens.";
      return;
    }
    await welkom(r);
  }
  /* rij 190: een naam kiezen op de uitnodigingskaart (js/uitnodigen.js). tochNaam = ‘ik ben iemand anders’ bij een naam die erop lijkt */
  async function meldAan(name, tochNaam){
    if (player()) return { ok: true };
    if (tochNaam) toch = name;
    let r; try { r = await kiesNaam(name); } catch(e){ return naamBezet(e) ? { reden: "bezet", naam: name } : { reden: "fout", tekst: naamFout(e) }; }
    if (!r.id) return { reden: r.reden, naam: r.naam, tekst: r.reden === "opgegaan" ? `Wat hier gespeeld is, hoort al bij ${r.naam}. Kies ‘Ik speel al’ en koppel dit apparaat.` : "Aanmelden lukte niet. Probeer het nog eens." };
    await welkom(r); return { ok: true };
  }
  /* een koppelcode werkt op de server maar één keer. Lukte het koppelen daarna niet, dan mag je dezelfde code nog eens gebruiken */
  let vorigeCode = null;
  async function codeNaarSleutel(code){
    const c = String(code).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (vorigeCode && vorigeCode.c === c) return vorigeCode.r;
    const r = await rpc("koppel_gebruik", { p_code: c });
    vorigeCode = r && r.ok ? { c, r } : null;
    return r;
  }
  async function login(){
    const waarde = $("pCode").value.trim();
    /* update 21: ook de korte koppelcode van 6 tekens (Mijn profiel → Koppel je apparaten) */
    if (/^[A-Za-z0-9]{3}[\s-]?[A-Za-z0-9]{3}$/.test(waarde)){
      try {
        const r = await codeNaarSleutel(waarde);
        if (!r || !r.ok){ $("pMsg").textContent = r && r.reden === "druk" ? "Er werd net te vaak een foute code geprobeerd. Wacht een paar minuten." : "Deze koppelcode klopt niet of is verlopen. Maak op je andere apparaat een nieuwe."; return; }
        naKoppel(await koppel("VSP-" + r.id + "." + r.key));
      } catch(e){ $("pMsg").textContent = e.status === 404 ? "Koppelen met een korte code werkt binnenkort. Gebruik tot dan je spelerscode." : e.uitleg ? e.uitleg : foutTekst(e, "Koppelen lukte niet.", false); }
      return;
    }
    try { naKoppel(await koppel(waarde)); }
    catch(e){ $("pMsg").textContent = e.message === "code" ? "Deze code klopt niet. Kopieer hem opnieuw op je andere apparaat." : e.uitleg || "Deze code wordt niet herkend."; }
  }
  /* na het koppelen met een code: welkom, en alles wat op een naam wacht */
  async function naKoppel(name){
    if (name){ $("welcome").hidden = true; $("koppelregel").hidden = true; renderRank(); renderMenu(); const extra = await League.naNaam(false); prof("naNaam"); if (typeof Duel !== "undefined") Duel.naNaam(); Org.haal(true); toast(`Welkom terug, ${name}! Je ${NAAM.vestiarium} is bijgewerkt.${extra}`); }
    else { renderRank(); toast(Verhuis.aankomst() ? "Welkom terug! Je voortgang staat er weer in." : "Gekoppeld. Dit apparaat blijft nu gelijk met je andere apparaat."); }
    Verhuis.gelukt();                                  // rij 188: op het nieuwe adres het oude apparaat afmelden
  }

  /* Voortgang van je andere apparaten ophalen en samenvoegen (platen, trofeeën, statistieken, logboek).
     Bij het openen en als de app weer op de voorgrond komt (hooguit eens per minuut); daarna gaat de
     samengevoegde voortgang weer naar Supabase, zodat geen apparaat de platen van een ander overschrijft. */
  let laatsteHaal = 0, haalBezig = null;
  /* de pop-ups (wachtrij) en de uitleg wachten hierop, zodat ‘al gezien’ van je andere apparaten er eerst is */
  function voortgangKlaar(max){ return Promise.race([haalBezig || Promise.resolve(), new Promise(r => setTimeout(r, max || 4000))]).catch(() => {}); }
  function haalVoortgang(){
    if (haalBezig) return haalBezig;
    const p = account(); if (!enabled || !p || Date.now() - laatsteHaal < 60000) return Promise.resolve();
    haalBezig = haalVoortgangNu(p).finally(() => { haalBezig = null; });
    return haalBezig;
  }
  async function haalVoortgangNu(p){
    laatsteHaal = Date.now();
    let stap = "player_name";
    try {
      /* koos je op een ander apparaat een naam voor dit gekoppelde account, dan speel je hier nu ook onder die naam */
      const naam = await rpc("player_name", { p_id: p.id, p_key: p.key });
      if (!player()){
        if (naam && !String(naam).startsWith("~")){ setPlayer({ id: p.id, key: p.key, name: naam }); setKoppeling(null); $("welcome").hidden = true; $("koppelregel").hidden = true; prof("naNaam"); toast(`Je speelt nu als ${naam}, net als op je andere apparaat.`); }
      } else if (naam && !String(naam).startsWith("~") && naam !== player().name){
        /* naam gewijzigd op een ander apparaat */
        setPlayer(Object.assign({}, player(), { name: naam })); renderRank(); renderMenu(); if (VIEW === "profiel") prof("naNaam");
      }
      stap = "get_progress";
      const prog = await haalOp(p.id, p.key);
      if ((account() || {}).id !== p.id) return;
      if (prog) mergeProgressData(prog);
      if (prog){ naSamenvoegen(); syncSoon(); }
    } catch(e){
      /* rij 195: op een ander apparaat je account verwijderd? */
      if (await zelfVerwijderd(e, p)) return;
      meldStoring(stap, e);      // rij 334: ook wie alleen opent
    }
  }
  /* na samenvoegen: kop, menu en Vestiarium bijwerken; speelde je de dagcasus al op een ander apparaat,
     dan staat hij hier ook als gespeeld (zolang je hier nog niets geprobeerd hebt) */
  function naSamenvoegen(){
    if (S && S.mode === "daily" && S.status === "playing" && !S.guesses.length){
      const st = store.get(), m = begonnenModus(st, S.caseNo - 1);   // update 82 (a): ook als je hem elders in de andere modus begon
      if (finished(st, S.caseNo - 1, S.expert) || (m !== null && m !== !!S.expert && S.revealed <= 1)) startDaily();
    }
    /* update 82 (b): op een ander apparaat een nieuwere oefencasus getrokken, of verder gespeeld? Dan die hier ook */
    if (S && S.mode === "free" && S.status === "playing"){
      const o = store.get().oefen;
      if (!o || o.t !== S.t || (o.guesses || []).length > S.guesses.length || (o.revealed || 1) > S.revealed){
        if (o) startFree(); else if (S.t <= (store.get().oefenKlaar || 0)) { S.status = "lost"; S.opgegeven = true; render(); }
      }
    }
    renderTiles(); renderMenu(); if (VIEW === "dex") renderDex();
    /* rij 169: met de opgehaalde voortgang ben je geen nieuwe speler meer (Expert-knop terug, invoerbalk in beeld) */
    if (typeof Eerste !== "undefined") Eerste.werkBij();
  }
  /* code om een ander apparaat te koppelen: je spelerscode, of (zonder naam) de code van een verborgen account */
  async function koppelcode(){
    let a = account();
    if (!a){
      const rows = await rpc("register_hidden", {}), r = Array.isArray(rows) ? rows[0] : rows;
      a = { id: r.id, key: r.key }; setKoppeling(a);
      queueRecentDaily(); await syncNu(); flush();
    } else { await syncNu(); await flush(); }
    return "VSP-" + a.id + "." + a.key;
  }
  /* rij 188: alles zeker op de server vóór het verhuizen. Anders dan syncNu() geeft dit een fout als het niet lukt, en het haalt
     eerst op wat er al staat: speelde je intussen op het nieuwe adres, dan mag dit oude apparaat dat niet overschrijven. */
  async function bewaarZeker(){
    if (!account()) await koppelcode();
    const a = account();
    await haalErbij(a); await flush(); await haalErbij(a);
    const st = store.get(), dex = st.dex || {};
    clearTimeout(syncT);
    await rpc("save_progress", { p_id: a.id, p_key: a.key, p_progress: voortgangVoorServer(progressData(st, true)),
      p_found: TARGETS.filter(t => dex[t.id] && dex[t.id].w > 0).length, p_trophies: earned(st).length });
  }
  /* samenvoegen kon niet (verhuis_samenvoegen, SQL 108 en 127): waarom, in gewone taal. Er is dan niets veranderd */
  function opgegaan(r, bij){
    const vanaf = r && r.vanaf ? new Date(r.vanaf).toLocaleDateString("nl-NL", { day: "numeric", month: "long", timeZone: "Europe/Amsterdam" }) : "";
    return Object.assign(new Error("opgegaan"), { uitleg: r && r.reden === "veel"
      ? `Bij ${bij} kwamen de afgelopen 30 dagen al drie apparaten zonder naam.${vanaf ? ` Vanaf ${vanaf} kan dit apparaat er ook bij.` : " Probeer het later opnieuw."} Wat je hier speelde, blijft gewoon staan.`
      : `Wat je hier speelde, hoort al bij ${r && r.naam || "een andere speler"}. Gebruik een koppelcode van die speler. Er is niets veranderd.` });
  }
  /* een code van een ander apparaat gebruiken: spelerscode = verder spelen als die speler, koppelcode = koppelen */
  async function koppel(code){
    const m = String(code || "").trim().match(/^VSP-([0-9a-f-]{36})\.([0-9a-f]{64})$/i);
    if (!m) throw new Error("code");
    const name = await rpc("player_name", { p_id: m[1], p_key: m[2] });
    const zonderNaam = String(name).startsWith("~");
    if (zonderNaam && player()) throw new Error("naam");
    /* eerst de voortgang binnen, dan pas dit account worden: lukt het niet, dan verandert er niets op dit apparaat */
    const prog = await haalOp(m[1], m[2]), los = koppeling();
    /* zonder naam gespeeld op een verborgen account: de server verhuist die spellen naar deze speler (SQL 108). Alleen de platen
       meenemen mag niet: de server kent de spellen er dan niet bij, en dat lijkt op vals spelen */
    if (!zonderNaam && los && los.id !== m[1]){
      await flush();
      const r = await rpc("verhuis_samenvoegen", { p_id: m[1], p_key: m[2], p_van: los.id, p_van_key: los.key });
      if (!r || !r.ok) throw opgegaan(r, name);
    }
    if (zonderNaam){
      setKoppeling({ id: m[1], key: m[2] });
    } else { setPlayer({ id: m[1], key: m[2], name }); setKoppeling(null); }
    try { localStorage.removeItem("vestigia:koppelWacht"); } catch(e){}
    if (prog) mergeProgressData(prog);
    const eerder = !zonderNaam && vorigen().find(x => x.id === m[1]);
    if (eerder){                                         // speelde hier eerder: zijn halve casussen staan alleen op dit apparaat
      const st = store.get(), stap = g => ((g && g.guesses) || []).length * 10 + ((g && g.revealed) || 1); st.games = st.games || {};
      for (const [k, g] of Object.entries(eerder.half || {})) if (!st.games[k] || (st.games[k].status === "playing" && stap(g) > stap(st.games[k]))) st.games[k] = g;
      store.set(st);
      if (typeof Duel !== "undefined") Duel.zetStanden(eerder.duels);
      vergeetVorige(m[1]);
      if (S && S.mode === "daily" && S.status === "playing" && !S.guesses.length) startDaily();
    }
    if (prog) Verhuis.pakUit(prog.verhuis);
    laatsteHaal = Date.now();
    queueRecentDaily(); await syncNu(); flush(); naSamenvoegen();
    return zonderNaam ? null : name;
  }
  /* rij 188: op het oude adres speelde je zonder naam, en hier koos je er al een. Dan komt die voortgang bij je naam. De server
     verhuist de gespeelde casussen (SQL 108): één keer en naar één account, dus kopiëren levert niets op. Geeft false als het account een naam heeft:
     dan gaat het via koppel(). oud = het apparaatnummer van het oude adres (mag leeg zijn). */
  async function neemOver(id, key, oud){
    const a = { p_id: id, p_key: key };
    if (!player() || !String(await rpc("player_name", a)).startsWith("~")) return false;
    const prog = await rpc("get_progress", a), ik = player();
    const r = await rpc("verhuis_samenvoegen", { p_id: ik.id, p_key: ik.key, p_van: id, p_van_key: key });
    if (!r || !r.ok) throw opgegaan(r, ik.name);
    if (prog && (prog.dex || prog.dexId)) mergeProgressData(prog);
    if (prog) Verhuis.pakUit(prog.verhuis);
    queueRecentDaily(); await flush(); await syncNu(); naSamenvoegen();
    rpc("verhuis_meld", Object.assign({ p_oud: oud || null }, a)).catch(() => {});
    return true;
  }
  /* naam wijzigen (hooguit 3 keer); geeft het aantal resterende wijzigingen terug */
  async function hernoem(naam){
    const p = player(); naam = String(naam || "").trim().replace(/\s+/g, " ");
    const rest = await rpc("rename_player", { p_id: p.id, p_key: p.key, p_name: naam });
    setPlayer(Object.assign({}, p, { name: naam })); renderRank(); renderMenu();
    return rest;
  }
  /* update 176 (leerwinstjaar, SQL 083): welke soortinfo een speler bekeek. waar = bibliotheek, plaat of na_casus.
     Hooguit één keer per soort en plek per minuut; zonder spelersnaam of verbinding gebeurt er niets, en een fout wordt
     stil genegeerd: het spel mag hier nooit op haperen. Niet in de wachtrij: wat offline bekeken wordt, telt niet. */
  const bekekenOp = new Map();
  function bekeken(soort, waar){
    try {
      const p = account(); if (!enabled || !p || !soort || !BY_ID.has(soort)) return;
      const sl = soort + "|" + waar, nu = Date.now();
      if (bekekenOp.has(sl) && nu - bekekenOp.get(sl) < 60000) return;
      bekekenOp.set(sl, nu);
      rpc("lw_bekeken_log", { p_id: p.id, p_key: p.key, p_soort: soort, p_waar: waar }).catch(() => {});
    } catch(e){}
  }
  return { enabled, rpc, meldAan, allesOpgeslagen, zetSleutel, voortgangVoorServer, bekeken, player, appApart, herstelAanmelding, hernoem, account, koppeling, koppelcode, bewaarZeker, codeNaarSleutel, koppel, neemOver, wissel, vorigeSpeler, vorigeSpelers, houdVorige, losGespeeld, terugNaar, wisselMelding, naKoppel, afterGame, haalVoortgang, voortgangKlaar, flush, syncSoon, renderRank, refreshWeek, renderScope, setScope,
           setMode: (m, s) => { rankMode = m; if (s !== undefined) setScope(s); else renderRank(); } };
})();

/* Gelijke stand = gedeelde plaats (update 12). Spelers die op alles gelijk staan waarop de ranglijst sorteert, krijgen
   hetzelfde nummer, en de volgende plaats schuift door (1, 2, 2, 4), zoals bij sport. Week, altijd en leagues: gelijke punten
   én evenveel gedetermineerde dagen. Vandaag: gelijke punten in dezelfde modus (expert gaat voor klassiek).
   Binnen een gedeelde plaats blijft de volgorde van de server staan (op naam; bij vandaag wie het eerst klaar was), maar
   die betekent niets meer. De beloningen voor de weekranglijst (mijlpalen podium en weekwinnaar) rekent de server op
   dezelfde manier uit (techniek/supabase-017-update12.sql), dus iedereen op een gedeelde plaats krijgt dezelfde beloning. */
const STAND_SLEUTEL = r => (+r.points || 0) + "|" + (+r.won || 0);
const DAG_SLEUTEL = r => (+r.points || 0) + "|" + (r.expert ? 1 : 0);
function plaatsen(rows, sleutel){
  const k = rows.map(sleutel), out = [];
  k.forEach((x, i) => out.push({ pos: i && x === k[i - 1] ? out[i - 1].pos : i + 1, gedeeld: (i > 0 && x === k[i - 1]) || (i < k.length - 1 && x === k[i + 1]) }));
  return out;
}
/* Een gedeelde plaats is een knopje: tikken legt uit waarom er een plaats wordt overgeslagen (update 13). */
const posHtml = p => p.gedeeld
  ? `<button type="button" class="pos gedeeld" aria-label="Gedeelde ${p.pos}e plaats, tik voor uitleg">${p.pos}<small aria-hidden="true">gedeeld</small></button>`
  : `<span class="pos">${p.pos}</span>`;
const GELIJK_REGEL = "Gelijke stand? Dan deel je de plaats en wordt de plaats daarna overgeslagen, zoals bij sport.";
const naamLijst = n => n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " en " + n[n.length - 1];
function gedeeldUitleg(knop){
  const li = knop.closest("li"), list = li && li.parentElement; if (!list) return;
  const pos = +li.dataset.pos, mee = [...list.querySelectorAll(`:scope > li[data-pos="${pos}"]`)];
  const me = (online.player() || {}).name;
  let namen = mee.map(x => x.dataset.n);
  if (me && namen.includes(me)) namen = ["jij", ...namen.filter(n => n !== me)];
  const tekst = naamLijst(namen), zin = tekst.charAt(0).toUpperCase() + tekst.slice(1);
  const weg = Array.from({ length: mee.length - 1 }, (_, i) => `${pos + 1 + i}e`);
  const over = weg.length === 1 ? `is er geen ${weg[0]} plaats` : `zijn er geen ${naamLijst(weg)} plaats`;
  const volgende = pos + mee.length;
  const na = list.querySelector(`:scope > li[data-pos="${volgende}"]`) ? `; de volgende speler staat ${volgende}e` : "";
  toast(`Gedeelde ${pos}e plaats. ${zin} staan gelijk, daarom ${over}${na}. Zo telt het ook bij sport.`, { label: "Oké", run: () => { $("toast").hidden = true; }, duur: 8000 });
}
document.addEventListener("click", e => { const k = e.target.closest(".ranklist .pos.gedeeld"); if (k) gedeeldUitleg(k); });

/* Top 3 in de ranglijst: dun randje in goud, zilver of brons, en een kroontje bij nummer 1 (alleen met punten).
   Bij een gedeelde plaats krijgen alle spelers op die plaats de rand (en bij nummer 1 allemaal de kroon). */
const KROON = `<svg class="kroon" viewBox="0 0 24 16" aria-hidden="true"><path d="M2 14L1 4l6 4 5-7 5 7 6-4-1 10Z" fill="#e2b84e" stroke="#a8731b" stroke-width="1.2" stroke-linejoin="round"/><circle cx="12" cy="9.5" r="1.6" fill="#a3341f"/></svg>`;
function podium(list){
  const rij = [...list.querySelectorAll(":scope > li")];
  rij.forEach((li, i) => {
    const pts = parseInt((li.querySelector(".pts") || {}).textContent, 10), pos = +li.dataset.pos || i + 1;
    if (!(pts > 0) || pos > 3) return;
    li.classList.add("podium", "p" + pos);
    if (pos === 1){ const pos = li.querySelector(".pos"); if (pos && !pos.querySelector(".kroon")) pos.insertAdjacentHTML("afterbegin", KROON); }
  });
}
function showRank(mode, scopeId){
  if (!orgAan("ranglijst")) return goDaily();                      // rij 190
  setView("rank");
  if (mode) online.setMode(mode, scopeId); else online.renderRank();
  window.scrollTo({ top:0, behavior:"auto" });
}
/* de knoppen van de ranglijst maakt tabDrie() (update 119) */
$("welcomeGo").addEventListener("click", () => {
  showRank();
  setTimeout(() => {
    if ($("welcomeGo").dataset.code && $("pCodeBox")){ $("pCodeBox").open = true; $("pCode").focus(); }
    else if ($("pName")) $("pName").focus();
  }, 50);
});
$("welcomeLater").addEventListener("click", () => { $("welcome").hidden = true; try { localStorage.setItem("vestigia:welcomeLater", "1"); localStorage.setItem("vestigia:welcomeLater:app", "1"); } catch(e){} koppelregel(); });
/* rij 169: na ‘Later’ krimpt de welkomstbalk tot één regel met twee linkjes, zolang je nog geen naam hebt */
function koppelregel(){
  $("koppelregel").hidden = !online.enabled || !!online.player() || !$("welcome").hidden;
  $("krCode").hidden = !!online.koppeling();
  $("krOud").hidden = !Verhuis.opNieuw() || !!online.koppeling();
}
$("krCode").addEventListener("click", () => Apparaat.invoer());
$("krOud").addEventListener("click", () => Verhuis.haalOp());
$("krNaam").addEventListener("click", () => $("welcomeGo").click());
/* update 207: een lege app (nieuwe telefoon, het iPhone-beginscherm, opgeruimde opslag) toonde eerst ‘Welkom bij Vestigia!’ en
   vijf uitlegstappen, en pas daarna ‘Ben je al speler?’. Wie al speelde, dacht dan dat hij uitgelogd was en kwam niet aan de
   vraag toe. Nu komt die vraag als eerste, vóór het welkom. ‘Nee, ik ben nieuw’ gaat door naar welkom en uitleg; na een
   geslaagde koppeling heeft de speler voortgang en vervalt de uitleg vanzelf. */
function vraagEerst(){
  return new Promise(klaar => {
    let wacht = false;
    const oudAdres = Verhuis.opNieuw();                          // rij 188: hier begin je leeg, dus eerst de weg naar je voortgang
    try {
      if (!online.enabled || online.player() || online.koppeling() || Apparaat.linkWacht()) return klaar();
      wacht = !!localStorage.getItem("vestigia:koppelWacht");      // je kwam met een code, maar het koppelen is nooit gelukt
      if (Object.keys(store.get().games || {}).length || (localStorage.getItem("vestigia:tutorial") && !wacht)) return klaar();   // al gespeeld of de uitleg al gezien: geen lege app
      /* uitnodigingslink: die heeft een eigen vraag. Niet in de app op het iPhone-beginscherm: daar kan de uitnodiging zijn meegekomen
         terwijl je in Safari al een naam koos (rij 219), dus daar altijd eerst vragen of je al speelt */
      if (!online.appApart() && ((typeof Duel !== "undefined" && Duel.welkomTekst()) || League.welkomTekst())) return klaar();
    } catch(e){ return klaar(); }
    const el = document.createElement("div");
    el.className = "uitleg welkom";
    const mail = typeof Inlog !== "undefined" && Inlog.aan, uit = mail && Inlog.isUit();      // uit: elders ‘log andere apparaten uit’ gekozen (rij 185)
    el.innerHTML = `<div class="wk-kaart" role="dialog" aria-modal="true" aria-labelledby="eerstH">
        <h2 id="eerstH">${uit ? "Je bent hier uitgelogd" : "Speel je al Vestigia?"}</h2>
        <p>${uit ? "Dat gebeurde vanaf een ander apparaat. Log in met een code uit je mail, dan staan je naam en voortgang er meteen weer in." : oudAdres ? `Vestigia is verhuisd naar <b>${esc(Verhuis.adres())}</b>. Speelde je op het oude adres? Haal dan eerst je naam en voortgang op.` : `Heb je Vestigia al eerder gespeeld, op een ander apparaat of in je browser, en ben je hier uitgelogd? ${typeof Inlog !== "undefined" && Inlog.aan ? "Gebruik een koppelcode of log in met je e-mail" : "Koppel dan met een koppelcode"}, dan staan je naam en voortgang er meteen weer in.`}</p>
        ${oudAdres && !uit ? `<button class="btn wk-door" id="eerstOud" type="button">Ja, haal alles op</button>` : ""}
        <button class="btn${uit || oudAdres ? " line" : ""} wk-door" id="eerstKoppel" type="button">Ja, ik heb een koppelcode</button>
        ${mail ? `<button class="btn${uit ? "" : " line"} wk-door" id="eerstMail" type="button">Ja, log in met mijn e-mail</button>` : ""}
        ${Apparaat.vorige(true)}
        <button class="btn line wk-door" id="eerstNieuw" type="button">Nee, ik ben nieuw</button>
      </div>`;
    document.body.appendChild(el);
    Apparaat.bindVorige(el, () => { el.remove(); klaar(); });      // rij 190: wie hier eerder speelde, kan meteen terug
    $("eerstNieuw").onclick = () => {
      if (wacht) try { localStorage.removeItem("vestigia:koppelWacht"); localStorage.removeItem("vestigia:tutorial"); } catch(e){}      // dan toch de uitleg
      el.remove(); klaar();
    };
    const verder = open => {
      el.remove();
      open();
      /* verder pas als het koppelblad dicht is; is er dan voortgang, dan slaan welkom en uitleg zichzelf over */
      const pop = $("appPop");
      if (!pop) return klaar();
      const mo = new MutationObserver(() => { if (pop.hidden){ mo.disconnect(); setTimeout(klaar, 400); } });
      mo.observe(pop, { attributes: true, attributeFilter: ["hidden"] });
    };
    $("eerstKoppel").onclick = () => verder(() => Apparaat.invoer());
    if ($("eerstMail")) $("eerstMail").onclick = () => verder(() => Inlog.login());
    if ($("eerstOud")) $("eerstOud").onclick = () => verder(() => Verhuis.haalOp());
    $(uit ? "eerstMail" : oudAdres ? "eerstOud" : "eerstKoppel").focus({ preventScroll: true });
  });
}
/* De vraag om een spelersnaam komt na de openingsanimatie en de uitleg (zie start() in js/app.js).
   Wie via een uitnodigings- of leaguelink binnenkomt, krijgt hem altijd, met van wie de uitnodiging is. */
function toonWelkom(){
  try {
    if (!online.enabled || online.player()) return;
    const link = (typeof Duel !== "undefined" && Duel.welkomTekst()) || League.welkomTekst();
    if (Apparaat.linkWacht()) return;                            // de koppelcode staat al klaar (QR of beginscherm)
    if (link) $("welcomeText").innerHTML = link;
    else if (!online.koppeling()){
      /* update 179: een leeg geheugen kan ook een speler zijn die uitgelogd raakte (opgeruimde opslag, nieuwe telefoon,
         de app op het iPhone-beginscherm). Daarom eerst ‘Ben je al speler?’, en pas daarna de naam voor nieuwe spelers. */
      const k = $("welcomeKoppel");
      k.hidden = false;
      k.onclick = () => Apparaat.invoer();
      if (online.appApart()){
        $("welcomeText").innerHTML = `<b>Ben je al speler?</b> Deze app op je beginscherm heeft een eigen geheugen. Koppel hem met een koppelcode van je andere apparaat (Mijn profiel → Koppel je apparaten), dan houd je je naam en voortgang.<br><b>Nieuw?</b> Kies een spelersnaam.`;
        k.className = "btn"; $("welcomeGo").className = "btn line";
        if (!localStorage.getItem("vestigia:welcomeLater:app")) $("welcome").hidden = false;
      } else
        $("welcomeText").innerHTML = `<b>Ben je al speler?</b> Was je uitgelogd of speel je op een ander apparaat? Koppel met een koppelcode, dan houd je je naam en voortgang.<br><b>Nieuw?</b> Kies een spelersnaam en je dagscore komt in de ranglijst.`;
    }
    if (link || !localStorage.getItem("vestigia:welcomeLater")) $("welcome").hidden = false;
    /* bij je allereerste casus geen grote balk erboven: dan valt de waarneming op een telefoon uit beeld. De ene regel volstaat; de
       uitslag vraagt om een naam en de balk komt de volgende keer openen */
    if (Eerste.actief()) $("welcome").hidden = true;
    koppelregel();
  } catch(e){}
}
if (!online.enabled){ ["menuLeague", "menuInvite", "menuShop"].forEach(id => $(id).parentElement.hidden = true); document.querySelector('#tabbar [data-tab="rank"]').hidden = true; }
/* Veldmodus: gaat vanzelf aan zonder internet (of als Supabase niet te bereiken is) en weer uit zodra het lukt.
   Spelen werkt gewoon; wat online moet (ranglijst, eikels, shop) wacht, en dagscores gaan in de wachtrij. */
const Veld = (() => {
  let aan = false, gemeld = false, missers = [], peil = null;
  function toon(){
    for (const id of ["veldPill", "veldPillSlim"]){ const b = $(id); if (b) b.hidden = !aan; }
    document.documentElement.classList.toggle("veldmodus", aan);
  }
  /* rij 248: zonder internet gaat de veldmodus al aan terwijl de pagina nog laadt. toast() staat in app.js, het laatste
     bestand; roep je hem eerder aan, dan stopt zet() met een fout. Dan wacht de melding tot alles geladen is, en vervalt
     hij als de stand intussen weer veranderd is. */
  /* rij 310: de balk ‘Geen verbinding’ ligt nooit over de knoppen van een venster. Staat er een open, dan wacht hij;
     opent er een terwijl hij in beeld staat, dan gaat hij weg en komt hij daarna terug. */
  const venster = () => [...document.querySelectorAll('[role="dialog"], .overlay, .uitleg, #wrapped, #soortencheck')].some(el => el.getClientRects().length > 0);
  function buitenVensters(tekst, duur){
    const stand = aan;
    (function probeer(){
      if (aan !== stand) return;                       // intussen weer online: deze melding klopt niet meer
      if (venster()){ setTimeout(probeer, 500); return; }
      toast(tekst, { duur });
      const balk = $("toast"), eigen = balk.firstElementChild, sinds = Date.now();
      const kijk = setInterval(() => {
        if (balk.hidden || balk.firstElementChild !== eigen) return clearInterval(kijk);   // weg, of een andere melding
        if (venster()){ clearInterval(kijk); balk.hidden = true; if (Date.now() - sinds < 3000) probeer(); }   // al even gelezen: niet nog eens
      }, 100);
    })();
  }
  function meld(tekst, duur){
    if (typeof toast === "function"){ aan ? buitenVensters(tekst, duur) : toast(tekst, { duur }); return; }
    const stand = aan;
    /* 3 seconden langer: zo lang ligt de openingsanimatie er nog overheen */
    document.addEventListener("DOMContentLoaded", () => { if (aan === stand && typeof toast === "function") aan ? buitenVensters(tekst, duur + 3000) : toast(tekst, { duur: duur + 3000 }); }, { once: true });
  }
  function zet(v){
    if (v === aan) return;
    aan = v; toon();
    if (!aan) missers = [];
    if (aan && !gemeld){ gemeld = true; meld("Geen verbinding: veldmodus staat aan. Je speelt gewoon verder; je dagscore wordt verstuurd zodra je weer verbinding hebt.", 7000); }
    if (!aan && gemeld){ gemeld = false; online.flush().then(() => meld("Weer online. Je scores zijn verstuurd.", 4000)).catch(() => {}); }
    clearInterval(peil); peil = null;
    if (aan && online.enabled) peil = setInterval(() => { if (document.visibilityState === "visible") probeer(); }, 20000);
  }
  /* update 82 (e): Tom zag de veldmodus met 5G. Eén mislukte vraag zette hem aan, en hij ging pas uit bij de volgende
     vraag die lukte, terwijl er dan vaak lang geen vraag meer kwam. Mislukte vragen komen ook voor met een goede
     verbinding: als de app naar de achtergrond gaat of net terugkomt (iPhone breekt lopende vragen af), bij een
     netwisseling (wifi naar 5G) of één trage vraag. Nu: zegt het toestel zelf dat er geen internet is, dan meteen aan;
     anders pas na 2 mislukte vragen binnen een minuut terwijl de app in beeld is. Staat hij aan, dan kijkt de app elke
     20 seconden (en bij terugkomen) met een kleine vraag of de server weer te bereiken is. */
  function mislukt(){
    if (navigator.onLine === false){ zet(true); return; }
    if (document.visibilityState !== "visible") return;
    const nu = Date.now();
    missers = missers.filter(t => nu - t < 60000).concat(nu);
    if (missers.length >= 2) zet(true);
  }
  let bezig = false;
  async function probeer(){
    if (!aan || bezig || navigator.onLine === false || !online.enabled) return;
    const CFG = window.VESTIGIA_CONFIG || {};
    bezig = true;
    const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const tijd = ctl ? setTimeout(() => ctl.abort(), 8000) : null;
    try {
      /* elk antwoord van de server (ook een foutcode) betekent: er is verbinding */
      await fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/auth/v1/health", { headers: { apikey: CFG.supabaseKey }, cache: "no-store", signal: ctl ? ctl.signal : undefined });
      zet(false);
    } catch(e){}
    finally { bezig = false; if (tijd) clearTimeout(tijd); }
  }
  const uitleg = () => toast("Veldmodus: er is nu geen verbinding met internet of met de server van Vestigia. De dagcasus en oefenen werken gewoon. De ranglijst, eikels en de shop komen terug zodra je weer online bent; je scores worden dan vanzelf verstuurd.", { duur: 8000 });
  for (const id of ["veldPill", "veldPillSlim"]){ const b = $(id); if (b) b.onclick = () => { uitleg(); probeer(); }; }
  return { zet, mislukt, probeer, aan: () => aan, toon };
})();
window.addEventListener("online", () => { Veld.zet(false); online.flush(); });
window.addEventListener("offline", () => Veld.zet(true));
if (navigator.onLine === false) Veld.zet(true);   // app.js (toast) is er nu nog niet: meld() wacht daarop
online.haalVoortgang().then(() => online.flush()).then(() => online.refreshWeek()).catch(() => {});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible"){ Veld.probeer(); online.herstelAanmelding(); online.haalVoortgang(); } });
/* update 62: een aanmelding waarvan het antwoord nooit aankwam, alsnog ophalen (na het laden van de andere onderdelen) */
setTimeout(() => online.herstelAanmelding(), 1500);

