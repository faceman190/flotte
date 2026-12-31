import * as THREE from 'three';
import { triebwerkAn } from '../game/strahl';
import { glowMat } from '../core/engine';
import { std, texMat, boxUV } from '../core/textures';
import { mesh, alongZ } from './helpers';
import { buildFighter, GM, DK, LT, CIV, MK } from './ships';
import { SHIPS, type ShipId } from '../data/ships';
import { hasModel, modelInstance, type Paint } from './gltfShips';
import { istKLack, lackieren, kLackPasst } from './kasinoLack';

// Einheitliche Beschreibung eines steuerbaren Schiffsmodells (Bug zeigt nach -Z)
export interface ShipModel {
  g: THREE.Group;
  glows: THREE.Sprite[];
  navs: THREE.Sprite[];
  shield: THREE.Mesh;
  extraGuns: THREE.Object3D;
  gunPts: number[][];       // je Seite gespiegelt (x positiv angeben)
  extraGunPts: number[][];  // ab Kanonen-Stufe 2
  laserPts: number[][];     // Ursprung der Laserstrahlen
  drones: THREE.Group[];    // angedockte Drohnen (Bergbaudrohnen)
}

function shieldFor(r: number) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: 0x7cc4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
}
// Schubdüsen: [x, y, z des Düsenendes, Halbachse x, Halbachse y] in Schiffskoordinaten (m), je Modell von hinten und von der Seite ausgemessen
// (2026-12-24). s = −1 und 1 gespiegelt; der Strahl selbst steht in game/strahl.ts.
const DUESEN: Partial<Record<ShipId, number[][]>> = {
  milan: [[0.8, 0.16, 7.9, 0.46, 0.46]],
  mauersegler: [[5.12, 0.042, -0.8, 0.7, 0.7]],      // Ringspalt um den Nadelkegel: der Strahl liegt um die Nadel
  dohle: [[2.95, 0.7, 8.15, 0.48, 0.48]],
  elster: [[3.15, -0.01, 11.25, 0.82, 0.82]],
  pfeil: [[14.02, -0.08, 45.1, 2.7, 1.2], [6.69, -0.38, 45.1, 2.7, 1.2], [2.17, -0.2, 45.1, 0.66, 1.05]],      // zwei breite Gitter und ein schmales je Seite
  kormoran: [[4.8, 0.17, 23, 1.3, 0.7], [7.9, -0.43, 22.6, 0.5, 0.35]],
  kranich: [[6.15, -0.535, 16.05, 0.95, 0.95]],
  moewe: [[2.4, 1.58, 18.29, 0.68, 0.36]],
  harpyie: [[7.7, -2.45, -6.7, 0.5, 0.5], [7.7, -0.95, -6.7, 0.5, 0.5], [8.6, 2.55, 9.5, 0.5, 0.5], [8.6, 4.05, 9.5, 0.5, 0.5]],      // je Gondel zwei Düsen übereinander, im Flug nach hinten
  vesper: [[1.15, 0.214, 17.75, 0.75, 0.27], [7.7, 0.214, 17.9, 1.1, 0.38]],      // flach: unter dem Goldspiegel und in den Auslegern
  neuntoeter: [[2.58, 0.709, 7, 0.5, 0.5]],
  wuerger: [[3.05, -0.04, 11.95, 0.8, 0.48]],
  wisent: [[17, -2.57, 34.2, 2.95, 2.15]],
  krake: [[9.65, -3.1, 52, 1.35, 0.62], [6.75, -3.1, 52, 1.35, 0.62], [32.4, -0.82, 26.6, 1.5, 1.1]],      // breites Gitter im Heck (zwei Strahlen je Seite), Schwenkgondeln außen
  steinbeisser: [[6.4, 1.64, 8.35, 0.86, 0.86]],
};
const HAR_GELENK = [[-1.7, -7.4], [3.3, 8.8]];      // Harpyie: Gelenke der vorderen und hinteren Gondeln [y, z]
/** Triebwerke anbringen: je Düse Glühpunkt und Strahl, je Seite ein Licht an der größten Düse. laenge: Schiffslänge (Strahllänge) */
function triebwerke(g: THREE.Group, glows: THREE.Sprite[], d: number[][], laenge: number, gondeln?: number[][]) {
  const gross = d.reduce((a, b) => (b[3] * b[4] > a[3] * a[4] ? b : a)), gruppe = Math.sqrt(d.reduce((n, e) => n + e[3] * e[4], 0));
  const lang = Math.min(2.2, Math.max(0.85, 0.28 * laenge / (8 * Math.sqrt(gross[3] * gross[4]))));
  for (const e of d) for (const s of [-1, 1]) {
    const sp = new THREE.Sprite(glowMat(0xbfe2ff, 0.2)), r = Math.sqrt(e[3] * e[4]), vor = 0.58 * r;
    sp.position.set(s * e[0], e[1], e[2] + vor);
    triebwerkAn(sp, e[3], e[4], { vor, lang, lichtR: e === gross ? gruppe : 0 });
    const q = gondeln?.find(v => (v[1] < 0) === (e[2] < 0)); if (q) sp.userData.gondel = { y: q[0], z: q[1], dy: e[1] - q[0], dz: sp.position.z - q[1] };
    g.add(sp); glows.push(sp);
  }
}
function engine(g: THREE.Group, x: number, y: number, z: number, r: number, len: number) {
  g.add(alongZ(mesh(new THREE.CylinderGeometry(r, r * 1.15, len, 16), DK, x, y, z)));
  g.add(mesh(new THREE.TorusGeometry(r * 1.02, r * 0.14, 6, 18), MK, x, y, z + len / 2));
}
// Positionslichter (rot/grün) sind entfallen; die Funktion bleibt als leerer Platzhalter für die Aufrufer
function nav(_g: THREE.Group, _navs: THREE.Sprite[], _x: number, _y: number, _z: number, _s = 2) { /* nichts */ }

