import { G, P } from './state';
import { KA, kasinoDeck, type KRoul, type K3 } from './kasino';
import { sprueche, gespraech, GESPRAECHE, PERSON_TAB, type Person, type Spruch } from '../data/kasinoSprueche';
import { crewAkt, crewDa, crewAbstand, crewRedet, crewDinge, crewRolle } from './kasinoCrew';
import * as K from './kasinoAkte';
import { roFarbe } from '../../server/kasinoRegeln.mjs';
import { BAR, trinkt, nimmGlas, glasAb, trinkWeg } from './trinken';
import { RAUSCH, RAUSCH_GENUG } from './rausch';
import { DRINKS } from './kasinoModelle';
import { crewHooks, angriffKuerzlich } from './crewStimmen';
import { bark, stopBark, hasVoice, rufDauer, rufLaeuft, snd, kasinoMusik } from '../core/audio';
import { kasinoKlang } from '../core/kasinoTon';

// =====================================================================================
// Leben auf dem Spieldeck der „Feierabend“ (docs/kasino.md): Wer sagt wann was, und wer bewegt sich dazu.
//  - Sätze: data/kasinoSprueche.ts. Gibt es eine Aufnahme (v_<id>), läuft sie; sonst steht der Satz still in der Sprechblase.
//  - Höchstens eine Person spricht. Ein wichtigeres Ereignis (Gewinn, Glocke) unterbricht Geplauder, umgekehrt nie.
//  - Jeder Anlass geht seine Sätze in zufälliger Folge durch, bevor sich einer wiederholt.
//  - Während die Geschichte spricht (crewHooks.busy), schweigt das Deck.
// Der Innenraum (interior.ts) zeichnet Blasen, das Terminal (kasinoUi.ts) die Zeile über dem Tisch: beide über lebenHooks.
// =====================================================================================
export const lebenHooks = {
  /** Sprechblase über einer Person des Personals */
  blase: (_tab: string, _text: string, _dauer: number) => {},
  /** Sprechblase über einem Gast in der Nähe; liefert seinen Abstand oder −1 (niemand da). Der Satz wird mit der Stimme gewählt. */
  gast: (_satz: (fem: boolean) => string, _dauer: (text: string) => number): number => -1,
  durchsage: (_text: string, _dauer: number) => {},
};
/** was gerade gesagt wird (für die Zeile im Terminal) */
export const REDE = { tab: '', name: '', text: '', bis: 0 };
const NAME: Record<string, Person> = Object.fromEntries(Object.entries(PERSON_TAB).map(([p, t]) => [t, p as Person]));

const beutel = new Map<string, Spruch[]>(), zuletzt = new Map<string, string>();
function ziehe(p: string, anlass: string): Spruch | null {
  const k = p + ':' + anlass; let b = beutel.get(k);
  if (!b?.length) { b = sprueche(p, anlass).slice(); if (!b.length) return null; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (b.length > 1 && b[b.length - 1].id === zuletzt.get(k)) b.unshift(b.pop()!); beutel.set(k, b); }
  const s = b.pop()!; zuletzt.set(k, s.id); return s;
}
const jetzt = () => performance.now() / 1000, geschaetzt = (t: string) => Math.min(8, Math.max(1.8, 1.1 + t.length * 0.062));

// ---------- Sprechen ----------
let rede = { tab: '', prio: 0, bis: 0, nr: 0 };
const frei = (prio: number) => !crewHooks.busy() && (jetzt() > rede.bis + 0.35 || prio > rede.prio) && (prio > 1 || !rufLaeuft());
async function sag(tab: string, s: Spruch | null, prio: number, danach?: () => void): Promise<boolean> {
  if (!s || !crewDa(tab) || !frei(prio)) return false;
  const nr = rede.nr + 1, d = crewAbstand(tab), laut = d > 14 ? 0 : Math.min(1, 1.15 - d / 13); if (jetzt() < rede.bis) stopBark();
  rede = { tab, prio, bis: jetzt() + 1.2, nr };      // hält den Platz, solange die Aufnahme lädt
  if (hasVoice(s.id) && laut > 0.05 && rufLaeuft()) await new Promise(r => setTimeout(r, 240));      // die unterbrochene Aufnahme klingt aus
  const ruf = hasVoice(s.id) && await bark(s.id, '', laut); if (rede.nr !== nr) return false;
  const dauer = ruf ? rufDauer(s.id) + 0.25 : geschaetzt(s.text); rede.bis = jetzt() + dauer;
  crewRedet(tab, s.text, dauer, ruf, s.geste || undefined); lebenHooks.blase(tab, s.text, dauer + 0.4);
  const p = NAME[tab]; Object.assign(REDE, { tab, name: p[0].toUpperCase() + p.slice(1), text: s.text, bis: performance.now() + dauer * 1000 + 700 });
  if (danach) spaeter(dauer + 0.45, danach);
  return true;
}
const person = (p: Person | string, anlass: string, prio: number) => { const tab = PERSON_TAB[p as Person] || p; return sag(tab, ziehe(NAME[tab], anlass), prio); };

