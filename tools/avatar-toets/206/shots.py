from playwright.sync_api import sync_playwright
J1="""()=>{const rij=['vos','wolf','dg-walrus','hop','eekhoorn','bever'],K=['groen','klaproos','nacht','diamant'];
let h='<h3>Niveau 2 in vier spelerskleuren</h3><div style="display:grid;grid-template-columns:110px repeat(4,74px);gap:6px 4px;padding:6px 10px;align-items:center"><div></div>'+K.map(k=>'<b style="font-size:12px;text-align:center">'+k+'</b>').join('');
for(const a of rij){h+='<div style="font-size:13px">'+a.replace('dg-','')+'</div>'+K.map(k=>avatarSVG({avatar:a,color:k,niveau:2}).replace('<svg','<svg width=68 height=68')).join('')}
document.getElementById('o').innerHTML=h+'</div>'}"""
J2="""()=>{const zwak=['edelhert','das','egel','vuursalamander','bosbeekjuffer','dg-oleanderpijlstaart','gewone-pad','oehoe','boomkikker','dg-sneeuwuil','dg-grote-trap','zwarte-wouw'],ref=['vos','hop','kleine-vliegenvanger','ree'];
const blok=(t,ids)=>'<h3>'+t+'</h3><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px 6px;padding:6px 10px">'+ids.map(a=>'<div style="text-align:center;font-size:12px"><div style="display:flex;justify-content:center;align-items:center;gap:2px">'+[1,2].map(n=>avatarSVG({avatar:a,color:'groen',niveau:n}).replace('<svg','<svg width=34 height=34 style="margin:2px"')).join('<span style="font-size:11px">→</span>')+'</div><div>'+a.replace('dg-','').replace(/-/g,' ')+'</div></div>').join('')+'</div>';
document.getElementById('o').innerHTML=blok('Kleine stap: niveau 1 → 2 op ranglijstformaat',zwak)+blok('Ter vergelijking: nieuw getekend (14 dec)',ref)}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    for js,uit,w in [(J1,'1-kleuren.png',430),(J2,'2-ranglijst.png',430)]:
        pg=b.new_page(viewport={'width':w,'height':300},device_scale_factor=2.5)
        pg.goto('file:///home/claude/werk/basis.html');pg.wait_for_timeout(400);pg.evaluate(js);pg.wait_for_timeout(300)
        pg.screenshot(path=uit,full_page=True)
    b.close()
