import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MANIFEST } from '../core/assets';
import { HW, HW_MODELLE, HW_GRUPPEN, HW_LEUCHT, HW_FARBEN, type HwWaffe } from '../data/handwaffen';
import { ABNUTZUNG, lackFrei, type WbLack } from '../data/werkbank';
import { lackHell, lackOrt, lackShader, lackUniforms, type LackBilder } from './waffenlack';

// =====================================================================================
// Waffenlinien Kolbrück, Voltmark und Holtbrand (docs/handwaffen.md): 26 Modelle, 62 Ausführungen.
// Je Modell eine Datei mit allen Wechselteilen (lazy/Kolbrueck_KA68 …), dazu je Firma eine Datei mit allen Aufsätzen und je Farbwelt ein
// Farbbild. Hier wird daraus eine fertige Waffe gesetzt: nicht gebrauchte Teile weg, Aufsätze an ihren Platz, Farbe getauscht.
// Netze und Bilder teilen sich alle Ausführungen eines Modells. Benutzt über lyraGuns.ts (makeLyraGun, driveLyraGun).
// =====================================================================================
type Stand<T> = T | 'lädt' | 'fehlt';
export interface HwVorlage { scene: THREE.Object3D; clips: THREE.AnimationClip[] }
const dateien: Record<string, Stand<HwVorlage>> = {}, bilder: Record<string, Stand<THREE.Texture>> = {}, stoffe: Record<string, THREE.Material> = {}, vorlagen: Record<string, HwVorlage> = {};
const KARTEN = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap'];
const HELL = /_(keramik|frost)$/;
/** woher die Dateien kommen (die Vorschauseite handwaffen-schau.html setzt hier ihre eigene Paketliste ein) */
export const HW_QUELLE = { von: (key: string): string | undefined => MANIFEST?.files[key]?.url };
const urlVon = (key: string) => HW_QUELLE.von(key);

