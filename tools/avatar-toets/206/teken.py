import sys,json
from playwright.sync_api import sync_playwright
GROEPEN=[("Gratis",["das","egel","eekhoorn","vos"]),
("Prestige",["wolf","zeearend","edelhert"]),
("Dwaalgast",["dg-walrus","dg-beloega","dg-lammergier","dg-zwaardvis","dg-lederschildpad","dg-scharrelaar","dg-lynx","dg-sneeuwuil","dg-grote-trap","dg-oleanderpijlstaart"]),
("Medaille",["ruigpootuil","tweekleurige-vleermuis","grijze-grootoorvleermuis","noordse-woelmuis","knoflookpad","gestippelde-alver","europese-steur","hop","kleine-vliegenvanger","zwarte-wouw"]),
("Shop en overig",["ree","bever","otter","kerkuil","ijsvogel","oehoe","zandhagedis","levendbarende-hagedis","adder","gewone-pad","beekdonderpad","boomkikker","vuursalamander","grote-modderkruiper","kwabaal","grote-vos","bosbeekjuffer","vliegend-hert","winter-hermelijn","nachtegaal"])]
NIEUW=["dg-walrus","dg-beloega","dg-lammergier","dg-zwaardvis","dg-lederschildpad","dg-scharrelaar","ruigpootuil","tweekleurige-vleermuis","grijze-grootoorvleermuis","noordse-woelmuis","knoflookpad","gestippelde-alver","europese-steur","hop","kleine-vliegenvanger","dg-lynx","vos","ree","wolf","winter-hermelijn","adder","zeearend"]
mode,kleur,uit=sys.argv[1],sys.argv[2],sys.argv[3]
groepen=[g for g in GROEPEN if len(sys.argv)<5 or g[0] in sys.argv[4].split(',')]
js="""([G,N,mode,kleur])=>{let h='';const nm=a=>a.replace('dg-','').replace(/-/g,' ');
for(const [t,ids] of G){h+='<h3>'+t+'</h3><div class=g>';for(const a of ids){
 if(mode=='groot'){h+='<div class=c style="--w:118px"><b>'+nm(a)+(N.includes(a)?' ★':'')+'</b>'+avatarSVG({avatar:a,color:kleur,niveau:2}).replace('<svg','<svg width=110 height=110')+'</div>';}
 else if(mode=='paar'){h+='<div class=c style="--w:150px"><b>'+nm(a)+(N.includes(a)?' ★':'')+'</b>'+[1,2].map(n=>avatarSVG({avatar:a,color:kleur,niveau:n}).replace('<svg','<svg width=70 height=70')).join(' ')+'</div>';}
 else {h+='<div class=c style="--w:92px"><b>'+nm(a)+(N.includes(a)?' ★':'')+'</b>'+[1,2].map(n=>avatarSVG({avatar:a,color:kleur,niveau:n}).replace('<svg','<svg width=34 height=34 style="margin:2px"')).join('')+'</div>';}
}h+='</div>';}document.getElementById('o').innerHTML=h;}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':760,'height':400},device_scale_factor=1 if mode=='klein' else 1.5)
    errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/werk/basis.html');pg.wait_for_timeout(500)
    pg.evaluate(js,[groepen,NIEUW,mode,kleur]);pg.wait_for_timeout(400)
    pg.screenshot(path=uit,full_page=True);b.close()
print(errs[:3])
