// Update 151: voegt tekenbestanden (const AVATARS_N2 = {...}) samen tot data/avatars-niveau2.js.
// Gebruik: node tools/n2-samenvoegen.js deel1.js deel2.js ...  (bestaande tekeningen in data/avatars-niveau2.js blijven staan)
"use strict";
const fs = require("fs"), vm = require("vm"), path = require("path");
const doel = path.join(__dirname, "..", "data", "avatars-niveau2.js");
const lees = f => { const c = {}; vm.runInNewContext(fs.readFileSync(f, "utf8") + ";this.A=AVATARS_N2", c); return c.A; };
const alles = fs.existsSync(doel) ? lees(doel) : {};
for (const f of process.argv.slice(2)) Object.assign(alles, lees(f));
const keys = Object.keys(alles).sort();
const out = "/* Vestigia – avatar niveau 2 (update 151). Tekeningen goedgekeurd 7 dec 2026. Zelfde formaat als data/avatars.js; {id} wordt per tekening vervangen. */\n\"use strict\";\nconst AVATARS_N2 = {\n" +
  keys.map(k => " " + JSON.stringify(k) + ": " + JSON.stringify(alles[k])).join(",\n") + "\n};\n";
fs.writeFileSync(doel, out);
console.log(keys.length + " tekeningen in data/avatars-niveau2.js");
