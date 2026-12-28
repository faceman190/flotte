// =====================================================================================
// Terminals des Spieldecks auf der „Feierabend“ (docs/kasino.md): Markenkasse, Automat, Kartentisch, Preisschalter.
// Rahmen, Kopf und Klickweg kommen von ui/dock.ts; hier stehen nur die vier Inhalte. Gerechnet wird auf dem Server (game/kasino.ts).
// Alle Regeln und Chancen auf den Tafeln werden aus denselben Zahlen gebildet, mit denen der Server spielt (server/kasinoRegeln.mjs).
// =====================================================================================
import { esc, fmtN } from '../core/util';
import { snd, sfx } from '../core/audio';
import { P } from '../game/state';
import { SHIPS } from '../data/ships';
import { gearDef } from '../data/gear';
import { trachtOf } from '../game/avatar';
import { KA, kasinoNet, kasinoHooks, kasinoPflege, wunsch, hat, kleidDa, ausgeben, type KZug, type KPlatz } from '../game/kasino';
import { kLackPasst } from '../models/kasinoLack';
import { buildStueck } from '../models/kasinoStuecke';
import { showModel, showShip, hideShip } from './shipPreview';
import { showItem, hideItem } from './teilPreview';
import { symbolSvg } from './kasinoSymbole';
import { neonFest } from '../game/neon';
import { BLICK } from '../game/kasinoBlick';
import { REDE, lebenOffen, lebenZu, lebenKauf, lebenPreis, lebenNein, lebenAuto, lebenTisch, lebenZuwenig } from '../game/kasinoLeben';
import { MARKE_CR, TAGESLIMIT, UEBUNG, WALZE, AUTO_EINSATZ, AUTO_DREI, AUTO_ZWEI, autoQuote, TISCH_EINSATZ, TISCH_VORTEIL, FAUST_VORTEIL, PREISE, SYMBOLE } from '../../server/kasinoRegeln.mjs';

export type KaTab = 'ka_kasse' | 'ka_auto' | 'ka_tisch' | 'ka_preise';
export const KA_N: Record<KaTab, string> = { ka_kasse: 'Markenkasse', ka_auto: 'Automat', ka_tisch: 'Kartentisch', ka_preise: 'Preisschalter' };
export const KA_T: Record<KaTab, string> = { ka_kasse: 'Markenkasse · Credits gegen Marken', ka_auto: 'Automat · Schichtglocke', ka_tisch: 'Kartentisch · Siebzehn und Vier', ka_preise: 'Preisschalter · Marken gegen Schaustücke' };
export const kaUi = { malen: () => {} };      // Terminal neu zeichnen (ui/dock.ts)
interface View { k: string; cols: string; h: string }

let offen: KaTab | null = null, tisch = 't1', kaufT = -1e9;      // kaufT: Doppelklick an der Kasse kauft nur einmal
const proz = (v: number, n = 1) => (v * 100).toFixed(n).replace('.', ',') + ' %';
const kpi = (label: string, value: string) => `<div><p class="lb">${label}</p><b>${value}</b></div>`;
const line = (a: string, b: string, cls = '') => `<div class="ln"><span>${a}</span><b class="${cls}">${b}</b></div>`;
const marken = (n: number) => `${fmtN(n)} ${n === 1 ? 'Marke' : 'Marken'}`;
const kopf = (m = KA.stand?.m) => kpi(KA.stand?.uebung ? 'Übungsmarken' : 'Marken', m === undefined ? '…' : fmtN(m)) + kpi('Credits', `${fmtN(P.credits)} Cr`);
// Übungsspiel erklären: einmal ausführlich an der Kasse, sonst als kurzer Kasten
const uebungBox = () => !KA.stand?.uebung ? '' : `<div class="box"><p class="lb acc">Übungsspiel</p><p>${kasinoNet.online() ? 'Du spielst ohne Pilotenkonto.' : 'Keine Verbindung zum Server.'} Diese Marken sind nichts wert und werden nicht gespeichert.</p>
  <button data-a="kafrisch" ${KA.stand.m < UEBUNG ? '' : 'disabled'}>Auf ${UEBUNG} auffüllen</button></div>`;

