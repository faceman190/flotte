// Prüfhelfer für das Spieldeck der „Feierabend“ (docs/kasino.md). Nur im eigenen Testfenster auf dem Entwicklungsserver verwenden:
//   (0, eval)(await (await fetch('/scripts/kasinotest.js')).text()); await KT.start();
//   KT.rein()          an der Feierabend andocken und aussteigen (Testpilot, wenn noch keiner da ist)
//   KT.zu('ka_kasse')  an einen Schalter oder Tisch gehen und ihn mit E öffnen; KT.auto(n) dasselbe am n-ten Automaten, KT.tisch('a3') am Tisch A3 (r1: Roulette)
//   KT.kl('kazug')     Knopf im Terminal drücken (data-a, dazu data-n oder data-k)
//   await KT.probe()   ohne Spielserver: dieselbe Serverlogik (server/kasino.mjs) läuft im Fenster und hält ein echtes Markenkonto (KT.DB); Ersetzt keinen Lauf mit dem Server.
//   KT.bild(x, y, g)   Standbild an einem Ort des Bauplans (Meter, Blickrichtung in Grad: 0 Ost, 90 Nord)
Storage.prototype.setItem = window.KT_SPEICHERN ? Storage.prototype.setItem : function () {};      // dieses Fenster schreibt keinen Spielstand
window.KT = {
  warte: ms => new Promise(r => setTimeout(r, ms)),
  async start() { (0, eval)((await (await fetch('/scripts/decktest.js')).text()).replace('Storage.prototype.setItem', window.KT_SPEICHERN ? 'window.KT_NIX' : 'Storage.prototype.setItem')); await __deck(); window.lf = __lf; return !!lf; },
  async rein() {
    if (!lf.P.name || lf.P.name === 'Pilot') DT.ST.setPlayer(DT.ST.newPlayer('Testpilot'));
    for (const e of document.querySelectorAll('.overlay')) e.classList.add('hidden');
    lf.enterSector('heimstatt', { station: 'feierabend' }); lf.G.mode = 'play'; lf.tick(0.3); await KT.warte(2500);
    const s = lf.stationById('feierabend'), R = DT.E.renderer.render, hy = DT.DK.deckTune.hybrid; lf.openDock(s); lf.tick(0.5); DT.I.enterInterior(s);
    DT.E.renderer.render = function () {}; DT.DK.deckTune.hybrid = false; let n = 0; while (lf.G.mode !== 'walk' && n++ < 40) lf.tick(1);
    DT.E.renderer.render = R; DT.DK.deckTune.hybrid = hy; await DT.ready(); return lf.G.mode;
  },
  modul: n => new Function('u', 'return imp' + 'ort(u)')(performance.getEntriesByType('resource').map(r => r.name).find(u => u.includes(n))),
  DB: {},
  async probe() {
    const K = (KT.K = await KT.modul('/src/game/kasino.ts')), S = await KT.modul('/server/kasino.mjs'), ich = { id: 1 }, kopie = m => JSON.parse(JSON.stringify(m));
    const spiel = S.kasino({ zufall: n => crypto.getRandomValues(new Uint32Array(1))[0] % n, senden: (c, m) => setTimeout(() => K.empfang(kopie(m)), 40), konto: () => 'Testpilot', name: () => 'Testpilot', hier: () => true,
      laden: async k => KT.DB[k], speichern: async (k, r) => { KT.DB[k] = r; }, jetzt: () => Date.now() });
    Object.assign(K.kasinoNet, { online: () => true, konto: () => 'Testpilot', send: m => spiel.nachricht(ich, kopie(m)) });
  },
  deck: () => DT.DK.deckData('feierabend'),
  geh(p, yaw) { if (lf.G.mode === 'dock') lf.closeMenu(); DT.hide(); DT.go(-(p.ty + 12), -53 - p.tx, yaw, 0, 0.3); lf.interact(); return lf.G.mode; },
  zu: tab => KT.geh(KT.deck().personal.find(s => s.tab === tab), Math.PI / 2),
  auto: (n = 2) => KT.geh(KT.deck().stellen.filter(s => s.art === 'auto')[n], -Math.PI / 2),
  tisch: (art = 'a3', n = 0) => KT.geh(KT.deck().stellen.filter(s => s.art === art)[n], Math.PI / 2),
  bild: (x, y, g, p = 0) => DT.shot(-(y + 12), -53 - x, g * Math.PI / 180, p),
  kl(a, w) { const b = [...document.querySelectorAll(`#dockCard [data-a="${a}"]`)].find(e => w === undefined || e.dataset.n === String(w) || e.dataset.k === String(w)); if (!b) return a + ' fehlt'; if (b.disabled) return a + ' gesperrt'; b.click(); return 'ok'; },
  text: (n = 1200) => document.getElementById('dockCard').innerText.replace(/\n+/g, ' | ').slice(0, n),
};
// KT.schiff(x, y, z, tx, ty, tz): Standbild von außen, Kamera und Blickpunkt in Metern des Schiffsmodells (Hangartor bei x = 93, Bug nach −x)
KT.schiff = async (x, y, z, tx = 0, ty = 12, tz = 0) => {
  if (lf.G.mode !== 'play' || !KT.S) {
    if (!lf.P.name || lf.P.name === 'Pilot') DT.ST.setPlayer(DT.ST.newPlayer('Testpilot'));
    for (const e of document.querySelectorAll('.overlay')) e.classList.add('hidden');
    lf.enterSector('heimstatt', { station: 'feierabend' }); lf.G.mode = 'play'; lf.tick(0.3); await KT.warte(6000); lf.tick(0.2); KT.S = lf.stationById('feierabend');
  }
  lf.tick(0.05); const m = KT.S.model.g, c = DT.E.camera, p = (a, b, d) => m.position.clone().set(a, b, d).applyMatrix4(m.matrixWorld); m.updateMatrixWorld(true);
  c.position.copy(p(x, y, z)); c.up.set(0, 1, 0); c.lookAt(p(tx, ty, tz)); c.updateMatrixWorld(true);
  let i = document.getElementById('ktBild'); if (!i) { i = document.createElement('img'); i.id = 'ktBild'; i.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;background:#000'; document.body.appendChild(i); }
  i.src = DT.E.renderBild(1920, 1080); return DT.errs.length;
};
// await KT.film('ka_t1', K => K.mischen(), [1, 2, 3], { v: [0.6, 1.5, 1.6], z: [0, 1.05, 0.35], f: 34, w: 480, h: 420 })
//   Bilder einer Bewegung zu den Zeiten (Sekunden) nebeneinander. v / z: Kamera und Blickpunkt im Raum der Figur (+x ihre linke Seite, +z nach vorn).
KT.film = async (tab, akt, zeiten, o = {}) => {
  const C = await KT.modul('/src/game/kasinoCrew.ts'), E = DT.E, c = C.crewTest.crew().find(x => x.tab === tab), p = c.alt.position; DT.hide(); document.getElementById('ktBild')?.remove();
  const gx = o.gast ? c.halter.localToWorld(E.camera.position.clone().set(...o.gast)) : c.halter.localToWorld(E.camera.position.clone().set(0, 1.6, 2.2)); const l = c.halter.parent.worldToLocal(gx.clone());
  const R = E.renderer.render, schritt = dt => C.kasinoCrewUpdate(dt, l.x, l.z);
  for (let i = 0; i < 400 && !(c.fig.haltung && c.fig.model?.visible); i++) { schritt(0.016); await KT.warte(15); }
  const h = c.fig.haltung; if (!h) return 'nicht geladen'; for (let i = 0; i < 20; i++) schritt(0.03);
  const a = akt(C.crewTest.K, C.crewTest.K.PLATZ[/geber|kessel/.test(c.m.rolle) ? 'tisch' : c.m.rolle]); h.spiele(a); if (o.sprich) h.sprich(o.sprich, 6);
  const cam = E.camera.clone(), W = o.w || 480, H = o.h || 420, n = Math.min(zeiten.length, o.n || 4), cv = document.createElement('canvas'); cv.width = W * n; cv.height = H * Math.ceil(zeiten.length / n); const g = cv.getContext('2d');
  cam.fov = o.f || 34; cam.near = 0.05; const rs = E.renderer.domElement; cam.aspect = rs.width / rs.height; cam.updateProjectionMatrix(); let t = 0;
  for (const [i, z] of zeiten.entries()) {
    while (t < z - 1e-6) { const dt = Math.min(1 / 60, z - t); schritt(dt); t += dt; }
    c.halter.updateMatrixWorld(true); cam.position.copy(c.halter.localToWorld(cam.position.clone().set(...(o.v || [0.5, 1.6, 1.7])))); cam.up.set(0, 1, 0); cam.lookAt(c.halter.localToWorld(E.camera.position.clone().set(...(o.z || [0, 1.15, 0.2])))); cam.updateMatrixWorld(true);
    E.renderer.setRenderTarget(null); R.call(E.renderer, E.scene, cam); const s = Math.min(rs.width / W, rs.height / H); g.drawImage(rs, (rs.width - W * s) / 2, (rs.height - H * s) / 2, W * s, H * s, (i % n) * W, Math.floor(i / n) * H, W, H); g.fillStyle = '#fff'; g.font = '18px sans-serif'; g.fillText(a.n + ' ' + z, (i % n) * W + 8, Math.floor(i / n) * H + 22);
  }
  let b = document.getElementById('ktBild'); if (!b) { b = document.createElement('img'); b.id = 'ktBild'; b.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:99999;background:#000'; document.body.appendChild(b); }
  b.src = cv.toDataURL('image/jpeg', 0.9); return h.handOrt('r').map(x => +x.toFixed(3));
};
// KT.lauftest(): läuft auf jedem Deckteil geradewegs von einem freien Punkt zum nächsten (W gehalten, Blick aufs Ziel) und zählt, wo die Figur
// hängenbleibt; „vorn“ = steht frontal vor einem breiten Möbel (richtig so), „nische“ = auch ein Schritt schräg zur Seite führt nicht weiter. Ergebnis in KT.lauf
KT.lauftest = async (n = 60, saat = 7) => {
  const I = DT.I, IN = I.IN, K = (await KT.modul('/src/core/input.ts')).keys, R = DT.E.renderer.render, hy = DT.DK.deckTune.hybrid, aus = {}; KT.lauf = 'läuft'; const rnd = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
  DT.E.renderer.render = function () {}; DT.DK.deckTune.hybrid = false;
  const geh = (tx, tz, max, dreh = 0) => { let still = 0, j = 0; K.KeyW = true; for (; j < max; j++) { const dx = tx - IN.x, dz = tz - IN.z; if (Math.hypot(dx, dz) < 0.5) break; IN.yaw = Math.atan2(-dx, -dz) + dreh; const x = IN.x, z = IN.z; lf.tick(1 / 30); still = Math.hypot(IN.x - x, IN.z - z) < 0.01 ? still + 1 : 0; if (still > 12) break; } K.KeyW = false; return j; };
  for (const [name, a, b, c, d, m] of [['Spieldeck', -1.8, 43.8, -31.8, -16.2, 1], ['Bar', 52.2, 67.8, -31.8, -20.4, 0.5], ['Kasse', 4.2, 19.8, -7.8, -2.6, 0.25]]) {
    const frei = () => { for (;;) { const p = [-(c + rnd() * (d - c) + 12), -53 - a - rnd() * (b - a)]; if (I.walkFree(...p)) return p; } }, e = aus[name] = { laeufe: Math.round(n * m), da: 0, vorn: [], nische: [] };
    for (let i = 0; i < e.laeufe; i++) {
      const s = frei(), t = frei(); IN.x = s[0]; IN.z = s[1]; geh(...t, 700); if (Math.hypot(t[0] - IN.x, t[1] - IN.z) < 0.5) { e.da++; continue; }
      const x = IN.x, z = IN.z, ort = [-(z + 53), -(x + 12)].map(v => +v.toFixed(1)).join(' '); let raus = 0;
      for (const w of [0.7, -0.7]) { IN.x = x; IN.z = z; geh(...t, 20, w); raus = Math.max(raus, Math.hypot(IN.x - x, IN.z - z)); }
      (raus > 1 ? e.vorn : e.nische).push(ort); if (i % 4 === 3) await KT.warte(0);
    }
  }
  DT.E.renderer.render = R; DT.DK.deckTune.hybrid = hy; return (KT.lauf = aus);
};
