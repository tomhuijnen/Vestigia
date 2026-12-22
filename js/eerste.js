/* Vestigia – onboarding: je eerste casus speel je mee (rij 169, ontwerp: planning/ontwerp-169-onboarding.md).
   - Na de uitleg springt bij de allereerste dagcasus de eerste waarneming in beeld, met één knop: ‘Ik doe een gok’. Op de telefoon
     komt de invoerbalk pas daarna, op de laptop is hij tot dan gedimd. Alleen in het nieuwe uiterlijk.
   - De Expert-knop komt voor nieuwe spelers pas na 5 gespeelde dagcasussen, met één blokje uitleg. Wie vóór de livegang al speelde,
     houdt hem gewoon (Tom, 22 december: ‘Expert houden’). Een duel in expert kan altijd.
   - Vraagtekens naast de drie koppen: een tik opent een korte uitleg, nog een tik sluit hem. */
"use strict";

const Eerste = (() => {
  const EXPERT_VRIJ = Date.parse("2026-12-23T00:00:00+01:00"), DAGCASUSSEN = 5;   // live op 22 december 2026: wie vóór middernacht al speelde, houdt de knop
  const KEY = "vestigia:eerstegok";
  const lees = k => { try { return localStorage.getItem(k); } catch(e){ return "1"; } };
  const html = document.documentElement;
  const log = () => { try { return store.get().log || []; } catch(e){ return []; } };
  const gespeeld = () => new Set(log().filter(x => x && x.m === "daily").map(x => x.d)).size;

  /* ---------- Expert-knop ---------- */
  const hadAl = () => Date.now() < EXPERT_VRIJ || log().some(x => x && (x.t || 0) < EXPERT_VRIJ);
  const expert = () => hadAl() || gespeeld() >= DAGCASUSSEN;
  let tipBezig = false;
  function expertTip(){
    if (tipBezig || hadAl() || !expert() || lees("vestigia:nieuw:expertknop") || typeof Nieuw === "undefined") return;
    tipBezig = true;
    let poging = 0;
    const probeer = () => {
      const vrij = VIEW === "game" && S.mode === "daily" && S.status === "playing" && !Wachtrij.ietsOpen() && !document.querySelector(".nw-blokje");
      if (!vrij){ if (++poging < 60) setTimeout(probeer, 2000); else tipBezig = false; return; }
      /* in het nieuwe uiterlijk onder de groene kaart, want die knipt af wat uitsteekt */
      Nieuw.blokjes("expertknop", [{ na: $("nwHeld") || document.querySelector(".modebar"),
        tekst: "Je kunt nu ook in expert spelen: één poging, en jij kiest hoeveel waarnemingen je opent. Moeilijker, maar je verdient meer punten." }], { wacht: 600 }).finally(() => { tipBezig = false; });
    };
    setTimeout(probeer, 1500);
  }

  /* ---------- de eerste waarneming in beeld ---------- */
  const actief = () => html.classList.contains("nieuw") && !!lees("vestigia:tutorial") && !lees(KEY) && !document.querySelector(".uitleg")
    && !!S && S.mode === "daily" && !S.expert && S.status === "playing" && !S.guesses.length && !gespeeld();
  function door(vanzelf){
    if (!html.classList.contains("eerstecasus")) return;
    try { localStorage.setItem(KEY, "1"); } catch(e){}
    werkBij();
    html.classList.add("nugokken");
    if (vanzelf) return;
    $("gInput").focus({ preventScroll: true });
  }
  /* de knop mag nooit onder de rand vallen (kleine telefoon, telefoon dwars, een veldweekblok erboven); de rest van de pagina kan
     nog verschuiven, dus een paar keer kijken en ophouden zodra de speler zelf scrolt */
  let kijkt = 0;
  function inZicht(){
    const nr = ++kijkt, kijk = () => {
      const k = $("raadNu"), b = $("tabbar"); if (nr !== kijkt || !k || VIEW !== "game") return;
      const r = k.getBoundingClientRect(), t = b.getBoundingClientRect(), rand = t.top > innerHeight / 2 ? t.top : innerHeight;
      if (r.bottom > rand - 12) window.scrollBy({ top: r.bottom - rand + 24, behavior: "auto" });
    };
    [50, 400, 1000, 2000].forEach(ms => setTimeout(kijk, ms));
  }
  for (const e of ["touchmove", "wheel", "keydown"]) addEventListener(e, () => { kijkt++; }, { passive: true });
  $("gInput").addEventListener("input", () => door(true));       // laptop: wie meteen typt, hoeft niet eerst op de knop

  /* na elke render, en als de uitleg open- of dichtgaat */
  function werkBij(){
    html.classList.toggle("geenexpert", !expert());
    const aan = actief(), li = document.querySelector("#clues li"), knop = $("raadNu");
    html.classList.toggle("eerstecasus", aan);
    if (S && (S.guesses.length || S.status !== "playing" || S.mode !== "daily")) html.classList.remove("nugokken");
    if (!aan){ if (knop) knop.remove(); }
    else if (li && !knop){
      const k = document.createElement("button");
      k.id = "raadNu"; k.className = "btn"; k.type = "button"; k.textContent = "Ik doe een gok"; k.onclick = () => door(false);
      li.querySelector("div").append(k);
      inZicht();
    }
    const wat = S ? [S.mode, S.caseNo, S.target, !!S.expert, S.status].join() : "";
    if (wat !== casus){ casus = wat; dicht(); }
    expertTip();
  }

  /* ---------- vraagtekens ---------- */
  let casus = "";
  const UITLEG = {
    wn: () => S.expert ? "Jij kiest hoeveel waarnemingen je opent. Hoe minder, hoe meer punten. Ze worden steeds specifieker: van de streek tot een kenmerk van het dier."
      : "Bij elke foute gok komt er een waarneming bij. Ze worden steeds specifieker: van de streek tot een kenmerk van het dier.",
    det: () => "Determineren is de soort op naam brengen. " + (S.expert ? "Je hebt één poging. Mis je, dan mag je nog één keer gokken." : "Je hebt vijf pogingen; hoe eerder goed, hoe meer punten."),
    tip: () => "Na elke foute gok krijg je één tip: iets wat jouw soort en de gezochte soort gemeen hebben, of waarin ze verschillen."
  };
  const knoppen = () => document.querySelectorAll("#gameView .vraag[data-vraag]");
  function dicht(){ knoppen().forEach(b => { b.setAttribute("aria-expanded", "false"); $(b.getAttribute("aria-controls")).hidden = true; }); }
  knoppen().forEach(b => b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") === "true", w = $(b.getAttribute("aria-controls"));
    dicht(); if (open) return;
    w.textContent = UITLEG[b.dataset.vraag](); w.hidden = false; b.setAttribute("aria-expanded", "true");
  }));

  return { werkBij, expert, actief: () => html.classList.contains("eerstecasus") };
})();
