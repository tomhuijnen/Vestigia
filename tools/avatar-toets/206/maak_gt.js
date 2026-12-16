const fs=require('fs');
eval(fs.readFileSync('/home/claude/vestigia/data/avatars-niveau2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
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
const romp='<path fill="url(#{id}r)" d="M32 58C36 50 52 48 66 50C76 52 82 58 80 64C76 70 52 72 40 68C34 66 31 62 32 58Z"/>'
 +'<g stroke="#2a1d12" stroke-width="1.2" stroke-linecap="round"><path d="M44 56L42 59M50 55L48 58M56 55L54 58M62 56L60 59M68 57L66 60M74 59L72 62"/></g>'
 +'<path fill="#f5f2ea" d="M40 66C50 70 66 70 78 64C76 72 64 76 52 76C44 76 40 72 40 66Z"/>';
const poten='<g fill="#8f846c" stroke="#5f5644" stroke-width=".5"><path d="M50 72L49 86H52L54 72Z"/><path d="M60 72L61 86H64L64 72Z"/></g>';
// opgeblazen grijze hals, kop naar achteren, snavel schuin omhoog, snorveren als witte pluimen omhoog langs de kop
const hals='<g fill="#ffffff" stroke="#ddd6c6" stroke-width=".5"><path d="M30 33C33 25 37 17 43 10C41 18 38 26 33 34Z"/><path d="M31 34C36 28 41 22 48 18C44 25 39 31 33.6 35.4Z"/><path d="M32 36C38 32 43 29 50 27.6C45 32 39 35.4 34 37.4Z"/></g>'+'<path fill="url(#{id}n)" d="M20 52C18 40 22 30 30 29C38 29 42 37 42 47C42 59 36 66 29 65C23 64 21 59 20 52Z"/>'
 +'<path d="M22 60C27 64.5 35 64.5 41 59" stroke="#c0652b" stroke-width="3.4" fill="none" stroke-linecap="round"/>'
 +'<g transform="rotate(-20 29 26)"><ellipse cx="29" cy="26" rx="10" ry="8.8" fill="url(#{id}n)"/><path d="M23 14C26 12.6 32 12.6 35 14" stroke="#9aa1a4" stroke-width="1.6" fill="none" stroke-linecap="round" transform="translate(0 6)"/></g>'
 +'<path fill="#6f6656" d="M20.6 25.4C18 23.6 15 21.4 12.6 20.2C15.8 19.4 19.6 20.4 22.6 22.4Z"/>'
 +'<circle cx="26.4" cy="23.6" r="2" fill="#2a1a10"/><circle cx="25.9" cy="23" r=".6" fill="#fff"/>';
const veld='<path fill="#cdb466" d="M0 78C30 74 70 74 100 78V100H0Z"/>';
let aren='';for(let x=-2;x<104;x+=4.2){const h=10+((x*7)%6);aren+=`<path d="M${f(x)} 100V${f(88-h/3)}" stroke="#a88a3e" stroke-width="1"/><ellipse cx="${f(x)}" cy="${f(87-h/3)}" rx="1.3" ry="3.4" fill="#e0c06a"/>`;}
const nieuw=[s[0],s[1],veld,staart,
 `<g>${ach}</g><g stroke="#2a1d12" stroke-width="1" stroke-linecap="round">${bandjes}</g>`,
 `<g>${voor}</g><g>${binnen}</g><circle cx="${C[0]}" cy="${C[1]}" r="5" fill="#f1ece1"/>`,
 romp,poten,hals,`<g>${aren}</g>`].join('\n');
fs.writeFileSync('grote-trap.frag',nieuw);
fs.writeFileSync('over_gt.js','()=>{AVATARS_N2["dg-grote-trap"]='+JSON.stringify(nieuw)+'}');
