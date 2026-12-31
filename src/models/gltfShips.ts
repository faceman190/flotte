import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { innenArt, innenFlaeche, INNEN } from './innenFlaeche';
import { blankmetall, spiegelStahl } from './blankmetall';
import { spiegelStoffe } from '../core/himmelslicht';

// Schiffsmodelle als komprimierte GLB-Dateien aus public/assets/ship (asset-src/glb/ship → build-assets.mjs).
// Lackierungen (paint/<Modell>_<Farbe>) kamen aus dem alten Gratis-Paket, das 2026-11-18 entfernt wurde; die Mechanik bleibt für spätere Modelle.
// Alle Modelle werden beim Start einmal geladen, auf Länge 1 normiert und mit der Nase nach −Z gedreht.
export const PAINTS = ['Orange', 'Blue', 'Green', 'Purple', 'Red'] as const;
export type Paint = typeof PAINTS[number];
export const PAINT_N: Record<Paint, string> = { Orange: 'Bernstein', Blue: 'Kobaltblau', Green: 'Grün', Purple: 'Violett', Red: 'Rot' };
export const PAINT_C: Record<Paint, string> = { Orange: '#e09a3a', Blue: '#4a86d8', Green: '#5fae5a', Purple: '#9a5fd0', Red: '#d0504a' };

interface Template { group: THREE.Group; w: number; h: number; l: number; frame: { innerPos: THREE.Vector3; s: number } }
const TPL: Record<string, Template> = {};
const PAINT_TEX: Record<string, THREE.Texture> = {};
let loaded = false;

// Werkstoffe eines Schiffsmodells auf das Spiel einstellen (Nah- und Fernmodell)
function werkstoffe(inner: THREE.Object3D) {
  let blank = false; inner.traverse((o: any) => { if (o.isMesh && String(o.material.name).startsWith('ext_ms_blank')) blank = true; });
  inner.traverse((o: any) => {
    if (!o.isMesh) return;
    const m = o.material as THREE.MeshStandardMaterial;
    // Texturierte Modelle (Lackierungen) bekommen einheitliche Werte; Modelle mit eigenen Materialien behalten ihre.
    // Gebackene Muster (Vesper, seit 2026-12-02: Holz, Leder, Stein mit Reliefbild, Bildschirme mit Leuchtbild) behalten ihre Werte.
    if (m.map) {
      m.map.colorSpace = THREE.SRGBColorSpace; m.map.anisotropy = 4; m.map.needsUpdate = true;
      const eigen = /\(Spiel\)/.test(m.name) || !!(m.normalMap || m.emissiveMap || m.roughnessMap || m.metalnessMap);      // „(Spiel)“: Materialien aus v_spiel.py
      if (!eigen) { m.metalness = 0.35; m.roughness = 0.55; }
    }
    m.envMapIntensity = 0.8;
    // Scheiben der Krake (im Blender-Modell lichtbrechendes Glas, das kennt der Export nicht): nah durchsichtig, im Fernmodell dunkel spiegelnd
    if (m.name.startsWith('M_glass')) { m.color.setHex(0x0a1218); m.roughness = 0.06; if (m.name.includes(' ~')) { m.transparent = true; m.opacity = 0.2; m.depthWrite = false; m.envMapIntensity = 0.5; } }
    if (m.emissive && m.emissive.getHex() !== 0) { m.userData.em0 = m.emissiveIntensity; SCHIFFSLICHT.mats.add(m); }
    if (m.name.startsWith('ext_pan')) panelShader(m);
    if (m.name.startsWith('ext_ms_blank')) blankmetall(m);      // blankes Metall des Mauerseglers
    else if (blank && m.metalness > 0.7 && !m.name.includes('CP ')) spiegelStahl(m);
    if (blank) spiegelStoffe.add(m);
    const art = innenArt(m.name); if (art) innenFlaeche(m, art);      // Innenräume (Kormoran, Wisent): Oberfläche im Shader
  });
}

export async function loadShipModels() {
  const data = window.SHIPDATA;
  if (!data) return false;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(Object.entries(data.models).map(async ([name, url]) => {
    try {
      const g = await loader.loadAsync(url);
      const inner = g.scene;
      werkstoffe(inner);
      if (g.animations.length) clipsMerken(name, 'fern', g.animations);
      inner.rotation.y = Math.PI;                 // Nase von +Z nach −Z
      inner.userData.glbRoot = true;              // Koordinaten der GLB-Datei (Gelenke beweglicher Teile, setDoors)
      const wrap = new THREE.Group(); wrap.add(inner);
      wrap.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(wrap), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      inner.position.sub(c);                      // Mitte in den Ursprung
      const s = 1 / size.z;
      const norm = new THREE.Group(); norm.scale.setScalar(s); norm.add(wrap);
      TPL[name] = { group: norm, w: size.x * s, h: size.y * s, l: 1, frame: { innerPos: inner.position.clone(), s } };
    } catch (e) { console.warn('Modell konnte nicht geladen werden:', name, e); }
  }));
  const tl = new THREE.TextureLoader();
  for (const [key, uri] of Object.entries(data.paints)) {
    const t = tl.load(uri);
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    PAINT_TEX[key] = t;
  }
  loaded = Object.keys(TPL).length > 0;
  return loaded;
}
export const hasModel = (name: string) => loaded && !!TPL[name];

// Plattenfugen, Nieten und Schmutz im Shader (Materialien ext_pan_*, eigene Modelle aus Blender, z. B. die Elster): Die Texturkoordinaten
// sind Meter auf dem Rumpf (u = Länge, v = Umfang), genau wie im Blender-Shader. Zwei versetzte Ziegelmuster ergeben die Fugen
// (vertieft), daneben Nieten (erhaben), dazu Flecken und Laufspuren. Fugen und Nieten blenden aus, sobald sie kleiner als ein Pixel werden.
const PANEL_PARS = /* glsl */ `
varying vec2 vPan;
float pHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pNoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(pHash(i), pHash(i + vec2(1.0, 0.0)), u.x), mix(pHash(i + vec2(0.0, 1.0)), pHash(i + vec2(1.0, 1.0)), u.x), u.y); }
float pBrick(vec2 p, float w, float h, float off, out vec2 id) {
  float row = floor(p.y / h); float x = p.x + (mod(row, 2.0) > 0.5 ? off * w : 0.0); float col = floor(x / w); id = vec2(col, row);
  float fx = x - col * w, fy = p.y - row * h; return min(min(fx, w - fx), min(fy, h - fy)); }
`;
const PANEL_COLOR = /* glsl */ `
#include <color_fragment>
float pAa = max(max(fwidth(vPan.x), fwidth(vPan.y)), 1e-5);
vec2 pId1, pId2; float pD1 = pBrick(vPan, 1.6, 0.9, 0.5, pId1), pD2 = pBrick(vPan, 0.8, 0.45, 0.25, pId2);
float pM1 = (1.0 - smoothstep(0.009 - pAa, 0.009 + pAa, pD1)) * clamp(1.6 - pAa / 0.03, 0.0, 1.0);
float pM2 = (1.0 - smoothstep(0.005 - pAa, 0.005 + pAa, pD2)) * 0.45 * clamp(1.6 - pAa / 0.018, 0.0, 1.0);
float pMask = max(pM1, pM2);
float pBand = (1.0 - step(0.075, pD1)) * (1.0 - pM1);
float pRd = length(fract(vPan * 13.0) - 0.5) / 13.0;
float pRiv = pBand * (1.0 - smoothstep(0.0045, 0.007 + pAa, pRd)) * clamp(1.6 - pAa / 0.006, 0.0, 1.0);
float pVar = mix(0.9, 1.0, pHash(pId1));
float pGrime = mix(0.88, 1.06, pNoise(vPan * 0.7)) * mix(0.95, 1.03, pNoise(vPan * 5.0 + 17.0));
float pStreak = mix(1.0, 0.88, smoothstep(0.52, 0.78, pNoise(vec2(vPan.x * 4.0, vPan.y * 0.35) + 3.0)));
diffuseColor.rgb *= pVar * pGrime * pStreak * (1.0 - 0.48 * pMask) * (1.0 - 0.25 * pRiv);
float pHeight = (-pMask + 0.6 * pRiv) * 0.0035;
`;
const PANEL_ROUGH = /* glsl */ `
#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + pMask * 0.3 + (pNoise(vPan * 3.0) - 0.5) * 0.12, 0.04, 1.0);
`;
const PANEL_NORMAL = /* glsl */ `
#include <normal_fragment_maps>
{ vec2 pdH = vec2(dFdx(pHeight), dFdy(pHeight)); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
  vec3 grad = sign(det) * (pdH.x * r1 + pdH.y * r2); normal = normalize(abs(det) * normal - grad); }
`;
// ext_pan_innen (Wände der Laderäume) bekommt wie die Innenraum-Materialien weniger Umgebungslicht, solange man draußen steht (INNEN.amb)
function panelShader(m: THREE.MeshStandardMaterial) {
  const innen = m.name === 'ext_pan_innen';
  m.onBeforeCompile = (sh) => {
    if (innen) sh.uniforms.ifAmb = INNEN.amb;
    sh.vertexShader = 'varying vec2 vPan;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvPan = uv;');
    sh.fragmentShader = PANEL_PARS + sh.fragmentShader.replace('#include <color_fragment>', PANEL_COLOR)
      .replace('#include <roughnessmap_fragment>', PANEL_ROUGH).replace('#include <normal_fragment_maps>', PANEL_NORMAL);
    if (innen) sh.fragmentShader = 'uniform float ifAmb;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>',
      '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= ifAmb; reflectedLight.indirectSpecular *= ifAmb;');
  };
  m.customProgramCacheKey = () => innen ? 'platten-innen' : 'platten';
}
// Leuchtflächen der Schiffsmodelle (seit 2026-11-25): Auf Planeten draußen bei Tag schwächer (wie ein Auge, das sich ans Tageslicht gewöhnt
// hat). Die Leuchten liegen bei 1,5 bis 3 und strahlten am Boden weiß aus Rampe und Laderaum (Nutzer: „Lichter blenden sehr stark“).
export const SCHIFFSLICHT = { k: 1, mats: new Set<THREE.MeshStandardMaterial>() };
export function schiffslicht(k: number) {
  if (Math.abs(k - SCHIFFSLICHT.k) < 0.002) return;
  SCHIFFSLICHT.k = k; for (const m of SCHIFFSLICHT.mats) m.emissiveIntensity = (m.userData.em0 ?? 1) * k;
}
export const hasPaint = (name: string, p: Paint) => p === 'Orange' || !!PAINT_TEX[`${name}_${p}`];

