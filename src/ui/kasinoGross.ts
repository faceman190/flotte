// =====================================================================================
// Terminals der großen Tische auf der „Feierabend“ (docs/kasino.md): Roulette und „1024“ am Tisch A3. Rahmen und Rest: kasinoUi.ts.
// Oben ein Fenster in den Raum (kasinoBlick.ts): Dort laufen Kugel und Münze am echten Tisch (kasinoTische.ts). Darunter setzt man.
// =====================================================================================
import { esc, fmtN } from '../core/util';
import { snd } from '../core/audio';
import { kasinoKlang } from '../core/kasinoTon';
import { KA, kasinoHooks, wunsch, type KRoul, type K3 } from '../game/kasino';
import { PLATZFARBE, FORMAT, feldOrt } from '../game/kasinoTische';
import { lebenRoulette, lebenA3 } from '../game/kasinoLeben';
import { neonFest } from '../game/neon';
import { RO_FELDER, RO_MARKEN, roFarbe, A3_EINSATZ, A3_STUFEN } from '../../server/kasinoRegeln.mjs';

interface View { k: string; cols: string; h: string }
export interface Rahmen { kopf: (m?: number) => string; uebung: () => string; marken: (n: number) => string; warten: () => View; offen: () => string; neu: () => void }
let R: Rahmen;
export const grossAn = (r: Rahmen) => { R = r; };
const rest = (T: { rest: number; t: number }) => Math.max(0, Math.ceil((T.rest - (performance.now() - T.t)) / 1000));
const FARBE_N: Record<string, string> = { rot: 'Rot', schwarz: 'Schwarz', null: '' };
/** „17 Schwarz“ */
export const zahlText = (z: number) => `${z} ${FARBE_N[roFarbe(z)]}`.trim();
const leer = (T: 'roul' | 'blatt', regeln = ''): View => ({ k: R.kopf(), cols: 'minmax(0,1fr) 320px', h: `<section class="kaS2"><div class="kaF"></div><div class="pn"><h3>Gerade kein Platz</h3><div class="act"><button class="pri" data-a="kasitz">Noch einmal versuchen</button></div></div></section><aside class="pn">${regeln}${R.uebung()}</aside>`, t: T } as View);

