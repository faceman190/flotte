import * as THREE from 'three';
import { BODY_LAYER, bodyPass, lupe, renderer, scene, view } from '../core/engine';
import { HW, HW_LEUCHT, HW_MODELLE } from '../data/handwaffen';
import { hwDurchblick } from './handwaffen';

// =====================================================================================
// Zielen in der Ich-Sicht (docs/handwaffen.md, „Zielen“): Das Auge rückt an Okular, Leuchtpunkt oder Kimme heran, die Waffe wird mit
// engerem Blickwinkel gezeichnet (bodyPass.fov) und steht groß im Bild. Optiken mit Vergrößerung bekommen eine Linse: eine Scheibe im
// Okular mit dem Bild der zweiten, engen Kamera (engine.ts lupe), darüber Strichbild, dunkler Rand und Linsenschimmer. Der dunkle Rand
// wandert, wenn sich die Waffe gegen das Auge verschiebt (Drehen, Gehen, Rückstoß). Das Strichbild bleibt in der Bildmitte, denn dorthin
// geht der Schuss.
// =====================================================================================
type Art = 'glas' | 'schirm';
/** hinten: von der Hinterkante der Optik bis zur Linse (m); r: Linse, halbe Breite und Höhe (m); auge: Abstand Auge–Linse (m); zoom: Vergrößerung; vor: das Modell hat eine Deckfläche so weit vor der Linse */
interface Optik { hinten: number; r: [number, number]; auge: number; zoom: number; art: Art; bild: string; vor?: number }
const OPTIK: Record<string, Optik> = {
  prisma: { hinten: 0.0055, r: [0.0138, 0.0138], auge: 0.073, zoom: 2.5, art: 'glas', bild: 'prisma' },
  zf: { hinten: 0.011, r: [0.0204, 0.0204], auge: 0.094, zoom: 4, art: 'glas', bild: 'zf', vor: 0.012 },
  fern: { hinten: 0.014, r: [0.0199, 0.0199], auge: 0.09, zoom: 8, art: 'glas', bild: 'fern' },
  digital: { hinten: 0.0022, r: [0.015, 0.0122], auge: 0.075, zoom: 3, art: 'schirm', bild: 'digital' },
  waerme: { hinten: 0.0112, r: [0.0152, 0.0122], auge: 0.077, zoom: 3, art: 'schirm', bild: 'waerme' },
  fernrohr: { hinten: 0.0085, r: [0.0152, 0.0152], auge: 0.088, zoom: 6, art: 'glas', bild: 'fernrohr' },
  linsenvisier: { hinten: 0.006, r: [0.0133, 0.0133], auge: 0.075, zoom: 2, art: 'glas', bild: 'linsen' },
  spektral: { hinten: 0.0128, r: [0.0152, 0.0127], auge: 0.079, zoom: 6, art: 'schirm', bild: 'spektral' },
};
// Leuchtpunktvisiere: das Glas ist frei, das Zeichen steht fest auf der Bildmitte (es liegt optisch im Unendlichen). abst: Auge–Glas (m),
// r: halbe Breite und Höhe des Glases (m), form: 1 rund, 2 abgerundet, vor: so weit vor dem Glas fällt schon alles weg
interface Punkt { r: [number, number]; form: number; bild: string; vor: number }
const PUNKT: Record<string, Punkt> = {
  Kolbrueck_reflex: { r: [0.0118, 0.0121], form: 2, bild: 'punkt', vor: 0.001 },
  Kolbrueck_holo: { r: [0.0157, 0.014], form: 2, bild: 'kreis', vor: 0.001 },
  Holtbrand_glimmvisier: { r: [0.0141, 0.0162], form: 2, bild: 'glimm', vor: 0.004 },
  Voltmark_reflex: { r: [0.013, 0.013], form: 1, bild: 'kreuz', vor: 0.004 },
  Voltmark_holo: { r: [0.0155, 0.0165], form: 2, bild: 'winkel', vor: 0.004 },
};
const ABSTAND = { lang: 0.125, pistol: 0.26 };
// Lochkimme: Aus der Nähe verschwimmt das kleine Loch zu einem weiten Ring. Hier wird es weiter geschnitten, nur durch die Kimme, das Korn bleibt
const LOCHKIMME = { abst: 0.09, r: 0.0074, tief: 0.022 };
const ART: Record<string, number> = { fernrohr: 0, linsen: 0, zf: 0, prisma: 0, fern: 0, digital: 1, waerme: 2, spektral: 3 };
/** Blickwinkel, mit dem Waffe und Körper beim Zielen gezeichnet werden (Grad, senkrecht) */
const WEITE = { optik: 40, offen: 42, pistol: 44 };
interface Plan { o: Optik | null; pt: Punkt | null; loch: boolean; auge: number; fov: number; linse: number; farbe: [number, number, number] }
const plaene: Record<string, Plan | null> = {};
function plan(id: string | null): Plan | null {
  if (!id) return null;
  if (id in plaene) return plaene[id];
  const W = HW[id]; if (!W) return (plaene[id] = null);
  const teil = W.aufsaetze.find(a => OPTIK[a.teil])?.teil, o = teil ? OPTIK[teil] : null, satz = HW_MODELLE[W.modell].satz, pt = o ? null : PUNKT[satz + '_' + W.aufsaetze.find(a => PUNKT[satz + '_' + a.teil])?.teil] || null, kurz = W.halt === 'pistol', loch = W.loch !== undefined && !o && !pt || W.aufsaetze.some(a => a.teil === 'visier_h');
  const linse = o ? W.okular![0] + o.hinten : pt ? W.scheibe ?? W.auge + (kurz ? ABSTAND.pistol : ABSTAND.lang) : loch ? W.loch?.[0] ?? W.auge + LOCHKIMME.abst : 0;
  const f = satz !== 'Kolbrueck' ? HW_LEUCHT[W.farbe][0] : [1, 0.03, 0.02], hell = Math.max(...f);
  return (plaene[id] = { o, pt, loch, linse, auge: o ? linse - o.auge : W.auge, fov: o ? WEITE.optik : kurz ? WEITE.pistol : WEITE.offen,
    farbe: f.map(v => 0.12 + 0.88 * Math.sqrt(v / hell)) as [number, number, number] });
}
export const zielPlan = (id: string) => !!plan(id);
/** Kimme und Korn oder Leuchtpunkt: keine Optik mit eigener Linse */
export const zielOffen = (id: string) => !plan(id)?.o;
/** Stand für Fadenkreuz, Maus und Streuung: k = Anteil Zielhaltung mit eigenem Visier (0..1), zoom = Vergrößerung der Optik (1: keine) */
export const ZB = { k: 0, zoom: 1, offen: false };      // offen: Kimme und Korn ohne Leuchtpunkt
/** Faktor für das Mausgefühl: durch eine starke Optik dreht dieselbe Handbewegung weniger */
export const zielMaus = () => (ZB.k > 0 && ZB.zoom > 1 ? 1 + (Math.pow(ZB.zoom, -0.72) - 1) * ZB.k : 1);
/** Faktor für die Streuung: aufgelegt durch eine Optik schießt man ruhiger, sonst läge der Schuss sichtbar neben dem Strichbild */
export const zielRuhe = () => (ZB.k > 0 && ZB.zoom > 1 ? 1 + (Math.pow(ZB.zoom, -0.6) - 1) * ZB.k : 1);

