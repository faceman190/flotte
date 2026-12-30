import * as THREE from 'three';
import { scene, camera, renderer, bodyPass, BODY_LAYER } from '../core/engine';
import { rand, clamp } from '../core/util';
import { HW, HW_LEUCHT } from '../data/handwaffen';
import { ngSpawn } from './ngfx';

// =====================================================================================
// Schusseffekte der Handwaffen (seit 30.12.2026, docs/schusseffekte.md): Mündungsfeuer, Geschoss oder Strahl, Einschlag, Hülsen – je Bauart
// der Waffe eigene Bilder statt eines Leuchtstrichs für alle. Welche Waffe wie aussieht, steht in STIL; Aufsätze (Dämpfer, Bremsen, Fokus …)
// verändern den Stil in schussStil().
//
// Technik: vier Zeichenobjekte mit Instanzen, alle Formen rechnet der Shader (keine Bilder, nichts nachzuladen, keine Lichtquellen):
//  · BAND   Bänder von A nach B, zur Kamera gedreht: Leuchtspur, Strahl, Puls, Blitzstück, Funke, Erdbrocken, Rauchspur
//  · WENDEL Bänder mit 64 Stücken, die sich um ihre Achse winden (Spur der Schienenwaffe und des Präzisionslasers)
//  · BILD   Leuchtbilder: Schein, Feuerstern, Stichflamme (entlang einer Achse), Druckring, Strahlenkranz
//  · GLUT   Flecken auf der getroffenen Fläche: verbrannter Rand, glühende Mitte, die abkühlt
// Gemischt wird mit vorab multiplizierter Deckung: Deckung 0 leuchtet nur, Deckung 1 verdeckt. Werte über 1 überstrahlen im Bloom.
// =====================================================================================

export type Art = 'kugel' | 'schrot' | 'praezision' | 'pulver' | 'schiene' | 'strahl' | 'puls' | 'blitz' | 'splitter';
type Duesen = '' | 'seite' | 'oben' | 'kreuz' | 'kranz';
type Huelse = '' | 'klein' | 'mittel' | 'gross' | 'schrot';
export interface Stil {
  art: Art; farbe: THREE.Color; licht: THREE.Color; gross: number; rauch: number; tempo: number; dicke: number; dauer: number;
  huelse: Huelse; nach: number; mx: number; leise: boolean; duesen: Duesen; daempfer: boolean; gabel: boolean; weit: boolean; energie: boolean;
}
// gross: Mündungsfeuer · rauch: Schmauch · tempo: sichtbares Tempo in m/s (0 = sofort da) · dicke: halbe Breite in m · dauer: Nachleuchten in s ·
// nach: Sekunden bis zum Auswurf der Hülse (Repetierer)
type Grund = { art: Art; gross: number; rauch?: number; tempo?: number; dicke?: number; dauer?: number; huelse?: Huelse; nach?: number };
const STIL: Record<string, Grund> = {
  // Kolbrück: Patronen
  kp29: { art: 'kugel', gross: 0.72, rauch: 0.3, tempo: 260, huelse: 'klein' },
  km24: { art: 'kugel', gross: 0.8, rauch: 0.3, tempo: 280, huelse: 'klein' },
  ka68: { art: 'kugel', gross: 1, rauch: 0.45, tempo: 330, huelse: 'mittel' },
  kg86: { art: 'kugel', gross: 1.2, rauch: 0.6, tempo: 330, dicke: 0.024, huelse: 'mittel' },
  kf12: { art: 'schrot', gross: 1.5, rauch: 1, tempo: 230, dicke: 0.011, huelse: 'schrot', nach: 0.3 },
  ks86: { art: 'praezision', gross: 1.7, rauch: 1, tempo: 620, dicke: 0.03, dauer: 0.9, huelse: 'gross', nach: 0.34 },
  ke40: { art: 'schiene', gross: 1.5, rauch: 0.5, dicke: 0.045, dauer: 0.85 },
  // Voltmark: Energie
  vl15: { art: 'strahl', gross: 0.75, dicke: 0.024, dauer: 0.13 },
  vm35: { art: 'puls', gross: 0.8, tempo: 95, dicke: 0.05 },
  va60: { art: 'strahl', gross: 1, dicke: 0.03, dauer: 0.12 },
  vf90: { art: 'strahl', gross: 1.6, dicke: 0.022, dauer: 0.15 },
  vs300: { art: 'strahl', gross: 1.9, rauch: 0.4, dicke: 0.075, dauer: 0.6 },
  vg120: { art: 'strahl', gross: 0.95, dicke: 0.024, dauer: 0.075 },
  vb80: { art: 'blitz', gross: 1.5, dicke: 0.03, dauer: 0.2 },
  // Holtbrand: Schwarzpulver
  hr58: { art: 'pulver', gross: 1.15, rauch: 1.3, tempo: 230, dicke: 0.026 },
  hm32: { art: 'pulver', gross: 0.95, rauch: 0.7, tempo: 280, huelse: 'mittel' },
  hu38: { art: 'pulver', gross: 1.3, rauch: 1.5, tempo: 300, dicke: 0.026, huelse: 'gross', nach: 0.17 },
  hf16: { art: 'pulver', gross: 2, rauch: 2.4, tempo: 210, dicke: 0.011 },
  hl90: { art: 'pulver', gross: 2.3, rauch: 3, tempo: 420, dicke: 0.042, dauer: 1.1 },
  hg75: { art: 'pulver', gross: 1.15, rauch: 0.8, tempo: 300, dicke: 0.024, huelse: 'mittel' },
  // Baupläne ohne Firma
  sw: { art: 'splitter', gross: 1, tempo: 120, dicke: 0.022 },
  k12: { art: 'strahl', gross: 0.6, dicke: 0.016, dauer: 0.1 },      // ohne Waffe: der Schneidbrenner
  gw: { art: 'kugel', gross: 1.1, rauch: 1.8, tempo: 100 },      // Granatwerfer unter dem Lauf: nur das Mündungsfeuer, das Geschoss fliegt in granatwerfer.ts
};
const FEUER = '#ff8a34', PULVER = '#ff7a1c';
const stile = new Map<string, Stil>();
/** Stil einer Waffe: vm = Kennung des Waffenmodells (viewModelId), col = Schussfarbe aus der Waffentabelle */
export function schussStil(vm: string, col = '#ffd9a0'): Stil {
  const key = vm + col, alt = stile.get(key); if (alt) return alt;
  const w = HW[vm], fam = vm.split(/[_~]/)[0], g = STIL[fam] || STIL.ka68, legende = /^[a-z]+\d+_l$/.test(vm.split('~')[0]) && g.art === 'pulver';
  const teile = new Set((w?.aufsaetze || []).map((a: { teil: string }) => a.teil)), hat = (...t: string[]) => t.some(x => teile.has(x));
  const energie = g.art === 'strahl' || g.art === 'puls' || g.art === 'blitz' || g.art === 'schiene' || g.art === 'splitter';
  const farbe = new THREE.Color();
  if (g.art === 'schiene') farbe.set('#4f9dff');
  else if (energie) {      // Energie in der Farbe, in der auch die Zellen der Waffe leuchten
    const L = w && HW_LEUCHT[w.farbe]?.[0]; if (L) farbe.setRGB(L[0], L[1], L[2]); else farbe.set(col);
    const m = Math.max(farbe.r, farbe.g, farbe.b, 0.001); farbe.multiplyScalar(1 / m).lerp(new THREE.Color(1, 1, 1), 0.06);
  } else farbe.set(legende ? col : g.art === 'pulver' ? PULVER : FEUER);
  const daempfer = hat('schalldaempfer', 'daempfer');
  const S: Stil = {
    art: g.art, farbe, licht: farbe.clone().lerp(new THREE.Color(1, 0.86, 0.66), energie ? 0.12 : 0.3), gross: g.gross, rauch: g.rauch ?? 0.15, tempo: g.tempo ?? 0,
    dicke: g.dicke ?? 0.019, dauer: g.dauer ?? 0, huelse: g.huelse || '', nach: g.nach || 0, mx: w?.muendung?.[0] ?? 0.4, leise: daempfer, daempfer,
    duesen: '', gabel: hat('schockgabel'), weit: hat('streuer', 'trichter'), energie,
  };
  if (daempfer) { S.gross *= 0.3; S.rauch *= 0.55; }
  if (hat('feuerdaempfer')) { S.gross *= 0.55; S.duesen = 'kreuz'; }
  if (hat('kompensator')) S.duesen = 'oben';
  if (hat('muendungsbremse', 'schlitzbremse')) S.duesen = 'seite';
  if (hat('zinkenkrone')) S.duesen = 'kreuz';
  if (hat('brecherkrone')) S.duesen = 'kranz';
  if (g.art === 'praezision' && !S.duesen && !daempfer) S.duesen = 'seite';
  if (hat('trichter')) S.gross *= 1.3;
  if (hat('verstaerker')) { S.gross *= 1.35; S.dicke *= 1.25; }
  if (hat('fokus')) { S.dicke *= 0.8; S.dauer *= 1.25; }
  if (stile.size > 300) stile.clear();
  stile.set(key, S); return S;
}

