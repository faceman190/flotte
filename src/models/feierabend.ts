import * as THREE from 'three';
import { glowMat } from '../core/engine';
import { bojeGruppe, decoLaden, decoBereit } from './bojen';
import { collisionSpheres } from './stationModels';
import type { StructureModel } from './structures';

// =====================================================================================
// Spielschiff „Feierabend“ (docs/kasino.md): umgebautes Passagierschiff, 212 m, liegt fest vor Anker in der Heimstatt.
// Modell aus Blender (asset-src/neu/feierabend: fe_schiff.py, fe_export.py → deco/Feierabend und deco/FeierabendFern, Hintergrund-Paket).
// Lage im Modell (Spielachsen, Blender (x, y, z) → (x, z, −y)): Hangartor am Heck bei x = 93 nach +X, Bug nach −X.
// Andocken und Start vor dem Tor; innen das Deck aus deck_feierabend (src/game/deck.ts).
// =====================================================================================

export const feierabendBereit = () => decoBereit('Feierabend') && decoBereit('FeierabendFern');
export function feierabendLaden() { return Promise.all([decoLaden('Feierabend'), decoLaden('FeierabendFern')]).then(r => r[0]); }

const LICHT: [number, number, number, number, number, boolean][] = [      // x, y, z, Farbe, Größe, Lauflicht (sonst Positionslicht)
  [94, 3, 12.5, 0xffa040, 5, true], [94, 3, -12.5, 0xffa040, 5, true], [94, -11, 12.5, 0xffa040, 5, true], [94, -11, -12.5, 0xffa040, 5, true],
  [48, -8, 31.5, 0xff3030, 4, false], [48, -8, -31.5, 0x30ff70, 4, false], [-114, 9, 0, 0xffffff, 4, false], [-31, 35, 0, 0xff3030, 4, false],
];
export function buildFeierabend(): StructureModel | null {
  const near = bojeGruppe('Feierabend'); if (!near) return null;
  const far = bojeGruppe('FeierabendFern');
  const g = new THREE.Group(), lod = new THREE.LOD(), lights: THREE.Sprite[] = [], navs: THREE.Sprite[] = [];
  lod.addLevel(near, 0); if (far) lod.addLevel(far, 700);
  g.add(lod);
  for (const [x, y, z, col, size, run] of LICHT) { const sp = new THREE.Sprite(glowMat(col, 1)); sp.position.set(x, y, z); sp.scale.setScalar(size); g.add(sp); (run ? lights : navs).push(sp); }
  // Kollision: Raster über das Nahmodell; vor dem Tor (x > 89) bleibt die Schneise frei
  const sph = collisionSpheres(near, 14).filter(([x, , , r]) => x - r < 89);
  return { g, lights, navs, sph, R: 125, dock: { x: 130, y: -4, z: 0 }, launch: { x: 115, y: -4, z: 0, yaw: -Math.PI / 2 } };
}
