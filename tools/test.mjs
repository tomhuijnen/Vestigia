/* Vestigia – tests in een echte browser (fundament, 24 november 2026).
   Speelt de app zoals een speler: dagcasus, expert, oefenen, Vestiarium, menu en alle voorbeelden (?…=demo),
   op een telefoon (390 px) en een laptop, in licht en donker. Een test faalt bij een JavaScript-fout in de app,
   een foutmelding in de console of een controle die niet klopt.

   Gebruik:  node tools/test.mjs                 alle tests
             node tools/test.mjs dagcasus        alleen tests met ‘dagcasus’ in de naam
             node tools/test.mjs --beelden       ook schermafbeeldingen in test-uit/ (om zelf na te kijken)
             node tools/test.mjs --lijst         alleen de namen van de tests
             node tools/test.mjs --deel=1/3      alleen het eerste van drie delen (zo verdeelt GitHub de tests, update 229)
             node tools/test.mjs --webkit        alleen de kerntests (kern: true), op de telefoon, in WebKit: de motor van Safari en
                                                 van elke browser op de iPhone (rij 236). GitHub draait dit bij elke PR als ‘iPhone (WebKit)’.
   Nodig: Playwright (npm i -g playwright, en eenmalig npx playwright install chromium webkit).

   Veilig: de tests praten NOOIT met Supabase. Alle verzoeken naar supabase.co worden geblokkeerd, dus er komt niets
   in de echte database (geen spelers, geen uitslagen, geen meldingen in app_fouten). De app gedraagt zich dan zoals
   bij een speler zonder internet. De datum staat vast (VANDAAG hieronder), zodat de dagcasus elke keer dezelfde is.

   Een test toevoegen: zet een blok in TESTS onderaan. Elke test krijgt een verse browser met lege opslag.
     naam      korte naam (Nederlands, zonder spaties: met streepjes)
     url       wat er achter het adres komt, bijv. "?duel=demo"
     op        apparaten: ["telefoon", "laptop"] (standaard beide)
     thema     ["licht"] (standaard) of ["licht", "donker"]
     datum     andere vaste datum, bijv. "2026-12-12T10:00:00" (met +01:00 erachter als het uur ertoe doet)
     tijdzone  tijdzone van het toestel, bijv. "Asia/Tokyo" (standaard Europe/Amsterdam)
     speler    true = bekende speler (welkom en uitleg al gezien); standaard true
     kern      true = draait ook in WebKit (rij 236)
     offline   true = de service worker mag aan, en t.server(false) zet de webserver uit
     storing   true = de webserver mag foutpagina's geven (t.storing), zonder dat de test daarop faalt
     stappen   async (t) => { ... } met de hulpjes van t (zie maakHulp) */
import fs from "fs";
import http from "http";
import path from "path";
import { createRequire } from "module";
import { ROOT } from "./laad.mjs";

/* rij 236: in januari 2027, zodat de tests het nieuwe uiterlijk zien dat iedereen dan heeft (was 24 november 2026).
   Een test over het oude uiterlijk of over iets van vóór 1 januari zet zijn eigen datum. */
const VANDAAG = "2027-01-20T12:00:00";
const APPARATEN = {
  telefoon: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  laptop:   { viewport: { width: 1366, height: 850 }, deviceScaleFactor: 1 },
  liggend:  { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }   // update 94: telefoon dwars
};
const args = process.argv.slice(2), filter = args.find(a => !a.startsWith("--")) || "";
/* update 229: --deel=i/n draait elke n-de ronde (test × apparaat × thema), zodat n machines samen alles doen */
const DEEL = (args.find(a => a.startsWith("--deel=")) || "--deel=1/1").slice(7).split("/").map(Number);
if (!(DEEL.length === 2 && DEEL.every(Number.isInteger) && DEEL[0] >= 1 && DEEL[0] <= DEEL[1])){ console.error("--deel hoort als 1/3"); process.exit(1); }
const WEBKIT = args.includes("--webkit");
const BEELDEN = args.includes("--beelden"), UIT = path.join(ROOT, "test-uit");

/* ---------- Playwright vinden (zelfde manier als tools/avatarcontrast.mjs) ---------- */
const require = createRequire(import.meta.url);
let chromium, webkit, devices;
try { ({ chromium, webkit, devices } = require("playwright")); }
catch(e){ try { ({ chromium, webkit, devices } = require(path.join(process.env.NPM_GLOBAL || "/opt/npm-tools/node_modules", "playwright"))); }
  catch(e2){ console.error("Playwright ontbreekt: npm i -g playwright"); process.exit(1); } }

/* ---------- kleine webserver voor de map van de app ---------- */
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
let serverUit = false;                            // rij 236: ‘geen internet’ voor de offline-test
/* rij 304: storing (welke status, alleen de startpagina?), traag internet, en een nieuwe release op de server */
const GEEN = { status: 0, alleenStart: false, traag: 0, versie: "", config: "", kapot: "" };
let nabootsen = { ...GEEN };
function server(){
  return new Promise(klaar => {
    const s = http.createServer((q, r) => {
      if (serverUit){ q.socket.destroy(); return; }
      let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const { status, alleenStart, traag, versie, config, kapot } = nabootsen, stuur = (code, kop, inhoud) => setTimeout(() => { r.writeHead(code, kop); r.end(inhoud); }, traag);
      if (kapot && p === kapot) return stuur(503);
      if (status && (!alleenStart || p === "/index.html")) return stuur(status, { "content-type": "text/html" }, `<!doctype html><title>Foutpagina</title><h1 id="storing">${status}</h1>`);
      const f = path.join(ROOT, path.normalize(p));
      if (!f.startsWith(ROOT)){ r.writeHead(403); r.end(); return; }
      fs.readFile(f, (e, b) => {
        if (e) return stuur(404);
        if (versie && (p === "/index.html" || p === "/sw.js")) b = String(b).replace(/const VERSION = "vestigia-[^"]*";/, `const VERSION = "vestigia-${versie}";`).replace(/\?v=[\w-]+"/g, `?v=${versie}"`);   // zoals tools/versie.mjs
        if (config && p === "/config.js") b = String(b) + config;
        stuur(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }, b);
      });
    }).listen(0, "127.0.0.1", () => klaar(s));
  });
}

/* ---------- hulpjes die een test kan gebruiken ---------- */
class Fout extends Error {}
function maakHulp(page, info){
  const t = {
    page, info,
    /* de app zelf: S, BY_ID, KIESBAAR … zijn gewone variabelen in de pagina */
    app: (fn, arg) => page.evaluate(fn, arg),
    zie: async (sel, wat) => {
      try { await page.locator(sel).first().waitFor({ state: "visible", timeout: 5000 }); }
      catch(e){ throw new Fout(`${wat || sel} staat niet in beeld`); }
    },
    nietZie: async (sel, wat) => {
      if (await page.locator(sel).first().isVisible().catch(() => false)) throw new Fout(`${wat || sel} staat in beeld, maar hoort weg te zijn`);
    },
    klopt: (ok, tekst) => { if (!ok) throw new Fout(tekst); },
    klik: async sel => { await page.locator(sel).first().click({ timeout: 5000 }); await page.waitForTimeout(250); },
    /* tabbalk onderin: "rank" (Ranglijst), "spelen" of "dex" (Vestiarium) */
    tab: async naam => { await page.locator(`#tabbar [data-tab="${naam}"]`).click({ timeout: 5000 }); await page.waitForTimeout(400); },
    /* de speelkring boven ‘Spelen’: "dag", "oefen" of "spelersduel" */
    speelkring: async bel => {
      await page.locator('#tabbar [data-tab="spelen"]').click(); await page.waitForTimeout(400);
      await page.locator(`#kringBellen [data-bel="${bel}"]`).click(); await page.waitForTimeout(500);
    },
    wacht: ms => page.waitForTimeout(ms),
    server: aan => { serverUit = !aan; },
    storing: (status, alleenStart = false) => Object.assign(nabootsen, { status, alleenStart }),
    traag: ms => { nabootsen.traag = ms; },
    release: (versie, config, kapot = "") => Object.assign(nabootsen, { versie, config, kapot }),
    /* wacht tot de service worker de pagina bedient */
    swKlaar: async () => {
      for (let i = 0; i < 30; i++){
        if (await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !!(r && r.active && navigator.serviceWorker.controller)))) return page.waitForTimeout(500);
        await page.waitForTimeout(500);
      }
      throw new Fout("de service worker komt niet klaar");
    },
    /* speelde al vóór 23 december 2026 en heeft dus de Expert-knop (js/eerste.js); nieuwe spelers krijgen die na 5 dagcasussen */
    ervaren: async () => {
      await page.evaluate(() => { const st = store.get(); st.log = [{ t: Date.parse("2026-12-01T12:00:00Z"), m: "daily", d: 25, s: "das", k: 0, x: false, w: true, p: 1, c: 1 }].concat(st.log || []); store.set(st); render(); });
      await page.waitForTimeout(200);
    },
    /* een soort intypen en bevestigen, zoals een speler dat doet */
    gok: async naam => {
      await page.locator("#gInput").fill(naam);
      await page.locator("#gInput").press("Enter");
      await page.waitForTimeout(300);
    },
    doel: () => page.evaluate(() => BY_ID.get(S.target).n),
    /* een foute soort: kiesbaar, niet de gezochte en geen tweeling ervan (anders gaan alle waarnemingen open) */
    fout: (n = 0) => page.evaluate(n => KIESBAAR.filter(s => s.id !== S.target && !isTwin(s.id) && !S.guesses.includes(s.id))[n * 7].n, n),
    stand: () => page.evaluate(() => ({ mode: S.mode, status: S.status, revealed: S.revealed, guesses: S.guesses.length, expert: !!S.expert })),
    /* pop-ups van de wachtrij (Nieuw in Vestigia, medailles …) wegklikken, zodat ze een test niet blokkeren */
    sluitPopups: async () => {
      for (let i = 0; i < 6; i++){
        const knop = page.locator([".pop:not([hidden]) button.later", "#awardPop:not([hidden]) button", "#wachtPop:not([hidden]) button",
          "#tweelingPop:not([hidden]) #tweelingOk", "#medPop:not([hidden]) #medPopSluit"].join(", ")).filter({ visible: true }).first();
        if (!(await knop.count())) return;
        await knop.click().catch(() => {}); await page.waitForTimeout(300);
      }
    },
    beeld: async naam => {
      if (!BEELDEN) return;
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(UIT, `${info.naam}--${naam}--${info.apparaat}-${info.thema}.png`) });
    }
  };
  return t;
}

/* ---------- één test op één apparaat in één thema ---------- */
async function draai(browser, base, test, apparaat, thema){
  const ctx = await browser.newContext(Object.assign({ colorScheme: thema === "donker" ? "dark" : "light", locale: "nl-NL",
    timezoneId: test.tijdzone || "Europe/Amsterdam", serviceWorkers: test.offline ? "allow" : "block" }, APPARATEN[apparaat],
    WEBKIT ? { userAgent: devices["iPhone 15"].userAgent } : {}));
  if (test.offline) base = base.replace("127.0.0.1", "localhost");     // de app zet de service worker alleen aan op https of localhost
  /* nooit naar de echte database */
  await ctx.route(/supabase\.co/, r => r.abort("internetdisconnected"));
  /* met een service worker ziet Playwright niet elk verzoek: dan houdt de pagina ze zelf ook tegen */
  if (test.offline) await ctx.addInitScript(() => { const f = window.fetch; window.fetch = (u, o) => /supabase\.co/.test(String(u && u.url || u)) ? Promise.reject(new TypeError("geblokkeerd in de test")) : f(u, o); });
  const fouten = [];
  const page = await ctx.newPage();
  page.setDefaultTimeout(5000);                                // niets in deze app hoort langer dan 5 s te duren
  /* WebKit meldt een verzoek dat door herladen wordt afgebroken als JavaScript-fout; dat is geen fout van de app */
  page.on("pageerror", e => { if (WEBKIT && /supabase\.co\/.* due to access control checks/.test(e.message)) return; if (!(test.negeer && test.negeer.test(e.message))) fouten.push("JavaScript-fout: " + e.message); });
  /* een bestand van de app zelf dat ontbreekt (404), bijv. een vergeten script of plaatje */
  page.on("response", r => { if (!test.storing && r.status() >= 400 && r.url().startsWith(base)) fouten.push(`Ontbreekt (${r.status()}): ${r.url().slice(base.length)}`); });
  page.on("console", m => {
    if (m.type() !== "error") return;
    const tekst = m.text();
    if (/Failed to load resource|ERR_INTERNET_DISCONNECTED|supabase\.co/.test(tekst)) return;   // geblokkeerde database
    fouten.push("Console: " + tekst);
  });
  await page.clock.install({ time: new Date(test.datum || VANDAAG) });
  if (test.speler !== false) await page.addInitScript(() => {
    if (sessionStorage.getItem("test:klaar")) return;         // alleen bij de eerste keer laden, niet na herladen
    sessionStorage.setItem("test:klaar", "1");
    for (const k of ["vestigia:tutorial", "vestigia:nav-b", "vestigia:welcomeLater", "vestigia:welcomeLater:app", "vestigia:eerstegok"]) localStorage.setItem(k, "1");
  });
  /* in januari kent een bekende speler Vesti al; anders ligt zijn kennismaking (losse pop-up) over elke test heen */
  if (test.speler !== false && !test.datum) await page.addInitScript(() => {
    if (!sessionStorage.getItem("test:vesti")){ sessionStorage.setItem("test:vesti", "1"); localStorage.setItem("vestigia:nieuw:vesti", "1"); }
  });
  const info = { naam: test.naam, apparaat, thema };
  const t = maakHulp(page, info);
  let fout = null;
  try {
    await page.goto(base + "/" + (test.url || ""), { waitUntil: "load" });
    await page.waitForTimeout(1500);                           // openingsanimatie en wachtrij
    await t.sluitPopups();
    if (test.stappen) await test.stappen(t);
    await page.waitForTimeout(300);
  } catch(e){
    const regels = String(e && e.message || e).split("\n");
    fout = e instanceof Fout ? e.message : (regels.filter(r => /intercepts|waiting for|Timeout/.test(r)).slice(0, 3).join(" · ") || regels[0] || "onbekende fout");
    if (BEELDEN) await page.screenshot({ path: path.join(UIT, `${test.naam}--FOUT--${apparaat}-${thema}.png`) }).catch(() => {});
  }
  serverUit = false; nabootsen = { ...GEEN };
  await ctx.close();
  return [fout, ...fouten].filter(Boolean);
}

/* =====================================================================================================
   DE TESTS
   ===================================================================================================== */
const DEMO = ["apparaat", "boost", "dubbel", "duel", "dwaalgast", "kerst", "levels", "maand", "prestatie", "push", "veldweek", "vesti", "week"];
/* rij 188: het verhuisloket. De testserver is op twee adressen te bereiken (127.0.0.1 = oud, localhost = nieuw), elk met een eigen
   opslag, net als straks. De database is hier een klein geheugen met alleen de functies die het verhuizen nodig heeft. */
const VH = { id: "11111111-1111-4111-8111-111111111111", key: "a".repeat(64) }, VH2 = { id: "22222222-2222-4222-8222-222222222222", key: "b".repeat(64) }, VH3 = { id: "33333333-3333-4333-8333-333333333333", key: "c".repeat(64), name: "Iemandanders" };
async function verhuizing(t, stand, opties = {}){
  const poort = new URL(t.page.url()).port, oud = `http://127.0.0.1:${poort}/`, nieuw = `http://localhost:${poort}/`;
  /* prog: de voortgang per account; VH heet Testspeler, VH2 is een account zonder naam (of, met opties.naam2, een tweede naam) */
  const db = { prog: opties.prog || null, prog2: null, prog3: null, code: null, van: null, oudApparaat: null, weiger: false, aanroepen: [] }, ctx = t.page.context();
  await ctx.route(/\/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: `window.VESTIGIA_CONFIG = { supabaseUrl: "https://test.supabase.co", supabaseKey: "x",
    verhuizing: { stand: "${stand}", oud: ["127.0.0.1:${poort}"], terug: "${oud}", nieuw: "${nieuw}" } };` }));
  await ctx.route(/supabase\.co\/rest\/v1\/rpc\//, r => {
    const fn = r.request().url().split("/rpc/")[1], kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: kop });
    const p = r.request().postDataJSON() || {}, geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: kop, body: JSON.stringify(d) });
    db.aanroepen.push(fn);
    const vak = p.p_id === VH2.id ? "prog2" : p.p_id === VH3.id ? "prog3" : "prog";
    if (fn === "save_progress"){ if (db.weiger) return geef({ message: "vol" }, 500); db[vak] = p.p_progress; return geef(null); }
    if (fn === "get_progress") return geef(db[vak]);
    if (fn === "register_hidden") return geef([VH2]);
    if (fn === "submit_games") return geef(p.p_games.length);
    if (fn === "verhuis_samenvoegen"){ db.samen = p; return geef(opties.elders ? { ok: false, reden: "elders" } : { ok: true, spellen: 1, dagen: 0 }); }
    if (fn === "player_name") return geef(p.p_id === VH2.id ? "~0123456789ab" : p.p_id === VH.id ? "Testspeler" : "Iemandanders");
    if (fn === "koppel_maak"){ db.code = "K7M3QP"; db.van = p.p_id === VH2.id ? VH2 : VH; return geef({ code: db.code, seconden: 600 }); }
    if (fn === "koppel_gebruik"){ const ok = db.code && p.p_code === db.code; db.code = null; return geef(ok ? { ok: true, id: db.van.id, key: db.van.key } : { ok: false, reden: "onbekend" }); }
    if (fn === "verhuis_start"){ db.vraag = p.p_apparaat; return geef(null); }
    if (fn === "apparaat_meld") return geef({ apparaten: 1, app: false });
    if (fn === "verhuis_meld"){ const o = p.p_oud || db.vraag; db.vraag = null; if (o) db.oudApparaat = o; return geef({ ok: true, oud: !!o, app: !!o && !p.p_oud }); }
    if (fn === "verhuis_stand") return geef({ verhuisd: !!db.oudApparaat && p.p_apparaat === db.oudApparaat });
    return geef({ message: "niet nagebootst" }, 404);
  });
  /* een speler op het oude adres, met één gespeelde casus die alleen op dit apparaat staat */
  if (opties.speler !== false) await t.app(v => { localStorage.setItem("vestigia:codeBewaard", "1"); if (v.naam) localStorage.setItem("vestigia:player", JSON.stringify({ id: v.id, key: v.key, name: "Testspeler" }));
    const st = store.get(); st.dex = { das: { w: 1, seen: 1, f: "2026-12-01", b: 1, ks: [0] } };
    st.log = [{ t: Date.parse("2026-12-01T12:00:00Z"), m: "daily", d: 25, s: "das", k: 0, x: false, w: true, p: 1, c: 1 }]; store.set(st); }, { ...VH, naam: !opties.naamloos });
  return { oud, nieuw, db, ga: async u => { await t.page.goto(u, { waitUntil: "load" }); await t.wacht(2500); await t.sluitPopups(); } };
}
/* rij 65: een speler met twaalf gespeelde soorten: vier gemist, vier lang niet gezien, vier recent goed */
const HISTORIE = () => {
  const st = store.get(), nu = Date.now(), dag = 86400000;
  const ids = TARGETS.filter(t => oefenbaar(t.id) && !Array.from({ length: 8 }, (_, i) => daily(todayIndex() + i).id).includes(t.id)).slice(0, 12).map(t => t.id);
  st.dex = st.dex || {}; st.log = [];
  ids.forEach((id, i) => {
    const w = i >= 4, op = nu - (i >= 4 && i < 8 ? 40 : 3) * dag - i * 60000;
    st.dex[id] = { w: w ? 1 : 0, seen: 1, ks: [0] };
    st.log.push({ t: op, m: "free", d: null, s: id, k: 0, x: false, w, p: 1, c: 1 });
  });
  st.log.sort((a, b) => a.t - b.t); store.set(st);
};

/* een kleine server met twee spelers, elk met een eigen voortgang. Een koppelcode is hier altijd van speler B */
const SP = { A: { id: "11111111-1111-4111-8111-111111111111", key: "a".repeat(64), name: "Speler A" }, B: { id: "22222222-2222-4222-8222-222222222222", key: "b".repeat(64), name: "Speler B" },
  C: { id: "33333333-3333-4333-8333-333333333333", key: "c".repeat(64), name: "Speler C" } };
/* db.uit = spelers die elders zijn uitgelogd, db.verwijderd = die hun account verwijderden (allebei een Set met id's) */
async function tweeSpelers(t, opties = {}){
  const plaat = { w: 1, seen: 1, f: "2026-12-01", b: 1, ks: [0] };
  const db = { [SP.A.id]: { prog: null, dagen: [], spellen: [] }, [SP.B.id]: { prog: { v: 2, dexId: { egel: plaat } }, dagen: [], spellen: [] }, [SP.C.id]: { prog: { v: 2, dexId: { bever: plaat } }, dagen: [], spellen: [] }, codes: 0, weiger: false, uit: new Set(), verwijderd: new Set() };
  await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => {
    const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: kop, body: JSON.stringify(d) });
    if (r.request().method() === "OPTIONS") return geef({});
    const fn = r.request().url().split("/rpc/")[1], p = r.request().postDataJSON() || {}, wie = db[p.p_id];
    if (fn === "sleutel_ingetrokken") return geef(db.uit.has(p.p_id));
    if (fn === "account_is_verwijderd") return geef(db.verwijderd.has(p.p_id));
    if (wie && (db.uit.has(p.p_id) || db.verwijderd.has(p.p_id))) return geef({ code: "28000", message: "Onbekende speler" }, 403);
    if (fn === "koppel_gebruik"){ db.codes++; return geef(opties.verlopen || db.codes > 1 ? { ok: false, reden: "onbekend" } : { ok: true, id: SP.B.id, key: SP.B.key }); }
    if (fn === "player_name" && wie) return geef(Object.values(SP).find(x => x.id === p.p_id).name);
    if (fn === "get_progress") return geef(wie.prog);
    if (fn === "save_progress"){ if (db.weiger) return geef({ message: "vol" }, 500); wie.prog = p.p_progress; return geef(null); }
    if (fn === "submit_result"){ if (db.weiger) return geef({ message: "vol" }, 500); wie.dagen.push(p.p_day); return geef(5); }
    if (fn === "submit_games"){ if (db.weiger) return geef({ message: "vol" }, 500); wie.spellen.push(...p.p_games.map(g => g.s)); return geef(p.p_games.length); }
    if (fn === "apparaat_meld") return geef({ apparaten: 1, app: true });
    return geef({ message: "niet nagebootst" }, 404);
  });
  db.speelAls = (wie, dex) => t.app(([s, dex, plaat]) => { localStorage.setItem("vestigia:player", JSON.stringify(s)); localStorage.setItem("vestigia:codeBewaard", "1");
    const st = store.get(); st.dex = Object.fromEntries(dex.map(d => [d, plaat])); store.set(st); }, [wie, dex, plaat]);
  db.nu = () => t.app(() => ({ naam: (online.player() || {}).name, dex: Object.keys(store.get().dex || {}).sort().join(), eerder: (online.vorigeSpeler && online.vorigeSpeler() || {}).name }));
  return db;
}
const alsIphoneApp = t => t.page.addInitScript(() => {
  Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
  Object.defineProperty(navigator, "standalone", { get: () => true });
});
const TESTS = [
  { naam: "verhuizen-uit-verandert-niets", op: ["telefoon"], stappen: async t => {
      t.klopt(await t.app(() => $("verhuisBalk").hidden && !Verhuis.balk() && !Verhuis.basis() && APP_URL === location.origin + "/"), "de verhuizing is al te zien");
  } },
  { naam: "verhuizen-met-de-balk", kern: true, thema: ["licht", "donker"], stappen: async t => {
      const v = await verhuizing(t, "balk"); await v.ga(v.oud);
      await t.zie("#verhuisBalk", "de balk"); await t.zie("#gInput", "de casus onder de balk"); await t.beeld("1-balk");
      t.klopt(await t.app(n => appLink({ duel: "ABC234" }) === n + "?duel=ABC234", v.nieuw), "een deellink wijst nog naar het oude adres");
      const app = await t.app(() => Apparaat.nummer());
      await t.klik("#vhGo"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.wacht(3000);
      await t.zie("#apGo", "‘Speel verder’"); await t.beeld("2-welkom");
      t.klopt(!/verhuis|K7M3QP/.test(t.page.url()), "de code staat nog in de adresbalk");
      await t.klik("#apGo"); await t.wacht(2500);
      const r = await t.app(() => ({ naam: (online.player() || {}).name, log: (store.get().log || []).length, das: ((store.get().dex || {}).das || {}).w, app: Apparaat.nummer() }));
      t.klopt(r.naam === "Testspeler" && r.log === 1 && r.das === 1, "de voortgang kwam niet mee: " + JSON.stringify(r));
      t.klopt(v.db.oudApparaat === app && r.app !== app, "het oude apparaat is niet afgemeld"); await t.beeld("3-verhuisd");
      await v.ga(v.oud);
      t.klopt(/Je bent verhuisd/.test(await t.page.locator("#verhuisBalk").innerText()), "het oude adres weet niet dat je verhuisd bent"); await t.beeld("4-oud-na-verhuizen");
      t.klopt(await t.app(() => (store.get().log || []).length === 1 && !!online.player()), "op het oude adres is iets gewist");
  } },
  { naam: "verhuizen-niets-kwijt-bij-een-fout", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "balk"); v.db.weiger = true; await v.ga(v.oud);
      await t.klik("#vhGo"); await t.zie("#vhWeer", "‘Probeer opnieuw’"); await t.beeld("fout");
      t.klopt(t.page.url().startsWith(v.oud) && !v.db.aanroepen.includes("koppel_maak"), "zonder opgeslagen voortgang toch een code gemaakt");
      v.db.weiger = false; await t.klik("#vhWeer"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw));
  } },
  /* controle-agent 23 december: wie nooit een naam koos, telde als leeg en werd doorgestuurd zonder voortgang */
  { naam: "verhuizen-zonder-naam", kern: true, op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "balk", { naamloos: true }); await t.app(() => localStorage.setItem("vestigia:thema", "donker")); await v.ga(v.oud);
      t.klopt(t.page.url().startsWith(v.oud), "een speler zonder naam wordt doorgestuurd zonder zijn voortgang");
      await t.klik("#vhGo"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.klik("#apGo"); await t.wacht(2500);
      t.klopt(await t.app(() => (store.get().log || []).length === 1 && !!online.koppeling() && !online.player()), "de voortgang zonder naam kwam niet mee");
      t.klopt(await t.app(() => document.documentElement.classList.contains("donker") && localStorage.getItem("vestigia:thema") === "donker"), "je eigen keuze voor donker ging niet mee");
      await v.ga(v.oud); await t.zie("#vhBalkNog", "‘Niet gelukt?’"); await t.beeld("balk-daarna");
      await t.klik("#vhBalkNog"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw));
  } },
  /* … en wie op het nieuwe adres al een naam koos, liep vast. Nu komt de voortgang bij die naam */
  { naam: "verhuizen-zonder-naam-naar-naam", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "balk", { naamloos: true }); await v.ga(v.nieuw);
      await t.app(a => { localStorage.setItem("vestigia:player", JSON.stringify({ id: a.id, key: a.key, name: "Testspeler" })); localStorage.setItem("vestigia:codeBewaard", "1");
        const st = store.get(); st.dex = { otter: { w: 1, seen: 1, f: "2026-12-02", b: 1, ks: [0] } }; store.set(st); }, VH);
      await v.ga(v.oud); await t.klik("#vhGo"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.wacht(1500);
      await t.beeld("welkom"); await t.klik("#apGo"); await t.wacht(2500); await t.beeld("gelukt");
      const r = await t.app(() => ({ naam: (online.player() || {}).name, dex: Object.keys(store.get().dex).sort().join(), open: !$("appPop").hidden }));
      t.klopt(r.naam === "Testspeler" && r.dex === "das,otter" && !r.open, "niet samengevoegd: " + JSON.stringify(r));
      t.klopt(v.db.samen && v.db.samen.p_id === VH.id && v.db.samen.p_van === VH2.id && v.db.prog.dexId.das, "de server voegde niet samen");
      await v.ga(v.oud); t.klopt(/Je bent verhuisd/.test(await t.page.locator("#verhuisBalk").innerText()), "het oude adres weet niet dat je verhuisd bent");
  } },
  { naam: "verhuizen-zonder-naam-maar-een-keer", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "balk", { naamloos: true, elders: true }); await v.ga(v.nieuw);
      await t.app(a => localStorage.setItem("vestigia:player", JSON.stringify({ id: a.id, key: a.key, name: "Testspeler" })), VH);
      await v.ga(v.oud); await t.klik("#vhGo"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.wacht(1500); await t.klik("#apGo"); await t.wacht(1200);
      t.klopt(/hoort al bij een andere speler/.test(await t.page.locator("#apMsg").innerText()) && !(await t.app(() => (store.get().dex || {}).das)), "voortgang zonder naam is naar een tweede speler te kopiëren");
  } },
  /* op het nieuwe adres speelt al iemand anders: eerst vragen, met de namen */
  { naam: "verhuizen-andere-speler", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const v = await verhuizing(t, "balk"); await v.ga(v.nieuw);
      await t.app(p => { localStorage.setItem("vestigia:player", JSON.stringify(p)); const st = store.get(); st.dex = { otter: { w: 1, seen: 1, f: "2026-12-02", b: 1, ks: [0] } }; store.set(st); }, VH3);
      await v.ga(v.oud); const app = await t.app(() => Apparaat.nummer()); await t.klik("#vhGo"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.wacht(1500); await t.klik("#apGo");
      await t.zie("#vhDaar", "de vraag als wie je verder speelt"); await t.beeld("keuze"); const ja = t.info.thema === "licht";
      await t.klik(ja ? "#vhDaar" : "#vhHier"); if (ja) await t.page.waitForFunction(() => typeof online !== "undefined" && (online.player() || {}).name === "Testspeler"); await t.wacht(3500);
      const r = await t.app(() => ({ naam: online.player().name, dex: Object.keys(store.get().dex).join(), klaar: $("appPop").hidden && !Verhuis.aankomst() }));
      t.klopt(r.klaar && r.naam === (ja ? "Testspeler" : "Iemandanders") && r.dex === (ja ? "das" : "otter"), "de keuze klopt niet of de spelers zijn gemengd: " + JSON.stringify(r));
      if (ja) t.klopt(!v.db.prog.dexId.otter && v.db.prog3.dexId.otter && !v.db.prog3.dexId.das && v.db.oudApparaat === app, "op de server zijn de spelers gemengd, of het oude apparaat is niet afgemeld");
  } },
  /* wie het nieuwe adres zelf opent, begint leeg: eerst de weg naar je voortgang */
  { naam: "verhuizen-nieuw-adres-leeg", kern: true, speler: false, thema: ["licht", "donker"], stappen: async t => {
      const v = await verhuizing(t, "balk"); await t.app(() => localStorage.setItem("vestigia:tutorial", "1"));
      await t.page.goto(v.nieuw, { waitUntil: "load" }); await t.zie("#eerstOud", "‘Ja, haal alles op’"); await t.beeld("1-vraag");
      await t.klik("#eerstOud"); await t.page.waitForURL(u => u.href.startsWith(v.oud)); await t.zie("#verhuisLoket #vhGo2", "‘Verhuis mee’ op het oude adres"); await t.beeld("2-oud-adres");
      await t.klik("#vhGo2"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); t.klopt(!/haal/.test(t.page.url()), "?haal blijft in het adres staan");
      await t.klik("#apGo"); await t.wacht(2500); t.klopt((await t.app(() => (online.player() || {}).name)) === "Testspeler", "de voortgang kwam niet mee");
      /* in deze browser is op het oude adres nooit gespeeld (iPhone: alleen in de app): niet heen en weer sturen */
      await t.page.goto(v.oud, { waitUntil: "load" }); await t.app(() => localStorage.clear()); await t.page.goto(v.oud + "?haal=1", { waitUntil: "load" }); await t.wacht(1500);
      t.klopt(t.page.url().startsWith(v.oud) && /Hier staat geen voortgang/.test(await t.page.locator("#verhuisLoket").innerText()), "geen uitleg als er op het oude adres niets staat"); await t.beeld("3-niets");
  } },
  { naam: "verhuizen-weggeklikt", op: ["telefoon"], speler: false, stappen: async t => {
      const v = await verhuizing(t, "balk"); await t.app(() => localStorage.setItem("vestigia:tutorial", "1"));
      await t.page.goto(v.oud, { waitUntil: "load" }); await t.wacht(2500); await t.sluitPopups(); await t.klik("#vhGo"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.zie("#apGo", "‘Speel verder’"); await t.wacht(300);
      await t.klik("#apX"); await t.zie("#eerstOud", "de vraag na het sluiten");
      await t.page.goto(v.nieuw, { waitUntil: "load" }); await t.zie("#eerstOud", "de vraag bij de volgende keer openen");
      await t.klik("#eerstNieuw"); await t.zie(".uitleg", "de uitleg voor wie toch nieuw is");
  } },
  /* zonder naam gespeeld op een verborgen account, dan verder als een speler: de server verhuist de spellen */
  { naam: "koppelen-zonder-naam-naar-speler", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "balk", { speler: false }); await v.ga(v.nieuw); v.db.code = "K7M3QP"; v.db.van = VH; v.db.prog = { v: 2, dexId: { das: { w: 1, seen: 1, f: "2026-12-01", b: 1, ks: [0] } }, dex: {}, log: [] };
      await t.app(k => { localStorage.setItem("vestigia:sync", JSON.stringify(k)); const st = store.get(); st.dex = { otter: { w: 1, seen: 1, f: "2026-12-02", b: 1, ks: [0] } }; store.set(st); }, VH2);
      await t.app(() => Apparaat.invoer()); await t.page.fill("#apIn", "K7M3QP"); await t.klik("#apGo"); await t.wacht(2500);
      t.klopt(v.db.samen && v.db.samen.p_id === VH.id && v.db.samen.p_van === VH2.id, "de server verhuisde de spellen zonder naam niet");
      t.klopt(await t.app(() => online.player().name === "Testspeler" && Object.keys(store.get().dex).sort().join() === "das,otter" && !online.koppeling()), "de voortgang is niet samengevoegd");
  } },
  { naam: "verhuizen-niet-midden-in-een-duel", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "balk"); await v.ga(v.oud);
      await t.app(() => { const d = { id: "d1", tegen: "Dasje", status: "bezig", expert: false, mijn: [], rondes: [{ s: "das", k: 0 }, { s: "otter", k: 0 }, { s: "bever", k: 0 }] };
        localStorage.setItem("vestigia:duellijst", JSON.stringify([d])); localStorage.setItem("vestigia:duels", JSON.stringify({ d1: { r: 0, t0: Date.now(), klaar: 0, g: { s: "das", guesses: ["otter"], revealed: 2, status: "playing" } } })); });
      await t.klik("#vhGo"); await t.zie("#vhDuel", "‘Naar je duel’"); await t.beeld("eerst-het-duel"); t.klopt(!v.db.code, "er is toch een code gemaakt");
      /* gespeeld maar nog niet verstuurd: dan ook niet vertrekken (de nagebootste server kent duel_ronde niet en geeft hier 503) */
      await t.page.context().route(/rpc\/duel_ronde/, r => r.fulfill({ status: 503, headers: { "access-control-allow-origin": "*" }, body: "{}" }));
      await t.app(() => { localStorage.setItem("vestigia:duels", JSON.stringify({ d1: { r: 0, t0: Date.now(), klaar: 1, g: { s: "das", guesses: [], revealed: 1, status: "won" }, stuur: [{ r: 0, won: true, tries: 1, clues: 1, ms: 5000 }] } })); Apparaat.sluit(); });
      await t.klik("#vhGo"); await t.zie("#vhWeer", "‘Probeer opnieuw’ bij een niet verstuurde duelcasus"); t.klopt(!v.db.code, "er is een code gemaakt terwijl een duelcasus nog niet verstuurd was");
  } },
  /* in het loket kun je niets meer afmaken: een halve casus reist dan mee */
  { naam: "verhuizen-loket-halve-casus-mee", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "loket"); await t.gok(await t.fout()); await t.gok(await t.fout(1));
      await t.app(() => localStorage.setItem("vestigia:duels", JSON.stringify({ d1: { r: 1, t0: 5, klaar: 1, g: { s: "das", guesses: ["otter"], revealed: 2, status: "playing" } } })));
      await v.ga(v.oud); await t.klik("#vhGo2"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.klik("#apGo"); await t.wacht(2500);
      const s = await t.stand(), d = await t.app(() => JSON.parse(localStorage.getItem("vestigia:duels") || "{}"));
      t.klopt(s.guesses === 2 && s.revealed >= 3, "de halve dagcasus begon opnieuw: " + JSON.stringify(s));
      t.klopt(d.d1 && d.d1.t0 === 5 && d.d1.g.guesses.length === 1, "de halve duelcasus begon opnieuw: " + JSON.stringify(d));
      t.klopt(!v.db.prog.verhuis, "de halve casus blijft bij de voortgang op de server staan");
      /* nog eens verhuizen terwijl je hier al speelt: een derde gok op het oude adres gaat ook mee */
      await v.ga(v.oud); await t.app(() => { const st = store.get(), k = Object.keys(st.games).find(x => st.games[x].status === "playing"); st.games[k].guesses.push(KIESBAAR.find(s => s.id !== st.games[k].target && !st.games[k].guesses.includes(s.id)).id); store.set(st); });
      await t.klik("#vhGo2"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.klik("#apGo"); await t.wacht(2500);
      t.klopt((await t.stand()).guesses === 3, "bij een tweede keer verhuizen begon de halve dagcasus opnieuw");
  } },
  /* gaat het nieuwe adres in een ander venster open (geïnstalleerde app), dan blijft hier een uitweg staan */
  { naam: "verhuizen-loket-nieuwe-link", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "loket"); await v.ga(v.oud);
      await t.page.context().route(u => u.href.startsWith(v.nieuw), r => r.request().isNavigationRequest() ? r.abort("aborted") : r.fallback());
      await t.klik("#vhGo2"); await t.zie("#vhOpnieuw", "‘Maak een nieuwe link’"); await t.beeld("link"); v.db.code = null;
      await t.klik("#vhOpnieuw"); await t.wacht(800); t.klopt(v.db.code, "er kwam geen nieuwe code");
      v.db.oudApparaat = await t.app(() => Apparaat.nummer()); await t.app(() => { document.dispatchEvent(new Event("visibilitychange")); }); await t.wacht(800);
      t.klopt(/Je speelt nu op/.test(await t.page.locator("#vhBody").innerText()), "het loket ziet niet dat je verhuisd bent");
  } },
  /* speelde je intussen verder op het nieuwe adres, dan mag het oude apparaat dat niet overschrijven */
  { naam: "verhuizen-overschrijft-niets-nieuwers", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "balk", { prog: { v: 2, dexId: { otter: { w: 1, seen: 1, f: "2026-12-02", b: 1, ks: [0] } }, dex: {}, log: [] } });
      await v.ga(v.oud); await t.klik("#vhGo"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw));
      t.klopt(v.db.prog.dexId.das && v.db.prog.dexId.otter, "de server mist een plaat: " + Object.keys(v.db.prog.dexId));
  } },
  { naam: "verhuizen-niet-midden-in-de-dagcasus", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "balk"); await v.ga(v.oud); await t.gok(await t.fout());
      await t.klik("#vhGo"); await t.zie("#vhCasus", "‘Naar de dagcasus’"); await t.beeld("eerst-de-casus");
      t.klopt(!v.db.code, "er is toch een code gemaakt"); await t.klik("#vhCasus"); await t.nietZie("#appPop", "het venster");
  } },
  { naam: "verhuizen-alleen-nog-het-loket", kern: true, thema: ["licht", "donker"], stappen: async t => {
      const v = await verhuizing(t, "loket"); await v.ga(v.oud + "?duel=ABC234");
      await t.zie("#verhuisLoket #vhGo2", "de knop in het loket"); await t.beeld("loket");
      await t.klik("#vhGo2"); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.zie("#apGo", "‘Speel verder’");
      t.klopt(await t.app(() => /ABC234/.test(localStorage.getItem("vestigia:duel-link") || "")), "het duel uit de link ging niet mee");
  } },
  /* rij 190: staat op het oude adres alleen nog de sleutel van een vorige speler, dan niet doorsturen: anders kan die er nooit meer bij */
  { naam: "verhuizen-vorige-speler", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const v = await verhuizing(t, "loket"), LS = JSON.stringify([{ id: VH3.id, key: VH3.key, name: "Iemandanders" }]); await t.app(l => localStorage.setItem("vestigia:vorigeSpelers", l), LS);
      await v.ga(v.oud); await t.zie("#verhuisLoket [data-terug]", "de vorige speler in het loket"); await t.beeld("1-met-speler");
      await t.app(l => { localStorage.clear(); localStorage.setItem("vestigia:vorigeSpelers", l); }, LS);
      await v.ga(v.oud); t.klopt(t.page.url().startsWith(v.oud), "doorgestuurd terwijl hier nog een vorige speler staat"); await t.zie("#verhuisLoket [data-terug]", "de vorige speler als enige"); await t.beeld("2-alleen-vorige");
      await t.klik("#verhuisLoket [data-terug]"); await t.page.waitForFunction(() => (online.player() || {}).name === "Iemandanders"); await t.wacht(500); await t.zie("#verhuisLoket #vhGo2", "‘Verhuis mee’ voor die speler"); t.klopt(/Hoi Iemandanders/.test(await t.page.textContent("#vhBody")), "het loket kent de speler niet");
  } },
  { naam: "verhuizen-nieuwe-speler-gaat-door", op: ["telefoon"], speler: false, stappen: async t => {
      const v = await verhuizing(t, "balk", { speler: false }); await t.app(() => localStorage.clear());
      await t.page.goto(v.oud + "?van=Dasje&league=DAS-7K2", { waitUntil: "load" }).catch(() => {}); await t.page.waitForURL(u => u.href.startsWith(v.nieuw)); await t.wacht(1500);
      t.klopt(await t.app(() => /Dasje/.test(localStorage.getItem("vestigia:van") || "")), "de uitnodiging ging niet mee");
  } },
  { naam: "verhuizen-verlopen-link", op: ["telefoon"], stappen: async t => {
      const v = await verhuizing(t, "balk"); await v.ga(v.nieuw + "#verhuis=ABC234.22222222-2222-4222-8222-222222222222");
      await t.klik("#apGo"); await t.wacht(800);
      await t.zie(`#appPop a[href="${v.oud}"]`, "‘Naar het oude adres’ bij een verlopen link"); await t.beeld("verlopen");
      t.klopt(await t.app(() => !Verhuis.aankomst()), "het nieuwe adres blijft in de verhuisstand");
  } },
  /* de app op het iPhone-beginscherm: niet vanzelf vertrekken (los venstertje met eigen geheugen), maar een link voor Safari */
  { naam: "verhuizen-iphone-app", op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const v = await verhuizing(t, "balk");
      await t.page.addInitScript(() => { Object.defineProperty(navigator, "standalone", { get: () => location.hostname === "127.0.0.1" }); Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1" });
        Object.defineProperty(navigator, "clipboard", { get: () => ({ writeText: async x => { window.__kopie = x; } }) }); });
      await v.ga(v.oud); await t.klik("#vhGo"); await t.zie("#vhKopie", "‘Kopieer mijn link’"); await t.klik("#vhKopie"); await t.beeld("stappen");
      const link = await t.app(() => window.__kopie);
      t.klopt(t.page.url().startsWith(v.oud) && /#verhuis=K7M3QP\.[0-9a-f-]{36}\.app$/.test(link), "link: " + link);
      t.klopt(v.db.vraag, "de server weet niet welke app om een code vroeg");
      if (t.info.thema === "donker"){                                       // de code overgetypt in plaats van de link
        await v.ga(v.nieuw); await t.app(() => Apparaat.invoer()); await t.page.locator("#apIn").fill("K7M3QP");
      } else await v.ga(link);
      await t.klik("#apGo"); await t.wacht(3000);
      await t.zie(".apstappen.ios", "de uitleg voor het beginscherm na het verhuizen"); await t.beeld("daarna-beginscherm");
      t.klopt(v.db.oudApparaat, "de oude app is niet afgemeld");
  } },
  /* rij 65: ‘Vandaag herhalen’ en het maanddoel (vanaf 1 februari 2027, nieuw uiterlijk) */
  { naam: "herhaalset-spelen", url: "?uiterlijk=nieuw", datum: "2027-02-10T12:00:00", op: ["telefoon", "laptop"], thema: ["licht", "donker"], stappen: async t => {
      await t.app(HISTORIE); await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
      await t.zie("#herhaalKaart", "de kaart ‘Vandaag herhalen’");
      let h = await t.app(() => store.get().herhaal);
      t.klopt(h && h.s.length === 3 && new Set(h.s.map(x => x[0])).size === 3, `geen set van drie (${JSON.stringify(h)})`);
      t.klopt(["fout", "lang"].every(r => h.s.some(x => x[1] === r)), `niet uit elke groep (${h.s.map(x => x[1])})`);
      const namen = await t.app(ids => { const tekst = $("herhaalKaart").textContent.toLowerCase(); return ids.filter(id => tekst.includes(BY_ID.get(id).n.toLowerCase())); }, h.s.map(x => x[0]));
      t.klopt(!namen.length, "de kaart noemt vooraf een soort: " + namen);
      await t.beeld("kaart");
      for (let i = 0; i < 3; i++){
        if (i === 0) await t.klik("#hhStart");
        const s = await t.app(() => ({ id: S.target, reden: S.herhaal, open: store.get().oefen }));
        t.klopt(h.s.some(x => x[0] === s.id && x[1] === s.reden) && s.open.herhaal === s.reden, `casus ${i + 1} hoort niet bij de set`);
        if (i === 0){     // herladen midden in de casus: hij blijft bij de set horen
          await t.page.reload(); await t.wacht(800); await t.sluitPopups(); await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
          t.klopt(await t.app(() => S.herhaal) === s.reden, "na herladen is de casus zijn plek in de set kwijt");
        }
        if (i === 1) await t.app(() => geefOp()); else await t.gok(await t.doel());
        await t.wacht(300); await t.sluitPopups();
        await t.zie("#resultCard .hh-reden", "‘Waarom deze soort?’");
        h = await t.app(() => store.get().herhaal);
        t.klopt(Object.keys(h.uit).length === i + 1, `teller na casus ${i + 1}: ${JSON.stringify(h.uit)}`);
        if (i < 2){
          const knop = t.page.locator("#nieuwBoven, #ubNieuw").filter({ visible: true }).first();
          try { await knop.click({ timeout: 5000 }); }
          catch(e){ await t.beeld("vast"); t.klopt(false, `knop ‘Volgende’ na casus ${i + 1}: ` + await t.app(() => JSON.stringify([...document.querySelectorAll("#nieuwBoven, #ubNieuw, .pop:not([hidden]), [id$=Pop]:not([hidden])")].map(x => [x.id, x.offsetParent !== null, x.textContent.slice(0, 40)])))); }
          await t.wacht(300); await t.sluitPopups();
        }
      }
      await t.speelkring("dag"); await t.sluitPopups(); await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
      t.klopt(await t.app(() => Herhaal.nog() === 0), "na drie casussen staat er nog iets open");
      await t.zie("#herhaalKaart", "de kaart ‘Klaar met herhalen’");
      t.klopt(await t.app(() => $("herhaalKaart").textContent.includes("Klaar met herhalen") && !$("hhStart") && !!$("spStart")), "de kaart na de set klopt niet");
      await t.app(() => { online.account = () => ({ id: "test", key: "x" }); online.enabled = true;
        online.rpc = async n => n === "maanddoel" ? { aan: true, maand: "2027-02-01", soort: "niveau", doel: 6, stand: 2, gehaald: false, eikels: 50 } : null;
        return Herhaal.haal(); });
      await t.wacht(300); await t.zie(".hh-doel", "het maanddoel onder ‘Klaar met herhalen’"); await t.beeld("klaar");
      await t.app(() => { online.account = () => null; online.enabled = false; });
      await t.klik("#spStart"); await t.wacht(300);
      t.klopt(await t.app(() => S.mode === "free" && !S.herhaal && S.status === "playing" && !Spelen.kiest()), "vrij oefenen start niet na de set");
  } },
  { naam: "herhaalset-na-dagcasus", url: "?uiterlijk=nieuw", datum: "2027-02-10T12:00:00", stappen: async t => {
      await t.app(HISTORIE); await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      await t.gok(await t.doel()); await t.wacht(300); await t.sluitPopups();
      await t.zie("#vdOefen", "de knop in de uitslag");
      t.klopt(await t.app(() => $("vdOefen").textContent.includes("Vandaag herhalen") && !!$("ubHerhaal")), "geen ‘Vandaag herhalen’ na de dagcasus");
      await t.klik("#vdOefen"); await t.zie("#herhaalKaart", "de herhaalkaart");
  } },
  { naam: "herhaalset-met-open-oefencasus", url: "?uiterlijk=nieuw", datum: "2027-02-10T12:00:00", op: ["telefoon"], stappen: async t => {
      await t.app(HISTORIE); await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      await t.app(() => { startFree({ g: null, nieuw: false }); Spelen.kiesEerst(null, true); }); await t.wacht(300);
      await t.zie("#herhaalKaart", "de herhaalkaart");
      t.klopt(await t.app(() => $("hhStart").textContent.includes("Naar je oefencasus") && $("herhaalKaart").textContent.includes("nog een oefencasus openstaan")), "de kaart zegt niet dat er nog een oefencasus openstaat");
      const doel = await t.app(() => store.get().oefen.target);
      await t.beeld("open-casus");
      await t.klik("#hhStart"); t.klopt(await t.app(() => !S.herhaal && S.target) === doel, "de knop opent niet de openstaande casus");
  } },
  { naam: "herhaalset-doel-vast-bij-openen", url: "?uiterlijk=nieuw", datum: "2027-02-10T12:00:00", op: ["telefoon"], stappen: async t => {
      await t.app(HISTORIE); await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      const n = await t.app(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), echt = Date.now; let n = 0;
        online.account = () => ({ id: "test", key: "x" }); online.enabled = true;
        online.rpc = async f => { if (f === "maanddoel"){ n++; return { aan: true, maand: "2027-02-01", soort: "niveau", doel: 6, stand: 0, gehaald: false, eikels: 50 }; } return null; };
        const seintje = () => document.dispatchEvent(new Event("visibilitychange"));
        Date.now = () => echt() + 120000; seintje(); await w(100); const eerst = n;
        Date.now = () => echt() + 300000; seintje(); await w(100); Date.now = echt;
        return [eerst, n, !!Herhaal.doelNu()]; });
      t.klopt(n[0] === 1 && n[1] === 1 && n[2], `het doel ligt niet (precies één keer) vast bij terugkomst: ${n}`);
  } },
  { naam: "herhaalset-terug-naar-dagcasus", url: "?uiterlijk=nieuw", datum: "2027-02-10T12:00:00", stappen: async t => {
      await t.app(HISTORIE); await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      for (const af of [false, true]){        // de dagcasus staat nog open, en daarna: al gespeeld
        if (af){ await t.gok(await t.doel()); await t.wacht(300); await t.sluitPopups(); }
        await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups(); await t.zie("#herhaalKaart", "de herhaalkaart");
        await t.speelkring("dag"); await t.wacht(400); await t.sluitPopups();
        await t.nietZie("#herhaalKaart", "de herhaalkaart na ‘Dagcasus’");
        t.klopt(await t.app(() => !Spelen.kiest() && S.mode === "daily" && $("oefenKader").hidden), "Spelen › Dagcasus blijft op het oefenscherm");
        if (!af) t.klopt(await t.app(() => S._s != null), "de speeltijd van de dagcasus loopt niet door");
      }
  } },
  { naam: "herhaalset-pas-vanaf-februari", url: "?uiterlijk=nieuw", datum: "2027-01-31T12:00:00", op: ["telefoon"], stappen: async t => {
      await t.app(HISTORIE); await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
      await t.nietZie("#herhaalKaart", "de herhaalkaart vóór 1 februari");
  } },
  { naam: "herhaalset-twee-apparaten-en-maanddoel", url: "?uiterlijk=nieuw", datum: "2027-02-10T12:00:00", op: ["telefoon"], stappen: async t => {
      await t.app(HISTORIE); await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      const fout = await t.app(() => {
        const a = { d: 96, t: 1, s: [["das", "fout"], ["vos", "lang"], ["egel", "bijna"]], uit: {} }, b = Object.assign({}, a, { t: 2, uit: { das: 1 } });
        if (Herhaal.samen(a, b).uit.das !== 1) return "uitslag van het andere apparaat kwijt";
        if (Herhaal.samen(b, Object.assign({}, a, { d: 95, uit: { vos: 1, das: 1 } })).d !== 96) return "een oudere set wint";
        if (Herhaal.samen(a, { d: 99 }) !== a) return "kapotte gegevens overgenomen";
        Herhaal.nog();
        return progressData(store.get(), true).herhaal ? "" : "de set gaat niet mee in de voortgang";
      });
      t.klopt(!fout, fout);
      /* zonder server geen doel; met antwoord van de server wel */
      await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
      await t.nietZie(".hh-doel", "een maanddoel zonder server");
      await t.app(() => { online.account = () => ({ id: "test", key: "x" }); online.enabled = true;
        online.rpc = async n => n === "maanddoel" ? { aan: true, maand: "2027-02-01", soort: "gemist", doel: 4, stand: 1, gehaald: false, eikels: 50 } : null;
        return Herhaal.haal(); });
      await t.wacht(300);
      await t.zie(".hh-doel", "het maanddoel");
      t.klopt(await t.app(() => $("herhaalKaart").textContent.includes("4 soorten goed die je eerder miste") && $("herhaalKaart").textContent.includes("1 van 4")), "tekst of teller van het maanddoel klopt niet");
      await t.beeld("maanddoel");
  } },

  /* rij 65 stap 2: de Vitrine (tweede tabblad van het Vestiarium) */
  { naam: "vitrine-voorbeeld", url: "?uiterlijk=nieuw&vitrine=demo", datum: "2027-02-10T12:00:00", op: ["telefoon", "laptop"], thema: ["licht", "donker"], stappen: async t => {
      await t.tab("dex"); await t.sluitPopups();
      await t.zie("#vtTabs", "de tabbladen"); await t.zie("#dexGrid", "de platen (standaard)"); await t.nietZie("#vitrine", "de Vitrine zonder erop te tikken");
      await t.nietZie("#trofRij", "het oude trofeeënblok"); await t.nietZie("#nwSnel", "‘Spring naar’");
      await t.beeld("platen");
      await t.klik('#vtTabs [data-tab="vitrine"]');
      for (const p of ["trof", "med", "prest", "meester", "dwaal", "week", "maand"]) await t.zie("#vt-" + p, "plank " + p);
      await t.nietZie("#dexGrid", "de platen in de Vitrine");
      const r = await t.app(() => ({ kop: $("vt-bijna-h").textContent, n: document.querySelectorAll(".vt-bijna li").length, doe: [...document.querySelectorAll(".vt-bijna button")].map(b => b.dataset.doe).join(" "),
        breed: document.documentElement.scrollWidth - innerWidth, mijl: /mijlpa/i.test($("vitrine").textContent) }));
      t.klopt(r.kop === "Bijna behaald" && r.n === 3 && !/reeks|podium|winst|duel|uitnod/.test(r.doe), "‘Bijna behaald’ klopt niet: " + JSON.stringify(r));
      t.klopt(r.breed <= 0, `de pagina schuift ${r.breed} px opzij`); t.klopt(!r.mijl, "het woord mijlpaal staat nog in de Vitrine");
      await t.beeld("vitrine");
      await t.app(() => $("vt-meester").scrollIntoView()); await t.beeld("vitrine-onder");
      await t.klik('.vt-ding [data-doe="gast:lynx"]'); await t.zie("#vtInfo", "uitleg over de dwaalgast");
      await t.klik('.vt-ding [data-doe^="med:"]'); await t.zie("#medPop", "de medaille groot"); await t.klik("#medPopSluit");
      await t.klik("#vt-prest .vt-alles"); await t.zie("#vtLijstH", "de lijst met alle prestaties"); await t.zie(".vt-cat .vt-een", "het label ‘eenmalig’"); await t.beeld("lijst");
      await t.klik(".vt-terug"); await t.zie("#vt-trof", "de Vitrine na ‘terug’");
      await t.klik('.vt-ding [data-doe="groep:R"]'); await t.zie("#dexGrid", "de platen na een tik op een trofee");
      t.klopt(await t.app(() => dexFilter === "R"), "de platen staan niet op de diergroep van de trofee");
  } },
  { naam: "vitrine-nieuwe-speler", url: "?uiterlijk=nieuw&vitrine=demo&leeg=1", datum: "2027-02-10T12:00:00", op: ["telefoon"], stappen: async t => {
      await t.tab("dex"); await t.sluitPopups(); await t.klik('#vtTabs [data-tab="vitrine"]');
      t.klopt(await t.app(() => $("vt-bijna-h").textContent === "Je eerste doelen" && !$("vt-dwaal") && !$("vt-meester") && !$("vt-week") && !$("vt-maand")), "een nieuwe speler ziet te veel of geen eerste doelen");
      await t.beeld("nieuw");
  } },
  { naam: "vitrine-uitleg-een-keer", url: "?uiterlijk=nieuw", datum: "2027-01-08T12:00:00", op: ["telefoon"], stappen: async t => {
      await t.app(HISTORIE); await t.app(() => { const st = store.get(); st.log.push({ t: Date.parse("2026-12-10T12:00:00Z"), m: "daily", d: 34, s: st.log[0].s, k: 0, x: false, w: true, p: 1, c: 1 }); store.set(st);
        for (const k of ["wrapped-gezien", "nieuw:dexweergave", "nieuw:leerwinst2027"]) localStorage.setItem("vestigia:" + k, "1"); });
      await t.page.reload(); await t.wacht(1500); await t.sluitPopups(); await t.tab("dex"); await t.wacht(1800);
      await t.zie(".nw-blokje", "de uitleg over de Vitrine"); await t.beeld("uitleg");
      await t.klik(".nw-blokje .nw-volg"); await t.tab("rank"); await t.tab("dex"); await t.wacht(1800); await t.nietZie(".nw-blokje", "de uitleg een tweede keer");
  } },
  /* rij 310 fout 1: in januari krijgt het uitlegblokje een eigen rij in de kop, mét tekst en zonder iets te overlappen.
     Ook als tegelijk het blokje over de compacte platen staat (tweede ronde). */
  { naam: "vitrine-uitleg-past-in-de-kop", url: "?uiterlijk=nieuw", datum: "2027-01-08T12:00:00", op: ["telefoon", "laptop"], thema: ["licht", "donker"], kern: true, stappen: async t => {
      await t.app(HISTORIE); await t.app(() => { const st = store.get(); st.log.push({ t: Date.parse("2026-11-10T12:00:00Z"), m: "daily", d: 4, s: st.log[0].s, k: 0, x: false, w: true, p: 1, c: 1 }); store.set(st); });
      for (const samen of [false, true]){
        await t.app(samen => { for (const k of ["wrapped-gezien", "nieuw:leerwinst2027"]) localStorage.setItem("vestigia:" + k, "1");
          localStorage.removeItem("vestigia:nieuw:vitrine"); if (samen) localStorage.removeItem("vestigia:nieuw:dexweergave"); else localStorage.setItem("vestigia:nieuw:dexweergave", "1"); }, samen);
        await t.page.reload(); await t.wacht(1500); await t.sluitPopups(); await t.tab("dex"); await t.wacht(2200);
        const wat = samen ? "met twee blokjes" : "met één blokje";
        await t.zie("#dexView .dexhead > .nw-blokje", "de uitleg over de Vitrine");
        if (samen) t.klopt(await t.app(() => document.querySelectorAll("#dexView .nw-blokje").length === 2), "het tweede blokje ontbreekt");
        await t.zie("#dexView .dexhead > .nw-blokje p", "de tekst van de uitleg " + wat);
        const mis = await t.app(() => { const d = [...document.querySelectorAll("#dexView .dexhead > *")].map(e => [e.id || e.className || e.tagName, e.getBoundingClientRect()]).filter(x => x[1].width && x[1].height), uit = [];
          for (let i = 0; i < d.length; i++) for (let j = i + 1; j < d.length; j++){ const [a, b] = [d[i][1], d[j][1]]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) uit.push(d[i][0] + " over " + d[j][0]); }
          return uit; });
        t.klopt(!mis.length, `de kop van het Vestiarium ${wat}: ${mis.join(", ")}`);
        await t.beeld(samen ? "twee" : "een");
      }
  } },
  { naam: "vitrine-pas-vanaf-1-januari", url: "?uiterlijk=nieuw", datum: "2026-12-31T12:00:00", op: ["telefoon"], stappen: async t => {
      await t.app(HISTORIE); await t.page.reload(); await t.wacht(800); await t.sluitPopups(); await t.tab("dex"); await t.sluitPopups();
      await t.nietZie("#vtTabs", "de tabbladen vóór 1 januari"); await t.zie("#trofRij", "het trofeeënblok"); await t.zie("#nwSnel", "‘Spring naar’");
  } },
  /* in januari staat de Vitrine aan, maar de herhaalset en het maanddoel nog niet (Tom, 27 december) */
  { naam: "vitrine-in-januari-zonder-herhaalset", url: "?uiterlijk=nieuw", datum: "2027-01-01T12:00:00", op: ["telefoon", "laptop"], thema: ["licht", "donker"], stappen: async t => {
      await t.app(HISTORIE); await t.app(() => { for (const k of ["wrapped-gezien", "nieuw:dexweergave", "nieuw:vitrine"]) localStorage.setItem("vestigia:" + k, "1"); });
      await t.page.reload(); await t.wacht(1500); await t.sluitPopups(); await t.tab("dex"); await t.sluitPopups();
      await t.zie("#vtTabs", "de tabbladen op 1 januari"); await t.klik('#vtTabs [data-tab="vitrine"]'); await t.zie("#vt-trof", "de Vitrine op 1 januari");
      const r = await t.app(() => ({ doel: /maanddoel/i.test($("vitrine").textContent), set: Herhaal.nog(), kaart: !!Herhaal.kaartKlaar(), week: $("vt-week") ? $("vt-week").textContent : "" }));
      t.klopt(!r.doel && !r.set && !r.kaart, "de herhaalset of het maanddoel staat al in januari aan: " + JSON.stringify(r));
      t.klopt(!r.week || /20\d\d/.test(r.week), "de datum van een veldweek klopt niet: " + r.week);
      await t.beeld("vitrine");
  } },
  { naam: "vitrine-echte-gegevens", url: "?uiterlijk=nieuw", datum: "2027-02-10T12:00:00", op: ["telefoon", "laptop"], stappen: async t => {
      await t.app(HISTORIE); await t.app(() => { localStorage.setItem("vestigia:wrapped-gezien", "1"); localStorage.setItem("vestigia:nieuw:vitrine", "1"); localStorage.setItem("vestigia:meester:groep:R", "1");
        const st = store.get(); for (const s of TARGETS) if (s.g === "R") st.dex[s.id] = { w: 1, seen: 1, ks: [0] }; delete st.dex[TARGETS.find(s => s.g === "R").id];
        st.awards = { "T:R": "2026-12-01", "M:hop": "2026-12-02" }; st.dex.hop = { w: 1, seen: 1, ks: [0] }; store.set(st);
        localStorage.setItem("vestigia:player", JSON.stringify({ id: "00000000-0000-4000-8000-000000000001", key: "x", name: "Testspeler" }));
        localStorage.setItem("vestigia:prestaties", JSON.stringify([{ id: "dagen", label: "Dagcasussen gedetermineerd", brons: 25, zilver: 100, goud: 365, goud_titel: "Veldveteraan", waarde: 80, niveau: 1 }, { id: "spelersduel", label: "Spelersduels gewonnen", brons: 5, zilver: 25, goud: 50, goud_titel: "Duelleur", waarde: 24, niveau: 1 }, { id: "nieuw_x", label: "Kwartet gewonnen: iets", brons: 5, zilver: 25, goud: 50, goud_titel: "X", waarde: 2, niveau: 0 }]));
        localStorage.setItem("vestigia:mijlpalen", JSON.stringify([{ id: "podium_1", label: "Op het podium", uitleg: "Eindig een week in de top 3", drempel: 1, waarde: 1, behaald: true, eikels: 50, titel: null }]));
      });
      await t.page.reload(); await t.wacht(1500); await t.sluitPopups();
      await t.app(() => { online.rpc = async n => n === "maanddoelen" ? [{ maand: "2027-02-01", soort: "gemist", doel: 4 }] : null; });
      await t.tab("dex"); await t.sluitPopups(); await t.klik('#vtTabs [data-tab="vitrine"]'); await t.wacht(400);
      const r = await t.app(() => ({ erbij: document.querySelector('[data-v="T:R"]').className + document.querySelector('[data-v="T:R"]').textContent, bijna: [...document.querySelectorAll(".vt-bijna b")].map(b => b.textContent).join("|"),
        maand: $("vt-maand") ? $("vt-maand").textContent : "", prest: $("vt-prest").querySelector(".vt-tel").textContent, week: !!$("vt-week"), dwaal: !!$("vt-dwaal") }));
      t.klopt(/ on/.test(r.erbij) && /1 nieuw/.test(r.erbij), "een gehaalde trofee met een nieuwe soort: " + r.erbij);
      t.klopt(/Dagcasussen goed/.test(r.bijna) && !/Duels/.test(r.bijna), "‘Bijna behaald’: " + r.bijna);
      t.klopt(/feb/.test(r.maand) && /4 soorten/.test(r.maand), "gehaald maanddoel ontbreekt"); t.klopt(r.prest === "3 van 4", "telling prestaties: " + r.prest);
      t.klopt(!r.week && !r.dwaal, "gemiste veldweken of onbekende dwaalgasten staan er");
      /* vanuit een pop-up naar de Vitrine, en vanuit Mijn profiel */
      await t.app(() => { $("toast").hidden = true; showAwards(["M:hop"]); }); await t.klik("#awardDex"); await t.zie('[data-v="M:hop"]', "de medaille na ‘Bekijk Vestiarium’");
      await t.app(() => showProfiel()); await t.wacht(400); await t.zie("#pfNaarVitrine", "de knop in Mijn profiel");
      t.klopt(!(await t.app(() => /mijlpalen/i.test($("profielView").textContent))), "‘mijlpalen’ staat nog in Mijn profiel");
      await t.app(() => $("pfNaarVitrine").scrollIntoView({ block: "center" })); await t.beeld("profiel");
      await t.klik("#pfNaarVitrine"); await t.zie("#vt-trof", "de Vitrine vanuit Mijn profiel");
      await t.tab("rank"); await t.tab("dex"); await t.zie("#dexGrid", "het Vestiarium opent weer op de platen");
  } },

  /* eerste week van januari 2027 */
  { naam: "januari-geen-google-letters", url: "?uiterlijk=nieuw", stappen: async t => {
      const r = await t.app(async () => { await document.fonts.ready; await Promise.all(["700 16px Nunito", "500 16px Fraunces"].map(f => document.fonts.load(f)));
        return { letters: ["Nunito", "Fraunces"].every(n => [...document.fonts].some(f => f.family.replace(/"/g, "") === n && f.status === "loaded")), google: performance.getEntriesByType("resource").some(e => /google|gstatic/.test(e.name)) }; });
      t.klopt(r.letters && !r.google, "lettertypen: " + JSON.stringify(r));
  } },
  { naam: "januari-wissel-uiterlijk", datum: "2026-12-31T22:00:00+01:00", op: ["telefoon"], stappen: async t => {
      t.klopt(!(await t.app(() => document.documentElement.classList.contains("nieuw"))), "op 31 december hoort het oude uiterlijk");
      await t.wacht(6000); await t.sluitPopups(); await t.wacht(800); await t.sluitPopups();
      await t.page.clock.setFixedTime(new Date("2027-01-01T10:00:00+01:00"));
      await t.app(() => { window.dispatchEvent(new Event("focus")); }).catch(() => {});
      await t.wacht(2500);
      t.klopt(await t.app(() => document.documentElement.classList.contains("nieuw")), "de app wisselde niet naar het nieuwe uiterlijk");
  } },
  { naam: "januari-wissel-begint-bovenaan", datum: "2026-12-31T22:00:00+01:00", op: ["telefoon"], kern: true, stappen: async t => {
      await t.wacht(6000); await t.sluitPopups(); await t.wacht(800); await t.sluitPopups();
      await t.app(() => scrollTo(0, 260)); await t.wacht(300);
      t.klopt(await t.app(() => scrollY > 100), "de pagina is niet omlaag gescrold");
      await t.page.clock.setFixedTime(new Date("2027-01-01T10:00:00+01:00"));
      await t.app(() => { window.dispatchEvent(new Event("focus")); }).catch(() => {});
      await t.wacht(3000);
      const r = await t.app(() => ({ nieuw: document.documentElement.classList.contains("nieuw"), y: scrollY }));
      t.klopt(r.nieuw && r.y === 0, "na de wissel hoort de pagina bovenaan te staan: " + JSON.stringify(r));
  } },
  /* de server antwoordt eerder dan js/profiel.js geladen is */
  { naam: "menu-wacht-op-profielscript", op: ["telefoon"], kern: true, stappen: async t => {
      await t.app(() => localStorage.setItem("vestigia:player", JSON.stringify({ id: "00000000-0000-4000-8000-000000000001", key: "x", name: "Testspeler" })));
      await t.page.route(/js\/profiel\.js/, async r => { await new Promise(k => setTimeout(k, 1500)); await r.continue(); });
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => { const fn = r.request().url().split("/rpc/")[1];
        return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(/leaderboard|league|duel_lijst|items|shop|prestat|mijlpal/.test(fn) ? [] : null) }); });
      await t.page.reload(); await t.wacht(2500);
      t.klopt(await t.app(() => $("menuPlayer").textContent.includes("Testspeler")), "het menu toont de speler niet");
  } },
  { naam: "januari-wissel-niet-midden-in-casus", datum: "2026-12-31T22:00:00+01:00", op: ["telefoon"], stappen: async t => {
      await t.gok(await t.fout()); await t.page.clock.setFixedTime(new Date("2027-01-01T10:00:00+01:00"));
      await t.app(() => { window.dispatchEvent(new Event("focus")); }); await t.wacht(1200);
      t.klopt(!(await t.app(() => document.documentElement.classList.contains("nieuw"))) && (await t.stand()).guesses === 1, "de app herlaadde midden in een casus");
  } },
  { naam: "januari-veldweek-ingeklapt", datum: "2027-01-04T10:00:00+01:00", op: ["telefoon"], stappen: async t => {
      await t.zie("#veldweekBalk", "de veldweekkaart");
      const r = await t.app(() => { scrollTo(0, 0); return { open: document.querySelector("#veldweekBalk details").open, w: document.querySelector("#clues li").getBoundingClientRect().bottom, balk: document.querySelector(".det").getBoundingClientRect().top }; });
      t.klopt(!r.open && r.w <= r.balk, "eerste waarneming niet in beeld: " + JSON.stringify(r));
  } },
  { naam: "januari-privacymelding-niet-na-wrapped", url: "?wrapped=demo&open=0", datum: "2027-01-02T10:00:00+01:00", op: ["telefoon"], stappen: async t => {
      const r = await t.app(async () => { localStorage.setItem("vestigia:wrapped-gezien", "1"); const voor = Wrapped.netGezien(); await Wrapped.open(); const na = Wrapped.netGezien(); Wrapped.sluit(); return { voor, na }; });
      t.klopt(!r.voor && r.na, "netGezien: " + JSON.stringify(r));
  } },
  /* repetitie 27 december: na ‘Je week’ gaf Vesti een JavaScript-fout zodra de melding dichtging */
  { naam: "januari-vesti-na-weekmelding", url: "?uiterlijk=nieuw&vesti=demo&week=demo", datum: "2027-01-04T10:00:00+01:00", op: ["telefoon", "laptop"], stappen: async t => {
      await t.app(() => { document.body.insertAdjacentHTML("beforeend", '<div id="proefPop" class="overlay pop" style="display:grid"><div class="sheet">Proef</div></div>'); Vesti.melding("week", $("proefPop")); });
      await t.wacht(500); await t.zie(".vesti-plek", "Vesti bij de melding");
      await t.app(() => $("proefPop").remove()); await t.wacht(500); await t.nietZie(".vesti-kijkt, .vesti-opzij", "Vesti na het sluiten");
  } },
  { naam: "januari-wrapped-terug-na-geen-internet", op: ["telefoon"], datum: "2027-01-01T10:00:00+01:00", stappen: async t => {
      const komt = async () => { await t.page.reload(); await t.wacht(9000); return t.app(() => { const w = document.querySelector("#wrapped"); return !!w && !w.hidden; }); };
      await t.app(() => { const s = store.get(); s.log = [{ m: "daily", s: "das", k: 0, w: true, p: 1, n: 1, t: Date.parse("2026-12-10T12:00:00+01:00"), d: 34, up: 1 }]; store.set(s); });
      t.klopt(await komt(), "de Wrapped komt niet vanzelf");
      await t.klik("#wrUitpakken"); await t.wacht(1800); await t.klik("#wrDicht");      // de server is geblokkeerd: ophalen mislukt
      t.klopt(await komt(), "na een mislukte poging komt de Wrapped dezelfde dag niet terug");
  } },
  { naam: "januari-podium-tekst-past", datum: "2027-01-04T10:00:00+01:00", op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.tab("rank"); await t.sluitPopups();
      const r = await t.app(() => { const l = $("rankList"); l.innerHTML = ["Boommarter", "Ringslang", "Kwartel", "Das"].map((n, i) => `<li data-n="${n}" data-pos="${i + 1}"><span class="pos">${i + 1}</span><span class="who"><b>${n}</b><span>${27 - i} van 31 dagcasussen gedetermineerd</span></span><span class="pts">${90 - i}<small>punten</small></span></li>`).join(""); podium(l);
        const s = [...l.querySelectorAll(".who > span")]; return { tekst: s.map(x => x.textContent), past: s[3].scrollWidth <= s[3].clientWidth + 1 }; });
      t.klopt(r.past && r.tekst[0] === "27 van 31 goed" && r.tekst[3] === "24 van 31 goed", JSON.stringify(r)); await t.beeld("podium");
  } },
  /* rij 323: naam en avatar in de kop zijn op elk scherm even groot, en met volle chips past de kop op één regel binnen het beeld */
  { naam: "kop-overal-even-groot", url: "?uiterlijk=nieuw", datum: "2027-01-08T12:00:00", op: ["telefoon"], stappen: async t => {
      await t.sluitPopups();
      const meet = () => t.app(() => {
        document.querySelector("#nwReeks b").textContent = "56"; $("eikelBtn").hidden = false; $("eikelBtn").querySelector("span").textContent = "1379"; document.querySelector("#nwPlaten b").firstChild.textContent = "171";
        $("veldPill").style.display = "none"; dispatchEvent(new Event("resize"));
        const m = $("menuBtn").getBoundingClientRect(), b = document.querySelector(".mh-bar").getBoundingClientRect(), naam = document.querySelector(".mh-bar .mh-name");
        return { naam: getComputedStyle(naam).fontSize, zichtbaar: getComputedStyle(naam).display !== "none", avatar: m.width, rechts: m.right, hoog: b.height, beeld: innerWidth, pagina: document.documentElement.scrollWidth }; });
      for (const w of [360, 390, 430, 540]){
        await t.page.setViewportSize({ width: w, height: 844 });
        await t.tab("spelen"); await t.wacht(300); const a = await meet(); await t.tab("rank"); await t.wacht(300); const b = await meet();
        t.klopt(a.naam === b.naam && a.avatar === b.avatar, `${w} px: de kop verschilt tussen Spelen en Ranglijst: ${JSON.stringify([a, b])}`);
        for (const k of [a, b]) t.klopt(k.avatar >= 44 && k.hoog <= 52 && k.beeld === w && k.pagina <= w && k.rechts <= w && (w < 390 || k.zichtbaar), `${w} px: de kop past niet: ${JSON.stringify(k)}`);
      }
  } },
  /* rij 323: op het podium staan bekertje en punten samen in één knopje, midden onder de naam; een tik op het cijfer werkt ook */
  { naam: "podium-bekertje-midden", url: "?uiterlijk=nieuw", datum: "2027-01-08T12:00:00", op: ["telefoon"], stappen: async t => {
      await t.tab("rank"); await t.sluitPopups();
      for (const ik of [0, 2]){
        const r = await t.app(ik => { const l = $("rankList"); l.innerHTML = ["Boommarter", "Ringslang", "Kwartel", "Das"].map((n, i) => `<li class="${i === ik ? "me" : ""}" data-n="${n}" data-pos="${i + 1}"><span class="pos">${i + 1}</span><span class="who"><b>${n}</b><span>goed</span></span><span class="pts${i === ik ? " metbeker" : ""}">${i === ik ? `<button type="button" class="wpknop" data-soort="week"></button>` : ""}${90 - i}<small>punten</small></span></li>`).join(""); podium(l);
          l.scrollIntoView({ block: "center" });
          const q = s => l.querySelector(s).getBoundingClientRect(), p = q(".me .pts"), n = q(".me .who"), v = q("li.podium + li:not(.podium)"), op = document.elementFromPoint(p.right - 14, p.top + p.height / 2);
          return { scheef: Math.abs((p.left + p.right) / 2 - (n.left + n.right) / 2), ruimte: v.top - p.bottom, tik: !!op && op.classList.contains("wpknop") }; }, ik);
        t.klopt(r.scheef < 1.5 && r.ruimte > 4 && r.tik, `plaats ${ik + 1}: ${JSON.stringify(r)}`);
      }
  } },
  { naam: "januari-spelregels-maandranglijst", datum: "2027-01-04T10:00:00+01:00", op: ["telefoon"], stappen: async t => {
      t.klopt(await t.app(() => !$("helpMaand").hidden), "de maandranglijst ontbreekt in de Spelregels");
  } },
  /* update 208: hapert data/teksten.js bij het starten, dan herlaadt de app zichzelf één keer en werkt hij weer */
  { naam: "script-gemist-herlaadt", negeer: /NAAM is not defined|Nieuw is not defined/, stappen: async t => {
      let keer = 0, altijd = false;
      await t.page.route(/data\/teksten\.js/, r => (altijd || keer++ === 0) ? r.abort("failed") : r.continue());
      await t.page.evaluate(() => sessionStorage.removeItem("vestigia:herladen"));
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2500);
      t.klopt(await t.app(() => typeof NAAM !== "undefined" && sessionStorage.getItem("vestigia:herladen") === "1"), "de app is na het gemiste script niet opnieuw geladen");
      /* blijft het misgaan, dan niet nog eens herladen */
      altijd = true; let geladen = 0; t.page.on("load", () => geladen++);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2500);
      t.klopt(geladen === 1, `de app blijft herladen (${geladen} keer)`);
  } },

  { naam: "opstarten", kern: true, thema: ["licht", "donker"], stappen: async t => {
      await t.zie("#gameView", "het spelscherm"); await t.zie("#tabbar", "de tabbalk"); await t.zie("#gInput", "het invoerveld");
      const s = await t.stand(); t.klopt(s.mode === "daily" && s.status === "playing", `dagcasus hoort klaar te staan, maar is ${s.mode}/${s.status}`);
      await t.beeld("start");
  } },

  { naam: "nieuwe-speler-welkom-en-uitleg", speler: false, datum: "2026-11-24T12:00:00", stappen: async t => {
      /* update 207: in een lege app komt eerst ‘Speel je al Vestigia?’, vóór het welkom */
      await t.zie("#eerstH", "de vraag ‘Speel je al Vestigia?’");
      await t.beeld("speel-je-al");
      await t.klik("#eerstNieuw");
      await t.zie("#welkomH", "het welkom (‘Doorgaan’)");
      await t.beeld("welkom");
      await t.klik(".wk-door");
      /* de rondleiding (js/uitleg.js): vier stappen met ‘Volgende’, de laatste heet ‘Aan de slag’ */
      for (let i = 0; i < 4; i++){
        await t.zie(".ui-volgende", `stap ${i + 1} van de uitleg`);
        if (i === 1) await t.beeld("uitleg-stap2");
        await t.klik(".ui-volgende"); await t.wacht(300);
      }
      await t.nietZie(".ui-volgende", "de uitleg na ‘Aan de slag’");
      t.klopt(await t.app(() => localStorage.getItem("vestigia:tutorial")), "de uitleg is niet als gezien bewaard");
      await t.sluitPopups();
      await t.zie("#gInput", "het invoerveld na de uitleg");
      /* update 179: daarna eerst ‘Ben je al speler?’ (uitgelogd of ander apparaat), dan pas de naam voor nieuwe spelers */
      await t.zie("#welcome", "de welkomstbalk");
      t.klopt(/Ben je al speler\?/.test(await t.page.locator("#welcomeText").innerText()), "de welkomstbalk begint niet met ‘Ben je al speler?’");
      await t.beeld("welkomstbalk");
      await t.klik("#welcomeKoppel");
      await t.zie("#apIn", "het veld voor de koppelcode");
  } },

  /* rij 169: je eerste casus speel je mee. Na de uitleg eerst de waarneming, dan pas raden */
  { naam: "eerste-casus-speel-je-mee", url: "?uiterlijk=nieuw&vesti=demo", speler: false, datum: "2027-01-20T12:00:00", thema: ["licht", "donker"], stappen: async t => {
      await t.klik("#eerstNieuw"); await t.klik(".wk-door"); await t.wacht(900);
      for (let i = 0; i < 4; i++){ t.klopt(!(await t.page.locator("#raadNu").count()), "‘Ik doe een gok’ staat al in beeld tijdens de uitleg"); await t.beeld("uitleg" + (i + 1)); await t.klik(".ui-volgende"); await t.wacht(700); }
      await t.zie("#raadNu", "‘Ik doe een gok’ na de uitleg");
      await t.nietZie(".modebar", "de Expert-knop bij een nieuwe speler");
      const tel = t.info.apparaat === "telefoon";
      if (tel) await t.nietZie("#gInput", "de invoerbalk vóór ‘Ik doe een gok’");
      const los = await t.app(() => { const r = q => document.querySelector(q).getBoundingClientRect(), a = r("#clues li"), b = r("#clues li:nth-child(2)"), h = r("#notesH"); return a.top - 3 >= h.bottom && b.top >= a.bottom + 3; });
      t.klopt(los, "de uitgelichte waarneming valt over de kop of over rij 2");
      await t.beeld("eerste");
      /* geen grote welkomstbalk boven je allereerste casus, wel één regel met twee linkjes; ook na herladen */
      await t.nietZie("#welcome", "de grote welkomstbalk boven de eerste casus"); await t.zie("#krCode", "‘Koppelcode invoeren’"); await t.zie("#krNaam", "‘Kies een naam’");
      const rij = await t.app(() => [...document.querySelectorAll("#clues li")].slice(1).map(l => { const s = l.querySelector(".labsub"), a = l.querySelector(".lab").getBoundingClientRect(), b = s.getBoundingClientRect(); return Math.abs(a.bottom - b.bottom) < 6; }));
      t.klopt(rij.every(Boolean), "een ondertitel breekt af naar een nieuwe regel");
      await t.beeld("koppelregel");
      await t.page.reload({ waitUntil: "load" }); await t.wacht(4000); await t.sluitPopups();
      await t.zie("#raadNu", "‘Ik doe een gok’ na herladen"); await t.zie("#krNaam", "de koppelregel na herladen");
      await t.klik("#raadNu"); await t.zie("#gInput", "het invoerveld na ‘Ik doe een gok’");
      t.klopt(await t.app(() => document.activeElement === $("gInput") && !$("raadNu")), "na ‘Ik doe een gok’ staat de cursor niet in het veld");
      await t.beeld("gok");
      await t.klik('.vraag[data-vraag="wn"]'); await t.zie("#vraagWn", "de uitleg achter het vraagteken"); await t.beeld("vraag");
      await t.klik('.vraag[data-vraag="tip"]'); await t.nietZie("#vraagWn", "de vorige uitleg als je een andere opent"); await t.zie("#vraagTip", "de uitleg over tips");
      await t.klik('.vraag[data-vraag="tip"]'); await t.nietZie("#vraagTip", "de uitleg na nog een tik");
      /* een foute gok: het accent is weg en het spel loopt gewoon door */
      await t.gok(await t.fout()); await t.wacht(600);
      t.klopt((await t.stand()).guesses === 1 && !(await t.app(() => /nugokken|eerstecasus/.test(document.documentElement.className))), "na de eerste gok blijft het accent staan");
      await t.page.reload({ waitUntil: "load" }); await t.wacht(3500); await t.sluitPopups();
      await t.nietZie("#raadNu", "‘Ik doe een gok’ bij de tweede keer");
      /* de volgende keer openen komt de welkomstbalk wel; na ‘Later’ blijft er weer één regel over */
      await t.zie("#welcome", "de welkomstbalk na de eerste casus"); await t.klik("#welcomeLater"); await t.nietZie("#welcome", "de welkomstbalk na ‘Later’"); await t.zie("#krNaam", "de koppelregel na ‘Later’");
  } },
  /* 22 december (controle-agent): op een telefoon met browserbalken of dwars viel de knop onder de rand, en de invoerbalk is er dan nog niet */
  { naam: "eerste-casus-knop-in-beeld", url: "?uiterlijk=nieuw&vesti=demo", speler: false, op: ["telefoon"], datum: "2027-01-05T12:00:00", stappen: async t => {
      for (const [w, h] of [[390, 664], [360, 640], [320, 568], [844, 390], [390, 844]]){
        await t.app(() => localStorage.clear()); await t.page.setViewportSize({ width: w, height: h }); await t.page.reload({ waitUntil: "load" });
        await t.klik("#eerstNieuw"); await t.klik(".wk-door"); await t.wacht(900);
        for (let i = 0; i < 4; i++){ await t.klik(".ui-volgende"); await t.wacht(400); }
        await t.zie("#raadNu", "‘Ik doe een gok’"); await t.wacht(2600);
        const m = await t.app(() => { const k = $("raadNu").getBoundingClientRect(), b = $("tabbar").getBoundingClientRect(), x = document.elementFromPoint(k.left + k.width / 2, k.top + k.height / 2); return { boven: k.top, onder: k.bottom, rand: b.top, raak: x === $("raadNu") }; });
        t.klopt(m.boven >= 0 && m.onder <= m.rand && m.raak, `${w}×${h}: ‘Ik doe een gok’ staat niet in beeld: ${JSON.stringify(m)}`);
        await t.beeld("klein-" + w + "x" + h);
      }
  } },
  /* 22 december (controle-agent): wie op een nieuw toestel koppelt, is geen nieuwe speler */
  { naam: "eerste-casus-weg-na-koppelen", kern: true, url: "?uiterlijk=nieuw", datum: "2027-01-20T12:00:00", stappen: async t => {
      await t.sluitPopups(); await t.app(() => { localStorage.removeItem("vestigia:eerstegok"); render(); });
      await t.zie("#raadNu", "‘Ik doe een gok’ in een leeg toestel"); await t.nietZie(".modebar", "de Expert-knop in een leeg toestel");
      const code = "VSP-11111111-1111-1111-1111-111111111111." + "a".repeat(64);
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => { const fn = r.request().url().split("/rpc/")[1], geef = d => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(d) });
        const log = [{ t: Date.parse("2026-12-01T12:00:00Z"), m: "daily", d: 25, s: "das", k: 0, x: false, w: true, p: 1, c: 1 }];
        if (fn === "get_progress") return geef({ log, dex: { das: { w: 1, seen: 1, f: "2026-12-01", b: 1, ks: [0] } }, games: {} });
        if (fn === "player_name") return geef("Testspeler");
        return r.abort("internetdisconnected"); });
      await t.app(c => online.koppel(c).catch(e => e.message), code); await t.wacht(1500);
      t.klopt(await t.app(() => (store.get().log || []).length === 1), "de voortgang kwam niet binnen (test klopt niet)");
      await t.nietZie("#raadNu", "‘Ik doe een gok’ na het koppelen"); await t.zie("#modeExpert", "de Expert-knop na het koppelen"); await t.zie("#gInput", "de invoerbalk na het koppelen");
  } },
  /* rij 169/176: de starttest komt pas bij de volgende keer openen na de eerste dagcasus, nooit over de uitleg, de casus of de uitslag */
  { naam: "starttest-na-eerste-dagcasus", url: "?uiterlijk=nieuw&vesti=demo", speler: false, op: ["telefoon"], datum: "2027-02-02T10:00:00", stappen: async t => {
      let gespeeld = false, vragen = 0;
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, async r => {
        const fn = r.request().url().split("/rpc/")[1], geef = d => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(d) });
        /* zoals de server (_vestigia_lw_moment): zonder dagcasus geen check */
        if (fn === "lw_check_status"){ vragen++; return geef(gespeeld ? { open: true, meetmoment: "start", bezig: false, aantal: 16, tot: "2028-01-01" } : { open: false }); }
        return r.abort("internetdisconnected");
      });
      const geen = wat => t.nietZie("#soortencheck", "de starttest " + wat);
      await t.klik("#eerstNieuw"); await t.klik(".wk-door"); await t.wacht(900);
      await t.app(() => localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "Testspeler" })));
      for (let i = 0; i < 4; i++){ await geen("tijdens de uitleg"); await t.klik(".ui-volgende"); await t.wacht(500); }
      await t.wacht(9000); await geen("vóór de eerste dagcasus"); await t.sluitPopups();
      await t.klik("#raadNu"); await t.gok(await t.doel()); gespeeld = true;
      await t.wacht(9000); await geen("boven op de uitslag");
      await t.nietZie("#utCheck", "de kaart van de starttest op de allereerste dag");
      /* rij 280: de eerste dagen vraagt alleen de kaart onder de uitslag erom; vanaf dag 5 opent hij vanzelf */
      const eerder = n => t.app(n => { const st = store.get(); st.log.forEach(e => { e.t -= n * 864e5; }); store.set(st); }, n);
      await eerder(3); await t.page.reload({ waitUntil: "load" }); await t.wacht(9000); await geen("op dag 4"); await t.zie("#utCheck", "de kaart van de starttest op dag 4");
      const voor = vragen;
      await eerder(1); await t.page.reload({ waitUntil: "load" }); await t.page.locator("#soortencheck").waitFor({ timeout: 25000 });
      t.klopt(vragen > voor && !(await t.page.locator(".uitleg, #raadNu, .overlay:not([hidden])").filter({ visible: true }).count()), "de starttest ligt over iets anders heen");
      await t.wacht(500); await t.beeld("starttest");
  } },
  /* rij 169: nieuwe spelers krijgen de Expert-knop na 5 dagcasussen, wie hem al had houdt hem */
  { naam: "expert-knop-na-vijf", url: "?uiterlijk=nieuw", datum: "2027-01-20T12:00:00", thema: ["licht", "donker"], stappen: async t => {
      const zet = (n, dag) => t.app(([n, dag]) => { localStorage.removeItem("vestigia:nieuw:expertknop"); localStorage.setItem("vestigia:wrapped-gezien", "1"); localStorage.setItem("vestigia:nieuw:zoekgroepen", "1");
        const st = store.get(); st.games = {}; st.log = Array.from({ length: n }, (_, i) => ({ t: Date.parse(dag) + i * 864e5, m: "daily", d: 60 + i, s: "das", k: 0, x: false, w: true, p: 1, c: 1 })); store.set(st); startDaily(); }, [n, dag]);
      await t.sluitPopups();
      await zet(4, "2027-01-13T12:00:00Z"); await t.nietZie(".modebar", "de Expert-knop na 4 dagcasussen"); await t.wacht(2500); await t.nietZie(".nw-blokje", "de expertuitleg na 4 dagcasussen");
      await zet(1, "2026-12-20T12:00:00Z"); await t.zie("#modeExpert", "de Expert-knop bij wie vóór de livegang al speelde"); await t.wacht(2500); await t.nietZie(".nw-blokje", "de expertuitleg bij wie de knop al had");
      await zet(5, "2027-01-13T12:00:00Z"); await t.zie("#modeExpert", "de Expert-knop na 5 dagcasussen");
      await t.sluitPopups(); await t.zie(".nw-blokje", "de uitleg over expert"); await t.beeld("blokje");
      await t.klik(".nw-blokje .nw-volg"); await t.wacht(500); await t.nietZie(".nw-blokje", "de uitleg na ‘Begrepen’");
      await t.klik("#modeExpert"); t.klopt((await t.stand()).expert, "expert start niet");
  } },
  /* update 179: op de iPhone gaat je account mee naar de app op het beginscherm (code in het adres én in het manifest) */
  { naam: "beginscherm-iphone-code-klaar", kern: true, url: "?apparaat=demo", op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.page.addInitScript(() => {
        Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
        localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "Testspeler" }));
      });
      await t.page.reload({ waitUntil: "load" }); await t.wacht(1500); await t.sluitPopups();
      await t.app(() => Apparaat.app()); await t.wacht(600);
      await t.zie("#apMee .apletters", "de koppelcode in de uitleg");
      t.klopt((await t.page.locator("#apMee").innerText()).includes("K7M 3QP"), "de koppelcode staat niet in de uitleg");
      t.klopt(await t.app(() => new URLSearchParams(location.search).get("koppel")) === "K7M3QP", "de koppelcode staat niet in het adres");
      const m = await t.app(async () => { const h = document.querySelector('link[rel="manifest"]').href; return h.startsWith("blob:") ? (await fetch(h)).json() : null; });
      t.klopt(m && /\?koppel=K7M3QP$/.test(m.start_url) && /^http/.test(m.icons[0].src), `het manifest start niet op de koppelcode: ${JSON.stringify(m && m.start_url)}`);
      await t.beeld("uitleg");
  } },
  /* rij 219: een uitnodiging raakte kwijt in een ander geheugen (WhatsApp → Safari, of de app op het beginscherm) */
  { naam: "uitnodiging-gaat-mee", url: "", op: ["telefoon"], stappen: async t => {
      const basis = t.page.url().split("?")[0], IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
      await t.page.addInitScript(ua => Object.defineProperty(navigator, "userAgent", { get: () => ua }), IPHONE);
      const start = () => t.app(async () => { const l = document.querySelector('link[rel="manifest"]'); return new URL((await (await fetch(l.href)).json()).start_url, l.href.startsWith("blob:") ? location.href : l.href).search; });
      await t.page.goto(basis + "?van=Mart&league=DAS-7K2", { waitUntil: "load" }); await t.wacht(1200);
      t.klopt(await t.app(() => location.search) === "?van=Mart&league=DAS-7K2", "de uitnodiging verdwijnt uit het adres vóór je een naam hebt");
      t.klopt(await start() === "?van=Mart&league=DAS-7K2", "de app op het beginscherm neemt de uitnodiging niet mee: " + await start());
      /* naam gekozen: de uitnodiging is gebruikt, dus overal weg, en het gewone manifest terug */
      const na = await t.app(async () => { localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "Testspeler" }));
        await League.naNaam(true); return { zoek: location.search, van: localStorage.getItem("vestigia:van"), man: document.querySelector('link[rel="manifest"]').getAttribute("href") }; });
      t.klopt(na.zoek === "" && na.van === null && na.man === "app.webmanifest", "na het kiezen van een naam blijft de uitnodiging staan: " + JSON.stringify(na));
      /* wie al een naam heeft: meteen uit het adres, zoals voorheen */
      await t.page.goto(basis + "?van=Mart", { waitUntil: "load" }); await t.wacht(800);
      t.klopt(await t.app(() => location.search) === "", "bij een bestaande speler blijft de uitnodiging in het adres staan");
      /* de app op het beginscherm, leeg, met een meegekomen uitnodiging: eerst ‘Speel je al Vestigia?’ */
      await t.app(() => localStorage.clear());
      await t.page.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
      await t.page.goto(basis + "?van=Mart", { waitUntil: "load" });
      await t.zie("#eerstNieuw", "de vraag ‘Speel je al Vestigia?’ in de app op het beginscherm");
      t.klopt(await t.app(() => JSON.parse(localStorage.getItem("vestigia:van"))) === "Mart", "de app op het beginscherm kent de uitnodiger niet");
  } },
  { naam: "beginscherm-app-koppelt-vanzelf", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.page.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
      await t.page.goto(t.page.url().split("?")[0] + "?koppel=K7M3QP", { waitUntil: "load" }); await t.wacht(2000);
      await t.zie("#apIn", "het koppelblad met de code");
      t.klopt(await t.page.locator("#apIn").inputValue() === "K7M 3QP", "de code staat niet klaar in het koppelblad");
      t.klopt(!/koppel=/.test(await t.app(() => location.search)), "de koppelcode blijft in het adres staan");
      await t.beeld("koppelblad");
  } },
  { naam: "beginscherm-safari-laat-code-staan", url: "?koppel=K7M3QP", op: ["telefoon"], stappen: async t => {
      await t.nietZie("#apIn", "het koppelblad in Safari (daar zou je je eigen code opmaken)");
      t.klopt(/koppel=K7M3QP/.test(await t.app(() => location.search)), "Safari haalt de code uit het adres, dan neemt de app hem niet mee");
  } },

  { naam: "dagcasus-klassiek-goed", kern: true, thema: ["licht", "donker"], stappen: async t => {
      await t.gok(await t.fout(0));
      let s = await t.stand();
      t.klopt(s.revealed === 2 && s.status === "playing", `na één foute gok horen 2 waarnemingen open te staan (nu ${s.revealed})`);
      await t.gok(await t.doel());
      s = await t.stand(); t.klopt(s.status === "won", "de juiste soort is niet goedgerekend");
      await t.sluitPopups();
      await t.zie("#resultWrap", "de uitslag");
      /* update 64: tabbladen in de onderlaag */
      for (const tab of ["Over de soort", "Jouw casus", "Je cijfers"]){
        await t.page.locator("#resultWrap button", { hasText: tab }).first().click(); await t.wacht(200);
      }
      await t.beeld("uitslag");
      /* na herladen blijft de dagcasus gespeeld (en de andere modus op slot) */
      await t.page.reload(); await t.wacht(1500); await t.sluitPopups();
      s = await t.stand(); t.klopt(s.status === "won", "na herladen is de gespeelde dagcasus weer open");
  } },

  { naam: "dagcasus-klassiek-verloren", stappen: async t => {
      for (let i = 0; i < 5; i++) await t.gok(await t.fout(i));
      const s = await t.stand(); t.klopt(s.status === "lost", `na 5 foute gokken hoort de casus verloren te zijn (nu ${s.status})`);
      await t.sluitPopups();
      await t.zie("#resultWrap", "de uitslag");
      await t.beeld("verloren");
  } },

  /* rij 236: echt zonder internet. Eén keer geopend, daarna is de webserver weg: de app start uit de cache van de service worker,
     je speelt de dagcasus en de bibliotheek gaat open. */
  { naam: "offline-na-eerste-bezoek", kern: true, offline: true, op: ["telefoon"], stappen: async t => {
      let klaar = false;
      for (let i = 0; i < 30 && !klaar; i++){ klaar = await t.app(() => navigator.serviceWorker.getRegistration().then(r => !!(r && r.active))); if (!klaar) await t.wacht(500); }
      t.klopt(klaar, "de service worker komt niet klaar"); await t.wacht(500);
      t.server(false);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2500); await t.sluitPopups();
      t.klopt(await t.page.request.get(t.page.url()).then(() => false, () => true), "de webserver is niet echt weg (test klopt niet)");
      await t.zie("#gInput", "het invoerveld zonder internet");
      t.klopt(await t.app(async () => { await document.fonts.ready; return [...document.fonts].some(f => f.status === "loaded"); }), "de lettertypen laden niet zonder internet");
      await t.gok(await t.doel()); t.klopt((await t.stand()).status === "won", "de dagcasus is niet te spelen zonder internet");
      await t.wacht(600); await t.sluitPopups(); await t.beeld("offline-uitslag");
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      t.klopt((await t.page.frameLocator(".bieblaag iframe").locator("body").innerText()).trim().length > 20, "de bibliotheek opent niet zonder internet");
      await t.beeld("offline-bibliotheek");
  } },

  /* rij 304: geeft de server een foutpagina, dan opent de bewaarde app. Die foutpagina wordt nooit bewaard. */
  { naam: "storing-met-bewaarde-app", kern: true, offline: true, storing: true, op: ["telefoon"], stappen: async t => {
      await t.swKlaar();
      for (const [status, alleenStart] of [[503, false], [500, false], [502, false], [404, true]]){
        t.storing(status, alleenStart);
        await t.page.reload({ waitUntil: "load" }); await t.wacht(1500); await t.sluitPopups();
        await t.zie("#gInput", `het spel bij een ${status}`);
      }
      await t.gok(await t.doel()); t.klopt((await t.stand()).status === "won", "de dagcasus is niet te spelen tijdens een storing");
      t.klopt(await t.app(async () => !(await (await caches.match("index.html")).text()).includes("Foutpagina")), "de foutpagina is bewaard");
      t.storing(404);                                        // een 404 op een ander adres blijft gewoon een 404
      await t.page.goto(new URL("bestaat-niet", t.page.url()).href); await t.zie("#storing", "de foutpagina bij een adres dat niet bestaat");
  } },
  { naam: "storing-zonder-bewaarde-app", offline: true, storing: true, op: ["telefoon"], stappen: async t => {
      await t.swKlaar();
      await t.app(async () => { for (const k of await caches.keys()) await caches.delete(k); });
      for (const status of [503, 404]){
        t.storing(status);
        await t.page.reload(); await t.zie("#storing", `de foutpagina (${status}) als er niets bewaard is`);
      }
      t.klopt(await t.app(async () => !(await caches.match("index.html"))), "de foutpagina is bewaard");
  } },
  /* traag internet: na 3 seconden de bewaarde app, ook als de server daarna alsnog een fout geeft */
  { naam: "traag-internet-bewaarde-app", offline: true, storing: true, op: ["telefoon"], stappen: async t => {
      await t.swKlaar();
      for (const status of [0, 503]){
        t.storing(status); t.traag(9000);
        const begin = Date.now();
        await t.page.reload({ waitUntil: "domcontentloaded", timeout: 15000 });
        const ms = Date.now() - begin;
        t.klopt(ms >= 2500 && ms < 7000, `bij traag internet duurt openen ${ms} ms (verwacht rond 3 s)`);
        await t.zie("#gInput", "het spel bij traag internet");
      }
  } },
  /* een nieuwe config.js werkt meteen bij de eerste keer openen na een release */
  { naam: "nieuwe-config-meteen", kern: true, offline: true, op: ["telefoon"], stappen: async t => {
      await t.swKlaar();
      t.release("209901010000", "\nwindow.VESTIGIA_CONFIG.proef = 'nieuw';\n");
      await t.page.reload({ waitUntil: "load" });
      const proef = await t.app(() => window.VESTIGIA_CONFIG.proef);
      t.klopt(proef === "nieuw", `bij de eerste keer openen geldt nog de oude config.js (${proef})`);
      await t.wacht(2500);
  } },

  /* een release die maar half binnenkomt (één bestand faalt, dus de nieuwe service worker installeert niet): bij een
     storing daarna moet de oude, complete app openen, niet de nieuwe pagina zonder haar bestanden. Hetzelfde voor een
     ander bestand dat als pagina is geopend. */
  { naam: "storing-na-halve-release", offline: true, storing: true, op: ["telefoon"], stappen: async t => {
      await t.swKlaar();
      t.release("209901010000", "", "/fonts/karla.woff2");
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2500);
      await t.page.goto(new URL("icons/app-192.png", t.page.url()).href); await t.wacht(500);
      t.storing(503);
      await t.page.goto(new URL("../", t.page.url()).href, { waitUntil: "load" }); await t.wacht(1500); await t.sluitPopups();
      await t.zie("#gInput", "de oude, complete app na een halve release");
  } },

  /* rij 248: starten zonder internet. De melding kwam niet (‘toast is not a function’) en de app keek daarna niet meer of
     de server terug was. app.js komt hier expres later binnen, zoals op een trage telefoon. */
  { naam: "opstarten-zonder-internet", stappen: async t => {
      await t.page.addInitScript(() => {
        Object.defineProperty(Navigator.prototype, "onLine", { get: () => !!window.__weerOnline, configurable: true });
        window.__peil = 0; const si = window.setInterval;
        window.setInterval = (f, ms, ...r) => { if (ms === 20000 && /probeer/.test(String(f))) window.__peil++; return si(f, ms, ...r); };
        window.__meldingen = [];
        document.addEventListener("DOMContentLoaded", () => { const el = document.getElementById("toast");
          const kijk = () => { if (!el.hidden) window.__meldingen.push(el.textContent); };
          kijk(); new MutationObserver(kijk).observe(el, { attributes: true, childList: true, subtree: true }); });
      });
      await t.page.route(/js\/app\.js/, async r => { await new Promise(k => setTimeout(k, 600)); await r.continue(); });
      await t.page.reload(); await t.wacht(1500);
      const s = await t.app(() => ({ aan: Veld.aan(), peil: window.__peil, m: window.__meldingen.join(" | ") }));
      t.klopt(s.aan, "zonder internet hoort de veldmodus aan te staan");
      t.klopt(/veldmodus staat aan/i.test(s.m), `de uitleg over de veldmodus verschijnt niet bij het opstarten (${s.m || "geen melding"})`);
      t.klopt(s.peil === 1, `de app hoort elke 20 seconden te kijken of de server terug is (${s.peil} keer ingesteld)`);
      await t.app(() => { window.__weerOnline = true; window.dispatchEvent(new Event("online")); }); await t.wacht(300);
      t.klopt(!(await t.app(() => Veld.aan())), "met internet terug hoort de veldmodus uit te gaan");
  } },

  /* 6 december 2026 (Tom): met een begonnen casus zit de bibliotheek op slot; ‘Geef op en open de bibliotheek’ geeft hem op
     (telt als niet gevonden) en opent de kast. Ook een bewaarde oefencasus telt mee. */
  { naam: "bibliotheek-casus-opgeven", thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => { startFree(); startDaily(); });
      await t.gok(await t.fout(0));
      await t.app(() => Bibliotheek.open()); await t.wacht(1200);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".dicht").waitFor({ state: "visible", timeout: 5000 }).catch(() => { throw new Fout("het slotscherm van de bibliotheek staat niet in beeld"); });
      const tekst = await f.locator("#dichtTekst").innerText();
      t.klopt(/dagcasus en een oefencasus/.test(tekst), `het slotscherm noemt de open casussen niet goed: ${tekst}`);
      await t.beeld("slot");
      await f.locator("#geefOpBieb").click(); await t.wacht(600);
      t.klopt(!(await f.locator(".dicht").isVisible()), "na opgeven hoort de bibliotheek open te gaan");
      const s = await t.app(() => ({ status: S.status, opgegeven: !!S.opgegeven, open: lopendeCasussen().length, oefen: !!store.get().oefen, reeks: (store.get().stats || {}).streak }));
      t.klopt(s.status === "lost" && s.opgegeven, "de dagcasus hoort als opgegeven (niet gevonden) te tellen");
      t.klopt(s.open === 0 && !s.oefen, "na opgeven mag er geen casus meer openstaan");
      t.klopt(s.reeks === 0, "na opgeven hoort de reeks goed op rij opnieuw te beginnen");
  } },

  /* rij 164: onder het eerste deel van elke soort een knop naar de foto's op waarneming.nl; zonder soortnummer geen knop */
  { naam: "bibliotheek-fotoknop", thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      const naar = async (rug, soort) => {
        await f.locator(".rug").nth(rug).click(); await t.wacht(9000);
        const link = f.locator(`#boek [data-soort="${soort}"]`).last();
        for (let i = 0; i < 6 && !(await link.count()); i++){ await f.locator("#volg").click(); await t.wacht(1600); }
        await link.click(); await t.wacht(2500);
      };
      const knop = naam => f.locator("#boek article.soort", { hasText: naam }).last().locator("[data-fotos]");
      await naar(1, "adder");
      t.klopt(await knop("Vipera berus").getAttribute("href") === "https://waarneming.nl/species/437/photos/", "de fotoknop van de adder gaat niet naar de goede pagina");
      const k = await knop("Vipera berus").evaluate(a => ({ target: a.target, rel: a.rel, h: a.getBoundingClientRect().height,
        na: a.closest(".fotos").previousElementSibling.tagName, voor: a.closest(".fotos").nextElementSibling.innerText }));
      t.klopt(k.target === "_blank" && /noopener/.test(k.rel) && k.h >= 44, `de fotoknop opent niet in een nieuw tabblad of is te klein (${JSON.stringify(k)})`);
      t.klopt(k.na === "DL" && /^II/.test(k.voor), `de fotoknop staat niet onder het eerste deel (${JSON.stringify(k)})`);
      await knop("Vipera berus").scrollIntoViewIfNeeded(); await t.wacht(300); await t.beeld("adder");
      await f.locator("#terug").click(); await t.wacht(1500);
      await naar(4, "niet:Aalscholver");
      t.klopt(await knop("Phalacrocorax carbo").getAttribute("href") === "https://waarneming.nl/species/58/photos/", "de fotoknop van de aalscholver (niet in het spel) klopt niet");
      await knop("Phalacrocorax carbo").scrollIntoViewIfNeeded(); await t.wacht(300); await t.beeld("aalscholver");
      const mis = await t.app(() => SPECIES.filter(s => s.no && !/^https:\/\/waarneming\.nl\/species\/\d+\/photos\/$/.test(fotoLink(s))).map(s => s.n));
      t.klopt(!mis.length, `soorten uit het spel zonder fotolink naar waarneming.nl: ${mis.join(", ")}`);
  } },

  /* bugjacht bibliotheek 6 december 2026: snel terug naar de kast en een ander boek pakken terwijl het eerste nog opengaat.
     Het eerste boek ging op de achtergrond door met openslaan en verstoorde het tweede (verkeerde bladzijde, haperend boek). */
  { naam: "bibliotheek-snel-ander-boek", stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(900);
      await f.locator("#terug").click(); await t.wacht(200);
      await f.locator(".rug").nth(4).click(); await t.wacht(9000);
      const st = await f.locator("body").evaluate(() => ({ open: document.body.classList.contains("open"), plat: document.getElementById("omslag").classList.contains("plat"),
        kop: document.getElementById("R").innerText.slice(0, 200), leaf: document.getElementById("leaf").classList.contains("aan") }));
      t.klopt(st.open && st.plat && !st.leaf, `het tweede boek staat niet netjes open (${JSON.stringify(st)})`);
      t.klopt(/Deel V\b/.test(st.kop) && /Register/.test(st.kop), `het tweede boek (vogels) toont niet zijn register: ${st.kop.slice(0, 80)}`);
  } },

  /* 6 december 2026 (Tom, schermopname iPhone): na een tik in het register bleef de nieuwe bladzijde leeg tot je verder
     bladerde, en het omslaan was in ~0,4 s voorbij. Oorzaak: het scrollvak van de bladzijde zat in een 3D-ruimte
     (preserve-3d op .boek/.spread) en de klok van het omslaan liep al terwijl het blad nog werd opgebouwd. */
  /* rij 181: de casusteksten op je platen zijn dicht zolang de dagcasus openstaat of een duelcasus geopend en niet af is */
  { naam: "niet-spieken-op-platen", url: "?uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => { const st = store.get(); st.dex = { das: { w: 2, seen: 2, f: "2026-11-12", b: 2, ks: [0, 1] } }; store.set(st); });
      const tekst = await t.app(() => BY_ID.get("das").cs[0].wn[0]);
      const plaat = async () => { await t.app(() => openPlate("das")); await t.wacht(200); return t.app(x => ({ tekst: $("plateSheet").textContent.includes(x), slot: (document.querySelector("#plateSheet .casusslot p") || {}).textContent || "", kenmerken: !!document.querySelector("#plateSheet .traits"), meld: !!$("repFromPlate") }), tekst); };
      const beeld = async n => { await t.app(() => document.querySelector("#plateSheet .confuse").scrollIntoView({ block: "end" })); await t.beeld(n); await t.app(() => closePlate()); };
      const dicht = (r, wat, bij) => t.klopt(!r.tekst && r.slot === wat && r.kenmerken && r.meld, `${bij}: ${JSON.stringify(r)}`);
      const open = (r, bij) => t.klopt(r.tekst && !r.slot, `${bij}: ${JSON.stringify(r)}`);
      await t.tab("dex"); await t.sluitPopups();
      dicht(await plaat(), "Na je dagcasus weer te lezen", "dagcasus open");
      /* 22 december 2026: link op één lijn met de tekst, vlak zoals ‘Verwar niet met’, kenmerken bovenaan uitgelijnd */
      const maat = await t.app(() => {
        const q = x => document.querySelector("#plateSheet " + x), r = x => q(x).getBoundingClientRect(), c = x => getComputedStyle(q(x));
        const p = r(".casusslot p"), l = r("#plaatSpeel");
        return { los: l.top >= p.bottom - 1 && Math.abs(l.left - p.left) > 1.5, rond: c(".casusslot").borderRadius === c(".confuse").borderRadius, vlak: c(".casusslot").backgroundColor === c(".confuse").backgroundColor,
          zweeft: [...document.querySelectorAll("#plateSheet .traits > div")].filter(d => d.children[1].getBoundingClientRect().top - d.children[0].getBoundingClientRect().bottom > 3).length };
      });
      t.klopt(!maat.los && maat.rond && maat.vlak && !maat.zweeft, "opmaak van de plaat: " + JSON.stringify(maat));
      await beeld("dagcasus-open");
      /* de knop brengt je naar de dagcasus */
      await plaat(); await t.klik("#plaatSpeel"); await t.zie("#gInput", "de dagcasus na ‘Naar je dagcasus’");
      await t.gok(await t.doel()); await t.wacht(600); await t.sluitPopups();
      open(await plaat(), "na de dagcasus"); await beeld("dagcasus-klaar");
      /* een aangenomen duel dat klaarstaat houdt niets op slot; een geopende casus wel, ook zonder gok en na herladen */
      const zetDuel = (d, lok) => t.app(([d, lok]) => {
        localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "Testspeler" }));
        localStorage.setItem("vestigia:duellijst", JSON.stringify([Object.assign({ id: "d1", status: "bezig", ik: "tegenstander", tegen: "Mees", expert: false, mijn: [], hun_aantal: 0,
          verloopt: Date.now() + 36e5, rondes: ["das", "otter", "adder"].map(s => ({ s, k: 0 })) }, d)]));
        localStorage.setItem("vestigia:duels", JSON.stringify(lok ? { d1: lok } : {}));
      }, [d, lok]);
      await zetDuel({}, null); open(await plaat(), "duel aangenomen, nog niets geopend");
      await zetDuel({}, { r: 0, t0: 1, g: null, klaar: 0 }); dicht(await plaat(), "Na je duelcasus weer te lezen", "duelcasus geopend zonder gok"); await beeld("duelcasus-open");
      await zetDuel({ mijn: [{}] }, { r: 0, t0: 1, g: { s: "das", status: "won" }, klaar: 1 }); open(await plaat(), "tussen twee duelcasussen");
      await zetDuel({ verloopt: await t.app(() => Date.now() - 1000) }, { r: 0, t0: 1, g: null, klaar: 0 }); open(await plaat(), "verlopen duel");
      await zetDuel({ status: "klaar" }, { r: 0, t0: 1, g: null, klaar: 0 }); open(await plaat(), "duel klaar");
      /* ‘Speel verder’ gaat naar de open duelcasus */
      await zetDuel({}, { r: 1, t0: 1, g: { s: "otter", guesses: [], revealed: 1, status: "playing", a: 0 }, klaar: 1 });
      await t.app(() => localStorage.setItem("vestigia:nieuw:duel23", "1"));
      await plaat(); await t.klik("#plaatSpeel"); const s = await t.stand();
      t.klopt(s.mode === "duel" && s.status === "playing", `‘Speel verder’ opent de duelcasus niet: ${JSON.stringify(s)}`);
      dicht(await plaat(), "Na je duelcasus weer te lezen", "duelcasus in beeld");
  } },
  /* update 176 (21 dec): een soortpagina in de bibliotheek hoort in het bekeken-log te komen (online.bekeken met waar = bibliotheek) */
  { naam: "bibliotheek-bekeken-log", op: ["telefoon"], stappen: async t => {
      await t.app(() => { window.__bk = []; online.bekeken = (s, w) => { window.__bk.push(s + "|" + w); }; Bibliotheek.open(); }); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(8400);
      for (let i = 0; i < 2; i++){ await f.locator("#volg").click(); await t.wacht(1600); }
      await f.locator("#R [data-soort]").first().click(); await t.wacht(2500);
      const bk = await t.app(() => window.__bk);
      t.klopt(bk.some(x => x.endsWith("|bibliotheek")), `een soortpagina kwam niet in het bekeken-log (${JSON.stringify(bk)})`);
  } },
  { naam: "bibliotheek-register-bladzijde", op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(2000); await t.beeld("omslag-gaat-open"); await t.wacht(6400);
      const plat = await f.locator("body").evaluate(() => ["boek", "spread"].map(id => getComputedStyle(document.getElementById(id)).transformStyle));
      t.klopt(plat.every(v => v === "flat"), `de leesbladzijde hoort niet in een 3D-ruimte te zitten (${plat})`);
      for (let i = 0; i < 2; i++){ await f.locator("#volg").click(); await t.wacht(1600); }
      const link = f.locator("#R [data-soort]").first(); const naam = (await link.innerText()).trim().split("\n")[0].trim();
      const duur = f.locator("body").evaluate(() => new Promise(klaar => {
        const leaf = document.getElementById("leaf"); let t0 = null;
        const kijk = () => { const aan = leaf.classList.contains("aan") || !!document.querySelector("#pR .oor");   // telefoon: ezelsoor
          if (aan && t0 === null) t0 = performance.now();
          if (!aan && t0 !== null) return klaar(performance.now() - t0);
          requestAnimationFrame(kijk); };
        requestAnimationFrame(kijk); }));
      await t.wacht(100); await link.click(); await t.wacht(450); await t.beeld("halverwege-omslaan");
      const d = await duur;
      t.klopt(d > 900, `het omslaan duurde maar ${Math.round(d)} ms (hoort ~1,1 s te zijn)`);
      const kop = await f.locator("#R").evaluate(el => el.innerText.trim());
      t.klopt(kop.includes(naam), `na een tik op ‘${naam}’ staat die soort niet op de bladzijde: ${kop.slice(0, 60)}`);
      await t.beeld("na-register");
  } },

  /* 6 december 2026 (video Tom): onderaan een lange soortpagina bladeren gaf op de iPhone ruim 2 s een lege bladzijde,
     daarna schoof de nieuwe soort nog omhoog. Elke bladzijde hoort een vers scrollvak te krijgen dat bovenaan begint. */
  { naam: "bibliotheek-onderaan-bladeren", op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(1).click(); await t.wacht(9000);
      const link = f.locator("#R [data-soort]").first();
      for (let i = 0; i < 4 && !(await link.count()); i++){ await f.locator("#volg").click(); await t.wacht(1600); }
      t.klopt(await link.count() > 0, "geen register met soorten gevonden");
      await link.click(); await t.wacht(1600);
      const oud = await f.locator("#R").evaluate(el => { el.scrollTop = el.scrollHeight; el.dataset.oud = "1"; return el.scrollTop; });
      t.klopt(oud > 200, `de soortpagina is te kort om te scrollen (${oud})`);
      await f.locator("#volg").click(); await t.wacht(1600);
      const na = await f.locator("#R").evaluate(el => ({ vers: !el.dataset.oud, top: el.scrollTop, tekst: el.innerText.trim().length,
        kop: el.querySelector(".kopregel") ? el.querySelector(".kopregel").getBoundingClientRect().top - el.getBoundingClientRect().top : -1 }));
      t.klopt(na.vers, "de nieuwe bladzijde gebruikt nog het oude scrollvak");
      t.klopt(na.top === 0 && na.kop >= 0 && na.kop < 60, `de nieuwe bladzijde begint niet bovenaan (scroll ${na.top}, kop op ${Math.round(na.kop)} px)`);
      t.klopt(na.tekst > 20, "de nieuwe bladzijde is leeg");
      const veer = await f.locator("#R").evaluate(el => getComputedStyle(el).overscrollBehaviorY);
      t.klopt(veer === "none", `de bladzijde veert nog door (overscroll-behavior: ${veer})`);
      await t.beeld("na-bladeren-vanaf-onderaan");
  } },
  /* 6 december 2026 (video Tom 14:06): bij het begin van het omslaan flitste de kleur, omdat het omslaande blad er anders
     uitzag dan de bladzijde (geen donkere randen, rugschaduw, bladranden en een donker laagje vanaf het eerste beeldje).
     Het blad wordt hier in de beginstand vastgezet en vergeleken met de bladzijde ervoor: dat hoort vrijwel gelijk te zijn. */
  { naam: "bibliotheek-omslaan-zonder-flits", op: ["telefoon", "laptop"], thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(9000);
      const link = f.locator("#R [data-soort]").first();
      for (let i = 0; i < 4 && !(await link.count()); i++){ await f.locator("#volg").click(); await t.wacht(1600); }
      await link.click(); await t.wacht(1800);
      await f.locator("#R").evaluate(el => { el.scrollTop = 120; }); await t.wacht(600);
      const vak = await f.locator("#pR").boundingBox();
      const clip = { x: vak.x + 2, y: vak.y + 2, width: vak.width - 4, height: vak.height - 4 };
      const voor = (await t.page.screenshot({ clip })).toString("base64");
      /* klok stilzetten: het blad wordt opgebouwd maar beweegt niet (= beginstand) */
      await f.locator("body").evaluate(() => { window.requestAnimationFrame = () => 0; });
      await f.locator("#volg").click(); await t.wacht(400);
      t.klopt(await f.locator("#leaf.aan, #pR .oor").count() === 1, "het omslaande blad verschijnt niet");   // telefoon: ezelsoor (.oor), laptop: 3D-blad
      const na = (await t.page.screenshot({ clip })).toString("base64");
      const d = await t.page.evaluate(async ([a, b]) => {
        const laad = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = "data:image/png;base64," + s; });
        const [ia, ib] = await Promise.all([laad(a), laad(b)]);
        const c = document.createElement("canvas"); c.width = ia.width; c.height = ia.height; const x = c.getContext("2d");
        x.drawImage(ia, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data;
        x.drawImage(ib, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data;
        let som = 0, helder = 0;
        for (let i = 0; i < da.length; i += 4){ for (let k = 0; k < 3; k++){ som += Math.abs(da[i+k] - db[i+k]); helder += db[i+k] - da[i+k]; } }
        const n = da.length / 4 * 3; return { gem: som / n, helder: helder / n };
      }, [voor, na]);
      t.klopt(d.gem < 1.6 && Math.abs(d.helder) < 1, `het blad ziet er bij de start anders uit dan de bladzijde (gemiddeld verschil ${d.gem.toFixed(2)}, helderheid ${d.helder.toFixed(2)})`);
  } },
  /* 6 december 2026 (video Tom 14:06): (1) vegen naar de volgende bladzijde terwijl de pagina nog naloopt: iOS breekt de
     aanraking dan af (touchcancel), die moet ook tellen; (2) de tekst vervaagt aan de kant waar nog meer staat. */
  { naam: "bibliotheek-vegen-en-vervagen", op: ["telefoon"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(9000);
      const link = f.locator("#R [data-soort]").first();
      for (let i = 0; i < 4 && !(await link.count()); i++){ await f.locator("#volg").click(); await t.wacht(1600); }
      await link.click(); await t.wacht(1800);
      const v1 = await f.locator("#R").evaluate(el => [el.classList.contains("vg-boven"), el.classList.contains("vg-onder")]);
      t.klopt(!v1[0] && v1[1], `bovenaan een lange bladzijde hoort alleen de onderkant te vervagen (${v1})`);
      const v2 = await f.locator("#R").evaluate(el => new Promise(r => { el.scrollTop = el.scrollHeight;
        setTimeout(() => r([el.classList.contains("vg-boven"), el.classList.contains("vg-onder")]), 200); }));
      t.klopt(v2[0] && !v2[1], `onderaan hoort alleen de bovenkant te vervagen (${v2})`);
      const voor = await f.locator("#R h2").first().innerText();
      await f.locator("#toneel").evaluate(el => {
        const raak = (x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
        el.dispatchEvent(new TouchEvent("touchstart", { touches: [raak(320, 400)], changedTouches: [raak(320, 400)], bubbles: true }));
        el.dispatchEvent(new TouchEvent("touchmove", { touches: [raak(200, 410)], changedTouches: [raak(200, 410)], bubbles: true }));
        el.dispatchEvent(new TouchEvent("touchmove", { touches: [raak(110, 415)], changedTouches: [raak(110, 415)], bubbles: true }));
        el.dispatchEvent(new TouchEvent("touchcancel", { touches: [], changedTouches: [raak(110, 415)], bubbles: true }));
      });
      await t.wacht(1800);
      const na = await f.locator("#R h2").first().innerText();
      t.klopt(na !== voor, `een veeg die iOS afbreekt (tijdens naloop) slaat de bladzijde niet om (bleef ${voor})`);
  } },
  /* 6 december 2026, 2e ronde (video Tom 15:22: omslaan op de iPhone nog steeds een leeg blad en een ‘deur’ die
     dichtzwaait): op de telefoon slaat de bladzijde nu om als een ezelsoor in 2D. Eén kopie van de bladzijde (met tekst),
     geen 3D-strookjes. Hier wordt de klok stap voor stap bediend, zodat we halverwege kunnen kijken. */
  { naam: "bibliotheek-ezelsoor", op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(9000);
      const link = f.locator("#R [data-soort]").first();
      for (let i = 0; i < 4 && !(await link.count()); i++){ await f.locator("#volg").click(); await t.wacht(1600); }
      await link.click(); await t.wacht(1800);
      const naam1 = (await f.locator("#R h2").first().innerText()).trim();
      t.klopt(await f.locator("#vorigM").isVisible(), "op de telefoon hoort er een hoekje linksonder te zijn om terug te bladeren");
      t.klopt(await f.locator("#regknop").isVisible(), "bij een soort hoort de knop ‘Register’ in de kopbalk te staan");
      await t.beeld("soort");
      /* klok stap voor stap */
      await f.locator("body").evaluate(() => { window.__rij = []; window.requestAnimationFrame = cb => { window.__rij.push(cb); return 1; }; });
      const stap = ms => f.locator("body").evaluate((el, ms) => { const nu = (window.__t = (window.__t || 1000) + ms); const r = window.__rij; window.__rij = []; r.forEach(cb => cb(nu)); }, ms);
      await f.locator("#volg").click(); await t.wacht(100);
      t.klopt(await f.locator("#leaf.aan").count() === 0, "op de telefoon hoort het oude 3D-blad niet meer te verschijnen");
      t.klopt(await f.locator(".oor .kopie .zijde").count() === 1, "het omslaande blad hoort precies één kopie van de bladzijde te hebben");
      await stap(0); await stap(16);
      const tekst = await f.locator(".oor .kopie .zijde").innerText();
      t.klopt(tekst.includes(naam1), "het omslaande blad is leeg (de tekst van de bladzijde ontbreekt)");
      for (const [ms, naam] of [[250, "omslaan-1"], [250, "omslaan-2"], [250, "omslaan-3"], [250, "omslaan-4"]]){ await stap(ms); await t.page.waitForTimeout(80); await t.beeld(naam); }
      await stap(400); await stap(16);
      t.klopt(await f.locator(".oor").count() === 0, "na het omslaan hoort het ezelsoor weg te zijn");
      const naam2 = (await f.locator("#R h2").first().innerText()).trim();
      t.klopt(naam2 !== naam1, "de bladzijde is niet omgeslagen");
      /* terug met het hoekje linksonder */
      await f.locator("#vorigM").click(); await t.wacht(50); await stap(0);
      for (const [ms, naam] of [[350, "terug-1"], [350, "terug-2"]]){ await stap(ms); await t.page.waitForTimeout(80); await t.beeld(naam); }
      await stap(600); await stap(16);
      t.klopt((await f.locator("#R h2").first().innerText()).trim() === naam1, "het hoekje linksonder bladert niet terug naar de vorige soort");
      /* naar het register, met de soort gemarkeerd */
      await f.locator("#regknop").click(); await t.wacht(50); await stap(0); await stap(2000); await stap(16);
      t.klopt(await f.locator("#R .reg").count() === 1, "‘Register’ gaat niet naar het register");
      t.klopt(await f.locator("#R li.hier").count() === 1, "in het register hoort de soort waar je vandaan kwam gemarkeerd te zijn");
      t.klopt(!(await f.locator("#regknop").isVisible()), "in het register hoort de knop ‘Register’ weg te zijn");
      await t.beeld("register");
      /* een ‘niet in het spel’-pagina hoort nu compleet te zijn: wetenschappelijke naam, maten en ‘Waar en wanneer’ */
      await f.locator('#R [data-soort="niet:Bosvleermuis"]').click(); await t.wacht(50); await stap(0); await stap(2000); await stap(16);
      const niet = await f.locator("#R").evaluate(el => ({ wet: !!el.querySelector(".wet"), maten: !!el.querySelector(".maten"), koppen: [...el.querySelectorAll("h4")].map(h => h.innerText) }));
      t.klopt(niet.wet && niet.maten, `de pagina van de bosvleermuis mist de wetenschappelijke naam of de maten (${JSON.stringify(niet)})`);
      t.klopt(niet.koppen.length === 2 && !niet.koppen.some(k => /^I\./.test(k.trim())), `de koppen op een ‘niet in het spel’-pagina kloppen niet: ${niet.koppen}`);
      await t.beeld("niet-in-het-spel");
  } },

  /* bugjacht bibliotheek 6 december (2), na het ezelsoor: (1) op de telefoon zat in zes boeken een lege bladzijde ‘— ✦ —’
     tussen het register en de eerste soort; (2) ‘Register’ vanaf de woelrat sprong naar de regel ‘Molmuis, zie woelrat’ */
  { naam: "bibliotheek-register-telefoon", op: ["telefoon"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(1).click(); await t.wacht(9000);   // reptielen: één registerbladzijde
      await f.locator("#volg").click(); await t.wacht(1600);
      t.klopt(await f.locator("#R article").count() === 1, `na het register hoort meteen de eerste soort te komen, niet een lege bladzijde: ${(await f.locator("#R").innerText()).trim().slice(0, 40)}`);
      await f.locator("#terug").click(); await t.wacht(800);
      await f.locator(".rug").nth(0).click(); await t.wacht(9000);
      for (let i = 0; i < 6 && !(await f.locator('#R [data-soort="woelrat"]').count()); i++){ await f.locator("#volg").click(); await t.wacht(1600); }
      await f.locator('#R [data-soort="woelrat"]').last().click(); await t.wacht(1800);
      await f.locator("#regknop").click(); await t.wacht(1800);
      const hier = await f.locator("#R li.hier").evaluateAll(a => a.map(x => x.innerText.replace(/\s+/g, " ").trim()));
      t.klopt(hier.length === 1 && /^Woelrat/.test(hier[0]), `‘Register’ vanaf de woelrat markeert ${JSON.stringify(hier)} in plaats van de woelrat`);
      await f.locator("#volg").click(); await t.wacht(1600); await f.locator("#vorigM").click(); await t.wacht(1600);
      t.klopt(await f.locator("#R li.hier").count() === 0, "de markering hoort weg te zijn als je het register uit bent geweest");
  } },
  /* een korte bladzijde (alleen naam, familie, label en reden): geen lege koppen, maten of bron */
  { naam: "bibliotheek-korte-bladzijde", op: ["telefoon"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(9000);   // zoogdieren
      const sel = '#R [data-soort="niet:Grote rosse vleermuis"]';
      for (let i = 0; i < 8 && !(await f.locator(sel).count()); i++){ await f.locator("#volg").click(); await t.wacht(1600); }
      await f.locator(sel).last().click(); await t.wacht(1800);
      const tekst = await f.locator("#R").innerText(); await t.beeld("kort");
      t.klopt(/Grote rosse vleermuis/.test(tekst) && /Waarom niet in Vestigia/i.test(tekst), `korte bladzijde: ${tekst.trim().slice(0, 80)}`);
      t.klopt(!/Waar en wanneer|Bron:|undefined/i.test(tekst), "een korte bladzijde hoort geen lege onderdelen te tonen");
  } },
  /* bugjacht bibliotheek 6 december (2): op de laptop stond ‘Register’ ook naast het register zelf (register + lege
     bladzijde) en sloeg het blad dan om naar precies dezelfde dubbele bladzijde */
  { naam: "bibliotheek-register-laptop", op: ["laptop"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(1).click(); await t.wacht(9000);
      t.klopt(/✦/.test(await f.locator("#R").innerText()), "verwacht register + lege bladzijde op de eerste dubbele bladzijde");
      await f.locator("#regknop").click(); await t.wacht(200);
      t.klopt(await f.locator("#leaf.aan").count() === 0, "‘Register’ slaat om naar dezelfde dubbele bladzijde");
      t.klopt(/Register/.test(await f.locator("#L").innerText()), "het register staat niet meer links");
  } },

  /* 6 december 2026 (Tom koos optie 2): een telefoon dwars (of tablet) houdt het opengeslagen boek, maar slaat om met een
     2D-ezelsoor over twee bladzijden in plaats van het zware 3D-blad met twaalf strookjes */
  { naam: "bibliotheek-ezelsoor-dwars", op: ["liggend"], thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(9000);
      const voor = await f.locator("#R").innerText();
      await f.locator("#volg").click(); await t.wacht(400);
      t.klopt(await f.locator("#leaf.aan").count() === 0, "dwars hoort het oude 3D-blad niet meer te verschijnen");
      t.klopt(await f.locator(".oor2 .zijde").count() === 2, "het ezelsoor over twee bladzijden verschijnt niet (met voor- en achterkant)");
      await t.beeld("dwars-omslaan"); await t.wacht(1400);
      t.klopt(await f.locator(".oor2").count() === 0, "na het omslaan hoort het ezelsoor weg te zijn");
      const na = [await f.locator("#L").innerText(), await f.locator("#R").innerText()];
      t.klopt(na[1] !== voor && na.every(x => x.trim().length > 10), "na omslaan kloppen de bladzijden niet");
      await f.locator("#vorig").click(); await t.wacht(1800);
      t.klopt((await f.locator("#R").innerText()) === voor, "terugbladeren dwars komt niet terug op de vorige bladzijde");
  } },
  /* bugjacht bibliotheek: een telefoon draaien met een open boek (smal → breed) liet de linkerbladzijde leeg */
  { naam: "bibliotheek-draaien", op: ["telefoon"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(9000);
      await t.page.setViewportSize({ width: 844, height: 390 }); await t.wacht(800);
      const links = await f.locator("#L").evaluate(el => el.innerText.trim().length);
      t.klopt(links > 0, "na draaien is de linkerbladzijde leeg");
      await t.beeld("liggend");
      await t.page.setViewportSize({ width: 390, height: 844 }); await t.wacht(800);
      const rechts = await f.locator("#R").evaluate(el => el.innerText.trim().length);
      t.klopt(rechts > 0, "na terugdraaien is de bladzijde leeg");
  } },

  /* bugjacht bibliotheek: een melding (‘Kies eerst een spelersnaam …’) liep op een telefoon aan beide kanten van het scherm af */
  { naam: "bibliotheek-melding-past", op: ["telefoon"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".la").first().click(); await t.wacht(700);
      const r = await f.locator(".melding").evaluate(el => { const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, w: innerWidth }; });
      await t.beeld("melding");
      t.klopt(r.l >= 0 && r.r <= r.w, `de melding past niet op het scherm (${Math.round(r.l)}–${Math.round(r.r)} van ${r.w} px)`);
  } },

  /* bugjacht bibliotheek: de terugknop van Android sloot de hele app in plaats van de bibliotheek */
  { naam: "bibliotheek-terugknop", op: ["telefoon"], stappen: async t => {
      await t.app(() => Bibliotheek.open()); await t.wacht(1500);
      const f = t.page.frameLocator(".bieblaag iframe");
      await f.locator(".rug").nth(0).click(); await t.wacht(9000);
      await t.page.goBack().catch(() => {}); await t.wacht(800);
      t.klopt(await t.app(() => typeof S !== "undefined"), "de terugknop verliet de app");
      const st = await f.locator("body").evaluate(() => document.body.classList.contains("open"));
      t.klopt(!st, "na de terugknop hoort het boek dicht te gaan (terug naar de kast)");
      t.klopt(await t.page.locator(".bieblaag").isVisible(), "na één keer terug hoort de kast nog open te staan");
      await t.page.goBack().catch(() => {}); await t.wacht(800);
      t.klopt(await t.app(() => typeof S !== "undefined"), "de tweede terugknop verliet de app");
      t.klopt(!(await t.page.locator(".bieblaag").isVisible()), "na twee keer terug hoort de bibliotheek dicht te zijn");
      /* via het menu: het menu haalt eerst zijn eigen stap weg, daarna hoort terug nog steeds alleen de bibliotheek te sluiten */
      await t.klik("#menuBtn"); await t.klik("#menuBieb"); await t.wacht(1500);
      t.klopt(await t.page.locator(".bieblaag").isVisible(), "de bibliotheek gaat niet open via het menu");
      await t.page.goBack().catch(() => {}); await t.wacht(800);
      t.klopt(await t.app(() => typeof S !== "undefined"), "terug na openen via het menu verliet de app");
      t.klopt(!(await t.page.locator(".bieblaag").isVisible()), "terug na openen via het menu sluit de bibliotheek niet");
      /* sluiten met de knop laat geen losse stap achter: daarna is de app gewoon de app */
      await t.app(() => Bibliotheek.open()); await t.wacht(800);
      await f.locator("#terug").click(); await t.wacht(600);
      t.klopt(!(await t.page.locator(".bieblaag").isVisible()), "‘‹ Vestigia’ sluit de bibliotheek niet");
      t.klopt(await t.app(() => !(history.state && history.state.vestigiaBieb)), "na sluiten met de knop blijft er een stap van de bibliotheek in de geschiedenis");
  } },

  { naam: "dagcasus-expert-vangnet", stappen: async t => {
      await t.ervaren(); await t.klik("#modeExpert"); await t.sluitPopups();
      let s = await t.stand(); t.klopt(s.expert, "expert staat niet aan");
      await t.gok(await t.fout(0));
      s = await t.stand(); t.klopt(s.status === "playing" && s.revealed === 5, "na een foute expertgok hoort het vangnet open te gaan (alles open, nog één gok)");
      await t.gok(await t.doel());
      s = await t.stand(); t.klopt(s.status === "won", "de vangnetgok is niet goedgerekend");
      const punten = await t.app(() => points()); t.klopt(punten === 1, `vangnet hoort 1 punt te geven, niet ${punten}`);
  } },

  /* update 220: alles start in klassiek. Een oude blijvende voorkeur voor expert telt niet meer; een keuze geldt
     bij oefenen en duels alleen tot de app opnieuw opent, de dagcasus opent altijd in klassiek. */
  { naam: "modus-start-klassiek", op: ["telefoon"], stappen: async t => {
      await t.app(() => localStorage.setItem("vestigia:expert", "1"));
      await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      let s = await t.stand(); t.klopt(s.mode === "daily" && !s.expert, "de dagcasus hoort in klassiek te openen, ook met een oude voorkeur voor expert");
      t.klopt(await t.app(() => localStorage.getItem("vestigia:expert") === null), "de oude voorkeur vestigia:expert is niet opgeruimd");
      await t.ervaren(); await t.klik("#modeExpert"); await t.sluitPopups();
      s = await t.stand(); t.klopt(s.expert, "wisselen naar expert vóór de eerste stap hoort nog te kunnen");
      await t.speelkring("oefen"); await t.sluitPopups();
      s = await t.stand(); t.klopt(s.mode === "free" && s.expert, "in dezelfde sessie hoort de gekozen modus (expert) mee te gaan naar oefenen");
      await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      await t.speelkring("dag"); await t.sluitPopups();
      s = await t.stand(); t.klopt(s.mode === "daily" && !s.expert, "na opnieuw openen hoort de dagcasus weer in klassiek te staan");
      t.klopt(await t.app(() => pref.expert === false), "na opnieuw openen hoort de keuze voor oefenen en duels weer klassiek te zijn");
  } },

  /* update 176 stap 3: melding ‘Privacy en leerwinst’ (twee stappen, knop naar Spelregels) en de vaste tekst in Spelregels */
  { naam: "privacy-leerwinst", thema: ["licht", "donker"], datum: "2026-12-28T12:00:00", stappen: async t => {
      await t.sluitPopups();
      t.app(() => { Nieuw.toon(Nieuw.ONDERDELEN.find(o => o.id === "leerwinst2027")); });
      await t.zie("#wachtPop .nw-stap", "de melding ‘Privacy en leerwinst’"); await t.beeld("melding-1");
      await t.klik("#nwVolg"); await t.beeld("melding-2");
      await t.klik("#nwActie"); await t.wacht(400);
      await t.zie("#helpPrivacy", "het kopje ‘Privacy en leerwinst’ in Spelregels"); await t.beeld("spelregels");
  } },
  { naam: "privacy-leerwinst-nieuw", url: "?uiterlijk=nieuw", thema: ["licht", "donker"], datum: "2027-01-09T12:00:00", stappen: async t => {
      await t.sluitPopups();
      t.app(() => { Nieuw.toon(Nieuw.ONDERDELEN.find(o => o.id === "leerwinst2027")); });
      await t.zie("#wachtPop .nw-stap", "de melding ‘Privacy en leerwinst’"); await t.beeld("melding-1");
      await t.klik("#nwVolg"); await t.beeld("melding-2");
      await t.klik("#nwActie"); await t.wacht(400); await t.beeld("spelregels");
  } },
  /* tweelingsoort (bijv. bosmuis / grote bosmuis): alle waarnemingen gaan open en de gok telt niet als poging.
     De dagcasus van VANDAAG heeft geen tweeling, dus deze test speelt een oefencasus met een soort die er wel een heeft. */
  { naam: "tweelingsoort", stappen: async t => {
      await t.speelkring("oefen"); await t.sluitPopups();
      const tw = await t.app(() => {
        const doel = TARGETS.find(s => s.twin && BY_ID.get(s.twin) && KIESBAAR.includes(BY_ID.get(s.twin)));
        S = newGame("free", false, doel.id, 0, 0); render();
        return BY_ID.get(doel.twin).n;
      });
      await t.gok(tw);
      const s = await t.stand();
      t.klopt(s.revealed === 5 && s.status === "playing", `na de tweelingsoort horen alle waarnemingen open te staan en hoort de casus door te gaan (nu ${s.revealed}, ${s.status})`);
      t.klopt(await t.app(() => usedTries()) === 0, "de tweelinggok telde als poging");
      await t.beeld("tweeling");
  } },

  /* update 81b: per situatie meerdere wolkjes; Vesti kiest er één, nooit twee keer achter elkaar dezelfde */
  /* 22 december 2026: het wolkje was de eerste 0,6 s onzichtbaar en daarna half doorzichtig; nu meteen dekkend */
  { naam: "vesti-wolkje-meteen-dekkend", url: "?vesti=demo&uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      await t.sluitPopups();
      const op = await t.app(async () => { Uitleg.start(); const uit = []; for (let i = 0; i < 40; i++){ await new Promise(r => requestAnimationFrame(r)); const w = document.querySelector(".vesti-wolk"); if (w) uit.push(+getComputedStyle(w).opacity); } return uit; });
      t.klopt(op.length > 5 && Math.min(...op) === 1, "het wolkje is niet meteen dekkend: " + op.slice(0, 10).join(" "));
      await t.wacht(700); await t.beeld("wolkje");
  } },
  { naam: "vesti-wolkjes-afwisselen", url: "?vesti=demo", op: ["telefoon"], stappen: async t => {
      const fout = await t.app(() => Object.entries(VESTI_WOLKJES).flatMap(([id, l]) =>
        !Array.isArray(l) || !l.length ? [id + ": geen lijst"] : l.filter(w => !w.tekst || !VESTI_TEKENING.kijkt[w.gezicht] || !VESTI_TEKENING.opzij[w.gezicht] || !["spraak", "gedachte"].includes(w.soort)).map(w => id + ": " + w.tekst)));
      t.klopt(!fout.length, "wolkjes zonder tekening of soort: " + fout.join(" · "));
      for (const id of ["push", "nachtegaal", "nachtegaal-vanjou", "week", "tweeling"])
        t.klopt(await t.app(i => (VESTI_WOLKJES[i] || []).length >= 2, id), `geen afwisselende wolkjes voor ‘${id}’`);
      /* tweelingsoort (uitleg via ‘Wat is een tweelingsoort?’): het wolkje is een van de teksten,
         en na herladen een andere tekst dan de vorige keer */
      const tweeling = async () => {
        await t.speelkring("oefen"); await t.sluitPopups();
        await t.app(() => Spelen.tweeling());
        await t.zie(".vesti-wolk", "het wolkje van Vesti bij de tweelingsoort");
        return t.app(() => document.querySelector(".vesti-wolk").textContent);
      };
      const een = await tweeling();
      t.klopt(await t.app(w => VESTI_WOLKJES.tweeling.some(x => x.tekst === w), een), "het wolkje is geen van de tweelingteksten: " + een);
      await new Promise(r => setTimeout(r, 1200));   // het wolkje verschijnt na 0,6 s
      await t.beeld("vesti-wolkje");
      await t.app(() => location.reload()); await new Promise(r => setTimeout(r, 2000));
      const twee = await tweeling();
      t.klopt(een !== twee, "twee keer achter elkaar hetzelfde wolkje: " + een);
  } },

  /* update 81b: ook bij de nachtegaal (en de pushvraag) praat Vesti mee, want die meldingen komen na 1 januari nog terug */
  ...[["kans", "nachtegaal"], ["vanjou", "nachtegaal-vanjou"]].map(([stap, id]) => ({ naam: "vesti-wolkje-" + id, url: `?vesti=demo&nachtegaal=demo&stap=${stap}`,
    thema: ["licht", "donker"], stappen: async t => {
      await t.zie("#wachtPop .vesti-wolk, .vesti-wolk", "het wolkje van Vesti bij de nachtegaal");
      const w = await t.app(() => document.querySelector(".vesti-wolk").textContent);
      t.klopt(await t.app(([i, x]) => VESTI_WOLKJES[i].some(v => v.tekst === x), [id, w]), `het wolkje hoort bij ‘${id}’, maar is: ${w}`);
      await t.wacht(1200); await t.beeld("nachtegaal");
  } })),

  /* update 111: de uitslag van de dagcasus mag niet blijven staan als je daarna gaat oefenen */
  { naam: "oefenen-na-dagcasus-geen-oude-uitslag", stappen: async t => {
      await t.gok(await t.doel()); await t.sluitPopups();
      await t.zie("#resultWrap", "de uitslag van de dagcasus");
      /* de uitslag een tweede keer laten tekenen (naar het Vestiarium en terug), zoals bij de fout van 23 november */
      await t.tab("dex"); await t.sluitPopups();
      await t.speelkring("dag"); await t.sluitPopups();
      await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
      const s = await t.stand(); t.klopt(s.mode === "free" && s.status === "playing", "oefenen is niet gestart");
      await t.nietZie("#resultWrap", "de oude uitslag");
      await t.gok(await t.fout(0));
      await t.zie("#tipList li, #gridBody tr, #gridCards > *", "de vergelijking van je gok");
      await t.beeld("oefenen");
  } },

  /* update 117 (c): de oefenkeuze blijft staan na een casus, na wegklikken en via Spelen › Oefenen (speler, 27 november) */
  /* update 187 + 176 (SQL 083): elk gespeeld spel krijgt in het logboek de casusversie (v) en het begin van de casus (b).
     Een dagcasus die je opent, wegklikt en later afmaakt, houdt het begin van de eerste keer (via de bewaarde stand). */
  { naam: "logboek-casusversie-en-begin", op: ["telefoon"], stappen: async t => {
      t.klopt(await t.app(() => casusVersie("aardmuis", 2) === 4 && casusVersie("aardmuis", 0) === 1 && casusVersie("das", 3) === 1),
        "casusVersie: aardmuis casus 3 hoort versie 4, de casussen zonder wijziging versie 1");
      const b0 = await t.app(() => S.b);
      await t.gok(await t.fout(0)); await t.sluitPopups();
      await t.page.clock.runFor(90 * 1000); await t.wacht(200);
      await t.speelkring("oefen"); await t.wacht(300); await t.sluitPopups();
      await t.app(() => geefOp()); await t.wacht(200); await t.sluitPopups();
      await t.speelkring("dag"); await t.wacht(300); await t.sluitPopups();
      t.klopt(await t.app(() => S.b) === b0, "de dagcasus kreeg na wegklikken een nieuw begin");
      await t.gok(await t.doel()); await t.sluitPopups();
      const log = await t.app(() => store.get().log.map(e => ({ m: e.m, s: e.s, k: e.k, v: e.v, b: e.b, t: e.t })));
      const dag = log.find(e => e.m === "daily"), oef = log.find(e => e.m === "free");
      t.klopt(dag && dag.b === b0 && dag.t - dag.b >= 90000 && dag.v === (dag.s === "aardmuis" && dag.k === 2 ? 3 : 1),
        "dagcasus in het logboek zonder goed begin of versie: " + JSON.stringify(dag));
      t.klopt(oef && oef.b > 0 && oef.b <= oef.t && oef.v >= 1, "oefencasus in het logboek zonder begin of versie: " + JSON.stringify(oef));
  } },

  /* update 229: elke volledige naam (en wetenschappelijke naam) die je typt, is met Enter meteen je gok */
  { naam: "zoeken-exacte-naam-is-geselecteerd", op: ["laptop"], stappen: async t => {
      const mis = await t.app(() => KIESBAAR.flatMap(s => [s.n, s.s].filter(naam => {
        $("gInput").value = naam; openOpts(); return !optList[optIdx] || optList[optIdx].id !== matchExact(naam); })));
      t.klopt(!mis.length, `Enter kiest een andere soort bij: ${mis.join(", ")}`);
      for (const naam of ["Bever", "Veldmuis"]){
        await t.app(() => { closeOpts(); $("gInput").value = ""; });
        const voor = (await t.stand()).guesses;
        if (await t.app(n => BY_ID.get(S.target).n !== n, naam)){
          await t.gok(naam);
          t.klopt((await t.stand()).guesses === voor + 1, `${naam} typen en Enter telt niet als gok`);
        }
      }
  } },

  /* controle 22 dec: een soort die je al gokte nog eens typen + Enter mag nooit een andere soort in het veld zetten */
  { naam: "zoeken-al-gegokte-soort", op: ["laptop"], stappen: async t => {
      for (const naam of ["Das", "Bever", "Veldmuis"]){
        await t.app(() => { S.target = "egel"; S.guesses = []; S.revealed = 1; S.status = "playing"; render(); });
        await t.gok(naam); await t.page.locator("#gInput").fill(naam);
        t.klopt(await t.app(() => optIdx === -1), `${naam}: er is een andere soort geselecteerd`);
        await t.page.locator("#gInput").press("Enter"); await t.wacht(200);
        const r = await t.app(() => ({ n: S.guesses.length, veld: $("gInput").value, tekst: $("msg").textContent }));
        t.klopt(r.n === 1 && r.veld === "" && /al geprobeerd/.test(r.tekst), `${naam} nog eens + Enter: ${JSON.stringify(r)}`);
      }
  } },

  { naam: "oefenen-keuze-blijft-staan", op: ["telefoon"], stappen: async t => {
      await t.gok(await t.doel()); await t.sluitPopups();
      await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
      await t.app(() => geefOp()); await t.wacht(200);      // een lopende casus moet eerst af (82 b)
      await t.app(() => { $("oefenKader").open = true; $("oefenKader").querySelector(`[data-g="B"]`).click(); $("spStart").click(); });   // update 120: eerst kiezen, dan starten
      await t.wacht(300); await t.sluitPopups();
      let k = await t.app(() => S.groep);
      t.klopt(k === "B", `kiezen voor vogels gaf groep ${k}`);
      await t.app(() => geefOp()); await t.wacht(300); await t.sluitPopups();
      await t.tab("dex"); await t.sluitPopups();
      await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
      k = await t.app(() => ({ g: S.groep, m: S.mode, s: BY_ID.get(S.target).g }));
      t.klopt(k.m === "free" && k.g === "B", `na wegklikken weer ${k.g || "alle soorten"} in plaats van vogels`);
      await t.page.reload(); await t.wacht(800); await t.sluitPopups();
      await t.app(() => geefOp()); await t.wacht(200);
      await t.app(() => { S = Object.assign({}, S, { mode: "daily" }); });
      await t.app(() => goFree()); await t.wacht(300); await t.sluitPopups();
      k = await t.app(() => S.groep);
      t.klopt(k === "B", `na herladen weer ${k || "alle soorten"} in plaats van vogels`);
  } },

  /* update 120: een andere keuze start geen casus meer; eerst kiezen, dan ‘Start oefencasus’. Op slot zolang een casus
     loopt. Na de dagcasus ‘Of kies zelf wat je oefent’: het kader zonder casus. */
  { naam: "oefenen-eerst-kiezen-dan-starten", thema: ["licht", "donker"], stappen: async t => {
      await t.gok(await t.doel()); await t.sluitPopups();
      await t.app(() => $("vdKies").click()); await t.wacht(300);
      let k = await t.app(() => ({ kiezen: document.body.classList.contains("kiezen"), m: S.mode, start: !!$("spStart") }));
      t.klopt(k.kiezen && k.m === "daily" && k.start, `na ‘kies zelf’ geen kiesscherm (${JSON.stringify(k)})`);
      await t.app(() => $("oefenKader").querySelector(`[data-g="B"]`).click()); await t.wacht(200);
      k = await t.app(() => S.mode);
      t.klopt(k === "daily", "een keuze startte meteen een casus");
      await t.app(() => $("spStart").click()); await t.wacht(300); await t.sluitPopups();
      k = await t.app(() => ({ m: S.mode, g: S.groep, slot: $("oefenKader").querySelector("[data-g]").disabled, start: !!$("spStart") }));
      t.klopt(k.m === "free" && k.g === "B", `Start gaf ${k.m}/${k.g}`);
      t.klopt(k.slot && !k.start, "het kader staat niet op slot terwijl de casus loopt");
      const doel = await t.app(() => S.target);
      await t.app(() => geefOp()); await t.wacht(200);
      await t.app(() => $("oefenKader").querySelector(`[data-g="Z"]`).click()); await t.wacht(200);
      k = await t.app(() => ({ t: S.target, s: S.status }));
      t.klopt(k.t === doel && k.s !== "playing", "na een afgeronde casus startte een keuze toch een casus");
      await t.app(() => startFree()); await t.wacht(300); await t.sluitPopups();
      k = await t.app(() => S.groep);
      t.klopt(k === "Z", `‘Nieuwe casus’ gebruikte ${k} in plaats van de nieuwe keuze`);
  } },

  /* update 117 (d): mis je in je keuze minder dan 5 soorten, dan zegt het oefenkader waarom je ook bekende soorten krijgt */
  { naam: "oefenen-weinig-open-uitleg", thema: ["licht", "donker"], stappen: async t => {
      await t.gok(await t.doel()); await t.sluitPopups();
      await t.app(() => {
        const st = store.get(); st.dex = st.dex || {};
        const vogels = TARGETS.filter(x => x.g === "B" && oefenbaar(x.id));
        vogels.slice(3).forEach(x => { st.dex[x.id] = Object.assign({ seen: 1, ks: [0] }, st.dex[x.id] || {}, { w: 1 }); });
        vogels.slice(0, 3).forEach(x => { delete st.dex[x.id]; });
        store.set(st); localStorage.setItem("vestigia:oefenen", JSON.stringify({ g: "B", nieuw: true }));
      });
      await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
      await t.app(() => { $("oefenKader").open = true; window.scrollTo(0, 0); }); await t.wacht(300);
      await t.beeld("oefenkader-weinig-open");
      await t.zie(".spklein", "de uitleg bij minder dan 5 open soorten");
  } },

  /* update 121: minder dan 5 open soorten krijgen voorrang, maar altijd gemengd tot minstens 5 met lijkers en tweelingen,
     binnen de gekozen oefengroep (Tom, 28 november) */
  { naam: "oefenen-gericht-met-lijkers", op: ["telefoon"], stappen: async t => {
      const r = await t.app(() => {
        const st = store.get(); st.dex = st.dex || {};
        const vogels = TARGETS.filter(x => x.g === "B" && oefenbaar(x.id));
        vogels.forEach(x => { st.dex[x.id] = Object.assign({ seen: 1, ks: [0] }, st.dex[x.id] || {}, { w: 1 }); });
        const open = vogels.filter(x => x.x || x.twin).slice(0, 2);
        open.forEach(x => { delete st.dex[x.id]; });
        store.set(st);
        const tel = new Map();
        for (let i = 0; i < 400; i++){ const c = randomFree(null, { g: "B", nieuw: true }); tel.set(c.id, (tel.get(c.id) || 0) + 1); }
        const ids = [...tel.keys()];
        return { open: open.map(x => x.id), ids, buiten: ids.filter(id => BY_ID.get(id).g !== "B"),
          aandeelOpen: open.reduce((a, x) => a + (tel.get(x.id) || 0), 0) / 400 };
      });
      t.klopt(r.ids.length >= 5, `de keuze bestaat uit ${r.ids.length} soorten, moet minstens 5 zijn`);
      t.klopt(r.ids.length <= 8, `de keuze bestaat uit ${r.ids.length} soorten; dat is geen gerichte keuze meer`);
      t.klopt(r.open.every(id => r.ids.includes(id)), "een open soort kwam nooit voorbij");
      t.klopt(!r.buiten.length, `bij Vogels kwamen andere soorten voorbij: ${r.buiten.join(", ")}`);
      t.klopt(r.aandeelOpen > 0.25, `open soorten krijgen geen voorrang (aandeel ${r.aandeelOpen})`);
  } },

  /* update 117 (h): de uitslag zegt waarom een oefencasus in één keer goed niet meetelt voor de XP-boost */
  { naam: "oefenen-boost-telt-niet-uitleg", datum: "2026-11-26T10:00:00", thema: ["licht", "donker"], stappen: async t => {
      await t.gok(await t.doel()); await t.sluitPopups();
      await t.speelkring("oefen"); await t.wacht(400); await t.sluitPopups();
      await t.app(() => { const st = store.get(); st.log = (st.log || []).concat({ t: S.t - 2 * 864e5, m: "free", s: S.target, k: 0, x: false, w: true, p: 1, c: 1, tw: 0, f: [] }); store.set(st); });
      await t.gok(await t.doel()); await t.wacht(600); await t.sluitPopups();
      await t.app(() => { const b = document.querySelector(".boostnee"); if (b) b.scrollIntoView({ block: "center" }); }); await t.wacht(600);
      await t.beeld("uitslag-boost-telt-niet");
      await t.zie(".boostnee", "de uitleg waarom de XP-boost niet telt");
  } },

  /* update 117 (a): afgelopen duels op volgorde van afloop */
  /* rij 182: duelklok. Donderdag 26 november 15:00, dus 48 uur doordeweeks = maandag 15:00 */
  { naam: "duelklok", url: "?duel=demo&uiterlijk=nieuw", thema: ["licht", "donker"], datum: "2026-11-26T15:00:00+01:00", stappen: async t => {
      await t.sluitPopups();
      await t.app(() => {
        localStorage.setItem("vestigia:nieuw:duel23", "1");
        const u = 36e5, nu = Date.now(), ik = (online.player() || { name: "Jij" }).name, R = ["das", "otter", "adder"].map(s => ({ s, k: 0 }));
        const sp = (n, won) => Array.from({ length: n }, (_, r) => ({ r, won, tries: won ? 1 : 5, clues: 1, ms: 9000, punten: won ? 5 : 0 }));
        const d = (id, o) => Object.assign({ id, code: id, expert: false, rondes: R, status: "bezig", link: false, gemaakt: nu, start: nu, spel: {} }, o);
        sessionStorage.setItem("vestigia:demo:server", JSON.stringify({ duels: [
          d("nieuw", { uitdager: "Joris", tegenstander: ik }),
          d("bezig", { uitdager: "Ilse", tegenstander: ik, aangenomen: nu - 30 * u, gemaakt: nu - 40 * u, spel: { [ik]: sp(1, true) } }),
          d("wacht", { uitdager: ik, tegenstander: "Sanne", spel: { [ik]: sp(3, true) } }),
          d("laat", { uitdager: "Femke", tegenstander: ik, status: "klaar", aangenomen: nu - 99 * u, gemaakt: nu - 120 * u, klaar: nu - u, winnaar: "Femke", gezien_t: true, spel: { Femke: sp(3, false), [ik]: sp(2, true) } }),
          d("nietaan", { uitdager: ik, tegenstander: "Daan", status: "verlopen", gemaakt: nu - 150 * u, klaar: nu - 2 * u }),
          d("beide", { uitdager: ik, tegenstander: "Bram", status: "verlopen", aangenomen: nu - 140 * u, gemaakt: nu - 150 * u, klaar: nu - 3 * u, spel: { [ik]: sp(1, true) } }) ] }));
        Duel.open(); });
      await t.wacht(900); await t.sluitPopups();
      await t.page.locator("#duelBody [data-du=weiger]").waitFor({ state: "visible", timeout: 15000 }); await t.sluitPopups();   // trage machine: de openingsanimatie staat er nog over
      const tx = await t.page.locator("#duelBody").innerText();
      for (const [re, wat] of [[/Joris daagt je uit\s+klassiek · drie casussen\s+Aannemen kan tot maandag 15:00/, "eindtijd om aan te nemen, over het weekend"], [/casus 2 van 3\s+Nog 18 uur/, "resterende tijd om te spelen"],
        [/Wacht op Sanne[\s\S]*nog niet aangenomen\s+Aannemen kan tot maandag 15:00/, "wachten op aannemen"], [/Verloren van Femke[\s\S]*je was niet op tijd klaar/, "verlies op tijd"],
        [/Daan nam het duel niet aan/, "niet aangenomen"], [/Geen van jullie was op tijd klaar/, "allebei te laat"]]) t.klopt(re.test(tx), `${wat} ontbreekt: ${tx.slice(0, 900)}`);
      t.klopt(await t.app(() => document.querySelectorAll('[data-du="weiger"]').length) === 1, "Afwijzen hoort alleen bij een duel dat je nog niet aannam");
      await t.beeld("lijst");
      await t.nietZie("#duelRegels", "de volledige regels vóór een tik op het vraagteken"); await t.sluitPopups();
      if (await t.page.locator("#duelPop").isVisible()) await t.klik("#duPopX");      // trage machine: de uitdaging kan er nog overheen komen
      await t.klik("#duelVraag");
      t.klopt(/allebei te laat, dan vervalt het/.test(await t.page.locator("#duelRegels").innerText()), "de volledige regels staan niet achter het vraagteken");
      await t.beeld("regels"); await t.klik("#duelVraag"); await t.nietZie("#duelRegels", "de regels na nog een tik");
      await t.app(() => document.querySelector(".duelsec:last-of-type").scrollIntoView()); await t.beeld("afgelopen");
      /* de uitslag bij te laat: uitleg, geen eikels */
      await t.app(() => document.querySelector('[data-du="onthul"][data-id="laat"]').click()); await t.wacht(4500);
      const ut = await t.page.locator("#duelPopBody").innerText();
      t.klopt(/Femke wint/i.test(ut) && /niet op tijd klaar/.test(ut) && !/eikel/.test(ut) && !/\b(10|0)\s*\n?\s*punten/i.test(ut) && ut.search(/niet op tijd klaar/) < ut.search(/casus 1/i), `uitslag bij te laat klopt niet: ${ut}`);
      await t.beeld("te-laat"); await t.klik("#duPopSluit");
      /* openen = aannemen: de speelklok begint, en afwijzen kan niet meer */
      await t.app(() => document.querySelector('[data-du="speel"][data-id="nieuw"]').click()); await t.wacht(900);
      t.klopt((await t.stand()).mode === "duel", "de duelcasus is niet geopend");
      await t.app(() => { Duel.open(); }); await t.wacht(900);
      t.klopt(await t.app(() => !document.querySelector('[data-du="weiger"]')), "na het openen kun je nog afwijzen");
      /* na de klok begint een duel niet meer */
      await t.page.clock.setFixedTime(new Date("2026-12-10T12:00:00+01:00"));
      await t.app(() => showGame()); await t.app(() => { S.mode = "daily"; Duel.speel({ id: "x", rondes: ["das", "otter", "adder"].map(s => ({ s, k: 0 })), mijn: [], verloopt: Date.now() - 1000 }); });
      t.klopt(await t.app(() => S.mode !== "duel"), "een verlopen duel begint toch");
      /* ook niet als de server het duel al sloot terwijl de eindtijd nog niet om is (bijv. de ander verwijderde zijn account) */
      await t.app(() => { S.mode = "daily"; Duel.speel({ id: "y", status: "verlopen", rondes: ["das", "otter", "adder"].map(s => ({ s, k: 0 })), mijn: [], verloopt: Date.now() + 36e5 }); });
      t.klopt(await t.app(() => S.mode !== "duel"), "een gesloten duel begint toch");
      /* sluit de server het duel terwijl je aan je derde casus zit, dan belooft de app geen uitslag meer */
      await t.app(() => { Duel.speel({ id: "z", status: "bezig", regels: 2, aangenomen: true, tegen: "Bram", rondes: ["das", "otter", "adder"].map(s => ({ s, k: 0 })), mijn: [{ r: 0 }, { r: 1 }], verloopt: Date.now() + 36e5 }); });
      const na = await t.app(() => { const d = { id: "z", status: "verlopen", regels: 2, tegen: "Bram", mijn: [{ r: 0 }, { r: 1 }], hun: [] }; Duel._zetHuidig(d); const x = document.createElement("div"); x.innerHTML = Duel.vervolg(); return x.innerText; });
      t.klopt(/afgelopen|tijd voor dit duel is om/.test(na) && !/De uitslag zie je/.test(na), "tekst na de derde casus in een vervallen duel: " + na);
  } },
  { naam: "duelklok-teksten", url: "?duel=demo&uiterlijk=nieuw", thema: ["licht", "donker"], datum: "2026-11-26T15:00:00+01:00", stappen: async t => {
      await t.speelkring("spelersduel");
      /* de uitleg bij de eerste keer: stap 2 noemt de nieuwe klok */
      await t.page.locator("button", { hasText: /^Volgende$/ }).filter({ visible: true }).first().click(); await t.wacht(400);
      t.klopt(await t.app(() => /48 uur om een uitdaging aan te nemen/.test(document.body.innerText)), "de nieuwe regels staan niet in de duel-uitleg");
      await t.beeld("uitleg"); await t.sluitPopups();
      await t.page.reload({ waitUntil: "load" }); await t.wacht(3000);
      await t.zie("#duelPop", "de pop-up met de uitdaging");
      t.klopt(/Aannemen kan tot maandag 12:00\. Tik je op ‘Speel nu’, dan heb je 48 uur/.test(await t.page.locator("#duelPopBody").innerText()), "de pop-up zegt niet dat spelen aannemen is");
      const vet = await t.app(() => { const k = e => { const m = getComputedStyle(e).color.match(/[\d.]+/g).map(Number); return m[0] + m[1] + m[2]; }; const tel = document.querySelector("#tabbar .duelstip"); return { knop: k($("duJa")), tel: tel ? k(tel) : 765, klein: !!document.querySelector("#duelPopBody > p.fine") }; });
      t.klopt(vet.knop > 700 && vet.tel === 765 && !vet.klein, "pop-up met de uitdaging: " + JSON.stringify(vet));
      await t.beeld("uitdaging");
  } },
  { naam: "duel-afgelopen-op-volgorde", url: "?duel=demo", op: ["telefoon"], stappen: async t => {
      await t.sluitPopups();
      const volg = await t.app(() => {
        const g = (Duel._groepen || null);
        return g ? g([{ id: "a", status: "klaar", gezien: true, gemaakt: 1, klaar: 300 }, { id: "b", status: "klaar", gezien: true, gemaakt: 2, klaar: 100 },
          { id: "c", status: "verlopen", gemaakt: 3, klaar: 200 }]).klaar.map(d => d.id).join("") : "geen";
      });
      t.klopt(volg === "acb", `afgelopen duels in volgorde ${volg}, verwacht acb`);
  } },

  { naam: "vestiarium", thema: ["licht", "donker"], stappen: async t => {
      await t.gok(await t.doel()); await t.sluitPopups();
      await t.tab("dex"); await t.sluitPopups();
      await t.zie("#dexView", "het Vestiarium"); await t.zie("#dexGrid", "de platen");
      await t.nietZie("#dexWeerg", "Groot/Compact zonder op de knop te tikken"); await t.klik("#nwFilter");
      for (const w of ["Groot", "Compact"]){
        const b = t.page.locator("#dexWeerg .weergseg button", { hasText: w });
        if (await b.count()){ await b.click(); await t.wacht(200); }
      }
      await t.page.locator("#dexQ").fill("uil"); await t.wacht(300);
      await t.beeld("vestiarium");
  } },

  /* de balkjes in het Vestiarium zijn ook de filterknoppen; elke diergroep heeft een kop met zijn stand */
  { naam: "vestiarium-balkjes-filteren", thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => { const st = store.get(); st.dex = {}; for (const s of TARGETS.filter(s => s.g === "R").slice(0, 3)) st.dex[s.id] = { w: 1, seen: 1, ks: [0], b: 4 }; store.set(st); });
      await t.tab("dex"); await t.sluitPopups();
      const stand = () => t.app(() => ({ f: dexFilter, koppen: [...document.querySelectorAll("#dexGrid .nw-groep h3")].map(x => x.textContent), platen: document.querySelectorAll("#dexGrid .plate").length, aan: [...document.querySelectorAll("#groupBars [aria-pressed=true]")].map(x => x.dataset.g).join(), breed: document.documentElement.scrollWidth - innerWidth }));
      let r = await stand(); t.klopt(r.koppen.length === 8 && !r.aan && r.breed <= 0, "begin: " + JSON.stringify(r));
      await t.nietZie("#dexFilters", "de oude rij filterknoppen");
      await t.klik('#groupBars [data-g="R"]'); r = await stand();
      t.klopt(r.f === "R" && r.aan === "R" && r.koppen.length === 1 && r.platen === await t.app(() => TARGETS.filter(s => s.g === "R").length), "na het kiezen van een balkje: " + JSON.stringify(r));
      t.klopt(await t.app(() => document.activeElement.dataset.g === "R" && /3 van/.test(document.querySelector(".nw-groep span").textContent)), "de focus of de stand in de kop klopt niet");
      await t.beeld("gekozen");
      await t.klik('#groupBars [data-g="R"]'); t.klopt((await stand()).koppen.length === 8, "nog een tik zet het filter niet uit");
      await t.klik('#groupBars [data-g="V"]'); await t.klik("#dexAlleGroepen"); t.klopt((await stand()).f === "ALL", "‘Alle groepen’ zet het filter niet uit");
      await t.klik("#nwFilter"); await t.app(() => $("onlyFound").click()); r = await stand();
      t.klopt(r.platen === 3 && r.koppen.length === 1 && await t.app(() => $("nwFilter").classList.contains("aan")), "alleen gedetermineerd: " + JSON.stringify(r));
      await t.app(() => $("onlyFound").click()); await t.page.locator("#dexQ").fill("a"); await t.wacht(300);
      t.klopt(!(await stand()).koppen.length, "bij zoeken horen er geen groepskoppen te staan");
  } },
  /* Mijn profiel en de uitleg van de ranglijst: alles achter een regel of een vraagteken blijft te bereiken */
  { naam: "profiel-regels-klappen-open", thema: ["licht", "donker"], stappen: async t => {
      const AV = ["das", "egel", "eekhoorn", "vos", "otter", "bever", "ree", "ijsvogel", "kerkuil", "oehoe", "adder", "boomkikker"];
      const DATA = { wallet: [{ saldo: 40 }], my_items: AV.map(a => "avatar:" + a), shop: AV.map((a, i) => ({ item: "avatar:" + a, kind: "avatar", label: a, price: 50 + i, for_sale: true, sort: i })), my_prestaties: [], name_changes_left: 2,
        player_profiles: [{ name: "<b>Test</b>", avatar: "boomkikker", subtitle: null, niveau: 1, level: 17, pct: 50 }], xp_status: { actief: true, level: 17, in_level: 210, stap: 340, xp: 4210, tokens: 1, rang: "Junior ecoloog", week: { dagcasus: 120 } } };
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => { const fn = r.request().url().split("/rpc/")[1];
        return r.fulfill({ status: fn in DATA ? 200 : 404, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(DATA[fn] ?? { message: "x" }) }); });
      await t.app(() => { localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "<b>Test</b>" })); return showProfiel(); });
      await t.wacht(900); await t.sluitPopups();
      let r = await t.app(() => ({ naam: document.querySelector(".pfkaart h3").textContent, sub: document.querySelector(".pfkaart .pfsub").textContent, xp: document.querySelector(".nw-xp").textContent, n: document.querySelectorAll("#pfOpties .pfopt:not(.pfshop)").length, eerste: document.querySelector("#pfOpties .pfopt").className, breed: document.documentElement.scrollWidth - innerWidth }));
      t.klopt(r.naam === "<b>Test</b>" && r.sub === "Junior ecoloog" && /130 XP tot level 18/.test(r.xp) && r.n === 7 && /aan/.test(r.eerste) && r.breed <= 0, "de kaart of de korte rij klopt niet: " + JSON.stringify(r));
      await t.beeld("dicht");
      await t.klik("#pfAlles"); t.klopt(await t.app(() => document.querySelectorAll("#pfOpties .pfopt:not(.pfshop)").length) === 12, "‘Toon alle’ toont niet alles");
      for (const [k, doel] of [["xp", ".lvherkomst"], ["token", ".fine"], ["naam", "#pfNaamBtn"], ["code", "#pfCode"], ["gegevens", "#pfVerz"]]){ await t.klik(`[data-k="${k}"] > summary`); await t.zie(`[data-k="${k}"] ${doel}`, "de inhoud van regel " + k); }
      await t.app(() => Profiel.herteken()); t.klopt(await t.app(() => document.querySelectorAll("details.nw-regel[open]").length) === 5, "na opnieuw tekenen zijn de regels weer dicht");
      for (const id of ["pfKoppel", "pfApp", "pfKaart", "pfWeg", "pfNaarVitrine"]) await t.zie("#" + id, id);
      await t.klik("#pfVraag"); await t.zie("#pfUitleg", "de uitleg achter het vraagteken"); await t.beeld("open");
      await t.tab("rank"); await t.sluitPopups(); await t.nietZie("#rankRule", "de spelregels boven de ranglijst"); await t.klik("#rankVraag"); await t.zie("#rankRule", "de spelregels na een tik op het vraagteken");
  } },
  { naam: "ranglijst-zonder-internet", stappen: async t => {
      await t.tab("rank"); await t.sluitPopups();
      await t.zie("#rankView", "de ranglijst"); await t.beeld("ranglijst");
  } },

  { naam: "menu-en-statistieken", stappen: async t => {
      await t.klik("#menuBtn"); await t.zie("#menu", "het menu"); await t.beeld("menu");
      await t.klik("#menuStats"); await t.sluitPopups();
      await t.zie("#statsView", "de statistieken"); await t.beeld("statistieken");
  } },

  /* update 150: ‘In één keer geraden’ in Statistieken. Zonder spelersnaam geen blok (geen XP); met spelersnaam het getal van
     de server (hier nagebootst), en zonder verbinding een telling uit het logboek. */
  { naam: "statistieken-een-keer-geraden", thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => { const st = store.get(), id = i => TARGETS[i].id; st.log = [];
        for (let i = 0; i < 7; i++) st.log.push({ t: Date.now() - i * 864e5, m: i % 2 ? "free" : "daily", d: null, s: id(i), k: 0, x: i === 6, w: true, p: i < 4 ? 1 : 2, c: 1, tw: 0, f: [] });
        /* deze soort oefende je gisteren al: telt niet mee (één keer per soort per 7 dagen) */
        st.log.push({ t: Date.now(), m: "duel", d: null, s: id(1), k: 0, x: false, w: true, p: 1, c: 1, tw: 0, f: [] });
        store.set(st); Statistiek.toon(); });
      await t.sluitPopups();
      await t.nietZie("#stBoost", "‘In één keer geraden’ zonder spelersnaam");
      /* zonder verbinding: 4 uit het logboek (expert, 2 pogingen en het duel tellen niet) */
      await t.app(() => { online.player = () => ({ id: "x", key: "y", name: "Test" }); Boost.haal = async () => null; Boost.bewaard = () => null; Statistiek.toon(); });
      await t.sluitPopups(); await t.zie("#stBoost", "‘In één keer geraden’");
      let tekst = await t.page.locator("#stBoost").innerText();
      t.klopt(/\b4\b[\s\S]*keer in één poging goed/.test(tekst) && /5e keer/.test(tekst) && /nog 1/.test(tekst), `logboektelling klopt niet: ${tekst}`);
      /* met de server: 23 keer, 5 boosts, volgende bij de 25e */
      await t.app(() => { Boost.haal = async () => ({ n: 23, k: 5, xp: 500 }); Statistiek.toon(); });
      await t.wacht(300);
      tekst = await t.page.locator("#stBoost").innerText();
      t.klopt(/23/.test(tekst) && /500 XP/.test(tekst) && /25e keer/.test(tekst) && /nog 2/.test(tekst), `servercijfers kloppen niet: ${tekst}`);
      await t.beeld("een-keer-geraden");
  } },

  { naam: "spelregels", stappen: async t => {
      await t.klik("#menuBtn");
      const r = t.page.locator("#menu button, #menu a", { hasText: /Spelregels/ }).first();
      t.klopt(await r.count(), "geen knop ‘Spelregels’ in het menu");
      await r.click(); await t.wacht(300); await t.zie("#help", "de spelregels"); await t.beeld("spelregels");
      /* Tom (19 november): wetenschappelijke namen lijnen uit, ook als de Nederlandse naam over twee regels loopt (nagekeken
         bij update 139 + 142 met de lange namen van de nieuwe insecten) */
      await t.app(() => { document.querySelector("details.register").open = true; }); await t.wacht(200);
      const x = await t.app(() => [...document.querySelectorAll("#splist section")].filter(s => /Vlinders|Libellen|Kevers/.test(s.querySelector("h3").textContent))
        .map(s => [...new Set([...s.querySelectorAll("i")].map(i => Math.round(i.getBoundingClientRect().left)))].filter(n => n > 0).length));
      t.klopt(x.length === 3 && x.every(n => n === 1), `de wetenschappelijke namen lijnen niet uit bij vlinders, libellen en kevers (${x})`);
  } },

  /* elk voorbeeld uit de README moet zonder fouten openen */
  ...DEMO.map(d => ({ naam: `voorbeeld-${d}`, url: `?${d}=demo` + (d === "kerst" ? "&dag=12" : ""), thema: ["licht", "donker"],
    datum: d === "kerst" ? "2026-12-12T10:00:00" : undefined,
    stappen: async t => { await t.wacht(1200); await t.beeld("voorbeeld"); await t.sluitPopups(); } })),

  /* update 177: onthulling niveau 2 (kaart omdraaien). Een tik slaat over: meteen de eindstand met tekst en knoppen. */
  { naam: "onthulling-niveau2", url: "?onthul=demo&avatar=dg-walrus", thema: ["licht", "donker"], stappen: async t => {
      await t.wacht(2000);
      await t.zie("#n2Kaart", "de verhulde kaart");
      t.klopt(await t.app(() => document.getElementById("n2Pop").classList.contains("n2bezig")), "de onthulling loopt niet");
      await t.beeld("kaart");
      await t.klik("#n2Kaart");
      t.klopt(await t.app(() => document.getElementById("n2Pop").classList.contains("n2klaar")), "een tik slaat de onthulling niet over");
      t.klopt(await t.app(() => getComputedStyle(document.getElementById("n2PopSluit")).opacity === "1"), "na overslaan zijn de knoppen niet zichtbaar");
      await t.beeld("klaar");
  } },

  /* het voorbeeld-duel (nepserver in de browser): via de speelkring naar het duelscherm, uitdaging aannemen, casus spelen */
  { naam: "duel-voorbeeld-spelen", url: "?duel=demo", thema: ["licht", "donker"], stappen: async t => {
      /* in het voorbeeld daagt Joris je uit: een paar seconden na het openen komt de pop-up met ‘Speel nu’ */
      await t.zie("#duelPop", "de pop-up met de uitdaging"); await t.beeld("uitdaging");
      await t.page.locator("#duelPop button", { hasText: /Speel nu/i }).first().click(); await t.wacht(600); await t.sluitPopups();
      let s = await t.stand(); t.klopt(s.mode === "duel", `de duelcasus is niet geopend (modus ${s.mode})`);
      await t.gok(await t.doel()); await t.sluitPopups();
      s = await t.stand(); t.klopt(s.status === "won", "de duelcasus is niet goedgerekend");
      await t.zie("#resultWrap", "de uitslag van de duelcasus");
      await t.beeld("duelcasus");
  } },

  /* update 29: Vestigia Wrapped 2026. Het voorbeeld gebruikt vaste gegevens (demoData in js/wrapped.js), dus geen database. */
  { naam: "wrapped-voorbeeld", url: "?wrapped=demo", thema: ["licht", "donker"], stappen: async t => {
      /* eerst het cadeautje: pas na ‘Uitpakken’ begint de Wrapped */
      await t.zie("#wrUitpakken", "het cadeautje met ‘Uitpakken’");
      await t.beeld("cadeau");
      await t.klik("#wrUitpakken"); await t.wacht(1100);
      /* Vesti's entree: eerst zijn silhouet (‘er is iemand die je wil ontmoeten’), dan de onthulling */
      t.klopt(await t.app(() => document.getElementById("wrapped").dataset.kaart) === "psst", "de Wrapped begint niet met het silhouet van Vesti");
      await t.zie("#wrapped .plek-silhouet svg", "het silhouet van Vesti");
      /* de tikvlakken zijn onzichtbaar, ook in donker (15 dec: ‘html.donker .verder’ gaf er een donker vlak aan) */
      t.klopt(await t.app(() => getComputedStyle(document.querySelector("#wrapped .wr-tik.verder")).backgroundColor) === "rgba(0, 0, 0, 0)",
        "het tikvlak ‘verder’ heeft een achtergrond en ligt zichtbaar over de kaart");
      const gezien = [];
      for (let n = 0; n < 15; n++){
        const k = await t.app(() => document.getElementById("wrapped").dataset.kaart);
        gezien.push(k); await t.beeld(k);
        if (k === "favoriet"){ const tx = await t.app(() => document.querySelector("#wrapped .wr-in").innerText);
          t.klopt(tx.includes("zat het vaakst in je hoofd") && tx.includes("34 keer ingevoerd, waarvan 21 keer goed"), `favorietkaart heeft niet de nieuwe tekst: ${tx.slice(0, 160)}`); }
        if (k === "slot") break;
        await t.klik("#wrapped .wr-tik.verder");
        await t.wacht(250);
      }
      for (const k of ["hoi", "cijfers", "type", "reeks", "favoriet", "nemesis", "beste", "platen", "vergelijk", "samen", "lastig", "slot"])
        t.klopt(gezien.includes(k), `kaart ‘${k}’ kwam niet langs (wel: ${gezien.join(", ")})`);
      /* terug met de linkerkant, en weer verder */
      await t.klik("#wrapped .wr-tik.terug");
      t.klopt(await t.app(() => document.getElementById("wrapped").dataset.kaart) === "lastig", "terugtikken ging niet naar de vorige kaart");
      await t.klik("#wrapped .wr-tik.verder");
      /* nemesis: boomkruiper en taigaboomkruiper (tweelingen) tellen in beide richtingen samen; das en vos lijken niet */
      const nm = await t.app(() => Wrapped.nemesis([{ a: "boomkruiper", b: "kortsnavelboomkruiper", n: 5 }, { a: "kortsnavelboomkruiper", b: "boomkruiper", n: 2 }, { a: "das", b: "vos", n: 3 }]));
      t.klopt(nm && nm.soort === "boomkruiper" && nm.met === "kortsnavelboomkruiper" && nm.n === 7, `nemesis klopt niet: ${JSON.stringify(nm)}`);
      /* spelerstypen (sparmoment 9 dec): nieuwe volgorde, Durfal vanaf 25% expert en 20 casussen, Verzamelaar vanaf 100 platen */
      const types = await t.app(() => [
        Wrapped.spelerstype({ casussen: 40, gewonnen: 36, expert: 20, platen: 120, reeks: 30, per_spel: { spelersduel: 20 } }).naam,
        Wrapped.spelerstype({ casussen: 40, gewonnen: 20, expert: 10, platen: 120, reeks: 30, per_spel: {} }).naam,
        Wrapped.spelerstype({ casussen: 19, gewonnen: 10, expert: 19, platen: 50, reeks: 2, per_spel: {} }).naam,
        Wrapped.spelerstype({ casussen: 40, gewonnen: 20, expert: 9, platen: 100, reeks: 30, per_spel: { spelersduel: 20 } }).naam,
        Wrapped.spelerstype({ casussen: 40, gewonnen: 20, expert: 0, platen: 99, reeks: 30, per_spel: { spelersduel: 20 } }).naam]);
      t.klopt(JSON.stringify(types) === JSON.stringify(["De Scherpe Blik", "De Durfal", "De Ontdekker", "De Verzamelaar", "De Duellist"]),
        `spelerstypen kloppen niet met de nieuwe volgorde: ${types.join(", ")}`);
      /* de deelafbeelding wordt gemaakt */
      const grootte = await t.app(() => Wrapped.beeld().then(b => b ? b.size : 0));
      t.klopt(grootte > 20000, `de deelafbeelding is leeg of te klein (${grootte} bytes)`);
      await t.zie("#wrDeel", "de knop ‘Deel je Wrapped’");
      await t.klik("#wrKlaar");
      await t.nietZie("#wrapped", "de Wrapped na ‘Klaar’");
      t.klopt(await t.app(() => localStorage.getItem("vestigia:wrapped-gezien") === "1" && document.documentElement.classList.contains("vesti-aan")),
        "na de Wrapped staat Vesti niet aan");
  } },
  { naam: "wrapped-te-weinig-casussen", url: "?wrapped=demo&weinig=1", stappen: async t => {
      await t.klik("#wrUitpakken"); await t.wacht(1100);
      await t.zie("#wrapped .wr-in", "de Wrapped");
      await t.klik("#wrapped .wr-tik.verder"); await t.klik("#wrapped .wr-tik.verder");
      t.klopt(await t.app(() => document.getElementById("wrapped").dataset.kaart) === "nognietgenoeg", "onder de 5 casussen hoort de kaart ‘volgend jaar’ te komen");
      await t.beeld("weinig");
      for (let n = 0; n < 3; n++) await t.klik("#wrapped .wr-tik.verder");
      t.klopt(await t.app(() => document.getElementById("wrapped").dataset.kaart) === "slot", "de laatste kaart kwam niet");
      await t.nietZie("#wrDeel", "de deelknop zonder eigen Wrapped");
      await t.page.keyboard.press("Escape"); await t.wacht(200);
      await t.nietZie("#wrapped", "de Wrapped na Escape");
  } },
  { naam: "wrapped-zonder-naam", url: "?wrapped=demo&gast=1", op: ["telefoon"], stappen: async t => {
      await t.klik("#wrUitpakken"); await t.wacht(1100);
      await t.zie("#wrapped .wr-in", "de Wrapped");
      await t.klik("#wrapped .wr-tik.verder"); await t.klik("#wrapped .wr-tik.verder");
      await t.zie("#wrapped h2:has-text('Nog geen naam')", "de oproep om een naam te kiezen");
  } },
  { naam: "wrapped-vanzelf-via-wachtrij", url: "?wrapped=demo&vanzelf=1", op: ["telefoon"], stappen: async t => {
      await t.zie("#wrUitpakken", "het cadeautje van de Wrapped die vanzelf opent");
      await t.klik("#wrDicht");
      await t.wacht(400);
      await t.nietZie("#wachtPop .vi-vesti", "Vesti die zich nóg een keer voorstelt");
  } },
  /* rij 253: bij een volle kop valt het woord ‘Vestigia’ weg; de intro moet dan toch het hele merk tonen, midden in beeld */
  { naam: "intro-volle-kop", url: "?uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      for (const vol of [false, true]){
        const r = await t.app(async vol => {
          const html = document.documentElement;
          document.getElementById("opening")?.remove();
          const el = document.createElement("div"); el.id = "opening"; document.body.append(el);
          sessionStorage.removeItem("vestigia:geopend"); html.classList.remove("geen-opening");
          html.classList.toggle("nw-kopklein", vol);
          window.__opHand = true; Opening.klok = null; Opening.run();
          for (let i = 0; i < 100 && !Opening.klok; i++) await new Promise(r => setTimeout(r, 20));
          if (!Opening.klok) return null;
          Opening.klok.zet(1950);
          const vak = s => { const b = el.querySelector(s).getBoundingClientRect(); return { l: b.left, r: b.right, w: b.width }; };
          const uit = { tegel: vak(".nw-op-tegel"), naam: vak(".nw-op-naam"), klein: html.classList.contains("nw-kopklein"), W: innerWidth };
          Opening.klok.zet(2460); uit.land = vak(".nw-op-tegel"); uit.zicht = +(el.querySelector(".nw-op-naam").style.opacity || 1);
          const titel = document.querySelector("#masthead .mh-title"); uit.kop = titel.getBoundingClientRect().left + (parseFloat(getComputedStyle(titel).paddingLeft) || 0);
          Opening.klok.einde(); html.classList.remove("nw-kopklein");
          return uit;
        }, vol);
        t.klopt(r, "de intro is niet gestart"); if (!r) continue;
        const wat = vol ? "volle kop" : "gewone kop";
        t.klopt(r.naam.w > r.tegel.w * 1.5, `${wat}: het woord ‘Vestigia’ ontbreekt of het logo is te groot (logo ${Math.round(r.tegel.w)}, woord ${Math.round(r.naam.w)})`);
        t.klopt(r.tegel.l > 0 && r.naam.r < r.W && Math.abs((r.tegel.l + r.naam.r) / 2 - r.W / 2) < 12, `${wat}: het merk staat niet in het midden`);
        t.klopt(Math.abs(r.land.l - r.kop) < 3, `${wat}: het logo landt niet op zijn plek in de kop (${Math.round(r.land.l)} in plaats van ${Math.round(r.kop)})`);
        t.klopt(r.klein === vol && (r.zicht === 0) === vol, `${wat}: de kop of de naam eindigt in de verkeerde stand`);
      }
  } },
  /* rij 250: podium ook bij een gedeelde plaats, zolang plaats 1 t/m 3 precies drie spelers zijn */
  { naam: "podium-gedeelde-plaats", url: "?uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      for (const [pos, kolommen] of [["1234", "213"], ["1134", "123"], ["1224", "213"], ["1114", "123"], ["1233", ""], ["1333", ""]]){
        const r = await t.app(pos => {
          showRank();
          const l = document.getElementById("rankList");
          l.innerHTML = [...pos].map((p, i) => `<li data-n="Speler ${i}" data-pos="${p}"><span class="pos">${p}</span><span class="who"><b>Speler ${i}</b><span>5 van 5</span></span><span class="pts">${20 - p}<small>punten</small></span></li>`).join("");
          podium(l);
          const top = [...l.querySelectorAll(":scope > li")].slice(0, 3), b = top.map(li => li.getBoundingClientRect());
          return { aan: l.classList.contains("nw-podium"), kol: top.map(li => [1, 2, 3].find(k => li.classList.contains("nw-k" + k)) || "").join(""), kop: b.map(x => Math.round(x.top)) };
        }, pos);
        t.klopt(r.aan === !!kolommen && r.kol === kolommen, `stand ${pos}: podium ${r.aan}, kolommen ${r.kol}, verwacht ${kolommen || "geen podium"}`);
        if (pos === "1234") t.klopt(r.kop[0] < r.kop[1] && r.kop[1] < r.kop[2], "op de heuvel hoort 1 hoger dan 2, en 2 hoger dan 3");
        if (pos === "1134") t.klopt(r.kop[0] === r.kop[1] && r.kop[0] < r.kop[2], "gedeelde 1e plaats hoort even hoog, en hoger dan de 3e");
        if (pos === "1224") t.klopt(r.kop[1] === r.kop[2] && r.kop[0] < r.kop[1], "gedeelde 2e plaats hoort even hoog, en lager dan de 1e");
      }
  } },
  /* wisselen van tab of een storing: de tekst staat in beeld en niet achter de heuvel van de vorige lijst */
  { naam: "ranglijst-melding-zonder-heuvel", url: "?uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      let stuk = false, vrij = null;
      const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
      const rijen = [0, 1, 2, 3].map(i => ({ name: "Speler " + (i + 1), points: 20 - i, won: 5, played: 5, tries: 1, clues: 1, expert: false }));
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, async r => {
        const lijst = /leaderboard_/.test(r.request().url());
        if (lijst && r.request().method() !== "OPTIONS" && vrij) await vrij;
        if (lijst && stuk) return r.fulfill({ status: 500, contentType: "application/json", headers: kop, body: "{}" });
        return r.fulfill({ status: 200, contentType: "application/json", headers: kop, body: JSON.stringify(lijst ? rijen : []) }); });
      const kijk = () => t.app(() => { const l = $("rankList"), p = l.querySelector(".rankempty");
        return { heuvel: ["nw-podium", "met-av", "met-vl"].filter(k => l.classList.contains(k)).join(" "), tekst: p ? p.textContent : "", rijen: l.querySelectorAll(":scope > li[data-n]").length }; });
      const tik = r => t.app(r => document.querySelector(`#rankTabs [data-r="${r}"]`).click(), r);
      await t.tab("rank"); await t.wacht(1200); await t.sluitPopups();
      let k = await kijk();
      t.klopt(k.heuvel.includes("nw-podium") && k.rijen === 4, "eerst hoort het podium er te staan: " + JSON.stringify(k));
      let los; vrij = new Promise(ok => los = ok);
      await tik("month"); await t.wacht(300); k = await kijk();
      t.klopt(/laden/.test(k.tekst) && !k.heuvel, "tijdens het laden staat de heuvel er nog: " + JSON.stringify(k));
      await t.beeld("laden");
      stuk = true; los(); vrij = null; await t.wacht(800); k = await kijk();
      t.klopt(k.tekst && !/laden/.test(k.tekst) && !k.rijen && !k.heuvel, "bij een storing staat de heuvel er nog: " + JSON.stringify(k));
      await t.beeld("storing");
      stuk = false; await tik("week"); await t.wacht(1000); k = await kijk();
      t.klopt(k.heuvel.includes("nw-podium") && k.rijen === 4, "na de storing hoort het podium terug te komen: " + JSON.stringify(k));
  } },
  /* rij 249 (Tom, 22 dec): Vesti nooit in beeld vóór de Wrapped waarin hij zich voorstelt, ook niet tussen 8 en 15 januari */
  { naam: "vesti-wacht-op-wrapped", op: ["telefoon"], datum: "2027-01-09T12:00:00", stappen: async t => {
      const aan = () => t.app(() => Vesti.aan());
      const speel = tijd => t.app(tijd => { const s = store.get(); s.log = [{ m: "free", s: "das", k: 0, w: true, p: 1, n: 1, t: Date.parse(tijd), d: 34, up: 1 }]; store.set(s); }, tijd);
      await t.app(() => localStorage.removeItem("vestigia:wrapped-gezien"));
      await speel("2026-12-10T12:00:00+01:00");
      t.klopt(!(await aan()), "gaat mis: " + "speelde in 2026 en zag de Wrapped nog niet: Vesti wacht");
      await speel("2027-01-09T11:00:00+01:00");
      t.klopt(await aan(), "gaat mis: " + "nieuwe speler van 2027: Vesti is er meteen");
      await speel("2026-12-10T12:00:00+01:00");
      await t.app(() => localStorage.setItem("vestigia:wrapped-gezien", "1"));
      t.klopt(await aan(), "gaat mis: " + "Wrapped gezien: Vesti is aan");
  } },
  /* controle 22 dec: wie pas in 2027 begon, krijgt de Wrapped van 2026 niet vanzelf (ook niet als hij al een plaat heeft) */
  { naam: "wrapped-niet-voor-nieuwe-speler-2027", op: ["telefoon"], datum: "2027-01-10T12:00:00", stappen: async t => {
      const komt = async log => {
        await t.app(log => { ["vestigia:wrapped-gezien", "vestigia:nieuw:vesti"].forEach(k => localStorage.removeItem(k));
          const s = store.get(); s.dex = { das: { w: 1, seen: 1 } };
          s.log = log.map(x => ({ m: "daily", s: "das", k: 0, w: true, p: 1, n: 1, t: Date.parse(x), d: 60, up: 1 })); store.set(s); }, log);
        await t.page.reload(); await t.wacht(9000);      // de wachtrij wacht eerst op de server
        return t.app(() => { const w = document.querySelector("#wrapped"); return { wrapped: !!w && !w.hidden, vesti: Vesti.aan() }; });
      };
      let r = await komt(["2027-01-09T10:00:00+01:00"]);
      t.klopt(!r.wrapped && r.vesti, `nieuwe speler van 2027: ${JSON.stringify(r)}`);
      r = await komt(["2026-12-10T12:00:00+01:00", "2027-01-09T10:00:00+01:00"]);
      t.klopt(r.wrapped && !r.vesti, `speelde al in 2026: ${JSON.stringify(r)}`);
  } },
  /* Tom, 22 dec: wie de Wrapped wegklikt vóór ‘Uitpakken’, krijgt hem hooguit één keer per dag terug */
  { naam: "wrapped-een-keer-per-dag", op: ["telefoon"], datum: "2027-01-03T12:00:00", stappen: async t => {
      const komt = async voor => {
        await t.app(voor => { ["vestigia:wrapped-gezien", "vestigia:nieuw:vesti"].forEach(k => localStorage.removeItem(k));
          if (voor === "gisteren") localStorage.setItem("vestigia:wrapped-dag", String(todayIndex() - 1));
          const s = store.get(); s.log = [{ m: "daily", s: "das", k: 0, w: true, p: 1, n: 1, t: Date.parse("2026-12-10T12:00:00+01:00"), d: 34, up: 1 }]; store.set(s); }, voor);
        await t.page.reload(); await t.wacht(9000);      // de wachtrij wacht eerst op de server
        return t.app(() => { const w = document.querySelector("#wrapped"); return !!w && !w.hidden; });
      };
      t.klopt(await komt(), "de Wrapped komt de eerste keer niet vanzelf");
      await t.klik("#wrDicht");
      t.klopt(!(await t.app(() => localStorage.getItem("vestigia:wrapped-gezien"))), "weggeklikt vóór ‘Uitpakken’ telt niet als gezien");
      t.klopt(!(await komt()), "weggeklikt: de Wrapped komt dezelfde dag nog eens vanzelf");
      t.klopt(await komt("gisteren"), "de volgende dag hoort de Wrapped weer te komen");
  } },
  /* controle 22 dec: de dagcasuskaart mag niet kunnen verschuiven; stap 3 van de uitleg duwde de bovenste regel eruit */
  { naam: "dagcasuskaart-schuift-niet", url: "?uiterlijk=nieuw", op: ["telefoon", "laptop", "liggend"], stappen: async t => {
      const r = await t.app(() => { document.querySelector(".modebar").scrollIntoView({ block: "center" }); $("modeExpert").scrollIntoView({ block: "center", inline: "center" }); const k = $("nwHeld"); return [k.scrollLeft, k.scrollTop, k.scrollWidth - k.clientWidth, k.scrollHeight - k.clientHeight]; });
      t.klopt(r.every(x => x === 0), `de dagcasuskaart kan verschuiven: ${r}`);
  } },
  /* update 176: de Soortkennischeck. Eerst het voorbeeld zonder server, dan de echte weg met een nagebootste server */
  { naam: "soortencheck-voorbeeld", url: "?check=demo&uiterlijk=nieuw", datum: "2027-01-19T10:00:00", thema: ["licht", "donker"], stappen: async t => {
      await t.zie("#soortencheck [data-voorbeeld]", "het startscherm van de check"); await t.beeld("1-start");
      await t.wacht(350); await t.klik("[data-voorbeeld]"); await t.zie(".sck-vb", "de voorbeeldvraag"); await t.beeld("2-voorbeeld");
      await t.wacht(300); await t.klik('[data-plek="2"]'); await t.zie("[data-zek]", "de zekerheidsvraag");
      await t.wacht(350); await t.klik('[data-zek="zeker"]'); await t.zie("[data-ga]", "de startknop na het voorbeeld"); await t.beeld("3-na-voorbeeld");
      await t.wacht(350); await t.klik("[data-ga]"); await t.zie('[data-plek="0"]', "vraag 1"); await t.beeld("4-vraag");
      await t.wacht(350); await t.klik('[data-plek="1"]'); await t.zie("[data-zek]", "de zekerheidsvraag"); await t.beeld("5-zekerheid");
      const s1 = await t.page.locator(".sck-klok b").textContent(); await t.wacht(1500);
      t.klopt(s1 === await t.page.locator(".sck-klok b").textContent(), "de tijd loopt door na de keuze");
      await t.klik('[data-zek="gok"]'); await t.zie(".sck-top span:has-text('Vraag 2 van 3')", "vraag 2");
      await t.page.clock.fastForward(21000); await t.zie("[data-volgende]", "‘De tijd is om’"); await t.beeld("6-tijd-om");
      t.klopt(await t.page.locator("[data-zek]").count() === 0, "zekerheidsvraag terwijl de tijd om was");
      await t.wacht(350); await t.klik("[data-volgende]"); await t.zie(".sck-top span:has-text('Vraag 3 van 3')", "vraag 3");
      await t.wacht(350); await t.klik("[data-stop]"); await t.zie(".sck-dlg", "de bevestiging bij stoppen"); await t.beeld("7-stoppen");
      await t.klik("[data-door]"); await t.klik('[data-plek="2"]'); await t.wacht(350); await t.klik('[data-zek="zeker"]');
      await t.zie("[data-zelf]", "de vragen over jou"); await t.beeld("8-over-jou");
      await t.wacht(350); await t.klik('[data-zelf="4"]'); await t.klik('[data-bio="biologie"]'); await t.klik("[data-klaar]");
      await t.zie(".sck-av", "de rups"); await t.beeld("9-bedankt");
      await t.wacht(350); await t.klik("[data-dicht]"); await t.nietZie("#soortencheck", "de check na afsluiten");
      t.klopt(await t.app(() => ![...document.body.children].some(e => e.inert)), "de app is na de check niet meer te bedienen");
  } },
  /* twee apparaten staan tegelijk open: opslaan mag nooit over de nieuwere voortgang van het andere heen schrijven */
  { naam: "opslaan-twee-apparaten", kern: true, op: ["telefoon"], stappen: async t => {
      const db = await tweeSpelers(t); db[SP.A.id].prog = { v: 2, dexId: {} }; await db.speelAls(SP.A, ["das"]); await t.page.reload({ waitUntil: "load" }); await t.wacht(2500); await t.sluitPopups();
      const op = db[SP.A.id]; t.klopt(op.prog && op.prog.dexId.das, "de eerste keer is niet opgeslagen");
      const plaat = op.prog.dexId.das; op.prog = { ...op.prog, dexId: { das: plaat, otter: plaat, bever: plaat } };      // het andere apparaat speelt
      await t.app(p => { const st = store.get(); st.dex.egel = p; store.set(st); online.syncSoon(); }, plaat); await t.wacht(1800);
      t.klopt(Object.keys(op.prog.dexId).sort().join() === "bever,das,egel,otter", "voortgang van het andere apparaat overschreven: " + Object.keys(op.prog.dexId));
      t.klopt((await db.nu()).dex === "bever,das,egel,otter", "de platen van het andere apparaat staan hier niet");
  } },
  /* een code van een andere speler: schoon verder als die speler, niets gemengd, en je kunt terug */
  { naam: "koppelen-andere-speler", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const db = await tweeSpelers(t); await db.speelAls(SP.A, ["das"]); await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups();
      await t.gok(await t.doel()); await t.wacht(1500); await t.sluitPopups(); const soort = await t.app(() => S.target), A = db[SP.A.id], B = db[SP.B.id];
      await t.app(() => Apparaat.invoer()); await t.page.fill("#apIn", "ABC234"); await t.klik("#apGo"); await t.wacht(300);
      db.weiger = true; await t.klik("#apGo"); await t.wacht(1500);
      t.klopt((await db.nu()).naam === "Speler A" && /niets veranderd/.test(await t.page.textContent("#apMsg")), "gewisseld terwijl de voortgang niet opgeslagen kon worden");
      db.weiger = false; await t.klik("#apGo"); await t.wacht(300); await t.klik("#apGo"); await t.page.waitForFunction(() => typeof online !== "undefined" && (online.player() || {}).name === "Speler B"); await t.wacht(3500); await t.sluitPopups();
      const n = await db.nu();
      t.klopt(n.dex === "egel" && n.eerder === "Speler A", "de spelers zijn gemengd: " + JSON.stringify(n));
      t.klopt(!B.dagen.length && !B.spellen.length && Object.keys(B.prog.dexId).join() === "egel", "speler B kreeg spellen of platen van speler A");
      t.klopt(A.dagen.length && A.spellen.includes(soort) && A.prog.dexId.das && A.prog.dexId[soort], "de voortgang van speler A staat niet op de server");
      await t.app(() => showProfiel()); await t.wacht(600); await t.sluitPopups(); await t.zie("#pfTerug", "‘Speel weer als Speler A’"); await t.beeld("terugknop");
      await t.klik("#pfTerug"); await t.page.waitForFunction(() => typeof online !== "undefined" && (online.player() || {}).name === "Speler A"); await t.wacht(3500);
      const w = await db.nu(); t.klopt(w.dex.split(",").includes("das") && !w.dex.includes("egel"), "terugwisselen klopt niet: " + JSON.stringify(w));
  } },
  /* twee tabbladen: in het ene wissel je van speler, in het andere stond nog een halve casus van de vorige */
  { naam: "wisselen-tweede-tabblad", kern: true, op: ["telefoon"], stappen: async t => {
      const db = await tweeSpelers(t); await db.speelAls(SP.A, ["das"]); await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups(); const B = db[SP.B.id];
      const twee = await t.page.context().newPage(); await twee.goto(t.page.url(), { waitUntil: "load" }); await twee.waitForTimeout(2500);
      await twee.evaluate(() => submitGuess(KIESBAAR.find(s => s.id !== S.target && !isTwin(s.id)).id));
      await twee.waitForTimeout(600); t.klopt(await twee.evaluate(() => S.guesses.length) === 1, "de gok van speler A kwam niet aan");
      await t.app(() => Apparaat.invoer()); await t.page.fill("#apIn", "ABC234"); await t.klik("#apGo"); await t.wacht(300); await t.klik("#apGo");
      await t.page.waitForFunction(() => typeof online !== "undefined" && (online.player() || {}).name === "Speler B"); await t.wacht(3500);
      t.klopt(await twee.evaluate(() => S.guesses.length) === 0, "het tweede tabblad speelt verder met de casus van speler A");
      t.klopt((await db.nu()).dex === "egel" && !B.dagen.length && !B.spellen.length, "speler B kreeg iets van speler A: " + JSON.stringify([await db.nu(), B.dagen, B.spellen]));
      await twee.close();
  } },
  /* de dagcasus afgemaakt terwijl het wisselen nog loopt: eerst bij de server, anders niet wisselen */
  { naam: "wisselen-tijdens-dagcasus", kern: true, op: ["telefoon"], stappen: async t => {
      const db = await tweeSpelers(t); await db.speelAls(SP.A, ["das"]); await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups(); const A = db[SP.A.id]; let bezig = 0;
      await t.page.route(/\/rpc\/push_uit/, async r => { if (r.request().method() !== "OPTIONS"){ bezig++; await new Promise(k => setTimeout(k, 2500)); } r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: "null" }).catch(() => {}); });
      const wissel = () => t.app(b => { window.__uit = null; window.__oud = true; online.wissel(b).catch(e => { window.__uit = e.message; }); }, SP.B), wacht = async n => { for (let i = 0; i < 60 && bezig < n; i++) await t.wacht(100); };
      await wissel(); await wacht(1); db.weiger = true; const soort = await t.app(() => S.target); await t.gok(await t.doel()); await t.wacht(5000);
      t.klopt((await db.nu()).naam === "Speler A" && await t.app(() => window.__uit) === "bewaar", "gewisseld terwijl de dagcasus niet op de server stond");
      db.weiger = false; await t.sluitPopups(); await wissel(); await t.page.waitForFunction(() => typeof online !== "undefined" && !window.__oud && (online.player() || {}).name === "Speler B"); await t.wacht(1500);
      t.klopt(A.dagen.length && A.spellen.includes(soort) && A.prog.dexId[soort], "de dagcasus van A staat niet op de server");
      t.klopt(!db[SP.B.id].dagen.length && !db[SP.B.id].spellen.length, "de dagcasus van A staat bij B");
  } },
  /* een duelcasus die nog niet verstuurd is, gaat eerst naar de server; een halve duelcasus staat er nog als je terugkomt */
  { naam: "wisselen-met-duel", kern: true, op: ["telefoon"], stappen: async t => {
      const db = await tweeSpelers(t), D1 = "33333333-3333-4333-8333-333333333333", D2 = "44444444-4444-4444-8444-444444444444", rondes = []; let hapert = true;
      await t.page.route(/\/rpc\/(duel_ronde|koppel_gebruik)/, r => {
        const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: kop, body: JSON.stringify(d) }), p = r.request().postDataJSON() || {};
        if (r.request().method() === "OPTIONS") return geef({});
        if (/koppel_gebruik/.test(r.request().url())) return geef({ ok: true, id: SP.B.id, key: SP.B.key });
        if (hapert) return geef({ message: "vol" }, 503);
        rondes.push([p.p_id, p.p_duel, p.p_ronde]); return geef({ id: p.p_duel, status: "bezig", mijn: [1], rondes: [] });
      });
      await db.speelAls(SP.A, ["das"]);
      await t.app(([a, b]) => localStorage.setItem("vestigia:duels", JSON.stringify({ [a]: { stuur: [{ r: 0, won: true, tries: 1, clues: 1, ms: 9000 }], klaar: 1 }, [b]: { r: 0, t0: 1, g: { s: "das", status: "playing", guesses: ["egel"], revealed: 2 } } })), [D1, D2]);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups();
      const wissel = async () => { await t.app(() => Apparaat.invoer()); await t.page.fill("#apIn", "ABC234"); await t.klik("#apGo"); await t.wacht(300); await t.klik("#apGo"); };
      await wissel(); await t.wacht(2500);
      t.klopt((await db.nu()).naam === "Speler A" && await t.app(id => !!JSON.parse(localStorage.getItem("vestigia:duels"))[id].stuur.length, D1), "gewisseld terwijl een duelcasus nog niet op de server stond");
      hapert = false; await wissel();
      await t.page.waitForFunction(() => typeof online !== "undefined" && (online.player() || {}).name === "Speler B"); await t.wacht(1500); await t.sluitPopups();
      t.klopt(rondes.some(x => x.join() === [SP.A.id, D1, 0].join()) && !rondes.some(x => x[0] !== SP.A.id), "de duelcasus van A kwam niet (goed) aan: " + JSON.stringify(rondes));
      t.klopt(await t.app(() => !localStorage.getItem("vestigia:duels")), "de duels van A staan bij B");
      await t.app(() => { online.wissel(online.vorigeSpeler()).catch(() => {}); }); await t.page.waitForFunction(() => typeof online !== "undefined" && (online.player() || {}).name === "Speler A"); await t.wacht(1000);
      t.klopt(await t.app(id => ((JSON.parse(localStorage.getItem("vestigia:duels")) || {})[id] || { g: {} }).g.revealed === 2, D2), "de halve duelcasus van A is weg na terugwisselen");
  } },
  /* rij 190: A, B en C speelden hier na elkaar. Elke sleutel blijft bewaard, ook als de laatste elders is uitgelogd of zijn account verwijderde; die van hemzelf niet */
  { naam: "vorige-spelers-blijven", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true };' }));
      const db = await tweeSpelers(t); await db.speelAls(SP.A, ["das"]); await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups();
      await t.gok(await t.fout()); await t.app(() => localStorage.setItem("vestigia:duels", JSON.stringify({ d1: { r: 0, t0: 1, g: { s: "das", status: "playing", guesses: ["egel"], revealed: 2 } } })));
      const wordt = n => t.page.waitForFunction(n => typeof online !== "undefined" && !window.__oud && (online.player() || {}).name === n, n), naar = async x => { await t.app(x => { window.__oud = true; online.wissel(x).catch(() => {}); }, x); await wordt(x.name); await t.wacht(3000); await t.sluitPopups(); };
      const staat = x => t.app(k => Object.values(localStorage).some(v => v.includes(k)), x.key);
      await naar(SP.B); await naar(SP.C);
      t.klopt(await staat(SP.A) && await staat(SP.B), "de sleutel van een eerdere speler is weg na twee keer wisselen");
      await t.app(() => showProfiel()); await t.wacht(600); await t.sluitPopups(); t.klopt((await t.page.locator("[data-terug]").allInnerTexts()).join() === "Speler B,Speler A", "Mijn profiel noemt niet beide vorige spelers"); await t.app(() => document.querySelector(".apvorige").scrollIntoView({ block: "center" })); await t.beeld("1-profiel");
      const weg = async (hoe, x) => { db[hoe].add(x.id); await t.app(() => goDaily()); await t.page.reload({ waitUntil: "load" }); await t.page.waitForFunction(() => !localStorage.getItem("vestigia:player")); };
      await weg("uit", SP.C); await t.page.waitForSelector(".wk-kaart [data-terug]", { timeout: 15000 }); await t.beeld("2-uitgelogd");
      t.klopt(!(await staat(SP.C)) && await staat(SP.A) && await staat(SP.B), "na het uitloggen van C klopt niet wie er bewaard is");
      await t.klik('.wk-kaart [data-terug]:has-text("Speler A")'); await wordt("Speler A"); await t.wacht(2500); await t.sluitPopups();
      const n = await db.nu(); t.klopt(n.dex === "das" && await t.app(() => S.guesses.length === 1 && JSON.parse(localStorage.getItem("vestigia:duels")).d1.g.revealed === 2), "A is terug zonder zijn halve casussen, of met iets van een ander: " + JSON.stringify(n));
      await weg("verwijderd", SP.A); await t.klik("#accOpnieuw"); await t.page.waitForSelector(".wk-kaart [data-terug]", { timeout: 15000 });
      t.klopt(!(await staat(SP.A)) && (await t.page.locator("[data-terug]").allTextContents()).join() === "Speel weer als Speler B", "na het verwijderen van A klopt niet wie er bewaard is");
      /* B is intussen zelf elders uitgelogd: eerlijk zeggen, en zijn sleutel gaat weg */
      db.uit.add(SP.B.id); await t.klik("[data-terug]"); await t.wacht(1000);
      t.klopt(/uitgelogd/.test(await t.page.textContent(".wk-kaart .msg")) && !(await staat(SP.B)), "een uitgelogde vorige speler blijft staan");
  } },
  { naam: "vorige-spelers-toon-alle", thema: ["licht", "donker"], stappen: async t => {
      const db = await tweeSpelers(t); await db.speelAls(SP.A, ["das"]);
      await t.app(() => localStorage.setItem("vestigia:vorigeSpelers", JSON.stringify(["Dassenburcht", "Merel <b>", "Otterspoor", "Veldmuisje", "Zwaluw"].map((name, i) => ({ id: `4444444${i}-4444-4444-8444-444444444444`, key: String(i).repeat(64), name })))));
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups(); await t.app(() => showProfiel()); await t.wacht(500); await t.sluitPopups(); await t.zie("[data-terugmeer]", "‘Toon alle’");
      const zicht = () => t.page.locator("[data-terug]").filter({ visible: true }).count(); await t.app(() => document.querySelector(".apvorige").scrollIntoView({ block: "center" })); await t.beeld("profiel");
      t.klopt(await zicht() === 3, "niet precies drie vorige spelers in beeld"); await t.klik("[data-terugmeer]"); t.klopt(await zicht() === 5 && !(await t.page.locator("[data-terugmeer]").count()), "‘Toon alle’ laat ze niet allemaal zien");
  } },
  /* er is hier intussen zonder naam gespeeld: eerst vragen van wie dat is, niets stilletjes samenvoegen */
  { naam: "vorige-speler-na-los-spelen", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const db = await tweeSpelers(t); await t.app(([a, b]) => { localStorage.setItem("vestigia:vorigeSpelers", JSON.stringify([{ id: a.id, key: a.key, name: a.name }])); const st = store.get(); st.dex = { otter: { w: 1, seen: 1, f: "2026-12-01", b: 1, ks: [0] } }; store.set(st); }, [SP.A, SP.B]);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups();
      await t.app(() => Apparaat.invoer()); await t.zie("#appPop [data-terug]", "‘Speel weer als’ bij de koppelcode"); await t.beeld("1-blad"); await t.klik("#appPop [data-terug]"); await t.zie("#vsJa", "de vraag van wie de casussen zijn"); await t.beeld("2-vraag");
      t.klopt(!(await db.nu()).naam && !db[SP.A.id].prog, "samengevoegd zonder te vragen");
      await t.klik("#vsNee"); await t.wacht(300); t.klopt(!(await db.nu()).naam && (await db.nu()).dex === "otter", "‘Nee’ verandert toch iets"); await t.beeld("3-nee");
      await t.app(() => Apparaat.invoer()); await t.klik("#appPop [data-terug]"); await t.klik("#vsJa"); await t.wacht(2500);
      const n = await db.nu(); t.klopt(n.naam === "Speler A" && n.dex === "otter" && db[SP.A.id].prog.dexId.otter, "‘Ja’ neemt de casussen niet mee: " + JSON.stringify(n));
  } },
  /* ook alleen extra waarnemingen, of alleen een halve oefencasus, is van iemand: eerst vragen */
  { naam: "vorige-speler-na-half-spelen", kern: true, op: ["telefoon"], stappen: async t => {
      await tweeSpelers(t); const zet = f => t.app(([f, a]) => { const st = store.get(); st.games = {}; st.dex = {}; st.log = []; delete st.oefen; if (f === "waarneming") st.games["d" + todayIndex() + "x"] = { target: S.target, k: S.k, guesses: [], revealed: 4, status: "playing" };
        if (f === "oefen") st.oefen = { t: Date.now(), target: "das", k: 0, expert: false, guesses: ["egel"], revealed: 2 }; store.set(st); localStorage.setItem("vestigia:vorigeSpelers", JSON.stringify([{ id: a.id, key: a.key, name: a.name }])); }, [f, SP.A]);
      for (const f of ["waarneming", "oefen"]){ await zet(f); t.klopt(await t.app(() => online.losGespeeld()), "niet gevraagd van wie dit is: " + f); await t.app(() => Apparaat.invoer()); await t.klik("#appPop [data-terug]"); await t.zie("#vsNee", "de vraag bij " + f); await t.app(() => Apparaat.sluit()); }
      await zet("niets"); t.klopt(!(await t.app(() => online.losGespeeld())), "gevraagd terwijl hier niets gespeeld is");
  } },
  /* rij 190: de voortgang van dit apparaat zonder naam ging al naar een speler. Dan geen eigen naam, wel de weg naar koppelen; en eerlijke meldingen als samenvoegen niet kan */
  { naam: "naam-kiezen-na-opgaan", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const db = await tweeSpelers(t), LOS = { id: "77777777-7777-4777-8777-777777777777", key: "7".repeat(64) }; let antwoord = { ok: false, reden: "veel", vanaf: "2027-02-12T10:00:00+00:00" };
      await t.page.route(/\/rpc\/(claim_name|verhuis_samenvoegen|naam_lijkt|player_name|get_progress|koppel_gebruik)/, r => {
        const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: kop, body: JSON.stringify(d) }), p = r.request().postDataJSON() || {}, fn = r.request().url().split("/rpc/")[1];
        if (r.request().method() === "OPTIONS") return geef({});
        if (fn === "claim_name") return geef({ code: "P0001", message: "Deze voortgang hoort al bij ‘Speler <B>’. Koppel dit apparaat met een koppelcode van je andere apparaat." }, 400);
        if (fn === "naam_lijkt") return geef(null); if (fn === "verhuis_samenvoegen") return geef(antwoord); if (fn === "koppel_gebruik") return geef({ ok: true, id: SP.B.id, key: SP.B.key });
        if (p.p_id === LOS.id) return geef(fn === "player_name" ? "~7777" : null); return r.fallback(); });
      await t.app(k => { localStorage.setItem("vestigia:sync", JSON.stringify(k)); const st = store.get(); st.dex = { otter: { w: 1, seen: 1, f: "2026-12-01", b: 1, ks: [0] } }; store.set(st); }, LOS);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups();
      await t.app(() => showRank()); await t.page.fill("#pName", "Eigenwijs"); await t.klik("#pJoin"); await t.zie("#pOpKoppel", "de knop om te koppelen"); await t.beeld("1-naam");
      t.klopt(!(await db.nu()).naam && /Speler <B>/.test(await t.page.textContent("#pAl")), "toch een eigen naam, of de melding zegt niet van wie de voortgang is");
      await t.klik("#pOpKoppel"); await t.page.fill("#apIn", "ABC234"); await t.klik("#apGo"); await t.wacht(800);
      let m = await t.page.textContent("#apMsg"); t.klopt(/12 februari/.test(m) && /blijft/.test(m) && !(await db.nu()).naam, "het vierde apparaat leest: " + m); await t.beeld("2-vierde");
      antwoord = { ok: false, reden: "elders", naam: "Speler C" }; await t.klik("#apGo"); await t.wacht(800);
      m = await t.page.textContent("#apMsg"); t.klopt(/Speler C/.test(m) && (await db.nu()).dex === "otter", "voortgang van een ander: " + m);
  } },
  /* ‘Log andere apparaten uit’ terwijl het antwoord kwijtraakt of lang onderweg is: dit apparaat blijft ingelogd en raakt niets kwijt */
  { naam: "alleen-hier-antwoord-kwijt", kern: true, op: ["telefoon"], stappen: async t => {
      const A = SP.A.id, OUD = SP.A.key, db = { key: OUD, dagen: [], hoe: "kwijt", alles: false };
      const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true };' }));
      await t.page.route(/proef\.supabase\.co/, async r => {
        const geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: kop, body: JSON.stringify(d) }).catch(() => {}), a = r.request().postDataJSON() || {}, pad = r.request().url();
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: kop });
        if (/\/otp|\/logout/.test(pad)) return geef({});
        if (/\/verify/.test(pad)) return geef({ access_token: "eyJproef" });
        const fn = pad.split("/rpc/")[1];
        if (fn === "mail_alleen_hier"){
          db.key = a.p_nieuw;
          if (db.hoe === "kwijt"){ db.weg = true; return r.abort("connectionreset"); }                       // aangekomen, antwoord weg, en daarna even geen internet
          await new Promise(k => setTimeout(k, 3000)); return geef({ ok: true });
        }
        if (db.weg) return r.abort("internetdisconnected");
        if (fn === "sleutel_ingetrokken") return geef(a.p_key !== db.key);
        if (fn === "account_is_verwijderd") return geef(false);
        if (a.p_key && a.p_key !== db.key) return geef({ code: "28000", message: "Onbekende speler" }, 403);
        if (fn === "player_name") return geef("Speler A");
        if (fn === "mail_stand") return geef({ mail: "b•••@voorbeeld.nl" });
        if (fn === "get_progress") return geef(null);
        if (fn === "submit_result"){ db.dagen.push(a.p_day); return geef(5); }
        if (fn === "save_progress" || fn === "submit_games") return geef(null);
        return geef({ message: "bestaat niet" }, 404);
      });
      await t.app(P => { localStorage.setItem("vestigia:player", JSON.stringify(P)); localStorage.setItem("vestigia:codeBewaard", "1"); const st = store.get(); st.dex = { das: { w: 1, seen: 1, ks: [0] } }; store.set(st); }, SP.A);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups();
      const doe = async () => { await t.app(() => showProfiel()); await t.zie("#pfAlleen"); await t.klik("#pfAlleen"); await t.page.fill("#inMail", "b@voorbeeld.nl"); await t.klik("#inStuur"); await t.zie("#inCijfers"); await t.page.fill("#inCijfers", "123456"); };
      const hier = () => t.app(() => ({ key: (online.player() || {}).key, das: !!(store.get().dex || {}).das }));
      await doe(); await t.wacht(1500); t.klopt((await hier()).key === OUD, "nieuwe sleutel terwijl de app het antwoord nog niet kent");
      /* internet terug: spelen en opslaan gaat verder met de nieuwe sleutel */
      db.weg = false; await t.app(() => { Apparaat.sluit(); goDaily(); }); await t.gok(await t.doel()); await t.wacht(5000);
      let h = await hier(); t.klopt(h.key === db.key && h.das, "dit apparaat is zelf uitgelogd of heeft nog de oude sleutel");
      t.klopt(db.dagen.length > 0, "de dagcasus van daarna kwam niet aan");
      /* antwoord traag, en de app slaat intussen zelf op */
      db.hoe = "traag"; await t.sluitPopups(); await doe(); await t.wacht(700); await t.app(() => online.syncSoon()); await t.wacht(6000);
      h = await hier(); t.klopt(h.key === db.key && h.das, "uitgelogd door het eigen verzoek");
  } },
  /* het account is in een ander tabblad van dit apparaat gewist: dit tabblad speelt niet door met de casus van die speler */
  { naam: "gewist-in-ander-tabblad", kern: true, op: ["telefoon"], stappen: async t => {
      const db = await tweeSpelers(t); await db.speelAls(SP.A, ["das"]); await t.page.reload({ waitUntil: "load" }); await t.wacht(2000);
      const twee = await t.page.context().newPage(); await twee.goto(t.page.url(), { waitUntil: "load" }); await twee.waitForTimeout(2500);
      await twee.evaluate(() => submitGuess(KIESBAAR.find(s => s.id !== S.target && !isTwin(s.id)).id)); await twee.waitForTimeout(600);
      await t.app(() => { wisLokaal(["vestigia:apparaat"]); location.reload(); }); await t.wacht(3000);
      t.klopt(await twee.evaluate(() => S.guesses.length) === 0, "het andere tabblad speelt verder met de casus van de gewiste speler");
      t.klopt(await t.app(() => !Object.values(store.get().games || {}).some(g => (g.guesses || []).length)), "er is iets van de gewiste speler teruggekomen");
      await twee.close();
  } },
  /* de app op het iPhone-beginscherm start elke keer op hetzelfde adres, met dezelfde code */
  { naam: "beginscherm-code-komt-niet-terug", kern: true, op: ["telefoon"], stappen: async t => {
      const adres = t.page.url().split("?")[0] + "?koppel=ABC234"; await tweeSpelers(t); await alsIphoneApp(t); await t.app(() => localStorage.clear());
      const open = async () => { await t.app(() => sessionStorage.clear()); await t.page.goto(adres, { waitUntil: "load" }); await t.wacht(2500); };
      await open(); await t.zie("#apGo", "het koppelblad bij de eerste keer"); await t.klik("#apGo"); await t.page.waitForFunction(() => typeof online !== "undefined" && (online.player() || {}).name === "Speler B"); await t.wacht(800);
      await open(); await t.wacht(5000); await t.nietZie("#apGo", "het koppelblad bij de tweede keer openen");
      t.klopt(!/koppel=/.test(await t.app(() => location.search)), "de code blijft in het adres staan");
  } },
  { naam: "beginscherm-code-verlopen", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const adres = t.page.url().split("?")[0] + "?koppel=ABC234"; await tweeSpelers(t, { verlopen: true }); await alsIphoneApp(t); await t.app(() => localStorage.clear());
      const open = async () => { await t.app(() => sessionStorage.clear()); await t.page.goto(adres, { waitUntil: "load" }); };
      await open(); await t.zie("#apGo", "het koppelblad"); await t.wacht(500); await t.klik("#apGo"); await t.wacht(600);
      t.klopt(/Open Vestigia in Safari/.test(await t.page.textContent("#apMsg")), "geen uitleg bij een verlopen code"); await t.beeld("verlopen");
      await t.klik("#apX"); await t.zie("#eerstKoppel", "‘Speel je al Vestigia?’ na het sluiten");
      await open(); await t.zie("#eerstKoppel", "‘Speel je al Vestigia?’ bij de volgende keer openen"); await t.nietZie("#apGo", "het koppelblad met de verlopen code");
      await t.klik("#eerstNieuw"); await t.zie(".uitleg", "de uitleg voor wie toch nieuw is");
  } },
  /* controle bij rij 185: hapert het ophalen van de voortgang, dan mag een bijna leeg apparaat de server niet overschrijven */
  { naam: "koppelen-haperend-internet", kern: true, op: ["telefoon"], stappen: async t => {
      const B = "22222222-2222-2222-2222-222222222222", opgeslagen = []; let stuk = true, codes = 0;
      const geef = (r, d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(d) });
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => {
        if (r.request().method() === "OPTIONS") return geef(r, {});
        const fn = r.request().url().split("/rpc/")[1], a = r.request().postDataJSON() || {};
        if (fn === "koppel_gebruik") return geef(r, ++codes === 1 ? { ok: true, id: B, key: "b".repeat(64) } : { ok: false, reden: "onbekend" });
        if (fn === "player_name") return geef(r, "Speler B");
        if (fn === "get_progress") return stuk ? geef(r, { message: "stuk" }, 500) : geef(r, { v: 2, dexId: { egel: { w: 1, seen: 1 }, otter: { w: 2, seen: 2 } } });
        if (fn === "save_progress"){ opgeslagen.push(a.p_progress); return geef(r, null); }
        return geef(r, { message: "bestaat niet" }, 404);
      });
      await t.app(() => Apparaat.invoer()); await t.page.fill("#apIn", "ABC234"); await t.klik("#apGo"); await t.wacht(600);
      t.klopt(await t.app(() => !online.account()) && /lukte niet/.test(await t.page.textContent("#apMsg")), "gekoppeld terwijl de voortgang niet binnen was");
      stuk = false; await t.klik("#apGo"); await t.page.waitForFunction(() => online.player() && online.player().name === "Speler B" && store.get().dex.egel);
      t.klopt(codes === 1, "dezelfde code werkte niet nog eens na een mislukte poging");
      /* al ingelogd, app geopend terwijl ophalen hapert, en dan gespeeld: niet opslaan */
      stuk = true; opgeslagen.length = 0;
      await t.app(() => { const st = store.get(); st.dex = { das: { w: 1, seen: 1 } }; store.set(st); });
      await t.page.reload({ waitUntil: "load" }); await t.wacht(1500); await t.sluitPopups();
      await t.app(() => online.syncSoon()); await t.wacht(1500);
      t.klopt(!opgeslagen.length, "opgeslagen zonder eerst op te halen");
      stuk = false; await t.app(() => online.syncSoon()); await t.wacht(1500);
      const l = opgeslagen.at(-1); t.klopt(l && l.dexId.egel && l.dexId.otter && l.dexId.das, "niet alles is samengevoegd opgeslagen: " + JSON.stringify(l && l.dexId));
  } },
  /* rij 185: inloggen met een code per e-mail. In config.js staat het uit; de tests zetten het aan met een eigen config */
  { naam: "inloggen-staat-uit", op: ["telefoon"], stappen: async t => {
      await t.app(() => localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "Testspeler" })));
      await t.page.reload({ waitUntil: "load" }); await t.wacht(1500); await t.sluitPopups(); await t.app(() => showProfiel()); await t.wacht(400);
      t.klopt(!(await t.app(() => Inlog.aan || !!document.querySelector("#pfMailSec") || Inlog.link("x") || Inlog.vraag())), "inloggen is te zien terwijl het uit staat");
      await t.app(() => Apparaat.invoer()); await t.nietZie("#apMail", "inloglink bij de koppelcode");
  } },
  { naam: "inloggen-met-mail", kern: true, op: ["telefoon"], stappen: async t => {
      const A = "11111111-1111-1111-1111-111111111111", B = "22222222-2222-2222-2222-222222222222", log = []; let mailVan = null, stuk = false, weigert = false, ingetrokken = false, vanaf = new Date(Date.now() + 400 * 864e5).toISOString();
      const H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, geef = (r, d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(d) });
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true };' }));
      await t.page.route(/proef\.supabase\.co/, async r => {
        const u = new URL(r.request().url()), pad = u.pathname, a = r.request().postDataJSON() || {}, bewijs = r.request().headers().authorization;
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
        log.push([pad.split("/").pop(), a, bewijs]);
        if (pad.endsWith("/otp") || pad.endsWith("/logout")) return geef(r, {});
        if (pad.endsWith("/verify")) return a.token === "123456" ? geef(r, { access_token: "eyJproef" }) : geef(r, { msg: "Token has expired or is invalid" }, 403);
        const fn = pad.split("/rpc/")[1];
        if (fn === "sleutel_ingetrokken") return geef(r, ingetrokken);
        if (weigert) return geef(r, { code: "28000", message: "Onbekende speler" }, 403);
        if (fn === "mail_stand") return geef(r, mailVan === a.p_id ? { mail: "b•••@voorbeeld.nl", sinds: "2027-01-01T10:00:00Z", vanaf } : { mail: null });
        if (fn === "mail_koppel") return mailVan && mailVan !== a.p_id ? geef(r, { ok: false, reden: "bezet", ander: { naam: "Speler B", platen: 7, laatst: "2027-01-10T10:00:00Z" }, jij: { naam: "Speler A", platen: 1, laatst: null } }) : (mailVan = a.p_id, geef(r, { ok: true, mail: "b•••@voorbeeld.nl", sinds: "2027-01-01T10:00:00Z", vanaf }));
        if (fn === "mail_wie") return geef(r, { id: B, naam: "Speler B", platen: 7, laatst: "2027-01-10T10:00:00Z" });
        if (fn === "mail_alleen_hier") return geef(r, { ok: true });
        if (fn === "mail_login") return geef(r, { ok: true, id: B, naam: "Speler B", sinds: "2027-01-01T10:00:00Z" });
        if (fn === "player_name") return geef(r, a.p_id === B ? "Speler B" : "Speler A");
        if (fn === "get_progress") return geef(r, { v: 2, dexId: a.p_id === B ? { egel: { w: 1, seen: 1 } } : {} });
        if (fn === "save_progress") return stuk ? geef(r, { message: "stuk" }, 500) : r.fulfill({ status: 204, headers: H });
        if (["submit_games", "submit_result", "push_uit", "mail_los"].includes(fn)) return r.fulfill({ status: 204, headers: H });
        return geef(r, { message: "bestaat niet" }, 404);
      });
      await t.app(A => { localStorage.setItem("vestigia:player", JSON.stringify({ id: A, key: "a".repeat(64), name: "Speler A" })); const st = store.get(); st.dex = { das: { w: 1, seen: 1 } }; store.set(st); }, A);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(1500); await t.sluitPopups();
      const code = async (mail, c) => { await t.page.fill("#inMail", mail); await t.klik("#inStuur"); await t.zie("#inCijfers"); await t.page.fill("#inCijfers", c); await t.wacht(500); };
      await t.app(() => showProfiel()); await t.zie("#pfMail", "‘E-mailadres toevoegen’"); await t.klik("#pfMail");
      await t.page.fill("#inMail", "geen adres"); await t.klik("#inStuur"); t.klopt(!log.some(l => l[0] === "otp"), "een ongeldig adres ging naar de server");
      await code(" B@Voorbeeld.nl ", "999999"); t.klopt(/klopt niet/.test(await t.page.textContent("#inMsg")), "geen melding bij een foute code");
      await t.page.fill("#inCijfers", "123 456"); await t.zie("#pfMailWeg", "het toegevoegde adres");
      t.klopt(log.find(l => l[0] === "otp")[1].email === "b@voorbeeld.nl" && log.find(l => l[0] === "mail_koppel")[2] === "Bearer eyJproef", "adres of inlogbewijs klopt niet");
      t.klopt(!(await t.app(() => JSON.stringify(localStorage))).includes("eyJproef"), "het inlogbewijs is bewaard");
      /* het adres is van een ander account: niets samenvoegen, eerst opslaan, terug kan */
      await t.app(() => { S.guesses.push(KIESBAAR.find(k => k.id !== S.target && !isTwin(k.id)).id); saveDaily(); });
      mailVan = B; await t.klik("#pfMail"); await code("b@voorbeeld.nl", "123456"); await t.zie("#inAls", "de keuze tussen twee accounts");
      stuk = true; await t.klik("#inAls"); await t.wacht(600);
      t.klopt(/niets veranderd/.test(await t.page.textContent("#inMsg")) && await t.app(() => online.player().name === "Speler A" && !!store.get().dex.das), "gewisseld terwijl opslaan mislukte");
      stuk = false; await t.klik("#inAls"); await t.page.waitForFunction(() => typeof online !== "undefined" && online.player() && online.player().name === "Speler B" && (store.get().dex || {}).egel, null, { timeout: 15000 });
      t.klopt(await t.app(() => !(store.get().dex || {}).das), "platen van A kwamen bij B terecht");
      t.klopt(!log.some(l => l[0] === "save_progress" && l[1].p_id === B && l[1].p_progress.dexId.das), "platen van A zijn opgeslagen bij B");
      await t.wacht(1500); await t.sluitPopups(); await t.app(() => showProfiel()); await t.zie("#pfTerug", "‘Speel weer als Speler A’"); await t.klik("#pfTerug");
      await t.page.waitForFunction(() => typeof online !== "undefined" && online.player() && online.player().name === "Speler A", null, { timeout: 15000 });
       t.klopt(await t.app(() => (S.guesses || []).length === 1), "de half gespeelde dagcasus is weg na terugwisselen");
      /* via ‘Ik heb een koppelcode’: ook dan eerst kiezen */
      await t.wacht(1200); await t.sluitPopups(); await t.app(() => Apparaat.invoer()); await t.klik("#apMail"); await code("b@voorbeeld.nl", "123456");
      await t.zie("#inAls", "de keuze vóór het wisselen"); t.klopt(await t.app(() => online.player().name === "Speler A"), "gewisseld zonder te vragen");
      await t.klik("#inHoud"); t.klopt(await t.app(() => online.player().name === "Speler A"), "toch gewisseld");
      /* log andere apparaten uit: dit apparaat krijgt een nieuwe sleutel */
      mailVan = A; vanaf = null; await t.app(() => { localStorage.removeItem("vestigia:mailStand"); showProfiel(); }); await t.zie("#pfAlleen"); await t.klik("#pfAlleen"); await code("b@voorbeeld.nl", "123456"); await t.wacht(500);
      const nw = log.filter(l => l[0] === "mail_alleen_hier").at(-1); t.klopt(nw && await t.app(k => online.player().key === k, nw[1].p_nieuw), "dit apparaat kreeg geen nieuwe sleutel");
      /* en het andere apparaat: pas leeg als de server het bevestigt */
      weigert = true; await t.app(() => online.syncSoon()); await t.wacht(1500); t.klopt(await t.app(() => !!online.player()), "leeggemaakt zonder bevestiging van de server");
      ingetrokken = true; await t.app(() => online.syncSoon()); await t.page.waitForFunction(() => typeof online !== "undefined" && !online.player(), null, { timeout: 15000 });
  } },
  { naam: "inloggen-adres-vast", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const A = "11111111-1111-1111-1111-111111111111", log = [], H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
      const straks = new Date(Date.now() + 400 * 864e5).toISOString(); let stand = { mail: "x•••@voorbeeld.nl", sinds: "2027-01-19T10:00:00Z", vanaf: straks };
      const vast = { mail: "a•••@voorbeeld.nl", sinds: "2027-01-01T10:00:00Z", vanaf: null };
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true };' }));
      await t.page.route(/proef\.supabase\.co/, async r => {
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
        const fn = new URL(r.request().url()).pathname.split("/").pop(), a = r.request().postDataJSON() || {}, pas = /eyJ/.test(r.request().headers().authorization || "");
        const geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(d) });
        log.push([fn, a, pas]);
        if (["otp", "logout"].includes(fn)) return geef({});
        if (fn === "verify") return geef({ access_token: "eyJ" + a.email });
        if (fn === "mail_stand") return geef(stand);
        /* zoals SQL 117: een vast adres gaat alleen weg of anders met een code uit de huidige mailbox */
        if (fn === "mail_los"){ if (stand.mail && !stand.vanaf && !pas) return geef({ ok: false, reden: "oud" }); stand = { mail: null }; return geef({ ok: true }); }
        if (fn === "mail_vrij") return geef({ ok: true });
        if (fn === "mail_koppel"){ if (stand.mail && !stand.vanaf && !a.p_oud) return geef({ ok: false, reden: "oud" }); stand = { mail: "n•••@voorbeeld.nl", sinds: vast.sinds, vanaf: null }; return geef(Object.assign({ ok: true }, stand)); }
        if (fn === "player_name") return geef("Speler A");
        if (fn === "get_progress") return geef({ v: 2, dexId: {} });
        return geef({ message: "bestaat niet" }, 404);
      });
      await t.app(A => localStorage.setItem("vestigia:player", JSON.stringify({ id: A, key: "a".repeat(64), name: "Speler A" })), A);
      await t.page.reload({ waitUntil: "load" });
      /* iemand anders hing er een adres aan: melding, en zonder code weer weg */
      await t.zie("#inNee", "de melding over een nieuw adres"); await t.beeld("melding");
      await t.klik("#inNee"); await t.zie("#inEigen", "uitleg na het weghalen"); await t.beeld("weggehaald"); t.klopt(stand.mail === null, "het vreemde adres is niet weg"); await t.klik("#inLater");
      /* eerste 7 dagen: anderen uitloggen kan nog niet */
      stand = { mail: "a•••@voorbeeld.nl", sinds: "2027-01-19T11:00:00Z", vanaf: straks }; await t.app(() => { localStorage.removeItem("vestigia:mailStand"); showProfiel(); });
      await t.zie("#pfMailWeg"); await t.nietZie("#pfAlleen", "‘Log andere apparaten uit’ in de eerste 7 dagen"); await t.page.locator("#pfMailSec").scrollIntoViewIfNeeded(); await t.beeld("eerste-week");
      /* vast adres: eerst een code uit de huidige mailbox, dan pas het nieuwe */
      const opnieuw = async () => { stand = Object.assign({}, vast); await t.app(() => { localStorage.removeItem("vestigia:mailStand"); showProfiel(); }); await t.zie("#pfAlleen"); };
      const code = async mail => { await t.page.fill("#inMail", mail); await t.klik("#inStuur"); await t.zie("#inCijfers"); await t.page.fill("#inCijfers", "123456"); await t.wacht(500); };
      await opnieuw(); await t.klik("#pfMail"); await t.wacht(400); await t.beeld("eerst-huidig"); await code("a@voorbeeld.nl");
      const vrij = log.find(l => l[0] === "mail_vrij"); t.klopt(vrij && vrij[2] && !log.some(l => l[0] === "mail_koppel"), "het nieuwe adres ging vóór de code uit de oude mailbox");
      t.klopt(!(await t.app(() => JSON.stringify(localStorage))).includes(vrij[1].p_bewijs), "het bewijs is bewaard op het apparaat");
      await code("nieuw@voorbeeld.nl"); const kop = log.find(l => l[0] === "mail_koppel"); t.klopt(kop && kop[1].p_oud === vrij[1].p_bewijs, "het bewijs ging niet mee"); await t.wacht(300);
      /* weghalen: niet zonder code */
      await opnieuw(); await t.klik("#pfMailWeg"); await t.wacht(400); await t.beeld("weghalen"); const n = log.filter(l => l[0] === "mail_los").length; await t.zie("#inMail", "de vraag om je huidige adres");
      await code("a@voorbeeld.nl"); const weg = log.filter(l => l[0] === "mail_los"); t.klopt(weg.length === n + 1 && weg.at(-1)[2] && stand.mail === null, "weghalen ging zonder code uit de mailbox");
      /* via dit apparaat gekoppeld of bevestigd: geen melding */
      stand = { mail: "a•••@voorbeeld.nl", sinds: "2027-01-19T12:00:00Z", vanaf: straks }; await t.app(() => localStorage.setItem("vestigia:mailGezien", JSON.stringify("2027-01-19T12:00:00Z")));
      await t.page.reload({ waitUntil: "load" }); await t.wacht(3000); await t.nietZie("#inNee", "melding over je eigen adres");
  } },
  { naam: "inloggen-mailbox-kwijt", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const A = "11111111-1111-1111-1111-111111111111", log = [], H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
      const straks = "2027-01-27T10:00:00Z", vast = { mail: "a•••@voorbeeld.nl", sinds: "2027-01-01T10:00:00Z", vanaf: null };
      let stand = Object.assign({ aanvraag: { mail: "x•••@voorbeeld.nl", vanaf: "2027-01-26T10:00:00Z" } }, vast);
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true };' }));
      await t.page.route(/proef\.supabase\.co/, async r => {
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
        const fn = new URL(r.request().url()).pathname.split("/").pop(), a = r.request().postDataJSON() || {}, pas = /eyJ/.test(r.request().headers().authorization || "");
        const geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(d) });
        log.push([fn, a, pas]);
        if (["otp", "logout"].includes(fn)) return geef({});
        if (fn === "verify") return geef({ access_token: "eyJ" + a.email });
        if (fn === "mail_stand") return geef(stand);
        if (fn === "mail_aanvraag"){ stand = Object.assign({ aanvraag: { mail: "n•••@voorbeeld.nl", vanaf: straks } }, vast); return geef({ ok: true, mail: "n•••@voorbeeld.nl", vanaf: straks }); }
        if (fn === "mail_aanvraag_weg"){ stand = Object.assign({}, vast); return geef({ ok: true }); }
        if (fn === "player_name") return geef("Speler A");
        if (fn === "get_progress") return geef({ v: 2, dexId: {} });
        return geef({ message: "bestaat niet" }, 404);
      });
      await t.app(A => localStorage.setItem("vestigia:player", JSON.stringify({ id: A, key: "a".repeat(64), name: "Speler A" })), A);
      await t.page.reload({ waitUntil: "load" });
      /* iemand anders vroeg een ander adres aan: melding, stoppen zonder code */
      await t.zie("#inNee", "de melding over een aanvraag"); await t.beeld("melding");
      await t.klik("#inNee"); await t.zie("#inUit", "uitleg na het stoppen"); await t.beeld("gestopt"); t.klopt(!stand.aanvraag, "de aanvraag loopt nog"); await t.klik("#inLater");
      /* zelf aanvragen: code naar de nieuwe mailbox, geen code uit de oude */
      await t.app(() => showProfiel()); await t.zie("#pfAlleen"); await t.klik("#pfMail"); await t.wacht(400); await t.beeld("ander-adres"); await t.klik("#inKwijt"); await t.wacht(400); await t.beeld("aanvragen");
      await t.page.fill("#inMail", "nieuw@voorbeeld.nl"); await t.klik("#inStuur"); await t.zie("#inCijfers"); await t.page.fill("#inCijfers", "123456");
      await t.zie("#pfStop", "de aanvraag in Mijn profiel"); const v = log.find(l => l[0] === "mail_aanvraag");
      t.klopt(v && v[2] && !log.some(l => l[0] === "mail_koppel" || l[0] === "mail_vrij") && log.filter(l => l[0] === "otp").every(l => l[1].email === "nieuw@voorbeeld.nl"), "aanvragen gaat niet met één code uit de nieuwe mailbox");
      await t.wacht(7000); await t.page.locator("#pfMailSec").scrollIntoViewIfNeeded(); await t.beeld("profiel");
      /* je eigen aanvraag geeft geen melding, ook niet als hij ingaat; een ander apparaat meldt het dan wel */
      await t.page.reload({ waitUntil: "load" }); await t.wacht(3000); await t.nietZie("#inNee", "melding over je eigen aanvraag");
      stand = { mail: "n•••@voorbeeld.nl", sinds: straks, vanaf: new Date(Date.now() + 400 * 864e5).toISOString() };
      await t.page.reload({ waitUntil: "load" }); await t.wacht(3000); await t.nietZie("#inNee", "melding over je eigen adres dat inging");
      await t.app(() => localStorage.removeItem("vestigia:mailGevraagd")); await t.page.reload({ waitUntil: "load" }); await t.zie("#inNee", "melding op een ander apparaat als het adres inging"); await t.klik("#inJa");
      /* intrekken in Mijn profiel */
      stand = Object.assign({ aanvraag: { mail: "n•••@voorbeeld.nl", vanaf: straks } }, vast); await t.app(() => { localStorage.setItem("vestigia:mailGevraagd", JSON.stringify("2027-01-27T10:00:00Z")); localStorage.removeItem("vestigia:mailStand"); showProfiel(); });
      await t.klik("#pfStop"); await t.wacht(600); await t.nietZie("#pfStop", "ingetrokken aanvraag"); t.klopt(!stand.aanvraag, "intrekken lukte niet");
  } },
  /* rij 317: geen code zonder robotcontrole. Turnstile is nagebootst; de echte herkent een testbrowser als robot */
  { naam: "inloggen-robotcontrole", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const A = "11111111-1111-1111-1111-111111111111", otp = [], H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }; let geladen = 0, dicht = true, keurt = true;
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true, captcha: "proefsleutel" };' }));
      await t.page.route(/challenges\.cloudflare\.com/, r => { geladen++; return dicht ? r.abort() : r.fulfill({ contentType: "text/javascript", body: `window.__robot = { stand: "goed", n: 0, weg: 0 };
        window.turnstile = { remove: () => { __robot.weg++; }, render: (el, o) => { const s = __robot.stand, t = "bewijs" + (++__robot.n); __robot.o = o;
          if (s === "goed") setTimeout(() => o.callback(t), 30);
          if (s === "fout") setTimeout(() => o["error-callback"]("300010"), 30);
          if (s === "klik") setTimeout(() => { o["before-interactive-callback"](); el.innerHTML = '<button id="vakje" type="button" style="width:100%;height:65px">Ik ben geen robot</button>'; el.firstChild.onclick = () => { el.innerHTML = ""; o.callback(t); }; }, 30);
          return "w" + __robot.n; } };` }); });
      await t.page.route(/proef\.supabase\.co/, async r => {
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
        const fn = new URL(r.request().url()).pathname.split("/").pop(), a = r.request().postDataJSON() || {}, geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(d) });
        if (fn === "otp"){ otp.push(a); return keurt ? geef({}) : geef({ code: 400, error_code: "captcha_failed", msg: "captcha protection: request disallowed (timeout-or-duplicate)" }, 400); }
        if (fn === "mail_stand") return geef({ mail: null });
        if (fn === "player_name") return geef("Speler A");
        if (fn === "get_progress") return geef({ v: 2, dexId: {} });
        return geef({ message: "bestaat niet" }, 404);
      });
      await t.app(A => localStorage.setItem("vestigia:player", JSON.stringify({ id: A, key: "a".repeat(64), name: "Speler A" })), A);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(1500); await t.sluitPopups(); await t.app(() => showProfiel()); await t.klik("#pfMail"); await t.page.fill("#inMail", "a@voorbeeld.nl");
      t.klopt(geladen === 0, "het script van Cloudflare laadt al vóór ‘Stuur code’");
      const mislukt = async wat => { await t.klik("#inStuur"); await t.page.waitForFunction(() => /geen robot bent/.test(document.querySelector("#inMsg").textContent), null, { timeout: 5000 }); t.klopt(await t.app(() => !document.querySelector("#inStuur").disabled), wat + ": opnieuw proberen kan niet"); };
      await mislukt("script geblokkeerd"); dicht = false;
      await t.klik("#inStuur"); await t.zie("#inCijfers", "het codescherm na de controle");      // dezelfde speler, zonder te verversen
      t.klopt(geladen === 2 && otp.length === 1 && otp[0].gotrue_meta_security.captcha_token === "bewijs1", "de code is gevraagd zonder bewijs: " + JSON.stringify(otp));
      /* elke nieuwe code een nieuw bewijs */
      await t.app(() => { document.querySelector("#inNog").disabled = false; }); await t.klik("#inNog"); await t.wacht(500);
      t.klopt(otp.length === 2 && otp[1].gotrue_meta_security.captcha_token === "bewijs2", "zelfde bewijs twee keer gebruikt");
      /* mislukt, en daarna afgekeurd door de server */
      await t.klik("#inAnder"); await t.app(() => { __robot.stand = "fout"; }); await mislukt("controle mislukt"); t.klopt(otp.length === 2, "toch een code gevraagd"); await t.beeld("mislukt");
      await t.app(() => { __robot.stand = "goed"; }); keurt = false; await mislukt("afgekeurd door de server"); keurt = true;
      /* Cloudflare twijfelt: een vakje om aan te tikken */
      const n = otp.length; await t.app(() => { __robot.stand = "klik"; }); await t.klik("#inStuur"); await t.zie("#vakje", "het vakje"); t.klopt(/vakje/.test(await t.page.textContent("#inMsg")) && otp.length === n, "geen uitleg bij het vakje, of al een code gevraagd"); await t.beeld("vakje");
      await t.klik("#vakje"); await t.zie("#inCijfers"); t.klopt(otp.length === n + 1, "geen code na het vakje");
      /* blad dicht tijdens de controle: geen mail */
      await t.klik("#inAnder"); await t.klik("#inStuur"); await t.zie("#vakje"); await t.app(() => { const cb = __robot.o.callback; Apparaat.sluit(); document.querySelector("#inRobot")?.remove(); cb("laat"); }); await t.wacht(300);
      t.klopt(otp.length === n + 1, "code verstuurd terwijl het blad dicht was");
  } },
  { naam: "inloggen-vraag", thema: ["licht", "donker"], stappen: async t => {
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true };' }));
      await t.app(() => { const A = "11111111-1111-1111-1111-111111111111"; localStorage.setItem("vestigia:player", JSON.stringify({ id: A, key: "a".repeat(64), name: "Speler A" })); localStorage.setItem("vestigia:mailStand", JSON.stringify({ id: A, mail: null })); });
      await t.page.reload({ waitUntil: "load" }); await t.wacht(1500); await t.sluitPopups();
      await t.gok(await t.doel()); await t.wacht(1500); await t.sluitPopups();
      t.klopt(!(await t.page.locator("#utMail").count()), "de vraag kwam al na één dagcasus");
      /* de regels: vanaf 3 gespeeld, hooguit 3 keer, 14 dagen ertussen */
      const kan = (n, terug) => t.app(([n, terug]) => { localStorage.removeItem("vestigia:mailLater"); const o = dagStats; dagStats = () => ({ played: 3 }); n === null ? localStorage.removeItem("vestigia:mailVraag") : localStorage.setItem("vestigia:mailVraag", JSON.stringify({ n, dag: todayIndex() - terug })); const r = !!Inlog.vraag(); dagStats = o; return r; }, [n, terug]);
      t.klopt(await kan(null) && !(await kan(1, 13)) && await kan(1, 14) && !(await kan(3, 40)), "de vraag komt te vaak of te weinig");
      await t.app(() => { localStorage.removeItem("vestigia:mailVraag"); window.__ds = dagStats; dagStats = () => Object.assign({}, window.__ds(store.get()), { played: 3 }); renderResult(); });
      await t.zie("#utMail", "de vraag in de uitslag"); await t.page.locator("#utMail").scrollIntoViewIfNeeded(); await t.beeld("vraag");
      await t.klik("#utMailLater"); await t.app(() => renderResult()); t.klopt(!(await t.page.locator("#utMail").count()), "de vraag kwam terug na ‘Later’");
      await t.app(() => showProfiel()); await t.wacht(600); await t.sluitPopups(); await t.page.locator("#pfMailSec").scrollIntoViewIfNeeded(); await t.beeld("profiel"); await t.klik("#pfMail"); await t.wacht(400); await t.beeld("adres");
  } },
  /* rij 310 fout 4: de spellen komen eerst aan, dan pas de voortgang (anders telt de server een nieuwe plaat pas de volgende keer)
     en dan pas het saldo. In beide volgordes van aankomst, bij een fout, zonder internet en met een tweede apparaat. */
  { naam: "nieuwe-plaat-spellen-voor-voortgang", op: ["telefoon"], kern: true, stappen: async t => {
      const P = { id: "11111111-1111-4111-8111-111111111111", key: "a".repeat(64), name: "Speler A" };
      const db = { prog: null, log: [], traag: { submit_games: 0, save_progress: 0, submit_result: 0 }, stuk: false, weg: false, ander: false };
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, async r => {
        const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: kop, body: JSON.stringify(d) });
        if (r.request().method() === "OPTIONS") return geef({});
        const fn = r.request().url().split("/rpc/")[1], a = r.request().postDataJSON() || {};
        if (db.weg) return r.abort("internetdisconnected");
        db.log.push(fn + " begin");
        if (db.traag[fn]) await new Promise(k => setTimeout(k, db.traag[fn]));
        db.log.push(fn);
        if (fn === "get_progress") return geef(db.prog);
        if (fn === "save_progress"){ db.prog = a.p_progress; return geef(null); }
        if (fn === "submit_games"){ if (db.stuk) return geef({ message: "vol" }, 500);
          if (db.ander){ db.ander = false; db.prog = { v: 2, dexId: { egel: { w: 1, seen: 1, ks: [0] } } }; }   // de laptop slaat intussen iets op
          return geef(a.p_games.length); }
        if (fn === "submit_result") return geef(5);
        if (fn === "wallet") return geef({ saldo: 5, verdiend: 5 });
        if (fn === "player_name") return geef(P.name);
        return geef([]);
      });
      await t.app(P => { localStorage.setItem("vestigia:player", JSON.stringify(P)); localStorage.setItem("vestigia:codeBewaard", "1"); }, P);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups();
      const speel = async () => { db.log.length = 0; await t.app(() => { const st = store.get(); st.log = (st.log || []).concat({ t: Date.now(), m: "free", d: null, s: "das", k: 0, x: false, w: true, p: 1, c: 1 }); st.dex.das = { w: 1, seen: 1, ks: [0] }; store.set(st); online.afterGame(); }); };
      const volgorde = () => { const i = n => db.log.indexOf(n); return i("submit_games") >= 0 && i("save_progress begin") > i("submit_games") && db.log.lastIndexOf("wallet") > i("save_progress"); };
      for (const [wat, traag] of [["trage spellen", { submit_games: 1500 }], ["trage voortgang", { save_progress: 800 }]]){
        db.traag = traag; await speel(); await t.wacht(4000);
        t.klopt(volgorde(), `${wat}: verkeerde volgorde: ${db.log.filter(x => !x.endsWith("begin")).join(", ")}`);
      }
      db.traag = { submit_games: 1500 }; db.ander = true; await speel(); await t.wacht(4000);
      t.klopt(db.prog.dexId.egel && db.prog.dexId.das, "wat het andere apparaat opsloeg is overschreven: " + Object.keys(db.prog.dexId));
      db.traag = {}; db.stuk = true; db.prog = null; await speel(); await t.wacht(3000);
      t.klopt(db.prog && db.prog.dexId.das, "bij een fout van de server is de voortgang niet bewaard");
      db.stuk = false; db.weg = true; db.prog = null; await speel(); await t.wacht(2500);
      t.klopt(await t.app(() => !!store.get().dex.das && store.get().log.some(e => !e.up)), "zonder internet is er iets van dit toestel verdwenen");
      db.weg = false; db.log.length = 0; await t.app(() => online.syncSoon()); await t.wacht(3000);
      t.klopt(db.prog && db.prog.dexId.das && db.log.indexOf("save_progress begin") > db.log.indexOf("submit_games"), "na de verbinding komt niet eerst het spel en dan de voortgang: " + db.log.join(", "));
  } },
  /* rij 334: mislukt opslaan door een storing op de server, dan horen we dat later alsnog. Geen internet is geen melding. */
  { naam: "storing-bij-opslaan-gemeld", kern: true, op: ["telefoon"], stappen: async t => {
      const P = { id: "11111111-1111-4111-8111-111111111111", key: "a".repeat(64), name: "Speler A" };
      const db = { stand: {}, leeg: {}, weg: false, meld: [], opgeslagen: 0 };
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => {
        const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: kop, body: JSON.stringify(d) });
        if (r.request().method() === "OPTIONS") return geef({});
        if (db.weg) return r.abort("internetdisconnected");
        const fn = r.request().url().split("/rpc/")[1], a = r.request().postDataJSON() || {};
        if (db.stand[fn]) return geef({ message: "Key (name)=(Speler A) storing" }, db.stand[fn]);
        if (fn in db.leeg) return r.fulfill({ status: 200, contentType: "application/json", headers: kop, body: db.leeg[fn] });
        if (fn === "meld_fout"){ db.meld.push(a); return r.fulfill({ status: 204, headers: kop }); }
        if (fn === "get_progress") return geef({});
        if (fn === "save_progress"){ db.opgeslagen++; return r.fulfill({ status: 204, headers: kop }); }
        if (fn === "submit_games") return geef((a.p_games || []).length);
        if (fn === "player_name") return geef(P.name);
        return geef([]);
      });
      const wacht = () => t.app(() => localStorage.getItem("vestigia:foutwacht"));
      const opnieuw = async () => { await t.page.reload({ waitUntil: "load" }); await t.wacht(1500); await t.sluitPopups(); };
      const sync = async () => { await t.app(() => online.syncSoon()); await t.wacht(1800); };
      await t.app(P => { localStorage.setItem("vestigia:player", JSON.stringify(P)); localStorage.setItem("vestigia:codeBewaard", "1");
        const st = store.get(); st.dex = { das: { w: 1, seen: 1, ks: [0] } }; store.set(st); }, P);
      await opnieuw();
      const heel = async wanneer => t.klopt(await t.app(() => !!store.get().dex.das && !!online.player()), `${wanneer}: voortgang van dit toestel verdwenen`);

      db.weg = true; await sync(); await sync();
      t.klopt(!(await wacht()), "geen internet werd als storing bewaard");
      db.weg = false; await sync(); t.klopt(!db.meld.length, "geen internet gaf een melding");

      for (const [fn, status] of [["save_progress", 500], ["get_progress", 503], ["submit_games", 502]]){
        await opnieuw(); db.meld.length = 0;
        if (fn === "submit_games") await t.app(() => { const st = store.get(); st.log = (st.log || []).concat({ t: Date.now(), m: "free", d: null, s: "das", k: 0, x: false, w: true, p: 1, c: 1 }); store.set(st); });
        db.stand = { [fn]: status, meld_fout: 500 }; await sync(); await sync();
        const bewaard = await wacht();
        t.klopt(bewaard && bewaard.includes(`${fn} ${status}`), `${fn} ${status}: de melding is niet op het toestel bewaard (${bewaard})`);
        await heel(`${fn} ${status}`);
        await opnieuw(); t.klopt(!!(await wacht()), "de melding is weggegooid terwijl de storing nog duurt");
        db.stand = {}; await opnieuw(); await sync();
        t.klopt(db.meld.length === 1 && db.meld[0].p_bericht === `${fn} ${status}` && db.meld[0].p_plek === "syncNu · 20/1", `${fn} ${status}: niet precies één melding achteraf: ${JSON.stringify(db.meld.map(m => m.p_bericht))}`);
        const alles = JSON.stringify(db.meld[0]);
        t.klopt(![P.id, P.key, P.name, "das", "dex"].some(x => new RegExp(`\\b${x}\\b`).test(alles)), "er staan gegevens van de speler in de melding: " + alles);
        t.klopt(!(await wacht()), "de verstuurde melding staat er nog");
      }

      /* alleen het opslaan stuk: de melding kan meteen weg, en maar één keer per sessie */
      await opnieuw(); db.meld.length = 0; db.stand = { save_progress: 500 }; await sync(); await sync(); await sync();
      t.klopt(db.meld.length === 1, "niet één keer per sessie: " + db.meld.length);

      /* een leeg antwoord bij het ophalen: niet opslaan (dat kan de server overschrijven), wel melden */
      db.stand = {}; await opnieuw(); db.meld.length = 0; db.leeg = { get_progress: "" }; db.opgeslagen = 0; await sync();
      t.klopt(!db.opgeslagen, "na een leeg antwoord toch opgeslagen");
      t.klopt(db.meld.length === 1 && db.meld[0].p_bericht === "get_progress leeg antwoord", "leeg antwoord niet gemeld: " + JSON.stringify(db.meld.map(m => m.p_bericht)));

      /* een inlogpagina van openbare wifi is geen storing */
      db.leeg = {}; await opnieuw(); db.meld.length = 0; db.leeg = { get_progress: "<html>Log in op de wifi</html>" }; db.opgeslagen = 0; await sync();
      t.klopt(!db.opgeslagen && !db.meld.length && !(await wacht()), "een wifi-inlogpagina werd opgeslagen of gemeld");

      /* een leeg antwoord bij de spellen: ze blijven klaarstaan */
      db.leeg = { submit_games: "" };
      await t.app(() => { const st = store.get(); st.log = (st.log || []).concat({ t: Date.now() + 5, m: "free", d: null, s: "das", k: 0, x: false, w: true, p: 1, c: 1 }); store.set(st); });
      await opnieuw(); await sync();
      t.klopt(await t.app(() => store.get().log.some(e => !e.up)), "na een leeg antwoord staat het spel als verstuurd");
      await heel("leeg antwoord");

      /* alleen openen, niet spelen: ook dan één melding */
      db.leeg = {}; db.stand = {}; await opnieuw(); await sync(); db.meld.length = 0;
      db.stand = { get_progress: 500 }; await opnieuw();
      t.klopt(db.meld.length === 1 && db.meld[0].p_bericht === "get_progress 500", "storing bij het openen niet één keer gemeld: " + JSON.stringify(db.meld.map(m => m.p_bericht)));

      /* weigert de server de melding zelf (4xx), dan blijft de app hem niet eindeloos sturen */
      db.stand = { save_progress: 500, meld_fout: 404 }; await opnieuw(); await sync();
      t.klopt(!(await wacht()), "een geweigerde melding blijft staan");

      /* volle opslag: dan gaat de melding meteen weg */
      db.stand = {}; await opnieuw(); db.meld.length = 0; db.stand = { save_progress: 500 };
      await t.app(() => { const echt = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v){ if (k === "vestigia:foutwacht") throw new DOMException("vol", "QuotaExceededError"); return echt.call(this, k, v); }; });
      await sync(); t.klopt(db.meld.length === 1, "bij volle opslag geen melding: " + db.meld.length);
      await heel("volle opslag");
  } },
  { naam: "lange-spelersnaam-past", op: ["telefoon", "laptop"], kern: true, stappen: async t => {
      /* rij 310: 20 tekens zonder spatie, de langste die kan */
      const NAAM = "WWWWWWWWWWWWWWWWWWWW", P = { id: "11111111-1111-4111-8111-111111111111", key: "a".repeat(64), name: NAAM };
      const rij = (name, points) => ({ name, points, won: 1, played: 1, tries: 1, clues: 1, expert: true });
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, async r => {
        const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, geef = d => r.fulfill({ contentType: "application/json", headers: kop, body: JSON.stringify(d) });
        if (r.request().method() === "OPTIONS") return geef({});
        const fn = r.request().url().split("/rpc/")[1];
        if (/^leaderboard/.test(fn)) return geef([rij("Aa", 900), rij("Bb", 800), rij("Cc", 700), rij(NAAM, 600), rij("MMMMMMMMMMMMMMMMMMMM", 500)]);
        if (fn === "player_name") return geef(NAAM);
        if (fn === "get_progress") return geef(null);
        if (fn === "wallet") return geef({ saldo: 5, verdiend: 5 });
        if (fn === "save_progress" || fn === "submit_games") return geef(null);
        return geef([]);
      });
      await t.app(P => { localStorage.setItem("vestigia:player", JSON.stringify(P)); localStorage.setItem("vestigia:codeBewaard", "1"); }, P);
      const breed = t.page.viewportSize().width < 700 ? [320, 360, 390] : [t.page.viewportSize().width];
      for (const donker of [false, true]) for (const br of breed){
        await t.page.setViewportSize({ width: br, height: 800 });
        await t.page.reload({ waitUntil: "load" }); await t.wacht(1200); await t.sluitPopups();
        await t.app(donker => { document.documentElement.classList.toggle("donker", donker); showRank("week"); }, donker);
        await t.wacht(1500); await t.sluitPopups();
        const fout = await t.app(() => [...document.querySelectorAll("#rankList > li[data-n]")].filter(li => !li.classList.contains("podium")).flatMap(li => {
          const b = li.querySelector(".who b"), pts = li.querySelector(".pts"), r = document.createRange(); r.selectNodeContents(b);
          const w = li.querySelector(".who").getBoundingClientRect(), zicht = Math.min(r.getBoundingClientRect().right, getComputedStyle(b).overflow === "hidden" ? b.getBoundingClientRect().right : 1e9);
          return zicht > pts.getBoundingClientRect().left - 2 || pts.getBoundingClientRect().right > li.getBoundingClientRect().right || zicht > w.right + 1 ? [b.textContent] : [];
        }));
        t.klopt(await t.app(() => document.querySelectorAll("#rankList > li[data-n]:not(.podium)").length === 2), "de ranglijst staat er niet");
        t.klopt(!fout.length, `${br}px${donker ? " donker" : ""}: naam loopt onder de punten: ${fout}`);
        await t.app(() => showProfiel()); await t.wacht(1500); await t.sluitPopups();
        const regels = await t.app(() => [...document.querySelectorAll("#profielView .pfkaart h3")].map(h => Math.round(h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight)) + (h.scrollWidth > h.clientWidth + 1 ? 10 : 0)));
        t.klopt(regels.length === 1 && regels[0] === 1, `${br}px${donker ? " donker" : ""}: de naam in Mijn profiel staat niet op één regel (${regels})`);
      }
  } },
  { naam: "wrapped-niet-in-menu-zonder-2026", op: ["telefoon", "laptop"], datum: "2027-01-10T12:00:00", stappen: async t => {
      /* rij 310: wie in 2026 niet speelde, krijgt de tegel niet; wie wel speelde houdt hem, ook zonder naam */
      await t.sluitPopups();
      const tegel = log => t.app(log => { const st = store.get(); st.log = log; st.dex = log.length ? { das: { w: 1, seen: 1, ks: [0] } } : {}; store.set(st);
        closeMenu(true); openMenu(); const zien = !document.getElementById("menuWrappedRij").hidden; closeMenu(true); return zien; }, log);
      const spel = d => ({ t: Date.parse(d), m: "free", d: null, s: "das", k: 0, x: false, w: true, p: 1, c: 1 });
      t.klopt(!(await tegel([])), "‘Wrapped 2026’ staat in het menu van wie nog nooit speelde");
      t.klopt(!(await tegel([spel("2027-01-03T12:00:00+01:00")])), "‘Wrapped 2026’ staat in het menu van wie pas in 2027 begon");
      t.klopt(await tegel([spel("2026-12-03T12:00:00+01:00"), spel("2027-01-03T12:00:00+01:00")]), "wie in 2026 speelde, is de tegel kwijt");
  } },
  { naam: "wrapped-wacht-zonder-internet", op: ["telefoon"], datum: "2027-01-03T12:00:00", stappen: async t => {
      /* rij 310: staat de Wrapped nog te wachten, dan gaat zonder internet geen andere melding vóór; de balk ligt niet over een venster */
      await t.sluitPopups(); await t.wacht(1500);
      await t.app(() => { const st = store.get(); st.log = [{ t: Date.parse("2026-12-03T12:00:00+01:00"), m: "free", d: null, s: "das", k: 0, x: false, w: true, p: 1, c: 1 }]; st.dex = { das: { w: 1, seen: 1, ks: [0] } }; store.set(st);
        ["vestigia:wrapped-gezien", "vestigia:wrapped-dag"].forEach(k => localStorage.removeItem(k)); localStorage.setItem("vestigia:nieuw:vesti", "1");
        window.__ander = 0; Wachtrij.voeg({ id: "proef", prio: 1, kan: () => true, toon: () => { window.__ander++; } }); });
      /* terugkomen na een nacht weg: de wachtrij draait opnieuw */
      const terug = async () => { await t.page.clock.fastForward("24:00:00"); await t.wacht(2500); };
      await t.page.context().setOffline(true); await terug();
      t.klopt(await t.app(() => window.__ander === 0 && !document.querySelector("#wrUitpakken")), "zonder internet ging er een andere melding vóór de Wrapped");
      await t.page.context().setOffline(false); await terug();
      t.klopt(await t.app(() => !!document.querySelector("#wrUitpakken") && window.__ander === 0), "met internet komt de Wrapped niet alsnog vanzelf");
  } },
  { naam: "geen-verbinding-niet-over-venster", op: ["telefoon"], stappen: async t => {
      await t.sluitPopups();
      const balk = () => t.app(() => { const b = document.getElementById("toast"); return !b.hidden && /Geen verbinding/.test(b.textContent); });
      await t.app(() => { document.getElementById("help").hidden = false; });
      await t.page.context().setOffline(true);
      await t.app(() => online.rpc("shop").catch(() => {})); await t.wacht(1500);
      t.klopt(!(await balk()), "de balk ‘Geen verbinding’ ligt over een venster");
      await t.app(() => { document.getElementById("help").hidden = true; }); await t.wacht(1500);
      t.klopt(await balk(), "na het sluiten van het venster komt de balk niet");
      await t.app(() => { document.getElementById("help").hidden = false; }); await t.wacht(800);
      t.klopt(!(await balk()), "een venster dat daarna opent, heeft de balk over zich heen");
      await t.page.context().setOffline(false);
  } },
  { naam: "soortencheck-met-server", op: ["telefoon"], datum: "2027-01-22T10:00:00", stappen: async t => {
      const log = []; let uit = false, getoond = 0;
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, async r => {
        const fn = r.request().url().split("/rpc/")[1], a = r.request().postDataJSON();
        if (!fn.startsWith("lw_check")) return r.abort("internetdisconnected");
        if (uit) return r.abort("internetdisconnected");
        log.push([fn, a]);
        const geef = d => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(d) });
        if (fn === "lw_check_status") return geef({ open: true, meetmoment: "jan2027", bezig: getoond > 0, aantal: 3, tot: "2027-01-24" });
        if (fn === "lw_check_begin") return geef({ check: "c1", aantal: 3, volgende: getoond + 1, seconden: 20 });
        if (fn === "lw_check_vraag"){ getoond = a.p_nr; return geef({ nr: a.p_nr, tekst: `Proefvraag ${a.p_nr}. Welke soort is het?`, opties: ["A", "B", "C", "D"] }); }
        if (fn === "lw_check_klaar") return geef({ avatar: "lw-rups", zelfinschatting: false, achtergrond: false });
        return r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } });
      });
      await t.app(() => localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "Testspeler" })));
      await t.page.reload({ waitUntil: "load" });
      await t.page.locator("#soortencheck").waitFor({ timeout: 20000 }); await t.wacht(350);
      await t.klik("[data-voorbeeld]"); await t.wacht(350); await t.klik('[data-plek="2"]'); await t.wacht(350); await t.klik('[data-zek="zeker"]'); await t.wacht(350);
      t.klopt(!log.some(l => /antwoord|begin/.test(l[0])), "de voorbeeldvraag ging naar de server");
      await t.klik("[data-ga]"); await t.zie('[data-plek="0"]', "vraag 1"); await t.wacht(350);
      /* internet weg midden in een vraag: het antwoord blijft bewaard en gaat later alsnog, met de tijd van toen */
      uit = true; await t.klik('[data-plek="3"]'); await t.wacht(350); await t.klik('[data-zek="twijfel"]'); await t.wacht(1200);
      await t.zie(".sck-laden", "‘Geen verbinding’"); uit = false;
      await t.zie(".sck-top span:has-text('Vraag 2 van 3')", "vraag 2 na het herstel");
      const a1 = log.filter(l => l[0] === "lw_check_antwoord").map(l => l[1]);
      t.klopt(a1.length === 2 && a1[0].p_plek === 3 && a1[0].p_zekerheid === null && a1[1].p_zekerheid === "twijfel" && a1[1].p_ms === a1[0].p_ms, "het antwoord kwam niet goed aan: " + JSON.stringify(a1));
      /* herladen tijdens vraag 2: verder bij vraag 3, nooit terug naar 2 */
      await t.page.reload({ waitUntil: "load" }); await t.page.locator("#soortencheck").waitFor({ timeout: 20000 }); await t.wacht(350);
      await t.klik("[data-ga]"); await t.zie(".sck-top span:has-text('Vraag 3 van 3')", "vraag 3 na herladen"); await t.wacht(350);
      await t.klik('[data-plek="0"]'); await t.wacht(350); await t.klik('[data-zek="gok"]');
      await t.zie(".sck-av", "de rups na de laatste vraag");
  } },
  /* rij 280: eerst spelen, dan de check als kaart onder de uitslag; na ‘Later’ drie dagen stil, op de laatste dag altijd nog één keer */
  { naam: "soortencheck-kaart", op: ["telefoon"], url: "?uiterlijk=nieuw", datum: "2027-01-18T10:00:00", thema: ["licht", "donker"], stappen: async t => {
      let bezig = false, tot = "2027-01-24"; const log = [];
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, async r => {
        const fn = r.request().url().split("/rpc/")[1], geef = d => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(d) });
        log.push(fn);
        if (fn === "lw_check_status") return geef({ open: true, meetmoment: "jan2027", bezig, aantal: 16, tot });
        if (fn === "submit_result" || fn === "lw_check_begin") return fn === "submit_result" ? geef(null) : geef({ check: "c1", aantal: 16, volgende: 1, seconden: 20 });
        return r.abort("internetdisconnected");
      });
      await t.app(() => { localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "Testspeler" })); localStorage.setItem("vestigia:wrapped-gezien", "1");
        const st = store.get(); st.log = [{ t: Date.now() - 20 * 864e5, m: "daily", d: todayIndex() - 20, s: "das", k: 0, x: false, w: true, p: 1, c: 1 }]; store.set(st); });
      const open = async () => { await t.page.reload({ waitUntil: "load" }); await t.wacht(6500); };
      await open(); await t.nietZie("#soortencheck", "de check vóór de casus van vandaag"); await t.nietZie("#utCheck", "de kaart vóór de uitslag"); await t.sluitPopups();
      await t.gok(await t.doel()); await t.zie("#utCheck", "de kaart onder de uitslag"); await t.wacht(4500); await t.sluitPopups();
      await t.app(() => $("utCheck").scrollIntoView({ block: "center", behavior: "instant" })); await t.beeld("kaart");
      await t.klik("#utCheck [data-mee]"); await t.zie("#soortencheck [data-voorbeeld]", "het startscherm na ‘Doe mee’"); await t.wacht(350);
      await t.klik("#soortencheck [data-later]"); await t.nietZie("#utCheck", "de kaart na ‘Later deze week’");
      const later = n => t.app(n => localStorage.setItem("vestigia:check-later", JSON.stringify(todayIndex() - n)), n);
      for (const [n, wel] of [[0, false], [1, false], [2, false], [3, true]]){ await later(n); await open(); await (wel ? t.zie("#utCheck", `de kaart ${n} dagen na ‘Later’`) : t.nietZie("#utCheck", `de kaart ${n} dagen na ‘Later’`)); await t.nietZie("#soortencheck", "de check vanzelf op maandag"); }
      /* laatste dag: ook binnen de drie dagen rust */
      tot = "2027-01-18"; await later(1); await open(); await t.zie("#soortencheck", "de check op de laatste dag");
  } },
  /* de uitslag legt je eigen verwarring uit (data/verwar.js) en toont de sleutelzin van de casus */
  { naam: "uitslag-verschil", url: "?uiterlijk=nieuw", op: ["telefoon", "laptop"], thema: ["licht", "donker"], stappen: async t => {
      if (BEELDEN) await t.wacht(4000);      // de opening uit beeld
      const uitslag = (id, gokken) => t.app(([id, gokken]) => { S = newGame("free", false, id, 0, 0); S.guesses = gokken; S.status = gokken.includes(id) ? "won" : "lost"; render();
        const h = document.querySelector("#resultCard .herken"); h.scrollIntoView({ block: "center" });
        return { tekst: h.textContent, sleutel: h.textContent.includes(BY_ID.get(id).cs[0].sl.t), breed: h.getBoundingClientRect().right <= innerWidth && document.documentElement.scrollWidth <= innerWidth }; }, [id, gokken]);
      let u = await uitslag("aardmuis", ["wolf", "rosse-woelmuis", "steenuil", "aardmuis"]);
      t.klopt(u.sleutel, "de sleutelzin ontbreekt"); t.klopt(u.breed, "het vak past niet op het scherm");
      t.klopt(/Jij gokte de rosse woelmuis/.test(u.tekst) && /tweekleurige staart/.test(u.tekst), "het verschil met de laatste gok in de juiste diergroep ontbreekt");
      await t.beeld("paar");
      u = await uitslag("huisspitsmuis", ["steenuil", "egel", "wezel", "das", "bunzing"]);
      t.klopt(/De huisspitsmuis eet vooral ongewervelden.*De bunzing eet vooral gewervelde dieren/.test(u.tekst), "zonder eigen tekst horen de kenmerken het verschil te geven");
      await t.beeld("kenmerken");
      u = await uitslag("glanskop", ["das", "glanskop"]);
      t.klopt(!/Jij gokte/.test(u.tekst) && /Verwar niet met\s*Matkop\./.test(u.tekst), "gok uit een andere diergroep: gewoon ‘Verwar niet met’, met de echte dubbelganger");
      await t.beeld("dubbelganger");
      u = await uitslag("rosse-woelmuis", ["aardmuis"]);
      t.klopt(/Jij gokte de aardmuis/.test(u.tekst), "het paar hoort in beide richtingen te werken");
      const fout = await t.app(() => TARGETS.flatMap(a => KIESBAAR.filter(b => b.g === a.g && b.id !== a.id).map(b => [a, b, verschilMet(a, b)])).filter(([a, b, v]) => /undefined|NaN/.test(v) || /deze (soort|vogel)/i.test(v) || (a.g === "V" && /cm lang/.test(v))).map(([a, b]) => a.id + "|" + b.id));
      t.klopt(!fout.length, "tekst klopt niet bij " + fout.slice(0, 5));
  } },
  /* rij 283: de knop ‘Oefen met reptielen, amfibieën en vissen’ maakte de uitslag breder dan de telefoon */
  { naam: "uitslag-past-op-telefoon", op: ["telefoon"], kern: true, stappen: async t => {
      for (const nieuw of [false, true]) for (const b of [360, 375, 390, 430]){
        await t.page.setViewportSize({ width: b, height: 844 });
        const mis = await t.app(n => { document.documentElement.classList.toggle("nieuw", n);
          return [...new Set(TARGETS.map(x => x.g))].flatMap(g => [true, false].map(w => { const x = TARGETS.find(x => x.g === g); S = newGame("daily", false, x.id, 0, todayIndex() + 1);
            S.guesses = w ? [x.id] : KIESBAAR.filter(s => s.id !== x.id && !isTwin(s.id)).slice(0, 5).map(s => s.id); S.status = w ? "won" : "lost"; render();
            const r = $("resultCard").getBoundingClientRect(); return r.right > innerWidth || [...$("resultCard").querySelectorAll(".btn")].some(k => k.getBoundingClientRect().right > r.right || k.scrollWidth > k.clientWidth + 1) ? g + (w ? "+" : "-") : null; })).filter(Boolean); }, nieuw);
        t.klopt(!mis.length, `${nieuw ? "nieuw" : "oud"} uiterlijk, ${b} px: uitslag past niet bij ${mis}`);
        /* elke soort, niet alleen de eerste per diergroep: een lange naam blijft binnen de kaart en breekt nooit midden in een woord */
        const lang = await t.app(() => { const uit = []; for (const x of TARGETS){ S = newGame("daily", false, x.id, 0, todayIndex() + 1); S.guesses = [x.id]; S.status = "won"; render();
          const h = $("resultCard").querySelector("h3"), k = $("resultWrap").getBoundingClientRect().right, tekst = h.firstChild; let mis = $("resultCard").getBoundingClientRect().right > k + 1;
          for (const m of tekst.data.matchAll(/[^\s-]+/g)){ const r = document.createRange(); r.setStart(tekst, m.index); r.setEnd(tekst, m.index + m[0].length); if (r.getClientRects().length > 1) mis = true; }
          if (mis) uit.push(x.n); } return uit; });
        t.klopt(!lang.length, `${nieuw ? "nieuw" : "oud"} uiterlijk, ${b} px: de naam past niet bij ${lang.join(", ")}`);
        const plaat = await t.app(() => { const uit = TARGETS.filter(x => { openPlate(x.id); const h = $("plateH"), r = document.createRange(), d = h.firstChild; let mis = $("plateSheet").getBoundingClientRect().right > innerWidth;
          for (const m of d.data.matchAll(/[^\s-]+/g)){ r.setStart(d, m.index); r.setEnd(d, m.index + m[0].length); if (r.getClientRects().length > 1) mis = true; } return mis; }).map(x => x.n); $("plateView").hidden = true; return uit; });
        t.klopt(!plaat.length, `${nieuw ? "nieuw" : "oud"} uiterlijk, ${b} px: de plaat past niet bij ${plaat.join(", ")}`);
        /* rij 310 fout 2: elke soort als nieuwe plaat in de uitslag: alles binnen beeld en nooit midden in een woord */
        const ontdek = await t.app(() => TARGETS.filter(x => { S = newGame("daily", false, x.id, 0, todayIndex() + 1); S.guesses = [x.id]; S.status = "won"; S.nieuwePlaat = true; freshResult = true; render();
          const o = $("resultCard").querySelector(".ontdek"); if (!o) return true; const rand = o.getBoundingClientRect().right;
          let mis = rand > $("resultWrap").getBoundingClientRect().right + 1 || [...o.querySelectorAll("*")].some(e => !e.matches(".sluier, .stamp") && e.getBoundingClientRect().right > rand + 1) || [...o.querySelectorAll(".band, .mid")].some(e => e.scrollWidth > e.clientWidth + 1);
          const plaat = o.querySelector(".ontdekplaat").getBoundingClientRect(); if ([...o.querySelectorAll(".band > *, .nm, .sc")].some(e => e.getBoundingClientRect().right > plaat.right + 1)) mis = true;   // niets van de plaat valt weg
          for (const el of o.querySelectorAll("p b, .nm")) for (const tekst of el.childNodes) if (tekst.nodeType === 3) for (const m of tekst.data.matchAll(/[^\s\u00AD-]+/g)){ const r = document.createRange(); const top = i => { r.setStart(tekst, i); r.setEnd(tekst, i + 1); const q = [...r.getClientRects()]; return Math.round(q[q.length - 1].top); };   // laatste vak: een afbreekstreepje op de regel erboven telt niet
            if (top(m.index) !== top(m.index + m[0].length - 1)) mis = true; }
          return mis; }).map(x => x.n));
        t.klopt(!ontdek.length, `${nieuw ? "nieuw" : "oud"} uiterlijk, ${b} px: ‘Nieuwe soort!’ past niet bij ${ontdek.length} soorten, o.a. ${ontdek.slice(0, 4).join(", ")}`);
      }
  } },
  /* rij 280: ook bij goed schuift de pagina na de dagcasus naar de uitslag, met de nieuwe plaat bovenaan; bij oefenen niet */
  { naam: "goed-geraden-naar-uitslag", url: "?uiterlijk=nieuw", datum: "2027-01-20T12:00:00", stappen: async t => {
      await t.sluitPopups(); await t.gok(await t.fout(0)); await t.gok(await t.doel());
      await t.zie("#uitslagBalk", "de balk ‘Gedetermineerd’"); await t.wacht(4500); await t.sluitPopups(); await t.wacht(3200);
      const m = await t.app(() => { const r = $("resultCard"), h = r.querySelector(".verdict").getBoundingClientRect(), p = r.querySelector(".ontdek").getBoundingClientRect(), w = r.querySelector(".sleutelbox"); return { h: h.top, p: p.top, w: w ? w.getBoundingClientRect().top : 1e9, H: innerHeight, stil: $("resultWrap").classList.contains("wachtopbeeld") }; });
      t.klopt(m.h >= 60 && m.h < m.H * .5 && m.p < m.H && m.p < m.w && !m.stil, "de uitslag of de nieuwe plaat staat niet in beeld: " + JSON.stringify(m));
      await t.beeld("goed");
      await t.app(() => startFree()); await t.wacht(600); await t.sluitPopups(); await t.gok(await t.doel()); await t.wacht(3500);
      t.klopt(await t.app(() => { const b = $("uitslagBalk").getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }), "bij oefenen schoof de balk ‘Gedetermineerd’ uit beeld");
  } },
  { naam: "wrapped-niet-voor-januari", datum: "2026-12-31T20:00:00+01:00", stappen: async t => {
      await t.nietZie("#wrapped", "de Wrapped op 31 december");
      t.klopt(await t.app(() => document.getElementById("menuWrappedRij").hidden), "‘Wrapped 2026’ staat al in het menu vóór 1 januari");
  } },
  { naam: "wrapped-menu-januari-zonder-internet", datum: "2027-01-20T10:00:00", stappen: async t => {
      await t.sluitPopups();
      await t.nietZie("#wrapped", "de Wrapped die na 15 januari nog vanzelf opent");
      await t.app(() => { const st = store.get(); st.log = [{ t: Date.parse("2026-12-03T12:00:00+01:00"), m: "free", d: null, s: "das", k: 0, x: false, w: true, p: 1, c: 1 }]; store.set(st); });   // wie in 2026 speelde
      await t.klik("#menuBtn");
      await t.zie("#menuWrapped", "‘Wrapped 2026’ in het menu");
      await t.klik("#menuWrapped");
      await t.klik("#wrUitpakken"); await t.wacht(1100);
      await t.zie("#wrOpnieuw", "‘Probeer opnieuw’ zonder internet");
      await t.beeld("zonder-internet");
  } },

  /* update 160: per keer openen hooguit twee pop-ups, eerst één losse en dan meteen de combi. Een tweede losse komt de
     volgende keer en zijn kan() wordt niet eens aangeroepen (advent bewaart daar al dat je iets zag). */
  /* een nieuwe speler ziet vóór zijn eerste dagcasus geen dwaalgast en geen ‘Nieuw in Vestigia’; daarna wel, en wie al speelde altijd */
  { naam: "wachtrij-eerst-de-dagcasus", kern: true, op: ["telefoon"], speler: false, datum: "2027-01-20T12:00:00", stappen: async t => {
      await t.klik("#eerstNieuw"); await t.zie("#welkomH"); for (let i = 0; i < 8 && await t.page.locator(".uitleg").count(); i++){ await t.klik(await t.page.locator(".uitleg button:has-text('Overslaan')").count() ? ".uitleg button:has-text('Overslaan')" : ".uitleg button.btn"); await t.wacht(500); }
      const proef = () => t.app(async () => {
        const log = window.__wlog = []; window.__nr = (window.__nr || 0) + 1; const nr = window.__nr, van = () => window.__nr === nr;
        Wachtrij.voeg({ id: "dwaalgast", prio: 0.01, kan: () => van(), toon: () => { log.push("dwaalgast"); } });
        Wachtrij.voeg({ id: "duel", prio: 0.02, kan: () => van() && !log.length, toon: () => { log.push("duel"); } });
        Wachtrij.voeg({ id: "t-nieuw", prio: 1.99, combi: true, naam: "Nieuw", kan: () => van(), toon: () => { log.push("nieuw"); } });
        Wachtrij.opnieuw(); await new Promise(r => setTimeout(r, 4000)); return log.join();
      });
      let l = await proef(); t.klopt(l === "duel", "vóór de eerste dagcasus hoort alleen een duel te kunnen komen: " + l);
      await t.app(() => { if ($("raadNu")) $("raadNu").click(); }); await t.gok(await t.doel()); await t.wacht(3500); await t.sluitPopups();
      l = await proef(); t.klopt(l === "dwaalgast,nieuw", "na de eerste dagcasus horen ze weer te komen: " + l);
  } },
  /* wie eerst ‘ik ben nieuw’ kiest en daarna zijn oude account koppelt: de dagcasussen staan dan alleen in het logboek */
  { naam: "wachtrij-gekoppeld-is-geen-beginner", op: ["telefoon"], datum: "2027-01-20T12:00:00", stappen: async t => {
      const proef = () => t.app(async () => { const log = []; window.__nr = (window.__nr || 0) + 1; const nr = window.__nr;
        Wachtrij.voeg({ id: "dwaalgast", prio: 0.001, kan: () => window.__nr === nr, toon: () => { log.push("nieuw"); } });
        Wachtrij.opnieuw(); await new Promise(r => setTimeout(r, 3500)); return log.join(); });
      const zet = log => t.app(log => { localStorage.setItem("vestigia:beginner", "1"); const st = store.get(); st.games = {}; st.log = log; store.set(st); }, log);
      await zet([{ t: Date.parse("2026-12-01T12:00:00Z"), m: "free", s: "das", k: 0, w: true, p: 1, c: 1 }]); t.klopt(await proef() === "", "wie alleen oefende, krijgt al nieuws vóór de eerste dagcasus");
      await zet([{ t: Date.parse("2026-12-01T12:00:00Z"), m: "daily", d: 25, s: "das", k: 0, w: true, p: 1, c: 1 }]); t.klopt(await proef() === "nieuw", "een gekoppelde speler met dagcasussen in het logboek blijft beginner");
      t.klopt(await t.app(() => localStorage.getItem("vestigia:beginner")) === null, "het merkteken blijft staan");
  } },
  /* de eerste levels van een nieuwe speler: het beginlevel ligt vast vóór de eerste dagcasus, zonder dat er iets in beeld komt */
  { naam: "levels-nieuwe-speler", kern: true, op: ["telefoon"], datum: "2027-01-20T12:00:00", stappen: async t => {
      let level = 1;
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x" };' }));
      await t.page.route(/proef\.supabase\.co/, r => { const H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }; if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
        const xp = /xp_status/.test(r.request().url()); return r.fulfill({ status: xp ? 200 : 404, headers: H, contentType: "application/json", body: JSON.stringify(xp ? { level, xp: 40 * level, in_level: 5, stap: 50, rang: "Beginner", tokens: 0, week: {}, actief: true } : { message: "bestaat niet" }) }); });
      await t.app(() => { localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-4111-8111-111111111111", key: "a", name: "Proef" })); localStorage.setItem("vestigia:beginner", "1"); });
      await t.page.reload(); await t.wacht(4500);
      t.klopt(await t.app(() => localStorage.getItem("vestigia:xpLevelGezien")) === "1", "het beginlevel ligt niet vast"); await t.nietZie("#lvVerder", "een level-pop-up vóór de eerste casus");
      level = 2; await t.app(() => { const st = store.get(); st.log = [{ t: Date.now(), m: "daily", d: 75, s: "das", k: 0, w: true, p: 1, c: 1 }]; store.set(st); });
      await t.page.reload(); await t.wacht(6000); let gezien = false;
      for (let i = 0; i < 8 && !gezien; i++){ gezien = await t.app(() => localStorage.getItem("vestigia:xpLevelGezien") === "2"); if (!gezien){ await t.app(() => { const b = [...document.querySelectorAll("#wachtPop:not([hidden]) .btn")].pop(); if (b) b.click(); }); await t.wacht(1200); } }
      t.klopt(gezien, "‘Level omhoog’ komt niet na de eerste dagcasus");
  } },
  { naam: "wachtrij-los-en-combi-na-elkaar", op: ["telefoon"], stappen: async t => {
      await t.app(() => {
        window.__wlog = [];
        const pop = id => new Promise(res => {
          const p = document.getElementById("wachtPop");
          document.getElementById("wachtBody").innerHTML = `<h2 id="wachtH">${id}</h2><button class="btn" id="tstOk">ok</button>`;
          p.hidden = false; window.__wlog.push(id);
          document.getElementById("tstOk").onclick = () => { p.hidden = true; res(); };
        });
        Wachtrij.voeg({ id: "t-los1", prio: 0.01, kan: () => true, toon: () => pop("los1") });
        Wachtrij.voeg({ id: "t-los2", prio: 0.02, kan: () => { window.__wlog.push("kan-los2"); return true; }, toon: () => pop("los2") });
        Wachtrij.voeg({ id: "t-combi", prio: 1.99, combi: true, naam: "Combi", kan: () => true, toon: () => pop("combi") });
        Wachtrij.opnieuw();
      });
      await t.zie("#wachtH:has-text('los1')", "de eerste losse pop-up");
      await t.klik("#tstOk");
      await t.zie("#wachtH:has-text('combi')", "de combi-pop-up meteen na het wegklikken");
      await t.klik("#tstOk"); await t.wacht(1500);
      const log = await t.app(() => window.__wlog);
      t.klopt(JSON.stringify(log) === JSON.stringify(["los1", "combi"]), "er kwamen precies twee pop-ups, de tweede losse niet: " + JSON.stringify(log));
  } },

  /* bugcheck 15 december (C2): de XP-boostbanner (doorgaan) is geen losse pop-up. Daarna hoort een losse pop-up (bijv.
     een duel) gewoon te komen, en dan de combi: drie dingen in beeld, waarvan twee pop-ups. */
  { naam: "wachtrij-banner-telt-niet-als-los", op: ["telefoon"], stappen: async t => {
      await t.app(() => {
        window.__wlog = [];
        const pop = id => new Promise(res => {
          const p = document.getElementById("wachtPop");
          document.getElementById("wachtBody").innerHTML = `<h2 id="wachtH">${id}</h2><button class="btn" id="tstOk">ok</button>`;
          p.hidden = false; window.__wlog.push(id);
          document.getElementById("tstOk").onclick = () => { p.hidden = true; res(); };
        });
        Wachtrij.voeg({ id: "t-banner", prio: 0.005, doorgaan: true, kan: () => !window.__wlog.includes("banner"), toon: () => { if (!window.__wlog.includes("banner")) window.__wlog.push("banner"); } });   // net als boost.js: na tonen gezien (de opstartronde kan ook nog lopen)
        Wachtrij.voeg({ id: "t-los1", prio: 0.01, kan: () => true, toon: () => pop("los1") });
        Wachtrij.voeg({ id: "t-combi", prio: 1.99, combi: true, naam: "Combi", kan: () => true, toon: () => pop("combi") });
        Wachtrij.opnieuw();
      });
      await t.zie("#wachtH:has-text('los1')", "de losse pop-up na de banner");
      await t.klik("#tstOk");
      await t.zie("#wachtH:has-text('combi')", "de combi-pop-up na de losse");
      await t.klik("#tstOk"); await t.wacht(1500);
      const log = await t.app(() => window.__wlog);
      t.klopt(JSON.stringify(log) === JSON.stringify(["banner", "los1", "combi"]), "niet banner → los → combi: " + JSON.stringify(log));
  } },

  /* bugcheck 15 december (C1): een lang logboek gaat ingekort mee naar de server, onder de 600.000 tekens (de server
     neemt tot 1.000.000 aan), met de nieuwste spellen; een kort logboek blijft heel. Lokaal blijft alles staan. */
  { naam: "voortgang-lang-logboek", op: ["laptop"], stappen: async t => {
      const r = await t.app(() => {
        const log = Array.from({ length: 5000 }, (_, i) => ({ k: "x" + i, m: "oefenen", s: "das", w: true, c: 3, p: 2, up: 1, t: 1765000000000 + i,
          f: ["boommarter", "steenmarter", "otter"], sc: 120, d: "y".repeat(60) }));
        const groot = online.voortgangVoorServer({ v: 2, dex: {}, log: log.slice() });
        const klein = online.voortgangVoorServer({ v: 2, dex: {}, log: log.slice(0, 50) });
        return { voor: JSON.stringify({ v: 2, dex: {}, log }).length, na: JSON.stringify(groot).length, n: groot.log.length,
                 laatste: groot.log[groot.log.length - 1].k, klein: klein.log.length };
      });
      t.klopt(r.voor > 1000000, "het proeflogboek is niet groot genoeg (" + r.voor + ")");
      t.klopt(r.na <= 600000 && r.n > 1000, `ingekort tot ${r.na} tekens en ${r.n} spellen`);
      t.klopt(r.laatste === "x4999", "het nieuwste spel ging niet mee");
      t.klopt(r.klein === 50, "een kort logboek werd ingekort");
  } },

  /* 22 december (Mart): kwam er tijdens de controle iets tussen (‘nieuwe versie’), dan stond de kalender al als getoond
     genoteerd zonder dat hij in beeld kwam, en kwam hij die dag niet meer vanzelf. */
  { naam: "advent-pas-getoond-als-in-beeld", datum: "2026-12-22T10:00:00+01:00", op: ["telefoon"], stappen: async t => {
      const ronde = tussendoor => t.app(async tussendoor => {
        window.__swKlaar = Promise.resolve(); online.voortgangKlaar = async () => {};
        localStorage.setItem("vestigia:player", JSON.stringify({ id: "00000000-0000-0000-0000-000000000001", key: "test", name: "Test" }));
        window.__nieuweVersie = false;
        online.rpc = async naam => {
          if (naam !== "advent_status") throw new Error("geen internet");
          if (tussendoor) window.__nieuweVersie = true;
          return [{ jaar: 2026, vandaag: 22, vandaag_spoor: null, geopend: [] }];
        };
        Wachtrij.opnieuw(); await new Promise(r => setTimeout(r, 2500));
        return { open: !document.getElementById("adventPop").hidden, getoond: localStorage.getItem("vestigia:adventGetoond") };
      }, tussendoor);
      await t.app(() => localStorage.removeItem("vestigia:adventGetoond"));
      const een = await ronde(true);
      t.klopt(!een.open && !een.getoond, "niet in beeld, maar wel als getoond bewaard: " + JSON.stringify(een));
      const twee = await ronde(false);
      t.klopt(twee.open && !!twee.getoond, "de kalender kwam de volgende keer niet: " + JSON.stringify(twee));
      await t.app(() => { document.getElementById("adventPop").hidden = true; });
      const drie = await ronde(false);
      t.klopt(!drie.open, "de kalender kwam dezelfde dag twee keer vanzelf");
  } },

  { naam: "advent-december", datum: "2026-12-05T10:00:00", stappen: async t => {
      await t.wacht(800); await t.beeld("december"); await t.sluitPopups();
  } },

  /* 1 december: wie eerder ?kerst=demo testte, kreeg de echte adventkalender zonder uitleg en zonder aanvliegende mus,
     want de demo zette de uitleg als gezien. Nu: de demo markeert niets, en de echte uitleg staat los van de oude sleutel. */
  { naam: "advent-uitleg-na-demo", datum: "2026-12-01T08:00:00+01:00", op: ["telefoon"], stappen: async t => {
      await t.sluitPopups();
      await t.app(() => localStorage.setItem("vestigia:nieuw:advent", "1"));        // zoals een oude demo achterliet
      await t.app(() => { Kerst.open(); });
      await t.zie("#adventPop:not([hidden]) .nw-blokje", "het eerste uitlegblokje in de adventkalender");
      t.klopt(await t.app(() => document.getElementById("adventGrid").classList.contains("mus-wacht")), "de kerst-mus wacht niet op de uitleg");
      await t.beeld("uitleg");
      await t.klik("#adventPop .nw-blokje .nw-volg"); await t.wacht(400);
      await t.zie("#adventPop .nw-blokje", "het tweede uitlegblokje");
      await t.klik("#adventPop .nw-blokje .nw-volg"); await t.wacht(1200);
      t.klopt(await t.app(() => !document.getElementById("adventGrid").classList.contains("mus-wacht")), "de kerst-mus is na de uitleg niet aangevlogen");
      t.klopt(await t.app(() => !!localStorage.getItem("vestigia:nieuw:adventkalender")), "de uitleg is niet als gezien bewaard");
  } },

  /* ---------- bugjacht 24 november 2026 (BUGJACHT.md): elke gevonden fout krijgt een test die hem nabootst ---------- */

  /* B1: de app blijft over middernacht open. ‘Dagcasus’ hoort dan de casus van vandaag te geven, niet die van gisteren. */
  { naam: "dagcasus-na-middernacht", datum: "2026-11-24T23:58:00+01:00", op: ["telefoon"], stappen: async t => {
      await t.gok(await t.doel()); await t.sluitPopups();
      let s = await t.stand(); t.klopt(s.status === "won", "de dagcasus van 24 november is niet gewonnen");
      t.klopt(await t.app(() => S.caseNo - 1) === 18, "de test begint niet op dag 18 (24 november)");
      await t.page.clock.runFor(5 * 60 * 1000); await t.wacht(300); await t.sluitPopups();
      t.klopt(await t.app(() => todayIndex()) === 19, "na middernacht is het nog geen dag 19");
      await t.speelkring("dag"); await t.sluitPopups();
      const na = await t.app(() => ({ dag: S.caseNo - 1, status: S.status, mode: S.mode }));
      t.klopt(na.mode === "daily" && na.dag === 19 && na.status === "playing",
        `na middernacht hoort ‘Dagcasus’ de casus van 25 november te geven, maar het is dag ${na.dag} (${na.status})`);
  } },

  /* B2: een toestel in een andere tijdzone speelt dezelfde dagcasus als Nederland (zoals de server rekent).
     00:30 in Tokio op 25 november is 16:30 op 24 november in Nederland: dus nog de casus van 24 november (dag 18). */
  { naam: "dagcasus-andere-tijdzone", tijdzone: "Asia/Tokyo", datum: "2026-11-25T00:30:00+09:00", op: ["telefoon"], stappen: async t => {
      const r = await t.app(() => ({ dag: todayIndex(), caseNo: S.caseNo }));
      t.klopt(r.dag === 18 && r.caseNo === 19, `in Tokio hoort het nog dagcasus #19 (24 november in Nederland) te zijn, niet #${r.caseNo}`);
  } },

  /* B3: expert verloren: de uitslag noemt je gokken bij naam (eerst stond er de interne id, bijv. ‘(hamster)’) */
  /* update 68: dwergspitsmuis en aal. De aal heeft een eigen status (RL) en is dus te gokken, ook als ‘paling’. */
  { naam: "nieuwe-soorten-dwergspitsmuis-aal", op: ["telefoon"], stappen: async t => {
      const k = await t.app(() => ["dwergspitsmuis", "aal"].map(id => KIESBAAR.some(s => s.id === id) && TARGETS.some(s => s.id === id)));
      t.klopt(k.every(Boolean), "dwergspitsmuis en aal horen allebei te gokken en speelbaar te zijn");
      await t.gok("Paling");
      const g = await t.app(() => S.guesses.slice());
      t.klopt(g.includes("aal") || (await t.app(() => S.target)) === "aal", "‘Paling’ wordt niet herkend als de aal");
      await t.sluitPopups();
      await t.app(() => { Nieuw.toon(Nieuw.ONDERDELEN.find(o => o.id === "soorten68")); });
      await t.zie("#wachtPop:not([hidden])", "de melding over de nieuwe soorten");
      const tekst1 = await t.page.locator("#wachtBody").innerText();
      t.klopt(tekst1.includes("dwergspitsmuis") && tekst1.includes("152"), "de eerste stap noemt de dwergspitsmuis niet");
      await t.beeld("melding-1");
      await t.klik("#nwVolg");
      const tekst2 = await t.page.locator("#wachtBody").innerText();
      t.klopt(tekst2.includes("aal") && tekst2.includes("409"), "de tweede stap noemt de aal niet");
      await t.beeld("melding-2");
  } },

  /* update 139 + 142: veertien nieuwe soorten. Allemaal te gokken en speelbaar, met de juiste plaat; de melding noemt ze, en
     ‘Oefen met alle soorten’ geeft nooit meteen een van de nieuwe soorten. Op laptop en in donker voor de opmaak. */
  { naam: "nieuwe-soorten-139-142", thema: ["licht", "donker"], stappen: async t => {
      const ids = await t.app(() => SOORTEN139.slice());
      t.klopt(ids.length === 14, `er horen 14 nieuwe soorten te zijn (nu ${ids.length})`);
      const k = await t.app(ids => ids.map(id => KIESBAAR.some(s => s.id === id) && TARGETS.some(s => s.id === id) && BY_ID.get(id).cs.length === 4), ids);
      t.klopt(k.every(Boolean), "elke nieuwe soort hoort te gokken en speelbaar te zijn, met vier casussen");
      await t.gok("Gaffellibel");
      await t.sluitPopups();
      await t.app(() => { Nieuw.toon(Nieuw.ONDERDELEN.find(o => o.id === "soorten139")); });
      await t.zie("#wachtPop:not([hidden])", "de melding over de nieuwe soorten");
      const tekst1 = await t.page.locator("#wachtBody").innerText();
      t.klopt(tekst1.includes("kleine dwergvleermuis") && tekst1.includes("153"), "de eerste stap noemt de kleine dwergvleermuis niet");
      await t.beeld("melding-139-1");
      await t.klik("#nwVolg");
      t.klopt((await t.page.locator("#wachtBody").innerText()).includes("614"), "de tweede stap noemt de vlinders niet");
      await t.beeld("melding-139-2");
      await t.klik("#nwVolg");
      const tekst3 = await t.page.locator("#wachtBody").innerText();
      t.klopt(tekst3.includes("803") && !/vandaag|morgen|dagcasus/i.test(tekst1 + tekst3), "de derde stap noemt de kever niet, of een tekst verraadt een dagcasus");
      await t.beeld("melding-139-3");
  } },

  /* update 144: Mart had alles vóór update 139. Zijn titels blijven goud, de trofee toont ‘+N nieuw’; als hij de nieuwe
     soorten ook heeft, komt één keer ‘Weer compleet!’ (en daarna niet nog eens). */
  { naam: "trofee-weer-compleet", thema: ["licht", "donker"], stappen: async t => {
      await t.sluitPopups();
      await t.app(() => { const st = store.get(), nieuw = new Set(SOORTEN139); st.dex = st.dex || {};
        for (const x of TARGETS) if (!nieuw.has(x.id)) st.dex[x.id] = { w: 1, f: "2026-11-25" };
        st.awards = {}; for (const k of ["T:Z","T:R","T:A","T:F","T:B","T:V","T:L","T:K","T:ALL"]) st.awards[k] = "2026-11-25";
        store.set(st); });
      await t.tab("dex"); await t.sluitPopups();
      await t.app(() => { renderTrophies(store.get()); if ($("trofRij")) $("trofRij").open = true; document.querySelector(".trophies").scrollIntoView(); });
      await t.wacht(300);
      const st1 = await t.app(() => [...document.querySelectorAll(".award.erbij")].map(e => e.dataset.award + " " + e.querySelector(".ac").textContent));
      t.klopt(st1.length === 5 && st1.some(x => x.startsWith("T:ALL") && x.includes("+14 nieuw")) && st1.some(x => x.startsWith("T:V") && x.includes("+8 nieuw")),
        `verwacht 5 titels met ‘nieuw’ (zoogdieren, vlinders, libellen, kevers, alles): ${st1.join(" | ")}`);
      t.klopt(await t.app(() => store.get().awards["T:ALL"] === "2026-11-25"), "de titel Veldheer van Vestigia is weggehaald");
      await t.beeld("trofeeen-erbij");
      const w = await t.app(() => { const st = store.get(); for (const id of SOORTEN139) st.dex[id] = { w: 1, f: "2026-12-02" }; const a = checkAwards(st).concat(weerCompleet(st)).filter(k => k.startsWith("W:")); store.set(st); return a; });
      t.klopt(w.includes("W:T:ALL") && w.includes("W:T:V") && w.length === 5, `verwacht vijf keer ‘Weer compleet’, kreeg ${w}`);
      t.klopt((await t.app(() => weerCompleet(store.get()))).length === 0, "‘Weer compleet’ komt een tweede keer");
      await t.app(w => showAwards(w.filter(k => k === "W:T:V")), w); await t.wacht(500);
      t.klopt(/weer compleet/i.test(await t.page.locator("#awardSheet").innerText()), "de pop-up ‘Weer compleet!’ verschijnt niet");
      await t.beeld("weer-compleet");
  } },

  { naam: "expert-verloren-namen", op: ["telefoon"], stappen: async t => {
      await t.ervaren(); await t.klik("#modeExpert"); await t.sluitPopups();
      const a = await t.fout(0); await t.gok(a);
      const b = await t.fout(1); await t.gok(b);
      const s = await t.stand(); t.klopt(s.status === "lost", `na twee foute expertgokken hoort de casus verloren te zijn (nu ${s.status})`);
      await t.sluitPopups();
      const tekst = await t.page.locator("#resultCard").innerText();
      t.klopt(tekst.includes(a) && tekst.includes(b), `de uitslag noemt niet allebei je gokken (${a}, ${b})`);
      const ids = await t.app(() => S.guesses);
      t.klopt(!ids.some(id => tekst.includes(`(${id}`)), "de uitslag toont een interne id in plaats van de naam");
  } },

  /* update 115: de waarschuwing bij vals spelen komt los, als eerste pop-up, en gaat weg met ‘Begrepen’ */
  ...[["waarschuwing", "Even een waarschuwing"], ["week", "Een week uit de ranglijst"], ["blok", "Je account staat op slot"], ["vrij", "Je account is vrijgegeven"]]
    .map(([stap, kop]) => ({ naam: "vals-" + stap, url: "?vals=demo&stap=" + stap, thema: ["licht", "donker"],
      op: stap === "waarschuwing" || stap === "week" ? ["telefoon", "laptop"] : ["telefoon"], stappen: async t => {
      await t.zie("#wachtPop:not([hidden]) #valsOk", "de pop-up over vals spelen");
      await t.wacht(800);                                   // het inschuiven afwachten
      const h = await t.page.locator("#wachtH").innerText();
      t.klopt(h === kop, `de kop hoort ‘${kop}’ te zijn, niet ‘${h}’`);
      if (stap === "week") t.klopt((await t.page.locator("#wachtBody").innerText()).includes("zondag 13 december"), "de week noemt de einddatum niet");
      const doos = await t.page.locator("#wachtPop .sheet, #wachtPop > div").first().boundingBox();
      const vp = t.page.viewportSize();
      t.klopt(!doos || doos.y >= 0 && doos.y + doos.height <= vp.height + 1, "de pop-up past niet op het scherm");
      await t.beeld("popup");
      await t.klik("#valsOk");
      await t.nietZie("#wachtPop:not([hidden])", "de pop-up na ‘Begrepen’");
  } })),
  /* rij 252: de uitleg in het nieuwe uiterlijk — Vesti en zijn wolkje altijd heel in beeld en nooit over het aangewezen onderdeel,
     de tekst noemt de goede plek van de balk en de chips in de kop, met en zonder spelersnaam */
  ...["gast", "naam"].map(wie => ({ naam: "uitleg-nieuw-uiterlijk-" + wie, url: "?uiterlijk=nieuw&vesti=demo", datum: "2027-01-20T12:00:00", op: ["telefoon", "laptop", "liggend"], thema: ["licht", "donker"], stappen: async t => {
      if (wie === "naam"){
        await t.app(() => {
          localStorage.setItem("vestigia:player", JSON.stringify({ id: "00000000-0000-4000-8000-000000000000", key: "x", name: "Test" }));
          localStorage.setItem("vestigia:xp", JSON.stringify({ actief: true, level: 12, in_level: 40, stap: 100 }));
          localStorage.setItem("vestigia:wallet", JSON.stringify({ saldo: 1240 }));
        });
        await t.page.reload({ waitUntil: "load" }); await t.wacht(3500); await t.sluitPopups();
      }
      await t.app(() => { Uitleg.start(); });
      for (let i = 1; i <= 4; i++){
        await t.wacht(1200);
        const m = await t.app(() => { const r = q => { const e = document.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
          return { vesti: r(".vesti-kijkt"), wolk: r(".vesti-wolk"), kaart: r(".ui-kaart"), spot: r(".ui-spot"), hoog: innerHeight, breed: innerWidth, kop: document.querySelector("#uitlegH").textContent, tekst: document.querySelector(".ui-tekst").textContent }; });
        const raakt = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
        t.klopt(!raakt(m.kaart, m.spot), `stap ${i}: het kaartje bedekt de lichtvlek`);
        /* het doel van de lichtvlek (style), want hij schuift er in een kwart seconde naartoe */
        if (i === 1) t.klopt(await t.app(() => { const s = document.querySelector(".ui-spot").style, d = document.querySelector("#clues li").getBoundingClientRect(); return Math.abs(d.top - 8 - parseFloat(s.top)) < 2 && Math.abs(d.height + 16 - parseFloat(s.height)) < 2; }), "stap 1: de lichtvlek ligt niet om de waarneming");
        t.klopt(m.kaart.t >= 0 && m.kaart.b <= m.hoog, `stap ${i}: het kaartje past niet op het scherm`);
        t.klopt(m.vesti || t.info.apparaat === "liggend", `stap ${i}: Vesti ontbreekt`);
        if (m.vesti){
          t.klopt(m.vesti.t >= 0 && m.vesti.r <= m.breed, `stap ${i}: Vesti valt buiten beeld (boven ${Math.round(m.vesti.t)})`);
          t.klopt(m.wolk.t >= 0 && !raakt(m.wolk, m.spot) && !raakt(m.wolk, m.kaart), `stap ${i}: het wolkje ligt over de lichtvlek of het kaartje`);
        }
        /* rij 169: het wolkje hoort bij het onderwerp van de stap, en Vesti staat boven het kaartje (op de laptop niet ver rechts) */
        const id = await t.app(i => Uitleg.STAPPEN[i - 1].id, i);
        if (m.wolk) t.klopt(await t.app(id => VESTI_WOLKJES["tutorial-" + id].some(w => w.tekst === document.querySelector(".vesti-wolk").textContent), id), `stap ${i}: de opmerking van Vesti hoort bij een andere stap`);
        if (m.vesti) t.klopt(m.vesti.l < m.kaart.r && m.vesti.r > m.kaart.l, `stap ${i}: Vesti staat ver van het kaartje`);
        if (i === 4) t.klopt(await t.app(() => { const r = document.querySelector(".ui-spot").getBoundingClientRect(); return Math.abs(r.width - r.height) < 1 && r.top >= 0 && r.right <= innerWidth && getComputedStyle(document.querySelector(".ui-spot")).borderRadius === "50%"; }), "stap 4: de lichtvlek om de avatar is niet rond of valt buiten beeld");
        await t.beeld("stap" + i);
        await t.klik(".ui-volgende");
      }
  } })),
  /* rij 195: je gegevens downloaden, een verzoek doen en de melding als er antwoord is (server nagebootst) */
  ...["", "?uiterlijk=nieuw"].map(url => ({ naam: "mijn-gegevens" + (url ? "-nieuw" : ""), url, thema: ["licht", "donker"], stappen: async t => {
      const K = { contentType: "application/json", headers: { "access-control-allow-origin": "*" } }, gestuurd = []; let lijst = [], stuk = true;
      const G = { gemaakt_op: "2026-11-24T10:00:00Z", account: { spelersnaam: "<b>Test</b>mees" }, casussen: [{ species: "das", won: true, played_at: "2026-11-23T10:00:00Z" }], iets_nieuws: [{ x: 1 }], voortgang: { dex: { das: {} } }, niet_in_dit_bestand: ["Je spelerscode"] };
      await t.page.route(/rpc\/mijn_gegevens/, r => stuk ? r.fulfill({ status: 503, body: "{}", ...K }) : r.fulfill({ status: 200, body: JSON.stringify(G), ...K }));
      await t.page.route(/rpc\/mijn_verzoeken/, r => r.fulfill({ status: 200, body: JSON.stringify(lijst), ...K }));
      await t.page.route(/rpc\/verzoek_gezien/, r => { lijst = lijst.map(x => ({ ...x, gezien: !!x.antwoord })); return r.fulfill({ status: 204, body: "", ...K }); });
      await t.page.route(/rpc\/verzoek_doen/, r => { const b = JSON.parse(r.request().postData()); gestuurd.push(b); lijst = [{ id: 1, soort: b.p_soort, op: "2026-11-24T10:00:00Z", uiterlijk: "2026-12-24T10:00:00Z" }]; return r.fulfill({ status: 204, body: "", ...K }); });
      await t.app(() => { localStorage.setItem("vestigia:player", JSON.stringify({ id: "00000000-0000-4000-8000-000000000000", key: "x", name: "Testmees" })); navigator.canShare = undefined; showProfiel(); });
      await t.wacht(600); await t.sluitPopups(); await t.wacht(700); await t.app(() => { $("toast").hidden = true; });
      await t.klik('[data-k="gegevens"] > summary');
      await t.klik("#pfDown"); await t.klik("#accLees"); t.klopt(/lukte niet/.test(await t.page.locator("#accMsg").innerText()), "geen melding als ophalen mislukt");
      stuk = false;
      const bestand = async knop => { await t.klik(knop); await t.zie("#accBewaar", "‘Je bestand staat klaar’");
        const [d] = await Promise.all([t.page.waitForEvent("download"), t.page.locator("#accBewaar").click()]);
        return [d.suggestedFilename(), fs.readFileSync(await d.path(), "utf8")]; };
      const [n1, html] = await bestand("#accLees"); await t.beeld("klaar");
      t.klopt(/^mijn-vestigia-gegevens-2027-01-20\.html$/.test(n1) && html.includes("Das") && html.includes("Iets nieuws") && !html.includes("<b>Test") && !/<script/i.test(html), "de leesbare pagina klopt niet");
      await t.klik("#accTerug"); const [n2, json] = await bestand("#accJson");
      t.klopt(/\.json$/.test(n2) && JSON.parse(json).account.spelersnaam === "<b>Test</b>mees", "het json-bestand klopt niet");
      await t.page.keyboard.press("Escape"); await t.nietZie("#accPop", "het venster na Esc");
      await t.klik("#pfVerz"); await t.klik('[data-soort="onderzoek"]'); await t.beeld("onderzoek"); await t.klik("#accTerug"); t.klopt(!gestuurd.length, "Terug meldt je toch af");
      await t.klik('[data-soort="vraag"]'); t.klopt(await t.page.locator("#accStuur").isDisabled(), "een leeg verzoek kan verstuurd worden");
      await t.page.locator("#accTekst").fill("Wat bewaren jullie?"); await t.klik("#accStuur"); await t.zie("#accOk", "‘Je verzoek is verstuurd’"); await t.klik("#accOk");
      t.klopt(gestuurd.length === 1 && gestuurd[0].p_soort === "vraag" && gestuurd[0].p_tekst === "Wat bewaren jullie?", "de server kreeg niet het goede verzoek");
      await t.zie(".accverz li", "je verzoek in Mijn profiel");
      /* er is antwoord: één keer een melding bij het openen */
      lijst = [{ ...lijst[0], antwoord: "Alles staat in het bestand.", klaar_op: "2026-11-25T10:00:00Z" }];
      await t.app(() => { localStorage.removeItem("vestigia:verzoek"); localStorage.removeItem("vestigia:verzoek-dag"); });   // een ander apparaat van dezelfde speler
      await t.page.reload({ waitUntil: "load" }); await t.page.locator("#accOk").waitFor({ timeout: 15000 });
      t.klopt(/Alles staat in het bestand/.test(await t.page.locator("#accBody").innerText()), "het antwoord staat niet in de melding"); await t.beeld("antwoord");
      await t.klik("#accOk"); await t.page.reload({ waitUntil: "load" }); await t.wacht(8000); await t.nietZie("#accPop", "de melding een tweede keer");
    } })),
  /* rij 195: je account zelf verwijderen. De server is nagebootst; er gaat niets naar de echte database */
  ...["", "?uiterlijk=nieuw"].map(url => ({ naam: "account-verwijderen" + (url ? "-nieuw" : ""), url, thema: ["licht", "donker"], stappen: async t => {
      const gevraagd = []; let antwoord = { status: 503, body: "{}" };
      await t.page.route(/rpc\/account_verwijderen/, r => { gevraagd.push(JSON.parse(r.request().postData())); return r.fulfill({ ...antwoord, contentType: "application/json", headers: { "access-control-allow-origin": "*" } }); });
      await t.page.route(/rpc\/account_is_verwijderd/, r => r.fulfill({ status: 200, body: "false", contentType: "application/json", headers: { "access-control-allow-origin": "*" } }));
      await t.app(() => {
        localStorage.setItem("vestigia:player", JSON.stringify({ id: "00000000-0000-4000-8000-000000000000", key: "x", name: "Testmees" }));
        localStorage.setItem("andere-site", "blijft"); localStorage.setItem("vestigia:thema", document.documentElement.classList.contains("donker") ? "donker" : "licht");
        const st = store.get(); st.dex = { das: { w: 1, seen: 1 } }; store.set(st); showProfiel();
      });
      await t.wacht(600); await t.sluitPopups(); await t.wacht(700); await t.app(() => { $("toast").hidden = true; });   // ‘geen verbinding’: hier hoort dat
      await t.page.locator("#pfWeg").scrollIntoViewIfNeeded(); await t.beeld("profiel");
      await t.klik("#pfWeg"); await t.zie("#accDoor", "stap 1 van account verwijderen"); await t.beeld("stap1");
      await t.klik("#accNee"); await t.nietZie("#accPop", "het venster na ‘Toch niet’");
      await t.klik("#pfWeg"); await t.klik("#accDoor"); await t.zie("#accIn", "het veld voor je spelersnaam");
      t.klopt(await t.page.locator("#accWeg").isDisabled(), "verwijderen kan zonder je naam te typen");
      await t.page.locator("#accIn").fill("Testvink"); t.klopt(await t.page.locator("#accWeg").isDisabled(), "verwijderen kan met een verkeerde naam");
      await t.page.locator("#accIn").fill("testmees "); await t.beeld("stap2");
      /* een storing: niets gewist en een duidelijke melding */
      await t.klik("#accWeg"); await t.wacht(300);
      t.klopt(/niet verwijderd/.test(await t.page.locator("#accMsg").innerText()), "geen melding bij een storing");
      t.klopt(await t.app(() => !!localStorage.getItem("vestigia:player") && !!store.get().dex.das), "bij een storing is er toch iets gewist");
      antwoord = { status: 204, body: "" };
      await t.klik("#accWeg"); await t.zie("#accOpnieuw", "‘Je account is verwijderd’"); await t.beeld("klaar");
      t.klopt(gevraagd.length === 2 && gevraagd[1].p_naam === "testmees " && gevraagd[1].p_key === "x", "de server kreeg niet de goede gegevens");
      await t.page.keyboard.press("Escape"); await t.zie("#accOpnieuw", "het slotscherm na Esc");
      t.klopt(await t.app(() => !localStorage.getItem("vestigia:player") && !Object.keys(store.get().dex || {}).length), "op dit apparaat staat nog iets van het account");
      /* een antwoord dat nog onderweg was of het opslaan bij het sluiten zet niets terug */
      t.klopt(await t.app(() => { store.set({ dex: { das: { w: 1 } } }); localStorage.setItem("vestigia:wallet", "{}"); return !localStorage.getItem("veldcasus:v1") && !localStorage.getItem("vestigia:wallet"); }), "de oude pagina kan nog iets terugschrijven");
      await t.klik("#accOpnieuw"); await t.wacht(2500);
      const na = await t.app(() => ({ speler: localStorage.getItem("vestigia:player"), dex: Object.keys(store.get().dex || {}).length, ander: localStorage.getItem("andere-site"), thema: localStorage.getItem("vestigia:thema") }));
      t.klopt(!na.speler && !na.dex, "na opnieuw beginnen is de app niet leeg: " + JSON.stringify(na));
      t.klopt(na.ander === "blijft" && na.thema, "er is iets gewist dat niet van je account was");
  } })),
  /* rij 195: begin je in een ander tabblad opnieuw terwijl het slotscherm nog openstaat, dan blijft dat nieuwe account heel */
  { naam: "account-verwijderen-twee-tabbladen", op: ["telefoon"], stappen: async t => {
      const kop = { contentType: "application/json", headers: { "access-control-allow-origin": "*" } };
      await t.page.route(/rpc\/account_verwijderen/, r => r.fulfill({ status: 204, body: "", ...kop }));
      const speler = naam => JSON.stringify({ id: "00000000-0000-4000-8000-00000000000" + naam.length, key: "x", name: naam });
      await t.app(s => { localStorage.setItem("vestigia:player", s); showProfiel(); }, speler("Testmees"));
      await t.wacht(600); await t.sluitPopups(); await t.wacht(700); await t.app(() => { $("toast").hidden = true; });
      const twee = await t.page.context().newPage(); await twee.goto(t.page.url(), { waitUntil: "load" }); await twee.waitForTimeout(1500);
      await t.klik("#pfWeg"); await t.klik("#accDoor"); await t.page.locator("#accIn").fill("Testmees"); await t.klik("#accWeg"); await t.zie("#accOpnieuw", "het slotscherm");
      await twee.evaluate(s => { localStorage.setItem("vestigia:player", s); const st = store.get(); st.dex = { das: { w: 1, seen: 1 } }; store.set(st); }, speler("Nieuweling"));
      const heel = p => p.evaluate(() => /Nieuweling/.test(localStorage.getItem("vestigia:player") || "") && !!store.get().dex.das);
      await twee.reload({ waitUntil: "load" }); await twee.waitForTimeout(1500); t.klopt(await heel(twee), "het nieuwe account is weg na herladen van het tweede tabblad");
      await t.klik("#accOpnieuw"); await t.wacht(2000); t.klopt(await heel(t.page), "het nieuwe account is weg na ‘Opnieuw beginnen’");
      await twee.close();
  } },
  /* rij 195: het antwoord valt weg, maar de server had het account al verwijderd */
  { naam: "account-verwijderen-antwoord-kwijt", op: ["telefoon"], stappen: async t => {
      const kop = { contentType: "application/json", headers: { "access-control-allow-origin": "*" } };
      let na = "weg";
      await t.page.route(/rpc\/account_verwijderen/, r => na === "weg" ? r.abort() : r.fulfill({ status: 403, body: JSON.stringify({ code: "28000", message: "Onbekende speler" }), ...kop }));
      await t.page.route(/rpc\/account_is_verwijderd/, r => na === "weg" ? r.abort() : r.fulfill({ status: 200, body: "true", ...kop }));
      await t.app(() => { localStorage.setItem("vestigia:player", JSON.stringify({ id: "00000000-0000-4000-8000-000000000000", key: "x", name: "Testmees" })); showProfiel(); });
      await t.wacht(600); await t.sluitPopups(); await t.wacht(700); await t.app(() => { $("toast").hidden = true; });
      await t.klik("#pfWeg"); await t.klik("#accDoor"); await t.page.locator("#accIn").fill("Testmees"); await t.klik("#accWeg"); await t.wacht(400);
      t.klopt(/weten niet of het gelukt is/.test(await t.page.locator("#accMsg").innerText()), "zonder antwoord zegt de app toch dat het mislukt is");
      na = "terug"; await t.klik("#accWeg"); await t.zie("#accOpnieuw", "het slotscherm bij de tweede poging");
  } },
  /* rij 195: je tweede apparaat. Alleen wissen als de server zegt dat het een eigen verzoek was */
  { naam: "account-elders-verwijderd", stappen: async t => {
      let echt = "false"; const kop = { contentType: "application/json", headers: { "access-control-allow-origin": "*" } };
      await t.page.route(/rpc\/(player_name|get_progress)/, r => r.fulfill({ status: 403, body: JSON.stringify({ code: "28000", message: "Onbekende speler" }), ...kop }));
      await t.page.route(/rpc\/account_is_verwijderd/, r => r.fulfill({ status: 200, body: echt, ...kop }));
      const zet = () => t.app(() => { localStorage.setItem("vestigia:player", JSON.stringify({ id: "00000000-0000-4000-8000-000000000000", key: "x", name: "Testmees" })); const st = store.get(); st.dex = { das: { w: 1, seen: 1 } }; store.set(st); });
      await zet(); await t.page.reload({ waitUntil: "load" }); await t.wacht(2500);
      t.klopt(await t.app(() => !!localStorage.getItem("vestigia:player") && !!store.get().dex.das), "voortgang gewist terwijl het account niet zelf verwijderd was");
      await t.nietZie("#accPop", "de melding over een verwijderd account");
      echt = "true"; await t.page.reload({ waitUntil: "load" });
      await t.zie("#accOpnieuw", "de melding ‘Je account is verwijderd’"); await t.wacht(4500); await t.beeld("elders");
      const open = await t.app(() => [...document.querySelectorAll(".overlay, .uitleg")].filter(x => !x.hidden && x.getClientRects().length).map(x => x.id || x.className));
      t.klopt(open.length === 1 && open[0] === "accPop", "er staan meer vensters tegelijk open: " + open.join(", "));
      t.klopt(await t.app(() => !localStorage.getItem("vestigia:player") && !Object.keys(store.get().dex || {}).length), "op het tweede apparaat staat nog iets");
  } },
  /* rij 256: het antwoord van de server is er eerder dan js/account.js (trage verbinding of drukke telefoon) */
  ...["traag", "nooit"].map(hoe => ({ naam: "account-elders-script-" + hoe, op: ["telefoon"], stappen: async t => {
      const kop = { contentType: "application/json", headers: { "access-control-allow-origin": "*" } };
      await t.page.route(/rpc\/(player_name|get_progress)/, r => r.fulfill({ status: 403, body: JSON.stringify({ code: "28000", message: "Onbekende speler" }), ...kop }));
      await t.page.route(/rpc\/account_is_verwijderd/, r => r.fulfill({ status: 200, body: "true", ...kop }));
      await t.page.route(/js\/account\.js/, async r => { if (hoe === "nooit") return r.abort(); await new Promise(k => setTimeout(k, 2000)); await r.continue(); });
      await t.app(() => { localStorage.setItem("vestigia:player", JSON.stringify({ id: "00000000-0000-4000-8000-000000000000", key: "x", name: "Testmees" })); const st = store.get(); st.dex = { das: { w: 1, seen: 1 } }; store.set(st); });
      await t.page.reload({ waitUntil: "load" });
      if (hoe === "traag") return t.zie("#accOpnieuw", "de melding ‘Je account is verwijderd’ bij een laat script");
      const klaar = await t.page.evaluate(() => new Promise(k => { online.voortgangKlaar(1e9).then(() => k(true)); }));
      t.klopt(klaar, "het ophalen van de voortgang blijft hangen zonder account.js");
      t.klopt(await t.app(() => !!localStorage.getItem("vestigia:player") && !!store.get().dex.das), "gewist zonder account.js");
  } })),
  /* update 94: telefoon liggend — welkom en rondleiding passen, het kaartje bedekt de lichtvlek nooit, invoer blijft bereikbaar */
  ...["", "?uiterlijk=nieuw"].map(url => ({ naam: "liggend-welkom-en-uitleg" + (url ? "-nieuw" : ""), url, speler: false, op: ["liggend"], stappen: async t => {
      /* update 207: in een lege app komt eerst ‘Speel je al Vestigia?’ */
      await t.zie("#eerstNieuw", "de vraag ‘Speel je al Vestigia?’");
      await t.klik("#eerstNieuw");
      await t.zie(".wk-door", "het welkom (‘Doorgaan’)");
      await t.page.locator(".wk-door").scrollIntoViewIfNeeded();
      await t.beeld("welkom");
      await t.klik(".wk-door");
      for (let i = 0; i < 4; i++){
        await t.zie(".ui-volgende", `stap ${i + 1} van de uitleg`);
        await t.wacht(700);
        const [spot, kaart] = await t.app(() => [".ui-spot", ".ui-kaart"].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }));
        const raakt = spot.l < kaart.r - 1 && kaart.l < spot.r - 1 && spot.t < kaart.b - 1 && kaart.t < spot.b - 1;
        t.klopt(!raakt, `stap ${i + 1}: het kaartje bedekt de lichtvlek (${JSON.stringify([spot, kaart].map(o => Object.values(o).map(Math.round)))})`);
        t.klopt(kaart.t >= 0 && kaart.b <= 391, `stap ${i + 1}: het kaartje past niet op het scherm`);
        await t.beeld("uitleg-stap" + (i + 1));
        await t.klik(".ui-volgende");
      }
      await t.sluitPopups();
      if (await t.page.locator("#raadNu").isVisible()) await t.klik("#raadNu");      // rij 169: de invoerbalk komt pas na ‘Ik doe een gok’
      await t.zie("#gInput", "het invoerveld");
      const [inv, tab] = await t.app(() => ["#gInput", "#tabbar"].map(s => document.querySelector(s).getBoundingClientRect().toJSON()));
      t.klopt(inv.bottom <= tab.top + 1 || url === "", "het invoerveld zit onder de tabbalk");
      t.klopt(tab.height <= 60, `de tabbalk is liggend ${Math.round(tab.height)} px hoog (hoort plat te zijn)`);
  } })),
  /* update 126: meesterschap per plaat. Randen en stippen in het Vestiarium, het blok in een open plaat, en het grote
     moment Laag 2 in vier stappen (ring, trofee, lijst, tellers) */
  /* update 170: een foute gok is meteen zichtbaar, de nieuwe waarneming staat in beeld en de balk gaat weg als je typt */
  { naam: "foute-gok-zichtbaar", url: "?uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      for (let i = 0; i < 4; i++){
        const naam = await t.fout(i); await t.gok(naam); await t.wacht(700);
        await t.zie("#misBalk", "de balk bij een foute gok");
        const tekst = await t.page.locator("#misBalk").innerText();
        t.klopt(tekst.includes(`${naam} is het niet`) && /waarneming bij/.test(tekst), `de balk zegt niet wat er gebeurde: ${tekst}`);
        const mis = await t.app(() => { const r = document.querySelectorAll("#clues > li")[S.revealed - 1].getBoundingClientRect(), d = document.querySelector(".det"), vast = getComputedStyle(d).position === "fixed";
          return r.bottom > (vast ? d.getBoundingClientRect().top : innerHeight) + 1; });
        t.klopt(!mis, `waarneming ${i + 2} valt na de foute gok buiten beeld`);
      }
      t.klopt(await t.app(() => document.querySelectorAll("#misRij li").length) === 4, "niet alle foute gokken staan in het rijtje");
      await t.beeld("fout");
      await t.page.locator("#gInput").pressSequentially("ui"); await t.wacht(100);
      await t.nietZie("#misBalk", "de balk van de foute gok tijdens het typen");
      await t.page.locator("#gInput").fill("");
      await t.gok(await t.doel()); await t.sluitPopups();
      await t.nietZie("#misBalk", "de balk van de foute gok na een goede determinatie");
      await t.nietZie("#misRij", "het rijtje foute gokken na afloop");
  } },
  /* 22 dec (Tom, browser binnen een andere app): het toetsenbord maakt de pagina 390 × 343, dus breder dan hoog. Dat is geen
     liggende telefoon: het veld blijft breed, de tabbalk gaat weg en de foute gok past erboven */
  { naam: "toetsenbord-maakt-pagina-laag", url: "?uiterlijk=nieuw", op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.page.locator("#gInput").click(); await t.page.setViewportSize({ width: 390, height: 343 }); await t.wacht(400);
      const m = await t.app(() => { const r = q => document.querySelector(q).getBoundingClientRect(); return { veld: r("#gInput").width, naast: r("#msg").bottom <= r("#gInput").top + 1, onder: r(".det").bottom, tab: getComputedStyle(document.querySelector("#tabbar")).display }; });
      t.klopt(m.veld > 170, `het invoerveld is met het toetsenbord open maar ${Math.round(m.veld)} px breed`);
      t.klopt(m.naast, "‘Nog 5 pogingen’ en het invoerveld lopen door elkaar");
      t.klopt(m.tab === "none" && Math.abs(m.onder - 343) < 2, "de invoerbalk hoort op het toetsenbord te staan, zonder tabbalk ertussen");
      await t.beeld("typen");
      await t.gok(await t.fout(0)); await t.wacht(900);
      await t.zie("#misBalk", "de foute gok met het toetsenbord open");
      await t.beeld("fout");
      await t.page.setViewportSize({ width: 390, height: 844 }); await t.wacht(300);
      await t.zie("#tabbar", "de tabbalk nadat het toetsenbord dicht is");
  } },
  /* update 270 (opname van Tom, 23 dec): doorveren mag de balk niet optillen; een tik op het veld zet de nieuwste waarneming in beeld
     en de keuzelijst laat die vrij */
  { naam: "determineerbalk-vast-en-hint-in-beeld", url: "?uiterlijk=nieuw", op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => { const h = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height").get; window.__kb = 0; window.__ot = 0;
        Object.defineProperty(visualViewport, "height", { configurable: true, get(){ return h.call(this) - window.__kb; } });
        Object.defineProperty(visualViewport, "offsetTop", { configurable: true, get(){ return window.__ot; } }); });
      const zet = (kb, ot) => t.app(([kb, ot]) => { window.__kb = kb; window.__ot = ot; visualViewport.dispatchEvent(new Event("resize")); }, [kb, ot]);
      const onder = () => t.app(() => document.querySelector(".det").getBoundingClientRect().bottom), rust = await onder();
      await zet(130, -130); await t.wacht(150);
      t.klopt(Math.abs(await onder() - rust) < 2, "de determineerbalk springt omhoog zonder toetsenbord");
      await t.zie("#tabbar", "de tabbalk bij het doorveren"); await zet(0, 0);
      for (let i = 0; i < 4; i++){ await t.gok(await t.fout(i)); await t.wacht(300); }
      await t.app(() => { document.activeElement.blur(); scrollTo(0, 0); }); await t.wacht(200);
      await t.page.locator("#gInput").click(); await zet(380, 0); await t.wacht(700);
      const m = () => t.app(() => { const r = q => document.querySelector(q).getBoundingClientRect(), l = document.querySelectorAll("#clues > li")[4].getBoundingClientRect(); return { top: l.top, onder: l.bottom, kop: r(".layout").top, det: r(".det").top, lijst: r("#gOpts").top }; });
      let x = await m(); t.klopt(x.top >= x.kop - 1 && x.onder <= x.det + 1, `de nieuwste waarneming staat niet in beeld na een tik op het veld: ${JSON.stringify(x)}`);
      await t.page.locator("#gInput").pressSequentially("s"); await t.wacht(200); x = await m();
      t.klopt(x.lijst >= x.onder - 1 || x.det - x.onder < 140, "de keuzelijst staat over de nieuwste waarneming"); await t.beeld("lijst");
  } },
  /* update 272 (opname van Tom, 23 dec 10:00): met het toetsenbord open staat de pagina stil en scrolt alleen het vak met waarnemingen */
  { naam: "typen-pagina-staat-stil", url: "?uiterlijk=nieuw", op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => { const h = Object.getOwnPropertyDescriptor(VisualViewport.prototype, "height").get; window.__kb = 0;
        Object.defineProperty(visualViewport, "height", { configurable: true, get(){ return h.call(this) - window.__kb; } }); });
      const zet = kb => t.app(kb => { window.__kb = kb; visualViewport.dispatchEvent(new Event("resize")); }, kb);
      const stand = () => t.app(() => ({ y: scrollY, h: document.documentElement.scrollHeight, balk: Math.round(document.querySelector(".det").getBoundingClientRect().bottom), typt: document.documentElement.classList.contains("nw-typt"), vak: document.querySelector(".layout").scrollTop }));
      const tik = async () => { const b = await t.page.locator("#gInput").boundingBox(); await t.page.touchscreen.tap(b.x + 60, b.y + b.height / 2); };
      await t.gok(await t.fout(0)); await t.app(() => { document.activeElement.blur(); scrollTo(0, 120); }); await t.wacht(200);
      const voor = await stand();
      for (let ronde = 0; ronde < 2; ronde++){
        await tik();
        if (ronde){ await t.wacht(30); const s = await stand(); t.klopt(s.typt && s.balk === 844 - 380, `de balk wacht op het toetsenbord in plaats van er meteen te staan: ${JSON.stringify(s)}`); }
        await zet(380); await t.wacht(1100); await zet(380); await t.wacht(100);
        let s = await stand(); t.klopt(s.typt && s.y === voor.y && s.balk === 844 - 380, `de pagina verschuift bij het openen van het toetsenbord: ${JSON.stringify(s)}`);
        await t.page.mouse.move(200, 150); await t.page.mouse.wheel(0, 200); await t.wacht(200); await t.page.mouse.wheel(0, 2000); await t.wacht(300);
        s = await stand(); t.klopt(s.y === voor.y && s.balk === 844 - 380, `de pagina of de balk beweegt bij scrollen tijdens het typen: ${JSON.stringify(s)}`);
        t.klopt(s.vak > 0, "de waarnemingen scrollen niet"); if (!ronde) await t.beeld("typen");
        await t.app(() => document.activeElement.blur()); await zet(0); await t.wacht(200);
        s = await stand(); t.klopt(!s.typt && s.y === voor.y && s.h === voor.h && s.balk === voor.balk, `na het typen staat de pagina ergens anders: ${JSON.stringify([voor, s])}`);
      }
      await tik(); await zet(380); await t.wacht(200);
      await t.gok(await t.doel()); await zet(0); await t.wacht(400);
      t.klopt(!(await stand()).typt, "na de laatste gok hoort het vak weg te zijn");
      await t.zie("#uitslagBalk", "de uitslagbalk na een goede gok");
  } },
  { naam: "foute-gok-expert-vangnet", url: "?uiterlijk=nieuw", stappen: async t => {
      await t.ervaren(); await t.klik("#modeExpert"); await t.sluitPopups();
      await t.gok(await t.fout(0)); await t.wacht(600);
      await t.zie("#misBalk", "de balk bij een foute expertgok");
      t.klopt(/nog één gok/.test(await t.page.locator("#misBalk").innerText()), "de balk noemt het vangnet niet");
      await t.beeld("vangnet");
  } },

  /* bugcheck nieuw uiterlijk (20 dec): op de laptop staat de tabbalk bovenin; de speelkring moet dan naar beneden openen
     en alle bolletjes moeten in beeld en klikbaar zijn (eerst vlogen ze boven het scherm uit) */
  { naam: "speelkring-in-beeld-nieuw-uiterlijk", url: "?uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      await t.klik('#tabbar [data-tab="spelen"]'); await t.wacht(600);
      const uit = await t.app(() => [...document.querySelectorAll("#kringBellen [data-bel]")].filter(b => { const r = b.getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth; }).length);
      t.klopt(uit === 0, `${uit} keuzes van ‘Wat wil je spelen?’ staan buiten beeld`);
      await t.beeld("kring");
      t.klopt(await t.app(() => [...document.querySelectorAll("#kringBellen [data-bel]")].every(b => b.getBoundingClientRect().top > innerHeight / 2)), "de speelkring hoort van onderen te komen, ook op de laptop");
      if (await t.page.locator(".hv-sluit").count()){       // laptop: het kruisje onderin sluit de kring
        await t.klik(".hv-sluit"); await t.wacht(300); await t.nietZie("#speelKring", "de speelkring na het kruisje");
        await t.tab("spelen");
      }
      await t.klik('#kringBellen [data-bel="oefen"]'); await t.wacht(400);
      t.klopt((await t.stand()).mode === "free", "Oefenen uit de speelkring start geen oefencasus");
  } },

  /* rij 243: noodknop voor het nieuwe uiterlijk. Eén schakelaar in index.html zet iedereen terug naar het oude uiterlijk;
     ?uiterlijk=oud en ?uiterlijk=nieuw gelden alleen in de eigen sessie en gaan vóór de schakelaar */
  { naam: "noodknop-uiterlijk", datum: "2027-01-02T10:00:00", thema: ["licht", "donker"], stappen: async t => {
      const kort = [], basis = t.page.url().split("?")[0];
      const open = async (vraag, wat, nieuw) => {
        await t.page.goto(basis + vraag, { waitUntil: "load" }); await t.wacht(1200); await t.sluitPopups();
        const is = await t.app(() => document.documentElement.classList.contains("nieuw"));
        if (is !== nieuw) kort.push(`${wat}: hoort het ${nieuw ? "nieuwe" : "oude"} uiterlijk te zijn`);
        await t.zie("#gInput", `het invoerveld (${wat})`); await t.zie("#tabbar", `de tabbalk (${wat})`);
      };
      const wis = () => t.app(() => sessionStorage.removeItem("vestigia:uiterlijk"));
      await open("", "2 januari", true); await t.beeld("nieuw");
      await open("?uiterlijk=oud", "?uiterlijk=oud", false); await t.beeld("oud");
      await open("", "?uiterlijk=oud blijft in de sessie", false);
      await open("?uiterlijk=nieuw", "?uiterlijk=nieuw", true);
      await wis();
      let raak = 0;
      await t.page.route(u => u.href.split("?")[0] === basis, async r => {
        const a = await r.fetch(), oud = await a.text(), om = oud.replace("var TERUG_NAAR_OUD = false;", "var TERUG_NAAR_OUD = true;");
        if (om !== oud) raak++;
        await r.fulfill({ response: a, body: om });
      });
      await open("", "noodknop aan", false); await t.beeld("noodknop-aan");
      t.klopt(raak === 1, "de regel ‘var TERUG_NAAR_OUD = false;’ staat niet (meer) zo in index.html");
      const s = await t.stand(); t.klopt(s.mode === "daily" && s.status === "playing", "met de noodknop aan staat de dagcasus niet klaar");
      await open("?uiterlijk=nieuw", "noodknop aan, zelf nieuw bekijken", true);
      t.klopt(!kort.length, kort.join(" · "));
  } },
  { naam: "noodknop-uiterlijk-voor-1-januari", datum: "2026-12-31T23:30:00+01:00", stappen: async t => {
      t.klopt(!(await t.app(() => document.documentElement.classList.contains("nieuw"))), "vóór 1 januari hoort het oude uiterlijk te staan");
  } },

  /* rij 228: plaatteller als chip in de kop (nieuw uiterlijk); tik = naar het Vestiarium; de kop blijft op één regel op 390 px */
  { naam: "plaatteller-chip-nieuw-uiterlijk", url: "?uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      await t.sluitPopups();
      await t.app(() => { const st = store.get(); st.dex = {}; TARGETS.slice(0, 5).forEach(x => st.dex[x.id] = { w: 1 }); store.set(st); renderTiles(); });
      await t.zie("#nwPlaten", "de plaatchip in de kop");
      const c = await t.app(() => ({ tekst: $("nwPlaten").textContent, label: $("nwPlaten").getAttribute("aria-label"), pct: $("nwPlaten").style.getPropertyValue("--nw-pct"), n: DEX.length, h: document.querySelector(".mh-bar").offsetHeight }));
      t.klopt(c.tekst.startsWith("5") && c.label.startsWith(`5 van ${c.n} platen`), `chip toont niet 5 platen: ${JSON.stringify(c)}`);
      t.klopt(+c.pct === Math.round(500 / c.n), `ring klopt niet: ${c.pct}`);
      t.klopt(c.h <= 52, `de kop past niet op één regel (${c.h} px)`);
      await t.beeld("kop");
      await t.klik("#nwPlaten"); await t.wacht(400);
      t.klopt(await t.app(() => VIEW === "dex"), "tik op de chip opent het Vestiarium niet");
  } },

  /* rij 316: het ringetje van de plaatteller verkleurt in kleine stapjes; een vloeiende css-animatie liet de browser bij elk beeldje rekenen */
  { naam: "plaatteller-ringetje-zuinig", url: "?uiterlijk=nieuw", kern: true, thema: ["licht", "donker"], stappen: async t => {
      await t.sluitPopups();
      const lees = () => t.app(() => { const r = document.querySelector("#nwPlaten .nw-ring"); return { kleur: getComputedStyle(r).color, anim: document.getAnimations().filter(a => a.effect.target === r).length }; });
      const a = await lees(); await t.wacht(1500); const b = await lees();
      t.klopt(a.anim === 0 && b.anim === 0, "het ringetje heeft nog een css-animatie: " + JSON.stringify([a, b]));
      t.klopt(a.kleur !== b.kleur, "het ringetje verkleurt niet: " + JSON.stringify([a, b]));
      /* opnieuw tekenen houdt de kleur, niet terug naar groen */
      const c = await t.app(() => { renderTiles(); const r = document.querySelector("#nwPlaten .nw-ring"); return r.style.getPropertyValue("--nw-kl"); });
      t.klopt(c.startsWith("color-mix"), "na opnieuw tekenen is de kleur weg: " + c);
      await t.page.emulateMedia({ reducedMotion: "reduce" }); await t.wacht(300);
      const s1 = await lees(); await t.wacht(800); const s2 = await lees();
      const groen = await t.app(() => { const p = document.createElement("i"); p.style.color = "var(--green)"; document.body.append(p); const k = getComputedStyle(p).color; p.remove(); return k; });
      t.klopt(s1.kleur === groen && s2.kleur === groen, "minder beweging: ringetje hoort stil en groen te zijn: " + JSON.stringify([s1, s2, groen]));
      await t.page.emulateMedia({ reducedMotion: "no-preference" }); await t.wacht(600);
      t.klopt((await lees()).kleur !== groen, "na ‘minder beweging’ uit verkleurt het ringetje niet meer");
  } },

  { naam: "meesterschap", url: "?meester=demo", thema: ["licht", "donker"], stappen: async t => {
      await t.sluitPopups();
      await t.app(() => { const st = store.get(); st.dex = {}; for (const x of TARGETS) st.dex[x.id] = { w: 2, f: "2026-11-25" }; store.set(st); });
      await t.tab("dex"); await t.sluitPopups();
      const n = await t.app(() => ({ b: document.querySelectorAll(".plate.m-b").length, g: document.querySelectorAll(".plate.m-g").length, sam: !!$("mSam") }));
      t.klopt(n.b > 0 && n.g > 0 && n.sam, `randen of samenvatting ontbreken: ${JSON.stringify(n)}`);
      await t.beeld("vestiarium");
      await t.app(() => openPlate("das")); await t.wacht(300);
      t.klopt(await t.app(() => !!document.querySelector("#plateSheet .mblok")), "het blok meesterschap staat niet in de plaat");
      await t.app(() => closePlate());
      await t.app(() => { Meester.laag2(true); }); await t.wacht(400);
      await t.zie("#meesterPop .l2-ring", "de ring van Laag 2");
      await t.page.locator("#meesterPop").click(); await t.wacht(900);
      await t.page.locator("#meesterPop").click(); await t.wacht(500);
      await t.zie("#meesterPop .l2-2 h2", "stap 2 van Laag 2");
      t.klopt(await t.app(() => /Afgelopen week/.test($("meesterPop").textContent) && !!document.querySelector("#meesterPop .l2-vesti svg:not(.l2-trofee)")), "stap 2: tekst voor wie al vol had, of een juichende Vesti ontbreekt");
      await t.beeld("laag2-stap2");
      await t.klik("#l2Verder"); await t.zie("#meesterPop .l2-avatar", "de lijst in stap 3");
      await t.klik("#l2Verder"); await t.zie("#meesterPop .mlaag", "de tellers in stap 4");
      await t.beeld("laag2-stap4");
      await t.klik("#l2Verder");
      t.klopt(await t.app(() => !$("meesterPop")), "Laag 2 ging niet dicht");
  } },
  /* update 162: voortgang naar brons, zilver en goud in de uitslag; tweede keer dezelfde soort op één dag telt niet */
  { naam: "meesterschap-uitslag", url: "?meester=demo&uitslag=rand", stappen: async t => {
      await t.sluitPopups();
      /* update 229: een vaste soort. Een willekeurige kon in de demo al goud hebben, dan klopt de tekst hieronder niet. */
      await t.app(() => { startFree(); S.target = "egel"; S.k = 0; bewaarOefen(); render(); }); await t.wacht(400);
      await t.app(() => { const st = store.get(); st.dex = st.dex || {}; st.dex[S.target] = { w: 1, seen: 1 }; store.set(st); });
      await t.gok(await t.doel()); await t.wacht(800); await t.sluitPopups();
      await t.zie("#resultCard .mres.nieuw", "het moment ‘Nieuwe rand’ in de uitslag");
      t.klopt(await t.app(() => /Nieuwe rand: brons/.test(document.querySelector("#resultCard .mres").textContent)), "tekst van de nieuwe rand klopt niet");
      await t.beeld("nieuwe-rand");
      /* zonder demo-uitslag: tweede goede casus van dezelfde soort vandaag → eerlijke tekst */
      const id = await t.app(() => S.target);
      await t.app(id => { history.replaceState(null, "", "?meester=demo&uitslag=x"); const st = store.get();
        st.log = (st.log || []).concat({ t: Date.now(), m: "free", s: id, w: true }); store.set(st); renderResult(); }, id);
      t.klopt(await t.app(() => /telde vandaag al mee/.test(document.querySelector("#resultCard .mres").textContent)), "tweede keer vandaag: tekst ‘telde vandaag al mee’ ontbreekt");
  } },

  /* update 227: actieve speeltijd (S.a). Nep-klok: Date.now springt, de teller telt stukjes van hooguit 2 minuten. */
  { naam: "actieve-speeltijd-teller", op: ["telefoon"], stappen: async t => {
      const mt = (fn, arg) => t.app(fn, arg);
      /* nep-klok en een hulpje dat Date.now laat springen */
      await mt(() => { window.__nu = Date.now(); Date.now = () => window.__nu; window.__ga = ms => { window.__nu += ms; }; });
      await mt(() => { S._s = null; S.a = 0; Actief.hervat(); });
      t.klopt(await mt(() => S._s !== null), "de teller start niet bij een casus in beeld");
      /* 1 minuut, dan activiteit: 60 s telt */
      await mt(() => { __ga(60000); Actief.bij(); });
      t.klopt(await mt(() => S.a) === 60000, "1 minuut tussen twee activiteiten hoort 60 s te tellen");
      /* 2 minuten pauze telt 2 minuten, 10 minuten pauze ook maar 2 minuten */
      await mt(() => { __ga(120000); Actief.bij(); });
      t.klopt(await mt(() => S.a) === 180000, "2 minuten pauze hoort 2 minuten te tellen");
      await mt(() => { __ga(600000); Actief.bij(); });
      t.klopt(await mt(() => S.a) === 300000, "10 minuten pauze hoort maar 2 minuten te tellen");
      /* verborgen tabblad: stukje sluiten (max 2 min), daarna niets tellen tot het weer zichtbaar is */
      await mt(() => { __ga(30000); Actief.pauze(); });
      t.klopt(await mt(() => S.a) === 330000 && await mt(() => S._s === null), "verbergen hoort het stukje af te sluiten");
      await mt(() => { __ga(3600000); Actief.bij(); });
      t.klopt(await mt(() => S.a) === 330000, "een verborgen tabblad telt niet");
      await mt(() => { Actief.hervat(); __ga(20000); Actief.bij(); });
      t.klopt(await mt(() => S.a) === 350000, "na weer zichtbaar hoort het tellen door te gaan");
      /* gok: telt als activiteit, bewaart en neemt a mee in de logregel; afronden sluit het laatste stukje */
      await mt(() => { __ga(45000); });
      await t.gok(await t.doel());
      const klaar = await mt(() => ({ st: S.status, a: S.a, s: S._s, log: store.get().log.slice(-1)[0] }));
      t.klopt(klaar.st === "won", "de casus is niet afgerond");
      t.klopt(klaar.s === null, "na afronden hoort de teller te stoppen");
      t.klopt(klaar.a === 395000 && klaar.log && klaar.log.a === 395000, `de logregel hoort a = 395000 te hebben (nu ${klaar.log && klaar.log.a}, S.a ${klaar.a})`);
      /* de afgeronde dagcasus houdt a in de opslag en gaat mee in de upload */
      const opgeslagen = await mt(() => Object.values(store.get().games).map(g => g.a));
      t.klopt(opgeslagen.includes(395000), "de bewaarde dagcasus mist a");
  } },

  /* rij 273: alles wat je hebt, gekocht of verdiend, staat in de shop onder één kop ‘In bezit’ */
  /* 23 dec, grote controle in WebKit: Safari brak lange namen midden in een woord af, zonder streepje */
  { naam: "namen-breken-netjes", op: ["telefoon"], stappen: async t => {
      const mis = await t.app(() => TARGETS.flatMap(x => x.n.split(/[ -]/)).filter(w => w.length >= 11 && !naamBreuk(w).includes("&shy;")));
      t.klopt(!mis.length, "geen afbreekplek (NAAM_BREUK in js/kern.js): " + [...new Set(mis)].join(", "));
      const anders = await t.app(() => TARGETS.filter(x => naamBreuk(x.n).replace(/&shy;/g, "") !== esc(x.n)).map(x => x.n));
      t.klopt(!anders.length, "de naam verandert door het afbreken: " + anders.join(", "));
      /* en op de echte plekken: platen, soortenregister en keuzelijst */
      await t.sluitPopups();
      await t.app(() => { const st = store.get(); st.dex = {}; for (const x of TARGETS) st.dex[x.id] = { w: 1, f: "2026-11-25" }; store.set(st); });
      t.klopt(await t.app(() => [...document.querySelectorAll(".splist div span")].some(e => e.textContent === "Huis\u00adspits\u00admuis")), "het soortenregister breekt namen niet netjes");
      await t.page.locator("#gInput").fill("huisspits"); await t.wacht(300);
      t.klopt(await t.app(() => /\u00ad/.test(document.querySelector('.opts li[role="option"] span').textContent)), "de keuzelijst breekt namen niet netjes");
      await t.page.locator("#gInput").fill(""); await t.tab("dex"); await t.sluitPopups();
      t.klopt(await t.app(() => /\u00ad/.test(document.querySelector('.plate[data-n] .nm') && [...document.querySelectorAll(".plate .nm")].find(e => /^Huis/.test(e.textContent)).textContent)), "de platen in het Vestiarium breken namen niet netjes");
  } },
  { naam: "wrapped-klaar-leesbaar", url: "?wrapped=demo", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      const k = await t.app(() => { const w = document.querySelector(".wrapped"), b = document.createElement("button"), d = document.createElement("i"); b.className = "btn ghost"; d.style.color = "var(--wr-ink)"; w.append(b, d); return [getComputedStyle(b).color, getComputedStyle(d).color]; });
      t.klopt(k[0] === k[1], `de knop ‘Klaar’ hoort de inktkleur van de kaart te hebben: ${k}`);
  } },
  /* rij 313: met niveau 2 loopt de teller naar niveau 3; zonder n3 van de server (oudere database) staat er niets */
  { naam: "avatar-teller-niveau3", thema: ["licht", "donker"], stappen: async t => {
      const w = (a, label) => ({ item: "avatar:" + a, kind: "avatar", label, price: 0, for_sale: true, sort: 0 });
      const av = (n3_dagen, dagen = 20) => ({ dagen, prijs: 750, heb: n3_dagen !== null, n3_dagen });
      const DATA = { wallet: [{ saldo: 995 }], my_items: ["avatar:vos:2", "avatar:das:2"], shop: [w("vos", "Vos"), w("das", "Das"), w("egel", "Egel")],
        player_profiles: [{ name: "Testspeler", avatar: "vos", subtitle: null, frame: null, color: "groen", niveau: 2, level: 41, pct: 50 }],
        avatar_niveaus: { actief: true, nodig: 20, niveau: 2, n3: { nodig: 60, level: 50, jouw: 41 }, avatars: { vos: av(1), das: av(75), egel: av(null, 7) } } };
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => { const fn = r.request().url().split("/rpc/")[1];
        return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(DATA[fn] || []) }); });
      await t.app(() => localStorage.setItem("vestigia:player", JSON.stringify({ name: "Testspeler", id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64) })));
      const profiel = async () => { await t.app(() => showProfiel()); await t.wacht(1200); await t.sluitPopups();
        return t.app(() => { const b = document.querySelector("#profielBody .n3blok"); if (b) b.scrollIntoView({ block: "center" }); return b && { tekst: b.textContent.replace(/\s+/g, " "), balk: b.querySelector(".n2balk i").style.width }; }); };
      let b = await profiel();
      t.klopt(b && b.balk === "2%" && /1 van 60 dagcasussen met de vos/.test(b.tekst) && /Level 50 nodig, je bent nu level 41/.test(b.tekst), "profiel: " + JSON.stringify(b));
      await t.beeld("profiel");
      await t.app(() => showShop("avatar")); await t.wacht(900); await t.sluitPopups();
      const s = await t.app(() => [...document.querySelectorAll("#shopOpties .n2opt")].map(e => e.dataset.n2 + ":" + (e.querySelector(".n3ps") || { textContent: "" }).textContent));
      t.klopt(JSON.stringify(s) === JSON.stringify(["vos:1 van 60 naar niveau 3", "egel:", "das:60 van 60 naar niveau 3"]), "shop: " + JSON.stringify(s));
      await t.beeld("shop");
      DATA.avatar_niveaus.n3.jouw = 52; DATA.avatar_niveaus.avatars.vos.n3_dagen = 63;
      b = await profiel(); t.klopt(b && b.balk === "100%" && /✓ 60 van 60/.test(b.tekst) && /✓ Level 50 gehaald/.test(b.tekst) && /klaar voor/.test(b.tekst), "alles gehaald: " + JSON.stringify(b));
      await t.beeld("gehaald");
      delete DATA.avatar_niveaus.n3; delete DATA.avatar_niveaus.avatars.vos.n3_dagen;
      b = await profiel(); t.klopt(b === null && await t.app(() => !!document.querySelector("#profielBody .n2kies")), "zonder n3 hoort er alleen de keuze tussen niveau 1 en 2 te staan");
  } },
  { naam: "shop-in-bezit", stappen: async t => {
      const w = (item, label, price, for_sale) => ({ item, kind: item.split(":")[0], label, price, for_sale, sort: 0 });
      const DATA = { wallet: [{ saldo: 995 }], my_items: ["lijst:goud", "lijst:sneeuwvlokken", "lijst:kerst", "lijst:dwaalgast", "lijst:meester", "titel:Spoorzoeker", "titel:Dwaalgastjager"],
        shop: [w("lijst:hout", "Hout", 50, true), w("lijst:mos", "Mos", 75, true), w("lijst:goud", "Goud", 400, true), w("lijst:vuurvliegjes", "Vuurvliegjes", 1650, true), w("lijst:noorderlicht", "Noorderlicht", 2200, true), w("lijst:eikenkrans", "Eikenkrans", 3300, true),
          w("lijst:sneeuwvlokken", "Sneeuwvlokken", 0, false), w("lijst:kerst", "Kerstlijst", 0, false), w("lijst:dwaalgast", "Dwaalgast", 0, false), w("lijst:meester", "Meester van het Vestiarium", 0, false), w("titel:Spoorzoeker", "Spoorzoeker", 100, true), w("titel:Veldbioloog", "Veldbioloog", 150, true)],
        player_profiles: [{ name: "Testspeler", avatar: "zeearend", subtitle: null, frame: "meester", color: "smaragd", niveau: 1 }] };
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => { const fn = r.request().url().split("/rpc/")[1];
        return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(DATA[fn] || []) }); });
      await t.app(() => localStorage.setItem("vestigia:player", JSON.stringify({ name: "Testspeler", id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64) })));
      await t.app(() => showShop("lijst")); await t.wacht(1200); await t.sluitPopups();
      const kijk = () => t.app(() => { let kop = ""; const uit = {}; for (const e of document.querySelector("#shopOpties").children){ if (e.matches("h4")) uit[kop = e.textContent] = []; else if (e.matches(".pfopt") && kop) uit[kop].push(e.querySelector(".pl").textContent.replace(/\u00ad/g, "")); } return uit; });
      const l = await kijk();
      t.klopt(!("Verdiend" in l) && l["In bezit"] && l["In bezit"].length === 5, "lijsten: " + JSON.stringify(l));
      await t.app(() => [...document.querySelectorAll("#shopOpties h4")].pop().scrollIntoView({ block: "center" })); await t.beeld("lijsten");
      await t.app(() => showShop("titel")); await t.wacht(400);
      const n = await kijk();
      t.klopt(!("Verdiend" in n) && n["In bezit"] && n["In bezit"].length === 2 && (n["Nog te verdienen"] || []).length > 0, "ondertitels: " + JSON.stringify(n));
      await t.app(() => [...document.querySelectorAll("#shopOpties h4")].pop().scrollIntoView({ block: "center" })); await t.beeld("ondertitels");
  } },
  /* rij 286 (Tom, 25 december): alles uit je keuze gevonden = vinkje vanzelf uit, en de melding hooguit één keer */
  { naam: "oefenen-alles-gevonden", kern: true, thema: ["licht", "donker"], stappen: async t => {
      await t.gok(await t.doel()); await t.sluitPopups();
      await t.app(() => {
        const st = store.get(); st.dex = st.dex || {};
        TARGETS.filter(x => x.g === "B").forEach(x => { st.dex[x.id] = Object.assign({ seen: 1, ks: [0] }, st.dex[x.id] || {}, { w: 1 }); });
        store.set(st); localStorage.setItem("vestigia:oefenen", JSON.stringify({ g: "B", nieuw: true }));
        window.__toasts = []; const oud = toast; toast = function(m){ __toasts.push(m); return oud.apply(this, arguments); };
      });
      await t.speelkring("oefen"); await t.wacht(300);
      const kijk = () => t.app(() => ({ m: __toasts.filter(x => /al in je/.test(x)).length, bewaard: JSON.parse(localStorage.getItem("vestigia:oefenen")), nieuw: S.nieuw, g: S.groep }));
      let k = await kijk();
      t.klopt(k.m === 1 && !k.bewaard.nieuw && k.bewaard.g === "B" && !k.nieuw && k.g === "B", "eerste casus: " + JSON.stringify(k));
      for (let i = 0; i < 3; i++) await t.app(() => { geefOp(); startFree(); });
      k = await kijk(); t.klopt(k.m === 1, `de melding kwam ${k.m} keer`);
      await t.app(() => geefOp()); await t.sluitPopups();
      await t.app(() => { $("oefenKader").open = true; $("toast").hidden = true; scrollTo(0, 0); }); await t.wacht(300);
      const vink = () => t.app(() => ({ aan: $("spNieuw").checked, dicht: $("spNieuw").disabled, tekst: /Je hebt alles uit deze keuze/.test($("oefenKader").textContent) }));
      let v = await vink(); t.klopt(!v.aan && v.dicht && v.tekst, "vinkje bij een volle keuze: " + JSON.stringify(v));
      await t.beeld("kader");
      /* een groep die nog niet vol is: vinkje gewoon te gebruiken, en het blijft staan als je even langs de volle groep bladert */
      const groep = g => t.app(g => $("oefenKader").querySelector(`[data-g="${g}"]`).click(), g);
      await groep("Z"); await t.app(() => $("spNieuw").click()); v = await vink(); t.klopt(v.aan && !v.dicht && !v.tekst, "Zoogdieren: " + JSON.stringify(v));
      await groep("B"); v = await vink(); t.klopt(!v.aan && v.dicht, "terug naar Vogels: " + JSON.stringify(v));
      await groep("Z"); v = await vink(); t.klopt(v.aan, "het vinkje ging verloren bij het bladeren");
      await groep("B"); await t.app(() => $("spStart").click()); await t.wacht(300);
      k = await kijk(); t.klopt(k.m === 1 && !k.bewaard.nieuw, "opnieuw Vogels: " + JSON.stringify(k));
      await t.page.reload(); await t.wacht(1500); await t.sluitPopups();
      t.klopt(await t.app(() => !Spelen.keuze().nieuw && Spelen.keuze().g === "B"), "na opnieuw openen staat het vinkje weer aan");
  } },
  /* rij 289 (Tom, 25 december): de pop-up ‘level omhoog’ zegt precies waar de eikels vandaan komen */
  { naam: "xp-kop-klein", url: "?uiterlijk=nieuw&levels=demo", stappen: async t => {
      const m = await t.app(() => {
        document.getElementById("resultCard").insertAdjacentHTML("beforeend", `<div class="xpkop"><h3 class="caps">Ervaringspunten</h3></div>`);
        const h = document.querySelector("#resultCard .xpkop h3"), maat = parseFloat(getComputedStyle(h).fontSize);
        h.closest(".xpkop").remove(); return maat;
      });
      t.klopt(m <= 16, `de kop ‘Ervaringspunten’ staat zo groot als een soortnaam (${m} px)`);
  } },
  { naam: "level-omhoog-eikeluitleg", thema: ["licht", "donker"], stappen: async t => {
      const zin = (a, b) => t.app(([a, b]) => { Levels.levelOmhoog(a, { level: b, tokens: 1 }); const r = document.querySelector("#wachtBody .lvbuit"), uit = [r.querySelector("b").textContent, r.querySelector("small").textContent].join(": "); return uit; }, [a, b]);
      for (const [a, b, hoort] of [[40, 41, "10 eikels: 10 voor het halen van level 41"], [41, 44, "30 eikels: 3 nieuwe levels × 10"], [38, 41, "80 eikels: 3 nieuwe levels × 10 + 50 extra voor mijlpaal level 40"],
        [19, 41, "320 eikels: 22 nieuwe levels × 10 + 2 × 50 extra voor de mijlpalen"], [39, 40, "60 eikels: 10 voor level 40 + 50 extra voor de mijlpaal"]]){
        const z = await zin(a, b); t.klopt(z === hoort, `${a} → ${b}: ‘${z}’`);
        if (b === 40){ await t.wacht(4500); await t.beeld("mijlpaal"); }
        if (b === 41 && a === 40){ await t.wacht(3000); await t.beeld("gewoon"); }
        await t.app(() => $("lvVerder").click());
      }
  } },
  /* rij 287 (Tom, 25 december): een hersteltoken die niet meer past, wordt 50 eikels; de server noemt de levels */
  { naam: "level-omhoog-hersteltoken-eikels", thema: ["licht", "donker"], stappen: async t => {
      const toon = (a, s) => t.app(([a, s]) => { Levels.levelOmhoog(a, s); return [...document.querySelectorAll("#wachtBody .lvbuit")].map(r => [r.querySelector("b").textContent, r.querySelector("small").textContent, r.dataset.eik || ""].join(" | ")).filter(x => /hersteltoken/i.test(x)); }, [a, s]);
      const WEG = "Hersteltoken | Je had er al 2: 50 eikels in plaats daarvan | 50", wel = (n, tok) => `${n} | Alleen bij level 20, 40, 60 enzovoort. Je hebt er nu ${tok} van maximaal 2. | `;
      for (const [naam, a, s, hoort] of [
        ["vol", 59, { level: 60, tokens: 2, tokens_vervallen: [60] }, [WEG]],
        ["past", 59, { level: 60, tokens: 2, tokens_vervallen: [] }, [wel("1 hersteltoken", 2)]],
        ["oude server", 59, { level: 60, tokens: 2 }, [wel("1 hersteltoken", 2)]],
        ["eerder vervallen telt niet mee", 79, { level: 80, tokens: 1, tokens_vervallen: [60] }, [wel("1 hersteltoken", 1)]],
        ["één past, één niet", 38, { level: 61, tokens: 2, tokens_vervallen: [60] }, [wel("1 hersteltoken", 2), WEG.replace("Hersteltoken", "Nog een hersteltoken")]],
        ["twee te veel", 59, { level: 80, tokens: 2, tokens_vervallen: [60, 80] }, ["2 hersteltokens | Je had er al 2: 100 eikels in plaats daarvan | 100"]],
        ["gewoon level", 60, { level: 61, tokens: 2, tokens_vervallen: [60] }, []]]){
        const z = await toon(a, s); t.klopt(JSON.stringify(z) === JSON.stringify(hoort), `${naam}: ${JSON.stringify(z)}`);
        if (naam === "vol" || naam === "één past, één niet"){ await t.wacht(4500); await t.beeld(naam === "vol" ? "vol" : "gemengd"); }
        await t.app(() => $("lvVerder").click());
      }
      /* na een spel: de 50 eikels horen bij de pop-up, anders vliegen ze ook nog los */
      let level = 59;
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => {
        const kop = { status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } };
        const st = { actief: true, vanaf: "2026-11-12", xp: 13850 + (level - 59) * 260, level, in_level: 10, stap: 250, rang: "x", tokens: 2, week: {}, tokens_vervallen: level > 59 ? [60] : [],
          recent: level > 59 ? [{ t: 1800000000000, s: "dagcasus", xp: 260 }] : [] };
        return r.fulfill({ ...kop, body: JSON.stringify(/rpc\/xp_status/.test(r.request().url()) ? [st] : null) });
      });
      await t.app(async () => { localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "Proef" })); await Levels.haal(); localStorage.setItem("vestigia:xpLevelGezien", "59"); });
      level = 60;
      const sprong = await t.app(async () => { const s = await Levels.naSpel({ stil: true }); return s && s.eikels; });
      t.klopt(sprong === 110, `level 59 → 60 met volle voorraad hoort 60 + 50 eikels te tellen (nu ${sprong})`);
  } },
  /* rij 290 (Tom, 26 december): in de ranglijst haperden de vleugels. Daar bewegen nu alleen HTML-lagen, geen delen in een svg */
  { naam: "ranglijst-vleugels-soepel", kern: true, thema: ["licht", "donker"], stappen: async t => {
      const VL = ["zeearend", "kerkuil", "ijsvogel", "zeearend", null, "kerkuil", null, "ijsvogel"], AV = ["das", "vos", "otter", "wolf", "ree", "egel", "vos", "das"];
      const naam = i => "Speler " + (i + 1);
      const DATA = { leaderboard_range: VL.map((_, i) => ({ name: naam(i), points: 40 - 3 * i, won: 6, played: 6, expert: 0 })),
        player_profiles: VL.map((v, i) => ({ name: naam(i), avatar: AV[i], subtitle: "Spoorzoeker", frame: null, color: "groen", vleugels: v, niveau: 1, level: 10 + 9 * i, pct: 60 })) };
      await t.page.route(/supabase\.co\/rest\/v1\/rpc\//, r => { const fn = r.request().url().split("/rpc/")[1];
        return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(DATA[fn] || []) }); });
      await t.tab("rank"); await t.wacht(1500); await t.sluitPopups();
      const r = await t.app(() => { const an = document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest("#rankList .vleugels"));
        return { n: document.querySelectorAll("#rankList .vleugels.klein").length, an: an.filter(a => a.effect.target instanceof HTMLElement).length, svg: an.filter(a => a.effect.target instanceof SVGElement && a.effect.target.closest(".vleugel-laag")).length, breed: document.documentElement.scrollWidth <= innerWidth,
        filter: [...document.querySelectorAll("#rankList .vleugels.klein > .vleugel-laag")].filter(e => getComputedStyle(e).filter !== "none").length }; });
      /* een schaduw-filter op bewegende vleugels laat Safari elk beeldje opnieuw tekenen, ook in donker */
      t.klopt(r.n === 6 && r.an === 24 && r.svg === 0 && r.breed && r.filter === 0, "vleugels in de ranglijst: " + JSON.stringify(r));
      await t.beeld("ranglijst");
      /* rij 311: hetzelfde voor de grote vleugels (Mijn profiel, profielkaart, shopvoorbeeld) en de middelgrote (keuzekaartjes).
         De details blijven: losse vingers (zeearend), druppels en kleurverloop (ijsvogel), donsveertje (kerkuil). */
      const meet = sel => t.app(sel => { const vl = [...document.querySelectorAll(sel)], an = document.getAnimations().filter(a => vl.some(v => v.contains(a.effect.target)));
        const tel = k => an.filter(a => a.effect.target.classList && a.effect.target.classList.contains(k)).length;
        return { n: vl.length, svg: an.filter(a => a.effect.target instanceof SVGElement).length, filter: vl.filter(v => [v.querySelector(".vleugel-laag"), ...v.querySelectorAll(".vl-zij, .vl-schouder, .vl-pols, .vl-p, .vl-glans, .vl-drup, .vl-dons")].some(e => getComputedStyle(e).filter !== "none")).length,
          kf: an.some(a => a.effect.getKeyframes().some(k => "filter" in k)), slag: tel("vl-schouder"), pols: tel("vl-pols"), vinger: tel("vl-p"), druppel: tel("vl-drup"), dons: tel("vl-dons"), glans: tel("vl-glans"),
          loopt: an.filter(a => a.playState === "running").length, breed: document.documentElement.scrollWidth <= innerWidth }; }, sel);
      const HOORT = { zeearend: { vinger: 20 }, ijsvogel: { druppel: 5, glans: 4 }, kerkuil: { dons: 1 } };
      const klopt = (r, soort, n, waar) => { const h = HOORT[soort];
        t.klopt(r.n === n && r.svg === 0 && r.filter === 0 && !r.kf && r.slag === 2 * n && r.pols === 2 * n && r.breed && ["vinger", "druppel", "dons", "glans"].every(k => r[k] === n * (h[k] || 0)), `${waar} (${soort}): ${JSON.stringify(r)}`); };
      DATA.wallet = [{ saldo: 4000 }]; DATA.name_changes_left = 2; DATA.my_items = Object.keys(HOORT).map(v => "vleugels:" + v);
      DATA.shop = Object.keys(HOORT).map((v, i) => ({ item: "vleugels:" + v, kind: "vleugels", label: v + "vleugels", price: 1650 + i, for_sale: true, sort: i }));
      DATA.xp_status = { actief: true, level: 17, in_level: 210, stap: 340, xp: 4210, tokens: 1, rang: "Junior ecoloog", week: {} };
      for (const uiterlijk of ["nieuw", "oud"]) for (const soort of Object.keys(HOORT)){
        DATA.player_profiles = [{ name: "Proef", avatar: "das", subtitle: "Spoorzoeker", frame: null, color: "groen", vleugels: soort, niveau: 1, level: 17, pct: 50 }];
        await t.app(u => { document.documentElement.classList.toggle("nieuw", u === "nieuw"); localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-1111-1111-111111111111", key: "a".repeat(64), name: "Proef" })); return showProfiel(); }, uiterlijk);
        await t.wacht(900); await t.sluitPopups(); await t.app(() => window.scrollTo(0, 0)); await t.wacht(200);
        klopt(await meet("#profielView .pfkaart .vleugels.groot"), soort, 1, `Mijn profiel, ${uiterlijk}`);
        if (uiterlijk === "nieuw") await t.beeld("profiel-" + soort);
      }
      /* minder beweging: alles stil, druppels, dons en kleurlaag onzichtbaar */
      await t.page.emulateMedia({ reducedMotion: "reduce" }); await t.wacht(200);
      const stil = await t.app(() => ({ an: document.getAnimations().filter(a => a.effect.target.closest && a.effect.target.closest(".vleugels")).length, zicht: [...document.querySelectorAll(".vleugels :is(.vl-glans, .vl-drup, .vl-dons)")].filter(e => getComputedStyle(e).opacity !== "0").length }));
      t.klopt(stil.an === 0 && stil.zicht === 0, "minder beweging: " + JSON.stringify(stil));
      await t.page.emulateMedia({ reducedMotion: "no-preference" });
      /* buiten beeld: op pauze */
      await t.app(() => window.scrollTo(0, document.body.scrollHeight)); await t.wacht(500);
      const uit = await meet("#profielView .pfkaart .vleugels.groot");
      t.klopt(uit.slag === 2 && uit.loopt === 0, "buiten beeld hoort de vleugel stil te staan: " + JSON.stringify(uit));
      await t.app(() => window.scrollTo(0, 0)); await t.wacht(300);
      /* keuzekaartjes, shopvoorbeeld en profielkaart (nu met de kerkuil) */
      await t.klik('#pfTabs [data-t="vleugels"]'); await t.wacht(300);
      const mid = await meet("#pfOpties .vleugels.mid");
      t.klopt(mid.n === 3 && mid.svg === 0 && mid.filter === 0 && mid.slag === 6 && mid.vinger === 20 && mid.druppel === 5 && mid.dons === 1, "keuzekaartjes: " + JSON.stringify(mid));
      DATA.player_card = { name: "Proef", avatar: "das", color: "groen", vleugels: "kerkuil", niveau: 1, level: 17, pct: 50, reeks: 1, reeks_max: 2, dagcasussen: 5, platen: 3, eikels: 10 };
      await t.app(() => { document.documentElement.classList.add("nieuw"); Spelerskaart.open("Proef", null, { eigen: true }); }); await t.page.waitForSelector(".spav .vleugels", { state: "attached", timeout: 8000 }).catch(() => {}); await t.wacht(300);
      const kaart = await t.app(() => { const p = document.querySelector(".spav"), s = document.querySelector(".spleeg"); return p ? "kaart" : s ? s.textContent : "geen kaart"; });
      klopt(await meet(".spav .vleugels"), "kerkuil", 1, "profielkaart [" + kaart + "]");
      DATA.my_items = [];
      await t.app(() => { document.querySelector("#kaartPop") && (document.querySelector("#kaartPop").hidden = true); return showShop("vleugels"); }); await t.wacht(900); await t.sluitPopups();
      const tegels = await meet("#shopOpties .vleugels.mid");
      t.klopt(tegels.n === 3 && tegels.svg === 0 && tegels.filter === 0 && tegels.slag === 6 && tegels.vinger === 20 && tegels.druppel === 5 && tegels.dons === 1, "shopkaartjes: " + JSON.stringify(tegels));
      await t.app(() => document.querySelector('#shopOpties .pfopt[data-v="ijsvogel"]').click()); await t.wacht(300);
      klopt(await meet("#shopPopBeeld .vleugels"), "ijsvogel", 1, "shopvoorbeeld");
  } },
  { naam: "actieve-speeltijd-oefenen-heropenen", op: ["telefoon"], stappen: async t => {
      /* een oefencasus telt door na herladen, en een casus die je opgeeft terwijl hij niet in beeld is telt niets bij */
      await t.app(() => { window.__nu = Date.now(); Date.now = () => window.__nu; startFree(); S._s = window.__nu; });
      await t.app(() => { window.__nu += 50000; Actief.bij(); saveDaily(); });
      const o = await t.app(() => store.get().oefen && store.get().oefen.a);
      t.klopt(o === 50000, `de bewaarde oefencasus hoort a = 50000 te hebben (nu ${o})`);
      await t.page.reload(); await t.wacht(1500); await t.sluitPopups();
      await t.app(() => { startFree(); });
      const terug = await t.app(() => ({ mode: S.mode, a: S.a }));
      t.klopt(terug.mode === "free" && terug.a === 50000, `na herladen hoort a = 50000 terug te komen (nu ${terug.a})`);
      /* ander scherm (bibliotheek) en dan 15 minuten later opgeven: die 15 minuten tellen niet mee */
      await t.app(() => { window.__nu = Date.now(); Date.now = () => window.__nu; setView("dex"); });
      const voor = await t.app(() => S.a);
      await t.app(() => { window.__nu += 900000; geefLopendeOp(); });
      const log = await t.app(() => store.get().log.slice(-1)[0]);
      t.klopt(log && log.m === "free" && log.a === voor && voor >= 50000 && voor < 51000, `opgeven buiten beeld hoort niets bij te tellen (a = ${log && log.a}, voor = ${voor})`);
  } },

  { naam: "actieve-speeltijd-bewaren-en-begin", op: ["telefoon"], stappen: async t => {
      /* controle 227, punt 4: oefencasus zonder gok, app weg (pagehide): de actieve tijd blijft bewaard */
      await t.app(() => { window.__nu = Date.now(); Date.now = () => window.__nu; startFree(); S._s = window.__nu; window.__nu += 40000; window.dispatchEvent(new Event("pagehide")); });
      const o = await t.app(() => ({ a: store.get().oefen && store.get().oefen.a, g: S.guesses.length }));
      t.klopt(o.g === 0 && o.a === 40000, `oefencasus zonder gok hoort a = 40000 te bewaren (nu ${o.a})`);
      /* punt 3: dagcasus begonnen, dan oefenen, dan alles opgeven vanuit de bibliotheek: het begin van de dagcasus blijft */
      await t.app(() => { geefLopendeOp(); startDaily(); });
      await t.gok(await t.fout(0));
      const b = await t.app(() => S.b);
      await t.app(() => { startFree(); setView("dex"); geefLopendeOp(); });
      const log = await t.app(() => store.get().log.filter(e => e.m === "daily").slice(-1)[0]);
      t.klopt(log && log.b === b, `opgegeven dagcasus hoort zijn eigen begin te houden (log ${log && log.b}, verwacht ${b})`);
  } },
  /* rij 190: organisaties. In config.js staat het uit; ?org=demo is een verzonnen organisatie */
  { naam: "organisatie-staat-uit", op: ["telefoon"], stappen: async t => {
      t.klopt(await t.app(() => Org.data() === null && ["ranglijst", "duels", "weekprijzen", "meldingen_buiten_werktijd"].every(orgAan)), "zonder organisatie hoort alles aan te staan");
      await t.zie('#tabbar [data-tab="rank"]'); await t.nietZie('#tabbar [data-tab="org"]', "de tab Organisatie");
      await t.klik("#menuBtn"); await t.nietZie("#menuOrg", "de organisatie in het menu"); await t.zie("#menuLeague");
  } },
  { naam: "organisatie-manager", kern: true, url: "?org=demo", thema: ["licht", "donker"], stappen: async t => {
      await t.klik("#menuBtn"); await t.beeld("menu"); await t.klik("#menuOrg");
      await t.zie("#orgKennis"); await t.beeld("overzicht");
      const tekst = await t.app(() => $("orgBody").innerText);
      const kennis = await t.app(() => $("orgKennis").innerText.replace(/\s+/g, " "));
      t.klopt(/‘Goed’ is: gevonden binnen vijf pogingen/.test(kennis) && /Vleermuizen 8 spelers na 4,1 waarnemingen 49%/.test(kennis) && /Overige zoogdieren 12 spelers na 3,1 waarnemingen/.test(kennis) && /Het meest te winnen bij vleermuizen en vlinders/.test(kennis) && !/ Zoogdieren/.test(kennis), "kennis per soortgroep klopt niet: " + kennis);
      t.klopt(/Lastigste soortgroep: vleermuizen/.test(tekst) && /alleen de eerste keer dat iemand hem speelt/.test(tekst), "de kaart of de uitleg bij het thema klopt niet");
      t.klopt(/9 van 12/.test(tekst) && /Nog te weinig spelers: libellen, kevers/.test(tekst) && /Onze week in Vestigia, 11 januari t\/m 17 januari/.test(tekst), "overzicht klopt niet: " + tekst.slice(0, 900));
      t.klopt(!/undefined|NaN|null/.test(tekst), "er staat iets leegs in het overzicht");
      await t.app(() => $("orgKennis").scrollIntoView()); await t.beeld("overzicht-kennis"); await t.app(() => $("orgEffect").scrollIntoView()); await t.beeld("overzicht-onder");
      await t.klik('#orgTabs [data-t="instellen"]'); await t.zie("#orgStop"); await t.beeld("instellen");
      /* alleen de drie standen en het focusthema; de vijf losse knoppen achter ‘Meer’ */
      t.klopt(await t.app(() => document.querySelectorAll("[data-stand]").length === 3 && !document.querySelector("[data-knop]") && $("orgMeer").getAttribute("aria-expanded") === "false" && !/af van de stand/.test($("orgMeer").innerText)), "de losse knoppen staan niet achter ‘Meer’");
      await t.klik("#orgMeer"); t.klopt(await t.app(() => document.querySelectorAll("[data-knop]").length === 5 && document.activeElement === $("orgMeer")), "‘Meer’ toont de vijf knoppen niet");
      await t.klik('[data-knop="duels"]'); t.klopt(await t.app(() => /1 knop wijkt af van de stand/.test($("orgMeer").innerText) && !!document.querySelector("[data-knop]")), "een aangepaste knop is bij ‘Meer’ niet te zien, of ‘Meer’ klapt dicht");
      await t.klik('[data-knop="duels"]'); await t.app(() => $("orgLos").scrollIntoView()); await t.beeld("instellen-onder");
      await t.klik('[data-stand="rustig"]'); await t.zie("#orgToch"); await t.beeld("rustig-vraag");
      await t.klik("#orgBlijf"); t.klopt(await t.app(() => $("leaguePop").hidden && document.querySelector('[data-stand="standaard"]').getAttribute("aria-checked") === "true"), "‘Houd Standaard’ veranderde toch iets");
      await t.klik('[data-stand="rustig"]'); await t.klik("#orgToch");
      t.klopt(await t.app(() => document.querySelector('[data-stand="rustig"]').getAttribute("aria-checked") === "true" && document.querySelector('[data-knop="weekprijzen"]').disabled), "Rustig is niet gekozen of prijzen zijn nog te zetten");
      await t.zie('#tabbar [data-tab="org"]'); await t.nietZie('#tabbar [data-tab="rank"]', "de ranglijst in Rustig");
      await t.klik('[data-knop="ranglijst"]'); await t.zie('#tabbar [data-tab="rank"]');
      t.klopt(await t.app(() => !document.querySelector("#orgThema")), "er is een thema te kiezen terwijl er een loopt");
      await t.klik("#orgStop"); await t.zie("#orgThema");
      t.klopt(await t.app(() => { const o = [...$("orgThema").options].find(o => o.value === "vleermuizen"); return o.disabled && /weer vanaf 17 februari/.test(o.textContent) && $("orgStart").disabled; }), "het vorige thema is meteen weer te kiezen");
      await t.app(() => { $("orgThema").value = "amfibieen"; $("orgThema").dispatchEvent(new Event("change")); $("orgThema").scrollIntoView({ block: "center" }); });
      await t.klik('[data-weken="1"]'); await t.beeld("thema-kiezen"); await t.klik("#orgStart"); await t.wacht(300);
      t.klopt(/Amfibieën, tot en met 26 januari/.test(await t.app(() => $("orgBody").innerText)), "de looptijd van het thema klopt niet");
      await t.klik('#orgTabs [data-t="samen"]'); t.klopt(/Focusthema: amfibieën/.test(await t.app(() => $("orgBody").innerText)), "het nieuwe thema staat er niet"); await t.beeld("samen");
      t.klopt(await t.app(() => document.documentElement.scrollWidth <= innerWidth), "het scherm schuift opzij");
  } },
  /* rij 280: het groepsdoel onder de dagcasus, alleen voor een lid en alleen zolang er een focusthema loopt */
  { naam: "organisatie-dagkaart", kern: true, url: "?org=demo&rol=speler&uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      const tekst = () => t.app(() => $("orgDag") ? $("orgDag").innerText.replace(/\s+/g, " ") : null);
      await t.zie("#orgDag", "het groepsdoel onder de dagcasus"); await t.beeld("kaart");
      let k = await tekst(); t.klopt(/Groepsdoel Samen vleermuizen oefenen Deze casussen komen vaker voorbij 74\/120/.test(k), "de kaart klopt niet: " + k);
      t.klopt(await t.app(() => $("nwHeld").nextElementSibling === $("orgDag") && document.documentElement.scrollWidth <= innerWidth), "de kaart staat niet onder de dagcasuskaart, of het scherm schuift opzij");
      t.klopt(await t.app(() => [...document.querySelectorAll("#orgDag .od-deel > *")].every(x => x.offsetHeight < 30)), "een regel op de kaart breekt af");
      await t.app(() => { Org.data().focus.teller = 120; Org.dagkaart(); }); k = await tekst(); t.klopt(/Gehaald, met z’n allen! 120\/120/.test(k), "gehaald klopt niet: " + k);
      await t.klik("#orgDag"); await t.wacht(300); t.klopt(await t.app(() => S.mode === "free" && S.status === "playing" && !S.ids && !S.groep), "een tik start het oefenen niet"); await t.nietZie("#orgDag", "de kaart bij het oefenen");
      await t.app(() => goDaily()); await t.wacht(300); await t.zie("#orgDag", "de kaart terug bij de dagcasus");
      await t.app(() => { delete Org.data().focus; Org.dagkaart(); }); await t.nietZie("#orgDag", "de kaart zonder thema");
  } },
  { naam: "organisatie-dagkaart-losse-speler", url: "?uiterlijk=nieuw", op: ["telefoon"], stappen: async t => { await t.nietZie("#orgDag", "de organisatiekaart bij een losse speler"); } },
  { naam: "organisatie-rustig", url: "?org=demo&rol=speler&stand=rustig", thema: ["licht", "donker"], stappen: async t => {
      await t.nietZie('#tabbar [data-tab="rank"]', "de ranglijst"); await t.beeld("dagcasus");
      t.klopt(await t.app(() => !document.querySelector('#tiles [data-tile="week"], #tiles [data-tile="league"]')), "een ranglijsttegel staat er nog");
      await t.klik('#tabbar [data-tab="spelen"]'); await t.nietZie('#kringBellen [data-bel="spelersduel"]', "het duel in de speelkring"); await t.beeld("speelkring");
      await t.app(() => Spelen.sluit(true)); await t.wacht(300);
      await t.klik("#menuBtn"); await t.nietZie("#menuLeague", "Leagues in het menu"); await t.klik("#menuClose"); await t.wacht(300);
      await t.tab("org"); await t.zie("#orgOefen"); await t.nietZie("#orgTabs", "managertabs bij een gewone speler"); await t.beeld("samen");
      t.klopt(!/%/.test(await t.app(() => $("orgBody").innerText)), "een gewone speler ziet scores");
      await t.app(() => showRank()); t.klopt(await t.app(() => VIEW) === "game", "de ranglijst is via een omweg te openen");
      await t.app(() => { Uitleg.start(); }); await t.wacht(500);
      t.klopt(!/ranglijst|duel|league|shop/i.test(await t.app(() => Array.from(document.querySelectorAll(".ui-kaart")).map(e => e.textContent).join())), "de uitleg noemt iets wat uit staat");
  } },
  { naam: "organisatie-ranglijst", url: "?org=demo&rol=speler", thema: ["licht", "donker"], stappen: async t => {
      await t.tab("rank"); await t.wacht(300); await t.beeld("eigen");
      const kijk = () => t.app(() => ({ scope: $("rankScope").hidden ? "dicht" : $("rankScope").innerText, tabs: $("rankTabs").innerText, lijst: $("rankList").innerText, regel: $("rankRule").innerText }));
      let k = await kijk();
      t.klopt(k.scope === "dicht" && !/vandaag|altijd/i.test(k.tabs) && /Dassenburcht/.test(k.lijst) && /Alleen Adviesbureau/.test(k.regel) && !/gespeeld|determineerd/.test(k.lijst), "de eigen ranglijst klopt niet: " + JSON.stringify(k));
      await t.app(() => Org.toon()); await t.zie("#orgOpenbaar"); t.klopt(await t.app(() => $("orgOpenbaar").disabled), "openbaar is aan te zetten zonder toestemming"); await t.beeld("keuze");
  } },
  { naam: "organisatie-openbaar", url: "?org=demo&rol=speler&openbaar=1", op: ["telefoon"], stappen: async t => {
      await t.app(() => Org.toon()); await t.klik("#orgOpenbaar"); await t.wacht(200);
      t.klopt(await t.app(() => Org.openbaar()), "aanzetten werkt niet"); await t.beeld("aan");
      await t.tab("rank"); await t.wacht(300); await t.beeld("ranglijst");
      t.klopt(/Adviesbureau[\s\S]*Iedereen/i.test(await t.app(() => $("rankScope").innerText)), "de keuze tussen eigen en iedereen ontbreekt");
      await t.klik('#rankScope [data-s=""]'); t.klopt(/vandaag/i.test(await t.app(() => $("rankTabs").innerText)) && await t.app(() => document.querySelector('#rankScope [data-s=""]').getAttribute("aria-pressed") === "true"), "‘Iedereen’ opent niet");
      await t.klik('#rankScope [data-s="org"]'); t.klopt(/Dassenburcht/.test(await t.app(() => $("rankList").innerText)), "terug naar de eigen ranglijst lukt niet");
  } },
  { naam: "organisatie-klein", url: "?org=demo&klein=1", op: ["telefoon"], stappen: async t => {
      await t.app(() => Org.toon()); await t.zie("#orgKennis");
      t.klopt(!/\d+ ?%/.test(await t.app(() => $("orgBody").innerText)), "een score bij drie spelers"); await t.beeld("overzicht");
  } },
  /* rij 190 stap 6: logo en naam in de kop (js/rapport.js) */
  { naam: "organisatie-kop", kern: true, url: "?org=demo&rol=speler&uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      await t.zie("#orgKop", "de organisatie in de kop"); await t.beeld("kop");
      const k = await t.app(() => { const b = $("orgKop"), i = b.querySelector("img"), r = b.getBoundingClientRect(), m = $("masthead").getBoundingClientRect(); return { tekst: b.innerText.trim(), goed: i.complete && i.naturalWidth > 0, smal: innerWidth <= 620, onder: r.top >= m.bottom - 1, past: document.documentElement.scrollWidth <= innerWidth, hoog: document.querySelector(".mh-bar").offsetHeight }; });
      t.klopt(k.tekst === "Adviesbureau De Voorbeek" && k.goed && k.onder === k.smal && k.past && k.hoog <= 52, "de kop klopt niet: " + JSON.stringify(k));
      await t.klik("#orgKop"); await t.zie("#orgH .orglogo", "het logo bij Mijn organisatie");
      if (k.smal) await t.nietZie("#orgKop", "de naam twee keer boven elkaar");
      /* een logo van een ander adres, of iets anders dan een plaatje, komt er niet in; de naam gaat door esc() */
      const vals = await t.app(() => { const d = Org.data(); return ["https://elders.nl/x.png", "data:text/html;base64,PHA+", 'data:image/png;base64,"><img src=x>'].map(l => Rapport.logo({ logo: l })).join("") + (() => { d.logo = null; d.naam = "<b>x</b> & zn"; Rapport.kop(); return $("orgKop").querySelector("img") ? "plaatje" : $("orgKop").querySelector("span").outerHTML; })(); });
      t.klopt(vals === "<span>&lt;b&gt;x&lt;/b&gt; &amp; zn</span>", "logo of naam wordt niet gecontroleerd: " + vals);
  } },
  /* op een smalle laptop of liggende tablet is er naast de tabs alleen plek voor het logo; zonder logo een gebouwtje, nooit niets */
  { naam: "organisatie-kop-smal-zonder-logo", url: "?org=demo&rol=speler&zonder=logo&uiterlijk=nieuw", op: ["laptop"], stappen: async t => {
      for (const w of [900, 1024, 1180, 1300]){ await t.page.setViewportSize({ width: w, height: 700 }); await t.wacht(150);
        const k = await t.app(() => { const b = $("orgKop").getBoundingClientRect(), n = $("tabbar").getBoundingClientRect(); return { h: b.height, w: b.width, vrij: b.right <= n.left || n.top > b.bottom, zicht: [...$("orgKop").children].some(e => e.getBoundingClientRect().width > 15) }; });
        t.klopt(k.h >= 24 && k.w >= 24 && k.vrij && k.zicht, `op ${w} px klopt de kop niet: ` + JSON.stringify(k)); if (w === 1024) await t.beeld("kop-1024"); }
  } },
  { naam: "organisatie-kop-losse-speler", url: "?uiterlijk=nieuw", op: ["telefoon"], stappen: async t => { await t.nietZie("#orgKop", "een organisatie bij een speler zonder organisatie"); } },
  /* het kwartaalrapport: lezen, licht papier, terug, en als pdf op één A4 */
  { naam: "organisatie-rapport", kern: true, url: "?org=demo&uiterlijk=nieuw", thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => Org.toon()); await t.zie("#orgRapportSec"); await t.app(() => $("orgRapportSec").scrollIntoView({ block: "center" })); await t.beeld("knop");
      t.klopt(await t.app(() => [...document.querySelectorAll("[data-rapport]")].map(b => b.dataset.rapport).join()) === "2026-10-05,2026-07-06", "de kwartalen kloppen niet");
      await t.klik("[data-rapport]"); await t.zie(".rp-blad"); await t.beeld("rapport");
      const r = await t.app(() => ({ tekst: document.querySelector(".rp-blad").innerText, papier: getComputedStyle(document.querySelector(".rp-blad")).backgroundColor, th: getComputedStyle(document.querySelector(".rp-themas th")).color,
        breed: $("orgRapport").scrollWidth <= innerWidth && [...document.querySelectorAll(".rp-blad *")].every(e => e.getBoundingClientRect().right <= document.querySelector(".rp-blad").getBoundingClientRect().right + 1), focus: document.activeElement.id }));
      t.klopt(/Vierde kwartaal 2026/.test(r.tekst) && /5 oktober t\/m 3 januari 2027/.test(r.tekst) && /10 van 12/.test(r.tekst) && /1\.286/.test(r.tekst) && /Het sterkst in reptielen/.test(r.tekst) && /\(n = 9\)/.test(r.tekst) && /Een groep staat erbij vanaf 5 spelers/.test(r.tekst) && !/libellen|kevers/i.test(r.tekst), "het rapport klopt niet: " + r.tekst);
      t.klopt(!/undefined|NaN|null|bewezen|losse speler/i.test(r.tekst), "er staat iets in het rapport dat er niet hoort");
      t.klopt(r.papier === "rgb(255, 255, 255)" && r.th === "rgb(86, 99, 91)" && r.breed && r.focus === "rpH", "papier, breedte of focus klopt niet: " + JSON.stringify([r.papier, r.th, r.breed, r.focus]));
      if (t.info.apparaat === "telefoon"){ await t.page.setViewportSize({ width: 320, height: 640 }); await t.wacht(100);
        t.klopt(await t.app(() => { const b = document.querySelector(".rp-blad").getBoundingClientRect(); return [...document.querySelectorAll(".rp-blad *")].every(e => e.getBoundingClientRect().right <= b.right + 1) && [...document.querySelectorAll(".rp-kern li")].every(e => e.scrollWidth <= e.clientWidth + 1); }), "op 320 px valt er iets buiten het papier"); await t.beeld("rapport-320"); await t.page.setViewportSize({ width: 390, height: 844 }); }
      await t.page.keyboard.press("Escape"); await t.wacht(200); await t.nietZie("#orgRapport", "het rapport na Escape");
      t.klopt(await t.app(() => document.activeElement.dataset.rapport === "2026-10-05" && !document.documentElement.classList.contains("met-rapport")), "je staat niet terug bij de knop");
      await t.klik("[data-rapport]"); await t.app(() => { window.print = () => { window.geprint = document.title; dispatchEvent(new Event("afterprint")); }; }); await t.klik("#rpPdf");
      t.klopt(await t.app(() => window.geprint === "Vestigia vierde kwartaal 2026 Adviesbureau De Voorbeek" && document.title !== window.geprint), "de naam van de pdf klopt niet");
      await t.klik("#rpDicht"); await t.nietZie("#orgRapport", "het rapport na Terug");
      /* ga je uit de organisatie terwijl het open staat, dan gaat het dicht */
      await t.klik("[data-rapport]"); await t.zie(".rp-blad"); await t.app(() => Org.zetData(null)); await t.wacht(200); await t.nietZie("#orgRapport", "het rapport zonder organisatie"); await t.nietZie("#orgKop", "de kop zonder organisatie");
  } },
  { naam: "organisatie-rapport-pdf", url: "?org=demo&uiterlijk=nieuw", op: ["laptop"], thema: ["licht", "donker"], stappen: async t => {
      /* het volst denkbare kwartaal: lange naam, alle acht soortgroepen, zes thema's; blijft één A4 */
      await t.app(() => { Org.data().naam = "Stichting Samenwerkende Terreinbeheerders Noordoost-Brabant"; Org.toon(); }); await t.zie("[data-rapport]");
      const paginas = async () => { const b = await t.page.pdf({ preferCSSPageSize: true, printBackground: true }); return (b.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length; };
      await t.klik("[data-rapport]"); t.klopt(await paginas() === 1, "het gewone rapport past niet op één A4"); await t.klik("#rpDicht");
      await t.app(async () => { await Rapport.open(document.querySelector("[data-rapport]").dataset.rapport, null, r => { r.themas = [0, 1, 0, 1, 0, 1].map(i => Object.assign({}, r.themas[i])); r.groepen = ["ZV", ..."ZRAFBVLK"].map((g, i) => ({ g, spelers: 12, goed: 50 + i })); r.casussen = 12860; return r; }); });
      t.klopt(/Dit zijn de laatste drie van 6/.test(await t.app(() => document.querySelector(".rp-blad").innerText)), "de oudere thema's worden niet genoemd");
      t.klopt(await paginas() === 1, "een vol rapport past niet op één A4");
      /* de iPhone print 1 px als 1 punt op een vel van ongeveer 558 bij 750 punten; alleen daar verkleint de css het rapport.
         Chromium kent die regel niet, dus lees de verkleining eruit en meet het volle rapport op dat vel */
      const zoom = await t.app(() => { for (const s of document.styleSheets) for (const m of s.cssRules) if (m.media) for (const r of m.cssRules) if (/touch-callout/.test(r.conditionText || "")) return +r.cssRules[0].style.zoom; return 1; });
      await t.page.emulateMedia({ media: "print" }); await t.page.setViewportSize({ width: 558, height: 750 });
      const hoog = await t.app(zoom => { const b = document.querySelector(".rp-blad"); b.style.zoom = zoom; const h = b.getBoundingClientRect().height; b.style.zoom = ""; return Math.round(h); }, zoom);
      t.klopt(hoog <= 710, `op de iPhone past een vol rapport niet op één A4: ${hoog} van 750 punten (zoom ${zoom})`);
      await t.page.emulateMedia({ media: null }); await t.page.setViewportSize({ width: 1366, height: 900 });
      await t.klik("#rpDicht"); await t.klik("[data-rapport]"); await t.page.addStyleTag({ content: "@page{margin:16mm 16mm!important}" }); t.klopt(await paginas() === 1, "met de bredere marges van een printer past het gewone rapport niet op één A4");
      await t.page.emulateMedia({ media: "print" }); t.klopt(await t.app(() => getComputedStyle(document.documentElement).colorScheme === "light" && getComputedStyle(document.documentElement).backgroundColor === "rgb(255, 255, 255)" && getComputedStyle(document.querySelector(".rp-bar")).display === "none"), "de pdf krijgt donkere randen of knoppen");
  } },
  { naam: "organisatie-rapport-klein", url: "?org=demo&klein=1&zonder=logo&uiterlijk=nieuw", op: ["telefoon"], stappen: async t => {
      await t.app(() => Org.toon()); await t.klik("[data-rapport]"); await t.zie(".rp-blad"); await t.beeld("rapport");
      const tekst = await t.app(() => document.querySelector(".rp-blad").innerText);
      t.klopt(!/164|31 casussen|zoogdieren|vogels/i.test(tekst), "bij drie spelers staat er toch een aantal of soortgroep: " + tekst);
      t.klopt(!/\d ?%/.test(tekst) && /Er waren te weinig spelers voor scores/.test(tekst) && !/leerwinst/i.test(tekst) && !/undefined|NaN|null/.test(tekst) && !await t.app(() => document.querySelector(".rp-blad img")), "een score, leeg vak of logo bij drie spelers: " + tekst);
  } },
  /* het advies noemt alleen thema's die een manager echt kan kiezen */
  { naam: "organisatie-rapport-advies", url: "?org=demo&uiterlijk=nieuw", op: ["telefoon"], stappen: async t => {
      const zin = laag => t.app(async laag => { await Rapport.open("2026-10-05", null, r => { r.groepen = ["ZV", "Z", "B", "V", "L", "K", "R", "A", "F"].map(g => ({ g, spelers: 9, goed: g === laag ? 40 : 80 })); return r; }); const x = document.querySelector(".rp-tip li").textContent; Rapport.sluit(); return x; }, laag);
      for (const [g, hoort] of [["ZV", /^Kies vleermuizen als focusthema/], ["Z", /overige zoogdieren.*zoals marterachtigen of knaagdieren/], ["B", /vogels.*roofvogels, uilen of zangvogels/], ["V", /^Kies vlinders als focusthema/], ["F", /^Kies vissen als focusthema/], ["K", /kevers.*geen focusthema.*oefenen/i]]){ const z = await zin(g); t.klopt(hoort.test(z), `advies bij ${g}: ${z}`); }
  } },
  /* een rapport dat vóór de splitsing is vastgelegd, ziet er uit als toen: ‘Zoogdieren’ met de vleermuizen erin */
  { naam: "organisatie-rapport-oud", url: "?org=demo&uiterlijk=nieuw", op: ["telefoon"], stappen: async t => {
      const x = await t.app(async () => { await Rapport.open("2026-10-05", null, r => { delete r.indeling; r.groepen = [{ g: "Z", spelers: 12, goed: 40 }, { g: "B", spelers: 9, goed: 80 }, { g: "A", spelers: 9, goed: 70 }]; return r; }); return document.querySelector(".rp-blad").textContent.replace(/\s+/g, " "); });
      t.klopt(/meest te winnen bij zoogdieren/.test(x) && /zoals vleermuizen, marterachtigen of knaagdieren/.test(x) && /dat goed werd opgelost/.test(x) && !/Overige|vijf pogingen|eerste keer/.test(x), "een oud rapport is veranderd: " + x);
  } },
  /* het voorbeeld: overzicht en ledenlijst tellen dezelfde leden */
  ...["", "&klein=1"].map(q => ({ naam: "organisatie-leden-gelijk" + (q && "-klein"), url: "?org=demo" + q, op: ["telefoon"], stappen: async t => {
      await t.app(() => Org.toon()); await t.zie("#orgActief");
      const boven = await t.app(() => +/\d+ van (\d+)/.exec($("orgActief").innerText)[1]);
      await t.klik('#orgTabs [data-t="leden"]'); await t.zie("#ndLeden");
      const rijen = await t.app(() => $("ndLeden").querySelectorAll("li").length);
      t.klopt(boven === (q ? 3 : 12) && rijen === boven, `overzicht zegt ${boven} leden, de lijst toont er ${rijen}`);
  } })),
  /* alle breedtes van een telefoon: de weken blijven binnen de kaart, even breed, en de datums raken elkaar niet */
  { naam: "organisatie-weekgrafiek-smal", url: "?org=demo&uiterlijk=nieuw", op: ["telefoon"], stappen: async t => {
      await t.app(() => Org.toon()); await t.zie(".orgweken");
      const meet = sel => t.app(sel => { const ol = document.querySelector(sel), b = ol.parentElement.getBoundingClientRect(), li = [...ol.children].map(x => x.getBoundingClientRect()), sm = [...ol.querySelectorAll("small")].filter(x => getComputedStyle(x).visibility !== "hidden").map(x => { const r = document.createRange(); r.selectNodeContents(x); return r.getBoundingClientRect(); });
        return { n: li.length, binnen: li[li.length - 1].right <= b.right + 1, gelijk: Math.max(...li.map(x => x.width)) - Math.min(...li.map(x => x.width)) < 1.5, los: sm.every((x, i) => !i || x.left >= sm[i - 1].right + 1) }; }, sel);
      for (const w of [320, 340, 361, 375, 390, 430]){ await t.page.setViewportSize({ width: w, height: 800 }); await t.wacht(100); const m = await meet(".orgweken"); t.klopt(m.n === 9 && m.binnen && m.gelijk && m.los, `overzicht op ${w} px: ` + JSON.stringify(m)); }
      await t.klik("[data-rapport]"); await t.zie(".rp-blad");
      for (const w of [320, 340, 361, 375, 390, 430, 700]){ await t.page.setViewportSize({ width: w, height: 800 }); await t.wacht(100); const m = await meet(".rp-weken"); t.klopt(m.binnen && m.gelijk && m.los, `rapport op ${w} px: ` + JSON.stringify(m)); }
  } },
  { naam: "organisatie-rapport-nog-niet", url: "?org=demo&zonder=rapport&uiterlijk=nieuw", op: ["telefoon"], stappen: async t => {
      await t.app(() => Org.toon()); await t.zie("#orgRapportSec"); t.klopt(/Het eerste komt op 5 april 2027/.test(await t.app(() => $("orgRapportSec").innerText)) && !await t.app(() => document.querySelector("[data-rapport]")), "de dag van het eerste rapport klopt niet");
  } },
  { naam: "organisatie-focusthema-oefenen", url: "?org=demo&rol=speler", op: ["telefoon"], stappen: async t => {
      const r = await t.app(() => { const th = new Set(Org.data().focus.soorten), n = 400; let a = 0, z = 0, dubbel = 0, vorig = null;
        for (let i = 0; i < n; i++){ const x = randomFree(vorig, {}); if (th.has(x.id)) a++; if (x.id === vorig) dubbel++; vorig = x.id; }
        for (let i = 0; i < 100; i++) if (th.has(randomFree(null, { g: "B" }).id)) z++;
        return { deel: a / n, z, dubbel }; });
      t.klopt(r.deel > .42 && r.deel < .68 && r.z === 0 && r.dubbel === 0, "verdeling klopt niet: " + JSON.stringify(r));
  } },
  { naam: "organisatie-server", op: ["telefoon"], stappen: async t => {
      let antwoord = { status: 200, body: { naam: "Bureau Proef", stand: "rustig", schakelaars: { ranglijst: false, duels: false, weekprijzen: false, meldingen_buiten_werktijd: false }, rechten: [] } };
      const gevraagd = [];
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", organisatie: true };' }));
      await t.page.route(/proef\.supabase\.co/, r => { const f = r.request().url().split("/").pop(); gevraagd.push(f);
        if (f === "mijn_organisatie") return antwoord ? r.fulfill({ status: antwoord.status, contentType: "application/json", body: JSON.stringify(antwoord.body) }) : r.abort("internetdisconnected");
        return r.abort("internetdisconnected"); });
      await t.app(() => localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-4111-8111-111111111111", key: "a", name: "Proef" })));
      const opnieuw = async () => { await t.page.reload(); await t.wacht(1500); await t.sluitPopups(); };
      await opnieuw();
      t.klopt(gevraagd.includes("mijn_organisatie") && await t.app(() => !orgAan("duels")), "de stand van de server geldt niet"); await t.nietZie('#tabbar [data-tab="rank"]', "de ranglijst");
      antwoord = null; await opnieuw(); t.klopt(await t.app(() => !orgAan("duels")), "zonder internet is de laatst bekende stand weg");
      antwoord = { status: 404, body: { message: "bestaat niet" } }; await opnieuw(); t.klopt(await t.app(() => !orgAan("duels")), "een fout van de server zet alles weer aan");
      await t.app(() => { const p = JSON.parse(localStorage.getItem("vestigia:player")); p.id = p.id.replace(/^1/, "2"); localStorage.setItem("vestigia:player", JSON.stringify(p)); Org.haal(true); }); await t.wacht(300);
      t.klopt(await t.app(() => orgAan("duels") && Org.data() === null), "de organisatie van de vorige speler geldt nog"); await t.zie('#tabbar [data-tab="rank"]');
      antwoord = { status: 200, body: null }; await opnieuw(); await t.zie('#tabbar [data-tab="rank"]');
  } },
  /* rij 190 stap 2: uitnodigen (js/uitnodigen.js) */
  { naam: "uitnodigen-nieuw", kern: true, url: "?uitnodiging=demo&soort=collega", speler: false, thema: ["licht", "donker"], stappen: async t => {
      await t.page.waitForSelector("#ndNaam", { timeout: 20000 }); await t.beeld("kaart");
      const tekst = await t.app(() => document.querySelector(".nodig").innerText);
      t.klopt(/Dassenburcht nodigt je uit/.test(tekst) && /Adviesbureau De Voorbeek/.test(tekst) && /collega’s zien je spelersnaam/.test(tekst) && !/manager/i.test(tekst) && !(await t.page.locator("#eerstH").count()), "de kaart klopt niet: " + tekst);
      await t.klik("#ndAl"); await t.zie("#ndKoppel"); await t.beeld("speelt-al"); await t.klik("#ndTerug");
      await t.klik("#ndMee"); t.klopt(/minstens 2 tekens/.test(await t.page.textContent("#ndMsg")), "een lege naam mag");
      await t.page.fill("#ndNaam", "Kikkervisje"); await t.klik("#ndMee"); await t.zie("#ndMail"); t.klopt(await t.app(() => $("ndMail").offsetWidth) > 230, "in het vak voor de werkmail past geen heel adres"); await t.beeld("werkmail");
      await t.page.fill("#ndMail", "geen adres"); await t.klik("#ndStuur"); t.klopt(/geldig e-mailadres/.test(await t.page.textContent("#ndMsg")), "een ongeldig adres mag");
      await t.page.fill("#ndMail", "jan@voorbeek.nl"); await t.klik("#ndStuur"); await t.zie("#ndCijfers"); await t.beeld("code"); await t.page.fill("#ndCijfers", "123456"); await t.wacht(300);
      t.klopt(/aanvraag is verstuurd[\s\S]*je aanvraag goedkeurt/.test(await t.app(() => document.querySelector(".nodig").innerText)), "de aanvraag is niet verstuurd"); await t.beeld("wacht");
      await t.klik("#ndDoor"); await t.wacht(700); t.klopt(await t.app(() => /Stap 1 van 4/i.test(document.querySelector(".uitleg").innerText)), "na de uitnodiging hoort meteen stap 1 van de uitleg te komen, zonder tweede welkom");
      t.klopt(await t.app(() => document.documentElement.scrollWidth <= innerWidth), "het scherm schuift opzij");
  } },
  /* het welkom vervalt bij een uitnodiging; Vesti stelt zich dan voor bij de eerste stap van de uitleg */
  { naam: "uitnodigen-vesti-stelt-zich-voor", kern: true, url: "?uitnodiging=demo&soort=collega&vesti=demo&uiterlijk=nieuw", speler: false, op: ["telefoon"], datum: "2027-01-20T12:00:00", stappen: async t => {
      await t.page.waitForSelector("#ndNaam", { timeout: 20000 }); await t.page.fill("#ndNaam", "Kikkervisje"); await t.klik("#ndMee"); await t.zie("#ndMail"); await t.klik("#ndLater"); await t.zie(".uitleg .ui-kaart"); await t.wacht(1200);
      const w = await t.app(() => (document.querySelector(".vesti-wolk") || {}).textContent || ""); t.klopt(/Ik ben Vesti/.test(w), "Vesti stelt zich niet voor: " + w); await t.beeld("vesti");
      t.klopt(await t.app(() => localStorage.getItem("vestigia:nieuw:vesti")) === "1", "Vesti stelt zich later nog eens voor");
  } },
  { naam: "uitnodigen-verlopen", url: "?uitnodiging=demo&werkt=niet", speler: false, op: ["telefoon"], stappen: async t => {
      await t.page.waitForSelector("#ndDoor", { timeout: 20000 }); t.klopt(/verlopen[\s\S]*Vraag Dassenburcht om een nieuwe/.test(await t.app(() => document.querySelector(".nodig").innerText)), "geen uitleg bij een verlopen link"); await t.beeld("kaart");
  } },
  { naam: "uitnodigen-ledenlijst", url: "?org=demo", thema: ["licht", "donker"], stappen: async t => {
      await t.app(() => Org.toon()); await t.klik('#orgTabs [data-t="leden"]'); await t.zie("#ndWacht"); await t.beeld("leden");
      await t.klik("[data-nee]"); await t.zie("#ndWel", "de bevestiging bij Afwijzen"); t.klopt(/komt dan niet bij Adviesbureau De Voorbeek[\s\S]*alsnog zelf uitnodigen/.test(await t.page.innerText("#leaguePopBody")), "de uitleg bij Afwijzen klopt niet"); await t.beeld("afwijzen"); await t.klik("#ndNiet"); await t.zie("#ndWacht", "de aanvraag na Annuleer");
      await t.klik("[data-ja]"); await t.nietZie("#ndWacht", "een afgehandelde aanvraag"); t.klopt(!/\(1\)/.test(await t.page.innerText("#orgTabs")) && /k\.mulder@/.test(await t.page.innerText("#ndLeden")), "goedkeuren werkt niet door");
      await t.page.fill("#ndMails", "Piet de Jong <P.deJong@voorbeek.nl>; fout@x; m.bakker@voorbeek.nl"); await t.klik("#ndMaak"); await t.wacht(200);
      const m = await t.page.textContent("#ndLMsg"); t.klopt(/staat hieronder klaar/.test(m) && /fout@x is geen geldig adres/.test(m) && /m\.bakker@voorbeek\.nl is al lid/.test(m) && !/Piet/.test(m) && await t.page.inputValue("#ndMails") === "fout@x", "de melding klopt niet: " + m);
      const mail = decodeURIComponent(await t.app(() => document.querySelector('#ndOpen li a').getAttribute("href")));
      t.klopt(/^mailto:p\.dejong@voorbeek\.nl/.test(mail) && /[?&]uitnodiging=VLEERMU2ZN/.test(mail) && /VLEER-MU2ZN/.test(mail) && /Adviesbureau De Voorbeek/.test(mail), "de mail klopt niet: " + mail); await t.beeld("uitgenodigd");
      await t.klik("#ndOpen li [data-intrek]"); t.klopt(!/p\.dejong/.test(await t.page.innerText("#ndOpen")), "intrekken werkt niet");
      await t.klik('[data-weg="1"]'); await t.zie("#ndWel"); await t.beeld("eruit"); await t.klik("#ndNiet"); t.klopt(/a\.devries/.test(await t.page.innerText("#ndLeden")), "annuleren verwijdert toch");
      await t.klik('[data-weg="1"]'); await t.klik("#ndWel"); await t.wacht(200); t.klopt(!/a\.devries/.test(await t.page.innerText("#ndLeden")), "verwijderen werkt niet");
      t.klopt(await t.app(() => document.documentElement.scrollWidth <= innerWidth), "het scherm schuift opzij");
  } },
  { naam: "uitnodigen-afwijzen", url: "?org=demo", op: ["telefoon"], stappen: async t => {
      await t.app(() => Org.toon()); await t.klik('#orgTabs [data-t="leden"]'); await t.klik("[data-nee]"); await t.klik("#ndWel"); await t.wacht(200);
      await t.nietZie("#ndWacht", "een afgewezen aanvraag"); t.klopt(!/k\.mulder@/.test(await t.page.innerText("#ndLeden")), "een afgewezen speler staat bij de leden");
  } },
  { naam: "uitnodigen-collega", url: "?org=demo&rol=speler", op: ["telefoon"], stappen: async t => {
      await t.app(() => Org.toon()); await t.klik("#orgNodig"); await t.zie("#ndWa"); await t.beeld("link");
      t.klopt(/uitnodiging=VLEERMU2ZN/.test(decodeURIComponent(await t.app(() => $("ndWa").href))), "de link mist"); await t.klik("#lpX");
      t.klopt(/s•••@voorbeek\.nl/.test(await t.page.innerText("#orgBody")), "je eigen werkmail staat er niet"); await t.klik("#orgWeg"); await t.zie("#ndWel"); await t.beeld("weg");
  } },
  /* rij 317: ook de code voor je werkmail gaat pas weg na de robotcontrole */
  { naam: "uitnodigen-robotcontrole", op: ["telefoon"], speler: false, stappen: async t => {
      const otp = [], H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true, organisatie: true, captcha: "proef" };' }));
      await t.page.route(/challenges\.cloudflare\.com/, r => r.fulfill({ contentType: "text/javascript", body: 'window.turnstile = { remove(){}, render(el, o){ window.__plek = !!el.closest(".nodig"); setTimeout(() => o.callback("bewijs"), 30); return "w"; } };' }));
      await t.page.route(/proef\.supabase\.co/, r => { const f = r.request().url().split("/").pop(), a = r.request().postDataJSON() || {}, geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(d) });
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
        if (f === "otp"){ otp.push(a); return geef({}); }
        if (f === "organisatie_uitnodiging") return geef({ ok: true, soort: "collega", van: "Merel", naam: "Bureau Proef", ranglijst: true });
        if (f === "register_player2") return geef({ ok: true, id: "11111111-1111-4111-8111-111111111111", name: a.p_name });
        return geef({ message: "bestaat niet" }, 404); });
      await t.page.goto(t.page.url().split("?")[0] + "?uitnodiging=abcde-fghjk"); await t.page.waitForSelector("#ndNaam", { timeout: 20000 });
      await t.page.fill("#ndNaam", "Nieuweling"); await t.klik("#ndMee"); await t.zie("#ndMail"); await t.page.fill("#ndMail", "jan@bureau.nl"); await t.klik("#ndStuur"); await t.zie("#ndCijfers", "het codescherm");
      t.klopt(otp.length === 1 && otp[0].gotrue_meta_security.captcha_token === "bewijs" && await t.app(() => window.__plek), "code voor de werkmail zonder robotcontrole");
  } },
  { naam: "uitnodigen-met-server", kern: true, op: ["telefoon"], speler: false, stappen: async t => {
      const log = [], org = { naam: "Bureau Proef", stand: "standaard", schakelaars: { ranglijst: true, duels: true }, rechten: [], openbaar: { aan: false, mag: false } }; let bij = null;
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true, organisatie: true };' }));
      await t.page.route(/proef\.supabase\.co/, r => { const f = r.request().url().split("/").pop(), a = r.request().postDataJSON() || {}, H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
        log.push([f, a]); const geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(d) });
        if (f === "organisatie_uitnodiging") return geef({ ok: true, soort: "manager", van: "Merel", naam: org.naam, ranglijst: true });
        if (f === "register_player2") return geef({ ok: true, id: "11111111-1111-4111-8111-111111111111", name: a.p_name });
        if (f === "register_invite") return geef(true);
        if (f === "organisatie_aannemen"){ bij = org; return geef({ ok: true, org }); }
        if (f === "mijn_organisatie") return geef(bij);
        return geef({ message: "bestaat niet" }, 404); });
      await t.page.goto(t.page.url().split("?")[0] + "?uitnodiging=abcde-fghjk"); await t.page.waitForSelector("#ndNaam", { timeout: 20000 });
      t.klopt(log.find(l => l[0] === "organisatie_uitnodiging")[1].p_code === "ABCDEFGHJK", "de code uit de link klopt niet");
      await t.page.fill("#ndNaam", "Nieuweling"); await t.klik("#ndMee"); await t.page.waitForFunction(() => Org.data() && !document.querySelector(".nodig"), null, { timeout: 8000 });
      const volg = log.map(l => l[0]), na = volg.indexOf("organisatie_aannemen"), eerste = volg.findIndex(f => ["submit_result", "submit_games"].includes(f));
      t.klopt(volg.indexOf("register_invite") >= 0 && volg.indexOf("register_invite") < na && (eerste < 0 || eerste > na) && log.find(l => l[0] === "register_invite")[1].p_inviter === "Merel", "de volgorde klopt niet: " + volg.join());
      t.klopt(await t.app(() => !localStorage.getItem("vestigia:uitnodiging") && !/uitnodiging=/.test(location.href)), "de uitnodiging blijft hangen");
      await t.wacht(700); t.klopt(await t.app(() => !!document.querySelector(".uitleg") && $("welcome").hidden && $("koppelregel").hidden), "de uitleg mist, of er staat nog een balk om een naam te kiezen");
  } },
  /* rij 190: een aanvraag die nog wacht, zie je ook na heen en weer wisselen of op een ander apparaat, en je kunt hem annuleren */
  { naam: "uitnodigen-aanvraag-na-wisselen", kern: true, op: ["telefoon"], thema: ["licht", "donker"], stappen: async t => {
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true, organisatie: true };' }));
      const db = await tweeSpelers(t); let stand = { naam: "Bureau Proef", stand: "wacht" }; const weg = [];
      await t.page.route(/\/rpc\/(mijn_organisatie|organisatie_aanvraag)/, r => {
        const kop = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, geef = d => r.fulfill({ status: 200, contentType: "application/json", headers: kop, body: JSON.stringify(d) }), p = r.request().postDataJSON() || {};
        if (r.request().method() === "OPTIONS" || /mijn_organisatie/.test(r.request().url())) return geef(null);
        if (p.p_weg){ weg.push(p.p_id); stand = null; return geef(null); }
        return geef(p.p_id === SP.A.id ? stand : null); });
      await db.speelAls(SP.A, ["das"]); await t.app(a => localStorage.setItem("vestigia:uitnodigingWacht", JSON.stringify({ id: a.id, naam: "Bureau Proef" })), SP.A);
      await t.page.reload({ waitUntil: "load" }); await t.wacht(2000); await t.sluitPopups();
      const naar = async x => { await t.app(x => { window.__oud = true; online.wissel(x).catch(() => {}); }, x); await t.page.waitForFunction(n => typeof online !== "undefined" && !window.__oud && (online.player() || {}).name === n, x.name); await t.wacht(3000); await t.sluitPopups(); await t.app(() => showProfiel()); await t.wacht(500); };
      await naar(SP.B); t.klopt(!(await t.page.locator("#pfOrgIn").count()), "B ziet de aanvraag van A");
      await naar(SP.A); await t.zie("#pfOrgIn", "de wachtende aanvraag na terugwisselen"); await t.app(() => $("pfOrgSec").scrollIntoView({ block: "center" })); await t.beeld("aanvraag");
      await t.klik("#pfOrgIn"); await t.wacht(300); t.klopt(weg.join() === SP.A.id, "annuleren kwam niet aan"); await t.zie("#pfOrgCode", "het vak voor een code na annuleren");
      /* een besluit van lang geleden geeft geen melding */
      stand = { naam: "Bureau Proef", stand: "nee" }; await t.page.reload({ waitUntil: "load" }); await t.wacht(3000); t.klopt(!(await t.app(() => !$("toast").hidden && /niet goedgekeurd/.test($("toast").textContent))), "een oud besluit komt terug als melding");
  } },
  /* de app op het iPhone-beginscherm start steeds met de link erin: een afgehandelde code komt niet terug, een nieuwe wel */
  { naam: "uitnodigen-startadres", kern: true, op: ["telefoon"], speler: false, stappen: async t => {
      const basis = t.page.url().split("?")[0], code = () => t.app(() => localStorage.getItem("vestigia:uitnodiging"));
      const klaar = (ok, app) => t.app(([ok, app]) => { localStorage.removeItem("vestigia:uitnodiging"); localStorage.setItem("vestigia:uitnodigingKlaar", JSON.stringify([{ c: "ABCDEFGHJK", ok }])); localStorage.setItem("proef:app", app ? "1" : ""); }, [ok, app]);
      await t.page.addInitScript(() => { if (localStorage.getItem("proef:app")) Object.defineProperty(navigator, "standalone", { value: true }); });
      const open = async c => { await t.page.goto(basis + "?uitnodiging=" + c); await t.wacht(300); return code(); };
      await klaar(true, true); t.klopt(await open("ABCDE-FGHJK") === null, "een aangenomen uitnodiging komt in de app terug"); t.klopt(await open("BCDEFGHJKL") === '"BCDEFGHJKL"', "een nieuwe uitnodiging komt niet door");
      await klaar(true, false); t.klopt(await open("ABCDEFGHJK") === null, "een aangenomen uitnodiging komt in de browser terug");
      await klaar(false, true); t.klopt(await open("ABCDEFGHJK") === null, "een afgewezen uitnodiging komt in de app terug");
      await klaar(false, false); t.klopt(await open("ABCDEFGHJK") === '"ABCDEFGHJK"', "in de browser kun je een geweigerde link niet opnieuw openen");
  } },
  /* 27 dec, zelf doorgelopen: afgebroken inloggen, een verkeerd getypte code, afronden na ‘Later’ en weggaan */
  { naam: "uitnodigen-haperingen", kern: true, op: ["telefoon"], speler: false, stappen: async t => {
      const org = { naam: "Bureau Proef", stand: "standaard", schakelaars: { ranglijst: true, duels: true }, rechten: [], openbaar: { aan: false, mag: false } }; let bij = null;
      await t.page.route(/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: 'window.VESTIGIA_CONFIG = { supabaseUrl: "https://proef.supabase.co", supabaseKey: "sb_publishable_x", inloggen: true, organisatie: true };' }));
      await t.page.route(/proef\.supabase\.co/, r => { const f = r.request().url().split("/").pop(), a = r.request().postDataJSON() || {}, H = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: H });
        const geef = (d, status = 200) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(d) });
        if (f === "organisatie_uitnodiging") return geef(a.p_code === "ABCDEFGHJK" ? { ok: true, soort: "collega", van: "Otter", naam: org.naam, ranglijst: true } : { ok: false, reden: "onbekend" });
        if (f === "register_player2") return geef({ ok: true, id: "11111111-1111-4111-8111-111111111111", name: a.p_name });
        if (f === "register_invite") return geef(true);
        if (f === "organisatie_verlaten"){ bij = null; return r.fulfill({ status: 204, headers: H }); }
        if (f === "mijn_organisatie") return geef(bij);
        return geef({ message: "bestaat niet" }, 404); });
      await t.page.goto(t.page.url().split("?")[0] + "?uitnodiging=abcde-fghjk"); await t.page.waitForSelector("#ndNaam", { timeout: 20000 });
      await t.klik("#ndAl"); await t.klik("#ndLogin"); await t.zie("#appPop"); await t.app(() => { $("appPop").hidden = true; }); await t.wacht(700);
      await t.zie("#ndLogin", "de kaart ‘Je speelt al’ na het sluiten van het inlogscherm"); await t.klik("#ndTerug"); await t.zie("#ndNaam");
      await t.page.fill("#ndNaam", "Nieuweling"); await t.klik("#ndMee"); await t.zie("#ndMail"); await t.klik("#ndLater"); await t.wacht(500);
      await t.klik(".uitleg button:has-text('Overslaan')"); await t.wacht(500); await t.sluitPopups(); await t.app(() => showProfiel()); await t.wacht(300); await t.klik("#pfOrgRond");
      await t.zie("#ndMail", "meteen de werkmail na ‘Rond af’"); await t.klik("#ndNiet2"); await t.nietZie(".nodig"); await t.zie("#pfOrgCode", "het vak voor een code na ‘Nee, bedankt’");
      await t.page.fill("#pfOrgCode", "ZZZZZ-ZZZZZ"); await t.klik("#pfOrgForm button"); await t.wacht(300);
      t.klopt(/code klopt niet/.test(await t.page.textContent("#pfOrgMsg")) && !(await t.page.locator(".nodig").count()), "een verkeerd getypte code hoort bij het vak zelf een melding te geven");
      bij = org; await t.app(async () => { await Org.haal(); Org.toon(); }); await t.wacht(300);
      await t.app(() => { document.body.style.minHeight = "3000px"; window.scrollTo(0, 500); $("orgWeg").click(); }); await t.klik("#ndWel"); await t.wacht(500);
      t.klopt(await t.app(() => VIEW === "game" && scrollY === 0), "na weggaan staat het scherm niet bovenaan de dagcasus");
  } },
  { naam: "uitnodigen-staat-uit", op: ["telefoon"], stappen: async t => {
      await t.app(() => { localStorage.setItem("vestigia:uitnodiging", '"ABCDEFGHJK"'); localStorage.setItem("vestigia:player", JSON.stringify({ id: "11111111-1111-4111-8111-111111111111", key: "a", name: "Proef" })); });
      await t.page.reload(); await t.wacht(1500); await t.sluitPopups(); await t.app(() => showProfiel());
      t.klopt(await t.app(() => !Nodig.aan && !document.querySelector(".nodig") && !$("pfOrgSec")), "uitnodigen is te zien terwijl organisaties uit staan");
  } },
];

/* ---------- draaien ---------- */
if (args.includes("--lijst")){ for (const t of TESTS) console.log(t.naam); process.exit(0); }
if (BEELDEN) fs.mkdirSync(UIT, { recursive: true });
const gekozen = TESTS.filter(t => t.naam.includes(filter) && (!WEBKIT || t.kern));
if (!gekozen.length){ console.error(`Geen test met ‘${filter}’ in de naam. Zie node tools/test.mjs --lijst`); process.exit(1); }
const s = await server(), base = `http://127.0.0.1:${s.address().port}`;
const browser = WEBKIT ? await webkit.launch() : await chromium.launch(fs.existsSync("/usr/bin/google-chrome") ? { executablePath: "/usr/bin/google-chrome" } : {});
let goed = 0; const mis = [];
const begin = Date.now();
const rondes = gekozen.flatMap(test => (test.op || ["telefoon", "laptop"]).filter(a => !WEBKIT || a === "telefoon").flatMap(apparaat => (test.thema || ["licht"]).map(thema => [test, apparaat, thema])));
for (const [test, apparaat, thema] of rondes.filter((r, i) => i % DEEL[1] === DEEL[0] - 1)){
  const fouten = await draai(browser, base, test, apparaat, thema);
  const label = `${test.naam} (${apparaat}, ${thema})`;
  if (fouten.length){ mis.push([label, fouten]); console.log(`✗ ${label}\n    ${[...new Set(fouten)].join("\n    ")}`); }
  else { goed++; console.log(`✓ ${label}`); }
}
await browser.close(); s.close();
console.log(`\n${goed} goed, ${mis.length} fout, in ${Math.round((Date.now() - begin) / 1000)} s.` + (BEELDEN ? ` Schermafbeeldingen in test-uit/.` : ""));
process.exit(mis.length ? 1 : 0);
