const fs=require('fs');
eval(fs.readFileSync('/home/claude/vestigia/data/avatars-niveau2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
eval(fs.readFileSync('/home/claude/vestigia/data/avatars.js','utf8').replace('const AVATARS','global.AVATARS'));
// --- origineel (vóór 206) uit git voor pad/oehoe/boomkikker
const orig=JSON.parse(fs.readFileSync('orig_pob.json','utf8'));
const L=a=>orig[a].split('\n');
// PAD
let p=L('gewone-pad');
const padDier=p.slice(6,24).join('\n');
const lijf="M14 70C14 52 30 42 50 42C70 42 86 52 86 70C86 80 70 84 50 84C30 84 14 80 14 70Z";
const pad=[...p.slice(0,6),
 '<g transform="translate(50 92) scale(.84) translate(-50 -92)">'+padDier+`<path fill="#1f3428" fill-opacity=".32" d="${lijf}"/><circle cx="35" cy="42" r="8.5" fill="#1f3428" fill-opacity=".25"/><circle cx="65" cy="42" r="8.5" fill="#1f3428" fill-opacity=".25"/></g>`,
 '<g transform="translate(17 5) scale(.66)">'+padDier+'</g>',
 '<path d="M28 58C22 62 22 68 27 71M72 58C78 62 78 68 73 71" fill="none" stroke="var(--av-bg)" stroke-width="3.4" stroke-linecap="round"/><path d="M28 58C22 62 22 68 27 71M72 58C78 62 78 68 73 71" fill="none" stroke="currentColor" stroke-opacity=".75" stroke-width="2.2" stroke-linecap="round"/>',
 ...p.slice(24)].join('\n');
// OEHOE: in vlucht voor de maan
let o=L('oehoe');
const kopEnLijf=o.slice(9,21).join('\n');const W=x=>'<g transform="translate(0 42) scale(1 1.28) translate(0 -42)">'+x+'</g>';
// linkervleugel: ronde voorrand omhoog naar de punt, achterrand met losse handpennen
const VL='M40 50C30 40 16 36 4 40C0 42 -2 46 0 48L6 50L2 54L9 55L5 60L13 60L10 66L18 64L17 71L25 68L26 74L33 69L36 74L42 66Z';
const VR=VL.replace(/(-?\d+(\.\d+)?) (-?\d+(\.\d+)?)/g,(m,x,_,y)=>`${100-x} ${y}`).replace(/L(-?\d+(\.\d+)?) /g,(m,x)=>m);
const vr=VL.replace(/([MLC ])(-?\d+(?:\.\d+)?)(?= -?\d)/g,(m,p,x)=>p+(100-parseFloat(x)));
const strepen='M8 46C16 44 26 45 36 50M10 52C20 50 30 52 38 57M14 58C22 57 30 59 38 63M92 46C84 44 74 45 64 50M90 52C80 50 70 52 62 57M86 58C78 57 70 59 62 63';
const vlek='M30 44C26 46 24 50 26 54M70 44C74 46 76 50 74 54';
const oehoe=[...o.slice(0,7),
 W(`<path fill="var(--av-bg)" d="${VL}${vr}"/>`),
 W(`<path fill="currentColor" fill-opacity=".62" d="${VL}${vr}"/><path fill="#4a3220" fill-opacity=".38" d="${VL}${vr}"/>`),
 W(`<path d="${strepen}" fill="none" stroke="#1f1408" stroke-opacity=".45" stroke-width="1.3" stroke-linecap="round"/>`),
 W(`<path d="M6 44C14 40 26 41 38 48M94 44C86 40 74 41 62 48" fill="none" stroke="#f6efdc" stroke-opacity=".45" stroke-width="1.2" stroke-linecap="round"/>`),
 '<g transform="translate(50 56) scale(.62) translate(-50 -56)">'+kopEnLijf+'</g>',
 '<g fill="none" stroke="#2a1a10" stroke-width="1.6" stroke-linecap="round"><path d="M45 82L44 88M44 88L41 90M44 88L45 91M55 82L56 88M56 88L59 90M56 88L55 91"/></g>',
 '<path fill="currentColor" fill-opacity=".5" d="M44 80L50 90L56 80Z"/>',
 ...o.slice(21)].join('\n');
// BOOMKIKKER: zijaanzicht, klimt tegen een rietstengel
let b=L('boomkikker');
const lijfK='M36 36C44 26 62 30 65 46C68 62 63 76 54 80C44 84 32 80 30 68C28 56 30 44 36 36Z';
const dij='M52 70C46 72 38 76 34 84C38 88 46 86 52 80Z';
const scheen='M36 84C42 90 52 90 58 86';
const voet='M58 86L66 84';
const arm='M52 52C58 54 62 50 66 44';
const tenen=[[66,44],[67.5,40],[69,47],[66,84],[68,80],[69,88]];
const kikker=[...b.slice(0,6),
 '<path d="M66 104C66 80 65 50 68 10" fill="none" stroke="#5f8a3e" stroke-width="4" stroke-linecap="round"/><path d="M67 104C67 80 66 50 69 10" fill="none" stroke="#9cc46a" stroke-width="1" stroke-linecap="round" stroke-opacity=".7"/>',
 '<path fill="#6f9a4a" d="M67 60C76 52 88 50 98 52C88 56 78 62 68 68Z"/><path fill="#5f8a3e" d="M66 30C58 22 48 18 36 18C46 22 56 28 66 36Z"/>',
 `<g fill="none" stroke="var(--av-bg)" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="9" d="${scheen}"/><path stroke-width="6" d="${voet}"/><path stroke-width="8" d="${arm}"/></g>`,
 `<path fill="var(--av-bg)" d="${lijfK}${dij}"/><circle cx="46" cy="34" r="8.6" fill="var(--av-bg)"/>`,
 `<g fill="var(--av-bg)">${tenen.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.6"/>`).join('')}</g>`,
 `<g fill="none" stroke="currentColor" stroke-opacity=".7" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="6.4" d="${scheen}"/><path stroke-width="3.6" d="${voet}"/><path stroke-width="5.4" d="${arm}"/></g>`,
 `<path fill="currentColor" fill-opacity=".62" d="${lijfK}"/>`,
 `<path fill="currentColor" fill-opacity=".72" d="${dij}"/><path fill="#1f3428" fill-opacity=".18" d="${dij}"/>`,
 `<path fill="#f3ead0" fill-opacity=".5" d="M35 58C36 68 40 76 48 80C40 81 35 76 34 70C33 66 34 62 35 58Z"/>`,
 `<path fill="#4a3a26" fill-opacity=".7" d="M39 40C46 42 54 46 58 54C60 60 59 66 57 70L55 70C56 64 55 59 53 55C50 49 45 46 38 44Z"/>`,
 `<g fill="currentColor">${tenen.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.8"/>`).join('')}</g>`,
 `<circle cx="46" cy="34" r="7.6" fill="currentColor"/><circle cx="46" cy="34" r="5.6" fill="#c9962e"/><ellipse cx="46" cy="34" rx="3.8" ry="2.3" fill="#1f3428"/><circle cx="47.8" cy="32.4" r="1.4" fill="#fff"/>`,
 '<path d="M38 44C44 47 52 47 59 44" fill="none" stroke="#1f3428" stroke-width="1.3" stroke-linecap="round"/>',
 '<path d="M40 31C42 28 46 27 50 28" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>',
 ...b.slice(31)].join('\n');
const uit={'gewone-pad':pad,oehoe,boomkikker:kikker};
for(const [k,v] of Object.entries(uit)) fs.writeFileSync(k+'.frag',v);
fs.writeFileSync('over_pob.js','()=>{'+Object.entries(uit).map(([k,v])=>`AVATARS_N2[${JSON.stringify(k)}]=${JSON.stringify(v)};`).join('')+'}');
