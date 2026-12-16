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
// OEHOE: vleugels als waaier van slagpennen
let o=L('oehoe');
function veer(x,y,a,l,w){const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r),px=-s,py=c;
 const P=(t,o)=>[(x+c*l*t+px*w*o).toFixed(1),(y+s*l*t+py*w*o).toFixed(1)];
 const [x1,y1]=P(.5,1),[x2,y2]=P(.5,-1),[xt,yt]=P(1,0),[a1,b1]=P(.95,.55),[a2,b2]=P(.95,-.55);
 return `M${x} ${y}Q${x1} ${y1} ${a1} ${b1}Q${xt} ${yt} ${a2} ${b2}Q${x2} ${y2} ${x} ${y}Z`;}
function vleugel(sx,sy,dir){let d='';const hoeken=[262,248,234,220,206,192,178],lengtes=[40,48,54,56,54,48,40];
 hoeken.forEach((h,i)=>{const a=dir<0?h:180-h;d+=veer(sx,sy,a,lengtes[i],6)});return d;}
const vl=vleugel(36,52,-1), vr=vleugel(64,52,1);
const dekL='M34 40C26 38 16 42 12 52C16 58 26 60 36 58Z', dekR='M66 40C74 38 84 42 88 52C84 58 74 60 64 58Z';
const oehoe=[...o.slice(0,9),
 `<path fill="var(--av-bg)" d="${vl}${vr}${dekL}${dekR}"/>`,
 `<path fill="currentColor" fill-opacity=".5" d="${vl}${vr}"/><path fill="#3a2614" fill-opacity=".35" d="${vl}${vr}" stroke="#1f3428" stroke-opacity=".55" stroke-width=".8"/>`,
 `<path fill="currentColor" fill-opacity=".7" d="${dekL}${dekR}"/><path fill="#3a2614" fill-opacity=".2" d="${dekL}${dekR}"/>`,
 '<g stroke="#f6efdc" stroke-opacity=".45" stroke-width="1" stroke-linecap="round">'+[0,1,2,3,4,5,6].map(i=>{const h=[262,248,234,220,206,192,178][i],l=[40,48,54,56,54,48,40][i];return [.45,.7].map(t=>{const r=h*Math.PI/180,rr=(180-h)*Math.PI/180;const f=(sx,rad)=>{const x=sx+Math.cos(rad)*l*t,y=52+Math.sin(rad)*l*t,px=-Math.sin(rad)*2.6,py=Math.cos(rad)*2.6;return `<path d="M${(x-px).toFixed(1)} ${(y-py).toFixed(1)}L${(x+px).toFixed(1)} ${(y+py).toFixed(1)}"/>`};return f(36,r)+f(64,rr)}).join('')}).join('')+'</g>',
 ...o.slice(9)].join('\n');
// BOOMKIKKER: zijaanzicht, klimt tegen een rietstengel
let b=L('boomkikker');
const lijfK='M40 30C50 26 60 32 62 44C64 56 62 70 56 78C50 84 40 84 36 76C32 66 32 50 34 40C35 35 37 32 40 30Z';
const kop='M40 30C46 24 56 26 60 34C62 40 58 44 52 44C46 44 40 40 40 30Z';
const voorpoot='M52 50C58 50 62 46 66 42';
const achterpoot='M54 74C44 78 34 80 30 86C36 90 50 90 66 84';
const tenen=[[66,42],[67,38],[69,45],[66,84],[68,80],[69,88],[30,86]];
const kikker=[...b.slice(0,6),
 '<path d="M66 104C66 80 65 50 68 10" fill="none" stroke="#5f8a3e" stroke-width="4" stroke-linecap="round"/><path d="M67 104C67 80 66 50 69 10" fill="none" stroke="#9cc46a" stroke-width="1" stroke-linecap="round" stroke-opacity=".7"/>',
 '<path fill="#6f9a4a" d="M67 60C76 52 88 50 98 52C88 56 78 62 68 68Z"/><path fill="#5f8a3e" d="M66 30C58 22 48 18 36 18C46 22 56 28 66 36Z"/>',
 `<g fill="none" stroke="var(--av-bg)" stroke-linecap="round" stroke-width="6"><path d="${voorpoot}"/><path d="${achterpoot}"/></g>`,
 `<path fill="var(--av-bg)" d="${lijfK}"/>`,
 `<g fill="var(--av-bg)">${tenen.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.2"/>`).join('')}</g>`,
 `<path fill="currentColor" fill-opacity=".6" d="${lijfK}"/>`,
 `<path fill="#f3ead0" fill-opacity=".55" d="M36 56C38 66 42 76 50 80C44 80 38 78 36 72C34 66 34 60 36 56Z"/>`,
 `<path fill="#4a3a26" fill-opacity=".75" d="M40 38C46 42 52 46 56 52C58 60 58 68 56 74L54 74C55 66 55 60 53 54C50 48 45 44 39 41Z"/>`,
 `<g fill="none" stroke="currentColor" stroke-opacity=".75" stroke-linecap="round" stroke-width="3.6"><path d="${voorpoot}"/><path d="${achterpoot}"/></g>`,
 `<g fill="currentColor">${tenen.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.4"/>`).join('')}</g>`,
 `<circle cx="47" cy="34" r="6.6" fill="var(--av-bg)"/><circle cx="47" cy="34" r="6" fill="currentColor"/><circle cx="47" cy="34" r="4.6" fill="#c9962e"/><ellipse cx="47" cy="34" rx="3.2" ry="2" fill="#1f3428"/><circle cx="48.4" cy="32.6" r="1.2" fill="#fff"/>`,
 '<path d="M42 41C46 43 52 43 56 41" fill="none" stroke="#1f3428" stroke-width="1.2" stroke-linecap="round"/>',
 '<path d="M42 30C44 27 48 26 52 27" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>',
 ...b.slice(31)].join('\n');
const uit={'gewone-pad':pad,oehoe,boomkikker:kikker};
for(const [k,v] of Object.entries(uit)) fs.writeFileSync(k+'.frag',v);
fs.writeFileSync('over_pob.js','()=>{'+Object.entries(uit).map(([k,v])=>`AVATARS_N2[${JSON.stringify(k)}]=${JSON.stringify(v)};`).join('')+'}');
