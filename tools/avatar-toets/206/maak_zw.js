const fs=require('fs');
eval(fs.readFileSync('/home/claude/werk/orig-n2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const s=AVATARS_N2['zwarte-wouw'].split('\n');
const p8=s[8].split('/>');const p9=s[9].match(/d="([^"]+)"/)[1].split('ZM');
const p10=s[10].match(/d="([^"]+)"/)[1].split('M').filter(Boolean);const p11=s[11].match(/d="([^"]+)"/)[1].split('M').filter(Boolean);
const lucht=s[2].replace('<path fill="#5a86a8" fill-opacity=".55" d="M0 84C20 80 40 86 60 82S90 80 100 82V100H0Z"/>','<path fill="#4f7f9f" fill-opacity=".72" d="M0 78C20 75 40 80 60 77S90 75 100 77V100H0Z"/>').replace('<path d="M10 90H26M54 94H76"','<path d="M6 88H22M62 92H84M20 95H34"');
const st=(d,w,c,o)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${o?` opacity="${o}"`:''}/>`;
const f=n=>n.toFixed(1);
let vingers='';for(let i=0;i<5;i++){const x0=17+i*.3,y0=29.4+i*2.6,a=(20-i*11)*Math.PI/180,L=14-Math.abs(i-1.5)*1.3,w=1.6;
 const ux=-Math.cos(a),uy=-Math.sin(a),nx=-uy,ny=ux,tx=x0+ux*L,ty=y0+uy*L;
 vingers+=`<path fill="url(#{id}v)" d="M${f(x0+nx*w)} ${f(y0+ny*w)}L${f(tx+nx*w*.8)} ${f(ty+ny*w*.8)}Q${f(tx+ux*2.4)} ${f(ty+uy*2.4)} ${f(tx-nx*w*.8)} ${f(ty-ny*w*.8)}L${f(x0-nx*w)} ${f(y0-ny*w)}Z"/>`
  +`<path d="M${f(tx-ux*4.5)} ${f(ty-uy*4.5)}L${f(tx+ux*1.4)} ${f(ty+uy*1.4)}" stroke="#24170f" stroke-width="3.2" stroke-linecap="round"/>`;}
const vleugel='<g>'+vingers
 +'<path fill="url(#{id}v)" d="M48 37C43 32 35 28.6 27 28.4C22 28.2 18 28 15.6 28.8L17 41.6C22 43.6 28 45.6 33 46.6Q35.6 49.6 38.4 47.6Q41 50.6 43.6 48.6Q46 51.4 48 52Z"/>'
 +'<path fill="#b8956f" opacity=".85" d="M33 33.4C27 32.2 21 32.6 17.4 34.4C22 36.6 28 37.2 34 36.4Z"/>'
 +'<path d="M45 39C40 35.4 33 33 26.4 32.6M24 40.6C30 41.6 38 44 46 47" fill="none" stroke="#2c1f17" stroke-width=".8" opacity=".55" stroke-linecap="round"/>'
 +'<path d="M27.6 29C30.4 30 32.6 31.6 34 33.4" fill="none" stroke="#d9c3a6" stroke-width="1" opacity=".5" stroke-linecap="round"/></g>';
const links='<g transform="rotate(26 48 41)">'+vleugel+'</g>';
const rechts='<g transform="rotate(-24 52 41)"><g transform="translate(100 0) scale(-1 1)">'+vleugel+'</g></g>';
const staart=`<g transform="translate(50 60) scale(.92 .86) translate(-50 -60)">${s[13].replace('#4a3426','#5e4330')}${s[14]}</g>`;
const poten='<path d="M47 59L44.6 70.5M53 59L55.6 70.5" stroke="#e7b93c" stroke-width="1.9" stroke-linecap="round"/>';
const vis=`<g transform="translate(0 6.4) rotate(10 48 66)">${s[20]}${s[21]}</g>`;
const klauw='<path d="M43 70.2L44 73M45.6 70L46.6 72.8M54.4 70L53.4 72.8M57 70.2L56 73" stroke="#1c1410" stroke-width="1" stroke-linecap="round"/>';
const vogel=['<g transform="translate(50 44) scale(.9) translate(-50 -44) translate(0 1)">',staart,links,rechts,s[12],s[15],s[16],s[17],s[18],poten,vis,klauw,'</g>'].join('\n');
// opspattend water rond de vis, kringen op het water
const kring='<ellipse cx="50" cy="77.4" rx="17" ry="2.6" fill="none" stroke="#ffffff" stroke-width="1.3" opacity=".75"/><ellipse cx="50" cy="78.6" rx="26" ry="4" fill="none" stroke="#ffffff" stroke-width=".9" opacity=".45"/>';
const spat='<g fill="#ffffff" opacity=".9"><path d="M36 76C35 71 33 68 30 66C34 67 37 70 38.4 75Z"/><path d="M41 75C41 70 40 66 38 63C41 65 43 69 43 75Z"/><path d="M60 75C60 70 61 66 63 63C60 65 58 69 58 75Z"/><path d="M65 76C66 71 68 68 71 66C67 67 64 70 62.6 75Z"/>'
 +'<circle cx="32" cy="63" r="1.1"/><circle cx="37" cy="60" r=".9"/><circle cx="64" cy="60" r=".9"/><circle cx="70" cy="63" r="1.1"/><circle cx="27" cy="69" r=".8"/><circle cx="74" cy="69" r=".8"/></g>'
 ;
const nieuw=[s[0],s[1],lucht,s[3],s[4].replace('M70 82C74 79 80 80 82 83C86 82 90 84 89 87H68C67 85 68 83 70 82Z',''),kring,vogel,spat].join('\n');
fs.writeFileSync('zwarte-wouw.frag',nieuw);
fs.writeFileSync('over_zw.js','()=>{AVATARS_N2["zwarte-wouw"]='+JSON.stringify(nieuw)+'}');
