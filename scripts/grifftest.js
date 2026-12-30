// =====================================================================================
// Grifftest: Schaut die Haut der Hände durch die Waffe? (docs/haende.md)
// Läuft im Browser auf dem Entwicklungsserver (npm run dev, Konsole der Spielseite):
//   (0, eval)(await (await fetch('/scripts/grifftest.js')).text()); await GTbereit; await GT.pruefe()
// Misst mit den echten Netzen: Jeder Hautpunkt der Hand (Hand oder Handschuh, mit allen
// Gelenken verformt wie im Bild) wird gegen ein Abstandsfeld der Waffe geprüft. Gemessen wird also an der Haut, nicht am Knochen.
//   GT.pruefe(ids)    alle Waffen (oder die genannten) mit bloßer Hand und Handschuh messen, Tabelle und Liste der Stellen über 2 mm
//   GT.bogen(ids)     Bild, rot = Haut tiefer als 1,5 mm in der Waffe
//   GT.messen(id)     Eindringtiefe und Abstand je Finger in der Haltung dieses Bildes
//   GT.loesen(id)     Griff berechnen: Handfläche anlegen, dann jeden Finger schließen, bis seine Haut die Waffe berührt
// Abstandsfeld: Raster H über die ganze Waffe; außen ist, wohin eine Kugel mit Halbmesser R von außen kommt. Schmale Schlitze und das
// hohle Innere eines Vorderschafts zählen dadurch als fest, auch wenn das Modell aus vielen offenen Teilen besteht.
// =====================================================================================
window.GTbereit = (async () => {
  if (!window.M) { (0, eval)(await (await fetch('/scripts/waffentest.js')).text()); await __feld('waffe_ka68', true); }
  if (!window.LG) window.LG = await imp('/src/game/lyraGuns.ts');
  if (!window.LAMP) { window.LAMP = new M.T3.PointLight(0xffffff, 0, 8, 1.2); M.E.scene.add(LAMP); }
  if (!window.__GEAR) window.__GEAR = (await imp('/src/data/gear.ts')).GEAR;
  if (!window.__HWD) window.__HWD = (await imp('/src/data/handwaffen.ts')).HW;      // Eigenbauten der Werkbank teilen sich Griffe (HW.griffe)
  if (!M.ST.P.gesicht) { const g = await imp('/src/data/gesicht.ts'); M.ST.P.gesicht = g.gesichtCode(g.neuesGesicht()); }
  const H = 0.0015, R = 0.005, ABZUGWEG = 0.003, T3 = M.T3, FERN = 0.05;
  const GT = window.GT = { felder: new Map() };
  const an = () => M.MA.mannyAnim(), WL = () => an().weapon;
  const FINGER = GT.FINGER = ['thumb', 'index', 'middle', 'ring', 'pinky'];

  // ---- Dreiecke der Waffe im Rahmen des Waffenknochens
  GT.dreiecke = (nurAbzug) => {
    const mount = WL().mount, inv = new T3.Matrix4(), out = []; mount.updateWorldMatrix(true, true); inv.copy(mount.matrixWorld).invert();
    const m = new T3.Matrix4(), v = new T3.Vector3();
    mount.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes.position) return; let ab = false; for (let q = o; q && q !== mount; q = q.parent) if (q.name === 'abzug') ab = true; if (nurAbzug !== undefined && ab !== nurAbzug) return;
      for (let q = o; q && q !== mount; q = q.parent) if (!q.visible) return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material; if (!mat || mat.visible === false || mat.blending === T3.AdditiveBlending || o.isSprite) return;
      if (o.isSkinnedMesh) o.skeleton.update();
      const g = o.geometry, p = g.attributes.position, n = p.count, P = new Float32Array(n * 3); m.multiplyMatrices(inv, o.matrixWorld);
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(m); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
      const ix = g.index ? g.index.array : null, r = g.drawRange, a = r.start, e = Math.min(ix ? ix.length : n, r.start + r.count);
      for (let i = a; i + 2 < e; i += 3) for (let k = 0; k < 3; k++) { const j = (ix ? ix[i + k] : i + k) * 3; out.push(P[j], P[j + 1], P[j + 2]); }
    });
    return new Float32Array(out);
  };

  // ---- Abstand Punkt – Dreieck (Quadrat)
  function pd(px, py, pz, t, o) {
    const ax = t[o], ay = t[o + 1], az = t[o + 2], abx = t[o + 3] - ax, aby = t[o + 4] - ay, abz = t[o + 5] - az, acx = t[o + 6] - ax, acy = t[o + 7] - ay, acz = t[o + 8] - az;
    let x = px - ax, y = py - ay, z = pz - az; const d1 = abx * x + aby * y + abz * z, d2 = acx * x + acy * y + acz * z; const q = (u, w) => { const a = x - abx * u - acx * w, b = y - aby * u - acy * w, c = z - abz * u - acz * w; return a * a + b * b + c * c; };
    if (d1 <= 0 && d2 <= 0) return q(0, 0);
    const bb = abx * abx + aby * aby + abz * abz, cc = acx * acx + acy * acy + acz * acz, bc = abx * acx + aby * acy + abz * acz;
    const d3 = d1 - bb, d4 = d2 - bc; if (d3 >= 0 && d4 <= d3) return q(1, 0);
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return q(d1 / (d1 - d3), 0);
    const d5 = d1 - bc, d6 = d2 - cc; if (d6 >= 0 && d5 <= d6) return q(0, 1);
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return q(0, d2 / (d2 - d6));
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return q(1 - w, w); }
    const s = va + vb + vc; if (!(s > 0)) return Math.min(q(0, 0), q(1, 0), q(0, 1)); return q(vb / s, vc / s);
  }
  // Quadrat-Abstandstransformation (Felzenszwalb) in Rasterschritten
  function edt(f, nx, ny, nz) {
    const N = Math.max(nx, ny, nz), d = new Float32Array(N), v = new Int32Array(N), z = new Float32Array(N + 1), g = new Float32Array(N);
    const zeile = (o, s, n) => { let k = -1; for (let q = 0; q < n; q++) { const fq = f[o + q * s]; g[q] = fq; if (fq > 1e8) continue; let x = -Infinity; while (k >= 0) { x = (fq + q * q - g[v[k]] - v[k] * v[k]) / (2 * (q - v[k])); if (x <= z[k]) k--; else break; } if (k < 0) x = -Infinity; k++; v[k] = q; z[k] = x; z[k + 1] = Infinity; }
      if (k < 0) return; let j = 0; for (let q = 0; q < n; q++) { while (z[j + 1] < q) j++; d[q] = (q - v[j]) * (q - v[j]) + g[v[j]]; } for (let q = 0; q < n; q++) f[o + q * s] = d[q]; };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) zeile((k * ny + j) * nx, 1, nx);
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) zeile(k * ny * nx + i, nx, ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) zeile(j * nx + i, nx * ny, nz);
    return f;
  }
  /** Abstandsfeld aus Dreiecken: s(x, y, z) in m, außen positiv, innen negativ */
  GT.feld = (t) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < t.length; i++) { const k = i % 3; if (t[i] < lo[k]) lo[k] = t[i]; if (t[i] > hi[k]) hi[k] = t[i]; }
    const rd = 2 * R + 3 * H; for (let k = 0; k < 3; k++) { lo[k] -= rd; hi[k] += rd; }
    const nx = Math.ceil((hi[0] - lo[0]) / H) + 1, ny = Math.ceil((hi[1] - lo[1]) / H) + 1, nz = Math.ceil((hi[2] - lo[2]) / H) + 1, n = nx * ny * nz, sy = nx, sz = nx * ny;
    const u = new Float32Array(n).fill(1e9), B = 1.75 * H, B2 = B * B;
    for (let o = 0; o < t.length; o += 9) {
      const a = [0, 0, 0], e = [0, 0, 0]; for (let k = 0; k < 3; k++) { a[k] = Math.max(0, Math.ceil((Math.min(t[o + k], t[o + 3 + k], t[o + 6 + k]) - B - lo[k]) / H)); e[k] = Math.floor((Math.max(t[o + k], t[o + 3 + k], t[o + 6 + k]) + B - lo[k]) / H); }
      const x1 = t[o + 3] - t[o], y1 = t[o + 4] - t[o + 1], z1 = t[o + 5] - t[o + 2], x2 = t[o + 6] - t[o], y2 = t[o + 7] - t[o + 1], z2 = t[o + 8] - t[o + 2];
      let mx = y1 * z2 - z1 * y2, my = z1 * x2 - x1 * z2, mz = x1 * y2 - y1 * x2; const l = Math.hypot(mx, my, mz); if (l > 1e-14) { mx /= l; my /= l; mz /= l; } else mx = my = mz = 0;
      const e0 = mx * t[o] + my * t[o + 1] + mz * t[o + 2];
      for (let k = a[2]; k <= e[2]; k++) { const pz = lo[2] + k * H; for (let j = a[1]; j <= e[1]; j++) { const py = lo[1] + j * H; for (let i = a[0]; i <= e[0]; i++) { const px = lo[0] + i * H, c = mx * px + my * py + mz * pz - e0; if (c * c > B2) continue; const q = k * sz + j * sy + i, w = pd(px, py, pz, t, o) / (H * H); if (w < u[q]) u[q] = w; } } }
    }
    for (let i = 0; i < n; i++) if (u[i] > 3.1) u[i] = 1e9;
    edt(u, nx, ny, nz); for (let i = 0; i < n; i++) u[i] = Math.sqrt(u[i]);      // Rasterschritte
    const r = R / H, frei = new Uint8Array(n), st = []; const rein = (q) => { if (!frei[q] && u[q] >= r) { frei[q] = 1; st.push(q); } };
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (!i || !j || !k || i === nx - 1 || j === ny - 1 || k === nz - 1) rein(k * sz + j * sy + i);
    while (st.length) { const q = st.pop(), i = q % nx, j = ((q / nx) | 0) % ny, k = (q / sz) | 0; if (i) rein(q - 1); if (i < nx - 1) rein(q + 1); if (j) rein(q - sy); if (j < ny - 1) rein(q + sy); if (k) rein(q - sz); if (k < nz - 1) rein(q + sz); }
    // Rand der freien Kugeln: s(p) = max(Halbmesser der Kugel − Abstand); tief innen nur der Abstand zum freien Bereich
    const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = frei[i] ? 0 : 1e9; edt(c, nx, ny, nz);
    const W = Math.ceil(r + 2.6), off = []; for (let k = -W; k <= W; k++) for (let j = -W; j <= W; j++) for (let i = -W; i <= W; i++) { const l = Math.hypot(i, j, k); if (l <= r + 2.6) off.push([l, i, j, k]); } off.sort((a, b) => a[0] - b[0]);
    const s = new Float32Array(n);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = k * sz + j * sy + i; if (frei[q]) { s[q] = u[q]; continue; } const g = Math.sqrt(c[q]); let b = r - g; s[q] = b; if (g > r + 1.5) continue;
      for (const [l, x, y, z] of off) { if (l < g - 1e-4) continue; if (r + 2 - l < b) break; const I = i + x, J = j + y, K = k + z; if (I < 0 || J < 0 || K < 0 || I >= nx || J >= ny || K >= nz) continue; const m = K * sz + J * sy + I; if (frei[m]) { const w = u[m] - l; if (w > b) b = w; } } s[q] = Math.min(b, u[q]); }
    for (let i = 0; i < n; i++) s[i] *= H;
    const at = (x, y, z) => { x = (x - lo[0]) / H; y = (y - lo[1]) / H; z = (z - lo[2]) / H; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i >= nx - 1 || j >= ny - 1 || k >= nz - 1) return FERN; x -= i; y -= j; z -= k; const q = k * sz + j * sy + i;
      const a = s[q] + (s[q + 1] - s[q]) * x, b = s[q + sy] + (s[q + sy + 1] - s[q + sy]) * x, d = s[q + sz] + (s[q + sz + 1] - s[q + sz]) * x, e = s[q + sz + sy] + (s[q + sz + sy + 1] - s[q + sz + sy]) * x; const f = a + (b - a) * y; return f + (d + (e - d) * y - f) * z; };
    return { at, lo, hi, n: [nx, ny, nz], tri: t.length / 9 };
  };

  // ---- Haut: Netz der Hand oder des Handschuhs, Punkte je Seite und Finger
  GT.netz = () => { let f = null; an().model.traverse((o) => { if (o.isSkinnedMesh && o.visible && o.skeleton.bones.length === 74 && o.geometry.attributes.position.count > 8000) f = o; }); return f; };
  const haut = new WeakMap();
  GT.haut = (mesh) => {
    let h = haut.get(mesh); if (h) return h; const g = mesh.geometry, p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = p.count;
    // Namen: Halbgelenke heißen in HandSkelett nicht – sie folgen einem Gelenk, das über die Bindelage gefunden wird
    const sk = mesh.skeleton, namen = sk.bones.map((b) => b.name), von = new Map((sk.halb || []).map((x) => [x.b, x.von.name])); sk.bones.forEach((b, i) => { if (von.has(b)) namen[i] = von.get(b); });
    h = { n, namen, P: new Float32Array(n * 3), I: new Uint8Array(n * 4), W: new Float32Array(n * 4), l: {}, r: {} };
    for (const s of ['l', 'r']) { for (const f of FINGER) h[s][f] = []; h[s].hand = []; }
    for (let i = 0; i < n; i++) { h.P[i * 3] = p.getX(i); h.P[i * 3 + 1] = p.getY(i); h.P[i * 3 + 2] = p.getZ(i); const z = {}; let arm = 0, seite = 'l';
      for (let k = 0; k < 4; k++) { const j = si.getComponent(i, k), w = sw.getComponent(i, k); h.I[i * 4 + k] = j; h.W[i * 4 + k] = w; if (!w) continue; const N = namen[j]; seite = N.endsWith('_r') ? 'r' : 'l'; const m = /^(thumb|index|middle|ring|pinky)_0/.exec(N); if (m) z[m[1]] = (z[m[1]] || 0) + w; else if (/arm/.test(N)) arm += w; }
      const b = Object.entries(z).sort((a, c) => c[1] - a[1])[0]; if (b && b[1] > 0.5) h[seite][b[0]].push(i); else if (arm < 0.3) h[seite].hand.push(i); }
    haut.set(mesh, h); return h;
  };
  // Gelenkmatrizen im Rahmen der Waffe (64 Bit, unabhängig vom Ort in der Welt)
  const _i = new T3.Matrix4(), _m = new T3.Matrix4();
  GT.gelenke = (mesh, vor) => { const sk = mesh.skeleton; sk.update(); _i.copy(WL().mount.matrixWorld).invert(); if (vor) _i.premultiply(vor); return sk.bones.map((b, k) => _m.multiplyMatrices(_i, b.matrixWorld).multiply(sk.boneInverses[k]).toArray()); };
  GT.punkt = (h, B, i, o) => { const x = h.P[i * 3], y = h.P[i * 3 + 1], z = h.P[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let k = 0; k < 4; k++) { const w = h.W[i * 4 + k]; if (!w) continue; const m = B[h.I[i * 4 + k]]; X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); Y += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]); } o[0] = X; o[1] = Y; o[2] = Z; return o; };
  const _p = [0, 0, 0];
  /** tiefster Punkt (kleinster Abstand) einer Punktliste, in m */
  GT.tief = (F, h, B, l) => { let d = FERN; for (const i of l) { GT.punkt(h, B, i, _p); const s = F.at(_p[0], _p[1], _p[2]); if (s < d) d = s; } return d; };

  /** Waffe anlegen und Haltung einnehmen */
  GT.nimm = async (id, o = {}) => { const m = M.INP.mouse; M.ST.P.gear.waffe = 'waffe_' + id; if (o.handschuh) M.ST.P.gear.handschuh = 'hand_takt'; else delete M.ST.P.gear.handschuh; M.AV.VIEW.tp = true; m.right = o.aim !== false; m.down = false; const L = LG.LYRA_ITEM['waffe_' + id]; for (let i = 0; i < 250 && L && !LG.lyraGunReady(L); i++) await new Promise((r) => setTimeout(r, 30)); tk(o.n || 70); for (let i = 0; i < 200 && GT.netz()?.name !== (o.handschuh ? 'fig_handschuh' : 'fig_haende'); i++) { await new Promise((r) => setTimeout(r, 30)); tk(1); }      // Netz der richtigen Hand abwarten
    tk(3); };
  GT.holeFeld = (id) => { let F = GT.felder.get(id); if (!F) { F = GT.feld(GT.dreiecke()); F.zeige = F; const a = GT.dreiecke(true);
      if (a.length) { // Zeigefinger: Der Abzug gibt nach, der Finger darf ihn ABZUGWEG weit eindrücken. Ziel der Fingerkuppe ist die Vorderseite des Abzugs
        const A = GT.feld(a), G = GT.feld(GT.dreiecke(false)), zm = A.lo[2] * 0.6 + A.hi[2] * 0.4; let x = -1; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i + 2] - zm) < 0.005 && a[i] > x) x = a[i];
        F.zeige = { at: (X, Y, Z) => Math.min(G.at(X, Y, Z), A.at(X, Y, Z) + ABZUGWEG), ziel: [x, 0, zm] }; }
      GT.felder.set(id, F); if (GT.felder.size > 2) GT.felder.delete(GT.felder.keys().next().value); } return F; };
  /** misst die Haltung dieses Bildes: je Seite und Finger [Tiefe mm (positiv = durch die Waffe), Punkte tiefer als 1,5 mm] */
  GT.messen = (id) => { const F = GT.holeFeld(id), mesh = GT.netz(), h = GT.haut(mesh); an().model.updateMatrixWorld(true); const B = GT.gelenke(mesh), out = {}; for (const s of ['l', 'r']) { out[s] = {}; for (const f of [...FINGER, 'hand']) { let d = FERN, n = 0; const G = s === 'r' && f === 'index' ? F.zeige : F; for (const i of h[s][f]) { GT.punkt(h, B, i, _p); const a = G.at(_p[0], _p[1], _p[2]); if (a < d) d = a; if (a < -0.0015) n++; } out[s][f] = [+(-d * 1000).toFixed(1), n]; } } return out; };

  // =================================================================================== Griff berechnen
  // Alles im Rahmen der Waffe. Haut darf TOL tief hinein (Fingerkuppen geben nach, so bleibt kein Spalt).
  const TOL = GT.TOL = 0.0007, V3 = T3.Vector3, Q4 = T3.Quaternion, M4 = T3.Matrix4, EINS = new V3(1, 1, 1);
  const REIHE = ['thumb', 'index', 'middle', 'ring', 'pinky'];
  /** Rechenmodell einer Hand: Gelenke und Hautpunkte im Rahmen der Hand; basis = Grundhaltung (WeaponLayer.griffBasis) */
  GT.modell = (s, basis) => {
    const wl = WL(), G = s === 'l' ? wl.griffL : wl.griffR, mesh = GT.netz(), h = GT.haut(mesh), sk = mesh.skeleton, null_ = [0, 0, 0, 0, 0, 0, 1, ...Array(24).fill(0)];
    const alt = [G.d, G.basis, G.basis2]; G.set(null_, basis); G.finger_(1); G.d = alt[0]; G.basis = alt[1]; G.basis2 = alt[2];
    sk.update(); const hi = G.hand.matrixWorld.clone().invert(), st = sk.bones.map((b, k) => new M4().multiplyMatrices(hi, b.matrixWorld).multiply(sk.boneInverses[k])), halb = new Map((sk.halb || []).map((x) => [x.von, x]));
    // Haut am Übergang zur Hand (Schwimmhaut am Daumen, Knöchel) bewegt sich mit dem Finger mit und zählt deshalb zu ihm
    const rand = REIHE.map(() => []), innenHand = []; for (const q of h[s].hand) { const w = [0, 0, 0, 0, 0]; for (let z = 0; z < 4; z++) { const m = h.W[q * 4 + z] ? /^(thumb|index|middle|ring|pinky)_0/.exec(h.namen[h.I[q * 4 + z]]) : null; if (m) w[REIHE.indexOf(m[1])] += h.W[q * 4 + z]; } const i = w.indexOf(Math.max(...w)); if (w[i] > 0.12) rand[i].push(q); else innenHand.push(q); }
    const mdl = { s, G, h, st, hand: innenHand, f: [] };
    G.finger.forEach((F, i) => {
      const P0 = new M4().multiplyMatrices(hi, F.b[0].parent.matrixWorld), idx = F.b.map((b) => [sk.bones.indexOf(b), halb.has(b) ? sk.bones.indexOf(halb.get(b).b) : -1]), kern = h[s][REIHE[i]].length, l = h[s][REIHE[i]].concat(rand[i]), teil = new Uint8Array(l.length), auf = new Uint8Array(l.length);
      // Beugung der Grundhaltung gegenüber der Ruhehaltung (für die Anschläge der Gelenke)
      const bf = F.b.map((b, j) => { const q = F.ruhe[j].clone().invert().multiply(basis.finger[i][j]); return 2 * Math.atan2(q.x * F.ax[j].x + q.y * F.ax[j].y + q.z * F.ax[j].z, q.w); });
      const E = { i, F, P0, idx, l, teil, auf, bf, ruheH: F.b.map((b) => halb.get(b)?.ruhe), n: h.n };
      const c = F.b.map((b) => new V3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(hi)), pn = new V3(0, s === 'l' ? 1 : -1, 0), quer = new V3().setFromMatrixPosition(G.finger[4].b[0].matrixWorld).applyMatrix4(hi).sub(new V3().setFromMatrixPosition(G.finger[1].b[0].matrixWorld).applyMatrix4(hi)).normalize();
      // Teil (Glied 0..2) und Innenseite: Lage des Punkts zur Beugeachse seines Gelenks
      const BM = st.map((m) => m.toArray()), p = [0, 0, 0], v = new V3(), dir = [c[1].clone().sub(c[0]), c[2].clone().sub(c[1]), new V3().subVectors(c[2], c[1])], innen = F.b.map((b, j) => new V3().crossVectors(F.ax[j].clone().transformDirection(new M4().multiplyMatrices(hi, b.matrixWorld)), dir[j].clone().normalize()).normalize());
      l.forEach((q, k) => { GT.punkt(h, BM, q, p); const w = [0, 0, 0]; for (let z = 0; z < 4; z++) for (let j = 0; j < 3; j++) if (h.I[q * 4 + z] === idx[j][0] || h.I[q * 4 + z] === idx[j][1]) w[j] += h.W[q * 4 + z]; const j = w[2] > 0.5 ? 2 : w[1] >= w[0] ? 1 : 0; teil[k] = j; v.set(p[0], p[1], p[2]).sub(c[j]); const L = dir[j].length(), a = v.dot(dir[j]) / (L * L); auf[k] = k < kern && v.dot(innen[j]) > 0.0035 && a > 0.12 && a < 0.95 ? 1 : 0; });
      E.B = st.map((m) => m.toArray()); mdl.f.push(E);
    });
    return mdl;
  };
  const _w = [new M4(), new M4(), new M4()], _l = new M4(), _qq = new Q4(), _qh = new Q4(), _t = new M4();
  /** Fingerhaut für die Winkel a (seitlich, drei Gelenke): Matrizen der Gelenke im Rahmen der Waffe */
  const fingerB = (mdl, E, basis, a, H) => { const sk = GT.netz().skeleton; let P = E.P0; for (let j = 0; j < 3; j++) { mdl.G.gelenk(E.i, j, basis, a, 0, _qq, E.i ? 0 : a[4] || 0); const b = E.F.b[j]; const [k, kh] = E.idx[j]; if (kh >= 0) { _l.compose(b.position, _qh.copy(E.ruheH[j]).slerp(_qq, 0.5), EINS); E.B[kh] = _t.multiplyMatrices(P, _l).premultiply(H).multiply(sk.boneInverses[kh]).toArray(); } _l.compose(b.position, _qq, EINS); _w[j].multiplyMatrices(P, _l); E.B[k] = _t.multiplyMatrices(H, _w[j]).multiply(sk.boneInverses[k]).toArray(); P = _w[j]; } return E.B; };
  const feste = (mdl, E, H) => { const weg = new Set(E.idx.flat()); mdl.st.forEach((m, k) => { if (!weg.has(k)) E.B[k] = _t.multiplyMatrices(H, m).toArray(); }); };
  const _g = [[], [], []];
  /** Finger bewerten: tief = kleinster Abstand aller Hautpunkte (mm), spalt = Abstand der Innenseite je Glied (mm) */
  const pruefe = (mdl, E, basis, a, H, F, ab = 0, dicht = 1) => { const B = fingerB(mdl, E, basis, a, H), h = mdl.h, p = _p; let t = 50; _g[0].length = _g[1].length = _g[2].length = 0; for (let k = 0; k < E.l.length; k += dicht) { if (E.teil[k] < ab) continue; GT.punkt(h, B, E.l[k], p); const s = F.at(p[0], p[1], p[2]) * 1000; if (s < t) t = s; if (E.auf[k]) _g[E.teil[k]].push(s); } return t; };
  const spalt = () => _g.map((g) => { if (!g.length) return 0; g.sort((x, y) => x - y); const n = Math.max(3, g.length * 0.2 | 0); let z = 0; for (let i = 0; i < n && i < g.length; i++) z += Math.max(0, Math.min(26, g[i])); return z / Math.min(n, g.length); });
  // Anschläge: Beugung gegenüber der Ruhehaltung
  const MIN = [[-0.6, -0.35, -0.3], [-0.45, 0, 0]], MAX = [[1.0, 1.0, 1.2], [1.6, 1.85, 1.25]];
  const klemm = (E, a) => { const z = E.i ? 1 : 0; a[0] = Math.max(E.i ? -0.16 : -1, Math.min(E.i ? 0.16 : 1, a[0])); for (let j = 0; j < 3; j++) a[j + 1] = Math.max(MIN[z][j] - E.bf[j], Math.min(MAX[z][j] - E.bf[j], a[j + 1])); return a; };
  /** Mustersuche */
  const suche = (f, x, sch, mal = 5) => { let e = f(x); for (let r = 0; r < mal; r++) { for (let z = 0, gut = true; gut && z < 12; z++) { gut = false; for (let i = 0; i < x.length; i++) for (const v of [1, -1]) { const y = x.slice(); y[i] += v * sch[i]; const k = f(y); if (k < e - 1e-6) { e = k; x = y; gut = true; break; } } } sch = sch.map((s) => s * 0.45); } return [x, e]; };
  /** schließen von offen: jedes Gelenk hält, sobald die Haut davor anliegt. einzeln: erst das Grundgelenk mit gestrecktem Finger, dann die
   *  weiteren (der Finger legt sich seitlich an und dann vorn herum); sonst alle Gelenke zugleich (der Finger rollt sich ein) */
  const schliessen = (mdl, E, basis, H, F, N, dicht, einzeln) => { const tol = TOL * 1000, auf = klemm(E, [0, -9, -9, -9]), zu = klemm(E, [0, 9, 9, 9]), a = auf.slice(); if (einzeln) { a[2] = Math.min(zu[2], auf[2] + 0.15); a[3] = Math.min(zu[3], auf[3] + 0.1); }
    for (let ab = 0; ab < 3; ab++) { const s = a.slice(); for (let k = 1; k <= N; k++) { const v = a.slice(); for (let j = ab; j < (einzeln ? ab + 1 : 3); j++) v[j + 1] = einzeln ? s[j + 1] + (zu[j + 1] - s[j + 1]) * k / N : Math.max(a[j + 1], auf[j + 1] + (zu[j + 1] - auf[j + 1]) * k / N * (j === 2 ? 0.8 : 1)); if (pruefe(mdl, E, basis, v, H, F, einzeln ? 0 : ab, dicht) < -tol) break; for (let j = 0; j < 4; j++) a[j] = v[j]; } } return a; };
  /** Daumen soll nach vorn zeigen (x = Lauf), nicht abstehen: Richtung des zuletzt bewerteten Daumens */
  const daumenVor = (H) => { const p = _w[0].elements, q = _w[2].elements, m = H.elements, x = q[12] - p[12], y = q[13] - p[13], z = q[14] - p[14], l = Math.hypot(x, y, z); return Math.max(0, 0.75 - (m[0] * x + m[4] * y + m[8] * z) / l) ** 2; };
  const DAUMEN = [-0.9, -0.45, 0, 0.45, 0.9].flatMap((x) => [[x, 0, 0, 0], [x, 0.4, 0.3, 0.2], [x, -0.4, -0.1, 0], [x, 0.8, 0.2, 0.2]]);
  const ABZUG = []; for (const x of [-0.12, 0, 0.12]) for (const g of [-0.35, -0.1, 0.15, 0.4, 0.65]) for (const m of [-0.5, -0.2, 0.1, 0.4, 0.7]) for (const e of [-0.2, 0.2]) ABZUG.push([x, g, m, e]);
  /** Abstand der Fingerkuppe (Mitte der Innenseite des Endglieds) vom Abzug in mm */
  const zumZiel = (mdl, E, F) => { if (!F.ziel) return null; if (!E.kuppe) E.kuppe = E.l.filter((q, k) => E.auf[k] && E.teil[k] === 2); let x = 0, y = 0, z = 0; for (const q of E.kuppe) { GT.punkt(mdl.h, E.B, q, _p); x += _p[0]; y += _p[1]; z += _p[2]; } const n = E.kuppe.length; return Math.hypot(x / n - F.ziel[0], y / n - F.ziel[1], z / n - F.ziel[2]) * 1000; };
  const abzugK = (t, s, y, d) => 14 * tiefK(-t) + (d === null ? 0.4 * s[2] ** 2 : 0.25 * d * d) + 4 * (y[1] ** 2 + y[2] ** 2 + y[3] ** 2) + 20 * y[0] ** 2;
  const abzugStart = (mdl, E, basis, H, F, dicht) => { let b = null; for (const d of ABZUG) { const y = klemm(E, d.slice()), t = pruefe(mdl, E, basis, y, H, F, 0, dicht), k = abzugK(t, spalt(), y, zumZiel(mdl, E, F)); if (!b || k < b[1]) b = [y, k]; } return b; };
  /** Kuppe soll seitlich am Vorderschaft liegen, nicht vor seiner Stirnseite: Anteil der Laufrichtung an der Richtung zur Oberfläche */
  const stirn = (mdl, E, F) => { if (!F.quer) return 0; if (!E.kuppe) E.kuppe = E.l.filter((q, k) => E.auf[k] && E.teil[k] === 2); let e = 0; for (const T of [E.kuppe, E.mitte || (E.mitte = E.l.filter((q, k) => E.auf[k] && E.teil[k] === 1))]) { let x = 0, y = 0, z = 0, n = 0; for (let i = 0; i < T.length; i += 4) { GT.punkt(mdl.h, E.B, T[i], _p); x += _p[0]; y += _p[1]; z += _p[2]; n++; } x /= n; y /= n; z /= n; const g = [F.at(x + 0.003, y, z) - F.at(x - 0.003, y, z), F.at(x, y + 0.003, z) - F.at(x, y - 0.003, z), F.at(x, y, z + 0.003) - F.at(x, y, z - 0.003)]; e += Math.max(0, Math.abs(g[0]) / (Math.hypot(...g) || 1) - 0.5) ** 2; if (F.vorn) e += (Math.max(0, x - F.vorn + 0.009) * 100) ** 2; } return 140 * e; };
  /** Güte der Finger für eine Handlage (grob, für die Suche der Lage) */
  const fingerGuete = (mdl, basis, H, F, l, abzug) => { let e = 0; for (const i of l) { const E = mdl.f[i]; feste(mdl, E, H); if (i === 1 && abzug) { e += abzugStart(mdl, E, basis, H, F.zeige || F, 9)[1]; continue; } if (!i) { let b = 1e9; for (const d of DAUMEN) { const y = klemm(E, d.slice()), t = pruefe(mdl, E, basis, y, H, F, 0, 5), s = spalt(), k = 20 * tiefK(-t) + 0.25 * (s[0] ** 2 + s[1] ** 2 + s[2] ** 2) + 3 * d[0] ** 2 + 120 * daumenVor(H); if (k < b) b = k; } e += b; continue; }
      let g = 1e9; for (const z of [false, true]) { const a = schliessen(mdl, E, basis, H, F, 9, 5, z), t = pruefe(mdl, E, basis, a, H, F, 0, 5), s = spalt(), f1 = a[2] + E.bf[1]; g = Math.min(g, 20 * tiefK(-t) + (i === 1 ? 0.8 : 1) * (0.5 * s[0] ** 2 + 0.6 * s[1] ** 2 + 0.6 * s[2] ** 2) + 6 * Math.max(0, f1 - 1.5) ** 2 + 8 * Math.max(0, 0.2 - f1) ** 2 + stirn(mdl, E, F)); } e += g; } return e; };
  GT.guete = fingerGuete;
  /** einen Finger schließen. art: greif (um den Griff), nah (nah an der Haltung des Clips), kuppe (nur die Kuppe soll anliegen) */
  /** (o.finger: derselbe Weg für einen anderen Finger, etwa den Zeigefinger gestreckt neben dem Abzug.) Daumen um den Griff: mit Drehung um die Längsachse (5. Winkel). o.ziel: dort liegt die Mitte seiner Kuppe, o.richt: dorthin zeigt sein Endglied (Rahmen der Waffe) */
  /** Fenster im Vorderschaft gelten als geschlossen: [x0, x1, z0, z1, halbe Breite] */
  GT.glatt = (F, g) => { if (!g || F.glatt) return F; const [x0, x1, z0, z1, b] = g; return { ...F, glatt: true, at: (x, y, z) => { const p = Math.max(x0 - x, x - x1), q = Math.abs(y) - b, r = Math.max(z0 - z, z - z1), a = Math.max(p, 0), c = Math.max(q, 0), d = Math.max(r, 0); return Math.min(F.at(x, y, z), Math.hypot(a, c, d) + Math.min(0, Math.max(p, q, r))); } }; };
  /** o.gerade: Der Daumen bleibt gestreckt. Richtung der drei Glieder untereinander gleich, Gewicht dieses Anteils */
  const krumm = (H) => { let e = 0; for (let j = 0; j < 2; j++) { const a = _w[j].elements, b = _w[j + 1].elements; e += Math.max(0, 0.985 - (a[0] * b[0] + a[1] * b[1] + a[2] * b[2])); } return e; };
  GT.daumen = (mdl, basis, H, F, o) => { const E = mdl.f[o.finger || 0], D = !o.finger; if (o.glatt) F = GT.glatt(F, o.glatt); feste(mdl, E, H); E.kuppe ||= E.l.filter((q, k) => E.auf[k] && E.teil[k] === 2); const R = new V3().fromArray(o.richt).normalize(), v = new V3();
    const kl = (a) => { const y = klemm(E, a.slice()); if (D) y[0] = Math.max(-1.3, Math.min(1.3, a[0])); y[4] = D ? Math.max(-1.3, Math.min(1.3, a[4])) : 0; return y; };
    const kosten = (a) => { const y = kl(a); let z = 0; for (let k = 0; k < 5; k++) z += Math.abs(a[k] - y[k]); const t = pruefe(mdl, E, basis, y, H, F, 0, o.grob ? 5 : 1), sp = spalt(), tief = Math.max(0, -t - TOL * 1000), d = zumZiel(mdl, E, { ziel: o.ziel }); v.setFromMatrixColumn(_w[2], 0).transformDirection(H).multiplyScalar(mdl.s === 'l' ? 1 : -1);
      return 60 * tief * tief + 500 * z + (o.eng || [0.5, 0.8, 1.2]).reduce((s, g, j) => s + g * sp[j] ** 2, 0) + (o.zug ?? 0.12) * d * d + 60 * (1 - v.dot(R)) + (o.gerade ? o.gerade * krumm(H) : 0) + 3 * (y[0] ** 2 + y[4] ** 2) + 4 * y[1] ** 2 + 5 * (y[2] ** 2 + y[3] ** 2) + (D ? 150 * (Math.max(0, -y[2] - 0.05) ** 2 + Math.max(0, -y[3] - 0.05) ** 2) : 0); };
    if (o.grob) { let b = null; for (const s of o.start) { const r = suche(kosten, kl(s), [0.3, 0.3, 0.3, 0.25, 0.35], 2); if (!b || r[1] < b[1]) b = r; } return { e: b[1], a: b[0] }; }
    let best = null; for (const s of o.start || []) { const r = suche(kosten, kl(s), [0.25, 0.25, 0.25, 0.2, 0.3], 4); if (!best || r[1] < best[1]) best = r; }
    for (const x of [-0.8, -0.3, 0.3, 0.8]) for (const r of [-0.9, 0, 0.9]) for (const b of [0, 0.5]) { const s = suche(kosten, kl([x, b * 0.4, b, b, r]), [0.25, 0.25, 0.25, 0.2, 0.3], 4); if (!best || s[1] < best[1]) best = s; }
    const a = kl(suche(kosten, best[0], [0.06, 0.06, 0.06, 0.06, 0.08], 4)[0]), t = pruefe(mdl, E, basis, a, H, F); return { a, t, sp: spalt(), ziel: zumZiel(mdl, E, { ziel: o.ziel }), e: best[1] }; };
  GT.finger = (mdl, i, basis, H, F, art, nachbar) => {
    const E = mdl.f[i], tol = TOL * 1000; feste(mdl, E, H);
    const kosten = (a) => { const y = klemm(E, a.slice()); let z = 0; for (let k = 0; k < 4; k++) z += Math.abs(a[k] - y[k]); const t = pruefe(mdl, E, basis, y, H, F), sp = spalt(), tief = Math.max(0, -t - tol), f = [1, 2, 3].map((j) => y[j] + E.bf[j - 1]);
      let e = 60 * tief * tief + 500 * z + (y[0] / 0.12) ** 2 * (i ? 1 : 0.12);
      if (!i) e += 120 * daumenVor(H); else if (art === 'greif') e += stirn(mdl, E, F);
      if (nachbar) e += 9 * ((f[0] - nachbar[0]) ** 2 + (f[1] - nachbar[1]) ** 2 + (f[2] - nachbar[2]) ** 2) / 0.16;
      if (art === 'greif') e += 0.5 * sp[0] ** 2 + 0.8 * sp[1] ** 2 + sp[2] ** 2 + (i ? 3 * ((f[2] - 0.55 * f[1]) / 0.3) ** 2 : 0.6 * (y[1] ** 2 + y[2] ** 2 + y[3] ** 2) * 4);
      else if (art === 'kuppe') e += abzugK(9, sp, [0, 0, 0, 0], zumZiel(mdl, E, F)) + 1 * (y[1] ** 2 + y[2] ** 2 + y[3] ** 2) * 3; else e += 0.1 * (sp[0] ** 2 + sp[1] ** 2 + sp[2] ** 2) + 5 * (y[1] ** 2 + y[2] ** 2 + y[3] ** 2) * 4; return e; };
    const start = [[0, 0, 0, 0]];
    if (art === 'greif') { const auf = klemm(E, [0, -9, -9, -9]); start.push(schliessen(mdl, E, basis, H, F, 28, 1), schliessen(mdl, E, basis, H, F, 28, 1, true));
      start.push([0, auf[1] + 0.5, auf[2] + 0.6, auf[3] + 0.35]); }
    if (i === 1 && art === 'nah') start.push(abzugStart(mdl, E, basis, H, F, 3)[0]);      // gestreckt neben dem Abzug
    if (art === 'kuppe') start.push(abzugStart(mdl, E, basis, H, F, 3)[0]);
    if (!i) for (const d of DAUMEN) if (d[0]) start.push(d);
    let best = null; for (const s of start) { const r = suche(kosten, klemm(E, s.slice()), [i ? 0.05 : 0.2, 0.25, 0.25, 0.2], 6); if (!best || r[1] < best[1]) best = r; }
    const a = klemm(E, best[0].slice()), t = pruefe(mdl, E, basis, a, H, F); GT._ziel = zumZiel(mdl, E, F); return { a, t, sp: spalt(), e: best[1], f: [1, 2, 3].map((j) => a[j] + E.bf[j - 1]) };
  };
  /** Kosten einer Eindringtiefe in mm: erst quadratisch, dann linear, damit die Suche auch aus großer Tiefe herausfindet */
  const tiefK = (p) => { p = Math.max(0, p - 0.7); return p < 4 ? p * p : 8 * p - 16; };
  const fern = (q) => 2 * q + 0.6 * q * q;      // sanft bis zur üblichen Weite, danach steil
  /** Handfläche anlegen: Lage der Hand (x = [mm, mm, mm, rad, rad, rad] gegenüber H0) */
  GT.flaeche = (mdl, H0, F, o) => {
    const h = mdl.h, l = mdl.hand, P = [], N = [], B = mdl.st.map((m) => m.toArray()), pn = mdl.s === 'l' ? 1 : -1, p0 = new V3(), q0 = new Q4(), z = new V3(); H0.decompose(p0, q0, z);
    // feste Punkte im Rahmen der Hand; Innenfläche: auf der Seite der Handfläche, zwischen Handgelenk und Grundgelenken
    const punkte = (n) => { P.length = N.length = 0; for (let k = 0; k < l.length; k += n) { const q = l[k]; GT.punkt(h, B, q, _p); P.push(_p[0], _p[1], _p[2]); N.push(_p[1] * pn > 0.012 && Math.abs(_p[0]) > 0.02 ? 1 : 0); } }; punkte(o.dicht || 3);
    // die Grundglieder der vier Finger zählen mit, leicht gebeugt
    const H = new M4(), e = new T3.Euler(), dq = new Q4(), v = new V3(), nah = [];
    const lage = (x) => H.compose(z.set(x[0], x[1], x[2]).multiplyScalar(0.001).add(p0), dq.setFromEuler(e.set(x[3], x[4], x[5])).multiply(q0), EINS);
    const kosten = (x) => { const m = lage(x).elements; let t = 50, s2 = 0, t0 = 0; nah.length = 0; for (let i = 0, k = 0; i < P.length; i += 3, k++) { const a = P[i], b = P[i + 1], c = P[i + 2], s = F.at(m[0] * a + m[4] * b + m[8] * c + m[12], m[1] * a + m[5] * b + m[9] * c + m[13], m[2] * a + m[6] * b + m[10] * c + m[14]) * 1000; if (s < t) t = s; if (s < -0.7) s2 += (s + 0.7) ** 2; if (N[k]) nah.push(s); } nah.sort((a, b) => a - b); const n = nah.length * 0.45 | 0; let g = 0; for (let i = 0; i < n; i++) g += Math.max(0, Math.min(12, nah[i])); g /= n || 1;
      if (o.reich) t0 = 1.5 * Math.max(0, Math.hypot(m[12] - o.reich.s.x, m[13] - o.reich.s.y, m[14] - o.reich.s.z) - o.reich.max) ** 2 * 1e6; else t0 = 0;      // Arm muss hinreichen
      return t0 + (o.finger ? o.finger(lage(x)) : 0) + 30 * Math.max(0, -t - 0.7) ** 2 + (P.length > 3000 ? 0.6 : 1.5) * s2 + 1.6 * g * g + fern((x[0] / o.weg[0]) ** 2 + (x[1] / o.weg[1]) ** 2 + (x[2] / o.weg[2]) ** 2) + fern((x[3] ** 2 + x[4] ** 2 + x[5] ** 2) / o.dreh ** 2); };
    // Viele Ausgangslagen grob bewerten (gleichmäßig verteilt, dazu die Lagen schon berechneter Waffen), die besten verfeinern
    let best = null, kand = [[0, 0, 0, 0, 0, 0]]; const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    if (o.von) { for (let i = 1; i <= (o.mal || 140); i++) kand.push(o.von.map((v, k) => v + (o.bis[k] - v) * halton(i, [2, 3, 5, 7, 11, 13][k]))); const p = new V3(), q = new Q4(), s = new V3(), inv = q0.clone().invert();
      for (const M_ of [...(o.gut || []), ...(o.alt || []).map((d) => new M4().compose(new V3().fromArray(d, 0), new Q4().fromArray(d, 3), EINS))]) { M_.decompose(p, q, s); e.setFromQuaternion(q.multiply(inv)); p.sub(p0).multiplyScalar(1000); if (p.length() < 60) kand.push([p.x, p.y, p.z, e.x, e.y, e.z]); } }
    const wert = kand.map((x) => [kosten(x), x]).sort((a, b) => a[0] - b[0]).slice(0, o.von ? o.beste || 5 : 1);
    for (const [, s] of wert) { const r = suche(kosten, s.slice(), (o.schritt || [5, 5, 5, 0.1, 0.1, 0.1]).slice(), 5); (GT._e = GT._e || []).push([+r[1].toFixed(0), r[0].map((x) => +x.toFixed(2)).join(' ')]); if (!best || r[1] < best[1]) best = r; }
    punkte(1); best = suche(kosten, best[0], [1.2, 1.2, 1.2, 0.025, 0.025, 0.025], 3);      // zuletzt mit allen Hautpunkten
    lage(best[0]); return { H: H.clone(), x: best[0], e: best[1] };
  };
  const pack = (H, f, extra) => { const p = new V3(), q = new Q4(), s = new V3(); H.decompose(p, q, s); return [...p.toArray(), ...q.toArray(), ...f.flatMap((x) => x.a), ...(extra || [])].map((x) => +x.toFixed(4)); };
  /** Feld aus der Haut der rechten Hand (Hindernis für die linke an der Pistole) */
  GT.handFeld = (mdl, H, fs, basis) => { const h = mdl.h, g = GT.netz().geometry.index.array, seite = new Uint8Array(h.n), P = new Float32Array(h.n * 3); const B = mdl.st.map((m) => new M4().multiplyMatrices(H, m).toArray()); mdl.f.forEach((E, i) => { fingerB(mdl, E, basis, fs[i].a, H); for (const k of E.idx.flat()) if (k >= 0) B[k] = E.B[k]; }); for (const l of Object.values(h[mdl.s])) for (const q of l) { seite[q] = 1; GT.punkt(h, B, q, _p); P.set(_p, q * 3); } const t = []; for (let i = 0; i < g.length; i += 3) if (seite[g[i]] && seite[g[i + 1]] && seite[g[i + 2]]) for (let k = 0; k < 3; k++) t.push(P[g[i + k] * 3], P[g[i + k] * 3 + 1], P[g[i + k] * 3 + 2]); return GT.feld(new Float32Array(t)); };
  /** vorderes Ende des Vorderschafts, 15 mm über seiner Unterkante; liegt dort nur ein durchbrochenes Teil (Handstopp), weiter oben. 0 = keins */
  const vorderkante = (F, spec) => { for (const h of [0.015, 0.03, 0.045]) { const z = spec.z + h; if (F.at(spec.x, 0, z) > 0) continue; for (let x = spec.x; x < spec.x + 0.25; x += 0.002) if (F.at(x, 0, z) > 0.003) return x; return 0; } return 0; };
  /** Griff beider Hände für die Waffe in der Hand; vorher GT.nimm(id) */
  GT.gutR = []; GT.gutL = [];
  const reihe = (m, basis, H, F, art) => { const r = []; r[0] = GT.finger(m, 0, basis, H, F, art(0)); r[2] = GT.finger(m, 2, basis, H, F, art(2)); r[1] = GT.finger(m, 1, basis, H, art(1) === 'kuppe' ? F.zeige || F : F, art(1), art(1) === 'greif' ? r[2].f : null); if (art(1) === 'kuppe') r[1].ziel = GT._ziel; r[3] = GT.finger(m, 3, basis, H, F, art(3), r[2].f); r[4] = GT.finger(m, 4, basis, H, F, art(4), r[3].f);
    // Mittelfinger noch einmal, wenn er nichts berührt: Er folgt dann seinen Nachbarn statt abzustehen
    if (r[2].t > 3) { const n = art(1) === 'greif' ? [r[1].f, r[3].f] : [r[3].f]; r[2] = GT.finger(m, 2, basis, H, F, art(2), n[0].map((v, k) => n.reduce((s, x) => s + x[k], 0) / n.length)); for (const [i, von] of [[3, 2], [4, 3]]) if (r[i].t > 3) r[i] = GT.finger(m, i, basis, H, F, art(i), r[von].f); }
    return r; };
  GT.loesen = (id, vorher) => {
    const wl = WL(), kind = wl.kind, F = GT.holeFeld(id), b = wl.griffBasis(kind), mi = wl.mount.matrixWorld.clone().invert(), info = {};
    const Hl0 = new M4().multiplyMatrices(mi, wl.griffL.hand.matrixWorld), Hr0 = new M4().multiplyMatrices(mi, wl.griffR.hand.matrixWorld), spec = wl.fore.spec;
    // rechts
    const mr = GT.modell('r', b.r), vr = vorher && new M4().compose(new V3().fromArray(vorher[1], 0), new Q4().fromArray(vorher[1], 3), EINS), fr = GT.flaeche(mr, vr || Hr0, F, { weg: [10, 9, 7], dreh: 0.22, dicht: 5, finger: (H) => fingerGuete(mr, b.r, H, F, [0, 1, 2, 3, 4], true), ...(vr ? { schritt: [2, 2, 2, 0.04, 0.04, 0.04] } : { gut: GT.gutR, alt: GT.alt?.[id]?.map((g) => g[1]), von: [-32, -12, -10, -0.35, -0.2, -0.3], bis: [0, 8, 8, 0.35, 0.2, 0.3] }) }), r = reihe(mr, b.r, fr.H, F, (i) => (i > 1 ? 'greif' : i ? 'kuppe' : 'nah')), m2 = GT.modell('r', b.r2), ruhe = GT.finger(m2, 1, b.r2, fr.H, F, 'nah');
    const R = pack(fr.H, r, ruhe.a); info.r = { e: +fr.e.toFixed(1), abzug: r[1].ziel == null ? null : +r[1].ziel.toFixed(1), weg: fr.x.map((x) => +x.toFixed(2)), t: [...r, ruhe].map((x) => +(-x.t).toFixed(1)), sp: r.map((x) => x.sp.map((y) => +y.toFixed(1)).join('/')) };
    // links
    const wp = (b) => new V3().setFromMatrixPosition(b.matrixWorld), arm = wl.ikL, sch = wp(arm.thigh), reich = { s: sch.clone().applyMatrix4(mi), max: (sch.distanceTo(wp(arm.calf)) + wp(arm.calf).distanceTo(wp(arm.foot))) * 0.985 };
    let FL = spec?.art === 'unten' ? { at: F.at, quer: true, vorn: vorderkante(F, spec) } : F; if (!spec) { const hf = GT.handFeld(mr, fr.H, r, b.r); FL = { at: (x, y, z) => Math.min(F.at(x, y, z), hf.at(x, y, z)) }; }
    const ml = GT.modell('l', b.l), vl = vorher && new M4().compose(new V3().fromArray(vorher[0], 0), new Q4().fromArray(vorher[0], 3), EINS), fl = GT.flaeche(ml, vl || Hl0, FL, { weg: spec ? [16, 9, 9] : [8, 8, 8], dreh: 0.25, dicht: 5, finger: (H) => fingerGuete(ml, b.l, H, FL, [0, 1, 2, 3, 4]), ...(vl ? { schritt: [2, 2, 2, 0.04, 0.04, 0.04] } : { reich, alt: GT.alt?.[id]?.map((g) => g[0]), ...(spec?.art === 'unten' ? { von: [-45, -12, -16, -0.45, -0.2, -0.35], bis: [20, 12, 5, 0.45, 0.2, 0.35], mal: GT.mal || 260 } : { gut: spec ? [] : GT.gutL, von: [-14, -14, -14, -0.35, -0.3, -0.35], bis: [14, 14, 14, 0.35, 0.3, 0.35] }) }) }), l = reihe(ml, b.l, fl.H, FL, () => 'greif');
    info.l = { e: +fl.e.toFixed(1), weg: fl.x.map((x) => +x.toFixed(2)), t: l.map((x) => +(-x.t).toFixed(1)), sp: l.map((x) => x.sp.map((y) => +y.toFixed(1)).join('/')) };
    if (fr.e < 250) GT.gutR.push(fr.H); if (!spec && fl.e < 250) GT.gutL.push(fl.H);
    return { d: [pack(fl.H, l), R], info, kind };
  };
  /** Waffe mit bloßer Hand und Handschuh lösen und gleich anlegen */
  GT.rechne = async (id) => { const g = [], info = []; let kind; for (const handschuh of [false, true]) { await GT.nimm(id, { handschuh }); kind = WL().kind; WL().setGriffe(null, kind, WL().griffId); tk(40); const x = GT.loesen(id, g[0]); g.push(x.d); info.push(x.info); } WL().setGriffe(g, kind, WL().griffId); tk(30); return { g, info, key: window.__HWD?.[WL().griffId]?.griffe || WL().griffId }; };
  /** alle Waffen rechnen und an scripts/build-griffe.mjs schicken; Stand in GT.stand */
  GT.alles = async (ids = GT.waffen(), senden = true) => { GT.stand = { fertig: 0, von: ids.length, aus: {}, info: {}, fehler: {} }; for (const id of ids) { try { const x = await GT.rechne(id); GT.stand.aus[x.key] = x.g; GT.stand.info[id] = x.info; } catch (e) { GT.stand.fehler[id] = String(e.stack || e); } GT.stand.fertig++; await new Promise((r) => setTimeout(r, 10)); } if (senden) await GT.senden(); return GT.stand; };
  GT.senden = () => fetch('http://127.0.0.1:5199/', { method: 'POST', body: JSON.stringify(GT.stand.aus) }).then((r) => r.text());
  // Alle Waffen prüfen: größte Tiefe je Finger in mm (positiv = Haut in der Waffe), links und rechts, bloße Hand und Handschuh
  GT.pruefe = async (ids = GT.waffen(), o = {}) => {
    const T = GT.tafel = {}, F = [...FINGER, 'hand'], ueber = []; let max = 0;
    for (const id of ids) {
      for (const handschuh of [false, true]) {
        await GT.nimm(id, { ...o, handschuh }); const netz = GT.netz().name; if (netz !== (handschuh ? 'fig_handschuh' : 'fig_haende')) throw new Error(id + ': falsches Netz ' + netz);
        const m = GT.messen(id), z = {}; for (const s of ['l', 'r']) for (const f of F) { const d = m[s][f][0]; z[s + ' ' + f] = d; max = Math.max(max, d); if (d > 2) ueber.push(id + (handschuh ? ' Handschuh ' : ' ') + s + ' ' + f + ' ' + d); }
        T[id + (handschuh ? ' +H' : '')] = z;
      }
      await new Promise((r) => setTimeout(r, 5));
    }
    console.table(T); console.log('größte Tiefe ' + max + ' mm, über 2 mm: ' + (ueber.join(', ') || 'keine')); return { max, ueber };
  };
  GT.waffen = () => Object.keys(window.__GEAR || {}).filter((k) => k.startsWith('waffe_')).map((k) => k.slice(6));

  // ---- Bild: Punkte in der Waffe rot (> 1,5 mm), anliegende grün; je Eintrag Ansichten der linken und rechten Hand
  const dir = { l1: [0.15, 1, 0.25], l2: [0.1, -1, 0.35], l3: [0.35, 0.3, -1], r1: [0.1, -1, 0.1], r2: [0, 1, 0.1], r3: [-1, 0.15, 0.35] };
  GT.zeichne = (id, sicht, c, x, y, w, hh, o = {}) => {
    const E = M.E, mesh = GT.netz(), h = GT.haut(mesh), F0 = GT.holeFeld(id), B = GT.gelenke(mesh), mount = WL().mount, s = sicht[0], P = [], C = []; let n = 0; const mi = new T3.Vector3();
    for (const f of [...FINGER, 'hand']) for (const i of h[s][f]) { const F = s === 'r' && f === 'index' ? F0.zeige : F0; GT.punkt(h, B, i, _p); mi.x += _p[0]; mi.y += _p[1]; mi.z += _p[2]; n++; if (o.nackt) continue; const a = F.at(_p[0], _p[1], _p[2]); if (a < -0.0015) { P.push(_p[0], _p[1], _p[2]); C.push(1, 0, 0); } else if (a < 0.0012 && o.gruen) { P.push(_p[0], _p[1], _p[2]); C.push(0, 1, 0); } }
    mi.divideScalar(n); let pts = null; if (P.length) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); pts = new T3.Points(g, new T3.PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true, depthTest: false, toneMapped: false })); pts.renderOrder = 999; pts.frustumCulled = false; mount.add(pts); }
    mount.updateWorldMatrix(true, true); const d = new T3.Vector3(...dir[sicht]).normalize().transformDirection(mount.matrixWorld), z = mount.localToWorld(mi.clone()), up = new T3.Vector3(0, 0, 1).transformDirection(mount.matrixWorld);
    E.camera.position.copy(z).addScaledVector(d, o.dist || 0.4); E.camera.up.copy(up); E.camera.fov = 34; E.camera.near = .02; E.camera.updateProjectionMatrix(); E.camera.lookAt(z); E.camera.up.set(0, 1, 0); E.camera.updateMatrixWorld(); LAMP.position.copy(E.camera.position).addScaledVector(up, .15); LAMP.intensity = .6; E.renderStill ? E.renderStill() : E.render(); LAMP.intensity = 0;
    const D = E.renderer.domElement, sw = Math.min(D.width, D.height * w / hh), sh = sw * hh / w; c.drawImage(D, (D.width - sw) / 2, (D.height - sh) / 2, sw, sh, x, y, w, hh); if (pts) { pts.removeFromParent(); pts.geometry.dispose(); pts.material.dispose(); }
  };
  GT.zeig = (cv) => { let im = document.getElementById('__shot'); if (!im) { im = document.createElement('img'); im.id = '__shot'; document.body.appendChild(im); im.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#000;width:100vw;height:100vh;object-fit:contain'; } im.src = cv.toDataURL('image/jpeg', .93); };
  /** Bogen: je Waffe eine Zeile mit den Ansichten */
  GT.bogen = async (ids, o = {}) => { const S = o.sichten || ['l1', 'l2', 'r1', 'r2'], w = Math.floor(1280 / S.length), hh = Math.floor(720 / ids.length), cv = document.createElement('canvas'); cv.width = 1280; cv.height = hh * ids.length; const c = cv.getContext('2d'), out = {}; let j = 0;
    for (const id of ids) { await GT.nimm(id, o); if (o.vor) await o.vor(id); out[id] = GT.messen(id); S.forEach((s, k) => GT.zeichne(id, s, c, k * w, j * hh, w, hh, o)); c.fillStyle = '#ff0'; c.font = '14px sans-serif'; c.fillText(id, 6, j * hh + 16); j++; } GT.zeig(cv); return JSON.stringify(out); };
})();
