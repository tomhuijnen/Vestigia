/* Alleen in de testversie (rij 175): tik op de gele balk voor het testmenu. Hierin staat alleen wat nog bekeken moet worden.
   Afspraak (Tom, 23 december 2026): gaat iets live, dan gaat de knop ervoor hier meteen weg. De ?…=demo-adressen van de app
   blijven gewoon werken. Na 1 januari 2027 kan ook ‘1 januari naspelen’ weg; ‘Uiterlijk’ gaat weg met de noodknop. */
(function(){
  "use strict";
  var BEWAARD = "testmenu:bewaard";
  var GROEPEN = [
    ["1 januari naspelen", [["Intro, dan Wrapped, dan pas Vesti", januari]]],
    ["Uiterlijk", [["Nieuw uiterlijk", "?uiterlijk=nieuw"], ["Oud uiterlijk", "?uiterlijk=oud"]]],
    ["Inloggen met je e-mail (185)", [["1. Voeg een adres toe: Mijn profiel → Inloggen", "./"], ["2. Leeg apparaat: log in met dat adres", leegApparaat],
      ["3. Adres staat vast (doe alsof het er 8 dagen aan hangt)", adresVast], ["4. Melding: iemand anders voegde dit adres toe, of vroeg een ander aan", adresVreemd],
      ["5. Mailbox kwijt: na stap 3, Mijn profiel → Ander adres → Vraag een ander adres aan", "./"], ["6. Doe alsof die aanvraag 7 dagen geleden was", aanvraagOud],
      ["7. Robotcontrole: vraag altijd om een tik", robotProef("klik")], ["8. Robotcontrole: mislukt altijd", robotProef("fout")], ["9. Robotcontrole: weer gewoon", robotProef("")]]],
    ["Overig", [["Gewoon spelen", "./"]]]
  ];
  function ga(q){ location.href = q === "./" ? "./" : "./" + q; }
  /* de huidige testspeler gaat opzij en komt terug via ‘Terug naar mijn testspeler’ */
  function opzij(){
    var alles = localStorage.getItem(BEWAARD);
    if (!alles){ var o = {}; for (var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); o[k] = localStorage.getItem(k); } alles = JSON.stringify(o); }
    localStorage.clear(); sessionStorage.clear(); localStorage.setItem(BEWAARD, alles);
  }
  /* rij 185: speel eerst stap 1. Een adres staat na 7 dagen vast; de melding komt alleen in de eerste 7 dagen */
  function adresVast(){
    var p = online.player(); if (!p){ alert("Doe eerst stap 1."); return; }
    online.rpc("test_mail_vast", { p_id: p.id, p_key: p.key }).then(function(){ location.href = "./"; }, function(){ alert("Dat lukte niet. Heb je internet?"); });
  }
  function aanvraagOud(){
    var p = online.player(); if (!p){ alert("Doe eerst stap 1."); return; }
    online.rpc("test_aanvraag_oud", { p_id: p.id, p_key: p.key }).then(function(ja){ if (ja) location.href = "./"; else alert("Er loopt geen aanvraag. Doe eerst stap 5."); }, function(){ alert("Dat lukte niet. Heb je internet?"); });
  }
  function robotProef(wat){ return function(){ if (wat) localStorage.setItem("vestigia:robotProef", wat); else localStorage.removeItem("vestigia:robotProef"); location.href = "./"; }; }
  function adresVreemd(){ localStorage.removeItem("vestigia:mailGezien"); localStorage.removeItem("vestigia:mailGevraagd"); location.href = "./"; }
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
})();
