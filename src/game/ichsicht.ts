import * as THREE from 'three';
import { bodyPass } from '../core/engine';
import { HW } from '../data/handwaffen';
import { ICH_WAFFEN, type HandLage, type HandSchritt, type IchWaffe } from '../data/ichwaffen';
import { ICH_GRIFFE } from '../data/ichgriffe';
import { GRIFFE } from '../data/griffe';
import { hwLadeSchritte, hwSchrittTon } from './hwTon';
import { NAHBILD } from './schussfx';
import { zielLage, zielBild, zielPlan, zielOffen } from './zielblick';
// @ts-ignore – reines JavaScript, ohne Typen
import { solveArm } from './manny/WeaponLayer.js';

// =====================================================================================
// Eigene Ich-Sicht für Waffe und Arme (seit 30.12.2026, docs/ichsicht.md). Bis dahin hielt die Figur die Waffe in der Ich-Sicht so wie in der
// Außensicht: klein am Bildrand, mit den Bewegungen eines fremden Gewehrs. Jetzt gilt für Waffen aus ICH_WAFFEN:
//  1. Die Waffe bekommt ihren Platz vor der Kamera: Haltung, Zielen, Sprint, dazu Federn für Rückstoß, Umsehen, Schritte, Landung.
//  2. Beide Arme der Figur greifen danach: rechts in den berechneten Griff (data/griffe.ts), links in die Lagen aus data/ichwaffen.ts.
//     Kleidung und Handschuhe sind die getragenen; die Schultern rücken unsichtbar mit, wo der Arm nicht reicht.
//  3. Nachladen und Ansehen sind Bewegungen aus Schritten: Waffe, linke Hand, Magazin und Spannhebel in einer Zeit.
// Nur das eigene Bild: Mitspieler und Außensicht zeigen weiter die Bewegungen der Figur.
// =====================================================================================
type V3 = [number, number, number];
const RAD = Math.PI / 180, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), weich = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
export const ICH = { on: true, aktiv: false, id: '', schau: -1, leer: false, test: null as null | { laden?: number; schau?: number; nach?: number; ruhig?: boolean; hand?: string; rechts?: string } };      // schau: Zeit im Ansehen (s), −1 = nicht

// ---------- Federn ----------
/** gedämpfte Feder: f Schwingungen je Sekunde, d Dämpfung (1 = ohne Überschwingen) */
class Feder {
  x = 0; v = 0; constructor(public f: number, public d: number) {}
  schritt(ziel: number, dt: number) { const w = this.f * 2 * Math.PI; for (let r = dt; r > 1e-6; r -= 1 / 240) { const h = Math.min(r, 1 / 240); this.v += (w * w * (ziel - this.x) - 2 * this.d * w * this.v) * h; this.x += this.v * h; } return this.x; }
  aus() { this.x = this.v = 0; }
}
const F = {
  zieh: [new Feder(3.4, 0.62), new Feder(3.4, 0.62)], dreh: [new Feder(2.6, 0.55), new Feder(2.6, 0.55), new Feder(2.4, 0.6)],      // Umsehen: Versatz x y, Drehung nick gier roll
  stoss: [new Feder(4.2, 0.5), new Feder(4.2, 0.5), new Feder(4.3, 0.66)], kipp: [new Feder(4.1, 0.46), new Feder(3.9, 0.45), new Feder(4.3, 0.4)],      // Rückstoß und Stöße aus Bewegungen
  schulter: new Feder(1.7, 0.9), fall: new Feder(2.6, 0.45), kopf: [new Feder(6, 0.5), new Feder(5, 0.45)],
};
const alle = [...F.zieh, ...F.dreh, ...F.stoss, ...F.kipp, F.schulter, F.fall, ...F.kopf];

// ---------- Stand ----------
const T = { dt: 0.016, tempo: 0, sprint: 0, vy: 0, luft: false, shots: -1, laden: -1, lade0: -1, schau0: -1, weg: 0, zeit: 0, yaw: 0, pitch: 0, neu: true, lauf: 0, gang: 0, zieh: 1, ziel: 0, reihe: 0, reiheT: 9, nach: 99, nach0: -1 };
/** je Bild vor der Haltung (mannyAvatar.ts): Zeit, Tempo, Schusszähler, Nachladen 0..1 oder −1 */
export function ichTakt(dt: number, tempo: number, sprint: boolean, vy: number, luft: boolean, shots: number, laden: number) {
  T.dt = dt; T.tempo += (tempo - T.tempo) * Math.min(1, dt * 9); T.sprint = sprint && tempo > 3.5 && !luft ? 1 : 0; T.zeit += dt; T.weg += tempo * dt;
  if (T.luft && !luft) F.fall.v -= clamp(-T.vy, 0, 9) * 0.055; if (!T.luft && luft && vy > 1) F.fall.v -= 0.10; T.luft = luft; if (luft) T.vy = vy;
  T.laden = laden; T.reiheT += dt; T.nach += dt;
  if (T.shots >= 0 && shots > T.shots) schuss(); T.shots = shots;
}
const zufall = (a: number) => (Math.random() * 2 - 1) * a;
let W: IchWaffe | null = null;
function schuss() {
  ICH.schau = -1; if (!W || !ICH.aktiv) return; const r = W.rueck, wert = HW[ICH.id]?.wert?.rueck ?? 1, z = T.ziel, h = (1 - 0.62 * z) * wert;
  T.nach = 0; T.nach0 = -1; T.reihe = T.reiheT < 0.25 ? Math.min(8, T.reihe + 1) : 0; T.reiheT = 0; const an = 1 + (T.reihe ? 0 : 0.35);      // der erste Schuss trifft unvorbereitet, danach hält der Schütze dagegen
  F.stoss[2].v += r.zurueck * (1 - 0.45 * z) * wert * an * (0.92 + Math.random() * 0.16); F.stoss[1].v += r.heben * h; F.stoss[0].v += zufall(0.03) * h;
  F.kipp[0].v += r.hoch * h * an * (0.85 + Math.random() * 0.3); F.kipp[1].v += zufall(r.seite) * h - r.seite * 0.25 * h; F.kipp[2].v += (Math.random() < 0.72 ? -1 : 1) * r.roll * (0.6 + Math.random() * 0.4) * h;
  F.schulter.v += 0.075 * h; F.kopf[1].v += zufall(9) * wert * (1 - 0.4 * z);
}
/** für das eigene Bild geeignet? id: Kennung der Waffe (ka68, ka68_g …) */
export const ichKann = (id: string | null): boolean => ICH.on && !!id && !!HW[id] && !!ICH_WAFFEN[HW[id].modell];
/** Waffe ansehen (Taste F); false: geht gerade nicht. Schießen, Zielen, Nachladen und Sprinten brechen ab. */
export function ichAnsehen(): boolean { if (!ICH.aktiv || !W || T.laden >= 0 || T.ziel > 0.05 || (W.nach && T.nach < W.nach.dauer)) return false; ICH.schau = ICH.schau >= 0 ? -1 : 0; T.schau0 = -1; return true; }
/** Zeiten der Ladeklänge, passend zur Bewegung der Hand; null: wie in der Klangtabelle */
export const ichKlang = (id: string): number[] | null => (ICH.aktiv && ICH.id === id && W ? W.klang : null);

