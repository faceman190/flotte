import * as THREE from 'three';
import type { Haltung } from './haltung';
import { PLATZ } from './kasinoAkte';

// =====================================================================================
// Gegenstände in den Händen der Mannschaft (docs/kasino.md): Karten, Marken, Gläser, Mixbecher, Tücher, Schachtel.
// Die Bewegungen (kasinoAkte.ts) rufen sie über Ereignisse: '+karte:r' in die rechte Hand, '-karte:r' weg, 'wurf:2' Karte an Platz 2 …
// Alles liegt im Raum der Figur (halter: +x ihre linke Seite, +z nach vorn) oder hängt an ihrem Handknochen. Die Karten sind Schau:
// Was wirklich gespielt wird, entscheidet der Server und zeigt das Terminal.
// =====================================================================================

type S = 'l' | 'r';
const rnd = (a: number, b: number) => a + Math.random() * (b - a), klemm = (x: number) => Math.min(1, Math.max(0, x)), weich = (x: number) => { x = klemm(x); return x * x * (3 - 2 * x); };

// ---------- Bilder und Formen (einmal für alle) ----------
interface Lager { karte: THREE.BufferGeometry[]; stapel: THREE.BufferGeometry; haelfte: THREE.BufferGeometry; marke: THREE.BufferGeometry; turm: THREE.BufferGeometry; gross: THREE.BufferGeometry; glas: THREE.BufferGeometry; saft: THREE.BufferGeometry; tuch: THREE.BufferGeometry; lappen: THREE.BufferGeometry; becher: THREE.BufferGeometry; karaffe: THREE.BufferGeometry; karaffeSaft: THREE.BufferGeometry; schachtel: THREE.BufferGeometry; band: THREE.BufferGeometry; strahl: THREE.BufferGeometry; halm: THREE.BufferGeometry; scheibe: THREE.BufferGeometry;
  mKarte: THREE.Material; mMarke: THREE.Material; mGlas: THREE.Material; mSaft: THREE.MeshStandardMaterial[]; mTuch: THREE.Material; mLappen: THREE.Material; mStahl: THREE.Material; mSchwarz: THREE.Material; mGold: THREE.Material }
