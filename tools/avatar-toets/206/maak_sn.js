const fs=require('fs');
eval(fs.readFileSync('/home/claude/werk/orig-n2.js /* = git show 7ee562f:data/avatars-niveau2.js */','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const s=AVATARS_N2['dg-sneeuwuil'].split('\n');
let x=7;const rnd=()=>{x=(x*9301+49297)%233280;return x/233280};
let v='';for(let i=0;i<40;i++)v+=`<circle cx="${(rnd()*104-2).toFixed(1)}" cy="${(rnd()*96).toFixed(1)}" r="${(0.55+rnd()*0.85).toFixed(2)}"/>`;
const bar=(cx,cy)=>`<path d="M${cx} ${cy}l3.2 .9l3.2 -.9"/>`;
// sneeuwuil 3/4 zijaanzicht, kijkt naar links, zit op een sneeuwhoop, lemming in de snavel
const lijf='<path fill="url(#{id}b)" d="M30 86C26 72 30 56 42 50C54 46 70 50 76 62C82 74 80 86 74 92C64 96 40 96 30 86Z"/>'
 // gevouwen vleugel op de flank
 +'<path fill="#eef3f6" stroke="#c3ced5" stroke-width=".6" d="M52 56C66 54 78 62 80 76C82 86 78 94 86 98C74 98 62 92 56 82C52 74 50 64 52 56Z"/>'
 +'<g stroke="#3a3f43" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M58 64l3.4 1l3 -1.4"/><path d="M66 66l3.2 1l2.8 -1.4"/><path d="M60 72l3.4 1l3 -1.4"/><path d="M69 74l3 1l2.6 -1.4"/><path d="M62 80l3.4 1l3 -1.4"/><path d="M71 83l3 1l2.4 -1.4"/><path d="M66 88l3 1l2.6 -1.4"/></g>'
 +`<g stroke="#3a3f43" stroke-width="1.5" stroke-linecap="round" fill="none">${bar(36,70)}${bar(42,76)}${bar(35,80)}${bar(44,84)}</g>`
 // korte staart
 +'<path fill="#e3eaee" stroke="#c3ced5" stroke-width=".6" d="M80 88L94 96L90 99L78 95Z"/>';
const kop='<path fill="#ffffff" d="M22 40C22 27 32 20 44 20C56 20 64 28 63 40C62 51 53 57 43 57C31 57 22 51 22 40Z"/>'
 +'<path d="M27 49C32 54 38 56 44 56" fill="none" stroke="#e4eaee" stroke-width="1.1"/>'
 +'<g fill="#33383c"><path d="M40 24l2.4-1 .8 1.3-2.4 1z"/><path d="M50 25l2.4-1 .8 1.3-2.4 1z"/><path d="M56 31l2-1 .7 1.1-2 1z"/><path d="M46 30l2-1 .7 1.1-2 1z"/></g>'
 // twee ogen in 3/4: linker iets smaller
 +'<ellipse cx="31" cy="38" rx="4.6" ry="4" fill="#f2bd25"/><ellipse cx="46" cy="38" rx="5.6" ry="4.3" fill="#f2bd25"/>'
 +'<circle cx="31" cy="38.4" r="2.3" fill="#111"/><circle cx="46.4" cy="38.4" r="2.7" fill="#111"/><circle cx="31.7" cy="37.7" r=".7" fill="#fff"/><circle cx="47.2" cy="37.6" r=".8" fill="#fff"/>'
 +'<path d="M26.5 34L35 35.5M41 35.4L51.5 33.4" stroke="#9aa6ad" stroke-width="1.1" stroke-linecap="round"/>'
 ;
// Noorse lemming hangt dwars in de snavel: rond lijf, oortje, pootjes, zwarte kop en rugstreep, oranje flanken
const lemming='<g transform="translate(48 46.5) rotate(-6)">'
 +'<path fill="#d9893a" d="M-4 -2C-10 -6 -20 -5 -24 0C-26 4 -24 9 -18 10C-12 11 -6 9 -3 5Z"/>'
 +'<path fill="#231a15" d="M-5 -3C-10 -6.4 -18 -6 -22 -2.6C-17 -3.4 -11 -2.6 -6 .4Z"/>'
 +'<path fill="#231a15" d="M-21 -1C-26 -4 -31 -1.6 -32 2.4C-32.4 5.6 -29.6 7.6 -26.6 7C-24 6 -22 3 -21 -1Z"/>'
 +'<path fill="#e7b56a" d="M-27 4.6C-25.4 6.4 -23 6.4 -21.6 4.6C-22 7.4 -25 8.4 -27 4.6Z"/>'
 +'<path fill="#3a2a20" d="M-26 -3.6C-25 -5.6 -22.4 -5.4 -22 -3.4Z"/><circle cx="-28.6" cy="1.4" r=".9" fill="#000"/><circle cx="-31.8" cy="3.2" r=".6" fill="#000"/>'
 +'<g stroke="#5a3a22" stroke-width="1.3" stroke-linecap="round"><path d="M-21 8.6L-22 12M-17 9.6L-17.4 13M-10 9.4L-9.6 12.8M-6 7.6L-5 11"/></g>'
 +'<path d="M-3.6 3.4L1 4.6" stroke="#8a5a2c" stroke-width="1.3" stroke-linecap="round"/>'
 +'</g>';
const poten='<g fill="#f7fafb" stroke="#c3ced5" stroke-width=".5"><path d="M38 90C38 87 44 87 44 90L44.6 94H37.4Z"/><path d="M50 91C50 88 56 88 56 91L56.6 95H49.4Z"/></g><g fill="none" stroke="#1a1a1a" stroke-width="1.2" stroke-linecap="round"><path d="M38 94L37 96M40.6 94.4L40.4 96.4M43.4 94L44.4 96M50 95L49 97M52.6 95.4L52.4 97.4M55.4 95L56.4 97"/></g>';
const sneeuw='<path fill="#e6eef2" d="M0 90C18 84 40 86 56 92C74 88 90 88 100 90V100H0Z"/><path fill="#f6f9fb" d="M20 96C30 91 48 91 62 96Z"/><path d="M70 95H90M6 96H16" stroke="#c7d6de" stroke-width="1.6" stroke-linecap="round"/>';
const nieuw=[s[0],sneeuw,
 '<g transform="translate(52 56) scale(.92) translate(-52 -56) translate(4 -4)">'+lijf+poten+kop+lemming+'<path fill="#2a2a2a" d="M35.4 40.6C36.6 39.8 38.4 40 39 41L37.6 46.6C37.2 47.4 36.6 47.4 36.4 46.6Z"/>'+'</g>',
 `<g fill="#ffffff" opacity=".9">${v}</g>`].join('\n');
fs.writeFileSync('sneeuwuil.frag',nieuw);
fs.writeFileSync('over_sn.js','()=>{AVATARS_N2["dg-sneeuwuil"]='+JSON.stringify(nieuw)+'}');
