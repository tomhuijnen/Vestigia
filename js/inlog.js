/* Vestigia – inloggen met een code per e-mail (rij 185, SQL 117)
   Naast de sleutel op je apparaat, niet in plaats daarvan: spelerscode en koppelcode blijven werken, en zonder e-mailadres
   verandert er niets. Je hangt een adres aan je account en logt daarna op elk apparaat in met een code van 6 cijfers.
   - Aan of uit: config.js, inloggen: true. Staat hij uit, dan is er nergens iets van te zien (zo gaat hij live mee tot 188 en 232).
   - Supabase Auth controleert alleen of je bij de mailbox kunt (/auth/v1/otp en /verify). Het bewijs daarvan (‘pas’) gebruiken we
     één keer, voor mail_koppel of mail_login; daarna speelt dit apparaat met een eigen sleutel. We bewaren geen sessie.
   - Testversie: de code komt op het scherm (test_code_stuur, alleen in de testdatabase; tools/testlogin.sql).
   - Twee accounts worden nooit samengevoegd. Speel je hier als A en log je in als B, dan wordt A eerst volledig opgeslagen, begint
     dit apparaat schoon als B, en kun je in Mijn profiel terug naar A.
   - De vraag om een adres staat als blokje in de uitslag van de dagcasus: vanaf 3 dagcasussen, hooguit 3 keer, minstens 14 dagen
     ertussen, op al je apparaten samen (Tom, 24 december 2026). */
"use strict";

