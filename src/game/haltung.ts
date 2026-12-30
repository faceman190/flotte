import * as THREE from 'three';

// =====================================================================================
// Haltung: eigene Handbewegungen über den Grundbewegungen einer Figur (seit 2026-12-28, Mannschaft der „Feierabend“, docs/kasino.md).
// Die Grundbewegung (Stehen, Atmen, Gewicht verlagern) kommt weiter vom Animator (manny/MannyAnimator.js). Danach legt diese Datei an:
//  - Hände: Ziel im Raum der Figur (Handgelenk, Fingerrichtung, Handfläche), Arme über zwei Knochen gerechnet, Unterarm dreht sich mit
//  - Finger: Griffe (offen, Karte, Glas, Faust …)
//  - Rumpf und Kopf: neigen, drehen, zu einem Punkt schauen
//  - Gesicht: Lidschlag, Lächeln, Brauen, Mund beim Sprechen
// Alle Ziele laufen über gedämpfte Federn. Wechselt eine Bewegung mitten im Ablauf, gibt es deshalb keinen Sprung und kein Überblenden.
// Maße: Meter im Raum der Figur, +x ihre linke Seite, +y oben, +z nach vorn. Aufruf nach dem Animator und vor seinem finalize
// (FremdFigur.drive, Haken nach); der Animator stellt seine eigene Pose vor jedem Bild wieder her, hier sammelt sich also nichts an.
// =====================================================================================

export type V3 = [number, number, number];
/** Hand: p Handgelenk, f Richtung der Finger, n Richtung, in die die Handfläche zeigt, g Griff */
export interface Hand { p: V3; f: V3; n: V3; g: string }
/** Schlüsselbild einer Bewegung. Was fehlt, bleibt wie im Schlüsselbild davor; null = Hand hängt wieder frei. */
export interface Key { t: number; r?: Hand | null; l?: Hand | null; k?: V3; b?: V3; h?: number; e?: string[]; m?: Partial<Miene> }      // k Kopf, b Rumpf: nicken, drehen, neigen (Grad) · h Anheben auf dem Weg hierher · e Ereignisse (Gegenstände, Geräusche)
export interface Akt { n: string; d: number; keys: Key[]; loop?: boolean; blick?: number }      // blick: 1 = darf den Gast ansehen, 0 = Blick folgt nur k
export interface Miene { laecheln: number; brauen: number; ernst: number; weit: number }

type G = [number, number, number, number, number, number];      // Krümmung: Daumen, Daumen zur Handfläche, Zeige-, Mittel-, Ring-, Kleinfinger (0 gestreckt … 1 ganz gekrümmt)
export const GRIFFE: Record<string, G> = {
  offen: [0.12, 0.1, 0.14, 0.2, 0.26, 0.3], flach: [0.02, 0.0, 0.02, 0.03, 0.05, 0.06], locker: [0.2, 0.25, 0.3, 0.38, 0.44, 0.48],
  karte: [0.3, 0.75, 0.42, 0.46, 0.56, 0.62], stapel: [0.22, 0.55, 0.36, 0.42, 0.48, 0.52], marke: [0.34, 0.85, 0.5, 0.52, 0.66, 0.72],
  glas: [0.3, 0.8, 0.46, 0.5, 0.54, 0.58], becher: [0.3, 0.7, 0.36, 0.4, 0.44, 0.48], tuch: [0.4, 0.6, 0.56, 0.6, 0.64, 0.66],
  faust: [0.65, 0.6, 0.92, 0.95, 0.96, 0.96], zeig: [0.55, 0.6, 0.04, 0.8, 0.88, 0.9], daumen: [-0.6, -0.3, 0.9, 0.94, 0.95, 0.95], tipp: [0.2, 0.3, 0.3, 0.42, 0.5, 0.52], tippz: [0.25, 0.4, 0.12, 0.5, 0.6, 0.62],
};

const SEITEN = ['l', 'r'] as const;
type S = (typeof SEITEN)[number];
const FINGER = ['index', 'middle', 'ring', 'pinky'] as const;
const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const RAD = Math.PI / 180, UP = new THREE.Vector3(0, 1, 0);

