const fs=require('fs');
eval(fs.readFileSync('/home/claude/werk/orig-n2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
eval(fs.readFileSync('/home/claude/vestigia/data/avatars.js','utf8').replace('const AVATARS','global.AVATARS'));
const s=AVATARS_N2['dg-sneeuwuil'].split('\n'), n1=AVATARS['dg-sneeuwuil'].split('\n');
// zelfde vleugelbouw als de oehoe (maak_pob6.js), maar wit met zwarte bandjes
function veer(x,y,a,l,w){const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r),px=-s,py=c;
 const P=(t,o)=>[(x+c*l*t+px*w*o).toFixed(1),(y+s*l*t+py*w*o).toFixed(1)];
 const [x1,y1]=P(.55,1),[x2,y2]=P(.55,-1),[xt,yt]=P(1.02,0),[a1,b1]=P(.92,.7),[a2,b2]=P(.92,-.7);
 return `M${x} ${y}Q${x1} ${y1} ${a1} ${b1}Q${xt} ${yt} ${a2} ${b2}Q${x2} ${y2} ${x} ${y}Z`;}
const rij=(h,l,w)=>h.map(a=>veer(42,50,a,l,w)).join('');
const H3=[146,156,166,176,186,196,204],H2=[144,154,164,174,184,194];
const R3=rij(H3,40,5.4),R2=rij(H2,29,6),R1=rij([150,162,174,186,198],17,6.4);
const laag=(d,kl)=>`<path fill="${kl}" d="${d}" stroke="#aebbc3" stroke-width=".7"/>`;
const strepen=(hk,l,ts,half)=>hk.map(h=>{const r=h*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return ts.map(t=>{const x=42+c*l*t,y=50+s*l*t;return `M${(x+s*half).toFixed(1)} ${(y-c*half).toFixed(1)}L${(x-s*half).toFixed(1)} ${(y+c*half).toFixed(1)}`}).join('')}).join('');
let z=11;const rr=()=>{z=(z*9301+49297)%233280;return z/233280};
// vlekjes: verspreid, vooral op de buitenste veren en punten, nooit in een rij
const vlek=(x,y,hk,r)=>`<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${hk.toFixed(0)})" d="M-${r} 0C-${r} -${r*.8} ${r} -${r*.8} ${r} 0C${r*.4} ${r*.5} -${r*.4} ${r*.5} -${r} 0Z"/>`;
let vl='';
H3.forEach((h,i)=>{const n=2+(i%2);for(let k=0;k<n;k++){const t=.5+rr()*.45,o=(rr()-.5)*3,r=h*Math.PI/180,c=Math.cos(r),s=Math.sin(r);vl+=vlek(42+c*40*t-s*o,50+s*40*t+c*o,h+90,1.4+rr()*.7)}});
H2.forEach((h,i)=>{if(i%2)return;const t=.55+rr()*.35,r=h*Math.PI/180,c=Math.cos(r),s=Math.sin(r);vl+=vlek(42+c*29*t,50+s*29*t,h+90,1.2)});
const een=`<path fill="#ffffff" d="${R3}" stroke="#aebbc3" stroke-width=".7"/>`
 +`<path fill="#f6f8fa" d="${R2}"/><path fill="none" d="${R2}" stroke="#c9d3d9" stroke-width=".5" opacity=".7"/>`
 +`<path fill="#eef2f4" d="${R1}"/>`
 +`<g fill="#3a3f43">${vl}</g>`;
const vleugels='<g transform="translate(42 50) scale(.95) translate(-42 -50)">'+een+'</g><g transform="translate(100 0) scale(-1 1) translate(42 50) scale(.95) translate(-42 -50)">'+een+'</g>';
const SH=[74,82,90,98,106],staartV=SH.map(h=>veer(50,66,h,21,4.6)).join('');
const staart=`<path fill="#f3f6f8" d="${staartV}" stroke="#aebbc3" stroke-width=".7"/><g fill="#3a3f43"><ellipse cx="46" cy="82" rx="1.1" ry=".7"/><ellipse cx="54.6" cy="84" rx="1.1" ry=".7"/></g>`;const _x=`${SH.map(h=>{const r=h*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return [.7,.88].map(t=>{const x=50+c*21*t,y=66+s*21*t;return `M${(x+s*1.8).toFixed(1)} ${(y-c*1.8).toFixed(1)}L${(x-s*1.8).toFixed(1)} ${(y+c*1.8).toFixed(1)}`}).join('')}).join('')}" fill="none" stroke="#3a3f43" stroke-width="1.3" stroke-linecap="round"/>`;
// lijf + kop van niveau 1, lijf onderaan rond
const lijf='<path fill="url(#{id}b)" d="M27 70C27 56 37 52 50 52C63 52 73 56 73 70C73 88 63 100 50 100C37 100 27 88 27 70Z"/>'
 +'<g stroke="#3a3f43" stroke-width="1.8" stroke-linecap="round" fill="none"><path d="M34 68l3.2 .9l3.2 -.9"/><path d="M47 72l3.2 .9l3.2 -.9"/><path d="M59 68l3.2 .9l3.2 -.9"/><path d="M38 80l3.2 .9l3.2 -.9"/><path d="M55 81l3.2 .9l3.2 -.9"/><path d="M46 90l3.2 .9l3.2 -.9"/></g>';
const uil='<g transform="translate(50 48) scale(.62 .58) translate(-50 -48)">'+lijf+n1.slice(5,15).join('\n')+'</g>';
// lemming hangt dwars onder de uil, in de klauwen
const lemming='<g transform="translate(57 84) scale(.62)">'
 +'<path fill="#d9893a" d="M-4 -2C-10 -6 -20 -5 -24 0C-26 4 -24 9 -18 10C-12 11 -6 9 -3 5Z"/>'
 +'<path fill="#231a15" d="M-5 -3C-10 -6.4 -18 -6 -22 -2.6C-17 -3.4 -11 -2.6 -6 .4Z"/>'
 +'<path fill="#231a15" d="M-21 -1C-26 -4 -31 -1.6 -32 2.4C-32.4 5.6 -29.6 7.6 -26.6 7C-24 6 -22 3 -21 -1Z"/>'
 +'<path fill="#e7b56a" d="M-27 4.6C-25.4 6.4 -23 6.4 -21.6 4.6C-22 7.4 -25 8.4 -27 4.6Z"/>'
 +'<path fill="#3a2a20" d="M-26 -3.6C-25 -5.6 -22.4 -5.4 -22 -3.4Z"/><circle cx="-28.6" cy="1.4" r="1" fill="#000"/><circle cx="-31.8" cy="3.2" r=".7" fill="#000"/>'
 +'<g stroke="#5a3a22" stroke-width="1.5" stroke-linecap="round"><path d="M-21 8.6L-22 12M-17 9.6L-17.4 13M-10 9.4L-9.6 12.8M-6 7.6L-5 11"/></g>'
 +'<path d="M-3.6 3.4L1 4.6" stroke="#8a5a2c" stroke-width="1.4" stroke-linecap="round"/></g>';
// bevederde poten naar beneden gestoken, nagels om de lemming
const poten='<g fill="#f7fafb" stroke="#c3ced5" stroke-width=".6"><ellipse cx="45.5" cy="77" rx="4.2" ry="3"/><ellipse cx="54.5" cy="77" rx="4.2" ry="3"/></g><path d="M43.5 79.4l-.4 1.6M45.5 79.9v1.7M47.5 79.4l.4 1.6M52.5 79.4l-.4 1.6M54.5 79.9v1.7M56.5 79.4l.4 1.6" stroke="#1a1a1a" stroke-width="1.1" stroke-linecap="round"/>';
let x=7;const rnd=()=>{x=(x*9301+49297)%233280;return x/233280};
let v='';for(let i=0;i<34;i++)v+=`<circle cx="${(rnd()*104-2).toFixed(1)}" cy="${(rnd()*100).toFixed(1)}" r="${(0.5+rnd()*0.8).toFixed(2)}"/>`;
const nieuw=[s[0],vleugels,staart,uil,poten,`<g fill="#ffffff" opacity=".85">${v}</g>`].join('\n');
fs.writeFileSync('sneeuwuil.frag',nieuw);
fs.writeFileSync('over_sn.js','()=>{AVATARS_N2["dg-sneeuwuil"]='+JSON.stringify(nieuw)+'}');
