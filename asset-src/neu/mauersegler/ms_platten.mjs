// Mauersegler: zeichnet das Plattenbild (Fugen, Nieten, Klappen als Höhe) und die Masken (Blechton, Farbreste, matte Flächen) ins Abwicklungsblatt.
// Eingabe: ms-umriss.json (schreibt ms_teile.py). Ausgabe: ms-hoehe.png (4096, grau, 128 = Haut) und ms-ton/-farbe/-matt.png (2048, grau).
// Alle Maße in Metern: u = Länge (nach vorn), v = Umfang bzw. Querlage. Aufruf: node ms_platten.mjs [Größe]
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const D = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')); const sharp = createRequire(path.join(D, '..', '..', '..', 'package.json'))('sharp');
const J = JSON.parse(fs.readFileSync(path.join(D, 'ms-umriss.json'), 'utf8')), N = 4096, K = N / J.AT, F = n => n.toFixed(2);
let saat = 7; const zuf = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
const interp = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys.at(-1); };
const le = y => interp(J.y, J.le, y), te = y => interp(J.y, J.te, y), bog = x => interp(J.x, J.bogen, x);
const P = (n, u, v) => { const [cx, cy, rot, um, vm] = J.inseln[n], a = rot * Math.PI / 180, du = u - um, dv = v - vm; return [(cx + du * Math.cos(a) - dv * Math.sin(a)) * K, N - (cy + du * Math.sin(a) + dv * Math.cos(a)) * K]; };
const pfad = (n, pts, zu) => 'M' + pts.map(p => P(n, ...p).map(F).join(',')).join('L') + (zu ? 'Z' : '');
const H = {}, T = {}, C = {}, X = {}; const ab = (o, n, s) => (o[n] ||= []).push(s);
// ---- Zeichenmittel (n = Insel, m = Abbildung (s, t) → (u, v)) ----
const linie = (n, m, a, b, w = 7, col = '#2e2e2e', k = 40) => { const pts = []; for (let i = 0; i <= k; i++) pts.push(m(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k)); ab(H, n, `<path d="${pfad(n, pts)}" fill="none" stroke="${col}" stroke-width="${F(w / 1000 * K)}"/>`); return pts; };
const nieten = (n, m, a, b, off = 0.024, ab_ = 0.045, seiten = [1, -1]) => { const pts = []; for (let i = 0; i <= 60; i++) pts.push(m(a[0] + (b[0] - a[0]) * i / 60, a[1] + (b[1] - a[1]) * i / 60));
  let rest = ab_ / 2; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0); if (!L) continue; const tx = (x1 - x0) / L, ty = (y1 - y0) / L;
    while (rest < L) { for (const s of seiten) { const [px, py] = P(n, x0 + tx * rest - ty * off * s, y0 + ty * rest + tx * off * s); ab(H, n, `<circle cx="${F(px)}" cy="${F(py)}" r="2.3" fill="#6a6a6a"/><circle cx="${F(px)}" cy="${F(py)}" r="1.25" fill="#a6a6a6"/>`); } rest += ab_; } rest -= L; } };
const feld = (n, m, s0, s1, t0, t1, ton = null) => { const pts = [], k = 24; for (let i = 0; i < k; i++) pts.push(m(s0 + (s1 - s0) * i / k, t0)); for (let i = 0; i < k; i++) pts.push(m(s1, t0 + (t1 - t0) * i / k)); for (let i = 0; i < k; i++) pts.push(m(s1 - (s1 - s0) * i / k, t1)); for (let i = 0; i < k; i++) pts.push(m(s0, t1 - (t1 - t0) * i / k));
  const g = Math.round(255 * (ton ?? (0.40 + 0.22 * zuf() - (zuf() < 0.14 ? 0.2 : 0)))); ab(T, n, `<path d="${pfad(n, pts, 1)}" fill="rgb(${g},${g},${g})"/>`); };
