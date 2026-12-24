import * as THREE from 'three';
import { G } from './state';
import { buildCityModel, cityLoaded, loadCity, initCity } from './city';
import { resetBasePad } from './basewalk';
import { scene, glowMat } from '../core/engine';
import { texMat, boxUV } from '../core/textures';
import { setSky, setSpaceFog } from '../core/sky';
import { setAmbience } from '../core/ambience';
import { rng, hashStr, rand, d3 } from '../core/util';
import { SECTOR, gatePos, FACTION, type SectorDef, type StationDef, type FieldDef, type Faction } from '../data/galaxy';
import { ITEMS, type ItemId, type RockKind } from '../data/items';
import { oreTable, rockKinds } from '../data/ores';
import { buildCarrier, CARRIER_DOCK, CARRIER_LAUNCH, carrierSpheres } from '../models/ships';
import { buildStation, buildOutpost, buildGate } from '../models/structures';
import { burst, clearParticles } from './fx';
import { sndOut as snd } from '../core/audio';   // im Inneren einer Station stumm (siehe audio.ts)
import { planetLook } from '../data/planets';
import { buildModelStation, buildCarrierModel, buildBaseModel, baseLoaded, loadBase } from '../models/stationModels';
import { SHARED } from './shared';
import { buildEisenkrone, eisenkroneReady, loadEisenkrone } from '../models/eisenkrone';
import { buildPumpwerk, pumpwerkBereit, pumpwerkLaden } from '../models/pumpwerk';
import { buildFeierabend, feierabendBereit, feierabendLaden } from '../models/feierabend';

// ---------------- Typen der Sektor-Objekte ----------------
export interface Station {
  def: StationDef; id: string; kind: StationDef['kind']; name: string;
  x: number; y: number; z: number; yaw: number;
  mesh: THREE.Group; model: any;
  dock: { x: number; y: number; z: number };
  launch: { x: number; y: number; z: number; yaw: number };
  sph: number[][]; R: number; flak: number;
}
export interface Gate {
  to: string; name: string; faction: Faction;
  x: number; y: number; z: number; nx: number; nz: number;
  mesh: THREE.Group; model: ReturnType<typeof buildGate>;
}
export interface Core { x: number; y: number; z: number; r: number }
// cores: dichte Kerne im Feld (dort drängen sich die Brocken)
export interface Field { def: FieldDef; x: number; y: number; z: number; r: number; n: number; rng: ReturnType<typeof rng>; cores: Core[] }
// Geröll und Brocken: reine Kulisse der Felder (nicht abbaubar, nicht im Netz geteilt). solid: fester Brocken, sonst zerplatzt er am Rumpf.
export interface Deco { x: number; y: number; z: number; r: number; im: THREE.InstancedMesh; i: number; solid: boolean; gone: boolean }
export interface Ore { k: ItemId; p: number }
export interface Asteroid {
  x: number; y: number; z: number; r: number; r0: number; kind: RockKind; hp: number;
  vx: number; vy: number; vz: number; wx: number; wy: number; mesh: THREE.Mesh; field: Field | null;
  id?: number;       // Kennung in der gemeinsamen Welt (vom Gastgeber vergeben)
  comp: Ore[];       // Zusammensetzung, absteigend nach Anteil
  yld: number;       // verbleibender Ertrag in Einheiten
  max: number;
  scanT: number;     // > 0: vom Scanner erfasst (Sekunden)
}
export interface Pickup { x: number; y: number; z: number; vx: number; vy: number; vz: number; k: ItemId; amt: number; life: number; mesh: THREE.Mesh }

export const world = {
  def: null as SectorDef | null,
  stations: [] as Station[],
  gates: [] as Gate[],
  fields: [] as Field[],
  asteroids: [] as Asteroid[],
  deco: [] as THREE.InstancedMesh[],   // Geröll und Brocken der Felder (siehe buildDeco)
  pickups: [] as Pickup[],
  traffic: [] as any[],
  allies: [] as any[],
  enemies: [] as any[],
  bullets: [] as any[],
  ebullets: [] as any[],
  rockets: [] as any[],
  spawnT: 0, trafficT: 0, regrowT: 0, allyT: 0,
  hiveT: [] as number[],
  // Planetenoberfläche
  surface: null as null | { planet: string; limit: number; type?: string },
  ground: null as null | ((x: number, z: number) => number),
  extras: [] as THREE.Object3D[],       // zusätzliche Szenenobjekte (Gelände, Anflugzone) – werden beim Leeren entfernt
  orbit: null as null | { x: number; y: number; z: number; name: string; mesh: THREE.Object3D },
  // feste Großobjekte außer Stationen (Orte im Sektor, src/game/orte.ts): Kollision mit dem Schiff, halten Geschosse auf
  solids: [] as { x: number; y: number; z: number; sph: number[][]; R: number }[],
};
// Zusätzliche Inhalte eines Sektors (Orte wie Übungsgelände und Werft, Leitbojen): werden nach buildSector aufgerufen, beim Leeren clear
export const sectorHooks: { build: (id: string) => void; clear: () => void }[] = [];
// Größe des geladenen Sektors (große Sektoren wie Heimstatt geben sie in galaxy.ts vor, size). Wird in buildSector gesetzt; Importe sehen den neuen Wert.
export let SECTOR_RADIUS = 8000, SECTOR_HEIGHT = 1600;

