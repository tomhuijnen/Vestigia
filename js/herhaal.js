/* Vestigia – ‘Vandaag herhalen’ en het maanddoel (rij 65, planning/sparmoment-herhaalset-14-december.md).
   STAND 23 december 2026: alleen het voorbeeld (?uiterlijk=nieuw&herhaal=demo). Zonder dat adres doet dit bestand niets.
   - Bovenaan Oefenen: 3 soorten per dag. Vestigia zegt vooraf niet welke; na de casus staat er waarom hij erin zat.
   - Daaronder één maanddoel met een teller (50 eikels). Nooit een reeks, nooit iets over gemiste dagen. */
"use strict";

const Herhaal = (() => {
  let demo = null;
  try { const q = new URLSearchParams(location.search); if (q.get("herhaal") === "demo") demo = { klaar: 0, uit: [], doel: 4, van: 10 }; } catch(e){}
  const aan = () => !!demo && document.documentElement.classList.contains("nieuw");
  const AANTAL = 3;
  const REDEN = { fout: "Je had deze soort de vorige keer niet gevonden.", lang: "Je zag deze soort meer dan drie weken niet.",
    bijna: goed => goed ? "Je was nog één dag verwijderd van een nieuwe rand op deze plaat." : "Nog één dag goed en deze plaat krijgt een nieuwe rand." };
  const PIJL = `<span aria-hidden="true">→</span>`;
  const VINK = `<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg>`;
  const maand = () => new Date().toLocaleDateString("nl-NL", { month: "long" });
  const bezig = () => !!S && S.mode === "free" && !!S.herhaal;

  /* drie vakjes: goed = vinkje, niet gevonden = streepje (geen rood: herhalen mag misgaan), nu = open rand */
  function vakjes(){
    const nu = bezig() && S.status === "playing" ? demo.klaar : -1;
    return `<span class="hh-vak" role="img" aria-label="${demo.klaar} van ${AANTAL} gedaan">${Array.from({ length: AANTAL }, (_, i) =>
      `<i class="${i < demo.klaar ? (demo.uit[i] ? "goed" : "niet") : i === nu ? "nu" : ""}">${i < demo.klaar ? (demo.uit[i] ? VINK : "–") : i + 1}</i>`).join("")}</span>`;
  }
  function doel(){
    const vol = demo.doel >= demo.van, pct = Math.min(100, 100 * demo.doel / demo.van);
    return `<div class="hh-doel${vol ? " vol" : ""}"><div class="hh-dk"><span>${vol ? `Maanddoel gehaald` : `Doel voor ${esc(maand())}`}</span><b class="hh-eik">${vol ? "+" : ""}50 ${EIKEL}</b></div>
      <p>${demo.van} soorten ${demo.beginner ? "goed die je eerder miste" : "naar brons, zilver of goud"}</p>
      <div class="hh-balk"><span role="progressbar" aria-valuemin="0" aria-valuemax="${demo.van}" aria-valuenow="${demo.doel}" aria-label="Maanddoel"><i style="width:${pct}%"></i></span><b>${demo.doel} van ${demo.van}</b></div></div>`;
  }
  function kaart(){
    const af = demo.klaar >= AANTAL;
    return `<div class="hh-kaart${af ? " af" : ""}">
      <div class="hh-kop"><h2>${af ? "Klaar met herhalen" : "Vandaag herhalen"}</h2>${vakjes()}</div>
      <p>${af ? "Morgen staat er een nieuwe set klaar. Verder oefenen kan altijd." : demo.klaar ? `Nog ${AANTAL - demo.klaar} te gaan.` : "Drie soorten die je nog eens mag zien, gekozen uit wat jij eerder speelde."}</p>
      ${af ? "" : `<button type="button" class="btn hh-start" id="hhStart">${demo.klaar ? "Volgende soort" : "Begin met herhalen"} ${PIJL}</button>`}
      ${doel()}</div>`;
  }
  const nog = () => aan() ? Math.max(0, AANTAL - demo.klaar) : 0;
  function teken(){
    let el = $("herhaalKaart");
    const kies = aan() && VIEW === "game" && !!S && Spelen.kiest(), speelt = aan() && VIEW === "game" && bezig() && !kies, zien = kies;
    /* tijdens een casus uit de set: de bolletjes staan in de casuskaart zelf, zodat de waarnemingen niet lager komen */
    let k = $("hhKop"); if (k && !speelt) k.remove();
    if (speelt && $("nwSoort")){
      if (!k){ k = document.createElement("span"); k.id = "hhKop"; $("nwSoort").after(k); }
      k.innerHTML = vakjes(); $("oefenKader").hidden = true;
    }
    document.body.classList.toggle("herhalen", zien);
    if (!zien){ if (el) el.remove(); return; }
    if (!el){ el = document.createElement("section"); el.id = "herhaalKaart"; el.setAttribute("aria-label", "Vandaag herhalen"); $("oefenKader").before(el); }
    el.innerHTML = kaart();
    const cap = $("oefenKader").querySelector("summary .caps"); if (cap) cap.textContent = "Of oefen vrij · telt niet voor de ranglijst";
    const st = $("spStart"); if (st) st.classList.toggle("line", demo.klaar < AANTAL);
    if ($("hhStart")) $("hhStart").onclick = volgende;
  }
  function volgende(){
    startFree({ g: null, nieuw: false });
    S.herhaal = ["fout", "lang", "bijna"][demo.klaar % 3];
    render(); window.scrollTo({ top: 0, behavior: "auto" });
  }
  /* na de uitslag: waarom deze soort, en door naar de volgende */
  function uitslag(){
    if (!aan() || !S || S.status === "playing") return;
    if (S.mode === "daily"){
      if (!nog()) return;
      /* rij 65 (Tom, 23 dec): opvallender. Meteen in de balk na de dagcasus, en in de uitslag als eerste knop */
      const bk = $("ubBekijk");
      if (bk && !$("ubHerhaal")){ bk.insertAdjacentHTML("afterend", `<button class="btn ubherhaal" type="button" id="ubHerhaal">Herhalen ${PIJL}</button>`); bk.classList.add("line", "ubnieuw"); $("ubHerhaal").onclick = () => Spelen.kiesEerst(); }
      const b = $("vdOefen"); if (!b) return;
      b.classList.remove("line"); const dl = $("copyBtn"); if (dl){ dl.classList.add("line"); dl.style.order = 1; }
      b.innerHTML = `Vandaag herhalen ${PIJL}`; b.onclick = () => Spelen.kiesEerst();
      return;
    }
    if (!bezig()) return;
    if (!S.hhGeteld){ S.hhGeteld = true; demo.uit[demo.klaar++] = S.status === "won"; if (S.herhaal === "bijna" && S.status === "won") demo.doel++; }
    const af = demo.klaar >= AANTAL, tekst = af ? "Klaar" : `Volgende ${PIJL}`;
    for (const id of ["ubNieuw", "nieuwBoven"]){ const b = $(id); if (b){ b.innerHTML = tekst; b.onclick = af ? () => Spelen.kiesEerst() : volgende; b.classList.remove("line"); } }
    const deel = $("copyBtn"); if (deel){ deel.classList.add("line"); deel.style.order = 1; }
    const z = document.querySelector("#resultCard .oefenkeuze");
    if (z){ const r = REDEN[S.herhaal]; z.className = "hh-reden"; z.innerHTML = `<b>Waarom deze soort?</b> ${typeof r === "function" ? r(S.status === "won") : r}`; const kopje = document.querySelector("#resultCard h3"); if (kopje) kopje.after(z); }
  }
  function na(){ if (demo){ uitslag(); teken(); } }
  if (demo){
    const r = render; render = function(){ const u = r.apply(this, arguments); na(); return u; };
    const k = Spelen.oefenKader; const kop = renderKop; renderKop = function(){ const u = kop.apply(this, arguments); teken(); return u; };
  }
  return { nog, teken, volgende, stand: d => { Object.assign(demo, d); teken(); } };
})();