// ---------- Roulette ----------
let marke = 5;
const BU = 14, BV = 4.62;      // Tableau in Zellen: u −1 bis 13, v 0 bis 4,62
const stil = (u: number, v: number, w: number, h: number) => `left:${((u - w / 2 + 1) / BU * 100).toFixed(3)}%;top:${((v - h / 2) / BV * 100).toFixed(3)}%;width:${(w / BU * 100).toFixed(3)}%;height:${(h / BV * 100).toFixed(3)}%`;
const NAME: Record<string, string> = { tief: '1–18', gerade: 'Gerade', rot: 'Rot', schwarz: 'Schwarz', ungerade: 'Ungerade', hoch: '19–36', d1: '1. Dutzend', d2: '2. Dutzend', d3: '3. Dutzend', r1: '2:1', r2: '2:1', r3: '2:1' };
const ansage = (f: string) => NAME[f] ? (f[0] === 'r' && f.length === 2 ? `Reihe ${f[1]}` : NAME[f]) : (RO_FELDER[f] as number[]).join(', ');
const FELDER = Object.keys(RO_FELDER).map(f => {      // Ort und Größe jedes Knopfs; die schmalen Linien liegen über den Zahlen
  const [u, v0] = feldOrt(f), l = f[0] === 's' && f !== 'schwarz' ? 's' : f[0] === 'e' ? 'e' : f[0] === 'n' ? 'n' : 'a';
  if (l === 's') { const [a, b] = f.slice(1).split('-').map(Number), hoch = a === 0 || b - a === 3; return { f, l, s: stil(u, v0, hoch ? 0.26 : 0.56, hoch ? 0.52 : 0.24) }; }
  if (l === 'e') return { f, l, s: stil(u, v0, 0.28, 0.28) };
  if (f === 'n0') return { f, l, s: stil(-0.5, 1.5, 1, 3) }; if (l === 'n' || /^r\d$/.test(f)) return { f, l, s: stil(u, v0, 1, 1) };
  return f[0] === 'd' ? { f, l, s: stil(u, 3.39, 4, 0.78) } : { f, l, s: stil(u, 4.20, 2, 0.84) };
});
const kurz = (n: number) => (n >= 1000 ? (n / 1000).toFixed(n % 1000 ? 1 : 0).replace('.', ',') + 'T' : String(n));
export function vRoul(): View {
  const s = KA.stand, T = KA.ro; if (!s) return R.warten(); const me = T?.plaetze.find(p => p.ich && !p.weg); if (!T || !me) return leer('roul');
  const frei = T.phase === 'setzen', ende = T.phase === 'ende', gew = ende ? T.zahl : -1;
  const treffer = (f: string) => gew >= 0 && (RO_FELDER[f] as number[]).includes(gew);
  const knopf = (x: (typeof FELDER)[number]) => { const z = x.l === 'n' ? +x.f.slice(1) : -1, c = x.l === 'n' ? ' ' + roFarbe(z) : x.f === 'rot' ? ' rot' : x.f === 'schwarz' ? ' schwarz' : '';
    return `<button class="rb ${x.l}${c}${treffer(x.f) && (x.l === 'a' || z === gew) ? ' an' : ''}" style="${x.s}" data-a="rosetz" data-k="${x.f}" aria-label="${ansage(x.f)}" title="${ansage(x.f)}" ${frei ? '' : 'disabled'}>${x.l === 'n' ? z : x.l === 'a' && x.f !== 'rot' && x.f !== 'schwarz' ? NAME[x.f] : x.f === 'rot' || x.f === 'schwarz' ? '<i></i>' : ''}</button>`; };
  const chips = (p: KRoul['plaetze'][number]) => Object.entries(p.f).map(([f, n]) => { const [u, v] = feldOrt(f), a = p.i * 0.785, d = p.ich ? 0 : 0.27, w = p.ich ? 0.52 : 0.36; return `<span class="rc${p.ich ? ' ich' : ''}${ende ? (treffer(f) ? ' an' : ' aus') : ''}" style="${stil(u + Math.cos(a) * d, v + Math.sin(a) * d, w, w)};--pf:${PLATZFARBE[p.i]}">${p.ich ? kurz(n) : ''}</span>`; }).join('');
  const andere = T.plaetze.filter(p => !p.ich), fertig = T.plaetze.filter(p => p.fertig).length;
  const status = frei ? `<b>Einsätze, bitte</b><span class="mo" id="kaUhrG">${rest(T)}</span>` : T.phase === 'rollt' ? '<b>Nichts geht mehr</b>' : `<b class="rz ${roFarbe(gew)}">${zahlText(gew)}</b>${me.e ? (me.zahl > 0 ? `<span class="${me.zahl > me.e ? 'up' : ''}">${R.marken(me.zahl)} zurück</span>` : '<span class="dim">Diesmal nichts</span>') : ''}`;
  const verlauf = T.verlauf.map((z, i) => `<i class="${roFarbe(z)}${i ? '' : ' neu'}">${z}</i>`).join('');
  const leute = T.plaetze.map(p => `<div class="ln"><span><i class="pf" style="--pf:${PLATZFARBE[p.i]}"></i>${p.ich ? 'Du' : esc(p.n)}${p.u ? ' <small>Übung</small>' : ''}${p.fertig && frei ? ' <small>fertig</small>' : ''}</span><b class="mo ${ende && p.zahl > p.e ? 'up' : ''}">${ende && p.e ? (p.zahl >= p.e ? '+' : '−') + fmtN(Math.abs(p.zahl - p.e)) : p.e ? fmtN(p.e) : '–'}</b></div>`).join('');
  return { k: R.kopf(), cols: 'minmax(0,1fr) 300px', h: `<section class="kaS2"><div class="kaF"><div class="rs">${status}</div></div>
    <div class="pn flush ktF roF"><div class="rt${frei ? '' : ' zu'}">${FELDER.map(knopf).join('')}${andere.map(chips).join('')}${chips(me)}</div>
    <div class="ktB roB">${RO_MARKEN.map((n: number) => `<button class="rm${n === marke ? ' on' : ''}" data-a="romarke" data-n="${n}" aria-label="Marke zu ${n}">${n}</button>`).join('')}<span class="lu"></span>
      <button data-a="rozurueck" ${frei && me.e ? '' : 'disabled'}>Zurück</button><button data-a="roweg" ${frei && me.e ? '' : 'disabled'}>Abräumen</button><button data-a="ronoch" ${frei && !me.e && me.alt ? '' : 'disabled'}>Wie zuletzt</button>
      <button class="${me.fertig ? '' : 'pri'}" data-a="rofertig" ${frei && (me.e || me.fertig) ? '' : 'disabled'}>${!frei ? 'Kugel rollen' : me.fertig ? 'Doch noch setzen' : andere.length ? `Fertig ${fertig}/${T.plaetze.length}` : 'Kugel rollen'}</button></div></div></section>
    <aside class="pn"><p class="lb">Letzte Zahlen</p><div class="rv">${verlauf || '<span class="dim">Noch keine</span>'}</div><p class="lb">Am Tisch</p><div>${leute}</div><div class="end">${R.uebung()}</div></aside>` };
}