// ---------- Uhr für spätere Schritte ----------
let plan: { t: number; f: () => void }[] = [];
const spaeter = (s: number, f: () => void) => { plan.push({ t: jetzt() + s, f }); };

// ---------- Besuch ----------
let besuche = 0, seit = 0, naechstes = 0, dialogT = 0, durchT = 0, gastT = 0, dlg: number[] = [], drin = false, station: { sector: string } | null = null, tischBilanz = 0, runden: number[] = [], pauseGesagt = false, uebungGesagt = false, spaetGesagt = false, alarmGesagt = false, hausGesagt = false;
const gegruesst = new Set<string>(), nahSeit = new Map<string, number>(), verabschiedet = new Set<string>();
/** Hauskleidung an? (setzt der Innenraum) */
export const lebenIch = { haus: () => false, /** liegen noch Karten der letzten Runde auf dem Filz? (kasinoKarten.ts) */ karten: () => false };
let anT = -1e9;
export function lebenAn(st: { sector: string }) {
  if (jetzt() - anT > 60) besuche++; anT = jetzt();      // der Innenraum kann beim Andocken zweimal gebaut werden
  drin = true; kasinoDeck(true); kasinoMusik(true); station = st; seit = jetzt(); naechstes = seit + 2.5; dialogT = seit + 35 + Math.random() * 25; durchT = seit + 22 + Math.random() * 20; gastT = seit + 12;
  gegruesst.clear(); nahSeit.clear(); verabschiedet.clear(); plan = []; tischBilanz = 0; runden = []; pauseGesagt = uebungGesagt = spaetGesagt = alarmGesagt = hausGesagt = false;
}
export function lebenAus() { trinkWeg(); if (!drin) return; drin = false; kasinoDeck(false); kasinoMusik(false); plan = []; rede.bis = 0; REDE.bis = 0; }
export const lebenLaeuft = () => drin;