// Kleine Bergbaudrohne (wird auch frei fliegend genutzt)
export function buildDrone() {
  const d = new THREE.Group();
  d.add(mesh(new THREE.OctahedronGeometry(1.4), LT));
  d.add(mesh(new THREE.TorusGeometry(1.7, 0.18, 6, 16), DK).rotateX(Math.PI / 2));
  const eye = new THREE.Sprite(glowMat(0xffa040, 1)); eye.scale.setScalar(2.4); d.add(eye);
  return d;
}

function elster(): ShipModel {
  const g = new THREE.Group(), glows: THREE.Sprite[] = [], navs: THREE.Sprite[] = [];
  const hull = texMat(0xd8dce2, 'hull_mil', { roughness: 0.5 }, 0.8), mark = std(SHIPS.elster.col, { emissive: SHIPS.elster.col, emissiveIntensity: 0.1 });
  g.add(mesh(new THREE.BoxGeometry(6, 5, 14), hull, 0, 0, 0));
  g.add(mesh(new THREE.BoxGeometry(6.2, 1, 14.2), mark, 0, 1.6, 0));
  // Bergbaukopf vorne
  g.add(alongZ(mesh(new THREE.CylinderGeometry(2.6, 3, 4, 16), DK, 0, -0.4, -9)));
  g.add(alongZ(mesh(new THREE.ConeGeometry(2.6, 3, 16), GM, 0, -0.4, -12.4)).rotateX(Math.PI));
  g.add(mesh(new THREE.TorusGeometry(2.7, 0.3, 6, 20), MK, 0, -0.4, -10.9));
  const em = new THREE.Sprite(glowMat(0xff9a40, 0.8)); em.position.set(0, -0.4, -14); em.scale.setScalar(3); g.add(em);
  // Cockpit
  const can = mesh(new THREE.SphereGeometry(1, 20, 14), std(0x2a2010, { metalness: 1, roughness: 0.05, emissive: 0x2a1a00, emissiveIntensity: 0.5, flatShading: false }), 0, 2.8, -4);
  can.scale.set(1.8, 1.1, 2.6); g.add(can);
  // Frachtkapseln
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.BoxGeometry(3.4, 3.8, 10), CIV, s * 4.9, -0.3, 1.5));
    g.add(mesh(new THREE.BoxGeometry(3.5, 0.6, 10.1), mark, s * 4.9, 1.2, 1.5));
    g.add(alongZ(mesh(new THREE.CylinderGeometry(0.25, 0.25, 3, 8), DK, s * 4.9, -2.4, -4.5)));
    nav(g, navs, s * 6.8, 1, 6);
  }
  for (const s of [-1, 1]) engine(g, s * 2.3, -0.5, 8.6, 1.3, 4);
  triebwerke(g, glows, [[2.3, -0.5, 10.6, 1.1, 1.1]], 28);
  // Scannerschüssel
  const dish = mesh(new THREE.ConeGeometry(1.8, 0.9, 16, 1, true), LT, 0, 3.8, 3.5); dish.rotation.x = -0.6; g.add(dish);
  g.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.4, 6), DK, 0, 3.3, 5.5));
  const shield = shieldFor(13); g.add(shield);
  boxUV(g, 1 / 8);
  g.rotation.order = 'YXZ';
  return { g, glows, navs, shield, extraGuns: new THREE.Group(), gunPts: [[4.9, -2.4, -6]], extraGunPts: [], laserPts: [[0, -0.4, -14]], drones: [] };
}

