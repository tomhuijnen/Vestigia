const fs=require('fs');
eval(fs.readFileSync('/home/claude/vestigia/data/avatars-niveau2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const s=AVATARS_N2['zwarte-wouw'].split('\n');
const p8=s[8].split('/>');const p9=s[9].match(/d="([^"]+)"/)[1].split('ZM');
const p10=s[10].match(/d="([^"]+)"/)[1].split('M').filter(Boolean);const p11=s[11].match(/d="([^"]+)"/)[1].split('M').filter(Boolean);
const lucht=s[2].replace('<path fill="#5a86a8" fill-opacity=".55" d="M0 84C20 80 40 86 60 82S90 80 100 82V100H0Z"/>','<path fill="#4f7f9f" fill-opacity=".72" d="M0 78C20 75 40 80 60 77S90 75 100 77V100H0Z"/>').replace('<path d="M10 90H26M54 94H76"','<path d="M6 88H22M62 92H84M20 95H34"');
const st=(d,w,c,o)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${o?` opacity="${o}"`:''}/>`;
const links=['<g transform="rotate(36 48 41)">',s[6],p8[0]+'/>',`<path fill="#d9c3a6" d="${p9[0]}Z" opacity=".6"/>`,st('M'+p10.slice(0,4).join('M'),2.4,'#24170f'),st('M'+p11[0],.8,'#2c1f17','.6'),'</g>'].join('');
const rechts=['<g transform="rotate(-33 52 41)">',s[7],p8[1]+'/>',`<path fill="#d9c3a6" d="M${p9[1]}" opacity=".6"/>`,st('M'+p10.slice(4).join('M'),2.4,'#24170f'),st('M'+p11[1],.8,'#2c1f17','.6'),'</g>'].join('');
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
