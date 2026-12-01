/* Vestigia – bibliotheek (update 50)
   Acht leren boeken plus één voor overige ongewervelden, met álle beschermde soorten van Nederland. Soorten uit het spel
   komen uit data/soorten.js; hieronder staan alleen de boeken, de soorten die NIET in het spel zitten (met de reden)
   en de teksten per soort.

   BIEB_NIET  beschermde soorten die niet in het spel zitten. Bron: Lijst beschermde soorten Omgevingswet (NatuurInclusief,
              stand 1 oktober 2025). Vogels: Daans lijst (Lijst_beschermde_soorten_Vestigia.xlsx, 68 vogels die niet in het spel zitten). Velden: g diergroep (O = overige ongewervelden) · n naam ·
              s wetenschappelijke naam (mag leeg) · r HR / BAL / BERN / VR · kort het woordje in het register ·
              reden Toms tekst ‘Waarom niet in Vestigia?’ (null = nog niet geschreven; dan staat er ‘De reden volgt.’) ·
              optioneel fam, rl (Rode Lijst), maten [[naam, waarde]], extra [alinea's], bron.
   BIEB_TEKST tekst per soort uit het spel, op id. Alleen uit de vaste bronnen (Zodion, RAVON, Sovon, Vogelbescherming,
              BIJ12, De Vlinderstichting, EIS) en nooit zinnen uit een casus. Velden: fam · rl · maten · intro ·
              prent (naam van een tekening in bibliotheek.html, mag leeg) · herkenning [[kopje, tekst]] · leefgebied [alinea's] ·
              kal [[label, 12 letters]] · na (alinea na de kalender) · bescherming [alinea's] · veld [punten] · kal2 · bronnen.
              Kalenderletters: 0 leeg · j jongen · b boven/actief · m maïs/graan · r rust · x kwetsbaar · w werken mag.
              Een soort zonder tekst krijgt ‘Deze bladzijde wordt nog geschreven.’ */
"use strict";

const BIEB_DELEN = [
  { g:"Z", t:"Zoogdieren", rom:"I",    k:"#6b1f17", k2:"#43110b", i:"paw",     h:226, r:0 },
  { g:"R", t:"Reptielen",  rom:"II",   k:"#3e4f2a", k2:"#263218", i:"slang",   h:212, r:0 },
  { g:"A", t:"Amfibieën",  rom:"III",  k:"#2f5a4a", k2:"#1a372d", i:"kikker",  h:232, r:0 },
  { g:"F", t:"Vissen",     rom:"IV",   k:"#24485f", k2:"#132a3a", i:"vis",     h:206, r:0 },
  { g:"B", t:"Vogels",     rom:"V",    k:"#1f2f55", k2:"#111b34", i:"veer",    h:238, r:0 },
  { g:"V", t:"Vlinders",   rom:"VI",   k:"#7a4a1e", k2:"#4c2d10", i:"vlinder", h:212, r:0 },
  { g:"L", t:"Libellen",   rom:"VII",  k:"#4f3a63", k2:"#2f213e", i:"libel",   h:222, r:0 },
  { g:"K", t:"Kevers",     rom:"VIII", k:"#3b2a1c", k2:"#21160c", i:"kever",   h:198, r:-3 },
  { g:"O", t:"Overige ongewervelden", kort:"Overige", rom:"IX", k:"#5a4b2b", k2:"#382d17", i:"schelp", h:188, r:-5 }
];
const BIEB_STATUS = { HR:"Streng beschermd (EU)", BAL:"Nationaal beschermd", BERN:"Streng beschermd (Bern)", VR:"Vogel · beschermd" };

