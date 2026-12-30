import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MANIFEST } from '../core/assets';
import { teilVorwaermen } from '../core/engine';
import { ladenlicht } from './schaupuppe';

// =====================================================================================
// Ausrüster auf Deck 3 der Bastion (docs/deck3.md): drei Dateien aus Blender mit gebackenem Licht.
//  - lazy/Schauwand: Waffenwand hinter dem Tresen, links Kolbrück, rechts Voltmark (scripts/build-schauwand.mjs)
//  - lazy/Ausruester: Bühnen der Schaupuppen, Regale mit Aufsätzen, Helmen und Rucksäcken, zwei Vitrinentische, Schaufenster, Boden (scripts/build-ausruester.mjs)
//  - lazy/Waffenstand: Insel der Firma Holtbrand vor dem Tresen, vorn sechs Waffen und Patronen, hinten die Aufsätze (scripts/build-ausruester.mjs, Name Waffenstand)
// Möbel, Boden und Schrift bringen ihr Licht mit und leuchten unabhängig von den Strahlern des Decks; die Ware sind echte Oberflächen mit dem
// festen Ladenlicht der Schaupuppen. Geladen wird, wenn der Pilot dem Laden nahe kommt; beim Verlassen des Innenraums wird alles freigegeben.
// =====================================================================================
interface Stueck { datei: string; x: number; y: number; z: number; sicht: [number, number][]; hell: number; halter: THREE.Group | null; laedt: boolean; warm: boolean }
const ST: Stueck[] = [
  // Mitte unten auf der Wandplatte; der Betrachter steht bei kleinerem x
  { datei: 'lazy/Schauwand', x: 21.889, y: 1.15, z: -98.25, sicht: [[21.489, -98.25]], hell: 0.8, halter: null, laedt: false, warm: false },
  // Mitte des Eingangs; der Laden reicht 13 m nach +x
  { datei: 'lazy/Ausruester', x: 9, y: 0, z: -98.25, sicht: [[10, -98.25], [15.5, -98.25], [21, -98.25]], hell: 1, halter: null, laedt: false, warm: false },
  { datei: 'lazy/Waffenstand', x: 9, y: 0, z: -98.25, sicht: [[15, -98.25], [16.5, -98.25]], hell: 1, halter: null, laedt: false, warm: false },
];
const NAH = 46, FERN = 62;
let gen = 0;

async function laden(st: Stueck) {
  st.laedt = true; const g = gen, h = st.halter!, url = MANIFEST?.files[st.datei]?.url;
  if (!url) { console.warn(st.datei + ' fehlt in der Paketliste'); return; }
  try {
    const s = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene;
    if (g !== gen) { frei(s); return; }
    s.traverse((o: any) => {
      o.userData.sh = false; o.userData.shared = true; if (!o.isMesh) return;
      const m = o.material, bild = /_fertig$/.test(m.name) || /^w_bild/.test(m.name);      // gebackene Flächen und Werbetafeln
      if (m.name === 'w_glas') { o.material = new THREE.MeshStandardMaterial({ name: m.name, color: 0xbfd8e0, roughness: 0.06, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }); o.renderOrder = 2; m.dispose(); }
      else if (bild || /^w_/.test(m.name)) {
        const k = /_fertig$/.test(m.name) ? st.hell : 0.9;
        o.material = new THREE.MeshBasicMaterial({ name: m.name, map: bild ? m.map : null, color: bild ? new THREE.Color(k, k, k) : m.emissive.clone().multiplyScalar(Math.min(1.6, m.emissiveIntensity ?? 1)) });
        if (bild && m.map) m.map.anisotropy = 8; m.dispose();
      } else { for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 8; o.material = ladenlicht(m); o.material.envMapIntensity = 0.7; }
      o.matrixAutoUpdate = false; o.updateMatrix(); o.castShadow = o.receiveShadow = false;
    });
    h.add(s); h.updateMatrixWorld(true); await teilVorwaermen(h); if (g === gen) st.warm = true;
  } catch (e) { console.warn(st.datei + ' nicht geladen', e); }
}
function frei(o: THREE.Object3D) {
  o.traverse((q: any) => { if (!q.isMesh) return; q.geometry.dispose(); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) q.material[k]?.dispose(); q.material.dispose(); });
}
/** Plätze anlegen (noch leer); g: Gruppe des Innenraums */
export function schauwandAufbau(g: THREE.Object3D) {
  schauwandAbbau();
  for (const st of ST) { const h = st.halter = new THREE.Group(); h.position.set(st.x, st.y, st.z); h.rotation.y = -Math.PI / 2; h.visible = false; g.add(h); }
}
/** je Bild: laden, sobald der Pilot nahe ist; zeigen in Sichtweite. seen: Sichtprüfung des Decks */
export function schauwandUpdate(x: number, z: number, aufDeck: boolean, seen: (x: number, z: number) => boolean) {
  for (const st of ST) {
    if (!st.halter) continue;
    const d = Math.min(...st.sicht.map(p => Math.hypot(p[0] - x, p[1] - z)));
    if (aufDeck && d < NAH && !st.laedt) void laden(st);
    st.halter.visible = st.warm && aufDeck && d < FERN && st.sicht.some(p => seen(p[0], p[1]));
  }
}
export function schauwandAbbau() {
  gen++;
  for (const st of ST) { st.laedt = st.warm = false; if (st.halter) { frei(st.halter); st.halter.removeFromParent(); st.halter = null; } }
}
export const schauwandStand = () => ST.map(st => ({ datei: st.datei, da: !!st.halter, warm: st.warm, sichtbar: !!st.halter?.visible }));
