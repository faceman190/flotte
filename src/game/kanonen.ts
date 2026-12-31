import * as THREE from 'three';
import { scene, camera, compileFor } from '../core/engine';
import { rand } from '../core/util';
import { sparks, welle } from './fx';
import { ngSpawn, ngLaden } from './ngfx';
import { blende, splitter } from './strahl';
import type { BoltStyle } from './bolts';
import { seglerMuendung, seglerEinschlag, seglerNetze } from './segler';

// Bordkanonen, zweite Runde (seit 2026-12-24, docs/strahlen.md): Mündungsfeuer, Einschläge je nach Material, Licht und Rückstoß der Kamera.
// Wie ein Geschoss aussieht und wie stark es wirkt, steht in bolts.ts (BOLTS). Alles, was am Schiff oder Ziel entsteht, fliegt mit ihm mit (v).

export interface V3 { x: number; y: number; z: number }
const NULL: V3 = { x: 0, y: 0, z: 0 };
const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), WEISS = new THREE.Color(1, 0.95, 0.88), GLUT = new THREE.Color(1, 0.5, 0.16);      // GLUT: glühendes Metall, so sieht jeder Einschlag gleich heiß aus, egal welche Farbe der Schuss hatte
/** Farbe des Saums, um w aufgehellt */
const ton = (st: BoltStyle, w: number) => _c.set(st.halo).lerp(WEISS, w);
const nahe = (p: V3, d: number) => (p.x - camera.position.x) ** 2 + (p.y - camera.position.y) ** 2 + (p.z - camera.position.z) ** 2 < d * d;

// ---------- Blitze: weicher Kern mit ungleichen Zacken (Blendpunkt aus strahl.ts) ----------
interface Blitz { m: THREE.Mesh; u: Record<string, { value: any }>; t: number; l: number; s: number; k: number; vx: number; vy: number; vz: number }
const BZ: Blitz[] = []; let bzi = 0;
let lMund: THREE.PointLight, lEin: THREE.PointLight, mundK = 0, einK = 0;
function bauen() {
  for (let i = 0; i < 22; i++) { const b = blende(new THREE.Color(1, 1, 1)); BZ.push({ ...b, t: 1, l: 0, s: 1, k: 1, vx: 0, vy: 0, vz: 0 }); }
  lMund = new THREE.PointLight(0xffa040, 0, 20, 2); lEin = new THREE.PointLight(0xffa040, 0, 40, 2); lMund.visible = lEin.visible = false; scene.add(lMund, lEin);
}
export function blitz(p: V3, farbe: THREE.Color, groesse: number, dauer: number, v: V3 = NULL, k = 1) {
  if (!BZ.length) bauen(); const b = BZ[bzi = (bzi + 1) % BZ.length];
  b.m.position.set(p.x, p.y, p.z); (b.u.uFarbe.value as THREE.Color).copy(farbe); b.u.uSaat.value = Math.random() * 30;
  b.t = 0; b.l = dauer; b.s = groesse; b.k = k; b.vx = v.x; b.vy = v.y; b.vz = v.z;
}

