// Verdienstmessung (Roadmap-Punkt 6): fliegt mit der echten Spielphysik und zählt Credits je Minute Spielzeit.
// Nur im EIGENEN Testfenster der Entwicklungsserver (schreibt keinen Spielstand). Beschreibung und Ergebnisse: docs/wirtschaft.md
// Laden:  (0, eval)((await import('/scripts/verdienst.js?raw&x=' + Date.now())).default)   dann   await __V.start()
// Messen: V.reihe('name', [() => V.schicht({...}), () => V.kampf({...}), () => V.mission({...})]), dann V.weiter(20000) wiederholen, bis 'fertig' kommt;
// Ergebnisse in V.res.name. V.handel(Frachtraum, Geld) rechnet sofort. Beispiele der Aufrufe: docs/wirtschaft.md
window.__V = (() => {
  const V = { errs: [], res: {} }, T = {};
  const lf = () => window.__lf, G = () => lf().G, P = () => T.ST.P, W = () => lf().world;
  const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const DT = 0.05;
  V.start = async () => {
    Storage.prototype.setItem = function () {};
    addEventListener('error', e => V.errs.push(String(e.message)));
    const res = performance.getEntriesByType('resource').map(r => r.name), imp = k => { const u = res.find(n => n.includes(k)); if (!u) throw new Error('fehlt: ' + k); return import(u); };
    T.ST = await imp('game/state.ts'); T.E = await imp('core/engine.ts'); T.I = await imp('core/input.ts'); T.PL = await imp('game/player.ts'); T.EC = await imp('game/economy.ts');
    T.MI = await imp('game/mining.ts'); T.SF = await imp('game/schnellflug.ts'); T.GA = await imp('data/galaxy.ts'); T.IT = await imp('data/items.ts'); T.SH = await imp('data/ships.ts');
    T.MS = await imp('game/missions.ts'); T.AU = await imp('game/aufgaben.ts'); T.BO = await imp('game/bodenaufgaben.ts'); T.IV = await imp('game/inventory.ts'); T.GE = await imp('data/gear.ts'); T.PN = await imp('data/planets.ts'); T.UP = await imp('data/upgrades.ts');
    T.C = await imp('game/combat.ts');
    V.T = T; lf().closeMenu && lf().closeMenu();
    return 'ok';
  };
  const tick = (n = 1) => { const E = T.E, r = E.renderer.render; E.renderer.render = function () {}; try { for (let i = 0; i < n; i++) lf().tick(DT); } finally { E.renderer.render = r; } };
  V.tick = tick;
  // Testpilot: Schiff, Ausbau, Ruf; Geschichte abgeschlossen
  const pilot = (cls, up = {}, rep = {}) => {
    const ST = T.ST; ST.setPlayer(ST.newPlayer('Messpilot'));
    Object.assign(ST.P.story, { prolog: 'done', ch1: 'done', ch2: 'done', ch3: 'done', ch4: 'done', ch5: 'done' });
    ST.P.cls = cls; ST.P.shipName = T.SH.SHIPS[cls].n; Object.assign(ST.P.up, up); Object.assign(ST.P.rep, rep);
    T.PL.setShipModel(cls, 'Orange', true); voll(); ST.P.credits = 100000;
  };
  const voll = () => { const s = T.ST.stats(), p = P(); p.hull = s.maxHull; p.shield = s.maxShield; p.ammo = s.maxAmmo; p.rockets = s.maxRockets; p.charges = s.maxCharges; };
  const los = () => { const k = T.I.keys; for (const q in k) k[q] = false; T.I.mouse.down = false; };
  const key = (c, on) => { T.I.keys[c] = on; };
  const druck = c => { dispatchEvent(new KeyboardEvent('keydown', { code: c })); dispatchEvent(new KeyboardEvent('keyup', { code: c })); };
  // Nase zum Punkt drehen wie mit der Maus (höchstens 900 Bildpunkte je Sekunde); Rückgabe: Winkelfehler
  const lenk = t => {
    const p = P(), dx = t.x - p.x, dy = t.y - p.y, dz = t.z - p.z, l = Math.hypot(dx, dy, dz) || 1, wr = a => Math.atan2(Math.sin(a), Math.cos(a));
    const ey = wr(Math.atan2(-dx, -dz) - p.yaw), ep = Math.asin(clamp(dy / l, -1, 1)) - p.pitch, k = 0.0021, m = 900 * DT;
    T.I.steer.dx = clamp(-ey * 0.35 / k, -m, m); T.I.steer.dy = clamp(-ep * 0.35 / k, -m, m);
    return Math.hypot(ey * Math.cos(p.pitch), ep);
  };
  const tempo = () => Math.hypot(P().vx, P().vy, P().vz);
  // Flug zu einem Punkt bis auf halt Meter; schnell = Navigationsflug
  function* flieg(t, halt, schnell = true, max = 240) {
    const t0 = G().time; let steckt = 0, d0 = 1e9;
    while (G().time - t0 < max) {
      const d = d3(P(), t), e = lenk(t), brems = tempo() * tempo() / (2 * T.ST.stats().acc * 0.3) + 20;
      if (d < halt) break;
      G().cruise = schnell && d > halt + 700;
      key('KeyW', e < 0.5 && d - halt > brems * 0.5); key('KeyS', d - halt < brems * 0.5 && tempo() > 40);
      if (d > d0 - 0.2) steckt += DT; else steckt = 0; d0 = Math.min(d0, d);
      key('Space', steckt > 2); if (steckt > 5) { steckt = 0; d0 = 1e9; }
      yield;
    }
    los(); G().cruise = false;
  }
  function* brems() { const t0 = G().time; while (tempo() > 15 && G().time - t0 < 8) { key('KeyS', true); yield; } los(); }
  // Weg zu einem Ort des Sektors: Kurzsprung, wenn er lohnt, sonst Navigationsflug
  function* reise(kind, id, halt) {
    const SF = T.SF, z = () => SF.navPoints().find(p => p.kind === kind && p.id === String(id)); let p = z(); if (!p) throw new Error('Ziel fehlt ' + kind + ' ' + id);
    for (let v = 0; v < 3; v++) {
      if (SF.sfFar(p) && !SF.sfLahm(p)) {
        for (let i = 0; i < 1200 && SF.sfBlock() && SF.sfBlock() !== 'nicht im Gefecht'; i++) { lenk(p); G().cruise = true; key('KeyW', true); yield; }
        los(); if (SF.sfBlock()) break;
        SF.setNav({ kind: p.kind, id: p.id }); druck('KeyH'); yield;
        const t0 = G().time; while (SF.SF.phase !== 'off' && G().time - t0 < 180) yield;
        SF.setNav(null);
      } else break;
    }
    yield* flieg(p, halt);
  }
  function* dock(id) {
    const s = lf().stationById(id); yield* reise('st', id, s.R + 900);
    const l = d3(s, s.dock) || 1, k = (s.R + 350) / l, vor = { x: s.x + (s.dock.x - s.x) * k, y: s.y + (s.dock.y - s.y) * k, z: s.z + (s.dock.z - s.z) * k };      // vor dem Tor, dann hinein
    if (d3(P(), s.dock) > 300) yield* flieg(vor, 200);
    for (let v = 0; v < 4 && !T.PL.nearDock(); v++) { yield* flieg(s.dock, 80 + T.ST.stats().radius, false, 25); if (!T.PL.nearDock()) { const w = { x: vor.x + (v % 2 ? 250 : -250), y: vor.y + 200, z: vor.z }; yield* flieg(w, 120, false, 20); yield* flieg(vor, 80, false, 20); } }
    los(); if (!T.PL.nearDock()) throw new Error('kein Andocken an ' + id + ' ' + Math.round(d3(P(), s.dock)) + ' m'); const t0 = G().time;
    lf().openDock(T.PL.nearDock()); while (G().mode !== 'walk' && G().time - t0 < 120) yield;
  }
  function* ab() { const t0 = G().time; lf().undock(); while (G().mode !== 'play' && G().time - t0 < 120) yield; }
  // Sprung in den Nachbarsektor mit dem Sprungantrieb (J)
  function* sprung(to) {
    const t0 = G().time; while (T.ST.P.sector !== to && G().time - t0 < 120) {
      const nah = W().stations.find(s => d3(s, P()) < s.R + 520);
      if (nah) { const f = { x: P().x * 2 - nah.x, y: P().y, z: P().z * 2 - nah.z }; lenk(f); G().cruise = true; key('KeyW', true); }
      else { P().route = to; key('KeyW', true); G().cruise = true; if (!G().jd && G().mode === 'play') { const r = P().route; druck('KeyJ'); if (!G().jd) throw new Error('Sprung lädt nicht: ' + r); } }
      yield;
    }
    los(); G().cruise = false; for (let i = 0; i < 4; i++) yield;
  }
  Object.assign(V, { pilot, voll, los, lenk, flieg, reise, dock, ab, sprung, brems, druck, key });

  // ---------- Bergbau: voller Kreislauf ablegen → Feld → Frachtraum voll → andocken (ohne Fußweg) ----------
  V.schuerfen = function* (o) {
    if (!o.weiter) { pilot(o.cls, o.up, o.rep); lf().enterSector(o.sektor, {}); lf().openDock(lf().stationById(o.station)); while (G().mode !== 'walk') yield; }
    const r = { ...o, t: {}, erz: {} }; let t = G().time, m = k => { r.t[k] = +(G().time - t).toFixed(1); t = G().time; };
    yield* ab(); m('ablegen'); r.schaden = 0;
    if (o.feldSektor) { yield* sprung(o.feldSektor); m('sprung'); }
    const F = W().fields[o.feld || 0]; yield* reise('field', o.feld || 0, F.r * 0.8); m('hin');
    P().tool = 'laser'; druck('KeyR'); for (let i = 0; i < 20; i++) yield;
    let ziel = null, kuehl = false, letzt = G().time, brocken = 0;
    const wert = a => a.comp.reduce((s, c) => s + (c.p ?? c.w ?? 1) * T.IT.ITEMS[c.k].base, 0) / (a.comp.reduce((s, c) => s + (c.p ?? c.w ?? 1), 0) || 1);
    const st = T.ST.stats(), start = G().time, bann = new Set(); let feuer = 0, menge = T.ST.cargoUsed(), hoch = 0;
    while (T.ST.cargoUsed() < st.cargo && G().time - start < (o.max || 1500)) {
      // 25 s ohne Ertrag (anderer Brocken im Weg): Ziel wechseln, kurz nach oben ausweichen wie ein Spieler
      if (T.ST.cargoUsed() !== menge) { menge = T.ST.cargoUsed(); letzt = G().time; }
      if (G().time - letzt > 25) { if (ziel) bann.add(ziel); ziel = null; letzt = G().time; hoch = 3; }
      if (!ziel || !W().asteroids.includes(ziel) || ziel.yld <= 0) {
        let bs = -1; ziel = null; const frei = st.cargo - T.ST.cargoUsed();
        for (const a of W().asteroids) { if (a.yld <= 0 || bann.has(a)) continue; const d = Math.max(0, d3(a, P()) - st.laserRange * 0.7), w = Math.min(a.yld, frei), s = (o.wahl === 'nah' ? 1 / (1 + d / 100) + 1e-6 * w : w * wert(a)) / (o.wahl === 'nah' ? 1 : 6 + d / 130 + w / (st.laserRate * st.beams)); if (s > bs) { bs = s; ziel = a; } }
        if (!ziel) { yield; continue; } brocken++;
      }
      P().tool = 'laser'; const d = d3(ziel, P()) - ziel.r, e = lenk(ziel), nah = d < st.laserRange * 0.75;
      G().cruise = d > 900; const br = tempo() ** 2 / (2 * st.acc * 0.3);
      key('KeyW', e < 0.5 && !nah && d - st.laserRange * 0.6 > br * 0.6); key('KeyS', (nah || d - st.laserRange * 0.6 < br * 0.6) && tempo() > 6);
      key('Space', (hoch -= DT) > 0);
      const an = Math.asin(Math.min(1, ziel.r * 0.8 / (d + ziel.r)));
      if (G().heat > 84) kuehl = true; if (G().heat < 12) kuehl = false;
      if (P().hull < st.maxHull) { r.schaden += st.maxHull - P().hull; P().hull = st.maxHull; }
      T.I.mouse.down = !kuehl && !G().overheat && d < st.laserRange && e < an; if (T.I.mouse.down) feuer += DT;
      yield;
    }
    los(); m('abbau'); r.brocken = brocken; r.feuer = +feuer.toFixed(0); r.n = T.ST.cargoUsed();
    if (o.feldSektor) { yield* sprung(o.sektor); m('rueck'); }
    yield* dock(o.station); m('zurueck');
    for (const k of T.IT.ITEM_IDS) if (P().cargo[k]) r.erz[k] = P().cargo[k];
    const sd = lf().stationById(o.station).def; const roh = Object.entries(r.erz).reduce((s, [k, n]) => s + T.EC.sellValue(sd, o.sektor, k, n), 0);
    r.roh = roh; r.sek = Object.values(r.t).reduce((a, b) => a + b, 0); return r;
  };

  // Schicht: mehrere Fuhren hintereinander im selben Feld (es leert sich, der Markt sättigt sich); verkauft nach jeder Fuhre, Barren kommen aus der Fuhre davor
  V.schicht = function* (o) {
    const sd = T.GA.SECTOR[o.sektor].stations.find(s => s.id === o.station), fuhren = []; let bank = 0, sek = 0, schaden = 0, offen = null;
    for (let i = 0; i < (o.fuhren || 4); i++) {
      const r = yield* V.schuerfen({ ...o, weiter: i > 0 }), p = P(); let e = 0;
      p.playtime += o.fuss; sek += r.sek + o.fuss; schaden += r.schaden;
      const barren = {}; if (sd.refinery && o.schmelzen) for (const k of Object.keys(T.IT.REFINE)) { const f = T.IT.REFINE[k], b = Math.floor(p.cargo[k] / 2); if (b) { barren[f.to] = b; p.cargo[k] -= b * 2; e -= b * f.fee; } }
      if (offen) for (const k in offen) { p.cargo[k] = offen[k]; }
      offen = barren; for (const k of T.IT.ITEM_IDS) if (p.cargo[k]) e += T.EC.sell(sd, o.sektor, k, p.cargo[k]);
      bank += e; fuhren.push({ sek: Math.round(r.sek + o.fuss), cr: Math.round(e), erz: r.erz, brocken: r.brocken });
    }
    const rest = offen ? Object.entries(offen).reduce((a, [k, n]) => a + T.EC.sellValue(sd, o.sektor, k, n), 0) : 0;
    return { ...o, fuhren, schaden: Math.round(schaden), jeMin: Math.round((bank + rest - schaden * 2) / sek * 60), sek: Math.round(sek) };
  };

  // Dauerbetrieb: dieselbe Fuhre 40 min lang wiederholt, mit Sättigung des Markts; fuss = Sekunden zu Fuß und am Terminal je Fuhre.
  // roh: alles roh verkauft; barren: Schmelzbares zuerst schmelzen (Barren kommen mit der nächsten Fuhre in den Verkauf)
  V.dauer = (r, fuss, min = 40) => {
    const sd = T.GA.SECTOR[r.sektor].stations.find(s => s.id === r.station), out = { sekJeFuhre: +(r.sek + fuss).toFixed(0) }, alt = [P().cargo, P().market, P().playtime, P().credits];
    for (const art of sd.refinery ? ['roh', 'barren'] : ['roh']) {
      const p = P(); p.market = {}; p.playtime = 0; let cr = 0, n = 0, erste = 0;
      while (p.playtime < min * 60) {
        p.playtime += r.sek + fuss; p.cargo = T.ST.emptyCargo(); n++; let e = 0;
        for (const [k, q] of Object.entries(r.erz)) { const f = art === 'barren' && T.IT.REFINE[k]; if (f) { p.cargo[f.to] = Math.floor(q / 2); e -= Math.floor(q / 2) * f.fee; e += T.EC.sell(sd, r.sektor, f.to, Math.floor(q / 2)); } else { p.cargo[k] = q; e += T.EC.sell(sd, r.sektor, k, q); } }
        cr += e; if (n === 1) erste = e;
      }
      out[art] = { ersteJeMin: Math.round(erste / (r.sek + fuss) * 60), dauerJeMin: Math.round(cr / p.playtime * 60) };
    }
    [P().cargo, P().market, P().playtime, P().credits] = alt; return out;
  };

  // ---------- Kampf: im Sektor bleiben, jedem Ferrox-Trupp entgegenfliegen, Schrott aufsammeln ----------
  V.kampf = function* (o) {
    if (!o.bis) { pilot(o.cls, o.up, o.rep); lf().enterSector('lichtwall', {}); lf().openDock(lf().stationById('lichtwerft')); while (G().mode !== 'walk') yield; yield* ab(); lf().enterSector(o.sektor, {}); G().mode = 'play'; for (let i = 0; i < 10; i++) yield; }
    const p = P(), st = T.ST.stats(), t0 = G().time, c0 = p.credits, k0 = p.kills, r = { ...o, schaden: 0, munition: 0, tief: 1, lang: 0, tode: 0 };
    let hp = p.hull, am = p.ammo, zug = 0; p.tool = 'guns';
    const inv0 = JSON.stringify(p.inv); let frei = 0, ziel = null, wechsel = 0;
    while (G().time - t0 < (o.min || 10) * 60 && !(o.bis && o.bis())) {
      // Hülle: jeden Verlust zählen und sofort auffüllen; Verlust je Gefecht getrennt (Tod, wenn er die Hülle übersteigt)
      if (p.hull < hp) { r.schaden += hp - p.hull; zug += hp - p.hull; if (zug >= st.maxHull) { r.tode++; zug = 0; } p.hull = hp = st.maxHull; } else hp = p.hull;
      if (p.ammo < am) { r.munition += am - p.ammo; } p.ammo = am = st.maxAmmo;
      const foes = W().enemies.filter(e => o.nurStock ? e.type === 'mother' || d3(e, p) < 500 : e.type !== 'mother');
      if (o.nurStock && !r.stockSek && !W().enemies.some(e => e.type === 'mother') && G().time - t0 > 5) { r.stockSek = +(G().time - t0).toFixed(0); break; }
      const pick = W().pickups ? W().pickups.filter(q => d3(q, p) < 2500) : [];
      if (!foes.length) { zug = 0; frei += DT; }
      const nahe = foes.length ? foes.reduce((b, e) => (!b || d3(e, p) < d3(b, p) ? e : b), null) : null;
      if ((!ziel || !W().enemies.includes(ziel) || (wechsel -= DT) <= 0) && nahe) { ziel = nahe; wechsel = 4; }
      if (!foes.includes(ziel)) ziel = null;
      if (pick.length && (!nahe || d3(nahe, p) > 1800)) {      // erst einsammeln
        const q = pick.reduce((b, e) => (!b || d3(e, p) < d3(b, p) ? e : b), null); T.I.mouse.down = false; const e = lenk(q); G().cruise = d3(q, p) > 900; key('KeyW', e < 0.6); key('KeyS', false); yield; continue;
      }
      if (!ziel) { T.I.mouse.down = false; const s = W().stations[0] || W().fields[0]; if (s && d3(s, p) > 2500) { const e = lenk(s); G().cruise = true; key('KeyW', e < 0.5); } else { los(); key('KeyS', tempo() > 20); G().cruise = false; } yield; continue; }
      const d = d3(ziel, p), tt = d / 1400, w = o.zittern ?? 0.012, z = { x: ziel.x + ziel.vx * tt + Math.sin(G().time * 2.3) * d * w, y: ziel.y + ziel.vy * tt + Math.cos(G().time * 1.7) * d * w, z: ziel.z + ziel.vz * tt };
      if (d > 5000 && !T.SF.sfBlock() && T.SF.SF.phase === 'off' && W().def.size) { /* große Sektoren: freier Schnellflug wäre möglich, hier nicht nötig */ }
      const e = lenk(z); G().cruise = d > 2200; key('KeyW', e < 0.7 && d > 220); key('KeyS', d < 160); T.I.mouse.down = p.tool === 'guns' && d < 1000 && e < 0.07; if (d < 1000) r.lang += DT;
      yield;
    }
    los(); r.min = +((G().time - t0) / 60).toFixed(2); r.kills = p.kills - k0; r.kopfgeld = p.credits - c0; r.schrott = p.cargo.schrott; r.ferrit = p.cargo.ferrit;
    r.fund = {}; for (const it of p.inv) if (it.id.startsWith('fund')) r.fund[it.id] = (r.fund[it.id] || 0) + it.n; r.warten = +(frei / 60).toFixed(1); return r;
  };

  // ---------- Missionen: annehmen, hinspringen, erledigen, zurück und andocken (fuss = Sekunden an der Station) ----------
  // o: cls, sektor, station, platz (0, 1, 2), typ (jagd, vermessung, bergung), nr = das wievielte passende Angebot
  V.mission = function* (o) {
    pilot(o.cls, o.up, { rat: 2000, wacht: 2000, gilde: 2000 }); lf().enterSector(o.sektor, {}); lf().openDock(lf().stationById(o.station)); while (G().mode !== 'walk') yield;
    const p = P(), sd = T.GA.SECTOR[o.sektor].stations.find(s => s.id === o.station), key0 = o.station + ':m' + o.platz; let m = null, nr = o.nr || 0; p.rep = {};
    for (let i = 0; i < 80 && !m; i++) { p.cctr[key0] = i; const q = T.MS.missionOffers(o.station, sd.name, o.sektor)[o.platz]; if (q && q.type === o.typ && nr-- <= 0) m = q; }
    if (!m) throw new Error('kein Angebot ' + o.typ + ' ' + o.station);
    p.rep = { rat: 2000, wacht: 2000, gilde: 2000 }; if (!T.MS.acceptMission(m)) throw new Error('nicht angenommen'); p.rep = {};
    const t0 = G().time, c0 = p.credits, k0 = p.kills, st = T.ST.stats(), fertig = () => !p.missions.some(x => x.id === m.id), heil = () => { if (p.hull < st.maxHull) { r.schaden += st.maxHull - p.hull; p.hull = st.maxHull; } p.ammo = st.maxAmmo; };
    const r = { cls: o.cls, typ: o.typ, platz: o.platz, ab: o.station, ziel: m.tgt, n: m.n, lohn: m.reward, schaden: 0 };
    const weg = T.GA.findRoute(o.sektor, m.tgt); r.spruenge = weg.length - 1;
    const zu = function* (w) { for (const s of w.slice(1)) yield* sprung(s); };
    yield* ab(); yield* zu(weg); r.hin = Math.round(G().time - t0); const t1 = G().time;
    if (o.typ === 'jagd') { const k = yield* V.kampf({ cls: o.cls, min: 25, bis: fertig }); r.schaden = Math.round(k.schaden); }
    else while (!fertig() && G().time - t1 < 900) {
      const mk = T.MS.missionMarkers().filter(x => /MESS|WRACK|KAPSEL/.test(x.label)); if (!mk.length) { yield; continue; }
      const q = mk.reduce((b, x) => (!b || d3(x, p) < d3(b, p) ? x : b), null), g = flieg(q, q.label === 'KAPSEL' ? 14 : q.label === 'WRACKFELD' ? 250 : 130, true, 60); while (!g.next().done) { heil(); yield; if (fertig()) break; }
    }
    los(); r.arbeit = Math.round(G().time - t1); r.fertig = fertig(); if (!r.fertig) return r;
    const t2 = G().time; if (r.spruenge) yield* zu(T.GA.findRoute(p.sector, o.sektor)); { const g = dock(o.station); while (!g.next().done) { heil(); yield; } } r.rueck = Math.round(G().time - t2);
    r.sek = Math.round(G().time - t0) + (o.fuss ?? 45); r.kills = p.kills - k0; r.cr = p.credits - c0; r.schrott = p.cargo.schrott; r.schaden = Math.round(r.schaden); r.jeMin = Math.round((r.cr + r.schrott * 38) / r.sek * 60); return r;
  };

  // ---------- Handel: gerechnet mit den Preisfunktionen des Spiels, nicht geflogen ----------
  // Beste Routen (hin und zurück, je Einheit die gewinnbringendste Ware) im Dauerbetrieb mit Sättigung und Erholung. Zeit je Strecke aus den gemessenen Wegen:
  // Ablegen 5,5 s, erster Sprung 9,8 s, jeder weitere 7,6 s, Anflug und Andocken 33 s (im selben Sektor 45 s), zu Fuß und am Terminal 45 s, Planetenbasis 60 s mehr
  V.handel = (cap, geld = 1e9, min = 40, n = 5) => {
    const EC = T.EC, p = P(), keep = [p.market, p.playtime, p.rep, p.shipGear, p.gear], O = []; p.rep = {}; p.shipGear = {}; p.gear = {};
    for (const s of T.GA.SECTORS) { for (const sd of s.stations) O.push({ sd, sec: s.id }); const b = T.PN.PLANETS[s.id]; if (b?.base) O.push({ sd: { id: s.id + '_base', name: b.base, refinery: true, prices: { erden: 0.9, helium: 0.9 } }, sec: s.id, basis: true }); }
    const sat = (id, k) => { const m = p.market[id]?.[k]; return m ? m.s * Math.exp(-(p.playtime - m.t) / 600) : 0; }, add = (id, k, q) => { const v = sat(id, k) + q; (p.market[id] ||= {})[k] = { s: Math.max(-80, v), t: p.playtime }; };
    const out = [];
    for (let i = 0; i < O.length; i++) for (let j = i + 1; j < O.length; j++) {
      const A = O[i], B = O[j], h = T.GA.findRoute(A.sec, B.sec).length - 1, leg = 5.5 + (h ? 9.8 + 7.6 * (h - 1) + 33 : 45) + 45 + (A.basis || B.basis ? 60 : 0), was = {};
      p.market = {}; p.playtime = 0; let cr = 0, erst = 0, mehr = 0, f = 0;
      const fuhre = (X, Y) => {
        const cnt = {}, w = T.IT.ITEM_IDS.filter(k => EC.sellsHere(X.sd, X.sec, k)); let g = 0, kost = 0;
        for (let frei = cap; frei > 0; frei--) { let bk = null, bg = 0, bb = 0; for (const k of w) { const c = cnt[k] || 0, b = EC.buyPrice(X.sd, X.sec, k, c), v = EC.unitPrice(Y.sd, Y.sec, k, c); if (v - b > bg && kost + b <= geld) { bg = v - b; bk = k; bb = b; } } if (!bk) break; cnt[bk] = (cnt[bk] || 0) + 1; g += bg; kost += bb; }
        for (const k in cnt) { add(X.sd.id, k, -cnt[k]); add(Y.sd.id, k, cnt[k]); was[k] = Math.max(was[k] || 0, cnt[k]); } mehr = Math.max(mehr, kost); return g;
      };
      while (p.playtime < min * 60) { let g = fuhre(A, B); p.playtime += leg; g += fuhre(B, A); p.playtime += leg; cr += g; if (!f++) erst = g; }
      if (cr > 0) out.push({ route: A.sd.name + ' ↔ ' + B.sd.name, spruenge: h, ersteJeMin: Math.round(erst / (2 * leg) * 60), dauerJeMin: Math.round(cr / p.playtime * 60), einsatz: mehr, ware: was });
    }
    [p.market, p.playtime, p.rep, p.shipGear, p.gear] = keep; return out.sort((a, b) => b.dauerJeMin - a.dauerJeMin).slice(0, n);
  };

  // ---------- Läufe in Häppchen: V.job = Generator; V.weiter(ms) rechnet, bis die Zeit um ist ----------
  V.reihe = (name, liste) => { V.res[name] = V.res[name] || []; V.jobs = (V.jobs || []).concat(liste.map(f => ({ name, f }))); return V.jobs.length; };
  V.weiter = async ms => {
    const t0 = performance.now(), g0 = G().time;
    while (performance.now() - t0 < ms) {
      if (!V.gen) { const j = (V.jobs || []).shift(); if (!j) return 'fertig'; V.cur = j; V.gen = j.f(); }
      const E = T.E, r = E.renderer.render, h0 = performance.now(); E.renderer.render = function () {};
      try { while (performance.now() - h0 < 1500) { const q = V.gen.next(); if (q.done) { V.res[V.cur.name].push(q.value); V.gen = null; break; } lf().tick(DT); } }
      catch (e) { V.res[V.cur.name].push({ fehler: String(e.stack || e).slice(0, 300) }); V.gen = null; los(); }
      finally { E.renderer.render = r; }
      await new Promise(q => setTimeout(q));
    }
    return { rest: (V.jobs || []).length, spiel: +(G().time - g0).toFixed(0), mode: G().mode, ort: P().sector, fracht: T.ST.cargoUsed(), kills: P().kills };
  };
  return V;
})();