// Kopie eines Modells in gewünschter Länge (Meter) und Lackierung
// nurFern: große Schiffe (NAH) ohne Nahmodell, z. B. für das Kollisionsraster
export function modelInstance(name: string, length: number, paint: Paint = 'Orange', nurFern = false) {
  const t = TPL[name];
  const obj = t.group.clone(true);
  const tex = paint !== 'Orange' ? PAINT_TEX[`${name}_${paint}`] : null;
  if (tex) obj.traverse((o: any) => { if (o.isMesh) { o.material = o.material.clone(); o.material.map = tex; o.material.needsUpdate = true; } });
  const holder = new THREE.Group();
  holder.userData.model = name;      // für setDoors: welche beweglichen Teile das Modell hat
  obj.scale.multiplyScalar(length);
  if (!nurFern && NAH[name] && (window as any).NAHDATA?.[name]) {      // Krake: das geladene Modell ist nur das Fernmodell, das große kommt auf Abruf dazu
    const lod = new THREE.LOD(); obj.userData.fern = true; lod.addLevel(obj, 0); holder.add(lod); lod.userData.nah = { name, length };
    if (nahTpl[name]) nahEinsetzen(lod); else { let l = nahWartet.get(name); if (!l) nahWartet.set(name, (l = new Set())); l.add(lod); }
    return { obj: holder, w: t.w * length, h: t.h * length, l: length };
  }
  const far = TPL[name + 'Fern'];
  if (far) {      // Fernmodell (z. B. ElsterFern.glb): ab sechs Schiffslängen die stark vereinfachte Fassung zeigen
    const lod = new THREE.LOD(), fo = far.group.clone(true); fo.scale.multiplyScalar(length);
    lod.addLevel(obj, 0); lod.addLevel(fo, length * 6); holder.add(lod);
  } else holder.add(obj);
  return { obj: holder, w: t.w * length, h: t.h * length, l: length };
}

// ---------- Große Schiffe: Nahmodell auf Abruf (seit 2026-12-23, Krake, rund 45 MB) ----------
// Beim Start lädt nur das Fernmodell. Das Nahmodell (assets nah/<Name>, Paket „lazy“) kommt, sobald jemand ein solches Schiff in der Nähe sieht oder
// fliegt; bis dahin steht das Fernmodell da. Es trägt den Bereich im Materialnamen („T_ifloor ~haupt|lift“): Von innen zeichnet das Spiel nur die
// Räume, die man sehen kann, von außen nur die Außenhaut, die Brücke hinter dem Glas und den Laderaum über der offenen Rampe.
// Kästen in den Koordinaten der GLB-Datei. fern: ab so vielen Schiffslängen das Fernmodell. laden: Abstand der Kamera (m), ab dem geladen wird.
interface NahCfg { fern: number; laden: number; bereiche: Record<string, { box: number[]; sieht: string[] }>; aussen: (d: number, rampe: boolean, p: Record<string, number>) => string[]; tor?: string }
const NAH: Record<string, NahCfg> = {
  Krake: {
    fern: 3, laden: 900, tor: 'rampe',
    bereiche: {
      lift: { box: [-2.9, 2.9, -5.2, 4.6, 2.6, 8.3], sieht: [] },      // je nach Höhe, siehe sichtbar()
      unten: { box: [-9.3, 9.3, -10.6, -1.7, -17, 7], sieht: ['lift'] },
      bruecke: { box: [-6.5, 6.5, -2.4, 2.6, 43.6, 56], sieht: ['haupt'] },
      haupt: { box: [-11.7, 11.7, -1.9, 1.6, 1, 43.95], sieht: ['lift', 'bruecke', 'seite'] },
      seite: { box: [-19.6, 19.6, -1.9, 1.6, -1.95, 29], sieht: ['haupt', 'maschine'] },
      maschine: { box: [-20, 20, -1.9, 1.9, -32.4, -1.7], sieht: ['seite'] },
      minen: { box: [-8.6, 8.6, 1.5, 4.9, -14.6, 14.3], sieht: ['lift', 'leit'] },
      leit: { box: [-13, 13, 1.4, 5.3, -46.5, -14.6], sieht: ['minen'] },
    },
    aussen: (d, rampe) => [...(d < 400 ? ['bruecke'] : []), ...(rampe && d < 90 ? ['unten'] : [])],
  },
  // Steinbeißer: vier Räume hintereinander, dazwischen Schiebetüren (d1 bis d4), die nur in der Nähe aufgehen; es reicht der jeweils nächste Raum
  Steinbeisser: {
    fern: 5, laden: 700, tor: 'rampe',
    bereiche: {
      bruecke: { box: [-2.6, 2.6, 2.9, 6.6, 7.37, 12.6], sieht: ['d1', 'kabine'] },
      kabine: { box: [-2.2, 2.2, 2.9, 5.6, 1.84, 7.37], sieht: ['d1', 'd2', 'bruecke', 'anlage'] },
      anlage: { box: [-2.2, 2.2, 2.9, 5.6, -3.36, 1.84], sieht: ['d2', 'd3', 'kabine', 'schleuse', 'lift'] },
      schleuse: { box: [-2.2, 2.2, 2.9, 5.6, -8.3, -3.36], sieht: ['d3', 'd4', 'anlage', 'lift'] },
    },
    aussen: (d, _r, p) => ['bruecke', 'd1', 'lift', ...(((p.rampe || 0) > 0.02 || (p.lift || 0) > 0.02) && d < 70 ? ['schleuse', 'd3', 'd4'] : [])],
  },
};
const nahTpl: Record<string, THREE.Group> = {}, nahLauf: Record<string, Promise<boolean>> = {}, nahWartet = new Map<string, Set<THREE.LOD>>();
export const nahBereit = (name: string) => !NAH[name] || !!nahTpl[name] || !(window as any).NAHDATA?.[name];
/** Vor dem Einsetzen: Bilder und Formen in kleinen Portionen auf die Grafikkarte laden (gesetzt von interior.ts, engine.teilVorwaermen) */
export const nahHaken = { vorbereiten: null as null | ((o: THREE.Object3D) => Promise<void>) };
export function nahLaden(name: string): Promise<boolean> {
  const url = (window as any).NAHDATA?.[name]; if (!NAH[name] || !url || !TPL[name]) return Promise.resolve(false);
  return (nahLauf[name] = nahLauf[name] || (async () => {
    for (let i = 0; i < 3; i++) try {
      const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url), inner = g.scene, fr = TPL[name].frame;
      werkstoffe(inner);
      inner.traverse((o: any) => { if (o.isMesh) o.userData.bereich = / ~(\w+)/.exec(o.material.name)?.[1] || 'aussen'; });
      if (g.animations.length) clipsMerken(name, 'nah', g.animations); inner.userData.nahGlb = true;
      inner.rotation.y = Math.PI; inner.userData.glbRoot = true; inner.position.copy(fr.innerPos);
      const wrap = new THREE.Group(); wrap.add(inner); const norm = new THREE.Group(); norm.scale.setScalar(fr.s); norm.add(wrap); norm.updateMatrixWorld(true);
      try { await nahHaken.vorbereiten?.(norm); } catch (e) { console.warn('Nahmodell vorwärmen:', name, e); }
      nahTpl[name] = norm;
      for (const l of nahWartet.get(name) || []) nahEinsetzen(l);
      nahWartet.delete(name); return true;
    } catch (e) { console.warn('Nahmodell nicht geladen:', name, e); await new Promise(r => setTimeout(r, 2500)); }
    delete nahLauf[name]; return false;
  })());
}
function nahEinsetzen(lod: THREE.LOD) {
  const { name, length } = lod.userData.nah as { name: string; length: number }, near = nahTpl[name].clone(true), fo = lod.levels[0].object;
  near.scale.multiplyScalar(length); lod.levels.length = 0; lod.add(near); lod.levels.push({ object: near, distance: 0, hysteresis: 0 }, { object: fo, distance: length * NAH[name].fern, hysteresis: 0 });
  lod.userData.nahTeile = undefined; const teile: THREE.Mesh[] = []; near.traverse((o: any) => { if (o.isMesh) teile.push(o); }); lod.userData.nahTeile = teile;
  let gr: THREE.Object3D | null = null; near.traverse(o => { if (!gr && o.userData.glbRoot) gr = o; }); lod.userData.glb = gr;
  if (DOORS[name]?.clips) { drehSammeln(lod, near); drehSammeln(lod, fo); }
  // Gelenke des Nahmodells an die schon laufenden Antriebe hängen (Fahrwerk, Rampe, Aufzug)
  for (let p: THREE.Object3D | null = lod; p; p = p.parent) {
    for (const k of ['doors', 'gearRig'] as const) { const r = p.userData[k] as DoorRig | null | undefined; if (r) { r.parts.push(...rigParts(near, r.cfg.parts.filter(d => (d.grp === 'fw') === (k === 'gearRig')))); if (r.cfg.clips) { r.spuren!.push(...spurenVon(near, r.cfg.clips.filter(g => (g === 'fw') === (k === 'gearRig')), name)); r.lp = {}; } posieren(r); } }
    if (p.userData.aufzug !== undefined) p.userData.aufzug = undefined;
  }
}
const _nk = new THREE.Vector3();
const inBox = (b: number[], p: THREE.Vector3, r = 0.3) => p.x > b[0] - r && p.x < b[1] + r && p.y > b[2] - r && p.y < b[3] + r && p.z > b[4] - r && p.z < b[5] + r;
function sichtbar(c: NahCfg, p: THREE.Vector3, d: number, rampe: boolean, tp: Record<string, number> = {}): Set<string> {
  const out = new Set<string>(['aussen']);
  let innen = false;
  for (const [k, b] of Object.entries(c.bereiche)) if (inBox(b.box, p, k === 'lift' ? 0 : 0.3)) { innen = true; out.add(k); for (const s of b.sieht) out.add(s); if (k === 'lift') out.add(p.y < -1.9 ? 'unten' : p.y < 1.6 ? 'haupt' : 'minen'); }
  if (!innen) for (const s of c.aussen(d, rampe, tp)) out.add(s);
  return out;
}
// Bei jedem Zeichnen (LOD.update ruft der Renderer mit seiner Kamera): Nahmodell anfordern und die Bereiche schalten
const lodUpdate = THREE.LOD.prototype.update;
THREE.LOD.prototype.update = function (this: THREE.LOD, camera: THREE.Camera) {
  lodUpdate.call(this, camera);
  const n = this.userData.nah as { name: string; length: number } | undefined; if (!n) return;
  const c = NAH[n.name];
  if (!nahTpl[n.name]) { if (!nahLauf[n.name] && _nk.setFromMatrixPosition(this.matrixWorld).distanceTo(_pc.setFromMatrixPosition(camera.matrixWorld)) < c.laden) void nahLaden(n.name); return; }
  const gr = this.userData.glb as THREE.Object3D | null, teile = this.userData.nahTeile as THREE.Mesh[] | undefined; if (!gr || !teile || !this.levels[0].object.visible) return;
  const d = _nk.setFromMatrixPosition(this.matrixWorld).distanceTo(_pc.setFromMatrixPosition(camera.matrixWorld)); gr.worldToLocal(_pc);
  let offen = false, tp: Record<string, number> = {}; if (c.tor) for (let p: THREE.Object3D | null = this; p; p = p.parent) if (p.userData.doors) { tp = p.userData.doors.p || {}; offen = (tp[c.tor] ?? 0) > 0.02; break; }
  const s = sichtbar(c, _pc, d, offen, tp);
  for (const m of teile) m.visible = s.has(m.userData.bereich);
};
const _pc = new THREE.Vector3();
// ---------- Aufzug (Krake): Bühne „|lift“ und Schiebetüren „|lt<Deck><a|b>“ (Decks u unten, h Haupt, m Minen; Gelenke im Bild der GLB-Datei) ----------
const AUFZUG_TUER = [{ tag: 'ltua', s: [0, 0, 0.8] }, { tag: 'ltub', s: [0, 0, -0.8] }, { tag: 'ltha', s: [0.8, 0, 0] }, { tag: 'lthb', s: [-0.8, 0, 0] }, { tag: 'ltma', s: [0, 0, 0.8] }, { tag: 'ltmb', s: [0, 0, -0.8] }];
/** Bühne auf die Höhe dy (m gegen die gebaute Lage) und die Türen der drei Decks stellen (0 zu … 1 offen) */
export function setAufzug(root: THREE.Object3D, dy: number, tuer: number[]) {
  let rig = root.userData.aufzug as { d: DoorPart; pivot: THREE.Object3D }[] | undefined;
  if (!rig) rig = root.userData.aufzug = rigParts(root, [{ tag: 'lift', grp: 'lift', t0: 0, t1: 1 }, ...AUFZUG_TUER.map(t => ({ tag: t.tag, grp: 'lift', t0: 0, t1: 1 }))]);
  for (const { d, pivot } of rig!) {
    if (d.tag === 'lift') { pivot.position.y = dy; continue; }
    const t = AUFZUG_TUER.find(q => q.tag === d.tag)!, k = ease(tuer['uhm'.indexOf(d.tag[2])]); pivot.position.set(t.s[0] * k, 0, t.s[2] * k);
  }
}