/** kritisch gedämpfte Feder für ein Feld von Zahlen */
class Feder {
  x: Float32Array; v: Float32Array; z: Float32Array;
  constructor(n: number) { this.x = new Float32Array(n); this.v = new Float32Array(n); this.z = new Float32Array(n); }
  schritt(dt: number, w: number) {
    const e = Math.exp(-w * dt);
    for (let i = 0; i < this.x.length; i++) { const d = this.x[i] - this.z[i], t = (this.v[i] + w * d) * dt; this.v[i] = (this.v[i] - w * t) * e; this.x[i] = this.z[i] + (d + t) * e; }
  }
  setze() { this.x.set(this.z); this.v.fill(0); }
}

interface Arm {
  ob: THREE.Bone; un: THREE.Bone; hd: THREE.Bone; tw: { b: THREE.Bone; rest: THREE.Quaternion; k: number; ob: boolean }[];
  lu: number; ll: number; u0: THREE.Vector3; l0: THREE.Vector3; n0: THREE.Vector3; qU: THREE.Quaternion; qL: THREE.Quaternion; qH: THREE.Quaternion; hLok: THREE.Quaternion; uLok: THREE.Quaternion;
  f0: THREE.Vector3; p0: THREE.Vector3; finger: { b: THREE.Bone; rest: THREE.Quaternion; ax: THREE.Vector3; max: number; i: number }[]; daumen: { b: THREE.Bone; rest: THREE.Quaternion; ax: THREE.Vector3; ax2: THREE.Vector3 | null; max: number }[];
  fed: Feder; gew: number; gewV: number; frisch: boolean;      // fed: p(3) f(3) n(3) Griff(6)
}

