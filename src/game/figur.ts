import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MANIFEST } from '../core/assets';
import { renderer, teilVorwaermen } from '../core/engine';
import { FIGUR_TEILE } from '../data/figurTeile';
import { AR_TEILE, AR_ZU, AR_HALTER } from '../data/ausruestung';
import { gesichtAus, neuesGesicht, haarDatei, hautFaktor, HAAR_PLAETZE, HAARFARBEN, KOPF_DATEI, FORM_KEYS, type Gesicht } from '../data/gesicht';

// =====================================================================================
// Spielerfiguren mit Ausrüstung (seit 2026-11-24, Paket „Spielcharakter“ des Spielers; docs/spielcharakter.md).
// Alles sitzt auf EINEM Skelett (UE5 Manny, 161 Knochen): Der Körper der gewählten Figur und jedes Ausrüstungsteil sind eigene
// Dateien (Paket „lazy“: Skelett, Koerper1–3, Teil_<id>; scripts/build-figuren.mjs). Sie werden bei Bedarf geladen und über die
// Knochennamen an das Skelett gehängt – so passt jedes Teil auf jede Figur, und Bewegungen laufen ohne Umrechnung.
// Körperflächen unter einem Teil (Hand unter dem Handschuh, Rumpf unter dem Overall) werden ausgeblendet, damit nichts durchstößt.
// Eine Klasse für die eigene Figur im Spiel (mannyAvatar.ts: Skelett des Animators) und für die Vorschauen (figPreview.ts,
// teilPreview.ts: eigenes Skelett aus neuesSkelett()). Netze und Bilder teilen sich alle Figuren (kein zweites Mal im Grafikspeicher).
// =====================================================================================

export type Platz = 'helm' | 'weste' | 'overall' | 'handschuh' | 'stiefel' | 'rucksack';      // rucksack seit 2026-11-27
export const PLAETZE: Platz[] = ['helm', 'weste', 'overall', 'handschuh', 'stiefel', 'rucksack'];
/** Was eine Figur trägt: Nummer der Figur und je Platz die Kennung eines Teils (helm_01, overall_02 …) */
// gesicht: Code aus dem Gesichts-Editor (data/gesicht.ts). Ist er gesetzt, gilt er statt der Figur: Unteranzug-Körper, MetaHuman-Kopf mit den
// Reglern, gewählte Haare; Haut (auch der Hände), Iris und Haarfarbe bekommt jede Figur in eigenen Materialien.
export interface Tracht { figur: number; teile: Partial<Record<Platz, string>>; ton?: Partial<Record<Platz, [number, number, number]>>; puppe?: boolean; gesicht?: string | null; haarfarbe?: string }      // ton: eingefärbtes Teil (gear.ts ton)   // puppe: Schaupuppe im Laden (Körper in Puppengrau, ohne Haare; schaupuppe.ts)
let PUPPE_MAT: THREE.MeshStandardMaterial | null = null;
const puppeMat = () => (PUPPE_MAT ||= Object.assign(new THREE.MeshStandardMaterial({ color: 0x777a7c, roughness: 0.52, metalness: 0 }), { name: 'Schaupuppe', envMapIntensity: 0.3 }));
export const TEIL_PLATZ: Record<string, Platz> = { ...(FIGUR_TEILE.teile as Record<string, Platz>), ...AR_TEILE };
// Waffe in der Halterung am Körper (manny/WeaponLayer.js HOLSTER): um so viel steht sie weiter vom Körper ab, je nachdem, was getragen
// wird – [am Rücken, am Oberschenkel] in Metern, es gilt das dickste Teil. Am Bild abgeglichen (27.11.2026): Der Plattenträger hat eine
// Rückenplatte über die ganze Breite, die Rüstung einen Rückenschild.
const HALTER_TIEFE: Record<string, [number, number]> = { weste_01: [0.1, 0], overall_02: [0.06, 0.04], overall_01: [0.015, 0.01], ...AR_HALTER };
const _ht: [number, number] = [0, 0];
/** trägt die Figur einen Rucksack? Dann hängen Langwaffen seitlich daran (WeaponLayer.js, Halterung pack) */
export const traegtRucksack = (t?: Tracht | null) => !!t?.teile?.rucksack;
export function halterTiefe(t?: Tracht | null): [number, number] {
  _ht[0] = _ht[1] = 0;
  if (t) for (const p in t.teile) { const h = HALTER_TIEFE[t.teile[p as Platz] || '']; if (h) { _ht[0] = Math.max(_ht[0], h[0]); _ht[1] = Math.max(_ht[1], h[1]); } }
  return _ht;
}
const VERDECKT = FIGUR_TEILE.verdeckt as Partial<Record<Platz, string>>;
const HAND = '^(hand|thumb|index|middle|ring|pinky|wrist)_';
// Hände (seit 2026-12-29, docs/haende.md): Alle Figuren tragen dieselben Hände mit Unterarm aus lazy/Haende (scripts/build-haende.mjs). Vom
// Körper fehlt alles ab 22,8 cm unter dem Ellbogen (4,5 cm vor dem Handgelenk), auch der Saum des Ärmels: Darüber sitzt das Bündchen, je Schnitt des Anzugs eins (a weit, b schmal).
const ARM_AB = 'arm>0.228', haende = (bund: 'a' | 'b', haut?: [number, number, number]): KoerperTeil => ({ f: HAENDE, nur: ['haende', 'buendchen_' + bund], haut });
const HAENDE = 'lazy/Haende';
const TON1: [number, number, number] = [1.15, 1.3, 1.6], TON3: [number, number, number] = [1.08, 1.35, 1.6];      // an der Haut der alten Hände gemessen

