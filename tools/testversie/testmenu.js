/* Alleen in de testversie (rij 175): tik op de gele balk voor het testmenu. Hierin staat alleen wat nog bekeken moet worden.
   Afspraak (Tom, 23 december 2026): gaat iets live, dan gaat de knop ervoor hier meteen weg. De ?…=demo-adressen van de app
   blijven gewoon werken. Na 1 januari 2027 kan ook ‘1 januari naspelen’ weg; ‘Uiterlijk’ gaat weg met de noodknop. */
(function(){
  "use strict";
  var BEWAARD = "testmenu:bewaard";
  var OUD = "https://oud.vestigia-test.pages.dev/";
  var GROEPEN = [
    ["1 januari naspelen", [["Intro, dan Wrapped, dan pas Vesti", januari]]],
    ["Uiterlijk", [["Nieuw uiterlijk", "?uiterlijk=nieuw"], ["Oud uiterlijk", "?uiterlijk=oud"]]],
    ["Herhaalset en Vitrine (65)", [["Vandaag herhalen, met maanddoel (voorbeeld)", "?uiterlijk=nieuw&herhaal=demo&ga=herhalen"], ["Vitrine, goed gevuld (voorbeeld)", "?uiterlijk=nieuw&vitrine=demo&ga=vitrine"],
      ["Vitrine van een nieuwe speler (voorbeeld)", "?uiterlijk=nieuw&vitrine=demo&leeg=1&ga=vitrine"]]],
    ["Verhuizen (188)", [["1. Oud adres: maak hier een speler en speel iets", OUD + "?verhuis=uit"], ["2. Oud adres met de balk ‘Verhuis mee’", OUD + "?verhuis=balk"],
      ["3. Oud adres, alleen nog het loket", OUD + "?verhuis=loket"], ["Nieuw adres", "https://vestigia-test.pages.dev/"]]],
    ["Inloggen met je e-mail (185)", [["1. Voeg een adres toe: Mijn profiel → Inloggen", "./"], ["2. Leeg apparaat: log in met dat adres", leegApparaat]]],
    ["Overig", [["Gewoon spelen", "./"]]]
  ];
  function ga(q){ location.href = q === "./" || /^https:/.test(q) ? q : "./" + q; }
  /* de huidige testspeler gaat opzij en komt terug via ‘Terug naar mijn testspeler’ */
  function opzij(){
    var alles = localStorage.getItem(BEWAARD);
    if (!alles){ var o = {}; for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); o[k] = localStorage.getItem(k); } alles = JSON.stringify(o); }
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem(BEWAARD, alles);
  }
  /* een bestaande speler die op 1 januari voor het eerst opent: niets gezien van de Wrapped of Vesti */
  function januari(){
    opzij();
    ["vestigia:tutorial", "vestigia:nav-b", "vestigia:welcomeLater"].forEach(function(k){ localStorage.setItem(k, "1"); });
    ga("?wrapped=demo&vanzelf=1");
  }
  /* alsof je Vestigia op een nieuwe telefoon opent; je testspeler komt terug via ‘Terug naar mijn testspeler’ */
  function leegApparaat(){ opzij(); ga("./"); }
  function terug(){
    var o = JSON.parse(localStorage.getItem(BEWAARD) || "{}");
    localStorage.clear(); sessionStorage.clear(); Object.keys(o).forEach(function(k){ localStorage.setItem(k, o[k]); }); ga("./");
  }
  function menu(){
    if (document.getElementById("testmenu")) return dicht();
    var m = document.createElement("div"); m.id = "testmenu"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Testmenu");
    var groepen = GROEPEN.slice();
    if (localStorage.getItem(BEWAARD)) groepen.unshift(["Je testspeler staat even opzij", [["Terug naar mijn testspeler", terug]]]);
    groepen.forEach(function(g){
      var h = document.createElement("h3"); h.textContent = g[0]; m.appendChild(h);
      g[1].forEach(function(r){ var b = document.createElement("button"); b.type = "button"; b.textContent = r[0]; b.onclick = function(){ typeof r[1] === "function" ? r[1]() : ga(r[1]); }; m.appendChild(b); });
    });
    var s = document.createElement("button"); s.type = "button"; s.className = "sluit"; s.textContent = "Sluiten"; s.onclick = dicht; m.appendChild(s);
    document.documentElement.appendChild(m);
  }
  function dicht(){ var m = document.getElementById("testmenu"); if (m) m.remove(); }
  document.querySelector(".testbalk").addEventListener("click", menu);
  /* ?ga=herhalen of ?ga=vitrine: meteen naar het scherm waar het om gaat, zodra de intro en de pop-ups weg zijn */
  var naar = new URLSearchParams(location.search).get("ga");
  if (naar) var kijk = setInterval(function(){
    if (typeof Wachtrij === "undefined" || typeof Spelen === "undefined" || Wachtrij.ietsOpen()) return;
    clearInterval(kijk);
    if (naar === "herhalen") Spelen.kiesEerst(null, true);
    if (naar === "vitrine"){ showDex(); var b = document.querySelector('#vtTabs [data-tab="vitrine"]'); if (b) b.click(); }
  }, 400);
})();
