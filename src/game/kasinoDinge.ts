import * as THREE from 'three';
import type { Haltung } from './haltung';
import { PLATZ } from './kasinoAkte';
import { modelleDa, schatten, stueck, stueckHoch, kartenGeo, kartenStoff, marke, Markenhaufen, Trank, DRINKS, MARKE_H, KARTE_B, KARTE_L, streu, type Rezept } from './kasinoModelle';

// =====================================================================================
// Gegenstände in den Händen der Mannschaft (docs/kasino.md): Karten, Marken, Gläser, Mixbecher, Tücher, Schachtel.
// Die Bewegungen (kasinoAkte.ts) rufen sie über Ereignisse: '+karte:r' in die rechte Hand, '-karte:r' weg, 'wurf:2' Karte an Platz 2 …
// Alles liegt im Raum der Figur (halter: +x ihre linke Seite, +z nach vorn) oder hängt an ihrem Handknochen. Was am Kartentisch auf dem Filz
// liegt, gehört dem Sitzplatz (kasinoSitz.ts): Er bekommt Wurf, Aufdecken und Einsammeln über tisch gemeldet.
// =====================================================================================

type S = 'l' | 'r';
const rnd = (a: number, b: number) => a + Math.random() * (b - a), klemm = (x: number) => Math.min(1, Math.max(0, x)), weich = (x: number) => { x = klemm(x); return x * x * (3 - 2 * x); };

// ---------- Formen (einmal für alle), Marken, Karten und Gläser kommen aus kasinoModelle.ts ----------
interface Lager { stapel: THREE.BufferGeometry; haelfte: THREE.BufferGeometry; tuch: THREE.BufferGeometry; lappen: THREE.BufferGeometry; schachtel: THREE.BufferGeometry; band: THREE.BufferGeometry; strahl: THREE.BufferGeometry; mTuch: THREE.Material; mLappen: THREE.Material; mSchwarz: THREE.Material; mGold: THREE.Material }
let L: Lager | null = null;
// Kartenpäckchen: oben und unten die Rückseite, Kanten hell mit feinen Blattlagen
function stapelform(h: number) {
  const g = new THREE.BoxGeometry(KARTE_B, h, KARTE_L), uv = g.attributes.uv as THREE.BufferAttribute;      // Seiten: +x −x +y −y +z −z, je vier Ecken
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (f === 2 || f === 3) uv.setXY(i, (4 + uv.getX(i)) / 8, (6 + 1 - uv.getY(i)) / 7); else uv.setXY(i, 0.062, 0.017); }
  return g;
}
function stoff(b: number, t: number, hoch: number, n = 14) {      // zerknülltes Tuch
  const g = new THREE.PlaneGeometry(b, t, n, n); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / b, z = p.getZ(i) / t, r = Math.hypot(x, z) * 2, eck = 1 / Math.max(1, r * 0.92); p.setXYZ(i, p.getX(i) * eck * (1 - 0.1 * Math.sin(z * 13)), hoch * (0.75 - r * r * 0.75 + 0.22 * Math.sin(x * 15 + z * 5) + 0.16 * Math.sin(z * 17 - x * 7)), p.getZ(i) * eck * (1 - 0.1 * Math.sin(x * 12 + 1))); }
  g.computeVertexNormals(); return g;
}
function lager(): Lager {
  if (L) return L; const M = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  return (L = { stapel: stapelform(0.0155), haelfte: stapelform(0.0078), tuch: stoff(0.12, 0.13, 0.026, 18), lappen: stoff(0.2, 0.17, 0.016), schachtel: new THREE.BoxGeometry(0.2, 0.085, 0.15), band: new THREE.BoxGeometry(0.2035, 0.0885, 0.022), strahl: new THREE.CylinderGeometry(0.0032, 0.0022, 1, 10),
    mTuch: M({ color: '#d9d6cd', roughness: 0.95, side: THREE.DoubleSide }), mLappen: M({ color: '#2f4d52', roughness: 0.95, side: THREE.DoubleSide }), mSchwarz: M({ color: '#141519', roughness: 0.38 }), mGold: M({ color: '#d2ac6c', roughness: 0.28, metalness: 1 }) });
}
const netz = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = false; o.userData.shared = true; return o; };
// Markentürme: sieben gleiche Marken, leicht versetzt
const turm = (wert: number, n = 7) => { const h = new Markenhaufen(true); h.setze(Array.from({ length: n }, (_, i) => ({ w: wert, x: (streu(i) - 0.5) * 0.0012, y: i * MARKE_H, z: (streu(i + 9) - 0.5) * 0.0012, r: streu(i + 3) * 6 }))); return h; };
const KARAFFE = (d: number): Rezept => ({ ...DRINKS[d], glas: 'karaffe', zutat: [] });
const GRIFF: Record<string, number> = { glas_long: 0.052, glas_tumbler: 0.06, glas_kelch: 0.04, glas_kurz: 0.042, glas_krug: 0.058, glas_wasser: 0.052 };      // Abstand der Handfläche von der Mitte des Glases

