// Ärmelenden der älteren Anzüge (Teil_overall_*) säumen, siehe scripts/aermel.mjs und docs/ichsicht.md. Arbeitet auf asset-src/glb/lazy; ein schon gesäumtes Teil trägt die Marke „aermel“ und wird nur neu gepackt.
//   node scripts/build-aermel.mjs [Name …]      Ausgangsdatei zurückholen: git checkout e829432 -- asset-src/glb/lazy/<Name>.glb
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune } from '@gltf-transform/functions';
import { packLazy, lazyOpts } from './lazy-pack.mjs'; import { saeumen } from './aermel.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LAZY = path.join(ROOT, 'asset-src/glb/lazy'), OUT = path.join(ROOT, 'public/assets'), MAN = path.join(OUT, 'manifest.json'), hash = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 10);
const A = { bei: .072, band: .022, eng: .86, zug: .05 }, TEILE = { Teil_overall_01: { ...A, eng: .8 }, Teil_overall_02: { ...A, eng: .9 }, Teil_overall_05: { ...A, bei: .068, eng: .9 }, Teil_overall_06: A, Teil_overall_07: { ...A, bei: .068, eng: .82 }, Teil_overall_08: A };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), nur = process.argv.slice(2), m = JSON.parse(fs.readFileSync(MAN, 'utf8'));
for (const [id, o] of Object.entries(TEILE)) {
  if (nur.length && !nur.includes(id)) continue; const f = path.join(LAZY, id + '.glb'), doc = await io.read(f), R = doc.getRoot();
  if (!R.getExtras().aermel) { console.log(id, (await saeumen(doc, o)).join(' | ')); R.setExtras({ ...R.getExtras(), aermel: 1 }); await doc.transform(prune()); fs.writeFileSync(f, Buffer.from(await io.writeBinary(doc))); }
  const src = fs.readFileSync(f), buf = await packLazy(src, lazyOpts(id)), key = 'lazy/' + id, rel = `${key}.${hash(buf)}.glb`; if (m.files[key]) fs.rmSync(path.join(OUT, m.files[key].url.slice(7)), { force: true });
  fs.writeFileSync(path.join(OUT, rel), buf); m.files[key] = { ...m.files[key], url: 'assets/' + rel, size: buf.length, orig: src.length };
}
m.packs = {}; for (const f of Object.values(m.files)) { const p = (m.packs[f.pack] ||= { files: 0, size: 0 }); p.files++; p.size += f.size; } m.v = hash(Buffer.from(JSON.stringify(m.files))); fs.writeFileSync(MAN, JSON.stringify(m));
