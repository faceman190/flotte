import * as THREE from 'three';

// ---------- Neon der „Feierabend“ (docs/kasino.md, dritte Fassung vom 27.12.2026: ruhiger, viel Metall, Holz und Stein, Neon nur als Akzent) ----------
// Bewegtes Licht und Flächenmuster für den Lichtraum 2 (deck.ts, l2Materials). Der Baukasten (asset-src/neu/feierabend/fe_mat.py) gibt seinen
// Materialien zwei Zusätze mit, die über lichtraum2_feierabend.json ins Spiel kommen:
//   neon    { m: Bewegung, g: Stärke, z0, h, k: Maßstab (1 = Innenraum) }   Leuchten: Neonröhre, Lauflicht, Puls, Farbwelle, Leuchtwände
//   muster  { t: Art, s: Maßstab je Meter, c0…c4: Farben, h: Relief, q, pf }   beleuchtete Flächen: gerechnete Muster (Außenhaut, Lochblech) oder
//           t = 'bild': Bildpaar feierabend_<b>_c (Farbe) und _n (Gefälle, Rauheit) in Metern: Marmor, Nussbaum, Metall, Leder, Stoff, Teppich (fe_tex.py)
// Gebacken ist das ruhende Licht; hier bewegt sich nur, was selbst leuchtet. Alles läuft langsam und weich, nichts blitzt schneller als etwa zweimal je
// Sekunde (lichtempfindliche Spieler). Wer im Betriebssystem weniger Bewegung eingestellt hat, bekommt fast stehendes Licht.
export interface NeonAngabe { m: string; g?: number; z0?: number; h?: number; k?: number }
export interface MusterAngabe { t: string; b?: string; s?: number; c0?: number[]; c2?: number[]; c3?: number[]; c4?: number[]; h?: number; q?: number; pf?: number }

const RUHIG = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.12 : 1;
/** Uhr aller Neonflächen: Der Wert wird beim Zeichnen gelesen, niemand muss sie stellen */
export const NEON_T = { get value() { return ((performance.now() / 1000) * RUHIG) % 5000; } };
let festBis = 0;
/** Jubel nach einem Gewinn: 0 bis 1, klingt in gut zwei Sekunden ab. Farbwellen und Leuchtwände werden solange heller. */
export const NEON_FEST = { get value() { return Math.max(0, Math.min(1, (festBis - performance.now()) / 1800)); } };
export const neonFest = (staerke = 1) => { festBis = performance.now() + 900 + 1800 * Math.min(1, staerke); };

const LICHTER = ['roehre', 'flaeche', 'lauf', 'puls', 'flacker', 'welle', 'staebe', 'stern'], WAENDE = ['fluss', 'regen', 'balken', 'ringe', 'blasen'];
export const NEON_GLSL = `
float nHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float nNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(nHash(i), nHash(i + vec2(1.0, 0.0)), f.x), mix(nHash(i + vec2(0.0, 1.0)), nHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// Farbwelle durch die Farben des Decks: Rosé, Kupfer, Gold, Violett, Petrol und zurück (gedämpft)
vec3 nPal(float t) { t = fract(t) * 5.0; vec3 a = vec3(0.85, 0.10, 0.30), b = vec3(0.90, 0.32, 0.14), c = vec3(1.0, 0.60, 0.26), d = vec3(0.42, 0.14, 0.62), e = vec3(0.10, 0.38, 0.52); float f = smoothstep(0.0, 1.0, fract(t));
  return t < 1.0 ? mix(a, b, f) : t < 2.0 ? mix(b, c, f) : t < 3.0 ? mix(c, d, f) : t < 4.0 ? mix(d, e, f) : mix(e, a, f); }`;