// ---------------- Asteroiden ----------------
const ROCK: Record<RockKind, THREE.MeshStandardMaterial> = {
  metal: texMat(0xffffff, 'rock', { roughness: 0.85, metalness: 0.1, emissive: 0x2e2a24 }),
  ice: texMat(0xeaf6ff, 'rock', { roughness: 0.3, metalness: 0.1, emissive: 0x2a3e52 }),
  crystal: texMat(0x9484b0, 'rock', { roughness: 0.5, metalness: 0.3, emissive: 0x1c0c34 }),
};
// Gesteinsfarbe und leuchtende Adern verraten das Haupterz
const TINT: Partial<Record<ItemId, number>> = { kupfer: 0xffd2bc, titan: 0xd2deff, iridium: 0xeee4c4 };
const ROCK_T: Record<string, THREE.MeshStandardMaterial> = {};
function rockMat(kind: RockKind, main: ItemId) {
  if (kind !== 'metal' || !TINT[main]) return ROCK[kind];
  return ROCK_T[main] || (ROCK_T[main] = texMat(TINT[main]!, 'rock', { roughness: 0.85, metalness: 0.2, emissive: 0x1a1612 }));
}
export const yieldFor = (r: number) => (r >= 80 ? 52 : r >= 56 ? 36 : r >= 40 ? 26 : r >= 26 ? 13 : 5);

// Zusammensetzung aus der Erztabelle der Region
function makeComp(kind: RockKind, field: Field | null, R: () => number): Ore[] {
  const def = world.def;
  const table = def && field ? oreTable(def, field.def, kind) : kind === 'ice' ? { eis: 1 } : kind === 'crystal' ? { ferrit: 1 } : { erz: 1 };
  const entries = Object.entries(table) as [ItemId, number][];
  const pickW = (ex: ItemId[]) => {
    const c = entries.filter(([k]) => !ex.includes(k)), tot = c.reduce((a, [, w]) => a + w, 0);
    let r = R() * tot;
    for (const [k, w] of c) { r -= w; if (r <= 0) return k; }
    return c.length ? c[c.length - 1][0] : null;
  };
  // Iridium ist außerhalb des Ferrox-Gebiets nur Beimischung (höchstens 10 % eines Brockens, seit 2026-12-22): Ganze Iridiumbrocken im Splittergürtel
  // brachten der Elster gut 8.000 Credits je Fuhre, das Zehnfache aller anderen Arbeit (docs/wirtschaft.md)
  const spur = def?.faction !== 'ferrox' && entries.length > 1;
  const main = pickW(spur ? ['iridium'] : [])!, comp: Ore[] = [{ k: main, p: 0.5 + R() * 0.3 }];
  const second = R() < 0.6 ? pickW([main]) : null;
  if (second) {
    const third = R() < 0.3 ? pickW([main, second]) : null;
    const rest = 1 - comp[0].p;
    if (third) { comp.push({ k: second, p: rest * 0.65 }, { k: third, p: rest * 0.35 }); }
    else comp.push({ k: second, p: rest });
  } else comp[0].p = 1;
  if (spur) for (const c of comp) if (c.k === 'iridium' && c.p > 0.1) { comp[0].p += c.p - 0.1; c.p = 0.1; }
  return comp;
}
export function pickOre(a: Asteroid): ItemId {
  let r = Math.random();
  for (const o of a.comp) { r -= o.p; if (r <= 0) return o.k; }
  return a.comp[0].k;
}
// Gemeinsame Welt: Meldungen an den Netzcode, wenn dieser Client nicht Gastgeber ist
export const astHooks = { gone: (_a: Asteroid, _how: 'mined' | 'break' | 'blast') => {}, yld: (_a: Asteroid) => {} };
const ORE_GEO = new THREE.OctahedronGeometry(1);
const SHARD_M = new THREE.MeshStandardMaterial({ color: 0xb070ff, emissive: 0x7030ff, emissiveIntensity: 1.1, metalness: 0.2, roughness: 0.15, flatShading: true });

