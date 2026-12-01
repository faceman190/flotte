// Aufkleber für die Cockpits: ein Atlas mit eigenen Warnzeichen, Streifen, Schildern und Kennungen (alles hier gezeichnet, keine fremden Vorlagen).
//   node scripts/build-cockpit-aufkleber.mjs  →  asset-src/tex-world/cp_aufkleber@2048.png (mit Alpha) und asset-src/neu/cockpit/cp-aufkleber.json
// Die JSON nennt je Aufkleber das Feld im Atlas (x, y, b, h in Bildpunkten); der Feinbaukasten (cp_fein.py, aufkleber()) legt daraus Flächen mit
// Texturkoordinaten an. Im Spiel: Material „Aufkleber“ (src/game/cockpit.ts).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname).replace(/^\/(\w:)/, '$1'), '..');
const W = 2048, H = 1024, WEISS = '#e9e9e6', GELB = '#f0b400', ROT = '#c5221b', SCHWARZ = '#0c0c0d';
const F = `font-family="Arial Narrow, Arial, Helvetica, sans-serif" font-weight="700"`;
const feld = {}; let svg = '';
const neu = (name, x, y, b, h, inhalt) => { feld[name] = [x, y, b, h]; svg += `<g transform="translate(${x},${y})"><svg width="${b}" height="${h}" viewBox="0 0 ${b} ${h}" overflow="hidden">${inhalt}</svg></g>`; };
const streifen = (b, h, a, c, s = 64) => { let o = `<rect width="${b}" height="${h}" fill="${a}"/>`; for (let x = -h; x < b + h; x += s) o += `<polygon points="${x},${h} ${x + s / 2},${h} ${x + s / 2 + h},0 ${x + h},0" fill="${c}"/>`; return o; };
const zeilen = (x, y, b, n, dy, h = 5, farbe = WEISS, seed = 1) => { let o = '', r = seed; for (let i = 0; i < n; i++) { let px = x; while (px < x + b - 12) { r = (r * 1103515245 + 12345) & 0x7fffffff; const w = 10 + r % 46; if (px + w > x + b) break; o += `<rect x="${px}" y="${y + i * dy}" width="${w}" height="${h}" fill="${farbe}"/>`; px += w + 7; } } return o; };
// Bastion-Zeichen (eigener Entwurf): Sechseck-Ring, darin ein Schild mit Sparren
const bastion = (g, farbe = WEISS) => { const c = g / 2, r = g * 0.44, p = k => `${c + r * Math.sin(k * Math.PI / 3)},${c - r * Math.cos(k * Math.PI / 3)}`;
  return `<polygon points="${[0, 1, 2, 3, 4, 5].map(p).join(' ')}" fill="none" stroke="${farbe}" stroke-width="${g * 0.045}"/>
  <path d="M ${c - g * 0.2} ${c - g * 0.2} H ${c + g * 0.2} V ${c + g * 0.04} L ${c} ${c + g * 0.26} L ${c - g * 0.2} ${c + g * 0.04} Z" fill="none" stroke="${farbe}" stroke-width="${g * 0.04}"/>
  <path d="M ${c - g * 0.12} ${c + g * 0.02} L ${c} ${c - g * 0.1} L ${c + g * 0.12} ${c + g * 0.02}" fill="none" stroke="${farbe}" stroke-width="${g * 0.045}"/>
  <path d="M ${c - g * 0.12} ${c + g * 0.11} L ${c} ${c - g * 0.01} L ${c + g * 0.12} ${c + g * 0.11}" fill="none" stroke="${farbe}" stroke-width="${g * 0.03}"/>`; };
const dreieck = (g, text, unter) => `<polygon points="${g / 2},${g * 0.06} ${g * 0.96},${g * 0.9} ${g * 0.04},${g * 0.9}" fill="${ROT}" stroke="${WEISS}" stroke-width="${g * 0.03}" stroke-linejoin="round"/>
  <polygon points="${g / 2},${g * 0.24} ${g * 0.78},${g * 0.8} ${g * 0.22},${g * 0.8}" fill="${SCHWARZ}"/>
  <text x="${g / 2}" y="${g * 0.66}" ${F} font-size="${g * 0.13}" fill="${WEISS}" text-anchor="middle">${text}</text>
  <text x="${g / 2}" y="${g * 0.76}" ${F} font-size="${g * 0.045}" fill="${WEISS}" text-anchor="middle">${unter}</text>`;
