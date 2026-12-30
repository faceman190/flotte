import * as THREE from 'three';
import { KA, kasinoDeckPflege } from './kasino';
import { snd, loopVol, klangDa } from '../core/audio';
import { kasinoKlang } from '../core/kasinoTon';
import { modelleDa, Markenhaufen, inMarken, MARKE_H, type MarkeLage } from './kasinoModelle';
import { lage } from './kasinoStapel';
import { RO_KESSEL, RO_ROT, RO_FELDER, roFarbe, A3_STUFEN } from '../../server/kasinoRegeln.mjs';

// =====================================================================================
// Bewegte Teile der großen Tische auf der „Feierabend“ (docs/kasino.md): Drehkessel, Kugel, Marken und Anzeige am Roulettetisch,
// Zeichenblatt und Münze am Tisch A3. Die Tische selbst stehen im gebackenen Deck (asset-src/neu/feierabend/fe_tische.py), die Maße passen dazu.
// Ergebnis und Zeitpunkt kommen vom Server; hier läuft nur das Bild dazu. Weil alle dieselbe Meldung bekommen, sehen alle dieselbe Kugel.
// Achsen der Tische: x Ost, y Nord, z oben (wie im Bauplan), Ursprung am Boden in der Tischmitte.
// =====================================================================================
const H = 0.9, PI = Math.PI, SCHRIFT = '"Saira Condensed", Rajdhani, sans-serif';
/** Farben der Plätze: am Tisch, auf dem Tableau und auf dem Blatt gleich */
export const PLATZFARBE = ['#c5344c', '#2f66c4', '#3f9a5e', '#e2a63a', '#8c54b8', '#dc6b2c', '#22a3ad', '#d8d0c0'];
export const FORMAT = (stufe: number) => 'A' + (13 - stufe);      // ein A13 ist der 1024. Teil von A3: zehnmal verdoppelt ergibt das ganze Blatt
// Zahlenfeld wie im Blender-Modell: linke Kante, obere Kante, Zellmaße
const RX = -0.26, RY = 0.30, RB = 0.118, RH = 0.135, KX = -1.04;
/** Ort eines Wettfelds in Zellen: u von links, v von oben (0 bis 3 Zahlen, darunter Dutzende und einfache Chancen) */
export function feldOrt(f: string): [number, number] {
  const z = (n: number): [number, number] => (n ? [Math.floor((n - 1) / 3) + 0.5, 2.5 - (n - 1) % 3] : [-0.5, 1.5]);
  if (f[0] === 'd') return [+f[1] * 4 - 2, 3.39];
  if (/^r\d$/.test(f)) return [12.5, 3.5 - +f[1]];
  const e = ['tief', 'gerade', 'rot', 'schwarz', 'ungerade', 'hoch'].indexOf(f); if (e >= 0) return [e * 2 + 1, 4.19];
  if (f.startsWith('s0-')) return [0, z(+f.slice(3))[1]];
  const l = f.slice(1).split('-').map(n => z(+n)); return [l.reduce((s, a) => s + a[0], 0) / l.length, l.reduce((s, a) => s + a[1], 0) / l.length];
}

