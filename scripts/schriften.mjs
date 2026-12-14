// Schriften lokal statt von Google Fonts (seit 2026-12-14, Datenschutz: keine IP-Adressen an Google).
// Kopiert die lateinischen woff2-Dateien aus @fontsource nach public/fonts/ und schreibt public/fonts/fonts.css.
// Aufruf: node scripts/schriften.mjs (nur nötig, wenn Schriften oder Stärken dazukommen)
import fs from 'node:fs';
const SATZ = [
  ['Rajdhani', 'rajdhani', [500, 600, 700]],
  ['Share Tech Mono', 'share-tech-mono', [400]],
  ['Saira Condensed', 'saira-condensed', [500, 600, 700]],
  ['IBM Plex Sans', 'ibm-plex-sans', [400, 500, 600]],
  ['IBM Plex Mono', 'ibm-plex-mono', [400, 500, 600]],
];
fs.mkdirSync('public/fonts', { recursive: true });
let css = '/* erzeugt von scripts/schriften.mjs – Schriften: SIL Open Font License (über @fontsource) */\n';
for (const [fam, id, ws] of SATZ) {
  for (const w of ws) {
    const f = `${id}-latin-${w}-normal.woff2`;
    fs.copyFileSync(`node_modules/@fontsource/${id}/files/${f}`, `public/fonts/${f}`);
    css += `@font-face{font-family:'${fam}';font-style:normal;font-weight:${w};font-display:swap;src:url(./${f}) format('woff2')}\n`;
  }
}
fs.writeFileSync('public/fonts/fonts.css', css);
console.log('Schriften:', fs.readdirSync('public/fonts').length - 1, 'Dateien');
