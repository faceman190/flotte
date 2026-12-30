// =====================================================================================
// Spieldeck der „Feierabend“, Seite des Spielers (docs/kasino.md). Oberfläche: src/ui/kasinoUi.ts, Rechnung: server/kasino.mjs.
//
// Mit Verbindung entscheidet der Server über alles (Zufall, Karten, Einsätze, Markenstand). Diese Datei schickt Wünsche und
// merkt sich, was zurückkommt. Ohne Verbindung läuft dieselbe Rechnung hier im Browser, dann aber nur mit Übungsmarken: Sie sind nichts
// wert, werden nicht gespeichert, und die Kasse und der Preisschalter bleiben zu. Dasselbe gilt online für Piloten ohne Konto.
//
// Credits liegen im Spielstand und damit beim Spieler. Der Server zählt deshalb je Konto mit, wie viele Credits er für Marken je verlangt
// hat (cr). Der Spielstand merkt sich, wie viel davon schon abgezogen ist (P.kasino.gezahlt); bei jeder Meldung wird der Rest abgezogen.
// So kostet jede Marke genau einmal, auch wenn das Fenster direkt nach dem Kauf zugeht.
// =====================================================================================
import { P, saveGame } from './state';
import { addItem, canAdd, canStore, inSpind } from './inventory';
import { gearDef } from '../data/gear';
import { kasino } from '../../server/kasino.mjs';
import { PREIS, MARKE_CR } from '../../server/kasinoRegeln.mjs';
import { kasinoKlang } from '../core/kasinoTon';

export interface KStand { m: number; cr: number; uebung: boolean; st: string[]; z: { n: number; e: number; g: number } }
export interface KPlatz { n: string; u: boolean; ich: boolean; e: number; h: string[]; w: number; weich: boolean; st: string; art: string; zahl: number; weg: boolean }
export interface KTisch { id: string; phase: 'setzen' | 'spiel' | 'ende'; runde: number; rest: number; dran: number; geber: string[]; gw: number; plaetze: (KPlatz | null)[]; t: number }      // t: Ankunft (performance.now)
/** Roulette: f = Feld → Marken (server/kasinoRegeln.mjs RO_FELDER), i = Nummer des Platzes (Farbe), alt = es gibt Einsätze zum Wiederholen */
export interface KRPlatz { n: string; u: boolean; ich: boolean; i: number; weg: boolean; e: number; f: Record<string, number>; zahl: number; fertig: boolean; alt: boolean }
export interface KRoul { phase: 'ruhe' | 'setzen' | 'rollt' | 'ende'; runde: number; rest: number; zahl: number; verlauf: number[]; plaetze: KRPlatz[]; t: number }
/** 1024 am Tisch A3: stufe = Treffer in Folge, art = letztes Ergebnis (treffer, weg, raus, voll, zurueck) */
export interface K3Platz { n: string; u: boolean; ich: boolean; i: number; weg: boolean; e: number; stufe: number; wahl: '' | 'A' | '3'; art: string; zahl: number }
export interface K3 { phase: 'ruhe' | 'wahl' | 'wurf' | 'zeigt'; runde: number; rest: number; seite: 'A' | '3'; blatt: { n: string; s: number; t: number }[]; plaetze: K3Platz[]; t: number }
export interface KZug { felder: number[]; wert: number; e: number; zahl: number; m: number }

export const KA = {
  stand: null as KStand | null,
  tisch: null as KTisch | null,
  /** die großen Tische: Stand für alle auf dem Deck, auch für Zuschauer */
  ro: null as KRoul | null,
  a3: null as K3 | null,
  /** Art der Verbindung, zu der stand und tisch gehören: 'S:<Konto>' oder 'S:' (Gast) am Server, 'L' hier im Browser */
  art: '',
};
// Verbindung nach außen: net.ts setzt online/konto/send, die Oberfläche setzt zug/neu/nein
export const kasinoNet = { online: () => false, konto: () => null as string | null, send: (_m: object) => {} };
export const kasinoHooks = {
  neu: () => {},                                 // Stand oder Tisch hat sich geändert
  zug: (_z: KZug) => {},                         // Ergebnis des Automaten
  text: (_t: string, _gut: boolean) => {},       // Meldung für den Spieler
  gekauft: (_n: number) => {}, zurueck: (_n: number) => {}, preis: () => {}, nein: (_warum: string) => {}, tisch: () => {}, roul: (_vor: KRoul | null) => {}, a3: (_vor: K3 | null) => {},      // für die Leute an Kasse und Tisch (kasinoLeben.ts)
};

