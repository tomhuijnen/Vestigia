const fs=require('fs');
eval(fs.readFileSync('/home/claude/vestigia/data/avatars-niveau2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const L=a=>AVATARS_N2[a].split('\n');
// PAD: paddentrek, mannetje op de rug
let p=L('gewone-pad');
const padDier=p.slice(6,24).join('\n');
const pad=[...p.slice(0,6),
 '<g transform="translate(50 92) scale(.84) translate(-50 -92)">'+padDier+'</g>',
 '<g transform="translate(17 5) scale(.66)">'+padDier+'</g>',
 '<path d="M28 58C22 62 22 68 27 71M72 58C78 62 78 68 73 71" fill="none" stroke="var(--av-bg)" stroke-width="3.4" stroke-linecap="round"/><path d="M28 58C22 62 22 68 27 71M72 58C78 62 78 68 73 71" fill="none" stroke="currentColor" stroke-opacity=".75" stroke-width="2.2" stroke-linecap="round"/>',
 ...p.slice(24)].join('\n');
// OEHOE: dreighouding met gespreide vleugels
let o=L('oehoe');
const vl='M34 38C24 22 8 20 0 34C-4 50 0 72 8 90L18 82L20 94L28 84L31 94L38 84C34 72 32 54 34 38Z';
const vr='M66 38C76 22 92 20 100 34C104 50 100 72 92 90L82 82L80 94L72 84L69 94L62 84C66 72 68 54 66 38Z';
const oehoe=[...o.slice(0,9),
 `<path fill="var(--av-bg)" d="${vl}"/><path fill="var(--av-bg)" d="${vr}"/>`,
 `<path fill="currentColor" fill-opacity=".45" d="${vl}"/><path fill="currentColor" fill-opacity=".45" d="${vr}"/>`,
 `<path fill="#1f3428" fill-opacity=".25" d="${vl}"/><path fill="#1f3428" fill-opacity=".25" d="${vr}"/>`,
 '<path d="M6 44C14 38 24 38 32 44M4 58C14 52 24 52 31 56M6 72C14 66 24 66 32 70M94 44C86 38 76 38 68 44M96 58C86 52 76 52 69 56M94 72C86 66 76 66 68 70" fill="none" stroke="#f6efdc" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round"/>',
 '<path d="M10 50l3 1M18 48l3 1M8 64l3 1M16 62l3 1M24 61l3 1M90 50l-3 1M82 48l-3 1M92 64l-3 1M84 62l-3 1M76 61l-3 1" stroke="#1f3428" stroke-opacity=".4" stroke-width="1.2" stroke-linecap="round"/>',
 ...o.slice(9)].join('\n');
// BOOMKIKKER: grote kwaakblaas
let b=L('boomkikker');
const blaas='<path fill="var(--av-bg)" d="M50 54C60 54 67 61 67 70C67 79 60 85 50 85C40 85 33 79 33 70C33 61 40 54 50 54Z"/><path fill="url(#{id}kb)" fill-opacity=".8" d="M50 54C60 54 67 61 67 70C67 79 60 85 50 85C40 85 33 79 33 70C33 61 40 54 50 54Z"/><path d="M38 64C40 60 43 58 47 57" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M40 80C46 84 54 84 60 80" fill="none" stroke="#d8c48a" stroke-opacity=".6" stroke-width="1" stroke-linecap="round"/>';
const kikker=[...b.slice(0,27),blaas,b[29],...b.slice(30)].join('\n');
const uit={'gewone-pad':pad,oehoe,boomkikker:kikker};
for(const [k,v] of Object.entries(uit)) fs.writeFileSync(k+'.frag',v);
fs.writeFileSync('over_pob.js','()=>{'+Object.entries(uit).map(([k,v])=>`AVATARS_N2[${JSON.stringify(k)}]=${JSON.stringify(v)};`).join('')+'}');