const schild = (b, h, kopf, z1, z2, farbe = WEISS) => `<rect x="3" y="3" width="${b - 6}" height="${h - 6}" rx="8" fill="${SCHWARZ}" stroke="${farbe}" stroke-width="4"/>
  <rect x="3" y="3" width="${b - 6}" height="${h * 0.3}" rx="8" fill="${farbe}"/><text x="${b / 2}" y="${h * 0.25}" ${F} font-size="${h * 0.2}" fill="${SCHWARZ}" text-anchor="middle">${kopf}</text>
  <text x="14" y="${h * 0.56}" ${F} font-size="${h * 0.15}" fill="${farbe}" textLength="${Math.min(b - 28, z1.length * h * 0.095)}" lengthAdjust="spacingAndGlyphs">${z1}</text><text x="14" y="${h * 0.8}" ${F} font-size="${h * 0.115}" textLength="${Math.min(b - 28, z2.length * h * 0.075)}" lengthAdjust="spacingAndGlyphs" fill="${farbe}">${z2}</text>`;
neu('streifen', 0, 0, 1024, 64, streifen(1024, 64, GELB, SCHWARZ));
neu('rettung', 0, 64, 512, 128, `<rect width="512" height="128" rx="10" fill="${GELB}"/><polygon points="20,64 84,20 84,46 150,46 150,82 84,82 84,108" fill="${SCHWARZ}"/><text x="330" y="86" ${F} font-size="68" fill="${SCHWARZ}" text-anchor="middle">RETTUNG</text>`);
neu('typ', 512, 64, 512, 128, `<text x="256" y="72" ${F} font-size="50" fill="${WEISS}" text-anchor="middle" letter-spacing="2">WR 07 · WÜRGER</text><text x="256" y="108" ${F} font-size="19" fill="${WEISS}" text-anchor="middle" letter-spacing="2">BASTION WERFT · BAUNUMMER 0312</text>`);
neu('gefahr', 0, 192, 256, 256, dreieck(256, 'GEFAHR', 'SCHLEUDERSITZ'));
neu('bastion', 256, 192, 256, 256, bastion(256));
neu('warn', 512, 192, 128, 128, `<polygon points="64,10 120,112 8,112" fill="${GELB}" stroke="${SCHWARZ}" stroke-width="8" stroke-linejoin="round"/><rect x="58" y="44" width="12" height="38" fill="${SCHWARZ}"/><rect x="58" y="90" width="12" height="12" fill="${SCHWARZ}"/>`);
neu('pfeil', 640, 192, 128, 128, `<polygon points="14,64 62,20 62,46 114,46 114,82 62,82 62,108" fill="${WEISS}"/>`);
['1', '2', '3', '4'].forEach((n, i) => neu('n' + n, [768, 896, 512, 640][i], [192, 192, 320, 320][i], 128, 128, `<rect x="6" y="6" width="116" height="116" rx="12" fill="none" stroke="${WEISS}" stroke-width="6"/><text x="64" y="94" ${F} font-size="88" fill="${WEISS}" text-anchor="middle">${n}</text>`));
neu('kein_tritt', 768, 320, 256, 128, `<rect width="256" height="128" rx="10" fill="${ROT}"/><text x="128" y="58" ${F} font-size="42" fill="${WEISS}" text-anchor="middle">KEIN TRITT</text><text x="128" y="98" ${F} font-size="24" fill="${WEISS}" text-anchor="middle">NICHT BELASTEN</text>`);
neu('schild_hyd', 0, 448, 256, 128, schild(256, 128, 'HYDRAULIK', 'DRUCK 210 BAR', 'VOR WARTUNG ENTLASTEN', GELB));
neu('schild_o2', 256, 448, 256, 128, schild(256, 128, 'SAUERSTOFF', 'NOTVORRAT 12 MIN', 'VENTIL IM UHRZEIGERSINN'));
neu('schild_v', 512, 448, 256, 128, schild(256, 128, '28 V =', 'HAUPTSCHIENE A', 'SICHERUNG F7 BIS F12'));
neu('schild_sich', 768, 448, 256, 128, schild(256, 128, 'ACHTUNG', 'SITZ GESICHERT?', 'STIFT VOR DEM FLUG ZIEHEN', ROT));
neu('text', 0, 576, 512, 256, `<text x="10" y="34" ${F} font-size="30" fill="${WEISS}">BEDIENHINWEISE</text><rect x="10" y="44" width="492" height="4" fill="${WEISS}"/>` + zeilen(10, 62, 492, 14, 13, 5, WEISS, 7));
neu('sitz', 512, 576, 512, 256, `<g transform="translate(20,48) scale(0.62)">${bastion(256, WEISS)}</g><text x="200" y="118" ${F} font-size="62" fill="${WEISS}" letter-spacing="3" textLength="290" lengthAdjust="spacingAndGlyphs">BASTION</text><text x="202" y="158" ${F} font-size="24" fill="${WEISS}" textLength="290" lengthAdjust="spacingAndGlyphs">RETTUNGSSITZ RS-3</text>` + zeilen(202, 176, 290, 3, 12, 4, WEISS, 3));
neu('bastion_gross', 1024, 0, 512, 512, bastion(512));
neu('gefahr_gross', 1536, 0, 512, 512, dreieck(512, 'GEFAHR', 'SPRENGSCHNUR KANZEL'));
neu('streifen_rot', 1024, 512, 1024, 64, streifen(1024, 64, WEISS, ROT));
neu('leiste', 1024, 576, 1024, 96, `<rect width="1024" height="96" rx="8" fill="${SCHWARZ}" stroke="${GELB}" stroke-width="5"/><polygon points="24,48 70,16 70,36 120,36 120,60 70,60 70,80" fill="${GELB}"/><text x="140" y="62" ${F} font-size="36" fill="${GELB}" textLength="860" lengthAdjust="spacingAndGlyphs">NOTENTRIEGELUNG KANZEL · GRIFF ZIEHEN</text>`);
{ let s = ''; for (let i = 0; i <= 50; i++) s += `<rect x="${10 + i * 9.84}" y="${i % 10 === 0 ? 4 : i % 5 === 0 ? 14 : 22}" width="${i % 10 === 0 ? 4 : 2.5}" height="${i % 10 === 0 ? 36 : i % 5 === 0 ? 26 : 18}" fill="${WEISS}"/>`;
  for (let i = 0; i <= 5; i++) s += `<text x="${10 + i * 98.4}" y="62" ${F} font-size="20" fill="${WEISS}" text-anchor="middle">${i * 20}</text>`; neu('skala', 1024, 672, 512, 64, s); }