const TABS = Object.values(PERSON_TAB);
export function lebenTick(imTerminal: boolean) {
  if (!drin) return; const t = jetzt();
  for (let i = plan.length - 1; i >= 0; i--) if (plan[i].t <= t) { const f = plan[i].f; plan.splice(i, 1); f(); }
  tischWarten(t);
  if (imTerminal || G.mode !== 'walk' || crewHooks.busy()) return;
  // wer steht am nächsten? Wie lange schon?
  let nah = '', d = 4.4; for (const tab of TABS) { const a = crewAbstand(tab); if (a < 4.4 && crewDa(tab)) { if (!nahSeit.has(tab)) nahSeit.set(tab, t); if (a < d) { d = a; nah = tab; } } else if (a > 5.2) { const s = nahSeit.get(tab); nahSeit.delete(tab); if (s && t - s > 9 && gegruesst.has(tab) && !verabschiedet.has(tab) && a < 9 && Math.random() < 0.4) { verabschiedet.add(tab); void person(tab, 'tschuess', 2); } } }
  if (t < naechstes || t < rede.bis + 1) return;
  if (nah) {
    const p = NAME[nah], da = t - (nahSeit.get(nah) || t); let a = '';
    if (!gegruesst.has(nah) && da > 0.5) {
      gegruesst.add(nah);
      if (lebenIch.haus() && !hausGesagt) { a = 'haus'; hausGesagt = true; }
      else if (station && angriffKuerzlich(station.sector) && !alarmGesagt) { a = 'alarm'; alarmGesagt = true; }
      else if (nah === 'barmann' && tischBilanz <= -15) { a = 'trost'; tischBilanz = 0; } else if (nah === 'barmann' && tischBilanz >= 15) { a = 'feier'; tischBilanz = 0; }
      else a = besuche > 1 ? 'wieder' : 'hallo';
    } else if (da > 6) {
      const h = new Date().getHours();
      if (KA.stand?.uebung && !uebungGesagt && sprueche(p, 'uebung').length) { a = 'uebung'; uebungGesagt = true; }
      else if (!pauseGesagt && t - seit > 25 * 60 && sprueche(p, 'pause').length) { a = 'pause'; pauseGesagt = true; }
      else if (!spaetGesagt && (h >= 23 || h < 5)) { a = 'spaet'; spaetGesagt = true; }
      else a = 'ruhe';
    }
    if (a) { naechstes = t + (a === 'ruhe' ? 20 + Math.random() * 16 : 9 + Math.random() * 5); void person(nah, a, a === 'ruhe' ? 1 : 2); return; }
  }
  if (t > dialogT) { dialogT = t + 14; const i = dialogWahl(); if (i >= 0) { dialogT = t + 55 + Math.random() * 45; naechstes = t + 24; dialog(i); return; } }
  if (t > gastT) { gastT = t + 16 + Math.random() * 18; if (gastSagt('satz')) { naechstes = t + 6; return; } gastT = t + 4; }
  if (t > durchT) { durchT = t + 150 + Math.random() * 120; const s = ziehe('durchsage', station && angriffKuerzlich(station.sector) && !alarmGesagt ? 'alarm' : 'satz'); if (s) { naechstes = t + 9; ansage(s); } }
}
function dialogWahl() {      // beide müssen zu sehen sein, die erste Person in Hörweite
  const ok = GESPRAECHE.map((g, i) => [g, i] as const).filter(([g]) => new Set(g.z.map(x => x[0])).size && g.z.every(([p]) => crewDa(PERSON_TAB[p]) && crewAbstand(PERSON_TAB[p]) < 11)).map(x => x[1]); if (!ok.length) return -1;
  let neu = ok.filter(i => !dlg.includes(i)); if (!neu.length) { dlg = dlg.filter(i => !ok.includes(i)); neu = ok; } const i = neu[Math.floor(Math.random() * neu.length)]; dlg.push(i); return i;
}
function dialog(i: number) { const z = gespraech(i); const weiter = (k: number) => { if (k < z.length && drin) void sag(PERSON_TAB[z[k][0]], z[k][1], 1.5, () => weiter(k + 1)); }; weiter(0); }
function gastSagt(anlass: string, prio = 1) {
  if (!frei(prio)) return false; let s: Spruch | null = null; const d = lebenHooks.gast(fem => (s = ziehe(fem ? 'gast_w' : 'gast_m', anlass))?.text || '', geschaetzt); if (d < 0 || !s) return false;
  const x = s as Spruch; rede = { tab: 'gast', prio, bis: jetzt() + geschaetzt(x.text), nr: rede.nr + 1 }; if (hasVoice(x.id)) void bark(x.id, '', Math.min(1, 1.2 - d / 9)); return true;
}
function ansage(s: Spruch, prio = 1) { if (!frei(prio)) return; const nr = rede.nr + 1, d = geschaetzt(s.text) + 1; rede = { tab: 'durchsage', prio, bis: jetzt() + d, nr }; kasinoKlang('gong', 1, 1, () => { snd(784, 0.5, 'sine', 0.03, -4); setTimeout(() => snd(1046, 0.7, 'sine', 0.026, -5), 210); }); spaeter(0.75, () => { if (rede.nr !== nr) return; lebenHooks.durchsage(s.text, d); if (hasVoice(s.id)) void bark(s.id, 'funk', 0.7); }); }

