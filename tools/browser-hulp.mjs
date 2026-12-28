/* Vestigia – gedeeld door tools/naspelen.mjs en tools/schermen.mjs: Playwright vinden, de app lokaal aanbieden, apparaten. */
import fs from "fs";
import http from "http";
import path from "path";
import { createRequire } from "module";
import { ROOT } from "./laad.mjs";

const require = createRequire(import.meta.url);
export function playwright(){
  for (const p of ["playwright", path.join(process.env.NPM_GLOBAL || "/opt/npm-tools/node_modules", "playwright")]) try { return require(p); } catch(e){}
  console.error("Playwright ontbreekt: npm i -g playwright"); process.exit(1);
}
export const APPARATEN = {
  telefoon: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  klein:    { viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },   // telefoon met browserbalken
  laptop:   { viewport: { width: 1366, height: 850 }, deviceScaleFactor: 1 }
};
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
export const webserver = (map = ROOT) => new Promise(klaar => {
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
    const f = path.join(map, path.normalize(p));
    if (!f.startsWith(map + path.sep)){ r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(e ? "" : b); });
  }).listen(0, "127.0.0.1", () => klaar({ adres: `http://127.0.0.1:${s.address().port}`, stop: () => s.close() }));
});
/* loopt er iets rechts buiten beeld? (losse versiering die de pagina afknipt telt niet) */
export const buitenBeeld = page => page.evaluate(() => {
  const b = document.documentElement.clientWidth, uit = [];
  for (const e of document.querySelectorAll("button, p, h1, h2, h3, li, input, .card, [class*=kaart]")){
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right <= b + 1 || r.left >= b) continue;
    let o = e, schuift = false; while ((o = o.parentElement)) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(o).overflowX) && o !== document.body && o !== document.documentElement){ schuift = true; break; }
    if (!schuift && getComputedStyle(e).visibility !== "hidden") uit.push(`${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""} ‘${(e.innerText || "").trim().slice(0, 30)}’ steekt ${Math.round(r.right - b)} px uit`);
  }
  return uit.slice(0, 4);
});
