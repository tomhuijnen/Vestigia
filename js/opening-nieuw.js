/* Vestigia – openingsanimatie in het nieuwe uiterlijk (update 209, 21 december 2026). Altijd 2,6 seconde, één keer per sessie.
   Alleen met html.nieuw (vanaf 1 januari 2027); daarvóór draait de oude opening uit js/opening.js ongewijzigd.
   1. Op het groen tekenen hoogtelijnen zich van buiten naar binnen, met een lichte inzoom naar de top.
   2. Tegelijk loopt één dier een spoor van de rand naar het midden; de lijnen wijken zacht waar het spoor loopt.
      Nooit de soort van de dagcasus van vandaag of de komende acht dagen, anders is het een hint.
   3. Als de binnenste lijn sluit, stempelt de poot van het logo erin; die lijn licht op en veert mee.
   4. ‘Vestigia’ komt letter voor letter op en staat even stil.
   5. Logo en naam schuiven naar hun plek in de kop, terwijl het papier als een cirkel opengaat vanaf het logo in de kop.
   Een tik of toets slaat de animatie over. Bij ‘minder beweging’ alleen een korte overvloeiing.
   Sneeuw (html.wintersneeuw, t/m 15 januari, js/kerst.js) komt als een paar kleine vlokken in het canvas.
   Alles hangt aan één klok: teken(t). Klare hoogtelijnen staan in een eigen laag, zodat ze niet elk beeld opnieuw
   getekend worden (oudere telefoons). Tooling (video-opname) kan de klok zelf zetten: window.__opHand = true vóór het laden,
   daarna Opening.klok.zet(t) en Opening.klok.einde(). */
