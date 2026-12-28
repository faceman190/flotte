// Prüfhelfer für Personal und Sprüche der „Feierabend“ (docs/kasino.md), nach kasinotest.js laden:
//   (0, eval)(await (await fetch('/scripts/kasinoleben.js')).text()); await KL.start()
//   KL.geh('ka_t1')   an einen Platz stellen und warten, bis die neue Figur geladen ist
//   KL.grid('ka_t1', [[K => K.mischen(), 1.2], …], { v, z, f, w, h, n })   Bilder verschiedener Bewegungen in einem Raster
//   KL.lauf(true)     Spielzeit laufen lassen (auch im verdeckten Fenster), KL.log: wer hat wann was gesagt; KL.ms: Dauer der Schritte
window.KL = {
  log: [], ms: [], an: false,
  async start() { const a = await KT.rein(); KL.L = await KT.modul('/src/game/kasinoLeben.ts'); KL.C = await KT.modul('/src/game/kasinoCrew.ts'); const t0 = performance.now(), zeit = () => +((performance.now() - t0) / 1000).toFixed(1);
    for (const n of ['blase', 'gast', 'durchsage']) { const o = KL.L.lebenHooks[n]; KL.L.lebenHooks[n] = (...a) => { if (n !== 'gast') { KL.log.push([zeit(), n, a[0], a[1]]); return o(...a); } let s = ''; const r = o(f => (s = a[0](f)), a[1]); if (s) KL.log.push([zeit(), n, s]); return r; }; }
    await KL.geh('ka_t1'); return [a, DT.errs.slice(0, 5)]; },
  async geh(tab) { const p = KT.deck().personal.find(s => s.tab === tab); DT.go(-(p.ty + 12), -53 - p.tx, Math.PI / 2, 0, 0.1); const c = KL.C.crewTest.crew().find(x => x.tab === tab); for (let i = 0; i < 150 && c.alt.children[0].visible; i++) { if (!KL.an) lf.tick(0.016); await KT.warte(60); } return !c.alt.children[0].visible; },
  async grid(tab, l, o = {}) { const n = o.n || 4, W = o.w || 400, H = o.h || 400, c = document.createElement('canvas'); c.width = W * n; c.height = H * Math.ceil(l.length / n); const g = c.getContext('2d');
    for (const [i, [f, t, v, z, fo]] of l.entries()) { await KT.film(tab, f, [t], { ...o, n: 1, w: W, h: H, v: v || o.v, z: z || o.z, f: fo || o.f }); const im = new Image(); im.src = document.getElementById('ktBild').src; await im.decode(); g.drawImage(im, (i % n) * W, Math.floor(i / n) * H); } document.getElementById('ktBild').src = c.toDataURL('image/jpeg', 0.9); },
  lauf(an) { KL.an = an; if (!an) return; let v = performance.now(); (async () => { while (KL.an) { const n = performance.now(), dt = Math.min(0.1, (n - v) / 1000); v = n; try { lf.tick(dt); } catch (e) { KL.log.push(['FEHLER', e.message]); break; } KL.ms.push(performance.now() - n); await KT.warte(16); } })(); },
  zeit() { const s = KL.ms.slice().sort((a, b) => a - b); return [s[s.length >> 1], s[Math.floor(s.length * 0.95)]].map(x => +x.toFixed(1)); },
  weg() { document.getElementById('ktBild')?.remove(); for (const e of document.querySelectorAll('.overlay')) if (e.id !== 'dock') e.classList.add('hidden'); document.getElementById('menu')?.classList.add('hidden'); },
};
