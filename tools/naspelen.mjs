/* Vestigia – een situatie echt naspelen: meerdere dagen, apparaten en spelers, tegen de echte databasefuncties (lokaal, nepspelers).
   Gebruik:  node tools/naspelen.mjs                       lijst van scenario's
             node tools/naspelen.mjs nieuwe-speler         één scenario
             node tools/naspelen.mjs nieuwe-speler --datum=2027-02-15   andere begindatum
             node tools/naspelen.mjs ./mijn-scenario.mjs   eigen scenario: export default async w => { … }
             --db=nee  zonder Vestigia-database (de app denkt dan dat er geen internet is)
   Uitvoer: een verslag op het scherm, beelden in test-uit/naspelen/. Soortnamen van dagcasussen staan nooit in het verslag.
   Op beelden kan de casus wél te zien zijn: stuur of plaats die niet zonder te kijken. Een echte iPhone bootst dit niet na. */
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import { ROOT } from "./laad.mjs";
import { playwright, webserver, APPARATEN, buitenBeeld } from "./browser-hulp.mjs";
import { nepserver } from "./nepserver.mjs";

const args = process.argv.slice(2), optie = n => (args.find(a => a.startsWith(`--${n}=`)) || "").split("=")[1];
const UIT = path.join(ROOT, "test-uit/naspelen"), DAG = 864e5;
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

