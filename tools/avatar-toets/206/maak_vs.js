const fs=require('fs');
eval(fs.readFileSync('/home/claude/werk/orig-n2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const s=AVATARS_N2['vuursalamander'].split('\n');
// zijaanzicht naar rechts, loopt over een bemoste steen, kop omhoog, in de regen
const lijf='M10 80C16 72 26 62 38 57C50 53 62 53 70 52C74 47 82 45 88 48C92 50 93 54 91 57C86 60 78 61 72 62C62 66 50 67 40 66C30 66 20 72 12 82Z';
const verLeg='M66 62L70 68L68 73M44 63L48 68L47 72';      // poten aan de andere kant
const dichtLeg='M70 61L75 67L79 69M41 63L37 68L33 69';    // poten aan deze kant
const tenen=[[79,69,0],[33,69,180],[68,73,90],[47,72,90]];
const teen=([x,y,r])=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0L2.6 -1.2M0 0L2.8 .4M0 0L2.2 1.8" />`;
const steen='<path fill="#5f625a" d="M-4 104V84C6 72 28 66 52 68C76 68 94 74 104 84V104Z"/>'
 +'<path fill="#6f9a4a" d="M-4 84C6 72 28 66 52 68C76 68 94 74 104 84C92 78 78 74 64 74C56 72 44 72 34 74C20 76 8 80 -4 88Z"/>'
 +'<g fill="#9cc46a" opacity=".7"><circle cx="18" cy="78" r="2"/><circle cx="30" cy="74" r="1.6"/><circle cx="62" cy="72" r="1.8"/><circle cx="82" cy="76" r="2"/><circle cx="46" cy="71.6" r="1.4"/></g>';
const geel='<g fill="url(#{id}ge)">'
 +'<path d="M76 50C79 48.6 83 49.4 83.6 52C83.4 55 79 56 76.4 54.6C75 53.6 75 51 76 50Z"/>'   // gifklier achter het oog
 +'<ellipse cx="65" cy="55" rx="3.6" ry="2.2"/><ellipse cx="55" cy="55.2" rx="4" ry="2.4" transform="rotate(-4 55 55)"/><ellipse cx="45" cy="57.6" rx="3.4" ry="2.2" transform="rotate(-10 45 57.6)"/>'
 +'<ellipse cx="33" cy="61.4" rx="3" ry="1.9" transform="rotate(-24 33 61.4)"/><ellipse cx="22" cy="69" rx="2.4" ry="1.6" transform="rotate(-40 22 69)"/><ellipse cx="14.6" cy="76.4" rx="1.6" ry="1.1" transform="rotate(-50 14.6 76.4)"/>'
 +'<ellipse cx="58" cy="62" rx="2.4" ry="1.6"/><ellipse cx="88.4" cy="49.4" rx="1.6" ry="1.1"/>'
 +'<path d="M68.4 61.6C70.4 61 72 62 72.4 63.6C71 64.6 69 64.4 68.4 61.6ZM39.6 63.6C41.6 63 43.4 64 43.4 65.6C41.8 66.4 40 66 39.6 63.6Z"/></g>';
const nieuw=[s[0],s[1],s[2],s[3],s[4],s[5],steen,
 // donkere silhouetlaag eerst met spelerskleur-rand (zoals origineel)
 `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${verLeg}" stroke="var(--av-bg)" stroke-width="5.6"/><path d="${verLeg}" stroke="#1f3428" stroke-width="3.6" opacity=".75"/></g>`,
 `<path fill="var(--av-bg)" d="${lijf}" stroke="var(--av-bg)" stroke-width="2"/>`,
 `<path fill="#1f3428" d="${lijf}"/>`,
 `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${dichtLeg}" stroke="var(--av-bg)" stroke-width="6"/><path d="${dichtLeg}" stroke="#1f3428" stroke-width="4"/><g stroke="#1f3428" stroke-width="1.3">${tenen.map(teen).join('')}</g></g>`,
 geel,
 '<circle cx="84.6" cy="51" r="2.6" fill="var(--av-bg)"/><circle cx="84.6" cy="51" r="1.9" fill="#1f3428"/><circle cx="85.2" cy="50.3" r=".6" fill="#fff"/>',
 '<path d="M89 57.6C86 59 81 59.6 77 59.4" fill="none" stroke="var(--av-bg)" stroke-width=".8" stroke-linecap="round" opacity=".7"/>',
 '<path d="M40 56C50 52.6 62 52.4 70 51.2M76 47.6C80 46 85 46 88 47.6" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1" stroke-linecap="round"/>',
 // regendruppels op de rug
 '<g fill="#e8f6ff" stroke="#9cc3d0" stroke-width=".3"><ellipse cx="50" cy="54" rx=".8" ry="1"/><ellipse cx="60" cy="53.4" rx=".7" ry=".9"/><ellipse cx="79" cy="47.4" rx=".7" ry=".9"/><ellipse cx="30" cy="61" rx=".7" ry=".9"/></g>',
 '<g stroke="#d6e8f5" stroke-width=".8" stroke-linecap="round" opacity=".7"><path d="M14 34l-1.4 4.4M50 30l-1.4 4.4M86 30l-1.4 4.4M60 40l-1.4 4.4M24 48l-1.4 4.4M94 56l-1.4 4.4"/></g>'
].join('\n');
fs.writeFileSync('vuursalamander.frag',nieuw);
fs.writeFileSync('over_vs.js','()=>{AVATARS_N2["vuursalamander"]='+JSON.stringify(nieuw)+'}');
