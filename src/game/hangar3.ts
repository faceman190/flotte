// Hangar der Bastion, dritte Runde (docs/hangar.md): Material und Lader. Eigene Fassung des Lichtraums 2, nur für die Halle:
// - Oberflächen aus zwei Bilderstapeln (Texture-Arrays) statt aus Rauschen: „Fein“ (Lack, Blech, Beschichtung …, 1 bis 3 m je Kachel) und
//   „Tafel“ (Platten mit Fugen, Schrauben, Luken, 6 m je Kachel, je Kachel gewürfelt und gedreht). Aufgelegt nach der Lage im Raum, ohne Abwicklung.
// - gebackenes Licht mit Richtung: Neben der Lichtkarte (h3_…_lit) liegt eine halb so große Karte der Neigung (h3_…_dir). Fugen und Schrauben
//   fangen damit das Licht der Hallenlampen auf der richtigen Seite, dazu ein Glanzlicht aus derselben Richtung.
// - Raumspiegelung auf die Hallenwände bezogen (Kasten), dadurch liegen die Lampen im Boden dort, wo sie hängen.
// - ein Netz je Teil: Der Eckpunkt trägt die Nummer seines Materials (Alpha = Nummer × 2 + Fase), die Werte stehen in einem kleinen Zahlenbild.
// Seit 23.12.2026 nimmt auch Deck 3 (Teile schleuse … kantine, asset-src/neu/bastion/d4, docs/deck3.md) dieses Material: dieselben Bilderstapel mit
// ein paar Lagen mehr, dazu ein zweites Blatt Aufkleber und Schirme und je Raum ein eigener Kasten für die Spiegelung.
// Lage im Shader wie in Blender: x wie im Spiel, y = −z des Spiels, z oben.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface H3Mesh { geo: THREE.BufferGeometry; mat: THREE.Material; mw: THREE.Matrix4; tris: number }
export interface H3Room { name: string; cells: number[][]; meshes: H3Mesh[]; env: THREE.Texture | null; keep: boolean; tex: THREE.Texture[]; mats: THREE.MeshStandardMaterial[] }
interface H3Spec { art: string; col: number[]; rough: number; metal: number; fein: number; fm: number; tafel: number; tn: number; tp: number[]; wear: number; dirt: number; var: number; nrm: number; rk: number; emit?: number[]; es?: number; fern?: number }
interface H3Json { teile: { name: string; lit: string; dir: string; kasten?: number[][]; probe?: number[] }[]; blatt2?: [string, string];  boden: number[]; mats: Record<string, H3Spec>; liste: string[]; bloecke: number[][]; fein: string[]; tafel: string[] }
export interface H3Dep { renderer: THREE.WebGLRenderer; env: THREE.Texture; glass: THREE.MeshStandardMaterial; low: boolean; lights: string; glowMax: number; u: Record<string, { value: any }>; ausblick?: () => THREE.Material }

// Zum Einstellen im Testfenster: Relief der Feinschicht und der Tafeln, Stärke der Lichtrichtung, des Glanzlichts, der Spiegelung, Bezugslicht der Spiegelung, (frei), Dunst
export const HALLENSCHATTEN = 100;      // halbe Kante der Schattenkarte (m): die ganze Halle
export const h3Tune = { value: new THREE.Vector4(1, 1, 1, 0.55) }, h3Tune2 = { value: new THREE.Vector4(1.2, 0.35, 1, 0.5) };
const V3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const V4 = (x: number, y: number, z: number, w: number) => new THREE.Vector4(x, y, z, w);
const tex = (k: string) => { const u = (window as any).TEXDATA?.[k] as string | undefined; if (!u) throw new Error('Bild fehlt: ' + k); return u; };
const pause = () => new Promise<void>(r => setTimeout(r, 0));