// ---------- Kleinzeug ----------
const M = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const netz = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = false; return o; };
const dreh = (p: [number, number][], n = 48) => new THREE.LatheGeometry(p.map(([r, z]) => new THREE.Vector2(r, z)), n);      // y = oben
function bild(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { g: c.getContext('2d')!, t, w, h }; }
type Bild = ReturnType<typeof bild>;
const weich = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// ---------- Kessel ----------
const FACH = 2 * PI / 37;
function kesselBild() {      // Scheibe von oben: Zahlenring außen, Fächer innen. Fach i liegt bei Winkel −i · FACH (im Uhrzeigersinn), 0 oben
  const b = bild(1024, 1024), g = b.g, R = 512; g.translate(R, R);
  const ton = (z: number, tief: boolean) => { const f = roFarbe(z); return f === 'null' ? (tief ? '#0d5a30' : '#128043') : f === 'rot' ? (tief ? '#7a0f18' : '#b01c28') : tief ? '#0b0a0b' : '#17151a'; };
  RO_KESSEL.forEach((z: number, i: number) => { const a = i * FACH - PI / 2, h = FACH / 2;
    for (const [r1, r0, tief] of [[1, 0.80, false], [0.80, 0.60, true]] as const) { g.beginPath(); g.arc(0, 0, R * r1, a - h, a + h); g.arc(0, 0, R * r0, a + h, a - h, true); g.closePath(); g.fillStyle = ton(z, tief); g.fill(); }
    g.save(); g.rotate(i * FACH); g.fillStyle = '#f6ecd6'; g.font = `700 60px ${SCHRIFT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(z), 0, -R * 0.895); g.restore(); });
  g.strokeStyle = '#d8a95c'; for (const r of [0.985, 0.80, 0.605]) { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, R * r, 0, 2 * PI); g.stroke(); }
  g.lineWidth = 3; for (let i = 0; i < 37; i++) { const a = (i + 0.5) * FACH; g.beginPath(); g.moveTo(Math.cos(a - PI / 2) * R * 0.8, Math.sin(a - PI / 2) * R * 0.8); g.lineTo(Math.cos(a - PI / 2) * R, Math.sin(a - PI / 2) * R); g.stroke(); }
  b.t.needsUpdate = true; return b;
}
const RR = 0.318, FA = 0.226;      // Halbmesser des Drehteils, Mitte der Fächer
function kessel() {
  const g = new THREE.Group(), b = kesselBild(), gold = M({ color: '#d9a24a', metalness: 1, roughness: 0.18 }), holz = M({ color: '#4a2412', roughness: 0.22 });
  const scheibe = dreh([[0.19, 0.004], [0.254, 0.004], [0.256, 0.016], [RR, 0.028]], 74), p = scheibe.attributes.position, u = scheibe.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + p.getX(i) / (2 * RR), 0.5 - p.getZ(i) / (2 * RR));
  g.add(netz(scheibe, M({ map: b.t, roughness: 0.3, side: THREE.DoubleSide })));
  const steg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0022, 0.016, 0.064).translate(0, 0.010, -0.223), gold, 37), q = new THREE.Matrix4(); for (let i = 0; i < 37; i++) steg.setMatrixAt(i, q.makeRotationY(-(i + 0.5) * FACH)); g.add(steg);
  g.add(netz(dreh([[0.19, 0.004], [0.186, 0.022], [0.12, 0.040], [0.05, 0.052], [0, 0.053]], 60), holz));
  g.add(netz(dreh([[0.052, 0.050], [0.050, 0.060], [0.026, 0.068], [0.018, 0.082], [0.024, 0.098], [0.017, 0.112], [0.010, 0.120], [0.0155, 0.134], [0.010, 0.146], [0, 0.149]], 32), gold));
  for (let i = 0; i < 4; i++) { const a = i * PI / 2, s = netz(new THREE.CylinderGeometry(0.0045, 0.0055, 0.085, 10).rotateZ(PI / 2).translate(0.058, 0.098, 0), gold), k = netz(new THREE.SphereGeometry(0.011, 16, 10).translate(0.104, 0.098, 0), gold); s.rotation.y = k.rotation.y = a; g.add(s, k); }
  for (const [r, z] of [[0.189, 0.022], [0.255, 0.017]]) g.add(netz(new THREE.TorusGeometry(r, 0.0022, 6, 74).rotateX(PI / 2).translate(0, z, 0), gold));
  return { g, b };
}
// Lauf der Kugel: t Sekunden seit dem Wurf. Winkel gegenüber dem Drehteil, Halbmesser, Höhe über dem Tisch
const LAND = 8.3;
function kugel(t: number): [number, number, number] {
  const s = Math.min(1, t / LAND), v = 78 * (1 - s) ** 2.1, bahn = 0.408, ab = 5.4, an = 7.0;
  if (t < ab) return [v, bahn + 0.002 * Math.sin(t * 40) * (1 - s), 0.086];
  if (t < an) { const k = (t - ab) / (an - ab), r = bahn - (bahn - 0.285) * k ** 1.6; return [v, r, 0.030 + 0.056 * Math.max(0, (r - 0.322) / 0.086) + 0.008]; }
  if (t < LAND) { const k = (t - an) / (LAND - an); return [v, 0.285 - (0.285 - FA) * weich(k * 1.4), 0.015 + 0.030 * Math.abs(Math.sin(k * PI * 3)) * (1 - k)]; }
  return [0, FA, 0.0135];
}
const drall = (jetzt: number) => jetzt * 0.00055;      // Drehteil dreht immer, etwa eine Umdrehung in elf Sekunden

// ---------- Anzeige am Roulettetisch ----------
function anzeige(b: Bild) {
  const g = b.g, R = KA.ro, W = b.w, HH = b.h; g.fillStyle = '#0b0809'; g.fillRect(0, 0, W, HH); if (!R) { b.t.needsUpdate = true; return; }
  const farbe = (z: number) => (roFarbe(z) === 'rot' ? '#d2303f' : roFarbe(z) === 'null' ? '#2fae66' : '#efe6d6'), v = R.verlauf;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d8b06c'; g.font = `600 40px ${SCHRIFT}`; g.fillText('ROULETTE', W / 2, 40);
  if (v.length) { const z = v[0]; g.fillStyle = roFarbe(z) === 'rot' ? '#a81a28' : roFarbe(z) === 'null' ? '#107a40' : '#1d1a1f'; g.fillRect(30, 76, W - 60, 220); g.strokeStyle = '#d8b06c'; g.lineWidth = 3; g.strokeRect(30, 76, W - 60, 220); g.fillStyle = '#fff6e2'; g.font = `700 200px ${SCHRIFT}`; g.fillText(String(z), W / 2, 196); }
  for (let i = 1; i < 11; i++) { if (v[i] === undefined) break; const x = v[i] === 0 ? W / 2 : roFarbe(v[i]) === 'rot' ? W * 0.27 : W * 0.73; g.fillStyle = farbe(v[i]); g.globalAlpha = 1 - i * 0.055; g.font = `700 46px ${SCHRIFT}`; g.fillText(String(v[i]), x, 292 + i * 40); } g.globalAlpha = 1;
  const rest = Math.max(0, Math.ceil((R.rest - (performance.now() - R.t)) / 1000)); g.fillStyle = '#1b1415'; g.fillRect(0, HH - 86, W, 86); g.fillStyle = R.phase === 'setzen' ? '#f3d79a' : '#e8837a'; g.font = `700 50px ${SCHRIFT}`; g.fillText(R.phase === 'setzen' ? `EINSÄTZE  ${rest}` : R.phase === 'rollt' ? 'NICHTS GEHT MEHR' : 'GEWINNZAHL', W / 2, HH - 41, W - 30);
  b.t.needsUpdate = true;
}

// ---------- Zeichenblatt am Tisch A3: das Blatt, zehnmal gefaltet ----------
const BW = 2048, BH = 1448;
/** Fläche nach n Treffern: von links unten aus, jede Stufe doppelt so groß */
export function a3Feld(n: number): [number, number, number, number] { let w = BW, h = BH; for (let i = A3_STUFEN; i > n; i--) if ((A3_STUFEN - i) % 2 === 0) w /= 2; else h /= 2; return [0, BH - h, w, h]; }
function blatt(b: Bild) {
  const g = b.g, A = KA.a3; g.fillStyle = '#ece8dc'; g.fillRect(0, 0, BW, BH);
  g.lineWidth = 1; g.strokeStyle = 'rgba(70,110,140,.13)'; for (let x = 0; x <= BW; x += BW / 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, BH); g.stroke(); } for (let y = 0; y <= BH; y += BH / 45.25) { g.beginPath(); g.moveTo(0, y); g.lineTo(BW, y); g.stroke(); }
  // farbige Flächen der Spieler, größte zuerst
  const S = (A?.plaetze || []).filter(p => p.e > 0).sort((p, q) => q.stufe - p.stufe);
  for (const p of S) { const [x, y, w, h] = a3Feld(p.stufe); g.globalAlpha = 0.26; g.fillStyle = PLATZFARBE[p.i]; g.fillRect(x, y, w, h); g.globalAlpha = 1; }
  // Falzlinien und Beschriftung: 1 ist ein A13, 1024 das ganze Blatt
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let n = A3_STUFEN; n >= 1; n--) {
    const [x, y, w, h] = a3Feld(n), [, y1, w1, h1] = a3Feld(n - 1), quer = w1 < w; g.strokeStyle = '#33566e'; g.setLineDash([18, 10]); g.lineWidth = 3; g.beginPath(); if (quer) { g.moveTo(x + w1, y); g.lineTo(x + w1, y + h); } else { g.moveTo(x, y1); g.lineTo(x + w, y1); } g.stroke(); g.setLineDash([]);
    const mx = quer ? x + w1 + w1 / 2 : x + w / 2, my = quer ? y + h / 2 : y + h1 / 2, px = Math.min(230, (quer ? w1 : w) * 0.34, (quer ? h : h1) * 0.52); g.fillStyle = '#1d3f58';
    if (n === 10) { g.font = `700 190px ${SCHRIFT}`; g.fillText('1024', BW * 0.795, BH * 0.505); }
    else if (n === 9) { g.font = `700 190px ${SCHRIFT}`; g.fillText('512', BW * 0.21, BH * 0.25); g.font = `600 52px ${SCHRIFT}`; g.fillStyle = '#5b7b90'; g.fillText('A4', BW * 0.21, BH * 0.34); }
    else { g.font = `700 ${px}px ${SCHRIFT}`; g.fillText(String(2 ** n), mx, my - (n > 4 ? px * 0.16 : 0)); if (n > 4) { g.font = `600 ${px * 0.3}px ${SCHRIFT}`; g.fillStyle = '#5b7b90'; g.fillText(FORMAT(n), mx, my + px * 0.46); } }
  }
  for (const p of S) { const [x, y, w, h] = a3Feld(p.stufe), d = 5 + p.i * 2; g.strokeStyle = PLATZFARBE[p.i]; g.lineWidth = 9; g.strokeRect(x + d, y + d, w - 2 * d, h - 2 * d); }
  g.strokeStyle = '#1d3f58'; g.lineWidth = 6; g.strokeRect(14, 14, BW - 28, BH - 28);
  // Ehrenliste rechts oben
  g.textAlign = 'left'; g.fillStyle = '#1d3f58'; g.font = `700 60px ${SCHRIFT}`; g.fillText('AUF DEM BLATT', BW * 0.62, 84); g.fillRect(BW * 0.62, 118, BW * 0.35, 4);
  const L = A?.blatt || []; g.font = `600 50px ${SCHRIFT}`; if (!L.length) { g.fillStyle = '#7b93a3'; g.fillText('Noch ist hier Platz.', BW * 0.62, 166); }
  L.slice(0, 7).forEach((x, i) => { const y = 164 + i * 58; g.fillStyle = '#1d3f58'; g.textAlign = 'left'; g.fillText(x.n, BW * 0.62, y, BW * 0.24); g.textAlign = 'right'; g.fillText(`${2 ** x.s} ×`, BW * 0.97, y); });
  // Schriftfeld wie auf einer technischen Zeichnung
  const X = BW * 0.62, Y = BH - 300, W = BW * 0.35, HH = 256; g.fillStyle = '#ece8dc'; g.fillRect(X, Y, W, HH); g.strokeStyle = '#1d3f58'; g.lineWidth = 4; g.strokeRect(X, Y, W, HH); g.beginPath(); g.moveTo(X, Y + 148); g.lineTo(X + W, Y + 148); g.moveTo(X + W * 0.5, Y + 148); g.lineTo(X + W * 0.5, Y + HH); g.stroke();
  g.textAlign = 'center'; g.fillStyle = '#1d3f58'; g.font = `700 122px ${SCHRIFT}`; g.fillText('KLASSE 1024', X + W / 2, Y + 80, W - 40);
  g.font = `600 44px ${SCHRIFT}`; g.fillText('BLATT A3', X + W * 0.25, Y + 204); g.fillText('MASSSTAB 5 : 1', X + W * 0.75, Y + 204, W * 0.46);
  b.t.needsUpdate = true;
}
function muenzBild(s: string) {
  const b = bild(512, 512), g = b.g; const v = g.createRadialGradient(200, 170, 30, 256, 256, 270); v.addColorStop(0, '#ffe9b0'); v.addColorStop(0.55, '#dba44a'); v.addColorStop(1, '#9a6320'); g.fillStyle = v; g.fillRect(0, 0, 512, 512);
  g.translate(256, 256); g.strokeStyle = '#7a4a14'; for (const [r, w] of [[240, 10], [176, 5]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 2 * PI); g.stroke(); }
  g.fillStyle = '#6b3f10'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 40px ${SCHRIFT}`; const t = 'KLASSE 1024 · TISCH A3 · KLASSE 1024 · TISCH A3 · '; for (let i = 0; i < t.length; i++) { g.save(); g.rotate(i / t.length * 2 * PI); g.fillText(t[i], 0, -208); g.restore(); }
  g.font = `700 300px ${SCHRIFT}`; g.fillText(s, 5, 25); g.fillStyle = '#fff1c4'; g.fillText(s, -3, 15); g.fillStyle = '#8a5418'; g.fillText(s, 0, 19); b.t.needsUpdate = true; return b;
}

// ---------- Aufbau ----------
interface Tische { wurzel: THREE.Group; roul: THREE.Group; a3: THREE.Group; rad: THREE.Group; ball: THREE.Mesh; marken: THREE.InstancedMesh; dolly: THREE.Mesh; schirm: Bild; blatt: Bild; muenze: THREE.Group; bilder: Bild[] }
let S: Tische | null = null, letzteAnzeige = '', letzteMarken: unknown = null, letztesBlatt: unknown = 0, seiteVor = 'A', runde3 = -1, tonT = -1, gefallen = 0, abstand = { r1: 99, a3: 99 };
const MAX = 480;
/** Teile bauen; stellen aus deck_feierabend.json (art r1, a3), T: Planlage → Innenraum */
export function kasinoTische(stellen: { art: string; x: number; y: number }[], T: THREE.Matrix4): THREE.Group {
  const wurzel = new THREE.Group(); wurzel.matrixAutoUpdate = false; wurzel.matrix.copy(T); const o1 = stellen.find(s => s.art === 'r1'), o3 = stellen.find(s => s.art === 'a3'); S = null; if (!o1 || !o3) return wurzel;
  const roul = new THREE.Group(), a3 = new THREE.Group(); roul.position.set(o1.x, 0, -o1.y); a3.position.set(o3.x, 0, -o3.y); wurzel.add(roul, a3);
  const k = kessel(), rad = k.g; rad.position.set(KX, H, 0); const ball = netz(new THREE.SphereGeometry(0.0105, 20, 14), M({ color: '#fbf7ee', roughness: 0.12, emissive: '#fbf7ee', emissiveIntensity: 0.25 })); roul.add(rad, ball);
  // Marken: weiße Kanten, Farbe je Platz
  const mb = bild(256, 64); mb.g.fillStyle = '#ffffff'; mb.g.fillRect(0, 0, 256, 64); mb.g.fillStyle = '#4a4a4a'; for (let i = 0; i < 6; i++) mb.g.fillRect(i * 256 / 6, 0, 24, 64); mb.t.needsUpdate = true;
  const db = bild(128, 128); db.g.fillStyle = '#ffffff'; db.g.fillRect(0, 0, 128, 128); db.g.translate(64, 64); db.g.fillStyle = '#5a5a5a'; for (let i = 0; i < 6; i++) { db.g.rotate(PI / 3); db.g.fillRect(-9, -64, 18, 20); } db.g.lineWidth = 4; db.g.strokeStyle = '#6a6a6a'; db.g.beginPath(); db.g.arc(0, 0, 34, 0, 2 * PI); db.g.stroke(); db.t.needsUpdate = true;
  const rand = M({ map: mb.t, roughness: 0.4 }), deckel = M({ map: db.t, roughness: 0.4 }), marken = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0205, 0.0205, 0.0046, 26), [rand, deckel, deckel], MAX); marken.count = 0; marken.frustumCulled = false; marken.setColorAt(0, new THREE.Color()); roul.add(marken);
  const dolly = netz(dreh([[0, 0], [0.024, 0], [0.024, 0.006], [0.009, 0.012], [0.007, 0.040], [0.013, 0.050], [0.009, 0.062], [0, 0.065]], 28), M({ color: '#e3b257', metalness: 1, roughness: 0.15 })); dolly.visible = false; roul.add(dolly);
  const schirm = bild(512, 848), sm = netz(new THREE.PlaneGeometry(0.40, 0.66), new THREE.MeshBasicMaterial({ map: schirm.t, color: 0xd8d8d8 })); sm.position.set(-1.34, 1.72, -0.66 + 0.0275); roul.add(sm);
  const bl = bild(BW, BH), bm = netz(new THREE.PlaneGeometry(2.10, 1.485).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: bl.t, color: 0xb4b4b4 })); bm.position.y = H + 0.004; a3.add(bm);
  const va = muenzBild('A'), v3 = muenzBild('3'), gold = M({ color: '#d9a24a', metalness: 1, roughness: 0.22 }), fl = (b: Bild) => M({ map: b.t, metalness: 0.45, roughness: 0.32, emissive: '#ffffff', emissiveMap: b.t, emissiveIntensity: 0.22 });
  const muenze = new THREE.Group(), R = 0.136, D = 0.013; muenze.add(netz(new THREE.CylinderGeometry(R, R, D, 72, 1, true), gold)); const oben = netz(new THREE.CircleGeometry(R, 72).rotateX(-PI / 2).translate(0, D / 2, 0), fl(va)), unten = netz(new THREE.CircleGeometry(R, 72).rotateX(PI / 2).translate(0, -D / 2, 0), fl(v3)); muenze.add(oben, unten); for (const s of [-1, 1]) muenze.add(netz(new THREE.TorusGeometry(R - 0.004, 0.004, 8, 72).rotateX(PI / 2).translate(0, s * D / 2, 0), gold)); a3.add(muenze);
  S = { wurzel, roul, a3, rad, ball, marken, dolly, schirm, blatt: bl, muenze, bilder: [k.b, va, v3, schirm, bl] }; letzteAnzeige = ''; letzteMarken = null; letztesBlatt = 0;
  // Schrift erst da, wenn sie geladen ist: dann alles einmal neu malen
  document.fonts?.load?.('700 80px "Saira Condensed"').then(() => { if (!S || S.wurzel !== wurzel) return; const n = kesselBild(); k.b.g.setTransform(1, 0, 0, 1, 0, 0); k.b.g.drawImage(n.g.canvas, 0, 0); k.b.t.needsUpdate = true; for (const [b, s] of [[va, 'A'], [v3, '3']] as const) { b.g.setTransform(1, 0, 0, 1, 0, 0); b.g.drawImage(muenzBild(s).g.canvas, 0, 0); b.t.needsUpdate = true; } letzteAnzeige = ''; letztesBlatt = 0; }).catch(() => {});
  wurzel.traverse(o => { o.userData.shared = true; o.userData.sh = false; }); return wurzel;
}
/** Tisch zum Anhängen: x Ost, y oben, z zu den Gästen (Süden), Ursprung am Boden in der Mitte */
export const tischWurzel = (id: string) => (id === 'r1' ? S?.roul : S?.a3) || null;
/** true: Die eigenen Marken zeichnet kasinoGrosse.ts (man steht gerade dort) */
export const EIGEN = { r1: false, a3: false };
/** Zelle des Zahlenfelds → Tisch */
export const zellOrt = (u: number, v: number, h = H) => new THREE.Vector3(RX + u * RB, h, -(RY - v * RH));
export const ZELLE = [RB, RH];
/** Platz der Marken eines Spielers auf dem Blatt: in der zuletzt gewonnenen Hälfte unter der Zahl */
export function a3Ort(n: number, i = 0): THREE.Vector3 {
  const [x, y, w, h] = a3Feld(n); let X = x, Y = y, W = w, HH = h; if (n) { const [, , w1, h1] = a3Feld(n - 1); if (w1 < w) { X = x + w1; W = w1; } else HH = h1; }
  const px = X + W / 2 + (W > 300 ? (i - 1.5) * 52 : 0), py = Y + HH * (HH > 200 ? 0.8 : 0.5); return new THREE.Vector3((px / BW - 0.5) * 2.10, H + 0.0046, (py / BH - 0.5) * 1.485);
}
/** Messingscheibe mit A oder 3 (Wahl am Tisch A3) */
export function seitenScheibe(s: 'A' | '3', r = 0.082) { const g = new THREE.Group(), b = muenzBild(s); g.add(netz(new THREE.CylinderGeometry(r, r, 0.006, 56, 1, true).translate(0, 0.003, 0), M({ color: '#d9a24a', metalness: 1, roughness: 0.22 })), netz(new THREE.CircleGeometry(r, 56).rotateX(-PI / 2).translate(0, 0.006, 0), M({ map: b.t, metalness: 0.45, roughness: 0.32, emissive: '#ffffff', emissiveMap: b.t, emissiveIntensity: 0.2 }))); return g; }
export function kasinoTischeWeg() { S = null; letzteBM = ''; echtR?.frei(); echtA?.frei(); echtR = echtA = null; abstand = { r1: 99, a3: 99 }; }

