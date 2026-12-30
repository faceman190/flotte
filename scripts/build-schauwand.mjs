// Schauwand des Ausrüsters (Bastion, Deck 3): nimmt die Ausgabe aus Blender (wand_roh.glb), stellt die Bilder um und packt sie als lazy/Schauwand.
//   node scripts/build-schauwand.mjs [Pfad zu wand_roh.glb]      (ohne Angabe: asset-src/glb/lazy/Schauwand.glb nur neu packen)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld } from '@gltf-transform/functions'; import { packLazy, lazyOpts } from './lazy-pack.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.join(ROOT, 'asset-src/glb/lazy/Schauwand.glb'), OUT = path.join(ROOT, 'public/assets'), MAN = path.join(OUT, 'manifest.json'), roh = process.argv[2];
if (roh) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(roh), R = doc.getRoot();
  for (const m of R.listMaterials()) {
    const g = m.getName() === 'wand_fertig', klein = async (t, n, q) => { if (!t) return; const w = t.getSize()?.[0] || n; t.setImage(new Uint8Array(await sharp(Buffer.from(t.getImage())).resize(Math.min(w, n), Math.min(w, n)).webp({ quality: q, effort: 6 }).toBuffer())).setMimeType('image/webp'); };
    await klein(m.getBaseColorTexture(), g ? 2048 : 768, g ? 90 : 84); await klein(m.getNormalTexture(), 512, 82); await klein(m.getMetallicRoughnessTexture(), 256, 80); m.setOcclusionTexture(null);
  }
  for (const m of R.listMeshes()) for (const p of m.listPrimitives()) { const n = p.getMaterial()?.getName() || ''; if (/L_glass/.test(n)) { p.dispose(); continue; } if (n === 'wand_fertig') p.setAttribute('NORMAL', null); if (/^w_/.test(n)) { p.setAttribute('NORMAL', null); p.setAttribute('TEXCOORD_0', null); } }
  await doc.transform(dedup(), prune(), weld()); fs.writeFileSync(SRC, Buffer.from(await io.writeBinary(doc)));
  let t = 0; for (const m of R.listMeshes()) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3; console.log('Dreiecke', t, 'Stoffe', R.listMaterials().length);
}
const m = JSON.parse(fs.readFileSync(MAN, 'utf8')), hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10), src = fs.readFileSync(SRC), buf = await packLazy(src, lazyOpts('Schauwand')), key = 'lazy/Schauwand', rel = `${key}.${hash(buf)}.glb`;
if (m.files[key]) fs.rmSync(path.join(OUT, m.files[key].url.slice(7)), { force: true });
fs.writeFileSync(path.join(OUT, rel), buf); m.files[key] = { url: 'assets/' + rel, size: buf.length, pack: 'lazy', orig: src.length }; console.log(key, (buf.length / 1048576).toFixed(2), 'MB');
m.packs = {}; for (const f of Object.values(m.files)) { const p = (m.packs[f.pack] ||= { files: 0, size: 0 }); p.files++; p.size += f.size; } m.v = hash(Buffer.from(JSON.stringify(m.files))); fs.writeFileSync(MAN, JSON.stringify(m));
