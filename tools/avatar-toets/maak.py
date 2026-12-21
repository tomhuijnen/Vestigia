import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from poot import poot as P, rand
VR=[(31.4,36.8),(38,35.2),(46,36.8),(54,40.4),(61,44.8),(65.4,48.6)]; VB=[12,14.6,12.6,12.2,14,11]
import json, pathlib

def schuif(pts, dx, dy): return [(x + dx, y + dy) for x, y in pts]

# ---------------- vos ----------------
# gestrekte duik: rechte, licht gebogen rug van heup (linksboven) naar schouder, kop van opzij gedraaid naar de sneeuw
KOP = '''<path fill="#3a2219" d="M-.4 -6C.4 -10.6 2 -14 4 -16C5 -12.6 5.4 -9.4 5 -6.4Z"/>
<path fill="url(#{id}v)" d="M-7 -4C-4 -8.4 3 -8.6 7.4 -5.6C10.6 -4 14 -3.4 16.8 -2.8C18.8 -2.4 19.8 -.8 19.6 .8C19.4 2.4 18 3 16.4 3.2C13 3.8 10 4.2 7 4.6C3 6.6 -3 7.6 -7 5.2C-9.2 2.2 -9.2 -1.6 -7 -4Z"/>
<path fill="#f8f0e6" d="M17.4 3C14 3.8 10.6 4.2 7 4.6C3 6.6 -3 7.6 -7 5.2C-4 5.2 0 4.4 3.4 3.8C8 3.2 13 3 17.4 3Z"/>
<path fill="#d4642a" d="M-6.6 -4.6C-7 -10.6 -4.6 -15.4 -1.6 -18.4C.6 -14.4 1.6 -10.2 1.2 -6.2Z"/><path fill="#3a2219" d="M-2.6 -17.2L-1.6 -18.4C-.8 -17 -.2 -15.4 .2 -14Z"/><path fill="#f3d9c2" d="M-4.6 -6.4C-4.6 -10 -3.4 -13 -1.8 -15C-.6 -12.4 -.2 -9.4 -.6 -6.6Z"/>
<path d="M10 -2.4C7.6 -2.8 5.6 -3 3.6 -2.6" fill="none" stroke="#7a3412" stroke-width=".7" stroke-linecap="round"/>
<path fill="#f6bb33" d="M2.6 -3.4C3.6 -4.8 5.6 -5 7 -4C5.8 -2.8 4 -2.4 2.6 -3.4Z"/><path fill="#1a120d" d="M4.2 -3.2C4.6 -4.2 5.4 -4.4 5.8 -4C5.6 -3.4 5 -3 4.2 -3.2Z"/>
<ellipse cx="18.6" cy="-.4" rx="1.9" ry="1.7" fill="#1a120d"/>
<path d="M17.6 2.2C14 3 10 3.4 7 3.9" fill="none" stroke="#2b1d17" stroke-width=".6" stroke-linecap="round"/>
<path fill="#f8f0e6" d="M-6.4 4.4L-9.6 7.4L-6.4 6.8L-8 9.4L-4.4 7.4L-4.4 9.4L-2 6.6Z"/>'''
T = 'translate(70.4 50.6) rotate(58)'
KOPV = 'M-7 -4C-4 -8.4 3 -8.6 7.4 -5.6C10.6 -4 14 -3.4 16.8 -2.8C18.8 -2.4 19.8 -.8 19.6 .8C19.4 2.4 18 3 16.4 3.2C13 3.8 10 4.2 7 4.6C3 6.6 -3 7.6 -7 5.2C-9.2 2.2 -9.2 -1.6 -7 -4Z'
OORV = 'M-6.6 -4.6C-7 -10.6 -4.6 -15.4 -1.6 -18.4C.6 -14.4 1.6 -10.2 1.2 -6.2Z'
VR=[(33.6,35.8),(39,34.4),(46,35.8),(54,39.6),(61,44.6),(65.4,48.6)]; VB=[9.6,13.4,12.6,12.2,14,11]
STA=[(34,37),(27.4,31.6),(21.6,28.8),(15.6,27.8)]; STB=[6.6,10,8.6,2.6]
ACH=[(41,33.6),(38.4,39.6),(34.4,45.4),(29.6,50.6),(25.4,55),(23,57.6)]; ACB=[3,10.4,6.6,3.6,2.6,2.4]
VOO=[(58,41),(61,46.4),(63,52),(65.4,57),(67.6,61),(69.4,64)]; VOB=[3,7.4,4.6,3,2.6,2.4]
NEK=[(59,40),(64.6,44.4),(69,48.4)]; NEB=[5,11,10]
vos = f'''<defs><linearGradient id="{{id}}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e49b98"/><stop offset=".5" stop-color="#f4c3a4"/><stop offset=".68" stop-color="#fde3c4"/></linearGradient>
<radialGradient id="{{id}}z" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6dc"/><stop offset=".35" stop-color="#ffe9bd" stop-opacity=".9"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>
<linearGradient id="{{id}}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf4ef"/><stop offset="1" stop-color="#dccbe0"/></linearGradient>
<filter id="{{id}}b2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.8"/></filter>
<filter id="{{id}}b1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".7"/></filter>
<clipPath id="{{id}}fx"><path d="{P(STA,STB,kap0=False)}"/><path d="{P(VR,VB)}"/><path d="{P(ACH,ACB)}"/><path d="{P(VOO,VOB)}"/><path d="{P(NEK,NEB)}"/><path transform="{T}" d="{KOPV}"/><path transform="{T}" d="{OORV}"/></clipPath><clipPath id="{{id}}kp"><path d="{KOPV}"/><path d="{OORV}"/></clipPath></defs>
<path fill="url(#{{id}}l)" d="M0 0H100V70H0Z"/>
<circle cx="46" cy="67" r="24" fill="url(#{{id}}z)"/><circle cx="46" cy="67" r="7.5" fill="#fff7e2"/>
<path fill="#b6a0bb" opacity=".75" d="M-2 68C6 66 10 63 14 64C18 61 22 64 26 63C30 65 36 65 40 66H60C64 65 70 64 74 64.6C78 62 83 64.6 87 63.6C92 64.6 96 66.6 102 67V72H-2Z"/>
<path fill="url(#{{id}}s)" d="M-2 70C20 67 40 69.6 60 68.6C76 67.8 90 68.4 102 70V102H-2Z"/>
<g fill="none" stroke="#c9b5d4" stroke-linecap="round" opacity=".7"><path d="M8 80C20 78 30 79 40 81M56 86C68 84 80 84 92 86M20 92C30 90.6 40 91 48 92.6" stroke-width="1"/></g>
<path fill="#b8a1c4" opacity=".5" d="M58 77C66 75 76 75 86 77.6C76 79.2 66 79 58 77Z"/>
<path fill="#8f3a16" d="{P([(38,38),(34.4,44),(30.6,49),(27,53.6),(24.6,56.4)],[3,8,4.4,2.6,2.4])}"/>
<path fill="#2b1d17" d="{P([(31.6,48),(27,53.6),(24.6,56.4)],[3.6,2.6,2.4])}"/>
<path fill="#2e1e17" d="{P([(61,44),(64.6,51),(68,57.4),(71.4,62)],[3,4.6,2.8,2.4])}"/>
<path fill="#3a2219" transform="{T}" d="M-.4 -6C.4 -10.6 2 -14 4 -16C5 -12.6 5.4 -9.4 5 -6.4Z"/>
<g clip-path="url(#{{id}}fx)">
<path fill="#d9692c" d="M0 0H100V100H0Z"/>
<g filter="url(#{{id}}b2)" fill="none" stroke-linecap="round">
<path d="M14 25C20 25 26 27 31 30.4C37 28 45 29 52 32.6C58 35.6 63 39.6 67 43.4" stroke="#a03d14" stroke-width="7" opacity=".55"/>
<path d="M33 44.4C40 47.6 48 48.6 55 50C60 51 63 52.6 65 54" stroke="#f7b67e" stroke-width="6" opacity=".85"/>
<path d="M22 33C26 35 30 37.6 33 40.6" stroke="#f3a76a" stroke-width="4" opacity=".6"/>
<path d="M43.6 33.6C40.8 37.6 38.8 41.4 37.6 45.6" stroke="#a8441a" stroke-width="2.6" opacity=".55"/>
<path d="M57.4 38.4C57 42 58 45.6 60.4 48.6" stroke="#a8441a" stroke-width="2.4" opacity=".45"/>
<path d="M63.6 44.6C66 45.6 68 47.2 69.4 49.4" stroke="#fbeee2" stroke-width="3.4" opacity=".9"/>
</g>
<circle cx="15.6" cy="27.8" r="4.6" fill="#fbf3ea" filter="url(#{{id}}b1)"/>
<g filter="url(#{{id}}b1)" fill="none" stroke="#25160f" stroke-linecap="round"><path d="M30.4 49.2L21.6 59" stroke-width="7"/><path d="M63.6 54L71.6 67" stroke-width="7"/></g>
<g transform="{T}"><g clip-path="url(#{{id}}kp)">
<path d="M-5 -6.6C1 -8.4 8 -6.4 17 -3.4" fill="none" stroke="#a8441a" stroke-width="3" opacity=".45" filter="url(#{{id}}b1)"/>
<path fill="#fbf3ea" filter="url(#{{id}}b1)" d="M-9 3.4C-4 3.6 2 3.6 7.6 3.4C12 3.2 16 2.6 20 2L21 8L-9 9Z"/>
<path d="M-6.6 -9C-5.4 -13 -3.6 -16 -1.6 -18.4" fill="none" stroke="#2b1a12" stroke-width="3.6" stroke-linecap="round" filter="url(#{{id}}b1)"/>
</g></g></g>
<g transform="{T}">
<path fill="#f3d9c2" d="M-4.6 -6.4C-4.6 -10 -3.4 -13 -1.8 -15C-.6 -12.4 -.2 -9.4 -.6 -6.6Z" opacity=".85"/>
<path d="M10 -2.6C7.6 -3 5.6 -3.2 3.6 -2.8" fill="none" stroke="#7a3412" stroke-width=".7" stroke-linecap="round"/>
<path fill="#f6bb33" d="M2.6 -3.4C3.6 -4.8 5.6 -5 7 -4C5.8 -2.8 4 -2.4 2.6 -3.4Z"/><path fill="#1a120d" d="M4.2 -3.2C4.6 -4.2 5.4 -4.4 5.8 -4C5.6 -3.4 5 -3 4.2 -3.2Z"/>
<ellipse cx="18.6" cy="-.4" rx="1.9" ry="1.7" fill="#1a120d"/>
<path d="M17.6 2.2C14 3 10 3.4 7 3.9" fill="none" stroke="#2b1d17" stroke-width=".6" stroke-linecap="round"/>
<path fill="#f8f0e6" d="M-6.4 4.4L-9.6 7.4L-6.4 6.8L-8 9.4L-4.4 7.4L-4.4 9.4L-2 6.6Z"/></g>
<g fill="#fffaf6"><circle cx="77" cy="70.4" r="1.8"/><circle cx="83.6" cy="68.4" r="1.3"/><circle cx="86" cy="65.4" r=".9"/><circle cx="73" cy="67.4" r=".9"/><circle cx="80.6" cy="72" r="2"/></g>'''