const klappe = (n, u, v, b, h, r = 0.03, rot = 0, schr = true, ton = null) => { const pts = [], c = Math.cos(rot), d = Math.sin(rot); r = Math.min(r, b / 2, h / 2); for (const [x, y, a0] of [[b / 2 - r, h / 2 - r, 0], [-b / 2 + r, h / 2 - r, 90], [-b / 2 + r, -h / 2 + r, 180], [b / 2 - r, -h / 2 + r, 270]]) for (let i = 0; i <= 6; i++) { const a = (a0 + i * 15) * Math.PI / 180, X_ = x + r * Math.cos(a), Y_ = y + r * Math.sin(a); pts.push([u + X_ * c - Y_ * d, v + X_ * d + Y_ * c]); }
  ab(H, n, `<path d="${pfad(n, pts, 1)}" fill="none" stroke="#303030" stroke-width="${F(0.006 * K)}"/>`); const g = Math.round(255 * (ton ?? (0.36 + 0.3 * zuf()))); ab(T, n, `<path d="${pfad(n, pts, 1)}" fill="rgb(${g},${g},${g})"/>`);
  if (schr) { const nx = Math.max(2, Math.round(b / 0.09)), ny = Math.max(2, Math.round(h / 0.09)), e = 0.018; const S = (x, y) => { const [px, py] = P(n, u + x * c - y * d, v + x * d + y * c); ab(H, n, `<circle cx="${F(px)}" cy="${F(py)}" r="2.6" fill="#4a4a4a"/><circle cx="${F(px)}" cy="${F(py)}" r="1.5" fill="#8c8c8c"/>`); };
    for (let i = 0; i < nx; i++) { const x = -b / 2 + e + (b - 2 * e) * i / (nx - 1); S(x, h / 2 - e); S(x, -h / 2 + e); } for (let i = 1; i < ny - 1; i++) { const y = -h / 2 + e + (h - 2 * e) * i / (ny - 1); S(b / 2 - e, y); S(-b / 2 + e, y); } } };
const rund = (n, u, v, r, schr = 6) => { const [x, y] = P(n, u, v); ab(H, n, `<circle cx="${F(x)}" cy="${F(y)}" r="${F(r * K)}" fill="none" stroke="#303030" stroke-width="${F(0.006 * K)}"/>`); const g = Math.round(90 + 60 * zuf()); ab(T, n, `<circle cx="${F(x)}" cy="${F(y)}" r="${F(r * K)}" fill="rgb(${g},${g},${g})"/>`);
  for (let i = 0; i < schr; i++) { const a = i / schr * 2 * Math.PI, [a1, b1] = P(n, u + (r - 0.016) * Math.cos(a), v + (r - 0.016) * Math.sin(a)); ab(H, n, `<circle cx="${F(a1)}" cy="${F(b1)}" r="2.2" fill="#5a5a5a"/>`); } };
const fleck = (o, n, pts, wert, weich = 0.05) => ab(o, n, `<path d="${pfad(n, pts, 1)}" fill="rgb(${wert},${wert},${wert})" filter="url(#w${Math.round(weich * 100)})"/>`);
const band = (m, s0, s1, t0, t1, k = 20) => { const p = []; for (let i = 0; i <= k; i++) p.push(m(s0 + (s1 - s0) * i / k, t0)); for (let i = 0; i <= k; i++) p.push(m(s1, t0 + (t1 - t0) * i / k)); for (let i = k; i >= 0; i--) p.push(m(s0 + (s1 - s0) * i / k, t1)); for (let i = k; i >= 0; i--) p.push(m(s0, t0 + (t1 - t0) * i / k)); return p; };
const raster = (n, m, S, T_, o = {}) => { for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < T_.length - 1; j++) feld(n, m, S[i], S[i + 1], T_[j], T_[j + 1]);
  for (let i = 0; i < S.length; i++) if (!(o.ohneS || []).includes(i)) { linie(n, m, [S[i], T_[0]], [S[i], T_.at(-1)]); nieten(n, m, [S[i], T_[0]], [S[i], T_.at(-1)]); }
  for (let j = 0; j < T_.length; j++) if (!(o.ohneT || []).includes(j)) { linie(n, m, [S[0], T_[j]], [S.at(-1), T_[j]], 7, '#2e2e2e', 80); nieten(n, m, [S[0], T_[j]], [S.at(-1), T_[j]]); } };

