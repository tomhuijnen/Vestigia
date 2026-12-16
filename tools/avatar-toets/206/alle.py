from playwright.sync_api import sync_playwright
J="""()=>{const L='ruigpootuil kerkuil gestippelde-alver adder dg-lederschildpad'.split(' ');
const K=Object.keys(KLEUREN);let h='<div style="display:grid;grid-template-columns:96px repeat('+K.length+',42px);gap:3px;padding:6px;align-items:center;font-size:10px"><div></div>'+K.map(k=>'<div style="writing-mode:vertical-rl;height:52px">'+k+'</div>').join('');
for(const a of L){h+='<div>'+a.replace('dg-','').replace('grijze-','').replace(/-/g,' ')+'</div>'+K.map(k=>avatarSVG({avatar:a,color:k,niveau:2}).replace('<svg','<svg width=40 height=40')).join('')}
document.getElementById('o').innerHTML=h+'</div>'}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':800,'height':300},device_scale_factor=1.5)
    pg.goto('file:///home/claude/werk/basis.html');pg.wait_for_timeout(400);pg.evaluate(J);pg.wait_for_timeout(400)
    pg.screenshot(path='3-alle-kleuren.png',full_page=True);b.close()