// ---------- Öffnen, Schließen, Pflege ----------
let gefragt = 0;
export function kaAuf(t: KaTab, sub?: string) {
  offen = t; if (sub) tisch = sub; gefragt = performance.now(); BLICK.tab = t === 'ka_auto' ? '' : t === 'ka_tisch' ? 'ka_' + tisch : t; BLICK.fenster = null;
  kasinoPflege(); lebenOffen(t, tisch);
  wunsch({ a: 'stand' });
  if (t === 'ka_tisch') wunsch({ a: 'sitz', id: tisch });
}
export function kaZu() {
  lebenZu(); redeZeile();
  if (offen === 'ka_tisch') { wunsch({ a: 'auf' }); KA.tisch = null; }
  offen = null; zug = null; BLICK.tab = ''; hideShip(); hideItem();
}
// Fenster im Terminal (.kaF): Dahinter steht die Person, die Kamera richtet sich danach aus
function fenster() { const r = document.querySelector('#dockCard .kaF')?.getBoundingClientRect(); BLICK.fenster = offen && r && r.height > 60 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; }
addEventListener('resize', fenster);
// Was Geber, Kasse oder Gäste sagen, während das Terminal die Sprechblase verdeckt: eine Zeile am oberen Rand
function redeZeile() {
  let e = document.getElementById('kaRede'); const an = !!offen && REDE.bis > performance.now();
  if (!e) { if (!an) return; e = document.createElement('div'); e.id = 'kaRede'; document.body.appendChild(e); }
  if (an) { const h = `<b>${esc(REDE.name)}</b><span>„${esc(REDE.text)}“</span>`; if (e.innerHTML !== h) e.innerHTML = h; }
  // Mit Fenster steht der Satz rechts neben der Person (am Tisch liegen links die Karten der Bank). Am Preisschalter ist es dafür zu schmal: dort links davor
  const f = BLICK.fenster; if (an && f) { const eng = offen === 'ka_preise', b = eng ? 340 : f.w * 0.31; Object.assign(e.style, eng ? { left: `${f.x - b - 30}px`, top: `${f.y + 16}px`, bottom: 'auto', width: `${b}px` } : { left: `${f.x + f.w - b - 20}px`, top: 'auto', bottom: `${innerHeight - f.y - f.h + 14}px`, width: `${b}px` }); } else if (an) e.removeAttribute('style');
  if (an) e.classList.toggle('imF', !!f); e.classList.toggle('an', an);
}
setInterval(() => {
  redeZeile();
  if (!offen) return;
  if (kasinoPflege() && offen === 'ka_tisch') wunsch({ a: 'sitz', id: tisch });      // Verbindung weg oder wieder da: am selben Tisch neu hinsetzen
  // Noch kein Stand: Der Server lehnt ab, solange er nicht weiß, dass man an Bord ist (kurz nach dem Laden oder einer Trennung). Dann nachfragen
  if (!KA.stand && performance.now() - gefragt > 1200) { gefragt = performance.now(); wunsch({ a: 'stand' }); if (offen === 'ka_tisch') wunsch({ a: 'sitz', id: tisch }); }
  const el = document.getElementById('kaUhr'), T = KA.tisch;
  if (el && T) el.textContent = String(Math.max(0, Math.ceil((T.rest - (performance.now() - T.t)) / 1000)));
}, 250);
// Mehrere Meldungen kurz hintereinander (Tisch und Stand) ergeben ein Bild
let bald = 0;
const neuZeichnen = (ms = 0) => { if (ms) { setTimeout(() => { if (offen) kaUi.malen(); }, ms); return; } if (!bald) bald = window.setTimeout(() => { bald = 0; if (offen) kaUi.malen(); }, 0); };
kasinoHooks.gekauft = lebenKauf; kasinoHooks.preis = lebenPreis; kasinoHooks.nein = lebenNein; kasinoHooks.tisch = lebenTisch;
kasinoHooks.neu = () => { if (offen) { tischToene(); neuZeichnen(); } };

