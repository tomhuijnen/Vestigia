"""Hulpje voor update 173: organische, taps toelopende vormen (poten, staarten) als SVG-pad.
poot([(x,y),...], [breedte,...]) -> pad dat langs de punten loopt, met per punt een breedte, afgerond aan de uiteinden."""
import math

def _f(v):
    s = f"{v:.1f}"
    return s[:-2] if s.endswith(".0") else s

def _catmull(pts, n=6):
    """vloeiende lijn door de punten (Catmull-Rom), n tussenstappen per stuk"""
    if len(pts) < 3:
        return pts
    uit = []
    p = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            uit.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    uit.append(pts[-1])
    return uit

def poot(pts, br, n=6, kap=True, kap0=None):
    kap0 = kap if kap0 is None else kap0
    # breedtes mee-interpoleren
    w = _catmull([(b, 0) for b in br], n) if len(br) >= 3 else br
    w = [x[0] if isinstance(x, tuple) else x for x in w]
    c = _catmull(pts, n)
    if len(w) != len(c):  # lineair bijstellen
        w = [br[0] + (br[-1] - br[0]) * i / (len(c) - 1) for i in range(len(c))]
    L, R = [], []
    for i, (x, y) in enumerate(c):
        a = c[max(i - 1, 0)]; b = c[min(i + 1, len(c) - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; d = math.hypot(dx, dy) or 1
        nx, ny = -dy / d, dx / d; h = w[i] / 2
        L.append((x + nx * h, y + ny * h)); R.append((x - nx * h, y - ny * h))
    pad = "M" + " ".join(f"{_f(x)} {_f(y)}" for x, y in L[:1])
    pad += "L" + " ".join(f"{_f(x)} {_f(y)}" for x, y in L[1:])
    if kap:  # rond eind: kubische boog die iets voorbij het eindpunt uitsteekt
        ex, ey = c[-1]; h = w[-1] / 2; px, py = c[-2]
        dx, dy = ex - px, ey - py; d = math.hypot(dx, dy) or 1; ux, uy = dx / d * h * 1.3, dy / d * h * 1.3
        pad += f"C{_f(L[-1][0]+ux)} {_f(L[-1][1]+uy)} {_f(R[-1][0]+ux)} {_f(R[-1][1]+uy)} {_f(R[-1][0])} {_f(R[-1][1])}"
    pad += "L" + " ".join(f"{_f(x)} {_f(y)}" for x, y in reversed(R))
    if kap0:
        sx, sy = c[0]; h = w[0] / 2; qx, qy = c[1]
        dx, dy = sx - qx, sy - qy; d = math.hypot(dx, dy) or 1; ux, uy = dx / d * h * 1.3, dy / d * h * 1.3
        pad += f"C{_f(R[0][0]+ux)} {_f(R[0][1]+uy)} {_f(L[0][0]+ux)} {_f(L[0][1]+uy)} {_f(L[0][0])} {_f(L[0][1])}"
    return pad + "Z"

def rand(pts, br, inset=1.0, kant=1, n=6):
    """lijn langs één kant van een poot()-vorm (kant 1 = rechts van de looprichting), inset naar binnen; voor strijklicht"""
    w = _catmull([(b, 0) for b in br], n); w = [x[0] for x in w]
    c = _catmull(pts, n)
    if len(w) != len(c): w = [br[0] + (br[-1] - br[0]) * i / (len(c) - 1) for i in range(len(c))]
    uit = []
    for i, (x, y) in enumerate(c):
        a = c[max(i - 1, 0)]; b = c[min(i + 1, len(c) - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; d = math.hypot(dx, dy) or 1
        nx, ny = dy / d * kant, -dx / d * kant; h = w[i] / 2 - inset
        uit.append((x + nx * h, y + ny * h))
    return "M" + " ".join(f"{_f(x)} {_f(y)}" for x, y in uit[:1]) + "L" + " ".join(f"{_f(x)} {_f(y)}" for x, y in uit[1:])
