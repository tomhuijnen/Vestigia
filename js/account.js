/* Vestigia – je gegevens: downloaden en verzoeken (SQL 097), en je account zelf verwijderen (SQL 093). Rij 195.
   Over het verwijderen:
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
  const gegevens = () => `<p class="fine">Bekijk wat we van je bewaren, laat iets aanpassen of maak bezwaar.</p>
      <div class="apkeus">
        <button class="apkeusknop" id="pfDown" type="button" aria-haspopup="dialog"><b>Mijn gegevens downloaden</b><small>Alles wat we van je bewaren, in één bestand</small></button>
        <button class="apkeusknop" id="pfVerz" type="button" aria-haspopup="dialog"><b>Een verzoek doen</b><small>Iets laten verbeteren, bezwaar maken of een vraag stellen</small></button>
      </div><div id="pfVerzLijst"></div>`;
  const wegKnop = () => `<button class="linklike accweg" id="pfWeg" type="button" aria-haspopup="dialog">Account verwijderen</button>`;
  const sectie = () => `<section class="pfsec" aria-labelledby="pfGegH"><h3 id="pfGegH">Je gegevens</h3>
      ${gegevens()}</section>
    <section class="pfsec" aria-labelledby="pfWegH"><h3 id="pfWegH">Account verwijderen</h3>
      <p class="fine">Stop je met Vestigia? Dan kun je je account en je gegevens hier zelf weghalen.</p>
      <div class="actions">${wegKnop()}</div></section>`;
  let vanaf = "pfWeg";                 // hierheen gaat de focus terug na sluiten
  function bind(){
    const op = (id, f) => { if ($(id)) $(id).onclick = () => { vanaf = id; f(); }; };
    op("pfWeg", stap1); op("pfDown", download1); op("pfVerz", verzoek1);
    verzoeken();
  }

  const nietNu = (e, wat) => e && e.status === 404 ? "Dat kan nu nog niet. Probeer het later opnieuw." : wat + foutTekst(e);

  /* ---------- mijn gegevens downloaden ---------- */
  function download1(){
    toon(kop("Mijn gegevens downloaden", "Je gegevens") + `
      <div class="acclijst"><h3>Dit zit erin</h3><ul>
        <li>Je account, instellingen en apparaten</li>
        <li>Je gespeelde casussen, duels en leagues</li>
        <li>Je ${NAAM.vestiarium}, eikels, prestaties en aankopen</li>
        <li>Je antwoorden op de Soortkennischeck en welke uitleg je opende</li></ul></div>
      <p class="fine">In het bestand lees je ook wat er niet in staat, zoals je spelerscode. Bewaar het bestand op een veilige plek: er staat in wat en wanneer je speelde.</p>
      <span class="msg" id="accMsg" aria-live="polite"></span>
      <div class="apkeus">
        <button class="apkeusknop" id="accLees" type="button"><b>Om zelf te lezen</b><small>Opent als pagina, met tabellen</small></button>
        <button class="apkeusknop" id="accJson" type="button"><b>Om over te zetten</b><small>JSON, voor een ander programma</small></button></div>`);
    $("accLees").onclick = () => haal("html");
    $("accJson").onclick = () => haal("json");
    $("accLees").focus({ preventScroll: true });
  }

  /* het bestand komt van de server (mijn_gegevens). Bewaren is een aparte tik: een iPhone deelt een bestand alleen meteen na een tik */
  async function haal(vorm){
    const p = online.account(); if (!p || bezig) return;
    const uit = ja => ["accLees", "accJson"].forEach(id => { if ($(id)) $(id).disabled = ja; });
    bezig = true; uit(true); $("accMsg").textContent = "Even geduld, we zoeken alles op…";
    let g;
    try { g = await online.rpc("mijn_gegevens", { p_id: p.id, p_key: p.key }); if (!g || !g.account) throw new Error("leeg"); }
    catch(e){ bezig = false; uit(false); $("accMsg").textContent = nietNu(e, "Ophalen lukte niet. "); return; }
    bezig = false;
    const html = vorm === "html", dag = new Date().toLocaleDateString("sv-SE");
    const bestand = new File([html ? pagina(g) : JSON.stringify(g, null, 2)], `mijn-vestigia-gegevens-${dag}.${vorm}`, { type: html ? "text/html" : "application/json" });
    toon(kop("Je bestand staat klaar", "Je gegevens") + `<p><b>${esc(bestand.name)}</b> (${Math.max(1, Math.round(bestand.size / 1024))} kB)</p>
      <span class="msg" id="accMsg" aria-live="polite"></span>
      <div class="actions acckeus"><button class="btn line" id="accTerug" type="button">Terug</button><button class="btn" id="accBewaar" type="button">Bewaar het bestand</button></div>`);
    $("accTerug").onclick = download1;
    $("accBewaar").onclick = () => bewaar(bestand);
    $("accBewaar").focus({ preventScroll: true });
  }
  let deelt = false;                   // twee keer tikken: het deelvenster staat al open
  async function bewaar(bestand){
    if (deelt) return;
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [bestand] })){
      deelt = true;
      try { await navigator.share({ files: [bestand] }); return; } catch(e){ if (e && /^(AbortError|InvalidStateError)$/.test(e.name)) return; } finally { deelt = false; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(bestand); a.download = bestand.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if ($("accMsg")) $("accMsg").textContent = "Het bestand staat in je downloads.";
  }
  /* de leesbare versie: één losse pagina zonder scripts. Wat hier geen eigen naam heeft, staat er toch in (nooit iets stil weglaten) */
  const KOP = { account: "Je account", eikels: "Eikels", level: "Level", apparaten: "Apparaten", meldingen_aan: "Apparaten met meldingen aan", meldingsvraag: "De vraag om meldingen",
    casussen: "Gespeelde casussen", dagcasus_punten: "Punten voor de dagcasus", duels: "Duels", duelrondes: "Rondes in duels", leagues: "Leagues", uitnodigingen: "Spelers die jij uitnodigde",
    aankopen: "Aankopen", avatars_gedragen: "Avatars die je droeg", prestaties: "Prestaties", mijlpalen: "Mijlpalen", prijzen: "Prijzen in de ranglijst", meesterschap_open: "Meesterschap",
    hersteltokens: "Hersteltokens", advent: "Adventkalender", bibliotheek_la: "La in de bibliotheek", dwaalgasten: "Dwaalgasten", eigen_meldingen: "Fouten die je meldde", verzoeken: "Je verzoeken",
    eerlijk_spelen: "Eerlijk spelen", wrapped_top3: "Je plek in de gezamenlijke Wrapped", uitleg_bekeken: "Uitleg die je opende", soortkennischecks: "Soortkennischecks", checks_overgeslagen: "Checks die je oversloeg", check_beloningen: "Beloningen voor een check",
    onderzoek_uitgesloten: "Afgemeld voor het leerwinstonderzoek", duel_herinneringen: "Herinneringen voor duels", league_pogingen: "Pogingen om bij een league te komen", nachtegaal: "De nachtegaal", nachtegaal_vraag: "Vraag over de nachtegaal" };
  const VELD = { day: "dag", won: "goed", tries: "pogingen", clues: "waarnemingen", points: "punten", created_at: "ontvangen op", played_at: "gespeeld op", started_at: "begonnen op", actief_ms: "actieve tijd (ms)",
    species: "soort", grp: "groep", case_no: "casus", game: "spelvorm", twin_guesses: "tweelingsoort gegokt", fout: "foute gokken", ms: "tijd (ms)", item: "wat", price: "prijs", eerst: "eerste keer", laatst: "laatste keer", als_app: "als app", xp: "XP", pct: "op weg naar het volgende level (%)",
    trofeeen: "trofeeën", trofeeen_gevraagd: "trofeeën gevraagd", expert: "expert", avatar: "avatar", periode: "periode (dag van het spel)", bedrag: "eikels" };
  function pagina(g){
    const e = x => String(x).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
    const naam = k => { const t = String(VELD[k] || k).replace(/_/g, " "); return t[0].toUpperCase() + t.slice(1); };
    const GRP = { jan2027: "januari 2027", apr2027: "april 2027", jul2027: "juli 2027", okt2027: "oktober 2027", jan2028: "januari 2028", start: "eerste check", na_casus: "na een casus", oefenen: "oefenen",
      spelersduel: "duel", top_dag: "beste dag", top_reeks: "langste reeks", top_platen: "meeste platen" };
    const soort = id => { const t = BY_ID.get(id); return t ? t.n : id; };
    const waarde = (x, k) => {
      if (x === null || x === undefined || x === "") return "";
      if (typeof x === "boolean") return x ? "ja" : "nee";
      if (Array.isArray(x)) return x.length && typeof x[0] === "object" ? tabel(x) : x.map(y => waarde(y, k)).join(", ");
      if (typeof x === "object") return lijst(x);
      if (/^\d{4}-\d\d-\d\dT/.test(x)) return e(new Date(x).toLocaleString("nl-NL", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }));
      return e(/^(species|soort|fout)$/.test(k) ? soort(x) : GRP[x] || x);
    };
    const tabel = r => { const ks = [...new Set(r.flatMap(Object.keys))];
      return `<div class="t"><table><thead><tr>${ks.map(k => `<th>${e(naam(k))}</th>`).join("")}</tr></thead><tbody>${r.map(x => `<tr>${ks.map(k => `<td>${waarde(x[k], k)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`; };
    const lijst = o => `<dl>${Object.entries(o).map(([k, x]) => `<dt>${e(naam(k))}</dt><dd>${waarde(x, k)}</dd>`).join("")}</dl>`;
    const volg = Object.keys(KOP), plek = k => volg.indexOf(k) < 0 ? 99 : volg.indexOf(k);
    const los = new Set(["gemaakt_op", "voortgang", "niet_in_dit_bestand"]);
    const platen = Object.keys((g.voortgang && (g.voortgang.dexId || g.voortgang.dex)) || {}).map(soort).sort((a, b) => a.localeCompare(b, "nl"));
    const deel = Object.entries(g).filter(([k, x]) => !los.has(k) && !(Array.isArray(x) && !x.length) && !(x && typeof x === "object" && !Object.keys(x).length))
      .sort(([a], [b]) => plek(a) - plek(b));
    return `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mijn gegevens bij Vestigia</title><style>
body{font:16px/1.5 system-ui,sans-serif;color:#1d2a24;background:#fdfcf7;max-width:900px;margin:0 auto;padding:24px 16px 60px}h1{color:#2c5c40;line-height:1.2}
details{border-top:1px solid #d9d6c8;padding:12px 0}summary{font-weight:700;font-size:1.1rem;cursor:pointer}summary small{font-weight:400;color:#5c6b63}
.t{overflow-x:auto}table{border-collapse:collapse;font-size:.88rem;margin:10px 0}th,td{text-align:left;padding:6px 12px 6px 0;border-bottom:1px solid #e6e3d6;vertical-align:top;white-space:nowrap}
dl{display:grid;grid-template-columns:minmax(110px,auto) 1fr;gap:4px 16px;margin:10px 0}dt{color:#5c6b63}dd{margin:0;overflow-wrap:anywhere;min-width:0}@media print{details>*{display:block}}
</style></head><body><h1>Mijn gegevens bij Vestigia</h1><p>Gemaakt op ${waarde(g.gemaakt_op)}. Tik op een onderdeel om het te openen.</p>
${deel.map(([k, x], i) => `<details${i ? "" : " open"}><summary>${e(KOP[k] || naam(k))}${Array.isArray(x) ? ` <small>(${x.length})</small>` : ""}</summary>${waarde(x, k)}</details>`).join("\n")}
${platen.length ? `<details><summary>Je Vestiarium <small>(${platen.length})</small></summary><p>${platen.map(e).join(", ")}</p></details>` : ""}
<h2>Wat staat hier niet in?</h2><ul>${(g.niet_in_dit_bestand || []).map(x => `<li>${e(x)}</li>`).join("")}<li>De opgeslagen stand van het spel zelf (instellingen en het logboek van de app). Die zit wel in het JSON-bestand.</li></ul>
</body></html>`;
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
         <p class="fine">Je krijgt binnen een maand antwoord in Mijn profiel. Je ziet een melding als het er is.</p>`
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
    catch(e){ bezig = false; $("accStuur").disabled = false; $("accMsg").textContent = nietNu(e, "Versturen lukte niet. "); return; }
    bezig = false;
    if (tekst) try { localStorage.setItem(WACHT, p.id); } catch(e){}
    toon(kop(tekst ? "Je verzoek is verstuurd" : "Je doet niet meer mee", "Je gegevens") + `<p>${tekst
      ? "Je krijgt binnen een maand antwoord. Dat vind je in Mijn profiel, onder Je gegevens." : "Je gegevens tellen niet meer mee in het leerwinstonderzoek."}</p>
      <div class="actions"><button class="btn" id="accOk" type="button">Klaar</button></div>`);
    $("accOk").onclick = sluit; $("accOk").focus({ preventScroll: true });
    verzoeken();
  }
  /* je verzoeken en de antwoorden, onder de knoppen */
  /* is er antwoord op een verzoek? Op elk apparaat van je account: hooguit één keer per dag vragen, en bij elke keer openen op het
     apparaat waar je het verzoek deed. De server onthoudt dat je het las, dus je ziet het maar één keer. */
  const WACHT = "vestigia:verzoek", DAG = "vestigia:verzoek-dag";
  let nieuwAntwoord = [];
  async function kanMelden(){
    const p = online.account(); if (!p || klaar) return false;
    const dag = p.id + ":" + todayIndex();
    try { if (localStorage.getItem(WACHT) !== p.id && localStorage.getItem(DAG) === dag) return false; } catch(e){}
    const r = await online.rpc("mijn_verzoeken", { p_id: p.id, p_key: p.key });
    try { localStorage.setItem(DAG, dag); if (!r.some(x => !x.klaar_op)) localStorage.removeItem(WACHT); } catch(e){}
    nieuwAntwoord = r.filter(x => x.antwoord && !x.gezien);
    return nieuwAntwoord.length > 0;
  }
  function zag(){ const p = online.account(); if (p) online.rpc("verzoek_gezien", { p_id: p.id, p_key: p.key }).catch(() => {}); }
  function toonAntwoord(){
    const r = nieuwAntwoord; zag();
    toon(kop(r.length > 1 ? "Antwoord op je verzoeken" : "Antwoord op je verzoek", "Je gegevens") + r.map(x => `<div class="acclijst"><h3>${esc((SOORT[x.soort] || ["Verzoek"])[0])}</h3><p>${esc(x.antwoord)}</p></div>`).join("") +
      `<p class="fine">Je leest dit terug in Mijn profiel, onder Je gegevens.</p><div class="actions"><button class="btn" id="accOk" type="button">Klaar</button></div>`);
    $("accOk").onclick = sluit; $("accOk").focus({ preventScroll: true });
  }
  if (typeof Wachtrij !== "undefined") Wachtrij.voeg({ id: "verzoek", prio: 1.65, kan: kanMelden, toon: toonAntwoord });
  async function verzoeken(){
    const p = online.account(); if (!p || !$("pfVerzLijst")) return;
    let rijen; try { rijen = await online.rpc("mijn_verzoeken", { p_id: p.id, p_key: p.key }); } catch(e){ return; }
    if (!$("pfVerzLijst") || !Array.isArray(rijen) || !rijen.length) return;
    if (rijen.some(r => r.antwoord && !r.gezien)) zag();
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
    if (weg){ await opruimen(p.id); toonKlaar(false); return; }
    dicht(false);
    $("accMsg").textContent = weg === null ? "We kregen geen antwoord, dus we weten niet of het gelukt is. Controleer je internetverbinding en probeer het opnieuw."
      : fout.status === 404 ? "Dat kan nu nog niet. Probeer het later opnieuw." : "Je account is niet verwijderd. " + foutTekst(fout);
  }
  const onbekend = e => !!e && e.status >= 400 && e.status < 500 && /^Onbekende speler/.test(e.message || "");
  async function isWeg(id){
    try { return (await online.rpc("account_is_verwijderd", { p_id: id })) === true; } catch(e){ return null; }
  }

  /* ---------- daarna ---------- */
  async function opruimen(id){
    klaar = true;                       // eerst: vanaf nu start er niets nieuws meer (js/app.js) en kan het venster niet dicht
    wisLokaal([], online.houdVorige(id));                        // andere spelers die hier eerder speelden, kunnen terug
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
    await opruimen(p.id); toonKlaar(true); return true;
  }
  /* true = het account is weg en het slotscherm staat er: de app start niets meer op */
  const dicht = () => klaar;
  return { sectie, gegevens, wegKnop, bind, elders, onbekend, dicht };
})();