// ---------- Übungsspiel im Browser ----------
const wuerfel = (n: number) => {      // gleichverteilt: Werte über dem letzten vollen Vielfachen von n werden verworfen
  const a = new Uint32Array(1), max = Math.floor(0x100000000 / n) * n;
  do crypto.getRandomValues(a); while (a[0] >= max);
  return a[0] % n;
};
const ICH = {};
let lokal: any = null;
const lokalesSpiel = () => (lokal ||= kasino({
  zufall: wuerfel, senden: (_c: object, m: any) => { if (KA.art === 'L') empfang(m); }, konto: () => null, name: () => P.name || 'Pilot', hier: () => true,
  laden: async () => null, speichern: async () => {},
}));

/** Passt die Verbindung noch zum gemerkten Stand? Sonst neu anfangen und den Stand anfordern (Verbindung weg oder wieder da, An- und Abmelden) */
export function kasinoPflege() {
  const art = kasinoNet.online() ? 'S:' + (kasinoNet.konto() || '') : 'L';
  if (art === KA.art) return false;
  if (KA.art === 'L') lokal?.weg(ICH);
  KA.art = art; KA.stand = null; KA.tisch = null; KA.ro = null; KA.a3 = null; schauT = -1e9;
  schicken({ a: 'stand' });
  kasinoHooks.neu();
  return true;
}
function schicken(m: object) {
  if (KA.art === 'L') void lokalesSpiel().nachricht(ICH, m); else kasinoNet.send({ t: 'ka', ...m });
}
// An Bord sieht jeder die großen Tische. Der Server nimmt Zuschauer erst an, wenn er weiß, dass sie angedockt sind; bis etwas kommt, noch einmal fragen
let anBord = false, schauT = -1e9;
export function kasinoDeck(an: boolean) { if (an === anBord) return; anBord = an; if (an) { schauT = -1e9; return; } if (KA.art) schicken({ a: 'schau', an: false }); KA.ro = null; KA.a3 = null; }
export function kasinoDeckPflege() { if (!anBord) return; const t = performance.now(); if (t - schauT < 1500) return; schauT = t; kasinoPflege(); if (KA.ro && KA.a3) return; schicken({ a: 'schau', an: false }); schicken({ a: 'schau', an: true }); }
/** Wunsch an das Spieldeck: stand, kauf {n}, zurueck {n}, frisch, auto {e}, sitz {id, p}, setz {e}, karte, halt, doppelt, auf, preis {id};
 *  Roulette: rsetz {f, n}, rzurueck, rweg, rnoch, rfertig; Tisch A3: a3setz {e}, a3wahl {s}, a3raus */
export function wunsch(m: { a: string; [k: string]: unknown }) { kasinoPflege(); schicken(m); }

