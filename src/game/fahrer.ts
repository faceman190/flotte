import * as THREE from 'three';
import { Figur, neuesSkelett } from './figur';
import { figTracht } from './avatar';

// =====================================================================================
// Fahrer im offenen Buggy „Wiesel“ (seit 2026-11-24): eine eigene Kopie der Spielfigur mit der eigenen Tracht (Figur, Helm, Weste …),
// fest im linken Sitz. Der Bewegungssatz hat keine Sitzhaltung; die Haltung entsteht hier einmal beim Einsetzen:
// Becken auf den Sitz, Oberkörper leicht zurück, Beine (Oberschenkel–Unterschenkel) zu den Pedalen, Arme zum Lenkradkranz –
// je zwei Knochen mit einem Richtungspunkt fürs Knie bzw. den Ellbogen (Zwei-Knochen-IK in Weltkoordinaten, unabhängig davon,
// wie die Knochenachsen im Skelett liegen). Der Dachs hat eine geschlossene Kabine: dort sitzt niemand sichtbar.
// Sichtbar nur, solange der Pilot fährt (onfoot.ts: leaveRover/enterRover → fahrerZeigen).
// =====================================================================================

// Seit 2026-11-25 eine Klasse: dieselbe Sitzfigur auch für Mitspieler im Wiesel (net.ts), mit deren Tracht.
type Tracht = ReturnType<typeof figTracht>;
// Für den Piloten im Cockpit (cockpit.ts, seit 2026-11-26) zusätzlich: haende/fuesse = Ziele für Handgelenke und Füße (statt Lenkrad und Pedalen des
// Buggys), ebene = Zeichenebene der Figur (Körperbild der Ich-Sicht), ohneKopf = Kopf weg (die Kamera sitzt dort), lehne = Neigung des Oberkörpers.
export type Sitz = { body: THREE.Object3D; seat: THREE.Vector3 | null; wheel: THREE.Vector3 | null; neu: boolean;
  haende?: [THREE.Vector3, THREE.Vector3]; fuesse?: [THREE.Vector3, THREE.Vector3]; ebene?: number; ohneKopf?: boolean; lehne?: number; faust?: number; handDreh?: number; handDrehJe?: [number | null, number | null];      // handDrehJe: Eindrehen je Hand (ersetzt handDreh), z. B. für einen stehenden Mittelknüppel
  handQ?: [THREE.Quaternion, THREE.Quaternion];      // Neigung der Griffe (im Rahmen von body): die Hände kippen mit
  material?: (m: THREE.Material) => THREE.Material };      // eigene Materialien für diese Figur (Schatten der Kabine)
