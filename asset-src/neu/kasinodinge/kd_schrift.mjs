// Schriften für die Bilder der Kasinodinge: packt die .woff aus @fontsource zu .ttf aus (nur Zwischenablage, nicht im Repository)
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, '../../..');
export function schriften() {
  const Z = path.join(HIER, 'schrift'); fs.mkdirSync(Z, { recursive: true });
  for (const [p, w] of [['saira-condensed', 500], ['saira-condensed', 600], ['saira-condensed', 700]]) {
    const ziel = path.join(Z, `${p}-${w}.ttf`); if (fs.existsSync(ziel)) continue;
    const b = fs.readFileSync(path.join(ROOT, `node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff`)), n = b.readUInt16BE(12), T = [];
    for (let i = 0; i < n; i++) { const o = 44 + i * 20, off = b.readUInt32BE(o + 4), cl = b.readUInt32BE(o + 8), ol = b.readUInt32BE(o + 12), r = b.subarray(off, off + cl); T.push({ tag: b.subarray(o, o + 4), sum: b.readUInt32BE(o + 16), d: cl < ol ? zlib.inflateSync(r) : r }); }
    const k = Math.floor(Math.log2(n)), kopf = Buffer.alloc(12 + 16 * n); b.copy(kopf, 0, 4, 8); kopf.writeUInt16BE(n, 4); kopf.writeUInt16BE(16 << k, 6); kopf.writeUInt16BE(k, 8); kopf.writeUInt16BE(n * 16 - (16 << k), 10);
    let pos = kopf.length; const teile = [kopf]; T.forEach((t, i) => { const o = 12 + i * 16; t.tag.copy(kopf, o); kopf.writeUInt32BE(t.sum, o + 4); kopf.writeUInt32BE(pos, o + 8); kopf.writeUInt32BE(t.d.length, o + 12); const pad = (4 - t.d.length % 4) % 4; teile.push(t.d, Buffer.alloc(pad)); pos += t.d.length + pad; });
    fs.writeFileSync(ziel, Buffer.concat(teile));
  }
  const conf = path.join(Z, 'fonts.conf'); fs.writeFileSync(conf, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${Z.replace(/\\/g, '/')}</dir><cachedir>${Z.replace(/\\/g, '/')}/cache</cachedir></fontconfig>`);
  return conf;
}
