// Berechnete Griffe speichern → src/data/griffe.ts (docs/haende.md, "Finger an der Waffe")
//   1. Entwicklungsserver starten, Spiel öffnen, scripts/grifftest.js in die Seite laden (Zeile im Kopf der Datei)
//   2. node scripts/build-griffe.mjs        nimmt das Ergebnis an und beendet sich danach
//   3. in der Seite: await GT.alles()       rechnet alle Waffen (etwa 15 s je Waffe) und schickt sie hierher; GT.alles(['ka68']) nur einzelne
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ZIEL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'griffe.ts');
const KOPF = `// erzeugt von scripts/build-griffe.mjs (Berechnung: scripts/grifftest.js) – nicht von Hand ändern
// Waffe → [bloße Hand, Handschuh] → [linke Hand, rechte Hand] → Werte wie in manny/ForeGrip.js (Griff): Lage und Drehung der Hand im Rahmen
// der Waffe, danach die Winkel der Finger. Waffen ohne Eintrag halten die Hände wie zuvor (Quader oder Zylinder am Vorderschaft).
export const GRIFFE: Record<string, number[][][]> = `;
const lesen = () => { try { return JSON.parse(fs.readFileSync(ZIEL, 'utf8').split('= ').pop().trim().replace(/;$/, '').replace(/,(\s*})$/, '$1').replace(/^(\s*)(\w+):/gm, '$1"$2":').replace(/^(\s*)'([\w#]+)':/gm, '$1"$2":')); } catch { return {}; } };
const gut = (g) => Array.isArray(g) && g.length === 2 && g.every((h) => h.length === 2 && h[0].length === 27 && h[1].length === 31 && h.flat().every(Number.isFinite));

const s = http.createServer((q, a) => {
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(q.headers.origin || '')) { a.writeHead(403).end(); return; }
  a.setHeader('Access-Control-Allow-Origin', q.headers.origin); a.setHeader('Access-Control-Allow-Headers', 'content-type');
  if (q.method !== 'POST') { a.end(); return; }
  let t = ''; q.on('data', (d) => (t += d)); q.on('end', () => {
    const neu = JSON.parse(t), alt = lesen(), falsch = Object.keys(neu).filter((k) => !/^\w+(#\w+)?$/.test(k) || !gut(neu[k])); if (falsch.length) { a.writeHead(400).end('falsch: ' + falsch); return; }
    const alle = { ...alt, ...neu }; fs.writeFileSync(ZIEL, KOPF + '{\n' + Object.keys(alle).map((k) => `  ${k.includes('#') ? `'${k}'` : k}: ${JSON.stringify(alle[k])},`).join('\n') + '\n};\n');
    console.log(Object.keys(neu).length + ' Griffe gespeichert, zusammen ' + Object.keys(alle).length); a.end('ok'); s.close(); setTimeout(() => process.exit(0), 200);
  });
});
s.listen(5199, '127.0.0.1', () => console.log('warte auf GT.alles() …'));