const BIEB_NIET = [
  /* vogels: Daans lijst (128 vogels, 1 dec 2026, Tom koos optie c); alle wilde vogels zijn beschermd (Vogelrichtlijn) */
  { g:"B", n:"Aalscholver", fam:"Aalscholvers", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Bergeend", fam:"Eenden", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Bijeneter", fam:"Bijeneters", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Blauwe kiekendief", fam:"Havikachtigen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Bontbekplevier", fam:"Plevieren", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Bruine kiekendief", fam:"Havikachtigen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Buidelmees", fam:"Buidelmezen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Dwerggans", fam:"Eenden", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Dwergstern", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Frater", fam:"Vinken", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Geelgors", fam:"Gorzen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Geelpootmeeuw", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Grauwe kiekendief", fam:"Havikachtigen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Grauwe klauwier", fam:"Klauwieren", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Grote karekiet", fam:"Rietzangers", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Grote mantelmeeuw", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Grote stern", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Grote zilverreiger", fam:"Reigers", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Keep", fam:"Vinken", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kemphaan", fam:"Strandlopers en snippen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kleine mantelmeeuw", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kleine rietgans", fam:"Eenden", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kleine zilverreiger", fam:"Reigers", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kleine zwaan", fam:"Eenden", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kleinst waterhoen", fam:"Rallen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kluut", fam:"Steltlopers", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kokmeeuw", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kraanvogel", fam:"Kraanvogels", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kramsvogel", fam:"Lijsters", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kuifmees", fam:"Mezen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kwak", fam:"Reigers", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Kwartel", fam:"Fazanten", r:"VR", kort:"lijker", reden:null },
  { g:"B", n:"Lachstern", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Lepelaar", fam:"Ibissen en lepelaars", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Matkop", fam:"Mezen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Middelste bonte specht", fam:"Spechten", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Middelste zaagbek", fam:"Eenden", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Nachtzwaluw", fam:"Nachtzwaluwen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Noordse stern", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Oeverloper", fam:"Strandlopers en snippen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Paapje", fam:"Vliegenvangers", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Pontische meeuw", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Porseleinhoen", fam:"Rallen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Purperreiger", fam:"Reigers", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Regenwulp", fam:"Strandlopers en snippen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Reuzenstern", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Ringmus", fam:"Mussen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Rode wouw", fam:"Havikachtigen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Roerdomp", fam:"Reigers", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Roodhalsfuut", fam:"Futen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Smelleken", fam:"Valkachtigen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Stormmeeuw", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Strandplevier", fam:"Plevieren", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Tureluur", fam:"Strandlopers en snippen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Veldleeuwerik", fam:"Leeuweriken", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Velduil", fam:"Uilen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Visarend", fam:"Visarenden", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Visdief", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Waterspreeuw", fam:"Waterspreeuwen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Wilde zwaan", fam:"Eenden", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Witvleugelstern", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Witwangstern", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Wulp", fam:"Strandlopers en snippen", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Zilvermeeuw", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Zomertaling", fam:"Eenden", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Zomertortel", fam:"Duiven", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Zwarte stern", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  { g:"B", n:"Zwartkopmeeuw", fam:"Meeuwen en sterns", r:"VR", kort:"niet in het spel", reden:null },
  /* overige groepen: Lijst beschermde soorten Omgevingswet, stand 1 oktober 2025 */
  { g:"Z", n:"Bultrug", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Dwergpotvis", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Dwergvinvis", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Gestreepte dolfijn", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Gewone dolfijn", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Gewone spitsdolfijn", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Gewone vinvis", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Griend", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Grijze dolfijn", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Hille (butskop)", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Kleine zwaardwalvis", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Narwal", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Noordse vinvis", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Orca", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Potvis", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Spitsdolfijn van Gray", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Witflankdolfijn", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Witte dolfijn", r:"HR", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"Z", n:"Walrus", r:"BERN", kort:"dwaalgast", reden:null },   // voorstel: Dwaalgast
  { g:"Z", n:"Lynx", r:"HR", kort:"verdwenen", reden:null },   // voorstel: Komt niet (meer) in NL voor
  { g:"Z", n:"Grote hoefijzerneus", r:"HR", kort:"dwaalgast", reden:null },   // voorstel: Dwaalgast of verdwenen
  { g:"Z", n:"Kleine hoefijzerneus", r:"HR", kort:"dwaalgast", reden:null },   // voorstel: Dwaalgast of verdwenen
  { g:"Z", n:"Noordse vleermuis", r:"HR", kort:"dwaalgast", reden:null },   // voorstel: Dwaalgast of verdwenen
  { g:"Z", n:"Bechsteins vleermuis", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig in het veldwerk
  { g:"Z", n:"Bosvleermuis", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig in het veldwerk
  { g:"Z", n:"Mopsvleermuis", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig in het veldwerk
  { g:"Z", n:"Vale vleermuis", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig in het veldwerk
  { g:"Z", n:"Grote rosse vleermuis", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig in het veldwerk
  { g:"Z", n:"Brandts vleermuis", s:"Myotis brandtii", r:"HR", kort:"tweeling", rl:"onvoldoende gegevens", fam:"Gladneuzen", bron:"Zodion, soortpagina Brandts vleermuis",
    maten:[["Kop-romp","tot 51 mm"],["Gewicht","4–10 g"],["Spanwijdte","19–24 cm"]],
    reden:"In het veld is hij niet te onderscheiden van de gewone baardvleermuis. Op de batdetector lijken hun geluiden sterk op elkaar, en de goudgele vacht is niet altijd betrouwbaar. Zeker weet je het alleen aan het gebit of, bij mannetjes, aan de penis. Een casus zou dus altijd een gok tussen twee soorten zijn.",
    extra:["Omdat hij zo lastig te herkennen is, is zijn verspreiding onzeker. Bevestigde waarnemingen komen vooral uit Oost-Overijssel, Gelderland en Zuid-Limburg. In de winter zoekt hij koude plekken op, zoals groeven, grotten, mijnen en bunkers."] },   // voorstel: Tweeling: in het veld niet te onderscheiden (voorbeeldtekst staat in de preview)
  { g:"Z", n:"Kleine dwergvleermuis", r:"HR", kort:"binnenkort", reden:null },   // voorstel: Komt binnenkort (update 139)
  { g:"Z", n:"Ondergrondse woelmuis", r:"BAL", kort:"tweeling", reden:null },   // voorstel: Alleen in de hand of aan het gebit te onderscheiden
  { g:"Z", n:"Tweekleurige bosspitsmuis", r:"BAL", kort:"tweeling", reden:null },   // voorstel: Alleen in de hand of aan het gebit te onderscheiden
  { g:"Z", n:"Veldspitsmuis", r:"BAL", kort:"tweeling", reden:null },   // voorstel: Alleen in de hand of aan het gebit te onderscheiden
  { g:"Z", n:"Molmuis", r:"BAL", kort:"zie woelrat", reden:null },   // voorstel: Zelfde soort als de woelrat (landvorm)
  { g:"R", n:"Dikkopschildpad", r:"BERN", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"R", n:"Kemps' zeeschildpad", r:"BERN", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"R", n:"Lederschildpad", r:"BERN", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"R", n:"Soepschildpad", r:"BERN", kort:"zeldzame gast", reden:null },   // voorstel: Zeldzame gast op zee of aangespoeld
  { g:"V", n:"Grote vuurvlinder", r:"HR", kort:"binnenkort", reden:null },   // voorstel: Komt binnenkort (update 139)
  { g:"V", n:"Gentiaanblauwtje", r:"BAL", kort:"binnenkort", reden:null },   // voorstel: Komt binnenkort (update 139)
  { g:"V", n:"Iepenpage", r:"BAL", kort:"binnenkort", reden:null },   // voorstel: Komt binnenkort (update 139)
  { g:"V", n:"Sleedoornpage", r:"BAL", kort:"binnenkort", reden:null },   // voorstel: Komt binnenkort (update 139)
  { g:"V", n:"Apollovlinder", r:"HR", kort:"dwaalgast", reden:null },   // voorstel: Dwaalgast of verdwenen
  { g:"V", n:"Boszandoog", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Moerasparelmoervlinder", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Tijmblauwtje", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Zilverstreephooibeestje", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Aardbeivlinder", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Bosparelmoervlinder", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Bruin dikkopje", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Bruine eikenpage", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Duinparelmoervlinder", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Grote parelmoervlinder", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Kleine heivlinder", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Kommavlinder", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Spiegeldikkopje", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Veenbesblauwtje", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Veenbesparelmoervlinder", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Veenhooibeestje", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Veldparelmoervlinder", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"V", n:"Zilveren maan", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"L", n:"Gaffellibel", r:"HR", kort:"binnenkort", reden:null },   // voorstel: Komt binnenkort (update 139)
  { g:"L", n:"Groene glazenmaker", r:"HR", kort:"binnenkort", reden:null },   // voorstel: Komt binnenkort (update 139)
  { g:"L", n:"Oostelijke witsnuitlibel", r:"HR", kort:"tweeling", reden:null },   // voorstel: Tweeling van gevlekte/sierlijke witsnuitlibel
  { g:"L", n:"Bronslibel", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"L", n:"Noordse winterjuffer", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"L", n:"Mercuurwaterjuffer", r:"BERN", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"L", n:"Donkere waterjuffer", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"L", n:"Gevlekte glanslibel", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"L", n:"Gewone bronlibel", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"L", n:"Hoogveenglanslibel", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"L", n:"Kempense heidelibel", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"L", n:"Speerwaterjuffer", r:"BAL", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"K", n:"Brede geelrandwaterroofkever", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"K", n:"Gestreepte waterroofkever", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"K", n:"Juchtleerkever", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"K", n:"Heldenbok", r:"HR", kort:"zeldzaam", reden:null },   // voorstel: Zeldzaam, weinig bekend bij spelers
  { g:"O", n:"Oeveraas", r:"HR", kort:"niet in het spel", reden:null },   // voorstel: Diergroep zit niet in het spel
  { g:"O", n:"Bataafse stroommossel", r:"HR", kort:"niet in het spel", reden:null },   // voorstel: Diergroep zit niet in het spel
  { g:"O", n:"Platte schijfhoren", r:"HR", kort:"niet in het spel", reden:null },   // voorstel: Diergroep zit niet in het spel
  { g:"O", n:"Europese rivierkreeft", r:"BAL", kort:"niet in het spel", reden:null },   // voorstel: Diergroep zit niet in het spel
];

const BIEB_TEKST = {
  das: { fam:"Marterachtigen", rl:"niet bedreigd", prent:"das",
    maten:[["Kop-romp","65–80 cm"],["Staart","12–19 cm"],["Gewicht","6,6–16,7 kg"]],
    intro:"De das is de grootste marterachtige van ons land: een zwaar, laag gebouwd dier met een brede kop met zwart-witte strepen. Je krijgt hem zelden te zien, want hij komt pas in de schemering naar buiten. Daarom herken je hem in het veld vooral aan wat hij achterlaat.",
    herkenning:[
      ["Prent","Halvemaanvormig, met vijf ovale tenen naast elkaar en een niervormig kussen, 5 tot 6 cm breed. Hij loopt schommelend of in draf, nooit met de sprongen van een marter."],
      ["Burcht","Meestal 3 tot 10 pijpen, oude burchten soms meer dan 50. De pijpen zijn iets breder dan hoog (25–30 cm). Bij de ingangen ligt veel zand én gemorst nestmateriaal: zo onderscheid je hem van een vossenhol."],
      ["Latrines","Een das poept in zelfgegraven putjes van 10 tot 15 cm diep. Een latrine kan honderden putjes tellen en tot 400 m² beslaan; de mannetjes gebruiken vooral die aan de grens van het territorium."],
      ["Haren en wissels","Haren van 7 tot 10 cm, stug en driekleurig: licht aan de basis, dan een zwarte band en een zilvergrijze punt. Ze blijven vaak hangen aan prikkeldraad op een wissel, de vaste looppaden die bij oude burchten 20 tot 30 cm breed zijn."]],
    leefgebied:[
      "De das houdt van een kleinschalig landschap met bosjes, houtwallen, akkers en grasland. Hij graaft in zand of löss, en het grondwater moet minstens anderhalve meter diep zitten: in klei en veen woont hij niet. Je vindt hem vooral op de Veluwe, in oostelijk Noord-Brabant en in Zuid-Limburg.",
      "Een familiegroep van gemiddeld drie à vier dassen deelt een territorium van zo'n 30 ha in een goed gebied tot 150 ha in een arm gebied. Hun hoofdvoedsel zijn regenwormen, die ze 's nachts in kort grasland zoeken, meestal binnen 1 à 2 km van de burcht."],
    kal:[["Jongen in de burcht (geboren feb–mrt, 6–8 weken onder de grond)","0jjj00000000"],["Jongen bovengronds, gespeend na 12 weken","000bbb000000"],
         ["Weken weg van de hoofdburcht, op rijp graan en maïs","0000000mmm00"],["Bij kou soms dagen in de burcht (geen winterslaap)","rr000000000r"]],
    na:"Bijzonder is de uitgestelde innesteling: de das paart meestal in februari, maar de bevruchte eicel nestelt zich pas in december in. Daardoor komen de jongen toch weer in februari of maart ter wereld.",
    bescherming:["De das is nationaal beschermd onder de Omgevingswet (bijlage IX). Rond 1900 leefden er zo'n 12.000 in Nederland, in 1960 nog maar 1.200 door vervolging en ruilverkaveling. Dankzij een beschermingsplan zijn het er nu weer ongeveer 7.000. Het verkeer kost elk jaar zo'n 700 dassen het leven."],
    veld:["Kwetsbaar het hele jaar, het meest van december tot begin juli: dan is de burcht kraamkamer.",
          "Binnen 20 m van een ingang liever niet werken. Moet het toch, dan van juli tot en met november, overdag.",
          "Sporen zoek je het best van september tot mei; februari tot april is ideaal.",
          "Afwezigheid neem je pas aan na drie goede veldbezoeken verspreid over het jaar."],
    kal2:[["Voortplanting: burcht extra kwetsbaar","xxxxxx00000x"],["Werk binnen 20 m alleen als het niet anders kan","000000wwwww0"]],
    bronnen:"Zodion, soortpagina das · Zodion, Handleiding inventariseren dassenburchten (2007) · BIJ12, Kennisdocument Das (2017)" }
};
