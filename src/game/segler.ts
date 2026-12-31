import * as THREE from 'three';
import { scene, camera, view, compileFor } from '../core/engine';
import { rand } from '../core/util';
import { sparks } from './fx';
import { ngSpawn, ngLaden } from './ngfx';
import { decoLaden, decoVorlage } from '../models/bojen';

// =====================================================================================
// Waffen des Mauerseglers (31.12.2026, legendäres Schiff). Nutzer: „eigene VFX für die Laserschüsse der Kanonen und der Raketen“, „was Cooles für die Raketen“.
//  - Spulenkanone SK-20: Der Schuss sieht aus wie ein stürzender Segler: weißheiße Nadel, zwei angelegte Flügel aus Licht, dahinter winden sich ein
//    blauer und ein goldener Faden umeinander. Mündung: dreizackiger Stern, Stoßringe entlang des Laufs, Funkenbögen; der Lauf läuft zurück.
//  - Schwarmrakete SR-5: Die Hüllnasen klappen auf, sobald ein Ziel erfasst ist. Die Rakete wird kalt ausgestoßen, zündet, und zerfällt vor dem Ziel
//    in fünf Segler. Sie fächern auf, kreisen wie ein Vogelschwarm und schlagen nacheinander ein. Stehen mehrere Gegner beisammen, teilen sie sich auf.
// Modelle: asset-src/neu/mauersegler (ms_waffen.py am Schiff, ms_rakete.py → deco/Schwarmrakete). Doku: docs/mauersegler.md
// =====================================================================================

interface V3 { x: number; y: number; z: number }
const NULL: V3 = { x: 0, y: 0, z: 0 };
const BLAU = new THREE.Color(0.16, 0.5, 1.0), GOLD = new THREE.Color(1.0, 0.56, 0.12), WEISS = new THREE.Color(0.85, 0.94, 1.0);
const zeit = { value: 0 };
const RAUSCH = `
float h1(float n) { return fract(sin(n) * 43758.5453); }
float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }`;

