import * as THREE from 'three';
import { glowMat } from '../core/engine';
import { bojeGruppe, decoLaden, decoBereit } from './bojen';
import { collisionSpheres } from './stationModels';
import { neonMaterial, NEON_GLSL, NEON_T } from '../game/neon';
import { holoGlocke } from '../game/neonDeko';
import { symbolSvg } from '../ui/kasinoSymbole';
import type { StructureModel } from './structures';

// =====================================================================================
// Spielschiff „Feierabend“ (docs/kasino.md): dunkler Rumpf mit einer Hotelstadt obenauf, warmes Licht, ein Akzent in Rosé, 212 m, liegt fest vor Anker in der Heimstatt.
// Modell aus Blender (asset-src/neu/feierabend: fe_schiff.py, fe_export.py → deco/Feierabend und deco/FeierabendFern, Hintergrund-Paket).
// Leuchten heißen dort „FE <Art> <Farbe>“ und bekommen hier bewegtes Licht (neon.ts); die Hauswände („stadt“) bekommen gerechnete Fenster.
// Lage im Modell (Spielachsen, Blender (x, y, z) → (x, z, −y)): Hangartor am Heck bei x = 93 nach +X, Bug nach −X.
// Andocken und Start vor dem Tor; innen das Deck aus deck_feierabend (src/game/deck.ts).
// =====================================================================================

export const feierabendBereit = () => decoBereit('Feierabend') && decoBereit('FeierabendFern');
export function feierabendLaden() { return Promise.all([decoLaden('Feierabend'), decoLaden('FeierabendFern')]).then(r => r[0]); }

