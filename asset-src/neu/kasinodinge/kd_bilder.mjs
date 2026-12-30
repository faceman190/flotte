// Bilder der Kasinodinge (docs/kasino.md): Kartenspiel, Marken, Etiketten. Alles selbst gezeichnet, keine fremden Vorlagen.
//   node asset-src/neu/kasinodinge/kd_bilder.mjs      schreibt nach asset-src/tex-world/kd_*.png
import { spawnSync } from 'node:child_process'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import { schriften } from './kd_schrift.mjs';
const HIER = path.dirname(fileURLToPath(import.meta.url)), ZIEL = path.resolve(HIER, '../../tex-world');
if (!process.env.KD_LOS) { const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, KD_LOS: '1', PANGOCAIRO_BACKEND: 'fontconfig', FONTCONFIG_FILE: schriften() } }); process.exit(r.status); }
const sharp = (await import('sharp')).default; const F = 'font-family="Saira Condensed"';
const svg = (w, h, s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`);
const txt = (x, y, s, t, c, w = 700, x2 = '') => `<text x="${x}" y="${y}" ${F} font-weight="${w}" font-size="${s}" fill="${c}" text-anchor="middle" ${x2}>${t}</text>`;

// ---------- Kartenspiel: 8 × 7 Zellen zu 256 × 360 ----------
const W = 256, H = 360, ROT = '#a3192c', SCHW = '#1a1c22', PETROL = '#12525c', GOLD = '#c8994e', WEIN = '#7a1a30', CREME = '#f4efe4';
// Zeichen in einem Feld von −50 bis 50
const Z = {
  H: 'M0 44 C-10 30 -46 8 -46 -18 C-46 -36 -33 -45 -21 -45 C-10 -45 -3 -38 0 -29 C3 -38 10 -45 21 -45 C33 -45 46 -36 46 -18 C46 8 10 30 0 44Z',
  R: 'M0 -48 C8 -30 22 -12 38 0 C22 12 8 30 0 48 C-8 30 -22 12 -38 0 C-22 -12 -8 -30 0 -48Z',
  P: 'M0 -48 C8 -30 44 -10 44 14 C44 30 32 37 22 37 C14 37 8 33 4 27 C5 36 9 43 16 47 L-16 47 C-9 43 -5 36 -4 27 C-8 33 -14 37 -22 37 C-32 37 -44 30 -44 14 C-44 -10 -8 -30 0 -48Z',
  K: 'M0 -47 C13 -47 21 -37 21 -26 C21 -19 18 -13 13 -9 C16 -11 20 -12 24 -12 C36 -12 45 -3 45 9 C45 21 36 30 24 30 C15 30 8 25 4 18 C5 32 9 42 16 47 L-16 47 C-9 42 -5 32 -4 18 C-8 25 -15 30 -24 30 C-36 30 -45 21 -45 9 C-45 -3 -36 -12 -24 -12 C-20 -12 -16 -11 -13 -9 C-18 -13 -21 -19 -21 -26 C-21 -37 -13 -47 0 -47Z',
};
const zei = (f, x, y, s, c, kopf = false) => `<path d="${Z[f]}" transform="translate(${x} ${y}) scale(${s / 100 * (kopf ? -1 : 1)})" fill="${c}"/>`;
const X3 = [82, 128, 174], pips = {
  2: [[1, 0], [1, 1]], 3: [[1, 0], [1, .5], [1, 1]], 4: [[0, 0], [2, 0], [0, 1], [2, 1]], 5: [[0, 0], [2, 0], [1, .5], [0, 1], [2, 1]], 6: [[0, 0], [2, 0], [0, .5], [2, .5], [0, 1], [2, 1]],
  7: [[0, 0], [2, 0], [1, .25], [0, .5], [2, .5], [0, 1], [2, 1]], 8: [[0, 0], [2, 0], [1, .25], [0, .5], [2, .5], [1, .75], [0, 1], [2, 1]],
  9: [[0, 0], [2, 0], [0, 1 / 3], [2, 1 / 3], [1, .5], [0, 2 / 3], [2, 2 / 3], [0, 1], [2, 1]], 10: [[0, 0], [2, 0], [1, 1 / 6], [0, 1 / 3], [2, 1 / 3], [0, 2 / 3], [2, 2 / 3], [1, 5 / 6], [0, 1], [2, 1]],
};
// Halbfigur im Rahmen (152 × 118, Mitte 0/0 unten = Kartenmitte): Bube = Decksmann, Dame = Navigatorin, König = Kommandant
const HAUT = { K: '#c98f68', P: '#8c5a3c', H: '#eec5a2', R: '#dca878' }, HAAR = { K: '#2a1a12', P: '#14100f', H: '#b9772f', R: '#5a2c1a' };
function figur(r, f) {
  const c1 = f === 'H' || f === 'R' ? WEIN : PETROL, c2 = f === 'H' || f === 'R' ? PETROL : WEIN, h = HAUT[f], ha = HAAR[f], L = '#14161b', st = `stroke="${L}" stroke-width="2.2" stroke-linejoin="round"`;
  let s = '';
  if (r === 'D') s += `<path d="M-27 -84 C-40 -70 -42 -44 -36 -28 L36 -28 C42 -44 40 -70 27 -84 Z" fill="${ha}" ${st}/>`;      // langes Haar hinten
  // Schultern und Gewand
  s += `<path d="M-74 0 L-74 -18 C-66 -36 -40 -42 -20 -46 L20 -46 C40 -42 66 -36 74 -18 L74 0Z" fill="${c1}" ${st}/>`;
  for (const q of [-1, 1]) {
    s += `<path d="M${q * 74} 0 L${q * 74} -18 C${q * 68} -31 ${q * 54} -37 ${q * 42} -40 L${q * 30} 0Z" fill="${c2}" ${st}/>`;
    for (let i = 0; i < 4; i++) s += `<path d="M${q * (70 - i * 9)} 0 L${q * (68 - i * 8.4)} ${-22 - i * 4.4}" stroke="${GOLD}" stroke-width="2.4" fill="none"/>`;
    s += `<path d="M${q * 20} -46 L${q * 6} 0 L${q * 17} 0 L${q * 31} -43Z" fill="${CREME}" ${st}/>`;
  }
  s += `<path d="M-6 0 L-15 -43 L15 -43 L6 0Z" fill="${r === 'O' ? GOLD : c2}" ${st}/>`; for (let i = 0; i < 3; i++) s += `<circle cx="0" cy="${-8 - i * 11}" r="2.6" fill="${r === 'O' ? L : GOLD}"/>`;
  s += `<path d="M-10 -60 L-10 -44 C-6 -37 6 -37 10 -44 L10 -60Z" fill="${h}" ${st}/>`;      // Hals
  s += `<path d="M-21 -86 C-22 -66 -14 -52 0 -50 C14 -52 22 -66 21 -86 C20 -102 -20 -102 -21 -86Z" fill="${h}" ${st}/>`;      // Gesicht
  // Züge: klare Linien, halbseitiger Schatten
  s += `<path d="M0 -99 C16 -99 21 -94 21 -86 C22 -66 14 -52 0 -50 C8 -62 9 -84 0 -99Z" fill="#000" opacity=".10"/>`;
  s += `<path d="M-15 -82 Q-10 -86 -5 -82 M5 -82 Q10 -86 15 -82" stroke="${L}" stroke-width="2.6" fill="none"/><ellipse cx="-9.5" cy="-77" rx="3.1" ry="2.3" fill="${L}"/><ellipse cx="9.5" cy="-77" rx="3.1" ry="2.3" fill="${L}"/><path d="M1 -78 L3.5 -67 L-1.5 -66" stroke="${L}" stroke-width="1.8" fill="none"/>`;
  s += `<path d="M-6 -59.5 Q0 -56.5 6 -59.5" stroke="${r === 'D' ? '#9b1c2e' : L}" stroke-width="${r === 'D' ? 3.6 : 2.2}" fill="none"/>`;
  if (r === 'B') {      // Schiebermütze mit Schutzbrille
    s += `<path d="M-21 -84 L-20 -72 L-24 -72 L-25 -90Z M21 -84 L20 -72 L24 -72 L25 -90Z" fill="${ha}" ${st}/><path d="M-30 -92 C-34 -114 -12 -119 4 -117 C26 -116 34 -106 30 -92 C12 -97 -12 -97 -30 -92Z" fill="${c2}" ${st}/><path d="M-30 -92 C-12 -98 12 -98 30 -92 L33 -87 C14 -93 -14 -93 -33 -87Z" fill="${L}"/>`;
    s += `<rect x="-20" y="-110" width="17" height="11" rx="5" fill="#cfe3e2" ${st}/><rect x="3" y="-110" width="17" height="11" rx="5" fill="#cfe3e2" ${st}/><path d="M-3 -105 L3 -105" stroke="${GOLD}" stroke-width="3"/>`;
  } else if (r === 'D') {      // Scheitel, Diadem mit Stern
    s += `<path d="M-23 -76 C-28 -108 -8 -112 0 -106 C8 -112 28 -108 23 -76 C20 -92 10 -97 0 -98 C-10 -97 -20 -92 -23 -76Z" fill="${ha}" ${st}/><path d="M-22 -98 Q0 -110 22 -98" stroke="${GOLD}" stroke-width="4" fill="none"/><path d="M0 -120 L3 -110 L13 -108 L5 -102 L7 -93 L0 -99 L-7 -93 L-5 -102 L-13 -108 L-3 -110Z" fill="${GOLD}" ${st}/>`;
    s += `<circle cx="-22" cy="-68" r="3" fill="${GOLD}"/><circle cx="22" cy="-68" r="3" fill="${GOLD}"/>`;
  } else {      // Bart und Krone aus Antriebsglocken
    s += `<path d="M-21 -80 C-24 -58 -14 -42 0 -38 C14 -42 24 -58 21 -80 C18 -68 12 -65 7 -65 L-7 -65 C-12 -65 -18 -68 -21 -80Z" fill="${ha}" ${st}/><path d="M-6 -58.5 Q0 -55 6 -58.5" stroke="${h}" stroke-width="2.6" fill="none"/>`;
    s += `<path d="M-24 -93 L-29 -118 L-14 -107 L0 -122 L14 -107 L29 -118 L24 -93 C10 -97 -10 -97 -24 -93Z" fill="${GOLD}" ${st}/><path d="M-24 -96 C-10 -100 10 -100 24 -96" stroke="${WEIN}" stroke-width="4" fill="none"/>`; for (const [x, y] of [[-29, -119], [0, -123], [29, -119]]) s += `<circle cx="${x}" cy="${y}" r="3.6" fill="${CREME}" ${st}/>`;
  }
  return s;
}
function karte(f, r) {
  const c = f === 'H' || f === 'R' ? ROT : SCHW, n = r === 'O' ? 'K' : r; let s = `<rect width="${W}" height="${H}" fill="${CREME}"/>`;
  const ecke = `${txt(33, 53, 54, n, c, 700, n === '10' ? 'textLength="40" lengthAdjust="spacingAndGlyphs"' : '')}${zei(f, 33, 80, 33, c)}`;
  if (pips[r]) for (const [i, y] of pips[r]) s += zei(f, X3[i], 66 + y * 228, 50, c, y > .5);
  else if (r === 'A') s += `<circle cx="128" cy="180" r="76" fill="none" stroke="${GOLD}" stroke-width="2.5"/><circle cx="128" cy="180" r="70" fill="none" stroke="${GOLD}" stroke-width="1"/>` + Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 2 * Math.PI, b = i % 4 ? 84 : 92; return `<path d="M${128 + Math.cos(a) * 79} ${180 + Math.sin(a) * 79} L${128 + Math.cos(a) * b} ${180 + Math.sin(a) * b}" stroke="${GOLD}" stroke-width="2"/>`; }).join('') + zei(f, 128, 180, 106, c) + txt(128, 306, 15, 'FEIERABEND', GOLD, 600, 'letter-spacing="3"');
  else {
    const id = 'q' + f + r, halb = `<g clip-path="url(#${id})"><g transform="translate(128 180)">${figur(r, f)}</g></g>`;
    s += `<clipPath id="${id}"><rect x="54" y="28" width="148" height="152"/></clipPath><rect x="54" y="28" width="148" height="304" fill="#fbf7ee"/>`;
    for (let i = 0; i < 13; i++) { const a = Math.PI * i / 12; s += `<g clip-path="url(#${id})"><path d="M128 100 L${128 + Math.cos(a) * 180} ${100 - Math.sin(a) * 180}" stroke="${GOLD}" stroke-width="1.4" opacity=".55"/></g><g transform="rotate(180 128 180)" clip-path="url(#${id})"><path d="M128 100 L${128 + Math.cos(a) * 180} ${100 - Math.sin(a) * 180}" stroke="${GOLD}" stroke-width="1.4" opacity=".55"/></g>`; }
    s += halb + `<g transform="rotate(180 128 180)">${halb}</g><path d="M54 180 L202 180" stroke="${GOLD}" stroke-width="5"/><path d="M54 180 L202 180" stroke="${SCHW}" stroke-width="1.4"/><rect x="54" y="28" width="148" height="304" fill="none" stroke="${GOLD}" stroke-width="3"/><rect x="58" y="32" width="140" height="296" fill="none" stroke="${SCHW}" stroke-width="1"/>`;
    s += zei(f, 76, 54, 28, c) + zei(f, 180, 306, 28, c, true);
  }
  return s + ecke + `<g transform="rotate(180 128 180)">${ecke}</g>`;
}
function rueck() {      // Weinrot mit Champagner: Glocke im Strahlenkranz, Bogenmuster
  let s = `<rect width="${W}" height="${H}" fill="${CREME}"/><rect x="13" y="13" width="230" height="334" rx="8" fill="#5d1426"/><clipPath id="rk"><rect x="21" y="21" width="214" height="318" rx="5"/></clipPath><g clip-path="url(#rk)" fill="none" stroke="#d6b478">`;
  for (let y = 0; y < 15; y++) for (let x = -1; x < 9; x++) for (const [r, o] of [[17.5, .75], [12, .5], [6.5, .4]]) s += `<circle cx="${21 + x * 30.6 + (y % 2 ? 15.3 : 0)}" cy="${26 + y * 24}" r="${r}" stroke-width="1.3" opacity="${o}"/>`;
  s += `</g><rect x="21" y="21" width="214" height="318" rx="5" fill="none" stroke="#d6b478" stroke-width="3"/><circle cx="128" cy="180" r="58" fill="#5d1426" stroke="#d6b478" stroke-width="3"/>`;
  for (let i = 0; i < 36; i++) { const a = i / 18 * Math.PI; s += `<path d="M${128 + Math.cos(a) * 44} ${180 + Math.sin(a) * 44} L${128 + Math.cos(a) * (i % 3 ? 49 : 54)} ${180 + Math.sin(a) * (i % 3 ? 49 : 54)}" stroke="#d6b478" stroke-width="2"/>`; }
  return s + glocke(128, 180, 0.62, '#e2c184');
}
const glocke = (x, y, k, c) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}"><path d="M0 -50 C5 -50 8 -46 8 -41 C26 -35 31 -18 32 0 C33 15 38 22 44 28 L-44 28 C-38 22 -33 15 -32 0 C-31 -18 -26 -35 -8 -41 C-8 -46 -5 -50 0 -50Z"/><path d="M-11 34 L11 34 C11 42 6 47 0 47 C-6 47 -11 42 -11 34Z"/></g>`;
async function karten() {
  let s = ''; const R = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'O', 'A'], alle = ['K', 'P', 'H', 'R'].flatMap(f => R.map(r => [f, r]));
  for (let i = 0; i < 56; i++) s += `<svg x="${i % 8 * W}" y="${Math.floor(i / 8) * H}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${alle[i] ? karte(...alle[i]) : rueck()}</svg>`;
  await sharp(svg(W * 8, H * 7, s), { limitInputPixels: false }).png().toFile(path.join(ZIEL, 'kd_karten_c.png'));
}