let L: Lager | null = null;
const SAFT = ['#d9822b', '#b8324a', '#6fa84a', '#e0b94a'];
function kartenbild() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!, W = 256, H = 341, W0 = ['', 'A♠', 'K♥', '9♣', '7♦', 'D♠', '10♥', 'B♣', '4♦', '8♠', '2♥', '6♣'];
  for (let i = 0; i < 12; i++) {
    const x = (i % 4) * W, y = Math.floor(i / 4) * H; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.fillStyle = '#f3efe6'; g.fillRect(0, 0, W, H);
    if (!i) {      // Rückseite: dunkles Petrol, feines Rautengitter, Rahmen in Champagner
      g.fillStyle = '#12343a'; g.fillRect(14, 14, W - 28, H - 28); g.strokeStyle = 'rgba(214,180,120,.5)'; g.lineWidth = 2; g.beginPath(); for (let k = -H; k < W + H; k += 22) { g.moveTo(k, 14); g.lineTo(k + H, H - 14); g.moveTo(k, H - 14); g.lineTo(k + H, 14); } g.save(); g.rect(24, 24, W - 48, H - 48); g.clip(); g.stroke(); g.restore();
      g.strokeStyle = '#d6b478'; g.lineWidth = 4; g.strokeRect(24, 24, W - 48, H - 48); g.fillStyle = '#12343a'; g.beginPath(); g.arc(W / 2, H / 2, 46, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#d6b478'; g.font = '600 52px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', W / 2, H / 2 + 3);
    } else {
      const t = W0[i], f = t.slice(-1), z = t.slice(0, -1); g.fillStyle = '♥♦'.includes(f) ? '#b3232f' : '#1b1d22'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const ecke = () => { g.font = '700 62px "Barlow Condensed",sans-serif'; g.fillText(z, 40, 46); g.font = '46px serif'; g.fillText(f, 40, 96); }; ecke(); g.save(); g.translate(W, H); g.rotate(Math.PI); ecke(); g.restore(); g.font = '150px serif'; g.fillText(f, W / 2, H / 2 + 6);
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const zelle = (i: number) => [(i % 4) / 4, 1 - (Math.floor(i / 4) + 1) * 341 / 1024, 0.25, 341 / 1024];
// Karte oder Stapel: oben die Rückseite, unten das Bild, Kanten hell
function kartenform(h: number, bild: number) {
  const g = new THREE.BoxGeometry(0.0635, h, 0.0889), uv = g.attributes.uv as THREE.BufferAttribute;      // Seiten: +x −x +y −y +z −z, je vier Ecken
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (f === 2 || f === 3) { const [a, b, w, hh] = zelle(f === 2 ? 0 : bild); uv.setXY(i, a + uv.getX(i) * w, b + uv.getY(i) * hh); } else uv.setXY(i, 0.27, 0.995); }
  return g;
}
function markenbild() {      // oben links die Fläche, rechts die Kante mit acht Lagen
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#6d1f33'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillStyle = '#eadcc0'; g.beginPath(); g.arc(0, 0, 126, -0.13, 0.13); g.arc(0, 0, 96, 0.13, -0.13, true); g.fill(); g.restore(); }
  g.strokeStyle = '#d6b478'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 86, 0, 7); g.stroke(); g.fillStyle = '#4d1424'; g.beginPath(); g.arc(0, 0, 78, 0, 7); g.fill(); g.fillStyle = '#e7cb92'; g.font = '700 104px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', 0, 6); g.setTransform(1, 0, 0, 1, 0, 0);
  for (let l = 0; l < 8; l++) { const y = l * 32, v = (l * 37) % 32; g.fillStyle = '#6d1f33'; g.fillRect(256, y, 256, 32); g.fillStyle = '#eadcc0'; for (let i = 0; i < 9; i++) g.fillRect(256 + ((i * 32 + v) % 256), y, 11, 32); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(256, y, 256, 3); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(256, y + 4, 256, 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function markenform(r: number, n: number) {
  const h = 0.0034 * n, g = new THREE.CylinderGeometry(r, r, h, 28, 1), uv = g.attributes.uv as THREE.BufferAttribute, no = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) if (Math.abs(no.getY(i)) > 0.5) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i)); else uv.setXY(i, 0.5 + uv.getX(i) * 0.5, uv.getY(i) * n / 8);
  g.translate(0, h / 2, 0); return g;
}
const dreh = (p: [number, number][], seg = 28) => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(a[0], a[1])), seg);
function stoff(b: number, t: number, hoch: number, n = 14) {      // zerknülltes Tuch
  const g = new THREE.PlaneGeometry(b, t, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / b, z = p.getZ(i) / t, r = Math.hypot(x, z) * 2, eck = 1 / Math.max(1, r * 0.92); p.setXYZ(i, p.getX(i) * eck * (1 - 0.1 * Math.sin(z * 13)), hoch * (0.75 - r * r * 0.75 + 0.22 * Math.sin(x * 15 + z * 5) + 0.16 * Math.sin(z * 17 - x * 7)), p.getZ(i) * eck * (1 - 0.1 * Math.sin(x * 12 + 1))); }
  g.computeVertexNormals(); return g;
}
function lager(): Lager {
  if (L) return L;
  const kb = kartenbild(), mb = markenbild(), M = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  L = {
    karte: Array.from({ length: 12 }, (_, i) => kartenform(0.0007, i || 1)), stapel: kartenform(0.0155, 1), haelfte: kartenform(0.0078, 2), marke: markenform(0.0198, 1), turm: markenform(0.0198, 7), gross: markenform(0.034, 1),
    glas: dreh([[0, 0.002], [0.029, 0.002], [0.031, 0.006], [0.0355, 0.108], [0.0345, 0.1095], [0.033, 0.108], [0.0285, 0.014], [0, 0.012]]), saft: dreh([[0, 0], [0.0282, 0], [0.0318, 0.074], [0, 0.074]]),
    tuch: stoff(0.12, 0.13, 0.026, 18), lappen: stoff(0.2, 0.17, 0.016), becher: dreh([[0, 0], [0.034, 0], [0.036, 0.004], [0.044, 0.125], [0.0445, 0.132], [0.044, 0.135], [0.036, 0.168], [0.024, 0.182], [0.0235, 0.205], [0.021, 0.212], [0, 0.213]]),
    karaffe: dreh([[0, 0.002], [0.04, 0.002], [0.044, 0.01], [0.044, 0.13], [0.036, 0.165], [0.021, 0.19], [0.019, 0.235], [0.0235, 0.25], [0.021, 0.25], [0.0165, 0.235], [0.0185, 0.19], [0.0335, 0.163], [0.0415, 0.13], [0.0415, 0.014], [0, 0.012]]), karaffeSaft: dreh([[0, 0.014], [0.041, 0.014], [0.041, 0.112], [0, 0.112]]),
    schachtel: new THREE.BoxGeometry(0.2, 0.085, 0.15), band: new THREE.BoxGeometry(0.2035, 0.0885, 0.022), strahl: new THREE.CylinderGeometry(0.0032, 0.0022, 1, 8), halm: new THREE.CylinderGeometry(0.0025, 0.0025, 0.15, 8), scheibe: new THREE.CylinderGeometry(0.02, 0.02, 0.004, 20),
    mKarte: M({ map: kb, roughness: 0.42 }), mMarke: M({ map: mb, roughness: 0.36 }), mGlas: new THREE.MeshPhysicalMaterial({ color: '#dff0f2', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }),
    mSaft: SAFT.map(c => M({ color: c, roughness: 0.15, emissive: c, emissiveIntensity: 0.12, transparent: true, opacity: 0.9 })), mTuch: M({ color: '#d9d6cd', roughness: 0.95, side: THREE.DoubleSide }), mLappen: M({ color: '#2f4d52', roughness: 0.95, side: THREE.DoubleSide }), mStahl: M({ color: '#c9ccd0', roughness: 0.2, metalness: 1 }), mSchwarz: M({ color: '#141519', roughness: 0.38 }), mGold: M({ color: '#d2ac6c', roughness: 0.28, metalness: 1 }),
  };
  return L;
}
const netz = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = false; return o; };
// volles Glas; userData.saft ist der Inhalt (scale.y = Füllstand)
function volles(nr: number, voll = 1) {
  const l = lager(), g = new THREE.Group(), s = netz(l.saft, l.mSaft[nr % 4]); s.position.y = 0.014; s.scale.y = Math.max(0.01, voll); g.add(s, netz(l.glas, l.mGlas));
  const h = netz(l.halm, l.mStahl); h.position.set(0.008, 0.085, 0.004); h.rotation.z = -0.16; const z = netz(l.scheibe, l.mSaft[(nr + 1) % 4]); z.position.set(-0.033, 0.106, 0); z.rotation.x = Math.PI / 2; h.visible = z.visible = voll >= 1; g.add(h, z); g.userData = { saft: s, deko: [h, z] }; return g;
}