const LICHT_GLSL = `
float nPh = dot(vNP, vec3(1.0)); float nK = 1.0;
vec3 nCol = nE; float nKern = 0.0;
float nFac = clamp(abs(dot(normalize(vNN), normalize(vNV))), 0.0, 1.0);
if (nArt == 0) { nKern = 0.55; nK = 0.97 + 0.03 * sin(nT * 2.1 + nPh * 3.0); }
else if (nArt == 1) { nK = (0.8 + 0.2 * sin(nT * 0.4 + vNP.x * 1.7 + vNP.y * 2.3 + vNP.z * 1.3)) * mix(0.42, 1.08, nFac); nCol = mix(nCol, nCol * nCol * 1.25, 1.0 - nFac); }      // zum Rand dunkler und satter: So wirken Laternen und Gläser rund, Flächen leben leicht
else if (nArt == 2) { float l = fract(nPh * 0.55 - nT * 0.42); nK = 0.22 + 1.1 * smoothstep(0.0, 0.5, l) * smoothstep(1.0, 0.82, l); nKern = 0.25; }
else if (nArt == 3) { nK = 0.55 + 0.55 * (0.5 + 0.5 * sin(nT * 1.5 + floor(nPh * 1.7) * 1.9)); nKern = 0.35; }
else if (nArt == 4) { float z = floor(nT * 2.0); float a = nHash(vec2(z, 3.7)), b = nHash(vec2(z + 1.0, 3.7)); nK = mix(a < 0.22 ? 0.12 : 1.0, b < 0.22 ? 0.12 : 1.0, smoothstep(0.7, 1.0, fract(nT * 2.0))); nKern = 0.4 * nK; }
else if (nArt == 5) { nCol = nPal(nPh * 0.045 + nT * 0.035); nK = 0.95 + 0.6 * nFest; nKern = 0.45; }
else if (nArt == 6) { float w = sin(vNP.x * 0.55 + nT * 0.7) + sin(vNP.z * 0.42 - nT * 0.5) + sin((vNP.x + vNP.z) * 0.3 + nT * 0.33);
  nCol = mix(nPal(vNP.z * 0.017 + vNP.x * 0.011 + nT * 0.02), nE, 0.12); nK = 0.24 + 0.86 * smoothstep(-1.4, 2.3, w) + 0.7 * nFest; nKern = 0.3; }
else { nK = 0.35 + 0.9 * pow(0.5 + 0.5 * sin(nT * (0.6 + 1.3 * nHash(floor(vNP.xz * 7.0))) + 40.0 * nHash(floor(vNP.zx * 7.0))), 3.0); }
vec3 nAus = nCol * nK * nG.x;
nAus = mix(nAus, vec3(max(nCol.r, max(nCol.g, nCol.b))) * nK * nG.x * vec3(1.0, 0.94, 0.98), nKern * smoothstep(0.5, 0.98, nFac) * smoothstep(0.25, 0.9, nK));`;

