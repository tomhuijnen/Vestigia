# Update 173: contactsheet van avatars (groot + 34 px). Werkmap /home/claude/werk; extra.js = Object.assign(AVATARS_N2, {...}) met conceptversies.
# Contactsheet: python3 blad.py uit.png "id:niveau,id:niveau,..." [kleur] [extra.js]
import sys, json, pathlib, re
from playwright.sync_api import sync_playwright
R = pathlib.Path('/home/claude/vestigia')
uit, lijst = sys.argv[1], sys.argv[2].split(',')
kleuren = sys.argv[3].split('+') if len(sys.argv) > 3 and sys.argv[3] else ['groen']
extra = pathlib.Path(sys.argv[4]).read_text() if len(sys.argv) > 4 and sys.argv[4] else ''
prof = (R/'js/profiel.js').read_text().split('\nconst Profiel = (() =>')[0]   # alles vóór de Profiel-module
med = ["europese-steur","gestippelde-alver","grijze-grootoorvleermuis","hop","kleine-vliegenvanger","knoflookpad","noordse-woelmuis","ruigpootuil","tweekleurige-vleermuis"]
js = (R/'data/avatars.js').read_text() + '\n' + (R/'data/avatars-niveau2.js').read_text().replace('const AVATARS_N2','var AVATARS_N2') + '\n' + extra + \
  f'\nconst esc=s=>s; const MEDALS={json.dumps([{"id":m} for m in med])};\n' + prof
html = f"""<html><body style="margin:0;background:#f4efe4;font:11px sans-serif"><style>.av-glans{{display:none}}
.c{{display:inline-block;margin:6px;text-align:center;vertical-align:top}}</style><div id=o></div><script>{js}
const W=+(location.hash.slice(1)||150), LL={json.dumps(lijst)}, KK={json.dumps(kleuren)}; let h='';
for(const k of KK) for(const e of LL){{const [a,n]=e.split(':');
 h+=`<div class=c>${{avatarSVG({{avatar:a,color:k,niveau:+n}}).replace('<svg','<svg width=${{W}} height=${{W}}')}}<br>${{avatarSVG({{avatar:a,color:k,niveau:+n}}).replace('<svg','<svg width=34 height=34')}}<br>${{a}} n${{n}} ${{k}}</div>`;}}
o.innerHTML=h;</script></body></html>"""
pathlib.Path('blad.html').write_text(html)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = b.new_page(viewport={'width':int(sys.argv[6]) if len(sys.argv)>6 else 1000,'height':400}); pg.on('pageerror', lambda e: print('ERR', e))
    pg.goto('file:///home/claude/werk/blad.html#'+(sys.argv[5] if len(sys.argv)>5 else '150')); pg.wait_for_timeout(300)
    pg.screenshot(path=uit, full_page=True); b.close()