// Die wählbaren Figuren. teile: Dateien des Körpers; weg: je Netz (Name klein) Knochen, deren Flächen immer fehlen.
// Figur 2 ist ein MetaHuman-Kopf: Das Paket liefert dazu keinen Rumpf und keinen Unteranzug (nur Arme und Beine in Haut). Deshalb
// trägt sie den Unteranzug-Körper von Figur 1 ohne dessen Kopf; vom MetaHuman kommen Kopf, Haare und Bart.
interface KoerperTeil { f: string; weg?: Record<string, string>; nur?: string[]; haut?: [number, number, number] }      // nur: nur diese Netze der Datei · haut: Faktor auf die Hautfarbe der Hände (linear), damit sie zum Gesicht der Figur passt
export const FIGUREN: { id: number; n: string; d: string; teile: KoerperTeil[] }[] = [
  { id: 1, n: 'Figur 1', d: 'Kurzes dunkles Haar, Dreitagebart', teile: [{ f: 'lazy/Koerper1', weg: { koerper: ARM_AB } }, haende('b', TON1)] },
  { id: 2, n: 'Figur 2', d: 'Graues Haar, Schnurrbart', teile: [
    { f: 'lazy/Koerper1', weg: { koerper: ARM_AB, 'koerper+': '^(head$|neck_02$)' } }, haende('b'),
    { f: 'lazy/Koerper2', nur: ['kopf', 'haare', 'bart', 'augenbrauen'], weg: { kopf: '^(?!(head|neck))' } },
  ] },
  { id: 3, n: 'Figur 3', d: 'Kräftig, kurzes Haar, glatt rasiert', teile: [{ f: 'lazy/Koerper3', weg: { koerper: ARM_AB } }, haende('a', TON3)] },
];
// Körper zum eigenen Gesicht: der hautenge Anzug (koerper_01 von Figur 3) ohne den alten Hals (in Blender entfernt, gesicht_09), ohne
// Hände; die Hände nehmen den Hautton des Kopfes an; dazu der Kopf aus dem Gesichts-Editor.
// Die Haare kommen je nach Wahl dazu.
const GESICHT_KOERPER: KoerperTeil[] = [
  { f: 'lazy/Gesicht_koerper', weg: { koerper: ARM_AB } }, haende('a'),
  { f: KOPF_DATEI },
];
const istGesichtDatei = (f: string) => f.startsWith('lazy/Gesicht_');
export const figurDef = (id: number) => FIGUREN.find(f => f.id === id) || FIGUREN[0];
export const normFigur = (id: unknown) => (FIGUREN.some(f => f.id === id) ? id as number : 1);
const teilDatei = (id: string) => 'lazy/Teil_' + id;

// ---------- geladene Dateien: Netze, Material, Knochennamen. Geteilt von allen Figuren, gezählt nach Benutzern ----------
interface Netz { name: string; koerper: boolean; geo: THREE.BufferGeometry; mat: THREE.Material | THREE.Material[]; bones: string[]; inv: THREE.Matrix4[]; masken: Map<string, Uint8Array>; morph: Record<string, number> | null }
interface Daten { netze: Netz[]; box: THREE.Box3 }
const CACHE = new Map<string, { p: Promise<Daten | null>; d: Daten | null; refs: number; timer: number }>();
const KEEP_MS = 30000;      // so lange bleibt eine Datei ohne Benutzer noch im Speicher (Wechsel hin und zurück lädt nicht neu)
const newLoader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const nodeOf = (o: THREE.Object3D) => (o.parent && o.parent.type === 'Group' && o.parent.children.length > 1 && o.parent.children.every((c: any) => c.isMesh) ? o.parent : o);
const baseName = (n: string) => n.replace(/(_\d+)+$/, '').toLowerCase();

