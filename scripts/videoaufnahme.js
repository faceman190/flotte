// Videoaufnahme Bild für Bild (seit 2026-12-22, für Trailer und Clips). Nur im Entwicklungsserver (window.__lf).
// In die Seite einfügen (Browser-Konsole oder Prüfwerkzeug), dann:
//   await __video.fahrt({ name: 'shot03', sek: 10, fps: 60, w: 1920, h: 1080 })
// Das Spiel rechnet jedes Bild mit festem Zeitschritt (1/fps), unabhängig von der echten Bildrate, und rendert es in w × h.
// Die Bilder gehen als JPEG an einen Empfänger auf Port 5190 (POST /save?f=name/000123.jpg), der sie auf die Platte schreibt.
// Zwischen den Bildern steht die Welt (TESTF.zeit = 0), damit die normale Bildschleife nichts weiterbewegt.
(() => {
  const R = performance.getEntriesByType('resource').map(e => e.name);
  const mod = n => import(R.filter(x => x.includes(n)).pop() || n);
  const ZIEL = 'http://127.0.0.1:5190/save?f=';
  window.__video = {
    async fahrt({ name, sek, fps = 60, w = 1920, h = 1080, q = 0.92, start = 0, jedesBild }) {
      const { TESTF } = await mod('/src/game/testflags.ts');
      const { renderBild, renderer } = await mod('/src/core/engine.ts');
      const n = Math.round(sek * fps), ms = 1000 / fps;
      const offen = new Set();
      const alt = TESTF.zeit;
      TESTF.zeit = 0;
      const t0 = performance.now();
      try {
        for (let i = 0; i < n; i++) {
          if (jedesBild) jedesBild(i, i / fps);
          // Spielschritt ohne eigenes Bild (das rendert renderBild gleich in voller Größe)
          const rr = renderer.render; renderer.render = function () {};
          try { TESTF.zeit = 1; window.__lf.tick(ms / 1000, ms); } finally { TESTF.zeit = 0; renderer.render = rr; }
          const url = renderBild(w, h, 'image/jpeg', q);
          const b = await (await fetch(url)).blob();
          const p = fetch(ZIEL + `${name}/${String(start + i).padStart(6, '0')}.jpg`, { method: 'POST', body: b });
          offen.add(p); p.finally(() => offen.delete(p));
          if (offen.size >= 6) await Promise.race(offen);
        }
        await Promise.all(offen);
      } finally { TESTF.zeit = alt; }
      return { bilder: n, sekunden: +((performance.now() - t0) / 1000).toFixed(1) };
    },
    // Neues Spiel ohne Speichern starten und mit dem Testlabor an einen Ort reisen (Ziel: Wert aus #tlZiel)
    async start(ziel) {
      const w = ms => new Promise(r => setTimeout(r, ms));
      const k = (c, t = 'keydown') => document.body.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true }));
      Storage.prototype.setItem = function () {};
      for (let i = 0; i < 120 && !document.getElementById('mNew')?.offsetParent; i++) await w(500);
      document.getElementById('mNew').click(); await w(1500); document.getElementById('ngGo').click(); await w(4000);
      for (let j = 0; j < 12 && window.__lf.G.mode !== 'walk'; j++) { try { window.__lf.tick(5); } catch (e) {} await w(300); if (['scene', 'intro', 'pause'].includes(window.__lf.G.mode)) { k('Escape'); k('Escape', 'keyup'); await w(300); } }
      if (ziel) await this.reise(ziel);
      return window.__lf.G.mode;
    },
    async reise(ziel) {
      const w = ms => new Promise(r => setTimeout(r, ms));
      const k = (c, t = 'keydown') => document.body.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true }));
      const tl = () => document.getElementById('tl');
      if (!tl() || tl().style.display === 'none') { k('F8'); k('F8', 'keyup'); await w(500); }
      const s = document.getElementById('tlZiel'); s.value = ziel; s.dispatchEvent(new Event('change'));
      document.querySelector('[data-a="reise"]').click();
      for (let i = 0; i < 60; i++) { await w(500); if (!['launch', 'pause'].includes(window.__lf.G.mode) && i > 4) break; }
      await w(1500);
      if (tl() && tl().style.display !== 'none') { k('F8'); k('F8', 'keyup'); }
      return window.__lf.G.mode;
    },
    // Modul-Instanzen des laufenden Spiels (mit ?t=… nach Änderungen; ein schlichter Import wäre eine zweite, leere Kopie)
    async mods() {
      const m = {};
      for (const [k, n] of [['F', '/src/game/fotomodus.ts'], ['PL', '/src/game/player.ts'], ['IN', '/src/core/input.ts'], ['E', '/src/core/engine.ts'],
        ['C', '/src/game/combat.ts'], ['NPC', '/src/game/npc.ts'], ['TF', '/src/game/testflags.ts']]) m[k] = await mod(n);
      m.T = await import(R.find(x => /deps\/three/.test(x)));
      return m;
    },
    // Vorschaubild (klein) speichern: video/vorschau/<name>.jpg
    async vorschau(name, w = 960, h = 540) {
      const { renderBild } = await mod('/src/core/engine.ts');
      const b = await (await fetch(renderBild(w, h, 'image/jpeg', 0.85))).blob();
      await fetch(ZIEL + 'vorschau/' + name + '.jpg', { method: 'POST', body: b });
    },
    // Einzelbild (z. B. Texttafel aus einer Leinwand) speichern
    async datei(f, blob) { await fetch(ZIEL + f, { method: 'POST', body: blob }); },
  };
  return 'ok';
})();
