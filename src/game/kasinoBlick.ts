import * as THREE from 'three';
import { bodyPass } from '../core/engine';
import { crewHalter } from './kasinoCrew';
import { tischZiel } from './kasinoTische';

// Blick durchs Fenster der Terminals auf der „Feierabend“ (ui/kasinoUi.ts, Klasse kaF): Am Kartentisch, an der Kasse und am Preisschalter sieht man
// die Person dahinter arbeiten, während man spielt oder kauft. Die Kamera fährt vor sie und schiebt das Bild so, dass sie mitten im Fenster steht
// Am Roulettetisch und am Tisch A3 schaut sie stattdessen auf Kessel und Blatt (kasinoTische.ts, tischZiel).
// (setViewOffset: nur verschoben, nicht verzerrt). Beim Schließen fährt sie zurück zum Auge des Piloten.
interface Rahmen { x: number; y: number; w: number; h: number }
export const BLICK = { tab: '', fenster: null as Rahmen | null, u: 0 };
// Höhen über dem Boden, die ins Fenster passen sollen, und Höhe der Kamera
const AUSSCHNITT: Record<string, [number, number, number]> = { tisch: [0.7, 1.88, 1.92], ka_kasse: [1.0, 1.86, 1.68], ka_preise: [1.1, 1.88, 1.72] };
const FOV = 56, weich = (x: number) => x * x * (3 - 2 * x);
const p = new THREE.Vector3(), z = new THREE.Vector3(), auf = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), q = new THREE.Quaternion();
let t0 = 0, letzt: { tab: string; f: Rahmen } | null = null, versetzt = false;
/** nach dem Setzen der gewöhnlichen Kamera aufrufen. true: Die eigene Figur nicht zeichnen */
export function kasinoBlick(cam: THREE.PerspectiveCamera): boolean {
  const jetzt = performance.now(), dt = Math.min(0.1, (jetzt - t0) / 1000); t0 = jetzt;
  const da = (tab: string) => !!tischZiel(tab, 0) || !!crewHalter(tab), an = !!BLICK.tab && !!BLICK.fenster && da(BLICK.tab); if (an) letzt = { tab: BLICK.tab, f: BLICK.fenster! };
  BLICK.u = Math.min(1, Math.max(0, BLICK.u + (an ? dt / 0.55 : -dt / 0.3)));
  const zl = letzt && tischZiel(letzt.tab, dt), h = zl || (letzt && crewHalter(letzt.tab));
  if (!BLICK.u || !h || !letzt) { if (versetzt) { versetzt = false; cam.clearViewOffset(); cam.updateProjectionMatrix(); } if (!h) BLICK.u = 0; return false; }
  const u = weich(BLICK.u), [y0, y1, yk] = AUSSCHNITT[letzt.tab] || AUSSCHNITT.tisch, W = innerWidth, H = innerHeight, f = letzt.f, m = (y0 + y1) / 2;
  let fov = FOV; const d = zl ? 0 : Math.min(3.1, Math.max(1.5, (y1 - y0) * H / (2 * Math.tan(FOV * Math.PI / 360) * Math.max(120, f.h))));
  if (zl) { fov = zl.fov; z.copy(zl.mitte); p.copy(z).addScaledVector(zl.richtung, Math.min(zl.fern, Math.max(zl.nah, H / (2 * Math.tan(fov * Math.PI / 360)) * Math.max(zl.hoch / Math.max(120, f.h), zl.breit / Math.max(200, f.w))))); }
  else { const r = h as THREE.Group; r.updateWorldMatrix(true, false); r.localToWorld(p.set(0, yk, d)); r.localToWorld(z.set(0, m, 0.12)); }
  q.setFromRotationMatrix(M.lookAt(p, z, auf));
  cam.position.lerp(p, u); cam.quaternion.slerp(q, u); cam.fov = 72 + (fov - 72) * u;
  cam.setViewOffset(W, H, (W / 2 - f.x - f.w / 2) * u, (H / 2 - f.y - f.h / 2) * u, W, H); versetzt = true;      // rechnet die Projektion gleich neu
  if (u > 0.15) bodyPass.on = false;
  return u > 0.15;
}
/** Deck verlassen */
export function kasinoBlickAus(cam: THREE.PerspectiveCamera) { BLICK.tab = ''; BLICK.u = 0; letzt = null; if (versetzt) { versetzt = false; cam.clearViewOffset(); cam.updateProjectionMatrix(); } }
