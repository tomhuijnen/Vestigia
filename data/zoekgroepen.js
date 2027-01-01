/* Vestigia – zoeken op een groep (update 12)
   Typ je bij het determineren de naam van een groep, dan toont de lijst alle soorten uit die groep, ook als het
   groepswoord niet in de soortnaam staat: ‘vlinder’ geeft de grote vos, ‘hert’ de ree, ‘uil’ de oehoe.
   Soorten waarvan de naam het woord al bevat (‘vuursalamander’ bij ‘salamander’) vond je al; die blijven gewoon staan.

   Per groep:
   naam  zoals hij boven de lijst staat · w  woorden waarop hij reageert (enkelvoud, meervoud, synoniemen; zonder accenten)
   g     een hele diergroep uit GROUPS · ids  losse soorten (vaste id's uit data/soorten.js)
   Alleen beschermde soorten komen in de lijst (KIESBAAR); niet-beschermde soorten in ids worden vanzelf overgeslagen.
   De indeling volgt de gangbare Nederlandse naamgeving en de taxonomie (familie of orde), niet de kenmerken uit het
   spel, zodat zoeken nooit een aanwijzing geeft. Controleer na een wijziging met: node tools/controle.mjs */
const ZOEKGROEPEN = [
  /* hele diergroepen */
  { naam: "Zoogdieren", w: ["zoogdier", "zoogdieren"], g: "Z" },
  { naam: "Reptielen",  w: ["reptiel", "reptielen"], g: "R" },
  { naam: "Amfibieën",  w: ["amfibie", "amfibieen", "amfibien", "amfibia"], g: "A" },
  { naam: "Vissen",     w: ["vis", "vissen"], g: "F" },
  { naam: "Vogels",     w: ["vogel", "vogels"], g: "B" },
  { naam: "Vlinders",   w: ["vlinder", "vlinders"], g: "V" },
  { naam: "Libellen",   w: ["libel", "libellen", "odonata"], g: "L" },
  { naam: "Kevers",     w: ["kever", "kevers", "coleoptera"], g: "K" },
  { naam: "Insecten",   w: ["insect", "insecten"], ids: ["pimpernelblauwtje", "donker-pimpernelblauwtje", "teunisbloempijlstaart", "grote-vos",
      "grote-weerschijnvlinder", "kleine-ijsvogelvlinder", "gevlekte-witsnuitlibel", "sierlijke-witsnuitlibel", "rivierrombout", "beekrombout",
      "bosbeekjuffer", "vermiljoenkever", "vliegend-hert", "sleedoornpage", "iepenpage", "gentiaanblauwtje", "grote-vuurvlinder", "bruine-eikenpage", "kommavlinder", "veldparelmoervlinder", "spiegeldikkopje", "groene-glazenmaker", "gaffellibel", "oostelijke-witsnuitlibel", "gestreepte-waterroofkever"] },

  /* zoogdieren */
  { naam: "Vleermuizen", w: ["vleermuis", "vleermuizen"], ids: ["watervleermuis", "laatvlieger", "gewone-dwergvleermuis", "ruige-dwergvleermuis",
      "rosse-vleermuis", "meervleermuis", "franjestaart", "ingekorven-vleermuis", "tweekleurige-vleermuis", "grijze-grootoorvleermuis",
      "gewone-grootoorvleermuis", "gewone-baardvleermuis", "kleine-dwergvleermuis", "vale-vleermuis"] },
  { naam: "Knaagdieren", w: ["knaagdier", "knaagdieren"], ids: ["bever", "hamster", "hazelmuis", "eikelmuis", "eekhoorn", "bosmuis", "grote-bosmuis", "dwergmuis",
      "woelrat", "aardmuis", "rosse-woelmuis", "noordse-woelmuis", "veldmuis", "bruine-rat", "huismuis", "muskusrat", "beverrat"] },
  /* echte muizen, woelmuizen en slaapmuizen; spitsmuizen en vleermuizen vind je via de naam, maar staan lager */
  { naam: "Muizen", w: ["muis", "muizen"], ids: ["hazelmuis", "eikelmuis", "bosmuis", "grote-bosmuis", "dwergmuis", "aardmuis", "rosse-woelmuis", "noordse-woelmuis", "veldmuis", "huismuis"] },
  { naam: "Woelmuizen", w: ["woelmuis", "woelmuizen"], ids: ["aardmuis", "rosse-woelmuis", "noordse-woelmuis", "veldmuis", "woelrat"] },
  { naam: "Slaapmuizen", w: ["slaapmuis", "slaapmuizen", "relmuis"], ids: ["hazelmuis", "eikelmuis"] },
  { naam: "Spitsmuizen", w: ["spitsmuis", "spitsmuizen"], ids: ["waterspitsmuis", "gewone-bosspitsmuis", "dwergspitsmuis", "huisspitsmuis"] },
  { naam: "Insecteneters", w: ["insecteneter", "insecteneters"], ids: ["egel", "mol", "waterspitsmuis", "gewone-bosspitsmuis", "dwergspitsmuis", "huisspitsmuis"] },
  { naam: "Marterachtigen", w: ["marter", "marters", "marterachtige", "marterachtigen"], ids: ["das", "otter", "boommarter", "steenmarter", "hermelijn", "wezel", "bunzing"] },
  { naam: "Roofdieren", w: ["roofdier", "roofdieren"], ids: ["das", "otter", "boommarter", "steenmarter", "hermelijn", "wezel", "bunzing", "vos", "wolf",
      "goudjakhals", "wilde-kat", "gewone-zeehond", "grijze-zeehond", "wasbeer", "huiskat"] },
  { naam: "Hondachtigen", w: ["hond", "honden", "hondachtige", "hondachtigen"], ids: ["vos", "wolf", "goudjakhals"] },
  { naam: "Katachtigen", w: ["kat", "katten", "katachtige", "katachtigen"], ids: ["wilde-kat", "huiskat"] },
  { naam: "Herten", w: ["hert", "herten", "hertachtige", "hertachtigen"], ids: ["ree", "edelhert", "damhert"] },
  { naam: "Hoefdieren", w: ["hoefdier", "hoefdieren", "evenhoevigen"], ids: ["ree", "edelhert", "damhert", "wild-zwijn"] },
  { naam: "Haasachtigen", w: ["haasachtige", "haasachtigen", "hazen"], ids: ["haas", "konijn"] },
  { naam: "Zeehonden", w: ["zeehond", "zeehonden", "rob", "robben"], ids: ["gewone-zeehond", "grijze-zeehond"] },
  { naam: "Walvisachtigen", w: ["walvis", "walvissen", "walvisachtige", "walvisachtigen"], ids: ["bruinvis", "tuimelaar", "witsnuitdolfijn"] },
  { naam: "Dolfijnen", w: ["dolfijn", "dolfijnen"], ids: ["tuimelaar", "witsnuitdolfijn"] },
  { naam: "Zeezoogdieren", w: ["zeezoogdier", "zeezoogdieren"], ids: ["bruinvis", "tuimelaar", "witsnuitdolfijn", "gewone-zeehond", "grijze-zeehond"] },

  /* reptielen en amfibieën */
  { naam: "Slangen", w: ["slang", "slangen"], ids: ["gladde-slang", "ringslang", "adder"] },
  { naam: "Hagedissen", w: ["hagedis", "hagedissen"], ids: ["zandhagedis", "levendbarende-hagedis", "muurhagedis", "hazelworm"] },
  { naam: "Salamanders", w: ["salamander", "salamanders"], ids: ["kamsalamander", "vuursalamander", "kleine-watersalamander", "alpenwatersalamander", "vinpootsalamander"] },
  { naam: "Watersalamanders", w: ["watersalamander", "watersalamanders", "molg", "molgen"], ids: ["kamsalamander", "kleine-watersalamander", "alpenwatersalamander", "vinpootsalamander"] },
  { naam: "Padden", w: ["pad", "padden"], ids: ["gewone-pad", "rugstreeppad", "knoflookpad", "geelbuikvuurpad", "vroedmeesterpad"] },
  { naam: "Kikkers", w: ["kikker", "kikkers", "kikvors", "kikvorsen"], ids: ["boomkikker", "heikikker", "bruine-kikker", "poelkikker", "meerkikker",
      "middelste-groene-kikker", "amerikaanse-brulkikker"] },
  { naam: "Groene kikkers", w: ["groene kikker", "groene kikkers"], ids: ["poelkikker", "meerkikker", "middelste-groene-kikker"] },
  { naam: "Bruine kikkers", w: ["bruine kikkers"], ids: ["bruine-kikker", "heikikker"] },

  /* vissen */
  { naam: "Prikken", w: ["prik", "prikken"], ids: ["beekprik", "rivierprik"] },
  { naam: "Modderkruipers", w: ["modderkruiper", "modderkruipers"], ids: ["grote-modderkruiper", "kleine-modderkruiper"] },
  { naam: "Karperachtigen", w: ["karper", "karpers", "karperachtige", "karperachtigen"], ids: ["elrits", "gestippelde-alver", "bittervoorn"] },
  { naam: "Zalmachtigen", w: ["zalm", "zalmen", "zalmachtige", "zalmachtigen"], ids: ["noordzeehouting"] },
  { naam: "Donderpadden", w: ["donderpad", "donderpadden"], ids: ["beekdonderpad", "rivierdonderpad"] },

  /* vogels */
  { naam: "Uilen", w: ["uil", "uilen", "nachtroofvogel", "nachtroofvogels"], ids: ["steenuil", "kerkuil", "ransuil", "oehoe", "bosuil", "ruigpootuil"] },
  /* roofvogels in de gangbare betekenis: dagroofvogels. Uilen hebben een eigen groep. */
  { naam: "Roofvogels", w: ["roofvogel", "roofvogels", "dagroofvogel", "dagroofvogels"], ids: ["buizerd", "havik", "sperwer", "wespendief", "zwarte-wouw",
      "zeearend", "boomvalk", "slechtvalk", "torenvalk"] },
  { naam: "Valken", w: ["valk", "valken"], ids: ["slechtvalk", "boomvalk", "torenvalk"] },
  { naam: "Spechten", w: ["specht", "spechten"], ids: ["zwarte-specht", "groene-specht", "grote-bonte-specht", "kleine-bonte-specht", "draaihals"] },
  { naam: "Mezen", w: ["mees", "mezen"], ids: ["koolmees", "pimpelmees", "zwarte-mees", "glanskop"] },
  { naam: "Kraaiachtigen", w: ["kraai", "kraaien", "kraaiachtige", "kraaiachtigen"], ids: ["zwarte-kraai", "roek", "kauw", "raaf", "ekster"] },
  /* echte zwaluwen; de gierzwaluw is geen zwaluw, maar vind je via zijn naam */
  { naam: "Zwaluwen", w: ["zwaluw", "zwaluwen"], ids: ["boerenzwaluw", "huiszwaluw", "oeverzwaluw"] },
  { naam: "Eenden", w: ["eend", "eenden"], ids: ["eidereend", "brilduiker"] },
  { naam: "Ganzen", w: ["gans", "ganzen"], ids: ["grauwe-gans"] },
  { naam: "Eendachtigen", w: ["eendachtige", "eendachtigen"], ids: ["eidereend", "brilduiker", "grauwe-gans"] },
  { naam: "Weidevogels", w: ["weidevogel", "weidevogels"], ids: ["kievit", "grutto", "scholekster"] },
  { naam: "Steltlopers", w: ["steltloper", "steltlopers"], ids: ["kievit", "grutto", "scholekster"] },
  { naam: "Vliegenvangers", w: ["vliegenvangers"], ids: ["bonte-vliegenvanger", "grauwe-vliegenvanger", "kleine-vliegenvanger"] },
  { naam: "Kwikstaarten", w: ["kwikstaarten"], ids: ["grote-gele-kwikstaart", "witte-kwikstaart"] },
  { naam: "Roodstaarten", w: ["roodstaarten"], ids: ["gekraagde-roodstaart", "zwarte-roodstaart"] },
  { naam: "Boomkruipers", w: ["boomkruipers"], ids: ["boomkruiper", "kortsnavelboomkruiper"] },
  { naam: "Lijsters", w: ["lijster", "lijsters"], ids: ["merel"] },
  { naam: "Duiven", w: ["duif", "duiven"], ids: ["houtduif"] },
  { naam: "Hoenders", w: ["hoen", "hoender", "hoenders", "veldhoender", "veldhoenders"], ids: ["patrijs"] },   // update 47
  /* zangvogels = alle Passeriformes in het spel; kraaien horen daar ook bij */
  { naam: "Zangvogels", w: ["zangvogel", "zangvogels"], ids: ["huismus", "roek", "grote-gele-kwikstaart", "oeverzwaluw", "boerenzwaluw", "huiszwaluw",
      "tapuit", "spreeuw", "boomklever", "kauw", "zwarte-kraai", "witte-kwikstaart", "roodborsttapuit", "merel", "bonte-vliegenvanger", "boomkruiper",
      "kortsnavelboomkruiper", "ekster", "gekraagde-roodstaart", "glanskop", "grauwe-vliegenvanger", "kleine-vliegenvanger", "koolmees", "pimpelmees",
      "raaf", "zwarte-mees", "zwarte-roodstaart"] },

  /* vlinders */
  { naam: "Dagvlinders", w: ["dagvlinder", "dagvlinders"], ids: ["pimpernelblauwtje", "donker-pimpernelblauwtje", "grote-vos", "grote-weerschijnvlinder",
      "kleine-ijsvogelvlinder", "kleine-vos", "sleedoornpage", "iepenpage", "gentiaanblauwtje", "grote-vuurvlinder",
      "bruine-eikenpage", "kommavlinder", "veldparelmoervlinder", "spiegeldikkopje", "kleine-vuurvlinder", "groot-dikkopje", "geelsprietdikkopje",
      "bosparelmoervlinder"] },
  { naam: "Nachtvlinders", w: ["nachtvlinder", "nachtvlinders", "mot", "motten"], ids: ["teunisbloempijlstaart", "groot-avondrood"] },
  { naam: "Pijlstaarten", w: ["pijlstaarten"], ids: ["teunisbloempijlstaart", "groot-avondrood"] },
  { naam: "Blauwtjes", w: ["blauwtjes"], ids: ["pimpernelblauwtje", "donker-pimpernelblauwtje", "gentiaanblauwtje"] },

  /* libellen en kevers (update 14) */
  { naam: "Juffers", w: ["juffer", "juffers", "beekjuffer", "beekjuffers", "waterjuffer", "waterjuffers"], ids: ["bosbeekjuffer", "weidebeekjuffer"] },
  { naam: "Rombouten", w: ["rombout", "rombouten"], ids: ["rivierrombout", "beekrombout", "plasrombout", "gaffellibel"] },
  { naam: "Witsnuitlibellen", w: ["witsnuit", "witsnuitlibel", "witsnuitlibellen"], ids: ["gevlekte-witsnuitlibel", "sierlijke-witsnuitlibel", "noordse-witsnuitlibel", "oostelijke-witsnuitlibel"] },
  { naam: "Vliegende herten", w: ["vliegende herten", "hertkever", "hertkevers"], ids: ["vliegend-hert", "klein-vliegend-hert"] },
  /* update 139 + 142 */
  { naam: "Pages", w: ["page", "pages", "kleine page", "kleine pages"], ids: ["sleedoornpage", "iepenpage", "bruine-eikenpage"] },
  { naam: "Vuurvlinders", w: ["vuurvlinders"], ids: ["grote-vuurvlinder", "kleine-vuurvlinder"] },
  { naam: "Dikkopjes", w: ["dikkopje", "dikkopjes"], ids: ["kommavlinder", "spiegeldikkopje", "groot-dikkopje", "geelsprietdikkopje"] },
  { naam: "Parelmoervlinders", w: ["parelmoer", "parelmoervlinder", "parelmoervlinders"], ids: ["veldparelmoervlinder", "bosparelmoervlinder"] },
  { naam: "Glazenmakers", w: ["glazenmaker", "glazenmakers"], ids: ["groene-glazenmaker", "blauwe-glazenmaker"] },
  { naam: "Waterroofkevers", w: ["waterroofkever", "waterroofkevers", "waterkever", "waterkevers"], ids: ["gestreepte-waterroofkever", "gewone-geelgerande-waterroofkever"] }
];

