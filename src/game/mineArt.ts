import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { renderer, GLOW } from '../core/engine';
import { LYRA_ITEM, LYRA_VM, LYRA_OF_VM, LYRA_SPEC, makeLyraGun, driveLyraGun, type LyraGun, type LyraKind } from './lyraGuns';
import { gearDef } from '../data/gear';
import { stationTemplate, stationClips } from '../models/stationModels';
import { applyKit } from '../models/kit';

// =====================================================================================
// Modelle und Bilder der Minen (src/game/dungeon.ts nutzt sie; fehlen sie, baut dungeon.ts einfache Ersatzformen).
//  Mine_Felsen.glb  zehn Felsen F01–F10 (asset-src/neu/mine/mine_rocks.py, Quelle CliffRocks01), Bilder tex/fels_col/_nrm/_orm
//  Mine_Kit.glb     Baukasten-Module (asset-src/neu/mine/mine_kit.py): stuetze, gleis, leitung, lampe, tor, tor_blatt, schalter, hebel,
//                   korb, wagen, kiste(+_deckel), tresorkiste(+_deckel), sanikiste(+_deckel), portal, deko
//  Mine_Drohne.glb  Wachdrohne mit Animationen (idle, attack, …), Quelle MilitaryDroneCG
//  Mine_Waffe.glb   Karabiner K-12 für die Ich-Sicht (asset-src/neu/mine/waffe_build.py), Bilder tex/waffe_col/_nrm/_orm
//  Mine_W_ar39.glb  Sturmgewehr AR-39, die Standardwaffe (Tripo-Modell des Nutzers, aufbereitet in asset-src/neu/mine/ar39/AR39.blend), Bilder tex/waffe_ar39_*
// Achsen: Blender (x, y, z) → Spiel (x, z, −y). Module zeigen mit der Vorderseite nach +Z, Gänge laufen entlang X.
// =====================================================================================

const loader = new THREE.TextureLoader();
const TEXC: Record<string, THREE.Texture | null> = {};
function tex(name: string, srgb: boolean, aniso = 8) {
  if (name in TEXC) return TEXC[name];
  const url = window.TEXDATA?.[name];
  if (!url) return (TEXC[name] = null);
  const t = loader.load(url);
  t.flipY = false; t.anisotropy = aniso; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return (TEXC[name] = t);
}
function pbr(base: string, extra: THREE.MeshStandardMaterialParameters = {}) {
  const orm = tex(base + '_orm', false);
  const m = new THREE.MeshStandardMaterial({ map: tex(base + '_col', true), normalMap: tex(base + '_nrm', false), aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, ...extra });
  m.normalScale.set(1, -1);          // Bilder wie in glTF (nicht gespiegelt), Tangenten aus den Texturkoordinaten
  return m;
}
const meshOf = (root: THREE.Object3D | null, name: string) => {
  const o = root?.getObjectByName(name);
  if (!o) return null;
  if ((o as THREE.Mesh).isMesh) return o as THREE.Mesh;
  let m: THREE.Mesh | null = null; o.traverse((c: any) => { if (!m && c.isMesh) m = c; });
  return m;
};

// ---------- Felsen ----------
export interface RockT { geo: THREE.BufferGeometry; w: number; h: number; d: number; name: string }
let ROCKS: RockT[] | null = null, rockMat: THREE.MeshStandardMaterial | null = null;
export function rockSet(): RockT[] | null {
  if (ROCKS) return ROCKS;
  const t = stationTemplate('Mine_Felsen'); if (!t) return null;
  const out: RockT[] = [];
  for (let i = 1; i <= 10; i++) {
    const n = 'F' + String(i).padStart(2, '0'), m = meshOf(t, n); if (!m) continue;
    const g = m.geometry; g.computeBoundingBox(); const s = g.boundingBox!.getSize(new THREE.Vector3());
    out.push({ geo: g, w: s.x, h: s.y, d: s.z, name: n });
  }
  return (ROCKS = out.length === 10 ? out : null);
}
export function rockMaterial(tint: THREE.Color) {
  if (!rockMat) { rockMat = pbr('fels', { metalness: 0 }); rockMat.metalnessMap = null; rockMat.envMapIntensity = 0.15; }
  rockMat.color.copy(tint);
  return rockMat;
}

