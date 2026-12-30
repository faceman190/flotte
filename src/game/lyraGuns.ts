import * as THREE from 'three';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { HW, HW_NEU, type HwWaffe } from '../data/handwaffen';
import { hwVorlage, hwSchuss, hwLauf } from './handwaffen';

// =====================================================================================
// Handwaffen im Rahmen des Waffenknochens weapon_r der Spielerfigur: x = Lauf, y = links, z = oben (docs/handwaffen.md).
// Alle kommen aus der Waffentabelle (data/handwaffen.ts: Kolbrück, Voltmark, Holtbrand); Art = Kennung der Ausführung, z. B. 'ka68_g'.
// Jedes Modell hat eigene Clips für Verschluss und Magazin. Geladen wird beim ersten Gebrauch; je Ansicht eine eigene Kopie
// (Außensicht an der Hand der Figur: mannyAvatar.ts; Ich-Sicht: mineArt.ts buildViewModel).
// Der Name „Lyra“ stammt von den drei Waffen des Lyra-Pakets, die hier zuerst liefen; sie sind seit 30.12.2026 aus dem Spiel.
// =====================================================================================
export type LyraKind = string;
/** Haltung der Figur (Art der Clips) je Waffe */
export const LYRA_HALT: Record<LyraKind, 'rifle' | 'pistol' | 'shotgun'> = {};
/** Gegenstand → Waffe */
export const LYRA_ITEM: Record<string, LyraKind> = {};
/** Kennung als Waffenmodell (wie die Schlüssel in mineArt WDEFS; geht auch an Mitspieler) */
export const LYRA_VM: Record<LyraKind, string> = {};
export const LYRA_OF_VM: Record<string, LyraKind> = {};
// muzzle: Mündung im Rahmen der Waffe · view: Lage vor der Kamera in der Ich-Sicht (rechts, unten, vorn) ·
// ads: Lage beim Zielen – Visier in der Bildmitte, so weit vorn, dass der Schaft nicht ins Bild ragt
export const LYRA_SPEC: Record<LyraKind, { muzzle: [number, number, number]; view: [number, number, number]; ads: [number, number, number]; griff?: number[] | null }> = {};

const eintragen = (k: string, w: HwWaffe) => {
  LYRA_HALT[k] = w.halt; LYRA_ITEM['waffe_' + k] = k; LYRA_VM[k] = k; LYRA_OF_VM[k] = k;
  LYRA_SPEC[k] = { muzzle: w.muendung as [number, number, number], view: w.halt === 'pistol' ? [0.105, -0.165, -0.4] : [0.135, -0.235, -0.44], ads: [0, -w.visier, -w.ads], griff: w.griff };
};
for (const k in HW) eintragen(k, HW[k]);
HW_NEU.push(eintragen);      // an der Werkbank umgebaute Waffen

export interface LyraGun { g: THREE.Object3D; mixer: THREE.AnimationMixer; fire: THREE.AnimationAction | null; reload: THREE.AnimationAction | null; fire2?: THREE.AnimationAction | null; zug?: number; shots: number; reloading: boolean; ab?: number; tempo?: number; lauf?: (schuss: boolean, dt: number) => void }
/** ist das Modell geladen? Stößt das Laden an. */
export const lyraGunReady = (kind: LyraKind): boolean => !!HW[kind] && !!hwVorlage(kind);
/** eine eigene Kopie der Waffe (null, solange sie lädt oder wenn sie fehlt) */
export function makeLyraGun(kind: LyraKind): LyraGun | null {
  const T = HW[kind] ? hwVorlage(kind) : null; if (!T) return null;
  const g = skClone(T.scene), mixer = new THREE.AnimationMixer(g);
  const act = (end: string) => { const c = T.clips.find(a => a.name.endsWith(end)); if (!c) return null; const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce, 1); return a; };
  return { g, mixer, fire: act('_fire'), reload: act('_reload'), fire2: act('_fire2'), zug: 0, shots: -1, reloading: false, ...hwSchuss(kind), lauf: hwLauf(kind, g) };
}
/** je Bild: Verschluss bei jedem Schuss (shots zählt hoch), Magazin im Takt des Nachladens (reload 0..1, sonst −1) */
export function driveLyraGun(L: LyraGun, shots: number, reload: number, dt: number) {
  const schuss = L.shots >= 0 && shots !== L.shots;
  if (schuss && L.fire && !L.reloading) {
    const f = L.fire2 && L.zug! % 2 ? L.fire2 : L.fire; L.zug!++;      // Doppelflinte: rechter und linker Hahn im Wechsel
    f.reset().play(); if (L.ab) f.time = L.ab; if (L.tempo) f.timeScale = L.tempo;
  }
  L.lauf?.(schuss, dt);
  L.shots = shots;
  if (L.reload) {
    if (reload >= 0) {
      if (!L.reloading) { L.fire?.stop(); L.fire2?.stop(); L.zug = 0; L.reload.reset().play(); L.reloading = true; }
      L.reload.paused = true; L.reload.time = Math.min(0.999, reload) * L.reload.getClip().duration;      // die Zeit gibt das Nachladen des Spiels vor
    } else if (L.reloading) { L.reload.stop(); L.reloading = false; }
  }
  L.mixer.update(dt);
}