/* Rij 301: bekende soorten die niet meespelen en ook niet in de bibliotheek staan (BIEB_NIET). Typt een speler zo'n naam, dan zegt
   het zoekveld dat de soort niet in het spel zit (nietInSpel in js/spel.js). Komt een soort alsnog in het spel, dan valt hij hier
   vanzelf af. */
const NIET_IN_SPEL = [
  "Holenduif", "Gele kwikstaart", "Turkse tortel", "Winterkoning", "Heggenmus", "Roodborst", "Zanglijster", "Grote lijster",
  "Koperwiek", "Tuinfluiter", "Zwartkop", "Grasmus", "Braamsluiper", "Tjiftjaf", "Fitis", "Fluiter", "Goudhaan",
  "Vuurgoudhaan", "Staartmees", "Wielewaal", "Gaai", "Bonte kraai", "Vink", "Groenling", "Putter", "Sijs", "Kneu",
  "Goudvink", "Appelvink", "Kruisbek", "Rietgors", "Graspieper", "Boompieper", "Waterpieper", "Oeverpieper",
  "Boomleeuwerik", "Strandleeuwerik", "Kuifleeuwerik", "Kleine karekiet", "Bosrietzanger", "Rietzanger", "Snor",
  "Sprinkhaanzanger", "Spotvogel", "Cetti's zanger", "Graszanger", "Baardman", "Blauwborst", "Beflijster", "Koekoek",
  "Ruigpootbuizerd", "Fuut", "Dodaars", "Geoorde fuut", "Kuifduiker", "Meerkoet", "Waterhoen", "Waterral", "Kwartelkoning",
  "Woudaap", "Koereiger", "Zwarte ibis", "Zwarte ooievaar", "Wilde eend", "Krakeend", "Slobeend", "Wintertaling",
  "Pijlstaart", "Smient", "Tafeleend", "Kuifeend", "Topper", "Krooneend", "Grote zaagbek", "Nonnetje", "Grote zee-eend",
  "Zwarte zee-eend", "IJseend", "Kolgans", "Toendrarietgans", "Taigarietgans", "Brandgans", "Rotgans", "Knobbelzwaan",
  "Zilverplevier", "Kleine plevier", "Watersnip", "Bokje", "Houtsnip", "Witgat", "Bosruiter", "Groenpootruiter",
  "Zwarte ruiter", "Kanoet", "Drieteenstrandloper", "Bonte strandloper", "Krombekstrandloper", "Kleine strandloper",
  "Paarse strandloper", "Steenloper", "Steltkluut", "Dwergmeeuw", "Drieteenmeeuw", "Grote jager", "Kleine jager",
  "Jan-van-gent", "Noordse stormvogel", "Alk", "Zeekoet", "Papegaaiduiker", "Roodkeelduiker", "Parelduiker", "Korhoen",
  "Klapekster", "Pestvogel", "IJsgors", "Sneeuwgors", "Ortolaan", "Europese kanarie", "Kleine barmsijs", "Grote barmsijs",
  "Zwarte rat"
];
