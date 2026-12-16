const fs=require('fs');
eval(fs.readFileSync('/home/claude/werk/orig-n2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const s=AVATARS_N2['dg-grote-trap'].split('\n');
const f=n=>n.toFixed(1);
const C=[60,47];
const veer=(a,l,w,fill,st)=>`<path transform="translate(${C[0]} ${C[1]}) rotate(${f(a)})" d="M0 -2C${f(l*.4)} ${f(-w)} ${f(l*.85)} ${f(-w*.9)} ${f(l)} 0C${f(l*.85)} ${f(w*.9)} ${f(l*.4)} ${f(w)} 0 2Z" fill="${fill}" stroke="${st}" stroke-width=".6"/>`;
let ach='',voor='',binnen='';
// achterste laag: rossige gebandeerde rugveren tussen de witte
for(let i=0;i<9;i++){const a=-178+i*24;ach+=veer(a+12,27,5,'url(#{id}r)','#8a5226');}
let bandjes='';for(let i=0;i<9;i++){const a=(-178+i*24+12)*Math.PI/180;for(const d of [16,22]){const x=C[0]+d*Math.cos(a),y=C[1]+d*Math.sin(a);bandjes+=`<path d="M${f(x-2.2*Math.sin(a))} ${f(y+2.2*Math.cos(a))}L${f(x+2.2*Math.sin(a))} ${f(y-2.2*Math.cos(a))}" />`}}
for(let i=0;i<10;i++){const a=-190+i*25;voor+=veer(a,30-(i%2)*3,7.5,'#ffffff','#ddd6c6');}
for(let i=0;i<8;i++){const a=-176+i*27;binnen+=veer(a,17,5.5,'#f1ece1','#ddd6c6');}
const staart='<g transform="translate(75 30) rotate(-50)"><path d="M0 -5C8 -8 15 -6 18 -2.5C19 0 19 0 18 2.5C15 6 8 8 0 5Z" fill="#ffffff" stroke="#ddd6c6" stroke-width=".6"/><path d="M13.5 -5.6C16.4 -4 18 -1.6 18 0C18 1.6 16.4 4 13.5 5.6" fill="none" stroke="#b5662e" stroke-width="2.6"/></g>';
const romp='<path fill="url(#{id}r)" d="M36 56C46 49 66 48 76 54C82 60 80 68 70 72C58 75 44 73 36 66Z"/>'
 +'<g stroke="#2a1d12" stroke-width="1.2" stroke-linecap="round"><path d="M50 55L48 58M56 54L54 57M62 55L60 58M68 56L66 59M74 58L72 61"/></g>'
 +'<path fill="#f5f2ea" d="M30 68C38 75 56 77 72 72C77 70 80 66 80 62C80 74 66 82 50 82C40 82 33 77 30 68Z"/>';
const poten='<path fill="#f5f2ea" d="M48 70C48 74 49.4 76 51 76C52.6 76 54 74 54 70Z"/><path fill="#9a8e72" stroke="#5f5644" stroke-width=".5" d="M49.6 75.6L49.5 79.6C48.7 80.4 48.7 81.8 49.5 82.4L49.0 87H51.6L51.900000000000006 82.4C52.7 81.8 52.7 80.4 51.900000000000006 79.6L52.4 75.6Z"/><path d="M49.44 83.6H51.64M49.28 85.2H51.68M49.82 77.6H52.02" stroke="#5f5644" stroke-width=".5" opacity=".8"/><path d="M50.4 87L46.4 88.6M50.4 87L46.8 86.6M50.4 87L52.0 88.6" stroke="#5f5644" stroke-width="1.3" stroke-linecap="round"/><path fill="#f5f2ea" d="M58 70C58 74 59.4 76 61 76C62.6 76 64 74 64 70Z"/><path fill="#9a8e72" stroke="#5f5644" stroke-width=".5" d="M59.6 75.6L60.199999999999996 79.6C59.4 80.4 59.4 81.8 60.199999999999996 82.4L60.4 87H63.0L62.6 82.4C63.4 81.8 63.4 80.4 62.6 79.6L62.4 75.6Z"/><path d="M60.279999999999994 83.6H62.48M60.260000000000005 85.2H62.660000000000004M60.24 77.6H62.440000000000005" stroke="#5f5644" stroke-width=".5" opacity=".8"/><path d="M61.8 87L57.8 88.6M61.8 87L58.199999999999996 86.6M61.8 87L63.4 88.6" stroke="#5f5644" stroke-width="1.3" stroke-linecap="round"/>';
// opgeblazen grijze hals, kop naar achteren, snavel schuin omhoog, snorveren als witte pluimen omhoog langs de kop
const nek='<path fill="url(#{id}n)" d="M22 36C25 30 33 28 38 32C42 36 43 44 42 50C42 55 44 59 47 63C45 71 37 76 30 75C22 72 17 63 17 53C17 46 19 40 22 36Z"/>';
const kraag='<path fill="#c0652b" d="M17.4 58C22 65 35 67.6 44.8 61.4L47 64.4C38 71.6 24 71 19.2 65Z"/><path fill="#f5f2ea" d="M21 68C26 73 36 75 43 70C40 76 33 78 28 76C25 75 22 72 21 68Z"/>';
const kop='<g fill="#ffffff" stroke="#ddd6c6" stroke-width=".5"><path d="M33 33C36 25 40 17 46 10C44 18 41 26 36 34Z"/><path d="M34 34C39 28 44 22 51 18C47 25 42 31 36.6 35.4Z"/><path d="M35 36C41 32 46 29 53 27.6C48 32 42 35.4 37 37.4Z"/></g>'
 +'<g transform="rotate(-20 31 28)"><ellipse cx="31" cy="28" rx="10" ry="8.8" fill="url(#{id}n)"/></g>'
 +'<path fill="#6f6656" d="M22.6 27.4C20 25.6 17 23.4 14.6 22.2C17.8 21.4 21.6 22.4 24.6 24.4Z"/>'
 +'<circle cx="28.4" cy="25.6" r="2" fill="#2a1a10"/><circle cx="27.9" cy="25" r=".6" fill="#fff"/>';
const veld='<path fill="#cdb466" d="M0 78C30 74 70 74 100 78V100H0Z"/>';
let aren='';for(let x=-2;x<104;x+=4.2){const h=10+((x*7)%6);aren+=`<path d="M${f(x)} 100V${f(88-h/3)}" stroke="#a88a3e" stroke-width="1"/><ellipse cx="${f(x)}" cy="${f(87-h/3)}" rx="1.3" ry="3.4" fill="#e0c06a"/>`;}
const nieuw=[s[0],s[1],veld,staart,
 `<g>${ach}</g><g stroke="#2a1d12" stroke-width="1" stroke-linecap="round">${bandjes}</g>`,
 `<g>${voor}</g><g>${binnen}</g><circle cx="${C[0]}" cy="${C[1]}" r="5" fill="#f1ece1"/>`,
 romp,nek,kraag,poten,kop,`<g>${aren}</g>`].join('\n');
fs.writeFileSync('grote-trap.frag',nieuw);
fs.writeFileSync('over_gt.js','()=>{AVATARS_N2["dg-grote-trap"]='+JSON.stringify(nieuw)+'}');