// Leuchtwände: Bildpunkte von 2,5 cm, dazwischen dunkle Fugen (aus der Ferne ausgeblendet)
// Jede Wand bleibt bei der Farbe ihres Materials (nE) und spielt nur zwischen ihr und einem warmen Ton
const WAND_GLSL = `
vec3 nG1 = nE / max(0.001, max(nE.r, max(nE.g, nE.b))), nG2 = mix(nG1, vec3(1.0, 0.55, 0.27), 0.55);
#define nTon(t) mix(nG1, nG2, 0.5 + 0.5 * sin(6.2831853 * (t)))
vec3 nAn = abs(vNN); vec2 nQ = nAn.y >= nAn.x && nAn.y >= nAn.z ? vNP.xz : nAn.x >= nAn.z ? vNP.zy : vNP.xy;
float nPx = 0.025; vec2 nZ = floor(nQ / nPx), nIn = fract(nQ / nPx) - 0.5; vec3 nP3 = (floor(vNP / nPx) + 0.5) * nPx; vec2 nQz = (nZ + 0.5) * nPx;
float nFern = clamp(max(fwidth(nQ.x), fwidth(nQ.y)) / nPx * 2.6 - 0.3, 0.0, 1.0);
vec3 nAus = vec3(0.0); bool nRaster = true;
if (nArt == 0) {      // Fluss: farbige Schlieren, die ineinanderlaufen, darüber wandernde Glanzpunkte
  vec2 p = vec2(nP3.x + nP3.z, nP3.y * 1.3); float a = nNoise(p * 0.55 + vec2(nT * 0.10, nT * 0.05)), b = nNoise(p * 1.3 - vec2(nT * 0.14, nT * 0.08) + a * 2.2), c = nNoise(p * 2.6 + vec2(b * 2.0, nT * 0.18));
  nAus = nTon(a * 0.75 + b * 0.35 + nT * 0.012 + p.x * 0.012) * (0.12 + 0.95 * pow(b, 1.6) * (0.35 + c));
} else if (nArt == 1) {      // Regen aus Zeichen, je Spalte eigene Geschwindigkeit und Farbe
  vec2 g = vec2(0.075, 0.125), k = floor(nQ / g), f = floor(fract(nQ / g) * vec2(5.0, 7.0)); float v = 0.5 + 1.1 * nHash(vec2(k.x, 1.0)), l = fract(k.y * 0.055 + nT * v * 0.13 + nHash(vec2(k.x, 9.0)));
  float an = step(0.5, nHash(vec2(k.x * 7.0 + f.x, k.y * 13.0 + f.y + floor(nT * 0.7 + nHash(k) * 9.0)))) * step(f.x, 3.5) * step(f.y, 5.5); float h = pow(1.0 - l, 3.0);
  nAus = mix(nG1 * (0.55 + 0.45 * nHash(vec2(k.x, 4.0))), vec3(1.0, 0.94, 0.86), smoothstep(0.93, 1.0, 1.0 - l)) * h * mix(an, 0.4, nFern) * 0.95 + nG1 * 0.02;
  nRaster = false;
} else if (nArt == 2) {      // Balken im Takt (108 Schläge je Minute, weich)
  float sp = floor(nQ.x / 0.11), hoehe = (nQ.y - nG.z) / max(nG.w, 0.1), takt = fract(nT * 0.9), sch = exp(-takt * 3.2);
  float pg = 0.16 + 0.42 * nNoise(vec2(sp * 0.42, nT * 1.1)) + 0.34 * sch * nHash(vec2(sp, floor(nT * 0.9))) + 0.12 * sin(sp * 0.35 + nT) + 0.2 * nFest;
  float r = step(hoehe, pg) * step(0.12, fract(nQ.x / 0.11)) * step(0.22, fract(nQ.y / 0.05)), sp2 = step(abs(hoehe - pg - 0.05), 0.012) * step(0.12, fract(nQ.x / 0.11));
  nAus = mix(nG1, nG2, hoehe) * r * 0.85 + sp2 * vec3(0.8, 0.7, 0.58) + nG1 * 0.012; nRaster = false;
} else if (nArt == 3) {      // Ringe: Rauten und Kreise, die nach außen wandern
  vec2 c = (fract(nQz / vec2(1.23, 0.98)) - 0.5) * vec2(1.23, 0.98); float d = mix(length(c), abs(c.x) + abs(c.y), 0.5 + 0.5 * sin(nT * 0.23)); float w = fract(d * 3.2 - nT * 0.28);
  nAus = nTon(d * 0.7 - nT * 0.05) * (0.05 + 0.85 * smoothstep(0.42, 0.52, w) * smoothstep(0.78, 0.6, w));
} else {      // Wasser mit aufsteigenden Blasen
  float ka = nNoise(vec2((vNP.x + vNP.z) * 3.0 + nT * 0.2, vNP.y * 2.0 - nT * 0.35)); ka = pow(1.0 - abs(ka * 2.0 - 1.0), 6.0); nAus = mix(vec3(0.003, 0.05, 0.075), vec3(0.02, 0.24, 0.28), clamp(vNP.y / 4.2, 0.0, 1.0)) * (0.65 + 0.9 * ka);
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 0.11 : 0.19; vec2 r = vec2(nQ.x / s, nQ.y / s - nT * (i == 0 ? 1.5 : 1.0) - 7.0 * nHash(vec2(floor(nQ.x / s), 5.0))), k = floor(r), f = fract(r) - 0.5; float h = nHash(k + float(i) * 17.0); f.x += 0.18 * sin(nT * 1.4 + h * 20.0); float d = length(f), ra = 0.1 + 0.24 * h;
    if (h > 0.45) nAus += vec3(0.5, 0.9, 0.9) * (smoothstep(ra, ra - 0.05, d) * 0.22 + smoothstep(0.055, 0.0, abs(d - ra)) * 0.75 + smoothstep(0.08, 0.0, length(f - vec2(-0.35, 0.35) * ra)) * 0.9); }
  nRaster = false;
}
if (nRaster) nAus *= mix(smoothstep(0.5, 0.36, max(abs(nIn.x), abs(nIn.y))) * 1.25, 0.95, nFern);
nAus *= nG.x * (1.0 + 0.5 * nFest);`;

