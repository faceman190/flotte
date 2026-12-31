import * as THREE from 'three';
import { glowMat } from '../core/engine';
import { machJet, stellJet, JET_REIN, type Jet } from './strahl';

// =====================================================================================
// Hub- und Steuerdüsen (seit 2026-11-26, mit dem Kranich). Nutzer: „Bisher haben alle nur Düsen nach hinten für den Schub, zum vertikalen
// Start braucht man auch ein paar kleine unten und zum Manövrieren.“
//  - Hubdüsen (unten, Strahl nach unten): arbeiten beim Steigen (Leertaste), schwach beim Sinken, und in Bodennähe auf Planeten
//    (Starten, Landen, Schweben), stärker je tiefer.
//  - Steuerdüsen (Blöcke mit je drei Düsen an Nase, Heck und Gondeln): Jede Düse feuert, wenn ihr Rückstoß zur gewünschten Bewegung passt:
//    Drehmoment p × F in Richtung der Drehung (Nicken, Gieren, Rollen) oder Kraft F in Richtung des Seitwärts-, Hoch-/Runterschiebens
//    und Bremsens. F = −d (d: Austrittsrichtung). So blitzen beim Gieren nach links genau die Düsen auf, die das Schiff so drehen.
// Lage und Richtung in Schiffskoordinaten (Mitte des Modells im Ursprung, Nase −Z, Meter), aus dem Blender-Export (kra-gelenke.json „duesen“).
// =====================================================================================
type Duese = [number, number, number, number, number, number, number?];      // x, y, z, dx, dy, dz, Radius
const D: Record<string, { hub: Duese[]; rcs: Duese[] }> = {
  // Mauersegler: nur Steuerdüsen (Bug und Heck, je Seite schräg oben und seitlich bzw. schräg unten); er startet mit geschlossener Haut
  mauersegler: {
    hub: [],
    rcs: [
      [-0.31, 0.3, -6.74, -0.58, 0.75, -0.31], [-0.46, -0.01, -6.74, -0.94, -0.1, -0.32], [-0.38, 0.68, 3.86, -0.63, 0.77, 0.08], [-0.39, 0.13, 3.86, -0.62, -0.76, 0.18],
      [0.31, 0.3, -6.74, 0.58, 0.75, -0.31], [0.46, -0.01, -6.74, 0.94, -0.1, -0.32], [0.38, 0.68, 3.86, 0.63, 0.77, 0.08], [0.39, 0.13, 3.86, 0.62, -0.76, 0.18],
    ],
  },
  kranich: {
    hub: [[-1.3, -1.85, -7.66, 0, -1, 0, 0.5], [-6.15, -1.75, 9.54, 0, -1, 0, 0.68], [1.3, -1.85, -7.66, 0, -1, 0, 0.5], [6.15, -1.75, 9.54, 0, -1, 0, 0.68]],
    rcs: [
      [-0.81, -0.56, -15.65, -0.62, 0.5, -0.6], [-0.67, -0.39, -15.52, 0.36, 0.87, 0.35], [-0.76, -0.6, -15.84, 0, 0, -1],
      [-1.46, -1.43, -12.98, -0.6, -0.78, -0.15], [-1.23, -1.51, -12.93, 0.76, -0.62, 0.18], [-1.41, -1.36, -13.21, 0, 0, -1],
      [-3.2, 1.83, 13.84, -0.87, 0.5, 0.04], [-3.01, 2, 13.84, 0.49, 0.87, -0.02], [-3.13, 1.79, 14.08, 0, 0, 1],
      [-3.14, -1.8, 13.84, -0.8, -0.6, 0.04], [-2.94, -1.94, 13.83, 0.6, -0.8, -0.03], [-3.08, -1.75, 14.08, 0, 0, 1],
      [0.81, -0.56, -15.65, 0.62, 0.5, -0.6], [0.67, -0.39, -15.52, -0.36, 0.87, 0.35], [0.76, -0.6, -15.84, 0, 0, -1],
      [1.46, -1.43, -12.98, 0.6, -0.78, -0.15], [1.23, -1.51, -12.93, -0.76, -0.62, 0.18], [1.41, -1.36, -13.21, 0, 0, -1],
      [3.2, 1.83, 13.84, 0.87, 0.5, 0.04], [3.01, 2, 13.84, -0.49, 0.87, -0.02], [3.13, 1.79, 14.08, 0, 0, 1],
      [3.14, -1.8, 13.84, 0.8, -0.6, 0.04], [2.94, -1.94, 13.83, -0.6, -0.8, -0.03], [3.08, -1.75, 14.08, 0, 0, 1],
      [-7.5, -0.54, 14.14, -1, 0, 0], [-7.42, -0.29, 14.14, 0, 1, 0], [-7.42, -0.54, 14.38, 0, 0, 1],
      [7.5, -0.54, 14.14, 1, 0, 0], [7.42, -0.29, 14.14, 0, 1, 0], [7.42, -0.54, 14.38, 0, 0, 1],
    ],
  },
  // Möwe (moe-gelenke.json): acht Hubdüsen unter dem Boden, vier Rotor-Abstrahlungen (Mantel- und Heckrotoren nach unten), acht Steuerblöcke
  moewe: {
    hub: [
      [-10.5, 2.88, -4.81, 0, -1, 0, 2.4], [10.5, 2.88, -4.81, 0, -1, 0, 2.4], [-6.25, 2.69, 16.49, 0, -1, 0, 1.65], [6.25, 2.69, 16.49, 0, -1, 0, 1.65],
      [-1.8, -4.21, -10.41, 0, -1, 0, 0.42], [1.8, -4.21, -10.41, 0, -1, 0, 0.42], [-1.8, -4.21, -6.41, 0, -1, 0, 0.42], [1.8, -4.21, -6.41, 0, -1, 0, 0.42],
      [-1.8, -4.21, -0.41, 0, -1, 0, 0.42], [1.8, -4.21, -0.41, 0, -1, 0, 0.42], [-1.8, -4.21, 3.59, 0, -1, 0, 0.42], [1.8, -4.21, 3.59, 0, -1, 0, 0.42],
    ],
    rcs: [
      [-4.59, 0.94, -15.61, -1, 0, 0], [-4.49, 1.24, -15.61, 0, 1, 0], [-4.49, 0.94, -15.91, 0, 0, -1],
      [-4.59, -1.06, -15.61, -1, 0, 0], [-4.49, -1.36, -15.61, 0, -1, 0], [-4.49, -1.06, -15.91, 0, 0, -1],
      [-4.03, 1.97, 15.99, -0.71, 0.71, 0], [-3.75, 2.11, 15.99, 0.71, 0.71, 0], [-3.96, 1.9, 16.29, 0, 0, 1],
      [-4.59, -1.06, 9.59, -1, 0, 0], [-4.49, -1.36, 9.59, 0, -1, 0], [-4.49, -1.06, 9.89, 0, 0, 1],
      [4.59, 0.94, -15.61, 1, 0, 0], [4.49, 1.24, -15.61, 0, 1, 0], [4.49, 0.94, -15.91, 0, 0, -1],
      [4.59, -1.06, -15.61, 1, 0, 0], [4.49, -1.36, -15.61, 0, -1, 0], [4.49, -1.06, -15.91, 0, 0, -1],
      [4.03, 1.97, 15.99, 0.71, 0.71, 0], [3.75, 2.11, 15.99, -0.71, 0.71, 0], [3.96, 1.9, 16.29, 0, 0, 1],
      [4.59, -1.06, 9.59, 1, 0, 0], [4.49, -1.36, 9.59, 0, -1, 0], [4.49, -1.06, 9.89, 0, 0, 1],
    ],
  },
  // Harpyie (har-gelenke.json): je zwei Düsen unter den vier Gondeln (gelandet nach unten), sechs Hubdüsen im Boden, acht Steuerblöcke
  harpyie: {
    hub: [
      [-7.7, -3.35, -7.49, 0, -1, 0, 0.5], [-7.7, -3.35, -9.13, 0, -1, 0, 0.5], [-8.6, 1.65, 8.71, 0, -1, 0, 0.5], [-8.6, 1.65, 7.07, 0, -1, 0, 0.5],
      [7.7, -3.35, -7.49, 0, -1, 0, 0.5], [7.7, -3.35, -9.13, 0, -1, 0, 0.5], [8.6, 1.65, 8.71, 0, -1, 0, 0.5], [8.6, 1.65, 7.07, 0, -1, 0, 0.5],
      [-1.2, -3.63, 0.09, 0, -1, 0, 0.36], [1.2, -3.63, 0.09, 0, -1, 0, 0.36], [-1.2, -3.63, 5.09, 0, -1, 0, 0.36], [1.2, -3.63, 5.09, 0, -1, 0, 0.36],
      [-1.2, -3.63, 10.09, 0, -1, 0, 0.36], [1.2, -3.63, 10.09, 0, -1, 0, 0.36],
    ],
    rcs: [
      [-2.09, -1.08, -15.91, -1, 0, 0], [-2, -0.81, -15.91, 0, 1, 0], [-2, -1.08, -16.18, 0, 0, -1],
      [-2.01, -2.41, -15.31, -0.89, -0.46, 0], [-1.81, -2.61, -15.31, 0.46, -0.89, 0], [-1.93, -2.37, -15.58, 0, 0, -1],
      [-3.19, 0.22, 15.71, -0.99, 0, 0.1], [-3.1, 0.49, 15.7, 0, 1, 0], [-3.1, 0.22, 15.97, 0, 0, 1],
      [-3.35, -2.54, 11.69, -0.94, -0.34, 0], [-3.17, -2.77, 11.69, 0.34, -0.94, 0], [-3.26, -2.51, 11.96, 0, 0, 1],
      [2.09, -1.08, -15.91, 1, 0, 0], [2, -0.81, -15.91, 0, 1, 0], [2, -1.08, -16.18, 0, 0, -1],
      [2.01, -2.41, -15.31, 0.89, -0.46, 0], [1.81, -2.61, -15.31, -0.46, -0.89, 0], [1.93, -2.37, -15.58, 0, 0, -1],
      [3.19, 0.22, 15.71, 0.99, 0, 0.1], [3.1, 0.49, 15.7, 0, 1, 0], [3.1, 0.22, 15.97, 0, 0, 1],
      [3.35, -2.54, 11.69, 0.94, -0.34, 0], [3.17, -2.77, 11.69, -0.34, -0.94, 0], [3.26, -2.51, 11.96, 0, 0, 1],
    ],
  },
  // Vesper (asset-src/neu/vesper, vesper-spiel.json „hilfsduesen“, aus dem Modell gemessen): vier Hubdüsen unter den Auslegern,
  // zwölf Gruppen Lagedüsen (Bug oben/unten, Heck oben/unten, Ausleger oben, Außenseite der Ausleger), Strahl senkrecht zur Haut
  vesper: {
    hub: [
      [-7.7, -0.49, 6.92, 0, -1, 0, 0.45], [-7.7, -0.49, 13.42, 0, -1, 0, 0.45], [7.7, -0.49, 6.92, 0, -1, 0, 0.45], [7.7, -0.49, 13.42, 0, -1, 0, 0.45],
    ],
    rcs: [
      [-1.26, 1.47, -13.51, -0.16, 0.96, -0.24], [-1.26, 1.43, -13.69, -0.16, 0.96, -0.24], [-1.25, 1.39, -13.86, -0.16, 0.96, -0.24],
      [-1, 1.53, -12.89, 0.1, -0.97, 0.21], [-1, 1.49, -13.07, 0.1, -0.97, 0.21], [-0.99, 1.46, -13.25, 0.1, -0.97, 0.21],
      [-2, 1.58, 16.31, -0.17, 0.98, 0.12], [-2.01, 1.6, 16.13, -0.17, 0.98, 0.12], [-2.01, 1.62, 15.95, -0.17, 0.98, 0.12],
      [-2.7, -0.93, 15.71, -0.43, -0.88, 0.18], [-2.72, -0.96, 15.53, -0.43, -0.88, 0.18], [-2.73, -0.99, 15.35, -0.43, -0.88, 0.18],
      [-7.7, 0.62, 5.61, 0, 1, -0.04], [-7.7, 0.61, 5.43, 0, 1, -0.04], [-9.27, 0.21, 10.19, -1, -0.03, -0.02],
      [-9.27, 0.21, 10.01, -1, -0.03, -0.02], [-9.26, 0.21, 9.83, -1, -0.03, -0.02], [-9.26, 0.21, 9.65, -1, -0.03, -0.02],
      [1.26, 1.47, -13.51, 0.16, 0.96, -0.24], [1.26, 1.43, -13.69, 0.16, 0.96, -0.24], [1.25, 1.39, -13.86, 0.16, 0.96, -0.24],
      [1, 1.53, -12.89, -0.1, -0.97, 0.21], [1, 1.49, -13.07, -0.1, -0.97, 0.21], [0.99, 1.46, -13.25, -0.1, -0.97, 0.21],
      [2, 1.58, 16.31, 0.17, 0.98, 0.12], [2.01, 1.6, 16.13, 0.17, 0.98, 0.12], [2.01, 1.63, 15.95, 0.17, 0.98, 0.12],
      [2.7, -0.93, 15.71, 0.43, -0.89, 0.18], [2.72, -0.96, 15.53, 0.43, -0.89, 0.18], [2.73, -0.99, 15.35, 0.43, -0.89, 0.18],
      [7.7, 0.62, 5.61, 0, 1, -0.04], [7.7, 0.61, 5.43, 0, 1, -0.04], [9.27, 0.21, 10.19, 1, -0.03, -0.02],
      [9.27, 0.21, 10.01, 1, -0.03, -0.02], [9.26, 0.21, 9.83, 1, -0.03, -0.02], [9.26, 0.21, 9.65, 1, -0.03, -0.02],
    ],
  },
  // Krake: acht Hubgitter in der Unterseite, 22 Steuerdüsen an Nase, Schwenkgondeln und Heck (Lage per Strahl auf der Haut gemessen)
  krake: {
    hub: [
      [-17.8, -4.59, 3.9, 0, -1, 0, 0.9], [17.8, -4.59, 3.9, 0, -1, 0, 0.9], [-24.6, -3.25, 0.3, 0, -1, 0, 0.9], [24.6, -3.25, 0.3, 0, -1, 0, 0.9],
      [-11.7, -4.05, -18, 0, -1, 0, 0.9], [11.7, -4.05, -18, 0, -1, 0, 0.9], [-10.5, -3.32, -31.9, 0, -1, 0, 0.9], [10.5, -3.32, -31.9, 0, -1, 0, 0.9],
    ],
    rcs: [
      [-13.23, 0.63, -33.5, -1, 0, 0], [13.23, 0.63, -33.5, 1, 0, 0], [-9, 0.26, -40.5, 0, 1, 0], [9, 0.26, -40.5, 0, 1, 0],
      [-9, -2.81, -40.5, 0, -1, 0], [9, -2.81, -40.5, 0, -1, 0], [-34.82, -0.37, 12, -1, 0, 0], [34.82, -0.37, 12, 1, 0, 0],
      [-32.5, 4.36, 12, 0, 1, 0], [32.5, 4.36, 12, 0, 1, 0], [-32.5, -5.59, 12, 0, -1, 0], [32.5, -5.59, 12, 0, -1, 0],
      [-14.43, 0.63, -30.5, -1, 0, 0], [14.43, 0.63, -30.5, 1, 0, 0], [-19, -0.53, 35.5, 0, -1, 0], [19, -0.53, 35.5, 0, -1, 0],
      [-18.37, 2.13, 33.5, -1, 0, 0], [18.37, 2.13, 33.5, 1, 0, 0], [-32.5, -0.37, 6.9, 0, 0, -1], [32.5, -0.37, 6.9, 0, 0, -1],
      [-6, -2.37, -51.69, 0, 0, -1], [6, -2.37, -51.69, 0, 0, -1],
    ],
  },
  // Steinbeißer: Hubdüsen in der Unterseite (die Gondeln schwenken dazu nach unten, bergarm.ts), Steuerdüsen per Strahl auf die Haut gesetzt
  // (expedition-tern/miner/skripte/m_duesen.mjs)
  steinbeisser: {
    hub: [
      [-1.2, -1.48, -5.5, 0, -1, 0, 0.28], [1.2, -1.48, -5.5, 0, -1, 0, 0.28], [-1.7, -1.49, 0.7, 0, -1, 0, 0.28], [1.7, -1.49, 0.7, 0, -1, 0, 0.28],
      [-4.2, -1.31, 3.5, 0, -1, 0, 0.28], [4.2, -1.31, 3.5, 0, -1, 0, 0.28],
    ],
    rcs: [
      [-1.77, 0.02, -10, -1, 0, 0], [1.77, 0.02, -10, 1, 0, 0], [-0.9, -0.38, -11.16, 0, 0, -1], [0.9, -0.38, -11.16, 0, 0, -1],
      [-1.9, -1.48, -6.9, 0, -1, 0], [1.9, -1.47, -6.9, 0, -1, 0], [-1.2, 2.6, -5.3, 0, 1, 0], [1.2, 2.6, -5.3, 0, 1, 0],
      [-4.4, 2.16, -1.3, 0, 1, 0], [4.4, 2.16, -1.3, 0, 1, 0], [-4.4, -1.22, -1.3, 0, -1, 0], [4.4, -1.22, -1.3, 0, -1, 0],
      [-2.58, 1.02, 9.3, -1, 0, 0], [2.58, 1.02, 9.3, 1, 0, 0], [-1.2, -1.41, 9.6, 0, -1, 0], [1.2, -1.41, 9.6, 0, -1, 0],
      [-1, 2.67, 9.6, 0, 1, 0], [1, 2.67, 9.6, 0, 1, 0], [-2.1, 1.02, 10.25, 0, 0, 1], [2.1, 1.02, 10.25, 0, 0, 1],
    ],
  },
  // Neuntöter (asset-src/neu/neuntoeter, neuntoeter-spiel.json „hilfsduesen“): vier Hubdüsen unter den Gondeln, vier kleine unter dem Bug, 14 Paar Lagedüsen
  neuntoeter: {
    hub: [
      [-2.58, -0.271, -0.455, 0, -1, 0, 0.3], [-2.58, -0.271, 3.795, 0, -1, 0, 0.3], [-1, -1.971, -6.155, 0, -1, 0, 0.13],
      [-1, -1.981, -5.555, 0, -1, 0, 0.13], [2.58, -0.271, -0.455, 0, -1, 0, 0.3], [2.58, -0.271, 3.795, 0, -1, 0, 0.3],
      [1, -1.971, -6.155, 0, -1, 0, 0.13], [1, -1.981, -5.555, 0, -1, 0, 0.13],
    ],
    rcs: [
      [-0.6, -0.677, -8.516, 0, 0.903, -0.429], [-0.6, -0.733, -8.633, 0, 0.903, -0.429], [-1.32, -1.53, -7.896, -0.923, -0.37, -0.107],
      [-1.308, -1.525, -8.025, -0.923, -0.37, -0.107], [-1.436, 0.613, 8.616, -0.983, 0.098, 0.158], [-1.457, 0.615, 8.487, -0.983, 0.098, 0.158],
      [-0.55, 1.497, 7.061, 0, 0.999, 0.039], [-0.55, 1.502, 6.931, 0, 0.999, 0.039], [-3.38, 0.835, -2.003, -0.971, -0.063, -0.231],
      [-3.35, 0.837, -2.129, -0.971, -0.063, -0.231], [-2.6, 1.492, 5.816, 0, 0.986, 0.169], [-2.6, 1.514, 5.688, 0, 0.986, 0.169],
      [-3.277, 0.689, 5.916, -0.989, 0, 0.151], [-3.296, 0.689, 5.787, -0.989, 0, 0.151], [0.6, -0.677, -8.516, 0, 0.903, -0.429],
      [0.6, -0.733, -8.633, 0, 0.903, -0.429], [1.32, -1.53, -7.896, 0.923, -0.37, -0.107], [1.308, -1.525, -8.025, 0.923, -0.37, -0.107],
      [1.436, 0.613, 8.616, 0.983, 0.098, 0.158], [1.457, 0.615, 8.487, 0.983, 0.098, 0.158], [0.55, 1.503, 7.061, 0, 0.999, 0.039],
      [0.55, 1.508, 6.931, 0, 0.999, 0.039], [3.38, 0.835, -2.003, 0.971, -0.063, -0.231], [3.35, 0.837, -2.129, 0.971, -0.063, -0.231],
      [2.6, 1.492, 5.816, 0, 0.986, 0.169], [2.6, 1.514, 5.688, 0, 0.986, 0.169], [3.277, 0.689, 5.916, 0.989, 0, 0.151],
      [3.296, 0.689, 5.787, 0.989, 0, 0.151],
    ],
  },
};
export const hatHilfsduesen = (cls: string) => !!D[cls];