// ---------- Terminals: Kasse, Preise ----------
let offenTab = '';
export function lebenOffen(terminal: string, tisch?: string) {
  offenTab = ['ka_tisch', 'ka_roul', 'ka_blatt'].includes(terminal) ? 'ka_' + tisch : terminal; gegruesst.add(offenTab);
  if (offenTab === 'ka_kasse' || offenTab === 'ka_preise') void person(offenTab, KA.stand?.uebung && !uebungGesagt ? (uebungGesagt = true, 'uebung')  : offenTab === 'ka_kasse' && P.credits < 25 ? 'arm' : 'anrede', 2);
  else if (terminal === 'ka_roul') { roS = 0; void person(offenTab, 'start', 2); }
  else if (terminal === 'ka_tisch') { T.phase = ''; T.start = jetzt(); void person(offenTab, 'start', 2); }
}
export function lebenZu() { if (offenTab.startsWith('ka_t') || offenTab === 'ka_r1') { void person(offenTab, 'auf', 2); T.phase = ''; } offenTab = ''; naechstes = Math.max(naechstes, jetzt() + 8); }
export function lebenKauf(n: number) { crewAkt('ka_kasse', K.herausgeben(), true); spaeter(0.6, () => { void person('ka_kasse', n >= 50 ? 'kaufviel' : 'kauf', 3); }); }
/** Marken zurückgegeben: Ruben zählt nach und bucht */
export function lebenRueck(_n: number) { crewAkt('ka_kasse', K.zaehlen(), true); spaeter(0.4, () => { void person('ka_kasse', 'zurueck', 3); }); }
export function lebenPreis() { crewAkt('ka_preise', K.ueberreichen(), true); spaeter(0.9, () => { void person('ka_preise', 'preis', 3); }); }
/** Absage des Servers: der passende Satz dazu */
export function lebenNein(warum: string) {
  if (offenTab === 'ka_kasse') void person(offenTab, /Pilotenkonto/.test(warum) ? 'uebung' : 'arm', 3);
  else if (offenTab === 'ka_preise') void person(offenTab, /Pilotenkonto/.test(warum) ? 'uebung' : /schon/.test(warum) ? 'schonda' : 'zuwenig', 3);
}
/** ein Schaustück angesehen, für das die Marken noch fehlen */
let zuwenigT = 0;
export const lebenZuwenig = () => { if (jetzt() < zuwenigT) return; zuwenigT = jetzt() + 25; void person('ka_preise', 'zuwenig', 2); };

// ---------- Automaten ----------
export function lebenAuto(wert: number) {
  if (!drin) return;
  if (wert >= 30) {      // die große Glocke: das ganze Deck jubelt
    for (const tab of TABS) spaeter(0.3 + Math.random() * 0.9, () => { crewAkt(tab, Math.random() < 0.5 ? 'klatschen' : 'staunen', true); });
    let n = '', d = 99; for (const tab of TABS) if (crewDa(tab) && crewAbstand(tab) < d && sprueche(NAME[tab], 'auto_gross').length) { d = crewAbstand(tab); n = tab; }
    spaeter(0.5, () => { if (n) void person(n, 'auto_gross', 5); }); spaeter(4.8, () => { gastSagt('glocke', 4); }); spaeter(9, () => { const s = ziehe('durchsage', 'glocke'); if (s) ansage(s, 4); });
  } else if (wert > 1 && Math.random() < 0.4) {
    const l = TABS.filter(tab => crewDa(tab) && crewAbstand(tab) < 12 && sprueche(NAME[tab], 'auto_gut').length), tab = l[Math.floor(Math.random() * l.length)];
    spaeter(0.6, () => { if (!tab || Math.random() < 0.35 ? !gastSagt('jubel', 2) && !!tab : true) if (tab) void person(tab, 'auto_gut', 2); });
  }
}