const V3 = (c: number[]) => ({ value: new THREE.Vector3(c[0], c[1], c[2]) });
/** Leuchte mit Bewegung; null, wenn das Material keine Angabe „neon“ hat. glow und lmCap: Uniformen des Decks (Stärke der Leuchten, Deckel beim Aufnehmen der Spiegelung) */
export function neonMaterial(p: { neon?: NeonAngabe; emit?: number[] | null; col?: number[] }, glow: { value: number }, lmCap: { value: number }): THREE.Material | null {
  const n = p.neon; if (!n) return null;
  const wand = WAENDE.includes(n.m), art = Math.max(0, (wand ? WAENDE : LICHTER).indexOf(n.m)), e = p.emit || p.col || [1, 1, 1];
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff }), U = { nE: V3(e), nG: { value: new THREE.Vector4((n.g ?? 1) * (wand ? 1 : 1.45), 0, (n.z0 ?? 0) * (n.k ?? 1), (n.h ?? 2) * (n.k ?? 1)) }, nMass: { value: n.k ?? 1 }, nArt: { value: art } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { nT: NEON_T, nFest: NEON_FEST, bkGlow: glow, lmCap });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float nMass; varying vec3 vNP; varying vec3 vNN; varying vec3 vNV;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvNP = position * nMass; vNN = ' + (wand ? 'normal' : 'normalMatrix * normal') + '; vNV = -mvPosition.xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float nT; uniform float nFest; uniform float bkGlow; uniform float lmCap; uniform vec3 nE; uniform vec4 nG; uniform int nArt; varying vec3 vNP; varying vec3 vNN; varying vec3 vNV;' + NEON_GLSL)
      .replace('#include <color_fragment>', (wand ? WAND_GLSL : LICHT_GLSL) + `\nnAus *= bkGlow / 0.7; nAus *= min(1.0, ${wand ? '0.8' : '1.3'} * lmCap / max(0.001, max(nAus.r, max(nAus.g, nAus.b))));\ndiffuseColor.rgb = nAus;`);
  };
  m.customProgramCacheKey = () => (wand ? 'neon-wand' : 'neon-licht');
  return m;
}