function prepMat(m: any) {
  m.envMapIntensity = 0.3;                                   // wie die Figuren bisher: wenig Spiegelung der Umgebung
  for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (m[k]) m[k].anisotropy = 8;
  if (m.transparent) { m.transparent = false; m.alphaTest = 0.35; m.depthWrite = true; }   // Haarkarten: ausgestanzt statt durchscheinend (keine Sortierfehler)
  if (/^Haar_/.test(m.name)) { m.color.set(0x9a9c9f); m.roughness = 0.62; }                  // MetaHuman-Haar kommt ohne Farbe (reines Weiß): graues Haar
}
async function laden(file: string): Promise<Daten | null> {
  const url = MANIFEST?.files[file]?.url;
  if (!url) { console.warn('Figur: ' + file + ' fehlt in der Paketliste'); return null; }
  const g = await newLoader().loadAsync(url);
  const netze: Netz[] = [], box = new THREE.Box3(), texs = new Set<THREE.Texture>();
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((o: any) => {
    if (!o.isSkinnedMesh) return;
    const name = baseName(nodeOf(o).name);
    for (const m of ([] as any[]).concat(o.material)) {
      prepMat(m);
      // Haare des Gesichts-Editors: Karten beidseitig und feiner ausgestanzt (wie auf der Testseite); Farbe setzt jede Figur selbst
      if (file.startsWith('lazy/Gesicht_haar')) { m.transparent = false; m.alphaTest = 0.22; m.depthWrite = true; m.side = THREE.DoubleSide; }
      for (const v of Object.values(m)) if ((v as any)?.isTexture) texs.add(v as THREE.Texture);
    }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    // Maße in Ruhehaltung: Die Eckpunkte sind beim Packen verdichtet, ihre Umrechnung steckt in den Bindematrizen (Knochen × Bindematrix)
    box.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(o.skeleton.bones[0].matrixWorld, o.skeleton.boneInverses[0])));
    netze.push({ name, koerper: name === 'koerper' || name === 'kopf' || name === 'haende', geo: o.geometry, mat: o.material, bones: o.skeleton.bones.map((b: THREE.Bone) => b.name), inv: o.skeleton.boneInverses, masken: new Map(), morph: o.morphTargetDictionary || null });
  });
  // Bilder nach und nach in den Grafikspeicher legen, damit das erste Bild mit dem neuen Teil nicht hakt
  const list = [...texs];
  const step = () => { const t = list.pop(); if (!t) return; try { renderer.initTexture(t); } catch (e) { /* egal: kommt dann beim Zeichnen */ } setTimeout(step, 24); };
  setTimeout(step, 0);
  return { netze, box };
}
function holen(file: string) {
  let c = CACHE.get(file);
  if (!c) { c = { p: null as any, d: null, refs: 0, timer: 0 }; CACHE.set(file, c); const cc = c; c.p = laden(file).then(d => (cc.d = d), e => { console.warn('Figur: ' + file + ' nicht geladen', e); CACHE.delete(file); return null; }); }
  if (c.timer) { clearTimeout(c.timer); c.timer = 0; }
  c.refs++;
  return c;
}
function lassen(file: string) {
  const c = CACHE.get(file); if (!c) return;
  if (--c.refs > 0 || c.timer) return;
  c.timer = window.setTimeout(() => {
    if (c.refs > 0) return;
    CACHE.delete(file);
    for (const n of c.d?.netze || []) {
      n.geo.dispose();
      for (const m of ([] as any[]).concat(n.mat)) { for (const v of Object.values(m)) if ((v as any)?.isTexture) (v as THREE.Texture).dispose(); m.dispose(); }
    }
  }, KEEP_MS);
}
/** Maße eines Ausrüstungsteils in Ruhehaltung (für die Vorschau im Laden); lädt die Datei, falls nötig */
export async function teilBox(id: string): Promise<THREE.Box3 | null> { const c = holen(teilDatei(id)); const d = await c.p; lassen(teilDatei(id)); return d ? d.box.clone() : null; }

// Flächen eines Netzes, deren drei Ecken überwiegend an Knochen des Ausdrucks hängen (mit „@0.93“ am Ende: zu mehr als 93 %)
// „arm>0.24“: Flächen an Arm und Hand, die weiter als 0,24 m unter dem Ellbogen liegen (in Ruhehaltung, längs des Unterarms)
function armMaske(n: Netz, src: string): Uint8Array {
  const ab = +src.slice(4), po = n.geo.attributes.position, si = n.geo.attributes.skinIndex, sw = n.geo.attributes.skinWeight, vin = new Uint8Array(po.count), p = new THREE.Vector3();
  const re = /^(hand|thumb|index|middle|ring|pinky|wrist|lowerarm)_/, arm = n.bones.map(b => (re.test(b) ? (b.endsWith('_l') ? 1 : 2) : 0)), inv = ['l', 'r'].map(s => n.inv[n.bones.indexOf('lowerarm_' + s)]);
  for (let v = 0; v < po.count; v++) {
    let l = 0, r = 0;
    for (let k = 0; k < 4; k++) { const a = arm[si.getComponent(v, k)], w = sw.getComponent(v, k); if (a === 1) l += w; else if (a === 2) r += w; }
    const M = l > 0.5 ? inv[0] : r > 0.5 ? inv[1] : null;
    if (M) vin[v] = Math.abs(p.fromBufferAttribute(po as THREE.BufferAttribute, v).applyMatrix4(M).x) > ab ? 1 : 0;
  }
  const idx = n.geo.index!.array, t = new Uint8Array(idx.length / 3);
  for (let i = 0; i < t.length; i++) t[i] = vin[idx[3 * i]] & vin[idx[3 * i + 1]] & vin[idx[3 * i + 2]];
  n.masken.set(src, t);
  return t;
}
function maske(n: Netz, src: string): Uint8Array {
  let t = n.masken.get(src); if (t) return t;
  if (src.startsWith('arm>')) return armMaske(n, src);
  const [aus, ab] = src.split('@'), re = new RegExp(aus), grenze = ab ? +ab : 0.5, hit = n.bones.map(b => re.test(b)), si = n.geo.attributes.skinIndex, sw = n.geo.attributes.skinWeight, vin = new Uint8Array(si.count);
  for (let v = 0; v < si.count; v++) {
    let w = 0;
    for (let k = 0; k < 4; k++) if (hit[si.getComponent(v, k)]) w += sw.getComponent(v, k);
    vin[v] = w > grenze ? 1 : 0;
  }
  const idx = n.geo.index!.array; t = new Uint8Array(idx.length / 3);
  for (let i = 0; i < t.length; i++) t[i] = vin[idx[3 * i]] & vin[idx[3 * i + 1]] & vin[idx[3 * i + 2]];
  n.masken.set(src, t);
  return t;
}

