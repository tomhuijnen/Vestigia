/* Vestigia – eikels, avatars, Mijn profiel, shop en prestaties (stap 6 en 6b).
   Mijn profiel: kiezen uit wat je hebt. Shop: kopen, van goedkoop naar duur.
   Alles wat geld of bezit is, rekent de server uit (wallet, my_items, buy_item, set_profile); de app bewaart
   alleen een kopie om meteen iets te kunnen tonen. Zolang de database nog niet is bijgewerkt, blijven
   eikels en winkel onzichtbaar en werkt de rest van de app gewoon. */
"use strict";

/* ---------- tekenen: avatar met achtergrondkleur en lijst ----------
   bg = achtergrond, fg = de tekening (currentColor); det, licht en grens: tinten voor de details, zie avatarTekening (update 19) */
const KLEUREN = {
  groen: { bg: "#4b7a5e", fg: "#edfbe2", naam: "Groen" },
  mint:  { bg: "#d6eccb", fg: "#2c4a37", licht: "#ebf6e5", naam: "Mint" },
  oker:  { bg: "#a9792b", fg: "#fbf1d9", naam: "Oker" },
  heide: { bg: "#76506f", fg: "#f7eaf4", det: "#1e141c", naam: "Heide" },
  nacht: { bg: "#1e2c3b", fg: "#dfe9f2", licht: "#6d7680", naam: "Nacht" },
  wad:      { bg: "#7f98a1", fg: "#f2f6f7", naam: "Wad" },
  veen:     { bg: "#4a3426", fg: "#f0e2cf", licht: "#8f8178", naam: "Veen" },
  ijsvogel: { bg: "#0f7fa8", fg: "#ffd2a6", naam: "IJsvogel" },
  klaproos: { bg: "#b8352b", fg: "#fde6df", det: "#2e0d0b", naam: "Klaproos" },
  /* alleen uit de adventkalender (update 8) */
  winter:   { bg: "#cfe2ec", fg: "#24485c", licht: "#e7f1f6", naam: "Winter" },
  hulst:    { bg: "#1d4a32", fg: "#f6d9dc", licht: "#7a9486", naam: "Hulst" },
  /* prestige (update 39): edelstenen met diepte, facetten en een glans die af en toe over de steen gaat (edelLaag) */
  smaragd:  { bg: "#0f6b45", fg: "#e2fff0", licht: "#8fd3b0", naam: "Smaragd", edel: { a: "#5ff0ae", b: "#11804f", c: "#03311d", rand: "#b9ffdc" } },
  robijn:   { bg: "#a3122f", fg: "#ffe6ec", det: "#2a0610", naam: "Robijn",  edel: { a: "#ff8ba4", b: "#b3163a", c: "#41030e", rand: "#ffd0da" } },
  diamant:  { bg: "#cfe3ef", fg: "#1d3344", licht: "#eef6fb", naam: "Diamant", edel: { a: "#ffffff", b: "#cfe4f1", c: "#6f93ab", rand: "#ffffff", prisma: true } }
};
/* Edelsteen als achtergrond: een briljantslijpsel van 33 facetten rond het midden, belicht van linksboven.
   Tafel (8-hoek) · 8 sterfacetten · 8 vliegers · 8 randdriehoeken; bij diamant enkele facetten in regenboogtinten. */
