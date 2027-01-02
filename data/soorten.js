/* Vestigia – soortendata
   Dit bestand is de enige plek waar soorten staan. Controleer na elke wijziging met: node tools/controle.mjs

   Velden per soort
   id    vaste sleutel. Verandert nooit, ook niet als de naam verandert (zet de oude naam dan in ALIASES).
   no    vast platennummer in het Vestiarium. Alleen soorten met een casus hebben er een. Sinds update 46 (15 november 2026)
         in blokken per diergroep: zoogdieren 101–199, reptielen 201–299, amfibieën 301–399, vissen 401–499, vogels 501–599,
         vlinders 601–699, libellen 701–799, kevers 801–899; binnen een blok staan verwanten bij elkaar. Een nieuwe soort
         krijgt het eerstvolgende nummer van zijn eigen blok (of een nummer uit GERESERVEERD in tools/controle.mjs; 128 is
         voor de grote bosmuis). Een nummer verandert daarna nooit meer; voortgang hangt aan de id, niet aan het nummer.
   g     diergroep (GROUPS) · n Nederlandse naam · s wetenschappelijke naam · r regime (LABELS.r) · l lengte in cm (vlinders: spanwijdte; libellen en kevers: lichaamslengte)
   zz    zeldzaamheidsklasse (RARITY), op basis van de bronnen. De klasse ZZ levert een medaille op. null = nog niet bepaald.
   lk    true = alleen een lijker bij ‘Verwar niet met’ (update 47): wel beschermd, maar nog zonder casus en niet te gokken.
   twin  id van de tweelingsoort (gokken telt niet als poging). Geldt alleen in de richting waarin het hier staat.
   h a v b w   kenmerken (LABELS); de eerste waarde is de hoofdwaarde
   x     id van de soort waarmee je hem niet moet verwarren · t het onderscheid in één of twee zinnen
   cs    casussen: elk { bron, wn:[vijf waarnemingen] }. Waarneming 1 noemt de maand; daarop kiest de dagcasus het seizoen.
         Een nieuwe casus komt achteraan, zodat de casusnummers van bestaande casussen gelijk blijven.
*/
// Regimes gecontroleerd tegen de lijst beschermde soorten Omgevingswet (art. 11.37, 11.46, 11.54 Bal; bijlage IX Bal;
// landelijke basistabel jaarrond beschermde nesten). Lengte = gemiddelde totale lengte adult in cm (incl. staart).
const LABELS = {
  h: { BOS:"Bos", HALF:"Halfopen landschap", OPEN:"Open agrarisch", HEI:"Heide & hoogveen", DUIN:"Duin & kaal zand",
       MOER:"Moeras & riet", STIL:"Stilstaand water", STROOM:"Stromend water", ZEE:"Zee & kust", BEB:"Bebouwd" },
  a: { DAG:"Dag", SCHEMER:"Schemer", NACHT:"Nacht" },
  v: { PLANT:"Plantaardig", ONG:"Ongewervelden", VIS:"Vis", GEW:"Gewervelden" },
  b: { HOL:"Hol of burcht", BOOM:"Boom(holte)", GEB:"Gebouw of bouwwerk", VEG:"In de vegetatie",
       GROND:"Bodem of strooisel", WATER:"In het water", STEEN:"Muur of rots" },
  w: { ACT:"Actief", SLAAP:"Winterslaap/-rust", TREK:"Trekt weg", LARVE:"Als ei, larve of pop" },
  r: { HR:"Streng beschermd (EU)", BAL:"Nationaal beschermd", VRJ:"Vogel · nest jaarrond beschermd", VR:"Vogel · nest alleen in gebruik", RL:"Ernstig bedreigd · niet wettelijk beschermd", NB:"Niet beschermd" }
};

const REGIME_INFO = {
  /* update 80: in gewone taal; het wetsartikel blijft klein aan het eind staan */
  HR: "Streng beschermd door Europese regels. Je mag het dier niet opzettelijk doden, vangen of verstoren, en zijn voortplantings- en rustplaatsen niet beschadigen of vernielen. Een ontheffing kan alleen onder strenge voorwaarden. (Habitatrichtlijn bijlage IV of de verdragen van Bern en Bonn; art. 11.46 Bal)",
  BAL: "Beschermd door Nederlandse regels, niet door Europese. Je mag het dier niet opzettelijk doden of vangen, en zijn vaste voortplantings- en rustplaatsen niet opzettelijk beschadigen of vernielen. Voor algemene soorten geven de meeste provincies een vrijstelling bij ruimtelijke ingrepen; voor zeldzame soorten niet. (art. 11.54 en bijlage IX Bal)",
  VRJ: "Alle wilde vogels zijn beschermd. Deze soort gebruikt zijn nest jaar na jaar, dus het nest is ook buiten het broedseizoen beschermd. Sommige provincies hebben een eigen lijst. (Vogelrichtlijn, art. 11.37 Bal; landelijke basistabel jaarrond beschermde nesten, categorie 1–4)",
  VR: "Alle wilde vogels zijn beschermd. Het nest is alleen beschermd zolang de vogel het gebruikt; bij een paar soorten ook daarbuiten, als daar zwaarwegende redenen voor zijn. (Vogelrichtlijn, art. 11.37 Bal; nestcategorie 5)",
  /* update 68: de aal valt niet onder de soortenregels, maar is wel ernstig bedreigd (IUCN) en valt onder het EU-herstelplan */
  RL: "Niet beschermd door de soortenregels van de Omgevingswet, maar wel ernstig bedreigd: de soort staat als ‘ernstig bedreigd’ op de Rode Lijst van de IUCN. Voor de aal geldt een Europees herstelplan (EU-aalverordening 1100/2007), met regels voor visserij en vismigratie. Ook geldt de zorgplicht: je mag hem niet zomaar schade doen.",
  NB: "Niet beschermd door de soortenregels van de Omgevingswet. Wel geldt voor alle dieren de zorgplicht: je mag ze niet zomaar schade doen."
};

const CLUE_SUB = ["waar, wanneer","het landschap","het plekje zelf","poot, keutel, roep","waaraan je hem herkent"];
const CLUE_TYPES = ["Locatie & seizoen","Habitat","Microhabitat","Spoor of geluid","Kenmerk"];

const GROUPS = { Z:"Zoogdieren", R:"Reptielen", A:"Amfibieën", F:"Vissen", B:"Vogels", V:"Vlinders", L:"Libellen", K:"Kevers" };

const RARITY = { A:"Algemeen", MA:"Minder algemeen", Z:"Zeldzaam", ZZ:"Zeer zeldzaam" };

/* Oude namen die ooit in opslag kunnen staan, met de id waar ze nu bij horen. Voorbeeld: "Wezel (oud)": "wezel" */
const ALIASES = {
  "Kortsnavelboomkruiper": "kortsnavelboomkruiper",   // hernoemd naar taigaboomkruiper in update 15 (11-11-2026)
  "Korenwolf": "hamster",                             // andere naam voor de hamster: ‘korenwolf’ zoeken vindt de hamster (13-11-2026)
  "Halsbandmuis": "grote-bosmuis",                    // andere namen voor de grote bosmuis, als zoekwoord (update 30, 15-11-2026)
  "Geelhalsbosmuis": "grote-bosmuis",
  "Paling": "aal",                                    // andere naam voor de aal, als zoekwoord (update 68, 25-11-2026)
  "Middelste groene kikker": "middelste-groene-kikker"  // hernoemd naar bastaardkikker, de naam van RAVON (update 37, 17-11-2026)
};

const SPECIES = [
{ id:"das", no:136, g:"Z", n:"Das", s:"Meles meles", r:"BAL", l:85, zz:"MA", twin:null,
  h:["HALF","BOS"], a:["NACHT","SCHEMER"], v:["ONG","PLANT","GEW"], b:["HOL"], w:["ACT"],
  x:"vos",
  t:"Een vossenburcht heeft minder en kleinere pijpen, zonder beddingmateriaal ervoor, en ruikt scherp. Vossenuitwerpselen liggen los op opvallende plekken, niet in latrinekuiltjes.",
  cs:[
    { sl:{ i:3, t:"Latrines: ondiepe kuiltjes waar hij steeds opnieuw zijn uitwerpselen in legt, langs vaste wissels. Geen ander Nederlands roofdier doet dat zo." }, bron:"Zodion, soortpagina das", wn:[
      "Oost-Brabant, maart. Kleinschalig landschap met houtwallen, een beekdal en maïsakkers.",
      "Een steile, zandige rand langs het beekdal, begroeid met eiken en braam.",
      "Grasland tegen de houtwal, waar de zode op veel plekken is opengewoeld.",
      "Langs de akkerrand een kuiltje met uitwerpselen; aan het prikkeldraad hangen grove haren.",
      "Prent met vijf tenen naast elkaar en lange nagelafdrukken."
    ] },
    { bron:"Zodion, soortpagina das", sl:{ i:2, t:"Een burcht met grote zandhopen én vers beddingmateriaal bij de pijpen. Hij sleept bladeren en gras naar binnen; een vos doet dat niet." }, wn:[
      "Zuid-Nederland, oktober. Een droge, zachte avond.",
      "Een holle weg in het heuvelland, met begroeide steilranden tussen de akkers en boomgaarden.",
      "Een helling vol grote gaten met hopen uitgegraven grond, en ervoor verse bladeren en gras.",
      "Diepe, brede wissels door de ondergroei die naar een maïs- en een fruitperceel lopen; afgeknabbelde maïskolven.",
      "Een zware, laag op de poten staande loper met een witte kop met twee zwarte strepen."
    ] },
    { bron:"Zodion, soortpagina das", sl:{ i:3, t:"Hij graaft wespen- en hommelnesten uit voor het broed en slijpt zijn nagels aan vaste krabbomen. De kuil heeft de vorm van zijn snuit." }, wn:[
      "Rijk van Nijmegen, augustus. Een warme, droge week.",
      "Een loofbos op de stuwwal, met aan de voet weilanden en een maïsakker.",
      "Een zonnige bosrand met een zandige berm en een paar oude eiken.",
      "In de berm een vers uitgegraven wespennest, met overal resten van raten rond een kuil in de vorm van een brede snuit; de schors van een eik vlakbij zit vol diepe krassen.",
      "Aan het prikkeldraad bij de akker hangt een stugge, driekleurige haar van zo'n 8 cm."
    ] },
    { bron:"Zodion, soortpagina das", sl:{ i:3, t:"De jongen worden in februari of maart geboren en komen na 6 tot 8 weken voor het eerst boven. De moeder verkent eerst de omgeving." }, wn:[
      "Twente, eind april. Het schemert.",
      "Een kleinschalig landschap met essen, eikenhakhout en weilanden.",
      "Een wildcamera bij een houtwal op een zandige helling, gericht op een paar grote gaten met verse aarde ervoor.",
      "Op de beelden komt eerst één volwassen dier naar buiten dat uitgebreid rondsnuffelt; daarna stoeien drie kleine jongen ruw met elkaar.",
      "Het volwassen dier loopt met een schommelende draf, niet met de sprongen van een marter, en heeft een witte kop met twee zwarte strepen."
    ] }
  ] },
{ id:"otter", no:137, g:"Z", n:"Otter", s:"Lutra lutra", r:"HR", l:110, zz:"Z", twin:null,
  h:["STROOM","MOER","STIL"], a:["NACHT","SCHEMER"], v:["VIS","GEW"], b:["HOL"], w:["ACT"],
  x:"bever",
  t:"Bevers laten geen visresten achter maar knaagsporen en ontschorste takken. Hun uitwerpselen vind je zelden, omdat ze in het water poepen.",
  cs:[
    { sl:{ i:3, t:"Spraints: kleine, zoetig ruikende uitwerpselen vol visschubben, op een opvallend punt aan het water. Zo markeert hij zijn territorium." }, bron:"Zodion, soortpagina otter", wn:[
      "Noordwest-Overijssel, januari. Laagveenmoeras met uitgegraven veenplassen.",
      "Schoon, visrijk water met brede rietkragen en wat elzenbroek.",
      "Oevers die ’s winters door opwellend grondwater deels ijsvrij blijven, met rustige, onbegaanbare delen.",
      "Op een paaltje aan het water kleine hoopjes zoetig ruikende uitwerpselen met visschubben.",
      "Ronde prent met vijf tenen, ±6 cm, en het sleepspoor van een dikke staart."
    ] },
    { bron:"Zodion, soortpagina otter", sl:{ i:3, t:"Uitwerpselen met schubben en kreeftenresten op vaste markeerplekken, zelfs op een richel in een duiker. Hij volgt altijd dezelfde route langs het water." }, wn:[
      "Noordoost-Friesland, juli. Vroeg in de ochtend.",
      "Een beekdal met kronkelende waterlopen, vispassages en rietoevers.",
      "Een faunapassage onder een weg: een looprichel langs het water in een duiker.",
      "Op de richel een vers, slijmerig hoopje met schubben en kreeftenresten; in het slib een rij brede prenten met zwemvliezen.",
      "Een lange, slanke en bruine waterbewoner met een dikke, taps toelopende staart."
    ] },
    { bron:"Zodion, soortpagina otter", sl:{ i:3, t:"De moeder leert de jongen zwemmen; de vader helpt niet mee. Het kraamnest ligt in een oeverhol dat niet overstroomt." }, wn:[
      "Noordwest-Overijssel, augustus. Kort na zonsondergang.",
      "Een rustig moerasgebied met rietoevers en sloten.",
      "Een hol in een hoge, droge oever die niet overstroomt, verscholen tussen het riet.",
      "Een volwassen dier zwemt met twee jongen achter zich aan en duwt ze steeds terug het water in.",
      "Een lang, gestroomlijnd lijf met een dikke, taps toelopende staart; onder water blijven de ogen open en gaan oren en neusgaten dicht."
    ] },
    { bron:"Zodion, soortpagina otter", sl:{ i:2, t:"Verkeer is nog altijd een belangrijke doodsoorzaak. Waar een vaart zonder looprichel onder een weg door gaat, steekt hij over." }, wn:[
      "Friesland, maart.",
      "Een polder met brede vaarten en een provinciale weg ertussen.",
      "Een plek waar een vaart onder de weg door gaat, zonder looprichel langs het water.",
      "In de berm ligt een dood dier van ruim een meter, dat bij de duiker de weg over moest steken.",
      "Een bruine, dichte vacht, een brede, platte kop en zwemvliezen tussen de tenen."
    ] }
  ] },
{ id:"bever", no:118, g:"Z", n:"Bever", s:"Castor fiber", r:"HR", l:120, zz:"MA", twin:null,
  h:["STROOM","STIL","MOER"], a:["SCHEMER","NACHT"], v:["PLANT"], b:["HOL","WATER"], w:["ACT"],
  x:"muskusrat",
  t:"De muskusrat is veel kleiner, heeft een zijdelings afgeplatte staart en knaagt geen bomen om; zijn vraatsporen zijn biezen, riet en lisdodde.",
  cs:[
    { sl:{ i:3, t:"De zandlopervormige knaagplek rond een stam en schuin afgesneden takken met brede tandsporen. Geen ander dier velt bomen." }, bron:"Zodion, soortpagina bever", wn:[
      "Zoetwatergetijdengebied, februari. Kreken en eilanden met een wisselende waterstand.",
      "Wilgenvloedbos met veel schietwilg en populier langs het water.",
      "Steile oevers en luwe kreekjes waar het water nooit helemaal droogvalt.",
      "Schuin afgesneden takken en een schietwilg met een zandlopervormige knaagplek.",
      "Een platte, geschubde staart."
    ] },
    { bron:"Zodion, soortpagina bever", sl:{ i:2, t:"Hij bouwt dammen van takken en modder om het water op te stuwen. Dat doet geen enkel ander Nederlands dier." }, wn:[
      "Maasvallei bij Roermond, september. Een warme nazomeravond.",
      "Een grindplas en een zijgeul met wilgenstruweel en populieren.",
      "Een dam van takken en modder over een sloot, met daarachter een opgestuwde, hogere plas.",
      "Een grote hoop takken tegen de oever met een ingang onder water; in de schemering een harde klap op het water.",
      "Groot, tot 35 kilo, met een brede, platte en kale staart."
    ] },
    { bron:"Zodion, soortpagina bever", sl:{ i:3, t:"Met geurhoopjes van modder en plantendelen, ingesmeerd met bevergeil, markeert hij zijn territorium. Dat ruikt scherp, een beetje als medicijnen." }, wn:[
      "Gelderland, maart.",
      "Een uiterwaard met wilgen en populieren langs een oude rivierarm.",
      "De oever, met een glijbaan van een paar decimeter breed die het water in loopt.",
      "Op de oever liggen hoopjes modder en plantendelen van een paar decimeter breed, met een scherpe geur, een beetje als medicijnen.",
      "Grote oranje voortanden en een platte, horizontale staart."
    ] },
    { bron:"Zodion, soortpagina bever", sl:{ i:3, t:"De jongen worden meestal in mei geboren en komen eind juni voor het eerst naar buiten, beschermd door de ouders en oudere jongen." }, wn:[
      "Limburg, eind juni. Een warme avond.",
      "Een smalle beek door een bos met wilgen en populieren.",
      "Een dam van takken en modder die het water opstuwt tot een kleine vijver.",
      "In de schemering zwemmen twee kleine jongen naast een volwassen dier; ze komen voor het eerst buiten.",
      "Een groot knaagdier van een meter, met een platte, kale staart."
    ] }
  ] },
{ id:"hamster", no:121, g:"Z", n:"Hamster", s:"Cricetus cricetus", r:"HR", l:28, zz:"ZZ", twin:null,
  h:["OPEN"], a:["SCHEMER","NACHT"], v:["PLANT","ONG"], b:["HOL"], w:["SLAAP"],
  x:"bruine-rat",
  t:"Een rattenhol heeft meerdere ingangen met uitgegraven grond en duidelijke looppaden ertussen, meestal bij water of erven. Loodrechte valpijpen zonder grondhoop ontbreken.",
  cs:[
    { sl:{ i:3, t:"Een valpijp: een rond gat dat loodrecht de grond in gaat, zonder grondhoop ervoor. Daarmee herken je zijn burcht in de akker." }, bron:"Zodion, soortpagina hamster", wn:[
      "Zuid-Nederland, augustus. Net na de oogst.",
      "Grote akkers met wintertarwe en luzerne op diepe, droge löss in Zuid-Limburg.",
      "Langs de percelen blijven bewust stroken graan staan; het grondwater zit diep.",
      "In de stoppels ronde gaten die recht naar beneden gaan, zonder grondhoop.",
      "Een knaagdier met een zwarte buik en witte vlekken op de flanken."
    ] },
    { bron:"Zodion, soortpagina hamster; BIJ12", sl:{ i:4, t:"Hij is van onderen donkerder dan van boven: een zwarte buik met witte flankvlekken. Geen ander Nederlands knaagdier heeft dat." }, wn:[
      "Zuid-Nederland, mei.",
      "Een akkerbouwgebied op diepe löss, met gerst en strokenteelt.",
      "Een perceel op het Plateau van Margraten dat niet diep wordt geploegd en waar de gerst laat wordt gemaaid.",
      "In de jonge tarwe een paar gaten van zo'n 7 cm; bij de ingang afgebeten graanhalmen. 's Nachts staat een dier rechtop met dikke wangen.",
      "Zo groot als een cavia, met een roodbruine rug, witte flankvlekken en een zwarte buik."
    ] },
    { bron:"Zodion, soortpagina hamster", sl:{ i:3, t:"Verrast richt hij zich dreigend op en laat zijn zwarte buik met witte vlekken zien." }, wn:[
      "Zuid-Limburg, juni. Een warme avond.",
      "Een graanakker op löss, met een strook luzerne langs de rand.",
      "Een rij gaten in de luzerne: sommige gaan bijna loodrecht omlaag, bij andere ligt een hoopje uitgegraven aarde.",
      "Een dier dat verrast wordt, richt zich dreigend op en laat een zwarte buik met witte vlekken zien.",
      "Een oranjebruine vacht met witte vlekken op kop, nek en keel."
    ] },
    { bron:"Zodion, soortpagina hamster", sl:{ i:3, t:"Van eind oktober tot begin april houdt hij winterslaap, die hij onderbreekt om van zijn voorraad te eten." }, wn:[
      "Zuid-Limburg, november.",
      "Een akker waar een deel van het graan bewust niet is geoogst.",
      "Een gang van 5 à 7 cm breed die schuin de lössbodem in loopt.",
      "In een kamer diep in de grond ligt een dier opgerold op een nest van hooi, naast een kamer vol opgeslagen graan.",
      "Een oranjebruin dier met een zwarte buik met witte vlekken."
    ] }
  ] },
{ id:"hazelmuis", no:119, g:"Z", n:"Hazelmuis", s:"Muscardinus avellanarius", r:"HR", l:14, zz:"ZZ", twin:null,
  h:["BOS","HALF"], a:["NACHT"], v:["PLANT","ONG"], b:["VEG","BOOM"], w:["SLAAP"],
  x:"bosmuis",
  t:"De bosmuis knaagt ook een rond gat in hazelnoten, maar laat tandsporen achter op het buitenoppervlak rond het gat.",
  cs:[
    { sl:{ i:3, t:"Hazelnoten met een gladde, ronde opening en schuine tandsporen aan de binnenkant van het gat. Bosmuis en woelmuis laten andere sporen na." }, bron:"Zodion, soortpagina hazelmuis", wn:[
      "Zuid-Nederland, september. Hellingbossen en houtwallen.",
      "In het Zuid-Limburgse heuvelland: een gevarieerde, aaneengesloten struiklaag van hazelaar, braam, kamperfoelie en meidoorn.",
      "De struiken zijn via de kronen met elkaar verbonden; er zit geen open gat in de houtwal.",
      "Lege hazelnoten met een rond gat; de rand is glad, met schuine tandsporen aan de binnenkant.",
      "Oranjebruin, met grote zwarte ogen en een behaarde staart."
    ] },
    { bron:"Zodion, soortpagina hazelmuis", sl:{ i:2, t:"Een bolnest van gestripte kamperfoeliebast, hoog in de struiken en zonder duidelijke ingang. Hij komt bijna nooit op de grond." }, wn:[
      "Zuid-Nederland, juli.",
      "Een bosrand in het Vijlenerbos, met een brede mantel van braam, kamperfoelie en jonge hazelaar.",
      "Een nestbuis aan een tak, en in de struiken een bolnest van geweven gras en gestripte kamperfoeliebast.",
      "Overdag een bolletje zonder ingang in de struiken; 's nachts klimt iets kleins met grote zwarte ogen behendig door de takken.",
      "Goudbruin, met grote zwarte ogen en een dichtbehaarde, wat pluimige staart."
    ] },
    { bron:"Zodion, soortpagina hazelmuis", sl:{ i:2, t:"Met nestbuizen en nestkasten in de struiklaag toon je hem aan: daarin vind je sporen of nesten." }, wn:[
      "Zuid-Limburg, augustus.",
      "Een hellingbos met een zonnige rand van struiken langs een beekdal.",
      "Een rij nestbuizen die onderzoekers aan de takken van de struiklaag hebben gehangen.",
      "In een van de buizen zit een nestje van gras en blad, met een klein, goudbruin dier dat diep slaapt.",
      "Grote zwarte ogen en een behaarde, pluizige staart."
    ] },
    { bron:"Zodion, soortpagina hazelmuis", sl:{ i:1, t:"Het winternest ligt meestal op de grond in de strooisellaag, op noord- en noordwesthellingen, waar het vochtig genoeg is." }, wn:[
      "Zuid-Limburg, december.",
      "Een loofbos op een helling op het noorden, in het dal van de Gulp.",
      "De strooisellaag op de grond, waar het koel en vochtig blijft.",
      "Onder het blad ligt een bolletje van gras met een opgerold diertje erin, dat nauwelijks ademt.",
      "Klein en goudbruin, met grote ogen en een behaarde staart."
    ] }
  ] },
{ id:"eikelmuis", no:120, g:"Z", n:"Eikelmuis", s:"Eliomys quercinus", r:"BAL", l:25, zz:"ZZ", twin:null,
  h:["BOS","BEB"], a:["NACHT"], v:["ONG","PLANT"], b:["GEB","BOOM","STEEN"], w:["SLAAP"],
  x:"hazelmuis",
  t:"De hazelmuis heeft geen zwart masker, is kleiner en oranjebruin, en leeft in de struiklaag in plaats van in muren en gebouwen.",
  cs:[
    { sl:{ i:4, t:"Een zwart masker rond de ogen en een staart die eindigt in een witte pluim. Hij woont graag in oude muren en op zolders." }, bron:"Zodion, soortpagina eikelmuis", wn:[
      "Zuid-Nederland, juni. Een droog dal met hellingbos en kalkgrasland.",
      "Een oude mergelgroeve en een carréboerderij met hoogstamfruit.",
      "Mergelmuren vol kieren en een hooizolder die nauwelijks nog wordt gebruikt.",
      "Op de zolder keutels van ±1 cm, een rommelig nest en lege slakkenhuisjes.",
      "Zwart rond de ogen en een staart met een witte pluim."
    ] },
    { bron:"Zodion, soortpagina eikelmuis", sl:{ i:4, t:"Het zwarte masker loopt door tot achter het oor. In de nacht maakt hij luid gesnurk en gefluit." }, wn:[
      "Zuid-Nederland, eind augustus. Een warme, droge nacht.",
      "Een hellingbos op kalk met mergelgroeves en oude muren.",
      "Kieren in een mergelwand, vlak bij een vervallen schuur met een stenen fundering.",
      "Uit de kieren komt 's nachts gefluit en gesnurk van jongen; onder de muur liggen opengebroken huisjes van wijngaardslakken en keverresten.",
      "Grijsbruin met een witte buik, grote oren en een zwart masker dat doorloopt tot achter het oor."
    ] },
    { bron:"Zodion, soortpagina eikelmuis", sl:{ i:3, t:"Van oktober tot april houdt hij winterslaap, opgerold met de staart over de kop, op vorstvrije plekken zoals mergelgroeven en kelders." }, wn:[
      "Zuid-Limburg, januari.",
      "Een kalkrijk hellingbos met een oude mergelgroeve.",
      "Een vorstvrije kier diep in de groeve.",
      "Opgerold in een nestje ligt een dier in winterslaap, met de staart over de kop gevouwen.",
      "Een zwart masker over de ogen en een staart die boven bruin en onder wit is, met een witte pluim."
    ] },
    { bron:"Zodion, soortpagina eikelmuis", sl:{ i:1, t:"In 2017 is op de Bemelerberg een populatie teruggezet. De jongen worden meestal in mei of juni geboren, vier tot zes per worp." }, wn:[
      "Zuid-Limburg, juni.",
      "Een kalkgrasland met struweel op een heuvel bij Maastricht.",
      "Een nestkast in het struweel, die hoort bij een uitzetproject.",
      "In de kast liggen vijf naakte jongen in een rommelig nest; de moeder schiet er snel uit.",
      "Een zwart masker en een lange pluimstaart."
    ] }
  ] },
{ id:"boommarter", no:138, g:"Z", n:"Boommarter", s:"Martes martes", r:"BAL", l:70, zz:"MA", twin:null,
  h:["BOS"], a:["NACHT","SCHEMER"], v:["GEW","PLANT"], b:["BOOM"], w:["ACT"],
  x:"steenmarter",
  t:"De steenmarter heeft meestal een witte keelvlek die doorloopt tot op de voorpoten en een roze neus, en rust bij voorkeur in gebouwen.",
  cs:[
    { sl:{ i:4, t:"Een gele keelvlek en een donkere neus. De steenmarter heeft meestal een witte keelvlek en een roze neus." }, bron:"Zodion, soortpagina boommarter", wn:[
      "Veluwe, april. Een groot, aaneengesloten boscomplex.",
      "Oud gemengd bos met grove den, beuk en eik en veel staand dood hout.",
      "Grote, ovale holen hoog in de beuken; weinig paden en weinig verstoring.",
      "Gedraaide uitwerpselen met haren en bessenpitten op een omgevallen stam; krabsporen op de bast.",
      "Een gele keelvlek en een donkere neus."
    ] },
    { bron:"Zodion, soortpagina boommarter", sl:{ i:3, t:"Hij jaagt door de boomkronen: zijn spoor stopt bij een stam en gaat in een andere boom verder. Ook eekhoornnesten breekt hij open." }, wn:[
      "Drenthe, februari. Vers poedersneeuw na een heldere nacht.",
      "Een boswachterij met oude grove dennen en een paar beuken.",
      "Een groot nest van een eekhoorn of een havik hoog in een den, en een spechtenhol in een beuk.",
      "In de sneeuw een spoor van paarsgewijze prenten dat bij een stam eindigt en in een andere boom weer begint; verderop een opengebroken eekhoornnest.",
      "Een donkerbruine marter met lange poten, grote oren en een gele keelvlek."
    ] },
    { bron:"Zodion, soortpagina boommarter", sl:{ i:3, t:"De jongen worden eind maart tot eind april geboren, vaak in een oude spechtenholte. Met jongen is hij ook overdag actief." }, wn:[
      "Drenthe, mei. Een zonnige ochtend.",
      "Een oud bos met beuken en grove dennen.",
      "Een oude spechtenholte hoog in een beuk.",
      "Uit de holte kijken drie jonge dieren; de moeder komt midden op de dag met een jonge vogel aanzetten.",
      "Een gele tot roomkleurige bef en een donkere ondervacht."
    ] },
    { bron:"Zodion, soortpagina boommarter", sl:{ i:4, t:"Een gele tot roomkleurige bef; bij de steenmarter is die meestal wit. Een marter bij een huis is niet altijd een steenmarter." }, wn:[
      "Veluwe, november.",
      "Een vrijstaand huis aan de bosrand, tussen oude bomen.",
      "De zolder van een schuur aan de bosrand.",
      "Op de zolder liggen gedraaide uitwerpselen met een puntig uiteinde, vol bessenpitten; op een wildcamera een slank, bruin dier.",
      "De bef is roomgeel, niet wit, en de oren staan meer naar het midden van de kop."
    ] }
  ] },
{ id:"steenmarter", no:139, g:"Z", n:"Steenmarter", s:"Martes foina", r:"BAL", l:70, zz:"MA", twin:null,
  h:["BEB","HALF"], a:["NACHT"], v:["GEW","PLANT"], b:["GEB"], w:["ACT"],
  x:"boommarter",
  t:"De boommarter heeft een gele tot roomkleurige keelvlek, een donkere neus en grotere oren, en rust vooral in boomholtes.",
  cs:[
    { sl:{ i:4, t:"Een witte keelvlek die doorloopt tot op de voorpoten, en een roze neus. Hij woont graag in en om huizen." }, bron:"Zodion, soortpagina steenmarter", wn:[
      "De Betuwe, mei. Een dorpskern tussen boomgaarden.",
      "Oude boerderijen met rieten kappen, schuren en houtstapels.",
      "Een zolder met losse isolatie, bereikbaar via een kier onder de dakgoot.",
      "Gedraaide uitwerpselen vol kersenpitten; ’s nachts gestommel, en de buren hebben een kapotte bougiekabel.",
      "Een witte keelvlek die doorloopt tot op de voorpoten, en een roze neus."
    ] },
    { bron:"Zodion, soortpagina steenmarter", sl:{ i:3, t:"Doorgebeten koelslangen en kabels in een geparkeerde auto. Geen ander dier doet dat zo vaak." }, wn:[
      "Utrecht-stad, januari. Een vochtige, zachte nacht.",
      "Een oude woonwijk met binnentuinen, schuurtjes en volle containers.",
      "Een motorruimte van een geparkeerde auto en een kruipruimte onder een schuur.",
      "Doorgebeten koelslangen en isolatieschuim onder de motor; op de schuur gedraaide uitwerpselen vol haren en veertjes.",
      "Grijsbruin, slank, met een lange pluimstaart en een witte keelvlek die tot op de voorpoten loopt."
    ] },
    { bron:"Zodion, soortpagina steenmarter", sl:{ i:3, t:"Rond de schuilplaats liggen latrines met puntige uitwerpselen vol pitjes, en leeggegeten eieren wijzen ook op hem. De jongen worden in maart of april geboren." }, wn:[
      "Noord-Brabant, mei.",
      "Een boerenerf met een kippenren, schuren en een boomgaard.",
      "De hooizolder van een oude schuur.",
      "Op de zolder een latrine met puntige uitwerpselen van 8 à 10 cm vol pitjes en leeggegeten eieren; 's nachts gepiep van jongen.",
      "Een roomwitte bef die tot op de voorpoten doorloopt, en een roze neus."
    ] },
    { bron:"Zodion, soortpagina steenmarter", sl:{ i:4, t:"Een witte of roomwitte bef die vaak tot op de poten doorloopt, een kleine snuit en een roze neus. De boommarter heeft een gele bef." }, wn:[
      "Gelderland, september.",
      "Een dorpskern met een oude kerk en tuinen.",
      "Een takkenhoop achter in een tuin, tegen de kerkmuur.",
      "In de schemering komt een slank, grijsbruin dier uit de takkenhoop en loopt met een prooi in de bek over het kerkhof.",
      "Een witte bef die tot op de poten doorloopt, een kleine snuit en een roze neus."
    ] }
  ] },
{ id:"eekhoorn", no:117, g:"Z", n:"Eekhoorn", s:"Sciurus vulgaris", r:"BAL", l:40, zz:"A", twin:null,
  h:["BOS","BEB"], a:["DAG"], v:["PLANT"], b:["BOOM"], w:["ACT"],
  x:"bosmuis",
  t:"Muizen laten een kort en glad afgeknaagde kegelspil achter zonder rafelig topje, en hazelnoten krijgen een rond gaatje in plaats van in tweeën te worden gekraakt.",
  cs:[
    { sl:{ i:3, t:"Kegelspillen met een rafelig topje en hazelnoten die in twee helften zijn gekraakt. Muizen knagen een gaatje, hij kraakt de noot." }, bron:"Zodion, soortpagina eekhoorn", wn:[
      "Landgoed bij Hilversum, oktober.",
      "Gemengd bos met beuk, fijnspar, grove den en een paar oude walnoten.",
      "Hoge, met elkaar verbonden boomkronen en weinig open plekken.",
      "Kegelspillen met een rafelig topje; hazelnoten in twee helften gekraakt.",
      "Een pluimstaart en, in de winter, oorpluimpjes."
    ] },
    { bron:"Zodion, soortpagina eekhoorn", sl:{ i:3, t:"Aan het eind van de winter zitten ze elkaar in spiralen rond de stam achterna: de paringsjacht." }, wn:[
      "Gelderse Vallei, februari. Een zonnige ochtend.",
      "Een gemengd bos met grove den, lariks en een paar oude eiken.",
      "Een kogelvormig nest van takjes en mos, tegen de stam hoog in een spar.",
      "Twee dieren die elkaar in spiralen rond een stam achternazitten; onder de bomen liggen afgeknaagde dennenappels.",
      "Roodbruin tot donkerbruin, met een lange pluimstaart en oorpluimen."
    ] },
    { bron:"Zodion, soortpagina eekhoorn", sl:{ i:3, t:"Hij klemt paddenstoelen in takvorken en laat van kegels een rafelig spilletje over." }, wn:[
      "Veluwe, oktober.",
      "Een gemengd bos met douglasspar, beuk en eik.",
      "Een takvork op een paar meter hoogte in een jonge beuk.",
      "In de takvork zit een paddenstoel geklemd, en verderop op de grond liggen gestripte kegels met een rafelig spilletje.",
      "Een rossig dier met een witte buik en lange oorpluimen."
    ] },
    { bron:"Zodion, soortpagina eekhoorn", sl:{ i:3, t:"Hij stroopt bast in lange repen af om zijn nest mee te bekleden. Het nest zit minstens 5 meter hoog in de kroon of een vork." }, wn:[
      "Utrechtse Heuvelrug, februari.",
      "Een oud dennenbos met een paar eiken.",
      "Hoog in een vork van een grove den een rond nest van zo'n 40 cm.",
      "Aan een jonge boom is de bast in lange repen afgestroopt; met die repen is het nest bekleed.",
      "Een donkere, grijzige wintervacht en lange pluimen op de oren."
    ] }
  ] },
{ id:"watervleermuis", no:105, g:"Z", n:"Watervleermuis", s:"Myotis daubentonii", r:"HR", l:9, zz:"A", twin:null,
  h:["STIL","BOS"], a:["NACHT"], v:["ONG"], b:["BOOM","GEB"], w:["SLAAP"],
  x:"meervleermuis",
  t:"De meervleermuis is groter (spanwijdte ±30 cm), jaagt boven bredere wateren en heeft zijn meeste energie rond 36 kHz in plaats van rond 49 kHz.",
  cs:[
    { sl:{ i:3, t:"Hij jaagt in rechte banen vlak boven glad water, met een regelmatig tikkend signaal rond 49 kHz." }, bron:"Zodion, soortpagina watervleermuis", wn:[
      "Landgoed in Utrecht, augustus.",
      "Een gracht en vijvers met een gladde, beschutte waterspiegel.",
      "Oude beuken met spechtenholen langs het water, en een ijskelder.",
      "Detector: droge, regelmatige tikken met een piek rond 49 kHz, laag boven het water.",
      "Grote voeten met borstelharen."
    ] },
    { bron:"Zodion, soortpagina watervleermuis", sl:{ i:3, t:"Hij schept insecten van het wateroppervlak met zijn grote voeten, als een hovercraft vlak boven het water." }, wn:[
      "Groningen, augustus. Een windstille avond.",
      "Een smalle, beschutte vaart met bomenrijen langs een boerenerf.",
      "Een oude eik met een spechtenhol en een kier achter een houten brug.",
      "Dieren die als hovercraftjes vlak boven het wateroppervlak in rechte lijnen jagen; soms raken ze het water.",
      "Een middelgrote Myotis met grote voeten en een roze-bruin gezicht."
    ] },
    { bron:"Zodion, soortpagina watervleermuis", sl:{ i:3, t:"Kraamgroepen zitten vooral in holle bomen en verhuizen veel tussen bomen." }, wn:[
      "Gelderland, juni. Een warme avond.",
      "Een landgoed met oude eiken langs een grote vijver.",
      "Een spleet in een holle eik, een paar meter boven de grond.",
      "Bij zonsondergang vliegen tientallen kleine dieren uit de spleet; een week later zitten ze in een andere boom.",
      "Grote voeten en lange, smalle vleugels."
    ] },
    { bron:"Zodion, soortpagina watervleermuis", sl:{ i:3, t:"In de nazomer en herfst zwermt hij bij winterverblijven, zoals forten, bunkers en groeven." }, wn:[
      "Utrecht, september. Een windstille nacht.",
      "Een oud fort met een gracht.",
      "De ingang van een bomvrije ruimte in het fort.",
      "Tientallen kleine dieren cirkelen in het donker rond de ingang en vliegen af en aan.",
      "Op de detector droge tikken; een dier dat bij de gracht jaagt, harkt met grote voeten iets van het oppervlak."
    ] }
  ] },
{ id:"laatvlieger", no:112, g:"Z", n:"Laatvlieger", s:"Eptesicus serotinus", r:"HR", l:12, zz:"A", twin:null,
  h:["BEB","HALF"], a:["NACHT","SCHEMER"], v:["ONG"], b:["GEB"], w:["SLAAP"],
  x:"rosse-vleermuis",
  t:"De rosse vleermuis vliegt hoger en sneller met smalle vleugels, roept met afwisselende ‘plip-plop’-signalen rond 20 kHz en woont in boomholtes.",
  cs:[
    { sl:{ i:3, t:"Luide, langzame roepen rond 25 tot 30 kHz en grote keutels onder de nok van een huis. Hij vliegt zo'n kwartier na zonsondergang uit." }, bron:"Zodion, soortpagina laatvlieger", wn:[
      "Zuid-Holland, juni. Een woonwijk aan de rand van het veenweidegebied.",
      "Weilanden met vee direct achter de tuinen; laanbomen en bosjes.",
      "Woningen uit de jaren dertig met spouwmuren en pannendaken.",
      "Onder de nok keutels van ±1 cm; detector: luide, langzame signalen rond 25–30 kHz.",
      "Groot en donker; de laatste staartwervels steken buiten de vlieghuid uit."
    ] },
    { bron:"Zodion, soortpagina laatvlieger", sl:{ i:3, t:"Hij jaagt met brede vleugels rond lantaarnpalen en vee, al vroeg in de schemering. Zijn staartpunt steekt buiten de vlieghuid uit." }, wn:[
      "Gelderland, september. Al vroeg in de schemering.",
      "Een dorpsrand met bomenlanen en een weiland met koeien.",
      "Een oud kerkje met een spleet onder de dakrand.",
      "Een grote, brede vleugelslag rond lantaarnpalen en rond het vee; harde, lage klikken op de detector.",
      "Groot en donkerbruin, met brede vleugels; de punt van de staart steekt een stukje voorbij het vel tussen de achterpoten."
    ] },
    { bron:"Zodion, soortpagina laatvlieger", sl:{ i:4, t:"Een van de grootste in ons land, met een koffiebruine rug en een buik in de kleur van koffie met melk. Kraamkolonies zitten alleen in gebouwen." }, wn:[
      "Drenthe, juni. Kort na zonsondergang.",
      "Een dorp met boerderijen, weilanden en lanen.",
      "Een spleet achter de houten betimmering van een oude boerderij.",
      "In kleine groepjes vliegen grote, donkere dieren uit; een teller komt op ruim veertig.",
      "Een koffiebruine rug en een buik in de kleur van koffie met melk."
    ] },
    { bron:"Zodion, soortpagina laatvlieger", sl:{ i:2, t:"In de winter kiest hij nauwe, relatief droge plekken, zoals spouwmuren en spleten op zolders en in kelders." }, wn:[
      "Overijssel, januari. Een droge, koude week.",
      "Een woonwijk uit de jaren zestig.",
      "Een nauwe, droge spouwmuur onder het dak.",
      "Bij een verbouwing komt een groot dier tevoorschijn uit de spouw, in diepe winterslaap.",
      "Groot, met een koffiebruine rug en een lichtere buik."
    ] }
  ] },
{ id:"waterspitsmuis", no:104, g:"Z", n:"Waterspitsmuis", s:"Neomys fodiens", r:"BAL", l:15, zz:"MA", twin:null,
  h:["STROOM","STIL","MOER"], a:["NACHT","DAG"], v:["ONG","VIS"], b:["HOL"], w:["ACT"],
  x:"gewone-bosspitsmuis",
  t:"De bosspitsmuis is driekleurig (donkere rug, bruine flank, lichte buik), mist de haarkiel onder de staart en jaagt niet onder water.",
  cs:[
    { sl:{ i:3, t:"Uitwerpselen met resten van waterinsecten en vlokreeftjes op een steen aan het water. Hij is de enige spitsmuis die zo in het water jaagt." }, bron:"Zodion, soortpagina waterspitsmuis", wn:[
      "Veenweidegebied, mei.",
      "Een sloot met helder, schoon water vol ongewervelden.",
      "Een onbeschoeide, begroeide oever met stenen en wortels op de waterlijn.",
      "Op een steen kleine uitwerpselen met resten van kokerjuffers en vlokreeftjes.",
      "Zwart met een witte buik en een kiel van stijve haren onder de staart."
    ] },
    { bron:"Zodion, soortpagina waterspitsmuis", sl:{ i:3, t:"Hij loopt onder water over de bodem en glanst dan zilverig door de luchtlaag in zijn vacht." }, wn:[
      "Twente, februari. Een heldere, koude dag.",
      "Een snelstromende beek met grindbedden en ondiepe stukken.",
      "Een holle oever onder een els, net boven de waterlijn.",
      "Een klein, zwart dier dat onder water over de bodem loopt en dan zilverig glanst door de lucht in de vacht.",
      "Zwart van boven en wit van onder, met een rij stijve haren onder de staart."
    ] },
    { bron:"Zodion, soortpagina waterspitsmuis", sl:{ i:4, t:"Franjes van stijve haren aan de achtervoeten en onder aan de staart helpen hem bij het zwemmen." }, wn:[
      "Friesland, juni.",
      "Een gebied met schone sloten en ruig begroeide oevers.",
      "Een oeverhol onder de graszode, met de ingang onder het wateroppervlak.",
      "Uit het hol komt een klein, zwart diertje met een witte buik dat meteen onder duikt.",
      "Franjes van stijve haren aan de achtervoeten en onder aan de staart."
    ] },
    { bron:"Zodion, soortpagina waterspitsmuis", sl:{ i:3, t:"Hij eet vooral ongewervelden, maar ook kleine vissen en amfibie-eieren, en blijft tot 20 seconden onder water." }, wn:[
      "Overijssel, april.",
      "Een heldere, niet te voedselrijke beek met ruige oevers.",
      "Een ondiep stuk van de beek met kikkerdril aan de kant.",
      "Een donker diertje met een lange, puntige snuit duikt en komt boven met een stukje dril.",
      "Zwart van boven en wit van onder, met zwemfranjes aan de achtervoeten."
    ] }
  ] },
{ id:"hermelijn", no:140, g:"Z", n:"Hermelijn", s:"Mustela erminea", r:"BAL", l:35, zz:"A", twin:null,
  h:["HALF","OPEN","DUIN"], a:["DAG","NACHT"], v:["GEW"], b:["HOL"], w:["ACT"],
  x:"wezel",
  t:"De wezel is kleiner, heeft een korte staart zonder zwarte punt, en de grens tussen bruin en wit is grillig in plaats van recht.",
  cs:[
    { sl:{ i:3, t:"In de sneeuw steeds twee prenten schuin naast elkaar, en dunne gedraaide uitwerpselen. Hij springt in plaats van te lopen." }, bron:"Zodion, soortpagina hermelijn", wn:[
      "Kop van Noord-Holland, januari. De overgang van duin naar polder.",
      "Een duinvallei en vochtige graslanden met veel woelmuizen.",
      "Takkenrillen, steenhopen en houtwallen als dekking.",
      "Dunne, gedraaide uitwerpselen; in de sneeuw steeds twee prenten schuin naast elkaar.",
      "Een staartpunt die altijd zwart is."
    ] },
    { bron:"Zodion, soortpagina hermelijn", sl:{ i:4, t:"Zijn staartpunt is altijd zwart, ook als hij in de winter helemaal wit wordt. De kleinere wezel heeft geen zwarte punt." }, wn:[
      "Flevoland, juli. Langs een akker met graszoom.",
      "Graslanden en dijken vol muizenholletjes en hier en daar een takkenhoop.",
      "Een steenstort aan de voet van een dijk.",
      "Een slank, bruin diertje gaat rechtop zitten om rond te kijken en verdwijnt dan met grote sprongen; het sleept een woelrat mee.",
      "Groter dan een wezel, bruin met een scherpe grens naar de roomwitte buik, en een staartpunt die zwart is."
    ] },
    { bron:"Zodion, soortpagina hermelijn", sl:{ i:3, t:"In de winter wordt de vacht bij een deel van de dieren wit, maar de staartpunt blijft altijd zwart." }, wn:[
      "Friesland, januari. Een strenge vorstperiode.",
      "Een veengebied met rietland en ruige graslanden.",
      "Een oud konijnenhol in een dijkje langs het rietland.",
      "Een helemaal wit dier schiet het hol uit, met alleen een zwarte punt aan de staart.",
      "Een lange, dichtbehaarde staart met een zwarte pluim."
    ] },
    { bron:"Zodion, soortpagina hermelijn", sl:{ i:4, t:"Een strakke, rechte grens tussen de bruine rug en de witte buik. Bij de wezel is die grens kronkelig." }, wn:[
      "Gelderland, oktober.",
      "Een uiterwaard met ruigte, rietkragen en een paar meidoorns.",
      "Een modderige rand langs een oude rivierarm.",
      "In de modder groepjes prenten op regelmatige afstanden van 30 à 50 cm; op een paaltje een puntig uitwerpsel van 6 cm dat vooral uit haar bestaat.",
      "Een strakke, rechte grens tussen de bruine rug en de witte buik."
    ] }
  ] },
{ id:"bruinvis", no:149, g:"Z", n:"Bruinvis", s:"Phocoena phocoena", r:"HR", l:155, zz:"MA", twin:null,
  h:["ZEE"], a:["DAG","NACHT"], v:["VIS"], b:["WATER"], w:["ACT"],
  x:"tuimelaar",
  t:"De tuimelaar is twee keer zo groot (±3 m), heeft een duidelijke snavel en een hoge, sikkelvormige rugvin, en springt vaak boven water uit.",
  cs:[
    { sl:{ i:4, t:"Geen snavel en schopvormige tanden. Hij is de kleinste walvisachtige van de Noordzee." }, bron:"Zodion, soortpagina bruinvis", wn:[
      "Noordzeekust bij Egmond, maart.",
      "Ondiepe kustzee met veel haring en zandspiering.",
      "Je kijkt vanaf de duinrand over zee, met een telescoop.",
      "Akoestische monitoring vangt zeer hoge klikken op; een kleine, driehoekige vin rolt boven water.",
      "Geen snavel, en schopvormige tanden."
    ] },
    { bron:"Zodion, soortpagina bruinvis", sl:{ i:4, t:"Een stompe kop zonder snavel en een kleine driehoekige rugvin, die rustig boven water rolt. Hij springt bijna nooit." }, wn:[
      "Oosterschelde, april. Een windstille dag met vlak water.",
      "Een getijdengebied achter een stormvloedkering met zeegras en mosselpercelen.",
      "Een geul langs de dijk waar het water bij het keren van het tij rustig wordt.",
      "Een kleine rugvin die een paar keer rustig boven water rolt; een korte, zachte pf bij het ademen.",
      "Tot anderhalve meter, donkergrijs met een lichte buik, zonder snavel en met een kleine driehoekige rugvin."
    ] },
    { bron:"Zodion, soortpagina bruinvis", sl:{ i:3, t:"Dode dieren spoelen vooral aan tussen december en april; soms met bijtwonden van een grijze zeehond." }, wn:[
      "Kust van Terschelling, februari. Na een paar dagen westenwind.",
      "Een breed zandstrand aan de Noordzeekant van het eiland.",
      "De vloedlijn, tussen aangespoeld wier en schelpen.",
      "Een klein, dood zeezoogdier van ruim een meter; strandingsonderzoekers zien diepe bijtwonden en halen het dier op.",
      "Donkergrijs met een lichte buik, een stompe kop zonder snavel, een kleine driehoekige rugvin en spatelvormige tanden."
    ] },
    { bron:"Zodion, soortpagina bruinvis", sl:{ i:3, t:"Kalveren worden in de late lente en zomer geboren en zijn bij de geboorte zo'n 70 tot 80 cm." }, wn:[
      "Noordzee bij Texel, juli. Een kalme zee.",
      "Ondiepe kustzee met scholen haring en zandspiering.",
      "Vanaf een boot, een paar kilometer uit de kust.",
      "Een klein groepje dat rustig aan de oppervlakte ademt; naast een volwassen dier rolt een heel klein exemplaar van nog geen meter mee.",
      "Donkergrijs met een lichte buik, een stompe kop zonder snavel en een kleine, driehoekige rugvin."
    ] }
  ] },
{ id:"vos", no:134, g:"Z", n:"Vos", s:"Vulpes vulpes", r:"BAL", l:105, zz:"A", twin:null,
  h:["HALF","BOS","BEB","DUIN"], a:["NACHT","SCHEMER"], v:["GEW","ONG","PLANT"], b:["HOL"], w:["ACT"],
  x:"das",
  t:"Een dassenburcht heeft grote zandhopen met beddingmateriaal ervoor en in de buurt een latrine met kuiltjes. De dassenprent heeft vijf tenen naast elkaar met lange nagels, geen ovale prent met vier tenen.",
  cs:[
    { sl:{ i:4, t:"Een ovale prent met vier tenen, waarbij tussen de buitenste tenen en de bal een kruis past. Bij een hond lukt dat niet." }, bron:"Zodion, soortpagina vos; Zodion, nieuwsbericht Herkennen van prenten van wasbeerhond, vos en hond", wn:[
      "Duinen bij Castricum, februari.",
      "Open duingrasland met struweel van duindoorn en meidoorn.",
      "Zandige hellingen met konijnen en een rustige, begroeide duinvallei.",
      "Een uitwerpsel met een gedraaide punt boven op een graspol; ’s nachts een hees gekrijs.",
      "Ovale prent met vier tenen; tussen de buitenste tenen en de bal past een kruis."
    ] },
    { bron:"Zodion, soortpagina vos", sl:{ i:4, t:"Een rossige vacht en een pluimstaart met een witte punt. Zijn hol ruikt sterk naar muskus." }, wn:[
      "Amsterdam, begin mei. Een volkstuincomplex aan de rand van de stad.",
      "Tuinen met schuurtjes, composthopen en een begroeide spoordijk.",
      "Een gat onder een schuurtje met een paar kleinere pijpen ernaast en een sterke, muskusachtige geur.",
      "Jongen spelen overdag bij het hol; botjes, veren en een kippenpoot liggen verspreid rond de ingang.",
      "Rossig, met witte keel, zwarte achterkant van de oren en een lange pluimstaart met witte punt."
    ] },
    { bron:"Zodion, soortpagina vos", sl:{ i:3, t:"In de paartijd, van december tot februari, volgt het mannetje het vrouwtje een paar dagen. Hij loopt vaak in draf." }, wn:[
      "Drenthe, januari. Verse sneeuw.",
      "Een landbouwgebied met bosjes en houtwallen.",
      "Een akkerrand langs een houtwal.",
      "In de sneeuw lopen twee sporen van slanke, hondachtige prenten in draf vlak naast elkaar, kilometers lang.",
      "In de prent staan de buitenste tenen helemaal achter de binnenste."
    ] },
    { bron:"Zodion, soortpagina vos", sl:{ i:2, t:"Zijn hol is ovaal en hoger dan breed, en ruikt ranzig-zuur. Een dassenburcht is breder dan hoog." }, wn:[
      "Zuid-Holland, april.",
      "Een duinrand met struweel en een golfbaan.",
      "Een zandige helling met een paar ovale gaten die hoger zijn dan breed.",
      "Bij de gaten hangt een ranzig-zure geur, en er liggen veren en botjes.",
      "Een dier met een dikke, lange staart met een witte punt."
    ] }
  ] },
{ id:"ree", no:144, g:"Z", n:"Ree", s:"Capreolus capreolus", r:"BAL", l:115, zz:"A", twin:null,
  h:["BOS","HALF","OPEN"], a:["SCHEMER","DAG","NACHT"], v:["PLANT"], b:["VEG"], w:["ACT"],
  x:"damhert",
  t:"Het damhert is groter, heeft een lange staart met een zwarte streep, vaak een gevlekte vacht en een schopvormig gewei. Het bronst in oktober, niet in de zomer.",
  cs:[
    { sl:{ i:3, t:"Laag kapotgeschuurde boompjes en een blaffend geluid in de schemering. Geen ander hert blaft zo." }, bron:"Zodion, soortpagina ree", wn:[
      "Achterhoek, eind juli.",
      "Kleinschalig landschap van bosjes, maïs en grasland.",
      "Bosranden met jonge opslag en ruigte als dekking.",
      "Laag kapotgeschuurde boompjes en glanzend zwarte keutels; in de schemering een blaffend geluid.",
      "Smalle hoefprent van ±4–5 cm."
    ] },
    { bron:"Zodion, soortpagina ree", sl:{ i:4, t:"Een witte spiegel zonder zichtbare staart. Het damhert heeft wel een lange staart." }, wn:[
      "Overijssel, januari. Een koude ochtend met witte rijp op het gras.",
      "Akkers met wintergraan tussen kleine bosjes.",
      "Een groep van zes dieren midden op een akker; in de rijp ligt een rond, kaal plekje.",
      "Smalle hoefprenten en kleine, glanzende keutels; bij onraad laten de dieren een witte achterkant zien.",
      "Een klein hert met een witte spiegel, maar zonder staart en zonder zwarte staartstreep."
    ] },
    { bron:"Zodion, soortpagina ree", sl:{ i:3, t:"De bronst valt in juli en augustus: de bok snuffelt aan de geit en rent in rondjes achter haar aan." }, wn:[
      "Veluwe, eind juli. Een warme middag.",
      "Een bosrand met een open plek en een akker.",
      "Een open plek met hoog gras aan de rand van het bos.",
      "Een bok met een kort gewei rent in rondjes achter een geit aan.",
      "Hoefafdrukken van 3 à 4 cm breed, met de bijhoeven recht achter de voorhoeven."
    ] },
    { bron:"Zodion, soortpagina ree", sl:{ i:3, t:"De kalfjes worden eind mei of begin juni geboren en liggen de eerste maanden verborgen op de grond." }, wn:[
      "Achterhoek, begin juni.",
      "Een hooiland langs een bosrand dat binnenkort wordt gemaaid.",
      "Een kuiltje diep in het hoge gras.",
      "Bij het afzoeken voor het maaien ligt er een klein jong met witte vlekken roerloos weggedoken; de moeder is nergens te zien.",
      "Het jong heeft witte vlekken op een roodbruine vacht."
    ] }
  ] },
{ id:"edelhert", no:145, g:"Z", n:"Edelhert", s:"Cervus elaphus", r:"BAL", l:220, zz:"MA", twin:null,
  h:["BOS","HEI"], a:["SCHEMER","NACHT"], v:["PLANT"], b:["VEG"], w:["ACT"],
  x:"damhert",
  t:"Het damhert is kleiner en heeft een schopvormig gewei en een lange staart met zwarte streep. Een bronstig damhert boert kort en rochelend; het edelhert brult langgerekt.",
  cs:[
    { sl:{ i:4, t:"Een hoefprent van 8 tot 9 cm: hij is het grootste hert van Nederland. In de bronst brult hij diep en langgerekt." }, bron:"Zodion, soortpagina edelhert", wn:[
      "Veluwe, eind september.",
      "Uitgestrekt bos, afgewisseld met heidevelden en zandverstuivingen.",
      "Grote, rustige open plekken met een paar modderige poelen.",
      "Bast op borsthoogte in brede stroken geschild; in de schemering een diep, langgerekt geluid.",
      "Grote hoefprent van ±8–9 cm."
    ] },
    { bron:"Zodion, soortpagina edelhert", sl:{ i:3, t:"In maart werpen de mannetjes hun gewei af. Dan lopen er mannetjes zonder gewei of met één stang rond." }, wn:[
      "Oostvaardersplassen, maart. Een koude, heldere dag.",
      "Een groot, open grasland met plassen, rietland en vlierstruweel.",
      "Een kale wilg waarvan de bast tot ver boven heuphoogte is afgeschild.",
      "Een roedel van tientallen dieren; mannetjes zonder gewei of met één kant, en overal grote, afgeworpen geweistangen.",
      "Groot en roodbruin in de zomer, grijsbruin in de winter, met een lichte spiegel en een korte staart."
    ] },
    { bron:"Zodion, soortpagina edelhert", sl:{ i:3, t:"In de bronst rollen de mannetjes zich in modderpoelen die ze met urine en sperma hebben bespat, om indruk te maken op de hindes." }, wn:[
      "Veluwe, begin oktober. Een mistige ochtend.",
      "Een overgang van bos naar een open heideveld.",
      "Een natte, modderige kuil aan de bosrand die scherp ruikt.",
      "Een groot mannetje rolt zich in de modder; in de verte klinken diepe, langgerekte roepen van andere mannetjes.",
      "Een gewei met meer dan acht enden."
    ] },
    { bron:"Zodion, soortpagina edelhert", sl:{ i:3, t:"Hindes en jongen leven in roedels, geleid door een dominante leidhinde met een kalf. De mannetjes leven buiten de bronst apart." }, wn:[
      "Veluwe, juni. Een warme ochtend.",
      "Een open heidegebied met bosranden.",
      "Een dichte varenbegroeiing aan de bosrand.",
      "Een groep hindes met jongen wordt geleid door één oudere hinde; een jong ligt nog verstopt in de varens.",
      "Donkere keutels van 15 à 30 mm in groepjes, en hoefprenten van 6 à 7 cm lang."
    ] }
  ] },
{ id:"damhert", no:146, g:"Z", n:"Damhert", s:"Dama dama", r:"BAL", l:150, zz:"MA", twin:null,
  h:["DUIN","BOS","HALF"], a:["SCHEMER","DAG"], v:["PLANT"], b:["VEG"], w:["ACT"],
  x:"ree",
  t:"Het ree is kleiner, heeft vrijwel geen zichtbare staart, een effen vacht en een klein, rechtopstaand gewei. Het bronst in de zomer, niet in oktober.",
  cs:[
    { sl:{ i:4, t:"Een lange staart met een zwarte streep, die steeds heen en weer zwiept. Ree en edelhert hebben dat niet." }, bron:"Zodion, soortpagina damhert", wn:[
      "Duinen bij Amsterdam, oktober.",
      "Duinbos, struweel en open duingrasland.",
      "Een gebied zonder wolven of andere grote jagers, met een hoge graasdruk.",
      "Keutels groter dan die van een ree; een kort, rochelend geluid bij een uitgekrabde kuil.",
      "Een lange staart met een zwarte streep."
    ] },
    { bron:"Zodion, soortpagina damhert", sl:{ i:4, t:"Een witte spiegel met zwarte rand en een lange staart, en in de zomer witte vlekken op de rug. Bij schrik springt hij met vier poten tegelijk weg." }, wn:[
      "Duinen bij Wassenaar, juni. Een stil duinbos.",
      "Duinbos met open, grazige valleien.",
      "In het hoge gras aan de bosrand een plat gelegen plekje, net groot genoeg voor een jong dier.",
      "Een groep hindes met gevlekte jongen; bij schrik springen ze met vier poten tegelijk weg.",
      "Bruin met witte vlekken in de zomer en een spiegel met zwarte rand en een lange staart."
    ] },
    { bron:"Zodion, soortpagina damhert", sl:{ i:3, t:"Volwassen mannetjes hebben een schoffelvormig gewei, dat elk jaar in april of mei wordt afgeworpen." }, wn:[
      "Duinen bij Haarlem, april.",
      "Een licht loofbos met dichte ondergroei in de duinen.",
      "Een open plek tussen de meidoorns.",
      "Op de grond ligt een afgeworpen geweistang met een brede, schoffelvormige plaat.",
      "Een witte spiegel met een zwarte middenstreep, zwart omrand, en een lange staart met een donkere streep."
    ] },
    { bron:"Zodion, soortpagina damhert", sl:{ i:3, t:"In de winter schilt hij bast met tandsporen tot zo'n 2 meter hoogte, en eet hij ook hulst en heide." }, wn:[
      "Gelderland, februari. Een koude week.",
      "Een gemengd bos met beuken en veel hulst in de ondergroei.",
      "Een jonge beuk aan een bospad.",
      "In de bast zitten tandsporen tot op zo'n 2 meter hoogte; de hulst eromheen is afgevreten.",
      "Hoefprenten van zo'n 5 bij 8 cm."
    ] }
  ] },
{ id:"wild-zwijn", no:143, g:"Z", n:"Wild zwijn", s:"Sus scrofa", r:"BAL", l:160, zz:"MA", twin:null,
  h:["BOS"], a:["NACHT","SCHEMER"], v:["PLANT","ONG"], b:["VEG"], w:["ACT"],
  x:"edelhert",
  t:"Een hertenprent heeft smallere hoeven. Als de bijhoeven al zichtbaar zijn, staan die recht achter de hoeven en niet breed uitstaand.",
  cs:[
    { sl:{ i:3, t:"Grote stukken omgewoelde bodem en modder op kniehoogte tegen bomen: schuurbomen na een modderbad." }, bron:"Zodion, soortpagina wild zwijn; Zodion, nieuwsbericht Wilde hoefdieren: herkenning van sporen", wn:[
      "Veluwe, november.",
      "Gemengd bos met veel eik en beuk, in een mastjaar.",
      "Vochtige laagten met modderpoelen.",
      "Grote stukken omgewoelde bodem; bomen met modder op kniehoogte.",
      "Prent met twee hoeven en breed uitstaande bijhoeven."
    ] },
    { bron:"Zodion, soortpagina wild zwijn", sl:{ i:3, t:"De jongen zijn de eerste vier maanden gestreept, als kleine watermeloenen. Ze lopen in een rij achter hun moeder aan." }, wn:[
      "Midden-Limburg bij Roermond, april. Een droge ochtend.",
      "Een gemengd bos naast een maïsakker en een natuurgebied met heide.",
      "Een kuil van ruim een meter, bekleed met afgebroken takken en gras, in een dichte struik.",
      "Gestreepte, kleine jongen die achter hun moeder aan lopen; in de berm is de grasmat in brede stroken omgeploegd.",
      "Grijsbruin en ruig, met een lange snuit; de jongen hebben lichte lengtestrepen."
    ] },
    { bron:"Zodion, soortpagina wild zwijn", sl:{ i:3, t:"Overdag rust hij in dichte begroeiing in een uitgeschraapte holte, de ketel. In de winter liggen er vaak meerdere dieren samen." }, wn:[
      "Veluwe, januari. Een koude ochtend.",
      "Een loofbos met eiken en beuken, naast akkers.",
      "Een dichte, donkere bramenbegroeiing.",
      "In de bramen een uitgeschraapte holte waarin een paar grote dieren dicht tegen elkaar aan liggen.",
      "Een borstelige vacht en een wroetschijf aan de snuit."
    ] },
    { bron:"Zodion, soortpagina wild zwijn", sl:{ i:3, t:"Hoefprenten tot 12 cm lang, waarbij de bijhoeven meestal zichtbaar zijn. Modderbaden liggen op van nature natte plekken." }, wn:[
      "Midden-Limburg, augustus. Een warme dag.",
      "Een bos op de grens met Duitsland, met natte laagtes.",
      "Een van nature natte plek in het bos.",
      "Rond de modderpoel liggen hoefprenten van zo'n 10 cm, met daarachter de afdrukken van de bijhoeven.",
      "Paden door het bos van minstens 30 cm breed."
    ] }
  ] },
{ id:"haas", no:130, g:"Z", n:"Haas", s:"Lepus europaeus", r:"BAL", l:60, zz:"A", twin:null,
  h:["OPEN","HALF"], a:["SCHEMER","NACHT"], v:["PLANT"], b:["GROND"], w:["ACT"],
  x:"konijn",
  t:"Het konijn is kleiner, graaft burchten met veel pijpen en heeft kortere oren zonder zwarte punten. Zijn jongen worden naakt en blind geboren.",
  cs:[
    { sl:{ i:4, t:"Lange oren met zwarte punten. Een konijn heeft kortere oren zonder zwarte punt." }, bron:"Zodion, soortpagina haas", wn:[
      "Groningen, maart.",
      "Grootschalige kleiakkers en graslanden.",
      "Weinig dekking: geen houtwallen, alleen sloten en een paar bermen.",
      "Een ondiepe kuil in de akker en platte, ronde keutels met grove vezels.",
      "Lange oren met zwarte punten."
    ] },
    { bron:"Zodion, soortpagina haas", sl:{ i:2, t:"Hij graaft geen holen, maar ligt in een leger: een ondiepe kuil in het open veld. Pas op het laatste moment springt hij op." }, wn:[
      "Bij Den Bosch, september. Een stoppelveld na de maïsoogst.",
      "Een open akkerlandschap met sloten en een paar knotwilgen.",
      "Een ondiepe kuil, het leger, in de rand van het veld.",
      "Een dier dat pas op het laatste moment opspringt en zigzaggend wegrent; in de modder lange achterpoten voor de korte voorpoten.",
      "Groot en goudbruin, met lange oren met zwarte punten en lange achterpoten."
    ] },
    { bron:"Zodion, soortpagina haas", sl:{ i:3, t:"De jongen worden in een open nest geboren, niet in een hol. Ze verspreiden zich na een paar dagen, maar komen elke dag terug om gezoogd te worden." }, wn:[
      "Flevoland, mei.",
      "Een open akkerland met graanvelden.",
      "Een kaal plekje aan de rand van een graanveld.",
      "Drie jongen met vacht en open ogen zitten weggedoken; ze verspreiden zich, maar komen elke avond terug naar dezelfde plek.",
      "Lange oren met zwarte punten en een staart die van boven zwart is."
    ] },
    { bron:"Zodion, soortpagina haas", sl:{ i:3, t:"Vraatsporen zitten hoger dan die van een konijn en zijn schuin en strak afgesneden. De keutels zijn twee keer zo groot als die van een konijn." }, wn:[
      "Zeeland, januari. Een koude ochtend.",
      "Een kwelder langs de dijk.",
      "Lage struikjes en jonge loten op de dijk.",
      "Takjes zijn hoger dan een konijn kan komen schuin en strak afgebeten; ertussen liggen keutels die twee keer zo groot zijn als konijnenkeutels.",
      "Prenten met vijf tenen aan de voorpoten en vier aan de achterpoten."
    ] }
  ] },
{ id:"konijn", no:131, g:"Z", n:"Konijn", s:"Oryctolagus cuniculus", r:"BAL", l:45, zz:"A", twin:null,
  h:["DUIN","HALF","BEB"], a:["SCHEMER"], v:["PLANT"], b:["HOL"], w:["ACT"],
  x:"haas",
  t:"De haas is groter, graaft niet maar ligt in een ondiepe kuil, en heeft lange oren met zwarte punten. Zijn keutels zijn platter en groter.",
  cs:[
    { sl:{ i:3, t:"Een hoop keutels op een vast punt en veel krabkuiltjes in kort begraasd gras. Ze leven in groepen." }, bron:"Zodion, soortpagina konijn", wn:[
      "Zeeuwse duinen, mei.",
      "Kort begraasd duingrasland met struweel.",
      "Zandige hellingen waar je makkelijk kunt graven.",
      "Een hoop ronde keutels op een duintopje en veel kleine krabkuiltjes.",
      "Korte oren zonder zwarte punten."
    ] },
    { bron:"Zodion, soortpagina konijn", sl:{ i:3, t:"Bij gevaar trommelt hij met de achterpoten en schiet hij een hol in. Hij graaft zelf gangenstelsels; een haas niet." }, wn:[
      "Texel, oktober. Een zonnige middag.",
      "Duingrasland met mos en lage struiken.",
      "Een helling vol holen met zand voor de ingangen en paadjes ertussen.",
      "Dieren die bij gevaar met de staart omhoog naar een hol rennen en met de achterpoten op de grond trommelen.",
      "Klein en grijsbruin, met korte oren zonder zwarte punten en een witte staartonderkant."
    ] },
    { bron:"Zodion, soortpagina konijn", sl:{ i:2, t:"Het vrouwtje bouwt een nest van gras en eigen haar in een apart gangetje, de wentel, en sluit de ingang af met aarde, gras of bladeren." }, wn:[
      "Noord-Holland, april.",
      "Een duinrand met grazige hellingen.",
      "Een kort gangetje los van de grote burcht, met de ingang dichtgemaakt met aarde en gras.",
      "Onder de aarde een bolvormig nest van gras en haar, met jongen erin.",
      "Ronde keutels in hoopjes, en wissels van zo'n 10 cm breed."
    ] },
    { bron:"Zodion, soortpagina konijn", sl:{ i:3, t:"Myxomatose en VHS zijn belangrijke virusziekten. Myxomatose wordt door muggen en vlooien overgedragen." }, wn:[
      "Drenthe, september.",
      "Een zandige bosrand langs een weg.",
      "Een berm met een paar oude holen.",
      "Langs de bosrand liggen een paar dode dieren; volgens de beheerder is hier een virusziekte rondgegaan.",
      "Schuin en scherp afgebeten stengels laag bij de grond, en een gangenstelsel met veel ingangen."
    ] }
  ] },
{ id:"egel", no:101, g:"Z", n:"Egel", s:"Erinaceus europaeus", r:"BAL", l:25, zz:"A", twin:null,
  h:["HALF","BEB"], a:["NACHT"], v:["ONG"], b:["VEG"], w:["SLAAP"],
  x:"bruine-rat",
  t:"Rattenuitwerpselen zijn kleiner (±1–2 cm), hebben stompe uiteinden en bevatten geen keverresten. Ratten lopen vaste paden met holen erlangs.",
  cs:[
    { sl:{ i:3, t:"Glanzend zwarte uitwerpselen vol keverresten en luid gesnuif in de nacht. Hij is ons enige zoogdier met stekels." }, bron:"Zodion, soortpagina egel", wn:[
      "Een vinexwijk, juni.",
      "Tuinen met gazons, borders en heggen.",
      "Ruige hoeken met bladhopen en schuttingen met hier en daar een gat.",
      "Glanzende, zwarte uitwerpselen vol keverresten; ’s nachts luid gesnuif.",
      "Prent met vijf tenen, zo'n 2,5 cm breed."
    ] },
    { bron:"Zodion, soortpagina egel", sl:{ i:4, t:"Een lijf vol stekels. In de winter slaapt hij opgerold in een hoop blad." }, wn:[
      "Leiden, november. Na de eerste nachtvorst.",
      "Een volkstuin met heggen, hopen blad en composthopen.",
      "Een grote, droge hoop blad onder een conifeer, met een opening aan de onderkant.",
      "In de bladhoop een bol van bladeren en gras; er ligt een opgerold dier in dat nauwelijks ademt.",
      "Bedekt met stekels, met een spitse snuit en kleine pootjes."
    ] },
    { bron:"Zodion, soortpagina egel", sl:{ i:3, t:"Bij een sterke geur schuimt hij en smeert hij zich in met speeksel. Waarom is onbekend, en een schuimend dier is niet per se ziek." }, wn:[
      "Utrecht, juli. Een warme avond.",
      "Een woonwijk met tuinen, heggen en een plantsoen.",
      "Een stuk gazon naast een composthoop.",
      "Een dier kauwt op iets dat sterk ruikt, krijgt schuim op de bek en smeert dat met zijn tong over zijn rug.",
      "Uitwerpselen van 3 à 6 cm, zwart en glinsterend van insectenresten."
    ] },
    { bron:"Zodion, soortpagina egel", sl:{ i:3, t:"Op ongeveer drie weken verlaten de jongen 's nachts het nest en volgen ze hun moeder. Ze worden geboren van juni tot oktober." }, wn:[
      "Gelderland, september.",
      "Een dorpsrand met tuinen en een bosrand.",
      "Een dichte heg met een nest van blad eronder.",
      "Na zonsondergang lopen vier kleine jongen achter hun moeder aan over het gazon.",
      "Prenten van zo'n 2,5 cm breed met vijf tenen; ronde voorprenten en langere achterprenten."
    ] }
  ] },
{ id:"wezel", no:141, g:"Z", n:"Wezel", s:"Mustela nivalis", r:"BAL", l:22, zz:"A", twin:null,
  h:["HALF","OPEN"], a:["DAG","NACHT"], v:["GEW"], b:["HOL"], w:["ACT"],
  x:"hermelijn",
  t:"De hermelijn is groter, heeft een langere staart met altijd een zwarte punt, en de grens tussen bruin en wit loopt recht.",
  cs:[
    { sl:{ i:4, t:"Een korte staart zonder zwarte punt. Hij is het kleinste roofdier van Europa." }, bron:"Zodion, soortpagina wezel", wn:[
      "Bij Den Bosch, juli.",
      "Akkers met brede grasbermen en slootkanten.",
      "Een jaar met heel veel veldmuizen.",
      "Heel dunne, gedraaide uitwerpselen van ±2–3 mm; een muizenhol met een nest van muizenhaar.",
      "Een korte staart zonder zwarte punt."
    ] },
    { bron:"Zodion, soortpagina wezel", sl:{ i:3, t:"Hij is zo klein dat hij muizen achterna kan in hun eigen gangetjes. Zijn prenten verdwijnen dan ook in muizenholen." }, wn:[
      "Drenthe, februari. Dunne sneeuw.",
      "Een akker met houtwallen en ruige bermen.",
      "Een gangetje van een veldmuis aan de rand van een takkenhoop.",
      "In de sneeuw heel kleine prenten die steeds in muizengangen verdwijnen; het dier past door een gaatje van 3 cm.",
      "Heel klein en bruin met een witte buik, met een korte staart zonder zwarte punt."
    ] },
    { bron:"Zodion, soortpagina wezel", sl:{ i:4, t:"Een korte, bruine staart zonder zwarte punt en een grillige grens tussen rug en buik. De hermelijn is groter en heeft een zwarte staartpunt." }, wn:[
      "Drenthe, eind mei.",
      "Akkerland met heggen en houtwallen.",
      "Een spleet onder de stenen voet van een oude schuur.",
      "Een klein, slank dier sleept een woelmuis naar binnen; binnen klinkt gepiep van jongen.",
      "Een korte, bruine staart zonder zwarte punt en een grillige grens tussen bruine rug en witte buik."
    ] },
    { bron:"Zodion, soortpagina wezel", sl:{ i:3, t:"Hij is vooral overdag actief en gaat op zijn achterpoten staan om rond te kijken: kegelen." }, wn:[
      "Zeeland, augustus. Een zonnige middag.",
      "Een akkergebied met dijken en heggen.",
      "Een stapel stenen aan de voet van een dijk.",
      "Midden op de dag steekt een piepklein dier zijn kop tussen de stenen uit, gaat even rechtop staan om rond te kijken en verdwijnt weer.",
      "Uitwerpselen van zo'n 3 cm lang en 3 mm dik."
    ] }
  ] },
{ id:"bunzing", no:142, g:"Z", n:"Bunzing", s:"Mustela putorius", r:"BAL", l:50, zz:"A", twin:null,
  h:["HALF","MOER"], a:["NACHT"], v:["GEW"], b:["HOL","GEB"], w:["ACT"],
  x:"steenmarter",
  t:"De steenmarter is groter, heeft een witte keelvlek en geen gezichtsmasker, klimt veel en woont vooral op zolders.",
  cs:[
    { sl:{ i:3, t:"Een voorraad verlamde padden en kikkers met een beet in de rug, en een sterke, onaangename geur. Hij legt graag zo'n voorraad aan." }, bron:"Zodion, soortpagina bunzing", wn:[
      "Utrecht, december. Veenweidegebied.",
      "Sloten met veel kikkers, en knotwilgen.",
      "Een boerenerf met houtstapels en een schuur met een kruipruimte.",
      "Een voorraad verlamde padden en kikkers; een sterke, onaangename geur.",
      "Een licht gezichtsmasker op een donkere kop."
    ] },
    { bron:"Zodion, soortpagina bunzing", sl:{ i:4, t:"Een donkere band over de ogen tussen witte vlekken: een bandietenmasker. Hij jaagt veel op kikkers en padden." }, wn:[
      "Overijssel, maart. Een zachte, natte avond waarin kikkers en salamanders naar de poel trekken.",
      "Een boerenerf naast een moerasje met poelen.",
      "Een kruipruimte onder een stal met een opening van een paar centimeter.",
      "Iets donkers met een witte snuit en witte oorranden sluipt langs de poel en pakt een kikker. In de stal ruikt het naar musk.",
      "Donkerbruin met een gelige ondervacht die erdoorheen schemert, en een donkere band over de ogen."
    ] },
    { bron:"Zodion, soortpagina bunzing", sl:{ i:2, t:"In de winter zoekt hij warme plekken op, zoals stro- en hooibalen bij boerderijen." }, wn:[
      "Overijssel, januari. Een koude week.",
      "Een boerderij in een halfopen landschap met sloten en houtwallen.",
      "Een stapel stro- en hooibalen in een open schuur.",
      "Tussen de balen een warme holte met resten van ratten; 's nachts sluipt er een donker dier naar de sloot.",
      "Een donkerbruine vacht met een witachtig masker rond de ogen en witte randjes aan de oren."
    ] },
    { bron:"Zodion, soortpagina bunzing", sl:{ i:3, t:"Verkeer is zijn grootste bedreiging, vooral voor jonge dieren die een eigen gebied zoeken." }, wn:[
      "Friesland, september.",
      "Een waterrijk weidegebied met een drukke weg.",
      "Een berm langs een sloot met overhangende begroeiing, waar de weg dicht langs het water loopt.",
      "In de berm ligt een jong, donker dier dat is doodgereden; het was op zoek naar een eigen gebied.",
      "Een witte neus, wit rond de ogen en een lichte ondervacht die op de flanken doorschemert."
    ] }
  ] },
{ id:"gewone-zeehond", no:147, g:"Z", n:"Gewone zeehond", s:"Phoca vitulina", r:"BAL", l:160, zz:"MA", twin:null,
  h:["ZEE"], a:["DAG","NACHT"], v:["VIS"], b:["WATER"], w:["ACT"],
  x:"grijze-zeehond",
  t:"De grijze zeehond is groter, heeft een langgerekte kop met een ‘Romeins’ profiel en parallelle neusgaten, en jongt rond de jaarwisseling.",
  cs:[
    { sl:{ i:4, t:"V-vormige neusgaten en een ronde, hondachtige kop. De grijze zeehond heeft parallelle neusgaten." }, bron:"Zodion, soortpagina gewone zeehond", wn:[
      "Waddenzee, juni.",
      "Zandplaten die bij laagwater droogvallen.",
      "Rustige platen langs geulen, waar dieren snel het water in kunnen.",
      "Tientallen dieren bij elkaar; jongen gaan binnen enkele uren te water.",
      "V-vormige neusgaten."
    ] },
    { bron:"Zodion, soortpagina gewone zeehond; Ecomare", sl:{ i:3, t:"Hij ligt in de 'banaanhouding' op de plaat: kop en achterflippers tegelijk omhoog." }, wn:[
      "Waddenzee bij Pieterburen, augustus. Een warme dag.",
      "Een rustige zandplaat aan een geul.",
      "Een plaat waar bij laagwater tientallen dieren in de zon liggen.",
      "Dieren die hun kop en achterflippers tegelijk omhoog houden, als een banaan; ze verharen.",
      "Een ronde, hondachtige kop met een korte snuit, grote ogen en V-vormige neusgaten."
    ] },
    { bron:"Zodion, soortpagina gewone zeehond", sl:{ i:3, t:"Hij jaagt vooral bij vloed en rust bij eb op de platen; hij eet onder meer bot en andere platvis." }, wn:[
      "Waddenzee bij Harlingen, oktober. Opkomend water.",
      "Een diepe geul langs de haven.",
      "Het water vlak bij het havenhoofd, waar de stroming langs de kade loopt.",
      "Bij vloed steekt telkens een ronde, donkere kop boven water; één keer met een platte prooi in de bek.",
      "Een ronde, hondachtige kop met een korte snuit, grote ogen en V-vormige neusgaten."
    ] },
    { bron:"Zodion, soortpagina gewone zeehond", sl:{ i:3, t:"In de winter trekt hij van het wad naar de zeegaten, omdat de vis het afgekoelde water op het wad ontvlucht." }, wn:[
      "Waddenzee bij Den Helder, januari. Koud en helder.",
      "Een zeegat met diep water en sterke stroming tussen twee eilanden.",
      "De rand van een geul aan de diepe kant van het zeegat.",
      "Steeds weer ronde koppen die opduiken in het stromende water; op de platen verderop ligt bijna niemand.",
      "Een ronde, hondachtige kop met een korte snuit, grote ogen en V-vormige neusgaten."
    ] }
  ] },
{ id:"wilde-kat", no:135, g:"Z", n:"Wilde kat", s:"Felis silvestris", r:"HR", l:90, zz:"Z", twin:null,
  h:["BOS"], a:["NACHT","SCHEMER"], v:["GEW"], b:["BOOM","HOL"], w:["ACT"],
  x:"huiskat",
  t:"Een verwilderde huiskat heeft een dunnere, spits toelopende staart, en de rugstreep loopt vaak door over de staart. Alleen DNA geeft zekerheid.",
  cs:[
    { sl:{ i:4, t:"Een dikke, stompe staart met scherpe zwarte ringen. Bij een huiskat is de staart dunner en loopt hij spits toe." }, bron:"Zodion, soortpagina wilde kat", wn:[
      "Zuid-Nederland, januari.",
      "Groot hellingbos met open plekken en ruige bosranden.",
      "Ver van bebouwing in Zuid-Limburg, en aansluitend op grote bossen over de grens.",
      "Uitwerpselen, niet begraven, op een stronk; haren op een lokstok met valeriaan.",
      "Een dikke, stompe staart met zwarte ringen."
    ] },
    { bron:"Zodion, soortpagina wilde kat", sl:{ i:4, t:"Een dikke staart met scherpe zwarte ringen en een zwarte rugstreep die stopt bij de staartwortel." }, wn:[
      "Zuid-Nederland, juni.",
      "Een hellingbos bij Vaals met open plekken en een beek in het dal.",
      "Een gat in een omgevallen boom en een ruige rand met braam.",
      "Op een cameraval een fors, gestreept dier zonder halsband dat een muis vangt; DNA uit haren aan een paal bevestigt de soort.",
      "Grijsbruin met vage strepen, een zwarte rugstreep tot aan de staart, en een dikke staart met zwarte ringen."
    ] },
    { bron:"Zodion, soortpagina wilde kat", sl:{ i:4, t:"Een dikke staart met een stompe zwarte punt en 3 tot 5 losse zwarte ringen." }, wn:[
      "Zuid-Limburg, mei.",
      "Een oud, structuurrijk loofwoud langs muizenrijke weilanden.",
      "Een droge holte onder een omgevallen boom.",
      "Uit de holte kijken drie gestreepte jongen; het moederdier rust vlakbij op een tak met uitzicht.",
      "Een dikke staart met een stompe zwarte punt en 3 tot 5 losse zwarte ringen."
    ] },
    { bron:"Zodion, soortpagina wilde kat", sl:{ i:3, t:"De donkere rugstreep begint achter de schouders en stopt bij de staartwortel, dus de staartringen staan los. Bij veel huiskatten loopt de streep door." }, wn:[
      "Zuid-Limburg, februari.",
      "Een bosrand met een veldschuur vol hooibalen.",
      "Tussen de hooibalen in de schuur.",
      "Een fors, gestreept dier zonder halsband glipt tussen de balen weg; de donkere rugstreep houdt op bij de staartwortel.",
      "Losse staartringen die niet met de rugstreep verbonden zijn."
    ] }
  ] },
{ id:"bosmuis", no:127, g:"Z", n:"Bosmuis", s:"Apodemus sylvaticus", r:"BAL", l:18, zz:"A", twin:"grote-bosmuis",
  h:["BOS","HALF"], a:["NACHT"], v:["PLANT","ONG"], b:["HOL"], w:["ACT"],
  x:"grote-bosmuis",
  t:"De grote bosmuis is forser, met een scherpe grens tussen de roodbruine rug en de helderwitte buik en een brede gele band over de keel. Hij leeft alleen in Limburg en het oosten van het land.",
  cs:[
    { sl:{ i:3, t:"Lege hazelnoten met tandsporen op de buitenkant rond het gat. De hazelmuis knaagt een glad gat." }, bron:"Zodion, soortpagina bosmuis", wn:[
      "Utrechtse Heuvelrug, oktober.",
      "Gemengd bos met beuk en hazelaar.",
      "Een dikke strooisellaag met veel beukennootjes.",
      "Lege hazelnoten met tandsporen op de buitenkant rond het gat.",
      "Grote oren, grote ogen en een lange staart."
    ] },
    { bron:"Zodion, soortpagina bosmuis", sl:{ i:4, t:"Grote oren, grote ogen en lange sprongen. Hij legt graag voorraden aan, ook in schuurtjes." }, wn:[
      "Gelderland, januari. In een schuurtje.",
      "Een tuin naast een bos.",
      "Een stapel brandhout en een kist met zaden in een schuur.",
      "Een voorraad zaden in een laars; dieren die met grote sprongen wegschieten.",
      "Een bruin muisje met grote oren, grote ogen en een lange staart."
    ] },
    { bron:"Zodion, soortpagina bosmuis", sl:{ i:3, t:"Hij verstopt maïs en graan in ronde kuiltjes van zo'n 3 cm langs de akker. Ook in zijn hol ligt een voorraad." }, wn:[
      "Noord-Brabant, oktober.",
      "Een maïsakker met een ruige rand langs een houtwal.",
      "De akkerrand, tussen de stoppels en het gras.",
      "Tientallen kleine, ronde putjes van zo'n 3 cm, gevuld met maïskorrels.",
      "Grote ogen en oren, een puntige snuit en een gele borstvlek die geen halsband vormt."
    ] },
    { bron:"Zodion, soortpagina bosmuis", sl:{ i:3, t:"Een hol met een waaiervormig hoopje grond voor de ingang. Naast de bruine rat is hij de enige muis die dat doet." }, wn:[
      "Duinen bij Bergen, maart.",
      "Een duinvallei met duindoorn en helm.",
      "Een zandige helling onder een duindoornstruik.",
      "Voor een klein gaatje ligt een waaiervormig hoopje uitgegraven zand; in het zand een spoor van kleine prentjes in sprongen.",
      "Een lange staart en een geel- tot donkerbruine rug met een witte tot grijze buik."
    ] }
  ] },
{ id:"grote-bosmuis", no:128, g:"Z", n:"Grote bosmuis", s:"Apodemus flavicollis", r:"BAL", l:22, zz:"Z", twin:"bosmuis",
  h:["BOS","HALF"], a:["NACHT"], v:["PLANT","ONG"], b:["HOL","BOOM"], w:["ACT"],
  x:"bosmuis",
  t:"De bosmuis is kleiner en lichter, met een vagere grens tussen de bruine rug en de grijzige buik. Hij heeft hooguit een smalle gele vlek op de borst, nooit een band over de hele keel, en een achtervoet korter dan 23 mm.",
  cs:[
    { bron:"Zodion, soortpagina grote bosmuis", sl:{ i:2, t:"Een wintervoorraad boomzaden in een nestkast, meters boven de grond. Hij klimt beter dan de bosmuis en haalt zijn voedsel tot hoog in de bomen." }, wn:[
      "Het oosten van het land, oktober. Bij het schoonmaken van nestkasten.",
      "Een oud eiken-beukenbos met een rijke struiklaag en weinig kruiden.",
      "In een mezenkast op vier meter hoogte: een nest van mos en bladeren en een voorraad eikels en beukennootjes.",
      "Het dier springt eruit, klimt vlot langs de stam omlaag en verdwijnt tussen de wortels van een oude beuk.",
      "Roodbruin met een helderwitte buik, een scherpe grens daartussen en een brede gele band over de keel."
    ] },
    { bron:"Zodion, soortpagina grote bosmuis", sl:{ i:3, t:"Een achtervoet van meer dan 23 mm. Bij een vangst is dat het betrouwbaarste kenmerk, want lang niet elk dier heeft een duidelijke gele halsband." }, wn:[
      "Een beekdal vlak bij de Duitse grens, juni.",
      "Een houtwal met els en hazelaar langs de beek, met hoge brandnetels en ruigte.",
      "Eén dier van zo'n 40 gram in een kleine inloopval, luid piepend en bijtend.",
      "Gemeten: een achtervoet van 25 mm en een staart die iets langer is dan kop en romp samen.",
      "Kastanjebruin met grote oren en ogen, een witte buik en een gele halsband van de keel tot bijna in de nek."
    ] },
    { bron:"Zodion, soortpagina grote bosmuis", sl:{ i:2, t:"Hij klimt en springt goed en haalt voedsel soms op 6 meter hoogte of hoger in bomen, vooral vetrijke boomzaden zoals eikels." }, wn:[
      "Twente, september. Een zachte nacht.",
      "Een oud, open eikenwoud met een struiklaag.",
      "Een tak op zo'n zes meter hoogte in een eik vol eikels.",
      "Met een warmtecamera zie je een klein dier hoog in de kroon lopen en eikels verzamelen.",
      "Een brede gele halsband over de hals, roest- tot kastanjebruin van boven en wit van onder."
    ] },
    { bron:"Zodion, soortpagina grote bosmuis", sl:{ i:0, t:"Hij komt alleen voor in Limburg en in het oosten van het land, tussen Groningen en Winterswijk, en ontbreekt langs de westkust." }, wn:[
      "Zuid-Limburg, november.",
      "Een tuin aan de rand van een hellingbos, met hazelaars.",
      "Een schuurtje met een voorraad noten in een oude kist.",
      "In de kist liggen opengeknaagde hazelnoten en eikels; een dier schiet weg en klimt vlot langs de muur omhoog.",
      "Een halsband die over de hele hals doorloopt."
    ] }
  ] },
{ id:"dwergmuis", no:129, g:"Z", n:"Dwergmuis", s:"Micromys minutus", r:"BAL", l:12, zz:"MA", twin:null,
  h:["MOER"], a:["DAG","NACHT"], v:["PLANT","ONG"], b:["VEG"], w:["ACT"],
  x:"hazelmuis",
  t:"Het hazelmuisnest is gemaakt van gestripte kamperfoeliebast en zit in struiken, niet in riet. De hazelmuis heeft een pluizige staart en grote zwarte ogen.",
  cs:[
    { sl:{ i:3, t:"Een bolnestje van gespleten bladeren die nog aan de stengels vastzitten, een meter boven de grond in het riet." }, bron:"Zodion, soortpagina dwergmuis", wn:[
      "Langs de Vecht, september.",
      "Hoge rietkragen en ruigte met zegge.",
      "Vegetatie die ook in de winter blijft staan.",
      "Op een meter hoogte een balletje van gespleten bladeren die nog vastzitten.",
      "Oranjebruin, ±6 gram, met een grijpstaart."
    ] },
    { bron:"Zodion, soortpagina dwergmuis", sl:{ i:4, t:"Hij gebruikt zijn staart als grijpstaart, als extra poot om halmen. Geen ander Nederlands knaagdier kan dat." }, wn:[
      "Friesland, augustus. Langs een vaart.",
      "Een brede rietkraag met lisdodde.",
      "Op een meter boven de grond een bolletje tussen riethalmen.",
      "Een piepklein, oranjebruin diertje zit met zijn staart om een halm geklemd en eet zaadjes.",
      "Heel klein, oranjebruin met een witte buik, en een staart waarmee het kan grijpen."
    ] },
    { bron:"Zodion, soortpagina dwergmuis", sl:{ i:2, t:"In de winter leeft hij meer op de grond, ook overdag, en nestelt hij laag in graspollen en strobalen. Dan is hij met inloopvallen aan te tonen." }, wn:[
      "Friesland, december.",
      "Een rietland langs een vaart, met ruige begroeiing op de dijk.",
      "Graspollen en een paar oude strobalen aan de voet van de dijk.",
      "In een inloopval die 's nachts bij de strobalen stond, zit een piepklein, oranjebruin diertje van een paar gram.",
      "Een staart waarmee het zich om je vinger klemt."
    ] },
    { bron:"Zodion, soortpagina dwergmuis", sl:{ i:1, t:"Hij leeft in hoge, dichte vegetatie zoals riet, graanvelden en ruig grasland; intensief gemaaide plekken mijdt hij." }, wn:[
      "Groningen, augustus. Net voor de oogst.",
      "Een graanveld met een ruige akkerrand.",
      "Hoog tussen de graanhalmen.",
      "Een piepklein dier klimt in de halmen omhoog en houdt zich met zijn staart vast.",
      "Het weegt maar 4 tot 12 gram."
    ] }
  ] },
{ id:"woelrat", no:122, g:"Z", n:"Woelrat", s:"Arvicola amphibius", r:"BAL", l:30, zz:"MA", twin:null,
  h:["STIL","MOER","STROOM"], a:["DAG","NACHT"], v:["PLANT"], b:["HOL"], w:["ACT"],
  x:"bruine-rat",
  t:"De bruine rat heeft een spitse snuit, grotere oren en een lange, kale, geschubde staart. Zijn keutels zijn groter.",
  cs:[
    { sl:{ i:3, t:"Hoopjes schuin afgeknipt riet en keutels op vaste plekken langs de oever. Hij leeft half in het water." }, bron:null, wn:[
      "Noord-Holland, april. Veenweidegebied.",
      "Sloten met een ruige, begroeide oever.",
      "Onbeschoeide oevers met weinig onderhoud, steil genoeg voor een hol.",
      "Hoopjes schuin afgeknipt riet en keutels van ±1 cm op vaste plekken.",
      "Een stompe snuit en een behaarde staart."
    ] },
    { bron:"Zodion, soortpagina woelrat", sl:{ i:4, t:"Een stompe snuit, kleine oren en een behaarde staart: een grote woelmuis, geen rat. Bij het zwemmen steekt zijn lijf hoog boven het water uit." }, wn:[
      "Drenthe, juli. Een veenkoloniaal kanaal.",
      "Een sloot met dichte begroeiing van gras en riet.",
      "Een hol in de oever met een ingang boven de waterlijn.",
      "Een dier dat met een plons het water in gaat en hoog op het water ligt als het zwemt.",
      "Groot, donkerbruin, met een stompe snuit, kleine oren en een behaarde staart."
    ] },
    { bron:"Zodion, soortpagina woelrat", sl:{ i:3, t:"In het water trekt hij een duidelijk V-vormig spoor, en zijn lijf steekt hoog boven het water uit. Zo is hij van de bruine rat te onderscheiden." }, wn:[
      "Overijssel, mei.",
      "Een gebied met schone, stilstaande sloten en grasland.",
      "Een slootkant met verwelkte, bruin wordende planten langs de oever.",
      "Een dier zwemt de sloot over en trekt een duidelijk V-vormig spoor; het lijf steekt hoog boven het water uit.",
      "Een stompe snuit, kleine oren die in de vacht verborgen zitten en een behaarde staart."
    ] },
    { bron:"Zodion, soortpagina woelrat", sl:{ i:1, t:"Hij kan ook verder van het water leven, in boomgaarden en op akkerland, maar dan vooral ondergronds. In de winter knaagt hij aan boomwortels." }, wn:[
      "Gelderland, februari.",
      "Een oude hoogstamboomgaard, een eind van het water.",
      "De grond rond de wortels van een jonge appelboom.",
      "De boom staat scheef: de wortels zijn onder de grond afgeknaagd, en er lopen gangen naar een voorraadkamer met wortels.",
      "Keutels van 7 à 10 mm; voorpoten met vier tenen, achterpoten met vijf."
    ] }
  ] },
{ id:"aardmuis", no:124, g:"Z", n:"Aardmuis", s:"Microtus agrestis", r:"BAL", l:15, zz:"A", twin:null,
  h:["MOER","HALF"], a:["DAG","NACHT"], v:["PLANT"], b:["VEG"], w:["ACT"],
  x:"veldmuis",
  t:"De veldmuis heeft een kortere, gladdere, meer geelbruine vacht en leeft in kort grasland, met veel open holletjes in plaats van paadjes door hoog gras.",
  cs:[
    { sl:{ i:3, t:"Paadjes met afgeknipte halmen en groene keutels in hoog, vochtig gras. Hij leeft onder dichte, ruige vegetatie." }, bron:"Zodion, soortpagina aardmuis", wn:[
      "Biesbosch, juni.",
      "Ruig, ongemaaid grasland.",
      "Hoog, dicht gras op een vochtige ondergrond.",
      "Paadjes met afgeknipte halmen en groene keutels van ±5 mm.",
      "Een ruige, grijsbruine vacht en een korte staart."
    ] },
    { bron:"Zodion, soortpagina aardmuis", sl:{ i:4, t:"Een opvallend ruige, lange en donkere vacht. De veldmuis is gladder en lichter." }, wn:[
      "Twente, maart. Een kapvlakte in een boswachterij, na de sneeuw.",
      "Een open plek vol pijpenstrootje en braam, met hier en daar een berk.",
      "Onder een dikke, platgedrukte laag oud gras dat net uit de sneeuw komt.",
      "Een netwerk van ondiepe gangetjes en paadjes over de grond, met kleine hoopjes afgeknipte halmen; een bosuil jaagt er elke avond.",
      "Een woelmuis met een lange, ruige en donkere vacht en een korte, tweekleurige staart."
    ] },
    { bron:"Zodion, soortpagina aardmuis", sl:{ i:4, t:"Een ruige vacht, oren verborgen onder lange haren en een staart van minder dan een derde van de kop-romplengte, maar langer dan bij de veldmuis." }, wn:[
      "Drenthe, november.",
      "Een vochtige heide met ruige graslanden aan de bosrand.",
      "Een schuur waar een kerkuil zit.",
      "In de braakballen: schedeltjes van een prooi uit ruig, vochtig gras, dag en nacht actief.",
      "Een ruige vacht, oren die onder lange haren verborgen zitten en een staart van minder dan een derde van de kop-romplengte."
    ] },
    { bron:"Zodion, soortpagina aardmuis", sl:{ i:3, t:"Een rond nest van fijn gesnipperd gras boven de grond, en afgeknaagde stengelstukjes van zo'n 5 cm." }, wn:[
      "Overijssel, april.",
      "Een ruig, vochtig grasland langs een veenrand.",
      "Onder een dikke graspol, met gangetjes ernaartoe.",
      "Een rond nest van fijn gesnipperd gras, en eromheen stukjes stengel van zo'n 5 cm en keutels van 4 tot 7 mm lang.",
      "Een staart van bijna een derde van de kop-romplengte, en een ruige vacht."
    ] }
  ] },
{ id:"rosse-woelmuis", no:123, g:"Z", n:"Rosse woelmuis", s:"Clethrionomys glareolus", r:"BAL", l:15, zz:"A", twin:null,
  h:["BOS"], a:["DAG","NACHT"], v:["PLANT"], b:["HOL"], w:["ACT"],
  x:"bosmuis",
  t:"De bosmuis heeft grote oren en ogen, een lange staart en springt. Bij hazelnoten laat ze tandsporen achter op het buitenoppervlak rond het gat.",
  cs:[
    { sl:{ i:3, t:"Geschilde braamscheuten en hazelnoten met een ruw gat zonder sporen op de buitenkant. Hij klimt ook in struiken." }, bron:null, wn:[
      "Veluwe, mei.",
      "Een bosrand met een rijke ondergroei van braam.",
      "Een dikke strooisellaag en veel dood hout.",
      "Braamscheuten zonder bast; hazelnoten met een ruw gat, zonder sporen op de buitenkant.",
      "Een roodbruine rug."
    ] },
    { bron:"Zodion, soortpagina rosse woelmuis", sl:{ i:4, t:"Een roodbruine rug met grijze flanken. Als enige woelmuis klimt hij behendig in struiken." }, wn:[
      "Achterhoek, november. Een vochtige, grijze dag.",
      "Een houtwal met oude eiken, hulst en lijsterbes langs een weiland.",
      "Een gangetje onder een boomwortel, met een hoopje knaagsel ervoor.",
      "Overdag klimt iets kleins en roodbruins behendig in een struik en eet bessen van de lijsterbes; afgeknaagde bast aan jonge twijgjes.",
      "Een knaagdiertje met een roodbruine rug, grijze flanken, kleine oren en een staart van zo'n halve lichaamslengte."
    ] },
    { bron:"Zodion, soortpagina rosse woelmuis", sl:{ i:3, t:"Zijn ronde nest zit een paar centimeter diep, het liefst onder een boomwortel of een omgevallen stam." }, wn:[
      "Utrechtse Heuvelrug, juni.",
      "Een gemengd woud met een dichte kruidlaag.",
      "Onder de wortels van een omgevallen boom.",
      "Een paar centimeter onder de grond een bolvormig nest van blad, mos, gras en veertjes.",
      "Een kastanje- tot roodbruine rug en een tweekleurige staart, donker boven en wit onder."
    ] },
    { bron:"Zodion, soortpagina rosse woelmuis", sl:{ i:3, t:"Hij is vaker bovengronds te zien dan andere woelmuizen, ook overdag. In de zomer eet hij ook insecten, wormen en slakken." }, wn:[
      "Gelderland, juli. Een bewolkte middag.",
      "Een houtwal langs een akker.",
      "De strooisellaag onder bramen en hazelaar.",
      "Midden op de dag scharrelt een klein, roodbruin dier tussen het blad en eet een slakje.",
      "Een staart van zo'n de helft van de kop-romplengte, donker van boven en wit van onder."
    ] }
  ] },
{ id:"gewone-bosspitsmuis", no:102, g:"Z", n:"Gewone bosspitsmuis", s:"Sorex araneus", r:"BAL", l:12, zz:"MA", twin:null,
  h:["BOS","HALF"], a:["NACHT","DAG"], v:["ONG"], b:["GROND"], w:["ACT"],
  x:"huisspitsmuis",
  t:"De huisspitsmuis heeft witte tandpunten, grote, opvallende oren en lange, losse haren op de staart.",
  cs:[
    { sl:{ i:4, t:"Rode tandpunten en een driekleurige vacht: donker, lichter en grijswit." }, bron:"Zodion, soortpagina gewone bosspitsmuis; Zodion, nieuwsbericht Gewone en tweekleurige bosspitsmuis", wn:[
      "Twente, augustus.",
      "Heggen, houtwallen en bosranden.",
      "Een vochtige, dikke strooisellaag.",
      "Schelle piepjes uit het strooisel; een dood diertje dat door katten is laten liggen.",
      "Rode tandpunten en een driekleurige vacht."
    ] },
    { bron:"Zodion, soortpagina gewone bosspitsmuis", sl:{ i:3, t:"Hij houdt geen winterslaap: met zijn snelle stofwisseling moet hij de hele winter om de paar uur eten. Rode tandpunten en een driekleurige vacht." }, wn:[
      "Drenthe, februari. Een dun laagje sneeuw op de akkerranden.",
      "Een akkerlandschap met houtwallen, slootkanten en ruige bermen.",
      "Aan de voet van een houtwal verdwijnen smalle gangetjes in de grond.",
      "In zo'n gangetje schiet een klein, spitssnuitig diertje weg; het jaagt daar ook midden in de winter op kevers, spinnen en wormen.",
      "Een donkerbruine rug, lichtere flanken en een grijswitte buik: drie kleuren."
    ] },
    { bron:"Zodion, soortpagina gewone bosspitsmuis", sl:{ i:4, t:"Een driekleurige vacht: donkerbruin op de rug, lichtbruin op de flanken en grijswit op de buik." }, wn:[
      "Drenthe, juni.",
      "Een berm met hoog gras langs een houtwal.",
      "Een oud muizenhol in de berm, met een bolvormig nestje.",
      "Een moeder met een paar jongen scharrelt door het hoge gras, op zoek naar kevers en pissebedden.",
      "Een driekleurige vacht: donkerbruin op de rug, lichtbruin op de flanken en grijswit op de buik."
    ] },
    { bron:"Zodion, soortpagina gewone bosspitsmuis", sl:{ i:1, t:"Varens en hoog gras geven hem de dekking die hij nodig heeft. Moeras en los zand mijdt hij." }, wn:[
      "Gelderland, september.",
      "Een loofwoud met een dichte varenlaag.",
      "De vochtige strooisellaag onder de varens.",
      "Een klein dier met een lange, puntige snuit snuffelt fel rond; het ziet slecht, maar ruikt en voelt goed.",
      "Driekleurig, met een grijswitte buik."
    ] }
  ] },
{ id:"dwergspitsmuis", no:152, g:"Z", n:"Dwergspitsmuis", s:"Sorex minutus", r:"BAL", l:9, zz:"A", twin:null,
  h:["MOER","HALF","HEI"], a:["DAG","NACHT"], v:["ONG"], b:["VEG","GROND"], w:["ACT"],
  x:"gewone-bosspitsmuis",
  t:"De gewone bosspitsmuis is groter, met een driekleurige vacht en een kortere staart. Deze soort is tweekleurig, met de kleurgrens laag op de flank, en heeft een relatief lange, dicht behaarde staart die aan de basis ingesnoerd is.",
  cs:[
    { bron:"Zodion, soortpagina dwergspitsmuis", sl:{ i:1, t:"De hoogste dichtheden vind je in moerassige gebieden met dichte, vochtige begroeiing. Uitgestrekte bossen, polders en de stad mijdt hij." }, wn:[
      "Noordwest-Overijssel, juli. Een warme, vochtige ochtend.",
      "Een laagveenmoeras met rietlanden, trilvenen en elzenbroek.",
      "Een dichte, vochtige strooisellaag onder ruig riet en zeggen.",
      "In een inloopval (met vergunning) zit een fel, schril piepend diertje van nog geen 5 gram.",
      "Een tweekleurige vacht met de grens laag op de flank, en een relatief lange, dicht behaarde staart."
    ] },
    { bron:"Zodion, soortpagina dwergspitsmuis", sl:{ i:3, t:"Resten in braakballen van uilen, vooral van kerkuil en bosuil, leveren de meeste Nederlandse verspreidingsgegevens van deze soort op." }, wn:[
      "Gelderland, maart.",
      "Een kleinschalig landschap met hooilanden, heggen en een oude schuur.",
      "Onder een uilenkast in de schuur liggen tientallen zwarte, glanzende braakballen.",
      "Tussen de muizenschedels in een uitgeplozen braakbal zitten een paar piepkleine schedeltjes met rood gekleurde tandpunten.",
      "Die schedeltjes zijn duidelijk kleiner dan die van de andere insecteneters in de braakbal."
    ] },
    { bron:"Zodion, soortpagina dwergspitsmuis", sl:{ i:3, t:"In de winter leeft hij meer bovengronds en heeft hij een groter territorium. Zonder voedsel houdt hij het hooguit acht uur vol." }, wn:[
      "Drenthe, januari. Een koude, droge week.",
      "Een heideveld met verspreide berken en vliegdennen.",
      "Een gangetje onder een pol pijpenstrootje, met een balletje van droog gras ernaast.",
      "Een diertje zo groot als een walnoot rent bovengronds tussen de heidestruikjes door, rust even en jaagt dan verder op spinnen.",
      "Rode tandpunten, verborgen oren, lage kleurgrens op de flank en een ingesnoerde staartbasis."
    ] },
    { bron:"Zodion, soortpagina dwergspitsmuis", sl:{ i:2, t:"Hij graaft zelf geen gangen, maar gebruikt de gangen van andere kleine zoogdieren. Zijn nest is een balletje van gras of mos, meestal boven de grond." }, wn:[
      "Noord-Holland, september.",
      "Een duingebied met duinroosjes, kruipwilg en vochtige duinvalleien.",
      "Een gangetje van een woelmuis onder het mos, aan de rand van een vochtige vallei.",
      "Een piepklein diertje met een lange, beweeglijke snuit laat een hoog gepiep horen dat je net kunt horen.",
      "Zandbruin van boven en grauwwit van onder; de staart is zo'n driekwart van het lijf."
    ] }
  ] },
{ id:"huisspitsmuis", no:103, g:"Z", n:"Huisspitsmuis", s:"Crocidura russula", r:"BAL", l:11, zz:"MA", twin:null,
  h:["BEB","HALF"], a:["NACHT"], v:["ONG"], b:["GROND"], w:["ACT"],
  x:"gewone-bosspitsmuis",
  t:"De bosspitsmuis heeft rode tandpunten, kleine oren die in de vacht wegvallen, en een driekleurige vacht.",
  cs:[
    { sl:{ i:3, t:"Jongen lopen in een treintje achter elkaar, elk met de tanden in de staart van de vorige." }, bron:"Zodion, soortpagina huisspitsmuis", wn:[
      "Achterhoek, oktober.",
      "Een boerenerf met moestuin en schuren.",
      "Warme composthopen en stapels hout.",
      "Jongen lopen in een treintje; in kerkuilbraakballen zitten schedeltjes met witte tanden.",
      "Insectenjager met witte tanden, oren die uit de vacht steken en lange witte haren op de staart."
    ] },
    { bron:"Zodion, soortpagina huisspitsmuis", sl:{ i:4, t:"Witte tanden en losse, lange haren op de staart. Hij zoekt de warmte van composthopen en schuren." }, wn:[
      "Zeeland, juli. Een warme avond op een oud boerenerf.",
      "Een groentetuin met composthopen, stenen muurtjes en een kas.",
      "Een warme, dampende composthoop naast een schuur.",
      "Een grijsbruin diertje dat in de compost naar pissebedden en wormen zoekt en luid tjirpt; de kat brengt er één binnen, maar eet het niet op.",
      "Witte tanden, opvallend grote oren en losse, lange haren op de staart."
    ] },
    { bron:"Zodion, soortpagina huisspitsmuis", sl:{ i:3, t:"Hij bouwt nesten van droog gras en blad op beschutte plekken zoals takkenhopen en composthopen. Die nesten ruiken zuur." }, wn:[
      "Noord-Brabant, mei.",
      "Een boerenerf met schuren, een composthoop en een takkenril.",
      "Diep in de composthoop, waar het warm en droog is.",
      "Een nest van droog gras en blad met een zure geur, waaruit kleine, grijsbruine diertjes wegschieten.",
      "Helemaal witte tanden en een staart met lange, witte haren."
    ] },
    { bron:"Zodion, soortpagina huisspitsmuis", sl:{ i:3, t:"Hij blijft de hele winter actief en houdt geen winterslaap; vaak leeft hij in en bij gebouwen." }, wn:[
      "Gelderland, januari. Een vriesnacht.",
      "Een dorp met boerderijen en oude stallen.",
      "Een stal met hooi en een warme hoek bij het vee.",
      "Midden in de winter jagen 's nachts kleine diertjes tussen het hooi op spinnen en insecten.",
      "Een staart die tweekleurig lijkt door lange witte haren."
    ] }
  ] },
{ id:"gewone-dwergvleermuis", no:110, g:"Z", n:"Gewone dwergvleermuis", s:"Pipistrellus pipistrellus", r:"HR", l:7, zz:"A", twin:"ruige-dwergvleermuis",
  h:["BEB","HALF"], a:["NACHT"], v:["ONG"], b:["GEB"], w:["SLAAP"],
  x:"ruige-dwergvleermuis",
  t:"De ruige dwergvleermuis is iets groter, roept rond 38–40 kHz, en is vooral in de trektijd en bij water te vinden.",
  cs:[
    { sl:{ i:3, t:"Smakkende roepen met een piek rond 45 kHz en kleine keutels onder een stootvoeg. Hij woont graag in spouwmuren." }, bron:"Zodion, soortpagina gewone dwergvleermuis", wn:[
      "Bij Den Bosch, juni.",
      "Een nieuwbouwwijk met een stadspark en een vijver.",
      "Woningen met spouwmuren en open stootvoegen.",
      "Kleine, droge keutels onder een stootvoeg; detector: smakkende signalen, piek rond 45 kHz.",
      "Een heel kleine, donkere vleermuis."
    ] },
    { bron:"Zodion, soortpagina gewone dwergvleermuis", sl:{ i:3, t:"Hij jaagt rondjes rond lantaarnpalen, met een piek rond 45 kHz. Het is de vleermuis van de bebouwde kom." }, wn:[
      "Utrecht, eind augustus. Kort na zonsondergang.",
      "Een straat met laanbomen, achtertuinen en een vijver in een plantsoen.",
      "Een rijtjeshuis met een kier achter een houten boeideel.",
      "In de schemering jaagt iets heel kleins rondjes rond een lantaarnpaal; uit een spleet komen schelle sociale roepen; detector: piek rond 45 kHz.",
      "Een heel klein, donkerbruin vleermuisje met korte, ronde oren."
    ] },
    { bron:"Zodion, soortpagina gewone dwergvleermuis", sl:{ i:3, t:"Van augustus tot oktober verdedigen mannetjes een paarterritorium en lokken ze vrouwtjes met een speciale roep in de vlucht." }, wn:[
      "Noord-Brabant, september. Een zachte avond.",
      "Een woonwijk met lanen en een park.",
      "Een rij lantaarnpalen langs een laan.",
      "Een mannetje vliegt steeds hetzelfde rondje en laat in de vlucht een speciale roep horen om vrouwtjes te lokken.",
      "Op de detector een piek rond 45 kHz."
    ] },
    { bron:"Zodion, soortpagina gewone dwergvleermuis", sl:{ i:3, t:"In zachte winters slaapt hij niet stabiel: op milde nachten wordt hij wakker om te jagen." }, wn:[
      "Utrecht, december. Een opvallend zachte nacht.",
      "Een stadscentrum met kerken en een parkeergarage.",
      "Een spleet in de muur van een kerktoren.",
      "Midden in de winter jagen een paar heel kleine dieren rond een lantaarnpaal.",
      "Klein, met op de detector smakkende roepen rond 45 kHz."
    ] }
  ] },
{ id:"ruige-dwergvleermuis", no:111, g:"Z", n:"Ruige dwergvleermuis", s:"Pipistrellus nathusii", r:"HR", l:8, zz:"A", twin:"gewone-dwergvleermuis",
  h:["MOER","BOS","STIL"], a:["NACHT"], v:["ONG"], b:["BOOM","GEB"], w:["TREK","SLAAP"],
  x:"gewone-dwergvleermuis",
  t:"De gewone dwergvleermuis is kleiner, roept rond 45 kHz, trekt niet en heeft grote kraamkolonies in woningen.",
  cs:[
    { sl:{ i:3, t:"Een piek rond 38 tot 40 kHz en sociale roepen uit een kast. Hij is iets groter en ruiger dan de gewone dwergvleermuis." }, bron:"Zodion, soortpagina ruige dwergvleermuis", wn:[
      "Een veenplas, september.",
      "Moerasbos met els en wilg langs open water.",
      "Kasten en holtes in bomen langs de oever.",
      "Sociale roepen uit een kast; detector: piek rond 38–40 kHz.",
      "Een behaarde staartvlieghuid."
    ] },
    { bron:"Zodion, soortpagina ruige dwergvleermuis", sl:{ i:3, t:"Hij trekt elk voor- en najaar honderden kilometers, vaak langs de kust. Zijn piek ligt rond 38 tot 40 kHz." }, wn:[
      "Noord-Holland, april. Langs de kust bij Petten.",
      "Een duinbos achter de zeereep, met een paar vijvers.",
      "Een platte houten kast aan een den, waar alleen in het voor- en najaar dieren in zitten.",
      "Dieren die in het voorjaar in rechte lijn langs de kust naar het noordoosten trekken; detector: piek rond 38 tot 40 kHz.",
      "Iets groter dan het gewone dwergje, met een ruige, lange vacht en een behaarde staartvlieghuid."
    ] },
    { bron:"Zodion, soortpagina ruige dwergvleermuis", sl:{ i:3, t:"In oude, holtenrijke loofbossen bij water roepen territoriale mannetjes vanuit boomholtes en vormen ze paargroepjes van 2 tot 10 vrouwtjes." }, wn:[
      "Friesland, september.",
      "Een oud, holtenrijk loofwoud langs een groot water.",
      "Een holte in een oude wilg vlak bij de oever.",
      "Uit de holte klinkt steeds de roep van een mannetje; 's avonds vliegen er een paar vrouwtjes naartoe.",
      "Een donkerbruine rug met grijze haaruiteinden, lange vleugels en geen zwart masker."
    ] },
    { bron:"Zodion, soortpagina ruige dwergvleermuis", sl:{ i:3, t:"Hij is een langeafstandstrekker: vanaf augustus trekken dieren uit Noord- en Oost-Europa naar het zuidwesten." }, wn:[
      "Zuid-Holland, eind augustus. Een windstille avond.",
      "Een plassengebied met rietoevers.",
      "Een beschutte oever langs open plassen.",
      "Kleine dieren jagen boven de oever op dansmuggen en vliegen daarna verder naar het zuidwesten.",
      "Klein, 6 tot 10 gram, met een spanwijdte van zo'n 24 cm en een deels behaarde staartvlieghuid."
    ] }
  ] },
{ id:"kleine-dwergvleermuis", no:153, g:"Z", n:"Kleine dwergvleermuis", s:"Pipistrellus pygmaeus", r:"HR", l:7, zz:"Z", twin:null,
  h:["MOER","BOS","STIL"], a:["NACHT","SCHEMER"], v:["ONG"], b:["GEB","BOOM"], w:["SLAAP"],
  x:"gewone-dwergvleermuis",
  t:"De gewone dwergvleermuis roept het hardst tussen 42 en 50 kHz, deze soort tussen 52 en 60 kHz; met een batdetector hoor je dat verschil. In de hand heeft deze soort vaak een lichtere buik, snuit en oorbasis en een ribbeltje tussen de neusgaten.",
  cs:[
    { bron:"Zodion, soortpagina kleine dwergvleermuis", sl:{ i:3, t:"Een kraamkolonie van honderden dieren met de sterkste klik rond 55 kHz. Zijn kraamkolonies zijn groter dan die van de gewone dwergvleermuis: gemiddeld zo'n 200 dieren, soms meer dan duizend." }, wn:[
      "Zuid-Holland, eind mei. Een zachte, windstille avond.",
      "Een waterrijk gebied met plassen, rietland en vochtig loofbos, tegen een dorp aan.",
      "Een woning aan de rand van het dorp, met houten betimmering langs de gevel en een spouwmuur.",
      "Ruim een half uur na zonsondergang glippen honderden snelle diertjes onder de betimmering vandaan; de detector geeft de sterkste klik rond 55 kHz.",
      "Kop-romp zo'n 5 cm en 4 tot 7 gram; de rugvacht is bruin met een roodoranje gloed, snuit en oorbasis zijn lichtbruin."
    ] },
    { bron:"Zodion, soortpagina kleine dwergvleermuis", sl:{ i:3, t:"Een sociale roep van gemiddeld drie delen met een piek rond 21 kHz. Bij de gewone dwergvleermuis zijn het er gemiddeld vier, rond 18 à 19 kHz. Mannetjes lokken zo in augustus en september vrouwtjes naar hun paarplaats." }, wn:[
      "West-Brabant, september. Een droge avond.",
      "Een vochtig, bosrijk landschap met houtwallen, sloten en een paar oude boerderijen.",
      "Een oud huis aan de bosrand, met houten luiken voor de ramen.",
      "Elke avond vliegt een diertje hetzelfde rondje langs het huis en laat steeds een korte roep van drie delen horen, met een piek rond 21 kHz.",
      "Een roodbruin diertje met een lichte buik en een smal ribbeltje tussen de neusgaten."
    ] },
    { bron:"Zodion, soortpagina kleine dwergvleermuis", sl:{ i:2, t:"Hij overwintert in spleten in bovengrondse gebouwen en in bomen, vaak op weinig beschutte plekken, en niet in grotten of kelders." }, wn:[
      "Gelders rivierengebied, januari. Een vorstperiode.",
      "Een rivierdal met uiterwaarden, wilgenbos en een oude dijkwoning.",
      "Een smalle spleet achter de losse schors van een dode wilg, aan de rand van het bos.",
      "Bij een controle met een endoscoop, voordat de boom gekapt wordt, liggen er een paar minuscule dieren roerloos in de spleet.",
      "Onderarm 28 tot 32 mm; bij een mannetje is de penis geelachtig wit en niet grijsbruin."
    ] },
    { bron:"Zodion, soortpagina kleine dwergvleermuis", sl:{ i:3, t:"Een piek tussen 52 en 60 kHz, hoger dan de 42 tot 50 kHz van de gewone dwergvleermuis. Hij jaagt vooral op dansmuggen en knutten, langs bosranden en houtwallen in waterrijke gebieden." }, wn:[
      "Friesland, juli. Een warme, windstille nacht.",
      "Een moerasgebied met plassen, rietland en elzenbos.",
      "Een windluwe bosrand langs een plas, waar zwermen dansmuggen boven het riet hangen.",
      "Een diertje jaagt snel en wendbaar langs de bosrand; op de detector ligt de piek rond 56 kHz.",
      "Spanwijdte 19 tot 23 cm, gewicht 4 tot 7 gram; prooien vangt hij met zijn staartvlies en vleugels."
    ] }
  ] },
{ id:"vale-vleermuis", no:154, g:"Z", n:"Vale vleermuis", s:"Myotis myotis", r:"HR", l:13, zz:"ZZ", twin:null,
  h:["BOS","HALF"], a:["NACHT","SCHEMER"], v:["ONG"], b:["GEB","STEEN"], w:["SLAAP"],
  x:"laatvlieger",
  t:"Een grote vleermuis in een groeve of op een zolder kan ook een laatvlieger zijn. Deze soort heeft lange, brede oren met 7 of 8 dwarsplooien, een witgrijze buik die scherp afsteekt tegen de geelbruine rug, en pakt zijn prooi van de grond.",
  cs:[
    { bron:"Zodion, soortpagina vale vleermuis", sl:{ i:3, t:"In Nederland hangt hij in de winter meestal alleen, in grotten, groeves of kelders. Elk jaar overwinteren er zo'n vijftig, de meeste in de Limburgse mergelgroeves." }, wn:[
      "Limburg, februari. Een koude, droge week.",
      "Een heuvelland in Zuid-Limburg met hellingbossen en kalkgraslanden langs een beekdal.",
      "Diep in een oude onderaardse kalksteengroeve, waar het het hele jaar koel en vochtig is.",
      "Bij een wintertelling hangt er één groot dier alleen vrij aan het plafond; op de vloer eronder liggen grote keutels van 3 tot 4 mm dik.",
      "Lange, brede oren met 7 of 8 dwarsplooien; de rug is geelbruin, de buik witgrijs, met een scherpe overgang."
    ] },
    { bron:"Zodion, soortpagina vale vleermuis", sl:{ i:3, t:"Een dichte groep grote vrouwtjes met elk één jong op een warme zolder. In het noorden van zijn areaal zitten kraamkolonies op warme (kerk)zolders; de enige bekende in Nederland werd in 2018 in het Geuldal ontdekt." }, wn:[
      "Zuid-Nederland, eind juni. Een warme nacht.",
      "Een beekdal in het heuvelland met hellingbossen zonder veel ondergroei, graslanden en een oud dorp.",
      "Een warme zolder onder het leien dak van een oud, hoog gebouw.",
      "Aan de nok hangt een dichte groep grote dieren, elk met één jong; eronder ligt een laag grote keutels.",
      "Spanwijdte 35 tot 43 cm, gewicht 28 tot 40 gram; een lange, brede snuit en grote, brede oren."
    ] },
    { bron:"Zodion, soortpagina vale vleermuis", sl:{ i:3, t:"Hij hoort zijn prooi ritselen, landt snel, dekt hem af met de vleugels en pakt hem met de bek. Loopkevers vangt hij het vaakst; zijn sonar gebruikt hij daar niet voor." }, wn:[
      "Oost-Gelderland, augustus. Een windstille nacht.",
      "Een oud loofbos met weinig ondergroei, naast een paar hooilanden.",
      "Een kale bosbodem vol blad, waar 's nachts veel grote loopkevers rondlopen.",
      "Een groot dier vliegt op een à twee meter hoogte met de kop omlaag, landt op de grond, bedekt iets met zijn vleugels en stijgt weer op; de detector geeft een piek rond 35 kHz.",
      "Brede vleugels en lange, brede oren; de tragus heeft aan de punt vaak een zwart vlekje."
    ] },
    { bron:"Zodion, soortpagina vale vleermuis", sl:{ i:3, t:"In de nazomer en herfst zwermen vleermuizen bij winterverblijven; zo wisselen kolonies genen uit en verkennen ze winterplekken. De vale vleermuis paart ook in winterverblijven." }, wn:[
      "Limburg, september. Rond middernacht.",
      "Een beboste helling boven een droog dal, met een rij ingangen van oude ondergrondse groeves.",
      "De ingang van een groeve, afgesloten met een hek waar dieren tussendoor kunnen.",
      "Tientallen dieren vliegen in en uit en draaien rondjes bij de ingang; één ervan is opvallend groot, met een piek rond 35 kHz op de detector.",
      "Rug geelbruin tot rossig bruin, buik witgrijs; oren met 7 of 8 dwarsplooien en een naar buiten gebogen binnenrand."
    ] }
  ] },
{ id:"rosse-vleermuis", no:114, g:"Z", n:"Rosse vleermuis", s:"Nyctalus noctula", r:"HR", l:13, zz:"MA", twin:null,
  h:["BOS","STIL"], a:["NACHT","SCHEMER"], v:["ONG"], b:["BOOM"], w:["SLAAP"],
  x:"laatvlieger",
  t:"De laatvlieger heeft brede vleugels, fladdert langzamer langs boomranden, roept rond 25–30 kHz en woont in gebouwen.",
  cs:[
    { sl:{ i:3, t:"Overdag gekwetter uit een hoog spechtenhol en een luid 'plip-plop' rond 20 kHz." }, bron:"Zodion, soortpagina rosse vleermuis", wn:[
      "Den Haag, mei.",
      "Een oud parkbos met grote beuken bij een vijver.",
      "Hoge spechtenholen in dikke stammen.",
      "Overdag gekwetter uit een hol; detector: ‘plip-plop’ rond 20 kHz.",
      "Smalle, puntige vleugels en een roodbruine vacht."
    ] },
    { bron:"Zodion, soortpagina rosse vleermuis", sl:{ i:3, t:"Hij jaagt hoog en snel met duikvluchten, vaak al vóór het donker, tussen de gierzwaluwen." }, wn:[
      "Friesland, augustus. Al vroeg in de avond, als het nog licht is.",
      "Een groot meer met een loofbos aan de oever.",
      "Een oude beuk met een paar spechtenholen hoog in de stam.",
      "Hoog boven het meer vliegen grote vleermuizen met snelle duikvluchten tussen de gierzwaluwen; detector: plip-plop rond 20 kHz.",
      "Groot, met smalle, puntige vleugels en een glanzend roodbruine vacht."
    ] },
    { bron:"Zodion, soortpagina rosse vleermuis", sl:{ i:2, t:"Hij gebruikt vooral verlaten spechtenholen in oude, dikke loofbomen, op 5 tot 22 meter hoogte, ook in de winter." }, wn:[
      "Gelderland, januari.",
      "Een landgoed met oude, dikke beuken.",
      "Een verlaten spechtenhol op zo'n 15 meter hoogte.",
      "Bij het vellen van een zieke beuk blijkt het hol vol te zitten met grote dieren in winterslaap.",
      "Groot, met een roodbruine vacht en lange, smalle vleugels."
    ] },
    { bron:"Zodion, soortpagina rosse vleermuis", sl:{ i:4, t:"Een onderarm van 48 tot 58 mm; bij de bosvleermuis is die 39 tot 46,4 mm. Hij vliegt al 6 tot 25 minuten na zonsondergang uit." }, wn:[
      "Noord-Brabant, juni. Het is nog licht.",
      "Een oud beukenbos langs een vijver.",
      "Een rij oude bomen met spechtengaten.",
      "Al kort na zonsondergang, als het nog licht is, vliegen grote dieren met lange vleugels uit een spechtengat.",
      "Bij een gevangen dier is de onderarm 52 mm lang."
    ] }
  ] },
{ id:"meervleermuis", no:106, g:"Z", n:"Meervleermuis", s:"Myotis dasycneme", r:"HR", l:11, zz:"MA", twin:null,
  h:["STIL","STROOM"], a:["NACHT"], v:["ONG"], b:["GEB"], w:["SLAAP","TREK"],
  x:"watervleermuis",
  t:"De watervleermuis is kleiner, jaagt boven vijvers en smallere wateren, roept rond 49 kHz en heeft kraamkolonies in bomen. In de hand heeft de meervleermuis grotere neusknobbels, bredere neusgaten en dikkere, bruinpaarse polsen.",
  cs:[
    { sl:{ i:3, t:"Grote kolonies in spouwmuren vlak bij brede vaarten. Hij jaagt laag boven het water met een piek rond 36 kHz." }, bron:"Zodion, soortpagina meervleermuis", wn:[
      "Friesland, juli.",
      "Open veenweide met brede vaarten en meren.",
      "Een dorp met oude woningen met spouwmuren, vlak bij het water.",
      "Een grote kolonie in een spouw; detector: piek rond 36 kHz, laag boven een vaart.",
      "Een grote Myotis met lange voeten."
    ] },
    { bron:"Zodion, soortpagina meervleermuis", sl:{ i:3, t:"Hij jaagt in lange, rechte banen zo'n 10 tot 60 cm boven brede vaarten en meren, met een piek rond 36 kHz. Hij is groter dan de watervleermuis." }, wn:[
      "Noord-Holland, juni. Een windstille, warme avond.",
      "Een groot meer met brede kanalen en rietoevers.",
      "Een oude kerk vlak bij het water, met honderden dieren op zolder.",
      "Grote vleermuizen die in lange, rechte banen laag boven het water jagen; detector: piek rond 36 kHz.",
      "Een grote Myotis met lange voeten en een vacht die van boven bruin en van onder grijswit is."
    ] },
    { bron:"Zodion, soortpagina meervleermuis", sl:{ i:2, t:"Kraamkolonies zitten vrijwel altijd in gebouwen, zoals kerkzolders. Hij volgt kanalen, vaarten en brede sloten naar zijn jachtgebied." }, wn:[
      "Noord-Holland, juli.",
      "Een dorp met een oude kerk tussen brede vaarten.",
      "De zolder van de kerk.",
      "Op de zolder hangt een grote groep vrouwtjes; 's avonds vliegen ze langs de vaarten weg.",
      "Grote voeten, vrij lange oren en een korte tragus die iets naar binnen buigt."
    ] },
    { bron:"Zodion, soortpagina meervleermuis", sl:{ i:2, t:"Bunkers in de duinen en mergelgroeven in Limburg zijn belangrijke winterverblijven." }, wn:[
      "Duinen bij Den Haag, februari.",
      "Een duingebied met oude bunkers.",
      "Een koude, vochtige bunker uit de Tweede Wereldoorlog.",
      "Tellers vinden een paar vrij grote dieren in winterslaap in de spleten.",
      "Lange, brede vleugels en grote voeten."
    ] }
  ] },
{ id:"franjestaart", no:107, g:"Z", n:"Franjestaart", s:"Myotis nattereri", r:"HR", l:8, zz:"MA", twin:null,
  h:["BOS","HALF"], a:["NACHT"], v:["ONG"], b:["BOOM","GEB"], w:["SLAAP"],
  x:"watervleermuis",
  t:"De watervleermuis heeft geen haarrand langs de staartvlieghuid, maar grote voeten, en jaagt laag boven het water.",
  cs:[
    { sl:{ i:4, t:"Een rand van stijve haartjes langs de staartvlieghuid, als een franje. Daar dankt hij zijn naam aan." }, bron:"Zodion, soortpagina franjestaart", wn:[
      "Fort van de Waterlinie, januari.",
      "Grachten, bomen en bos rond het fort.",
      "Koele, vochtige ruimtes met kieren in de muren.",
      "Vleermuizen in winterslaap diep in kieren; in de zomer zitten ze in boomholtes.",
      "Een rand van stijve haartjes langs de staartvlieghuid."
    ] },
    { bron:"Zodion, soortpagina franjestaart", sl:{ i:3, t:"Hij fladdert langzaam tussen de struiken en plukt spinnen van de bladeren, met hulp van de franje aan zijn staartvlieghuid." }, wn:[
      "Gelderland, juli. Een oud loofbos op een landgoed.",
      "Een eikenbos met een dichte struiklaag van hulst en hazelaar.",
      "Een platte houten kast met een smalle spleet aan de onderkant, aan een eik langs een oude laan.",
      "Iets fladdert langzaam en wendbaar tussen de struiken en plukt spinnen van de bladeren; detector: zachte, korte pulsen.",
      "Een middelgrote Myotis met lange oren, een lichte buik en een rand van stijve haartjes langs de staartvlieghuid."
    ] },
    { bron:"Zodion, soortpagina franjestaart", sl:{ i:4, t:"Zijn staartvlieghuid eindigt in een zoom van stugge haren. Kraamgroepen van 20 tot 80 dieren verhuizen vaak." }, wn:[
      "Utrechtse Heuvelrug, juli.",
      "Een loofwoud op een landgoed.",
      "Een houten kast aan een eik, bedoeld voor deze dieren.",
      "In de kast zit een groep van zo'n veertig vrouwtjes met jongen; een week later zijn ze verhuisd.",
      "Een zoom van stugge haren langs de onderkant van de staartvlieghuid."
    ] },
    { bron:"Zodion, soortpagina franjestaart", sl:{ i:2, t:"Hij overwintert in ondergrondse ruimten zoals groeven, forten, ijskelders en bunkers, diep weggekropen in spleten." }, wn:[
      "Noord-Brabant, januari.",
      "Een landgoed met een oude ijskelder.",
      "Een diepe spleet in het metselwerk van de ijskelder.",
      "Diep in de spleet zit een dier in winterslaap; alleen een stukje vacht is zichtbaar.",
      "Een staartvlieshuid met een rand van stijve borstelharen."
    ] }
  ] },
{ id:"ingekorven-vleermuis", no:108, g:"Z", n:"Ingekorven vleermuis", s:"Myotis emarginatus", r:"HR", l:9, zz:"Z", twin:null,
  h:["BOS","HALF"], a:["NACHT"], v:["ONG"], b:["GEB"], w:["SLAAP"],
  x:"franjestaart",
  t:"De franjestaart heeft geen inkeping in het oor, maar een haarrand langs de staartvlieghuid. Zijn kolonies zitten verborgen in kieren, niet open aan de nok.",
  cs:[
    { sl:{ i:4, t:"Een inkeping in de buitenrand van het oor. Kolonies zitten op warme zolders; in koeienstallen jaagt hij op vliegen." }, bron:"Zodion, soortpagina ingekorven vleermuis", wn:[
      "Zuid-Nederland, juli.",
      "Een Zuid-Limburgs dorp tussen hoogstamboomgaarden, weilanden en hellingbos.",
      "Een warme kerkzolder, en koeienstallen vol vliegen.",
      "Een dichte tros open aan de nok, met resten van spinnen eronder.",
      "Een inkeping in de buitenrand van het oor."
    ] },
    { bron:"Zodion, soortpagina ingekorven vleermuis", sl:{ i:4, t:"Een inkeping in de buitenrand van het oor en een wollige, rossige vacht. In de winter hangt hij open aan het plafond van groeves." }, wn:[
      "Zuid-Nederland, januari. In een groeve.",
      "Een mergelgroeve in een hellingbos, met een gangenstelsel van vele kilometers.",
      "Een koude, vochtige gang diep in de groeve, ver van de ingang.",
      "Dieren die open aan het plafond hangen in winterslaap, vaak bedekt met dauwdruppels; tellers zien er elk jaar meer.",
      "Een middelgrote Myotis met een wollige, rossige vacht en een inkeping in de buitenrand van het oor."
    ] },
    { bron:"Zodion, soortpagina ingekorven vleermuis", sl:{ i:3, t:"In veestallen bestaat een groot deel van zijn buit uit vliegen. Kraamkolonies zitten op zolders van kerken, abdijen en kloosters." }, wn:[
      "Midden-Limburg, juli.",
      "Een dorp met een klooster en weilanden met vee.",
      "De zolder van het klooster.",
      "'s Nachts jagen de dieren in een veestal vlakbij, waar ze vliegen van de muren plukken.",
      "Een oor waarvan de buitenrand halverwege een scherpe knik naar binnen maakt, en een rossige rugvacht."
    ] },
    { bron:"Zodion, soortpagina ingekorven vleermuis", sl:{ i:3, t:"Hij vertrekt pas zo'n uur na zonsondergang en vangt prooien zoals hooiwagens vaak van bladeren of muren, vliegend op lage snelheid." }, wn:[
      "Zuid-Limburg, augustus. Ruim een uur na zonsondergang.",
      "Een abdij met een oude boomgaard.",
      "Een muur van de abdij met veel spinnen en hooiwagens.",
      "Een middelgroot dier vliegt langzaam langs de muur en plukt hooiwagens weg.",
      "De buitenrand van het oor knikt halverwege scherp naar binnen."
    ] }
  ] },
{ id:"tweekleurige-vleermuis", no:113, g:"Z", n:"Tweekleurige vleermuis", s:"Vespertilio murinus", r:"HR", l:11, zz:"ZZ", twin:null,
  h:["BEB","STIL"], a:["NACHT"], v:["ONG"], b:["GEB"], w:["SLAAP"],
  x:"laatvlieger",
  t:"De laatvlieger is groter, egaal donkerbruin zonder zilverige haarpunten, en heeft geen hoorbare baltszang.",
  cs:[
    { sl:{ i:4, t:"Zilvergrijze haarpunten op een donkere rug, als berijpt. Geen andere Nederlandse vleermuis heeft dat." }, bron:"Zodion, soortpagina tweekleurige vleermuis", wn:[
      "Oost-Nederland, november.",
      "Een stadswijk met hoogbouw naast een grote plas.",
      "Hoge gebouwen met gevelbekleding en kieren.",
      "Een hoorbaar, hoog getsjirp rond de flat; detector: piek tussen 12 en 14 kHz.",
      "Zilvergrijze haarpunten op een donkere rug."
    ] },
    { bron:"Zodion, soortpagina tweekleurige vleermuis", sl:{ i:4, t:"Een 'berijpte' vacht met zilvergrijze haarpunten. In de winter duikt hij op in hoge flats." }, wn:[
      "Rotterdam, december. Een koude week.",
      "Een woonwijk met hoge flats aan de rivier.",
      "Een kier achter de betonplaten hoog aan een flat.",
      "Een verdwaald diertje in een trappenhuis van een flat; bewoners brengen het naar de opvang.",
      "Middelgroot, met korte, zwarte oren, een geelachtige buik en een donkere rug met zilvergrijze haarpunten."
    ] },
    { bron:"Zodion, soortpagina tweekleurige vleermuis", sl:{ i:4, t:"Een donkere rugvacht met zilverwitte punten en een gelige buik, die sterk afsteekt." }, wn:[
      "Groningen, oktober. Een koude, heldere nacht.",
      "Een stadscentrum met hoge flats.",
      "De bovenste verdiepingen van een flatgebouw.",
      "Hoog rond het gebouw vliegt een mannetje rondjes in een baltsvlucht.",
      "Een donkere rugvacht met zilverwitte punten en een gelige buik."
    ] },
    { bron:"Zodion, soortpagina tweekleurige vleermuis", sl:{ i:0, t:"Kraamkolonies zijn in Nederland bekend uit Utrecht en Noordoost-Groningen." }, wn:[
      "Noordoost-Groningen, juni.",
      "Een dorp met vrijstaande huizen in een open landschap.",
      "Een spleet achter de daklijst van een woonhuis.",
      "Uit de spleet vliegen een paar tientallen dieren uit; een detector vangt signalen rond 25 kHz op.",
      "De rugharen zijn donker met zilverwitte puntjes."
    ] }
  ] },
{ id:"grijze-grootoorvleermuis", no:115, g:"Z", n:"Grijze grootoorvleermuis", s:"Plecotus austriacus", r:"HR", l:9, zz:"ZZ", twin:"gewone-grootoorvleermuis",
  h:["HALF","BEB"], a:["NACHT"], v:["ONG"], b:["GEB"], w:["SLAAP"],
  x:"gewone-grootoorvleermuis",
  t:"De gewone grootoor is bruiner, heeft een lichte, stompe snuit en een grotere wrat bij het oog, en komt in heel Nederland voor, vooral bij bos.",
  cs:[
    { sl:{ i:4, t:"Enorme oren, een bijna zwart masker over de ogen en een spitse snuit. Hij leeft in open, agrarisch landschap." }, bron:"Zodion, soortpagina grijze grootoorvleermuis", wn:[
      "Zuid-Nederland, juli.",
      "Open, agrarisch landschap met akkers en boomgaarden.",
      "Een dorpskerk in Zuid-Limburg met een rustige zolder.",
      "Losse vlindervleugels onder een balk; op de detector vrijwel niets.",
      "Zeer lange oren, een bijna zwart masker over de ogen en een spitse snuit."
    ] },
    { bron:"Zodion, soortpagina grijze grootoorvleermuis", sl:{ i:4, t:"Een donkere, spitse snuit en een grotendeels donker oorklepje: daarmee onderscheid je hem van de gewone grootoorvleermuis." }, wn:[
      "Zuid-Nederland, januari. In een groeve.",
      "Een mergelgroeve aan de rand van het plateau, tussen akkers en boomgaarden, ver van groot bos.",
      "Een koude, droge gang vlak bij de ingang.",
      "Een dier in winterslaap aan het plafond; de lange oren zijn weggevouwen en alleen een puntig oorklepje steekt uit.",
      "Een lichte buik onder een donkere rug, een donkere, spitse snuit en een grotendeels donker oorklepje."
    ] },
    { bron:"Zodion, soortpagina grijze grootoorvleermuis", sl:{ i:4, t:"Een bijna zwart gezichtsmasker, een grotendeels donkere tragus en een spitse, langgerekte snuit. Zo onderscheid je hem van de gewone grootoorvleermuis." }, wn:[
      "Zuid-Limburg, juli.",
      "Een dorp in het heuvelland met boomgaarden.",
      "De zolder van een oude woning.",
      "Een kleine groep vrouwtjes hangt aan de balken; ze vliegen pas laat uit.",
      "Een bijna zwart gezichtsmasker, een grotendeels donkere tragus en een spitse snuit."
    ] },
    { bron:"Zodion, soortpagina grijze grootoorvleermuis", sl:{ i:0, t:"Hij komt in Nederland alleen voor in Limburg, het oosten van Noord-Brabant en Zeeuws-Vlaanderen." }, wn:[
      "Zeeuws-Vlaanderen, februari.",
      "Een open akkerlandschap met dorpen.",
      "Een oude ijskelder bij een boerderij.",
      "Tegen de wand hangt een dier in winterslaap; alleen een puntig klepje steekt uit.",
      "Een bijna zwart gezichtsmasker en een spitse, langgerekte snuit."
    ] }
  ] },
{ id:"gewone-grootoorvleermuis", no:116, g:"Z", n:"Gewone grootoorvleermuis", s:"Plecotus auritus", r:"HR", l:9, zz:"MA", twin:"grijze-grootoorvleermuis",
  h:["BOS","HALF","BEB"], a:["NACHT"], v:["ONG"], b:["GEB","BOOM"], w:["SLAAP"],
  x:"grijze-grootoorvleermuis",
  t:"De grijze grootoor heeft een grijzere vacht, een donker gezichtsmasker en een spitsere snuit, en komt vooral in het zuiden voor.",
  cs:[
    { sl:{ i:4, t:"Enorme oren, een lichte, stompe snuit en een grote wrat bij het oog. Losse vlindervleugels onder een balk verraden zijn eetplek." }, bron:"Zodion, soortpagina gewone grootoorvleermuis", wn:[
      "Drenthe, juli. Een esdorp aan de rand van een boswachterij.",
      "Een erf met oude eiken en lindes, dat overgaat in loofbos met een dichte struiklaag.",
      "Een rustige kerkzolder met houten balken en een kleine opening onder de dakrand.",
      "Onder één balk losse vlindervleugels; op de detector is bijna niets te horen.",
      "Zeer lange oren, een lichte, stompe snuit en een grote wrat bij het oog."
    ] },
    { bron:"Zodion, soortpagina gewone grootoorvleermuis", sl:{ i:4, t:"Een lichte, stompe snuit en een licht oorklepje. In winterslaap vouwt hij zijn oren weg en steekt alleen het oorklepje uit." }, wn:[
      "Gelderland, januari. Een strenge vorstperiode.",
      "Een landgoed met oud loofbos en vijvers.",
      "Een ijskelder van baksteen, half onder de grond.",
      "Een dier in winterslaap in een kier; de lange oren zijn weggevouwen en alleen een puntig oorklepje steekt uit.",
      "Een geelbruine rug, een lichte, stompe snuit en een licht oorklepje."
    ] },
    { bron:"Zodion, soortpagina gewone grootoorvleermuis", sl:{ i:3, t:"Hij plukt prooien van de vegetatie, blijft fladderend stilhangen en landt soms op de grond." }, wn:[
      "Overijssel, augustus. Een windstille nacht.",
      "Een gemengd woud met een tuin aan de rand.",
      "Laag tussen de struiken aan de bosrand.",
      "Een dier hangt fladderend stil voor een blad, plukt er een spin af en landt even op de grond.",
      "Brede, lange vleugels en grote ogen; op de detector bijna niets."
    ] },
    { bron:"Zodion, soortpagina gewone grootoorvleermuis", sl:{ i:3, t:"Hij gebruikt in de zomer veel verschillende plekken, zoals zolders, ruimtes achter luiken, boomholtes en kasten, en wisselt vaak van verblijfplaats." }, wn:[
      "Noord-Brabant, juni.",
      "Een oude boerderij aan de rand van een loofwoud.",
      "De ruimte achter een houten luik naast het raam.",
      "Achter het luik zit een groepje kleine dieren; een paar dagen later zitten ze op de zolder.",
      "Brede vleugels waarmee hij in nauwe ruimtes kan manoeuvreren."
    ] }
  ] },
{ id:"noordse-woelmuis", no:125, g:"Z", n:"Noordse woelmuis", s:"Microtus oeconomus", r:"HR", l:18, zz:"Z", twin:"aardmuis",
  h:["MOER"], a:["DAG","NACHT"], v:["PLANT"], b:["VEG"], w:["ACT"],
  x:"aardmuis",
  t:"De aardmuis is iets kleiner, heeft een kortere staart en een ruigere, meer grijsbruine vacht. Hij leeft in vrijwel dezelfde habitat en verdringt de noordse woelmuis.",
  cs:[
    { sl:{ i:4, t:"Een donkere woelmuis met een vrij lange staart, die alleen in natte, ruige moerassen leeft." }, bron:"Zodion, soortpagina noordse woelmuis", wn:[
      "Zuidwest-Friesland, mei. Laagveen langs een groot meer.",
      "Ruig rietland met zeggen en biezen, nauwelijks gemaaid.",
      "Lage, natte delen die bij hoog water onderlopen, met hogere pollen ertussen.",
      "Paadjes door de vegetatie, afgeknipte stukjes zegge en groene keutels van ±6 mm.",
      "Een donker knaagdiertje met een staart die bijna half zo lang is als het lijf."
    ] },
    { bron:"Zodion, soortpagina noordse woelmuis; BIJ12", sl:{ i:2, t:"Hij is een relict uit de ijstijd en een echte moerasbewoner: bij hoog water zwemt hij van pol naar pol." }, wn:[
      "Friesland, november. Een periode met hoog water.",
      "Een groot rietland langs een meer in het laagveen.",
      "Hogere pollen van zegge en riet in een overstroomd rietland.",
      "Kleine, donkere diertjes zwemmen van pol naar pol en verschuilen zich op drijvend riet; in de pollen nesten van fijn gras.",
      "Donkerbruin, groter dan een veldmuis, met een vrij lange staart."
    ] },
    { bron:"Zodion, soortpagina noordse woelmuis", sl:{ i:1, t:"In Nederland leeft een unieke ondersoort in vijf gebieden, waaronder het Utrechts-Hollandse veenweidegebied." }, wn:[
      "Zuid-Holland, eind april.",
      "Een veenweidegebied met natte rietlanden langs een plas.",
      "Hoge, grasrijke vegetatie in een drassig rietland.",
      "In een inloopval zit een groot, donkerbruin dier met een brede kop, van zo'n 50 gram.",
      "Een staart van zo'n 40 procent van de kop-romplengte."
    ] },
    { bron:"Zodion, soortpagina noordse woelmuis", sl:{ i:1, t:"Waar natte gebieden droger worden, verdringt de veldmuis hem." }, wn:[
      "Friesland, september.",
      "Een voormalig rietland dat door een lager waterpeil droger is geworden.",
      "Een strook vochtig grasland langs de laatste natte greppel.",
      "In de natte greppel vangen onderzoekers nog een paar grote, donkerbruine dieren; op het droge deel alleen kleinere met een kortere staart.",
      "Groot, 15 tot 65 gram, met een brede kop en een donkerbruine rug."
    ] }
  ] },
{ id:"grijze-zeehond", no:148, g:"Z", n:"Grijze zeehond", s:"Halichoerus grypus", r:"BAL", l:220, zz:"MA", twin:null,
  h:["ZEE"], a:["DAG","NACHT"], v:["VIS"], b:["WATER"], w:["ACT"],
  x:"gewone-zeehond",
  t:"De gewone zeehond heeft een ronde ‘hondenkop’ met V-vormige neusgaten en jongt in juni–juli. Zijn jongen verliezen hun witte vacht al vóór de geboorte.",
  cs:[
    { sl:{ i:4, t:"Een langgerekte kop met parallelle neusgaten. De jongen worden in de winter geboren en zijn eerst wollig wit." }, bron:"Zodion, soortpagina grijze zeehond", wn:[
      "Waddenzee, december. Bij een zeegat met sterke stroming.",
      "Hoge zandplaten die ook bij normaal hoogwater deels droog blijven.",
      "Rustige platen ver van vaargeulen, dicht bij open zee.",
      "Brede sleepsporen; een wollig, wit jong ligt alleen op de plaat.",
      "Langgerekte kop met parallelle neusgaten."
    ] },
    { bron:"Zodion, soortpagina grijze zeehond; Ecomare", sl:{ i:4, t:"Een lange kop met een 'Romeinse neus'. De mannetjes zijn veel groter dan de vrouwtjes." }, wn:[
      "Waddenzee bij Vlieland, juli. Een heldere zomerdag.",
      "Een grote zandplaat aan de rand van het Vliestroom-zeegat.",
      "De hoge rand van de plaat, met diep water direct ernaast.",
      "Honderden dieren liggen bij laagwater op de plaat; enorme mannetjes van soms tweeënhalve meter liggen apart en klinken als jammerend gezang.",
      "Een langgerekte kop met een 'Romeinse neus' en parallelle neusgaten; vaak gevlekt."
    ] },
    { bron:"Zodion, soortpagina grijze zeehond", sl:{ i:3, t:"Hij duikt vaak zo'n 25 meter diep, soms tot 100 meter, blijft tot 20 minuten onder en maakt tochten van meer dan 100 km." }, wn:[
      "Noordzee voor de Hollandse kust, mei. Een windstille dag.",
      "Open zee, ver buiten de branding.",
      "Een windmolenpark op zee, rond de funderingen.",
      "Een groot dier met een zender op de kop duikt bijna twintig minuten weg; het zenderdier zwom de dag ervoor nog meer dan 100 km verderop.",
      "Een langgerekte kop met een 'Romeinse neus' en parallelle neusgaten."
    ] },
    { bron:"Zodion, soortpagina grijze zeehond", sl:{ i:3, t:"De verharing valt in december tot maart; de dieren liggen dan lang op de platen." }, wn:[
      "Westelijke Waddenzee, maart. Een koude, heldere dag.",
      "Hoge zandplaten bij een zeegat, dicht bij open zee.",
      "Een rustige plaat die ook bij hoogwater deels droog blijft.",
      "Honderden grote dieren die lang en loom op de plaat liggen; hun vachten zijn vlekkerig en er dwarrelen losse haren rond.",
      "Een langgerekte kop met een 'Romeinse neus' en parallelle neusgaten; de mannetjes zijn veel groter dan de vrouwtjes."
    ] }
  ] },
{ id:"zandhagedis", no:201, g:"R", n:"Zandhagedis", s:"Lacerta agilis", r:"HR", l:20, zz:"MA", twin:null,
  h:["HEI","DUIN"], a:["DAG"], v:["ONG"], b:["GROND"], w:["SLAAP"],
  x:"levendbarende-hagedis",
  t:"De levendbarende hagedis is slanker en bruiner, heeft geen witte oogvlekjes, en mannetjes hebben een oranje buik in plaats van groene flanken. Hij legt geen eieren.",
  cs:[
    { sl:{ i:4, t:"De mannetjes krijgen in het voorjaar felgroene flanken. Over de rug lopen rijen vlekken met een witte kern." }, bron:"RAVON, soortpagina zandhagedis; RAVON, Herkenningskaart hagedissen", wn:[
      "Drenthe, eind mei.",
      "Droge heide op zandgrond met struikhei en vliegdennen.",
      "Zuidgerichte randen met kale, open zandplekken.",
      "Kleine, schuine gangetjes in het zand en in juni gegraven kuiltjes.",
      "Groene flanken en rijen witte vlekjes over de rug."
    ] },
    { bron:"RAVON, soortpagina zandhagedis", sl:{ i:4, t:"Een gedrongen bouw met oogvlekken: donkere vlekken met een witte kern. Hij legt eieren in warm zand." }, wn:[
      "Duinen bij Haarlem, eind augustus. Een warme middag.",
      "Open duinen met helm, duinroosje en duindoorn.",
      "Een zonnige, zandige helling op het zuiden met konijnenholen.",
      "Tientallen piepkleine, net uit het ei gekropen jongen schieten tussen de helmpollen weg.",
      "Gedrongen, met een korte kop en rijen donkere vlekken met een witte kern over rug en flanken."
    ] },
    { bron:"RAVON, soortpagina zandhagedis", sl:{ i:3, t:"Hij legt eieren: het vrouwtje graaft ze 5 tot 10 cm diep in op kale, zonnige zandplekken. De levendbarende hagedis legt geen eieren." }, wn:[
      "De Kempen, eind juni. Een zonnige ochtend.",
      "Een heideterrein waar plaggen zijn gestoken, met daartussen oude struikhei.",
      "Een kale, zonbeschenen zandplek langs een zandpad, zonder begroeiing.",
      "In een kuiltje van 5 tot 10 cm diep liggen zes witte, leerachtige eitjes van ruim een centimeter.",
      "Vlakbij schiet een gedrongen, bruine hagedis weg; de schubben midden op de rug zijn smal en duidelijk gekield."
    ] },
    { bron:"RAVON, natuurbericht paartijd zandhagedis", sl:{ i:3, t:"In de paartijd vechten de mannetjes fel om de rangorde. Als eind april de vrouwtjes ontwaken, kleuren ze intens groen op kop en flanken." }, wn:[
      "Veluwe, eind april. De eerste echt warme dag van het jaar.",
      "Een heideveld tegen een bosrand, met pijpenstrootje en jonge dennen.",
      "Een beschut, zonnig plekje tussen struikhei en een omgevallen den.",
      "Twee dieren rollen in een kluwen over het zand en bijten elkaar; daarna jaagt de winnaar de ander weg.",
      "De winnaar is felgroen op kop en flanken, met rijen donkere vlekken met een witte kern over de rug."
    ] }
  ] },
{ id:"gladde-slang", no:205, g:"R", n:"Gladde slang", s:"Coronella austriaca", r:"HR", l:60, zz:"Z", twin:null,
  h:["HEI"], a:["DAG"], v:["GEW"], b:["GROND"], w:["SLAAP"],
  x:"adder",
  t:"De adder heeft een doorlopende zigzagband, een verticale spleetpupil en gekielde schubben.",
  cs:[
    { sl:{ i:3, t:"Gladde schubben zonder kiel. De adder heeft gekielde schubben." }, bron:"RAVON, soortpagina gladde slang; RAVON, Wie is er bang voor de gladde slang?", wn:[
      "Veluwe, september.",
      "Heide met struikhei en pijpenstrootje.",
      "Een structuurrijke overgang van heide naar bos, met veel zandhagedissen en hazelwormen.",
      "Een vervellingshuid met gladde, niet gekielde schubben.",
      "Ronde pupil en een donkere streep door het oog."
    ] },
    { bron:"RAVON, Wie is er bang voor de gladde slang?", sl:{ i:4, t:"Een donkere kopvlek en rijen losse vlekjes in plaats van een zigzagband, met een ronde pupil. Opgepakt wikkelt hij zich om je hand." }, wn:[
      "Noord-Brabant, mei. Een zonnige ochtend na een koude nacht.",
      "Een heideterrein met vliegdennen, braam en hier en daar een houtwal.",
      "Onder een golfplaat die monitoringsvrijwilligers hebben neergelegd.",
      "Een dier dat zich stevig om je hand wikkelt en fel bijt, maar zonder gevolgen.",
      "Grijsbruin, met een donkere vlek op het achterhoofd, twee rijen kleine vlekjes over de rug en een ronde pupil."
    ] },
    { bron:"RAVON, soortpagina gladde slang", sl:{ i:1, t:"Hij leeft ook op kalkgrasland en in groeven, zoals het Nederlandse deel van de Sint-Pietersberg. Zijn leefgebied ligt op zand of veen, of op kalk, maar nooit op klei." }, wn:[
      "Zuid-Limburg, juni. Een warme, zonnige ochtend.",
      "Een oude kalkgroeve met kalkgrasland op de hellingen.",
      "Een zonnige puinhelling met losse kalkblokken en struweel.",
      "Onder een kalkblok trekt een langgerekt dier een jonge muis uit een nestje.",
      "Slank, met een ronde pupil, schubben zonder kiel en een lange staart."
    ] },
    { bron:"RAVON, soortpagina gladde slang", sl:{ i:4, t:"Losse vlekjes in plaats van een zigzagband, een ronde pupil en een lange staart. Ook de adder krijgt levende jongen, dus daar zit het verschil niet." }, wn:[
      "Veluwe, augustus. Een broeierige middag.",
      "Een jonge aanplant van dennen op zandgrond, met heide ertussen.",
      "Een zonnige plek tussen dennenopslag en struikhei, met veel muizenholletjes.",
      "Een dik vrouwtje ligt traag in de zon; een paar dagen later liggen er zes jongen die net uit een vliesje zijn gekropen.",
      "Grijsbruin met losse vlekjes in plaats van een zigzagband, een ronde pupil en een lange staart."
    ] }
  ] },
{ id:"adder", no:207, g:"R", n:"Adder", s:"Vipera berus", r:"BAL", l:60, zz:"Z", twin:null,
  h:["HEI","MOER"], a:["DAG"], v:["GEW"], b:["GROND"], w:["SLAAP"],
  x:"gladde-slang",
  t:"De gladde slang heeft geen doorlopende zigzagband, maar een ronde pupil, gladde schubben en een donkere streep door het oog.",
  cs:[
    { sl:{ i:4, t:"Een verticale spleetpupil en een doorlopende zigzagband over de rug. In het vroege voorjaar zonnen ze vaak met meerdere bij elkaar." }, bron:"RAVON, soortpagina adder", wn:[
      "Zuidwest-Drenthe, maart.",
      "Natte en droge heide met pijpenstrootje en dennenopslag.",
      "Een beschutte zuidrand die vroeg in het jaar al warm wordt.",
      "Meerdere exemplaren liggen dicht bij elkaar in de zon; in april duwen twee mannetjes tegen elkaar op.",
      "Verticale spleetpupil en een zigzagband."
    ] },
    { bron:"RAVON, soortpagina adder", sl:{ i:4, t:"Een driehoekige kop met een spleetpupil en een zigzagband. Hij is onze enige gifslang en brengt levende jongen ter wereld." }, wn:[
      "Grens van Drenthe en Friesland, eind augustus. Een broeierige dag.",
      "Hoogveen en natte heide met dopheide en pijpenstrootje.",
      "Een zonnige pol in de luwte van een berkenopslag.",
      "Een paar dikke, drachtige vrouwtjes liggen dicht bij elkaar te zonnen; een week later liggen er kleine, levend geboren jongen.",
      "Bruin met een donkere zigzag over de rug, een driehoekige kop en een spleetpupil."
    ] },
    { bron:"RAVON, soortpagina adder", sl:{ i:3, t:"Hij wacht een prooi op of volgt een geurspoor. Grotere prooien bijt hij eerst, zodat het gif ze verlamt." }, wn:[
      "Friesland, juni. Een warme ochtend.",
      "Een heideveld met dopheide en een paar vennetjes.",
      "Een pol pijpenstrootje aan de rand van een ven.",
      "Een dier ligt doodstil te wachten; als een muis langskomt, bijt het toe, laat los en volgt even later het spoor.",
      "Een mannetje: grijs, met een scherp afstekende zwarte zigzagband, afstekende lipschilden en een verticale pupil."
    ] },
    { bron:"RAVON, soortpagina adder", sl:{ i:2, t:"Hij overwintert in vorstvrije holen, zoals konijnenholen, meestal op een zuidhelling met dichte, doornige begroeiing zoals braam." }, wn:[
      "Midden-Limburg, eind september.",
      "Een heidegebied met dennenbos op een oud rivierterras.",
      "Een zuidhelling met dichte braam boven een oud konijnenhol.",
      "Een paar dieren liggen bij de ingang van het hol in de laatste herfstzon; even later glijden ze naar binnen.",
      "Een vrouwtje: lichtbruin, met een donkerbruine, minder contrasterende zigzagband en een verticale pupil."
    ] }
  ] },
{ id:"ringslang", no:206, g:"R", n:"Ringslang", s:"Natrix helvetica", r:"BAL", l:90, zz:"MA", twin:null,
  h:["MOER","STIL"], a:["DAG"], v:["GEW","VIS"], b:["GROND"], w:["SLAAP"],
  x:"adder",
  t:"Ook een adder kan zwemmen, maar de ringslang heeft gele en zwarte vlekken achter de kop, een ronde pupil en wordt veel groter.",
  cs:[
    { sl:{ i:3, t:"Hij legt eieren in composthopen en mesthopen, waar de warmte ze uitbroedt. Geen andere inheemse slang doet dat." }, bron:"RAVON, soortpagina ringslang", wn:[
      "Vechtplassen, juli.",
      "Moerasbos, rietlanden en open water met veel kikkers.",
      "Bij een boerderij een grote mesthoop en composthopen.",
      "Lege, leerachtige eischalen in de composthoop; iets lang en slanks zwemt met de kop boven water.",
      "Gele en zwarte vlekken achter de kop."
    ] },
    { bron:"RAVON, soortpagina ringslang", sl:{ i:3, t:"Opgepakt verspreidt hij een stinkende vloeistof en doet hij alsof hij dood is. Bijten doet hij vrijwel nooit." }, wn:[
      "Noordwest-Overijssel, april. Een zonnige, nog frisse ochtend.",
      "Rietland en moerasbos rond uitgegraven veenplassen.",
      "Een droge rietbult aan de rand van een smalle strook land tussen twee veenplassen.",
      "Een paar exemplaren liggen opgerold te zonnen; opgepakt verspreidt er één een stinkende vloeistof en doet daarna alsof hij dood is.",
      "Grijsgroen, met kleine zwarte vlekjes langs de flanken, een ronde pupil en twee gele vlekken achter de kop."
    ] },
    { bron:"RAVON, soortpagina ringslang", sl:{ i:2, t:"Hij zont vaak op dijkjes vlak bij het water en is heel alert. Wie hem wil zien, loopt voorzichtig en kijkt ver vooruit." }, wn:[
      "Noord-Holland, mei. Een zonnige ochtend.",
      "Een moerasgebied met plassen, rietkragen en elzenbroek.",
      "Een lage, zonnige kade vlak langs het water.",
      "Iets lang en donkers ligt opgerold te zonnen, maar verdwijnt al in het water als je nog twintig meter verderop bent.",
      "Ruim een meter lang, met een ronde pupil, gekielde schubben en twee gele en zwarte vlekken achter de kop."
    ] },
    { bron:"RAVON, soortpagina ringslang", sl:{ i:3, t:"Een vervellingshuid van ruim een meter met gekielde schubben: met tot 1,20 meter is hij de grootste slang van Nederland." }, wn:[
      "Gelderland, juni. Een warme middag.",
      "Een landgoed op zandgrond met poelen, ruigte en bosranden.",
      "Een poel met een ondiepe, begroeide oever vol jonge padden en kikkers.",
      "Aan de oever ligt een lege vervellingshuid van ruim een meter, met gekielde schubben.",
      "In het water zwemt een dier met twee gele en zwarte vlekken achter de kop en een ronde pupil."
    ] }
  ] },
{ id:"hazelworm", no:204, g:"R", n:"Hazelworm", s:"Anguis fragilis", r:"BAL", l:40, zz:"MA", twin:null,
  h:["BOS","HEI","HALF"], a:["SCHEMER","DAG"], v:["ONG"], b:["GROND"], w:["SLAAP"],
  x:"gladde-slang",
  t:"Een slang kan zijn ogen niet sluiten en kan zijn staart niet afwerpen. De hazelworm heeft beweegbare oogleden en een stijve, glanzende bouw.",
  cs:[
    { sl:{ i:4, t:"Hij knippert met zijn ogen, want hij heeft beweegbare oogleden. Het is een hagedis zonder poten, geen slang." }, bron:"RAVON, soortpagina hazelworm", wn:[
      "Achterhoek, juni.",
      "Bosranden en ruige bermen.",
      "Een dikke strooisellaag, houtstapels en vochtige plekken na regen.",
      "Onder een plank iets glanzends en koperkleurigs, zonder poten; de staart breekt af.",
      "Het dier knippert met zijn ogen."
    ] },
    { bron:"RAVON, soortpagina hazelworm", sl:{ i:2, t:"Hij ligt graag onder warme voorwerpen, zoals een dakpan of plank. Bij gevaar breekt zijn staart af." }, wn:[
      "Veluwe, september. Een zachte, regenachtige dag.",
      "Een tuin aan de bosrand, met een composthoop en stapels oude dakpannen.",
      "Onder een dakpan die al jaren in het gras ligt.",
      "Een groepje piepjonge dieren, glanzend goud van boven en zwart van onder, met een dun zwart streepje over de rug.",
      "Langgerekt en zonder poten, met gladde, glanzende schubben en geen zichtbare nek."
    ] },
    { bron:"RAVON, soortpagina hazelworm", sl:{ i:4, t:"Onder de buik veel rijen kleine schubben. Een slang heeft één rij brede buikschubben." }, wn:[
      "Zuid-Limburg, mei. Een warme, vochtige ochtend.",
      "Een kalkgrasland op een helling, met struweel en een houtwal.",
      "Dichte vegetatie langs de voet van de houtwal, met veel dood hout.",
      "Een langgerekt, glanzend dier houdt een naaktslak stevig in zijn bek en werkt hem langzaam naar binnen.",
      "Glad en stijf, zonder poten; onder de buik veel rijen kleine schubben in plaats van één rij brede."
    ] },
    { bron:"RAVON, soortpagina hazelworm", sl:{ i:3, t:"Hij zont zelden in het open, maar drachtige vrouwtjes liggen in juli veel in de zon. De jongen worden in augustus of september geboren." }, wn:[
      "Utrechtse Heuvelrug, juli.",
      "Een open bos op zandgrond met een brede, ruige berm langs een fietspad.",
      "Een zonnig plekje tussen hoog gras en bramen aan de bosrand.",
      "Een dik, glanzend, pootloos dier ligt lang in de zon, half onder het gras.",
      "De staart is ongeveer even lang als de rest van het lijf, en het lichaam is stijver dan dat van een slang."
    ] }
  ] },
{ id:"levendbarende-hagedis", no:202, g:"R", n:"Levendbarende hagedis", s:"Zootoca vivipara", r:"BAL", l:15, zz:"MA", twin:null,
  h:["HEI","MOER"], a:["DAG"], v:["ONG"], b:["GROND"], w:["SLAAP"],
  x:"zandhagedis",
  t:"De zandhagedis is gedrongener, heeft rijen witte oogvlekjes op de rug en groene flanken bij de mannetjes in het voorjaar, en legt eieren in warm zand.",
  cs:[
    { sl:{ i:3, t:"Ze brengt levende jongen ter wereld in plaats van eieren te leggen. Daardoor kan ze ook in koude, natte gebieden leven." }, bron:"RAVON, soortpagina levendbarende hagedis", wn:[
      "Drenthe, april.",
      "Hoogveenrestant met natte heide en veenmos.",
      "Pollen pijpenstrootje en een koel, vochtig microklimaat.",
      "In augustus piepkleine, zwarte jongen; nergens eieren te vinden.",
      "Een oranje buik met zwarte vlekjes."
    ] },
    { bron:"RAVON, natuurbericht Hagedis duikt onder (2012)", sl:{ i:3, t:"Bij gevaar vlucht ze het water in en zwemt ze weg. Ze leeft in natte heide en hoogveen." }, wn:[
      "Brabantse Kempen, juli. Een zonnige ochtend na regen.",
      "Vochtige heide langs een ven, met dopheide en veenmos.",
      "Pollen pijpenstrootje vlak langs de waterkant.",
      "Een paar kleine, bruine diertjes zonnen op een pol; bij verstoring vluchten ze het water in en zwemmen weg.",
      "Klein en slank, bruin, met een smalle kop en een dunne donkere rugstreep."
    ] },
    { bron:"RAVON, soortpagina levendbarende hagedis", sl:{ i:1, t:"Hij leeft niet alleen op heide en hoogveen, maar ook in ruige graslanden en in bermen van wegen en spoorwegen." }, wn:[
      "Twente, mei. Een zonnige ochtend.",
      "Een oude spoorlijn met brede, ruige bermen langs akkers en bos.",
      "Een zonnige, vochtige greppel onder aan de spoorberm, met pollen gras.",
      "Een klein, bruin diertje met een bronzige glans vangt een spin.",
      "Een vrouwtje: een gelige buik zonder stipjes, een kleine, smalle kop en een fijne bouw."
    ] },
    { bron:"RAVON, soortpagina levendbarende hagedis", sl:{ i:0, t:"Op de Zeeuwse eilanden ontbreekt de zandhagedis; daar neemt deze soort zijn plaats in de duinen in." }, wn:[
      "Zeeland, juni. Een zonnige middag.",
      "Vochtige duinvalleien achter de zeereep.",
      "Een begroeide oever van een duinplasje, met kruipwilg en russen.",
      "Een paar kleine, bruine diertjes schieten weg in de vegetatie langs het water.",
      "Fijn gebouwd, bruin, met een smalle kop; de rugschubben zijn allemaal ongeveer even breed."
    ] }
  ] },
{ id:"muurhagedis", no:203, g:"R", n:"Muurhagedis", s:"Podarcis muralis", r:"HR", l:20, zz:"ZZ", twin:null,
  h:["BEB"], a:["DAG"], v:["ONG"], b:["STEEN"], w:["SLAAP"],
  x:"zandhagedis",
  t:"De zandhagedis is gedrongener, leeft op zandgrond in heide en duinen en heeft rijen witte oogvlekjes in plaats van een netvormige tekening.",
  cs:[
    { sl:{ i:3, t:"Hij rent verticaal omhoog en verdwijnt bliksemsnel in de voegen van een muur." }, bron:null, wn:[
      "Zuid-Nederland, mei. Een oude binnenstad.",
      "Vestingmuren van natuursteen.",
      "Muren op het zuiden in Maastricht, met veel voegen en kieren.",
      "Kleine, snelle diertjes schieten de voegen in en rennen verticaal omhoog.",
      "Een netvormige tekening en een platte kop."
    ] },
    { bron:"RAVON, soortpagina muurhagedis", sl:{ i:2, t:"Hij leeft in Nederland van nature alleen op de oude vestingmuren van Maastricht." }, wn:[
      "Maastricht, september. Een warme nazomermiddag.",
      "Oude vestingwerken in een stadspark, met gazons en grachten.",
      "Een muurtop met klimop en losse stenen in de volle zon.",
      "Jonge dieren van dit jaar zonnen plat tegen de warme stenen; bij een schaduw verdwijnen ze bliksemsnel in een spleet.",
      "Slank, met een lange staart en een platte kop, bruin of grijs met een donkere zijband."
    ] },
    { bron:"RAVON, soortpagina muurhagedis", sl:{ i:3, t:"Het vrouwtje graaft haar eieren 's nachts in op een plek waar overdag de zon op staat. Meer dan vijf of zes zijn het er niet." }, wn:[
      "Maastricht, juni. Een zwoele nacht.",
      "Een oude stadsmuur met een zonnige, onverharde voet.",
      "Een kier met los zand aan de voet van de muur, waar overdag de zon op staat.",
      "Een vrouwtje graaft zich met de voorpoten in en laat even later vijf eitjes achter.",
      "Slank, met een smalle, platte kop, een lange staart en lange tenen."
    ] },
    { bron:"RAVON, soortpagina muurhagedis", sl:{ i:4, t:"Een halskraag met een gladde achterrand en schubben die niet of nauwelijks gekield zijn. Zand- en levendbarende hagedis hebben een getande kraag en gekielde schubben." }, wn:[
      "Maastricht, eind maart. Een zachte, zonnige dag.",
      "Een stadspark langs oude stadsmuren.",
      "Een stuk muur dat wordt hersteld, met losgehaalde stenen en open kieren.",
      "Achter een losgehaalde steen zit een klein, slank dier dat je van dichtbij kunt bekijken.",
      "Een halskraag met een gladde achterrand, rugschubben die niet of nauwelijks gekield zijn, en lange tenen."
    ] }
  ] },
{ id:"kamsalamander", no:301, g:"A", n:"Kamsalamander", s:"Triturus cristatus", r:"HR", l:15, zz:"MA", twin:null,
  h:["STIL","HALF","BOS"], a:["NACHT"], v:["ONG"], b:["WATER","GROND"], w:["SLAAP"],
  x:"kleine-watersalamander",
  t:"De kleine watersalamander is kleiner (±9 cm), heeft een gladde huid, en bij het mannetje loopt de golvende kam door tot op de staart. De larven blijven dichter bij bodem en planten.",
  cs:[
    { sl:{ i:4, t:"Een wrattige, donkere huid en een oranje buik met grote zwarte vlekken. Hij is onze grootste watersalamander." }, bron:"RAVON, soortpagina kamsalamander; RAVON, Herkenningskaart eieren van amfibieën", wn:[
      "Twente, april.",
      "Kleinschalig landschap met houtwallen en grasland.",
      "Een zonnige, visloze poel vol waterplanten.",
      "Dubbelgevouwen blaadjes met lichte eitjes; larven zweven midden in het water.",
      "Een wrattige, donkere huid en een oranje buik met zwarte vlekken."
    ] },
    { bron:"RAVON, soortpagina kamsalamander", sl:{ i:3, t:"In het voorjaar krijgt het mannetje een hoge, getande kam die bij de staartwortel onderbroken is, en een zilveren band over de staart." }, wn:[
      "Betuwe, juni. Een warme nacht.",
      "Een uiterwaard met kleiputten, meidoornhagen en grasland.",
      "Een oude kleiput met veel ondergedoken waterplanten, zonder vis.",
      "Met een zaklamp zie je grote, donkere dieren met een hoge, getande rugkam die bij de staartwortel onderbroken is, en een zilverwitte band over de staart.",
      "Groot, tot 20 cm, zwartbruin met witte stippels op de flanken."
    ] },
    { bron:"RAVON, soortpagina kamsalamander", sl:{ i:3, t:"Larven met zwarte vlekken op de staartzoom en een dunne staartpunt. Van juni tot augustus zoek je ze met een schepnet." }, wn:[
      "Limburg, juli.",
      "Een beekdal met hooilanden en houtwallen.",
      "Een zonnige poel die nooit droogvalt, vol ondergedoken waterplanten en zonder vis.",
      "In het schepnet zitten larven met zwarte vlekken op de staartzoom en een dunne, spitse staartpunt.",
      "Een volwassen dier dat meekomt is bijna zwart, met een oranje buik vol grote zwarte vlekken."
    ] },
    { bron:"RAVON, soortpagina kamsalamander", sl:{ i:3, t:"Op het land verdwijnt de rugkam en is hij bijna zwart met lichte, witte spikkels. Hij is onze grootste watersalamander." }, wn:[
      "Gelderland, september.",
      "Een landgoed met bosjes, heggen en grasland.",
      "Onder een oude balk in een bosje, op zo'n honderd meter van een poel.",
      "Een groot, bijna zwart dier met fijne witte spikkels en een gladde rug zonder enige verhoging.",
      "Een oranje buik met een onregelmatig patroon van grote zwarte vlekken; het dier is zo'n 20 cm lang."
    ] }
  ] },
{ id:"boomkikker", no:311, g:"A", n:"Boomkikker", s:"Hyla arborea", r:"HR", l:4.5, zz:"Z", twin:null,
  h:["HALF","STIL"], a:["NACHT","SCHEMER"], v:["ONG"], b:["VEG","WATER"], w:["SLAAP"],
  x:"poelkikker",
  t:"Groene kikkers zitten aan de waterkant in plaats van hoog in struiken, missen de kleefschijfjes en kwaken met kwaakblazen aan de zijkant van de bek.",
  cs:[
    { sl:{ i:4, t:"Hij heeft kleefschijfjes aan de tenen en klimt hoog in bramen en bomen. Geen andere inheemse kikker doet dat." }, bron:"RAVON, soortpagina boomkikker", wn:[
      "Achterhoek, mei.",
      "Coulisselandschap met bramenstruwelen.",
      "Ondiepe, zonbeschenen poelen zonder vis.",
      "Overdag dieren hoog in de bramen; ’s avonds een luid ‘kè-kè-kè’.",
      "Kleefschijfjes aan de tenen."
    ] },
    { bron:"RAVON, soortpagina boomkikker", sl:{ i:4, t:"Fel groen met een donkere zijstreep van neus tot achterpoot. Overdag zonnen ze met ingetrokken poten op bladeren." }, wn:[
      "Zeeuws-Vlaanderen, augustus. Een warme, zonnige middag.",
      "Een kreek met braamstruweel en wilgen langs de oever.",
      "Grote bramenbladeren in de volle zon, op anderhalve meter hoogte.",
      "Kleine, fel groene diertjes zitten met ingetrokken poten te zonnen op de bladeren.",
      "Glad en fel groen, met een donkere streep van de neus tot de achterpoot en schijfjes aan de tenen."
    ] },
    { bron:"RAVON, soortpagina boomkikker", sl:{ i:3, t:"Eiklompjes ter grootte van een walnoot, op minder dan 10 cm diepte tussen de oeverplanten, vooral eind april." }, wn:[
      "Noord-Brabant, eind april. Een warme avond.",
      "Een natuurontwikkelingsgebied met nieuw gegraven poelen en jonge struwelen.",
      "Een zonnige, visvrije poel met een goed begroeide oever.",
      "Tussen de oeverplanten, minder dan 10 cm diep, hangen eiklompjes zo groot als een walnoot; vanaf de oever klinkt een luid koor.",
      "Klein en grasgroen, met een bruinzwarte band over de flank, oranje ogen en zuignapjes aan de tenen."
    ] },
    { bron:"RAVON, soortpagina boomkikker", sl:{ i:3, t:"Pas gemetamorfoseerde dieren zitten vooral in de eerste helft van juli op struiken en ruigte rond het water. Ze lijken al op de volwassen dieren." }, wn:[
      "Twente, begin juli.",
      "Een kleinschalig landschap met poelen en houtwallen.",
      "Ruigte en braamstruweel rond een zonnige poel.",
      "Op de bramen en brandnetels zitten tientallen piepkleine diertjes, die er al net zo uitzien als de volwassen dieren.",
      "Glad en groen, met een donkere band over de flank en verbrede vinger- en teentoppen."
    ] }
  ] },
{ id:"rugstreeppad", no:310, g:"A", n:"Rugstreeppad", s:"Epidalea calamita", r:"HR", l:7, zz:"MA", twin:null,
  h:["DUIN","HEI"], a:["NACHT"], v:["ONG"], b:["GROND"], w:["SLAAP"],
  x:"gewone-pad",
  t:"De gewone pad heeft geen gele rugstreep, springt of loopt langzaam, legt eisnoeren met twee tot vier rijen eitjes in diepere wateren en roept zacht.",
  cs:[
    { sl:{ i:4, t:"Een lichtgele streep over het midden van de rug. Op warme avonden maakt hij een luid, ratelend koor." }, bron:"RAVON, soortpagina rugstreeppad", wn:[
      "Bouwlocatie, mei.",
      "Opgespoten zand met nauwelijks vegetatie.",
      "Tijdelijke, ondiepe plassen die snel opwarmen.",
      "Eisnoeren in een kale plas; op een warme avond een luid geratel.",
      "Een lichte streep over het midden van de rug."
    ] },
    { bron:"RAVON, soortpagina rugstreeppad", sl:{ i:3, t:"Hij rent als een muis in plaats van te springen, omdat hij korte achterpoten heeft." }, wn:[
      "Texel, juli. Een warme, windstille nacht.",
      "Een jonge duinvallei met kaal zand en een paar lage plantjes.",
      "Een ondiepe plas die in de zomer bijna uitdroogt.",
      "Overdag ingegraven in het zand; 's nachts rent een dier als een muis over het zand, in plaats van te springen.",
      "Gedrongen en wrattig, met groengele ogen en een lichtgele streep over de rug."
    ] },
    { bron:"RAVON, soortpagina rugstreeppad", sl:{ i:3, t:"Van ei tot jong dier gaat het heel snel, en vaak verlaten alle jongen tegelijk het water, voordat de plas uitdroogt." }, wn:[
      "Rivierengebied, begin juli. Een hete week.",
      "Een uiterwaard met zandige oevers en een paar kale laagtes.",
      "Een ondiepe, door de zon opgewarmde plas zonder vis, die snel krimpt.",
      "Duizenden piepkleine diertjes verlaten tegelijk het water; een paar dagen later is de plas droog.",
      "Volwassen dieren: wrattig, met grote roodbruine wratten en groene vlekken op de rug."
    ] },
    { bron:"RAVON, soortpagina rugstreeppad", sl:{ i:4, t:"Niet elk dier heeft de lichte lengtestreep. Dan geeft de geelgroene iris de doorslag; de gewone pad heeft een oranjebruine iris." }, wn:[
      "Zeeland, half mei. Een warme, windstille nacht.",
      "Een polder met kreken, akkers en een bedrijventerrein in aanleg.",
      "Een ondiepe, brakke plas op het zand, nauwelijks een handbreed diep.",
      "Mannetjes zitten op de bodem met alleen hun kwaakblaas boven water en laten een luid geratel horen dat tot ver in de polder klinkt.",
      "Dit dier mist de lichte lengtestreep, maar heeft een geelgroene iris; met een oranjebruine iris was het een andere soort geweest."
    ] }
  ] },
{ id:"knoflookpad", no:308, g:"A", n:"Knoflookpad", s:"Pelobates fuscus", r:"HR", l:6, zz:"ZZ", twin:null,
  h:["OPEN","HEI"], a:["NACHT"], v:["ONG"], b:["GROND"], w:["SLAAP"],
  x:"gewone-pad",
  t:"De gewone pad heeft een horizontale pupil en geen hoornige graafschop, en zijn larven blijven klein en zwart.",
  cs:[
    { sl:{ i:3, t:"Hij roept onder water met een zacht geklok, dat je alleen goed hoort met een hydrofoon." }, bron:"RAVON, soortpagina knoflookpad", wn:[
      "Noord-Brabant, april.",
      "Zandige akkers en een stuk heide.",
      "Een diepe, vegetatierijke poel naast losse, goed vergraafbare grond.",
      "Met een hydrofoon zacht geklok onder water; in juli zeer grote larven.",
      "Een verticale pupil en een hoornige graafschop."
    ] },
    { bron:"RAVON, soortpagina knoflookpad", sl:{ i:3, t:"Hij graaft zich achterwaarts in het zand met een hoornige graafschop aan de achterpoten. Opgepakt ruikt hij naar knoflook of ui." }, wn:[
      "Twente, september. Een droge avond.",
      "Een akker met aardappels op losse, zandige grond, naast een poel.",
      "De rand van de akker, waar het zand rul en kaal is.",
      "Een dier dat zich met de hielen achterwaarts in het zand graaft en binnen een minuut verdwenen is; opgepakt ruikt het naar ui.",
      "Glad, lichtbruin met donkere vlekken, met grote, uitpuilende ogen met een verticale pupil."
    ] },
    { bron:"RAVON, soortpagina knoflookpad", sl:{ i:3, t:"Grote, egaal grijze larven met een hoge vinzoom hangen aan het wateroppervlak en duiken bij verstoring weg. 's Avonds vind je ze met een zaklamp." }, wn:[
      "Drenthe, juli. Een warme avond.",
      "Een beekdal met akkers en hooilanden op zandgrond.",
      "Een grote, diepe, voedselrijke poel met veel waterplanten.",
      "In het licht van een zaklamp hangen enorme, egaal grijze larven met een hoge vinzoom aan het wateroppervlak; bij beweging duiken ze snel weg.",
      "Een volwassen dier: plomp, met verticale pupillen en oranje vlekjes op de flanken."
    ] },
    { bron:"RAVON, soortpagina knoflookpad", sl:{ i:1, t:"Hij leeft in stroomdalen, ook op ruderale plekken zoals volkstuinen, rivierduintjes en langs dijken, met zand dat goed te vergraven is." }, wn:[
      "Rivierengebied, eind juli.",
      "Een volkstuincomplex naast een dijk, met een rivierduintje erachter.",
      "Open, goed te vergraven zandplekken rond een poel.",
      "Overdag is er niets te zien; 's avonds zitten er tientallen pas veranderde diertjes op het kale zand, en bij onraad graven ze zich in.",
      "Grote ogen met een verticale pupil en een opvallend grote graafknobbel aan de achtervoet."
    ] }
  ] },
{ id:"geelbuikvuurpad", no:306, g:"A", n:"Geelbuikvuurpad", s:"Bombina variegata", r:"HR", l:4.5, zz:"ZZ", twin:null,
  h:["STIL","BOS"], a:["DAG","NACHT"], v:["ONG"], b:["WATER","GROND"], w:["SLAAP"],
  x:"vroedmeesterpad",
  t:"De vroedmeesterpad heeft een verticale pupil en geen felgekleurde buik, en het mannetje draagt de eieren mee.",
  cs:[
    { sl:{ i:4, t:"Een hartvormige pupil en een zwarte buik met felgele vlekken." }, bron:"RAVON, soortpagina geelbuikvuurpad", wn:[
      "Zuid-Nederland, juni.",
      "Een Zuid-Limburgse groeve en bospaden met kale, verdichte grond.",
      "Karrensporen en ondiepe plasjes vol regenwater.",
      "Losse eitjes in een modderig plasje; een zacht ‘oe… oe’.",
      "Een hartvormige pupil."
    ] },
    { bron:"RAVON, soortpagina geelbuikvuurpad", sl:{ i:3, t:"Bij gevaar maakt hij de 'unkenreflex': rug hol en poten omhoog, zodat de felgele vlekken op zijn buik als waarschuwing te zien zijn." }, wn:[
      "Zuid-Nederland, augustus. Na een hevige onweersbui.",
      "Een groeve in Zuid-Limburg waar graafmachines rijden.",
      "Vers water van de bui in diepe bandensporen.",
      "Bij gevaar holt het dier de rug, steekt de poten omhoog en laat een zwarte onderkant met felgele vlekken zien.",
      "Klein, grijsbruin en erg wrattig, met een driehoekige tot hartvormige pupil."
    ] },
    { bron:"RAVON, soortpagina geelbuikvuurpad", sl:{ i:3, t:"Overdag een zacht, melodieus 'oeh, oeh, oeh', dat wel meer dan 40 keer per minuut herhaald wordt." }, wn:[
      "Zuid-Limburg, juni. Een warme middag.",
      "Een helling met halfnatuurlijk grasland en koeien.",
      "Een kaalgetrapte drinkplaats voor het vee, met een paar ondiepe plassen.",
      "Overdag klinkt een zacht, melodieus 'oeh, oeh, oeh', vele keren per minuut.",
      "Klein, sterk wrattig en grijs, met een hartvormige pupil."
    ] },
    { bron:"RAVON, soortpagina geelbuikvuurpad", sl:{ i:1, t:"Van oorsprong plant hij zich voort in tijdelijke, ondiepe wateren langs heuvellandbeken en in natte graslanden bij bronbeken." }, wn:[
      "Zuid-Limburg, half september.",
      "Een beekdal in het heuvelland, met natte graslanden bij een bron.",
      "Een ondiep, tijdelijk plasje vlak bij een bronbeek.",
      "Tussen de laatste larven, met een opvallend korte staart, kruipen jonge diertjes het land op; hun onderkant is fletser getekend dan bij de ouders.",
      "Volwassen dieren worden maar 3,5 tot 4,5 cm, met een zeer wrattige rug en een driehoekige tot hartvormige pupil."
    ] }
  ] },
{ id:"vroedmeesterpad", no:307, g:"A", n:"Vroedmeesterpad", s:"Alytes obstetricans", r:"HR", l:5, zz:"ZZ", twin:null,
  h:["HALF","BEB"], a:["NACHT"], v:["ONG"], b:["STEEN","GROND"], w:["SLAAP"],
  x:"geelbuikvuurpad",
  t:"De geelbuikvuurpad heeft een hartvormige pupil en een zwarte buik met gele vlekken, en legt losse eitjes in tijdelijke plasjes.",
  cs:[
    { sl:{ i:3, t:"Het mannetje draagt de eisnoeren om zijn achterpoten tot de eitjes uitkomen. Geen andere inheemse pad doet dat." }, bron:"RAVON, soortpagina vroedmeesterpad", wn:[
      "Zuid-Nederland, juni.",
      "Een oude mergelgroeve met stenige hellingen.",
      "Een vijver bij een boerderij en droge muren vol kieren.",
      "’s Nachts een helder fluitje; een mannetje met eisnoeren om de achterpoten.",
      "Klein, grijsbruin, met een verticale pupil."
    ] },
    { bron:"RAVON, soortpagina vroedmeesterpad", sl:{ i:3, t:"Zijn larven overwinteren vaak in het water en zijn in het voorjaar al groot. 's Nachts roept hij met een helder fluitje." }, wn:[
      "Zuid-Nederland, oktober. Een vochtige avond.",
      "Een dorp in het Geuldal met tuinen en stapelmuren.",
      "Een droge stapelmuur van mergelblokken naast een tuinvijver.",
      "Onder een losse steen een klein, gedrongen dier; in de vijver zwemmen nog grote larven die de winter in het water doorbrengen.",
      "Klein en grijsbruin, met een verticale pupil en een rij lichtere wratjes langs elke flank."
    ] },
    { bron:"RAVON, soortpagina vroedmeesterpad", sl:{ i:3, t:"Een kort, melodieus fluitje dat klinkt als kleine klokjes, vooral 's avonds en 's nachts, op warme dagen ook overdag. Ook vrouwtjes roepen." }, wn:[
      "Zuid-Limburg, eind april. Een milde avond.",
      "Een kasteel met een droge gracht en oude muren.",
      "Een stenige grachtbodem met losse stenen, naast een koude, diepe bronpoel.",
      "Uit de stenen klinkt een kort, melodieus geluid, als van kleine klokjes.",
      "Klein en gedrongen, met grote ogen met een verticale pupil, een goed zichtbaar trommelvlies en kleine rode tot gelige bultjes."
    ] },
    { bron:"RAVON, soortpagina vroedmeesterpad", sl:{ i:3, t:"Het mannetje draagt de eieren drie tot zeven weken op het land, en gaat pas naar het water als ze bijna uitkomen. Daar komen de larven meteen uit." }, wn:[
      "Zuid-Limburg, juli. Een warme nacht.",
      "Een helling op kalkgrond met grasland en hellingbos, op het zuiden.",
      "Een betonnen drinkbak voor vee aan de voet van de helling.",
      "Een klein dier kruipt het water in en laat daar een snoer bruine eitjes los, waar meteen larven uit komen.",
      "Lichtbruine larven met donkerbruine stippen op lijf en staart."
    ] }
  ] },
{ id:"heikikker", no:313, g:"A", n:"Heikikker", s:"Rana arvalis", r:"HR", l:5, zz:"MA", twin:null,
  h:["HEI","MOER"], a:["DAG","NACHT"], v:["ONG"], b:["WATER","GROND"], w:["SLAAP"],
  x:"bruine-kikker",
  t:"De bruine kikker heeft een stompere snuit, een kleine, zachte knobbel aan de achterpoot en vaak een gevlekte buik, en kleurt niet blauw.",
  cs:[
    { sl:{ i:4, t:"Een spitse snuit en een grote, harde knobbel aan de achterpoot. In het voorjaar worden de mannetjes even helemaal blauw." }, bron:"RAVON, soortpagina heikikker", wn:[
      "Drenthe, maart.",
      "Natte heide en hoogveenrestanten.",
      "Zure, voedselarme vennen met ondiepe, zonnige oevers.",
      "Eiklompen dicht bij elkaar; onder water een zacht ‘woeb-woeb’.",
      "Een spitse snuit en een grote, harde knobbel aan de achterpoot."
    ] },
    { bron:"RAVON, soortpagina heikikker", sl:{ i:4, t:"Slank, met een spitse snuit en vaak een lichte rugstreep. De bruine kikker is plomper en heeft een stompe snuit." }, wn:[
      "Noordoost-Twente, juni. Een warme dag.",
      "Hoogveen met dopheide, veenmos en berkenopslag.",
      "Een vochtige plek tussen de dopheide, een eind van het water.",
      "Iets springt weg tussen de dopheide; het is roodbruin met een brede, lichte streep over de rug.",
      "Slank, met een spitse snuit en een donkere vlek achter het oog."
    ] },
    { bron:"RAVON, soortpagina heikikker", sl:{ i:3, t:"In de paartijd kleuren de mannetjes een paar dagen licht- tot felblauw. In koude gebieden, zoals veenweiden, wordt pas rond half april gelegd." }, wn:[
      "Utrecht, half april. Een koude ochtend.",
      "Een veenweidegebied met sloten en hooilanden.",
      "Ondiep oeverwater in een sloot, met drijvende plantenresten.",
      "Op de drijvende vegetatie liggen tientallen eiklompen dicht bij elkaar; daartussen zwemmen een paar helblauwe mannetjes.",
      "Een licht spitse snuit, vaak een lichte rugstreep en een grote knobbel aan de achtervoet, zo'n halve teen lang."
    ] },
    { bron:"RAVON, soortpagina heikikker", sl:{ i:2, t:"Hij overwintert van eind oktober tot begin maart op vorstvrije plekken op het land, en bijna nooit in het water." }, wn:[
      "Noord-Brabant, eind oktober. Een koude, natte avond.",
      "Een beekdal met schraal hooiland en een elzenbroek.",
      "Een vorstvrije plek onder graspollen en mos aan de rand van het broekbos, een flink eind van het water.",
      "Een middelgroot dier graaft zich in onder het mos; in het water is er geen een meer te vinden.",
      "Geel- tot roodbruin met donkere vlekken op de flanken, een lichte buik en een grote, harde knobbel aan de achtervoet."
    ] }
  ] },
{ id:"vuursalamander", no:302, g:"A", n:"Vuursalamander", s:"Salamandra salamandra", r:"BAL", l:17, zz:"ZZ", twin:null,
  h:["BOS","STROOM"], a:["NACHT"], v:["ONG"], b:["GROND"], w:["SLAAP"],
  x:"alpenwatersalamander",
  t:"De alpenwatersalamander is kleiner, leeft in het voorjaar in het water, heeft een egaal oranje buik en geen gele vlekken op de rug.",
  cs:[
    { sl:{ i:4, t:"Zwart met felgele vlekken. Het vrouwtje zet larven af in bronbeken in plaats van eieren te leggen." }, bron:"RAVON, soortpagina vuursalamander", wn:[
      "Zuid-Nederland, oktober, regennacht.",
      "Hellingbos van beuk en eik in het Zuid-Limburgse heuvelland.",
      "Bronnetjes en koele, kleine bronbeken.",
      "Larven met een lichte vlek bij elke poot in de beek; nergens eieren.",
      "Zwart met gele vlekken."
    ] },
    { bron:"RAVON, soortpagina vuursalamander", sl:{ i:4, t:"Groot en zwart met gele vlekken en opvallende gifklieren achter de ogen. Hij is vooral te zien in regenachtige nachten." }, wn:[
      "Zuid-Nederland, april. Een regenachtige nacht.",
      "Een bronbos in Zuid-Limburg met hellingen vol varens en mos.",
      "Een bospad langs een bronbeek, nat van de regen.",
      "Dikke, glanzend zwarte dieren kruipen traag over het pad; een vrouwtje loopt naar het water.",
      "Groot, tot 20 cm, met opvallende gifklieren achter de ogen en grote gele vlekken."
    ] },
    { bron:"RAVON, soortpagina vuursalamander", sl:{ i:2, t:"Larven worden afgezet in heldere, zuurstofrijke bronbeken. Beekvissen zoals forel en rivierdonderpad eten ze." }, wn:[
      "Zuid-Limburg, mei.",
      "Een vochtig loofbos op kalkgrond in een beekdal.",
      "Een heldere, zuurstofrijke bronbeek die uitkomt in een beek met forellen.",
      "In het bovenste stuk bruinzwarte larven met lichte vlekken bij de pootaanzet; verder stroomafwaarts, waar de vissen zitten, zijn er geen meer.",
      "Een volwassen dier onder een stam: gedrongen, zwart met gele vlekken."
    ] },
    { bron:"RAVON, soortpagina vuursalamander", sl:{ i:3, t:"Een deel van de larven wordt in de herfst of winter geboren, en die overwinteren vaak in het water. Bij de geboorte zijn ze 2,5 tot 3 cm." }, wn:[
      "Zuid-Limburg, december. Een opvallend zachte dag.",
      "Een hellingbos met bronnen en een koele, vochtige bodem.",
      "Een kleine, heldere bronpoel in het bos.",
      "Op de bodem liggen een paar larven van 2,5 à 3 cm, net geboren; ze zullen de winter in het water doorbrengen.",
      "Larven met lichte vlekjes waar de poten aan het lijf zitten."
    ] }
  ] },
{ id:"gewone-pad", no:309, g:"A", n:"Gewone pad", s:"Bufo bufo", r:"BAL", l:10, zz:"A", twin:null,
  h:["BOS","HALF","BEB"], a:["NACHT"], v:["ONG"], b:["GROND"], w:["SLAAP"],
  x:"rugstreeppad",
  t:"De rugstreeppad heeft een gele rugstreep en korte achterpoten, rent in plaats van te springen, legt eisnoeren met één of twee rijen eitjes in ondiepe plassen zonder vis, en roept luid ratelend.",
  cs:[
    { sl:{ i:4, t:"Een koperkleurig oog met horizontale pupil en een droge, wrattige huid. In het voorjaar trekken ze massaal naar het water." }, bron:"RAVON, soortpagina gewone pad", wn:[
      "Gelderland, maart.",
      "Een bos met een weg erdoor en een vijver aan de overkant.",
      "Een diepe vijver met vis.",
      "Lange eisnoeren om waterplanten; langs de weg schermen met emmers.",
      "Een koperkleurig oog met horizontale pupil."
    ] },
    { bron:"RAVON, soortpagina gewone pad", sl:{ i:4, t:"Een wrattige huid met grote oorklieren en een oranjebruin oog, zonder rugstreep. Hij loopt meer dan dat hij springt." }, wn:[
      "Amsterdam, augustus. Een warme avond.",
      "Een stadstuin met een schuurtje en een kelder.",
      "Een vochtige kelder waar een kelderraam altijd op een kier staat.",
      "Een groot, traag dier zit elke avond onder de buitenlamp en vangt slakken en kevers.",
      "Een droge, wrattige huid, grote schuine oorklieren en een oranjebruin oog."
    ] },
    { bron:"RAVON, soortpagina gewone pad", sl:{ i:3, t:"Larven en volwassen dieren scheiden gifstoffen af via de huid, zodat vijanden ze vaak mijden. Daardoor verdraagt hij veel vis." }, wn:[
      "Noord-Holland, mei.",
      "Een stadspark met een grote vijver.",
      "Een vijver vol vissen, met riet langs de kant.",
      "Duizenden volledig zwarte larven zwemmen dicht bij elkaar in een school langs de oever; de vissen laten ze met rust.",
      "Bij de volwassen dieren: oranje ogen en een droge, wrattige huid."
    ] },
    { bron:"RAVON, soortpagina gewone pad", sl:{ i:3, t:"Het mannetje klemt zich met zijn dikke voorpoten vast op het grotere vrouwtje. De roep is een zacht, hoog getril: 'orrrt… orrt'." }, wn:[
      "Overijssel, begin april. Een vochtige avond.",
      "Een landgoed met lanen, bos en een grote vijver.",
      "De ondiepe oever van de vijver, tussen takken en waterplanten.",
      "Een groot dier zwemt met een kleiner exemplaar stevig op de rug geklemd; om hen heen klinkt een zacht, hoog getril: 'orrrt… orrt'.",
      "Het kleinere mannetje heeft dikke voorpoten; beide hebben oranje ogen en een droge, wrattige huid."
    ] }
  ] },
{ id:"bruine-kikker", no:312, g:"A", n:"Bruine kikker", s:"Rana temporaria", r:"BAL", l:8, zz:"A", twin:null,
  h:["HALF","BOS","STIL"], a:["NACHT","DAG"], v:["ONG"], b:["GROND","WATER"], w:["SLAAP"],
  x:"heikikker",
  t:"De heikikker heeft een spitse snuit en een grote, harde knobbel aan de achterpoot, leeft in zure, voedselarme wateren, en de mannetjes kleuren in de paartijd blauw.",
  cs:[
    { sl:{ i:4, t:"Een stompe snuit en een kleine, zachte knobbel aan de achterpoot. Hij legt als een van de eersten eiklompen, al in februari." }, bron:"RAVON, soortpagina bruine kikker; RAVON, natuurbericht Landelijke Kikkerdriltelling 2026", wn:[
      "Utrecht, februari.",
      "Weilanden met slootjes, en tuinen.",
      "Ondiep, stilstaand water met ijs langs de randen.",
      "Grote eiklompen, de eerste van het jaar; onder water een zacht gegrom.",
      "Een stompe snuit en een kleine, zachte knobbel aan de achterpoot."
    ] },
    { bron:"RAVON, soortpagina bruine kikker", sl:{ i:4, t:"Een stompe snuit en een donkere vlek achter het oog. De heikikker heeft een spitse snuit." }, wn:[
      "Overijssel, september. Een vochtige ochtend.",
      "Een hooiland met sloten en houtwallen.",
      "Hoog gras langs de slootkant, nat van de dauw.",
      "Overal springen jonge diertjes van dit jaar door het gras weg, ver van het water.",
      "Bruin, met een stompe snuit en een donkere vlek achter het oog."
    ] },
    { bron:"RAVON, soortpagina bruine kikker", sl:{ i:3, t:"Een deel overwintert in het water. Op zonnige winterdagen komen ze soms even boven, en dan zijn ze een makkelijke prooi voor reigers." }, wn:[
      "Gelderland, januari. Een zonnige winterdag.",
      "Een bosrand met een vijver en natte weilanden.",
      "Een zonnige oever met dood blad, vlak bij de vijver.",
      "Een dier dat midden in de winter even boven is gekomen, zit traag op de oever; een reiger loert al.",
      "Een stompe snuit, een donkere, driehoekige vlek achter het oog en een kleine, zachte knobbel aan de achtervoet."
    ] },
    { bron:"RAVON, soortpagina bruine kikker", sl:{ i:1, t:"Hij leeft op alle grondsoorten, ook op zware klei, en kiest kleine, smalle wateren. Vennen en groot open water mijdt hij." }, wn:[
      "Zuid-Holland, maart. Een zachte avond.",
      "Een polder op zware klei met smalle sloten en een erf met struiken.",
      "Een ondiep slootje dat snel opwarmt, vlak bij een rij knotwilgen.",
      "Een mannetje met een blauwige zweem op de voorkant en een grijsblauwe keel klemt zich vast aan een vrouwtje; op het water drijven tientallen eiklompen bij elkaar.",
      "Een stompe snuit, een donkere vlek achter het oog en rugplooien die bij de voorpoten dicht bij elkaar lopen."
    ] }
  ] },
{ id:"kleine-watersalamander", no:304, g:"A", n:"Kleine watersalamander", s:"Lissotriton vulgaris", r:"BAL", l:9, zz:"A", twin:null,
  h:["STIL","HALF"], a:["NACHT"], v:["ONG"], b:["WATER","GROND"], w:["SLAAP"],
  x:"kamsalamander",
  t:"De kamsalamander is groter (±15 cm), heeft een wrattige, donkere huid en een getande kam die bij de staartwortel onderbroken is.",
  cs:[
    { sl:{ i:4, t:"Een gestippelde keel. Bij de vinpootsalamander is de keel ongevlekt." }, bron:null, wn:[
      "Haarlem, april.",
      "Tuinen in een woonwijk.",
      "Een tuinvijver zonder vis, met waterplanten.",
      "Dubbelgevouwen blaadjes met eitjes; een mannetje met een golvende kam.",
      "Een gestippelde keel."
    ] },
    { bron:"RAVON, soortpagina kleine watersalamander", sl:{ i:4, t:"Stippen op buik én keel. Op het land heeft hij een droge, fluweelachtige huid." }, wn:[
      "Gelderland, oktober. Een vochtige dag.",
      "Een tuin met een vijver, een heg en bloembedden.",
      "Onder een stoeptegel in het gras, een eind van de vijver.",
      "Een klein dier met een droge, fluweelachtige bruine huid ligt opgerold onder de tegel.",
      "Een oranje buik met kleine zwarte stippen, ook op de keel."
    ] },
    { bron:"RAVON, soortpagina kleine watersalamander", sl:{ i:3, t:"Het vrouwtje zet haar eitjes een voor een af op waterplanten; de voortplanting piekt in april en begin mei." }, wn:[
      "Utrecht, april. Een zachte avond.",
      "Een woonwijk met sloten en groenstroken.",
      "Een ondiepe, niet te grote vijver met wat ondergedoken planten.",
      "Een mannetje met een golvende rugrand wappert met zijn staart voor een vrouwtje; even later vouwt zij een blaadje om één eitje.",
      "Grijsbruin van boven, oranje van onderen met zwarte stippen, en een zilverige band tussen flank en buik."
    ] },
    { bron:"RAVON, soortpagina kleine watersalamander", sl:{ i:3, t:"Hij overwintert op het land en trekt in het voorjaar naar het water. Op het land zijn mannetjes en vrouwtjes egaal bruin." }, wn:[
      "Noord-Brabant, eind maart. Een zachte, regenachtige nacht.",
      "Een dorpsrand met tuinen, een sloot en een bosje.",
      "Een stoep langs een weg tussen het bosje en de sloot.",
      "In het licht van een zaklamp kruipen tientallen slanke, egaal bruine dieren met een droge huid de weg over, op weg naar het water.",
      "Eenmaal in het water: een gele tot oranje onderkant met donkere stippen, ook op de keel."
    ] }
  ] },
{ id:"alpenwatersalamander", no:303, g:"A", n:"Alpenwatersalamander", s:"Ichthyosaura alpestris", r:"BAL", l:10, zz:"MA", twin:null,
  h:["BOS","STIL"], a:["NACHT"], v:["ONG"], b:["WATER","GROND"], w:["SLAAP"],
  x:"vinpootsalamander",
  t:"De vinpootsalamander is kleiner, heeft een lichte, ongevlekte keel en een lichtgeel tot oranje streepje op de buik; mannetjes hebben donkere zwemvliezen en een draadje aan de staartpunt.",
  cs:[
    { sl:{ i:4, t:"Een volledig oranje buik zonder vlekken. Het mannetje heeft in het voorjaar blauwe flanken." }, bron:"RAVON, soortpagina alpenwatersalamander", wn:[
      "Veluwe, april.",
      "Loofbos op de hogere zandgronden.",
      "Een koele, schaduwrijke bospoel zonder vis.",
      "Een mannetje met blauwe flanken; de dieren overwinteren in de bosbodem.",
      "Een oranje buik zonder vlekken."
    ] },
    { bron:"RAVON, soortpagina alpenwatersalamander", sl:{ i:4, t:"Een egaal oranje buik zonder een enkele vlek. Hij leeft in koele, beschaduwde bospoelen." }, wn:[
      "Achterhoek, mei. Een milde nacht.",
      "Een landgoedbos met eiken en beuken.",
      "Een kleine, beschaduwde poel tussen de beuken, met bladeren op de bodem.",
      "In het licht van een zaklamp vrouwtjes met een grijsblauw gemarmerde rug en mannetjes met een lage, gestippelde kam.",
      "Een egaal oranje buik."
    ] },
    { bron:"RAVON, soortpagina alpenwatersalamander", sl:{ i:3, t:"Hij trekt al vanaf januari naar het water, met een piek begin maart; het voortplantingswater mag niet te visrijk zijn." }, wn:[
      "Zuid-Limburg, februari. Een koude, heldere dag.",
      "Een dorp in het heuvelland, met tuinen, heggen en een stuk loofbos.",
      "Een kleine, koude vijver zonder vis in een tuin aan de bosrand.",
      "Al zo vroeg in het jaar zwemmen er volwassen dieren rond; de eerste waren er in januari al.",
      "Een vrouwtje: grijsgroen en gemarmerd van boven, van onderen egaal fel oranje."
    ] },
    { bron:"RAVON, soortpagina alpenwatersalamander", sl:{ i:3, t:"Zonder waterplanten plakt hij zijn grijze eitjes tussen gevallen bladeren op de bodem." }, wn:[
      "Noord-Brabant, mei.",
      "Een oud landgoed met een beukenlaan en hakhout op lemige grond.",
      "Een diep beschaduwde poel zonder waterplanten, met een laag gevallen blad op de bodem.",
      "Tussen dubbelgevouwen dode bladeren op de bodem zitten grijze eitjes vastgeplakt.",
      "Een mannetje: donkerblauw, met een zwart-wit geblokte rugkam en een band zwarte stippen op de flanken."
    ] }
  ] },
{ id:"vinpootsalamander", no:305, g:"A", n:"Vinpootsalamander", s:"Lissotriton helveticus", r:"BAL", l:8, zz:"Z", twin:null,
  h:["HEI","BOS","STIL"], a:["NACHT"], v:["ONG"], b:["WATER","GROND"], w:["SLAAP"],
  x:"kleine-watersalamander",
  t:"De kleine watersalamander heeft een gestippelde keel; het mannetje heeft een hoge, golvende kam in plaats van een draadje aan de staart.",
  cs:[
    { sl:{ i:3, t:"Het mannetje heeft donkere achterpoten en een draadje aan de staartpunt." }, bron:"RAVON, soortpagina vinpootsalamander; RAVON, atlastekst vinpootsalamander", wn:[
      "De Kempen, april.",
      "Heide en bos op zandgrond.",
      "Een zuur, voedselarm ven met veenmos.",
      "Mannetjes met donkere achterpoten en een draadje aan de staartpunt.",
      "Een lichte, ongevlekte keel."
    ] },
    { bron:"RAVON, soortpagina vinpootsalamander", sl:{ i:3, t:"Het mannetje heeft zwemvliezen tussen de tenen van de achterpoten. Daar komt zijn naam vandaan." }, wn:[
      "Midden-Limburg, mei. Een zonnige middag.",
      "Een heideven omringd door bos.",
      "Ondiep, helder water met veenmos aan de oever.",
      "Mannetjes met zwemvliezen tussen de tenen van de achterpoten en een lage, rechte rugkam.",
      "Klein, met een bleke, ongevlekte keel."
    ] },
    { bron:"RAVON, soortpagina vinpootsalamander", sl:{ i:2, t:"In het Zuid-Limburgse heuvelland plant hij zich voort in bronpoelen, drinkpoelen en kleine, langzaam stromende beekjes." }, wn:[
      "Zuid-Limburg, mei.",
      "Een heuvellandschap met weilanden en hellingbos.",
      "Een drinkpoel voor vee die wordt gevoed door een bron.",
      "Een vrouwtje maakt met haar achterpoten een eitje vast aan een ondergedoken blaadje.",
      "Lichtbruin tot olijf van boven, met een lichte buik met een oranje tot gele streep over het midden en een ongevlekte keel."
    ] },
    { bron:"RAVON, soortpagina vinpootsalamander", sl:{ i:3, t:"Een groot deel van de populatie blijft na de voortplanting in het water en overwintert daar." }, wn:[
      "West-Brabant, november.",
      "Een heideterrein met een paar bospoelen.",
      "Een zwak zure, permanente bospoel.",
      "Ook nu de winter nadert, zwemmen er nog volwassen dieren rond; ze zijn het water na het voorjaar niet uit geweest.",
      "Klein, hooguit 9 cm, met een ongevlekte keel."
    ] }
  ] },
{ id:"poelkikker", no:314, g:"A", n:"Poelkikker", s:"Pelophylax lessonae", r:"HR", l:6, zz:"MA", twin:"middelste-groene-kikker",
  h:["STIL","HEI"], a:["DAG"], v:["ONG"], b:["WATER"], w:["SLAAP"],
  x:"meerkikker",
  t:"De meerkikker is veel groter, heeft grijze kwaakblazen en een kleine knobbel aan de achterpoot, en overwintert in het water.",
  cs:[
    { sl:{ i:4, t:"Een grote, harde, halvemaanvormige knobbel aan de achterpoot en witte kwaakblazen." }, bron:"RAVON, soortpagina poelkikker", wn:[
      "Veluwe, mei.",
      "Heide en bos op voedselarme zandgrond.",
      "Een voedselarm ven met een zonnige oever.",
      "Een luid, snorrend koor met witte kwaakblazen; ’s winters niet in het water.",
      "Een grote, halvemaanvormige knobbel aan de achterpoot."
    ] },
    { bron:"RAVON, soortpagina poelkikker", sl:{ i:3, t:"Hij overwintert op het land, soms ver van het water. De meerkikker overwintert juist in het water." }, wn:[
      "Drenthe, november. Een koude dag.",
      "Een bosrand naast een hoogveenrestant.",
      "Onder een rottende boomstronk, honderden meters van het water.",
      "Een klein, groen dier in winterrust, ver van het water.",
      "Klein en groen, met korte achterpoten en een grote, harde hielknobbel."
    ] },
    { bron:"RAVON, soortpagina poelkikker", sl:{ i:3, t:"In de paartijd kleuren de mannetjes ongevlekt geelgroen met een gouden iris. Vaak moet je hem vangen om zeker te zijn." }, wn:[
      "Achterhoek, eind mei. Een warme avond.",
      "Een heideterrein met berken rond een paar vennetjes.",
      "Een onbeschaduwde oever met veel waterplanten, in schoon, voedselarm water.",
      "Een gevangen mannetje is ongevlekt geelgroen en heeft een goudkleurige iris.",
      "Korte achterpoten en een grote, harde, symmetrische graafknobbel in de vorm van een halve maan."
    ] },
    { bron:"RAVON, soortpagina poelkikker; RAVON, natuurbericht beekdalgraslanden", sl:{ i:2, t:"Opwellend grondwater houdt het water ondiep en op een constant peil, net genoeg om larven groot te laten worden. Van ei tot jonge kikker duurt 2 tot 4 maanden." }, wn:[
      "Noord-Brabant, eind augustus.",
      "Een beekdal met schraal hooiland.",
      "Een ondiep, plantenrijk watertje dat gevoed wordt door opwellend grondwater, zodat het het hele jaar op peil blijft.",
      "Tientallen piepkleine, net veranderde diertjes van 2 à 3 cm springen vanaf de oever het gras in; in het water zwemmen nog een paar grote larven.",
      "Het volwassen dier aan de rand is klein en grasgroen, met een lichte streep over het midden van de rug en een witte, hooguit zwak gevlekte buik."
    ] }
  ] },
{ id:"meerkikker", no:316, g:"A", n:"Meerkikker", s:"Pelophylax ridibundus", r:"BAL", l:9, zz:"MA", twin:null,
  h:["STIL","STROOM"], a:["DAG"], v:["ONG","GEW"], b:["WATER"], w:["SLAAP"],
  x:"poelkikker",
  t:"De poelkikker is kleiner, heeft witte kwaakblazen en een grote, halvemaanvormige knobbel aan de achterpoot, en overwintert op het land.",
  cs:[
    { sl:{ i:3, t:"Grijze kwaakblazen en een luid geratel. Bij de poelkikker zijn de kwaakblazen wit." }, bron:"RAVON, soortpagina meerkikker", wn:[
      "Zuid-Holland, juni.",
      "Een polder met brede vaarten en kanalen die het water afvoeren.",
      "Groot, open en voedselrijk water.",
      "Een luid geratel met grijze kwaakblazen; ’s winters op de bodem van het water.",
      "Groot, met een kleine knobbel aan de achterpoot."
    ] },
    { bron:"RAVON, soortpagina meerkikker", sl:{ i:4, t:"Groot en olijfgroen met een kleine hielknobbel. Hij eet ook kleinere kikkers." }, wn:[
      "Bij Den Bosch, augustus. Een hete middag.",
      "Een uiterwaard met grote plassen en rietkragen.",
      "Een brede oever met veel kroos.",
      "Grote, groene dieren zonnen op de oever en eten ook kleinere soortgenoten.",
      "Groot, olijfgroen tot bruin, met een kleine hielknobbel en lange achterpoten."
    ] },
    { bron:"RAVON, soortpagina meerkikker", sl:{ i:3, t:"Hij overwintert vanaf begin oktober bijna altijd in het water, vooral in langzaam stromend water." }, wn:[
      "Friesland, half oktober. Een frisse dag.",
      "Een veenpolder met brede, langzaam stromende vaarten.",
      "De modderige bodem van een vaart, vlak onder de oever.",
      "Bij het opschonen van de oever komen grote, trage dieren uit de bodem van het water: ze zijn al in winterrust.",
      "Groot, met donkergrijze kwaakblazen en een lage, scheve graafknobbel van een kwart tot 40% van de teen."
    ] },
    { bron:"RAVON, soortpagina meerkikker", sl:{ i:1, t:"Hij leeft vooral in het westen en noorden van het land, in laagveen en op zeeklei, in brede, rijk begroeide wateren." }, wn:[
      "Noord-Holland, begin september.",
      "Een polder op zeeklei met brede sloten.",
      "Een onbeschaduwde slootkant met veel oeverplanten.",
      "Tientallen piepkleine groene diertjes van 2 à 3 cm springen voor je uit de sloot in; die zijn nog niet op soort te brengen.",
      "Een volwassen dier op de kant: groot, met lange achterpoten, dicht bij elkaar staande ogen en een witte buik vol donkere vlekken."
    ] }
  ] },
{ id:"grote-modderkruiper", no:403, g:"F", n:"Grote modderkruiper", s:"Misgurnus fossilis", r:"BAL", l:25, zz:"MA", twin:null,
  h:["STIL","MOER"], a:["NACHT","SCHEMER"], v:["ONG"], b:["WATER"], w:["ACT"],
  x:"kleine-modderkruiper",
  t:"De kleine modderkruiper heeft zes korte baarddraden en een rij donkere vlekken langs de flank, en leeft op zandige bodems in helder water. Hij valt niet onder de soortenbescherming.",
  cs:[
    { sl:{ i:4, t:"Tien baarddraden rond de bek. De kleine modderkruiper heeft er zes." }, bron:"RAVON, soortpagina grote modderkruiper", wn:[
      "Zuid-Holland, juni. Een veenpolder.",
      "Kleine slootjes met krabbescheer en veel waterplanten.",
      "Een dikke laag organische modder en ’s zomers bijna geen zuurstof.",
      "Een positief eDNA-monster; diep in de modder kronkelt iets langgerekts.",
      "Tien baarddraden."
    ] },
    { bron:"RAVON, soortpagina grote modderkruiper", sl:{ i:3, t:"Hij hapt lucht en ademt ook via zijn darm, waardoor hij zuurstofloze modder overleeft. Opgepakt piept hij." }, wn:[
      "Noordwest-Overijssel, september. Een zachte nazomerdag.",
      "Een veenweidepolder met smalle, verlandende sloten.",
      "Een hoop bagger die het waterschap bij het jaarlijkse schonen net met de maaikorf op de kant heeft gelegd.",
      "In de bagger spartelt iets langgerekts dat een zacht piepend geluid maakt; het hapt lucht als het weer in het water ligt.",
      "Tot 30 cm, geelbruin met donkere lengtestrepen."
    ] },
    { bron:"RAVON, soortpagina grote modderkruiper; RAVON, Schubben & Slijm", sl:{ i:2, t:"Hij paait van april tot juni in ondiep, warm, plantenrijk water, ook in ondergelopen grasland. Daar groeien de jongen op." }, wn:[
      "Uiterwaarden van de IJssel, mei.",
      "Oude rivierarmen en graslanden die in het voorjaar lang onder water staan.",
      "Ondiep, warm water boven ondergelopen gras en oeverplanten.",
      "In het schepnet tientallen diertjes van nog geen 2 cm, die al op de volwassen dieren lijken.",
      "Een volwassen exemplaar heeft tien baarddraden: vier boven, vier onder en twee in de mondhoeken."
    ] },
    { bron:"RAVON, soortpagina grote modderkruiper; RAVON, tijdschrift RAVON 101", sl:{ i:3, t:"Overdag verschuilt hij zich; 's nachts zoekt hij voedsel, zoals wormen en muggenlarven, dat hij vindt met zijn baarddraden." }, wn:[
      "Gelderse Vallei, juli. Laat op de avond.",
      "Een hooilandgebied met kleine, oude slootjes.",
      "Een ondiep slootje vol waterplanten, met een dikke laag modder op de bodem.",
      "In het licht van een zaklamp zoekt iets langgerekts de bodem af, tastend met draadjes rond de bek; overdag zag je er niets van.",
      "Rug roodbruin, flanken geeloranje met donkere vlekken; de koptekening is bij elk dier anders."
    ] }
  ] },
{ id:"beekprik", no:401, g:"F", n:"Beekprik", s:"Lampetra planeri", r:"BAL", l:14, zz:"Z", twin:null,
  h:["STROOM"], a:["NACHT"], v:["PLANT"], b:["WATER"], w:["ACT"],
  x:"rivierprik",
  t:"De rivierprik trekt naar zee, wordt veel groter (±30–40 cm) en paait als volwassen dier in grotere rivieren. Hij valt niet onder de soortenbescherming van de Omgevingswet.",
  cs:[
    { sl:{ i:1, t:"Hij leeft zijn hele leven in kleine, koude beken. De rivierprik trekt naar zee." }, bron:"RAVON, soortpagina beekprik", wn:[
      "Veluwe, april.",
      "Een koude, gegraven bronbeek onder een bladerdak.",
      "Grindbanken afgewisseld met slibrijke plekken.",
      "Kleine kuiltjes in het grind; in het slib blinde, wormachtige larven.",
      "Geen kaken, maar een zuigmond."
    ] },
    { bron:"RAVON, soortpagina beekprik", sl:{ i:4, t:"Zeven kieuwopeningen op een rij achter het oog en een zuigmond zonder kaken. Volwassen dieren eten niet meer." }, wn:[
      "Twente, september. Een koele, heldere dag.",
      "Een kleine laaglandbeek met houtige oevers en bladpakketten.",
      "Een slibbank in de binnenbocht van een meander.",
      "In het gezeefde slib dunne, slijmerige larfjes, en een paar zilverige dieren die net van larve naar volwassen veranderen.",
      "Zo'n 15 cm, aalvormig, met zeven kieuwopeningen achter het oog."
    ] },
    { bron:"RAVON, soortpagina beekprik", sl:{ i:3, t:"Met hun zuigmond ruimen ze steentjes weg tot er een kuil in het grind ontstaat. Tijdens de paai slingert het mannetje zich om het vrouwtje." }, wn:[
      "Noord-Brabant, april. Een heldere, koele ochtend.",
      "Een kronkelende, herstelde waterloop door een bosgebied.",
      "Een ondiepe stroomversnelling met fijn grind.",
      "Een paar slangachtige dieren slepen steentjes weg met hun mond; één zuigt zich vast aan een steen terwijl een ander zich om haar heen draait.",
      "Zilverig tot lichtgeel, zo'n 15 cm, met zeven kieuwopeningen achter het oog en een ronde zuigbek met stompe tandjes."
    ] },
    { bron:"RAVON, soortpagina beekprik", sl:{ i:4, t:"Blinde larven met een spleetvormige bek en zonder pigmentvlekjes op de staart. Larven van de zeeprik hebben wel zwarte vlekjes op de staart." }, wn:[
      "Gelderland, september.",
      "Een smalle, matig stromende waterloop door landgoedbos en weiland.",
      "Een slibbank in de luwte van een bocht, vol fijn organisch materiaal.",
      "Bij onderhoud schept een kraan de slibbank op de kant; in het slib kronkelen blinde, lichtbruine larfjes.",
      "De larfjes hebben een spleetvormige bek en geen zwarte pigmentvlekjes op de staart."
    ] }
  ] },
{ id:"kwabaal", no:407, g:"F", n:"Kwabaal", s:"Lota lota", r:"BAL", l:70, zz:"Z", twin:null,
  h:["STROOM","STIL"], a:["NACHT"], v:["VIS","ONG"], b:["WATER"], w:["ACT"],
  x:"aal",
  t:"De aal heeft geen baarddraad en geen afzonderlijke rugvinnen: rug-, staart- en aarsvin lopen in één zoom door.",
  cs:[
    { sl:{ i:3, t:"Hij paait in de koudste weken van de winter, soms zelfs onder het ijs. Daarin verschilt hij van veel andere zoetwatervissen." }, bron:"RAVON, soortpagina kwabaal", wn:[
      "IJssel, januari.",
      "Uiterwaarden met oude, afgesneden rivierarmen en rustige vakken tussen de kribben.",
      "IJskoud, helder water; in het voorjaar ondergelopen graslanden.",
      "Overdag verscholen onder stenen; paai juist in de koudste weken.",
      "Eén baarddraad aan de kin."
    ] },
    { bron:"RAVON, soortpagina kwabaal", sl:{ i:4, t:"Eén baarddraad aan de kin en een lange tweede rugvin. Hij is de enige kabeljauwachtige in zoet water." }, wn:[
      "Noord-Brabant, april. Een zonnige dag na een natte winter.",
      "Een beekdal met hooilanden die in de winter onderlopen.",
      "Ondiep, met gras begroeid water dat langzaam wegzakt.",
      "Tussen het ondergelopen gras zwemmen piepkleine, donkere jongen.",
      "Een langgerekte vis met een lange tweede rugvin en één baarddraad aan de kin."
    ] },
    { bron:"RAVON, soortpagina kwabaal", sl:{ i:3, t:"Hij paait van januari tot maart bij een watertemperatuur rond 4 °C, in groepen: een paar vrouwtjes, omringd door tientallen mannetjes." }, wn:[
      "Overijssel, februari. Een koude, grijze dag.",
      "Een rivierdelta met zijstromen en ondergelopen uiterwaarden.",
      "Een zijstroom met weinig stroming en een grindbodem; het water is ijskoud.",
      "In het donker draaien een paar grote dieren rond, omringd door tientallen kleinere.",
      "Langgerekt, groenbruin gemarmerd, met een platte, brede kop, twee rugvinnen en één lange baarddraad midden onder de kin."
    ] },
    { bron:"RAVON, soortpagina kwabaal", sl:{ i:3, t:"Overdag ligt hij stil in een holte van de oever of tussen stenen; pas in het donker wordt hij actief." }, wn:[
      "Utrecht, juli. Een warme dag.",
      "Diepe plassen die ooit door veenwinning zijn ontstaan, met helder, koel water.",
      "Een stenige oever met holtes onder overhangende wortels.",
      "Een duiker ziet overdag een groot, gemarmerd dier roerloos in een holte onder de wortels liggen; pas 's nachts gaat het jagen.",
      "Eén lange baarddraad midden op de onderkaak; een meerval heeft er zes."
    ] }
  ] },
{ id:"elrits", no:404, g:"F", n:"Elrits", s:"Phoxinus phoxinus", r:"BAL", l:9, zz:"Z", twin:null,
  h:["STROOM"], a:["DAG"], v:["ONG"], b:["WATER"], w:["ACT"],
  x:"gestippelde-alver",
  t:"De gestippelde alver is hoger gebouwd en heeft een opvallende dubbele rij donkere stippen langs de zijlijn.",
  cs:[
    { sl:{ i:3, t:"In het voorjaar krijgen de mannetjes een felrode buik. Ze leven in scholen in helder, snelstromend water." }, bron:"RAVON, soortpagina elrits", wn:[
      "Limburg, mei.",
      "Een ondiepe, schaduwrijke beek.",
      "Helder, zuurstofrijk water over grind.",
      "Scholen kleine, slanke dieren; de mannetjes hebben een rode buik.",
      "Zeer fijne schubben en een donkere lengteband."
    ] },
    { bron:"RAVON, soortpagina elrits", sl:{ i:4, t:"Een rij donkere vlekken langs de flank en zeer fijne schubben. Bij gevaar schiet de hele school tegelijk weg." }, wn:[
      "Limburg, augustus. Een warme dag met laag water.",
      "Een beek met snelstromende stukken en zandige kommen.",
      "Een ondiep grindbed vlak onder een stuw.",
      "Tientallen kleine, slanke dieren staan bij de kant tegen de stroom in; bij verstoring schieten ze allemaal tegelijk weg.",
      "Klein, tot 12 cm, met een rij donkere vlekken langs de flank en een goudkleurige streep erboven."
    ] },
    { bron:"RAVON, soortpagina elrits", sl:{ i:2, t:"In de koude maanden zoekt hij de luwte op, dicht bij soortgenoten en weggekropen tussen stenen." }, wn:[
      "Zuid-Limburg, januari. Hoog, koud water.",
      "Een snelstromend riviertje in een dal met weilanden en hellingbos.",
      "Een luwe kom achter een grote steen, waar het water bijna stilstaat.",
      "Tussen de stenen schuilen tientallen kleine, slanke dieren dicht bij elkaar.",
      "Een donker olijfgroene rug, onregelmatige vlekken op de flanken, en de rugvin begint duidelijk achter de buikvinnen."
    ] },
    { bron:"RAVON, soortpagina elrits", sl:{ i:3, t:"In paaikleed jaagt het mannetje rivalen weg van zijn plekje; het vrouwtje verstopt er haar eitjes tussen de steentjes." }, wn:[
      "Midden-Limburg, mei.",
      "Een riviertje met grindbanken en een natuurlijke oever.",
      "Een ondiep, zuurstofrijk stuk boven schoon grind.",
      "Een mannetje met een rode buik, een groenige rug en diepzwarte vlekken op zijn zij verdedigt een plekje; een vrouwtje verstopt er haar eitjes tussen de steentjes.",
      "Klein en slank, tot 12 cm."
    ] }
  ] },
{ id:"beekdonderpad", no:408, g:"F", n:"Beekdonderpad", s:"Cottus rhenanus", r:"BAL", l:12, zz:"Z", twin:"rivierdonderpad",
  h:["STROOM"], a:["NACHT"], v:["ONG"], b:["WATER"], w:["ACT"],
  x:"rivierdonderpad",
  t:"De rivierdonderpad lijkt sterk op de beekdonderpad, maar leeft in grote rivieren, kanalen en meren, vaak tussen stortsteen. Hij valt niet onder de soortenbescherming van de Omgevingswet.",
  cs:[
    { sl:{ i:1, t:"Hij leeft in snelle, koude beken in het heuvelland. Het mannetje bewaakt de eitjes onder een platte steen." }, bron:"RAVON, soortpagina beekdonderpad", wn:[
      "Limburg, maart.",
      "Een snelstromende beek in het heuvelland.",
      "Een stenige bodem, stroomopwaarts van een stuw.",
      "Oranje eitjes onder een platte steen; iets hipt over de bodem.",
      "Een brede, platte kop en waaiervormige borstvinnen."
    ] },
    { bron:"RAVON, soortpagina beekdonderpad", sl:{ i:1, t:"Hij heeft geen zwemblaas en hipt in korte sprongetjes over de bodem van koude bovenlopen." }, wn:[
      "Zuid-Limburg, augustus. Een warme nacht.",
      "Een koude bovenloop in een hellingbos.",
      "Een stenige bodem met takken en wortels in de stroming.",
      "Met een zaklamp zie je iets dat roerloos op de bodem ligt en perfect opgaat in de stenen; het schiet in korte sprongetjes weg.",
      "Een plompe bodemvis zonder schubben, met een brede kop en grote, uitgespreide vinnen aan de zijkant."
    ] },
    { bron:"RAVON, soortpagina beekdonderpad", sl:{ i:4, t:"Tot 6 cm herken je hem aan zijn gladde flanken; de rivierdonderpad heeft ruwe stekeltjes op flanken en rug." }, wn:[
      "Achterhoek, juni. Een warme middag.",
      "Een snelstromende waterloop met een bodem van grind en stenen, vlak bij de Duitse grens.",
      "Ondiep, snelstromend water tussen boomwortels en stenen.",
      "In het schepnet een jong bodemdier van 5 cm, met een brede, platte kop en grote borstvinnen.",
      "De flanken en de rug zijn helemaal glad, zonder ruwe stekeltjes."
    ] },
    { bron:"RAVON, soortpagina beekdonderpad", sl:{ i:3, t:"Stuwen scheiden zijn leefgebied van dat van exotische grondels, die je herkent aan buikvinnen die tot een zuignap zijn vergroeid." }, wn:[
      "Zuid-Limburg, april.",
      "Een snelstromende waterloop in een dal in het heuvelland, met een stuw stroomafwaarts.",
      "Een grindbodem met losse stenen boven de stuw.",
      "Boven de stuw zit tussen de stenen een bodemdier met losse buikvinnen; onder de stuw vind je alleen soortgelijke dieren waarvan de buikvinnen tot een zuignap zijn vergroeid.",
      "Tot 12 cm, met een brede, afgeplatte kop, een grote bek en grote borstvinnen."
    ] }
  ] },
{ id:"gestippelde-alver", no:405, g:"F", n:"Gestippelde alver", s:"Alburnoides bipunctatus", r:"BAL", l:15, zz:"ZZ", twin:null,
  h:["STROOM"], a:["DAG"], v:["ONG"], b:["WATER"], w:["ACT"],
  x:"elrits",
  t:"De elrits is ronder en kleiner, heeft zeer fijne schubben en een donkere lengteband, maar geen dubbele stippenrij langs de zijlijn.",
  cs:[
    { sl:{ i:4, t:"Een zijlijn die aan weerszijden door een rij donkere stippen wordt begeleid." }, bron:null, wn:[
      "Limburg, juni.",
      "Een snelstromende beek.",
      "Grindbanken afgewisseld met diepere kuilen.",
      "Een school zilverachtige dieren van ±10 cm boven grind.",
      "Een dubbele rij stippen langs de zijlijn."
    ] },
    { bron:"RAVON, soortpagina gestippelde alver", sl:{ i:4, t:"Een zijlijn met aan beide kanten een rij donkere puntjes. In de paaitijd zoekt hij in kleine groepjes ondiepe grindbanken op." }, wn:[
      "Limburg, mei. Een zonnige ochtend.",
      "De Geul, waar ze door het heuvelland meandert.",
      "Ondiepe, snelstromende grindbanken.",
      "Kleine groepjes staan dicht opeen boven het grind; mannetjes hebben kleine witte knobbeltjes op de kop.",
      "Zilverig, met een zijlijn die aan weerszijden door een rij donkere puntjes wordt begeleid."
    ] },
    { bron:"RAVON, soortpagina gestippelde alver", sl:{ i:4, t:"De zijlijn buigt naar de buik toe en is bezet met zwarte vlekjes. Dat zie je bij geen andere karperachtige." }, wn:[
      "Zuid-Limburg, augustus. Een warme middag.",
      "Een snelstromend riviertje door het heuvelland, met weilanden en bomen langs de oever.",
      "Een zuurstofrijk stuk boven grind, onder overhangende takken.",
      "Een groepje slanke, zijdelings afgeplatte dieren hapt insecten weg die van de takken in het water vallen.",
      "Een zwart gevlekte zijlijn die naar beneden buigt."
    ] },
    { bron:"RAVON, soortpagina gestippelde alver", sl:{ i:1, t:"Vroeger leefde hij in de Grensmaas, de Jeker en de Roer. Nu zit hij vooral in de Geul, met af en toe een waarneming in de Grensmaas." }, wn:[
      "Zuid-Limburg, juni.",
      "Een grote grindrivier op de grens met België.",
      "Een snelstromende grindbank in de hoofdstroom.",
      "Bij een bemonstering met een net komt één zilverig, afgeplat dier van een centimeter of twaalf mee, tussen andere soorten.",
      "Een kleine bek aan het eind van de snuit en een zijlijn met zwarte vlekjes die naar beneden buigt."
    ] }
  ] },
{ id:"noordzeehouting", no:406, g:"F", n:"Noordzeehouting", s:"Coregonus oxyrinchus", r:"HR", l:40, zz:"Z", twin:null,
  h:["ZEE","STROOM","STIL"], a:["DAG"], v:["ONG"], b:["WATER"], w:["ACT"],
  x:"spiering",
  t:"De spiering is kleiner, heeft een grote bek met tanden en geen spitse, overhangende snuit, en ruikt naar komkommer.",
  cs:[
    { sl:{ i:4, t:"Een vetvin en een spitse snuit die over de bek hangt. Hij trekt vanuit zee de rivieren op om te paaien." }, bron:"RAVON, soortpagina noordzeehouting", wn:[
      "Afsluitdijk, november.",
      "De overgang van zout Waddenwater naar het zoete IJsselmeer.",
      "De spuisluizen, waar zoet water naar zee stroomt.",
      "Zilverachtige dieren verzamelen zich om naar zoet water te trekken.",
      "Een kleine vetvin en een spitse, overhangende snuit."
    ] },
    { bron:"RAVON, soortpagina noordzeehouting", sl:{ i:4, t:"Een zilverige trekvis met een vetvin en een overhangende snuit. De jongen zakken in de zomer af naar zee." }, wn:[
      "Haringvliet, juni. Een heldere zomerdag.",
      "Een groot zoetwaterbekken achter sluizen die op een kier staan.",
      "De sluisopening, waar zoet en zout water mengen.",
      "Jonge, zilverige dieren van een paar centimeter trekken met het spuiwater mee naar zee.",
      "Een zalmachtige met een vetvin en een spitse neus die over de bek steekt."
    ] },
    { bron:"RAVON, soortpagina noordzeehouting", sl:{ i:3, t:"Een zilverige vis met een vetvin en een spitse, blauwzwarte snuit. Een deel van de populatie groeit op in het IJsselmeer." }, wn:[
      "IJsselmeer, september. Een winderige dag.",
      "Een groot, open zoetwatermeer achter een dijk.",
      "Open water boven een zandige bodem, ver uit de kust.",
      "In het net van een visser zit een zilverig dier met een vetvin en een spitse, blauwzwarte snuit.",
      "Zo'n 45 cm, met een kleine kop en een onderstandige bek."
    ] },
    { bron:"RAVON, soortpagina noordzeehouting", sl:{ i:2, t:"In de late herfst zwemt hij de rivier op. Hij paait op een bodem van zand of grind, waar het water niet te hard stroomt." }, wn:[
      "Gelderland, december.",
      "Een grote rivier met kribben en zandige oevers.",
      "Een matig stromend stuk boven grind en zand.",
      "Bij een bemonstering 's nachts zwemmen volwassen, zilverige dieren met een vetvin boven het grind.",
      "Een spitse, blauwzwarte snuit en zilveren flanken."
    ] }
  ] },
{ id:"steenuil", no:519, g:"B", n:"Steenuil", s:"Athene noctua", r:"VRJ", l:22, zz:"MA", twin:null,
  h:["HALF","OPEN"], a:["SCHEMER","NACHT"], v:["ONG","GEW"], b:["BOOM","GEB"], w:["ACT"],
  x:"kerkuil",
  t:"Kerkuilbraakballen zijn groter, zwart en glanzend, en bevatten complete muizenschedels. Die van de steenuil zijn klein, grijs en zitten vol insectenresten.",
  cs:[
    { sl:{ i:3, t:"Een laag, fluitend 'kiew' in de schemering, op erven met hoogstammen en knotwilgen." }, bron:"Vogelbescherming, vogelgids steenuil", wn:[
      "Achterhoek, april.",
      "Kleinschalig agrarisch landschap met erven.",
      "Hoogstamboomgaarden, knotwilgen en kort begraasde weides.",
      "Kleine braakballen met keverschildjes; in de schemering een laag, fluitend ‘kiew’.",
      "Gele ogen in een platte kop."
    ] },
    { bron:"Vogelbescherming, vogelgids steenuil", sl:{ i:3, t:"Vanaf een lage uitkijkpost, zoals een weidepaal, speurt hij naar muizen, insecten en regenwormen." }, wn:[
      "Bij Den Bosch, juni. Een zachte avond.",
      "Een boerenerf met schuren en een weide met paarden.",
      "Een lange nestbuis in een oude perenboom.",
      "Bij de ingang zitten jongen die nog niet kunnen vliegen; een ouder loert vanaf een weidepaal naar regenwormen en nachtvlinders.",
      "Klein en gedrongen, bruin met witte vlekjes en gele ogen."
    ] },
    { bron:"Vogelbescherming, vogelgids steenuil", sl:{ i:3, t:"De jongen klimmen al uit het nest voordat ze kunnen vliegen. De ouders voeren ze daarna nog weken." }, wn:[
      "Midden-Limburg, half juni. Een zachte avond.",
      "Een kleinschalig landschap met hagen, weides en een oude hoogstamboomgaard.",
      "Een holte in een knotwilg langs een kort begraasde weide.",
      "Op de grond onder de wilg zitten drie donzige jongen die nog niet kunnen vliegen; een ouder brengt een nachtvlinder.",
      "Klein en gedrongen, bruin met witte druppelvlekken, felgele ogen en lichte 'wenkbrauwen'."
    ] },
    { bron:"Vogelbescherming, vogelgids steenuil", sl:{ i:3, t:"Op heldere dagen zit hij te zonnen, uit de wind en vlak bij zijn holte. Bij onraad rekt hij zich uit." }, wn:[
      "Achterhoek, februari. Een heldere, koude dag.",
      "Een boerenerf met een oude schuur en weilanden met paaltjes.",
      "De zonnige, beschutte zuidkant van de schuur, bij een gat onder de dakrand.",
      "Een klein, gedrongen dier zit roerloos in de zon naast het gat; als je dichterbij komt, rekt het zich lang uit.",
      "Bruin met witte vlekjes en felgele ogen; de achterkant van de kop lijkt op een gezicht."
    ] }
  ] },
{ id:"gierzwaluw", no:524, g:"B", n:"Gierzwaluw", s:"Apus apus", r:"VRJ", l:17, zz:"A", twin:null,
  h:["BEB"], a:["DAG"], v:["ONG"], b:["GEB"], w:["TREK"],
  x:"huiszwaluw",
  t:"De huiszwaluw heeft een witte stuit en buik, bouwt een zichtbaar modderkommetje onder de dakgoot en gaat wel op draden zitten.",
  cs:[
    { sl:{ i:3, t:"Gillende groepen scheren door de straten. Alleen om te broeden zit hij op een nest; verder leeft hij bijna helemaal in de lucht." }, bron:"Vogelbescherming, vogelgids gierzwaluw", wn:[
      "Haarlem, juni.",
      "Een binnenstad met oude bebouwing.",
      "Huizen van rond 1900 met pannendaken en gootlijsten.",
      "Gillende groepen scheren ’s avonds door de straten; aan de gevel is niets te zien.",
      "Sikkelvormige vleugels."
    ] },
    { bron:"Vogelbescherming, vogelgids gierzwaluw", sl:{ i:4, t:"Alle vier de tenen wijzen naar voren. Hij kan niet lopen en vanaf de grond nauwelijks opstijgen; hij slaapt zelfs in de lucht." }, wn:[
      "Den Bosch, eind juli. Een warme dag.",
      "Een nieuwbouwwijk met speciale neststenen in de gevels.",
      "Kleine invliegopeningen vlak onder de dakrand.",
      "Een volgroeid jong ligt op de stoep en komt niet van de grond; kort daarna vertrekt de hele kolonie naar Afrika.",
      "Donker, met korte pootjes waarvan alle vier de tenen naar voren wijzen."
    ] },
    { bron:"Vogelbescherming, vogelgids gierzwaluw", sl:{ i:3, t:"Hij nestelt in holtes onder dakpannen en goten. Na renovatie en isolatie zijn die vaak dicht." }, wn:[
      "Utrecht, begin mei.",
      "Een oude woonwijk met rijen huizen en pannendaken.",
      "Een rij huizen waarvan het dak in de winter is geïsoleerd en de gootlijsten zijn dichtgemaakt.",
      "Kort na aankomst vliegen donkere, snelle dieren telkens tegen de dichte dakrand aan, op zoek naar hun oude nestplek.",
      "Helemaal donker op een lichte keelvlek na, met sikkelvormige vleugels en heel korte pootjes."
    ] },
    { bron:"Vogelbescherming, vogelgids gierzwaluw", sl:{ i:3, t:"Hij broedt in mei en juni en legt maar twee of drie eieren. De jongen vliegen uit en trekken meestal snel weg." }, wn:[
      "Zwolle, juni. Een warme dag.",
      "Een binnenstad met oude gebouwen.",
      "Een holte onder de pannen van een oud pakhuis, waar een ecoloog een kijkje neemt.",
      "In de holte liggen twee eieren; boven de straat jagen groepjes met scherpe, hoge roepen achter elkaar aan.",
      "Een korte, spitse snavel, heel korte pootjes en lange, sikkelvormige vleugels."
    ] }
  ] },
{ id:"kerkuil", no:518, g:"B", n:"Kerkuil", s:"Tyto alba", r:"VRJ", l:34, zz:"MA", twin:null,
  h:["OPEN","HALF"], a:["NACHT"], v:["GEW"], b:["GEB"], w:["ACT"],
  x:"bosuil",
  t:"Bosuilbraakballen zijn grijs, dof en brokkelig. De bosuil roept het bekende bibberende ‘hoe-hoe’ en broedt vooral in boomholtes.",
  cs:[
    { sl:{ i:4, t:"Een witte, hartvormige sluier. Hij krijst in plaats van te roepen." }, bron:"Vogelbescherming, vogelgids kerkuil", wn:[
      "Friesland, augustus.",
      "Uitgestrekte graslanden met ruige slootkanten.",
      "Een boerderij met een rustige, open hooizolder.",
      "Grote, zwart glanzende braakballen met complete schedeltjes.",
      "Een hartvormige, witte sluier."
    ] },
    { bron:"Vogelbescherming, vogelgids kerkuil", sl:{ i:4, t:"Een witte hartvormige sluier. Hij vliegt traag en laag over het land of loert vanaf een paaltje. Een winter met veel sneeuw en vorst is zwaar voor hem." }, wn:[
      "Overijssel, februari. Al een week vorst en sneeuw.",
      "Een polder met lange, ruige wegbermen.",
      "Een laag paaltje langs een stille weg.",
      "In het donker zweeft iets lichts traag en laag over de berm; het krijst, in plaats van hoe-hoe te roepen.",
      "Een geelbruine, gespikkelde onderkant, lange poten en een witte, hartvormige sluier."
    ] },
    { bron:"Vogelbescherming, vogelgids kerkuil", sl:{ i:3, t:"Op het nest blaast en krijst hij. Heeft hij jongen te voeren, dan gaat hij al op pad voordat het echt donker is." }, wn:[
      "Betuwe, juli. Kort na zonsondergang.",
      "Een afwisselend landschap met grasland, akkers met kruidenrijke randen en een paar bosjes.",
      "Een schuur met een nestkast achter een gat in de topgevel.",
      "Uit de kast klinkt aanhoudend geblaas en gekrijs; nog vroeg in de schemering vertrekt er een volwassen dier om te jagen.",
      "Lange poten, een geelbruine, gespikkelde onderkant en een hartvormige gezichtssluier."
    ] },
    { bron:"Vogelbescherming, vogelgids kerkuil", sl:{ i:3, t:"In een goed muizenjaar kan hij in november nog jongen hebben. Die komen na elkaar uit het ei en verschillen dus in grootte." }, wn:[
      "Rivierengebied, november. Een zachte herfst.",
      "Wijde graslanden met dijken en ruige bermen, waar het dit jaar wemelt van de veldmuizen.",
      "Een nestkast in een stal, op een rustige, donkere plek.",
      "Bij een controle zitten in de kast nog vier donzige jongen, die niet allemaal even groot zijn.",
      "Een volwassen vogel vliegt de stal uit: een lichte onderkant, donkere ogen en een witte, hartvormige sluier."
    ] }
  ] },
{ id:"ooievaar", no:504, g:"B", n:"Ooievaar", s:"Ciconia ciconia", r:"VRJ", l:100, zz:"MA", twin:null,
  h:["OPEN","MOER"], a:["DAG"], v:["GEW","ONG"], b:["GEB"], w:["TREK","ACT"],
  x:"blauwe-reiger",
  t:"De blauwe reiger vliegt met ingetrokken nek, is grijs, en broedt in kolonies hoog in bomen.",
  cs:[
    { sl:{ i:3, t:"Hij heeft nauwelijks een stem en begroet zijn partner met snavelklepperen." }, bron:"Vogelbescherming, vogelgids ooievaar", wn:[
      "Bij Arnhem, april.",
      "Uiterwaarden met natte graslanden.",
      "Poelen, plas-dras en een boerderij met een hoge paal.",
      "Witte vegen op de paal; snavelklepperen.",
      "Rode snavel en rode poten."
    ] },
    { bron:"Vogelbescherming, vogelgids ooievaar", sl:{ i:4, t:"Hij vliegt met gestrekte hals. Een reiger trekt zijn hals in." }, wn:[
      "Gelderse Vallei, eind augustus. Een warme middag.",
      "Akkers en graslanden waar net is gemaaid.",
      "Een vers gemaaid grasland.",
      "Tientallen grote, witte dieren lopen achter de maaier en vangen muizen; daarna cirkelen ze omhoog en trekken naar het zuiden.",
      "Wit met zwarte slagpennen; vliegt met gestrekte hals."
    ] },
    { bron:"Vogelbescherming, vogelgids ooievaar", sl:{ i:3, t:"Minstens een vijfde van de Nederlandse ooievaars trekt niet weg en blijft hier in de winter." }, wn:[
      "Zuid-Holland, januari. Een koude, heldere ochtend.",
      "Een veenweidegebied met natte graslanden en sloten.",
      "Een nestplatform op een hoge paal bij een boerderij.",
      "Midden in de winter staan twee grote, zwart-witte dieren op het nest; een van hen gooit zijn kop in de nek en klappert met de snavel.",
      "Groot, wit met zwarte slagpennen, met een rode snavel en rode poten."
    ] },
    { bron:"Vogelbescherming, vogelgids ooievaar", sl:{ i:3, t:"Bij jonge vogels is de snavel nog flets en zijn de slagpennen bruin. Ze blijven 55 tot 60 dagen op het nest." }, wn:[
      "Overijssel, half juli. Een warme dag.",
      "Een uiterwaard met hooilanden en plas-dras.",
      "Een groot nest op een karrenwiel boven op een paal.",
      "Drie grote jongen staan op het nest; hun snavel is veel fletser dan die van de ouders, en hun slagpennen zijn bruin.",
      "In de vlucht een gestrekte hals, brede vleugels en poten die achter de staart uitsteken."
    ] }
  ] },
{ id:"ijsvogel", no:525, g:"B", n:"IJsvogel", s:"Alcedo atthis", r:"VR", l:17, zz:"MA", twin:null,
  h:["STROOM","STIL"], a:["DAG"], v:["VIS"], b:["HOL"], w:["ACT"],
  x:"oeverzwaluw",
  t:"Oeverzwaluwen graven in kolonie tientallen kleinere gaten bij elkaar, zonder vislucht of witte veeg uit de opening.",
  cs:[
    { sl:{ i:3, t:"Hij graaft een gang in een steile oeverwand. Het nest ruikt sterk naar vis." }, bron:"Vogelbescherming, vogelgids ijsvogel", wn:[
      "Twente, februari.",
      "Een meanderende, visrijke beek.",
      "Steile, kale oeverwanden en overhangende takken.",
      "Een rond gat in de oeverwand dat naar vis ruikt; een hoog ‘tiet’.",
      "Een lange dolksnavel op een kleine vogel."
    ] },
    { bron:"Vogelbescherming, vogelgids ijsvogel", sl:{ i:3, t:"Hij duikt loodrecht in het water en slaat de vis tegen een tak voordat hij hem doorslikt." }, wn:[
      "Bij Den Bosch, juni. Een zonnige ochtend.",
      "Een visvijver op een landgoed.",
      "Een dode tak die laag boven het water hangt.",
      "Iets kleins en fels stort zich loodrecht in het water, komt met een visje boven en slaat het tegen de tak.",
      "Fel blauw van boven en oranje van onder, met een lange snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids ijsvogel", sl:{ i:3, t:"Jonge dieren zwerven in augustus en september rond en komen dan ook op plekken waar ze niet broeden." }, wn:[
      "Terschelling, september. Een zonnige middag.",
      "Een duinvallei met een paar kleine plassen.",
      "Een paaltje in een heldere duinplas, laag boven het water.",
      "Een klein, plomp dier zit stil op het paaltje, houdt dan even stil boven het water en duikt; op het eiland broedt het niet.",
      "Blauw en oranje, met een witte keel en zijhals, een korte staart en een grote snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids ijsvogel", sl:{ i:3, t:"Hij graaft een tunnel van minstens een halve meter, ook in de wortelkluit van een omgewaaide boom." }, wn:[
      "Twente, maart. Een zachte ochtend.",
      "Een langzaam stromende beek met bochten en lemige oevers.",
      "De opstaande wortelkluit van een omgewaaide boom langs het water.",
      "Twee kleine dieren vliegen luid roepend over het water af en aan; uit een gaatje in de kluit valt los zand.",
      "Een vrouwtje: een oranjerode onderkant van de snavel; bij het mannetje is de snavel zwart."
    ] }
  ] },
{ id:"roek", no:534, g:"B", n:"Roek", s:"Corvus frugilegus", r:"VRJ", l:47, zz:"A", twin:null,
  h:["OPEN","BEB"], a:["DAG"], v:["ONG","PLANT"], b:["BOOM"], w:["ACT"],
  x:"zwarte-kraai",
  t:"De zwarte kraai heeft een volledig bevederde snavelbasis, broedt solitair en heeft geen ‘broekje’.",
  cs:[
    { sl:{ i:4, t:"Een kale, grijswitte snavelbasis. Ze broeden in kolonies met tientallen nesten bij elkaar." }, bron:"Vogelbescherming, vogelgids roek", wn:[
      "Drenthe, maart.",
      "Een dorpsrand met grasland en akkers.",
      "Een rij hoge populieren langs een weg.",
      "Tientallen takkennesten bij elkaar en een kakofonie van schorre roepen.",
      "Een kale, grijswitte snavelbasis."
    ] },
    { bron:"Sovon, soortpagina roek", sl:{ i:4, t:"Een kale, lichte snavelbasis en een 'broek' van losse veren. De zwarte kraai heeft een bevederde snavelbasis." }, wn:[
      "Groningen, november. Een grauwe dag.",
      "Een uitgestrekt akkerland.",
      "Een pas gescheurd grasland.",
      "Een groep van honderd zwarte dieren stapt stijf over het gras en steekt af en toe de snavel in de grond, op zoek naar larven.",
      "Zwart met paarse glans, een puntige snavel met een kale, lichte basis en een 'broek' van losse veren."
    ] },
    { bron:"Vogelbescherming, vogelgids roek", sl:{ i:3, t:"Grote kolonies vallen bij verstoring vaak uiteen over meerdere plekken. Nesten verplaatsen mag alleen met vergunning." }, wn:[
      "Oost-Brabant, maart.",
      "Een dorpskern met een kerkplein en tuinen.",
      "Hoge linden rond het kerkplein, waar vorig jaar een deel van de nesten met een vergunning is weggehaald.",
      "Nu zitten de slordige takkennesten in kleinere groepjes verspreid over drie plekken in het dorp; bewoners klagen over lawaai en poep op de auto's.",
      "Een kale, lichtgrijze snavelbasis, een steil voorhoofd en een relatief kleine kop."
    ] },
    { bron:"Vogelbescherming, vogelgids roek", sl:{ i:3, t:"Hij zoekt in groepen voedsel op akkers en eet ook ingezaaid graan, wat voor boeren schade kan opleveren." }, wn:[
      "Drenthe, april.",
      "Een open akkergebied met grasland.",
      "Een pas ingezaaide akker.",
      "Tientallen zwarte dieren lopen met een stijve gang over de akker en prikken het zaad weer uit de grond.",
      "Zwart, met een puntige snavel met kale, lichtgrijze basis; in de vlucht een waaiervormige staart."
    ] }
  ] },
{ id:"oeverzwaluw", no:541, g:"B", n:"Oeverzwaluw", s:"Riparia riparia", r:"VR", l:12, zz:"MA", twin:null,
  h:["STIL","STROOM","OPEN"], a:["DAG"], v:["ONG"], b:["HOL"], w:["TREK"],
  x:"ijsvogel",
  t:"Een ijsvogelhol is groter, ligt alleen, en ruikt sterk naar vis; uit de opening loopt vaak een witte veeg.",
  cs:[
    { sl:{ i:2, t:"Hij graaft zelf zijn nestgang in steile, kale zandwanden, in kolonies." }, bron:"Vogelbescherming, vogelgids oeverzwaluw", wn:[
      "Noord-Limburg, mei.",
      "Een zandwinning met een grote plas.",
      "Een steile, kale zandwand die door afgraving steeds verschuift.",
      "Tientallen gaten vlak onder de rand; kleine, snelle vliegers jagen laag boven het water.",
      "Een bruine borstband op een witte buik."
    ] },
    { bron:"Sovon, soortpagina oeverzwaluw", sl:{ i:4, t:"Een bruine borstband op een witte buik. Hij is de kleinste zwaluw van Nederland en slaapt in grote groepen in het riet." }, wn:[
      "Grens van Groningen en Friesland, augustus. Een windstille avond.",
      "Een groot rietland langs een meer.",
      "Dichte rietvelden ver van de oever.",
      "Duizenden kleine, bruine vliegers vallen bij zonsondergang in het riet in om te slapen.",
      "Klein, bruin van boven, wit van onder met een bruine borstband."
    ] },
    { bron:"Vogelbescherming, vogelgids oeverzwaluw", sl:{ i:3, t:"Hij broedt ook in zanddepots op bouwterreinen. Voordat hij zich vestigt, cirkelt een zwerm soms dagen rond de plek." }, wn:[
      "Flevoland, eind mei.",
      "Een bouwterrein voor een nieuwe woonwijk.",
      "Een hoge hoop zand met een steile, kale kant, die er sinds de winter ligt.",
      "Al dagen cirkelt een zwerm kleine, snelle dieren rond de zandhoop; nu graven de eerste gaatjes in de steile kant.",
      "Bruin van boven en wit van onder, met een bruine borstband en een licht gevorkte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids oeverzwaluw", sl:{ i:3, t:"Hij gebruikt kunstmatige nestwanden: verticaal, kaal, bij voorkeur op het noorden tot oosten en met een vrije aanvliegroute." }, wn:[
      "Gelderland, juli. Een warme dag.",
      "Een uiterwaard met een grote plas.",
      "Een verticale, kale wand van zand op het noordoosten, achter een hek, met vrij zicht over het water.",
      "Uit de gaatjes steken jongen hun kop; de ouders vliegen laag over het water af en aan, met een raspend geluid.",
      "Klein, bruin van boven, wit van onder met een bruine borstband en een donkere onderkant van de vleugels."
    ] }
  ] },
{ id:"slechtvalk", no:514, g:"B", n:"Slechtvalk", s:"Falco peregrinus", r:"VRJ", l:43, zz:"Z", twin:null,
  h:["BEB","ZEE"], a:["DAG"], v:["GEW"], b:["GEB"], w:["ACT"],
  x:"torenvalk",
  t:"De torenvalk is kleiner en roodbruin, bidt boven open terrein en jaagt op muizen in plaats van op vogels in de vlucht.",
  cs:[
    { sl:{ i:4, t:"Een brede, zwarte baardstreep. Hij broedt graag hoog op gebouwen en schoorstenen." }, bron:"Vogelbescherming, vogelgids slechtvalk", wn:[
      "Rotterdamse haven, maart.",
      "Industrie, met open water en slikken in de buurt.",
      "Hoge schoorstenen, koeltorens en masten.",
      "Plukresten van duiven en steltlopers op een richel; een steile duikvlucht.",
      "Een brede, zwarte baardstreep."
    ] },
    { bron:"Vogelbescherming, vogelgids slechtvalk", sl:{ i:3, t:"Hij stort zich in een duikvlucht van grote hoogte op zijn prooi. Hij is het snelste dier ter wereld." }, wn:[
      "Nijmegen, oktober. Een heldere dag.",
      "Een stad aan de rivier.",
      "Een nestbak hoog in een kerktoren.",
      "Iets stort zich vanaf grote hoogte op een duif; op de toren roept een paar luid naar elkaar.",
      "Blauwgrijze rug, dwarsgestreepte buik en een brede, zwarte baardstreep."
    ] },
    { bron:"Vogelbescherming, vogelgids slechtvalk", sl:{ i:3, t:"Hij bouwt zelf geen nest en broedt in open akkerland ook in oude kraaiennesten in hoogspanningsmasten." }, wn:[
      "Groningen, april.",
      "Open akkerland met een lange rij hoogspanningsmasten.",
      "Een oud kraaiennest hoog in een van de masten.",
      "Een fors, donkergrijs dier zit op het nest te broeden; de partner komt aanvliegen met een spreeuw.",
      "Een zwarte kopkap en baardstreep, een lichte onderkant en spitse vleugels met een vrij brede basis."
    ] },
    { bron:"Vogelbescherming, vogelgids slechtvalk", sl:{ i:3, t:"Hij komt af op grote groepen, zoals steltlopers op een hoogwatervluchtplaats, en jaagt met een duikvlucht of een hardnekkige achtervolging." }, wn:[
      "Zeeland, november. Hoogwater.",
      "Een getijdengebied met slikken en schorren.",
      "Een hoogwatervluchtplaats met duizenden steltlopers bij elkaar.",
      "Plotseling vliegt de hele zwerm op; een bruin, gestreept dier jaagt hardnekkig achter één exemplaar aan.",
      "Een jong dier: bruin van boven, bruin gestreept van onder, met een zware borst en een vrij korte staart."
    ] }
  ] },
{ id:"ransuil", no:522, g:"B", n:"Ransuil", s:"Asio otus", r:"VRJ", l:36, zz:"MA", twin:null,
  h:["HALF","BOS","BEB"], a:["NACHT"], v:["GEW"], b:["BOOM"], w:["ACT"],
  x:"bosuil",
  t:"De bosuil heeft geen oorpluimen en donkere ogen, en roest niet in groepen.",
  cs:[
    { sl:{ i:4, t:"Lange oorpluimen en oranje ogen. In de winter zitten ze soms met tientallen in één boom." }, bron:"Vogelbescherming, vogelgids ransuil", wn:[
      "Groningen, januari.",
      "Een woonwijk aan de rand van open akkers.",
      "Een plantsoen met dichte coniferen naast een begraafplaats.",
      "Tientallen grijze braakballen met veldmuizen; overdag zitten er meerdere exemplaren in één boom.",
      "Lange oorpluimen en oranje ogen."
    ] },
    { bron:"Vogelbescherming, vogelgids ransuil", sl:{ i:3, t:"De jongen bedelen 's nachts met een hoog 'pieiep', als een piepende deur. Hij broedt in oude kraaiennesten." }, wn:[
      "Drenthe, juni. Een warme nacht.",
      "Een akkerlandschap met sparrenbosjes.",
      "Een oud kraaiennest in een spar.",
      "'s Nachts klinkt uit het bosje steeds een hoog, langgerekt 'pieiep', zoals een piepende deur: jongen die om voedsel bedelen.",
      "Middelgroot, bruin gestreept, met lange oorpluimen."
    ] },
    { bron:"Vogelbescherming, vogelgids ransuil", sl:{ i:3, t:"Waar oude kraaien- en eksternesten ontbreken, helpen kunstnesten zoals manden van wilgentenen. Bij gevaar maakt hij zich lang en dun." }, wn:[
      "Noord-Holland, april.",
      "Een polder met weilanden en een paar boomgroepen.",
      "Een mand van wilgentenen die in een boom aan een houtwal is gehangen.",
      "Boven de rand steken twee lange pluimen uit; het dier drukt zijn veren plat en lijkt ineens lang en dun.",
      "Oranjegele ogen, een ronde gezichtssluier en een bovenkant die gemarmerd is als boomschors."
    ] },
    { bron:"Vogelbescherming, vogelgids ransuil", sl:{ i:3, t:"De jongen klimmen al na drie weken uit het nest de bomen in, en zijn na ongeveer vijf weken vliegvlug." }, wn:[
      "Gelderland, eind mei.",
      "Een bosrand langs een maïsakker en weilanden.",
      "De kruin van een fijnspar, naast een oud kraaiennest.",
      "Op de takken rond het nest zitten drie donzige jongen die nog niet kunnen vliegen; ze zijn al uit het nest geklommen.",
      "Middelgroot en bruin gestreept, met lange oorpluimen en oranjegele ogen."
    ] }
  ] },
{ id:"huismus", no:556, g:"B", n:"Huismus", s:"Passer domesticus", r:"VRJ", l:15, zz:"A", twin:null,
  h:["BEB"], a:["DAG"], v:["PLANT","ONG"], b:["GEB"], w:["ACT"],
  x:"spreeuw",
  t:"De spreeuw broedt ook onder dakpannen, maar is groter, zwart met een metaalglans en lichte stippen in de winter, en heeft een lange, spitse snavel.",
  cs:[
    { sl:{ i:4, t:"Het mannetje heeft een grijze kruin en een zwarte bef. Ze leven in kolonies onder dakpannen." }, bron:"Vogelbescherming, vogelgids huismus", wn:[
      "Leeuwarden, april.",
      "Een rijtjeswijk uit de jaren zestig.",
      "Dichte heggen, pannendaken en tuinen met kale plekjes.",
      "Stro onder de dakpannen, stofbaden en luid getjilp uit een haag.",
      "Een zwarte bef."
    ] },
    { bron:"Vogelbescherming, vogelgids huismus", sl:{ i:4, t:"Een grijze kruin bij het mannetje. De ringmus heeft een bruine kruin en een zwarte wangvlek." }, wn:[
      "Zeeland, september. Een zonnige middag.",
      "Een boerenerf met schuren en een kippenren.",
      "Een kippenren waar graan wordt gestrooid.",
      "Een luidruchtige groep kleine, bruine dieren eet mee met de kippen; ze broeden in kolonie onder de dakpannen.",
      "Mannetje met een grijze kruin, kastanjebruine nek en zwarte bef."
    ] },
    { bron:"Vogelbescherming, vogelgids huismus", sl:{ i:3, t:"Hij broedt in een losse kolonie, ook in mussenflats met meerdere nestkastjes. Het nest is slordig, van stro, veertjes en haar." }, wn:[
      "Amsterdam, april.",
      "Een oudere wijk met verwilderde tuinen en ligusterhagen.",
      "Een kast met meerdere invliegopeningen naast elkaar onder de dakrand van een rij woningen.",
      "Drie paartjes vliegen af en aan met stro, veertjes en hondenhaar; ze nestelen vlak naast elkaar.",
      "Een vrouwtje: eenvormig lichtbruin met een duidelijke wenkbrauwstreep achter het oog en een gelige snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids huismus", sl:{ i:3, t:"Op een rommelig erf vindt hij beschutting en altijd wel wat graan. Hoe meer zwart op de borst, hoe hoger het mannetje in rang is." }, wn:[
      "Friesland, augustus.",
      "Een boerenerf met stallen, een paardenwei en struikgewas.",
      "De open stal, waar het vee wordt gevoerd en graan op de grond ligt.",
      "Tussen het vee pikken tientallen kleine, bruine dieren graan op; een mannetje met veel zwart op de borst jaagt de anderen weg.",
      "Een grijze kruin, roodbruine nek, grijze wangen en brede witte vleugelstrepen."
    ] }
  ] },
{ id:"oehoe", no:520, g:"B", n:"Oehoe", s:"Bubo bubo", r:"VRJ", l:65, zz:"Z", twin:null,
  h:["BOS"], a:["NACHT","SCHEMER"], v:["GEW"], b:["STEEN","GEB"], w:["ACT"],
  x:"ransuil",
  t:"De ransuil heeft ook oranje ogen en oorpluimen, maar is ongeveer half zo groot, broedt in oude kraaiennesten en eet vooral muizen.",
  cs:[
    { sl:{ i:4, t:"Oranje ogen, oorpluimen en een lengte van zo'n 65 cm. Hij is de grootste uil van Europa." }, bron:"Vogelbescherming, vogelgids oehoe", wn:[
      "Limburg, februari.",
      "Groot bos met hellingen.",
      "Een groeve met steile wanden en richels.",
      "Zeer grote braakballen met egelstekels; een diep, ver dragend roepen.",
      "Oranje ogen en oorpluimen, ±65 cm."
    ] },
    { bron:"Vogelbescherming, vogelgids oehoe", sl:{ i:4, t:"Groot, met oorpluimen en oranje ogen. Hij eet zelfs egels en jonge roofvogels." }, wn:[
      "Maasvallei, juni. Een warme nacht.",
      "Een rivierdal met akkers, bos en een oude groeve.",
      "Een richel in een steile groevewand.",
      "Grote donzige jongen zitten op de richel; de ouders brengen 's nachts een egel en een jonge buizerd.",
      "Groot, tot 75 cm, met oorpluimen en oranje ogen."
    ] },
    { bron:"Vogelbescherming, vogelgids oehoe", sl:{ i:3, t:"Prikkeldraad en drukke wegen zijn een gevaar voor deze grote uil." }, wn:[
      "Limburg, december. Een mistige ochtend.",
      "Weilanden langs een hellingbos met een oude groeve.",
      "Een afrastering met prikkeldraad rond een weiland.",
      "Een enorm dier met een spanwijdte van ruim anderhalve meter hangt verstrikt in het draad; de dierenambulance wordt gebeld.",
      "Oorpluimen van zo'n 8 cm, grote oranje ogen en sterke, bevederde poten."
    ] },
    { bron:"Vogelbescherming, vogelgids oehoe", sl:{ i:3, t:"Hij begint te broeden bij het eerste ei, zodat de jongen niet tegelijk uitkomen. Soms broedt hij in een actieve groeve, zelfs op de grond." }, wn:[
      "Zuid-Limburg, april.",
      "Een groeve waar nog zand en grind wordt gewonnen.",
      "Een rustig hoekje op de bodem van de groeve, onder een steile wand.",
      "Op de grond zitten drie donzige jongen die duidelijk verschillen in grootte; de bedrijfsleider laat de machines dit hoekje ontzien.",
      "Groot en roestbruin met donkere vlekken, met oorpluimen en grote oranje ogen."
    ] }
  ] },
{ id:"buizerd", no:511, g:"B", n:"Buizerd", s:"Buteo buteo", r:"VRJ", l:46, zz:"MA", twin:null,
  h:["HALF","BOS"], a:["DAG"], v:["GEW"], b:["BOOM"], w:["ACT"],
  x:"wespendief",
  t:"De wespendief heeft een smallere, duifachtige kop, een langere staart met twee smalle banden bij de basis en één brede aan het eind, en is een zomergast die wespennesten uitgraaft.",
  cs:[
    { sl:{ i:3, t:"Een miauwend 'pieuw' en een groot takkennest met verse twijgen. Hij zit vaak op een paaltje langs de weg." }, bron:"Vogelbescherming, vogelgids buizerd", wn:[
      "Gelderse Vallei, maart.",
      "Halfopen landschap met bosjes en houtwallen.",
      "Graslanden met paaltjes, en hoge eiken aan de bosrand.",
      "Een groot takkennest met verse twijgen; een miauwend ‘pieuw’.",
      "Breed en gedrongen, met een zeer variabel verenkleed."
    ] },
    { bron:"Vogelbescherming, vogelgids buizerd", sl:{ i:3, t:"In de winter loopt hij over het weiland en eet hij regenwormen. Zijn verenkleed is erg variabel." }, wn:[
      "Friesland, januari. Een koude, heldere dag.",
      "Een open weidegebied.",
      "Paaltjes langs een weg.",
      "Een grote, bruine jager zit op een paaltje; een ander loopt over het weiland en eet regenwormen.",
      "Gedrongen, met brede vleugels, een korte staart en een lichte band over de borst."
    ] },
    { bron:"Vogelbescherming, vogelgids buizerd", sl:{ i:3, t:"In de zomer jaagt hij soms biddend boven open terrein. Uitgevlogen jongen roepen met een hoog, miauwend geluid." }, wn:[
      "Noord-Holland, juli. Een zonnige dag.",
      "Duinvalleien met struweel en een bosje.",
      "Een open, grazige vallei tussen de duinen.",
      "Een fors, bruin dier hangt even stil boven het gras en laat zich dan vallen; vanuit het bosje klinkt een hoog, miauwend geroep van jongen.",
      "Brede vleugels, een korte, ronde staart met smalle bandjes en een brede kop die weinig uitsteekt."
    ] },
    { bron:"Vogelbescherming, vogelgids buizerd", sl:{ i:3, t:"Bij het cirkelen houdt hij de vleugels in een ondiepe V. Trekkers zie je vooral in oktober bij oostenwind en thermiek." }, wn:[
      "Zuid-Limburg, oktober. Een heldere dag met oostenwind.",
      "Een heuvellandschap met bos en akkers.",
      "Een telpost op een open heuveltop, waar tellers de lucht afturen.",
      "Tientallen brede jagers cirkelen op de thermiek omhoog en glijden dan een voor een naar het zuidwesten weg.",
      "Bij het cirkelen de vleugels in een ondiepe V; de kleur varieert van donkerbruin tot bijna wit."
    ] }
  ] },
{ id:"havik", no:509, g:"B", n:"Havik", s:"Astur gentilis", r:"VRJ", l:55, zz:"MA", twin:null,
  h:["BOS"], a:["DAG"], v:["GEW"], b:["BOOM"], w:["ACT"],
  x:"sperwer",
  t:"De sperwer is veel kleiner, slaat vooral zangvogels, heeft lange, dunne poten en jaagt ook in tuinen in de bebouwde kom.",
  cs:[
    { sl:{ i:4, t:"Een witte wenkbrauwstreep en oranje ogen. Hij jaagt op duiven en kraaien." }, bron:null, wn:[
      "Utrechtse Heuvelrug, maart.",
      "Een groot, oud bos.",
      "Hoge douglassparren en grove dennen, met weinig verstoring.",
      "Een plukplaats met veren van houtduif en kraai; een kakelend ‘kjek-kjek’.",
      "Een witte wenkbrauwstreep en oranje ogen."
    ] },
    { bron:"Vogelbescherming, vogelgids havik", sl:{ i:4, t:"Groot, met een witte wenkbrauwstreep. Een sperwer lijkt erop, maar is veel kleiner." }, wn:[
      "Amsterdam, april. Een zonnige ochtend.",
      "Een stadspark met oude populieren en esdoorns.",
      "Een groot nest hoog in een populier, met wit dons aan de rand.",
      "Een grote jager vliegt met trage slagen en opgezette witte onderstaartveren in een baltsvlucht; duiven verdwijnen.",
      "Groot, met een witte wenkbrauwstreep en een fijn gestreepte borst."
    ] },
    { bron:"Vogelbescherming, vogelgids havik", sl:{ i:3, t:"In de winter jaagt hij ook in open terrein zoals kwelders. Jonge dieren zijn bruin van boven en gestreept van onder." }, wn:[
      "Friesland, januari. Een koude dag.",
      "Een kwelder buiten de dijk, met duizenden ganzen en eenden.",
      "De dijkvoet, waar een groep wilde eenden zit.",
      "Een groot, bruin, gestreept dier komt laag langs de dijk aanvliegen en slaat een eend.",
      "Een zware borst, stevige gele poten, een duidelijke wenkbrauwstreep en een vrij korte, ronde staart."
    ] },
    { bron:"Vogelbescherming, vogelgids havik", sl:{ i:3, t:"De meeste jongen vliegen in juni uit en bedelen dan luid. Hij eet vooral vogels van duifformaat, maar ook eekhoorns en konijnen." }, wn:[
      "Drenthe, juni.",
      "Een groot naaldbos met open plekken en heide.",
      "De kroon van een hoge grove den met een groot nest van stevige takken.",
      "Rond het nest klinkt aanhoudend bedelend geroep; onder de den liggen veren van houtduiven en de staart van een eekhoorn.",
      "Een ouder: donkergrijs van boven en licht van onder, met stevige gele poten en een lichte wenkbrauwstreep."
    ] }
  ] },
{ id:"sperwer", no:510, g:"B", n:"Sperwer", s:"Accipiter nisus", r:"VRJ", l:34, zz:"MA", twin:null,
  h:["BOS","BEB"], a:["DAG"], v:["GEW"], b:["BOOM"], w:["ACT"],
  x:"havik",
  t:"De havik is veel groter, heeft een witte wenkbrauwstreep en een fijner gebandeerde buik, en slaat duiven en kraaien in plaats van zangvogels.",
  cs:[
    { sl:{ i:4, t:"Korte, ronde vleugels en lange, dunne poten. Hij jaagt laag en verrassend op kleine vogels in tuinen." }, bron:"Vogelbescherming, vogelgids sperwer", wn:[
      "Amersfoort, januari.",
      "Een woonwijk met veel groen.",
      "Tuinen met voederplekken en een plantsoen met naaldbomen.",
      "Een plukplaats met mezenveertjes; iets schiet laag over een schutting.",
      "Korte, ronde vleugels en lange, dunne poten."
    ] },
    { bron:"Vogelbescherming, vogelgids sperwer", sl:{ i:4, t:"Klein, en het mannetje heeft oranje wangen. Een havik is veel groter." }, wn:[
      "Drenthe, juni. Een warme dag.",
      "Een jong naaldbos.",
      "Een klein nest vlak tegen de stam van een jonge lariks.",
      "Een hoog, snel 'kie-kie-kie'; onder de boom witte uitwerpselen en veertjes van vinken.",
      "Klein, met korte vleugels en een lange staart; het mannetje heeft oranje wangen."
    ] },
    { bron:"Vogelbescherming, vogelgids sperwer", sl:{ i:3, t:"Buiten de broedtijd zitten vrouwtjes vaak in open land. Daar pakken ze ook grotere prooien, zoals spreeuwen." }, wn:[
      "Groningen, december.",
      "Open akkerland met een paar erven en heggen.",
      "Een heg langs een akker waar een groep spreeuwen zoekt naar voedsel.",
      "Een fors vrouwtje schiet vanachter de heg laag over het land en grijpt een spreeuw.",
      "Korte, brede vleugels, een lange staart met hoekige punten en lange, dunne gele poten."
    ] },
    { bron:"Vogelbescherming, vogelgids sperwer", sl:{ i:3, t:"Veel sperwers uit Scandinavië en Noord-Rusland trekken overdag langs de kust naar het zuidwesten, van augustus tot november." }, wn:[
      "Noord-Holland, oktober. Een heldere dag met meewind.",
      "De duinen langs de kust.",
      "Een telpost boven op een hoge duintop.",
      "Telkens komt er laag langs de duinrand een kleine jager voorbij, met een paar snelle slagen en dan een glijvlucht, steeds naar het zuiden.",
      "Grijs van boven, licht en dwarsgestreept van onder, met een breed gebandeerde staart."
    ] }
  ] },
{ id:"wespendief", no:506, g:"B", n:"Wespendief", s:"Pernis apivorus", r:"VRJ", l:55, zz:"Z", twin:null,
  h:["BOS"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["TREK"],
  x:"buizerd",
  t:"De buizerd heeft een bredere kop en een kortere staart met veel fijne bandjes, blijft het hele jaar en jaagt vooral op muizen.",
  cs:[
    { sl:{ i:3, t:"Hij graaft wespennesten op en eet de larven. Hij is beschermd tegen steken door schubachtige veertjes." }, bron:"Vogelbescherming, vogelgids wespendief", wn:[
      "Veluwe, juli.",
      "Een groot bos.",
      "Open plekken, bermen en heide met veel wespen.",
      "Opgegraven wespennesten; een nest bekleed met groen blad.",
      "Een smalle, duifachtige kop."
    ] },
    { bron:"Vogelbescherming, vogelgids wespendief", sl:{ i:4, t:"Een staart met twee donkere banden bij de basis en één bij de punt, en een smalle, duifachtige kop. Bij de balts klapt hij de vleugels boven zijn rug." }, wn:[
      "Noord-Brabant, mei. Een warme dag.",
      "Een groot bos- en heidegebied.",
      "Een bosrand met zonnige bermen.",
      "Hoog boven het bos baltst een grote jager door de vleugels boven zijn rug tegen elkaar te klappen; hij is net terug uit Afrika.",
      "Een lange staart met twee donkere banden bij de basis en één bij de punt."
    ] },
    { bron:"Vogelbescherming, vogelgids wespendief", sl:{ i:3, t:"Hij graaft nesten van sociale insecten uit en brengt de raten met larven en poppen naar zijn nest. Hij broedt in juni en juli." }, wn:[
      "Drenthe, juli.",
      "Een groot gemengd bos met open plekken en heide.",
      "Een nest hoog in de kroon van een grove den.",
      "Een groot dier landt op het nest met een stuk raat vol larven en poppen in de klauwen; ernaast zitten twee donzige jongen.",
      "Een smalle, vooruitstekende kop met stijve, schubachtige veren en een lange staart met scherpe hoeken."
    ] },
    { bron:"Vogelbescherming, vogelgids wespendief", sl:{ i:3, t:"De najaarstrek loopt van eind juli tot half september. Hij houdt bij het cirkelen zijn vleugels niet in een V." }, wn:[
      "Utrechtse Heuvelrug, eind augustus. Oostenwind.",
      "Een uitzichtpunt boven een groot bos.",
      "Een telpost aan de rand van de heuvelrug.",
      "Een groot, bruin dier vliegt met soepele slagen over en glijdt naar het zuidwesten weg; het houdt zijn vleugels vlak.",
      "Een lange staart met drie donkere banden en een smalle, vooruitstekende kop."
    ] }
  ] },
{ id:"boomvalk", no:513, g:"B", n:"Boomvalk", s:"Falco subbuteo", r:"VRJ", l:32, zz:"Z", twin:null,
  h:["HALF","MOER"], a:["DAG","SCHEMER"], v:["ONG","GEW"], b:["BOOM"], w:["TREK"],
  x:"slechtvalk",
  t:"De slechtvalk is groter en zwaarder, heeft een gebandeerde in plaats van gestreepte buik, geen rode broek, en broedt op gebouwen of richels.",
  cs:[
    { sl:{ i:4, t:"Een roestrode 'broek' van veren op de onderbuik en poten. Hij vangt libellen in de vlucht." }, bron:"Vogelbescherming, vogelgids boomvalk", wn:[
      "Overijssel, augustus.",
      "Laagveen met rietlanden en uitgegraven veenplassen.",
      "Elzenbroek en bosranden met oude kraaiennesten.",
      "Libellen worden in de vlucht gevangen; na september is hij weg.",
      "Een rode ‘broek’."
    ] },
    { bron:"Vogelbescherming, vogelgids boomvalk", sl:{ i:3, t:"Hij is zo snel dat hij zwaluwen en gierzwaluwen in de vlucht vangt." }, wn:[
      "Veluwe, juni. Een warme avond.",
      "Heide met vliegdennen.",
      "Een oud kraaiennest hoog in een vliegden.",
      "Iets snels en sierlijks vangt een zwaluw in de vlucht.",
      "Lange, spitse vleugels, een zwarte baardstreep en een gestreepte borst."
    ] },
    { bron:"Vogelbescherming, vogelgids boomvalk", sl:{ i:3, t:"Hij bouwt geen eigen nest en broedt ook in oude kraaiennesten in hoogspanningsmasten. Jonge dieren zijn bruiner en missen de rode 'broek'." }, wn:[
      "Flevoland, begin augustus.",
      "Een polder met akkers en populierensingels.",
      "Een oud kraaiennest in een hoogspanningsmast.",
      "Op de mast zitten twee jonge dieren, bruiner dan de ouders en zonder roodbruine dijen; een ouder brengt een libel.",
      "Lange, spitse vleugels, een vrij korte staart, witte wangen en een zwarte kopkap."
    ] },
    { bron:"Vogelbescherming, vogelgids boomvalk", sl:{ i:3, t:"Hij vangt ook vliegende mieren en eet zijn prooi in de vlucht op. Op plekken met veel prooi jaagt hij soms in groepjes." }, wn:[
      "Drenthe, juli. Een warme, broeierige middag.",
      "Een heideveld met vennen.",
      "De lucht boven de heide, waar duizenden vliegende mieren zwermen.",
      "Drie sierlijke jagers vangen de mieren in snelle vluchten en eten ze meteen op, zonder te landen.",
      "Blauwgrijs van boven, met witte wangen, een zwarte baardstreep en roodbruine dijen."
    ] }
  ] },
{ id:"grote-gele-kwikstaart", no:557, g:"B", n:"Grote gele kwikstaart", s:"Motacilla cinerea", r:"VRJ", l:19, zz:"Z", twin:null,
  h:["STROOM"], a:["DAG"], v:["ONG"], b:["GEB","STEEN"], w:["ACT"],
  x:"witte-kwikstaart",
  t:"De witte kwikstaart is zwart-wit-grijs zonder geel en broedt in allerlei gebouwen, niet speciaal bij stromend water.",
  cs:[
    { sl:{ i:2, t:"Hij broedt in een nis boven stromend water, vaak bij molens en stuwen." }, bron:"Vogelbescherming, vogelgids grote gele kwikstaart", wn:[
      "Twente, april.",
      "Een snelstromende beek.",
      "Een watermolen en een stuw met oude muren.",
      "Een nestje in een nis boven het water; een scherp ‘tsi-tsit’.",
      "Gele onderkant en een grijze rug."
    ] },
    { bron:"Vogelbescherming, vogelgids grote gele kwikstaart", sl:{ i:4, t:"Een grijze rug, geel van onder en een zeer lange staart, waarmee hij voortdurend wipt." }, wn:[
      "Maastricht, januari. Een koude dag.",
      "De Jeker in de stad.",
      "Een stenen kademuur bij een kleine waterval.",
      "Iets sierlijks wipt voortdurend met zijn staart en pikt insecten van de natte stenen.",
      "Grijze rug, gele onderstaart en een zeer lange staart."
    ] },
    { bron:"Vogelbescherming, vogelgids grote gele kwikstaart", sl:{ i:2, t:"In Limburg overwinteren in zachte winters flink wat dieren bij water in dorpen en steden, ook op platte grinddaken." }, wn:[
      "Venlo, januari. Een zachte winter.",
      "Een stadje aan de Maas.",
      "Een plat grinddak van een bedrijfspand vlak bij de rivier.",
      "Een slank dier zoekt op het grind naar insecten, wipt voortdurend met zijn achterlijf en roept een hoog, metalig 'tsi-dip'.",
      "Een grijze rug, een citroenkleurige onderkant, een witte wenkbrauwstreep en roze-bruine poten."
    ] },
    { bron:"Vogelbescherming, vogelgids grote gele kwikstaart", sl:{ i:3, t:"Na het uitvliegen zorgt het mannetje voor de jongen, terwijl het vrouwtje aan een tweede legsel begint. Hij nestelt ook in nestkasten onder bruggen." }, wn:[
      "Achterhoek, juni.",
      "Een beek met loofbomen langs de oevers, die door een dorp stroomt.",
      "Een nestkast onder een bruggetje, vlak boven het stromende water.",
      "Een mannetje met een zwarte keel voert drie uitgevlogen jongen met een bruinige zweem op de borst; het vrouwtje zit alweer op een nieuw legsel.",
      "Zwarte vleugels, een grijze rug, een groenige stuit en een witte baardstreep."
    ] }
  ] },
{ id:"bosuil", no:521, g:"B", n:"Bosuil", s:"Strix aluco", r:"VR", l:41, zz:"MA", twin:null,
  h:["BOS","BEB"], a:["NACHT"], v:["GEW"], b:["BOOM"], w:["ACT"],
  x:"ransuil",
  t:"De ransuil heeft lange oorpluimen en oranje ogen, broedt in oude kraaiennesten en roest ’s winters in groepen in coniferen.",
  cs:[
    { sl:{ i:4, t:"Donkere ogen en een ronde kop zonder oorpluimen. Hij roept met een bibberend 'hoe-hoe-hoe'." }, bron:"Vogelbescherming, vogelgids bosuil", wn:[
      "Bij Den Haag, december.",
      "Een landgoed met oude bomen.",
      "Holle beuken naast een begraafplaats.",
      "Grijze, doffe braakballen; ’s nachts een bibberend roepen.",
      "Donkere ogen en een ronde kop."
    ] },
    { bron:"Vogelbescherming, vogelgids bosuil", sl:{ i:3, t:"De jongen verlaten het nest al voordat ze kunnen vliegen en zitten als 'takkelingen' op takken." }, wn:[
      "Achterhoek, mei. Een zachte nacht.",
      "Een bosrand met oude eiken.",
      "Een holte in een eik.",
      "Donzige jongen zitten overdag op takken buiten het nest; 's nachts sissen ze om voedsel.",
      "Een ronde kop zonder oorpluimen en donkere ogen."
    ] },
    { bron:"Vogelbescherming, vogelgids bosuil", sl:{ i:3, t:"Overdag rust hij dicht tegen een stam. Mezen en gaaien plagen hem dan soms, en dat kan je naar zijn rustplek leiden." }, wn:[
      "Utrecht, februari. Een zonnige middag.",
      "Een stadspark met oude beuken en eiken.",
      "Een dikke tak, dicht tegen de stam van een oude beuk.",
      "Een groep mezen en een gaai maken luid alarm rond één plek; daar zit iets groots roerloos tegen de stam gedrukt.",
      "Een grote, ronde kop zonder oorpluimen, zwarte ogen en witte druppels op de schouders."
    ] },
    { bron:"Vogelbescherming, vogelgids bosuil", sl:{ i:3, t:"In duingebieden broedt hij soms in konijnenholen. Het vrouwtje roept 'ke-wik', het mannetje 'hoe… hoe-hoe-hoe-hoeeee'." }, wn:[
      "Noord-Holland, maart. Een windstille nacht.",
      "Een duingebied met struweel en een paar oude eiken.",
      "Een oud konijnenhol in een begroeide duinhelling.",
      "Uit het donker klinkt een luid 'ke-wik', beantwoord met een zweverig 'hoe… hoe-hoe-hoe-hoeeee'; bij het hol liggen grijze braakballen.",
      "Gedrongen, zo groot als een kraai, roestrood met lengtestrepen en donkere ogen."
    ] }
  ] },
{ id:"torenvalk", no:512, g:"B", n:"Torenvalk", s:"Falco tinnunculus", r:"VR", l:34, zz:"MA", twin:null,
  h:["OPEN","BEB"], a:["DAG"], v:["GEW"], b:["GEB","BOOM"], w:["ACT"],
  x:"boomvalk",
  t:"De boomvalk bidt niet, jaagt op libellen en zwaluwen, heeft een leigrijze rug en een rode broek, en is een zomergast.",
  cs:[
    { sl:{ i:4, t:"Hij hangt stil in de lucht boven de berm, terwijl hij naar muizen zoekt: 'bidden'." }, bron:"Vogelbescherming, vogelgids torenvalk", wn:[
      "Noord-Holland, mei.",
      "Open polder met weilanden.",
      "Wegbermen, slootkanten en een schuur met een kast.",
      "Braakballen met veldmuizen; iets hangt stil in de lucht.",
      "Een roodbruine rug met zwarte vlekjes."
    ] },
    { bron:"Vogelbescherming, vogelgids torenvalk", sl:{ i:4, t:"Het mannetje heeft een grijze kop en een roodbruine rug. Hij bidt boven bermen voor muizen." }, wn:[
      "Flevoland, december. Een heldere dag.",
      "Een akkerlandschap.",
      "Een lantaarnpaal langs een snelweg.",
      "Iets hangt stil boven de berm, slaat een muis en eet die op een paaltje op.",
      "Een mannetje met grijze kop, roodbruine rug en grijze staart met zwarte eindband."
    ] },
    { bron:"Vogelbescherming, vogelgids torenvalk", sl:{ i:3, t:"Hij bouwt geen nest, maar gebruikt ook nestkasten met turf. Het vrouwtje broedt bijna alleen." }, wn:[
      "Friesland, juni.",
      "Een open weidegebied met sloten en extensief beheerd grasland.",
      "Een nestkast op een paal midden in het weiland, met turf op de bodem.",
      "Uit de kast steken vijf jongen hun kop naar buiten; een ouder komt aanvliegen met een veldmuis en roept een snel 'kie-kie-kie'.",
      "Een vrouwtje: helemaal roodbruin van boven, met een sterk gebandeerde, lange staart."
    ] },
    { bron:"Vogelbescherming, vogelgids torenvalk", sl:{ i:3, t:"Als er weinig woelmuizen zijn, pakt hij ook grote insecten zoals sprinkhanen. Hij neemt zijn prooi alleen van de grond." }, wn:[
      "Veluwe, augustus. Een warme dag.",
      "Een groot heideveld met stuifzand.",
      "Een paaltje aan de rand van de heide.",
      "Een slank dier laat zich vanaf het paaltje op de grond vallen en komt terug met een sprinkhaan; dat doet het telkens weer.",
      "Een roodbruine rug, korte tenen en een staart die veel langer is dan de samengevouwen vleugels."
    ] }
  ] },
{ id:"boerenzwaluw", no:542, g:"B", n:"Boerenzwaluw", s:"Hirundo rustica", r:"VR", l:18, zz:"A", twin:null,
  h:["OPEN"], a:["DAG"], v:["ONG"], b:["GEB"], w:["TREK"],
  x:"huiszwaluw",
  t:"De huiszwaluw heeft een witte stuit en een kortere, minder diep gevorkte staart, en bouwt gesloten modderkommetjes aan de buitenkant van gebouwen.",
  cs:[
    { sl:{ i:4, t:"Lange staartpennen in een diep gevorkte staart. Hij bouwt open modderkommetjes binnen in stallen." }, bron:"Vogelbescherming, vogelgids boerenzwaluw", wn:[
      "Friesland, juni.",
      "Graslanden en sloten bij een melkveebedrijf.",
      "Een open koeienstal met balken.",
      "Open modderkommetjes op de balken; snelle vliegers scheren laag over het gras.",
      "Lange staartpennen."
    ] },
    { bron:"Vogelbescherming, vogelgids boerenzwaluw", sl:{ i:4, t:"Een roodbruine keel en een diep gevorkte staart met lange punten." }, wn:[
      "Zeeland, september. Een frisse ochtend.",
      "Een dorp aan de dijk.",
      "Elektriciteitsdraden langs de dijk.",
      "Tientallen exemplaren zitten op een rij op de draden, vlak voor hun vertrek.",
      "Een roodbruine keel, blauwzwarte rug en een diep gevorkte staart met lange punten."
    ] },
    { bron:"Vogelbescherming, vogelgids boerenzwaluw", sl:{ i:3, t:"Hij drinkt door laag over het water te scheren en het oppervlak met zijn snavel aan te tippen." }, wn:[
      "Gelderland, juli. Een warme middag.",
      "Een uiterwaard met grasland en een plas.",
      "Het wateroppervlak van de plas.",
      "Snelle, wendbare dieren scheren laag over het water en tippen al vliegend het oppervlak aan met hun snavel om te drinken.",
      "Een roodbruine keel en voorhoofd, een zwarte borstband en een diep gevorkte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids boerenzwaluw", sl:{ i:3, t:"Hij nestelt op balken in stallen, ook in paardenstallen met een open deur of kunstnestjes. Het nest is van klei en leem." }, wn:[
      "Utrecht, begin mei.",
      "Een manege met weilanden en een sloot.",
      "Een paardenstal waar de deur altijd openstaat, met kunstnestjes onder de balken.",
      "Een paartje vliegt in en uit en zingt een snel, kwetterend liedje op een balk; vlak erna metselen ze klei aan een oud nestje.",
      "Blauwzwart van boven en roomwit van onder, met een rood voorhoofd en lange punten aan de staart."
    ] }
  ] },
{ id:"huiszwaluw", no:543, g:"B", n:"Huiszwaluw", s:"Delichon urbicum", r:"VR", l:14, zz:"A", twin:null,
  h:["BEB","OPEN"], a:["DAG"], v:["ONG"], b:["GEB"], w:["TREK"],
  x:"boerenzwaluw",
  t:"De boerenzwaluw heeft lange staartpennen en een roodbruine keel, en bouwt open nesten binnen in stallen en schuren.",
  cs:[
    { sl:{ i:4, t:"Een witte stuit. Hij bouwt gesloten modderkommetjes buiten onder de dakgoot." }, bron:null, wn:[
      "Overijssel, juni.",
      "Een dorp met een plas in de buurt.",
      "Woningen met overstekende dakgoten.",
      "Gesloten modderkommetjes onder de goot; de bewoners rapen modder bij de plas.",
      "Een witte stuit."
    ] },
    { bron:"Vogelbescherming, vogelgids huiszwaluw", sl:{ i:4, t:"Een witte stuit en witte, bevederde pootjes. Geen andere zwaluw heeft een witte stuit." }, wn:[
      "Gelderland, augustus. Een warme dag.",
      "Een brug over een rivier.",
      "De onderkant van de brug.",
      "Tientallen dichte bolletjes van modder onder de brug; jongen kijken uit de kleine ingang.",
      "Klein, blauwzwart, met een witte stuit en witte, bevederde pootjes."
    ] },
    { bron:"Vogelbescherming, vogelgids huiszwaluw", sl:{ i:3, t:"Kunstnesten aan de oostkant, direct onder het overstek, en een mestplankje eronder helpen hem en voorkomen overlast." }, wn:[
      "Noord-Brabant, juni.",
      "Een dorp aan de rand van een waterrijk gebied.",
      "De oostgevel van een woning met een breed overstek, met een plankje onder de dakgoot.",
      "Onder het overstek hangen vijf kunstnesten die allemaal bewoond zijn; op het plankje eronder liggen uitwerpselen, zodat de muur schoon blijft.",
      "Zwart van boven, helemaal wit van onder, met een witte stuit en een korte, gevorkte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids huiszwaluw", sl:{ i:3, t:"Hij jaagt vooral op muggen boven waterrijke plekken, meestal hoger dan de boerenzwaluw. Hij vliegt fladderender." }, wn:[
      "Friesland, augustus. Een warme, windstille avond.",
      "Een merengebied met rietkragen.",
      "De lucht hoog boven het water.",
      "Hoog boven het meer jaagt een groep kleine, fladderende dieren op muggen, een stuk hoger dan de andere jagers eronder.",
      "Een witte stuit, een helemaal witte onderkant en wit bevederde pootjes."
    ] }
  ] },
{ id:"blauwe-reiger", no:505, g:"B", n:"Blauwe reiger", s:"Ardea cinerea", r:"VR", l:95, zz:"MA", twin:null,
  h:["STIL","OPEN"], a:["DAG","SCHEMER"], v:["VIS","GEW"], b:["BOOM"], w:["ACT"],
  x:"ooievaar",
  t:"De ooievaar vliegt met gestrekte nek, is wit met zwarte slagpennen en een rode snavel, en broedt alleen of in kleine groepen op palen en daken.",
  cs:[
    { sl:{ i:4, t:"Hij broedt in kolonies hoog in bomen. In de vlucht trekt hij zijn hals in." }, bron:"Vogelbescherming, vogelgids blauwe reiger", wn:[
      "Noord-Holland, maart.",
      "Veenweide met veel sloten.",
      "Hoge bomen in een eendenkooi.",
      "Tientallen grote takkennesten met visresten eronder; een schor ‘kraak’.",
      "Een lange, gele snavel en een zwarte kuifveer."
    ] },
    { bron:"Vogelbescherming, vogelgids blauwe reiger", sl:{ i:3, t:"Hij vliegt met ingetrokken hals. Een ooievaar vliegt met gestrekte hals." }, wn:[
      "Amsterdam, januari. Een koude dag.",
      "Een gracht in de binnenstad.",
      "Een woonboot met een man die vist.",
      "Iets groots en grijs staat roerloos aan de waterkant en vliegt weg met ingetrokken hals.",
      "Grijs, met een witte kop, een zwarte streep boven het oog en een dolkvormige snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids blauwe reiger", sl:{ i:3, t:"Bij strenge vorst zoekt hij open water, zoals warm koelwater. Blijft de vorst, dan sterven er veel." }, wn:[
      "Zuid-Holland, januari. Een week met strenge vorst.",
      "Een polder waar alle sloten zijn dichtgevroren.",
      "De uitstroom van warm koelwater bij een fabriek, waar het water open blijft.",
      "Tientallen grote, grijze dieren staan dicht bij elkaar aan de rand van het open water; in de weilanden staan er nog meer roerloos te wachten.",
      "Grijs, met een lange hals en een geeloranje dolksnavel; in de vlucht trekt hij zijn hals in."
    ] },
    { bron:"Vogelbescherming, vogelgids blauwe reiger", sl:{ i:3, t:"Hij jaagt ook in tuinvijvers. Een draad op zo'n 20 cm hoogte en 20 cm van de rand houdt hem vaak tegen." }, wn:[
      "Haarlem, april. Vroeg in de ochtend.",
      "Een woonwijk met tuinen en een gracht.",
      "Een tuinvijver met goudvissen, met een draad op zo'n 20 cm hoogte langs de rand.",
      "Een groot, grijs dier landt naast de vijver, stapt tegen de draad aan en vliegt weer op; gisteren verdwenen hier drie goudvissen.",
      "Een zwarte kopstreep met lange, hangende sierveren en een geeloranje dolksnavel."
    ] }
  ] },
{ id:"zwarte-specht", no:529, g:"B", n:"Zwarte specht", s:"Dryocopus martius", r:"VR", l:46, zz:"Z", twin:null,
  h:["BOS"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["ACT"],
  x:"groene-specht",
  t:"De groene specht is kleiner en groen met een zwarte vlek rond het oog, foerageert vooral op de grond en maakt ronde, kleinere holen.",
  cs:[
    { sl:{ i:4, t:"Geheel zwart met een rode kruin, zo groot als een kraai. Hij hakt grote, ovale holen." }, bron:"Vogelbescherming, vogelgids zwarte specht", wn:[
      "Veluwe, februari.",
      "Een groot, oud bos.",
      "Oude beuken met gladde stammen en veel dood hout.",
      "Een groot, verticaal ovaal hol; uitgehakte stronken; een klagend ‘kliuu’.",
      "Geheel zwart, met een rode kruin."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte specht", sl:{ i:4, t:"Zo groot als een kraai, geheel zwart met een rode kruin. Hij hakt rechthoekige gaten in stronken op zoek naar mieren." }, wn:[
      "Drenthe, juni. Een warme dag.",
      "Een boswachterij met grove dennen.",
      "Een stronk met grote, rechthoekige hakgaten.",
      "Een hard, rollend geroffel, ver hoorbaar; de maker is zo groot als een kraai.",
      "Zwart met een lichte snavel en een rode kruin."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte specht", sl:{ i:3, t:"Hij hakt elk jaar een nieuw nestgat. Oude gaten worden later gebruikt door onder meer bosuilen en boommarters." }, wn:[
      "Utrechtse Heuvelrug, april.",
      "Een groot naaldbos, afgewisseld met oude beuken.",
      "Een oude beuk met een groot, rond gat van een paar jaar oud; uit het gat kijkt een bosuil.",
      "Een paar honderd meter verderop hakt een groot, donker dier een nieuw gat; als het wegvliegt, gaat het rechtdoor, zonder op en neer te golven.",
      "Een vrouwtje: alleen rood op het achterste deel van de kruin, en een lichte snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte specht", sl:{ i:3, t:"Hij eet vooral houtmieren en zoekt die graag tussen jonge naaldbomen." }, wn:[
      "Drenthe, oktober.",
      "Een jonge aanplant van naaldbomen in een groot bosgebied.",
      "Een omgevallen stam vol mierengangen langs een zandpad.",
      "Een kraaigroot dier hakt de stam open tot bij de mieren; als het opvliegt, roept het luid 'kru-kru-kru'.",
      "Helemaal donker, met een volledig rode kruin en een lichte snavel."
    ] }
  ] },
{ id:"groene-specht", no:528, g:"B", n:"Groene specht", s:"Picus viridis", r:"VR", l:32, zz:"MA", twin:null,
  h:["HALF","BOS"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["ACT"],
  x:"zwarte-specht",
  t:"De zwarte specht is veel groter, helemaal zwart met een rode kruin, en hakt grote, ovale holen in beuken.",
  cs:[
    { sl:{ i:4, t:"Een rode kruin en een zwart masker. Hij zoekt op gazons naar mieren en zijn roep klinkt als een schaterlach." }, bron:"Vogelbescherming, vogelgids groene specht", wn:[
      "Een landgoed, april.",
      "Parkachtig landschap.",
      "Grasvelden met veel mieren en oude bomen.",
      "Kegelvormige gaten in het gazon; een harde, schaterende roep.",
      "Een rode kruin en een zwarte vlek rond het oog."
    ] },
    { bron:"Vogelbescherming, vogelgids groene specht", sl:{ i:3, t:"Hij eet vooral mieren en graaft in de winter zelfs tunnels door de sneeuw tot in mierenhopen. Zijn roep klinkt als een schaterlach." }, wn:[
      "Veluwe, januari. Een week met sneeuw.",
      "Heide met mierenhopen.",
      "Een hoop van rode bosmieren.",
      "Een tunnel door de sneeuw tot in de mierenhoop; een luid, lachend roepen.",
      "Een rode kruin, een zwart masker en een stevige, grijze snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids groene specht", sl:{ i:3, t:"Na het uitvliegen blijft de familie weken samen. Jonge dieren zijn over het hele lijf sterk gevlekt." }, wn:[
      "Rotterdam, juli.",
      "Een sportpark met grasvelden en oude bomenrijen.",
      "Een kort gemaaid grasveld naast een rij oude populieren.",
      "Een ouder zoekt op de grond naar mieren, met twee sterk gevlekte jongen achter zich aan.",
      "Een rode kruin, een donker masker rond het oog en een grijze dolksnavel."
    ] },
    { bron:"Vogelbescherming, vogelgids groene specht", sl:{ i:3, t:"Hij gebruikt ook nestkasten met een opening van 6 tot 8 cm, en vergroot de ingang vaak zelf." }, wn:[
      "Friesland, april.",
      "Een recreatiebos in een polder.",
      "Een hoge nestkast waarvan de ronde opening aan de rand is vergroot, met verse spaanders eronder.",
      "Een mannetje met een rode baardstreep onder het oog roept een lange, lachende roep; even later kruipt het de kast in.",
      "Een forse vogel van 30 tot 36 cm met een rode kruin en een zwart masker, die bijna nooit roffelt."
    ] }
  ] },
{ id:"tapuit", no:555, g:"B", n:"Tapuit", s:"Oenanthe oenanthe", r:"VR", l:15, zz:"Z", twin:null,
  h:["DUIN"], a:["DAG"], v:["ONG"], b:["HOL"], w:["TREK"],
  x:"roodborsttapuit",
  t:"De roodborsttapuit broedt op de grond in de vegetatie, niet in holen, heeft geen witte stuit, en het mannetje heeft een zwarte kop en een oranjerode borst.",
  cs:[
    { sl:{ i:4, t:"Een witte stuit met een zwarte 'T' op de staart. Hij broedt in konijnenholen." }, bron:"Vogelbescherming, vogelgids tapuit", wn:[
      "Een Waddeneiland, mei.",
      "Grijze duinen met korte, mosrijke vegetatie.",
      "Veel konijnenholen in open zand.",
      "Iets duikt een konijnenhol in; buiginkjes op een paaltje.",
      "Een witte stuit met een zwarte ‘T’ op de staart."
    ] },
    { bron:"Vogelbescherming, vogelgids tapuit", sl:{ i:4, t:"Een witte stuit met een zwarte 'T' op de staart. Hij maakt buiginkjes op paaltjes en stenen." }, wn:[
      "Groningen, september. Een heldere dag.",
      "Een geploegde akker.",
      "Kluiten en een prikkeldraad langs de akker.",
      "Kleine, zandkleurige dieren huppen over de kale akker en laten bij vertrek een witte stuit zien; ze zijn op trek naar Afrika.",
      "Zandkleurig, met een witte stuit en een zwarte 'T' op de staart."
    ] },
    { bron:"Vogelbescherming, vogelgids tapuit", sl:{ i:3, t:"Waar weinig konijnen zijn, helpen ingegraven nestkasten. Grof gaas beschermt het nest tegen vossen." }, wn:[
      "Drenthe, mei.",
      "Een groot stuifzandgebied met heide.",
      "Een ingegraven nestkast in het zand, afgeschermd met grof gaas.",
      "Een vrouwtje met voer in de snavel duikt het gaatje in; uit de kast klinkt bedelend gepiep.",
      "Een witte stuit met een zwarte omgekeerde 'T' op de staart, en vrij lange poten."
    ] },
    { bron:"Vogelbescherming, vogelgids tapuit", sl:{ i:3, t:"Hij jaagt lopend op kale grond: een sprintje, stilstaan, kijken en dan een insect pakken." }, wn:[
      "Noord-Holland, eind april.",
      "Duinen met kort gras en kale zandplekken.",
      "Een kaal stuk zand tussen kort gras, waar veel kevertjes lopen.",
      "Een mannetje rent een stukje, stopt, kijkt en pikt; dan rent het weer verder.",
      "Een zwart masker, een grijze rug, zwarte vleugels en een witte onderkant."
    ] }
  ] },
{ id:"kievit", no:515, g:"B", n:"Kievit", s:"Vanellus vanellus", r:"VR", l:30, zz:"A", twin:null,
  h:["OPEN"], a:["DAG","NACHT"], v:["ONG"], b:["GROND"], w:["ACT","TREK"],
  x:"goudplevier",
  t:"De goudplevier zoekt in de winter vaak samen met kieviten voedsel op weilanden, maar is kleiner, goudbruin gespikkeld en heeft geen kuif. Deze soort is zwart-wit met een groenglanzende rug, een lange kuif en brede, ronde vleugels.",
  cs:[
    { sl:{ i:4, t:"Een lange, smalle kuif en een tuimelende baltsvlucht boven het weiland." }, bron:"Vogelbescherming, vogelgids kievit", wn:[
      "Friesland, april.",
      "Open grasland en akkers.",
      "Kale, net bewerkte akkers zonder bomen in de buurt.",
      "Een kuiltje met vier gevlekte eieren; een tuimelende baltsvlucht.",
      "Een lange, smalle kuif."
    ] },
    { bron:"Vogelbescherming, vogelgids kievit", sl:{ i:4, t:"Een lange kuif op een groenglanzende rug en brede, ronde vleugels. Hij roept zijn eigen naam: 'kie-wiet'." }, wn:[
      "Utrecht, november. Een grauwe dag.",
      "Grote weilanden.",
      "Een plas-drasplek.",
      "Honderden zwart-witte dieren vliegen met trage, ronde vleugelslagen; een luide, klagende roep van twee lettergrepen.",
      "Een groenglanzende rug, witte buik en kuif."
    ] },
    { bron:"Vogelbescherming, vogelgids kievit", sl:{ i:3, t:"Hij trappelt met zijn tenen om wormen naar boven te lokken, en zoekt ook bij maanlicht voedsel." }, wn:[
      "Overijssel, oktober. Een heldere nacht met volle maan.",
      "Uitgestrekte graslanden.",
      "Een vochtig weiland.",
      "In het maanlicht lopen tientallen dieren rond; ze trappelen met hun tenen en trekken regenwormen uit de grond.",
      "Een lichte keel buiten de broedtijd, brede, ronde vleugels en een lange kuif."
    ] },
    { bron:"Vogelbescherming, vogelgids kievit", sl:{ i:3, t:"De ouders verdedigen het nest fel tegen indringers, ook tegen kraaien." }, wn:[
      "Groningen, april.",
      "Een akker met maïsstoppels naast grasland.",
      "Een kuiltje met strootjes op een kale plek in de akker.",
      "Als er een kraai in de buurt komt, vliegen meteen drie dieren fel op hem af en jagen hem weg.",
      "Zwart-wit van onder, een groen-paars glanzende rug en een lange kuif."
    ] }
  ] },
{ id:"spreeuw", no:547, g:"B", n:"Spreeuw", s:"Sturnus vulgaris", r:"VR", l:21, zz:"A", twin:null,
  h:["BEB","OPEN"], a:["DAG"], v:["ONG","PLANT"], b:["BOOM","GEB"], w:["ACT"],
  x:"merel",
  t:"De merel is groter, heeft een langere staart, het mannetje is egaal zwart met een oranje snavel, en hij broedt in open nesten in struiken.",
  cs:[
    { sl:{ i:4, t:"Een metaalglans over het zwarte verenkleed, met in de winter lichte stippen. In de herfst vormen ze enorme, bewegende wolken." }, bron:"Vogelbescherming, vogelgids spreeuw", wn:[
      "Een wijk naast een polder, mei.",
      "Daken, tuinen en kort gras.",
      "Holtes onder dakpannen en in oude bomen.",
      "Rasperig gebedel onder een dakpan; in de herfst bewegende wolken.",
      "Een zwart verenkleed met metaalglans, een korte staart en een spitse, gele snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids spreeuw", sl:{ i:4, t:"Een spitse snavel, die in de broedtijd geel is. Hij imiteert allerlei geluiden, zelfs telefoons." }, wn:[
      "Zuid-Holland, juni. Een zonnige dag.",
      "Een kort gemaaid weiland.",
      "Een koeienweide.",
      "Groepen grijsbruine jongen en glanzende ouders lopen snel over het gras en prikken; ze imiteren andere geluiden.",
      "De ouders hebben een spitse, gele snavel en een korte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids spreeuw", sl:{ i:3, t:"In zomer, herfst en winter eet hij ook bessen en fruit, zoals appels. Buiten de broedtijd leeft hij in groepen." }, wn:[
      "Betuwe, september.",
      "Een fruitteeltgebied met boomgaarden.",
      "Een rij appelbomen met afgevallen fruit eronder.",
      "Een luidruchtige groep pikt gaten in de appels; bij onraad vliegen ze samen op en landen weer als één wolk.",
      "Zwart met een paarsgroene glans en witte spikkels; de snavel is donker."
    ] },
    { bron:"Vogelbescherming, vogelgids spreeuw", sl:{ i:3, t:"Zijn zang is lang en gevarieerd, met veel imitaties en fluittonen. Hij broedt ook in nestkasten." }, wn:[
      "Groningen, april.",
      "Een dorp met tuinen en weilanden eromheen.",
      "Een nestkast aan een schuurtje achter in een tuin.",
      "Op het dak van de kast zingt een mannetje een lang, gevarieerd lied vol fluittonen; tussendoor klinken een kievit en een grutto.",
      "Een gele, spitse snavel en een donker verenkleed met paarse, blauwe en groene glans."
    ] }
  ] },
{ id:"veldmuis", no:126, g:"Z", n:"Veldmuis", s:"Microtus arvalis", r:"BAL", l:13, zz:"A", twin:null,
  h:["OPEN"], a:["DAG","NACHT"], v:["PLANT"], b:["HOL"], w:["ACT"],
  x:"aardmuis",
  t:"De aardmuis heeft een langere, ruigere en donkerdere vacht en zit in vochtiger, ruiger gras. Zeker weten doe je het aan de kiezen: bij de aardmuis heeft de tweede bovenkies een extra lus.",
  cs:[
    { sl:{ i:3, t:"In plaagjaren zijn er zoveel dat torenvalken en uilen overal jagen en braakballen vol kleine schedels liggen." }, bron:"Zodion, soortpagina veldmuis", wn:[
      "Groningen, oktober. Een droge nazomer is net voorbij.",
      "Een uitgestrekt grasland op klei met kort, intensief begraasd gras.",
      "Tientallen gaatjes in de zode, verbonden door kale, ingesleten looppaadjes.",
      "Overal hangen torenvalken en zitten buizerds op de paaltjes; in een braakbal vind je talloze kleine schedels.",
      "Klein en gedrongen, grijsbruin, met kleine oren in de vacht en een korte staart."
    ] },
    { bron:"Zodion, soortpagina veldmuis", sl:{ i:2, t:"Hij leeft in kolonies met honderden holletjes en kale wisseltjes ertussen." }, wn:[
      "Flevoland, mei. Na een zachte winter.",
      "Een luzerneveld en grasdijken tussen grote akkers.",
      "Op de dijkhelling honderden holletjes van zo'n 3,5 cm, met kale wisseltjes ertussen.",
      "Bij elk gaatje een hoopje afgeknipte halmen; blauwe kiekendieven en velduilen jagen er overdag.",
      "Klein en gedrongen, grijsbruin, met kleine oren in de vacht en een korte staart."
    ] },
    { bron:"Zodion, soortpagina veldmuis", sl:{ i:3, t:"Hij graaft gangen vlak onder het oppervlak, en zijn paadjes zijn in het gras zichtbaar als donkere lijnen." }, wn:[
      "Friesland, maart.",
      "Een droog grasland op een dijk.",
      "Kort gras met veel kleine gaatjes.",
      "Door het gras lopen paadjes die als donkere lijnen zichtbaar zijn, tussen de gaten van ondiepe gangen.",
      "Een dof geel- tot bruingrijze vacht en een korte staart."
    ] },
    { bron:"Zodion, soortpagina veldmuis", sl:{ i:3, t:"In de winter knaagt hij soms aan de schors van jonge bomen." }, wn:[
      "Noord-Brabant, januari.",
      "Een jonge aanplant van bomen in een akkergebied.",
      "De voet van de jonge boompjes, in een grasstrook.",
      "De schors van een paar boompjes is vlak boven de grond afgeknaagd.",
      "Kleine, dofbruine diertjes met een korte staart, die zelden klimmen of springen."
    ] }
  ] },
{ id:"mol", no:null, g:"Z", n:"Mol", s:"Talpa europaea", r:"NB", l:16, zz:null, twin:null,
  h:["OPEN","HALF"], a:["DAG","NACHT"], v:["ONG"], b:["HOL"], w:["ACT"] },
{ id:"bruine-rat", no:null, g:"Z", n:"Bruine rat", s:"Rattus norvegicus", r:"NB", l:40, zz:null, twin:null,
  h:["BEB","STIL"], a:["NACHT"], v:["PLANT","ONG","GEW"], b:["HOL"], w:["ACT"] },
{ id:"huismuis", no:null, g:"Z", n:"Huismuis", s:"Mus musculus", r:"NB", l:16, zz:null, twin:null,
  h:["BEB"], a:["NACHT"], v:["PLANT"], b:["GEB"], w:["ACT"] },
{ id:"muskusrat", no:null, g:"Z", n:"Muskusrat", s:"Ondatra zibethicus", r:"NB", l:55, zz:null, twin:null,
  h:["STIL","MOER"], a:["SCHEMER","NACHT"], v:["PLANT"], b:["HOL"], w:["ACT"] },
{ id:"wasbeer", no:null, g:"Z", n:"Wasbeer", s:"Procyon lotor", r:"NB", l:80, zz:null, twin:null,
  h:["BOS","BEB"], a:["NACHT"], v:["ONG","PLANT","VIS"], b:["BOOM","GEB"], w:["ACT"] },
{ id:"gewone-baardvleermuis", no:109, g:"Z", n:"Gewone baardvleermuis", s:"Myotis mystacinus", r:"HR", l:8, zz:"MA", twin:null,
  h:["HALF","BEB","BOS"], a:["NACHT"], v:["ONG"], b:["GEB","BOOM"], w:["SLAAP"],
  x:"gewone-dwergvleermuis",
  t:"De gewone dwergvleermuis vliegt sneller en schokkeriger, roept rond 45 kHz en heeft een donkerbruine snuit. Een baardvleermuis roept met steile FM-pulsen (Myotis) en heeft een donker gezichtje met een puntige tragus.",
  cs:[
    { sl:{ i:4, t:"Een donker gezicht en donkere oren met een lange, spitse tragus. Hij vliegt kalm in rechte banen langs heggen en bosranden." }, bron:"Zodion, soortpagina gewone baardvleermuis", wn:[
      "Zuid-Nederland, september. Een half uur na zonsondergang langs een holle weg.",
      "Een kleinschalig landschap met heggen, boomgaarden en een dorp met oude boerderijen.",
      "Een houten gevelbetimmering en een spleet achter een luik aan een schuur.",
      "Een dier vliegt kalm in rechte banen langs de heg; op de batdetector zachte, droge tikken.",
      "Klein, met donkerbruin tot zwartig gezicht en oren, en een lange, spitse tragus."
    ] },
    { bron:"Zodion, soortpagina gewone baardvleermuis", sl:{ i:4, t:"Een donkere snuit, korte, spitse oren en een spits oorklepje. Hij is een van de kleinste Myotis-soorten." }, wn:[
      "Zuid-Nederland, februari. In een kalksteengroeve.",
      "Een groeve in een hellingbos aan de rand van een dorp.",
      "Een koude gang met een vochtige wand vol kleine spleetjes.",
      "Iets kleins hangt vrij aan de wand in winterslaap; de vacht zit vol dauwdruppels.",
      "Klein, met een donkere snuit, korte, spitse oren en een spits oorklepje; de buik is licht en grijzig."
    ] },
    { bron:"Zodion, soortpagina gewone baardvleermuis", sl:{ i:3, t:"Hij vliegt zo'n half uur na zonsondergang uit en volgt lijnvormige elementen, zoals paden en bosranden, naar zijn jachtgebied." }, wn:[
      "Limburg, juni.",
      "Een dorp aan de bosrand.",
      "De ruimte achter de betimmering van een gevel.",
      "Een half uur na zonsondergang vliegen een paar tientallen kleine dieren uit en volgen het bospad.",
      "Klein, met een spanwijdte van zo'n 20 cm en korte, donkerbruine oren met een spitse punt."
    ] },
    { bron:"Zodion, soortpagina gewone baardvleermuis", sl:{ i:3, t:"Hij houdt winterslaap van oktober tot maart of april, vooral op ondergrondse plekken zoals kelders, forten en mergelgroeven." }, wn:[
      "Overijssel, februari.",
      "Een landgoed met een kasteel.",
      "Een kelder onder het kasteel.",
      "Aan de wand hangen een paar kleine dieren in winterslaap; ze slapen hier van oktober tot maart of april.",
      "Korte, donkerbruine oren met spitse punten."
    ] }
  ] },
{ id:"amerikaanse-brulkikker", no:null, g:"A", n:"Amerikaanse brulkikker", s:"Lithobates catesbeianus", r:"NB", l:15, zz:null, twin:null,
  h:["STIL"], a:["NACHT","DAG"], v:["GEW","ONG"], b:["WATER"], w:["SLAAP"] },
{ id:"roodwangschildpad", no:null, g:"R", n:"Roodwangschildpad", s:"Trachemys scripta", r:"NB", l:25, zz:null, twin:null,
  h:["STIL","BEB"], a:["DAG"], v:["ONG","PLANT"], b:["WATER"], w:["SLAAP"] },
{ id:"europese-steur", no:402, g:"F", n:"Europese steur", s:"Acipenser sturio", r:"HR", l:200, zz:"ZZ", twin:null,
  h:["STROOM","ZEE"], a:["NACHT","DAG"], v:["ONG"], b:["WATER"], w:["TREK"],
  x:"noordzeehouting",
  t:"De noordzeehouting heeft gewone schubben, een vetvin en een vlezige neuspunt, maar geen rijen beenplaten en geen baarddraden.",
  cs:[
    { sl:{ i:4, t:"Vier baarddraden voor een spitse snuit, vijf rijen benige platen en een ongelijke staartvin." }, bron:"RAVON, soortpagina Europese steur; ARK Rewilding", wn:[
      "Biesbosch, augustus. Op een kade staan medewerkers met tanks op een aanhanger.",
      "Een zoetwatergetijdengebied met kreken en een brede rivierarm.",
      "Een zandige plaat in de stroming, waar het water bij eb snel uitloopt.",
      "Jonge dieren met een zendertje gaan één voor één het water in; ze zwemmen dicht over de bodem weg.",
      "Een spitse snuit met vier baarddraden ervoor, vijf rijen benige platen op het lijf en een ongelijke staartvin."
    ] },
    { bron:"RAVON, soortpagina Europese steur", sl:{ i:4, t:"Rijen benige schilden en een haaiachtige staartvin. Deze oervis ziet er al miljoenen jaren zo uit." }, wn:[
      "Voordelta bij Zeeland, oktober. Een rustige dag op zee.",
      "Ondiepe kustzee met zandbanken.",
      "Het net van een garnalenkotter, vlak over de bodem gesleept.",
      "Tussen de garnalen een dier met een zendermerkje; de visser fotografeert het en zet het direct terug.",
      "Torpedovormig, zo'n halve meter, met een staart met een lange bovenpunt, als bij een haai, en rijen benige schilden op rug en flanken."
    ] },
    { bron:"RAVON, soortpagina Europese steur", sl:{ i:4, t:"24 tot 40 grote knobbels in de rij langs de flank, en vier bekdraden tussen snuitpunt en bek. Een sterlet heeft 56 tot 71 kleine flankplaten." }, wn:[
      "Rotterdam, juni.",
      "Een getijdenrivier met kades en havens, op weg naar zee.",
      "De diepe vaargeul, met een zachte bodem van zand en slib.",
      "Een groot, langgerekt dier met vijf rijen knobbelige beenplaten zoekt met draadjes onder de snuit naar voedsel op de bodem.",
      "In de rij langs de flank 24 tot 40 grote knobbels; vier bekdraden tussen snuitpunt en bek."
    ] },
    { bron:"RAVON, soortpagina Europese steur", sl:{ i:2, t:"Jonge dieren verlaten de rivier op ongeveer anderhalf jaar en groeien op in het estuarium, voordat ze zich langs de kust verspreiden." }, wn:[
      "Zeeland, september.",
      "Een estuarium met zandplaten en geulen.",
      "Een geul met een zandbodem, waar zoet en zout water mengen.",
      "Een jong dier van zo'n 70 cm zoekt met vier draadjes onder de snuit naar wormen en kreeftjes op de bodem.",
      "Een asymmetrische staartvin met een lange bovenlob, en rijen benige knobbels over het lijf."
    ] }
  ] },
{ id:"kleine-modderkruiper", no:null, g:"F", n:"Kleine modderkruiper", s:"Cobitis taenia", r:"NB", l:10, zz:null, twin:null,
  h:["STIL","STROOM"], a:["NACHT"], v:["ONG"], b:["WATER"], w:["ACT"] },
{ id:"bittervoorn", no:null, g:"F", n:"Bittervoorn", s:"Rhodeus amarus", r:"NB", l:7, zz:null, twin:null,
  h:["STIL"], a:["DAG"], v:["PLANT","ONG"], b:["WATER"], w:["ACT"] },
{ id:"snoek", no:null, g:"F", n:"Snoek", s:"Esox lucius", r:"NB", l:80, zz:null, twin:null,
  h:["STIL","MOER"], a:["DAG","SCHEMER"], v:["VIS"], b:["WATER"], w:["ACT"] },
{ id:"aal", no:409, g:"F", n:"Aal", s:"Anguilla anguilla", r:"RL", l:70, zz:"A", twin:null,
  h:["STIL","STROOM","ZEE"], a:["NACHT"], v:["ONG","VIS"], b:["WATER"], w:["SLAAP","TREK"],
  x:"rivierprik",
  t:"Een prik heeft geen kaken maar een ronde zuigmond, geen borstvinnen en een rij van zeven kieuwopeningen achter het oog. Deze soort heeft kaken, borstvinnen vlak achter de kop en één kieuwspleet.",
  cs:[
    { bron:"Sportvisserij Nederland, kennisdocument Europese aal", sl:{ i:3, t:"Jonge dieren trekken in Nederland vooral van maart tot juni de binnenwateren in: 's nachts en met vloed, zodra het water ongeveer 10 °C is." }, wn:[
      "Den Oever, april. Een nacht met vloed.",
      "De Afsluitdijk, waar het zoete water van het IJsselmeer via de spuisluizen de Waddenzee in stroomt.",
      "Het zoute water vlak voor de sluisdeuren.",
      "In het licht van een zaklamp zwemmen duizenden doorzichtige diertjes van 6 tot 9 centimeter tegen de stroom in.",
      "Bijna zonder pigment; alleen op de kop en de staartpunt zit wat kleur."
    ] },
    { bron:"Sportvisserij Nederland, kennisdocument Europese aal", sl:{ i:3, t:"Hij is vooral 's nachts actief en kan over land kruipen naar ander water, zolang zijn huid niet uitdroogt." }, wn:[
      "Friesland, juli. Een warme, vochtige nacht.",
      "Een veenweidepolder met sloten rond een groot meer.",
      "Een sloot met een slibrijke bodem en een oever vol holen tussen het riet.",
      "Een lang, slangachtig dier kruipt uit het water en glijdt over het natte gras naar de volgende sloot.",
      "Rug-, staart- en aarsvin vormen één doorlopende zoom; buikvinnen ontbreken."
    ] },
    { bron:"Sportvisserij Nederland, kennisdocument Europese aal; RAVON, De status van de Europese aal in Nederland", sl:{ i:3, t:"Voor de trek naar de Sargassozee krijgt hij een zilveren buik, zwarte borstvinnen en veel grotere ogen. Hij trekt vooral in donkere, onstuimige nachten met veel afvoer." }, wn:[
      "IJsselmeer, september. Een stormachtige, donkere nacht.",
      "Een groot, zoet meer achter een dijk.",
      "De uitstroom van een gemaal dat polderwater het meer in pompt.",
      "Lange, zilverig glanzende dieren met opvallend grote ogen zwemmen het open water op, richting de sluizen.",
      "Een zilveren buik, een donkere rug en zwarte borstvinnen, en geen buikvinnen."
    ] },
    { bron:"Sportvisserij Nederland, kennisdocument Europese aal", sl:{ i:3, t:"In de winter eet hij vrijwel niets en rust hij ingegraven in de modder. Hij graaft zich staart eerst in, met een kurkentrekkerbeweging." }, wn:[
      "Overijssel, januari.",
      "Uiterwaarden langs een grote rivier, met oude kleiputten.",
      "De bodem van een kleiput, met slib onder een dikke laag rottend blad.",
      "Bij het baggeren komen een paar lange, slijmerige dieren tevoorschijn; ze werken zich staart eerst en draaiend terug de modder in.",
      "Een bruingroene rug, een gelige buik, piepkleine schubben en een bek die doorloopt tot onder het oog."
    ] }
  ] },
{ id:"boomklever", no:544, g:"B", n:"Boomklever", s:"Sitta europaea", r:"VR", l:14, zz:"MA", twin:null,
  h:["BOS","BEB"], a:["DAG"], v:["ONG","PLANT"], b:["BOOM"], w:["ACT"],
  x:"grote-bonte-specht",
  t:"Een specht steunt op zijn staart en klimt alleen omhoog. Deze vogel klimt ook kopje-onder naar beneden en metselt de opening van zijn nestholte met modder kleiner.",
  cs:[
    { sl:{ i:4, t:"Hij loopt kopje-onder langs de stam naar beneden. Geen andere vogel doet dat." }, bron:"Vogelbescherming, soortpagina boomklever", wn:[
      "Utrecht, januari. Een heldere, koude ochtend.",
      "Een landgoed met oude eiken en beuken.",
      "Een spechtenhol waarvan de opening met een rand opgedroogde modder is versmald.",
      "Een luid, fluitend ‘tuut-tuut-tuut’; beukennootjes zitten vastgeklemd in de schors.",
      "Blauwgrijs van boven, oranjebruin van onder, met een zwarte oogstreep; loopt kopje-onder langs de stam."
    ] },
    { bron:"Vogelbescherming, vogelgids boomklever", sl:{ i:3, t:"Hij klemt zaden in een spleet en hakt ze open. Ook smeert hij de ingang van zijn nest met modder kleiner." }, wn:[
      "Den Haag, oktober. Een zonnige ochtend.",
      "Een park met oude eiken.",
      "Een voederplank met zonnebloempitten.",
      "Iets pakt een zonnebloempit, vliegt weg en hakt hem in een spleet in de schors open.",
      "Blauwgrijs met een zwarte oogstreep en een korte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids boomklever", sl:{ i:3, t:"In nestkasten metselt hij met modder een verstevigde rand boven de opening. Het nest bekleedt hij met schilfers dennenschors." }, wn:[
      "Gelderland, april.",
      "Een oud loofwoud met eiken en open plekken.",
      "Een houten nestkast aan een eik, met een dikke laag opgedroogde modder rond en boven de opening.",
      "Een klein dier brengt schilfers dennenschors naar binnen en roept luid en helder fluitend.",
      "Blauwgrijs van boven, oranjebruin van onder, met korte poten en lange klauwen."
    ] },
    { bron:"Vogelbescherming, vogelgids boomklever", sl:{ i:3, t:"Hij loopt langs stammen zowel omhoog als met de kop naar beneden omlaag. De boomkruiper klimt alleen in spiralen omhoog." }, wn:[
      "Overijssel, juli.",
      "Een landgoed met lanen van oude eiken.",
      "De stam van een oude eik langs de laan.",
      "Een klein dier loopt met de kop naar beneden langs de stam omlaag en peutert insecten uit de schors; een bruin diertje op dezelfde stam klimt juist in spiralen omhoog.",
      "Een spitse, dunne snavel, een donkere oogstreep en een korte staart."
    ] }
  ] },
{ id:"kauw", no:533, g:"B", n:"Kauw", s:"Corvus monedula", r:"VR", l:34, zz:"A", twin:null,
  h:["BEB","HALF"], a:["DAG"], v:["ONG","PLANT","GEW"], b:["GEB","BOOM"], w:["ACT"],
  x:"roek",
  t:"De roek is groter, glanzend zwart met een kale, grijswitte snavelbasis en broedt in boomkolonies. Deze soort is kleiner, met een grijze nek en lichte ogen.",
  cs:[
    { sl:{ i:4, t:"Een zilvergrijze achterhals en lichte ogen. Ze vliegen 's avonds in grote groepen naar een slaapplaats." }, bron:"Vogelbescherming, soortpagina kauw", wn:[
      "Deventer, december. Rond de schemering boven de binnenstad.",
      "Een oude stadskern met kerktorens en hoge daken.",
      "Schoorstenen en galmgaten van een toren, vol takjes.",
      "Honderden zwarte dieren vliegen met korte, hoge, metalige roepjes naar een gezamenlijke slaapplaats.",
      "Klein en zwart, met een zilvergrijze achterhals en opvallend lichte ogen."
    ] },
    { bron:"Vogelbescherming, vogelgids kauw", sl:{ i:4, t:"Lichte ogen en een grijze nek. Paren blijven hun leven lang bij elkaar en poetsen elkaars veren." }, wn:[
      "Achterhoek, april. Een zonnige dag.",
      "Een landgoed met oude beuken.",
      "Holtes in oude beuken.",
      "Paren zitten dicht naast elkaar en poetsen elkaars veren.",
      "Klein en zwart, met een grijze nek en lichte ogen."
    ] },
    { bron:"Vogelbescherming, vogelgids kauw", sl:{ i:3, t:"Hij broedt ook in open duinen, zelfs in konijnenholen. Zijn roep is kort en fel." }, wn:[
      "Ameland, mei.",
      "Open duinen met veel konijnen.",
      "Een oud konijnenhol in een duinhelling.",
      "Een paar kleine, donkere dieren vliegen met voer het hol in en uit en roepen kort en fel 'ka!'.",
      "Een grijze nek, bleke ogen en een korte, donkere snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids kauw", sl:{ i:3, t:"Hij is een alleseter die op de grond zoekt, ook naar patatresten. Paren blijven hun leven lang bij elkaar, ook bij het zoeken naar voedsel." }, wn:[
      "Rotterdam, maart.",
      "Een stadsplein met terrassen en een snackbar.",
      "Een afvalbak naast het terras.",
      "Een groepje kleine, donkere dieren loopt over het plein en pikt patatresten op; de paartjes blijven steeds vlak bij elkaar.",
      "Klein en donker, met een lichtgrijze nek, lichte ogen en een vrij lange staart."
    ] }
  ] },
{ id:"zwarte-kraai", no:535, g:"B", n:"Zwarte kraai", s:"Corvus corone", r:"VR", l:47, zz:"A", twin:null,
  h:["OPEN","BEB","HALF"], a:["DAG"], v:["ONG","PLANT","GEW"], b:["BOOM"], w:["ACT"],
  x:"roek",
  t:"De roek heeft een kale, grijswitte snavelbasis, een ‘broekje’ van losse veren en broedt in kolonies. Deze soort heeft een bevederde snavelbasis en broedt in paren met een eigen territorium.",
  cs:[
    { sl:{ i:4, t:"Een bevederde snavelbasis. Bij de roek is die kaal en grijswit." }, bron:"Vogelbescherming, soortpagina zwarte kraai", wn:[
      "Friesland, november. Na een stormnacht.",
      "Open weidegebied met verspreide bomenrijen langs de boerderijen.",
      "Een los takkennest hoog in een solitaire es, al jaren in gebruik.",
      "Een paar dat samen een buizerd wegjaagt; een schor, herhaald krassen.",
      "Geheel zwart met een zware snavel waarvan de basis is bevederd."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte kraai", sl:{ i:4, t:"Een bevederde snavelbasis en een recht afgesneden staart. De raaf is veel groter en heeft een wigvormige staart." }, wn:[
      "Den Bosch, april. Een zonnige ochtend.",
      "Een woonwijk met plantsoenen en grasvelden.",
      "Een nest hoog in een plataan.",
      "Iets groots en zwarts rooft een ei uit een merelnest terwijl kleine zangers alarm slaan; het paar blijft het hele jaar in zijn territorium.",
      "Geheel zwart, met een bevederde snavelbasis en een recht afgesneden staart."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte kraai", sl:{ i:3, t:"Zijn nest is een stevig bouwwerk van takken en modder, met een zachte voering. Soms zit er ook afval in, zoals papier of ijzerdraad. Hij broedt ook in hoogspanningsmasten." }, wn:[
      "Flevoland, april.",
      "Een open akkerland met een rij hoogspanningsmasten.",
      "Een groot takkennest hoog in een mast, met modder ertussen en een voering van wol; er steken ook papier en ijzerdraad uit.",
      "Een groot, donker dier zit op het nest; als je dichterbij komt, vliegt het weg met een laag en schor gekras.",
      "Helemaal donker, ook de snavel en de poten, met een hoekige staart."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte kraai", sl:{ i:3, t:"Hij eet aas en profiteert van verkeersslachtoffers langs wegen. Na de broedtijd zoekt hij graag soortgenoten op." }, wn:[
      "Noord-Brabant, oktober.",
      "Een drukke provinciale weg door akkerland.",
      "De berm naast een doodgereden haas.",
      "Een groepje grote, donkere dieren eet van het kadaver en vliegt pas op het laatste moment op voor het verkeer.",
      "Een zware snavel met een bevederde basis en een recht afgesneden staart."
    ] }
  ] },
{ id:"grauwe-gans", no:501, g:"B", n:"Grauwe gans", s:"Anser anser", r:"VR", l:80, zz:"A", twin:null,
  h:["MOER","OPEN","STIL"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["ACT"],
  x:"eidereend",
  t:"Een eidereend is een zee-eend die schelpdieren duikt, met een wigvormige kop en een man in zwart-wit. Deze soort graast in groepen op land en heeft een oranje snavel en roze poten.",
  cs:[
    { sl:{ i:4, t:"Een oranje snavel en vleeskleurige poten. Hij roept een luid, rauw 'ga-ga-ga'." }, bron:"Vogelbescherming en Sovon, soortpagina grauwe gans", wn:[
      "Zuid-Holland, december. Een grijze, windstille dag.",
      "Graslanden en oogstakkers langs een groot rietmoeras.",
      "Een ondergelopen perceel met plassen en afgegraasde graszode.",
      "Honderden grazende dieren; overal lange, groene keutels en een luid, rauw ‘ga-ga-ga’.",
      "Grijsbruin, groot, met een oranje snavel en vleeskleurige poten."
    ] },
    { bron:"Vogelbescherming, vogelgids grauwe gans", sl:{ i:4, t:"Een oranje snavel en roze poten. Na het broeden verliest hij al zijn slagpennen tegelijk en kan hij een tijd niet vliegen." }, wn:[
      "Oostvaardersplassen, juni. Een warme dag.",
      "Een groot moeras met plassen en rietland.",
      "Ondiep water langs een rietkraag.",
      "Honderden grote, grijze dieren kunnen tijdelijk niet vliegen omdat ze hun slagpennen vervangen; ouderparen zwemmen met gele kuikens.",
      "Grijsbruin, met een oranje snavel en roze poten."
    ] },
    { bron:"Vogelbescherming, vogelgids grauwe gans", sl:{ i:3, t:"Hij broedt in Nederland in moerassen, maar soms ook bij verkeersknooppunten. Paren blijven hun leven lang samen." }, wn:[
      "Utrecht, april.",
      "Een groot verkeersknooppunt met bermen en vijvers.",
      "Een rietkraag op een eilandje in een vijver tussen de opritten.",
      "Een groot, grijsbruin dier zit op een nest in het riet; de partner staat er de hele dag vlak naast.",
      "Een stevige, oranjeroze snavel en oranjeroze poten; kop en hals zijn iets lichter dan het lijf."
    ] },
    { bron:"Vogelbescherming, vogelgids grauwe gans", sl:{ i:3, t:"In de winter eet hij ook oogstresten zoals maïs. De jongen blijven tot in de winter bij het gezin." }, wn:[
      "Friesland, december.",
      "Een akkergebied met geoogste maïspercelen.",
      "Een maïsstoppelveld met achtergebleven kolven.",
      "Honderden grote, grijsbruine dieren eten maïsresten; jongen van dit jaar lopen nog steeds bij hun ouders.",
      "In de vlucht tweekleurige ondervleugels: donker met een lichtgrijze voorrand."
    ] }
  ] },
{ id:"tuimelaar", no:150, g:"Z", n:"Tuimelaar", s:"Tursiops truncatus", r:"HR", l:300, zz:"ZZ", twin:null,
  h:["ZEE"], a:["DAG","NACHT"], v:["VIS"], b:["WATER"], w:["ACT"],
  x:"bruinvis",
  t:"Een bruinvis is veel kleiner (tot 1,8 m), heeft een lage driehoekige rugvin, geen snavel, en zwemt meestal alleen of met z'n tweeën zonder te springen.",
  cs:[
    { sl:{ i:4, t:"Een korte, duidelijke snavel en een hoge, sikkelvormige rugvin. Hij springt vaak hoog uit het water." }, bron:"Atlas van de Nederlandse zoogdieren (2016), tuimelaar", wn:[
      "Waddenzee bij Den Helder, augustus. Vanaf de veerboot.",
      "Een zeegat tussen twee eilanden met sterke stroming.",
      "Vlak langs de boeg, waar de boot een golf opstuwt.",
      "Een groepje van zo'n tien dieren dat hoog uit het water springt en op de boeggolf meesurft.",
      "Grijs, zo'n drie meter lang, met een korte, duidelijke snavel en een hoge, sikkelvormige rugvin."
    ] },
    { bron:"Atlas van de Nederlandse zoogdieren (2016), tuimelaar", sl:{ i:4, t:"Groot, zo'n drie meter, met een korte snavel en een hoge sikkelvin. Groepen jagen samen op scholen vis." }, wn:[
      "Noordzeekust bij Scheveningen, september. Vanaf de pier.",
      "Ondiepe kustzee met scholen haring en zandspiering.",
      "Een zone net achter de branding, op een paar honderd meter van het strand.",
      "Een groep van een stuk of twintig grote dieren die samen een school vissen opdrijven; ze springen helemaal uit het water.",
      "Groot en egaal leigekleurd, zo'n drie meter, met een korte, duidelijke snavel en een hoge, sikkelvormige rugvin."
    ] },
    { bron:"Atlas van de Nederlandse zoogdieren (2016), tuimelaar; Zodion, Basisrapport Rode Lijst Zoogdieren 2020", sl:{ i:4, t:"Een korte, duidelijke snavel en een hoge, sikkelvormige rugvin; hij is veel groter dan een bruinvis." }, wn:[
      "Kust van Zeeland, november. Na een storm uit het noordwesten.",
      "Een breed zandstrand aan de Noordzee.",
      "De vloedlijn, tussen aangespoeld zeewier en schelpen.",
      "Een groot, glad dier van bijna drie meter dat dood is aangespoeld; strandingsonderzoekers meten het op.",
      "Egaal grijs met een korte, duidelijke snavel en een hoge, sikkelvormige rugvin."
    ] },
    { bron:"Atlas van de Nederlandse zoogdieren (2016), tuimelaar; Zodion, Zoogdier 20(4) 2009", sl:{ i:4, t:"Een grote, egaal grijze soort met een korte snavel en een hoge sikkelvin, die in groepjes dicht onder de kust zwemt." }, wn:[
      "Noordzeekust bij IJmuiden, juni. Vanaf de pier.",
      "Water bij een havenmond, waar schepen in- en uitvaren.",
      "De vaargeul tussen de pieren.",
      "Een groepje van een stuk of tien grote dieren dat met een binnenkomend schip mee de havenmond in zwemt; af en toe springt er een helemaal uit het water.",
      "Egaal grijs, zo'n drie meter, met een korte, duidelijke snavel en een hoge, sikkelvormige rugvin."
    ] }
  ] },
{ id:"huiskat", no:null, g:"Z", n:"Huiskat", s:"Felis catus", r:"NB", l:75, zz:null, twin:null,
  h:["BEB","HALF"], a:["NACHT","SCHEMER"], v:["GEW"], b:["GEB"], w:["ACT"] },
{ id:"beverrat", no:null, g:"Z", n:"Beverrat", s:"Myocastor coypus", r:"NB", l:90, zz:null, twin:null,
  h:["STIL","MOER"], a:["SCHEMER","NACHT"], v:["PLANT"], b:["HOL"], w:["ACT"] },
{ id:"middelste-groene-kikker", no:315, g:"A", n:"Bastaardkikker", s:"Pelophylax kl. esculentus", r:"BAL", l:7, zz:"A", twin:"poelkikker",
  h:["STIL","MOER"], a:["DAG"], v:["ONG"], b:["WATER"], w:["SLAAP"],
  x:"meerkikker",
  t:"De meerkikker is groter, vaak olijfbruiner, heeft grijze tot donkere kwaakblazen en zit vooral in grote, voedselrijke wateren. Het tweelingsoortverschil met de poelkikker zit in de hielknobbel: bij de poelkikker groot en halfrond.",
  cs:[
    { sl:{ i:4, t:"Een middelgrote hielknobbel: precies tussen poel- en meerkikker in." }, bron:"RAVON, soortpagina bastaardkikker", wn:[
      "Bij Den Bosch, mei. Een warme middag.",
      "Een boerensloot en een poel in een weidegebied met houtwallen.",
      "Een zonnige oever met kroos en drijvende waterplanten.",
      "Luid gekwaak in koor; mannetjes met lichtgrijze kwaakblazen naast de mondhoeken.",
      "Groen met donkere vlekken en een lichte rugstreep; middelgrote hielknobbel."
    ] },
    { bron:"RAVON, soortpagina bastaardkikker", sl:{ i:4, t:"Hij is een kruising tussen poel- en meerkikker, en zijn kenmerken liggen daar precies tussenin." }, wn:[
      "Utrecht, augustus. Een warme dag.",
      "Een veenweidepolder met smalle sloten.",
      "Een slootkant met kroos en waterlelies.",
      "Groene diertjes op de oever springen met een plons het water in.",
      "Groen met donkere vlekken, en kenmerken die precies tussen die van de poel- en meerkikker in liggen."
    ] },
    { bron:"RAVON, soortpagina bastaardkikker", sl:{ i:4, t:"Een scheve graafknobbel van 40 tot 50 procent van de teen, precies tussen poel- en meerkikker in. Zekerheid krijg je alleen door hem te vangen." }, wn:[
      "Gelderland, half mei. Een warme middag.",
      "Een landgoed met een vijver en een paar poelen.",
      "Drijvende en ondergedoken planten een eind uit de oever.",
      "Tussen de planten verder van de kant hangen eiklompen; aan de oever roepen mannetjes met grijze kwaakblazen.",
      "Een gevangen dier: groen met donkere vlekken en een gemarmerde buik; de scheve graafknobbel is 40 tot 50% van de teen."
    ] },
    { bron:"RAVON, soortpagina bastaardkikker", sl:{ i:3, t:"Groene kikkers komen vanaf maart uit hun winterkwartier, meestal later dan de bruine kikker en de heikikker." }, wn:[
      "Noord-Brabant, maart. De eerste zachte dagen.",
      "Een kleinschalig landschap met slootjes en een paar vijvers.",
      "Een zonnige oever met dood riet, waar al eiklompen in het water liggen.",
      "De eerste groene dieren duiken op, een paar weken later dan de soorten waarvan de eiklompen er al liggen.",
      "Groen tot bruin met een lichtgroene middenstreep, lange achterpoten en grijze kwaakblazen."
    ] }
  ] },
{ id:"rivierprik", no:null, g:"F", n:"Rivierprik", s:"Lampetra fluviatilis", r:"NB", l:35, zz:null, twin:null,
  h:["STROOM","ZEE"], a:["NACHT"], v:["GEW"], b:["WATER"], w:["ACT"] },
{ id:"rivierdonderpad", no:null, g:"F", n:"Rivierdonderpad", s:"Cottus perifretum", r:"NB", l:12, zz:null, twin:null,
  h:["STROOM","STIL"], a:["NACHT"], v:["ONG"], b:["WATER"], w:["ACT"] },
{ id:"spiering", no:null, g:"F", n:"Spiering", s:"Osmerus eperlanus", r:"NB", l:20, zz:null, twin:null,
  h:["STIL","ZEE"], a:["DAG"], v:["ONG","VIS"], b:["WATER"], w:["ACT"] },
{ id:"witte-kwikstaart", no:558, g:"B", n:"Witte kwikstaart", s:"Motacilla alba", r:"VR", l:18, zz:"A", twin:null,
  h:["BEB","OPEN"], a:["DAG"], v:["ONG"], b:["GEB","STEEN"], w:["ACT","TREK"],
  x:"grote-gele-kwikstaart",
  t:"De grote gele kwikstaart heeft een gele onderstaartdek en buik, een langere staart en zit bij stromend water. Deze soort is zwart-wit-grijs en zit overal waar kort gras of verharding is.",
  cs:[
    { sl:{ i:3, t:"In de herfst en winter slapen ze met tientallen samen op verlichte, warme plekken, zoals kasdaken en tankstations." }, bron:"Vogelbescherming, soortpagina witte kwikstaart", wn:[
      "Westland, oktober. Aan het eind van de middag.",
      "Een kassengebied met erven, parkeerterreinen en sloten.",
      "Een kasdak en de verlichte overkapping van een tankstation.",
      "Tientallen kleine dieren komen met een scherp ‘tsli-wiet’ binnen en gaan samen slapen.",
      "Slank, grijs-wit-zwart, met een lange staart die voortdurend op en neer wipt."
    ] },
    { bron:"Vogelbescherming, vogelgids witte kwikstaart", sl:{ i:4, t:"Grijs, zwart en wit met een zwarte bef. Hij trippelt snel en wipt steeds met zijn staart." }, wn:[
      "Drenthe, april. Een zonnige ochtend.",
      "Een boerenerf naast een weiland.",
      "Een nis in een houtstapel bij de schuur.",
      "Iets slanks trippelt snel over het erf, rent achter vliegjes aan en wipt met de staart.",
      "Grijs, zwart en wit, met een zwarte bef en een wit gezicht."
    ] },
    { bron:"Vogelbescherming, vogelgids witte kwikstaart", sl:{ i:3, t:"Hij loopt achter ploegen en trekkers aan om insecten op te schrikken. Rond maart komen er veel tegelijk terug uit het zuiden; dan zoeken ze eerst nat grasland op." }, wn:[
      "Overijssel, maart.",
      "Drassige weilanden langs een rivier.",
      "Een perceel waar een trekker aan het ploegen is.",
      "Tientallen slanke, grijs-zwarte dieren lopen achter de ploeg aan en rennen achter opgeschrikte insecten aan; ze zijn net terug uit het zuiden.",
      "Een zwarte keel, een lichte gezichtsvlek, lichte vleugelstrepen en een lang achtereind dat voortdurend op en neer wipt."
    ] },
    { bron:"Vogelbescherming, vogelgids witte kwikstaart", sl:{ i:3, t:"Hij nestelt ook in de zeereep en in half-open nestkasten. Jonge dieren zijn valer, met veel licht op de kop." }, wn:[
      "Texel, juni.",
      "De zeereep met helm en een strandopgang.",
      "Een half-open nestkast tegen een strandpaviljoen.",
      "Een ouder brengt muggen en vliegjes naar de kast; vier uitgevlogen jongen met een vale, lichte kop zitten op het dak.",
      "Een mannetje: een zwarte keel en kruin, een grijze rug en een schelle roep, 'tsi-tsick!'."
    ] }
  ] },
{ id:"roodborsttapuit", no:554, g:"B", n:"Roodborsttapuit", s:"Saxicola rubicola", r:"VR", l:12, zz:"MA", twin:null,
  h:["HEI","DUIN","OPEN"], a:["DAG"], v:["ONG"], b:["VEG"], w:["ACT","TREK"],
  x:"tapuit",
  t:"De tapuit staat rechtop op de grond, heeft een witte stuit met een zwarte T op de staart en broedt in konijnenholen. Deze soort zit op toppen van struikjes en broedt op de grond in de vegetatie.",
  cs:[
    { sl:{ i:3, t:"Een droog 'wiet-tek-tek', alsof je twee steentjes tegen elkaar slaat. Hij zit graag op de hoogste top van een struik." }, bron:"Vogelbescherming en Sovon, soortpagina roodborsttapuit", wn:[
      "Kempen, september. Na een koude nacht.",
      "Een heideterrein met verspreide brem en jonge berken.",
      "De hoogste top van een bremstruik langs een zandpad.",
      "Een droog ‘wiet-tek-tek’, alsof er twee steentjes tegen elkaar worden geslagen.",
      "Klein en gedrongen; een man met zwarte kop, witte halsvlek en oranjerode borst."
    ] },
    { bron:"Vogelbescherming, vogelgids roodborsttapuit", sl:{ i:4, t:"Het mannetje heeft een zwarte kop, een witte halsvlek en een oranjerode borst." }, wn:[
      "Duinen bij Den Haag, april. Een zonnige dag.",
      "Open duin met duindoorn en braam.",
      "De top van een duindoornstruik.",
      "Een mannetje zit op het hoogste puntje, vliegt op met een kort liedje en duikt dan omlaag naar een rups.",
      "Klein, met een zwarte kop, witte halsvlek en oranjerode borst."
    ] },
    { bron:"Vogelbescherming, vogelgids roodborsttapuit", sl:{ i:3, t:"Het nest ligt goed verborgen op of net boven de grond in dichte begroeiing. Jonge dieren zijn gestreept en goed gecamoufleerd." }, wn:[
      "Veluwe, juni.",
      "Een heideveld tegen een bosrand.",
      "Een dichte pol heide aan de voet van een jonge den.",
      "Een ouder vliegt met een langpootmug laag de pol in; op een takje erboven zit een gestreept, lichtbruin jong.",
      "Een mannetje met een zwarte kop, witte halszijden, een oranje voorkant en witte vleugelvlekken."
    ] },
    { bron:"Vogelbescherming, vogelgids roodborsttapuit", sl:{ i:3, t:"In zachte winters overwinteren sommige dieren in Nederland, vooral in kleinschalig cultuurlandschap." }, wn:[
      "Achterhoek, januari. Een zachte winter.",
      "Een kleinschalig landschap met sloten en ruige bermen.",
      "Een ruige slootkant met een paar hoge, droge stengels.",
      "Een paartje zit om beurten boven op een paaltje en een hoge stengel, en vangt van daaruit iets op de grond.",
      "Een vrouwtje: bruin gestreept van boven, met een oranje keel en voorkant en een witte vleugelvlek."
    ] }
  ] },
{ id:"grutto", no:516, g:"B", n:"Grutto", s:"Limosa limosa", r:"VR", l:40, zz:"MA", twin:null,
  h:["OPEN","MOER"], a:["DAG"], v:["ONG"], b:["GROND"], w:["TREK"],
  x:"rosse-grutto",
  t:"De rosse grutto heeft een licht opgewipte snavel, kortere poten en in de vlucht geen witte vleugelstreep, en leeft vooral op het wad. Deze soort heeft een rechte snavel, lange poten en in de vlucht een brede witte vleugelstreep en een zwarte staartband.",
  cs:[
    { sl:{ i:4, t:"Een lange, rechte snavel en in de vlucht een brede witte vleugelstreep. Hij roept zijn eigen naam." }, bron:"Vogelbescherming en Sovon, soortpagina grutto", wn:[
      "Friesland, juli. Het broedseizoen is net voorbij.",
      "Een ondiep plasdras-perceel naast kruidenrijk, laat gemaaid grasland.",
      "Een slikkige rand met ondiep water, waar er honderden samen staan.",
      "Een verzamelplaats voor de trek naar het zuiden; een luid, nasaal en ritmisch herhaald roepen.",
      "Lange poten, een lange rechte snavel en in de vlucht een brede witte vleugelstreep."
    ] },
    { bron:"Vogelbescherming, vogelgids grutto", sl:{ i:4, t:"Een oranjebruine hals en borst en een lange, rechte snavel. De wulp heeft een gebogen snavel." }, wn:[
      "Zuidwest-Friesland, april. Een winderige dag.",
      "Bloemrijk grasland met een hoog waterpeil.",
      "Een paaltje bij een greppel.",
      "Iets zit luid roepend op een paaltje en valt een kraai aan die over het weiland vliegt.",
      "Oranjebruine hals en borst, een lange rechte snavel en lange poten."
    ] },
    { bron:"Vogelbescherming, vogelgids grutto", sl:{ i:3, t:"Vanaf februari keert hij terug en verzamelt hij zich eerst bij ondiepe plassen en natte weilanden." }, wn:[
      "Noord-Holland, eind februari.",
      "Een veenweidegebied.",
      "Een ondiepe plas-drasplek in een weiland.",
      "Honderden slanke, hoogpotige dieren staan in het ondiepe water; ze zijn net terug uit West-Afrika.",
      "Een lange, rechte snavel; in de vlucht een brede witte vleugelstreep en een zwarte staartband."
    ] },
    { bron:"Vogelbescherming, vogelgids grutto", sl:{ i:3, t:"De kuikens hebben insecten nodig uit kruidenrijk grasland, en het gras mag pas gemaaid worden als ze kunnen vliegen." }, wn:[
      "Zuid-Holland, eind mei.",
      "Een kruidenrijk hooiland dat nog niet gemaaid is.",
      "Hoog gras met boterbloemen en zuring, vol langpootmuggen.",
      "Uit het gras steken kleine, donzige kuikens hun kop; de ouders staan luid roepend op paaltjes en vallen een reiger aan.",
      "Een oranjebruine hals, lange poten en een lange, rechte snavel."
    ] }
  ] },
{ id:"merel", no:548, g:"B", n:"Merel", s:"Turdus merula", r:"VR", l:25, zz:"A", twin:null,
  h:["BEB","BOS","HALF"], a:["DAG","SCHEMER"], v:["ONG","PLANT"], b:["VEG"], w:["ACT"],
  x:"spreeuw",
  t:"De spreeuw heeft in de winter lichte stippen, het hele jaar een korte staart en loopt kwiek in groepen. Deze soort is effen zwart (man) of donkerbruin (vrouw), wipt alleen over het gazon en woelt bladeren om.",
  cs:[
    { sl:{ i:4, t:"Het mannetje is zwart met een oranjegele snavel en oogring. Bij onraad slaat hij luid alarm." }, bron:"Vogelbescherming, soortpagina merel", wn:[
      "Amsterdam, december. In de schemering.",
      "Stadstuinen en een park met struikgewas.",
      "Een bladerdek onder een hulst vol rode bessen.",
      "Ritselend omgewoelde bladeren; een luid, opgewonden alarm ‘tsjak-tsjak-tsjak’.",
      "Een zwarte vogel met een oranjegele snavel en oogring."
    ] },
    { bron:"Vogelbescherming, vogelgids merel", sl:{ i:4, t:"Hij staat op het gazon met scheve kop te luisteren en trekt dan een worm uit de grond." }, wn:[
      "Utrecht, maart. Vroeg in de ochtend.",
      "Een woonwijk met gazons en heggen.",
      "Klimop tegen een schutting.",
      "Vanaf de nok van een dak klinkt een melodieus, fluitend lied; op het gazon staat er één met scheve kop te luisteren en trekt een worm uit de grond.",
      "Het mannetje is zwart met een gele snavel; het vrouwtje donkerbruin."
    ] },
    { bron:"Vogelbescherming, vogelgids merel", sl:{ i:3, t:"In 2017–2019 daalde het aantal met bijna een derde, waarschijnlijk door sterfte aan het usutuvirus." }, wn:[
      "Utrecht, augustus.",
      "Een woonwijk met tuinen en plantsoenen.",
      "Een gazon onder een dichte heg.",
      "Bewoners vinden een paar dode zwarte dieren in hun tuin, zonder zichtbare verwonding; er wordt een virusziekte vermoed.",
      "Een mannetje: helemaal zwart met een gele snavel en oogring."
    ] },
    { bron:"Vogelbescherming, vogelgids merel", sl:{ i:3, t:"Het nest is een stevige kom, vanbinnen afgewerkt met modder. De eieren zijn groen met roodbruine spikkels." }, wn:[
      "Den Haag, mei.",
      "Een stadstuin met een schutting en struiken.",
      "Een komvormig nest van droog gras en takjes in de klimop, aan de binnenkant afgewerkt met modder.",
      "In het nest liggen vier groene eitjes met roodbruine spikkels; in de tuin voert een zwart mannetje intussen uitgevlogen jongen.",
      "Het vrouwtje is donkerbruin met een lichtere, gestreepte voorkant."
    ] }
  ] },
{ id:"scholekster", no:560, g:"B", n:"Scholekster", s:"Haematopus ostralegus", r:"VR", l:42, zz:"MA", twin:null,
  h:["ZEE","OPEN","BEB"], a:["DAG"], v:["ONG"], b:["GROND","GEB"], w:["ACT","TREK"],
  x:"kievit",
  t:"De kievit heeft een lange, smalle kuif, een groenglanzende rug en brede, ronde vleugels. Deze soort heeft geen kuif, maar een lange, oranjerode snavel en roze poten.",
  cs:[
    { sl:{ i:3, t:"Anders dan andere steltlopers voert hij zijn jongen. Daardoor kan hij op een plat dak broeden en het voedsel op grasvelden in de buurt halen." }, bron:"Vogelbescherming, factsheet Scholekster op het dak; Sovon, soortinformatie", wn:[
      "Leeuwarden, mei. Een warme middag.",
      "Een nieuwbouwwijk met kantoren, sportvelden en grasbermen.",
      "Een plat grinddak van een sporthal, zo'n acht meter hoog.",
      "In het grind een ondiep kuiltje met drie eieren; telkens vliegt er een ouder met een worm in de snavel van het grasveld naar het dak, met een luid, hoog ‘te-piet!’.",
      "Een stevige zwart-witte vogel met een lange, oranjerode snavel en roze poten."
    ] },
    { bron:"Vogelbescherming, vogelgids scholekster", sl:{ i:2, t:"In de winter eet hij vooral schelpdieren, zoals mosselen, kokkels en nonnetjes, die hij met zijn snavel openwrikt." }, wn:[
      "Waddenzee bij Holwerd, januari. Laagwater, een koude ochtend.",
      "Uitgestrekte droogvallende platen, met achter de dijk een kwelder.",
      "Een mosselbank die net droogvalt.",
      "Honderden stevige zwart-witte dieren tikken en wrikken tussen de schelpen; bij opkomend water vliegen ze in grote, luid roepende groepen naar de kwelder.",
      "Een lange, oranjerode snavel en roze poten; in de vlucht witte vleugelstrepen en een zwart-witte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids scholekster; Sovon, soortinformatie", sl:{ i:3, t:"In het voorjaar bezet hij zijn broedplaats met een opvallende baltsvlucht met langzame vleugelslagen en een luid, hoog ‘te-piet!’." }, wn:[
      "Zuid-Holland, eind maart.",
      "Een open polder met grasland en akkers.",
      "Een net geploegde akker naast een brede sloot.",
      "Twee dieren lopen luid en snel roepend naast elkaar met de snavel omlaag; daarna vliegt er een met langzame, vlinderachtige vleugelslagen rondjes boven het land.",
      "Zwart-wit, met een lange, oranjerode snavel en roze poten."
    ] },
    { bron:"Vogelbescherming, factsheet Scholekster op het dak", sl:{ i:3, t:"Na een tijd springen de jongen van het dak en lopen ze op straat of gazons. De ouders roepen dan luid tot het gevaar weg is." }, wn:[
      "Utrecht, juni. Een zonnige ochtend.",
      "Een woonwijk met flats, een trapveldje en gazons.",
      "Een stoep langs de gevel van een flat met een plat dak.",
      "Een donzig kuiken loopt over de stoep; een ouder vliegt luid alarmerend rond tot een kat het trapveldje weer verlaat.",
      "De ouder landt bij het kuiken met een regenworm in een lange, oranjerode snavel; zwart-wit verenkleed en roze poten."
    ] }
  ] },
{ id:"houtduif", no:517, g:"B", n:"Houtduif", s:"Columba palumbus", r:"VR", l:41, zz:"A", twin:null,
  h:["BEB","OPEN","BOS"], a:["DAG"], v:["PLANT"], b:["BOOM"], w:["ACT"],
  x:"kauw",
  t:"De kauw is zwart met een grijze nek en roept ‘kja’. Deze soort is blauwgrijs en roze, heeft witte halsvlekken en koert zacht.",
  cs:[
    { sl:{ i:4, t:"Een witte halsvlek en in de vlucht een witte vleugelband. Zijn nest is een dun, doorzichtig vlondertje." }, bron:"Vogelbescherming, soortpagina houtduif", wn:[
      "Zeeland, november. Een oogstakker na de herfstbewerking.",
      "Akkerland met bomenrijen en kleine bosjes.",
      "Een dunne, doorzichtige ‘vlonder’ van takjes in een conifeer.",
      "Grote groepen op een koolveld; bij het opvliegen klapperen de vleugels luid.",
      "Blauwgrijs, met een roze borst, witte halsvlek en in de vlucht een witte vleugelband."
    ] },
    { bron:"Vogelbescherming, vogelgids houtduif", sl:{ i:4, t:"Bij de balts klimt hij omhoog, klapt luid met de vleugels en glijdt dan omlaag. Hij is de grootste duif van Nederland." }, wn:[
      "Haarlem, mei. Een zonnige dag.",
      "Een park met grote bomen.",
      "Een plataan langs een vijver.",
      "Hij klimt steil omhoog in de lucht, klapt luid met de vleugels en glijdt dan omlaag.",
      "Blauwgrijs, met een witte halsvlek en witte vleugelband."
    ] },
    { bron:"Vogelbescherming, vogelgids houtduif", sl:{ i:3, t:"In de herfst en winter eet hij soms in grote aantallen eikels in eikenbossen." }, wn:[
      "Veluwe, oktober.",
      "Een groot loofwoud met veel oude eiken.",
      "De bodem onder de eiken, bezaaid met eikels.",
      "Tientallen grote, grijze dieren lopen langs de bosrand onder de eiken en pikken eikels op; bij het opvliegen klappen hun vleugels luid.",
      "Een brede roze voorkant, een witte vlek in de hals en een witte vleugelband."
    ] },
    { bron:"Vogelbescherming, vogelgids houtduif", sl:{ i:3, t:"Hij eet op de grond, dus zaad in de winter strooi je beter ook los op de grond. Zijn zang is een laag, zwaar koeren." }, wn:[
      "Groningen, januari. Een vriesdag.",
      "Een dorpstuin met een voedersilo en struiken.",
      "De grond onder de voedersilo, waar zaad is gestrooid.",
      "Twee forse, grijze dieren lopen onder de silo en eten het gestrooide zaad; aan de silo zelf komen ze niet.",
      "Een laag, zwaar koeren vanuit een hoge boom, een roze voorkant en een witte halsvlek."
    ] }
  ] },
{ id:"patrijs", no:559, g:"B", n:"Patrijs", s:"Perdix perdix", r:"VR", l:30, zz:"MA", twin:null,
  h:["OPEN","HALF"], a:["DAG"], v:["PLANT","ONG"], b:["VEG"], w:["ACT"],
  x:"kwartel",
  t:"De kwartel is nauwelijks groter dan een mus, trekt in de winter weg en laat zich bijna nooit zien; je hoort vooral zijn ‘kwik-me-dit’. Deze soort is groter en gedrongen, met een grijze borst, een oranjebruin gezicht en een donkerbruine vlek op de buik, en blijft het hele jaar.",
  cs:[
    { sl:{ i:4, t:"Een oranjebruin gezicht en een grote donkerbruine vlek op de grijze buik. In de winter blijven families samen in kleine groepjes." }, bron:"Sovon en Vogelbescherming, soortpagina patrijs", wn:[
      "Oost-Brabant, januari. Er ligt een dun laagje sneeuw.",
      "Kleinschalig akkerland met hagen, ruige slootkanten en een bloemenblok.",
      "Een overjarige akkerrand met distels en zaaddragende kruiden, naast een perceel wintertarwe.",
      "In de sneeuw een rij kuiltjes dicht bij elkaar. Een groepje van tien gedrongen dieren vliegt laag en snorrend op en roept daarbij.",
      "Grijs en gedrongen, ± 30 cm, met een oranjebruin gezicht, kastanjebruine flankstrepen en een grote donkerbruine vlek op de buik."
    ] },
    { sl:{ i:3, t:"Een legsel van vijftien eieren in een kuiltje in de vegetatie: weinig soorten leggen er zoveel. De kuikens leven eerst alleen van insecten." }, bron:"Sovon en Vogelbescherming, soortpagina patrijs", wn:[
      "Zeeuws-Vlaanderen, juni.",
      "Een akkerbouwgebied met gerst, brede onbespoten akkerranden en slootkanten vol kruiden.",
      "Een goed verborgen kuiltje onder hoog gras in een slootkant, direct naast een gerstperceel.",
      "In het nest vijftien olijfbruine eieren. Een paar weken later loopt een ouderpaar met een rij donzige kuikens langs de akkerrand en pikt naar insecten.",
      "Grijsbruin gestreept, met een grijze borst, een oranjebruine keel en wangen en een roodbruine staart die in de vlucht opvalt."
    ] },
    { bron:"Vogelbescherming, vogelgids patrijs", sl:{ i:2, t:"Verhoogde stroken met gras en kruiden, keverbanken, en heggen helpen hem. De jongen blijven tot in de winter bij de ouders." }, wn:[
      "Zeeland, december.",
      "Een open akkergebied met jonge heggen.",
      "Een verhoogde strook van zo'n 3 meter breed, ingezaaid met gras en kruiden, midden tussen twee akkers.",
      "Een groep van twaalf gedrongen, grijsbruine dieren vliegt laag op uit de strook en laat een roodbruine staart zien.",
      "Een oranjebruin gezicht, kastanjebruine flankstrepen en een grote donkere vlek op de buik."
    ] },
    { bron:"Vogelbescherming, vogelgids patrijs", sl:{ i:3, t:"Een patrijs die in juli nog eieren legt, is meestal aan een tweede poging bezig. Een nat voorjaar overleven veel kuikens niet." }, wn:[
      "Achterhoek, juli. Na weken met veel regen.",
      "Een kleinschalig akkerland met ruige slootkanten.",
      "Dichte begroeiing in een kruidenrijke akkerrand.",
      "In de begroeiing ligt een nieuw legsel van veertien eieren; het eerste nest van dit paar ging eerder dit jaar verloren.",
      "Grijsbruin gestreept, met een grijze voorkant en een oranjebruine keel; jongen zijn helemaal bruin gestreept."
    ] }
  ] },
/* update 47: lijkers bij ‘Verwar niet met’ (kievit, grutto, patrijs). Beschermd, maar nog zonder casus en niet te gokken (lk). */
{ id:"goudplevier", no:null, g:"B", n:"Goudplevier", s:"Pluvialis apricaria", r:"VR", lk:true, l:27, zz:null, twin:null,
  h:["OPEN"], a:["DAG","NACHT"], v:["ONG"], b:["GROND"], w:["TREK"] },
{ id:"rosse-grutto", no:null, g:"B", n:"Rosse grutto", s:"Limosa lapponica", r:"VR", lk:true, l:38, zz:null, twin:null,
  h:["ZEE"], a:["DAG","NACHT"], v:["ONG"], b:["GROND"], w:["TREK"] },
{ id:"kwartel", no:null, g:"B", n:"Kwartel", s:"Coturnix coturnix", r:"VR", lk:true, l:17, zz:null, twin:null,
  h:["OPEN"], a:["DAG","SCHEMER"], v:["PLANT","ONG"], b:["VEG"], w:["TREK"] },
{ id:"witsnuitdolfijn", no:151, g:"Z", n:"Witsnuitdolfijn", s:"Lagenorhynchus albirostris", r:"HR", l:270, zz:"ZZ", twin:null,
  h:["ZEE"], a:["DAG","NACHT"], v:["VIS"], b:["WATER"], w:["ACT"],
  x:"tuimelaar",
  t:"De tuimelaar is egaal grijs en zie je vaker dicht onder de kust. Deze soort heeft een korte witte snavel, een lichte vlek achter de rugvin en leeft vooral in de diepere, koudere Noordzee.",
  cs:[
    { sl:{ i:4, t:"Een korte, witte snavel en lichte vlekken op flank en rug." }, bron:"Zodion, soortpagina witsnuitdolfijn", wn:[
      "Kust van Texel, januari. Na een week met harde noordwestenwind.",
      "Een breed zandstrand aan de Noordzee.",
      "De vloedlijn, tussen aangespoeld zeewier en schelpen.",
      "Een groot, glad dier van ruim twee meter dat dood is aangespoeld; strandingsonderzoekers nemen monsters.",
      "Zwart met een lichte flank- en rugvlek, een hoge sikkelvormige rugvin en een korte, witte snavel."
    ] },
    { bron:"Zodion, soortpagina witsnuitdolfijn", sl:{ i:4, t:"Een korte, witte snavel en een lichte vlek achter de rugvin. Hij leeft in koel, diep water." }, wn:[
      "Doggersbank, juni. Ver uit de kust, vanaf een onderzoeksschip.",
      "Diep, koel en helder zeewater, ver van de kust.",
      "Een windmolenpark op volle zee, waar veel vis rond de funderingen zit.",
      "Een groepje van zes krachtige dieren die rond het schip springen en een stuk meezwemmen.",
      "Zwart en wit, met een lichte vlek achter de rugvin en een korte, witte snavel."
    ] },
    { bron:"Zodion, soortpagina witsnuitdolfijn", sl:{ i:3, t:"Hij springt vaak drie of vier keer achter elkaar uit het water en leeft in groepjes van twee tot zes dieren." }, wn:[
      "Noordzee voor IJmuiden, februari. Een heldere, koude ochtend.",
      "Open zee, ver buiten de branding.",
      "Vanaf de kop van een lange pier, met een telescoop over zee.",
      "Ver weg een groepje van vier krachtige dieren dat drie, vier keer achter elkaar helemaal uit het water springt.",
      "Zwart en wit, met een lichte zadelvlek achter een sikkelvormige rugvin en een korte, witte snavel."
    ] },
    { bron:"Zodion, soortpagina witsnuitdolfijn", sl:{ i:3, t:"Hij jaagt op scholen makreel en haring en zwemt graag mee in de boeggolf van schepen." }, wn:[
      "Noordzee, augustus. Zo'n 30 km uit de kust, vanaf een zeilboot.",
      "Diep, helder zeewater met scholen makreel.",
      "Een plek waar honderden meeuwen en jan-van-genten boven het water hangen.",
      "Een groepje van vijf dieren drijft een school makreel op; daarna zwemmen ze een stuk mee in de boeggolf.",
      "Zwart en wit, met een lichte vlek achter de rugvin en een korte, witte snavel."
    ] }
  ] },
{ id:"wolf", no:132, g:"Z", n:"Wolf", s:"Canis lupus", r:"BAL", l:150, zz:"ZZ", twin:null,
  h:["BOS","HEI","HALF"], a:["NACHT","SCHEMER"], v:["GEW"], b:["HOL"], w:["ACT"],
  x:"vos",
  t:"Vossenprenten zijn veel kleiner (ongeveer 5 cm lang), maar liggen ook vrijwel op één lijn. Deze prenten zijn 8–10 cm lang, dus let vooral op de grootte.",
  cs:[
    { sl:{ i:4, t:"Een prent van zo'n 10 cm waarbij de twee middelste tenen ver naar voren staan. Hij loopt lange, kaarsrechte sporen." }, bron:"BIJ12, wolf in Nederland; Zodion, soortpagina wolf", wn:[
      "Noord-Veluwe, januari. Een dun laagje sneeuw.",
      "Een groot bosgebied met heide en stuifzand.",
      "Een zandweg die kilometers rechtdoor loopt door het bos.",
      "Een lang, kaarsrecht spoor van grote prenten; verderop een grote keutel vol haren en botsplinters van ree.",
      "Een prent van zo'n 10 cm met vier tenen en nagels; de twee middelste tenen staan ver naar voren."
    ] },
    { bron:"BIJ12, wolf in Nederland", sl:{ i:3, t:"Een roedel huilt samen in koor. De welpen blijven in de zomer op een vaste rendez-vousplek." }, wn:[
      "Drenthe, juli. Een warme, stille avond.",
      "Een groot bos- en heidegebied met vennen.",
      "Een open plek in het bos met platgetrapt gras, botten en speelgoed van gewei.",
      "Na zonsondergang een huilkoor van volwassen dieren en hoge, piepende stemmen van jongen; op een cameraval een groep van zes.",
      "Grijsbruin en hoogpotig, met lichte wangen, een donkere zadelvlek en een staart die recht naar beneden hangt."
    ] },
    { bron:"Zodion, soortpagina wolf; BIJ12, wolf in Nederland", sl:{ i:3, t:"Keutels worden op opvallende plekken achtergelaten, zoals kruisingen van paden; ze geven het territorium aan." }, wn:[
      "Midden-Veluwe, april. Een droge, zonnige dag.",
      "Een groot heidegebied met verspreide groepen dennen.",
      "Een kruising van twee zandpaden midden op de heide.",
      "Precies op de kruising een grote keutel vol haren en botsplinters; even verderop nog een op een graspol, en een rechte rij prenten.",
      "Een prent van zo'n 10 cm; in draf valt de achterpoot precies in de prent van de voorpoot."
    ] },
    { bron:"Zodion, soortpagina wolf", sl:{ i:3, t:"Jonge dieren verlaten na ongeveer een jaar de roedel en zwerven dan soms ver weg." }, wn:[
      "Gelderse Vallei, maart. Een koude, heldere nacht.",
      "Een agrarisch landschap met weilanden, houtwallen en boerderijen.",
      "Een kavelpad langs een sloot, tussen twee weilanden.",
      "Op een camera bij een erf een hoogpotig, grijsbruin dier dat in draf voorbijkomt; dagen later duikt hetzelfde dier op een heel andere plek op.",
      "Grijsbruin en hoogpotig, met lichte wangen en een staart die recht naar beneden hangt; prenten van zo'n 10 cm."
    ] }
  ] },
{ id:"zwarte-wouw", no:507, g:"B", n:"Zwarte wouw", s:"Milvus migrans", r:"VRJ", l:55, zz:"ZZ", twin:null,
  h:["HALF","STROOM","BOS"], a:["DAG"], v:["GEW","VIS"], b:["BOOM"], w:["TREK"],
  x:"buizerd",
  t:"De buizerd heeft een korte, ronde staart, een gedrongen bouw en cirkelt met iets opgetrokken vleugels. Deze soort heeft een ondiep gevorkte staart die hij voortdurend draait.",
  cs:[
    { sl:{ i:4, t:"Een ondiep gevorkte staart die hij voortdurend bijdraait. Hij pikt graag dode vis van het water." }, bron:"Sovon, zeldzame broedvogels; Vogelbescherming, soortpagina zwarte wouw", wn:[
      "Midden-Limburg, mei. Vlak bij de Maas.",
      "Een rivierdal met uiterwaarden, grindplassen en populierenbosjes.",
      "Een oud nest in een populier aan de bosrand, aangekleed met plastic en lappen.",
      "Een jager pikt laag boven het water dode vis op; een hoog, trillend ‘pie-ie-ie’.",
      "Donkerbruin, met lange vleugels en een ondiep gevorkte staart die hij steeds bijdraait."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte wouw", sl:{ i:4, t:"Een licht gevorkte staart die hij voortdurend bijdraait." }, wn:[
      "Rivierengebied bij Nijmegen, juni. Een warme dag.",
      "Uiterwaarden langs de Waal.",
      "Een oude populier aan een afgesneden rivierarm.",
      "Een jager cirkelt boven een weiland dat gemaaid wordt en draait voortdurend zijn staart.",
      "Donkerbruin, met een lichtere kop en een licht gevorkte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte wouw", sl:{ i:3, t:"In Nederland zie je hem vooral in april en mei, na een periode met zuidoostenwind." }, wn:[
      "Zeeuws-Vlaanderen, begin mei. Na dagen met zuidoostenwind.",
      "De kust bij een haven, met dijken en akkers.",
      "Een telpost op de zeedijk.",
      "Een donkerbruine jager met lange vleugels komt laag over en draait voortdurend zijn staart; hij gaat richting het noorden.",
      "Lichte vlekken op de ondervleugels, een lichtere kop en een licht gevorkte staart die uitgespreid bijna recht is."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte wouw", sl:{ i:3, t:"Hij zoekt ook lopend op de grond naar insecten en regenwormen, en steelt soms prooi van andere jagers." }, wn:[
      "Gelderland, juni.",
      "Een rivierdal met ooibos en weilanden.",
      "Een vers geploegde akker naast het ooibos.",
      "Een grote, donkere jager loopt over de akker en pikt regenwormen op; even later achtervolgt hij een kraai en pakt diens prooi af.",
      "Donkerbruin, met vrij brede, niet erg spitse vleugels en een korte, licht gevorkte staart."
    ] }
  ] },
{ id:"bonte-vliegenvanger", no:551, g:"B", n:"Bonte vliegenvanger", s:"Ficedula hypoleuca", r:"VR", l:13, zz:"MA", twin:null,
  h:["BOS"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["TREK"],
  x:"grauwe-vliegenvanger",
  t:"De grauwe vliegenvanger is grijsbruin met een gestreepte kruin en broedt in een halfopen nis. Deze soort heeft een witte vleugelvlek en broedt in een holte of nestkast met een rond gat.",
  cs:[
    { sl:{ i:4, t:"Een witte vleugelvlek, en bij het mannetje twee witte vlekjes op het voorhoofd. In Nederland is het mannetje grijsbruin; in het noorden van Europa is hij zwart-wit." }, bron:"Vogelbescherming en Sovon, soortpagina bonte vliegenvanger", wn:[
      "Veluwe, mei. Een zonnige ochtend in het voorjaar.",
      "Een oud eikenbos met weinig ondergroei.",
      "Een nestkast met een rond invlieggat aan een eik.",
      "Een hoog, ritmisch liedje ‘wie-tie-wie-tie’; vanaf een tak worden insecten in de lucht gevangen.",
      "Klein; de man grijsbruin en wit, met een witte vleugelvlek en twee kleine witte vlekjes op het voorhoofd."
    ] },
    { bron:"Vogelbescherming, vogelgids bonte vliegenvanger", sl:{ i:4, t:"Een witte vleugelvlek, ook bij het bruinere vrouwtje. De grauwe vliegenvanger heeft die niet." }, wn:[
      "Kust bij Castricum, augustus. Na een nacht met oostenwind.",
      "Een duinbos met berken en struweel.",
      "Struiken aan de rand van het duinbos.",
      "Iets grijsbruins op trek trekt steeds met de vleugels en vangt insecten.",
      "Bruingrijs van boven, wit van onder, met een witte vleugelvlek."
    ] },
    { bron:"Vogelbescherming, vogelgids bonte vliegenvanger", sl:{ i:3, t:"Hij concurreert met de koolmees om nestkasten. Kasten tot half april dichthouden geeft hem meer kans." }, wn:[
      "Drenthe, eind april.",
      "Een gemengd bos met eiken en berken.",
      "Een rij nestkasten waarvan de openingen tot half april dicht zaten.",
      "Een net teruggekeerd, grijsbruin mannetje zingt bij een kast een helder liedje waarin hoge en lage tonen elkaar afwisselen; in de kast ernaast broedt al een koolmees.",
      "Een heldere witte keel en buik, een witte vleugelvlek en een klein, dubbel wit vlekje boven de snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids bonte vliegenvanger", sl:{ i:3, t:"Als de jongen ruim twee weken oud zijn, verlaten ze het nest, maar ze blijven nog ongeveer een week in de buurt. Hij jaagt vanaf een zitpost." }, wn:[
      "Veluwe, juni.",
      "Een halfopen loofbos met een gevarieerde structuur.",
      "Een holte in een oude eik.",
      "Vijf pas uitgevlogen jongen zitten op takken rond de holte; de ouders vangen vanaf een zitpost in korte vluchten insecten in de lucht.",
      "Een vrouwtje: bruin van boven, wit van onder, met een witte vleugelvlek."
    ] }
  ] },
{ id:"boomkruiper", no:545, g:"B", n:"Boomkruiper", s:"Certhia brachydactyla", r:"VR", l:12, zz:"A", twin:"kortsnavelboomkruiper",
  h:["BOS","BEB","HALF"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["ACT"],
  x:"boomklever",
  t:"De boomklever klimt ook kopje-onder, is blauwgrijs met oranje en heeft een rechte snavel. Deze soort klimt alleen spiraalsgewijs omhoog en heeft een dunne, gebogen snavel.",
  cs:[
    { sl:{ i:3, t:"Hij schuift als een muisje omhoog langs de stam en vliegt dan naar de voet van de volgende boom." }, bron:"Vogelbescherming, soortpagina boomkruiper", wn:[
      "Gelderland, februari. In een stadspark.",
      "Een park met oude eiken en platanen.",
      "Een losse schorsflap waarachter takjes en veertjes zitten.",
      "Een hoog, ijl liedje ‘tie-tie-tietere-tiet’; iets schuift als een muisje omhoog langs de stam.",
      "Bruin gestreept van boven, roomwit van onder, met een dunne, gebogen snavel en stijve staartveren."
    ] },
    { bron:"Vogelbescherming, vogelgids boomkruiper", sl:{ i:4, t:"Een roomwitte onderkant en een onopvallende wenkbrauwstreep. De taigaboomkruiper is witter van onder en heeft een duidelijkere wenkbrauwstreep." }, wn:[
      "Zeeland, november. Een koude dag.",
      "Een park met oude populieren.",
      "Stammen met ruwe schors.",
      "Iets kleins klimt spiraalsgewijs omhoog langs een stam en vliegt dan naar de voet van de volgende boom.",
      "Bruin gestreept, met een dunne, gebogen snavel, een roomwitte onderkant en een onopvallende wenkbrauwstreep."
    ] },
    { bron:"Vogelbescherming, vogelgids boomkruiper", sl:{ i:3, t:"In een vriesnacht houden ze elkaar warm: ze slapen als één bal van veren, met alleen de staarten naar buiten." }, wn:[
      "Utrecht, januari. Een strenge vriesnacht.",
      "Een tuin met een paar oude bomen en klimop.",
      "Een smalle spleet in een oude muur onder de klimop.",
      "Bij zonsondergang verdwijnen een stuk of tien kleine, bruine dieren in de spleet; uit het bolletje veren steken alleen nog hun stijve staarten.",
      "Een dunne, gebogen snavel, bruin gestreept van boven en roomwit van onder."
    ] },
    { bron:"Vogelbescherming, vogelgids boomkruiper", sl:{ i:3, t:"Hij gebruikt ook speciale nestkasten. Zijn zang is hoog, versnelt en eindigt in een triller." }, wn:[
      "Gelderland, april.",
      "Een loofbos op zandgrond.",
      "Een speciale nestkast tegen de stam van een eik.",
      "Een klein, bruin dier glipt met een spin in de snavel de kast in; daarna klinkt een hoog, versnellend liedje dat eindigt in een triller.",
      "Stijve staartveren die tegen de stam worden gedrukt, en lange tenen met lange nagels."
    ] }
  ] },
{ id:"kortsnavelboomkruiper", no:546, g:"B", n:"Taigaboomkruiper", s:"Certhia familiaris", r:"VR", l:12, zz:"Z", twin:"boomkruiper",
  h:["BOS"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["ACT"],
  x:"boomklever",
  t:"De boomklever klimt ook kopje-onder, is blauwgrijs met oranje en heeft een rechte snavel. Deze soort klimt alleen spiraalsgewijs omhoog en heeft een dunne, gebogen snavel.",
  cs:[
    { sl:{ i:3, t:"Een snel, dalend liedje dat eindigt in een triller. Hij leeft in oud bos met dood hout en losse schors." }, bron:"Sovon, soortpagina taigaboomkruiper (voorheen kortsnavelboomkruiper)", wn:[
      "Twente, maart. Vlak bij de Duitse grens.",
      "Een oud, gemengd bos met beuken, eiken en sparren en veel staand dood hout.",
      "Een losgeraakte schorsflap aan een dode spar.",
      "Een snel, dalend liedje dat eindigt in een triller, anders dan bij zijn algemene evenbeeld.",
      "Bruin gestreept van boven, zuiver wit van onder, met een iets kortere snavel en een witte wenkbrauwstreep."
    ] },
    { bron:"Sovon, soortpagina taigaboomkruiper (voorheen kortsnavelboomkruiper)", sl:{ i:3, t:"Zijn liedje daalt en eindigt in een triller. Zo onderscheid je hem het best van de gewone boomkruiper." }, wn:[
      "Zuid-Nederland, mei. Een koele ochtend.",
      "Een hellingbos in Zuid-Limburg met fijnsparren en beuken.",
      "Een spleet achter de schors van een dode beuk.",
      "Iets kleins schuift omhoog langs een sparrenstam en zingt een snel, dalend liedje met een triller op het eind.",
      "Zuiver wit van onder, met een witte wenkbrauwstreep."
    ] },
    { bron:"Vogelbescherming, vogelgids taigaboomkruiper", sl:{ i:3, t:"Noordelijke dieren zijn een zeldzame trekvogel vanaf half oktober, vooral op de Waddeneilanden. Hun roep is dun en ijl: 'sriee'." }, wn:[
      "Vlieland, eind oktober. Na dagen met oostenwind.",
      "Een dennenbos achter de duinen.",
      "De stam van een oude den aan de bosrand.",
      "Een klein, bruin gestreept dier schuift omhoog langs de stam en roept een dun, ijl 'sriee'; het broedt hier niet.",
      "Spierwit van onder tot achter de poten, met een spierwitte wenkbrauw die doorloopt tot op de rug."
    ] },
    { bron:"Vogelbescherming, vogelgids taigaboomkruiper", sl:{ i:3, t:"Het beste kenmerk is de lichte baan over de handpennen: die loopt steiler en vormt een 'bakje'. De zang begint hoog en daalt twee keer." }, wn:[
      "Zuid-Limburg, juni.",
      "Een oud, gemengd loofbos op een helling, met ondergroei en veel dood hout.",
      "Een stam met ruwe schors, waar een fotograaf een klein, bruin dier vastlegt.",
      "Op de foto loopt de lichte baan over de handpennen steil en vormt een 'bakje'; even later wordt het jong nog gevoerd door een ouder.",
      "Een opvallend kleine snavel en een zang die hoog begint en twee keer daalt."
    ] }
  ] },
{ id:"brilduiker", no:503, g:"B", n:"Brilduiker", s:"Bucephala clangula", r:"VR", l:42, zz:"ZZ", twin:null,
  h:["STIL","ZEE"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["ACT","TREK"],
  x:"eidereend",
  t:"De eidereend is groter, heeft een wigvormige kop zonder ronde wangvlek en zit vooral op zee en in de Waddenzee. Deze soort heeft een driehoekige kop en (bij de man) een ronde witte vlek voor het oog.",
  cs:[
    { sl:{ i:4, t:"Een ronde witte vlek tussen snavel en geel oog. Bij het opvliegen zingen zijn vleugels." }, bron:"Vogelbescherming en Sovon, soortpagina brilduiker", wn:[
      "IJsselmeer, januari. Het is ijzig koud.",
      "Een groot zoet meer met dijken en luwe havens.",
      "Een kom achter een strekdam, waar groepjes telkens wegduiken.",
      "Een man die zijn kop ver naar achteren gooit bij de balts; zingende vleugels bij het opvliegen.",
      "Een donkergroene, driehoekige kop met een ronde witte vlek tussen snavel en geel oog."
    ] },
    { bron:"Vogelbescherming, vogelgids brilduiker", sl:{ i:4, t:"Het vrouwtje heeft een chocoladebruine kop, een witte halsband en een gele snavelpunt." }, wn:[
      "Veerse Meer, februari. Een koude dag.",
      "Een groot zout meer met luwe oevers.",
      "Een kom bij een havenhoofd.",
      "Een groepje duikt steeds weer onder; de vrouwtjes hebben een bruine kop.",
      "Vrouwtje met chocoladebruine kop, witte halsband, grijs lijf en een gele snavelpunt."
    ] },
    { bron:"Vogelbescherming, vogelgids brilduiker", sl:{ i:2, t:"Hij broedt in boomholtes, vaak oude gaten van de zwarte specht, bekleed met dons. In Nederland broeden er maar een paar." }, wn:[
      "Overijssel, april.",
      "Een landgoed met een grote vijver en oud bos.",
      "Een oud gat van een zwarte specht in een beuk aan de oever, bekleed met dons.",
      "Een asgrijs vrouwtje met een bruine kop vliegt het gat in en verdwijnt; het is een van de weinige broedgevallen in het land.",
      "Een grijze snavel met een gele punt, een witte halsband en een wat puntig kopprofiel."
    ] },
    { bron:"Vogelbescherming, vogelgids brilduiker", sl:{ i:3, t:"Schepen laat hij niet dichtbij komen: hij gaat er al op grote afstand vandoor. In de vlucht hoor je zijn vleugels fluiten." }, wn:[
      "Randmeren, februari.",
      "Een breed, ondiep meer tussen polder en vasteland.",
      "Open water ver van de oever, waar een plezierboot langs vaart.",
      "Een groep van tientallen zwart-witte dieren vliegt al op als de boot nog honderden meters weg is; hun vleugels maken een fluitend, bellend geluid.",
      "Een man: een donkergroene kop met een witte vlek tussen oog en snavel, een geel oog en witte flanken."
    ] }
  ] },
{ id:"draaihals", no:527, g:"B", n:"Draaihals", s:"Jynx torquilla", r:"VR", l:17, zz:"Z", twin:null,
  h:["HEI","HALF","BOS"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["TREK"],
  x:"groene-specht",
  t:"De groene specht is groter, groen met een rode kruin en hakt zelf holen. Deze soort is grijsbruin gevlekt als boomschors en gebruikt bestaande holtes of nestkasten.",
  cs:[
    { sl:{ i:4, t:"Gevlekt als schors. Bij gevaar draait hij zijn kop en sist hij als een slang." }, bron:"Sovon en Vogelbescherming, soortpagina draaihals", wn:[
      "Veluwe, mei. Een warme, windstille dag.",
      "Een heideterrein met stuifzand, verspreide oude eiken en dennen.",
      "Een oud spechtenhol in een dode berk aan de rand van een open vlakte.",
      "Een klaaglijk, herhaald ‘kjie-kjie-kjie’; op de grond likt iets mieren uit een mierenhoop.",
      "Grijsbruin gevlekt als schors, met een donkere streep over kruin en rug; draait bij gevaar zijn kop als een slang."
    ] },
    { bron:"Vogelbescherming, vogelgids draaihals", sl:{ i:4, t:"Hij is een specht zonder bonte kleuren, die geen eigen hol hakt en mieren van de grond likt." }, wn:[
      "Texel, september. Na een paar dagen oostenwind.",
      "Een duinvallei met duindoorn.",
      "Een kale zandplek tussen struiken.",
      "Iets zit stil op de grond en likt mieren op; het valt nauwelijks op.",
      "Grijsbruin gevlekt als schors, met een donkere streep over kruin en rug."
    ] },
    { bron:"Vogelbescherming, vogelgids draaihals", sl:{ i:3, t:"Hij broedt in oude gaten van andere spechten; berken zijn belangrijke nestbomen. Hij eet vooral mieren en hun poppen." }, wn:[
      "Drenthe, juni.",
      "Een open loofbos op zandgrond, grenzend aan heide.",
      "Een oud spechtengat in een half vergane berk.",
      "Uit het gat klinkt bedelgeluid; een ouder komt aanvliegen met de snavel vol poppen van zwarte wegmieren.",
      "Klein, zo'n 17 cm, bruin en schorsachtig gevlekt, met een lange, kleverige tong."
    ] },
    { bron:"Vogelbescherming, vogelgids draaihals", sl:{ i:3, t:"In het voorjaar zijn er zeldzame doortrekkers tot in mei; ze vliegen 's nachts naar Scandinavië. Buiten de broedtijd zit hij vooral op de grond." }, wn:[
      "Noord-Brabant, eind april.",
      "Een tuin aan de rand van een dorp, met een oude boomgaard.",
      "Een gazon met kale plekken en mierennesten onder een fruitboom.",
      "Een onopvallend, bruin gevlekt dier zit op de grond en likt mieren op; de volgende ochtend is het weer weg.",
      "Grijsbruin gevlekt als schors, met een donkere streep over kruin en rug."
    ] }
  ] },
{ id:"eidereend", no:502, g:"B", n:"Eidereend", s:"Somateria mollissima", r:"VR", l:60, zz:"MA", twin:null,
  h:["ZEE"], a:["DAG"], v:["ONG"], b:["VEG"], w:["ACT"],
  x:"brilduiker",
  t:"De brilduiker is kleiner, heeft een driehoekige kop met een ronde witte wangvlek en zit vooral op zoete meren. Deze soort heeft een wigvormige kop waarbij de snavel doorloopt in het voorhoofd.",
  cs:[
    { sl:{ i:4, t:"Een zware eend met een wigvormige kop, waarbij het voorhoofd doorloopt in de snavel. De mannetjes roepen een verbaasd 'ahoo'." }, bron:"Vogelbescherming en Sovon, soortpagina eidereend", wn:[
      "Waddenzee bij Vlieland, december.",
      "Getijdengeulen en wadplaten achter een eiland.",
      "Een mosselbank die bij laagwater droogvalt.",
      "Grote, duikende groepen en een zacht, verbaasd ‘ahoo’ van de mannetjes.",
      "Een zware eend met een wigvormige kop; de man wit en zwart met een groene nekvlek."
    ] },
    { bron:"Vogelbescherming, vogelgids eidereend", sl:{ i:3, t:"De vrouwtjes brengen hun kuikens samen groot in een 'crèche'. Ze bekleden hun nest met eigen dons." }, wn:[
      "Texel, juni. Een zonnige dag.",
      "Duinen achter de Waddenkust.",
      "Een nest van dons tussen het helm.",
      "Een groep bruine vrouwtjes met tientallen kuikens zwemt samen langs de wadkust.",
      "Een zware bruine eend met een wigvormige kop."
    ] },
    { bron:"Vogelbescherming, vogelgids eider", sl:{ i:3, t:"Op de Waddeneilanden broeden de meeste in het duin, maar je vindt nesten ook steeds meer bij de boer in het weiland. Vaak zitten er meerdere bij elkaar in de buurt." }, wn:[
      "Terschelling, mei.",
      "Een polder met weilanden achter de duinen.",
      "Een kuiltje met gras en dons aan de rand van een weiland.",
      "Een bruin vrouwtje zit roerloos op het nest; verderop langs de slootkant broeden er nog een paar.",
      "Groot, zwaar en bruin, met een driehoekige kop en snavel."
    ] },
    { bron:"Vogelbescherming, vogelgids eider", sl:{ i:3, t:"Hij is gevoelig voor olievervuiling. Het mannetje is zwart-wit met een olijfgroene nekvlek en een roze borst." }, wn:[
      "Kust van Noord-Holland, februari.",
      "Een breed zandstrand.",
      "De vloedlijn, tussen aangespoeld wier.",
      "Een groot, zwaar dier met olie op de veren ligt hulpeloos op het strand; de dierenambulance haalt het op.",
      "Een man: zwart-wit met een olijfgroene nekvlek en een roze voorkant."
    ] }
  ] },
{ id:"ekster", no:532, g:"B", n:"Ekster", s:"Pica pica", r:"VR", l:48, zz:"A", twin:null,
  h:["HALF","BEB","OPEN"], a:["DAG"], v:["ONG","PLANT","GEW"], b:["BOOM"], w:["ACT"],
  x:"kauw",
  t:"De kauw is helemaal zwart met een grijze nek en een korte staart. Deze soort is zwart-wit met een lange, groenglanzende staart en bouwt een overkapt takkennest.",
  cs:[
    { sl:{ i:4, t:"Zwart-wit met een lange, glanzende staart. Zijn nest heeft een dak van takken." }, bron:"Vogelbescherming, soortpagina ekster", wn:[
      "Bij Den Bosch, februari. Langs een provinciale weg.",
      "Een dorpsrand met erven, weilanden en meidoornhagen.",
      "Een groot, bolvormig takkennest met een dak, hoog in een eik.",
      "Een ratelend ‘tsjak-tsjak-tsjak’; er loopt er één de verkeersslachtoffers af.",
      "Zwart-wit, met een lange staart die in het licht groen en paars glanst."
    ] },
    { bron:"Vogelbescherming, vogelgids ekster", sl:{ i:4, t:"Zwart-wit met een lange staart die groen en paars glanst. Ze verstoppen voedsel en jagen in groepen katten weg." }, wn:[
      "Amsterdam, september. Een zonnige dag.",
      "Een woonwijk.",
      "Een gazon.",
      "Een groep van tien achtervolgt luid ratelend een kat; één verstopt een stukje brood onder het gras.",
      "Zwart-wit, met een lange, glanzende staart."
    ] },
    { bron:"Vogelbescherming, vogelgids ekster", sl:{ i:3, t:"Hij pikt parasieten van schapen en koeien. Hij leeft in open gebied met verspreide bomen." }, wn:[
      "Friesland, mei.",
      "Een weidegebied met verspreide bomen en hagen.",
      "Een wei met schapen.",
      "Een zwart-wit dier zit op de rug van een schaap en pikt parasieten uit de wol; het schaap graast rustig door.",
      "Zwart-wit met witte schoudervlekken en een lange staart die groen, paars en blauw glanst."
    ] },
    { bron:"Vogelbescherming, vogelgids ekster", sl:{ i:3, t:"Hij bouwt soms meerdere nesten, maar bewoont er maar één. Het nest is overdekt en heeft een verborgen zij-ingang." }, wn:[
      "Gelderland, april.",
      "Een dorpsrand met tuinen en weilanden.",
      "Drie grote, overdekte takkennesten in een rij hoge populieren.",
      "Maar bij één van de drie nesten vliegt een ouder af en aan, via een verborgen ingang aan de zijkant.",
      "In de vlucht een bijna helemaal witte handvleugel en een lange staart."
    ] }
  ] },
{ id:"gekraagde-roodstaart", no:553, g:"B", n:"Gekraagde roodstaart", s:"Phoenicurus phoenicurus", r:"VR", l:14, zz:"MA", twin:null,
  h:["BOS","HALF","HEI"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["TREK"],
  x:"zwarte-roodstaart",
  t:"De zwarte roodstaart is (bij de man) roetzwart zonder oranje borst en broedt aan gebouwen. Deze soort heeft een oranje borst, een witte voorhoofdsband en broedt in boomholtes.",
  cs:[
    { sl:{ i:4, t:"Het mannetje heeft een zwarte keel, oranje borst en witte voorhoofdsband. Zijn staart trilt voortdurend." }, bron:"Vogelbescherming en Sovon, soortpagina gekraagde roodstaart", wn:[
      "Drenthe, mei. Vroeg in de ochtend.",
      "Een open, oud eiken-berkenbos aan de rand van de heide.",
      "Een natuurlijke holte in een oude eik met weinig ondergroei eromheen.",
      "Een melancholiek liedje dat begint met ‘hu-ie-tuk-tuk’; een staart die voortdurend trilt.",
      "De man heeft een zwarte keel, oranje borst, witte voorhoofdsband en een roestrode staart."
    ] },
    { bron:"Vogelbescherming, vogelgids gekraagde roodstaart", sl:{ i:4, t:"Een zwarte keel, oranje borst en witte voorhoofdsband bij het mannetje, en bij beide een roestrode staart die steeds trilt." }, wn:[
      "Duinen bij Haarlem, september. Een zachte ochtend.",
      "Een duinbos met berken.",
      "Een lage tak boven een zandpad.",
      "Iets duikt steeds naar de grond voor een insect en keert terug; de staart trilt.",
      "Een man met grijze rug, zwarte keel, oranje borst en een witte voorhoofdsband."
    ] },
    { bron:"Vogelbescherming, vogelgids gekraagde roodstaart", sl:{ i:3, t:"Hij gebruikt graag nestkasten met een langgerekte opening. Hij is zeer plaatstrouw." }, wn:[
      "Gelderland, eind april.",
      "Een oude hoogstamboomgaard bij een boerderij.",
      "Een nestkast met een langgerekte opening van zo'n 3 bij 4 cm aan een appelboom.",
      "Een mannetje zingt uitbundig op het dak van de kast; hij broedde hier vorig jaar ook.",
      "Een zwarte keel, een wit voorhoofd, een grijze kruin en een oranje voorkant."
    ] },
    { bron:"Vogelbescherming, vogelgids gekraagde roodstaart", sl:{ i:3, t:"Het vrouwtje is minder opvallend, met een grijsbruine rug en beige onderkant. Beide trillen vaak met hun roestrode staart." }, wn:[
      "Biesbosch, juni.",
      "Een getijdengebied met wilgenbossen en kreken.",
      "Een holte in een oude knotwilg langs een kreek.",
      "Een grijsbruin vrouwtje met een beige onderkant vliegt met insecten in de snavel de holte in; haar achterlijf trilt.",
      "Een roestkleurig achtereind dat voortdurend trilt."
    ] }
  ] },
{ id:"glanskop", no:537, g:"B", n:"Glanskop", s:"Poecile palustris", r:"VR", l:12, zz:"MA", twin:null,
  h:["BOS"], a:["DAG"], v:["ONG","PLANT"], b:["BOOM"], w:["ACT"],
  x:"zwarte-mees",
  t:"De zwarte mees heeft een witte nekvlek en twee witte vleugelstreepjes en houdt van naaldbos. Deze soort heeft een glanzend zwart kapje, een klein zwart befje en geen vleugelstreepjes.",
  cs:[
    { sl:{ i:4, t:"Een glanzend zwart kapje en een klein befje. Hij verstopt zaadjes één voor één in schorsspleten." }, bron:"Vogelbescherming en Sovon, soortpagina glanskop", wn:[
      "Zuid-Nederland, december. Een vochtig hellingbos.",
      "Een oud loofbos met eiken, beuken en hazelaar.",
      "Een kleine, bestaande holte laag in een rotte stam.",
      "Een explosieve roep; zaadjes worden één voor één verstopt in schorsspleten.",
      "Grijsbruin, met een glanzend zwart kapje en een klein zwart befje."
    ] },
    { bron:"Vogelbescherming, vogelgids glanskop", sl:{ i:4, t:"Een glanzend kapje en geen lichte vleugelvlek. De matkop heeft een dof kapje." }, wn:[
      "Achterhoek, april. Een zachte dag.",
      "Vochtig loofbos met elzen en essen.",
      "Een laag gat in een rotte els.",
      "Een luide, korte roep en een snel 'tjip-tjip-tjip'.",
      "Grijsbruin, met een glanzend zwart kapje en een klein befje."
    ] },
    { bron:"Vogelbescherming, vogelgids glanskop", sl:{ i:4, t:"Hij bezoekt af en toe de voedertafel en sluit zich in de winter aan bij groepjes andere mezen. De witte vlek aan de snavelbasis ontbreekt bij de matkop." }, wn:[
      "Twente, januari.",
      "Een bosrijke tuin aan de rand van een loofbos.",
      "Een pindanetje en een voedersilo aan een boom.",
      "Met een groepje andere mezen komt een vaalbruin diertje langs; het pakt een pinda en roept explosief 'psie-tjeh'.",
      "Een witte vlek aan de basis van de snavel en geen lichte baan op de vleugel."
    ] },
    { bron:"Vogelbescherming, vogelgids glanskop", sl:{ i:3, t:"Hij nestelt in een holte in rottend hout, en kan ook zelf een holte uithakken in droog dood hout. Zijn zang is een metaalachtig 'tiu-tiu-tiu'." }, wn:[
      "Utrechtse Heuvelrug, juni.",
      "Een oud loofbos van tientallen hectare.",
      "Een dode, droge tak van een eik vlak bij de grond, met een uitgehakt gaatje.",
      "Een ouder voert acht pas uitgevlogen jongen op de takken; ondertussen klinkt een metaalachtig 'tiu-tiu-tiu'.",
      "Vaalbruin, met een zwart, glimmend kapje en een kleine zwarte kinvlek."
    ] }
  ] },
{ id:"grauwe-vliegenvanger", no:549, g:"B", n:"Grauwe vliegenvanger", s:"Muscicapa striata", r:"VR", l:14, zz:"MA", twin:null,
  h:["HALF","BEB","BOS"], a:["DAG"], v:["ONG"], b:["BOOM","GEB"], w:["TREK"],
  x:"bonte-vliegenvanger",
  t:"De bonte vliegenvanger heeft een witte vleugelvlek en broedt in een gesloten holte of nestkast met rond gat. Deze soort is grijsbruin, gestreept op de kruin en broedt in een half-open nis.",
  cs:[
    { sl:{ i:3, t:"Hij vliegt steeds vanaf dezelfde tak uit voor een insect en keert dan terug." }, bron:"Vogelbescherming en Sovon, soortpagina grauwe vliegenvanger", wn:[
      "Achterhoek, juni. Rond de middag.",
      "Een oude boerderijtuin met hoge bomen bij een landgoed.",
      "Een nis in klimop tegen een schuurmuur, of een half-open nestkast.",
      "Steeds vanaf dezelfde tak wordt een insect in de lucht gevangen, waarna hij terugkeert; een zacht ‘tsiet’.",
      "Grijsbruin, slank, met een fijn gestreepte kruin en borst en een rechtop zittende houding."
    ] },
    { bron:"Vogelbescherming, vogelgids grauwe vliegenvanger", sl:{ i:4, t:"Een fijn gestreepte kruin en borst en geen witte vleugelvlek. Hij zit rechtop op een uitkijkpost." }, wn:[
      "Den Haag, augustus. Een warme dag.",
      "Een stadspark met oude bomen.",
      "Een dode tak aan de rand van een open plek.",
      "Ouders voeren uitgevlogen, gevlekte jongen op een lage tak.",
      "Grijsbruin en slank, met een fijn gestreepte kruin."
    ] },
    { bron:"Vogelbescherming, vogelgids grauwe vliegenvanger", sl:{ i:3, t:"Hij broedt vaak in half-open nestkasten met vrij uitzicht. De eieren komen tegelijk uit." }, wn:[
      "Drenthe, juli.",
      "Een erf met hoge bomen en een mesthoop.",
      "Een half-open nestkast tegen een schuur, met vrij uitzicht over het erf.",
      "In de kast zitten vier jongen van precies dezelfde grootte; een ouder brengt een wesp.",
      "Slank en grijsbruin, met donkere streepjes op voorhoofd, keelzijden en borst."
    ] },
    { bron:"Vogelbescherming, vogelgids grauwe vliegenvanger", sl:{ i:3, t:"Hij komt laat terug, vanaf eind april. Zijn zang is een eentonig 'tsiet' en valt nauwelijks op." }, wn:[
      "Utrechtse Heuvelrug, half mei.",
      "Een open loofbos met oude bomen en ruimte in de kronen.",
      "Een dode tak hoog in een open kruin.",
      "Een eentonig, zacht 'tsiet' klinkt steeds opnieuw; de zanger is pas net terug uit Afrika.",
      "Lange vleugels en een lange staart; mannetje en vrouwtje zien er hetzelfde uit."
    ] }
  ] },
{ id:"grote-bonte-specht", no:530, g:"B", n:"Grote bonte specht", s:"Dendrocopos major", r:"VR", l:23, zz:"A", twin:null,
  h:["BOS","BEB","HALF"], a:["DAG"], v:["ONG","PLANT"], b:["BOOM"], w:["ACT"],
  x:"kleine-bonte-specht",
  t:"De kleine bonte specht is mussengroot, heeft dwarse witte strepen over de rug en geen rood onder de staart. Deze soort is lijstergroot, heeft grote witte schoudervlekken en een rode onderstaart.",
  cs:[
    { sl:{ i:3, t:"Hij maakt een 'smidse': een spleet waarin hij dennenkegels klemt om ze uit te pikken." }, bron:"Vogelbescherming, soortpagina grote bonte specht", wn:[
      "Het Gooi, februari. Een windstille, koude ochtend.",
      "Een gemengd bos met grove dennen en eiken.",
      "Een ‘smidse’: een spleet in een stam vol uitgepikte dennenkegels, met lege kegels eronder.",
      "Een korte, snelle roffel die ver draagt, en een luide, felle roep.",
      "Zwart-wit, met grote witte schoudervlekken en een rode onderstaart."
    ] },
    { bron:"Vogelbescherming, vogelgids grote bonte specht", sl:{ i:4, t:"Grote witte schoudervlekken en een rode onderstaart. Hij roffelt kort en snel." }, wn:[
      "Twente, juni. Een warme dag.",
      "Een bosrand met berken.",
      "Een nestkast waarvan het invlieggat is uitgehakt.",
      "Uit een gat in een berk klinkt de hele dag luid gebedel; een volwassen dier hakt een nestkast open.",
      "Zwart-wit, met grote witte schoudervlekken en een rode onderstaart."
    ] },
    { bron:"Vogelbescherming, vogelgids grote bonte specht", sl:{ i:3, t:"In de winter komt hij steeds vaker op voedertafels, zoals een spechtenblok. Zijn roep is een hard 'tsjik'." }, wn:[
      "Amsterdam, januari.",
      "Een tuin in een groene buitenwijk.",
      "Een blok met vet aan een paal in de tuin.",
      "Een zwart-wit dier met een rode vlek op het achterhoofd hangt aan het blok en pikt het vet; het roept hard 'tsjik'.",
      "Een rode onderkant onder de staart en opvallende witte schoudervlekken."
    ] },
    { bron:"Vogelbescherming, vogelgids grote bonte specht", sl:{ i:3, t:"Jongen hebben een rood petje. Na het uitvliegen verdelen de ouders de jongen en verzorgen ze nog zo'n tien dagen." }, wn:[
      "Gelderland, juni.",
      "Een gemengd bos met berken en eiken.",
      "Een rond gat op een paar meter hoogte in een berk.",
      "Twee jongen met een helemaal rode kruin zijn net uitgevlogen; elk van de ouders neemt er één onder zijn hoede.",
      "Zwart-wit met een rode onderkant onder de staart en een zwarte rand rond de kruin."
    ] }
  ] },
{ id:"hop", no:526, g:"B", n:"Hop", s:"Upupa epops", r:"VR", l:27, zz:"ZZ", twin:null,
  h:["HEI","HALF","DUIN"], a:["DAG"], v:["ONG"], b:["BOOM","GEB"], w:["TREK"],
  x:"groene-specht",
  t:"De groene specht is groen met een rode kruin en roept een lachend ‘kjuk-kjuk’. Deze soort is roze-oranjebruin met een zwart-witte kuif en roept een dof ‘oep-oep-oep’.",
  cs:[
    { sl:{ i:4, t:"Roze-oranje met zwart-wit gestreepte vleugels en een kuif die hij als een waaier opzet. Hij roept een dof 'oep-oep-oep'." }, bron:"Sovon, zeldzame broedvogels; Vogelbescherming, soortpagina hop", wn:[
      "Veluwe, april. Een warme dag na de eerste zuidenwind.",
      "Een open heide met stuifzand en kort begraasde graslandjes.",
      "Een kale, zonnige zandplek vol kleine prikgaatjes.",
      "Een dof, ver dragend drielettergrepig roepen; een vlucht als van een grote, onregelmatig fladderende vlinder.",
      "Oranjeroze, met zwart-wit gestreepte vleugels, een lange gebogen snavel en een kuif die hij als een waaier opzet."
    ] },
    { bron:"Vogelbescherming, vogelgids hop", sl:{ i:4, t:"Hij vliegt golvend en fladderend als een grote vlinder en prikt met zijn lange, gebogen snavel in de grond." }, wn:[
      "Kust bij Den Helder, april. Een warme dag met zuidoostenwind.",
      "Grijze duinen met kort gras.",
      "Een begraasd stuk duin met konijnenholen.",
      "Iets opvallends fladdert met een golvende, vlinderachtige vlucht weg en landt weer, prikkend in de grond.",
      "Roze-oranje, met zwart-witte vleugels en een kuif."
    ] },
    { bron:"Vogelbescherming, vogelgids hop", sl:{ i:3, t:"Wie het nest bedreigt, krijgt van het vrouwtje of de jongen een straal stinkend vocht over zich heen. Een broedgeval houd je geheim tot de jongen zijn uitgevlogen." }, wn:[
      "Noord-Limburg, juni.",
      "Een oud, kleinschalig landschap met schrale weilanden en oude bomen.",
      "Een holte in een vervallen houten schuurtje aan de rand van een weiland.",
      "Wie te dichtbij komt, krijgt vanuit de holte een straal stinkend vocht over zich heen; de vinder houdt de plek geheim tot de jongen zijn uitgevlogen.",
      "Een grote kuif, een lichtrozebruin verenkleed en zwart-wit gebandeerde vleugels."
    ] },
    { bron:"Vogelbescherming, vogelgids hop", sl:{ i:3, t:"In de broedtijd laat hij een hobo-achtig, ver dragend 'hoep-hoep-hoep' horen. Hij zoekt op de tast naar grote insecten in de grond." }, wn:[
      "Twente, mei.",
      "Kleinschalige weilanden met oude eiken en een vervallen schuur.",
      "Een dikke tak van een oude eik aan de rand van een weiland.",
      "Een ver dragend, hobo-achtig 'hoep-hoep-hoep' klinkt steeds opnieuw; verderop steekt iets een lange snavel in de grond en trekt er een emelt uit.",
      "Een lange, zwarte, iets omlaag gebogen snavel en een grote kuif."
    ] }
  ] },
{ id:"kleine-bonte-specht", no:531, g:"B", n:"Kleine bonte specht", s:"Dryobates minor", r:"VR", l:15, zz:"MA", twin:null,
  h:["BOS","HALF","MOER"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["ACT"],
  x:"grote-bonte-specht",
  t:"De grote bonte specht is lijstergroot, heeft grote witte schoudervlekken en een rode onderstaart. Deze soort is mussengroot, met dwarse witte strepen over rug en vleugels.",
  cs:[
    { sl:{ i:4, t:"Mussengroot, met dwarse witte strepen over de rug. Hij zoekt zijn voedsel in de dunste takken." }, bron:"Vogelbescherming en Sovon, soortpagina kleine bonte specht", wn:[
      "Biesbosch, maart. Een broekbos langs een kreek.",
      "Een vochtig wilgenbos met veel dood hout.",
      "Een klein, rond gat in een dunne, rotte wilgentak hoog in de kruin.",
      "Een zwak, lang aangehouden roffel en een hoog, klagend ‘kie-kie-kie-kie’.",
      "Mussengroot, met dwarse witte strepen over de rug en (bij de man) een rode kruin."
    ] },
    { bron:"Vogelbescherming, vogelgids kleine bonte specht", sl:{ i:4, t:"Mussengroot met een 'geladderde' rug en geen witte schoudervlekken, zoals de grote bonte specht die wel heeft." }, wn:[
      "Betuwe, april. Een zonnige dag.",
      "Een hoogstamboomgaard.",
      "Een dode tak in een oude appelboom.",
      "Iets kleins klimt in de dunste takken en roffelt zacht.",
      "Een zwart-wit geladderde rug en geen witte schoudervlekken."
    ] },
    { bron:"Vogelbescherming, vogelgids kleine bonte specht", sl:{ i:3, t:"In de winter zit hij soms in rietkragen, en zoekt hij voedsel buiten zijn territorium, soms samen met mezen." }, wn:[
      "Overijssel, januari.",
      "Een moeras met rietlanden en elzen.",
      "Een rietkraag langs een plas.",
      "Een mussengroot, zwart-wit dier klimt behendig langs de rietstengels en pikt insecten; een groepje mezen trekt mee.",
      "Horizontale witte strepen op de rug en geen rood onder de staart."
    ] },
    { bron:"Vogelbescherming, vogelgids kleine bonte specht", sl:{ i:3, t:"Hij hakt bijna altijd een nieuw hol met een kleine, precies ronde opening, meestal in een dode tak. Het mannetje heeft een klein rood petje." }, wn:[
      "Achterhoek, mei.",
      "Een landgoed met een hoogstamboomgaard en elzensingels.",
      "Een dode tak van een oude perenboom, met een smal, precies rond gaatje.",
      "Een mannetje met een rood petje kijkt uit het gaatje; uit het nest klinkt bedelend gepiep.",
      "Zo groot als een huismus, zwart-wit met dwarsstrepen op de rug."
    ] }
  ] },
{ id:"kleine-vliegenvanger", no:550, g:"B", n:"Kleine vliegenvanger", s:"Ficedula parva", r:"VR", l:12, zz:"ZZ", twin:null,
  h:["DUIN","BOS","HALF"], a:["DAG"], v:["ONG"], b:["BOOM"], w:["TREK"],
  x:"grauwe-vliegenvanger",
  t:"De grauwe vliegenvanger is groter, egaal grijsbruin met een gestreepte kruin en heeft geen wit in de staart. Deze soort is klein, met een opvallende witte vlek aan weerszijden van de staartbasis.",
  cs:[
    { sl:{ i:4, t:"Witte vlekken aan de zijkanten van een zwarte staart, die hij steeds even opwipt en spreidt." }, bron:"Sovon en Vogelbescherming, soortpagina kleine vliegenvanger", wn:[
      "Schiermonnikoog, eind oktober. Na een paar dagen oostenwind.",
      "Een duinvallei met een klein bosje van berk en populier.",
      "Het lage struikgewas in de luwte van het bosje.",
      "Een droog, ratelend ‘zrrrt’; iets kleins wipt zijn staart steeds even op en spreidt hem.",
      "Klein en grijsbruin met een opvallende oogring; witte vlekken aan de zijkanten van een zwarte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids kleine vliegenvanger", sl:{ i:4, t:"Het mannetje heeft een klein oranje vlekje op de keel, en de staart is zwart met witte zijkanten." }, wn:[
      "Westkapelle, eind mei. Na een warme nacht met oostenwind.",
      "Een zeedijk met een klein bosje van populieren en vlier.",
      "Het bladerdak van het bosje, vlak achter de dijk.",
      "Iets kleins en beweeglijks vangt insecten in de kruin en laat af en toe een helder, dalend liedje horen; de volgende dag is het doorgetrokken.",
      "Een man met een klein oranje vlekje op de keel, een grijze kop en een zwart-witte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids kleine vliegenvanger", sl:{ i:3, t:"In de tweede helft van oktober duikt hij soms op langs de kust, vooral op de Wadden en de Maasvlakte. Zijn roep is een ratelend 'trrrrett', zoals van een winterkoning." }, wn:[
      "Maasvlakte, half oktober. Na een week met harde oostenwind.",
      "Een industriegebied aan zee met een paar bosjes.",
      "Een beschut bosje met wilgen en populieren.",
      "Een bruin diertje met een lichte oogring zit op een open tak, schiet uit naar een mug en roept een ratelend 'trrrrett'.",
      "Een zwarte staart met witte buitenste staartpennen en een lichtgele oogring."
    ] },
    { bron:"Vogelbescherming, vogelgids kleine vliegenvanger", sl:{ i:3, t:"Zijn zang lijkt op een tjiftjaf, gevolgd door een fitis. Broedende mannetjes hebben een klein oranje keelvlekje." }, wn:[
      "Texel, half mei.",
      "Een oud, open bos met hoge loofbomen achter de duinen.",
      "Een open plek midden in het bos.",
      "Uit de kruin klinkt een liedje dat begint als van een tjiftjaf en overgaat in dat van een fitis; de zanger heeft een oranje keelvlekje.",
      "Een grijze kop en halszijden, een witte onderkant en een zwarte staart met witte zijkanten."
    ] }
  ] },
{ id:"koolmees", no:540, g:"B", n:"Koolmees", s:"Parus major", r:"VR", l:14, zz:"A", twin:null,
  h:["BEB","BOS","HALF"], a:["DAG"], v:["ONG","PLANT"], b:["BOOM","GEB"], w:["ACT"],
  x:"pimpelmees",
  t:"De pimpelmees is kleiner, heeft een blauw petje en geen zwarte buikstreep. Deze soort heeft een zwarte kop met witte wangen en een zwarte streep over de gele buik.",
  cs:[
    { sl:{ i:4, t:"Geel met een zwarte kop, witte wangen en een zwarte streep over borst en buik. Hij zingt al in de winter 'tie-tuu'." }, bron:"Vogelbescherming, soortpagina koolmees", wn:[
      "Rotterdam, november. In een volkstuin.",
      "Een stadspark met tuinen en voederplekken.",
      "Een nestkast met een gat van 32 mm, nog vol oud mos van vorig voorjaar.",
      "Een luid ‘tie-tuu, tie-tuu’, ook al in de winter; iets hangt aan een vetbol.",
      "Geel met een zwarte kop, witte wangen en een zwarte streep over borst en buik."
    ] },
    { bron:"Vogelbescherming, vogelgids koolmees", sl:{ i:4, t:"Een zwarte streep over de buik: hoe breder de streep, hoe dominanter het mannetje." }, wn:[
      "Gelderland, mei. Een zonnige dag.",
      "Een tuin met fruitbomen.",
      "Een nestkast aan een schuur.",
      "De ouders brengen om de paar minuten een groene rups naar de kast.",
      "Geel met een zwarte kop en een zwarte streep over de buik."
    ] },
    { bron:"Vogelbescherming, vogelgids koolmees", sl:{ i:3, t:"Twee paren kunnen vlak bij elkaar broeden, zelfs in kasten aan dezelfde boom. De eieren zijn wit met rode vlekjes." }, wn:[
      "Noord-Brabant, mei.",
      "Een gemengd bos met veel nestkasten.",
      "Twee nestkasten op 3 à 4 meter van elkaar aan dezelfde eik.",
      "In beide kasten ligt een nest van mos, haar en veertjes, met elk elf witte eitjes met rode vlekjes.",
      "Een glanzend zwarte kop met een grote witte wang, en een gele onderkant met een zwarte middenstreep."
    ] },
    { bron:"Vogelbescherming, vogelgids koolmees", sl:{ i:3, t:"De najaarstrek loopt van half september tot half november, met een piek half oktober. Hij heeft als enige mees witte buitenste staartpennen." }, wn:[
      "Kust van Noord-Holland, half oktober.",
      "De duinen langs de kust.",
      "Een telpost op een duintop in de vroege ochtend.",
      "Honderden kleine dieren trekken in groepjes laag langs de duinrand naar het zuiden; bij het overvliegen zie je witte buitenste staartpennen.",
      "Een mosgroene rug, blauwgrijze vleugels met een witte streep en witte buitenste staartpennen."
    ] }
  ] },
{ id:"pimpelmees", no:539, g:"B", n:"Pimpelmees", s:"Cyanistes caeruleus", r:"VR", l:12, zz:"A", twin:null,
  h:["BEB","BOS","HALF"], a:["DAG"], v:["ONG","PLANT"], b:["BOOM","GEB"], w:["ACT"],
  x:"koolmees",
  t:"De koolmees is groter, heeft een zwarte kop en een zwarte streep over de buik. Deze soort heeft een blauw petje, een witte kop met een donkere oogstreep en geen buikstreep.",
  cs:[
    { sl:{ i:4, t:"Een blauw petje en blauwe vleugels. Hij hangt behendig ondersteboven aan takjes en rietstengels." }, bron:"Vogelbescherming, soortpagina pimpelmees", wn:[
      "Utrecht, januari. Een rietkraag langs een singel.",
      "Een stadsrand met tuinen, singels en een rietkraag.",
      "Rietpluimen en lisdoddes waarvan de stengels zijn opengepikt.",
      "Iets kleins hangt ondersteboven aan een rietstengel; een fijn ‘tsie-tsie-tsurrr’.",
      "Klein, geel van onder, met een blauw petje en blauwe vleugels."
    ] },
    { bron:"Vogelbescherming, vogelgids pimpelmees", sl:{ i:4, t:"Een blauw petje, waar de koolmees een zwarte kop heeft. Hij past door een invlieggat van 28 mm." }, wn:[
      "Amsterdam, april. Een zonnige dag.",
      "Een achtertuin.",
      "Een nestkast met een gat van 28 mm.",
      "Iets kleins hangt met de buik naar boven aan een wilgenkatje.",
      "Een blauw petje en een gele buik."
    ] },
    { bron:"Vogelbescherming, vogelgids pimpelmees", sl:{ i:3, t:"Hij is waakzaam: komt er een kat of roofvogel aan, dan waarschuwt hij vaak vóór alle andere vogels. Hij is behendig bij pindasilo's." }, wn:[
      "Leiden, februari.",
      "Een stadstuin met struiken en een voederplek.",
      "Een pindasilo aan een tak van een appelboom.",
      "Een klein, geelblauw diertje hangt aan de silo en slaat opeens luid alarm; de anderen schieten weg, en even later sluipt er een kat de tuin in.",
      "Een smalle zwarte oogstreep, een zwartblauwe kinvlek en een gele voorkant."
    ] },
    { bron:"Vogelbescherming, vogelgids pimpelmees", sl:{ i:3, t:"In de winter eet hij veel zaden, onder meer van berk en lariks. Hij zoekt vaak hoog in bomen op dunne takken en twijgen." }, wn:[
      "Drenthe, december.",
      "Een bos met berken en lariksen.",
      "De dunste twijgen hoog in een berk vol katjes.",
      "Een groepje kleine diertjes hangt aan de uiteinden van de twijgen en pikt zaadjes uit de katjes.",
      "Een blauw petje, blauwachtige vleugels en een gele buik."
    ] }
  ] },
{ id:"raaf", no:536, g:"B", n:"Raaf", s:"Corvus corax", r:"VR", l:64, zz:"Z", twin:null,
  h:["BOS","HEI","OPEN"], a:["DAG"], v:["GEW","ONG","PLANT"], b:["BOOM"], w:["ACT"],
  x:"zwarte-kraai",
  t:"De zwarte kraai is kleiner, met een rechte staart en een schor ‘kraa’. Deze soort is buizerdgroot, heeft een wigvormige staart, een zware snavel en een diep ‘krok-krok’.",
  cs:[
    { sl:{ i:4, t:"Een wigvormige staart en een ruige keel. Hij roept een diep, galmend 'krok' en duikelt in de lucht." }, bron:"Vogelbescherming en Sovon, soortpagina raaf", wn:[
      "Drenthe, februari. Boven een uitgestrekt heideveld.",
      "Een groot bos- en heidegebied met verspreide oude grove dennen.",
      "Een groot, stevig takkennest in de kruin van een oude den, bekleed met wol en haar.",
      "Een diep, galmend ‘krok-krok’; twee grote, zwarte dieren duikelen samen en draaien op de rug in de lucht.",
      "Geheel zwart, groot als een buizerd, met een zware snavel, ruige keel en wigvormige staart."
    ] },
    { bron:"Vogelbescherming, vogelgids raaf", sl:{ i:4, t:"Zo groot als een buizerd met een wigvormige staart. De zwarte kraai is een stuk kleiner en heeft een recht afgesneden staart." }, wn:[
      "Veluwe, september. Een koele dag.",
      "Een groot bos.",
      "Een kadaver van een edelhert.",
      "Een groep grote, zwarte dieren eet; een diep 'krok' ver hoorbaar.",
      "Zo groot als een buizerd, zwart, met een zware snavel en een wigvormige staart."
    ] },
    { bron:"Vogelbescherming, vogelgids raaf", sl:{ i:3, t:"Hij zweeft op thermiek zoals een roofvogel, wat de zwarte kraai niet doet. Hij zoekt soms kilometers van zijn nest voedsel, ook op kwelders en weilanden." }, wn:[
      "Friesland, september.",
      "Een kwelder langs de Waddenkust.",
      "Een weiland achter de dijk, vol emelten.",
      "Een paar grote, zwarte dieren cirkelt hoog op de thermiek zoals buizerds, landt dan en pikt emelten; een rauw, rollend 'kroa-kroa'.",
      "Zwart met een groene en paarse glans, en een zware, lange snavel die voor meer dan de helft bevederd is."
    ] },
    { bron:"Vogelbescherming, vogelgids raaf", sl:{ i:3, t:"De jongen blijven 4 tot 7 weken op het nest en daarna nog maanden in de buurt. Aan het eind van de zomer verlaten ze het geboortegebied." }, wn:[
      "Flevoland, juni.",
      "Een uitgestrekt bosgebied met open plekken.",
      "Een oude populier met een breed, plat nest hoog in de kruin.",
      "Vier jonge dieren zijn net van het nest; ze bedelen luid en blijven in de buurt van de ouders.",
      "Groot en helemaal zwart, met een grote kop en in de vlucht een wigvormige staart."
    ] }
  ] },
{ id:"ruigpootuil", no:523, g:"B", n:"Ruigpootuil", s:"Aegolius funereus", r:"VR", l:25, zz:"ZZ", twin:null,
  h:["BOS"], a:["NACHT"], v:["GEW"], b:["BOOM"], w:["ACT"],
  x:"steenuil",
  t:"De steenuil heeft een platte kop, gele ogen onder ‘boze’ wenkbrauwen en zit in kleinschalig boerenland. Deze soort heeft een grote, ronde kop met een licht gezicht met donkere rand en zit in oud naaldbos.",
  cs:[
    { sl:{ i:4, t:"Dicht bevederde poten en een wit gezicht met een donkere rand. Hij broedt in oude holen van de zwarte specht." }, bron:"Sovon, soortpagina ruigpootuil", wn:[
      "Midden-Drenthe, maart. Een koude, windstille nacht.",
      "Een groot, oud naaldbos met sparren en grove dennen.",
      "Een oud hol van een zwarte specht, hoog in een beuk.",
      "Een snelle reeks zachte, fluitende ‘poe-poe-poe-poe’, die aanzwelt en ver draagt.",
      "Klein, met een grote ronde kop, een wit gezicht met donkere rand, gele ogen en dicht bevederde poten."
    ] },
    { bron:"Sovon, soortpagina ruigpootuil", sl:{ i:4, t:"Een grote, vierkante kop en een wit gezicht met donkere rand. Zijn roep is een snelle reeks zachte 'poe-poe-poe'." }, wn:[
      "Drenthe, juni. Een warme nacht.",
      "Een groot naaldbos.",
      "Een speciale nestkast hoog in een den.",
      "Jongen kijken 's nachts uit de kast.",
      "Klein, met een grote vierkante kop en een wit gezicht met donkere rand."
    ] },
    { bron:"Sovon, soortpagina ruigpootuil", sl:{ i:3, t:"Het mannetje roept meestal vanuit een boomtop, waardoor het geluid ver draagt. Het vrouwtje roept kort 'chuk'. Hij wordt geteld in de schemering en 's nachts." }, wn:[
      "Drenthe, februari. Een windstille nacht.",
      "Een donker, uitgestrekt dennenbos.",
      "Een bospad waar tellers in het donker staan te luisteren.",
      "Vanuit een boomtop klinkt een ver dragende reeks; een tweede dier antwoordt vlakbij met een kort 'chuk'.",
      "Klein, met een wit gezicht met donkere rand, gele ogen en dicht bevederde poten."
    ] },
    { bron:"Sovon, soortpagina ruigpootuil", sl:{ i:3, t:"Hij nestelt in holen van de zwarte specht en in nestkasten van geschikt formaat. In muizenrijke jaren legt hij eerder." }, wn:[
      "Drenthe, eind maart.",
      "Een gemengd bos met oude beuken en dennen.",
      "Een nestkast van flink formaat, hoog aan een den.",
      "Bij een controle zit er al een broedend vrouwtje op eieren, eerder dan in andere jaren; langs de bosranden wemelt het dit voorjaar van de muizen.",
      "Een grote, vierkante kop, een wit gezicht met donkere rand en gele ogen."
    ] }
  ] },
{ id:"zeearend", no:508, g:"B", n:"Zeearend", s:"Haliaeetus albicilla", r:"VR", l:85, zz:"ZZ", twin:null,
  h:["MOER","STIL","ZEE"], a:["DAG"], v:["VIS","GEW"], b:["BOOM"], w:["ACT"],
  x:"buizerd",
  t:"De buizerd is veel kleiner, met een korte, gebandeerde staart. Deze soort heeft een spanwijdte van meer dan twee meter, ‘plankvleugels’ en (oud) een korte witte wigstaart.",
  cs:[
    { sl:{ i:4, t:"Brede 'plankvleugels', een zware gele snavel en een korte witte staart. Hij is de grootste roofvogel van Nederland." }, bron:"Sovon, soortpagina zeearend; Vogelbescherming", wn:[
      "Grens van Groningen en Friesland, december. Een heldere winterdag.",
      "Een groot meer met rietlanden, plassen en verspreide bosjes.",
      "Een reusachtig takkennest in een oude populier aan de rand van een moerasbos.",
      "Duizenden ganzen vliegen tegelijk op als er iets enorms overkomt.",
      "Enorm, met brede ‘plankvleugels’, een zware gele snavel en een korte witte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids zeearend", sl:{ i:4, t:"Een witte staart en een lichte kop bij volwassen dieren. Hij vist grote vissen uit het water." }, wn:[
      "Biesbosch, april. Een heldere dag.",
      "Een zoetwatergetijdengebied.",
      "Een nest in een wilg.",
      "Iets enorms vist een karper uit het water.",
      "Bruin, met een lichte kop en witte staart."
    ] },
    { bron:"Vogelbescherming, vogelgids zeearend", sl:{ i:3, t:"In de winter zit hij ook in grote heide- en hoogveengebieden. Jonge dieren zijn donkerbruin met lichte vlekken en een grotendeels donkere snavel." }, wn:[
      "Drenthe, januari.",
      "Een groot heide- en hoogveengebied.",
      "Een dode den midden op de heide.",
      "Een enorm, donkerbruin dier met lichte vlekken zit op de den; zijn snavel is grotendeels donker.",
      "Brede, gevingerde vleugels die recht worden gehouden, een ver uitstekende kop en een korte, wigvormige staart."
    ] },
    { bron:"Vogelbescherming, vogelgids zeearend", sl:{ i:3, t:"Hij eet ook watervogels en slaat soms een eend in de vlucht. In de winter eet hij vaak aas, vooral als er ijs ligt." }, wn:[
      "Grens van Groningen en Friesland, februari. Er ligt ijs.",
      "Een groot meer met rietlanden en eilanden.",
      "Een wak in het ijs vol eenden en meerkoeten.",
      "Een enorm dier slaat in de vlucht een eend uit de groep; even later probeert een tweede hem de prooi afhandig te maken.",
      "Een witte staart, een lichte kop en een gele snavel, met een spanwijdte van ruim twee meter."
    ] }
  ] },
{ id:"zwarte-mees", no:538, g:"B", n:"Zwarte mees", s:"Periparus ater", r:"VR", l:11, zz:"MA", twin:null,
  h:["BOS"], a:["DAG"], v:["ONG","PLANT"], b:["BOOM","HOL"], w:["ACT"],
  x:"glanskop",
  t:"De glanskop heeft geen witte nekvlek en geen vleugelstreepjes en zit in loofbos. Deze soort heeft een witte vlek in de nek, twee witte vleugelstreepjes en zit vooral in naaldbos.",
  cs:[
    { sl:{ i:4, t:"Een witte nekvlek en twee witte vleugelstreepjes. Hij leeft vooral in naaldbossen." }, bron:"Vogelbescherming en Sovon, soortpagina zwarte mees", wn:[
      "Veluwe, oktober. Een rustige najaarsdag.",
      "Een uitgestrekt naaldbos met fijnsparren en douglas.",
      "Een holte tussen boomwortels, laag bij de grond.",
      "Een snel, hoog ‘tsie-tsuu tsie-tsuu’ uit de kruin; kleine diertjes hangen tussen de naalden.",
      "Heel klein, met een zwarte kop, witte wangen, een witte nekvlek en twee witte vleugelstreepjes."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte mees", sl:{ i:4, t:"Een witte nekvlek op een zwarte kop. Hij is de kleinste mees en eet zaad uit sparrenkegels." }, wn:[
      "Zuid-Nederland, januari. Een koude dag.",
      "Een fijnsparrenbos.",
      "Sparrenkegels.",
      "Kleine diertjes eten zaad uit de kegels, samen met goudhaantjes.",
      "Heel klein, met een zwarte kop en een witte nekvlek."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte mees", sl:{ i:3, t:"Een groepje coniferen in de tuin kan hem aantrekken. Bij opwinding zet hij een kuifje op." }, wn:[
      "Arnhem, januari.",
      "Een tuin aan de rand van een bos, met een groepje coniferen in een hoek.",
      "Een voederplek met zonnebloempitten en vetbollen onder de coniferen.",
      "Een heel klein diertje pakt een zonnebloempit, zet even een kuifje op en verdwijnt weer tussen de coniferen.",
      "Een grote donkere kop met witte wangen, een lichte vlek in de nek, twee witte vleugelstreepjes en geen streep over de buik."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte mees", sl:{ i:3, t:"In verzuurde naaldbossen ontbreekt kalk, wat bij hem en de koolmees kan leiden tot dunne eischalen en misvormde jongen." }, wn:[
      "Drenthe, juni.",
      "Een naaldbos op arme, verzuurde zandgrond.",
      "Een nestkast aan een spar, die onderzoekers controleren.",
      "In de kast liggen eitjes met een opvallend dunne schaal en een jong met een vervormde poot.",
      "Klein, met een blauwgrijze rug, een donkere kop met witte wangen en twee witte vleugelstreepjes."
    ] }
  ] },
{ id:"zwarte-roodstaart", no:552, g:"B", n:"Zwarte roodstaart", s:"Phoenicurus ochruros", r:"VR", l:14, zz:"MA", twin:null,
  h:["BEB","DUIN"], a:["DAG"], v:["ONG"], b:["GEB","STEEN"], w:["TREK","ACT"],
  x:"gekraagde-roodstaart",
  t:"De gekraagde roodstaart heeft (bij de man) een oranje borst en witte voorhoofdsband en broedt in boomholtes. Deze soort is roetgrijs tot zwart en broedt op richels van gebouwen.",
  cs:[
    { sl:{ i:4, t:"Roetgrijs met een roestrode staart die steeds trilt. Zijn liedje klinkt als geschud grind." }, bron:"Vogelbescherming, soortpagina zwarte roodstaart", wn:[
      "Rotterdamse haven, oktober. Een zonnige middag.",
      "Een industrieterrein met loodsen, containers en braakliggend terrein.",
      "Een richel hoog onder een dakgoot van een loods.",
      "Een krassend liedje dat klinkt alsof er grind wordt geschud; een staart die steeds trilt.",
      "Roetgrijs tot zwart, met een roestrode staart en (bij de man) een witte vleugelvlek."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte roodstaart", sl:{ i:4, t:"Roetgrijs met een roestrode staart. Hij zingt al voor zonsopkomst vanaf het hoogste punt van een dak." }, wn:[
      "Zuid-Nederland, april. Vroeg in de ochtend.",
      "Een dorp met oude huizen.",
      "De nok van een dak.",
      "Nog vóór zonsopkomst een kort, rasperig liedje van het hoogste punt van een dak; een nest op een balk in een schuur.",
      "Roetgrijs met een roestrode staart."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte roodstaart", sl:{ i:3, t:"In steden jaagt hij 's nachts op insecten onder kunstlicht. Hij gebruikt hoge uitkijkposten zoals dakranden en antennes." }, wn:[
      "Rotterdam, juni. Een warme nacht.",
      "Een bedrijventerrein met loodsen.",
      "Een lantaarnpaal boven een parkeerterrein.",
      "In het licht van de lamp vangt een klein, donker dier insecten en keert telkens terug op de lamp.",
      "Roetgrijs met een witte vleugelvlek en een roestkleurig achtereind dat trilt."
    ] },
    { bron:"Vogelbescherming, vogelgids zwarte roodstaart", sl:{ i:3, t:"Hij zoekt kale, warme plekken op en vertrekt als die dichtgroeien. Het vrouwtje is dof roetbruingrijs." }, wn:[
      "Almere, juli.",
      "Een nieuwbouwwijk met platte daken en braakliggende kavels.",
      "Een plat dak met grind en wat onkruid, naast een kavel waar nog niet gebouwd is.",
      "Een onopvallend, roetbruin vrouwtje pikt rupsen en spinnen tussen het onkruid en brengt ze naar een gat in de muur.",
      "Een vrouwtje: dof roetbruingrijs, rechtop zittend, met een roestkleurig, trillend achtereind."
    ] }
  ] },
{ id:"goudjakhals", no:133, g:"Z", n:"Goudjakhals", s:"Canis aureus", r:"BAL", l:100, zz:"ZZ", twin:null,
  h:["MOER","OPEN","HALF"], a:["NACHT","SCHEMER"], v:["GEW","ONG","PLANT"], b:["HOL"], w:["ACT"],
  x:"wolf",
  t:"De wolf is veel groter (schouderhoogte 70–80 cm), grijzer, met een zware kop en prenten van zo'n 10 cm. Deze soort is nauwelijks groter dan een vos, goudbruin, met een kortere staart en prenten van rond de 6 cm.",
  cs:[
    { sl:{ i:4, t:"Goudgrijs met rossige poten en oren, en een vrij korte staart met een donkere punt. Hij is zo groot als een vos maar hoger op de poten." }, bron:"BIJ12, goudjakhals; Zodion, soortpagina goudjakhals", wn:[
      "Noord-Friesland, februari. Een grauwe, winderige dag.",
      "Een buitendijkse kwelder met getijdengeulen, grenzend aan akkers en weiland.",
      "Een dichte rietkraag en ruigte aan de voet van de zeedijk.",
      "Op een wildcamera 's nachts een slank, hoogpotig dier langs de dijk; bij een doodgebeten schaap is DNA verzameld.",
      "Goudgrijs met rossige poten en oren, een spitse snuit en een vrij korte staart met een donkere punt."
    ] },
    { bron:"BIJ12, goudjakhals in Nederland", sl:{ i:3, t:"Hij huilt in groepen met een hoog, jodelend gejank. De wolf huilt lager en langer." }, wn:[
      "Drenthe, oktober. Een heldere nacht.",
      "Een beekdal met ruig grasland, rietkragen en kleine bosjes.",
      "Een dichte rietruigte langs de beek, ver van paden.",
      "Een hoog, jankend en jodelend gehuil dat door de groep wordt overgenomen; op een cameraval een slank dier dat muizen vangt.",
      "Zo groot als een vos maar hoger op de poten, geelgrijs met een gouden gloed, met een vrij korte staart met een donkere punt."
    ] },
    { bron:"Zodion, soortpagina goudjakhals", sl:{ i:3, t:"Hij eet vooral kleine knaagdieren en aas, en leeft in kleinschalig landschap met bosjes." }, wn:[
      "Overijssel, november. Een vochtige, mistige ochtend.",
      "Een kleinschalig landschap met weilanden, houtwallen en bosjes.",
      "Een greppel langs een houtwal, aan de rand van een weiland.",
      "In de modder een rijtje slanke prenten, kleiner dan van een wolf; even verderop een keutel vol fijne haren en botjes van muizen.",
      "Zo groot als een vos maar hoger op de poten, goudgrijs met een rossige gloed, een spitse snuit en een vrij korte staart."
    ] },
    { bron:"Zodion, soortpagina goudjakhals", sl:{ i:3, t:"Een ouderpaar krijgt in april of mei twee tot vier jongen; de jongen blijven een tijd bij de ouders." }, wn:[
      "Friesland, juni. Een warme avond.",
      "Een rustig gebied met ruig grasland, rietkragen en bosjes.",
      "Een dichte ruigte aan de rand van een bosje, ver van paden.",
      "Bij schemer drie slanke, rossige jongen die voor een hol spelen; een volwassen dier komt aanlopen met een muis in de bek.",
      "Zo groot als een vos maar hoger op de poten, rossig-goudgrijs, met een spitse snuit en een vrij korte staart met een donkere punt."
    ] }
  ] },
{ id:"pimpernelblauwtje", no:601, g:"V", n:"Pimpernelblauwtje", s:"Phengaris teleius", r:"HR", l:3.5, zz:"ZZ", twin:"donker-pimpernelblauwtje",
  h:["OPEN","MOER"], a:["DAG"], v:["PLANT","ONG"], b:["VEG","GROND"], w:["LARVE"],
  x:"donker-pimpernelblauwtje",
  t:"Het donker pimpernelblauwtje is van onderen egaal donker chocoladebruin met maar één rij stippen, en de rups wordt sneller door de gewone steekmier geadopteerd. Deze soort is van onderen lichtbruin met twee rijen zwarte stippen en leeft samen met de moerassteekmier.",
  cs:[
    { sl:{ i:3, t:"De rups laat zich door rode steekmieren het nest in slepen en leeft daar verder van mierenbroed." }, bron:"De Vlinderstichting; Natura 2000-profiel H1059; BIJ12", wn:[
      "Bij Den Bosch, juli. Een warme, zonnige middag.",
      "Een vochtig, schraal en bloemrijk hooiland, laat in het jaar gemaaid.",
      "Hoge, donkerrode bloemhoofdjes op lange stelen, ruim boven het gras uit.",
      "Een klein, blauw diertje legt eitjes in de bloemknoppen; later in de zomer slepen mieren een rupsje hun nest in.",
      "Spanwijdte zo'n 3,5 cm; bovenkant blauw met donkere vlekjes, onderkant lichtbruin met twee rijen zwarte stippen."
    ] },
    { bron:"De Vlinderstichting, soortpagina pimpernelblauwtje", sl:{ i:4, t:"Een lichte onderkant met twee rijen stippen. Bij het donker pimpernelblauwtje is de onderkant chocoladebruin." }, wn:[
      "Noord-Brabant, begin augustus. Vroeg in de ochtend na een koele nacht.",
      "Een hooiland dat in fasen wordt gemaaid: een deel is al kort, een deel staat nog.",
      "Hoge, roodbruine bloemknopjes van de waardplant in het ongemaaide deel.",
      "Kleine, blauwe diertjes met dauw op de vleugels zitten met de vleugels dicht op die knopjes.",
      "Onderkant licht grijsbruin met twee rijen zwarte stippen."
    ] },
    { bron:"Natura 2000-profiel H1059", sl:{ i:3, t:"Eén eitje per jong, klein bloemhoofdje. Het donker pimpernelblauwtje kiest juist grote hoofdjes en legt er soms een paar eitjes op." }, wn:[
      "Noord-Brabant, half juli. Een zonnige middag.",
      "Een vochtige, bloemrijke slootkant langs een hooiland.",
      "Een paar hoge planten met donkerrode bloemhoofdjes; sommige hoofdjes zijn nog jong en klein, andere al groot.",
      "Een klein, blauw diertje legt telkens één eitje op een jong, klein bloemhoofdje en vliegt dan door naar het volgende.",
      "Bovenkant blauw met donkere vlekjes, onderkant licht met twee rijen zwarte stippen."
    ] },
    { bron:"Natura 2000-profiel H1059", sl:{ i:3, t:"De rups overwintert in het nest van de moerassteekmier, eet daar mierenbroed en verpopt er in mei of juni." }, wn:[
      "Noord-Brabant, eind juni. Een warme ochtend.",
      "Een schraal, vochtig hooiland met veel hoge planten met donkerrode bloemhoofdjes, nog niet gemaaid.",
      "Laag tussen het gras, rond een paar kleine aarden hoopjes van steekmieren.",
      "Een pas uitgeslopen diertje met nog slappe, verfrommelde vleugels kruipt vlak boven een mierennest langs een grashalm omhoog.",
      "Spanwijdte zo'n 3,5 cm; bovenkant blauw, onderkant licht grijsbruin met twee rijen zwarte stippen."
    ] }
  ] },
{ id:"teunisbloempijlstaart", no:606, g:"V", n:"Teunisbloempijlstaart", s:"Proserpinus proserpina", r:"HR", l:4.5, zz:"Z", twin:null,
  h:["OPEN","STROOM","HALF"], a:["SCHEMER","NACHT"], v:["PLANT"], b:["VEG","GROND"], w:["LARVE"],
  x:"groot-avondrood",
  t:"De rups van groot avondrood heeft een echte ‘pijl’ op het achterlijf en grote oogvlekken achter de kop. Deze rups mist de pijl en heeft op die plek een bultje met een oogvlek; de vlinder is groen in plaats van roze.",
  cs:[
    { sl:{ i:3, t:"De rups heeft geen stekel op het achterlijf, terwijl de meeste pijlstaartrupsen die wel hebben." }, bron:"De Vlinderstichting, soortpagina en monitoringhandleiding teunisbloempijlstaart", wn:[
      "Uiterwaarden bij Nijmegen, juli. Laat in de middag.",
      "Een rivieruiterwaard met ruigte, zandige oevers en struweel.",
      "Een ruig stuk met harig wilgenroosje en basterdwederik.",
      "Een dikke groene of bruine rups zonder stekel op het achterlijf; eenmaal volgroeid verdwijnt hij in het strooisel om als pop te overwinteren.",
      "Een kleine, gedrongen vlinder met groene, getande vleugels, een donkere middenband en oranje achtervleugels; vliegt in de schemering."
    ] },
    { bron:"De Vlinderstichting, soortpagina teunisbloempijlstaart", sl:{ i:4, t:"Een kleine pijlstaart met groene, getande voorvleugels en oranjegele achtervleugels. Hij zweeft in de schemering voor bloemen." }, wn:[
      "Maasvallei bij Roermond, juni. Een warme avond.",
      "Een grindgat met ruige, zandige oevers.",
      "Een braakliggend stuk met kaardebollen, kattenstaart en ruigte.",
      "In de schemering zweeft iets kleins en snels als een kolibrie voor de bloemen en schiet dan schichtig weg.",
      "Klein, met groene vleugels met een getande rand en oranjegele achtervleugels."
    ] },
    { bron:"De Vlinderstichting, soortpagina teunisbloempijlstaart", sl:{ i:4, t:"Een kleine, gedrongen pijlstaart met onregelmatig getande, groene voorvleugels en oranjegele achtervleugels met zwarte randen." }, wn:[
      "Zuid-Limburg, eind mei. Een warme avond.",
      "Een open plek in een vochtig bos, met een warme bosrand.",
      "Een ruige begroeiing met veel basterdwederik.",
      "Een klein, gedrongen dier met groene, onregelmatig getande voorvleugels met donkere banden zit op een stengel.",
      "Oranjegele achtervleugels met zwarte randen; de voorvleugel is zo'n 2 cm lang."
    ] },
    { bron:"De Vlinderstichting, soortpagina teunisbloempijlstaart", sl:{ i:3, t:"Hij overwintert als pop in de strooisellaag. De rups heeft een matgele vlek op de plek waar andere pijlstaartrupsen een stekel hebben." }, wn:[
      "Noord-Brabant, oktober.",
      "Een warme, open bosrand.",
      "De strooisellaag onder uitgebloeide ruigtekruiden.",
      "Bij het voorzichtig doorzoeken van het strooisel ligt er een pop, die daar de winter zal doorbrengen.",
      "In de zomer at hier een grote rups met op het achterlijf een matgele vlek in plaats van een stekel."
    ] }
  ] },
{ id:"grote-vos", no:603, g:"V", n:"Grote vos", s:"Nymphalis polychloros", r:"BAL", l:6, zz:"Z", twin:null,
  h:["BOS","HALF"], a:["DAG"], v:["PLANT"], b:["BOOM"], w:["SLAAP"],
  x:"kleine-vos",
  t:"De kleine vos is kleiner, feller oranje, heeft een witte vlek bij de vleugelpunt en blauwe randvlekjes op alle vleugels, en de rups eet brandnetel. Deze soort is groter en doffer, met blauwe randjes alleen op de achtervleugels, en de rupsen leven in een gezamenlijk spinsel op iep of wilg.",
  cs:[
    { sl:{ i:3, t:"De rupsen leven samen in een spinsel hoog in iepen en wilgen. De vlinder overwintert en vliegt al op de eerste warme dagen." }, bron:"De Vlinderstichting, De dagvlinders van Nederland (grote vos)", wn:[
      "Noord-Brabant, maart. De eerste warme dag van het jaar.",
      "Een oude bosrand met vrijstaande iepen en wilgen langs een zonnig pad.",
      "Een holle boom en een houtstapel waarin iets heeft overwinterd.",
      "Iets groots en oranjes laat zich opwarmen op een zonnige stam; later in het voorjaar een spinsel vol zwarte rupsen hoog in een iep.",
      "Spanwijdte zo'n 6 cm; oranjebruin met zwarte vlekken en een smalle rand van blauwe vlekjes langs de achtervleugels."
    ] },
    { bron:"De Vlinderstichting, soortpagina grote vos", sl:{ i:4, t:"Groter dan de kleine vos en zonder witte vlek bij de vleugelpunt. Hij zuigt graag aan boomsap en rottend fruit." }, wn:[
      "Limburg, juli. Een warme dag.",
      "Een oude hoogstamboomgaard naast een bosrand.",
      "Een eik met uitvloeiend sap en rottend fruit onder de bomen.",
      "Verse, grote, oranje exemplaren zuigen aan het sap; na een paar weken zijn ze verdwenen tot het volgende voorjaar.",
      "Spanwijdte zo'n 6 cm; oranjebruin met zwarte vlekken en zonder witte vlek bij de vleugelpunt."
    ] },
    { bron:"De Vlinderstichting, soortpagina grote vos", sl:{ i:3, t:"Eerst leeft een heel nest rupsen bij elkaar, later zoekt elke rups zijn eigen zonnige tak. De poppen hangen soms aan een hek of schuurtje vlak bij de boom." }, wn:[
      "Gelderland, begin juli.",
      "Een bosrand met oude, vrijstaande iepen en een boomgaard.",
      "Een oud houten hek en een schuurtje onder een iep.",
      "Aan het hek hangen een paar poppen; een eind verderop zonnen zwarte rupsen met witte spikkels, oranje lengtestrepen en oranjebruine doorns op een uitstekende tak.",
      "De vlinder: oranjebruin, met op de voorvleugel vier zwarte vlekken in het midden en geen blauwe maanvlekken langs de rand."
    ] },
    { bron:"De Vlinderstichting, soortpagina grote vos", sl:{ i:2, t:"Hij overwintert als vlinder op koele, donkere plekken, zoals holle bomen, houtstapels en oude houten schuurtjes." }, wn:[
      "Twente, half februari. Een eerste zachte, zonnige dag.",
      "Een erf aan de rand van een vochtig, open bos.",
      "Een houtstapel tegen een oude, houten schuur.",
      "Uit de houtstapel kruipt een middelgroot, oranjebruin dier dat op een stam gaat zonnen.",
      "Donkerbruine tot zwarte poten en ronde zwarte vlekken op de vleugels."
    ] }
  ] },
{ id:"donker-pimpernelblauwtje", no:602, g:"V", n:"Donker pimpernelblauwtje", s:"Phengaris nausithous", r:"HR", l:3.5, zz:"ZZ", twin:"pimpernelblauwtje",
  h:["OPEN","MOER"], a:["DAG"], v:["PLANT","ONG"], b:["VEG","GROND"], w:["LARVE"],
  x:"pimpernelblauwtje",
  t:"Het pimpernelblauwtje is van onderen lichter grijsbruin met twee rijen zwarte stippen, vliegt iets eerder en legt één eitje per klein bloemhoofdje. Het donker pimpernelblauwtje zoekt juist de grote, nog gesloten hoofdjes in ruigere vegetatie en leeft met de gewone steekmier.",
  cs:[
    { bron:"De Vlinderstichting; Natura 2000-profiel H1061; De dagvlinders van Nederland", sl:{ i:4, t:"Een egaal donker koffiebruine onderkant met maar één rij stippen. Het vrouwtje legt meerdere eitjes in grote bloemhoofdjes die nog niet bloeien." }, wn:[
      "Midden-Limburg, langs de Roer, eind juli. Een warme, benauwde middag.",
      "Een beekdal met vochtige graslanden, sloten en ruige randen langs de weg.",
      "Een wegberm en slootkant met hoge ruigte, waartussen een waardplant met donkerrode bloemhoofdjes staat.",
      "Kleine blauwe diertjes leggen meerdere eitjes in grote, nog gesloten bloemhoofdjes; in de ruigte veel nesten van de gewone steekmier.",
      "Spanwijdte zo'n 3,3 cm; onderkant egaal donker koffiebruin met één rij zwarte stippen."
    ] },
    { bron:"De Vlinderstichting; Natura 2000-profiel H1061", sl:{ i:2, t:"Hij zoekt de ruigere, iets beschaduwde randen op, waar de gewone steekmier woont. De rups wordt daar meestal binnen een kwartier door de mieren meegenomen." }, wn:[
      "Midden-Limburg, begin augustus. Een warme, bewolkte avond.",
      "Een beekdal met hooilanden die laat in het jaar worden gemaaid.",
      "Een ruige slootrand in de halfschaduw van een rij elzen, waar niet gemaaid wordt.",
      "Kleine, donkere diertjes slapen met dichtgevouwen vleugels op de donkerrode bloemhoofdjes, soms met een paar op één hoofdje.",
      "Het mannetje is van boven donkerblauw met een brede zwarte rand; de onderkant is chocoladebruin met één rij stippen."
    ] },
    { bron:"De Vlinderstichting, soortpagina donker pimpernelblauwtje", sl:{ i:3, t:"Mannetjes komen 1 tot 3 dagen eerder uit de pop dan vrouwtjes. Ze drinken vooral nectar van grote pimpernel." }, wn:[
      "Midden-Limburg, begin juli. Vroeg in de ochtend.",
      "Een ruige wegberm en slootkant met hoge kruiden.",
      "Hoge planten met grote, dieprode bloemhoofdjes.",
      "De eerste diertjes van het seizoen zijn allemaal mannetjes; ze drinken nectar op de bloemhoofdjes.",
      "Van onderen warm bruin als kaneel; langs de achterrand loopt een enkele rij vage vlekjes."
    ] },
    { bron:"De Vlinderstichting, soortpagina donker pimpernelblauwtje", sl:{ i:3, t:"Na de derde vervelling valt de rups op de grond. De gewone steekmier neemt hem vaak al binnen een kwartier mee naar het nest." }, wn:[
      "Midden-Limburg, eind augustus.",
      "Een vochtige berm langs een beekje, met ruigte.",
      "Tussen de graspollen veel nesten van de gewone steekmier, vlak bij de waardplanten.",
      "Een rupsje laat zich van een bloemhoofdje vallen, en binnen een kwartier sleept een mier het naar binnen.",
      "Het vrouwtje legde hier een paar eitjes bij elkaar, op een groot bloemhoofdje dat nog dicht zat."
    ] }
  ] },
{ id:"kleine-vos", no:null, g:"V", n:"Kleine vos", s:"Aglais urticae", r:"NB", l:5, zz:null, twin:null,
  h:["HALF","BEB","OPEN"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["SLAAP"] },
{ id:"groot-avondrood", no:null, g:"V", n:"Groot avondrood", s:"Deilephila elpenor", r:"NB", l:6, zz:null, twin:null,
  h:["HALF","STROOM","BEB"], a:["SCHEMER","NACHT"], v:["PLANT"], b:["VEG","GROND"], w:["LARVE"] },
{ id:"grote-weerschijnvlinder", no:604, g:"V", n:"Grote weerschijnvlinder", s:"Apatura iris", r:"BAL", l:6.5, zz:"Z", twin:null,
  h:["BOS"], a:["DAG"], v:["PLANT","ONG"], b:["BOOM"], w:["LARVE"],
  x:"kleine-ijsvogelvlinder",
  t:"De kleine ijsvogelvlinder is kleiner, zwart met een witte band maar zonder paarse glans en zonder oogvlek op de achtervleugel, en zweeft laag langs bosranden met kamperfoelie. Deze soort glanst (bij het mannetje) paars en heeft een oranje omrande oogvlek op de achtervleugel.",
  cs:[
    { sl:{ i:4, t:"De bovenkant glanst paars in het licht. Hij likt aan uitwerpselen en zelfs stinkende kaas, maar bijna nooit aan bloemen." }, bron:"De Vlinderstichting, De dagvlinders van Nederland (grote weerschijnvlinder)", wn:[
      "Zuidoost-Veluwe, juli. Een warme, windstille ochtend.",
      "Een oud loofbos met open plekken, brede lanen en veel boswilg langs de randen.",
      "De bovenste takken van een vrijstaande eik waar mannetjes elkaar achternazitten, en een boswilg aan een beschaduwde bosrand.",
      "Iets groots zit op het pad te likken aan een uitwerpsel en een plasje; een stinkend stukje kaas lokt hem naar beneden.",
      "Spanwijdte zo'n 6,5 cm; bruinzwart met een witte band, in het licht paars glanzend, met een oogvlek op de achtervleugel."
    ] },
    { bron:"De Vlinderstichting, soortpagina grote weerschijnvlinder", sl:{ i:3, t:"De rups leeft op boswilg en heeft twee hoorntjes op de kop, waardoor hij er van opzij uitziet als een slak." }, wn:[
      "Noord-Brabant, mei. Een zonnige ochtend.",
      "Een loofbos met brede, zonnige paden.",
      "Een wilg met brede, ronde bladeren in de halfschaduw aan de bosrand.",
      "Op zo'n blad een groene rups met twee hoorntjes op de kop, die er van opzij uitziet als een slak.",
      "Later in de zomer vliegt hier een grote, bruinzwarte vlinder met een witte band."
    ] },
    { bron:"De Vlinderstichting, soortpagina grote weerschijnvlinder", sl:{ i:3, t:"De rups overwintert halfvolgroeid in een takvork of schorsspleet van de waardboom, en gaat van eind maart tot begin mei weer eten." }, wn:[
      "Noord-Brabant, januari.",
      "Een vochtig, oud loofbos in een beekdal, met wilgenstruweel langs de paden.",
      "Een boswilg van zo'n vijf meter aan een beschutte bosrand.",
      "In een takvork zit een halfvolgroeid, bruin rupsje met twee hoorntjes op de kop, roerloos tot het voorjaar.",
      "In het voorjaar wordt hij groen, met schuine gele strepen op de flanken en rode punten aan de hoorntjes."
    ] },
    { bron:"De Vlinderstichting, soortpagina grote weerschijnvlinder", sl:{ i:3, t:"Het vrouwtje is bruin zonder glans en legt haar eitjes één voor één op de bovenkant van oudere bladeren van een wilg van 4 tot 5 meter." }, wn:[
      "Achterhoek, juli.",
      "Een elzen- en wilgenbroek met brede paden.",
      "Een halfbeschaduwde wilg langs een pad, met oudere bladeren op een meter of vier hoogte.",
      "Een bruin vrouwtje zonder glans legt één eitje op de bovenkant van een oud blad en vliegt dan weer hoog de kroon in.",
      "Bij het mannetje in de zon een blauwpaarse glans op de bovenkant, en een klein donker vlekje bij de achterrand van de voorvleugel."
    ] }
  ] },
{ id:"kleine-ijsvogelvlinder", no:605, g:"V", n:"Kleine ijsvogelvlinder", s:"Limenitis camilla", r:"BAL", l:5.5, zz:"Z", twin:null,
  h:["BOS","HALF"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["LARVE"],
  x:"grote-weerschijnvlinder",
  t:"De grote weerschijnvlinder is groter, glanst (bij het mannetje) paars en heeft een oogvlek op de achtervleugel; hij vliegt vooral hoog in de boomkruinen. Deze soort zweeft laag en sierlijk langs schaduwrijke bosranden en zet eitjes af op kamperfoelie.",
  cs:[
    { sl:{ i:3, t:"Hij vliegt afwisselend klapperend en lang zwevend door halfschaduw. De rups leeft op wilde kamperfoelie." }, bron:"De Vlinderstichting, De dagvlinders van Nederland (kleine ijsvogelvlinder)", wn:[
      "Twente, juni. Een zonnige middag na een regenbui.",
      "Een vochtig, half beschaduwd bos met eiken en berken en brede, open paden.",
      "Wilde kamperfoelie die in slingers over de struiken langs de bosrand hangt.",
      "Iets zwarts klappert afwisselend en zweeft lang, steeds rond dezelfde zonnige plek; in de winter een dubbelgevouwen blaadje met een rupsje erin op een kamperfoelietakje.",
      "Spanwijdte zo'n 5,5 cm; bovenkant zwart met een witte vlekkenband, onderkant oranjebruin met wit en zwarte stippen."
    ] },
    { bron:"De Vlinderstichting, soortpagina kleine ijsvogelvlinder", sl:{ i:4, t:"Zwart met een witte band, maar zonder paarse glans. Daarin verschilt hij van de grote weerschijnvlinder." }, wn:[
      "Achterhoek, juli. Een warme, zonnige middag.",
      "Een vochtig loofbos met oude eiken.",
      "Een braamstruweel in de halfschaduw langs een bospad.",
      "Iets zwarts met een witte band zweeft met een paar vleugelslagen tussen de bomen en landt op braambloesem.",
      "Onderkant oranjebruin met een witte band; geen paarse glans aan de bovenkant."
    ] },
    { bron:"De Vlinderstichting, soortpagina kleine ijsvogelvlinder", sl:{ i:3, t:"Het vrouwtje legt losse eitjes op de bovenkant van jonge kamperfoeliebladeren, in de halfschaduw, op 0,5 tot 1,5 meter hoogte." }, wn:[
      "Overijssel, juli.",
      "Een vochtig elzenbroekbos met brede paden.",
      "Overhangende stengels kamperfoelie in de halfschaduw, op heuphoogte.",
      "Een donkerbruin dier legt één eitje op de bovenkant van een jong blad en fladdert verder.",
      "Een witte middenband die op de voorvleugel onderbroken is, en op de onderkant van de achtervleugel een dubbele rij donkere vlekjes."
    ] },
    { bron:"De Vlinderstichting, soortpagina kleine ijsvogelvlinder", sl:{ i:3, t:"De rups is groen met twee rijen bruine doorns op de rug en een witachtige streep langs de zijkant. Hij verpopt aan een twijgje of blad van de waardplant." }, wn:[
      "Noord-Brabant, mei.",
      "Een gemengd bos met een brede, halfschaduwrijke bosrand.",
      "Kamperfoelie die over een struik heen hangt.",
      "Op het blad een groene rups met twee rijen bruine doorns op de rug en een witachtige streep langs de zijkant.",
      "Later hangt aan een twijgje van dezelfde plant een pop, en in juni vliegt er een zwart dier met een witte band."
    ] }
  ] },
/* ---------- libellen (update 14, november 2026). Bron: De Vlinderstichting (soortpagina's), Natura 2000-profielen.
   Lengte = lichaamslengte. Libellen overwinteren als ei of larve in het water (Winter: Als ei, larve of pop). ---------- */
{ id:"bosparelmoervlinder", no:null, g:"V", n:"Bosparelmoervlinder", s:"Melitaea athalia", r:"BAL", lk:true, l:3.6, zz:null, twin:null,
  h:["BOS","HEI"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["LARVE"] },
{ id:"geelsprietdikkopje", no:null, g:"V", n:"Geelsprietdikkopje", s:"Thymelicus sylvestris", r:"NB", l:2.8, zz:null, twin:null,
  h:["OPEN","HALF"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["LARVE"] },
{ id:"groot-dikkopje", no:null, g:"V", n:"Groot dikkopje", s:"Ochlodes sylvanus", r:"NB", l:3, zz:null, twin:null,
  h:["HALF","BOS"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["LARVE"] },
{ id:"kleine-vuurvlinder", no:null, g:"V", n:"Kleine vuurvlinder", s:"Lycaena phlaeas", r:"NB", l:3, zz:null, twin:null,
  h:["OPEN","HEI","DUIN"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["LARVE"] },
{ id:"sleedoornpage", no:607, g:"V", n:"Sleedoornpage", s:"Thecla betulae", r:"BAL", l:3.5, zz:"Z", twin:null,
  h:["HALF","BOS","BEB"], a:["DAG"], v:["PLANT"], b:["VEG","GROND"], w:["LARVE"],
  x:"iepenpage",
  t:"De iepenpage is van onderen donkerbruin met een duidelijke witte W bij het staartje en vliegt in juni en juli. Deze soort is van onderen lichtbruin tot oranje met een oranje band over de achtervleugel, vliegt van eind juli tot eind september, en het vrouwtje heeft van boven een grote oranje niervormige vlek.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina sleedoornpage", sl:{ i:3, t:"Hij overwintert als ei in de takoksels van sleedoorn, waar oud en jong hout samenkomen. 's Winters eitjes zoeken is de beste manier om hem te vinden." }, wn:[
      "Rand van de Veluwe, februari. Een heldere, koude dag.",
      "Een houtwal en bosrand op de overgang van zand naar rivierklei.",
      "De zonnige zuidkant van een verjongd struweel van stekelige struiken, met twee- en driejarig hout.",
      "In de oksels waar oud en jong hout samenkomen zitten hier en daar losse, witte, platte eitjes met een ribbelpatroon, als een golfballetje.",
      "In de zomer: van boven donkerbruin, het vrouwtje met een grote oranje niervormige vlek op de voorvleugel; een duidelijk staartje aan de achtervleugel."
    ] },
    { bron:"De Vlinderstichting, soortpagina sleedoornpage", sl:{ i:3, t:"In jaren met weinig honingdauw drinken beide geslachten meer nectar, en dan kan een vlinder uren op één bloem blijven zitten. De laatste jaren leeft hij steeds vaker in tuinen en parken in de stad." }, wn:[
      "Overijssel, half augustus. Een warme middag.",
      "Een woonwijk aan de rand van een stad, met parken, volkstuinen en oude hagen.",
      "Een tuin met een paar pruimenbomen en een border met bloeiend koninginnenkruid.",
      "Een klein bruin diertje met een oranje onderkant zit al uren op hetzelfde bloemscherm te drinken.",
      "Onderkant lichtbruin tot oranje met een oranje band over de achtervleugel; voorvleugel zo'n 17 mm, met een staartje."
    ] },
    { bron:"De Vlinderstichting, soortpagina sleedoornpage", sl:{ i:3, t:"Mannetjes verzamelen zich in de kruin van een losstaande boom, de ‘ontmoetingsboom’, en de paring gebeurt hoog in die boom. Daardoor zie je hem zelden." }, wn:[
      "Limburg, eind juli. Een warme, zonnige ochtend.",
      "Een kalkhelling met struweel, houtwallen en een holle weg.",
      "Een alleenstaande eik midden in het struweel, hoger dan alles eromheen.",
      "In de top van die boom fladderen kleine bruine diertjes in korte vluchtjes om elkaar heen; lager zie je ze bijna nooit.",
      "Een staartje aan de achtervleugel; van onderen oranjebruin met een oranje band."
    ] },
    { bron:"De Vlinderstichting, soortpagina sleedoornpage", sl:{ i:3, t:"De rups eet vooral 's nachts en verstopt zich overdag onder de bladeren. Jonge rupsen eten eerst een knop van binnen leeg." }, wn:[
      "Utrecht, half mei. Een zachte avond.",
      "Een holle weg tussen akkers, met verruigde bermen en struweel langs de kant.",
      "Jonge scheuten van een stekelige struik waarvan de witte bloesem net is uitgebloeid.",
      "'s Nachts zit op een blad een gedrongen groene rups met twee geelwitte lijnen op de rug die naar de kop toe uit elkaar lopen; overdag zit hij eronder verstopt.",
      "Rups tot 18 mm, met schuine geelwitte strepen op de flanken en een zwartbruine kop die in het lijf is ingetrokken."
    ] }
  ] },
{ id:"iepenpage", no:608, g:"V", n:"Iepenpage", s:"Satyrium w-album", r:"BAL", l:3.2, zz:"Z", twin:null,
  h:["BOS","BEB","HALF"], a:["DAG"], v:["PLANT"], b:["BOOM"], w:["LARVE"],
  x:"bruine-eikenpage",
  t:"De bruine eikenpage heeft op de onderkant van de achtervleugel een zigzaglijn zonder duidelijke W, en meestal geen blauwe vlekjes bij het staartje. Deze soort heeft een duidelijke witte W met steile zijkanten, grote zwartgerande oranje halvemaanvlekken en één of twee blauwe vlekjes bij het staartje.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina iepenpage", sl:{ i:3, t:"Rupsen en poppen zie je in mei het best met de zon achter het blad: dan steken ze donker af. De pop hangt meestal onder het laatste blad van een takje." }, wn:[
      "Limburg, mei. Een zonnige ochtend.",
      "Een stadspark met oude bomen tussen de woonwijken.",
      "Een oude boom met hangende takken, die net trossen platte, gevleugelde zaadjes draagt.",
      "Wie de bladeren tegen het licht in afspeurt, ziet onder een blad vlak bij de hoofdnerf het donkere silhouet van een kleine, gedrongen rups.",
      "Rups tot 15 mm, geelachtig groen met een donkergroene lengtestreep over de rug en schuine strepen opzij."
    ] },
    { bron:"De Vlinderstichting, soortpagina iepenpage", sl:{ i:2, t:"Het ei overwintert bij de eindknoppen in de kruin, meestal op de overgang van nieuw naar eenjarig hout, en komt uit zodra de boom begint te bloeien, vaak al in maart." }, wn:[
      "Flevoland, november. Een grijze, kale dag.",
      "Een jong bos met brede lanen en bomenrijen langs een vaart.",
      "De eindknoppen in de kruin van een vruchtdragende boom, op de overgang van nieuw naar eenjarig hout.",
      "Bij een eindknop zit één klein, plat eitje.",
      "In de zomer: van onderen bruin met een witte W-lijn bij de binnenrandhoek en oranje halvemaantjes langs de rand."
    ] },
    { bron:"De Vlinderstichting, soortpagina iepenpage", sl:{ i:3, t:"Hij leeft vooral hoog in de kruin, van honingdauw en boomsap. Alleen 's ochtends en vroeg in de avond komt hij soms lager, op bloemen of vochtige plekken van zandwegen." }, wn:[
      "Achterhoek, begin juli. Vroeg in de ochtend.",
      "Een coulisselandschap met boerenerven, lanen en houtwallen.",
      "Een vochtige zandweg onder een rij oude bomen langs een erf.",
      "Een klein donkerbruin diertje zit op een vochtig plekje van de zandweg; later op de dag zie je ze alleen nog hoog in de kruin.",
      "Onderkant achtervleugel met een witte W met steile zijkanten, en een klein staartje met blauwe vlekjes."
    ] },
    { bron:"De Vlinderstichting, soortpagina iepenpage", sl:{ i:2, t:"Een handvol iepen is voor hem al genoeg, ook midden in de stad. Soms leeft een hele populatie in één boom." }, wn:[
      "Amsterdam, half juni. Een warme middag.",
      "Een oude stadswijk met grachten, bomenrijen en een plantsoen.",
      "Een groepje van drie oude bomen in het plantsoen; meer bomen van die soort staan er niet.",
      "Rond de toppen van die bomen fladderen 's middags tientallen kleine, donkere diertjes.",
      "Van boven donkerbruin, van onderen een witte W-lijn; bij het staartje één of twee blauwe vlekjes."
    ] }
  ] },
{ id:"gentiaanblauwtje", no:609, g:"V", n:"Gentiaanblauwtje", s:"Phengaris alcon", r:"BAL", l:3.5, zz:"ZZ", twin:null,
  h:["HEI","MOER"], a:["DAG"], v:["PLANT","ONG"], b:["VEG","GROND"], w:["LARVE"],
  x:"pimpernelblauwtje",
  t:"Bij het pimpernelblauwtje hebben mannetje én vrouwtje zwarte vlekken op de bovenkant van de vleugels. Het mannetje van deze soort is van boven egaal blauw zonder vlekken, en de rups begint in de knoppen van klokjesgentiaan op natte heide.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina gentiaanblauwtje", sl:{ i:3, t:"Witte eitjes op de knoppen van klokjesgentiaan; de lege hulsjes blijven zichtbaar. Op één knop zijn al eens 81 eitjes gevonden." }, wn:[
      "Drenthe, begin augustus. Een zonnige middag.",
      "Een natte heide met dopheide, vochtige laagtes en hier en daar pijpenstrootje.",
      "Open plekjes met verspreide plantjes met grote, klokvormige bloemknoppen.",
      "Op de knoppen zitten veel kleine, witte eitjes, op sommige wel tientallen; lege witte hulsjes blijven achter.",
      "Het mannetje is van boven egaal blauw zonder vlekken; de onderkant is licht grijsbruin met twee rijen witomrande zwarte stipjes."
    ] },
    { bron:"De Vlinderstichting, soortpagina gentiaanblauwtje", sl:{ i:3, t:"Hij komt in het mierennest uit de pop. De mieren vallen de verse vlinder aan, dus hij rent naar buiten en pompt pas in een takje of grasspriet zijn vleugels op." }, wn:[
      "Twente, begin juli. Vroeg in de ochtend.",
      "Een vochtig, schraal grasland met heide in een beekdal, met een hoge grondwaterstand.",
      "Laag in de begroeiing, bij een nest van rode steekmieren tussen het mos.",
      "Een vers diertje met slappe vleugels rent het mierennest uit, achtervolgd door mieren, en klimt snel in een grassprietje.",
      "Onderkant licht grijsbruin met twee rijen witomrande zwarte vlekken; het vrouwtje is van boven grijsbruin."
    ] },
    { bron:"De Vlinderstichting, soortpagina gentiaanblauwtje", sl:{ i:3, t:"Mannetjes patrouilleren met zigzagvluchten vlak boven de begroeiing. Ze drinken vooral nectar van gewone dophei." }, wn:[
      "Noord-Brabant, eind juli. Een zonnige ochtend.",
      "Een heideterrein met natte laagtes, tegen een bos aan.",
      "Een vochtige laagte vol bloeiende dopheide.",
      "Een klein diertje vliegt in snelle zigzagjes vlak boven de dopheide en gaat steeds even drinken.",
      "Van boven egaal blauw zonder zwarte vlekken; voorvleugel zo'n 17 mm."
    ] },
    { bron:"De Vlinderstichting, soortpagina gentiaanblauwtje", sl:{ i:3, t:"Na zo'n tien dagen laat de rups zich vallen en wordt hij door steekmieren opgepikt. Hij lijkt chemisch op een mierenlarve en wordt in het nest gevoerd: een koekoekstrategie." }, wn:[
      "Gelderland, half augustus. Vroeg in de avond.",
      "Een zeer vochtig, bloemrijk schraal hooiland in een beekdal.",
      "Een bloeiende plant met grote klokbloemen; in een paar vruchtbeginsels zitten gaatjes.",
      "Een klein rupsje laat zich van de plant op de grond vallen; even later pakt een rode steekmier het op en sleept het mee naar het nest.",
      "Volwassen dieren: onderkant licht grijsbruin met twee rijen witomrande zwarte vlekken; het mannetje van boven egaal blauw."
    ] }
  ] },
{ id:"grote-vuurvlinder", no:610, g:"V", n:"Grote vuurvlinder", s:"Lycaena dispar", r:"HR", l:4.2, zz:"ZZ", twin:null,
  h:["MOER"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["LARVE"],
  x:"kleine-vuurvlinder",
  t:"Geen andere vuurvlinder, ook de kleine vuurvlinder niet, heeft een lichtblauwe grondkleur op de onderkant van de achtervleugel. Het mannetje van deze soort is van boven glanzend oranje met maar twee kleine zwarte stipjes op de voorvleugel.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina grote vuurvlinder", sl:{ i:3, t:"Eitjes stuk voor stuk op de bovenkant van de bladeren van waterzuring, langs het water of in open riet. Op één plant kunnen er meer dan honderd zitten." }, wn:[
      "Noordwest-Overijssel, begin augustus. Een warme middag.",
      "Een uitgestrekt laagveenmoeras met rietland, hooilanden en open water.",
      "Langs een slootrand in open riet staat een forse zuring met brede bladeren.",
      "Op de bovenkant van de bladeren zitten losse, ronde, platte eitjes met zes of zeven stervormige richels.",
      "Het mannetje is van boven glanzend oranje met twee kleine zwarte stipjes op de voorvleugel."
    ] },
    { bron:"De Vlinderstichting, soortpagina grote vuurvlinder", sl:{ i:3, t:"Vanaf half augustus kruipen halfvolgroeide rupsen naar de voet van de verwelkende plant en overwinteren daar, roodbruin en behaard. In het voorjaar worden ze weer kaal en heldergroen." }, wn:[
      "Zuidoost-Friesland, november. Een natte, grijze dag.",
      "Een moerasgebied op veen met rietland en veenmos, tegen een hooiland aan.",
      "De voet van een verwelkte, forse zuring aan de waterkant.",
      "Tussen de afgestorven bladeren aan de voet zit een halfvolgroeid, behaard rupsje met een roodbruine kleur.",
      "Mannetje fel oranje met twee zwarte stippen; achtervleugel van onder lichtblauw."
    ] },
    { bron:"De Vlinderstichting, soortpagina grote vuurvlinder", sl:{ i:3, t:"Mannetjes verdedigen een territorium van 100 tot 400 m² rond één bloemstengel en vliegen patrouilles van zo'n 50 meter. Ze slepen hun achterlijf over bladeren, waarschijnlijk als geurmerk." }, wn:[
      "Noordwest-Overijssel, half juli. Een zonnige middag.",
      "Een laagveenmoeras met hooilanden, rietland en ruigte vol bloeiende planten.",
      "Midden in een vochtige ruigte staat één hoge bloeistengel van kale jonker.",
      "Een oranje diertje zit steeds op dezelfde stengel en vliegt vandaar patrouilles van zo'n 50 meter; over de bladeren sleept het zijn achterlijf.",
      "Voorvleugel zo'n 21 mm; het mannetje glanzend oranje met twee zwarte stipjes, de onderkant van de achtervleugel lichtblauw."
    ] },
    { bron:"De Vlinderstichting, soortpagina grote vuurvlinder", sl:{ i:3, t:"Jonge rupsen eten de onderkant van het blad weg en laten doorschijnende ‘venstertjes’ achter; oudere rupsen eten het hele blad. Ze kiezen het liefst jonge, onbeschadigde bladeren." }, wn:[
      "Zuidoost-Friesland, eind juli. Een benauwde ochtend.",
      "Een veenmoeras met ijl rietland en ruigten langs veenplassen.",
      "Jonge bladeren van een forse zuring op de overgang van riet naar open water.",
      "In een blad zijn van onderen doorschijnende ‘venstertjes’ gevreten; daaronder zit een gedrongen, heldergroene rups.",
      "Rups tot 30 mm, slakvormig, heldergroen met kleine witte, bultige stipjes; de kop is klein en ingetrokken."
    ] }
  ] },
{ id:"bruine-eikenpage", no:611, g:"V", n:"Bruine eikenpage", s:"Satyrium ilicis", r:"BAL", l:3.2, zz:"Z", twin:null,
  h:["BOS","DUIN"], a:["DAG"], v:["PLANT"], b:["VEG","BOOM"], w:["LARVE"],
  x:"iepenpage",
  t:"De iepenpage heeft een duidelijke witte W op de onderkant van de achtervleugel en altijd één of twee blauwe vlekjes bij het staartje. Bij deze soort maakt de lijn alleen een onregelmatige zigzag, staan er rode, aan beide kanten zwartgerande vlekjes langs de rand en ontbreekt het blauwe vlekje meestal.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina bruine eikenpage", sl:{ i:2, t:"Vrouwtjes leggen hun eitjes op 0,5 tot 1,5 meter hoogte op kleine, kwijnende of beschaduwde jonge eikjes, niet op grote bomen; het liefst op gladde schors zonder korstmos. Hij overwintert als ei." }, wn:[
      "Noord-Brabant, januari. Een droge, koude dag.",
      "Een bosrand op zandgrond met een open plek vol jonge, opslaande boompjes.",
      "Kleine, kwijnende boompjes van een halve tot anderhalve meter hoog, met gladde schors zonder korstmos, aan de zuidoostkant.",
      "Op een takje zit één klein eitje, en op het volgende boompje weer één.",
      "In de zomer: van boven donker, het vrouwtje met een oranje vlek op de voorvleugel; van onderen een dun rijtje witte stipjes."
    ] },
    { bron:"De Vlinderstichting, soortpagina bruine eikenpage", sl:{ i:3, t:"Braam is zijn favoriete nectarplant: hij besteedt zo'n 31 procent van zijn actieve dag aan nectar zoeken. Mannetjes verdedigen territoria vanuit bloeiende braamstruwelen." }, wn:[
      "Noord-Hollandse duinen, eind juni. Een zonnige middag.",
      "Een open duinvallei met struweel en hier en daar een losse jonge boom.",
      "Een bloeiende braamstruik naast een dicht struweel van lage boompjes met gelobde bladeren.",
      "Een klein, donker diertje met een staartje drinkt lang op de braambloemen en jaagt andere weg.",
      "Onderkant met een dun rijtje witte stipjes en een zigzaglijn zonder duidelijke W; rode randvlekjes, aan beide kanten zwart gerand."
    ] },
    { bron:"De Vlinderstichting, soortpagina bruine eikenpage", sl:{ i:3, t:"Jonge rupsen kruipen in de openspringende knoppen en knagen eerst de middennerf door, zodat het blad verwelkt voordat ze het opeten." }, wn:[
      "Limburg, begin mei. Een zachte ochtend.",
      "Een oud hakhoutbos op een zandrug, met open paden.",
      "Jonge scheuten aan lage, opslaande boompjes langs het pad.",
      "Aan de topjes hangen verwelkte, half opgegeten jonge blaadjes, waarvan eerst de middennerf is doorgeknaagd.",
      "In juni en juli vliegt hier een klein, donker diertje met een kort staartje en meestal zonder blauw vlekje."
    ] },
    { bron:"De Vlinderstichting, soortpagina bruine eikenpage", sl:{ i:3, t:"Over de paring is weinig bekend. Eén keer zag men mannetjes in een snelle spiraal langs een hoge eik omhoog vliegen tot ze in de kruin verdwenen." }, wn:[
      "Utrecht, begin juli. Een warme middag.",
      "Een herstelde bosrand op zandgrond, met jonge aanplant van loofbomen.",
      "Een hoge, oude boom aan de rand van de open plek.",
      "Twee kleine, donkere diertjes vliegen in een snelle spiraal langs de stam omhoog en verdwijnen in de kruin.",
      "Voorvleugel zo'n 16 mm; onderkant achtervleugel met een dun rijtje witte stipjes en rode randvlekjes."
    ] }
  ] },
{ id:"kommavlinder", no:612, g:"V", n:"Kommavlinder", s:"Hesperia comma", r:"BAL", l:2.8, zz:"Z", twin:null,
  h:["DUIN","HEI"], a:["DAG"], v:["PLANT"], b:["VEG","GROND"], w:["LARVE"],
  x:"groot-dikkopje",
  t:"Het groot dikkopje heeft op de onderkant ook vlekken, maar die zijn geelbruin, veel minder opvallend en zonder kommavlek. Deze soort heeft een grijsgroene onderkant met opvallende witte vlekken, waaronder een grotere vlek bij het lijf: de ‘komma’.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina kommavlinder", sl:{ i:3, t:"Hij overwintert als ei, laag aan de voet van kleine pollen schapengras aan de rand van open zand. Het vrouwtje is erg kieskeurig en test de plant eerst met haar voorpoten en antennes." }, wn:[
      "Noord-Hollandse duinen, februari. Een heldere, koude dag.",
      "Droog, schraal duingrasland met kaal zand ertussen.",
      "Losse, kleine pollen van een fijn, borstelig gras op een warme, beschutte plek aan de rand van open zand.",
      "Laag aan de voet van een polletje zit één groot, wit eitje.",
      "In de zomer: onderkant grijsgroen met opvallende witte vlekken, waarvan één grotere bij het lijf."
    ] },
    { bron:"De Vlinderstichting, soortpagina kommavlinder", sl:{ i:2, t:"De rups trekt een paar grassprieten met spinsel tot een tentje samen in plaats van een blad om te vouwen. Zo kan hij leven op smalbladige grassen." }, wn:[
      "Een Waddeneiland, half mei. Een zonnige ochtend.",
      "Een droge duinvallei met korte begroeiing en open zandplekjes.",
      "Polletjes fijn gras waarvan een paar sprieten met spinsel tot een tentje zijn samengetrokken.",
      "In het tentje zit een stevige, dof olijfgroene rups met een zwarte kraag achter de grote zwarte kop.",
      "Rups tot 26 mm met een iets korrelige huid; de volwassen dieren hebben een grijsgroene onderkant vol witte vlekken."
    ] },
    { bron:"De Vlinderstichting, soortpagina kommavlinder", sl:{ i:3, t:"Mannetjes zijn territoriaal: ze zitten op een hoger punt en controleren elke vlinder die binnenkomt. Is het een vrouwtje, dan volgt een korte balts met snelle vluchtjes." }, wn:[
      "Drenthe, half augustus. Een warme middag.",
      "Een gevarieerd heideterrein met stuifzand, droog grasland en bloeiende struikhei.",
      "Een hoge pluk heide midden in korte, open begroeiing.",
      "Een klein, snel oranjebruin diertje zit op de hoogste pluk, schiet op alles af dat langsvliegt en keert dan terug.",
      "Het mannetje heeft van boven een grote geurstreep op de voorvleugel; de onderkant is grijsgroen met witte vlekken."
    ] },
    { bron:"De Vlinderstichting, soortpagina kommavlinder", sl:{ i:3, t:"De paring gebeurt zittend op de grond. In het binnenland drinken ze vooral nectar op struikhei en kruiskruid." }, wn:[
      "Utrecht, begin augustus. Een zonnige middag.",
      "Een open, schraal heideterrein met droog grasland.",
      "Een kaal zandpad tussen korte graspollen, met bloeiend kruiskruid en struikhei vlakbij.",
      "Twee kleine, gedrongen diertjes zitten samen op het kale zand van het pad, achterlijf tegen achterlijf.",
      "Onderkant grijsgroen met witte vlekken, waarvan één grotere bij het lijf; voorvleugel 12 tot 15 mm."
    ] }
  ] },
{ id:"veldparelmoervlinder", no:613, g:"V", n:"Veldparelmoervlinder", s:"Melitaea cinxia", r:"BAL", l:3.7, zz:"ZZ", twin:null,
  h:["OPEN","HALF"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["LARVE"],
  x:"bosparelmoervlinder",
  t:"Bij andere oranje-zwart geblokte soorten, zoals de bosparelmoervlinder, ontbreekt de rij zwarte stippen in de buitenste band van de achtervleugel. Bij deze soort staat in elk vakje van die band een zwarte stip, en de onderkant van de achtervleugel is crèmekleurig met oranje banden.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina veldparelmoervlinder", sl:{ i:3, t:"In de nazomer spinnen de rupsen samen een dicht overwinteringsnest in hogere begroeiing en overwinteren daar in groepen. In maart maken ze opnieuw een nest, in kleinere groepjes." }, wn:[
      "Limburg, februari. Een zonnige winterdag.",
      "Een zonnige kalkhelling met schraal, bloemrijk grasland en verspreide struiken.",
      "Hogere, overstaande begroeiing vlak naast korte plekjes met lage rozetten van smalle bladeren.",
      "In een pol zit een dicht spinselnest met tientallen kleine, zwarte rupsjes.",
      "Rups met dwarse rijen witte stipjes, korte zwarte doorns en een roodbruine kop."
    ] },
    { bron:"De Vlinderstichting, soortpagina veldparelmoervlinder", sl:{ i:3, t:"Na de paring legt het vrouwtje een groepje van 100 tot 200 eitjes aan de onderkant van een liggend blad van een kleine waardplant, op het warmste plekje bij kaal zand." }, wn:[
      "Zuid-Holland, begin juni. Een warme middag.",
      "Een droog, kruidenrijk en kort begraasd grasland achter de duinen, met struweel.",
      "Op het warmste plekje naast kaal zand een kleine rozet met smalle bladeren plat op de grond.",
      "Aan de onderkant van een liggend blad zit een groepje van ruim honderd eitjes bij elkaar.",
      "Bovenkant oranjebruin geblokt; in elk vakje van de buitenste band op de achtervleugel een zwarte stip."
    ] },
    { bron:"De Vlinderstichting, soortpagina veldparelmoervlinder", sl:{ i:3, t:"Mannetjes patrouilleren op zoek naar vrouwtjes en inspecteren alle oranjegele voorwerpen. Hij vliegt bijna alleen bij zon, vooral waar veel nectarrijke composieten staan." }, wn:[
      "Noord-Brabant, eind mei. Een zonnige ochtend.",
      "Een schraal, bloemrijk grasland op een dijk, met struiken in de luwte.",
      "Een strook vol bloeiende margrieten en muizenoor.",
      "Mannetjes vliegen patrouille en duiken op alles af wat oranjegeel is, zelfs op gele bloemen.",
      "Onderkant achtervleugel crèmekleurig met oranje banden en zwarte strepen en vlekken."
    ] },
    { bron:"De Vlinderstichting, soortpagina veldparelmoervlinder", sl:{ i:4, t:"In de nazomer worden de rupsen van lichtbruin zwart, zodat ze sneller opwarmen. De soort heeft veel warmte nodig; Nederland ligt aan de noordwestgrens van zijn areaal." }, wn:[
      "Zuid-Nederland, eind augustus. Een warme, zonnige dag.",
      "Een droge helling met een rommelig mozaïek van kort grasland, kale plekken en ruigte.",
      "Planten van smalle weegbree, deels afgevreten, met spinsel ertussen.",
      "Tientallen kleine rupsjes liggen samen in de zon op dode bladeren en stengels.",
      "De rupsen worden in de nazomer van lichtbruin zwart, met dwarse rijen witte stipjes en korte zwarte doorns."
    ] }
  ] },
{ id:"spiegeldikkopje", no:614, g:"V", n:"Spiegeldikkopje", s:"Heteropterus morpheus", r:"BAL", l:3.3, zz:"ZZ", twin:null,
  h:["BOS","HEI","MOER"], a:["DAG"], v:["PLANT"], b:["VEG"], w:["LARVE"],
  x:"geelsprietdikkopje",
  t:"De rups van het geelspriet- of zwartsprietdikkopje lijkt op die van deze soort; let dan op het seizoen, het leefgebied en de waardplant. De vlinder zelf herken je aan de grote, donker omrande witte vlekken (de ‘spiegels’) op de onderkant van de achtervleugel, en van boven aan maar een paar kleine gele vlekjes bij de voorvleugelpunt.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina spiegeldikkopje", sl:{ i:3, t:"Hij vliegt opvallend ‘huppelend’, en mannetjes achtervolgen vrijwel alle vlinders en andere insecten die langskomen. In hoogvenen is pijpenstrootje meestal de waardplant." }, wn:[
      "Oost-Brabant, half juli. Een warme middag.",
      "Een uitgestrekt, deels verdroogd hoogveengebied met vennetjes en heide.",
      "Windluwe randen langs een pad met hoge pollen pijpenstrootje.",
      "Een klein, donker diertje vliegt met een opvallend huppelende vlucht laag over het gras; de mannetjes achtervolgen alles wat langskomt.",
      "Onderkant achtervleugel met grote, donker omrande witte vlekken; van boven donker met maar een paar gele vlekjes bij de voorvleugelpunt."
    ] },
    { bron:"De Vlinderstichting, soortpagina spiegeldikkopje", sl:{ i:3, t:"De rups bouwt van de bladtop een kokertje waarin hij overdag schuilt, en verhuist als het blad op is. De waardplant moet tot in de herfst groen blijven." }, wn:[
      "Midden-Limburg, september. Een zachte dag.",
      "Een vochtig loofbos met broekbos langs een beek en oude hakhoutbosjes.",
      "Een grazige ruigte langs een bospad, in de luwte van struweel, met breed, nog groen gras.",
      "Aan een grasblad is de top tot een kokertje opgerold; daarin verstopt zich overdag een rupsje.",
      "In de zomer: een donker diertje met op de onderkant van de achtervleugel grote witte vlekken met een donkere rand."
    ] },
    { bron:"De Vlinderstichting, soortpagina spiegeldikkopje", sl:{ i:3, t:"Het vrouwtje legt in de vroege middag één, soms twee of drie eitjes op de bovenkant van jonge, nog niet volgroeide bladeren, laag vliegend boven de begroeiing." }, wn:[
      "Gelderland, eind juni. Een zonnige middag.",
      "Een vochtig heideveld met veentjes, tegen een bosrand aan.",
      "Jonge, nog niet volgroeide bladeren van pijpenstrootje.",
      "In de vroege middag vliegt een vrouwtje laag, minder dan een halve meter boven het gras, en legt één eitje op de bovenkant van een jong blad.",
      "Van boven donker met een paar gele vlekjes bij de voorvleugelpunt, groter dan bij het mannetje."
    ] },
    { bron:"De Vlinderstichting, soortpagina spiegeldikkopje", sl:{ i:2, t:"Eind oktober bouwt de rups een overwinteringsnest van samengesponnen bladeren op 20 tot 50 cm hoogte, met een zijden binnenlaag. Eind april of begin mei komt hij eruit." }, wn:[
      "Oost-Brabant, december. Een grijze, natte dag.",
      "De rand van een hoogveen met verdrogend veen en velden pijpenstrootje.",
      "Op 20 tot 50 centimeter hoogte in een pol een paar bladeren die met spinsel aan elkaar zijn gesponnen.",
      "Binnenin, achter een laagje zijde, zit een rupsje in rust.",
      "In de zomer: grote witte vlekken met een donkere rand op de onderkant van de achtervleugel."
    ] }
  ] },
{ id:"gevlekte-witsnuitlibel", no:704, g:"L", n:"Gevlekte witsnuitlibel", s:"Leucorrhinia pectoralis", r:"HR", l:3.6, zz:"Z", twin:null,
  h:["MOER","STIL","HEI"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"],
  x:"noordse-witsnuitlibel",
  t:"Bij de noordse witsnuitlibel zijn de vlekken op het achterlijf kleiner en smaller, en ze blijven eenkleurig; een uitgekleurd mannetje heeft geen gele vlek op segment 7. Deze soort is de grootste en forste witsnuitlibel, en de vlek op segment 7 blijft altijd helder geel, ook als de andere vlekken bij het mannetje donkerrood zijn.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina gevlekte witsnuitlibel; Natura 2000-profiel H1042", sl:{ i:2, t:"Zijn optimale voortplantingswater is verlandend laagveen met dichte krabbenscheer en nog een kwart tot de helft open water. De larve jaagt daar overdag tussen de planten." }, wn:[
      "Noordwest-Overijssel, eind mei. Een zonnige, windstille ochtend.",
      "Een uitgestrekt laagveenmoeras met riet, lisdodde, elzenstruweel en veel ondiep water.",
      "Een beschutte, heldere plas vol krabbenscheer, met tussen de rozetten nog een kwart tot de helft open water.",
      "Een paar decimeter boven het water hangt een leeg larvenhuidje aan een rietstengel; vanaf een uitkijkpost verjaagt een mannetje alles wat voorbijkomt, zelfs een viervlek.",
      "Zo'n 3,6 cm, met een witte snuit; het achterlijf is zwart met grote donkerrode vlekken en één helder gele vlek op segment 7."
    ] },
    { bron:"De Vlinderstichting, soortpagina gevlekte witsnuitlibel", sl:{ i:4, t:"De vlek op segment 7 blijft altijd helder geel, ook als de andere vlekken met de leeftijd oranje of donkerrood worden. Zo is zelfs een oud mannetje nauwelijks te verwarren." }, wn:[
      "Duinen van Noord-Holland, begin juni. Laat in de middag; het wordt bewolkt en de schemering valt vroeg in.",
      "Een duinplas met helder water, beschut door struweel en omringd door riet.",
      "Een ondiepe oeverzone met drijvende bladeren en ondergedoken waterplanten.",
      "Een vrouwtje slaat met haar achterlijf eitjes af op het wateroppervlak, ook nu het schemert, terwijl een mannetje boven haar andere mannetjes wegjaagt.",
      "Robuust, ruim 3,5 cm; zwart achterlijf met grote lichte vlekken, de vlek op segment 7 het helderst geel; achterlijfsaanhangsels en vleugelvlekjes zwart."
    ] },
    { bron:"Natura 2000-profiel H1042", sl:{ i:3, t:"De larve doet er twee jaar over en jaagt overdag op zicht, op muggenlarven en watervlooien. Daarom heeft hij dekking nodig en water zonder veel vis." }, wn:[
      "Twente, maart. Een koude, heldere dag.",
      "Een ven op een landgoed, met gebufferd water en een rijk begroeide oever.",
      "Ondiep water tussen ondergedoken planten, zonder vis.",
      "In het schepnet zitten larven van twee duidelijk verschillende maten: ze doen er twee jaar over om volgroeid te raken.",
      "Op dezelfde plek vliegt in mei een forse libel van ruim 3,5 cm met één grote, helder gele vlek op segment 7."
    ] },
    { bron:"Natura 2000-profiel H1042", sl:{ i:1, t:"Hij zwerft goed en sticht regelmatig nieuwe, meestal kortlevende populaties in kleine wateren. In sommige jaren duiken er heel veel zwervers op." }, wn:[
      "Drenthe, juni. Een zonnige, warme ochtend.",
      "Een kleine plas die pas een paar jaar geleden in een heideterrein is gegraven.",
      "Een heldere, ondiepe oever met jonge lisdodde en drijvende bladeren.",
      "Een mannetje keert steeds terug naar dezelfde dode tak boven het water en vliegt van daaruit elke indringer achterna; de beheerder zag hem hier niet eerder.",
      "Fors, ruim 3,5 cm; het achterlijf is zwart met donkerrode vlekken en één grote gele vlek op segment 7."
    ] }
  ] },
{ id:"sierlijke-witsnuitlibel", no:705, g:"L", n:"Sierlijke witsnuitlibel", s:"Leucorrhinia caudalis", r:"HR", l:3.5, zz:"Z", twin:null,
  h:["STIL","MOER"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"],
  x:"gevlekte-witsnuitlibel",
  t:"De gevlekte witsnuitlibel is forser, heeft zwarte achterlijfsaanhangsels en een achterlijf met grote vlekken, zonder knots. Deze soort heeft bij beide geslachten witte achterlijfsaanhangsels; het mannetje heeft een duidelijk knotsvormig achterlijf met een scherp afgetekende lichtgrijze basis.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina sierlijke witsnuitlibel", sl:{ i:3, t:"Het mannetje zit op een waterlelieblad een paar meter uit de kant en houdt zijn knotsvormige achterlijf recht omhoog. Dan vallen de lichtgrijze basis en de witte uiteinden op." }, wn:[
      "Noordwest-Overijssel, half juni. Een warme, zonnige middag.",
      "Heldere, vegetatierijke plassen in een laagveengebied met riet en elzenstruweel.",
      "Waterlelies en gele plomp liggen een paar meter uit de kant op het water.",
      "Een mannetje zit op een drijvend blad en steekt zijn achterlijf steeds recht omhoog; daarna patrouilleert hij ver boven het open water en verjaagt hij alles van zijn eigen grootte.",
      "Zo'n 3,5 cm; een knotsvormig achterlijf, de basis lichtgrijs berijpt, de rest zwart met witte aanhangsels; witte vleugelvlekjes en een witte snuit."
    ] },
    { bron:"De Vlinderstichting, soortpagina sierlijke witsnuitlibel; Vlinders 2020 (1), De Vlinderstichting", sl:{ i:4, t:"Bij beide geslachten zijn de achterlijfsaanhangsels wit. Daaraan herken je ook het vrouwtje, met haar gele vlekjes, tussen de andere witsnuitlibellen." }, wn:[
      "Het Utrechtse Vechtplassengebied, eind mei. Een windstille ochtend na een warme nacht.",
      "Een plas die na een flinke verbetering van de waterkwaliteit helder is geworden, met uitgebreide water- en oevervegetatie.",
      "Boven ondergedoken waterplanten, niet ver uit de oever, met drijfbladplanten verderop.",
      "Een vrouwtje vliegt alleen en tikt ritmisch met haar achterlijfspunt in het water; jonge exemplaren houden zich op in de bomen langs de bosrand.",
      "Vrouwtje: donker achterlijf met gele vlekjes op segment 2 tot 6, nooit roodbruin, met witte achterlijfsaanhangsels en zwarte vleugelvlekjes."
    ] },
    { bron:"De Vlinderstichting, soortpagina sierlijke witsnuitlibel", sl:{ i:3, t:"Zijdoorns op segment 7 heeft geen enkele andere witsnuitlibel als larve. De lege huidjes blijven laag in de oeverplanten hangen." }, wn:[
      "Noordwest-Overijssel, begin juni.",
      "Een laagveenmoeras met oude turfputten en rietlanden.",
      "Een plas vol waterlelie en gele plomp.",
      "Tussen de oeverplanten hangen lege larvenhuidjes op een paar decimeter hoogte; ze hebben zijdoorns op segment 7.",
      "Zo'n 35 mm, met witte achterlijfsaanhangsels."
    ] },
    { bron:"De Vlinderstichting, soortpagina sierlijke witsnuitlibel", sl:{ i:4, t:"Witte achterlijfsaanhangsels. Bij vrouwtjes en jonge mannetjes van de gevlekte witsnuitlibel zijn ze zwart." }, wn:[
      "Drenthe, juni. Een warme middag.",
      "Een ven met een rijk begroeide oever.",
      "Ondergedoken waterplanten en drijvende bladeren dicht bij de kant.",
      "Een vrouwtje met een donker achterlijf en gele vlekjes op segment 2 tot 6 zit in de zon op een riethalm.",
      "De achterlijfsaanhangsels zijn wit, en de pterostigma's zwart."
    ] }
  ] },
{ id:"blauwe-glazenmaker", no:null, g:"L", n:"Blauwe glazenmaker", s:"Aeshna cyanea", r:"NB", l:7, zz:null, twin:null,
  h:["STIL","BEB","BOS"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"] },
{ id:"groene-glazenmaker", no:706, g:"L", n:"Groene glazenmaker", s:"Aeshna viridis", r:"HR", l:7, zz:"MA", twin:null,
  h:["STIL","MOER"], a:["DAG","SCHEMER"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"],
  x:"blauwe-glazenmaker",
  t:"De blauwe glazenmaker heeft een lampionvormige tekening op het achterlijf en dikke zwarte lijnen op de zijkant van het borststuk; hij kan ook in krabbenscheer voorkomen. Deze soort heeft een geheel groene zijkant van het borststuk met alleen heel dunne zwarte naadlijnen, en geel getinte vleugels.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina groene glazenmaker", sl:{ i:3, t:"Het vrouwtje legt haar eitjes in krabbenscheer, meestal laat op de middag. Zien doe je haar dan nauwelijks, maar het geritsel van haar vleugels verraadt haar." }, wn:[
      "Noordwest-Overijssel, eind augustus. Een warme, late middag.",
      "Een laagveengebied met sloten en plassen in rietland.",
      "Een sloot die bijna dichtligt met een drijvende plant met stijve, gezaagde, zwaardvormige bladeren.",
      "Tussen de planten hoor je vleugels ritselen: een vrouwtje zit verstopt en legt één voor één eitjes in de bladeren.",
      "Lengte 6,5 tot 7,5 cm; zijkant borststuk helemaal groen met alleen dunne zwarte naadlijntjes; vleugels geel getint."
    ] },
    { bron:"De Vlinderstichting, soortpagina groene glazenmaker", sl:{ i:3, t:"De meeste dieren kruipen begin augustus uit, vaak op een blad van krabbenscheer. Een huidje alleen is geen bewijs: ook andere glazenmakers gebruiken die plant." }, wn:[
      "Friesland, begin augustus. Vroeg in de ochtend.",
      "Een veenweidegebied met smalle sloten tussen de graslanden.",
      "Een sloot waar de stijve bladpunten van krabbenscheer boven het water uitsteken.",
      "Op die bladpunten hangen lege larvenhuidjes; aan één ervan droogt een pas uitgeslopen dier zijn vleugels.",
      "Een groot dier met een groen borststuk met een bruine bovenkant, en een T-vormige zwarte tekening met een heel dunne steel op het voorhoofd."
    ] },
    { bron:"De Vlinderstichting, soortpagina groene glazenmaker", sl:{ i:3, t:"Waar krabbenscheer groeit, kan hij zitten. In de middag vliegt het mannetje boven zo'n plantenveld heen en weer." }, wn:[
      "Zuid-Holland, half augustus. Een warme middag.",
      "Een veenweidepolder met sloten tussen het grasland.",
      "Een sloot met een dicht veld krabbenscheer, beschut door een rietkraag.",
      "Een groot mannetje met blauwe ogen vliegt 's middags heen en weer boven het plantenveld.",
      "Achterlijf donker met blauwe vlekken en een groen begin; geen doorlopende zwarte streep over het achterlijf."
    ] },
    { bron:"De Vlinderstichting, soortpagina groene glazenmaker", sl:{ i:3, t:"De middag is zijn drukste tijd, maar na een warme dag jaagt hij door tot lang na zonsondergang, in de luwte van een bosrand of rietland." }, wn:[
      "Utrecht, begin september. Een warme avond.",
      "Een laagveengebied rond grote plassen, met moerasbos en ruigte.",
      "Een beschutte bosrand langs open rietland.",
      "Ruim na zonsondergang jagen er nog grote, snelle dieren langs de bosrand.",
      "Borststuk van opzij groen met heel dunne zwarte lijntjes, brede groene schouderstrepen en gelige vleugels."
    ] }
  ] },
{ id:"gaffellibel", no:707, g:"L", n:"Gaffellibel", s:"Ophiogomphus cecilia", r:"HR", l:5.5, zz:"ZZ", twin:null,
  h:["STROOM","BOS"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"],
  x:"beekrombout",
  t:"De beekrombout heeft vaak een groengele grondkleur, maar is over het hele lijf veel zwarter, ook op de poten. Deze soort heeft een grasgroene kop, ogen en borststuk met smalle lijntjes, en op het zwarte achterlijf een rij lange, ingesnoerde gele vlekken.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina gaffellibel", sl:{ i:3, t:"De lege huidjes zitten rechtop, een klein stukje boven de grond: in planten langs de oever, tegen een steile kant of zelfs op een brugpijler. Op de rug zitten duidelijke knobbels." }, wn:[
      "Midden-Limburg, juni. Een zonnige ochtend.",
      "Een kleine rivier die vrij door een bosrijk dal stroomt.",
      "Steile oevers en een brugpijler aan de waterkant.",
      "Op een paar decimeter hoogte hangen rechtop lege larvenhuidjes met duidelijke knobbels op de rug.",
      "Larve 27 tot 32 mm, zonder zijdoorn op segment 6, met een lang, smal derde sprietlid."
    ] },
    { bron:"De Vlinderstichting, soortpagina gaffellibel", sl:{ i:3, t:"Jonge dieren zoeken het ver van het water. Ze zitten graag in de zon op een kaal pad, een stam of een steen, bij voorkeur langs een beschutte bosrand." }, wn:[
      "Limburg, begin juli. Een zonnige ochtend.",
      "Een bos op enige afstand van een beek, met zonnige paden.",
      "Een beschutte, zonnige bosrand met een kaal zandpad en omgevallen stammen.",
      "Een middelgroot dier zit stil te zonnen op de kale grond van het pad en vliegt steeds een eindje verder.",
      "Kop, ogen en borststuk grasgroen; zwart achterlijf met een rij lange, ingesnoerde gele vlekken."
    ] },
    { bron:"De Vlinderstichting, soortpagina gaffellibel", sl:{ i:4, t:"Het mannetje heeft een duidelijke knots aan het eind van het achterlijf. Groen op kop en borststuk is meestal het makkelijkste kenmerk, al hebben jonge of oude dieren soms weinig groen." }, wn:[
      "Limburg, augustus. Een warme middag.",
      "Een grotere beek met stroomversnellingen en grindbanken.",
      "Stenen en overhangende takken in een rustig stromend stuk.",
      "Een mannetje patrouilleert laag langs de oever en gaat steeds op een steen of tak boven het water zitten.",
      "Achterlijfspunt knotsvormig verdikt (segment 7 tot 10), met korte lichte aanhangsels; kop en borststuk grasgroen."
    ] },
    { bron:"De Vlinderstichting, soortpagina gaffellibel", sl:{ i:4, t:"Het vrouwtje heeft nauwelijks een knots, maar wel achter elk oog een uitsteeksel met tandjes. Ze legt haar eitjes alleen, vliegend boven rustige stukken van beken en kleine rivieren." }, wn:[
      "Limburg, half juli. Een warme middag.",
      "Een beek met een rustig stromend, open stuk tussen bosjes.",
      "Een kalm stuk water zonder stroomversnellingen.",
      "Een vrouwtje vliegt alleen laag boven het water en tikt telkens met de punt van haar achterlijf op het oppervlak.",
      "Breed gebouwd, nauwelijks een knots; achter elk oog een uitsteeksel met tandjes; borststuk groen."
    ] }
  ] },
{ id:"oostelijke-witsnuitlibel", no:708, g:"L", n:"Oostelijke witsnuitlibel", s:"Leucorrhinia albifrons", r:"HR", l:3.6, zz:"Z", twin:null,
  h:["STIL","HEI"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"],
  x:"sierlijke-witsnuitlibel",
  t:"De sierlijke witsnuitlibel heeft bij het mannetje een knotsvormig verbreed achterlijf, berijping tot halverwege en van boven witte vleugelvlekjes; mannetjes zitten graag op waterleliebladen. Deze soort heeft vrijwel geen knots, donkerbruine tot zwarte vleugelvlekjes en witte achterlijfsaanhangsels, en zit maar af en toe op drijvende bladeren.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina oostelijke witsnuitlibel", sl:{ i:3, t:"Een volwassen mannetje bewaakt zijn stukje ven met korte vluchtjes vlak boven het water. Op een drijvend blad zie je hem maar af en toe; de sierlijke witsnuitlibel zit daar juist graag." }, wn:[
      "Overijssel, begin juni. Een zonnige ochtend.",
      "Een heideterrein met een paar heldere, voedselarme vennen.",
      "Een ven met een rand van riet en zegge en wat drijvende bladeren.",
      "Mannetjes maken korte, lage vluchtjes boven het water en jagen elkaar fanatiek weg; ze gaan maar af en toe op een drijvend blad zitten.",
      "Achterlijf donker zonder knots, het begin ervan en het borststuk licht blauwgrijs berijpt; achterlijfsaanhangsels wit."
    ] },
    { bron:"De Vlinderstichting, soortpagina oostelijke witsnuitlibel", sl:{ i:3, t:"Hij sluipt uit van eind mei tot begin juli. Het larvenhuidje heeft lange zijdoorns op segment 9; bij de gevlekte witsnuitlibel is die doorn kort, bij de sierlijke zit er ook een op segment 7." }, wn:[
      "Friesland, eind mei. Een zachte ochtend.",
      "Een bosgebied op zandgrond met een paar hoogveenplasjes.",
      "Oeverbegroeiing van een hoogveenplas, tot een paar decimeter hoog.",
      "Aan de stengels hangen kleine, lege larvenhuidjes met lange zijdoorns op segment 9.",
      "Larve zonder zijdoorn op segment 7; volwassen: witte aanhangsels, donkere vleugelvlekjes."
    ] },
    { bron:"De Vlinderstichting, soortpagina oostelijke witsnuitlibel", sl:{ i:3, t:"Na het uitsluipen leeft hij een tijd tussen de bladeren, een eind van het water, en daar zie je hem nauwelijks. Een jong mannetje heeft nog geen blauwgrijze waas en lijkt op een vrouwtje." }, wn:[
      "Drenthe, half juni. Een warme middag.",
      "Een heide met vennen, omringd door bos.",
      "Struiken en lage bomen een eind van het water.",
      "Tussen de bladeren van een struik zit een jong dier met een donker achterlijf met smalle gele vlekjes; het lijkt op een vrouwtje.",
      "Bij vangst: witte achterlijfsaanhangsels, zwarte vleugelvlekjes en een achterlijf zonder roodbruine vlekken."
    ] },
    { bron:"De Vlinderstichting, soortpagina oostelijke witsnuitlibel", sl:{ i:3, t:"Bij het water krijgt een vrouwtje geen rust: een mannetje grijpt haar meteen, en het paar verdwijnt in een boom of struik. Later laat ze haar eitjes los tussen de waterplanten vallen." }, wn:[
      "Overijssel, eind juni. Een zonnige middag.",
      "Een bosven op zandgrond, in de luwte van berken.",
      "Een ondiep ven met veel ondergedoken en drijvende planten.",
      "Een vrouwtje dat naar het water komt, wordt meteen gegrepen; het paar vliegt samen een boom in.",
      "Vrouwtje: donker achterlijf met smalle gele vlekjes of lengtestreepjes, en witte achterlijfsaanhangsels."
    ] }
  ] },
{ id:"rivierrombout", no:703, g:"L", n:"Rivierrombout", s:"Stylurus flavipes", r:"HR", l:5.2, zz:"Z", twin:null,
  h:["STROOM","OPEN"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"],
  x:"plasrombout",
  t:"De plasrombout heeft duidelijk smallere zwarte strepen op het borststuk, een doorlopende eerste zijnaadstreep en bij het mannetje maar een zwakke knots; hij leeft vooral bij stilstaand water. Deze soort oogt erg geel, ook op de poten, en heeft op elke schouder een scherp afgetekende gele ovale vlek.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina rivierrombout", sl:{ i:3, t:"De larvenhuidjes liggen meestal plat op het zand van een strandje, soms tientallen meters van de waterlijn. Daar worden ze ook geteld." }, wn:[
      "Langs de Waal bij Nijmegen, juni. Een warme ochtend bij laag water.",
      "Een grote rivier met kribben, zandige oevers en brede uiterwaarden.",
      "Een vlak zandstrandje waar zand en slib zijn afgezet, met een vloedlijn van aangespoeld materiaal.",
      "Lege larvenhuidjes liggen plat op het zand, sommige tientallen meters van de waterlijn; andere zijn in de vloedlijn aangespoeld.",
      "Zo'n 5 cm, slank en opvallend geel, ook de poten; op elke schouder een scherp afgetekende gele ovale vlek."
    ] },
    { bron:"De Vlinderstichting, soortpagina rivierrombout", sl:{ i:4, t:"Van boven loopt er een vrijwel ononderbroken gele streep over het zwarte achterlijf, en zelfs de poten zijn geel. De beekrombout heeft bijna zwarte poten." }, wn:[
      "Uiterwaarden van de IJssel, eind juli. Een warme, zonnige dag.",
      "Een uiterwaard met ruig grasland, oude rivierarmen en struweel, een eind van de rivier.",
      "Een zonnige, beschutte ruigte langs een oude rivierarm, waar veel kleine vliegjes zwermen.",
      "Iets snels en geels jaagt laag boven de ruigte en gaat op een kale tak zitten; aan het rivierwater zelf is bijna niets van hem te zien.",
      "Van boven een vrijwel doorlopende gele lengtestreep op een zwart achterlijf; het mannetje heeft een duidelijke knots aan het eind en de poten zijn geel."
    ] },
    { bron:"De Vlinderstichting, soortpagina rivierrombout", sl:{ i:3, t:"De larve heeft een gladde rug en een opvallend lang, smal negende segment. Hij mist het spoortje op de middelste poot dat de beekrombout wel heeft." }, wn:[
      "Gelderland, oktober.",
      "De zandige oever van de IJssel, met stenen dammen haaks op de stroom.",
      "Een luw vak tussen twee dammen, waar zand en slib zijn neergeslagen.",
      "In het schepnet een slanke larve van ruim 3 cm, zonder doorns op de rug, met een lang, smal negende segment.",
      "Aan het scheenbeen van de middelste poot zit geen spoortje."
    ] },
    { bron:"De Vlinderstichting, soortpagina rivierrombout", sl:{ i:2, t:"Hij sluipt uit op zandstrandjes. Inmiddels komt hij in alle grote rivieren en in de Roer voor, al is hij daar zeldzaam." }, wn:[
      "Midden-Limburg, juni.",
      "Een snelstromende waterloop met zandbanken en grind.",
      "Een zandstrandje in een binnenbocht.",
      "Op het zand ligt een leeg larvenhuidje; even verderop droogt een vers uitgeslopen, slank, geel dier zijn vleugels.",
      "Een duidelijke gele ovale vlek op de schouders, en veel geel op de poten."
    ] }
  ] },
{ id:"beekrombout", no:702, g:"L", n:"Beekrombout", s:"Gomphus vulgatissimus", r:"BAL", l:4.7, zz:"Z", twin:null,
  h:["STROOM","HALF"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"],
  x:"rivierrombout",
  t:"De rivierrombout is slanker en veel geler, met gele poten, een doorlopende gele rugstreep en een gele ovale schoudervlek, en vliegt later in de zomer. Deze soort is plomper en donkerder, met vrijwel zwarte poten; de gele rugstreep houdt op bij segment 7.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina beekrombout", sl:{ i:4, t:"De poten zijn vrijwel helemaal zwart en de gele rugstreep stopt bij segment 7. Andere rombouten hebben meer geel op de poten en het achterlijf." }, wn:[
      "Langs de Overijsselse Vecht, half mei. Een zonnige ochtend, een van de eerste warme dagen.",
      "Een kleine, meanderende rivier met zandige bochten, holle oevers en bomen langs de kant.",
      "Een leeg larvenhuidje op een boomwortel in een holle oever.",
      "Er zitten er meer, ook op stenen en planten: ongeveer 3 cm, breed gebouwd, zonder knobbels op de rug.",
      "Plomp en donker getekend, zo'n 4,7 cm; de poten bijna helemaal zwart, de gele rugstreep houdt halverwege op en de laatste drie segmenten zijn in het midden zwart."
    ] },
    { bron:"De Vlinderstichting, soortpagina beekrombout", sl:{ i:3, t:"Na het uitsluipen verspreiden de jonge dieren zich en jagen ze boven ruigte en langs bosranden, soms kilometers van het water. Pas als ze geslachtsrijp zijn, keren de mannetjes terug naar de beek." }, wn:[
      "Oostelijk Noord-Brabant, begin mei. Een zachte, zonnige middag.",
      "Een grotere beek met een natuurlijk zandbed, in een beekdal met bosjes en ruige graslanden.",
      "Een beschutte, zonnige bosrand een paar honderd meter van de beek.",
      "Pas uitgeslopen exemplaren jagen boven de ruigte en langs de bosrand; bij de beek zelf zie je ze de eerste weken nauwelijks.",
      "Geelgroen en zwart, met vrijwel zwarte poten; het mannetje heeft een duidelijke knots aan het eind van het achterlijf."
    ] },
    { bron:"De Vlinderstichting, soortpagina beekrombout", sl:{ i:3, t:"De larve heeft een spoor aan het scheenbeen van de middelste poot; die van de rivierrombout niet." }, wn:[
      "Twente, maart.",
      "Een riviertje met boomwortels en afgekalfde oevers.",
      "De zandige bodem, vlak onder een holle oever.",
      "In het schepnet een gedrongen larve van ongeveer 3 cm; onder de loep zit er een spoortje aan het scheenbeen van de middelste poot.",
      "De volwassen libellen hier zijn gedrongen, donker getekend en hebben bijna helemaal zwarte poten."
    ] },
    { bron:"De Vlinderstichting, soortpagina beekrombout", sl:{ i:3, t:"Een volwassen mannetje komt terug naar het water en bewaakt de oever, met veel pauzes op een steen of tak. Een vrouwtje dat langskomt, grijpt hij meteen." }, wn:[
      "Midden-Limburg, juni. Een warme middag.",
      "Een kronkelend riviertje met zandige oevers en elzen.",
      "Zonnige stenen en takken vlak boven de waterlijn.",
      "Een mannetje patrouilleert langs de oever en gaat vaak zitten; een vrouwtje dat terugkomt, wordt vrijwel meteen gegrepen.",
      "Gedrongen, geel tot groenig met donkere tekening, bijna zwarte poten en een knotsvormig achterlijf."
    ] }
  ] },
{ id:"bosbeekjuffer", no:701, g:"L", n:"Bosbeekjuffer", s:"Calopteryx virgo", r:"BAL", l:4.7, zz:"MA", twin:null,
  h:["STROOM","BOS"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"],
  x:"weidebeekjuffer",
  t:"Bij de weidebeekjuffer zijn de vleugels iets smaller en minder donker, en de onderkant van de achterlijfspunt van het mannetje is vuilwit. Deze soort heeft zeer brede, bijna geheel donkere vleugels met een blauwe glans, en bij het mannetje is de onderkant van de achterlijfspunt roodbruin.",
  cs:[
    { bron:"De Vlinderstichting, soortpagina bosbeekjuffer", sl:{ i:4, t:"Zeer brede vleugels die bijna helemaal donker zijn, met een blauwe glans; alleen de uiterste top en basis zijn lichter. Bij de weidebeekjuffer zijn ze smaller en minder donker." }, wn:[
      "Limburg, juni. Een warme middag in het heuvelland.",
      "De beschaduwde, koele bovenloop van een beek met bochten, omgevallen takken en snel stromend, helder water.",
      "Een plek waar de zon door het bladerdak valt, met overhangende takken en ruigtekruiden op de oever.",
      "Een mannetje zit op een uitkijkpost in de oeverbegroeiing en verjaagt een indringer na een schijngevecht van minuten in de lucht; een vrouwtje wordt meteen achtervolgd.",
      "Zo'n 4,7 cm; het mannetje is metaalblauw, met zeer brede, bijna geheel donkere vleugels die blauw glanzen."
    ] },
    { bron:"De Vlinderstichting, soortpagina bosbeekjuffer", sl:{ i:3, t:"Larven van beekjuffers hebben een ruitvormige opening in de onderlip. Bij deze soort is die ruit meestal halsvormig versmald." }, wn:[
      "De Achterhoek, februari. Een koude, heldere ochtend; het waterschap bemonstert de beek.",
      "Een grotendeels beschaduwde, koele en zuurstofrijke beek met natuurlijke bochten, door een oud bos.",
      "Tussen de wortels langs de oever en de schaarse waterplanten op een zonnig plekje.",
      "In het schepnet een slanke larve met lange staartaanhangsels; de onderlip heeft een ruitvormige opening die naar achteren halsvormig versmalt.",
      "Zo'n 3 cm, waarvan bijna een derde staartaanhangsels; tussen de ogen een duidelijke bult en opzij op de achterhoofdsplaat spitse bulten."
    ] },
    { bron:"De Vlinderstichting, soortpagina bosbeekjuffer", sl:{ i:3, t:"Het vrouwtje legt haar eitjes onder water in planten. Ze heeft gelijkmatig groenbruine vleugels met een witte vlek waar de aders doorheen lopen." }, wn:[
      "Noord-Brabant, juli. Een warme middag.",
      "Een beschaduwde, kronkelende waterloop met omgevallen bomen en wisselende stroming.",
      "Een zonnig plekje waar een paar waterplanten in de stroming staan.",
      "Een groenbruin glanzend vrouwtje steekt haar achterlijf onder water en legt eitjes in de stengel van een waterplant.",
      "Gelijkmatig groenbruine vleugels met een witte vlek bij de punt, waar de aders doorheen lopen."
    ] },
    { bron:"De Vlinderstichting, soortpagina bosbeekjuffer", sl:{ i:1, t:"Hij profiteert van beekherstel: in de Oeffeltse Raam keerde hij na meer dan een eeuw terug." }, wn:[
      "Noord-Brabant, juni.",
      "Een waterloop die sinds een paar jaar weer vrij mag kronkelen, met nieuwe bochten en omgevallen bomen.",
      "Zonnige plekjes tussen de oeverstruiken.",
      "Op een tak zit een metallic blauw mannetje; hier is hij in meer dan honderd jaar niet gezien.",
      "Bijna helemaal donkere vleugels met een blauwe glans, alleen licht aan de uiterste punt en de basis, en geen vleugelvlek."
    ] }
  ] },
/* lijkers van de libellen: niet beschermd, dus niet te kiezen, wel in ‘Verwar niet met’ */
{ id:"noordse-witsnuitlibel", no:null, g:"L", n:"Noordse witsnuitlibel", s:"Leucorrhinia rubicunda", r:"NB", l:3.4, zz:null, twin:null,
  h:["HEI","STIL"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"] },
{ id:"plasrombout", no:null, g:"L", n:"Plasrombout", s:"Gomphus pulchellus", r:"NB", l:4.8, zz:null, twin:null,
  h:["STIL","STROOM"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"] },
{ id:"weidebeekjuffer", no:null, g:"L", n:"Weidebeekjuffer", s:"Calopteryx splendens", r:"NB", l:4.7, zz:null, twin:null,
  h:["STROOM","OPEN"], a:["DAG"], v:["ONG"], b:["WATER","VEG"], w:["LARVE"] },
/* ---------- kevers (update 14). Bron: EIS Kenniscentrum Insecten (en publicaties van EIS-medewerkers), Natura 2000-profiel H1083. ---------- */
{ id:"vermiljoenkever", no:802, g:"K", n:"Vermiljoenkever", s:"Cucujus cinnaberinus", r:"HR", l:1.3, zz:"Z", twin:null,
  h:["BOS","MOER"], a:["DAG"], v:["PLANT","ONG"], b:["BOOM"], w:["SLAAP","LARVE"],
  x:"roodkopvuurkever",
  t:"De larve van de roodkopvuurkever leeft in hetzelfde dode hout, maar is lichter van kleur en het laatste segment is duidelijk langer dan het voorlaatste. Bij deze soort is het laatste segment ongeveer even lang als de voorgaande, en de kever zelf is sterk afgeplat, met een glanzend helderrood halsschild met smalle, getande zwarte zijranden.",
  cs:[
    { bron:"EIS Kenniscentrum Insecten: Colijn 2015 (Natuurhistorisch Maandblad); Noordijk e.a. 2013 (De Levende Natuur)", sl:{ i:3, t:"De platte, oranje larven leven tussen hout en schors van recent gestorven, vochtige bomen. Ze worden vaker en makkelijker gevonden dan de kevers zelf." }, wn:[
      "Midden-Limburg bij Weert, maart. Een koude, vochtige ochtend.",
      "Een vochtig, recent vernat broekbos met veel dode bomen en open plekken.",
      "Een liggende populier die een à twee jaar geleden is gestorven; de schors zit nog vast, laat hier en daar los en is vochtig en beschimmeld.",
      "Onder een losgetrokken stuk schors zitten platte, oranje larven van ruim 2 cm, dicht tegen het hout aan.",
      "De larve is sterk afgeplat; naast de basis van de twee staartuitsteeksels zit een klein extra uitsteeksel, en het laatste segment is ongeveer even lang als het voorgaande."
    ] },
    { bron:"EIS Kenniscentrum Insecten: Noordijk e.a. 2013 (De Levende Natuur); Colijn 2015 (Natuurhistorisch Maandblad)", sl:{ i:4, t:"Extreem plat, met een glanzend rode kop en halsschild en mat rode dekschilden. Zo past hij in de smalle ruimte achter de schors, waar hij ook overwintert." }, wn:[
      "Noord-Brabant bij Eindhoven, april. Een zonnige namiddag.",
      "Een vochtig bos in een beekdal, waar de laatste jaren veel populieren en wilgen zijn doodgegaan.",
      "Een dikke, staande dode populier met nog vastzittende schors die net begint los te laten.",
      "Iets fel rood en plat loopt over de buitenkant van de schors en verdwijnt snel in een spleet; onder de schors alleen nog wat grote, platte larven.",
      "11 tot 15 mm en extreem plat; kop en halsschild glanzend helderrood met smalle, getande zwarte zijranden, dekschilden mat rood, poten en sprieten zwart."
    ] },
    { bron:"EIS Kenniscentrum Insecten (Colijn & Teunissen, Natuurhistorisch Maandblad 2015)", sl:{ i:4, t:"Naast de basis van de twee staartuitsteeksels zit nog een klein uitsteekseltje; dat is het verschil met larven van vuurkevers." }, wn:[
      "Noord-Brabant, februari.",
      "Een vochtig loofbos met veel recent afgestorven bomen.",
      "Een paar jaar geleden neergelegde boomstam, waarvan de schors nog stevig vastzit.",
      "Onder een klein stukje schors zitten een paar sterk afgeplatte, oranjebruine larven.",
      "Naast de basis van de twee staartuitsteeksels zit nog een klein uitsteekseltje."
    ] },
    { bron:"EIS Kenniscentrum Insecten", sl:{ i:3, t:"Hij verpopt in de zomer achter de schors, en de volwassen dieren overwinteren daar en komen in het voorjaar tevoorschijn." }, wn:[
      "Utrecht, april. Een zonnige middag.",
      "Een landgoed met oude lanen en een vochtig bos.",
      "De stam van een kort geleden gestorven eik, met losse schors.",
      "Een plat, felrood diertje van ruim een centimeter kruipt onder de schors vandaan, waar het de winter doorbracht.",
      "Kop en halsschild glanzend rood, dekschilden mat rood, en het hele lijf sterk afgeplat."
    ] }
  ] },
{ id:"vliegend-hert", no:801, g:"K", n:"Vliegend hert", s:"Lucanus cervus", r:"BAL", l:6, zz:"Z", twin:null,
  h:["BOS","HALF","BEB"], a:["SCHEMER"], v:["PLANT"], b:["GROND","BOOM"], w:["LARVE"],
  x:"klein-vliegend-hert",
  t:"Het klein vliegend hert is veel kleiner en dof zwart, en het mannetje heeft geen gewei, alleen iets grotere kaken. Bij deze soort heeft het mannetje een groot, roodbruin gewei van kaken; het vrouwtje is kleiner en mist dat gewei.",
  cs:[
    { bron:"Natura 2000-profiel H1083; EIS Kenniscentrum Insecten (vliegend hert)", sl:{ i:3, t:"Op zwoele zomeravonden vliegen de mannetjes in de schemering rond. De volwassen dieren drinken sap uit bloedende wondjes in bomen." }, wn:[
      "Veluwe bij Apeldoorn, juni. Een zwoele, windstille avond.",
      "Een oud eikenbos met lanen, houtwallen en een villawijk aan de rand.",
      "Een oude eik met een bloedende wond waar sap uit loopt, aan een zonnige bosrand.",
      "In de schemering vliegt iets groots en zwaars brommend rond de boom; aan het sap zitten er een paar te drinken.",
      "Tot 9 cm; het mannetje heeft enorme roodbruine kaken in de vorm van een gewei, het vrouwtje is kleiner en mist ze."
    ] },
    { bron:"Natura 2000-profiel H1083; EIS Kenniscentrum Insecten (vliegend hert)", sl:{ i:2, t:"De larve leeft zo'n drie jaar in door witrot aangetast eikenhout van grote stronken en ondergrondse wortels. Zonder dat dode, vochtige eikenhout is er geen populatie." }, wn:[
      "Limburg, eind juni. Een warme avond in het heuvelland.",
      "Een holle weg met hellingbos en houtwallen tussen akkers en boomgaarden.",
      "Een paar grote, oude eikenstronken die al jaren wegrotten, deels onder de grond, in een warme, halfopen hoek.",
      "Wilde zwijnen hebben de grond rond de stronken omgewoeld en een paar grote, witte larven met een opgezwollen achterlijf blootgelegd.",
      "Het volwassen mannetje heeft een gewei van kaken waarmee het tegen rivalen vecht; het vrouwtje is onopvallend en heeft gewone kaken."
    ] },
    { bron:"Natura 2000-profiel H1083", sl:{ i:2, t:"De larve groeit op in door witrot aangetast eikenhout. In tuinen kan dat een losse eik zijn, of zelfs een paar oude eikenhouten palen." }, wn:[
      "Nijmegen, juni. Een warme avond in een oude tuinwijk.",
      "Tuinen met oude eiken aan de rand van de stuwwal.",
      "Een half vergane eikenhouten schuttingpaal die al tientallen jaren in de grond staat.",
      "Bij de paal kruipt een fors, glanzend diertje van een centimeter of vier uit de grond, zonder grote kaken.",
      "Een vrouwtje: zonder gewei, met gewone kaken, en niet dof zwart."
    ] },
    { bron:"Natura 2000-profiel H1083", sl:{ i:3, t:"De mannetjes gebruiken hun gewei van kaken als wapen in gevechten met rivalen." }, wn:[
      "Twente, eind juni. Een warme, windstille avond.",
      "Een coulisselandschap met houtwallen van oude eiken langs zandwegen.",
      "Een houtwal met oude eikenstobben en wortels die al jaren langzaam vergaan.",
      "Op een stam worstelen twee grote, gepantserde dieren met hun enorme kaken, tot de een op de grond valt.",
      "Mannetjes van zo'n 7 cm, met een roodbruin gewei van kaken."
    ] }
  ] },
/* lijkers van de kevers: niet beschermd */
{ id:"gewone-geelgerande-waterroofkever", no:null, g:"K", n:"Gewone geelgerande waterroofkever", s:"Dytiscus marginalis", r:"NB", l:3.2, zz:null, twin:null,
  h:["STIL"], a:["DAG"], v:["ONG"], b:["WATER"], w:["SLAAP"] },
{ id:"gestreepte-waterroofkever", no:803, g:"K", n:"Gestreepte waterroofkever", s:"Graphoderus bilineatus", r:"HR", l:1.5, zz:"Z", twin:null,
  h:["STIL","MOER"], a:["DAG"], v:["ONG"], b:["WATER"], w:["SLAAP"],
  x:"gewone-geelgerande-waterroofkever",
  t:"De gewone geelgerande waterroofkever is een stuk groter en heeft een gele rand langs halsschild en dekschilden. Deze soort is 14 tot 16 mm, breed eivormig, en heeft een brede gele band dwars over het halsschild, met smalle zwarte banden aan de voor- en achterrand.",
  cs:[
    { bron:"EIS Kenniscentrum Insecten (rapport gestreepte waterroofkever 2008); Natura 2000-profiel H1082", sl:{ i:4, t:"Een brede gele band op het halsschild met smalle zwarte banden aan voor- en achterrand, 14 tot 16 mm en breed eivormig. Verwante soorten hebben een veel smallere band en zijn minder eivormig." }, wn:[
      "Zuidoost-Friesland, eind september. Een heldere dag.",
      "Een laagveengebied met sloten, rietland en trilveen.",
      "Een helder, onbeschaduwd slootje met een steile, ondergraven oever, met krabbenscheer en drijvende bladeren van lelies en gele plomp.",
      "In het schepnet zit tussen het rottende riet een glad, gestroomlijnd, eivormig diertje van anderhalve centimeter.",
      "Halsschild met een brede gele band, aan voor- en achterrand smalle zwarte banden; onderkant bleekgeel."
    ] },
    { bron:"Natura 2000-profiel H1082", sl:{ i:2, t:"Plekjes met meer opgaande planten, zoals inhammen, overhoeken en kopeinden van sloten en vaarten, zijn belangrijk, mogelijk als schuilplaats tegen vissen. De larven leven vooral vlak onder het oppervlak." }, wn:[
      "Noordwest-Overijssel, juni. Een windstille ochtend.",
      "Een laagveenmoeras met plassen, rietlanden en veenmos.",
      "Een inham aan de kop van een vaart, met meer opgaande oeverplanten en ondergedoken planten.",
      "Bij het scheppen komen snelle zwemmers mee, en een larve die vlak onder het oppervlak hing.",
      "Volwassen dier: 14 tot 16 mm, breed eivormig, met een brede gele band dwars over het halsschild."
    ] },
    { bron:"Natura 2000-profiel H1082", sl:{ i:2, t:"Op de zandgronden is het Voorste Choorven bij Oisterwijk de enige overgebleven populatie. Verder leeft hij vooral in heldere, onvervuilde laagveenwateren." }, wn:[
      "Midden-Brabant, september. Een zonnige dag.",
      "Een bosrijk landgoed op zandgrond met een reeks vennen.",
      "Een helder, voedselarm ven met een steile oever en spaarzame drijvende planten.",
      "In het schepnet een glad, snel zwemmend diertje dat lucht onder zijn dekschilden bewaart.",
      "Breed eivormig, 14 tot 16 mm; een brede gele band dwars over het halsschild, met een smalle zwarte voor- en achterrand."
    ] },
    { bron:"Natura 2000-profiel H1082", sl:{ i:3, t:"De larve verpopt op het land, in een holletje onder mos, takjes of steentjes. Na de verpopping blijft het volwassen dier nog een tijd in het holletje en komt pas aan het eind van de zomer naar buiten." }, wn:[
      "Zuid-Holland, eind augustus. Een warme dag.",
      "Een laagveenplassengebied met drijvende veenmatten en rietlanden.",
      "Een oever langs een rietland, met mos, takjes en steentjes net boven de oeverlijn.",
      "Onder een plukje mos zit in een holletje een pas uitgekomen, nog zacht diertje.",
      "Gestroomlijnd en glad, 14 tot 16 mm, met een brede gele dwarsband over het halsschild."
    ] }
  ] },
{ id:"roodkopvuurkever", no:null, g:"K", n:"Roodkopvuurkever", s:"Pyrochroa serraticornis", r:"NB", l:1.2, zz:null, twin:null,
  h:["BOS","HALF"], a:["DAG"], v:["ONG","PLANT"], b:["BOOM"], w:["LARVE"] },
{ id:"klein-vliegend-hert", no:null, g:"K", n:"Klein vliegend hert", s:"Dorcus parallelipipedus", r:"NB", l:2.5, zz:null, twin:null,
  h:["BOS","HALF","BEB"], a:["SCHEMER","NACHT"], v:["PLANT"], b:["BOOM","GROND"], w:["LARVE"] }

];

/* Update 187 (leerwinstjaar): casusversies. Elke casus is versie 1, behalve wat hieronder staat ("soort-id#casusnummer").
   REGEL: verander je de tekst van een casus (waarnemingen, het antwoord of wat de speler ziet), hoog dan hier de versie op
   én zet in de database een rij in casus_versies (soort, casus_no, versie, vanaf) met het tijdstip waarop het live gaat.
   Zo weten we later welke tekst een speler zag. Gaat mee naar game_results.casus_versie (SQL 083). */
const CASUS_VERSIE = {
  "wolf#3": 2,         // aangepast 1 januari 2027, toelichting (SQL 131)
  "aardmuis#3": 4,     // aangepast 1 december (versie 2), 23 december (versie 3, SQL 111) en 27 december 2026 (versie 4)
  "zwarte-wouw#2": 3,  // aangepast 21 en 24 december 2026
  "zwarte-wouw#3": 2,  // aangepast 21 december 2026 (toelichting en weetje)
  // rij 241 (23 december 2026): vleermuizen naast Zodion en amfibieën naast RAVON gelegd; ook in casus_versies (SQL 109)
  "adder#1": 2, "adder#2": 2, "ringslang#2": 2, "muurhagedis#3": 2, "levendbarende-hagedis#1": 2, "levendbarende-hagedis#2": 2,  // reptielen (SQL 110)
  "boomkikker#3": 2, "boomkikker#4": 2,  // SQL 110
  "beekprik#3": 2, "kwabaal#1": 3, "kwabaal#2": 3, "kwabaal#4": 3, "elrits#2": 2, "elrits#3": 2, "elrits#4": 2, "beekdonderpad#2": 2,  // vissen (SQL 110)
  "gestippelde-alver#2": 3, "gestippelde-alver#3": 3, "gestippelde-alver#4": 3, "noordzeehouting#2": 2, "noordzeehouting#4": 2,  // SQL 110
  "vinpootsalamander#2": 2, "geelbuikvuurpad#1": 2, "geelbuikvuurpad#2": 2, "bruine-kikker#3": 2, "kamsalamander#2": 2, "knoflookpad#2": 2,
  // vlinders, libellen en kevers (rij 241, SQL 111)
  "beekrombout#1": 3, "beekrombout#3": 2, "beekrombout#4": 2, "bosbeekjuffer#1": 2, "donker-pimpernelblauwtje#1": 2,
  "donker-pimpernelblauwtje#3": 2, "donker-pimpernelblauwtje#4": 2, "gaffellibel#1": 2, "gaffellibel#2": 2, "gaffellibel#3": 2,
  "gaffellibel#4": 2, "gestreepte-waterroofkever#4": 2, "groene-glazenmaker#1": 2, "groene-glazenmaker#2": 2, "groene-glazenmaker#3": 2,
  "groene-glazenmaker#4": 2, "grote-vos#3": 2, "grote-weerschijnvlinder#3": 2, "iepenpage#1": 2, "iepenpage#4": 2,
  "kleine-ijsvogelvlinder#1": 2, "kleine-ijsvogelvlinder#2": 2, "kleine-ijsvogelvlinder#3": 2, "oostelijke-witsnuitlibel#1": 2, "oostelijke-witsnuitlibel#2": 3,
  "oostelijke-witsnuitlibel#3": 2, "oostelijke-witsnuitlibel#4": 2, "pimpernelblauwtje#3": 2, "rivierrombout#1": 2, "rivierrombout#2": 2,
  "rivierrombout#3": 2, "rivierrombout#4": 2, "sierlijke-witsnuitlibel#1": 2, "sierlijke-witsnuitlibel#3": 2, "sierlijke-witsnuitlibel#4": 2,
  "sleedoornpage#1": 2, "spiegeldikkopje#2": 2, "teunisbloempijlstaart#1": 2, "teunisbloempijlstaart#2": 2, "teunisbloempijlstaart#3": 2,
  "teunisbloempijlstaart#4": 2, "vermiljoenkever#2": 2, "vliegend-hert#1": 2,
  // overige zoogdieren, eerste helft (rij 241, SQL 111)
  "bever#2": 2, "bever#3": 2, "boommarter#1": 2, "damhert#1": 2, "eekhoorn#2": 2,
  "egel#1": 2, "eikelmuis#1": 2, "haas#2": 2, "hamster#1": 2, "hamster#2": 2,
  "ree#4": 2, "steenmarter#1": 2, "steenmarter#2": 2, "vos#1": 2, "vos#2": 2,
  "wezel#2": 2, "wild-zwijn#2": 2,
  // overige zoogdieren, tweede helft (rij 241, SQL 111)
  "aardmuis#4": 2, "bosmuis#2": 2, "bosmuis#3": 2, "bunzing#1": 2, "dwergspitsmuis#4": 2,
  "gewone-bosspitsmuis#2": 2, "gewone-bosspitsmuis#3": 2, "gewone-bosspitsmuis#4": 2, "grijze-zeehond#1": 2, "grijze-zeehond#2": 2,
  "grijze-zeehond#3": 2, "noordse-woelmuis#1": 2, "rosse-woelmuis#3": 2, "veldmuis#2": 2, "wilde-kat#1": 2,
  "wilde-kat#4": 2, "witsnuitdolfijn#2": 2, "witsnuitdolfijn#3": 2, "woelrat#1": 2, "woelrat#2": 2,
  // tuimelaar (rij 241, SQL 111)
  "tuimelaar#1": 2, "tuimelaar#2": 2, "tuimelaar#4": 2,
  // vogels, ronde 1 (rij 241, SQL 112)
  "boomkruiper#1": 2, "boomkruiper#2": 2, "boomkruiper#3": 2, "bosuil#3": 3, "brilduiker#1": 3,
  "brilduiker#4": 3, "glanskop#1": 2, "glanskop#2": 2, "glanskop#4": 2, "groene-specht#1": 2,
  "groene-specht#2": 2, "groene-specht#4": 3, "grote-bonte-specht#1": 2, "kerkuil#2": 2, "kerkuil#3": 2,
  "kerkuil#4": 2, "oehoe#2": 2, "patrijs#1": 2, "patrijs#4": 2, "pimpelmees#3": 2,
  "ransuil#3": 2, "sperwer#3": 2, "torenvalk#4": 2,
  // vogels, ronde 2 (rij 241, SQL 113)
  "boomvalk#1": 2, "eidereend#3": 2, "eidereend#4": 2, "ekster#1": 3, "ekster#2": 3,
  "hop#3": 2, "kauw#3": 2, "kauw#4": 2, "kievit#3": 2, "kievit#4": 2,
  "koolmees#3": 2, "merel#4": 2, "ooievaar#4": 2, "raaf#4": 2, "spreeuw#1": 2,
  "spreeuw#2": 2, "steenuil#3": 2, "tapuit#4": 2, "zwarte-specht#3": 2, "zwarte-specht#4": 2,
  // vogels, ronde 3 (rij 241, SQL 114); zwarte-wouw#2 staat hierboven
  "bonte-vliegenvanger#1": 2, "bonte-vliegenvanger#3": 2, "bonte-vliegenvanger#4": 2, "buizerd#3": 3, "buizerd#4": 3,
  "draaihals#3": 2, "gierzwaluw#1": 2, "grauwe-gans#2": 2, "grauwe-gans#3": 2, "houtduif#1": 2,
  "huismus#3": 2, "huismus#4": 2, "huiszwaluw#1": 3, "huiszwaluw#4": 3, "kleine-vliegenvanger#1": 2,
  "kleine-vliegenvanger#2": 2, "kleine-vliegenvanger#3": 2, "kortsnavelboomkruiper#1": 2, "kortsnavelboomkruiper#3": 2, "kortsnavelboomkruiper#4": 2,
  "roodborsttapuit#3": 2, "witte-kwikstaart#1": 2, "witte-kwikstaart#3": 2, "zwarte-kraai#3": 2, "zwarte-kraai#4": 2,
  "zwarte-roodstaart#2": 2, "zwarte-roodstaart#4": 2, "zwarte-wouw#1": 2,
  "franjestaart#3": 2,
  "gewone-baardvleermuis#1": 2, "gewone-baardvleermuis#2": 2,
  "gewone-grootoorvleermuis#1": 2, "gewone-grootoorvleermuis#2": 2,
  "grijze-grootoorvleermuis#1": 2, "grijze-grootoorvleermuis#2": 2,
  "ingekorven-vleermuis#1": 2,
  "meervleermuis#1": 2, "meervleermuis#2": 2, "meervleermuis#3": 2,
  "ruige-dwergvleermuis#3": 2, "ruige-dwergvleermuis#4": 2,
  "tweekleurige-vleermuis#1": 2, "tweekleurige-vleermuis#2": 2, "tweekleurige-vleermuis#4": 2,
  "vale-vleermuis#1": 2,
  "watervleermuis#1": 2, "watervleermuis#2": 2,
  // rij 278 (24 december 2026, SQL 115): lengte van twaalf soorten binnen de maten van de bibliotheek, dus alle vier de casussen een nieuwe versie; beekprik 2 speelt in september
  "buizerd#1": 2, "buizerd#2": 2, "bosuil#1": 2, "bosuil#2": 2, "bosuil#4": 2,
  "brilduiker#2": 2, "brilduiker#3": 2, "ekster#3": 2, "ekster#4": 2, "roek#1": 2,
  "roek#2": 3, "roek#3": 2, "roek#4": 2, "huiszwaluw#2": 2, "huiszwaluw#3": 2,
  "kwabaal#3": 2, "gestippelde-alver#1": 2, "meerkikker#1": 2, "meerkikker#2": 2, "meerkikker#3": 2,
  "meerkikker#4": 2, "middelste-groene-kikker#1": 2, "middelste-groene-kikker#2": 2, "middelste-groene-kikker#3": 2, "middelste-groene-kikker#4": 2,
  "poelkikker#1": 2, "poelkikker#2": 2, "poelkikker#3": 2, "poelkikker#4": 2, "heikikker#1": 2,
  "heikikker#2": 2, "heikikker#3": 2, "heikikker#4": 2, "beekprik#2": 2,
  // duidelijkere waarnemingen (27 december 2026); vijf andere casussen staan hierboven met een hogere versie
  "grote-vuurvlinder#2": 2, "grote-bosmuis#2": 2, "huisspitsmuis#1": 2, "steenuil#2": 2, "dwergspitsmuis#3": 2,
  "steenuil#1": 2,  // aangepast 28 december 2026
  "wezel#1": 2, "otter#1": 2, "ringslang#1": 2, "laatvlieger#1": 2,  // gelijk aan de bron (29 december 2026)
  "rugstreeppad#4": 2  // weetje aangepast 21 december 2026 (later vastgelegd, rij 326)
};
