const fs=require('fs');
eval(fs.readFileSync('/home/claude/vestigia/data/avatars-niveau2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const l=AVATARS_N2.adder.split('\n');const x=l[11];
const open=x.slice(0,x.indexOf('<path'));const sluit=x.slice(x.lastIndexOf('/>')+2);
const stelen={},stippen={};
for(const m of x.matchAll(/<path d="([^"]+)" stroke="([^"]+)" stroke-width="([^"]+)"\/>/g)){const k=m[2]+'|'+m[3];(stelen[k]=stelen[k]||[]).push(m[1])}
for(const m of x.matchAll(/<ellipse cx="([^"]+)" cy="([^"]+)" rx="([^"]+)" ry="([^"]+)" fill="([^"]+)"\/>/g)){const k=m[5]+'|'+m[3]+'|'+m[4];(stippen[k]=stippen[k]||[]).push(`M${m[1]} ${m[2]}h0`)}
let n=0;const rest=x.replace(/<path d="[^"]+" stroke="[^"]+" stroke-width="[^"]+"\/>|<ellipse cx="[^"]+" cy="[^"]+" rx="[^"]+" ry="[^"]+" fill="[^"]+"\/>/g,()=>{n++;return ''});
const binnen=rest.slice(open.length,rest.length-sluit.length);
console.error('elementen',n,'over:',JSON.stringify(binnen).slice(0,200), Object.keys(stelen), Object.keys(stippen));
let nieuw=open;
for(const [k,ds] of Object.entries(stelen)){const [c,w]=k.split('|');nieuw+=`<path d="${ds.join('')}" stroke="${c}" stroke-width="${w}" fill="none"/>`}
for(const [k,ds] of Object.entries(stippen)){const [c,rx,ry]=k.split('|');nieuw+=`<path d="${ds.join('')}" stroke="${c}" stroke-width="${(+rx + +ry).toFixed(2)}" stroke-linecap="round" fill="none"/>`}
nieuw+=binnen+sluit;
l[11]=nieuw;const uit=l.join('\n');
console.error('voor',AVATARS_N2.adder.length,'na',uit.length);
fs.writeFileSync('adder.frag',uit);fs.writeFileSync('over_ad.js','()=>{AVATARS_N2.adder='+JSON.stringify(uit)+'}');
