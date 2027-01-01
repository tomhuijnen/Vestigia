/* Vestigia – uitnodigen in een organisatie (rij 190 stap 2, SQL 121)
   - Wie het recht ‘uitnodigen’ heeft, maakt per werkmail een persoonlijke link (tab Leden in Mijn organisatie) en stuurt die zelf door.
     De server bewaart de code niet leesbaar: alleen zolang dit scherm open is kun je hem nog eens delen, daarna maak je een nieuwe.
   - Elk lid kan een collega voordragen met een eigen link. Die speelt meteen als losse speler, bevestigt zijn werkmail met een code
     (js/inlog.js) en komt erbij zodra de manager akkoord is (Tom, 21 en 27 december 2026).
   - Wie de link opent (?uitnodiging=CODE), krijgt één kaart: van wie, welke organisatie, wat anderen zien, en een naam kiezen. Die kaart
     vervangt ‘Speel je al Vestigia?’ en de balk om een naam te kiezen. js/league.js leest de link, omdat hij daar net als ?van= op de
     iPhone meegaat naar het beginscherm. In een app die je al had, komt een link nooit terecht: daar vul je de code in bij Mijn profiel.
   - De ledenlijst laat een werkmail zien of een spelersnaam, nooit samen.
   Voorbeeld: ?uitnodiging=demo (nieuw), met &soort=collega, &al=1 (speelt al), &stand=rustig, &werkt=niet (verlopen). */
"use strict";

