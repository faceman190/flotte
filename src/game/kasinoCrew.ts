import * as THREE from 'three';
import { FremdFigur } from './fremdFigur';
import { gesichtCode, neuesGesicht, HAAR } from '../data/gesicht';
import type { Tracht } from './figur';
import { Haltung, type Akt } from './haltung';
import { Dinge } from './kasinoDinge';
import { modelleLaden } from './kasinoModelle';
import * as K from './kasinoAkte';
import { rufPegel } from '../core/audio';
import { kasinoTon } from '../core/kasinoTon';

// ---------- Decksmannschaft der „Feierabend“ (docs/kasino.md) ----------
// Sieben feste Leute an Kasse, Preisschalter, Tischen und Bar, in Hauskleidung und mit eigenem Gesicht aus dem Gesichts-Editor. Es sind dieselben
// Figuren wie die der Spieler (fremdFigur.ts). Ansprechen, Drehen und Sprechblasen laufen weiter über die gewöhnliche Figur aus interior.ts:
// Sie bleibt an ihrem Platz und wird nur ausgeblendet, sobald die neue Figur geladen ist. Fehlt etwas, steht wie bisher die alte dort.
export type Rolle = 'geber' | 'kessel' | 'kasse' | 'preise' | 'bar';
interface Mitglied { name: string; frisur: string; haar: string; haut: number; iris: string; form: Record<string, number>; bart?: string; haus: 'geber' | 'kasse' | 'bar'; rolle: Rolle; laecheln: number }
const LEUTE: Record<string, Mitglied> = {
  ka_kasse: { name: 'Ruben', frisur: 'bob_locken', haar: '#5a2a1c', haut: 30, iris: '#5f8a5a', form: { kiefer_breite: -0.7, kinn_breite: -0.6, lippen_volumen: 0.6, augen_groesse: 0.5, nase_breite: -0.5 }, haus: 'kasse', rolle: 'kasse', laecheln: 0.38 },
  ka_preise: { name: 'Lorenz', frisur: 'zurueckgekaemmt', haar: '#c9c2b6', haut: 42, iris: '#7da6c9', bart: 'spitzbart', form: { kinn_laenge: 0.4, wangenknochen: 0.5, nasenruecken: 0.4 }, haus: 'geber', rolle: 'preise', laecheln: 0.2 },
  ka_t1: { name: 'Falk', frisur: 'undercut', haar: '#241a16', haut: 55, iris: '#c08a2a', form: { kiefer_breite: 0.4, nase_breite: 0.2 }, haus: 'geber', rolle: 'geber', laecheln: 0.25 },
  ka_t2: { name: 'Jaro', frisur: 'bob_locken', haar: '#17110f', haut: 72, iris: '#7b5a3a', form: { kiefer_breite: -0.7, kinn_breite: -0.5, lippen_volumen: 0.7, wangenknochen: 0.5, nase_breite: -0.2, augen_groesse: 0.4 }, haus: 'geber', rolle: 'geber', laecheln: 0.36 },
  ka_t3: { name: 'Marek', frisur: 'zurueckgekaemmt', haar: '#8a6236', haut: 22, iris: '#8d949b', form: { kopf_breite: -0.3, nase_laenge: 0.4 }, haus: 'geber', rolle: 'geber', laecheln: 0.12 },
  ka_r1: { name: 'Enzo', frisur: 'zurueckgekaemmt', haar: '#1d1512', haut: 62, iris: '#4a6a52', bart: 'vollbart_kurz', form: { kiefer_breite: 0.3, nasenruecken: 0.5, wangenknochen: 0.3, kopf_breite: -0.15 }, haus: 'geber', rolle: 'kessel', laecheln: 0.24 },
  barmann: { name: 'Bosse', frisur: 'undercut', haar: '#3a2418', haut: 85, iris: '#3e2a1c', bart: 'vollbart_kurz', form: { kiefer_breite: 0.6, wangen_fuelle: 0.5 }, haus: 'bar', rolle: 'bar', laecheln: 0.42 },
};
export const kasinoName = (tab: string): string | null => LEUTE[tab]?.name || null;
const nr = (p: 'frisur' | 'bart' | 'brauen', id: string) => HAAR[p].opts.findIndex(o => o[0] === `haar_${p}_${id}`) + 1;
function tracht(m: Mitglied): Tracht {
  const g = neuesGesicht(); Object.assign(g.form, m.form); g.haut = m.haut; g.iris = m.iris; g.wahl = { frisur: nr('frisur', m.frisur), bart: m.bart ? nr('bart', m.bart) : 0, schnurr: 0, brauen: nr('brauen', 'dicht') };
  const t: Tracht = { figur: 1, teile: {}, ton: {}, gesicht: gesichtCode(g), haarfarbe: m.haar };
  t.teile.overall = 'haus_' + m.haus; t.teile.stiefel = m.haus === 'bar' ? 'schuh_cognac' : 'schuh_lack';
  return t;
}
// Namensschild an der Brust: Ort und Richtung aus dem Outfit (asset-src/neu/kasinokleidung/spiel/*_schild.json, Raum der Figur in Ruhehaltung)
const SCHILD = { geber: [[0.0987, 1.3857, 0.1624], [0.4306, 0.3846, 0.8165]], kasse: [[0.1127, 1.3755, 0.1558], [0.4052, 0.3139, 0.8586]], bar: [[-0.0623, 1.2919, 0.1897], [-0.1787, -0.0518, 0.9825]] } as Record<string, [number, number, number][]>;
function schild(name: string, bar: boolean) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 120; const g = c.getContext('2d')!; g.fillStyle = bar ? '#b98a56' : '#d6b478'; g.fillRect(0, 0, 384, 120); g.fillStyle = '#121317'; g.fillRect(7, 7, 370, 106);
  g.fillStyle = '#ecd6a6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 66px "Barlow Condensed",sans-serif'; g.fillText(name.toUpperCase().split('').join('\u200a'), 192, 50); g.fillStyle = '#d6b478'; g.fillRect(132, 87, 120, 2); g.font = '500 17px "Barlow Condensed",sans-serif'; g.fillText('F E I E R A B E N D', 192, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const vorn = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.4 }), rand = new THREE.MeshStandardMaterial({ color: '#d2ac6c', roughness: 0.3, metalness: 1 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.0168, 0.0022), [rand, rand, rand, rand, vorn, rand]); m.castShadow = false; return m;
}