// ---------- Mündungsfeuer ----------
/** Schuss an der Mündung p in Richtung d. v: Fahrt des Schützen, eigen: eigenes Schiff (beleuchtet den Rumpf und stößt die Kamera zurück) */
export function muendung(p: V3, d: V3, st: BoltStyle, v: V3 = NULL, eigen = false) {
  const cp = eigen && drin, M = st.muzzle * (cp ? 0.4 : 1); if (!M || !nahe(p, 1600)) return;      // cp: Blick aus dem Cockpit, die Rohre sitzen oft neben der Haube, das Feuer darf die Sicht nicht nehmen
  if (st.segler) seglerMuendung(p, d, v, cp); else {
  const col = '#' + ton(st, 0.35).getHexString(), axis = _n.set(d.x, d.y, d.z), bew = { vx: v.x, vy: v.y, vz: v.z, drag: 0 };
  // Flamme entlang des Rohrs, Stern von vorn, heller Kern
  ngSpawn('mflame', p.x, p.y, p.z, { ...bew, s0: 0.3 * M, s1: 0.4 * M, asp: rand(3, 4.2), life: 0.08, col, hell: 2.8, fin: 0, fout: 0.7, axis });
  ngSpawn('mfront', p.x + d.x * 0.15 * M, p.y + d.y * 0.15 * M, p.z + d.z * 0.15 * M, { ...bew, s0: 0.42 * M, s1: 0.62 * M, life: 0.06, col, hell: 1.5, fin: 0, fout: 0.7, vrot: 0 });
  blitz({ x: p.x + d.x * 0.1 * M, y: p.y + d.y * 0.1 * M, z: p.z + d.z * 0.1 * M }, ton(st, 0.2), 0.42 * M, 0.06, v, 0.5);
  if (!cp && nahe(p, 250)) {
    sparks(p.x, p.y, p.z, d.x, d.y, d.z, col, 2, 90, 0.16, 0.35, 0.02, v);
    if (Math.random() < 0.3) ngSpawn('msmoke', p.x + d.x * 0.3 * M, p.y + d.y * 0.3 * M, p.z + d.z * 0.3 * M,
      { vx: v.x + d.x * 7, vy: v.y + d.y * 7, vz: v.z + d.z * 7, drag: 0.4, s0: 0.2 * M, s1: 0.95 * M, life: rand(0.35, 0.6), col: '#a9a6a4', a: 0.16, fin: 0.1, fout: 0.7 });
  }
  }
  if (!eigen) return;
  if (!BZ.length) bauen();
  mundK = 1; lMund.color.copy(ton(st, 0.15)); lMund.userData.I = 5.5 * M; lMund.distance = 7 * M; lMund.userData.v = v; lMund.position.set(p.x + d.x * 0.6 * M, p.y + d.y * 0.6 * M, p.z + d.z * 0.6 * M);
  STOSS.k = Math.min(1.6, STOSS.k + 0.55 * Math.min(1.5, 0.5 + 0.4 * st.impact));
}
/** Rückstoß der Kamera, 0 … 1,6; main.ts und cockpit.ts schieben die Kamera damit gerade zurück (nie gedreht: Das Zielen bleibt ruhig) */
export const STOSS = { k: 0 };
/** Schildwelle aus dem Cockpit gesehen schwächer, sonst verdeckt sie die Sicht */
export const schildKraft = () => drin ? 0.3 : 1;

// ---------- Einschläge ----------
export type Stoff = 'metall' | 'ferrox' | 'metal' | 'ice' | 'crystal' | 'boden';
const STAUB: Record<string, string> = { metal: '#8d8078', ice: '#cfe2ee', crystal: '#9a7fb8', boden: '#8f8474' };
/** Einschlag bei p, n: Flächenrichtung, v: Fahrt des Ziels, k: Größe, eigen: mit Licht */
export function einschlag(stoff: Stoff, p: V3, n: V3, st: BoltStyle, v: V3 = NULL, k = 1, eigen = false) {
  if (!nahe(p, 1800)) return;
  const im = st.impact, g = k * (0.75 + 0.25 * im), fels = stoff in STAUB, nah = nahe(p, 500);
  _p.set(p.x, p.y, p.z); _n.set(n.x, n.y, n.z);
  const vor = { x: p.x + n.x * 0.3, y: p.y + n.y * 0.3, z: p.z + n.z * 0.3 };
  if (st.segler) seglerEinschlag(p, n, v, g, fels); else blitz(vor, ton(st, 0.1).lerp(GLUT, 0.5), (fels ? 2.4 : 2.9) * g, 0.1 + 0.02 * im, v, 0.62);
  if (eigen && !(drin && nahe(p, 60))) {
    if (!BZ.length) bauen();
    einK = 1; lEin.color.copy(ton(st, 0.1).lerp(GLUT, st.segler ? 0 : 0.4)); lEin.userData.I = 60 * g; lEin.distance = 26 * g; lEin.userData.v = v; lEin.position.set(p.x + n.x * 2.2 * g, p.y + n.y * 2.2 * g, p.z + n.z * 2.2 * g);
  }
  if (!st.segler) {
  // schnelle helle Funken vom Ziel weg, dazu langsame Glut
  sparks(p.x, p.y, p.z, n.x, n.y, n.z, '#ffe0b0', Math.round((fels ? 3 : 7) * im), 95 + 20 * im, 0.28, 0.8, 0.02, v);
  sparks(p.x, p.y, p.z, n.x, n.y, n.z, '#ff8a34', Math.round((fels ? 3 : 5) * im), 34, 0.8, 1, 0.028, v);
  }
  if (stoff === 'ferrox') sparks(p.x, p.y, p.z, n.x, n.y, n.z, '#c98cff', 3, 60, 0.45, 1, 0.025, v);
  if (!nah) return;
  for (let i = Math.round(rand(0.4, fels ? 3 : 1.6) * Math.sqrt(im)); i > 0; i--) splitter(_p, _n, rand(0.8, fels ? 2.4 : 1.3), fels ? 0.35 : 0, v);
  if (fels) for (let i = 0; i < 2; i++) {
    const w = rand(3, 9);
    ngSpawn('dust', p.x + n.x * 0.6, p.y + n.y * 0.6, p.z + n.z * 0.6, { vx: v.x + n.x * w + rand(-3, 3), vy: v.y + n.y * w + rand(-3, 3), vz: v.z + n.z * w + rand(-3, 3), drag: 1.4, s0: 1 * g, s1: rand(3.5, 6) * g, life: rand(0.8, 1.6), a: 0.42, col: STAUB[stoff], heat: i ? 0 : 0.35, fin: 0.05, fout: 0.75 });
  } else ngSpawn('dust', p.x + n.x * 0.4, p.y + n.y * 0.4, p.z + n.z * 0.4, { vx: v.x + n.x * 4, vy: v.y + n.y * 4, vz: v.z + n.z * 4, drag: 0.5, s0: 0.7 * g, s1: 2.8 * g, life: rand(0.4, 0.7), a: 0.3, col: '#4c4d53', heat: 0.8, fin: 0.05, fout: 0.75 });
}

