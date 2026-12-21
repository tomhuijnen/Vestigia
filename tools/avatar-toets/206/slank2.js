const fs=require('fs');
let a=fs.readFileSync('adder.frag','utf8');
const voor=a.length;
function rdp(p,e){if(p.length<3)return p;let dm=0,ix=0;const [x1,y1]=p[0],[x2,y2]=p[p.length-1];const L=Math.hypot(x2-x1,y2-y1)||1;
 for(let i=1;i<p.length-1;i++){const d=Math.abs((y2-y1)*p[i][0]-(x2-x1)*p[i][1]+x2*y1-y2*x1)/L;if(d>dm){dm=d;ix=i}}
 if(dm>e){return rdp(p.slice(0,ix+1),e).slice(0,-1).concat(rdp(p.slice(ix),e))}return [p[0],p[p.length-1]]}
// alleen paden van de vorm M x y L x y x y ... (Z?) met veel punten
a=a.replace(/d="M([\d.\- ]+)L([\d.\- ]+?)(Z?)"/g,(heel,m,l,z)=>{const n=(m+' '+l).trim().split(/\s+/).map(Number);if(n.length<20||n.some(isNaN))return heel;
 const p=[];for(let i=0;i<n.length;i+=2)p.push([n[i],n[i+1]]);const q=rdp(p,.12);
 return `d="M${q[0][0]} ${q[0][1]}L${q.slice(1).map(([x,y])=>x+' '+y).join(' ')}${z}"`;});
console.error('voor',voor,'na',a.length);
fs.writeFileSync('adder.frag',a);fs.writeFileSync('over_ad.js','()=>{AVATARS_N2.adder='+JSON.stringify(a)+'}');
