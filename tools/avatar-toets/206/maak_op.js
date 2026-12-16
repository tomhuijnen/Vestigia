const fs=require('fs');
eval(fs.readFileSync('/home/claude/werk/orig-n2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const s=AVATARS_N2['dg-oleanderpijlstaart'].split('\n');
const bloem=(x,y,sc,r)=>`<g transform="translate(${x} ${y}) scale(${sc}) rotate(${r})">`+[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 0C-3 -2 -4.6 -6 -3 -8.6C-1 -10 2.6 -9 3.4 -6.4C3.8 -4 2 -1.6 0 0Z" fill="#f29ac0" stroke="#d66a9a" stroke-width=".5"/>`).join('')+'<circle r="1.8" fill="#fff2b8"/><circle r=".8" fill="#d66a9a"/></g>';
const tak='<path d="M-4 96C6 86 14 76 22 64" fill="none" stroke="#4a5e36" stroke-width="2"/>'
 +'<g fill="#3f6e3a"><path d="M10 82C4 74 2 66 4 58C8 66 10 74 10 82Z"/><path d="M14 78C20 72 28 70 36 72C28 76 20 78 14 78Z"/><path d="M4 92C10 86 18 84 26 86C18 90 10 92 4 92Z"/><path d="M18 70C12 62 12 54 16 48C18 56 18 64 18 70Z"/></g>'
 +'<path d="M7 80C5 72 5 66 6 60M16 77C22 74 28 73 33 73" fill="none" stroke="#6f9a4a" stroke-width=".6"/>';
// vlinder van opzij, kop naar links, hangt stil voor de bloem
const romp='M43 44C45 40 51 38.6 57 39.4C67 40.4 77 43.6 86 48.6C79 52.6 67 55.4 57 55.4C50 55.4 44.6 52.6 43 48Z';
const voorV='M48 42C49 30 56 17 70 6C73.4 5 75.6 7.6 74.6 11C73.6 22 70 34 63 43Z';     // vleugel omhoog
const voorO='M53 48C58 56 64 64 74 70C76 70 77 68 76 66C70 58 64 52 58 46Z';     // vleugel omlaag (waas)
const achter='M58 44C62 40 68 40 72 44C68 48 62 48 58 46Z';
const nieuw=[s[0],tak,
 bloem(24,62,1.15,8),bloem(15,72,.9,-14),bloem(30,74,.8,30),
 // roltong in de bloem
 '<path d="M41 48.6C34 50 28 54 25.4 60.6" fill="none" stroke="#2e3a26" stroke-width=".9" stroke-linecap="round"/>',
 // waas van de neerslag
 `<path fill="url(#{id}v)" fill-opacity=".32" d="${voorO}"/><path d="M56 50C62 58 68 64 75 68" fill="none" stroke="#eef3d8" stroke-opacity=".35" stroke-width="1.4"/>`,
 `<path fill="#557f3c" d="${achter}"/><path d="M61 44C64 43 67 43 70 44" stroke="#d98fb2" stroke-width="1.2" fill="none"/>`,
 `<path fill="url(#{id}v)" d="${romp}"/>`,
 '<path d="M58 40V55M63 40.4V55M68 41.4V54.6M73 42.8V53.6M78 44.6V52" stroke="#e9f0cf" stroke-width=".8" opacity=".4"/>',
 '<path d="M47 41C50 39.6 54 39.4 57 39.6" stroke="#d98fb2" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
 '<path d="M80 50.6L88 52.4L84 49Z" fill="#3f7a3a"/>',
 // kop met groot oog en sprieten
 '<circle cx="42.4" cy="46.4" r="4.4" fill="#4d7f3c"/><circle cx="41" cy="45.6" r="2.3" fill="#1d2a1a"/><circle cx="40.4" cy="45" r=".7" fill="#fff"/>',
 '<path d="M43 42.4C42 38 40 35 37 33.4L35.6 34.2M44.6 42.6C45 38.4 44 35 42 32.6L40.6 33" fill="none" stroke="#2e3a26" stroke-width="1" stroke-linecap="round"/>',
 // bovenste voorvleugel in actie
 `<path fill="url(#{id}v)" d="${voorV}"/><path fill="#2e5a2c" fill-opacity=".55" d="M50 40C52 34 55 29 58 25C62 28 66 30 70 30C68 36 66 40 63 43Z"/>`
 +'<path d="M53.4 31C58 33 63 33.6 69.6 32.4M58.6 22.4C62.6 24 67 24.4 72 23M64 14.6C67 15.8 70.4 15.8 73.6 15" stroke="#eef3d8" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".85"/>'
 +'<path fill="#d98fb2" d="M49 41C49.6 38 51 36 53 35C54 37.6 54 40 53 42.4Z"/><path d="M70.4 8.6C72.4 8 73.6 9.4 73 11C71.4 11.4 70 10.2 70.4 8.6Z" fill="#c88ad1"/>',
 // bewegingsboogjes
 '<g fill="none" stroke="#e8f2ff" stroke-width=".9" stroke-linecap="round" opacity=".55"><path d="M78 8C84 14 86 22 84 30M80 72C86 66 88 58 86 50M86 6C93 14 95 26 92 36"/></g>',
 '<g fill="#fff"><circle cx="82" cy="20" r="0.8"/><circle cx="92" cy="44" r="0.6"/><circle cx="60" cy="8" r="0.6"/></g>'].join('\n');
fs.writeFileSync('oleanderpijlstaart.frag',nieuw);
fs.writeFileSync('over_op.js','()=>{AVATARS_N2["dg-oleanderpijlstaart"]='+JSON.stringify(nieuw)+'}');