// ---------- Bewegliche Teile: Fahrwerk, Heckrampe, Klappen, Leiter ----------
// Im Modell erkennbar am Materialnamen („… |rampe“ usw., Export asset-src/neu/kormoran/kor_export.py, milan/mil_export.py). Gelenke und Wege
// in den Koordinaten der GLB-Datei (dort haben die Meshes keine eigene Lage). Gemessen am Fortschritt der Gruppe von 0 bis 1: t0–t1 ist der
// Abschnitt, in dem sich das Teil bewegt. Klappen und Rampen: 0 zu … 1 offen (setDoors). Fahrwerk (Gruppe fw): 0 ausgefahren … 1 eingefahren
// (setGear). axis: Drehachse in der Datei (Standard x = quer). inv: gebaut offen, der Winkel schließt (wirkt bei 0). retract: gebaut
// ausgefahren, slide ist der Weg beim Einfahren. ax: schräge Drehachse als Einheitsvektor (Krake: Klappen an der schrägen Unterseite). boden: Gruppen, die sich nur bei ausgefahrenem Fahrwerk öffnen (Bordleiter).
// Modelle mit Fernmodell (LOD) bekommen je Fassung eigene Gelenke, sonst hingen die Teile des Fernmodells im Nahmodell.
interface DoorPart { tag: string; grp: string; t0: number; t1: number; hinge?: number[]; angle?: number; axis?: 'x' | 'y' | 'z'; inv?: boolean; slide?: number[]; under?: string; retract?: boolean; ax?: number[] }
// clips: Gruppen, deren Bewegung als Spur in der GLB-Datei liegt (Steinbeißer: die Bewegungen des Entwurfs, m_bau.mjs; Zeit 0 … 1 = Fortschritt der Gruppe).
// eigen: Gruppen, die nicht mit der Rampe laufen, sondern einzeln gestellt werden (setZiel). weg: Teile, die im Stand p der Gruppe nicht zu sehen sind.
interface DoorCfg { dur: Record<string, number>; parts: DoorPart[]; boden?: string[]; clips?: string[]; eigen?: string[]; weg?: [string, number, RegExp][] }
const DOORS: Record<string, DoorCfg> = {
  // Wisent (asset-src/neu/wisent/wis_rampe.py): Tor oben klappt 97° hoch, Rampe schwenkt von senkrecht bis zum Boden, drei Auszüge fahren nacheinander aus
  Wisent: {
    dur: { rampe: 6.0 },
    parts: [
      { tag: 'tor', grp: 'rampe', t0: 0.0, t1: 0.35, hinge: [0, 12.18, -40.06], angle: 1.69297 },
      { tag: 'rampe', grp: 'rampe', t0: 0.25, t1: 0.65, hinge: [0, 6.4, -40.06], angle: -2.23416 },
      { tag: 'rampe2', grp: 'rampe', t0: 0.6, t1: 0.75, slide: [0, 2.6, 0], under: 'rampe' },
      { tag: 'rampe3', grp: 'rampe', t0: 0.72, t1: 0.87, slide: [0, 2.6, 0], under: 'rampe2' },
      { tag: 'rampe4', grp: 'rampe', t0: 0.84, t1: 1.0, slide: [0, 2.6, 0], under: 'rampe3' },
    ],
  },
  Kormoran: {
    dur: { rampe: 4.2, leiter: 2.5 },
    parts: [
      { tag: 'rampe', grp: 'rampe', t0: 0.12, t1: 0.72, hinge: [0, 2.45, -21.65], angle: -1.9513 },      // von senkrecht auf 21,8° nach unten
      { tag: 'rampe2', grp: 'rampe', t0: 0.66, t1: 0.96, slide: [0, 3, 0], under: 'rampe' },            // Verlängerung fährt 3 m aus
      { tag: 'luke', grp: 'leiter', t0: 0, t1: 0.3, hinge: [0, 1.99, 11.55], angle: -1.7453 },          // Lukendeckel klappt 100° nach unten
      { tag: 'leiter', grp: 'leiter', t0: 0.27, t1: 0.93, slide: [0, 1.906, -0.411], retract: true },   // Leiter gleitet aus dem Schacht
    ],
  },
  // Kranich (asset-src/neu/kranich, kra-gelenke.json): Heckrampe schwenkt auf 28,5° nach unten, Verlängerung fährt aus; vier Beine mit Füßen,
  // vorn nach hinten in den Bug, hinten nach vorn in die Gondeln, je zwei Schachtklappen schließen zuletzt
  Kranich: {
    dur: { rampe: 3.8, fw: 3.6 },
    parts: [
      { tag: 'rampe', grp: 'rampe', t0: 0.1, t1: 0.72, hinge: [0, 2.35, -15.58], axis: 'x', angle: -2.06822 },
      { tag: 'rampe2', grp: 'rampe', t0: 0.66, t1: 0.96, slide: [0, 2.25, 0], under: 'rampe' },
      { tag: 'fwv_l', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [1.45, 2.6498, 11.25], axis: 'x', angle: 1.53589 },
      { tag: 'fwvk_l0', grp: 'fw', t0: 0.72, t1: 1, hinge: [1, 2.1581, 10.275], axis: 'z', angle: 1.53589 },
      { tag: 'fwvk_l1', grp: 'fw', t0: 0.72, t1: 1, hinge: [1.9, 2.6073, 10.275], axis: 'z', angle: -1.53589 },
      { tag: 'fwh_l', grp: 'fw', t0: 0, t1: 0.7, hinge: [6.15, 2.507, -6.9], axis: 'x', angle: -1.50098 },
      { tag: 'fwhk_l0', grp: 'fw', t0: 0.72, t1: 1, hinge: [6.59, 2.207, -5.625], axis: 'z', angle: -1.48353 },
      { tag: 'fwhk_l1', grp: 'fw', t0: 0.72, t1: 1, hinge: [5.71, 2.207, -5.625], axis: 'z', angle: 1.48353 },
      { tag: 'fwv_r', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [-1.45, 2.6498, 11.25], axis: 'x', angle: 1.53589 },
      { tag: 'fwvk_r0', grp: 'fw', t0: 0.72, t1: 1, hinge: [-1, 2.1581, 10.275], axis: 'z', angle: -1.53589 },
      { tag: 'fwvk_r1', grp: 'fw', t0: 0.72, t1: 1, hinge: [-1.9, 2.6073, 10.275], axis: 'z', angle: 1.53589 },
      { tag: 'fwh_r', grp: 'fw', t0: 0, t1: 0.7, hinge: [-6.15, 2.507, -6.9], axis: 'x', angle: -1.50098 },
      { tag: 'fwhk_r0', grp: 'fw', t0: 0.72, t1: 1, hinge: [-5.71, 2.207, -5.625], axis: 'z', angle: -1.48353 },
      { tag: 'fwhk_r1', grp: 'fw', t0: 0.72, t1: 1, hinge: [-6.59, 2.207, -5.625], axis: 'z', angle: 1.48353 },
    ],
  },
  // Möwe (asset-src/neu/moewe, moe-gelenke.json): „rampe“ öffnet Bug und Heck: Haube schwenkt um −92° nach oben, Bugrampe nach vorn unten
  // mit Verlängerung, Heckrampe aus der Schräge nach unten mit Verlängerung. „fw“: vier Beine klappen in die Kästen, die Füße gegenläufig
  // (verschachtelt unter dem Bein), Schachtklappen zuletzt; die Mantelrotoren schwenken im Flug nach vorn.
  Moewe: {
    dur: { rampe: 6.0, fw: 4.2 },
    parts: [
      { tag: 'bug', grp: 'rampe', t0: 0, t1: 0.45, hinge: [0, 8, 15], axis: 'x', angle: -1.606 },
      { tag: 'bugrampe', grp: 'rampe', t0: 0.35, t1: 0.8, hinge: [0, 2.4, 15.15], axis: 'x', angle: 2.247 },
      { tag: 'bugrampe2', grp: 'rampe', t0: 0.75, t1: 1, slide: [0, 3.425, -1.346], under: 'bugrampe' },
      { tag: 'rampe', grp: 'rampe', t0: 0.1, t1: 0.72, hinge: [0, 2.4, -14.25], axis: 'x', angle: -0.931 },
      { tag: 'rampe2', grp: 'rampe', t0: 0.67, t1: 0.96, slide: [0, 1.227, -1.554], under: 'rampe' },
      { tag: 'fwv_l', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [4.4, 3.5, 11], axis: 'x', angle: 1.571 },
      { tag: 'fpv_l', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [4.6, 0.62, 11], axis: 'x', angle: -1.571, under: 'fwv_l' },
      { tag: 'fwh_l', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [4.4, 3.5, -9.6], axis: 'x', angle: -1.571 },
      { tag: 'fph_l', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [4.6, 0.62, -9.6], axis: 'x', angle: 1.571, under: 'fwh_l' },
      { tag: 'fwvk_l0', grp: 'fw', t0: 0.72, t1: 1, hinge: [3.6, 2.85, 10.6], axis: 'z', angle: 1.536 },
      { tag: 'fwvk_l1', grp: 'fw', t0: 0.72, t1: 1, hinge: [5.25, 2.85, 10.6], axis: 'z', angle: -1.536 },
      { tag: 'fwhk_l0', grp: 'fw', t0: 0.72, t1: 1, hinge: [3.6, 2.85, -8.25], axis: 'z', angle: 1.536 },
      { tag: 'fwhk_l1', grp: 'fw', t0: 0.72, t1: 1, hinge: [5.25, 2.85, -8.25], axis: 'z', angle: -1.536 },
      { tag: 'fwv_r', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [-4.4, 3.5, 11], axis: 'x', angle: 1.571 },
      { tag: 'fpv_r', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [-4.6, 0.62, 11], axis: 'x', angle: -1.571, under: 'fwv_r' },
      { tag: 'fwh_r', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [-4.4, 3.5, -9.6], axis: 'x', angle: -1.571 },
      { tag: 'fph_r', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [-4.6, 0.62, -9.6], axis: 'x', angle: 1.571, under: 'fwh_r' },
      { tag: 'fwvk_r0', grp: 'fw', t0: 0.72, t1: 1, hinge: [-3.6, 2.85, 10.6], axis: 'z', angle: -1.536 },
      { tag: 'fwvk_r1', grp: 'fw', t0: 0.72, t1: 1, hinge: [-5.25, 2.85, 10.6], axis: 'z', angle: 1.536 },
      { tag: 'fwhk_r0', grp: 'fw', t0: 0.72, t1: 1, hinge: [-3.6, 2.85, -8.25], axis: 'z', angle: -1.536 },
      { tag: 'fwhk_r1', grp: 'fw', t0: 0.72, t1: 1, hinge: [-5.25, 2.85, -8.25], axis: 'z', angle: 1.536 },
      { tag: 'rot_l', grp: 'fw', t0: 0.1, t1: 0.9, hinge: [10.5, 9.95, 2.4], axis: 'x', angle: 1.571 },
      { tag: 'rot_r', grp: 'fw', t0: 0.1, t1: 0.9, hinge: [-10.5, 9.95, 2.4], axis: 'x', angle: 1.571 },
    ],
  },
  // Harpyie (asset-src/neu/harpyie, har-gelenke.json): Heckrampe aus der Schräge mit Verlängerung; „fw“: vier Beine klappen in die
  // Panzerwülste, Füße gegenläufig (verschachtelt), Schachtklappen zuletzt; die vier Triebwerksgondeln schwenken im Flug um 90° nach hinten.
  Harpyie: {
    dur: { rampe: 4.5, fw: 4.0 },
    parts: [
      { tag: 'gv_l', grp: 'fw', t0: 0.08, t1: 0.92, hinge: [7.7, 3.45, 7.4], axis: 'x', angle: 1.571 },
      { tag: 'gh_l', grp: 'fw', t0: 0.08, t1: 0.92, hinge: [8.6, 8.45, -8.8], axis: 'x', angle: 1.571 },
      { tag: 'gv_r', grp: 'fw', t0: 0.08, t1: 0.92, hinge: [-7.7, 3.45, 7.4], axis: 'x', angle: 1.571 },
      { tag: 'gh_r', grp: 'fw', t0: 0.08, t1: 0.92, hinge: [-8.6, 8.45, -8.8], axis: 'x', angle: 1.571 },
      { tag: 'fwv_l', grp: 'fw', t0: 0.05, t1: 0.7, hinge: [4.225, 2.45, 11.45], axis: 'x', angle: 1.571 },
      { tag: 'fpv_l', grp: 'fw', t0: 0.05, t1: 0.7, hinge: [4.225, 0.55, 11.45], axis: 'x', angle: -1.571, under: 'fwv_l' },
      { tag: 'fwh_l', grp: 'fw', t0: 0.05, t1: 0.7, hinge: [4.225, 2.45, -6.35], axis: 'x', angle: -1.571 },
      { tag: 'fph_l', grp: 'fw', t0: 0.05, t1: 0.7, hinge: [4.225, 0.55, -6.35], axis: 'x', angle: 1.571, under: 'fwh_l' },
      { tag: 'fwvk_l0', grp: 'fw', t0: 0.7, t1: 1, hinge: [3.5, 1.5, 10.2], axis: 'z', angle: -1.658 },
      { tag: 'fwvk_l1', grp: 'fw', t0: 0.7, t1: 1, hinge: [4.95, 1.5, 10.2], axis: 'z', angle: 1.658 },
      { tag: 'fwhk_l0', grp: 'fw', t0: 0.7, t1: 1, hinge: [3.5, 1.5, -5.1], axis: 'z', angle: -1.658 },
      { tag: 'fwhk_l1', grp: 'fw', t0: 0.7, t1: 1, hinge: [4.95, 1.5, -5.1], axis: 'z', angle: 1.658 },
      { tag: 'fwv_r', grp: 'fw', t0: 0.05, t1: 0.7, hinge: [-4.225, 2.45, 11.45], axis: 'x', angle: 1.571 },
      { tag: 'fpv_r', grp: 'fw', t0: 0.05, t1: 0.7, hinge: [-4.225, 0.55, 11.45], axis: 'x', angle: -1.571, under: 'fwv_r' },
      { tag: 'fwh_r', grp: 'fw', t0: 0.05, t1: 0.7, hinge: [-4.225, 2.45, -6.35], axis: 'x', angle: -1.571 },
      { tag: 'fph_r', grp: 'fw', t0: 0.05, t1: 0.7, hinge: [-4.225, 0.55, -6.35], axis: 'x', angle: 1.571, under: 'fwh_r' },
      { tag: 'fwvk_r0', grp: 'fw', t0: 0.7, t1: 1, hinge: [-3.5, 1.5, 10.2], axis: 'z', angle: 1.658 },
      { tag: 'fwvk_r1', grp: 'fw', t0: 0.7, t1: 1, hinge: [-4.95, 1.5, 10.2], axis: 'z', angle: -1.658 },
      { tag: 'fwhk_r0', grp: 'fw', t0: 0.7, t1: 1, hinge: [-3.5, 1.5, -5.1], axis: 'z', angle: 1.658 },
      { tag: 'fwhk_r1', grp: 'fw', t0: 0.7, t1: 1, hinge: [-4.95, 1.5, -5.1], axis: 'z', angle: -1.658 },
      { tag: 'rampe', grp: 'rampe', t0: 0.1, t1: 0.72, hinge: [0, 2, -14.306], axis: 'x', angle: -0.835 },
      { tag: 'rampe2', grp: 'rampe', t0: 0.67, t1: 0.96, slide: [0, 1.318, -2.101], under: 'rampe' },
    ],
  },
  // Vesper (asset-src/neu/vesper, vesper-spiel.json): Heckrampe schwenkt 21,8° nach unten; Bugbein klappt nach vorn in den Bugschacht,
  // beide Hauptbeine um eine gemeinsame Querachse nach hinten in ihre Schächte (keine Schachtklappen)
  Vesper: {
    dur: { rampe: 3.5, fw: 3.6 },
    parts: [
      { tag: 'rampe', grp: 'rampe', t0: 0, t1: 1, hinge: [0, 0, -10.2], axis: 'x', angle: -0.38048 },
      { tag: 'fwn', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [0, -0.8, 10.25], axis: 'x', angle: -1.48353 },
      { tag: 'fwh', grp: 'fw', t0: 0, t1: 0.7, hinge: [0, -0.35, -7], axis: 'x', angle: 1.51844 },
    ],
  },
  // Neuntöter (asset-src/neu/neuntoeter, neuntoeter-spiel.json): Heckklappe hoch, zweiteilige Rampe hinunter, Verlängerung klappt um 180° aus. Fahrwerk:
  // Beine und Füße (fw?, fp?) falten sich um Querachsen, danach schließen die Schachtklappen (fw?k_…); die Außenflügel (flg_…) klappen mit dem Fahrwerk
  Neuntoeter: {
    dur: { rampe: 4.5, fw: 4.0 },
    parts: [
      { tag: 'fwn', grp: 'fw', t0: 0, t1: 0.6, hinge: [0, -0.46, 7.42], axis: 'x', angle: 1.6057 },
      { tag: 'fpn', grp: 'fw', t0: 0, t1: 0.6, hinge: [0, -1.79, 7.42], axis: 'x', angle: -1.53589, under: 'fwn' },
      { tag: 'fwnk_l', grp: 'fw', t0: 0.68, t1: 1, hinge: [0.42, -0.9015, 6.45], axis: 'z', angle: -1.67552 },
      { tag: 'fwnk_r', grp: 'fw', t0: 0.68, t1: 1, hinge: [-0.42, -0.9015, 6.45], axis: 'z', angle: 1.67552 },
      { tag: 'fwh', grp: 'fw', t0: 0.05, t1: 0.66, hinge: [0, -0.44, -0.86], axis: 'x', angle: 1.6057 },
      { tag: 'fph', grp: 'fw', t0: 0.05, t1: 0.66, hinge: [0, -1.79, -0.86], axis: 'x', angle: -1.53589, under: 'fwh' },
      { tag: 'fwhk_la', grp: 'fw', t0: 0.68, t1: 1, hinge: [1.2, -0.7779, -1.95], axis: 'z', angle: -1.36136 },
      { tag: 'fwhk_li', grp: 'fw', t0: 0.68, t1: 1, hinge: [0.42, -0.96, -1.95], axis: 'z', angle: 1.64061 },
      { tag: 'fwhk_ra', grp: 'fw', t0: 0.68, t1: 1, hinge: [-1.2, -0.7779, -1.95], axis: 'z', angle: 1.36136 },
      { tag: 'fwhk_ri', grp: 'fw', t0: 0.68, t1: 1, hinge: [-0.42, -0.96, -1.95], axis: 'z', angle: -1.64061 },
      { tag: 'flg_l', grp: 'fw', t0: 0.1, t1: 1, hinge: [6.05, 3.55, -1.62], axis: 'y', angle: -1.32645 },
      { tag: 'flg_r', grp: 'fw', t0: 0.1, t1: 1, hinge: [-6.05, 3.55, -1.62], axis: 'y', angle: 1.32645 },
      { tag: 'heck', grp: 'rampe', t0: 0, t1: 0.38, hinge: [0, 2.36, -8.9], axis: 'x', angle: 1.71042 },
      { tag: 'rampe', grp: 'rampe', t0: 0.18, t1: 0.72, hinge: [0, -0.1, -7.1], axis: 'x', angle: -1.08528 },
      { tag: 'rampe2', grp: 'rampe', t0: 0.6, t1: 1, hinge: [0, 1.0907, -8.7329], axis: 'x', angle: 3.14159, under: 'rampe' },
    ],
  },
  // Krake (expedition-tern/krake, krake-gelenke.json): zwei Bauchklappen schwenken auf, dann senkt sich ein Stück Laderaumboden als Rampe (20°) und
  // der Auszug gleitet bis zum Boden; „fw“: Bugbein und vier Hauptbeine klappen nach hinten, danach schließen die Schachtklappen, und die beiden
  // Minenwerfer (gelandet angelegt) richten sich samt Hydraulikzylindern auf
  Krake: {
    dur: { rampe: 6.5, fw: 4.5 },
    parts: [
      { tag: 'rampe', grp: 'rampe', t0: 0.26, t1: 0.74, hinge: [0, -4.62, -1.8], angle: -0.34907 },
      { tag: 'rampe2', grp: 'rampe', t0: 0.7, t1: 1, slide: [0, 0, -5.5], under: 'rampe' },
      { tag: 'klappe0', grp: 'rampe', t0: 0, t1: 0.3, hinge: [4.1, -6.0962, -1.6], ax: [0, 0.0582, 0.9983], angle: -1.67552 },
      { tag: 'klappe1', grp: 'rampe', t0: 0, t1: 0.3, hinge: [8.5, -5.6058, -1.6], ax: [0, 0.0497, 0.9988], angle: 1.67552 },
      { tag: 'rzg', grp: 'rampe', t0: 0.26, t1: 0.74, hinge: [0, -5.35, -10.6], angle: 0.52359 },
      { tag: 'rzs', grp: 'rampe', t0: 0.26, t1: 0.74, hinge: [0, -4.86, -7.4], angle: 0.87265, under: 'rampe' },
      { tag: 'arm1', grp: 'fw', t0: 0.3, t1: 1, hinge: [0, 7, 2.1], angle: 0.33161 },
      { tag: 'm1ag', grp: 'fw', t0: 0.3, t1: 1, hinge: [0, 3.4, -2.5], angle: 0.26139 },
      { tag: 'm1as', grp: 'fw', t0: 0.3, t1: 1, hinge: [0, 6.4586, -4.6939], angle: -0.07022, under: 'arm1' },
      { tag: 'm1bg', grp: 'fw', t0: 0.3, t1: 1, hinge: [0, 3.4, -6.5], angle: 0.48951 },
      { tag: 'm1bs', grp: 'fw', t0: 0.3, t1: 1, hinge: [0, 6.3017, -10.9856], angle: 0.15789, under: 'arm1' },
      { tag: 'arm2', grp: 'fw', t0: 0.3, t1: 1, hinge: [0, -5.5, 3.1], angle: -0.3002 },
      { tag: 'm2ag', grp: 'fw', t0: 0.3, t1: 1, hinge: [0, -5.6, -6], angle: -0.90158 },
      { tag: 'm2as', grp: 'fw', t0: 0.3, t1: 1, hinge: [0, -5.022, -9.9419], angle: -0.60138, under: 'arm2' },
      { tag: 'fwn', grp: 'fw', t0: 0, t1: 0.68, hinge: [0, -2.76, 35], angle: 1.5708 },
      { tag: 'fwra', grp: 'fw', t0: 0, t1: 0.68, hinge: [-11.95, -4.12, -12.75], angle: 1.5708 },
      { tag: 'fwrb', grp: 'fw', t0: 0, t1: 0.68, hinge: [-14.85, -4, -12.75], angle: 1.5708 },
      { tag: 'fwla', grp: 'fw', t0: 0, t1: 0.68, hinge: [11.95, -4.12, -12.75], angle: 1.5708 },
      { tag: 'fwlb', grp: 'fw', t0: 0, t1: 0.68, hinge: [14.85, -4, -12.75], angle: 1.5708 },
      { tag: 'gk0', grp: 'fw', t0: 0.7, t1: 0.98, hinge: [-2.66, -3.3016, 35.75], ax: [0, 0.0865, 0.9963], angle: -1.64061, inv: true },
      { tag: 'gk1', grp: 'fw', t0: 0.7, t1: 0.98, hinge: [2.66, -3.3016, 35.75], ax: [0, 0.0865, 0.9963], angle: 1.64061, inv: true },
      { tag: 'gk2', grp: 'fw', t0: 0.7, t1: 0.98, hinge: [-10.45, -6.0735, -12.3], ax: [0, -0.0357, 0.9994], angle: 1.64061, inv: true },
      { tag: 'gk3', grp: 'fw', t0: 0.7, t1: 0.98, hinge: [-16.35, -5.1885, -12.2725], ax: [0.0001, -0.0446, 0.999], angle: -1.64061, inv: true },
      { tag: 'gk4', grp: 'fw', t0: 0.7, t1: 0.98, hinge: [10.45, -6.0735, -12.3], ax: [0, -0.0357, 0.9994], angle: -1.64061, inv: true },
      { tag: 'gk5', grp: 'fw', t0: 0.7, t1: 0.98, hinge: [16.35, -5.1885, -12.2725], ax: [-0.0001, -0.0446, 0.999], angle: 1.64061, inv: true },
    ],
  },
  // Steinbeißer (Entwurf und Modell des Nutzers, expedition-tern/miner): alle Bewegungen stammen aus der Datei. rampe = Hecktreppe samt Hecktür,
  // lift = Bodenlift mit Klappen, d1 bis d3 und nass = Schiebetüren, arm = Bergbauarm unter dem Bug, fw = vier Beine mit Klappen und die Kühler oben
  Steinbeisser: {
    dur: { rampe: 4.6, fw: 4.2, lift: 4.2, d1: 0.5, d2: 0.5, d3: 0.5, nass: 0.7, arm: 2.2 }, parts: [],
    clips: ['fw', 'rampe', 'lift', 'd1', 'd2', 'd3', 'nass', 'arm'], eigen: ['lift', 'd1', 'd2', 'd3', 'nass', 'arm'],
    weg: [['fw', 1, /^PIV_(Bein|Fuss|Strebe[AB])_/], ['rampe', 0, /^PIV_(Stufe|Pfosten|Handlauf)\d/]],
  },
  // Dohle (asset-src/neu/dohle, doh-gelenke.json): Heckrampe bis zum Boden, Tür mit Treppe (nur bei ausgefahrenem Fahrwerk), Fahrwerk
  Dohle: {
    dur: { rampe: 3.5, tuer: 2.4, fw: 3.6 }, boden: ['tuer'],
    parts: [
      { tag: 'rampe', grp: 'rampe', t0: 0, t1: 1, hinge: [0, 1.5, -6.46], axis: 'x', angle: -2.22344 },
      { tag: 'tuer', grp: 'tuer', t0: 0, t1: 1, hinge: [1.6538, 1.62, 1.1], axis: 'z', angle: -2.44346 },
      { tag: 'fwn', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [0, 2.08, 6.55], axis: 'x', angle: 1.6057 },             // Bugbein fährt nach hinten ein
      { tag: 'fwnk_l', grp: 'fw', t0: 0.72, t1: 1, hinge: [0.3, 1.5795, 5.625], axis: 'z', angle: -1.53589 },
      { tag: 'fwnk_r', grp: 'fw', t0: 0.72, t1: 1, hinge: [-0.3, 1.5795, 5.625], axis: 'z', angle: 1.53589 },
      { tag: 'fwh_l', grp: 'fw', t0: 0, t1: 0.7, hinge: [2.05, 2.2, -2.05], axis: 'x', angle: 1.53589 },          // Hauptbeine fahren nach hinten in die Wülste
      { tag: 'fwh_r', grp: 'fw', t0: 0, t1: 0.7, hinge: [-2.05, 2.2, -2.05], axis: 'x', angle: 1.53589 },
      { tag: 'fwhk_la', grp: 'fw', t0: 0.72, t1: 1, hinge: [2.35, 1.2376, -3.1], axis: 'z', angle: -1.53589 },
      { tag: 'fwhk_li', grp: 'fw', t0: 0.72, t1: 1, hinge: [1.75, 1.2376, -3.1], axis: 'z', angle: 1.53589 },
      { tag: 'fwhk_ra', grp: 'fw', t0: 0.72, t1: 1, hinge: [-1.75, 1.2376, -3.1], axis: 'z', angle: -1.53589 },
      { tag: 'fwhk_ri', grp: 'fw', t0: 0.72, t1: 1, hinge: [-2.35, 1.2376, -3.1], axis: 'z', angle: 1.53589 },
    ],
  },
  // Milan (asset-src/neu/milan, mil-gelenke.json): Heckklappe des Frachtfachs, Bordleiter mit Klappe, einziehbares Fahrwerk
  // Mauersegler (asset-src/neu/mauersegler, ms-gelenke.json): Beine in den Hüllen unter den Gondeln, Bugbein, Leiter unter dem linken Flügel
  Mauersegler: {
    dur: { leiter: 2.0, fw: 3.4, rkl: 0.32, rkr: 0.32, rohr_l: 0.02, rohr_r: 0.02 }, boden: ['leiter'], eigen: ['rkl', 'rkr', 'rohr_l', 'rohr_r'],      // Waffen stellt game/segler.ts
    parts: [
      { tag: 'rohr_l', grp: 'rohr_l', t0: 0, t1: 1, slide: [0, 0, -0.17] }, { tag: 'rohr_r', grp: 'rohr_r', t0: 0, t1: 1, slide: [0, 0, -0.17] },      // Rücklauf der Kanonen
      { tag: 'rkl_a', grp: 'rkl', t0: 0, t1: 1, hinge: [5.305, 0.95, 2.42], axis: 'y', angle: 1.95 }, { tag: 'rkl_i', grp: 'rkl', t0: 0, t1: 1, hinge: [4.935, 0.95, 2.42], axis: 'y', angle: -1.95 },      // Hüllnasen vor den Raketen
      { tag: 'rkr_a', grp: 'rkr', t0: 0, t1: 1, hinge: [-5.305, 0.95, 2.42], axis: 'y', angle: -1.95 }, { tag: 'rkr_i', grp: 'rkr', t0: 0, t1: 1, hinge: [-4.935, 0.95, 2.42], axis: 'y', angle: 1.95 },
      { tag: 'fk_l1', grp: 'fk', t0: 0, t1: 1, hinge: [5.206, 0.912, 2.42] }, { tag: 'fk_l2', grp: 'fk', t0: 0, t1: 1, hinge: [5.034, 0.912, 2.42] },      // Raketen in den Rohren
      { tag: 'fk_r1', grp: 'fk', t0: 0, t1: 1, hinge: [-5.206, 0.912, 2.42] }, { tag: 'fk_r2', grp: 'fk', t0: 0, t1: 1, hinge: [-5.034, 0.912, 2.42] },
      { tag: 'bkla', grp: 'fw', t0: 0.74, t1: 1, hinge: [5.255, 0.7279, 0.85], axis: 'z', angle: -1.67552 },      // Beinklappen schließen zuletzt
      { tag: 'bkli', grp: 'fw', t0: 0.74, t1: 1, hinge: [4.985, 0.7279, 0.85], axis: 'z', angle: 1.67552 },
      { tag: 'bkra', grp: 'fw', t0: 0.74, t1: 1, hinge: [-4.985, 0.7279, 0.85], axis: 'z', angle: -1.67552 },
      { tag: 'bkri', grp: 'fw', t0: 0.74, t1: 1, hinge: [-5.255, 0.7279, 0.85], axis: 'z', angle: 1.67552 },
      { tag: 'bein_l', grp: 'fw', t0: 0, t1: 0.72, hinge: [5.12, 0.99, 1.34], axis: 'x', angle: 1.58825 },         // Beine klappen nach hinten
      { tag: 'bein_r', grp: 'fw', t0: 0, t1: 0.72, hinge: [-5.12, 0.99, 1.34], axis: 'x', angle: 1.58825 },
      { tag: 'fwn', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [0, 1.84, 3.38], axis: 'x', angle: 1.62316 },
      { tag: 'fwnk_l', grp: 'fw', t0: 0.74, t1: 1, hinge: [0.2, 1.4153, 2.535], axis: 'z', angle: -1.53589 },
      { tag: 'fwnk_r', grp: 'fw', t0: 0.74, t1: 1, hinge: [-0.2, 1.4153, 2.535], axis: 'z', angle: 1.53589 },
      { tag: 'leiter', grp: 'leiter', t0: 0, t1: 1, hinge: [1.38, 2.1753, -2.5], axis: 'x', angle: -1.77892, inv: true },
    ],
  },
  Milan: {
    dur: { fracht: 1.6, leiter: 2.2, fw: 3.2 }, boden: ['leiter'],
    parts: [
      { tag: 'fracht', grp: 'fracht', t0: 0, t1: 1, hinge: [0, 3.695, -7.014], axis: 'x', angle: 1.74533 },
      { tag: 'luke', grp: 'leiter', t0: 0, t1: 0.3, hinge: [0.9308, 1.98, 2.95], axis: 'z', angle: -1.74533, inv: true },
      { tag: 'leiter', grp: 'leiter', t0: 0.25, t1: 0.95, slide: [-0.4392, 1.6327, 0], retract: true },
      { tag: 'fwn', grp: 'fw', t0: 0.05, t1: 0.72, hinge: [0, 1.92, 5], axis: 'x', angle: 1.62316 },             // Bugrad fährt nach hinten ein
      { tag: 'fwnk_l', grp: 'fw', t0: 0.72, t1: 1, hinge: [0.235, 1.6889, 4.07], axis: 'z', angle: -1.53589 },   // Bugradklappen schließen zuletzt
      { tag: 'fwnk_r', grp: 'fw', t0: 0.72, t1: 1, hinge: [-0.235, 1.6889, 4.07], axis: 'z', angle: 1.53589 },
      { tag: 'fwh_l', grp: 'fw', t0: 0, t1: 0.7, hinge: [1.355, 1.98, -2.25], axis: 'x', angle: -1.53589 },       // Haupträder fahren nach vorn ein
      { tag: 'fwh_r', grp: 'fw', t0: 0, t1: 0.7, hinge: [-1.355, 1.98, -2.25], axis: 'x', angle: -1.53589 },
      { tag: 'fwhk_l', grp: 'fw', t0: 0.72, t1: 1, hinge: [1.57, 1.8336, -0.53], axis: 'z', angle: -1.53589 },
      { tag: 'fwhk_r', grp: 'fw', t0: 0.72, t1: 1, hinge: [-1.57, 1.8336, -0.53], axis: 'z', angle: 1.53589 },
    ],
  },
};
interface Spur { g: string; n: THREE.Object3D; pf: 'position' | 'quaternion' | 'scale'; itp: any }
interface DoorRig { cfg: DoorCfg; p: Record<string, number>; init: boolean; parts: { d: DoorPart; pivot: THREE.Object3D }[]; spuren?: Spur[]; lp?: Record<string, number> }
// ---------- Bewegungen aus der Datei (Steinbeißer) ----------
const CLIPS: Record<string, { fern?: THREE.AnimationClip[]; nah?: THREE.AnimationClip[] }> = {};
function clipsMerken(name: string, art: 'fern' | 'nah', a: THREE.AnimationClip[]) { (CLIPS[name] = CLIPS[name] || {})[art] = a; }
function spurenVon(root: THREE.Object3D, gruppen: string[], name = modelOf(root)): Spur[] {
  const c = CLIPS[name], out: Spur[] = []; if (!c) return out;
  root.traverse(gr => {
    if (!gr.userData.glbRoot) return; const clips = gr.userData.nahGlb ? c.nah : c.fern; if (!clips) return;
    const by = new Map<string, THREE.Object3D>(); gr.traverse(o => { if (o.name && !by.has(o.name)) by.set(o.name, o); });
    for (const cl of clips) if (gruppen.includes(cl.name)) for (const t of cl.tracks) { const i = t.name.lastIndexOf('.'), n = by.get(t.name.slice(0, i)); if (n) out.push({ g: cl.name, n, pf: t.name.slice(i + 1) as Spur['pf'], itp: (t as any).createInterpolant() }); }
  });
  return out;
}
/** einzeln gestellte Gruppe (Lift, Tür, Bergbauarm): Ziel 0 … 1; fährt mit setDoors im Takt des Spiels dorthin */
export function setZiel(root: THREE.Object3D, grp: string, z: number) { (root.userData.ziele = root.userData.ziele || {})[grp] = z; }
/** Höhe eines Gelenks im Nahmodell gegen die Datei (Bühne des Bodenlifts), null = Nahmodell nicht da */
export function gelenkHoehe(root: THREE.Object3D, name: string): number | null { const rig = root.userData.doors as DoorRig | null | undefined, q = rig?.spuren?.find(x => x.n.name === name && x.pf === 'position'); return q ? q.n.position.y : null; }
function drehSammeln(lod: THREE.Object3D, root: THREE.Object3D) { for (const [k, re] of [['dreh', /^PIV_(Rotor|Walze)_/], ['gondeln', /^PIV_Triebwerk_/]] as const) { const l = (lod.userData[k] = lod.userData[k] || []) as THREE.Object3D[]; root.traverse(o => { if (re.test(o.name) && !l.includes(o)) l.push(o); }); } }
/** Triebwerksrotoren und Erzwalzen drehen (Steinbeißer), Drehzahlen in rad/s */
export function setDrehteile(root: THREE.Object3D, rotor: number, walze: number, dt: number) {
  let lod = root.userData.drehLod as THREE.Object3D | undefined; if (!lod?.userData.dreh) { lod = undefined; root.traverse(o => { if (!lod && o.userData.dreh) lod = o; }); if (!lod) return; root.userData.drehLod = lod; }
  for (const n of lod.userData.dreh as THREE.Object3D[]) { if (n.name.startsWith('PIV_Rotor')) { if (rotor) n.rotateX((n.name.endsWith('P') ? 1 : -1) * rotor * dt); } else if (walze) n.rotateZ((n.name.endsWith('L') ? 1 : -1) * walze * dt); }
}
const ease = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const modelOf = (root: THREE.Object3D) => { let name = ''; root.traverse(o => { if (!name && o.userData.model) name = o.userData.model; }); return name; };
const glbRootOf = (o: THREE.Object3D) => { let p = o.parent; while (p && !p.userData.glbRoot) p = p.parent; return p; };
// Gelenke anlegen: die getaggten Netze jeder Fassung (Nah- und Fernmodell) an eigene Gelenke hängen (weltlagetreu, attach: die komprimierten
// Netze hängen an eigenen Knoten mit Verschiebung und Maßstab der Quantisierung)
function rigParts(root: THREE.Object3D, parts: DoorPart[]) {
  const by = new Map<THREE.Object3D, Record<string, THREE.Mesh[]>>();
  root.traverse((o: any) => {
    if (!o.isMesh) return; const m = /\|(\w+)$/.exec(o.material?.name || ''); if (!m) return;
    const gr = glbRootOf(o); if (!gr) return; let rec = by.get(gr); if (!rec) by.set(gr, (rec = {}));
    (rec[m[1]] = rec[m[1]] || []).push(o);
  });
  root.updateMatrixWorld(true);
  const out: { d: DoorPart; pivot: THREE.Object3D }[] = [];
  for (const [gr, meshes] of by) {
    const pivots: Record<string, THREE.Object3D> = {};
    for (const d of parts) {
      const list = meshes[d.tag]; if (!list?.length) continue;
      const base = d.under ? pivots[d.under] : null, pivot = new THREE.Object3D(); pivot.name = 'Gelenk ' + d.tag;
      if (base) {      // unter einem Gelenk: Verschiebung im Rahmen des Elterngelenks; ein eigenes Drehgelenk (Fuß am Bein) sitzt um den Abstand der Achsen versetzt
        base.add(pivot); const bh = parts.find(p => p.tag === d.under)?.hinge;
        if (d.hinge && bh) pivot.position.set(d.hinge[0] - bh[0], d.hinge[1] - bh[1], d.hinge[2] - bh[2]);
      } else { gr.add(pivot); pivot.position.set(...((d.hinge || [0, 0, 0]) as [number, number, number])); }
      pivot.updateMatrixWorld(true);
      for (const m of list) pivot.attach(m);
      pivots[d.tag] = pivot; out.push({ d, pivot });
    }
  }
  return out;
}
function rigDoors(root: THREE.Object3D, fw = false): DoorRig | null {
  const cfg = DOORS[modelOf(root)]; if (!cfg) return null;
  if (cfg.clips) { const gs = cfg.clips.filter(g => (g === 'fw') === fw); if (fw) fahrwerkTiefe(root); return { cfg, p: {}, init: false, parts: [], spuren: spurenVon(root, gs), lp: {} }; }
  const parts = cfg.parts.filter(d => (d.grp === 'fw') === fw); if (!parts.length) return null;
  if (fw) fahrwerkTiefe(root);      // Landehöhe messen, solange das Fahrwerk noch in der gebauten Lage hängt
  return { cfg, p: {}, init: false, parts: rigParts(root, parts) };
}
function stellen(rig: DoorRig, target: (grp: string) => number, dt: number) {
  const step = rig.init ? Math.min(0.1, dt) : 1e9; rig.init = true;
  for (const g of Object.keys(rig.cfg.dur)) {
    const cur = rig.p[g] ?? target(g), want = target(g), d = step / rig.cfg.dur[g];
    rig.p[g] = want > cur ? Math.min(want, cur + d) : Math.max(want, cur - d);
  }
  posieren(rig);
}
const _ax = new THREE.Vector3();
function posieren(rig: DoorRig) {
  if (rig.spuren) {
    const lp = rig.lp!, neu = new Set<string>(); for (const g of rig.cfg.clips!) { const p = rig.p[g]; if (p !== undefined && p !== lp[g]) { neu.add(g); lp[g] = p; } }
    if (neu.size) for (const q of rig.spuren) if (neu.has(q.g)) { const v = q.itp.evaluate(rig.p[q.g]); if (q.pf === 'quaternion') q.n.quaternion.set(v[0], v[1], v[2], v[3]).normalize(); else q.n[q.pf].set(v[0], v[1], v[2]); const w = rig.cfg.weg?.find(w => w[0] === q.g && w[2].test(q.n.name)); if (w) q.n.visible = rig.p[q.g] !== w[1]; }
  }
  for (const { d, pivot } of rig.parts) {
    const k = ease(((rig.p[d.grp] ?? 0) - d.t0) / (d.t1 - d.t0));
    if (d.angle !== undefined) { const a = d.angle * (d.inv ? 1 - k : k); if (d.ax) pivot.quaternion.setFromAxisAngle(_ax.set(d.ax[0], d.ax[1], d.ax[2]), a); else { pivot.rotation.set(0, 0, 0); pivot.rotation[d.axis || 'x'] = a; } }
    if (d.slide) {
      const f = d.retract ? 1 - k : k; pivot.position.set(d.slide[0] * f, d.slide[1] * f, d.slide[2] * f);      // unter einem Gelenk: im Rahmen des Gelenks
      if (d.retract) pivot.visible = (rig.p[d.grp] ?? 0) > d.t0;      // eingezogene Leiter steckt im Schacht hinter dem Deckel
    }
  }
}
/** Für Messungen (Standhöhe im Hangar, interior.ts measure): das Modell kurz in die Standlage bringen (Fahrwerk aus, Rampen, Luken und Leiter zu),
 *  fn ausführen und den alten Zustand wiederherstellen. Ohne das hing die Standhöhe davon ab, was beim Messen gerade ausgefahren war:
 *  Fahrwerk noch eingezogen → Schiff zu tief (Räder im Boden), Rampe offen → zu hoch (seit 2026-12-01). */