// ---------- Kasse ----------
function vKasse(): View {
  const s = KA.stand;
  if (!s) return warten();
  if (s.uebung) return { k: kopf(), cols: 'minmax(0,1fr) 400px', h: `<section class="kaS2"><div class="kaF"></div><div class="pn"><h3>Üben kostet nichts</h3><p>${kasinoNet.online()
    ? 'Echte Marken gibt es nur mit Pilotenkonto. Der Server führt den Markenstand, damit niemand ihn fälschen kann, und dafür muss er dich wiedererkennen. Ein Konto ist kostenlos: Hauptmenü, „Mehrspieler“.'
    : 'Echte Marken gibt es nur mit Verbindung zum Server. Er führt den Markenstand, damit niemand ihn fälschen kann.'}</p>
    <p>An den Automaten und Kartentischen kannst du trotzdem spielen. Du bekommst ${UEBUNG} Übungsmarken und füllst sie auf, so oft du willst. Regeln und Chancen sind dieselben.</p>
    <div class="tiles"><div><p class="lb">Übungsmarken</p><b class="mo">${fmtN(s.m)}</b></div><div><p class="lb">Wert</p><b class="mo">keiner</b></div><div><p class="lb">Gespeichert</p><b class="mo">nein</b></div></div>
    <div class="act"><button class="pri big" data-a="kafrisch" ${s.m < UEBUNG ? '' : 'disabled'}><span>Übungsmarken auffüllen</span><span class="mo">auf ${UEBUNG}</span></button></div></div></section>${regelnKasse()}` };
  const kann = Math.min(s.rest, Math.floor(P.credits / MARKE_CR));
  const st = [10, 20, 50, 100].filter(n => n < s.rest);
  return { k: kopf(), cols: 'minmax(0,1fr) 400px', h: `<section class="kaS2"><div class="kaF"></div><div class="pn"><h3>Marken kaufen</h3><p>Eine Marke kostet ${MARKE_CR} Credits. Damit spielst du an Bord, oder du tauschst sie am Preisschalter gleich gegen ein Schaustück.</p>
    <div class="tiles"><div><p class="lb">Deine Marken</p><b class="mo">${fmtN(s.m)}</b></div><div><p class="lb">Heute gekauft</p><b class="mo">${s.heute} von ${TAGESLIMIT}</b></div><div><p class="lb">Heute noch</p><b class="mo">${s.rest}</b></div></div>
    <div class="br wide"><i style="width:${Math.round(s.heute / TAGESLIMIT * 100)}%"></i></div>
    ${s.rest ? `<div class="kaK">${[...st, s.rest].map(n => `<button data-a="kakauf" data-n="${n}" ${n <= kann ? '' : 'disabled'}><b>${n}</b><span>${n === s.rest ? 'der Rest für heute' : 'Marken'}</span><span class="mo">${fmtN(n * MARKE_CR)} Cr</span></button>`).join('')}</div>
      ${kann < st[0] ? '<p class="dn">Dafür reichen deine Credits nicht.</p>' : ''}`
      : '<div class="box"><p class="lb acc">Schluss für heute</p><p>Mehr als ' + TAGESLIMIT + ' Marken gibt die Kasse je Pilot und Tag nicht aus. Um Mitternacht (deutsche Zeit) geht es weiter. Marken, die du noch hast, kannst du weiter benutzen.</p></div>'}
    <p class="kaBi"><span class="lb">Deine Bilanz</span><span>Runden <b class="mo">${fmtN(s.z.n)}</b></span><span>gesetzt <b class="mo">${fmtN(s.z.e)}</b></span><span>zurück <b class="mo">${fmtN(s.z.g)}</b></span><span>unterm Strich <b class="mo ${s.z.g >= s.z.e ? '' : 'dn'}">${s.z.g - s.z.e > 0 ? '+' : s.z.g < s.z.e ? '−' : ''}${fmtN(Math.abs(s.z.g - s.z.e))}</b></span></p></div></section>${regelnKasse()}` };
}
const regelnKasse = () => `<aside class="pn deep"><p class="lb">Hausordnung</p><div>${line('Kurs', `1 Marke = ${MARKE_CR} Cr`)}${line('Je Pilot und Tag', `${TAGESLIMIT} Marken`)}${line('Marken zurück in Credits', 'nie')}${line('Echtes Geld', 'nirgends')}</div>
  <div class="box"><p class="lb acc">Ehrlich gesagt</p><p>Auf Dauer behält das Haus etwas: am Automaten rund ${Math.round((1 - QUOTE.quote) * 100)} von 100 gesetzten Marken, am Kartentisch bei klugem Spiel rund eine. Spiel, weil es Spaß macht, nicht um reicher zu werden.</p></div>
  <div class="box"><p class="lb acc">Ohne Spiel</p><p>Jedes Schaustück hat einen festen Preis in Marken. Du kannst es kaufen, ohne ein einziges Mal zu setzen.</p></div>
  <p class="hint end">Die Chancen hängen an jedem Automaten und Tisch aus. Gezogen wird vom Rechner des Schiffs, nicht von deinem.</p></aside>`;
const warten = (): View => ({ k: '', cols: 'minmax(0,1fr)', h: '<section class="pn"><h3>Einen Moment</h3><p class="hint">Der Rechner an Bord sucht dein Markenkonto …</p></section>' });

