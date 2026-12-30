// Saubere Ärmelenden (docs/ichsicht.md, „Ärmel“): In der Ich-Sicht stehen die Handgelenke groß im Bild. Hier wird ein Ärmel quer zum Unterarm gerade abgeschnitten und
// bekommt ein rundum glattes, umgeschlagenes Bündchen. Alle Punkte des Bündchens hängen gleich am Skelett, es bleibt also in jeder Haltung rund.
//   saeumen(doc, { bei, band, dick, ohne, lose })   Maße in m, gemessen ab dem Drehgelenk im Unterarm (lowerarm_twist_01) zur Hand hin; das Handgelenk liegt bei 0,091
//   bei: Schnitt · band: Breite des Bündchens · dick: wie weit es über dem Stoff liegt · ohne: nur abschneiden (Hemd unter der Jacke) · eng: Weite des Bündchens gegenüber dem Stoff, zug: auf dieser Länge davor läuft der Ärmel darauf zu · probe: wie weit vor dem Bündchen die Stofffarbe abgelesen wird · haupt: nur das größte Stück am Ärmel säumen (Unteranzug unter Platten) · lose: kleine Einzelteile am Ärmel bis zu dieser Zahl Dreiecke weglassen
import * as T from 'three'; import sharp from 'sharp';
const N = 48, ARM = /^(hand|lowerarm|wrist|thumb|index|middle|ring|pinky)_/, ZWEI = Math.PI * 2;
export async function saeumen(doc, o) {
  const { bei, band = .024, dick = .0016, ohne = false, lose = 0, haupt = false, eng = 1, zug = .012, tief = .035 } = o, info = [];
  for (const n of doc.getRoot().listNodes()) {
    const skin = n.getSkin(); if (!skin || !n.getMesh()) continue;
    const namen = skin.listJoints().map(j => j.getName()), ib = skin.getInverseBindMatrices();
    for (const p of n.getMesh().listPrimitives()) {
      const sem = p.listSemantics(), acc = sem.map(s => p.getAttribute(s)), iP = sem.indexOf('POSITION'), iN = sem.indexOf('NORMAL'), iU = sem.indexOf('TEXCOORD_0'), iJ = sem.indexOf('JOINTS_0'), iW = sem.indexOf('WEIGHTS_0');
      const V = Array.from({ length: acc[iP].getCount() }, (_, i) => acc.map(a => a.getElement(i, []))); let F = []; { const ix = p.getIndices().getArray(); for (let i = 0; i < ix.length; i += 3) F.push([ix[i], ix[i + 1], ix[i + 2]]); }
      const bild = p.getMaterial()?.getBaseColorTexture()?.getImage(), BN = 512, B = bild && !ohne ? await sharp(Buffer.from(bild)).resize(BN, BN, { fit: 'fill' }).removeAlpha().raw().toBuffer() : null, farbe = (u, w) => { const x = ((Math.floor(u * BN) % BN) + BN) % BN, y = ((Math.floor(w * BN) % BN) + BN) % BN, i = (y * BN + x) * 3; return [B[i], B[i + 1], B[i + 2]]; };
      for (const se of ['l', 'r']) {
        const li = namen.indexOf('lowerarm_twist_01_' + se); if (li < 0) continue;
        const M = new T.Matrix4().fromArray(ib.getElement(li, [])), I = M.clone().invert(), sg = se === 'l' ? 1 : -1, v = new T.Vector3(), an = namen.map(b => ARM.test(b) && b.endsWith('_' + se));
        const lage = e => { v.fromArray(e[iP]).applyMatrix4(M); return [v.x * sg, v.y, v.z]; };
        const X = V.map(lage), arm = V.map((e, i) => { let w = 0; for (let k = 0; k < 4; k++) if (an[e[iJ][k]]) w += e[iW][k]; return w > .5 && Math.hypot(X[i][1], X[i][2]) < .14; });
        if (lose || haupt) {      // zusammenhängende Stücke: lose Kleinteile (Schieber, Laschen, Reißverschluss) fallen weg, Panzerplatten bleiben unberührt
          const key = new Map(), id = V.map((e, i) => { const k = e[iP].map(x => Math.round(x * 2e5)).join(); if (!key.has(k)) key.set(k, i); return key.get(k); }), pa = V.map((_, i) => i), fi = a => { while (pa[a] !== a) a = pa[a] = pa[pa[a]]; return a; };
          for (const f of F) { const a = fi(id[f[0]]); pa[fi(id[f[1]])] = a; pa[fi(id[f[2]])] = a; }
          const zahl = new Map(), weit = new Map(); for (const f of F) { const r = fi(id[f[0]]); zahl.set(r, (zahl.get(r) || 0) + 1); weit.set(r, Math.max(weit.get(r) ?? -9, ...f.map(i => arm[i] ? X[i][0] : -9))); }
          F = F.filter(f => { const r = fi(id[f[0]]); return !(zahl.get(r) <= lose && weit.get(r) > bei - .03); });
          if (haupt) { const gr = [...weit].filter(q => q[1] > bei - .01).sort((a, b) => zahl.get(b[0]) - zahl.get(a[0]))[0]?.[0]; V.forEach((_, i) => { if (arm[i] && fi(id[i]) !== gr) arm[i] = false; }); }
        }
        // Umriss messen: äußerste Stelle je Winkel über die Breite des Bündchens
        const teil = F.filter(f => f.every(i => arm[i])), schnitt = x => { const S = []; for (const f of teil) { const q = []; for (let k = 0; k < 3; k++) { const a = X[f[k]], b = X[f[(k + 1) % 3]]; if ((a[0] < x) !== (b[0] < x)) { const t = (x - a[0]) / (b[0] - a[0]); q.push([a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); } } if (q.length === 2) S.push(q); } return S; };
        const s0 = schnitt(bei - band / 2); if (!s0.length) continue;
        let c0 = [9, 9], c1 = [-9, -9]; for (const q of s0) for (const a of q) for (let k = 0; k < 2; k++) { c0[k] = Math.min(c0[k], a[k]); c1[k] = Math.max(c1[k], a[k]); }
        const C = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2], glatt = (R, s) => R.map((_, i) => { let a = 0, g = 0; for (let d = -3 * s; d <= 3 * s; d++) { const w = Math.exp(-d * d / (2 * s * s)); a += w * R[(i + d + 3 * N) % N]; g += w; } return a / g; });
        const strahl = (S, w) => { const dx = Math.cos(w), dy = Math.sin(w); let m = 0; for (const [a, b] of S) { const ax = a[0] - C[0], ay = a[1] - C[1], ex = b[0] - a[0], ey = b[1] - a[1], de = dx * ey - dy * ex; if (Math.abs(de) < 1e-12) continue; const t = (ax * ey - ay * ex) / de, u = (ax * dy - ay * dx) / de; if (t > m && u >= -1e-6 && u <= 1 + 1e-6 && t < .1) m = t; } return m; };
        const umriss = x => { const S = schnitt(x), R = Array.from({ length: N }, (_, i) => strahl(S, i / N * ZWEI)), d = R.filter(r => r > 0); const mi = d.sort((a, b) => a - b)[d.length >> 1] || .04; return R.map(r => r || mi); };
        const max = (A, B) => A.map((a, i) => Math.max(a, B[i])), mitte = R => [...R].sort((a, b) => a - b)[N >> 1];
        let R = umriss(bei - .001); for (let k = 1; k < 5; k++) R = max(R, umriss(bei - .001 - (band - .001) * k / 4)); { const m = mitte(R); R = R.map(r => Math.min(r, m * 1.25)); }
        R = glatt(max(glatt(R, 3).map((r, i) => Math.max(r, R[i] - .001)), glatt(R, 2)), 3).map(r => r * eng);
        // Gewichte: Mittel des Stoffs rund um den Saum; der Stoff davor geht weich darin über
        const g = new Map(); let gs = 0; V.forEach((e, i) => { if (arm[i] && X[i][0] > bei - .03 && X[i][0] < bei + .004) for (let k = 0; k < 4; k++) if (e[iW][k] > 0 && /^(lowerarm|hand)/.test(namen[e[iJ][k]])) { g.set(e[iJ][k], (g.get(e[iJ][k]) || 0) + e[iW][k]); gs += e[iW][k]; } });
        const G = [...g].map(([j, w]) => [j, w / gs]).sort((a, b) => b[1] - a[1]).slice(0, 4), gg = G.reduce((s, x) => s + x[1], 0); while (G.length < 4) G.push([0, 0]); const GJ = G.map(x => x[0]), GW = G.map(x => x[1] / gg);
        if (!ohne) V.forEach((e, i) => { if (!arm[i]) return; const u = Math.max(0, Math.min(1, (X[i][0] - (bei - band - .05)) / .05)), k = u * u * (3 - 2 * u); if (!k) return; const m = new Map(); for (let q = 0; q < 4; q++) { m.set(e[iJ][q], (m.get(e[iJ][q]) || 0) + e[iW][q] * (1 - k)); m.set(GJ[q], (m.get(GJ[q]) || 0) + GW[q] * k); } const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((a, b) => a + b[1], 0); while (L.length < 4) L.push([0, 0]); e[iJ] = L.map(x => x[0]); e[iW] = L.map(x => x[1] / s); });
        // Stoffmuster: ein glattes Stück Ärmel suchen, dessen Bildausschnitt gerade verläuft; er läuft gespiegelt um das Bündchen (ohne Naht)
        let best = null;
        if (!ohne && iU >= 0) {
          const treff = (x, w) => { let m = 0, uv = null; const dx = Math.cos(w), dy = Math.sin(w); for (const f of teil) { const q = []; for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3]; if ((X[a][0] < x) !== (X[b][0] < x)) { const t = (x - X[a][0]) / (X[b][0] - X[a][0]); q.push([0, 1].map(j => X[a][1 + j] + (X[b][1 + j] - X[a][1 + j]) * t - C[j]).concat([0, 1].map(j => V[a][iU][j] + (V[b][iU][j] - V[a][iU][j]) * t))); } } if (q.length < 2) continue; const [a, b] = q, ex = b[0] - a[0], ey = b[1] - a[1], de = dx * ey - dy * ex; if (Math.abs(de) < 1e-12) continue; const t = (a[0] * ey - a[1] * ex) / de, u = (a[0] * dy - a[1] * dx) / de; if (t > m && u >= 0 && u <= 1) { m = t; uv = [a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]; } } return uv; };
          const nah = B ? Array.from({ length: 24 }, (_, i) => treff(bei - band - (o.probe ?? .02), i / 24 * ZWEI)).filter(Boolean).map(q => farbe(...q)) : [], soll = nah.length ? [0, 1, 2].map(k => nah.map(q => q[k]).sort((a, b) => a - b)[nah.length >> 1]) : null;
          for (const x of [bei - band - .014, bei - .06, bei - .085, bei - .11, bei - .14]) for (let i = 0; i < 24; i++) {
            const w = i / 24 * ZWEI, dw = .3, dx = .012, m = treff(x, w), a = treff(x, w - dw), b = treff(x, w + dw), c = treff(x - dx, w), d = treff(x + dx, w), e1 = treff(x + dx, w + dw), e2 = treff(x - dx, w - dw), e3 = treff(x + dx, w - dw), e4 = treff(x - dx, w + dw); if (![m, a, b, c, d, e1, e2, e3, e4].every(Boolean)) continue;
            const U = [0, 1].map(j => (b[j] - a[j]) / 2), W = [0, 1].map(j => (d[j] - c[j]) / 2), len = Math.hypot(...U) + Math.hypot(...W); let f = 0; for (const [q, s, t] of [[a, -1, 0], [b, 1, 0], [c, 0, -1], [d, 0, 1], [e1, 1, 1], [e2, -1, -1], [e3, -1, 1], [e4, 1, -1]]) f = Math.max(f, Math.hypot(...[0, 1].map(j => q[j] - m[j] - U[j] * s - W[j] * t)) / len);
            // gleichmäßig und in der Farbe des Stoffs am Saum
            if (soll) { let s = 0, h = [0, 0, 0]; const q = []; for (let i1 = -3; i1 <= 3; i1++) for (let i2 = -3; i2 <= 3; i2++) q.push(farbe(...[0, 1].map(j => m[j] + U[j] * i1 / 3 + W[j] * i2 / 3))); for (const c1 of q) for (let k = 0; k < 3; k++) h[k] += c1[k] / q.length; for (const c1 of q) for (let k = 0; k < 3; k++) s += Math.abs(c1[k] - h[k]) / q.length / 3; f += s / 60 + h.reduce((a1, c1, k) => a1 + Math.abs(c1 - soll[k]), 0) / 3 / 60; }
            if (!best || f < best.f) best = { f, m, U, W, dx, x, w };
          }
        }
        // der alte Stoff unter dem Bündchen darf nicht durchstoßen
        if (!ohne) for (let i = 0; i < V.length; i++) if (arm[i]) { const u = Math.max(0, Math.min(1, (X[i][0] - (bei - band - zug)) / zug)); if (!u) continue; const y = X[i][1] - C[0], z = X[i][2] - C[1], q = Math.hypot(y, z), w = ((Math.atan2(z, y) / ZWEI + 1) % 1) * N, a = Math.floor(w) % N, soll = R[a] + (R[(a + 1) % N] - R[a]) * (w - Math.floor(w)) - (haupt ? .0006 : Math.max(0, .004 - dick)); if (q <= soll) continue; const f = 1 + (soll / q - 1) * u; X[i][1] = C[0] + y * f; X[i][2] = C[1] + z * f; V[i][iP] = v.set(X[i][0] * sg, X[i][1], X[i][2]).applyMatrix4(I).toArray(); }
        // abschneiden
        const bc = ohne ? bei : bei - band * .6, neu = (a, b) => { const t = (bc - X[a][0]) / (X[b][0] - X[a][0]), e = V[a].map((q, k) => k === iJ ? (t < .5 ? V[a][k] : V[b][k]).slice() : k === iW ? (t < .5 ? V[a][k] : V[b][k]).slice() : q.map((x, j) => x + (V[b][k][j] - x) * t)); if (iN >= 0) { const l = Math.hypot(...e[iN]) || 1; e[iN] = e[iN].map(x => x / l); } V.push(e); X.push(lage(e)); arm.push(true); return V.length - 1; };
        const G2 = []; for (const f of F) { if (!f.some(i => arm[i] && X[i][0] > bc)) { G2.push(f); continue; } const L = []; for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3], ia = X[a][0] <= bc, ib2 = X[b][0] <= bc; if (ia) L.push(a); if (ia !== ib2) L.push(neu(a, b)); } for (let k = 2; k < L.length; k++) G2.push([L[0], L[k - 1], L[k]]); }
        const weg = F.length - G2.length; F = G2;
        if (!ohne) {
          // Querschnitt: [Weg zur Hand, Abstand vom Stoff], von hinten außen über die runde Kante nach innen
          const r = .0022, Q = [[-band + .001, haupt ? -.0022 : -.009], [-band - .0012, -.0022], [-band - .0006, dick * .45], [-band + .0008, dick * .95], [-band * .66, dick * 1.08], [-band * .33, dick * 1.05], [0, dick]]; for (let k = 1; k <= 5; k++) { const a = k / 6 * Math.PI; Q.push([Math.sin(a) * r, dick - r + Math.cos(a) * r]); } Q.push([-.002, dick - 2 * r], [-.012, dick - 2 * r - .0012], [-tief, dick - 2 * r - .004]);
          const start = V.length, P = [], s = [0]; for (let k = 1; k < Q.length; k++) s.push(s[k - 1] + Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]));
          for (const [x, d] of Q) for (let i = 0; i < N; i++) { const w = i / N * ZWEI, q = R[i] + d; P.push(new T.Vector3((bei + x) * sg, C[0] + Math.cos(w) * q, C[1] + Math.sin(w) * q)); }
          const at = (k, i) => P[k * N + (i + N) % N], pend = t => { t = ((t % 4) + 4) % 4; return t < 2 ? t - 1 : 3 - t; };
          for (let k = 0; k < Q.length; k++) for (let i = 0; i < N; i++) {
            const a = at(k, i + 1).clone().sub(at(k, i - 1)), b = at(Math.min(k + 1, Q.length - 1), i).clone().sub(at(Math.max(k - 1, 0), i)), nn = b.cross(a).normalize().multiplyScalar(-sg), e = V[0].map(q => q.map(() => 0));
            e[iP] = at(k, i).clone().applyMatrix4(I).toArray(); if (iN >= 0) e[iN] = nn.transformDirection(I).toArray(); e[iJ] = GJ.slice(); e[iW] = GW.slice();
            if (best) { const u = pend(i / N * 4 * 4), y = pend(s[k] / best.dx); e[iU] = [0, 1].map(j => best.m[j] + best.U[j] * u * .92 + best.W[j] * y * .92); }
            V.push(e);
          }
          for (let k = 0; k + 1 < Q.length; k++) for (let i = 0; i < N; i++) { const a = start + k * N + i, b = start + k * N + (i + 1) % N, c = a + N, d = b + N; F.push(...(sg > 0 ? [[a, b, c], [b, d, c]] : [[a, c, b], [b, c, d]])); }
        }
        info.push(`${se}: ${weg} weg, Weite ${(mitte(R) * 1000).toFixed(0)} mm` + (best ? `, Muster ${best.f.toFixed(2)}` : '') + ', Knochen ' + G.filter(x => x[1] > .02).map(x => namen[x[0]].replace('lowerarm', 'ua') + ' ' + x[1].toFixed(2)).join(' '));
      }
      // zurückschreiben, nur gebrauchte Punkte
      const um = new Map(), L = []; for (const f of F) for (let k = 0; k < 3; k++) { let j = um.get(f[k]); if (j === undefined) { um.set(f[k], j = L.length); L.push(V[f[k]]); } f[k] = j; }
      acc.forEach((a, k) => { const w = a.getElementSize(), A = new (a.getArray().constructor)(L.length * w), b = doc.createAccessor().setType(a.getType()).setArray(A).setNormalized(a.getNormalized()).setBuffer(a.getBuffer()); L.forEach((e, i) => b.setElement(i, e[k])); p.setAttribute(sem[k], b); });
      p.setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(F.flat())).setBuffer(acc[0].getBuffer()));
    }
  }
  return info;
}
