# Vestigia (app): werkafspraken voor Claude

Openbare repo van de webapp: gewone HTML, CSS en JavaScript, zonder framework. Lees in `README.md` alleen de regel over het bestand dat je aanpast. De database staat in de privérepo `Vestigia-database`. De planning en alle besluiten staan in het claude.ai-project ‘Vestigia’.

**Deze repo is openbaar.** Zet hier, ook in commits, PR's, tests en logboeken, nooit namen van spelers, sleutels, planning of interne besluiten. Twijfel je, laat het dan weg en vraag het Tom.

## Werkwijze
- Antwoord Tom in het Nederlands, kort en leesbaar op een telefoon.
- **Samenvoegen met `main` is live zetten.** Dat mag alleen na Toms ‘zet live’. Kijk daarna of de workflow Live groen is.
- Ziet iets er anders uit, dan eerst schermafbeeldingen in de chat: telefoon en laptop, licht en donker, alleen wat veranderde.
- Nieuwe branch altijd vanaf de nieuwste `origin/main`. De branch `test` is de testomgeving; die kan bezet zijn door ander werk, dus vraag het vóór je hem overschrijft.
- Hoort er SQL bij, dan gaat eerst de database live en dan de app.
- PR's maken met `gh api repos/tomhuijnen/vestigia/pulls`; `gh pr create` werkt niet vanuit een Claude-sessie.

## Testen
- Tijdens het bouwen: `node tools/controle.mjs` en alleen de tests van wat veranderde (`node tools/test.mjs <naam>`). GitHub draait de hele testset bij elke PR; kijk die run na vóór live.
- Casus herzien: `node tools/casus.mjs soort nummer` toont elke plek waar de tekst terugkomt; `tools/casusversie.mjs` (ook in GitHub) bewaakt de versie.
- Naspelen over dagen en apparaten: `node tools/naspelen.mjs`. Vaste schermafbeeldingen, met voor en na: `node tools/schermen.mjs`.
- Een fout repareren: eerst een test die de fout laat zien en faalt, dan pas de reparatie.
- Hangt de uitkomst van de soort af, gebruik dan een vaste soort en geen willekeurige.

## Regels die nooit breken
- Voortgang van spelers gaat nooit verloren. Een `id` en een plaatnummer (`no`) veranderen nooit; nieuwe platen en casussen komen achteraan.
- Geen tekst, melding of schermafbeelding verraadt op welke dag een soort de dagcasus is.
- Raak het versienummer (`VERSION` in `sw.js`, `?v=` in `index.html`) niet aan; dat doet de workflow Live.
- Verander je de tekst van een casus, hoog dan de versie op in `CASUS_VERSIE` (`data/soorten.js`) en in de databasetabel `casus_versies`.
- Tekst van spelers gaat altijd door `esc()` voordat hij op het scherm komt.
- Nooit twee pop-ups tegelijk; elke pop-up loopt via `js/wachtrij.js`. `kan()` bewaart nooit dat iets getoond is, dat doet pas `toon()`.
- `START` in `js/kern.js` is het begin van het dagschema. Een eigen startdatum van een onderdeel heet `VANAF`.
- Kleuren en hoekrondingen alleen via de variabelen in de css, met een waarde voor licht en donker.
- Het woord is ‘speler’, niet ‘collega’. Een soort heeft overal dezelfde naam: `n` in `data/soorten.js`.
