// Nacharbeit nach dem Backen (fe_lauf.py -- backen), vor pack-feierabend.mjs:   node asset-src/neu/feierabend/fe_nach.mjs
// Die Schultafel am Tisch A3 hängt vor einem Pilaster, dessen Wandleuchte sonst durch die Tafel ragt. Dieses Skript nimmt die Leuchte aus dem rohen Modell
// und glättet ihren hellen Fleck auf Tafel und Kreide. Mehrfach ausführen schadet nicht.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const A = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), GLB = path.join(A, 'glb/base/Lichtraum2Feierabend.glb'), PNG = path.join(A, 'tex-world/l2_feierabend_salon_lit@1536.png');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(GLB), v = [0, 0, 0], mitte = l => l.sort((a, b) => a - b)[l.length >> 1];
const prim = n => doc.getRoot().listNodes().filter(x => x.getName() === 'feierabend_salon').flatMap(x => x.getMesh().listPrimitives()).find(p => p.getMaterial().getName() === 'ext_l2_' + n);
const inLeuchte = ([x, h, z]) => x > -2.2 && x < -2.05 && h > 1.55 && h < 2.52 && Math.abs(z - 30) < 0.065;
for (const n of ['Champagner gebuerstet', 'Flaeche warm']) {
  const p = prim(n), a = p.getAttribute('POSITION'), I = p.getIndices(), alt = I.getArray(), neu = [];
  for (let i = 0; i < alt.length; i += 3) { const drin = [0, 1, 2].every(k => inLeuchte(a.getElement(alt[i + k], v))); if (!drin) neu.push(alt[i], alt[i + 1], alt[i + 2]); }
  I.setArray(new alt.constructor(neu)); console.log(n, (alt.length - neu.length) / 3, 'Dreiecke entfernt');
}
{ // Kreide: Licht je Eckpunkt höchstens der mittlere Wert
  const c = prim('Kreide').getAttribute('COLOR_0'), e = []; const N = c.getElementSize(); for (let k = 0; k < Math.min(3, N); k++) { const l = []; for (let i = 0; i < c.getCount(); i++) l.push(c.getElement(i, e)[k]); const g = mitte(l); for (let i = 0; i < c.getCount(); i++) { c.getElement(i, e); e[k] = Math.min(e[k], g); c.setElement(i, e); } console.log('Kreide Kanal', k, 'höchstens', g.toFixed(3)); }
}
{ // Tafelfläche in der Lichtkarte ebenso
  const p = prim('Tafelgruen'), t = p.getAttribute('TEXCOORD_0'), nn = p.getAttribute('NORMAL'), u = [], w = [], e = []; for (let i = 0; i < t.getCount(); i++) { if (nn.getElement(i, v)[0] < 0.9) continue; t.getElement(i, e); u.push(e[0]); w.push(e[1]); }
  const b = await sharp(PNG).raw({ depth: 'uchar' }).toBuffer({ resolveWithObject: true }), { width: W, height: H, channels: C } = b.info, d = b.data, x0 = Math.floor(Math.min(...u) * W), x1 = Math.ceil(Math.max(...u) * W), y0 = Math.floor(Math.min(...w) * H), y1 = Math.ceil(Math.max(...w) * H); console.log('Lichtkarte', W, H, C, x0, x1, y0, y1);
  for (let k = 0; k < Math.min(3, C); k++) { const l = []; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) l.push(d[(y * W + x) * C + k]); const g = mitte(l); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * C + k; d[i] = Math.min(d[i], g); } console.log('Tafel Kanal', k, 'höchstens', g); }
  await sharp(d, { raw: { width: W, height: H, channels: C } }).png().toFile(PNG + '.neu'); fs.renameSync(PNG + '.neu', PNG);
}
await io.write(GLB, doc);