// ---------- je Bild ----------
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _c = new THREE.Color();
const STUECKE = [500, 100, 50, 10, 5, 1];
let echtR: Markenhaufen | null = null, echtA: Markenhaufen | null = null;
// Marken aller anderen (und die eigenen, solange man nicht selbst am Tisch steht)
function echteMarken(nurZahl: number) {
  const l: MarkeLage[] = [], hoch = new Map<string, number>(); if (!echtR) { echtR = new Markenhaufen(true); } if (echtR.parent !== S!.roul) S!.roul.add(echtR); S!.marken.count = 0;
  for (const p of KA.ro!.plaetze) { if (p.ich && EIGEN.r1) continue; const a = p.i * PI / 4; for (const [f, n] of Object.entries(p.f)) { if (nurZahl >= 0 && !RO_FELDER[f]?.includes(nurZahl)) continue; const [u, v] = feldOrt(f), o = zellOrt(u, v, H + 0.0012), k = hoch.get(f) || 0, m = lage(inMarken(n, 500).slice(0, 12), o.x + Math.cos(a) * 0.006, o.z + Math.sin(a) * 0.006, o.y + k * MARKE_H); hoch.set(f, k + m.length); l.push(...m); } }
  echtR.setze(l);
}
function blattMarken() {
  if (!S || !modelleDa()) return; if (!echtA) echtA = new Markenhaufen(true); if (echtA.parent !== S.a3) S.a3.add(echtA);
  const l: MarkeLage[] = []; for (const p of KA.a3?.plaetze || []) { if (!p.e || (p.ich && EIGEN.a3)) continue; const o = a3Ort(p.stufe, p.i); l.push(...lage(inMarken(p.e * 2 ** p.stufe).slice(0, 56), o.x, o.z, o.y)); } echtA.setze(l);
}
function markenLegen(nurZahl: number) {
  const R = KA.ro; if (!S || !R) return; let i = 0; const hoch = new Map<string, number>();
  if (modelleDa()) { echteMarken(nurZahl); return; }
  for (const p of R.plaetze) { _c.set(PLATZFARBE[p.i]); const a = p.i * PI / 4, ox = Math.cos(a) * 0.014, oy = Math.sin(a) * 0.014, viele = R.plaetze.length > 1;
    for (const [f, n] of Object.entries(p.f)) {
      if (nurZahl >= 0 && !RO_FELDER[f]?.includes(nurZahl)) continue; const [u, v] = feldOrt(f); let r = n, st = 0; for (const w of STUECKE) while (r >= w && st < 9) { r -= w; st++; }
      const unten = viele ? hoch.get(f) || 0 : 0; hoch.set(f, unten + st);
      for (let s = 0; s < st && i < MAX; s++) { _m.makeRotationY(s * 0.9 + i); _m.setPosition(RX + u * RB + (viele ? ox * 0.4 : 0), H + 0.0036 + (unten + s) * 0.0047, -(RY - v * RH + (viele ? oy * 0.4 : 0))); S.marken.setMatrixAt(i, _m); S.marken.setColorAt(i, _c); i++; }
    } }
  S.marken.count = i; S.marken.instanceMatrix.needsUpdate = true; if (S.marken.instanceColor) S.marken.instanceColor.needsUpdate = true;
}
const laut = (d: number) => Math.max(0, Math.min(1, 1.2 - d / 9));
/** x, z: Standort des Piloten im Innenraum */
export function kasinoTischeUpdate(x: number, z: number, offen: string) {
  if (!S) return; kasinoDeckPflege(); const jetzt = performance.now(), e = S.wurzel.matrix;
  abstand.r1 = _p.copy(S.roul.position).applyMatrix4(e).setY(0).distanceTo(new THREE.Vector3(x, 0, z)); abstand.a3 = _p.copy(S.a3.position).applyMatrix4(e).setY(0).distanceTo(new THREE.Vector3(x, 0, z));
  const nah1 = offen === 'ka_r1' || abstand.r1 < 26, nah3 = offen === 'ka_a3' || abstand.a3 < 26; S.roul.visible = nah1; S.a3.visible = nah3;
  const l1 = offen === 'ka_r1' ? 1 : laut(abstand.r1), l3 = offen === 'ka_a3' ? 1 : laut(abstand.a3);
  if (nah1) {
    const R = KA.ro, dr = drall(jetzt); S.rad.rotation.y = dr; const t = !R || R.phase === 'setzen' || R.phase === 'ruhe' ? -1 : R.phase === 'rollt' ? 11 - (R.rest - (jetzt - R.t)) / 1000 : 99;
    const zahl = !R ? 0 : t >= 0 ? R.zahl : R.verlauf[0] ?? 0, i = RO_KESSEL.indexOf(zahl), [v, r, y] = kugel(t < 0 ? 99 : t);
    const a = dr + PI / 2 - i * FACH - v;      // 0 steht im Bild oben (Nord), Fächer im Uhrzeigersinn; die Kugel läuft gegen die Drehrichtung
    S.ball.position.set(KX + Math.cos(a) * r, H + y, -Math.sin(a) * r);
    if (t >= 0 && t < LAND && l1 > 0) { const takt = t < 5.4 ? 0.16 : t < 7 ? 0.10 : 0.09 + (t - 7) * 0.09; if (tonT < 0 || t - tonT > takt || t < tonT) { tonT = t; if (t < 5.4) { if (!klangDa('ka_kugel_lauf')) snd(420 - t * 24, 0.06, 'triangle', 0.010 * l1, 20); } else if (t > 6) kasinoKlang('kugel_klack', l1, 1, () => snd(1500 + Math.random() * 900, 0.03, 'triangle', 0.040 * l1, -600)); } } else if (t >= LAND && t < 11 && gefallen !== R!.runde) { gefallen = R!.runde; if (l1 > 0) kasinoKlang('kugel_fach', l1, 1, () => snd(1900, 0.05, 'triangle', 0.05 * l1, -900)); }
    loopVol('ka_kugel_lauf', t >= 0 && t < 7 ? 0.5 * l1 * l1 * Math.min(1, (7 - t) / 1.6) : 0, 1.15 - Math.max(0, Math.min(7, t)) * 0.05);      // die Kugel wird langsamer und tiefer
    if (t < 0) tonT = -1;
    const spaet = !!R && R.phase === 'ende' && jetzt - R.t > 2200, mk = R ? R.plaetze.map(p => p.i + JSON.stringify(p.f)).join() + (spaet ? 'e' : '') + EIGEN.r1 + modelleDa() : ''; if (mk !== letzteMarken) { letzteMarken = mk; markenLegen(spaet ? R!.zahl : -1); }
    S.dolly.visible = !!R && R.phase === 'ende'; if (S.dolly.visible) { const [u, w] = feldOrt('n' + R!.zahl); S.dolly.position.set(RX + u * RB + 0.03, H + 0.002, -(RY - w * RH) - 0.035); }
    const ak = R ? `${R.runde}${R.phase}${R.phase === 'setzen' ? Math.ceil((R.rest - (jetzt - R.t)) / 1000) : ''}` : '-'; if (ak !== letzteAnzeige && abstand.r1 < 16) { letzteAnzeige = ak; anzeige(S.schirm); }
  }
  else loopVol('ka_kugel_lauf', 0);
  if (nah3) {
    const A = KA.a3, bk = (A?.plaetze.map(p => p.i + ':' + p.e + ':' + p.stufe).join() || '') + EIGEN.a3 + modelleDa(); if (bk !== letzteBM) { letzteBM = bk; blattMarken(); }
    if (A !== letztesBlatt) { const k = (a: typeof A) => (a ? a.plaetze.map(p => [p.i, p.e > 0, p.stufe]).join() + JSON.stringify(a.blatt) : ''); if (letztesBlatt === 0 || k(A) !== k(letztesBlatt as typeof A)) blatt(S.blatt); letztesBlatt = A; }
    const s = A?.seite || 'A', fl = A && A.phase === 'wurf' ? 3.4 - (A.rest - (jetzt - A.t)) / 1000 : 99; if (A && A.phase === 'wurf' && runde3 !== A.runde) { runde3 = A.runde; if (l3 > 0) kasinoKlang('muenze_wurf', l3, 1, () => { snd(1700, 0.5, 'sine', 0.05 * l3, 500); snd(2550, 0.4, 'sine', 0.02 * l3, 300); }); } else if (A?.phase !== 'wurf' && A) seiteVor = A.seite;
    const F = 2.3, um = 14 + (s === seiteVor ? 0 : 1), y0 = H + 0.0135; let y = y0, w = s === 'A' ? 0 : PI;
    if (fl >= 0 && fl < F) { const k = fl / F; y = y0 + 0.78 * 4 * k * (1 - k); w = (seiteVor === 'A' ? 0 : PI) + um * PI * k; if (tonT3 !== A!.runde && k > 0.97) { tonT3 = A!.runde; if (l3 > 0) kasinoKlang('muenze_fall', l3, 1, () => { for (let i = 0; i < 6; i++) setTimeout(() => snd(1350 + i * 60, 0.10, 'sine', (0.06 - i * 0.008) * l3, -40), i * (110 - i * 9)); }); } }
    else if (fl >= F && fl < 3.2) { const k = (fl - F) / 0.9, q = (1 - k) * 0.16; S.muenze.position.set(0, y0 + q * 0.12, -0.02); S.muenze.rotation.set(w + Math.sin(fl * 34) * q, 0, Math.cos(fl * 34) * q); return; }
    S.muenze.position.set(0, y, -0.02); S.muenze.rotation.set(w, 0, 0);
  }
}
let tonT3 = -1, letzteBM = '';

