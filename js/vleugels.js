/* Vestigia update 49 – vleugels achter het avatar-rondje (live 28 november 2026; in de shop vanaf de lanceerdatum).
   Drie vogelvleugels, opgebouwd als een echte vleugel (handpennen, armpennen, dekveren, duimvleugeltje, voorrand),
   elk met een eigen slag: kerkuil (stille vlucht, donsveertje), ijsvogel (zoemend, schittering, waterdruppels) en
   zeearend (diepe slag, losse vingers). De tekening en de beweging worden hier in de app uitgerekend, één keer per
   bezoek en pas als er vleugels in beeld komen; de veren staan daarna als <use> in de lagen van elke avatar.
   Ontwerp en previews: claude.ai-project Vestigia, techniek/vleugels-49.mjs en techniek/vleugels-49-beweging.mjs.
   Gebruik: Vleugels.om(html, "zeearend", "groot" | "klein" | "mid"). Rangorde: avatar → levelring → vleugels → laurier. */
"use strict";
const Vleugels = (() => {
  const SOORTEN_LIJST = ["kerkuil", "ijsvogel", "zeearend"];
  const SLAG_START = { kerkuil: 6.2, ijsvogel: 6.3, zeearend: 5.3 };   // gelijk aan SOORT.*.start in beweging()
  let klaar = null;

  /* ---------- tekening (gelijk aan techniek/vleugels-49.mjs) ---------- */
  function tekening(){


    let zaad = 7; const ruis = () => { zaad = (zaad * 9301 + 49297) % 233280; return zaad / 233280 - .5; };
    const r1 = v => (Math.round(v * 10) / 10).toString();
    const rad = a => a * Math.PI / 180;
    const lerp = (a, b, t) => a + (b - a) * t;
    const P = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

    /* Catmull-Rom → kubische bezier, voor vloeiende randen */
    function glad(pts, dicht){
      if (pts.length < 3) return "M" + pts.map(p => r1(p[0]) + " " + r1(p[1])).join("L");
      const n = pts.length, q = i => pts[dicht ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
      let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
      for (let i = 0; i < (dicht ? n : n - 1); i++){
        const p0 = q(i - 1), p1 = q(i), p2 = q(i + 1), p3 = q(i + 2);
        d += `C${r1(p1[0] + (p2[0] - p0[0]) / 6)} ${r1(p1[1] + (p2[1] - p0[1]) / 6)} ${r1(p2[0] - (p3[0] - p1[0]) / 6)} ${r1(p2[1] - (p3[1] - p1[1]) / 6)} ${r1(p2[0])} ${r1(p2[1])}`;
      }
      return d + (dicht ? "Z" : "");
    }

    /* ---------- één veer, langs +x (basis 0, punt L) ----------
       +y = buitenvlag (naar de voorrand / vleugelpunt), −y = binnenvlag. */
    function veer(o){
      const { L, W, buiten = .36, punt = "rond", knip = .58, buig = -.05, k, banden = [], stippen = [], zoom, baard = true, kam, franje, verm } = o;
      const N = 10, us = Array.from({ length: N + 1 }, (_, i) => i / N);
      const s = u => buig * L * u * u;                                    // schacht buigt naar achteren
      const voet = u => Math.min(1, .45 + u * 6);                         // smalle voet
      const vorm = u => {                                                 // breedte-factor van de binnenvlag
        if (punt === "vinger"){
          const v = u < knip ? 1 : u < knip + .06 ? lerp(1, .46, (u - knip) / .06) : .46;
          const t0 = .86; return voet(u) * v * (u < t0 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - t0) / (1 - t0)) ** 2)));
        }
        const t0 = punt === "spits" ? .62 : punt === "dek" ? .45 : punt === "arm" ? .84 : .74;
        const tip = u < t0 ? 1 : punt === "spits" ? Math.max(0, 1 - ((u - t0) / (1 - t0)) ** 1.5) : Math.sqrt(Math.max(0, 1 - ((u - t0) / (1 - t0)) ** 2));
        return voet(u) * tip;
      };
      const buitenVorm = u => punt === "vinger" ? vorm(u) * (u < knip ? 1 : 1.6) : vorm(Math.min(1, u * 1.04));
      const bui = u => [u * L, s(u) + W * buiten * buitenVorm(u)];
      const bin = u => [u * L, s(u) - W * vorm(u)];
      const sch = u => [u * L, s(u)];
      const vlag = (rand) => glad([...us.map(sch), ...us.slice().reverse().map(rand)], true);
      let h = `<path d="${vlag(bin)}" fill="${k.binnen}"/><path d="${vlag(bui)}" fill="${k.buiten || k.binnen}"/>`;
      /* grijze spikkelwaas (kerkuil): een patroon over de buitenste helft */
      if (verm) h += `<path d="${glad([...us.slice(4).map(bui), ...us.slice(4).reverse().map(bin)], true)}" fill="${verm}" fill-opacity=".55"/>`;
      /* dwarsbanden (bv. kerkuil): over beide vlaggen, precies binnen de rand */
      for (const b of banden){
        const uu = Array.from({ length: 5 }, (_, i) => lerp(b.u, b.u + b.d, i / 4));
        h += `<path d="${glad([...uu.map(bui), ...uu.slice().reverse().map(bin)], true)}" fill="${b.c}" fill-opacity="${b.o ?? .5}"/>`;
      }
      /* baardjes: schuin van de schacht naar de rand, als fijne textuur */
      if (baard){
        let d = "";
        for (let u = .14; u < .9; u += .075){
          const [x0, y0] = sch(u), [x1, y1] = bin(Math.min(1, u + .07)), [x2, y2] = bui(Math.min(1, u + .05));
          d += `M${r1(x0)} ${r1(y0)}L${r1(lerp(x0, x1, .92))} ${r1(lerp(y0, y1, .92))}M${r1(x0)} ${r1(y0)}L${r1(lerp(x0, x2, .85))} ${r1(lerp(y0, y2, .85))}`;
        }
        h += `<path d="${d}" stroke="${k.baard || "#000"}" stroke-opacity="${k.baardO ?? .16}" stroke-width=".22" fill="none"/>`;
      }
      /* stippen (kerkuil-dekveren, ijsvogel-spikkels): u langs de veer, v = −1..1 over de breedte */
      for (const st of stippen){
        if (st.kans !== undefined && Math.abs(ruis()) * 2 > st.kans) continue;
        const [x, y] = sch(st.u), w = st.v < 0 ? W * vorm(st.u) : W * buiten * buitenVorm(st.u);
        h += (st.rand ? `<circle cx="${r1(x)}" cy="${r1(y + st.v * w)}" r="${r1(st.r * 1.45)}" fill="${st.rand}"/>` : "") + `<circle cx="${r1(x)}" cy="${r1(y + st.v * w)}" r="${r1(st.r)}" fill="${st.c}"/>`;
      }
      /* rand: lichte zoom (zeearend) of donkere contour, en de schacht */
      const omtrek = glad([...us.map(bui), ...us.slice(1).reverse().map(bin)], true);
      if (zoom) h += `<path d="${glad([...us.slice(4).map(bui), ...us.slice(4).reverse().map(bin)], false)}" stroke="${zoom}" stroke-width="${r1(Math.min(.8, W * .18))}" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".7"/>`;
      h += `<path d="${omtrek}" fill="none" stroke="${k.rand}" stroke-width=".26" stroke-opacity=".45"/>`;
      /* kammetje (kerkuil, buitenste handpen): fijne tandjes langs de buitenrand – daardoor vliegt een uil geluidloos */
      if (kam){
        let d = "";
        for (let u = .12; u < .82; u += .028){ const [x, y] = bui(u), [x2] = bui(u + .02); d += `M${r1(x)} ${r1(y)}L${r1(x2 + .5)} ${r1(y + .75)}`; }
        h += `<path d="${d}" stroke="${kam}" stroke-width=".22" stroke-linecap="round" fill="none"/>`;
      }
      /* zachte franje langs de binnenrand en de punt (kerkuil): fijne haartjes */
      if (franje){
        let d = "";
        for (let u = .35; u <= .985; u += .045){ const [x, y] = bin(u); d += `M${r1(x)} ${r1(y)}l${r1(.35 + u * .3)} ${r1(-.55)}`; }
        const [tx, ty] = sch(1); d += `M${r1(tx - .2)} ${r1(ty)}l.7 .15M${r1(tx - .4)} ${r1(ty - .3)}l.7 -.1`;
        h += `<path d="${d}" stroke="${franje}" stroke-width=".18" stroke-linecap="round" stroke-opacity=".55" fill="none"/>`;
      }
      h += `<path d="M${r1(L * .02)} 0Q${r1(L * .5)} ${r1(s(.5) * 1.2)} ${r1(L * .97)} ${r1(s(.97))}" stroke="${k.schacht}" stroke-width="${r1(Math.max(.18, W * .07))}" fill="none" stroke-linecap="round" stroke-opacity=".85"/>`;
      return h;
    }
    const zet = (x, y, a, inhoud, klas) => klas
      ? `<g transform="translate(${r1(x)} ${r1(y)})"><g class="${klas}"><g transform="rotate(${r1(a)})">${inhoud}</g></g></g>`
      : `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})">${inhoud}</g>`;

    /* ---------- skelet (linkervleugel) ---------- */
    let SCHOUDER = [30, 44], POLS = [-20, 37];
    const armLijn = t => { const [x, y] = P(SCHOUDER, POLS, t); return [x, y - Math.sin(Math.PI * t) * 2.5]; };

    /* rij veren langs een lijn: aan(t) geeft de voet, hoek(t), lengte(t); volgorde = tekenvolgorde (eerste onderop) */
    function rij(n, aan, hoek, lengte, opties, perVeer){
      let h = "";
      for (let i = 0; i < n; i++){
        const t = n === 1 ? 0 : i / (n - 1), [x, y] = aan(t), j = opties.jitter || 0;
        h += zet(x + ruis() * j * .4, y + ruis() * j * .4, hoek(t) + ruis() * j * 3, veer(Object.assign({}, opties, { L: lengte(t) * (1 + ruis() * j * .06) }, perVeer ? perVeer(t, i) : {})), opties.klas ? opties.klas + i : "");
      }
      return h;
    }

    /* voorrand (patagium) + kleine randveertjes: van schouder via pols naar handpunt */
    function voorrand(punten, k){
      const n = punten.length, dik = i => lerp(2.6, 1, i / (n - 1));
      const boven = punten.map((p, i) => [p[0], p[1] - dik(i) * .5]), onder = punten.map((p, i) => [p[0], p[1] + dik(i) * .5]).reverse();
      return `<path d="${glad([...boven, ...onder], true)}" fill="${k.vul}"/><path d="${glad(boven, false)}" fill="none" stroke="${k.licht || "#fff"}" stroke-opacity=".35" stroke-width=".5"/>`;
    }

    /* ---------- soorten ---------- */
    function bouw(S){
      SCHOUDER = S.schouder || [30, 44]; POLS = S.pols || [-20, 37];
      const HAND = S.hand;                                     // eindpunt van de hand (vingers)
      const handLijn = t => P(POLS, HAND, t);
      /* HAND-deel: handpennen P10 (buiten) → P1, handdekveren, duimvleugeltje, voorrand van de hand */
      /* P10 (buiten, t=0) eerst; hoeken lopen niet lineair: de binnenste handpennen liggen bijna evenwijdig aan de armpennen */
      const pHoek = t => lerp(S.pHoek[1], S.pHoek[0], 1 - Math.pow(1 - t, 1.7));
      /* handpennen los: elk een eigen sprite-onderdeel, zodat ze per avatar apart kunnen bewegen (vingers) */
      const pennen = [];
      for (let i = 0; i < 10; i++){
        const t = i / 9, [x, y] = handLijn(1 - t);
        pennen.push({ x: x + t * 1.5, y: y + t * .5, a: pHoek(t), veer: veer(Object.assign({}, S.pOpt, { L: S.pLen(1 - t) }, S.pPer ? S.pPer(9 - i) : {})) });
      }
      let hand = rij(10, t => { const [x, y] = handLijn(1 - t); return [x + t * 1.5 + .4, y - .9]; }, t => pHoek(t) + 3, t => S.pLen(1 - t) * S.dekP, Object.assign({ jitter: .6 }, S.dekPOpt));
      hand += rij(3, t => [POLS[0] - .5 - t * 2.4, POLS[1] - 1.6 - t * .4], t => lerp(192, 204, t), t => lerp(7, 11, t), S.alulaOpt);
      hand += voorrand([[POLS[0] + 2, POLS[1] - 1.2], P(POLS, HAND, .5), HAND].map(([x, y]) => [x, y - 1.2]), S.rand);
      /* ARM-deel: armpennen (buiten → binnen), grote, middelste en kleine dekveren, voorrand */
      const nS = S.nArm;
      /* armpennen: van de pols (buiten, onderop) naar binnen; licht gewaaierd zodat de achterrand een zachte S maakt */
      let arm = rij(nS, t => armLijn(lerp(.0, .9, t)), t => lerp(S.sHoek[0], S.sHoek[1], t), t => S.sLen(t), Object.assign({ jitter: .5 }, S.sOpt), S.sPer);
      /* grote dekveren: ±half over de armpennen */
      arm += rij(nS + 1, t => { const [x, y] = armLijn(lerp(.0, .92, t)); return [x + .7, y - 1.2]; }, t => lerp(S.sHoek[0] + 6, S.sHoek[1] + 4, t), t => S.sLen(t) * S.dekG, Object.assign({ jitter: .8 }, S.dekGOpt));
      /* middelste dekveren */
      arm += rij(nS + 3, t => { const [x, y] = armLijn(lerp(.0, .93, t)); return [x + .4, y - 2.3]; }, t => lerp(S.sHoek[0] + 12, S.sHoek[1] + 8, t), t => S.sLen(t) * S.dekM, Object.assign({ jitter: 1 }, S.dekMOpt));
      /* kleine dekveren: dicht, verspringend, in drie rijen naar de voorrand toe */
      for (const [dy, f, extra] of [[-3.2, 1, 0], [-4, .85, .5], [-4.7, .7, 0]])
        arm += rij(nS + 7, t => { const [x, y] = armLijn(lerp(.0, .95, t) + extra / (nS + 7)); return [x, y + dy + 1.4]; }, t => lerp(S.sHoek[0] + 22, S.sHoek[1] + 14, t), () => S.dekK * f, Object.assign({ jitter: 1.4 }, S.dekKOpt));
      arm += voorrand(Array.from({ length: 6 }, (_, i) => { const [x, y] = armLijn(i / 5); return [x, y - 3.4]; }), S.rand);
      return { pennen, hand, arm };
    }

    /* kleuren als lineaire verlopen langs de veer (basis → punt); id's zijn uniek in de sprite */
    const verloopDefs = [];
    const vl = (id, stops) => { verloopDefs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`); return `url(#${id})`; };

    const SOORTEN = {
      /* KERKUIL – ronde vleugel; goudbruin met grijze waas, 4 donkere dwarsbanden op de slagpennen, lichte binnenvlag,
         dekveren met een wit stipje met zwarte rand */
      kerkuil: (() => {
        /* grijze spikkelwaas: fijne golvende streepjes, zoals de ‘vermiculatie’ op de rug en vleugel van een kerkuil */
        verloopDefs.push(`<pattern id="vlKuVerm" width="2.2" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M0 .5q.55-.35 1.1 0t1.1 0M.3 1.3q.5-.3 1 0" stroke="#7f7d78" stroke-width=".22" fill="none"/></pattern>`);
        const k = {
          p: { binnen: vl("vlKuPb", [[0, "#f6ead4"], [.5, "#ead3a6"], [1, "#cdbfa9"]]), buiten: vl("vlKuPo", [[0, "#e2a34c"], [.5, "#cf8f3a"], [.8, "#b5a690"], [1, "#9f978c"]]), rand: "#6a4c28", schacht: "#f7ead0", baard: "#4d3518", baardO: .2 },
          s: { binnen: vl("vlKuSb", [[0, "#f7ecd8"], [1, "#e4cfa6"]]), buiten: vl("vlKuSo", [[0, "#e5ab58"], [.65, "#d39a46"], [1, "#b2a693"]]), rand: "#6f5131", schacht: "#f7ead2", baard: "#4d3518", baardO: .18 },
          c: { binnen: vl("vlKuC", [[0, "#eab055"], [.55, "#d79a44"], [1, "#a89e90"]]), rand: "#5e4325", schacht: "#f3dfb6", baard: "#3e2a14", baardO: .14 },
          m: { binnen: vl("vlKuM", [[0, "#f0bb62"], [.7, "#d8a254"], [1, "#b1a493"]]), rand: "#6f5131", schacht: "#f3dfb6", baard: "#3e2a14", baardO: .12 }
        };
        const band = (n, c) => Array.from({ length: n }, (_, i) => ({ u: .3 + i * (.6 / n), d: .045, c, o: .34 }));
        const stip = [{ u: .72, v: .1, r: .44, c: "#ffffff", rand: "#1a120a", kans: .75 }];
        const verm = "url(#vlKuVerm)", franje = "#fffaf0";
        return {
          schouder: [30, 44], pols: [-20, 37], hand: [-38, 33], schaal: 1,
          pHoek: [107, 166], pLen: t => 25 + 14 * Math.sin(Math.PI * Math.min(1, .2 + t * .72)), nArm: 12,
          sHoek: [106, 95], sLen: t => 25.5 - t * 2,
          pOpt: { W: 3.9, punt: "rond", k: k.p, banden: band(4, "#5e4b38"), franje }, pPer: i => i === 9 ? { kam: "#fff3dc" } : {},
          sOpt: { W: 4.4, punt: "arm", buig: -.02, k: k.s, banden: band(3, "#7a654d"), franje },
          dekP: .42, dekPOpt: { W: 3, punt: "dek", k: k.c, stippen: [{ u: .7, v: .1, r: .4, c: "#ffffff", rand: "#1a120a", kans: .35 }], verm },
          dekG: .52, dekGOpt: { W: 3.8, punt: "dek", k: k.c, stippen: stip, verm },
          dekM: .32, dekMOpt: { W: 3.1, punt: "dek", k: k.m, stippen: [{ u: .62, v: .05, r: .4, c: "#ffffff", rand: "#1a120a", kans: .65 }], verm },
          dekK: 5.6, dekKOpt: { W: 2.6, punt: "dek", k: k.m, baard: false, verm },
          alulaOpt: { W: 1.8, punt: "spits", k: k.c },
          rand: { vul: vl("vlKuR", [[0, "#eeb867"], [1, "#d9a45a"]]), licht: "#fff3d6" },
          /* donsveertje: alleen links (een natuurlijke onregelmatigheid); valt bij de eerste neerslag. De donkere rand is een
             tweede lijn eronder en geen filter (rij 311). */
          extra: { l: [{ klas: "vl-dons", x: -22, y: 58, k: 1.7, svg: ["#a07a46\" stroke-opacity=\".55", "#f6e7c8"].map((c, i) =>
            `<path d="M0 0c.4 1.6.2 3.4-.5 5" stroke="#c49a5c" stroke-width=".4" fill="none" stroke-linecap="round"/><path d="M-.1 .8c-1.2-.2-2-.9-2.3-1.7M.1 1.8c1.3-.1 2.1-.8 2.5-1.6M-.2 2.8c-1.3 0-2.2-.6-2.6-1.4M.1 3.6c1.2.1 2-.4 2.4-1.2M-.3 4.4c-.9.2-1.7-.2-2.1-.8" stroke="${c}" stroke-width="${i ? .42 : .85}" fill="none" stroke-linecap="round"/>`).join("") }], r: [] }
        };
      })(),
      /* IJSVOGEL – korte, ronde vleugel; zwartbruine slagpennen met blauwgroene buitenvlag, dekveren blauwgroen
         met turquoise spikkels aan de punt */
      ijsvogel: (() => {
        const k = {
          p: { binnen: vl("vlIjPb", [[0, "#2f3a3a"], [1, "#1b2222"]]), buiten: vl("vlIjPo", [[0, "#1d8aa0"], [.6, "#13667a"], [1, "#22312f"]]), rand: "#071a20", schacht: "#3b5a60", baard: "#000" },
          s: { binnen: vl("vlIjSb", [[0, "#2c3838"], [1, "#1c2424"]]), buiten: vl("vlIjSo", [[0, "#1fa0bd"], [.7, "#147a92"], [1, "#1d3a3d"]]), rand: "#071a20", schacht: "#3b6a72", baard: "#000" },
          g: { binnen: vl("vlIjG", [[0, "#178aa8"], [1, "#0f6a85"]]), rand: "#05303e", schacht: "#3fb8d4", baard: "#00222c", baardO: .2 },
          m: { binnen: vl("vlIjM", [[0, "#22b6da"], [1, "#1690b5"]]), rand: "#05405a", schacht: "#7fe0f2", baard: "#00222c", baardO: .15 }
        };
        const sp = [{ u: .78, v: .15, r: .5, c: "#8ff0ff", kans: .5 }];
        return {
          schouder: [20, 45], pols: [-24, 38], hand: [-36, 35], schaal: 1.18,
          extra: (() => { const d = (x, y, n) => ({ klas: "vl-drup vl-drup" + n, x, y, k: 1.6, svg: `<path d="M0 -1.5C.5 -.6 .95 0 .95 .55A.95 .95 0 0 1 -.95 .55C-.95 0 -.5 -.6 0 -1.5Z" fill="#c9f3ff" fill-opacity=".9" stroke="#5fc3e0" stroke-width=".18"/><circle cx="-.3" cy=".2" r=".25" fill="#fff"/>` });
            return { l: [d(-18, 62, 1), d(-33, 58, 2), d(-6, 64, 3)], r: [d(-26, 61, 4), d(-12, 63, 5)] }; })(),
          hand: [-36, 35], pHoek: [106, 164], pLen: t => 20 + 9 * Math.sin(Math.PI * Math.min(1, .25 + t * .7)), nArm: 10,
          sHoek: [105, 95], sLen: t => 20.5 - t * 1.5,
          pOpt: { W: 3.2, punt: "rond", k: k.p }, sOpt: { W: 4.2, punt: "arm", buig: -.02, k: k.s },
          dekP: .45, dekPOpt: { W: 2.9, punt: "dek", k: k.g, stippen: sp },
          dekG: .55, dekGOpt: { W: 3.8, punt: "dek", k: k.g, stippen: sp },
          dekM: .34, dekMOpt: { W: 2.9, punt: "dek", k: k.m, stippen: [{ u: .7, v: 0, r: .55, c: "#b6f7ff", kans: .6 }] },
          dekK: 5, dekKOpt: { W: 2.6, punt: "dek", k: k.m, stippen: [{ u: .6, v: 0, r: .42, c: "#b6f7ff", kans: .45 }], baard: false },
          alulaOpt: { W: 1.8, punt: "spits", k: k.g },
          rand: { vul: vl("vlIjR", [[0, "#3cc6e6"], [1, "#1d9ec4"]]), licht: "#c6f6ff" }
        };
      })(),
      /* ZEEAREND – brede ‘plankvleugel’ met zes ingesneden vingers; donkerbruine slagpennen, dekveren middenbruin
         met lichte zomen (geschubd), kleine dekveren lichter */
      zeearend: (() => {
        const k = {
          p: { binnen: vl("vlZaPb", [[0, "#4a3726"], [.5, "#2e2117"], [1, "#1a120c"]]), buiten: vl("vlZaPo", [[0, "#5a4430"], [1, "#22170f"]]), rand: "#0d0805", schacht: "#6d5844", baard: "#000", baardO: .22 },
          s: { binnen: vl("vlZaSb", [[0, "#4b3929"], [1, "#2a1f16"]]), buiten: vl("vlZaSo", [[0, "#5d4733"], [1, "#30241a"]]), rand: "#0d0805", schacht: "#6d5844", baard: "#000", baardO: .2 },
          g: { binnen: vl("vlZaG", [[0, "#7a5c40"], [1, "#5a4330"]]), rand: "#1e140c", schacht: "#a3876a", baard: "#000", baardO: .15 },
          m: { binnen: vl("vlZaM", [[0, "#9a7a57"], [1, "#7a5d42"]]), rand: "#2a1d12", schacht: "#c2a481", baard: "#000", baardO: .12 }
        };
        return {
          schouder: [30, 44], pols: [-20, 37], schaal: 1.14,
          hand: [-40, 31], pHoek: [105, 168], pLen: t => 30 + 16 * Math.sin(Math.PI * Math.min(1, .18 + t * .66)), nArm: 14,
          sHoek: [104, 93], sLen: t => 30.5 - t * 2.5,
          pOpt: { W: 3.9, punt: "rond", k: k.p }, pPer: i => i >= 4 ? { punt: "vinger", knip: lerp(.62, .5, (i - 4) / 5), W: 4.2 } : {},
          sOpt: { W: 4.8, punt: "arm", buig: -.015, k: k.s },
          dekP: .38, dekPOpt: { W: 3.3, punt: "dek", k: k.g, zoom: "#c9a77a" },
          dekG: .5, dekGOpt: { W: 4.1, punt: "dek", k: k.g, zoom: "#caa978" },
          dekM: .27, dekMOpt: { W: 3.1, punt: "dek", k: k.m, zoom: "#dcc196" },
          dekK: 6, dekKOpt: { W: 2.8, punt: "dek", k: k.m, zoom: "#e2c9a0", baard: false },
          alulaOpt: { W: 2, punt: "spits", k: k.g, zoom: "#c9a77a" },
          rand: { vul: vl("vlZaR", [[0, "#a3845f"], [1, "#8e7051"]]), licht: "#e6cfa6" }
        };
      })()
    };


      const naam = { kerkuil: "Ku", ijsvogel: "Ij", zeearend: "Za" };
      let sprite = "";
      const VOL = {}, KLEIN = {};
      for (const [soort, S] of Object.entries(SOORTEN)){
        const { pennen, hand, arm } = bouw(S), n = naam[soort];
        sprite += pennen.map((p, i) => `<g id="vl${n}P${i}">${p.veer}</g>`).join("") + `<g id="vl${n}H">${hand}</g><g id="vl${n}A">${arm}</g>`;
        const [sx, sy] = SCHOUDER, [px, py] = POLS, k = S.schaal || 1;
        const pen = (p, i) => `<g transform="translate(${r1(p.x)} ${r1(p.y)}) rotate(${r1(p.a)})"><use href="#vl${n}P${i}"/></g>`;
        /* rij 290 en 311: elke vleugel is een stapel HTML-lagen met een stilstaande tekening erin. De schaal k om de schouder
           zit al in de tekening, dus de pols (en de voet van elke vinger) schuift mee. Draaipunten in % van de laag
           (viewBox −95 −25 290 150). */
        const oor = (x, y) => `transform-origin:${((x + 95) / 2.9).toFixed(3)}% ${((y + 25) / 1.5).toFixed(3)}%`;
        const mee = (x, y) => oor(sx + k * (x - sx), sy + k * (y - sy));
        const svg = inhoud => `<svg viewBox="-95 -25 290 150" aria-hidden="true" focusable="false">${inhoud}</svg>`;
        const laag = inhoud => svg(`<g transform="translate(${sx} ${sy}) scale(${k}) translate(${-sx} ${-sy})">${inhoud}</g>`);
        const stuk = vol => {
          /* de ijsvogel krijgt op de grote vleugel een al gekleurde kopie bovenop, die met de slag zichtbaar wordt */
          const verf = inhoud => laag(inhoud) + (vol && soort === "ijsvogel" ? `<span class="vl-glans">${laag(inhoud)}</span>` : "");
          const handUse = `<use href="#vl${n}H"/>`;
          /* de zeearend heeft op de grote vleugel losse vingers: elke handpen is dan een eigen laag */
          const handDeel = vol && soort === "zeearend"
            ? pennen.map((p, i) => `<span class="vl-p vl-p${i}" style="${mee(p.x, p.y)}">${laag(pen(p, i))}</span>`).join("") + laag(handUse)
            : verf(pennen.map(pen).join("") + handUse);
          return `<span class="vl-schouder" style="${oor(sx, sy)}"><span class="vl-pols" style="${mee(px, py)}">${handDeel}</span>${verf(`<use href="#vl${n}A"/>`)}</span>`;
        };
        /* druppels en donsveertje: elk een eigen laag zo groot als de vleugel, dus ze bewegen in % daarvan */
        const los = lijst => lijst.map(e => `<span class="${e.klas}" style="${oor(e.x, e.y)}">${svg(`<g transform="translate(${e.x} ${e.y}) scale(${e.k})">${e.svg}</g>`)}</span>`).join("");
        const beide = (vol) => { const d = stuk(vol), ex = vol && S.extra || { l: [], r: [] };
          return `<span class="vl-zij vl-l">${d}${los(ex.l)}</span><span class="vl-zij vl-r">${d}${los(ex.r)}</span>`; };
        KLEIN[soort] = beide(false);
        VOL[soort] = beide(true);
      }
      sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${verloopDefs.join("")}${sprite}</defs></svg>`;
      return { sprite, VOL, KLEIN };

  }

  /* ---------- beweging (gelijk aan techniek/vleugels-49-beweging.mjs) ---------- */
  function beweging(){

    const CYCLUS = 10, f2 = v => Math.round(v * 100) / 100, pc = t => (Math.round(t / CYCLUS * 100000) / 1000) + "%";

    const SOORT = {
      Ku: { start: 6.2, slag: 1.25, slagen: 2, amp: 22, basis: 5, hand: 10, kort: .05, zweef: 1.4 },
      Ij: { start: 6.3, slag: .32, slagen: 5, amp: 17, basis: 4, hand: 7, kort: .03, zweef: .9 },
      Za: { start: 5.3, slag: 1.55, slagen: 2, amp: 28, basis: 6, hand: 16, kort: .07, zweef: 1.6 }
    };
    /* fase binnen een slag: 0–.45 opslag, .45–1 neerslag; hoek −1..1 (−1 = onderste stand), op > 0 = gaat omhoog */
    function slag(b){
      const p = b - Math.floor(b), q = p < .45 ? p / .45 * .5 : .5 + (p - .45) / .55 * .5;
      return { hoek: -Math.cos(2 * Math.PI * q), op: Math.sin(2 * Math.PI * q) };
    }
    /* update 117 (g): na de laatste neerslag loopt de vleugel rustig uit naar de zweefhouding (kritisch gedempt: zonder
       schok en zonder doorschieten), in plaats van in de laatste 0,4 slag terug te springen (Tom, 27 november).
       uitloop = hoe lang dat duurt: ruim een slag, minstens 0,7 s, en altijd binnen de cyclus van 10 s. */
    const uitloop = S => Math.min(Math.max(1.2 * S.slag, .7), CYCLUS - (S.start + S.slag * S.slagen) - .1);
    const demp = u => u >= 1 ? 0 : (1 + 5 * u) * Math.exp(-5 * u) * (1 - Math.max(0, (u - .8) / .2) ** 2);
    function stand(S, t){
      const b = (t - S.start) / S.slag;
      const zw = Math.sin(2 * Math.PI * t / CYCLUS * 2);      // update 117 (g): twee hele zweefgolven per 10 s (was 1,6), zodat de lus naadloos doorloopt
      let s = S.zweef * zw, h = -.6 * S.zweef * Math.sin(2 * Math.PI * t / CYCLUS * 2 - .6), sx = 1, e = 0, op = 0, hoek = 0;
      if (b > 0 && b < S.slagen){
        e = Math.min(1, b / .35) ** 1.2;
        ({ hoek, op } = slag(b));
        s = s * (1 - e) + e * (S.basis + S.amp * hoek);
        h = h * (1 - e) + e * (-S.hand * op);
        sx = 1 - S.kort * e * Math.max(0, op) - .07 * e * Math.abs(hoek);
      } else if (b >= S.slagen){
        /* einde van de laatste neerslag: vleugel onderaan (hoek −1), pols recht; vandaar uitlopen */
        const u = (t - S.start - S.slag * S.slagen) / uitloop(S), d = demp(u);
        if (d > 0){
          e = d; hoek = -1;
          s = s * (1 - d) + d * (S.basis - S.amp);
          h = h * (1 - d);
          sx = 1 - .07 * d;
        }
      }
      return { s, h, sx, e, op, hoek, b };
    }
    /* tijden: fijn tijdens de slagen en de uitloop, grover tijdens het zweven */
    function tijden(S, fijn, grof){
      const a = S.start - .1, z = S.start + S.slag * S.slagen + uitloop(S) + .1, ts = new Set([0, CYCLUS]);
      for (let t = 0; t <= CYCLUS + 1e-9; t += grof) ts.add(f2(t));
      for (let t = a; t <= z; t += fijn) ts.add(Math.round(t * 1000) / 1000);
      return [...ts].filter(t => t >= 0 && t <= CYCLUS).sort((x, y) => x - y);
    }
    /* rij 311: een verschuiving in de tekening (viewBox 290 × 150) als percentage van de laag */
    const procentX = v => Math.round(v / 2.9 * 1000) / 1000, procentY = v => Math.round(v / 1.5 * 1000) / 1000;
    const kf = (naam, ts, fn) => `@keyframes ${naam}{${ts.map(t => `${pc(t)}{${fn(t)}}`).join("")}}`;
    let css = "";
    for (const [n, S] of Object.entries(SOORT)){
      const ts = tijden(S, Math.min(.04, S.slag / 12), .2);
      css += kf(`vl${n}S`, ts, t => { const q = stand(S, t); return `transform:rotate(${f2(q.s)}deg) scaleX(${f2(q.sx)})`; });
      css += kf(`vl${n}H`, ts, t => `transform:rotate(${f2(stand(S, t).h)}deg)`);
      css += `.vleugels[data-vl="${{ Ku: "kerkuil", Ij: "ijsvogel", Za: "zeearend" }[n]}"] .vl-schouder{animation-name:vl${n}S}.vleugels[data-vl="${{ Ku: "kerkuil", Ij: "ijsvogel", Za: "zeearend" }[n]}"] .vl-pols{animation-name:vl${n}H}\n`;
    }

    /* ---------- zeearend: losse vingers (handpen 0 = buitenste … 9 = binnenste) ---------- */
    {
      const S = SOORT.Za, ts = []; for (let t = 0; t <= CYCLUS + 1e-9; t += .04) ts.push(f2(t));
      for (let i = 0; i < 10; i++){
        const w = Math.max(0, (6 - i) / 6);                            // vingers: buitenste het sterkst
        css += kf(`vlZaP${i}`, ts, t => {
          const q = stand(S, t);
          const spreid = q.e * Math.max(0, -q.op) * 11 * (w - .3);      // neerslag: buitenste naar voren, binnenste naar achteren
          const buig = q.e * (-q.op) * 6 * w;                            // punt buigt na (luchtweerstand)
          const tril = (1 - q.e) * w * .9 * Math.sin(2 * Math.PI * 3.1 * t + i * 1.7);   // zweven: trillen in de wind
          return `transform:rotate(${f2(spreid + buig + tril)}deg)`;
        });
        css += `.vleugels[data-vl="zeearend"] .vl-p${i}{animation:vlZaP${i} 10s linear infinite; animation-delay:var(--d, 0s)}\n`;
      }
    }

    /* ---------- ijsvogel: schittering (structuurkleur) mee met de slagen ---------- */
    {
      const S = SOORT.Ij, ts = tijden(S, .04, .25);
      css += kf("vlIjGlans", ts, t => { const q = stand(S, t); return `opacity:${f2(q.e * (.6 + .4 * Math.abs(q.hoek)))}`; });
      css += `.vleugels[data-vl="ijsvogel"] .vl-glans{animation:vlIjGlans 10s linear infinite; animation-delay:var(--d, 0s)}\n`;
      /* waterdruppels: vallen vanaf de eerste neerslag, elk iets later, met zwaartekracht */
      const t0 = S.start + S.slag * .5;
      [[0, 0, 26], [.05, -1.5, 24], [.1, 1, 28], [.03, 1.2, 25], [.08, -.8, 27]].forEach(([dt, dx, val], i) => {
        const a = t0 + dt, duur = .75, pts = [0, a - .01];
        for (let k = 0; k <= 10; k++) pts.push(a + duur * k / 10);
        pts.push(a + duur + .01, CYCLUS);
        css += kf(`vlDrup${i + 1}`, pts, t => {
          if (t < a || t > a + duur) return "opacity:0;transform:translate(0,0) scale(1)";
          const u = (t - a) / duur;
          return `opacity:${f2(u < .1 ? u * 10 : 1 - Math.max(0, u - .6) / .4)};transform:translate(${procentX(dx * u * 1.6)}%,${procentY(val * u * u * 1.6)}%) scale(${f2(1 - .3 * u)})`;
        });
        css += `.vleugels[data-vl="ijsvogel"] .vl-drup${i + 1}{animation:vlDrup${i + 1} 10s linear infinite; animation-delay:var(--d, 0s)}\n`;
      });
    }

    /* ---------- kerkuil: donsveertje dwarrelt weg bij de eerste neerslag ---------- */
    {
      const S = SOORT.Ku, a = S.start + S.slag * .55, duur = 3.2, pts = [0, a - .01];
      for (let k = 0; k <= 32; k++) pts.push(f2(a + duur * k / 32));
      pts.push(f2(a + duur + .01), CYCLUS);
      css += kf("vlDons", pts, t => {
        if (t < a || t > a + duur) return "opacity:0;transform:translate(0,0) rotate(0)";
        const u = (t - a) / duur;
        const x = -4 * u + 3.2 * Math.sin(u * Math.PI * 2.4), y = 9 * u + 22 * u * u, r = 35 * Math.sin(u * Math.PI * 2.4) - 20 * u;
        return `opacity:${f2(u < .08 ? u / .08 : 1 - Math.max(0, u - .55) / .45)};transform:translate(${procentX(x * 1.7)}%,${procentY(y * 1.7)}%) rotate(${f2(r)}deg)`;
      });
      css += `.vleugels[data-vl="kerkuil"] .vl-dons{animation:vlDons 10s linear infinite; animation-delay:var(--d, 0s)}\n`;
    }

    css += `.vl-glans, .vl-drup, .vl-dons{opacity:0}
    .vleugels.nu :is(.vl-p, .vl-glans, .vl-drup, .vl-dons){animation-delay:var(--nu, -5s)}
    @media (prefers-reduced-motion:reduce){ .vleugels :is(.vl-p, .vl-glans, .vl-drup, .vl-dons){animation:none!important} }
    `;
      return css;

  }

  function maak(){
    if (klaar) return klaar;
    const t = tekening();
    document.body.insertAdjacentHTML("afterbegin", t.sprite);
    const st = document.createElement("style"); st.id = "vleugelBeweging"; st.textContent = beweging();
    document.head.appendChild(st);
    return (klaar = t);
  }
  /* html (avatar met of zonder levelring) met vleugels erachter; onbekende of lege soort: html ongewijzigd */
  function om(html, soort, maat){
    if (!soort || !SOORTEN_LIJST.includes(soort) || typeof document === "undefined" || !document.body) return html;
    /* Tom (WhatsApp 7 dec, update 161): de vleugels begonnen op een willekeurig punt in de cyclus van 10 s, dus de eerste
       slag liet soms ±10 s op zich wachten. Nu start elke vleugel 0,3–2 s vóór een slag (de slag begint op SLAG_START);
       de spreiding houdt een ranglijst vol vleugels ongelijk, daarna blijft het een rustige slag af en toe. */
    const fase = SLAG_START[soort] - (.3 + Math.random() * 1.7);
    const t = maak(), d = (-fase).toFixed(2);
    return `<span class="vleugels ${maat || "groot"}" data-vl="${soort}" style="--d:${d}s"><span class="vleugel-laag" aria-hidden="true">${(maat === "klein" ? t.KLEIN : t.VOL)[soort]}</span>${html}</span>`;
  }
  /* update 152 (a): vleugels buiten beeld staan stil (scheelt tekenwerk op de iPhone, vooral in lange ranglijsten) */
  if (typeof IntersectionObserver !== "undefined" && typeof document !== "undefined"){
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("pauze", !e.isIntersecting)), { rootMargin: "80px" });
    const kijk = () => document.querySelectorAll(".vleugels:not([data-ge])").forEach(el => { el.dataset.ge = "1"; io.observe(el); });
    new MutationObserver(kijk).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", kijk);
  }
  return { om, SOORTEN: SOORTEN_LIJST };
})();
