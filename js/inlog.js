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
     ertussen, op al je apparaten samen (Tom, 24 december 2026).
   - Een adres staat na 7 dagen vast (30 december 2026). Daarna kan het alleen weg of anders met een code uit de huidige mailbox. In de
     eerste 7 dagen kun je andere apparaten nog niet uitloggen, en melden je andere apparaten dat er een adres bij kwam.
   - Kun je niet meer bij je oude mailbox (31 december 2026)? Dan vraag je met een code uit de nieuwe mailbox een ander adres aan. Na
     7 dagen vervangt het je oude adres. Al je apparaten melden de aanvraag en kunnen hem stoppen.
   - Robotcontrole (rij 317): staat er een ‘captcha’ in config.js, dan gaat er pas een code weg na een controle van Cloudflare Turnstile.
     Bijna niemand ziet die; twijfelt Cloudflare, dan komt er een vakje om aan te tikken. Het script laadt pas als je op ‘Stuur code’ tikt.
     Supabase keurt het bewijs; zonder bewijs verstuurt de server niets, ook niet buiten de app om. */
"use strict";

const Inlog = (() => {
  const CFG = window.VESTIGIA_CONFIG || {}, aan = !!CFG.inloggen && online.enabled, test = !!CFG.test;
  const K = { stand: "vestigia:mailStand", vraag: "vestigia:mailVraag", later: "vestigia:mailLater", uit: "vestigia:inlogUit", nieuw: "vestigia:nieuweSleutel",
    gezien: "vestigia:mailGezien", gevraagd: "vestigia:mailGevraagd" };      // het adres dat je op dít apparaat kent (tijd van koppelen); bewust niet gelijk met je andere apparaten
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
  /* ---------- robotcontrole ---------- */
  const ROBOT = CFG.captcha || "", robotFout = () => Object.assign(new Error("robot"), { robot: true, offline: navigator.onLine === false });
  let laden = null;
  const laadRobot = () => window.turnstile ? Promise.resolve() : laden || (laden = new Promise((ok, nee) => {
    const s = document.createElement("script"), tijd = setTimeout(() => nee(robotFout()), 10000);
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true;
    s.onload = () => { clearTimeout(tijd); window.turnstile ? ok() : nee(robotFout()); };
    s.onerror = () => { clearTimeout(tijd); s.remove(); nee(robotFout()); };
    document.head.appendChild(s);
  }).catch(e => { laden = null; throw e; }));              // volgende keer opnieuw proberen
  /* een bewijs is één keer te gebruiken, dus voor elke code een nieuw */
  async function robot(knop){
    if (!ROBOT) return null;
    await laadRobot();
    let plek = $("inRobot");
    if (!plek && knop && knop.isConnected){ plek = document.createElement("div"); plek.id = "inRobot"; (knop.closest("form, .row2") || knop).after(plek); }      // een ander scherm dat codes vraagt (uitnodigen, rij 190)
    if (!plek) throw robotFout();
    return new Promise((ok, nee) => {
      let id = null, tijd = null;
      const klaar = (f, x) => { clearTimeout(tijd); try { if (id !== null) window.turnstile.remove(id); } catch(e){} plek.hidden = true; f(x); };
      tijd = setTimeout(() => klaar(nee, robotFout()), 20000);
      plek.hidden = false;
      try {
        id = window.turnstile.render(plek, { sitekey: ROBOT, appearance: "interaction-only", size: "flexible", language: "nl", retry: "never",
          theme: document.documentElement.classList.contains("donker") ? "dark" : "light",
          "before-interactive-callback": () => { clearTimeout(tijd); if ($("inMsg")) $("inMsg").textContent = "Tik het vakje hierboven aan, zodat we weten dat je geen robot bent."; },      // de speler is aan zet, dus geen tijdslimiet
          callback: t => klaar(plek.isConnected ? ok : nee, plek.isConnected ? t : robotFout()),      // blad dicht? dan geen mail meer
          "error-callback": () => { klaar(nee, robotFout()); return true; } });
      } catch(e){ klaar(nee, robotFout()); }
    });
  }
  /* geeft in de testversie de code terug, anders niets */
  async function stuur(mail, knop){
    const t = await robot(knop);
    if (test) return online.rpc("test_code_stuur", { p_mail: mail });
    await auth("otp", Object.assign({ email: mail, create_user: true }, t ? { gotrue_meta_security: { captcha_token: t } } : {}));
    return null;
  }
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
  const vast = s => !s.vanaf || new Date(s.vanaf) <= new Date();      // de server beslist; dit bepaalt alleen wat we laten zien
  const bewaar = (id, r) => zet(K.stand, { id, mail: r.mail || null, sinds: r.sinds || null, vanaf: r.vanaf || null, aanvraag: r.aanvraag || null });
  /* eigen: je bewees net op dit apparaat dat je bij de mailbox kunt, dus daar hoeft geen melding over */
  async function haalStand(eigen){
    const p = online.player(); if (!aan || !p) return;
    try { const r = await online.rpc("mail_stand", { p_id: p.id, p_key: p.key }); bewaar(p.id, r); if (eigen === true && r.sinds) zet(K.gezien, r.sinds); }
    catch(e){ return; }                                  // geen internet, of SQL 117 staat er nog niet
    teken();
  }

  /* ---------- Mijn profiel ---------- */
  const dagTekst = d => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "long", timeZone: "Europe/Amsterdam" });
  function binnen(){
    const s = stand();
    return `<h3 id="pfMailH">Inloggen</h3>
      ${!s ? `<p class="fine">Deze gegevens laden zodra je internet hebt.</p>`
        : s.mail ? `<p>Je logt in met <b class="inmail">${esc(s.mail)}</b>.</p>
          ${s.aanvraag ? `<p>Vanaf ${dagTekst(s.aanvraag.vanaf)} log je in met <b class="inmail">${esc(s.aanvraag.mail)}</b>. <button class="linklike" id="pfStop" type="button">Trek aanvraag in</button></p>` : ""}
          <p class="fine">Op een ander apparaat kies je ‘Log in met je e-mail’. Je krijgt dan een code in je mail.</p>
          <div class="actions"><button class="btn line" id="pfMail" type="button" aria-haspopup="dialog">Ander adres</button><button class="linklike" id="pfMailWeg" type="button" aria-haspopup="dialog">Adres weghalen</button></div>
          <p class="fine">Telefoon kwijt, of kent iemand je spelerscode? ${vast(s) ? `<button class="linklike" id="pfAlleen" type="button" aria-haspopup="dialog">Log andere apparaten uit</button>` : `Andere apparaten uitloggen kan vanaf ${dagTekst(s.vanaf)}.`}</p>`
        : `<p class="fine">Voeg je e-mailadres toe. Dan log je op elk apparaat in met een code uit je mail en raak je je voortgang niet kwijt.</p>
          <div class="actions"><button class="btn" id="pfMail" type="button" aria-haspopup="dialog">E-mailadres toevoegen</button></div>`}`;
  }
  const sectie = () => aan ? `<section class="pfsec" id="pfMailSec" aria-labelledby="pfMailH">${binnen()}</section>` : "";
  function bind(){
    if (!aan) return;
    if (!stand()) haalStand();                             // net een ander account op dit apparaat
    if ($("pfMail")) $("pfMail").onclick = () => { const s = stand(); vraagMail(s && s.mail && vast(s) ? "wissel" : "koppel"); };
    if ($("pfMailWeg")) $("pfMailWeg").onclick = weghalen;
    if ($("pfStop")) $("pfStop").onclick = async () => {
      const k = $("pfStop"); k.disabled = true;
      try { await stopAanvraag(); toast("Je aanvraag is ingetrokken. Je adres blijft zoals het was."); }
      catch(e){ if (k.isConnected) k.disabled = false; toast(fout(e, "Dat lukte niet. Probeer het opnieuw.")); }
    };
    if ($("pfAlleen")) $("pfAlleen").onclick = () => vraagMail("alleen");
  }
  function teken(){ if ($("pfMailSec")){ $("pfMailSec").innerHTML = binnen(); bind(); } }

  /* ---------- het blad: adres, code, klaar ---------- */
  const kop = (titel, caps) => Apparaat.kop(titel, caps || "Inloggen"), toon = html => Apparaat.toon(html), sluit = () => Apparaat.sluit();
  const BEWAAR = "Je laatste spellen konden nog niet worden opgeslagen. Controleer je internet en probeer het zo opnieuw; er is niets veranderd.";
  const fout = (e, wat) => e && e.message === "bewaar" ? BEWAAR : e && e.uitleg ? e.uitleg : e && e.offline ? "Daar is internet voor nodig." : e && (e.robot || e.status === 400 && /captcha/i.test(e.message)) ? "We konden niet controleren dat je geen robot bent. Probeer het opnieuw. Lukt het weer niet, zet dan je adblocker of VPN even uit." : e && e.status === 429 ? "Er zijn net te veel codes gevraagd. Wacht een paar minuten en probeer het opnieuw."
    : e && e.status === 404 ? "Dat kan nu nog niet. Probeer het later opnieuw." : wat;
  const GELDIG = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
  let bewijs = null;                                     // { pas, tot }: net gecontroleerd, maar er was nog geen account

  /* doel: "koppel" = adres aan dit account hangen, "login" = hier verder spelen als het account bij dit adres,
     "aanvraag" = een ander adres, zonder de oude mailbox, na 7 dagen; "alleen" = alle andere apparaten uitloggen, "wissel" en "weg" = eerst een code uit de huidige mailbox, dan een ander adres of geen */
  const TITEL = { koppel: "Je e-mailadres", login: "Log in met je e-mail", alleen: "Log andere apparaten uit", wissel: "Eerst je huidige adres", weg: "Adres weghalen?", aanvraag: "Ander adres aanvragen" };
  const HUIDIG = ["alleen", "wissel", "weg"];            // hier vul je het adres in dat al bij je account hoort
  const huidig = () => { const s = stand(); return s && s.mail ? ` (<b class="inmail">${esc(s.mail)}</b>)` : ""; };
  const losseVoortgang = () => !online.player() && (!!online.koppeling() || Object.keys(store.get().dex || {}).length > 0);
  function vraagMail(doel, mail){
    const koppel = doel === "koppel";
    toon(kop(TITEL[doel]) + `
      <p>${koppel ? "We sturen je een code om te controleren of het adres van jou is. Kies een adres waar je bij blijft kunnen, liever niet je werkmail."
        : doel === "wissel" ? `Je krijgt eerst een code op je huidige adres${huidig()}. Daarna vul je je nieuwe adres in. Zo kan niemand anders je adres veranderen.`
        : doel === "aanvraag" ? `Vul je nieuwe adres in. We sturen daar een code heen. Na 7 dagen vervangt het je oude adres${huidig()}.`
        : doel === "weg" ? `We sturen een code naar je huidige adres${huidig()}. Daarna wissen we het meteen. Je speelt gewoon verder op al je apparaten, maar inloggen met een code uit je mail kan dan niet meer.`
        : doel === "alleen" ? "Alleen dit apparaat blijft ingelogd. Je oude spelerscode en koppelcodes werken daarna niet meer. Op je andere apparaten log je opnieuw in met een code uit je mail."
        : "Vul het adres in dat je in Mijn profiel hebt toegevoegd. Je krijgt een code in je mail."}</p>
      ${doel === "alleen" ? `<p class="fine">Speelde je op een ander apparaat zonder internet? Open Vestigia daar eerst met internet, anders gaan die laatste spellen verloren.</p>` : ""}
      ${doel === "login" && losseVoortgang() ? `<p class="fine">Wat je hier zonder naam speelde, komt bij het account waarop je inlogt.</p>` : ""}
      ${test ? `<div class="aplet"><b>Testversie:</b> ${HUIDIG.includes(doel) ? "vul het adres in waarmee je testspeler inlogt en tik op ‘Stuur code’. De code staat dan op het volgende scherm." : koppel || doel === "aanvraag" ? "vul een verzonnen adres in, bijvoorbeeld test@test.nl, en tik op ‘Stuur code’. De code staat dan op het volgende scherm." : "vul het adres in dat je eerst bij je testspeler hebt toegevoegd (Mijn profiel → Inloggen) en tik op ‘Stuur code’. De code staat dan op het volgende scherm."}</div>` : ""}
      <form id="inForm" novalidate><label class="flab" for="inMail">${doel === "wissel" || doel === "weg" ? "Je huidige e-mailadres" : doel === "aanvraag" ? "Je nieuwe e-mailadres" : "E-mailadres"}</label>
        <div class="row2"><input id="inMail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" value="${esc(mail || "")}"><button class="btn" id="inStuur" type="submit">Stuur code</button></div></form>
      <div id="inRobot" hidden></div>
      <span class="msg" id="inMsg" aria-live="polite"></span>
      <p class="fine">${doel === "alleen" ? "Ter controle vragen we om het adres waarmee je inlogt." : doel === "aanvraag" ? "Al je apparaten krijgen een melding en kunnen de aanvraag stoppen. Zo kan niemand dit ongemerkt doen."
        : doel === "wissel" ? `Kun je niet meer bij dit adres? <button class="linklike" id="inKwijt" type="button">Vraag een ander adres aan</button>` : doel === "weg" ? "Kun je niet meer bij dit adres? Kies dan in Mijn profiel ‘Ander adres’." : koppel ? "We gebruiken je adres alleen om je te laten inloggen. Andere spelers zien het niet." : `Nog geen adres toegevoegd? Gebruik dan een koppelcode van je andere apparaat. <button class="linklike" id="inCode" type="button">Ik heb een koppelcode</button>`}</p>`);
    if ($("inCode")) $("inCode").onclick = () => Apparaat.invoer();
    if ($("inKwijt")) $("inKwijt").onclick = () => vraagMail("aanvraag");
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
        <div class="row2"><input id="inCijfers" class="apin" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123 456"><button class="btn" id="inGo" type="submit">${{ koppel: "Voeg toe", alleen: "Log uit", wissel: "Verder", weg: "Haal weg", aanvraag: "Vraag aan" }[doel] || "Log in"}</button></div></form>
      <div id="inRobot" hidden></div>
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
        else await (doel === "koppel" ? hang(mail, pas) : doel === "alleen" ? alleenHier(mail, pas) : doel === "wissel" ? magWisselen(pas) : doel === "weg" ? los(pas) : doel === "aanvraag" ? vraagAan(mail, pas) : log(mail, pas));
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

  /* een vast adres veranderen: het bewijs van de huidige mailbox geldt een kwartier en staat alleen in het geheugen */
  let vrij = null;                                       // { id, k, tot }
  const eerstOud = doel => { haalStand(); vraagMail(doel); $("inMsg").textContent = "Voor je account is eerst een code uit je huidige mailbox nodig."; };
  const anderAdres = doel => { vraagMail(doel); $("inMsg").textContent = "Dit adres hoort niet bij jouw account."; };
  async function magWisselen(pas){
    const p = online.player(), k = sleutel(), r = await roep("mail_vrij", { p_id: p.id, p_bewijs: k }, pas);
    klaarMet(pas);
    if (r && r.reden === "ander") return anderAdres("wissel");
    if (!r || !r.ok) throw new Error("fout");
    vrij = { id: p.id, k, tot: Date.now() + 14 * 60000 }; vraagMail("koppel");
  }
  /* de oude mailbox kwijt: het nieuwe adres gaat na 7 dagen in (mail_aanvraag). Het tijdstip van ingaan is ook het merkteken voor meldingen */
  async function vraagAan(mail, pas){
    const p = online.player(), r = await roep("mail_aanvraag", { p_id: p.id, p_key: p.key }, pas);
    if (r && r.reden === "direct") return hang(mail, pas);
    if (r && r.reden === "bezet") return kies(mail, pas, r, "aanvraag");
    klaarMet(pas);
    if (r && r.reden === "zelfde"){ vraagMail("aanvraag"); $("inMsg").textContent = "Dit is je huidige adres. Vul je nieuwe adres in."; return; }
    if (!r || !r.ok) throw new Error("fout");
    zet(K.gevraagd, r.vanaf); sluit(); haalStand(); toast(`Aangevraagd. Je nieuwe adres gaat in op ${dagTekst(r.vanaf)}.`, { duur: 6000 });
  }
  /* 'geen' = al gestopt of net ingegaan; de stand laat zien welke van de twee */
  async function stopAanvraag(){
    const p = online.player(), r = await online.rpc("mail_aanvraag_weg", { p_id: p.id, p_key: p.key });
    await haalStand();
    if (!r || !(r.ok || r.reden === "geen")) throw new Error("fout");
  }
  /* het adres aan dit account hangen */
  async function hang(mail, pas){
    const p = online.player(); if (!p) return log(mail, pas);
    const oud = vrij && vrij.id === p.id && vrij.tot > Date.now() ? vrij.k : null;
    const r = await roep("mail_koppel", { p_id: p.id, p_key: p.key, p_oud: oud }, pas);
    if (r && r.reden === "oud"){ klaarMet(pas); return eerstOud("wissel"); }
    if (r && r.ok){ vrij = null; klaarMet(pas); bewaar(p.id, r); zet(K.gezien, r.sinds || null); sluit(); teken(); vraagWeg(); toast("Gelukt. Je kunt nu op elk apparaat inloggen met een code uit je mail."); return; }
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
    $("inHoud").onclick = () => koppelen ? vraagMail(koppelen === true ? "koppel" : koppelen) : (klaarMet(pas), sluit());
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
    if (p) return online.wissel({ id: r.id, key: k }, r.sinds ? [[localStorage, K.gezien, JSON.stringify(r.sinds)]] : []);      // js/online.js: eerst alles opslaan, dan schoon verder
    const naam = await online.koppel("VSP-" + r.id + "." + k);
    klaarMet(pas); nieuw = null; sluit(); online.naKoppel(naam); haalStand(true); Apparaat.meld(true).catch(() => {});
    if (VIEW === "profiel") Profiel.naNaam();
  }
  function alHier(pas, naam){ klaarMet(pas); sluit(); haalStand(true); online.syncSoon(); toast(`Je speelt hier al als ${naam}.`); }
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
    if (b.tot > Date.now()) try { const r = await roep("mail_koppel", { p_id: p.id, p_key: p.key }, b.pas); if (r && r.ok){ ok = true; bewaar(p.id, r); zet(K.gezien, r.sinds || null); } } catch(e){}
    klaarMet(b.pas); teken();
    if (!ok){ haalStand(); setTimeout(() => toast("Je e-mailadres is nog niet toegevoegd. Dat kan opnieuw in Mijn profiel, onder Inloggen.", { duur: 7000 }), 3500); }      // na het welkom
  }

  /* ---------- log andere apparaten uit ---------- */
  /* De nieuwe sleutel staat al op dit apparaat vóór het verzoek weggaat. Raakt het antwoord kwijt, dan kent de server alleen de nieuwe
     en zou dit apparaat zichzelf uitloggen; nieuweToe() probeert hem dan. Geeft true als hij werkt, false als de server hem niet kent,
     en een fout als dat niet te zeggen is (geen internet). */
  let alleenBezig = false;
  async function nieuweToe(){
    const p = online.player(), n = lees(K.nieuw);
    if (!aan || !p || !n || n.id !== p.id) return false;
    if (n.key !== p.key){
      try { await online.rpc("player_name", { p_id: n.id, p_key: n.key }); }
      catch(e){ if (Account.onbekend(e)) return false; throw e; }
      if ((online.player() || {}).id !== n.id) return false;
      online.zetSleutel(n.key);
    }
    zet(K.nieuw, null); return true;
  }
  async function alleenHier(mail, pas){
    try { await online.allesOpgeslagen(); } catch(e){ throw new Error("bewaar"); }
    const p = online.player(), w = lees(K.nieuw), k = w && w.id === p.id ? w.key : sleutel();
    zet(K.nieuw, { id: p.id, key: k }); alleenBezig = true;
    let r;
    try { r = await roep("mail_alleen_hier", { p_id: p.id, p_nieuw: k, p_apparaat: Apparaat.nummer() }, pas); }
    catch(e){ if (!(await nieuweToe().catch(() => false))) throw e; r = { ok: true }; }
    finally { alleenBezig = false; }
    if (r && r.reden === "ander") return anderAdres("alleen");
    if (r && r.reden === "wacht"){ zet(K.nieuw, null); klaarMet(pas); haalStand(); sluit(); toast(`Andere apparaten uitloggen kan vanaf ${dagTekst(r.vanaf)}.`, { duur: 6000 }); return; }
    if (!r || !r.ok) throw new Error("fout");
    online.zetSleutel(k); zet(K.nieuw, null); klaarMet(pas); sluit(); teken(); toast("Alleen dit apparaat is nog ingelogd.");
  }
  /* dit apparaat is elders uitgelogd? Alleen als de server dat bevestigt; een fout wist nooit iets */
  let uitBezig = false;
  async function uitgelogd(p){
    if (uitBezig) return true;
    if (!aan || !p) return false;
    if (alleenBezig) return true;                        // ons eigen verzoek is onderweg: niets wissen
    try { if (await nieuweToe()) return true; } catch(e){ return false; }
    let ja = false; try { ja = (await online.rpc("sleutel_ingetrokken", { p_id: p.id, p_key: p.key })) === true; } catch(e){}
    const nu = online.account();
    if (!ja || !nu || nu.key !== p.key) return false;
    uitBezig = true;
    wisLokaal(["vestigia:apparaat"], [[sessionStorage, K.uit, "1"], ...online.houdVorige(p.id)]);      // wie hier eerder speelde, kan terug; deze speler niet
    location.reload(); return true;
  }
  const isUit = () => { try { return aan && !!sessionStorage.getItem(K.uit); } catch(e){ return false; } };      // voor het beginscherm (vraagEerst in js/online.js)
  /* adres weghalen. In de eerste 7 dagen kan dat zonder code, daarna met een code uit die mailbox (pas) */
  async function los(pas, stil){
    const p = online.player(), r = pas ? await roep("mail_los", { p_id: p.id, p_key: p.key }, pas) : await online.rpc("mail_los", { p_id: p.id, p_key: p.key });
    if (r && r.reden === "oud"){ if (!pas) return eerstOud("weg"); klaarMet(pas); return anderAdres("weg"); }
    if (!r || !r.ok) throw new Error("fout");
    klaarMet(pas); bewaar(p.id, {}); sluit(); teken(); if (!stil) toast("Je e-mailadres is gewist."); return true;
  }
  function weghalen(){
    const s = stand(); if (s && s.mail && vast(s)) return vraagMail("weg");
    toon(kop("Adres weghalen?") + `<p>Je speelt gewoon verder op al je apparaten. Alleen inloggen met een code uit je mail kan dan niet meer. We wissen het adres meteen.</p>
      <span class="msg" id="inMsg" aria-live="polite"></span>
      <div class="actions"><button class="btn" id="inBlijf" type="button">Laat staan</button><button class="btn line" id="inWeg" type="button">Haal weg</button></div>`);
    $("inBlijf").onclick = sluit;
    $("inWeg").onclick = () => probeer($("inWeg"), () => los());
  }
  async function probeer(k, f){
    k.disabled = true;
    try { return await f(); }
    catch(e){ if (k.isConnected){ k.disabled = false; $("inMsg").textContent = fout(e, "Dat lukte niet. Probeer het opnieuw."); } }
  }

  /* ---------- er kwam een adres bij, maar niet via dit apparaat ----------
     Komt terug tot je kiest. Was jij het niet, dan kent iemand je spelerscode: dan gaat dat adres weg en zet je je eigen adres erop. */
  async function kanMelden(){
    if (!aan || !online.player()) return false;
    await haalStand();
    const s = stand(); return !!(s && s.mail && (nieuweAanvraag(s) || !vast(s) && lees(K.gezien) !== s.sinds && lees(K.gevraagd) !== s.sinds));
  }
  const nieuweAanvraag = s => !!s.aanvraag && lees(K.gevraagd) !== s.aanvraag.vanaf;
  function meldAanvraag(s){
    toon(kop("Ander e-mailadres aangevraagd") + `<p>Op ${dagTekst(s.aanvraag.vanaf)} vervangt <b class="inmail">${esc(s.aanvraag.mail)}</b> je huidige adres${huidig()}. Was jij dat?</p>
      <span class="msg" id="inMsg" aria-live="polite"></span>
      <div class="actions"><button class="btn" id="inJa" type="button">Ja, dat was ik</button><button class="btn line" id="inNee" type="button">Nee, houd het tegen</button></div>`);
    $("inJa").onclick = () => { zet(K.gevraagd, s.aanvraag.vanaf); sluit(); };
    $("inNee").onclick = () => probeer($("inNee"), async () => {
      await stopAanvraag();
      const n = stand(); if (n && n.sinds === s.aanvraag.vanaf) return meldAdres();      // net ingegaan: dan dat adres weghalen
      toon(kop("De aanvraag is gestopt") + `<p>Iemand anders kent waarschijnlijk je spelerscode. Log nu je andere apparaten uit, dan werkt die code niet meer. Je krijgt daarvoor een code op je eigen adres${huidig()}.</p>
        <div class="actions"><button class="btn" id="inUit" type="button">Log andere apparaten uit</button><button class="btn line" id="inLater" type="button">Later</button></div>`);
      $("inUit").onclick = () => vraagMail("alleen"); $("inLater").onclick = sluit;
    });
  }
  function meldAdres(){
    const s = stand(); if (nieuweAanvraag(s)) return meldAanvraag(s);
    toon(kop("E-mailadres toegevoegd") + `<p>Op een ander apparaat is <b class="inmail">${esc(s.mail)}</b> aan je account toegevoegd. Wie bij dat adres kan, kan als jou inloggen. Was jij dat?</p>
      <span class="msg" id="inMsg" aria-live="polite"></span>
      <div class="actions"><button class="btn" id="inJa" type="button">Ja, dat was ik</button><button class="btn line" id="inNee" type="button">Nee, haal het weg</button></div>`);
    $("inJa").onclick = () => { zet(K.gezien, s.sinds); sluit(); };
    $("inNee").onclick = () => probeer($("inNee"), async () => {
      if (await los(null, true)) toon(kop("Het adres is weg") + `<p>Iemand anders kent waarschijnlijk je spelerscode. Voeg nu je eigen e-mailadres toe. Na 7 dagen kun je dan in Mijn profiel alle andere apparaten uitloggen.</p>
        <div class="actions"><button class="btn" id="inEigen" type="button">Voeg mijn adres toe</button><button class="btn line" id="inLater" type="button">Later</button></div>`);
      if ($("inEigen")){ $("inEigen").onclick = () => vraagMail("koppel"); $("inLater").onclick = sluit; }
    });
  }
  if (aan) Wachtrij.voeg({ id: "mailadres", prio: 0.86, kan: kanMelden, toon: meldAdres });      // vóór al het andere, behalve de Wrapped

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
    if (online.player()) try { sessionStorage.removeItem(K.uit); } catch(e){}
    haalStand();
  }
  return { aan, uitgelogd, nieuweToe, isUit, start, sectie, bind, vraag, bindVraag, link, naNaam, mail: { stuur, bevestig, roep, klaarMet, fout, GELDIG }, login: mail => vraagMail("login", mail) };
})();
