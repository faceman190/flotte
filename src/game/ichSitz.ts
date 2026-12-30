import * as THREE from 'three';
import { mannyBase } from './mannyAvatar';
import { neuesSkelett } from './figur';
import { Haltung, type Akt, type Hand, type Key, type V3 } from './haltung';

// =====================================================================================
// Eigener Körper mit eigenen Händen (seit 30.12.2026): am Spieltisch auf dem Stuhl (kasinoSitz.ts) und mit einem Glas in der Hand (trinken.ts).
// Es ist die gewohnte eigene Figur (mannyAvatar.ts). Nach ihrer Grundbewegung stellt haltung.ts Arme und Finger; im Sitzen kommen die Beine dazu.
// Ziele der Hände sind Punkte in der Welt. Raum der Figur: +x ihre linke Seite, +y oben, +z nach vorn.
// =====================================================================================
let H: Haltung | null = null, laedt = false, an: THREE.Object3D | null = null;
/** Haltung der eigenen Figur; null, solange Figur oder Skelett laden */
export function ichHaltung(): Haltung | null {
  const m = mannyBase()?.model as THREE.Object3D | undefined; if (!m) return null;
  if (!H) { if (!laedt) { laedt = true; void neuesSkelett().then(s => { laedt = false; if (s) H = new Haltung(s); }); } return null; }
  if (an !== m) { H.umhaengen(m); an = m; } return H;
}

interface Sitzplatz { feld: THREE.Group; auge: THREE.Vector3; blick: THREE.Vector3; steht?: boolean }
let platz: Sitzplatz | null = null, ruhe: [THREE.Vector3, THREE.Vector3] | null = null;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3();
export function ichSitz(s: Sitzplatz, links: THREE.Vector3, rechts: THREE.Vector3) { platz = s; ruhe = [links, rechts]; }
export function ichSitzAus() { platz = null; ruhe = null; akt = null; H?.spiele({ n: 'leer', d: 0.01, keys: [] }); }

