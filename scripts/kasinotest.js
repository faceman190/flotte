// Prüfhelfer für das Spieldeck der „Feierabend“ (docs/kasino.md). Nur im eigenen Testfenster auf dem Entwicklungsserver verwenden:
//   (0, eval)(await (await fetch('/scripts/kasinotest.js')).text()); await KT.start();
//   KT.rein()          an der Feierabend andocken und aussteigen (Testpilot, wenn noch keiner da ist)
//   KT.zu('ka_kasse')  an einen Schalter oder Tisch gehen und ihn mit E öffnen; KT.auto(n) dasselbe am n-ten Automaten
//   KT.kl('kazug')     Knopf im Terminal drücken (data-a, dazu data-n oder data-k)
//   await KT.probe()   ohne Spielserver: dieselbe Serverlogik (server/kasino.mjs) läuft im Fenster und hält ein echtes Markenkonto (KT.DB);
//                      KT.tag(1) stellt ihre Uhr einen Tag vor. Ersetzt keinen Lauf mit dem Server.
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
  DB: {}, uhr: 0, tag(n) { KT.uhr += n * 864e5; },
  async probe() {
    const K = (KT.K = await KT.modul('/src/game/kasino.ts')), S = await KT.modul('/server/kasino.mjs'), ich = { id: 1 }, kopie = m => JSON.parse(JSON.stringify(m));
    const spiel = S.kasino({ zufall: n => crypto.getRandomValues(new Uint32Array(1))[0] % n, senden: (c, m) => setTimeout(() => K.empfang(kopie(m)), 40), konto: () => 'Testpilot', name: () => 'Testpilot', hier: () => true,
      laden: async k => KT.DB[k], speichern: async (k, r) => { KT.DB[k] = r; }, jetzt: () => Date.now() + KT.uhr });
    Object.assign(K.kasinoNet, { online: () => true, konto: () => 'Testpilot', send: m => spiel.nachricht(ich, kopie(m)) });
  },
  deck: () => DT.DK.deckData('feierabend'),
  geh(p, yaw) { if (lf.G.mode === 'dock') lf.closeMenu(); DT.hide(); DT.go(-(p.ty + 12), -53 - p.tx, yaw, 0, 0.3); lf.interact(); return lf.G.mode; },
  zu: tab => KT.geh(KT.deck().personal.find(s => s.tab === tab), Math.PI / 2),
  auto: (n = 2) => KT.geh(KT.deck().stellen[n], -Math.PI / 2),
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
