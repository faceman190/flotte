// Kartentische zum Hinsetzen (kasinoSitz.ts): Karten, Einsätze und Markenstapel vor den vier Plätzen waren Teil des gebackenen Modells.
//   node asset-src/neu/feierabend/fe_tischfrei.mjs      danach: node scripts/pack-feierabend.mjs deck licht
// Arbeitet auf dem fertigen Modell (asset-src/fertig/base), das rohe liegt nicht im Repository. Mehrfach ausführen schadet nicht.
// Nach einem neuen Backen: in fe_spiel.py spieltisch_() sind dieselben Stücke hinter LEER ausgelassen.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), GLB = path.join(A, 'fertig/base/Lichtraum2Feierabend.glb');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), doc = await io.read(GLB);
const TISCH = [[28, -20.2], [34.6, -25.8], [40.2, -20.2]], F = 0.9, PI = Math.PI, v = [0, 0, 0];      // Mitte im Bauplan (deck_feierabend.json, Platz des Gebers)
const SITZ = TISCH.flatMap(([tx, ty]) => [0, 1, 2, 3].map(i => { const a = PI + (i + 0.5) * PI / 4; return { x: tx + Math.cos(a) * 0.985, y: ty + 0.35 + Math.sin(a) * 0.985 * 0.92, X: [-Math.sin(a), Math.cos(a)], Y: [-Math.cos(a), -Math.sin(a)] }; }));
// Stapel stehen auf dem Tuch (Unterkante genau F), Karten liegen höchstens 4 mm darüber: Kartenschlitten und Schild daneben bleiben
const drin = ([x, h, z], stapel, karte) => h > F - 0.0004 && h < F + 0.07 && SITZ.some(s => { const dx = x - s.x, dy = -z - s.y, u = dx * s.X[0] + dy * s.X[1], w = dx * s.Y[0] + dy * s.Y[1]; return (stapel && u > -0.176 && u < 0.026 && Math.abs(w) < 0.046) || (karte && h < F + 0.0045 && Math.abs(u) < 0.072 && w > 0.09 && w < 0.23); });
let weg = 0; const je = {};
for (const n of doc.getRoot().listNodes()) for (const p of n.getMesh()?.listPrimitives() || []) {
  const name = p.getMaterial().getName().replace('ext_l2_', ''); const stapel = /^(Marke |Kartenweiss|Klavierlack|Messing poliert)/.test(name), karte = /^(Kartenweiss|Schrift schwarz|Schrift rot|Weinlack|Marke rot)/.test(name); if (!stapel && !karte) continue;
  const a = p.getAttribute('POSITION'), I = p.getIndices(), alt = I.getArray(), neu = [];
  for (let i = 0; i < alt.length; i += 3) if (![0, 1, 2].every(k => drin(a.getElement(alt[i + k], v), stapel, karte))) neu.push(alt[i], alt[i + 1], alt[i + 2]);
  if (neu.length < alt.length) { const d = (alt.length - neu.length) / 3; weg += d; je[n.getName() + ' ' + name] = d; if (process.argv[2] !== 'nur') I.setArray(new alt.constructor(neu)); }
}
console.log(weg, 'Dreiecke entfernt', je);
if (weg && process.argv[2] !== 'nur') await io.write(GLB, doc);
