import * as THREE from 'three';
import { SHIPS, type ShipId } from '../data/ships';
import { modelFrame, setAufzug } from '../models/gltfShips';
import { sfx, snd } from '../core/audio';

// =====================================================================================
// Aufzug an Bord (seit 2026-12-23, Krake: Laderaum, Hauptdeck, Minendeck). Nutzer: „mache dir Gedanken über den Aufzug, wie der funktioniert
// für die verschiedenen Decks“.
//  - Eine Bühne läuft an vier Zahnstangen im Schacht. Sie hält genau auf der Bodenhöhe jedes Decks.
//  - Je Deck zweiflügelige Schiebetüren: offen nur dort, wo die Bühne steht, sonst zu und nicht begehbar. Niemand fällt in den Schacht.
//  - Fahrt: Türen zu (warten, solange jemand in der Tür steht) → fahren (sanft an und ab) → Türen auf.
//  - Bedienen: Pult auf der Bühne mit [E] (vom Hauptdeck dorthin, wohin man blickt: nach oben schauen = hinauf), Zifferntasten 1 bis 3 fahren
//    direkt zum Deck. Neben jeder Tür hängt eine Ruftafel [E].
//  - Der Aufzug läuft bei jedem Spieler für sich (wird nicht übers Netz abgeglichen).
// Alle Maße in den Koordinaten der GLB-Datei (Nase +Z, x nach Backbord), aus expedition-tern/krake/krake-gelenke.json.
// =====================================================================================
type Kasten = [number, number, number, number];      // x0, x1, z0, z1
interface Halt { dy: number; n: string; tueren: Kasten[]; stege: Kasten[]; tafeln: number[][] }
interface Def { top: number; flaeche: Kasten; pult: Kasten; pultSpot: number[]; halte: Halt[] }
const SEITEN: Kasten[] = [[2.42, 2.86, 4.4, 6.2], [-2.86, -2.42, 4.4, 6.2]], STEGE: Kasten[] = [[1.6, 3.5, 4.78, 5.82], [-3.5, -1.6, 4.78, 5.82]];
const DEF: Record<string, Def> = {
  Krake: {
    top: -1.55, flaeche: [-1.7, 1.7, 3.62, 7.0], pult: [-0.45, 0.45, 3.2, 4.1], pultSpot: [0, -1.55, 4.1],
    halte: [
      { dy: -3.0, n: 'Laderaum', tueren: SEITEN, stege: STEGE, tafeln: [[3.35, -4.6, 3.95], [-3.35, -4.6, 3.95]] },
      { dy: 0, n: 'Hauptdeck', tueren: [[-0.9, 0.9, 7.82, 8.26]], stege: [[-0.52, 0.52, 6.9, 8.75]], tafeln: [[-1.12, -1.6, 9.35]] },
      { dy: 3.35, n: 'Minendeck', tueren: SEITEN, stege: STEGE, tafeln: [[3.06, 1.75, 6.85], [-3.06, 1.75, 6.85]] },
    ],
  },
};
const V_MAX = 1.5, BESCHL = 1.1, TUER = 0.9;      // m/s, m/s², Sekunden je Türlauf
export const AZ = { def: null as Def | null, root: null as THREE.Object3D | null, cls: '', f: [0, 0, 0], k: 1, dy: 0, v: 0, ist: 0, soll: 0, tuer: [0, 1, 0], delta: 0, warte: 0 };
const merk = new WeakMap<THREE.Object3D, number>();      // zuletzt gehaltenes Deck je Schiff
const inK = (b: Kasten, x: number, z: number, r = 0) => x >= b[0] - r && x <= b[1] + r && z >= b[2] - r && z <= b[3] + r;
export const hatAufzug = (cls: string) => !!DEF[SHIPS[cls as ShipId]?.model || ''];
// Schiffskoordinaten ↔ GLB-Datei (Modell um 180° gedreht, um innerPos verschoben)
const gx = (x: number) => AZ.f[0] - x / AZ.k, gz = (z: number) => AZ.f[2] - z / AZ.k, gy = (y: number) => y / AZ.k - AZ.f[1];
export const azSchiff = (p: number[]) => ({ x: (AZ.f[0] - p[0]) * AZ.k, y: (p[1] + AZ.f[1]) * AZ.k, z: (AZ.f[2] - p[2]) * AZ.k });