# ---------------- ree ----------------
rv = [(43,52.4),(39,56.6),(36,60.4),(38.6,63.6),(41.2,66.2)]; rvb = [5.2,3.4,2.6,2,2]
ra = [(70,50),(75,55),(78.6,59.4),(83.4,62.4),(88,64.2)]; rab = [11,6.4,3,2.2,2]
ree = f'''<defs><linearGradient id="{{id}}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7b85a"/><stop offset=".55" stop-color="#f3d68f"/><stop offset="1" stop-color="#f8e8b8"/></linearGradient>
<radialGradient id="{{id}}z" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff8dc"/><stop offset="1" stop-color="#fff8dc" stop-opacity="0"/></radialGradient>
<linearGradient id="{{id}}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#97451b"/><stop offset=".6" stop-color="#b8642c"/><stop offset="1" stop-color="#cf8e56"/></linearGradient>
<linearGradient id="{{id}}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a345"/><stop offset="1" stop-color="#8f8a3a"/></linearGradient></defs>
<path fill="url(#{{id}}l)" d="M0 0H100V100H0Z"/>
<circle cx="74" cy="24" r="20" fill="url(#{{id}}z)"/><circle cx="74" cy="24" r="6.5" fill="#fffbe8"/>
<path fill="#a3a25e" opacity=".55" d="M-2 66C8 60 16 62 22 58C30 60 36 56 44 58C52 55 60 59 68 57C76 59 84 55 92 58C96 59 100 60 102 61V70H-2Z"/>
<path fill="url(#{{id}}g)" d="M-2 72C20 68 40 70 60 69C76 68 90 70 102 72V102H-2Z"/>
<g fill="none" stroke-linecap="round"><path d="M10 100C10 90 12 80 16 72M18 100C17 90 18 82 22 74M30 100C30 92 28 84 26 76M44 100C44 90 46 82 50 75M58 100C58 92 56 84 52 77M66 100C68 90 70 82 74 76M80 100C80 92 82 84 86 78M90 100C90 92 88 86 86 80" stroke="#b0913a" stroke-width="1.6"/></g>
<path fill="#7e3a17" d="{P(schuif(ra,-3,1.6),[9,5.6,2.8,2,1.9],kap0=False)}"/>
<path fill="#7e3a17" d="{P(schuif(rv,3.4,.6),[4.6,3,2.4,1.9,1.9])}"/>
<path fill="#241812" d="{P(schuif(ra[-2:],-3,1.6),[2,1.9])}"/><path fill="#241812" d="{P(schuif(rv[-2:],3.4,.6),[1.9,1.9])}"/>
<path fill="url(#{{id}}v)" d="{P([(45,47),(37.6,40.6),(33.4,35.4),(30.6,31.4)],[14,10.4,8.6,8],kap0=False)}"/>
<path fill="url(#{{id}}v)" d="M40 44C48 40 62 40 72 42C78 43 80 48 78 53C74 57 66 58 56 57C48 57 40 57 37 54C35 50 36 46 40 44Z"/>
<path fill="url(#{{id}}v)" d="{P([(64,46),(69,49.6)]+ra[1:],[3,12]+rab[1:])}"/>
<path fill="#241812" d="{P(ra[-2:],[2.2,2])}"/>
<path fill="#efd8b4" d="M74.4 43.4C78 44.6 79.6 48.6 78.2 52.6C76.4 50 75.4 46.8 74.4 43.4Z"/>
<path fill="#dcae7c" opacity=".75" d="M42 55.2C50 56.6 60 56.8 70 55.4C64 57.8 52 58.2 42 55.2Z"/>
<path fill="#a95a28" d="{P([(45,48),(43.6,52)]+rv[1:],[2,5.6]+rvb[1:])}"/>
<path fill="#241812" d="{P(rv[-2:],[2,2])}"/>
<g transform="translate(27 30) scale(1.2) translate(-27 -30)">
<path fill="#8a3f18" d="M31.4 26C33 20.4 37.4 17.6 41 17.4C40 21.4 37 25.4 33 27.6Z"/><path fill="#e8c9a4" d="M33.4 25.4C34.8 22 37.2 20 39.4 19.4C38.4 22 36.4 24.4 34 26Z"/>
<g fill="none" stroke-linecap="round"><path d="M29.4 25L28.2 15.4M28.6 19.4L25.6 17.6M28.3 16.6L30.6 14.2M32 24.4L33.4 15.6M33.1 19L36 17.8" stroke="#e9dcc0" stroke-width="1.4"/></g>
<path fill="#d9c7a2" d="M28 24.6C28.6 23.4 30 23.2 30.6 24.4ZM31 24.4C31.6 23.2 33 23.2 33.4 24.4Z"/>
<path fill="url(#{{id}}v)" d="M27 25C31 23.5 35 25 35.5 28.6C35.8 31 34 32.6 31.6 33.4C28 34.4 24 36 20.6 37C18.6 37.4 17.6 36 18.4 34.6C20.4 31 23.4 26.6 27 25Z"/>
<path fill="#f3e6d2" d="M20.6 37C23 36.4 26 35.2 28 34.4C26 36.4 23 37.8 20.6 37Z"/>
<path fill="#f3e6d2" d="M20.2 32.6C21 32 22 31.8 22.8 32.4C22 33.4 21 33.6 20.2 32.6Z"/>
<ellipse cx="19.4" cy="35" rx="1.6" ry="1.4" fill="#1d1410"/>
<circle cx="28.4" cy="28.4" r="1.7" fill="#1d1410"/><circle cx="28.9" cy="27.9" r=".55" fill="#fff"/></g>
<g fill="none" stroke-linecap="round"><path d="M4 100C4 92 2 86 0 80M24 100C24 92 22 86 18 80M36 100C36 90 38 84 42 76M50 100C52 92 54 86 58 82M72 100C72 92 74 86 76 80M86 100C88 94 92 88 96 84" stroke="#d6b552" stroke-width="1.8"/></g>
<g fill="#e3c56a"><ellipse cx="42" cy="76" rx="1" ry="2.6" transform="rotate(20 42 76)"/><ellipse cx="18" cy="80" rx="1" ry="2.6" transform="rotate(-30 18 80)"/><ellipse cx="58" cy="82" rx="1" ry="2.4" transform="rotate(30 58 82)"/><ellipse cx="96" cy="84" rx="1" ry="2.4" transform="rotate(40 96 84)"/></g>'''