// ---------- Blick durchs Terminal (kasinoBlick.ts) ----------
export interface Ziel { mitte: THREE.Vector3; richtung: THREE.Vector3; hoch: number; breit: number; nah: number; fern: number; fov: number }
const Z: Ziel = { mitte: new THREE.Vector3(), richtung: new THREE.Vector3(), hoch: 1, breit: 1, nah: 1, fern: 3, fov: 42 }; let zoom = 0;
export function tischZiel(tab: string, dt: number): Ziel | null {
  if (!S || (tab !== 'ka_r1' && tab !== 'ka_a3')) return null; S.wurzel.updateWorldMatrix(true, false);
  if (tab === 'ka_r1') { const rollt = KA.ro && (KA.ro.phase === 'rollt' || KA.ro.phase === 'ende'); zoom += ((rollt ? 1 : 0) - zoom) * Math.min(1, dt * 2.2); Z.mitte.set(S.roul.position.x - 0.18 - 0.86 * zoom, 0.96, S.roul.position.z + 0.10 * (1 - zoom)); Z.richtung.set(0, 0.60 + 0.22 * zoom, 0.80 - 0.23 * zoom); Object.assign(Z, { hoch: 1.32 - 0.34 * zoom, breit: 2.7 - 1.6 * zoom, nah: 1.15, fern: 2.7, fov: 42 }); }
  else { Z.mitte.set(S.a3.position.x, 0.92, S.a3.position.z + 0.05); Z.richtung.set(0, 0.90, 0.43); Object.assign(Z, { hoch: 1.78, breit: 2.5, nah: 1.5, fern: 3.6, fov: 66 }); }
  Z.mitte.applyMatrix4(S.wurzel.matrixWorld); Z.richtung.normalize().transformDirection(S.wurzel.matrixWorld); return Z;
}
export const RO_ROTE = RO_ROT;
/** für Tests */
export const tischeTest = { S: () => S, kugel, abstand: () => abstand };