// Weg einer Hand: Handgelenk so weit vom Ziel, dass die Fingerspitzen dort ankommen
const f1: V3 = [0.12, -0.62, 0.78], n1: V3 = [0.1, -0.78, -0.62];
const greif = (p: THREE.Vector3, g: string, hoch = 0): Hand => { const F = 0.135, N = 0.042, l = Math.hypot(...f1), k = Math.hypot(...n1); return { p: [p.x - f1[0] / l * F - n1[0] / k * N, p.y - f1[1] / l * F - n1[1] / k * N + hoch, p.z - f1[2] / l * F - n1[2] / k * N], f: f1, n: n1, g }; };
let akt: { bau: (r: THREE.Object3D) => Akt } | null = null, offen: (() => void)[] = [];
/** ausstehende Schritte sofort erledigen (eine neue Handbewegung beginnt) */
function fertig() { const l = offen; offen = []; for (const f of l) f(); }
const lokal = (r: THREE.Object3D, w: THREE.Vector3) => r.worldToLocal(_n.copy(w)).clone();
export const handDa = () => !!H && !!platz && !!an;
/** rechte Hand holt etwas bei von und legt es bei nach ab (Weltpunkte). nimm und leg laufen im passenden Augenblick */
export function handLegt(von: THREE.Vector3, nach: THREE.Vector3, nimm: () => void, leg: () => void) {
  fertig(); if (!handDa()) { nimm(); setTimeout(leg, 160); return; }
  offen = [nimm, leg]; const eins = (i: number) => { const f = i ? leg : nimm; if (offen.includes(f)) { offen = offen.filter(x => x !== f); f(); } };
  akt = { bau: r => { const a = lokal(r, von), b = lokal(r, nach); return { n: 'legen', d: 1.25, keys: [{ t: 0, r: greif(a, 'offen', 0.035) }, { t: 0.16, r: greif(a, 'marke', 0.004), e: ['0'] }, { t: 0.45, r: greif(b, 'marke', 0.006), h: 0.045 }, { t: 0.5, r: greif(b, 'offen', 0.012), e: ['1'] }, { t: 1.2, r: ruhR(r), h: 0.02 }] as Key[] }; } };
  H!.onEreignis = e => eins(+e);
}
/** Zeichen an den Geber: klopfen (Karte), wischen (halten) */
export function handZeichen(art: 'karte' | 'halt', ort: THREE.Vector3, jetzt: () => void) {
  fertig(); if (!handDa()) { jetzt(); return; } offen = [jetzt];
  akt = { bau: r => { const p = lokal(r, ort), k: Key[] = art === 'karte'
    ? [{ t: 0, r: greif(p, 'zeig', 0.05) }, { t: 0.16, r: greif(p, 'zeig', 0.008), e: ['j'] }, { t: 0.3, r: greif(p, 'zeig', 0.045) }, { t: 0.42, r: greif(p, 'zeig', 0.008) }, { t: 0.56, r: greif(p, 'zeig', 0.04) }, { t: 1.2, r: ruhR(r) }]
    : [0, 1, 2, 3].map(i => ({ t: 0.05 + i * 0.17, r: { p: [p.x + (i % 2 ? 0.07 : -0.05), p.y + 0.06, p.z - 0.12] as V3, f: [0.1, -0.15, 1] as V3, n: [0, -1, -0.1] as V3, g: 'flach' }, ...(i === 1 ? { e: ['j'] } : {}) })).concat([{ t: 1.25, r: ruhR(r) }] as any) as Key[];
    return { n: 'zeichen', d: 1.3, keys: k }; } };
  H!.onEreignis = () => fertig();
}
const ruhHand = (r: THREE.Object3D, w: THREE.Vector3, s: number): Hand => { const p = lokal(r, w); return { p: [p.x, p.y + 0.045, p.z - 0.1], f: [s * -0.32, -0.12, 1], n: [s * 0.1, -1, -0.1], g: 'offen' }; };
const _w = new THREE.Vector3();
const ruhR = (r: THREE.Object3D) => ruhHand(r, platz!.feld.localToWorld(_w.copy(ruhe![1])), -1), ruhL = (r: THREE.Object3D) => ruhHand(r, platz!.feld.localToWorld(_w.copy(ruhe![0])), 1);
/** nach driveAvatar: Beine auf den Stuhl, Hals unter das Auge, Kopf weg, Arme zu ihren Zielen */
export function ichSitzFigur(dt: number) {
  const h = ichHaltung(), m = an; if (!h || !m || !platz || !m.parent) return false;
  const kopf = h.knochen('head'), hals = h.knochen('neck_01'); kopf.scale.setScalar(0.001); if (!platz.steht) h.sitzen();
  m.parent.updateWorldMatrix(true, false); m.updateMatrixWorld(true);
  platz.feld.updateWorldMatrix(true, false); platz.feld.localToWorld(_a.copy(platz.auge)); platz.feld.localToWorld(_b.copy(platz.blick)); _b.sub(_a).setY(0).normalize(); _a.addScaledVector(_b, -0.085); _a.y -= 0.175;
  hals.getWorldPosition(_b); _a.sub(_b); m.getWorldPosition(_b).add(_a); m.parent.worldToLocal(_b); m.position.copy(_b); m.updateMatrixWorld(true);
  if (akt) { const a = akt.bau(m); akt = null; a.keys = a.keys.map(k => (k.t === 0 ? { ...k, l: ruhL(m) } : k)); h.spiele(a); }
  else if (!h.laeuft || h.laeuft.n === 'leer') h.spiele({ n: 'ruhe', d: 60, loop: true, keys: [{ t: 0, r: ruhR(m), l: ruhL(m) }] });
  h.nurArme(dt); m.updateMatrixWorld(true); return true;
}
/** Ort der rechten Fingerspitzen in der Welt (etwas, das zwischen Daumen und Zeigefinger steckt) */
export function handSpitze(out: THREE.Vector3): boolean { if (!H || !platz || !an) return false; H.knochen('thumb_03_r').getWorldPosition(out); H.knochen('index_03_r').getWorldPosition(_b); out.lerp(_b, 0.55); return true; }
/** Blickrichtung des Stuhls und Ort der Figur im Raum r */
export function ichSitzLage(r: THREE.Object3D, out: { x: number; y: number; z: number; yaw: number }): boolean {
  if (!platz) return false; platz.feld.updateWorldMatrix(true, false); platz.feld.localToWorld(_a.copy(platz.auge)); platz.feld.localToWorld(_b.copy(platz.blick)); r.worldToLocal(_a); r.worldToLocal(_b); out.x = _a.x; out.z = _a.z; out.y = 0; out.yaw = Math.atan2(-(_b.x - _a.x), -(_b.z - _a.z)); return true;
}
