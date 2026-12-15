import sys
from playwright.sync_api import sync_playwright
# een.py UIT.png avatar[,avatar] [kleuren] [extra.js]
uit,ids=sys.argv[1],sys.argv[2].split(',')
kl=(sys.argv[3] if len(sys.argv)>3 else 'groen,mint,winter,robijn').split(',')
extra=open(sys.argv[4]).read() if len(sys.argv)>4 else ''
js="""([ids,kl])=>{let h='';for(const a of ids){h+='<h3>'+a+'</h3>';for(const k of kl){h+='<div style="display:inline-block;margin:4px 10px;text-align:center"><small>'+k+'</small><br>'+[1,2].map(n=>avatarSVG({avatar:a,color:k,niveau:n}).replace('<svg','<svg width=130 height=130 style="margin:2px"')).join('')+'<br>'+[1,2].map(n=>avatarSVG({avatar:a,color:k,niveau:n}).replace('<svg','<svg width=34 height=34 style="margin:4px"')).join('')+'</div>'}}document.getElementById('o').innerHTML=h;}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':1180,'height':300},device_scale_factor=1)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.route('https://**',lambda r:r.abort())
    pg.goto('file:///home/claude/werk/basis.html');pg.wait_for_timeout(300)
    if extra: pg.evaluate(extra)
    pg.evaluate(js,[ids,kl]);pg.wait_for_timeout(300)
    pg.screenshot(path=uit,full_page=True);b.close()
print(errs[:3])