// ---------- Bewegungen: Warten, Arbeiten, Gebärden ----------
interface Platzhalter { tab: string; m: Mitglied; alt: THREE.Group; halter: THREE.Group; fig: FremdFigur; t: Tracht; nah: boolean; heim: number; dinge: Dinge | null; schild: THREE.Mesh | null; d: number; zuletzt: string; ruf: boolean; post: string[] }
const ort = (r: Rolle) => (r === 'geber' || r === 'kessel' ? 'tisch' : r);
const P = (c: Platzhalter) => K.PLATZ[ort(c.m.rolle)];
type Wahl = [number, (p: K.Platz) => Akt];
const W = K.WARTEN, WAHL: Record<Rolle, Wahl[]> = {
  geber: [[3, W.kante], [3, W.gefaltet], [1.6, W.ruecken], [0.6, W.arme], [2.4, () => K.markeSpielen()], [1, () => K.tuchGlatt()], [1.4, () => K.faecher()], [2.2, () => K.mischen()]],
  kessel: [[3, W.kante], [2.4, W.gefaltet], [2.6, W.ruecken], [0.8, W.arme], [1.6, () => K.markeSpielen()], [0.8, () => K.tuchGlatt()]],
  kasse: [[2.4, W.kante], [2.4, W.gefaltet], [3, () => K.tippen()], [2.6, () => K.zaehlen()], [0.4, W.arme]],
  preise: [[2.4, W.kante], [2, W.gefaltet], [1.8, W.ruecken], [1, W.arme], [2, () => K.vitrine()], [2, () => K.pruefen()]],
  bar: [[3.2, () => K.polieren()], [1.8, () => K.wischen()], [1.6, K.lehnen], [1.4, W.kante], [0.9, W.arme], [0.5, () => K.mixen()]],
};
// Bewegungen ohne Gegenstände in der Hand: Hier darf eine Gebärde sofort dazwischen
const RUHIG = /^(w_|b_lehnen|reden_)/;
function naechste(c: Platzhalter): Akt | null {
  const w = WAHL[c.m.rolle], alt = c.fig.haltung?.laeuft?.n;
  if (alt === 'b_polieren') return Math.random() < 0.45 ? null : K.glasWeg();
  for (let versuch = 0; versuch < 6; versuch++) { let r = Math.random() * w.reduce((s, x) => s + x[0], 0); for (const x of w) if ((r -= x[0]) <= 0) { const a = x[1](P(c)); if (a.n === c.zuletzt || a.n === alt) break; c.zuletzt = a.n; return a; } }
  return W.kante(P(c));
}
let crew: Platzhalter[] = [];
const wer = (tab: string) => crew.find(c => c.tab === tab) || null;
/** steht diese Person gerade als neue Figur da (geladen und nah genug)? */
export const crewDa = (tab: string) => { const c = wer(tab); return !!c && c.halter.visible && !!c.fig.haltung; };
export const crewAbstand = (tab: string) => wer(tab)?.d ?? 99;
/** Raum der Person (+z nach vorn), für den Blick durchs Terminal (kasinoBlick.ts) */
export const crewHalter = (tab: string) => wer(tab)?.halter || null;
export const crewRolle = (tab: string): Rolle | null => LEUTE[tab]?.rolle || null;
/** Bewegung ausführen: Name einer Gebärde (kasinoAkte.ts GEBAERDE) oder fertige Bewegungen hintereinander. hart: auch mitten in einer Arbeit */
export function crewAkt(tab: string, a: string | Akt | Akt[], hart = false): boolean {
  const c = wer(tab), h = c?.fig.haltung; if (!c || !h || !c.halter.visible) return false;
  const l = typeof a === 'string' ? (K.GEBAERDE[a] ? [K.GEBAERDE[a](P(c))] : []) : Array.isArray(a) ? a.slice() : [a]; if (!l.length) return false;
  const n = h.laeuft?.n || 'w_'; if (n === 'b_polieren') l.unshift(K.glasWeg()); else if (!hart && !RUHIG.test(n)) return false;
  h.spiele(l[0], l.slice(1)); return true;
}
/** Mund und Hände beim Sprechen. ruf: Die Aufnahme läuft und führt den Mund */
export function crewRedet(tab: string, text: string, dauer: number, ruf: boolean, gebaerde?: string) {
  const c = wer(tab), h = c?.fig.haltung; if (!c || !h) return;
  h.sprich(text, dauer); c.ruf = ruf;
  if (gebaerde === '-' || (gebaerde && crewAkt(tab, gebaerde))) return;
  const n = Math.max(1, Math.min(3, Math.round(dauer / 3))), l: Akt[] = []; for (let i = 0; i < n; i++) l.push(K.REDEN[Math.floor(Math.random() * K.REDEN.length)](P(c))); crewAkt(tab, l);
}
export const crewSpricht = (tab: string) => !!wer(tab)?.fig.haltung?.spricht;
export const crewDinge = (tab: string) => wer(tab)?.dinge || null;

