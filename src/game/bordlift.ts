import * as THREE from 'three';
import { SHIPS, type ShipId } from '../data/ships';
import { doorProgress, gelenkHoehe, modelFrame, setZiel } from '../models/gltfShips';
import { sfx, snd } from '../core/audio';

// =====================================================================================
// Steinbeißer (seit 2026-12-24, Entwurf und Modell des Nutzers): Schiebetüren, Bodenlift und Hecktreppe.
//  - Türen: gehen auf, sobald man davorsteht, und schließen hinter einem. Geschlossen sind sie nicht begehbar.
//  - Bodenlift: Bühne in der Schleuse, fährt durch zwei Bauchklappen bis auf den Boden (Bewegung aus der Modelldatei). [E] auf der Bühne fährt hinunter
//    und hinauf. Unten läuft man nach vorn oder hinten einfach hinaus und ebenso wieder hinauf. Neben dem Schacht und draußen unter dem Rumpf kann man
//    ihn rufen. Nur am Boden, im Flug gesperrt.
//  - Hecktreppe: schwenkt wie eine Heckrampe aus (Gruppe „rampe“, laderaum.ts); treppeBoden gibt die Schräge über den Stufen.
// Maße in den Koordinaten der GLB-Datei (Nase +Z, x nach Backbord), Umrechnung in Schiffskoordinaten über modelFrame.
// =====================================================================================
interface Tuer { g: string; x: number; z: number; hw: number; quer?: boolean }      // quer: Tür in einer Längswand (Nasszelle)
interface Def {
  boden: number; tueren: Tuer[];
  lift: { x: number; z0: number; z1: number; gelenk: string; oben: number; rand: [number, number]; ruf: number[][] };      // Bühne: halbe Breite, vorn/hinten; rand: Schacht bis hier überbrückt, wenn die Bühne oben steht
  treppe: { hw: number; z0: number; z1: number; z2: number };      // von der Tür z0 eben bis z1, dann schräg bis zum Boden z2
}
const DEF: Record<string, Def> = {
  Steinbeisser: {
    boden: 3,
    tueren: [{ g: 'd1', x: 0, z: 7.37, hw: 0.6 }, { g: 'd2', x: 0, z: 1.84, hw: 0.6 }, { g: 'd3', x: 0, z: -3.36, hw: 0.6 }, { g: 'nass', x: 0.84, z: 2.95, hw: 0.45, quer: true }],
    lift: { x: 0.6, z0: -5.45, z1: -4.05, gelenk: 'PIV_Lift', oben: 3, rand: [-5.85, -3.55], ruf: [[0.95, 3, -5.85], [0, 3, -2.75]] },
    treppe: { hw: 0.56, z0: -7.7, z1: -8.98, z2: -12.62 },
  },
};
export const BL = { def: null as Def | null, root: null as THREE.Object3D | null, f: [0, 0, 0], y: 0 };
const defVon = (cls: string) => DEF[SHIPS[cls as ShipId]?.model || ''] || null;
export const hatBordlift = (cls: string) => !!defVon(cls);
const rahmen = (cls: string) => { const p = modelFrame(SHIPS[cls as ShipId].model)!.innerPos; return [p.x, p.y, p.z]; };
const lift = () => doorProgress(BL.root!, 'lift');
const hoehe = () => (gelenkHoehe(BL.root!, BL.def!.lift.gelenk) ?? BL.def!.lift.oben) + BL.f[1];
/** an Bord gegangen: Türen und Lift dieses Schiffs übernehmen */
export function blStart(cls: string, root: THREE.Object3D) { const d = defVon(cls); BL.def = null; if (!d) return false; BL.def = d; BL.root = root; BL.f = rahmen(cls); BL.y = hoehe(); return true; }
export function blEnde() { if (BL.def && BL.root) for (const t of BL.def.tueren) setZiel(BL.root, t.g, 0); BL.def = null; }
/** Ziel des Lifts (true = unten); auch von draußen (Hangar), root: das Schiff */
export function liftFahren(root: THREE.Object3D, unten: boolean) { setZiel(root, 'lift', unten ? 1 : 0); sfx('gear', 0.45, 1, () => snd(90, 0.8, 'sawtooth', 0.03, unten ? -30 : 30)); }
const liftUnten = (root: THREE.Object3D) => !!(root.userData.ziele || {}).lift;
export const liftStand = (root: THREE.Object3D) => doorProgress(root, 'lift');
const auf = (x: number, z: number, r = 0) => { const l = BL.def!.lift, X = BL.f[0] - x, Z = BL.f[2] - z; return Math.abs(X) <= l.x + r && Z >= l.z0 - r && Z <= l.z1 + r; };
/** Boden von Bühne und Hecktreppe (Schiffskoordinaten), null: daneben */
export function blBoden(x: number, z: number): number | null {
  const d = BL.def; if (!d) return null; const l = d.lift, t = d.treppe, X = BL.f[0] - x, Z = BL.f[2] - z, p = lift();
  if (p === 0 ? Math.abs(X) < l.x + 0.1 && Z > l.rand[0] && Z < l.rand[1] : auf(x, z)) return p === 0 ? d.boden + BL.f[1] : hoehe();
  if (Z < t.z0 && Math.abs(X) < t.hw && doorProgress(BL.root!, 'rampe') > 0.99) return (Z > t.z1 ? d.boden : Math.max(0, d.boden * (1 - (t.z1 - Z) / (t.z1 - t.z2)))) + BL.f[1];
  return null;
}
/** geschlossene Tür zwischen (x, z) und der Figur? */
export function blSperrt(x: number, z: number) {
  const d = BL.def; if (!d) return false; const X = BL.f[0] - x, Z = BL.f[2] - z;
  return d.tueren.some(t => (t.quer ? Math.abs(X - t.x) < 0.16 && Math.abs(Z - t.z) < t.hw + 0.2 : Math.abs(Z - t.z) < 0.18 && Math.abs(X - t.x) < t.hw + 0.3) && doorProgress(BL.root!, t.g) < 0.6);
}
/** jedes Bild an Bord: Türen nach der Figur stellen; Rückgabe: Höhenänderung der Bühne, wenn die Figur darauf steht */
export function blUpdate(x: number, z: number, y: number): number {
  const d = BL.def; if (!d || !BL.root) return 0; const X = BL.f[0] - x, Z = BL.f[2] - z, da = y > d.boden + BL.f[1] - 0.6;
  for (const t of d.tueren) {
    const vorher = (BL.root.userData.ziele || {})[t.g] || 0, r = vorher ? 1.7 : 1.45, an = da && Math.hypot((X - t.x) * (t.quer ? 1.25 : 0.9), Z - t.z) < (t.quer ? r * 0.62 : r) ? 1 : 0;
    if (an !== vorher) { setZiel(BL.root, t.g, an); sfx(an ? 'door_open' : 'door_close', 0.28, 1.15, () => snd(an ? 520 : 380, 0.15, 'sine', 0.03, an ? 120 : -80)); }
  }
  const neu = hoehe(), del = neu - BL.y, drauf = auf(x, z, 0.12) && Math.abs(y - BL.y) < 0.5; BL.y = neu; return drauf ? del : 0;
}
export interface BlSpot { x: number; y: number; z: number; r: number; label: () => string; act: () => void; mit?: boolean }
/** Bedienstellen an Bord; frei: darf der Lift gerade fahren (am Boden, eigenes Schiff)? */
export function blSpots(frei: () => string): BlSpot[] {
  const d = BL.def; if (!d) return []; const l = d.lift, sch = (p: number[]) => ({ x: BL.f[0] - p[0], y: p[1] + BL.f[1], z: BL.f[2] - p[2] }), fahren = () => { const g = frei(); if (g) return g; liftFahren(BL.root!, !liftUnten(BL.root!)); return ''; };
  const text = (oben: string, unten: string) => () => { const g = frei(), p = lift(); return g ? `Bodenlift: ${g}` : p > 0 && p < 1 ? 'Bodenlift fährt' : p === 0 ? oben : unten; };
  return [{ ...sch([0, l.oben, (l.z0 + l.z1) / 2]), r: 1.0, mit: true, label: text('Bodenlift: hinunterfahren', 'Bodenlift: hinauffahren'), act: () => { fahren(); } },
    ...l.ruf.map(q => ({ ...sch(q), r: 0.95, label: text('Bodenlift hinunterschicken', 'Bodenlift heraufholen'), act: () => { fahren(); } }))];
}
export const blPultY = () => (BL.def ? hoehe() : 0);
/** unten von der Bühne laufen: +1 nach hinten (+z im Schiff), −1 nach vorn, 0 = nein. dz: Bewegungswunsch */
export function blHinaus(x: number, z: number, dz: number): number {
  const d = BL.def; if (!d || lift() < 0.999 || !auf(x, z, 0.15)) return 0; const vorn = BL.f[2] - d.lift.z1, hinten = BL.f[2] - d.lift.z0;
  return dz > 0 && z > hinten - 0.3 ? 1 : dz < 0 && z < vorn + 0.3 ? -1 : 0;
}
/** von draußen auf die unten stehende Bühne treten (Schiffskoordinaten): Standpunkt an Bord oder null */
export function blHinein(cls: string, root: THREE.Object3D, x: number, z: number, dz: number) {
  const d = defVon(cls); if (!d || doorProgress(root, 'lift') < 0.999) return null; const f = rahmen(cls), X = f[0] - x, vorn = f[2] - d.lift.z1, hinten = f[2] - d.lift.z0;
  if (Math.abs(X) > d.lift.x - 0.05) return null; const y = (gelenkHoehe(root, d.lift.gelenk) ?? 0.3) + f[1];
  if (dz > 1e-4 && z > vorn - 0.45 && z < vorn + 0.35) return { x, z: vorn + 0.35, y };
  if (dz < -1e-4 && z < hinten + 0.45 && z > hinten - 0.35) return { x, z: hinten - 0.35, y };
  return null;
}
/** Rufstelle draußen unter dem Rumpf (Schiffskoordinaten) */
export function blRufDraussen(cls: string) { const d = defVon(cls); if (!d) return null; const f = rahmen(cls); return { x: f[0] - 1.35, z: f[2] - (d.lift.z0 + d.lift.z1) / 2 }; }
export const rufText = (root: THREE.Object3D) => { const q = liftStand(root); return q > 0 && q < 1 ? 'Bodenlift fährt' : q === 0 ? 'Bodenlift herunterholen' : 'Bodenlift hinaufschicken'; };
/** Planet, zu Fuß draußen (onfoot.ts): Rufstelle unter dem eigenen Schiff in Reichweite? */
const _r = new THREE.Vector3();
export function blRufZiel(cls: string, root: THREE.Object3D, x: number, y: number, z: number) {
  const q = blRufDraussen(cls); if (!q) return null; const p = root.worldToLocal(_r.set(x, y, z)); if (Math.abs(p.y) > 6 || Math.hypot(Math.abs(p.x) + q.x, p.z - q.z) > 1.5) return null;
  return { x, z, r: 1.5, label: rufText(root), act: () => liftFahren(root, liftStand(root) < 0.5) };
}
/** Austritt unten: Punkt vor der Bühne (Schiffskoordinaten) */
export const blVorBuehne = (s: number) => { const l = BL.def!.lift; return s > 0 ? BL.f[2] - l.z0 + 0.75 : BL.f[2] - l.z1 - 0.75; };