/** kurzes Licht einer Explosion (Schwarmrakete); teilt sich die Lampe mit den Einschlägen */
export function trefferLicht(p: V3, farbe: number, stark: number, weit: number, v: V3 = NULL) {
  if (!BZ.length) bauen(); einK = 1; lEin.color.setHex(farbe); lEin.userData.I = stark; lEin.distance = weit; lEin.userData.v = v; lEin.position.set(p.x, p.y, p.z);
}

const _ray = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3();
/** Einschlagpunkt genau auf dem Modell (getroffen wird mit Kugeln). false: Die Bahn geht am Netz vorbei, to und n bleiben */
export function netzTreffer(m: THREE.Object3D, b: { px: number; py: number; pz: number; vx: number; vy: number; vz: number }, weite: number, to: THREE.Vector3, n: THREE.Vector3): boolean {
  _d.set(b.vx, b.vy, b.vz).normalize(); _ray.set(_o.set(b.px, b.py, b.pz), _d); _ray.far = weite; _ray.camera = camera;
  const h = _ray.intersectObject(m, true).find(q => q.face && (q.object as any).visible && (q.object as any).material?.isMeshStandardMaterial); if (!h) return false;
  to.copy(h.point); n.copy(h.face!.normal).transformDirection(h.object.matrixWorld); if (n.dot(_d) > 0) n.negate(); return true;
}

