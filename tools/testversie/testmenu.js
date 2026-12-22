/* Alleen in de testversie (rij 175): tik op de gele balk voor het testmenu. Laat zien wat er nog aankomt: Wrapped, het nieuwe
   uiterlijk en Vesti. De voorbeelden gebruiken de ?…=demo-adressen van de app zelf. */
(function(){
  "use strict";
  var BEWAARD = "testmenu:bewaard";
  var GROEPEN = [
    ["1 januari naspelen", [["Intro, dan Wrapped, dan pas Vesti", januari]]],
    ["Intro", [["Intro opnieuw, nieuw uiterlijk", function(){ intro("nieuw"); }], ["Intro opnieuw, oud uiterlijk", function(){ intro("oud"); }]]],
    ["Wrapped", [["Jouw Wrapped (voorbeeld)", "?wrapped=demo"], ["Met te weinig casussen", "?wrapped=demo&weinig=1"], ["Zonder spelersnaam", "?wrapped=demo&gast=1"]]],
    ["Vesti", [["Vesti stelt zich voor", "?vesti=demo&voorstellen=1"], ["Welkom en uitleg als nieuwe speler", nieuw], ["Bij een prestatie", "?prestatie=demo&vesti=demo"], ["Bij meerdere prestaties", "?prestatie=demo2&vesti=demo"],
      ["Bij de weekuitslag", "?week=demo&vesti=demo"], ["Bij een vol Vestiarium", "?meester=demo&stap=laag2&vesti=demo"], ["Bij de pushvraag", "?nachtegaal=demo&stap=kans&vesti=demo"], ["Nachtegaal verdiend", "?nachtegaal=demo&stap=vanjou&vesti=demo"]]],
    ["Podium in de ranglijst (kies daarna Ranglijst, Deze week)", [["1e, 2e en 3e", function(){ podium("123"); }], ["Gedeelde 1e plaats", function(){ podium("113"); }], ["Gedeelde 2e plaats", function(){ podium("122"); }],
      ["Drie keer 1e", function(){ podium("111"); }], ["Echte stand van de testdatabase", function(){ podium(""); }]]],
    ["Uiterlijk", [["Nieuw uiterlijk", "?uiterlijk=nieuw"], ["Oud uiterlijk", "?uiterlijk=oud"]]],
    ["Overig", [["Soortkennischeck", "?check=demo"], ["Gewoon spelen", "./"]]]
  ];
  function ga(q){ location.href = q === "./" ? "./" : "./" + q; }
  /* nieuwe speler: de huidige testspeler gaat opzij en komt terug via ‘Terug naar mijn testspeler’ */
  /* de intro speelt één keer per sessie; hiermee vergeet de app dat hij al geweest is */
  function intro(u){ sessionStorage.removeItem("vestigia:geopend"); ga("?uiterlijk=" + u); }
  /* podium: past alleen in beeld de punten van de bovenste vier aan, de testdatabase blijft zoals hij is */
  function podium(v){ v ? sessionStorage.setItem("testmenu:podium", v) : sessionStorage.removeItem("testmenu:podium"); ga("./"); }
  var echt = window.fetch;
  window.fetch = function(u){
    var v = sessionStorage.getItem("testmenu:podium"), p = echt.apply(this, arguments);
    if (!v || !/\/rpc\/leaderboard_range$/.test(String(u))) return p;
    return p.then(function(r){ return r.json().then(function(rijen){
      var basis = rijen.length > 3 ? +rijen[3].points : 0;
      if (Array.isArray(rijen) && rijen.length > 2) for (var i = 0; i < 3; i++){ rijen[i].points = basis + 8 - 2 * +v[i]; rijen[i].won = rijen[0].won; rijen[i].played = rijen[0].played; }
      return new Response(JSON.stringify(rijen), { status: 200, headers: { "Content-Type": "application/json" } });
    }); });
  };
  function opzij(){
    var alles = localStorage.getItem(BEWAARD);
    if (!alles){ var o = {}; for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); o[k] = localStorage.getItem(k); } alles = JSON.stringify(o); }
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem(BEWAARD, alles);
  }
  function nieuw(){ opzij(); ga("?vesti=demo"); }
  /* een bestaande speler die op 1 januari voor het eerst opent: niets gezien van de Wrapped of Vesti */
  function januari(){
    opzij();
    ["vestigia:tutorial", "vestigia:nav-b", "vestigia:welcomeLater"].forEach(function(k){ localStorage.setItem(k, "1"); });
    ga("?wrapped=demo&vanzelf=1");
  }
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
})();
