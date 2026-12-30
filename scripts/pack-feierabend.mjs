// Spielschiff „Feierabend“ (docs/kasino.md): packt Modell, Deck, Licht und Daten in fertige Spieldateien und trägt sie in die Paketliste ein,
// ohne den ganzen Lauf von build-assets.
//   node scripts/pack-feierabend.mjs [schiff] [deck] [licht] [bilder] [daten] [dinge] [stimmen]      (ohne Angabe: alles)
//   node scripts/pack-feierabend.mjs liste      nur die Paketliste nachtragen (nach einem Zusammenführen, wenn manifest.json von einem anderen Zweig stammt)
// Quellen: asset-src/glb/deco/Feierabend(Fern).glb (fe_export.py), asset-src/glb/base/Lichtraum2Feierabend.glb (roh, nicht im Repository; fe_lauf.py -- backen),
// asset-src/tex-world/l2_feierabend_*_lit@*.png und feierabend_*_{c,n}@*.png (Materialbilder), asset-src/data/{deck,lichtraum2}_feierabend.json.
// dinge: Marken, Karten, Gläser und Flaschen aus asset-src/neu/kasinodinge (kd_bau.py, kd_bilder.mjs) → deco/Kasinodinge, tex/kd_*, data/kasinodinge.
// Stimmen: asset-src/voice/kasino/<Kennung>.mp3 → sound/v_<Kennung>, wie in build-assets.mjs.
// Das gepackte Deck liegt zusätzlich in asset-src/fertig/base; daraus nimmt es build-assets.mjs, wenn das rohe Modell fehlt.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, reorder, quantize, textureCompress, meshopt } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.join(ROOT, 'asset-src'), OUT = path.join(ROOT, 'public/assets'), FB = path.join(SRC, 'fertig/base');
const arg = process.argv.slice(2), will = k => !arg.length || arg.includes(k), hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10);
const MF = path.join(OUT, 'manifest.json'), man = JSON.parse(fs.readFileSync(MF, 'utf8'));
let summe = 0;
function legen(key, ext, buf, pack) {
  const alt = man.files[key], rel = `${key}.${hash(buf)}.${ext}`;
  if (alt && alt.url !== 'assets/' + rel) fs.rmSync(path.join(OUT, alt.url.slice(7)), { force: true });
  fs.mkdirSync(path.dirname(path.join(OUT, rel)), { recursive: true }); fs.writeFileSync(path.join(OUT, rel), buf);
  man.files[key] = { url: 'assets/' + rel, size: buf.length, pack }; summe += buf.length;
  console.log(key, (buf.length / 1e6).toFixed(2) + ' MB');
}
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

