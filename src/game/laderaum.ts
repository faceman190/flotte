import * as THREE from 'three';
import { P } from './state';
import { SHIP } from './player';
import { ITEMS, ITEM_IDS, type ItemId } from '../data/items';
import { decoLaden, bojeTeile } from '../models/bojen';
import { doorProgress } from '../models/gltfShips';
import { buildFahrzeug, fzLaden, fzBereit, type FzId } from '../models/rover';
import { anBord, FZ_MASS } from './fahrzeuge';
import { type Lage, gekippt, zuWelt, lokalAufEbene } from './lage';

// =====================================================================================
// Laderaum (seit 2026-11-25, Konzept docs/konzept-schiffe-fracht.md, Schritt 3)
//  - Fracht steht als Normkisten im Laderaum von Kormoran und Wisent: Kiste 10 E, Palette 25 E, Halbcontainer 100 E (nur Wisent).
//    Je Ware eigene Stücke in ihrer Farbe (Instanzfarbe auf dem hellen Lack). Gestellt in Reihen an den Wänden, von vorn nach hinten.
//  - Das Fahrzeug an Bord steht auf seinem Stellplatz (Blick zur Rampe). Am Planeten fährt man es über die Rampe hinaus und hinein.
//  - Boden und Rampe sind befahrbar (schiffBoden), seitlich begrenzt auf die freie Gasse zwischen den Kistenreihen (gasse).
// Alle Maße in Schiffskoordinaten (Nase −Z, oben +Y), gemessen aus Laufkarte und Modell (Rampe offen, Fahrwerk unten).
// =====================================================================================

interface Raum {
  boden: number; hw: number; z0: number; tuer: number;          // Laderaumboden (y), halbe Breite, vorderes Ende, Türebene (z)
  rampe: { y0: number; z1: number; y1: number; hw: number; x?: number; klapp?: Klapp };    // Rampe von der Tür (Boden) bis zur Spitze (z1, y1), halbe Breite, Mitte quer (x)
  fest?: boolean;                                               // Laufkarte ist vollständig: Boden nicht auffüllen (Krake: Raum mit Schacht und Rampenloch)
  treppe?: boolean;                                             // Treppe statt Rampe (Steinbeißer): nicht befahrbar
  bug?: { tuer: number; z1: number; y0: number; y1: number; hw: number };      // Bugrampe (Möwe): Scharnier tuer, Spitze z1 (< tuer); offen mit der Heckrampe
  gasse: number;                                                 // halbe Breite der freien Fahrgasse zwischen den Kistenreihen
  decke: number;                                                 // lichte Höhe (für die Kamera)
  stell: { x: number; z: number }[];                             // Stellplätze, Fahrzeug blickt zur Rampe (+Z)
  reihen: { x: number; z0: number; z1: number; doppel?: boolean }[];      // Kistenreihen: Mitte (x), von z0 bis z1; doppel: Platz für Container
  aus?: string[];                                                // feste Frachtattrappen im Modell, die den echten Kisten weichen (ausgeblendet)
}
/** Rampe, die geschlossen ein Stück Laderaumboden ist (Krake): sie senkt sich um winkel, während die Tür von t0 bis t1 fährt; lang: Länge der Platte,
 *  danach der Auszug, um stufe tiefer. So steht man auch auf ihr, während sie sich bewegt. */
