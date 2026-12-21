# Ranglijsttoets: per kleur een rij paren (n1 | n2) op 34 px, daarna 4x vergroot zonder gladstrijken
import sys, pathlib, re
from PIL import Image
from playwright.sync_api import sync_playwright
ids = sys.argv[1].split(','); kleuren = sys.argv[2].split('+'); uit = sys.argv[3]
html = pathlib.Path('blad.html').read_text()
html = re.sub(r"const W=.*?o\.innerHTML=h;", "const IDS=%s,KL=%s;let h='';for(const k of KL){h+='<div style=\"height:40px;white-space:nowrap\">';for(const a of IDS){for(const n of [1,2])h+=avatarSVG({avatar:a,color:k,niveau:n}).replace('<svg','<svg width=34 height=34 style=\"margin:3px\"');h+='<span style=\"display:inline-block;width:18px\"></span>';}h+='</div>';}o.innerHTML=h;" % (ids, kleuren), html, flags=re.S)
pathlib.Path('toets.html').write_text(html)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg = b.new_page(viewport={'width':560,'height':40*len(kleuren)+10})
    pg.on('pageerror', lambda e: print('ERR', e)); pg.goto('file:///home/claude/werk/toets.html'); pg.wait_for_timeout(300)
    pg.screenshot(path='_t.png'); b.close()
im = Image.open('_t.png'); im.resize((im.width*2, im.height*2), Image.NEAREST).save(uit)
