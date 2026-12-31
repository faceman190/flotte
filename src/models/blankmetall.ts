import * as THREE from 'three';

// =====================================================================================
// Blankes Metall (30.12.2026, mit dem Mauersegler). Nutzer: „bau für mich so einen Flieger im Spiel, top Qualität“ (Bild: poliertes, gebrauchtes Metall).
// Materialien ext_ms_blank*: Zwei Bilder liegen auf dem Abwicklungsblatt des Schiffs (asset-src/neu/mauersegler/ms_platten.mjs):
//   ms_hoehe  Höhe der Fugen, Nieten und Klappen (0,5 = Haut)
//   ms_maske  R Ton des Blechs (bis 0,7; darüber matte Fläche), G Umgebungsverdeckung, B wie viel vom alten gelben Lack noch hält
// Alles Feine (Schliff, Wischspuren, Kratzer, Rand des abgeplatzten Lacks) rechnet der Shader in Metern, damit es auch aus der Nähe scharf bleibt.
// Texturkoordinaten: Nachkommateil = Ort auf dem Blatt; u + 1 = Steuerbord (gleiches Blatt, eigene Kratzer); v + 1 = Insel quer gelegt (Schliffrichtung).
// Metall lebt von dem, was sich darin spiegelt. Der Nebelhimmel des Spiels ist fast eintönig, deshalb kommt eine weiche Lichtkante dazu
// (heller Horizont, dunkler Boden), so hell wie die Umgebung gerade ist: im Hangar und nachts entsprechend schwach.
// =====================================================================================
export const BLATT = 12.32;      // Kantenlänge des Blatts in Metern (ms-inseln.json „AT“)
const leer = (r: number, g: number, b: number) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
const BM = { hoehe: { value: null as THREE.Texture | null }, maske: { value: null as THREE.Texture | null }, himmel: { value: 1 }, grund: { value: 0 } };      // grund: Mindesthelligkeit der Lichtkante (im All ist das Nebelbild fast schwarz, poliertes Metall wäre es dann auch)
// Glanzlichter von Sonne und Lampen weich begrenzen: Auf den großen polierten Flächen überstrahlten sie sonst halbe Flügel
const ENDE = `#include <lights_fragment_end>\nreflectedLight.directSpecular /= 1.0 + 0.30 * max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b));`;
export const blankUniforms = BM;
let geladen = false;
function laden() {
  if (geladen) return; geladen = true;
  const TD = (window as any).TEXDATA || {}, ld = new THREE.TextureLoader();
  const hol = (k: 'hoehe' | 'maske', grau: boolean) => {
    const url = TD['ms_' + k]; if (!url) return;
    ld.load(url, t => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (grau) t.format = THREE.RedFormat; t.needsUpdate = true; BM[k].value = t; });
  };
  hol('hoehe', true); hol('maske', false);
}