// ---------- Kartentisch: Hände und Sätze folgen dem Stand vom Server ----------
const T = { phase: '', runde: 0, karten: [] as number[], geber: 0, e: 0, start: 0, dranSeit: 0, gewartet: false, gefragt: false };
export function lebenTisch() {
  const s = KA.tisch; if (!drin || !s || !offenTab.startsWith('ka_t')) return;
  const tab = 'ka_' + s.id, h = s.plaetze.map(p => p?.h.length || 0), ich = s.plaetze.find(p => p?.ich && !p.weg), neu = s.phase !== T.phase || s.runde !== T.runde, t = jetzt();
  if (neu && T.phase === 'ende' && s.phase !== 'ende' && lebenIch.karten()) crewAkt(tab, K.tempo(K.einsammeln(), 0.7), true);
  if (neu && s.phase === 'spiel') {      // zwei Karten je Spieler, zwei für die Bank
    const sitze = h.map((n, i) => (n ? i : -1)).filter(i => i >= 0); const raeum = lebenIch.karten() ? [K.tempo(K.einsammeln(), 0.55)] : []; crewAkt(tab, [...raeum, K.geben([...sitze, -1, ...sitze, -1])], true); T.gefragt = false;
  } else if (s.phase === 'spiel') { h.forEach((n, i) => { if (n > (T.karten[i] || 0)) crewAkt(tab, K.geben([i]), true); }); if (ich && ich.e > T.e && T.e > 0) void person(tab, 'doppelt', 3); }
  if (neu && s.phase === 'ende') {
    const l = [K.aufdecken()]; if (s.geber.length > 2) l.push(K.geben(Array(s.geber.length - 2).fill(-1)));
    const i = s.plaetze.indexOf(ich || null), warte = 0.5 + Math.max(0, s.geber.length - 1) * 0.42;
    if (ich?.e) l.push(ich.zahl > ich.e ? K.auszahlen(i) : ich.zahl === ich.e ? K.klopfen() : K.einziehen(i)); l.push(K.tempo(K.einsammeln(), 0.8)); crewAkt(tab, l, true);
    if (ich?.e) { const diff = ich.zahl - ich.e; tischBilanz += diff; runden.push(Math.sign(diff)); const serie = (v: number) => runden.length >= 3 && runden.slice(-3).every(x => x === v);
      let a = ich.art === 'siebzehnvier' ? 'blatt21' : ich.art === 'ueberkauft' ? 'ueber' : ich.art === 'gleich' ? 'gleich' : diff > 0 ? (serie(1) ? (runden = [], 'serie') : s.gw > 21 ? 'bankueber' : ich.e >= 20 ? 'gross' : 'gewinn') : serie(-1) ? (runden = [], 'pech') : 'verlust';
      if (!sprueche(NAME[tab], a).length) a = 'gewinn'; spaeter(warte, () => { void person(tab, a, 3); }); if (diff >= 20) spaeter(warte + 4, () => { gastSagt('jubel', 2); }); }
  }
  if (s.phase === 'spiel' && s.dran >= 0 && s.plaetze[s.dran] === ich) { if (!T.dranSeit || neu || h.some((n, i) => n !== T.karten[i])) { T.dranSeit = t; T.gewartet = false; } } else T.dranSeit = 0;
  Object.assign(T, { phase: s.phase, runde: s.runde, karten: h, geber: s.geber.length, e: ich?.e || 0 }); if (neu) T.start = t;
}
function tischWarten(t: number) {
  if (!offenTab.startsWith('ka_t') || !T.phase) return;
  if (T.dranSeit && !T.gewartet && t - T.dranSeit > 8) { T.gewartet = true; void person(offenTab, 'warten', 2); }
  if (T.phase === 'setzen' && !T.e && !T.gefragt && t - T.start > 5 && t > rede.bis + 1) { T.gefragt = true; void person(offenTab, 'einsatz', 2); }
}

