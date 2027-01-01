# Vestigia

Determinatiespel over beschermde fauna van Nederland: herken de soort aan habitat en sporen. Vijf waarnemingen, vijf pogingen.

- Speel: https://tomhuijnen.github.io/Vestigia/
- Installeerbaar als app (PWA) en offline speelbaar.
- Ranglijst en foutmeldingen via Supabase (`config.js`).
- Robotcontrole bij inlogcodes: zet `captcha: "…"` (de openbare sitesleutel van Cloudflare Turnstile) in `config.js`. Eerst de app live, dan pas aanzetten in Supabase; andersom krijgt niemand een code. De geheime sleutel hoort alleen in Supabase, nooit in deze repo.

## Opbouw

| Bestand | Inhoud |
|---|---|
| `index.html` | de pagina zelf |
| `css/vestigia.css` | opmaak |
| `data/teksten.js` | namen in beeld (Vestiarium, Streeplijst, eikels); een andere naam is hier één aanpassing |
| `data/soorten.js` | alle soorten, kenmerken en casussen (uitleg van de velden bovenin het bestand); diergroepen: zoogdieren, reptielen, amfibieën, vissen, vogels en vlinders |
| `data/sporen.js` | pootafdrukken en loopsporen voor de openingsanimatie (das, vos, ree, wild zwijn, boommarter) |
| `data/dagschema.js` | de vaste dagcasus per dag; niet met de hand wijzigen |
| `js/kern.js` | soorten, dagschema, opslag en de omzetting van oude opslag, titels, logboek |
| `js/spel.js` | het spel: casus spelen, tabel, invoer, modi; ‘Verder spelen’ na de dagcasus (update 61, sinds update 64 in de uitslag zelf via `verderInfo`): oefenen met de diergroep (vanaf 15 soorten, anders alle soorten) en zonder spelersnaam de oproep om een naam te kiezen; uitslag in twee lagen (update 64): bovenaan het belangrijkste, daaronder tabbladen Over de soort · Jouw casus · Je cijfers |
| `js/veldboek.js` | veldboek, trofeeën, voortgangscode; zoekveld boven de platen (update 36): alleen in je eigen platen, op naam (zelfde zoekregels als bij het raden) en op plaatnummer; trofeeën en medailles inklapbaar, zoekveld en diergroepen blijven bovenin staan, weergave Groot/Compact (update 64, `vestigia:dexweergave`); in het nieuwe uiterlijk zijn de balkjes per diergroep de filterknoppen en heeft elke groep een kop met zijn stand |
| `js/melden.js` | ‘Meld een fout’ |
| `js/kop.js` | kop met tegels, schakelaar klassiek/expert, menu onder je avatar, schermwissels en de smalle balk bij scrollen |
| `js/spelen.js` | tabbalk onderin (Ranglijst · Spelen · Vestiarium), speelkring met bolletjes boven Spelen, oefenkader per diergroep, uitleg over tweelingsoorten |
| `js/opening.js` | openingsanimatie van het oude uiterlijk: drie wandelsporen en ‘Vestigia’ groot in beeld (één keer per sessie, nooit het spoor van de dagcasus) |
| `js/opening-nieuw.js` | openingsanimatie van het nieuwe uiterlijk (update 209): hoogtelijnen tekenen zich, één spoor loopt naar het midden, de poot van het logo stempelt, logo en naam landen in de kop (altijd 2,6 s) |
| `js/uitleg.js` | uitleg bij de eerste keer (vier stappen, een rondleiding voor nieuwe spelers), en via het menu |
| `js/eerste.js` | onboarding (rij 169): de eerste waarneming in beeld bij je allereerste dagcasus, de Expert-knop voor nieuwe spelers pas na 5 dagcasussen, en de vraagtekens naast de koppen |
| `js/online.js` | ranglijst en synchronisatie met Supabase |
| `js/league.js` | uitnodigen en leagues, en de links `?van=` en `?league=` |
| `js/organisatie.js` | organisaties (rij 190, SQL 116 en 119): de app volgt de stand van je organisatie (Rustig, Standaard, Competitief en losse knoppen, eigen ranglijst, focusthema van 1 of 2 weken; overal op te vragen met `orgAan("duels")`), het scherm ‘Mijn organisatie’ met groepsoverzicht, instellingen en focusthema, en de kaart met het groepsdoel onder de dagcasus (`dagkaart()`). Uit tot `organisatie: true` in `config.js`. Voorbeeld met `?org=demo` (`&rol=speler`, `&stand=rustig`, `&klein=1`) |
| `js/uitnodigen.js` | uitnodigen in een organisatie (rij 190 stap 2, SQL 121): de kaart bij `?uitnodiging=CODE`, werkmail bevestigen, code invullen in Mijn profiel, collega voordragen, tab Leden en weggaan. De link zelf leest `js/league.js`. Voorbeeld: `?uitnodiging=demo` (met `&soort=collega`, `&al=1`, `&stand=rustig` of `&werkt=niet`) |
| `js/rapport.js` | logo en naam van je organisatie in de kop, en het kwartaalrapport (rij 190 stap 6, SQL 122): één A4 met groepscijfers, te bewaren als pdf via het printvenster (`@media print` in `css/vestigia.css`). Openen: Mijn organisatie, tab Overzicht. Voorbeeld met `?org=demo` |
| `data/avatars.js` | de 29 avatartekeningen, waarvan 10 medaille-avatars in kleur (prijzen staan in Supabase) |
| `js/profiel.js` | eikels, avatars, Mijn profiel (kiezen uit wat je hebt), shop (kopen, goedkoop naar duur) en prestaties met eikels; per achtergrondkleur een eigen tint voor de details van een avatar (update 19, `KLEUREN` en `avatarTekening`); gouden lauriertakken om een medaille-avatar in Mijn profiel, de ranglijst en op de profielkaart (update 57, `metLaurier`; elders blijft het embleem); in het nieuwe uiterlijk tekent `profielNieuw` één kaart en twee lijsten met regels die openklappen |
| `js/wachtrij.js` | wachtrij voor pop-ups: nooit twee tegelijk; herinnering om een avatar te kiezen (update 8); terugkomen in een app die al openstaat telt als openen na 15 minuten weg of op een nieuwe dag, niet midden in een casus (update 60) ; combi-pop-up ‘Nieuw in Vestigia’: meldingen zonder keuze (je week, levels, uitleg over iets nieuws) na elkaar in één pop-up met ‘2 van 3 · Hierna: …’ en ‘Later’ (update 86) |
| `data/verwar.js` | verschillen tussen soorten die op elkaar lijken: ‘Jij gokte …’ in de uitslag en de echte dubbelganger in ‘Verwar niet met’ |
| `data/advent.js` | winterweetjes voor de adventkalender (update 8) |
| `js/kerst.js` | kerstmuts, sneeuw en adventkalender van 1 december t/m 6 januari; testen met `?kerst=demo&dag=12` (update 8) |
| `data/dwaalgasten.js` | de tien dwaalgasten: naam, waar ze normaal leven en ‘Gezien in Nederland’ (update 9); vragen en antwoorden staan in Supabase |
| `js/dwaalgast.js` | dwaalgast van de maand: rode pop-up, drie vragen, uitslag, en de verborgen pagina Dwaalgasten in het Vestiarium; voorbeeld met `?dwaalgast=demo&gast=lynx` (update 9) |
| `js/levels.js` | levels en ervaringspunten (update 10, vanaf 16 november 2026): ring om je avatar met levelbolletje, ‘+XP’ na een spel, level-omhoog-pop-up, levelkaart in Mijn profiel; ringkleur per 20 levels en sterretjes na level 100 (update 31); voorbeeld met `?levels=demo` |
| `data/zoekgroepen.js` | zoeken op een groep: ‘uil’, ‘hert’, ‘vlinder’, ‘roofvogel’ … geven alle soorten uit die groep (update 12); soorten die alleen via hun naam passen (‘vogel’ → kleine ijsvogelvlinder) staan los eronder onder ‘Andere soorten’ (update 19) |
| `data/bronnen.js` | links na het determineren: soortpagina van de bron (Zodion, RAVON, Vogelbescherming, De Vlinderstichting) en de fotopagina op waarneming.nl (soortnummers in `WAARNEMING`); afwijkende adressen in `BRON_LOS` (update 12) |
| `js/statistiek.js` | statistieken via het menu: gespeeld, goed/fout, vaakst tegengekomen en ingevoerd, dwaalgasten, actieve maanden (update 12); ‘Vaakst verward’ met alleen soorten die op elkaar lijken en ‘Oefen deze soorten’ (update 19, regels in `lijktOp` in `js/veldboek.js`) |
| `js/duel.js` | spelersduel (update 16, vanaf 23 november 2026; eerder voor de testers in Supabase): uitdagen op naam of met een link (`?duel=CODE`), drie casussen in het gewone spelscherm (`S.mode = "duel"`), lijst met je duels, pop-up bij een uitdaging en de uitslag casus voor casus; voorbeeld van de uitslag met `?duel=demo` |
| `js/account.js` | je account zelf verwijderen (rij 195), onderaan Mijn profiel: twee keer bevestigen, daarna wist de server het account (SQL 093) en de app alles op dit apparaat (`wisLokaal` in `js/kern.js`); je andere apparaten volgen zodra ze hun voortgang ophalen |
| `js/apparaat.js` | ‘Gebruik de app!’ en ‘Koppel je apparaten’ in Mijn profiel (update 21): installeren per apparaat (op Android per browser, met de route via de adresbalk én het menu, update 42), koppelen met een korte code van 6 tekens of een QR-code (10 minuten geldig, `#code=…`), anoniem apparaatnummer; voorbeeld met `?apparaat=demo` |
| `js/push.js` | pushmeldingen (update 18): de vraag na 3 dagcasussen (via de wachtrij), de schakelaar ‘Seintje om 19:00’ in het menu, aan- en afmelden per apparaat; testen met `?push=demo` (dan ook ‘Stuur een testmelding’ in het menu). Het versturen gebeurt op de server: `supabase/functions/dagcasus-push` (Edge Function) en supabase-020; aan voor iedereen met `push_instellingen.actief` |
| `js/nachtegaal.js` | de nachtegaal-avatar als beloning voor pushmeldingen (update 124): ronde 14–27 december 2026, daarna elke maand twee weken vanaf de eerste maandag; melding in de combi-pop-up (kans of ‘komt eraan’) en los ‘De nachtegaal is van jou’. Uitdelen op de server (Vestigia-database 068). Voorbeeld `?nachtegaal=demo&stap=kans` (ook `bijna`, `maand`, `vanjou`, `bedankt`) |
| `js/soortencheck.js` | de Soortkennischeck op vaste momenten in 2027 (update 176): startscherm, voorbeeldvraag, vragen met 20 seconden, zekerheid, twee vrijwillige vragen en de rups als avatar (update 231). De server trekt en beoordeelt (Vestigia-database 090); de app krijgt nooit te horen wat goed is. Stijl in `css/soortencheck.css`. Voorbeeld met `?check=demo` |
| `js/herhaal.js` | ‘Vandaag herhalen’ en het maanddoel (rij 65 stap 1, vanaf 1 februari 2027, alleen nieuw uiterlijk): elke dag drie soorten bovenaan Oefenen (gemist, lang niet gezien, bijna een nieuwe rand), pas na de casus staat erbij waarom. De set gaat mee in de voortgang (`st.herhaal`); doel en eikels regelt de server (RPC `maanddoel`, Vestigia-database 104). Voorbeeld: `?uiterlijk=nieuw&herhaal=demo` |
| `js/vitrine.js` | de Vitrine (rij 65 stap 2, vanaf 1 januari 2027, alleen nieuw uiterlijk): tweede tabblad van het Vestiarium met alle beloningen op planken; ‘Bijna behaald’ (alleen wat leren beloont), trofeeën, medailles, prestaties (de vroegere mijlpalen als ‘eenmalig’), meesterschap, dwaalgasten, veldweken en gehaalde maanddoelen (RPC `maanddoelen`, Vestigia-database 118). Voorbeeld: `?uiterlijk=nieuw&vitrine=demo` (`&leeg=1` voor een nieuwe speler) |
| `js/meester.js` | meesterschap per plaat (update 126): een bronzen, zilveren of gouden rand om een plaat als je de soort op 2, 4 of 7 verschillende dagen goed hebt (één winst per soort per dag; dagcasus, oefenen en duel), stippen in de voet, een blok in de open plaat en een samenvatting boven de platen. Gaat per diergroep open na de trofee (moment ‘Je kent de vogels. Ken je ze ook écht?’). Bij een vol Vestiarium het grote moment ‘Laag 2: Meester van het Vestiarium’ in vier stappen (ring die per diergroep volloopt, trofee of Vesti, de lijst ‘Meester van het Vestiarium’ (niet te koop), tellers); wie al vol had krijgt het met eigen tekst. Dagen: het hoogste van het eigen logboek en de server (RPC `meesterschap`, Vestigia-database 077, die ook de eikels uitrekent: brons 5, zilver 10, goud 25). Voorbeeld: `?meester=demo` (`&stap=groep`, `laag2`, `al`) |
| `js/week.js` | ‘Je week in Vestigia’ en het league-kroontje (update 25): op maandag of dinsdag één pop-up met je eindplaats van vorige week in de weekranglijst en je leagues (hooguit 2, plaats alleen in de top 10, ▲/▼ alleen als je de week ervoor ook geplaatst was), met de mijlpalen podium en weekwinnaar; kroontje achter de naam voor de top 3 van vorige week in een league. Rekent met `leaderboard_range` en `league_board`, dus geen SQL. Voorbeeld met `?week=demo` (`&plek=1`, `&plek=12`) |
| `js/boost.js` | XP-boost (update 48, aan met de levels): de 1e, 5e, 10e … keer in één poging goed (klassiek) = +100 XP; banner met draaiend diamantje van boven, vóór de XP-vlucht en de pop-ups na het spel; gemiste boosts in één banner bij het openen (wachtrij 1,4); voorbeeld met `?boost=demo` of `?boost=demo&n=12` |
| `js/qrcode.js` | QR-codes maken: qrcode-generator 1.4.4 van Kazuhiko Arase (MIT-licentie, ongewijzigd) |
| `data/vesti.js` | tekeningen en wolkjes van Vesti, de mascotte; gemaakt door `node tools/vesti.mjs` uit `tools/vesti/` (niet met de hand aanpassen) |
| `js/vesti.js` | Vesti (update 81): welkom (stelt zich voor), tutorial en meldingen met een wolkje (koppie over de rand; op de laptop ernaast), uitslag (juicht of teleurgesteld), prestatie/mijlpaal en de ranglijst zonder verbinding (slaapt). Aan zodra je de Wrapped zag (`vestigia:wrapped-gezien`) of vanaf vr 8 januari 2027; testen met `?vesti=demo` |
| `js/wrapped.js` | Vestigia Wrapped 2026 (update 29): je jaar in kaarten waar je doorheen tikt, elk in een eigen levendige kleur, met Vesti als gids. Hij maakt zijn entree als silhouet en wordt dan onthuld met stralen en confetti; op elke kaart staat hij anders (groot, naast de tekst, gluurend, van opzij). Elke kaart opent met een zin die vertelt wat je deed. Vanaf 1 januari 2027; t/m 15 januari één keer vanzelf (wachtrij 0,8), daarna via ‘Wrapped 2026’ in het menu. Eigen Wrapped vanaf 5 casussen, anders alleen ‘Vestigia in 2026’. Nemesis met dezelfde regel als ‘Vaakst verward’. Delen als afbeelding (alleen je eigen cijfers). Gegevens uit de RPC `wrapped` (SQL 060 in Vestigia-database). Voorbeeld: `?wrapped=demo` (`&weinig=1`, `&gast=1`, `&vanzelf=1`) |
| `js/app.js` | spelregels, kop, installeren en opstarten |
| `sw.js` | service worker (offline, updates en het tonen van pushmeldingen) |