// ---------- Marken: 4 × 2 Felder zu 512 (sieben Werte, im achten die sieben Kanten zu 512 × 73) ----------
export const MARKEN = [[1, '#d9d2c2', '#39404a', '#20252c'], [5, '#8c1f38', '#eee3cc', '#f5ead2'], [10, '#11606b', '#eee3cc', '#f5ead2'], [50, '#1d1f27', '#d9b878', '#f0d59a'], [100, '#4a2a6c', '#eee3cc', '#f5ead2'], [500, '#b5832f', '#1d1f27', '#1a1b21'], [1000, '#e9e4da', '#a3192c', '#8c1626']];
// Fläche in zwei Fassungen: Farbe und Höhe (Graustufen). M: Metall (gold) in einer dritten.
function flaeche([w, grund, fleck, ziffer], art) {
  const c = 256, hg = { c: grund, h: '#808080', m: '#000' }[art], fl = { c: fleck, h: '#808080', m: '#000' }[art]; let s = `<rect width="512" height="512" fill="${hg}"/>`;
  for (let i = 0; i < 6; i++) s += `<g transform="rotate(${i * 60} 256 256)"><path d="M${c - 33} -4 L${c + 33} -4 L${c + 24} 66 L${c - 24} 66Z" fill="${fl}"/>${art === 'c' ? `<path d="M${c - 7} -4 L${c + 7} -4 L${c + 5} 66 L${c - 5} 66Z" fill="${grund}"/>` : ''}</g>`;
  // geprägte Punkte zwischen den Flecken
  for (let i = 0; i < 6; i++) for (const d of [-12, 0, 12]) s += `<g transform="rotate(${i * 60 + 30 + d} 256 256)"><circle cx="256" cy="33" r="${d ? 6 : 9}" fill="${{ c: fleck, h: '#c8c8c8', m: '#000' }[art]}"/></g>`;
  // Metallring mit Rändelung
  s += `<circle cx="256" cy="256" r="177" fill="none" stroke="${{ c: '#d8ae62', h: '#e6e6e6', m: '#fff' }[art]}" stroke-width="16"/>`;
  if (art === 'h') for (let i = 0; i < 120; i++) { const a = i / 60 * Math.PI; s += `<path d="M${256 + Math.cos(a) * 171} ${256 + Math.sin(a) * 171} L${256 + Math.cos(a) * 183} ${256 + Math.sin(a) * 183}" stroke="#a8a8a8" stroke-width="3.4"/>`; }
  if (art === 'c') s += `<circle cx="256" cy="256" r="186.5" fill="none" stroke="#5f431b" stroke-width="2"/><circle cx="256" cy="256" r="167.5" fill="none" stroke="#5f431b" stroke-width="2"/>`;
  // Einlage
  const ein = { c: w === 1 ? '#eee9dd' : w === 1000 ? '#f6f2e8' : grund, h: '#6a6a6a', m: '#000' }[art]; s += `<circle cx="256" cy="256" r="166" fill="${ein}"/>`; if (art === 'c') s += `<circle cx="256" cy="256" r="166" fill="#000" opacity=".12"/>`;
  const zf = { c: ziffer, h: '#d2d2d2', m: '#000' }[art], tf = { c: '#d8ae62', h: '#b4b4b4', m: '#fff' }[art];
  // Schrift im Kreis
  const kreis = (t, unten) => { const n = t.length, sp = 10.4; return [...t].map((x, i) => { const a = (i - (n - 1) / 2) * sp * (unten ? -1 : 1); return `<g transform="rotate(${a} 256 256)">${unten ? txt(256, 402, 33, x, tf, 600) : txt(256, 134, 33, x, tf, 600)}</g>`; }).join(''); };
  s += kreis('FEIERABEND', false) + kreis(w === 1 ? 'EINE MARKE' : 'MARKEN', true); for (const x of [-1, 1]) s += `<g transform="translate(${256 + x * 136} 256)">${`<path d="M0 -13 L4 -4 L13 0 L4 4 L0 13 L-4 4 L-13 0 L-4 -4Z" fill="${tf}"/>`}</g>`;
  const px = w >= 1000 ? 124 : w >= 100 ? 150 : 178; s += txt(256, 256 + px * 0.355, px, String(w), zf); return s;
}
function kante([, grund, fleck], art, h = 73) {      // sechs breite Flecken mit Kern, dazwischen feine Punkte
  let s = `<rect width="512" height="${h}" fill="${{ c: grund, h: '#808080', m: '#000' }[art]}"/>`;
  for (let i = -1; i < 7; i++) { const x = (i + 0.5) * 512 / 6; if (art === 'c') s += `<rect x="${x - 13}" y="0" width="26" height="${h}" fill="${fleck}"/><rect x="${x - 3}" y="0" width="6" height="${h}" fill="${grund}"/>`; if (art === 'h') s += `<rect x="${x - 15}" y="0" width="2.5" height="${h}" fill="#606060"/><rect x="${x + 12.5}" y="0" width="2.5" height="${h}" fill="#606060"/>`; }
  if (art === 'c') s += `<rect y="0" width="512" height="6" fill="#000" opacity=".28"/><rect y="${h - 6}" width="512" height="6" fill="#000" opacity=".28"/>`; return s;
}
async function normal(h, w, hh, staerke, datei) {      // Höhe → Normalen (OpenGL), am Rand jeder Kachel gleichgültig
  const { data: d, info } = await sharp(h).greyscale().blur(1.1).raw().toBuffer({ resolveWithObject: true }), C = info.channels, o = Buffer.alloc(w * hh * 3), p = (x, y) => d[(Math.min(hh - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * C];
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const nx = (p(x - 1, y) - p(x + 1, y)) / 255 * staerke, ny = (p(x, y + 1) - p(x, y - 1)) / 255 * staerke, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 3; o[i] = 127.5 + nx / l * 127.5; o[i + 1] = 127.5 + ny / l * 127.5; o[i + 2] = 127.5 + 127.5 / l; }
  await sharp(o, { raw: { width: w, height: hh, channels: 3 } }).png().toFile(path.join(ZIEL, datei));
}
async function marken() {
  const bau = art => svg(2048, 1024, MARKEN.map((m, i) => `<svg x="${i % 4 * 512}" y="${Math.floor(i / 4) * 512}" width="512" height="512" viewBox="0 0 512 512">${flaeche(m, art)}</svg>`).join('') + MARKEN.map((m, i) => `<svg x="1536" y="${512 + i * 73}" width="512" height="73" viewBox="0 0 512 73">${kante(m, art)}</svg>`).join(''));
  await sharp(bau('c')).png().toFile(path.join(ZIEL, 'kd_marken_c.png')); await normal(await sharp(bau('h')).png().toBuffer(), 2048, 1024, 3.2, 'kd_marken_n.png');
  // ORM: Rauheit (grün) mit feiner Körnung, Metall (blau)
  const m = await sharp(bau('m')).greyscale().raw().toBuffer({ resolveWithObject: true }), C = m.info.channels, o = Buffer.alloc(2048 * 1024 * 3); let r = 7; const z = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2048 * 1024; i++) { const me = m.data[i * C] / 255; o[i * 3] = 255; o[i * 3 + 1] = Math.round((0.46 + z() * 0.05) * 255 * (1 - me) + 0.24 * 255 * me); o[i * 3 + 2] = Math.round(me * 255); }
  await sharp(o, { raw: { width: 2048, height: 1024, channels: 3 } }).png().toFile(path.join(ZIEL, 'kd_marken_orm.png'));
}

