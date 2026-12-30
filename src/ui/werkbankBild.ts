import * as THREE from 'three';
import { BUEHNE, renderSzene, renderer, gl, view } from '../core/engine';
import { sfx, snd, gunPart } from '../core/audio';
import { hwBauen } from '../game/handwaffen';
import { WB, WB_PLAETZE, WT_INFO, codeVon, kopie, werkStand, wbBau, type WbPlatzId, type WbStand } from '../data/werkbank';

// =====================================================================================
// Bild der Waffenwerkbank (docs/werkbank.md): eigene Szene im Vollbild (engine.ts BUEHNE). Die Waffe liegt quer im Raum, Lauf nach links.
// Ziehen dreht, das Mausrad holt heran, ein gewählter Steckplatz rückt in die Mitte. Wechselt ein Teil, fährt das alte weg und das neue heran.
// =====================================================================================
const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.05, 30), halter = new THREE.Group();
// Rahmen der Waffe (x Lauf, y links, z oben) → Raum (Lauf nach −x, oben y, linke Seite zur Kamera)
const lage = new THREE.Group(); lage.quaternion.setFromRotationMatrix(new THREE.Matrix4().set(-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1)); halter.add(lage);
let fertig = false, boden: THREE.Object3D | null = null, wand: THREE.Object3D | null = null;
function leinwand(w: number, h: number, mal: (x: CanvasRenderingContext2D) => void, farbe = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); if (farbe) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function aufbau() {
  if (fertig) return; fertig = true;
  sc.background = new THREE.Color(0x07090b); sc.fog = new THREE.Fog(0x07090b, 2.6, 6.5); sc.add(halter);
  // Spiegelbild der Werkstatt: weiche Lichtflächen, damit Metall und Glanzlack etwas zu spiegeln haben
  const st = new THREE.Scene(), flaeche = (x: number, y: number, z: number, w: number, h: number, f: number, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(f).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
  st.background = new THREE.Color(0x1d2226);
  flaeche(0, 5, 1.5, 7, 1.8, 0xfff4e6, 9); flaeche(-3.2, 2.6, 4, 2.6, 2.2, 0xf4f7ff, 5); flaeche(4.5, 1.5, 3, 1, 4, 0xffe2bd, 5); flaeche(0, 1.6, -5, 9, 0.4, 0xcfeef0, 4); flaeche(0, -4, 0, 12, 12, 0x24211d, 1);
  const pm = new THREE.PMREMGenerator(renderer); sc.environment = pm.fromScene(st, 0.03).texture; pm.dispose(); sc.environmentIntensity = 0.95;
  const key = new THREE.DirectionalLight(0xfff0dc, 2.3); key.position.set(-0.75, 1.5, 1.7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  const k = key.shadow.camera; k.left = -0.95; k.right = 0.95; k.top = 0.6; k.bottom = -0.6; k.near = 0.4; k.far = 4; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.0012; key.shadow.radius = 5; sc.add(key);
  const rand = new THREE.DirectionalLight(0xbfe6ee, 1.1); rand.position.set(0.9, 0.75, -1.6); sc.add(rand);
  const warm = new THREE.DirectionalLight(0xffa860, 0.9); warm.position.set(1.8, 0.2, 0.8); sc.add(warm);
  // Matte auf der Werkbank mit Raster und Maßen
  const matte = leinwand(2048, 1024, x => {
    x.fillStyle = '#191d20'; x.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.035})`; x.fillRect(Math.random() * 2048, Math.random() * 1024, 2, 2); }
    for (let i = 0; i <= 64; i++) { x.strokeStyle = i % 4 ? 'rgba(120,150,155,.10)' : 'rgba(120,170,170,.24)'; x.lineWidth = i % 4 ? 1 : 2; x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 1024); x.stroke(); if (i <= 32) { x.beginPath(); x.moveTo(0, i * 32); x.lineTo(2048, i * 32); x.stroke(); } }
    x.strokeStyle = 'rgba(233,161,59,.55)'; x.lineWidth = 5; x.strokeRect(64, 64, 1920, 896); x.fillStyle = 'rgba(210,225,228,.5)'; x.font = '600 24px "Saira Condensed", sans-serif';
    for (let i = 0; i <= 15; i++) x.fillText(String(i * 10), 68 + i * 128, 54);
    x.font = '700 56px "Saira Condensed", sans-serif'; x.fillStyle = 'rgba(233,161,59,.5)'; x.fillText('WAFFENWERKBANK', 96, 936);
  });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), new THREE.MeshLambertMaterial({ map: matte, color: new THREE.Color(1.7, 1.75, 1.8), envMap: null })); b.rotation.x = -Math.PI / 2; b.position.y = -0.27; b.receiveShadow = true;
  const tisch = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshLambertMaterial({ color: 0x23282c })); tisch.rotation.x = -Math.PI / 2; tisch.position.y = -0.274; tisch.receiveShadow = true;
  boden = new THREE.Group(); boden.add(b, tisch); sc.add(boden);
  // Werkstatt dahinter, unscharf
  const hinten = leinwand(1024, 512, x => {
    const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#0a0d10'); g.addColorStop(0.55, '#182026'); g.addColorStop(1, '#080a0c'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    x.filter = 'blur(9px)';
    for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#1c252b' : '#131a1f'; x.fillRect(i * 118, 60, 104, 380); }
    x.filter = 'blur(6px)'; x.fillStyle = '#0a0d0f'; for (let i = 0; i < 26; i++) { const px = 40 + (i * 157) % 960, py = 110 + ((i * 71) % 210); x.fillRect(px, py, 10 + (i * 13) % 46, 30 + (i * 29) % 70); }
    x.filter = 'blur(12px)'; x.fillStyle = '#4fd6c4'; x.fillRect(0, 52, 1024, 5); x.fillStyle = '#ffb45c'; for (const [px, py] of [[150, 140], [470, 118], [840, 150]]) { x.beginPath(); x.arc(px, py, 13, 0, 7); x.fill(); }
    x.filter = 'none';
  });
  const w = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: hinten, fog: false, toneMapped: true })); w.position.set(0, 0.62, -2.5); w.material.color.setScalar(2.1); wand = w; sc.add(w);
}

// ---------- Teile in Bewegung ----------
const WEG: Record<WbPlatzId, [number, number, number]> = { lauf: [-11, 0, 0], muendung: [-8, 0, 0], visier: [0, 7, 0], magazin: [1.5, -11, 0], unten: [0, -7, 0], seite: [0, 0, 7], schaft: [11, 0, 0] };
/** Steckplatz eines Knotens unter der Waffe */
function platzVon(n: string): WbPlatzId | null {
  if (/^(front|ring_front|rohr|laeufe)/.test(n)) return 'lauf'; if (/^(magazin|trommel)/.test(n)) return 'magazin'; if (/^(schaft|griff_kurz)/.test(n)) return 'schaft';
  if (!n.startsWith('an_')) return null; const t = n.slice(3);
  if (/^(feuerdaempfer|kompensator|muendungsbremse|schalldaempfer|brecherkrone|daempfer|verstaerker|fokus|streuer|schockgabel|trichter|schlitzbremse|zinkenkrone|bajonett)$/.test(t)) return 'muendung';
  if (/^(griff_|zweibein|granatwerfer|werfer|holzgriff)/.test(t)) return 'unten'; if (/^(laser|licht|laterne)$/.test(t)) return 'seite'; return 'visier';
}
interface Fahrt { o: THREE.Object3D; von: THREE.Vector3; nach: THREE.Vector3; t: number; dauer: number; warte: number; weg: boolean; ton: boolean }
let fahrten: Fahrt[] = [], stand: WbStand | null = null, wunsch: { s: WbStand; code: string; fest: boolean } | null = null, da = '', root: THREE.Object3D | null = null, scene: THREE.Object3D | null = null;
export const BILD = { laedt: false, code: '' };
/** Waffe zeigen; fest: gewählt (Teil rastet hörbar ein), sonst nur Vorschau beim Darüberfahren */
export function bildZeigen(s: WbStand, fest = false) { const code = s.waffe + codeVon(s); if (wunsch?.code === code && !fest) return; if (da === code && !wunsch) { if (fest) einrasten(); return; } wunsch = { s: kopie(s), code, fest }; }
const einrasten = () => { sfx('hw_mag_rein', 0.8, 0.95 + Math.random() * 0.1, () => gunPart('rifle', 'in', 0.5, () => snd(320, 0.05, 'square', 0.04, -120))); };
function tauschen() {
  if (!wunsch) return;
  const v = hwBauen(wbBau(wunsch.s)); BILD.laedt = !v; if (!v) return;
  const neu = v.scene, nr = neu.children[0], alt = root, a = stand, n = wunsch.s, anders = new Set<WbPlatzId>();
  messen(nr);      // vor dem Umhängen der alten Teile
  if (a && alt && a.waffe === n.waffe) for (const { id } of WB_PLAETZE) if (a.teile[id] !== n.teile[id]) anders.add(id);
  if (anders.has('lauf')) for (const p of ['muendung', 'seite'] as const) anders.add(p);
  for (const f of fahrten) if (f.weg) f.o.removeFromParent(); else f.o.position.copy(f.nach);
  fahrten = [];
  if (anders.size && alt) {
    for (const o of [...alt.children]) { const p = platzVon(o.name); if (!p || !anders.has(p)) continue; const w = WEG[p]; nr.add(o); fahrten.push({ o, von: o.position.clone(), nach: o.position.clone().add(new THREE.Vector3(...w)), t: 0, dauer: 0.13, warte: 0, weg: true, ton: false }); }
    let ton = wunsch.fest;
    for (const o of nr.children) { const p = platzVon(o.name); if (!p || !anders.has(p) || fahrten.some(f => f.o === o)) continue; const w = WEG[p], z = o.position.clone(); fahrten.push({ o, von: z.clone().add(new THREE.Vector3(...w)), nach: z, t: 0, dauer: 0.24, warte: 0.09, weg: false, ton }); ton = false; }
    if (!wunsch.fest) sfx('ui_hover', 0.2, 1, () => snd(880, 0.02, 'sine', 0.012, 60)); else if (ton) einrasten();
  }
  const frei = (K.zy === 0.32 && K.zh === 0.16) || a?.waffe !== n.waffe;
  neu.traverse((o: any) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  scene?.removeFromParent(); scene = neu; lage.add(neu); root = nr; stand = n; da = wunsch.code; BILD.code = da; wunsch = null; if (frei) ganz(); fahren(0);
}
function fahren(dt: number) {
  for (let i = fahrten.length - 1; i >= 0; i--) {
    const f = fahrten[i]; f.t += dt; const k = Math.min(1, Math.max(0, (f.t - f.warte) / f.dauer)), e = f.weg ? k * k : 1 - Math.pow(1 - k, 3);
    f.o.position.lerpVectors(f.von, f.nach, e); f.o.visible = f.weg || f.t >= f.warte;
    if (k >= 1) { if (f.weg) f.o.removeFromParent(); else if (f.ton) einrasten(); fahrten.splice(i, 1); }
  }
}

// ---------- Kamera ----------
const WEIT = 2.12;      // Abstand für die ganze Waffe
const K = { yaw: 0.32, hoch: 0.16, dist: WEIT, zy: 0.32, zh: 0.16, zd: WEIT, mitte: new THREE.Vector3(), zm: new THREE.Vector3(), ruhe: 0 };
const HEIM = new THREE.Vector3(0.0, -0.035, 0);
/** Hülle der ganzen Waffe und ihrer Steckplätze im Raum der Modelldatei (cm), gemessen beim Wechsel */
const MASS = { ganz: new THREE.Box3(), platz: {} as Partial<Record<WbPlatzId, THREE.Box3>> };
function messen(r: THREE.Object3D) {
  MASS.ganz.makeEmpty(); MASS.platz = {}; r.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(r.matrixWorld).invert(), m = new THREE.Matrix4(), b = new THREE.Box3();
  for (const c of r.children) {
    const p = platzVon(c.name);
    c.traverse(o => { const n = o as THREE.Mesh; if (!n.isMesh) return; if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); b.copy(n.geometry.boundingBox!).applyMatrix4(m.multiplyMatrices(inv, n.matrixWorld)); MASS.ganz.union(b); if (p) (MASS.platz[p] ||= new THREE.Box3()).union(b); });
  }
}
/** Ankerpunkt eines Steckplatzes im Raum der Modelldatei (cm: x nach hinten, y oben, z links) */
export function anker(s: WbStand, p: WbPlatzId): [number, number, number] {
  const W = WB[s.waffe], N = W.neu;
  if (N) {
    const b = MASS.platz[p], g = MASS.ganz, mitte = (k: number): [number, number, number] => [(b!.min.x + b!.max.x) / 2, b!.min.y + (b!.max.y - b!.min.y) * k, b!.max.z * 0.6];
    if (p === 'muendung') return [b ? b.min.x : W.teile.lauf[s.teile.lauf]?.xm ?? N.mx!, 0, 0.8];
    if (p === 'visier') return [N.optik![0], N.optik![1] + 2.4, 1];
    if (p === 'unten' || p === 'seite') { const o = W.teile[p][Math.max(0, s.teile[p])].bei3!; return [o[0], o[1] - (p === 'unten' ? 1.5 : 0.5), Math.max(0.8, o[2] + 1)]; }
    return b ? mitte(p === 'magazin' ? 0.2 : 0.6) : [(g.min.x + g.max.x) / 2, 0, 1];
  }
  const l = W.teile.lauf[s.teile.lauf], x0 = l.x0!, xm = l.xm!;
  return p === 'lauf' ? [(x0 - 10.7) / 2, 0.6, 2.6] : p === 'muendung' ? [xm - (s.teile.muendung >= 0 ? W.teile.muendung[s.teile.muendung].lang! * 50 : 0), 0, 0.8] : p === 'visier' ? [-0.5, 5.4, 1] : p === 'magazin' ? [-3.4, -12, 1.2] : p === 'unten' ? [Math.max((x0 - 10.7) / 2, -25), -4.6, 0.6] : p === 'seite' ? [x0 + 3.2, -0.1, 4] : [27, -1.6, 2];
}
const _v = new THREE.Vector3();
/** Anker auf dem Schirm (Bildpunkte); null: verdeckt oder nicht da */
export function ankerSchirm(s: WbStand, p: WbPlatzId): { x: number; y: number } | null {
  if (!root) return null;
  _v.set(...anker(s, p)); root.localToWorld(_v); _v.project(cam);
  return Math.abs(_v.x) > 1.1 || Math.abs(_v.y) > 1.1 ? null : { x: (_v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - _v.y * 0.5) * innerHeight };
}
export function bildDrehen(dx: number, dy: number) { K.zy = K.zy - dx * 0.0075; K.zh = Math.max(-0.5, Math.min(1.25, K.zh + dy * 0.0055)); K.ruhe = 0; }
export function bildZoom(d: number) { K.zd = Math.max(0.55, Math.min(3, K.zd * Math.exp(d * 0.0011))); }
/** Punkt der Modelldatei (cm) → Raum des Halters */
function inHalter(v: THREE.Vector3) { if (!root) return v; halter.updateWorldMatrix(true, false); root.updateWorldMatrix(true, false); root.localToWorld(v); return halter.worldToLocal(v); }
/** ganze Waffe ins Bild: Mitte und Abstand nach ihrer Länge */
function ganz() {
  K.zm.copy(HEIM); K.zd = WEIT; const s = wunsch?.s || stand; if (!s) return;
  if (WB[s.waffe].neu) { if (MASS.ganz.isEmpty()) return; const g = MASS.ganz; K.zd = Math.max(0.8, WEIT * Math.max((g.max.x - g.min.x) / 88, (g.max.y - g.min.y) / 44)); g.getCenter(K.zm); K.zm.z = 0; inHalter(K.zm); return; }      // hohe Waffen (Pistolen) brauchen Platz nach oben
  const W = WB[s.waffe], v = W.teile.lauf[s.teile.lauf].xm! - (s.teile.muendung >= 0 ? W.teile.muendung[s.teile.muendung].lang! * 100 : 0), h = 32;
  K.zd = WEIT * Math.max(0.92, (h - v) / 88); K.zm.x = (h + v) / 200;
}
/** Blick auf einen Steckplatz, null: ganze Waffe */
export function bildFokus(p: WbPlatzId | null) {
  if (!p || !stand || !root) { ganz(); if (!p) { K.zy = 0.32; K.zh = 0.16; } return; }
  root.updateWorldMatrix(true, false); K.zm.set(...anker(stand, p)); root.localToWorld(K.zm); halter.worldToLocal(K.zm); K.zm.multiplyScalar(0.82);
  K.zd = WB[stand.waffe].neu ? Math.max(0.8, Math.min(1.3, (MASS.ganz.max.x - MASS.ganz.min.x) / 62)) : 1.3; K.zy = { lauf: 0.5, muendung: 0.75, visier: 0.55, magazin: 0.25, unten: 0.45, seite: 0.6, schaft: -0.42 }[p]; K.zh = { lauf: 0.2, muendung: 0.16, visier: 0.3, magazin: 0.02, unten: -0.12, seite: 0.18, schaft: 0.2 }[p];
}
/** freier Bereich links und rechts der Tafeln: Die Waffe steht in dessen Mitte */
export const RAUM = { links: 0, rechts: 0 };
let alleBilder: { key: string; bau: () => THREE.Object3D | null; dreh: number }[] = [], zeit = 0;
function bild(dt: number) {
  dt = Math.min(dt, 0.05); zeit += dt; tauschen(); fahren(dt);
  if (alleBilder.length && !fahrten.length) { const a = alleBilder[0], o = a.bau(); if (o) { alleBilder.shift(); (window as any).TEXDATA ||= {}; const u = freiBild(o, a.dreh); if (u) { (window as any).TEXDATA[a.key] = u; bildDa(a.key); } } }
  const f = 1 - Math.exp(-dt * 9), g = 1 - Math.exp(-dt * 5.5);
  K.yaw += (K.zy - K.yaw) * f; K.hoch += (K.zh - K.hoch) * f; K.dist += (K.zd - K.dist) * g; K.mitte.lerp(K.zm, g);
  // Die Waffe dreht sich, der Raum bleibt stehen
  halter.rotation.set(0, K.yaw - 0.32 + Math.sin(zeit * 0.35) * 0.012, 0); halter.position.y = Math.sin(zeit * 0.6) * 0.0025;
  cam.aspect = view.W / view.H; const eng = Math.max(1, (view.W - RAUM.links - RAUM.rechts) / view.H < 1.15 ? 1.15 / Math.max(0.6, (view.W - RAUM.links - RAUM.rechts) / view.H) : 1);
  _v.copy(K.mitte).applyQuaternion(halter.quaternion); const d = K.dist * eng;
  cam.position.set(_v.x, _v.y + Math.sin(K.hoch) * d, _v.z + Math.cos(K.hoch) * d); cam.lookAt(_v);
  const vs = (RAUM.rechts - RAUM.links) / 2; (sc.fog as THREE.Fog).near = Math.max(2.6, d + 0.5); (sc.fog as THREE.Fog).far = (sc.fog as THREE.Fog).near + 3.9;      // lange Waffen stehen weiter weg und sollen nicht im Dunst liegen
  cam.setViewOffset(view.W, view.H, vs, 0, view.W, view.H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (boden) boden.visible = cam.position.y > -0.2; if (wand) wand.position.x = _v.x * 0.6;
  renderSzene(sc, cam); nachBild();
}
let nachBild = () => {}, bildDa = (_k: string) => {};

// ---------- Freigestellte Bilder: Teile für die Karten, fertige Waffen für Rucksack und Laden ----------
const kl = new THREE.Scene(), kc = new THREE.PerspectiveCamera(20, 1, 0.01, 20), kh = new THREE.Group(); kl.add(kh);
let klDa = false; const BG = 192;
/** Modell auf Schwarz und auf Weiß zeichnen; aus dem Unterschied folgt die Deckung */
function freiBild(o: THREE.Object3D, dreh: number, gr = BG): string {
  if (!klDa) { klDa = true; kl.environment = sc.environment; kl.environmentIntensity = 0.85; const a = new THREE.DirectionalLight(0xfff2e2, 2.6); a.position.set(-1, 2.2, 2); const b = new THREE.DirectionalLight(0xbfe4ff, 1.3); b.position.set(2, 0.6, -1.5); kl.add(a, b); }
  const halt = new THREE.Group(); halt.quaternion.copy(lage.quaternion); halt.add(o); kh.add(halt); kh.rotation.set(0.12, dreh, 0); kh.position.set(0, 0, 0); kh.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(halt), m = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), r = Math.max(s.x, s.y, 0.02) * 0.53;
  kc.position.set(m.x, m.y, m.z + r / Math.tan(10 * Math.PI / 180) + s.z / 2); kc.lookAt(m); kc.updateProjectionMatrix();
  const W = gl.width, H = gl.height, k = Math.min(W, H, gr * 3), c = document.createElement('canvas'); c.width = c.height = gr; const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high';
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), pr = renderer.getPixelRatio(), auf: ImageData[] = [];
  renderer.setRenderTarget(null); renderer.setViewport(0, 0, k / pr, k / pr); renderer.setScissor(0, 0, k / pr, k / pr); renderer.setScissorTest(true);
  for (const f of [0x000000, 0xffffff]) { renderer.setClearColor(f, 1); renderer.clear(); renderer.render(kl, kc); x.clearRect(0, 0, gr, gr); x.drawImage(gl, 0, H - k, k, k, 0, 0, gr, gr); auf.push(x.getImageData(0, 0, gr, gr)); }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, view.W, view.H); renderer.setClearColor(cc, ca); halt.removeFromParent();
  const [a, b] = auf, d = a.data, e = b.data; let voll = 0;
  for (let i = 0; i < d.length; i += 4) { const al = 255 - Math.max(0, Math.min(255, ((e[i] - d[i]) + (e[i + 1] - d[i + 1]) + (e[i + 2] - d[i + 2])) / 3)); if (al > 6) { voll++; for (let j = 0; j < 3; j++) d[i + j] = Math.min(255, d[i + j] * 255 / al); } d[i + 3] = al; }
  if (!voll) return ''; x.putImageData(a, 0, 0); return c.toDataURL('image/webp', 0.86);
}
/** ein Teil allein, aus dem Modell der Waffe; null, solange etwas lädt */
function teilAllein(waffe: string, p: WbPlatzId, i: number): THREE.Object3D | null {
  const s = werkStand(waffe); if (!WB[waffe].neu) s.farbe = 3; s.teile[p] = i; if (p === 'unten' && s.teile.lauf >= 0) s.teile.lauf = 0;
  const v = hwBauen(wbBau(s)); if (!v) return null;
  const r = v.scene.children[0]; for (const o of [...r.children]) if (platzVon(o.name) !== p || (p === 'lauf' && o.name.startsWith('an_')) || o.name === 'an_visier_v') o.removeFromParent();      // Klappvisier: nur die Kimme, sonst wird das Bild winzig
  return v.scene;
}
/** Waffenteil (wt_…) für die Ansicht im Laden (teilPreview.ts) */
export function teilModell(id: string): THREE.Object3D | null { const I = WT_INFO[id]; if (!I) return null; const w = Object.keys(I.waffen)[0]; return teilAllein(w, I.platz, I.waffen[w]); }
/** Bild eines Teils zeichnen (Laden, scripts); '' solange etwas lädt */
export function teilBild(id: string, gr = BG): string { aufbau(); const o = teilModell(id); return o ? freiBild(o, WT_INFO[id].platz === 'schaft' ? -0.35 : 0.5, gr) : ''; }
/** Bilder aller Teile dieser Waffe nach und nach zeichnen (je Bild eins) */
export function teileBilder(waffe: string) {
  const T = (window as any).TEXDATA || {}, W = WB[waffe], l: typeof alleBilder = [];
  for (const { id: p } of WB_PLAETZE) W.teile[p].forEach((t, i) => {
    if (T['wt_' + t.id]) return;
    l.push({ key: 'wt_' + t.id, dreh: p === 'schaft' ? -0.35 : 0.5, bau: () => teilAllein(waffe, p, i) });
  });
  alleBilder = l;
}
/** freigestelltes Bild der ganzen Waffe (Rucksack, Laden, Spind); null, solange etwas lädt */
export function waffenBild(s: WbStand): string | null { const v = hwBauen(wbBau(s)); return v ? freiBild(v.scene, 0.32, 256) : null; }

export function bildAn(nach: () => void, da2: (k: string) => void) { aufbau(); nachBild = nach; bildDa = da2; K.zm.copy(HEIM); K.mitte.copy(HEIM); K.yaw = 1.15; K.dist = 3; K.zy = 0.32; K.zh = 0.16; K.zd = WEIT; BUEHNE.fn = bild; }
export function bildAus() { BUEHNE.fn = null; nachBild = () => {}; scene?.removeFromParent(); scene = root = null; stand = null; wunsch = null; da = ''; BILD.code = ''; fahrten = []; alleBilder = []; }
/** nur für Prüfskripte */
export const PRUEF = { sc, cam, K, wurzel: () => root, sofort: () => { bild(0.001); for (const f of fahrten) f.t = 9; bild(0.001); } };