# ---------------- lynx ----------------
lynx = f'''<defs><linearGradient id="{{id}}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26355a"/><stop offset=".55" stop-color="#4c5f8c"/><stop offset=".75" stop-color="#8d9cc2"/></linearGradient>
<linearGradient id="{{id}}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2fa"/><stop offset="1" stop-color="#b9c5df"/></linearGradient>
<linearGradient id="{{id}}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7650"/><stop offset=".45" stop-color="#c7a275"/><stop offset="1" stop-color="#eddcc0"/></linearGradient>
<linearGradient id="{{id}}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c19c70"/><stop offset="1" stop-color="#e4cfae"/></linearGradient></defs>
<path fill="url(#{{id}}l)" d="M0 0H100V100H0Z"/>
<g fill="#1d2945"><path d="M8 68V62L1 62L6 55L2 55L7 46L4 46L9 35L14 46L11 46L16 55L12 55L17 62L10 62V68Z"/><path d="M90 68V61L84 61L89 53L86 53L90 44L87 44L91.6 33L96 44L93 44L97 53L94 53L99 61L92 61V68Z"/></g>
<g fill="#34446e"><path d="M60 64V60L55 60L58.6 54.6L56 54.6L60 47L64 54.6L61.4 54.6L65 60L61.4 60V64Z"/><path d="M42 64V61L38.4 61L41 57L39 57L42.4 51L45.8 57L43.8 57L46.4 61L43 61V64Z"/></g>
<path fill="url(#{{id}}s)" d="M-2 65C20 62.6 40 64.6 60 63.6C76 62.6 90 64 102 65.6V102H-2Z"/>
<path fill="#a9b6d4" opacity=".55" d="M24 73.4C40 71.4 64 71.4 80 73.6C64 75.4 40 75.4 24 73.4Z"/>
<g transform="translate(52 72) scale(1.14) translate(-52 -72)">
<path fill="#a07c55" d="{P([(70,44),(72,49),(73.4,57),(70.6,63.6),(73.4,71)],[3,10.4,6.6,4.8,4.6])}"/>
<ellipse cx="74.4" cy="71.8" rx="3.6" ry="1.9" fill="#c9ad86"/>
<path fill="#c8a578" d="{P([(72,46.4),(77,46.6),(80.6,48)],[5.4,5,3.8],kap0=False)}"/>
<path fill="#16120f" d="{P([(78.8,47.2),(80.6,48.1)],[3.8,3.2],kap0=False)}"/>
<path fill="url(#{{id}}v)" d="M34 50C35 43 39 39.6 44 39.6C49 39.6 52.6 41.4 56.6 41.4C60.6 41.4 63.6 39.6 67.6 39.8C72.6 40.2 75 44.6 74 50C73.2 54.6 70 57.6 65 58.2C58 59 50 59.4 44 58.8C38.6 58.4 33.6 55.6 34 50Z"/>
<path fill="url(#{{id}}p)" d="{P([(64,43),(67.6,48.6),(67.4,56),(63.8,62.4),(66.4,71)],[3,13,8,5.2,5])}"/>
<ellipse cx="67.4" cy="71.8" rx="4" ry="2.1" fill="#e0caa6"/>
<path fill="url(#{{id}}p)" d="{P([(44,47),(41.4,51.4),(40.4,60),(39.4,67.6),(38.8,71.4)],[3,10,6.4,5.4,5.2])}"/>
<ellipse cx="37.8" cy="72" rx="4.4" ry="2.2" fill="#e0caa6"/>
<g fill="#5e4129" opacity=".75"><ellipse cx="46" cy="44.6" rx="1.2" ry=".9"/><ellipse cx="51" cy="47" rx="1.1" ry=".8"/><ellipse cx="56.6" cy="46.4" rx="1.2" ry=".9"/><ellipse cx="62" cy="44.4" rx="1.1" ry=".8"/><ellipse cx="68" cy="43.4" rx="1.2" ry=".9"/><ellipse cx="71.4" cy="48" rx="1" ry=".8"/><ellipse cx="53.6" cy="51.6" rx="1.1" ry=".8"/><ellipse cx="59" cy="51" rx="1.2" ry=".8"/><ellipse cx="48" cy="51.6" rx="1.1" ry=".8"/><ellipse cx="42" cy="46.4" rx="1" ry=".8"/><ellipse cx="56" cy="55.4" rx=".9" ry=".6"/><ellipse cx="66" cy="60" rx=".9" ry=".6"/></g>
<g transform="translate(37 52) scale(.9) translate(-33 -52)">
<path fill="#9a7650" d="M25.6 44.6L29.4 36.4L31.4 45.6Z"/><path d="M29.4 37L30.6 31.4" stroke="#14110e" stroke-width="1.2" stroke-linecap="round"/>
<path fill="#eddcc0" d="M21.6 59.4L19 67.4L23.4 62.6L25.4 68L27.6 62L30 66L31 58.6Z"/>
<path fill="url(#{{id}}v)" d="M33 47.6C29 44 24 43.4 19.6 45C15.4 46.6 13 50.4 13.2 54.4C13.4 58.4 16 61.4 20 62C25 62.8 30 60.6 33.6 57.4Z"/>
<path fill="#b48c60" d="M18.6 45.8L20.6 35.8L26 44.6Z"/><path fill="#16120f" d="M20.4 37L20.6 35.8L22.6 40Z"/><path d="M20.6 36.4L19.8 30.4" stroke="#14110e" stroke-width="1.2" stroke-linecap="round"/>
<path fill="#f6eedf" d="M13.2 54.4C13.4 58.4 16 61.4 20 62C22.6 62.4 25 62 27.2 61C23.4 60.2 19.6 58.2 17.4 55C16 54.4 14.4 54.2 13.2 54.4Z"/>
<path fill="#f6eedf" d="M16.6 50.4C17.6 49 19.6 48.6 21 49.4C19.6 50.4 18 50.8 16.6 50.4Z"/>
<ellipse cx="19.4" cy="51.6" rx="2.5" ry="1.6" fill="#dcd650"/><ellipse cx="19.2" cy="51.6" rx=".7" ry="1.4" fill="#14110e"/><circle cx="19.9" cy="51" r=".45" fill="#fff"/>
<path d="M16.4 52.8C16.2 54.8 17 56.6 18.8 57.6M21.8 50.6L25.6 49.4M22 53.4L26 55" fill="none" stroke="#3a2a1d" stroke-width=".7" stroke-linecap="round"/>
<path fill="#8e5a4a" d="M13.2 53.2C14.2 52.4 15.6 52.4 16 53.4C15.2 54.4 14 54.4 13.2 53.2Z"/>
<path d="M17 56L10.6 54.4M17.2 56.8L11.2 58" stroke="#f6f0e6" stroke-width=".45" stroke-linecap="round" opacity=".85"/></g>
<path fill="url(#{{id}}p)" d="{P([(41,50),(37.4,56.6),(34.4,61.6),(32,65.4)],[4,8,5.6,5])}"/>
<path d="M40.6 53C38.8 56.6 36.6 60 34.6 62.6" fill="none" stroke="#8a6a48" stroke-width=".6" stroke-linecap="round" opacity=".6"/>

<ellipse cx="31" cy="66.6" rx="3.8" ry="2.3" fill="#e4cfae" transform="rotate(-25 31 66.6)"/><path d="M28.4 67.8l.8 -1.2M30.4 68.6l.6 -1.2M32.4 68.4l.4 -1.2" stroke="#9a7a58" stroke-width=".5" stroke-linecap="round"/>
</g>
<path fill="#eef2fa" d="M28 72C31 70.4 36 70 40 71.6C42 71 45 71.4 47 72.6C42 73.8 32 73.8 28 72ZM62 72C65 70.6 69 70.4 73 71.4C76 70.8 79 71.6 82 72.8C76 73.8 66 73.8 62 72Z"/>
<g fill="#fff" opacity=".9"><circle cx="30" cy="14" r=".9"/><circle cx="46" cy="10" r=".7"/><circle cx="62" cy="18" r="1"/><circle cx="78" cy="14" r=".8"/><circle cx="40" cy="26" r=".7"/><circle cx="54" cy="30" r=".9"/><circle cx="24" cy="24" r=".7"/><circle cx="72" cy="32" r=".7"/><circle cx="48" cy="36" r=".6"/><circle cx="84" cy="26" r=".6"/><circle cx="18" cy="40" r=".6"/></g>'''

