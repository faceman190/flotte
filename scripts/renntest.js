// =====================================================================================
// Rennen prüfen (docs/rennen.md), im Browser am Entwicklungsserver:
//   (0, eval)(await (await fetch('/scripts/renntest.js')).text()); await RT.start();
//   await RT.boden('heimstatt'); RT.lauf();      // Bot fährt die Buggystrecke mit den echten Tasten (W, A, D, Umschalt)
//   RT.ring(); RT.lauf();                        // Bot fliegt den Ringparcours (Kurs wird gesetzt, Schub mit W)
// Der Bot lenkt nur über die Eingaben, die auch ein Spieler hat; so ist gemessen, ob die Strecke fahrbar ist und wie lange sie dauert.
// =====================================================================================
(() => {
  const imp = new Function('u', 'return import(u)');
  // dieselben Modul-Instanzen wie das Spiel (nach einem Neuladen durch Vite tragen sie ?t=)
  const url = n => { const e = performance.getEntriesByType('resource').map(r => r.name).filter(u => new URL(u).pathname === '/src/' + n + '.ts'); return e.length ? e[e.length - 1] : '/src/' + n + '.ts'; };
  const RT = window.RT = { fehler: [] };
  addEventListener('error', e => RT.fehler.push(e.message)); const ce = console.error; console.error = (...a) => { RT.fehler.push(a.map(String).join(' ').slice(0, 300)); ce(...a); };
  RT.start = async () => {
    Storage.prototype.setItem = function () {};
    [RT.ST, RT.SF, RT.R, RT.I, RT.E, RT.B, RT.AK, RT.FT, RT.TF] = await Promise.all(['game/state', 'game/surface', 'game/rennen', 'core/input', 'core/engine', 'game/rennstrecke', 'game/akademie', 'game/onfoot', 'game/testflags'].map(n => imp(url(n))));
    RT.W = (await imp(url('game/wetter'))).WETTER;
    if (!RT.ST.P?.name) RT.ST.setPlayer(RT.ST.newPlayer('Testpilot'));
    Object.assign(RT.ST.P.story ||= {}, { prolog: 'done' });
    return !!RT.R.RN;
  };
  // ohne Zeichnen vorspulen (Logik gleich, viel schneller)
  RT.tick = (s, ms = 50) => { const r = RT.E.renderer.render; RT.E.renderer.render = () => {}; try { window.__lf.tick(s, ms); } finally { RT.E.renderer.render = r; } };
  RT.boden = async (sek, art = 'dachs') => {
    RT.R.RN.ph = ''; RT.R.buggyZurueck(false); window.__lf.enterSurface(sek, { x: 0, y: 900, z: 0, yaw: 0 });
    const t = RT.B.BAHN.tore[0], P = RT.ST.P, x = t.x - t.dx * 30, z = t.z - t.dz * 30;
    // Schiff 90 m neben dem Start, Fahrzeug davor
    RT.SF.relandShip({ x: x + t.dz * 90, y: 0, z: z - t.dx * 90, yaw: 0 }, { x, z, yaw: Math.atan2(-t.dx, -t.dz) });
    RT.SF.fahrzeugSetzen(art, true, false, true, x, z, Math.atan2(-t.dx, -t.dz)); RT.SF.ROVER.active = true;
    RT.FT.footOff(); RT.ST.G.mode = 'rover'; RT.ST.G.dead = 0; RT.SF.resetRoverCamera(); RT.tick(0.3);
    return { sek: P.sector, zone: RT.R.rennZone(), prompt: RT.R.rennPrompt(), kind: RT.SF.ROVER.kind, leih: RT.SF.ROVER.leih };
  };
  RT.ring = async () => {
    if (RT.ST.P.surface || !RT.AK.AKADEMIE.root) { window.__lf.enterSector('heimstatt', {}); await new Promise(q => setTimeout(q, 2500)); }
    const A = RT.AK, r = A.AKADEMIE.rings[0], C = A.AK_MITTE, P = RT.ST.P;
    P.x = C.x + r.p.x - r.n.x * 400; P.y = C.y + r.p.y - r.n.y * 400; P.z = C.z + r.p.z - r.n.z * 400; P.vx = P.vy = P.vz = 0; RT.ST.G.mode = 'play'; RT.ST.G.dead = 0; RT.tick(0.2);
    return { zone: RT.R.rennZone(), prompt: RT.R.rennPrompt() };
  };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  let wi = 0;
  RT.steuern = (boost = true) => {
    const { RN } = RT.R, K = RT.I.keys, B = RT.B.BAHN, R = RT.SF.ROVER, P = RT.ST.P;
    for (const c of ['KeyW', 'KeyA', 'KeyD', 'KeyS', 'ShiftLeft']) K[c] = false;
    if (RN.ph !== 'rennen') { wi = 0; return; }
    const T = RT.R.rennTore(), t = T[RN.n % T.length];
    if (RT.R.torZahl() && B.id && RN.s !== 'ring') {
      // Linie: Punkt 14 m + Tempo voraus auf dem Weg; nahe am Tor das Tor selbst
      const W = B.weg, n = W.length; let best = 1e9, bi = 0; for (let i = 0; i < n; i++) { const d = Math.hypot(W[i][0] - R.x, W[i][1] - R.z); if (d < best) { best = d; bi = i; } }
      const v = Math.max(5, R.speed), vor = 9 + v * 0.6; let i = bi, rest = vor, px = R.x, pz = R.z; while (rest > 0) { const q = W[(i + 1) % n]; const l = Math.hypot(q[0] - px, q[1] - pz); if (l > rest) { px += (q[0] - px) / l * rest; pz += (q[1] - pz) / l * rest; break; } rest -= l; px = q[0]; pz = q[1]; i++; }
      const dt = Math.hypot(t.x - R.x, t.z - R.z); if (dt < vor + 10) { const u = Math.min(1, vor / Math.max(1, dt)); px = t.x + t.nx * vor * (1 - Math.min(1, dt / vor)); pz = t.z + t.nz * vor * (1 - Math.min(1, dt / vor)); }
      const a = wrap(Math.atan2(-(px - R.x), -(pz - R.z)) - R.yaw);
      if (a > 0.045) K.KeyA = true; else if (a < -0.045) K.KeyD = true;
      // Kurven voraus: so schnell, dass 7 m/s² Querbeschleunigung reichen; rechtzeitig vorher bremsen (5 m/s²)
      let vmax = 46; for (let j = -1; j < 5; j++) {
        const q = i => W[(bi + j + i + n) % n], q0 = q(0), q1 = q(1), q2 = q(2), kw = Math.abs(wrap(Math.atan2(q2[0] - q1[0], q2[1] - q1[1]) - Math.atan2(q1[0] - q0[0], q1[1] - q0[1]))) / 40, vk = Math.sqrt(7 / Math.max(kw, 0.0033)), d = Math.max(0, j) * 40;
        vmax = Math.min(vmax, Math.sqrt(vk * vk + 2 * 5 * d));
      }
      if (R.speed < vmax && Math.abs(a) < 0.9) K.KeyW = true; else if (R.speed > vmax + 1.5) K.KeyS = true;
      if (boost && Math.abs(a) < 0.35 && R.speed < vmax - 3) K.ShiftLeft = true;
      return;
    }
    const dx = t.x + t.nx * 30 - P.x, dy = t.y + t.ny * 30 - P.y, dz = t.z + t.nz * 30 - P.z, l = Math.hypot(dx, dy, dz) || 1;
    // Quertempo ausgleichen
    const wx = dx / l * 260 - P.vx * 0.55, wy = dy / l * 260 - P.vy * 0.55, wz = dz / l * 260 - P.vz * 0.55, m = Math.hypot(wx, wy, wz) || 1, ty = Math.atan2(-wx, -wz), tp = Math.asin(wy / m), s = 0.085;
    P.yaw += Math.max(-s, Math.min(s, wrap(ty - P.yaw))); P.pitch += Math.max(-s, Math.min(s, tp - P.pitch)); K.KeyW = true;
  };
  /** Rennen starten und bis zum Ende fahren (höchstens max Sekunden Spielzeit) */
  RT.lauf = (max = 400, ms = 50, boost = true) => {
    const { RN } = RT.R, log = []; if (!RT.R.rennE()) return { fehler: 'kein Start', zone: RT.R.rennZone() };
    let v = 0, n = -1, fehl = 0, vf = false, r0 = performance.now();
    for (let i = 0; i < max * 1000 / ms && RN.ph && RN.ph !== 'ende'; i++) {
      RT.steuern(boost); RT.tick(ms / 1000, ms); if (RN.n !== n) { n = RN.n; log.push(+RN.t.toFixed(1)); }
      if (RN.verfehlt > 0 && !vf) { fehl++; if (RN.s !== 'ring') RT.R.rennU(); } vf = RN.verfehlt > 0;
      v = Math.max(v, RN.s === 'ring' ? Math.hypot(RT.ST.P.vx, RT.ST.P.vy, RT.ST.P.vz) : RT.SF.ROVER.speed);
    }
    for (const c of ['KeyW', 'KeyA', 'KeyD', 'KeyS', 'ShiftLeft']) RT.I.keys[c] = false;
    return { ph: RN.ph, n: RN.n, t: +RN.t.toFixed(2), schnitt: +(RT.B.STRECKEN[RN.s].laenge / RN.t).toFixed(1), vmax: Math.round(v), fehl, erg: RN.erg, tore: log, ms: Math.round(performance.now() - r0), fehler: RT.fehler.slice(-5) };
  };
  /** mit dem Testserver verbinden (ws://localhost:2571/ws) */
  RT.online = async (name, url2 = 'ws://localhost:2571/ws') => {
    RT.N = await imp(url('game/net')); RT.ST.P.name = name; RT.ST.settings.server = url2; RT.N.connect(url2);
    for (let i = 0; i < 40 && !RT.N.isOnline(); i++) await new Promise(q => setTimeout(q, 200)); RT.tick(0.3); return [RT.N.NET.status, RT.N.NET.id];
  };
  /** in Echtzeit weiterlaufen lassen (Mehrspieler: die Uhr ist die des Servers); fahren = Bot lenkt. RT.halt() beendet */
  RT.echt = (fahren = true, bremse = 1) => {
    let last = performance.now(), an = true; const ch = new MessageChannel(); RT.halt = () => { an = false; };
    ch.port1.onmessage = () => { if (!an) return; const n = performance.now(), dt = Math.min(0.2, (n - last) / 1000); if (dt >= 0.03) { last = n; if (fahren) RT.steuern(true); if (bremse < 1 && RT.R.RN.ph === 'rennen') { const o = RT.R.RN.s === 'ring' ? RT.ST.P : RT.SF.ROVER; o.vx *= bremse; o.vz *= bremse; if (o === RT.ST.P) o.vy *= bremse; } RT.tick(dt, Math.min(50, dt * 1000)); } setTimeout(() => ch.port2.postMessage(0), 0); };
    ch.port2.postMessage(0);
  };
  /** zweiter Spieler in einem Rahmen derselben Seite; danach window.B (gleiche Befehle wie RT) */
  RT.zwei = async (src) => {
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;width:960px;height:540px;z-index:-1;border:0'; f.src = '/'; document.body.appendChild(f); await new Promise(q => f.onload = q);
    for (let i = 0; i < 25 && !f.contentWindow.__lf; i++) await new Promise(q => setTimeout(q, 1000)); await new Promise(q => setTimeout(q, 2000));
    f.contentWindow.eval(src); window.B = f.contentWindow.RT; await window.B.start(); return !!window.B;
  };
  /** ein echtes Bild, als Datei an die lokale Ablage (scratchpad sink) */
  RT.bild = async (name, b = 1920, h = 1080) => {
    window.__lf.tick(0.05); const c = document.createElement('canvas'), g = RT.E.renderer.domElement, u = document.getElementById('ui'); c.width = u.width; c.height = u.height; const x = c.getContext('2d');
    window.__lf.tick(0.016, 16); x.drawImage(g, 0, 0, c.width, c.height); x.drawImage(u, 0, 0); await fetch('http://127.0.0.1:5191/' + name + '.jpg', { method: 'POST', body: c.toDataURL('image/jpeg', 0.88) }); return [c.width, c.height];
  };
})();
