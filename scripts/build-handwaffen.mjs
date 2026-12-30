// =====================================================================================
// Handwaffen Kolbrück und Voltmark einzeln packen und in die Paketliste eintragen, ohne alle Spieldaten neu zu erzeugen (docs/handwaffen.md):
//   asset-src/glb/lazy/Kolbrueck_*.glb, Voltmark_*.glb   Modelle mit Wechselteilen, Aufsätze      → lazy/… (Paket lazy)
//   asset-src/lazy/<Satz>_<Farbe>.webp                   Farbwelten                               → lazy/… (Paket lazy)
//   asset-src/tex-world/aus_<ausführung>.png             Bilder für Laden und Rucksack            → tex/…  (Paket world)
//   asset-src/tex-world/wt_<teil>.png                    Bilder der Waffenteile (werkbankBild.ts teilBild, docs/werkbank.md)
// Aufruf: node scripts/build-handwaffen.mjs, nur die Bilder: node scripts/build-handwaffen.mjs bilder
// =====================================================================================
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import { packLazy, lazyOpts } from './lazy-pack.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.join(ROOT, 'asset-src');
const OUT = path.join(ROOT, 'public', 'assets'), MAN = path.join(OUT, 'manifest.json'), m = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const nurBilder = process.argv[2] === 'bilder';
const hash = buf => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 10), sum = {};
function put(key, ext, buf, pack, art) {
  const url = `assets/${key}.${hash(buf)}.${ext}`;
  if (m.files[key] && m.files[key].url !== url) fs.rmSync(path.join(ROOT, 'public', m.files[key].url), { force: true });
  fs.mkdirSync(path.dirname(path.join(ROOT, 'public', url)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'public', url), buf);
  m.files[key] = { url, size: buf.length, pack }; const s = (sum[art] ||= [0, 0]); s[0]++; s[1] += buf.length;
}
const liste = (dir, re) => fs.existsSync(path.join(SRC, dir)) ? fs.readdirSync(path.join(SRC, dir)).filter(n => re.test(n)).map(n => [path.basename(n, path.extname(n)), fs.readFileSync(path.join(SRC, dir, n))]) : [];
if (!nurBilder) for (const [n, b] of liste('glb/lazy', /^(Kolbrueck|Voltmark|Holtbrand)_.*\.glb$/)) { const p = await packLazy(b, lazyOpts(n)); put('lazy/' + n, 'glb', p, 'lazy', 'Modelle'); console.log(`${n}: ${(p.length / 1048576).toFixed(2)} MB`); }
if (!nurBilder) for (const [n, b] of liste('lazy', /\.webp$/)) put('lazy/' + n, 'webp', b, 'lazy', 'Farben');
for (const [n, b] of liste('tex-world', /^aus_(k[pmafsge]|v[lmafsgb]|h[rmuflg])\d+(_\w+)?\.png$/)) if (n !== 'aus_kg30') put('tex/' + n, 'webp', await sharp(b).webp({ quality: 90, effort: 5 }).toBuffer(), 'world', 'Bilder');
for (const [n, b] of liste('tex-world', /^(wt|mun)_\w+\.png$/)) put('tex/' + n, 'webp', await sharp(b).webp({ quality: 88, effort: 5 }).toBuffer(), 'world', 'Waffenteile');
const packs = {};
for (const f of Object.values(m.files)) { const p = (packs[f.pack] = packs[f.pack] || { files: 0, size: 0 }); p.files++; p.size += f.size; }
m.packs = packs; m.v = hash(Buffer.from(JSON.stringify(m.files)));
fs.writeFileSync(MAN, JSON.stringify(m, null, 0));
console.log(Object.entries(sum).map(([k, [n, s]]) => `${k}: ${n} (${(s / 1048576).toFixed(1)} MB)`).join(' · '));
