// Trailer-Einstellungen (seit 2026-12-22): jede Einstellung aus docs/trailer.md als Skript. Braucht videoaufnahme.js (window.__video).
// Nutzung im Entwicklungsserver: await import('/scripts/videoaufnahme.js'); await import('/scripts/trailer-shots.js'); await __S.init();
// dann z. B. await __S.stellen('s03') (Vorschau) und __S.drehen('s03') (Aufnahme, läuft im Hintergrund, Ergebnis in __S.res).
(() => {
  const k = (c, t = 'keydown') => document.body.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true }));
  const taste = c => { k(c); k(c, 'keyup'); };
  const warte = ms => new Promise(r => setTimeout(r, ms));
  const S = window.__S = {
    m: null, res: {},
    async init() { S.m = await window.__video.mods(); return 'ok'; },
    lf: () => window.__lf,
    V: (x, y, z) => new S.m.T.Vector3(x, y, z),
    // Lage eines Objekts: Punkt in seinen lokalen Koordinaten → Welt
    lokal(obj, x, y, z) {
      const T = S.m.T; obj.updateWorldMatrix(true, false);
      return new T.Vector3(x, y, z).applyMatrix4(obj.matrixWorld);
    },
    schiff: () => S.m.PL.SHIP.g,
    // eigenes Schiff setzen und auf ein Ziel ausrichten (im Flug)
    setzeSchiff(p, ziel) {
      const P = S.lf().P; P.x = p[0]; P.y = p[1]; P.z = p[2];
      const dx = ziel[0] - p[0], dy = ziel[1] - p[1], dz = ziel[2] - p[2];
      P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); P.vx = P.vy = P.vz = 0;
      S.lf().tick(0.1);
    },
    fotoAn() {
      const F = S.m.F;
      if (!F.FOTO.an) { taste('F2'); S.lf().tick(0.03); }
      if (F.FOTO.hilfe) taste('KeyH');
      if (F.FOTO.fahrt) taste('Escape');
      return F.FOTO.an;
    },
    fotoAus() { if (S.m.F.FOTO.an) { if (S.m.F.FOTO.fahrt) taste('Escape'); taste('F2'); S.lf().tick(0.03); } },
    // Kamerapunkte setzen: [{ p: Vector3, t: Vector3, fov }]
    kamera(punkte, { dauer = 8, bezug = 'welt', welt = false } = {}) {
      const F = S.m.F;
      S.fotoAn();
      taste('KeyC');
      if (F.FOTO.bezug !== bezug) taste('KeyB');
      for (const q of punkte) { F.fotoBlick(q.p.x, q.p.y, q.p.z, q.t.x, q.t.y, q.t.z, q.fov || 50, q.roll || 0); S.lf().tick(0.05); taste('KeyP'); }      // tick(0.05) = genau ein Bild (tick rechnet in 50-ms-Schritten)
      F.FOTO.dauer = dauer;
      if (F.FOTO.welt !== welt) taste('KeyL');
      return F.FOTO.punkte.length;
    },
    // Kamera auf einen der Punkte stellen und Vorschau speichern
    async blick(name, q) {
      const F = S.m.F; S.fotoAn();
      F.fotoBlick(q.p.x, q.p.y, q.p.z, q.t.x, q.t.y, q.t.z, q.fov || 50, q.roll || 0); S.lf().tick(0.03);
      await window.__video.vorschau(name);
    },
    // Fahrt abspielen und aufnehmen (sek = Dauer + Nachlauf)
    drehen(name, sek, jedesBild, opt = {}) {
      taste('Space');
      S.res[name] = 'läuft';
      return window.__video.fahrt({ name, sek, jedesBild, ...opt }).then(r => { S.res[name] = r; return r; }, e => { S.res[name] = 'Fehler ' + e.message; });
    },
  };
  return 'ok';
})();