/** Stelle im Ladeclip des Modells (0..1, −1: keiner), vor driveLyraGun: Bewegung.clip gibt einen eigenen Takt vor */
export function ichClip(L: { fire: THREE.AnimationAction | null }, laden: number): number {
  if (!ICH.aktiv || !W) return laden; const p = ICH.test;
  if (p?.nach !== undefined && W.nach && L.fire) { const a = L.fire; if (!a.isRunning() && !a.paused) a.reset().play(); a.enabled = true; a.paused = true; a.time = Math.min(p.nach * W.nach.dauer, a.getClip().duration - 0.001); probe = true; } else if (probe) { probe = false; L.fire?.stop(); }
  const r = p?.laden ?? laden, s = p?.schau ?? (ICH.schau >= 0 ? ICH.schau / W.ansehen.dauer : -1), k = r >= 0 ? W.laden.clip : s >= 0 ? W.ansehen.clip : undefined, t = r >= 0 ? r : s;
  if (!k) return r; let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const [a, x] = k[i], [b, y] = k[i + 1], v = x + (y - x) * clamp((t - a) / Math.max(1e-6, b - a), 0, 1); return r < 0 && v <= 0 ? -1 : v;
}
let probe = false;

// ---------- Schritte ----------
/** weiche Kurve durch die Schritte (kubisch, ohne über ruhende Stellen hinauszuschießen) */
function kurve(k: number[][], t: number, out: number[]) {
  const n = k[0].length - 1; let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1] || a, p = k[i - 1] || a, c = k[i + 2] || b, h = Math.max(1e-6, b[0] - a[0]), u = clamp((t - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  for (let j = 1; j <= n; j++) {
    const s0 = (a[j] - p[j]) / Math.max(1e-6, a[0] - p[0]), s1 = (b[j] - a[j]) / h, s2 = (c[j] - b[j]) / Math.max(1e-6, c[0] - b[0]);
    const m = (x: number, y: number) => (x * y <= 0 ? 0 : 2 * x * y / (x + y)), ma = i ? m(s0, s1) : 0, mb = c !== b ? m(s1, s2) : 0;
    out[j - 1] = (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * h * ma + (3 * u2 - 2 * u3) * b[j] + (u3 - u2) * h * mb;
  }
  return out;
}

// ---------- Rechnen ----------
const EINS = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _n = new THREE.Matrix4();
const BASIS = new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1);      // Raum der Waffe → Kameraraum
const wCam = new THREE.Matrix4(), mWelt = new THREE.Matrix4(), mMag = new THREE.Matrix4(), mHeb = new THREE.Matrix4(), lage = new THREE.Vector3(), MUZ = { p: new THREE.Vector3(), t: -1 };
const _a6 = [0, 0, 0, 0, 0, 0], _b6 = [0, 0, 0, 0, 0, 0], _k2 = [0, 0];
const drehung = (nick: number, gier: number, roll: number, out: THREE.Quaternion) => out.setFromEuler(_e.set(nick * RAD, gier * RAD, roll * RAD, 'YXZ'));
/** Handlage → Ort und Drehung des Handgelenks im Bezugsraum. Finger entlang +x der linken Hand, Handfläche +y; bei = Mitte der Handfläche */
const HANDFLAECHE = new THREE.Vector3(0.072, 0.020, 0);
export function handMatrix(L: HandLage, out: THREE.Matrix4): THREE.Matrix4 {
  const x = _v.fromArray(L.finger).normalize(), y = _w.fromArray(L.flaeche); y.addScaledVector(x, -y.dot(x)).normalize(); const z = _p.crossVectors(x, y), s = L.rechts ? -1 : 1;      // rechte Hand: Finger entlang −x, Handfläche −y
  out.makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), z); const o = _p.set(HANDFLAECHE.x * s, HANDFLAECHE.y * s, 0).applyMatrix4(out); return out.setPosition(L.bei[0] - o.x, L.bei[1] - o.y, L.bei[2] - o.z);
}
interface Griffe { [lage: string]: { m: THREE.Matrix4; a: number[]; d?: number[] } }
let griffe: Griffe = {}, griffKey = '';
const OFFEN = [0.1, -0.1, 0.1, 0.1, 0, 0.35, 0.45, 0.25, 0, 0.42, 0.5, 0.3, 0, 0.48, 0.55, 0.3, 0, 0.5, 0.6, 0.3, 0];      // lockere Hand auf dem Weg
/** Griffe der linken Hand für diese Waffe und Haut (0 bloß, 1 Handschuh) */
function griffeFuer(id: string, w: IchWaffe, haut: number) {
  const key = id + haut; if (key === griffKey) return griffe; griffKey = key; griffe = {};
  const G = ICH_GRIFFE[HW[id].modell] || ICH_GRIFFE[HW[id].modell.replace(/L$/, '')] || {}, eigen = HW[id].griffe ?? id, m = magArt(id);
  // Vordergriff, Werfer oder Zweibein unter dem Lauf: dafür gibt es schon gerechnete Griffe (data/griffe.ts). Trommel und Kurzmagazin: eigene Lage, wenn es sie gibt.
  for (const nn in w.lagen) { const n = w.lagen[nn].gleich ?? nn, d = n === 'vorn' && eigen !== w.grund && !w.auch?.includes(eigen) ? G['vorn_' + eigen]?.[haut] ?? GRIFFE[eigen]?.[haut]?.[0] : ((n === 'mag' && G['mag_' + m]) || (n === 'griff' && G['griff_' + eigen]) || G[n])?.[haut]; griffe[nn] = d ? { m: new THREE.Matrix4().compose(_p.fromArray(d, 0), _q.fromArray(d, 3).normalize(), EINS), a: n === 'griff' ? [...d.slice(7, 11), ...d.slice(27, 31), ...d.slice(15, 27), d[31] || 0] : [...d.slice(7, 27), d.length === 28 ? d[27] : 0], d } : { m: handMatrix((n === 'mag' && w.lagen['mag_' + m]) || w.lagen[n], new THREE.Matrix4()), a: OFFEN }; }
  return griffe;
}
/** Art des Magazins an dieser Ausführung: '' normal (oder ohne eigene Handlage), sonst kurz, lang oder trommel */
export const magArt = (id: string) => { const { ohne, modell } = HW[id], L = ICH_WAFFEN[modell]?.lagen; return !L || ohne.indexOf('magazin') < 0 ? '' : ['kurz', 'lang', 'trommel'].find(k => L['mag_' + k] && ohne.indexOf(k === 'trommel' ? k : 'magazin_' + k) < 0) ?? ''; };
/** Griffe neu lesen (Prüfskripte) */
export const ichNeu = () => { griffKey = ''; ablegen(); };
/** Waffe weggesteckt, auch mitten in einer Bewegung: alle Teile zurück an ihren Platz */
const ablegen = () => { if (teile) for (const q of teile.warm) { setze(q, null); q.o.visible = HW[teile.id].ohne.indexOf(q.o.name) < 0; } teile = null; };

