/* Vestigia – bibliotheek (update 50, december 2026)
   Een oude boekenkast met negen leren boeken: per diergroep álle beschermde soorten van Nederland, ook die niet in het
   spel zitten (met de reden, die Tom zelf schrijft). De pagina zelf staat in bibliotheek.html en draait in een iframe
   boven de app, zodat haar eigen stijl (oude boeken, papier) nergens met de app botst. Dit bestand opent en sluit dat
   iframe en is de brug: de bibliotheek vraagt hier wie er speelt, welke soorten je hebt, of er een casus loopt, je
   saldo, en opent hier de la.
   Afspraken (Tom, 1 december 2026):
   - Alle soorten zijn te lezen, maar de bibliotheek is dicht zolang er een casus loopt (dagcasus waaraan je begon,
     oefencasus of duelronde): anders zoek je het antwoord gewoon op.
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

  /* loopt er een casus? Een dagcasus telt pas als je eraan begon (een gok of een extra waarneming). */
  function loopt(){
    if (typeof S === "undefined" || !S || S.status !== "playing") return lopendeOefencasus();
    if (S.mode === "duel" || S.mode === "free") return true;
    if (S.mode === "daily") return (S.guesses && S.guesses.length > 0) || S.revealed > 1;
    return false;
  }
  /* de vaste oefencasus (update 82 b) staat ook in je opslag als hij niet in beeld is */
  function lopendeOefencasus(){ try { const st = store.get(); return !!(st && st.oefen && st.oefen.target); } catch(e){ return false; } }

  const brug = {
    speler,
    dex: () => { try { return store.get().dex || {}; } catch(e){ return {}; } },
    loopt,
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
    sluit: () => sluit()
  };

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
  }
  function sluit(){
    if (!laag) return;
    laag.hidden = true;
    document.documentElement.classList.remove("bieb-open");
    if (typeof Profiel !== "undefined" && Profiel.saldoInKop) Profiel.saldoInKop();
    if (terugFocus && terugFocus.focus) terugFocus.focus({ preventScroll: true });
  }
  return { open, sluit, brug };
})();
