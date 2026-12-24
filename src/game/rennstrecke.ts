import * as THREE from 'three';
import { GLOW, scene } from '../core/engine';
import { world } from './world';
import { setzeBahn } from './keep';
import { mergeGeos } from '../core/geo';
import daten from '../../server/strecken.json';

// =====================================================================================
// Rennstrecken (docs/rennen.md): Daten und die Aufbauten auf den Planeten
//  · server/strecken.json: fest berechnete Strecken (scripts/strecken-bauen.js). Server und alle Spieler lesen dieselbe Datei.
//    ring = Ringparcours der Akademie (Aufbau in akademie.ts), dazu je Planet mit Basis eine Buggystrecke.
//  · Buggystrecken: Tore aus zwei Fachwerkmasten mit Lampen, das erste mit Querträger (Start und Ziel), dazwischen Leitpfosten am Rand der Bahn.
//    Auf der Bahn wachsen keine Bäume und liegen keine Brocken (keep.ts aufBahn, flora.ts).
// =====================================================================================
export interface Strecke { name: string; art: 'ring' | 'boden'; raum: string; n: number; laenge: number; tore?: number[][]; weg?: number[]; gold?: number }      // gold: Zeit für das Goldabzeichen (s)
export const STRECKEN = daten as unknown as Record<string, Strecke>;
export const STRECKEN_IDS = Object.keys(STRECKEN);
/** Halbe Durchfahrt eines Tors (m): so weit neben der Mitte zählt es noch; die Masten stehen knapp außerhalb */
export const TOR_B = 11;
const MAST = TOR_B + 1.6, HOCH = 9.5, PFOSTEN = 9.5;

interface Tor { x: number; y: number; z: number; dx: number; dz: number }
export const BAHN = {
  id: '', g: null as THREE.Group | null, tore: [] as Tor[], masten: [] as { x: number; z: number }[],
  pts: null as THREE.Points | null, col: null as Float32Array | null, weg: [] as [number, number][],
};

/** vor dem Aufbau der Pflanzen (surface.ts): Freihaltestreifen setzen */
export function bahnFreihalten(sektor: string) { setzeBahn(STRECKEN[sektor]?.art === 'boden' ? STRECKEN[sektor].weg! : null, 13); }