export class Fahrer {
  sk: THREE.Object3D | null = null; fig: Figur | null = null; loading = false; holder: THREE.Group | null = null; host: object | null = null;
  posed = false; shown = true; dressT = 0; dead = false;
  rest = new Map<THREE.Object3D, THREE.Quaternion>();      // Ruhelage der Knochen (vor dem ersten Einsetzen), damit jedes Einsetzen gleich ausfällt
  constructor(public tracht: () => Tracht) {}
  /** jedes Bild: Figur laden, an den Sitz hängen, einmal in Sitzhaltung bringen */
  update(m: Sitz, dt: number) {
    if (!m.neu || !m.seat || !m.wheel) { if (this.holder) this.weg(); return; }
    if (!this.sk) {
      if (!this.loading) {
        this.loading = true;
        neuesSkelett().then(s => {
          this.loading = false; if (!s || this.dead) return;
          this.sk = s; this.fig = new Figur(s); this.fig.vorwaermen = true; this.fig.setzen(this.tracht());
          for (const b of Object.values(this.fig.bones)) this.rest.set(b, b.quaternion.clone());
        }).catch(() => { this.loading = false; });
      }
      return;
    }
    if (this.host !== m) {
      this.holder?.removeFromParent(); this.holder = new THREE.Group(); this.holder.add(this.sk); m.body.add(this.holder); this.host = m; this.posed = false;
    }
    if ((this.dressT -= dt) <= 0) {      // Ausrüstung gewechselt? (billig, wenn gleich)
      this.dressT = 1; this.fig!.setzen(this.tracht());
      if (m.ebene !== undefined) this.sk.traverse(o => o.layers.set(m.ebene!));
      if (m.ohneKopf && this.fig!.bones.head) this.fig!.bones.head.scale.setScalar(0.001);
      if (m.material) this.sk.traverse((o: any) => { if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map(m.material!) : m.material!(o.material); });
    }
    if (!this.posed && this.fig!.bereit) { this.posed = pose(this, m.body, m.seat, m.wheel, m); this.dressT = 0; }
    this.shown = true; this.holder!.visible = this.posed;
  }
  zeigen(on: boolean) { this.shown = on; if (this.holder) this.holder.visible = this.posed && on; }
  weg() { this.holder?.removeFromParent(); this.holder = null; this.host = null; this.posed = false; }
  /** Arme neu an die Ziele in m.haende (jedes Bild, wenn sich die Steuerknüppel bewegen). Die Finger bleiben, wie sie sind. */
  arme(m: Sitz) {
    if (!this.posed || !this.fig || !m.wheel) return;
    const bn = this.fig.bones;
    for (const k of ['l', 'r']) for (const n of ['upperarm_', 'lowerarm_', 'hand_']) { const b = bn[n + k], q = b && this.rest.get(b); if (q) b.quaternion.copy(q); }
    m.body.updateMatrixWorld(true);
    for (const s of [-1, 1]) arm(this.fig.bones, m.body, m.wheel, m, s, false);
  }
  /** ganz weg (Mitspieler hat den Raum verlassen) */
  frei() { this.weg(); this.dead = true; }
}
const ICH = new Fahrer(() => figTracht());
export const FAHRER = { get bereit() { return ICH.posed; } };

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const wp = (o: THREE.Object3D) => o.getWorldPosition(V());
// Knochen so drehen, dass sein Kind (jetzt bei childNow) nach `to` zeigt
function aim(bone: THREE.Object3D, childNow: THREE.Vector3, to: THREE.Vector3) {
  const o = wp(bone), cur = childNow.clone().sub(o).normalize(), want = to.clone().sub(o).normalize();
  if (cur.lengthSq() < 1e-8 || want.lengthSq() < 1e-8) return;
  const q = Q().setFromUnitVectors(cur, want), bw = bone.getWorldQuaternion(Q()), pw = bone.parent ? bone.parent.getWorldQuaternion(Q()) : Q();
  bone.quaternion.copy(pw.invert().multiply(q.multiply(bw)));
  bone.updateMatrixWorld(true);
}
// zwei Knochen a → b → c: c an target, das Gelenk b zur Seite von pole
function ik2(a: THREE.Object3D, b: THREE.Object3D, c: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3) {
  const A = wp(a), B = wp(b), C = wp(c), la = A.distanceTo(B), lb = B.distanceTo(C);
  const dir = target.clone().sub(A), d = THREE.MathUtils.clamp(dir.length(), 0.02, la + lb - 0.002); dir.normalize();
  const x = (la * la - lb * lb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, la * la - x * x));
  const pl = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const E = A.clone().add(dir.clone().multiplyScalar(x)).add(pl.multiplyScalar(h));
  aim(a, wp(b), E);
  aim(b, wp(c), target);
}

function pose(f: Fahrer, body: THREE.Object3D, seat: THREE.Vector3, wheel: THREE.Vector3, m: Sitz) {
  const sk = f.sk, fig = f.fig;
  if (!sk || !fig) return false;
  const bn = fig.bones, need = ['pelvis', 'spine_01', 'neck_01', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'ball_l'];
  if (need.some(n => !bn[n])) { console.warn('Fahrer: Knochen fehlen', need.filter(n => !bn[n])); return false; }
  for (const [b, q] of f.rest) b.quaternion.copy(q);
  body.updateMatrixWorld(true);
  const L = (x: number, y: number, z: number) => body.localToWorld(new THREE.Vector3(x, y, z));      // Punkt im Buggy → Welt
  const D = (x: number, y: number, z: number) => L(x, y, z).sub(L(0, 0, 0)).normalize();            // Richtung im Buggy → Welt
  // 1. Blickrichtung: Zehen (ball) vor dem Fuß zeigen, wohin die Figur schaut; auf −z des Buggys drehen
  sk.rotation.set(0, 0, 0); sk.position.set(0, 0, 0); sk.updateMatrixWorld(true);
  const toe = body.worldToLocal(wp(bn.ball_l)).sub(body.worldToLocal(wp(bn.foot_l)));
  sk.rotation.y = Math.atan2(toe.x, toe.z) - Math.PI;      // (x, z) der Zehen → (0, −1)
  sk.updateMatrixWorld(true);
  // 2. Becken auf den Sitz (Sitzfläche + Gesäß)
  const pel = body.worldToLocal(wp(bn.pelvis)), want = seat.clone().add(new THREE.Vector3(0, 0.1, -0.02));
  sk.position.add(want.sub(pel)); sk.updateMatrixWorld(true);
  // 3. Oberkörper etwas zurückgelehnt (an die Lehne)
  const P0 = wp(bn.pelvis);
  aim(bn.spine_01, wp(bn.neck_01), P0.clone().add(D(0, 1, m.lehne ?? 0.2).multiplyScalar(wp(bn.neck_01).distanceTo(P0))));
  // 4. Beine zu den Pedalen, Knie nach oben vorn
  for (const s of [-1, 1]) {
    const k = s < 0 ? 'l' : 'r';
    const fz = m.fuesse ? m.fuesse[s < 0 ? 0 : 1] : null;
    ik2(bn['thigh_' + k], bn['calf_' + k], bn['foot_' + k], fz ? L(fz.x, fz.y, fz.z) : L(seat.x + s * 0.13, 0.5, -0.92), D(s * 0.15, 1, -0.6));
  }
  // 5. Hände an den Lenkradkranz (links und rechts, leicht oben) oder an die Griffe im Cockpit
  for (const s of [-1, 1]) arm(bn, body, wheel, m, s, true);
  return true;
}

