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
    if ($(vanaf)) $(vanaf).focus({ preventScroll: true });
  }
  function toets(e){
    if (!el) return;
    if (e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); sluit(); }
    else if (e.key === "Tab"){
      const f = [...el.querySelectorAll("button:not([disabled]), input, textarea")]; if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }

  /* ---------- in Mijn profiel ---------- */
  const sectie = () => `<section class="pfsec" aria-labelledby="pfGegH"><h3 id="pfGegH">Je gegevens</h3>
      <p class="fine">Bekijk wat we van je bewaren, laat iets aanpassen of maak bezwaar.</p>
      <div class="apkeus">
        <button class="apkeusknop" id="pfDown" type="button" aria-haspopup="dialog"><b>Mijn gegevens downloaden</b><small>Alles wat we van je bewaren, in één bestand</small></button>
        <button class="apkeusknop" id="pfVerz" type="button" aria-haspopup="dialog"><b>Een verzoek doen</b><small>Iets laten verbeteren, bezwaar maken of een vraag stellen</small></button>
      </div><div id="pfVerzLijst"></div></section>
    <section class="pfsec" aria-labelledby="pfWegH"><h3 id="pfWegH">Account verwijderen</h3>
      <p class="fine">Stop je met Vestigia? Dan kun je je account en je gegevens hier zelf weghalen.</p>
      <div class="actions"><button class="linklike accweg" id="pfWeg" type="button" aria-haspopup="dialog">Account verwijderen</button></div></section>`;
  let vanaf = "pfWeg";                 // hierheen gaat de focus terug na sluiten
  function bind(){
    const op = (id, f) => { if ($(id)) $(id).onclick = () => { vanaf = id; f(); }; };
    op("pfWeg", stap1); op("pfDown", download1); op("pfVerz", verzoek1);
    verzoeken();
  }

  /* ---------- mijn gegevens downloaden ---------- */
  function download1(){
    toon(kop("Mijn gegevens downloaden", "Je gegevens") + `
      <div class="acclijst"><h3>Dit zit erin</h3><ul>
        <li>Je account, instellingen en apparaten</li>
        <li>Je gespeelde casussen, duels en leagues</li>
        <li>Je ${NAAM.vestiarium}, eikels, prestaties en aankopen</li>
        <li>Je antwoorden op de Soortkennischeck en welke uitleg je opende</li></ul></div>
      <p class="fine">Je spelerscode staat er niet in. Bewaar het bestand op een veilige plek: er staat in wat en wanneer je speelde.</p>
      <span class="msg" id="accMsg" aria-live="polite"></span>
      <div class="apkeus">
        <button class="apkeusknop" id="accLees" type="button"><b>Om zelf te lezen</b><small>Opent als pagina, met tabellen</small></button>
        <button class="apkeusknop" id="accJson" type="button"><b>Om over te zetten</b><small>JSON, voor een ander programma</small></button></div>`);
    $("accLees").onclick = () => haal("html");
    $("accJson").onclick = () => haal("json");
    $("accLees").focus({ preventScroll: true });
  }

  /* ---------- een verzoek doen ---------- */
  const SOORT = {
    verbeteren: ["Iets laten verbeteren", "Wat klopt er niet, en wat moet het zijn?"],
    onderzoek: ["Niet meedoen aan het leerwinstonderzoek", ""],
    bezwaar: ["Bezwaar maken tegen ander gebruik", "Waartegen maak je bezwaar, en waarom?"],
    vraag: ["Een vraag over mijn gegevens", "Wat wil je weten?"]
  };
  function verzoek1(){
    toon(kop("Een verzoek doen", "Je gegevens") + `
      <div class="apkeus">${Object.entries(SOORT).map(([k, v]) => `<button class="apkeusknop" data-soort="${k}" type="button"><b>${v[0]}</b></button>`).join("")}</div>
      <p class="fine">Je gegevens inzien of verwijderen kan meteen zelf, in Mijn profiel.</p>`);
    document.querySelectorAll("#accBody [data-soort]").forEach(b => b.onclick = () => verzoek2(b.dataset.soort));
    document.querySelector("#accBody [data-soort]").focus({ preventScroll: true });
  }
  function verzoek2(k){
    const [titel, vraag] = SOORT[k];
    toon(kop(titel, "Een verzoek doen") + (vraag
      ? `<label class="flab" for="accTekst">${vraag}</label>
         <textarea id="accTekst" class="accin acctekst" rows="5" maxlength="1000"></textarea>
         <p class="fine">Je krijgt binnen een maand antwoord, hier in Mijn profiel. We laten het je weten als het er is.</p>`
      : `<p>Je speeldata en je antwoorden op de Soortkennischeck tellen dan niet meer mee in het onderzoek. Dat gaat meteen in.</p>
         <p>Je speelt gewoon verder. Je voortgang, eikels en plek in de ranglijst veranderen niet. Wel krijg je geen Soortkennischeck meer.</p>`) + `
      <span class="msg" id="accMsg" aria-live="polite"></span>
      <div class="actions acckeus"><button class="btn line" id="accTerug" type="button">Terug</button><button class="btn" id="accStuur" type="button"${vraag ? " disabled" : ""}>${vraag ? "Verstuur" : "Niet meer meedoen"}</button></div>`);
    const veld = $("accTekst");
    if (veld) veld.addEventListener("input", () => { $("accStuur").disabled = veld.value.trim().length < 5; });
    $("accTerug").onclick = verzoek1;
    $("accStuur").onclick = () => stuur(k, veld ? veld.value.trim() : null);
    (veld || $("accTerug")).focus({ preventScroll: true });
  }
  async function stuur(k, tekst){
    const p = online.account(); if (!p || bezig) return;
    bezig = true; $("accStuur").disabled = true; $("accMsg").textContent = "Even geduld…";
    try { await online.rpc("verzoek_doen", { p_id: p.id, p_key: p.key, p_soort: k, p_tekst: tekst }); }
    catch(e){ bezig = false; $("accStuur").disabled = false; $("accMsg").textContent = "Versturen lukte niet. " + foutTekst(e); return; }
    bezig = false;
    toon(kop(tekst ? "Je verzoek is verstuurd" : "Je doet niet meer mee", "Je gegevens") + `<p>${tekst
      ? "Je krijgt binnen een maand antwoord. Dat vind je in Mijn profiel, onder Je gegevens." : "Je gegevens tellen niet meer mee in het leerwinstonderzoek."}</p>
      <div class="actions"><button class="btn" id="accOk" type="button">Klaar</button></div>`);
    $("accOk").onclick = sluit; $("accOk").focus({ preventScroll: true });
    verzoeken();
  }
  /* je verzoeken en de antwoorden, onder de knoppen */
  async function verzoeken(){
    const p = online.account(); if (!p || !$("pfVerzLijst")) return;
    let rijen; try { rijen = await online.rpc("mijn_verzoeken", { p_id: p.id, p_key: p.key }); } catch(e){ return; }
    if (!$("pfVerzLijst") || !Array.isArray(rijen) || !rijen.length) return;
    const dag = d => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "long" });
    $("pfVerzLijst").innerHTML = `<ul class="accverz">${rijen.map(r => `<li><b>${esc((SOORT[r.soort] || ["Verzoek"])[0])}</b>
      <small>${r.antwoord ? `Beantwoord op ${dag(r.klaar_op)}` : r.klaar_op ? `Verwerkt op ${dag(r.klaar_op)}` : `Verstuurd op ${dag(r.op)}, antwoord uiterlijk ${dag(r.uiterlijk)}`}</small>
      ${r.antwoord ? `<p>${esc(r.antwoord)}</p>` : ""}</li>`).join("")}</ul>`;
  }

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
      <p class="fine">Een lopend duel mag je tegenstander nog afmaken. Beheer je een league, dan neemt een ander lid het over.</p>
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
    let weg = false, fout = null;   // weg: true, false of null (we weten het niet)
    try { await online.rpc("account_verwijderen", { p_id: p.id, p_key: p.key, p_naam: naam }); weg = true; }
    catch(e){
      fout = e || {};
      /* geen antwoord gekregen, of een eerdere poging lukte toch: vraag na of het account al weg is */
      const verstuurd = fout.message !== "Geen internet";
      if (verstuurd && (!fout.status || fout.status >= 500 || onbekend(fout))) weg = await isWeg(p.id);
    }
    bezig = false;
    if (weg){ await opruimen(); toonKlaar(false); return; }
    dicht(false);
    $("accMsg").textContent = weg === null ? "We kregen geen antwoord, dus we weten niet of het gelukt is. Controleer je internetverbinding en probeer het opnieuw."
      : fout.status === 404 ? "Dat kan nu nog niet. Probeer het later opnieuw." : "Je account is niet verwijderd. " + foutTekst(fout);
  }
  const onbekend = e => !!e && e.status >= 400 && e.status < 500 && /^Onbekende speler/.test(e.message || "");
  async function isWeg(id){
    try { return (await online.rpc("account_is_verwijderd", { p_id: id })) === true; } catch(e){ return null; }
  }

  /* ---------- daarna ---------- */
  async function opruimen(){
    klaar = true;                       // eerst: vanaf nu start er niets nieuws meer (js/app.js) en kan het venster niet dicht
    wisLokaal();
    /* de aanmelding voor meldingen in deze browser opzeggen; lukt dat niet, dan kent de server hem toch al niet meer */
    try {
      if ("serviceWorker" in navigator){
        const r = await navigator.serviceWorker.getRegistration(), sub = r && r.pushManager && await r.pushManager.getSubscription();
        if (sub) await sub.unsubscribe();
      }
    } catch(e){}
  }
  function toonKlaar(ander){
    /* dit is het laatste scherm van deze pagina: alles wat er nog openstond gaat weg, nooit twee vensters tegelijk */
    if ($("toast")) $("toast").hidden = true;
    document.querySelectorAll(".overlay, #speelKring, #wrapped, #soortencheck").forEach(x => { if (x !== el) x.hidden = true; });
    document.querySelectorAll(".uitleg").forEach(x => x.remove());
    if (typeof Vesti !== "undefined") Vesti.weg();
    toon(kop("Je account is verwijderd", "Vestigia") + (ander
      ? `<p>Je hebt je account op een ander apparaat verwijderd. Daarom zijn je gegevens ook hier gewist.</p>`
      : `<p>Je gegevens zijn gewist, ook op dit apparaat. Andere apparaten waarop je speelde, volgen zodra je Vestigia daar opent.</p><p>Bedankt voor het meespelen!</p>`) +
      `<div class="actions"><button class="btn" id="accOpnieuw" type="button">Opnieuw beginnen</button></div>`);
    $("accOpnieuw").onclick = () => location.replace(location.pathname);
    $("accOpnieuw").focus({ preventScroll: true });
  }
  /* online.js: de server kent dit account niet (meer). Alleen wissen als het echt een eigen verwijderverzoek was.
     Geeft true als dat zo is (of als dat venster al openstaat). */
  async function elders(p){
    if (bezig || klaar) return true;
    if (!p || (await isWeg(p.id)) !== true) return false;
    const nu = online.account(); if (bezig || klaar) return true;
    if (!nu || nu.id !== p.id) return false;
    await opruimen(); toonKlaar(true); return true;
  }
  /* true = het account is weg en het slotscherm staat er: de app start niets meer op */
  const dicht = () => klaar;
  return { sectie, bind, elders, onbekend, dicht };
})();