"use strict";
(() => {
  const oud = Opening.run;
  /* tijdlijn in ms */
  const T = { stempel: 1150, tegel: 1230, naam: 1280, letter: 32, letterDuur: 240, vlieg: 2010, vliegDuur: 460, weg: 2470, einde: 2600 };

  const kl = (a, b, x) => Math.min(b, Math.max(a, x));
  const deel = (t, a, b) => kl(0, 1, (t - a) / (b - a));
  const uit3 = x => 1 - Math.pow(1 - x, 3);
  const inuit = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgb = s => { const m = String(s).match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0]; };
  const kleur = (a, b, x) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * x)).join(",")})`;

  /* het logo (icons/logo.svg) als losse tegel en poot, zodat de poot eerst alleen kan stempelen */
  const TENEN = [[164, 216, -24], [222, 166, -8], [290, 166, 8], [348, 216, 24]];
  const KUSSEN = `<path d="M256 254C284 254 298 270 316 272C348 276 368 302 366 332C364 366 336 386 306 384C286 383 274 376 256 376C238 376 226 383 206 384C176 386 148 366 146 332C144 302 164 276 196 272C214 270 228 254 256 254Z"/>`;
  const TEEN = `<path d="M0-42C22-42 31-18 30 4C29 24 15 40 0 40C-15 40-29 24-30 4C-31-18-22-42 0-42Z"`;
  const POOT = `<g transform="translate(256 262) scale(1.22) translate(-256 -256)"><g transform="translate(0 16)" fill="#1f4632">${KUSSEN}${TENEN.map(([x, y, r]) => `${TEEN} transform="translate(${x} ${y}) rotate(${r})"/>`).join("")}</g>`
    + `<g fill="url(#opP)">${KUSSEN}${TENEN.map(([x, y, r]) => `${TEEN} transform="translate(${x} ${y}) rotate(${r})"/>`).join("")}</g>`
    + `<g fill="#fff" opacity=".55"><ellipse cx="214" cy="290" rx="26" ry="11" transform="rotate(-18 214 290)"/>${TENEN.map(([x, y, r]) => `<ellipse cx="-9" cy="-20" rx="7" ry="13" transform="translate(${x} ${y}) rotate(${r})"/>`).join("")}</g></g>`;
  const TEGEL = `<svg viewBox="0 0 512 512" width="100%" height="100%" aria-hidden="true"><defs><radialGradient id="opG" cx=".82" cy="0" r="1.25"><stop offset="0" stop-color="#62a97c"/><stop offset=".45" stop-color="#3f7a57"/><stop offset="1" stop-color="#2a573d"/></radialGradient><linearGradient id="opP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbef"/><stop offset="1" stop-color="#e6dbbd"/></linearGradient></defs><rect class="nw-op-bg" width="512" height="512" fill="url(#opG)"/><g class="nw-op-poot">${POOT}</g></svg>`;

  function kiesSoort(){
    try {
      const v = todayIndex(), bezet = new Set(Array.from({ length: 9 }, (_, k) => daily(v + k).id));
      const vrij = Object.keys(SPOREN).filter(k => !bezet.has(SPOREN[k].soort));
      return vrij[Math.floor(Math.random() * vrij.length)] || null;
    } catch(e){ return null; }
  }

  /* Hoogtelijnen: een hoogtekaart met de top in de vorm van logo + naam (afstand tot een rechthoek, dus een kegel met een
     plateau), een paar heuvels aan de randen en wat golving. Lijnen via marching squares, aan elkaar geregen tot paden.
     15 niveaus op vaste afstanden van de top; de binnenste ligt op een kleine marge om logo + naam. */
  function hoogtelijnen(W, H, cx, cy, bw, bh){
    const stap = Math.max(6, Math.round(Math.min(W, H) / 70)), nx = Math.ceil(W / stap) + 2, ny = Math.ceil(H / stap) + 2;
    let zaad = 7;
    const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
    const heuvels = [];
    for (let i = 0; i < 4; i++) heuvels.push({ x: W * (i % 2 ? .9 + rnd() * .25 : -.15 + rnd() * .25), y: H * (i < 2 ? -.08 + rnd() * .3 : .78 + rnd() * .3), sx: Math.min(W, H) * (.2 + rnd() * .12), sy: Math.min(W, H) * (.2 + rnd() * .12), h: .55 + rnd() * .2 });
    const hx = bw / 2, hy = bh / 2, D = Math.hypot(W, H) * .75;
    const afst = (x, y) => Math.hypot(Math.max(Math.abs(x - cx) - hx, 0), Math.max(Math.abs(y - cy) - hy, 0));
    const ruis = (x, y) => .045 * Math.sin(x * .013 + y * .006 + 1.3) + .035 * Math.sin(y * .017 - x * .005) + .02 * Math.sin((x + y) * .029);
    const f = (x, y) => {
      const d = afst(x, y);
      let v = 1 - d / D;
      for (const h of heuvels){ const dx = (x - h.x) / h.sx, dy = (y - h.y) / h.sy; v += .3 * h.h * Math.exp(-(dx * dx + dy * dy) / 2); }
      return v + .55 * ruis(x, y) * Math.min(1, d / (bh * 1.2));
    };
    const g = [];
    for (let j = 0; j < ny; j++){ const r = []; for (let i = 0; i < nx; i++) r.push(f((i - 1) * stap, (j - 1) * stap)); g.push(r); }
    const marge = bh * .7, n = 15, verste = Math.hypot(W, H) * .5;
    const niveaus = Array.from({ length: n }, (_, k) => 1 - (marge + (verste - marge) * Math.pow((n - 1 - k) / (n - 1), 1.25)) / D);
    return niveaus.map((lv, k) => {
      const segs = [];
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++){
        const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], d = g[j + 1][i];
        const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        const X = (i - 1) * stap, Y = (j - 1) * stap, t = (p, q) => (lv - p) / (q - p);
        const bo = [X + t(a, b) * stap, Y], re = [X + stap, Y + t(b, c) * stap], on = [X + t(d, c) * stap, Y + stap], li = [X, Y + t(a, d) * stap];
        segs.push(...{ 1: [[li, on]], 2: [[on, re]], 3: [[li, re]], 4: [[bo, re]], 5: [[li, bo], [on, re]], 6: [[bo, on]], 7: [[li, bo]], 8: [[li, bo]], 9: [[bo, on]], 10: [[li, on], [bo, re]], 11: [[bo, re]], 12: [[li, re]], 13: [[on, re]], 14: [[li, on]] }[idx]);
      }
      const sleutel = p => Math.round(p[0] * 10) + "," + Math.round(p[1] * 10), bij = new Map();
      segs.forEach((sg, i) => sg.forEach(p => { const s = sleutel(p); if (!bij.has(s)) bij.set(s, []); bij.get(s).push(i); }));
      const gebruikt = new Set(), paden = [];
      for (let i = 0; i < segs.length; i++){
        if (gebruikt.has(i)) continue;
        gebruikt.add(i);
        const pad = [segs[i][0], segs[i][1]];
        for (const achter of [true, false]){
          for (;;){
            const eind = achter ? pad[pad.length - 1] : pad[0], vrij = (bij.get(sleutel(eind)) || []).find(x => !gebruikt.has(x));
            if (vrij === undefined) break;
            gebruikt.add(vrij);
            const sg = segs[vrij], volgende = sleutel(sg[0]) === sleutel(eind) ? sg[1] : sg[0];
            achter ? pad.push(volgende) : pad.unshift(volgende);
          }
        }
        if (pad.length > 3) paden.push({ p: pad, len: pad.reduce((s, v, j) => j ? s + Math.hypot(v[0] - pad[j - 1][0], v[1] - pad[j - 1][1]) : 0, 0) });
      }
      return { k, top: k === n - 1, index: k % 4 === 0, paden, inLaag: false };
    });
  }

  function runNieuw(){
    return new Promise(resolve => {
      const el = $("opening"), html = document.documentElement;
      if (!el || html.classList.contains("geen-opening")){ if (el) el.remove(); html.classList.remove("opent"); resolve(); return; }
      let klaar = false, raf = 0;
      function einde(snel){
        if (klaar) return; klaar = true; cancelAnimationFrame(raf);
        try { sessionStorage.setItem("vestigia:geopend", "1"); } catch(e){}    // pas als hij echt klaar is: zo blijft hij na een herlaad niet weg
        html.classList.remove("opent");
        if (snel){ el.style.transition = "opacity .15s ease"; el.style.opacity = 0; setTimeout(() => { el.remove(); resolve(); }, 160); }
        else { el.remove(); resolve(); }
      }
      el.addEventListener("pointerdown", () => einde(true), { once: true });
      addEventListener("keydown", () => einde(true), { once: true });
      if (matchMedia("(prefers-reduced-motion: reduce)").matches){ setTimeout(() => einde(true), 250); return; }
      /* de letter moet geladen zijn voor we meten; hooguit een halve seconde wachten */
      Promise.race([document.fonts ? document.fonts.ready : 0, new Promise(r => setTimeout(r, 500))]).then(() => {
        if (klaar) return;
        try { start(); } catch(e){ einde(true); }
      });

      function start(){
        const donker = html.classList.contains("donker"), W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
        /* de kop meten: de logo-tegel (::before van .mh-title) en de naam */
        const titel = document.querySelector("#masthead .mh-title"), naamKop = titel.querySelector(".mh-name");
        const csT = getComputedStyle(titel, "::before"), csN = getComputedStyle(naamKop), rT = titel.getBoundingClientRect();
        /* Volle kop (pasKop in js/uiterlijk.js): het woord ‘Vestigia’ staat er dan niet in. De naam meten we met het woord even terug
           (zelfde beeld, dus niemand ziet dat); het logo landt op zijn echte plek en de naam vervaagt onderweg. Zonder dit is de
           naam 0 breed en vult het logo het halve scherm (rij 251, gevonden op Toms iPhone, 22 december 2026). */
        const naamWeg = csN.display === "none", kopklein = html.classList.contains("nw-kopklein");
        const tegelK = parseFloat(csT.width), fsK = parseFloat(csN.fontSize);
        if (naamWeg) html.classList.remove("nw-kopklein");
        const rg = document.createRange(); rg.selectNodeContents(naamKop);
        const rN = rg.getBoundingClientRect(), rT2 = titel.getBoundingClientRect(), pad = parseFloat(getComputedStyle(titel).paddingLeft) || 0;
        if (naamWeg && kopklein) html.classList.add("nw-kopklein");
        if (!(rN.width > 10)) throw new Error("de naam in de kop is niet te meten");      // dan geen intro, maar gewoon de app
        const kop = { x: rT.left + pad, y: rT.top + rT.height / 2 - tegelK / 2, tus: rN.left - (rT2.left + pad + tegelK), rond: parseFloat(csT.borderTopLeftRadius) || 10 };
        const k = Math.min(W * .62, 440) / (tegelK + kop.tus + rN.width);     // zo groot is het merk in het midden
        const groen = hex(donker ? "#2c5c40" : "#3f7a57");
        const pv = getComputedStyle(html).getPropertyValue("--paper").trim(), papier = /^#[0-9a-f]{6}$/i.test(pv) ? hex(pv) : [243, 241, 232];
        const naamKleur = rgb(csN.color);

        el.classList.add("nw-op");
        el.innerHTML = `<canvas class="nw-op-doek"></canvas><div class="nw-op-sporen"></div><div class="nw-op-papier"></div>
          <div class="nw-op-merk" style="gap:${kop.tus * k}px"><div class="nw-op-tegel" style="width:${tegelK * k}px;height:${tegelK * k}px;border-radius:${kop.rond * k}px">${TEGEL}</div>`
          + `<span class="nw-op-naam">${"Vestigia".split("").map(c => `<i>${c}</i>`).join("")}</span></div>`;
        el.style.background = kleur(groen, groen, 0);
        const doek = el.querySelector(".nw-op-doek"), ctx = doek.getContext("2d");
        doek.width = W * dpr; doek.height = H * dpr; ctx.scale(dpr, dpr);
        const merk = el.querySelector(".nw-op-merk"), tegel = el.querySelector(".nw-op-tegel"), bg = el.querySelector(".nw-op-bg"), poot = el.querySelector(".nw-op-poot");
        const naamEl = el.querySelector(".nw-op-naam"), letters = [...naamEl.children], vel = el.querySelector(".nw-op-papier");
        Object.assign(naamEl.style, { fontFamily: csN.fontFamily, fontWeight: csN.fontWeight, fontSize: fsK * k + "px",
          lineHeight: csN.lineHeight === "normal" ? "1.05" : String(parseFloat(csN.lineHeight) / fsK),
          letterSpacing: csN.letterSpacing === "normal" ? "0px" : parseFloat(csN.letterSpacing) * k + "px" });
        vel.style.background = `rgb(${papier.join(",")})`;
        const mb = merk.offsetWidth, mh = merk.offsetHeight;
        const groot = { x: W / 2 - mb / 2, y: H * .46 - mh / 2 };
        const tegelC = { x: groot.x + tegelK * k / 2, y: groot.y + mh / 2 }, mid = { x: groot.x + mb / 2, y: groot.y + mh / 2 };
        const doel = { x: kop.x, y: kop.y - (mh / k - tegelK) / 2 };          // de tegel landt op de tegel in de kop
        const kopC = { x: kop.x + tegelK / 2, y: kop.y + tegelK / 2 }, straal = Math.hypot(Math.max(kopC.x, W - kopC.x), Math.max(kopC.y, H - kopC.y)) * 1.02;

        /* sneeuw (t/m 15 januari): weinig en klein, zodat het rustig blijft */
        const sneeuw = html.classList.contains("wintersneeuw") ? Array.from({ length: W < 500 ? 17 : 30 }, (_, i) => ({ x: ((i * .61803) % 1) * W, y0: ((i * .3819) % 1) * H, v: .16 + ((i * .7548) % 1) * .2, r: (1 + ((i * .5698) % 1) * 1.8) * .75, z: (((i * .9) % 1) - .5) * 30 })) : [];

        /* het spoor: van de rand naar de tegel, zo lang dat het het beeld in loopt */
        const prenten = [];
        let masker = null;
        const id = kiesSoort();
        if (id){
          const u = Math.max(40, tegelK * k * .7);
          const bron = { x: W * (W > H ? .3 : .08), y: H + u * 2 }, hoek = Math.atan2(tegelC.y - bron.y, tegelC.x - bron.x), rot = hoek + Math.PI / 2;
          const lengte = Math.hypot(tegelC.x - bron.x, tegelC.y - bron.y);
          let n = 3, pts = spoorPatroon(id, n);
          while (n < 40){ const ys = pts.map(p => p.y); if ((Math.max(...ys) - Math.min(...ys)) * u >= lengte) break; pts = spoorPatroon(id, ++n); }
          pts.sort((a, b) => b.y - a.y);
          const laatste = pts[pts.length - 1], cos = Math.cos(rot), sin = Math.sin(rot), afstand = u * 1.9;
          const laag = el.querySelector(".nw-op-sporen");
          pts.forEach((p, i) => {
            const lx = p.x * u, ly = (p.y - laatste.y) * u;
            const x = tegelC.x + lx * cos - ly * sin - Math.cos(hoek) * afstand, y = tegelC.y + lx * sin + ly * cos - Math.sin(hoek) * afstand;
            const w = document.createElement("div"), basis = `rotate(${rot * 180 / Math.PI + p.r}deg)${p.spiegel ? " scaleX(-1)" : ""}`;
            w.style.cssText = `left:${x - u / 2}px;top:${y - u * .55}px;width:${u}px;height:${u * 1.1}px`;
            w.innerHTML = prentSVG(id, p.voet, `width="100%" height="100%"`);
            laag.appendChild(w);
            prenten.push({ el: w, x, y, basis, t0: 20 + i * ((T.stempel - 170) / pts.length) });
          });
          el.setAttribute("data-soort", id);
          /* waar het spoor loopt, wijken de lijnen: een zachte band die uit het lijnencanvas wordt weggegumd */
          masker = document.createElement("canvas"); masker.width = W * dpr; masker.height = H * dpr;
          const m = masker.getContext("2d"); m.scale(dpr, dpr); m.filter = `blur(${u * .5}px)`; m.strokeStyle = "#000"; m.lineCap = m.lineJoin = "round"; m.lineWidth = u * 2;
          m.beginPath(); prenten.forEach((p, i) => i ? m.lineTo(p.x, p.y) : m.moveTo(p.x, p.y)); m.lineTo(tegelC.x, tegelC.y); m.stroke();
        }

        const lijnen = hoogtelijnen(W, H, mid.x, mid.y, mb, mh);
        const vast = document.createElement("canvas"); vast.width = W * dpr; vast.height = H * dpr;
        const vc = vast.getContext("2d"); vc.scale(dpr, dpr);

        function lijn(c, pd, deel1){
          c.beginPath();
          let over = pd.len * deel1;
          c.moveTo(pd.p[0][0], pd.p[0][1]);
          for (let i = 1; i < pd.p.length && over > 0; i++){
            const [x0, y0] = pd.p[i - 1], [x1, y1] = pd.p[i], l = Math.hypot(x1 - x0, y1 - y0);
            if (l <= over){ c.lineTo(x1, y1); over -= l; } else { c.lineTo(x0 + (x1 - x0) * over / l, y0 + (y1 - y0) * over / l); over = 0; }
          }
          c.stroke();
        }

        function teken(t){
          const vl = inuit(deel(t, T.vlieg, T.vlieg + T.vliegDuur)), weg = deel(t, T.weg, T.einde);
          el.style.opacity = 1 - weg;
          if (weg > 0) html.classList.remove("opent");
          vel.style.clipPath = `circle(${straal * uit3(deel(t, T.vlieg + 60, T.vlieg + T.vliegDuur + 40))}px at ${kopC.x}px ${kopC.y}px)`;
          ctx.clearRect(0, 0, W, H);
          /* hoogtelijnen, van buiten naar binnen, met een lichte inzoom naar de top */
          const zoom = 1.14 - .14 * uit3(deel(t, 0, T.stempel + 200)) + .07 * vl;
          ctx.save(); ctx.translate(mid.x, mid.y); ctx.scale(zoom, zoom); ctx.translate(-mid.x, -mid.y);
          ctx.lineJoin = ctx.lineCap = vc.lineJoin = vc.lineCap = "round";
          for (const lv of lijnen){
            if (lv.inLaag) continue;
            const start = -420 + lv.k * 62, x = uit3(deel(t, start, start + 450));
            if (x <= 0) continue;
            const puls = lv.top ? Math.sin(Math.PI * deel(t, T.stempel, T.stempel + 520)) : 0;
            if (!lv.top && x >= 1){        // klaar: één keer in de vaste laag
              lv.inLaag = true;
              vc.strokeStyle = `rgba(255,255,255,${lv.index ? .225 : .1275})`; vc.lineWidth = lv.index ? 1.8 : 1.2;
              lv.paden.forEach(pd => lijn(vc, pd, 1));
              continue;
            }
            const a = Math.min(1, (lv.top ? (.62 + .38 * puls) * (1 - .6 * deel(t, T.naam + 300, T.vlieg)) : (lv.index ? .225 : .1275)) * (1 - vl));
            if (puls){ ctx.save(); ctx.translate(mid.x, mid.y); ctx.scale(1 + .045 * puls, 1 + .045 * puls); ctx.translate(-mid.x, -mid.y); }
            ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = lv.top ? 2.2 + 1.2 * puls : lv.index ? 1.8 : 1.2;
            lv.paden.forEach(pd => lijn(ctx, pd, x));
            if (puls) ctx.restore();
          }
          ctx.globalAlpha = 1 - vl; ctx.drawImage(vast, 0, 0, W, H); ctx.globalAlpha = 1;
          ctx.restore();
          if (masker){ ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = .6 * (1 - deel(t, T.stempel, T.vlieg)); ctx.drawImage(masker, 0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; }
          for (const s of sneeuw){
            const y = (s.y0 + s.v * (t + 4000)) % (H + 20) - 10, x = s.x + Math.sin((t + s.y0 * 9) / 700) * s.z * .4;
            ctx.fillStyle = `rgba(255,255,255,${.85 * (1 - vl)})`; ctx.beginPath(); ctx.arc(x, y, s.r, 0, Math.PI * 2); ctx.fill();
          }
          /* het spoor */
          const spoorWeg = deel(t, T.stempel + 150, T.vlieg + 120);
          for (const p of prenten){
            const a = deel(t, p.t0, p.t0 + 200), ouder = deel(t, p.t0 + 260, p.t0 + 900);
            p.el.style.opacity = a * (.85 - .35 * ouder) * (1 - spoorWeg);
            p.el.style.transform = p.basis + ` scale(${1.25 - .25 * uit3(a)})`;
          }
          /* het merk: de poot stempelt, de tegel komt erachter, de letters komen op */
          const st = deel(t, T.stempel, T.stempel + 230), tg = deel(t, T.tegel, T.tegel + 260);
          poot.style.opacity = st; poot.style.transform = `scale(${1.35 - .35 * uit3(st)})`;
          bg.style.opacity = uit3(tg);
          tegel.style.boxShadow = `0 ${10 * (1 - vl)}px ${28 * (1 - vl)}px -10px rgba(0,0,0,${.35 * (1 - vl) * tg})`;
          letters.forEach((l, i) => {
            const x = deel(t, T.naam + i * T.letter, T.naam + i * T.letter + T.letterDuur);
            l.style.opacity = x; l.style.transform = `translateY(${(1 - uit3(x)) * .32}em)`;
          });
          naamEl.style.color = kleur([255, 255, 255], naamKleur, deel(vl, 0, .4));      // vroeg: het papier bereikt de naam al snel
          if (naamWeg) naamEl.style.opacity = 1 - deel(vl, 0, .45);
          const s = 1 + (1 / k - 1) * vl;
          merk.style.transform = `translate(${groot.x + (doel.x - groot.x) * vl}px,${groot.y + (doel.y - groot.y) * vl}px) scale(${s})`;
        }

        teken(0);
        if (window.__opHand){ Opening.klok = { zet: teken, duur: T.einde, einde: () => einde(false) }; return; }
        const t0 = performance.now();
        const loop = () => {
          if (klaar) return;
          const t = performance.now() - t0;
          try { teken(t); } catch(e){ einde(true); return; }
          if (t >= T.einde) einde(false); else raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      }
    });
  }

  Opening.run = () => document.documentElement.classList.contains("nieuw") ? runNieuw() : oud();
  Opening.T2 = T;
})();