// ---- Rumpf vorn: (x, Anteil des Umfangs, 0 oben … 1 unten) ----
const mr = (x, f) => [x, f * bog(x)];
raster('rumpf_v', mr, [-3.4, -2.42, -1.35, -0.25, 0.98, 2.15, 3.3, 4.2, 4.72], [0.0, 0.17, 0.36, 0.66, 0.84, 1.0], { ohneS: [0, 8], ohneT: [0] });
feld('rumpf_v', mr, 4.72, 5.75, 0, 1, 0.36); for (const f of [0.25, 0.75]) linie('rumpf_v', mr, [4.72, f], [5.45, f], 5);
klappe('rumpf_v', 3.75, 0.28, 0.42, 0.26); klappe('rumpf_v', 2.72, 0.22, 0.62, 0.24, 0.05); klappe('rumpf_v', 1.55, 2.32, 0.0, 0.0, 0, 0, false); klappe('rumpf_v', 0.35, 2.33, 0.7, 0.32, 0.06); klappe('rumpf_v', -0.95, 2.28, 0.5, 0.3, 0.05); klappe('rumpf_v', -1.9, 2.2, 0.55, 0.26); rund('rumpf_v', 4.45, 1.0, 0.075); rund('rumpf_v', 3.0, 2.02, 0.08, 8); klappe('rumpf_v', 5.1, 0.62, 0.3, 0.14); klappe('rumpf_v', -2.9, 0.62, 0.55, 0.22, 0.04); klappe('rumpf_v', 4.45, 1.62, 0.3, 0.2);
// ---- Rumpf hinten ----
raster('rumpf_h', mr, [-8.15, -7.2, -6.35, -5.35, -4.02, -3.4], [0.0, 0.28, 0.55, 0.8, 1.0], { ohneT: [0], ohneS: [0, 2, 4] }); feld('rumpf_h', mr, -9.7, -8.15, 0, 1, 0.38);
klappe('rumpf_h', -4.7, 0.62, 0.62, 0.24, 0.05); klappe('rumpf_h', -5.9, 0.5, 0.4, 0.16, 0.03); klappe('rumpf_h', -4.6, 1.35, 0.5, 0.26, 0.05); rund('rumpf_h', -3.72, 1.0, 0.07);
// ---- Flügel: (Profiltiefe c, y) ----
const mf = (c, y) => [le(y) - c * (le(y) - te(y)), y], gerade = (u, v) => [u, v];
for (const [n, seite] of [['fl_oben', 1], ['fl_unten', 0]]) {
  raster(n, mf, [0.0, 0.115, 0.34, 0.60, 0.80, 1.0], [1.62, 2.3, 3.02, 3.78], { ohneS: [0, 5] });
  // Hohlkehle zum Rumpf: Felder aus geraden Spanten, Kehlnaht am Flügelanfang
  const xs = [-4.6, -2.75, -1.55, -0.35, 0.95, 2.2, 3.25, 4.9]; for (let i = 0; i < xs.length - 1; i++) feld(n, gerade, xs[i], xs[i + 1], -0.2, 1.62); for (const x of xs.slice(1, -1)) { linie(n, gerade, [x, -0.2], [x, 1.62]); nieten(n, gerade, [x, -0.2], [x, 1.62]); }
  linie(n, gerade, [-3.5, 1.62], [4.2, 1.62], 8); nieten(n, gerade, [-3.5, 1.62], [4.2, 1.62], 0.026);
  feld(n, mf, 0, 1, 3.78, 4.8); linie(n, mf, [-0.05, 3.78], [1.05, 3.78], 8); for (const x of [0.35, 1.15, 1.9]) linie(n, gerade, [x, 3.78], [x, 4.8], 6);
  // Vorflügel (vier Stücke) und Klappen (tiefe Spalte)
  for (const [a, b] of [[1.72, 2.22], [2.24, 2.74], [2.76, 3.26], [3.28, 3.72]]) { linie(n, mf, [0.115, a], [0.115, b], 13, '#161616'); for (const y of [a, b]) linie(n, mf, [0, y], [0.115, y], 9, '#1c1c1c'); }
  for (const [a, b] of [[1.76, 2.68], [2.76, 3.70]]) { linie(n, mf, [0.80, a], [0.80, b], 14, '#121212'); for (const y of [a, b]) linie(n, mf, [0.80, y], [1.02, y], 11, '#161616'); linie(n, mf, [0.93, a + 0.12], [0.93, b - 0.12], 5); }
  if (seite) { klappe(n, 1.55, 2.62, 0.5, 0.26, 0.05); klappe(n, 0.05, 2.02, 0.62, 0.3, 0.06); klappe(n, 0.3, 3.35, 0.36, 0.22); rund(n, 1.75, 3.45, 0.07); rund(n, -0.9, 1.95, 0.085, 8); klappe(n, 2.35, 2.05, 0.34, 0.2); klappe(n, 1.6, 0.85, 0.5, 0.26, 0.05); klappe(n, -2.15, 0.9, 0.42, 0.24, 0.04); }
  else { klappe(n, 1.35, 2.65, 0.7, 0.36, 0.08); klappe(n, 0.2, 2.0, 0.55, 0.34, 0.06); klappe(n, -0.3, 2.75, 0.4, 0.22); rund(n, 0.95, 3.4, 0.09, 8); klappe(n, 2.2, 1.95, 0.4, 0.24); klappe(n, 2.75, 1.0, 0.5, 0.3, 0.05); rund(n, 0.2, 1.0, 0.09, 8); }
}
// ---- Gondel: (x, Winkel in Grad; 0 zum Rumpf, 90 oben, 180 außen, 270 unten) ----
const mg = (x, a) => [x, a * Math.PI / 180 * 0.845], G = 'gondel';
raster(G, mg, [0.42, 1.62, 2.86], [0, 72, 150, 228, 300, 360], { ohneS: [0, 2], ohneT: [0, 2, 3, 5] }); raster(G, mg, [-0.52, 0.42], [0, 40, 84, 132, 196, 246, 300, 360], { ohneS: [1], ohneT: [0, 7] });
for (const a of [150, 228]) { linie(G, mg, [0.42, a], [2.86, a], 12, '#181818', 60); nieten(G, mg, [0.42, a], [2.86, a], 0.055, 0.09); }
for (let a = 0; a < 360; a += 15) { feld(G, mg, -0.95, -0.52, a, a + 15, 0.30 + 0.16 * zuf()); linie(G, mg, [-0.96, a], [-0.52, a], 9, '#1c1c1c'); }      // Schuppen am Düsenende
klappe(G, 2.2, 1.62, 0.55, 0.3, 0.06); klappe(G, 1.05, 1.75, 0.42, 0.22); klappe(G, 1.95, 2.78, 0.0, 0.0, 0, 0, false); klappe(G, 2.25, 3.05, 0.42, 0.24, 0.05); klappe(G, 1.0, 3.12, 0.5, 0.18, 0.04); rund(G, 2.35, 0.75, 0.085, 8); klappe(G, 0.0, 2.1, 0.36, 0.2); klappe(G, 0.0, 3.35, 0.4, 0.26, 0.05); klappe(G, 1.2, 0.95, 0.5, 0.3, 0.06); rund(G, 0.85, 2.62, 0.05, 4);
// ---- Nadelkegel, Hutze, Schwanz, Beinhülle ----
const md = (x, a) => [x, a * Math.PI / 180 * 0.45]; raster('dorn', md, [-3.2, -1.75, -0.6], [0, 60, 120, 180, 240, 300, 360], { ohneT: [0, 6], ohneS: [2] }); feld('dorn', md, -4.6, -3.2, 0, 360, 0.42); feld('dorn', md, -6.0, -4.6, 0, 360, 0.34);
raster('hutze', gerade, [-6.7, -5.4, -4.2, -3.35, -2.4], [-0.02, 0.36, 0.78, 1.3], { ohneS: [0, 4], ohneT: [0, 3] }); klappe('hutze', -3.85, 0.57, 0.5, 0.2, 0.04); klappe('hutze', -4.75, 0.42, 0.42, 0.16, 0.03);
raster('schwanz', gerade, [-8.9, -6.2], [-0.05, 0.5, 1.2], { ohneS: [0, 1], ohneT: [0, 2] }); linie('schwanz', gerade, [-7.72, 0.12], [-8.42, 1.0], 11, '#161616');
raster('huelle', gerade, [-0.75, 0.18, 1.52, 2.02, 2.42], [-0.95, -0.5, 0.5, 0.95], { ohneS: [0, 4], ohneT: [0, 3] }); for (const s of [1, -1]) { klappe('huelle', 1.0, s * 0.68, 0.0, 0.0, 0, 0, false); klappe('huelle', 0.75, s * 0.72, 0.4, 0.14, 0.03); }

