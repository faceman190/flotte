// Paketliste dreiseitig zusammenführen (im Worktree während eines Merge-Konflikts):
//   node scripts/manifest-merge.mjs <worktree>   (z. B. beim Zusammenführen von main in test: git worktree add --detach ../lf-x origin/test; git -C ../lf-x merge main)
// Basis = :1, ours (HEAD = test) = :2, theirs (main) = :3. Je Eintrag: hat main gegenüber der Basis etwas geändert (neu, anders, entfernt),
// gilt main, sonst test. Danach Pakete neu zählen, neue Version, prüfen, dass jede Datei in public/ liegt.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const W = process.argv[2];
const stufe = n => JSON.parse(execFileSync('git', ['-C', W, 'show', `:${n}:public/assets/manifest.json`], { encoding: 'utf8', maxBuffer: 64 << 20 }));
const base = stufe(1).files, ours = stufe(2).files, theirs = stufe(3).files;
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const keys = new Set([...Object.keys(base), ...Object.keys(ours), ...Object.keys(theirs)]);
const out = {}; let vonMain = 0, vonTest = 0;
for (const k of [...keys].sort()) {
  const b = base[k], o = ours[k], t = theirs[k];
  const mainAnders = !gleich(b, t);
  const v = mainAnders ? t : o;
  if (mainAnders) vonMain++; else vonTest++;
  if (v) out[k] = v;
}
const packs = {};
for (const f of Object.values(out)) { const p = packs[f.pack] || (packs[f.pack] = { files: 0, size: 0 }); p.files++; p.size += f.size || 0; }
const neu = { v: crypto.createHash('sha1').update(JSON.stringify(out)).digest('hex').slice(0, 10), packs, files: out };
const fehlt = Object.values(out).filter(f => !f.url.startsWith('embed:') && !fs.existsSync(path.join(W, 'public', f.url))).map(f => f.url);
fs.writeFileSync(path.join(W, 'public/assets/manifest.json'), JSON.stringify(neu));
console.log('Einträge', Object.keys(out).length, '· von main geändert', vonMain, '· wie test', vonTest, '· fehlende Dateien', fehlt.length, fehlt.slice(0, 5).join(' '));
