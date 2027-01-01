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
    toestellen, server, verslag, nu: () => nu,
    zeg: (soort, tekst) => { verslag.push({ soort, tekst }); console.log({ goed: "  ✓ ", mis: "  ✗ ", let: "  ! ", stap: "\n" }[soort] + tekst); },
    klopt: (ok, tekst) => (w.zeg(ok ? "goed" : "mis", tekst), !!ok),
    /* de klok van alle toestellen en de database vooruit */
    naar: async d => { nu = typeof d === "number" ? nu + d * DAG : Date.parse(d); if (server) server.klok(nu); for (const t of toestellen) if (t.page) await t.page.clock.setSystemTime(nu).catch(() => {}); },
    /* eigen geheugen per toestel. iphoneApp: doet zich voor als de app op het beginscherm van een iPhone */
    toestel: async (naam, { vorm = "telefoon", donker = false, iphoneApp = false, config = null } = {}) => {
      const ctx = await browser.newContext({ ...APPARATEN[vorm], colorScheme: donker ? "dark" : "light", locale: "nl-NL", timezoneId: "Europe/Amsterdam", serviceWorkers: "block", ...(iphoneApp ? { userAgent: IPHONE } : {}) });
      if (iphoneApp) await ctx.addInitScript(() => Object.defineProperty(navigator, "standalone", { get: () => true }));
      /* config: schakelaars die in de echte app nog uit staan, zoals { inloggen: true, organisatie: true } */
      /* en altijd een adres dat niet bestaat: valt een verzoek bij het sluiten buiten de route, dan gaat het nooit naar de echte database */
      await ctx.route(/\/config\.js/, r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(ROOT, "config.js"), "utf8") + `\nObject.assign(window.VESTIGIA_CONFIG, ${JSON.stringify({ supabaseUrl: "https://nep.supabase.co", ...config })});` }));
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
            const k = t.page.locator(["#eerstNieuw", ".wk-door", ".ui-volgende", ".pop:not([hidden]) button.later", "#awardPop:not([hidden]) button", "#wachtPop:not([hidden]) button", "#tweelingPop:not([hidden]) #tweelingOk", "#medPop:not([hidden]) #medPopSluit", "button:text-is('Later deze week')", "button:text-is('Later deze maand')"].join(", ")).filter({ visible: true }).first();
            if (!(await k.count())){ await t.wacht(i ? 700 : 4500); if (!(await k.count())) break; }
            const kop = await k.evaluate(e => { const p = e.closest(".overlay, .pop, [role=dialog], .sheet") || e.parentElement; const h = /^Later deze/.test(e.innerText) && !/dwaalgast/.test(p.innerText) ? { innerText: "Soortkennischeck" } : p.querySelector("h1, h2, h3") || p.querySelector("b"); return ((h || p).innerText || "").trim().split("\n")[0].slice(0, 60); }).catch(() => "?");
            if (gezien.at(-1) !== kop) gezien.push(kop);
            await k.click({ timeout: 3000 }).catch(() => {}); await t.wacht(450);
          }
          return gezien;
        },
        gok: async n => { const v = t.page.locator("#gInput"); if (!(await v.isVisible())){ const b = t.page.getByRole("button", { name: /Ik doe een gok/ }); if (await b.count()) await b.first().click(); } await v.fill(n); await v.press("Enter"); await t.wacht(500); },
        /* dagcasus spelen met zoveel missers; het verslag noemt de soort niet */
        dagcasus: async (missers = 1) => {
          if (await t.page.locator(".overlay:visible, .pop:visible, #wachtPop:visible").count()) await t.onderbrekingen();       // iets kwam pas laat in beeld
          await t.app(() => { if (VIEW !== "game") goDaily(); });      // een melding kan naar Mijn profiel leiden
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
  "wisselen": ["twee spelers op drie apparaten: koppelen, inloggen, terugwisselen, storing en uitnodigen; niets mag kwijt of door elkaar", async w => {
    const config = { inloggen: true, organisatie: true, test: true }, tel = await w.toestel("telefoon", { config }), lap = await w.toestel("laptop", { vorm: "laptop", config }), tab = await w.toestel("tablet", { config });
    const q = s => w.server.sql(s), dagen = id => q(`select coalesce(string_agg(day::text, ',' order by day), '') from public.results where player_id = '${id}'`);
    const code = async p => { const r = (await w.server.rpc("koppel_maak", { p_id: p.id, p_key: p.key }))[1]; return r.code || r; }, zelfde = (a, b) => a && b && a.join() === b.join();
    /* de app mag bij het wisselen zelf herladen; daarna staat er een andere speler */
    const wordt = async (t, id, wat) => {
      let nu = null; for (let i = 0; i < 40; i++){ await t.wacht(300); nu = await t.speler().catch(() => null); if ((nu && nu.id) === id) break; }
      await t.wacht(1500); w.klopt(nu && nu.id === id, `${t.naam}: ${wat}`);
    };
    const invoer = async (t, tekst) => { await t.app(() => { Apparaat.invoer(); }); await t.page.fill("#apIn", tekst); await t.page.click("#apGo"); await t.wacht(300);
      if (/zeker/.test(await t.app(() => ($("apMsg") || {}).innerText || "").catch(() => ""))) await t.page.click("#apGo"); };
    const klopt = async (t, p, d, wat) => {
      await t.app(() => online.haalVoortgang()).catch(() => {}); await t.wacht(1500);
      const x = await t.platen(), y = await w.serverPlaten(t);
      w.klopt(zelfde(x, y), `${wat}: toestel en server hebben dezelfde platen (${x.length} en ${y && y.length})`);
      w.klopt(dagen(p.id) === d.id, `${wat}: de server kent precies de eigen dagscores (${dagen(p.id).split(",").filter(Boolean).length})`);
    };
    const speel = async (t, p, d, n) => { await t.open(); await t.onderbrekingen(); const dag = await t.app(() => todayIndex()); await t.dagcasus(n); await t.wacht(1500); d.id = [...d.id.split(",").filter(Boolean), dag].join(","); };
    const A = { id: "" }, B = { id: "" };
    w.zeg("stap", "Speler A op de telefoon, speler B op de laptop"); 
    await tel.open(); await tel.onderbrekingen(); await tel.maakSpeler("Nep-Kwartel"); const a = await tel.speler(); await speel(tel, a, A, 1);
    await lap.open(); await lap.onderbrekingen(); await lap.maakSpeler("Nep-Patrijs"); const b = await lap.speler(); await w.naar(1); await speel(lap, b, B, 0);
    await klopt(tel, a, A, "A op de telefoon"); await klopt(lap, b, B, "B op de laptop");

    w.zeg("stap", "B komt op de telefoon van A, midden in een casus van A");
    await tel.open(); await tel.onderbrekingen(); await tel.gok(await tel.app(() => KIESBAAR.filter(s => s.id !== S.target && !isTwin(s.id))[5].n));
    const half = await tel.app(() => S.guesses.length); await invoer(tel, await code(b)); await wordt(tel, b.id, "speelt nu als B"); await klopt(tel, b, B, "B op de telefoon");
    w.klopt(dagen(a.id) === A.id, "A heeft op de server nog dezelfde dagscores");

    w.zeg("stap", "Terug naar A via Mijn profiel; de halve casus staat er nog");
    await tel.onderbrekingen(); await tel.app(() => showProfiel()); await tel.page.click("#pfTerug"); await wordt(tel, a.id, "speelt weer als A");
    await tel.onderbrekingen(); w.klopt(await tel.app(() => S.guesses.length) === half, "de halve dagcasus van A is terug"); await klopt(tel, a, A, "A terug op de telefoon");

    w.zeg("stap", "Wisselen terwijl het opslaan hapert: er mag niets veranderen");
    w.server.per.save_progress = "503"; await invoer(tel, await code(b)); await tel.wacht(9000);
    w.klopt((await tel.speler()).id === a.id, "A speelt nog; er is niet gewisseld"); w.klopt((await tel.platen()).length === A.id.split(",").length, "de platen van A staan er nog");
    w.server.per = {}; await tel.open(); await tel.onderbrekingen();

    w.zeg("stap", "A zet een e-mailadres op de telefoon en logt daarmee in op de laptop van B");
    const mailIn = async (t, open, knop) => { await t.app(open); await t.page.fill("#inMail", "kwartel@voorbeeld.nl"); await t.page.press("#inMail", "Enter"); const c = (await t.page.locator("#inTest").textContent()).match(/\d{6}/)[0]; await t.page.locator("#inCijfers").pressSequentially(c); if (knop){ await t.page.click(knop); } };
    await mailIn(tel, () => { showProfiel(); document.getElementById("pfMail").click(); }); await tel.wacht(2000);
    w.klopt(await q(`select (login_id is not null)::text from public.players where id = '${a.id}'`) === "true", "het adres hangt aan A");
    await lap.open(); await lap.onderbrekingen(); await mailIn(lap, () => Inlog.login(), "#inAls"); await wordt(lap, a.id, "speelt nu als A"); await klopt(lap, a, A, "A op de laptop");
    w.klopt(dagen(b.id) === B.id, "B heeft op de server nog dezelfde dagscores");

    w.zeg("stap", "A speelt verder op twee apparaten die allebei openstaan"); await w.naar(1); await speel(lap, a, A, 2); await klopt(tel, a, A, "telefoon, zonder herladen");

    w.zeg("stap", "Een derde apparaat zonder naam speelt eerst, en wordt dan A");
    await tab.open(); await tab.onderbrekingen(); await tab.gok(await tab.app(() => KIESBAAR.filter(s => s.id !== S.target && !isTwin(s.id))[9].n));
    await invoer(tab, await code(a)); await wordt(tab, a.id, "speelt nu als A"); await klopt(tab, a, A, "A op de tablet");

    w.zeg("stap", "B neemt op zijn laptop een uitnodiging aan en houdt alles");
    await lap.onderbrekingen(); await lap.app(() => showProfiel()); await lap.page.click("#pfTerug"); await wordt(lap, b.id, "speelt weer als B");
    const uit = q("select public.test_uitnodiging('manager')"), voor = await lap.platen(); await lap.open("?uitnodiging=" + uit); await lap.wacht(4500);
    if (!(await lap.page.locator("#ndJa").count())) await lap.onderbrekingen(); await lap.page.click("#ndJa", { timeout: 15000 }); await lap.wacht(2500);
    w.klopt((await lap.app(() => (Org.data() || {}).naam)) === "Nep-Adviesbureau", "B hoort bij de organisatie"); w.klopt(zelfde(voor, await lap.platen()), "B heeft dezelfde platen"); await klopt(lap, b, B, "B na de uitnodiging");
    w.zeg("stap", "A komt daarna op die laptop: de organisatie van B gaat niet mee"); await lap.onderbrekingen(); await invoer(lap, await code(a)); await wordt(lap, a.id, "speelt nu als A");
    w.klopt(!(await lap.app(() => Org.data())), "A hoort bij geen organisatie"); await klopt(lap, a, A, "A op de laptop");
    w.klopt(dagen(b.id) === B.id, "B heeft op de server nog dezelfde dagscores");
  }],
  "vorige-spelers": ["drie spelers na elkaar op één telefoon: uitloggen en verwijderen van elders, los spelen, vier losse apparaten en een wachtende aanvraag", async w => {
    const config = { inloggen: true, organisatie: true, test: true }, t = await w.toestel("telefoon", { config }), q = s => w.server.sql(s), K = () => [...Array(64)].map(() => "0123456789abcdef"[Math.random() * 16 | 0]).join("");
    const maak = async n => { const key = K(), r = (await w.server.rpc("register_player2", { p_name: n, p_key: key }))[1]; return { id: r.id, key, name: n }; }, los = async () => { const r = (await w.server.rpc("register_hidden", {}))[1][0]; return { id: r.id, key: r.key }; };
    const code = async p => (await w.server.rpc("koppel_maak", { p_id: p.id, p_key: p.key }))[1].code, staat = p => t.app(k => Object.values(localStorage).some(v => v.includes(k)), p.key);
    const wordt = async (id, wat) => { let nu; for (let i = 0; i < 40; i++){ await t.wacht(300); nu = await t.speler().catch(() => null); if ((nu ? nu.id : null) === id) break; } await t.wacht(1800); w.klopt((nu ? nu.id : null) === id, wat); };
    const invoer = async (c, wacht = 300) => { await t.app(() => { Apparaat.invoer(); }); await t.page.fill("#apIn", c); await t.page.click("#apGo"); await t.wacht(wacht); if (/zeker/.test(await t.app(() => ($("apMsg") || {}).innerText || "").catch(() => ""))) await t.page.click("#apGo"); };
    const rust = async () => { for (let i = 0; i < 6; i++){ await t.wacht(700); for (const k of ["#dgLater", ".ui-sluit"]) if (await t.page.locator(k).isVisible().catch(() => false)) await t.page.click(k).catch(() => {}); } };
    const dagen = id => q(`select coalesce(string_agg(day::text, ',' order by day), '') from public.results where player_id = '${id}'`);
    w.zeg("stap", "A speelt en laat een casus half liggen; daarna B, daarna C"); await t.open(); await t.onderbrekingen(); await t.maakSpeler("Nep-Kwartel"); const a = await t.speler(), b = await maak("Nep-Patrijs"), c = await maak("Nep-Fazant");
    await t.dagcasus(1); await t.wacht(1500); const dA = dagen(a.id), pA = await t.platen(); await w.naar(1); await t.open(); await t.onderbrekingen(); await t.gok(await t.app(() => KIESBAAR.filter(s => s.id !== S.target && !isTwin(s.id))[5].n)); const half = await t.app(() => S.guesses.length);
    await invoer(await code(b)); await wordt(b.id, "speelt nu als B"); await t.onderbrekingen(); await invoer(await code(c)); await wordt(c.id, "speelt nu als C");
    w.klopt(await staat(a) && await staat(b), "de sleutels van A en B staan er allebei nog");
    w.zeg("stap", "C logt elders alle andere apparaten uit"); q(`insert into public.speler_sleutels (key_hash, player_id, ingetrokken_op) select key_hash, id, now() from public.players where id = '${c.id}'; update public.players set key_hash = 'x${c.id}' where id = '${c.id}'`);
    await t.open(); await wordt(null, "C is hier uitgelogd"); await t.page.locator(".wk-kaart [data-terug]").first().waitFor({ timeout: 15000 }); w.klopt(!(await staat(c)) && await staat(a) && await staat(b), "alleen de sleutel van C is weg"); await t.beeld("uitgelogd");
    w.zeg("stap", "Terug naar A vanaf de startkaart"); await t.page.locator(".wk-kaart [data-terug]", { hasText: "Nep-Kwartel" }).click(); await wordt(a.id, "speelt weer als A"); await rust();
    w.klopt(await t.app(() => S.guesses.length) === half, "de halve dagcasus van A is terug"); w.klopt((await t.platen()).join() === pA.join() && dagen(a.id) === dA && !dagen(b.id) && !dagen(c.id), "platen en dagscores van A kloppen; B en C kregen niets");
    w.zeg("stap", "A verwijdert zijn account op dit apparaat; B kan nog terug"); await w.server.rpc("account_verwijderen", { p_id: a.id, p_key: a.key, p_naam: a.name }); await t.open(); await wordt(null, "A is hier weg"); w.klopt(!(await staat(a)) && await staat(b), "alleen de sleutel van A is weg");
    await t.page.click("#accOpnieuw", { timeout: 15000 }); await t.page.locator("#eerstNieuw").click({ timeout: 15000 }); await t.wacht(800); await t.onderbrekingen(); await t.app(() => { try { document.querySelectorAll(".uitleg").forEach(x => x.remove()); } catch(e){} });
    w.zeg("stap", "Iemand speelt zonder naam; ‘Speel weer als B’ vraagt eerst van wie dat is"); await t.dagcasus(0); await t.wacht(800); await t.app(() => { Apparaat.invoer(); }); await t.page.click("#appPop [data-terug]"); w.klopt(await t.page.locator("#vsNee").isVisible() && !dagen(b.id), "eerst de vraag, B kreeg nog niets"); await t.page.click("#vsJa"); await wordt(b.id, "speelt weer als B"); w.klopt(dagen(b.id).split(",").length === 1, "na ‘Ja’ staat die casus bij B, één keer");
    w.zeg("stap", "Vier losse apparaten naar één speler"); const l = [await los(), await los(), await los(), await los()];
    for (const x of l.slice(0, 3)) await w.server.rpc("verhuis_samenvoegen", { p_id: b.id, p_key: b.key, p_van: x.id, p_van_key: x.key });
    const v = await w.toestel("vierde", { config }); await v.open(); await v.onderbrekingen(); await v.app(x => localStorage.setItem("vestigia:sync", JSON.stringify(x)), l[3]); await v.open(); await v.onderbrekingen(); await v.dagcasus(0); await v.wacht(1500);
    await v.app(() => { Apparaat.invoer(); }); await v.page.fill("#apIn", await code(b)); await v.page.click("#apGo"); await v.wacht(1500); const m = await v.app(() => $("apMsg").innerText); w.klopt(/drie apparaten/.test(m) && /blijft gewoon staan/.test(m) && !(await v.speler()) && (await v.platen()).length === 1, "het vierde: " + m);
    await w.server.rpc("koppel_maak", { p_id: b.id, p_key: b.key }); await w.naar(31); await v.open(); await v.onderbrekingen(); await v.app(() => { Apparaat.invoer(); }); await v.page.fill("#apIn", await code(b)); await v.page.click("#apGo"); await v.wacht(3000); w.klopt((await v.speler() || {}).id === b.id && (await v.platen()).length >= 1, "een maand later kan het wel, met zijn casus");
    w.zeg("stap", "Een apparaat dat al bij B hoort, kiest geen eigen naam"); const o = await w.toestel("oud", { config }); await o.open(); await o.onderbrekingen(); await o.app(x => localStorage.setItem("vestigia:sync", JSON.stringify(x)), l[0]); await o.open(); await o.onderbrekingen(); await o.app(() => showRank()); await o.page.fill("#pName", "Nep-Eigenwijs"); await o.page.click("#pJoin"); await o.wacht(1200);
    w.klopt(!(await o.speler()) && /Nep-Patrijs/.test(await o.app(() => $("pAl").innerText)), "geen tweede naam, wel uitleg met de naam van B"); await o.beeld("naam");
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
  try { await f(w); } catch(e){ for (const t of w.toestellen) if (t.page) await t.beeld("gestopt").catch(() => {}); w.zeg("mis", "gestopt: " + String(e.message || e).split("\n").slice(0, 3).join(" ")); }
  process.exit(await w.klaar() ? 1 : 0);
}
