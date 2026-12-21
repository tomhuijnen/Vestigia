from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np, json, sys
kleur=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':100,'height':40*48},device_scale_factor=1)
    pg.goto('file:///home/claude/werk/basis.html');pg.wait_for_timeout(400)
    ids=pg.evaluate("""(k)=>{const ids=Object.keys(AVATARS_N2);let h='';for(const a of ids){h+='<div style="position:relative;height:40px">'+[1,2].map((n,i)=>avatarSVG({avatar:a,color:k,niveau:n}).replace('<svg','<svg width=34 height=34 style="position:absolute;top:0;left:'+(i*40)+'px"')).join('')+'</div>'}document.body.innerHTML=h;document.body.style.margin=0;return ids}""",kleur)
    pg.wait_for_timeout(400);pg.screenshot(path='_d.png');b.close()
im=np.asarray(Image.open('_d.png').convert('L'),dtype=float)
yy,xx=np.mgrid[0:34,0:34];mask=((xx-16.5)**2+(yy-16.5)**2)<16**2
res=[]
for i,a in enumerate(ids):
    A=im[i*40:i*40+34,0:34];B=im[i*40:i*40+34,40:74]
    d=np.abs(A-B)[mask].mean()
    # structural: compare blurred edges
    res.append((round(d,1),a))
for d,a in sorted(res): print(d,a)