neu('schub', 1536, 672, 512, 64, `<text x="8" y="46" ${F} font-size="30" fill="${WEISS}">LEERLAUF</text><text x="504" y="44" ${F} font-size="30" fill="${GELB}" text-anchor="end">NACHBRENNER</text><rect x="170" y="28" width="110" height="6" fill="${WEISS}"/>`);
neu('text2', 1024, 736, 512, 256, `<text x="10" y="34" ${F} font-size="30" fill="${GELB}">NOTVERFAHREN</text><rect x="10" y="44" width="492" height="4" fill="${GELB}"/>` + zeilen(10, 62, 492, 14, 13, 5, WEISS, 19));
neu('kennung', 1536, 736, 512, 128, `<rect x="4" y="4" width="504" height="120" rx="6" fill="none" stroke="${WEISS}" stroke-width="4"/><text x="20" y="52" ${F} font-size="40" fill="${WEISS}">WR 07-0312</text><text x="20" y="92" ${F} font-size="24" fill="${WEISS}" textLength="470" lengthAdjust="spacingAndGlyphs">LEERMASSE 14 200 KG · 9 G</text>` + zeilen(300, 30, 190, 2, 14, 5, WEISS, 5));
neu('pfeil_gelb', 1536, 864, 128, 128, `<polygon points="14,64 62,20 62,46 114,46 114,82 62,82 62,108" fill="${GELB}"/>`);
neu('kreis_rot', 1664, 864, 128, 128, `<circle cx="64" cy="64" r="52" fill="none" stroke="${ROT}" stroke-width="12"/><circle cx="64" cy="64" r="16" fill="${ROT}"/>`);
neu('f_reihe', 1792, 864, 256, 128, ['F7', 'F8', 'F9', 'F10', 'F11', 'F12'].map((t, i) => `<text x="${24 + (i % 3) * 84}" y="${46 + Math.floor(i / 3) * 56}" ${F} font-size="34" fill="${WEISS}">${t}</text>`).join(''));
const voll = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`;
const ziel = path.join(ROOT, 'asset-src', 'tex-world', 'cp_aufkleber@2048.png');
await sharp(Buffer.from(voll)).png({ compressionLevel: 9 }).toFile(ziel);
fs.writeFileSync(path.join(ROOT, 'asset-src', 'neu', 'cockpit', 'cp-aufkleber.json'), JSON.stringify({ breite: W, hoehe: H, feld }, null, 1));
console.log('geschrieben', path.relative(process.cwd(), ziel), Object.keys(feld).length, 'Aufkleber');