const Nodig = (() => {
  const Q = new URLSearchParams(location.search), demo = Q.get("uitnodiging") === "demo";
  const K = { code: "vestigia:uitnodiging", later: "vestigia:uitnodigingLater", wacht: "vestigia:uitnodigingWacht", link: "vestigia:collegaLink", klaar: "vestigia:uitnodigingKlaar" };
  const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
  const zet = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  const aan = demo || Org.aanstaan;
  const p = () => demo ? (Q.get("al") === "1" ? { name: "Veldmuisje" } : nepSpeler) : online.player();
  const kanMail = () => demo || Org.demo || Inlog.aan;
  const mooi = c => c.slice(0, 5) + "-" + c.slice(5);
  const datum = t => new Date(t).toLocaleDateString("nl-NL", { day: "numeric", month: "long", timeZone: "Europe/Amsterdam" });
  let nepSpeler = null, klaarDemo = false, net = false;
  const code = () => demo ? (klaarDemo ? null : "VLEERMU2ZN") : aan ? lees(K.code) : null;
  /* klaar met deze code. We onthouden hem, want in de app op het iPhone-beginscherm staat hij voor altijd in het startadres en zou de
     kaart elke keer terugkomen. gelukt = lid geworden of aanvraag verstuurd: dan telt de link ook in de browser niet meer */
  const wis = gelukt => {
    klaarDemo = true; if (demo) return;
    const c = code(); if (c) zet(K.klaar, [{ c, ok: !!gelukt }].concat((lees(K.klaar) || []).filter(x => x.c !== c)).slice(0, 20));
    zet(K.code, null); zet(K.later, null);
  };
  const weerOpen = () => { const l = lees(K.klaar); if (l && l.some(x => x.ok)) zet(K.klaar, l.map(x => ({ c: x.c, ok: false }))); };
  const args = a => Object.assign({ p_id: (p() || {}).id, p_key: (p() || {}).key }, a);
  const fout = (e, wat) => e && e.offline ? "Daar is internet voor nodig. Probeer het zo nog eens." : e && e.status >= 400 && e.status < 500 && e.status !== 404 && e.message ? e.message : wat;

  async function info(){
    if (demo) return Q.get("werkt") === "niet" ? { ok: false, reden: "verlopen", van: "Dassenburcht" }
      : { ok: true, soort: Q.get("soort") === "collega" ? "collega" : "manager", van: "Dassenburcht", naam: "Adviesbureau De Voorbeek", ranglijst: Q.get("stand") !== "rustig" };
    return online.rpc("organisatie_uitnodiging", { p_code: code() });
  }

  /* ---------- de kaart ---------- */
  let el = null, sluitKaart = null;
  function kaart(html){
    const vervolg = !!el;
    if (!el){ el = document.createElement("div"); el.className = "uitleg welkom nodig"; document.body.appendChild(el); }
    el.innerHTML = `<div class="wk-kaart${vervolg ? " vervolg" : ""}" role="dialog" aria-modal="true" aria-labelledby="ndH">${html}</div>`;
    el.scrollTop = 0;
  }
  const dicht = () => { if (el) el.remove(); el = null; const f = sluitKaart; sluitKaart = null; if (f) f(true); };
  const open = f => new Promise(klaar => { sluitKaart = klaar; f(); });
  const zeg = t => { if ($("ndMsg")) $("ndMsg").textContent = t; };
  const wieZiet = i => `<p class="wk-fijn">${i.ranglijst ? "Je collega’s zien je spelersnaam en je punten." : "Er is geen ranglijst: je collega’s zien je punten niet."}</p>`;
  const REDEN = i => ({ verlopen: "Deze uitnodiging is verlopen.", gebruikt: "Deze uitnodiging is al gebruikt.", onbekend: "Deze uitnodiging werkt niet meer.",
    andere: `Je hoort al bij ${i.nu || "een andere organisatie"}. Ga daar eerst weg: Mijn organisatie → Samen.`, mail: "Deze werkmail hoort al bij een ander account in deze organisatie. Speel je al? Log dan in met dat account.",
    druk: "Er is al een paar keer een aanvraag van je afgewezen. Overleg even met je manager." }[i.reden] || "Dat lukte niet.");
  function werktNiet(i){
    wis();
    const vraag = ["verlopen", "gebruikt", "onbekend"].includes(i.reden);
    kaart(`<h2 id="ndH">${vraag ? "Deze link werkt niet" : "Dit lukt zo niet"}</h2><p>${esc(REDEN(i))}${vraag ? ` Vraag ${i.van ? `<b>${esc(i.van)}</b>` : "degene die hem stuurde"} om een nieuwe.` : ""}</p>
      <p class="wk-fijn">Je kunt gewoon spelen, ook zonder organisatie.</p><button class="btn wk-door" id="ndDoor" type="button">Verder</button>`);
    $("ndDoor").onclick = dicht; $("ndDoor").focus({ preventScroll: true });
  }

  /* nieuw op dit apparaat: naam kiezen op de kaart zelf */
  function nieuwKaart(i){
    kaart(`<h2 id="ndH">${i.van ? `${esc(i.van)} nodigt je uit` : "Je bent uitgenodigd"}</h2>
      <p>Speel Vestigia mee met <b>${esc(i.naam)}</b>: elke dag een beschermde diersoort determineren.</p>${wieZiet(i)}
      <form id="ndForm" novalidate><label class="flab" for="ndNaam">Kies een spelersnaam</label>
        <div class="row2"><input id="ndNaam" maxlength="20" autocomplete="nickname" placeholder="Bijv. Dassenjager"><button class="btn" id="ndMee" type="submit">Doe mee</button></div></form>
      <span class="msg" id="ndMsg" aria-live="polite"></span>
      <div class="ndlinks"><button class="linklike" id="ndAl" type="button">Ik speel al</button><button class="linklike" id="ndZonder" type="button">Speel zonder organisatie</button></div>`);
    $("ndAl").onclick = () => alKaart(i);
    $("ndZonder").onclick = () => { wis(); dicht(); };
    let toch = "";
    $("ndForm").onsubmit = async e => {
      e.preventDefault();
      const naam = $("ndNaam").value.trim().replace(/\s+/g, " "), knop = $("ndMee");
      if (naam.length < 2){ zeg("Kies een naam van minstens 2 tekens."); $("ndNaam").focus(); return; }
      knop.disabled = true; zeg("Even geduld…");
      let r;
      if (demo){ nepSpeler = { name: naam }; r = { ok: true }; }
      else { if (i.van) League.zetVan(i.van); r = await online.meldAan(naam, toch === naam); }
      if (!r.ok){
        if (!knop.isConnected) return;
        knop.disabled = false;
        if (r.reden === "lijkt"){ toch = naam; zeg(`Er speelt al iemand als ${r.naam}. Ben jij dat, kies dan ‘Ik speel al’. Ben je iemand anders, tik dan nog eens op ‘Doe mee’.`); }
        else zeg(r.reden === "bezet" ? "Die naam is al bezet. Speel je al, kies dan ‘Ik speel al’. Kies anders een andere naam." : r.tekst);
        return;
      }
      net = true;
      if (i.soort === "collega" && kanMail()) mailKaart(i, true); else { if (demo) wis(); dicht(); }
    };
    setTimeout(() => { if ($("ndNaam") && matchMedia("(pointer: fine)").matches) $("ndNaam").focus({ preventScroll: true }); }, 60);
  }
  /* al een account, maar niet op dit apparaat (of in de app op het iPhone-beginscherm) */
  const iosSafari = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
  function alKaart(i){
    kaart(`<h2 id="ndH">Je speelt al</h2><p>Haal je account eerst hierheen. Daarna neem je de uitnodiging aan met je eigen naam en voortgang.</p>
      ${iosSafari() && !demo ? `<p class="aplet">Speel je in de app op je beginscherm? Open die en vul bij Mijn profiel → Organisatie deze code in: <b class="ndcode">${mooi(code())}</b></p>` : ""}
      ${kanMail() ? `<button class="btn wk-door" id="ndLogin" type="button">Log in met mijn e-mail</button>` : ""}
      <button class="btn line wk-door" id="ndKoppel" type="button">Ik heb een koppelcode</button>
      <button class="linklike" id="ndTerug" type="button">Terug</button>`);
    const verder = f => () => {
      if (demo) return;
      if (el) el.remove(); el = null; f();
      const pop = $("appPop"), door = sluitKaart; sluitKaart = null;
      /* dicht zonder in te loggen: terug naar de uitnodiging, anders begint iemand die al speelt opnieuw als nieuwe speler */
      const klaar = () => { if (!pop.hidden) return; mo.disconnect(); if (p()) return door(true); sluitKaart = door; alKaart(i); };
      const mo = new MutationObserver(() => { if (pop.hidden) setTimeout(klaar, 400); });
      mo.observe(pop, { attributes: true, attributeFilter: ["hidden"] });
    };
    if ($("ndLogin")) $("ndLogin").onclick = verder(() => Inlog.login());
    $("ndKoppel").onclick = verder(() => Apparaat.invoer());
    $("ndTerug").onclick = () => nieuwKaart(i);
  }

  /* speelt al op dit apparaat */
  function spelerKaart(i){
    const lid = !demo && Org.data(), zelfde = lid && lid.naam === i.naam;
    if (zelfde && i.soort === "collega"){ wis(true); toast(`Je hoort al bij ${i.naam}.`); return dicht(); }
    if (lid && !zelfde) return werktNiet({ reden: "andere", nu: lid.naam });
    kaart(zelfde ? `<h2 id="ndH">Voeg je werkmail toe</h2>
      <p>Je hoort al bij <b>${esc(i.naam)}</b>. Neem je de uitnodiging aan, dan staat in de ledenlijst je werkmail in plaats van je spelersnaam.</p>${wieZiet(i)}`
      : `<h2 id="ndH">${i.van ? `${esc(i.van)} nodigt je uit` : "Je bent uitgenodigd"}</h2>
      <p>Speel mee met <b>${esc(i.naam)}</b>. Je speelt hier als <b>${esc(p().name)}</b> en houdt je naam, platen en eikels.</p>${wieZiet(i)}`);
    el.firstElementChild.insertAdjacentHTML("beforeend", `<span class="msg" id="ndMsg" aria-live="polite"></span>
      <button class="btn wk-door" id="ndJa" type="button">${zelfde ? "Neem aan" : "Doe mee"}</button><button class="linklike" id="ndNee" type="button">Nee, bedankt</button>`);
    $("ndNee").onclick = () => { wis(); dicht(); };
    $("ndJa").onclick = async () => {
      if (i.soort === "collega"){ if (kanMail()) mailKaart(i); return; }
      const k = $("ndJa"); k.disabled = true; zeg("Even geduld…");
      try { const r = await neemAan(); if (!r.ok) return werktNiet(r); dicht(); toast(zelfde ? "Je werkmail is toegevoegd." : `Je hoort nu bij ${i.naam}.`); }
      catch(e){ if (k.isConnected){ k.disabled = false; zeg(fout(e, "Dat lukte niet. Probeer het zo nog eens.")); } }
    };
    $("ndJa").focus({ preventScroll: true });
  }
  async function neemAan(){
    if (demo){ wis(); return { ok: true }; }
    const r = await online.rpc("organisatie_aannemen", args({ p_code: code() }));
    if (r && r.ok){ wis(true); zet(K.wacht, null); Org.zetData(r.org); }
    return r || { ok: false };
  }

  /* voorgedragen door een collega: werkmail bevestigen, dan wacht de aanvraag op de manager */
  function mailKaart(i, nieuw, mail, afronden){      // afronden: na ‘Later’ terug via Mijn profiel, dan mag je ook nog nee zeggen
    kaart(`<h2 id="ndH">Nog één stap: je werkmail</h2>
      <p>Daarmee kan de manager van <b>${esc(i.naam)}</b> je aanvraag goedkeuren. We sturen er een code heen om het adres te controleren.</p>
      <form id="ndForm" novalidate><label class="flab" for="ndMail">Werkmail</label>
        <div class="row2 ndmail"><input id="ndMail" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" value="${esc(mail || "")}"><button class="btn" id="ndStuur" type="submit">Stuur code</button></div></form>
      <span class="msg" id="ndMsg" aria-live="polite"></span>
      <div class="ndlinks"><button class="linklike" id="ndLater" type="button">Later</button>${afronden ? `<button class="linklike" id="ndNiet2" type="button">Nee, bedankt</button>` : ""}</div>`);
    if (afronden) $("ndNiet2").onclick = () => { wis(); dicht(); teken(); };
    $("ndLater").onclick = () => { if (demo) wis(); else zet(K.later, { naam: i.naam }); dicht(); toast("Je speelt nu zonder organisatie. Afronden kan in Mijn profiel."); };
    $("ndForm").onsubmit = async e => {
      e.preventDefault();
      const m = $("ndMail").value.trim().toLowerCase(), k = $("ndStuur");
      if (!Inlog.mail.GELDIG.test(m)){ zeg("Vul een geldig e-mailadres in, bijvoorbeeld naam@bedrijf.nl."); $("ndMail").focus(); return; }
      k.disabled = true; zeg("Even geduld…");
      try { const c = demo ? "123456" : await Inlog.mail.stuur(m, k); if (k.isConnected) codeKaart(i, nieuw, m, c, afronden); }
      catch(x){ if (k.isConnected){ k.disabled = false; zeg(Inlog.mail.fout(x, "De code versturen lukte niet. Probeer het opnieuw.")); } }
    };
    setTimeout(() => { if ($("ndMail")) $("ndMail").focus({ preventScroll: true }); }, 60);
  }
  function codeKaart(i, nieuw, mail, testcode, afronden){
    kaart(`<h2 id="ndH">Vul je code in</h2>
      <p>${testcode ? "In de echte app gaat er nu een code van 6 cijfers naar" : "We stuurden een code van 6 cijfers naar"} <b class="inmail">${esc(mail)}</b>.</p>
      ${testcode ? `<p class="aplet"><b>Testversie, geen mail.</b> Je code is <b>${esc(testcode)}</b>.</p>` : ""}
      <form id="ndForm" novalidate><label class="flab" for="ndCijfers">Code</label>
        <div class="row2"><input id="ndCijfers" class="apin" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="123 456"><button class="btn" id="ndGo" type="submit">Verstuur</button></div></form>
      <span class="msg" id="ndMsg" aria-live="polite"></span>
      <p class="wk-fijn">Geen mail? Kijk ook bij ongewenste e-mail.</p><button class="linklike" id="ndAnder" type="button">Ander adres of nieuwe code</button>`);
    $("ndAnder").onclick = () => mailKaart(i, nieuw, mail, afronden);
    const inp = $("ndCijfers"); let bezig = false, pas = null;      // de code werkt één keer; mislukt de aanvraag daarna, dan proberen we het met hetzelfde bewijs
    const ga = async () => {
      const c = inp.value.replace(/\D/g, ""), k = $("ndGo");
      if (bezig) return;
      if (c.length !== 6) return zeg("De code heeft 6 cijfers.");
      bezig = true; k.disabled = true; zeg("Even geduld…");
      try {
        pas = pas || (demo ? "x" : await Inlog.mail.bevestig(mail, c));
        if (!pas){ if (k.isConnected){ zeg("Deze code klopt niet of is verlopen. Kijk nog eens, of vraag een nieuwe."); inp.select(); } }
        else {
          const r = demo ? { ok: true, stand: "wacht" } : await Inlog.mail.roep("organisatie_vraag_aan", args({ p_code: code() }), pas);
          if (!r || !r.ok){ Inlog.mail.klaarMet(pas); return werktNiet(r || {}); }
          if (!demo) Inlog.mail.klaarMet(pas);
          wis(true);
          if (r.stand === "lid"){ Org.zetData(r.org); dicht(); toast(`Je hoort nu bij ${i.naam}.`); }
          else { if (!demo) zet(K.wacht, { id: p().id, naam: i.naam }); wachtKaart(i, nieuw); teken(); }
        }
      } catch(x){ if (k.isConnected) zeg(x.status === 400 ? x.message : Inlog.mail.fout(x, "Dat lukte niet. Probeer het opnieuw.")); if (x.status === 400) pas = null; }
      bezig = false; if (k.isConnected) k.disabled = false;
    };
    inp.addEventListener("input", () => { const c = inp.value.replace(/\D/g, "").slice(0, 6), nw = c.length > 3 ? c.slice(0, 3) + " " + c.slice(3) : c; if (inp.value !== nw) inp.value = nw; if (c.length === 6) ga(); });
    $("ndForm").onsubmit = e => { e.preventDefault(); ga(); };
    setTimeout(() => { if (inp.isConnected) inp.focus({ preventScroll: true }); }, 60);
  }
  function wachtKaart(i, nieuw){
    kaart(`<h2 id="ndH">Je aanvraag is verstuurd</h2><p>Zodra de manager van <b>${esc(i.naam)}</b> je aanvraag goedkeurt, speel je mee met je collega’s. ${nieuw ? "Je kunt nu al spelen" : "Speel gerust door"}: alles wat je verzamelt, houd je.</p>
      <button class="btn wk-door" id="ndDoor" type="button">${nieuw ? "Begin met spelen" : "Verder"}</button>`);
    $("ndDoor").onclick = dicht; $("ndDoor").focus({ preventScroll: true });
  }

  /* ---------- wanneer komt de kaart? ---------- */
  /* vóór ‘Speel je al Vestigia?’ (js/app.js): iemand zonder naam op dit apparaat. Geeft true als de kaart er was */
  async function eerst(){
    if (!aan || !code() || p() || Apparaat.linkWacht()) return false;
    let i; try { i = await info(); } catch(e){ return false; }              // geen internet: de code blijft bewaard voor de volgende keer
    return open(() => i.ok ? nieuwKaart(i) : werktNiet(i));
  }
  /* na de uitleg, bij Mijn profiel, of na het koppelen: iemand met een naam */
  async function verwerk(zelf){
    if (!aan || !code() || !p() || el || net && !zelf || !zelf && lees(K.later)) return;
    let i; try { i = await info(); } catch(e){ if (zelf) toast("Daar is internet voor nodig."); return; }
    if (!demo) await Org.haal();
    const verder = lees(K.later) && i.soort === "collega" && kanMail() && !Org.data();      // al ‘Doe mee’ gekozen: meteen door naar de werkmail
    return open(() => !i.ok ? werktNiet(i) : verder ? mailKaart(i, false, "", true) : spelerKaart(i));
  }
  /* net een naam gekozen, vóór de eerste uitslag naar de server gaat (js/online.js): de uitnodiging van een manager meteen aannemen */
  async function naNaam(){
    if (!aan || demo || !code() || !p()) return "";
    try {
      const i = await info();
      if (!i.ok || i.soort !== "manager") return "";
      const r = await neemAan(); if (r.ok) return ` Je hoort nu bij ${i.naam}.`;
      wis(); return " " + REDEN(r);
    } catch(e){ return ""; }                                               // blijft bewaard; de kaart komt de volgende keer terug
  }
  /* na wisselen van speler of op een ander apparaat weet dit apparaat niet dat er een aanvraag loopt: één keer per keer openen navragen.
     Alleen ‘wacht’ telt; een besluit van eerder is al gemeld waar je het vroeg */
  let gevraagd = null;
  async function vraagWacht(ik){
    if (gevraagd === ik.id) return; gevraagd = ik.id;
    let r; try { r = await online.rpc("organisatie_aanvraag", { p_id: ik.id, p_key: ik.key }); } catch(e){ gevraagd = null; return; }
    if (!r || r.stand !== "wacht" || lees(K.wacht) || (online.player() || {}).id !== ik.id || Org.data()) return;
    zet(K.wacht, { id: ik.id, naam: r.naam }); teken();
  }
  /* elke keer dat de stand van de organisatie binnenkomt: is er over mijn aanvraag beslist? */
  async function naHaal(d){
    const w = lees(K.wacht), ik = online.player(); if (demo || !ik) return;
    if (!d){ zet(K.link, null); if (!w) weerOpen(); }        // weg uit de organisatie: je oude link is dood, en een nieuwe uitnodiging mag weer
    if (w && w.id !== ik.id){ zet(K.wacht, null); return naHaal(d); }
    if (!w) return d ? undefined : vraagWacht(ik);
    if (d){ zet(K.wacht, null); toast(`Je hoort nu bij ${d.naam}.`); return teken(); }
    let r; try { r = await online.rpc("organisatie_aanvraag", args()); } catch(e){ return; }
    if (r && r.stand === "wacht") return;
    zet(K.wacht, null); weerOpen(); teken();
    if (r && r.stand === "nee") toast(`Je aanvraag bij ${r.naam} is niet goedgekeurd. Je speelt gewoon verder, met alles wat je hebt.`, { duur: 8000 });
  }

  /* ---------- Mijn profiel ---------- */
  function binnen(){
    const w = lees(K.wacht), l = lees(K.later);
    return `<h3 id="pfOrgH">Organisatie</h3>
      ${w ? `<p>Je aanvraag bij <b>${esc(w.naam)}</b> wacht op goedkeuring.</p><div class="actions"><button class="linklike" id="pfOrgIn" type="button">Annuleer aanvraag</button></div>`
        : code() ? `<p>Er staat een uitnodiging${l ? ` van <b>${esc(l.naam)}</b>` : ""} voor je klaar.</p><div class="actions"><button class="btn" id="pfOrgRond" type="button">${l ? "Rond af" : "Bekijk"}</button></div>`
        : `<p class="fine">Kreeg je een uitnodiging van je werk of school en opende die niet in deze app? Vul dan de code uit het bericht in.</p>
          <form class="row2" id="pfOrgForm" novalidate><input id="pfOrgCode" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="14" placeholder="ABCDE-FGHJK" aria-label="Uitnodigingscode"><button class="btn line">Bekijk</button></form>`}
      <span class="msg" id="pfOrgMsg" aria-live="polite"></span>`;
  }
  const sectie = () => aan && !demo && online.player() && !Org.data() ? `<section class="pfsec" id="pfOrgSec" aria-labelledby="pfOrgH">${binnen()}</section>` : "";
  function bind(){
    if ($("pfOrgRond")) $("pfOrgRond").onclick = () => verwerk(true);
    if ($("pfOrgIn")) $("pfOrgIn").onclick = async () => {
      try { await online.rpc("organisatie_aanvraag", args({ p_weg: true })); zet(K.wacht, null); teken(); toast("Je aanvraag is geannuleerd."); } catch(e){ $("pfOrgMsg").textContent = fout(e, "Dat lukte niet. Probeer het zo nog eens."); }
    };
    if ($("pfOrgForm")) $("pfOrgForm").onsubmit = async e => {
      e.preventDefault(); const c = League.uitnodigCode($("pfOrgCode").value), k = e.target.querySelector("button");
      if (!c){ $("pfOrgMsg").textContent = "Een code heeft 10 tekens, bijvoorbeeld ABCDE-FGHJK."; return; }
      if (k.disabled) return; k.disabled = true; $("pfOrgMsg").textContent = "Even geduld…";
      let i = null; try { i = await online.rpc("organisatie_uitnodiging", { p_code: c }); } catch(x){}
      if (!k.isConnected) return;
      k.disabled = false; $("pfOrgMsg").textContent = !i ? "Daar is internet voor nodig. Probeer het zo nog eens." : i.reden === "onbekend" ? "Deze code klopt niet of werkt niet meer. Kijk hem nog eens na." : "";
      if (!i || i.reden === "onbekend") return $("pfOrgCode").focus();
      zet(K.code, c); zet(K.later, null); verwerk(true).then(teken);
    };
  }
  function teken(){ const s = $("pfOrgSec"); if (!s) return; if (Org.data()) return s.remove(); s.innerHTML = binnen(); bind(); }

  /* ---------- een collega voordragen (elk lid) ---------- */
  async function collega(){
    const d = Org.data(); if (!d) return;
    const pop = $("leaguePop"), ik = Org.demo ? { id: "demo" } : online.player();
    $("leaguePopBody").innerHTML = `<div class="top"><h2 id="leaguePopH">Collega uitnodigen</h2><button class="iconbtn" id="lpX" aria-label="Sluiten"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></div>
      <p>Je collega kan meteen spelen. Hij of zij bevestigt de werkmail en komt bij ${esc(d.naam)} zodra je manager het goedkeurt.</p>
      <p class="fine">Je krijgt de gewone eikels voor uitnodigen, ook als je manager nee zegt.</p>
      <div class="actions" id="ndDeel"><span class="msg" id="lpMsg" aria-live="polite">Link maken…</span></div>`;
    pop.hidden = false; $("lpX").onclick = () => { pop.hidden = true; }; $("lpX").focus({ preventScroll: true });
    try {
      let l = lees(K.link);
      if (!l || l.id !== ik.id || l.org !== d.naam || Date.parse(l.tot) < Date.now() + 2 * 864e5){
        l = Object.assign({ id: ik.id, org: d.naam }, await Org.rpc("organisatie_collega_link")); if (!Org.demo) zet(K.link, l);
      }
      if (!$("ndDeel")) return;
      const u = { text: `Speel mee met ons bij ${d.naam} in Vestigia: elke dag een beschermde soort determineren aan de hand van waarnemingen en sporen.`, url: appLink({ uitnodiging: l.code }) };
      $("ndDeel").innerHTML = `<a class="btn wa" id="ndWa" href="${esc(waLink({ text: u.text, url: "Speel mee: " + u.url }))}" target="_blank" rel="noopener">${WA_IC}WhatsApp</a><button class="btn line" id="ndAndere">${deelAnders()}</button><span class="msg" id="lpMsg" aria-live="polite"></span>`;
      $("ndDeel").insertAdjacentHTML("afterend", `<p class="fine">De link werkt tot en met ${datum(l.tot)}.</p>`);
      $("ndAndere").onclick = () => shareOut(u, $("lpMsg"), $("leaguePopBody"));
    } catch(e){ if ($("lpMsg")) $("lpMsg").textContent = fout(e, "De link maken lukte niet. Probeer het zo nog eens."); }
  }

  /* ---------- tab Leden (recht ‘uitnodigen’) ---------- */
  let lijst = null, codes = {}, concept = "", melding = "", bezig = false;
  const vergeet = () => { lijst = null; codes = {}; concept = ""; melding = ""; };
  async function laad(){ lijst = await Org.rpc("organisatie_ledenlijst"); return lijst; }
  const rij = (kop, onder, knoppen) => `<li><div><b>${esc(kop)}</b>${onder ? `<small>${onder}</small>` : ""}</div>${knoppen ? `<div class="ndknoppen">${knoppen}</div>` : ""}</li>`;
  const kanDelen = () => !!navigator.share && matchMedia("(pointer: coarse)").matches;
  function leden(){
    if (!lijst) return `<p class="rankempty">Ledenlijst laden…</p>`;
    if (lijst.fout) return `<p class="rankempty">${esc(lijst.fout)}</p>`;
    const sec = (kop, html, id) => `<section class="pfsec"${id ? ` id="${id}"` : ""}><h3>${kop}</h3>${html}</section>`, { aanvragen: a, uitgenodigd: u, leden: l } = lijst;
    return (a.length ? sec("Wacht op jou", `<ul class="ndlijst">${a.map(x => rij(x.mail, x.door ? `Voorgedragen door ${esc(x.door)}` : "Voorgedragen door een collega",
          `<button class="btn klein" type="button" data-ja="${x.nr}">Goedkeuren</button><button class="btn line klein" type="button" data-nee="${x.nr}">Afwijzen</button>`)).join("")}</ul>
          <p class="fine">Het adres is gecontroleerd met een code. Wijs je iemand af, dan kan die persoon Vestigia gewoon blijven spelen.</p>`, "ndWacht") : "")
      + sec("Uitnodigen", `<label class="fine" for="ndMails">Werkmail, één adres per regel</label>
          <textarea id="ndMails" rows="3" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="naam@bedrijf.nl">${esc(concept)}</textarea>
          <div class="actions"><button class="btn" type="button" id="ndMaak">Maak uitnodiging</button></div><span class="msg" id="ndLMsg" aria-live="polite">${esc(melding)}</span>
          <p class="fine">Je krijgt per persoon een link, die je zelf doorstuurt. Hij werkt één keer en is 7 dagen geldig.</p>`, "ndNieuw")
      + (u.length ? sec(`Uitgenodigd (${u.length})`, `<ul class="ndlijst">${u.slice().sort((x, y) => !!codes[y.mail] - !!codes[x.mail]).map(x => rij(x.mail, x.verlopen ? "Verlopen" : `Geldig tot en met ${datum(x.tot)}`,
          (codes[x.mail] ? `<a class="btn klein" href="${esc(mailto(x.mail))}">Open mail</a><button class="btn line klein" type="button" data-deel="${esc(x.mail)}">${kanDelen() ? "Deel" : "Kopieer"}</button>` : `<button class="btn line klein" type="button" data-opnieuw="${esc(x.mail)}">Nieuwe link</button>`)
          + `<button class="linklike" type="button" data-intrek="${x.nr}" aria-label="Annuleer de uitnodiging van ${esc(x.mail)}">Annuleer</button>`)).join("")}</ul>
          <p class="fine">Een nieuwe link maakt de vorige ongeldig.</p>`, "ndOpen") : "")
      + sec(`Leden (${l.length})`, `<ul class="ndlijst">${l.map(x => rij(x.mail || x.naam, [x.jij && "Jij", (x.rechten || []).includes("instellingen") ? "Manager" : (x.rechten || []).includes("uitnodigen") && "Mag uitnodigen"].filter(Boolean).join(" · "),
          x.weg ? `<button class="linklike" type="button" data-weg="${x.nr}" aria-label="Verwijder ${esc(x.mail || x.naam)}">Verwijder</button>` : "")).join("")}</ul>
          <p class="fine">Wie via een uitnodiging kwam, staat er met de werkmail. Wie er al was, met de spelersnaam.</p>`, "ndLeden");
  }
  function bericht(mail){
    const c = codes[mail], org = Org.data().naam;
    return { url: appLink({ uitnodiging: c.code }), tekst: `Hoi,\n\nBij ${org} spelen we Vestigia: elke dag een beschermde diersoort determineren aan de hand van waarnemingen en sporen. Doe je mee?`,
      onder: `De link is persoonlijk, werkt één keer en is geldig tot en met ${datum(c.tot)}. Speel je Vestigia al? Dan houd je je naam en voortgang.\n\nOpent de link niet in je app? Vul dan deze code in bij Mijn profiel: ${mooi(c.code)}` };
  }
  const mailto = mail => { const b = bericht(mail); return `mailto:${encodeURIComponent(mail)}?subject=${encodeURIComponent("Speel je mee met Vestigia?")}&body=${encodeURIComponent(`${b.tekst}\n\n${b.url}\n\n${b.onder}\n`)}`; };
  function bindLeden(opnieuw){
    if (!$("ndMails")) return;
    const doe = async (f, klaar) => {
      if (bezig) return; bezig = true;
      try { const r = await f(); melding = ""; if (klaar) klaar(r); }
      catch(e){ melding = ""; toast(fout(e, "Dat lukte niet. Probeer het zo nog eens.")); }
      finally { bezig = false; opnieuw(); }
    };
    const bij = r => { lijst = r; Org.telAanvragen(r.aanvragen.length); };
    const alle = (attr, f) => $("orgBody").querySelectorAll(`[data-${attr}]`).forEach(b => b.onclick = () => f(b.dataset[attr], b));
    $("ndMails").oninput = e => { concept = e.target.value; };
    const maak = mails => doe(async () => {
      const r = await Org.rpc("organisatie_nodig_uit", { p_mails: mails }); r.filter(x => x.code).forEach(x => { codes[x.mail] = x; });
      await laad(); return r;
    }, r => {
      const mis = r.filter(x => !x.code), goed = r.length - mis.length, R = { ongeldig: "is geen geldig adres", lid: "is al lid", aanvraag: "staat hierboven al te wachten" };
      concept = mis.filter(x => x.reden === "ongeldig").map(x => x.mail).join("\n");
      melding = [goed && `${goed === 1 ? "Je uitnodiging staat" : `${goed} uitnodigingen staan`} hieronder klaar om te versturen.`, ...mis.map(x => `${x.mail} ${R[x.reden]}.`)].filter(Boolean).join(" ");
    });
    $("ndMaak").onclick = () => {
      const stukken = concept.split(/[\s,;]+/).map(x => x.replace(/^<|>$/g, "")).filter(Boolean), met = stukken.filter(x => x.includes("@"));
      const mails = met.length ? met : stukken;                           // geplakt uit Outlook: Jan Jansen <jan@bedrijf.nl>; de namen tellen niet
      if (!mails.length){ $("ndLMsg").textContent = "Vul eerst een werkmail in."; $("ndMails").focus(); return; }
      if (mails.length > 50){ $("ndLMsg").textContent = "Nodig hooguit 50 mensen tegelijk uit."; return; }
      $("ndLMsg").textContent = "Even geduld…"; maak(mails);
    };
    alle("opnieuw", m => maak([m]));
    alle("deel", async (m, b) => {
      const x = bericht(m);
      if (kanDelen()) return navigator.share({ text: `${x.tekst}\n\n${x.url}\n\n${x.onder}` }).catch(() => {});
      try { await navigator.clipboard.writeText(`${x.tekst}\n\n${x.url}\n\n${x.onder}`); toast("Gekopieerd. Plak het in een bericht."); } catch(e){ toast("Kopiëren lukte niet. Gebruik ‘Open mail’."); }
    });
    alle("intrek", nr => doe(() => Org.rpc("organisatie_uitnodiging_weg", { p_nr: +nr }), r => { bij(r); toast("De uitnodiging is geannuleerd."); }));
    const besluit = (nr, ja) => doe(() => Org.rpc("organisatie_besluit", { p_nr: +nr, p_ja: ja }), r => { bij(r);
      toast({ al: "Hierover is al beslist.", andere: "Deze speler hoort intussen bij een andere organisatie.", mail: "Dit adres hoort al bij een ander lid." }[r.uitkomst] || (ja ? "Goedgekeurd. Je collega hoort er nu bij." : `Afgewezen. Deze persoon komt niet bij ${Org.data().naam}.`)); });
    alle("ja", nr => besluit(nr, true)); 
    alle("nee", (nr, b) => { const x = lijst.aanvragen.find(a => String(a.nr) === nr);
      zeker(`${x.mail} afwijzen?`, `<p>Deze persoon komt dan niet bij ${esc(Org.data().naam)}, maar kan Vestigia wel gewoon blijven spelen.</p><p class="fine">Bedenk je je later? Dan kun je dit adres alsnog zelf uitnodigen.</p>`, "Wijs af", () => besluit(nr, false), b); });
    alle("weg", (nr, b) => { const x = lijst.leden.find(l => String(l.nr) === nr);
      zeker(`${x.mail || x.naam} verwijderen?`, `<p>Deze persoon hoort dan niet meer bij ${esc(Org.data().naam)} en ziet jullie ranglijst en focusthema niet meer. Uitnodigingen die deze persoon maakte en die nog openstaan, vervallen ook. Vestigia blijven spelen kan gewoon, met dezelfde naam, platen en eikels.</p>`, "Verwijder",
        () => doe(() => Org.rpc("organisatie_lid_weg", { p_nr: +nr }), r => { bij(r); toast("Verwijderd uit de organisatie."); }), b); });
  }
  /* bevestigen in hetzelfde venster als ‘Toch Rustig’ */
  function zeker(titel, html, knop, door, terug){
    const pop = $("leaguePop"), dichtP = () => { pop.hidden = true; if (terug && terug.isConnected) terug.focus({ preventScroll: true }); };
    $("leaguePopBody").innerHTML = `<div class="top"><h2 id="leaguePopH" class="ndbreek">${esc(titel)}</h2></div>${html}
      <div class="actions"><button class="btn" type="button" id="ndNiet">Annuleer</button><button class="btn line" type="button" id="ndWel">${knop}</button></div>`;
    pop.hidden = false; $("ndNiet").onclick = dichtP; $("ndWel").onclick = () => { dichtP(); door(); }; $("ndNiet").focus({ preventScroll: true });
  }
  function verlaten(terug){
    const d = Org.data();
    zeker(`Weg bij ${d.naam}?`, `<p>Je kunt Vestigia gewoon blijven spelen en houdt je naam, platen en eikels. Je werkmail wissen we meteen.</p>
      <p class="fine">Je staat daarna op de openbare ranglijst, tussen alle spelers van Vestigia. Terugkomen kan alleen met een nieuwe uitnodiging.</p>`, "Ga weg", async () => {
      try { await Org.rpc("organisatie_verlaten"); if (!Org.demo) zet(K.link, null); vergeet(); Org.zetData(null); toast(`Je hoort niet meer bij ${d.naam}.`); }
      catch(e){ toast(fout(e, "Dat lukte niet. Probeer het zo nog eens."), { duur: 7000 }); }
    }, terug);
  }
  async function laadLeden(){
    try { await laad(); Org.telAanvragen(lijst.aanvragen.length); }
    catch(e){ if (!lijst || lijst.fout) lijst = { fout: e && e.offline ? "Geen verbinding. De ledenlijst komt terug zodra je weer internet hebt." : "De ledenlijst laadt nu niet. Probeer het zo nog eens." }; }
  }
  return { aan, eerst, verwerk, naNaam, naHaal, netNieuw: () => net, sectie, bind, collega, kanMail, leden, laadLeden, bindLeden, verlaten, vergeet };
})();
