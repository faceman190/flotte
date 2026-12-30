// Rüstungen, Rucksäcke und Kleidung aus eigener Blender-Arbeit (TORNHAGEN, HALVORSUND, OSTRIEG) als Ausrüstungsteile fürs Spiel: je Teil eine Datei
// lazy/Teil_<id> auf dem Skelett der Spielfigur (src/game/figur.ts), Plätze und Eigenheiten in src/data/ausruestungTeile.ts. Beschreibung: docs/ausruestung.md.
// Die Blender-Ausgaben sind für Nahaufnahmen gebaut (bis 48.000 Dreiecke, Bilder bis 4096). Hier werden sie vereinfacht, verkleinert und, wo ein Anzug aus
// mehreren Kleidungsstücken besteht, auf ein gemeinsames Skelett gelegt.
//   node scripts/build-ausruestung.mjs <Ordner mit den Blender-Ausgaben> [id …]     zerlegen und packen (ohne id alle, deren Quellen da sind)
//   node scripts/build-ausruestung.mjs                                             nur aus asset-src/glb/lazy neu packen
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, weld, simplify, mergeDocuments, unpartition } from '@gltf-transform/functions'; import { MeshoptSimplifier } from 'meshoptimizer';
import { packLazy, lazyOpts } from './lazy-pack.mjs'; import { saeumen } from './aermel.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LAZY = path.join(ROOT, 'asset-src/glb/lazy'), OUT = path.join(ROOT, 'public/assets'), MAN = path.join(OUT, 'manifest.json');
const hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10), [SRC, ...nur] = process.argv.slice(2);
// id: [Platz, [Datei, Zahl der Dreiecke, Kantenlänge der Farbe] …]
const satz = (k, ord, w) => Object.fromEntries(['helm', 'weste', 'anzug', 'handschuh', 'stiefel', 'rucksack'].map((t, i) => [k.toLowerCase() + '_' + t, [t === 'anzug' ? 'overall' : t, [`${ord}glb/${k}_${t}.glb`, w[i], t === 'anzug' || t === 'weste' ? 2048 : 1024]]]));
const TH = 'ausruestung/tornhagen/glb/TH_', HV = 'ausruestung/halvorsund/glb/HV_', og = (o, t, n, k = 1024, farbe) => [`kleidung/ostrieg/${o}/glb/OG_${t}.glb`, n, k, farbe];
// Ärmelenden (scripts/aermel.mjs), je Datei; in og_a und og_b steckt das Hemd ganz im Ärmel
const AERMEL = (id, f) => /OG_jacke\.glb/.test(f) ? { bei: .062, lose: 200, eng: .9, zug: .04 } : /OG_jacke2/.test(f) ? { bei: .062, lose: 200, eng: .9, zug: .04 } : /OG_mantel/.test(f) ? { bei: .046, band: .026, lose: 460, eng: .92, zug: .04 } : /OG_shirt/.test(f) ? (/^og_[ab]/.test(id) ? { bei: 0, ohne: true } : { bei: .074, band: .03, dick: .0012 }) : /(PA12|PA30|LR7)_anzug/.test(f) ? { bei: .062, band: .016, dick: .0008, haupt: true } : null;
export const TEILE = {
  ...satz('PA12', '', [9000, 13000, 24000, 9000, 9000, 7000]), ...satz('PA30', 'pa30/', [10000, 15000, 28000, 10000, 10000, 6000]), ...satz('LR7', 'lr7/', [9000, 13000, 25000, 10000, 10000, 6000]),
  rs15: ['rucksack', [TH + 'rs15.glb', 11000, 2048]], rs40: ['rucksack', [TH + 'rs40.glb', 15000, 2048]], rs90: ['rucksack', [TH + 'rs90.glb', 20000, 2048]], lg120: ['rucksack', [TH + 'lg120.glb', 13000, 2048]], tr20: ['rucksack', [HV + 'tr20.glb', 6000, 1024]], tr55: ['rucksack', [HV + 'tr55.glb', 13000, 2048]],
  og_a_anzug: ['overall', og('A', 'jacke', 20000, 2048), og('A', 'hose', 11000), og('A', 'shirt', 5000), og('A', 'schal', 5000)], og_a_stiefel: ['stiefel', og('A', 'stiefel', 9000)],
  og_b_helm: ['helm', og('B', 'maske', 11000)], og_b_anzug: ['overall', og('B', 'mantel', 20000, 2048), og('B', 'weste', 8000), og('B', 'gurtzeug', 11000), og('A', 'hose', 11000, undefined, [.5, .52, .6]), og('A', 'shirt', 5000, undefined, [.32, .32, .33])], og_b_handschuh: ['handschuh', og('B', 'stulpen', 9000)],
  og_c_helm: ['helm', og('C', 'haube', 17000)], og_c_anzug: ['overall', og('C', 'langweste', 19000, 2048), og('C', 'gurt2', 11000), og('C', 'hose', 10000), og('C', 'shirt', 7000)], og_c_handschuh: ['handschuh', og('C', 'stulpen2', 10000)], og_c_stiefel: ['stiefel', og('C', 'stiefel', 9000)],
  og_d_helm: ['helm', og('D', 'kappe', 13000)], og_d_anzug: ['overall', og('D', 'poncho', 16000, 2048), og('D', 'gurt4', 12000), og('D', 'hose', 11000), og('D', 'shirt', 7000)], og_d_handschuh: ['handschuh', og('D', 'stulpen4', 10000)], og_d_stiefel: ['stiefel', og('D', 'stiefel', 9000)],
  og_e_helm: ['helm', og('E', 'visier', 11000)], og_e_anzug: ['overall', og('E', 'jacke2', 19000, 2048), og('E', 'gurt3', 12000), og('E', 'hose', 11000)], og_e_handschuh: ['handschuh', og('E', 'stulpen3', 10000)], og_e_stiefel: ['stiefel', og('E', 'stiefel', 9000)],
};
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), zahl = doc => doc.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((q, p) => q + p.getIndices().getCount() / 3, 0), 0);
async function bilder(doc, k) {
  const klein = async (t, n, q) => { if (!t || t.getExtras().fertig) return; t.setImage(new Uint8Array(await sharp(Buffer.from(t.getImage())).resize(n, n, { withoutEnlargement: true }).webp({ quality: q, effort: 5 }).toBuffer())).setMimeType('image/webp').setExtras({ fertig: 1 }); };
  for (const m of doc.getRoot().listMaterials()) { await klein(m.getBaseColorTexture(), k, 88); await klein(m.getNormalTexture(), 1024, 86); await klein(m.getMetallicRoughnessTexture(), 512, 84); await klein(m.getEmissiveTexture(), 512, 84); if (m.getOcclusionTexture() !== m.getMetallicRoughnessTexture()) await klein(m.getOcclusionTexture(), 512, 84); }
  for (const t of doc.getRoot().listTextures()) t.setExtras({});
}
async function bauen(id, [, ...L]) {
  await MeshoptSimplifier.ready; let ziel = null, vor = 0, nach = 0;
  for (const [f, n, k, farbe] of L) {
    const doc = await io.read(path.join(SRC, f)); vor += zahl(doc); await doc.transform(weld());
    for (const r of [n / zahl(doc)]) if (r < 1) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: r, error: .0025 }));
    const am = AERMEL(id, f); if (am) console.log('  Ärmel', path.basename(f), (await saeumen(doc, am)).join(' | '));
    await bilder(doc, k); if (farbe) for (const m of doc.getRoot().listMaterials()) m.setBaseColorFactor([...farbe, 1]);      // gleiches Stück, dunkler gefärbt
    nach += zahl(doc); if (!ziel) { ziel = doc; continue; }
    // weiteres Kleidungsstück auf das Skelett des ersten legen: gleiche Knochen in gleicher Reihenfolge sind Bedingung
    const R = ziel.getRoot(), s0 = R.listSkins()[0], n0 = R.listNodes().find(x => x.getSkin()), alt = new Set(R.listNodes()), kn = s0.listJoints().map(j => j.getName()); mergeDocuments(ziel, doc);
    const neu = R.listNodes().filter(x => !alt.has(x)), eltern = R.listNodes().find(x => x.listChildren().includes(n0)) || R.listScenes()[0];
    for (const x of neu) if (x.getSkin()) { const b = x.getSkin(); if (b.listJoints().map(j => j.getName()).join() !== kn.join()) throw new Error(f + ': anderes Skelett'); x.setSkin(s0); eltern.addChild(x); b.dispose(); }
    for (const x of neu) if (!x.getMesh()) x.dispose();
    const sz = R.listScenes(); for (const s of sz.slice(1)) s.dispose();
  }
  await ziel.transform(unpartition(), dedup(), prune()); if (ziel.getRoot().listSkins().length !== 1) throw new Error(id + ': mehrere Skelette');
  const b = Buffer.from(await io.writeBinary(ziel)); fs.writeFileSync(path.join(LAZY, `Teil_${id}.glb`), b); console.log(id.padEnd(16), Math.round(vor), '→', Math.round(nach), 'Dreiecke', (b.length / 1048576).toFixed(2), 'MB');
}
if (SRC) for (const [id, T] of Object.entries(TEILE)) { if (nur.length && !nur.includes(id)) continue; const fehlt = T.slice(1).filter(l => !fs.existsSync(path.join(SRC, l[0]))); if (fehlt.length) { console.log(id, 'Quelle fehlt:', fehlt.map(l => l[0]).join()); continue; } await bauen(id, T); }
const m = JSON.parse(fs.readFileSync(MAN, 'utf8'));
for (const id of Object.keys(TEILE)) {
  const f = path.join(LAZY, `Teil_${id}.glb`), key = 'lazy/Teil_' + id; if (!fs.existsSync(f) || (nur.length && !nur.includes(id))) continue;
  const src = fs.readFileSync(f), buf = await packLazy(src, lazyOpts('Teil_' + id)), rel = `${key}.${hash(buf)}.glb`; if (m.files[key]) fs.rmSync(path.join(OUT, m.files[key].url.slice(7)), { force: true });
  fs.writeFileSync(path.join(OUT, rel), buf); m.files[key] = { url: 'assets/' + rel, size: buf.length, pack: 'lazy', orig: src.length };
}
m.packs = {}; for (const f of Object.values(m.files)) { const p = (m.packs[f.pack] ||= { files: 0, size: 0 }); p.files++; p.size += f.size; } m.v = hash(Buffer.from(JSON.stringify(m.files))); fs.writeFileSync(MAN, JSON.stringify(m));
