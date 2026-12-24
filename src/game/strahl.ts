import * as THREE from 'three';
import { scene, camera, view, compileFor } from '../core/engine';
import { rand } from '../core/util';
import { sparks } from './fx';
import { ngSpawn, ngLaden, updateNg, NGT } from './ngfx';

// =====================================================================================
// Strahlen der Schiffe, zweite Runde (seit 2026-12-24; alle Schiffe, Ferrox und Frachter):
//  - Düsenstrahl: Der Strahl ist ein echtes Volumen. Der Shader läuft je Bildpunkt durch einen Zylinder und sammelt das Leuchten ein (Kern,
//    Stoßknoten, Mantel, strömende Wirbel). Darum gibt es keine Kanten, und er stimmt von der Seite wie von hinten.
//  - Bergbaulaser: Fläche zur Kamera wie bei den Schüssen (bolts.ts), mit heißem Kern, laufender Energie und zwei gewundenen Fäden.
//  - Einschlag: Blendpunkt, Funken, glühende Splitter, Staub; der Schmelzfleck selbst sitzt im Gesteinsshader (mining.ts).
//  - Licht: je Düse, am Laserkopf und am Einschlag ein Punktlicht ohne Schatten (Plätze des Lichtsatzes, core/engine.ts).
// =====================================================================================

