// ForeGrip – the left hand on the fore end of the weapon actually carried.
//
// Lyra's clips hold the left hand for Lyra's own rifle. Until 2026-12-29 only the wrist was moved to a point beside the fore end and the
// hand kept the rotation of the clip: the same hand on every weapon, bent 30 to 50 degrees at the wrist, the fingers in the air. Now the
// hand gets a place and a rotation on the weapon and the fingers close until they touch it. Forearm (below) spreads the turn of the wrist.
//
// Frame of all values here: the weapon bone (x = barrel, y = left, z = up; metres, origin = grip).
//   { art: 'unten',     x, z, b }   palm under the fore end: x centre of the palm, z underside, b half width
//   { art: 'senkrecht', x, z, b }   fist around a vertical fore grip: x its axis, z height of the middle of the fist, b its radius
// The skeleton has to be in its rest pose when this is constructed. The palm of hand_l faces its +y, the fingers point along +x.
import * as THREE from 'three';

export const GRIP = {
  unten: { f: [0.74, -0.6, 0.3], p: [0, -0.62, 0.78], palm: [0.066, 0.021, 0.004], seite: 0.008, daumen: [-0.42, 0] },
  senkrecht: { f: [0.86, -0.5, 0.1], p: [-0.5, -0.86, 0], palm: [0.07, 0.021, 0.004], seite: 0, daumen: [0.55, 0.9] },
  max: [1.35, 1.7, 1.15],      // rad – how far the three joints of a finger bend at most
  dick: 0.0085,                // m – half the thickness of a finger
  tip: 0.021,                  // m – last joint to the tip
  ellbogen: [0, 0.3, -1],      // where the elbow points: down and a little outwards. Lyra's clips flare it out, a palm under the fore end then needs 160° of twist
  ellW: 0.85,                  // share of that, the rest is the elbow of the clip
  schulter: 0.26,              // rad – how far the shoulder comes forward for a long weapon
  schulterG: 0.33,             // the same with a calculated grip (Griff)
};
/**
 * Forearm: spreads the turn of the hand over the twist bones. The clips of the Lyra set leave them in their rest pose, so the whole turn
 * (110° on the left) sat in the wrist and the skin wrung there. mitte: middle of the range a real forearm has, seen from the rest pose.
 */
