// =====================================================================================
// Einzelne Aufnahmen aus asset-src/sound-lazy in die Paketliste eintragen (Paket world), ohne alle Spieldaten neu zu erzeugen.
// Aufruf: node scripts/build-klaenge.mjs hw_ ka_ amb_kasino      (Anfänge der Namen; fehlende Quellen fliegen aus der Liste)
// =====================================================================================
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), SRC = path.join(ROOT, 'asset-src', 'sound-lazy'), MAN = path.join(ROOT, 'public', 'assets', 'manifest.json');
const anfang = process.argv.slice(2); if (!anfang.length) { console.error('Welche Klänge? Zum Beispiel: node scripts/build-klaenge.mjs hw_ ka_'); process.exit(1); }
const m = JSON.parse(fs.readFileSync(MAN, 'utf8')), hash = buf => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 10), passt = n => anfang.some(a => n.startsWith(a));
const da = new Set(); let summe = 0;
for (const datei of fs.readdirSync(SRC).filter(n => /\.(ogg|mp3)$/i.test(n) && passt(n))) {
  const ext = path.extname(datei).slice(1).toLowerCase(), key = 'sound/' + path.basename(datei, path.extname(datei)), buf = fs.readFileSync(path.join(SRC, datei)), url = `assets/${key}.${hash(buf)}.${ext}`;
  if (m.files[key] && m.files[key].url !== url) fs.rmSync(path.join(ROOT, 'public', m.files[key].url), { force: true });
  fs.writeFileSync(path.join(ROOT, 'public', url), buf); m.files[key] = { url, size: buf.length, pack: 'world' }; da.add(key); summe += buf.length;
}
for (const key of Object.keys(m.files)) if (key.startsWith('sound/') && passt(key.slice(6)) && !da.has(key)) { fs.rmSync(path.join(ROOT, 'public', m.files[key].url), { force: true }); delete m.files[key]; console.log('entfernt:', key); }
const packs = {}; for (const f of Object.values(m.files)) { const p = (packs[f.pack] ||= { files: 0, size: 0 }); p.files++; p.size += f.size; }
m.packs = packs; m.v = hash(Buffer.from(JSON.stringify(m.files))); fs.writeFileSync(MAN, JSON.stringify(m, null, 0));
console.log(`${da.size} Aufnahmen, ${(summe / 1024).toFixed(0)} KB`);