// ---------- Automat ----------
const QUOTE = autoQuote();
const ZELLE = 96, N = WALZE.length;
let autoE = 1;
// ein Zug: Start sofort beim Drücken, die Walzen drehen, bis der Server die Felder nennt, dann laufen sie nacheinander darauf aus
interface Zug { t0: number; von: number[]; ziel: KZug | null; lauf: { t: number; d: number; p: number; weg: number }[] | null; steht: number }
let zug: Zug | null = null, stehen = [3, 9, 14], letzt: KZug | null = null, raf = 0;
const TEMPO = 34, AUS = 8;      // Felder je Sekunde, Felder im Auslauf
function lage(i: number, now: number): number {
  if (!zug) return stehen[i];
  const l = zug.lauf?.[i];
  if (!l || now < l.t) return zug.von[i] - TEMPO * Math.max(0, now - zug.t0) / 1000;
  const s = Math.min(1, (now - l.t) / l.d);
  return l.p - l.weg * (1 - (1 - s) ** 3);
}
const mod = (a: number) => ((a % N) + N) % N;
function dreh() {
  if (zug || !KA.stand || KA.stand.m < autoE) return;
  letzt = null; zug = { t0: performance.now(), von: stehen.slice(), ziel: null, lauf: null, steht: 0 };
  sfx('ui_confirm', 0.3, 0.7, () => snd(180, 0.12, 'square', 0.03, -60));
  wunsch({ a: 'auto', e: autoE });
  const meiner = zug;
  setTimeout(() => { if (zug === meiner && !zug.ziel) { zug = null; stehen = stehen.map(mod); neuZeichnen(); } }, 6000);      // keine Antwort: Walzen anhalten, der Stand kommt neu
  cancelAnimationFrame(raf); raf = requestAnimationFrame(walzen);
}
kasinoHooks.zug = z => {
  if (!zug) { if (KA.stand) KA.stand.m = z.m; neuZeichnen(); return; }
  const now = performance.now(); zug.ziel = z;
  // Jede Walze dreht mit vollem Tempo weiter, bis ihr Zielfeld genau AUS Felder entfernt ist, und läuft dann ohne Sprung darauf aus
  let ab = Math.max(now, zug.t0 + 400);
  zug.lauf = z.felder.map((f, i) => {
    const p0 = zug!.von[i] - TEMPO * (ab - zug!.t0) / 1000, warte = mod(p0 - f - AUS) / TEMPO * 1000, t = ab + warte;
    ab = t + 250;
    return { t, d: 3000 * AUS / TEMPO, p: p0 - TEMPO * warte / 1000, weg: AUS };
  });
};
function walzen() {
  if (!zug || !offen) return;
  const now = performance.now();
  for (let i = 0; i < 3; i++) {
    const el = document.getElementById('kaW' + i); if (el) el.style.transform = `translateY(${-mod(lage(i, now)) * ZELLE}px)`;
    const l = zug.lauf?.[i]; if (l && zug.steht === i && now >= l.t + l.d) { zug.steht++; snd(150 + i * 25, 0.07, 'triangle', 0.09, -50); }
  }
  if (zug.steht >= 3 && zug.ziel) {
    const z = zug.ziel; stehen = z.felder.slice(); letzt = z; zug = null;
    if (KA.stand) KA.stand.m = z.m;
    lebenAuto(z.wert);
    if (z.wert > 1) neonFest(z.wert >= 30 ? 1 : 0.4);      // das Deck leuchtet mit
    if (z.wert >= 30) { for (let i = 0; i < 6; i++) setTimeout(() => snd(1245, 1.1, 'sine', 0.05, -8), i * 330); }
    else if (z.wert > 1) { snd(988, 0.5, 'sine', 0.05, -6); setTimeout(() => snd(1318, 0.7, 'sine', 0.05, -6), 160); }
    kaUi.malen(); return;
  }
  raf = requestAnimationFrame(walzen);
}
const sym = symbolSvg;      // leuchtende Zeichen, dieselben wie auf den Schirmen im Raum
function vAuto(): View {
  const s = KA.stand; if (!s) return warten();
  const now = performance.now(), m = zug && !(zug.ziel && KA.stand!.m === zug.ziel.m) ? s.m - autoE : s.m;
  const streifen = Array.from({ length: N + 3 }, (_, i) => `<i>${sym(WALZE[mod(i - 1)], 84)}</i>`).join('');
  const treffer = letzt && letzt.wert ? letzt.felder.map(f => WALZE[f]) : null, wer = treffer && (treffer[0] === treffer[1] || treffer[0] === treffer[2] ? treffer[0] : treffer[1]);
  const walze = (i: number) => `<div class="kaR${treffer && treffer[i] === wer ? ' an' : ''}"><div id="kaW${i}" style="transform:translateY(${-mod(lage(i, now)) * ZELLE}px)">${streifen}</div></div>`;
  const erg = zug ? '<span class="dim">Die Walzen laufen …</span>' : !letzt ? '<span class="dim">Drei gleiche auf der Mittellinie zahlen am besten.</span>'
    : letzt.wert > 1 ? `<b class="up">${letzt.wert}-fach: ${marken(letzt.zahl)}</b>` : letzt.wert === 1 ? `<b>Einsatz zurück: ${marken(letzt.zahl)}</b>` : `<span>Nichts. ${marken(letzt.e)} weg.</span>`;
  const chance = (n: number) => `1 zu ${fmtN(Math.round(QUOTE.alle / n))}`;
  const reihe = (l: string, x: number, n: number, sub: string) => `<div class="kaG${letzt && letzt.wert === x && !zug ? ' sel' : ''}"><span>${l}</span><small>${sub}</small><b class="mo">${x}×</b><span class="mo dim">${chance(n)}</span></div>`;
  let plan = ''; for (const k of Object.keys(AUTO_DREI)) plan += reihe(sym(k, 26) + sym(k, 26) + sym(k, 26), AUTO_DREI[k], QUOTE.treffer[k + k + k], SYMBOLE[k]);
  for (const k of Object.keys(AUTO_ZWEI)) plan += reihe(sym(k, 26) + sym(k, 26), AUTO_ZWEI[k], QUOTE.treffer[k + k], AUTO_ZWEI[k] === 1 ? 'genau zwei, Einsatz zurück' : 'genau zwei');
  return { k: kopf(m), cols: 'minmax(0,1fr) 430px', h: `<section class="pn kaA"><div class="kaS">Schichtglocke</div><div class="kaW${zug ? ' lauf' : letzt && letzt.wert > 1 ? ' treffer' : ''}">${[0, 1, 2].map(walze).join('')}<u></u></div>
    <p class="kaE">${erg}</p>
    <div class="kaZ"><p class="lb">Einsatz</p>${AUTO_EINSATZ.map((e: number) => `<button class="${e === autoE ? 'on' : ''}" data-a="kaeins" data-n="${e}" ${zug ? 'disabled' : ''}>${e}</button>`).join('')}
      <button class="pri big" data-a="kazug" ${zug || s.m < autoE ? 'disabled' : ''}><span>${s.m < autoE && !zug ? 'Zu wenig Marken' : 'Hebel ziehen'}</span><span class="mo">${marken(autoE)}</span></button></div></section>
    <aside class="pn"><p class="lb">Gewinnplan · Vielfaches des Einsatzes und Chance</p><div>${plan}</div>
    <div class="box"><p class="lb acc">Rückgabe ${proz(QUOTE.quote)}</p><p>Von 100 gesetzten Marken kommen auf Dauer rund ${Math.round(QUOTE.quote * 100)} zurück. Etwa jeder ${Math.round(1 / QUOTE.gewinn)}. Zug gewinnt, jeder ${Math.round(1 / QUOTE.zurueck)}. bringt nur den Einsatz zurück. Jeder Zug ist neu: Der Automat merkt sich nichts.</p></div>${uebungBox()}</aside>` };
}