export interface Klapp { winkel: number; t0: number; t1: number; lang: number; stufe: number }
const RAEUME: Record<string, Raum> = {
  // Kormoran seit dem 25.11.2026 ohne feste Frachtattrappen im Modell, Boden mit Platten 1 cm höher (asset-src/neu/kormoran/kor_raeume.py)
  Kormoran: { boden: -1.39, hw: 3.3, z0: 10.3, tuer: 21.4, rampe: { y0: -1.42, z1: 27.6, y1: -4.1, hw: 2.1 }, gasse: 2.0, decke: 3.3, stell: [{ x: 0, z: 15.6 }],
    reihen: [{ x: 2.65, z0: 10.8, z1: 21.0 }, { x: -2.65, z0: 10.8, z1: 21.0 }] },
  // Kranich (kra-gelenke.json, Laufkarte): Laderaum 12,4 m, Fahrgasse ±1,25 m zwischen den Rollenbahnen, Stellplatz für einen Wiesel in der Mitte
  Kranich: { boden: -1.62, hw: 2.95, z0: 2.94, tuer: 15.37, rampe: { y0: -1.635, z1: 19.96, y1: -3.985, hw: 1.5 }, gasse: 1.25, decke: 3.6, stell: [{ x: 0, z: 8.3 }],
    reihen: [{ x: 2.2, z0: 3.9, z1: 15.0 }, { x: -2.2, z0: 3.9, z1: 15.0 }] },
  // Möwe (moe-gelenke.json, Laufkarte): Laderaum 27 m zum Durchfahren, Fahrgasse ±2,0 m, zwei Stellplätze für je einen Dachs, Kistenreihen an
  // den Wänden (backbord bis zum Fuß der Treppe, steuerbord unterbrochen am Systempult, vorn die Spinde)
  Moewe: { boden: -3.665, hw: 3.0, z0: -15.311, tuer: 11.839, rampe: { y0: -3.665, z1: 20.5, y1: -6.065, hw: 2.85 }, bug: { tuer: -17.56, z1: -25.1, y0: -3.665, y1: -6.065, hw: 2.8 }, gasse: 2.0, decke: 5.9, stell: [{ x: 0, z: 4.789 }, { x: 0, z: -3.211 }],
    reihen: [{ x: 2.5, z0: -12.211, z1: -2.411 }, { x: 2.5, z0: -1.211, z1: 11.189 }, { x: -2.5, z0: -5.311, z1: 10.489 }] },
  // Harpyie (har-gelenke.json, Laufkarte): hoher Truppenraum bis zur Treppe aufs Oberdeck (Fuß bei x −0,25), Fahrgasse ±1,7 m, ein Dachs hinten
  // an der Rampe; Kisten in der Waffenkammer unter dem Oberdeck (beiderseits des Mittelgangs)
  Harpyie: { boden: -3.081, hw: 2.5, z0: -0.31, tuer: 13.397, rampe: { y0: -3.081, z1: 20.4, y1: -5.081, hw: 2.15 }, gasse: 1.7, decke: 4.2, stell: [{ x: 0, z: 7.69 }],
    reihen: [{ x: 1.5, z0: -5.31, z1: -3.11 }, { x: -1.5, z0: -4.31, z1: -3.11 }] },
  // Dohle (doh-gelenke.json): Laderaum 5,7 m lang, zwei Reihen für Paletten und Kisten, kein Fahrzeug
  Dohle: { boden: -1.21, hw: 1.53, z0: 1.6, tuer: 7.4, rampe: { y0: -1.226, z1: 9.42, y1: -2.746, hw: 1.48 }, gasse: 0.32, decke: 2.4, stell: [],
    reihen: [{ x: 0.92, z0: 1.75, z1: 7.25 }, { x: -0.92, z0: 1.75, z1: 7.25 }] },
  Wisent: { boden: -3.78, hw: 6.3, z0: -4.0, tuer: 41.2, rampe: { y0: -3.7, z1: 50.0, y1: -10.2, hw: 3.7 }, gasse: 3.7, decke: 5.6, stell: [{ x: 0, z: 35.0 }, { x: 0, z: 26.0 }],
    reihen: [{ x: 4.95, z0: -3.4, z1: 40.5, doppel: true }, { x: -4.95, z0: -3.4, z1: 40.5, doppel: true }] },
  // Krake (expedition-tern/krake, krake-gelenke.json, Laufkarte): zwei Laderäume nebeneinander, dazwischen der Aufzug. Die Rampe ist ein Stück Boden im
  // Backbord-Raum, das sich senkt; die Kisten stehen im Steuerbord-Raum. Kein Fahrzeug: Die Rampe endet zwischen den Bauchklappen.
  Krake: { boden: -4.965, hw: 8.9, z0: -7, tuer: 1.3, rampe: { y0: -4.965, z1: 15.665, y1: -10.544, hw: 1.75, x: -6.3, klapp: { winkel: 0.34907, t0: 0.26, t1: 0.74, lang: 9.62, stufe: 0.3 } }, gasse: 1.7, decke: 2.5, stell: [], fest: true,
    reihen: [{ x: 7.75, z0: -0.4, z1: 10.8 }, { x: 6.5, z0: 0.5, z1: 6.4 }] },
  Neuntoeter: { boden: -1.111, hw: 1.4, z0: 3.995, tuer: 7.495, rampe: { y0: -1.211, z1: 10.977, y1: -3.01, hw: 1 }, gasse: 0.55, decke: 2.2, stell: [],
    reihen: [{ x: 1.02, z0: 4.65, z1: 5.95 }] },      // Neuntöter (neuntoeter-spiel.json, Laufkarte): kleiner Laderaum, Platz für eine Reihe Kisten, kein Fahrzeug
  // Steinbeißer (expedition-tern/miner, Laufkarte): die Schleuse vor der Hecktreppe. Das Erz liegt in den vier Außenbehältern, deshalb keine Kistenreihen;
  // die Treppe ist nur für Personen (treppe), ein Fahrzeug fährt nicht hinauf
  Steinbeisser: { boden: -0.579, hw: 1.6, z0: 4.8, tuer: 9.16, rampe: { y0: -0.579, z1: 13.92, y1: -3.579, hw: 0.56 }, gasse: 0.6, decke: 2.3, stell: [], fest: true, treppe: true,
    reihen: [] },
  // Vesper (asset-src/neu/vesper, vesper-spiel.json, Laufkarte): kein Frachtraum, nur das Heckfoyer vor der Rampe (Spinde backbord,
  // Werkbank steuerbord). Keine Kistenreihen und kein Stellplatz; der Eintrag macht Foyer und Rampe begehbar und befahrbar.
  Vesper: { boden: -0.686, hw: 2.6, z0: 5.92, tuer: 11.122, rampe: { y0: -0.686, z1: 17.27, y1: -3.021, hw: 1.63 }, gasse: 1.3, decke: 2.4, stell: [],
    reihen: [] },
};
const STUECK = { kiste: { e: 10, l: 1.2, b: 0.8, h: 0.8, name: 'FrachtKiste' }, palette: { e: 25, l: 1.2, b: 1.2, h: 1.2, name: 'FrachtPalette' }, container: { e: 100, l: 3.0, b: 2.4, h: 2.4, name: 'FrachtContainer' } };
type Art = keyof typeof STUECK;