const LICHT: [number, number, number, number, number, boolean][] = [      // x, y, z, Farbe, Größe, Lauflicht (sonst Positionslicht)
  [94, 3, 12.5, 0xffb870, 6, true], [94, 3, -12.5, 0xffb870, 6, true], [94, -11, 12.5, 0xffb870, 6, true], [94, -11, -12.5, 0xffb870, 6, true],
  [113, -11, 18.1, 0xffa040, 5, true], [113, -11, -18.1, 0xffa040, 5, true],
  [48, -8, 31.5, 0xff3030, 4, false], [48, -8, -31.5, 0x30ff70, 4, false], [-114, 4, 0, 0xffffff, 4, false], [14, 70, 0, 0xffb060, 7, false],
];
// ---------- Hauswände: Fenster aus der Lage gerechnet (Stockwerk 3 m, Fenster 1,5 m), jedes Haus mit eigenem Ton ----------
const TON: Record<string, [number, number, number][]> = {      // Grundton und zwei Fensterfarben
  kalt: [[0.022, 0.024, 0.028], [0.72, 0.82, 1.0], [1.0, 0.86, 0.68]], warm: [[0.034, 0.024, 0.022], [1.0, 0.55, 0.18], [1.0, 0.82, 0.55]],
  pink: [[0.030, 0.020, 0.022], [1.0, 0.46, 0.30], [1.0, 0.76, 0.52]], gruen: [[0.020, 0.025, 0.025], [1.0, 0.72, 0.42], [0.80, 0.90, 0.92]],
};
const MAT: Record<string, THREE.Material> = {};
function stadtMat(ton: string) {
  const [g, a, b] = TON[ton] || TON.kalt, m = new THREE.MeshStandardMaterial({ color: new THREE.Color(g[0], g[1], g[2]), metalness: 0.35, roughness: 0.4, emissive: 0xffffff, envMapIntensity: 0.8 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { nT: NEON_T, stA: { value: new THREE.Vector3(...a) }, stB: { value: new THREE.Vector3(...b) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vStP; varying vec3 vStN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvStP = position; vStN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float nT; uniform vec3 stA; uniform vec3 stB; varying vec3 vStP; varying vec3 vStN;' + NEON_GLSL)
      .replace('#include <emissivemap_fragment>', `
vec3 stN = abs(vStN); float stU = stN.x > stN.z ? vStP.z : vStP.x, stSe = stN.x > stN.z ? 31.0 : 0.0; vec2 stG = vec2(stU / 1.5, (vStP.y - 0.4) / 3.0), stK = floor(stG), stF = fract(stG);
float stW = max(fwidth(stG.x), fwidth(stG.y)), stFe = clamp(stW * 1.5 - 0.4, 0.0, 1.0);
vec2 stHs = floor(vStP.xz / 11.0); float stH = nHash(stHs + 3.0), stE = nHash(vec2(stK.y, stHs.x * 7.0 + stHs.y));      // Haus, Stockwerk
float stR = nHash(stK + stSe + stHs * 3.1), stAn = step(0.44 - 0.22 * step(0.8, stE), stR);
stAn *= mix(1.0, step(0.06, nHash(vec2(stR * 91.0, floor(nT * 0.12 + stR * 13.0)))), 1.0);      // ab und zu geht irgendwo ein Licht aus oder an
vec2 stI = smoothstep(vec2(0.10, 0.20), vec2(0.15, 0.24), stF) * smoothstep(vec2(0.90, 0.82), vec2(0.85, 0.78), stF); float stFl = stI.x * stI.y;
float stNah = 1.0 - stFe, stM = floor(stF.x * 9.0), stMo = 0.24 + 0.05 + 0.26 * nHash(vec2(stM + stR * 57.0, stK.y)) * step(0.35, nHash(vec2(stR * 7.0, stM)));      // Zimmer dahinter: Deckenlicht, Möbel als Schattenriss, Fensterkreuz
float stLa = 0.34 + 0.62 * stF.y * stF.y; stLa += 0.8 * smoothstep(0.68, 0.72, stF.y) * smoothstep(0.80, 0.76, stF.y) * smoothstep(0.42, 0.30, abs(stF.x - 0.5)) * stNah; stLa *= mix(1.0, mix(0.22, 1.0, smoothstep(stMo - 0.012, stMo + 0.012, stF.y)), stNah); stLa *= mix(1.0, 0.25 + 0.75 * smoothstep(0.012, 0.022, abs(stF.x - 0.5)), stNah); stLa *= mix(1.0, 0.55 + 0.45 * step(0.5, fract(stF.y * 7.0)), step(0.72, stR));      // Jalousien
vec3 stC = mix(stA, stB, smoothstep(0.3, 0.8, nHash(stK * 1.7 + 9.0 + stSe))); stC = mix(stC, nPal(stR * 3.0), step(0.93, stR));
vec3 stAus = stC * mix(stFl * stAn * stLa * (0.25 + 0.95 * nHash(stK + 21.0)), 0.21, stFe);
if (stE > 0.86) stAus = max(stAus, stC * mix(stFl, 0.5, stFe) * 0.95);      // hell erleuchtetes Stockwerk
stAus += stA * smoothstep(0.035, 0.015, abs(stF.y - 0.03)) * (1.0 - stFe) * 0.35 * step(0.6, stH);      // Lichtkante an jeder Decke
stAus *= step(stN.y, 0.5);
// Fassade: Platten mit Fugen, senkrechte Rippen an manchen Häusern, Widerschein der Neonkanten
vec2 stPl = vec2(stU / 3.0, (vStP.y - 0.4) / 1.5), stPf = fract(stPl); float stFu = max(smoothstep(0.02, 0.0, min(stPf.x, 1.0 - stPf.x)), smoothstep(0.03, 0.0, min(stPf.y, 1.0 - stPf.y))) * stNah, stTo = nHash(floor(stPl) + stHs);
float stRi = mix(1.0, 0.65 + 0.35 * smoothstep(0.2, 0.5, abs(fract(stU * 2.6667) - 0.5)), step(0.55, nHash(stHs + 8.0)) * stNah);
diffuseColor.rgb = mix(diffuseColor.rgb, stA * 0.10, 0.35) * (1.2 + 1.6 * stTo) * stRi * (1.0 - 0.7 * stFu); stAus += (stA * 0.014 + diffuseColor.rgb * 0.12) * (0.5 + nNoise(vec2(stU, vStP.y) * 0.14 + stHs)) * (1.0 - stFl) * step(stN.y, 0.5) * (1.0 - 0.6 * stFu) * stRi;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006, 0.008, 0.014), stFl * step(stN.y, 0.5) * (1.0 - stFe));
totalEmissiveRadiance = stAus * 1.05;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>');
  };
  m.customProgramCacheKey = () => 'fe-stadt';
  return m;
}
// ---------- Werbetafeln: vier eigene Bilder, die sich ablösen ----------
function reklameUv(geo: THREE.BufferGeometry, ab = 0) {      // jede Tafel (zusammenhängendes Stück) bekommt Bildkoordinaten 0…1, von außen gelesen richtig herum
  const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index, N = p.count, va = Array.from({ length: N }, (_, i) => i), find = (i: number): number => { while (va[i] !== i) { va[i] = va[va[i]]; i = va[i]; } return i; };
  const ort = new Map<string, number>(); for (let i = 0; i < N; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 20)).join(); const j = ort.get(k); if (j === undefined) ort.set(k, i); else va[find(i)] = find(j); }
  if (ix) for (let i = 0; i < ix.count; i += 3) { const a = find(ix.getX(i)); va[find(ix.getX(i + 1))] = a; va[find(ix.getX(i + 2))] = find(a); }
  const B = new Map<number, THREE.Box3>(), v = new THREE.Vector3(); for (let i = 0; i < N; i++) { const k = find(i); if (!B.has(k)) B.set(k, new THREE.Box3()); B.get(k)!.expandByPoint(v.fromBufferAttribute(p, i)); }
  const uv = new Float32Array(N * 3); let nr = ab; const nummer = new Map<number, number>();
  for (let i = 0; i < N; i++) {
    const k = find(i), b = B.get(k)!, qz = Math.abs(n.getZ(i)) >= Math.abs(n.getX(i)), r = qz ? (n.getZ(i) > 0 ? (p.getX(i) - b.min.x) : (b.max.x - p.getX(i))) / (b.max.x - b.min.x || 1) : (n.getX(i) > 0 ? (b.max.z - p.getZ(i)) : (p.getZ(i) - b.min.z)) / (b.max.z - b.min.z || 1);
    if (!nummer.has(k)) nummer.set(k, nr++); uv.set([r, (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1), nummer.get(k)!], i * 3);
  }
  geo.setAttribute('aRek', new THREE.BufferAttribute(uv, 3));
}
let rekMat: THREE.Material | null = null;
function reklameMat() {
  if (rekMat) return rekMat;
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d')!, t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const S = 512, schrift = (s: string, x: number, y: number, px: number, f: string) => { c.font = `700 ${px}px "Saira Condensed", Rajdhani, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.shadowColor = f; c.shadowBlur = px * 0.3; c.strokeStyle = f; c.lineWidth = px * 0.1; c.strokeText(s, x, y, 450); c.shadowBlur = 0; c.fillStyle = '#fff'; c.fillText(s, x, y, 450); };
  const grund = (x: number, y: number, a: string, b: string, d: string) => { const g = c.createLinearGradient(x, y, x + S * 0.5, y + S); g.addColorStop(0, a); g.addColorStop(0.6, b); g.addColorStop(1, d); c.fillStyle = g; c.fillRect(x, y, S, S); };
  const bild = (k: string, x: number, y: number, g: number) => { const im = new Image(); im.onload = () => { c.shadowColor = '#fff'; c.shadowBlur = 14; c.drawImage(im, x - g / 2, y - g / 2, g, g); c.shadowBlur = 0; t.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(symbolSvg(k, 256)); };
  const malen = () => {
    c.save(); c.beginPath(); c.rect(0, 0, 1024, 1024); c.clip();
    grund(0, 0, '#7a1c30', '#3a0d18', '#0e0608'); for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(255,190,70,${0.9 - i * 0.05})`; c.fillRect(256 - Math.sqrt(150 ** 2 - (150 - i * 26 - 20) ** 2 || 0), 90 + i * 26, 2 * Math.sqrt(Math.max(0, 150 ** 2 - (130 - i * 26) ** 2)), 18 - i * 1.4); }
    schrift('KOMM AN BORD', 256, 372, 92, '#c98f48'); schrift('DIE NACHT GEHT LANG', 256, 458, 50, '#a5152a');
    grund(512, 0, '#6b4a22', '#2a1a10', '#0c0807'); bild('K', 610, 200, 130); bild('G', 768, 180, 210); bild('Z', 926, 200, 130); schrift('SCHICHTGLOCKE', 768, 368, 86, '#c98f48'); schrift('DREI WALZEN · EIN HEBEL', 768, 452, 46, '#a5152a');
    grund(0, 512, '#14544d', '#0a2e2b', '#050f0e'); [['21', '♠', -13, 178], ['17', '♥', 9, 330]].forEach(([w, f, r, x]) => { c.save(); c.translate(x as number, 690); c.rotate((r as number) * Math.PI / 180); c.fillStyle = '#f7f4ff'; c.shadowColor = '#04100f'; c.shadowBlur = 24; c.fillRect(-72, -105, 144, 210); c.shadowBlur = 0; c.fillStyle = f === '♥' ? '#a5152a' : '#16110f'; c.font = '700 54px "Saira Condensed", sans-serif'; c.textAlign = 'center'; c.fillText(w as string, -34, -66); c.font = '120px serif'; c.fillText(f + '\uFE0E', 0, 24); c.restore(); });
    schrift('SIEBZEHN UND VIER', 256, 880, 78, '#c98f48'); schrift('VIER PLÄTZE JE TISCH', 256, 962, 46, '#1d6b61');
    grund(512, 512, '#274a55', '#12242b', '#06090b'); bild('B', 768, 690, 230); schrift('BAR UNTER STERNEN', 768, 880, 76, '#c98f48'); schrift('TANZ · TRAUM · TAKT', 768, 962, 48, '#a5152a');
    c.restore(); t.needsUpdate = true;
  };
  malen(); document.fonts?.load('700 80px "Saira Condensed"').then(malen).catch(() => {});
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { nT: NEON_T, tR: { value: t } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRek; varying vec3 vRek;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRek = aRek;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float nT; uniform sampler2D tR; varying vec3 vRek;' + NEON_GLSL).replace('#include <color_fragment>', `
float rNr = floor(vRek.z + 0.5), rZ = nT / 8.0 + rNr * 1.37, rI = floor(rZ), rF = fract(rZ) * 8.0; vec2 rU = vRek.xy; vec2 rGx = dFdx(rU) * 0.5, rGy = dFdy(rU) * 0.5;
float rS = floor(rU.y * 18.0), rA = smoothstep(0.7, 0.0, rF) ; rU.x = fract(rU.x + rA * (nHash(vec2(rS, floor(nT * 14.0))) - 0.5) * 0.5);      // beim Wechsel zerreißt das Bild kurz
float rN = mod(rI + rNr, 4.0); vec2 rO = vec2(mod(rN, 2.0), 1.0 - floor(rN * 0.5)) * 0.5; vec2 rT = rO + clamp(rU, 0.012, 0.988) * 0.5;
vec3 rC = textureGrad(tR, rT, rGx, rGy).rgb; rC += rA * vec3(textureGrad(tR, rT + vec2(0.012, 0.0), rGx, rGy).r, 0.0, textureGrad(tR, rT - vec2(0.012, 0.0), rGx, rGy).b) * 0.6;
rC *= 0.92 + 0.12 * smoothstep(0.08, 0.0, abs(fract(rU.y * 0.5 - nT * 0.09) - 0.5)); vec2 rP = fract(vRek.xy * 96.0); float rW = max(fwidth(vRek.x), fwidth(vRek.y)) * 96.0;
rC *= mix(0.62 + 0.62 * smoothstep(0.5, 0.2, max(abs(rP.x - 0.5), abs(rP.y - 0.5))), 1.0, clamp(rW * 4.0 - 0.6, 0.0, 1.0)); diffuseColor.rgb = rC;`);
  };
  m.customProgramCacheKey = () => 'fe-reklame'; return (rekMat = m);
}
const FARBE: Record<string, number[]> = { pink: [1, 0.50, 0.17], cyan: [1, 0.66, 0.36], viol: [1, 0.58, 0.30], amber: [1, 0.48, 0.14], lime: [1, 0.72, 0.42], turk: [0.05, 0.44, 0.50], rot: [1, 0.1, 0.05], weiss: [1, 0.90, 0.78], bunt: [0.55, 0.05, 0.09], fluss: [0.30, 0.022, 0.045], balken: [1, 0.5, 0.2], regen: [0.08, 0.42, 0.46] };
const EINS = { value: 0.7 }, DECKEL = { value: 1.5 };
/** Leuchten des Modells gegen bewegtes Licht tauschen; massstab: Die Muster sind für Innenräume in Metern gemacht, am Schiff sind sie fünfmal so groß */
function neonSetzen(g: THREE.Group) {
  for (const o of g.children.slice() as THREE.Mesh[]) {
    const t = /^bj_glow_fe_([a-z]+)_([a-z]+)/.exec((o.material as THREE.Material).name || ''); if (!t) continue;
    const key = t[1] + '_' + t[2];
    if (key === 'wand_balken' && o.geometry.index) {      // die Tafeln an den Häusern werben, die Säulen am Hangartor (x > 85) behalten den Pegel
      const ix = Array.from(o.geometry.index.array), px = o.geometry.attributes.position, haus: number[] = [], tor: number[] = [];
      for (let i = 0; i < ix.length; i += 3) (px.getX(ix[i]) < 85 ? haus : tor).push(ix[i], ix[i + 1], ix[i + 2]);
      const t2 = new THREE.Mesh(o.geometry.clone(), reklameMat()); t2.geometry.setIndex(haus); reklameUv(t2.geometry, 2); t2.position.copy(o.position); t2.quaternion.copy(o.quaternion); t2.scale.copy(o.scale); t2.userData = o.userData; g.add(t2);
      o.geometry = o.geometry.clone(); o.geometry.setIndex(tor);
    }
    if (key === 'wand_ringe') { reklameUv(o.geometry); o.material = reklameMat(); o.castShadow = false; continue; }
    o.material = MAT[key] ||= t[1] === 'stadt' ? stadtMat(t[2])
      : neonMaterial({ neon: { m: t[1] === 'wand' ? t[2] : t[1], g: t[1] === 'wand' ? 0.95 : t[1] === 'flaeche' ? 0.6 : 1.1, z0: -10.5, h: 13, k: 0.16 }, emit: FARBE[t[2]] || [1, 1, 1] }, EINS, DECKEL)!;
    o.castShadow = false;
  }
  return g;
}
export function buildFeierabend(): StructureModel | null {
  const near = bojeGruppe('Feierabend'); if (!near) return null;
  const far = bojeGruppe('FeierabendFern');
  const g = new THREE.Group(), lod = new THREE.LOD(), lights: THREE.Sprite[] = [], navs: THREE.Sprite[] = [];
  neonSetzen(near); if (far) neonSetzen(far);
  // Kollision: Raster über das Nahmodell (vor dem Hologramm, das nicht zählt); vor dem Tor (x > 89) bleibt die Schneise frei
  const sph = collisionSpheres(near, 14).filter(([x, , , r]) => x - r < 89);
  const holo = holoGlocke(11); holo.position.set(14, 63.5, 0); g.add(holo);      // Schichtglocke über dem Turm, von weitem zu sehen
  lod.addLevel(near, 0); if (far) lod.addLevel(far, 900);
  g.add(lod);
  for (const [x, y, z, col, size, run] of LICHT) { const sp = new THREE.Sprite(glowMat(col, 1)); sp.position.set(x, y, z); sp.scale.setScalar(size); g.add(sp); (run ? lights : navs).push(sp); }
  return { g, lights, navs, sph, R: 125, dock: { x: 130, y: -4, z: 0 }, launch: { x: 115, y: -4, z: 0, yaw: -Math.PI / 2 } };
}