// ---------- Haut im Ärmel ----------
// Enge Ärmel liegen direkt auf der Haut. Beugt sich das Handgelenk stark (Nachladen, Ich-Sicht), käme sie durch den Stoff. Deshalb wird die Haut
// der Hände innerhalb des Ärmels schmaler; am Saum hat sie ihre volle Breite, so bleibt der Ärmel auch von vorn gefüllt.
// Gemessen wird ab dem Drehgelenk im Unterarm, das auch das Handmodell hat (etwa 9 cm vor dem Handgelenk), positiv zur Hand hin.
// Der Einsatzhandschuh steckt mit seinem Strickbund im Ärmel und wird dort ebenso schmaler (die anderen Handschuhe tragen ihre Stulpe außen).
const IM_AERMEL = 'lazy/Teil_handschuh_01', ARM_RE = /^(hand|lowerarm|wrist)_/, ARM_DREH = 'lowerarm_twist_01_', SAUM = new WeakMap<Netz, number>(), ENG = new WeakMap<Netz, Map<string, THREE.BufferAttribute>>();
/** Wie weit der linke Ärmel eines Kleidungsstücks rundum mindestens reicht (m ab ARM_DREH, -1 = kein Ärmel) */
function saum(n: Netz) {
  let e = SAUM.get(n); if (e !== undefined) return e;
  e = -1; const li = n.bones.indexOf(ARM_DREH + 'l');
  if (li >= 0) {
    const M = n.inv[li], po = n.geo.attributes.position as THREE.BufferAttribute, si = n.geo.attributes.skinIndex, sw = n.geo.attributes.skinWeight, p = new THREE.Vector3(), weit = new Array(12).fill(-1), an = n.bones.map(b => ARM_RE.test(b) && b.endsWith('_l'));
    for (let v = 0; v < po.count; v++) {
      let w = 0; for (let k = 0; k < 4; k++) if (an[si.getComponent(v, k)]) w += sw.getComponent(v, k);
      if (w < 0.6) continue;
      p.fromBufferAttribute(po, v).applyMatrix4(M); const k = Math.floor((Math.atan2(p.z, p.y) / Math.PI + 1) * 5.999); weit[k] = Math.max(weit[k], p.x);
    }
    e = Math.min(...weit);
  }
  SAUM.set(n, e); return e;
}
function engeHaut(n: Netz, bis: number): THREE.BufferAttribute {
  const key = bis.toFixed(3); let je = ENG.get(n); if (!je) ENG.set(n, je = new Map()); let a = je.get(key); if (a) return a;
  const po = n.geo.attributes.position as THREE.BufferAttribute, si = n.geo.attributes.skinIndex, sw = n.geo.attributes.skinWeight, p = new THREE.Vector3(), arr = new Float32Array(po.count * 3);
  const inv = ['l', 'r'].map(s => n.inv[n.bones.indexOf(ARM_DREH + s)]), zur = inv.map(m => m.clone().invert()), seite = n.bones.map(b => (b.endsWith('_l') ? 0 : 1));
  for (let v = 0; v < po.count; v++) {
    let s = 0, g = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > g) { g = w; s = seite[si.getComponent(v, k)]; } }
    p.fromBufferAttribute(po, v).applyMatrix4(inv[s]);
    const u = Math.max(0, Math.min(1, (bis + 0.003 - (s ? -p.x : p.x)) / 0.009)), f = 1 - 0.3 * u * u * (3 - 2 * u);
    p.y *= f; p.z *= f; p.applyMatrix4(zur[s]).toArray(arr, v * 3);
  }
  a = new THREE.BufferAttribute(arr, 3); je.set(key, a); return a;
}

// Der halbe Umhang der LJ-7 hängt am linken Arm und stünde in der eigenen Ich-Sicht als Zipfel im Bild. Seine Flächen liegen deshalb am Ende
// der Liste und werden dort weggelassen. In der Ich-Sicht liegt die eigene Figur nicht auf Ebene 0 (setLayer in mannyAvatar.ts).
function umhangWeg(m: THREE.Mesh, n: Netz) {
  const geo = m.geometry, ix = geo.index!, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, arm = n.bones.map(b => /^(clavicle|upperarm|lowerarm)\w*_l$/.test(b));
  let ohne: number = geo.userData.ohneUmhang;
  if (ohne === undefined) {
    const da: number[] = [], weg: number[] = [], am = (v: number) => { let s = 0; for (let k = 0; k < 4; k++) if (arm[si.getComponent(v, k)]) s += sw.getComponent(v, k); return s > 0.25; };
    for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; (t.some(am) ? weg : da).push(...t); }
    [...da, ...weg].forEach((v, i) => ix.setX(i, v)); ix.needsUpdate = true; ohne = geo.userData.ohneUmhang = da.length;
  }
  m.onBeforeRender = () => geo.setDrawRange(0, m.layers.isEnabled(0) ? Infinity : ohne); m.onAfterRender = () => geo.setDrawRange(0, Infinity);
}