// Ein Arm: Zwei-Knochen-IK zum Ziel, im Cockpit dazu die Hand ausrichten und (finger) die Finger um den Griff krümmen
function arm(bn: Record<string, THREE.Bone>, body: THREE.Object3D, wheel: THREE.Vector3, m: Sitz, s: number, finger: boolean) {
  const L = (x: number, y: number, z: number) => body.localToWorld(new THREE.Vector3(x, y, z)), D = (x: number, y: number, z: number) => L(x, y, z).sub(L(0, 0, 0)).normalize();
  const k = s < 0 ? 'l' : 'r', i = s < 0 ? 0 : 1, hz = m.haende ? m.haende[i] : null;
  if (!hz) { ik2(bn['upperarm_' + k], bn['lowerarm_' + k], bn['hand_' + k], L(wheel.x + s * 0.155, wheel.y + 0.04, wheel.z + 0.03), D(s * 0.8, -1, 0.4)); return; }
  // Cockpit: Handgelenk an den Griff, Ellbogen nach hinten außen unten; Hand nach vorn richten, um die Längsachse eindrehen
  const hand = bn['hand_' + k], mid = bn['middle_01_' + k];
  ik2(bn['upperarm_' + k], bn['lowerarm_' + k], hand, L(hz.x, hz.y, hz.z), D(s * 0.9, -0.5, 0.6));
  if (!mid) return;
  aim(hand, wp(mid), wp(hand).add(D(-s * 0.35, 0.25, -0.9)));
  const vor = wp(mid).sub(wp(hand)).normalize(); drehW(hand, vor, s * (m.handDrehJe?.[i] ?? m.handDreh ?? 0));
  if (m.handQ) {      // Griff geneigt: Hand kippt mit (Drehung aus dem Rahmen von body in die Welt)
    const bq = body.getWorldQuaternion(Q()), qw = bq.clone().multiply(m.handQ[i]).multiply(bq.clone().invert());
    const bw = hand.getWorldQuaternion(Q()), pw = hand.parent ? hand.parent.getWorldQuaternion(Q()) : Q();
    hand.quaternion.copy(pw.invert().multiply(qw.multiply(bw))); hand.updateMatrixWorld(true);
  }
  if (!finger) return;
  const idx = bn['index_01_' + k], pky = bn['pinky_01_' + k];
  if (idx && pky) {
    const achse = wp(pky).sub(wp(idx)).normalize(), w = (m.faust ?? 0.9) * s;
    for (const fi of ['index', 'middle', 'ring', 'pinky']) for (const n of ['_01_', '_02_', '_03_']) { const b = bn[fi + n + k]; if (b) drehW(b, achse, w * (n === '_01_' ? 0.8 : 1)); }
  }
}
// Knochen um eine Achse der Welt drehen
function drehW(bone: THREE.Object3D, achse: THREE.Vector3, winkel: number) {
  if (!winkel) return;
  const q2 = Q().setFromAxisAngle(achse, winkel), bw = bone.getWorldQuaternion(Q()), pw = bone.parent ? bone.parent.getWorldQuaternion(Q()) : Q();
  bone.quaternion.copy(pw.invert().multiply(q2.multiply(bw))); bone.updateMatrixWorld(true);
}
// Pilot im Cockpit (Ich-Sicht im Flug): eigene Kopie der Figur, sitzt am Augpunkt, Hände an den Steuerknüppeln
const PILOT = new Fahrer(() => figTracht());
export function pilotUpdate(m: Sitz, dt: number) { PILOT.update(m, dt); }
export function pilotWeg() { PILOT.weg(); }
export function pilotArme(m: Sitz) { PILOT.arme(m); }
export function pilotNeu() { PILOT.posed = false; }      // Haltung neu rechnen (Stellwerte geändert)
/** im Buggy jedes Bild (surface.ts updateRover) */
export function updateFahrer(m: Sitz, dt: number) { ICH.update(m, dt); }      // updateRover läuft nur, solange der Pilot fährt
/** Pilot steigt aus (false) oder ein (true) */
export function fahrerZeigen(on: boolean) { ICH.zeigen(on); }
/** Buggy weg (eingeladen, getauscht, Planet verlassen): Figur abhängen, sie bleibt für das nächste Mal geladen */
export function fahrerWeg() { ICH.weg(); }