// Magazin und Spannhebel des Modells: Lage im Raum der Waffe
interface Teil { o: THREE.Object3D; ruhe: THREE.Matrix4; vor: THREE.Matrix4; inv: THREE.Matrix4 }
interface Teile { g: THREE.Object3D; id: string; alle: Map<string, Teil>; mag: Teil | null; heb: Teil[]; warm: Set<Teil> }
let teile: Teile | null = null; const ruhend = new WeakMap<THREE.Object3D, Map<string, Teil>>();      // Ruhelage aller Teile, einmal je Modell gelesen
const MAGAZINE = ['magazin', 'magazin_lang', 'magazin_kurz', 'trommel'], hellMat = new WeakMap<THREE.Material, THREE.MeshStandardMaterial>();
function teileVon(g: THREE.Object3D, id: string, w: IchWaffe): Teile {
  if (teile?.g === g && teile.id === id) return teile;
  let alle = ruhend.get(g);
  if (!alle) { g.updateWorldMatrix(true, true); const gi = new THREE.Matrix4().copy(g.matrixWorld).invert(), m = (alle = new Map<string, Teil>()); ruhend.set(g, m);
    g.traverse(o => { if (o === g || !o.name || !o.parent || m.has(o.name)) return; const vor = new THREE.Matrix4().multiplyMatrices(gi, o.parent.matrixWorld); m.set(o.name, { o, ruhe: new THREE.Matrix4().compose(o.position, o.quaternion, o.scale), vor, inv: vor.clone().invert() }); }); }
  const hu = g.getObjectByName('huelse'); if (hu) hu.visible = false;      // die Hülse aus dem Schussclip: ausgeworfene Hülsen fliegen in schussfx.ts und bleiben liegen
  // Der Schatten des Magazinschachts ist ins Magazin eingebacken; einzeln in der Hand wäre dessen oberes Ende schwarz
  for (const n of MAGAZINE) g.getObjectByName(n)?.traverse((o: any) => { if (o.material?.aoMap && o.material.aoMapIntensity > 0.5) { let m = hellMat.get(o.material); if (!m) { m = o.material.clone() as THREE.MeshStandardMaterial; m.aoMapIntensity = 0.25; hellMat.set(o.material, m); } o.material = m; } });
  const da = (l: string[]) => l.filter(n => HW[id].ohne.indexOf(n) < 0).map(n => alle!.get(n)).filter(Boolean) as Teil[];
  return (teile = { g, id, alle, mag: da(w.mag?.teile ?? MAGAZINE)[0] || null, heb: da(w.hebel?.teile ?? ['spannhebel', 'verschluss']), warm: new Set() });
}
const setze = (t: Teil, m: THREE.Matrix4 | null) => { if (m) _m.multiplyMatrices(t.inv, m).multiply(t.vor).multiply(t.ruhe); else _m.copy(t.ruhe); _m.decompose(t.o.position, t.o.quaternion, t.o.scale); };