// ---------- Hände ----------
// Gelenke „<name>_half_<seite>“ der Hände gibt es im Skelett nicht: Sie sitzen auf dem Gelenk gleichen Namens und drehen die Hälfte seiner
// Beugung mit. So bleiben Knöchel und Fingerglieder beim Greifen rund, statt innen einzufallen.
const HALB = /_half(?=_[lr]$)/, _hq = new THREE.Quaternion(), _hm = new THREE.Matrix4(), _h1 = new THREE.Vector3(1, 1, 1);
class HandSkelett extends THREE.Skeleton {
  private halb: { b: THREE.Bone; von: THREE.Bone; ruhe: THREE.Quaternion }[] = [];
  constructor(n: Netz, bones: Record<string, THREE.Bone>) {
    super(n.bones.map(b => (HALB.test(b) ? new THREE.Bone() : bones[b])), n.inv.map(x => x.clone()));
    const bind = (name: string) => { const k = n.bones.indexOf(name); return k < 0 ? null : n.inv[k].clone().invert(); };
    n.bones.forEach((name, k) => {
      if (!HALB.test(name)) return;
      const von = bones[name.replace(HALB, '')], pa = von?.parent && bind(von.parent.name), ich = bind(name), ruhe = new THREE.Quaternion();
      // Ruhehaltung des Gelenks zum Gelenk davor (die Umrechnung der verdichteten Ecken steckt in beiden und hebt sich auf)
      if (pa && ich) _hm.multiplyMatrices(pa.invert(), ich).decompose(new THREE.Vector3(), ruhe, new THREE.Vector3()); else if (von) ruhe.copy(von.quaternion);
      this.halb.push({ b: this.bones[k], von, ruhe });
    });
  }
  update() {
    for (const h of this.halb) {
      const p = h.von.parent; if (!p) continue;
      _hm.compose(h.von.position, _hq.copy(h.ruhe).slerp(h.von.quaternion, 0.5), _h1);
      h.b.matrixWorld.multiplyMatrices(p.matrixWorld, _hm);
    }
    super.update();
  }
}
// Haut der Hände: Licht läuft weich und rötlich in den Schatten (angenähertes Streulicht unter der Haut), Hautton je Figur
function handHaut(m: THREE.Material, u: { value: THREE.Vector3 }) {
  m.onBeforeCompile = sh => { sh.uniforms.uHaut = u;
    sh.fragmentShader = 'uniform vec3 uHaut;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= uHaut;')
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        'vec3 weich = vec3( 0.32, 0.13, 0.07 ), streu = clamp( ( dot( geometryNormal, directLight.direction ) + weich ) / ( 1.0 + weich ), 0.0, 1.0 ) * directLight.color;\n\treflectedLight.directDiffuse += streu * BRDF_Lambert( material.diffuseColor );')); };
  m.customProgramCacheKey = () => 'hand';
}

// ---------- Skelett für Vorschauen ----------
let skelP: Promise<THREE.Object3D | null> | null = null;
/** eigenes Skelett in Ruhehaltung (A-Haltung) für eine Vorschau; null, wenn die Datei fehlt */
export async function neuesSkelett(): Promise<THREE.Object3D | null> {
  if (!skelP) {
    const url = MANIFEST?.files['lazy/Skelett']?.url;
    skelP = url ? newLoader().loadAsync(url).then(g => g.scene, () => null) : Promise.resolve(null);
  }
  const s = await skelP; if (!s) return null;
  const c = cloneSkinned(s);
  c.traverse((o: any) => { if (o.isMesh) o.visible = false; });
  return c;
}

// ---------- eine Figur: Körper und Teile an einem Skelett ----------
interface Inst { file: string; wk: string; netz: Netz; mesh: THREE.SkinnedMesh; base: Uint32Array | Uint16Array | null; weg: string[] | null; eigen: THREE.Material[] }