// ---------- Materialbilder (Muster „bild“): Marmor, Holz, Metall, Leder … ----------
const BILDER = new Map<string, Promise<THREE.Texture>>(), DA = new Map<string, THREE.Texture>();
/** Lädt alle Materialbilder, die in den Angaben vorkommen (einmal je Bild); vor l2Materials aufrufen und die Texturen zum Freigeben merken */
export async function ladeBilder(mats: Record<string, { muster?: MusterAngabe }>): Promise<THREE.Texture[]> {
  const TD = (window as any).TEXDATA || {}, ld = new THREE.TextureLoader(), n = new Set<string>();
  for (const p of Object.values(mats)) if (p.muster?.t === 'bild') for (const k of ['_c', '_n']) n.add('feierabend_' + p.muster.b + k);
  return Promise.all([...n].map(k => { let q = BILDER.get(k); if (!q) { const u = TD[k] as string | undefined; q = u ? ld.loadAsync(u).then(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = k.endsWith('_c') ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; DA.set(k, t); return t; }) : Promise.reject(new Error('Bild fehlt: ' + k)); BILDER.set(k, q); q.catch(() => BILDER.delete(k)); } return q; }));
}
const bildU = (m: MusterAngabe) => ({ bBild: { value: DA.get('feierabend_' + m.b + '_c') }, bRel: { value: DA.get('feierabend_' + m.b + '_n') }, bTon: V3(m.c2 || [1, 1, 1]), bMp: { value: new THREE.Vector4(m.s ?? 1, m.h ?? 0, m.q ?? 0, m.pf ?? 0) } });
const BILD_PARS = '\nuniform sampler2D bBild; uniform sampler2D bRel; uniform vec3 bTon; uniform vec4 bMp;';
function bildMuster(sh: { uniforms: Record<string, any>; fragmentShader: string }, m: MusterAngabe) {
  Object.assign(sh.uniforms, bildU(m));
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + BILD_PARS)
    .replace('float roughnessFactor = clamp(l2rough', [
      // Bild in Metern auf die Fläche legen (bMp.w: um 90° gedreht); große Flecken aus dem Rauschbild nehmen der Wiederholung das Auffällige
      'vec2 bUv = (bMp.w > 0.5 ? vec2(l2q.y, -l2q.x) : l2q) * bMp.x; vec3 bR = texture2D(bRel, bUv).rgb; vec2 bGr = (bR.rg - 0.5) * 2.0 * bMp.y; if (bMp.w > 0.5) bGr = vec2(-bGr.y, bGr.x);',
      'l2alb = texture2D(bBild, bUv).rgb * bTon * mix(0.88, 1.12, texture2D(l2NoiseA, l2q * 0.031).r); l2rough = clamp(l2rough + (bR.b - 0.5) * bMp.z, 0.05, 1.0);',
      // Metall: gleichmäßig im Ton (der Schliff steckt in Rauheit und Relief), glatter als gebacken, sonst liest es sich als Holz oder Kunststoff
      'if (l2metal > 0.9) { l2alb = mix(textureLod(bBild, bUv, 9.0).rgb * bTon, l2alb, 0.25); l2rough *= 0.62; bGr *= 0.5; }',
      'float roughnessFactor = clamp(l2rough'].join('\n'))
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + l2T * bGr.x + l2B * bGr.y);');
}
/** Hinterleuchteter Stein (Onyx): Bild als ruhige Leuchte, zum Rand jeder Tafel gleichmäßig */
export function bildLeuchte(p: { muster?: MusterAngabe; schein?: number }, glow: { value: number }, lmCap: { value: number }): THREE.Material | null {
  if (!p.schein || p.muster?.t !== 'bild') return null;
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff }), U = { ...bildU(p.muster), bSch: { value: p.schein } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { bkGlow: glow, lmCap });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vNP; varying vec3 vNN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvNP = position; vNN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float bkGlow; uniform float lmCap; uniform float bSch; varying vec3 vNP; varying vec3 vNN;' + BILD_PARS)
      .replace('#include <color_fragment>', 'vec3 nAn = abs(vNN); vec2 nQ = nAn.y >= nAn.x && nAn.y >= nAn.z ? vNP.xz : nAn.x >= nAn.z ? vNP.zy : vNP.xy; vec3 oC = mix(textureLod(bBild, nQ * bMp.x, 9.0).rgb, texture2D(bBild, nQ * bMp.x).rgb, 0.55) * bTon; diffuseColor.rgb = oC * (0.7 + 0.9 * oC.g) * bSch * min(bkGlow / 0.7, 1.6) * min(lmCap, 2.0);');
  };
  m.customProgramCacheKey = () => 'neon-onyx';
  return m;
}

