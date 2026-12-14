import sys; sys.path.insert(0, __import__("os").path.dirname(__file__))
from poot import poot as P
import json, pathlib

def schuif(pts, dx, dy): return [(x + dx, y + dy) for x, y in pts]

# ---------------- vos ----------------
vos = f'''<defs><linearGradient id="{{id}}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e49b98"/><stop offset=".5" stop-color="#f4c3a4"/><stop offset=".68" stop-color="#fde3c4"/></linearGradient>
<radialGradient id="{{id}}z" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6dc"/><stop offset=".35" stop-color="#ffe9bd" stop-opacity=".9"/><stop offset="1" stop-color="#ffe2b0" stop-opacity="0"/></radialGradient>
<linearGradient id="{{id}}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf4ef"/><stop offset="1" stop-color="#dccbe0"/></linearGradient>
<linearGradient id="{{id}}v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ea8a40"/><stop offset=".55" stop-color="#d4642a"/><stop offset="1" stop-color="#b24c1e"/></linearGradient></defs>
<path fill="url(#{{id}}l)" d="M0 0H100V70H0Z"/>
<circle cx="50" cy="67" r="24" fill="url(#{{id}}z)"/><circle cx="50" cy="67" r="7.5" fill="#fff7e2"/>
<path fill="#b6a0bb" opacity=".75" d="M-2 68C6 66 10 63 14 64C18 61 22 64 26 63C30 65 36 65 40 66H60C64 65 70 64 74 64.6C78 62 83 64.6 87 63.6C92 64.6 96 66.6 102 67V72H-2Z"/>
<path fill="url(#{{id}}s)" d="M-2 70C20 67 40 69.6 60 68.6C76 67.8 90 68.4 102 70V102H-2Z"/>
<g fill="none" stroke="#c9b5d4" stroke-linecap="round" opacity=".7"><path d="M8 80C20 78 30 79 40 81M56 86C68 84 80 84 92 86M20 92C30 90.6 40 91 48 92.6" stroke-width="1"/></g>
<path fill="#b8a1c4" opacity=".5" d="M56 76.4C64 74.4 74 74.4 84 77C74 78.6 64 78.4 56 76.4Z"/>
<path fill="#a8471b" d="{P([(42,40),(35.4,46.6),(32,51.6),(29,56.4),(27.2,59)],[8,5.4,3.2,2.4,2.4],kap0=False)}"/>
<path fill="#2b1d17" d="{P([(32.4,51),(29,56.4),(27.2,59)],[3.2,2.4,2.4])}"/>
<path fill="url(#{{id}}v)" d="{P([(38,37.6),(31,31),(25,27.4),(19,25.4)],[6.4,9.6,8.4,2.6],kap0=False)}"/>
<path fill="#f8f0e6" d="{P([(24.6,27.2),(21.6,26),(18.4,25.2)],[7.4,5,2.2],kap0=False)}"/>
<path fill="#3a2219" d="{P([(64,48.6),(66.2,55.4),(67.8,61.6),(68.6,64.6)],[4.2,2.8,2.4,2.4])}"/>
<path fill="url(#{{id}}v)" d="M33 40C33 32 40 27 48 27C56 27 62 31 65 37C67 40 68 43 69 46L63 52.6C58 47.4 52 44.4 45 44.2C40 44 36 45 33 40Z"/>
<path fill="#c2561f" d="{P([(41,35),(38,41),(33,45.6),(29,50.6),(25.4,55.6),(23,58.6)],[3,11,7,3.6,2.6,2.6])}"/>
<path fill="#2b1d17" d="{P([(29.4,50),(25.4,55.6),(23,58.6)],[3.6,2.6,2.6])}"/>
<path fill="#f3e4d6" d="M63 52.6C60 49.6 56 47.4 52.6 46.2C55.6 48.8 58.4 52 60.4 55.4Z"/>
<path fill="#c2561f" d="{P([(58,42),(60,47),(61,51.6)],[2,6.4,4.6])}"/>
<path fill="#2b1d17" d="{P([(61,51),(62.6,57),(64.2,62.6),(65.2,65.4)],[4.4,3,2.6,2.6])}"/>
<path fill="#3a2219" d="M66.4 43.2L71.6 33.6L71.4 43.4Z"/>
<path fill="url(#{{id}}v)" d="M64 44C68 41 73 41 75.5 44.5C77.5 50 78.6 58 78.4 64C78.2 66.6 76.6 67.4 75.4 66C72 62 67 57 63.6 53Z"/>
<path fill="#f8f0e6" d="M63.6 53C67 57 72 62 75.4 66C76.2 66.8 77 66.8 77.6 66.2C75 62 72.4 57 70.6 53.4C68.4 54 65.6 53.8 63.6 53Z"/>
<path fill="#d4642a" d="M70.4 42.4L80 33.4L76.6 45.4Z"/><path fill="#3a2219" d="M77.4 35.8L80 33.4L79 37.6Z"/><path fill="#f3d9c2" d="M73 42.8L78 37.6L76.2 43.8Z"/>
<ellipse cx="73.6" cy="49.4" rx="2.1" ry="1.25" transform="rotate(68 73.6 49.4)" fill="#f6bb33"/><ellipse cx="73.7" cy="49.5" rx="1.4" ry=".38" transform="rotate(68 73.7 49.5)" fill="#1a120d"/>
<circle cx="77.2" cy="66.4" r="1.4" fill="#1a120d"/>
<g fill="#fffaf6"><circle cx="72" cy="69.6" r="1.6"/><circle cx="80" cy="69" r="1.3"/><circle cx="83" cy="66.4" r=".9"/><circle cx="69" cy="66.8" r=".9"/><circle cx="76" cy="71.4" r="2"/></g>'''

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
<path fill="#a9b6d4" opacity=".55" d="M26 73.4C40 71.4 64 71.4 82 73.6C64 75.4 40 75.4 26 73.4Z"/>
<g transform="translate(52 72) scale(1.13) translate(-52 -72)">
<path fill="#a07c55" d="{P([(77,48),(77.6,52),(78.6,59.6),(75.8,65),(78.2,71.4)],[11,10,6.4,4.6,4.4],kap0=False)}"/>
<ellipse cx="79" cy="72" rx="3.6" ry="1.9" fill="#c9ad86"/>
<path fill="#c8a578" d="{P([(78,49),(84,50),(88,51.4)],[5.4,5,3.8],kap0=False)}"/>
<path fill="#16120f" d="{P([(86,50.6),(87.8,51.3)],[3.8,3.2],kap0=False)}"/>
<path fill="url(#{{id}}v)" d="M30 52C31 45 35 41 40 41C45 41.4 49 44.6 55 44.8C62 44.6 67 40.4 73 41C79 41.6 82 46.4 81 52.6C80 57.6 76 61 70 61.6C61 62.6 49 63 41 62.4C35 62 29.6 58.4 30 52Z"/>
<path fill="url(#{{id}}p)" d="{P([(68,45),(71,50),(69.6,59),(66,64.6),(68.4,71.4)],[3,14,8,5.2,5])}"/>
<ellipse cx="69.4" cy="72" rx="4" ry="2.1" fill="#e0caa6"/>
<path fill="url(#{{id}}p)" d="{P([(40,46),(38.6,52),(38,62),(36.8,68.6),(36,71.6)],[3,10,6.4,5.4,5.2])}"/>
<ellipse cx="35" cy="72.2" rx="4.4" ry="2.2" fill="#e0caa6"/>
<g fill="#5e4129" opacity=".75"><ellipse cx="44" cy="47" rx="1.2" ry=".9"/><ellipse cx="49.6" cy="49.4" rx="1.1" ry=".8"/><ellipse cx="56" cy="48.6" rx="1.2" ry=".9"/><ellipse cx="62.4" cy="46.4" rx="1.1" ry=".8"/><ellipse cx="68" cy="45.4" rx="1.2" ry=".9"/><ellipse cx="74" cy="46" rx="1.1" ry=".8"/><ellipse cx="76" cy="51" rx="1" ry=".8"/><ellipse cx="53" cy="53.6" rx="1.1" ry=".8"/><ellipse cx="59.4" cy="53.4" rx="1.2" ry=".8"/><ellipse cx="65.6" cy="52" rx="1.1" ry=".8"/><ellipse cx="47" cy="53.6" rx="1.1" ry=".8"/><ellipse cx="40" cy="47.6" rx="1" ry=".8"/><ellipse cx="72" cy="56" rx="1" ry=".7"/><ellipse cx="38.6" cy="58" rx=".9" ry=".7"/><ellipse cx="68.4" cy="62" rx=".9" ry=".6"/></g>
<g transform="translate(31 54) scale(1.13) translate(-31 -54)">
<path fill="#9a7650" d="M25.6 44.6L29.4 36.4L31.4 45.6Z"/><path d="M29.4 37L30.6 31.4" stroke="#14110e" stroke-width="1.2" stroke-linecap="round"/>
<path fill="#eddcc0" d="M21.6 59.4L19 67.4L23.4 62.6L25.4 68L27.6 62L30 66L31 58.6Z"/>
<path fill="url(#{{id}}v)" d="M33 47.6C29 44 24 43.4 19.6 45C15.4 46.6 13 50.4 13.2 54.4C13.4 58.4 16 61.4 20 62C25 62.8 30 60.6 33.6 57.4Z"/>
<path fill="#b48c60" d="M18.6 45.8L20.6 35.8L26 44.6Z"/><path fill="#16120f" d="M20.4 37L20.6 35.8L22.6 40Z"/><path d="M20.6 36.4L19.8 30.4" stroke="#14110e" stroke-width="1.2" stroke-linecap="round"/>
<path fill="#f6eedf" d="M13.2 54.4C13.4 58.4 16 61.4 20 62C22.6 62.4 25 62 27.2 61C23.4 60.2 19.6 58.2 17.4 55C16 54.4 14.4 54.2 13.2 54.4Z"/>
<path fill="#f6eedf" d="M16.6 50.4C17.6 49 19.6 48.6 21 49.4C19.6 50.4 18 50.8 16.6 50.4Z"/>
<ellipse cx="19.4" cy="51.6" rx="2.4" ry="1.55" fill="#dcd650"/><ellipse cx="19.2" cy="51.6" rx=".65" ry="1.35" fill="#14110e"/><circle cx="19.9" cy="51" r=".45" fill="#fff"/>
<path d="M16.4 52.8C16.2 54.8 17 56.6 18.8 57.6M21.8 50.6L25.6 49.4M22 53.4L26 55" fill="none" stroke="#3a2a1d" stroke-width=".7" stroke-linecap="round"/>
<path fill="#8e5a4a" d="M13.2 53.2C14.2 52.4 15.6 52.4 16 53.4C15.2 54.4 14 54.4 13.2 53.2Z"/>
<path d="M17 56L10.6 54.4M17.2 56.8L11.2 58" stroke="#f6f0e6" stroke-width=".45" stroke-linecap="round" opacity=".85"/>
<path fill="url(#{{id}}p)" d="{P([(32,54),(29.4,59),(25.4,64)],[3,6,4.8])}"/>
<ellipse cx="24.2" cy="64.4" rx="3.4" ry="2.2" fill="#d7bf99" transform="rotate(-15 24.2 64.4)"/>
</g></g>
<path fill="#eef2fa" d="M28 72C31 70.4 36 70 40 71.6C42 71 45 71.4 47 72.6C42 73.8 32 73.8 28 72ZM62 72C65 70.6 69 70.4 73 71.4C76 70.8 79 71.6 82 72.8C76 73.8 66 73.8 62 72Z"/>
<g fill="#fff" opacity=".9"><circle cx="30" cy="14" r=".9"/><circle cx="46" cy="10" r=".7"/><circle cx="62" cy="18" r="1"/><circle cx="78" cy="14" r=".8"/><circle cx="40" cy="26" r=".7"/><circle cx="54" cy="30" r=".9"/><circle cx="24" cy="24" r=".7"/><circle cx="72" cy="32" r=".7"/><circle cx="48" cy="38" r=".6"/><circle cx="84" cy="26" r=".6"/><circle cx="18" cy="40" r=".6"/></g>'''

# ---------------- kleine vliegenvanger ----------------
kv = f'''<defs><linearGradient id="{{id}}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9d3ea"/><stop offset=".7" stop-color="#d9ecec"/><stop offset="1" stop-color="#e8f2df"/></linearGradient>
<linearGradient id="{{id}}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#978a7d"/><stop offset=".45" stop-color="#b3a798"/><stop offset=".75" stop-color="#e6dfd2"/><stop offset="1" stop-color="#f3eee5"/></linearGradient>
<radialGradient id="{{id}}t" cx=".6" cy=".3" r=".8"><stop offset="0" stop-color="#f6a05a"/><stop offset="1" stop-color="#dc5a2a"/></radialGradient>
<linearGradient id="{{id}}w" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8f8173"/><stop offset="1" stop-color="#63594f"/></linearGradient></defs>
<path fill="url(#{{id}}l)" d="M0 0H100V100H0Z"/>
<g fill="#b9dc8c" opacity=".45"><circle cx="86" cy="62" r="9"/><circle cx="14" cy="46" r="6"/><circle cx="68" cy="88" r="8"/><circle cx="90" cy="42" r="4.6"/></g>
<g fill="#d6eeb2" opacity=".55"><circle cx="80" cy="74" r="5"/><circle cx="24" cy="90" r="6"/><circle cx="10" cy="62" r="4"/></g>
<path d="M58 99C66 90 76 84 96 80" fill="none" stroke="#6d5442" stroke-width="2.6" stroke-linecap="round"/>
<path fill="#9fc46e" d="M74 85C76 79 82 77 86 78C84 83 79 86 74 85Z"/><path fill="#b4d483" d="M86 81C90 76 96 76 98 78C95 82 90 83 86 81Z"/>
<path fill="#4f4842" d="M60 46C66 50 72 54 77 59.4C72 61 66 60 61 56Z"/>
<path fill="#1f1f1f" d="M34.6 58L18 67C16.4 71.6 18.4 76.6 23 78.6L38.6 63.4Z"/>
<path fill="#f6f6f1" d="M33.2 58.8L23.2 64.4L24.8 67.4L35.4 61.2ZM37 62.4L27.4 73.2L30.2 74.6L38.6 64.2Z"/>
<path fill="url(#{{id}}w)" d="M54 34C52 26 48 19 42 14.6C39 12.6 35.6 12.4 33 13.6C32 16 33.6 18 35.6 18.6C33.6 20.6 34 23 36.4 23.8C34.8 26 35.6 28.6 38.4 29.2C37.6 31.6 39 34 42 34.4C42.4 37 44.6 39 47.6 39Z"/>
<g fill="none" stroke="#d9cdb9" stroke-width=".7" stroke-linecap="round" opacity=".85"><path d="M47 32C44 26 40 20 35 15.4M48.4 35C44.6 31 40.6 27 36.6 22.6M49.6 37.4C46 35 42 32.4 39 29"/></g>
<path fill="#cfc4b2" opacity=".7" d="M44 31C47 28 50 27 52.6 28.4C51 31.6 48 34 45 34Z"/>
<path fill="url(#{{id}}b)" d="M48 26C56 21 66 23 70 30C72.6 35 71 41 66 45C62 52 55 58 46 61.4C40 63.4 34 63 31.6 59.6C33 54 37 48 42 43C43.6 36 44 30 48 26Z"/>
<path fill="url(#{{id}}t)" d="M70 31.6C71.6 36.6 69.6 42 65.2 45.6C61.6 48 58 47.6 56.6 45.4C60.6 42.6 64 38.4 65.6 32.6Z"/>
<path fill="#2a2420" d="M69.4 27.8L79 25.6L70.4 30.6Z"/><path fill="#2a2420" d="M70.4 31.4L78 32L70 33.2Z"/>
<circle cx="64" cy="28" r="3.7" fill="#f4f1e8"/><circle cx="64.2" cy="28" r="2.4" fill="#121212"/><circle cx="64.9" cy="27.3" r=".75" fill="#fff"/>
<path d="M45 61L44 63.6M48 60L47.4 62.6" stroke="#3a302a" stroke-width="1.2" stroke-linecap="round"/>
<g transform="translate(83 26.6)"><ellipse cx="0" cy="0" rx="2.2" ry="1.3" fill="#2b2a26"/><ellipse cx="-.6" cy="-2" rx="2.4" ry="1.2" fill="#fff" opacity=".8" transform="rotate(-25)"/><ellipse cx="1.2" cy="-1.8" rx="2" ry="1" fill="#fff" opacity=".65" transform="rotate(20)"/></g>'''

uit = "/* Update 173, groep 4 */\nObject.assign(AVATARS_N2, " + json.dumps({"kleine-vliegenvanger": kv, "dg-lynx": lynx, "vos": vos, "ree": ree}, ensure_ascii=False, indent=1) + ");\n"
pathlib.Path('/home/claude/werk/groep4.js').write_text(uit)
print("ok", len(uit))