// ---------- Baukasten-Module ----------
// Die Asset-Pipeline speichert Punkte quantisiert (−1 … 1); Größe und Lage stecken dann in der Transformation des Knotens. Deshalb wird der Knoten
// samt eigener Transformation geklont und in eine leere Gruppe gehängt (der Ursprung aus Blender liegt bei allen Modulen im Nullpunkt).
export function kitPart(name: string): THREE.Object3D | null {
  const t = stationTemplate('Mine_Kit'); const o = t?.getObjectByName(name); if (!o) return null;
  const w = new THREE.Group(); w.add(o.clone(true));
  applyKit(w);
  w.traverse((q: any) => { q.userData.sh = false; });
  return w;
}
export const hasMineKit = () => !!stationTemplate('Mine_Kit');
// Scharnier eines Kistendeckels (Blender: Mitte hinten oben) im Spiel-Raum
export const LID_HINGE: Record<string, [number, number, number]> = {
  kiste: [0, 0.46 * 0.78, -0.3], tresorkiste: [0, 0.62 * 0.78, -0.425], sanikiste: [0, 0.36 * 0.78, -0.21],
};

// ---------- Drohne ----------
export interface DroneVis { g: THREE.Group; mixer: THREE.AnimationMixer | null; mat: THREE.MeshStandardMaterial[]; idle?: THREE.AnimationAction; attack?: THREE.AnimationAction; base: THREE.Color[] }
export function buildDrone(boss: boolean): DroneVis | null {
  const t = stationTemplate('Mine_Drohne'); if (!t) return null;
  const inner = t.clone(true);
  const box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3());
  const s = (boss ? 2.3 : 1.35) / Math.max(size.x, size.z);
  const g = new THREE.Group(); inner.scale.setScalar(s); g.add(inner);
  const mats: THREE.MeshStandardMaterial[] = [], base: THREE.Color[] = [];
  inner.traverse((o: any) => {
    o.userData.sh = false;
    if (!o.isMesh) return;
    const m = (o.material as THREE.MeshStandardMaterial).clone();
    if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
    if (m.emissiveMap) m.emissiveMap.colorSpace = THREE.SRGBColorSpace;
    m.envMapIntensity = 0.5;
    if (boss) m.color.multiplyScalar(0.55).lerp(new THREE.Color(0x3a2448), 0.35);
    m.emissive.set(0xffffff); m.emissiveIntensity = 1.6;
    o.material = m; mats.push(m); base.push(m.color.clone());
  });
  const clips = stationClips('Mine_Drohne');
  let mixer: THREE.AnimationMixer | null = null, idle, attack;
  if (clips.length) {
    mixer = new THREE.AnimationMixer(inner);
    const find = (k: string) => clips.find(c => c.name.toLowerCase().endsWith('|' + k));
    const ci = find('idle'), ca = find('attack');
    if (ci) { idle = mixer.clipAction(ci); idle.play(); idle.time = Math.random() * ci.duration; }
    if (ca) { attack = mixer.clipAction(ca); attack.setEffectiveWeight(0); attack.play(); }
  }
  return { g, mixer, mat: mats, idle, attack, base };
}