/** Bewegung eines Teils gegenüber seiner Ruhelage in diesem Bild, Raum der Waffe */
const teilLage = (n: string, out: THREE.Matrix4) => { const t = teile?.alle.get(n); if (!t) return out.identity(); _m.copy(t.ruhe).invert(); return out.compose(t.o.position, t.o.quaternion, t.o.scale).multiply(_m).premultiply(t.vor).multiply(t.inv); };

// Knochen, die nur in diesem Bild verschoben sind
const alt: { b: THREE.Object3D; p: THREE.Vector3 }[] = [];
/** vor der nächsten Haltung: Schultern zurück an ihren Platz */
export function ichZurueck() { for (const a of alt) a.b.position.copy(a.p); alt.length = 0; if (!ICH.aktiv) NAHBILD.k = 1; }

// rechte Schulter weiter hinten als am Körper: Sie ist nie im Bild, und nur so kommt der Unterarm gerade von hinten an den Griff (sonst knickt das Handgelenk über 90°)
export const SCHULTER = { r: new THREE.Vector3(0.20, -0.10, 0.30), l: new THREE.Vector3(-0.185, -0.215, 0.0) }, ELLBOGEN = { r: new THREE.Vector3(0.24, -0.60, 0.10), l: new THREE.Vector3(-0.25, -0.50, -0.16) };
const _s = new THREE.Vector3(), _z = new THREE.Vector3(), _pol = new THREE.Vector3();
/** Arm im Kameraraum: Hand nach h (Matrix im Kameraraum), Schulter und Ellbogen auf ihrer Seite */
function arm(seite: 'l' | 'r', ik: any, h: THREE.Matrix4, cam: THREE.Camera, vor?: any, frei = 1) {      // frei 0..1: so weit richtet sich der Unterarm nach der Hand
  const ua = ik.thigh as THREE.Object3D, la = ik.calf as THREE.Object3D, hd = ik.foot as THREE.Object3D, l1 = la.position.length(), l2 = hd.position.length();
  h.decompose(_z, _q, _v); const S = _s.copy(SCHULTER[seite]), d = _w.subVectors(_z, S), weit = d.length(), max = (l1 + l2) * 0.93;
  if (weit > max) S.addScaledVector(d, (weit - max) / weit);
  _pol.copy(ELLBOGEN[seite]).sub(S); if (vor?.rest) gelenk(vor.rest, l1, l2, S, seite === 'l' ? 1 : -1, frei);
  _pol.transformDirection(cam.matrixWorld);
  alt.push({ b: ua, p: ua.position.clone() }); ua.parent!.updateWorldMatrix(true, false); ua.position.copy(ua.parent!.worldToLocal(S.applyMatrix4(cam.matrixWorld))); ua.updateMatrixWorld(true);
  const rot = cam.getWorldQuaternion(_r).multiply(_q).clone(); solveArm(ua, la, hd, _z.applyMatrix4(cam.matrixWorld).clone(), rot, _pol.clone());
  if (vor?.rest) entdrehen(vor.rest, la, hd, frei);
}
/** Handgelenk (rad). knick: so weit darf die Hand gegen den Unterarm abknicken, folgt: so weit schwenkt der Unterarm dafür mit. rand: So weit unter dem Bildrand bleibt der Ellbogen (m), notfalls knickt die Hand mehr */
export const GELENK = { knick: 0.2, folgt: 1.5, rand: 0.07 };
const _g1 = new THREE.Vector3(), _g2 = new THREE.Vector3(), _g3 = new THREE.Vector3(), _g4 = new THREE.Vector3(), _gq = new THREE.Quaternion(), XA = new THREE.Vector3(1, 0, 0);
/** Der Unterarm richtet sich nach der Hand (_z, _q im Kameraraum), nicht umgekehrt: Ellbogen und Schulter rücken so, dass das Handgelenk höchstens um GELENK.knick abknickt. Beide sind nie im Bild. */
function gelenk(rest: THREE.Quaternion, l1: number, l2: number, S: THREE.Vector3, s: number, frei: number) {
  const dir = _g1.subVectors(_z, S), d = Math.min(l1 + l2 - 0.002, Math.max(Math.abs(l1 - l2) + 0.02, dir.length())); dir.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hoch = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = _g2.copy(_pol).addScaledVector(dir, -_pol.dot(dir)).normalize();
  const E = _g3.copy(S).addScaledVector(dir, x).addScaledVector(n, hoch), u = _g1.subVectors(_z, E).normalize(), soll = _g2.copy(XA).multiplyScalar(s).applyQuaternion(rest).applyQuaternion(_q), a = u.angleTo(soll);
  const ax = _g4.crossVectors(u, soll);
  if (a > GELENK.knick && ax.lengthSq() > 1e-8) u.applyQuaternion(_gq.setFromAxisAngle(ax.normalize(), Math.min(a - GELENK.knick, GELENK.folgt) * frei));
  for (let i = 0; i < 3; i++) {      // steiler stellen, bis der Ellbogen unter dem Bild liegt; dabei ändert sich seine Tiefe
    const tief = Math.max(0.1, l2 * u.z - _z.z), roh = (_z.y + GELENK.rand + 0.49 * tief) / l2, steil = roh < 0.65 ? roh : 0.65 + 0.28 * (1 - Math.exp((0.65 - roh) / 0.28)); if (u.y >= steil || frei < 0.01) break;
    const k = Math.sqrt((1 - steil * steil) / Math.max(1e-6, u.x * u.x + u.z * u.z)); u.set(u.x * k, steil, u.z * k);
  }
  E.copy(_z).addScaledVector(u, -l2); S.sub(E).normalize().multiplyScalar(l1).add(E); _pol.subVectors(E, S);
}
/** Der Unterarm dreht sich ganz mit der Hand, die Drehung sitzt im Ellbogen (nie im Bild). So wringt sich weder Ärmel noch Handgelenk. */
function entdrehen(rest: THREE.Quaternion, la: THREE.Object3D, hd: THREE.Object3D, frei: number) {
  _gq.copy(hd.quaternion).multiply(rest); let zu = 2 * Math.atan2(_gq.x, _gq.w); if (zu > Math.PI) zu -= 2 * Math.PI; else if (zu < -Math.PI) zu += 2 * Math.PI; zu *= frei;
  la.quaternion.multiply(_gq.setFromAxisAngle(XA, zu)); hd.quaternion.premultiply(_gq.setFromAxisAngle(XA, -zu)); la.updateMatrixWorld(true);
}
const linksA = new Array(21).fill(0), rechtsA = new Array(21).fill(0);      // je Finger vier Winkel, zuletzt die Drehung des Daumens
const hA = new THREE.Matrix4(), hB = new THREE.Matrix4(), hE = new THREE.Matrix4(), pA = new THREE.Vector3(), pB = new THREE.Vector3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
const hT = new THREE.Matrix4(), HZ = { frei: 0 };
/** Hand nach den Schritten k zur Zeit t: Matrix im Kameraraum, Winkel der Finger in A; HZ.frei: Anteil, zu dem sie ihre Ruhelage verlassen hat */
function handZeit(w: IchWaffe, G: Griffe, k: HandSchritt[] | null, t: number, ruhe: string, A: number[], aus: THREE.Matrix4) {
  const in_ = (n: string, out: THREE.Matrix4) => { const L = w.lagen[n], g = G[n]; if (L.an === 'kamera') return out.copy(g.m); out.copy(wCam); if (L.an === 'magazin') out.multiply(mMag); else if (L.an === 'hebel') out.multiply(mHeb); else if (L.an === 'teil') out.multiply(teilLage(L.teil!, hT)); return out.multiply(g.m); };
  HZ.frei = 0; if (!k) { for (let i = 0; i < 21; i++) A[i] = G[ruhe].a[i]; return in_(ruhe, aus); }
  let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], na = a[1], nb = b[1], roh = clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1), u = weich(roh);
  HZ.frei = (na === ruhe ? 0 : 1) * (1 - u) + (nb === ruhe ? 0 : 1) * u;
  in_(na, hA); if (na === nb || (G[na].d && G[na].d === G[nb].d)) { for (let j = 0; j < 21; j++) A[j] = G[na].a[j]; return aus.copy(hA); }
  in_(nb, hB); hA.decompose(pA, qA, _v); hB.decompose(pB, qB, _v); pA.lerp(pB, u); if (b[2]) pA.addScaledVector(_v.fromArray(b[2]), Math.sin(Math.PI * u)); qA.slerp(qB, weich(roh * 1.12));
  // Finger: zuerst öffnen, unterwegs locker, kurz vor dem Ziel schließen
  const los = weich(roh / 0.28), zu = weich((roh - 0.66) / 0.34); for (let j = 0; j < 21; j++) { const x = G[na].a[j] + (OFFEN[j] - G[na].a[j]) * los; A[j] = x + (G[nb].a[j] - x) * zu; }
  return aus.compose(pA, qA, EINS);
}
const _wurf = new THREE.Matrix4();