export async function wereld({ datum = "2027-02-15T09:00:00+01:00", db = true } = {}){
  const { chromium } = playwright(), web = await webserver(), browser = await chromium.launch();
  let nu = Date.parse(datum); const server = db ? await nepserver(nu) : null, toestellen = [], verslag = [];
  const w = {
    server, verslag, nu: () => nu,
    zeg: (soort, tekst) => { verslag.push({ soort, tekst }); console.log({ goed: "  ✓ ", mis: "  ✗ ", let: "  ! ", stap: "\n" }[soort] + tekst); },
    klopt: (ok, tekst) => (w.zeg(ok ? "goed" : "mis", tekst), !!ok),
    /* de klok van alle toestellen en de database vooruit */
    naar: async d => { nu = typeof d === "number" ? nu + d * DAG : Date.parse(d); if (server) server.klok(nu); for (const t of toestellen) if (t.page) await t.page.clock.setSystemTime(nu).catch(() => {}); },
    /* eigen geheugen per toestel. iphoneApp: doet zich voor als de app op het beginscherm van een iPhone */
    toestel: async (naam, { vorm = "telefoon", donker = false, iphoneApp = false } = {}) => {
      const ctx = await browser.newContext({ ...APPARATEN[vorm], colorScheme: donker ? "dark" : "light", locale: "nl-NL", timezoneId: "Europe/Amsterdam", serviceWorkers: "block", ...(iphoneApp ? { userAgent: IPHONE } : {}) });
      if (iphoneApp) await ctx.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
      await ctx.route(/supabase\.co/, r => server ? server.route(r) : r.abort("internetdisconnected"));
      const t = {
        naam, ctx, page: null,
        open: async (url = "") => {
          if (t.page) await t.page.close();
          t.page = await ctx.newPage(); t.page.setDefaultTimeout(6000);
          t.page.on("pageerror", e => w.zeg("mis", `${naam}: JavaScript-fout: ${e.message}`));
          t.page.on("response", r => { if (r.status() === 404 && r.url().startsWith(web.adres)) w.zeg("mis", `${naam}: bestand ontbreekt: ${r.url().slice(web.adres.length)}`); });
          await t.page.clock.install({ time: nu });
          await t.page.goto(web.adres + "/" + url, { waitUntil: "load" }); await t.page.waitForTimeout(1800);
        },
        app: (f, a) => t.page.evaluate(f, a),
        wacht: ms => t.page.waitForTimeout(ms),
        beeld: async n => { fs.mkdirSync(UIT, { recursive: true }); await t.page.screenshot({ path: path.join(UIT, `${naam}-${n}.png`) }); },
        /* alles wat vóór het spelen in beeld komt, wegklikken en onthouden wat het was */
        onderbrekingen: async (max = 12) => {
          const gezien = [];
          for (let i = 0; i < max; i++){
            const k = t.page.locator(["#eerstNieuw", ".wk-door", ".ui-volgende", ".pop:not([hidden]) button.later", "#awardPop:not([hidden]) button", "#wachtPop:not([hidden]) button", "#tweelingPop:not([hidden]) #tweelingOk", "#medPop:not([hidden]) #medPopSluit", "button:text-is('Later deze week')"].join(", ")).filter({ visible: true }).first();
            if (!(await k.count())){ await t.wacht(i ? 700 : 4500); if (!(await k.count())) break; }
            const kop = await k.evaluate(e => { const p = e.closest(".overlay, .pop, [role=dialog], .sheet") || e.parentElement; const h = e.innerText === "Later deze week" ? { innerText: "Soortkennischeck" } : p.querySelector("h1, h2, h3") || p.querySelector("b"); return ((h || p).innerText || "").trim().split("\n")[0].slice(0, 60); }).catch(() => "?");
            if (gezien.at(-1) !== kop) gezien.push(kop);
            await k.click({ timeout: 3000 }).catch(() => {}); await t.wacht(450);
          }
          return gezien;
        },
        gok: async n => { const v = t.page.locator("#gInput"); if (!(await v.isVisible())){ const b = t.page.getByRole("button", { name: /Ik doe een gok/ }); if (await b.count()) await b.first().click(); } await v.fill(n); await v.press("Enter"); await t.wacht(500); },
        /* dagcasus spelen met zoveel missers; het verslag noemt de soort niet */
        dagcasus: async (missers = 1) => {
          if (await t.page.locator(".overlay:visible, .pop:visible, #wachtPop:visible").count()) await t.onderbrekingen();       // iets kwam pas laat in beeld
          for (let i = 0; i < missers; i++) await t.gok(await t.app(n => KIESBAAR.filter(s => s.id !== S.target && !isTwin(s.id) && !S.guesses.includes(s.id))[n * 7 + 3].n, i));
          await t.gok(await t.app(() => BY_ID.get(S.target).n)); await t.wacht(1800);
          const s = await t.app(() => ({ mode: S.mode, status: S.status }));
          return w.klopt(s.mode === "daily" && s.status === "won", `${naam}: dagcasus gespeeld en gevonden na ${missers + 1} pogingen`);
        },
        /* account maken buiten het scherm om; het naamscherm zelf test je apart */
        maakSpeler: async n => {
          const r = await t.app(async n => { const key = "ab".repeat(32).split("").sort(() => Math.random() - .5).join(""), r = await online.rpc("register_player2", { p_name: n, p_key: key }); if (r && r.ok) localStorage.setItem("vestigia:player", JSON.stringify({ id: r.id, key, name: r.name || n })); return r; }, n);
          w.klopt(r && r.ok, `${naam}: speler ‘${n}’ gemaakt${r && r.ok ? "" : ": " + JSON.stringify(r)}`); await t.open(); await t.onderbrekingen();
        },
        platen: () => t.app(() => Object.entries(store.get().dex || {}).filter(([, v]) => v.w).map(([k]) => k).sort()),
        speler: () => t.app(() => online.player()),
        uitsteek: async waar => { await t.onderbrekingen(); for (const x of await buitenBeeld(t.page)) w.zeg("mis", `${naam}, ${waar}: ${x}`); }
      };
      toestellen.push(t); return t;
    },
    /* wat weet de server van deze speler? Alleen aantallen en platen, voor de vergelijking met het toestel */
    serverPlaten: async t => { const p = await t.speler(); if (!server || !p) return null; const [, v] = await server.rpc("get_progress", { p_id: p.id, p_key: p.key }); return Object.entries((v && (v.dexId || v.dex)) || {}).filter(([, x]) => x.w).map(([k]) => k).sort(); },
    klaar: async () => {
      if (server) for (const [k, n] of Object.entries(server.log.filter(l => l.status >= 400).reduce((o, l) => (o[`${l.fn}: ${l.fout}`] = (o[`${l.fn}: ${l.fout}`] || 0) + 1, o), {}))) w.zeg("let", `server weigerde ${n}× ${k}`);
      await browser.close(); web.stop();
      const mis = verslag.filter(v => v.soort === "mis").length;
      console.log(`\n${mis ? mis + " ding(en) mis" : "Niets mis gevonden"}, ${verslag.filter(v => v.soort === "goed").length} controles goed. Beelden: test-uit/naspelen/`);
      return mis;
    }
  };
  return w;
}