// ---------- 1024 ----------
let einsatz = 5;
export function vBlatt(): View {
  const s = KA.stand, T = KA.a3; if (!s) return R.warten(); const me = T?.plaetze.find(p => p.ich && !p.weg);
  const liste = me ? '' : `<p class="lb">Auf dem Blatt</p><div>${T?.blatt.length ? T.blatt.map(x => `<div class="ln"><span>${esc(x.n)}</span><b class="mo">${2 ** x.s}×</b></div>`).join('') : '<p class="dim">Noch ist hier Platz.</p>'}</div>`;
  if (!T || !me) return leer('blatt', liste);
  const im = T.phase === 'wurf', zeigt = T.phase === 'zeigt', wert = me.e * 2 ** me.stufe, los = me.e > 0, kann = los && T.phase === 'wahl';
  // Leiter: jede Stufe ein Papierformat, am Ende das ganze Blatt
  const basis = los ? me.e : einsatz, leiter = Array.from({ length: A3_STUFEN }, (_, i) => { const n = i + 1; return `<div class="bl${los && me.stufe >= n ? ' da' : ''}${los && me.stufe + 1 === n ? ' ziel' : ''}${n === A3_STUFEN ? ' voll' : ''}"><small>${FORMAT(n)}</small><b class="mo">${2 ** n}×</b><span class="mo">${fmtN(basis * 2 ** n)}</span></div>`; }).join('');
  const seite = (x: 'A' | '3') => `<button class="bm${me.wahl === x ? ' on' : ''}" data-a="a3wahl" data-k="${x}" ${kann ? '' : 'disabled'} aria-label="Seite ${x}">${x}</button>`;
  const warten = T.plaetze.some(p => !p.ich && p.e > 0 && !p.wahl) && !!me.wahl;
  const status = im ? '<b>Die Münze fliegt</b>' : zeigt ? `<b>${T.seite}</b>${me.art === 'treffer' ? `<span class="up">Treffer: ${R.marken(wert)}</span>` : me.art === 'voll' ? `<span class="up">1024! ${R.marken(me.zahl)}</span>` : me.art === 'weg' ? '<span class="dim">Daneben</span>' : ''}`
    : los ? `<b>${warten ? 'Warten auf die anderen' : 'A oder 3?'}</b>${T.rest ? `<span class="mo" id="kaUhrG">${rest(T)}</span>` : ''}` : me.art === 'weg' ? '<b>Daneben</b><span class="dim">Einsatz weg</span>' : me.art === 'raus' || me.art === 'voll' ? `<b class="up">${R.marken(me.zahl)} mitgenommen</b>` : '<b>Zehnmal verdoppeln</b>';
  const unten = los ? `<div class="bw">${seite('A')}${seite('3')}</div><button class="${me.stufe ? 'pri' : ''} br3" data-a="a3raus" ${im && me.wahl ? 'disabled' : ''}><span>${me.stufe ? 'Mitnehmen' : 'Einsatz zurück'}</span><span class="mo">${R.marken(wert)}</span></button>`
    : `<p class="lb">Einsatz</p>${A3_EINSATZ.map((e: number) => `<button class="rm${e === einsatz ? ' on' : ''}" data-a="a3eins" data-n="${e}">${e}</button>`).join('')}<span class="lu"></span><button class="pri br3" data-a="a3setz" ${s.m >= einsatz && !im ? '' : 'disabled'}><span>${s.m < einsatz ? 'Zu wenig Marken' : 'Einsteigen'}</span><span class="mo">${R.marken(einsatz)}</span></button>`;
  const leute = T.plaetze.map(p => `<div class="ln"><span><i class="pf" style="--pf:${PLATZFARBE[p.i]}"></i>${p.ich ? 'Du' : esc(p.n)}${p.u ? ' <small>Übung</small>' : ''}${p.e && p.wahl && !zeigt ? ' <small>gewählt</small>' : ''}</span><b class="mo">${p.e ? `${2 ** p.stufe}×` : '–'}</b></div>`).join('');
  return { k: R.kopf(), cols: 'minmax(0,1fr) 300px', h: `<section class="kaS2"><div class="kaF"><div class="rs">${status}</div></div><div class="pn flush bF"><div class="bL">${leiter}</div><div class="ktB bB">${unten}</div></div></section>
    <aside class="pn"><p class="lb">Am Tisch</p><div>${leute}</div>${liste}<div class="end">${R.uebung()}</div></aside>` };
}