/** Umsehen, Schritte und Atem auf die Federn; Ergebnis steht in F */
function bewegen(cam: THREE.Camera, w: IchWaffe) {
  const dt = Math.max(1e-4, T.dt); cam.getWorldDirection(_v); const yaw = Math.atan2(-_v.x, -_v.z), pitch = Math.asin(clamp(_v.y, -1, 1));
  if (T.neu) { T.yaw = yaw; T.pitch = pitch; T.neu = false; for (const f of alle) f.aus(); }
  let dy = yaw - T.yaw; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI; const dp = pitch - T.pitch; T.yaw = yaw; T.pitch = pitch;
  const vy = clamp(dy / dt, -7, 7), vp = clamp(dp / dt, -6, 6), g = w.gewicht;
  F.zieh[0].schritt(vy * 0.0042 * g, dt); F.zieh[1].schritt(-vp * 0.0036 * g, dt);
  F.dreh[0].schritt(-vp * 1.25 * g, dt); F.dreh[1].schritt(-vy * 1.45 * g, dt); F.dreh[2].schritt(vy * 1.5 * g, dt);
  for (const f of F.stoss) f.schritt(0, dt); for (const f of F.kipp) f.schritt(0, dt); F.schulter.schritt(0, dt); F.fall.schritt(0, dt); for (const f of F.kopf) f.schritt(0, dt);
  if (ICH.test?.ruhig) for (const f of alle) f.aus();
}

/**
 * Waffe und Arme für dieses Bild. cam: Kamera, steht schon; WL: Waffenschicht der Figur (manny/WeaponLayer.js); g: Waffenmodell; ziel 0..1;
 * wurf: Anteil, zu dem die linke Hand der Bewegung der Figur folgt (Granate). Der Körper sitzt schon am Kopf.
 */