export class Forearm {
  constructor(bones, s, mitte) {
    this.hand = bones.get('hand_' + s); this.mitte = mitte; this.t = 0;
    this.rest = this.hand ? this.hand.quaternion.clone().invert() : null;
    this.tw = [['lowerarm_twist_01_', 0.92], ['lowerarm_twist_02_', 0.46]].filter(([n]) => bones.get(n + s)).map(([n, k]) => ({ b: bones.get(n + s), q: bones.get(n + s).quaternion.clone(), k }));
  }
  apply(w) {
    if (!this.rest || w < 0.001) return;
    const d = _q.copy(this.hand.quaternion).multiply(this.rest), a = 2 * Math.atan2(d.x, d.w) - this.mitte, t = this.t = Math.atan2(Math.sin(a), Math.cos(a)) + this.mitte;
    for (const T of this.tw) { T.b.quaternion.slerp(_q2.setFromAxisAngle(X, t * T.k).multiply(T.q), w); T.b.updateMatrixWorld(true); }
  }
}
const FINGERS = ['index', 'middle', 'ring', 'pinky'];
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0), _q = Q(), _q2 = Q(), _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V();
/** rotation whose x axis is f and whose y axis is p (made square to f) */
function basis(f, p, out = Q()) {
  _x.copy(f).normalize(); _y.copy(p).addScaledVector(_x, -p.dot(_x)).normalize(); _z.crossVectors(_x, _y);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

export class ForeGrip {
  constructor(bones) {
    const g = (n) => bones.get(n), hand = this.hand = g('hand_l');
    this.ok = !!(hand && g('middle_01_l') && g('index_01_l') && g('pinky_01_l'));
    if (!this.ok) return;
    const inv = hand.matrixWorld.clone().invert(), P = (n) => V().setFromMatrixPosition(g(n).matrixWorld).applyMatrix4(inv);
    const rot = (n) => { const q = Q(); _m.multiplyMatrices(inv, g(n).matrixWorld).decompose(V(), q, V()); return q; };
    const pn = this.palmN = new THREE.Vector3(0, 1, 0), quer = P('pinky_01_l').sub(P('index_01_l')).normalize();
    this.fingers = []; this.still = [];
    for (const f of FINGERS) {
      const mc = g(f + '_metacarpal_l'); if (mc) this.still.push({ b: mc, q: mc.quaternion.clone() });
      const J = [1, 2, 3].map((i) => f + '_0' + i + '_l'); if (!J.every(g)) continue;
      const p = J.map(P), r = J.map(rot), dir = [p[1].clone().sub(p[0]).normalize(), p[2].clone().sub(p[1]).normalize(), p[2].clone().sub(p[1]).normalize()];
      // positions and rest rotations relative to the joint before, bend axis in the joint's own frame
      this.fingers.push({ p0: p[0], q0: r[0], b: J.map(g), rest: J.map((n) => g(n).quaternion.clone()), off: [p[1].clone().sub(p[0]).applyQuaternion(r[0].clone().invert()), p[2].clone().sub(p[1]).applyQuaternion(r[1].clone().invert())],
        rel: [Q(), r[0].clone().invert().multiply(r[1]), r[1].clone().invert().multiply(r[2])], ax: dir.map((d, i) => V().crossVectors(d, pn).normalize().applyQuaternion(r[i].clone().invert())), tip: dir[2].clone().applyQuaternion(r[2].clone().invert()), a: [0, 0, 0] });
    }
    const T = [1, 2, 3].map((i) => 'thumb_0' + i + '_l');
    if (T.every(g)) {
      const p = T.map(P), r = T.map(rot), dir = [p[1].clone().sub(p[0]).normalize(), p[2].clone().sub(p[1]).normalize(), p[2].clone().sub(p[1]).normalize()];
      this.thumb = { p0: p[0], q0: r[0], b: T.map(g), rest: T.map((n) => g(n).quaternion.clone()), off: [p[1].clone().sub(p[0]).applyQuaternion(r[0].clone().invert()), p[2].clone().sub(p[1]).applyQuaternion(r[1].clone().invert())],
        rel: [Q(), r[0].clone().invert().multiply(r[1]), r[1].clone().invert().multiply(r[2])], ax: dir.map((d, i) => V().crossVectors(d, quer).normalize().applyQuaternion(r[i].clone().invert())),
        ax2: V().crossVectors(dir[0], pn).normalize().applyQuaternion(r[0].clone().invert()), tip: dir[2].clone().applyQuaternion(r[2].clone().invert()), a: [0, 0, 0], hoch: 0 };
    }
    this.pos = V(); this.rot = Q(); this.f = V(); this.spec = null;
  }

  /** place, rotation and fingers for a weapon; once per weapon */
  set(spec) {
    this.spec = this.ok && spec ? spec : null;
    if (!this.spec) return;
    const G = GRIP[spec.art], f = this.f.fromArray(G.f).normalize(), p = V().fromArray(G.p);
    basis(f, p, this.rot);
    const hier = spec.art === 'unten' ? V().set(spec.x, G.seite, spec.z) : V().set(spec.x, 0, spec.z).addScaledVector(V().set(0, 1, 0).applyQuaternion(this.rot), -spec.b);
    this.pos.copy(hier).sub(V().fromArray(G.palm).applyQuaternion(this.rot));
    // distance of a point (frame of the hand) from the surface of the weapon
    const w = V();
    const dist = (v) => {
      w.copy(v).applyQuaternion(this.rot).add(this.pos);
      if (spec.art === 'senkrecht') return Math.hypot(w.x - spec.x, w.y) - spec.b;
      const dy = Math.abs(w.y) - spec.b, dz = spec.z - w.z;
      return dy > 0 && dz > 0 ? Math.hypot(dy, dz) : Math.max(dy, dz);
    };
    for (const F of this.fingers) this._close(F, GRIP.max, dist);
    const T = this.thumb;
    if (T) { T.hoch = G.daumen[0]; this._close(T, [0.5, 0.7, 0.9].map((v) => v * G.daumen[1]), dist); }
  }
  /** joints of a finger for the angles a, in the frame of the hand; true as soon as one part from joint `ab` on touches the weapon */
  _touch(F, a, ab, dist) {
    const q = Q().copy(F.q0), p = F.p0.clone(), o = V(), s = V();
    if (F.hoch) q.multiply(_q.setFromAxisAngle(F.ax2, F.hoch));
    for (let i = 0; i < 3; i++) {
      if (i) q.multiply(F.rel[i]);
      q.multiply(_q.setFromAxisAngle(F.ax[i], a[i]));
      o.copy(i < 2 ? F.off[i] : F.tip); if (i === 2) o.multiplyScalar(GRIP.tip); o.applyQuaternion(q);
      if (i >= ab) for (const t of [0.35, 0.7, 1]) if (dist(s.copy(p).addScaledVector(o, t)) < GRIP.dick) return true;
      p.add(o);
    }
    return false;
  }
  /** close a finger from its root to its tip; every joint stops where the parts in front of it touch */
  _close(F, max, dist) {
    const a = F.a = [0, 0, 0], N = 40;
    for (let ab = 0; ab < 3; ab++) for (let k = Math.round(a[ab] / max[ab] * N) + 1; k <= N; k++) {
      const v = a.slice(); for (let i = ab; i < 3; i++) v[i] = Math.max(a[i], max[i] * k / N);
      if (this._touch(F, v, ab, dist)) break;
      a[0] = v[0]; a[1] = v[1]; a[2] = v[2];
    }
  }

  /** after the arm: the fingers (w 0..1) */
  apply(w) {
    for (const S of this.still) S.b.quaternion.slerp(S.q, w);
    for (const F of this.thumb ? [...this.fingers, this.thumb] : this.fingers) for (let i = 0; i < 3; i++) {
      _q2.copy(F.rest[i]); if (!i && F.hoch) _q2.multiply(_q.setFromAxisAngle(F.ax2, F.hoch));
      F.b[i].quaternion.slerp(_q2.multiply(_q.setFromAxisAngle(F.ax[i], F.a[i])), w);
    }
    this.hand.updateMatrixWorld(true);
  }
}

/**
 * Berechneter Griff einer Hand (seit 2026-12-29, src/data/griffe.ts; docs/haende.md). scripts/grifftest.js misst das echte Netz der Hand gegen
 * das echte Netz der Waffe: Handfläche anlegen, dann jeden Finger schließen, bis seine Haut anliegt. Hier werden die Werte nur gesetzt.
 * Werte d: [Lage der Hand im Rahmen der Waffe x, y, z, Drehung x, y, z, w, dann je Finger (Daumen, Zeige-, Mittel-, Ring-, kleiner Finger)
 * vier Winkel: seitlich, Grund-, Mittel-, Endgelenk; rechts dazu vier für den Zeigefinger neben dem Abzug].
 * Die Winkel gelten gegenüber einer Grundhaltung (basis): Ruhehaltung des Skeletts oder eine Haltung aus den Clips.
 * Im Ruhezustand des Skeletts anlegen. Handfläche: links +y, rechts −y im Rahmen der Hand.
 */
export const GRIFF_FINGER = ['thumb', 'index', 'middle', 'ring', 'pinky'];
export class Griff {
  constructor(bones, s) {
    const g = (n) => bones.get(n + '_' + s); this.s = s; this.hand = g('hand'); this.finger = []; this.still = [];
    this.ok = !!this.hand && GRIFF_FINGER.every((f) => g(f + '_01') && g(f + '_02') && g(f + '_03')); if (!this.ok) return;
    const inv = this.hand.matrixWorld.clone().invert(), P = (b) => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv), rot = (b) => { const q = Q(); _m.multiplyMatrices(inv, b.matrixWorld).decompose(V(), q, V()); return q; };
    const pn = V().set(0, s === 'l' ? 1 : -1, 0), quer = P(g('pinky_01')).sub(P(g('index_01'))).normalize();
    for (const f of GRIFF_FINGER) {
      const mc = g(f + '_metacarpal'); if (mc) this.still.push({ b: mc, q: mc.quaternion.clone() });
      const b = [1, 2, 3].map((i) => g(f + '_0' + i)), p = b.map(P), r = b.map(rot), d1 = p[1].clone().sub(p[0]).normalize(), d2 = p[2].clone().sub(p[1]).normalize(), dir = [d1, d2, d2], zu = f === 'thumb' ? quer : pn;
      this.finger.push({ b, ruhe: b.map((x) => x.quaternion.clone()), ax: dir.map((d, i) => V().crossVectors(d, zu).normalize().applyQuaternion(r[i].clone().invert())),
        ax2: (f === 'thumb' ? V().crossVectors(d1, pn) : pn.clone()).normalize().applyQuaternion(r[0].clone().invert()) });
    }
    this.pos = V(); this.rot = Q(); this.d = null; this.basis = null; this.basis2 = null;
  }
  /** Grundhaltung: q(Knochen) → Drehung oder null (Ruhehaltung) */
  haltung(q) { const f = (b, r) => (q && q(b)) || r; return { still: this.still.map((x) => f(x.b, x.q)), finger: this.finger.map((F) => F.b.map((b, i) => f(b, F.ruhe[i]))) }; }
  set(d, basis = null, basis2 = null) { this.d = this.ok && d ? d : null; if (!this.d) return; this.pos.fromArray(d, 0); this.rot.fromArray(d, 3).normalize(); this.basis = basis || this.haltung(null); this.basis2 = basis2 || this.basis; }
  /** Drehung des Gelenks j am Finger i für die Winkel a ab Stelle o. dreh: Drehung des Daumens um seine Längsachse; damit stellt er sich den Fingern gegenüber */
  gelenk(i, j, basis, a, o, out, dreh = 0) { const F = this.finger[i]; out.copy(basis.finger[i][j]); if (!j) { out.multiply(_q.setFromAxisAngle(F.ax2, a[o])); if (dreh) out.multiply(_q.setFromAxisAngle(X, dreh)); } return out.multiply(_q.setFromAxisAngle(F.ax[j], a[o + 1 + j])); }
  /** Finger setzen: w Anteil, ab 0..1 Zeigefinger am Abzug (sonst gestreckt daneben) */
  finger_(w, ab = 1) {
    const d = this.d; if (!d || w < 0.001) return;
    this.still.forEach((S, i) => S.b.quaternion.slerp(this.basis.still[i], w));
    this.finger.forEach((F, i) => { for (let j = 0; j < 3; j++) { this.gelenk(i, j, this.basis, d, 7 + i * 4, _q2, i ? 0 : d[31] || 0); if (i === 1 && ab < 0.999 && d.length > 30) _q2.slerp(this.gelenk(1, j, this.basis2, d, 27, _q3), 1 - ab); F.b[j].quaternion.slerp(_q2, w); } });
    this.hand.updateMatrixWorld(true);
  }
}
const _q3 = Q();
