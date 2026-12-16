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
// OEHOE: in vlucht voor de maan, uilenvleugels
let o=L('oehoe');
const kopEnLijf=o.slice(9,21).join('\n');
function veer(x,y,a,l,w){const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r),px=-s,py=c;
 const P=(t,o)=>[(x+c*l*t+px*w*o).toFixed(1),(y+s*l*t+py*w*o).toFixed(1)];
 const [x1,y1]=P(.55,1),[x2,y2]=P(.55,-1),[xt,yt]=P(1.02,0),[a1,b1]=P(.92,.7),[a2,b2]=P(.92,-.7);
 return `M${x} ${y}Q${x1} ${y1} ${a1} ${b1}Q${xt} ${yt} ${a2} ${b2}Q${x2} ${y2} ${x} ${y}Z`;}
const rij=(hoeken,l,w)=>hoeken.map(h=>veer(42,50,h,l,w)).join('');
const R3=rij([146,156,166,176,186,196,204],40,5.4), R2=rij([144,154,164,174,184,194],29,6), R1=rij([150,162,174,186,198],17,6.4);
const laag=(d,op)=>`<path fill="var(--av-bg)" d="${d}"/><path fill="currentColor" fill-opacity="${op}" d="${d}" stroke="#1f3428" stroke-opacity=".28" stroke-width=".8"/>`;
const strepen=(hoeken,l,t0,t1)=>hoeken.map(h=>{const r=h*Math.PI/180,c=Math.cos(r),s=Math.sin(r);let d='';for(const t of [t0,t1]){const x=42+c*l*t,y=50+s*l*t;d+=`M${(x+s*2.2).toFixed(1)} ${(y-c*2.2).toFixed(1)}L${(x-s*2.2).toFixed(1)} ${(y+c*2.2).toFixed(1)}`;}return d;}).join('');
const een=laag(R3,.5)+laag(R2,.62)+laag(R1,.8)
 +`<path d="${strepen([146,156,166,176,186,196,204],40,.66,.86)}" fill="none" stroke="#1f3428" stroke-width="1.8" stroke-linecap="round"/>`
 +`<path d="${strepen([144,154,164,174,184,194],29,.72,.72)}" fill="none" stroke="#1f3428" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>`
 +'<path d="M12 40C22 36 32 39 41 46" fill="none" stroke="#fff6d0" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>';
const oehoe=[...o.slice(0,7),
 '<g transform="translate(42 50) scale(.95) translate(-42 -50)">'+een+'</g><g transform="translate(100 0) scale(-1 1) translate(42 50) scale(.95) translate(-42 -50)">'+een+'</g>',
(()=>{const f=[72,81,90,99,108].map(h=>veer(50,66,h,22,4.6)).join('');const st=[72,81,90,99,108].map(h=>{const r=h*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return [.6,.82].map(t=>{const x=50+c*22*t,y=66+s*22*t;return `M${(x+s*2).toFixed(1)} ${(y-c*2).toFixed(1)}L${(x-s*2).toFixed(1)} ${(y+c*2).toFixed(1)}`}).join('')}).join('');return laag(f,.6)+`<path d="${st}" fill="none" stroke="#1f3428" stroke-opacity=".75" stroke-width="1.5" stroke-linecap="round"/>`})(),
'<g transform="translate(50 48) scale(.62 .56) translate(-50 -48)">'+kopEnLijf+'</g>',
'<g fill="var(--av-bg)"><ellipse cx="45.5" cy="73" rx="4.2" ry="3"/><ellipse cx="54.5" cy="73" rx="4.2" ry="3"/></g><g fill="currentColor" fill-opacity=".8" stroke="#1f3428" stroke-opacity=".3" stroke-width=".7"><ellipse cx="45.5" cy="73" rx="4.2" ry="3"/><ellipse cx="54.5" cy="73" rx="4.2" ry="3"/></g>',
'<path d="M43.5 75.4l-.4 1.6M45.5 75.9v1.7M47.5 75.4l.4 1.6M52.5 75.4l-.4 1.6M54.5 75.9v1.7M56.5 75.4l.4 1.6" stroke="#2a1a10" stroke-width="1.1" stroke-linecap="round"/>',
 ...o.slice(21)].join('\n');
