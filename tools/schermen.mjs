/* Vestigia – vaste schermafbeeldingen: telefoon en laptop, licht en donker, vier tegelijk op één plaat.
   Gebruik:  node tools/schermen.mjs                            alle schermen
             node tools/schermen.mjs ranglijst,profiel          alleen deze
             node tools/schermen.mjs --tegen=origin/main        maakt ze ook van die versie en bewaart alleen wat anders is (voor en na)
   Uitvoer: test-uit/schermen/. De casus op de beelden is altijd dezelfde vaste soort, nooit de echte dagcasus.
   Onder de 300 beeldpunten verschil? Kijk zelf: soms kwam alleen een antwoord van de server net iets later binnen.
   Met Vestigia-database ernaast staan er nepspelers in de ranglijst; zonder blijft die leeg. */
import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { ROOT } from "./laad.mjs";
import { playwright, webserver, APPARATEN, buitenBeeld } from "./browser-hulp.mjs";
import { nepserver, dbRepo } from "./nepserver.mjs";

const args = process.argv.slice(2), tegen = (args.find(a => a.startsWith("--tegen=")) || "").slice(8), UIT = path.join(ROOT, "test-uit/schermen");
const casus = klaar => p => p.evaluate(klaar => { S = newGame("daily", false, "das", 0, todayIndex()); S.guesses = klaar ? ["vos", "das"] : ["vos"]; S.revealed = 2; S.status = klaar ? "won" : "playing"; setView("game"); render(); scrollTo(0, 0); }, klaar);
const kijk = v => p => p.evaluate(v => { setView(v); scrollTo(0, 0); }, v), menu = id => p => p.evaluate(id => document.getElementById(id).click(), id);
const SCHERMEN = { casus: casus(false), uitslag: async p => { await casus(true)(p); await p.evaluate(() => scrollTo(0, document.getElementById("resultCard").getBoundingClientRect().top + scrollY - 70)); }, vestiarium: kijk("dex"), ranglijst: p => p.evaluate(() => document.querySelector('#tabbar [data-tab="rank"]').click()),
  speelkring: p => p.evaluate(() => document.querySelector('#tabbar [data-tab="spelen"]').click()), profiel: kijk("profiel"), shop: kijk("shop"), statistieken: menu("menuStats"), leagues: menu("menuLeague"),
  menu: p => p.evaluate(() => document.getElementById("menuBtn").click()) };
const LANG = new Set(["uitslag", "profiel", "vestiarium", "statistieken"]);          // op de telefoon verder naar beneden kijken
const kies = (args.find(a => !a.startsWith("--")) || Object.keys(SCHERMEN).join(",")).split(",");
for (const k of kies) if (!SCHERMEN[k]){ console.error(`Scherm ‘${k}’ bestaat niet. Kies uit: ${Object.keys(SCHERMEN).join(", ")}`); process.exit(1); }

