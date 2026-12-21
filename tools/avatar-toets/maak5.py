import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from poot import poot as P, rand, _catmull, _f
import json, pathlib, math, random

def pts2d(p): return "M" + " ".join(f"{_f(x)} {_f(y)}" for x, y in p[:1]) + "L" + " ".join(f"{_f(x)} {_f(y)}" for x, y in p[1:])
BLUR = '''<filter id="{id}b2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="{id}b1" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation=".6"/></filter>'''

# ================= winter-hermelijn: oorlogsdans, sprong in een boog boven de sneeuw, schemering =================
HR = [(28,60),(33,52.4),(41,47.6),(50,45.8),(59,46.4),(65.6,48.6)]; HB = [8,12,13.4,13.4,12.6,11]
HNEK = [(61.6,47),(66.6,49.8),(71.4,52)]; HNB = [10.8,9.4,8.6]
HSTA = [(29.4,60),(23.6,57),(19.4,51.4),(17.8,45.4),(18.8,39.6)]; HSTB = [5.4,4.8,4.4,4.2,3.4]
HACH1 = [(35,52),(29.4,58.6),(24.4,62.2),(19.6,63.6)]; HACB1 = [9,6,3.8,3.2]
HACH2 = [(33,57),(29,63),(25.6,67.4),(22,69.8)]; HACB2 = [8,5.4,3.6,3.2]
HVO1 = [(63.4,51.4),(66.4,57.4),(69.4,61.6),(73,64.4)]; HVB1 = [6.6,4.8,3.6,3.2]
HVO2 = [(60,51.4),(62.4,57.6),(64.6,62.4),(67.4,65.6)]; HVB2 = [6,4.4,3.4,3]
HT = 'translate(72.4 52.6) rotate(14) scale(1.1)'
HKOP = 'M-6 -5.8C-2 -7.8 4 -7.4 7.6 -5.2C10 -3.8 11.8 -2.2 12.2 -.4C12.6 1.2 11.8 2.6 10.2 3.2C6.4 4.4 1 5.4 -3 5.6C-6.6 5.8 -8.6 2.2 -8.2 -1C-8 -3 -7.4 -4.8 -6 -5.8Z'
HOOR = 'M-6.2 -4.8C-6.8 -7 -5.8 -8.6 -4 -8.6C-2.2 -8.6 -1.4 -7 -1.8 -5.2Z'
herm = f'''<defs><linearGradient id="{{id}}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151d47"/><stop offset=".45" stop-color="#363577"/><stop offset=".72" stop-color="#8a6aa6"/><stop offset=".84" stop-color="#e0a8b6"/></linearGradient>
<linearGradient id="{{id}}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f1fb"/><stop offset="1" stop-color="#bdb2da"/></linearGradient>
{BLUR}
<clipPath id="{{id}}hm"><path d="{P(HSTA,HSTB,kap0=False)}"/><path d="{P(HACH1,HACB1)}"/><path d="{P(HACH2,HACB2)}"/><path d="{P(HR,HB)}"/><path d="{P(HVO2,HVB2)}"/><path d="{P(HVO1,HVB1)}"/><path d="{P(HNEK,HNB)}"/><path transform="{HT}" d="{HKOP}"/><path transform="{HT}" d="{HOOR}"/></clipPath>
<clipPath id="{{id}}hk"><path d="{HKOP}"/></clipPath></defs>
<path fill="url(#{{id}}l)" d="M0 0H100V100H0Z"/>
<g fill="#fff"><circle cx="30" cy="10" r=".8"/><circle cx="52" cy="6" r=".6"/><circle cx="70" cy="13" r=".9"/><circle cx="86" cy="24" r=".6"/><circle cx="14" cy="28" r=".6"/><circle cx="40" cy="22" r=".5"/><circle cx="62" cy="24" r=".5" opacity=".8"/><circle cx="80" cy="36" r=".5" opacity=".7"/></g>
<path fill="#fff6e8" d="M78 17.4L79 20.4L82 21.4L79 22.4L78 25.4L77 22.4L74 21.4L77 20.4Z" opacity=".9"/>
<path fill="#a596c9" d="M-2 70C10 64 20 66 30 63.4C40 61 50 64 60 62.6C72 61 84 64 102 66V74H-2Z" opacity=".85"/>
<path fill="url(#{{id}}s)" d="M-2 72C14 69 30 71 46 70C64 69 82 70.4 102 72.6V102H-2Z"/>
<g fill="none" stroke="#c7bce2" stroke-width="1" stroke-linecap="round" opacity=".8"><path d="M10 82C20 80 30 80.6 38 82.4M58 88C70 86 82 86.4 92 88M24 93C34 91.6 42 92 50 93.4"/></g>
<ellipse cx="47" cy="78.6" rx="22" ry="2.6" fill="#8b82b8" opacity=".55" filter="url(#{{id}}b2)"/>
<g clip-path="url(#{{id}}hm)">
<path fill="#f8f6f2" d="M0 0H100V100H0Z"/>
<g filter="url(#{{id}}b2)" fill="none" stroke-linecap="round">
<path d="{rand(HR,HB,inset=1.2,kant=-1)}" stroke="#a9a1cf" stroke-width="5" opacity=".75"/>
<path d="{rand(HR,HB,inset=1.6,kant=1)}" stroke="#ffffff" stroke-width="3.4"/>
<path d="M30 57L22 63M31 62L24 69" stroke="#a9a1cf" stroke-width="3.4" opacity=".7"/>
<path d="M62 55L66 63M65 55L70 63" stroke="#b4acd6" stroke-width="2.6" opacity=".6"/>
<path d="M36 53C38 56 40 57.6 43 58.4" stroke="#bfb7dc" stroke-width="3" opacity=".6"/>
<path d="M42 46C49 44.6 56 44.6 62 46.4" stroke="#f3ead8" stroke-width="2.4" opacity=".8"/>
</g>
<path fill="#16110f" d="{P([(18.4,48),(17.6,44.4),(18.8,39.6)],[4.4,4.3,3.4],kap0=False)}" filter="url(#{{id}}b1)"/>
<path fill="#16110f" d="{P([(18.2,46),(17.6,43.6),(18.8,39.6)],[4.4,4.3,3.4],kap0=False)}"/>
<g transform="{HT}"><g clip-path="url(#{{id}}hk)"><path d="M-8 3.6C-2 4.4 5 4 13 1.8L14 8L-8 8Z" fill="#c4bcdf" opacity=".7" filter="url(#{{id}}b1)"/></g></g>
</g>
<g transform="{HT}">
<path fill="#d9b4bf" d="M-5 -5.2C-5.4 -6.6 -4.8 -7.6 -3.9 -7.6C-3 -7.6 -2.6 -6.6 -2.8 -5.4Z" opacity=".7"/>
<circle cx="4.6" cy="-2" r="1.7" fill="#120d0b"/><circle cx="5.2" cy="-2.6" r=".55" fill="#fff"/>
<path fill="#3a2422" d="M10.8 -1.4C11.8 -1.6 12.6 -.8 12.4 .2C11.8 .8 10.8 .6 10.4 -.2Z"/>
<path d="M9.8 1.4L17.6 .2M9.8 2.2L17.2 3.8M9.2 1L15.6 -2.2" stroke="#dcd6ee" stroke-width=".35" stroke-linecap="round" opacity=".85"/>
</g>
<g fill="#fff"><circle cx="74.6" cy="66" r="1.4"/><circle cx="78.6" cy="64" r="1"/><circle cx="80.6" cy="67.6" r="1.3"/><circle cx="71.6" cy="68.6" r="1"/><circle cx="76.6" cy="69.6" r="1.6"/><circle cx="83" cy="63.4" r=".7"/>
<circle cx="18" cy="68" r="1.1"/><circle cx="14.6" cy="66" r=".8"/><circle cx="20.6" cy="72" r="1.3"/><circle cx="16" cy="71" r=".9"/></g>
<g fill="none" stroke="#fff" stroke-width=".6" stroke-linecap="round" opacity=".6"><path d="M70 63.6C72 60.6 75 59 78 59.4M15 64.6C14 62 14.6 59.6 16.4 58"/></g>'''

