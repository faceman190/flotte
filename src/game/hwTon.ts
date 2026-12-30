import { sfx, shotSfx, klangDa } from '../core/audio';
import { HW, type HwWaffe } from '../data/handwaffen';

// =====================================================================================
// Klänge der Waffenlinien Kolbrück, Voltmark und Holtbrand (docs/handwaffen.md, Abschnitt „Klang“). Aufnahmen: asset-src/sound-lazy/hw_*.ogg.
//  · Jedes Modell hat einen eigenen Schuss in zwei bis drei Fassungen (hw_s_<modell>_<n>), gedämpfte Waffen klingen nach ihrem Kaliber
//    (hw_d_pistole/gewehr/schwer/energie_<n>).
//  · nach: was die Mechanik nach dem Schuss tut (Repetieren, Pumpen, Hebel, Aufladen), Sekunden nach dem Schuss.
//  · laden: Schritte des Nachladens als Anteil der Nachladezeit, abgestimmt auf die Bewegung der Teile in den Clips der Modelle.
// Geladen wird erst, was die Waffe in der Hand braucht. Bis dahin spielen die alten Klänge (Rückgabe false).
// =====================================================================================
type Schritt = [name: string, wann: number, tempo?: number, laut?: number];
interface Klang { n: number; laut: number; gross?: number; daempf: string; dTempo?: number; nach?: Schritt[]; laden: Schritt[] }
// gross: ab so vielen Schuss sitzt eine Trommel oder ein Langmagazin in der Waffe, das schwerer einrastet
const KLANG: Record<string, Klang> = {
  // Kolbrück: Patronen
  KP29: { n: 3, laut: 0.8, daempf: 'pistole', laden: [['pist_raus', 0.05], ['pist_rein', 0.72], ['pist_schlitten', 0.86]] },
  KM24: { n: 3, laut: 0.78, gross: 50, daempf: 'pistole', dTempo: 1.08, laden: [['mag_raus', 0.06, 1.12], ['mag_rein', 0.68, 1.1], ['mag_spann', 0.82, 1.12]] },
  KA68: { n: 3, laut: 0.9, gross: 60, daempf: 'gewehr', laden: [['mag_raus', 0.06], ['mag_rein', 0.65], ['mag_spann', 0.8]] },
  KF12: { n: 2, laut: 1, gross: 20, daempf: 'schwer', nach: [['pumpe_auf', 0.28], ['pumpe_zu', 0.6]], laden: [['mag_raus', 0.06, 0.9], ['mag_rein', 0.66, 0.9], ['pumpe_auf', 0.74], ['pumpe_zu', 0.84]] },
  KS86: { n: 3, laut: 1.05, daempf: 'schwer', nach: [['repetieren_auf', 0.28], ['repetieren_zu', 0.96]], laden: [['mag_raus', 0.06, 0.9], ['mag_rein', 0.6, 0.9], ['repetieren_auf', 0.69], ['repetieren_zu', 0.87]] },
  KG86: { n: 3, laut: 0.92, daempf: 'schwer', laden: [['mg_auf', 0.02], ['mg_kasten', 0.14, 1, 0.8], ['mg_kasten', 0.36, 0.92], ['mg_gurt', 0.46], ['mg_zu', 0.76], ['mag_spann', 0.84, 0.85], ['mag_spann', 0.92, 0.95]] },
  KE40: { n: 3, laut: 1, daempf: 'energie', dTempo: 0.8, nach: [['schiene_laden', 0.5, 1, 0.6]], laden: [['mag_raus', 0.06, 0.85], ['mag_rein', 0.64, 0.85], ['schiene_laden', 0.74]] },
  // Voltmark: Energie
  VL15: { n: 2, laut: 0.72, daempf: 'energie', dTempo: 1.1, laden: [['zelle_raus', 0.05, 1.15], ['zelle_rein', 0.7, 1.15], ['zelle_an', 0.8, 1.3, 0.7]] },
  VM35: { n: 2, laut: 0.68, gross: 60, daempf: 'energie', dTempo: 1.2, laden: [['zelle_raus', 0.05, 1.08], ['zelle_rein', 0.72, 1.08], ['zelle_an', 0.82, 1.35, 0.7]] },
  VA60: { n: 3, laut: 0.82, gross: 80, daempf: 'energie', laden: [['zelle_raus', 0.05], ['zelle_rein', 0.65], ['zelle_an', 0.74, 1.05]] },
  VF90: { n: 2, laut: 0.95, daempf: 'energie', dTempo: 0.85, nach: [['pumpe_auf', 0.28, 1.08, 0.8], ['pumpe_zu', 0.58, 1.08, 0.8]], laden: [['zelle_raus', 0.04, 0.92], ['zelle_rein', 0.62, 0.92], ['pumpe_auf', 0.74, 1.08], ['pumpe_zu', 0.85, 1.08]] },
  VS300: { n: 3, laut: 1, daempf: 'energie', dTempo: 0.78, nach: [['repetieren_auf', 0.17, 0.95, 0.7], ['strahl_laden', 0.42, 1, 0.55]], laden: [['zelle_raus', 0.05, 0.9], ['zelle_rein', 0.6, 0.9], ['repetieren_auf', 0.69, 0.95], ['zelle_an', 0.78, 0.9]] },
  VG120: { n: 3, laut: 0.75, daempf: 'energie', dTempo: 1.1, laden: [['zelle_raus', 0.04, 0.82], ['zelle_rein', 0.66, 0.8], ['zelle_an', 0.74, 0.72], ['mag_spann', 0.92, 0.9]] },
  VB80: { n: 3, laut: 0.92, daempf: 'energie', dTempo: 0.9, nach: [['bogen_laden', 0.35, 1.1, 0.35]], laden: [['zelle_raus', 0.05, 0.92], ['zelle_rein', 0.72, 0.92], ['bogen_laden', 0.8, 1, 0.7]] },
  // Holtbrand: alte Mechanik
  HR58: { n: 3, laut: 0.98, daempf: 'pistole', dTempo: 0.88, laden: [['rev_auf', 0.1], ['rev_huelsen', 0.24], ['rev_rein', 0.46], ['rev_rein', 0.55, 1.05], ['rev_zu', 0.78], ['hahn', 0.86]] },
  HM32: { n: 3, laut: 0.8, gross: 40, daempf: 'pistole', dTempo: 0.95, laden: [['blech_raus', 0.08], ['blech_rein', 0.65], ['holt_spann', 0.81]] },
  HU38: { n: 3, laut: 0.98, daempf: 'gewehr', dTempo: 0.92, nach: [['hebel_auf', 0.13], ['hebel_zu', 0.48]], laden: [['patrone', 0.11], ['patrone', 0.28, 1.04], ['patrone', 0.44, 0.97], ['patrone', 0.61, 1.02], ['hebel_auf', 0.73], ['hebel_zu', 0.84]] },
  HF16: { n: 2, laut: 1.08, daempf: 'schwer', laden: [['flinte_auf', 0.12], ['flinte_huelsen', 0.23], ['flinte_rein', 0.46], ['flinte_rein', 0.57, 1.06], ['flinte_zu', 0.79], ['hahn', 0.89, 0.92], ['hahn', 0.94]] },
  HL90: { n: 3, laut: 1.08, daempf: 'schwer', dTempo: 0.9, laden: [['block_auf', 0.06], ['flinte_huelsen', 0.24, 0.85], ['block_rein', 0.6], ['block_zu', 0.8], ['hahn', 0.92, 0.88]] },
  HG75: { n: 3, laut: 0.88, daempf: 'schwer', dTempo: 1.05, laden: [['teller_raus', 0.06], ['teller_rein', 0.6], ['mag_raus', 0.76, 0.8], ['holt_spann', 0.83, 0.92]] },
};
const waffe = (id: string): HwWaffe | undefined => HW[id.slice(6)];
/** Klang des Modells; Legenden (HR58L …) teilen ihn mit der gewöhnlichen Ausführung, klingen aber etwas tiefer */
const klang = (W?: HwWaffe) => (W ? KLANG[W.modell] || KLANG[W.modell.replace(/L$/, '')] : undefined);
const legende = (W: HwWaffe) => !KLANG[W.modell];
const gedaempft = (W: HwWaffe) => !!W.wert?.leise || W.aufsaetze.some(a => a.teil === 'schalldaempfer' || a.teil === 'daempfer');
const D_N = 2;      // Fassungen je gedämpftem Schuss
/** Name des Schusses ohne Fassung (s_ka68, d_gewehr), leer: Waffe ohne eigene Klänge. Geht im Koop an die Mitspieler. */
export function hwSchussName(id: string): string {
  const W = waffe(id), K = klang(W); return W && K ? (gedaempft(W) ? 'd_' + K.daempf : 's_' + W.modell.replace(/L$/, '').toLowerCase()) : '';
}
const fassungen = (name: string) => (name[0] === 'd' ? D_N : KLANG[name.slice(2).toUpperCase()]?.n || 0);
const dabei = (K: Klang, gross: boolean) => new Set([...K.laden, ...(K.nach || [])].map(s => s[0]).concat(gross ? 'trommel_rein' : []));

