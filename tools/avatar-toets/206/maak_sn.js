const fs=require('fs');
eval(fs.readFileSync('/home/claude/vestigia/data/avatars-niveau2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const s=AVATARS_N2['dg-sneeuwuil'].split('\n');
const lijf='<path fill="url(#{id}b)" d="M14 95C13 78 20 62 31 56H69C80 62 87 78 86 95C76 103 24 103 14 95Z"/>';
const r14=s[14], kopEind=r14.indexOf('<g fill="#ffffff">');
const uil=[lijf,s[3].replace('M18 96C18 80','M19 92C18 80').replace('C30 72 30 86 34 98Z','C30 72 30 86 33 96Z').replace('M82 96C82 80','M81 92C82 80').replace('C70 72 70 86 66 98Z','C70 72 70 86 67 96Z'),...s.slice(4,14),r14.slice(0,kopEind)].join('\n');
// sneeuwbui: vlokken, vast patroon
let v='',x=7;const rnd=()=>{x=(x*9301+49297)%233280;return x/233280};
for(let i=0;i<46;i++){const cx=(rnd()*104-2).toFixed(1),cy=(rnd()*100).toFixed(1),r=(0.55+rnd()*0.9).toFixed(2);v+=`<circle cx="${cx}" cy="${cy}" r="${r}"/>`}
let streep='';for(let i=0;i<10;i++){const a=rnd()*100,b=rnd()*90;streep+=`M${a.toFixed(1)} ${b.toFixed(1)}l-3 5`}
const paal='<path fill="#5c4634" d="M42 84H58L59 104H41Z"/><path d="M45.5 88V102M51 86V103M55 89V101" stroke="#3e2e22" stroke-width="1" stroke-linecap="round" opacity=".7"/>'
 +'<path fill="#f4f8fa" d="M40 85.5C41 82.5 59 82.5 60 85.5C60 87.5 57 88 55 87.2C53 88.4 47 88.4 45 87.2C43 88 40 87.5 40 85.5Z"/>';
// lemming hangt aan de rechterklauw, kop omlaag
const lemming='<g transform="translate(63.5 93) rotate(78)">'
 +'<ellipse cx="0" cy="0" rx="8.2" ry="4.6" fill="#c9772e"/>'
 +'<path fill="#211915" d="M-8 -1C-6 -4.6 4 -5.2 8 -2C6 -1 -2 -.6 -8 -1Z"/>'
 +'<path fill="#211915" d="M4 -3.4C7.6 -3.6 10.4 -1.4 10.6 .8C10.4 2.6 8.2 3.6 6 3C4.6 1.4 3.6 -1.4 4 -3.4Z"/>'
 +'<circle cx="8.2" cy="-.6" r=".7" fill="#000"/><circle cx="6.4" cy="-2.6" r="1" fill="#3a2a20"/>'
 +'<path d="M-8.2 .4L-10 1" stroke="#8a5a2c" stroke-width="1.2" stroke-linecap="round"/>'
 +'<path d="M-3 4.2L-3.4 6M2 4.4L2.4 6" stroke="#e9d6bf" stroke-width="1" stroke-linecap="round"/></g>';
// bevederde poten met zwarte nagels; links op de paal, rechts om de lemming
const poten='<g fill="#f7fafb" stroke="#c3ced5" stroke-width=".5"><path d="M41 82C41 79 47 79 47 82L47.5 86H40.5Z"/><path d="M55 82C55 79 61 79 61 82L62 87H55Z"/></g>'
 +'<g fill="none" stroke="#1a1a1a" stroke-width="1.3" stroke-linecap="round"><path d="M41.4 85.6Q40.4 87 41 88.2M44 86Q43.6 87.6 44.2 88.6M46.8 85.8Q47.4 87.2 46.6 88.4"/><path d="M56 86.8Q57.6 88.6 59.6 88.6M58.6 86.8Q60.6 88 62 89.6M61.6 86.4Q63.6 86.8 64.6 88.6"/></g>';
const nieuw=[s[0],
 '<path fill="#e6eef2" d="M0 86C26 82 74 82 100 86V100H0Z"/><path d="M6 92H22M74 94H94" stroke="#c7d6de" stroke-width="2" stroke-linecap="round"/>',
 '<g transform="translate(0 -9)">'+paal+'</g>',
 '<g transform="translate(50 30) scale(.8) translate(-50 -30) translate(0 -14)">'+uil+'</g>',
 '<g transform="translate(0 -9)">'+lemming+poten+'</g>',
 `<g fill="#ffffff" opacity=".92">${v}</g><path d="${streep}" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".45"/>`].join('\n');
fs.writeFileSync('sneeuwuil.frag',nieuw);
fs.writeFileSync('over_sn.js','()=>{AVATARS_N2["dg-sneeuwuil"]='+JSON.stringify(nieuw)+'}');
