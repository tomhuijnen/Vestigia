/* Vestigia – je account zelf verwijderen (rij 195, SQL 093 in Vestigia-database).
   Onderaan Mijn profiel. Twee keer bevestigen: eerst lezen wat weggaat en wat blijft, dan je spelersnaam typen.
   De server haalt het account leeg (account_verwijderen); daarna wist de app alles van Vestigia op dit apparaat.
   Je andere apparaten merken het bij het ophalen van je voortgang (elders): alleen als de server bevestigt dat jij je account
   zelf verwijderde, wordt ook daar alles gewist. Een vervallen account of een fout wist nooit iets.
   Het wissen zelf staat in js/kern.js (wisLokaal), omdat het bij het opnieuw laden vóór al het andere moet gebeuren. */
"use strict";

const Account = (() => {
  let el = null, bezig = false, klaar = false;
  const kop = (titel, caps) => `<div class="top"><div><span class="caps">${esc(caps)}</span><h2 id="accH">${esc(titel)}</h2></div>${klaar ? "" : `<button class="iconbtn" id="accX" type="button" aria-label="Sluiten"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button>`}</div>`;
  function toon(html){
    if (!el){
      el = document.createElement("div");
      el.className = "overlay bottom accpop"; el.id = "accPop";
      el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "accH");
      el.innerHTML = `<div class="sheet modesheet apsheet" id="accBody"></div>`;
      el.addEventListener("click", e => { if (e.target === el) sluit(); });
      document.body.appendChild(el);
      document.addEventListener("keydown", toets, true);
    }
    $("accBody").innerHTML = html;
    if ($("accX")) $("accX").onclick = sluit;
  }
  function sluit(){
    if (!el || bezig || klaar) return;
    document.removeEventListener("keydown", toets, true);
    el.remove(); el = null;
    if ($("pfWeg")) $("pfWeg").focus({ preventScroll: true });
  }
  function toets(e){
    if (!el) return;
    if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); sluit(); }
    else if (e.key === "Tab"){
      const f = [...el.querySelectorAll("button:not([disabled]), input")]; if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }

  /* ---------- in Mijn profiel ---------- */
  const sectie = () => `<section class="pfsec" aria-labelledby="pfWegH"><h3 id="pfWegH">Account verwijderen</h3>
      <p class="fine">Stop je met Vestigia? Dan kun je je account en je gegevens hier zelf weghalen.</p>
      <div class="actions"><button class="linklike accweg" id="pfWeg" type="button" aria-haspopup="dialog">Account verwijderen</button></div></section>`;
  function bind(){ if ($("pfWeg")) $("pfWeg").onclick = stap1; }

  /* ---------- de twee stappen ---------- */
  /* ook een koppeling zonder spelersnaam (een verborgen account) kan weg; die heeft geen naam om te typen */
  function stap1(){
    const p = online.account(); if (!p) return;
    toon(kop("Account verwijderen", "Mijn profiel") + `
      <p>Je account${p.name ? ` <b>${esc(p.name)}</b>` : ""} verdwijnt voorgoed, op al je apparaten. Terughalen kan niet, ook niet door ons.</p>
      <div class="acclijst"><h3>Dit gaat weg</h3><ul>
        <li>${p.name ? "Je spelersnaam, spelerscode en apparaten" : "De koppeling tussen je apparaten"}</li>
        <li>Je ${NAAM.vestiarium}, eikels, level, prestaties en alles uit de shop</li>
        <li>Je antwoorden op de Soortkennischeck</li></ul></div>
      <div class="acclijst"><h3>Dit blijft, zonder je naam</h3><ul>
        <li>Je gespeelde casussen en duels: de scores van andere spelers hangen ervan af</li></ul></div>
      <p class="fine">Lopende duels stoppen. Beheer je een league, dan neemt een ander lid het over.</p>
      <div class="actions acckeus"><button class="btn" id="accNee" type="button">Toch niet</button><button class="btn line" id="accDoor" type="button">Ga verder</button></div>`);
    $("accNee").onclick = sluit;
    $("accDoor").onclick = stap2;
    $("accNee").focus({ preventScroll: true });
  }
  const gelijk = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  function stap2(){
    const p = online.account(); if (!p) return;
    toon(kop("Weet je het zeker?", "Account verwijderen") + `
      ${p.name ? `<label class="flab" for="accIn">Typ je spelersnaam <b>${esc(p.name)}</b> om te bevestigen</label>
      <input id="accIn" class="accin" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false">` : `<p>Alles wat je speelde, wordt gewist.</p>`}
      <span class="msg" id="accMsg" aria-live="polite"></span>
      <div class="actions acckeus"><button class="btn line" id="accNee" type="button">Toch niet</button><button class="btn accrood" id="accWeg" type="button"${p.name ? " disabled" : ""}>Verwijder mijn account</button></div>`);
    const inp = $("accIn"), knop = $("accWeg");
    if (inp) inp.addEventListener("input", () => { knop.disabled = !gelijk(inp.value, p.name); $("accMsg").textContent = ""; });
    $("accNee").onclick = sluit;
    knop.onclick = () => verwijder(p, inp ? inp.value : null);
    (inp || $("accNee")).focus({ preventScroll: true });
  }
  async function verwijder(p, naam){
    if (bezig || (p.name && !gelijk(naam, p.name))) return;
    const dicht = ja => ["accWeg", "accNee", "accIn", "accX"].forEach(id => { if ($(id)) $(id).disabled = ja; });
    bezig = true; dicht(true);
    $("accMsg").textContent = "Even geduld…";
    let weg = false, fout = null;
    try { await online.rpc("account_verwijderen", { p_id: p.id, p_key: p.key, p_naam: naam }); weg = true; }
    catch(e){
      fout = e;
      /* geen antwoord gekregen: misschien is het op de server wel gelukt */
      if (!e || !e.status || e.status >= 500) weg = await isWeg(p.id);
    }
    bezig = false;
    if (weg){ await opruimen(); toonKlaar(false); return; }
    dicht(false);
    $("accMsg").textContent = fout && fout.status === 404 ? "Dat kan nu nog niet. Probeer het later opnieuw." : "Je account is niet verwijderd. " + foutTekst(fout);
  }
  async function isWeg(id){
    try { return (await online.rpc("account_is_verwijderd", { p_id: id })) === true; } catch(e){ return false; }
  }

  /* ---------- daarna ---------- */
  async function opruimen(){
    wisLokaal(true);
    /* de aanmelding voor meldingen in deze browser opzeggen; lukt dat niet, dan kent de server hem toch al niet meer */
    try {
      if ("serviceWorker" in navigator){
        const r = await navigator.serviceWorker.getRegistration(), sub = r && r.pushManager && await r.pushManager.getSubscription();
        if (sub) await sub.unsubscribe();
      }
    } catch(e){}
  }
  function toonKlaar(ander){
    klaar = true;
    if ($("toast")) $("toast").hidden = true;
    toon(kop("Je account is verwijderd", "Vestigia") + (ander
      ? `<p>Je hebt je account op een ander apparaat verwijderd. Daarom zijn je gegevens ook hier gewist.</p>`
      : `<p>Je gegevens zijn gewist, ook op dit apparaat. Andere apparaten waarop je speelde, volgen zodra je Vestigia daar opent.</p><p>Bedankt voor het meespelen!</p>`) +
      `<div class="actions"><button class="btn" id="accOpnieuw" type="button">Opnieuw beginnen</button></div>`);
    /* begon je intussen in een ander tabblad opnieuw, dan blijft dat staan */
    $("accOpnieuw").onclick = () => { if (!online.account()) wisLokaal(true); location.replace(location.pathname); };
    $("accOpnieuw").focus({ preventScroll: true });
  }
  /* online.js: de server kent dit account niet (meer). Alleen wissen als het echt een eigen verwijderverzoek was. */
  async function elders(p){
    if (bezig || klaar || !p || !(await isWeg(p.id))) return;
    const nu = online.account(); if (!nu || nu.id !== p.id || bezig || klaar) return;
    await opruimen(); toonKlaar(true);
  }
  return { sectie, bind, elders };
})();