// ---------- Etiketten: 4 × 2 Felder zu 512 × 512, dazu Rillengravur ----------
const etikett = {
  kernschmelze: g => `<rect width="512" height="512" fill="#17110e"/><circle cx="256" cy="196" r="128" fill="#d2571e"/><circle cx="256" cy="196" r="92" fill="#f0922f"/><circle cx="256" cy="196" r="50" fill="#ffd98a"/>${Array.from({ length: 24 }, (_, i) => `<path d="M256 196 L${256 + Math.cos(i * .2618) * 178} ${196 + Math.sin(i * .2618) * 178}" stroke="#17110e" stroke-width="5"/>`).join('')}<circle cx="256" cy="196" r="34" fill="#17110e"/>${txt(256, 412, 76, 'KERNSCHMELZE', '#f7c777', 700, 'textLength="430" lengthAdjust="spacingAndGlyphs"')}${txt(256, 462, 32, 'GEWÜRZBRAND · 46 % VOL', '#d9905a', 500)}<rect x="14" y="14" width="484" height="484" fill="none" stroke="#d9905a" stroke-width="4"/>`,
  schichtende: g => `<rect width="512" height="512" fill="#efe3c8"/><rect x="16" y="16" width="480" height="480" fill="none" stroke="#6b3a17" stroke-width="6"/><rect x="28" y="28" width="456" height="456" fill="none" stroke="#6b3a17" stroke-width="2"/>${glocke(256, 138, 1.5, '#6b3a17')}${txt(256, 302, 88, 'SCHICHTENDE', '#2a1a10', 700, 'textLength="410" lengthAdjust="spacingAndGlyphs"')}<path d="M70 328 L442 328" stroke="#6b3a17" stroke-width="3"/>${txt(256, 374, 36, 'IM EICHENFASS GEREIFT', '#6b3a17', 600)}${txt(256, 424, 42, 'ZWÖLF JAHRE', '#a3192c', 700)}${txt(256, 466, 28, '43 % VOL · 0,7 LITER', '#6b3a17', 500)}`,
  kaltstart: g => `<rect width="512" height="512" fill="#0f3f55"/><path d="M0 330 L120 210 L190 270 L300 130 L400 250 L512 170 L512 512 L0 512Z" fill="#e9f3f6"/><path d="M300 130 L340 178 L300 196 L272 168Z M120 210 L150 236 L118 250 L100 230Z" fill="#a8cbd8"/>${txt(256, 412, 104, 'KALTSTART', '#0f3f55', 700, 'textLength="420" lengthAdjust="spacingAndGlyphs"')}${txt(256, 462, 32, 'KLARER · EISGEFILTERT · 40 % VOL', '#1d6a86', 500)}`,
  schwarzmalz: g => `<rect width="512" height="512" fill="#e2a63a"/><circle cx="256" cy="212" r="156" fill="#1b1512"/><circle cx="256" cy="212" r="142" fill="none" stroke="#e2a63a" stroke-width="4"/><g stroke="#e2a63a" stroke-width="17" stroke-linecap="round"><path d="M176 292 L330 138 M336 292 L182 138"/></g><path d="M150 164 L212 102 L226 118 L166 178Z M362 164 L300 102 L286 118 L346 178Z" fill="#e2a63a"/>${txt(256, 436, 78, 'GRUBENMALZ', '#1b1512', 700, 'textLength="430" lengthAdjust="spacingAndGlyphs"')}${txt(256, 482, 32, 'DUNKLES STARKBIER · 7 % VOL', '#1b1512', 600)}`,
  zapfen: g => `<rect width="512" height="512" fill="#1d3b2a"/><rect x="22" y="22" width="468" height="468" fill="none" stroke="#cda85c" stroke-width="5"/>${[0, 1, 2, 3, 4].map(i => `<path d="M256 ${250 - i * 38} C${200 - i * 0} ${236 - i * 38} 176 ${200 - i * 36} 170 ${160 - i * 30} C214 ${168 - i * 32} 244 ${196 - i * 36} 256 ${250 - i * 38} C268 ${196 - i * 36} 298 ${168 - i * 32} 342 ${160 - i * 30} C336 ${200 - i * 36} 312 ${236 - i * 38} 256 ${250 - i * 38}Z" fill="#cda85c" opacity="${1 - i * .14}"/>`).join('')}${txt(256, 366, 74, 'ZAPFENSTREICH', '#f0dba6', 700, 'textLength="420" lengthAdjust="spacingAndGlyphs"')}${txt(256, 416, 34, 'KRÄUTER AUS DER HYDROKULTUR', '#cda85c', 500)}${txt(256, 460, 30, '35 % VOL', '#cda85c', 600)}`,
  goldregen: g => `<rect width="512" height="512" fill="#f4e7c0"/>${Array.from({ length: 46 }, (_, i) => { const x = (i * 0.61803 % 1) * 480 + 18, y = (i * 0.7548 % 1) * 226 + 18; return `<path d="M${x} ${y} L${x - 9} ${y + 30}" stroke="#d49a2a" stroke-width="5" stroke-linecap="round"/>`; }).join('')}${txt(256, 352, 100, 'GOLDREGEN', '#8a5a12', 700, 'textLength="420" lengthAdjust="spacingAndGlyphs"')}${txt(256, 404, 36, 'INGWERSIRUP MIT HONIG', '#8a5a12', 600)}${txt(256, 452, 32, 'OHNE ALKOHOL', '#a3192c', 700)}<rect x="12" y="12" width="488" height="488" fill="none" stroke="#d49a2a" stroke-width="5"/>`,
  bitter: g => `<rect width="512" height="512" fill="#f0e8dc"/><rect y="0" width="512" height="196" fill="#a3192c"/>${txt(256, 146, 128, 'NR. 9', '#f0e8dc', 700)}${txt(256, 292, 84, 'BORDBITTER', '#a3192c', 700, 'textLength="400" lengthAdjust="spacingAndGlyphs"')}${txt(256, 348, 34, 'ORANGENSCHALE · ENZIAN', '#3a2a24', 500)}<path d="M80 380 L432 380" stroke="#a3192c" stroke-width="3"/>${txt(256, 432, 32, 'TROPFENWEISE · 44 % VOL', '#3a2a24', 600)}`,
  leer: g => `<rect width="512" height="512" fill="#808080"/>`,
};
async function etiketten() { await sharp(svg(2048, 1024, Object.values(etikett).map((f, i) => `<svg x="${i % 4 * 512}" y="${Math.floor(i / 4) * 512}" width="512" height="512" viewBox="0 0 512 512">${f()}</svg>`).join(''))).png().toFile(path.join(ZIEL, 'kd_etiketten_c.png')); }
fs.mkdirSync(ZIEL, { recursive: true }); await Promise.all([karten(), marken(), etiketten()]); console.log('Bilder fertig');