Groene opstartbeelden voor iPhone en iPad (in plaats van het zwarte scherm bij het openen) opnieuw maken, bijvoorbeeld als er een nieuw iPhone-formaat bij komt: `node tools/opstartbeelden.mjs` (schermmaten in `SCHERMEN`; schrijft `icons/opstart/` en de regels in `index.html`).

Contrast van alle avatars op alle achtergrondkleuren nameten: `node tools/avatarcontrast.mjs --html overzicht.html` (heeft Playwright met Chrome nodig).

De database staat bewust niet in deze openbare repo, maar in de privé-repo `tomhuijnen/Vestigia-database`: het volledige schema (stand 24 november 2026), nieuwe SQL-wijzigingen vanaf 059 en een testdatabase met rookproef (`node test/draai.mjs`). De oude scripts 001–058 staan nog in het Project Vestigia.

Casussen voor het spelersduel: de server kiest ze uit de tabel `duel_casussen`. Komen er soorten of casussen bij, draai dan `node tools/duelcasussen.mjs` en plak de uitvoer in Supabase (SQL Editor), anders kunnen die casussen nog niet in een duel komen.

## Werkwijze bij een wijziging

1. Pas de data of code aan.
2. `node tools/controle.mjs` – controleert de soortdata, casussen, maanden, tweelingen, zeldzaamheid, verraderwoorden, het dagschema en of er niets verschoven is ten opzichte van wat live staat.
3. Nieuwe soorten of casussen? `node tools/dagschema.mjs JJJJ-MM-DD` vult het dagschema aan. Bestaande dagen veranderen nooit.
4. Iets nieuws in de app? Kijk de uitleg bij de eerste keer na (`js/uitleg.js`): hoort het erin, en is het voor een volledig nieuwe speler nog te volgen, logisch en duidelijk? Hooguit vijf stappen; iets nieuws krijgt een bijzin in een bestaande stap of uitleg op het moment zelf. Een melding ‘nieuw / staat nu hier’ (`Nieuw.blokjes` in `js/nieuw.js`) krijgt een datum in `VANAF`; is het een echte wijziging, dan ook in `WIJZIGING`. Zo zien alleen spelers die al een dagcasus speelden vóór die datum hem.
5. `node tools/test.mjs` – speelt de app in een echte browser (zie hieronder). Alles groen? Dan pas live.
6. **Niet** zelf `node tools/versie.mjs` draaien. Het versienummer zet de workflow Live (`.github/workflows/live.yml`) bij elke push naar main, alleen in de gebouwde versie. Zo botsen PR's die tegelijk live gaan niet meer (rij 230). De test op GitHub faalt als een PR het versienummer toch verandert.
7. `node tools/controle.mjs --vastleggen` – legt id's, platennummers, casussen en het dagschema vast voor de volgende controle.