// Eine Figur mit eigenem Gesicht hat rund 160 000 Dreiecke. Deshalb wirft sie keinen Schatten (das Licht des Decks ist gebacken), Zähne, Wimpern und
// Tränen fehlen ab 5 m, und ab 15 m steht wieder die einfache Figur da (mit 2 m Spielraum, damit nichts hin- und herspringt).
const NAH = 13, FERN = 15, FEIN = 5, KLEIN = /zaehne|wimpern|traenen|augen_huelle/;
/** neue Figur zu einer Figur des Personals (alt: ihre Gruppe im Raum) */
export function kasinoCrewDazu(tab: string, alt: THREE.Group) {
  void modelleLaden();
  const m = LEUTE[tab], raum = alt.parent; if (!m || !raum) return;
  const halter = new THREE.Group(), heim = alt.rotation.y, vor = K.PLATZ[ort(m.rolle)].vor;
  alt.position.x += Math.sin(heim) * vor; alt.position.z += Math.cos(heim) * vor;      // näher an die Fläche, an der sie arbeitet
  halter.position.copy(alt.position); halter.rotation.y = heim; raum.add(halter);
  const fig = new FremdFigur(); fig.onDress = root => root.traverse((o: any) => { if (o.isMesh) o.castShadow = false; });
  const c: Platzhalter = { tab, m, alt, halter, fig, t: tracht(m), nah: false, heim, dinge: null, schild: null, d: 99, zuletzt: '', ruf: false, post: [] };
  fig.mitHaltung = sk => {
    const h = new Haltung(sk); h.miene.laecheln = m.laecheln; h.weiter = () => naechste(c); h.pegel = () => (c.ruf ? rufPegel() : -1);
    const dg = c.dinge = new Dinge(halter, h, tab); 
    // Ereignisse erst nach der fertigen Haltung ausführen: Mitten im Schritt stehen die Hände noch in der Grundbewegung
    h.onEreignis = e => c.post.push(e); h.onAkt = neu => { if (neu?.n !== 'b_glasweg') c.post.push('leer'); }; dg.onTon = art => kasinoTon(art, Math.min(1, 2.2 / Math.max(1, c.d)));
    const [p, n] = SCHILD[m.haus], s = c.schild = schild(m.name, m.haus === 'bar'), b = h.knochen('spine_05'), z = new THREE.Vector3(...n).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), M = new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z).setPosition(p[0] + z.x * 0.002, p[1] + z.y * 0.002, p[2] + z.z * 0.002);
    sk.updateWorldMatrix(true, true); M.premultiply(sk.matrixWorld).premultiply(new THREE.Matrix4().copy(b.matrixWorld).invert()); M.decompose(s.position, s.quaternion, s.scale); b.add(s);
    return h;
  };
  crew.push(c);
}
const _auge = new THREE.Vector3();
export function kasinoCrewUpdate(dt: number, x: number, z: number) {
  for (const c of crew) {
    const p = c.alt.position, d = c.d = Math.hypot(p.x - x, p.z - z); if (d < NAH) c.nah = true; else if (d > FERN) c.nah = false;
    c.halter.visible = c.alt.visible && c.nah;
    if (!c.halter.visible) { for (const k of c.alt.children) k.visible = true; continue; }
    const m = c.fig.model; if (m) for (const k of m.children) if (KLEIN.test(((k as THREE.Mesh).material as THREE.Material)?.name || '')) k.visible = d < FEIN; if (c.schild) c.schild.visible = d < 8;      // figur.ts blendet beim Anziehen erst einmal alles aus
    const h = c.fig.haltung; if (h) { h.blick = d < 5.5 ? c.halter.parent!.localToWorld(_auge.set(x, 1.62, z)) && (h.blick || new THREE.Vector3()).copy(_auge) : null; }
    // Die neue Figur bleibt der Fläche zugewandt; zum Gast dreht sie nur Kopf und Schultern (haltung.ts)
    if (c.fig.drive(c.halter, c.alt.children[0], dt, { x: p.x, y: p.y, z: p.z, yaw: c.heim - Math.PI, vx: 0, vz: 0, tracht: c.t })) for (const k of c.alt.children) k.visible = false;
    if (c.fig.haltung && c.dinge) { for (const e of c.post.splice(0)) if (e === 'leer') c.dinge.leer(); else c.dinge.ereignis(e); c.dinge.update(Math.min(dt, 0.1)); }
  }
}
export function kasinoCrewWeg() { for (const c of crew) { c.dinge?.dispose(); c.fig.dispose(); c.halter.removeFromParent(); } crew = []; }
/** für Tests (scripts/kasinotest.js) */
export const crewTest = { crew: () => crew, K };
