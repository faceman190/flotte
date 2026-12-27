import * as THREE from 'three';
import { NEON_GLSL, NEON_T, NEON_FEST } from './neon';
import { symbolSvg } from '../ui/kasinoSymbole';
import { WALZE, AUTO_DREI } from '../../server/kasinoRegeln.mjs';

// ---------- Bewegte Zutaten auf dem Deck der „Feierabend“ (docs/kasino.md): Schirme der Automaten, Sternkarte in der Bar ----------
// Alles rechnet die Grafikkarte aus der gemeinsamen Uhr (neon.ts); je Bild muss hier niemand etwas stellen. Zusammen weniger als zehn Zeichenaufrufe.
// Die Walzen auf den Schirmen im Raum laufen zur Schau. Sie ziehen ihre Felder gleich verteilt wie das echte Spiel, zeigen also nicht mehr Treffer, als es gibt.
const TEXT = 'varying vec3 vHP; varying vec3 vHN; varying vec3 vHV; varying vec2 vHU;';
/** Hologramm: helle Ränder, wandernde Zeilen; dreh = Umdrehungen je Sekunde um die eigene Hochachse */
function holoMat(farbe: number[], farbe2: number[], dreh: number, h: number, k = 1, map: THREE.Texture | null = null) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, defines: map ? { BILD: 1 } : {},
    uniforms: { nT: NEON_T, nFest: NEON_FEST, a: { value: new THREE.Vector3(...farbe) }, b: { value: new THREE.Vector3(...farbe2) }, w: { value: new THREE.Vector4(dreh * Math.PI * 2, h, k, 0) }, map: { value: map } },
    vertexShader: `uniform float nT; uniform vec4 w; ${TEXT}
#include <common>
#include <logdepthbuf_pars_vertex>
void main() { float t = nT * w.x, c = cos(t), s = sin(t); mat3 R = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); vec3 transformed = R * position; transformed.y += sin(nT * 0.8 + transformed.x * 0.0) * 0.02 * w.y; vHP = transformed; vHU = uv; vHN = normalMatrix * (R * normal);
  vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); vHV = -mvPosition.xyz; gl_Position = projectionMatrix * mvPosition;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: `uniform float nT; uniform float nFest; uniform vec3 a; uniform vec3 b; uniform vec4 w; uniform sampler2D map; ${TEXT}
#include <common>
#include <logdepthbuf_pars_fragment>
void main() {
#include <logdepthbuf_fragment>
  float y = vHP.y / w.y, r = 1.0 - abs(dot(normalize(vHN), normalize(vHV))), z = fract(y * 26.0 - nT * 0.9), fz = fwidth(y * 26.0); float zeile = mix(smoothstep(0.0, 0.25, z) * smoothstep(0.75, 0.5, z), 0.45, clamp(fz * 1.5, 0.0, 1.0));
  float lauf = smoothstep(0.12, 0.0, abs(fract(y * 0.5 - nT * 0.16) - 0.5));
#ifdef BILD
  vec4 q = texture2D(map, vHU); vec3 c = q.rgb * q.a * (0.55 + 0.5 * zeile + 0.6 * lauf);
#else
  vec3 c = mix(a, b, clamp(y, 0.0, 1.0)) * (0.10 + 0.5 * zeile * (0.3 + r) + 0.95 * pow(r, 2.2) + 0.5 * lauf);
#endif
  gl_FragColor = vec4(c * w.z * (0.94 + 0.06 * sin(nT * 7.0)) * (1.0 + 0.8 * nFest), 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
}
const glockenProfil = (r: number) => [[0.02, 1.5], [0.2, 1.48], [0.42, 1.38], [0.56, 1.15], [0.62, 0.85], [0.68, 0.5], [0.8, 0.22], [1.0, 0.0], [0.94, 0.02], [0.72, 0.24]].map(([x, y]) => new THREE.Vector2(x * r, y * r));
/** Schichtglocke als Hologramm: Unterkante bei y = 0, Halbmesser r */
export function holoGlocke(r: number): THREE.Group {
  const g = new THREE.Group(), m = holoMat([1.0, 0.36, 0.10], [1.0, 0.62, 0.28], 0.05, r * 1.6, 0.5), k = holoMat([0.95, 0.12, 0.30], [1.0, 0.5, 0.24], 0.05, r * 1.6, 0.8);
  const kl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 16, 10), k); kl.position.y = -r * 0.1;
  const gl = new THREE.Mesh(new THREE.LatheGeometry(glockenProfil(r), 40), m), ri = [0.72, 1.06].map((f, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r * f, r * 0.022, 6, 48).rotateX(Math.PI / 2), k); t.position.y = i ? r * 0.03 : r * 0.38; return t; });
  g.add(gl, kl, ...ri); g.userData.shared = true; return g;
}

