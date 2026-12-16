const fs=require('fs');
eval(fs.readFileSync('/home/claude/werk/orig-n2.js','utf8').replace('const AVATARS_N2','global.AVATARS_N2'));
const s=AVATARS_N2['bosbeekjuffer'].split('\n');
const stengel='<path d="M12 104C18 70 26 40 40 -4" fill="none" stroke="#5f8a3e" stroke-width="3.4" stroke-linecap="round"/><path d="M13.6 104C19.4 70 27.4 40 41.4 -4" fill="none" stroke="#9cc46a" stroke-width=".9" stroke-opacity=".7"/>'
 +'<path fill="#6f9a4a" d="M22 62C30 50 42 46 54 46C42 50 32 56 24 68Z"/>';
// mannetje: kop links bij de stengel, vleugels dicht omhoog, achterlijf boog naar rechts en omlaag
const mAch='M40 31C56 32 70 40 72 52C73 60 68 66 61 68';
const mVl='M37 25C44 16 56 8 70 4C72 5 71 8 68 10C58 16 48 22 40 28Z';
// vrouwtje: hangt onder hem, achterlijf krult naar voren en omhoog naar zijn tweede segment
const vAch='M53 72C44 80 32 78 29 68C27 58 32 44 42 35';
const vVl='M55 73C50 79 44 84 36 87C34 87.6 33 86 34.4 84.6C40 81 46 76 52 71Z';
const rand=(d,w)=>`<path d="${d}" fill="none" stroke="var(--av-bg)" stroke-width="${w}" stroke-linecap="round"/>`;
const ring=(d,c)=>`<path d="${d}" fill="none" stroke="${c}" stroke-opacity=".45" stroke-width="3" stroke-dasharray=".7 4.6"/>`;
const poten=(x,y,tx)=>`<path d="M${x} ${y}L${tx} ${y-2}M${x+1.4} ${y+.6}L${tx+.6} ${y+2.4}M${x+2.6} ${y+.4}L${tx+1.6} ${y+5}" fill="none" stroke="#1f3428" stroke-width=".8" stroke-linecap="round"/>`;
const nieuw=[...s.slice(0,8),stengel,
 // onderlaag in spelerskleur-achtergrond voor een rand
 `<path fill="var(--av-bg)" d="${mVl}" stroke="var(--av-bg)" stroke-width="2"/><path fill="var(--av-bg)" d="${vVl}" stroke="var(--av-bg)" stroke-width="2"/>`,
 rand(mAch,6.4),rand(vAch,6.4),
 // vleugels
 `<path fill="#1f3428" fill-opacity=".86" d="${mVl}"/><path fill="url(#{id}mg)" fill-opacity=".4" d="${mVl}"/><path d="M40 26C50 18 60 11 69 6" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width=".9"/>`,
 `<path fill="#8a6a3a" fill-opacity=".6" d="${vVl}"/><path d="M53.4 72.4C48 78 43 82 36 85.4" fill="none" stroke="#5a4426" stroke-opacity=".6" stroke-width=".8"/><ellipse cx="37.6" cy="85" rx="1.6" ry=".9" fill="#fff" transform="rotate(-30 37.6 85)"/>`,
 // achterlijven
 `<path d="${vAch}" fill="none" stroke="#3fa36a" stroke-width="4" stroke-linecap="round"/><path d="${vAch}" fill="none" stroke="#a6f0c0" stroke-opacity=".5" stroke-width=".8" transform="translate(-.6 -.4)"/>`+ring(vAch,'#1f3428'),
 `<path d="${mAch}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="${mAch}" fill="none" stroke="url(#{id}mg)" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>`+ring(mAch,'#1f3428'),
 // borststukken en koppen
 `<ellipse cx="37" cy="28.6" rx="4.6" ry="3.4" transform="rotate(30 37 28.6)" fill="var(--av-bg)"/><ellipse cx="37" cy="28.6" rx="3.8" ry="2.7" transform="rotate(30 37 28.6)" fill="currentColor"/><ellipse cx="37" cy="28.6" rx="3.8" ry="2.7" transform="rotate(30 37 28.6)" fill="url(#{id}mg)" fill-opacity=".55"/>`,
 '<circle cx="32" cy="25.4" r="2.8" fill="var(--av-bg)"/><circle cx="32" cy="25.4" r="2.2" fill="currentColor"/><circle cx="31.2" cy="25" r="1.3" fill="#1f3428"/><circle cx="30.8" cy="24.6" r=".4" fill="#fff"/>',
 poten(36,31,28.6),
 `<ellipse cx="57" cy="70" rx="4.4" ry="3.2" transform="rotate(-30 57 70)" fill="var(--av-bg)"/><ellipse cx="57" cy="70" rx="3.6" ry="2.5" transform="rotate(-30 57 70)" fill="#3fa36a"/>`,
 '<circle cx="61.6" cy="67.4" r="2.6" fill="var(--av-bg)"/><circle cx="61.6" cy="67.4" r="2" fill="#3fa36a"/><circle cx="62.4" cy="67" r="1.2" fill="#1f3428"/><circle cx="62.8" cy="66.6" r=".4" fill="#fff"/>',
 '<path d="M56 72.4L54 77M57.6 72.6L57.4 77.6M59 72L60.6 76.6" fill="none" stroke="#1f3428" stroke-width=".8" stroke-linecap="round"/>',
 s[39]].join('\n');
fs.writeFileSync('bosbeekjuffer.frag',nieuw);
fs.writeFileSync('over_bj.js','()=>{AVATARS_N2["bosbeekjuffer"]='+JSON.stringify(nieuw)+'}');