// ---------- 1. Geschoss ----------
const BMAX = 260;
const bGeo = new THREE.InstancedBufferGeometry();
bGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); bGeo.setIndex([0, 2, 1, 1, 2, 3]);
const inst = (g: THREE.InstancedBufferGeometry, n: number, name: string, k: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
const bKopf = inst(bGeo, BMAX, 'aKopf', 3), bDir = inst(bGeo, BMAX, 'aDir', 3), bPar = inst(bGeo, BMAX, 'aPar', 4);      // Länge, Halbbreite, Helligkeit, Saat
bGeo.instanceCount = 0;
const bMat = new THREE.ShaderMaterial({
  uniforms: { uPx: { value: 0.001 }, uZeit: zeit },
  vertexShader: `
    attribute vec3 aKopf; attribute vec3 aDir; attribute vec4 aPar; uniform float uPx;
    varying vec2 vQ; varying vec4 vPar; varying float vB; varying float vAchse;
    void main() {
      float dist = length(cameraPosition - aKopf), w = max(aPar.y, 1.3 * uPx * dist), len = aPar.x;
      float b = max(1.9, 10.0 * uPx * dist);                                    // halbe Breite der Fläche: Platz für Flügel und Fäden
      vec3 blick = normalize(cameraPosition - aKopf), quer = cross(aDir, blick); float sl = length(quer);
      quer = sl > 0.02 ? quer / sl : normalize(cross(aDir, abs(aDir.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
      float s = position.y * (len + b) - b; vec3 p = aKopf - aDir * s + quer * position.x * b;
      vQ = vec2(position.x * b, s); vB = b; vPar = vec4(len, w, aPar.z * mix(1.0, aPar.y / w, 0.3), aPar.w); vAchse = smoothstep(0.02, 0.35, sl);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `
    uniform float uZeit; varying vec2 vQ; varying vec4 vPar; varying float vB; varying float vAchse;
    ${RAUSCH}
    void main() {
      float len = vPar.x, w = vPar.y, s = vQ.y, x = vQ.x, t = clamp(s / len, 0.0, 1.0), k = vB / 1.9;
      float rand_ = 1.0 - smoothstep(0.7, 1.0, abs(x) / vB), hinten = step(0.0, s);
      // Nadel: vorn spitz, weißheiß, nach hinten dünn
      float nw = w * (s < 0.0 ? max(0.02, 1.0 + s / (w * 7.0)) : mix(1.0, 0.25, smoothstep(0.0, 0.6, t)));
      float nadel = exp(-pow(abs(x) / nw, 2.2)) * (s < 0.0 ? step(-w * 7.0, s) : exp(-t * 3.6));
      // Flügel: zwei angelegte Schwingen, die vom Kopf nach hinten laufen und ausdünnen
      float sp = max(s + 0.35 * k, 0.0), fl = 0.30 * k * pow(sp / k, 0.62), fd = (abs(x) - fl) / (0.045 * k + 0.05 * sp);
      float fluegel = exp(-fd * fd) * exp(-sp / (2.3 * k)) * smoothstep(0.0, 0.5 * k, sp);
      float schwinge = smoothstep(fl + 0.1 * k, 0.0, abs(x)) * exp(-sp / (1.2 * k)) * 0.22 * step(0.001, sp);
      // Fäden: Doppelwendel, wird nach hinten weiter und reißt dann ab
      float ph = s * 1.55 - uZeit * 46.0 + vPar.w * 6.28, A = (0.10 + 0.62 * smoothstep(0.0, 0.75, t)) * k * (0.9 + 0.2 * n1(s * 1.7 + vPar.w * 9.0));
      float aus = hinten * smoothstep(0.0, 0.06, t) * pow(1.0 - t, 1.25), fein = (0.045 + 0.05 * t) * k;
      float f1 = exp(-pow((x - A * sin(ph)) / fein, 2.0)) * (0.62 + 0.38 * cos(ph)), f2 = exp(-pow((x + A * sin(ph)) / fein, 2.0)) * (0.62 - 0.38 * cos(ph));
      float riss = smoothstep(0.15, 0.6, n1(s * 2.6 + vPar.w * 31.0) + 0.75 - t);
      f1 *= aus * riss; f2 *= aus * riss;
      // Schein um Kopf und Bahn
      float r = length(vec2(x, s)) / (0.62 * k), kopf = exp(-r * r), schein = exp(-abs(x) / (0.30 * k)) * exp(-max(s, 0.0) / (len * 0.35)) * (1.0 - smoothstep(0.0, vB, -s));
      vec3 blau = vec3(0.10, 0.42, 1.0), gold = vec3(1.0, 0.50, 0.08), heiss = vec3(0.86, 0.95, 1.0);
      vec3 col = heiss * (nadel * 2.3 + kopf * mix(1.1, 0.4, vAchse)) + mix(heiss, blau, 0.86) * (fluegel * 2.0 * vAchse) + blau * (schwinge * 0.7 * vAchse + schein * 0.42 + kopf * 0.8 + f1 * 2.6 * vAchse) + gold * f2 * 2.5 * vAchse;
      col *= vPar.z * rand_; float a = max(col.r, max(col.g, col.b)); if (a < 0.003) discard;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const bMesh = new THREE.Mesh(bGeo, bMat); bMesh.frustumCulled = false; bMesh.renderOrder = 2; bMesh.visible = false; bMesh.userData.sh = false; scene.add(bMesh);
/** alle fliegenden Seglerschüsse dieses Bildes (bolts.ts syncBolts) */
export function seglerBolzen(l: any[], len: number, w: number) {
  const n = Math.min(BMAX, l.length); bMesh.visible = n > 0; bGeo.instanceCount = n; if (!n) return;
  bMat.uniforms.uPx.value = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / Math.max(1, view.H);
  for (let i = 0; i < n; i++) {
    const b = l[i], v = Math.hypot(b.vx, b.vy, b.vz) || 1; b.saat ??= Math.random();
    bKopf.setXYZ(i, b.x, b.y, b.z); bDir.setXYZ(i, b.vx / v, b.vy / v, b.vz / v);
    bPar.setXYZW(i, len * Math.min(1, (b.age || 0) * v / len + 0.12), w, Math.min(1, b.life / 0.08), b.saat);
  }
  for (const a of [bKopf, bDir, bPar]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
}

// ---------- 2. Blitze, Ringe, Funkenbögen: ein Netz für alles ----------
const FMAX = 220, STERN = 0, RING = 1, BOGEN = 2, SCHEIN = 3;
interface Fx { art: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; ax: number; ay: number; az: number; s0: number; s1: number; b: number; t: number; l: number; r: number; g: number; bl: number; saat: number }
const FXS: Fx[] = [];
const fGeo = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(2, 2); fGeo.index = p.index; fGeo.setAttribute('position', p.getAttribute('position')); }
const fPos = inst(fGeo, FMAX, 'iPos', 3), fAx = inst(fGeo, FMAX, 'iAx', 3), fPar = inst(fGeo, FMAX, 'iPar', 4), fCol = inst(fGeo, FMAX, 'iCol', 4); fGeo.instanceCount = 0;
const fMat = new THREE.ShaderMaterial({
  uniforms: { uZeit: zeit },
  vertexShader: `
    attribute vec3 iPos; attribute vec3 iAx; attribute vec4 iPar; attribute vec4 iCol; varying vec2 vQ; varying vec4 vC; varying vec4 vP;
    void main() {
      vQ = position.xy; vC = iCol; vP = iPar; vec3 p; float art = iPar.x, s = iPar.y;
      vec3 re = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), ob = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      if (art > 0.5 && art < 1.5) { vec3 a = normalize(iAx), u = normalize(cross(a, abs(a.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), v = cross(a, u); p = iPos + (u * vQ.x + v * vQ.y) * s; }
      else if (art > 1.5 && art < 2.5) { vec3 a = normalize(iAx), q = cross(a, normalize(cameraPosition - iPos)); float l = length(q); q = l > 1e-3 ? q / l : re; p = iPos + a * (vQ.y * 0.5 + 0.5) * s + q * vQ.x * s * 0.3; }
      else p = iPos + (re * vQ.x + ob * vQ.y) * s;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `
    uniform float uZeit; varying vec2 vQ; varying vec4 vC; varying vec4 vP;
    ${RAUSCH}
    void main() {
      float art = vP.x, t = vP.z, sa = vP.w, r = length(vQ), k = 0.0, w = 0.0;      // k: farbig, w: weißheiß
      if (art < 0.5) {      // Stern mit drei langen und drei kurzen Zacken
        float a = atan(vQ.y, vQ.x) + sa * 6.28, z = 0.0;
        for (int i = 0; i < 3; i++) { float b = a + float(i) * 2.0944, q = abs(sin(b)) * r, l = cos(b) * r; z += exp(-q * (26.0 + 30.0 * r)) * smoothstep(1.0, 0.0, abs(l) / (l > 0.0 ? 0.98 : 0.5)); }
        w = exp(-r * r * 26.0) * 1.6 + z * 0.55 * (1.0 - r); k = exp(-r * 5.2) * 1.1 + z * 0.8; k *= smoothstep(1.0, 0.6, r);
        float f = pow(1.0 - t, 1.6); k *= f; w *= f * f;
      } else if (art < 1.5) {      // Stoßring: scharfe Kante, nach innen weicher Schleier, ungleich
        float a = atan(vQ.y, vQ.x), u = 0.86 + 0.05 * (n1(a * 2.5 + sa * 20.0 + 10.0) - 0.5), d = r - u;
        float ka = d > 0.0 ? exp(-d * d * 900.0) : exp(-d * d * (90.0 + 120.0 * t)); ka *= 0.55 + 0.9 * n1(a * 5.0 + sa * 40.0 + 40.0);
        k = ka * pow(1.0 - t, 1.4); w = ka * pow(1.0 - t, 5.0) * 0.9;
      } else if (art < 2.5) {      // Funkenbogen: springt zwanzigmal je Sekunde um
        float y = vQ.y * 0.5 + 0.5, z = floor(uZeit * 24.0 + sa * 7.0) * 17.0 + sa * 90.0;
        float o = (n1(y * 5.0 + z) - 0.5) * 1.0 + (n1(y * 14.0 + z * 1.7) - 0.5) * 0.45; o *= smoothstep(0.0, 0.18, y);
        float d = abs(vQ.x - o), e = smoothstep(1.0, 0.55, y) * pow(1.0 - t, 0.8);
        w = exp(-d * 42.0) * e * 1.5; k = exp(-d * 11.0) * e * 0.85 * smoothstep(1.0, 0.7, abs(vQ.x));
      } else { k = exp(-r * r * 5.5) * smoothstep(1.0, 0.6, r) * pow(1.0 - t, 1.5); w = exp(-r * r * 40.0) * pow(1.0 - t, 2.0); }
      vec3 col = (vC.rgb * k * 1.8 + mix(vC.rgb, vec3(0.92, 0.97, 1.0), 0.82) * w * 2.6) * vC.a;
      if (max(col.r, max(col.g, col.b)) < 0.003) discard;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const fMesh = new THREE.Mesh(fGeo, fMat); fMesh.frustumCulled = false; fMesh.renderOrder = 5; fMesh.visible = false; fMesh.userData.sh = false; scene.add(fMesh);
function fx(art: number, p: V3, c: THREE.Color, s0: number, s1: number, dauer: number, hell = 1, a: V3 = NULL, v: V3 = NULL) {
  if (FXS.length >= FMAX) FXS.shift();
  FXS.push({ art, x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, ax: a.x, ay: a.y, az: a.z, s0, s1, b: hell, t: 0, l: dauer, r: c.r, g: c.g, bl: c.b, saat: Math.random() });
}
const nah = (p: V3, d: number) => (p.x - camera.position.x) ** 2 + (p.y - camera.position.y) ** 2 + (p.z - camera.position.z) ** 2 < d * d;
const plus = (p: V3, d: V3, k: number): V3 => ({ x: p.x + d.x * k, y: p.y + d.y * k, z: p.z + d.z * k });

/** Mündungsfeuer der Spulenkanone. klein: Blick aus dem Cockpit */
export function seglerMuendung(p: V3, d: V3, v: V3, klein: boolean) {
  const k = klein ? 0.45 : 1;
  fx(STERN, plus(p, d, 0.12), BLAU, 1.25 * k, 1.9 * k, 0.085, 0.42, d, v);
  fx(SCHEIN, plus(p, d, 0.5), BLAU, 1.1 * k, 1.8 * k, 0.10, 0.16, d, v);
  for (let i = 0; i < 3; i++) fx(RING, plus(p, d, 0.25 + i * 0.75), i === 1 ? GOLD : BLAU, (0.18 + 0.05 * i) * k, (0.85 - 0.17 * i) * k, 0.13 + 0.03 * i, 0.85 - 0.18 * i, d, plus(v, d, 9 + 7 * i));
  if (klein || !nah(p, 220)) return;
  for (let i = 0; i < 2; i++) { const a = new THREE.Vector3(d.x + rand(-0.7, 0.7), d.y + rand(-0.7, 0.7), d.z + rand(-0.7, 0.7)).normalize(); fx(BOGEN, plus(p, d, -0.25), BLAU, rand(0.5, 1.0), 0.9, rand(0.07, 0.12), 0.9, a, v); }
  sparks(p.x, p.y, p.z, d.x, d.y, d.z, '#ffc76a', 2, 70, 0.2, 0.3, 0.018, v);
}
/** Einschlag eines Seglerschusses. fels: Gestein oder Boden (Staub kommt aus kanonen.ts dazu) */
export function seglerEinschlag(p: V3, n: V3, v: V3, g: number, fels: boolean) {
  const q = plus(p, n, 0.35);
  fx(STERN, q, BLAU, 3.4 * g, 4.6 * g, 0.16, 1.15, n, v); fx(SCHEIN, q, GOLD, 2.2 * g, 3.6 * g, 0.22, 0.6, n, v);
  fx(RING, q, BLAU, 0.6 * g, 4.4 * g, 0.26, 0.9, n, v);
  sparks(p.x, p.y, p.z, n.x, n.y, n.z, '#ffd79a', fels ? 5 : 8, 110, 0.32, 0.85, 0.022, v); sparks(p.x, p.y, p.z, n.x, n.y, n.z, '#7cc4ff', 5, 60, 0.5, 1, 0.024, v);
  if (!nah(p, 700)) return;
  // Funkenbögen kriechen über die Hülle
  for (let i = fels ? 2 : 4; i > 0; i--) { const a = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)); a.addScaledVector(n as THREE.Vector3, 0.25 - (a.x * n.x + a.y * n.y + a.z * n.z)).normalize(); fx(BOGEN, q, i % 2 ? BLAU : WEISS, rand(1.6, 3.4) * g, 3.4 * g, rand(0.14, 0.3), 0.9, a, v); }
}

// ---------- 3. Bänder: Spuren der Rakete und der Segler ----------
const BN = 18, BP = 44;
interface Band { pt: number[][]; ab: number; dauer: number; breit: number; lebt: boolean; frei: boolean }      // pt: [x, y, z, Alter]
const BD: Band[] = Array.from({ length: BN }, () => ({ pt: [], ab: 0, dauer: 1, breit: 1, lebt: false, frei: true }));
const tGeo = new THREE.BufferGeometry(), tPos = new THREE.BufferAttribute(new Float32Array(BN * BP * 6), 3), tPar = new THREE.BufferAttribute(new Float32Array(BN * BP * 8), 4);
tPos.setUsage(THREE.DynamicDrawUsage); tPar.setUsage(THREE.DynamicDrawUsage); tGeo.setAttribute('position', tPos); tGeo.setAttribute('aPar', tPar);      // Seite, Alter 0 … 1, Strecke, Saat
{ const ix: number[] = []; for (let b = 0; b < BN; b++) for (let i = 0; i < BP - 1; i++) { const a = (b * BP + i) * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } tGeo.setIndex(ix); }
const tMat = new THREE.ShaderMaterial({
  uniforms: { uZeit: zeit },
  vertexShader: `attribute vec4 aPar; varying vec4 vP; void main() { vP = aPar; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform float uZeit; varying vec4 vP; ${RAUSCH}
    void main() {
      float x = abs(vP.x), t = vP.y; if (t >= 1.0) discard;
      float n = n1(vP.z * 0.55 + vP.w * 50.0) * 0.6 + n1(vP.z * 1.9 + vP.x * 1.3 + vP.w * 90.0) * 0.4;
      float kern = exp(-x * x * mix(26.0, 9.0, t)) * exp(-t * 7.0), saum = exp(-x * x * 5.0) * smoothstep(1.0, 0.6, x) * pow(1.0 - t, 1.8) * smoothstep(t * 0.75 - 0.15, t * 0.75 + 0.25, n);
      vec3 col = mix(vec3(0.88, 0.96, 1.0), vec3(0.35, 0.68, 1.0), smoothstep(0.0, 0.12, t)) * kern * 1.8 + mix(vec3(0.12, 0.45, 1.0), vec3(1.0, 0.46, 0.10), smoothstep(0.05, 0.42, t)) * saum * mix(1.5, 0.42, smoothstep(0.0, 0.6, t));
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});
const tMesh = new THREE.Mesh(tGeo, tMat); tMesh.frustumCulled = false; tMesh.renderOrder = 3; tMesh.visible = false; tMesh.userData.sh = false; scene.add(tMesh);
function band(breit: number, dauer: number): Band { const b = BD.find(q => q.frei) || BD.reduce((a, q) => (q.lebt ? a : q), BD[0]); b.pt.length = 0; b.breit = breit; b.dauer = dauer; b.lebt = true; b.frei = false; b.ab = 0; return b; }
const _a = new THREE.Vector3(), _t = new THREE.Vector3(), _k = new THREE.Vector3(), _q = new THREE.Vector3();
function baender(dt: number) {
  let an = false;
  for (let b = 0; b < BN; b++) {
    const B = BD[b]; if (!B.frei) { if (B.lebt && B.pt[0] && B.pt[0][3] > 0.15) B.lebt = false;      /* Rakete ist weg (Sektorwechsel) */ for (const p of B.pt) p[3] += dt; while (B.pt.length && B.pt[B.pt.length - 1][3] > B.dauer) B.pt.pop(); if (!B.lebt && B.pt.length < 2) { B.frei = true; B.pt.length = 0; } }
    const n = B.pt.length; if (n > 1) an = true; let weg = B.ab;
    for (let i = 0; i < BP; i++) {
      const o = (b * BP + i) * 2, p = B.pt[Math.min(i, n - 1)]; if (n < 2) { tPos.setXYZ(o, 0, 0, 0); tPos.setXYZ(o + 1, 0, 0, 0); tPar.setXYZW(o, 0, 1, 0, 0); tPar.setXYZW(o + 1, 0, 1, 0, 0); continue; }
      const u = B.pt[Math.min(i + 1, n - 1)], v = B.pt[Math.max(0, Math.min(i, n - 1) - 1)]; _t.set(v[0] - u[0], v[1] - u[1], v[2] - u[2]);
      _k.set(camera.position.x - p[0], camera.position.y - p[1], camera.position.z - p[2]); const d = _k.length(); _a.crossVectors(_t, _k).normalize();
      const al = Math.min(1, p[3] / B.dauer), w = Math.max(B.breit * (0.55 + 1.9 * al), 0.0016 * d) * (i >= n - 1 ? 0 : i ? 1 : 0.15); if (i && i < n) weg -= Math.hypot(p[0] - v[0], p[1] - v[1], p[2] - v[2]);
      tPos.setXYZ(o, p[0] + _a.x * w, p[1] + _a.y * w, p[2] + _a.z * w); tPos.setXYZ(o + 1, p[0] - _a.x * w, p[1] - _a.y * w, p[2] - _a.z * w); tPar.setXYZW(o, 1, al, weg, b * 0.37); tPar.setXYZW(o + 1, -1, al, weg, b * 0.37);
    }
  }
  tMesh.visible = an; if (an) { tPos.needsUpdate = true; tPar.needsUpdate = true; }
}
function bandPunkt(B: Band, x: number, y: number, z: number) {      // der erste Punkt klebt am Flugkörper, ein neuer kommt alle 2,5 % der Lebensdauer dazu
  const p = B.pt[0], q = B.pt[1]; if (p) { B.ab += Math.hypot(p[0] - x, p[1] - y, p[2] - z); }
  if (!p || !q || p[3] - 0 >= 0 && q[3] > 0.75 * B.dauer / (BP - 4)) { B.pt.unshift([x, y, z, 0]); if (B.pt.length > BP) B.pt.pop(); } else { p[0] = x; p[1] = y; p[2] = z; p[3] = 0; }
}

// ---------- 4. Schwarmrakete ----------
/** von combat.ts gesetzt: Gegner in Reichweite, Treffer prüfen (Schaden austeilen), Töne */
export const SCHWARM = {
  gegner: (): any[] => [], lebt: (_z: any): boolean => false, treffer: (_r: any, _schaden: number): boolean => false,
  ton: (_art: 'zuenden' | 'teilen' | 'treffer' | 'schluss', _p: V3) => {}, liste: (): any[] => [], stufe: (): number => 0,
};
const ANZ = 5, GRO = { Traeger: 1.5, Segler: 1.35 };
function netz(name: 'Traeger' | 'Segler'): THREE.Object3D {
  const g = new THREE.Group(), v = decoVorlage('Schwarmrakete')?.getObjectByName(name);
  if (v) { g.add(v.clone(true)); } else g.add(new THREE.Mesh(ERSATZ, ERSATZ_M));
  g.scale.setScalar(GRO[name]); g.userData.shared = true; scene.add(g); return g;
}
const ERSATZ = new THREE.CylinderGeometry(0.07, 0.07, 1.2, 10).rotateX(Math.PI / 2), ERSATZ_M = new THREE.MeshStandardMaterial({ color: 0xcfd3d6, metalness: 0.6, roughness: 0.35 });
/** Rakete aus dem Rohr p, d: Flugrichtung des Schiffs, u: oben am Schiff, v: Fahrt des Schiffs */
function start(p: V3, d: V3, u: V3, v: V3, ziel: any) {
  const m = netz('Traeger'); m.scale.setScalar(0.9);
  SCHWARM.liste().push({ segler: 'traeger', x: p.x, y: p.y, z: p.z, vx: v.x + d.x * 34 - u.x * 5, vy: v.y + d.y * 34 - u.y * 5, vz: v.z + d.z * 34 - u.z * 5, dx: d.x, dy: d.y, dz: d.z, bx: v.x, by: v.y, bz: v.z, tempo: 60, t: 0, life: 6, target: ziel, mesh: m, zuend: false, band: null as Band | null });
  // kalter Ausstoß: Gaswolke am Rohr
  for (let i = 0; i < 4; i++) ngSpawn('msmoke', p.x, p.y, p.z, { vx: v.x + d.x * rand(4, 14) + rand(-3, 3), vy: v.y + d.y * rand(4, 14) + rand(-3, 3), vz: v.z + d.z * rand(4, 14) + rand(-3, 3), drag: 0.6, s0: 0.35, s1: rand(1.6, 2.6), life: rand(0.45, 0.8), col: '#dfe8f2', a: 0.32, fin: 0.05, fout: 0.8 });
  fx(RING, plus(p, d, 0.3), WEISS, 0.15, 1.1, 0.2, 0.5, d, v);
}
function lenken(r: any, zx: number, zy: number, zz: number, k: number) {
  const l = Math.hypot(zx, zy, zz) || 1; r.dx += (zx / l - r.dx) * k; r.dy += (zy / l - r.dy) * k; r.dz += (zz / l - r.dz) * k; const m = Math.hypot(r.dx, r.dy, r.dz) || 1; r.dx /= m; r.dy /= m; r.dz /= m;
}
function neuesZiel(r: any): any {
  let best = 1000, z = null; for (const e of SCHWARM.gegner()) { const x = e.x - r.x, y = e.y - r.y, w = e.z - r.z, d = Math.hypot(x, y, w); if (d < best && (r.segler === 'segler' || (x * r.dx + y * r.dy + w * r.dz) > 0.2 * d)) { best = d; z = e; } } return z;
}
function teilen(r: any) {
  const d = { x: r.dx, y: r.dy, z: r.dz }, v = { x: r.vx * 0.55, y: r.vy * 0.55, z: r.vz * 0.55 };
  fx(STERN, r, GOLD, 5, 9, 0.2, 1.1, d, v); fx(RING, r, BLAU, 1, 11, 0.38, 1, d, v); fx(RING, r, GOLD, 0.6, 6.5, 0.28, 0.8, d, v); fx(SCHEIN, r, BLAU, 5, 8, 0.25, 0.7, d, v);
  sparks(r.x, r.y, r.z, d.x, d.y, d.z, '#ffd79a', 14, 80, 0.5, 1.4, 0.03, v); SCHWARM.ton('teilen', r);
  // Ziele: der erfasste Gegner zuerst, weitere in seiner Nähe bekommen je einen Segler
  const zl: any[] = []; if (SCHWARM.lebt(r.target)) zl.push(r.target);
  const m = zl[0] || r; for (const e of SCHWARM.gegner()) if (e !== r.target && zl.length < ANZ && Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) < 380) zl.push(e);
  _t.set(d.x, d.y, d.z); _a.crossVectors(_t, Math.abs(d.y) < 0.9 ? _k.set(0, 1, 0) : _k.set(1, 0, 0)).normalize(); _q.crossVectors(_t, _a);
  const gruppe = { n: ANZ }, sp = Math.min(330, r.tempo * 0.6), dreh = rand(0, 6.28);
  for (let i = 0; i < ANZ; i++) {
    const a = dreh + i * 2 * Math.PI / ANZ, qx = _a.x * Math.cos(a) + _q.x * Math.sin(a), qy = _a.y * Math.cos(a) + _q.y * Math.sin(a), qz = _a.z * Math.cos(a) + _q.z * Math.sin(a);
    const w = new THREE.Vector3(d.x + qx * 0.62, d.y + qy * 0.62, d.z + qz * 0.62).normalize(), B = band(0.2, 0.75);
    SCHWARM.liste().push({ segler: 'segler', nr: i, x: r.x + qx * 0.5, y: r.y + qy * 0.5, z: r.z + qz * 0.5, vx: 0, vy: 0, vz: 0, dx: w.x, dy: w.y, dz: w.z, ax: d.x, ay: d.y, az: d.z, bx: r.bx, by: r.by, bz: r.bz, tempo: sp, t: 0, life: 4.2 + i * 0.1, target: zl.length ? zl[i % zl.length] : null, mesh: netz('Segler'), band: B, gruppe });
  }
}
const _m = new THREE.Vector3(), _roll = new THREE.Quaternion(), ZA = new THREE.Vector3(0, 0, 1);
/** Rakete oder Segler ein Bild weiter (combat.ts). true: fertig, aus der Liste nehmen */
export function schwarmTakt(r: any, dt: number): boolean {
  r.t += dt; r.life -= dt; const abklang = Math.exp(-dt * 0.8); r.bx *= abklang; r.by *= abklang; r.bz *= abklang;
  let ende = r.life <= 0, geteilt = false; const p0 = { x: r.x, y: r.y, z: r.z };
  if (r.target && !SCHWARM.lebt(r.target)) r.target = neuesZiel(r);
  const z = r.target, zx = z ? z.x - r.x : 0, zy = z ? z.y - r.y : 0, zz = z ? z.z - r.z : 0, dist = z ? Math.hypot(zx, zy, zz) : 1e9;
  let rolle = 0;
  if (r.segler === 'traeger') {
    if (r.t > 0.30 && !r.zuend) {
      r.zuend = true; r.band = band(0.55, 1.25); const h = plus(r, { x: r.dx, y: r.dy, z: r.dz }, -1.1), v = { x: r.vx, y: r.vy, z: r.vz }, d = { x: r.dx, y: r.dy, z: r.dz };
      fx(STERN, h, BLAU, 3.2, 5.2, 0.16, 0.45, d, v); fx(RING, h, BLAU, 0.4, 4.6, 0.3, 1, d, v); fx(RING, h, GOLD, 0.3, 2.8, 0.24, 0.8, d, v); SCHWARM.ton('zuenden', r);
    }
    if (r.zuend) {
      r.tempo = Math.min(780, r.tempo + 1150 * dt); if (z) lenken(r, zx + (z.vx || 0) * dist / 800, zy + (z.vy || 0) * dist / 800, zz + (z.vz || 0) * dist / 800, Math.min(1, dt * 4.2));
      r.vx = r.bx + r.dx * r.tempo; r.vy = r.by + r.dy * r.tempo; r.vz = r.bz + r.dz * r.tempo;
      const reif = r.t > 0.62; if (reif && (dist < 430 || r.t > 2.1)) { geteilt = true; ende = true; }
    }
    r.mesh.scale.setScalar(GRO.Traeger * Math.min(1, 0.6 + r.t * 1.2)); rolle = r.t * 7;
  } else {
    // Auffächern, um die Flugachse kreisen, dann einer nach dem anderen ins Ziel
    r.eng ??= Math.max(0.3, Math.min(1, dist / 380));      // nahes Ziel: kürzer auffächern
    const jagd = Math.max(0, Math.min(1, (r.t - (0.26 + r.nr * 0.075) * r.eng) / (0.35 * r.eng)));
    if (jagd < 1) { _m.set(r.dx, r.dy, r.dz).applyAxisAngle(_t.set(r.ax, r.ay, r.az), dt * 6.5 * (1 - jagd)); r.dx = _m.x; r.dy = _m.y; r.dz = _m.z; }
    if (z && jagd > 0) {
      const w = Math.min(34, dist * 0.11), ph = r.t * 9 + r.nr * 1.2566; _t.set(zx, zy, zz).normalize(); _a.crossVectors(_t, Math.abs(_t.y) < 0.9 ? _k.set(0, 1, 0) : _k.set(1, 0, 0)).normalize(); _q.crossVectors(_t, _a);
      const vor = dist / 600; lenken(r, zx + (z.vx || 0) * vor + (_a.x * Math.cos(ph) + _q.x * Math.sin(ph)) * w, zy + (z.vy || 0) * vor + (_a.y * Math.cos(ph) + _q.y * Math.sin(ph)) * w, zz + (z.vz || 0) * vor + (_a.z * Math.cos(ph) + _q.z * Math.sin(ph)) * w, Math.min(1, dt * jagd * (6 + 2600 / (dist + 30)) * (1 + 2 * Math.max(0, r.t - 1))));      // je näher und je später, desto enger: keiner kreist am Ziel vorbei
    }
    r.tempo = Math.min(640, r.tempo + 420 * dt * jagd); r.vx = r.bx + r.dx * r.tempo; r.vy = r.by + r.dy * r.tempo; r.vz = r.bz + r.dz * r.tempo; rolle = Math.sin(r.t * 9 + r.nr) * 1.1;
  }
  r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; r.mesh.position.set(r.x, r.y, r.z);
  r.mesh.lookAt(r.x + r.dx, r.y + r.dy, r.z + r.dz); r.mesh.quaternion.multiply(_roll.setFromAxisAngle(ZA, rolle));
  if (r.band) { const h = r.segler === 'traeger' ? 1.1 : 0.72; bandPunkt(r.band, r.x - r.dx * h, r.y - r.dy * h, r.z - r.dz * h); }
  if (r.band && !ende) { const tr = r.segler === 'traeger', h = tr ? 1.2 : 1.35; fx(SCHEIN, { x: r.x - r.dx * h, y: r.y - r.dy * h, z: r.z - r.dz * h }, BLAU, tr ? 1.4 : 0.6, tr ? 1.2 : 0.5, Math.max(0.034, dt * 1.5), tr ? 0.6 : 0.45, NULL, { x: r.vx, y: r.vy, z: r.vz }); }
  if (r.segler === 'traeger' && r.zuend && nah(r, 900) && Math.random() < dt * 40) ngSpawn('msmoke', p0.x, p0.y, p0.z, { vx: rand(-3, 3), vy: rand(-3, 3), vz: rand(-3, 3), drag: 0.6, s0: 0.8, s1: rand(3, 5), life: rand(0.8, 1.4), col: '#b9c4d2', a: 0.22, fin: 0.08, fout: 0.85 });
  r.px = p0.x; r.py = p0.y; r.pz = p0.z;
  if (!geteilt && r.t > 0.35 && SCHWARM.treffer(r, r.segler === 'traeger' ? ANZ * (36 + 5 * SCHWARM.stufe()) : 36 + 5 * SCHWARM.stufe())) {
    ende = true; const g: { n: number } | undefined = r.gruppe, schluss = !g || g.n <= 1, k = schluss ? 1.9 : 1, v = z ? { x: z.vx || 0, y: z.vy || 0, z: z.vz || 0 } : NULL, n = { x: -r.dx, y: -r.dy, z: -r.dz };
    fx(STERN, r, BLAU, 7 * k, 11 * k, 0.24, 1.1, n, v); fx(SCHEIN, r, GOLD, 6 * k, 11 * k, 0.4, 0.8, n, v); fx(RING, r, BLAU, 1.5, 15 * k, 0.42 * k ** 0.5, 1, n, v); if (schluss) fx(RING, r, GOLD, 1, 21 * k, 0.8, 0.7, { x: n.y, y: n.z, z: n.x }, v);
    for (let i = schluss ? 7 : 3; i > 0; i--) fx(BOGEN, r, i % 2 ? BLAU : WEISS, rand(5, 9) * k, 9 * k, rand(0.16, 0.36), 1, new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), v);
    sparks(r.x, r.y, r.z, n.x, n.y, n.z, '#ffd79a', schluss ? 26 : 12, 130, 0.6, 1.3, 0.04, v); sparks(r.x, r.y, r.z, n.x, n.y, n.z, '#7cc4ff', 10, 70, 0.8, 1.6, 0.04, v);
    for (let i = schluss ? 3 : 1; i > 0; i--) ngSpawn('dust', r.x + rand(-2, 2), r.y + rand(-2, 2), r.z + rand(-2, 2), { vx: v.x + rand(-9, 9), vy: v.y + rand(-9, 9), vz: v.z + rand(-9, 9), drag: 0.9, s0: 3 * k, s1: rand(9, 13) * k, life: rand(0.7, 1.3), a: 0.5, col: '#4a4e58', heat: 1, fin: 0.03, fout: 0.8 });
    SCHWARM.ton(schluss ? 'schluss' : 'treffer', r);
  } else if (ende && !geteilt) fx(STERN, r, BLAU, 2.5, 4, 0.2, 0.9, NULL, { x: r.vx * 0.3, y: r.vy * 0.3, z: r.vz * 0.3 });
  if (geteilt) teilen(r);
  if (ende) { if (r.gruppe) r.gruppe.n--; if (r.band) r.band.lebt = false; scene.remove(r.mesh); }
  return ende;
}

// ---------- 5. Schiff: Klappen, Raketen in den Rohren, Rücklauf, Glut ----------
const ROHR: [string, number[]][] = [['l1', [-5.206, -0.976, -4.42]], ['r1', [5.206, -0.976, -4.42]], ['l2', [-5.034, -0.976, -4.42]], ['r2', [5.034, -0.976, -4.42]]];      // Reihenfolge beim Laden; verschossen wird von hinten
const Z = { rl: 0, rr: 0, glut: 0, offen: 0, wart: [] as { rohr: number; ziel: any }[], g: null as THREE.Object3D | null, fk: [] as THREE.Object3D[][], gm: [] as any[] };
export const istSegler = (cls: string) => cls === 'mauersegler';
/** Kanone hat geschossen; seite 1 Steuerbord, −1 Backbord */
export function seglerSchuss(seite: number) { if (seite > 0) Z.rr = 1; else Z.rl = 1; Z.glut = Math.min(1.6, Z.glut + 0.45); }
/** Rakete anfordern: startet, sobald die Klappen offen sind. rest: Raketen, die danach noch an Bord sind */
export function seglerRakete(ziel: any, rest: number) { Z.wart.push({ rohr: Math.min(3, rest), ziel }); Z.offen = Math.max(Z.offen, 1.1); }
const _e = new THREE.Vector3();
/** jedes Bild vor setDoors. S: eigenes Schiff, zielDa: Ziel erfasst, frei: Schiff fliegt selbst, v: Fahrt */
export function seglerSchiff(root: THREE.Object3D, dt: number, raketen: number, zielDa: boolean, frei: boolean, v: V3) {
  if (Z.g !== root) {
    Z.g = root; Z.fk = []; Z.gm = []; Z.wart.length = 0; Z.rl = Z.rr = Z.offen = 0; void decoLaden('Schwarmrakete').then(ok => { const v = ok && decoVorlage('Schwarmrakete'); if (v) compileFor(v.clone(true), scene); }); ngLaden('msmoke'); ngLaden('dust');
    root.traverse((o: any) => { for (const m of [o.material].flat()) if (m?.name?.startsWith('Seglerglut') && !Z.gm.includes(m)) { m.userData.ei ??= m.emissiveIntensity; Z.gm.push(m); } });
  }
  if (!Z.fk.length) { const f: THREE.Object3D[][] = ROHR.map(() => []); root.traverse(o => { const i = ROHR.findIndex(q => o.name === 'Gelenk fk_' + q[0]); if (i >= 0) f[i].push(o); }); if (f[0].length) Z.fk = f; }
  Z.offen = Math.max(0, Z.offen - dt); if (!frei) { Z.wart.length = 0; Z.offen = 0; }
  const auf = frei && (Z.offen > 0 || (zielDa && raketen > 0)) ? 1 : 0;
  Z.rl = Math.max(0, Z.rl - dt / 0.15); Z.rr = Math.max(0, Z.rr - dt / 0.15); Z.glut = Math.max(0, Z.glut - dt * 1.5);
  const zl = (root.userData.ziele ||= {}); zl.rkl = zl.rkr = auf; zl.rohr_l = Z.rl; zl.rohr_r = Z.rr;
  for (let i = 0; i < Z.fk.length; i++) for (const o of Z.fk[i]) o.visible = i < raketen || Z.wart.some(w => w.rohr === i);
  for (const m of Z.gm) m.emissiveIntensity = m.userData.ei * (frei ? 0.75 + 0.12 * Math.sin(zeit.value * 3.1) + 1.7 * Z.glut : 0.35);
  const p = root.userData.doors?.p?.rkl ?? 1;
  if (Z.wart.length && p > 0.9) {
    const w = Z.wart.shift()!, q = ROHR[w.rohr][1]; root.updateMatrixWorld(true); const a = root.localToWorld(new THREE.Vector3(q[0], q[1], q[2])), d = new THREE.Vector3(0, 0, -1).transformDirection(root.matrixWorld), u = _e.set(0, 1, 0).transformDirection(root.matrixWorld);
    Z.offen = 0.7; start(a, d, u, v, w.ziel);
  }
}

// ---------- jedes Bild ----------
export function seglerTakt(dt: number) {
  zeit.value = (zeit.value + dt) % 600; baender(dt);
  let n = 0;
  for (let i = FXS.length - 1; i >= 0; i--) { const f = FXS[i]; if (f.t >= f.l) FXS.splice(i, 1); }
  for (const f of FXS) {
    const t = f.t / f.l, s = f.s0 + (f.s1 - f.s0) * (1 - (1 - t) ** 2.2);
    fPos.setXYZ(n, f.x, f.y, f.z); fAx.setXYZ(n, f.ax, f.ay, f.az || 1e-4); fPar.setXYZW(n, f.art, s, t, f.saat); fCol.setXYZW(n, f.r, f.g, f.bl, f.b); n++;
    f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
  }
  fMesh.visible = n > 0; fGeo.instanceCount = n;
  if (n) for (const a of [fPos, fAx, fPar, fCol]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
}
/** für das Vorwärmen der Shader (kanonen.ts) */
export const seglerNetze = () => [bMesh, fMesh, tMesh];
