import * as THREE from 'three';
import { P, G } from './state';
import { SHIP } from './player';
import { MINE } from './mining';
import { HUB } from './hilfsduesen';
import { doorProgress, setDrehteile, setZiel } from '../models/gltfShips';

// =====================================================================================
// Steinbeißer (seit 2026-12-24): was sich im Flug bewegt.
//  - Bergbauarm: Der Laser ist die Werkzeugwahl. Mit ihm klappt der Arm unter dem Bug aus, vorher feuert er nicht.
//  - Brechwalzen in den Erzschlünden drehen beim Abbau und laufen nach.
//  - Triebwerksgondeln: Rotoren drehen mit dem Schub; beim Steigen und in Bodennähe schwenken die Gondeln wie in der Startbewegung des Entwurfs
//    um 55,7° nach unten, der Düsenstrahl schwenkt mit.
// =====================================================================================
const SCHWENK = 0.972, ANGEL = { y: 1.641, z: 5.02, l: 3.83 };      // Winkel; Gelenk der Gondeln und Abstand der Düse dahinter (Schiffskoordinaten)
const S = { root: null as THREE.Object3D | null, tilt: 0, walze: 0, rotor: 0 };
const _x = new THREE.Vector3(0, 0, 1), _q = new THREE.Quaternion(), _b = new THREE.Quaternion(0, Math.SQRT1_2, 0, Math.SQRT1_2);
/** ist der Bergbauarm draußen (oder hat das Schiff gar keinen)? */
export const armBereit = () => P.cls !== 'steinbeisser' || doorProgress(SHIP.g, 'arm') > 0.97;
/** jedes Bild (main.ts); fliegt: Schiff im freien Flug, unterwegs: auch beim Starten und Landen in der Halle */
export function bergarm(dt: number, fliegt: boolean, unterwegs: boolean) {
  if (P.cls !== 'steinbeisser') return;
  const g = SHIP.g; if (S.root !== g) { S.root = g; S.tilt = S.walze = S.rotor = 0; }
  setZiel(g, 'arm', fliegt && P.tool === 'laser' && !G.dead ? 1 : 0);
  if (fliegt || unterwegs) setZiel(g, 'lift', 0);      // Bodenlift einfahren
  const zu = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, dt * k);
  S.walze = zu(S.walze, fliegt && MINE.firing && MINE.target ? 5.5 : 0, MINE.firing ? 2.5 : 1); if (S.walze < 0.02) S.walze = 0;
  S.rotor = zu(S.rotor, fliegt ? 9 + G.thrust * 26 : unterwegs ? 14 : 0, 0.9); if (S.rotor < 0.05) S.rotor = 0;
  setDrehteile(g, S.rotor, S.walze, dt);
  const t = zu(S.tilt, fliegt ? HUB.k : unterwegs ? 0.85 : 0, 1.6); if (Math.abs(t - S.tilt) < 1e-5 && t < 1e-3) return;
  S.tilt = t; const a = t * SCHWENK;
  _q.copy(_b).multiply(new THREE.Quaternion().setFromAxisAngle(_x, -a));
  for (const n of (g.userData.drehLod?.userData.gondeln || []) as THREE.Object3D[]) n.quaternion.copy(_q);
  for (const s of SHIP.glows) { s.rotation.x = a; s.position.y = ANGEL.y - Math.sin(a) * ANGEL.l; s.position.z = ANGEL.z + Math.cos(a) * ANGEL.l; }
}