// Felsmodell für Asteroiden (asset-src/data/Rock.json aus scripts/rock2 bzw. der OBJ-Datei, Bilder tex/rock_d und tex/rock_n): wird beim Start geladen.
// Solange es fehlt, entstehen die bisherigen berechneten Brocken.
let RK_GEO: THREE.BufferGeometry | null = null, RK_LO: THREE.BufferGeometry | null = null, RK_TEX: THREE.Texture | null = null, RK_NRM: THREE.Texture | null = null;
export async function loadRockModel() {
  try {
    const files = (window as any).DATAFILES || {}, url = files.Rock, tex = (window as any).TEXDATA || {};
    if (!url) return;
    const { mergeVertices } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');
    const load = async (u: string) => {
      const d = await (await fetch(u)).json() as { pos: number[]; uv: number[] };
      let g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(d.pos), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(d.uv), 2));
      g = mergeVertices(g, 1e-4); g.computeVertexNormals(); g.center(); g.computeBoundingSphere();
      const k = 1 / (g.boundingSphere!.radius || 1); g.scale(k, k, k);   // auf Radius 1 bringen
      return g;
    };
    const g2 = await load(url);
    // leichte Fassung (scripts/rock-lo.mjs) für die vielen kleinen Brocken; fehlt sie, dient das volle Modell
    if (files.RockLo) try { RK_LO = await load(files.RockLo); } catch { RK_LO = null; }
    const tl = new THREE.TextureLoader();
    if (tex.rock_d) { RK_TEX = tl.load(tex.rock_d); RK_TEX.colorSpace = THREE.SRGBColorSpace; RK_TEX.flipY = false; RK_TEX.anisotropy = 4; }
    if (tex.rock_n) { RK_NRM = tl.load(tex.rock_n); RK_NRM.flipY = false; }
    RK_GEO = g2;
  } catch (e) { console.warn('Felsmodell nicht geladen; Asteroiden bleiben berechnet.', e); }
}
// Felsmodell: sein eigenes Farb- und Reliefbild auf ein (gemeinsames) Material legen
function skin<T extends THREE.Material>(mat: T) {
  const mm = mat as any;
  if (RK_GEO && RK_TEX && mm.map !== RK_TEX) { mm.map = RK_TEX; mm.normalMap = RK_NRM; mm.needsUpdate = true; }
  return mat;
}
export function rockGeo(r: number) {
  if (RK_GEO) { const g0 = RK_GEO.clone(); g0.scale(r * 1.15, r * 0.95, r * 1.1); return g0; }
  const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position, m = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
    let s = m.get(k);
    if (s === undefined) { s = rand(0.7, 1.12); m.set(k, s); }
    p.setXYZ(i, x * s, y * s * 0.85, z * s);
  }
  g.computeVertexNormals();
  return g;
}