function datei(key: string): HwVorlage | null {
  const have = dateien[key];
  if (have) return typeof have === 'string' ? null : have;
  const url = urlVon(key);
  if (!url) { dateien[key] = 'fehlt'; console.warn('Handwaffe fehlt in der Paketliste:', key); return null; }
  dateien[key] = 'lädt';
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then(g => {
    g.scene.traverse((o: any) => {
      o.userData.sh = false; o.userData.shared = true;
      if (!o.isMesh) return;
      o.frustumCulled = false; o.castShadow = true;
      const m = o.material; m.envMapIntensity = 0.3; if (key.startsWith('lazy/Holtbrand_')) m.userData.hwBlank = true; durchblick(m);
      if (o.parent) { g.scene.updateMatrixWorld(true); o.userData.hwM = new THREE.Matrix4().copy(g.scene.children[0].matrixWorld).invert().multiply(o.matrixWorld); }      // Netz → Waffe (cm), für die Muster der Werkbank
      if (HELL.test(m.name)) m.color.setScalar(0.62);      // helle Farbwelt: im Tageslicht der Planeten sonst überstrahlt
      for (const k of KARTEN) if (m[k]) m[k].anisotropy = 8;
    });
    dateien[key] = { scene: g.scene, clips: g.animations };
  }).catch((e: unknown) => { dateien[key] = 'fehlt'; console.warn('Handwaffe nicht geladen:', key, e); });
  return null;
}
function bild(key: string, farbe = true): Stand<THREE.Texture> {
  const have = bilder[key];
  if (have) return have;
  const url = urlVon(key);
  if (!url) { console.warn('Farbbild fehlt in der Paketliste:', key); return (bilder[key] = 'fehlt'); }
  bilder[key] = 'lädt';
  new THREE.TextureLoader().loadAsync(url).then(t => { t.flipY = false; if (farbe) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; bilder[key] = t; })
    .catch((e: unknown) => { bilder[key] = 'fehlt'; console.warn('Farbbild nicht geladen:', key, e); });
  return 'lädt';
}
// Durchblick: Beim Zielen in der Ich-Sicht lassen die Stoffe der Waffe alles weg, was – vom Auge aus gesehen – im Fenster der Optik hinter
// der Linse liegt. Davor steht dann die Linse mit dem vergrößerten Bild (zielblick.ts). LOCH.z = 0: aus.
const LOCH = { value: new THREE.Vector3() }, WEITE = { value: new THREE.Vector3(1, 1, 1) }, VOR = { value: new THREE.Vector2() }, RAND = { value: 0 };
function durchblick(m: any, lack?: ReturnType<typeof lackUniforms>) {
  m.onBeforeCompile = (s: any) => {
    s.uniforms.hwLoch = LOCH; s.uniforms.hwWeite = WEITE; s.uniforms.hwVor = VOR; s.uniforms.hwRand = RAND;
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec3 hwLoch, hwWeite; uniform vec2 hwVor; uniform float hwRand;
void main() {
  float hwDunkel = 1.0;
  if (hwLoch.z < 0.0 && vViewPosition.z < 1.8 && -vViewPosition.z < hwLoch.z + hwVor.x && -vViewPosition.z > hwLoch.z - hwVor.y) {
    vec2 hwS = abs((-vViewPosition.xy * (hwLoch.z / -vViewPosition.z) - hwLoch.xy) / hwWeite.xy);
    if ((hwWeite.z > 1.5 ? pow(dot(hwS * hwS, hwS * hwS), 0.25) : hwWeite.z > 0.5 ? length(hwS) : max(hwS.x, hwS.y)) < 1.0) discard;
  }
  if (hwRand > 0.0 && hwLoch.z < 0.0 && vViewPosition.z < 1.8)      // Tubus innen: rund um die Linse schwarz, sonst strahlt er im Lampenlicht
    hwDunkel = mix(1.0, smoothstep(1.06, 1.3, length((-vViewPosition.xy * (hwLoch.z / -vViewPosition.z) - hwLoch.xy) / hwWeite.xy)) * 0.94 + 0.06, hwRand);`)
      .replace('#include <opaque_fragment>', 'outgoingLight *= hwDunkel;\n#include <opaque_fragment>');
    // blanker Stahl und Messing (Holtbrand): Spiegelung des Himmels fast ohne Farbe, sonst färbt ein grüner Nebel die ganze Waffe
    if (m.userData.hwBlank) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance = mix(vec3(dot(radiance, vec3(0.2126, 0.7152, 0.0722))), radiance, 0.2);
  iblIrradiance = mix(vec3(dot(iblIrradiance, vec3(0.2126, 0.7152, 0.0722))), iblIrradiance, 0.45);
#endif`);
    if (lack) lackShader(s, lack);
  };
  m.customProgramCacheKey = () => (lack ? 'handwaffe-lack' : 'handwaffe') + (m.userData.hwBlank ? '-blank' : '');
  return m;
}
/** je Bild der eigenen Figur: Mitte der Linse im Raum der Kamera, halbe Breite und Höhe (m), Form (0 eckig, 1 rund, 2 abgerundet), vor, hinter: von so weit vor bis so weit hinter der Linse fällt alles weg (m), rand: Tubus rund um die Linse abdunkeln (0 bis 1); null: zu */
export function hwDurchblick(mitte: THREE.Vector3 | null, rx = 1, ry = 1, form = 1, vor = 0.0012, hinter = 9, rand = 0) {
  if (!mitte) { LOCH.value.z = 0; return; }
  LOCH.value.copy(mitte); WEITE.value.set(rx, ry, form); VOR.value.set(vor, hinter); RAND.value = rand;
}
/** Material in einer Farbwelt: anderes Farbbild, bei Voltmark und Holtbrand auch die Leuchtfarbe. Eines je Material und Farbe, für alle Waffen gemeinsam. */
function stoff(m: any, firma: string, farbe: string): THREE.Material {
  const std = HW_FARBEN[firma][0]; if (farbe === std) return m;
  const leucht = m.name === 'L_emv', satz = m.name.endsWith('_' + std) ? m.name.slice(0, -std.length - 1) : '';
  if (!leucht && !satz) return m;
  const key = (satz === 'Aufsaetze' || leucht ? firma + '_' : '') + m.name + ':' + farbe;
  if (stoffe[key]) return stoffe[key];
  const c = durchblick(m.clone()); c.name = satz ? `${satz}_${farbe}` : `L_emv_${farbe}`;
  if (leucht) { const [f, k] = HW_LEUCHT[farbe]; c.emissive.setRGB(f[0], f[1], f[2]); c.emissiveIntensity = k; c.color.setRGB(f[0] * 0.3, f[1] * 0.3, f[2] * 0.3); }
  else { const t = bilder[farbKey(satz, firma, farbe)]; if (t && typeof t !== 'string') c.map = t; c.color.setScalar(HELL.test(c.name) ? 0.62 : 1); }
  return (stoffe[key] = c);
}
// ---------- Lack der Werkbank ----------
const NEUTRAL: Record<string, [string, string]> = { Kolbrueck: ['nacht', 'frost'], Voltmark: ['graphit', 'keramik'], Holtbrand: ['kohle', 'nuss'] };      // grauer und heller Untergrund je Firma
/** Lackzone eines Teils (data/werkbank.ts WB_ZONEN) */
export const lackZone = (teil: string, aufsatz: boolean) => (aufsatz ? 4 : /^(front|ring_front)/.test(teil) ? 1 : /^schaft/.test(teil) ? 2 : /^(magazin|trommel)/.test(teil) ? 3 : 0);
const lackCode = (l: WbLack, a: number) => `${l.f1}.${l.f2}.${l.art}.${l.muster}.${a}`;
const satzVon = (m: any, firma: string) => { const n = String(m.name).replace(/_[a-z]+$/, ''); return HW_FARBEN[firma].some(f => m.name === n + '_' + f) ? n : ''; };
/** lackierter Stoff: eigener je Oberfläche, Farbwelt und Lack; Bilder und Shader teilen sich alle */
function lackStoff(m: any, firma: string, farbe: string, l: WbLack, alt: number): THREE.Material {
  const satz = satzVon(m, firma); if (!satz || (lackFrei(l) && alt === ABNUTZUNG)) return m;
  const key = `${firma}_${satz}:${farbe}:${lackCode(l, alt)}`; if (stoffe[key]) return stoffe[key];
  const [d, h] = NEUTRAL[firma], hol = (w: string) => (w === HW_FARBEN[firma][0] ? (grundstoff[firma + satz] as any)?.map : bilder[farbKey(satz, firma, w)]);
  const maske = bilder[maskKey(satz, firma)], dunkel = hol(d), hell = hol(h);
  if (!maske || typeof maske === 'string' || !dunkel || typeof dunkel === 'string') return m;
  const b: LackBilder = { maske, dunkel, hell: hell && typeof hell !== 'string' ? hell : null }, c = m.clone();
  c.color.setScalar(1); c.name = m.name;
  durchblick(c, lackUniforms(l, alt, b, HELL.test(satz + '_' + farbe) ? 0.62 : 1));
  return (stoffe[key] = c);
}
const grundstoff: Record<string, THREE.Material> = {};
const maskKey = (satz: string, firma: string) => `lazy/${satz === 'Aufsaetze' ? firma + '_' : ''}${satz}_maske`;
/** Bilder, die der Lack dieser Waffe braucht, anstoßen; false, solange eines lädt */
function lackBilder(W: HwWaffe, saetze: string[], firma: string): boolean {
  const an = W.lack!.zonen.filter(l => !lackFrei(l)), [d, h] = NEUTRAL[firma], std = HW_FARBEN[firma][0], hell = an.some(lackHell), n: Stand<THREE.Texture>[] = [];
  for (const s of saetze) { n.push(bild(maskKey(s, firma), false)); if (d !== std) n.push(bild(farbKey(s, firma, d))); if (hell && h !== std) n.push(bild(farbKey(s, firma, h))); }
  return !n.includes('lädt');
}
const farbKey = (satz: string, firma: string, farbe: string) => `lazy/${satz === 'Aufsaetze' ? firma + '_' : ''}${satz}_${farbe}`;

