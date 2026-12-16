import sys
from playwright.sync_api import sync_playwright
# toon.py UIT.png id1,id2 kleuren over.js
uit,ids,kl=sys.argv[1],sys.argv[2].split(','),sys.argv[3].split(',')
extra=open(sys.argv[4]).read() if len(sys.argv)>4 else ''
js="""([ids,kl])=>{const nm=a=>a.replace('dg-','').replace(/-/g,' ');let h='<style>.t{display:grid;grid-template-columns:70px repeat('+kl.length+',96px);gap:4px 6px;padding:6px 10px;align-items:center;font:12px sans-serif}.t b{text-align:center;font-weight:500}</style>';
for(const a of ids){h+='<h3>'+nm(a)+' · niveau 1 → 2</h3><div class=t><div></div>'+kl.map(k=>'<b>'+k+'</b>').join('');
for(const n of [1,2]) h+='<div>niveau '+n+'</div>'+kl.map(k=>avatarSVG({avatar:a,color:k,niveau:n}).replace('<svg','<svg width=92 height=92')).join('');
h+='<div>34 px</div>'+kl.map(k=>'<div style="display:flex;justify-content:center;align-items:center;gap:2px">'+[1,2].map(n=>avatarSVG({avatar:a,color:k,niveau:n}).replace('<svg','<svg width=34 height=34 style="display:block"')).join('→')+'</div>').join('')+'</div>'}
document.getElementById('o').innerHTML=h}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':100+102*len(kl),'height':200},device_scale_factor=2)
    pg.route('https://**',lambda r:r.abort())
    pg.goto('file:///home/claude/werk/basis.html');pg.wait_for_timeout(300)
    if extra: pg.evaluate(extra)
    pg.evaluate(js,[ids,kl]);pg.wait_for_timeout(300)
    pg.screenshot(path=uit,full_page=True);b.close()