if (arg.includes('liste')) {
  // alle Dateien der „Feierabend“, die in public/assets liegen, wieder eintragen
  const PACK = { deco: 'world', base: 'world', tex: 'world', data: 'core' };
  for (const [dir, pack] of Object.entries(PACK)) for (const n of fs.readdirSync(path.join(OUT, dir))) {
    const m = n.match(/^(.*feierabend.*|kasinodinge|kd_.*)\.([0-9a-f]{10})\.(\w+)$/i); if (!m) continue;
    const size = fs.statSync(path.join(OUT, dir, n)).size; man.files[`${dir}/${m[1]}`] = { url: `assets/${dir}/${n}`, size, pack }; summe += size; console.log('eingetragen', `${dir}/${m[1]}`);
  }
} else {
  if (will('schiff')) for (const n of ['Feierabend', 'FeierabendFern']) {
    const doc = await io.readBinary(new Uint8Array(fs.readFileSync(path.join(SRC, 'glb/deco', n + '.glb'))));
    if (doc.getRoot().listMaterials().some(m => /^(kit|ext)_/.test(m.getName()))) {
      await doc.transform(dedup({ keepUniqueNames: true }), prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ pattern: /^(NORMAL|COLOR)(_\d+)?$/ }));
      doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    } else await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 85, resize: [1024, 1024] }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    legen('deco/' + n, 'glb', Buffer.from(await io.writeBinary(doc)), 'world');
  }
  if (will('deck')) {
    const roh = path.join(SRC, 'glb/base/Lichtraum2Feierabend.glb'), fertig = path.join(FB, 'Lichtraum2Feierabend.glb');
    if (fs.existsSync(roh)) {
      const doc = await io.readBinary(new Uint8Array(fs.readFileSync(roh)));
      // Raster von 0,25 mm (wie pack-deck4.mjs): Die unteren Stellen werden 0 und packen gut
      for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), A = a.getArray(); for (let i = 0; i < A.length; i++) A[i] = Math.round(A[i] * 4096) / 4096; a.setArray(A); }
      await doc.transform(dedup({ keepUniqueNames: true }), prune({ keepAttributes: true }), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ pattern: /^(NORMAL|COLOR)(_\d+)?$/ }));
      doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
      fs.mkdirSync(FB, { recursive: true }); fs.writeFileSync(fertig, Buffer.from(await io.writeBinary(doc)));
    }
    legen('base/Lichtraum2Feierabend', 'glb', fs.readFileSync(fertig), 'world');
  }
  if (will('licht')) for (const n of fs.readdirSync(path.join(SRC, 'tex-world')).filter(x => /^l2_feierabend_.*@\d+\.png$/.test(x))) {
    const [, base, max] = n.match(/^(.*)@(\d+)\.png$/);
    legen('tex/' + base, 'webp', await sharp(path.join(SRC, 'tex-world', n)).resize(+max, +max, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 90, effort: 5 }).toBuffer(), 'world');
  }
  if (will('bilder')) for (const n of fs.readdirSync(path.join(SRC, 'tex-world')).filter(x => /^feierabend_.*_[cn]@\d+\.png$/.test(x))) {      // Marmor, Holz, Metall … (fe_tex.py)
    const [, base] = n.match(/^(.*)@(\d+)\.png$/); legen('tex/' + base, 'webp', await sharp(path.join(SRC, 'tex-world', n)).webp({ quality: /_n$/.test(base) ? 88 : 86, effort: 5, smartSubsample: true }).toBuffer(), 'world');
  }
  if (will('daten')) for (const n of ['deck_feierabend', 'lichtraum2_feierabend']) legen('data/' + n, 'json', fs.readFileSync(path.join(SRC, 'data', n + '.json')), 'core');
  if (will('dinge')) {
    const doc = await io.readBinary(new Uint8Array(fs.readFileSync(path.join(SRC, 'glb/deco/Kasinodinge.glb'))));
    for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), A = a.getArray(); for (let i = 0; i < A.length; i++) A[i] = Math.round(A[i] * 65536) / 65536; a.setArray(A); const u = p.getAttribute('TEXCOORD_0'); if (u) { const U = u.getArray(); for (let i = 0; i < U.length; i++) U[i] = Math.round(U[i] * 8192) / 8192; u.setArray(U); } }
    await doc.transform(dedup({ keepUniqueNames: true }), prune({ keepAttributes: true, keepLeaves: true }), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ pattern: /^(NORMAL|COLOR)(_\d+)?$/ }));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    legen('deco/Kasinodinge', 'glb', Buffer.from(await io.writeBinary(doc)), 'world');
    for (const n of fs.readdirSync(path.join(SRC, 'tex-world')).filter(x => /^kd_.*\.png$/.test(x))) legen('tex/' + n.slice(0, -4), 'webp', await sharp(path.join(SRC, 'tex-world', n)).webp({ quality: /_c\./.test(n) ? 92 : 90, effort: 5, smartSubsample: true }).toBuffer(), 'world');
    legen('data/kasinodinge', 'json', fs.readFileSync(path.join(SRC, 'data/kasinodinge.json')), 'core');
  }
  if (will('stimmen')) for (const n of fs.readdirSync(path.join(SRC, 'voice/kasino')).filter(x => x.endsWith('.mp3'))) legen('sound/v_' + n.slice(0, -4), 'mp3', fs.readFileSync(path.join(SRC, 'voice/kasino', n)), 'world');
}
man.packs = {}; for (const f of Object.values(man.files)) { const p = (man.packs[f.pack] ||= { files: 0, size: 0 }); p.files++; p.size += f.size; }
man.v = hash(Buffer.from(JSON.stringify(man.files))); fs.writeFileSync(MF, JSON.stringify(man));
console.log('zusammen', (summe / 1e6).toFixed(1), 'MB · Pakete', Object.entries(man.packs).map(([k, p]) => k + ' ' + (p.size / 1e6).toFixed(0)).join(', '));
