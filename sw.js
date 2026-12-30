/* Vestigia service worker: de app werkt offline; de ranglijst gaat altijd via het netwerk. */
/* VERSION niet aanpassen, ook niet in een PR: de workflow Live zet hem bij het live zetten met tools/versie.mjs, en zet hetzelfde nummer achter de bestanden in index.html (?v=…).
   Zo haalt een geïnstalleerde app na een update nooit een nieuwe pagina met oude scripts uit de cache. */
const VERSION = "vestigia-202612211419";
const STAMP = VERSION.slice("vestigia-".length);
const ASSETS = ["config.js", "css/letters.css", "css/vestigia.css", "css/nieuw.css", "css/soortencheck.css", "js/fouten.js", "js/verhuis.js", "data/teksten.js", "data/soorten.js", "data/sporen.js", "data/dagschema.js", "data/veldweken.js", "data/toelichting.js", "data/weetjes.js", "data/verwar.js", "data/zoekgroepen.js", "data/bronnen.js", "data/bibliotheek.js",
  "js/kern.js", "js/spel.js", "js/veldboek.js", "js/melden.js", "js/kop.js", "js/spelen.js", "js/herhaal.js", "js/vitrine.js", "js/opening.js", "js/opening-nieuw.js", "data/vesti.js", "js/uitleg.js", "js/eerste.js", "js/online.js", "js/league.js", "js/organisatie.js", "js/uitnodigen.js", "js/rapport.js", "data/avatars.js", "data/avatars-niveau2.js", "js/vleugels.js", "js/profiel.js", "data/advent.js", "js/wachtrij.js", "js/kerst.js", "data/dwaalgasten.js", "js/dwaalgast.js", "js/nieuw.js", "js/vesti.js", "js/levels.js", "js/boost.js", "js/statistiek.js", "js/duel.js", "js/spelerskaart.js", "js/qrcode.js", "js/apparaat.js", "js/account.js", "js/inlog.js", "js/push.js", "js/nachtegaal.js", "js/soortencheck.js", "js/meester.js", "js/vals.js", "js/week.js", "js/wrapped.js", "js/bibliotheek.js", "js/uiterlijk.js", "js/app.js"];
const SHELL = ["./", "index.html", "app.webmanifest",
  "icons/app.svg", "icons/app-192.png", "icons/app-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "icons/logo.svg", "icons/hoogtelijnen.svg",
  "fonts/nunito.woff2", "fonts/fraunces.woff2", "fonts/fraunces-cursief.woff2", "fonts/rubik.woff2", "fonts/karla.woff2", "fonts/karla-cursief.woff2", "fonts/poppins-500.woff2", "fonts/poppins-600.woff2", "fonts/im-fell.woff2", "fonts/im-fell-cursief.woff2", "fonts/im-fell-sc.woff2"]
  .concat(ASSETS.map(f => f + "?v=" + STAMP)).concat(["bibliotheek.html?v=" + STAMP]);   // update 50: de bibliotheek (iframe)

self.addEventListener("install", e => {
  /* cache: "reload": altijd vers van de server, nooit uit de browsercache (anders kon een oud icoon of manifest
     in de nieuwe versie belanden, zoals bij de snelkoppeling in november 2026) */
  /* rij 175/188 (risico T3): Cloudflare Pages stuurt index.html en bibliotheek.html door naar het adres zonder .html. Een browser
     weigert zo'n doorgestuurd antwoord later als pagina, dus bewaren we het schoon. Net als addAll: alles of niets. */
  e.waitUntil(Promise.all(SHELL.map(async u => {
    const r = await fetch(new Request(u, { cache: "reload" }));
    if (!r.ok) throw new Error(u + " gaf " + r.status);
    return [u, r.redirected ? new Response(await r.blob(), { status: 200, headers: r.headers }) : r];
  })).then(async alles => { const c = await caches.open(VERSION); await Promise.all(alles.map(([u, r]) => c.put(u, r))); }));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.hostname.endsWith("supabase.co")) return;              // ranglijst: altijd live
  if (url.origin !== location.origin) return;
  /* update 50: de bibliotheek laadt als iframe (ook een ‘navigate’), maar mag nooit als index.html in de cache komen */
  if (url.pathname.endsWith("/bibliotheek.html")){
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
    return;
  }
  if (e.request.mode === "navigate"){
    const basis = new URL("./", self.location).pathname, start = url.pathname === basis || url.pathname === basis + "index.html";
    // eerst netwerk (nieuwste versie), offline uit de cache. In het veld is het netwerk vaak traag: na 3 seconden
    // zonder antwoord nemen we de versie uit de cache, en het netwerk werkt de cache op de achtergrond nog bij.
    // bugjacht 24 november: alleen een goede pagina bewaren. Een foutpagina (bijv. 404 of 503 van GitHub Pages tijdens het
    // live zetten) kwam anders in de cache, en offline kreeg je dan die foutpagina in plaats van Vestigia.
    // rij 304: bij een storing (500 of hoger, of een 404 op de startpagina) openen we de bewaarde app. Is er niets bewaard,
    // dan zie je gewoon de foutpagina.
    // Bewaren doen we alleen de pagina die bij deze cache hoort. Staat er al een nieuwe versie op de server, dan staan haar
    // bestanden nog niet in deze cache; die pagina bewaart de nieuwe service worker zelf, als alles binnen is.
    let bewaard;
    const net = fetch(e.request).then(async r => {
      if (r.ok){
        const copy = r.clone(), lees = r.clone();
        bewaard = lees.text().then(t => t.includes('js/app.js?v=' + STAMP + '"') && caches.open(VERSION).then(c => c.put("index.html", copy)));
        return r;
      }
      if (r.status >= 500 || (start && r.status === 404)) return (await caches.match("index.html")) || r;
      return r;
    });
    const traag = new Promise(res => setTimeout(res, 3000)).then(() => caches.match("index.html"));
    e.respondWith(Promise.race([net, traag.then(hit => hit || net)]).catch(() => caches.match("index.html")));
    e.waitUntil(net.then(() => bewaard).catch(() => {}));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});

/* pushmeldingen (update 18): het seintje van 19:00. Een tik opent de app (of haalt hem naar voren) op de dagcasus. */
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch(x){ d = { tekst: e.data ? e.data.text() : "" }; }
  /* update 109: bij een uitdaging het aantal open uitnodigingen op het app-icoon (waar de browser dat kan) */
  if (d.badge > 0 && self.navigator && "setAppBadge" in self.navigator) self.navigator.setAppBadge(d.badge).catch(() => {});
  e.waitUntil(self.registration.showNotification(d.titel || "Vestigia", {
    body: d.tekst || "De dagcasus van vandaag wacht nog op je.",
    icon: "icons/app-192.png", badge: "icons/app-192.png",
    tag: d.tag || "dagcasus", renotify: false, data: { url: d.url || "./" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const doel = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(lijst => {
    const open = lijst.find(c => c.url.startsWith(self.registration.scope));
    /* update 70: een duelseintje opent het duelscherm, het avondseintje de dagcasus (update 113: ook ‘duel-bijna’) */
    if (open){ open.focus(); try { open.postMessage(/^duel/.test(e.notification.tag || "") ? "duel" : "dagcasus"); } catch(x){} return; }
    return self.clients.openWindow(doel);
  }));
});
