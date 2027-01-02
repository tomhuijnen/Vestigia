/* Vestigia – logo van je organisatie in de kop, en het kwartaalrapport (rij 190 stap 6, SQL 122)
   - Kop: logo en naam van je organisatie, voor elk lid. Een tik opent ‘Mijn organisatie’. Zonder logo staat er alleen de naam.
     Het logo komt mee met mijn_organisatie (veld logo, een data-adres); alleen png, webp of svg, en altijd als <img>.
   - Rapport: één A4 over een heel kwartaal, voor iemand die de app niet kent. Alleen met het recht cijfers_zien.
     Een kwartaal bestaat uit hele weken: van de eerste maandag in het kwartaal tot en met de zondag vóór de eerste maandag van het volgende.
     Het is er pas als het kwartaal voorbij is. Alleen groepscijfers; scores vanaf 5 spelers (dat bewaakt de server).
   - Het papier is altijd licht, ook als de app donker staat. Bewaren als pdf gaat via het printvenster van het toestel.
   - Nieuwe rapporten (indeling 2, SQL 125) hebben vleermuizen als eigen groep. Een rapport van vóór die tijd ziet er precies zo uit als toen.
   - Indeling 3 (SQL 134): elke soort telt even zwaar, en per groep staat erbij hoeveel soorten er gespeeld zijn.
   - Leerwinst staat er pas in als de server hem meegeeft: genoeg spelers die de check aan het begin én aan het eind deden.
   Voorbeeld: ?org=demo, tab Overzicht; met &klein=1 zijn er te weinig spelers voor scores. */
"use strict";