function edelLaag(e, id){
  const pt = (r, a) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
  const hoek = i => (i * 45 - 112.5) * Math.PI / 180, mid = i => hoek(i) + Math.PI / 8;
  const P = i => pt(19, hoek(i)), M = i => pt(35, mid(i)), Q = i => pt(64, hoek(i));
  const poly = (pts, f) => `<polygon points="${pts.map(q => q.map(v => v.toFixed(1)).join(",")).join(" ")}" ${f}/>`;
  const licht = a => Math.cos(a - (-135 * Math.PI / 180));           // 1 = naar het licht (linksboven)
  const vul = (a, n) => { const l = licht(a), w = (l * .5 + .5);
    if (e.prisma && n % 4 === 1 && n % 8 !== 1) return `fill="hsl(${[195, 290, 40, 330][(n >> 3) % 4]} 90% 70%)" fill-opacity="${(.1 + w * .1).toFixed(2)}"`;
    return l > 0 ? `fill="#fff" fill-opacity="${(.04 + l * (e.prisma ? .55 : .26)).toFixed(2)}"` : `fill="${e.prisma ? "#24465e" : "#000"}" fill-opacity="${(-l * (e.prisma ? .28 : .3)).toFixed(2)}"`; };
  let f = poly([0,1,2,3,4,5,6,7].map(P), `fill="#fff" fill-opacity=".1"`);
  for (let i = 0; i < 8; i++){
    const j = (i + 1) % 8, h = (i + 7) % 8;
    f += poly([P(i), P(j), M(i)], vul(mid(i), i * 4));
    f += poly([P(i), M(i), Q(i), M(h)], vul(hoek(i) + .2, i * 4 + 1));
    f += poly([M(i), Q(i), Q(j)], vul(mid(i) + .5, i * 4 + 2));
  }
  return `<defs><radialGradient id="${id}eg" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="${e.a}"/><stop offset=".5" stop-color="${e.b}"/><stop offset="1" stop-color="${e.c}"/></radialGradient></defs>
    <g clip-path="url(#${id})"><circle cx="50" cy="50" r="50" fill="url(#${id}eg)"/><g stroke="${e.rand}" stroke-opacity=".38" stroke-width=".5" stroke-linejoin="round">${f}</g>
    <circle cx="50" cy="50" r="48.6" fill="none" stroke="${e.rand}" stroke-opacity=".55" stroke-width="1.2"/></g>`;
}
const LIJSTEN = {
  hout: `<circle cx="50" cy="50" r="47" fill="none" stroke="#7d5330" stroke-width="6"/><circle cx="50" cy="50" r="47" fill="none" stroke="#b07a46" stroke-width="1.6" stroke-dasharray="7 10" stroke-linecap="round"/>`,
  mos: `<circle cx="50" cy="50" r="47" fill="none" stroke="#56742c" stroke-width="6"/><circle cx="50" cy="50" r="47" fill="none" stroke="#a6c95e" stroke-width="2.4" stroke-dasharray="1 5" stroke-linecap="round"/>`,
  nachtzicht: `<circle cx="50" cy="50" r="47" fill="none" stroke="#0e1822" stroke-width="6"/><circle cx="50" cy="50" r="47" fill="none" stroke="#cfe3ff" stroke-width="1.8" stroke-dasharray="0.1 11" stroke-linecap="round"/>`,
  goud: `<circle cx="50" cy="50" r="47" fill="none" stroke="#c9972e" stroke-width="6"/><circle cx="50" cy="50" r="44.3" fill="none" stroke="#f5dc8e" stroke-width="1"/>`,
  /* november 2026: {id} wordt per avatar vervangen, zodat verlopen (gradients) nooit botsen of verdwijnen */
  berkenschors: `<g transform="translate(50 50) scale(.968) translate(-50 -50)"><circle cx="50" cy="50" r="46.9" fill="none" stroke="#3c342c" stroke-width="9.4"/><circle cx="50" cy="50" r="46.9" fill="none" stroke="#efeae0" stroke-width="7.4"/><path d="M96.2 58.1A46.9 46.9 0 0 1 5.9 66.0" stroke="#d3cbbb" stroke-width="7.4" fill="none" opacity=".6"/><path d="M66.0 5.9A46.9 46.9 0 0 1 72.7 9.0" stroke="#c4977a" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".85"/><path d="M96.6 54.9A46.9 46.9 0 0 1 95.7 60.6" stroke="#c4977a" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".85"/><path d="M49.2 96.9A46.9 46.9 0 0 1 41.1 96.0" stroke="#c4977a" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".85"/><path d="M7.5 69.8A46.9 46.9 0 0 1 5.7 65.3" stroke="#c4977a" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".85"/><path d="M26.5 9.4A46.9 46.9 0 0 1 32.4 6.5" stroke="#c4977a" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".85"/><path d="M50.0 1.0A49 49 0 0 1 55.1 1.3" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M61.9 2.5A49 49 0 0 1 68.4 4.6" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M71.1 6.8A48.1 48.1 0 0 1 76.9 10.1" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M79.6 12.1A48.1 48.1 0 0 1 81.6 13.7" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M84.6 15.4A49 49 0 0 1 86.4 17.2" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M87.1 19.4A48.1 48.1 0 0 1 91.0 24.9" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M89.7 29.3A44.8 44.8 0 0 1 92.2 35.0" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M92.8 36.9A44.8 44.8 0 0 1 93.5 39.2" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M94.1 42.2A44.8 44.8 0 0 1 94.8 48.4" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M98.9 53.4A49 49 0 0 1 98.3 58.5" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M95.6 61.4A47 47 0 0 1 92.9 69.1" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M90.1 70.0A44.8 44.8 0 0 1 86.0 76.6" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M86.1 83.1A49 49 0 0 1 82.5 86.7" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M76.7 87.4A45.9 45.9 0 0 1 73.3 89.5" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M68.6 90.8A44.8 44.8 0 0 1 66.4 91.7" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M64.6 92.4A44.8 44.8 0 0 1 60.1 93.7" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M53.9 94.6A44.8 44.8 0 0 1 51.6 94.8" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M49.6 95.9A45.9 45.9 0 0 1 46.4 95.8" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M39.6 97.0A48.1 48.1 0 0 1 34.7 95.6" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M33.6 92.9A45.9 45.9 0 0 1 27.7 90.1" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M24.3 86.7A44.8 44.8 0 0 1 21.2 84.3" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M15.4 83.4A48.1 48.1 0 0 1 13.7 81.6" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M14.2 77.0A44.8 44.8 0 0 1 12.4 74.4" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M8.6 74.4A48.1 48.1 0 0 1 6.2 69.9" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M4.1 67.2A49 49 0 0 1 2.6 62.3" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M2.7 58.8A48.1 48.1 0 0 1 2.0 53.8" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M4.2 47.2A45.9 45.9 0 0 1 4.7 42.4" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M4.7 37.4A47 47 0 0 1 6.9 31.3" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M7.3 27.8A48.1 48.1 0 0 1 9.0 24.9" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M11.9 24.3A45.9 45.9 0 0 1 13.3 22.4" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M18.3 18.3A44.8 44.8 0 0 1 21.2 15.7" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M23.1 10.1A48.1 48.1 0 0 1 26.7 7.9" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><path d="M29.5 8.9A45.9 45.9 0 0 1 31.7 7.9" stroke="#1d1a17" stroke-width="2.3" stroke-linecap="round" fill="none"/><path d="M33.6 3.8A49 49 0 0 1 36.1 3.0" stroke="#1d1a17" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M41.2 2.7A48.1 48.1 0 0 1 47.9 1.9" stroke="#1d1a17" stroke-width="1.4" stroke-linecap="round" fill="none"/><g transform="translate(88.4 23.1) rotate(55)"><path d="M-6 0Q0 -3.6 6 0Q0 3.6 -6 0Z" fill="#14110f"/><path d="M-3.4 -2.2L0 -4.6L3.4 -2.2" stroke="#14110f" stroke-width="1.4" fill="none" stroke-linecap="round"/></g><g transform="translate(80.1 85.9) rotate(140)"><path d="M-6 0Q0 -3.6 6 0Q0 3.6 -6 0Z" fill="#14110f"/><path d="M-3.4 -2.2L0 -4.6L3.4 -2.2" stroke="#14110f" stroke-width="1.4" fill="none" stroke-linecap="round"/></g><g transform="translate(15.1 81.4) rotate(228)"><path d="M-6 0Q0 -3.6 6 0Q0 3.6 -6 0Z" fill="#14110f"/><path d="M-3.4 -2.2L0 -4.6L3.4 -2.2" stroke="#14110f" stroke-width="1.4" fill="none" stroke-linecap="round"/></g><g transform="translate(9.4 26.5) rotate(300)"><path d="M-6 0Q0 -3.6 6 0Q0 3.6 -6 0Z" fill="#14110f"/><path d="M-3.4 -2.2L0 -4.6L3.4 -2.2" stroke="#14110f" stroke-width="1.4" fill="none" stroke-linecap="round"/></g></g>`,
  rietkraag: `<circle cx="50" cy="50" r="47" fill="none" stroke="#c7a86a" stroke-width="6"/><circle cx="50" cy="50" r="47" fill="none" stroke="#8a6a32" stroke-width="6" stroke-dasharray="1.2 2.6"/>`,
  vorst: `<defs><linearGradient id="{id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9f0fa"/><stop offset=".4" stop-color="#7fb7d6"/><stop offset=".7" stop-color="#3f7fa8"/><stop offset="1" stop-color="#a9d6ec"/></linearGradient></defs><circle cx="50" cy="50" r="46.8" fill="none" stroke="#244f6b" stroke-width="8.4"/><circle cx="50" cy="50" r="46.8" fill="none" stroke="url(#{id}r)" stroke-width="6.6"/><path d="M52.1 4.2L60.7 4.2M58.8 4.2L59.6 5.7M58.8 4.2L59.6 2.8M54.1 4.2L53.2 2.8M54.1 4.2L53.2 5.7M54.3 0.5L58.6 8.0M57.6 6.3L56.8 7.7M57.6 6.3L59.2 6.3M55.2 2.2L56.1 0.8M55.2 2.2L53.6 2.2M58.6 0.5L54.3 8.0M55.2 6.3L53.6 6.3M55.2 6.3L56.1 7.7M57.6 2.2L59.2 2.2M57.6 2.2L56.8 0.8M76.4 12.0L83.0 12.0M81.5 12.0L82.1 13.1M81.5 12.0L82.1 10.9M77.9 12.0L77.2 10.9M77.9 12.0L77.2 13.1M78.0 9.2L81.3 14.9M80.6 13.6L80.0 14.7M80.6 13.6L81.8 13.6M78.8 10.4L79.4 9.4M78.8 10.4L77.5 10.4M81.3 9.2L78.0 14.9M78.8 13.6L77.5 13.6M78.8 13.6L79.4 14.7M80.6 10.4L81.8 10.4M80.6 10.4L80.0 9.4M89.5 32.7L96.1 32.7M94.7 32.7L95.3 33.8M94.7 32.7L95.3 31.6M91.0 32.7L90.4 31.6M91.0 32.7L90.4 33.8M91.2 29.8L94.5 35.6M93.7 34.3L93.1 35.4M93.7 34.3L95.0 34.3M91.9 31.1L92.6 30.0M91.9 31.1L90.7 31.1M94.5 29.8L91.2 35.6M91.9 34.3L90.7 34.3M91.9 34.3L92.6 35.4M93.7 31.1L95.0 31.1M93.7 31.1L93.1 30.0M93.4 56.7L102.0 56.7M100.1 56.7L100.9 58.1M100.1 56.7L100.9 55.3M95.4 56.7L94.5 55.3M95.4 56.7L94.5 58.1M95.6 53.0L99.9 60.4M98.9 58.8L98.1 60.2M98.9 58.8L100.5 58.8M96.5 54.7L97.4 53.2M96.5 54.7L94.9 54.7M99.9 53.0L95.6 60.4M96.5 58.8L94.9 58.8M96.5 58.8L97.4 60.2M98.9 54.7L100.5 54.7M98.9 54.7L98.1 53.2M83.1 78.4L89.7 78.4M88.2 78.4L88.8 79.5M88.2 78.4L88.8 77.4M84.6 78.4L84.0 77.4M84.6 78.4L84.0 79.5M84.8 75.6L88.1 81.3M87.3 80.0L86.7 81.1M87.3 80.0L88.6 80.0M85.5 76.9L86.1 75.8M85.5 76.9L84.2 76.9M88.1 75.6L84.8 81.3M85.5 80.0L84.2 80.0M85.5 80.0L86.1 81.1M87.3 76.9L88.6 76.9M87.3 76.9L86.7 75.8M64.8 94.7L71.4 94.7M69.9 94.7L70.5 95.8M69.9 94.7L70.5 93.6M66.2 94.7L65.6 93.6M66.2 94.7L65.6 95.8M66.4 91.8L69.7 97.5M69.0 96.3L68.3 97.3M69.0 96.3L70.2 96.3M67.1 93.1L67.8 92.0M67.1 93.1L65.9 93.1M69.7 91.8L66.4 97.5M67.1 96.3L65.9 96.3M67.1 96.3L67.8 97.3M69.0 93.1L70.2 93.1M69.0 93.1L68.3 92.0M39.3 95.8L47.9 95.8M45.9 95.8L46.8 97.2M45.9 95.8L46.8 94.3M41.2 95.8L40.4 94.3M41.2 95.8L40.4 97.2M41.4 92.0L45.7 99.5M44.8 97.8L43.9 99.2M44.8 97.8L46.4 97.8M42.4 93.7L43.2 92.3M42.4 93.7L40.8 93.7M45.7 92.0L41.4 99.5M42.4 97.8L40.8 97.8M42.4 97.8L43.2 99.2M44.8 93.7L46.4 93.7M44.8 93.7L43.9 92.3M17.0 88.0L23.6 88.0M22.1 88.0L22.8 89.1M22.1 88.0L22.8 86.9M18.5 88.0L17.9 86.9M18.5 88.0L17.9 89.1M18.7 85.1L22.0 90.8M21.2 89.6L20.6 90.6M21.2 89.6L22.5 89.6M19.4 86.4L20.0 85.3M19.4 86.4L18.2 86.4M22.0 85.1L18.7 90.8M19.4 89.6L18.2 89.6M19.4 89.6L20.0 90.6M21.2 86.4L22.5 86.4M21.2 86.4L20.6 85.3M3.9 67.3L10.5 67.3M9.0 67.3L9.6 68.4M9.0 67.3L9.6 66.2M5.3 67.3L4.7 66.2M5.3 67.3L4.7 68.4M5.5 64.4L8.8 70.2M8.1 68.9L7.4 70.0M8.1 68.9L9.3 68.9M6.3 65.7L6.9 64.6M6.3 65.7L5.0 65.7M8.8 64.4L5.5 70.2M6.3 68.9L5.0 68.9M6.3 68.9L6.9 70.0M8.1 65.7L9.3 65.7M8.1 65.7L7.4 64.6M-2.0 43.3L6.6 43.3M4.6 43.3L5.5 44.7M4.6 43.3L5.5 41.9M-0.1 43.3L-0.9 41.9M-0.1 43.3L-0.9 44.7M0.1 39.6L4.4 47.0M3.5 45.3L2.6 46.8M3.5 45.3L5.1 45.3M1.1 41.2L1.9 39.8M1.1 41.2L-0.5 41.2M4.4 39.6L0.1 47.0M1.1 45.3L-0.5 45.3M1.1 45.3L1.9 46.8M3.5 41.2L5.1 41.2M3.5 41.2L2.6 39.8M10.3 21.6L16.9 21.6M15.4 21.6L16.0 22.6M15.4 21.6L16.0 20.5M11.8 21.6L11.2 20.5M11.8 21.6L11.2 22.6M11.9 18.7L15.2 24.4M14.5 23.1L13.9 24.2M14.5 23.1L15.8 23.1M12.7 20.0L13.3 18.9M12.7 20.0L11.4 20.0M15.2 18.7L11.9 24.4M12.7 23.1L11.4 23.1M12.7 23.1L13.3 24.2M14.5 20.0L15.8 20.0M14.5 20.0L13.9 18.9M28.6 5.3L35.2 5.3M33.8 5.3L34.4 6.4M33.8 5.3L34.4 4.2M30.1 5.3L29.5 4.2M30.1 5.3L29.5 6.4M30.3 2.5L33.6 8.2M32.9 6.9L32.2 8.0M32.9 6.9L34.1 6.9M31.0 3.7L31.7 2.7M31.0 3.7L29.8 3.7M33.6 2.5L30.3 8.2M31.0 6.9L29.8 6.9M31.0 6.9L31.7 8.0M32.9 3.7L34.1 3.7M32.9 3.7L32.2 2.7" stroke="#ffffff" stroke-width="1.15" stroke-linecap="round" fill="none"/><circle cx="50" cy="50" r="46.8" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="0.1 4.3" stroke-linecap="round" opacity=".9"/><path d="M18.6 10.9Q19.3 14.3 22.8 15.1Q19.3 15.8 18.6 19.3Q17.8 15.8 14.4 15.1Q17.8 14.3 18.6 10.9Z" fill="#fff"/><path d="M91.1 70.8Q91.7 73.2 94.1 73.8Q91.7 74.3 91.1 76.8Q90.6 74.3 88.1 73.8Q90.6 73.2 91.1 70.8Z" fill="#fff"/><circle cx="50" cy="50" r="43" fill="none" stroke="#ffffff" stroke-width=".8" opacity=".9"/>`,
  ijsvogel: `<defs><linearGradient id="{id}i" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#28c4e8"/><stop offset=".35" stop-color="#0b86c2"/><stop offset=".65" stop-color="#0a4f8f"/><stop offset="1" stop-color="#1fb3d8"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="none" stroke="#06284a" stroke-width="7.6"/><circle cx="50" cy="50" r="47" fill="none" stroke="url(#{id}i)" stroke-width="6.4"/><circle cx="50.0" cy="2.2" r=".55" fill="#bff3ff"/><circle cx="59.6" cy="4.8" r=".55" fill="#bff3ff"/><circle cx="64.8" cy="4.5" r=".55" fill="#bff3ff"/><circle cx="73.1" cy="10.0" r=".55" fill="#bff3ff"/><circle cx="78.1" cy="11.3" r=".55" fill="#bff3ff"/><circle cx="84.3" cy="19.1" r=".55" fill="#bff3ff"/><circle cx="88.7" cy="21.9" r=".55" fill="#bff3ff"/><circle cx="92.2" cy="31.2" r=".55" fill="#bff3ff"/><circle cx="95.5" cy="35.2" r=".55" fill="#bff3ff"/><circle cx="95.9" cy="45.2" r=".55" fill="#bff3ff"/><circle cx="97.8" cy="50.0" r=".55" fill="#bff3ff"/><circle cx="95.2" cy="59.6" r=".55" fill="#bff3ff"/><circle cx="95.5" cy="64.8" r=".55" fill="#bff3ff"/><circle cx="90.0" cy="73.1" r=".55" fill="#bff3ff"/><circle cx="88.7" cy="78.1" r=".55" fill="#bff3ff"/><circle cx="80.9" cy="84.3" r=".55" fill="#bff3ff"/><circle cx="78.1" cy="88.7" r=".55" fill="#bff3ff"/><circle cx="68.8" cy="92.2" r=".55" fill="#bff3ff"/><circle cx="64.8" cy="95.5" r=".55" fill="#bff3ff"/><circle cx="54.8" cy="95.9" r=".55" fill="#bff3ff"/><circle cx="50.0" cy="97.8" r=".55" fill="#bff3ff"/><circle cx="40.4" cy="95.2" r=".55" fill="#bff3ff"/><circle cx="35.2" cy="95.5" r=".55" fill="#bff3ff"/><circle cx="26.9" cy="90.0" r=".55" fill="#bff3ff"/><circle cx="21.9" cy="88.7" r=".55" fill="#bff3ff"/><circle cx="15.7" cy="80.9" r=".55" fill="#bff3ff"/><circle cx="11.3" cy="78.1" r=".55" fill="#bff3ff"/><circle cx="7.8" cy="68.8" r=".55" fill="#bff3ff"/><circle cx="4.5" cy="64.8" r=".55" fill="#bff3ff"/><circle cx="4.1" cy="54.8" r=".55" fill="#bff3ff"/><circle cx="2.2" cy="50.0" r=".55" fill="#bff3ff"/><circle cx="4.8" cy="40.4" r=".55" fill="#bff3ff"/><circle cx="4.5" cy="35.2" r=".55" fill="#bff3ff"/><circle cx="10.0" cy="26.9" r=".55" fill="#bff3ff"/><circle cx="11.3" cy="21.9" r=".55" fill="#bff3ff"/><circle cx="19.1" cy="15.7" r=".55" fill="#bff3ff"/><circle cx="21.9" cy="11.3" r=".55" fill="#bff3ff"/><circle cx="31.2" cy="7.8" r=".55" fill="#bff3ff"/><circle cx="35.2" cy="4.5" r=".55" fill="#bff3ff"/><circle cx="45.2" cy="4.1" r=".55" fill="#bff3ff"/><circle cx="50" cy="50" r="43.4" fill="none" stroke="#f2892a" stroke-width="1.8"/><circle cx="50" cy="50" r="42.3" fill="none" stroke="#ffd29a" stroke-width=".5"/><path d="M6.2 32.3A47.2 47.2 0 0 1 43.4 3.3" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/><path d="M47.5 2.9A47.2 47.2 0 0 1 51.6 2.8" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".5"/>`,
  /* alleen uit de adventkalender (update 8, 24 december) */
  kerst: `<defs><linearGradient id="{id}k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2384a"/><stop offset=".5" stop-color="#a5172a"/><stop offset="1" stop-color="#d6283c"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="none" stroke="url(#{id}k)" stroke-width="6"/><circle cx="50" cy="50" r="47" fill="none" stroke="#f6d77a" stroke-width="1.6" stroke-dasharray="0.1 7.4" stroke-linecap="round"/><circle cx="50" cy="50" r="43.6" fill="none" stroke="#f3e2b0" stroke-width=".7" stroke-opacity=".8"/><g transform="translate(50.0 3.0) rotate(0) scale(1.9)"><path d="M0 0c-3-1.4-6.5-1-9.4 1 1.4.3 2.1 1.6 1.3 2.6 1.8-.3 2.9.8 2.6 2.4 2-1.1 3.9-1.4 5.5-6Z" fill="#2f7a3e" stroke="#1d5a2b" stroke-width=".6"/><path d="M0 0c3-1.4 6.5-1 9.4 1-1.4.3-2.1 1.6-1.3 2.6-1.8-.3-2.9.8-2.6 2.4-2-1.1-3.9-1.4-5.5-6Z" fill="#3b8f4b" stroke="#1d5a2b" stroke-width=".6"/><circle cx="-1.6" cy="-1.2" r="1.9" fill="#d3263a"/><circle cx="1.7" cy="-1.5" r="1.9" fill="#e23446"/><circle cx="0" cy=".9" r="1.9" fill="#c51f33"/><circle cx="-2.1" cy="-1.8" r=".5" fill="#ffd9de"/></g><g transform="translate(90.7 73.5) rotate(120) scale(1.9)"><path d="M0 0c-3-1.4-6.5-1-9.4 1 1.4.3 2.1 1.6 1.3 2.6 1.8-.3 2.9.8 2.6 2.4 2-1.1 3.9-1.4 5.5-6Z" fill="#2f7a3e" stroke="#1d5a2b" stroke-width=".6"/><path d="M0 0c3-1.4 6.5-1 9.4 1-1.4.3-2.1 1.6-1.3 2.6-1.8-.3-2.9.8-2.6 2.4-2-1.1-3.9-1.4-5.5-6Z" fill="#3b8f4b" stroke="#1d5a2b" stroke-width=".6"/><circle cx="-1.6" cy="-1.2" r="1.9" fill="#d3263a"/><circle cx="1.7" cy="-1.5" r="1.9" fill="#e23446"/><circle cx="0" cy=".9" r="1.9" fill="#c51f33"/><circle cx="-2.1" cy="-1.8" r=".5" fill="#ffd9de"/></g><g transform="translate(9.3 73.5) rotate(240) scale(1.9)"><path d="M0 0c-3-1.4-6.5-1-9.4 1 1.4.3 2.1 1.6 1.3 2.6 1.8-.3 2.9.8 2.6 2.4 2-1.1 3.9-1.4 5.5-6Z" fill="#2f7a3e" stroke="#1d5a2b" stroke-width=".6"/><path d="M0 0c3-1.4 6.5-1 9.4 1-1.4.3-2.1 1.6-1.3 2.6-1.8-.3-2.9.8-2.6 2.4-2-1.1-3.9-1.4-5.5-6Z" fill="#3b8f4b" stroke="#1d5a2b" stroke-width=".6"/><circle cx="-1.6" cy="-1.2" r="1.9" fill="#d3263a"/><circle cx="1.7" cy="-1.5" r="1.9" fill="#e23446"/><circle cx="0" cy=".9" r="1.9" fill="#c51f33"/><circle cx="-2.1" cy="-1.8" r=".5" fill="#ffd9de"/></g>`,
  sneeuwvlokken: `<defs><linearGradient id="{id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2fbff"/><stop offset=".35" stop-color="#9fd0ea"/><stop offset=".7" stop-color="#5a9fc8"/><stop offset="1" stop-color="#d9f1ff"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="none" stroke="url(#{id}s)" stroke-width="6.5"/><circle cx="50" cy="50" r="43.4" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width=".8"/><g class="lj-draai lj-traag"><g class="lj-ster" style="--d:0.00s" transform="translate(50.0 3.0)"><g stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" fill="none"><path d="M0-4.2V4.2M-3.64-2.1L3.64 2.1M-3.64 2.1L3.64-2.1"/><path d="M0-4.2l-1.1-1.1M0-4.2l1.1-1.1M0 4.2l-1.1 1.1M0 4.2l1.1 1.1" stroke-width=".8"/></g></g><g class="lj-ster" style="--d:0.45s" transform="translate(90.7 26.5)"><g stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" fill="none"><path d="M0-4.2V4.2M-3.64-2.1L3.64 2.1M-3.64 2.1L3.64-2.1"/><path d="M0-4.2l-1.1-1.1M0-4.2l1.1-1.1M0 4.2l-1.1 1.1M0 4.2l1.1 1.1" stroke-width=".8"/></g></g><g class="lj-ster" style="--d:0.90s" transform="translate(90.7 73.5)"><g stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" fill="none"><path d="M0-4.2V4.2M-3.64-2.1L3.64 2.1M-3.64 2.1L3.64-2.1"/><path d="M0-4.2l-1.1-1.1M0-4.2l1.1-1.1M0 4.2l-1.1 1.1M0 4.2l1.1 1.1" stroke-width=".8"/></g></g><g class="lj-ster" style="--d:1.35s" transform="translate(50.0 97.0)"><g stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" fill="none"><path d="M0-4.2V4.2M-3.64-2.1L3.64 2.1M-3.64 2.1L3.64-2.1"/><path d="M0-4.2l-1.1-1.1M0-4.2l1.1-1.1M0 4.2l-1.1 1.1M0 4.2l1.1 1.1" stroke-width=".8"/></g></g><g class="lj-ster" style="--d:1.80s" transform="translate(9.3 73.5)"><g stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" fill="none"><path d="M0-4.2V4.2M-3.64-2.1L3.64 2.1M-3.64 2.1L3.64-2.1"/><path d="M0-4.2l-1.1-1.1M0-4.2l1.1-1.1M0 4.2l-1.1 1.1M0 4.2l1.1 1.1" stroke-width=".8"/></g></g><g class="lj-ster" style="--d:2.25s" transform="translate(9.3 26.5)"><g stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" fill="none"><path d="M0-4.2V4.2M-3.64-2.1L3.64 2.1M-3.64 2.1L3.64-2.1"/><path d="M0-4.2l-1.1-1.1M0-4.2l1.1-1.1M0 4.2l-1.1 1.1M0 4.2l1.1 1.1" stroke-width=".8"/></g></g></g>`,
  /* alleen voor wie een dwaalgast vond (update 9): diep rood met een gouden rand en een draaiend vizier */
  dwaalgast: `<defs><linearGradient id="{id}d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2404a"/><stop offset=".45" stop-color="#8e111c"/><stop offset=".75" stop-color="#c32631"/><stop offset="1" stop-color="#6d0b14"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="none" stroke="url(#{id}d)" stroke-width="6.5"/><circle cx="50" cy="50" r="43.3" fill="none" stroke="#f3c96b" stroke-width=".9"/><circle cx="50" cy="50" r="49.6" fill="none" stroke="#f3c96b" stroke-opacity=".6" stroke-width=".6"/><g class="lj-draai lj-traag"><path d="M50 1.5V7.5M50 92.5V98.5M1.5 50H7.5M92.5 50H98.5" stroke="#ffe2a0" stroke-width="2" stroke-linecap="round"/><g fill="#f3c96b"><path d="M84.3 15.7l2.2-.4-.4 2.2-1.8-1.8z"/><path d="M15.7 84.3l-2.2.4.4-2.2 1.8 1.8z"/><path d="M15.7 15.7l-.4-2.2 2.2.4-1.8 1.8z"/><path d="M84.3 84.3l.4 2.2-2.2-.4 1.8-1.8z"/></g></g>`,
  /* prestige (update 5): bewegende lijsten; de beweging stopt bij 'minder beweging' in het toestel */
  vuurvliegjes: `<defs><radialGradient id="{id}f"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#f6e27a" stop-opacity=".75"/><stop offset="1" stop-color="#f6e27a" stop-opacity="0"/></radialGradient><linearGradient id="{id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d1712"/><stop offset=".5" stop-color="#1e3527"/><stop offset="1" stop-color="#101a2a"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="none" stroke="url(#{id}r)" stroke-width="6.6"/><circle cx="50" cy="50" r="43.75" fill="none" stroke="#d6b358" stroke-width=".55" stroke-opacity=".7"/><circle cx="50" cy="50" r="49.75" fill="none" stroke="#06100b" stroke-width=".5"/><g class="lj-draai lj-traag"><g transform="rotate(8 50 50)"><g class="lj-zweef" style="--d:-0s"><circle cx="50" cy="3" r="6.50" fill="url(#{id}f)" class="lj-halo"/><circle cx="50" cy="3" r="1.25" fill="#fffdf0"/></g></g><g transform="rotate(52 50 50)"><g class="lj-zweef" style="--d:-2.3s"><circle cx="50" cy="3" r="4.88" fill="url(#{id}f)" class="lj-halo"/><circle cx="50" cy="3" r="0.94" fill="#fffdf0"/></g></g><g transform="rotate(96 50 50)"><g class="lj-zweef" style="--d:-1.1s"><circle cx="50" cy="3" r="5.85" fill="url(#{id}f)" class="lj-halo"/><circle cx="50" cy="3" r="1.12" fill="#fffdf0"/></g></g><g transform="rotate(141 50 50)"><g class="lj-zweef" style="--d:-3.0s"><circle cx="50" cy="3" r="4.55" fill="url(#{id}f)" class="lj-halo"/><circle cx="50" cy="3" r="0.88" fill="#fffdf0"/></g></g><g transform="rotate(187 50 50)"><g class="lj-zweef" style="--d:-0.6s"><circle cx="50" cy="3" r="6.50" fill="url(#{id}f)" class="lj-halo"/><circle cx="50" cy="3" r="1.25" fill="#fffdf0"/></g></g><g transform="rotate(232 50 50)"><g class="lj-zweef" style="--d:-2.6s"><circle cx="50" cy="3" r="5.20" fill="url(#{id}f)" class="lj-halo"/><circle cx="50" cy="3" r="1.00" fill="#fffdf0"/></g></g><g transform="rotate(276 50 50)"><g class="lj-zweef" style="--d:-1.7s"><circle cx="50" cy="3" r="6.17" fill="url(#{id}f)" class="lj-halo"/><circle cx="50" cy="3" r="1.19" fill="#fffdf0"/></g></g><g transform="rotate(321 50 50)"><g class="lj-zweef" style="--d:-3.4s"><circle cx="50" cy="3" r="4.55" fill="url(#{id}f)" class="lj-halo"/><circle cx="50" cy="3" r="0.88" fill="#fffdf0"/></g></g></g><circle cx="72.6" cy="10.8" r=".55" fill="#fff6c8" class="lj-ster" style="--d:-0s"/><circle cx="65.5" cy="92.6" r=".55" fill="#fff6c8" class="lj-ster" style="--d:-1.4s"/><circle cx="7.4" cy="65.5" r=".55" fill="#fff6c8" class="lj-ster" style="--d:-2.6s"/><circle cx="10.8" cy="27.3" r=".55" fill="#fff6c8" class="lj-ster" style="--d:-0.8s"/>`,
  noorderlicht: `<defs><linearGradient id="{id}n" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3ee08f"/><stop offset=".35" stop-color="#22c3c9"/><stop offset=".65" stop-color="#8a6cf0"/><stop offset="1" stop-color="#3ee08f"/></linearGradient><linearGradient id="{id}m" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b6ffd9"/><stop offset=".5" stop-color="#c79bff"/><stop offset="1" stop-color="#7ff0e8"/></linearGradient><linearGradient id="{id}k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef3fb"/><stop offset=".5" stop-color="#6b7688"/><stop offset="1" stop-color="#e6edf7"/></linearGradient><filter id="{id}b" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.7"/></filter></defs><circle cx="50" cy="50" r="47" fill="none" stroke="#0a1320" stroke-width="7"/><g class="lj-draai lj-n1"><circle cx="50" cy="50" r="47" fill="none" stroke="url(#{id}n)" stroke-width="4.6"/></g><g class="lj-draai lj-terug"><circle class="lj-adem" cx="50" cy="50" r="47" fill="none" stroke="url(#{id}m)" stroke-width="9" stroke-dasharray="70 78" filter="url(#{id}b)"/></g><g class="lj-draai lj-n3"><circle class="lj-adem lj-adem2" cx="50" cy="50" r="47" fill="none" stroke="#b6ffd9" stroke-width="3.4" stroke-dasharray="34 114" filter="url(#{id}b)"/></g><circle cx="50" cy="50" r="43.6" fill="none" stroke="url(#{id}k)" stroke-width=".7"/><circle cx="50" cy="50" r="49.7" fill="none" stroke="url(#{id}k)" stroke-width=".6"/><circle cx="66.1" cy="5.8" r=".7" fill="#ffffff" class="lj-ster" style="--d:-0s"/><circle cx="94.2" cy="66.1" r=".7" fill="#ffffff" class="lj-ster" style="--d:-1.1s"/><circle cx="33.9" cy="94.2" r=".7" fill="#ffffff" class="lj-ster" style="--d:-2.2s"/><circle cx="5.8" cy="33.9" r=".7" fill="#ffffff" class="lj-ster" style="--d:-0.5s"/><circle cx="30.1" cy="7.4" r=".7" fill="#ffffff" class="lj-ster" style="--d:-1.7s"/>`,
  eikenkrans: `<defs><linearGradient id="{id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".22" stop-color="#e2b84e"/><stop offset=".45" stop-color="#9c6e1e"/><stop offset=".62" stop-color="#f7d77a"/><stop offset=".82" stop-color="#a5741f"/><stop offset="1" stop-color="#ecc865"/></linearGradient><linearGradient id="{id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9cc257"/><stop offset="1" stop-color="#4c6b22"/></linearGradient><linearGradient id="{id}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6b46a"/><stop offset="1" stop-color="#8a5a26"/></linearGradient><filter id="{id}g" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="1.2"/></filter></defs><circle cx="50" cy="50" r="47" fill="none" stroke="#6b4a12" stroke-width="7.2"/><circle cx="50" cy="50" r="47" fill="none" stroke="url(#{id}a)" stroke-width="5.6"/><circle cx="50" cy="50" r="44.3" fill="none" stroke="#fff3c4" stroke-width=".6"/><circle cx="50" cy="50" r="49.7" fill="none" stroke="#5e400e" stroke-width=".6"/><g transform="rotate(0 50 50) translate(50 4.6) scale(1.45)"><path d="M-6 0C-5.4-1.6-4.2-1.4-3.6-2.6C-2.6-1.6-1.4-2.6-.6-3.4C.2-2.2 1.4-2.4 2.2-3.2C2.8-1.8 4.4-1.6 5.6-1.2C5.2 0 5.6 1 6.4 1.4C5 2 3.6 2.4 2.4 2.2C1.8 3 .6 3.2-.4 2.4C-1.4 3.2-2.6 3-3.4 2C-4.4 2.4-5.6 1.4-6 0Z" fill="url(#{id}l)" stroke="#3b5418" stroke-width=".45"/><path d="M-5 .2L5.6 .6M-2.6-.1l-.9-1.6M.2 0l.3-2M2.6.3l.9-1.7M-1.2.2l-.6 1.6M1.4.4l.5 1.5" fill="none" stroke="#3b5418" stroke-width=".35" stroke-linecap="round"/></g><g transform="rotate(30 50 50) translate(50 4.6) scale(1.45)"><path d="M-6 0C-5.4-1.6-4.2-1.4-3.6-2.6C-2.6-1.6-1.4-2.6-.6-3.4C.2-2.2 1.4-2.4 2.2-3.2C2.8-1.8 4.4-1.6 5.6-1.2C5.2 0 5.6 1 6.4 1.4C5 2 3.6 2.4 2.4 2.2C1.8 3 .6 3.2-.4 2.4C-1.4 3.2-2.6 3-3.4 2C-4.4 2.4-5.6 1.4-6 0Z" fill="url(#{id}l)" stroke="#3b5418" stroke-width=".45"/><path d="M-5 .2L5.6 .6M-2.6-.1l-.9-1.6M.2 0l.3-2M2.6.3l.9-1.7M-1.2.2l-.6 1.6M1.4.4l.5 1.5" fill="none" stroke="#3b5418" stroke-width=".35" stroke-linecap="round"/></g><g transform="rotate(60 50 50) translate(50 4.6) scale(1.45)"><ellipse cx="0" cy="1" rx="2.2" ry="2.8" fill="url(#{id}e)"/><ellipse cx="-.7" cy=".3" rx=".5" ry="1" fill="#fff" opacity=".35"/><path d="M-2.6-.5C-2.5-2.6 2.5-2.6 2.6-.5Z" fill="#6b4524"/><path d="M-1.8-1.2h3.6M-2.1-.7h4.2" stroke="#8a6036" stroke-width=".35" stroke-dasharray=".5 .5"/><path d="M0-2.3v-1" stroke="#6b4524" stroke-width=".5" stroke-linecap="round"/></g><g transform="rotate(90 50 50) translate(50 4.6) scale(1.45)"><path d="M-6 0C-5.4-1.6-4.2-1.4-3.6-2.6C-2.6-1.6-1.4-2.6-.6-3.4C.2-2.2 1.4-2.4 2.2-3.2C2.8-1.8 4.4-1.6 5.6-1.2C5.2 0 5.6 1 6.4 1.4C5 2 3.6 2.4 2.4 2.2C1.8 3 .6 3.2-.4 2.4C-1.4 3.2-2.6 3-3.4 2C-4.4 2.4-5.6 1.4-6 0Z" fill="url(#{id}l)" stroke="#3b5418" stroke-width=".45"/><path d="M-5 .2L5.6 .6M-2.6-.1l-.9-1.6M.2 0l.3-2M2.6.3l.9-1.7M-1.2.2l-.6 1.6M1.4.4l.5 1.5" fill="none" stroke="#3b5418" stroke-width=".35" stroke-linecap="round"/></g><g transform="rotate(120 50 50) translate(50 4.6) scale(1.45)"><path d="M-6 0C-5.4-1.6-4.2-1.4-3.6-2.6C-2.6-1.6-1.4-2.6-.6-3.4C.2-2.2 1.4-2.4 2.2-3.2C2.8-1.8 4.4-1.6 5.6-1.2C5.2 0 5.6 1 6.4 1.4C5 2 3.6 2.4 2.4 2.2C1.8 3 .6 3.2-.4 2.4C-1.4 3.2-2.6 3-3.4 2C-4.4 2.4-5.6 1.4-6 0Z" fill="url(#{id}l)" stroke="#3b5418" stroke-width=".45"/><path d="M-5 .2L5.6 .6M-2.6-.1l-.9-1.6M.2 0l.3-2M2.6.3l.9-1.7M-1.2.2l-.6 1.6M1.4.4l.5 1.5" fill="none" stroke="#3b5418" stroke-width=".35" stroke-linecap="round"/></g><g transform="rotate(150 50 50) translate(50 4.6) scale(1.45)"><ellipse cx="0" cy="1" rx="2.2" ry="2.8" fill="url(#{id}e)"/><ellipse cx="-.7" cy=".3" rx=".5" ry="1" fill="#fff" opacity=".35"/><path d="M-2.6-.5C-2.5-2.6 2.5-2.6 2.6-.5Z" fill="#6b4524"/><path d="M-1.8-1.2h3.6M-2.1-.7h4.2" stroke="#8a6036" stroke-width=".35" stroke-dasharray=".5 .5"/><path d="M0-2.3v-1" stroke="#6b4524" stroke-width=".5" stroke-linecap="round"/></g><g transform="rotate(180 50 50) translate(50 4.6) scale(1.45)"><path d="M-6 0C-5.4-1.6-4.2-1.4-3.6-2.6C-2.6-1.6-1.4-2.6-.6-3.4C.2-2.2 1.4-2.4 2.2-3.2C2.8-1.8 4.4-1.6 5.6-1.2C5.2 0 5.6 1 6.4 1.4C5 2 3.6 2.4 2.4 2.2C1.8 3 .6 3.2-.4 2.4C-1.4 3.2-2.6 3-3.4 2C-4.4 2.4-5.6 1.4-6 0Z" fill="url(#{id}l)" stroke="#3b5418" stroke-width=".45"/><path d="M-5 .2L5.6 .6M-2.6-.1l-.9-1.6M.2 0l.3-2M2.6.3l.9-1.7M-1.2.2l-.6 1.6M1.4.4l.5 1.5" fill="none" stroke="#3b5418" stroke-width=".35" stroke-linecap="round"/></g><g transform="rotate(210 50 50) translate(50 4.6) scale(1.45)"><path d="M-6 0C-5.4-1.6-4.2-1.4-3.6-2.6C-2.6-1.6-1.4-2.6-.6-3.4C.2-2.2 1.4-2.4 2.2-3.2C2.8-1.8 4.4-1.6 5.6-1.2C5.2 0 5.6 1 6.4 1.4C5 2 3.6 2.4 2.4 2.2C1.8 3 .6 3.2-.4 2.4C-1.4 3.2-2.6 3-3.4 2C-4.4 2.4-5.6 1.4-6 0Z" fill="url(#{id}l)" stroke="#3b5418" stroke-width=".45"/><path d="M-5 .2L5.6 .6M-2.6-.1l-.9-1.6M.2 0l.3-2M2.6.3l.9-1.7M-1.2.2l-.6 1.6M1.4.4l.5 1.5" fill="none" stroke="#3b5418" stroke-width=".35" stroke-linecap="round"/></g><g transform="rotate(240 50 50) translate(50 4.6) scale(1.45)"><ellipse cx="0" cy="1" rx="2.2" ry="2.8" fill="url(#{id}e)"/><ellipse cx="-.7" cy=".3" rx=".5" ry="1" fill="#fff" opacity=".35"/><path d="M-2.6-.5C-2.5-2.6 2.5-2.6 2.6-.5Z" fill="#6b4524"/><path d="M-1.8-1.2h3.6M-2.1-.7h4.2" stroke="#8a6036" stroke-width=".35" stroke-dasharray=".5 .5"/><path d="M0-2.3v-1" stroke="#6b4524" stroke-width=".5" stroke-linecap="round"/></g><g transform="rotate(270 50 50) translate(50 4.6) scale(1.45)"><path d="M-6 0C-5.4-1.6-4.2-1.4-3.6-2.6C-2.6-1.6-1.4-2.6-.6-3.4C.2-2.2 1.4-2.4 2.2-3.2C2.8-1.8 4.4-1.6 5.6-1.2C5.2 0 5.6 1 6.4 1.4C5 2 3.6 2.4 2.4 2.2C1.8 3 .6 3.2-.4 2.4C-1.4 3.2-2.6 3-3.4 2C-4.4 2.4-5.6 1.4-6 0Z" fill="url(#{id}l)" stroke="#3b5418" stroke-width=".45"/><path d="M-5 .2L5.6 .6M-2.6-.1l-.9-1.6M.2 0l.3-2M2.6.3l.9-1.7M-1.2.2l-.6 1.6M1.4.4l.5 1.5" fill="none" stroke="#3b5418" stroke-width=".35" stroke-linecap="round"/></g><g transform="rotate(300 50 50) translate(50 4.6) scale(1.45)"><path d="M-6 0C-5.4-1.6-4.2-1.4-3.6-2.6C-2.6-1.6-1.4-2.6-.6-3.4C.2-2.2 1.4-2.4 2.2-3.2C2.8-1.8 4.4-1.6 5.6-1.2C5.2 0 5.6 1 6.4 1.4C5 2 3.6 2.4 2.4 2.2C1.8 3 .6 3.2-.4 2.4C-1.4 3.2-2.6 3-3.4 2C-4.4 2.4-5.6 1.4-6 0Z" fill="url(#{id}l)" stroke="#3b5418" stroke-width=".45"/><path d="M-5 .2L5.6 .6M-2.6-.1l-.9-1.6M.2 0l.3-2M2.6.3l.9-1.7M-1.2.2l-.6 1.6M1.4.4l.5 1.5" fill="none" stroke="#3b5418" stroke-width=".35" stroke-linecap="round"/></g><g transform="rotate(330 50 50) translate(50 4.6) scale(1.45)"><ellipse cx="0" cy="1" rx="2.2" ry="2.8" fill="url(#{id}e)"/><ellipse cx="-.7" cy=".3" rx=".5" ry="1" fill="#fff" opacity=".35"/><path d="M-2.6-.5C-2.5-2.6 2.5-2.6 2.6-.5Z" fill="#6b4524"/><path d="M-1.8-1.2h3.6M-2.1-.7h4.2" stroke="#8a6036" stroke-width=".35" stroke-dasharray=".5 .5"/><path d="M0-2.3v-1" stroke="#6b4524" stroke-width=".5" stroke-linecap="round"/></g><g class="lj-glans" filter="url(#{id}g)"><circle cx="50" cy="50" r="47" fill="none" stroke="#fffbe8" stroke-width="5.5" stroke-opacity=".75" stroke-dasharray="14 281.3" stroke-linecap="round"/><circle cx="50" cy="50" r="47" fill="none" stroke="#ffffff" stroke-width="3" stroke-opacity=".9" stroke-dasharray="12 283.3" stroke-dashoffset="-8" stroke-linecap="round"/></g><g transform="translate(9.3 26.5)"><path class="lj-fonkel" d="M0-4.2L.9-.9L4.2 0L.9.9L0 4.2L-.9.9L-4.2 0L-.9-.9Z" fill="#ffffff"/></g>`
};
/* Medaille-glans (update 12): een lichtstreep die om de paar seconden schuin over een medaille-avatar trekt, met een
   fonkeling. Zo vallen de verdiende avatars van de meest zeldzame soorten op in de ranglijst, zonder lijst eromheen.
   Elke avatar krijgt een eigen vertraging, zodat ze in de ranglijst niet allemaal tegelijk glanzen. */