// ---------- Roulette und Tisch A3 ----------
let roS = 0;      // Verlustrunden in Folge
const ZEHN = ['', '', 'zwanzig', 'dreißig'], EINS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const wort = (n: number) => { const w = n < 20 ? EINS[n] : n % 10 ? (n % 10 === 1 ? 'ein' : EINS[n % 10]) + 'und' + ZEHN[Math.floor(n / 10)] : ZEHN[n / 10]; return w[0].toUpperCase() + w.slice(1); };
/** neue Meldung vom Roulettetisch: Enzo wirft die Kugel und sagt an, auch wenn man nur zusieht */
export function lebenRoulette(vor: KRoul | null) {
  const R = KA.ro, tab = 'ka_r1'; if (!drin || !R || !vor || vor.phase === R.phase) return; const dabei = offenTab === tab, ich = R.plaetze.find(p => p.ich);
  if (!dabei && crewAbstand(tab) > 7) return;
  if (R.phase === 'rollt') { crewAkt(tab, K.kugelWerfen(), true); if (dabei || Math.random() < 0.5) spaeter(1.6, () => { void person(tab, 'zu', dabei ? 3 : 1); }); }
  else if (R.phase === 'ende') {
    const z = R.zahl, f = roFarbe(z), text = `${wort(z)}${f === 'null' ? '.' : f === 'rot' ? ', Rot.' : ', Schwarz.'}`; if (dabei || Math.random() < 0.6) void sag(tab, { id: 'ka_enzo_zahl' + z, text, regie: '', geste: '' }, dabei ? 3 : 1);
    if (ich?.e) { const d = ich.zahl - ich.e; tischBilanz += d; crewAkt(tab, d > 0 ? K.auszahlen(1) : K.einziehen(1), true); roS = d < 0 ? roS + 1 : 0; const a = ich.zahl >= ich.e * 9 && d > 0 ? 'gross' : d > 0 ? 'gewinn' : roS >= 4 ? (roS = 0, 'pech') : 'verlust'; if (d > 0 || a === 'pech' || Math.random() < 0.4) spaeter(2.6, () => { void person(tab, a, 3); }); if (a === 'gross') spaeter(5, () => { gastSagt('jubel', 2); }); }
  } else if (R.phase === 'setzen' && dabei && Math.random() < 0.5) void person(tab, 'einsatz', 2);
}
/** neue Meldung vom Tisch A3: Zehn Treffer in Folge feiert das ganze Deck */
export function lebenA3(vor: K3 | null) {
  const A = KA.a3; if (!drin || !A || !vor || A.phase !== 'zeigt' || vor.phase === 'zeigt') return; const sieger = A.plaetze.find(p => p.art === 'voll');
  if (sieger) { for (const tab of TABS) spaeter(0.3 + Math.random() * 0.9, () => { crewAkt(tab, Math.random() < 0.5 ? 'klatschen' : 'staunen', true); }); spaeter(1.2, () => { ansage({ id: 'ka_durchsage_a3voll', text: `Am Tisch A3 ist das Blatt voll! Zehn Treffer in Folge, tausendvierundzwanzigfach für ${sieger.ich ? P.name || 'dich' : sieger.n}!`, regie: '', geste: '' }, 4); }); spaeter(3, () => { gastSagt('glocke', 4); }); }
  else if (A.plaetze.some(p => p.art === 'treffer' && p.stufe >= 6)) spaeter(0.6, () => { gastSagt('jubel', 2); });
}

// ---------- Bar: bestellen, zusehen, trinken ----------
let barBis = 0, getrunken = 0;
BAR.bestelle = i => {
  const g = crewDinge('barmann'); if (!g || !crewDa('barmann') || jetzt() < barBis) return; let d = DRINKS[i], genug = false; if ((d.staerke || 0) > 0 && RAUSCH.pegel > RAUSCH_GENUG) { i = WASSER; d = DRINKS[i]; genug = true; }      // Bosse passt auf: jetzt gibt es Wasser
  const giesst = !!d.flasche || i === WASSER, servt = giesst ? 5.0 : 7.0; g.wunsch = i; crewAkt('barmann', giesst ? K.einschenken() : K.mixen(), true); barBis = jetzt() + servt + 0.6; naechstes = barBis + 14; getrunken++;
  if (genug) void person('barmann', 'genug', 3); spaeter(servt + 0.3, () => { if (!genug) void person('barmann', 'drink' + i, 3); });
};
const WASSER = DRINKS.findIndex(d => d.id === 'wasser');
export const barLabel = (name: string) => (BAR.karte ? '' : trinkt() ? 'Glas abstellen' : crewDinge('barmann')?.drink ? 'Getränk nehmen' : jetzt() < barBis ? `${name} mixt gerade` : `${name} · Etwas zu trinken bestellen`);
export function barAct() {
  const g = crewDinge('barmann'); if (!g || !crewDa('barmann')) return false;
  if (trinkt()) { glasAb(); return true; }
  if (g.drink) { const t = g.nimmDrink(); if (t) nimmGlas(t); return true; }
  if (jetzt() < barBis) return true;
  gegruesst.add('barmann'); BAR.karte = true; naechstes = jetzt() + 12; void person('barmann', getrunken ? 'nochmal' : 'anrede', 3); return true;
}
/** für Tests */
export const lebenTest = { sag: person, dialog, plan: () => plan, rede: () => rede, T };