# ---------------- kleine vliegenvanger ----------------
# kleine ronde kop, compact lijf; één vleugel in opslag, aan de rug vast; slanke handpennen
kv = f'''<defs><linearGradient id="{{id}}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d3ea"/><stop offset=".7" stop-color="#d9ecec"/><stop offset="1" stop-color="#e8f2df"/></linearGradient>
<linearGradient id="{{id}}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#978a7d"/><stop offset=".45" stop-color="#b3a798"/><stop offset=".75" stop-color="#e6dfd2"/><stop offset="1" stop-color="#f3eee5"/></linearGradient>
<radialGradient id="{{id}}t" cx=".6" cy=".3" r=".8"><stop offset="0" stop-color="#f6a05a"/><stop offset="1" stop-color="#dc5a2a"/></radialGradient>
<linearGradient id="{{id}}w" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#93857a"/><stop offset="1" stop-color="#6c6157"/></linearGradient></defs>
<path fill="url(#{{id}}l)" d="M0 0H100V100H0Z"/>
<g fill="#b9dc8c" opacity=".45"><circle cx="86" cy="62" r="9"/><circle cx="14" cy="46" r="6"/><circle cx="68" cy="88" r="8"/><circle cx="90" cy="42" r="4.6"/></g>
<g fill="#d6eeb2" opacity=".55"><circle cx="80" cy="74" r="5"/><circle cx="24" cy="90" r="6"/><circle cx="10" cy="62" r="4"/></g>
<path d="M58 99C66 90 76 84 96 80" fill="none" stroke="#6d5442" stroke-width="2.6" stroke-linecap="round"/>
<path fill="#9fc46e" d="M74 85C76 79 82 77 86 78C84 83 79 86 74 85Z"/><path fill="#b4d483" d="M86 81C90 76 96 76 98 78C95 82 90 83 86 81Z"/>
<path fill="#1f1f1f" d="M36 56.4L19 65.6C17.4 70.2 19.4 75.2 24 77.2L40 61.6Z"/>
<path fill="#f6f6f1" d="M34.6 57.2L24.2 63L25.8 66L36.8 59.6ZM38.4 60.6L28.4 71.8L31.2 73.2L40 62.4Z"/>
<path fill="#5d544b" d="M53 33C49.6 27.4 46 22.4 41.6 18.4C38.6 15.8 35.4 14.2 32.4 13.8C31 13.6 30.6 14.8 31.4 15.8C31 17.6 30.4 19.6 31.2 21C30.2 22.8 30.4 25 31.6 26.4C31.2 28.4 32 30.4 33.8 31.6C34 33.6 35.6 35.4 38 36.2C38.8 38 40.6 39.2 43 39.4C45.6 40.6 48.2 41 50.6 40.6Z"/>
<path fill="url(#{{id}}w)" d="M53 33C50 28.6 46.4 24.6 42.4 21.6C40.8 24.6 40.6 28.6 42 32.6C43.6 36.6 47 39.6 50.6 40.6Z"/>
<path fill="#d8ccb8" opacity=".75" d="M42.4 21.6C44.8 23.4 47.4 25.8 49.6 28.4C47 28 44.4 27.4 42 26.4C41.8 24.8 42 23.2 42.4 21.6Z"/>
<g fill="none" stroke="#3f3832" stroke-width=".55" stroke-linecap="round" opacity=".7"><path d="M41 21C37.6 19 34.6 18 31.4 17.8M40.8 25C37.4 23.6 34.4 22.8 31.4 22.6M41.2 29.4C38.4 28.6 35.6 28.2 32.6 28.4M42.6 33.6C40.4 33.6 38 33.8 35.6 34.6M45 37.4C43.4 37.8 41.8 38.4 40.4 39"/></g>
<path fill="url(#{{id}}b)" d="M55 27C51 30 47.6 35 44.6 40C40.6 46 36 52 33 57.6C35.6 61.6 41 62 47 59.6C55 56.4 62 50 66 43C68.4 39 69.8 35 69.4 31C69 25.6 65.6 22.4 61.6 22.4C58.6 22.4 56.4 24.4 55 27Z"/>
<path fill="url(#{{id}}t)" d="M69.4 32.4C69.6 37 68 41 65 44.4C62.6 46.6 60 46.8 58.8 45.2C61.6 42.6 64 38.6 65.2 33.8Z"/>
<path fill="#2a2420" d="M68.4 27.4L75.8 25.8L69.2 29.8Z"/><path fill="#2a2420" d="M69.2 30.6L75.2 31.4L69 31.9Z"/>
<circle cx="64.2" cy="28.6" r="2.9" fill="#f4f1e8"/><circle cx="64.4" cy="28.6" r="1.9" fill="#121212"/><circle cx="64.9" cy="28" r=".6" fill="#fff"/>
<path d="M47 59.8L46 62.4M50 58.6L49.4 61.2" stroke="#3a302a" stroke-width="1.2" stroke-linecap="round"/>
<g transform="translate(81.6 26.4)"><ellipse cx="0" cy="0" rx="2" ry="1.2" fill="#2b2a26"/><ellipse cx="-.6" cy="-1.9" rx="2.2" ry="1.1" fill="#fff" opacity=".8" transform="rotate(-25)"/><ellipse cx="1.1" cy="-1.7" rx="1.9" ry=".95" fill="#fff" opacity=".65" transform="rotate(20)"/></g>'''


uit = "/* Update 173, groep 4 */\nObject.assign(AVATARS_N2, " + json.dumps({"kleine-vliegenvanger": kv, "dg-lynx": lynx, "vos": vos, "ree": ree}, ensure_ascii=False, indent=1) + ");\n"
pathlib.Path('/home/claude/werk/groep4.js').write_text(uit)
print("ok", len(uit))
