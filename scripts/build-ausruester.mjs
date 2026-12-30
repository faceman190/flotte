// Einrichtung des Ausrüsters (Bastion, Deck 3): nimmt die Ausgabe aus Blender (laden_roh.glb), stellt die Bilder um und packt sie als lazy/Ausruester.
//   node scripts/build-ausruester.mjs [Pfad zu laden_roh.glb]      (ohne Angabe: asset-src/glb/lazy/Ausruester.glb nur neu packen)
//   node scripts/build-ausruester.mjs [Pfad zu stand_roh.glb | -] Waffenstand      dasselbe für die Insel der Firma Holtbrand (lazy/Waffenstand); - heißt nur neu packen
//   node scripts/build-ausruester.mjs boden Pfad/boden_licht.png                   nur das gebackene Bodenbild in Ausruester.glb tauschen
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld } from '@gltf-transform/functions'; import { packLazy, lazyOpts } from './lazy-pack.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), NAME = process.argv[2] !== 'boden' && process.argv[3] || 'Ausruester', SRC = path.join(ROOT, `asset-src/glb/lazy/${NAME}.glb`), OUT = path.join(ROOT, 'public/assets'), MAN = path.join(OUT, 'manifest.json'), roh = process.argv[2];
if (roh === 'boden') {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(SRC), t = doc.getRoot().listMaterials().find(m => m.getName() === 'boden_fertig').getBaseColorTexture();
  t.setImage(new Uint8Array(await sharp(process.argv[3]).resize(3072, null).webp({ quality: 88, effort: 6 }).toBuffer())).setMimeType('image/webp'); fs.writeFileSync(SRC, Buffer.from(await io.writeBinary(doc)));
} else if (roh && roh !== '-') {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(roh), R = doc.getRoot();
  for (const m of R.listMaterials()) {
    const n = m.getName(), klein = async (t, b, q) => { if (!t) return; t.setImage(new Uint8Array(await sharp(Buffer.from(t.getImage())).resize(b, null, { withoutEnlargement: true }).webp({ quality: q, effort: 6 }).toBuffer())).setMimeType('image/webp'); };
    if (/^w_bild/.test(n)) { const t = m.getBaseColorTexture() || m.getEmissiveTexture(); m.setBaseColorTexture(t).setEmissiveTexture(null); await klein(t, 832, 88); continue; }
    await klein(m.getBaseColorTexture(), n === 'wand_fertig' ? 4096 : n === 'stand_fertig' ? 2048 : n === 'boden_fertig' ? 3072 : 768, /_fertig$/.test(n) ? 88 : 84); await klein(m.getNormalTexture(), 512, 82); await klein(m.getMetallicRoughnessTexture(), 256, 80); m.setOcclusionTexture(null); if (!/^w_/.test(n)) await klein(m.getEmissiveTexture(), 256, 80);
  }
  for (const m of R.listMeshes()) for (const p of m.listPrimitives()) { const n = p.getMaterial()?.getName() || ''; if (/_fertig$|^w_(?!glas)/.test(n)) p.setAttribute('NORMAL', null); if (/^w_(?!bild)/.test(n)) p.setAttribute('TEXCOORD_0', null); p.setAttribute('TEXCOORD_1', null); p.setAttribute('TANGENT', null); }
  await doc.transform(dedup(), prune(), weld()); fs.writeFileSync(SRC, Buffer.from(await io.writeBinary(doc)));
  let t = 0; for (const m of R.listMeshes()) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3; console.log('Dreiecke', t, 'Stoffe', R.listMaterials().length);
}
const m = JSON.parse(fs.readFileSync(MAN, 'utf8')), hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10), src = fs.readFileSync(SRC), buf = await packLazy(src, lazyOpts(NAME)), key = 'lazy/' + NAME, rel = `${key}.${hash(buf)}.glb`;
if (m.files[key]) fs.rmSync(path.join(OUT, m.files[key].url.slice(7)), { force: true });
fs.writeFileSync(path.join(OUT, rel), buf); m.files[key] = { url: 'assets/' + rel, size: buf.length, pack: 'lazy', orig: src.length }; console.log(key, (buf.length / 1048576).toFixed(2), 'MB');
m.packs = {}; for (const f of Object.values(m.files)) { const p = (m.packs[f.pack] ||= { files: 0, size: 0 }); p.files++; p.size += f.size; } m.v = hash(Buffer.from(JSON.stringify(m.files))); fs.writeFileSync(MAN, JSON.stringify(m));