let modell = '';
export function raum(): Raum | null { let n = ''; SHIP.g.traverse(o => { if (!n && o.userData.model) n = o.userData.model; }); modell = n; return RAEUME[n] || null; }
export const hatLaderaum = () => !!raum();

// ---------- Kisten aus der Fracht ----------
let lageJetzt: ReturnType<typeof stellen> = [];
let gruppe: THREE.Group | null = null, sig = '';
const fzStatisch = new Map<FzId, THREE.Object3D>();      // abgestellte Fahrzeuge im Laderaum (Standbild)
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
const ROT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);      // Länge der Stücke (Datei: X) längs des Schiffs (Z)
function farbe(k: ItemId) { _c.set(ITEMS[k].c); const g = (_c.r + _c.g + _c.b) / 3; return _c.lerp(new THREE.Color(g, g, g), 0.35).multiplyScalar(0.85).clone(); }
// Stücke je Ware (große zuerst) auf die Reihen verteilen, abwechselnd links und rechts, jede Reihe von vorn nach hinten: Container belegen
// in einer Doppelreihe drei Zellen hintereinander, Paletten und Kisten je eine 1,25-m-Zelle (zwei Kisten übereinander).
// Gibt Lagen in Schiffskoordinaten zurück.
function stellen(R: Raum) {
  const out: { art: Art; x: number; y: number; z: number; ware: ItemId }[] = [];
  const reihen = R.reihen.map(r => { const zl: { z: number; frei: boolean }[] = []; for (let z = r.z0 + 0.6; z <= r.z1 - 0.6; z += 1.25) zl.push({ z, frei: true }); return { x: r.x, doppel: !!r.doppel, zl }; });
  let w = 0;      // nächste Reihe (abwechselnd)
  const nimm = (len: number, doppel: boolean) => {      // len freie Zellen hintereinander in der nächsten passenden Reihe
    for (let t = 0; t < reihen.length; t++) {
      const ri = (w + t) % reihen.length, r = reihen[ri]; if (doppel && !r.doppel) continue;
      const i = r.zl.findIndex((_, j) => j + len <= r.zl.length && r.zl.slice(j, j + len).every(c => c.frei));
      if (i < 0) continue;
      for (let j = 0; j < len; j++) r.zl[i + j].frei = false;
      w = (ri + 1) % reihen.length;
      return { x: r.x, z: (r.zl[i].z + r.zl[i + len - 1].z) / 2 };
    }
    return null;
  };
  const waren = ITEM_IDS.filter(k => P.cargo[k] > 0).sort((a, b) => P.cargo[b] - P.cargo[a]);
  for (const k of waren) {
    let n = P.cargo[k];
    while (n >= 100 && R.reihen.some(r => r.doppel)) { const c = nimm(3, true); if (!c) break; out.push({ art: 'container', x: c.x, y: R.boden, z: c.z, ware: k }); n -= 100; }
    while (n > 0) {
      const c = nimm(1, false); if (!c) break;
      if (n >= 25) { out.push({ art: 'palette', x: c.x, y: R.boden, z: c.z, ware: k }); n -= 25; }
      else { out.push({ art: 'kiste', x: c.x, y: R.boden, z: c.z, ware: k }); n -= 10; if (n > 0) { out.push({ art: 'kiste', x: c.x, y: R.boden + 0.8, z: c.z, ware: k }); n -= 10; } }
    }
  }
  return out;
}
function bauen(R: Raum) {
  gruppe?.removeFromParent();
  for (const c of gruppe?.children || []) (c as THREE.InstancedMesh).dispose?.();
  gruppe = new THREE.Group(); gruppe.name = 'Ladung';
  const lage = stellen(R); lageJetzt = lage;
  for (const art of Object.keys(STUECK) as Art[]) {
    const L = lage.filter(q => q.art === art); if (!L.length) continue;
    const teile = bojeTeile(STUECK[art].name); if (!teile) { void decoLaden(STUECK[art].name); continue; }
    for (const t of teile) {
      const im = new THREE.InstancedMesh(t.geo, t.mat, L.length);
      const lack = (t.mat.name || '').includes('lack');
      L.forEach((q, i) => { _p.set(q.x, q.y, q.z); _m.compose(_p, ROT, _s); im.setMatrixAt(i, _m); if (lack) im.setColorAt(i, farbe(q.ware)); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = false;
      gruppe.add(im);
    }
  }
  SHIP.g.add(gruppe);
}
/** jedes Bild (main.ts): Kisten neu stellen, wenn sich Fracht oder Schiff geändert haben; Fahrzeug auf dem Stellplatz zeigen */
let draussen: FzId | null = null;
/** das Fahrzeug, das gerade im Laderaum steht (an Bord und nicht draußen), sonst undefined */
export const fzImRaum = (): FzId[] => anBord().filter(k => k !== draussen);
/** Stellplatz eines Fahrzeugs an Bord: Das gefahrene (draußen oder zuletzt bewegte, P.fahrzeug) steht vorn an der Rampe (Platz 0), die
 *  übrigen dahinter, damit keins das andere zuparkt. */
export function platzVon(k: FzId) {
  const R = raum(); if (!R) return 0;
  const ab = anBord(), vorn = draussen ?? (ab.includes(P.fahrzeug as FzId) ? P.fahrzeug as FzId : ab[0]);
  if (k === vorn) return 0;
  return Math.min(1 + Math.max(0, ab.filter(x => x !== vorn).indexOf(k)), R.stell.length - 1);
}
export function laderaumUpdate(fahrzeugDraussen: FzId | null) {
  draussen = fahrzeugDraussen;
  const R = raum();
  if (!R) { if (gruppe) { gruppe.removeFromParent(); gruppe = null; sig = ''; } fzZeigen([], null); return; }
  const loaded = (Object.keys(STUECK) as Art[]).map(a => (bojeTeile(STUECK[a].name) ? 1 : 0)).join('');
  const s = modell + '|' + SHIP.g.uuid + '|' + loaded + '|' + ITEM_IDS.map(k => P.cargo[k]).join(',');
  if (s !== sig) { sig = s; bauen(R); if (R.aus) SHIP.g.traverse(o => { if (R.aus!.includes(o.name)) o.visible = false; }); }
  // Fahrzeuge an Bord, die gerade nicht draußen fahren: jedes auf seinem Stellplatz
  fzZeigen(fzImRaum(), R);
}
function fzZeigen(kinds: FzId[], R: Raum | null) {
  for (const [k, g] of fzStatisch) if (!R || !kinds.includes(k) || g.parent !== SHIP.g) { g.removeFromParent(); fzStatisch.delete(k); }
  if (!R) return;
  for (const kind of kinds) {
    const sp = R.stell[platzVon(kind)], g0 = fzStatisch.get(kind);
    if (!sp) continue;      // Schiff ohne Stellplatz (Dohle, Neuntöter, Krake)
    if (g0) { g0.position.set(sp.x, R.boden, sp.z); continue; }      // Platz kann wechseln (anderes Fahrzeug gewählt)
    if (!fzBereit(kind)) { fzLaden(kind); continue; }
    const m = buildFahrzeug(kind); if (!m) continue;
    const s = R.stell[platzVon(kind)];
    m.g.position.set(s.x, R.boden, s.z); m.g.rotation.set(0, Math.PI, 0);      // Blick zur Rampe
    m.g.traverse(o => { if ((o as THREE.Sprite).isSprite) o.visible = false; });      // abgestellt: Scheinwerfer, Rücklichter und Rundumleuchte aus
    SHIP.g.add(m.g); fzStatisch.set(kind, m.g);
  }
}

/** Laderaumboden für die Laufkarte (Schiffskoordinaten): dort, wo die Attrappen standen, wird er begehbar */
export function flaeche() { const R = raum(); return R && !R.fest ? { x0: -R.hw + 0.35, x1: R.hw - 0.35, z0: R.z0 + 0.35, z1: R.tuer - 0.2, y: R.boden, head: R.decke } : null; }
/** Standflächen für die Laufkarte an Bord (Schiffskoordinaten [x0, x1, z0, z1]): Kisten und das abgestellte Fahrzeug */
export function bloecke(): [number, number, number, number][] {
  const R = raum(); if (!R) return [];
  const out: [number, number, number, number][] = lageJetzt.map(q => { const a = STUECK[q.art]; return [q.x - a.b / 2, q.x + a.b / 2, q.z - a.l / 2, q.z + a.l / 2]; });
  for (const k of fzStatisch.keys()) { const [l, b] = FZ_MASS[k], s = R.stell[platzVon(k)]; if (s) out.push([s.x - b / 2, s.x + b / 2, s.z - l / 2, s.z + l / 2]); }
  return out;
}

// ---------- befahrbarer Boden: Laderaum und Rampe ----------
export type { Lage };
const _v = new THREE.Vector3();
/** Weltpunkt → Schiffskoordinaten (x, z) bei gelandetem Schiff; gekippt (seit 2026-11-26): auf die Ebene ly gelotet (Standard: Laderaumboden) */
function lokal(x: number, z: number, s: Lage, ly?: number) { if (!gekippt(s)) { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.yaw), n = Math.sin(s.yaw); return { lx: dx * c - dz * n, lz: dx * n + dz * c }; } const p = lokalAufEbene(x, z, s, ly ?? raum()?.boden ?? 0, _v); return { lx: p.x, lz: p.z }; }
/** Schiffspunkt → Welt (x, z, y); ly: Höhe im Schiff (Standard: Laderaumboden) */
export function weltVon(lx: number, lz: number, s: Lage, ly?: number) { if (!gekippt(s)) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return { x: s.x + lx * c + lz * n, z: s.z - lx * n + lz * c, y: s.y + (ly ?? 0) }; } const p = zuWelt(lx, ly ?? raum()?.boden ?? 0, lz, s, _v); return { x: p.x, z: p.z, y: p.y }; }
/** Lage im Laderaum oder auf der Rampe: 'raum' | 'rampe' | null (draußen). Nur bei offener Rampe. */
type RampeL = { tuer: number; z1: number; y0: number; y1: number; hw: number; x?: number };
const heckRampe = (R: Raum): RampeL => ({ tuer: R.tuer, ...R.rampe });
/** Höhe der absenkbaren Bodenrampe (Schiffskoordinaten) an (x, z) beim Türstand p, null: daneben oder noch nicht ausgefahren */
export function klappBoden(model: string, x: number, z: number, p: number): number | null {
  const R = RAEUME[model], k = R?.rampe.klapp; if (!R || !k) return null;
  const d = z - R.tuer, dx = Math.abs(x - (R.rampe.x || 0)), t = Math.max(0, Math.min(1, (p - k.t0) / (k.t1 - k.t0))), a = k.winkel * t * t * (3 - 2 * t), L = k.lang * Math.cos(a), zu = p < k.t0;
  if (d < -0.45 || dx > (zu ? R.rampe.hw + 0.6 : R.rampe.hw) || d > (zu ? k.lang + 0.45 : L) && (p < 0.999 || z > R.rampe.z1)) return null;
  return R.rampe.y0 - Math.tan(a) * Math.max(0, d) - (d > L && !zu ? k.stufe : 0);
}
export const hatKlappBoden = (model: string) => !!RAEUME[model]?.rampe.klapp;
/** Bug offen (Möwe): der Laderaum reicht vorn bis ans Scharnier der Bugrampe */
const bugOffen = (R: Raum) => !!R.bug && doorProgress(SHIP.g, 'rampe') >= 0.95;
export function imSchiff(x: number, z: number, s: Lage): { wo: 'raum' | 'rampe'; lx: number; lz: number; R: Raum; r: RampeL } | null {
  const R = raum(); if (!R || R.treppe) return null;
  const { lx, lz } = lokal(x, z, s), vorn = bugOffen(R) ? R.bug!.tuer : R.z0;
  if (lz >= vorn && lz <= R.tuer && Math.abs(lx) <= R.hw) return { wo: 'raum', lx, lz, R, r: heckRampe(R) };
  if (doorProgress(SHIP.g, 'rampe') < 0.95) return null;      // Rampe nur offen befahrbar
  if (lz > R.tuer && lz <= R.rampe.z1 + 0.5 && Math.abs(lx - (R.rampe.x || 0)) <= R.rampe.hw + 0.3) return { wo: 'rampe', lx, lz, R, r: heckRampe(R) };
  if (R.bug && lz < R.bug.tuer && lz >= R.bug.z1 - 0.5 && Math.abs(lx) <= R.bug.hw + 0.3) return { wo: 'rampe', lx, lz, R, r: R.bug };
  return null;
}
/** Bodenhöhe (Welt) im Laderaum oder auf der Rampe, sonst null */
export function schiffBoden(x: number, z: number, s: Lage): number | null {
  const i = imSchiff(x, z, s); if (!i) return null;
  if (i.wo === 'raum') return gekippt(s) ? zuWelt(i.lx, i.R.boden, i.lz, s, _v).y : s.y + i.R.boden;
  const t = Math.min(1, (i.lz - i.r.tuer) / (i.r.z1 - i.r.tuer)), ly = i.r.y0 + (i.r.y1 - i.r.y0) * t;      // Heck- oder Bugrampe
  return gekippt(s) ? zuWelt(i.lx, ly, i.lz, s, _v).y : s.y + ly;
}
/** Fahrzeug in der Gasse halten (Schiffskoordinaten begrenzen): Rand der Kistenreihen, Rampe, Stirnwand. halbB/halbL: halbe Fahrzeugmaße, selbst: das gefahrene (zählt nicht als abgestellt), gesperrt: passt nicht hinein (bleibt auf der Rampe) */
export function gasse(x: number, z: number, s: Lage, halbB: number, halbL: number, selbst?: FzId, gesperrt = false): { x: number; z: number } | null {
  const i = imSchiff(x, z, s); if (!i) return null;
  const hw = Math.max(0.2, (i.wo === 'raum' ? i.R.gasse : i.r.hw) - halbB), R = i.R, bugSeite = !!R.bug && i.lz < (R.z0 + R.tuer) / 2;
  // vorn: Stirnwand, bei offenem Bug (Möwe) frei bis über die Bugrampe; passt das Fahrzeug nicht hinein, bleibt es auf der Rampe, über die es kam
  let zmin = gesperrt && !bugSeite ? R.tuer : bugOffen(R) ? -Infinity : R.z0, zmax = gesperrt && bugSeite ? R.bug!.tuer : Infinity;
  for (const k of fzStatisch.keys()) if (k !== selbst) {      // nicht in ein abgestelltes Fahrzeug (davor oder dahinter)
    const sz = R.stell[platzVon(k)].z, l2 = FZ_MASS[k][0] / 2 + 0.3;
    if (sz < i.lz) zmin = Math.max(zmin, sz + l2); else zmax = Math.min(zmax, sz - l2);
  }
  const lx = Math.max(-hw, Math.min(hw, i.lx)), lz = Math.min(zmax - halbL, Math.max(zmin + halbL, i.lz));
  if (lx === i.lx && lz === i.lz) return null;
  return weltVon(lx, lz, s);
}
/** Aufsetzen mit Rampe: Höhe des Schiffs (Mitte), damit die Rampenspitze den Boden berührt; das Fahrwerk darf 0,5 m einsinken.
 *  ok = false, wenn die Rampe mehr als 1,2 m über dem Boden endet oder das Fahrwerk mehr als 3 m in der Luft hängt (Hang, Kuppe). */
