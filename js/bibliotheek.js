/* Vestigia – bibliotheek (update 50, december 2026)
   Een oude boekenkast met negen leren boeken: per diergroep álle beschermde soorten van Nederland, ook die niet in het
   spel zitten (met de reden, die Tom zelf schrijft). De pagina zelf staat in bibliotheek.html en draait in een iframe
   boven de app, zodat haar eigen stijl (oude boeken, papier) nergens met de app botst. Dit bestand opent en sluit dat
   iframe en is de brug: de bibliotheek vraagt hier wie er speelt, welke soorten je hebt, of er een casus loopt, je
   saldo, en opent hier de la.
   Afspraken (Tom, 1 december 2026):
   - Alle soorten zijn te lezen, maar de bibliotheek is dicht zolang er een casus loopt (dagcasus waaraan je begon,
     oefencasus of duelronde): anders zoek je het antwoord gewoon op.
   - 6 december 2026: in dat slotscherm kun je je casus ook opgeven om de bibliotheek te openen. Opgeven telt als niet
     gevonden (lopendeCasussen en geefLopendeOp in spel.js).
   - Onder de kast twee lades: één keer een la openen. De ene heeft 10 eikels, de andere is leeg; de server kiest welke
     (SQL 071, bieb_la_open), daarna zitten ze op slot.
   - Bij een soort die je nog niet hebt: ‘Oefen met …’ voor de hele oefengroep, nooit voor de soort zelf. */
"use strict";

const Bibliotheek = (() => {
  let laag = null, frame = null, terugFocus = null;
  const stamp = (() => { const s = document.querySelector('script[src*="js/bibliotheek.js"]'); const m = s && /\?v=([\w-]+)/.exec(s.src); return m ? m[1] : ""; })();
  const speler = () => !!(typeof online !== "undefined" && online.enabled && online.player());
  const args = extra => Object.assign({ p_id: online.player().id, p_key: online.player().key }, extra || {});
  const leesJson = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };

  /* loopt er een casus? Een dagcasus telt pas als je eraan begon (een gok of een extra waarneming). Ook wat bewaard nog
     openstaat telt mee: je vaste oefencasus (update 82 b), een begonnen dagcasus, een weggeklikte duelcasus. */
  function lopend(){ try { return typeof lopendeCasussen === "function" ? lopendeCasussen() : []; } catch(e){ return []; } }
  const loopt = () => lopend().length > 0;
  /* welke soorten casus, voor de tekst in het slotscherm: ["dag", "oefen", "duel"] in die volgorde, elk één keer */
  const soorten = () => { const s = new Set(lopend().map(c => c.soort)); return ["dag", "oefen", "duel"].filter(x => s.has(x)); };
  function geefOp(){ try { geefLopendeOp(); } catch(e){ console.error(e); } return !loopt(); }

  const brug = {
    speler,
    dex: () => { try { return store.get().dex || {}; } catch(e){ return {}; } },
    loopt, soorten, geefOp,
    saldo: () => { if (!speler()) return null; const w = leesJson("vestigia:wallet"); return w ? w.saldo : null; },
    saldoVoor() { return this.saldo(); },
    ververs: () => { if (typeof Profiel !== "undefined" && Profiel.haalAlles) Profiel.haalAlles().then(() => Profiel.saldoInKop && Profiel.saldoInKop()).catch(() => {}); },
    laStatus: async () => {
      if (!speler()) return null;
      const r = await online.rpc("bieb_la_status", args()); const v = Array.isArray(r) ? r[0] : r;
      return v || null;
    },
    laOpen: async la => {
      const r = await online.rpc("bieb_la_open", args({ p_la: la })); const v = Array.isArray(r) ? r[0] : r;
      return v || null;
    },
    oefenLabel: g => { const og = OEFENGROEP_VAN[g]; return og && OEFENGROEPEN[og] ? `Oefen met ${OEFENGROEPEN[og].naam.toLowerCase()}` : "Oefen met alle soorten"; },
    oefen: g => { sluit(); const og = OEFENGROEP_VAN[g] || null; startFree({ g: og, nieuw: false }); window.scrollTo({ top: 0, behavior: "auto" }); },
    sluit: () => sluit(),
    /* update 176: een soortpagina staat open (bekeken-log, stil) */
    bekeken: id => { try { if (typeof online !== "undefined" && online.bekeken) online.bekeken(id, "bibliotheek"); } catch(e){} }
  };

  /* bugjacht 6 december: de terugknop van Android (of het veeggebaar) sloot de hele app, want de bibliotheek had geen eigen
     stap in de geschiedenis. Nu: terug = eerst het boek dicht (naar de kast), nog eens terug = de bibliotheek dicht. Kwam je via
     het menu, dan haalt dat menu eerst zijn eigen stap weg (history.back in kop.js); pas daarna zetten we die van ons. */
  let wachtOpMenu = false;
  const onzeStap = () => !!(history.state && history.state.vestigiaBieb);
  function zetStap(){ try { if (!onzeStap()) history.pushState({ vestigiaBieb: true }, ""); } catch(e){} }
  function stapErbij(){
    if (history.state && history.state.vestigiaMenu){
      wachtOpMenu = true;
      const na = () => { wachtOpMenu = false; if (laag && !laag.hidden) zetStap(); };
      window.addEventListener("popstate", na, { once: true });
      setTimeout(() => { if (wachtOpMenu){ window.removeEventListener("popstate", na); na(); } }, 600);   // vangnet
    } else zetStap();
  }
  /* terug: binnen de bibliotheek eerst het boek dicht; anders de bibliotheek dicht */
  function terugStap(){
    let binnen = false; try { binnen = !!(frame.contentWindow.biebTerug && frame.contentWindow.biebTerug()); } catch(e){}
    if (binnen) zetStap(); else sluit(true);
  }
  window.addEventListener("popstate", () => { if (!wachtOpMenu && laag && !laag.hidden) terugStap(); });
  /* Escape terwijl de focus nog in de app zelf staat (het iframe vangt hem anders zelf af) */
  document.addEventListener("keydown", e => { if (e.key === "Escape" && laag && !laag.hidden){ e.preventDefault(); if (onzeStap()) history.back(); else terugStap(); } });

  function open(){
    terugFocus = document.activeElement;
    if (!laag){
      laag = document.createElement("div");
      laag.className = "bieblaag"; laag.setAttribute("role", "dialog"); laag.setAttribute("aria-label", "Bibliotheek");
      frame = document.createElement("iframe");
      frame.title = "Bibliotheek"; frame.src = "bibliotheek.html" + (stamp ? "?v=" + stamp : "");
      laag.appendChild(frame); document.body.appendChild(laag);
      frame.addEventListener("load", () => { try { frame.contentWindow.focus(); } catch(e){} });
    } else {
      laag.hidden = false;
      try { frame.contentWindow.biebOpnieuw && frame.contentWindow.biebOpnieuw(); frame.contentWindow.focus(); } catch(e){}
    }
    document.documentElement.classList.add("bieb-open");
    stapErbij();
  }
  /* uitGeschiedenis = de terugknop deed het al; anders onze stap zelf weghalen */
  function sluit(uitGeschiedenis){
    if (!laag || laag.hidden) return;
    laag.hidden = true;
    if (uitGeschiedenis !== true && onzeStap()) try { history.back(); } catch(e){}
    document.documentElement.classList.remove("bieb-open");
    if (typeof Profiel !== "undefined" && Profiel.saldoInKop) Profiel.saldoInKop();
    if (terugFocus && terugFocus.focus) terugFocus.focus({ preventScroll: true });
  }
  return { open, sluit, brug };
})();