const zeit = { value: 0 };
const RAUSCH = `
float sHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float sNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sHash(i), sHash(i + vec3(1,0,0)), f.x), mix(sHash(i + vec3(0,1,0)), sHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(sHash(i + vec3(0,0,1)), sHash(i + vec3(1,0,1)), f.x), mix(sHash(i + vec3(0,1,1)), sHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;

// ---------- Düsenstrahl ----------
const WEIT = 2.6, REIN = 0.7;      // Halbmesser des Kastens in Düsenhalbmessern; so viele Halbmesser beginnt er in der Düse
export const JET_REIN = REIN;
const JET_GEO = (() => { const c = new THREE.CylinderGeometry(1, 1, 1, 20, 1, false); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.5); return c; })();
const JET_VS = `
varying vec3 vP; varying vec3 vCam;
void main() { vP = position; vCam = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const JET_FS = `
uniform float uZeit, uK, uLen, uAtm, uSaat, uHell; uniform vec3 uKern, uMantel, uEnde;
varying vec3 vP; varying vec3 vCam;
${RAUSCH}
void main() {
  // Strahl durch den Zylinder (Halbmesser 1, z 0 … 1); vP ist der Eintritt
  vec3 d = normalize(vP - vCam), m = vec3(${WEIT.toFixed(1)}, ${WEIT.toFixed(1)}, uLen);      // m: Maße in Düsenhalbmessern
  float a = dot(d.xy, d.xy), b = dot(vP.xy, d.xy), c = dot(vP.xy, vP.xy) - 1.0;
  float t1 = a > 1e-7 ? (-b + sqrt(max(0.0, b * b - a * c))) / a : 1e4;
  if (abs(d.z) > 1e-6) t1 = min(t1, d.z > 0.0 ? (1.0 - vP.z) / d.z : -vP.z / d.z);
  if (t1 <= 0.0) discard;
  const int N = 22;
  float dt = t1 / float(N), ds = length(d * m) * dt;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + uZeit * 7.0);
  float sKern = 0.0, sMantel = 0.0, sEnde = 0.0;
  float lam = mix(1.75, 1.35, uAtm) * (0.8 + 0.3 * uK), strom = uZeit * (9.0 + 22.0 * uK);
  for (int i = 0; i < N; i++) {
    vec3 q = (vP + d * dt * (float(i) + j)) * m; float z = q.z - ${REIN.toFixed(1)}, zn = clamp(z / (uLen - ${REIN.toFixed(1)}), 0.0, 1.0), rho = length(q.xy);
    float zp = max(z, 0.0);
    // Wirbel: laufen mit dem Strahl mit, werden nach hinten gröber
    float n = sNoise(vec3(q.xy * 1.7, zp * 0.8 - strom) + uSaat) * 0.65 + sNoise(vec3(q.xy * 4.1, zp * 1.9 - strom * 1.6) + uSaat * 1.7) * 0.35;
    float r = rho + (n - 0.5) * (0.15 + 0.95 * zn);
    // Umriss: im All quillt der Strahl hinter der Düse auf, in der Luft bleibt er schlank
    float um = 0.80 + mix(0.42, 0.08, uAtm) * smoothstep(0.0, 2.2, zp) * (0.4 + 0.6 * uK); um *= mix(1.0, 0.62, zn);
    float ende = pow(1.0 - zn, 1.6), auf = z < 0.0 ? smoothstep(-${REIN.toFixed(1)}, -0.1, z) : 1.0;
    // Kern: schmal, läuft früh aus
    float kr = r / (um * 0.30); sKern += exp(-kr * kr * 1.4) * exp(-zn * (4.0 - 1.2 * uK)) * ende * auf;
    // Stoßknoten: der Strahl schnürt sich regelmäßig ein, dort glüht er auf
    float w = 0.5 + 0.5 * cos(6.2831853 * (zp / lam - 0.42)), kn = pow(w, 5.0) * exp(-zp / (lam * 1.5)) * smoothstep(0.25, 0.8, zp) * smoothstep(0.12, 0.6, uK) * ende;
    float dr = rho / (um * (0.16 + 0.26 * w)); sKern += kn * exp(-dr * dr) * 0.9;
    // Mantel mit Schlieren
    float mr = r / um; float sch = 0.45 + 1.1 * n * n; sMantel += exp(-mr * mr * 1.9) * ende * sch * auf;
    // Saum am Düsenrand und dünner Schleier
    sMantel += exp(-pow((rho - 0.78) / 0.13, 2.0)) * exp(-abs(z) * 3.2) * 0.8;
    sEnde += exp(-mr * mr * 0.75) * pow(1.0 - zn, 1.1) * (0.35 + n);
  }
  sKern *= ds; sMantel *= ds; sEnde *= ds;
  float kraft = 0.16 + 0.84 * uK;
  float dk = 1.0 - exp(-sKern * 0.95 * kraft);                                     // dünner Kern ist blau, erst dichter wird er weiß
  vec3 col = mix(uMantel * 1.6, uKern, smoothstep(0.08, 0.55, dk)) * dk * (1.1 + 1.3 * uK) + uMantel * (1.0 - exp(-sMantel * 0.75 * kraft)) * (0.95 + 0.55 * uK) + uEnde * (1.0 - exp(-sEnde * 0.26 * kraft));
  // gerade von hinten nicht blenden
  float achse = abs(normalize(d * m).z); col *= mix(1.0, 0.5, smoothstep(0.75, 1.0, achse)) * uHell;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Farben: Triebwerke unserer Schiffe, Steuerdüsen (Kaltgas), Frachter und Fähren (warm, ältere Technik), Ferrox
const F = (k: number[], m: number[], e: number[]) => ({ uKern: { value: new THREE.Color(...k as [number, number, number]) }, uMantel: { value: new THREE.Color(...m as [number, number, number]) }, uEnde: { value: new THREE.Color(...e as [number, number, number]) } });
const ARTEN = {
  heiss: { f: F([0.80, 0.91, 1.0], [0.10, 0.36, 1.0], [0.11, 0.13, 0.62]), glut: [0.5, 0.72, 1] },
  kalt: { f: F([0.75, 0.82, 0.9], [0.42, 0.52, 0.66], [0.2, 0.25, 0.32]), glut: [0.8, 0.9, 1] },
  warm: { f: F([1.0, 0.90, 0.74], [1.0, 0.42, 0.12], [0.5, 0.12, 0.05]), glut: [1, 0.7, 0.42] },
  ferrox: { f: F([0.93, 0.82, 1.0], [0.46, 0.16, 1.0], [0.28, 0.05, 0.6]), glut: [0.75, 0.6, 1] },
};
export type StrahlArt = keyof typeof ARTEN;
export interface Jet { m: THREE.Mesh; r: number; rx: number; ry: number; u: Record<string, { value: any }> }
/** Düsenstrahl nach +Z aus einer Düse mit den Halbachsen rx, ry (m) */
export function machJet(rx: number, ry = rx, art: StrahlArt = 'heiss'): Jet {
  const u = { uZeit: zeit, uK: { value: 0 }, uLen: { value: 4 }, uAtm: { value: 0 }, uSaat: { value: Math.random() * 50 }, uHell: { value: 1 }, ...ARTEN[art].f };
  const m = new THREE.Mesh(JET_GEO, new THREE.ShaderMaterial({ uniforms: u, vertexShader: JET_VS, fragmentShader: JET_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.renderOrder = 3; m.visible = false; m.userData.sh = false; m.userData.shared = true;
  return { m, r: Math.sqrt(rx * ry), rx, ry, u };
}
/** k: Schub 0 … 1, l: Länge in Metern, atm: 1 in der Luft, eltern: Maßstab des Elternknotens (wird herausgerechnet) */
export function stellJet(j: Jet, k: number, l: number, atm: number, hell = 1, eltern = 1) {
  j.m.visible = k > 0.015; if (!j.m.visible) return;
  j.u.uK.value = k; j.u.uLen.value = l / j.r + REIN; j.u.uAtm.value = atm; j.u.uHell.value = hell;
  const s = 1 / eltern; j.m.scale.set(j.rx * WEIT * s, j.ry * WEIT * s, (l + REIN * j.r) * s);
}

// Triebwerke: Der Glühpunkt (Sprite) bleibt der Träger, das übrige Spiel schaltet und schwenkt ihn
interface Triebwerk { jet: Jet; licht: THREE.PointLight | null; lichtR: number; k: number; vor: number; lang: number; glut: number[] }
/** rx, ry: Halbachsen der Düse · vor: Abstand Düsenende → Glühpunkt (er sitzt etwas dahinter) · lang: Längenfaktor (große Schiffe, kleine Düsen)
 *  lichtR: Halbmesser der ganzen Düsengruppe, für die dieses Triebwerk leuchtet (0 = kein Licht) */
export function triebwerkAn(sp: THREE.Sprite, rx: number, ry: number, o: { vor: number; lang?: number; lichtR?: number; art?: StrahlArt }) {
  const jet = machJet(rx, ry, o.art), l = o.lichtR ? new THREE.PointLight(0x6fa8ff, 0, 16, 2) : null;
  sp.add(jet.m); if (l) { l.visible = false; sp.add(l); }
  sp.scale.setScalar(2.2 * jet.r);      // bis zum ersten Einstellen
  sp.userData.triebwerk = { jet, licht: l, lichtR: o.lichtR || 0, k: 0.2, vor: o.vor, lang: o.lang || 1, glut: ARTEN[o.art || 'heiss'].glut } as Triebwerk;
}
/** je Bild: schub 0 … 1, reise: Navigationsflug, atm: in der Luft, licht: eigenes Schiff (andere leuchten nur, sie beleuchten nichts) · sofort: einmaliges Einstellen */
export function triebwerkStellen(sp: THREE.Sprite, schub: number, reise = false, atm = false, licht = false, sofort = false) {
  const T = sp.userData.triebwerk as Triebwerk | undefined; if (!T) return; const dt = Math.min(0.05, takt), r = T.jet.r;
  const ziel = 0.14 + 0.72 * schub + (reise ? 0.14 : 0), trag = Math.min(1.6, Math.max(0.5, Math.sqrt(0.86 / r)));      // große Düsen reagieren träger
  T.k = sofort ? ziel : T.k + (ziel - T.k) * Math.min(1, dt * trag * (ziel > T.k ? 7 : 3.2));      // zündet schnell, klingt langsam ab
  const k = T.k, zittern = 1 + 0.035 * Math.sin(zeit.value * 61 * trag + T.jet.u.uSaat.value) + 0.025 * Math.sin(zeit.value * 97 * trag);
  const s = r * (1.9 + 1.3 * k), m = sp.material as THREE.SpriteMaterial; sp.scale.setScalar(s); m.opacity = 0.1 + 0.16 * k; m.color.setRGB(T.glut[0], T.glut[1], T.glut[2]);
  stellJet(T.jet, k, r * T.lang * (1.8 + 6.2 * k * k + (reise ? 3.5 : 0)) * zittern, atm ? 1 : 0, 1, s);
  T.jet.m.position.z = -(T.vor + REIN * r) / s;
  const g = sp.userData.gondel as { y: number; z: number; dy: number; dz: number } | undefined;
  if (g) {      // Harpyie: Die Gondeln klappen mit dem Fahrwerk nach unten (gltfShips.ts, Gruppe „fw“), der Strahl schwenkt mit
    const q = Math.min(1, Math.max(0, ((sp.parent?.userData.gearRig?.p.fw ?? 1) - 0.08) / 0.84)), a = Math.PI / 2 * (1 - q * q * (3 - 2 * q));
    sp.rotation.x = a; sp.position.y = g.y + g.dy * Math.cos(a) - g.dz * Math.sin(a); sp.position.z = g.z + g.dy * Math.sin(a) + g.dz * Math.cos(a);
  }
  if (T.licht) {
    const R = T.lichtR; T.licht.visible = licht && !drin; T.licht.intensity = (10 + 90 * k) * zittern * R * Math.max(1, R / 0.86) * (atm ? 2.6 : 1);
    T.licht.distance = (atm ? 30 : 16) * Math.max(1, R / 0.86); T.licht.position.z = R * (atm ? 2.6 : 1.4) / s;
  }
}
/** Zivilschiffe, Verbündete, Schiffe der Geschichte: Schub aus dem Tempo */
export const triebwerkeAn = (glows: THREE.Sprite[], schub: number, sofort = false) => { for (const g of glows) triebwerkStellen(g, schub, false, false, false, sofort); };

// ---------- Bergbaulaser ----------
const LAS_GEO = new THREE.BufferGeometry();
LAS_GEO.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); LAS_GEO.setIndex([0, 2, 1, 1, 2, 3]);
const LAS_VS = `
uniform vec3 uVon, uNach; uniform float uPx, uBreit; varying float vX, vS, vL, vMin;
void main() {
  vec3 ax = uNach - uVon; float L = length(ax); ax /= max(L, 1e-4);
  vec3 p = uVon + ax * (L * position.y), sicht = normalize(cameraPosition - p), quer = cross(ax, sicht); float ql = length(quer);
  quer = ql > 1e-3 ? quer / ql : normalize(cross(ax, vec3(0.0, 1.0, 0.01)));
  float dist = length(cameraPosition - p); vMin = uPx * dist;                    // Welt je Bildpunkt: dünner als gut ein Bildpunkt wird der Kern nie
  vMin /= uBreit; float breit = max(1.5, vMin * 14.0);                           // ab hier in Strahlbreiten: große Schiffe haben dickere Strahlen
  vX = position.x * breit; vS = position.y * L; vL = L;
  gl_Position = projectionMatrix * viewMatrix * vec4(p + quer * (vX * uBreit), 1.0);
}`;
const LAS_FS = `
uniform float uZeit, uKraft, uHitze; varying float vX, vS, vL, vMin;
${RAUSCH}
void main() {
  float s = vS, x = abs(vX), nahQ = exp(-s * 0.9), nahZ = exp(-(vL - s) * 0.55);
  // Energie läuft zum Ziel: grobe Schübe und feines Korn
  float n1 = sNoise(vec3(s * 0.22 - uZeit * 26.0, 3.1, 0.0)), n2 = sNoise(vec3(s * 1.5 - uZeit * 85.0, 9.7, uZeit * 3.0));
  float puls = 0.72 + 0.55 * n1 * n1 + 0.25 * n2;
  float wk = max((0.045 + 0.035 * n1 + 0.07 * nahQ + 0.05 * nahZ) * uKraft, vMin * 0.75);
  float dunn = min(1.0, (0.06 * uKraft + 0.02) / wk + 0.45);
  float kern = exp(-pow(x / wk, 2.0)) * puls * dunn;
  float wh = max(0.17 + 0.05 * n1 + 0.16 * nahQ + 0.2 * nahZ, vMin * 1.8);
  float huelle = exp(-pow(x / wh, 1.6)) * (0.55 + 0.6 * n2) * puls;
  // zwei Fäden, die sich um den Kern winden
  float ph = s * 1.9 - uZeit * 34.0, am = 0.16 + 0.05 * n2, f = 0.0;
  for (int i = 0; i < 2; i++) { float w = ph + 3.14159 * float(i), o = sin(w) * am; f += exp(-pow((vX - o) / max(0.022, vMin * 0.6), 2.0)) * (0.55 + 0.45 * cos(w)); }
  f *= 0.55 * smoothstep(0.02, 0.006, vMin);                                   // aus der Ferne nur noch Flimmern
  float hof = exp(-x / max(0.36, vMin * 3.5)) * 0.16 * (0.8 + 0.4 * n1);
  float rand = 1.0 - smoothstep(0.7, 1.0, x / max(1.5, vMin * 14.0)), an = smoothstep(0.0, 0.12, s);
  vec3 glut = mix(vec3(1.0, 0.34, 0.06), vec3(1.0, 0.16, 0.03), uHitze);
  vec3 col = vec3(1.0, 0.86, 0.62) * kern * 2.6 + glut * huelle * 1.05 + vec3(1.0, 0.55, 0.2) * f * 1.3 + glut * hof * 0.7;
  gl_FragColor = vec4(col * uKraft * rand * an, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
// Blendpunkt: weicher Kern, ungleiche Zacken, flackert (am Laserkopf und am Einschlag)
const BL_FS = `
uniform float uZeit, uK, uSaat; uniform vec3 uFarbe; varying vec2 vUv;
${RAUSCH}
void main() {
  vec2 p = vUv * 2.0 - 1.0; float r = length(p), w = atan(p.y, p.x);
  float z = sNoise(vec3(cos(w) * 3.2, sin(w) * 3.2, uZeit * 14.0 + uSaat)); z *= z;
  float g = exp(-r * r * 60.0) * 5.0 + exp(-r * 9.0) * 0.8 + exp(-r * (15.0 - 11.0 * z)) * z * 1.4;
  g *= 1.0 - smoothstep(0.7, 1.0, r);
  gl_FragColor = vec4(mix(uFarbe, vec3(1.0, 0.94, 0.82), clamp(g * 0.4, 0.0, 1.0)) * g * uK, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const BL_VS = `varying vec2 vUv; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[0].xyz); mv.xyz += normalize(-mv.xyz) * s * 0.12; mv.xy += position.xy * s; gl_Position = projectionMatrix * mv; }`;
const QUAD = new THREE.PlaneGeometry(2, 2);
export function blende(f: THREE.Color) {
  const u = { uZeit: zeit, uK: { value: 0 }, uSaat: { value: Math.random() * 30 }, uFarbe: { value: f } };
  const m = new THREE.Mesh(QUAD, new THREE.ShaderMaterial({ uniforms: u, vertexShader: BL_VS, fragmentShader: BL_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 4; m.userData.sh = false; scene.add(m); return { m, u };
}
interface Las { fremd: ReturnType<typeof blende> | null; fk: number; m: THREE.Mesh; u: Record<string, { value: any }>; kopf: ReturnType<typeof blende>; k: number; an: boolean }
const las: Las[] = [], fremde = new Map<string, Las>();
let ziel: ReturnType<typeof blende> | null = null, lKopf: THREE.PointLight, lZiel: THREE.PointLight, zielK = 0, drin = false, takt = 0.016, funkT = 0, staubT = 0;
const _d = new THREE.Vector3(), trefferN = new THREE.Vector3();
function einLas(fremd: boolean): Las {
    const u = { uZeit: zeit, uVon: { value: new THREE.Vector3() }, uNach: { value: new THREE.Vector3() }, uPx: { value: 0.001 }, uKraft: { value: 0 }, uBreit: { value: 1 }, uHitze: { value: 0 } };
    const m = new THREE.Mesh(LAS_GEO, new THREE.ShaderMaterial({ uniforms: u, vertexShader: LAS_VS, fragmentShader: LAS_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 3; m.userData.sh = false; scene.add(m);
    const l: Las = { m, u, kopf: blende(new THREE.Color(1, 0.42, 0.1)), fremd: fremd ? blende(new THREE.Color(1, 0.4, 0.08)) : null, fk: 0, k: 0, an: false }; las.push(l); return l;
}
function lasBauen() {
  einLas(false); einLas(false);
  ziel = blende(new THREE.Color(1, 0.4, 0.08));
  lKopf = new THREE.PointLight(0xff8a3a, 0, 14, 2); lZiel = new THREE.PointLight(0xff7a2a, 0, 70, 2); lKopf.visible = lZiel.visible = false; scene.add(lKopf, lZiel);
}
/** Strahl i in diesem Bild zeigen */
export function laserZeigen(i: number, von: THREE.Vector3, nach: THREE.Vector3, hitze: number, breit = 1) {
  if (!las.length) lasBauen(); const l = las[i]; if (!l) return;
  l.an = true; l.u.uVon.value.copy(von); l.u.uNach.value.copy(nach); l.u.uHitze.value = Math.min(1, hitze / 100); l.u.uBreit.value = breit;
}
/** Laser anderer (Schürfer, Bergbaudrohnen): eigener Strahl je Schlüssel, mit Blendpunkt am Fels, ohne Licht. n: Flächenrichtung für Funken und Staub */
export function laserFremd(id: string, von: THREE.Vector3, nach: THREE.Vector3, breit: number, n: THREE.Vector3, dt: number) {
  if (!las.length) lasBauen(); let l = fremde.get(id); if (!l) { l = einLas(true); fremde.set(id, l); }
  l.an = true; l.u.uVon.value.copy(von); l.u.uNach.value.copy(nach); l.u.uBreit.value = breit; l.fremd!.m.position.copy(nach);
  if (l.k < 0.6 || nach.distanceToSquared(camera.position) > 1.4e6) return;
  l.fk += dt * 30 * Math.min(1, breit + 0.2);
  for (; l.fk > 1; l.fk--) {
    sparks(nach.x, nach.y, nach.z, n.x, n.y, n.z, Math.random() < 0.4 ? '#fff0c8' : '#ff9a3c', 1, rand(14, 50) * breit, rand(0.25, 0.8), 0.75, 0.022);
    if (breit > 0.6 && Math.random() < 0.09) ngSpawn('dust', nach.x + n.x, nach.y + n.y, nach.z + n.z, { vx: n.x * rand(2, 6), vy: n.y * rand(2, 6), vz: n.z * rand(2, 6), drag: 0.7, s0: 1.2, s1: rand(4, 7), life: rand(1.6, 3), a: 0.25, col: '#9a948c', heat: 0.2, fin: 0.12, fout: 0.7 });
  }
}
const _ray = new THREE.Raycaster();
/** Einschlag genau auf der Gesteinsfläche (gezielt wird mit einer Kugel): Strahl von o in Richtung d gegen das Netz des Brockens; ohne Treffer bleibt `to` */
export function felsTreffer(a: { mesh: THREE.Object3D; x: number; y: number; z: number }, o: THREE.Vector3, d: THREE.Vector3, to: THREE.Vector3, n: THREE.Vector3) {
  a.mesh.updateMatrixWorld(); _ray.set(o, d); _ray.far = 2000; const h = _ray.intersectObject(a.mesh, false)[0];
  if (h && h.face) { to.copy(h.point); n.copy(h.face.normal).transformDirection(a.mesh.matrixWorld); if (n.dot(d) > 0) n.negate(); }
  else n.set(to.x - a.x, to.y - a.y, to.z - a.z).normalize();
}
/** Einschlag am Fels: Punkt, Flächenrichtung, Gesteinsfarbe */
export function laserEinschlag(p: THREE.Vector3, n: THREE.Vector3, dt: number, farbe: string) {
  if (!las.length) lasBauen(); if (!ziel) return;
  zielAn = true; ziel.m.position.copy(p); trefferN.copy(n); lZiel.position.copy(p).addScaledVector(n, 2.2);
  if (las[0].k < 0.6) return;      // der Strahl lädt noch auf
  funkT += dt * 95; staubT += dt * 9;
  for (; funkT > 1; funkT--) {
    sparks(p.x, p.y, p.z, n.x, n.y, n.z, Math.random() < 0.4 ? '#fff0c8' : '#ff9a3c', 1, rand(18, 62), rand(0.25, 0.9), 0.75, 0.022);
    if (Math.random() < 0.13) splitter(p, n);
  }
  for (; staubT > 1; staubT--) ngSpawn('dust', p.x + n.x * 0.5, p.y + n.y * 0.5, p.z + n.z * 0.5, { vx: n.x * rand(2, 7) + rand(-2.5, 2.5), vy: n.y * rand(2, 7) + rand(-2.5, 2.5), vz: n.z * rand(2, 7) + rand(-2.5, 2.5), drag: 0.7, s0: rand(0.8, 1.6), s1: rand(4, 7.5), life: rand(1.6, 3), a: 0.3, col: farbe, heat: 0.25, fin: 0.12, fout: 0.7 });
}
let zielAn = false;
/** Der Brocken zerfällt: Staubwolke und kantige Splitter statt bunter Punkte */
export function brockenZerfall(x: number, y: number, z: number, r: number, farbe: string) {
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < 44; i++) { n.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); p.set(x, y, z).addScaledVector(n, r * rand(0.1, 0.5)); splitter(p, n, rand(1, 3.4), i % 3 ? 0 : 0.5); }
  for (let i = 0; i < 16; i++) { n.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); const v = rand(2, 7); ngSpawn('dust', x + n.x * r * 0.3, y + n.y * r * 0.3, z + n.z * r * 0.3, { vx: n.x * v, vy: n.y * v, vz: n.z * v, drag: 0.6, s0: r * rand(0.3, 0.6), s1: r * rand(1, 1.9), life: rand(1.8, 3.6), a: 0.42, col: farbe, heat: 0, fin: 0.06, fout: 0.75 }); }
  sparks(x, y, z, 0, 0, 0, '#ffb060', 26, 45, 0.8, 1, 0.03);
}
/** Erz läuft als feine Striche den Strahl entlang zum Schiff */
export function erzStrom(von: THREE.Vector3, nach: THREE.Vector3, farbe: string) {
  _d.copy(nach).sub(von); const L = _d.length(); _d.normalize();
  for (let i = 0; i < 5; i++) { const s = rand(0, Math.min(10, L * 0.3)); sparks(von.x + _d.x * s, von.y + _d.y * s, von.z + _d.z * s, _d.x, _d.y, _d.z, farbe, 1, L * 2.6, 0.7, 0.02, 0.03); }
}

// Splitter: kleine kantige Brocken, glühen beim Abplatzen und kühlen dunkel aus
const SMAX = 70, SP = Array.from({ length: SMAX }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), a: new THREE.Vector3(), w: 0, s: 0, t: 1, l: 0 }));
const SPM = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), SMAX);
SPM.frustumCulled = false; SPM.visible = false; SPM.userData.sh = false; let spi = 0;
SPM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SMAX * 3).fill(0.3), 3);
(SPM.material as THREE.MeshLambertMaterial).onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat spG = max(0.0, vColor.r - vColor.b * 1.6); totalEmissiveRadiance += vec3(1.0, 0.34, 0.06) * spG * 2.4;'); };
scene.add(SPM);
export function splitter(p: THREE.Vector3, n: THREE.Vector3, k = 1, alt = 0, v?: { x: number; y: number; z: number }) {      // k: Größe, alt: schon so lange abgekühlt, v: Fahrt des Ziels
  const s = SP[spi = (spi + 1) % SMAX]; s.p.copy(p); s.v.set(n.x + rand(-0.8, 0.8), n.y + rand(-0.8, 0.8), n.z + rand(-0.8, 0.8)).normalize().multiplyScalar(rand(5, 17)); if (v) { s.v.x += v.x; s.v.y += v.y; s.v.z += v.z; }
  s.a.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); s.w = rand(2, 9); s.s = rand(0.05, 0.19) * k; s.t = alt; s.l = alt + rand(1.2, 2.8) * (k > 1 ? 1.4 : 1); s.q.setFromAxisAngle(s.a, rand(0, 6));
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _c = new THREE.Color();

/** Shader und Bilder vorab, damit der erste Schuss nicht ruckelt */
let warm = false;
export function strahlenWarm() {
  if (warm) return; warm = true; if (!las.length) lasBauen(); ngLaden('dust');
  const g = new THREE.Group(), im = new THREE.InstancedMesh(SPM.geometry, SPM.material, 1); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
  g.add(new THREE.Mesh(LAS_GEO, las[0].m.material), new THREE.Mesh(QUAD, ziel!.m.material), im); compileFor(g, scene);
}

/** jedes Bild (main.ts), auch wenn nichts feuert: Zeit, Ein- und Ausklingen, Licht. innen: Kamera im Schiff oder Cockpit */
export function strahlenTakt(dt: number, innen: boolean) {
  if (!NGT.lief) updateNg(dt); NGT.lief = false;      // Staubwolken: zu Fuß treibt sie footfx.ts an
  takt = dt; drin = innen; zeit.value = (zeit.value + dt) % 600;
  if (las.length) {
    const px = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / Math.max(1, view.H); let kopfK = 0;
    las.forEach(l => {
      l.k += ((l.an ? 1 : 0) - l.k) * Math.min(1, dt * (l.an ? 7 : 16)); if (!l.an && l.k < 0.02) l.k = 0;
      const k = l.k * (0.94 + 0.06 * Math.sin(zeit.value * 73)); const st = Math.max(0, Math.min(1, (l.k - 0.4) / 0.45)); l.m.visible = st > 0; l.u.uKraft.value = k * st;      // erst glüht der Kopf auf, dann bricht der Strahl los
      if (l.an && st < 0.2 && !l.fremd) zielAn = false; l.u.uPx.value = px;
      l.kopf.m.visible = l.k > 0; if (l.k > 0) { l.kopf.m.position.copy(l.u.uVon.value); l.kopf.m.scale.setScalar((1.5 + 0.5 * k) * l.u.uBreit.value); l.kopf.u.uK.value = k * 0.9; if (!l.fremd && l.k > kopfK) { kopfK = l.k; _d.copy(l.u.uNach.value).sub(l.u.uVon.value).normalize(); lKopf.position.copy(l.u.uVon.value).addScaledVector(_d, 0.9); } }
      if (l.fremd) { l.fremd.m.visible = st > 0; l.fremd.m.scale.setScalar(3.4 * l.u.uBreit.value); l.fremd.u.uK.value = st * k * (0.8 + 0.4 * Math.random()); }
      l.an = false;
    });
    lKopf.visible = kopfK > 0 && !innen; lKopf.intensity = 38 * kopfK * (0.85 + 0.3 * Math.random());
    zielK += ((zielAn ? 1 : 0) - zielK) * Math.min(1, dt * (zielAn ? 14 : 5)); if (!zielAn && zielK < 0.01) zielK = 0;
    const fl = 0.8 + 0.4 * Math.random(); ziel!.m.visible = zielK > 0; ziel!.m.scale.setScalar(3.4); ziel!.u.uK.value = zielK * zielK * fl;
    lZiel.visible = zielK > 0; lZiel.intensity = 150 * zielK * fl; zielAn = false;
  }
  let an = 0;
  for (let i = 0; i < SMAX; i++) {
    const s = SP[i]; if (s.t >= s.l) { _m.makeScale(0, 0, 0); SPM.setMatrixAt(i, _m); continue; }
    an++; s.t += dt; s.p.addScaledVector(s.v, dt); s.q.premultiply(_q.setFromAxisAngle(s.a, s.w * dt)); const f = Math.min(1, (s.l - s.t) * 3), g = Math.exp(-s.t * 2.6);
    _m.compose(s.p, s.q, _s.set(s.s * f, s.s * 0.6 * f, s.s * 1.3 * f)); SPM.setMatrixAt(i, _m); SPM.setColorAt(i, _c.setRGB(0.22 + 0.9 * g, 0.2 + 0.2 * g, 0.19));
  }
  SPM.visible = an > 0; if (an) { SPM.instanceMatrix.needsUpdate = true; SPM.instanceColor!.needsUpdate = true; }
}