// Theke vor Bosse: Name, x (seine linke Seite), Höhe über der Platte, z (zu den Gästen), Drehung, Kippung, Schatten
const THEKE: [string, number, number, number, number, number, number][] = [
  ['barmatte', 0.64, 0, 0.5, 0, 0, 0], ['shaker', 0.5, 0.009, 0.5, 0.3, 0, 0], ['messbecher', 0.62, 0.009, 0.515, 0, 0, 0], ['barloeffel', 0.72, 0.012, 0.37, 0.12, Math.PI / 2, 0], ['eiskuebel', 0.98, 0, 0.48, 0.35, 0, 0.24], ['schneidbrett', 1.2, 0, 0.45, 0.14, 0, 0.3],
  ['flasche_kaltstart', 0.44, 0, 0.31, 0.1, 0, 0.12], ['flasche_grubenmalz', 0.54, 0, 0.29, -0.12, 0, 0.12], ['flasche_schichtende', 0.65, 0, 0.31, 0.05, 0, 0.14], ['flasche_kernschmelze', 0.775, 0, 0.29, -0.06, 0, 0.17], ['flasche_goldregen', 0.89, 0, 0.31, 0.14, 0, 0.14], ['flasche_bordbitter', 0.84, 0, 0.57, -0.3, 0, 0.08],
];
interface Liegt { o: THREE.Object3D; t: number; bis: number; art: string }
const hoehe = (tab: string) => PLATZ[/^ka_[tr]\d/.test(tab) ? 'tisch' : tab === 'barmann' ? 'bar' : tab === 'ka_preise' ? 'preise' : 'kasse'].H;

const ab = (o: THREE.Object3D) => { if (o instanceof Trank || o instanceof Markenhaufen) o.frei(); else o.removeFromParent(); };