const PARS = /* glsl */ `
varying vec2 vBm; uniform sampler2D bmHoehe, bmMaske; uniform float bmHimmel, bmGrund;
float bHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float bNoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(bHash(i), bHash(i + vec2(1.0, 0.0)), u.x), mix(bHash(i + vec2(0.0, 1.0)), bHash(i + vec2(1.0, 1.0)), u.x), u.y); }
float bFbm(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * bNoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= 0.55; } return s / 0.955; }
float bHoehe(vec2 q) { return texture2D(bmHoehe, q).r; }
`;
const FARBE = /* glsl */ `
#include <color_fragment>
vec2 bAt = vec2(vBm.x, 1.0 - vBm.y), bSeite = floor(bAt);
vec2 bP = fract(bAt) * ${BLATT.toFixed(2)}; if (bSeite.y > 0.5) bP = bP.yx; bP += bSeite.x * vec2(37.0, 19.0);      // Meter auf der Haut, x längs
float bPix = max(length(fwidth(bP)), 1e-5);
vec4 bM = texture2D(bmMaske, vBm); float bH = bHoehe(vBm);
float bTon = min(bM.r / 0.70, 1.0) * 0.70, bEcke = bM.g, bRest = bM.b;
float bWolke = bFbm(bP * 0.55), bFein = bFbm(bP * 5.0 + 3.0);
float bSchliff = mix(0.5, bNoise(bP * vec2(9.0, 210.0)), clamp(1.4 - bPix / 0.004, 0.0, 1.0)) * 0.6 + bNoise(bP * vec2(1.1, 34.0)) * 0.4;
// Kratzer: lange feine Linien in zwei Richtungen, nur stellenweise
vec2 bK1 = mat2(0.995, 0.09, -0.09, 0.995) * bP, bK2 = mat2(0.94, -0.34, 0.34, 0.94) * bP;
float bKr = smoothstep(0.90, 0.985, bNoise(bK1 * vec2(1.7, 160.0))) * smoothstep(0.45, 0.7, bNoise(bP * 1.3 + 9.0)) + smoothstep(0.93, 0.99, bNoise(bK2 * vec2(2.6, 190.0))) * smoothstep(0.5, 0.75, bNoise(bP * 1.9 + 31.0));
bKr = clamp(bKr, 0.0, 1.0) * clamp(1.5 - bPix / 0.006, 0.0, 1.0);
float bFuge = smoothstep(0.47, 0.30, bH);
float bLauf = smoothstep(0.52, 0.80, bNoise(vec2(bP.x * 0.8, bP.y * 7.0) + 5.0)) * smoothstep(0.35, 0.65, bWolke);
float bSchmutz = max(smoothstep(0.88, 0.35, bEcke) * mix(0.55, 1.0, smoothstep(0.25, 0.6, bFein)), bFuge);
bSchmutz = max(bSchmutz, bLauf * 0.12);
float bHell = bTon * 0.62 + 0.40 + bWolke * 0.14 + (bSchliff - 0.5) * 0.10 + bKr * 0.14;
vec3 bCol = vec3(bHell, bHell * 1.012, bHell * 1.03);
bCol = mix(bCol, vec3(0.045, 0.040, 0.036), bSchmutz * 0.90);
// Lackreste: Der Lack hält, wo das Feld über dem Rauschen liegt; am Rand schaut die helle Grundierung hervor
float bQ = bFbm(bP * vec2(1.9, 3.4)) * 0.95 + bNoise(bP * vec2(2.2, 46.0)) * 0.16 + bNoise(bP * 38.0) * 0.12 - 0.16;
float bD = bRest - bQ, bAa = max(fwidth(bD), 0.006), bLack = smoothstep(0.0, bAa, bD) * step(0.02, bRest);
float bRand = (smoothstep(-0.035, -0.02, bD) - bLack) * step(0.05, bRest);
bCol = mix(bCol, vec3(0.31, 0.30, 0.28), clamp(bRand, 0.0, 1.0) * 0.6);
vec3 bGelb = vec3(0.62, 0.35, 0.028) * mix(0.72, 1.08, bFein) * mix(1.0, 0.55, bSchmutz * 0.8);
bCol = mix(bCol, bGelb, bLack);
float bMatt = smoothstep(0.76, 0.92, bM.r) * mix(1.0, smoothstep(0.24, 0.36, bFein + 0.10 * bSchliff), 0.85);
bCol = mix(bCol, vec3(0.020, 0.021, 0.022) * mix(0.8, 1.5, bFein), bMatt);
diffuseColor.rgb = bCol; float bNicht = max(bLack, bMatt);
`;
const RAU = /* glsl */ `
#include <roughnessmap_fragment>
roughnessFactor = 0.33 - bTon * 0.30 + smoothstep(0.35, 0.75, bFein) * 0.06 + bSchliff * 0.07 + bKr * 0.12 + bLauf * 0.04;
roughnessFactor = clamp(max(roughnessFactor + bSchmutz * 0.35, bNicht * mix(0.42, 0.62, bFein)), 0.06, 1.0);
`;
const METALL = /* glsl */ `
#include <metalnessmap_fragment>
metalnessFactor = 1.0 - max(bNicht, bSchmutz * 0.6);
`;
const NORMALE = /* glsl */ `
#include <normal_fragment_maps>
{ // Höhe wie eine Bump-Map auf der Fläche (Fugen vertieft, Nieten erhaben, Lackkante 0,2 mm), dazu leichte Beulen im Blech
  vec2 bx = dFdx(vBm), by = dFdy(vBm); float bNah = clamp(1.5 - bPix / 0.02, 0.0, 1.0);
  vec2 dH = vec2(bHoehe(vBm + bx) - bH, bHoehe(vBm + by) - bH) * 0.010 * bNah;
  dH += vec2(dFdx(bLack), dFdy(bLack)) * 0.0003 * bNah;
  float bB = (bNoise(bP * 1.9) + 0.5 * bNoise(bP * 4.7)) * 0.0022; dH += vec2(dFdx(bB), dFdy(bB));
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }
`;
const LICHT = /* glsl */ `
#include <lights_fragment_maps>
#if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
{ vec3 bR = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); float bW = mix(0.05, 0.45, roughnessFactor), bY = bR.y;
  float bL = max(dot(iblIrradiance, vec3(0.2126, 0.7152, 0.0722)) * RECIPROCAL_PI, bmGrund);
  float bO = smoothstep(-bW, bW, bY + 0.02), bHz = exp(-pow(max(bY, 0.0) / (0.20 + bW), 2.0)) * bO;
  vec3 bS = mix(vec3(0.10, 0.10, 0.11), mix(vec3(0.62, 0.74, 0.92), vec3(0.30, 0.42, 0.62), smoothstep(0.1, 0.9, bY)), bO) + vec3(1.5, 1.45, 1.35) * bHz;
  // Der Nebel färbt Metall sonst knallig grün oder violett: Farbe zurücknehmen; am Boden (eigene Umgebung mit Himmel und Gelände) reicht wenig Zusatz
  radiance = mix(vec3(dot(radiance, vec3(0.2126, 0.7152, 0.0722))), radiance, 0.40);
  radiance = mix(radiance, radiance * 0.45 + bS * bL * 1.6, bmHimmel); }
#endif
`;
/** übrige blanke Stahlteile desselben Schiffs (Lippen, Rohre, Rahmen): gleiche Spiegelung, sonst unverändert */
export function spiegelStahl(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = sh => { sh.uniforms.bmHimmel = BM.himmel; sh.uniforms.bmGrund = BM.grund; sh.fragmentShader = 'uniform float bmHimmel, bmGrund;\n' + sh.fragmentShader.replace('#include <lights_fragment_maps>', LICHT).replace('#include <lights_fragment_end>', ENDE); };
  m.customProgramCacheKey = () => 'spiegelStahl';
}
export function blankmetall(m: THREE.MeshStandardMaterial) {
  if (!BM.hoehe.value) { BM.hoehe.value = leer(128, 128, 128); BM.maske.value = leer(110, 255, 0); }
  m.envMapIntensity = 1;
  m.onBeforeCompile = sh => {
    laden(); sh.uniforms.bmHoehe = BM.hoehe; sh.uniforms.bmMaske = BM.maske; sh.uniforms.bmHimmel = BM.himmel; sh.uniforms.bmGrund = BM.grund;
    sh.vertexShader = 'varying vec2 vBm;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvBm = uv;');
    sh.fragmentShader = PARS + sh.fragmentShader.replace('#include <color_fragment>', FARBE).replace('#include <roughnessmap_fragment>', RAU).replace('#include <metalnessmap_fragment>', METALL)
      .replace('#include <normal_fragment_maps>', NORMALE).replace('#include <lights_fragment_maps>', LICHT).replace('#include <lights_fragment_end>', ENDE);
  };
  m.customProgramCacheKey = () => 'blankmetall';
}