export function aufsetzen(x: number, z: number, yaw: number, landeH: number, hAt: (x: number, z: number) => number): { y: number; ok: boolean; spalt: number } | null {
  const R = raum(); if (!R) return null;
  const s = { x, y: 0, z, yaw };
  const fw = [0, R.z0, -R.rampe.z1 * 0.8].map(lz => { const p = weltVon(0, lz, s); return hAt(p.x, p.z); });
  const sp = weltVon(R.rampe.x || 0, R.rampe.z1, s), hSp = hAt(sp.x, sp.z);
  const bs = R.bug ? weltVon(0, R.bug.z1, s) : null, hBug = bs ? hAt(bs.x, bs.z) - R.bug!.y1 : -Infinity;      // Bugrampe (Möwe) sticht nicht ins Gelände
  const y = Math.max(Math.max(...fw) + landeH - 0.5, hSp - R.rampe.y1, hBug);
  const spalt = y + R.rampe.y1 - hSp, luft = y - (Math.min(...fw) + landeH);
  return { y, ok: spalt < 1.2 && luft < 3, spalt };
}
/** Rampenspitze (Schiffskoordinaten) für die Landung mit Neigung (surface.ts); null: Schiff ohne Laderaum */
/** Heckrampe des eigenen Schiffs in Schiffskoordinaten (zum Begehen, meshRoom.ts): Innenkante z0/y0, Spitze z1/y1, halbe Breite hw */
export function rampeLokal() { const R = raum(); return R ? { x: R.rampe.x || 0, hw: R.rampe.hw, z0: R.tuer, z1: R.rampe.z1, y0: R.rampe.y0, y1: R.rampe.y1 } : null; }
/** alle Rampen (Heck s = +1, Bug s = −1) in Schiffskoordinaten: Innenkante z0/y0, Spitze z1/y1 */
export function rampenLokal(fremd?: string) {      // fremd: Modellname eines anderen Schiffs (Gast an Bord, interior.ts); sonst das eigene
  const R = fremd !== undefined ? RAEUME[fremd] || null : raum(); if (!R) return [];
  const out: { x: number; hw: number; z0: number; z1: number; y0: number; y1: number; s: 1 | -1 }[] = [{ x: R.rampe.x || 0, hw: R.rampe.hw, z0: R.tuer, z1: R.rampe.z1, y0: R.rampe.y0, y1: R.rampe.y1, s: 1 }];
  if (R.bug) out.push({ x: 0, hw: R.bug.hw, z0: R.bug.tuer, z1: R.bug.z1, y0: R.bug.y0, y1: R.bug.y1, s: -1 });
  return out;
}
export function rampenSpitze() { const R = raum(); return R ? { x: R.rampe.x || 0, y: R.rampe.y1, z: R.rampe.z1 } : null; }
/** Stellplatz in der Welt (für das Aussetzen beim Landen): Mitte, Boden, Blick zur Rampe */
export function stellplatz(s: Lage, i = 0) { const R = raum(); if (!R || !R.stell[i]) return null; const p = weltVon(R.stell[i].x, R.stell[i].z, s, R.boden); return { x: p.x, z: p.z, y: p.y, yaw: s.yaw + Math.PI }; }
/** erster Stellplatz in Schiffskoordinaten (begehbarer Innenraum: dort steigt man ins Fahrzeug) */
export function stellLokal(k?: FzId) { const R = raum(); if (!R) return null; const s = R.stell[k ? platzVon(k) : 0]; if (!s) return null; return { x: s.x, y: R.boden, z: s.z }; }
/** Kamera im Laderaum begrenzen (Weltpunkt, wird verschoben), damit sie nicht durch Wände und Decke schaut */
export function kameraImRaum(p: THREE.Vector3, s: Lage, fahrzeug: { x: number; z: number }) {
  const R = raum(); if (!R || !imSchiff(fahrzeug.x, fahrzeug.z, s)) return;
  const { lx, lz } = lokal(p.x, p.z, s);
  if (lz > R.rampe.z1 || (R.bug && lz < R.bug.z1)) return;      // hinter einer Rampe: draußen
  const cx = Math.max(-R.hw + 0.4, Math.min(R.hw - 0.4, lx)), cz = bugOffen(R) ? lz : Math.max(R.z0 + 0.4, lz);
  const w = weltVon(cx, cz, s); p.x = w.x; p.z = w.z;
  if (lz <= R.tuer) p.y = Math.min(p.y, weltVon(cx, cz, s, R.boden + R.decke - 0.3).y);
}
