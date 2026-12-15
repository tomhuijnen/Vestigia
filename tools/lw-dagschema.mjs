/* Leerwinstjaar (update 176): schrijft het vaste dagschema als SQL voor de tabel lw_dagschema in de database.
   Alleen de vaste dagen uit data/dagschema.js (die verschuiven niet als er soorten bijkomen). Bestaande rijen blijven staan
   (on conflict do nothing): wordt het schema ooit verlengd, draai dit dan opnieuw en zet de nieuwe dagen in de database.
   Wordt een TOEKOMSTIGE dag in data/dagschema.js toch veranderd, dan moet de rij in lw_dagschema mee (en een regel in het
   wijzigingslog van het meetjaar); dat doet dit script bewust niet vanzelf.
   Gebruik:  node tools/lw-dagschema.mjs > ../Vestigia-database/wijzigingen/NNN-….sql-deel */
import { laad } from "./laad.mjs";

const V = laad();
if (V.DAILY_FIXED < V.DAGSCHEMA.length){ console.error("Het dagschema bevat een onbekende soort of casus (node tools/controle.mjs)."); process.exit(1); }
const rijen = [];
/* vanaf dag 1 = za 7 november 2026: de eerste dag waarop gespeeld is (analyseplan: ‘voorperiode vanaf 7 nov’) */
for (let d = 1; d < V.DAILY_FIXED; d++){
  const x = V.daily(d), datum = new Date(V.START + d * V.DAY).toISOString().slice(0, 10);
  rijen.push(`  ('${datum}', ${d}, '${x.id}', ${x.k + 1})`);
}
console.log(`-- dagschema dag 1 t/m ${V.DAILY_FIXED - 1}, gegenereerd met tools/lw-dagschema.mjs
insert into public.lw_dagschema (datum, dag, soort_id, casus_no) values
${rijen.join(",\n")}
on conflict (datum) do nothing;`);