function leinwand(w: number, h: number, malen: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d')!, t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  malen(c); return { t, neu: () => { c.clearRect(0, 0, w, h); malen(c); t.needsUpdate = true; } };
}
const SCHRIFT = '"Saira Condensed", Rajdhani, sans-serif';
const schriftDa = () => (document.fonts?.load ? document.fonts.load(`700 80px "Saira Condensed"`).catch(() => null) : Promise.resolve(null));
function gold(c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, breite = 0) {      // Metallschrift: dunkle Kontur, Goldverlauf mit Horizont, Lichtkante
  c.font = `700 ${px}px ${SCHRIFT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const b = breite && c.measureText(s).width > breite ? breite : undefined;
  c.lineJoin = 'round'; c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = px * 0.12; c.shadowOffsetY = px * 0.05; c.strokeStyle = '#2a1408'; c.lineWidth = px * 0.13; c.strokeText(s, x, y, b); c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetY = 0;
  const g = c.createLinearGradient(0, y - px * 0.42, 0, y + px * 0.42); g.addColorStop(0, '#fff6dc'); g.addColorStop(0.42, '#e6b566'); g.addColorStop(0.52, '#8a5520'); g.addColorStop(0.62, '#c98f48'); g.addColorStop(1, '#f7dca4'); c.fillStyle = g; c.fillText(s, x, y, b); c.strokeStyle = 'rgba(255,246,220,.55)'; c.lineWidth = Math.max(1, px * 0.012); c.strokeText(s, x, y - px * 0.008, b);
}

// ---------- Schirme der Automaten ----------
function schirme(orte: { x: number; y: number; g: number }[], T: THREE.Matrix4) {
  const SYM = ['G', 'K', 'Z', 'E', 'B', 'S'], P = 160;
  const atlas = leinwand(P * 6, P, () => {}), kopf = leinwand(2048, 416, c => [['#6e1626', '#2b0a12'], ['#23303f', '#0c1118'], ['#4a3218', '#170f08'], ['#14504a', '#071d1b']].forEach(([h, t], i) => {      // Kopfschirm: vier Grundtöne, Strahlen, Glocke, Name in Metall
    const X = i * 512; c.save(); c.beginPath(); c.rect(X, 0, 512, 416); c.clip(); const g = c.createRadialGradient(X + 256, 170, 20, X + 256, 200, 330); g.addColorStop(0, h); g.addColorStop(0.7, t); g.addColorStop(1, '#050405'); c.fillStyle = g; c.fillRect(X, 0, 512, 416);
    c.fillStyle = 'rgba(230,181,102,.10)'; for (let k = 0; k < 36; k += 2) { const a = k / 36 * Math.PI * 2, b = (k + 1) / 36 * Math.PI * 2; c.beginPath(); c.moveTo(X + 256, 190); c.lineTo(X + 256 + Math.cos(a) * 420, 190 + Math.sin(a) * 420); c.lineTo(X + 256 + Math.cos(b) * 420, 190 + Math.sin(b) * 420); c.fill(); }
    c.strokeStyle = '#b9833f'; c.lineWidth = 3; c.strokeRect(X + 16, 16, 480, 384); c.lineWidth = 1.5; c.strokeRect(X + 25, 25, 462, 366); for (const [x, y] of [[25, 25], [487, 25], [25, 391], [487, 391]]) { c.save(); c.translate(X + x, y); c.rotate(Math.PI / 4); c.fillStyle = '#d8a55a'; c.fillRect(-7, -7, 14, 14); c.restore(); }
    gold(c, 'SCHICHT', X + 256, 112, 108, 420); gold(c, 'GLOCKE', X + 256, 218, 120, 430);
    c.fillStyle = 'rgba(8,5,5,.72)'; c.fillRect(X + 60, 296, 392, 66); c.strokeStyle = '#b9833f'; c.lineWidth = 2; c.strokeRect(X + 60, 296, 392, 66); c.font = `600 40px ${SCHRIFT}`; c.fillStyle = '#f3e3c6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`DREI GLOCKEN ${AUTO_DREI.G} ×`, X + 256, 331, 370); c.restore();
  }));
  SYM.forEach((s, i) => { const im = new Image(); im.onload = () => { (atlas.t.image as HTMLCanvasElement).getContext('2d')!.drawImage(im, i * P + 10, 10, P - 20, P - 20); atlas.t.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(symbolSvg(s, 256)); });
  schriftDa().then(kopf.neu);
  // zwei gewölbte Flächen in Geräteachsen (Blender x, y, z → x, z, −y): Hauptschirm um 10,5° geneigt, Kopfschirm um 6,1° (fe_kit.py, automat_)
  const teil = (h: number, y: number, z: number, k: number, art: number) => { const g = new THREE.PlaneGeometry(0.655, h, 12, 1), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, -0.018 * (p.getX(i) / 0.33) ** 2); g.rotateX(k); g.translate(0, y, z); g.setAttribute('aArt', new THREE.Float32BufferAttribute(new Array(p.count).fill(art), 1)); return g; };
  const A = teil(0.53, 1.225, 0.224, -0.183, 0), B = teil(0.52, 1.845, 0.188, -0.107, 1), geo = new THREE.BufferGeometry();
  for (const n of ['position', 'normal', 'uv', 'aArt']) { const a = A.attributes[n] as THREE.BufferAttribute, b = B.attributes[n] as THREE.BufferAttribute; geo.setAttribute(n, new THREE.BufferAttribute(new Float32Array([...(a.array as Float32Array), ...(b.array as Float32Array)]), a.itemSize)); }
  const nA = A.attributes.position.count; geo.setIndex([...Array.from(A.index!.array), ...Array.from(B.index!.array, v => v + nA)]);
  geo.setAttribute('aSaat', new THREE.InstancedBufferAttribute(new Float32Array(orte.map((_, i) => i + 1)), 1));
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { nT: NEON_T, nFest: NEON_FEST, tS: { value: atlas.t }, tK: { value: kopf.t }, nW: { value: WALZE.map((s: string) => SYM.indexOf(s)) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aArt; attribute float aSaat; varying vec2 vSU; varying float vSA; varying float vSS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSU = uv; vSA = aArt; vSS = aSaat;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float nT; uniform float nFest; uniform sampler2D tS; uniform sampler2D tK; uniform float nW[20]; varying vec2 vSU; varying float vSA; varying float vSS;' + NEON_GLSL)
      .replace('#include <color_fragment>', `
float sNr = floor(vSS + 0.5); vec3 sA = vec3(0.0); vec2 sG = fwidth(vSU);      // Gerätenummer glatt runden: zwischen den Ecken gemittelt schwankt sie sonst je Bildpunkt
if (vSA > 0.5) {
  sA = texture2D(tK, vec2((mod(sNr, 4.0) + clamp(vSU.x, 0.004, 0.996)) * 0.25, vSU.y)).rgb * 1.05; float gl = smoothstep(0.10, 0.0, abs(vSU.x + vSU.y * 0.4 - fract(nT * 0.13 + sNr * 0.37) * 2.6 + 0.5)); sA += sA * gl * 0.7 + gl * 0.012;
} else {
  float n = 0.0; vec2 u = vSU; sA = mix(vec3(0.020, 0.006, 0.008), vec3(0.075, 0.012, 0.020), smoothstep(0.9, 0.1, length((u - 0.5) * vec2(1.0, 1.2))));
  float rx = (u.x - 0.05) / 0.3, ri = floor(rx), rf = fract(rx); vec2 rq = vec2((rf - 0.04) / 0.92, (u.y - 0.12) / 0.76);
  if (ri >= 0.0 && ri < 3.0 && rq.x > 0.0 && rq.x < 1.0 && rq.y > 0.0 && rq.y < 1.0) {
    float dauer = 9.0 + mod(sNr * 2.7, 4.0), z = nT / dauer + sNr * 0.61, c = floor(z), t = fract(z) * dauer - ri * 0.45;
    float s0 = floor(nHash(vec2(c - 1.0, sNr * 3.0 + ri)) * 20.0), s1 = floor(nHash(vec2(c, sNr * 3.0 + ri)) * 20.0) + 40.0, e = clamp(t / 3.0, 0.0, 1.0), k = 1.0 - pow(1.0 - e, 3.0);
    float p = mix(s0, s1, k), v = (s1 - s0) * pow(1.0 - e, 2.0) * step(0.0, t) * step(e, 0.999), y = (0.5 - rq.y) * 3.0 + p + 0.5, f = floor(y); int ix = int(mod(f, 20.0));
    vec2 q = vec2(rq.x, 1.0 - fract(y)); float si = nW[ix]; vec2 gx = vec2(sG.x / 0.276 / 6.0, 0.0), gy = vec2(0.0, max(sG.y / 0.76 * 3.0, v * 0.010));
    vec4 b = textureGrad(tS, vec2((si + clamp(q.x, 0.01, 0.99)) / 6.0, q.y), gx, gy); float rand = smoothstep(0.0, 0.32, rq.y) * smoothstep(1.0, 0.68, rq.y);
    float wo = 0.55 + 0.45 * sqrt(max(0.0, 1.0 - pow(abs(rq.x * 2.0 - 1.0), 4.0))); vec3 fe = vec3(0.70, 0.62, 0.48); sA = mix(fe, b.rgb, b.a) * wo * mix(0.12, 0.92, rand); sA *= 1.0 - 0.30 * smoothstep(0.012, 0.0, abs(fract((rq.y) * 3.0) - 0.5) - 0.488); sA = mix(sA, vec3(0.45, 0.02, 0.04), smoothstep(0.007, 0.003, abs(rq.y - 0.5)) * 0.75);      // helle Walze, rote Gewinnlinie
  }
  vec2 ra = min(u, 1.0 - u); float li = smoothstep(0.022, 0.008, abs(min(ra.x, ra.y * 0.8) - 0.028)); sA = mix(sA, vec3(0.62, 0.40, 0.17) * (0.75 + 0.35 * sin((u.x * 5.0 + u.y * 4.0) - nT * 0.9)), li);
}
sA *= 0.94 + 0.06 * sin(vSU.y * 260.0) * clamp(1.0 - sG.y * 60.0, 0.0, 1.0); sA *= 1.0 + 0.4 * nFest; diffuseColor.rgb = min(sA, vec3(0.95));`);
  };
  m.customProgramCacheKey = () => 'neon-automat';
  const im = new THREE.InstancedMesh(geo, m, orte.length);
  orte.forEach((o, i) => im.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(T, new THREE.Matrix4().makeRotationY(o.g).setPosition(o.x, 0, -o.y))));
  im.frustumCulled = false; return im;
}
/** Zutaten des Decks; T: Planlage (glTF: x Ost, y oben, z Süd) → Innenraum. orte: Automaten mit Lage und Drehung aus deck_feierabend.json */
export function neonDeko(stellen: { x: number; y: number; g?: number }[], T: THREE.Matrix4): THREE.Group {
  const g = new THREE.Group(), plan = new THREE.Group(); plan.matrixAutoUpdate = false; plan.matrix.copy(T);
  const hin = (o: THREE.Object3D, x: number, y: number, z: number) => { o.position.set(x, z, -y); plan.add(o); };
  g.add(schirme(stellen.map(s => ({ x: s.x, y: s.y, g: s.g || 0 })), T), plan);
  // Galaxiekarte in der Bar: Kugel mit Bahnen
  const ku = holoMat([0.05, 0.36, 0.42], [0.25, 0.62, 0.66], 0.03, 0.8, 0.6); hin(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 2), ku), 54.6, -29.6, 1.45);
  [0.36, 0.54, 0.72].forEach((r, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 5, 56).rotateX(Math.PI / 2 + 0.05 * (i - 1)), ku); hin(t, 54.6, -29.6, 1.45); const p = new THREE.Mesh(new THREE.SphereGeometry(0.035 + i * 0.012, 12, 8).translate(r, 0, 0), holoMat([1, 0.5, 0.2], [1, 0.7, 0.4], 0.09 / (i + 1), 0.4, 1.0)); hin(p, 54.6, -29.6, 1.45); });
  g.traverse(o => { o.userData.shared = true; o.castShadow = o.receiveShadow = false; if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material instanceof THREE.ShaderMaterial) o.renderOrder = 4; });
  return g;
}