// ---------- Spiegelung, die zur Raumgröße passt ----------
/** Quader eines Raums in Modelllage (glTF des Decks): Ohne ihn läge das Spiegelbild unendlich weit weg, und Lampen glitten beim Gehen über den Boden mit */
export interface RaumKasten { min: { value: THREE.Vector3 }; max: { value: THREE.Vector3 }; mitte: { value: THREE.Vector3 } }
export function kastenSpiegel(sh: { uniforms: Record<string, any>; fragmentShader: string }, k: RaumKasten) {
  Object.assign(sh.uniforms, { kMin: k.min, kMax: k.max, kMitte: k.mitte });
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 modelMatrix; uniform vec3 kMin; uniform vec3 kMax; uniform vec3 kMitte;')
    .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );',
      'mat3 kM = mat3(modelMatrix); vec3 kD = transpose(kM) * reflectVec; kD += vec3(equal(kD, vec3(0.0))) * 1e-5; vec3 kP = clamp(vL2P, kMin + 0.01, kMax - 0.01), kT = max((kMax - kP) / kD, (kMin - kP) / kD); reflectVec = normalize(kP + kD * min(kT.x, min(kT.y, kT.z)) - kMitte);\nvec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness ); vec3 kL = vL2Uv.x < -0.5 ? vColor.rgb : texture2D(l2Lit, vL2Uv).rgb; envMapColor.rgb *= clamp(0.12 + 1.9 * dot(kL, vec3(0.35)), 0.15, 1.0);'));      // Verdeckung: Was im gebackenen Licht dunkel liegt, spiegelt auch weniger
}