export function ichSetzen(cam: THREE.PerspectiveCamera, WL: any, g: THREE.Object3D, id: string, ziel: number, wurf: number): boolean {
  const w = ICH_WAFFEN[HW[id].modell]; if (!WL?.ikL || !WL.ikR || !WL.griffR.d) return false;
  if (ICH.id !== id || W !== w) { ICH.id = id; W = w; T.neu = true; T.zieh = 0; ICH.schau = -1; ablegen(); T.nach = 99; }
  ICH.aktiv = true; const dt = T.dt; cam.updateMatrixWorld(); bewegen(cam, w);
  // ---- Anteile
  T.ziel = ziel; T.zieh = Math.min(1, T.zieh + dt / 0.42);
  const lad = ICH.test?.laden ?? T.laden, laedt = lad >= 0;
  if (ICH.test?.schau !== undefined) ICH.schau = ICH.test.schau * w.ansehen.dauer; else if (ICH.schau >= 0) { ICH.schau += dt; if (ICH.schau >= w.ansehen.dauer || laedt || ziel > 0.02 || T.sprint) ICH.schau = -1; }
  const sch = ICH.schau >= 0 ? ICH.schau / w.ansehen.dauer : -1;
  const rennt = T.sprint && !laedt && sch < 0 && ziel < 0.05 && T.reiheT > 0.35 && wurf < 0.05 ? 1 : 0; T.lauf += (rennt - T.lauf) * (1 - Math.exp(-dt * (rennt ? 7 : 12)));
  const la = weich(T.lauf), zk = ziel;
  // ---- Bewegung aus Schritten
  const na = w.nach ? ICH.test?.nach ?? T.nach / w.nach.dauer : 9, repet = !laedt && sch < 0 && na < 1, B = laedt ? w.laden : sch >= 0 ? w.ansehen : repet ? w.nach! : null, t = laedt ? lad : sch >= 0 ? sch : na, hO = w.hebel?.ort ?? NULL3; mMag.identity(); mHeb.makeTranslation(hO[0], hO[1], hO[2]);
  // wurde das Ansehen abgebrochen, klingt die Lage weich aus
  if (B) kurve(B.waffe, t, _a6); else _a6.fill(0);
  if (B) { AUS.t = 0; for (let i = 0; i < 6; i++) AUS.v[i] = _a6[i]; } else if (AUS.t < 1) { AUS.t = Math.min(1, AUS.t + dt / 0.22); const k = 1 - weich(AUS.t); for (let i = 0; i < 6; i++) _a6[i] = AUS.v[i] * k; }
  const P = teileVon(g, id, w); let zug = 0, sicht = true;
  if (B?.magazin) { kurve(B.magazin, t, _b6); magMatrix(_b6, w.mag?.um ?? MAG_UM, mMag); if (B.weg) for (const [a, b] of B.weg) if (t > a && t < b) sicht = false; }
  if (B?.hebel) { kurve(B.hebel, t, _k2); zug = (laedt && ICH.leer && B.leer !== undefined && t < B.leer ? 1 : clamp(_k2[0], 0, 1)) * w.hebel!.weg; mHeb.setPosition(hO[0] - zug, hO[1], hO[2]); }
  if (B?.stoss) { const v = laedt ? T.lade0 : sch >= 0 ? T.schau0 : T.nach0; for (const s of B.stoss) if (s[0] > v && s[0] <= t && v >= 0) { for (let i = 0; i < 3; i++) { F.stoss[i].v += s[1 + i]; F.kipp[i].v += s[4 + i]; } } }
  if (sch >= 0 && T.schau0 >= 0 && w.ansehen.klang) for (const [z, i] of w.ansehen.klang) if (z > T.schau0 && z <= sch) { const s = hwLadeSchritte('waffe_' + id)?.[i]; if (s) hwSchrittTon(s); }
  if (B?.kamera) { kurve(B.kamera, t, _k2); KOPF.x = _k2[0]; KOPF.z = _k2[1]; } else { const k = Math.exp(-dt * 9); KOPF.x *= k; KOPF.z *= k; }
  T.lade0 = laedt ? lad : -1; T.schau0 = sch; T.nach0 = repet ? na : -1;
  // ---- Schritte und Atem (Acht: seitlich ein Bogen je Doppelschritt, auf und ab zwei)
  const gk = clamp(T.tempo / 4.2, 0, 1.25) * (T.luft ? 0.2 : 1); T.gang += (gk - T.gang) * Math.min(1, dt * 8);
  const ph = T.weg * (la > 0.5 ? 1.9 : 2.35), gg = T.gang * (1 - 0.86 * zk) * (1 + 1.5 * la), at = (1 - 0.8 * zk) * (1 - 0.7 * Math.min(1, T.gang)), z = T.zeit, still = ICH.test?.ruhig ? 0 : 1;
  const bx = still * (Math.sin(ph) * 0.0058 * gg + Math.sin(z * 0.85) * 0.0011 * at), by = still * (-Math.abs(Math.cos(ph)) * 0.0076 * gg + 0.0038 * gg + Math.sin(z * 1.7) * 0.0019 * at), bn = still * (Math.sin(ph * 2 + 0.6) * 0.42 * gg + Math.sin(z * 1.7 - 0.5) * 0.22 * at), bg = still * Math.cos(ph) * 0.55 * gg, br = still * (Math.sin(ph + 0.4) * 1.15 * gg + Math.sin(z * 0.85) * 0.25 * at);
  // ---- Lage der Waffe: Haltung → Sprint → Zielen
  const hx = w.ort[0] + w.lauf.ort[0] * la + _a6[0], hy = w.ort[1] + w.lauf.ort[1] * la + _a6[1], hz = w.ort[2] + w.lauf.ort[2] * la + _a6[2];
  const hn = w.dreh[0] + w.lauf.dreh[0] * la + _a6[3], hg = w.dreh[1] + w.lauf.dreh[1] * la + _a6[4], hr = w.dreh[2] + w.lauf.dreh[2] * la + _a6[5];
  const auf = 1 - weich(T.zieh), schw = 1 - 0.78 * zk, optik = zk > 0.001 && !zielOffen(id) ? zk : 0, kip = 1 - 0.75 * zk, kipO = kip * (1 - optik);
  const px = hx + bx + F.zieh[0].x * schw + F.stoss[0].x, py = hy + by + F.zieh[1].x * schw + F.fall.x + F.stoss[1].x * (1 - optik) - auf * 0.26, pz = hz + F.stoss[2].x + F.schulter.x + auf * 0.05;
  const nick = hn + bn + F.dreh[0].x * schw + F.kipp[0].x + F.schulter.x * 160 + F.fall.x * 60 - auf * 38, gier = hg + bg + F.dreh[1].x * schw + F.kipp[1].x + auf * 16, roll = hr + br + F.dreh[2].x * schw + F.kipp[2].x + auf * 14;
  lageMatrix(px, py, pz, nick, gier, roll, wCam);
  const L = zk > 0.001 && zielPlan(id) ? zielLage(id, cam, 1, lage) : null;
  if (L) {      // Zielen: Visierlinie auf die Blickachse; Federn wirken schwächer weiter, durch eine Optik fast nur nach hinten
    const vis = HW[id].visier, zr = zielOffen(id) ? w.zurueck : 0;
    // Drehpunkt am Auge, damit Kimme und Korn beim Rückstoß zusammenbleiben und nur das Korn wandert
    drehung((bn * 0.12 + F.dreh[0].x * 0.10 + F.kipp[0].x * 0.36) * (1 - optik), (bg * 0.12 + F.dreh[1].x * 0.10 + F.kipp[1].x * 0.34) * (1 - optik), br * 0.2 + F.dreh[2].x * 0.35 + F.kipp[2].x * (optik ? 0.2 : 0.55), _q);
    _m.compose(_p.set(L.x, L.y, 0), _q, EINS); _n.copy(BASIS).setPosition(0, -vis, L.z - zr + F.stoss[2].x * 0.9); _m.multiply(_n);
    wCam.decompose(pA, qA, _v); _m.decompose(pB, qB, _v); const u = weich(zk); pA.lerp(pB, u); pA.y -= Math.sin(Math.PI * u) * 0.012; qA.slerp(qB, u); drehung(0, 0, -Math.sin(Math.PI * u) * 3.5, _q); qA.premultiply(_q);
    wCam.compose(pA, qA, EINS);
  }
  mWelt.multiplyMatrices(cam.matrixWorld, wCam);
  // ---- Teile der Waffe
  if (P.mag && B?.magazin) { setze(P.mag, mMag); P.mag.o.visible = sicht; P.warm.add(P.mag); }
  if (B?.hebel) for (const h of P.heb) { setze(h, _n.makeTranslation(-zug, 0, 0)); P.warm.add(h); }
  if (B?.teile) for (const n in B.teile) { const s = B.teile[n], q = P.alle.get(n); if (!q) continue; kurve(s.wie, t, _b6); magMatrix(_b6, s.um ?? MAG_UM, _n); if (s.zu) _n.premultiply(teilLage(s.zu, hT)); setze(q, _n); q.o.visible = !s.weg?.some(([a, b]) => t > a && t < b) && HW[id].ohne.indexOf(n) < 0; P.warm.add(q); }
  if (!B && P.warm.size) { for (const q of P.warm) { setze(q, null); q.o.visible = HW[id].ohne.indexOf(q.o.name) < 0; } P.warm.clear(); }
  // ---- rechter Arm: Hand in ihren Griff, die Waffe hängt an ihr
  const G = griffeFuer(id, w, WL.haut), GR = WL.griffR, eigen = G.griff?.d, war = [GR.pos, GR.rot, GR.d, GR.basis, GR.basis2];
  const wr = WL.wr as THREE.Object3D;
  const tr = ICH.test?.rechts, th = ICH.test?.hand, kr = tr ? [[0, tr], [1, tr]] as HandSchritt[] : B?.rechts;
  if (kr) {      // die rechte Hand verlässt den Griff (Repetieren, Patronen einlegen): Die Waffe hängt weiter an ihr, nur anders
    const hr = handZeit(w, G, kr, t, 'griff', rechtsA, hE); if (repet && eigen && HZ.frei < 1) for (let j = 0; j < 4; j++) rechtsA[4 + j] += (eigen[11 + j] - eigen[27 + j]) * WL.abzug * (1 - HZ.frei);
    arm('r', WL.ikR, hr, cam, WL.arms[1], HZ.frei); _n.copy(hr).invert().multiply(wCam).decompose(wr.position, wr.quaternion, _v); wr.updateMatrixWorld(true); finger(GR, rechtsA, 1);
  } else {
    if (eigen) { const b = GR.ichBasis || (GR.ichBasis = GR.haltung(null)); GR.pos = RP.fromArray(eigen, 0); GR.rot = RQ.fromArray(eigen, 3).normalize(); GR.d = eigen; GR.basis = GR.basis2 = b; }
    _n.compose(_p.copy(GR.pos), _q.copy(GR.rot), EINS); arm('r', WL.ikR, hE.multiplyMatrices(wCam, _n), cam);
    _n.invert().decompose(wr.position, wr.quaternion, _v); wr.updateMatrixWorld(true); GR.finger_(1, sch >= 0 || laedt || la > 0.3 ? 0 : WL.abzug);
    if (eigen) [GR.pos, GR.rot, GR.d, GR.basis, GR.basis2] = war;      // die Figur von außen behält ihren Griff
  }
  // ---- linker Arm
  const h = handZeit(w, G, th ? [[0, th], [1, th]] : B?.hand ?? null, t, 'vorn', linksA, hE), GL = WL.griffL;
  if (wurf > 0.001) { const hd = WL.ikL.foot as THREE.Object3D; _wurf.copy(cam.matrixWorld).invert().multiply(hd.matrixWorld); h.decompose(pA, qA, _v); _wurf.decompose(pB, qB, _v); h.compose(pA.lerp(pB, wurf), qA.slerp(qB, wurf), EINS); }
  arm('l', WL.ikL, h, cam, WL.arms[0]); finger(GL, linksA, 1 - wurf);
  for (const a of WL.arms) a.apply(1);
  MUZ.p.fromArray(HW[id].muendung).applyMatrix4(wCam); MUZ.t = T.zeit;
  // ---- Blickwinkel: Waffe und Arme mit eigener Brennweite, beim Zielen enger
  bodyPass.fov = w.weite; if (L) zielBild(id, g, cam, zk, w.weite);
  NAHBILD.k = ichWeite(cam); NAHBILD.auswurf = auswurf;
  return true;
}
const NULL3 = [0, 0, 0], MAG_UM = [0.12, 0, 0.04];
const RP = new THREE.Vector3(), RQ = new THREE.Quaternion();
const AUS = { t: 1, v: [0, 0, 0, 0, 0, 0] }, KOPF = { x: 0, z: 0 };
const DREHPUNKT = new THREE.Vector3(0.06, 0.03, 0);      // um diesen Punkt der Waffe dreht sie sich (Kameraraum: hinter dem Griff, Höhe des Schafts)
function lageMatrix(x: number, y: number, z: number, nick: number, gier: number, roll: number, out: THREE.Matrix4) {
  DREHPUNKT.set(0, 0.06, 0.02); drehung(nick, gier, roll, _q); out.compose(_p.set(x, y, z).add(DREHPUNKT), _q, EINS); _m.copy(BASIS).setPosition(-DREHPUNKT.x, -DREHPUNKT.y, -DREHPUNKT.z); return out.multiply(_m);
}
/** Magazin und andere Teile: Versatz und Drehung um den Punkt um, im Raum der Waffe */
function magMatrix(v: number[], um: number[], out: THREE.Matrix4) {
  const c = _w.set(um[0], um[1], um[2]); _q.setFromEuler(_e.set(v[5] * RAD, v[3] * RAD, v[4] * RAD, 'ZYX')); out.compose(_p.set(v[0], v[1], v[2]).add(c), _q, EINS); return out.multiply(_m.makeTranslation(-c.x, -c.y, -c.z));
}
const _fq = new THREE.Quaternion();
function finger(G: any, A: number[], w: number) {
  if (w < 0.001) return; const b = G.ichBasis || (G.ichBasis = G.haltung(null));
  G.still.forEach((S: any, i: number) => S.b.quaternion.slerp(b.still[i], w));
  G.finger.forEach((f: any, i: number) => { for (let j = 0; j < 3; j++) f.b[j].quaternion.slerp(G.gelenk(i, j, b, A, i * 4, _fq, i ? 0 : A[20]), w); });
  G.hand.updateMatrixWorld(true);
}
/** nach dem Setzen der Kameradrehung: Kopf geht bei Schuss, Nachladen und Ansehen leicht mit (nicht bei der Bildmitte während des Zielens) */
export function ichKamera(r: { x: number; z: number }) {
  if (!ICH.on || (!ICH.aktiv && Math.abs(KOPF.x) + Math.abs(KOPF.z) < 0.01)) return;
  r.z += (F.kopf[1].x * 0.12 + KOPF.z + F.dreh[2].x * 0.05) * RAD;
}
/** Mündung in Weltkoordinaten, so versetzt, dass sie im Hauptbild (weiterer Blickwinkel) an derselben Stelle steht wie im Körperbild; false: keine */
export function ichMuendung(cam: THREE.PerspectiveCamera, out: THREE.Vector3): boolean {
  if (!ICH.aktiv && T.zeit - MUZ.t > 0.1) return false; out.copy(MUZ.p); const k = ichWeite(cam); out.x *= k; out.y *= k; cam.updateMatrixWorld(); out.applyMatrix4(cam.matrixWorld); return true;
}
/** Mündung und Laufrichtung in Weltkoordinaten, wie sie im Körperbild stehen (für ausgeworfene Hülsen) */
function auswurf(p: THREE.Vector3, d: THREE.Vector3) { if (!ICH.aktiv || !W) return false; p.fromArray(HW[ICH.id].muendung).applyMatrix4(mWelt); d.set(1, 0, 0).transformDirection(mWelt); return true; }
/** Verhältnis der Blickwinkel Hauptbild zu Körperbild (1: gleich) */
export const ichWeite = (cam: THREE.PerspectiveCamera) => { const f = bodyPass.fov || bodyPass.wasFov; return f > 0 ? Math.tan(cam.fov * RAD / 2) / Math.tan(f * RAD / 2) : 1; };