// Schiff aus einem glTF-Modell: Triebwerke, Waffen und Laser werden aus den Abmessungen abgeleitet
function gltfShip(cls: ShipId, paint: Paint): ShipModel {
  const c = SHIPS[cls], m = modelInstance(c.model, c.len, paint), g = new THREE.Group(), glows: THREE.Sprite[] = [], navs: THREE.Sprite[] = [], drones: THREE.Group[] = [];
  if (istKLack(paint) && kLackPasst(cls)) lackieren(m.obj, paint);      // Lacke der „Feierabend“
  g.add(m.obj);
  const { w, h, l } = m, rear = l * 0.5, front = -l * 0.5;
  triebwerke(g, glows, DUESEN[cls] || [[w * 0.1, 0, rear * 0.96, l / 40, l / 40]], l, cls === 'harpyie' ? HAR_GELENK : undefined);
  for (const s of [-1, 1]) nav(g, navs, s * w * 0.47, h * 0.05, l * 0.15, Math.max(0.9, l / 22));
  // Bergbaudrohnen hängen außen am Rumpf; die Pfeil trägt ihre im Rumpf (sonst schweben sie neben dem breiten Schiff), sie starten dann aus der Schiffsmitte
  if (c.drones && cls !== 'pfeil') for (const s of [-1, 1]) { const d = buildDrone(); d.position.set(s * (w * 0.5 + 1.8), 0, 0); g.add(d); drones.push(d); }
  const shield = shieldFor(Math.max(l, w) * 0.62); g.add(shield);
  g.rotation.order = 'YXZ';
  // Elster: der Strahl kommt aus dem Emitter des Laserturms unter dem Kinn
  // Steinbeißer: Spitze des Laserkopfs am ausgefahrenen Arm
  const laserPts = cls === 'steinbeisser' ? [[0, -2.27, -10.35]] : cls === 'dohle' ? [[0, -1.12, -7.74]] : cls === 'mauersegler' ? [[0, -0.505, -6.24]] : cls === 'milan' ? [[0, -0.46, -5.74]] : cls === 'elster' ? [[0, -2.39, -11.09]] : c.beams > 1 ? [[-w * 0.22, -h * 0.15, front], [w * 0.22, -h * 0.15, front]] : c.laser ? [[0, -h * 0.15, front]] : [];
  return {
    g, glows, navs, shield, extraGuns: new THREE.Group(),
    // Würger: Flügelkanonen unter der Vorderkante, ab Stufe 2 dazu die Schienenkanone unter der Nase
    // Wisent: Flügeltürme, ab Stufe 2 dazu der große Turm oben vorn
    // Neuntöter: schwere Kanonen unter den Gondeln, ab Stufe 2 dazu die Flügelkanonen
    // Krake: Doppelkanone unter dem Bug, ab Stufe 2 dazu die Seitentürme
    gunPts: cls === 'steinbeisser' ? [[0.95, -0.35, -11.2]] : cls === 'krake' ? [[3.4, -3.87, -61.6]] : cls === 'neuntoeter' ? [[2.62, -0.661, -4.555]] : cls === 'vesper' ? [[0.9, -1.45, -13.5]] : cls === 'harpyie' ? [[0.8, -3.143, -18.709]] : cls === 'moewe' ? [[3.98, 2.085, -17.361]] : cls === 'kranich' ? [[3.55, -0.94, 0.8]] : cls === 'dohle' ? [[1.0, -0.79, -6.81]] : cls === 'mauersegler' ? [[1.93, 0.617, -7.03]] : cls === 'milan' ? [[1.04, 0.6, -2.6]] : cls === 'wisent' ? [[10.5, 3.8, -9.1]] : cls === 'kormoran' ? [[7.0, -2.54, -8.8]] : cls === 'elster' ? [[1.32, -0.74, -10.49]] : cls === 'wuerger' ? [[4.9, -0.52, -5.2]] : [[w * 0.16, -h * 0.05, front * 0.8]],
    extraGunPts: cls === 'krake' ? [[25.8, -0.92, -16.8]] : cls === 'neuntoeter' ? [[6.03, 1.819, -1.805]] : cls === 'wisent' ? [[0.6, 6.6, -16.1]] : cls === 'wuerger' ? [[0, -1.1, -12.3]] : [],
    laserPts, drones,
  };
}

// Patrouillenjäger der Bastion: seit 2026-11-18 unser Würger (vorher Modelle aus dem alten Gratis-Paket); ohne Modell der prozedurale Jäger
export function buildAllyModel(_i: number, markCol: number) {
  if (!hasModel(SHIPS.wuerger.model)) { const f = buildFighter(markCol); return { g: f.g, glows: f.glows, navs: f.navs }; }
  const m = gltfShip('wuerger', 'Orange');
  return { g: m.g, glows: m.glows, navs: m.navs };
}

export function buildShipModel(cls: ShipId, paint: Paint = 'Orange'): ShipModel {
  if (hasModel(SHIPS[cls].model)) return gltfShip(cls, paint);
  if (cls === 'elster') return elster();
  const f = buildFighter(SHIPS[cls]?.col ?? SHIPS.milan.col);
  return {
    g: f.g, glows: f.glows, navs: f.navs, shield: f.shield, extraGuns: f.extraGuns,
    gunPts: [[1.45, -0.55, -5.6]], extraGunPts: [[6.55, -0.06, -3.6]], laserPts: [[0, -0.55, -7.2]],
    drones: [],
  };
}
