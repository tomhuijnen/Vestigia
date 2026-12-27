import http from "http"; import fs from "fs"; import path from "path"; import { createRequire } from "module";
const require = createRequire(import.meta.url), { chromium, webkit, devices } = require((process.env.NPM_GLOBAL || "/opt/npm-tools/node_modules") + "/playwright"), WK = process.env.MOTOR === "webkit";
const ROOT = process.cwd(), UIT = process.env.UIT || "/home/claude/uit/wk"; fs.mkdirSync(UIT, { recursive:true });
const MIME = { ".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".webmanifest":"application/manifest+json",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2" };
export const srv = await new Promise(k => { const s = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url,"http://x").pathname); if (p.endsWith("/")) p += "index.html";
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e){ r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[path.extname(p)] || "application/octet-stream" }); r.end(b); }); }).listen(0, "127.0.0.1", () => k(s)); });
export const base = `http://127.0.0.1:${srv.address().port}/`;
export const browser = await (WK ? webkit : chromium).launch();
const ID = "00000000-0000-4000-8000-000000000001", IK = "Testspeler";
const W = { jaar:2026, samen:{ jaar:2026, casussen:2391, spelers:31, dagcasussen:528, top_dag:[{naam:"Das",n:56,plek:1},{naam:IK,n:50,plek:2},{naam:"Egel",n:48,plek:3}], top_reeks:[{naam:"Das",n:56,plek:1}], top_platen:[{naam:"Egel",n:131,plek:1}], lastig:{dag:23,soort:"kortsnavelboomkruiper",pct:18,spelers:14}, verward:[], plaat_bezit:{} },
  ik:{ genoeg:true, casussen:214, gewonnen:171, expert:40, dagen:49, reeks:21, per_spel:{dagcasus:52,oefenen:150,spelersduel:12}, favoriet:{soort:"das",n:34,goed:21}, verward:[{a:"boomkruiper",b:"kortsnavelboomkruiper",n:5}], beste:{dag:12,soort:"ree",expert:true,pogingen:1,waarnemingen:1,punten:7}, platen:60, platen_nieuw:60, zeldzaamst:{soort:"boommarter",spelers:3}, spelers:31, meer_dan_pct:80 } };
const rij = [["Das",31],[IK,28],["Egel",22],["Bever",12]].map(([name,points]) => ({ name, points, won:6, played:7, streak:3 }));
const PR = [{ id:"dagen", label:"Dagcasussen gedetermineerd", brons:25, zilver:100, goud:365, goud_titel:"Veldveteraan", waarde:50, niveau:1 }, { id:"reeks", label:"Dagen op rij", brons:7, zilver:30, goud:100, goud_titel:"Trouw", waarde:21, niveau:1 }];
const ML = [{ id:"podium_1", label:"Op het podium", uitleg:"Eindig een week in de top 3", drempel:1, waarde:1, behaald:true, eikels:50, titel:null }, { id:"podium_5", label:"Vaste gast", uitleg:"Eindig 5 weken in de top 3", drempel:5, waarde:4, behaald:false, eikels:50, titel:null }];
export const antwoord = { wrapped:W, leaderboard_range:rij, leaderboard_day:[], wallet:{ saldo:420, verdiend:900, uitgegeven:480 }, my_items:[], shop:[], my_prestaties:PR, my_mijlpalen:ML, prestatie_meta:[],
  player_profiles:[{ name:IK, avatar:"das", subtitle:null, frame:null, color:"groen", level:23, pct:40, niveau:1 }], xp_status:{ actief:true, xp:5000, level:23, in_level:40, stap:100, events:[], tokens:1, tokens_vervallen:0 },
  weekprijzen:{1:50,2:35,3:25,top10:10}, maandprijzen:{1:150,2:100,3:75,top10:30}, my_leagues:[], duel_lijst:[], maanddoelen:[], get_progress:null, save_progress:null, submit_games:null, submit_result:null, mijn_verzoeken:[], vals_status:null, lw_check_status:null, dwaalgast_status:null, xp_boost:null, player_name:IK };
