import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { FARBEN, RAENGE } from '../../server/kasinoRegeln.mjs';

// =====================================================================================
// Marken, Karten, Gläser, Flaschen und Zutaten der „Feierabend“ (docs/kasino.md), fein genug für den Blick aus der Hand.
// Quelle: asset-src/neu/kasinodinge (kd_bau.py, kd_bilder.mjs) → deco/Kasinodinge.glb, tex/kd_*, data/kasinodinge.json. Geladen wird erst an Bord.
//  - marke(wert), karte('PA'): je Wert und Blatt eine Form, die Bilder liegen in einem gemeinsamen Bild (gleiche Werkstoffe, wenige Zeichenaufrufe)
//  - Markenhaufen: viele Marken als Instanzen
//  - Trank: Glas mit Inhalt, Eis und Zutaten. Der Spiegel bleibt waagerecht, wenn das Glas kippt, und sinkt beim Trinken
// =====================================================================================

export const MARKEN_WERT = [1, 5, 10, 50, 100, 500, 1000], MARKE_H = 0.0034, MARKE_R = 0.0198, KARTE_B = 0.0635, KARTE_L = 0.0889;
interface Innen { p: [number, number][]; voll: number; h: number }
interface Teil { geo: THREE.BufferGeometry; mat: THREE.Material; stoff: string }
const TEILE = new Map<string, Teil[]>(); let innen: Record<string, Innen> = {}, laden: Promise<boolean> | null = null, da = false;
export const modelleDa = () => da;