const MEDAILLE_GLANS = id => `<defs><linearGradient id="${id}gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><g clip-path="url(#${id})" class="av-glans" style="--d:-${(Math.random() * 5).toFixed(2)}s"><rect class="av-glans-streep" x="-40" y="-20" width="26" height="140" fill="url(#${id}gl)" transform="rotate(20 50 50)"/></g><path class="av-fonkel" style="--d:-${(Math.random() * 5).toFixed(2)}s" d="M24 20L25.6 25.4L31 27L25.6 28.6L24 34L22.4 28.6L17 27L22.4 25.4Z" fill="#fffbe6"/>`;
/* Lauriertakken (update 57, gekozen door Tom op 15 november): bij een medaille-avatar krullen twee gouden takken om de
   avatar (en om de levelring), in Mijn profiel, de ranglijst en op de profielkaart. Ze laten het levelbolletje
   linksonder en de sterretjes bovenin vrij, en komen in plaats van het oude embleem rechtsonder in de avatar.
   Een gekochte lijst blijft gewoon zichtbaar. Af en toe een fonkeling (niet bij ‘minder beweging’). */
/* update 126: de lijst ‘Meester van het Vestiarium’ (alleen bij een vol Vestiarium, niet te koop): groen geëmailleerde band met gouden randen, een kring van kleine gouden platen en bovenaan een medaillon
     met ster; af en toe glijdt er een glans rond (stopt bij ‘minder beweging’) */
const MEESTER_PLAATJES = Array.from({ length: 14 }, (_, i) => {
  const a = i * (360 / 14) + 360 / 28;
  if (Math.abs(((a + 180) % 360) - 180) < 20) return "";
  return `<g transform="rotate(${a.toFixed(1)} 50 50)"><rect x="47.6" y="0.6" width="4.8" height="5.8" rx=".6" fill="#f3d27a" stroke="#7a5512" stroke-width=".45"/><rect x="47.6" y="0.6" width="4.8" height="1.7" rx=".5" fill="#a5741f"/></g>`;
  }).join("");
LIJSTEN.meester = `<defs><linearGradient id="{id}mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".3" stop-color="#d9ad45"/><stop offset=".55" stop-color="#8f6418"/><stop offset=".8" stop-color="#f1cd6a"/><stop offset="1" stop-color="#b8862a"/></linearGradient><linearGradient id="{id}mb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#245c40"/><stop offset="1" stop-color="#0f3324"/></linearGradient><linearGradient id="{id}ms" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><circle cx="50" cy="50" r="46.6" fill="none" stroke="url(#{id}mb)" stroke-width="7.6"/><circle cx="50" cy="50" r="49.6" fill="none" stroke="url(#{id}mg)" stroke-width="1.4"/><circle cx="50" cy="50" r="42.9" fill="none" stroke="url(#{id}mg)" stroke-width="1.6"/>${MEESTER_PLAATJES}<g class="lj-draai lj-traag"><path d="M14 22A46.6 46.6 0 0 1 30 8" stroke="url(#{id}ms)" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/></g><circle cx="50" cy="4.2" r="6.2" fill="url(#{id}mg)" stroke="#6b4a12" stroke-width=".7"/><path d="M50 .6l1.15 2.35 2.6.38-1.88 1.83.44 2.58L50 6.52l-2.32 1.22.44-2.58-1.88-1.83 2.6-.38z" fill="#fff8dc" stroke="#7a5512" stroke-width=".3"/>`;

function laurierTak(a0, a1, n, s){
  const r = 56, rad = a => a * Math.PI / 180, pt = (a, rr) => [50 + rr * Math.cos(rad(a)), 50 + rr * Math.sin(rad(a))];
  const dir = a1 > a0 ? 1 : -1, [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r), f = v => v.toFixed(2);
  const blad = (a, rr, rot, g) => { const [x, y] = pt(a, rr), w = g * .42;
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot.toFixed(1)})"><path d="M0 ${f(-g)}C${f(w)} ${f(-g * .45)} ${f(w)} ${f(g * .45)} 0 ${f(g * .7)}C${f(-w)} ${f(g * .45)} ${f(-w)} ${f(-g * .45)} 0 ${f(-g)}Z" fill="url(#{id}g)" stroke="#8a6418" stroke-width="${f(g * .09)}"/><path d="M0 ${f(-g * .8)}V${f(g * .55)}" stroke="#8a6418" stroke-width="${f(g * .06)}" stroke-opacity=".7"/></g>`; };
  let h = `<path d="M${f(x0)} ${f(y0)}A${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${f(x1)} ${f(y1)}" fill="none" stroke="#8a6418" stroke-width="${f(s * .22)}" stroke-linecap="round"/>`;
  for (let i = 0; i < n; i++){
    const t = (i + .6) / (n + .4), a = a0 + (a1 - a0) * t, g = s * (1 - .32 * t), groei = a + 90 * dir;
    h += blad(a - dir * 2, r + g * .55, groei + 128, g) + blad(a + dir * 2, r - g * .5, groei + 52, g * .92);
  }
  return h + blad(a1 + dir * 3, r, a1 + 90 * dir + 90, s * .62);
}
const LAURIER = { groot: laurierTak(158, 248, 6, 5.6) + laurierTak(22, -68, 6, 5.6), klein: laurierTak(158, 248, 4, 7.2) + laurierTak(22, -68, 4, 7.2),
  kop: laurierTak(150, 252, 4, 9.5) + laurierTak(30, -72, 4, 9.5) };   /* avatarknop rechtsboven: grotere, wijdere krans */
let laurNr = 0;
const isMedaille = p => !!(p && p.avatar && AVATARS[p.avatar] && MEDALS.some(t => t.id === p.avatar));
/* html = de avatar (eventueel met levelring); maat = "groot" of "klein" */
function metLaurier(html, p, maat, vlMaat){
  /* update 49: vleugels achter het rondje (en achter de takken langs, zie css) */
  if (p && p.vleugels && typeof Vleugels !== "undefined") html = Vleugels.om(html, p.vleugels, vlMaat || (maat === "klein" ? "klein" : "groot"));
  if (!isMedaille(p)) return html;
  const m = maat === "klein" ? "klein" : "groot";
  return `<span class="laurier ${m}">${html}${laurierTakken(m)}</span>`;
}
/* alleen de takken (los svg), bv. voor de avatarknop rechtsboven */
function laurierTakken(maat){
  const id = "lr" + (++laurNr), m = LAURIER[maat] ? maat : "groot";
  return `<svg class="laurier-tak" viewBox="-15 -15 130 130" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".35" stop-color="#e9c35a"/><stop offset=".7" stop-color="#b8862a"/><stop offset="1" stop-color="#f3d27a"/></linearGradient></defs>${LAURIER[m].replaceAll("{id}", id)}<path class="laurier-fonkel" d="M102 29.8l.9 3.3 3.3.9-3.3.9-.9 3.3-.9-3.3-3.3-.9 3.3-.9Z" fill="#fff"/></svg>`;
}
const EIKEL = `<svg class="eikel" aria-hidden="true" viewBox="0 0 16 16" width="16" height="16"><path d="M8 2.6V1.2" stroke="#7d5330" stroke-width="1.4" stroke-linecap="round"/><path d="M2.8 6.6C2.8 4.1 5.1 2.6 8 2.6s5.2 1.5 5.2 4Z" fill="#7d5330"/><path d="M3.9 7.1h8.2c0 3.6-1.8 6.6-4.1 6.6S3.9 10.7 3.9 7.1Z" fill="#d9a441"/></svg>`;
let avNr = 0;
/* Contrast per achtergrondkleur (update 19). De details van een tekening (#1f3428: ogen, neus, oren, poten) liggen deels
   op het dier en deels op de achtergrond. Per kleur:
   det    = een andere donkere tint voor alle details (één laag);
   licht  = lichte tint voor details op een donkere ondergrond: waar wat eronder ligt donkerder is dan grens (0–1, standaard
            0,45), krijgt het detail deze tint, elders blijft het donker. Zo blijft een vossenoor zichtbaar op Nacht en een
            uilenoog op Mint. De tekening komt dan twee keer in beeld; een masker kiest per plek de juiste laag.
   Nameten met: node tools/avatarcontrast.mjs --html overzicht.html */
const AV_DETAIL = "#1f3428";
/* update 151: niveau 2 ‘in topvorm’ (data/avatars-niveau2.js); n2 = true tekent die versie als hij er is */
const heeftN2 = avatar => typeof AVATARS_N2 !== "undefined" && !!AVATARS_N2[avatar];
/* update 206: niveau-2-taferelen in eigen kleuren (geen currentColor) lieten de spelerskleur helemaal weg. Daarom kleurt de
   lucht mee: over de luchtlaag ({id}l) komt de spelerskleur met mix-blend-mode color (licht en donker van de lucht blijven,
   de tint wordt die van de speler); bij een edelsteenkleur glanzen de facetten door de lucht. Het dier zelf blijft natuurlijk. */
const N2_TINT = .55;
/* welke laag meekleurt als het niet de lucht ({id}l) is, en hoe sterk: alver = het water, kerkuil = de nacht in de
   boomholte, ruigpootuil = de stam (de lucht is daar maar een randje). Een derde waarde "normal" legt de spelerskleur er
   gewoon half doorzichtig over: bij een bijna zwarte lucht (lederschildpad) doet ‘color’ te weinig. */
const N2_LAAG = { "gestippelde-alver": ["w"], kerkuil: ["gt"], ruigpootuil: ["s", .3], "dg-lederschildpad": ["l", .5, "normal"] };
function n2Lucht(src, k, id, avatar){
  if (src.includes("currentColor")) return src;
  const [s, sterkte, meng] = N2_LAAG[avatar] || ["l"];
  const laag = new RegExp(`<path fill="url\\(#${id}${s}\\)"(?: fill-opacity="[^"]*")? d="([^"]+)"\\/>`);
  return src.replace(laag, (heel, d) => heel
    + `<path fill="${k.bg}" d="${d}" opacity="${sterkte || N2_TINT}" style="mix-blend-mode:${meng || "color"}"/>`
    + (k.edel ? `<g clip-path="url(#${id}lc)" opacity=".5">${edelLaag(k.edel, id)}</g><clipPath id="${id}lc"><path d="${d}"/></clipPath>` : ""));
}
function avatarTekening(avatar, k, id, n2){
  const ruw = (n2 && heeftN2(avatar) ? AVATARS_N2[avatar] : AVATARS[avatar]).replaceAll("{id}", id), donker = k.det || AV_DETAIL;
  const src = n2 && heeftN2(avatar) ? n2Lucht(ruw, k, id, avatar) : ruw;
  const met = c => c === AV_DETAIL ? src : src.replaceAll(AV_DETAIL, c);
  if (!k.licht || !src.includes(AV_DETAIL)) return `<g clip-path="url(#${id})" color="${k.fg}">${met(donker)}</g>`;
  /* masker: de tekening zonder details op de achtergrond, omgezet naar ‘donkerder dan de grens’ (wit) of niet (leeg) */
  const g = Math.round((k.grens || .45) * 20), tabel = Array.from({ length: 20 }, (_, i) => i < g ? 1 : 0).join(" ");
  return `<defs><filter id="${id}f" x="0" y="0" width="100" height="100" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feColorMatrix type="luminanceToAlpha"/><feComponentTransfer><feFuncA type="discrete" tableValues="${tabel}"/></feComponentTransfer><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/></filter>
    <mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100" style="mask-type:alpha"><g filter="url(#${id}f)"><circle cx="50" cy="50" r="50" fill="${k.bg}"/><g color="${k.fg}">${met("none")}</g></g></mask></defs>
    <g clip-path="url(#${id})" color="${k.fg}">${met(donker)}<g mask="url(#${id}m)">${met(k.licht)}</g></g>`;
}
/* update 151: zolang je niveau 2 nog niet hebt, blijft die tekening een verrassing. Een echt silhouet kan niet bij alle
   avatars (veel niveau-2-tekeningen zijn hele taferelen in natuurlijke kleuren), dus je ziet hem verhuld: sterk vervaagd,
   zonder kleur en gedimd, met een vraagteken. Zo zie je dat er iets nieuws achter zit, maar niet wat. */