/* gisteravond: tot en met die dag hebben de nepspelers gespeeld, dus ook op maandag staat er iemand in de ranglijst */
const { chromium } = playwright(), browser = await chromium.launch(), nu = new Date(new Date().setHours(20, 0, 0, 0) - 864e5).getTime(), let_op = [];
const db = dbRepo() ? await nepserver(nu).catch(e => (let_op.push("database niet gelukt: " + e.message.split("\n")[0]), null)) : null;
const speler = db && { id: db.sql("select id from public.players where name = 'Nep-Merel'"), key: "nep-merel", name: "Nep-Merel" };
async function maak(map){
  const web = await webserver(map), uit = {};
  for (const [vorm, thema] of [["telefoon", "licht"], ["telefoon", "donker"], ["laptop", "licht"], ["laptop", "donker"]]){
    const ctx = await browser.newContext({ ...APPARATEN[vorm], deviceScaleFactor: 1, colorScheme: thema === "donker" ? "dark" : "light", locale: "nl-NL", timezoneId: "Europe/Amsterdam", serviceWorkers: "block", reducedMotion: "reduce" });
    await ctx.route(/supabase\.co/, r => db ? db.route(r) : r.abort("internetdisconnected"));
    await ctx.addInitScript(([speler]) => {
      for (const k of ["vestigia:tutorial", "vestigia:nav-b", "vestigia:welcomeLater", "vestigia:welcomeLater:app", "vestigia:eerstegok", "vestigia:nieuw:vesti", "vestigia:codeBewaard"]) localStorage.setItem(k, "1");
      if (speler) localStorage.setItem("vestigia:player", JSON.stringify(speler));
    }, [speler]);
    /* eerst een keer droog: bij het eerste openen schrijft de server beloningen bij, en dan verschilt het saldo per beeld */
    for (const [k, droog] of [kies[0], ...kies].map((k, i) => [k, i === 0])){
      const p = await ctx.newPage(); if (vorm === "telefoon" && LANG.has(k)) await p.setViewportSize({ width: 390, height: 1700 }); await p.clock.install({ time: nu });
      p.on("pageerror", e => let_op.push(`${k}, ${vorm}: JavaScript-fout: ${e.message}`));
      await p.goto(web.adres + "/?uiterlijk=nieuw", { waitUntil: "load" }); await p.waitForTimeout(1200);
      await p.evaluate(() => { if (typeof store !== "undefined"){ const st = store.get(); st.dex = {}; TARGETS.slice(0, 78).forEach((t, i) => st.dex[t.id] = { w: 1 + i % 8, seen: 1, f: "2026-12-01", b: 1, ks: [0] }); store.set(st); } });
      await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1500);
      await p.addStyleTag({ content: ".pop, #awardPop, #toast, .toast { display: none !important } *, *::before, *::after { animation-duration: 0s !important; animation-delay: 0s !important; transition: none !important; caret-color: transparent !important }" });
      try { await SCHERMEN[k](p); } catch(e){ let_op.push(`${k}, ${vorm}: ${e.message.split("\n")[0]}`); }
      await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1200);
      /* wachten tot het beeld stilstaat: twee keer achter elkaar hetzelfde */
      let beeld = await p.screenshot(); for (let i = 0; i < 6; i++){ await p.waitForTimeout(400); const b = await p.screenshot(); if (b.equals(beeld)) break; beeld = b; }
      if (droog){ await p.close(); continue; }
      if (map === ROOT) for (const x of await buitenBeeld(p)) let_op.push(`${k}, ${vorm} ${thema}: ${x}`);
      (uit[k] ||= []).push({ naam: `${vorm}, ${thema}`, b: beeld.toString("base64"), vorm }); await p.close();
    }
    await ctx.close();
  }
  web.stop(); return uit;
}
/* hoeveel beeldpunten zijn duidelijk anders? Chrome tekent randen soms net iets anders; dat telt niet */
let meet = null;
async function anders(a, b){
  if (a === b) return 0;
  meet ||= await browser.newPage();
  return meet.evaluate(async ([a, b]) => {
    const lees = async x => { const i = new Image(); i.src = "data:image/png;base64," + x; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), g = c.getContext("2d"); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
    const [p, q] = [await lees(a), await lees(b)]; if (p.width !== q.width || p.height !== q.height) return 1e9;
    let n = 0; for (let i = 0; i < p.data.length; i += 4) if (Math.abs(p.data[i] - q.data[i]) + Math.abs(p.data[i + 1] - q.data[i + 1]) + Math.abs(p.data[i + 2] - q.data[i + 2]) > 90) n++; return n;
  }, [a, b]);
}
async function plaat(naam, rijen){
  const p = await browser.newPage({ viewport: { width: 1500, height: 200 }, deviceScaleFactor: 1 });
  await p.setContent(`<body style="margin:0;padding:16px;background:#8a8f8a;font:600 17px sans-serif">${rijen.map(([kop, b]) => `<h2 style="margin:4px 0 8px">${kop}</h2><div style="display:flex;gap:14px;align-items:flex-start;margin-bottom:14px">${b.map(x => `<figure style="margin:0"><img style="display:block;height:${rijen.length > 1 ? 520 : 640}px" src="data:image/png;base64,${x.b}"><figcaption>${x.naam}</figcaption></figure>`).join("")}</div>`).join("")}</body>`);
  await p.waitForTimeout(200); const f = path.join(UIT, naam + ".png"), m = await p.evaluate(() => [document.body.scrollWidth, document.body.scrollHeight]);
  await p.setViewportSize({ width: Math.max(1500, m[0]), height: m[1] }); await p.screenshot({ path: f }); await p.close(); console.log("  " + path.relative(ROOT, f));
}
fs.rmSync(UIT, { recursive: true, force: true }); fs.mkdirSync(UIT, { recursive: true });
const na = await maak(ROOT);
if (tegen){
  const oud = fs.mkdtempSync(path.join(os.tmpdir(), "vestigia-")); fs.writeFileSync(oud + ".tar", execFileSync("git", ["-C", ROOT, "archive", tegen], { maxBuffer: 1 << 29 })); execFileSync("tar", ["-xf", oud + ".tar", "-C", oud]);
  const voor = await maak(oud); fs.rmSync(oud, { recursive: true, force: true }); fs.rmSync(oud + ".tar");
  for (const k of kies){ const tel = []; for (let i = 0; i < na[k].length; i++) tel.push(await anders(na[k][i].b, voor[k][i].b)); const an = tel.map((n, i) => n > 25 ? i : null).filter(i => i !== null); if (!an.length){ console.log(`  ${k}: geen verschil`); continue; } console.log(`  ${k}: ${an.map(i => `${na[k][i].naam} (${tel[i]} beeldpunten)`).join(", ")}`); await plaat(k, [["Voor", an.map(i => voor[k][i])], ["Na", an.map(i => na[k][i])]]); }
} else for (const k of kies) await plaat(k, [[k, na[k]]]);
await browser.close();
for (const l of new Set(let_op)) console.log("  ! " + l);
