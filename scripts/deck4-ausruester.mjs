// Ausrüster auf Deck 3 der Bastion: nimmt die alten Bühnen, Regale, Waren, Schilder und Bodenaufdrucke aus base/Deck4 heraus. Ihren Platz füllt lazy/Ausruester
// (src/game/ausruester.ts). Die Blender-Quellen des Decks bleiben, wie sie sind; nach einem neuen Lauf von pack-deck4.mjs glb muss dieses Skript wieder laufen.
//   node scripts/deck4-ausruester.mjs [pruefen]      (nach deck4-waffenwand.mjs)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { prune, reorder } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), F = path.join(ROOT, 'asset-src/fertig/base/Deck4.glb'), OUT = path.join(ROOT, 'public/assets'), MF = path.join(OUT, 'manifest.json');
// Ladenmaß in Metern: quer X = z + 98,25 · Tiefe Y ab dem Eingang = x - 9 · Höhe. Gilt spiegelbildlich für beide Seiten: |X| von, bis, Y von, bis
const RAUM = [[5.30, 8.32, 1.10, 8.75, 'Bühnen, Schilder und Plakate'], [3.52, 8.32, 12.10, 13.0, 'Rückwandregale'], [7.40, 8.32, 8.75, 12.6, 'Seitenwände'], [0, 5.30, 1.10, 8.75, 'Bodenaufdrucke']];
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), doc = await io.read(F), pr = process.argv.includes('pruefen'); let weg = 0;
for (const n of doc.getRoot().listNodes()) {
  if (!n.getMesh() || !/^(ausr|halle)/.test(n.getName() + n.getMesh().getName())) continue; const halle = /^halle/.test(n.getName() + n.getMesh().getName()); const W = n.getWorldMatrix();
  for (const p of n.getMesh().listPrimitives()) {
    const pa = p.getAttribute('POSITION'), I = p.getIndices().getArray(), nv = pa.getCount(), v = [], P = new Float64Array(nv * 3), U = new Int32Array(nv).map((_, i) => i), H = new Map(), G = [0, 0, 0];
    const f = i => { while (U[i] !== i) i = U[i] = U[U[i]]; return i; };
    for (let i = 0; i < nv; i++) { pa.getElement(i, v); for (let k = 0; k < 3; k++) G[k] = W[k] * v[0] + W[4 + k] * v[1] + W[8 + k] * v[2] + W[12 + k]; P[i * 3] = G[2] + 98.25; P[i * 3 + 1] = G[0] - 9; P[i * 3 + 2] = G[1]; const q = [0, 1, 2].map(k => Math.round(P[i * 3 + k] * 4000)).join(); const h = H.get(q); if (h === undefined) H.set(q, i); else U[f(i)] = f(h); }
    for (let t = 0; t < I.length; t += 3) { U[f(I[t])] = f(I[t + 1]); U[f(I[t + 1])] = f(I[t + 2]); }
    const B = new Map(); for (let i = 0; i < nv; i++) { const r = f(i), b = B.get(r) || B.set(r, [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]).get(r); for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], P[i * 3 + k]); b[k + 3] = Math.max(b[k + 3], P[i * 3 + k]); } }
    // halle: nur die alten Helme auf den Sockeln in den beiden Schaufenstern. Schale des Ladens (Boden, Wände, Leisten, Decke) reicht immer über einen Raum hinaus und bleibt; Bodenaufdrucke nur bis 3 cm Höhe
    const drin = r => { const b = B.get(r); if (halle) return [1, -1].some(s => { const l = s > 0 ? b[0] : -b[3], h = s > 0 ? b[3] : -b[0]; return l > 5.6 && h < 8.0; }) && b[1] > 0 && b[4] < 1.1 && b[2] > 1.24 && b[5] < 2.1; return RAUM.some(([x0, x1, y0, y1], i) => [1, -1].some(s => { const l = s > 0 ? b[0] : -b[3], h = s > 0 ? b[3] : -b[0]; return (i === 3 ? h <= x1 && l >= -x1 && b[5] < .03 && /dec/.test(p.getMaterial()?.getName() || '') : l >= x0 && h <= x1) && b[1] >= y0 && b[4] <= y1; }) && b[5] < 4.25); }, neu = []; for (let t = 0; t < I.length; t += 3) if (!drin(f(I[t]))) neu.push(I[t], I[t + 1], I[t + 2]);
    if (pr && !halle) for (const [r, b] of B) if (!drin(r) && b[1] > .9 && Math.max(Math.abs(b[0]), Math.abs(b[3])) > 2.7 && b[5] > .001) console.log('   bleibt', n.getName(), p.getMaterial()?.getName(), b.map(x => x.toFixed(2)).join(' '));
    const w = (I.length - neu.length) / 3; if (!w) continue; weg += w; console.log(n.getName(), p.getMaterial()?.getName(), w, 'von', I.length / 3, 'Dreiecken weg');
    if (neu.length) p.getIndices().setArray(new Uint32Array(neu)); else p.dispose();
  }
}
console.log('zusammen', weg); if (pr || !weg) process.exit(0);
await doc.transform(prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder, target: 'size' }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const buf = Buffer.from(await io.writeBinary(doc)), hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10), man = JSON.parse(fs.readFileSync(MF, 'utf8')), alt = man.files['base/Deck4'], rel = `base/Deck4.${hash(buf)}.glb`;
console.log('base/Deck4', (fs.statSync(F).size / 1048576).toFixed(2), '→', (buf.length / 1048576).toFixed(2), 'MB'); fs.writeFileSync(F, buf);
fs.rmSync(path.join(OUT, alt.url.slice(7)), { force: true }); fs.writeFileSync(path.join(OUT, rel), buf); man.files['base/Deck4'] = { ...alt, url: 'assets/' + rel, size: buf.length };
man.packs = {}; for (const f of Object.values(man.files)) { const p = (man.packs[f.pack] ||= { files: 0, size: 0 }); p.files++; p.size += f.size; } man.v = hash(Buffer.from(JSON.stringify(man.files))); fs.writeFileSync(MF, JSON.stringify(man));