// ---------- Waffe in der Ich-Sicht ----------
export interface ViewModel {
  scene: THREE.Scene; cam: THREE.PerspectiveCamera; gun: THREE.Group; flash: THREE.Sprite; flashLight: THREE.PointLight;
  key: THREE.DirectionalLight; fill: THREE.HemisphereLight; lampWarm: THREE.PointLight; lens: THREE.MeshBasicMaterial | null;
  muzzle: THREE.Vector3; lightPos: THREE.Vector3; id: string; pos: [number, number, number]; glow: THREE.MeshBasicMaterial | null;
  lyra?: LyraGun; lyraT?: number;      // Waffe aus dem Lyra-Paket: bewegt Verschluss und Magazin selbst (lyraGuns.ts)
  ads?: [number, number, number];      // Lage beim Zielen (fehlt: aus der Mündungshöhe geschätzt)
}
// Modelle je Waffe (Blender: waffe_build.py für den K-12, waffen_build.py für IG-3 und EF-2). Knoten: Körper, Glas, Absehen, Leuchtteile.
// muzzle: Mündung im Spiel-Raum (Blender x, z, −y); pos: Lage vor der Kamera (rechts, unten, vorn).
interface WDef { tpl: string; body: string; glas: string; absehen: string; licht: string; tex: string; muzzle: [number, number, number]; pos: [number, number, number]; col: number; env?: number; tone?: number; plain?: number; raw?: boolean; glasEnv?: number }   // plain: Farbe, solange die Texturen fehlen; raw: siehe soldierWeapon   // env: Spiegelung der Umgebung (viel Metall → weniger); tone: Farbe abdunkeln (heller Lack überstrahlt sonst)
const WDEFS: Record<string, WDef> = {
  // AR-39: ein Netz ohne eigene Glas- und Leuchtteile (die drei Knoten fehlen und werden übersprungen). Der Lauf liegt 10,75 cm über dem Nullpunkt,
  // weil der Nullpunkt wie bei den anderen Waffen am Griff sitzt und das Gehäuse hoch baut. Lage tiefer und weiter rechts, sonst verdeckt das Visier das Bild.
  ar39: { tpl: 'Mine_W_ar39', body: 'ar39', glas: 'ar39_glas', absehen: 'ar39_absehen', licht: 'ar39_licht', tex: 'waffe_ar39', muzzle: [0, 0.1075, -0.4408], pos: [0.17, -0.34, -0.40], col: 0xfff2dc, env: 0.16, tone: 0.72 },
  k12: { tpl: 'Mine_Waffe', body: 'waffe', glas: 'glas', absehen: 'absehen', licht: 'lampenglas', tex: 'waffe', muzzle: [0, 0.04, -0.5585], pos: [0.118, -0.178, -0.30], col: 0xfff2dc },
  ig3: { tpl: 'Mine_W_ig3', body: 'ig3', glas: 'ig3_glas', absehen: 'ig3_absehen', licht: 'ig3_licht', tex: 'waffe_ig3', muzzle: [0, 0.046, -0.724], pos: [0.128, -0.228, -0.42], col: 0x8fd0ff },
  ef2: { tpl: 'Mine_W_ef2', body: 'ef2', glas: 'ef2_glas', absehen: 'ef2_absehen', licht: 'ef2_licht', tex: 'waffe_ef2', muzzle: [0, 0.046, -0.330], pos: [0.112, -0.168, -0.29], col: 0x6fc2ff, env: 0.07 },
  p9: { tpl: 'Mine_W_p9', body: 'p9', glas: 'p9_glas', absehen: 'p9_absehen', licht: 'p9_licht', tex: 'waffe_p9', muzzle: [0, 0.030, -0.112], pos: [0.12, -0.13, -0.36], col: 0xffe2b0 },   // seit Alpha 1.55 weiter weg (vorher zu groß und zu nah)
  // SMG des Spielers (asset-src/neu/soldier/smg_glb.py, Nullpunkt am Griff wie die anderen). Texturen fehlen noch: bis dahin schlichtes Grau (plain).
  smg: { tpl: 'Mine_W_smg', body: 'smg', glas: 'smg_glas', absehen: 'smg_absehen', licht: 'smg_licht', tex: 'waffe_smg', muzzle: [0, 0.0616, -0.5068], pos: [0.12, -0.235, -0.40], col: 0xfff2dc, plain: 0x2c2f33, raw: true, glasEnv: 0.2 },
  sw: { tpl: 'Mine_W_sw', body: 'sw', glas: 'sw_glas', absehen: 'sw_absehen', licht: 'sw_licht', tex: 'waffe_sw', muzzle: [0, 0.038, -0.232], pos: [0.12, -0.10, -0.34], col: 0xc070ff, env: 0.12 },   // seit Alpha 1.55 höher (lag fast ganz unter dem Bildrand)
};
// Welches Modell zur angelegten Waffe gehört. Standard ist das AR-39 (Gewehr der Flotte, auch ohne angelegte Waffe und für Wachen);
// fehlt eine Datei, nimmt das Spiel den K-12.
export function viewModelId(gear?: string) {
  if (gear?.includes('~')) gearDef(gear);      // an der Werkbank umgebaut: in die Waffentabellen eintragen
  const ly = LYRA_ITEM[gear || '']; if (ly) return LYRA_VM[ly];      // Waffen aus dem Lyra-Paket: eigene Modelle (lyraGuns.ts)
  const id = gear === 'waffe_impuls' ? 'ig3' : gear === 'waffe_flinte' ? 'ef2' : gear === 'waffe_pistole' ? 'p9' : gear === 'waffe_splitter' ? 'sw' : gear === 'waffe_smg' ? 'smg' : 'ar39';
  return stationTemplate(WDEFS[id].tpl) ? id : 'k12';
}
// Material einer Waffe: die Bilder waffe_<id>_col/_nrm/_orm; fehlen sie (plain), Metall in einer schlichten Farbe
function wMat(W: WDef) {
  if (W.plain !== undefined && !window.TEXDATA?.[W.tex + '_col']) return new THREE.MeshStandardMaterial({ color: W.plain, metalness: 0.55, roughness: 0.48, envMapIntensity: W.env ?? 0.22 });
  const gm = pbr(W.tex); gm.envMapIntensity = W.env ?? 0.22; if (W.tone) gm.color.setScalar(W.tone);
  return gm;
}
let ENV: THREE.Texture | null = null;
// Ich-Sicht für die Waffen aus dem Lyra-Paket: das Modell allein, ohne Hände (für diese Waffen gibt es keine gestellten). null, solange das
// Modell lädt – der Aufrufer versucht es im nächsten Bild wieder.
function buildLyraViewModel(id: string, kind: LyraKind): ViewModel | null {
  const L = makeLyraGun(kind); if (!L) return null;
  const S = LYRA_SPEC[kind], sceneV = new THREE.Scene();
  if (!ENV) { const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
  sceneV.environment = ENV;
  const cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.01, 10);
  const gun = new THREE.Group(), inner = new THREE.Group(); gun.add(inner);
  // Rahmen der Waffe (x Lauf, y links, z oben) → Bild (−z vorn, x rechts, y oben)
  L.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1));
  L.g.traverse((o: any) => { if (o.isMesh) o.castShadow = false; });
  inner.add(L.g); sceneV.add(gun);
  const key = new THREE.DirectionalLight(0xfff2e4, 0.46); key.position.set(-0.6, 1.0, 0.4); sceneV.add(key); sceneV.add(key.target);
  const fill = new THREE.HemisphereLight(0x8fa4c0, 0x241c14, 0.13); sceneV.add(fill);
  const lampWarm = new THREE.PointLight(0xffb070, 0, 3, 1.6); lampWarm.position.set(-0.4, 0.5, -0.6); sceneV.add(lampWarm);
  const muzzle = new THREE.Vector3(-S.muzzle[1], S.muzzle[2], -S.muzzle[0]), lightPos = new THREE.Vector3(0.0355, 0.04, -0.3835);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffc070, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false }));
  flash.scale.setScalar(0.16); flash.position.copy(muzzle); flash.visible = false; flash.renderOrder = 5; inner.add(flash);
  const flashLight = new THREE.PointLight(0xffb060, 0, 1.5, 1.4); flashLight.position.copy(muzzle).add(new THREE.Vector3(0, 0.05, 0.05)); inner.add(flashLight);
  return { scene: sceneV, cam, gun, flash, flashLight, key, fill, lampWarm, lens: null, muzzle, lightPos, id, pos: S.view, glow: null, lyra: L, ads: S.ads };
}
export function buildViewModel(id = 'k12'): ViewModel | null {
  if (LYRA_OF_VM[id]) return buildLyraViewModel(id, LYRA_OF_VM[id]);
  const W = WDEFS[id] || WDEFS.k12;
  const t = stationTemplate(W.tpl); if (!t) return null;
  const sceneV = new THREE.Scene();
  if (!ENV) { const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }
  sceneV.environment = ENV;
  const cam = new THREE.PerspectiveCamera(52, 16 / 9, 0.01, 10);
  const gun = new THREE.Group(), inner = new THREE.Group(); gun.add(inner);
  const gm = wMat(W);
  let lens: THREE.MeshBasicMaterial | null = null;
  for (const n of [W.body, W.glas, W.absehen, W.licht]) {
    const node = t.getObjectByName(n); if (!node) continue;
    const c = node.clone(true); inner.add(c);
    const src = meshOf(c, n); if (!src) continue;
    const m = src; m.material = gm;
    if (n === W.body) c.traverse((o: any) => { if (o.isMesh) { o.material = gm; o.frustumCulled = false; } });   // Körper aus mehreren Teilnetzen (SMG: Gehäuse und Visier)
    if (n === W.glas) m.material = new THREE.MeshPhysicalMaterial({ color: 0x0b1418, roughness: 0.04, metalness: 0, transmission: 0, transparent: true, opacity: 0.38, envMapIntensity: W.glasEnv ?? 1.4, clearcoat: W.glasEnv !== undefined ? 0.3 : 1 });   // glasEnv: großes Visierfenster (SMG) spiegelte sonst weiß
    if (n === W.absehen) m.material = new THREE.MeshBasicMaterial({ color: 0xff2a14, toneMapped: false });
    if (n === W.licht) { lens = new THREE.MeshBasicMaterial({ color: W.col, toneMapped: false }); m.material = lens; }
    m.frustumCulled = false; m.renderOrder = n === W.glas ? 2 : n === W.absehen ? 3 : 0;
  }
  // Hände des Spielers (Arme des Soldaten, in Blender per IK an diese Waffe gelegt: asset-src/neu/soldier/soldat_build.py)
  const ht = stationTemplate('Mine_Haende'), hn = ht?.getObjectByName('haende_' + id);
  if (hn) {
    const hm = pbr('soldat', { metalness: 1, roughness: 1 }); hm.envMapIntensity = 0.12;
    const c = hn.clone(true); inner.add(c);
    c.traverse((o: any) => { if (o.isMesh) { o.material = hm; o.frustumCulled = false; } });
  }
  sceneV.add(gun);
  const key = new THREE.DirectionalLight(0xfff2e4, 0.46); key.position.set(-0.6, 1.0, 0.4); sceneV.add(key); sceneV.add(key.target);
  const fill = new THREE.HemisphereLight(0x8fa4c0, 0x241c14, 0.13); sceneV.add(fill);
  const lampWarm = new THREE.PointLight(0xffb070, 0, 3, 1.6); lampWarm.position.set(-0.4, 0.5, -0.6); sceneV.add(lampWarm);
  const muzzle = new THREE.Vector3(...W.muzzle), lightPos = new THREE.Vector3(0.0355, 0.04, -0.3835);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffc070, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false }));
  flash.scale.setScalar(0.16); flash.position.copy(muzzle); flash.visible = false; flash.renderOrder = 5; inner.add(flash);
  const flashLight = new THREE.PointLight(0xffb060, 0, 1.5, 1.4); flashLight.position.copy(muzzle).add(new THREE.Vector3(0, 0.05, 0.05)); inner.add(flashLight);
  return { scene: sceneV, cam, gun, flash, flashLight, key, fill, lampWarm, lens, muzzle, lightPos, id, pos: W.pos, glow: id === 'k12' ? null : lens };
}