interface Strahl { sp: THREE.Sprite; k: number; tau: THREE.Vector3; F: THREE.Vector3; r: number; hub: boolean; jet: Jet }
const _z = new THREE.Vector3(0, 0, 1);
function bauen(cls: string) {
  const g = new THREE.Group(); g.name = 'Hilfsduesen'; g.userData.cls = cls; const list: Strahl[] = [];
  for (const [hub, arr] of [[true, D[cls].hub], [false, D[cls].rcs]] as const) for (const e of arr) {
    const p = new THREE.Vector3(e[0], e[1], e[2]), d = new THREE.Vector3(e[3], e[4], e[5]).normalize(), r = e[6] ?? 0.07;
    const sp = new THREE.Sprite(glowMat(hub ? 0xbfe2ff : 0xeef6ff, 0)); sp.position.copy(p).addScaledVector(d, hub ? 0.15 : 0.05); g.add(sp);
    const q = new THREE.Quaternion().setFromUnitVectors(_z, d);
    const jet = machJet(r, r, hub ? 'heiss' : 'kalt'); jet.m.position.copy(p).addScaledVector(d, -JET_REIN * r); jet.m.quaternion.copy(q); jet.m.visible = false; g.add(jet.m);
    const F = d.clone().negate(), tau = p.clone().cross(F);      // Rückstoß und Drehmoment (Schwerpunkt ≈ Modellmitte)
    if (tau.lengthSq() > 1e-6) tau.divideScalar(Math.max(1, p.length()));
    list.push({ sp, k: 0, tau, F, r, hub, jet });
  }
  g.userData.list = list; return g;
}
let grp: THREE.Group | null = null, rollAlt = 0;
/** Hubwunsch 0 … 1 dieses Bildes (Steigen, Bodennähe), für schwenkbare Triebwerke */
export const HUB = { k: 0 };
const _w = new THREE.Vector3(), _a = new THREE.Vector3();
/** jedes Bild im Flug: g = Schiffsgruppe, Drehraten (rad/s, Gieren um +Y, Nicken um +X), Rolllage (für die Rollrate), Eingaben,
 *  Höhe über Grund (Infinity im All), glut = ein Glühpunkt der Haupttriebwerke: Die Düsen sind nur sichtbar, solange er es ist (am Boden,
 *  außenbords und beim Andocken blendet das Spiel ihn aus, ohne hier vorbeizukommen) */