// ---------- Bewegung der Waffe gegen das Auge ----------
const B = { yaw: 0, pitch: 0, neu: true, x: 0, y: 0, vx: 0, vy: 0, stoss: 0, shots: -1, weg: 0, zeit: 0, dt: 0.016, tempo: 0, id: '' };
/** je Bild vor der Haltung: Zeit, Lauftempo, Schusszähler */
export function zielTakt(dt: number, tempo: number, shots: number) {
  ZB.k = 0; ZB.zoom = 1; linseAus(); hwDurchblick(null);
  B.dt = dt; B.tempo += (tempo - B.tempo) * Math.min(1, dt * 8); B.zeit += dt; B.weg += tempo * dt;
  B.stoss *= Math.exp(-dt * 13); if (B.shots >= 0 && shots > B.shots) B.stoss = 1; B.shots = shots;
}
const _d = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3();
/**
 * Wohin Waffe id beim Zielen gehört, Ergebnis im Raum der Kamera: x, y = Versatz der Visierlinie gegen die Blickachse (m), z = Abstand des
 * Auges vor (+) oder hinter dem Nullpunkt der Waffe entlang des Laufs. null: Waffe ohne eigenen Plan. aim 0..1.
 */
export function zielLage(id: string | null, cam: THREE.Camera, aim: number, out: THREE.Vector3): THREE.Vector3 | null {
  const p = plan(id); if (!p) { B.neu = true; return null; }
  cam.getWorldDirection(_d); const yaw = Math.atan2(-_d.x, -_d.z), pitch = Math.asin(Math.max(-1, Math.min(1, _d.y)));
  if (B.neu || B.id !== id) { B.yaw = yaw; B.pitch = pitch; B.x = B.y = 0; B.neu = false; B.id = id!; }
  // Drehen: Die Waffe bleibt kurz zurück und holt weich auf
  let dy = yaw - B.yaw; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI; const dp = pitch - B.pitch; B.yaw = yaw; B.pitch = pitch;
  const t = Math.max(0.004, B.dt), max = p.o ? 0.0026 : 0.0016, z = (v: number) => Math.max(-max, Math.min(max, v));
  const f = 1 - Math.exp(-t * 11), g = Math.min(1, B.tempo / 4);
  B.x += (z(dy / t * 0.0011) - B.x) * f; B.y += (z(-dp / t * 0.0011) - B.y) * f;
  const s = p.o ? 1 : 0.5, w = B.weg * 3.6;      // Atem im Stand, Schritt im Gehen
  out.set(B.x + s * (Math.sin(B.zeit * 0.9) * 0.00022 + Math.sin(w) * 0.0011 * g), B.y + s * (Math.sin(B.zeit * 1.7) * 0.0003 - Math.abs(Math.cos(w)) * 0.0011 * g) + B.stoss * 0.0011, p.auge + B.stoss * (p.o ? 0.013 : 0.02));
  return out;
}
/** nach dem Setzen der Figur: Blickwinkel, Durchblick und Linse */
export function zielBild(id: string | null, g: THREE.Object3D | null | undefined, cam: THREE.PerspectiveCamera, aim: number, weit = cam.fov) {      // weit: Blickwinkel der Waffe ohne Zielen (ichsicht.ts: eigener)
  const p = plan(id); if (!p || !g || aim <= 0.001) return;
  ZB.k = aim; ZB.zoom = p.o?.zoom ?? 1; ZB.offen = !p.o && !p.pt;
  const th = Math.tan(cam.fov * Math.PI / 360), tw = Math.tan(weit * Math.PI / 360), tb = tw + (Math.tan(p.fov * Math.PI / 360) - tw) * aim;
  bodyPass.fov = 2 * Math.atan(tb) * 180 / Math.PI;
  if (p.pt) { leuchtpunkt(p, p.pt, HW[id!].visier, g, cam, aim, tb); return; }
  if (p.loch && aim > 0.3) { g.updateWorldMatrix(true, false); const r = (HW[id!].loch?.[1] ?? LOCHKIMME.r) * Math.min(1, (aim - 0.3) / 0.6); hwDurchblick(_w.copy(g.localToWorld(_v.set(p.linse, 0, HW[id!].visier))).applyMatrix4(cam.matrixWorldInverse), r, r, 1, LOCHKIMME.tief, LOCHKIMME.tief); }
  if (!p.o) return;
  const o = p.o, L = linse || baueLinse(), u = L.material.uniforms, W = HW[id!];
  g.updateWorldMatrix(true, false); g.localToWorld(_v.set(p.linse, 0, W.visier)); _w.copy(_v).applyMatrix4(cam.matrixWorldInverse);
  if (_w.z > -0.032) return;
  hwDurchblick(_w, o.r[0], o.r[1], o.art === 'glas' ? 1 : 0, o.vor, 9, o.art === 'glas' ? aim : 0);
  if (L.parent !== scene) scene.add(L);
  L.visible = true; L.position.copy(_v); L.quaternion.setFromRotationMatrix(cam.matrixWorld); L.scale.set(o.r[0] * 1.04, o.r[1] * 1.04, 1);
  const Rn = o.r[1] / (-_w.z * tb), cx = _w.x / (-_w.z * tb), cy = _w.y / (-_w.z * tb), offen = Math.max(0, Math.min(1, (aim - 0.55) / 0.45)), breit = o.r[0] / o.r[1];
  // so weit reicht das Bild der engen Kamera (in halben Bildhöhen): Linse samt Versatz und etwas Rand
  const Rb = Math.max(Rn * breit + Math.abs(cx), Rn + Math.abs(cy)) * 1.06;
  u.uMitte.value.set(cx, cy); u.uR.value.set(Rn * breit, Rn); u.uTan.value = tb; u.uRb.value = Rb; u.uAuf.value = offen * offen * (3 - 2 * offen);
  u.uArt.value = ART[o.bild]; u.uStrich.value = strichbild(o.bild); u.uFarbe.value.setRGB(p.farbe[0], p.farbe[1], p.farbe[2]); u.uZeit.value = B.zeit % 100;
  if (offen > 0.02) { lupe.on = true; lupe.halb = th * Rb / o.zoom; lupe.px = Rb * view.H * renderer.getPixelRatio(); }
}

