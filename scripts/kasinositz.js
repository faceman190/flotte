// Prüfhelfer im Browser für Tische und Bar in First Person, baut auf kasinotest.js auf. In der Konsole des Entwicklungsfensters:
//   (0,eval)(await (await fetch("/scripts/kasinositz.js")).text()); await K2.start(); await K2.lauf(4)
//   await K2.sitzen("t1" | "t2" | "t3" | "r1" | "a3")   K2.robot(["halt","karte","doppelt","klug"])   K2.ro("rot","n17")   K2.a3(10,3)   K2.bar(0 bis 8)
// Start und Handgriffe für die Prüfung der Sitzplätze (nur Testfenster)
window.K2 = {
  async an(geld = 20000, m = 1000) {
    (0, eval)(await (await fetch('/scripts/kasinotest.js')).text()); await KT.start(); await KT.rein(); await KT.probe(); lf.P.credits = geld; K2.weg();
    KT.K.wunsch({ a: 'stand' }); await KT.warte(150); if (m) KT.K.wunsch({ a: 'kauf', n: m }); await KT.warte(150); KT.S = await KT.modul('/src/game/kasinoSitz.ts'); KT.I = await KT.modul('/src/core/input.ts'); return DT.errs;
  },
  weg() { let s = document.getElementById('k2css'); if (!s) { s = document.createElement('style'); s.id = 'k2css'; s.textContent = '.overlay,#title,#menu{display:none!important}'; document.head.appendChild(s); } DT.hide(); },
  async lauf(s, f) { let t = performance.now(); const e = t + s * 1000; let n = 0; for (;;) { await new Promise(r => setTimeout(r, 4)); const j = performance.now(); lf.tick(Math.min(0.1, (j - t) / 1000)); t = j; n++; if (f && f()) break; if (j > e) break; } return n; },
  s: () => KT.S.sitzTest.S(),
  stand: () => ({ sitz: KT.S.SITZ, t: KT.K.KA.tisch && { ph: KT.K.KA.tisch.phase, g: KT.K.KA.tisch.geber, p: KT.K.KA.tisch.plaetze }, m: KT.K.KA.stand?.m, zeile: K2.s()?.zeile(), sch: K2.s()?.schilder().map(x => x.t), err: DT.errs }),
};
// hinsetzen und warten; auf: Punkt im Raum des Tisches ansehen; klick/rechts wie mit der Maus
K2.sitzen = async (id = 't1') => { for (let i = 0; i < 3 && !KT.S.SITZ.an; i++) { if (id === 'r1' || id === 'a3') KT.tisch(id); else KT.zu('ka_' + id); K2.weg(); await K2.lauf(9, () => KT.S.SITZ.u >= 1); } KT.I.mouse.x = innerWidth / 2; KT.I.mouse.y = innerHeight / 2; await K2.lauf(1.2); return JSON.stringify(K2.stand()); };
K2.auf = async p => { const s = K2.s(), c = DT.E.camera, w = s.feld.localToWorld(c.position.clone().set(...p)).project(c); KT.I.mouse.x = (w.x + 1) / 2 * DT.E.view.W; KT.I.mouse.y = (1 - w.y) / 2 * DT.E.view.H; await K2.lauf(0.12); };
K2.start = async () => { for (let i = 0; i < 80 && !/Weiterspielen/i.test(document.body.innerText); i++) await new Promise(r => setTimeout(r, 500)); return K2.an(); };
K2.bilder = async (sek, je, f) => { const W = 640, H = 360, n = Math.floor(sek / je), sp = 3, cv = document.createElement('canvas'); cv.width = W * sp; cv.height = H * Math.ceil(n / sp); const g = cv.getContext('2d'); const cs = [...document.querySelectorAll('canvas')].filter(c => c.offsetParent !== null || getComputedStyle(c).position === 'fixed').sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0));
  for (let i = 0; i < n; i++) { if (f) f(i); await K2.lauf(je); lf.tick(0.001); for (const c of cs) try { g.drawImage(c, (i % sp) * W, Math.floor(i / sp) * H, W, H); } catch (e) {} g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText(((i + 1) * je).toFixed(1) + ' s', (i % sp) * W + 8, Math.floor(i / sp) * H + 22); }
  let b = document.getElementById('k2b'); if (!b) { b = document.createElement('img'); b.id = 'k2b'; b.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:99999;background:#000'; document.body.appendChild(b); } b.src = cv.toDataURL('image/jpeg', 0.92); await new Promise(r => setTimeout(r, 150)); return cs.length; };
K2.bildweg = () => document.getElementById('k2b')?.remove();
K2.lauf = async (s, f) => { let t = performance.now(); const e = t + s * 1000; let n = 0; for (;;) { await new Promise(r => setTimeout(r, 4)); const j = performance.now(), d = Math.min(0.1, (j - t) / 1000); lf.tick(d, d * 1000); t = j; n++; if (f && f()) break; if (j > e) break; } return n; };
K2.film = async (sek, n, f, cr = [0.25, 0.35, 0.6, 0.65], sp = 3) => { const W = 640, H = Math.round(W * cr[3] * 9 / (cr[2] * 16)), cv = document.createElement('canvas'); cv.width = W * sp; cv.height = H * Math.ceil(n / sp); const g = cv.getContext('2d'), L = [], t0 = performance.now(); for (let i = 0; i < n; i++) { if (f) f(i); await K2.lauf(sek / n); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; lf.tick(0.001, 1); const x = c.getContext('2d'); for (const k of [...document.querySelectorAll('canvas')].filter(k => k.isConnected && k.width > 600 && getComputedStyle(k).display !== 'none').slice(0, 2)) x.drawImage(k, 0, 0, 1280, 720); L.push([c, performance.now() - t0]); }
  for (const [i, [c, t]] of L.entries()) { g.drawImage(c, 1280 * cr[0], 720 * cr[1], 1280 * cr[2], 720 * cr[3], (i % sp) * W, Math.floor(i / sp) * H, W, H); g.fillStyle = '#fff'; g.font = '20px sans-serif'; g.fillText((t / 1000).toFixed(2), (i % sp) * W + 8, Math.floor(i / sp) * H + 22); }
  let b = document.getElementById('k2b'); if (!b) { b = document.createElement('img'); b.id = 'k2b'; b.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:99999;background:#000'; document.body.appendChild(b); } b.src = cv.toDataURL('image/jpeg', 0.92); await new Promise(r => setTimeout(r, 150)); return L.length; };
K2.platz = i => { const p = Math.PI + (i + .5) * Math.PI / 4; return (u, v, h = .92) => [Math.cos(p) * .985 - Math.sin(p) * u - Math.cos(p) * v, h, -(.35 + Math.sin(p) * .985 * .92 + Math.cos(p) * u - Math.sin(p) * v)]; };
/** Getränk i (0–8) bestellen und nehmen */
K2.bar = async i => { KT.T = await KT.modul('/src/game/trinken.ts'); KT.R = await KT.modul('/src/game/rausch.ts'); KT.zu('barmann'); await K2.lauf(3); K2.weg(); lf.interact(); await K2.lauf(0.3); if (!KT.T.BAR.karte) return 'keine Karte'; KT.T.trinkTaste('Digit' + (i + 1)); const da = () => /nehmen/.test(DT.I.IN.target?.label() || ''); await K2.lauf(12, da); if (!da()) return 'kein Glas'; lf.interact(); await K2.lauf(1.2); return KT.T.trinkt(); };
/** Robot am Kartentisch: plan = Liste aus 'halt' | 'karte' (bis überkauft) | 'doppelt' | 'klug'; Ergebnis in window.log */
K2.robot = async plan => {
  window.log = []; window.fertig = 0; const S = () => K2.s(), T = () => KT.K.KA.tisch, st = () => KT.K.KA.stand, z = () => S().zeile().map(x => x[1]).join('|');
  const bis = (f, s) => K2.lauf(s, f);
  try { for (const p of plan) {
    await bis(() => /Marke setzen/.test(z()), 25); const vor = st().m; S().taste('KeyR'); if (!/Karten/.test(z())) { K2.auf(K2.platz(S().platz)(0.15 + 0.0445 * 1, -0.035, 0.91)); await K2.lauf(0.4); S().klick(); await K2.lauf(1.6); }
    const e0 = S().schilder().map(x => x.t).join(' '); S().taste('Space'); let n = 0, art = '', dop = 0;
    for (let i = 0; i < 400; i++) { await K2.lauf(0.15); const t = T(), me = t?.plaetze.find(q => q?.ich); if (/Halten/.test(z())) { const w = +(S().schilder().find(x => x.gross === 21)?.t || 0); if (p === 'doppelt' && !n && /Verdoppeln/.test(z())) { S().taste('KeyV'); dop = 1; } else if (p === 'karte' || (p === 'klug' && w < 16)) S().klick(); else S().rechts(); n++; await K2.lauf(1.3); }
      const r = S().schilder().find(x => x.gross === 25); if (r) { art = r.t; const me2 = T().plaetze.find(q => q?.ich); await K2.lauf(3.8); const vorn = S().schilder().filter(x => x.gross === 15 && !/s$/.test(x.t)).map(x => x.t); log.push([p, 'e=' + me2.e, dop ? 'dopp' : '', me2.h.join(','), 'G ' + T().geber.join(','), art, 'zahl ' + me2.zahl, vor + '→' + st().m, 'soll ' + (vor - me2.e + me2.zahl), 'Schild ' + vorn.at(-1)].join(' ')); break; } }
    if (!art) log.push([p, 'kein Ergebnis', T()?.phase, z(), e0].join(' '));
  } } catch (e) { log.push(String(e.stack)); } window.fertig = 1; };
/** Roulette: aufs Feld zielen und klicken; f wie in RO_FELDER */
K2.ro = async (...fs) => { const M = await KT.modul('/src/game/kasinoTische.ts'); for (const f of fs) { const p = f === 'n0' ? M.zellOrt(-0.5, 1.5) : M.zellOrt(...M.feldOrt(f)); K2.auf([p.x, 0.901, p.z]); await K2.lauf(0.12); K2.s().klick(); await K2.lauf(1.1); } };
/** 1024: setzt w und spielt bis n Treffer oder daneben, dann mitnehmen; liefert Protokoll */
K2.a3 = async (w, n) => { const KA = KT.K.KA, me = () => KA.a3.plaetze.find(p => p.ich), L = [], m0 = KA.stand.m; const S = K2.s; await K2.lauf(9, () => /setzen/.test(S().zeile().map(x => x[1]).join())); const k = { 1: 0, 5: 1, 10: 2, 50: 3, 100: 4 }[w]; K2.auf([-0.1 + 0.0445 * k, 0.913, 0.785]); await K2.lauf(0.15); S().klick(); await K2.lauf(3, () => /A oder 3/.test(S().zeile().map(x => x[1]).join())); await K2.lauf(0.4);
  for (;;) { if (me().stufe >= n) { S().rechts(); await K2.lauf(1.6); L.push('raus ' + me().zahl + ' ' + me().art); break; } const r = KA.a3.runde; K2.auf([0.31, 0.911, -0.02]); await K2.lauf(0.1); S().klick(); await K2.lauf(9, () => KA.a3.runde > r && KA.a3.phase === 'wahl'); L.push(KA.a3.seite + ' ' + me().art + ' ' + me().stufe); if (!me().e) break; await K2.lauf(0.8); }
  await K2.lauf(0.8); return [L.join(', '), m0 + '→' + KA.stand.m, 'Vorrat ' + S().schilder().map(x => x.t).join('/')]; };