export function makeAst(x: number, y: number, z: number, r: number, kind: RockKind, field: Field | null = null, comp?: Ore[], yieldFrac = 1) {
  comp = comp || makeComp(kind, field, field ? field.rng.next : Math.random);
  const m = new THREE.Mesh(rockGeo(r), skin(rockMat(kind, comp[0].k)));
  boxUV(m, 1 / (r * 1.4));
  // (Die bunten Erzpunkte auf dem Gestein sind entfallen: Man sieht nur den Stein. Was drin steckt, zeigt der Scanner.)
  if (kind === 'crystal') {
    // herausragende Kristallsplitter
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(ORE_GEO, SHARD_M), dir = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
      s.position.copy(dir).multiplyScalar(r * 0.8);
      s.scale.set(r * 0.12, r * 0.45, r * 0.12);
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      m.add(s);
    }
  }
  m.position.set(x, y, z);
  m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
  scene.add(m);
  const mx = yieldFor(r), yld = Math.max(1, Math.round(mx * yieldFrac));
  const a: Asteroid = { x, y, z, r, r0: r, kind, hp: r * 1.3, vx: rand(-3, 3), vy: rand(-1.5, 1.5), vz: rand(-3, 3), wx: rand(-0.3, 0.3), wy: rand(-0.3, 0.3), mesh: m, field, comp, yld, max: mx, scanT: 0 };
  world.asteroids.push(a);
  return a;
}
export function removeAst(i: number) {
  const a = world.asteroids[i];
  scene.remove(a.mesh);
  a.mesh.geometry.dispose();
  world.asteroids.splice(i, 1);
}
export function breakAst(i: number, drops = true) {
  const a = world.asteroids[i];
  const col = a.kind === 'ice' ? '#d8f0ff' : a.kind === 'crystal' ? '#c070ff' : '#d9822b';
  burst(a.x, a.y, a.z, col, 20 + a.r, a.r * 1.6, 1);
  burst(a.x, a.y, a.z, '#8a8f9a', 14, a.r, 1.3);
  snd(160, 0.18, 'triangle', 0.05, -100);
  removeAst(i);
  const nr = a.r0 > 70 ? 44 : a.r0 > 36 ? 30 : a.r0 > 20 ? 16 : 0, frac = a.yld / a.max;
  // Mitspieler (nicht Gastgeber): Bruchstücke erzeugt der Gastgeber, die Beute bleibt hier
  if (SHARED.client) { astHooks.gone(a, 'break'); if (!nr) for (let j = 0; j < Math.max(1, Math.round(a.yld * 0.3)); j++) dropPick(a.x, a.y, a.z, pickOre(a), 1); return; }
  if (nr && frac > 0.3) for (let j = 0; j < 2; j++) {
    const c = makeAst(a.x + rand(-8, 8), a.y + rand(-8, 8), a.z + rand(-8, 8), nr, a.kind, a.field, a.comp, frac);
    c.vx = a.vx + rand(-30, 30); c.vy = a.vy + rand(-18, 18); c.vz = a.vz + rand(-30, 30);
    c.scanT = a.scanT;
  }
  const n = nr ? 1 : Math.max(1, Math.round(a.yld * 0.3));
  if (drops) for (let j = 0; j < n; j++) dropPick(a.x, a.y, a.z, pickOre(a), 1);
}

// Größen der abbaubaren Brocken: vom kleinen Stück bis zum Riesen
const SIZES = [16, 16, 30, 30, 30, 44, 44, 44, 64, 92];
const FLAT = 0.4;   // Felder sind flache Scheiben: Höhe im Verhältnis zur Breite
const blocked = (x: number, y: number, z: number, pad: number) =>
  world.stations.some(s => d3(x, y, z, s.x, s.y, s.z) < s.R + 160 + pad) || world.gates.some(g => d3(x, y, z, g.x, g.y, g.z) < 260 + pad);
function fieldRock(f: Field, edge = false) {
  const R = f.rng, d = f.def;
  for (let t = 0; t < 30; t++) {
    const dir = new THREE.Vector3(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)).normalize();
    // die Hälfte drängt sich in den dichten Kernen, der Rest verteilt sich über das ganze Feld
    const core = !edge && f.cores.length && R.next() < 0.5 ? R.pick(f.cores) : null;
    const dist = core ? core.r * Math.cbrt(R.next()) : edge ? f.r * R.range(0.85, 1) : f.r * Math.cbrt(R.next());
    const c = core || f, fl = core ? 0.6 : FLAT;
    const x = c.x + dir.x * dist, y = c.y + dir.y * dist * fl, z = c.z + dir.z * dist;
    const r = R.pick(SIZES);
    if (blocked(x, y, z, r)) continue;
    if (world.asteroids.some(a => d3(x, y, z, a.x, a.y, a.z) < a.r + r + 8)) continue;
    const roll = R.next(), kinds = rockKinds(d);
    const kind: RockKind = kinds.length === 1 ? kinds[0] : roll < (d.kind === 'mixed' ? 0.6 : 0.7) ? kinds[0] : kinds[1];
    return makeAst(x, y, z, r, kind, f);
  }
  return null;
}