## Tests in de browser

`node tools/test.mjs` speelt de app zoals een speler: welkom en uitleg, de dagcasus (klassiek goed en fout, expert met vangnet, tweelingsoort), oefenen na de dagcasus, Vestiarium, ranglijst, menu en statistieken, het voorbeeld-duel en alle voorbeelden (`?…=demo`). Elke test draait op een telefoon (390 px) en een laptop, de belangrijkste ook in donker. Een test faalt bij een JavaScript-fout, een foutmelding in de console of een controle die niet klopt.

- `node tools/test.mjs dagcasus` draait alleen de tests met ‘dagcasus’ in de naam; `--lijst` toont alle namen.
- `node tools/test.mjs --beelden` bewaart ook schermafbeeldingen in `test-uit/` (staat niet in git), om zelf na te kijken.
- GitHub verdeelt de tests over 4 machines (`--deel=1/4` t/m `4/4`). Samen is dat de hele testset.
- De tests praten **nooit** met Supabase: alle verzoeken naar de database worden geblokkeerd, en de datum staat vast (`VANDAAG` bovenin het script).
- `node tools/casusversie.mjs` vergelijkt de casussen met main en faalt als een tekst veranderde zonder hogere `CASUS_VERSIE`; GitHub draait dit bij elke PR. Alleen een tikfout? Zet `Tikfout: soort#nummer` in een commit.
- `node tools/casus.mjs soort nummer --zoek=woord` toont alles wat bij een casus hoort en waar een woord nog meer staat.
- `node tools/naspelen.mjs` speelt een situatie over meerdere dagen en apparaten na, met een lokale database en nepspelers (`tools/nepserver.mjs`).
- `node tools/schermen.mjs` maakt vaste schermafbeeldingen (telefoon en laptop, licht en donker); `--tegen=origin/main` toont alleen wat anders is.
- Iets nieuws gebouwd? Zet er een test bij in `TESTS` onderaan `tools/test.mjs`; de uitleg staat bovenin het bestand. Een fout die een speler vond, krijgt een test die hem nabootst (zoals `oefenen-na-dagcasus-geen-oude-uitslag` voor update 111).
- Nodig: Node en Playwright (`npm i -g playwright`, eenmalig `npx playwright install chromium`).
- Op GitHub draaien de controle en de tests vanzelf bij elke pull request (`.github/workflows/test.yml`); de schermafbeeldingen staan dan bij die run onder ‘Artifacts’.

Spelregels voor de data: een `id` en een platennummer (`no`) veranderen nooit; nieuwe platen en casussen komen achteraan; een oude naam gaat in `ALIASES`. Zo verliest niemand ooit voortgang.