/** fertige Vorlage der Ausführung id (z. B. ka68_g), auf Wunsch in anderer Farbwelt; null, solange etwas lädt */
export function hwVorlage(id: string, farbe = HW[id].farbe): HwVorlage | null {
  const key = id + ':' + farbe; if (vorlagen[key]) return vorlagen[key];
  const v = hwBauen(HW[id], farbe); if (v) vorlagen[key] = v; return v;
}
/** Waffe nach Bauanleitung W zusammensetzen (Werkbank: ohne Eintrag in die Tabelle) */
export function hwBauen(W: HwWaffe, farbe = W.farbe): HwVorlage | null {
  const M = HW_MODELLE[W.modell], std = HW_FARBEN[M.satz][0], kit = W.aufsaetze.length > 0;
  // alles zugleich anstoßen, dann erst prüfen
  const saetze = [...M.tex, ...(W.dazu ? [W.dazu.datei.replace(/^.*_/, '')] : []), ...(kit ? ['Aufsaetze'] : [])];
  const w = datei(M.datei), a = kit ? datei(`lazy/${M.satz}_Aufsaetze`) : null, z = W.dazu ? datei(W.dazu.datei) : null;
  const farben = farbe === std || !HW_FARBEN[M.satz].includes(farbe) ? [] : saetze.map(s => bild(farbKey(s, M.satz, farbe))), lackDa = !W.lack || lackBilder(W, saetze, M.satz);
  if (!w || (kit && !a) || (W.dazu && !z) || farben.includes('lädt') || !lackDa) return null;
  const scene = w.scene.clone(true), root = scene.children[0];
  for (const n of W.ohne) root.getObjectByName(n)?.removeFromParent();
  for (const A of W.aufsaetze) {
    const g = new THREE.Group(); g.name = 'an_' + A.teil; g.position.set(A.bei[0], A.bei[1], A.bei[2]);
    if (A.seite) g.rotation.x = -Math.PI / 2;
    for (const n of HW_GRUPPEN[M.satz][A.teil] || [A.teil]) { const t = a!.scene.getObjectByName(n); if (t) g.add(t.clone(true)); else console.warn('Aufsatz fehlt:', n); }
    root.add(g);
  }
  if (z) { const t = z.scene.getObjectByName(W.dazu!.teil); if (t) root.add(t.clone(true)); else console.warn('Teil fehlt:', W.dazu!.teil); }
  scene.traverse((o: any) => {
    o.userData = { ...o.userData, sh: false, shared: true }; if (!o.isMesh) return;
    const roh = o.material, satz = satzVon(roh, M.satz); if (satz) grundstoff[M.satz + satz] ||= roh;
    o.material = stoff(roh, M.satz, farbe);
    if (!W.lack || !satz) return;
    let t: THREE.Object3D = o; while (t.parent && t.parent !== root) t = t.parent;      // Teil direkt unter der Waffe
    const an = t.name.startsWith('an_'), c = lackStoff(o.material, M.satz, farbe, W.lack.zonen[lackZone(t.name, an)], W.lack.abnutzung);
    if (c !== o.material) { lackOrt(o.geometry, o.userData.hwM || new THREE.Matrix4()); o.material = c; }
  });
  // nur Spuren, deren Teil auch da ist; drehende Läufe treibt hwLauf
  const da = new Set<string>(); root.traverse(o => { da.add(o.name); });
  const clips = w.clips.map(c => { const k = c.clone(); k.tracks = c.tracks.filter(t => { const n = t.name.slice(0, t.name.lastIndexOf('.')); return da.has(n) && !(n === M.dreh && c.name.endsWith('_fire')); }); return k; });
  return { scene, clips };
}
/** Schuss-Clip auf die Waffe einstellen: ab wann er läuft und wie schnell (der Verschluss muss vor dem nächsten Schuss zu sein) */
export function hwSchuss(id: string) {
  const W = HW[id], M = HW_MODELLE[W.modell];
  return { ab: M.ab ?? 0, tempo: M.takt && W.schuss.auto ? Math.max(1, M.takt / W.schuss.iv) : 1 };
}
/** drehende Läufe (VG-120): laufen beim Schießen an und danach aus */
export function hwLauf(id: string, g: THREE.Object3D) {
  const n = HW_MODELLE[HW[id].modell].dreh, teil = n ? g.getObjectByName(n) : null; if (!teil) return undefined;
  let v = 0, zeit = 9;
  return (schuss: boolean, dt: number) => { zeit = schuss ? 0 : zeit + dt; v += ((zeit < 0.2 ? 26 : 0) - v) * Math.min(1, dt * (zeit < 0.2 ? 9 : 1.6)); if (v > 0.05) teil.rotation.x += v * dt; };
}