// ---------- Bilderstapel ----------
// Die Bilder liegen als graue Mosaike auf dem Server (jeder Kanal ein eigenes Feld: WebP halbiert sonst die Auflösung der Farbanteile und damit
// die der Normalen). Zusammengesetzt wird auf der Grafikkarte: je Lage ein Zeichenaufruf, nichts wandert durch den Arbeitsspeicher.
async function bild(k: string) {
  const b = await fetch(tex(k)).then(r => { if (!r.ok) throw new Error('Bild nicht geladen: ' + k); return r.blob(); });
  const im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const t = new THREE.Texture(im as any); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return { t, frei: () => { t.dispose(); im.close(); } };
}
function stapel(r: THREE.WebGLRenderer, s: number, n: number, rg: boolean, aniso: number) {
  // Achtung: three 0.170 legt für dieses Ziel ein eigenes Bild an und übergeht dabei alle Angaben im Aufruf. Ohne die Zeile darunter gelten
  // „nächster Bildpunkt“ und „am Rand festhalten“: Jede Fläche jenseits des ersten Meters zeigt dann nur noch Streifen.
  const rt = new THREE.WebGLArrayRenderTarget(s, s, n, { depthBuffer: false }), t = rt.texture;
  Object.assign(t, { format: rg ? THREE.RGFormat : THREE.RGBAFormat, type: THREE.UnsignedByteType, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace, anisotropy: Math.min(aniso, r.capabilities.getMaxAnisotropy()) });
  return rt;
}
const QUAD = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), undefined as any); QUAD.frustumCulled = false;
const KAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function lage(r: THREE.WebGLRenderer, rt: THREE.WebGLArrayRenderTarget, i: number, m: THREE.ShaderMaterial, t: THREE.Texture, kacheln: [number, number], felder: number[]) {      // felder: je Ausgabekanal die Nummer des Mosaikfelds
  m.uniforms.t.value = t; m.uniforms.k.value.set(kacheln[0], kacheln[1]); m.uniforms.f.value.set(felder[0], felder[1], felder[2] ?? 0, felder[3] ?? 0);
  const alt = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; QUAD.material = m; r.setRenderTarget(rt, i); r.render(QUAD, KAM); r.setRenderTarget(alt); r.autoClear = ac;
}
function stufen(r: THREE.WebGLRenderer, rt: THREE.WebGLArrayRenderTarget) {      // Verkleinerungsstufen aller Lagen (three rechnet sie für Bilderstapel nicht selbst)
  const gl = r.getContext() as WebGL2RenderingContext, g = (r.properties.get(rt.texture) as any).__webglTexture as WebGLTexture;
  r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, g); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); r.state.unbindTexture();
}
// Halle und Deck teilen sich die Stapel: Wer zuerst lädt, legt sie an; die kürzere Liste ist der Anfang der längeren (gleiche Nummern der Lagen)
type Stapel = { FA: THREE.Texture; FB: THREE.Texture; TA: THREE.Texture; TB: THREE.Texture };
let STAPEL: { fein: string[]; tafel: string[]; p: Promise<Stapel> } | null = null;
function stapelHolen(D: H3Dep, fein: string[], tafel: string[]): Promise<Stapel> {
  const passt = (a: string[], b: string[]) => a.every((k, i) => b[i] === k);
  if (STAPEL && passt(fein, STAPEL.fein) && passt(tafel, STAPEL.tafel)) return STAPEL.p;
  const p = stapelLaden(D, fein, tafel), q = { fein, tafel, p }; STAPEL = q; p.catch(() => { if (STAPEL === q) STAPEL = null; }); return p;
}
async function stapelLaden(D: H3Dep, fein: string[], tafel: string[]) {
  const r = D.renderer, h = D.low ? 2 : 1, FA = stapel(r, 1024 / h, fein.length, false, 8), FB = stapel(r, 1024 / h, fein.length, true, 4), TA = stapel(r, 2048 / h, tafel.length, false, 8), TB = stapel(r, 1024 / h, tafel.length, true, 4);
  // Bei halber Größe mittelt der Zugriff zwischen vier Bildpunkten (Abtastung genau auf der Ecke). Der Rand des Felds wird eingehalten.
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, k: { value: new THREE.Vector2() }, f: { value: V4(0, 0, 0, 0) } },
    vertexShader: 'out vec2 u; void main() { u = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision highp float; uniform sampler2D t; uniform vec2 k; uniform vec4 f; in vec2 u; layout(location = 0) out vec4 o;
      float g(float i) { vec2 z = vec2(textureSize(t, 0)) / k, a = clamp(u * z, vec2(0.5), z - 0.5); return texture(t, (vec2(mod(i, k.x), floor(i / k.x)) * z + a) / (k * z)).r; }
      void main() { o = vec4(g(f.x), g(f.y), g(f.z), g(f.w)); }` });
  for (let i = 0; i < fein.length; i++) { const b = await bild('h3_fein_' + fein[i]); lage(r, FA, i, m, b.t, [3, 2], [0, 1, 2, 3]); lage(r, FB, i, m, b.t, [3, 2], [4, 5]); b.frei(); await pause(); }
  for (let i = 0; i < tafel.length; i++) {
    const [a, b] = await Promise.all([bild('h3_tafel_' + tafel[i]), bild('h3_tafelm_' + tafel[i])]);
    lage(r, TA, i, m, a.t, [2, 2], [0, 1, 2, 3]); lage(r, TB, i, m, b.t, [2, 1], [0, 1]); a.frei(); b.frei(); await pause();
  }
  for (const q of [FA, FB, TA, TB]) stufen(r, q);
  m.dispose(); return { FA: FA.texture, FB: FB.texture, TA: TA.texture, TB: TB.texture };
}

// ---------- Material ----------
const KOPF = `
varying vec3 vP; varying vec3 vNb; varying vec3 vX; varying vec3 vY; varying vec3 vZ; centroid varying vec2 vLm;
flat varying vec4 m0; flat varying vec4 m1; flat varying vec4 m2; flat varying vec4 m3; flat varying vec4 m4; flat varying float vKante;
`;
// Ausrichtung im Blickraum: vX, vY, vZ sind die Achsen der Halle (Blender)
const VERT = `vP = vec3(position.x, -position.z, position.y); vNb = vec3(normal.x, -normal.z, normal.y);
vX = normalMatrix * vec3(1.0, 0.0, 0.0); vY = normalMatrix * vec3(0.0, 0.0, -1.0); vZ = normalMatrix * vec3(0.0, 1.0, 0.0);
#ifdef H3_BODEN
vLm = vec2((vP.x - h3Boden.x) / h3Boden.z, 1.0 - (vP.y - h3Boden.y) / h3Boden.w);
#else
vLm = uv;
#endif
#ifdef H3_DECAL
#ifndef H3_BODEN
vLm = vec2(-1.0);
#endif
vUvD = uv;
#endif
#ifdef USE_COLOR_ALPHA
{ int c = int(color.a * 255.0 + 0.5), i = c / 2; vKante = float(c - i * 2); m0 = texelFetch(h3Mat, ivec2(0, i), 0); m1 = texelFetch(h3Mat, ivec2(1, i), 0); m2 = texelFetch(h3Mat, ivec2(2, i), 0); m3 = texelFetch(h3Mat, ivec2(3, i), 0); m4 = texelFetch(h3Mat, ivec2(4, i), 0); }
#endif
`;
const FKOPF = KOPF + `
uniform float bkLight; uniform float lmCap; uniform float lmShadeK; uniform float lmSpec; uniform float l2Dbg;
uniform sampler2D h3Lit; uniform sampler2D h3Dir; uniform vec4 h3T; uniform vec4 h3U;
uniform mediump sampler2DArray h3FA; uniform mediump sampler2DArray h3FB; uniform mediump sampler2DArray h3TA; uniform mediump sampler2DArray h3TB;
#ifdef H3_DECAL
varying vec2 vUvD; uniform sampler2D h3Dec;
#endif
float h3h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
uniform vec3 h3Min; uniform vec3 h3Max; uniform vec3 h3Probe;      // Kasten der Raumspiegelung und Ort ihrer Aufnahme
`;
// Farbe, Rauheit, Metall und Relief aus den Bilderstapeln
const FARBE = `
vec3 h3N = normalize(vNb), h3an = abs(h3N), h3Px = dFdx(vP), h3Py = dFdy(vP); vec2 q, qx, qy, h3o; vec3 h3Tv, h3Bv; bool h3up = false;
if (h3an.z >= h3an.x && h3an.z >= h3an.y) { q = vP.xy; qx = h3Px.xy; qy = h3Py.xy; h3Tv = vX; h3Bv = vY; h3o = m3.zw; h3up = true; }
else if (h3an.x >= h3an.y) { q = vP.yz; qx = h3Px.yz; qy = h3Py.yz; h3Tv = vY; h3Bv = vZ; h3o = vec2(m3.w, 0.0); }
else { q = vP.xz; qx = h3Px.xz; qy = h3Py.xz; h3Tv = vX; h3Bv = vZ; h3o = vec2(m3.z, 0.0); }
float h3d = length(vViewPosition), h3pw = max(length(h3Px), length(h3Py)); vec3 h3alb; float h3rough, h3metal; vec2 h3n = vec2(0.0); float h3a = 1.0;
#ifdef H3_DECAL
{ vec4 t = texture2D(h3Dec, vUvD); h3alb = t.rgb; h3a = t.a; h3rough = 0.52; h3metal = 0.0; }
#else
{
  vec3 fu = vec3(q * m2.y, m2.x); vec4 fa = textureGrad(h3FA, fu, qx * m2.y, qy * m2.y); vec2 fb = textureGrad(h3FB, fu, qx * m2.y, qy * m2.y).rg;
  // große und mittlere Flecken: dasselbe Schmutzbild (Lage 8, ohne Richtung), stark vergrößert; je 0 bis 1, im Mittel etwa 0,35
  float gr = smoothstep(0.0, 0.42, textureGrad(h3FB, vec3(q * 0.043 + 0.37, 8.0), qx * 0.043, qy * 0.043).g), gr2 = smoothstep(0.0, 0.42, textureGrad(h3FB, vec3(q.yx * 0.093 + 0.11, 8.0), qx.yx * 0.093, qy.yx * 0.093).g), gr3 = smoothstep(0.02, 0.32, textureGrad(h3FB, vec3(q * 0.61 + 0.19, 8.0), qx * 0.61, qy * 0.61).g);
  float val = fa.a * 2.0, ro = fa.b - 0.5, W = fb.r, Dt = fb.g; h3n = (fa.rg * 2.0 - 1.0) * m2.z * h3T.x;
  if (m3.x >= 0.0) {
    vec2 tq = (q + h3o) / 6.0, id = floor(tq), f = tq - id, gx = qx / 6.0, gy = qy / 6.0; float h = h3h(id + m3.x * 13.0 + (h3up ? 0.0 : 71.0)), v = floor(h * m3.y * 0.9999), r2 = fract(h * 57.31); mat2 R = mat2(1.0);
    if (h3up) { float k = floor(r2 * 4.0); R = k < 1.0 ? mat2(1.0) : k < 2.0 ? mat2(0.0, 1.0, -1.0, 0.0) : k < 3.0 ? mat2(-1.0, 0.0, 0.0, -1.0) : mat2(0.0, -1.0, 1.0, 0.0); } else if (r2 > 0.5) R = mat2(-1.0, 0.0, 0.0, 1.0);
    vec3 tu = vec3(R * (f - 0.5) + 0.5, m3.x + v); vec4 ta = textureGrad(h3TA, tu, R * gx, R * gy); vec2 tb = textureGrad(h3TB, tu, R * gx, R * gy).rg;
    val *= ta.a * 2.0 * (1.0 + (h3h(floor((q + h3o) / (h3up ? 3.0 : 6.0)) + 5.0) - 0.5) * (h3up ? (m2.x > 8.5 ? 0.13 : 0.34) : 0.12));      // jede Platte eine Spur heller oder dunkler (Terrazzo, Holz und Teppich des Decks ruhiger)
    ro += ta.b - 0.5; W = max(W, tb.r); Dt = max(Dt * 0.7, tb.g); h3n += (ta.rg * 2.0 - 1.0) * R * h3T.y;
  }
  val *= 1.0 - (gr - 0.35) * m2.w * 0.42; ro += (gr - 0.35) * 0.30 * m2.w;
  float dz = h3up ? 0.0 : (1.0 - smoothstep(0.0, 1.1, vP.z)) * 0.35; float D = clamp((Dt * 0.85 + (gr2 - 0.35) * 0.32 + (gr3 - 0.4) * 0.10 + dz) * m1.w, 0.0, 0.9);
  h3alb = m0.rgb * val; h3rough = m1.x + ro * m1.y; h3metal = m0.a;
  #ifdef H3_FARBE
  // abgefahrene Bodenfarbe: fehlt, wo die Beschichtung blank ist, an Fugen und in großen Flecken
  h3a = clamp(1.02 - smoothstep(0.30, 0.62, W * 0.7 + (0.53 - fa.a) * 1.6 + gr3 * 0.34 + (gr2 - 0.35) * 0.42 + (gr - 0.35) * 0.25) * m1.z * 0.85, 0.0, 0.97); D *= 0.75;
  #else
  // blankes Metall: Macken aus den Bildern und Abrieb an den Fasen (vom Rauschen ausgefranst, in der Ferne aus)
  float e = vKante * smoothstep(0.30, 0.75, gr3 * 0.75 + gr2 * 0.4) * (1.0 - smoothstep(14.0, 46.0, h3d)), w = clamp(max(W, e * 0.85) * m1.z, 0.0, 1.0) * (1.0 - m0.a);
  h3alb = mix(h3alb, vec3(0.34, 0.33, 0.315) * (0.55 + 0.45 * val), w); h3metal = mix(h3metal, 0.85, w); h3rough = mix(h3rough, 0.38, w * 0.8);
  if (m0.a > 0.5) h3alb *= 0.85 + 0.3 * W;
  #endif
  h3alb = mix(h3alb, vec3(0.030, 0.027, 0.023), D * 0.72); h3rough = mix(h3rough, 0.72, D * 0.6); h3metal *= 1.0 - D * 0.7;
}
#endif
h3rough = clamp(h3rough, 0.12, 0.95);
`;
// Schatten von Schiffen und Figuren auf dem Boden (seit 23.12.2026): Das Richtungslicht des Spiels steht in der Halle senkrecht darüber (engine.ts
// hallenLicht), hier zählt nur seine Schattenkarte. Je höher der Körper über dem Boden, desto weicher und schwächer: Die Halle hat viele Lampen.
const SCHATTEN = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
if (receiveShadow && h3an.z > 0.8) {
  const float M = 1.0 / ${2 * HALLENSCHATTEN}.0, T = 1.0 / 2390.0;      // ein Meter in der Karte, in der Tiefe
  vec3 c = vDirectionalShadowCoord[0].xyz / vDirectionalShadowCoord[0].w; c.z += 0.55 * T;      // normalBias der Sonne zurücknehmen
  if (all(greaterThan(c, vec3(0.0))) && all(lessThan(c, vec3(1.0)))) {
    float w0 = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), n = 0.0, hs = 0.0;
    for (int i = 0; i < 12; i++) { float a = w0 + float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0) * 3.4; float t = c.z - unpackRGBAToDepth(texture2D(directionalShadowMap[0], c.xy + vec2(cos(a), sin(a)) * r * M)); if (t > 0.03 * T) { n += 1.0; hs += t; } }
    if (n > 0.0) {
      float h = hs / n / T, R = clamp(h * 0.42, 0.10, 4.5), s = 0.0;
      for (int i = 0; i < 20; i++) { float a = w0 + float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 20.0) * R; s += step(0.03 * T, c.z - unpackRGBAToDepth(texture2D(directionalShadowMap[0], c.xy + vec2(cos(a), sin(a)) * r * M))); }
      lmShade *= 1.0 - s / 20.0 * 0.92 / (1.0 + h * 0.012) * directionalLightShadows[0].shadowIntensity;
    }
  }
}
#endif
`;
const LICHT = `
#include <lights_fragment_end>
reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular *= lmSpec;
{
  vec3 I = vLm.x < -0.5 ? h3Vc : texture2D(h3Lit, vLm).rgb; I *= I; I = I / max(vec3(0.02), 1.0 - I);
  vec3 ref = h3an.z > 0.8 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0), T1 = normalize(cross(ref, h3N)), T2 = cross(h3N, T1); vec2 d = vLm.x < -0.5 ? vec2(T1.z, T2.z) * 0.6 : (texture2D(h3Dir, vLm).rg - 0.5) * 4.0; d *= h3T.z;
  vec3 nb = vec3(dot(normal, vX), dot(normal, vY), dot(normal, vZ)); float kl = clamp(dot(nb, h3N) + dot(d, vec2(dot(nb, T1), dot(nb, T2))), 0.08, 3.0);
  // Kleinteile mit Licht je Eckpunkt in der Ferne deckeln, sonst blitzen sie als Glitzerpunkte (wie im Lichtraum 2)
  if (vLm.x < -0.5) { float c = 4.0 / max(0.004, max(smoothstep(0.25, 1.2, h3pw), smoothstep(22.0, 42.0, h3d))); I *= min(1.0, c / max(0.001, max(I.r, max(I.g, I.b)))); }
  vec3 In = I * kl, R = h3alb * (1.0 - h3metal * 0.75) * In * bkLight;
  // Glanzlicht aus der Richtung des gebackenen Lichts
  vec3 Ld = normalize(h3N + T1 * d.x + T2 * d.y), Lv = normalize(vX * Ld.x + vY * Ld.y + vZ * Ld.z); float rr = material.roughness; material.roughness = max(rr, 0.30);
  R += BRDF_GGX(Lv, geometryViewDir, normal, material) * PI * min(I, vec3(2.0)) * saturate(dot(normal, Lv)) * h3T.w * (0.35 + 0.65 * min(1.0, length(d))) * bkLight; material.roughness = rr;
  // Schulter statt harter Grenze: Über 0,42 wächst die Helligkeit immer langsamer, Wandstrahler behalten so Farbe und Zeichnung
  float mx = max(0.001, max(R.r, max(R.g, R.b))), kn = 0.42 * lmCap, sp = 0.62 * lmCap; if (mx > kn) R *= (kn + sp * (1.0 - exp(-(mx - kn) / sp))) / mx;
  float hz = 1.0 - exp(-h3d * 0.006); totalEmissiveRadiance = R * lmShade * (1.0 - hz * h3U.w) + vec3(0.030, 0.040, 0.055) * hz * h3U.w;      // Dunst der Halle: Ferne etwas heller und kühler
  float occ = clamp(dot(I, vec3(0.3333)) / h3U.y, 0.0, 1.0); reflectedLight.indirectSpecular *= mix(0.12, 1.0, occ) * h3U.x * mix(0.35, 1.0, lmShade);
  if (l2Dbg > 0.5) { reflectedLight.indirectSpecular *= step(2.5, l2Dbg); reflectedLight.directSpecular *= step(2.5, l2Dbg); totalEmissiveRadiance = l2Dbg < 1.5 ? I * kl * 0.15 : l2Dbg < 2.5 ? h3alb : vec3(0.0); }
}`;
// Raumspiegelung, auf den Kasten der Halle bezogen: Strahl bis zur Wand, von dort zur Aufnahmestelle
const SPIEGEL = `
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
{
  vec3 rv = reflect(-geometryViewDir, geometryNormal); rv = normalize(mix(rv, geometryNormal, material.roughness * material.roughness)); vec3 rb = vec3(dot(rv, vX), dot(rv, vY), dot(rv, vZ)); rb += vec3(lessThan(abs(rb), vec3(1e-4))) * 1e-4;
  vec3 P = clamp(vP, h3Min + 0.01, h3Max - 0.01), t3 = max((h3Max - P) / rb, (h3Min - P) / rb); vec3 g = P + rb * min(t3.x, min(t3.y, t3.z)) - h3Probe; g = normalize(vX * g.x + vY * g.y + vZ * g.z);
  radiance += textureCubeUV(envMap, envMapRotation * inverseTransformDirection(g, viewMatrix), material.roughness).rgb * envMapIntensity;
}
#endif`;
function litMat(D: H3Dep, U: Record<string, { value: any }>, art: 'lit' | 'farbe' | 'decal', boden: boolean) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 1, vertexColors: true, envMap: D.env, envMapIntensity: 0.3 });
  m.userData.env = [D.env, 0.3, 0.9]; m.defines = { ...m.defines, ...(boden ? { H3_BODEN: 1 } : {}), ...(art === 'farbe' ? { H3_FARBE: 1 } : art === 'decal' ? { H3_DECAL: 1 } : {}) };
  if (art !== 'lit') { m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = art === 'decal' ? -2 : -1; m.polygonOffsetUnits = art === 'decal' ? -8 : -4; }
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, D.u, { h3T: h3Tune, h3U: h3Tune2 });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + KOPF + 'uniform highp sampler2D h3Mat; uniform vec4 h3Boden;\n#ifdef H3_DECAL\nvarying vec2 vUvD;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FKOPF)
      .replace('#include <color_fragment>', '#if defined( USE_COLOR_ALPHA ) || defined( USE_COLOR )\nvec3 h3Vc = vColor.rgb;\n#else\nvec3 h3Vc = vec3(0.4);\n#endif\n' + FARBE + (art === 'lit' ? '' : 'diffuseColor.a = h3a; if (h3a < 0.01) discard;\n'))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = h3rough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + h3Tv * h3n.x + h3Bv * h3n.y);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.diffuseColor = vec3(0.0); material.specularColor = mix(vec3(0.04), h3alb, h3metal); material.specularF90 = 1.0;')
      .replace('#include <lights_fragment_begin>', D.lights + (boden ? SCHATTEN : '')).replace('#include <lights_fragment_maps>', SPIEGEL).replace('#include <lights_fragment_end>', LICHT);
  };
  m.customProgramCacheKey = () => 'h3' + art + (boden ? 'b' : ''); m.name = 'h3_' + art; return m;
}
function glowMat(D: H3Dep, U: Record<string, { value: any }>) {      // Leuchten: Farbe und Stärke aus dem Zahlenbild; fern = Größe kleiner Leuchten (m), unter einem halben Bildpunkt aus
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, D.u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; flat varying vec4 m4; flat varying float vF; uniform highp sampler2D h3Mat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; { int i = int(color.a * 255.0 + 0.5) / 2; m4 = texelFetch(h3Mat, ivec2(4, i), 0); vF = texelFetch(h3Mat, ivec2(2, i), 0).w; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; flat varying vec4 m4; flat varying float vF; uniform float bkGlow; uniform float lmCap;')
      .replace('#include <color_fragment>', `float pw = max(length(dFdx(vP)), length(dFdy(vP))), fd = vF > 0.0 ? clamp((vF / max(pw, 1e-5) - 0.5) / 1.5, 0.0, 1.0) : 1.0; diffuseColor = vec4(m4.rgb * min(bkGlow * m4.a, ${D.glowMax.toFixed(2)} * lmCap / max(m4.r, max(m4.g, m4.b))) * mix(0.03, 1.0, fd), 1.0);`);
  };
  m.customProgramCacheKey = () => 'h3glow'; m.name = 'h3_glow'; return m;
}
function schirmMat(D: H3Dep, t: THREE.Texture) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, map: t, toneMapped: true });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, D.u); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float bkGlow; uniform float lmCap;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = min(diffuseColor.rgb * bkGlow * 1.5 + vec3(0.003, 0.006, 0.007), vec3(0.78 * lmCap));'); };
  m.customProgramCacheKey = () => 'h3schirm'; m.name = 'h3_schirm'; return m;
}

