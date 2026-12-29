import * as THREE from 'three';
import { WB_FARBEN, type WbLack } from '../data/werkbank';

// =====================================================================================
// Lack der Waffenwerkbank (docs/werkbank.md). Grundlage ist die Farbmaske der Oberfläche (rot Hauptfarbe, grün Zweitfarbe, blau Kunststoff):
// Kratzer, blanke Kanten, Schrauben und Aufdrucke stehen nicht darin und bleiben deshalb unter jedem Lack sichtbar.
// Lackierte Zonen nehmen als Untergrund die graue Farbwelt der Firma, helle Lacke die helle (dort sind die Aufdrucke dunkel).
// Muster entstehen im Raum der Waffe (Attribut hwOrt, cm) und laufen so ohne Naht über alle Teile.
// =====================================================================================
export interface LackBilder { maske: THREE.Texture; dunkel: THREE.Texture; hell: THREE.Texture | null }
const lin = WB_FARBEN.map(([, h]) => new THREE.Color(h));
const lum = (c: THREE.Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
/** braucht dieser Lack den hellen Untergrund? */
export const lackHell = (l: WbLack) => lum(lin[l.f1 >= 0 ? l.f1 : l.f2] || lin[0]) > 0.3;
//             Rauheit, Metall, Glanzschicht
const ARTEN = [[0.66, 0.0], [0.42, 0.05], [0.13, 0.0], [0.3, 0.82], [0.36, 0.94]];

const KOPF = `uniform sampler2D hwMaske, hwGrund; uniform vec3 hwF1, hwF2, hwAn, hwLum; uniform vec4 hwArt; uniform float hwAlt; varying vec3 vHwOrt;
float hwH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hwN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hwH(i), hwH(i + vec3(1,0,0)), f.x), mix(hwH(i + vec3(0,1,0)), hwH(i + vec3(1,1,0)), f.x), f.y), mix(mix(hwH(i + vec3(0,0,1)), hwH(i + vec3(1,0,1)), f.x), mix(hwH(i + vec3(0,1,1)), hwH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float hwK(float v, float g){ float w = max(fwidth(v), 0.004); return smoothstep(g - w, g + w, v); }
// Fläche abwickeln: je nach ihrer Richtung von der Seite, von oben oder von vorn (Waben, Karbon)
vec2 hwFlach(vec3 p){ vec3 n = abs(cross(dFdx(p), dFdy(p))); return n.x > n.y && n.x > n.z ? p.zy : n.y > n.z ? p.xz : p.xy; }
// Anteil von Farbe 2 (x) und der dunklen dritten Farbe (y)
vec2 hwMuster(vec3 p, float m){
  if (m < 0.5) return vec2(0.0);
  if (m < 1.5) { vec3 q = p * vec3(0.24, 0.36, 0.36); float a = hwN(q) * 0.65 + hwN(q * 2.3 + 7.0) * 0.35, b = hwN(q * 1.2 + 31.0) * 0.65 + hwN(q * 2.7 + 11.0) * 0.35; return vec2(hwK(a, 0.52), hwK(b, 0.62)); }
  if (m < 2.5) { vec3 c = floor(p / 0.42), q = c * vec3(0.13, 0.2, 0.2); float r = hwH(c + 3.0) * 0.2; float a = hwN(q) * 0.8 + r, b = hwN(q * 1.3 + 19.0) * 0.8 + r; return vec2(step(0.52, a), step(0.62, b)); }
  if (m < 3.5) { vec3 n = vec3(0.0); float d1 = 9.0, id = 0.0; vec3 q = p * vec3(0.2, 0.3, 0.3), i = floor(q), f = fract(q);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 o = vec3(float(x), float(y), float(z)), h = i + o; vec3 r = o + vec3(hwH(h), hwH(h + 13.1), hwH(h + 27.7)) - f; vec3 ar = abs(r); float d = ar.x * 0.9 + ar.y + ar.z * 0.8; if (d < d1) { d1 = d; id = hwH(h + 5.3); } }
    return vec2(step(0.42, id), step(0.74, id)); }
  if (m < 4.5) { float w = hwN(p * vec3(0.28, 0.42, 0.42)) * 2.6 + hwN(p * 1.1) * 0.6; float s = sin((p.x + p.y * 0.55 + w * 1.5) * 1.55); return vec2(hwK(s, 0.1 + 0.5 * hwN(p * 0.5 + 40.0)), 0.0); }
  if (m < 5.5) { vec2 q = hwFlach(p) / 1.15, r = vec2(1.0, 1.7320508), h = r * 0.5, a = mod(q, r) - h, b = mod(q - h, r) - h, g = dot(a, a) < dot(b, b) ? a : b; g = abs(g); return vec2(hwK(max(dot(g, normalize(r)), g.x), 0.43), 0.0); }
  if (m < 6.5) { vec2 q = hwFlach(p) * 3.4, c = floor(q); float k = mod(c.x + c.y, 2.0); vec2 f = fract(q) - 0.5; float w = clamp(1.6 - length(fwidth(q)) * 1.2, 0.0, 1.0); return vec2(mix(0.5, k, w) * (0.62 + 0.38 * (k > 0.5 ? cos(f.x * 3.0) : cos(f.y * 3.0))), 0.0); }
  if (m < 7.5) return vec2(smoothstep(-34.0, 12.0, p.x + (hwN(p * 0.9) - 0.5) * 1.5), 0.0);
  if (m < 8.5) return vec2(0.0);
  float s = p.x + p.y * 0.9; return vec2(hwK(abs(fract(s / 5.2) - 0.5) * 2.0, 0.5), 0.0);
}
`;
const FARBE = `
  vec4 hwT = texture2D(map, vMapUv); vec3 hwG = texture2D(hwGrund, vMapUv).rgb, hwM = texture2D(hwMaske, vMapUv).rgb;
  float hwBlank = 0.0, hwDeck = 0.0; vec2 hwMu = hwMuster(vHwOrt, hwArt.w);
  { vec3 an = hwAn; float s = clamp(hwM.r + hwM.g + hwM.b, 0.0, 1.0); vec3 anteil = hwM / max(hwM.r + hwM.g + hwM.b, 0.02);
    vec3 weich = texture2D(hwMaske, vMapUv, 3.6).rgb; float kante = clamp((1.0 - (weich.r + weich.g + weich.b)) * 2.3, 0.0, 1.0);
    float neu = max(0.0, 0.3 - hwAlt) / 0.3, alt = pow(max(0.0, hwAlt - 0.334) / 0.666, 0.75);
    float n = hwN(vHwOrt * 2.3) * 0.5 + hwN(vHwOrt * 6.1 + 9.0) * 0.32 + hwN(vHwOrt * 17.0) * 0.18;
    float s2 = mix(s, smoothstep(0.02, 0.4, s), neu * step(0.02, s)), ab = alt * smoothstep(0.0, 0.1, kante * 0.62 + n * 0.75 - (1.13 - alt * 0.52)) * step(0.04, s);
    hwBlank = ab * (1.0 - anteil.b); s2 *= 1.0 - ab;
    float la = dot(hwG, vec3(0.2126, 0.7152, 0.0722)); vec3 rel = clamp(vec3(la) / hwLum, 0.45, 1.8); float det = dot(rel, anteil); det = mix(det, 1.0, 0.35 + 0.4 * neu);
    vec3 drei = mix(hwF1, hwF2, 0.5) * 0.34, f1 = mix(mix(hwF1, hwF2, hwMu.x), drei, hwMu.y);
    if (hwArt.w > 7.5 && hwArt.w < 8.5) { float nv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); f1 = mix(hwF2, hwF1, smoothstep(0.35, 0.95, nv)); }
    float hatMuster = step(0.5, hwArt.w); vec3 f2 = mix(hwF2, f1, hatMuster);
    vec3 lack = f1 * anteil.r + f2 * (anteil.g + anteil.b); lack = mix(lack, lack * 0.9 + 0.035, step(0.5, hwArt.y));      // Metalllacke spiegeln auch in Schwarz;  mit Muster läuft es über alle Flächen, sonst zwei Farben
    hwDeck = s2 * dot(anteil, an);
    vec3 werk = hwT.rgb * hwLum2; float frei = step(0.5, hwAn.x + hwAn.y + hwAn.z);
    vec3 grund = mix(werk, hwG, max(dot(anteil, an), step(s, 0.03) * frei));
    vec3 blank = mix(vec3(0.30, 0.30, 0.315), vec3(0.42, 0.42, 0.43), n), hellk = grund * 1.5 + 0.02;
    diffuseColor.rgb *= mix(mix(grund, lack * det, hwDeck), mix(hellk, blank, step(0.5, 1.0 - anteil.b)), ab);
  }`;
const RAU = `
  { float alt = roughnessFactor; vec2 a = hwArt.xy; float fein = hwN(vHwOrt * 26.0);
    float k = hwArt.w > 5.5 && hwArt.w < 6.5 ? mix(0.75, 1.15, hwMu.x) : 1.0;
    roughnessFactor = mix(alt, clamp(a.x * k * mix(1.0, alt / 0.42, 0.45) + (fein - 0.5) * 0.05, 0.05, 1.0), hwDeck); roughnessFactor = mix(roughnessFactor, 0.34, hwBlank); }`;
const MET = `
  metalnessFactor = mix(metalnessFactor, hwArt.y, hwDeck); metalnessFactor = mix(metalnessFactor, 0.92, hwBlank);
  if (hwArt.y > 0.5 && hwArt.y < 0.95) diffuseColor.rgb *= 1.0 + hwDeck * 0.55 * (hwH(floor(vHwOrt * 90.0)) - 0.4) * clamp(1.4 - length(fwidth(vHwOrt)) * 60.0, 0.0, 1.0);      // Flitter`;

/** Uniforms für eine Zone. werkFaktor: Dämpfung der hellen Farbwelten. Ohne Farbe bleibt nur die Abnutzung. */
export function lackUniforms(l: WbLack, abnutzung: number, b: LackBilder, werkFaktor: number) {
  const hell = !!b.hell && (l.f1 >= 0 || l.f2 >= 0) && lackHell(l), a = ARTEN[l.art] || ARTEN[1], f1 = l.f1 >= 0 ? lin[l.f1] : null, f2 = l.f2 >= 0 ? lin[l.f2] : null;
  const dunkler = (c: THREE.Color) => new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(0.42), v = (c: THREE.Color) => new THREE.Vector3(c.r, c.g, c.b);
  // Farbe nur für die Hauptflächen: Mit Muster braucht auch der Kunststoff eine, sonst behält er den Werkslack
  const m = l.muster > 0, F1 = f1 ? v(f1) : f2 ? v(f2) : new THREE.Vector3(), F2 = f2 ? v(f2) : f1 ? dunkler(f1) : new THREE.Vector3();
  return {
    hwMaske: { value: b.maske }, hwGrund: { value: hell ? b.hell : b.dunkel }, hwF1: { value: F1 }, hwF2: { value: F2 },
    hwAn: { value: new THREE.Vector3(f1 || (m && f2) ? 1 : 0, f2 || (m && f1) ? 1 : 0, f2 || (m && f1) ? 1 : 0) },
    hwLum: { value: hell ? new THREE.Vector3(0.53, 0.1, 0.052) : new THREE.Vector3(0.028, 0.048, 0.0175) }, hwLum2: { value: werkFaktor },
    hwArt: { value: new THREE.Vector4(a[0], a[1], 0, l.muster) }, hwAlt: { value: abnutzung / 9 },
  };
}
/** Shader eines Waffenstoffs um den Lack erweitern (nach dem Durchblick, handwaffen.ts) */
export function lackShader(s: any, u: ReturnType<typeof lackUniforms>) {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 hwOrt; varying vec3 vHwOrt;\nvoid main() {\n  vHwOrt = hwOrt;');
  s.fragmentShader = s.fragmentShader.replace('void main() {', KOPF + 'uniform float hwLum2;\nvoid main() {')
    .replace('#include <map_fragment>', FARBE).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + RAU).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + MET);
}
/** Ort jedes Punkts im Raum der Waffe (cm) am Netz ablegen; M: Netz → Waffe */
export function lackOrt(g: THREE.BufferGeometry, M: THREE.Matrix4) {
  if (g.getAttribute('hwOrt')) return;
  const p = g.getAttribute('position'), a = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }
  g.setAttribute('hwOrt', new THREE.BufferAttribute(a, 3));
}