export function inStandlage<T>(root: THREE.Object3D, fn: () => T): T {
  const rigs: DoorRig[] = [];
  for (const k of ['gearRig', 'doors'] as const) { let r = root.userData[k] as DoorRig | null | undefined; if (r === undefined) r = root.userData[k] = rigDoors(root, k === 'gearRig'); if (r) rigs.push(r); }
  const alt = rigs.map(r => r.p);
  for (const r of rigs) { r.p = {}; for (const gr of Object.keys(r.cfg.dur)) r.p[gr] = 0; posieren(r); }
  root.updateMatrixWorld(true);
  const out = fn();
  rigs.forEach((r, i) => { r.p = alt[i]; posieren(r); });
  root.updateMatrixWorld(true);
  return out;
}
// Fahrwerk: im Flug eingezogen, am Boden ausgefahren. Modelle mit Fahrwerksgelenken (Milan) fahren es aus und ein (dt = Spielzeit des Bildes,
// beim ersten Aufruf sofort im Zielzustand); ältere Modelle blenden die Netze mit dem Material „gear“ nur ein und aus.
export function setGear(root: THREE.Object3D, down: boolean, dt = 0) {
  root.userData.zGear = down;      // gewünschter Zustand (Mehrspieler: net.ts schickt ihn mit)
  let rig = root.userData.gearRig as DoorRig | null | undefined;
  if (rig === undefined) rig = root.userData.gearRig = rigDoors(root, true);
  if (rig) { stellen(rig, g => (g === 'fw' ? (down ? 0 : 1) : (rig!.p[g] ?? 0)), dt); return; }
  let list = root.userData.gear as THREE.Object3D[] | undefined;
  if (!list) { list = []; root.traverse((o: any) => { if (o.isMesh && o.material?.name === 'gear') list!.push(o); }); root.userData.gear = list; }
  for (const o of list) o.visible = down;
}
/** Fahrwerk ganz ausgefahren? (Modelle ohne Gelenke: sobald es gewünscht ist) */
export function gearDown(root: THREE.Object3D) { const rig = root.userData.gearRig as DoorRig | null | undefined; return rig ? (rig.p.fw ?? 1) < 0.02 : !!root.userData.zGear; }
/** Modell mit eigener Bordleiter (dann hängt das Spiel keine an die Kanzel, ausstieg.ts) */
export const eigeneLeiter = (root: THREE.Object3D) => !!DOORS[modelOf(root)]?.boden?.includes('leiter');
// Stand einer Gruppe (0 zu … 1 offen), z. B. ob die Rampe ganz offen ist
export function doorProgress(root: THREE.Object3D, grp: string) { const rig = root.userData.doors as DoorRig | null | undefined; return rig ? rig.p[grp] ?? 0 : 0; }
// Heckrampe zum Betreten ohne Taste (Schiffskoordinaten wie die Laufkarte: Nase −Z): Türebene, Fuß der offenen Rampe, halbe Breite.
// RAMP.want schaltet der Rampenschalter (innen am Laderaum, außen am Rampenfuß); im Hangar öffnet die Rampe, solange want gilt.
// Heckrampen, über die man zu Fuß hinein- und hinausgeht (Hangar und gelandet auf Planeten, interior.ts rampTransit): door Innenkante, foot Rampenspitze (z, Schiffskoordinaten), hw halbe Breite
// x: Mitte der Rampe quer (Krake: im Backbord-Laderaum). boden: geschlossen ist die Rampe ein Stück Laderaumboden, auf dem man läuft
export interface RampeEintritt { door: number; foot: number; hw: number; x?: number; boden?: boolean }
export const RAMP_ENTRY: Record<string, RampeEintritt> = { Wisent: { door: 41.39, foot: 49.9, hw: 3.7 }, Kormoran: { door: 21.4, foot: 27.6, hw: 2.1 }, Kranich: { door: 15.37, foot: 19.96, hw: 1.5 }, Moewe: { door: 11.839, foot: 20.5, hw: 2.85 }, Harpyie: { door: 13.397, foot: 20.4, hw: 2.15 }, Vesper: { door: 11.122, foot: 17.27, hw: 1.63 }, Neuntoeter: { door: 7.495, foot: 10.977, hw: 1 }, Krake: { door: 1.3, foot: 15.665, hw: 1.75, x: -6.3, boden: true }, Steinbeisser: { door: 9.16, foot: 13.92, hw: 0.8 } };
// Bugrampen (seit 2026-11-26, Möwe): zweite begehbare Rampe nach vorn. door (Scharnier) und foot (Spitze) liegen bei −Z, foot < door.
// Die Möwe öffnet Haube, Bugrampe und Heckrampe zusammen (Gruppe „rampe“); hinein und hinaus geht es über beide.
export const RAMP_BUG: Record<string, RampeEintritt> = { Moewe: { door: -17.56, foot: -25.1, hw: 2.8 } };
/** alle begehbaren Rampen eines Modells; s: Richtung nach außen (+1 Heck, −1 Bug). Prüfungen rechnen mit s·z (wächst nach außen). */
const _rampen = new Map<string, (RampeEintritt & { s: 1 | -1 })[]>();
export function rampenVon(model: string) {
  let r = _rampen.get(model);
  if (!r) { r = []; if (RAMP_ENTRY[model]) r.push({ ...RAMP_ENTRY[model], s: 1 }); if (RAMP_BUG[model]) r.push({ ...RAMP_BUG[model], s: -1 }); _rampen.set(model, r); }
  return r;
}      // Dohle: kein begehbarer Innenraum (hasInterior ab 30 m)
export const RAMP = { want: true };
// Öffnen oder schließen (jedes Bild aufrufen, dt = Spielzeit des Bildes): beim ersten Aufruf sofort im Zielzustand, danach mit der Dauer aus DOORS.
// Gruppen in boden (Bordleiter) öffnen nur bei ausgefahrenem Fahrwerk.
export function setDoors(root: THREE.Object3D, open: boolean, dt = 0) {
  root.userData.zDoors = open;
  let rig = root.userData.doors as DoorRig | null | undefined;
  if (rig === undefined) rig = root.userData.doors = rigDoors(root);
  if (!rig) return;
  const boden = rig.cfg.boden || [], unten = gearDown(root);
  const eig = rig.cfg.eigen, zl = root.userData.ziele as Record<string, number> | undefined;
  stellen(rig, g => (g === 'fw' ? 0 : eig?.includes(g) ? zl?.[g] ?? 0 : open && (!boden.includes(g) || unten) ? 1 : 0), dt);
}