// ---- Farbreste (Kraehengelb): Flächen, in denen der alte Lack noch hält (Wert = Anteil, der übrig ist) ----
fleck(C, 'fl_oben', band(mf, 0.15, 0.27, 1.75, 3.72), 118, 0.05); fleck(C, 'fl_oben', band(mf, 0.17, 0.24, 2.0, 3.1), 168, 0.08); fleck(C, 'fl_oben', band(gerade, -1.9, -0.9, 1.15, 1.45), 80, 0.12);
fleck(C, 'rumpf_v', band(mr, -3.4, -1.2, 0.30, 0.37), 112, 0.05); fleck(C, 'rumpf_v', band(mr, 4.05, 4.68, 0.05, 0.62), 122, 0.05); fleck(C, 'rumpf_v', band(mr, 4.2, 4.6, 0.2, 0.45), 168, 0.08);
fleck(C, 'rumpf_h', band(mr, -5.3, -3.4, 0.27, 0.45), 140, 0.08); fleck(C, 'rumpf_h', band(mr, -7.15, -6.4, 0.0, 1.0), 105, 0.05);
fleck(C, 'hutze', band(gerade, -4.9, -2.9, 0.42, 0.72), 118, 0.08); fleck(C, G, band(mg, 2.45, 2.80, 4, 356), 112, 0.03); fleck(C, G, band(mg, 2.5, 2.76, 95, 215), 172, 0.05); fleck(C, G, band(mg, 0.5, 1.2, 100, 140), 92, 0.12);
fleck(C, 'schwanz', band(gerade, -8.9, -7.0, 0.72, 1.2), 186, 0.03); fleck(C, 'huelle', band(gerade, 1.6, 2.4, -0.95, 0.95), 120, 0.05);
// ---- Matte Flächen: Blendschutz vor der Kanzel, Trittflächen auf der Wurzel ----
fleck(X, 'rumpf_v', [[0.7, -0.05], [0.7, 0.50], [1.6, 0.47], [3.0, 0.38], [4.1, 0.24], [4.66, 0.12], [4.66, -0.05]], 235, 0.01);
fleck(X, 'fl_oben', band(gerade, -2.45, -0.45, 1.12, 1.50), 215, 0.01);