interface Liegt { o: THREE.Object3D; t: number; bis: number; art: string; von?: THREE.Vector3; nach?: THREE.Vector3; d?: number; dy?: number; r0?: number; r1?: number; flip?: number }
const hoehe = (tab: string) => PLATZ[/^ka_[tr]\d/.test(tab) ? 'tisch' : tab === 'barmann' ? 'bar' : tab === 'ka_preise' ? 'preise' : 'kasse'].H;

export class Dinge {
  private hand = {} as Record<S, THREE.Group>; private inHand = new Map<string, { o: THREE.Object3D; auf: boolean }>();
  private liegt: Liegt[] = []; private H: number; private saftNr = Math.floor(Math.random() * 4);
  private fach: THREE.InstancedMesh | null = null; private fachT = -1; private fachZu = false;
  private giess: { o: THREE.Mesh; aus: string; t: number } | null = null; private glasTisch: THREE.Group | null = null;
  private stapelTisch: THREE.Object3D | null = null; private schubT = -1; private zaehl: THREE.Mesh[] = []; private schachtel: THREE.Group | null = null; private blaettern = 0; private rolleT = 0; private wurfN: Record<string, number> = {};
  onTon: ((art: string) => void) | null = null;
  constructor(private halter: THREE.Object3D, private h: Haltung, tab: string) {
    this.H = hoehe(tab);
    for (const s of ['l', 'r'] as S[]) { const g = new THREE.Group(); g.quaternion.copy(h.rahmen(s)); h.knochen('hand_' + s).add(g); this.hand[s] = g; }
  }
  // Ort an der Hand: F entlang der Finger, N aus der Handfläche heraus, U zur Daumenseite
  private setze(s: S, o: THREE.Object3D, F: number, N: number, U: number) { o.position.set(s === 'r' ? -F : F, U, N); this.hand[s].add(o); }
  private nimm(was: string, s: S) {
    const k = was + ':' + s; if (this.inHand.has(k)) return; const l = lager(); let o: THREE.Object3D, auf = false;
    const flach = (oben: number) => { o.rotation.set(oben * Math.PI / 2, 0, 0); };      // y des Gegenstands → ±N, z → ∓U; danach auf die Fingerrichtung drehen
    switch (was) {
      case 'karte': o = netz(l.karte[1 + Math.floor(Math.random() * 11)], l.mKarte); flach(-1); o.rotateY(Math.PI / 2); this.setze(s, o, 0.158, 0.034, 0.004); break;
      case 'stapel': o = netz(l.stapel, l.mKarte); flach(1); o.rotateY(Math.PI / 2); this.setze(s, o, 0.095, 0.036, 0.004); break;
      case 'haelfte': case 'buendel': o = netz(l.haelfte, l.mKarte); flach(-1); o.rotateY(Math.PI / 2); this.setze(s, o, 0.13, 0.042, 0); break;
      case 'turm': o = netz(l.turm, l.mMarke); this.setze(s, o, 0.128, 0.046, 0); auf = true; break;
      case 'rolle': o = netz(l.marke, l.mMarke); this.setze(s, o, 0.13, 0.044, 0); auf = true; this.rolleT = 0; break;
      case 'gross': o = netz(l.gross, l.mMarke); flach(1); this.setze(s, o, 0.15, 0.032, 0); break;
      case 'glas': o = netz(l.glas, l.mGlas); this.setze(s, o, 0.088, 0.052, -0.05); break;
      case 'voll': o = volles(this.saftNr); this.setze(s, o, 0.088, 0.052, -0.05); break;
      case 'mixer': o = netz(l.becher, l.mStahl); this.setze(s, o, 0.088, 0.058, -0.08); break;
      case 'karaffe': { const g = new THREE.Group(); g.add(netz(l.karaffeSaft, l.mSaft[this.saftNr]), netz(l.karaffe, l.mGlas)); o = g; this.setze(s, o, 0.088, 0.058, -0.075); break; }
      case 'tuch': o = netz(l.tuch, l.mTuch); flach(-1); this.setze(s, o, 0.1, 0.03, -0.01); break;
      case 'lappen': o = netz(l.lappen, l.mLappen); flach(-1); this.setze(s, o, 0.1, 0.038, 0); break;
      default: return;
    }
    this.inHand.set(k, { o, auf });
  }
  private weg(was: string, s: string) { const k = was + ':' + s, e = this.inHand.get(k); if (e) { e.o.removeFromParent(); this.inHand.delete(k); } }
  /** alles aus den Händen (eine andere Bewegung hat begonnen) */
  leer() { for (const e of this.inHand.values()) e.o.removeFromParent(); this.inHand.clear(); this.giessEnde(); if (this.schachtel) { this.schachtel.removeFromParent(); this.schachtel = null; } if (this.fach) { this.fachZu = true; } this.zaehlen(-1); if (this.glasTisch) { this.glasTisch.removeFromParent(); this.glasTisch = null; } }
  private leg(o: THREE.Object3D, bis: number, art: string, x: Partial<Liegt> = {}) { this.halter.add(o); this.liegt.push({ o, t: 0, bis, art, ...x }); }
  private giessEnde() { if (this.giess) { this.giess.o.removeFromParent(); this.giess = null; } }
  private ortVon(o: THREE.Object3D, p = new THREE.Vector3()) { o.updateWorldMatrix(true, false); return this.halter.worldToLocal(o.localToWorld(p)); }
  private zaehlen(n: number) {
    if (n < 0) { for (const m of this.zaehl) m.removeFromParent(); this.zaehl = []; return; }
    const l = lager(); if (!this.zaehl.length) for (let i = 0; i < 14; i++) { const m = netz(l.marke, l.mMarke); m.rotation.y = i * 1.3; this.halter.add(m); this.zaehl.push(m); }
    const E = PLATZ.kasse.E; this.zaehl.forEach((m, i) => { if (i >= 14 - n) m.position.set(0.045, this.H + (13 - i) * 0.0036, E + 0.205); else m.position.set(-0.095, this.H + i * 0.0036, E + 0.205); });
  }
  ereignis(e: string) {
    const l = lager(), [was, a] = e.split(':');
    if (was === 'ton') { this.onTon?.(a); return; }
    if (e[0] === '+' || e[0] === '-') {
      const n = was.slice(1), an = e[0] === '+';
      if (a === 'l' || a === 'r') { if (an) this.nimm(n, a); else this.weg(n, a); }
      else if (n === 'stapel') { if (an && !this.stapelTisch) { this.schubT = -1; this.stapelTisch = netz(l.stapel, l.mKarte); this.stapelTisch.position.set(0, this.H + 0.008, 0.56); this.stapelTisch.rotation.y = Math.PI / 2; this.halter.add(this.stapelTisch); } else if (!an && this.stapelTisch) { this.stapelTisch.removeFromParent(); this.stapelTisch = null; } }
      else if (n === 'glas') { if (an && !this.glasTisch) { this.saftNr = Math.floor(Math.random() * 4); const g = volles(this.saftNr, 0.01); g.position.set(0.112, this.H, PLATZ.bar.E + 0.195); this.halter.add(g); this.glasTisch = g; } else if (!an && this.glasTisch) { this.glasTisch.removeFromParent(); this.glasTisch = null; } }
      else if (n === 'schachtel') { if (an) { const g = new THREE.Group(); g.add(netz(l.schachtel, l.mSchwarz), netz(l.band, l.mGold)); this.halter.add(g); this.schachtel = g; } else { this.schachtel?.removeFromParent(); this.schachtel = null; } }
      return;
    }
    if (was === 'wurf') {
      const e2 = this.inHand.get('karte:r'), z = +a, n = (this.wurfN[a] = (this.wurfN[a] || 0) + 1) - 1, o = netz(e2 ? (e2.o as THREE.Mesh).geometry : l.karte[1], l.mKarte), X = [-0.62, -0.24, 0.24, 0.62], von = e2 ? this.ortVon(e2.o) : new THREE.Vector3(0, this.H + 0.1, 0.6); this.weg('karte', 'r');
      const nach = z < 0 ? new THREE.Vector3(-0.045 + n * 0.075, this.H + 0.001 + n * 0.0008, 0.62) : new THREE.Vector3((X[z] ?? 0) + n * 0.022, this.H + 0.001 + n * 0.0009, (z === 0 || z === 3 ? 0.86 : 0.98) + n * 0.02);
      this.leg(o, 26, z < 0 ? 'eigen' : 'karte', { von, nach, d: z < 0 ? 0.16 : 0.3, dy: z < 0 ? 0.01 : 0.03, r0: rnd(-1, 1), r1: z < 0 ? 0 : -(X[z] ?? 0) * 0.55, flip: z >= 0 || n > 0 ? 1 : 0 });
    } else if (was === 'raeum') { this.wurfN = {}; for (const k of this.liegt) if (k.art === 'karte' || k.art === 'eigen') k.bis = Math.min(k.bis, k.t); }
    else if (was === 'schub') this.schubT = 0;
    else if (was === 'offen') { const k = this.liegt.find(x => x.art === 'eigen' && !x.flip); if (k) { k.flip = 1; k.von = k.o.position.clone(); k.t = 0; k.d = 0.2; k.dy = 0.03; k.r0 = k.r1; } }
    else if (was === 'wisch') { this.wurfN = {}; for (const k of this.liegt) if (k.art === 'karte' || k.art === 'eigen') { k.von = k.o.position.clone(); k.nach = new THREE.Vector3(-0.42, this.H + 0.004, 0.55); k.t = 0; k.d = 0.3; k.dy = 0.004; k.bis = 0.3; k.r0 = k.o.rotation.y; } }
    else if (was === 'schieb' || was === 'ablegen') { for (const s of ['r', 'l'] as S[]) { const t = this.inHand.get('turm:' + s); if (!t) continue; const p = this.ortVon(t.o); p.y = this.H; const o = netz(l.turm, l.mMarke); o.position.copy(p); this.leg(o, was === 'schieb' ? 9 : 5, 'turm'); this.weg('turm', s); } }
    else if (was === 'servieren') { const v = this.inHand.get('voll:l'); if (v) { const p = this.ortVon(v.o); p.y = this.H; const o = volles(this.saftNr); o.position.copy(p); this.weg('voll', 'l'); for (const k of this.liegt) if (k.art === 'drink') k.bis = Math.min(k.bis, k.t + 0.3); this.leg(o, 60, 'drink'); } }
    else if (was === 'giessen') { this.giessEnde(); if (a === 'an') { const o = netz(l.strahl, l.mSaft[this.saftNr]); this.halter.add(o); this.giess = { o, aus: this.inHand.has('mixer:r') ? 'mixer:r' : 'karaffe:r', t: 0 }; } else if (this.glasTisch) for (const d of this.glasTisch.userData.deko) d.visible = true; }
    else if (was === 'zaehl') this.zaehlen(+a);
    else if (was === 'blaettern') this.blaettern = 0.55;
    else if (was === 'faecher') { if (a === 'auf') { if (!this.fach) { this.fach = new THREE.InstancedMesh(kartenform(0.0007, 1), l.mKarte, 30); this.fach.frustumCulled = false; this.halter.add(this.fach); } this.fachT = 0; this.fachZu = false; } else { this.fachT = 0; this.fachZu = true; } }
  }
  update(dt: number) {
    const Q = new THREE.Quaternion(), W = new THREE.Quaternion();
    for (const [k, e] of this.inHand) {
      if (e.auf) { this.halter.getWorldQuaternion(W); e.o.parent!.getWorldQuaternion(Q); e.o.quaternion.copy(Q.invert().multiply(W)); }
      if (k === 'rolle:r' && this.h.laeuft?.n === 't_marke') {      // Marke wandert über die Fingerrücken und wieder zurück
        this.rolleT += dt; const u = (this.rolleT * 0.7) % 2, x = u < 1 ? u : 2 - u, y = Math.min(2.999, x * 3), i = Math.floor(y), f = y - i, F = ['index', 'middle', 'ring', 'pinky'], mitte = (n: string, o: THREE.Vector3) => { this.h.knochen(n + '_01_r').getWorldPosition(o); return o.lerp(this.h.knochen(n + '_02_r').getWorldPosition(new THREE.Vector3()), 0.55); };
        const p = mitte(F[i], new THREE.Vector3()).lerp(mitte(F[i + 1], new THREE.Vector3()), f); this.hand.r.worldToLocal(p); e.o.position.set(p.x, p.y, p.z - 0.013 - Math.sin(f * Math.PI) * 0.012); e.o.rotation.set(Math.PI / 2 + y * Math.PI, 0, 0);
      }
    }
    for (let i = this.liegt.length - 1; i >= 0; i--) {
      const k = this.liegt[i]; k.t += dt;
      if (k.nach && k.von && k.d) { const u = klemm(k.t / k.d), v = 1 - (1 - u) * (1 - u); k.o.position.lerpVectors(k.von, k.nach, v); k.o.position.y += Math.sin(u * Math.PI) * (k.dy || 0); k.o.rotation.set(0, (k.r0 || 0) + ((k.r1 || 0) - (k.r0 || 0)) * v, 0); if (k.flip) k.o.rotateZ(Math.PI * weich(k.art === 'eigen' ? u : u * 1.4)); }
      if (k.t > k.bis) { const s = 1 - (k.t - k.bis) / 0.25; if (s <= 0) { k.o.removeFromParent(); this.liegt.splice(i, 1); if (!this.liegt.some(x => x.art === 'karte')) this.wurfN = {}; } else k.o.scale.setScalar(s); }
    }
    if (this.giess && this.glasTisch) {
      const g = this.giess, v = this.inHand.get(g.aus); g.t += dt;
      if (v) { const oben = this.ortVon(v.o, new THREE.Vector3(0, g.aus[0] === 'm' ? 0.212 : 0.25, 0)), x = this.glasTisch.position, unten = new THREE.Vector3(x.x, this.H + 0.02 + 0.06 * klemm(g.t / 1.1), x.z), d = unten.clone().sub(oben), len = d.length(); g.o.visible = len < 0.4; g.o.position.copy(oben).addScaledVector(d, 0.5); g.o.scale.set(1, len, 1); g.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.divideScalar(len)); }
      this.glasTisch.userData.saft.scale.y = Math.max(0.01, klemm(g.t / 1.15));
    }
    if (this.schachtel) { const a = this.ortVon(this.hand.r), b = this.ortVon(this.hand.l); this.schachtel.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.005, (a.z + b.z) / 2 + 0.1); }
    if (this.schubT >= 0 && this.stapelTisch) { this.schubT += dt; const u = weich(this.schubT / 0.38); this.stapelTisch.position.x = 0.27 * u; this.stapelTisch.rotation.y = Math.PI / 2 * (1 - u) - 0.37 * u; if (u >= 1) this.schubT = -1; }
    if (this.blaettern > 0) this.blaettern -= dt;
    for (const s of ['l', 'r'] as S[]) { const k = this.inHand.get('haelfte:' + s); if (k) k.o.scale.y = this.blaettern > 0 ? 1 - 0.75 * (1 - this.blaettern / 0.55) : k.o.scale.y; }
    if (this.fach && this.fachT >= 0) {
      this.fachT += dt; const n = 30, M = new THREE.Matrix4(), E = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), f = klemm(this.fachT / 0.8);
      for (let i = 0; i < n; i++) { const x = Math.min(i / (n - 1), this.fachZu ? 1 - f : f); const zu = this.fachZu ? f * f : 0; p.set((0.27 - 0.56 * x) * (1 - zu), this.H + 0.002 + i * 0.00035, 0.565 + 0.06 * Math.sin(x * Math.PI) * (1 - zu)); E.set(0, (x - 0.5) * 0.75 * (1 - zu) + zu * Math.PI / 2, 0.05 * (1 - zu)); M.compose(p, Q.setFromEuler(E), one); this.fach.setMatrixAt(i, M); }
      this.fach.instanceMatrix.needsUpdate = true; if (this.fachZu && f >= 1) { this.fach.removeFromParent(); this.fach.geometry.dispose(); this.fach.dispose(); this.fach = null; this.fachT = -1; }
    }
  }
  /** Sorte des letzten Getränks (kasinoSprueche.ts drink0 …) */
  get saft() { return this.saftNr; }
  /** steht noch ein Getränk auf der Theke? */
  get drink() { return this.liegt.some(k => k.art === 'drink'); }
  raeumDrink() { for (const k of this.liegt) if (k.art === 'drink') k.bis = Math.min(k.bis, k.t + 0.2); }
  sichtbar(an: boolean) { for (const k of this.liegt) k.o.visible = an; }
  dispose() { this.leer(); for (const k of this.liegt) k.o.removeFromParent(); this.liegt = []; this.stapelTisch?.removeFromParent(); this.fach?.removeFromParent(); for (const s of ['l', 'r'] as S[]) this.hand[s].removeFromParent(); }
}