// Koordinatensystem eines Modells im Spiel (für Innenmodelle, die deckungsgleich zum Außenmodell sitzen sollen):
// Modell um 180° gedreht, um innerPos verschoben, mit s × Länge skaliert
// ---------- Rückenturm (seit 2026-11-26, Harpyie) ----------
// Zwei Gelenke aus den Kennungen „|turm“ (dreht um die Hochachse) und „|rohr“ (Rohrwiege, darunter, dreht um die Querachse). Gelenkpunkte in
// den Koordinaten der GLB-Datei (har-gelenke.json turm.achse und turm.wiege). Richten: src/game/turm.ts.
const TURM: Record<string, { achse: number[]; wiege: number[] }> = { Harpyie: { achse: [0, 6.84, 3], wiege: [0, 7.26, 3.95] } };
export const hatTurm = (model: string) => !!TURM[model];
/** Turm stellen: gier nach Backbord positiv, hoehe nach oben positiv (Bogenmaß) */
export function setTurm(root: THREE.Object3D, gier: number, hoehe: number) {
  let rig = root.userData.turmRig as { d: DoorPart; pivot: THREE.Object3D }[] | null | undefined;
  if (rig === undefined) {
    const c = TURM[modelOf(root)];
    rig = root.userData.turmRig = c ? rigParts(root, [{ tag: 'turm', grp: 'turm', t0: 0, t1: 1, hinge: c.achse }, { tag: 'rohr', grp: 'turm', t0: 0, t1: 1, hinge: c.wiege, under: 'turm' }]) : null;
  }
  if (!rig) return;
  for (const { d, pivot } of rig) { if (d.tag === 'turm') pivot.rotation.y = gier; else pivot.rotation.x = -hoehe; }
}
export const modelFrame = (name: string) => TPL[name]?.frame || null;