// ---------- Antworten ----------
export function empfang(m: any) {
  if (m.a === 'stand') {
    KA.stand = { m: +m.m || 0, cr: +m.cr || 0, uebung: !!m.uebung, st: Array.isArray(m.st) ? m.st : [], z: m.z || { n: 0, e: 0, g: 0 } };
    if (!KA.stand.uebung) abgleich(KA.stand);
    if (m.gekauft || m.zurueck) kasinoKlang('kasse');
    if (m.gekauft) kasinoHooks.gekauft(+m.gekauft);
    if (m.gekauft) kasinoHooks.text(`${m.gekauft} Marken für ${(m.gekauft * MARKE_CR).toLocaleString('de-DE')} Credits.`, true);
    if (m.zurueck) { kasinoHooks.zurueck(+m.zurueck); kasinoHooks.text(`${(+m.zurueck).toLocaleString('de-DE')} Marken zurückgegeben: +${(m.zurueck * MARKE_CR).toLocaleString('de-DE')} Credits.`, true); }
    if (m.neu && PREIS[m.neu]) {
      const p = PREIS[m.neu]; kasinoHooks.preis();
      const wo = p.art === 'kleid' ? ausgeben(p.id) : p.art === 'lack' ? 'Du trägst ihn an jedem Hangar-Terminal kostenlos auf.' : P.quartier ? 'Das Stück steht ab jetzt in deinem Quartier.' : 'Sobald du ein Quartier auf der Bastion hast, steht das Stück dort.';
      kasinoHooks.text(`${p.n} gehört dir. ${wo}`, true);
    }
  } else if (m.a === 'tisch') { KA.tisch = m.plaetze?.some((s: KPlatz | null) => s?.ich && !s.weg) ? { ...m, t: performance.now() } : null; kasinoHooks.tisch(); }
  else if (m.a === 'roul') { if (!anBord) return; const vor = KA.ro; KA.ro = { ...m, t: performance.now() }; kasinoHooks.roul(vor); }
  else if (m.a === 'a3') { if (!anBord) return; const vor = KA.a3; KA.a3 = { ...m, t: performance.now() }; kasinoHooks.a3(vor); }
  else if (m.a === 'auto') { if (KA.stand) KA.stand.z = { n: KA.stand.z.n + 1, e: KA.stand.z.e + m.e, g: KA.stand.z.g + m.zahl }; kasinoHooks.zug(m); return; }
  else if (m.a === 'nein') { if (KA.stand) { kasinoHooks.nein(String(m.warum || '')); kasinoHooks.text(String(m.warum || ''), false); } }      // ohne Stand fragt die Oberfläche gleich noch einmal
  kasinoHooks.neu();
}
// Credits nachziehen und die eigenen Schaustücke in den Spielstand übernehmen (dort braucht sie der Hangar und das Quartier, auch ohne Verbindung)
function abgleich(s: KStand) {
  const wer = kasinoNet.konto() || '', k = P.kasino, alt = JSON.stringify(k);
  if (!k || k.wer !== wer) P.kasino = { wer, gezahlt: s.cr, st: s.st.slice() };      // erster Besuch oder anderer Spielstand: Früheres ist schon bezahlt
  else {
    const offen = s.cr - k.gezahlt;
    if (offen) P.credits = Math.max(0, P.credits - offen);      // unter null: zurückgegebene Marken, es kommt etwas dazu
    k.gezahlt = s.cr; k.st = s.st.slice();
  }
  if (JSON.stringify(P.kasino) !== alt) saveGame();
}

// ---------- Schaustücke ----------
export const eigene = (): string[] => P.kasino?.st || [];
export const hat = (id: string) => eigene().includes(id);
/** Lacke, die der Pilot im Hangar auftragen darf (Namen wie in models/kasinoLack.ts) */
export const eigeneLacke = (): string[] => eigene().map(id => PREIS[id]?.lack).filter(Boolean);
/** Liegt ein Kleidungsstück irgendwo beim Piloten? */
export const kleidDa = (id: string) => { const g = PREIS[id]?.ding; return !!g && (Object.values(P.gear || {}).includes(g) || P.inv.some(i => i.id === g) || (P.locker || []).some(i => i.id === g)); };
/** Kleidungsstück ausgeben: in den Rucksack, sonst in den Spind. Verlorenes gibt der Preisschalter kostenlos noch einmal aus */
export function ausgeben(id: string): string {
  const g = PREIS[id]?.ding, d = g && gearDef(g); if (!d) return '';
  if (kleidDa(id)) return 'Das Stück hast du schon bei dir.';
  if (canAdd(g)) { addItem(g, 1); saveGame(); return 'Es liegt in deinem Rucksack.'; }
  if (canStore(g)) { inSpind(g); saveGame(); return 'Der Rucksack ist voll, es liegt in deinem Spind.'; }
  return 'Rucksack und Spind sind voll. Mach Platz und hol es dir hier am Preisschalter ab.';
}