# ================= adder: man in voorjaarskleed, zonnend in een kluwen op mos tussen bloeiende heide =================
cx, cy = 48, 70
sp = []
N = 60
th1 = -math.pi * 0.5
for i in range(N + 1):
    t = i / N
    th = th1 + (1 - t) * 2 * math.pi * 1.55
    r = 30 - 21.4 * t
    sp.append((cx + r * math.cos(th), cy + .5 * r * math.sin(th)))
sp = sp[::1]
neck = [(51,58),(53.6,50.4),(57.4,44.6),(61,41.4)]
lijn = sp + neck
wb = []
for i in range(len(lijn)):
    t = i / (len(lijn) - 1)
    wb.append(1.4 + 8.6 * min(1, t / .26) if t < .26 else (10 - 1.8 * max(0, (t - .82) / .18)))

def zigzag(pts, ws, amp=.24, stap=3.1):
    """zigzag langs de middellijn: herbemonsterd op booglengte, afwisselend links/rechts"""
    c = _catmull(pts, 8); w = [ws[0] + (ws[-1] - ws[0]) * i / (len(c) - 1) for i in range(len(c))]
    if len(ws) == len(pts):
        w = []
        for i in range(len(c)):
            f = i / (len(c) - 1) * (len(ws) - 1); k = min(int(f), len(ws) - 2); w.append(ws[k] + (ws[k + 1] - ws[k]) * (f - k))
    uit, afst, kant, lp = [], 0, 1, c[0]
    for i, (x, y) in enumerate(c):
        afst += math.hypot(x - lp[0], y - lp[1]); lp = (x, y)
        if i == 0 or afst >= stap or i == len(c) - 1:
            afst = 0
            a = c[max(i - 1, 0)]; b = c[min(i + 1, len(c) - 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]; d = math.hypot(dx, dy) or 1
            nx, ny = -dy / d, dx / d; h = w[i] * amp * kant
            uit.append((x + nx * h - ny * .0, y + ny * h)); kant = -kant
    return uit

stukken = []
L = len(lijn); grens = [0, 10, 20, 30, 40, 48, 56, L - 1]
adder_defs, adder_body = [], []
for k in range(len(grens) - 1):
    a, b = grens[k], min(grens[k + 1] + 1, L - 1)
    p, w = lijn[a:b + 1], wb[a:b + 1]
    d = P(p, w, kap0=(k == 0), kap=(k == len(grens) - 2))
    adder_defs.append(f'<clipPath id="{{id}}a{k}"><path d="{d}"/></clipPath>')
    z = zigzag(p, w)
    zij = rand(p, w, inset=.6, kant=-1)
    top = rand(p, w, inset=2.2, kant=1)
    adder_body.append(f'''<path d="{d}" fill="#2c2016" opacity=".45" filter="url(#{{id}}b1)" transform="translate(.4 1.4)"/>
<g clip-path="url(#{{id}}a{k})"><path d="{d}" fill="#bdb6a6"/>
<path d="{zij}" fill="none" stroke="#6d6452" stroke-width="3.2" filter="url(#{{id}}b1)"/>
<path d="{top}" fill="none" stroke="#e9e4d6" stroke-width="1.6" opacity=".9" filter="url(#{{id}}b1)"/>
<path d="{pts2d(z)}" fill="none" stroke="#171310" stroke-width="{_f(max(.8, min(w) * .27))}" stroke-linejoin="round" stroke-linecap="round"/></g>''')
AT = 'translate(60.4 41.4) rotate(-4) scale(1.1)'
AKOP = 'M-4.6 -4.4C-.6 -6.2 5 -5.8 9.4 -3.8C11.8 -2.8 13.2 -1.4 13.2 .4C13.2 2.2 11.4 3.4 8.8 3.8C4 4.6 -1 4.8 -4.8 4.2C-7 2.6 -7 -2.8 -4.6 -4.4Z'
def heide():
    rnd = random.Random(7); uit = []
    for i in range(150):
        y = 38 + (i / 150) ** .8 * 60; x = rnd.uniform(-2, 102)
        if ((x - 48) / 34) ** 2 + ((y - 70) / 16) ** 2 < 1: continue
        s = .5 + (y - 38) / 60 * .9
        kl = rnd.choice(["#c07fca", "#d495d6", "#a866b6", "#e0aee0"])
        uit.append(f'<path d="M{_f(x)} {_f(y)}l{_f(-.3*s)} {_f(-3*s)}" stroke="#5a6438" stroke-width="{_f(.35*s)}"/>')
        for k in range(4):
            uit.append(f'<ellipse cx="{_f(x - .3*s + rnd.uniform(-.7,.7)*s)}" cy="{_f(y - (1 + k*.7)*s)}" rx="{_f(.55*s)}" ry="{_f(.4*s)}" fill="{kl}"/>')
    return '<g opacity=".95">' + "".join(uit) + '</g>'
HEIDE = heide()
adder = f'''<defs><linearGradient id="{{id}}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9cbe0"/><stop offset=".3" stop-color="#f4dcb6"/></linearGradient>
<radialGradient id="{{id}}z" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff4d6"/><stop offset="1" stop-color="#fff4d6" stop-opacity="0"/></radialGradient>
<linearGradient id="{{id}}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6aaa"/><stop offset=".5" stop-color="#7a4b8c"/><stop offset="1" stop-color="#55305f"/></linearGradient>
<radialGradient id="{{id}}m" cx=".5" cy=".45" r=".55"><stop offset="0" stop-color="#7d7a4a"/><stop offset=".8" stop-color="#5e5d38"/><stop offset="1" stop-color="#5e5d38" stop-opacity="0"/></radialGradient>
{BLUR}
{"".join(adder_defs)}<clipPath id="{{id}}ak"><path d="{AKOP}"/></clipPath></defs>
<path fill="url(#{{id}}l)" d="M0 0H100V100H0Z"/>
<circle cx="76" cy="20" r="18" fill="url(#{{id}}z)"/><circle cx="76" cy="20" r="5.6" fill="#fffaea"/>
<path fill="#5f7c6a" opacity=".8" d="M-2 34L4 30L8 33L12 27L16 32L22 29L28 31.6L34 28L40 32L46 30L52 33L58 29.6L64 32.4L70 30L76 33L84 29L90 32L96 30L102 33V40H-2Z"/>
<path fill="url(#{{id}}h)" d="M-2 36C14 34 30 35.6 50 35C70 34.4 86 35.6 102 37V102H-2Z"/>
{HEIDE}
<g fill="none" stroke="#5d6a3a" stroke-width=".7" stroke-linecap="round" opacity=".8"><path d="M8 98C9 92 11 88 14 84M18 98C18 93 20 89 22 86M84 98C84 92 86 88 89 85M92 98C91 93 92 89 94 86M70 98C71 94 73 90 75 88"/></g>
{"".join(adder_body)}
<g transform="{AT}">
<path d="{AKOP}" fill="#2c2016" opacity=".4" filter="url(#{{id}}b1)" transform="translate(.4 1.2)"/>
<path d="{AKOP}" fill="#c4bdad"/>
<g clip-path="url(#{{id}}ak)">
<path d="M-6 3.4C0 4.4 6 4.2 14 2L14 8L-6 8Z" fill="#e8e2d2" filter="url(#{{id}}b1)"/>
<path d="M8.6 -.4C4 .6 -1 1.6 -7 1.6" fill="none" stroke="#2a201a" stroke-width="1.5" stroke-linecap="round" filter="url(#{{id}}b1)"/>
</g>
<path d="M5 -3.4C6.6 -4.6 9 -4.6 10.4 -3.4" fill="none" stroke="#e6e0d0" stroke-width="1.1" stroke-linecap="round"/>
<circle cx="7.6" cy="-1.6" r="1.9" fill="#c8261c"/><ellipse cx="7.6" cy="-1.6" rx=".42" ry="1.5" fill="#120d0b"/><circle cx="8.3" cy="-2.3" r=".4" fill="#fff" opacity=".9"/>
<path d="M13 1.2L18.4 1.8M18.4 1.8L20.6 .2M18.4 1.8L20.4 3.4" fill="none" stroke="#3a1414" stroke-width=".55" stroke-linecap="round"/>
</g>'''

# ================= zeearend: remt boven het water af, vleugels omhoog, klauwen naar voren =================
def vinger(basis, tip, w0=4.2):
    mx, my = (basis[0] * .45 + tip[0] * .55), (basis[1] * .45 + tip[1] * .55)
    return P([basis, (mx, my), tip], [w0, w0 * .9, 1.2])
# verre vleugel (rechts, achter het lijf)
VV_ARM = 'M50 42C54 34 58 26 62 19C64 16 66 14 68 13.4L74 16C71 22 67 30 62 38C59 42 56 45 53 47Z'
VV_V = [vinger((68,15),(76.6,10.6),4.4), vinger((70,17),(79.6,14),4.2), vinger((71,19.6),(81,18.4),4), vinger((71,22.6),(80.4,23.2),3.8), vinger((70,26),(78.6,28),3.6)]
# nabije vleugel (links, voor de verre vleugel)
NV_ARM = 'M49 46C44 39 37 31.6 31 26.4C28.6 24.4 26.4 22.6 24.4 21.6L19 27.4C20 32 22.4 37 26 42C29.6 47 34 51.6 39 55C43 57 48 54 49 46Z'
NV_V = [vinger((25,22.4),(15.4,17.4),4.8), vinger((23,24.6),(12.6,22.6),4.8), vinger((21.6,27.4),(11.4,28.4),4.6), vinger((21,30.6),(11.6,34.4),4.4), vinger((22,34),(13.6,40),4.2), vinger((24,37.6),(16.6,45),4)]
NV_ACHTER = 'M26 42C27 45 28 47.6 30 49.6C31.4 47.6 31 45 30 43C31.6 46.6 33.6 49.6 36 51.6C37 49.6 36.4 47 35 44.6C37 48 39.4 51 42 53Z'
LIJF = P([(43.6,55.4),(46,52.6),(50,48.8),(57,45.6),(63,44.2),(66.6,44.6)], [8,12,14,12.6,9.4,7.6])
STAART = 'M41 56C36 58 31 61 27 65.4C26 67.4 27.4 68.4 29 68C29.4 70 31 70.4 32.4 69.4C33.4 71 35.4 71 36.4 69.4C38 70.2 39.6 69.4 40 67.6C42 66 44 63 45 59.6Z'
DIJ = P([(52,53),(57,58),(61,62)], [10,9,6.4])
TARS = P([(60,61),(65,66),(69.6,69.6)], [4.6,3.4,3])
TARS2 = P([(57,60),(61.4,65.6),(65.4,69.8)], [4.2,3.2,2.8])
ZT = 'translate(68.4 44.8) rotate(50) scale(.84)'
ZKOP = 'M-7 -3C-6 -7.6 -1 -9.6 4 -8.6C8 -7.8 10.4 -5 10.6 -1.6C10.8 1.4 9 3.6 6 4.6C2 6 -3 6 -6.4 4.4C-8.4 2.4 -8.2 -.6 -7 -3Z'
SNAVEL = 'M6 -4.4C9 -5.4 13 -5 15.4 -3C17.2 -1.4 17.8 1.4 16.8 3.8C16.4 4.8 15.6 5 15.4 4C15.4 2.6 14.6 1.6 13 1.6C11 2.4 8.4 3 6.4 2.6C5 .6 5 -2.4 6 -4.4Z'
def klauw(x, y, rot, s=1):
    return f'<g transform="translate({_f(x)} {_f(y)}) rotate({rot}) scale({s})"><path fill="#e8b93a" d="{P([(0,0),(3,.4),(5.4,1.6)],[2.6,2.2,1.8])}"/><path fill="#1a1410" d="M5 .2C7 .6 8 2.4 7.6 4.4C7.2 3 6.4 2.2 5 2.4Z"/></g>'
zee = f'''<defs><linearGradient id="{{id}}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c3550"/><stop offset=".42" stop-color="#6c5a6e"/><stop offset=".66" stop-color="#e49a5a"/><stop offset=".76" stop-color="#ffd98a"/></linearGradient>
<linearGradient id="{{id}}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d4c5c"/><stop offset="1" stop-color="#132a36"/></linearGradient>
<radialGradient id="{{id}}z" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2c4"/><stop offset=".4" stop-color="#ffd27a" stop-opacity=".7"/><stop offset="1" stop-color="#ffc35a" stop-opacity="0"/></radialGradient>
<linearGradient id="{{id}}au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c2"/><stop offset=".3" stop-color="#ecc55c"/><stop offset=".62" stop-color="#a77722"/><stop offset="1" stop-color="#f4d478"/></linearGradient>
<linearGradient id="{{id}}sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8e08e"/><stop offset=".5" stop-color="#dcaa3c"/><stop offset="1" stop-color="#946818"/></linearGradient>
{BLUR}
<clipPath id="{{id}}vv"><path d="{VV_ARM}"/>{''.join(f'<path d="{v}"/>' for v in VV_V)}</clipPath>
<clipPath id="{{id}}nv"><path d="{NV_ARM}"/><path d="{NV_ACHTER}"/>{''.join(f'<path d="{v}"/>' for v in NV_V)}</clipPath>
<clipPath id="{{id}}lf"><path d="{LIJF}"/><path d="{DIJ}"/><path d="{STAART}"/><path transform="{ZT}" d="{ZKOP}"/></clipPath></defs>
<path fill="url(#{{id}}l)" d="M0 0H100V100H0Z"/>
<circle cx="30" cy="76" r="26" fill="url(#{{id}}z)"/><circle cx="30" cy="76" r="7" fill="#fff6d8"/>
<path fill="#3d3e52" opacity=".7" d="M-2 76C10 73 18 74.4 26 73C36 72 46 74 56 73.6C70 73 84 74.4 102 75.6V78H-2Z"/>
<path fill="url(#{{id}}w)" d="M-2 77.4H102V102H-2Z"/>
<g fill="none" stroke-linecap="round"><path d="M16 80H44M20 83.6H40M24 87.4H36M27 91H33" stroke="#ffd98a" stroke-width="1.2" opacity=".75"/><path d="M56 84H70M78 88H92M8 92H16M50 94H62" stroke="#7aa0ae" stroke-width=".8" opacity=".6"/></g>
<g clip-path="url(#{{id}}vv)"><path fill="#3a2a1f" d="M0 0H100V100H0Z"/>
<g filter="url(#{{id}}b2)" fill="none" stroke-linecap="round"><path d="M54 40C58 32 63 24 68 16" stroke="#6b513a" stroke-width="5" opacity=".8"/></g></g>
<path d="M51 41C55 33 60 24 65.6 16.4C66.6 15 67.6 14 68.4 13.6" fill="none" stroke="url(#{{id}}au)" stroke-width="1" stroke-linecap="round" opacity=".9"/>
<path d="{STAART}" fill="#2b2018" opacity=".3" filter="url(#{{id}}b1)" transform="translate(.6 1.2)"/>
<g clip-path="url(#{{id}}lf)">
<path fill="#5a3f2b" d="M0 0H100V100H0Z"/>
<g filter="url(#{{id}}b2)" fill="none" stroke-linecap="round">
<path d="M44 52C49 48 55 45 61 42" stroke="#8a6a4a" stroke-width="5" opacity=".7"/>
<path d="M44 58C48 55 53 54 58 56" stroke="#2f2017" stroke-width="5" opacity=".7"/>
<path d="M60 44.6C63 44 66 44 68.6 44.6" stroke="#cdb48c" stroke-width="7" opacity=".9"/>
</g>
<path fill="#f6f1e6" d="{STAART}"/>
<g filter="url(#{{id}}b1)"><path d="M42 57C38 59 34 62 31 65" stroke="#c9c2b4" stroke-width="2.4" fill="none" opacity=".7"/></g>
<g transform="{ZT}"><path d="{ZKOP}" fill="#d8c6a0"/><path d="M-8 -1C-3 0 2 0 8 -2L10 8L-8 8Z" fill="#b9a27a" opacity=".6" filter="url(#{{id}}b1)"/><path d="M-6 -6C-2 -8.6 3 -9 7 -7.4" fill="none" stroke="#efe4cc" stroke-width="2.4" filter="url(#{{id}}b1)" opacity=".9"/></g>
</g>
<path d="{TARS2}" fill="#d9a62c"/>
<path d="{DIJ}" fill="#4d3524"/>
<path d="M53 52C56 55 58.6 58 60.4 61" fill="none" stroke="#2f2017" stroke-width="3" stroke-linecap="round" opacity=".6" filter="url(#{{id}}b1)"/>
<path d="{TARS}" fill="#e8b93a"/>
{klauw(69,69,-30,1.05)}{klauw(69.4,70,10,1.05)}{klauw(69,70.6,48,1)}{klauw(65,69.6,-10,.95)}{klauw(65.2,70.2,34,.95)}
<g clip-path="url(#{{id}}nv)"><path fill="#3a291d" d="M0 0H100V100H0Z"/>
<g filter="url(#{{id}}b2)" fill="none" stroke-linecap="round">
<path d="M46 45C40 38 33 31 26 25.6" stroke="#9a7854" stroke-width="9" opacity=".95"/>
<path d="M42 49C36 44 30 38 25 31" stroke="#6b4e34" stroke-width="5" opacity=".8"/>
<path d="M24 26C20 27 16 29 12 32" stroke="#22180f" stroke-width="8" opacity=".6"/>
</g></g>
<path d="M48.6 45.4C43.6 38.6 37 31.6 31 26.4C28.6 24.4 26.4 22.6 24.4 21.6" fill="none" stroke="url(#{{id}}au)" stroke-width="1.4" stroke-linecap="round"/>
<g transform="{ZT}">
<path d="{SNAVEL}" fill="url(#{{id}}sn)"/>
<path d="M8 .6C10.4 .6 12.6 .4 14.6 1.6" fill="none" stroke="#7a5414" stroke-width=".5" stroke-linecap="round"/>
<path d="M2.6 -3.6C3.6 -4.8 5.6 -5 6.6 -3.8" fill="none" stroke="#9a8058" stroke-width="1.1" stroke-linecap="round"/>
<circle cx="4.4" cy="-2" r="1.75" fill="#f3d35a"/><circle cx="4.6" cy="-2" r="1.05" fill="#140f0b"/><circle cx="5" cy="-2.4" r=".35" fill="#fff"/>
</g>
<g fill="#fff"><circle cx="72" cy="76.6" r="1.4"/><circle cx="76" cy="75" r="1"/><circle cx="68" cy="75.4" r=".9"/><circle cx="74" cy="73.4" r=".7"/><circle cx="64" cy="77" r=".8"/></g>
<path d="M60 78C64 76 68 75.6 72 76.4C76 75.6 80 76 84 78" fill="none" stroke="#e9f2f4" stroke-width=".9" stroke-linecap="round" opacity=".8"/>'''

uit = "/* Update 173, groep 5 */\nObject.assign(AVATARS_N2, " + json.dumps({"winter-hermelijn": herm, "adder": adder, "zeearend": zee}, ensure_ascii=False, indent=1) + ");\n"
pathlib.Path('/home/claude/werk/groep5.js').write_text(uit)
print("ok", len(uit))
