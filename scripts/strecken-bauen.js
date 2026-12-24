// =====================================================================================
// Rennstrecken auf den Planeten suchen (docs/rennen.md). Läuft im Browser am Entwicklungsserver, weil das Gelände erst dort entsteht:
//   (0, eval)(await (await fetch('/scripts/strecken-bauen.js')).text());
//   await __strecken.bereit(); const s = await __strecken.bauen('heimstatt');   // { n, laenge, tore, weg }
// Verfahren: Kostenkarte aus Hangneigung, Wasser, Lagerstätten, Wracks, Stollen und Wachdrohnen (16-m-Felder). Um die Basis herum werden
// zwölf Richtungen geprüft: ein Rundkurs, der am Rand des Plateaus beginnt, hinaus ins Gelände führt und zurückkommt. Zwischen den Ankerpunkten
// sucht A* den besten Weg. Der billigste Kurs (Kosten je Meter) gewinnt. Danach glätten und Tore setzen.
// Das Ergebnis steht fest in server/strecken.json: Alle Spieler fahren durch dieselben Tore, auch wenn ein Browser das Gelände um Zentimeter
// anders rechnet. Nach Änderungen am Gelände (terrain.ts, surface.ts) neu laufen lassen.
// =====================================================================================
(() => {
  const imp = new Function('u', 'return import(u)');
  let M = null;
  const S = {};
  S.bereit = async () => {
    Storage.prototype.setItem = function () {};
    const [ST, SF, W, SALV, FF, DUN] = await Promise.all(['game/state', 'game/surface', 'game/world', 'game/salvage', 'game/fieldfight', 'game/dungeon'].map(n => imp('/src/' + n + '.ts')));
    M = { ST, SF, W, SALV, FF, DUN };
    ST.setPlayer(ST.newPlayer('Testpilot'));
    return Object.keys(M).length;
  };
  S.M = () => M;
  // Einstellungen, mit denen die Strecken in server/strecken.json entstanden sind
  S.REZEPT = { schlacke: { hang: 0.46, rad: [520, 640, 780], anker: 5, wander: 400 }, rotfels: { hang: 0.46 } };
  /** Alle Strecken nacheinander (rund zwei Minuten); nach jeder Strecke ruft fertig(sektor, ergebnis) */
  S.alle = async (fertig, liste = ['heimstatt', 'lichtwall', 'eisgarten', 'neuhafen', 'sonnenfeld', 'kupferbucht', 'rotfels', 'schlacke']) => {
    for (const s of liste) { await fertig(s, await S.bauen(s, S.REZEPT[s])); await new Promise(q => setTimeout(q, 50)); }
  };
  const CELL = 16, HALB = 3300, N = Math.floor(2 * HALB / CELL) + 1;
  const ix = v => Math.round((v + HALB) / CELL), wx = i => -HALB + i * CELL;
  // eng = false: Planung mit Abstand zu allem; eng = true: nur, was wirklich im Weg wäre (Prüfung der geglätteten Linie)
  function kosten(eng = false, hang = 0.4) {
    const { SF, W, SALV, FF, DUN } = M, h = SF.terrainAt, K = new Float32Array(N * N);
    const stadt = W.world.stations.some(s => s.def.city), kern = stadt ? 430 : W.world.stations.some(s => s.def.model) ? 330 : 200;
    const weg = [];
    for (const a of W.world.asteroids) weg.push([a.x, a.z, a.r + (eng ? 5 : 22)]);
    for (const w of SALV.SALV.wrecks) weg.push([w.x, w.z, w.r + (eng ? 12 : 45)]);
    for (const e of DUN.dungeonEntrances()) weg.push([e.x, e.z, eng ? 22 : 45]);
    for (const f of FF.FIGHT.foes) weg.push([f.hx, f.hz, eng ? 110 : 170]);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = wx(i), z = wx(j);
      const sx = (h(x + 8, z) - h(x - 8, z)) / 16, sz = (h(x, z + 8) - h(x, z - 8)) / 16, s = Math.hypot(sx, sz);
      let k = 1 + (s / 0.16) ** 2 * 1.6;
      if (s > (eng ? 0.6 : hang)) k = Infinity;
      if (Math.hypot(x, z) < kern - (eng ? 40 : 0)) k = Infinity;
      if (k < Infinity) for (let q = 0; q < 8; q++) if (SF.liquidAt(x + Math.cos(q * 0.785) * (eng ? 11 : 26), z + Math.sin(q * 0.785) * (eng ? 11 : 26))) { k = Infinity; break; }
      K[j * N + i] = k;
    }
    for (const [ox, oz, r] of weg) for (let j = Math.max(0, ix(oz - r)); j <= Math.min(N - 1, ix(oz + r)); j++) for (let i = Math.max(0, ix(ox - r)); i <= Math.min(N - 1, ix(ox + r)); i++) if (Math.hypot(wx(i) - ox, wx(j) - oz) < r) K[j * N + i] = Infinity;
    return { K, kern };
  }
  // A* auf dem Raster (acht Richtungen)
  function weg(K, a, b, meide) {
    const G = new Float32Array(N * N).fill(Infinity), V = new Int32Array(N * N).fill(-1), zu = new Uint8Array(N * N), heap = [];
    const push = (f, k) => { heap.push([f, k]); let c = heap.length - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let c = 0; for (;;) { let m = c; const x = 2 * c + 1; if (x < heap.length && heap[x][0] < heap[m][0]) m = x; if (x + 1 < heap.length && heap[x + 1][0] < heap[m][0]) m = x + 1; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return t; };
    const s = a[1] * N + a[0], z = b[1] * N + b[0]; if (K[s] === Infinity || K[z] === Infinity) return null;
    const H = k => Math.hypot(k % N - b[0], Math.floor(k / N) - b[1]);
    G[s] = 0; push(H(s), s);
    while (heap.length) {
      const [, k] = pop(); if (zu[k]) continue; zu[k] = 1;
      if (k === z) { const p = []; for (let q = k; q >= 0; q = V[q]) p.push([wx(q % N), wx(Math.floor(q / N))]); return { p: p.reverse(), c: G[z] }; }
      const i = k % N, j = Math.floor(k / N);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const q = nj * N + ni; if (zu[q] || K[q] === Infinity) continue;
        const g = G[k] + Math.hypot(di, dj) * (K[k] + K[q]) / 2 * (meide && meide[q] ? 6 : 1);
        if (g < G[q]) { G[q] = g; V[q] = k; push(g + H(q), q); }
      }
    }
    return null;
  }
  const len = p => p.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
  // geschlossene Linie gleichmäßig neu abtasten
  function abtasten(p, d) {
    const c = [...p, p[0]], L = len(c), n = Math.round(L / d), out = []; let i = 0, at = 0;
    for (let k = 0; k < n; k++) {
      const t = k * L / n;
      for (;;) { const s = Math.hypot(c[i + 1][0] - c[i][0], c[i + 1][1] - c[i][1]); if (at + s >= t || i >= c.length - 2) { const f = s ? (t - at) / s : 0; out.push([c[i][0] + (c[i + 1][0] - c[i][0]) * f, c[i][1] + (c[i + 1][1] - c[i][1]) * f]); break; } at += s; i++; }
    }
    return out;
  }
  const glatt = (p, w) => p.map((_, i) => { let x = 0, z = 0, g = 0; for (let k = -w; k <= w; k++) { const q = p[(i + k + p.length) % p.length], f = w + 1 - Math.abs(k); x += q[0] * f; z += q[1] * f; g += f; } return [x / g, z / g]; });
  // o: { rad: [Halbmesser …], anker, wander (m), hang: steilster Hang in der Planung (0,4) } für schwieriges Gelände (Schlacke, Rotfels)
  S.bauen = async (sektor, o = {}) => {
    const AN = o.anker || 7, WA = o.wander || 288;
    // zweimal: Zahl und Plätze der Wachdrohnen richten sich nach der Gefahr des Sektors, aus dem man kommt (im Spiel immer derselbe)
    for (let q = 0; q < 2; q++) await window.__lf.enterSurface(sektor, { x: 0, y: 900, z: 0, yaw: 0 });
    const { SF } = M, h = SF.terrainAt, { K, kern } = kosten(false, o.hang), E = kosten(true).K;
    const auf = A => (x, z) => { const i = ix(x), j = ix(z); return i >= 0 && j >= 0 && i < N && j < N ? A[j * N + i] : Infinity; }, frei = auf(K), hart = auf(E);
    const startR = Math.max(kern + 70, 400), beste = [];
    for (const drehsinn of [1, -1]) for (let a = 0; a < 20; a++) for (const rad of o.rad || [620, 780, 940]) {
      const phi = a / 20 * Math.PI * 2, mx = Math.cos(phi) * (startR + rad), mz = Math.sin(phi) * (startR + rad);
      // Start am Plateau, quer zur Richtung nach außen; sechs weitere Anker auf dem Kreis, jeder darf bis 200 m zum günstigsten Feld wandern
      const an = []; let ok = true;
      for (let q = 0; q < AN && ok; q++) {
        const w = phi + Math.PI + drehsinn * q / AN * Math.PI * 2, r = rad * (q ? 1 + 0.22 * Math.sin(q * 2.4 + a) : 1), ax = mx + Math.cos(w) * r, az = mz + Math.sin(w) * r;
        let b = null, bk = Infinity;
        const S0 = q ? WA : 48;
        for (let dz = -S0; dz <= S0; dz += CELL) for (let dx = -S0; dx <= S0; dx += CELL) { let k = frei(ax + dx, az + dz); if (k === Infinity) continue; k += Math.hypot(dx, dz) / 260; if (k < bk) { bk = k; b = [ix(ax + dx), ix(az + dz)]; } }
        if (!b || Math.max(Math.abs(wx(b[0])), Math.abs(wx(b[1]))) > 3150) ok = false; else an.push(b);
      }
      if (!ok) continue;
      const linie = [], benutzt = new Uint8Array(N * N); let c = 0;
      for (let q = 0; q < AN && ok; q++) {
        const w = weg(K, an[q], an[(q + 1) % AN], benutzt); if (!w) { ok = false; break; }
        c += w.c; linie.push(...w.p.slice(0, -1));
        // schon befahrene Stellen meiden, damit sich der Kurs nicht selbst kreuzt oder zurückläuft
        for (const [x, z] of w.p.slice(3, -3)) for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const i = ix(x) + di, j = ix(z) + dj; if (i >= 0 && j >= 0 && i < N && j < N) benutzt[j * N + i] = 1; }
      }
      if (!ok) continue;
      const L = len([...linie, linie[0]]); if (L < 3300 || L > 7200) continue;
      beste.push({ linie, note: c * CELL / L + Math.abs(L - 5000) / 4000, L, phi, drehsinn });
    }
    beste.sort((a, b) => a.note - b.note);
    let gut = null; const abgelehnt = [];
    for (const kand of beste.slice(0, 40)) {
      let p = abtasten(kand.linie, 8); p = glatt(glatt(p, 5), 4);
      const g = tore(p, h, hart); if (typeof g === 'string') { abgelehnt.push(g); continue; }
      gut = { ...g, kand }; break;
    }
    if (!gut) return { fehler: 'keine Strecke', kandidaten: beste.length, abgelehnt };
    const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
    return { n: gut.tore.length, laenge: Math.round(gut.L), tore: gut.tore.map(t => [r1(t[0]), r1(t[1]), r3(t[2]), r3(t[3])]), weg: abtasten(gut.p, 40).flatMap(q => [Math.round(q[0]), Math.round(q[1])]),
      info: { note: +gut.kand.note.toFixed(2), kandidaten: beste.length, abgelehnt: abgelehnt.length, steil: +gut.steil.toFixed(2), hub: gut.hub } };
  };
  // Tore entlang der geglätteten Linie: eins je rund 330 m, dort wo es eben genug ist; das erste (Start und Ziel) auf dem Plateau mit gerader, ebener Aufstellung dahinter
  function tore(p, h, frei) {
    const n = p.length, L = len([...p, p[0]]), ds = L / n, at = i => p[((i % n) + n) % n];
    const ri = i => { const a = at(i - 2), b = at(i + 2), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    let steil = 0, lo = 1e9, hi = -1e9;
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); if (frei(a[0], a[1]) === Infinity) return 'Linie gesperrt'; steil = Math.max(steil, Math.abs(h(b[0], b[1]) - h(a[0], a[1])) / ds); lo = Math.min(lo, h(a[0], a[1])); hi = Math.max(hi, h(a[0], a[1])); }
    if (steil > 0.47) return 'zu steil ' + steil.toFixed(2);
    // Start: ebene 70 m dahinter, möglichst gerade
    let s = -1, sb = 1e9;
    for (let i = 0; i < n; i++) {
      const a = at(i); if (Math.hypot(a[0], a[1]) > 640) continue;
      const [dx, dz] = ri(i); let u = 0;
      for (let k = 0; k <= 9; k++) for (const q of [-9, 0, 9]) { const x = a[0] - dx * k * 8 - dz * q, z = a[1] - dz * k * 8 + dx * q; u = Math.max(u, Math.abs(h(x, z) - h(a[0], a[1]))); if (frei(x, z) === Infinity) u += 50; }
      const [ex, ez] = ri(i + 8), kurve = 1 - (dx * ex + dz * ez); const note = u + kurve * 6;
      if (note < sb) { sb = note; s = i; }
    }
    if (s < 0 || sb > 6) return 'kein Startplatz ' + sb.toFixed(1);
    const q = p.slice(s).concat(p.slice(0, s)), T = [], m = Math.max(10, Math.round(L / 330));
    const uneben = i => { const a = q[(i + n) % n], b = q[(i + 2) % n], c = q[(i - 2 + n) % n], l = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1, dx = (b[0] - c[0]) / l, dz = (b[1] - c[1]) / l; return { u: Math.abs(h(a[0] - dz * 11, a[1] + dx * 11) - h(a[0] + dz * 11, a[1] - dx * 11)), t: [a[0], a[1], dx, dz] }; };
    for (let k = 0; k < m; k++) {
      const i0 = Math.round(k * n / m); let b = uneben(i0);
      if (k) for (let d = -9; d <= 9; d++) { const c = uneben(i0 + d); if (c.u + Math.abs(d) * 0.12 < b.u) b = c; }
      if (b.u > 6) return 'Tor schief ' + b.u.toFixed(1);
      T.push(b.t);
    }
    return { tore: T, L, p: q, steil, hub: Math.round(hi - lo) };
  }
  window.__strecken = S;
})();
