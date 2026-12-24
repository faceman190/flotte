import * as THREE from 'three';
import { scene } from '../core/engine';
import { G } from './state';
import { world } from './world';
import { ROVER } from './surface';
import { FOOT } from './onfoot';
import { WETTER } from './wetter';

// Scheinwerfer des eigenen Bodenfahrzeugs (seit 2026-12-24): nachts war der Boden vor dem Fahrzeug schwarz, Rennen (rennen.ts) gingen nicht.
// Ein Strahler ohne Schatten. Er nimmt den Platz ein, den der Lichtsatz (engine.ts padLights) ohnehin freihält: keine neuen Shader, kein Ruckeln.
// Er brennt nur beim Fahren und nur, wenn es dunkel wird (Dämmerung, Nacht, Sturm).
const L = new THREE.SpotLight(0xfff1dc, 0, 260, 0.62, 0.75, 1.15);
L.visible = false;
const _d = new THREE.Vector3(), _e = new THREE.Euler();
export function updateFahrlicht() {
  const an = !!world.surface && G.mode === 'rover' && ROVER.active && !FOOT.active && !!ROVER.model, dunkel = Math.min(1, 1 - WETTER.tag + WETTER.sturm * 0.5);
  if (!an || dunkel < 0.04) { L.visible = false; return; }
  if (L.parent !== scene) scene.add(L, L.target);
  L.visible = true; L.intensity = 420 * dunkel;
  _d.set(0, 0, -1).applyEuler(_e.set(ROVER.pitch, ROVER.yaw, 0, 'YXZ'));
  L.position.set(ROVER.x + _d.x * 2.4, ROVER.y + 2.6 + _d.y * 2.4, ROVER.z + _d.z * 2.4);
  L.target.position.copy(L.position).addScaledVector(_d, 40); L.target.position.y -= 3.2;
  L.target.updateMatrixWorld(); L.updateMatrixWorld();
}