// ---------- Gesicht: Hautton und Irisfarbe als Zusatz im Shader (wie public/gesicht.html), Werte je Figur ----------
type U<T> = { value: T };
function hautShader(m: THREE.Material, u: U<THREE.Vector3>) {
  m.onBeforeCompile = sh => { sh.uniforms.uHaut = u;
    sh.fragmentShader = 'uniform vec3 uHaut;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= uHaut;'); };
}
// Die Iris liegt in der Augentextur als grauer Ring um die Mitte; er wird nach seiner Helligkeit neu eingefärbt
function augenShader(m: THREE.Material, u: U<THREE.Color>) {
  m.onBeforeCompile = sh => { sh.uniforms.uIris = u;
    sh.fragmentShader = 'uniform vec3 uIris;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float dI = distance(vMapUv, vec2(0.5));
      float mI = smoothstep(0.166, 0.152, dI) * smoothstep(0.044, 0.056, dI);
      float lI = dot(diffuseColor.rgb, vec3(0.333));
      vec3 cI = uIris * clamp(lI * 5.0, 0.0, 1.6) * mix(1.25, 0.8, smoothstep(0.06, 0.16, dI));
      diffuseColor.rgb = mix(diffuseColor.rgb, cI, mI);`); };
}
const linear = (c: [number, number, number]): [number, number, number] => { const k = new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); return [k.r, k.g, k.b]; };
export class Figur {
  readonly bones: Record<string, THREE.Bone> = {};
  /** der Körper der gewünschten Figur hängt am Skelett */
  bereit = false;
  /** alles Gewünschte hängt am Skelett (nichts lädt mehr) */
  fertig = false;
  /** nach jedem Wechsel von Netzen (z. B. um die Zeichenebene neu zu setzen) */
  onChange: (() => void) | null = null;
  /**
   * Neue Netze erst anhängen, wenn ihre Shader übersetzt und ihre Bilder hochgeladen sind (seit 2026-11-30, engine.ts teilVorwaermen). Für
   * Figuren in der Spielwelt (eigene Figur, Mitspieler, Wachen, Schaupuppen); die Vorschauen der Menüs zeichnen in eine eigene Szene und
   * lassen es aus. Ohne: Das Bild, in dem ein Teil zum ersten Mal zu sehen ist, steht, bis sein Shader fertig ist.
   */
  vorwaermen = false;
  private inst: Inst[] = [];
  private files: string[] = [];
  private key = '';
  private gen = 0;
  // Gesicht dieser Figur (leer: Figur ohne eigenes Gesicht)
  private gcode = '';
  private ges: Gesicht | null = null;
  private hf = '';      // eigene Haarfarbe außerhalb der Palette des Editors (Mannschaft der „Feierabend“, kasinoCrew.ts)
  private readonly uHaut = { value: new THREE.Vector3(1, 1, 1) };
  private readonly uIris = { value: new THREE.Color() };
  private readonly haarMats: THREE.MeshStandardMaterial[] = [];
  constructor(readonly root: THREE.Object3D) {
    root.traverse((o: any) => { if (o.isBone) this.bones[o.name] = o; else if (o.isMesh) o.visible = false; });
  }
  /** Figur und Teile wählen. Fehlendes wird geladen; bis alles da ist, bleibt der alte Stand sichtbar. */
  setzen(t: Tracht) {
    const pu = !!t.puppe; this.hf = t.haarfarbe || '';
    // eigenes Gesicht (nicht für die Schaupuppe): Code lesen; ungültig ergibt das Standardgesicht
    const g = t.gesicht && !pu ? gesichtAus(t.gesicht) || neuesGesicht() : null;
    if (g) { const code = t.gesicht!; if (code !== this.gcode) { this.gcode = code; this.ges = g; this.gesichtAnwenden(); } } else { this.gcode = ''; this.ges = null; }
    const haare = g ? HAAR_PLAETZE.map(p => haarDatei(p, g.wahl[p])).filter((f): f is string => !!f).map(f => ({ f })) : [];
    const def = g ? { id: 'g', teile: [...GESICHT_KOERPER, ...haare] as KoerperTeil[] }
      : t.figur ? figurDef(t.figur) : { id: 0, teile: [] as KoerperTeil[] };      // 0: kein Körper, nur die Teile (Ansicht im Laden)
    const teile = PLAETZE.map(p => [p, t.teile[p]] as const).filter(x => x[1] && TEIL_PLATZ[x[1]!] === x[0]) as [Platz, string][];
    const key = def.id + '|' + haare.map(h => h.f).join(',') + '|' + teile.map(x => x[1] + (t.ton?.[x[0]] ? '*' + t.ton[x[0]] : '')).join(',') + (pu ? '|p' : '');
    if (key === this.key) return;
    this.key = key; this.fertig = false;
    const gen = ++this.gen;
    const want = [...def.teile.map(k => ({ f: k.f, weg: k.weg || null, nur: k.nur || null, haut: k.haut })), ...teile.map(x => ({ f: teilDatei(x[1]), weg: null as Record<string, string> | null, nur: null as string[] | null, haut: undefined, ton: t.ton?.[x[0]] }))]
      .map(w => ({ ...w, wk: JSON.stringify(w.weg) + (w.nur || '') + (w.haut || '') + (pu ? 'P' : '') + (g ? 'G' : '') + ((w as any).ton ? '*' + (w as any).ton : ''), ton: (w as any).ton as [number, number, number] | undefined }));
    const got = want.map(w => holen(w.f));
    Promise.all(got.map(c => c.p)).then(async ds => {
      if (gen !== this.gen) { for (const w of want) lassen(w.f); return; }      // inzwischen etwas anderes gewünscht
      // Neue Netze bauen (noch nicht angehängt). Mit vorwaermen hängen sie dafür kurz in einer unsichtbaren Gruppe an der Figur.
      const neu: Inst[] = [], vorhanden = new Set(this.inst.map(i => i.file + i.wk));
      want.forEach((w, k) => { const d = ds[k]; if (d && !vorhanden.has(w.f + w.wk)) for (const n of d.netze) if (!w.nur || w.nur.includes(n.name)) { const i = this.make(w.f, w.wk, n, w.weg?.[n.name] ? [w.weg[n.name], w.weg[n.name + '+']].filter(Boolean) : null, pu, !!g, w.ton, w.haut); if (i) neu.push(i); } });
      if (this.vorwaermen && neu.length) {
        const tmp = new THREE.Group(); tmp.visible = false;
        for (const i of neu) tmp.add(i.mesh);
        this.root.add(tmp);
        await teilVorwaermen(tmp);
        tmp.removeFromParent(); for (const i of neu) i.mesh.removeFromParent();
        if (gen !== this.gen) { for (const i of neu) this.drop(i); for (const w of want) lassen(w.f); return; }
      }
      // alte Netze ab, neue an (Dateien, die bleiben, behalten ihre Netze)
      const keep = new Set(want.map(w => w.f + w.wk));
      this.inst = this.inst.filter(i => { if (keep.has(i.file + i.wk)) return true; this.drop(i); return false; });
      const have = new Set(this.inst.map(i => i.file));
      for (const i of neu) { if (have.has(i.file)) { this.drop(i); continue; } this.root.add(i.mesh); this.inst.push(i); }
      for (const f of this.files) lassen(f);
      this.files = want.map(w => w.f);
      this.maskieren(new Set(teile.map(x => x[0])), teile.map(x => x[1]));
      if (g) this.gesichtAnwenden();
      this.bereit = def.teile.every(k => this.inst.some(i => i.file === k.f));
      this.fertig = true;
      this.onChange?.();
    });
  }
  // ein Netz für diese Figur bauen (noch nicht an der Figur): null, wenn es nicht passt oder hier nicht gebraucht wird
  private make(file: string, wk: string, n: Netz, weg: string[] | null, puppe = false, gesicht = false, ton?: [number, number, number], haut?: [number, number, number]): Inst | null {
    if (puppe && n.name === 'haare') return null;
    let geo = n.geo, base: Inst['base'] = null;
    if (n.koerper || n.name === 'haare' || file === IM_AERMEL) {
      // eigene Flächenliste über denselben Eckpunkten: so lassen sich Flächen je Figur ausblenden
      base = n.geo.index!.array as Uint32Array;
      geo = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(n.geo.attributes)) geo.setAttribute(k, a as THREE.BufferAttribute);
      geo.setIndex(new THREE.BufferAttribute(base.slice(), 1));
      geo.boundingBox = n.geo.boundingBox; geo.boundingSphere = n.geo.boundingSphere;
    }
    // Gesicht: eigene Materialien dieser Figur (Bilder bleiben geteilt) für Hautton, Iris und Haarfarbe
    let mat = puppe && (n.koerper || n.name.startsWith('buendchen')) ? puppeMat() : n.mat;
    const eigen: THREE.Material[] = [];
    if (!puppe && n.name === 'haende') {      // Hautton: mit Gesicht der des Kopfes, sonst der feste der Figur
      const m1 = (n.mat as THREE.Material).clone(); eigen.push(m1); mat = m1;
      handHaut(m1, gesicht ? this.uHaut : { value: new THREE.Vector3(...(haut || [1, 1, 1])) });
    }
    if (gesicht && istGesichtDatei(file) && file !== 'lazy/Gesicht_koerper') {
      const ein = (m0: THREE.Material) => {
        const m1 = m0.clone(); eigen.push(m1);
        if (m1.name === 'kopf_haut') hautShader(m1, this.uHaut);
        else if (m1.name === 'auge_L' || m1.name === 'auge_R') augenShader(m1, this.uIris);
        else if (file.startsWith('lazy/Gesicht_haar')) this.haarMats.push(m1 as THREE.MeshStandardMaterial);
        return m1;
      };
      mat = Array.isArray(mat) ? mat.map(ein) : ein(mat);
    }
    // aufgekrempelte Ärmel der Hauskleidung: Der Unterarm nimmt den Hautton an wie die Hände
    if (gesicht && !Array.isArray(mat) && mat.name === 'ka_haut') { const m1 = mat.clone(); eigen.push(m1); hautShader(m1, this.uHaut); mat = m1; }
    if (ton) {      // eingefärbtes Kleidungsstück: eigenes Material, Bilder bleiben geteilt
      const ein = (m0: THREE.Material) => { const m1 = m0.clone() as THREE.MeshStandardMaterial; m1.color.multiply(new THREE.Color().setRGB(ton[0], ton[1], ton[2])); eigen.push(m1); return m1; };
      mat = Array.isArray(mat) ? mat.map(ein) : ein(mat);
    }
    const m = new THREE.SkinnedMesh(geo, mat); if (n.name === 'og_gurt3') umhangWeg(m, n);
    m.name = 'fig_' + n.name; m.frustumCulled = false; m.castShadow = true; m.userData.sh = false; m.userData.shared = true;
    if (n.morph) m.morphTargetDictionary = n.morph;
    // Jedes Netz bringt seine eigenen Bindematrizen mit (beim Packen steckt darin auch die Umrechnung seiner verdichteten Eckpunkte)
    const bones = n.bones.map(b => this.bones[b.replace(HALB, '')]);
    const i: Inst = { file, wk, netz: n, mesh: m, base, weg, eigen };
    if (bones.some(b => !b)) { console.warn('Figur: ' + file + ' passt nicht zum Skelett'); this.drop(i); return null; }
    m.bind(n.bones.some(b => HALB.test(b)) ? new HandSkelett(n, this.bones) : new THREE.Skeleton(bones, n.inv.map(x => x.clone())), new THREE.Matrix4());
    return i;
  }
  private drop(i: Inst) {
    i.mesh.removeFromParent();
    if (i.base) i.mesh.geometry.dispose();      // nur die eigene Flächenliste; die geteilten Eckpunkte lädt three.js bei Bedarf neu hoch
    for (const m of i.eigen) { m.dispose(); const k = this.haarMats.indexOf(m as THREE.MeshStandardMaterial); if (k >= 0) this.haarMats.splice(k, 1); }
  }
  /** Regler, Hautton, Iris und Haarfarbe des Gesichts auf die angehängten Netze legen (billig: nur Zahlen, nichts wird geladen) */
  private gesichtAnwenden() {
    const g = this.ges; if (!g) return;
    const f = hautFaktor(g.haut, linear); this.uHaut.value.set(f[0], f[1], f[2]);
    this.uIris.value.set(g.iris);
    const hc = new THREE.Color(this.hf || HAARFARBEN[g.haar]?.[0] || HAARFARBEN[0][0]);
    for (const m of this.haarMats) m.color.copy(hc);
    for (const i of this.inst) {
      const d = i.mesh.morphTargetDictionary, inf = i.mesh.morphTargetInfluences; if (!d || !inf) continue;
      for (const k of FORM_KEYS) { const x = d['form_' + k]; if (x !== undefined) inf[x] = g.form[k] || 0; }
    }
  }
  /** Lidschlag (0 offen … 1 zu) für Figuren mit eigenem Gesicht */
  blinzeln(v: number) {
    if (!this.ges) return;
    for (const i of this.inst) {
      const d = i.mesh.morphTargetDictionary, inf = i.mesh.morphTargetInfluences; if (!d || !inf) continue;
      for (const k of ['mimik_blinzeln_L', 'mimik_blinzeln_R']) { const x = d[k]; if (x !== undefined) inf[x] = v; }
    }
  }
  // Körperflächen unter getragenen Teilen ausblenden; Haare verschwinden unter einem Helm
  private maskieren(an: Set<Platz>, ids: string[]) {
    const zu = ids.some(id => AR_ZU.has(id));      // geschlossener Helm (data/ausruestung.ts)
    const zonen = PLAETZE.filter(p => an.has(p) && VERDECKT[p]).map(p => VERDECKT[p]!);
    const kleid = an.has('overall') ? this.inst.filter(i => !i.netz.koerper && i.file !== HAENDE) : [];      // aufgekrempelt (ka_haut): Haut bleibt, wie sie ist
    const bis = kleid.some(i => ([] as THREE.Material[]).concat(i.netz.mat).some(m => m.name === 'ka_haut')) ? -1 : Math.max(-1, ...kleid.map(i => saum(i.netz)));
    for (const i of this.inst) {
      // unter einem geschlossenen Helm fehlen Kopf, Augen, Bart und Brauen
      if ((i.file === KOPF_DATEI && i.netz.name !== 'kopf') || i.file.startsWith('lazy/Gesicht_haar') || /^(bart|augenbrauen)/.test(i.netz.name)) i.mesh.visible = !zu;
      if (i.file.startsWith('lazy/Gesicht_haar_frisur') || i.file === 'lazy/Gesicht_haar_haare') { i.mesh.visible = !an.has('helm'); continue; }
      if (i.netz.name === 'haende' && an.has('handschuh')) { i.mesh.visible = false; continue; }      // der Handschuh reicht selbst bis in den Ärmel
      if (i.netz.name === 'haende' || i.file === IM_AERMEL) i.mesh.geometry.setAttribute('position', bis > 0.04 ? engeHaut(i.netz, bis) : i.netz.geo.attributes.position);
      if (i.netz.name.startsWith('buendchen')) { i.mesh.visible = !an.has('overall'); continue; }      // Overalls bringen ihren eigenen Ärmel mit
      if (!i.base) continue;
      if (i.netz.name === 'haare') { i.mesh.visible = !an.has('helm'); continue; }
      const ms = [...(i.netz.name === 'koerper' ? zonen : []), ...(zu && (i.netz.name === 'koerper' || i.netz.name === 'kopf') ? ['^head$'] : []), ...(i.weg || [])].map(z => maske(i.netz, z));
      const idx = i.mesh.geometry.index!, out = idx.array as Uint32Array, src = i.base;
      let o = 0;
      for (let t = 0, n = src.length / 3; t < n; t++) {
        let hide = false;
        for (const m of ms) if (m[t]) { hide = true; break; }
        if (!hide) { out[o++] = src[3 * t]; out[o++] = src[3 * t + 1]; out[o++] = src[3 * t + 2]; }
      }
      i.mesh.geometry.setDrawRange(0, o); idx.needsUpdate = true;
      i.mesh.visible = o > 0;
    }
  }
  /** alles abnehmen und die Dateien freigeben (Vorschau geschlossen) */
  leeren() {
    this.gen++; this.key = ''; this.bereit = this.fertig = false;
    for (const i of this.inst) this.drop(i);
    for (const f of this.files) lassen(f);
    this.inst = []; this.files = [];
  }
  /** sichtbare Netze (für Tests und Vorschauen) */
  get netze() { return this.inst.map(i => i.mesh); }
}