// ---------- Laden ----------
export async function loadHangar3(dj: string, mus: string[], D: H3Dep): Promise<{ rooms: H3Room[]; bloecke: number[][] }> {
  const ld = new THREE.TextureLoader(), gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), data = await fetch(dj).then(r => r.json()) as H3Json;
  const S = await stapelHolen(D, data.fein, data.tafel), gltfs = []; for (const u of mus) gltfs.push(await gl.loadAsync(u));      // nacheinander: nie zwei große Modelle zugleich auspacken
  const zahl = new Float32Array(5 * 4 * data.liste.length);
  data.liste.forEach((n, i) => { const p = data.mats[n], g = p.art === 'glow'; zahl.set([...p.col, p.metal, p.rough, p.rk, p.wear, p.dirt, p.fein, 1 / p.fm, p.nrm, g ? p.fern || 0 : p.var, p.tafel, p.tn, p.tp[0], p.tp[1], ...(p.emit || [0, 0, 0]), p.es || 0], i * 20); });
  const ZT = new THREE.DataTexture(zahl, 5, data.liste.length, THREE.RGBAFormat, THREE.FloatType); ZT.needsUpdate = true;
  const [dec, sch] = await Promise.all(['h3_decals', 'h3_schirme'].map(k => ld.loadAsync(tex(k)))), [dec2, sch2] = await Promise.all((data.blatt2 || []).map(k => ld.loadAsync(tex(k)))), deck = !!data.blatt2; for (const t of [dec, sch, dec2, sch2]) if (t) { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; }
  const SM = schirmMat(D, sch), SM2 = sch2 ? schirmMat(D, sch2) : SM, neuGlas = () => { const g = D.glass.clone(); g.userData.env = [D.env, g.envMapIntensity, 2.2]; return g; }, glasH = deck ? null : neuGlas(); const rooms: H3Room[] = [], by: Record<string, { set: Record<string, THREE.Material>; R: H3Room }> = {};
  for (const T of data.teile) {
    const [lit, dir] = await Promise.all([T.lit, T.dir].map(k => ld.loadAsync(tex(k))));
    for (const t of [lit, dir]) { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; if ((t.image as { width: number }).width > 2048) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.needsUpdate = true; }
    const U = { h3FA: { value: S.FA }, h3FB: { value: S.FB }, h3TA: { value: S.TA }, h3TB: { value: S.TB }, h3Mat: { value: ZT }, h3Dec: { value: dec }, h3Lit: { value: lit }, h3Dir: { value: dir }, h3Boden: { value: V4(data.boden[0], data.boden[1], data.boden[2], data.boden[3]) }, h3Min: { value: V3(T.kasten?.[0] || [-92, -112, 0]) }, h3Max: { value: V3(T.kasten?.[1] || [92, 50, 42]) }, h3Probe: { value: V3(T.probe || [0, -31, 6]) } }, bo = T.name === 'boden', glas = glasH || neuGlas();
    const set: Record<string, THREE.Material> = { lit: litMat(D, U, 'lit', bo), farbe: litMat(D, U, 'farbe', bo), decal: litMat(D, U, 'decal', bo), glow: glowMat(D, U), glass: glas, schirm: SM };
    if (dec2) { set.decal2 = litMat(D, { ...U, h3Dec: { value: dec2 } }, 'decal', bo); set.schirm2 = SM2; } if (D.ausblick) set.ausblick = D.ausblick();
    if (deck) for (const m of [set.lit, set.farbe, set.decal, set.decal2]) if (m) m.userData.env[2] = 0.8;
    const R: H3Room = { name: (deck ? '' : 'hangar_') + T.name, cells: [], meshes: [], env: null, keep: true, tex: [lit, dir], mats: [set.lit, set.farbe, set.decal, set.decal2, glas].filter(Boolean) as THREE.MeshStandardMaterial[] }; rooms.push(R); by[T.name] = { set, R };
  }
  for (const g of gltfs) {
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o: any) => {
      if (!o.isMesh) return;
      const own = (n: string) => by[n.replace(/__(dec|sch)2?$/, '')]; let a: THREE.Object3D | null = o; while (a && !own(a.name)) a = a.parent; if (!a) return;
      const q = own(a.name), k = String(o.material?.name || '').replace(/^ext_l3_/, ''), geo = o.geometry as THREE.BufferGeometry; geo.computeBoundingSphere();
      q.R.meshes.push({ geo, mat: q.set[k] || q.set.lit, mw: o.matrixWorld.clone(), tris: (geo.index ? geo.index.count : geo.attributes.position.count) / 3 });
    });
  }
  return { rooms, bloecke: data.bloecke };
}