// ---------- Meldungen und Klicks ----------
let festR = -1, festA = -1;
kasinoHooks.roul = vor => {
  const T = KA.ro!; lebenRoulette(vor);
  if (T.phase === 'ende' && festR !== T.runde) { festR = T.runde; const me = T.plaetze.find(p => p.ich); if (me?.e && R?.offen() === 'ka_roul') { if (me.zahl > me.e) { neonFest(me.zahl >= me.e * 9 ? 1 : 0.5); kasinoKlang('gewinn', 1, 1, () => { snd(988, 0.4, 'sine', 0.05, -6); setTimeout(() => snd(1318, 0.6, 'sine', 0.05, -6), 150); }); } else if (!me.zahl) kasinoKlang('verloren', 1, 1, () => snd(220, 0.25, 'sine', 0.04, -60)); } }
  if (R?.offen() === 'ka_roul') R.neu();
};
kasinoHooks.a3 = (vor: K3 | null) => {
  const T = KA.a3!; lebenA3(vor);
  if (T.phase === 'zeigt' && festA !== T.runde) { festA = T.runde; const me = T.plaetze.find(p => p.ich); if (T.plaetze.some(p => p.art === 'voll')) { neonFest(1); kasinoKlang('jubel'); for (let i = 0; i < 10; i++) setTimeout(() => snd(523 * 2 ** (i / 6), 0.35, 'sine', 0.045, 4), i * 95); } else if (me && R?.offen() === 'ka_blatt') { if (me.art === 'treffer') { const n = me.stufe; snd(494 * 2 ** (n / 8), 0.3, 'sine', 0.05, 4); setTimeout(() => snd(740 * 2 ** (n / 8), 0.45, 'sine', 0.045, 4), 110); if (n >= 5) neonFest(0.3 + n * 0.05); } else if (me.art === 'weg') snd(196, 0.35, 'sine', 0.05, -70); } }
  if (R?.offen() === 'ka_blatt') R.neu();
};
export function grossKlick(a: string, k: string, n: number) {
  if (a === 'romarke') { marke = n; kasinoKlang('taste', 1, 1, () => snd(700, 0.04, 'sine', 0.025, 200)); }
  if (a === 'rosetz') { if ((KA.stand?.m ?? 0) >= marke) kasinoKlang('marke', 1, 1, () => snd(560, 0.05, 'triangle', 0.05, 160)); wunsch({ a: 'rsetz', f: k, n: marke }); }
  if (a === 'rozurueck') wunsch({ a: 'rzurueck' }); if (a === 'roweg') wunsch({ a: 'rweg' }); if (a === 'ronoch') wunsch({ a: 'rnoch' }); if (a === 'rofertig') wunsch({ a: 'rfertig' });
  if (a === 'a3eins') { einsatz = n; kasinoKlang('taste', 1, 1, () => snd(700, 0.04, 'sine', 0.025, 200)); }
  if (a === 'a3setz') { kasinoKlang('marke', 1, 1, () => snd(520, 0.06, 'triangle', 0.05, 160)); wunsch({ a: 'a3setz', e: einsatz }); }
  if (a === 'a3wahl') { snd(k === 'A' ? 640 : 760, 0.06, 'sine', 0.04, 120); wunsch({ a: 'a3wahl', s: k }); } if (a === 'a3raus') wunsch({ a: 'a3raus' });
}
/** Uhr im Fenster, viermal je Sekunde */
export function grossUhr(t: string) { const el = document.getElementById('kaUhrG'), T = t === 'ka_roul' ? KA.ro : KA.a3; if (el && T) el.textContent = String(rest(T)); }