// ---------- Werkstoffe ----------
const glasStoff = (farbe: string, grund: number, matt = 0.03) => {
  // Glas: fast unsichtbar von vorn, deutlich am Rand; Spiegelungen in voller Stärke darüber (nicht mit der Deckkraft abgeschwächt)
  const m = new THREE.MeshPhysicalMaterial({ color: farbe, roughness: matt, metalness: 0, specularIntensity: 1, transparent: true, depthWrite: false, premultipliedAlpha: true, envMapIntensity: 1.5 });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float kgR = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6);
      vec3 kgS = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float kgA = clamp(${grund.toFixed(3)} + kgR * 0.42, 0.0, 0.96);
      outgoingLight = diffuseColor.rgb * (0.10 + 0.55 * (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse)) * kgA + kgS; diffuseColor.a = clamp(kgA + max(kgS.r, max(kgS.g, kgS.b)) * 0.6, 0.0, 1.0);
      gl_FragColor = vec4(outgoingLight, diffuseColor.a);`).replace('#include <premultiplied_alpha_fragment>', '');
  };
  m.customProgramCacheKey = () => 'kdglas' + grund; return m;
};
const S = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const saftStoff = (o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => {
  // Getränk: Licht scheint hindurch (Eigenleuchten in der Farbe), am Rand dunkler und dichter
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.86, envMapIntensity: 0.8, ...o });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float ksR = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition))); totalEmissiveRadiance += diffuseColor.rgb * mix(0.34, 0.10, ksR); diffuseColor.a = mix(diffuseColor.a, 1.0, ksR * ksR);'); };
  m.customProgramCacheKey = () => 'kdsaft'; return m;
};
let M: Record<string, THREE.Material> = {}, bilder: THREE.Texture[] = [];
async function werkstoffe() {
  const TD = (window as any).TEXDATA || {}, ld = new THREE.TextureLoader();
  const T = async (k: string, farbe: boolean) => { const u = TD['kd_' + k] as string | undefined; if (!u) throw new Error('Bild fehlt: kd_' + k); const t = await ld.loadAsync(u); t.flipY = false; t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true; bilder.push(t); return t; };
  const [ka, mc, mn, mo, et] = await Promise.all([T('karten_c', true), T('marken_c', true), T('marken_n', false), T('marken_orm', false), T('etiketten_c', true)]);
  const saft = (c: string, a = 0.9) => { const m = saftStoff({ color: c, vertexColors: false, opacity: a }); m.customProgramCacheKey = () => 'kdsaft'; return m; };
  M = {
    marke: S({ map: mc, normalMap: mn, normalScale: new THREE.Vector2(0.9, 0.9), roughnessMap: mo, metalnessMap: mo, roughness: 1, metalness: 1, envMapIntensity: 1.1 }), karte: S({ map: ka, roughness: 0.42, envMapIntensity: 0.6 }), etikett: S({ map: et, roughness: 0.55 }),
    glas: glasStoff('#eef6f6', 0.05), glas_matt: glasStoff('#d5e6ea', 0.34, 0.34), glas_braun: glasStoff('#5c2a10', 0.62), glas_gruen: glasStoff('#1d4a2c', 0.6), eis: glasStoff('#e9f5fa', 0.2, 0.12),
    stahl: S({ color: '#cfd0d1', roughness: 0.2, metalness: 1 }), gold: S({ color: '#ddb06a', roughness: 0.22, metalness: 1 }), gummi: S({ color: '#17171a', roughness: 0.62 }), holz: S({ color: '#6b3a20', roughness: 0.42 }), kork: S({ color: '#b58a5a', roughness: 0.9 }), lack: S({ color: '#141417', roughness: 0.16 }),
    leder: S({ color: '#5a2a24', roughness: 0.52 }), porzellan: S({ color: '#ece8dd', roughness: 0.14 }), schaum: S({ color: '#efe0c4', roughness: 0.75, emissive: '#3a2c18', emissiveIntensity: 0.35 }), frucht: S({ vertexColors: true, roughness: 0.34, emissive: '#ffffff', emissiveIntensity: 0 }), blatt: S({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }),
    saft_bernstein: saft('#d3812a'), saft_glut: saft('#d8431d'), saft_klar: saft('#e6f5fa', 0.4), saft_malz: saft('#38180c', 0.97), saft_honig: saft('#eab13e'),
  };
}
const RANG: Record<string, number> = { glas: 6, glas_matt: 6, glas_braun: 6, glas_gruen: 6, eis: 3 };      // Reihenfolge der durchsichtigen Teile: Eis, Getränk (4), Glas

// ---------- Laden ----------
// Netze eines Gegenstands je Werkstoff zusammenfassen, Lage relativ zu seinem Ursprung (z. B. Shaker: Becher, Haube und Kappe in einem Netz)
function sammeln(o: THREE.Object3D, ohne?: RegExp): Teil[] {
  const je = new Map<string, { g: THREE.BufferGeometry; m: THREE.Matrix4 }[]>(), inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
  o.traverse((c: any) => { if (!c.isMesh || ohne?.test(c.name)) return; const k = String(c.material?.name || '').replace(/^kd_/, '').replace(/\.\d+$/, ''); if (!je.has(k)) je.set(k, []); je.get(k)!.push({ g: c.geometry, m: new THREE.Matrix4().multiplyMatrices(inv, c.matrixWorld) }); });
  const aus: Teil[] = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const [k, l] of je) {
    let n = 0, ni = 0; for (const { g } of l) { n += g.attributes.position.count; ni += g.index!.count; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), mitF = k === 'frucht' || k === 'blatt', C = mitF ? new Float32Array(n * 3) : null, I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
    for (const { g, m } of l) {
      const p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, ix = g.index!; nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (a + i) * 3); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(N, (a + i) * 3); if (u) { U[(a + i) * 2] = u.getX(i); U[(a + i) * 2 + 1] = u.getY(i); } if (C) { C[(a + i) * 3] = c ? c.getX(i) : 1; C[(a + i) * 3 + 1] = c ? c.getY(i) : 1; C[(a + i) * 3 + 2] = c ? c.getZ(i) : 1; } }
      for (let i = 0; i < ix.count; i++) I[b + i] = ix.getX(i) + a; a += p.count; b += ix.count;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    aus.push({ geo: g, mat: M[k] || M.stahl, stoff: k });
  }
  return aus;
}
export function modelleLaden(): Promise<boolean> {
  return (laden ||= (async () => {
    const W = window as any, u = W.DECODATA?.Kasinodinge as string | undefined, dj = W.DATAFILES?.kasinodinge as string | undefined; if (!u || !dj) return false;
    try {
      const [g, d] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(u), fetch(dj).then(r => r.json()), werkstoffe()]);
      innen = d.innen; g.scene.updateMatrixWorld(true); for (const o of g.scene.children) { TEILE.set(o.name, sammeln(o)); if (o.name.startsWith('flasche_')) TEILE.set(o.name + '_offen', sammeln(o, /korken|knauf|kappe|stopfen|porzellan|dichtung|pipettenkopf/)); } da = true; return true;
    } catch (e) { console.warn('Marken und Gläser nicht geladen:', e); laden = null; return false; }
  })());
}
const netz = (t: Teil) => { const o = new THREE.Mesh(t.geo, t.mat); o.userData.shared = true; o.castShadow = o.receiveShadow = false; o.renderOrder = RANG[t.stoff] || (t.stoff.startsWith('saft') ? 4 : 0); return o; };
/** ein Gegenstand aus der Datei (Ursprung unten in der Mitte), Formen und Werkstoffe geteilt */
export function stueck(name: string): THREE.Group { const g = new THREE.Group(); for (const t of TEILE.get(name) || []) g.add(netz(t)); g.name = name; return g; }

/** Höhe eines Gegenstands in Metern */
export const stueckHoch = (name: string) => Math.max(0, ...(TEILE.get(name) || []).map(t => t.geo.boundingBox!.max.y));

// ---------- Karten und Marken ----------
const umUV = (g: THREE.BufferGeometry, f: (u: number, v: number) => [number, number]) => { const n = g.clone(), a = n.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) a.setXY(i, ...f(a.getX(i), a.getY(i))); return n; };
const KG = new Map<number, THREE.BufferGeometry>(), MG = new Map<string, THREE.BufferGeometry>();
/** Nummer im Kartenbild; '?' = nur Rückseite (vorn dann ebenfalls die Rückseite, nichts verrät die Karte) */
export const kartenNr = (c: string) => (c === '?' ? 52 : FARBEN.indexOf(c[0]) * 13 + RAENGE.indexOf(c.slice(1)));
export function kartenGeo(c: string) {
  const k = kartenNr(c); let g = KG.get(k); if (g) return g; const z = (n: number, u: number, v: number): [number, number] => [(n % 8 + u) / 8, (Math.floor(n / 8) + v) / 7];
  g = umUV(TEILE.get('karte')![0].geo, (u, v) => (u < 1.5 ? z(k, u, v) : u < 3.5 ? z(52, u - 2, v) : z(0, 0.5, 0.12))); KG.set(k, g); return g;
}
/** Karte: Bildseite oben (+y), Kopf nach −z */
export function karte(c: string) { const o = new THREE.Mesh(kartenGeo(c), M.karte); o.userData.shared = true; o.castShadow = false; return o; }
export function markenGeo(wert: number, fern = false) {
  const i = MARKEN_WERT.indexOf(wert), k = i + (fern ? 'f' : 'n'); let g = MG.get(k); if (g) return g;
  g = umUV(TEILE.get(fern ? 'marke_fern' : 'marke')![0].geo, (u, v) => (u < 1.5 ? [(i % 4 + u) / 4, (Math.floor(i / 4) + v) / 2] : [(3 + (u - 2)) / 4, (512 + (i + v) * 73) / 1024])); MG.set(k, g); return g;
}
export function marke(wert: number, fern = false) { const o = new THREE.Mesh(markenGeo(wert, fern), M.marke); o.userData.shared = true; o.castShadow = false; return o; }
export const markenStoff = () => M.marke, kartenStoff = () => M.karte;
/** Betrag in möglichst wenige Marken, größte zuerst */
export function inMarken(n: number, hoechstens = 1000): number[] { const l: number[] = []; for (let i = MARKEN_WERT.length - 1; i >= 0; i--) { const w = MARKEN_WERT[i]; if (w > hoechstens) continue; while (n >= w && l.length < 400) { l.push(w); n -= w; } } return l; }

export interface MarkeLage { w: number; x: number; y: number; z: number; r: number }
/** viele Marken an festen Orten, je Wert ein Zeichenaufruf */
export class Markenhaufen extends THREE.Group {
  private inst = new Map<number, THREE.InstancedMesh>();
  constructor(private fern = false) { super(); }
  setze(l: MarkeLage[]) {
    const je = new Map<number, MarkeLage[]>(); for (const m of l) { if (!je.has(m.w)) je.set(m.w, []); je.get(m.w)!.push(m); }
    for (const [w, I] of this.inst) if (!je.has(w)) I.count = 0;
    const X = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), e = new THREE.Vector3(1, 1, 1);
    for (const [w, a] of je) {
      let I = this.inst.get(w); if (!I || I.instanceMatrix.count < a.length) { if (I) { I.removeFromParent(); I.dispose(); } I = new THREE.InstancedMesh(markenGeo(w, this.fern), M.marke, Math.max(16, a.length * 2)); I.userData.shared = true; I.frustumCulled = false; I.castShadow = false; this.inst.set(w, I); this.add(I); }
      a.forEach((m, i) => I!.setMatrixAt(i, X.compose(p.set(m.x, m.y, m.z), Q.setFromAxisAngle(A, m.r), e))); I.count = a.length; I.instanceMatrix.needsUpdate = true;
    }
  }
  frei() { for (const I of this.inst.values()) { I.removeFromParent(); I.dispose(); } this.inst.clear(); this.removeFromParent(); }
}
/** Zufall mit festem Anfang, damit Stapel bei jedem Neuzeichnen gleich schief liegen */
export const streu = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- weicher Schatten unter Dingen auf dem Tisch ----------
let schattenBild: THREE.Texture | null = null, schattenM: THREE.MeshBasicMaterial | null = null, schattenG: THREE.PlaneGeometry | null = null;
export function schatten(b: number, t = b, staerke = 0.55) {
  if (!schattenM) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(0.55, 'rgba(0,0,0,.72)'); r.addColorStop(0.8, 'rgba(0,0,0,.22)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    schattenBild = new THREE.CanvasTexture(c); schattenM = new THREE.MeshBasicMaterial({ map: schattenBild, transparent: true, depthWrite: false, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); schattenG = new THREE.PlaneGeometry(1, 1); schattenG.rotateX(-Math.PI / 2);
  }
  const m = staerke === 0.55 ? schattenM : Object.assign(schattenM.clone(), { opacity: staerke }), o = new THREE.Mesh(schattenG!, m); o.scale.set(b, 1, t); o.renderOrder = -1; o.userData.shared = true; return o;
}

// ---------- Getränke ----------
/** Farbe unten und oben, Zutaten in Metern über dem Glasboden (Blender-Achsen: x rechts, y nach hinten, z hoch), staerke: wie viel es in den Kopf steigt */
export interface Rezept { id: string; n: string; d: string; glas: string; unten: string; oben: string; dicht?: number; staerke: number; voll?: number; flasche?: string; zutat: [string, number[], number[]?, number?][] }
const eis = (n: number, y0: number, dy: number, r: number): Rezept['zutat'] => Array.from({ length: n }, (_, k) => ['eis' + (1 + k % 3), [k % 2 ? r : -r, (k % 3 - 1) * r * 0.5, y0 + k * dy], [0.3 * k, 0.5, k]] as [string, number[], number[]]);
export const DRINKS: Rezept[] = [
  { id: 'sonnenwende', n: 'Sonnenwende', d: 'Orange, Chili', glas: 'glas_long', unten: '#d2401c', oben: '#f39a2b', staerke: 0, zutat: [...eis(5, 0.018, 0.021, 0.007), ['orange', [-0.034, 0, 0.138], [Math.PI / 2, 0, 0.3]], ['halm', [0.012, 0.004, 0.016], [0, 0.1, 0]]] },
  { id: 'zwerg', n: 'Roter Zwerg', d: 'Waldbeere, Basilikum', glas: 'glas_tumbler', unten: '#6d0f26', oben: '#c22d47', staerke: 0, zutat: [...eis(3, 0.016, 0.016, 0.012), ['himbeere', [0.008, 0.01, 0.054], [0.5, 0, 0]], ['himbeere', [-0.012, -0.006, 0.055], [-0.4, 0.4, 0]], ['basilikum', [0.012, -0.012, 0.062], [0.3, 0.2, 0.6]]] },
  { id: 'gruenphase', n: 'Grünphase', d: 'Gurke, Minze', glas: 'glas_long', unten: '#5f9a3c', oben: '#b6d680', dicht: 0.7, staerke: 0, zutat: [...eis(5, 0.018, 0.021, 0.007), ['gurke', [-0.034, 0, 0.136], [Math.PI / 2, 0, 0.3]], ['minze', [0.012, 0.006, 0.122], [0.1, 0.15, 0]]] },
  { id: 'goldregen', n: 'Goldregen', d: 'Ingwer, Honig', glas: 'glas_kelch', unten: '#c8801c', oben: '#f0c052', dicht: 0.8, staerke: 0, flasche: 'flasche_goldregen', zutat: [['zeste', [0.026, 0, 0.112], [0.5, 0.4, 0]]] },
  { id: 'wasser', n: 'Wasser', d: 'macht den Kopf klar', glas: 'glas_wasser', unten: '#cfe6ea', oben: '#e6f4f6', dicht: 0.3, staerke: -0.6, zutat: [['eis1', [0.006, 0, 0.06], [0.4, 0.2, 0]], ['zitrone', [0.033, 0, 0.104], [Math.PI / 2, 0, 0.4]]] },
  { id: 'grubenmalz', n: 'Grubenmalz', d: 'dunkel, herb', glas: 'glas_krug', unten: '#1d0b05', oben: '#4a2110', dicht: 0.97, staerke: 0.6, flasche: 'flasche_grubenmalz', zutat: [['schaum', [0, 0, 0.094]]] },
  { id: 'kaltstart', n: 'Kaltstart', d: 'klar, eiskalt', glas: 'glas_kurz', unten: '#a9d8ea', oben: '#d8f0f8', dicht: 0.42, staerke: 0.8, flasche: 'flasche_kaltstart', zutat: [] },
  { id: 'schichtende', n: 'Schichtende', d: 'Rauch, Eiche', glas: 'glas_tumbler', unten: '#9c4a10', oben: '#d98a30', dicht: 0.8, staerke: 1, flasche: 'flasche_schichtende', zutat: [['eiskugel', [0, 0, 0.016]], ['zeste', [0.026, 0, 0.062], [0.5, 0.4, 0]]] },
  { id: 'kernschmelze', n: 'Kernschmelze', d: 'Kirsche, Glut, sehr stark', glas: 'glas_kelch', unten: '#8c0f0a', oben: '#ee4a1c', dicht: 0.85, staerke: 1.5, flasche: 'flasche_kernschmelze', zutat: [['kirsche', [0.012, -0.004, 0.092], [0.2, 0.3, 0]]] },
];
// Blender (z hoch) → Spiel (y hoch)
const bl = (o: THREE.Object3D, p: number[], r?: number[]) => { o.position.set(p[0], p[2], -p[1]); if (r) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'ZYX')); o.quaternion.set(q.x, q.z, -q.y, q.w); } return o; };

/** Flüssigkeit in einem Glas: Säule aus Ringen bis zum Spiegel, der Spiegel ist eine Ebene quer zu oben */
export class Saft {
  mesh: THREE.Mesh; private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute; private I: Innen; private alt = [-1, 0, 0]; static N = 40; static R = 9; static K = 5;
  constructor(glas: string, unten: string, oben: string, dicht = 0.88) {
    this.I = innen[glas]; const { N, R, K } = Saft, n = (R + K) * N, g = new THREE.BufferGeometry(), col = new Float32Array(n * 3), a = new THREE.Color(unten), b = new THREE.Color(oben), c = new THREE.Color(), ix: number[] = [];
    for (let j = 0; j < R + K; j++) for (let i = 0; i < N; i++) c.lerpColors(a, b, Math.min(1, j / (R - 1))).toArray(col, (j * N + i) * 3);
    for (let j = 0; j < R + K - 1; j++) { if (j === R - 1) continue; for (let i = 0; i < N; i++) { const p = j * N + i, q = j * N + (i + 1) % N, r = p + N, s = q + N; ix.push(p, r, q, q, r, s); } }      // Mantel, dann Spiegel (eigene Ecken an der Kante)
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.pos.setUsage(THREE.DynamicDrawUsage); this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, saftStoff({ opacity: dicht })); this.mesh.renderOrder = 4; this.mesh.frustumCulled = false; this.setze(1);
  }
  private r(y: number) { const p = this.I.p; if (y <= p[0][1]) return 0.0005; for (let i = 1; i < p.length; i++) if (y <= p[i][1]) { const t = (y - p[i - 1][1]) / Math.max(1e-6, p[i][1] - p[i - 1][1]); return Math.max(0.0005, p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t); } return p[p.length - 1][0]; }
  /** Höhe des Spiegels in der Mitte bei Füllung f (0 leer, 1 voll) */
  hoehe(f: number) { const y0 = this.I.p[1][1]; return y0 + (this.I.h * this.I.voll - y0) * Math.max(0, f); }
  /** f Füllung, ax/az Neigung des Spiegels: Anstieg je Meter in x und z (im Raum des Glases) */
  setze(f: number, ax = 0, az = 0) {
    if (Math.abs(f - this.alt[0]) + Math.abs(ax - this.alt[1]) + Math.abs(az - this.alt[2]) < 1e-3) return; this.alt = [f, ax, az]; this.mesh.visible = f > 0.012; if (!this.mesh.visible) return;
    const { N, R, K } = Saft, y0 = this.I.p[0][1], rand = this.I.h * 0.985, hm = this.hoehe(f), P = this.pos.array as Float32Array, Q = this.nor.array as Float32Array, nl = 1 / Math.hypot(ax, 1, az);
    for (let i = 0; i < N; i++) {
      const w = i / N * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), st = ax * c + az * s; let h = hm; for (let k = 0; k < 6; k++) h = Math.min(rand, Math.max(y0 + 1e-4, (h + hm + st * this.r(h)) / 2));
      const rh = this.r(h);
      for (let j = 0; j < R; j++) { const u = j / (R - 1), y = y0 + (h - y0) * Math.pow(u, 1.6), r = this.r(y) * 0.997, o = (j * N + i) * 3, sl = (this.r(y + 0.002) - this.r(y - 0.002)) / 0.004, l = 1 / Math.hypot(1, sl); P[o] = c * r; P[o + 1] = y; P[o + 2] = s * r; Q[o] = c * l; Q[o + 1] = -sl * l; Q[o + 2] = s * l; }
      for (let j = 0; j < K; j++) { const u = 1 - j / (K - 1), r = rh * 0.997 * u, o = ((R + j) * N + i) * 3; P[o] = c * r; P[o + 1] = u > 0.99 ? h : Math.min(rand, Math.max(y0, hm + st * rh * u)) * (1 - u ** 8) + h * u ** 8 + (u > 0.7 ? 0.0006 * (u - 0.7) / 0.3 : 0); P[o + 2] = s * r; Q[o] = -ax * nl; Q[o + 1] = nl; Q[o + 2] = -az * nl; }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
  frei() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.removeFromParent(); }
}
/** Glas mit Getränk; Ursprung am Boden. fuell ändert sich weich, schwapp läuft mit der Lage im Raum */
export class Trank extends THREE.Group {
  saft: Saft; fuell = 1; private zeigt = 1; private deko: { o: THREE.Object3D; y: number; schwimmt: boolean }[] = []; private sx = 0; private sz = 0; private vx = 0; private vz = 0;
  constructor(readonly rezept: Rezept, voll = 1) {
    super(); this.fuell = this.zeigt = voll; const r = rezept; this.saft = new Saft(r.glas, r.unten, r.oben, r.dicht ?? 0.88); this.add(this.saft.mesh);
    for (const [n, p, w] of r.zutat) { const o = bl(stueck(n), p, w); const schwimmt = /^(eis|himbeere|basilikum|minze|kirsche|schaum)/.test(n) && !(n === 'eiskugel'); this.deko.push({ o, y: o.position.y, schwimmt }); this.add(o); }
    this.add(stueck(r.glas)); this.lage(0);
  }
  get hoch() { return innen[this.rezept.glas].h; }
  zutaten(an: boolean) { for (const d of this.deko) d.o.visible = an; }
  /** jedes Bild: Füllung nachziehen, Spiegel waagerecht halten (dt 0: sofort) */
  lage(dt: number) {
    this.zeigt += (this.fuell - this.zeigt) * (dt ? 1 - Math.exp(-dt * 3.2) : 1); let ax = 0, az = 0;
    if (dt) { this.getWorldQuaternion(QW).invert(); UP.set(0, 1, 0).applyQuaternion(QW); const y = Math.max(0.12, UP.y); const zx = -UP.x / y, zz = -UP.z / y;      // Zielneigung; eine Feder lässt den Spiegel leicht nachschwappen
      const w = 13, d = 4.5; if (dt > 0.12) { this.sx = zx; this.sz = zz; this.vx = this.vz = 0; } else for (let n = Math.ceil(dt / 0.008), s = dt / n; n > 0; n--) { this.vx += ((zx - this.sx) * w * w - this.vx * d) * s; this.vz += ((zz - this.sz) * w * w - this.vz * d) * s; this.sx += this.vx * s; this.sz += this.vz * s; } ax = Math.min(3, Math.max(-3, this.sx)); az = Math.min(3, Math.max(-3, this.sz)); }
    this.saft.setze(this.zeigt, ax, az);
    const h1 = this.saft.hoehe(1), h = this.saft.hoehe(this.zeigt), b = this.saft.hoehe(0) + 0.004; for (const d of this.deko) if (d.schwimmt && this.zeigt < 0.999) d.o.position.y = d.y > h1 - 0.03 ? Math.max(b, d.y - (h1 - h)) : Math.min(d.y, Math.max(b, h - 0.006)); else d.o.position.y = d.y;
  }
  ebene(l: number) { this.traverse(o => o.layers.set(l)); }
  frei() { this.saft.frei(); this.removeFromParent(); }
}
const QW = new THREE.Quaternion(), UP = new THREE.Vector3();
