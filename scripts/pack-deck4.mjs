// Deck 3 der Bastion, vierte Fassung (mit dem Weg vom Hangar): packt die Ergebnisse aus asset-src/neu/bastion/d4 (tex, licht, glb) in fertige Dateien fürs Spiel.
//   node scripts/pack-deck4.mjs [tex] [licht] [glb] [werte]      (ohne Angabe: alles; vorher d4_plan.mjs)
// Bilderstapel: nur die Lagen, die zum Hangar dazukommen (tex/h3_fein_…, tex/h3_tafel_…, dieselbe Art wie in pack-hangar3.mjs).
// Ergebnis: asset-src/fertig/tex/*.webp und asset-src/fertig/base/*.glb. build-assets.mjs übernimmt beides unverändert (Paket world).
// Dazu werden public/assets und das Manifest gleich mitgeführt, damit ein einzelner Teil ohne ganzen Lauf von build-assets ausgetauscht werden kann.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { dedup, prune, reorder, quantize } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), H3 = path.join(ROOT, 'asset-src/neu/bastion/d4'), FT = path.join(ROOT, 'asset-src/fertig/tex'), FB = path.join(ROOT, 'asset-src/fertig/base'), OUT = path.join(ROOT, 'public/assets');
const arg = process.argv.slice(2), will = k => !arg.length || arg.includes(k), hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10), MF = path.join(OUT, 'manifest.json'), man = JSON.parse(fs.readFileSync(MF, 'utf8')); let summe = 0;
fs.mkdirSync(FT, { recursive: true }); fs.mkdirSync(FB, { recursive: true });
function legen(key, ext, buf, pack = 'world') {
  if (key.startsWith('tex/')) fs.writeFileSync(path.join(FT, key.slice(4) + '.webp'), buf); else if (key.startsWith('base/')) fs.writeFileSync(path.join(FB, key.slice(5) + '.glb'), buf);
  const alt = man.files[key]; if (alt) fs.rmSync(path.join(OUT, alt.url.slice(7)), { force: true });
  const rel = `${key}.${hash(buf)}.${ext}`; fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true }); fs.writeFileSync(path.join(OUT, rel), buf); man.files[key] = { url: 'assets/' + rel, size: buf.length, pack }; summe += buf.length; console.log(key, (buf.length / 1e6).toFixed(2) + ' MB');
}
const FEIN = ['holz', 'leder', 'teppich', 'terrazzo'], TAFEL = ['d0', 'd1', 'p0', 'p1', 'p2', 'c0'];
const roh = async f => { const { data, info } = await sharp(f).flip().removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, n: info.width }; };      // gespiegelt: Zeile 0 = unten in Blender
function kanal(q, c, mitte) {      // ein Kanal als eigenes Feld; mitte: Mittelwert auf 0,5 schieben (Rauheit) oder strecken (Helligkeit)
  const n = q.n * q.n, o = Buffer.alloc(n); let s = 0; for (let i = 0; i < n; i++) s += q.d[i * 3 + c]; s /= n;
  for (let i = 0; i < n; i++) { const v = q.d[i * 3 + c]; o[i] = Math.max(0, Math.min(255, Math.round(mitte === 'plus' ? v - s + 127.5 : mitte === 'mal' ? v * 127.5 / s : v))); } return o;
}
const mosaik = async (F, n, kx, ky, q) => { const W = n * kx, o = Buffer.alloc(W * n * ky); F.forEach((f, i) => { const x = (i % kx) * n, y = Math.floor(i / kx) * n; for (let r = 0; r < n; r++) f.copy(o, (y + r) * W + x, r * n, r * n + n); }); return sharp(o, { raw: { width: W, height: n * ky, channels: 1 } }).webp({ quality: q, effort: 5 }).toBuffer(); };
const halb = (b, n) => sharp(b, { raw: { width: n, height: n, channels: 1 } }).resize(n / 2, n / 2, { kernel: 'cubic' }).toColourspace('b-w').raw().toBuffer();
if (will('tex')) {
  for (const k of FEIN) { const a = await roh(path.join(H3, 'tex', k + '_a.png')), b = await roh(path.join(H3, 'tex', k + '_b.png')); legen('tex/h3_fein_' + k, 'webp', await mosaik([kanal(a, 0), kanal(a, 1), kanal(a, 2, 'plus'), kanal(b, 0, 'mal'), kanal(b, 1), kanal(b, 2)], a.n, 3, 2, 97)); }
  for (const k of TAFEL) {
    const a = await roh(path.join(H3, 'tex', k + '_a.png')), b = await roh(path.join(H3, 'tex', k + '_b.png'));
    legen('tex/h3_tafel_' + k, 'webp', await mosaik([kanal(a, 0), kanal(a, 1), kanal(a, 2, 'plus'), kanal(b, 0, 'mal')], a.n, 2, 2, 97)); legen('tex/h3_tafelm_' + k, 'webp', await mosaik([await halb(kanal(b, 1), b.n), await halb(kanal(b, 2), b.n)], b.n / 2, 2, 1, 92));
  }
  // Decals: Farbe unter den Rand ausgedehnt (sonst dunkle Säume beim Verkleinern), Schmutz und Reifenspuren schwächer
  { const D = JSON.parse(fs.readFileSync(path.join(H3, 'decals.json'), 'utf8')), { data, info } = await sharp(path.join(H3, 'tex/decals.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), n = info.width;
    const pr = Buffer.alloc(n * n * 4); for (let i = 0; i < n * n; i++) { const a = data[i * 4 + 3] / 255; for (let c = 0; c < 3; c++) pr[i * 4 + c] = data[i * 4 + c] * a; pr[i * 4 + 3] = data[i * 4 + 3]; }
    const rgb = Buffer.alloc(n * n * 3); let fertig = new Uint8Array(n * n); for (let i = 0; i < n * n; i++) if (data[i * 4 + 3] > 12) { fertig[i] = 1; for (let c = 0; c < 3; c++) rgb[i * 3 + c] = data[i * 4 + c]; }
    for (const s of [2, 5, 12, 30]) { const eb = async c => { const e = Buffer.alloc(n * n); for (let i = 0; i < n * n; i++) e[i] = pr[i * 4 + c]; return sharp(e, { raw: { width: n, height: n, channels: 1 } }).blur(s).toColourspace('b-w').raw().toBuffer(); }, w = await eb(3), cs = [await eb(0), await eb(1), await eb(2)]; for (let i = 0; i < n * n; i++) if (!fertig[i] && w[i] > 6) { fertig[i] = 1; for (let c = 0; c < 3; c++) rgb[i * 3 + c] = Math.min(255, cs[c][i] * 255 / w[i]); } }
    const al = Buffer.alloc(n * n); for (let i = 0; i < n * n; i++) al[i] = data[i * 4 + 3]; let sw = 0; for (const [k, [x, y, w, h]] of Object.entries(D.d)) { const f = /^oel/.test(k) ? 0.5 : /^(rand|reifen|russ)/.test(k) ? 0.62 : /^(lauf|kratz)/.test(k) ? 0.75 : 1; if (f < 1) { sw++; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) al[j * n + i] *= f; } }
    // Alpha nie ganz 0: WebP verwirft sonst die Farbe darunter (im Bild unsichtbar, der Shader wirft unter 0,01 weg)
    const o = Buffer.alloc(n * n * 4); for (let i = 0; i < n * n; i++) { for (let c = 0; c < 3; c++) o[i * 4 + c] = rgb[i * 3 + c]; o[i * 4 + 3] = Math.max(1, al[i]); } console.log('Decals: ' + sw + ' Spuren abgeschwächt'); legen('tex/d4_decals', 'webp', await sharp(o, { raw: { width: n, height: n, channels: 4 } }).webp({ quality: 92, alphaQuality: 96, effort: 5 }).toBuffer()); }
  legen('tex/d4_schirme', 'webp', await sharp(path.join(H3, 'tex/schirme.png')).removeAlpha().webp({ quality: 92, effort: 5, smartSubsample: true }).toBuffer());
}
if (will('licht')) for (const n of fs.readdirSync(path.join(H3, 'licht')).filter(x => x.endsWith('.png'))) { const d = /_dir\.png$/.test(n); legen('tex/' + n.replace('.png', ''), 'webp', await sharp(path.join(H3, 'licht', n)).removeAlpha().webp({ quality: d ? 88 : 92, effort: 5, smartSubsample: true }).toBuffer()); }
if (will('glb')) {
  await MeshoptEncoder.ready; await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  for (const n of fs.readdirSync(path.join(H3, 'glb')).filter(x => x.endsWith('.glb'))) {
    const doc = await io.readBinary(new Uint8Array(fs.readFileSync(path.join(H3, 'glb', n))));
    for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const A = p.getAttribute('POSITION').getArray(); for (let i = 0; i < A.length; i++) A[i] = Math.round(A[i] * 4096) / 4096;      // Raster von 0,25 mm: Die unteren Stellen werden 0 und packen gut
      const mat = p.getMaterial()?.getName() || ''; if (/glow|glass/.test(mat)) p.setAttribute('TEXCOORD_0', null); if (/glass|schirm/.test(mat)) p.setAttribute('COLOR_0', null); if (/glow|schirm/.test(mat)) p.setAttribute('NORMAL', null); }
    await doc.transform(dedup({ keepUniqueNames: true }), prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ pattern: /^(NORMAL|COLOR)(_\d+)?$/ }));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE }); legen('base/' + n.replace('.glb', ''), 'glb', Buffer.from(await io.writeBinary(doc)));
  }
}
if (will('glb') || will('werte')) { const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'asset-src/data/deck4.json'))), K = JSON.parse(fs.readFileSync(path.join(H3, 'kasten.json'))); J.blatt2 = ['d4_decals', 'd4_schirme']; for (const T of J.teile) Object.assign(T, K[T.name]); fs.writeFileSync(path.join(ROOT, 'asset-src/data/deck4.json'), JSON.stringify(J)); legen('data/deck4', 'json', Buffer.from(JSON.stringify(J)), 'core'); legen('data/deck_bastion4', 'json', fs.readFileSync(path.join(ROOT, 'asset-src/data/deck_bastion4.json')), 'core'); }
for (const k of ['base/Lichtraum2Deck3', ...Object.keys(man.files).filter(k => /^tex\/l2_pd_/.test(k)), 'data/lichtraum2_deck3', 'data/deck_bastion3']) if (process.argv.includes('altweg') && man.files[k]) { fs.rmSync(path.join(OUT, man.files[k].url.slice(7)), { force: true }); delete man.files[k]; console.log('entfernt', k); }
man.packs = {}; for (const f of Object.values(man.files)) { const p = (man.packs[f.pack] ||= { files: 0, size: 0 }); p.files++; p.size += f.size; } man.v = hash(Buffer.from(JSON.stringify(man.files))); fs.writeFileSync(MF, JSON.stringify(man)); console.log('zusammen', (summe / 1e6).toFixed(1), 'MB · Pakete', Object.entries(man.packs).map(([k, p]) => k + ' ' + (p.size / 1e6).toFixed(0)).join(', '));