// ---------- Kartentisch ----------
const FARBE: Record<string, [string, string]> = { K: ['\u2663\uFE0E', ''], P: ['\u2660\uFE0E', ''], H: ['\u2665\uFE0E', ' rot'], R: ['\u2666\uFE0E', ' rot'] };
const seit = new Map<string, number>();      // Karte auf dem Tisch → wann sie erscheint; so überstehen die Bewegungen ein Neuzeichnen
let aufgedeckt = 0, alteMarken: number | null = null, gemerkt = '';
function wann(key: string, versatz: number) { let t = seit.get(key); if (t === undefined) seit.set(key, (t = performance.now() + versatz)); return Math.round(t - performance.now()); }
const karte = (c: string, key: string, versatz: number) => {
  const d = wann(key, versatz), st = `style="animation-delay:${d}ms"`;
  if (c === '?') return `<span class="kk zu" ${st}></span>`;
  const [f, rot] = FARBE[c[0]], r = c.slice(1) === 'O' ? 'K' : c.slice(1);
  return `<span class="kk${rot}" ${st}><b>${r}</b><i>${f}</i><em>${f}</em></span>`;
};
const ART: Record<string, [string, string]> = { ueberkauft: ['Überkauft', 'dn'], gleich: ['Gleichstand', ''], siebzehnvier: ['Siebzehn und Vier', 'up'], verloren: ['Verloren', 'dn'], gewonnen: ['Gewonnen', 'up'] };
// Töne und Zeitpunkte bei jeder neuen Meldung des Tisches
function tischToene() {
  const T = KA.tisch; if (!T || offen !== 'ka_tisch') return;
  const k = `${T.id}:${T.runde}:${T.phase}`, neu = k !== gemerkt;
  if (neu && T.phase === 'spiel' && !gemerkt.startsWith(`${T.id}:${T.runde}:`)) seit.clear();
  const anz = T.geber.length + T.plaetze.reduce((a, s) => a + (s?.h.length || 0), 0);
  if (anz > karten) for (let i = 0; i < Math.min(5, anz - karten); i++) setTimeout(() => snd(900, 0.035, 'triangle', 0.035, -500), i * 170);
  karten = anz;
  if (neu && T.phase === 'ende') {      // der Geber deckt auf: Ergebnis und neuer Markenstand erst, wenn seine letzte Karte liegt
    const w = 500 + Math.max(0, T.geber.length - 1) * 420; aufgedeckt = performance.now() + w;
    const ich = T.plaetze.find(s => s?.ich); if (ich?.e) setTimeout(() => { if (ich.zahl > ich.e) { neonFest(0.5); snd(988, 0.4, 'sine', 0.05, -6); setTimeout(() => snd(1318, 0.6, 'sine', 0.05, -6), 150); } else if (!ich.zahl) snd(220, 0.25, 'sine', 0.04, -60); }, w);
    neuZeichnen(w + 20);
  } else if (T.phase !== 'ende') { alteMarken = KA.stand?.m ?? null; aufgedeckt = 0; }
  gemerkt = k;
}
let karten = 0;
function vTisch(): View {
  const s = KA.stand; if (!s) return warten();
  const T = KA.tisch, now = performance.now();
  const regeln = `<aside class="pn"><p class="lb">So geht es</p><p>Näher an 21 als der Geber, aber nicht darüber. Bilder zählen 10, das Ass 11 oder 1. Jeder spielt nur gegen den Geber.</p>
    <div>${line('Gewinn', '1 zu 1')}${line('Ass und Zehner', '3 zu 2')}${line('Gleichstand', 'Einsatz zurück')}${line('Geber', 'zieht bis 16, steht ab 17')}${line('Verdoppeln', 'nur mit zwei Karten')}${line('Karten', '6 Spiele, immer neu gemischt')}</div>
    <div class="box"><p class="lb acc">Hausvorteil ${proz(TISCH_VORTEIL, 2)} bis ${proz(FAUST_VORTEIL)}</p><p>So viel behält das Haus auf Dauer bei bestem Spiel und mit dieser Faustregel: Mit 12 bis 16 nur ziehen, wenn der Geber 7 oder mehr zeigt. Ab 17 halten. Zählt ein Ass 11, bis 17 ziehen. Mit 10 oder 11 verdoppeln, wenn der Geber weniger zeigt.</p></div>${uebungBox()}
    ${s.uebung ? '' : '<p class="hint end">Wer mitten in der Runde aufsteht, hält automatisch. Ein Gewinn wird trotzdem gutgeschrieben.</p>'}</aside>`;
  if (!T) return { k: kopf(), cols: 'minmax(0,1fr) 400px', h: `<section class="pn"><h3>Kein Platz am Tisch</h3><p>Hier sitzen schon vier Piloten, oder der Geber hat dich noch nicht gesehen.</p><div class="act"><button class="pri" data-a="kasitz">Noch einmal versuchen</button></div></section>${regeln}` };
  const ich = T.plaetze.findIndex(p => p?.ich && !p.weg), me = T.plaetze[ich] as KPlatz, zeigt = T.phase !== 'ende' || now >= aufgedeckt, key = `${T.id}:${T.runde}:`;
  const gast = T.plaetze.filter(p => p && !p.ich && !p.weg).length;
  const geber = T.geber.map((c, i) => karte(c, key + 'g' + i + (c === '?' ? 'z' : ''), T.phase === 'ende' ? (i < 1 ? 0 : 200 + (i - 1) * 420) : i * 170 + 340)).join('');
  const platz = (p: KPlatz | null, i: number) => {
    if (!p) return '<div class="ktP leer"><p class="lb">Platz frei</p></div>';
    const a = T.phase === 'ende' && zeigt && p.art ? ART[p.art] : null;
    return `<div class="ktP${p.ich ? ' ich' : ''}${T.dran === i ? ' dran' : ''}"><div class="ktK">${p.h.map((c, j) => karte(c, key + i + '.' + j, j < 2 ? j * 170 + 60 : 0)).join('')}</div>
      <p class="ktW">${p.h.length ? `<b class="mo">${p.w}</b>${p.weich && p.w < 21 ? '<small>Ass zählt 11</small>' : ''}` : ''}${a ? `<span class="${a[1]}">${a[0]}</span>` : ''}</p>
      <p class="ktN"><b>${p.ich ? 'Du' : esc(p.n)}</b>${p.u ? '<small>Übung</small>' : ''}${p.weg ? '<small>steht auf</small>' : ''}</p>
      <p class="ktE">${p.e ? `<i></i><span class="mo">${p.e}</span>${a ? `<span class="mo ${p.zahl > p.e ? 'up' : p.zahl ? '' : 'dn'}">${p.zahl > p.e ? '+' : p.zahl < p.e ? '−' : '±'}${Math.abs(p.zahl - p.e)}</span>` : ''}` : '<small>kein Einsatz</small>'}</p></div>`;
  };
  const uhr = T.rest ? `<b class="mo" id="kaUhr">${Math.max(0, Math.ceil((T.rest - (now - T.t)) / 1000))}</b>` : '';
  const setz = TISCH_EINSATZ.map((e: number) => `<button data-a="kasetz" data-n="${e}" ${s.m >= e ? '' : 'disabled'}>${e}</button>`).join('');
  let unten: string;
  if (T.phase === 'spiel' && T.dran === ich) unten = `<p>Du bist dran. Noch ${uhr} s.</p><button class="pri" data-a="kakarte">Karte</button><button class="pri" data-a="kahalt">Halten</button><button data-a="kadoppelt" ${me.h.length === 2 && s.m >= me.e ? '' : 'disabled'}>Verdoppeln · ${me.e}</button>`;
  else if (T.phase === 'spiel') unten = `<p>${T.dran >= 0 ? `${esc(T.plaetze[T.dran]?.n || 'Jemand')} ist dran. Noch ${uhr} s.` : 'Der Geber teilt aus.'}${me.e ? '' : ' Du bist in der nächsten Runde dabei.'}</p>`;
  else if (T.phase === 'ende') unten = !zeigt ? '<p>Der Geber deckt auf …</p>' : gast ? '<p>Gleich kommt die nächste Runde.</p>' : `<p>Nächste Runde: Einsatz</p>${setz}`;
  else unten = me.e ? `<p>Dein Einsatz liegt.${T.rest ? ` Karten in ${uhr} s, oder sobald alle gesetzt haben.` : ''}</p>` : `<p>${T.rest ? `Noch ${uhr} s. ` : ''}Dein Einsatz</p>${setz}`;
  return { k: kopf(!zeigt && alteMarken !== null ? alteMarken : s.m), cols: 'minmax(0,1fr) 400px', h: `<section class="kaS2"><div class="kaF">${geber ? `<div class="ktG"><p class="lb">Geber${T.gw ? ` · <b class="mo">${zeigt ? T.gw : ''}</b>` : ''}</p><div class="ktK">${geber}</div></div>` : ''}</div>
    <div class="pn flush ktF"><div class="ktR">${T.plaetze.map(platz).join('')}</div><div class="ktB">${unten}</div></div></section>${regeln}` };
}