function avatarVerhuld(avatar, k, id){
  const donker = lumVan(k.bg) > .35;
  return `<defs><filter id="${id}s" x="-10" y="-10" width="120" height="120" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="4.2"/><feColorMatrix type="saturate" values=".15"/></filter></defs>
    <g clip-path="url(#${id})"><g filter="url(#${id}s)" opacity=".75">${avatarTekening(avatar, k, id, true)}</g>
      <circle cx="50" cy="50" r="50" fill="${donker ? "#fff" : "#000"}" fill-opacity="${donker ? .22 : .28}"/>
      <text x="50" y="50" dy=".36em" text-anchor="middle" font-size="44" font-family="Rubik, sans-serif" font-weight="700" fill="${k.fg}" fill-opacity=".9">?</text></g>`;
}
const lumVan = hex => { const n = parseInt(hex.slice(1), 16), c = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  return .2126 * c(n >> 16) + .7152 * c((n >> 8) & 255) + .0722 * c(n & 255); };
/* p = { avatar, frame, color, name, niveau, silhouet }; niveau 2 = de tekening ‘in topvorm’ (update 151). Medaille-avatars krijgen
   geen embleem meer in de tekening (update 173): waar het ertoe doet komen de lauriertakken eromheen (metLaurier; update 57).
   De parameter laurier wordt niet meer gebruikt, maar blijft staan zodat bestaande aanroepen niet hoeven te veranderen. */
function avatarSVG(p, cls, laurier){
  p = p || {};
  const k = KLEUREN[p.color] || KLEUREN.groen, id = "av" + (++avNr), teken = p.avatar && AVATARS[p.avatar];
  const medaille = teken && MEDALS.some(t => t.id === p.avatar);
  const glans = medaille || !!k.edel || (teken && typeof PRESTIGE_AVATARS !== "undefined" && PRESTIGE_AVATARS.has(p.avatar));
  const binnen = teken
    ? (p.silhouet && heeftN2(p.avatar) ? avatarVerhuld(p.avatar, k, id) : avatarTekening(p.avatar, k, id, p.niveau === 2))
    : `<text x="50" y="50" dy=".35em" text-anchor="middle" font-size="46" font-family="Rubik, sans-serif" font-weight="600" fill="${k.fg}">${esc(((p.name || "?").trim()[0] || "?").toUpperCase())}</text>`;
  return `<svg class="${cls || "avatar"}" viewBox="0 0 100 100" aria-hidden="true" style="--av-bg:${k.bg}"><defs><clipPath id="${id}"><circle cx="50" cy="50" r="50"/></clipPath></defs>
    <circle cx="50" cy="50" r="50" fill="${k.bg}"/>${k.edel ? edelLaag(k.edel, id) : ""}${binnen}${glans ? MEDAILLE_GLANS(id) : ""}${p.frame && LIJSTEN[p.frame] ? LIJSTEN[p.frame].replaceAll("{id}", id) : ""}</svg>`;
}

