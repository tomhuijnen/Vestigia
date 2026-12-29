import fs from "fs";
let s = fs.readFileSync("tools/test.mjs", "utf8");
const a = "await t.app(() => Bibliotheek.open()); await t.wacht(1500);\n      t.klopt((await t.page.frameLocator";
if (!s.includes(a)) throw new Error("plek niet gevonden");
s = s.replace(a, `await t.app(() => Bibliotheek.open());
      { const t0 = Date.now(); let st; for (let i = 0; i < 60; i++){ st = await t.app(() => { const f = document.querySelector(".bieblaag iframe"); try { const d = f.contentDocument; return [d.readyState, d.URL.slice(-40), d.body ? d.body.innerText.length : -1, d.scripts.length].join(" "); } catch(e){ return "x " + e.message; } }); if (/^complete/.test(st) && +st.split(" ")[2] > 20) break; await new Promise(k => setTimeout(k, 500)); }
        console.log("BIEB " + (Date.now() - t0) + " ms: " + st); }
      t.klopt((await t.page.frameLocator`);
fs.writeFileSync("tools/test.mjs", s);