const SCENARIOS = {
  "nieuwe-speler": ["acht dagen als nieuwe speler, op dag 1 een naam; meldt alles wat vóór het spelen in beeld komt", async w => {
    const t = await w.toestel("telefoon");
    for (let d = 1; d <= 8; d++){
      if (d > 1) await w.naar(1);
      w.zeg("stap", `Dag ${d}`); await t.open();
      const o = await t.onderbrekingen(); w.zeg(o.length > 2 && d > 1 ? "let" : "goed", `vóór de casus: ${o.length ? o.map(x => `‘${x}’`).join(", ") : "niets"}`);
      await t.beeld(`dag${d}-begin`); await t.dagcasus(d % 3); await t.beeld(`dag${d}-uitslag`); await t.uitsteek("uitslag");
      if (d === 1 && w.server) await t.maakSpeler("Nep-Nieuwkomer");
    }
    if (w.server){ const s = await w.serverPlaten(t), p = await t.platen(); w.klopt(s && s.join() === p.join(), `toestel en server hebben evenveel platen (${p.length} en ${s && s.length})`); }
  }],
  "alle-uitslagen": ["de uitslag van alle casussen op drie telefoonbreedtes: past alles in beeld?", async w => {
    const t = await w.toestel("telefoon"); await t.open("?uiterlijk=nieuw"); await t.onderbrekingen();
    for (const b of [360, 390, 430]){
      await t.page.setViewportSize({ width: b, height: 844 }); await t.wacht(200);
      const mis = await t.app(() => { const uit = new Set(); for (const x of TARGETS) for (let k = 0; k < x.cs.length; k++) for (const goed of [true, false]){
        const f = KIESBAAR.filter(s => s.id !== x.id && !isTwin(s.id)).slice(0, 5).map(s => s.id); S = newGame("daily", false, x.id, k, todayIndex() + 1); S.guesses = goed ? [f[0], x.id] : f; S.status = goed ? "won" : "lost"; render();
        if ([...$("resultCard").querySelectorAll("*")].some(e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.right > innerWidth + 1 && /^(ut-kaart|btn|toelbox|sleutelbox)/.test(e.className); })) uit.add(x.n); } return [...uit]; });
      w.klopt(!mis.length, `${b} px: ${mis.length ? "te breed bij " + mis.join(", ") : "alle uitslagen passen"}`);
    }
  }],
  "twee-apparaten": ["één speler op telefoon en laptop die allebei openstaan; er mag geen plaat verdwijnen", async w => {
    const a = await w.toestel("telefoon"), b = await w.toestel("laptop", { vorm: "laptop" });
    await a.open(); await a.onderbrekingen(); await a.maakSpeler("Nep-Tweetal");
    const sp = await a.speler(); await b.open(); await b.app(s => localStorage.setItem("vestigia:player", JSON.stringify(s)), sp); await b.open(); await b.onderbrekingen();
    w.zeg("stap", "Dag 1 op de telefoon, terwijl de laptop openstaat"); await a.dagcasus(1); await a.wacht(1500);
    await w.naar(1); w.zeg("stap", "Dag 2 op de laptop, zonder herladen van de telefoon"); await b.open(); await b.onderbrekingen(); await b.dagcasus(0); await b.wacht(1500);
    await w.naar(1); w.zeg("stap", "Dag 3 op de telefoon"); await a.open(); await a.onderbrekingen(); await a.dagcasus(2); await a.wacht(1500); await b.open(); await b.onderbrekingen();
    const [pa, pb, ps] = [await a.platen(), await b.platen(), await w.serverPlaten(a)];
    w.klopt(ps && pa.length === ps.length && pb.length === ps.length && ps.length > 0, `platen telefoon ${pa.length}, laptop ${pb.length}, server ${ps && ps.length}`);
    w.klopt(+w.server.sql(`select count(*) from public.results where player_id = '${sp.id}'`) === 3, "de server kent drie dagscores");
  }],
  "slecht-internet": ["spelen terwijl de server zwijgt, een storing heeft of het antwoord kwijtraakt; alles moet later alsnog aankomen", async w => {
    const t = await w.toestel("telefoon"); await t.open(); await t.onderbrekingen(); await t.maakSpeler("Nep-Hapering");
    const sp = await t.speler(), tel = () => +w.server.sql(`select count(*) from public.results where player_id = '${sp.id}'`);
    let dag = 0;
    for (const stand of ["stil", "503", "kwijt"]){
      if (dag++) { await w.naar(1); await t.open(); await t.onderbrekingen(); }
      w.zeg("stap", `Server: ${stand}`); w.server.stand = stand; await t.dagcasus(1); await t.beeld(stand); w.server.stand = "goed";
      await t.open(); await t.wacht(2500); w.klopt(tel() === dag, `na herstel kent de server ${tel()} van ${dag} dagscores`);
    }
  }]
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href){
  const naam = args.find(a => !a.startsWith("--"));
  if (!naam){ for (const [n, [wat]] of Object.entries(SCENARIOS)) console.log(`${n.padEnd(18)}${wat}`); process.exit(0); }
  const f = /\.mjs$/.test(naam) ? (await import(pathToFileURL(path.resolve(naam)).href)).default : SCENARIOS[naam] && SCENARIOS[naam][1];
  if (!f){ console.error(`Scenario ‘${naam}’ bestaat niet`); process.exit(1); }
  const w = await wereld({ datum: optie("datum") ? optie("datum") + "T09:00:00+01:00" : undefined, db: optie("db") !== "nee" });
  try { await f(w); } catch(e){ w.zeg("mis", "gestopt: " + String(e.message || e).split("\n").slice(0, 3).join(" ")); }
  process.exit(await w.klaar() ? 1 : 0);
}
