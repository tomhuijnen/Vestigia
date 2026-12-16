import sys
from playwright.sync_api import sync_playwright
uit,a,k=sys.argv[1],sys.argv[2],sys.argv[3]; extra=open(sys.argv[4]).read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':420,'height':420});pg.route('https://**',lambda r:r.abort())
    pg.goto('file:///home/claude/werk/basis.html');pg.wait_for_timeout(300);pg.evaluate(extra)
    pg.evaluate("([a,k])=>{document.body.innerHTML=avatarSVG({avatar:a,color:k,niveau:2}).replace('<svg','<svg width=400 height=400')}",[a,k])
    pg.screenshot(path=uit);b.close()