// ---------- Linse ----------
let linse: THREE.Mesh<THREE.CircleGeometry | THREE.PlaneGeometry, THREE.ShaderMaterial> | null = null;
let glas: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> | null = null;
function linseAus() { if (linse) linse.visible = false; if (glas) glas.visible = false; }
function leuchtpunkt(p: Plan, t: Punkt, visier: number, g: THREE.Object3D, cam: THREE.PerspectiveCamera, aim: number, tb: number) {
  if (aim < 0.5) return;
  g.updateWorldMatrix(true, false); g.localToWorld(_v.set(p.linse, 0, visier)); _w.copy(_v).applyMatrix4(cam.matrixWorldInverse);
  if (_w.z > -0.032) return;
  hwDurchblick(_w, t.r[0], t.r[1], t.form, t.vor);
  if (!glas) {
    glas = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      uniforms: { uStrich: { value: null }, uTan: { value: 1 }, uGr: { value: 0.1 }, uForm: { value: 1 }, uAn: { value: 0 }, uFarbe: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vV; varying vec2 vQ; void main(){ vQ = position.xy; vec4 p = modelViewMatrix * vec4(position, 1.0); vV = p.xyz; gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform sampler2D uStrich; uniform float uTan, uGr, uForm, uAn; uniform vec3 uFarbe; varying vec3 vV; varying vec2 vQ;
void main(){
  float r = uForm > 1.5 ? pow(dot(vQ * vQ, vQ * vQ), 0.25) : length(vQ); if (r > 1.02) discard;
  vec2 s = vV.xy / (-vV.z * uTan) / uGr; vec3 st = abs(s.x) < 1.0 && abs(s.y) < 1.0 ? texture2D(uStrich, 0.5 + 0.5 * s).rgb : vec3(0.0);
  // Glas: kaum getönt, zum Rand und nach oben ein kühler Schimmer
  float g = 0.05 + 0.20 * smoothstep(0.72, 1.0, r) + 0.05 * smoothstep(-0.2, 1.0, vQ.y - vQ.x * 0.5);
  float z = clamp(st.g + st.b * 0.35, 0.0, 1.0) * uAn; vec3 licht = mix(uFarbe, vec3(1.0), st.g * 0.28);
  gl_FragColor = vec4(mix(vec3(0.08, 0.17, 0.21), licht, z / max(z, g + 0.001)), max(z, g));
}` }));
    glas.name = 'Leuchtpunkt'; glas.layers.set(BODY_LAYER); glas.frustumCulled = false; glas.renderOrder = 5; glas.userData.sh = false; glas.userData.shared = true;
  }
  if (glas.parent !== scene) scene.add(glas);
  const u = glas.material.uniforms; glas.visible = true; glas.position.copy(_v); glas.quaternion.setFromRotationMatrix(cam.matrixWorld); glas.scale.set(t.r[0], t.r[1], 1);
  u.uTan.value = tb; u.uGr.value = 0.24; u.uForm.value = t.form; u.uAn.value = Math.min(1, (aim - 0.5) / 0.3); u.uStrich.value = strichbild(t.bild); u.uFarbe.value.setRGB(p.farbe[0], p.farbe[1], p.farbe[2]);
}
function baueLinse() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uBild: lupe.bild, uFertig: lupe.fertig, uStrich: { value: null }, uMitte: { value: new THREE.Vector2() }, uR: { value: new THREE.Vector2(1, 1) }, uTan: { value: 1 }, uRb: { value: 1 },
      uAuf: { value: 0 }, uArt: { value: 0 }, uFarbe: { value: new THREE.Color() }, uZeit: { value: 0 } },
    vertexShader: 'varying vec3 vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vV = p.xyz; gl_Position = projectionMatrix * p; }',
    // n: Ort am Schirm in halben Bildhöhen ab Bildmitte · q: Ort in der Linse, Rand = 1 · s: Ort im Strichbild (fest an der Bildmitte)
    fragmentShader: `uniform sampler2D uBild, uStrich; uniform float uFertig, uTan, uRb, uAuf, uArt, uZeit; uniform vec2 uMitte, uR; uniform vec3 uFarbe; varying vec3 vV;
float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uZeit) * 43758.5453); }
vec3 hol(vec2 n){ return clamp(texture2D(uBild, 0.5 + 0.5 * n / uRb).rgb, 0.0, 64.0); }
void main(){
  vec2 n = vV.xy / (-vV.z * uTan), q = (n - uMitte) / uR, s = n / uR.y; float r = length(q);
  bool glas = uArt < 0.5; if (glas && r > 1.035) discard;
  // Glas: zum Rand hin leicht tonnenförmig und mit feinem Farbsaum
  float rr = dot(q, q); vec2 m = n * (glas ? 1.0 + 0.05 * rr * rr : 1.0), ab = glas ? (n - uMitte) * 0.006 * rr : vec2(0.0);
  vec3 b = glas ? vec3(hol(m + ab).r, hol(m).g, hol(m - ab).b) : hol(m);
  gl_FragColor = vec4(b, 1.0);
  if (uFertig < 0.5) {
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
  b = gl_FragColor.rgb;
  vec3 st = texture2D(uStrich, 0.5 + 0.5 * s / vec2(glas ? 1.0 : uR.x / uR.y, 1.0)).rgb;
  if (abs(s.x) > (glas ? 1.0 : uR.x / uR.y) || abs(s.y) > 1.0) st = vec3(0.0);
  if (glas) {
    b *= vec3(0.96, 0.99, 0.985);
    b = mix(b, vec3(0.012), st.r * 0.94);
    b = mix(b, uFarbe, st.g) + uFarbe * st.b * 0.28;
    // Augenabstand: außerhalb des Lichtkreises ist die Linse dunkel; er wandert der Waffe entgegen
    float kreis = mix(0.22, 0.885, uAuf); vec2 c = -uMitte / uR * 1.15;
    float d = length(q - c), hell = 1.0 - smoothstep(kreis - 0.105, kreis + 0.035, d);
    // Rand: dunkles Glas mit bläulichem Schimmer von oben
    vec3 rand = vec3(0.006, 0.007, 0.009) + vec3(0.030, 0.036, 0.085) * smoothstep(0.55, 1.0, r) * smoothstep(-0.5, 1.0, q.y) + vec3(0.02, 0.012, 0.03) * smoothstep(0.86, 1.0, r) * smoothstep(0.2, -0.9, q.y);
    b = mix(rand, b * (1.0 - 0.16 * rr), hell * smoothstep(0.0, 0.25, uAuf));
  } else {
    float l = dot(b, vec3(0.3, 0.59, 0.11));
    if (uArt > 2.5) { float e = pow(clamp(l * 1.25, 0.0, 1.0), 0.72); b = mix(vec3(0.01, 0.02, 0.06), mix(uFarbe * 0.75, vec3(0.95), smoothstep(0.45, 1.0, e)), e); }      // Spektral: Helligkeit in der Leuchtfarbe
    else if (uArt > 1.5) { float e = pow(clamp(l * 1.2, 0.0, 1.0), 0.66); b = mix(vec3(0.03, 0.028, 0.026), vec3(1.0, 0.97, 0.92), e); }      // Wärmebild: graue Stufen, hell = heiß
    else b = mix(vec3(l), b, 0.72) * 1.08 + 0.012;      // Digital: Kamerabild, etwas blasser
    b *= 0.955 + 0.045 * sin((n.y / uR.y) * 620.0); b += (rnd(floor(n * 420.0)) - 0.5) * 0.035;      // Bildzeilen, Rauschen
    vec3 licht = uArt > 2.5 ? vec3(1.0, 0.72, 0.2) : uArt > 1.5 ? vec3(1.0, 0.55, 0.12) : uFarbe;
    b = mix(b, vec3(0.0), st.r * 0.55); b = mix(b, licht, st.g);
    vec2 e = 1.0 - abs(q); b *= smoothstep(0.0, 0.05, min(e.x, e.y)) * (1.0 - 0.22 * rr * 0.5) * smoothstep(0.05, 0.7, uAuf);
    b += vec3(0.02, 0.025, 0.035) * smoothstep(-0.2, 1.0, q.y - q.x * 0.4);
  }
  gl_FragColor = vec4(b, 1.0);
}`,
  });
  // Quadrat statt Kreis: Den Rand gibt das Okular vor, die Ecken liegen hinter seinem Gehäuse
  linse = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); linse.name = 'Zielfernrohr-Linse'; linse.layers.set(BODY_LAYER); linse.frustumCulled = false; linse.visible = false; linse.userData.sh = false; linse.userData.shared = true;
  return linse;
}

// ---------- Strichbilder ----------
// Rot = dunkle Striche, Grün = beleuchtete Striche, Blau = Lichthof. Die Linse reicht von Rand zu Rand des Bildes (quer beim Schirm).
const bilder: Record<string, THREE.CanvasTexture> = {};
function strichbild(art: string): THREE.CanvasTexture {
  if (bilder[art]) return bilder[art];
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!, M = N / 2;
  g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter';
  const DUNKEL = '#f00', LICHT = '#0f0', schirm = ART[art] > 0, qx = schirm ? 0.8 : 1;      // qx: der Schirm ist breiter als hoch, das Bild wird quer gezogen
  const X = (v: number) => M + v * M * qx, Y = (v: number) => M - v * M;
  const strich = (x0: number, y0: number, x1: number, y1: number, d: number, f = DUNKEL) => { g.strokeStyle = f; g.lineWidth = d * M; g.beginPath(); g.moveTo(X(x0), Y(y0)); g.lineTo(X(x1), Y(y1)); g.stroke(); };
  const punkt = (x: number, y: number, r: number, f = LICHT) => { g.fillStyle = f; g.beginPath(); g.ellipse(X(x), Y(y), r * M * qx, r * M, 0, 0, 7); g.fill(); };
  const ring = (r: number, d: number, f = DUNKEL, a = 0, e = Math.PI * 2) => { g.strokeStyle = f; g.lineWidth = d * M; g.beginPath(); g.ellipse(M, M, r * M * qx, r * M, 0, a, e); g.stroke(); };
  const text = (t: string, x: number, y: number, h: number, f = DUNKEL, wo: CanvasTextAlign = 'left') => { g.save(); g.translate(X(x), Y(y)); g.scale(qx, 1); g.fillStyle = f; g.font = `600 ${h * M}px "Saira Condensed", "Arial Narrow", sans-serif`; g.textAlign = wo; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
  const hof = (r: number) => { const q = g.createRadialGradient(M, M, 0, M, M, r * M); q.addColorStop(0, 'rgba(0,0,255,.8)'); q.addColorStop(1, 'rgba(0,0,255,0)'); g.fillStyle = q; g.fillRect(M - r * M, M - r * M, 2 * r * M, 2 * r * M); };
  if (art === 'zf') {
    // Kolbrück ZF 4×: feines Kreuz, außen kräftig, senkrechte Marken mit Zahlen
    for (const v of [-1, 1]) { strich(v * 0.055, 0, v * 0.42, 0, 0.0075); strich(v * 0.42, 0, v * 0.98, 0, 0.026); for (let i = 1; i <= 4; i++) strich(v * i * 0.09, -0.016, v * i * 0.09, 0.016, 0.006); }
    strich(0, 0.055, 0, 0.17, 0.0075); strich(0, -0.055, 0, -0.42, 0.0075); strich(0, -0.5, 0, -0.98, 0.026);
    [['4', 0.1], ['6', 0.18], ['8', 0.28], ['10', 0.4]].forEach(([t, y], i) => { strich(-0.05 + i * 0.008, -y, 0.05 - i * 0.008, -y, 0.0075); text(t as string, 0.075, -(y as number), 0.062); });
    strich(-0.034, 0, 0.034, 0, 0.0085, LICHT); strich(0, -0.034, 0, 0.034, 0.0085, LICHT); hof(0.07);
  } else if (art === 'prisma') {
    // Kolbrück Prisma 2,5×: Hufeisen mit Punkt, leuchtet
    ring(0.17, 0.02, LICHT, -Math.PI * 1.22, Math.PI * 0.22); punkt(0, 0, 0.017); hof(0.26);
    for (const v of [-1, 1]) strich(v * 0.23, 0, v * 0.5, 0, 0.012);
    strich(0, -0.23, 0, -0.62, 0.012); [0.32, 0.43, 0.56].forEach((y, i) => { const b = 0.075 - i * 0.018; strich(-b, -y, b, -y, 0.012); text(String((i + 1) * 2 + 2), 0.1, -y, 0.075); });
  } else if (art === 'fern') {
    // Voltmark Fern 8×: Marken im gleichen Abstand, mittiges Lichtkreuz mit Ring
    for (const v of [-1, 1]) { strich(v * 0.07, 0, v * 0.66, 0, 0.005); strich(v * 0.66, 0, v * 0.98, 0, 0.02); for (let i = 1; i <= 8; i++) { const h = i % 2 ? 0.012 : 0.022; strich(v * i * 0.075, -h, v * i * 0.075, h, 0.005); } }
    strich(0, 0.07, 0, 0.36, 0.005); strich(0, -0.07, 0, -0.72, 0.005); strich(0, -0.74, 0, -0.98, 0.02);
    for (let i = 1; i <= 9; i++) { const h = i % 2 ? 0.014 : 0.034; strich(-h, -i * 0.075, h, -i * 0.075, 0.005); if (i % 2 === 0) text(String(i), 0.055, -i * 0.075, 0.05); }
    for (const v of [-1, 1]) for (let j = 1; j <= 3; j++) punkt(v * j * 0.075, -0.3, 0.005, DUNKEL), punkt(v * j * 0.075, -0.45, 0.005, DUNKEL);
    punkt(0, 0, 0.0085); ring(0.045, 0.005, LICHT); hof(0.075);
  } else if (art === 'fernrohr') {
    // Holtbrand Fernrohr 6×: drei kräftige Balken, feiner Faden, glühender Mittelpunkt
    for (const v of [-1, 1]) { strich(v * 0.05, 0, v * 0.4, 0, 0.006); strich(v * 0.4, 0, v * 0.98, 0, 0.045); }
    strich(0, -0.05, 0, -0.4, 0.006); strich(0, -0.4, 0, -0.98, 0.045); strich(0, 0.05, 0, 0.98, 0.006);
    for (let i = 1; i <= 3; i++) strich(-0.05 + i * 0.01, -0.09 * i, 0.05 - i * 0.01, -0.09 * i, 0.006);
    ring(0.93, 0.008); punkt(0, 0, 0.014); hof(0.09);
  } else if (art === 'linsen') {
    // Holtbrand Linsenvisier 2×: Glühfaden als Kreuz mit Ring
    for (const v of [-1, 1]) { strich(v * 0.09, 0, v * 0.66, 0, 0.016, LICHT); strich(0, v * 0.09, 0, v * 0.66, 0.016, LICHT); }
    ring(0.35, 0.016, LICHT); punkt(0, 0, 0.022); hof(0.2);
  } else if (art === 'glimm') { ring(0.36, 0.036, LICHT); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.cos(a), y = Math.sin(a); strich(x * 0.36, y * 0.36, x * 0.6, y * 0.6, 0.036, LICHT); } punkt(0, 0, 0.045); hof(0.16); }
  else if (art === 'punkt') { punkt(0, 0, 0.05); hof(0.13); }
  else if (art === 'kreis') { ring(0.62, 0.032, LICHT); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.cos(a), y = Math.sin(a); strich(x * 0.62, y * 0.62, x * 0.76, y * 0.76, 0.032, LICHT); } punkt(0, 0, 0.04); hof(0.11); }
  else if (art === 'kreuz') { ring(0.42, 0.03, LICHT); punkt(0, 0, 0.042); for (const v of [-1, 1]) strich(v * 0.42, 0, v * 0.6, 0, 0.03, LICHT); hof(0.12); }
  else if (art === 'winkel') { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ring(0.6, 0.034, LICHT, a - 0.55, a + 0.55); } strich(0, -0.3, 0, -0.6, 0.03, LICHT); punkt(0, 0, 0.042); hof(0.12); }
  else {
    // Schirme: leuchtende Linien, dunkel unterlegt
    const doppelt = (f: (c: string, d: number) => void) => { f(DUNKEL, 0.016); f(LICHT, 0); }, z = 0.009;
    doppelt((c, d) => {
      for (const v of [-1, 1]) { strich(v * 0.06, 0, v * 0.2, 0, z + d, c); strich(0, v * 0.06, 0, v * 0.2, z + d, c); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) { strich(a * 1.0, b * 0.8, a * 0.86, b * 0.8, z + d, c); strich(a * 1.0, b * 0.8, a * 1.0, b * 0.64, z + d, c); }
    });
    punkt(0, 0, 0.013);
    if (art === 'waerme') { doppelt((c, d) => { for (const a of [0, 1, 2, 3]) { const m = a * Math.PI / 2 + Math.PI / 4; ring(0.3, z + d, c, m - 0.3, m + 0.3); } }); text('WÄRME', -0.98, -0.9, 0.085, LICHT); text('3×', 0.98, -0.9, 0.085, LICHT, 'right'); }
    if (art === 'digital') { doppelt((c, d) => { for (let i = 1; i <= 4; i++) strich(-0.03, -0.2 - i * 0.09, 0.03, -0.2 - i * 0.09, z + d, c); }); text('VM-OPTIK', -0.98, -0.9, 0.085, LICHT); text('3×', 0.98, -0.9, 0.085, LICHT, 'right'); }
    if (art === 'spektral') { doppelt((c, d) => { ring(0.3, z + d, c); for (let i = 1; i <= 5; i++) for (const v of [-1, 1]) strich(v * (0.3 + i * 0.08), -0.02, v * (0.3 + i * 0.08), 0.02, z + d, c); }); text('SPEKTRAL', -0.98, -0.9, 0.085, LICHT); text('6×', 0.98, -0.9, 0.085, LICHT, 'right'); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  return (bilder[art] = t);
}