const Profiel = (() => {
  const K = { wallet: "vestigia:wallet", prest: "vestigia:prestaties", mij: "vestigia:profiel", items: "vestigia:items", code: "vestigia:codeBewaard", beloning: "vestigia:prestatie-eikels", mijl: "vestigia:mijlpalen" };
  const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
  const zet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };
  const p = () => online.enabled ? online.player() : null;
  const args = extra => Object.assign({ p_id: p().id, p_key: p().key }, extra || {});
  let winkel = null;                 // shop(): alle items met prijs
  let beschikbaar = null;            // null = onbekend, false = functies staan nog niet in Supabase
  const anderen = new Map();         // profielen van andere spelers (ranglijst, league)
  const PROFIEL_VERS = 5 * 60000;     // update 69: daarna een profiel opnieuw ophalen

  const wallet = () => p() ? lees(K.wallet) : null;
  const mijn = () => Object.assign({ name: p() && p().name }, (p() && lees(K.mij)) || {});
  const bezit = () => new Set((p() && lees(K.items)) || []);

  async function haalWallet(){ const r = await online.rpc("wallet", args()); const w = Array.isArray(r) ? r[0] : r; zet(K.wallet, w); beschikbaar = true; return w; }
  /* mijlpalen (supabase-011): eenmalige doelen; nieuw behaalde krijgen een melding, ook als ze buiten een spel om
     binnenkomen (een week in de top 3 telt pas als die week voorbij is) */
  async function haalMijlpalen(melden){
    try {
      const oud = lees(K.mijl), r = await online.rpc("my_mijlpalen", args()) || [];
      zet(K.mijl, r);
      if (melden && oud && oud.length) for (const m of r){
        const was = oud.find(o => o.id === m.id);
        if (m.behaald && was && !was.behaald){
          /* update 25: podium en weekwinst komen in de pop-up ‘Je week in Vestigia’ (als die nog komt) */
          if (typeof Week !== "undefined" && Week.vang(m)) continue;
          toast(mijlToast(m), { duur: 6000 });
        }
      }
      inVestiarium(); if (VIEW === "profiel") teken();
      return r;
    } catch(e){ return null; }                          // supabase-011 is nog niet gedraaid: geen mijlpalen
  }
  let mijlBelofte = null;           // de eerste ronde mijlpalen bij het opstarten (de weekpop-up wacht erop)
  async function haalPrestaties(){ const r = await online.rpc("my_prestaties", args()); zet(K.prest, r); return r; }
  /* ---------- update 134 (Tom, 30 november): prestaties die buiten een spel binnenkomen ----------
     Een prestatie werd alleen gevierd door de stand vlak vóór en na een spel te vergelijken. Kwam er tussendoor een
     trede binnen (een perfect duel telt pas als ook de tegenstander klaar is), dan haalde haalAlles() hem stil op en zag
     de uitslag daarna geen verschil meer. Nu onthoudt haalAlles() zo'n trede als ‘gemist’. Hij wordt alsnog gevierd bij
     het volgende spel of de volgende duel-uitslag (naSpel), en anders bij het openen van de app via de wachtrij.
     Elke gevierde trede krijgt een vlag vestigia:nieuw:prest-<id>-<niveau>; die gaat mee naar je andere apparaten
     (js/veldboek.js, ‘al gezien’), zodat je een trede nergens twee keer gevierd krijgt.
     De eerste keer met deze versie wordt niets als gemist geteld: wat al binnen was, blijft stil. */
  const PVLAG = (id, niv) => `vestigia:nieuw:prest-${id}-${niv}`;
  const PSTART = "vestigia:prestGemistStart";
  let gemist = [];                                   // [{ id, was }]: trede(s) boven ‘was’ nog niet gevierd
  const gevierd = (id, niv) => { try { return !!localStorage.getItem(PVLAG(id, niv)); } catch(e){ return true; } };
  function markeerGevierd(id, van, tot){ try { for (let n = van + 1; n <= tot; n++) localStorage.setItem(PVLAG(id, n), "1"); } catch(e){} }
  function onthoudGemist(oudP, pr){
    let eerst = false; try { eerst = !localStorage.getItem(PSTART); if (eerst) localStorage.setItem(PSTART, String(Date.now())); } catch(e){ return; }
    if (eerst || !oudP || !oudP.length) return;
    for (const r of pr || []){
      const was = (oudP.find(o => o.id === r.id) || {}).niveau || 0;
      if (r.niveau <= was) continue;
      const al = gemist.find(g => g.id === r.id);
      if (al) al.was = Math.min(al.was, was); else gemist.push({ id: r.id, was });
    }
  }
  /* gemiste treden die nog op geen enkel apparaat gevierd zijn, als ‘oude stand’ om tegen te vergelijken */
  function openGemist(pr){
    return gemist.map(g => { const r = (pr || []).find(x => x.id === g.id); if (!r) return null;
      let was = g.was; while (was < r.niveau && gevierd(r.id, was + 1)) was++;
      return was < r.niveau ? { id: g.id, niveau: was } : null; }).filter(Boolean);
  }
  function metGemist(oudP, pr){
    const open = openGemist(pr); if (!open.length) return oudP;
    return (oudP.length ? oudP : pr || []).map(o => { const g = open.find(x => x.id === o.id); return g ? Object.assign({}, o, { niveau: Math.min(o.niveau || 0, g.niveau) }) : o; });
  }
  async function haalAlles(){
    if (!p()) return false;
    try {
      const oudPrest = lees(K.prest);
      const [w, pr, items, prof, shop] = await Promise.all([
        haalWallet(), haalPrestaties(), online.rpc("my_items", args()),
        online.rpc("player_profiles", { p_names: [p().name] }), winkel ? Promise.resolve(winkel) : online.rpc("shop"),
        haalNiveaus()
      ]);
      onthoudGemist(oudPrest, pr);
      zet(K.items, items || []); winkel = (shop || []).slice().sort((a, b) => (a.for_sale === b.for_sale ? 0 : a.for_sale ? -1 : 1) || a.price - b.price || a.sort - b.sort);
      /* update 49: onthouden of de vleugels te koop zijn, voor de melding ‘Nieuw in de shop: vleugels’ (js/nieuw.js) */
      try { localStorage.setItem("vestigia:vleugels:tekoop", winkel.some(i => i.kind === "vleugels" && i.for_sale) ? "1" : ""); } catch(e){}
      /* eikels per niveau van elke prestatie; bestaat pas na supabase-003 en is dus niet verplicht */
      /* categorie en eikels per niveau (prestatie_meta, sinds supabase-011; anders prestatie_eikels uit 003) */
      online.rpc("prestatie_meta").catch(() => online.rpc("prestatie_eikels"))
        .then(r => { zet(K.beloning, r || []); inVestiarium(); if (VIEW === "profiel") teken(); }).catch(() => {});
      mijlBelofte = haalMijlpalen(true);
      Levels.haal().catch(() => {});
      const me = (prof || [])[0]; if (me) { zet(K.mij, { avatar: me.avatar, subtitle: me.subtitle, frame: me.frame, color: me.color, vleugels: me.vleugels || null, niveau: me.niveau || 1 }); anderen.set(me.name.toLowerCase(), Object.assign(me, { t: Date.now() })); }
      saldoInKop(); renderMenu();
      return true;
    } catch(e){
      if (e.status === 404) beschikbaar = false;     // de functies van stap 4 staan nog niet in Supabase
      return false;
    }
  }

  /* ---------- saldo naast het menu ---------- */
  let vliegt = false;     // terwijl er eikels naar het saldo vliegen, blijft het getal bovenin op de oude stand
  function saldoInKop(){
    if (vliegt) return;
    const w = wallet(), aan = !!(w && p());
    ["eikelBtn", "slimEikel"].forEach(id => { const b = $(id); if (!b) return; b.hidden = !aan; if (aan) b.querySelector("span").textContent = w.saldo; });
    if (aan) $("eikelBtn").setAttribute("aria-label", `${w.saldo} eikels, naar de shop`);
  }
  const kopSaldo = n => ["eikelBtn", "slimEikel"].forEach(id => { const b = $(id); if (b && !b.hidden) b.querySelector("span").textContent = n; });

  /* ---------- na een spel: wat leverde het op (update 13) ----------
     Eerst vliegt de XP de ring in (levels.js). Dan vliegen de gewone eikels (dagcasus, nieuwe soort, reeks, veldweek …)
     vanaf de regel ‘+N eikels’ in de uitslag naar je saldo, zonder pop-up. Grote momenten (prestatie, mijlpaal, level
     omhoog) komen samen in één pop-up; hun eikels vliegen vanuit die pop-up naar het saldo. Het saldo bovenin telt
     mee terwijl de eikels landen. Met ‘minder beweging’ springt het getal meteen naar de nieuwe stand. */
  let winst = null;      // { k: spel, n: eikels }
  const spelKey = () => `${S.mode}:${S.caseNo || ""}:${S.target}:${S.expert ? 1 : 0}:${S.k || 0}`;
  const NIV = ["", "brons", "zilver", "goud"];
  const NIVKLEUR = { 1: ["#c98a52", "#8f5528"], 2: ["#cfd6da", "#7f8b92"], 3: ["#ecc457", "#a8731b"] };
  const MEDAILLE = (niv, maat) => { const [vul, rand] = NIVKLEUR[niv] || NIVKLEUR[3]; return `<svg class="prmedaille" viewBox="0 0 32 40" width="${maat}" height="${maat * 1.25}" aria-hidden="true">
    <path d="M9 21L5 38l6-3 4 5 3-14Z" fill="#4b7a5e"/><path d="M23 21l4 17-6-3-4 5-3-14Z" fill="#2e5a40"/>
    <circle cx="16" cy="15" r="12.5" fill="${vul}" stroke="${rand}" stroke-width="1.8"/><circle cx="16" cy="15" r="8.6" fill="none" stroke="${rand}" stroke-width="1" opacity=".55"/>
    <path d="M16 9.4l1.7 3.5 3.8.5-2.8 2.6.7 3.8L16 18l-3.4 1.8.7-3.8-2.8-2.6 3.8-.5Z" fill="#fff" opacity=".9"/></svg>`; };
  /* update 32: in de pop-up en de melding staat hoeveel je haalde, bijv. ‘7 dagen op rij gespeeld’.
     Het aantal is de drempel van de behaalde trede (brons, zilver of goud). */
  const mv = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
  const SPEC = { Z: ["zoogdier", "zoogdieren"], R: ["reptiel", "reptielen"], A: ["amfibie", "amfibieën"], F: ["vis", "vissen"], K: ["kevercasus", "kevercasussen"],
                 B: ["vogel", "vogels"], V: ["vlinder", "vlinders"], L: ["libel", "libellen"] };
  const PZIN = {
    eenkeer: n => `${mv(n, "keer", "keer")} in één poging goed (klassiek)`,
    expert1: n => `${mv(n, "keer", "keer")} na één waarneming goed (expert)`,
    reeks: n => `${mv(n, "dag", "dagen")} op rij gespeeld`,
    dagen: n => `${mv(n, "dagcasus", "dagcasussen")} gedetermineerd`,
    tweeling: n => `${mv(n, "keer", "keer")} er net naast met een tweelingsoort`,
    maanden: n => n >= 12 ? "In alle 12 maanden een dagcasus gedetermineerd" : `In ${n} verschillende maanden een dagcasus gedetermineerd`,
    duel6: n => `${mv(n, "keer", "keer")} het soortenduel foutloos (6 van 6)`,
    raadsel1: n => `${mv(n, "keer", "keer")} het kenmerken-raadsel in één poging`,
    duelspelers: n => `${mv(n, "speler", "verschillende spelers")} verslagen in een duel`,
    duelperfect: n => mv(n, "perfect duel", "perfecte duels"),
    spelersduel: n => `${mv(n, "spelersduel", "spelersduels")} gewonnen`,
    duelgespeeld: n => `${mv(n, "spelersduel", "spelersduels")} gespeeld`,
    uitnodiging: n => n === 1 ? "1 uitgenodigde speler speelt mee" : `${n} uitgenodigde spelers spelen mee`,
    veldwerker: n => mv(n, "complete veldweek", "complete veldweken")
  };
  function prestatieZin(r, niv){
    const n = [r.brons, r.zilver, r.goud][niv - 1];
    if (n == null) return "";
    const spec = /^spec_(\w)$/.exec(r.id || "");
    if (spec && SPEC[spec[1]]) return `${mv(n, ...SPEC[spec[1]])} in één keer goed`;
    return PZIN[r.id] ? PZIN[r.id](n) : `${n} keer`;
  }
  const MZIN = {
    podium: n => `${mv(n, "week", "weken")} in de top 3 van de weekranglijst`,
    winst: n => `${mv(n, "week", "weken")} nummer 1 van de weekranglijst`,
    duelreeks: n => `${mv(n, "spelersduel", "spelersduels")} op rij gewonnen`,
    duelwinst: n => `${mv(n, "spelersduel", "spelersduels")} gewonnen`,
    revanche: n => n === 1 ? "Een revanche gewonnen" : `${n} revanches gewonnen`,
    alles1: () => "Elke soort minstens één keer in één poging goed",
    medaille: n => `${n} verschillende medailles in je Vestiarium`,   // update 75: Halve vitrine en Volle vitrine
    tweelingen: n => `Van alle ${telwoord(n)} tweelingparen beide soorten in je Vestiarium`   // update 51: Zie ik dubbel? (SQL 040)
  };
  /* rij 65 stap 2: staat de Vitrine aan, dan heet een mijlpaal voor de speler een (eenmalige) prestatie */
  const eenmaligHeet = () => typeof Vitrine !== "undefined" && Vitrine.aan();
  function mijlZin(m){
    const sleutel = m.id === "alles1" ? "alles1" : String(m.id || "").replace(/_\d+$/, "");
    return MZIN[sleutel] && m.drempel != null ? MZIN[sleutel](m.drempel) : "";
  }
  const mijlSub = m => [eenmaligHeet() ? "Prestatie" : "Mijlpaal", mijlZin(m), m.titel ? `ondertitel ${m.titel}` : ""].filter(Boolean).join(" · ");
  const mijlToast = m => `${eenmaligHeet() ? "Prestatie" : "Mijlpaal"} behaald: ${m.label}${mijlZin(m) ? ` · ${mijlZin(m)}` : ""}${m.eikels ? ` · +${m.eikels} eikels` : ""}${m.titel ? ` · ondertitel ${m.titel}` : ""}`;
  const eikRij = (ic, kop, sub, n) => `<div class="lvbuit belrij"${n ? ` data-eik="${n}"` : ""}>${ic}<span><b>${esc(kop)}</b><small>${esc(sub)}</small></span>${n ? `<span class="beleik">${EIKEL}+${n}</span>` : ""}</div>`;
  const wachtMs = ms => new Promise(r => setTimeout(r, ms));
  const zichtbaarInBeeld = el => { if (!el || el.hidden) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight; };
  /* eikels laten vliegen; staat de bron niet in beeld, dan vanuit het midden van het scherm */
  async function vliegNaarKop(van, n, snel){
    if (!n || typeof Kerst === "undefined") return;
    let tijdelijk = null;
    if (!zichtbaarInBeeld(van)){
      tijdelijk = document.createElement("span");
      tijdelijk.style.cssText = `position:fixed; left:${innerWidth / 2 - 10}px; top:${innerHeight * .45}px; width:20px; height:20px; pointer-events:none`;
      document.body.appendChild(tijdelijk); van = tijdelijk;
    }
    try { await Kerst.vlieg(van, n, snel); } catch(e){}
    if (tijdelijk) tijdelijk.remove();
  }
  /* wat er na dit spel nieuw behaald is: prestaties (brons, zilver, goud) en mijlpalen */
  function nieuwBehaald(oudP, pr, oudM, nuM){
    const uit = [];
    if (oudP.length) for (const r of pr || []){
      const was = (oudP.find(o => o.id === r.id) || {}).niveau || 0;
      if (r.niveau > was){
        const e = beloning(r.id), erbij = e ? e.slice(was, r.niveau).reduce((a, b) => a + b, 0) : 0;
        const zin = prestatieZin(r, r.niveau), tit = r.niveau === 3 && r.goud_titel ? ` · ondertitel ${r.goud_titel}` : "";
        uit.push({ soort: "prestatie", id: r.id, niv: r.niveau, titel: r.niveau === 3 ? r.goud_titel || null : null, ic: MEDAILLE(r.niveau, 30), groot: MEDAILLE(r.niveau, 84), kop: r.label,
          sub: `Prestatie · ${zin ? `${zin} · ` : ""}${NIV[r.niveau]}${tit}`, eikels: erbij,
          toast: `Prestatie behaald: ${r.label} · ${zin ? `${zin} · ` : ""}${NIV[r.niveau]}${erbij ? ` · +${erbij} eikels` : ""}${tit}` });
      }
    }
    if (oudM && oudM.length) for (const m of nuM || []){
      const was = oudM.find(o => o.id === m.id);
      if (m.behaald && was && !was.behaald)
        uit.push({ soort: "mijlpaal", titel: m.titel || null, ic: LINT(true).replace('class="mplint"', 'class="mplint" width="30" height="38"'), groot: LINT(true).replace('class="mplint"', 'class="mplint" width="84" height="105"'),
          kop: m.label, sub: mijlSub(m), eikels: m.eikels || 0, toast: mijlToast(m) });
    }
    return uit;
  }
  /* één pop-up voor alle grote momenten; met een level omhoog is het de level-pop-up, met de rest eronder */
  async function groteMomenten(groot, lv, buitenSpel){
    const titels = [...new Set(groot.map(g => g.titel).filter(Boolean))];
    const rijen = groot.map(g => eikRij(g.ic, g.kop, g.sub, g.eikels)).join("") + titels.map(titelZet).join("");
    let dicht;
    if (lv) dicht = Levels.levelOmhoog(lv.a, lv.s, rijen);
    else {
      const een = groot.length === 1 ? groot[0] : null;
      const prestaties = groot.filter(g => g.soort === "prestatie");
      const label = !eenmaligHeet() && groot.every(g => g.soort === "mijlpaal") ? (een ? "Mijlpaal behaald" : "Mijlpalen behaald") : een ? "Prestatie behaald" : buitenSpel ? "Prestaties behaald" : "Goed bezig!";
      dicht = Levels.popup(`
        <span class="caps lvlabel">${label}</span>
        <div class="belbadge">${een ? een.groot : prestaties.length ? MEDAILLE(Math.max(...prestaties.map(g => g.niv)), 84) : groot[0].groot}</div>
        <div class="lvtekst"><h2 id="wachtH">${een ? esc(een.kop) : `${groot.length} keer raak`}</h2>
          <p>${een ? esc(een.sub.replace(/^(Prestatie|Mijlpaal) · ?/, "")) || `Een ${eenmaligHeet() ? "prestatie" : "mijlpaal"} blijft altijd van jou.` : buitenSpel ? "Sinds je vorige bezoek heb je meerdere doelen gehaald." : "Na dit spel heb je meerdere doelen gehaald."}</p></div>
        <div class="lvbuitlijst">${rijen}</div>
        <button class="btn" id="lvVerder">Verder</button>`, "belpop");
      if (typeof Vesti !== "undefined") Vesti.prestatie($("wachtBody"));   // update 81: Vesti juicht naast de medaille
    }
    bindTitelZet($("wachtBody"));
    /* de eikels vliegen pas als de pop-up staat; rij voor rij */
    /* update 134: buiten een spel staan de eikels al in je saldo; dan niets laten vliegen */
    if (!buitenSpel){
      await wachtMs(rustigNu() ? 0 : 750);
      for (const r of $("wachtBody").querySelectorAll("[data-eik]")){
        if ($("wachtPop").hidden) break;
        await vliegNaarKop(r.querySelector(".beleik") || r.querySelector("svg"), +r.dataset.eik, true);
      }
    }
    /* niet wachten tot de pop-up dicht is: het saldo staat al goed */
    dicht.catch(() => {});
    return dicht;
  }
  /* update 134: in de wachtrij net na het spelersduel (1,5). Opent de duel-uitslag, dan viert die de trede al (naSpel). */
  let startBelofte = null, inWachtrij = false;
  function wachtrijPrestaties(){
    if (inWachtrij || typeof Wachtrij === "undefined") return; inWachtrij = true;
    Wachtrij.voeg({ id: "prestaties", prio: 1.55,
      async kan(){
        if (!p() || beschikbaar === false) return false;
        if (startBelofte) await Promise.race([startBelofte, wachtMs(5000)]).catch(() => {});
        return openGemist(lees(K.prest)).length > 0;
      },
      toon(){
        const pr = lees(K.prest) || [], open = openGemist(pr);
        const groot = nieuwBehaald(open.map(o => Object.assign({}, pr.find(r => r.id === o.id), { niveau: o.niveau })), pr.filter(r => open.some(o => o.id === r.id)), null, null);
        gemist = [];
        if (!groot.length) return;
        groot.forEach(g => markeerGevierd(g.id, 0, g.niv));
        return groteMomenten(groot, null, true);
      } });
  }
  const rustigNu = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  async function naSpel(){
    const lvNa = opts => (typeof Levels !== "undefined" ? Levels.naSpel(opts) : Promise.resolve(null));
    if (!p() || beschikbaar === false) return lvNa();
    const oudW = wallet(), oudP = lees(K.prest) || [], oudM = lees(K.mijl), key = spelKey();
    let w, pr, nuM;
    try {
      [w, pr] = await Promise.all([haalWallet(), haalPrestaties()]);
      nuM = await haalMijlpalen(false);
    } catch(e){ if (e.status === 404) beschikbaar = false; return lvNa(); }
    const verdiend = oudW && w.verdiend > oudW.verdiend ? w.verdiend - oudW.verdiend : 0;
    const groot = nieuwBehaald(metGemist(oudP, pr), pr, oudM, nuM);
    for (const g of groot) if (g.soort === "prestatie") markeerGevierd(g.id, 0, g.niv);   // update 134
    gemist = [];
    vliegt = !!(oudW && verdiend);
    /* update 19b: pas vliegen als de pagina na het spel klaar is met schuiven naar de uitslag */
    if (typeof uitslagScroll !== "undefined") await uitslagScroll;
    try {
      renderMenu();
      if (verdiend){ winst = { k: key, n: verdiend }; toonWinst(); }
      const lv = await lvNa({ stil: true }).catch(() => null);
      if (vliegt) kopSaldo(oudW.saldo);
      const grootEik = groot.reduce((a, g) => a + g.eikels, 0) + (lv ? lv.eikels : 0);
      const klein = Math.max(0, verdiend - grootEik);
      if (klein && vliegt){
        const regel = $("eikelGain");
        await vliegNaarKop(regel && winst && winst.k === spelKey() ? regel.querySelector("svg") || regel : null, klein);
        if (regel) regel.querySelectorAll(".leeg").forEach(x => x.classList.remove("leeg"));
      }
      if (groot.length || lv){
        if (typeof Wachtrij !== "undefined" && Wachtrij.ietsOpen() && !lv) groot.forEach(g => toast(g.toast, { duur: 6000 }));
        else await groteMomenten(groot, lv);
      }
    } finally {
      vliegt = false; saldoInKop(); renderMenu();
    }
    online.rpc("my_items", args()).then(i => zet(K.items, i || [])).catch(() => {});
    inVestiarium(); if (VIEW === "profiel") teken();
  }
  function toonWinst(){
    const el = $("eikelGain"); if (!el) return;
    if (winst && winst.k === spelKey()){ el.innerHTML = `${EIKEL} +${winst.n} ${winst.n === 1 ? "eikel" : "eikels"}`; el.hidden = false; }
    else el.hidden = true;
  }

  /* ---------- ranglijst en league: avatar en ondertitel bij de namen ---------- */
  async function versier(list){
    const lis = [...list.querySelectorAll("li[data-n]")]; if (!lis.length) return;
    /* update 69: een profiel uit het geheugen is hooguit PROFIEL_VERS oud; daarna opnieuw ophalen, anders bleef het level
       en de ring van de hele sessie staan (Tom zag 16 november level 9 · 93% terwijl hij al level 10 was) */
    const oud = n => { const r = anderen.get(n.toLowerCase()); return !r || !r.t || Date.now() - r.t > PROFIEL_VERS; };
    const nodig = [...new Set(lis.map(li => li.dataset.n))].filter(oud);
    if (nodig.length) {
      try { (await online.rpc("player_profiles", { p_names: nodig.slice(0, 300) }) || []).forEach(r => anderen.set(r.name.toLowerCase(), Object.assign(r, { t: Date.now() }))); }
      catch(e){ if (nodig.some(n => !anderen.has(n.toLowerCase()))) return; }
      nodig.forEach(n => { if (!anderen.has(n.toLowerCase())) anderen.set(n.toLowerCase(), { name: n, t: Date.now() }); });
    }
    const ik = ((online.player() || {}).name || "").toLowerCase();
    list.classList.add("met-av");
    /* update 49: bredere avatarkolom alleen als iemand in deze lijst vleugels draagt */
    list.classList.toggle("met-vl", typeof Vleugels !== "undefined" && [...lis].some(li => (anderen.get(li.dataset.n.toLowerCase()) || {}).vleugels));
    for (const li of lis){
      if (li.querySelector(".rav")) continue;
      const pr = anderen.get(li.dataset.n.toLowerCase()) || { name: li.dataset.n };
      /* update 69: je eigen ring komt uit dezelfde stand als Mijn profiel (xp_status), niet uit de bewaarde pct van de server */
      const eigen = ik && li.dataset.n.toLowerCase() === ik && Levels.zichtbaar();
      const av = avatarSVG(pr, "avatar klein", true);
      li.querySelector(".pos").insertAdjacentHTML("afterend", `<span class="rav">${metLaurier(eigen ? Levels.mijnRing(av, "klein") : Levels.ring(av, pr.level, pr.pct || 0, "klein"), pr, "klein")}</span>`);
      /* update 82 (d): niet het label 'expert' (dagranglijst), anders kwam de ondertitel in dat donkere blokje */
      const regel = li.querySelector(".who > span:not(.xbadge)");
      if (pr.subtitle && regel){ regel.title = regel.textContent; regel.textContent = pr.subtitle; regel.classList.add("sub"); }
    }
  }

  /* ---------- herinnering: bewaar je spelerscode ---------- */
  const spelerscode = () => p() ? "VSP-" + p().id + "." + p().key : "";
  function kopieerCode(msg){
    const code = spelerscode();
    try { navigator.clipboard.writeText(code).then(() => { msg.textContent = "Gekopieerd. Bewaar hem op een veilige plek."; zet(K.code, 1); }, () => msg.textContent = code); }
    catch(e){ msg.textContent = code; }
  }
  function codeTip(){
    const box = $("codeTip"); if (!box) return;
    /* rij 280: nooit vóór de casus van vandaag, en pas vanaf je derde gespeelde dagcasus */
    const st = store.get();
    let n = 0; for (let i = todayIndex(); i >= 0 && n < 3; i--) if (eersteModus(st, i) !== null) n++;
    box.hidden = !(p() && !lees(K.code) && n >= 3 && eersteModus(st, todayIndex()) !== null);
  }
  $("codeTipCopy").addEventListener("click", () => { kopieerCode($("codeTipMsg")); setTimeout(() => { $("codeTip").hidden = true; }, 2500); });
  $("codeTipLater").addEventListener("click", () => { zet(K.code, 1); $("codeTip").hidden = true; });

  /* ---------- scherm Mijn profiel: kiezen uit wat je hebt ---------- */
  let tab = "avatar", shopTab = "avatar";
  const TABS = [["avatar", "Avatar"], ["titel", "Ondertitel"], ["lijst", "Lijst"], ["kleur", "Kleur"]];
  const VELD = { avatar: "avatar", titel: "subtitle", lijst: "frame", kleur: "color", vleugels: "vleugels" };
  /* update 49: het tabblad Vleugels verschijnt pas als er vleugels te koop zijn (lanceerdatum) of als je ze al hebt */
  const vleugelsZichtbaar = () => typeof Vleugels !== "undefined" && (winkel || []).some(i => i.kind === "vleugels" && (i.for_sale || bezit().has(i.item)));
  const tabs = () => vleugelsZichtbaar() ? [...TABS, ["vleugels", "Vleugels"]] : TABS;
  const OPBOUW = [["dagcasus", "Dagcasussen"], ["reeksen", "Reeksen van 7 dagen"], ["veldweken", "Veldweken"], ["platen", `Platen in het ${NAAM.vestiarium}`],
                  ["trofeeen", "Titels en medailles"], ["uitnodigingen", "Uitgenodigde spelers"], ["prestaties", "Prestaties"], ["mijlpalen", "Mijlpalen"], ["minispellen", "Minigames"], ["spelersduels", "Spelersduels"], ["advent", "Adventkalender"], ["dwaalgasten", "Dwaalgasten"], ["levels", "Levels"], ["weekprijzen", "Weekprijzen"], ["maandprijzen", "Maandprijzen"], ["maanddoel", "Maanddoelen"]];
  const zonderNaam = (body, wat) => {
    body.innerHTML = `<div class="playerbox"><p><b>Kies eerst een spelersnaam.</b> ${wat}</p>
      <div class="row2"><button class="btn" id="pfNaam">Kies een spelersnaam</button></div>
      <p class="fine">Speel je al op een ander apparaat? <button class="linklike" id="pfHebCode">Ik heb een koppelcode</button></p></div>`;
    $("pfNaam").onclick = () => { showRank(); setTimeout(() => $("pName") && $("pName").focus(), 60); };
    $("pfHebCode").onclick = () => Apparaat.koppel({ invoer: true });
  };
  const saldoHtml = w => w ? `${EIKEL} ${w.saldo}<small>eikels</small>${tokenHtml()}` : `–<small>eikels</small>`;
  /* update 122 (Tom, 27 november): je hersteltokens altijd in beeld naast je eikels, met uitleg als je erop tikt */
  let tokenOpen = false;
  const TOKENTEKST = "Met een hersteltoken mag je bij de dwaalgast een foute vraag nog één keer beantwoorden. Je krijgt er een bij level 20, 40, 60 enzovoort, en heel soms als cadeau. Je kunt er hooguit 2 tegelijk hebben. Krijg je er nog een, dan worden dat 50 eikels.";
  function tokenHtml(){
    const n = Levels.tokens();
    if (n === null) return "";
    return `<details class="pftoken"${tokenOpen ? " open" : ""}><summary>${herstelMunt(22)}<span><b>${n}</b> / 2 <small>${n === 1 ? "hersteltoken" : "hersteltokens"}</small></span></summary>
      <p>${TOKENTEKST}</p></details>`;
  }
  document.addEventListener("toggle", e => { if (e.target.classList && e.target.classList.contains("pftoken")) tokenOpen = e.target.open; }, true);
  async function render(){
    const body = $("profielBody");
    if (!online.enabled){ body.innerHTML = `<p class="rankempty">Je profiel werkt alleen met de online ranglijst, en die is nog niet ingesteld voor deze versie.</p>`; return; }
    if (!p()){ zonderNaam(body, "Met een naam verdien je eikels, kies je een avatar en zie je je prestaties.");
      if (typeof Account !== "undefined" && online.koppeling()){ body.insertAdjacentHTML("beforeend", Account.sectie()); Account.bind(); }   // rij 195
      $("pfSaldo").innerHTML = saldoHtml(null); return; }
    teken();
    await haalAlles();
    teken();
  }
  /* een keuzeknop; staat: "aan" (in gebruik), "" (kiezen), "koop" (te koop), "heb" (in bezit, in de shop), "dicht" (te verdienen) */
  const PRESTIGE = 1000;     // vanaf zoveel eikels krijgt een item in de shop een gouden prestige-kaart
  const BIJZONDER = 300;     // update 39: ondertitels van 300 tot 1000 eikels staan in een eigen groep ‘Bijzonder’
  const prijsTekst = n => Number(n).toLocaleString("nl-NL");
  /* update 178: lange namen breken alleen op de woordgrens. Vleugels altijd in twee regels (vogelnaam / ‘vleugels’);
     bij andere lange namen een zacht afbreekstreepje (|) dat alleen zichtbaar wordt als de naam niet past. */
  const BREUK = ["Beek|donder|pad", "Levend|barende", "modder|kruiper", "Vuur|salamander", "Oleander|pijlstaart", "groot|oor|vleer|muis",
    "vleer|muis", "Vliegen|vanger", "vliegen|vanger", "Leder|schild|pad", "Zand|hagedis", "Bosbeek|juffer", "Knoflook|pad", "Lammer|gier",
    "Ruigpoot|uil", "woel|muis", "Sneeuw|vlokken", "Berken|schors", "Vuur|vliegjes", "Noorder|licht", "Vesti|arium", "Twee|kleurige"];
  const naamHTML = (label, item) => {
    const vl = item && item.kind === "vleugels" && /^(.+)(vleugels)$/.exec(label);
    if (vl) return `${esc(vl[1])}<br>${vl[2]}`;
    return BREUK.reduce((t, w) => t.split(w.replace(/\|/g, "")).join(w.replace(/\|/g, "&shy;")), esc(label));
  };
  const knop = (waarde, inhoud, label, staat, item) => `<button class="pfopt${staat === "aan" ? " aan" : ""}${staat === "dicht" ? " dicht" : ""}${item && item.price >= PRESTIGE ? " prestige" : ""}" data-v="${esc(waarde)}"${nieuwUi() ? ` title="${esc(label)}"` : ""}${item ? ` data-item="${esc(item.item)}" data-prijs="${item.price}"` : ""}${staat === "dicht" ? " disabled" : ""}>
      ${inhoud}<span class="pl">${naamHTML(label, item)}</span><span class="ps">${staat === "aan" ? "in gebruik" : staat === "koop" ? `${EIKEL} ${prijsTekst(item.price)}` : staat === "heb" ? "in bezit" : staat === "verdiend" ? "verdiend" : staat === "gratis" ? "gratis" : staat === "dicht" ? "te verdienen" : ""}</span></button>`;
  const heeft = (own, i) => own.has(i.item) || (i.price === 0 && i.for_sale);
  const waardeVan = i => i.item.slice(i.item.indexOf(":") + 1);
  /* medaille-avatars ook hier met lauriertakken in plaats van het medaille-embleem */
  const metKrans = (q, cls, maat, vlMaat) => metLaurier(avatarSVG(q, cls, isMedaille(q)), q, maat, vlMaat);
  /* vleugels alleen in de voorbeeldjes van het tabblad Vleugels; op de andere kaartjes is er te weinig ruimte */
  const voorbeeld = (soort, v) => { const me = mijn(); return soort === "titel" ? "" : metKrans(Object.assign({}, me, soort === "vleugels" ? {} : { vleugels: null }, { [VELD[soort]]: v }, soort === "avatar" ? { niveau: v === me.avatar ? me.niveau : niveauVan(v) } : {}), "avatar mid", "klein", "mid"); };
  /* update 151: het niveau dat je van een avatar draagt als je hem kiest (het hoogste dat je hebt) */
  const niveauVan = a => a && bezit().has(`avatar:${a}:2`) ? 2 : 1;
  function teken(){
    const body = $("profielBody"), me = mijn(), w = wallet();
    $("pfSaldo").innerHTML = nieuwUi() ? `${w ? w.saldo : "–"}<small>eikels</small>` : saldoHtml(w);      // nieuw: alleen voor schermlezers, dus zonder knop erin
    const geenDb = beschikbaar === false;
    body.innerHTML = nieuwUi() ? profielNieuw(me, w, geenDb) : `
      <div class="pfkaart">${metLaurier(Levels.mijnRing(avatarSVG(me, "avatar groot", true), "groot"), me, "groot")}<div><h3 style="--breed:${naamBreedte(me.name)}">${esc(me.name)}</h3><p class="pfsub">${me.subtitle ? esc(me.subtitle) : "Nog geen ondertitel"}</p>${typeof Spelerskaart !== "undefined" && !geenDb ? `<button class="btn line klein" id="pfKaart" type="button" aria-haspopup="dialog">Bekijk je profielkaart</button>` : ""}</div></div>
      ${typeof Apparaat !== "undefined" ? Apparaat.sectie() : ""}
      ${typeof Inlog !== "undefined" ? Inlog.sectie() : ""}
      ${Nodig.sectie()}
      ${typeof Veld !== "undefined" && Veld.aan() ? `<p class="rankempty"><b>Veldmodus.</b> Zonder internet laden je eikels, de shop en je prestaties niet. Je speelt gewoon verder; alles wordt bijgewerkt zodra je weer online bent.</p>` : ""}
      ${geenDb ? `<p class="rankempty">Eikels, de shop en prestaties komen beschikbaar zodra de database van Vestigia is bijgewerkt.</p>` : `
      ${Levels.kaartHtml()}
      <section class="pfsec" aria-labelledby="pfUitH"><h3 id="pfUitH">Uiterlijk</h3>
        <div class="dexfilters" id="pfTabs">${tabs().map(([k, l]) => `<button class="chipbtn" data-t="${k}" aria-pressed="${tab === k}">${l}</button>`).join("")}</div>
        ${tab === "avatar" && w ? n2ProfielBlok() : ""}
        <div id="pfOpties" class="pfopties${tab === "titel" ? " pftitels" : ""}${tab === "vleugels" ? " vltab" : ""}">${w ? opties() : `<p class="fine">Laden…</p>`}</div>
        <span class="msg" id="pfMsg"></span>
      </section>
      <section class="pfsec" aria-labelledby="pfEikH"><h3 id="pfEikH">Eikels</h3>
        <p class="fine">Eikels verdien je met de dagcasus, reeksen, veldweken, platen, trofeeën, prestaties${eenmaligHeet() ? "" : ", mijlpalen"}${Levels.zichtbaar() ? ", levels" : ""}${orgAan("weekprijzen") && Org.openbaar() ? `, weekprijzen (top 10 van de weekranglijst)${maandAan() ? ", maandprijzen (top 10 van de maandranglijst)" : ""}` : ""} en uitgenodigde spelers. Je saldo wordt steeds opnieuw uitgerekend uit wat je gespeeld hebt, dus het raakt nooit kwijt.</p>
        <div class="actions"><button class="btn line" id="pfNaarShop">Naar de shop</button></div>
      </section>
      ${eenmaligHeet() ? `<section class="pfsec" aria-labelledby="pfPrH"><h3 id="pfPrH">Prestaties en trofeeën</h3>
        <p class="fine">Al je beloningen staan bij elkaar in de Vitrine van je ${NAAM.vestiarium}.</p>
        <div class="actions"><button class="btn line" id="pfNaarVitrine" type="button">Naar de Vitrine</button></div></section>`
      : `${klapSec("prest", "pfPrH", "Prestaties", "", `<div class="prlist">${prestatieLijst()}</div>`)}
      ${mijlpalenHtml(true)}`}`}
      <section class="pfsec" id="pfNaamSec" aria-labelledby="pfNaamH"${naamRest === null ? " hidden" : ""}><h3 id="pfNaamH">Spelersnaam</h3>
        <p class="fine" id="pfNaamUitleg">${naamUitleg()}</p>
        ${naamRest > 0 ? `<div class="row2"><input id="pfNaamIn" maxlength="20" autocomplete="nickname" value="${esc(me.name)}" aria-label="Nieuwe spelersnaam"><button class="btn line" id="pfNaamBtn">Wijzig naam</button></div>` : ""}
        <span class="msg" id="pfNaamMsg"></span>
      </section>
      <section class="pfsec" aria-labelledby="pfCodeH"><h3 id="pfCodeH">Spelerscode</h3>
        <p class="fine">Met je spelerscode haal je alles terug als je browsergegevens gewist zijn. Een ander apparaat koppelen gaat makkelijker met <b>Koppel je apparaten</b>, bovenaan. Bewaar je spelerscode op een veilige plek en deel hem met niemand: met deze code speel je als jou.</p>
        <div class="actions"><button class="btn line" id="pfCode">Kopieer spelerscode</button><span class="msg" id="pfCodeMsg"></span></div>
      </section>
      ${typeof Account !== "undefined" ? Account.sectie() : ""}`;
    $("pfCode").onclick = () => { kopieerCode($("pfCodeMsg")); codeTip(); };
    if (typeof Apparaat !== "undefined") Apparaat.bind();
    if (typeof Account !== "undefined") Account.bind();
    if (typeof Inlog !== "undefined") Inlog.bind();
    Nodig.bind();
    if ($("pfNaamBtn")) $("pfNaamBtn").onclick = wijzigNaam;
    if ($("pfVraag")) $("pfVraag").onclick = () => { uitlegOpen = !uitlegOpen; $("pfUitleg").hidden = !uitlegOpen; $("pfVraag").setAttribute("aria-expanded", String(uitlegOpen)); };
    if ($("pfAlles")) $("pfAlles").onclick = () => { allesOpen = true; teken(); const o = $("pfOpties").querySelectorAll("button.pfopt")[KORT]; if (o) o.focus({ preventScroll: true }); };
    if (naamRest === null && !naamGeprobeerd) haalNaamRest();
    body.querySelectorAll("details.pfklap, details.nw-regel").forEach(d => d.ontoggle = () => { klapOpen[d.dataset.k] = d.open; });
    if (!geenDb){
      $("pfTabs").querySelectorAll(".chipbtn").forEach(b => b.onclick = () => { tab = b.dataset.t; allesOpen = false; teken(); });
    if ($("pfNaarVitrine")) $("pfNaarVitrine").onclick = () => Vitrine.toon();
      const nu = $("pfTabs").querySelector('[aria-pressed="true"]'), rij = $("pfTabs");      // de gekozen knop in beeld houden als de rij niet past
      if (nu && nu.offsetLeft + nu.offsetWidth > rij.offsetLeft + rij.clientWidth) rij.scrollLeft = nu.offsetLeft + nu.offsetWidth - rij.offsetLeft - rij.clientWidth;
      if ($("pfNaarShop")) $("pfNaarShop").onclick = () => showShop(tab);
      if ($("pfKaart")) $("pfKaart").onclick = () => Spelerskaart.open(mijn().name, $("pfKaart"), { eigen: true });   // update 75
      n2ProfielBind();
      $("pfOpties").querySelectorAll("button.pfopt").forEach(b => b.onclick = () => b.dataset.shop ? showShop(tab) : kies(tab, b.dataset.v || null, $("pfMsg")));
    }
  }
  /* ---------- Mijn profiel in het nieuwe uiterlijk: één groene kaart, je uiterlijk en twee lijsten ----------
     Uitleg en instellingen staan achter een regel die openklapt. De knoppen houden hun id, dus alles hierboven blijft werken. */
  const nieuwUi = () => document.documentElement.classList.contains("nieuw");
  const KORT = 7;                          // zoveel keuzes staan er meteen; de rest na ‘Toon alle’
  let uitlegOpen = false, allesOpen = false;
  const regelKnop = (id, label, klein, popup) => `<li><button class="nw-regel" id="${id}" type="button"${popup ? ` aria-haspopup="dialog"` : ""}><b>${label}</b>${klein ? `<small>${klein}</small>` : ""}</button></li>`;
  const regelKlap = (k, label, klein, inhoud) => `<li><details class="nw-regel" data-k="${k}"${klapOpen[k] ? " open" : ""}><summary><b>${label}</b>${klein ? `<small>${klein}</small>` : ""}</summary><div class="nw-regel-in">${inhoud}</div></details></li>`;
  function profielNieuw(me, w, geenDb){
    const lv = Levels.zichtbaar() ? Levels.stand() : null, tok = Levels.tokens(), kaart = typeof Spelerskaart !== "undefined" && !geenDb, app = typeof Apparaat !== "undefined", acc = typeof Account !== "undefined";
    const st = app ? Apparaat.stand() : null, rest = lv ? lv.stap - lv.in_level : 0, week = lv ? Object.values(lv.week || {}).reduce((a, n) => a + (+n || 0), 0) : 0;
    const vanJou = geenDb ? "" : [
      eenmaligHeet() ? regelKnop("pfNaarVitrine", "Vitrine") : "",
      lv ? regelKlap("xp", "XP deze week", week.toLocaleString("nl-NL"), Levels.kaartHtml()) : "",
      tok !== null ? regelKlap("token", "Hersteltokens", `${tok} van 2`, `<p class="fine">${TOKENTEKST}</p>`) : "",
      kaart ? regelKnop("pfKaart", "Profielkaart", "", true) : ""].join("");
    const account = [
      !geenDb && naamRest !== null ? regelKlap("naam", "Spelersnaam", esc(me.name), `<p class="fine" id="pfNaamUitleg">${naamUitleg()}</p>
        ${naamRest > 0 ? `<div class="row2"><input id="pfNaamIn" maxlength="20" autocomplete="nickname" value="${esc(me.name)}" aria-label="Nieuwe spelersnaam"><button class="btn line" id="pfNaamBtn">Wijzig</button></div>` : ""}<span class="msg" id="pfNaamMsg"></span>`) : "",
      app ? regelKnop("pfKoppel", "Koppel je apparaten", st && st.n >= 2 ? `${st.n} apparaten` : "", true) : "",
      app && !Apparaat.isApp() ? regelKnop("pfApp", "Gebruik de app", "op je beginscherm", true) : "",
      regelKlap("code", "Spelerscode bewaren", "", `<p class="fine">Met je spelerscode haal je alles terug als je browsergegevens gewist zijn. Bewaar hem op een veilige plek en deel hem met niemand: met deze code speel je als jou.</p>
        <div class="actions"><button class="btn line" id="pfCode">Kopieer spelerscode</button><span class="msg" id="pfCodeMsg"></span></div>`),
      acc ? regelKlap("gegevens", "Je gegevens", "", Account.gegevens()) : ""].join("");
    const lijst = (kop, id, regels, na) => regels ? `<section class="nw-deel" aria-labelledby="${id}"><h3 id="${id}">${kop}</h3><ul class="nw-regels">${regels}</ul>${na || ""}</section>` : "";
    return `
      <div class="pfkaart"><div class="nw-topo" aria-hidden="true">${typeof Uiterlijk !== "undefined" && Uiterlijk.hoogtelijnen ? Uiterlijk.hoogtelijnen() : ""}</div>
        <button type="button" class="vraag" id="pfVraag" aria-expanded="${uitlegOpen}" aria-controls="pfUitleg" aria-label="Wat zien andere spelers?">?</button>
        ${metLaurier(Levels.mijnRing(avatarSVG(me, "avatar groot", true), "groot"), me, "groot")}
        <h3 style="--breed:${naamBreedte(me.name)}">${esc(me.name)}</h3>${me.subtitle || lv ? `<p class="pfsub">${[me.subtitle, lv && lv.rang].filter(Boolean).map(esc).join(" · ")}</p>` : ""}
        ${rest > 0 ? `<p class="nw-xp">Nog ${rest.toLocaleString("nl-NL")} XP tot level ${lv.level + 1}</p>` : ""}</div>
      <p class="vraagwolk" id="pfUitleg"${uitlegOpen ? "" : " hidden"}>Je naam, avatar, ondertitel, lijst en kleur zien andere spelers in de ranglijst en in je leagues. Nieuwe koop je met eikels in de shop. Eikels verdien je met spelen, platen, prestaties en levels. Je saldo wordt steeds opnieuw uitgerekend uit wat je gespeeld hebt, dus het raakt nooit kwijt.</p>
      ${typeof Veld !== "undefined" && Veld.aan() ? `<p class="rankempty"><b>Veldmodus.</b> Zonder internet laden je eikels, de shop en je prestaties niet. Je speelt gewoon verder; alles wordt bijgewerkt zodra je weer online bent.</p>` : ""}
      ${geenDb ? `<p class="rankempty">Eikels, de shop en prestaties komen beschikbaar zodra de database van Vestigia is bijgewerkt.</p>` : `
      <section class="nw-deel" aria-labelledby="pfUitH"><h3 id="pfUitH">Uiterlijk</h3>
        <div class="dexfilters" id="pfTabs">${tabs().map(([k, l]) => `<button class="chipbtn" data-t="${k}" aria-pressed="${tab === k}">${l}</button>`).join("")}</div>
        <div id="pfOpties" class="pfopties${tab === "titel" ? " pftitels" : ""}${tab === "vleugels" ? " vltab" : ""}">${w ? opties() : `<p class="fine">Laden…</p>`}</div>
        ${tab === "avatar" && w ? n2ProfielBlok() : ""}
        <span class="msg" id="pfMsg"></span>
      </section>
      ${eenmaligHeet() ? "" : `${klapSec("prest", "pfPrH", "Prestaties", "", `<div class="prlist">${prestatieLijst()}</div>`)}${mijlpalenHtml(true)}`}`}
      ${lijst("Van jou", "pfJouH", vanJou)}
      ${lijst("Account", "pfAccH", account, app ? Apparaat.vorige() : "")}
      ${typeof Inlog !== "undefined" ? Inlog.sectie() : ""}
      ${Nodig.sectie()}
      ${acc ? `<p class="nw-weg">${Account.wegKnop()}</p>` : ""}`;
  }
  /* veel in bezit? Dan eerst wat je draagt en de eerste paar, met een knop voor de rest */
  function kortRij(html, n){
    if (!nieuwUi() || allesOpen || n <= KORT + 2) return html;
    const d = document.createElement("div"); d.innerHTML = html;
    const alle = [...d.querySelectorAll(":scope > .pfopt:not(.pfshop)")], aan = d.querySelector(":scope > .pfopt.aan");
    if (aan && alle.indexOf(aan) >= KORT) alle[0].before(aan);
    [...d.querySelectorAll(":scope > .pfopt:not(.pfshop)")].slice(KORT).forEach(x => x.remove());
    return d.innerHTML + `<button class="linklike" id="pfAlles" type="button">Toon alle ${n}</button>`;
  }
  /* spelersnaam wijzigen: hooguit 3 keer; alles hangt aan je spelers-id, dus voortgang en ranglijst blijven */
  let naamRest = null, naamGeprobeerd = false;
  const naamUitleg = () => naamRest > 0
    ? `Je kunt je naam nog ${naamRest === 1 ? "één keer" : naamRest + " keer"} wijzigen. Je ${NAAM.vestiarium}, punten, eikels en leagues blijven gewoon van jou.`
    : "Je hebt je naam al 3 keer gewijzigd; meer kan niet.";
  async function haalNaamRest(){
    naamGeprobeerd = true;
    try { naamRest = await online.rpc("name_changes_left", args()); if (VIEW === "profiel") teken(); }
    catch(e){ naamRest = null; }                       // supabase-008 is nog niet gedraaid: sectie blijft verborgen
  }
  async function wijzigNaam(){
    const inp = $("pfNaamIn"), msg = $("pfNaamMsg"), naam = inp.value.trim();
    if (naam === p().name){ msg.textContent = "Dit is al je naam."; return; }
    if (naam.length < 2){ msg.textContent = "Kies een naam van minstens 2 tekens."; return; }
    if (!confirmNaam(naam)) return;
    $("pfNaamBtn").disabled = true; msg.textContent = "Even geduld…";
    try {
      naamRest = await online.hernoem(naam);
      teken(); toast(`Je speelt nu als ${naam}.`);
    } catch(e){
      $("pfNaamBtn").disabled = false;
      msg.textContent = foutTekst(e, "Wijzigen lukte niet.");
    }
  }
  /* tweede klik bevestigt: een wijziging is er één van de drie */
  let bevestig = "";
  function confirmNaam(naam){
    if (bevestig === naam){ bevestig = ""; return true; }
    bevestig = naam;
    $("pfNaamMsg").textContent = `Klik nogmaals om ‘${naam}’ te bevestigen. Dit telt als 1 van je ${naamRest} wijzigingen.`;
    return false;
  }
  /* Mijn profiel: ‘geen’, dan alles wat je hebt (goedkoop naar duur), en een knop naar de shop */
  function opties(){
    const me = mijn(), own = bezit(), items = (winkel || []).filter(i => i.kind === tab && i.kind !== "titel" && heeft(own, i));
    const naarShop = `<button class="pfopt pfshop" data-shop="1"><span class="pfplus" aria-hidden="true">+</span><span class="pl">Meer in de shop</span><span class="ps"></span></button>`;
    if (tab === "titel"){
      const heb = [...own].filter(x => x.startsWith("titel:")).map(x => x.slice(6));
      return kortRij(knop("", "", "Geen ondertitel", me.subtitle ? "" : "aan") + heb.map(t => knop(t, "", t, me.subtitle === t ? "aan" : "")).join("") + naarShop, heb.length + 1);
    }
    const geen = tab === "avatar" ? "" : knop("", voorbeeld(tab, null), tab === "lijst" ? "Geen lijst" : tab === "vleugels" ? "Geen vleugels" : "Groen", me[VELD[tab]] ? "" : "aan");
    return kortRij(geen + items.map(i => { const v = waardeVan(i);
      return knop(v, voorbeeld(tab, v), i.label, me[VELD[tab]] === v ? "aan" : ""); }).join("") + naarShop, items.length + (geen ? 1 : 0));
  }
  async function kies(soort, waarde, msg){
    const me = mijn(), nieuw = Object.assign({}, me, { [VELD[soort]]: waarde });
    try {
      /* update 49: vleugels via een eigen functie, zodat set_profile (ook van oudere versies) ze nooit uitzet */
      if (soort === "vleugels") await online.rpc("set_vleugels", args({ p_vleugels: nieuw.vleugels || null }));
      else await online.rpc("set_profile", args({ p_avatar: nieuw.avatar || null, p_subtitle: nieuw.subtitle || null, p_frame: nieuw.frame || null, p_color: nieuw.color || null }));
      /* update 151: bij een andere avatar kiest de server vanzelf het hoogste niveau dat je ervan hebt */
      const niveau = soort !== "avatar" ? me.niveau || 1 : niveauVan(nieuw.avatar);
      zet(K.mij, { avatar: nieuw.avatar || null, subtitle: nieuw.subtitle || null, frame: nieuw.frame || null, color: nieuw.color || null, vleugels: nieuw.vleugels || null, niveau });
      anderen.delete(me.name.toLowerCase());
      if (VIEW === "profiel") teken(); else tekenShop();
      renderMenu();
      return true;
    } catch(e){ if (msg) msg.textContent = foutTekst(e, "Opslaan lukte niet."); return false; }
  }

  /* ---------- update 71: een net verdiende ondertitel meteen onder je naam zetten ----------
     In de pop-ups waar je een ondertitel verdient (titel van het Vestiarium, goud bij een prestatie, een mijlpaal,
     een nieuwe rang) staat een voorbeeld van je naamregel met de knop ‘Zet deze titel aan’ (Tom, 16 november 10:46).
     Daarna ‘✓ Deze titel staat aan’ met ‘Terugzetten’ (naar je vorige ondertitel). Avatar, lijst en kleur blijven zoals ze zijn. */
  function titelZet(titel){
    if (!titel || !online.enabled) return "";
    if (!p()) return `<div class="titelzet zonder"><p>Kies een spelersnaam om <b>${esc(titel)}</b> als ondertitel te gebruiken.</p></div>`;
    const al = mijn().subtitle === titel;
    return `<div class="titelzet" data-titel="${esc(titel)}"><span class="tz-naam"><b>${esc(p().name)}</b><span>${esc(titel)}</span></span>
      <span class="tz-actie">${al ? `<span class="tz-ok">✓ Deze titel staat aan</span>` : `<button class="btn line tz-knop" type="button">Zet deze titel aan</button>`}</span></div>`;
  }
  /* de server kent een titel van het Vestiarium pas als je voortgang er is; daarom nog een keer proberen */
  async function zetTitel(titel){
    for (let i = 0; i < 3; i++){
      if (await kies("titel", titel || "", null)) return true;
      online.syncSoon(); await new Promise(r => setTimeout(r, 1500));
    }
    return false;
  }
  function bindTitelZet(root){
    (root || document).querySelectorAll(".titelzet[data-titel]").forEach(el => {
      const titel = el.dataset.titel, actie = el.querySelector(".tz-actie");
      const knop = () => { actie.innerHTML = `<button class="btn line tz-knop" type="button">Zet deze titel aan</button>`; bind(); };
      const bind = () => { const b = actie.querySelector(".tz-knop"); if (!b) return;
        b.onclick = async () => {
          const vorige = mijn().subtitle || "";
          b.disabled = true; b.textContent = "Even geduld…";
          if (!(await zetTitel(titel))){ actie.innerHTML = `<span class="tz-fout">Dat lukte nu niet. Je vindt hem in Mijn profiel.</span>`; return; }
          actie.innerHTML = `<span class="tz-ok">✓ Deze titel staat aan</span>${vorige !== titel ? `<button class="linklike tz-terug" type="button">Terugzetten</button>` : ""}`;
          const t = actie.querySelector(".tz-terug");
          if (t) t.onclick = async () => { t.disabled = true; if (await zetTitel(vorige)) knop(); else t.disabled = false; };
        };
      };
      bind();
    });
  }

  /* ---------- Shop: kopen, per soort van goedkoop naar duur ---------- */
  async function renderShop(t){
    if (t) shopTab = t;
    const body = $("shopBody");
    if (!online.enabled){ body.innerHTML = `<p class="rankempty">De shop werkt alleen met de online ranglijst, en die is nog niet ingesteld voor deze versie.</p>`; return; }
    if (!p()){ zonderNaam(body, "Met een naam verdien je eikels en koop je in de shop een avatar, ondertitel, lijst of kleur."); $("shopSaldo").innerHTML = saldoHtml(null); return; }
    tekenShop();
    await haalAlles();
    tekenShop();
  }
  function tekenShop(){
    const body = $("shopBody"), w = wallet();
    $("shopSaldo").innerHTML = saldoHtml(w);
    if (beschikbaar === false){ body.innerHTML = `<p class="rankempty">De shop komt beschikbaar zodra de database van Vestigia is bijgewerkt.</p>`; return; }
    body.innerHTML = `
      <div class="dexfilters" id="shopTabs">${tabs().map(([k, l]) => `<button class="chipbtn" data-t="${k}" aria-pressed="${shopTab === k}">${l === "Avatar" ? "Avatars" : l === "Ondertitel" ? "Ondertitels" : l === "Lijst" ? "Lijsten" : l === "Vleugels" ? "Vleugels" : "Kleuren"}</button>`).join("")}</div>
      <div id="shopOpties" class="pfopties${shopTab === "titel" ? " pftitels" : ""}${shopTab === "vleugels" ? " vltab" : ""}">${w && winkel ? shopOpties() : `<p class="fine">Laden…</p>`}</div>
      <span class="msg" id="shopMsg" aria-live="polite"></span>`;
    $("shopTabs").querySelectorAll(".chipbtn").forEach(b => b.onclick = () => { shopTab = b.dataset.t; tekenShop(); });
    $("shopOpties").querySelectorAll("button.pfopt:not(.dicht)").forEach(b => b.onclick = () => koop(b));
  }
  /* update 39: te koop in groepen: gewoon, ‘Bijzonder’ (alleen ondertitels van 300 tot 1000) en ‘Prestige’ (vanaf 1000) */
  function koopGroepen(koopbaar){
    const kaart = i => knop(waardeVan(i), voorbeeld(shopTab, waardeVan(i)), i.label, "koop", i);
    const groep = i => i.price >= PRESTIGE ? 2 : shopTab === "titel" && i.price >= BIJZONDER ? 1 : 0;
    return [null, "Bijzonder", "Prestige"].map((kop, g) => { const rij = koopbaar.filter(i => groep(i) === g);
      return rij.length ? (kop ? `<h4 class="shopkop">${kop}</h4>` : "") + rij.map(kaart).join("") : ""; }).join("");
  }
  /* gratis (voor iedereen, kost geen eikels), te koop (goedkoop naar duur), dan wat je al hebt, dan wat je alleen kunt verdienen */
  function shopOpties(){
    const me = mijn(), own = bezit(), items = (winkel || []).filter(i => i.kind === shopTab && i.price > 0);
    const gratis = (winkel || []).filter(i => i.kind === shopTab && i.price === 0 && i.for_sale);
    const koopbaar = items.filter(i => i.for_sale && !own.has(i.item)), gekocht = items.filter(i => own.has(i.item));
    /* update 54: de standaardkeuze (groen, geen lijst, geen ondertitel) staat ook in de shop, zodat je na een aankoop
       terug kunt; hij bestaat niet als product, dus zonder data-item (koop() zet hem dan meteen in gebruik) */
    const standaard = shopTab === "avatar" ? "" : knop("", voorbeeld(shopTab, null), shopTab === "kleur" ? "Groen" : shopTab === "lijst" ? "Geen lijst" : shopTab === "vleugels" ? "Geen vleugels" : "Geen ondertitel", me[VELD[shopTab]] ? "gratis" : "aan");
    let html = (shopTab === "avatar" ? n2ShopRij() : "") + standaard + gratis.map(i => knop(waardeVan(i), voorbeeld(shopTab, waardeVan(i)), i.label, me[VELD[shopTab]] === waardeVan(i) ? "aan" : "gratis", i)).join("")
             + koopGroepen(koopbaar);
    if (!koopbaar.length) html = `<p class="fine pfnoot">Je hebt alles uit deze rij al.</p>` + html;
    /* verdiend (prijs 0, niet te koop): medaille- en dwaalgast-avatars, en sinds 15 november ook verdiende lijsten,
       kleuren en ondertitels (Dwaalgast, Dwaalgastjager, kerstlijst, Adventkampioen, rangen, prestatietitels).
       Eerst stonden alleen de avatars hier; de rest was alleen in Mijn profiel te kiezen. */
    const verdiend = (winkel || []).filter(i => i.kind === shopTab && !i.for_sale && i.price === 0 && own.has(i.item));
    /* update 76: bij avatars krijgen de medaille-avatars een eigen kop (verdiend + nog te verdienen, met de stand),
       de overige verdiende avatars (dwaalgasten, kerstavondcadeau) staan onder ‘In bezit’ */
    const isMed = i => i.kind === "avatar" && MEDALS.some(m => m.id === i.item.slice(7));
    const verdiendRij = shopTab === "avatar" ? verdiend.filter(i => !isMed(i)) : verdiend;
    const losTitels = shopTab === "titel" ? (() => { const inW = new Set((winkel || []).map(i => i.item));
      return [...own].filter(x => x.startsWith("titel:") && !inW.has(x)).map(x => x.slice(6)).sort((a, b) => a.localeCompare(b, "nl")); })() : [];
    /* 23 december: alles wat je hebt, gekocht of verdiend, staat samen onder ‘In bezit’ */
    if (gekocht.length || verdiendRij.length || losTitels.length) html += `<h4 class="shopkop">In bezit</h4>`;
    html += [...gekocht, ...verdiendRij].map(i => knop(waardeVan(i), voorbeeld(shopTab, waardeVan(i)), i.label, me[VELD[shopTab]] === waardeVan(i) ? "aan" : "heb", i)).join("");
    html += losTitels.map(t => knop(t, "", t, me.subtitle === t ? "aan" : "heb")).join("");
    if (shopTab === "avatar"){
      const medHeb = verdiend.filter(isMed);
      const medailles = (winkel || []).filter(i => i.kind === "avatar" && !i.for_sale && !own.has(i.item) && isMed(i));   // alleen echte medaille-avatars: dwaalgasten, het kerstavondcadeau en de nachtegaal (124) blijven een verrassing   // dwaalgasten en het kerstavondcadeau blijven een verrassing
      html += `<h4 class="shopkop">Medaille-avatars · ${medHeb.length} van ${MEDALS.length}</h4>`
            + `<p class="fine pfnoot shopnoot">Medaille-avatars koop je niet: je krijgt ze als je een van de ${telwoord(MEDALS.length)} meest zeldzame soorten determineert.</p>`
            + medHeb.map(i => knop(waardeVan(i), voorbeeld(shopTab, waardeVan(i)), i.label, me[VELD[shopTab]] === waardeVan(i) ? "aan" : "verdiend", i)).join("")
            + medailles.map(i => knop(waardeVan(i), `<span class="pfgeheim">?</span>`, "Medaille-avatar", "dicht", i)).join("");
    }
    if (shopTab === "titel"){
      const heb = [...own].filter(x => x.startsWith("titel:")).map(x => x.slice(6)), pr = lees(K.prest) || [];
      const verdien = [...Object.entries(TITLES).map(([g, t]) => [t, `alle ${GROUPS[g].toLowerCase()} in je ${NAAM.vestiarium}`]), [TITLE_ALL, `alle soorten in je ${NAAM.vestiarium}`],
                       ...pr.map(r => [r.goud_titel, `goud bij ‘${r.label}’`]),
                       ...(lees(K.mijl) || []).filter(m => m.titel).map(m => [m.titel, `${eenmaligHeet() ? "prestatie" : "mijlpaal"} ‘${m.label}’`]), ...Levels.teVerdienen(heb)].filter(([t]) => !heb.includes(t));
      if (verdien.length) html += `<h4 class="shopkop">Nog te verdienen</h4>`;
      html += verdien.map(([t, hoe]) => `<div class="pfopt dicht"><span class="pl">${esc(t)}</span><span class="ps">${esc(hoe)}</span></div>`).join("");
    }
    return html;
  }
  /* Update 39: tik op iets wat je nog niet hebt = groot voorbeeld in het midden (de shop vervaagt erachter), met
     de prijs en een koopknop, of hoeveel eikels je nog nodig hebt. Bij een ondertitel zie je je naamregel zoals in de
     ranglijst. Iets wat je al hebt of wat gratis is, zet je nog steeds met één tik in gebruik. */
  const OMSCHRIJVING = {
    "kleur:smaragd": "Diepgroen met geslepen facetten. Af en toe glanst er licht over de steen.",
    "kleur:robijn": "Diep rood met geslepen facetten. Af en toe glanst er licht over de steen.",
    "kleur:diamant": "IJzig helder, met een vleugje regenboog in de facetten. Af en toe glanst er licht over de steen.",
    "avatar:wolf": "Met gouden ogen en gouden randen langs de oren.",
    "avatar:zeearend": "Recht van voren, met een gouden snavel en gouden ogen.",
    "avatar:edelhert": "Met een gouden gewei met kroon en manen in zijn nek.",
    /* update 49 */
    "vleugels:kerkuil": "Zacht goudbruin met fijne stippen. Een kerkuil vliegt geluidloos: twee trage slagen, lang zweven, en soms dwarrelt er een donsveertje weg.",
    "vleugels:ijsvogel": "Zwartbruine slagpennen en felblauwe veren die tijdens de slag van turquoise naar kobalt verkleuren. Snelle slagen, en soms vallen er waterdruppels af.",
    "vleugels:zeearend": "De grootste vleugels van ons land, met vingers die bij elke slag los bewegen. Twee diepe, trage slagen en dan zweven."
  };
  const SOORTNAAM = { avatar: "avatar", titel: "ondertitel", lijst: "lijst", kleur: "kleur", vleugels: "vleugels" };
  let popItem = null, popTerug = null;
  async function koop(b){
    const item = b.dataset.item, prijs = +b.dataset.prijs || 0;
    if (b.dataset.n2) return n2Open(b.dataset.n2, b);                                                  // update 151
    if (prijs === 0 || bezit().has(item)) return kies(shopTab, b.dataset.v || null, $("shopMsg"));     // gratis of al in bezit: meteen gebruiken
    popOpen(b);
  }
  function popOpen(b){
    const i = (winkel || []).find(x => x.item === b.dataset.item); if (!i) return;
    const me = mijn(), w = wallet() || { saldo: 0 }, v = waardeVan(i), soort = i.kind;
    popItem = { i, v, soort }; popTerug = b;
    const pres = i.price >= PRESTIGE, bijz = soort === "titel" && i.price >= BIJZONDER && !pres;
    $("shopPop").classList.toggle("prestige", pres);
    $("shopPop").classList.toggle("titel", soort === "titel");
    $("shopPopSoort").textContent = `${pres ? "Prestige · " : bijz ? "Bijzonder · " : ""}${SOORTNAAM[soort]}`;
    $("shopPopH").textContent = i.label;
    const kleurNaam = (KLEUREN[me.color] || KLEUREN.groen).naam;
    $("shopPopTekst").textContent = OMSCHRIJVING[i.item] ? OMSCHRIJVING[i.item] + (soort === "avatar" ? ` Zo ziet hij eruit met jouw achtergrondkleur (${kleurNaam}).` : "")
      : soort === "avatar" ? `Zo ziet hij eruit met jouw achtergrondkleur (${kleurNaam}).`
      : soort === "kleur" ? "Zo ziet je avatar eruit met deze achtergrondkleur." : soort === "lijst" ? "Zo ziet je avatar eruit met deze lijst."
      : soort === "vleugels" ? "Zo ziet je avatar eruit met deze vleugels."
      : "Zo staat hij onder je naam in de ranglijst, je league en je profielkaart:";
    $("shopPopBeeld").innerHTML = soort === "titel"
      ? `<div class="shoppop-rij">${avatarSVG(me, "avatar")}<div><b>${esc(me.name || "")}</b><span>${esc(i.label)}</span></div></div>`
      : metKrans(Object.assign({}, me, { [VELD[soort]]: v }), "avatar shopgroot", "groot");
    $("shopPopPrijs").innerHTML = `${EIKEL} ${prijsTekst(i.price)}`;
    const tekort = i.price - (w.saldo || 0), knop = $("shopPopKoop");
    $("shopPopMsg").textContent = tekort > 0 ? `Je hebt nog ${prijsTekst(tekort)} eikels nodig.` : "";
    $("shopPopMsg").classList.toggle("tekort", tekort > 0);
    knop.disabled = tekort > 0;
    knop.textContent = tekort > 0 ? "Nog niet genoeg eikels" : `Kopen voor ${prijsTekst(i.price)}`;
    $("shopPop").hidden = false;
    (tekort > 0 ? $("shopPopSluit") : knop).focus({ preventScroll: true });
  }
  function popSluit(){
    $("shopPop").hidden = true; popItem = null;
    if (popTerug && popTerug.isConnected) popTerug.focus({ preventScroll: true }); popTerug = null;
  }
  async function popKoop(){
    if (!popItem) return;
    const { i, v, soort } = popItem, knop = $("shopPopKoop"), msg = $("shopPopMsg");
    knop.disabled = true; msg.classList.remove("tekort"); msg.textContent = "Even geduld…";
    try { await online.rpc("buy_item", args({ p_item: i.item })); await haalAlles(); }
    catch(e){ knop.disabled = false; msg.textContent = foutTekst(e, "Kopen lukte niet."); return; }
    popSluit();
    if (await kies(soort, v || null, $("shopMsg"))) { const m = $("shopMsg"); if (m) m.textContent = "Gekocht en in gebruik. Wisselen doe je in Mijn profiel."; }
  }
  if ($("shopPop")){
    $("shopPopKoop").addEventListener("click", popKoop);
    $("shopPopSluit").addEventListener("click", popSluit);
    $("shopPop").addEventListener("click", e => { if (e.target === $("shopPop")) popSluit(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("shopPop").hidden) popSluit(); });
  }

  /* ---------- update 151: avatar-upgrades, niveau 2 ‘in topvorm’ ----------
     Per avatar telt de server de dagcasussen die je ermee op speelt (vanaf de lancering). Bij 20 kun je hem upgraden
     voor 750 eikels (prestige-avatars 1.500). Tot je hem koopt, blijft niveau 2 verhuld; bij de aankoop volgt het
     onthulmoment. Terug naar niveau 1 kan altijd, in Mijn profiel. Alles wat telt of kost, rekent de server uit
     (avatar_niveaus, koop_avatar_niveau, set_avatar_niveau; supabase 081).
     Heb je niveau 2, dan loopt de teller naar niveau 3 (rij 313, supabase 126). Dat niveau is nog niet te koop: alleen tonen.
     Geeft de database geen n3 terug (oudere versie, of uitgezet), dan staat er niets. */
  let niv = null;              // { actief, nodig, niveau, avatars: { id: { dagen, prijs, heb } } }; null = onbekend of nog niet in de database
  async function haalNiveaus(){
    try { niv = await online.rpc("avatar_niveaus", args()); } catch(e){ niv = null; }
    /* voor de lanceerpop-up (js/nieuw.js): onthoud dat de upgrades er zijn, en sinds wanneer dit apparaat dat weet */
    try { if (niv && niv.actief){ localStorage.setItem("vestigia:n2:actief", "1"); if (!localStorage.getItem("vestigia:n2:sinds")) localStorage.setItem("vestigia:n2:sinds", String(Date.now())); } } catch(e){}
    return niv;
  }
  const n2Aan = () => !!(niv && niv.actief && niv.avatars && typeof AVATARS_N2 !== "undefined");
  const n2Van = a => n2Aan() && a && heeftN2(a) ? niv.avatars[a] || null : null;
  const n2Klaar = s => s.dagen >= niv.nodig;
  const avNaam = a => { const i = (winkel || []).find(x => x.item === "avatar:" + a); if (i) return i.label; const n = String(a).replace(/^dg-/, "").replace(/-/g, " "); return n.charAt(0).toUpperCase() + n.slice(1); };
  const lidwoord = a => `de ${avNaam(a).toLowerCase()}`;
  const n2Balk = s => `<span class="n2balk" aria-hidden="true"><i style="width:${Math.min(100, Math.round(100 * s.dagen / niv.nodig))}%"></i></span>`;
  const n3Van = s => niv && niv.n3 && s && s.heb && s.n3_dagen != null ? { dagen: Math.min(s.n3_dagen, niv.n3.nodig), nodig: niv.n3.nodig, level: niv.n3.level, jouw: niv.n3.jouw } : null;
  const n3Balk = d => `<span class="n2balk" aria-hidden="true"><i style="width:${Math.round(100 * d.dagen / d.nodig)}%"></i></span>`;
  /* Mijn profiel: wat je al hebt voor niveau 3, zonder prijs of datum */
  function n3Blok(a, s){
    const d = n3Van(s); if (!d) return "";
    const vol = d.dagen >= d.nodig, lvl = d.jouw != null && d.jouw >= d.level;
    return `<div class="n3blok"><b>Op weg naar niveau 3</b>
      <span>${vol ? "✓ " : ""}${d.dagen} van ${d.nodig} dagcasussen met ${esc(lidwoord(a))}</span>${n3Balk(d)}
      <span>${lvl ? `✓ Level ${d.level} gehaald` : `Level ${d.level} nodig${d.jouw != null ? `, je bent nu level ${d.jouw}` : ""}`}</span>
      <span class="n3noot">${vol && lvl ? "Je bent er klaar voor. Niveau 3 is nog in de maak." : "Niveau 3 is nog in de maak, maar je dagcasussen tellen nu al mee."}</span></div>`;
  }
  const n2Teller = s => `${Math.min(s.dagen, niv.nodig)} van ${niv.nodig} dagcasussen`;
  const n2Beeld = (a, cls, open) => metKrans(Object.assign({}, mijn(), { avatar: a, vleugels: null }, open ? { niveau: 2 } : { niveau: 1, silhouet: true }), cls, "klein", "mid");
  /* shop, tab Avatars: bovenaan je upgrades; je huidige avatar eerst, dan wat je kunt kopen, dan wie het verst is */
  function n2ShopRij(){
    if (!n2Aan()) return "";
    /* alleen je huidige avatar en avatars waarmee je al dagcasussen speelde of die je al hebt; anders wordt de rij te lang */
    const me = mijn(), ids = Object.keys(niv.avatars).filter(a => heeftN2(a) && (a === me.avatar || niv.avatars[a].dagen > 0 || niv.avatars[a].heb));
    if (!ids.length) return "";
    const rang = a => { const s = niv.avatars[a]; return (a === me.avatar ? 0 : 1e4) + (s.heb ? 5e3 : n2Klaar(s) ? 0 : 1e3 - s.dagen); };
    ids.sort((a, b) => rang(a) - rang(b) || avNaam(a).localeCompare(avNaam(b), "nl"));
    return `<h4 class="shopkop">Upgrades · niveau 2</h4>
      <p class="fine pfnoot shopnoot">Speel ${niv.nodig} dagcasussen met een avatar, dan kun je hem upgraden naar niveau 2: je dier in topvorm. Hoe hij eruitziet, blijft een verrassing tot je hem koopt. Hier staan je huidige avatar en de avatars waarmee je al speelde.</p>`
      + ids.map(a => { const s = niv.avatars[a], d3 = n3Van(s), aan = s.heb && a === me.avatar && me.niveau === 2;
          return `<button class="pfopt n2opt${aan ? " aan" : ""}${s.prijs >= PRESTIGE ? " prestige" : ""}${!s.heb && n2Klaar(s) ? " n2klaar" : ""}" data-n2="${esc(a)}" type="button">
            ${n2Beeld(a, "avatar mid", s.heb)}<span class="pl">${esc(avNaam(a))}</span>
            <span class="ps">${aan ? "in gebruik" : s.heb ? "in bezit" : n2Klaar(s) ? `${EIKEL} ${prijsTekst(s.prijs)}` : n2Teller(s)}</span>${!s.heb && !n2Klaar(s) ? n2Balk(s) : ""}${d3 ? `<span class="ps n3ps">${d3.dagen} van ${d3.nodig} naar niveau 3</span>${n3Balk(d3)}` : ""}</button>`; }).join("")
      + `<h4 class="shopkop">Avatars</h4>`;
  }
  /* Mijn profiel, tab Avatar: het niveau van de avatar die je nu draagt */
  function n2ProfielBlok(){
    const me = mijn(), s = n2Van(me.avatar);
    if (!s) return "";
    if (s.heb) return `<div class="n2blok heb"><span class="n2kop">Niveau van ${esc(lidwoord(me.avatar))}</span>
      <div class="n2kies" role="group" aria-label="Niveau">${[1, 2].map(n => `<button class="n2niv" type="button" data-niv="${n}" aria-pressed="${(me.niveau || 1) === n}">${metKrans(Object.assign({}, me, { niveau: n, vleugels: null }), "avatar mid", "klein", "mid")}<span>Niveau ${n}</span></button>`).join("")}</div>
      <span class="msg" id="pfN2Msg"></span>${n3Blok(me.avatar, s)}</div>`;
    const klaar = n2Klaar(s);
    return `<div class="n2blok"><div class="n2pijl">${metKrans(Object.assign({}, me, { vleugels: null }), "avatar mid", "klein", "mid")}<span aria-hidden="true">→</span>${n2Beeld(me.avatar, "avatar mid", false)}</div>
      <div class="n2tekst"><b>Niveau 2 van ${esc(lidwoord(me.avatar))}</b>
        <span>${klaar ? `Je kunt hem upgraden voor ${EIKEL} ${prijsTekst(s.prijs)}.` : `${n2Teller(s)} met deze avatar.`}</span>${klaar ? "" : n2Balk(s)}
        <button class="btn${klaar ? "" : " line"} klein" id="pfN2Open" type="button">${klaar ? "Bekijk de upgrade" : "Hoe werkt het?"}</button></div></div>`;
  }
  function n2ProfielBind(){
    const me = mijn();
    if ($("pfN2Open")) $("pfN2Open").onclick = () => n2Open(me.avatar, $("pfN2Open"));
    document.querySelectorAll("#profielBody .n2niv").forEach(b => b.onclick = () => zetNiveau(+b.dataset.niv, $("pfN2Msg")));
  }
  async function zetNiveau(n, msg){
    const me = mijn(); if ((me.niveau || 1) === n) return;
    try { await online.rpc("set_avatar_niveau", args({ p_niveau: n })); }
    catch(e){ if (msg) msg.textContent = foutTekst(e, "Wisselen lukte niet."); return; }
    zet(K.mij, Object.assign({}, lees(K.mij) || {}, { niveau: n }));
    anderen.delete(me.name.toLowerCase());
    if (VIEW === "profiel") teken(); else tekenShop();
    renderMenu();
  }
  /* de pop-up: eerst uitleg en kopen, na de aankoop het onthulmoment */
  let n2Item = null, n2Terug = null;
  function n2Open(a, terug){
    const s = n2Van(a); if (!s) return;
    if (s.heb){ const me = mijn(); return a === me.avatar ? zetNiveau(2, $("shopMsg")) : kies("avatar", a, $("shopMsg")); }   // al in bezit: dragen
    n2Item = a; n2Terug = terug;
    const w = wallet() || { saldo: 0 }, klaar = n2Klaar(s), tekort = s.prijs - (w.saldo || 0);
    const pop = $("n2Pop"); pop.classList.remove("onthul", "n2bezig", "n2klaar"); pop.classList.toggle("prestige", s.prijs >= PRESTIGE);
    $("n2PopSoort").textContent = "Upgrade · niveau 2";
    $("n2PopBeeld").innerHTML = `<div class="n2pijl groot">${metKrans(Object.assign({}, mijn(), { avatar: a, niveau: 1, vleugels: null }), "avatar n2mid", "klein", "mid")}<span aria-hidden="true">→</span>${n2Beeld(a, "avatar n2mid", false)}</div>`;
    $("n2PopH").textContent = `${avNaam(a)} in topvorm`;
    $("n2PopTekst").textContent = klaar
      ? `Je hebt ${niv.nodig} dagcasussen met ${lidwoord(a)} gespeeld. Upgrade hem naar niveau 2. Terug naar niveau 1 kan altijd.`
      : `Speel ${niv.nodig} dagcasussen met ${lidwoord(a)} als avatar, dan kun je hem upgraden naar niveau 2. Elke dag dat je de dagcasus speelt, telt één keer.`;
    $("n2PopStand").innerHTML = `<span>${n2Teller(s)}</span>${n2Balk(s)}`;
    $("n2PopStand").hidden = false;
    $("n2PopPrijs").innerHTML = `${EIKEL} ${prijsTekst(s.prijs)}`; $("n2PopPrijs").hidden = false;
    const knop = $("n2PopKoop"), msg = $("n2PopMsg");
    knop.hidden = false; knop.disabled = !klaar || tekort > 0;
    knop.textContent = !klaar ? `Nog ${niv.nodig - s.dagen} ${niv.nodig - s.dagen === 1 ? "dagcasus" : "dagcasussen"}` : tekort > 0 ? "Nog niet genoeg eikels" : `Upgraden voor ${prijsTekst(s.prijs)}`;
    msg.textContent = klaar && tekort > 0 ? `Je hebt nog ${prijsTekst(tekort)} eikels nodig.` : ""; msg.classList.toggle("tekort", klaar && tekort > 0);
    $("n2PopDraag").hidden = true; $("n2PopSluit").textContent = "Sluiten";
    pop.hidden = false;
    (knop.disabled ? $("n2PopSluit") : knop).focus({ preventScroll: true });
  }
  function n2Sluit(){
    n2Klok.forEach(clearTimeout); n2Klok = [];
    $("n2Pop").hidden = true; $("n2Pop").classList.remove("n2bezig", "n2klaar"); n2Item = null;
    if (n2Terug && n2Terug.isConnected) n2Terug.focus({ preventScroll: true }); n2Terug = null;
    if (VIEW === "profiel") teken(); else if (VIEW === "shop") tekenShop();
  }
  async function n2Koop(){
    const a = n2Item; if (!a) return;
    const knop = $("n2PopKoop"), msg = $("n2PopMsg");
    knop.disabled = true; msg.classList.remove("tekort"); msg.textContent = "Even geduld…";
    try { await online.rpc("koop_avatar_niveau", args({ p_avatar: a })); }
    catch(e){ knop.disabled = false; msg.textContent = foutTekst(e, "Upgraden lukte niet."); return; }
    await haalAlles();
    n2Onthul(a);
  }
  /* het onthulmoment (update 177, vorm A ‘kaart omdraaien’; opbouw 3,3 s): je avatar ligt als verhulde kaart klaar, gloeit steeds feller
     op, draait om en toont het dier in topvorm met een lichtflits, stralen en eikeltjes. Duurt ±4,5 s; een tik op de kaart
     (of Enter/spatie) slaat het over. Met ‘minder beweging’ verschijnt de voorkant meteen, zonder draaien. Geen Vesti. */
  let n2Klok = [];
  function n2KlaarZet(){
    n2Klok.forEach(clearTimeout); n2Klok = [];
    const pop = $("n2Pop"); if (!pop.classList.contains("onthul")) return;
    pop.classList.add("n2klaar"); pop.classList.remove("n2bezig");
    const k = $("n2Kaart"); if (k){ k.removeAttribute("role"); k.removeAttribute("tabindex"); k.removeAttribute("aria-label"); }
  }
  function n2Onthul(a){
    const me = mijn(), draagt = me.avatar === a, pop = $("n2Pop");
    const rustig = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    pop.classList.remove("n2klaar"); pop.classList.add("onthul", "n2bezig");
    $("n2PopSoort").textContent = "Niveau 2 ontgrendeld";
    const eikels = Array.from({ length: 12 }, (_, i) => `<span style="--h:${i * 30 + (i % 2 ? 9 : -6)}deg; --r:${i % 3 === 0 ? 140 : i % 3 === 1 ? 118 : 162}px; --d:${(i % 4) * 40}ms">${EIKEL}</span>`).join("");
    $("n2PopBeeld").innerHTML = `<div class="n2onthul" id="n2Kaart" role="button" tabindex="0" aria-label="Overslaan">
      <span class="n2stralen" aria-hidden="true"></span>
      <div class="n2kaart"><div class="n2zijde n2achter">${n2Beeld(a, "avatar shopgroot", false)}<span class="n2glans" aria-hidden="true"></span></div>
        <div class="n2zijde n2voor">${n2Beeld(a, "avatar shopgroot", true)}</div></div>
      <span class="n2flits" aria-hidden="true"></span><span class="n2eikels" aria-hidden="true">${eikels}</span></div>
      <div class="n2spanning" aria-hidden="true"><b>Je ${esc(avNaam(a).toLowerCase())} maakt zich klaar…</b><span class="n2balk"><i></i></span><span class="n2overslaan">Tik om over te slaan</span></div>`;
    $("n2PopH").textContent = `${avNaam(a)} in topvorm`;
    $("n2PopTekst").textContent = draagt ? "Je draagt je niveau 2 avatar meteen. Iedereen ziet hem zo in de ranglijst, je league en op je profielkaart. Terug naar niveau 1 kan altijd in Mijn profiel."
                                         : "Je hebt je niveau 2 avatar nu in bezit. Kies hem als avatar om hem in topvorm te dragen; terug naar niveau 1 kan altijd in Mijn profiel.";
    $("n2PopStand").hidden = true; $("n2PopPrijs").hidden = true; $("n2PopMsg").textContent = "";
    $("n2PopKoop").hidden = true;
    $("n2PopDraag").hidden = draagt; $("n2PopSluit").textContent = draagt ? "Mooi!" : "Later";
    const kaart = $("n2Kaart");
    kaart.onclick = n2KlaarZet;
    kaart.onkeydown = e => { if (e.key === "Enter" || e.key === " "){ e.preventDefault(); n2KlaarZet(); } };
    n2Klok.forEach(clearTimeout); n2Klok = [];
    if (rustig) n2KlaarZet();
    else {
      /* Android: even trillen op het moment dat de kaart omdraait (iPhone kent geen trillen in de browser) */
      n2Klok.push(setTimeout(() => { try { navigator.vibrate && navigator.vibrate([18, 40, 30]); } catch(e){} }, 3650));
      n2Klok.push(setTimeout(n2KlaarZet, 4800));
    }
    kaart.focus({ preventScroll: true });
    n2Klok.push(setTimeout(() => { if (pop.hidden) return; ($("n2PopDraag").hidden ? $("n2PopSluit") : $("n2PopDraag")).focus({ preventScroll: true }); }, rustig ? 0 : 4800));
  }
  /* voorbeeld zonder te kopen: ?onthul=demo (je eigen avatar), &avatar=walrus, &prestige=1 */
  function demoOnthul(){
    const m = /[?&]onthul=demo/.exec(location.search); if (!m) return;
    const q = new URLSearchParams(location.search), a = q.get("avatar") || mijn().avatar || "das";
    const pop = $("n2Pop"); n2Item = a; pop.classList.toggle("prestige", q.get("prestige") === "1");
    setTimeout(() => { document.querySelectorAll(".overlay:not(#n2Pop)").forEach(o => o.hidden = true); pop.hidden = false; n2Onthul(a); }, 3500);
  }
  if ($("n2Pop")){
    $("n2PopKoop").addEventListener("click", n2Koop);
    $("n2PopSluit").addEventListener("click", n2Sluit);
    $("n2PopDraag").addEventListener("click", async () => { const a = n2Item; if (a && await kies("avatar", a, $("n2PopMsg"))) n2Sluit(); });
    $("n2Pop").addEventListener("click", e => { if (e.target === $("n2Pop")) ($("n2Pop").classList.contains("n2bezig") ? n2KlaarZet() : n2Sluit()); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("n2Pop").hidden) ($("n2Pop").classList.contains("n2bezig") ? n2KlaarZet() : n2Sluit()); });
  }
  /* eikels per niveau [brons, zilver, goud] van een prestatie, of null zolang supabase-003 er nog niet is */
  function beloning(id){ const r = (lees(K.beloning) || []).find(x => x.id === id); return r ? [r.brons, r.zilver, r.goud] : null; }
  /* categorie per prestatie: uit de database (prestatie_meta), anders deze vaste indeling */
  const CAT_VAST = { eenkeer:"Determineren", expert1:"Determineren", tweeling:"Determineren", dagen:"Determineren",
                     reeks:"Volhouden", maanden:"Volhouden", veldwerker:"Volhouden",
                     duel6:"Minigames", raadsel1:"Minigames", spelersduel:"Minigames", uitnodiging:"Samen",
                     duelgespeeld:"Minigames", duelperfect:"Minigames", duelspelers:"Minigames" };     // update 16
  const CAT_VOLG = ["Determineren", "Specialist", "Volhouden", "Minigames", "Samen", "Overig"];
  const CAT_NIEUW = { Volharding: "Volhouden", Minispellen: "Minigames" };     // oude namen uit de database (vóór supabase-014)
  const categorie = id => { const r = (lees(K.beloning) || []).find(x => x.id === id);
    return (r && r.categorie && (CAT_NIEUW[r.categorie] || r.categorie)) || CAT_VAST[id] || (id.startsWith("spec_") ? "Specialist" : "Overig"); };
  function prestatieRij(r){
    const doel = r.niveau >= 3 ? r.goud : [r.brons, r.zilver, r.goud][r.niveau], frac = Math.min(1, r.waarde / doel);
    return `<div class="pr n${r.niveau}"><span class="prniv" aria-label="${NIV[r.niveau] || "nog niet behaald"}">${r.niveau ? NIV[r.niveau][0].toUpperCase() : ""}</span>
      <span class="prtxt"><b>${esc(r.label)}</b><span>${r.niveau >= 3 ? `goud behaald · ondertitel ${esc(r.goud_titel)}` : `${r.waarde} van ${doel} voor ${NIV[r.niveau + 1]}${beloning(r.id) ? ` · <span class="preik">${EIKEL} +${beloning(r.id)[r.niveau]}</span>` : ""}`}</span>
      <span class="tb"><i style="width:${Math.round(100 * frac)}%"></i></span></span></div>`;
  }
  /* update 123 (Tom, 27 november): per categorie eerst wat je het dichtst bij je volgende stap hebt, goud (of een
     behaalde mijlpaal) onderaan. Bij gelijke voortgang blijft de vaste volgorde staan. */
  const prFrac = r => { const doel = [r.brons, r.zilver, r.goud][Math.min(r.niveau, 2)]; return doel > 0 ? Math.min(1, r.waarde / doel) : 0; };
  const opVoortgang = (lijst, klaar, frac) => lijst.map((r, i) => ({ r, i, k: klaar(r) ? 1 : 0, f: klaar(r) ? 0 : frac(r) }))
    .sort((a, b) => a.k - b.k || b.f - a.f || a.i - b.i).map(x => x.r);
  /* rij 190: doelen die in jouw organisatie niet te halen zijn, zie je niet. Wat je al behaalde, blijft altijd staan */
  const haalbaar = id => orgAan("duels") && Org.openbaar() || !(/^(spelersduel|duelgespeeld|duelperfect|duelspelers|duelreeks|duelwinst|revanche)/.test(id) && !orgAan("duels") || /^(podium|winst|maandwinst)/.test(id) && !Org.openbaar());
  function prestatieLijst(){
    const pr = (lees(K.prest) || []).filter(r => r.niveau > 0 || haalbaar(r.id));
    if (!pr.length) return `<p class="fine">Nog geen prestaties geladen.</p>`;
    const groep = {};
    for (const r of pr) (groep[categorie(r.id)] = groep[categorie(r.id)] || []).push(r);
    return Object.keys(groep).sort((a, b) => (CAT_VOLG.indexOf(a) + 1 || 99) - (CAT_VOLG.indexOf(b) + 1 || 99)).map(c => {
      const rij = opVoortgang(groep[c], r => r.niveau >= 3, prFrac), goud = rij.filter(r => r.niveau >= 3).length;
      return `<div class="prcat"><h4>${esc(c)}<span>${goud} van ${rij.length} op goud</span></h4>${rij.map(prestatieRij).join("")}</div>`;
    }).join("");
  }
  /* update 54: Prestaties en Mijlpalen in Mijn profiel zijn inklapbaar met een pijltje, standaard dicht (Tom, 15 november).
     Open of dicht blijft bewaard zolang de app open is, ook als het profiel opnieuw getekend wordt (bijv. na een kleurkeuze). */
  const klapOpen = {};
  const klapSec = (k, id, kop, cls, inhoud) => `<section class="pfsec ${cls}" aria-labelledby="${id}"><details class="pfklap" data-k="${k}"${klapOpen[k] ? " open" : ""}>
      <summary><h3 id="${id}">${kop}</h3></summary><div class="pfklapin">${inhoud}</div></details></section>`;
  /* mijlpalen: één keer te halen, geen brons/zilver/goud; als lintje */
  const LINT = on => `<svg class="mplint" viewBox="0 0 32 40" aria-hidden="true"><path d="M9 22L5 38l6-3 4 5 3-14Z" fill="${on ? "#4b7a5e" : "#d3d8cd"}"/><path d="M23 22l4 16-6-3-4 5-3-14Z" fill="${on ? "#2e5a40" : "#e3e3da"}"/>
    <circle cx="16" cy="15" r="12" fill="${on ? "#a3341f" : "none"}" stroke="${on ? "#7a2414" : "#b9c0b1"}" stroke-width="1.6" ${on ? "" : 'stroke-dasharray="2.5 2.5"'}/>
    ${on ? `<path d="M10.5 15.5l3.6 3.4 7.4-7.6" fill="none" stroke="#fbf4e2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</svg>`;
  function mijlpalenHtml(klap){
    const ms = (lees(K.mijl) || []).filter(m => m.behaald || haalbaar(m.id));
    if (!ms.length) return "";
    const n = ms.filter(m => m.behaald).length, kop = `Mijlpalen <small>${n} van ${ms.length}</small>`;
    const inhoud = `<p class="fine">Eenmalige doelen voor de lange adem. Een behaalde mijlpaal blijft altijd van jou. Weken in de ranglijst tellen zodra de week voorbij is.</p>
      <div class="mplist">${opVoortgang(ms, m => m.behaald, m => m.drempel > 0 ? Math.min(1, m.waarde / m.drempel) : 0).map(m => `<div class="mp${m.behaald ? " on" : ""}">${LINT(m.behaald)}
        <span class="mptxt"><b>${esc(m.label)}</b><span>${esc(m.uitleg)}</span>
        <span class="mpst">${m.behaald ? "behaald" : `${m.waarde} van ${m.drempel}`}${m.eikels ? ` · ${EIKEL} ${m.behaald ? "" : "+"}${m.eikels}` : ""}${m.titel ? ` · ondertitel ${esc(m.titel)}` : ""}</span>
        ${m.behaald ? "" : `<span class="tb"><i style="width:${Math.round(100 * Math.min(1, m.waarde / m.drempel))}%"></i></span>`}</span></div>`).join("")}</div>`;
    return klap ? klapSec("mijl", "pfMpH", kop, "mpsec", inhoud) : `<section class="pfsec mpsec" aria-labelledby="pfMpH"><h3 id="pfMpH">${kop}</h3>
      ${inhoud}</section>`;
  }
  /* prestaties ook in het Vestiarium */
  function inVestiarium(){
    const sec = $("dexPrest"); if (!sec) return;
    const pr = p() ? lees(K.prest) : null;
    sec.hidden = !(pr && pr.length);
    if (!sec.hidden) $("dexPrestList").innerHTML = prestatieLijst();
    if (!sec.hidden && $("dexMijlList")) $("dexMijlList").innerHTML = mijlpalenHtml();
  }

  /* update 25: rij voor een mijlpaal in een andere pop-up, en de eikels uit die pop-up naar het saldo laten vliegen.
     Eerst het saldo opnieuw ophalen; het getal bovenin gaat even terug en telt dan mee terwijl de eikels landen. */
  const mijlRij = m => eikRij(LINT(true).replace('class="mplint"', 'class="mplint" width="30" height="38"'), m.label, mijlSub(m), m.eikels || 0);
  async function vliegUit(body){
    const rijen = [...body.querySelectorAll("[data-eik]")], tot = rijen.reduce((a, r) => a + (+r.dataset.eik || 0), 0);
    if (!tot || !p()) return;
    vliegt = true;
    try {
      const w = await haalWallet().catch(() => wallet());
      if (w) kopSaldo(Math.max(0, w.saldo - tot));
      await wachtMs(rustigNu() ? 0 : 750);
      for (const r of rijen){
        if ($("wachtPop").hidden) break;
        await vliegNaarKop(r.querySelector(".beleik") || r.querySelector("svg"), +r.dataset.eik, true);
      }
    } finally { vliegt = false; saldoInKop(); renderMenu(); }
  }

  /* bij het opstarten: saldo en profiel ophalen (stil als het niet lukt) */
  function start(){ saldoInKop(); codeTip(); wachtrijPrestaties(); if (p()) startBelofte = haalAlles().then(() => { codeTip(); inVestiarium(); }); demoMomenten(); demoOnthul(); }
  /* voorbeeld van de pop-up (update 32): ?prestatie=demo (één prestatie) of ?prestatie=demo2 (meerdere doelen) */
  function demoMomenten(){
    const m = /[?&]prestatie=(demo2?)/.exec(location.search); if (!m) return;
    const oud = [{ id: "reeks", niveau: 0 }, { id: "spec_L", niveau: 0 }];
    const nu = [{ id: "reeks", label: "Dagen op rij gespeeld", brons: 7, zilver: 30, goud: 100, niveau: 1, goud_titel: null },
                { id: "spec_L", label: "Libellenspecialist: libellen in één keer goed", brons: 1, zilver: 3, goud: 5, niveau: m[1] === "demo2" ? 2 : 0, goud_titel: null }];
    const nuM = m[1] === "demo2" ? [{ id: "duelreeks_5", label: "Onverslagen", drempel: 5, eikels: 50, titel: "Onverslagen", behaald: true }] : [];
    const oudM = m[1] === "demo2" ? [{ id: "duelreeks_5", behaald: false }] : null;
    setTimeout(() => groteMomenten(nieuwBehaald(oud, nu, oudM, nuM), null).catch(() => {}), 1500);
  }

  return { kiesTitel: t => kies("titel", t, null), kiesAvatar: a => kies("avatar", a, null), kiesLijst: l => kies("lijst", l, null), titelZet, bindTitelZet, mijlRij, mijlToast, vliegUit, mijlpalenKlaar: () => mijlBelofte || Promise.resolve(null), render, renderShop, naSpel, toonWinst, versier, saldoInKop, codeTip, start, mijn, inVestiarium, haalAlles, herteken: () => teken(),
           /* rij 65 stap 2: wat de Vitrine (js/vitrine.js) nodig heeft */
           vitrine: { data: () => p() ? { pr: (lees(K.prest) || []).filter(r => r.niveau > 0 || haalbaar(r.id)), ml: (lees(K.mijl) || []).filter(m => m.behaald || haalbaar(m.id)) } : null, beloning, categorie, eikel: EIKEL },
           naNaam(){ codeTip(); haalAlles(); } };
})();

function showProfiel(){
  setView("profiel");
  Profiel.render();
  window.scrollTo({ top:0, behavior:"auto" });
}
function showShop(tab){
  setView("shop");
  Profiel.renderShop(tab);
  window.scrollTo({ top:0, behavior:"auto" });
}