// ---------- Zeichenobjekte ----------
const RAUSCH = `
float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return ns(p) * 0.55 + ns(p * 2.1 + 7.3) * 0.3 + ns(p * 4.3 + 1.7) * 0.15; }
vec3 glut(vec3 c, float f) { float g = f * f; return c * f * 0.9 + mix(c, vec3(1.0, 0.62, 0.25), 0.4) * g * 1.7 + vec3(1.0, 0.88, 0.66) * g * g * f * 3.2; }
`;
const ENDE = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
class Inst {
  geo = new THREE.InstancedBufferGeometry(); mesh: THREE.Mesh; n = 0; a: Record<string, THREE.InstancedBufferAttribute> = {};
  constructor(public max: number, base: THREE.BufferGeometry, attrs: Record<string, number>, vs: string, fs: string, order: number, def: Record<string, number> = {}, glut = false) {
    this.geo.index = base.index; this.geo.setAttribute('position', base.getAttribute('position'));
    for (const k in attrs) { const q = new THREE.InstancedBufferAttribute(new Float32Array(max * attrs[k]), attrs[k]); q.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(k, q); this.a[k] = q; }
    this.geo.instanceCount = 0;
    const m = new THREE.ShaderMaterial({
      uniforms: { uPx: PX }, vertexShader: vs, fragmentShader: fs, defines: def, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      polygonOffset: glut, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
    });
    this.mesh = new THREE.Mesh(this.geo, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.userData.sh = false; scene.add(this.mesh);
  }
  ende() { for (const k in this.a) { const q = this.a[k]; if (this.n) { q.needsUpdate = true; q.clearUpdateRanges(); q.addUpdateRange(0, this.n * q.itemSize); } } this.geo.instanceCount = this.n; }
}
const PX = { value: 0.0015 };
function streifen(seg: number) {
  const p: number[] = [], ix: number[] = [];
  for (let i = 0; i <= seg; i++) { p.push(-1, i / seg, 0, 1, i / seg, 0); if (i < seg) { const k = i * 2; ix.push(k, k + 1, k + 3, k, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
// iP: halbe Breite, Art, Alter 0..1, Zufall · iQ: Stärke, Halbmesser der Wendel, –, –
const BAND_VS = `
attribute vec3 iA; attribute vec3 iB; attribute vec3 iCol; attribute vec4 iP; attribute vec2 iQ; uniform float uPx;
varying vec2 vU; varying vec3 vC; varying vec4 vP; varying float vI; varying float vL;
void main() {
  float t = position.y; vec3 ax = iB - iA; float L = length(ax); ax /= max(L, 1e-4); vec3 p = iA + ax * L * t;
#ifdef WENDEL
  vec3 e1 = normalize(abs(ax.y) < 0.9 ? cross(ax, vec3(0, 1, 0)) : cross(ax, vec3(1, 0, 0))), e2 = cross(ax, e1);
  float w0 = 9.0, an = t * L * w0 + iP.w, am = iQ.y * smoothstep(0.0, 0.05, t);
  p += (cos(an) * e1 + sin(an) * e2) * am;
  ax = normalize(ax + (cos(an) * e2 - sin(an) * e1) * am * w0);
#endif
  vec3 c = cameraPosition - p; float d = length(c); vec3 s = cross(ax, c); float sl = length(s); s = sl > 1e-5 ? s / sl : vec3(1, 0, 0);
  float w = iP.x, wm = d * uPx * 1.7, k = w < wm ? w / wm : 1.0;      // fern nie dünner als gut anderthalb Bildpunkte, dafür schwächer
  p += s * position.x * max(w, wm);
  vU = vec2(position.x, t); vC = iCol; vP = iP; vI = iQ.x * mix(1.0, k, 0.7); vL = L;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const BAND_FS = `
varying vec2 vU; varying vec3 vC; varying vec4 vP; varying float vI; varying float vL;
${RAUSCH}
void main() {
  float x = abs(vU.x), y = vU.y, art = vP.y, u = vP.z, sd = vP.w, rand1 = 1.0 - x * x; vec3 c = vec3(0.0); float a = 0.0;
  if (art < 0.5) {            // Leuchtspur: glühender Kopf, Schweif, der nach hinten dünner und roter wird
    float b = mix(0.25, 1.0, y), g = exp(-x * x / (b * b) * 6.0) * rand1, k = exp(-x * x / (b * b) * 38.0), v = pow(y, 1.7) * (1.0 - smoothstep(0.985, 1.0, y));
    c = (vC * g * 1.5 + mix(vC, vec3(1.0, 0.93, 0.8), 0.75) * k * 5.0) * v;
  } else if (art < 1.5) {     // Strahl: weißer Kern, Schein in der Farbe der Waffe; der Kern erlischt zuerst, der Schein zerfasert
    float f = pow(1.0 - u, 1.6), kern = exp(-x * x * mix(110.0, 320.0, u)) * smoothstep(0.75, 0.0, u), hof = exp(-x * x * 7.0) * rand1;
    float zit = 0.78 + 0.22 * sin(y * vL * 7.0 - u * 60.0 + sd), fs = mix(1.0, smoothstep(0.25, 0.75, fb(vec2(y * vL * 2.2 + sd, x * 2.0 + u * 3.0))) * 1.5, smoothstep(0.1, 0.9, u));
    float en = smoothstep(0.0, 0.006, y);
    c = (vC * hof * zit * fs * 2.1 * f + mix(vC, vec3(1.0), 0.55) * kern * 5.0) * en;
  } else if (art < 2.5) {     // Rauch- und Dampfspur: verdeckt, statt zu leuchten
    float n = fb(vec2(y * vL * 1.3 + sd, vU.x * 1.1 + u * 0.8)), m = smoothstep(0.18 + u * 0.35, 0.95, n * rand1 * 1.5);
    a = m * (1.0 - u) * (1.0 - u) * vI * smoothstep(0.0, 0.03, y); gl_FragColor = vec4(vC * a, a);${ENDE}
    return;
  } else if (art < 3.5) {     // Funke
    float g = exp(-x * x * 5.0) * rand1; c = vC * g * (0.25 + y) * 2.2 + vC * exp(-x * x * 30.0) * y * 3.0;
  } else if (art < 4.5) {     // Stück eines Blitzes
    c = vC * exp(-x * x * 6.0) * rand1 * 1.3 + mix(vC, vec3(1.0), 0.85) * exp(-x * x * 190.0) * 10.0;
  } else if (art < 5.5) {     // Puls: Tropfen aus Plasma mit dichtem Kopf
    float h = (y - 0.72) / (y > 0.72 ? 0.28 : 0.72), br = sqrt(max(0.0, 1.0 - h * h)), q = x / max(br, 0.03), k = exp(-q * q * 5.0) * step(0.03, br);
    float wab = 0.8 + 0.2 * sin(y * 22.0 - u * 50.0 + sd); c = vC * k * wab * 2.2 * smoothstep(0.0, 0.5, y) + mix(vC, vec3(1.0), 0.8) * exp(-q * q * 26.0) * br * 8.0 * smoothstep(0.25, 0.75, y);
  } else {                    // Erdbrocken, Splitter: fest
    a = step(x, 0.85 - 0.5 * abs(y - 0.5)) * (1.0 - smoothstep(0.75, 1.0, u)); gl_FragColor = vec4(vC * a * (0.7 + 0.5 * vU.x), a);${ENDE}
    return;
  }
  gl_FragColor = vec4(c * vI, a);${ENDE}
}`;
// iP: Art, Alter 0..1, Zufall, Stärke · iAx: Achse der Stichflamme (0 = zur Kamera gedreht) · iS: Breite, Höhe, Drehung
const BILD_VS = `
attribute vec3 iPos; attribute vec3 iAx; attribute vec3 iS; attribute vec3 iCol; attribute vec4 iP;
varying vec2 vU; varying vec3 vC; varying vec4 vP; varying float vK;
void main() {
  vec3 p; float al = length(iAx); vK = 1.0; vec2 q = vec2(position.x, position.y * 2.0 - 1.0);
  if (al > 0.1) {
    vec3 ax = iAx / al, c = normalize(cameraPosition - iPos), s = cross(ax, c); float sl = length(s); s = sl > 1e-4 ? s / sl : vec3(1, 0, 0);
    p = iPos + ax * position.y * iS.y + s * position.x * iS.x * 0.5; vK = smoothstep(0.08, 0.4, sl);      // genau auf die Kamera zu: die Fläche wäre ein Strich, der Stern übernimmt
  } else {
    float co = cos(iS.z), si = sin(iS.z); vec2 r = vec2(co * q.x - si * q.y, si * q.x + co * q.y) * iS.xy * 0.5;
    p = iPos + vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * r.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * r.y;
  }
  vU = q; vC = iCol; vP = iP; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const BILD_FS = `
varying vec2 vU; varying vec3 vC; varying vec4 vP; varying float vK;
${RAUSCH}
void main() {
  float r = length(vU), u = vP.y, sd = vP.z, f; vec3 c;
  if (vP.x < 0.5) { f = max(0.0, exp(-r * r * 5.0) - 0.0068); c = vC * f * (1.0 - u) * (1.0 - u); }                         // Schein
  else if (vP.x < 1.5) {                                                                                                   // Feuerstern von vorn
    float an = atan(vU.y, vU.x), z = 0.34 + 0.66 * pow(ns(vec2(an * 2.2 + sd, sd)) * ns(vec2(-an * 1.1 + sd * 2.0, 3.0)) * 2.4, 1.2);      // Zacken
    if (an > 2.6) { float m = (an - 2.6) / 0.5416; z = mix(z, 0.34 + 0.66 * pow(ns(vec2(-3.14159 * 2.2 + sd, sd)) * ns(vec2(3.14159 * 1.1 + sd * 2.0, 3.0)) * 2.4, 1.2), m); }      // Naht schließen
    f = clamp(1.0 - r / clamp(z, 0.2, 0.98), 0.0, 1.0); f *= 0.65 + 0.6 * fb(vU * 5.0 + sd); f *= 1.0 - u * 0.75;
    c = glut(vC, clamp(f * 1.25, 0.0, 1.1));
  } else if (vP.x < 2.5) {                                                                                                 // Stichflamme
    float y = vU.y * 0.5 + 0.5, br = (0.24 + 0.95 * y) * sqrt(max(0.0, 1.0 - y)), n = fb(vec2(vU.x * 2.4 + sd, y * 5.0 - u * 6.0 + sd));
    f = clamp(1.0 - abs(vU.x + (n - 0.5) * 0.55 * y) / max(br, 0.02), 0.0, 1.0); f *= (1.0 - y * 0.8) * (0.55 + 0.8 * n) * (1.0 - u * 0.7);
    c = glut(vC, clamp(f * 1.2, 0.0, 1.05)) * vK;
  } else if (vP.x < 3.5) {                                                                                                 // Druckring
    float R = 0.12 + 0.8 * (1.0 - (1.0 - u) * (1.0 - u)), d = (r - R) / mix(0.05, 0.11, u); f = exp(-d * d) * (1.0 - u) * (1.0 - u) * (0.7 + 0.5 * ns(vec2(atan(vU.y, vU.x) * 4.0, sd)));
    c = (vC * 1.3 + vec3(0.12)) * f * smoothstep(1.0, 0.92, r);
  } else {                                                                                                                 // Strahlenkranz (Energie)
    float an = atan(vU.y, vU.x), s1 = pow(abs(cos(an * 2.0 + sd)), 60.0), s2 = pow(abs(cos(an * 3.0 - sd * 1.7)), 90.0) * 0.6, k = exp(-r * r * 60.0);
    f = (s1 + s2) * max(0.0, exp(-r * 3.4) - 0.034) * 1.5; float g = max(0.0, exp(-r * r * 9.0) - 0.0002);
    c = (vC * (f * 2.2 + g * 0.5) + mix(vC, vec3(1.0), 0.8) * (k * 3.4 + f * exp(-r * 7.0) * 1.6)) * pow(1.0 - u, 1.4);
  }
  gl_FragColor = vec4(c * vP.w, 0.0);${ENDE}
}`;
const GLUT_VS = `
attribute vec3 iPos; attribute vec3 iN; attribute vec3 iCol; attribute vec4 iP; varying vec2 vU; varying vec3 vC; varying vec4 vP;
void main() {
  vec3 e1 = normalize(abs(iN.y) < 0.9 ? cross(iN, vec3(0, 1, 0)) : cross(iN, vec3(1, 0, 0))), e2 = cross(iN, e1); vec2 q = vec2(position.x, position.y * 2.0 - 1.0);
  vU = q; vC = iCol; vP = iP; gl_Position = projectionMatrix * viewMatrix * vec4(iPos + iN * 0.012 + (e1 * q.x + e2 * q.y) * iP.x, 1.0);
}`;
// iP: Halbmesser, Alter in s, Zufall, Dauer der Glut in s
const GLUT_FS = `
varying vec2 vU; varying vec3 vC; varying vec4 vP;
${RAUSCH}
void main() {
  float r = length(vU), n = fb(vU * 3.2 + vP.z), t = vP.y, q = r + (n - 0.5) * 0.45, ab = 1.0 - smoothstep(9.0, 14.0, t);
  float ru = (1.0 - smoothstep(0.35, 0.95, q)) * 0.86, k = exp(-t / vP.w * 3.2), kern = 1.0 - smoothstep(0.0, 0.2 + 0.34 * k, q), ader = smoothstep(0.56, 0.72, fb(vU * 7.0 + vP.z * 2.0)) * (1.0 - smoothstep(0.2, 0.75, q));
  float h = (kern + ader * 0.5) * k; vec3 heiss = mix(vec3(1.0, 0.16, 0.02), vC, smoothstep(0.55, 1.0, k) * 0.75);
  float a = ru * ab; if (a < 0.004) discard;
  gl_FragColor = vec4(vec3(0.012, 0.010, 0.009) * a + (heiss * h * 3.0 + vec3(1.0, 0.8, 0.5) * h * h * h * 5.0) * step(r, 0.98), a);${ENDE}
}`;

const BMAX = 900, WMAX = 10, LMAX = 160, GMAX = 40;
let BAND: Inst | null = null, WENDEL: Inst, BILD: Inst, GLUTN: Inst, NAH: Inst;
/** Zeichenobjekte anlegen (zu Fuß mit Waffe), damit der erste Schuss nicht auf die Shader wartet */
export function warmSchuss() {
  if (BAND) return;
  const e = streifen(1), A = { iA: 3, iB: 3, iCol: 3, iP: 4, iQ: 2 };
  GLUTN = new Inst(GMAX, e, { iPos: 3, iN: 3, iCol: 3, iP: 4 }, GLUT_VS, GLUT_FS, 2, {}, true);
  // Eigenes Mündungsfeuer in der Ich-Sicht noch einmal im Körperbild (engine.ts renderBody): Sonst läge die Waffe immer über der Flamme
  NAH = new Inst(28, e, { iPos: 3, iAx: 3, iS: 3, iCol: 3, iP: 4 }, BILD_VS, BILD_FS, 7); NAH.mesh.layers.set(BODY_LAYER);
  BAND = new Inst(BMAX, e, A, BAND_VS, BAND_FS, 6);
  WENDEL = new Inst(WMAX, streifen(420), A, BAND_VS, BAND_FS, 6, { WENDEL: 1 });
  BILD = new Inst(LMAX, e, { iPos: 3, iAx: 3, iS: 3, iCol: 3, iP: 4 }, BILD_VS, BILD_FS, 7);
}

// ---------- Teilchen ----------
type V = THREE.Vector3;
interface Band { a: V; b: V; art: number; w0: number; w1: number; r: number; g: number; bl: number; i: number; t: number; life: number; sd: number; r0: number; r1: number; wendel: boolean; tempo: number; lang: number; dist: number; blitz: Float32Array | null; neu: number; zack: number; aeste: number }
interface Funke { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; w: number; lang: number; r: number; g: number; b: number; fest: boolean; heiss: boolean; grav: number }
interface Bild { x: number; y: number; z: number; ax: number; ay: number; az: number; s0: number; s1: number; hoch: number; rot: number; art: number; t: number; life: number; sd: number; i: number; r: number; g: number; b: number; nah: boolean }
interface Fleck { p: V; n: V; r: number; g: number; b: number; s: number; t: number; sd: number; dauer: number }
let baender: Band[] = [], funken: Funke[] = [], bilder: Bild[] = [], flecken: Fleck[] = [];
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3(), _w1 = new THREE.Vector3(), _w2 = new THREE.Vector3(), _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0), WEISS = new THREE.Color(1, 1, 1);
/** Ende der Wendel: nur die ersten 24 m, weiter weg wäre sie nicht zu erkennen */
const wEnde = (a: V, b: V) => _z.copy(b).sub(a).clampLength(0, 24).add(a);
function band(a: V, b: V, art: number, w0: number, w1: number, c: THREE.Color, i: number, life: number, o: Partial<Band> = {}) {
  if (baender.length > 260) baender.shift();
  const q: Band = { a: a.clone(), b: b.clone(), art, w0, w1, r: c.r, g: c.g, bl: c.b, i, t: 0, life, sd: rand(0, 50), r0: 0, r1: 0, wendel: false, tempo: 0, lang: 0, dist: a.distanceTo(b), blitz: null, neu: 0, zack: 0, aeste: 0, ...o };
  baender.push(q); return q;
}
/** art: 0 Schein, 1 Feuerstern, 2 Stichflamme (achse), 3 Druckring, 4 Strahlenkranz · s: Größe in m, wächst auf s1 */
function bild(art: number, p: V, s: number, s1: number, life: number, c: THREE.Color, i: number, achse?: V, hoch = 1) {
  if (bilder.length >= LMAX) bilder.shift();
  bilder.push({ x: p.x, y: p.y, z: p.z, ax: achse?.x || 0, ay: achse?.y || 0, az: achse?.z || 0, s0: s, s1, hoch, rot: art === 4 ? rand(-0.5, 0.5) : rand(0, 6.28), art, t: 0, life, sd: rand(0, 60), i, r: c.r, g: c.g, b: c.b, nah: istNah });
}
let istNah = false;
/** Eigene Ich-Sicht (ichsicht.ts): k = Verhältnis der Blickwinkel Hauptbild zu Körperbild, auswurf = Mündung und Laufrichtung, wie sie im Körperbild stehen */
const _nr = new THREE.Vector3(), _nu = new THREE.Vector3(), _nc = new THREE.Vector3(), _np = new THREE.Vector3();
export const NAHBILD: { k: number; auswurf: ((p: V, d: V) => boolean) | null } = { k: 1, auswurf: null };
/** Funken um die Richtung d: glühen, fallen, springen vom Boden ab. heiss: kühlen wie Metall von Gelb über Orange nach Rot ab */
function funke(p: V, d: V, n: number, v: number, life: number, streu: number, c: THREE.Color, w = 0.006, heiss = true, grav = 9.8, fest = false, lang = 0.022) {
  for (let k = 0; k < n; k++) {
    if (funken.length > 420) funken.shift();
    _e.set(d.x + rand(-1, 1) * streu, d.y + rand(-1, 1) * streu, d.z + rand(-1, 1) * streu).normalize().multiplyScalar(v * rand(0.3, 1));
    funken.push({ x: p.x, y: p.y, z: p.z, vx: _e.x, vy: _e.y, vz: _e.z, t: 0, life: life * rand(0.45, 1), w: w * rand(0.7, 1.3), lang, r: c.r, g: c.g, b: c.b, fest, heiss, grav });
  }
}
function fleck(p: V, n: V, s: number, c: THREE.Color, dauer: number) {
  if (flecken.length >= GMAX) flecken.shift();
  flecken.push({ p: p.clone(), n: n.clone().normalize(), r: c.r, g: c.g, b: c.b, s: s * rand(0.85, 1.15), t: 0, sd: rand(0, 40), dauer });
}
function rauch(p: V, d: V, n: number, s: number, op: number, col: string, life: number, v = 1.2) {
  for (let k = 0; k < n; k++) {
    const f = 0.1 + k * 0.16;
    ngSpawn('msmoke', p.x + d.x * f * s, p.y + d.y * f * s, p.z + d.z * f * s, { vx: d.x * v * rand(0.5, 1.4) + rand(-0.2, 0.2), vy: d.y * v + rand(0.12, 0.4), vz: d.z * v * rand(0.5, 1.4) + rand(-0.2, 0.2), drag: 2.1, s0: 0.12 * s, s1: rand(0.7, 1.05) * s, life: life * rand(0.75, 1.2), col, a: op, fin: 0.06, fout: 0.65 });
  }
}
/** Zickzack von a nach b; schreibt n + 1 Punkte, die Enden bleiben fest */
function zickzack(z: Float32Array, von: number, n: number, a: V, b: V, zack: number) {
  _f.copy(b).sub(a); const L = _f.length() || 1; _f.divideScalar(L);
  _w1.crossVectors(_f, Math.abs(_f.y) < 0.9 ? UP : _w1.set(1, 0, 0)).normalize(); _w2.crossVectors(_f, _w1);
  let x = 0, y = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n, h = Math.min(1, Math.min(t, 1 - t) * 5); x = x * 0.6 + rand(-1, 1) * zack; y = y * 0.6 + rand(-1, 1) * zack;
    const l = L * (i && i < n ? t + rand(-0.3, 0.3) / n : t), o = (von + i) * 3;
    z[o] = a.x + _f.x * l + (_w1.x * x + _w2.x * y) * h; z[o + 1] = a.y + _f.y * l + (_w1.y * x + _w2.y * y) * h; z[o + 2] = a.z + _f.z * l + (_w1.z * x + _w2.z * y) * h;
  }
}
const BSEG = 22, ASEG = 6;
/** Blitz von a nach b: Hauptast und Seitenäste, alle 30 ms neu gewürfelt */
function blitz(a: V, b: V, w: number, c: THREE.Color, i: number, life: number, zack: number, aeste: number) { band(a, b, 4, w, w * 0.5, c, i, life, { blitz: new Float32Array((BSEG + 1 + aeste * (ASEG + 1)) * 3), zack, aeste }); }

// ---------- Mündung ----------
const HEISS = new THREE.Color(1, 0.72, 0.36), ERDE = new THREE.Color(0.035, 0.028, 0.022), GELB = new THREE.Color(1, 0.8, 0.5);
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Vector3();
let zahl = 0;
/**
 * Mündungsfeuer. p: Mündung, dir: Schussrichtung, nah: Ich-Sicht (kleiner, damit das Ziel zu sehen bleibt), ziel: Anteil des Zielens 0..1.
 */
export function muendungsfeuer(S: Stil, p: V, dir: V, nah = false, ziel = 0) { istNah = nah; feuer(S, p, dir, nah, ziel); istNah = false; }
function feuer(S: Stil, p: V, dir: V, nah: boolean, ziel: number) {
  warmSchuss(); zahl++;
  const k = Math.sqrt(S.gross) * (nah ? 0.62 - 0.24 * ziel : 1.05), rk = nah ? 0.6 - 0.25 * ziel : 1, C = S.farbe, hof = nah ? 0.2 : 0.42;      // k: große Waffen größer, aber nicht im gleichen Maß
  _r.crossVectors(dir, UP).normalize(); _u.crossVectors(_r, dir);
  _p.copy(p).addScaledVector(dir, 0.02);
  if (S.energie) return energieFeuer(S, k, rk, dir, hof);
  const pulver = S.art === 'pulver';
  if (S.leise) {      // Dämpfer: ein Rest Glut im Rohr und eine kleine Wolke
    bild(0, _p, 0.3 * k, 0.4 * k, 0.05, C, 1.4); bild(1, _p, 0.3 * k, 0.36 * k, 0.03, C, 0.7);
    rauch(p, dir, 1, 0.55 + S.rauch * 0.4, 0.26 * rk, '#bdb8b0', 0.8, 1.6); return;
  }
  bild(1, _p, 0.5 * k, 0.62 * k, 0.045, C, 1);
  bild(1, _q.copy(_p).addScaledVector(dir, 0.09 * k), 0.34 * k, 0.5 * k, 0.034, _c.copy(C).lerp(GELB, 0.4), 1.1);
  bild(0, _p, 1.7 * k, 2 * k, 0.07, C, hof);
  bild(2, _p, (S.weit ? 0.42 : 0.24) * k, (S.weit ? 0.5 : 0.28) * k, pulver ? 0.075 : 0.05, C, 1.1, dir, pulver ? 3.4 : S.art === 'schrot' ? 3 : 2.6);
  // Öffnungen in Bremsen und Kompensatoren: eigene Stichflammen
  const duese = (x: number, y: number, z: number, l = 0.36) => bild(2, _q.copy(p).addScaledVector(dir, -0.03 - z), 0.13 * k, 0.16 * k, 0.045, C, 1, _d.set(0, 0, 0).addScaledVector(_r, x).addScaledVector(_u, y).addScaledVector(dir, 0.35).normalize(), l / 0.13);
  if (S.duesen === 'seite') for (const s of [-1, 1]) { duese(s, 0.12, 0, 0.42); duese(s, 0.12, 0.035, 0.3); }
  else if (S.duesen === 'oben') for (const s of [-0.45, 0.45]) duese(s, 1, 0.01, 0.3);
  else if (S.duesen === 'kreuz') for (let i = 0; i < 4; i++) duese(Math.cos(0.785 + i * 1.571), Math.sin(0.785 + i * 1.571), 0, 0.26);
  else if (S.duesen === 'kranz') for (let i = 0; i < 6; i++) duese(Math.cos(i * 1.047), Math.sin(i * 1.047), 0, 0.24);
  // unverbranntes Pulver
  funke(_p, dir, Math.round((pulver ? 9 : 4) * Math.min(1.8, S.gross)), pulver ? 13 : 20, pulver ? 0.5 : 0.13, pulver ? 0.32 : 0.2, pulver ? C : HEISS, pulver ? 0.0045 : 0.0035, true, pulver ? 6 : 3);
  if (S.gross > 1.4) bild(3, _p, 1.1 * k, 1.1 * k, 0.12, _c.setRGB(0.55, 0.5, 0.45), 0.11);
  // Schmauch: Schwarzpulver nebelt, moderne Patronen kaum
  const m = pulver ? Math.round(1 + S.rauch * 1.3) : S.rauch > 0.8 ? 2 : zahl % 2 ? 1 : 0;
  if (m) rauch(p, dir, m, (pulver ? 0.85 : 0.7) * (0.6 + S.rauch * 0.45), (pulver ? 0.42 : 0.3) * rk, pulver ? '#d2ccc2' : '#bdb8b0', pulver ? 1.1 + S.rauch * 0.45 : 0.9, pulver ? 2.2 : 1.6);
  if (S.duesen === 'seite' && S.rauch > 0.5) for (const s of [-1, 1]) rauch(p, _d.copy(_r).multiplyScalar(s).addScaledVector(dir, 0.3), 1, 0.7, 0.26 * rk, '#bdb8b0', 0.8, 2);
}
function energieFeuer(S: Stil, k: number, rk: number, dir: V, hof: number) {
  const C = S.farbe, hell = S.leise ? 0.5 : 1;
  bild(4, _p, 0.62 * k, 0.8 * k, 0.08, C, hell); bild(0, _p, 1.4 * k, 1.7 * k, 0.1, C, hof * hell);
  if (S.art === 'schiene') {      // Schienen entladen sich: Bögen um die Mündung, Druckring, heißer Metallnebel
    bild(4, _p, 1.05 * k, 1.35 * k, 0.12, _c.copy(C).lerp(WEISS, 0.2), 0.6); bild(3, _p, 0.9 * k, 0.9 * k, 0.2, C, 0.4);
    for (let i = 0; i < 5; i++) { const w = rand(0, 6.28); _q.copy(_p).addScaledVector(dir, rand(-0.45, 0.1)).addScaledVector(_r, Math.cos(w) * 0.16).addScaledVector(_u, Math.sin(w) * 0.16); blitz(_p, _q, 0.012, C, 1.1, rand(0.08, 0.2), 0.05, 0); }
    bild(2, _p, 0.3 * k, 0.36 * k, 0.07, C, 1, dir, 3); funke(_p, dir, 14, 16, 0.4, 0.4, C, 0.005, false, 6); rauch(_p, dir, 2, 0.9, 0.28 * rk, '#aebccc', 1.1, 2);
  } else if (S.art === 'blitz') {
    for (let i = 0; i < 4; i++) { const w = rand(0, 6.28), l = rand(0.12, 0.34); _q.copy(_p).addScaledVector(dir, l).addScaledVector(_r, Math.cos(w) * l * 0.8).addScaledVector(_u, Math.sin(w) * l * 0.8); blitz(_p, _q, 0.011, C, 1, rand(0.07, 0.16), 0.05, 0); }
    funke(_p, dir, 6, 9, 0.25, 0.7, C, 0.004, false, 4);
  } else if (S.art === 'puls') {
    bild(3, _p, 0.42 * k, 0.42 * k, 0.12, C, 0.7 * hell); bild(2, _p, 0.2 * k, 0.24 * k, 0.05, C, 0.8 * hell, dir, 1.6);
  } else if (S.art === 'splitter') {
    bild(3, _p, 0.4 * k, 0.4 * k, 0.12, C, 0.5); funke(_p, dir, 7, 13, 0.2, 0.3, C, 0.005, false, 3);
  } else {      // Laser: Ring aus der Optik, bei starken Waffen zwei seitliche Entladungen
    bild(3, _q.copy(_p).addScaledVector(dir, 0.05), 0.36 * k, 0.36 * k, 0.1, C, 0.6 * hell);
    if (S.gross > 1.2) { for (const s of [-1, 1]) bild(2, _p, 0.12 * k, 0.15 * k, 0.07, C, 0.8, _d.copy(_r).multiplyScalar(s).addScaledVector(dir, 0.3).normalize(), 2.6); funke(_p, dir, 8, 12, 0.22, 0.35, C, 0.004, false, 2); }
    if (S.dauer > 0.4) { bild(3, _p, 1.1 * k, 1.1 * k, 0.28, C, 0.5); rauch(_p, dir, 1, 0.8, 0.2 * rk, '#c0c4d4', 0.9, 1.5); }
  }
  if (S.gabel) for (let i = 0; i < 2; i++) { _q.copy(_p).addScaledVector(_r, rand(-0.1, 0.1)).addScaledVector(_u, rand(-0.1, 0.1)).addScaledVector(dir, rand(-0.06, 0.08)); blitz(_p, _q, 0.007, C, 1, 0.09, 0.03, 0); }
}

// ---------- Geschoss, Strahl, Blitz ----------
/** Spur einer Kugel von der Mündung a zum Einschlag b. Rückgabe: Sekunden, bis das Geschoss dort ankommt (dann erst der Einschlag) */
export function schussSpur(S: Stil, a: V, b: V, i: number, n: number): number {
  warmSchuss();
  const L = a.distanceTo(b); if (L < 1.2) return 0;      // die Figur steht an der Wand: Die Spur läge quer zur Waffe
  const C = S.farbe;
  switch (S.art) {
    case 'schiene': {
      band(a, b, 1, S.dicke * 1.6, S.dicke * 0.6, C, 1.5, 0.22);
      band(a, b, 1, S.dicke * 0.5, S.dicke * 0.3, _c.copy(C).lerp(WEISS, 0.5), 1.4, 0.1);
      band(a, wEnde(a, b), 1, 0.013, 0.004, C, 1.5, S.dauer, { wendel: true, r0: 0.03, r1: 0.16 });
      band(a, b, 2, 0.05, 0.3, _c.setRGB(0.5, 0.58, 0.68), 0.32, 1.3);
      for (let k = 0; k < Math.min(26, L * 1.4); k++) { _q.copy(a).lerp(b, Math.random()); funke(_q, _d.set(0, 0.2, 0), 1, 1.6, 0.6, 1, C, 0.004, false, 2); }
      return 0;
    }
    case 'strahl': {
      const f = n > 1 ? 0.8 : 1;
      band(a, b, 1, S.dicke * 2.2, S.dicke * 1.1, C, 1.1 * f, S.dauer);
      band(a, b, 1, S.dicke * 0.55, S.dicke * 0.2, _c.copy(C).lerp(WEISS, 0.45), 1.2 * f, S.dauer * 0.6);
      if (S.dauer > 0.4) {      // schwerer Laser: Die Luft glüht nach, eine Wendel läuft um den Strahl
        band(a, wEnde(a, b), 1, 0.012, 0.004, C, 1.1, S.dauer * 1.15, { wendel: true, r0: 0.035, r1: 0.1 }); band(a, b, 2, 0.05, 0.26, _c.setRGB(0.42, 0.42, 0.5), 0.22, 1.2);
        for (let k = 0; k < Math.min(20, L); k++) { _q.copy(a).lerp(b, Math.random()); funke(_q, _d.set(0, 0.3, 0), 1, 0.9, 0.7, 1, C, 0.004, false, 0.6); }
      }
      return 0;
    }
    case 'blitz': {
      const z = Math.min(0.42, 0.07 + L * 0.016);
      blitz(a, b, S.dicke * 1.8, C, 1.15, S.dauer, z, 4); blitz(a, b, S.dicke * 0.9, _c.copy(C).lerp(WEISS, 0.3), 0.8, S.dauer * 0.75, z * 1.5, 2);
      band(a, b, 1, 0.24, 0.1, C, 0.07, S.dauer * 1.2);
      return 0;
    }
    case 'puls': band(a, b, 5, S.dicke * (S.weit ? 1.25 : 1), S.dicke, C, S.leise ? 0.7 : 1.15, 9, { tempo: S.tempo, lang: 0.62 }); return L / S.tempo;
    case 'splitter':
      band(a, b, 5, S.dicke * 1.5, S.dicke, C, 1.1, 9, { tempo: S.tempo * rand(0.9, 1.12), lang: 0.5 }); return L / S.tempo;
    default: {
      const schrot = n > 1, jede = S.art === 'praezision' || schrot || S.dicke > 0.03, voll = jede || (zahl % 3 === 0);      // Schnellfeuer: jede dritte Patrone ist eine helle Leuchtspur
      const c = _c.copy(C).lerp(GELB, S.art === 'pulver' ? 0.15 : 0.45);
      band(a, b, 0, S.dicke * (voll ? 1 : 0.7), S.dicke * 0.6, c, (S.leise ? 0.35 : voll ? 1.5 : 0.75) * (schrot ? 0.8 : 1), 9, { tempo: S.tempo * (schrot ? rand(0.88, 1.1) : 1), lang: schrot ? 1.1 : S.art === 'praezision' ? 9 : voll ? 5 : 3 });
      if (S.art === 'praezision') { band(a, b, 2, 0.02, 0.17, _c.setRGB(0.66, 0.68, 0.7), 0.42, S.dauer); band(a, b, 1, 0.022, 0.01, C, 0.3, 0.1); }
      else if (S.dauer) band(a, b, 2, 0.03, 0.24, _c.setRGB(0.6, 0.57, 0.52), 0.42, S.dauer);
      return L / S.tempo;
    }
  }
}

// ---------- Einschlag ----------
/** stoff: 'default' Erde und Fels, 'metall', 'wasser', 'fleisch' · n: Fläche (ruhend), sonst null · Rückgabe true: Der Aufrufer lässt Loch und Staub weg */
export function schussEinschlag(S: Stil, p: V, dir: V, stoff: string, n: V | null | undefined, kugeln = 1): boolean {
  warmSchuss();
  const C = S.farbe, nn = _d.copy(n || _q.copy(dir).multiplyScalar(-1)), k = kugeln > 1 ? 0.6 : 1, sch = clamp(S.dicke / 0.03, 0.7, 2.2) * k;
  const m = 2 * dir.dot(nn); _p.set(dir.x - nn.x * m, dir.y - nn.y * m, dir.z - nn.z * m).lerp(nn, 0.55).normalize();      // Abpraller: zwischen Spiegelung und Senkrechter
  const an = _b.copy(p).addScaledVector(nn, 0.03);
  if (stoff === 'wasser') return false;
  if (!S.energie) {
    if (stoff === 'metall') {
      const g = S.art === 'praezision' || S.gross > 2 ? 1.7 : k;
      bild(4, an, 0.5 * g, 0.7 * g, 0.07, HEISS, 0.9); bild(0, an, 1 * g, 1.2 * g, 0.09, HEISS, 0.5);
      funke(an, _p, Math.round(13 * g), 11, 0.65, 0.55, HEISS, 0.0055); funke(an, nn, Math.round(5 * g), 4, 0.9, 0.9, HEISS, 0.004);
      if (n) fleck(p, n, 0.035 * g, HEISS, 0.7);
    } else if (stoff !== 'fleisch') {
      const g = S.art === 'praezision' || S.gross > 2 ? 1.8 : k;
      funke(an, _p, Math.round(4 * g), 8, 0.3, 0.5, HEISS, 0.004); funke(an, nn, Math.round(7 * g), 4.6 * Math.sqrt(g), 0.8, 0.5, ERDE, 0.011 * Math.sqrt(g), false, 9.8, true, 0.012);
      if (g > 1.5) ngSpawn('dust', an.x, an.y, an.z, { vx: nn.x * 3, vy: nn.y * 3 + 0.4, vz: nn.z * 3, drag: 2.4, s0: 0.4, s1: 2.2, life: 1.3, col: '#a2968a', a: 0.7, heat: 0, fps: 20 });
    }
    return false;
  }
  // Energie: heller Kranz, geschmolzene Tropfen, dünner Rauch – kein Loch und keine Staubwolke
  bild(4, an, 0.6 * sch, 0.85 * sch, 0.11, C, 1); bild(0, an, 1.4 * sch, 1.8 * sch, 0.16, C, 0.55);
  if (S.art === 'schiene') { bild(3, an, 1.3, 1.3, 0.25, C, 0.7); bild(1, an, 0.9, 1.2, 0.08, C, 0.9); funke(an, _p, 26, 15, 0.9, 0.6, HEISS, 0.007); ngSpawn('dust', an.x, an.y, an.z, { vx: nn.x * 3, vy: nn.y * 3 + 0.4, vz: nn.z * 3, drag: 2.4, s0: 0.4, s1: 2.3, life: 1.2, col: '#8c8a8c', a: 0.65, heat: 0.4, fps: 20 }); }
  if (S.art === 'blitz') for (let i = 0; i < 5; i++) { const l = rand(0.25, 0.7); _q.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)); _q.addScaledVector(nn, -_q.dot(nn)).normalize().multiplyScalar(l).add(an); blitz(an, _q, 0.012, C, 1, rand(0.1, 0.26), 0.07, 0); }
  if (S.art === 'splitter') funke(an, _p, 9, 7, 0.45, 0.8, C, 0.009, false, 9.8);
  funke(an, _p, Math.round(8 * sch), 7, 0.5, 0.7, C, 0.0045, false, 5);      // Lichtsplitter in der Farbe der Waffe
  if (stoff !== 'fleisch') funke(an, nn, Math.round(6 * sch), 3.4, 0.9, 0.6, HEISS, 0.006);      // geschmolzenes Material
  if (S.dauer > 0.4 && S.art === 'strahl') { bild(1, an, 0.8, 1.1, 0.09, C, 0.9); bild(3, an, 1, 1, 0.22, C, 0.6); }
  if (n && stoff !== 'fleisch') fleck(p, n, (S.art === 'schiene' ? 0.2 : S.art === 'blitz' ? 0.13 : 0.075) * Math.max(0.8, sch), C, S.art === 'schiene' || S.dauer > 0.4 ? 5 : 2.2);
  if (kugeln < 2 || Math.random() < 0.4) ngSpawn('msmoke', an.x, an.y, an.z, { vx: nn.x * 0.4, vy: nn.y * 0.4 + 0.45, vz: nn.z * 0.4, drag: 1.2, s0: 0.08, s1: 0.6 * Math.min(1.7, sch), life: rand(0.9, 1.5), col: '#8f8c8e', a: 0.34, fin: 0.08, fout: 0.6 });
  return true;
}

// ---------- Hülsen: fliegen rechts heraus, springen auf dem Boden, bleiben ein paar Sekunden liegen ----------
type HArt = 'messing' | 'schrot';
interface Hx { p: V; v: V; q: THREE.Quaternion; w: V; t: number; delay: number; r: number; l: number; ruht: boolean; nah: boolean; von: (() => { p: V; d: V } | null) | null }
const HMAX = 40, HLIEGT = 7, huelsen: Record<HArt, { m: THREE.InstancedMesh | null; n: THREE.InstancedMesh | null; l: Hx[] }> = { messing: { m: null, n: null, l: [] }, schrot: { m: null, n: null, l: [] } };
const MASS: Record<Exclude<Huelse, ''>, [HArt, number, number]> = { klein: ['messing', 0.0048, 0.019], mittel: ['messing', 0.005, 0.036], gross: ['messing', 0.0066, 0.056], schrot: ['schrot', 0.0092, 0.058] };
function huelsenNetz(k: HArt) {
  const H = huelsen[k]; if (H.m) return H.m;
  // Drehkörper entlang y, Länge 1, Halbmesser 1: Rand, Nut, Körper, Schulter und Hals bzw. Pappe mit Messingfuß
  const pr: [number, number, number][] = k === 'messing' ? [[0, 0, 0], [1, 0, 0], [1, 0.03, 0], [0.86, 0.05, 0], [0.86, 0.08, 0], [1, 0.1, 0], [0.95, 0.72, 0], [0.7, 0.82, 0], [0.7, 1, 0], [0.55, 1, 0], [0.5, 0.86, 1]] : [[0, 0, 0], [1.08, 0, 0], [1.08, 0.04, 0], [1, 0.05, 0], [1, 0.24, 0], [0.97, 0.25, 2], [0.97, 1, 2], [0.8, 1, 2], [0.7, 0.8, 1]];
  const g = new THREE.LatheGeometry(pr.map(q => new THREE.Vector2(q[0], q[1] - 0.5)), 12), N = g.getAttribute('position').count, col = new Float32Array(N * 3), F = [[0.78, 0.46, 0.17], [0.03, 0.025, 0.02], [0.5, 0.03, 0.02]];
  for (let i = 0; i < N; i++) col.set(F[pr[i % pr.length][2]], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  H.m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: k === 'messing' ? 0.92 : 0.15, roughness: 0.34, emissive: k === 'messing' ? 0x120a03 : 0x140302, side: THREE.DoubleSide }), HMAX);
  H.m.frustumCulled = false; H.m.userData.sh = false; H.m.count = 0; scene.add(H.m);
  // eigene Hülsen in der ersten halben Sekunde: nur im Körperbild (näher am Auge, als das Hauptbild zeichnet, und mit dessen Blickwinkel)
  H.n = new THREE.InstancedMesh(g, H.m.material, 12); H.n.frustumCulled = false; H.n.userData.sh = false; H.n.count = 0; H.n.layers.set(BODY_LAYER); scene.add(H.n); return H.m;
}
/** Bodenhöhe an x, z in Weltkoordinaten (setzen Planet und Mine) */
export const SCHUSSBODEN: { fn: ((x: number, z: number, y: number) => number) | null } = { fn: null };
/** von: Mündung und Richtung im Augenblick des Auswurfs (Repetierer werfen erst beim Durchladen aus) */
export function huelse(S: Stil, von: () => { p: V; d: V } | null, nah = false) {
  if (!S.huelse) return;
  const [k, r, l] = MASS[S.huelse], H = huelsen[k]; huelsenNetz(k);
  if (H.l.length >= HMAX) H.l.shift();
  const s: Hx = { p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), t: 0, delay: S.nach, r, l, ruht: false, nah, von };
  (s as any).mx = S.mx; H.l.push(s);
}
function auswurf(s: Hx): boolean {
  const o = s.von!(); s.von = null; if (!o) return false;
  if (s.nah && NAHBILD.auswurf) { const p = o.p.clone(), d = o.d.clone(); if (NAHBILD.auswurf(p, d)) { o.p = p; o.d = d; } }
  _r.crossVectors(o.d, UP).normalize(); _u.crossVectors(_r, o.d);
  s.p.copy(o.p).addScaledVector(o.d, 0.09 - (s as any).mx).addScaledVector(_r, 0.028).addScaledVector(_u, 0.012);      // Auswurf knapp vor dem Griff
  s.v.copy(_r).multiplyScalar(rand(2.4, 3.3)).addScaledVector(_u, rand(1.1, 1.8)).addScaledVector(o.d, rand(-0.5, 0.15));
  s.q.setFromUnitVectors(UP, o.d); s.w.set(rand(-22, 22), rand(-9, 9), rand(-22, 22)); return true;
}

