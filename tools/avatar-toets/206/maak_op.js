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
 '<path d="M37.8 50.4C32 52.6 28 56 25.4 60.6" fill="none" stroke="#2e3a26" stroke-width=".9" stroke-linecap="round"/>',
 // waas van de neerslag
 `<path fill="url(#{id}v)" fill-opacity=".32" d="${voorO}"/><path d="M56 50C62 58 68 64 75 68" fill="none" stroke="#eef3d8" stroke-opacity=".35" stroke-width="1.4"/>`,
 `<path fill="#557f3c" d="${achter}"/><path d="M61 44C64 43 67 43 70 44" stroke="#d98fb2" stroke-width="1.2" fill="none"/>`,
 // achterlijf: taps, licht omlaag gebogen, donkerder rugband, schuine lichte band en zachte segmentranden
 '<path fill="#5f8f45" d="M56 42C66 40.6 78 43 88 48.6C86 50.6 82 52 76 53.2C68 55 60 55.6 55 54Z"/>',
 '<path fill="#3f6e33" d="M57 42.4C66 41.4 77 43.6 86.6 47.8C78 46.6 67 46 57 46.8Z"/>',
 '<path fill="#e9eccf" fill-opacity=".55" d="M60 44.6C62 46.6 62.6 50 61.6 54.6L59 54.8C59.6 50.6 59.2 47.4 57.6 45Z"/>',
 '<path d="M65 43.4C66 47 66 50.6 65 54.6M70.4 44C71.4 47.4 71.4 50.6 70.6 54M75.6 45.2C76.4 48 76.4 50.6 75.8 53.2M80.6 46.6C81.2 48.6 81.2 50.4 80.8 52.2" fill="none" stroke="#2e5a2c" stroke-opacity=".45" stroke-width=".8"/>',
 '<path fill="#d98fb2" fill-opacity=".7" d="M62 54.6C66 55 70 54.6 74 53.6C70 56 65 56.6 62 54.6Z"/>',
 // borststuk: dik en rond, groen met roze en witte schubbenvlek
 '<path fill="#4d7f3c" d="M45 46C45 40 50 37 55 37.4C61 37.8 63 42 62.6 46.6C62.2 51.6 58 54.6 53 54.4C48 54.2 45 51 45 46Z"/>',
 '<path fill="#7fb45a" d="M47 44C48 40 52 38.4 56 38.8C53 40.6 50 43 48.6 46.4Z"/>',
 '<path fill="#e9eccf" fill-opacity=".8" d="M50 39.6C52.4 38.6 55 38.6 57 39.4C55 40.2 53 41.4 51.4 43Z"/>',
 '<path fill="#d98fb2" fill-opacity=".8" d="M47.4 50.4C49 52.6 52 53.6 55 53.4C52 54.8 48.6 54.2 46.6 52.4Z"/>',
 // kop: rond, groot donker facetoog, behaarde palpen naar voren, sprieten kort en gehaakt
 '<path fill="#5f8f45" d="M37.6 46.2C37.6 42 40.6 39.8 44 40C47.4 40.2 48.6 43 48.4 46.4C48.2 50 45.6 52 42.4 51.8C39.6 51.6 37.6 49.6 37.6 46.2Z"/>',
 '<ellipse cx="41.6" cy="45" rx="2.8" ry="3" fill="#1d2a1a"/><ellipse cx="42.4" cy="45.4" rx="1.6" ry="1.8" fill="#34452e"/><circle cx="40.8" cy="44" r=".7" fill="#fff"/>',
 '<path fill="#9fb67e" d="M37.8 46.6C36.2 48.2 36.4 50.8 38.4 51.8C40.2 52.6 42.4 52 43 50.4C40.8 50 38.8 48.6 37.8 46.6Z"/>',
  '<path d="M44 40.4C43 37 41 34.6 38 33.4L36.6 34.4M46 40.8C45.8 37.4 44.6 35 42.6 33.2L41.2 33.8" fill="none" stroke="#c9c3a0" stroke-width=".8" stroke-linecap="round"/>',
 // bovenste voorvleugel in actie
 `<path fill="url(#{id}v)" d="${voorV}"/><path fill="#2e5a2c" fill-opacity=".55" d="M50 40C52 34 55 29 58 25C62 28 66 30 70 30C68 36 66 40 63 43Z"/>`
 +'<path d="M53.4 31C58 33 63 33.6 69.6 32.4M58.6 22.4C62.6 24 67 24.4 72 23M64 14.6C67 15.8 70.4 15.8 73.6 15" stroke="#eef3d8" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".85"/>'
 +'<path fill="#d98fb2" fill-opacity=".7" d="M50 41.4C50.4 39.4 51.4 38 52.8 37.4C53.4 39 53.2 40.6 52.6 42Z"/><path d="M70.4 8.6C72.4 8 73.6 9.4 73 11C71.4 11.4 70 10.2 70.4 8.6Z" fill="#c88ad1"/>',
 // bewegingsboogjes
 '<g fill="none" stroke="#e8f2ff" stroke-width=".9" stroke-linecap="round" opacity=".55"><path d="M78 8C84 14 86 22 84 30M80 72C86 66 88 58 86 50M86 6C93 14 95 26 92 36"/></g>',
 '<g fill="#fff"><circle cx="82" cy="20" r="0.8"/><circle cx="92" cy="44" r="0.6"/><circle cx="60" cy="8" r="0.6"/></g>'].join('\n');
fs.writeFileSync('oleanderpijlstaart.frag',nieuw);
fs.writeFileSync('over_op.js','()=>{AVATARS_N2["dg-oleanderpijlstaart"]='+JSON.stringify(nieuw)+'}');