/** an Bord gehen: Aufzug dieses Schiffs übernehmen. deck: dort wartet die Bühne (sonst, wo sie zuletzt stand) */
export function azStart(cls: string, root: THREE.Object3D, deck?: number): boolean {
  const m = SHIPS[cls as ShipId]?.model || '', def = DEF[m], fr = modelFrame(m); AZ.def = null;
  if (!def || !fr) return false;
  const h = deck ?? merk.get(root) ?? 1;
  Object.assign(AZ, { def, root, cls, f: [fr.innerPos.x, fr.innerPos.y, fr.innerPos.z], k: fr.s * SHIPS[cls as ShipId].len, dy: def.halte[h].dy, v: 0, ist: h, soll: h, tuer: def.halte.map((_, i) => (i === h ? 1 : 0)), delta: 0, warte: 0 });
  merk.set(root, h); setAufzug(root, AZ.dy, AZ.tuer); return true;
}
export function azEnde() { AZ.def = null; AZ.root = null; }
const steht = () => AZ.ist === AZ.soll && AZ.v === 0;
const naechster = (y: number) => { let b = 0; AZ.def!.halte.forEach((h, i) => { if (Math.abs(AZ.def!.top + h.dy - y) < Math.abs(AZ.def!.top + AZ.def!.halte[b].dy - y)) b = i; }); return b; };
/** Boden der Bühne (und der Schwelle vor der offenen Tür) in Schiffskoordinaten, sonst null */
export function azBoden(x: number, z: number): number | null {
  const d = AZ.def; if (!d) return null; const X = gx(x), Z = gz(z), y = (d.top + AZ.dy + AZ.f[1]) * AZ.k;
  if (inK(d.flaeche, X, Z) && !inK(d.pult, X, Z)) return y;
  if (steht() && AZ.tuer[AZ.ist] > 0.75 && d.halte[AZ.ist].stege.some(b => inK(b, X, Z))) return y;
  return null;
}
/** Schritt nach (x, z) auf Höhe y durch eine geschlossene Aufzugtür? */
export function azSperrt(x: number, z: number, y: number) {
  const d = AZ.def; if (!d) return false; const X = gx(x), Z = gz(z), h = naechster(gy(y));
  return d.halte[h].tueren.some(b => inK(b, X, Z, 0.12)) && !(steht() && AZ.ist === h && AZ.tuer[h] > 0.75);
}
const auf = (x: number, z: number, y: number) => !!AZ.def && inK(AZ.def.flaeche, gx(x), gz(z), 0.05) && Math.abs(gy(y) - AZ.def.top - AZ.dy) < 0.6;
const inTuer = (x: number, z: number, y: number) => !!AZ.def && AZ.def.halte[AZ.ist].stege.some(b => inK(b, gx(x), gz(z), 0.05)) && !inK(AZ.def.flaeche, gx(x), gz(z)) && Math.abs(gy(y) - AZ.def.top - AZ.def.halte[AZ.ist].dy) < 1.2;
export function azFahre(h: number) {
  const d = AZ.def; if (!d || h < 0 || h >= d.halte.length || !steht() || h === AZ.ist) return false;
  AZ.soll = h; sfx('door_close', 0.4, 1, () => snd(220, 0.4, 'sawtooth', 0.025, 80)); return true;
}
/** jedes Bild an Bord. Rückgabe: Höhenänderung der Bühne in diesem Bild, wenn die Figur darauf steht (sonst 0) */
export function azUpdate(dt: number, x: number, z: number, y: number): number {
  const d = AZ.def; if (!d || !AZ.root) return 0; dt = Math.min(dt, 0.1);
  const drauf = auf(x, z, y); let del = 0;
  if (AZ.soll !== AZ.ist) {
    const T = AZ.tuer;
    if (T[AZ.ist] > 0 && AZ.v === 0) { if (!(T[AZ.ist] > 0.7 && inTuer(x, z, y))) T[AZ.ist] = Math.max(0, T[AZ.ist] - dt / TUER); if (T[AZ.ist] === 0) sfx('gear', 0.35, 1, () => snd(90, 0.8, 'sawtooth', 0.03, 30)); }
    else {
      const ziel = d.halte[AZ.soll].dy, rest = ziel - AZ.dy, s = Math.sign(rest), vm = Math.min(V_MAX, Math.sqrt(2 * BESCHL * Math.abs(rest)) + 0.03);
      AZ.v = Math.min(vm, AZ.v + BESCHL * dt); const w = Math.min(Math.abs(rest), AZ.v * dt); AZ.dy += s * w; del = s * w * AZ.k;
      if (Math.abs(ziel - AZ.dy) < 1e-4) { AZ.dy = ziel; AZ.v = 0; AZ.ist = AZ.soll; merk.set(AZ.root, AZ.ist); sfx('door_open', 0.45, 1, () => snd(660, 0.12, 'sine', 0.04, 120)); }
    }
    setAufzug(AZ.root, AZ.dy, T);
  } else if (AZ.tuer[AZ.ist] < 1) { AZ.tuer[AZ.ist] = Math.min(1, AZ.tuer[AZ.ist] + dt / TUER); setAufzug(AZ.root, AZ.dy, AZ.tuer); }
  return drauf ? del : 0;
}
/** Deck, zu dem [E] am Pult fährt: vom Hauptdeck nach Blick (oben oder unten), sonst zum Hauptdeck; steil am Hauptdeck vorbei geblickt ans andere Ende */
function wohin(pitch: number) {
  const n = AZ.def!.halte.length - 1, i = AZ.ist;
  if (i > 0 && i < n) return pitch > 0 ? i + 1 : i - 1;
  return i === 0 ? 1 : n - 1;
}
export interface AzSpot { x: number; y: number; z: number; r: number; label: () => string; act: () => void; mit?: boolean }
/** Bedienstellen in Schiffskoordinaten; pitch: Blickhöhe der Figur. mit: fährt mit der Bühne (y jedes Bild nachführen) */
export function azSpots(pitch: () => number): AzSpot[] {
  const d = AZ.def; if (!d) return []; const p = azSchiff(d.pultSpot);
  const out: AzSpot[] = [{ x: p.x, y: p.y, z: p.z, r: 1.9, mit: true,
    label: () => !steht() ? `Aufzug fährt: ${d.halte[AZ.soll].n}` : `Aufzug: ${wohin(pitch()) > AZ.ist ? 'hinauf' : 'hinunter'} zum ${d.halte[wohin(pitch())].n} · Tasten 1 Laderaum, 2 Hauptdeck, 3 Minendeck`,
    act: () => { azFahre(wohin(pitch())); } }];
  d.halte.forEach((h, i) => { for (const t of h.tafeln) { const q = azSchiff(t); out.push({ x: q.x, y: q.y, z: q.z, r: 1.7,
    label: () => (AZ.ist === i && steht() ? 'Aufzug ist da' : AZ.soll === i ? 'Aufzug kommt …' : 'Aufzug rufen'), act: () => { azFahre(i); } }); } });
  return out;
}
export const azPultY = () => (AZ.def ? (AZ.def.top + AZ.dy + AZ.f[1]) * AZ.k : 0);
/** Zifferntaste 1 bis 3, nur auf der Bühne */
export function azTaste(code: string, x: number, z: number, y: number) { const m = /^(?:Digit|Numpad)([1-3])$/.exec(code); if (!m || !AZ.def || !auf(x, z, y)) return false; azFahre(+m[1] - 1); return true; }