// BOOMKIKKER: zijaanzicht, klimt tegen een rietstengel
let b=L('boomkikker');
const lijfK='M36 36C44 26 62 30 65 46C68 62 63 76 54 80C44 84 32 80 30 68C28 56 30 44 36 36Z';
const dij='M38 74C46 68 56 66 62 68C64 72 60 76 52 79C46 81 38 80 38 74Z';
const scheen='M61 71C54 78 46 84 40 87';
const voet='M40 87C48 90 58 90 66 88';
const arm='M52 52C58 54 62 50 66 44';
const tenen=[[66,44],[67.5,40],[69,47],[66,88],[68.5,84.5],[68.5,92]];
const kikker=[...b.slice(0,6),
 '<path d="M66 104C66 80 65 50 68 10" fill="none" stroke="#5f8a3e" stroke-width="4" stroke-linecap="round"/><path d="M67 104C67 80 66 50 69 10" fill="none" stroke="#9cc46a" stroke-width="1" stroke-linecap="round" stroke-opacity=".7"/>',
 '<path fill="#6f9a4a" d="M67 60C76 52 88 50 98 52C88 56 78 62 68 68Z"/><path fill="#5f8a3e" d="M66 30C58 22 48 18 36 18C46 22 56 28 66 36Z"/>',
 `<g fill="none" stroke="var(--av-bg)" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="9" d="${scheen}"/><path stroke-width="6" d="${voet}"/><path stroke-width="8" d="${arm}"/></g>`,
 `<path fill="var(--av-bg)" d="${lijfK}${dij}"/><path fill="var(--av-bg)" d="M34 47C32 37 37 27 45 23C52 19 60 16 65 17C68 18 68 22 65 26C61 31 60 39 63 48Z"/><circle cx="46" cy="31" r="7.4" fill="var(--av-bg)"/>`,
 `<g fill="var(--av-bg)">${tenen.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.6"/>`).join('')}</g>`,
 
 `<g fill="currentColor" opacity=".62"><path d="${lijfK}"/><path d="M34 47C32 37 37 27 45 23C52 19 60 16 65 17C68 18 68 22 65 26C61 31 60 39 63 48Z"/></g>`,
 `<path fill="currentColor" fill-opacity=".8" d="${dij}"/><path fill="#1f3428" fill-opacity=".22" d="${dij}" stroke="#1f3428" stroke-opacity=".55" stroke-width="1"/>`,
 `<path fill="#f3ead0" fill-opacity=".5" d="M35 58C36 68 40 76 48 80C40 81 35 76 34 70C33 66 34 62 35 58Z"/>`,
 `<path fill="#4a3a26" fill-opacity=".7" d="M39 40C46 42 54 46 58 54C60 60 59 66 57 70L55 70C56 64 55 59 53 55C50 49 45 46 38 44Z"/>`,
 `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="var(--av-bg)" stroke-width="7.6" d="${scheen}${voet}"/><path stroke="currentColor" stroke-opacity=".85" stroke-width="5.4" d="${scheen}"/><path stroke="currentColor" stroke-opacity=".85" stroke-width="3.6" d="${voet}"/><path stroke="currentColor" stroke-opacity=".85" stroke-width="5.2" d="${arm}"/><path stroke="#1f3428" stroke-opacity=".3" stroke-width="1" d="M58 73C52 79 46 83 42 85"/></g>`,
 `<g fill="currentColor">${tenen.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.8"/>`).join('')}</g>`,
   `<path fill="#f3ead0" fill-opacity=".6" d="M65 23C62 28 58 33 55 38C57 42 60 45 63 47C61 40 61 33 65 26Z"/>`,
 `<path fill="#4a3a26" fill-opacity=".75" d="M62 18.5C56 20 50 23 45 28C41 32 39 37 39 42L42 42C42 37 44 33 47 30C51 26 56 23 62 21Z"/>`,
 `<circle cx="48" cy="28.5" r="6.6" fill="currentColor"/><circle cx="48" cy="28.5" r="5" fill="#c9962e"/><ellipse cx="48" cy="28.5" rx="3.4" ry="1.9" fill="#1f3428"/><circle cx="49.5" cy="27.1" r="1.2" fill="#fff"/>`,
 `<circle cx="47" cy="39" r="2.7" fill="#4a3a26" fill-opacity=".5"/>`,
 `<circle cx="62" cy="19.6" r=".9" fill="#1f3428"/>`,
 '<path d="M66.5 21C62 27 57 33 53 38.5C52.5 39.5 51.8 39.6 51 39" fill="none" stroke="#1f3428" stroke-width="1.4" stroke-linecap="round"/>',
 '<path d="M41 27C44 23 49 20 55 18.5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>',
 ...b.slice(31)].join('\n');
const uit={'gewone-pad':pad,oehoe,boomkikker:kikker};
for(const [k,v] of Object.entries(uit)) fs.writeFileSync(k+'.frag',v);
fs.writeFileSync('over_pob.js','()=>{'+Object.entries(uit).map(([k,v])=>`AVATARS_N2[${JSON.stringify(k)}]=${JSON.stringify(v)};`).join('')+'}');