const umriss = n => `<clipPath id="c_${n}"><path d="${J.umriss[n].map(p => pfad(n, p, 1)).join('')}"/></clipPath>`;
const blatt = (o, bg, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><defs>${[1, 3, 5, 8, 12].map(w => `<filter id="w${w}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${F(w / 100 * K)}"/></filter>`).join('')}${Object.keys(J.umriss).map(n => `<mask id="m_${n}" maskUnits="userSpaceOnUse" x="0" y="0" width="${N}" height="${N}"><path d="${J.umriss[n].map(p => pfad(n, p, 1)).join('')}" fill="#fff" stroke="#fff" stroke-width="22"/></mask>`).join('')}</defs><rect width="100%" height="100%" fill="${bg}"/>${Object.entries(o).map(([n, s]) => `<g mask="url(#m_${n})">${s.join('')}</g>`).join('')}${extra}</svg>`;
const lauf = async (svg, datei, gr, blur) => { let i = sharp(Buffer.from(svg), { unlimited: true, limitInputPixels: false }).flatten({ background: '#000' }).greyscale(); if (blur) i = i.blur(blur); if (gr !== N) i = sharp(await i.png().toBuffer()).resize(gr, gr); await i.toColourspace('b-w').png().toFile(path.join(D, datei)); };
await Promise.all([lauf(blatt(H, '#808080'), 'ms-hoehe.png', N, 0.55), lauf(blatt(T, '#6e6e6e'), 'ms-ton.png', 2048, 0.6), lauf(blatt(C, '#000'), 'ms-farbe.png', 2048, 0), lauf(blatt(X, '#000'), 'ms-matt.png', 2048, 0)]);
if (process.argv.includes('schau')) await sharp(Buffer.from(blatt({}, '#333', Object.keys(J.umriss).map(n => J.umriss[n].map(p => `<path d="${pfad(n, p, 1)}" fill="#8ac" fill-opacity=".5" stroke="#fff" stroke-width="6"/>`).join('')).join(''))), { limitInputPixels: false }).resize(900).toFile(path.join(D, 'ms-inseln.png'));
// Fürs Spiel (src/models/blankmetall.ts): ms_hoehe (4096, grau) und ms_maske (2048: R = Blechton bis 0,7, matt = 1; G = Ecken; B = Lack)
if (process.argv.includes('spiel')) {
  const roh = n => sharp(path.join(D, n)).resize(2048, 2048).extractChannel(0).raw().toBuffer(), [ton, eck, farbe, matt] = await Promise.all(['ms-ton.png', 'ms-ecken.png', 'ms-farbe.png', 'ms-matt.png'].map(roh)), o = Buffer.alloc(2048 * 2048 * 3);
  for (let i = 0; i < 2048 * 2048; i++) { const m = matt[i] / 255; o[i * 3] = Math.round(Math.min(ton[i], 178) * (1 - m) + 255 * m); o[i * 3 + 1] = eck[i]; o[i * 3 + 2] = farbe[i]; }
  const Z = path.join(D, '..', '..', 'tex-world'); await Promise.all([sharp(o, { raw: { width: 2048, height: 2048, channels: 3 } }).png().toFile(path.join(Z, 'ms_maske@2048.png')), fs.promises.copyFile(path.join(D, 'ms-hoehe.png'), path.join(Z, 'ms_hoehe@4096.png'))]);
}
console.log('Plattenbild fertig');