type Boden = (x: number, z: number) => number;
const kasten = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
function strebe(a: THREE.Vector3, b: THREE.Vector3, w: number) {
  const len = a.distanceTo(b), g = new THREE.BoxGeometry(w, w, len);
  g.applyMatrix4(new THREE.Matrix4().lookAt(a, b, Math.abs(b.y - a.y) > len * 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g;
}
// Fachwerk mit vier Gurten entlang einer Achse (y: Mast, x: Querträger), Feldlänge f
function fachwerk(len: number, b: number, gurt: number, f: number, achse: 'x' | 'y') {
  const T: THREE.BufferGeometry[] = [], n = Math.round(len / f), h = b / 2;
  const v = (l: number, p: number, q: number) => (achse === 'y' ? new THREE.Vector3(p, l, q) : new THREE.Vector3(l, p, q));
  for (const p of [-h, h]) for (const q of [-h, h]) T.push(strebe(v(0, p, q), v(len, p, q), gurt));
  const ecken = [[-h, -h], [h, -h], [h, h], [-h, h]];
  for (let i = 0; i <= n; i++) for (let k = 0; k < 4; k++) {
    const [p0, q0] = ecken[k], [p1, q1] = ecken[(k + 1) % 4], l = i / n * len;
    T.push(strebe(v(l, p0, q0), v(l, p1, q1), gurt * 0.6));
    if (i < n) { const l2 = (i + 1) / n * len; T.push(i % 2 ? strebe(v(l, p0, q0), v(l2, p1, q1), gurt * 0.5) : strebe(v(l, p1, q1), v(l2, p0, q0), gurt * 0.5)); }
  }
  return T;
}
function tafelTex(zeichnen: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; zeichnen(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Verwitterung auf Schildern: Laufspuren und Staub, damit nichts wie frisch gedruckt aussieht
function alt(g: CanvasRenderingContext2D, w: number, h: number) {
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < w * h / 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '30,26,22' : '150,140,124'},${0.05 + r() * 0.12})`; g.fillRect(r() * w, r() * h, 1 + r() * 7, 1 + r() * 16); }
  const v = g.createLinearGradient(0, h * 0.55, 0, h); v.addColorStop(0, 'rgba(70,58,44,0)'); v.addColorStop(1, 'rgba(70,58,44,.5)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}

/** Aufbauten einer Buggystrecke (surface.ts, nach dem Gelände) */
export function baueBahn(sektor: string, hAt: Boden) {
  const S = STRECKEN[sektor];
  BAHN.id = ''; BAHN.g = null; BAHN.tore = []; BAHN.masten = []; BAHN.pts = null; BAHN.col = null; BAHN.weg = [];
  if (!S || S.art !== 'boden') return;
  const root = new THREE.Group(); root.name = 'Rennstrecke'; scene.add(root); world.extras.push(root);
  BAHN.id = sektor; BAHN.g = root;
  BAHN.tore = S.tore!.map(([x, z, dx, dz]) => ({ x, z, dx, dz, y: hAt(x, z) }));
  for (let i = 0; i < S.weg!.length; i += 2) BAHN.weg.push([S.weg![i], S.weg![i + 1]]);
  const stahl = new THREE.MeshStandardMaterial({ color: 0x83898d, metalness: 0.65, roughness: 0.52 });
  const beton = new THREE.MeshStandardMaterial({ color: 0x77736b, metalness: 0, roughness: 0.95 });
  // Masten: Fundament, Fachwerk, Lampenkopf
  const mast = mergeGeos([...fachwerk(HOCH, 0.8, 0.11, 1.05, 'y'), kasten(1.25, 0.5, 1.25, 0, HOCH + 0.25, 0), kasten(0.5, 1.1, 0.35, 0, 1.6, 0.6)]);
  const fuss = mergeGeos([kasten(2.1, 1.6, 2.1, 0, -0.35, 0)]);
  const N = BAHN.tore.length, im = new THREE.InstancedMesh(mast, stahl, N * 2), if_ = new THREE.InstancedMesh(fuss, beton, N * 2);
  // Tafel am Mast: Schraffur, die zur Durchfahrt weist
  const schraff = tafelTex((g, w, h) => {
    g.fillStyle = '#c9a227'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1c1e';
    for (let i = -4; i < 12; i++) { g.beginPath(); const y = i * h / 6; g.moveTo(0, y); g.lineTo(w, y + w * 0.9); g.lineTo(w, y + w * 0.9 + h / 12); g.lineTo(0, y + h / 12); g.closePath(); g.fill(); }
    alt(g, w, h);
  }, 128, 512);
  const tafel = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, 4.4, 0.08), new THREE.MeshStandardMaterial({ map: schraff, metalness: 0.1, roughness: 0.7 }), N * 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), eins = new THREE.Vector3(1, 1, 1), hoch = new THREE.Vector3(0, 1, 0), lp: number[] = [];
  BAHN.tore.forEach((t, i) => {
    const yaw = Math.atan2(-t.dx, -t.dz), rx = -t.dz, rz = t.dx; q.setFromAxisAngle(hoch, yaw);      // rx/rz: rechts der Fahrtrichtung; Modell schaut nach −z
    for (const s of [-1, 1]) {
      const k = i * 2 + (s > 0 ? 1 : 0), x = t.x + rx * MAST * s, z = t.z + rz * MAST * s, y = hAt(x, z);
      m4.compose(p.set(x, y, z), q, eins); im.setMatrixAt(k, m4); if_.setMatrixAt(k, m4);
      // Tafel zur Anfahrt hin (entgegen der Fahrtrichtung), links gespiegelt
      const qt = s < 0 ? q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(hoch, Math.PI)) : q;
      m4.compose(p.set(x - t.dx * 0.62, y + 4.6, z - t.dz * 0.62), qt, eins); tafel.setMatrixAt(k, m4);
      lp.push(x - t.dx * 0.5, y + HOCH + 0.3, z - t.dz * 0.5, x - rx * s * 0.75, y + 2.4, z - rz * s * 0.75);      // Lampe oben und Randlicht innen
      BAHN.masten.push({ x, z });
    }
  });
  for (const o of [im, if_, tafel]) { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); o.castShadow = o.receiveShadow = true; root.add(o); }
  // Start und Ziel: Querträger mit Schild
  {
    const t = BAHN.tore[0], g = new THREE.Group(), y0 = Math.max(...BAHN.masten.slice(0, 2).map(m => hAt(m.x, m.z)));
    g.position.set(t.x, y0, t.z); g.rotation.y = Math.atan2(-t.dx, -t.dz);
    const traeger = new THREE.Mesh(mergeGeos(fachwerk(MAST * 2, 0.8, 0.11, 1.05, 'x').map(k => k.translate(-MAST, HOCH - 0.5, 0))), stahl); traeger.castShadow = true; g.add(traeger);
    const schild = tafelTex((c, w, h) => {
      c.fillStyle = '#20262b'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9cdd0'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `700 ${h * 0.5}px "Saira Condensed", Rajdhani, sans-serif`; c.fillText(S.name.toUpperCase(), w / 2, h * 0.36);
      c.font = `600 ${h * 0.22}px "Saira Condensed", Rajdhani, sans-serif`; c.fillStyle = '#c9a227'; c.fillText('START UND ZIEL', w / 2, h * 0.78);
      const f = h / 6; for (const x0 of [0, w - f * 4]) for (let a = 0; a < 4; a++) for (let b = 0; b < 6; b++) { c.fillStyle = (a + b) % 2 ? '#d8d8d4' : '#17191b'; c.fillRect(x0 + a * f, b * f, f, f); }
      alt(c, w, h);
    }, 1024, 160);
    const bm = new THREE.MeshStandardMaterial({ map: schild, metalness: 0.1, roughness: 0.7, emissive: 0xffffff, emissiveMap: schild, emissiveIntensity: 0.12 }), kante = new THREE.MeshStandardMaterial({ color: 0x3a3f44, metalness: 0.5, roughness: 0.6 });
    const brett = new THREE.Mesh(new THREE.BoxGeometry(12.8, 2, 0.16), [kante, kante, kante, kante, bm, bm]); brett.position.set(0, HOCH - 0.5, 0.62); brett.castShadow = true; g.add(brett);
    root.add(g);
  }
  // Leitpfosten an beiden Rändern der Bahn (nicht an den Toren)
  {
    const kopf = mergeGeos([kasten(0.16, 1.1, 0.1, 0, 0.45, 0)]), refl = mergeGeos([kasten(0.17, 0.2, 0.11, 0, 0.86, 0)]), M: THREE.Matrix4[] = [], W = BAHN.weg, n = W.length;
    for (let i = 0; i < n; i++) {
      const a = W[(i + n - 1) % n], b = W[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
      if (BAHN.tore.some(t => Math.hypot(t.x - W[i][0], t.z - W[i][1]) < 16)) continue;
      for (const s of [-1, 1]) { const x = W[i][0] - dz * PFOSTEN * s, z = W[i][1] + dx * PFOSTEN * s; M.push(new THREE.Matrix4().compose(new THREE.Vector3(x, hAt(x, z), z), new THREE.Quaternion().setFromAxisAngle(hoch, Math.atan2(-dx, -dz)), eins)); }
    }
    const a = new THREE.InstancedMesh(kopf, new THREE.MeshStandardMaterial({ color: 0xc8c6bf, metalness: 0, roughness: 0.8 }), M.length);
    const b = new THREE.InstancedMesh(refl, new THREE.MeshStandardMaterial({ color: 0xd06a20, metalness: 0.1, roughness: 0.4, emissive: 0xd06a20, emissiveIntensity: 0.35 }), M.length);
    M.forEach((m, i) => { a.setMatrixAt(i, m); b.setMatrixAt(i, m); });
    for (const o of [a, b]) { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); root.add(o); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  BAHN.col = new Float32Array(lp.length); geo.setAttribute('color', new THREE.BufferAttribute(BAHN.col, 3));
  BAHN.pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.5, map: GLOW, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true })); BAHN.pts.frustumCulled = false; root.add(BAHN.pts);
  bahnLichter(-1, 0);
}

/** Lampen der Tore: das nächste blinkt grün, das übernächste gelb, ohne Rennen (next < 0) glimmen alle, der Start grün */
export function bahnLichter(next: number, t: number) {
  const N = BAHN.tore.length, c = BAHN.col; if (!c || !BAHN.pts) return;
  for (let i = 0; i < N; i++) {
    let f: [number, number, number];
    if (next < 0) f = i ? [0.32, 0.2, 0.07] : Math.sin(t * 4) > 0 ? [0.6, 0.9, 0.6] : [0.2, 0.3, 0.2];
    else if (i === next % N) f = Math.sin(t * 9) > 0 ? [0.55, 1, 0.65] : [0.14, 0.3, 0.16];
    else if (i === (next + 1) % N && next < N) f = [0.9, 0.62, 0.25];
    else f = [0.1, 0.07, 0.03];
    for (let k = 0; k < 4; k++) c.set(f, (i * 4 + k) * 3);
  }
  (BAHN.pts.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
}