// ---------- Preisschalter ----------
let wahl = PREISE[0].id as string;
const ART_N: Record<string, string> = { quartier: 'Für dein Quartier', kleid: 'Kleidung', lack: 'Schiffslack' };
function vPreise(): View {
  const s = KA.stand; if (!s) return warten();
  const p = PREISE.find((x: any) => x.id === wahl) || PREISE[0], da = hat(p.id) && !s.uebung;
  let h = '<nav class="pn" aria-label="Schaustücke"><p class="lb">In den Vitrinen</p>';
  for (const x of PREISE) { const hab = hat(x.id); h += `<button class="row ${x.id === p.id ? 'sel' : ''}" data-a="kawahl" data-k="${x.id}"><span><b>${x.n}</b><small>${ART_N[x.art]}</small></span><span class="mo ${hab ? 'up' : s.m >= x.p && !s.uebung ? 'hi' : 'dim'}">${hab ? 'deins' : fmtN(x.p)}</span></button>`; }
  h += '<p class="hint end">Preise in Marken. Jedes Stück gibt es je Pilot einmal. Verkaufen kann man Schaustücke nicht.</p></nav>';
  h += `<section class="pn deep flush"><div class="prev"><canvas id="kaBild" width="900" height="420"></canvas></div><div class="pd"><div class="pt"><h2>${p.n}</h2><p class="lb">${ART_N[p.art]}</p></div><p>${p.d}</p>
    ${p.art === 'lack' ? `<p class="hint">${kLackPasst(P.cls) ? `So sähe deine ${esc(P.shipName)} aus.` : `Gezeigt an der ${SHIPS.milan.n}. Für die ${SHIPS[P.cls].n} gibt es diesen Lack noch nicht.`} Auftragen und wieder abnehmen kostet nichts.</p>` : p.art === 'quartier' && !P.quartier ? '<p class="hint">Du hast noch kein Quartier. Auf der Bastion kannst du eins mieten; das Stück wartet dort auf dich.</p>' : ''}</div></section>`;
  const fehlt = p.p - s.m;
  h += `<section class="kaS2"><div class="kaF"></div><aside class="pn"><p class="lb">Tausch</p><div>${line('Preis', marken(p.p))}${line(s.uebung ? 'Übungsmarken' : 'Du hast', marken(s.m), s.m >= p.p ? '' : 'dn')}${!da && !s.uebung ? line('Danach', s.m >= p.p ? marken(s.m - p.p) : `es fehlen ${marken(fehlt)}`, s.m >= p.p ? '' : 'dn') : ''}${line('Entspricht', `${fmtN(p.p * MARKE_CR)} Cr`)}</div>
    ${s.uebung ? '<div class="box"><p class="lb acc">Nur für echte Marken</p><p>Mit Übungsmarken gibt es keine Schaustücke. Dafür brauchst du ein Pilotenkonto und eine Verbindung.</p></div>'
      : da ? '' : `<div class="box"><p class="lb acc">Auch ohne Glück</p><p>${p.p <= TAGESLIMIT ? 'Dafür reicht ein einziger Tag an der Kasse, ganz ohne Spiel.' : `Ganz ohne Spiel dauert das ${Math.ceil(p.p / TAGESLIMIT)} Tage an der Kasse. Marken verfallen nicht.`}</p></div>`}
    <div class="act">${da ? (p.art === 'kleid' && !kleidDa(p.id) ? `<button class="pri big" data-a="kakleid" data-k="${p.id}"><span>Noch einmal ausgeben</span><span class="mo">kostenlos</span></button>` : '<button class="pri big" disabled><span>Gehört dir</span></button>')
      : `<button class="pri big" data-a="kapreis" data-k="${p.id}" ${s.uebung || fehlt > 0 ? 'disabled' : ''}><span>Eintauschen</span><span class="mo">${marken(p.p)}</span></button>`}</div></aside></section>`;
  return { k: kopf(), cols: '330px minmax(0,1fr) 340px', h };
}
export function kaNach() {      // nach dem Zeichnen: Vorschau am Preisschalter, laufende Walzen
  fenster();
  if (offen === 'ka_auto' && zug) { cancelAnimationFrame(raf); raf = requestAnimationFrame(walzen); }
  if (offen !== 'ka_preise') { hideShip(); hideItem(); return; }
  const p = PREISE.find((x: any) => x.id === wahl) || PREISE[0], cv = document.getElementById('kaBild') as HTMLCanvasElement | null; if (!cv) return;
  if (p.art === 'kleid') { hideShip(); const d = gearDef(p.ding); showItem(cv, p.ding, trachtOf(P.figur, { ...(P.gear || {}), ...(d ? { [d.kind]: p.ding } : {}), ...(d?.kind === 'anzug' ? { weste: undefined } : {}), helm: undefined }, P.gesicht)); return; }
  hideItem();
  if (p.art === 'lack') { const cls = kLackPasst(P.cls) ? P.cls : 'milan'; showShip(cv, cls, p.lack); }
  else showModel(cv, 'stueck:' + p.id, () => { const g = buildStueck(p.id); if (!g) return null; if (p.id === 'q_blatt') { const h = buildStueck(p.id)!; h.rotation.y = Math.PI; g.add(h); }      /* das Blatt hängt an der Wand: In der Vorschau zeigt auch die Rückseite das Bild */ g.scale.setScalar(20); g.updateMatrixWorld(true); return g; });
}