// ---------- Heißer Lauf: nach langen Feuerstößen steigt Rauch aus der Mündung ----------
let hitze = 0, hitzeT = 0, wT = 0;
export function laufHitze(S: Stil) { if (!S.leise || !S.energie) hitze = Math.min(1.6, hitze + (S.art === 'pulver' ? 0.12 : 0.065) * Math.max(0.6, S.gross)); hitzeT = 0; }
/** true, solange laufRauch je Bild die Mündung braucht */
export const laufHeiss = () => hitze > 0.45 && hitzeT > 0.18;
export function laufRauch(p: V) { if (wT > 0) return; wT = 0.09; ngSpawn('msmoke', p.x, p.y + 0.01, p.z, { vy: rand(0.35, 0.55), vx: rand(-0.06, 0.06), vz: rand(-0.06, 0.06), drag: 0.5, s0: 0.03, s1: 0.26, life: rand(0.8, 1.2), col: '#c9c5be', a: Math.min(0.3, (hitze - 0.4) * 0.4), fin: 0.15, fout: 0.7 }); }

// ---------- je Bild ----------
const _m = new THREE.Matrix4(), _qd = new THREE.Quaternion(), _s = new THREE.Vector3(), _z = new THREE.Vector3();
function schreib(I: Inst, a: ArrayLike<number>, ai: number, b: ArrayLike<number>, bi: number, w: number, art: number, u: number, sd: number, i: number, r: number, g: number, bl: number, rad = 0) {
  if (I.n >= I.max) return; const n = I.n++;
  I.a.iA.setXYZ(n, a[ai], a[ai + 1], a[ai + 2]); I.a.iB.setXYZ(n, b[bi], b[bi + 1], b[bi + 2]); I.a.iCol.setXYZ(n, r, g, bl); I.a.iP.setXYZW(n, w, art, u, sd); I.a.iQ.setXY(n, i, rad);
}
const _t1 = [0, 0, 0], _t2 = [0, 0, 0];
export function updateSchuss(dt: number) {
  hitzeT += dt; wT -= dt; if (hitzeT > 0.18) hitze = Math.max(0, hitze - dt * 0.42);
  if (!BAND) return;
  PX.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(200, renderer.domElement.clientHeight || 900);
  BAND.n = WENDEL.n = BILD.n = GLUTN.n = NAH.n = 0;
  // Bänder
  for (let k = baender.length - 1; k >= 0; k--) {
    const o = baender[k], frisch = o.t === 0; o.t += frisch ? 0.008 : dt;      // im Bild des Schusses schon das erste Stück zeigen (updateSchuss(0) aus shotFlush)
    if (o.tempo) {      // fliegt: Der Kopf bleibt am Einschlag stehen, das Ende läuft nach
      const run = o.t * o.tempo, kopf = Math.min(o.dist, run), ende = Math.max(0, run - o.lang);
      if (ende >= o.dist - 0.02) { baender.splice(k, 1); continue; }
      const x = (o.b.x - o.a.x) / o.dist, y = (o.b.y - o.a.y) / o.dist, z = (o.b.z - o.a.z) / o.dist;
      _t1[0] = o.a.x + x * ende; _t1[1] = o.a.y + y * ende; _t1[2] = o.a.z + z * ende; _t2[0] = o.a.x + x * kopf; _t2[1] = o.a.y + y * kopf; _t2[2] = o.a.z + z * kopf;
      schreib(BAND, _t1, 0, _t2, 0, o.w0, o.art, (o.t * 2) % 1, o.sd, o.i, o.r, o.g, o.bl); continue;
    }
    const u = o.t / o.life; if (u >= 1) { baender.splice(k, 1); continue; }
    const e = 1 - (1 - u) * (1 - u), w = o.w0 + (o.w1 - o.w0) * e;
    if (o.blitz) {
      const B = o.blitz;
      if ((o.neu -= dt) <= 0) {
        o.neu = 0.03; zickzack(B, 0, BSEG, o.a, o.b, o.zack);
        for (let q = 0; q < o.aeste; q++) {
          const s = Math.floor(rand(2, BSEG - 4)) * 3; _a.set(B[s], B[s + 1], B[s + 2]); _z.copy(o.b).sub(o.a).multiplyScalar(rand(0.1, 0.24));
          const L = _z.length(); _b.copy(_a).add(_z).add(_z.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(L * 0.65)); zickzack(B, BSEG + 1 + q * (ASEG + 1), ASEG, _a, _b, o.zack * 0.6);
        }
      }
      const f = o.i * (1 - u) * rand(0.65, 1.15);
      for (let i = 0; i < BSEG; i++) schreib(BAND, B, i * 3, B, i * 3 + 3, w, 4, u, 0, f, o.r, o.g, o.bl);
      for (let q = 0; q < o.aeste; q++) for (let i = 0; i < ASEG; i++) { const s = (BSEG + 1 + q * (ASEG + 1) + i) * 3; schreib(BAND, B, s, B, s + 3, w * (0.6 - i * 0.07), 4, u, 0, f * (0.75 - i * 0.1), o.r, o.g, o.bl); }
      continue;
    }
    _t1[0] = o.a.x; _t1[1] = o.a.y; _t1[2] = o.a.z; _t2[0] = o.b.x; _t2[1] = o.b.y; _t2[2] = o.b.z;
    if (o.art === 2) { _t1[1] += o.t * 0.12; _t2[1] += o.t * 0.12; }
    schreib(o.wendel ? WENDEL : BAND, _t1, 0, _t2, 0, w, o.art, u, o.sd, o.i, o.r, o.g, o.bl, o.r0 + (o.r1 - o.r0) * e);
  }
  // Funken und Brocken
  const boden = SCHUSSBODEN.fn;
  for (let k = funken.length - 1; k >= 0; k--) {
    const f = funken[k]; f.t += dt; const u = f.t / f.life; if (u >= 1) { funken.splice(k, 1); continue; }
    const zieh = Math.exp(-dt * (f.fest ? 0.4 : 1.6)); f.vx *= zieh; f.vy = f.vy * zieh - f.grav * dt; f.vz *= zieh;
    f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
    if (boden && f.vy < 0) { const g = boden(f.x, f.z, f.y) + 0.01; if (f.y < g && f.y > g - 0.6) { f.y = g; f.vy *= -0.38; f.vx *= 0.6; f.vz *= 0.6; } }
    const h = 1 - u, lg = f.fest ? 0.012 : f.lang, v = Math.hypot(f.vx, f.vy, f.vz) || 1, l = Math.max(lg, f.w * 2 / v);
    _t2[0] = f.x; _t2[1] = f.y; _t2[2] = f.z; _t1[0] = f.x - f.vx * l; _t1[1] = f.y - f.vy * l; _t1[2] = f.z - f.vz * l;
    if (f.fest) schreib(BAND, _t1, 0, _t2, 0, f.w, 6, u, 0, 1, f.r, f.g, f.b);
    else if (f.heiss) schreib(BAND, _t1, 0, _t2, 0, f.w, 3, u, 0, 1.6 * (0.25 + h), f.r, f.g * (0.25 + 0.75 * h), f.b * h * h);
    else schreib(BAND, _t1, 0, _t2, 0, f.w * (0.4 + 0.6 * h), 3, u, 0, 1.8 * h, f.r, f.g, f.b);
  }
  // Leuchtbilder; im Körperbild steht die Mündung bei anderem Blickwinkel: Ort und Größe umrechnen
  const nk = 1 / NAHBILD.k, um = NAHBILD.k !== 1 && NAH.n < NAH.max; if (um) { camera.updateMatrixWorld(); _nr.setFromMatrixColumn(camera.matrixWorld, 0); _nu.setFromMatrixColumn(camera.matrixWorld, 1); _nc.setFromMatrixPosition(camera.matrixWorld); }
  for (let k = bilder.length - 1; k >= 0; k--) {
    const o = bilder[k], u = o.t / o.life; if (u >= 1) { bilder.splice(k, 1); continue; }
    const s = o.s0 + (o.s1 - o.s0) * u;
    for (const I of o.nah && NAH.n < NAH.max ? [BILD, NAH] : [BILD]) {
      const n = I.n++, A = I.a, st = I === NAH ? o.i * 0.55 : o.i;
      if (I === NAH && um) { _np.set(o.x, o.y, o.z); const dx = _np.sub(_nc).dot(_nr) * (nk - 1), dy = _np.dot(_nu) * (nk - 1); A.iPos.setXYZ(n, o.x + _nr.x * dx + _nu.x * dy, o.y + _nr.y * dx + _nu.y * dy, o.z + _nr.z * dx + _nu.z * dy); A.iS.setXYZ(n, s * nk, s * o.hoch * nk, o.rot); }
      else { A.iPos.setXYZ(n, o.x, o.y, o.z); A.iS.setXYZ(n, s, s * o.hoch, o.rot); }
      A.iAx.setXYZ(n, o.ax, o.ay, o.az); A.iCol.setXYZ(n, o.r, o.g, o.b); A.iP.setXYZW(n, o.art, u, o.sd, st);
    }
    o.t += dt;      // erst zeichnen, dann altern: Auch bei wenigen Bildern je Sekunde ist das Feuer mindestens einmal voll zu sehen
  }
  for (let k = flecken.length - 1; k >= 0; k--) {
    const o = flecken[k]; o.t += dt; if (o.t > 14) { flecken.splice(k, 1); continue; }
    const n = GLUTN.n++, A = GLUTN.a; A.iPos.setXYZ(n, o.p.x, o.p.y, o.p.z); A.iN.setXYZ(n, o.n.x, o.n.y, o.n.z); A.iCol.setXYZ(n, o.r, o.g, o.b); A.iP.setXYZW(n, o.s, o.t, o.sd, o.dauer);
  }
  BAND.ende(); WENDEL.ende(); BILD.ende(); GLUTN.ende(); NAH.ende();
  // Hülsen
  for (const H of Object.values(huelsen)) {
    if (!H.m || (!H.l.length && !H.m.count)) continue;
    let n = 0, nn = 0; const N = H.n!; (H.m.material as THREE.MeshStandardMaterial).envMap = bodyPass.wasEnv;      // auf Planeten spiegelt sich deren Himmel (himmelslicht.ts)
    for (let k = H.l.length - 1; k >= 0; k--) {
      const s = H.l[k];
      if (s.von) { if ((s.delay -= dt) > 0) continue; if (!auswurf(s)) { H.l.splice(k, 1); continue; } }
      s.t += dt; if (s.t > HLIEGT) { H.l.splice(k, 1); continue; }
      if (!s.ruht) {
        s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt);
        _qd.setFromAxisAngle(_z.copy(s.w).normalize(), s.w.length() * dt); s.q.premultiply(_qd);
        const g = boden ? boden(s.p.x, s.p.z, s.p.y) + s.r : -1e9;
        if (s.p.y < g && s.v.y < 0) {
          s.p.y = g;
          if (s.v.y > -0.7) { s.ruht = true; _a.copy(UP).applyQuaternion(s.q); _a.y = 0; if (_a.lengthSq() < 0.01) _a.set(1, 0, 0); s.q.setFromUnitVectors(UP, _a.normalize()); }      // liegt flach
          else { s.v.y *= -0.36; s.v.x *= 0.55; s.v.z *= 0.55; s.w.set(rand(-18, 18), rand(-6, 6), rand(-18, 18)); }
        }
      }
      const kl = Math.min(1, (HLIEGT - s.t) * 2);
      _m.compose(s.p, s.q, _s.set(s.r * kl, s.l * kl, s.r * kl)); if (s.nah && s.t < 0.5 && nn < 12) N.setMatrixAt(nn++, _m); else H.m.setMatrixAt(n++, _m);
    }
    N.count = nn; N.instanceMatrix.needsUpdate = true;
    H.m.count = n; H.m.instanceMatrix.needsUpdate = true;
  }
}
export function clearSchuss() {
  baender = []; funken = []; bilder = []; flecken = []; hitze = 0;
  for (const H of Object.values(huelsen)) { H.l = []; if (H.m) H.m.count = H.n!.count = 0; }
  if (BAND) for (const I of [BAND, WENDEL, BILD, GLUTN, NAH]) { I.n = 0; I.ende(); }
}
/** nur für Prüfskripte */
export const schussStand = () => ({ baender: baender.length, funken: funken.length, bilder: bilder.length, flecken: flecken.length, huelsen: huelsen.messing.l.length + huelsen.schrot.l.length });
