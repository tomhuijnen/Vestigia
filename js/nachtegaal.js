/* Vestigia – de nachtegaal als beloning voor pushmeldingen (update 124, Tom 28 en 29 november 2026)
   Wie pushmeldingen een week aan heeft, verdient één keer de nachtegaal-avatar (niet te koop, één keer per speler).
   Dat geldt altijd vanaf ma 14 december 2026, ook buiten de rondes (Tom 29 november 20:51). De rondes zijn alleen het
   moment van de melding:
   - eerste ronde ma 14 t/m zo 27 december 2026 (pas ná de dubbele uitnodigbeloning, update 85);
   - daarna elke maand twee weken vanaf de eerste maandag, alleen voor wie push niet aan heeft en de kans nog nooit kreeg;
   - wie push al aan heeft maar nog geen week, krijgt in een ronde één keer ‘Je verdient de nachtegaal’.
   Teksten (Tom 29 november 20:45): ‘verdien’, en nooit aftellen; we willen dat meldingen aan blijven staan.
   Het uitdelen doet de server (Vestigia-database 068, cron-taak elk uur); deze app laat alleen de meldingen zien.
   Voorbeeld: ?nachtegaal=demo&stap=kans | bijna | maand | vanjou | bedankt */
"use strict";

const Nachtegaal = (() => {
  const K = { stand: "vestigia:nachtegaal", gezien: "vestigia:nieuw:nachtegaal-", vanjou: "vestigia:nachtegaalGezien" };
  const ITEM = "avatar:nachtegaal";
  const lees = k => { try { return JSON.parse(localStorage.getItem(k)); } catch(e){ return null; } };
  const zet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };

  let demo = null;
  try { const q = new URLSearchParams(location.search); if (q.get("nachtegaal") === "demo") demo = q.get("stap") || "kans"; } catch(e){}
  const DEMO = {
    kans:    { ronde: { van: "2026-12-14", tot: "2026-12-27", eerste: true }, heeft: false, aan: false, nog: null, kans_gehad: false },
    bijna:   { ronde: { van: "2026-12-14", tot: "2026-12-27", eerste: true }, heeft: false, aan: true, nog: 4, kans_gehad: false },
    maand:   { ronde: { van: "2027-02-01", tot: "2027-02-14", eerste: false }, heeft: false, aan: false, nog: null, kans_gehad: false },
    vanjou:  { ronde: null, heeft: true, bedankt: false },
    bedankt: { ronde: null, heeft: true, bedankt: true }
  };

  const acc = () => typeof online !== "undefined" && online.enabled ? online.player() : null;
  const stand = () => demo ? DEMO[demo] || DEMO.kans : (lees(K.stand) || {});
  async function haal(){
    if (demo) return stand();
    const a = acc(); if (!a) return null;
    try { const r = await online.rpc("nachtegaal_stand", { p_id: a.id, p_key: a.key }); if (r) zet(K.stand, r); return r; }
    catch(e){ return null; }                          // 068 nog niet gedraaid, of geen internet
  }
  /* ‘zondag 27 december’ */
  const DAGEN = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];
  const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
  const datum = s => { const d = new Date(s + "T12:00:00+01:00"); return `${DAGEN[d.getDay()]} ${d.getDate()} ${MAANDEN[d.getMonth()]}`; };

  /* de avatar groot in het rondje van de melding, in je eigen kleur */
  function icoon(){
    const me = typeof Profiel !== "undefined" ? Profiel.mijn() : {};
    return `<span class="nw-ic ng-ic">${avatarSVG({ avatar: "nachtegaal", color: me && me.color }, "avatar")}</span>`;
  }

  /* ---------- in de combi-pop-up: de kans (push uit) of ‘komt eraan’ (push aan, nog geen 7 dagen) ---------- */
  Wachtrij.voeg({ id: "nachtegaal", prio: 1.66, combi: true, naam: "De nachtegaal",   // verloopt: na de dubbele uitnodigbeloning, vóór de levels
    async kan(){
      if (!demo && !acc()) return false;
      const s = await haal() || stand();
      if (!s || !s.ronde || s.heeft) return false;
      if (!demo && lees(K.gezien + s.ronde.van)) return false;      // één keer per ronde (‘komt eraan’ ook één keer)
      if (s.aan) return s.nog > 0;
      return !s.kans_gehad;                                           // maandronde: alleen wie de kans nog nooit kreeg
    },
    toon(){
      const s = stand(), r = s.ronde;
      zet(K.gezien + r.van, 1);
      if (!demo && !s.aan){ const a = acc(); if (a) online.rpc("nachtegaal_kans", { p_id: a.id, p_key: a.key }).catch(() => {}); }
      /* Tom (29 november 20:45): ‘verdien’ in plaats van ‘krijg’, en niet aftellen: we willen dat meldingen aan blijven,
         niet dat spelers ze na een week weer uitzetten. Daarom geen aantal dagen dat nog moet, wel ‘laat ze aanstaan’. */
      const stap = s.aan
        ? { kop: "Je verdient de nachtegaal",
            tekst: "Je hebt pushmeldingen aan. Laat ze gewoon aanstaan: na een week met meldingen aan is de nachtegaal-avatar vanzelf van jou. Hij is niet te koop." }
        : { kop: r.eerste ? "Nieuw: verdien de nachtegaal" : "Verdien de nachtegaal",
            tekst: `Zet uiterlijk ${datum(r.tot)} pushmeldingen aan en laat ze aanstaan. Na een week met meldingen aan verdien je de nachtegaal-avatar, die niet te koop is. Je krijgt dan om 19:00 een seintje als je de dagcasus nog niet speelde, en een seintje als iemand je uitdaagt voor een duel.` };
      return Nieuw.toon({ id: "nachtegaal", titel: "De nachtegaal",
        actie: s.aan ? null : { label: "Meldingen aan", run: () => Push.aan() },
        stappen: [Object.assign({ icoon: icoon() }, stap)] });
    } });

  /* ---------- los: de nachtegaal is van jou (één keer per apparaat, zodra de server zegt dat je hem hebt) ---------- */
  Wachtrij.voeg({ id: "nachtegaal-vanjou", prio: 2.64,
    kan(){
      if (demo) return demo === "vanjou" || demo === "bedankt";
      if (!acc() || lees(K.vanjou)) return false;
      let items = []; try { items = JSON.parse(localStorage.getItem("vestigia:items")) || []; } catch(e){}
      return items.includes(ITEM) && Profiel.mijn().avatar !== "nachtegaal";
    },
    async toon(){
      if (!demo) zet(K.vanjou, 1);
      const s = demo ? stand() : (await haal() || stand());
      const pop = $("wachtPop");
      const tekst = s.bedankt
        ? "Bedankt dat je pushmeldingen aan hebt staan! Daarom heb je de nachtegaal-avatar verdiend. Hij is niet te koop en je krijgt hem nergens anders."
        : "Je hebt al een week pushmeldingen aan. Daarmee heb je de nachtegaal-avatar verdiend. Hij is niet te koop en je krijgt hem nergens anders.";
      $("wachtBody").innerHTML = `
        <div class="nw-stap">${icoon()}<h2 id="wachtH">De nachtegaal is van jou</h2><p>${esc(tekst)}</p></div>
        <div class="nw-knoppen"><button class="linklike" id="ngLater">Later</button><button class="btn" id="ngKies">Zet hem op</button></div>
        <p class="fine">Je vindt hem ook in de shop bij Avatars, onder Verdiend.</p>`;
      const dicht = () => { pop.hidden = true; pop.classList.remove("nieuw"); };
      $("ngLater").onclick = dicht;
      $("ngKies").onclick = async () => { dicht(); if (demo) return toast("De nachtegaal staat nu als je avatar."); if (await Profiel.kiesAvatar("nachtegaal")) toast("De nachtegaal staat nu als je avatar."); else toast("Dat lukte nu niet. Je vindt de nachtegaal in de shop bij Avatars."); };
      pop.classList.add("nieuw");
      pop.hidden = false;
      $("ngKies").focus();
    } });

  return { haal, stand };
})();
