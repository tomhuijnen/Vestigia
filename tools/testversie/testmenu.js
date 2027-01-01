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
    ["Verhuizen (188)", [["1. Oud adres: maak hier een speler en speel iets", OUD + "?verhuis=uit"], ["2. Oud adres met de balk ‘Verhuis mee’", OUD + "?verhuis=balk"],
      ["3. Oud adres, alleen nog het loket", OUD + "?verhuis=loket"], ["Nieuw adres", "https://vestigia-test.pages.dev/"]]],
    ["Inloggen met je e-mail (185)", [["1. Voeg een adres toe: Mijn profiel → Inloggen", "./"], ["2. Leeg apparaat: log in met dat adres", leegApparaat],
      ["3. Adres staat vast (doe alsof het er 8 dagen aan hangt)", adresVast], ["4. Melding: iemand anders voegde dit adres toe, of vroeg een ander aan", adresVreemd],
      ["5. Mailbox kwijt: na stap 3, Mijn profiel → Ander adres → Vraag een ander adres aan", "./"], ["6. Doe alsof die aanvraag 7 dagen geleden was", aanvraagOud],
      ["7. Robotcontrole: vraag altijd om een tik", robotProef("klik")], ["8. Robotcontrole: mislukt altijd", robotProef("fout")], ["9. Robotcontrole: weer gewoon", robotProef("")]]],
    ["Organisaties (190)", [["1. Manager van een adviesbureau (8 spelers)", nep("Nep-Merel")], ["2. Gewone speler bij dat bureau", nep("Nep-Otter")], ["3. Manager van een school, stand Rustig (3 spelers)", nep("Nep-Adder")],
      ["4. Nieuwe collega: open een uitnodiging van de manager", nodig("manager")], ["5. Nieuwe collega: open de link van een collega (manager keurt goed)", nodig("collega")],
      ["Gevuld voorbeeld met 12 spelers", "?uiterlijk=nieuw&org=demo&ga=organisatie"]]],
    ["Storing en instellingen (304)", [["Storing nabootsen (10 minuten)", storingAan], ["Hoe vaak is een storing opgevangen?", storingTel], ["Storing uit", storingUit], ["Welke versie draait nu?", welke]]],
    ["Overig", [["Gewoon spelen", "./"]]]
  ];
  function ga(q){ location.href = q === "./" || /^https:/.test(q) ? q : "./" + q; }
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
  /* speel als een nepspeler uit de testdatabase; je eigen testspeler gaat opzij */
  function nep(naam){ return function(){
    var c = window.VESTIGIA_CONFIG;
    fetch(c.supabaseUrl + "/rest/v1/rpc/test_nepspeler", { method: "POST", headers: { apikey: c.supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify({ p_naam: naam }) })
      .then(function(r){ return r.json(); }).then(function(id){
        if (typeof id !== "string") throw 0;
        opzij();
        ["vestigia:tutorial", "vestigia:nav-b", "vestigia:welcomeLater", "vestigia:wrapped-gezien", "vestigia:nieuw:vesti"].forEach(function(k){ localStorage.setItem(k, "1"); });
        localStorage.setItem("vestigia:player", JSON.stringify({ id: id, key: naam.toLowerCase(), name: naam }));
        ga("?uiterlijk=nieuw&ga=organisatie");
      }).catch(function(){ alert("Deze nepspeler laadt nu niet. Probeer het zo nog eens."); });
  }; }
  /* rij 190 stap 2: een verse uitnodiging op een leeg apparaat */
  function nodig(soort){ return function(){
    var c = window.VESTIGIA_CONFIG;
    fetch(c.supabaseUrl + "/rest/v1/rpc/test_uitnodiging", { method: "POST", headers: { apikey: c.supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify({ p_soort: soort }) })
      .then(function(r){ return r.json(); }).then(function(code){ if (typeof code !== "string") throw 0; opzij(); ga("?uiterlijk=nieuw&uitnodiging=" + code); })
      .catch(function(){ alert("De uitnodiging laadt nu niet. Probeer het zo nog eens."); });
  }; }
  /* alsof je Vestigia op een nieuwe telefoon opent; je testspeler komt terug via ‘Terug naar mijn testspeler’ */
  function leegApparaat(){ opzij(); ga("./"); }
  function terug(){
    var o = JSON.parse(localStorage.getItem(BEWAARD) || "{}");
    localStorage.clear(); sessionStorage.clear(); Object.keys(o).forEach(function(k){ localStorage.setItem(k, o[k]); }); ga("./");
  }
  /* rij 304: de service worker van de testversie (tools/testversie.mjs) kijkt in deze cache */
  function storingAan(){
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller){ alert("De app is nog niet bewaard. Sluit hem, open hem opnieuw en probeer het nog eens."); return; }
    caches.delete("vestigia-test-storing").then(function(){ return caches.open("vestigia-test-storing"); })
      .then(function(c){ return c.put("/__storing-tot", new Response(String(Date.now() + 600000))); })
      .then(function(){ alert("Storing staat 10 minuten aan. Sluit de app helemaal en open hem opnieuw."); dicht(); });
  }
  function storingTel(){
    caches.match("/__storing-geteld").then(function(r){ return r ? r.text() : "0"; }).then(function(n){ alert("Storing opgevangen: " + n + " keer."); });
  }
  function storingUit(){ caches.delete("vestigia-test-storing").then(function(){ alert("Storing staat uit."); }); }
  function welke(){
    var tijd = function(v){ return v ? v.slice(6, 8) + "-" + v.slice(4, 6) + " om " + v.slice(8, 10) + ":" + v.slice(10, 12) : "onbekend (oud)"; };
    var app = document.querySelector('script[src^="js/app.js"]');
    alert("App: " + tijd(app && app.src.split("?v=")[1]) + "\nInstellingen: " + tijd(window.VESTIGIA_CONFIG.versie));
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
    if (naar !== "organisatie") clearInterval(kijk);
    if (naar === "organisatie"){ if (!Org.data()) return; clearInterval(kijk); Org.toon(); return; }
    if (naar === "herhalen") Spelen.kiesEerst(null, true);
    if (naar === "vitrine"){ showDex(); var b = document.querySelector('#vtTabs [data-tab="vitrine"]'); if (b) b.click(); }
  }, 400);
})();
