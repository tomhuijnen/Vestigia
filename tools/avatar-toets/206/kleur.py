from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':200,'height':40*48},device_scale_factor=1)
    pg.goto('file:///home/claude/werk/basis.html');pg.wait_for_timeout(400)
    ids=pg.evaluate("""()=>{const ids=Object.keys(AVATARS_N2);let h='';for(const a of ids){h+='<div style="position:relative;height:40px">'+['groen','klaproos','nacht','mint'].map((k,i)=>avatarSVG({avatar:a,color:k,niveau:2}).replace('<svg','<svg width=34 height=34 style="position:absolute;top:0;left:'+(i*40)+'px"')).join('')+'</div>'}document.body.innerHTML=h;document.body.style.margin=0;return ids}""")
    pg.wait_for_timeout(400);pg.screenshot(path='_k.png');b.close()
im=np.asarray(Image.open('_k.png').convert('RGB'),dtype=float)
yy,xx=np.mgrid[0:34,0:34];m=((xx-16.5)**2+(yy-16.5)**2)<16**2
r=[]
for i,a in enumerate(ids):
    t=[im[i*40:i*40+34,j*40:j*40+34][m] for j in range(4)]
    d=np.mean([np.abs(t[0]-t[j]).mean() for j in (1,2,3)])
    r.append((round(d,1),a))
r.sort();print(' '.join(f'{a}:{d}' for d,a in r))
print('zichtbaar effect (<8):',sum(d<8 for d,a in r),'van',len(r))