export class Dinge {
  private hand = {} as Record<S, THREE.Group>; private inHand = new Map<string, { o: THREE.Object3D; auf: boolean }>();
  private liegt: Liegt[] = []; private H: number; private saftNr = 0;
  private fach: THREE.InstancedMesh | null = null; private fachT = -1; private fachZu = false;
  private giess: { o: THREE.Mesh; aus: string; t: number; hoch: number } | null = null; private glasTisch: Trank | null = null;
  private stapelTisch: THREE.Object3D | null = null; private schubT = -1; private zaehl: Markenhaufen | null = null; private schachtel: THREE.Group | null = null; private blaettern = 0; private rolleT = 0;
  onTon: ((art: string) => void) | null = null;
  /** Sitzplatz am Kartentisch: wurf (Platz, −1 Bank; Ort der Karte in der Welt), raeum, offen, wisch, schieb */
  tisch: ((was: string, a: string, ort: THREE.Vector3 | null) => void) | null = null;
  /** bestelltes Getränk (Nummer in DRINKS), −1: Bosse mixt irgendetwas ohne Starkes */
  wunsch = -1;
  constructor(private halter: THREE.Object3D, private h: Haltung, private tab: string) {
    this.H = hoehe(tab);
    for (const s of ['l', 'r'] as S[]) { const g = new THREE.Group(); g.quaternion.copy(h.rahmen(s)); h.knochen('hand_' + s).add(g); this.hand[s] = g; }
  }
  // Ort an der Hand: F entlang der Finger, N aus der Handfläche heraus, U zur Daumenseite
  private setze(s: S, o: THREE.Object3D, F: number, N: number, U: number) { o.position.set(s === 'r' ? -F : F, U, N); this.hand[s].add(o); }
  private nimm(was: string, s: S) {
    const k = was + ':' + s; if (this.inHand.has(k)) return; const l = lager(); let o: THREE.Object3D, auf = false;
    const flach = (oben: number) => { o.rotation.set(oben * Math.PI / 2, 0, 0); };      // y des Gegenstands → ±N, z → ∓U; danach auf die Fingerrichtung drehen
    switch (was) {
      case 'karte': o = netz(kartenGeo('?'), kartenStoff()); flach(-1); o.rotateY(Math.PI / 2); this.setze(s, o, 0.158, 0.034, 0.004); break;
      case 'stapel': o = netz(l.stapel, kartenStoff()); flach(1); o.rotateY(Math.PI / 2); this.setze(s, o, 0.095, 0.036, 0.004); break;
      case 'haelfte': case 'buendel': o = netz(l.haelfte, kartenStoff()); flach(-1); o.rotateY(Math.PI / 2); this.setze(s, o, 0.13, 0.042, 0); break;
      case 'turm': o = turm(s === 'r' ? 50 : 10); this.setze(s, o, 0.128, 0.046, 0); auf = true; break;
      case 'rolle': o = marke(100); this.setze(s, o, 0.13, 0.044, 0); auf = true; this.rolleT = 0; break;
      case 'gross': o = marke(1000); o.scale.setScalar(1.7); flach(1); this.setze(s, o, 0.15, 0.032, 0); break;
      case 'glas': { const g = this.inBar ? DRINKS[this.saftNr].glas : 'glas_tumbler'; o = stueck(g); this.setze(s, o, 0.088, GRIFF[g] ?? 0.052, -0.05); break; }
      case 'voll': o = this.trank(1); this.setze(s, o, 0.088, GRIFF[DRINKS[this.saftNr].glas] ?? 0.052, -0.05); break;
      case 'mixer': o = stueck('shaker'); this.setze(s, o, 0.088, 0.058, -0.08); break;
      case 'karaffe': { const f = DRINKS[this.saftNr].flasche; o = f ? stueck(f + '_offen') : new Trank(KARAFFE(this.saftNr)); this.setze(s, o, 0.088, f ? 0.054 : 0.06, -0.075); break; }      // Flasche oder Karaffe
      case 'tuch': o = netz(l.tuch, l.mTuch); flach(-1); this.setze(s, o, 0.1, 0.03, -0.01); break;
      case 'lappen': o = netz(l.lappen, l.mLappen); flach(-1); this.setze(s, o, 0.1, 0.038, 0); break;
      default: return;
    }
    this.inHand.set(k, { o, auf });
  }
  private weg(was: string, s: string) { const k = was + ':' + s, e = this.inHand.get(k); if (e) { ab(e.o); this.inHand.delete(k); } }
  /** alles aus den Händen (eine andere Bewegung hat begonnen) */
  leer() { for (const e of this.inHand.values()) ab(e.o); this.inHand.clear(); this.giessEnde(); if (this.schachtel) { this.schachtel.removeFromParent(); this.schachtel = null; } if (this.fach) { this.fachZu = true; } this.zaehlen(-1); if (this.glasTisch) { this.glasTisch.frei(); this.glasTisch = null; } }
  private get inBar() { return this.H === PLATZ.bar.H && this.tab === 'barmann'; }
  private trank(voll: number) { return new Trank(DRINKS[this.saftNr], voll); }
  private leg(o: THREE.Object3D, bis: number, art: string) { this.halter.add(o); this.liegt.push({ o, t: 0, bis, art }); }
  private giessEnde() { if (this.giess) { this.giess.o.removeFromParent(); (this.giess.o.material as THREE.Material).dispose(); this.giess = null; } }
  private ortVon(o: THREE.Object3D, p = new THREE.Vector3()) { o.updateWorldMatrix(true, false); return this.halter.worldToLocal(o.localToWorld(p)); }
  private zaehlen(n: number) {
    if (n < 0) { this.zaehl?.frei(); this.zaehl = null; return; }
    if (!this.zaehl) { this.zaehl = new Markenhaufen(); this.halter.add(this.zaehl); }
    const E = PLATZ.kasse.E; this.zaehl.setze(Array.from({ length: 14 }, (_, i) => ({ w: 50, x: i >= 14 - n ? 0.045 : -0.095, y: this.H + (i >= 14 - n ? 13 - i : i) * MARKE_H, z: E + 0.205 + (streu(i) - 0.5) * 0.001, r: i * 1.3 })));
  }
  ereignis(e: string) {
    if (!modelleDa()) { if (e.startsWith('ton:')) this.onTon?.(e.slice(4)); return; }      // Modelle laden noch: leere Hände
    const l = lager(), [was, a] = e.split(':');
    if (was === 'ton') { this.onTon?.(a); return; }
    if (e[0] === '+' || e[0] === '-') {
      const n = was.slice(1), an = e[0] === '+';
      if (a === 'l' || a === 'r') { if (an) this.nimm(n, a); else this.weg(n, a); }
      else if (n === 'stapel') { if (an && !this.stapelTisch) { this.schubT = -1; this.stapelTisch = netz(l.stapel, kartenStoff()); this.stapelTisch.position.set(0, this.H + 0.008, 0.56); this.stapelTisch.rotation.y = Math.PI / 2; this.halter.add(this.stapelTisch); } else if (!an && this.stapelTisch) { this.stapelTisch.removeFromParent(); this.stapelTisch = null; } }
      else if (n === 'glas') { if (an && !this.glasTisch) { this.saftNr = this.wunsch >= 0 ? this.wunsch : Math.floor(Math.random() * 4); const g = this.trank(0); g.zutaten(false); g.position.set(0.112, this.H, PLATZ.bar.E + 0.195); this.halter.add(g); this.glasTisch = g; } else if (!an && this.glasTisch) { this.glasTisch.frei(); this.glasTisch = null; } }
      else if (n === 'schachtel') { if (an) { const g = new THREE.Group(); g.add(netz(l.schachtel, l.mSchwarz), netz(l.band, l.mGold)); this.halter.add(g); this.schachtel = g; } else { this.schachtel?.removeFromParent(); this.schachtel = null; } }
      return;
    }
    if (was === 'wurf') { const k = this.inHand.get('karte:r'), p = k ? k.o.getWorldPosition(new THREE.Vector3()) : null; this.weg('karte', 'r'); this.tisch?.('wurf', a, p); }
    else if (was === 'schub') this.schubT = 0;
    else if (was === 'raeum' || was === 'offen' || was === 'wisch') this.tisch?.(was, a, null);
    else if (was === 'schieb' || was === 'ablegen') { for (const s of ['r', 'l'] as S[]) { const t = this.inHand.get('turm:' + s); if (!t) continue; if (this.tisch) { this.tisch('schieb', a, t.o.getWorldPosition(new THREE.Vector3())); this.weg('turm', s); continue; } const p = this.ortVon(t.o); p.y = this.H; const o = turm(s === 'r' ? 50 : 10); o.position.copy(p); this.leg(o, was === 'schieb' ? 9 : 5, 'turm'); this.weg('turm', s); } }
    else if (was === 'servieren') { const v = this.inHand.get('voll:l'), steht = this.wunsch < 0 && this.liegt.some(k => k.art === 'drink' && k.bis > 100); if (steht) this.weg('voll', 'l'); else if (v) { const p = this.ortVon(v.o); p.y = this.H; const o = this.trank(1); o.position.copy(p); this.weg('voll', 'l'); for (const k of this.liegt) if (k.art === 'drink') k.bis = Math.min(k.bis, k.t + 0.3); this.leg(o, this.wunsch >= 0 ? 180 : 60, 'drink'); this.wunsch = -1; this.wunsch = -1; } }
    else if (was === 'giessen') { this.giessEnde(); if (a === 'an') { const r = DRINKS[this.saftNr], o = new THREE.Mesh(l.strahl, new THREE.MeshPhysicalMaterial({ color: r.oben, emissive: r.oben, emissiveIntensity: 0.15, roughness: 0.05, transparent: true, opacity: Math.max(0.55, r.dicht ?? 0.88) })); this.halter.add(o); this.giess = { o, aus: this.inHand.has('mixer:r') ? 'mixer:r' : 'karaffe:r', t: 0, hoch: this.inHand.has('mixer:r') ? 0.212 : r.flasche ? stueckHoch(r.flasche + '_offen') : 0.25 }; } else if (this.glasTisch) { this.glasTisch.fuell = 1; this.glasTisch.zutaten(true); } }
    else if (was === 'zaehl') this.zaehlen(+a);
    else if (was === 'blaettern') this.blaettern = 0.55;
    else if (was === 'faecher') { if (a === 'auf') { if (!this.fach) { this.fach = new THREE.InstancedMesh(kartenGeo('?'), kartenStoff(), 30); this.fach.frustumCulled = false; this.halter.add(this.fach); } this.fachT = 0; this.fachZu = false; } else { this.fachT = 0; this.fachZu = true; } }
  }
  /** Bosses Arbeitsplatz auf der Theke (steht, sobald die Modelle da sind). Was er gerade in der Hand hat, fehlt dort */
  private theke: { o: THREE.Object3D; n: string }[] | null = null;
  private thekeTick() {
    if (!this.inBar || !modelleDa()) return;
    if (!this.theke) { this.theke = []; for (const [n, x, y, z, ry, rx, sb] of THEKE) { const o = stueck(n); o.position.set(x, this.H + y, z); o.rotation.set(rx, ry, 0); this.halter.add(o); this.theke.push({ o, n }); if (sb) { const d = schatten(sb); d.position.set(x, this.H + 0.0012, z); this.halter.add(d); } } }
    let mix = false; for (const k of this.inHand.keys()) if (k.startsWith('mixer')) mix = true; let fl = ''; for (const k of this.inHand.keys()) if (k.startsWith('karaffe')) fl = DRINKS[this.saftNr].flasche || '';
    for (const t of this.theke) t.o.visible = t.n === 'shaker' ? !mix : t.n !== fl;
  }
  update(dt: number) {
    this.thekeTick();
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
      if (k.t > k.bis) { const s = 1 - (k.t - k.bis) / 0.25; if (s <= 0) { ab(k.o); this.liegt.splice(i, 1); } else k.o.scale.setScalar(s); }
    }
    for (const t of [this.glasTisch, this.inHand.get('voll:l')?.o, this.inHand.get('karaffe:r')?.o, ...this.liegt.map(k => k.o)]) if (t instanceof Trank) t.lage(dt);
    if (this.giess && this.glasTisch) {
      const g = this.giess, v = this.inHand.get(g.aus); g.t += dt;
      if (v) { const oben = this.ortVon(v.o, new THREE.Vector3(0, g.hoch, 0)), x = this.glasTisch.position, unten = new THREE.Vector3(x.x, this.H + 0.02 + 0.06 * klemm(g.t / 1.1), x.z), d = unten.clone().sub(oben), len = d.length(); g.o.visible = len < 0.4; g.o.position.copy(oben).addScaledVector(d, 0.5); g.o.scale.set(1, len, 1); g.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.divideScalar(len)); }
      this.glasTisch.fuell = klemm(g.t / 1.05);
    }
    if (this.schachtel) { const a = this.ortVon(this.hand.r), b = this.ortVon(this.hand.l); this.schachtel.position.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.005, (a.z + b.z) / 2 + 0.1); }
    if (this.schubT >= 0 && this.stapelTisch) { this.schubT += dt; const u = weich(this.schubT / 0.38); this.stapelTisch.position.x = 0.27 * u; this.stapelTisch.rotation.y = Math.PI / 2 * (1 - u) - 0.37 * u; if (u >= 1) this.schubT = -1; }
    if (this.blaettern > 0) this.blaettern -= dt;
    for (const s of ['l', 'r'] as S[]) { const k = this.inHand.get('haelfte:' + s); if (k) k.o.scale.y = this.blaettern > 0 ? 1 - 0.75 * (1 - this.blaettern / 0.55) : k.o.scale.y; }
    if (this.fach && this.fachT >= 0) {
      this.fachT += dt; const n = 30, M = new THREE.Matrix4(), E = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), f = klemm(this.fachT / 0.8);
      for (let i = 0; i < n; i++) { const x = Math.min(i / (n - 1), this.fachZu ? 1 - f : f); const zu = this.fachZu ? f * f : 0; p.set((0.27 - 0.56 * x) * (1 - zu), this.H + 0.002 + i * 0.00035, 0.565 + 0.06 * Math.sin(x * Math.PI) * (1 - zu)); E.set(0, (x - 0.5) * 0.75 * (1 - zu) + zu * Math.PI / 2, 0.05 * (1 - zu)); M.compose(p, Q.setFromEuler(E), one); this.fach.setMatrixAt(i, M); }
      this.fach.instanceMatrix.needsUpdate = true; if (this.fachZu && f >= 1) { this.fach.removeFromParent(); this.fach.dispose(); this.fach = null; this.fachT = -1; }
    }
  }
  /** Sorte des letzten Getränks (kasinoSprueche.ts drink0 …) */
  get saft() { return this.saftNr; }
  /** steht noch ein Getränk auf der Theke? */
  get drink() { return this.liegt.some(k => k.art === 'drink'); }
  /** das Glas von der Theke nehmen: Es gehört dann dem Gast (trinken.ts) */
  nimmDrink(): Trank | null { const i = this.liegt.findIndex(k => k.art === 'drink'); if (i < 0) return null; const [k] = this.liegt.splice(i, 1); k.o.removeFromParent(); return k.o as Trank; }
  raeumDrink() { for (const k of this.liegt) if (k.art === 'drink') k.bis = Math.min(k.bis, k.t + 0.2); }
  sichtbar(an: boolean) { for (const k of this.liegt) k.o.visible = an; }
  dispose() { this.leer(); for (const k of this.liegt) ab(k.o); this.liegt = []; this.stapelTisch?.removeFromParent(); this.fach?.removeFromParent(); for (const s of ['l', 'r'] as S[]) this.hand[s].removeFromParent(); }
}
