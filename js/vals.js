/* Vestigia – waarschuwing bij vals spelen (update 115, sparmoment 24 november 2026; keuzes Tom 29 november)
   De server (Vestigia-database 069) zet stil terug wat niet bij normaal spelen past, en houdt een trap bij:
   1e keer een waarschuwing, 2e keer een week uit de ranglijst, 3e keer geen ranglijstpunten en eikels tot het account
   wordt vrijgegeven. Alleen de waarschuwing gaat vanzelf; de 2e en 3e stap pas na overleg met Tom (vals_bevestig).
   Tom (29 november 22:19): zijn naam staat niet in de pop-ups.
   Deze app laat daar alleen de pop-up bij zien, één keer per stap (ook over je apparaten heen: vals_gezien).
   Popupregels: los, nooit twee tegelijk; de uitleg voor nieuwe spelers en de Wrapped gaan voor (prio 0,85).
   Bewust zonder Vesti: die hoort bij leuke momenten, niet bij een waarschuwing.
   Voorbeeld: ?vals=demo&stap=waarschuwing | week | blok | vrij */
"use strict";

const Vals = (() => {
  let demo = null;
  try { const q = new URLSearchParams(location.search); if (q.get("vals") === "demo") demo = q.get("stap") || "waarschuwing"; } catch(e){}
  const DEMO = {
    waarschuwing: { soort: "waarschuwing", id: "demo1" },
    week: { soort: "week", id: "demo2", tot: "2026-12-13" },
    blok: { soort: "blok", id: "demo3" },
    vrij: { soort: "vrij", id: "vrijdemo" }
  };
  const acc = () => typeof online !== "undefined" && online.enabled ? online.player() : null;
  let stand = null;

  const DAGEN = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
  const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
  const datum = s => { const d = new Date(s + "T12:00:00+01:00"); return `${DAGEN[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]}`; };

  const IC = {
    let: `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M12 3.2 2.6 19.5a1 1 0 0 0 .87 1.5h17.06a1 1 0 0 0 .87-1.5L12 3.2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5v5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.3" fill="currentColor"/></svg>`,
    week: `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M9 15h6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    slot: `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="15.6" r="1.6" fill="currentColor"/></svg>`,
    open: `<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="15.6" r="1.6" fill="currentColor"/></svg>`
  };
  const VERGISSING = "Denk je dat dit een vergissing is? Laat het de beheerder van Vestigia weten, dan wordt ernaar gekeken.";
  function inhoud(s){
    if (s.soort === "vrij") return { ic: IC.open, kl: "", kop: "Je account is vrijgegeven",
      tekst: "Je verdient weer gewoon ranglijstpunten en eikels, en je staat weer in de ranglijst. Wat je tijdens het slot speelde, telt niet mee.",
      fijn: null };
    if (s.soort === "blok") return { ic: IC.slot, kl: " rood", kop: "Je account staat op slot",
      tekst: "Er kwam voor de derde keer iets binnen dat niet bij normaal spelen past. Je kunt gewoon blijven spelen, maar je verdient geen ranglijstpunten en eikels meer tot je account wordt vrijgegeven. Wat je al had, blijft van jou.",
      fijn: VERGISSING };
    if (s.soort === "week") return { ic: IC.week, kl: " rood", kop: "Een week uit de ranglijst",
      tekst: `Er kwam opnieuw iets binnen dat niet bij normaal spelen past. Daarom sta je tot en met ${datum(s.tot)} niet in de ranglijsten en leagues. Voor die weken krijg je geen weekprijs, en die dagen tellen niet mee voor de maandprijs. Spelen, oefenen en eikels verdienen kan gewoon. Gebeurt het daarna nog een keer, dan kan je account op slot gaan.`,
      fijn: VERGISSING };
    return { ic: IC.let, kl: " let", kop: "Even een waarschuwing",
      tekst: "Er kwam iets bij de server binnen dat niet bij normaal spelen past, bijvoorbeeld platen of spellen die volgens de server niet bestaan. Dat telt niet mee en is teruggezet. Wat je eerlijk verdiende, blijft gewoon staan. Gebeurt het nog een keer, dan kun je een week uit de ranglijst gaan.",
      fijn: VERGISSING };
  }

  Wachtrij.voeg({ id: "vals", prio: 0.85,                  // los: na de uitleg en de Wrapped (0,8), vóór al het andere
    async kan(){
      if (demo){ stand = DEMO[demo] || DEMO.waarschuwing; return true; }
      const a = acc(); if (!a) return false;
      try { stand = await online.rpc("vals_status", { p_id: a.id, p_key: a.key }); }
      catch(e){ return false; }                            // 069 nog niet gedraaid, of geen internet
      return !!(stand && stand.soort);
    },
    toon(){
      const s = stand; if (!s) return;
      const c = inhoud(s), pop = $("wachtPop");
      if (!demo){ const a = acc(); if (a) online.rpc("vals_gezien", { p_id: a.id, p_key: a.key, p_melding: String(s.id) }).catch(() => {}); }
      $("wachtBody").innerHTML = `
        <div class="nw-stap"><span class="nw-ic vals-ic${c.kl}">${c.ic}</span><h2 id="wachtH">${esc(c.kop)}</h2><p>${esc(c.tekst)}</p></div>
        <div class="nw-knoppen vals-knop"><button class="btn" id="valsOk">Begrepen</button></div>
        ${c.fijn ? `<p class="fine vals-fijn">${esc(c.fijn)}</p>` : ""}`;
      $("valsOk").onclick = () => { pop.hidden = true; pop.classList.remove("nieuw"); };
      pop.classList.add("nieuw");
      pop.hidden = false;
      $("valsOk").focus();
    } });

  return { inhoud };
})();