// Eigener Rumpf und Ferrox-Jäger: Die Modelle sind für einen genauen Strahltest zu groß (11 ms je Treffer). Je Modell werden einmal rund 3 000 Punkte
// der Hülle mit ihrer Flächenrichtung gemerkt (Modellmaß), der Einschlag sitzt am ersten Punkt nahe der Bahn, sonst am nächstgelegenen.
const PUNKTE = new Map<THREE.Object3D | string, Float32Array>(), _m = new THREE.Matrix4(), _i = new THREE.Matrix4(), _q = new THREE.Vector3();
function huelle(g: THREE.Object3D, name: THREE.Object3D | string): Float32Array {
  let a = PUNKTE.get(name); if (a) return a;
  g.updateMatrixWorld(true); _i.copy(g.matrixWorld).invert(); const ms: THREE.Mesh[] = []; let n = 0;
  g.traverseVisible((o: any) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.attributes.normal && [o.material].flat()[0]?.isMeshStandardMaterial) { ms.push(o); n += o.geometry.attributes.position.count; } });
  const l: number[] = [], s = Math.max(1, Math.floor(n / 3000)); let k = 0;
  for (const o of ms) {
    const q = o.geometry.attributes.position as THREE.BufferAttribute, w = o.geometry.attributes.normal as THREE.BufferAttribute; _m.multiplyMatrices(_i, o.matrixWorld);
    for (; k < q.count; k += s) { _o.fromBufferAttribute(q, k).applyMatrix4(_m); _q.fromBufferAttribute(w, k).transformDirection(_m); l.push(_o.x, _o.y, _o.z, _q.x, _q.y, _q.z); } k -= q.count;
  }
  a = new Float32Array(l); if (l.length) { if (PUNKTE.size > 12) PUNKTE.clear(); PUNKTE.set(name, a); } return a;
}
/** Einschlagpunkt am Modell g auf der Bahn von b, ohne Strahltest. name: gleicher Name = gleiches Modell. Findet immer einen Punkt */
export function rumpfTreffer(g: THREE.Object3D, b: { px: number; py: number; pz: number; vx: number; vy: number; vz: number }, to: THREE.Vector3, n: THREE.Vector3, name: THREE.Object3D | string = g) {
  const a = huelle(g, name), m = g.matrixWorld, sk = Math.max(0.01, m.getMaxScaleOnAxis()), nah = 0.45 / sk;
  _i.copy(m).invert(); _o.set(b.px, b.py, b.pz).applyMatrix4(_i); _d.set(b.vx, b.vy, b.vz).transformDirection(_i);
  let best = 1e9; to.set(0, 0, 0); n.copy(_d).negate();
  for (let i = 0; i < a.length; i += 6) {
    const x = a[i] - _o.x, y = a[i + 1] - _o.y, z = a[i + 2] - _o.z, t = x * _d.x + y * _d.y + z * _d.z, w = Math.sqrt(Math.max(0, x * x + y * y + z * z - t * t)), k = t + Math.max(0, w - nah) * 12;
    if (k < best) { best = k; to.set(a[i], a[i + 1], a[i + 2]); n.set(a[i + 3], a[i + 4], a[i + 5]); }
  }
  if (n.dot(_d) > 0) n.negate(); n.addScaledVector(_d, -0.35).normalize().transformDirection(m); to.applyMatrix4(m);
}

/** Shader und Bilder vorab, damit der erste Schuss nicht ruckelt */
let warm = false, drin = false;
export function kanonenWarm() {
  for (const k of ['mflame', 'mfront', 'msmoke', 'dust'] as const) ngLaden(k);
  if (warm) return; warm = true; if (!BZ.length) bauen();
  const g = new THREE.Group(); g.add(new THREE.Mesh(BZ[0].m.geometry, BZ[0].m.material)); const w = new THREE.Mesh(welle.geometry, welle.material); g.add(w); for (const m of seglerNetze()) g.add(new THREE.Mesh(m.geometry, m.material)); compileFor(g, scene);
}
/** jedes Bild (main.ts). innen: Kamera im Schiff oder Cockpit, dann kein Licht an der Mündung (es schiene durch die Wände) */
export function kanonenTakt(dt: number, innen: boolean) {
  drin = innen; STOSS.k *= Math.exp(-dt * 13); if (STOSS.k < 0.002) STOSS.k = 0;
  if (!BZ.length) return;
  for (const b of BZ) {
    if (b.l <= 0) continue; const x = 1 - b.t / b.l; b.t += dt;
    b.m.visible = x > 0; if (x <= 0) { b.l = 0; continue; }
    b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; b.m.scale.setScalar(b.s * (1.12 - 0.3 * x)); b.u.uK.value = b.k * x * x;
  }
  const licht = (l: THREE.PointLight, k: number, an: boolean, ab: number) => {
    l.visible = an && k > 0; if (!l.visible) return an ? k : 0;
    l.intensity = l.userData.I * k; const v = l.userData.v as V3; l.position.x += v.x * dt; l.position.y += v.y * dt; l.position.z += v.z * dt; k *= Math.exp(-dt * ab); return k < 0.03 ? 0 : k;
  };
  mundK = licht(lMund, mundK, !innen, 26); einK = licht(lEin, einK, true, 14);
}
