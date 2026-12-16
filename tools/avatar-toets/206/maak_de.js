const fs=require('fs');
eval(fs.readFileSync('/home/claude/vestigia/data/avatars-niveau2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
// DAS: in de burcht kijken
let d=AVATARS_N2.das.split('\n');
const dasDier=d.slice(11,27).join('\n');
const dasNieuw=[...d.slice(0,7),
 '<path fill="#4a3424" fill-opacity=".5" d="M-4 104C-2 76 20 56 50 54C80 56 102 76 104 104Z"/>',
 '<path fill="#0b0704" fill-opacity=".88" d="M15 104C15 68 31 50 50 50C69 50 85 68 85 104Z"/>',
 '<path d="M17 80C19 64 32 52 50 52C68 52 81 64 83 80" fill="none" stroke="#7a5a3c" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>',
 d[8],d[9],d[10],
 '<g transform="translate(50 99) scale(.74) translate(-50 -99)">'+dasDier+'</g>',
 '<path fill="#6b4a2e" d="M-4 104C6 94 24 90 50 92C76 90 94 94 104 104Z"/>',
 '<path d="M8 98C20 93 36 91 50 92.5C64 91 80 93 92 98" fill="none" stroke="#a07a52" stroke-width="1.4" stroke-linecap="round"/>',
 '<g fill="#17171a"><ellipse cx="38" cy="92" rx="6" ry="3.6"/><ellipse cx="62" cy="92" rx="6" ry="3.6"/></g><path d="M34 90.6L33 93.6M37 90L36.4 93.6M40 90L39.8 93.6M43 90.6L43.2 93.4M66 90.6L67 93.6M63 90L63.6 93.6M60 90L60.2 93.6M57 90.6L56.8 93.4" stroke="#f3f1ea" stroke-width=".9" stroke-linecap="round"/>',
 ...d.slice(27)].join('\n');
// EGEL: moeder met twee jongen
let e=AVATARS_N2.egel.split('\n');
const lijf=[8,9,10,11,12,13,14,16,17].map(i=>e[i]).join('\n');
const moeder=[8,9,10,11,12,13,14,15,16,17].map(i=>e[i]).join('\n');
const egelNieuw=[...e.slice(0,6),e[7],
 '<g transform="translate(98 77) scale(.7) translate(-98 -77)">'+moeder+'</g>',
 e[18],
 '<g transform="translate(17 55) scale(.27)">'+lijf+'</g>',
 '<g transform="translate(2 59) scale(.33)">'+lijf+'</g>',
 ...e.slice(19)].join('\n');
fs.writeFileSync('das.frag',dasNieuw);fs.writeFileSync('egel.frag',egelNieuw);
fs.writeFileSync('over_de.js','()=>{AVATARS_N2.das='+JSON.stringify(dasNieuw)+';AVATARS_N2.egel='+JSON.stringify(egelNieuw)+'}');