export const KA_VIEWS: Record<KaTab, () => View> = { ka_kasse: vKasse, ka_auto: vAuto, ka_tisch: vTisch, ka_preise: vPreise };
/** Klick in einem der vier Terminals. Rückgabe: Meldung (leer: keine) */
export function kaKlick(a: string, k: string, n: number): string {
  if (a === 'kakauf') { if (P.credits < n * MARKE_CR) return 'Dafür reichen deine Credits nicht.'; if (performance.now() - kaufT < 700) return ''; kaufT = performance.now(); wunsch({ a: 'stand' }); wunsch({ a: 'kauf', n }); }
  if (a === 'kafrisch') wunsch({ a: 'frisch' });
  if (a === 'kaeins') { autoE = n; snd(700, 0.04, 'sine', 0.025, 200); }
  if (a === 'kazug') dreh();
  if (a === 'kasitz') wunsch({ a: 'sitz', id: tisch });
  if (a === 'kasetz') { snd(520, 0.06, 'triangle', 0.05, 160); wunsch({ a: 'setz', e: n }); }
  if (a === 'kakarte') wunsch({ a: 'karte' });
  if (a === 'kahalt') wunsch({ a: 'halt' });
  if (a === 'kadoppelt') wunsch({ a: 'doppelt' });
  if (a === 'kawahl') { if (k !== wahl && KA.stand && !KA.stand.uebung && !hat(k) && KA.stand.m < (PREISE.find(p => p.id === k)?.p || 0)) lebenZuwenig(); wahl = k; snd(700, 0.04, 'sine', 0.025, 200); }
  if (a === 'kapreis') wunsch({ a: 'preis', id: k });
  if (a === 'kakleid') return ausgeben(k);
  return '';
}