// ---------- Kanzel (seit 2026-11-25, Konzept docs/konzept-schiffe-fracht.md, Schritt 2) ----------
// Jäger und Elster steigen über die Kanzel aus. Die Modelle haben dafür kein eigenes bewegliches Teil, aber das Kanzelglas ist ein eigenes
// Material: Diese Netze hängen an einem Gelenk an der hinteren Oberkante des Glases und klappen vorn hoch. Venom: das ganze Glas ist ein Stück.
const KANZEL: Record<string, { mats: string[]; angle: number; zMax?: number; hinge?: number[]; fest?: boolean }> = {      // fest: Rahmen steht mit in mats, keine Streben suchen (der Rumpf schließt bündig an das Glas an)
  Venom: { mats: ['glass_clear'], angle: 0.26, zMax: -1.2 },      // nur das Glas vor z = −1,2 m (über dem Cockpit), der Rest bleibt fest
  Wuerger: { mats: ['Schauglas (Spiel)'], angle: 0.95 },
  Mauersegler: { mats: ['Kuppelglas (Spiel)', 'Kanzelrahmen Stahl gebuerstet (Spiel)'], angle: 0.9, hinge: [0, 3.4086, -2.38], fest: true },
  Elster: { mats: ['Kuppelglas (Spiel)'], angle: 1.05 },
  Milan: { mats: ['Kuppelglas (Spiel)'], angle: 0.62, hinge: [0, 3.4318, 1.49] },      // einteilige Blase, Gelenk am hinteren Rahmen (mil-gelenke.json)
};
interface KanzelRig { pivots: THREE.Object3D[]; angle: number; p: number; box: THREE.Box3 }
function rigKanzel(root: THREE.Object3D): KanzelRig | null {
  const cfg = KANZEL[modelOf(root)]; if (!cfg) return null;
  let all: THREE.Mesh[] = []; root.traverse((o: any) => { if (o.isMesh && cfg.mats.includes(o.material?.name)) all.push(o); });
  if (!all.length) return null;
  root.updateMatrixWorld(true);
  if (cfg.zMax !== undefined) all = all.map(m => kanzelTeil(m, root, cfg.zMax!)).filter(Boolean) as THREE.Mesh[];
  const by = new Map<THREE.Object3D, THREE.Mesh[]>();
  for (const m of all) { const gr = glbRootOf(m); if (!gr) continue; let l = by.get(gr); if (!l) by.set(gr, (l = [])); l.push(m); }
  if (!by.size) return null;
  const rinv = new THREE.Matrix4().copy(root.matrixWorld).invert(), pivots: THREE.Object3D[] = []; let box: THREE.Box3 | null = null, angle = 0;
  for (const [gr, glas] of by) {
    const ginv = new THREE.Matrix4().copy(gr.matrixWorld).invert(), gb = new THREE.Box3(), sb = new THREE.Box3();
    for (const m of glas) { m.geometry.computeBoundingBox(); gb.union(m.geometry.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(ginv, m.matrixWorld))); sb.union(m.geometry.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(rinv, m.matrixWorld))); }
    const list = cfg.fest ? glas : glas.concat(kanzelStreben(root, glas, sb, cfg.mats, 0.12, gr));      // Streben und Rahmen am Glas gehen mit
    // Nase im Rahmen der GLB-Datei: Schiffs-Nase ist −Z im Spiel
    const nose = new THREE.Vector3(0, 0, -1).transformDirection(root.matrixWorld).transformDirection(ginv);
    const front = nose.z >= 0 ? 1 : -1, pivot = new THREE.Object3D(); pivot.name = 'Gelenk Kanzel';
    gr.add(pivot);
    if (cfg.hinge) pivot.position.set(cfg.hinge[0], cfg.hinge[1], cfg.hinge[2]);
    else pivot.position.set((gb.min.x + gb.max.x) / 2, gb.max.y, front > 0 ? gb.min.z : gb.max.z);
    pivot.updateMatrixWorld(true);
    for (const m of list) pivot.attach(m);
    pivots.push(pivot); box = box || sb; angle = -front * cfg.angle;      // vorn hoch: um x mit dem Vorzeichen gegen die Nasenrichtung
  }
  return { pivots, angle, p: 0, box: box! };
}
// Netz in zwei teilen: Dreiecke, für die pred (Ecken in Schiffskoordinaten) gilt, kommen in ein neues Netz (eigene Kopie der Geometrie)
function teilen(m: THREE.Mesh, root: THREE.Object3D, pred: (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => boolean): THREE.Mesh | null {
  const g = m.geometry, p = g.attributes.position; if (!p) return null;
  const idx = g.index ? Array.from(g.index.array as ArrayLike<number>) : Array.from({ length: p.count }, (_, i) => i);
  const M = new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(root.matrixWorld).invert(), m.matrixWorld);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), ja: number[] = [], nein: number[] = [];
  for (let t = 0; t + 2 < idx.length; t += 3) {
    A.fromBufferAttribute(p, idx[t]).applyMatrix4(M); B.fromBufferAttribute(p, idx[t + 1]).applyMatrix4(M); C.fromBufferAttribute(p, idx[t + 2]).applyMatrix4(M);
    (pred(A, B, C) ? ja : nein).push(idx[t], idx[t + 1], idx[t + 2]);
  }
  if (!ja.length) return null;
  const gv = g.clone(); gv.setIndex(ja); const gr = g.clone(); gr.setIndex(nein); m.geometry = gr;
  const k = new THREE.Mesh(gv, m.material); k.matrixAutoUpdate = m.matrixAutoUpdate; k.position.copy(m.position); k.quaternion.copy(m.quaternion); k.scale.copy(m.scale); k.matrix.copy(m.matrix);
  m.parent!.add(k); k.updateMatrixWorld(true); return k;
}
// Glas teilen: Dreiecke mit dem Schwerpunkt vor zMax (Schiffskoordinaten) werden die Kanzel
const kanzelTeil = (m: THREE.Mesh, root: THREE.Object3D, zMax: number) => teilen(m, root, (a, b, c) => (a.z + b.z + c.z) / 3 < zMax);
// Streben und Rahmen der Kanzel: alle übrigen Flächen (außer dem restlichen Glas), deren Schwerpunkt höchstens 12 cm vom Kanzelglas entfernt
// und über dem Kanzelrand liegt. Die Modelle haben dafür kein eigenes Teil; so geht der Rahmen mit dem Glas auf, Sitze und Rumpf bleiben.
function kanzelStreben(root: THREE.Object3D, glas: THREE.Mesh[], sb: THREE.Box3, glasMats: string[], abst = 0.12, scope: THREE.Object3D = root): THREE.Mesh[] {
  const rinv = new THREE.Matrix4().copy(root.matrixWorld).invert(), tris: THREE.Triangle[] = [], grid = new Map<string, number[]>(), Z = 0.3;
  const cell = (x: number, y: number, z: number) => Math.floor(x / Z) + ',' + Math.floor(y / Z) + ',' + Math.floor(z / Z);
  for (const m of glas) {
    const g = m.geometry, p = g.attributes.position, M = new THREE.Matrix4().multiplyMatrices(rinv, m.matrixWorld);
    const idx = g.index ? (g.index.array as ArrayLike<number>) : Array.from({ length: p.count }, (_, i) => i);
    for (let t = 0; t + 2 < idx.length; t += 3) {
      const tr = new THREE.Triangle(new THREE.Vector3().fromBufferAttribute(p, idx[t]).applyMatrix4(M), new THREE.Vector3().fromBufferAttribute(p, idx[t + 1]).applyMatrix4(M), new THREE.Vector3().fromBufferAttribute(p, idx[t + 2]).applyMatrix4(M));
      const i = tris.push(tr) - 1, bb = new THREE.Box3().setFromPoints([tr.a, tr.b, tr.c]).expandByScalar(abst);
      for (let x = Math.floor(bb.min.x / Z); x <= Math.floor(bb.max.x / Z); x++) for (let y = Math.floor(bb.min.y / Z); y <= Math.floor(bb.max.y / Z); y++) for (let z = Math.floor(bb.min.z / Z); z <= Math.floor(bb.max.z / Z); z++) {
        const k = x + ',' + y + ',' + z; let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(i);
      }
    }
  }
  const nah = sb.clone().expandByScalar(abst + 0.05), sill = sb.min.y + 0.03, glasSet = new Set(glas), q = new THREE.Vector3(), c = new THREE.Vector3(), out: THREE.Mesh[] = [], kand: THREE.Mesh[] = [];
  scope.traverse((o: any) => {
    if (!o.isMesh || glasSet.has(o) || glasMats.includes(o.material?.name) || !o.geometry?.attributes?.position || /\|\w+$/.test(o.material?.name || '')) return;
    o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(rinv, o.matrixWorld));
    if (bb.intersectsBox(nah)) kand.push(o);
  });
  for (const o of kand) {
    const k = teilen(o, root, (a, b, d) => {
      c.copy(a).add(b).add(d).multiplyScalar(1 / 3);
      if (c.y < sill || !nah.containsPoint(c)) return false;
      const l = grid.get(cell(c.x, c.y, c.z)); if (!l) return false;
      for (const i of l) if (tris[i].closestPointToPoint(c, q).distanceToSquared(c) < abst * abst) return true;
      return false;
    });
    if (k) out.push(k);
  }
  return out;
}
const kRig = (root: THREE.Object3D) => { let r = root.userData.kanzel as KanzelRig | null | undefined; if (r === undefined) r = root.userData.kanzel = rigKanzel(root); return r; };
/** Kanzel öffnen oder schließen (jedes Bild, dt = Spielzeit); 1,2 s für den ganzen Weg */
export function setKanzel(root: THREE.Object3D, open: boolean, dt = 0) {
  root.userData.zKanzel = open;
  const r = kRig(root); if (!r) return;
  r.p = Math.max(0, Math.min(1, r.p + (open ? 1 : -1) * Math.min(0.1, dt) / 1.2));
  for (const pv of r.pivots) pv.rotation.x = r.angle * ease(r.p);
}
/** Lage des Kanzelglases im Schiff (Schiffskoordinaten: Nase −Z, oben +Y) und wie weit sie offen ist; null = keine Kanzel */
export function kanzelInfo(root: THREE.Object3D): { box: THREE.Box3; p: number } | null { const r = kRig(root); return r ? { box: r.box, p: r.p } : null; }

/** tiefster Punkt des Fahrwerks (ausgefahren) in Schiffskoordinaten, als positive Höhe über dem Boden; null = Modell ohne Fahrwerk */
export function fahrwerkTiefe(root: THREE.Object3D): number | null {
  if (root.userData.fwTiefe !== undefined) return root.userData.fwTiefe;
  if (DOORS[modelOf(root)]?.clips) return (root.userData.fwTiefe = -modelFrame(modelOf(root))!.innerPos.y);      // Steinbeißer: Das Modell steht in der Datei auf den Füßen (y = 0)
  const list: THREE.Mesh[] = []; root.traverse((o: any) => { if (o.isMesh && (o.material?.name === 'gear' || /\|fw/.test(o.material?.name || '')) && !o.parent?.name?.startsWith('Gelenk')) list.push(o); });
  if (!list.length) return (root.userData.fwTiefe = null);
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(); let y = 0;
  for (const m of list) { m.geometry.computeBoundingBox(); y = Math.min(y, m.geometry.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)).min.y); }
  return (root.userData.fwTiefe = y < -0.3 ? -y : null);
}