export function hilfsduesen(g: THREE.Object3D, cls: string, dt: number, gier: number, nick: number, roll: number,
  ein: { sx: number; sv: number; brems: number }, hoehe: number, glut: THREE.Object3D | undefined) {
  if (!D[cls]) { if (grp) { grp.parent?.remove(grp); grp = null; } return; }
  if (!grp || grp.parent !== g || grp.userData.cls !== cls) {
    grp?.parent?.remove(grp); grp = bauen(cls); g.add(grp); rollAlt = roll;
    const ref = { o: glut }; grp.userData.ref = ref; Object.defineProperty(grp, 'visible', { get: () => !ref.o || ref.o.visible, set: () => {}, configurable: true });
  }
  grp.userData.ref.o = glut; const an = !glut || glut.visible;
  const rr = dt > 0 ? (roll - rollAlt) / dt : 0; rollAlt = roll;
  _w.set(nick, gier, rr * 0.6);      // gewünschte Drehung im Schiffsrahmen
  _a.set(ein.sx, ein.sv, ein.brems);      // Schieben: rechts, hoch, Bremsen (= Schub nach hinten, +Z)
  const boden = Number.isFinite(hoehe) ? Math.max(0, Math.min(1, 1 - hoehe / 45)) : 0;
  const hubWunsch = Math.max(ein.sv > 0 ? 1 : ein.sv < 0 ? 0.2 : 0, boden * 0.9);
  HUB.k = hubWunsch;
  for (const s of grp.userData.list as Strahl[]) {
    let w = 0;
    if (s.hub) w = hubWunsch;
    else { w = Math.max(0, s.tau.dot(_w)) * 0.9 + Math.max(0, s.F.dot(_a)) * 0.8; if (w < 0.08) w = 0; w = Math.min(1, w); }
    if (!an) w = 0;
    s.k += (w - s.k) * Math.min(1, dt * (w > s.k ? 30 : s.hub ? 4 : 12));
    const k = s.k, on = k > 0.02;
    const fl = 1 + (Math.random() - 0.5) * (s.hub ? 0.12 : 0.35);
    (s.sp.material as THREE.SpriteMaterial).opacity = on ? 0.22 * k : 0; s.sp.scale.setScalar(s.r * 3.2 * fl);
    if (s.hub) stellJet(s.jet, on ? 0.75 * k : 0, s.r * (2 + 5.5 * k) * fl, Number.isFinite(hoehe) ? 1 : 0, 0.75);      // Hubdüsen heiß, Steuerdüsen als kurze Kaltgasstöße (strahl.ts)
    else stellJet(s.jet, on ? 0.9 * k : 0, s.r * (5 + 13 * k) * fl, 0.4, 0.5);
  }
}
