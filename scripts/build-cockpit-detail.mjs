// Detailtexturen für die Cockpits (Stil 2): kachelnde Oberflächen ohne Vorlage aus dem Netz, alles hier erzeugt.
//   node scripts/build-cockpit-detail.mjs  →  asset-src/tex-world/cpd_<art>_nrm.png (danach npm run assets)
// Je Bildpunkt: R, G = Normale (x, y; 0,5 = flach), B = Rauheit (0,5 = unverändert), A = Vertiefung (1 = frei, dunkler = Schmutz in Ritzen).
// Der Cockpit-Shader (src/game/cockpitStil2.ts) legt sie dreiachsig auf (aus der Lage im Cockpit, ohne Texturkoordinaten).
// Alles kachelt nahtlos: Rauschen mit Periode, Kratzer und Muster laufen über den Rand.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1'), '..', 'asset-src', 'tex-world');
const N = 512;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function hash(i, j, s) { let h = (i * 374761393 + j * 668265263 + s * 2147483647) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// Wertrauschen mit Periode px × py Zellen über das ganze Bild (kachelt)
function vnoise(x, y, px, py, s) {
  const fx = x / N * px, fy = y / N * py, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
  const a = hash(((i % px) + px) % px, ((j % py) + py) % py, s), b = hash((((i + 1) % px) + px) % px, ((j % py) + py) % py, s);
  const c = hash(((i % px) + px) % px, (((j + 1) % py) + py) % py, s), d = hash((((i + 1) % px) + px) % px, (((j + 1) % py) + py) % py, s);
  const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return (a * (1 - su) + b * su) * (1 - sv) + (c * (1 - su) + d * su) * sv;
}
function fbm(x, y, p, okt, s, py = p) { let t = 0, a = 1, w = 0; for (let k = 0; k < okt; k++) { t += a * vnoise(x, y, p << k, py << k, s + k * 17); w += a; a *= 0.5; } return t / w; }
const feld = () => new Float32Array(N * N);
const at = (F, x, y) => F[((y % N + N) % N) * N + ((x % N + N) % N)];
// Kratzer: Linien mit zufälliger Richtung, über den Rand fortgesetzt; ritzt die Höhe ein und macht die Stelle blanker
function kratzer(H, R, n, seed, tief, len = [20, 140], breite = 1.0, richtung = null) {
  const r = rng(seed);
  for (let k = 0; k < n; k++) {
    const x0 = r() * N, y0 = r() * N, a = richtung === null ? r() * Math.PI : richtung + (r() - 0.5) * 0.25, L = len[0] + r() * (len[1] - len[0]), t = tief * (0.4 + r() * 0.6);
    const krumm = (r() - 0.5) * 0.004;
    for (let s = 0; s < L; s += 0.5) {
      const aa = a + krumm * s, x = x0 + Math.cos(aa) * s, y = y0 + Math.sin(aa) * s, f = Math.sin(Math.PI * s / L);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xi = Math.round(x) + dx, yi = Math.round(y) + dy, d = Math.hypot(xi - x, yi - y); if (d > breite + 0.8) continue;
        const w = Math.max(0, 1 - d / (breite + 0.8)) * f, i = ((yi % N + N) % N) * N + ((xi % N + N) % N);
        H[i] -= t * w; if (R) R[i] = Math.min(R[i], 0.5 - 0.22 * w);
      }
    }
  }
}
function schreiben(name, H, R, C, staerke) {
  const buf = Buffer.alloc(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (at(H, x + 1, y) - at(H, x - 1, y)) * staerke, dy = (at(H, x, y + 1) - at(H, x, y - 1)) * staerke, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
    buf[i] = Math.round((0.5 - 0.5 * dx / l) * 255); buf[i + 1] = Math.round((0.5 - 0.5 * dy / l) * 255);
    buf[i + 2] = Math.round(Math.max(0, Math.min(1, R[y * N + x])) * 255); buf[i + 3] = Math.round(Math.max(0, Math.min(1, C[y * N + x])) * 255);
  }
  const ziel = path.join(OUT, `cpd_${name}_nrm.png`);
  return sharp(buf, { raw: { width: N, height: N, channels: 4 } }).png({ compressionLevel: 9 }).toFile(ziel).then(() => console.log('geschrieben', path.relative(process.cwd(), ziel)));
}
const auf = (F, v) => F.fill(v);
const arten = {
  // Lack auf Formteilen: Orangenhaut, feine und gröbere Kratzer, Wolken in der Rauheit, Schmutz in seltenen Dellen (eine Kachel ≈ 0,5 m)
  lack() {
    const H = feld(), R = feld(), C = feld();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x; H[i] = fbm(x, y, 48, 3, 1) * 0.6 + fbm(x, y, 8, 3, 2) * 0.4;
      R[i] = 0.5 + (fbm(x, y, 4, 4, 3) - 0.5) * 0.5 + (fbm(x, y, 32, 2, 4) - 0.5) * 0.12; C[i] = 1 - Math.max(0, fbm(x, y, 6, 3, 5) - 0.62) * 1.4;
    }
    kratzer(H, R, 180, 11, 0.35, [6, 40], 0.5);      // nur feine, kurze Kratzer: lange Riefen sahen auf großen hellen Flächen wie Knitter aus
    return schreiben('lack', H, R, C, 3.0);
  },
  // gebürstetes Metall: Schliff entlang x, einzelne tiefere Riefen, wenige Kratzer quer (Kachel ≈ 0,3 m)
  metall() {
    const H = feld(), R = feld(), C = feld(); auf(C, 1);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x; H[i] = vnoise(x, y, 2, 512, 7) * 0.5 + vnoise(x, y, 8, 256, 8) * 0.3 + vnoise(x, y, 1, 128, 9) * 0.2;
      R[i] = 0.5 + (vnoise(x, y, 2, 64, 10) - 0.5) * 0.3 + (fbm(x, y, 4, 3, 11) - 0.5) * 0.2;
    }
    kratzer(H, R, 120, 13, 0.6, [30, 180], 0.5, Math.PI / 2);
    return schreiben('metall', H, R, C, 6.0);
  },
  // Carbon: Köperbindung 2/2, jeder Faserstrang leicht gewölbt, Glanz wechselt mit der Richtung (Kachel ≈ 8 cm, 8 × 8 Stränge)
  carbon() {
    const H = feld(), R = feld(), C = feld(); auf(C, 1); const S = N / 8;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const cx = Math.floor(x / S), cy = Math.floor(y / S), u = (x % S) / S, v = (y % S) / S, kette = ((cx + cy) >> 1) % 2 === 0;
      const prof = kette ? Math.sin(Math.PI * v) : Math.sin(Math.PI * u), faser = kette ? vnoise(x, y, 8, 256, 14) : vnoise(x, y, 256, 8, 15);
      H[y * N + x] = prof * 0.8 + faser * 0.08; R[y * N + x] = kette ? 0.36 : 0.62;
    }
    return schreiben('carbon', H, R, C, 5.0);
  },
  // Gummi: dichte Narbung, kleine Poren (Kachel ≈ 12 cm)
  gummi() {
    const H = feld(), R = feld(), C = feld();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; H[i] = fbm(x, y, 96, 2, 16); R[i] = 0.55 + (fbm(x, y, 16, 3, 17) - 0.5) * 0.3; C[i] = 1 - Math.max(0, 0.32 - vnoise(x, y, 128, 128, 18)) * 2.5; }
    return schreiben('gummi', H, R, C, 4.0);
  },
  // Guss und Strahlgut: körnig, matte und glatte Flecken (Kachel ≈ 0,25 m)
  guss() {
    const H = feld(), R = feld(), C = feld();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; H[i] = fbm(x, y, 128, 2, 19) * 0.7 + fbm(x, y, 16, 3, 20) * 0.3; R[i] = 0.5 + (fbm(x, y, 6, 3, 21) - 0.5) * 0.35; C[i] = 1 - Math.max(0, 0.25 - vnoise(x, y, 64, 64, 22)) * 2; }
    kratzer(H, R, 60, 23, 0.8, [10, 70], 0.6);
    return schreiben('guss', H, R, C, 3.5);
  },
  // Tränenblech für Böden: erhabene Linsen im Fischgrät, abgetretene Kuppen (Kachel ≈ 0,3 m, 8 × 8 Linsenpaare)
  boden() {
    const H = feld(), R = feld(), C = feld(); const S = N / 8;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const cx = Math.floor(x / S), cy = Math.floor(y / S), u = (x % S) / S - 0.5, v = (y % S) / S - 0.5, a = (cx + cy) % 2 ? Math.PI / 4 : -Math.PI / 4;
      const p = u * Math.cos(a) + v * Math.sin(a), q = -u * Math.sin(a) + v * Math.cos(a), d = (p / 0.36) ** 2 + (q / 0.09) ** 2, lin = Math.max(0, 1 - d);
      const i = y * N + x; H[i] = Math.sqrt(lin) * 0.9 + fbm(x, y, 64, 2, 24) * 0.06; R[i] = lin > 0.3 ? 0.32 : 0.55 + (fbm(x, y, 8, 3, 25) - 0.5) * 0.3; C[i] = lin > 0 ? 1 : 0.78 + fbm(x, y, 16, 2, 26) * 0.22;
    }
    kratzer(H, R, 80, 27, 0.5, [10, 80], 0.6);
    return schreiben('boden', H, R, C, 5.0);
  },
  // Stoff: Leinwandbindung (Kachel ≈ 6 cm, 32 Fäden)
  stoff() {
    const H = feld(), R = feld(), C = feld(); auf(C, 1); const S = N / 32;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const cx = Math.floor(x / S), cy = Math.floor(y / S), u = (x % S) / S, v = (y % S) / S, oben = (cx + cy) % 2 === 0;
      H[y * N + x] = (oben ? Math.sin(Math.PI * v) : Math.sin(Math.PI * u)) * 0.7 + vnoise(x, y, 64, 64, 28) * 0.15; R[y * N + x] = 0.6;
    }
    return schreiben('stoff', H, R, C, 3.0);
  },
};
// Poly Haven (CC0, asset-src/tex-src/polyhaven/<id>/nor.jpg, rough.jpg, ao.jpg): ins selbe Format packen.
// OpenGL-Normale hat G nach oben, hier zeigt G nach unten (wie oben) → G umkehren. Rauheit relativ zu ihrem Mittel, Verdeckung als Alpha.
const PH = path.join(OUT, '..', 'tex-src', 'polyhaven');
async function kanal(datei, n = N) { const { data } = await sharp(datei).resize(n, n).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return data; }
async function polyhaven(id, name, rauK = 1.0, aoK = 1.0) {
  const d = path.join(PH, id), nor = await kanal(path.join(d, 'nor.jpg')), ra = await kanal(path.join(d, 'rough.jpg'));
  const ao = fs.existsSync(path.join(d, 'ao.jpg')) ? await kanal(path.join(d, 'ao.jpg')) : null;
  const kn = nor.length / (N * N), kr = ra.length / (N * N), ka = ao ? ao.length / (N * N) : 0;
  let mittel = 0; for (let i = 0; i < N * N; i++) mittel += ra[i * kr]; mittel /= N * N;
  const buf = Buffer.alloc(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    buf[i * 4] = nor[i * kn]; buf[i * 4 + 1] = 255 - nor[i * kn + 1];
    buf[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(127.5 + (ra[i * kr] - mittel) * rauK)));
    buf[i * 4 + 3] = ao ? Math.round(255 - (255 - ao[i * ka]) * aoK) : 255;
  }
  const ziel = path.join(OUT, `cpd_${name}_nrm.png`);
  await sharp(buf, { raw: { width: N, height: N, channels: 4 } }).png({ compressionLevel: 9 }).toFile(ziel); console.log('geschrieben', path.relative(process.cwd(), ziel), '(Poly Haven ' + id + ')');
}
arten.lackstahl = () => polyhaven('blue_metal_plate', 'lackstahl', 1.0, 0.8);
arten.leder = () => polyhaven('leather_white', 'leder', 1.2, 0.7);
arten.blech = () => polyhaven('metal_plate', 'blech', 1.0, 0.8);
fs.mkdirSync(OUT, { recursive: true });
const wahl = process.argv.slice(2); for (const [k, f] of Object.entries(arten)) if (!wahl.length || wahl.includes(k)) await f();