const A = v(), B = v(), C = v(), D = v(), E = v(), Fv = v(), Nv = v(), Pv = v(), Qa = q(), Qb = q(), Qc = q(), Qd = q(), Qe = q(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
const basis = (d: THREE.Vector3, n: THREE.Vector3, out: THREE.Quaternion) => { C.crossVectors(d, n).normalize(); D.crossVectors(C, d).normalize(); M.makeBasis(d, D, C); return out.setFromRotationMatrix(M); };

export class Haltung {
  private b: Record<string, THREE.Bone> = {};
  private arm = {} as Record<S, Arm>;
  private rumpf = new Feder(3); private kopf = new Feder(3); private blickF = new Feder(2); private mi = new Feder(4);
  private akt: Akt | null = null; private t = 0; private ereignis = 0;
  private naechste: Akt[] = [];
  private lid = 2; private lidT = -1; private rede = { t: 0, d: 0, txt: '' }; private mund = [0, 0, 0];
  private neig = 0; private dreh = 0; private gewBlick = 0; private vorn: THREE.Vector3;
  /** Punkt, den die Figur ansieht (Weltkoordinaten), null = geradeaus */
  blick: THREE.Vector3 | null = null;
  /** Grundstimmung des Gesichts */
  miene: Miene = { laecheln: 0.25, brauen: 0, ernst: 0, weit: 0 };
  /** Bewegung zu Ende und nichts in der Schlange: hier kommt die nächste her */
  weiter: (() => Akt | null) | null = null;
  onEreignis: ((e: string) => void) | null = null;
  /** eine neue Bewegung beginnt (auch: null = keine mehr) */
  onAkt: ((neu: Akt | null, alt: Akt | null) => void) | null = null;
  /** Lautstärke der laufenden Aufnahme 0..1 (−1: keine Aufnahme, der Mund folgt nur dem Text) */
  pegel: () => number = () => -1;

  constructor(public root: THREE.Object3D) {
    root.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    root.traverse((o: any) => { if (o.isBone) this.b[o.name] = o; });
    // Ruhehaltung (A-Haltung): Das Skelett kommt frisch aus figur.ts neuesSkelett() und ist noch nicht bewegt worden
    const rm = (n: string) => new THREE.Matrix4().multiplyMatrices(inv, this.b[n].matrixWorld);
    const rp = (n: string) => v().setFromMatrixPosition(rm(n)), rq = (n: string) => { const o = q(); rm(n).decompose(A, o, B); return o; };
    const lok = (n: string) => { const p = this.b[n].parent!.name; return rq(p).invert().multiply(rq(n)); };
    this.vorn = new THREE.Vector3(0, 0, 1).applyQuaternion(rq('head').invert());      // Blickrichtung des Kopfes in seinem eigenen Raum: In der Ruhehaltung schaut er nach +z
    for (const s of SEITEN) {
      const S0 = rp('upperarm_' + s), L0 = rp('lowerarm_' + s), H0 = rp('hand_' + s), u0 = L0.clone().sub(S0), l0 = H0.clone().sub(L0), lu = u0.length(), ll = l0.length(); u0.normalize(); l0.normalize();
      const n0 = v().crossVectors(u0, l0).normalize(), hq = rq('hand_' + s), hi = hq.clone().invert();
      const f0 = rp('middle_01_' + s).sub(H0).normalize(), pn = v().crossVectors(rp('index_01_' + s).sub(H0), rp('pinky_01_' + s).sub(H0)).normalize();
      if (pn.x * (s === 'l' ? -1 : 1) - pn.y * 0.5 < 0) pn.negate();      // in der A-Haltung zeigt die Handfläche zum Körper und nach unten
      const finger: Arm['finger'] = [], daumen: Arm['daumen'] = [];
      const maxF = [1.25, 1.65, 1.1];
      FINGER.forEach((f, i) => { for (let g = 1; g <= 3; g++) { const n = `${f}_0${g}_${s}`; if (!this.b[n]) continue; const dir = g < 3 ? rp(`${f}_0${g + 1}_${s}`).sub(rp(n)).normalize() : rp(n).sub(rp(`${f}_0${g - 1}_${s}`)).normalize(); const ax = v().crossVectors(dir, pn).normalize().applyQuaternion(rq(n).invert()); finger.push({ b: this.b[n], rest: lok(n), ax, max: maxF[g - 1], i: i + 2 }); } });
      for (let g = 1; g <= 3; g++) { const n = `thumb_0${g}_${s}`, dir = g < 3 ? rp(`thumb_0${g + 1}_${s}`).sub(rp(n)).normalize() : rp(n).sub(rp(`thumb_02_${s}`)).normalize(), quer = rp('pinky_01_' + s).sub(rp('index_01_' + s)).normalize(), qi = rq(n).invert(); daumen.push({ b: this.b[n], rest: lok(n), ax: v().crossVectors(dir, quer).normalize().applyQuaternion(qi), ax2: g === 1 ? v().crossVectors(dir, pn).normalize().applyQuaternion(qi) : null, max: [0.35, 0.8, 0.9][g - 1] }); }
      const tw: Arm['tw'] = []; for (const [n, k, o] of [['lowerarm_twist_01_', 0.72, false], ['lowerarm_twist_02_', 0.36, false], ['upperarm_twist_01_', -0.7, true], ['upperarm_twist_02_', -0.3, true]] as [string, number, boolean][]) if (this.b[n + s]) tw.push({ b: this.b[n + s], rest: lok(n + s), k, ob: o });
      this.arm[s] = { ob: this.b['upperarm_' + s], un: this.b['lowerarm_' + s], hd: this.b['hand_' + s], tw, lu, ll, u0, l0, n0, qU: rq('upperarm_' + s), qL: rq('lowerarm_' + s), qH: hq, hLok: lok('hand_' + s), uLok: lok('upperarm_' + s),
        f0: f0.applyQuaternion(hi), p0: pn.clone().applyQuaternion(hi), finger, daumen, fed: new Feder(15), gew: 0, gewV: 0, frisch: true };
    }
  }

  /** dieselbe Haltung an ein anderes, schon bewegtes Skelett mit gleichen Knochen hängen (eigene Figur: Die Ruhehaltung kommt von einem frischen) */
  umhaengen(sk: THREE.Object3D) {
    const b: Record<string, THREE.Bone> = {}; sk.traverse((o: any) => { if (o.isBone) b[o.name] = o; }); const n = (x: THREE.Bone) => b[x.name] || x;
    this.b = b; this.root = sk; for (const s of SEITEN) { const a = this.arm[s]; a.ob = n(a.ob); a.un = n(a.un); a.hd = n(a.hd); for (const l of [a.tw, a.finger, a.daumen] as { b: THREE.Bone }[][]) for (const e of l) e.b = n(e.b); }
  }
  /** nur Arme und Hände (eigene Figur in der Ich-Sicht): Rumpf, Kopf und Gesicht bleiben bei der Grundbewegung */
  nurArme(dt: number) { dt = Math.min(dt, 0.1); this.t += dt; this.ziele(dt); for (const s of SEITEN) { this.arm[s].fed.schritt(dt, 15); this.armStellen(s); } }

  /** Beine wie auf einem Stuhl: Oberschenkel nach vorn, Unterschenkel hängen, Rücken fast gerade */
  sitzen() {
    for (const s of SEITEN) {
      const sg = s === 'l' ? 1 : -1, o = this.b['thigh_' + s], u = this.b['calf_' + s], fu = this.b['foot_' + s]; if (!o || !u || !fu) continue;
      const richte = (b: THREE.Bone, kind: THREE.Bone, z: THREE.Vector3) => { this.lage(b, M); A.setFromMatrixPosition(M); this.lage(kind, M); B.setFromMatrixPosition(M).sub(A).normalize(); this.drehe(b, new THREE.Quaternion().setFromUnitVectors(B, z.normalize())); };
      this.mq(fu, Qb); const fuss = Qb.clone(); richte(o, u, new THREE.Vector3(sg * 0.16, -0.12, 1)); richte(u, fu, new THREE.Vector3(sg * 0.02, -1, -0.1)); this.setzeQ(fu, fuss, 1);
    }
  }

  // ---------- Ablauf ----------
  get laeuft() { return this.akt; }
  get frei() { return !this.akt || !!this.akt.loop; }
  /** Bewegung sofort beginnen (die Federn fangen den Wechsel ab) */
  spiele(a: Akt, danach: Akt[] = []) { this.onAkt?.(a, this.akt); this.akt = a; this.t = 0; this.ereignis = 0; this.naechste = danach.slice(); }
  /** hinter die laufende Bewegung stellen */
  dann(a: Akt) { if (!this.akt) this.spiele(a); else this.naechste.push(a); }
  /** Mund und Mimik für einen gesprochenen Satz */
  sprich(txt: string, d: number) { this.rede = { t: 0, d, txt: txt.toLowerCase().replace(/[^a-zäöüß ,.!?]/g, '') }; }
  schweig() { this.rede.d = Math.min(this.rede.d, this.rede.t + 0.1); }
  get spricht() { return this.rede.t < this.rede.d; }

  // Pose einer Bewegung zur Zeit t in die Ziele der Federn schreiben
  private ziele(dt: number) {
    let a = this.akt; const vorher = a;
    if (a && this.t >= a.d) {
      if (this.naechste.length) { a = this.akt = this.naechste.shift()!; this.t = 0; this.ereignis = 0; }
      else if (a.loop) { this.t %= a.d; this.ereignis = 0; const w = this.weiter?.(); if (w) { a = this.akt = w; this.t = 0; } }
      else { a = this.akt = this.weiter?.() || null; this.t = 0; this.ereignis = 0; }
    }
    if (!a) { a = this.akt = this.weiter?.() || null; this.t = 0; this.ereignis = 0; }
    if (a !== vorher) this.onAkt?.(a, vorher);
    const K = a?.keys || [], t = this.t;
    for (; a && this.ereignis < K.length && K[this.ereignis].t <= t; this.ereignis++) for (const e of K[this.ereignis].e || []) this.onEreignis?.(e);
    // je Kanal: letzter Schlüssel davor und nächster danach, der den Kanal nennt
    const paar = (ch: 'r' | 'l' | 'k' | 'b'): [Key | null, Key | null] => {
      let vor: Key | null = null, nach: Key | null = null;
      for (const k of K) { if (k[ch] === undefined) continue; if (k.t <= t) vor = k; else { nach = k; break; } }
      return [vor, nach];
    };
    const weich = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
    for (const s of SEITEN) {
      const ar = this.arm[s], [vo, na] = paar(s), ha = vo?.[s], hb = na?.[s], z = ar.fed.z;
      const h = ha || hb || null, an = !!(ha || (hb && (!vo || na!.t - t < 0.35)));
      if (h) {
        const u = ha && hb ? weich(clamp((t - vo!.t) / Math.max(1e-3, na!.t - vo!.t), 0, 1)) : 0, H2 = hb || h, H1 = ha || h;
        for (let i = 0; i < 3; i++) { z[i] = H1.p[i] + (H2.p[i] - H1.p[i]) * u; z[3 + i] = H1.f[i] + (H2.f[i] - H1.f[i]) * u; z[6 + i] = H1.n[i] + (H2.n[i] - H1.n[i]) * u; }
        if (ha && hb && na!.h) z[1] += na!.h * 4 * u * (1 - u);
        const g1 = GRIFFE[H1.g] || GRIFFE.offen, g2 = GRIFFE[H2.g] || g1, ug = u < 0.5 ? 0 : (u - 0.5) * 2; for (let i = 0; i < 6; i++) z[9 + i] = g1[i] + (g2[i] - g1[i]) * ug;
      }
      const w = 9, d = ar.gew - (an ? 1 : 0), e = Math.exp(-w * dt), q0 = (ar.gewV + w * d) * dt; ar.gewV = (ar.gewV - w * q0) * e; ar.gew = clamp((an ? 1 : 0) + (d + q0) * e, 0, 1);
      if (ar.gew < 0.004 && !an) ar.frisch = true;
      if (ar.frisch && an) { ar.fed.setze(); ar.frisch = false; }
    }
    for (const [ch, F] of [['k', this.kopf], ['b', this.rumpf]] as ['k' | 'b', Feder][]) {
      const [vo, na] = paar(ch), x = vo?.[ch] || [0, 0, 0], y = na?.[ch] || x, u = na ? weich(clamp((t - (vo?.t || 0)) / Math.max(1e-3, na.t - (vo?.t || 0)), 0, 1)) : 0;
      for (let i = 0; i < 3; i++) F.z[i] = x[i] + (y[i] - x[i]) * u;
    }
    let m: Partial<Miene> = {}; for (const k of K) if (k.t <= t && k.m) m = k.m;
    const mi = { ...this.miene, ...m }; this.mi.z.set([mi.laecheln, mi.brauen, mi.ernst, mi.weit]);
    return a;
  }

  // ---------- Rechnen ----------
  // Lage eines Knochens im Raum der Figur (den Weg von der Wurzel her neu gerechnet, weil sich darüber gerade etwas geändert hat)
  private lage(b: THREE.Object3D, m: THREE.Matrix4) { M2.identity(); m.identity(); for (let o: THREE.Object3D | null = b; o && o !== this.root; o = o.parent) { M2.compose(o.position, o.quaternion, o.scale); m.premultiply(M2); } return m; }
  private mq(b: THREE.Object3D, out: THREE.Quaternion) { out.identity(); for (let o: THREE.Object3D | null = b; o && o !== this.root; o = o.parent) out.premultiply(o.quaternion); return out; }
  // Knochen im Raum der Figur zusätzlich drehen
  private drehe(b: THREE.Object3D, r: THREE.Quaternion) { this.mq(b.parent!, Qe); b.quaternion.premultiply(Qe.clone().invert().multiply(Qd.copy(r)).multiply(Qe)); }
  private setzeQ(b: THREE.Bone, ziel: THREE.Quaternion, w: number) { this.mq(b.parent!, Qe); Qd.copy(Qe).invert().multiply(ziel); if (w > 0.999) b.quaternion.copy(Qd); else b.quaternion.slerp(Qd, w); }

  schritt(dt: number) {
    dt = Math.min(dt, 0.1); this.t += dt;
    const a = this.ziele(dt);
    for (const s of SEITEN) this.arm[s].fed.schritt(dt, 15);
    this.rumpf.schritt(dt, 7); this.mi.schritt(dt, 8);
    // Rumpf: auf fünf Wirbel verteilt
    const r = this.rumpf.x, eu = new THREE.Euler();
    if (Math.abs(r[0]) + Math.abs(r[1]) + Math.abs(r[2]) > 0.05) for (const [n, k] of [['spine_01', 0.16], ['spine_02', 0.22], ['spine_03', 0.24], ['spine_04', 0.22], ['spine_05', 0.16]] as [string, number][]) { eu.set(r[0] * k * RAD, r[1] * k * RAD, r[2] * k * RAD, 'YXZ'); this.drehe(this.b[n], Qa.setFromEuler(eu).clone()); }
    // Reicht ein Arm nicht bis an sein Ziel, beugt sich der Rumpf vor und dreht die Schulter hin
    let fehlt = 0, seite = 0;
    for (const s of SEITEN) { const ar = this.arm[s]; if (ar.gew < 0.3) continue; this.lage(ar.ob, M); A.setFromMatrixPosition(M); const x = ar.fed.x, L = Math.hypot(x[0] - A.x, x[1] - A.y, x[2] - A.z) - (ar.lu + ar.ll) * 0.965; if (L > fehlt) { fehlt = L; seite = s === 'l' ? -1 : 1; } }
    const soll = clamp(fehlt * 150, 0, 26); this.neig += (soll - this.neig) * (1 - Math.exp(-dt * 9)); this.dreh += (seite * clamp(fehlt * 60, 0, 12) - this.dreh) * (1 - Math.exp(-dt * 7));
    if (this.neig > 0.1) for (const [n, k] of [['spine_01', 0.24], ['spine_02', 0.26], ['spine_03', 0.24], ['spine_04', 0.16], ['spine_05', 0.1]] as [string, number][]) { eu.set(this.neig * k * RAD, this.dreh * k * RAD, 0, 'YXZ'); this.drehe(this.b[n], Qa.setFromEuler(eu).clone()); }
    this.kopfStellen(dt, a);
    for (const s of SEITEN) this.armStellen(s);
    this.gesicht(dt);
  }

  private kopfStellen(dt: number, a: Akt | null) {
    const kb = this.b.head; this.lage(kb, M); const hp = A.setFromMatrixPosition(M);
    let ziel = 0; const darf = a?.blick ?? 1;
    if (this.blick && darf > 0) {
      const p = this.root.worldToLocal(B.copy(this.blick)).sub(hp); p.y -= 0.07;
      const yaw = Math.atan2(p.x, p.z) / RAD, pit = -Math.atan2(p.y, Math.hypot(p.x, p.z)) / RAD;
      if (Math.abs(yaw) < 115) { ziel = darf; this.blickF.z[0] = clamp(yaw, -68, 68); this.blickF.z[1] = clamp(pit, -25, 30); }
    }
    this.gewBlick += (ziel - this.gewBlick) * (1 - Math.exp(-dt * 4)); this.blickF.schritt(dt, 6.5); this.kopf.schritt(dt, 10);
    // Mit Blick: Ausrichtung des Kopfes statt der Grundbewegung (ein Teil davon bleibt als Leben). Ohne: nur die Drehung der Bewegung dazu.
    const g = this.gewBlick, k = this.kopf.x, eu = new THREE.Euler();
    const yaw = this.blickF.x[0] * g, brust = clamp(yaw * 0.22, -14, 14);
    if (Math.abs(brust) > 0.1) { eu.set(0, brust * RAD / 3, 0); Qa.setFromEuler(eu); for (const n of ['spine_03', 'spine_04', 'spine_05']) this.drehe(this.b[n], Qa.clone()); }
    this.mq(kb, Qb);
    const vor = C.copy(this.vorn).applyQuaternion(Qb), ist = [Math.atan2(vor.x, vor.z) / RAD, -Math.asin(clamp(vor.y, -1, 1)) / RAD];
    const dy = (this.blickF.x[0] - ist[0] * 0.85) * g + k[1], dp = (this.blickF.x[1] - ist[1] * 0.85) * g + k[0];
    for (const [n, w] of [['neck_01', 0.28], ['neck_02', 0.27], ['head', 0.45]] as [string, number][]) { eu.set(dp * w * RAD, dy * w * RAD, k[2] * w * RAD, 'YXZ'); this.drehe(this.b[n], Qa.setFromEuler(eu).clone()); }
  }

  private armStellen(s: S) {
    const ar = this.arm[s], w = ar.gew; if (w < 0.004) return;
    const x = ar.fed.x, sg = s === 'l' ? 1 : -1;
    // Schulter hebt sich mit, wenn die Hand hoch oder weit vorn ist
    const cl = this.b['clavicle_' + s], heb = clamp((x[1] - 1.32) * 38, 0, 16) * w, vorz = clamp((x[2] - 0.36) * 40, 0, 12) * w;
    if (heb + vorz > 0.2) { this.drehe(cl, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -sg * vorz * RAD, sg * heb * RAD))); }
    this.lage(ar.ob, M); const Sp = Pv.setFromMatrixPosition(M).clone(), T = new THREE.Vector3(x[0], x[1], x[2]), d = T.clone().sub(Sp); let L = d.length(); const max = (ar.lu + ar.ll) * 0.992, min = 0.16;
    if (L > max) { d.multiplyScalar(max / L); L = max; T.copy(Sp).add(d); } else if (L < min) { d.multiplyScalar(min / L); L = min; T.copy(Sp).add(d); }
    d.divideScalar(L);
    // Ellbogen: nach unten, etwas nach außen und hinten; je höher die Hand, desto weiter außen
    const pol = new THREE.Vector3(sg * (0.42 + clamp((T.y - 1.15) * 0.9, 0, 0.7)), -1, -0.42); pol.addScaledVector(d, -pol.dot(d)).normalize();
    const ca = clamp((ar.lu * ar.lu + L * L - ar.ll * ar.ll) / (2 * ar.lu * L), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const El = Sp.clone().addScaledVector(d, ar.lu * ca).addScaledVector(pol, ar.lu * sa), dU = El.clone().sub(Sp).normalize(), dL = T.clone().sub(El).normalize();
    const n = new THREE.Vector3().crossVectors(dU, dL); if (n.lengthSq() < 1e-6) n.crossVectors(dU, UP); n.normalize();
    // Ruhelage → Ziel: Knochenrichtung und Beugeachse aufeinander drehen
    const qU = basis(dU, n, q()).multiply(basis(ar.u0, ar.n0, q()).invert()).multiply(ar.qU), qL = basis(dL, n, q()).multiply(basis(ar.l0, ar.n0, q()).invert()).multiply(ar.qL);
    this.mq(cl, Qb); const twU = this.twist(qU, Qc.copy(Qb).multiply(ar.uLok), dU);
    this.setzeQ(ar.ob, qU, w); this.setzeQ(ar.un, qL, w);
    // Hand: Fingerrichtung und Handfläche
    const f = Fv.set(x[3], x[4], x[5]).normalize().clone(), p = Nv.set(x[6], x[7], x[8]); p.addScaledVector(f, -p.dot(f)); if (p.lengthSq() < 1e-5) p.set(0, -1, 0); p.normalize();
    const qH = basis(f, p.clone(), q()).multiply(basis(ar.f0, ar.p0, q()).invert());
    const twL = this.twist(qH, Qc.copy(qL).multiply(ar.hLok), dL);
    for (const t of ar.tw) { const ax = t.ob ? dU : dL, el = t.ob ? qU : qL; const z = new THREE.Quaternion().setFromAxisAngle(ax, (t.ob ? twU : twL) * t.k).multiply(Qa.copy(el).multiply(t.rest)); this.setzeQ(t.b, z, w); }
    this.setzeQ(ar.hd, qH, w);
    for (const g of ar.finger) { Qa.copy(g.rest).multiply(Qb.setFromAxisAngle(g.ax, x[9 + g.i] * g.max)); g.b.quaternion.slerp(Qa, w); }
    for (const g of ar.daumen) { Qa.copy(g.rest); if (g.ax2) Qa.multiply(Qb.setFromAxisAngle(g.ax2, x[10] * 0.75)); Qa.multiply(Qb.setFromAxisAngle(g.ax, x[9] * g.max)); g.b.quaternion.slerp(Qa, w); }
  }
  // Drehung von b nach a um die Achse ax (rad)
  private twist(a: THREE.Quaternion, b: THREE.Quaternion, ax: THREE.Vector3) { const d = Qa.copy(b).invert().premultiply(a), t = 2 * Math.atan2(d.x * ax.x + d.y * ax.y + d.z * ax.z, d.w); return Math.atan2(Math.sin(t), Math.cos(t)); }

  // ---------- Gesicht ----------
  private netze: { d: Record<string, number>; i: number[] }[] = []; private netzN = -1;
  private gesicht(dt: number) {
    if (this.netzN !== this.root.children.length) { this.netzN = this.root.children.length; this.netze = []; this.root.traverse((o: any) => { if (o.isSkinnedMesh && o.morphTargetDictionary && o.morphTargetInfluences && 'mimik_kiefer_auf' in o.morphTargetDictionary) this.netze.push({ d: o.morphTargetDictionary, i: o.morphTargetInfluences }); }); }
    this.lid -= dt; if (this.lid < 0) { this.lid = 2.2 + Math.random() * 4.2; this.lidT = 0; }
    let zu = 0; if (this.lidT >= 0) { this.lidT += dt; const u = this.lidT / 0.17; zu = u < 0.4 ? u / 0.4 : Math.max(0, 1 - (u - 0.4) / 0.6); if (u >= 1) this.lidT = -1; }
    // Mund: Der Text läuft gleichmäßig über die Dauer; Selbstlaute öffnen, m/b/p schließen, o/u spitzen, e/i breit. Mit Aufnahme bestimmt deren Lautstärke, wie weit.
    let auf = 0, breit = 0, spitz = 0; const R = this.rede;
    if (R.t < R.d) {
      const c = R.txt[Math.floor(R.t / R.d * R.txt.length)] || ' ', pg = this.pegel(), k = pg < 0 ? 1 : clamp(pg * 1.6, 0, 1.15);
      if (/[aä]/.test(c)) { auf = 0.62; breit = 0.15; } else if (/[eiy]/.test(c)) { auf = 0.3; breit = 0.5; } else if (/[oö]/.test(c)) { auf = 0.42; spitz = 0.5; } else if (/[uüw]/.test(c)) { auf = 0.2; spitz = 0.65; } else if (/[mbp ,.!?]/.test(c)) auf = 0; else auf = 0.17;
      auf *= k; breit *= Math.min(1, k + 0.2); spitz *= Math.min(1, k + 0.2); R.t += dt;
    }
    const kk = 1 - Math.exp(-dt * 17); this.mund[0] += (auf - this.mund[0]) * kk; this.mund[1] += (breit - this.mund[1]) * kk; this.mund[2] += (spitz - this.mund[2]) * kk;
    const [la, br, er, we] = this.mi.x, W: Record<string, number> = { mimik_blinzeln_L: zu, mimik_blinzeln_R: zu, mimik_laecheln_L: la, mimik_laecheln_R: la * 0.92, mimik_wangen_auf: la * 0.45, mimik_kiefer_auf: this.mund[0] * 0.55, mimik_mund_breit: this.mund[1] * 0.6, mimik_mund_spitz: this.mund[2] * 0.7, mimik_brauen_hoch: Math.max(0, br) + this.mund[0] * 0.12, mimik_brauen_runter: Math.max(er, -br), mimik_augen_weit: we };
    for (const n of this.netze) for (const k in W) { const x = n.d[k]; if (x !== undefined) n.i[x] = W[k]; }
  }
  /** Achsen der Hand in ihrem Knochen: y Daumenseite, z aus der Handfläche heraus, −x (rechts) bzw. +x (links) zu den Fingerspitzen */
  rahmen(s: S) { const a = this.arm[s], n = a.p0.clone().addScaledVector(a.f0, -a.p0.dot(a.f0)).normalize(), u = new THREE.Vector3().crossVectors(a.f0, n).multiplyScalar(s === 'r' ? 1 : -1); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(u, n), u, n)); }
  /** Lage einer Hand im Raum der Figur (für Tests) */
  handOrt(s: S) { this.lage(this.arm[s].hd, M); return new THREE.Vector3().setFromMatrixPosition(M).toArray(); }
  knochen(n: string) { return this.b[n]; }
}