const Inlog = (() => {
  const CFG = window.VESTIGIA_CONFIG || {}, aan = !!CFG.inloggen && online.enabled, test = !!CFG.test;
  const K = { stand: "vestigia:mailStand", vraag: "vestigia:mailVraag", later: "vestigia:mailLater", vorige: "vestigia:vorigeSpeler", toast: "vestigia:inlogToast", uit: "vestigia:inlogUit" };
  const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
  const zet = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  const sleutel = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, "0")).join("");

  /* ---------- praten met de mailcontrole ---------- */
  async function auth(pad, inhoud, pas){
    let r; const ctl = new AbortController(), tijd = setTimeout(() => ctl.abort(), 10000);      // net als online.rpc: na 10 s opgeven
    try {
      r = await fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/auth/v1/" + pad, { method: "POST", signal: ctl.signal,
        headers: Object.assign({ apikey: CFG.supabaseKey, "Content-Type": "application/json" }, pas ? { Authorization: "Bearer " + pas } : {}), body: JSON.stringify(inhoud || {}) });
    } catch(e){ throw Object.assign(new Error("Geen verbinding"), { status: 0, offline: true }); }
    finally { clearTimeout(tijd); }
    let d = null; try { d = await r.json(); } catch(e){}
    if (!r.ok) throw Object.assign(new Error((d && (d.msg || d.message)) || "fout"), { status: r.status });
    return d;
  }
  /* geeft in de testversie de code terug, anders niets */
  const stuur = mail => test ? online.rpc("test_code_stuur", { p_mail: mail }) : auth("otp", { email: mail, create_user: true }).then(() => null);
  /* het bewijs dat je de code hebt, of null als de code niet klopt */
  async function bevestig(mail, code){
    if (test) return online.rpc("test_code_klopt", { p_mail: mail, p_code: code });
    try { return (await auth("verify", { type: "email", email: mail, token: code })).access_token || null; }
    catch(e){ if (e.status >= 400 && e.status < 500 && e.status !== 429) return null; throw e; }
  }
  const roep = (fn, args, pas) => test ? online.rpc("test_inlog", { p_pas: pas, p_functie: fn, p_args: args }) : online.rpc(fn, args, pas);
  const klaarMet = pas => { if (!test && pas) auth("logout?scope=local", null, pas).catch(() => {}); };

  /* ---------- hoort er al een adres bij dit account? ---------- */
  const stand = () => { const s = lees(K.stand), p = online.player(); return s && p && s.id === p.id ? s : null; };
  async function haalStand(){
    const p = online.player(); if (!aan || !p) return;
    try { const r = await online.rpc("mail_stand", { p_id: p.id, p_key: p.key }); zet(K.stand, { id: p.id, mail: r.mail || null }); }
    catch(e){ return; }                                  // geen internet, of SQL 117 staat er nog niet
    teken();
  }

  /* ---------- Mijn profiel ---------- */
  const vorige = () => { const v = lees(K.vorige), p = online.player(); return v && v.schoon && p && !String(v.code).includes(p.id) ? v : null; };
  function binnen(){
    const s = stand(), v = vorige();
    return `<h3 id="pfMailH">Inloggen</h3>
      ${!s ? `<p class="fine">Deze gegevens laden zodra je internet hebt.</p>`
        : s.mail ? `<p>Je logt in met <b class="inmail">${esc(s.mail)}</b>.</p>
          <p class="fine">Op een ander apparaat kies je ‘Log in met je e-mail’. Je krijgt dan een code in je mail.</p>
          <div class="actions"><button class="btn line" id="pfMail" type="button" aria-haspopup="dialog">Ander adres</button><button class="linklike" id="pfMailWeg" type="button" aria-haspopup="dialog">Adres weghalen</button></div>
          <p class="fine">Telefoon kwijt, of kent iemand je spelerscode? <button class="linklike" id="pfAlleen" type="button" aria-haspopup="dialog">Log andere apparaten uit</button></p>`
        : `<p class="fine">Voeg je e-mailadres toe. Dan log je op elk apparaat in met een code uit je mail en raak je je voortgang niet kwijt.</p>
          <div class="actions"><button class="btn" id="pfMail" type="button" aria-haspopup="dialog">E-mailadres toevoegen</button></div>`}
      ${v ? `<p class="fine">Je speelde hier eerder als <b>${esc(v.name)}</b>. <button class="linklike" id="pfTerug" type="button">Speel weer als ${esc(v.name)}</button></p><span class="msg" id="pfTerugMsg" aria-live="polite"></span>` : ""}`;
  }
  const sectie = () => aan ? `<section class="pfsec" id="pfMailSec" aria-labelledby="pfMailH">${binnen()}</section>` : "";
  function bind(){
    if (!aan) return;
    if (!stand()) haalStand();                             // net een ander account op dit apparaat
    if ($("pfMail")) $("pfMail").onclick = () => vraagMail("koppel");
    if ($("pfMailWeg")) $("pfMailWeg").onclick = weghalen;
    if ($("pfAlleen")) $("pfAlleen").onclick = () => vraagMail("alleen");
    if ($("pfTerug")) $("pfTerug").onclick = terug;
  }
  function teken(){ if ($("pfMailSec")){ $("pfMailSec").innerHTML = binnen(); bind(); } }

  /* ---------- het blad: adres, code, klaar ---------- */
  const kop = (titel, caps) => Apparaat.kop(titel, caps || "Inloggen"), toon = html => Apparaat.toon(html), sluit = () => Apparaat.sluit();
  const BEWAAR = "Je laatste spellen konden nog niet worden opgeslagen. Controleer je internet en probeer het zo opnieuw; er is niets veranderd.";
  const fout = (e, wat) => e && e.message === "bewaar" ? BEWAAR : e && e.offline ? "Daar is internet voor nodig." : e && e.status === 429 ? "Er zijn net te veel codes gevraagd. Wacht een paar minuten en probeer het opnieuw."
    : e && e.status === 404 ? "Dat kan nu nog niet. Probeer het later opnieuw." : wat;
  const GELDIG = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
  let bewijs = null;                                     // { pas, tot }: net gecontroleerd, maar er was nog geen account

  /* doel: "koppel" = adres aan dit account hangen, "login" = hier verder spelen als het account bij dit adres,
     "alleen" = alle andere apparaten uitloggen */
  const TITEL = { koppel: "Je e-mailadres", login: "Log in met je e-mail", alleen: "Log andere apparaten uit" };
  const losseVoortgang = () => !online.player() && (!!online.koppeling() || Object.keys(store.get().dex || {}).length > 0);
  function vraagMail(doel, mail){
    const koppel = doel === "koppel";
    toon(kop(TITEL[doel]) + `
      <p>${koppel ? "We sturen je een code om te controleren of het adres van jou is. Kies een adres waar je bij blijft kunnen, liever niet je werkmail."
        : doel === "alleen" ? "Alleen dit apparaat blijft ingelogd. Je oude spelerscode en koppelcodes werken daarna niet meer. Op je andere apparaten log je opnieuw in met een code uit je mail."
        : "Vul het adres in dat je in Mijn profiel hebt toegevoegd. Je krijgt een code in je mail."}</p>
      ${doel === "alleen" ? `<p class="fine">Speelde je op een ander apparaat zonder internet? Open Vestigia daar eerst met internet, anders gaan die laatste spellen verloren.</p>` : ""}
      ${doel === "login" && losseVoortgang() ? `<p class="fine">Wat je hier zonder naam speelde, komt bij het account waarop je inlogt.</p>` : ""}
      ${test ? `<div class="aplet"><b>Testversie:</b> ${doel === "alleen" ? "vul het adres in waarmee je testspeler inlogt en tik op ‘Stuur code’. De code staat dan op het volgende scherm." : koppel ? "vul een verzonnen adres in, bijvoorbeeld test@test.nl, en tik op ‘Stuur code’. De code staat dan op het volgende scherm." : "vul het adres in dat je eerst bij je testspeler hebt toegevoegd (Mijn profiel → Inloggen) en tik op ‘Stuur code’. De code staat dan op het volgende scherm."}</div>` : ""}
      <form id="inForm" novalidate><label class="flab" for="inMail">E-mailadres</label>
        <div class="row2"><input id="inMail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" value="${esc(mail || "")}"><button class="btn" id="inStuur" type="submit">Stuur code</button></div></form>
      <span class="msg" id="inMsg" aria-live="polite"></span>
      <p class="fine">${doel === "alleen" ? "Ter controle vragen we om het adres waarmee je inlogt." : koppel ? "We gebruiken je adres alleen om je te laten inloggen. Andere spelers zien het niet." : `Nog geen adres toegevoegd? Gebruik dan een koppelcode van je andere apparaat. <button class="linklike" id="inCode" type="button">Ik heb een koppelcode</button>`}</p>`);
    if ($("inCode")) $("inCode").onclick = () => Apparaat.invoer();
    $("inForm").onsubmit = async e => {
      e.preventDefault();
      const m = $("inMail").value.trim().toLowerCase(), knop = $("inStuur");
      if (!GELDIG.test(m)){ $("inMsg").textContent = "Vul een geldig e-mailadres in, bijvoorbeeld naam@voorbeeld.nl."; $("inMail").focus(); return; }
      knop.disabled = true; $("inMsg").textContent = "Even geduld…";
      try { const code = await stuur(m); if (knop.isConnected) vraagCode(doel, m, code); }
      catch(x){ if (knop.isConnected){ knop.disabled = false; $("inMsg").textContent = fout(x, "De code versturen lukte niet. Probeer het opnieuw."); } }
    };
    setTimeout(() => { if ($("inMail")) $("inMail").focus({ preventScroll: true }); }, 60);
  }
  function vraagCode(doel, mail, testcode){
    toon(kop("Vul je code in") + `
      <p>${testcode ? "In de echte app gaat er nu een code van 6 cijfers naar" : "We stuurden een code van 6 cijfers naar"} <b class="inmail">${esc(mail)}</b>.</p>
      ${testcode ? `<div class="aplet" id="inTest"><b>Testversie, geen mail.</b> Je code is <b>${esc(testcode)}</b>.</div>` : ""}
      <form id="inForm" novalidate><label class="flab" for="inCijfers">Code</label>
        <div class="row2"><input id="inCijfers" class="apin" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123 456"><button class="btn" id="inGo" type="submit">${doel === "koppel" ? "Voeg toe" : doel === "alleen" ? "Log uit" : "Log in"}</button></div></form>
      <span class="msg" id="inMsg" aria-live="polite"></span>
      <p class="fine">Geen mail? Kijk ook bij ongewenste e-mail. <button class="linklike" id="inNog" type="button" disabled>Stuur een nieuwe code</button> · <button class="linklike" id="inAnder" type="button">Ander adres</button></p>`);
    $("inAnder").onclick = () => vraagMail(doel, mail);
    const nog = $("inNog"), t0 = Date.now(); let tel = null;
    const tik = () => {                                    // hooguit één mail per minuut
      if (!nog.isConnected) return clearInterval(tel);
      const s = 60 - Math.floor((Date.now() - t0) / 1000);
      if (s > 0) nog.textContent = `Nieuwe code kan over ${s} s`; else { nog.disabled = false; nog.textContent = "Stuur een nieuwe code"; clearInterval(tel); }
    };
    tik(); tel = setInterval(tik, 500);
    nog.onclick = async () => {
      nog.disabled = true; $("inMsg").textContent = "Even geduld…";
      try { const code = await stuur(mail); if (nog.isConnected){ vraagCode(doel, mail, code); $("inMsg").textContent = "Er is een nieuwe code onderweg. De oude werkt niet meer."; } }
      catch(x){ if (nog.isConnected){ nog.disabled = false; $("inMsg").textContent = fout(x, "De code versturen lukte niet. Probeer het opnieuw."); } }
    };
    const inp = $("inCijfers"); let bezig = false;
    const ga = async () => {
      const code = inp.value.replace(/\D/g, ""), knop = $("inGo");
      if (bezig) return;
      if (code.length !== 6){ $("inMsg").textContent = "De code heeft 6 cijfers."; return; }
      bezig = true; knop.disabled = true; $("inMsg").textContent = "Even geduld…";
      try {
        const pas = await bevestig(mail, code);
        if (!pas){ if (knop.isConnected){ $("inMsg").textContent = "Deze code klopt niet of is verlopen. Kijk nog eens, of vraag een nieuwe."; inp.select(); } }
        else await (doel === "koppel" ? hang(mail, pas) : doel === "alleen" ? alleenHier(mail, pas) : log(mail, pas));
      } catch(x){ if (knop.isConnected) $("inMsg").textContent = fout(x, x.status === 400 ? x.message : "Dat lukte niet. Probeer het opnieuw."); }
      bezig = false; if (knop.isConnected) knop.disabled = false;
    };
    inp.addEventListener("input", () => {
      const c = inp.value.replace(/\D/g, "").slice(0, 6), nw = c.length > 3 ? c.slice(0, 3) + " " + c.slice(3) : c;
      if (inp.value !== nw) inp.value = nw;
      if (c.length === 6) ga();
    });
    $("inForm").onsubmit = e => { e.preventDefault(); ga(); };
    setTimeout(() => { if (inp.isConnected) inp.focus({ preventScroll: true }); }, 60);
  }

  /* het adres aan dit account hangen */
  async function hang(mail, pas){
    const p = online.player(); if (!p) return log(mail, pas);
    const r = await roep("mail_koppel", { p_id: p.id, p_key: p.key }, pas);
    if (r && r.ok){ klaarMet(pas); zet(K.stand, { id: p.id, mail: r.mail }); sluit(); teken(); vraagWeg(); toast("Gelukt. Je kunt nu op elk apparaat inloggen met een code uit je mail."); return; }
    if (r && r.reden === "bezet") return kies(mail, pas, r, true);
    throw new Error("fout");
  }
  /* het adres hoort al bij een ander account: laten zien, niets samenvoegen, de speler kiest */
  const wie = a => `<b>${esc(a.naam)}</b><small>${+a.platen || 0} ${+a.platen === 1 ? "plaat" : "platen"}${a.laatst ? ` · speelde voor het laatst op ${new Date(a.laatst).toLocaleDateString("nl-NL", { day: "numeric", month: "long", timeZone: "Europe/Amsterdam" })}` : ""}</small>`;
  function kies(mail, pas, r, koppelen){
    toon(kop(koppelen ? "Dit adres hoort bij een ander account" : "Wissel je van account?") + `
      <dl class="inwie"><div><dt>Je speelt hier als</dt><dd>${wie(r.jij)}</dd></div><div><dt>Dit adres hoort bij</dt><dd>${wie(r.ander)}</dd></div></dl>
      <p>We voegen accounts niet samen. Wat wil je?</p>
      <div class="apkeus">
        <button class="apkeusknop" id="inAls" type="button"><b>Speel hier verder als ${esc(r.ander.naam)}</b><small>${esc(r.jij.naam)} blijft bewaard. Je kunt terug via Mijn profiel.</small></button>
        <button class="apkeusknop" id="inHoud" type="button"><b>Blijf ${esc(r.jij.naam)}</b><small>${koppelen ? "Kies een ander adres: één adres past bij één account." : "Er verandert niets."}</small></button></div>
      <span class="msg" id="inMsg" aria-live="polite"></span>`);
    $("inHoud").onclick = () => koppelen ? vraagMail("koppel") : (klaarMet(pas), sluit());
    $("inAls").onclick = async () => {
      const k = $("inAls"); k.disabled = true; $("inMsg").textContent = "Even geduld…";
      try { await log(mail, pas, true); }
      catch(x){ if (k.isConnected){ k.disabled = false; $("inMsg").textContent = fout(x, x.status === 400 ? x.message : "Dat lukte niet. Probeer het opnieuw."); } }
    };
  }

  /* inloggen als het account bij dit adres */
  let nieuw = null;                                      // dezelfde sleutel bij opnieuw proberen
  async function log(mail, pas, gekozen){
    const hier = online.player();
    if (hier && !gekozen){                               // je speelt hier al: eerst laten zien om wie het gaat, dan pas wisselen
      const a = await roep("mail_wie", {}, pas);
      if (!a) return geen(mail, pas);
      if (a.id === hier.id) return alHier(pas, a.naam);
      const dex = store.get().dex || {};
      return kies(mail, pas, { ander: a, jij: { naam: hier.name, platen: TARGETS.filter(t => dex[t.id] && dex[t.id].w > 0).length } });
    }
    const k = nieuw || (nieuw = sleutel()), r = await roep("mail_login", { p_nieuw: k }, pas);
    if (r && r.reden === "geen") return geen(mail, pas);
    if (r && r.reden === "druk"){ $("inMsg").textContent = "Er is vandaag al vaak ingelogd op dit account. Probeer het morgen opnieuw of gebruik een koppelcode."; return; }
    if (!r || !r.ok) throw new Error("fout");
    const p = online.player();
    if (p && p.id === r.id){ nieuw = null; return alHier(pas, r.naam); }
    if (p) return wissel(p, { id: r.id, key: k, name: r.naam });
    const naam = await online.koppel("VSP-" + r.id + "." + k);
    klaarMet(pas); nieuw = null; sluit(); online.naKoppel(naam); haalStand(); Apparaat.meld(true).catch(() => {});
    if (VIEW === "profiel") Profiel.naNaam();
  }
  function alHier(pas, naam){ klaarMet(pas); sluit(); haalStand(); online.syncSoon(); toast(`Je speelt hier al als ${naam}.`); }
  function geen(mail, pas){
    bewijs = { pas, tot: Date.now() + 14 * 60000 };
    const p = online.player();
    toon(kop("Nog geen account bij dit adres") + `
      <p>Bij <b class="inmail">${esc(mail)}</b> hoort nog geen account. Speel je al? Open Vestigia waar je speelt en voeg dit adres toe: Mijn profiel → Inloggen.</p>
      <div class="apkeus">
        ${p ? "" : `<button class="apkeusknop" id="inNieuw" type="button"><b>Ik ben nieuw</b><small>Kies een spelersnaam. Je adres hangt er dan meteen aan.</small></button>`}
        <button class="apkeusknop" id="inCode" type="button"><b>Ik heb een koppelcode</b><small>6 tekens, van het apparaat waar je al speelt.</small></button>
        <button class="apkeusknop" id="inAnder" type="button"><b>Ander adres proberen</b></button></div>`);
    if ($("inNieuw")) $("inNieuw").onclick = () => { sluit(); setTimeout(() => $("welcomeGo").click(), 450); };
    $("inCode").onclick = () => Apparaat.invoer(); $("inAnder").onclick = () => vraagMail("login", mail);
  }
  /* net een naam gekozen, en vlak daarvoor een adres gecontroleerd: meteen aan elkaar */
  async function naNaam(){
    const b = bewijs, p = online.player(); bewijs = null;
    if (!aan || !p) return;
    if (!b) return haalStand();
    let ok = false;
    if (b.tot > Date.now()) try { const r = await roep("mail_koppel", { p_id: p.id, p_key: p.key }, b.pas); if (r && r.ok){ ok = true; zet(K.stand, { id: p.id, mail: r.mail }); } } catch(e){}
    klaarMet(b.pas); teken();
    if (!ok){ haalStand(); setTimeout(() => toast("Je e-mailadres is nog niet toegevoegd. Dat kan opnieuw in Mijn profiel, onder Inloggen.", { duur: 7000 }), 3500); }      // na het welkom
  }

  /* Van account A naar B op dit apparaat. Volgorde: A helemaal op de server, controleren of B echt werkt, dan pas wissen. */
  async function wissel(a, b){
    try { await online.allesOpgeslagen(); } catch(e){ throw new Error("bewaar"); }
    await online.rpc("player_name", { p_id: b.id, p_key: b.key });
    if (typeof Push !== "undefined") await online.rpc("push_uit", { p_id: a.id, p_key: a.key, p_apparaat: Apparaat.nummer() }).catch(() => {});
    /* een half gespeelde dagcasus staat alleen op dit apparaat: bewaren voor als je terugkomt */
    const half = Object.fromEntries(Object.entries(store.get().games || {}).filter(([, g]) => g && g.status === "playing" && ((g.guesses || []).length || (g.revealed || 1) > 1)));
    const v = lees(K.vorige), mee = v && String(v.code).includes(b.id) && v.half || null;
    wisLokaal(["vestigia:tutorial", "vestigia:nav-b", "vestigia:apparaat"], [
      [localStorage, "vestigia:player", JSON.stringify(b)],
      [localStorage, K.vorige, JSON.stringify({ name: a.name, code: "VSP-" + a.id + "." + a.key, op: new Date().toISOString(), schoon: true, half })],
      ...(mee ? [[localStorage, STORE_KEY, JSON.stringify({ v: STORE_V, games: mee })]] : []),
      [sessionStorage, K.toast, `Je speelt hier nu als ${b.name}.`]]);
    location.reload();
    return new Promise(() => {});                        // de pagina gaat weg
  }
  async function terug(){
    const v = vorige(), p = online.player(), m = v && String(v.code).match(/^VSP-([0-9a-f-]{36})\.([0-9a-f]{64})$/i), msg = $("pfTerugMsg"), knop = $("pfTerug");
    if (!m || !p) return;
    knop.disabled = true; msg.textContent = "Even geduld…";
    try { await wissel(p, { id: m[1], key: m[2], name: v.name }); }
    catch(e){ knop.disabled = false;
      if (e.message !== "bewaar" && typeof Account !== "undefined" && Account.onbekend(e)){ zet(K.vorige, null); msg.textContent = `Het account ${v.name} bestaat niet meer.`; }
      else msg.textContent = fout(e, "Dat lukte niet. Probeer het opnieuw."); }
  }
  /* ---------- log andere apparaten uit ---------- */
  async function alleenHier(mail, pas){
    const p = online.player(), k = nieuw || (nieuw = sleutel());
    try { await online.allesOpgeslagen(); } catch(e){ throw new Error("bewaar"); }
    const r = await roep("mail_alleen_hier", { p_id: p.id, p_nieuw: k, p_apparaat: Apparaat.nummer() }, pas);
    if (r && r.reden === "ander"){ vraagMail("alleen"); $("inMsg").textContent = "Dit adres hoort niet bij jouw account."; return; }
    if (!r || !r.ok) throw new Error("fout");
    online.zetSleutel(k); nieuw = null; klaarMet(pas); sluit(); teken(); toast("Alleen dit apparaat is nog ingelogd.");
  }
  /* dit apparaat is elders uitgelogd? Alleen als de server dat bevestigt; een fout wist nooit iets */
  let uitBezig = false;
  async function uitgelogd(p){
    if (uitBezig) return true;
    if (!aan || !p) return false;
    let ja = false; try { ja = (await online.rpc("sleutel_ingetrokken", { p_id: p.id, p_key: p.key })) === true; } catch(e){}
    const nu = online.account();
    if (!ja || !nu || nu.key !== p.key) return false;
    uitBezig = true;
    wisLokaal(["vestigia:apparaat"], [[sessionStorage, K.uit, "1"]]);
    location.reload(); return true;
  }
  const isUit = () => { try { return aan && !!sessionStorage.getItem(K.uit); } catch(e){ return false; } };      // voor het beginscherm (vraagEerst in js/online.js)
  function weghalen(){
    toon(kop("Adres weghalen?") + `<p>Je speelt gewoon verder op al je apparaten. Alleen inloggen met een code uit je mail kan dan niet meer. We wissen het adres meteen.</p>
      <span class="msg" id="inMsg" aria-live="polite"></span>
      <div class="actions"><button class="btn" id="inBlijf" type="button">Laat staan</button><button class="btn line" id="inWeg" type="button">Haal weg</button></div>`);
    $("inBlijf").onclick = sluit;
    $("inWeg").onclick = async () => {
      const p = online.player(), k = $("inWeg"); k.disabled = true;
      try { await online.rpc("mail_los", { p_id: p.id, p_key: p.key }); zet(K.stand, { id: p.id, mail: null }); sluit(); teken(); toast("Je e-mailadres is gewist."); }
      catch(e){ if (k.isConnected){ k.disabled = false; $("inMsg").textContent = fout(e, "Dat lukte niet. Probeer het opnieuw."); } }
    };
  }

  /* ---------- de vraag in de uitslag van de dagcasus ---------- */
  function vraagNu(){
    const s = stand(), dag = todayIndex();
    if (!aan || !s || s.mail || !S || S.mode !== "daily" || S.status === "playing" || S.caseNo - 1 !== dag || lees(K.later) === dag) return false;
    const st = dagStats(store.get()); if (!st || st.played < 3) return false;
    const r = lees(K.vraag) || {};
    if (r.dag === dag) return true;                      // vandaag al geteld: blijft staan bij opnieuw tekenen
    if ((r.n || 0) >= 3 || (r.n && dag - r.dag < 14)) return false;
    zet(K.vraag, { n: (r.n || 0) + 1, dag }); return true;
  }
  const vraag = () => vraagNu() ? `<div class="ut-naam" id="utMail"><p><b>Houd je voortgang veilig.</b> Voeg je e&#8209;mailadres toe, dan log je op elk apparaat in en raak je niets kwijt.</p>
      <div class="inknop"><button class="btn line" type="button" id="utMailGo" aria-haspopup="dialog">Voeg e-mail toe</button><button class="linklike" type="button" id="utMailLater">Later</button></div></div>` : "";
  function bindVraag(){
    if (!$("utMail")) return;
    $("utMailGo").onclick = () => vraagMail("koppel");
    $("utMailLater").onclick = () => { zet(K.later, todayIndex()); vraagWeg(); };
  }
  const vraagWeg = () => { if ($("utMail")) $("utMail").remove(); };

  /* ‘Log in met je e-mail’ op plekken waar je een koppelcode invult */
  const link = (id, voor) => aan ? `${voor || ""}<button class="linklike" id="${id}" type="button">Log in met je e-mail</button>` : "";
  function start(){
    if (!aan) return;
    try { const t = sessionStorage.getItem(K.toast); if (t){ sessionStorage.removeItem(K.toast); toast(t); } } catch(e){}
    if (online.player()) try { sessionStorage.removeItem(K.uit); } catch(e){}
    haalStand();
  }
  return { aan, uitgelogd, isUit, start, sectie, bind, vraag, bindVraag, link, naNaam, mail: { stuur, bevestig, roep, klaarMet, fout, GELDIG }, login: mail => vraagMail("login", mail) };
})();