const Rapport = (() => {
  const LOGO = /^data:image\/(png|webp|svg\+xml);base64,[A-Za-z0-9+/]+=*$/;
  const logo = d => d && LOGO.test(d.logo || "") ? d.logo : "";
  const lang = (s, jaar) => new Intl.DateTimeFormat("nl-NL", Object.assign({ timeZone: "UTC", day: "numeric", month: "long" }, jaar ? { year: "numeric" } : {})).format(new Date(s + "T12:00:00Z"));
  const kort = s => { const d = new Date(s + "T12:00:00Z"); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };
  const RANG = ["Eerste", "Tweede", "Derde", "Vierde"];
  /* van = de eerste maandag van het kwartaal */
  const naamVan = van => `${RANG[Math.floor((+van.slice(5, 7) - 1) / 3)]} kwartaal ${van.slice(0, 4)}`;
  const spelers = n => `${n} ${n === 1 ? "speler" : "spelers"}`;
  const hoofd = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- logo en naam in de kop ---------- */
  const SMAL = matchMedia("(max-width:620px)");
  const GEBOUW = `<i class="ok-gebouw" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18.5V5.5l7-2.5v15.5M11 8.5h7v10M2.5 18.5h17M7 8v.01M7 11v.01M7 14v.01M14.5 12v.01M14.5 15v.01"/></svg></i>`;      // alleen te zien waar de naam niet past (css)
  function kop(){
    const d = Org.data(); let k = $("orgKop");
    if (!d){ if (k) k.remove(); sluit(); return; }
    if (!k){ k = document.createElement("button"); k.type = "button"; k.id = "orgKop"; k.className = "orgkop"; k.onclick = () => Org.toon(); }
    const html = `${logo(d) ? `<img src="${logo(d)}" alt="">` : GEBOUW}<span>${esc(d.naam)}</span>`;
    if (k.dataset.html !== html){ k.dataset.html = html; k.innerHTML = html; k.title = d.naam; k.setAttribute("aria-label", `${d.naam}: open Mijn organisatie`); }
    /* op de telefoon een eigen regel onder de kop, die bij het scrollen meegaat en dus geen ruimte kost; anders naast ‘Vestigia’ */
    if (SMAL.matches){ if (k.previousElementSibling !== $("masthead")) $("masthead").after(k); }
    else if (k.previousElementSibling !== $("toDaily")) $("toDaily").after(k);
  }
  SMAL.addEventListener("change", kop);

  /* ---------- het blok in het overzicht ---------- */
  function blok(c){
    if (!c || c.fout) return "";
    if (!c.rapporten || !c.rapporten.length) return c.rapport_vanaf ? `<p class="fine">Na elk kwartaal staat hier een rapport van één A4 om door te sturen, bijvoorbeeld naar je directie. Het eerste komt op ${lang(c.rapport_vanaf, true)}.</p>` : "";
    return `<p>Eén A4 over een heel kwartaal, om door te sturen aan iemand die Vestigia niet kent, zoals je directie. Er staan alleen groepscijfers in.</p>
      <ul class="orgrapporten">${c.rapporten.map((v, i) => `<li><button type="button" class="btn${i ? " line" : ""}" data-rapport="${esc(v)}">${naamVan(v)}</button></li>`).join("")}</ul>`;
  }
  function bind(el){ el.querySelectorAll("[data-rapport]").forEach(b => b.onclick = () => open(b.dataset.rapport, b)); }

  /* ---------- het papier ---------- */
  const balk = p => `<span class="rp-balk" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, +p))}%"></i></span>`;
  function meedoen(r){
    const max = Math.max(1, ...r.weken.map(w => w.leden)), n = r.weken.map(w => w.actief), druk = Math.max(...n), stil = Math.min(...n);
    return `<section><h2>Wie speelde er mee?</h2>
      <p>${druk === stil ? `Elke week deden er <b>${druk}</b> mee.` : `In de drukste week deden er <b>${druk}</b> mee, in de rustigste&nbsp;<b>${stil}</b>.`}</p>
      <ol class="rp-weken">${r.weken.map(w => `<li><b>${w.actief}</b><span aria-hidden="true"><i class="leden" style="height:${100 * w.leden / max}%"></i><i style="height:${100 * w.actief / max}%"></i></span><small>${kort(w.van)}</small></li>`).join("")}</ol>
      <p class="rp-klein">Aantal actieve spelers per week, met de datum van de maandag. De lichte balk is het aantal leden.</p></section>`;
  }
  function kennis(r){
    const z = r.groepen.filter(g => g.goed !== undefined).sort((a, b) => Org.genoeg(b) - Org.genoeg(a) || b.goed - a.goed);
    const nieuw = r.indeling >= 2, naam = g => Org.groepNaam(g, nieuw), telt = z.filter(Org.genoeg), alle = Object.keys(GROUPS).length + (nieuw ? 1 : 0);
    return `<section><h2>Welke soortgroepen gaan goed?</h2>
      ${z.length ? `${telt.length > 2 ? `<p>Het sterkst in <b>${naam(telt[0].g).toLowerCase()}</b>. Het meest te winnen bij <b>${naam(telt[telt.length - 1].g).toLowerCase()}</b>.</p>` : ""}
      <ul class="rp-groepen">${z.map(g => `<li><span>${naam(g.g)}</span>${balk(g.goed)}<b>${g.goed}%</b><small>${g.van !== undefined ? `${g.soorten} van ${g.van}` : spelers(g.spelers)}</small></li>`).join("")}</ul>
      <p class="rp-klein">${r.indeling >= 3 ? "Gevonden binnen vijf pogingen; elke soort telt even zwaar. Rechts: hoeveel soorten er gespeeld zijn." : nieuw ? "Deel van de casussen dat binnen vijf pogingen werd gevonden." : "Deel van de casussen dat goed werd opgelost."}${z.length < alle ? ` Een groep staat erbij vanaf ${r.drempel} spelers.` : ""}</p>`
      : `<p>Er waren te weinig spelers voor scores. Een score verschijnt pas vanaf ${r.drempel} spelers, zodat niemand te herkennen is.</p>`}</section>`;
  }
  function themas(r){
    if (!r.themas.length) return "";
    const laatste = r.themas.slice(-3), meer = r.themas.length > 3;      // meer past niet op één A4
    return `<section><h2>Focusthema’s</h2>
      <p>Een focusthema is een groep soorten die een of twee weken vaker langskomt bij het oefenen.</p>
      <table class="rp-themas"><thead><tr><th>Thema</th><th>Geoefend</th><th>Goed ervoor</th><th>Goed tijdens</th></tr></thead><tbody>${laatste.map(t => `<tr><td><b>${esc(t.naam)}</b><small>${lang(t.van)} t/m ${lang(t.tot)}</small></td>
        ${t.teller === undefined ? `<td colspan="3" class="rp-weinig">te weinig spelers voor cijfers</td>` : `<td>${t.teller} ${t.teller === 1 ? "casus" : "casussen"}</td>`}${t.teller === undefined ? "" : t.na !== undefined ? `<td>${t.voor}%<small>${spelers(t.spelers_voor)}</small></td><td><b>${t.na}%</b><small>${spelers(t.spelers_na)}</small></td>` : `<td colspan="2" class="rp-weinig">te weinig spelers voor een score</td>`}</tr>`).join("")}</tbody></table>
      <p class="rp-klein">${meer ? `Dit zijn de laatste drie van ${r.themas.length}. ` : ""}${laatste.some(t => t.na !== undefined) ? (r.indeling >= 2 ? "Elke casus telt alleen de eerste keer. " : "") + "Een aanwijzing, want het zijn niet precies dezelfde spelers en casussen." : ""}</p></section>`;
  }
  function leerwinst(r){
    const l = r.leerwinst; if (!l) return "";
    return `<section class="rp-winst"><h2>Eerste blik op de leerwinst</h2>
      <div><p class="rp-van"><b>${l.voor}%</b><span>goed op dag 1</span></p><i aria-hidden="true">→</i><p class="rp-van"><b>${l.na}%</b><span>goed op dag 30</span></p>
      <p class="rp-uitleg">Dezelfde ${spelers(l.spelers)} deden aan het begin en na 30 dagen een korte kennischeck (n = ${l.spelers}). Dit is een eerste aanwijzing: de groep is klein, en ook ander werk of een cursus kan meespelen.</p></div></section>`;
  }
  /* welke focusthema’s er per soortgroep zijn (tabel organisatie_themas); true = het thema heet net als de groep, kevers hebben er geen */
  const THEMAS = { Z: "vleermuizen, marterachtigen of knaagdieren", B: "roofvogels, uilen of zangvogels", V: true, L: true, A: true, R: true, F: true };
  function tip(r){
    const nieuw = r.indeling >= 2, themasVan = nieuw ? Object.assign({}, THEMAS, { Z: "marterachtigen of knaagdieren", ZV: true }) : THEMAS, z = r.groepen.filter(Org.genoeg).sort((a, b) => a.goed - b.goed);
    const t = [];
    if (z.length > 2){ const g = Org.groepNaam(z[0].g, nieuw).toLowerCase(), th = themasVan[z[0].g];
      t.push(!th ? `Bij ${g} is het meest te winnen. Daar is geen focusthema voor, maar je kunt ze wel als groep oefenen.`
        : th === true ? `Kies ${g} als focusthema: daar is het meest te winnen.` : `Bij ${g} is het meest te winnen. Kies daarvoor een focusthema, zoals ${th}.`); }
    if (r.leden && r.gemiddeld < r.leden / 2) t.push("Speel samen een dagcasus aan het begin van een teamoverleg. Dan doen er meestal weer meer mensen mee.");
    else t.push("Bespreek elke week kort de lastigste casus in het teamoverleg.");
    return `<section class="rp-tip"><h2>Voor het komende kwartaal</h2><ul>${t.map(x => `<li>${x}</li>`).join("")}</ul></section>`;
  }
  function papier(r, d){
    return `<article class="rp-blad" aria-labelledby="rpH">
      <header><div class="rp-org">${logo(d) ? `<img src="${logo(d)}" alt="">` : ""}<b>${esc(d.naam)}</b></div><div class="rp-merk"><i aria-hidden="true"></i>Vestigia</div></header>
      <h1 id="rpH" tabindex="-1">${naamVan(r.van)}</h1>
      <p class="rp-in">${hoofd(lang(r.van))} t/m ${lang(r.tot, true)}. Vestigia is een spel waarin je beschermde diersoorten leert herkennen aan hun leefgebied, sporen en gedrag. Elke dag is er één nieuwe casus, en oefenen kan altijd.</p>
      ${Org.demo ? `<p class="rp-voorbeeld">Voorbeeld met verzonnen cijfers</p>` : ""}
      <ul class="rp-kern"><li><b>${r.gemiddeld}<small> van ${r.leden}</small></b><span>spelers per week</span></li><li>${r.casussen !== undefined && r.casussen !== null ? `<b>${r.casussen.toLocaleString("nl-NL")}</b><span>casussen samen gespeeld</span>` : `<b>–</b><span>te weinig spelers voor een aantal</span>`}</li><li>${r.goed !== undefined && r.goed !== null ? `<b>${r.goed}%</b><span>van de dagcasussen goed</span>` : `<b>–</b><span>te weinig spelers voor een score</span>`}</li></ul>
      <div class="rp-twee">${meedoen(r)}${kennis(r)}</div>
      ${themas(r)}${leerwinst(r)}${tip(r)}
      <footer><p>Dit rapport gaat over de groep en noemt geen namen. Scores en aantallen verschijnen vanaf ${r.drempel} spelers. Het is niet bedoeld om iemand te beoordelen.</p><p>Gemaakt op ${lang(r.gemaakt, true)}</p></footer></article>`;
  }

  /* ---------- openen, bewaren, sluiten ---------- */
  let terug = null;
  async function open(van, knop, pas){                // pas: alleen voor de tests, om een heel vol rapport na te bootsen
    if (knop) knop.disabled = true;
    let r; try { r = await Org.rpc("organisatie_rapport", { p_van: van }); if (pas) r = pas(r); }
    catch(e){ toast(e && e.offline ? "Geen verbinding. Het rapport komt terug zodra je weer internet hebt." : "Het rapport laadt nu niet. Probeer het zo nog eens."); return; }
    finally { if (knop) knop.disabled = false; }
    const d = Org.data(); if (!d || !r) return;
    sluit(); terug = knop;
    const el = document.createElement("div"); el.id = "orgRapport"; el.className = "rapport"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "rpH");
    el.innerHTML = `<div class="rp-bar"><button type="button" class="btn line" id="rpDicht">Terug</button><button type="button" class="btn" id="rpPdf">Bewaar als pdf</button></div>
      <p class="rp-hulp">Je printvenster gaat open. Kies daar ‘Bewaar als pdf’, of print het rapport meteen.</p>${papier(r, d)}`;
    document.body.append(el); document.documentElement.classList.add("met-rapport");
    $("rpDicht").onclick = sluit;
    $("rpPdf").onclick = () => { const oud = document.title; document.title = `Vestigia ${naamVan(r.van).toLowerCase()} ${d.naam}`.replace(/[\\/:*?"<>|]/g, ""); addEventListener("afterprint", () => { document.title = oud; }, { once: true }); print(); };
    el.onkeydown = e => { if (e.key === "Escape") sluit(); if (e.key === "Tab"){ const a = $("rpDicht"), b = $("rpPdf"); if (e.shiftKey && document.activeElement === a){ e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b){ e.preventDefault(); a.focus(); } } };
    $("rpH").focus({ preventScroll: true });
  }
  function sluit(){
    const el = $("orgRapport"); if (!el) return;
    el.remove(); document.documentElement.classList.remove("met-rapport");
    const van = terug && terug.dataset.rapport, k = van && document.querySelector(`[data-rapport="${van}"]`); if (k) k.focus({ preventScroll: true });
    terug = null;
  }
  return { kop, blok, bind, open, sluit, logo };
})();