let letzte = -1, uhr: number[] = [];
/** angefangene Mechanik verstummt: Waffe gewechselt, weggesteckt oder Nachladen begonnen */
export function hwStill() { for (const t of uhr) clearTimeout(t); uhr = []; }
function schuss(name: string, vol: number, tempo: number, gruppe: string) {
  const n = fassungen(name); if (!n) return false;
  let i = Math.floor(Math.random() * n); if (i === letzte && n > 1) i = (i + 1) % n;      // nie zweimal dieselbe Fassung hintereinander
  for (let k = 0; k < n; k++) klangDa(`hw_${name}_${k}`);      // alle Fassungen anfordern
  if (!klangDa(`hw_${name}_${i}`)) return false;
  letzte = i; return shotSfx(`hw_${name}_${i}`, vol, tempo * (0.975 + Math.random() * 0.05), undefined, gruppe);
}
/** Aufnahmen der Waffe laden (footgun.ts, sobald sie in der Hand liegt) */
export function hwLaden(id: string) {
  hwStill(); const W = waffe(id), K = klang(W); if (!W || !K) return; const name = hwSchussName(id);
  for (let i = 0; i < fassungen(name); i++) klangDa(`hw_${name}_${i}`); for (const s of dabei(K, !!K.gross && W.mag >= K.gross)) klangDa('hw_' + s);
}
/** eigener Schuss samt Mechanik; false: keine eigenen Klänge oder noch nicht geladen */
export function hwSchussTon(id: string): boolean {
  const W = waffe(id), K = klang(W); if (!W || !K) return false; const leise = gedaempft(W);
  if (!schuss(hwSchussName(id), leise ? 0.6 : K.laut * Math.min(1.15, Math.max(0.6, W.wert?.laerm ?? 1)), leise ? K.dTempo ?? 1 : legende(W) ? 0.94 : 1, 'hw')) return false;
  hwStill(); for (const [n, t, tempo = 1, laut = 1] of K.nach || []) uhr.push(window.setTimeout(() => sfx('hw_' + n, 0.7 * laut, tempo * (0.98 + Math.random() * 0.04)), t * 1000));
  return true;
}
/** Schuss eines Mitspielers; laut 0..1 nach Entfernung */
export function hwFremd(name: unknown, laut: number): boolean {
  return typeof name === 'string' && /^[sd]_[a-z0-9]{2,8}$/.test(name) && schuss(name, (name[0] === 'd' ? 0.45 : 0.85) * laut, 1, 'hw_fremd');
}
/** Schritte des Nachladens; null: keine eigenen Klänge oder noch nicht alle geladen (dann laden die alten Klänge nach) */
export function hwLadeSchritte(id: string): Schritt[] | null {
  const W = waffe(id), K = klang(W); if (!W || !K) return null; const gross = !!K.gross && W.mag >= K.gross;
  let da = true; for (const s of dabei(K, gross)) if (!klangDa('hw_' + s)) da = false; if (!da) return null;
  return gross ? K.laden.map(([n, t, tempo = 1, laut]) => (/_rein$/.test(n) ? ['trommel_rein', t, W.schuss.kind ? 1 : 1.12, 1.1] : [n, t, tempo * 0.94, laut]) as Schritt) : K.laden;
}
export const hwSchrittTon = ([n, , tempo = 1, laut = 1]: Schritt) => sfx('hw_' + n, 0.85 * laut, tempo * (0.98 + Math.random() * 0.04));
export type { Schritt };