// ---------- Spielerfigur in der Außensicht (Soldat.glb aus asset-src/neu/soldier/soldat_tp.py) ----------
// Ausrüstung bestimmt das Aussehen: Helm → einer der 8 Köpfe, Anzug → Rüstungsplatten und Uniformfarbe, Rucksack → Taschen.
// Die Waffe hängt an der rechten Hand; ihre Lage dort steht in data/soldat_tp.json (aus der Gewehrhaltung in Blender).
export interface SoldierVis { g: THREE.Group; root: THREE.Object3D; mixer: THREE.AnimationMixer; clips: THREE.AnimationClip[]; hand: THREE.Object3D | null; spine: THREE.Object3D | null; spine2: THREE.Object3D | null; weapon: THREE.Object3D | null; muzzle: THREE.Vector3; wid: string; gearKey: string; lod?: (far: boolean) => void }
// Clipdaten aus Blender (soldat_anim.py): Laufclips mit Tempo (m/s), Richtung [vor, rechts], Schrittlänge je Zyklus und Phase (linker Fuß setzt auf)
export interface ClipMeta { frames: number; loop: boolean; speed?: number; dir?: [number, number]; stride?: number; phase?: number }
let TP: { weapon_in_hand: Record<string, number[][]>; clips?: Record<string, ClipMeta> } | null = null, tpLoading = false;
export const soldierMeta = () => { loadTP(); return TP?.clips || null; };
// ---------- Aussehen des Piloten (seit 2026-11-20): selbst gewählt, getrennt von der Ausrüstung ----------
// Kopf und Uniformfarbe wählt der Spieler (Charaktererstellung, Garderobe); Helm, Anzug und Rucksack zeigen, was angelegt ist.
// Alles aus dem gekauften Soldaten (Soldat.glb): 8 Kopfmodelle (davon zwei Gesichter, Sturmhaube, Atemschutzmaske, vier Helme),
// Uniform in vier Farben, Rüstungsteile Oberschenkel (Armor_Mesh01) und Schienbein (Armor_Mesh02), Rucksack (Bags_Mesh), Gürteltaschen (Bags_Mini).
export interface Look { kopf: number; farbe: number }
export const LOOK_DEFAULT: Look = { kopf: 6, farbe: 0 };
export const LOOK_KOEPFE: { k: number; n: string }[] = [{ k: 6, n: 'Glatze, Headset' }, { k: 8, n: 'Bart, Kappe, Brille' }, { k: 5, n: 'Sturmhaube' }];
export const LOOK_FARBEN: { v: string; n: string; c: string }[] = [
  { v: 'soldat_col', n: 'Flotte (grau)', c: '#8d8f80' }, { v: 'soldat_col_v2', n: 'Wald', c: '#4f5a3a' },
  { v: 'soldat_col_v4', n: 'Wüste', c: '#c8b48a' }, { v: 'soldat_col_v6', n: 'Nacht', c: '#3a3d42' },
];
// Helm → Kopfmodell (ohne Helm: der gewählte Kopf). Unbekannte Helme: der geschlossene schwarze Helm.
const HELM_KOPF: Record<string, number> = { helm_werk: 7, helm_pilot: 2, helm_grenz: 1, helm_sturm: 4, helm_kristall: 3 };
// Anzug → Rüstungsteile; Rucksack → Taschen (Namensanfang der Netze)
const ANZUG_TEILE: Record<string, string[]> = {
  anzug_overall: [], anzug_druck: ['Armor_Mesh02'], anzug_exo: ['Armor_Mesh01'],
  anzug_panzer: ['Armor_Mesh01', 'Armor_Mesh02'], anzug_veteran: ['Armor_Mesh01', 'Armor_Mesh02'], anzug_sturm: ['Armor_Mesh01', 'Armor_Mesh02'],
};
const RUCK_TEILE: Record<string, string[]> = { ruck_tasche: ['Bags_Mini'], ruck_feld: ['Bags_Mesh'], ruck_lasten: ['Bags_Mesh', 'Bags_Mini'], ruck_schwebe: ['Bags_Mesh'] };
export const normLook = (l?: Partial<Look> | null): Look => ({
  kopf: LOOK_KOEPFE.some(q => q.k === l?.kopf) ? l!.kopf! : LOOK_DEFAULT.kopf,
  farbe: Number.isInteger(l?.farbe) && l!.farbe! >= 0 && l!.farbe! < LOOK_FARBEN.length ? l!.farbe! : LOOK_DEFAULT.farbe,
});
export type FigGear = { helm?: string; anzug?: string; rucksack?: string; waffe?: string; look?: Look };
export const soldierGearKey = (gear: FigGear) => [gear.helm || '', gear.anzug || '', gear.rucksack || '', gear.look ? gear.look.kopf + ',' + gear.look.farbe : ''].join('|');
function loadTP() {
  if (TP || tpLoading) return; tpLoading = true;
  const url = (window as any).DATAFILES?.soldat_tp;
  if (url) fetch(url).then(r => r.json()).then(j => { TP = j; }).catch(() => {});
}
const hashS = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
const C = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);         // Blender (z oben) → glTF (y oben)
const CI = C.clone().invert();
// Fernmodell (Soldat_lod.glb aus soldat_tp.py, export_lod): dieselben Netze mit rund einem Viertel der Dreiecke am selben Skelett.
// Je Netz die einfache Geometrie; nur wenn die Knochenliste genau der des vollen Modells entspricht (sonst säßen die Gewichte am falschen Knochen).
let LODGEO: Record<string, THREE.BufferGeometry> | null = null;
function lodGeo(): Record<string, THREE.BufferGeometry> {
  if (LODGEO) return LODGEO;
  const hi = stationTemplate('Soldat'), lo = stationTemplate('Soldat_lod');
  if (!hi || !lo) return {};                                  // noch nicht geladen: später erneut versuchen
  const bones = (t: THREE.Object3D) => { let s = ''; t.traverse((o: any) => { if (!s && o.isSkinnedMesh) s = o.skeleton.bones.map((b: THREE.Bone) => b.name).join(','); }); return s; };
  LODGEO = {};
  if (bones(hi) && bones(hi) === bones(lo)) lo.traverse((o: any) => { if (o.isSkinnedMesh) LODGEO![o.name.replace(/_lod$/, '')] = o.geometry; });
  else console.warn('Fernmodell des Soldaten passt nicht zum Skelett, es bleibt beim vollen Modell');
  return LODGEO;
}
export function buildSoldier(gear: FigGear): SoldierVis | null {
  loadTP();
  const t = stationTemplate('Soldat'); if (!t) return null;
  const root = skClone(t) as THREE.Group;
  const inner = root.children[0]; if (inner) inner.position.set(0, 0, 0);                  // der Lader zentriert Modelle; hier gilt der Ursprung aus Blender (Boden)
  // Mit Aussehen (Spieler, Mitspieler): Farbe und Kopf wie gewählt, Teile nach Ausrüstung. Ohne (Wachen in der Stadt): wie früher aus der Ausrüstung gewürfelt.
  const look = gear.look ? normLook(gear.look) : null;
  const variant = look ? LOOK_FARBEN[look.farbe].v : gear.anzug ? ['soldat_col', 'soldat_col_v2', 'soldat_col_v4', 'soldat_col_v6'][hashS(gear.anzug) % 4] : 'soldat_col';
  const body = pbr('soldat', { metalness: 1, roughness: 1 }); body.envMapIntensity = 0.25;
  if (variant !== 'soldat_col') { const m = tex(variant, true); if (m) body.map = m; }
  const km = pbr('kopf_m'); km.emissiveMap = tex('kopf_m_emi', true); km.emissive.set(0xffffff); km.emissiveIntensity = 1.5; km.envMapIntensity = 0.4;
  const kh = pbr('kopf_h'); kh.envMapIntensity = 0.35;
  const head = look ? (gear.helm ? HELM_KOPF[gear.helm] ?? 1 : look.kopf) : gear.helm ? 1 + (hashS(gear.helm) % 8) : 6;
  const parts = look ? [...(gear.anzug ? ANZUG_TEILE[gear.anzug] ?? ['Armor_Mesh01', 'Armor_Mesh02'] : []), ...(gear.rucksack ? RUCK_TEILE[gear.rucksack] ?? ['Bags_Mesh'] : [])] : null;
  root.traverse((o: any) => {
    o.userData.sh = false; o.userData.shared = true;
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const mn = o.material?.name || '';
    o.material = mn === 'ext_kopf_m' ? km : mn === 'ext_kopf_h' ? kh : body;
    const n: string = o.name || '';
    const hm = n.match(/^Head0(\d)/); if (hm) o.visible = +hm[1] === head;
    if (parts) { if (n.startsWith('Armor') || n.startsWith('Bags')) o.visible = parts.some(p => n.startsWith(p)); }
    else { if (n.startsWith('Armor')) o.visible = !!gear.anzug; if (n.startsWith('Bags')) o.visible = !!gear.rucksack; }
  });
  const g = new THREE.Group(); g.add(root);
  const mixer = new THREE.AnimationMixer(root);
  const hand = root.getObjectByName('hand_r') || null, spine = root.getObjectByName('spine_03') || null, spine2 = root.getObjectByName('spine_02') || null;
  // Wechsel zwischen vollem und einfachem Netz (Wachen in der Stadt ab 45 m, siehe city.ts)
  let far = false, pairs: { o: THREE.SkinnedMesh; hi: THREE.BufferGeometry; lo: THREE.BufferGeometry }[] | null = null;
  const lod = (f: boolean) => {
    if (f === far) return;
    if (!pairs) { const L = lodGeo(); if (!LODGEO) return; pairs = []; root.traverse((o: any) => { if (o.isSkinnedMesh && L[o.name]) pairs!.push({ o, hi: o.geometry, lo: L[o.name] }); }); }
    far = f; for (const p of pairs) p.o.geometry = f ? p.lo : p.hi;
  };
  return { g, root, mixer, clips: stationClips('Soldat'), hand, spine, spine2, weapon: null, muzzle: new THREE.Vector3(), wid: '', gearKey: soldierGearKey(gear), lod };
}
// Waffe an die rechte Hand hängen (sobald die Lage aus data/soldat_tp.json geladen ist)
export function soldierWeapon(s: SoldierVis, id: string) {
  if (s.wid === id || !s.hand || !TP) return;
  if (s.weapon) { s.weapon.removeFromParent(); s.weapon = null; }
  const W = WDEFS[id] || WDEFS.k12, t = stationTemplate(W.tpl), rel = TP.weapon_in_hand[id] || TP.weapon_in_hand.k12;
  const node = t?.getObjectByName(W.body); if (!node || !rel) return;
  const w = new THREE.Group(), c = node.clone(true); w.add(c);
  const gm = wMat(W);
  c.traverse((o: any) => { if (o.isMesh) { o.material = gm; o.frustumCulled = false; } o.userData.sh = false; o.userData.shared = true; });
  const R = new THREE.Matrix4(); R.set(...(rel.flat() as [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number]));
  // Die Knochen behalten im glTF die Achsen aus Blender (gemessen 2026-11-19 an der SMG): richtig ist R · CI. Die älteren Waffen hängen mit C · R · CI
  // und werden von avatar.ts (orientWeapon) ohnehin nachgedreht; die SMG (raw) liegt im Stand genau so, wie der Cascadeur-Clip sie hält.
  w.matrixAutoUpdate = false; if (W.raw) w.matrix.copy(R).multiply(CI); else w.matrix.copy(C).multiply(R).multiply(CI);
  s.hand.add(w); s.weapon = w; s.wid = id; s.muzzle.set(...W.muzzle);
}