export const VET = nieuw => { // bestaande speler, elke dag gespeeld t/m 30 december
  const st = store.get(); st.log = []; st.dex = {}; st.daily = st.daily || {};
  const ids = TARGETS.map(t => t.id);
  for (let i = 5; i <= 54; i++){ const t = Date.parse("2026-11-06T12:00:00+01:00") + i * 864e5; const s = daily(i).id; st.log.push({ t, m:"daily", d:i, s, k:0, x:false, w:true, p:1, c:2, up:1 }); st.dex[s] = { w:1, seen:1, ks:[0] }; }
  ids.slice(0, 40).forEach((s, i) => { st.log.push({ t: Date.parse("2026-12-10T12:00:00+01:00") + i * 6e4, m:"free", d:null, s, k:0, x:false, w:true, p:1, c:1, up:1 }); st.dex[s] = { w:2, seen:2, ks:[0,1] }; });
  st.log.sort((a, b) => a.t - b.t); store.set(st);
  for (const k of ["tutorial","nav-b","welcomeLater","welcomeLater:app","eerstegok","tweelingUitleg","wissel-n"]) localStorage.setItem("vestigia:" + k, "1"); localStorage.setItem("vestigia:xpLevelGezien", "23");
  const src = nieuw.alle; for (const id of src) if (!(nieuw.open || []).includes(id)) localStorage.setItem("vestigia:nieuw:" + id, "1");
};
export const NW = [...fs.readFileSync(ROOT + "/js/nieuw.js", "utf8").split("const VANAF = {")[1].split("};")[0].matchAll(/^\s*([a-z0-9]+):/gmi)].map(m => m[1]).filter(k => !["vitrine"].includes(k)).concat(["dexweergave"]);
export async function pagina({ tijd, opslag, thema = "light", apparaat = process.env.APP || "app", geef = {}, online = true, naam }){
  const maat = { app:[393,852], safari:[393,659], klein:[375,548] }[apparaat];   // app op het beginscherm, Safari met balken, iPhone SE in Safari
  const vp = maat ? { viewport:{ width:maat[0], height:maat[1] }, isMobile:true, hasTouch:true, deviceScaleFactor:1.5, userAgent:devices["iPhone 15"].userAgent } : { viewport:{width:1366,height:850} };
  const ctx = await browser.newContext({ ...vp, colorScheme:thema, locale:"nl-NL", timezoneId:"Europe/Amsterdam", serviceWorkers:"block", storageState: opslag || undefined });
  const fouten = [], gevraagd = new Set(), A = { ...antwoord, ...geef };
  await ctx.route(/supabase\.co/, r => { const fn = r.request().url().split("/rpc/")[1]; const H = { "access-control-allow-origin":"*", "access-control-allow-headers":"*" };
    if (r.request().method() === "OPTIONS") return r.fulfill({ status:204, headers:H }); if (!online) return r.abort("internetdisconnected");
    gevraagd.add(fn); if (!(fn in A)) return r.fulfill({ status:404, headers:H, contentType:"application/json", body:"{}" });
    const v = typeof A[fn] === "function" ? A[fn](r.request().postDataJSON()) : A[fn]; return r.fulfill({ status:200, headers:H, contentType:"application/json", body:JSON.stringify(v) }); });
  if (apparaat === "app") await ctx.addInitScript(() => { try { Object.defineProperty(navigator, "standalone", { get:() => true }); } catch(e){} });
  const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  p.on("pageerror", e => fouten.push("JS: " + e.message + " " + (e.stack || "").split("\n")[1])); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) fouten.push("Console: " + m.text()); });
  await p.clock.install({ time:new Date(tijd) });
  return { ctx, p, fouten, gevraagd, naam, foto: async n => { await p.screenshot({ path:`${UIT}/${naam}-${n}.png` });
    const m = await p.evaluate(() => { const uit = []; const W = innerWidth, breed = document.documentElement.scrollWidth - W; if (breed > 0) uit.push("pagina " + breed + " px te breed");
      for (const e of document.querySelectorAll(".overlay:not([hidden]) .btn, .uitleg .btn, #wrapped:not([hidden]) .btn, .nw-blokje button")){ const r = e.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1 || r.bottom > innerHeight + 1)) uit.push("knop buiten beeld: " + e.textContent.trim().slice(0, 30) + " onderkant " + Math.round(r.bottom) + "/" + innerHeight); }
      return uit; }).catch(() => []); if (m.length) console.log("   MAAT " + naam + "-" + n + ": " + m.join("; ")); }, opslag: () => ctx.storageState() };
}
export const open = p => p.evaluate(() => { const v = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return !e.hidden && r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  const out = [...document.querySelectorAll("#wrapped,#soortencheck,.overlay,.uitleg,#speelKring,#opening,.nw-blokje")].filter(v).map(e => { const h = e.querySelector("h2,.wr-titel,.wr-kop"); return (e.id || e.className) + ": " + ((h && h.textContent) || e.textContent).trim().replace(/\s+/g, " ").slice(0, 70); });
  const t = document.getElementById("toast"); if (t && v(t) && t.textContent.trim()) out.push("toast: " + t.textContent.trim().slice(0, 90)); return out; });
// loopt alle pop-ups af zoals een speler die overal op de hoofdknop tikt
export async function loop(s, dag, sec = 16){
  const regels = []; let vorig = "", stil = 0, nr = 0;
  while (stil < sec * 2.5 && nr < 60){
    const nu = await open(s.p).catch(() => ["(herlaadt)"]), k = nu.join(" || ");
    if (k !== vorig){ vorig = k; if (nu.length){ regels.push(k); if (!nu[0].startsWith("opening")){ await s.p.waitForTimeout(500); await s.foto(`${dag}-p${String(++nr).padStart(2,"0")}`); } } stil = 0; }
    const knop = await s.p.evaluate(() => { const v = e => e && !e.disabled && e.getBoundingClientRect().width > 0;
      const w = document.querySelector("#wrapped:not([hidden])"); if (w){ const b = [w.querySelector("#wrUitpakken"), w.querySelector("#wrKlaar"), w.querySelector(".wr-tik.verder")].find(v); if (b){ b.click(); return b.id || b.className; } return null; }
      const wk = [...document.querySelectorAll(".uitleg.welkom button, .uitleg button")].find(b => v(b) && /nieuw/i.test(b.textContent)); if (wk){ wk.click(); return "ik ben nieuw"; } const aw = [...document.querySelectorAll("#awardPop:not([hidden]) button, #dwaalPop:not([hidden]) .dg-later, #duelPop:not([hidden]) #duLater")].filter(v).pop(); if (aw){ aw.click(); return "sluit " + aw.textContent.trim(); }
      const b = [...document.querySelectorAll("#viOk,#lvVerder,#nwVolg,.nw-volg,.pop:not([hidden]) .btn,.uitleg .btn,.overlay:not([hidden]) button.later")].find(v); if (b){ b.click(); return b.id || b.textContent.trim(); } return null; }).catch(() => null);
    if (knop) stil = 0; else stil++;
    await s.p.waitForTimeout(400);
  }
  return regels;
}
export const SPELER = { id:ID, key:"x", name:IK };