// ---------- Muster auf beleuchteten Flächen ----------
// nMuster ändert Farbe, Rauheit und Metall und liefert das Gefälle des Reliefs (nGr) in den beiden Achsen der Fläche. p in Metern.
const ARTEN = ['', 'loch', 'rippe', 'stepp', 'hex', 'hexgold', 'truchet', 'terrazzo', 'schuppe', 'kachel'];
const MUSTER_GLSL = `
uniform int nM; uniform vec4 nMp; uniform vec3 nC0; uniform vec3 nC2; uniform vec3 nC3; uniform vec3 nC4;
float mHash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
// Sechseck: Abstand zum Rand (0 am Rand, 0,5 in der Mitte), Kennung der Platte, Richtung zum nächsten Rand
void mHex(vec2 p, out float d, out vec2 id, out vec2 r) { vec2 s = vec2(1.0, 1.7320508), a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5; vec2 g = dot(a, a) < dot(b, b) ? a : b; id = p - g; vec2 q = abs(g); float e = dot(q, vec2(0.5, 0.8660254)); d = 0.5 - max(q.x, e); r = q.x > e ? vec2(sign(g.x), 0.0) : sign(g) * vec2(0.5, 0.8660254); }
void nMuster(vec2 q, float w, inout vec3 alb, inout float rau, inout float met, inout vec2 gr) {
  vec2 p = q * nMp.x; float f = clamp(1.4 - w * nMp.x * 3.0, 0.0, 1.0), fl = alb.r + alb.g + alb.b; float hell = 1.0;
  if (nM == 1) {      // Lochblech: versetzte Löcher
    vec2 g = p; g.x += mod(floor(g.y), 2.0) * 0.5; vec2 c = fract(g) - 0.5; float d = length(c), l = smoothstep(0.32, 0.28, d); alb = mix(alb, nC2, l * f); alb = mix(alb, mix(alb, nC2, 0.28), 1.0 - f); gr += c / max(d, 0.01) * smoothstep(0.1, 0.0, abs(d - 0.32)) * 0.9 * f; met *= 1.0 - l * f; rau = mix(rau, 0.9, l * f);
  } else if (nM == 2) {      // Rippen
    float u = nMp.z > 0.5 ? p.y : p.x, s = sin(u * 6.2831853); float g = cos(u * 6.2831853) * nMp.y * 0.55 * f; gr += nMp.z > 0.5 ? vec2(0.0, -g) : vec2(-g, 0.0); alb = mix(alb, mix(nC2, alb, smoothstep(-1.0, 0.2, s)), f);
  } else if (nM == 3) {      // Stepppolster: Rauten mit Wölbung, Naht und Knopf
    vec2 r = vec2(p.x + p.y, p.x - p.y) * 0.5, c = fract(r) - 0.5; vec2 a = abs(c); float ra = 0.5 - max(a.x, a.y), na = smoothstep(0.045, 0.0, ra); vec2 v = c * smoothstep(0.0, 0.5, max(a.x, a.y)) * 1.7; gr += vec2(v.x + v.y, v.x - v.y) * nMp.y * 0.62 * f;
    float kn = length(fract(r + 0.5) - 0.5); alb = mix(alb, nC2, (0.75 * na + 0.3 * smoothstep(0.16, 0.0, ra)) * f); alb = mix(alb, vec3(0.45, 0.42, 0.5), smoothstep(0.075, 0.06, kn) * f); met = mix(met, 0.9, smoothstep(0.075, 0.06, kn) * f); rau = mix(rau, 0.22, smoothstep(0.075, 0.06, kn) * f);
  } else if (nM == 4 || nM == 5) {      // Sechseckplatten (5: mit Goldfuge)
    float d; vec2 id, r; mHex(p, d, id, r); float h = mHash(floor(id * 7.3 + 0.5)), fu = smoothstep(0.03, 0.018, d); alb *= 0.72 + 0.6 * h; gr += r * smoothstep(0.075, 0.03, d) * nMp.y * 0.5 * f;
    if (nM == 4) { alb = mix(alb, nC2, fu * f); rau = mix(rau, 0.75, fu * f); rau *= 0.72 + 0.7 * mHash(floor(id * 5.1 + 0.5)); }
    else { float in2 = smoothstep(0.012, 0.004, abs(d - 0.12)) * step(0.72, h); alb = mix(alb, nC2, max(fu, in2) * f); met = mix(met, 1.0, max(fu, in2) * f); rau = mix(rau, 0.2, fu * f); if (h < 0.16) { alb = mix(alb, nC2 * 0.8, 0.9); met = 1.0; rau = 0.24; } }
  } else if (nM == 6) {      // Teppich: gebogene Bahnen (Truchet) in drei Farben, dazwischen Punkte
    vec2 k = floor(p), c = fract(p) - 0.5; float h = mHash(k); if (h > 0.5) c.x = -c.x; vec2 e = c.x + c.y > 0.0 ? c - 0.5 : c + 0.5; float d = abs(length(e) - 0.5); float ps = mod(k.x + k.y, 2.0) > 0.5 ? 1.0 : -1.0;
    float s = ps * (h > 0.5 ? 1.0 : -1.0) * (0.5 - length(e)); vec3 g = mix(nC0, alb, step(0.0, s)); float kn = 0.5 + 0.5 * sin(k.x * 0.71 + k.y * 0.37), z = w * nMp.x;
    vec3 f1 = mix(nC2, nC4, smoothstep(0.35, 0.95, kn)); g = mix(g, f1, smoothstep(0.075 + z, 0.06 - z * 0.5, d)); g = mix(g, nC3, smoothstep(0.03 + z, 0.018, abs(d - 0.15))); float l = length(c); g = mix(g, nC4, smoothstep(0.075 + z, 0.055, length(fract(p + 0.5) - 0.5)));
    float ko = mHash(floor(q * 260.0)); alb = g * mix(1.0, 0.72 + 0.56 * ko, clamp(1.5 - w * 520.0, 0.0, 1.0));
  } else if (nM == 7) {      // Terrazzo: bunte Splitter in zwei Größen
    for (int i = 0; i < 2; i++) { vec2 g = p * (i == 0 ? 1.0 : 2.3) + float(i) * 7.7, k = floor(g), c = fract(g) - 0.5; float h = mHash(k), a = h * 6.28; c += (vec2(mHash(k + 3.1), mHash(k + 5.7)) - 0.5) * 0.45; c = mat2(cos(a), -sin(a), sin(a), cos(a)) * c; float d = max(abs(c.x) * (1.0 + h), abs(c.y) + 0.42 * abs(c.x)), g1 = smoothstep(0.2 + 0.12 * h, 0.18 + 0.12 * h, d) * step(0.28, h);
      vec3 cc = h < 0.46 ? nC2 : h < 0.64 ? nC3 : h < 0.8 ? nC4 : vec3(0.1, 0.09, 0.13); alb = mix(alb, cc, g1 * f); }
  } else if (nM == 8) {      // Schuppen
    vec2 g = p; float ze = floor(g.y); g.x += mod(ze, 2.0) * 0.5; vec2 k = vec2(floor(g.x), ze), c = vec2(fract(g.x) - 0.5, fract(g.y)); float d = length(c); if (d > 0.5 * 1.18) { k.y += 1.0; k.x = floor(p.x + mod(k.y, 2.0) * 0.5); c = vec2(fract(p.x + mod(k.y, 2.0) * 0.5) - 0.5, fract(g.y) - 1.0); d = length(c); }
    float h = mHash(k); alb = mix(alb, h > 0.62 ? nC2 : h > 0.36 ? alb * 1.5 : nC3, 0.85); alb *= 0.55 + 0.9 * smoothstep(0.62, 0.0, d); gr += c * nMp.y * 0.5 * f; alb = mix(alb, vec3(0.05, 0.13, 0.17), smoothstep(0.035, 0.012, abs(d - 0.56)) * 0.7 * f); rau *= 0.8 + 0.5 * h;
  } else if (nM == 9) {      // Kacheln im halben Verband, mit Fuge und leicht gekippter Glasur
    vec2 g = p * vec2(0.5, 1.0); g.x += mod(floor(g.y), 2.0) * 0.5; vec2 k = floor(g), c = fract(g) - 0.5; vec2 a = vec2((0.5 - abs(c.x)) * 2.0, 0.5 - abs(c.y)); float ra = min(a.x, a.y), fu = smoothstep(0.075, 0.045, ra), h = mHash(k); alb = mix(alb * (0.6 + 0.8 * h), nC3, step(0.86, h) * 0.9); alb = mix(alb, nC2, fu * f);
    gr += (vec2(mHash(k + 2.3), mHash(k + 8.1)) - 0.5) * 0.1 * f + (a.x < a.y ? vec2(sign(c.x), 0.0) : vec2(0.0, sign(c.y))) * smoothstep(0.16, 0.07, ra) * nMp.y * 0.45 * f; rau = mix(rau, 0.7, fu * f);
  }
}`;
/** Setzt ein Muster in den Shader einer beleuchteten Fläche ein (l2Materials in deck.ts ruft das am Ende von onBeforeCompile auf) */
export function neonMuster(sh: { uniforms: Record<string, any>; fragmentShader: string }, m: MusterAngabe) {
  if (m.t === 'bild') { bildMuster(sh, m); return; }
  Object.assign(sh.uniforms, { nM: { value: Math.max(0, ARTEN.indexOf(m.t)) }, nMp: { value: new THREE.Vector4(m.s ?? 1, m.h ?? 0, m.q ?? 0, m.pf ?? 0) }, nC0: V3(m.c0 || [0, 0, 0]), nC2: V3(m.c2 || [0, 0, 0]), nC3: V3(m.c3 || [0, 0, 0]), nC4: V3(m.c4 || [0, 0, 0]) });
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + MUSTER_GLSL)
    .replace('float roughnessFactor = clamp(l2rough', [
      'vec2 nGr = vec2(0.0); float nKorn = 1.0; float nW = max(max(fwidth(l2q.x), fwidth(l2q.y)), 1e-5); { vec3 nA0 = l2alb; nMuster(l2q, nW, l2alb, l2rough, l2metal, nGr); }',
      // Pfützen auf der Straße: glatte, dunklere Flecken, in denen sich das Neon spiegelt
      'if (nMp.w > 0.5) { float pf = smoothstep(0.50, 0.58, texture2D(l2NoiseA, l2q * 0.045 + 0.31).r); l2rough = mix(max(l2rough, 0.24), 0.07, pf); l2alb *= 1.0 - 0.45 * pf; nGr *= 1.0 - pf; nKorn = 0.35 * (1.0 - pf); }',
      'float roughnessFactor = clamp(l2rough'].join('\n'))
    // Das feine Korn der Fläche glitzert auf nassem Boden: in Pfützen aus, sonst mit der Entfernung ausgeblendet
    .replace('* l2F.z; normal = normalize', '* l2F.z * nKorn * clamp(1.3 - nW * 90.0, 0.0, 1.0); normal = normalize')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + l2T * nGr.x + l2B * nGr.y);');
}