// Waffe für die Hand der neuen Spielerfigur (mannyAvatar.ts, seit 2026-11-23): das Modell wie in der Ich-Sicht – Lauf nach −z, Oberseite +y,
// Nullpunkt am Griff. Die Lage in der Hand bestimmt der Waffenknochen der Figur (weapon_r, manny/WeaponLayer.js), keine Tabelle je Waffe.
export function buildHandWeapon(id: string): { g: THREE.Group; muzzle: THREE.Vector3; id: string } | null {
  const W = WDEFS[id] || WDEFS.k12, node = stationTemplate(W.tpl)?.getObjectByName(W.body); if (!node) return null;
  const g = new THREE.Group(), c = node.clone(true); g.add(c);
  const gm = wMat(W);
  c.traverse((o: any) => { if (o.isMesh) { o.material = gm; o.frustumCulled = false; o.castShadow = true; } o.userData.sh = false; o.userData.shared = true; });
  return { g, muzzle: new THREE.Vector3(...W.muzzle), id };
}

// Haltung der Waffe in der Ich-Sicht je Bild (seit Alpha 1.55, Planet und Mine gemeinsam). Vorher wippte sie nur um Millimeter, der Rückstoß
// war kaum zu sehen und beim Nachladen geschah nichts. Jetzt: Achterbewegung beim Gehen (rennend stärker), deutlicher Rückstoß, Pendeln bei
// schnellen Drehungen (sx/sy vom Aufrufer) und eine Nachladebewegung (Waffe kippt nach unten innen und kommt zurück), alles ohne Clips.
// reload: Fortschritt 0..1 während des Nachladens, sonst −1.
// ads: Zielen 0..1 (rechte Maustaste, footgun.ts aimK) – die Waffe wandert in die Bildmitte, Kimme auf Augenhöhe, und liegt ruhiger.
// shots: Schusszähler (für den Verschluss der Lyra-Waffen).
export function poseViewModel(vm: ViewModel, o: { walked: number; bob: number; kick: number; sx?: number; sy?: number; run?: number; reload?: number; ads?: number; shots?: number }) {
  const a = o.ads || 0, calm = 1 - 0.65 * a, free = 1 - a;
  const run = (o.run || 0) * free, sx = (o.sx || 0) * calm, sy = (o.sy || 0) * calm, w = o.walked * 2.1;
  if (vm.lyra) { const now = performance.now(), dt = Math.min(0.1, (now - (vm.lyraT || now)) / 1000); vm.lyraT = now; driveLyraGun(vm.lyra, o.shots ?? 0, o.reload ?? -1, dt); }
  const lat = Math.cos(w) * 0.011 * (1 + run) * calm, vert = (o.bob * 0.8 - Math.abs(Math.sin(w)) * 0.005 * (1 + run)) * calm;
  const A = vm.ads || [0, -(vm.muzzle.y + 0.036), vm.pos[2] + 0.05];
  const px = vm.pos[0] + (A[0] - vm.pos[0]) * a, py = vm.pos[1] + (A[1] - vm.pos[1]) * a, pz = vm.pos[2] + (A[2] - vm.pos[2]) * a;
  const rl = o.reload !== undefined && o.reload >= 0 ? Math.sin(Math.PI * Math.min(1, Math.max(0, o.reload))) : 0;
  vm.gun.position.set(px + sx + lat - rl * 0.02, py + vert + sy - run * 0.02 - rl * 0.035, pz + o.kick * 0.075 * (1 - 0.4 * a) + rl * 0.01);
  vm.gun.rotation.set(o.kick * 0.16 * (1 - 0.5 * a) + sy * 1.5 - run * 0.12 + rl * 0.12, 0.045 * free + sx * 2 + run * 0.25 + rl * 0.12, -sx * 2.5 + run * 0.18 + lat * 1.2 + rl * 0.42);
}