// ---------------- Geröll und Brocken (Kulisse) ----------------
// Hunderte kleine Steine je Feld als wenige Sammelobjekte (InstancedMesh): Geröll (1–5 m) zerplatzt am Rumpf,
// Brocken (6–22 m) sind fest. Beides ist nicht abbaubar und entsteht auf jedem Gerät gleich aus dem Feldnamen.
const DECO_CELL = 160, decoGrid = new Map<number, Deco[]>(), ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
const dcell = (v: number) => Math.floor(v / DECO_CELL) + 512;
const dkey = (cx: number, cy: number, cz: number) => cx + cy * 1024 + cz * 1048576;
let DECO_GEO: THREE.BufferGeometry | null = null, DECO_SRC: THREE.BufferGeometry | null = null;
function decoGeo() {
  const src = RK_LO || RK_GEO;
  if (DECO_GEO && DECO_SRC === src) return DECO_GEO;
  DECO_SRC = src;
  const g = src ? src.clone() : rockGeo(1);
  boxUV(new THREE.Mesh(g, skin(ROCK.metal)), 1 / 1.4);
  return (DECO_GEO = g);
}
function buildDeco(f: Field, id: string) {
  const R = rng(hashStr('deko' + id + f.def.pos.join(',')));
  const geo = decoGeo(), mat = skin(ROCK[rockKinds(f.def)[0]]);
  const nSmall = Math.min(1500, Math.round(f.n * 9)), nBig = Math.min(380, Math.round(f.n * 2.4));
  const own = world.asteroids.filter(a => a.field === f);
  const lots: { x: number; y: number; z: number; s: number; solid: boolean }[][] = [[], [], [], [], [], []];
  for (let i = 0; i < nSmall + nBig; i++) {
    const solid = i >= nSmall, s = solid ? 6 + 16 * Math.pow(R.next(), 2.2) : 1.2 + 4 * Math.pow(R.next(), 2);
    for (let t = 0; t < 8; t++) {
      const dir = new THREE.Vector3(R.range(-1, 1), R.range(-1, 1), R.range(-1, 1)).normalize(), mode = R.next();
      let x: number, y: number, z: number;
      if (mode < 0.45 && f.cores.length) { const c = R.pick(f.cores), dist = c.r * 1.15 * Math.cbrt(R.next()); x = c.x + dir.x * dist; y = c.y + dir.y * dist * 0.6; z = c.z + dir.z * dist; }
      else if (mode < 0.7 && own.length && !solid) { const a = R.pick(own), dist = a.r * R.range(1.25, 4); x = a.x + dir.x * dist; y = a.y + dir.y * dist; z = a.z + dir.z * dist; }   // Geröll um die großen Brocken
      else { const dist = f.r * Math.cbrt(R.next()); x = f.x + dir.x * dist; y = f.y + dir.y * dist * FLAT; z = f.z + dir.z * dist; }
      if (blocked(x, y, z, s)) continue;
      if (solid && own.some(a => d3(x, y, z, a.x, a.y, a.z) < a.r + s + 5)) continue;
      const k = Math.min(5, Math.floor((Math.atan2(z - f.z, x - f.x) + Math.PI) / (Math.PI * 2) * 6));
      lots[k].push({ x, y, z, s, solid });
      break;
    }
  }
  // sechs Tortenstücke je Feld: so blendet die Grafikkarte ganze Stücke aus, die nicht im Bild sind
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
  for (const lot of lots) {
    if (!lot.length) continue;
    const im = new THREE.InstancedMesh(geo, mat, lot.length);
    lot.forEach((o, i) => {
      Q.setFromEuler(E.set(R.range(0, 6.28), R.range(0, 6.28), R.range(0, 6.28)));
      M.compose(V.set(o.x, o.y, o.z), Q, S.set(o.s * R.range(0.8, 1.25), o.s * R.range(0.7, 1.1), o.s * R.range(0.8, 1.25)));
      im.setMatrixAt(i, M);
      const d: Deco = { x: o.x, y: o.y, z: o.z, r: o.s * 0.8, im, i, solid: o.solid, gone: false }, key = dkey(dcell(o.x), dcell(o.y), dcell(o.z));
      const l = decoGrid.get(key); if (l) l.push(d); else decoGrid.set(key, [d]);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    scene.add(im);
    world.deco.push(im);
  }
}
// Steine der Kulisse in der Nähe eines Punktes (für die Kollision des Spielers)
const NEAR: Deco[] = [];
export function decoNear(x: number, y: number, z: number, rad: number) {
  NEAR.length = 0;
  if (!world.deco.length) return NEAR;
  for (let cx = dcell(x - rad); cx <= dcell(x + rad); cx++) for (let cy = dcell(y - rad); cy <= dcell(y + rad); cy++) for (let cz = dcell(z - rad); cz <= dcell(z + rad); cz++) {
    const l = decoGrid.get(dkey(cx, cy, cz));
    if (l) for (const d of l) if (!d.gone) NEAR.push(d);
  }
  return NEAR;
}
function hideDeco(d: Deco) { d.gone = true; d.im.setMatrixAt(d.i, ZERO_M); d.im.instanceMatrix.needsUpdate = true; }
// Geröll zerplatzt beim Aufprall zu Staub
export function shatterDeco(d: Deco) {
  hideDeco(d);
  burst(d.x, d.y, d.z, '#8a8f9a', 8 + d.r * 2, d.r * 3, 0.8);
}
// Einen Raum frei räumen: Asteroiden, Geröll und Brocken im Umkreis verschwinden (z. B. um das Halden-Tor im Vorspann)
export function clearRocks(hit: (x: number, y: number, z: number, r: number) => boolean) {
  for (let i = world.asteroids.length - 1; i >= 0; i--) { const a = world.asteroids[i]; if (hit(a.x, a.y, a.z, a.r)) removeAst(i); }
  for (const l of decoGrid.values()) for (const d of l) if (!d.gone && hit(d.x, d.y, d.z, d.r)) hideDeco(d);
}

// Treibende Asteroiden bleiben grob in ihrem Feld; abgebaute Felder wachsen langsam nach
export function updateAsteroids(dt: number) {
  for (const a of world.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
    if (a.field) {
      const f = a.field, dx = a.x - f.x, dz = a.z - f.z, dist = Math.hypot(dx, dz);
      if (dist > f.r * 1.3) { a.vx -= dx / dist * 6 * dt; a.vz -= dz / dist * 6 * dt; }
      const k = Math.pow(0.97, dt); a.vx *= k; a.vy *= k; a.vz *= k;
    }
    a.mesh.position.set(a.x, a.y, a.z);
    a.mesh.rotation.x += a.wx * dt; a.mesh.rotation.y += a.wy * dt;
  }
  world.regrowT -= dt;
  if (world.regrowT <= 0 && !SHARED.client) {   // nachwachsen lässt nur der Gastgeber
    world.regrowT = 12;
    for (const f of world.fields) {
      const cnt = world.asteroids.filter(a => a.field === f).length;
      if (cnt < f.n * 0.75) fieldRock(f, true);
    }
  }
}

// ---------------- Beute ----------------
const PICK_GEO = new THREE.OctahedronGeometry(1.8), SCRAP_GEO = new THREE.TorusGeometry(1.4, 0.5, 6, 8);
const PICK_M = {} as Record<ItemId, THREE.Material>, PICK_G = {} as Record<ItemId, THREE.SpriteMaterial>;
for (const k of Object.keys(ITEMS) as ItemId[]) { PICK_M[k] = new THREE.MeshBasicMaterial({ color: ITEMS[k].c }); PICK_G[k] = glowMat(ITEMS[k].c, 0.7); }

export function dropPick(x: number, y: number, z: number, k: ItemId, amt: number, sp = 35) {
  const v = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(8, sp));
  const m = new THREE.Mesh(k === 'schrott' ? SCRAP_GEO : PICK_GEO, PICK_M[k]);
  const g = new THREE.Sprite(PICK_G[k]); g.scale.setScalar(9); m.add(g);
  m.position.set(x, y, z);
  scene.add(m);
  world.pickups.push({ x, y, z, vx: v.x, vy: v.y, vz: v.z, k, amt, life: 90, mesh: m });
}

// ---------------- Stationen & Tore ----------------
const Y = new THREE.Vector3(0, 1, 0);
// Eisenkrone: Das Hangartor (im Modell +X) zeigt schräg zur Bastion, die Erzannahme am anderen Ende zum Metallfeld
const PUMPWERK_YAW = Math.PI - Math.atan2(9460, 24600);   // Hangartor (Modell +X) zur Bastion
const FEIERABEND_YAW = Math.PI - Math.atan2(7600, -9200);   // Hangartor (Modell +X) zur Bastion
const EISENKRONE_YAW = 0.869;   // seit Alpha 1.50 (Eisenkrone 20 km südlich der Bastion): 0.455 + 0.414, damit das Tor wie früher schräg zur Bastion zeigt
export function addStation(sd: StationDef, yaw: number) {
  let model: any;
  if (sd.city && !cityLoaded(sd.city)) {
    // Stadt noch nicht geladen: vorerst die Basis (14 m höher, wie üblich), danach austauschen
    addStation({ ...sd, city: undefined, pos: [sd.pos[0], sd.pos[1] + 13.7, sd.pos[2]] }, yaw);
    loadCity(sd.city).then(ok => {
      const i = world.stations.findIndex(s => s.id === sd.id && !(s.def as any).city);
      if (!ok || i < 0 || G.dockedAt === world.stations[i]) return;
      const old = world.stations[i]; scene.remove(old.mesh); world.stations.splice(i, 1); resetBasePad();
      addStation(sd, yaw);
    });
    return;
  }
  if (sd.model && sd.id.endsWith('_base') && !baseLoaded(sd.model)) {
    // eigenes Basis-Modell noch nicht geladen: vorerst der Außenposten, danach austauschen
    addStation({ ...sd, model: undefined }, yaw);
    loadBase(sd.model).then(ok => {
      const i = world.stations.findIndex(s => s.id === sd.id && !s.def.model);
      if (!ok || i < 0 || !world.surface || G.dockedAt === world.stations[i]) return;
      const old = world.stations[i]; scene.remove(old.mesh); world.stations.splice(i, 1); resetBasePad();
      addStation(sd, yaw);
    });
    return;
  }
  if (sd.id === 'eisenkrone' && !eisenkroneReady()) {
    // eigenes Modell noch nicht geladen: vorerst die übliche Station, danach austauschen
    loadEisenkrone().then(ok => {
      const i = world.stations.findIndex(s => s.id === sd.id);
      if (!ok || i < 0 || world.def?.id !== 'heimstatt' || G.dockedAt === world.stations[i]) return;
      const old = world.stations[i]; scene.remove(old.mesh); world.stations.splice(i, 1);
      addStation(sd, yaw);
    });
  }
  if (sd.id === 'pumpwerk' && !pumpwerkBereit()) {
    // Modell aus dem Hintergrund-Paket noch nicht da: vorerst die übliche Station, danach austauschen (wie bei der Eisenkrone)
    pumpwerkLaden().then(ok => {
      const i = world.stations.findIndex(s => s.id === sd.id);
      if (!ok || i < 0 || world.def?.id !== 'heimstatt' || G.dockedAt === world.stations[i]) return;
      const old = world.stations[i]; scene.remove(old.mesh); world.stations.splice(i, 1);
      addStation(sd, yaw);
    });
  }
  if (sd.id === 'feierabend' && !feierabendBereit()) {
    // Spielschiff (docs/kasino.md): ebenso erst die übliche Station, dann das eigene Modell
    feierabendLaden().then(ok => {
      const i = world.stations.findIndex(s => s.id === sd.id);
      if (!ok || i < 0 || world.def?.id !== 'heimstatt' || G.dockedAt === world.stations[i]) return;
      const old = world.stations[i]; scene.remove(old.mesh); world.stations.splice(i, 1);
      addStation(sd, yaw);
    });
  }
  if (sd.city) model = buildCityModel(sd.city);
  else if (sd.id === 'eisenkrone' && (model = buildEisenkrone())) yaw = EISENKRONE_YAW;
  else if (sd.id === 'pumpwerk' && (model = buildPumpwerk())) yaw = PUMPWERK_YAW;
  else if (sd.id === 'feierabend' && (model = buildFeierabend())) yaw = FEIERABEND_YAW;
  else if (sd.kind === 'carrier') {
    // neues Modell aus Blender, falls geladen; sonst die frühere Bastion aus Grundformen
    model = buildCarrierModel();
    if (!model) { const c = buildCarrier(); model = { g: c.g, lights: c.lights, navs: [], glows: c.glows, turrets: c.turrets, dock: CARRIER_DOCK, launch: CARRIER_LAUNCH, sph: carrierSpheres(), R: 250 }; }
    yaw = 0;
  } else {
    // KI-Modelle, falls geladen; sonst die eingebauten Grundformen
    const isBase = sd.id.endsWith('_base');
    model = (isBase ? buildBaseModel(sd.model) || buildModelStation('base', 170, { ground: 14, cell: 26, R: 130 })
      : sd.kind === 'station' ? buildModelStation('station', 380, { cell: 40, R: 230 })
      : buildModelStation('outpost', 210, { cell: 30, R: 130 }))
      || (sd.kind === 'station' ? buildStation() : buildOutpost());
  }
  model.g.position.set(...sd.pos);
  model.g.rotation.y = yaw;
  scene.add(model.g);
  const tf = (o: { x: number; y: number; z: number }) => {
    const v = new THREE.Vector3(o.x, o.y, o.z).applyAxisAngle(Y, yaw);
    return { x: sd.pos[0] + v.x, y: sd.pos[1] + v.y, z: sd.pos[2] + v.z };
  };
  const L = tf(model.launch);
  world.stations.push({
    def: sd, id: sd.id, kind: sd.kind, name: sd.name, x: sd.pos[0], y: sd.pos[1], z: sd.pos[2], yaw,
    mesh: model.g, model, dock: tf(model.dock), launch: { ...L, yaw: model.launch.yaw + yaw },
    sph: model.sph.map(([x, y, z, r]: number[]) => { const v = new THREE.Vector3(x, y, z).applyAxisAngle(Y, yaw); return [v.x, v.y, v.z, r]; }),
    R: model.R, flak: 0,
  });
  if (model.city) initCity(world.stations[world.stations.length - 1]);
}
function addGate(to: string) {
  const def = world.def!, p = gatePos(def.id, to), toDef = SECTOR[to];
  const m = buildGate(FACTION[toDef.faction].gate);
  m.g.position.set(...p);
  m.g.lookAt(0, p[1], 0);
  scene.add(m.g);
  const l = Math.hypot(p[0], p[2]) || 1;
  world.gates.push({ to, name: toDef.name, faction: toDef.faction, x: p[0], y: p[1], z: p[2], nx: -p[0] / l, nz: -p[2] / l, mesh: m.g, model: m });
}

// ---------------- Sektor laden / leeren ----------------
export function disposeTree(o: THREE.Object3D) { o.traverse((c: any) => { if (c.geometry) c.geometry.dispose(); }); }

export function clearSector() {
  for (const s of world.stations) { scene.remove(s.mesh); disposeTree(s.mesh); }
  for (const g of world.gates) { scene.remove(g.mesh); disposeTree(g.mesh); }
  for (const a of world.asteroids) { scene.remove(a.mesh); a.mesh.geometry.dispose(); }
  for (const im of world.deco) { scene.remove(im); im.dispose(); }
  world.deco = []; decoGrid.clear();
  for (const t of world.traffic) { scene.remove(t.mesh); disposeTree(t.mesh); }
  for (const a of world.allies) scene.remove(a.mesh);
  for (const l of [world.enemies, world.bullets, world.ebullets, world.rockets, world.pickups]) for (const e of l) scene.remove(e.mesh);
  world.stations = []; world.gates = []; world.fields = []; world.asteroids = []; world.pickups = [];
  world.traffic = []; world.allies = []; world.enemies = []; world.bullets = []; world.ebullets = []; world.rockets = [];
  world.hiveT = [];
  for (const o of world.extras) { scene.remove(o); disposeTree(o); }
  world.extras = []; world.orbit = null; world.surface = null; world.ground = null; world.solids = [];
  for (const h of sectorHooks) h.clear();
  clearParticles();
  world.def = null;
}

export function buildSector(id: string) {
  clearSector();
  const def = SECTOR[id];
  world.def = def;
  SECTOR_RADIUS = def.size?.r ?? 8000; SECTOR_HEIGHT = def.size?.h ?? 1600;
  setSpaceFog(def.size ? 0.000016 : 0.00005);   // großer Sektor: weiter sehen (bei 20 km knapp 10 % Dunst statt 63 %)
  const R = rng(hashStr(id));
  setSky({
    neb: def.neb, tint: def.tint, gain: def.sky?.gain,
    rot: (() => { const r: [number, number, number] = [R.range(-0.5, 0.5), R.range(0, 6.28), R.range(-0.4, 0.4)]; return def.sky?.rot || r; })(),
    sunDir: [R.range(-1, 1), R.range(0.2, 1), R.range(-1, 1)],
    planet: def.planet && { ...def.planet, ...planetLook(id) },
    near: def.size?.orbit,
  });
  setAmbience({ id: def.id, neb: def.neb, faction: def.faction, fields: def.fields });
  for (const sd of def.stations) addStation(sd, R.range(0, Math.PI * 2));
  for (const to of def.links) addGate(to);
  for (const fd of def.fields) {
    // dichte Kerne: zwei bis drei Stellen je Feld, an denen sich die Brocken drängen
    const C = rng(hashStr('kern' + id + fd.pos.join(','))), cores: Core[] = [];
    for (let i = 0, nc = fd.r > 1400 ? 3 : 2; i < nc; i++) {
      const a = C.range(0, Math.PI * 2), dist = fd.r * C.range(0.15, 0.6);
      cores.push({ x: fd.pos[0] + Math.cos(a) * dist, y: fd.pos[1] + C.range(-0.1, 0.1) * fd.r, z: fd.pos[2] + Math.sin(a) * dist, r: fd.r * C.range(0.24, 0.34) });
    }
    const f: Field = { def: fd, x: fd.pos[0], y: fd.pos[1], z: fd.pos[2], r: fd.r, n: fd.n, rng: rng(hashStr(id + fd.pos.join(','))), cores };
    world.fields.push(f);
    for (let i = 0; i < fd.n; i++) fieldRock(f);
    buildDeco(f, id);
  }
  world.regrowT = 12;
  for (const h of sectorHooks) h.build(id);
}

export const stationById = (id: string) => world.stations.find(s => s.id === id) || null;
export const gateTo = (to: string) => world.gates.find(g => g.to === to) || null;
