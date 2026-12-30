import { $, esc, fmtN, fmtD, d3 } from '../core/util';
import { showFig, hideFig } from './figPreview';
import { garderobeOpen } from './lookUi';
import { figTracht } from '../game/avatar';
import { snd, sfx } from '../core/audio';
import { releaseAll } from '../core/input';
import { P, G, stats, cargoUsed, saveGame, type Mode, type ShipRec } from '../game/state';
import { world } from '../game/world';
import { SECTOR, SECTORS, FACTION, findRoute } from '../data/galaxy';
import { ITEMS, ITEM_IDS, type ItemId } from '../data/items';
import { SHIPS, computeStats, type Up, type ShipId } from '../data/ships';
import { UPG, MAXLV, upgFor } from '../data/upgrades';
import { PLANETS } from '../data/planets';
import { abandon } from '../game/economy';
import { radioLog, radioHooks } from './radio';
import { itemIcon } from './icons';
import { showMap, hideMap, drawMap } from './galaxyMap';
import { SIL, trackedContract } from './hud';
import { NET, netHooks, sendChat, isOnline, pilotsHere, myStation, nahePiloten } from '../game/net';
import { GIFT, giftStart, giftCancel, giftSet, giftSend, TRADE, tradeHooks, requestTrade, acceptTrade, declineTrade, withdrawTrade, cancelTrade, setOffer, setReady, tradeValue, offerCount, cargoSpaceAfter, offerCovered, type Offer } from '../game/trade';
import { roomName } from './mp';
import { REP, REP_IDS, RANKS, TRUST_LV, level, nextRank, rankName, repOf, repHooks, unlocks, type RepId } from '../game/reputation';
import { abandonMission, missionLines, missionTypeName, missionHooks } from '../game/missions';
import { aufgabenListe, aufgabeAbbrechen } from '../game/aufgaben';
import { storyObjective, storyStand, prologActive } from '../game/story';
import { invApp, invPlatz, invAct } from './invApp';
import type { ShipSlot } from '../data/gear';
import { shipMods } from '../game/inventory';
import { abwerfen } from '../game/kisten';
import { radio } from './radio';
import { rennApp, rennAppLaden } from './rennApp';

// =====================================================================================
// Flottenband: der Armbandrechner, den die Flotte jedem Piloten mitgibt.
// Apps: Übersicht, Aufträge, Karte, Fuhrpark, Fracht, Ruf, Handel, Funk. Solange es offen ist, steht das Spiel (Modus 'map').
// Seit 2026-12-02 im Glasstil des HUD (docs/flottenband.md): Apps links in einer Leiste, Tasten 1–9 wählen, Tab blättert; die Übersicht ordnet nach
// Wichtigkeit (was jetzt ansteht, Schiff, Standort, Aufträge, Ruf, Funk, Bilanz).
// =====================================================================================
export type App = 'start' | 'inventar' | 'auftraege' | 'karte' | 'fuhrpark' | 'fracht' | 'ruf' | 'handel' | 'funk' | 'rennen';
const APPS: { id: App; n: string; sub: string; ico: string }[] = [
  { id: 'start', n: 'Übersicht', sub: 'Pilot, Standort und Schiff', ico: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>' },
  { id: 'inventar', n: 'Ausrüstung', sub: 'Was du trägst und was im Rucksack liegt', ico: '<path d="M9 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="5.5" y="7" width="13" height="14" rx="3"/>' },
  { id: 'auftraege', n: 'Aufträge', sub: 'Angenommene Lieferaufträge', ico: '<path d="M5 3h10l4 4v14H5z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11h8M8 15h8M8 7h5" stroke="currentColor" stroke-width="2"/>' },
  { id: 'karte', n: 'Karte', sub: 'Sektorkarte, Galaxiekarte und Routen', ico: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="9" r="2"/>' },
  { id: 'fuhrpark', n: 'Fuhrpark', sub: 'Deine Schiffe und ihre Ausstattung', ico: '<path d="M12 2 15 10l7 4-7 1-3 7-3-7-7-1 7-4z"/>' },
  { id: 'fracht', n: 'Fracht', sub: 'Frachtraum, Rover und Stationslager', ico: '<path d="M3 8 12 3l9 5v9l-9 5-9-5z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 8l9 5 9-5M12 13v9" stroke="currentColor" stroke-width="2"/>' },
  { id: 'ruf', n: 'Ruf', sub: 'Ansehen bei Flottenrat, Grenzwacht und Bergbaugilde', ico: '<path d="M12 2l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17l-5.9 3.2 1.3-6.6L2.5 9l6.6-.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' },
  { id: 'handel', n: 'Handel', sub: 'Waren und Credits mit anderen Piloten tauschen', ico: '<path d="M4 8h13l-3-3M20 16H7l3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' },
  { id: 'funk', n: 'Funk', sub: 'Verlauf der Funkmeldungen', ico: '<path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 9h8M8 12h5" stroke="currentColor" stroke-width="2"/>' },
  { id: 'rennen', n: 'Rennen', sub: 'Strecken, Bestzeiten und Bestenlisten', ico: '<path d="M5 3v18M5 4h14v9H5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 4h4.7v4.5H5zM14.3 4H19v4.5h-4.7zM9.7 8.5h4.6V13H9.7z"/>' },
];
let app: App = 'start', prevMode: Mode = 'play', fleetSel = 0, hudWasOn = false, dockWasOn = false;
export const bandHooks = { closed: (_m: Mode) => {}, openTab: (_t: string) => {} };
/** Vollbildansicht im selben Modus wie das Band (Waffenwerkbank): Solange zu gesetzt ist, ruht das Band, Esc schließt die Ansicht */
export const bandGast: { zu: null | (() => void) } = { zu: null };
export const bandOpen = () => G.mode === 'map' && !bandGast.zu;
export const bandApp = () => app;

// App-Leiste einmal aufbauen
$('bandApps').innerHTML = APPS.map((a, i) => `<button data-app="${a.id}"><svg viewBox="0 0 24 24" fill="currentColor">${a.ico}</svg>${a.n}<kbd>${(i + 1) % 10}</kbd></button>`).join('');
// Tasten im offenen Band: 1–9 und 0 wählen die App, Tab blättert weiter (Umschalt+Tab zurück). Nicht beim Schreiben (Chat, Credits im Handel).
addEventListener('keydown', e => {
  if (!bandOpen() || e.ctrlKey || e.altKey || e.metaKey) return;
  const t = e.target as HTMLElement | null; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
  if (/^Digit[0-9]$/.test(e.code)) { const a = APPS[(+e.code.slice(5) + 9) % 10]; if (a && a.id !== app) { setApp(a.id); snd(760, 0.04, 'sine', 0.02, 120); } e.preventDefault(); }
  else if (e.code === 'Tab') { const i = APPS.findIndex(x => x.id === app); setApp(APPS[(i + (e.shiftKey ? APPS.length - 1 : 1)) % APPS.length].id); snd(760, 0.04, 'sine', 0.02, 120); e.preventDefault(); }
});
$('bandApps').addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (b?.dataset.app) setApp(b.dataset.app as App); });
$('bandX').onclick = () => closeBand();

/** Modulplatz im Technikraum (interior.ts): Ausrüstung öffnen, Schiffsseite, nur passende Module */
export function openModulPlatz(slot: ShipSlot) { invPlatz(slot); if (G.mode === 'map') setApp('inventar'); else openBand('inventar'); }
export function openBand(a?: App) {
  if (bandGast.zu) return;
  if (G.mode === 'map') { if (a && a !== app) setApp(a); return; }
  prevMode = G.mode;
  G.mode = 'map';
  if (document.pointerLockElement) document.exitPointerLock();
  releaseAll();
  hudWasOn = !$('hud').classList.contains('hidden');
  $('hud').classList.add('hidden');
  dockWasOn = !$('dock').classList.contains('hidden'); $('dock').classList.add('hidden');   // Stationsmenü scheint sonst durch
  $('band').classList.remove('hidden');
  document.body.classList.remove('playing');
  sfx('band_open', 0.5, 1, () => snd(980, 0.06, 'sine', 0.03, 300));
  fleetSel = 0;
  setApp(a || app);
}
export function closeBand() {
  if (bandGast.zu) { bandGast.zu(); return; }
  if (G.mode !== 'map') return;
  invPlatz(null);      // Auswahl am Modulplatz endet mit dem Band
  if (TRADE.open) cancelTrade();   // das Handelsfenster gehört zum Band: zu = Handel abgebrochen
  hideMap(); hideFig();
  $('band').classList.add('hidden');
  if (hudWasOn) $('hud').classList.remove('hidden');
  if (dockWasOn) $('dock').classList.remove('hidden');
  G.mode = prevMode;
  sfx('band_close', 0.5, 1, () => snd(620, 0.06, 'sine', 0.03, -200));
  bandHooks.closed(prevMode);
}
export function setApp(a: App) {
  if (a !== 'handel' && app === 'handel' && TRADE.open) cancelTrade();
  app = a;
  for (const b of $('bandApps').querySelectorAll('button')) b.classList.toggle('on', (b as HTMLElement).dataset.app === a);
  const def = APPS.find(x => x.id === a)!;
  $('bandTitle').textContent = def.n;
  $('bandSub').textContent = def.sub;
  $('bandCr').innerHTML = `${fmtN(P.credits)}<small>CR</small>`;
  $('bandName').textContent = P.name;
  $('bandRang').textContent = prologActive() ? 'Kadett · letzter Ausbildungstag' : 'Pilot der Crew';
  const uhr = new Date(), hm = `${String(uhr.getHours()).padStart(2, '0')}:${String(uhr.getMinutes()).padStart(2, '0')}`;
  const lageF = G.dockedAt ? '#9be3ad' : world.surface ? '#ffcf70' : '#9fd8ff';
  $('bandNote').innerHTML = `<div class="bChip"><i style="background:${lageF}"></i>${esc(where())}</div><div class="bChip"><span class="m">${esc(SECTOR[P.sector].name)}</span><span class="m" style="color:${FACTION[SECTOR[P.sector].faction].c}">${esc(FACTION[SECTOR[P.sector].faction].n)}</span></div><div class="bChip"><span class="m">Bordzeit</span><span class="z">${hm}</span></div>`;
  if (a === 'karte') { $('bandBody').innerHTML = ''; showMap(); }
  else { hideMap(); if (a === 'rennen') rennAppLaden(); render(); }
}
// pro Bild (nur Karte und Fuhrpark zeichnen laufend)
export function drawBand() {
  if (app === 'karte' && !bandGast.zu) drawMap();
}

// ---------- Hilfen ----------
function where() {
  if (G.dockedAt) return `Angedockt an ${G.dockedAt.name}`;
  if (world.surface) return `Auf ${world.def?.name || 'einem Planeten'}`;
  return 'Im Flug';
}
function stationName(id: string) {
  for (const s of SECTORS) { const st = s.stations.find(x => x.id === id); if (st) return { name: st.name, sector: s.id }; }
  for (const [sec, pl] of Object.entries(PLANETS)) if (`${sec}_base` === id && pl.base) return { name: `${pl.base} (${pl.name})`, sector: sec };
  return { name: id, sector: '' };
}
const meter = (v: number, max: number, col?: string) => `<div class="meter"><i style="width:${Math.max(0, Math.min(100, v / Math.max(1, max) * 100))}%${col ? `;background:${col}` : ''}"></i></div>`;
const hms = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : `${m} min`; };

function render() {
  const b = $('bandBody');
  if (app !== 'inventar') hideFig();
  b.innerHTML = app === 'start' ? startApp() : app === 'inventar' ? invApp() : app === 'auftraege' ? jobsApp() : app === 'fuhrpark' ? fleetApp() : app === 'fracht' ? cargoApp() : app === 'handel' ? tradeApp() : app === 'ruf' ? repApp() : app === 'rennen' ? rennApp() : funkApp();
  b.querySelectorAll<HTMLElement>('[data-a]').forEach(el => el.onclick = () => act(el.dataset.a!, el.dataset.k || ''));
  // Figur mit der angelegten Ausrüstung. Nicht, solange die Garderobe offen ist: Sie liegt über dem Band und hat ihre eigene Vorschau
  // (der Klick auf „Garderobe“ baut das Band neu auf – das lenkte die Vorschau zurück auf die verdeckte Fläche, die Garderobe blieb leer).
  if (app === 'inventar' && document.getElementById('invFig') && !garderobeOpen()) showFig('invFig', figTracht);
  const ci = document.getElementById('bandChat') as HTMLInputElement | null;
  if (ci) {
    const go = () => { sendChat(ci.value); ci.value = ''; };
    ci.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(); });
    document.getElementById('bandChatGo')!.onclick = go;
  }
  const cr = document.getElementById('trCr') as HTMLInputElement | null;
  if (cr) {
    const go = () => { const v = Math.floor(+cr.value || 0); if (v !== TRADE.mine.cr) setOffer('cr', v); else render(); };
    cr.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') cr.blur(); });
    cr.addEventListener('change', go);
  }
  const gc = document.getElementById('gfCr') as HTMLInputElement | null;
  if (gc) {
    gc.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') gc.blur(); });
    gc.addEventListener('change', () => giftSet('cr', Math.floor(+gc.value || 0)));
  }
}
// Online-Liste oder neue Funkmeldung: Übersicht und Funk neu zeichnen (ohne eine angefangene Nachricht zu verlieren)
const prevNet = netHooks.changed;
netHooks.changed = () => { prevNet(); if (bandOpen() && (app === 'start' || app === 'rennen' || (app === 'handel' && !TRADE.open))) render(); };
// Handel: Fenster neu zeichnen (ohne eine angefangene Credit-Eingabe zu verlieren); angenommener Handel öffnet die App
tradeHooks.changed = () => {
  if (!bandOpen() || (app !== 'handel' && app !== 'start')) return;
  const ci = document.getElementById('trCr') as HTMLInputElement | null, gi = document.getElementById('gfCr') as HTMLInputElement | null;
  if ((ci && document.activeElement === ci) || (gi && document.activeElement === gi)) return;
  render();
};
tradeHooks.opened = () => { if (bandOpen()) setApp('handel'); else if (G.mode === 'play' || G.mode === 'dock' || G.mode === 'walk' || G.mode === 'rover') openBand('handel'); };
export function bandRadioChanged() {
  if (!bandOpen() || app !== 'funk') return;
  const ci = document.getElementById('bandChat') as HTMLInputElement | null, txt = ci?.value || '', focus = document.activeElement === ci;
  render();
  const n = document.getElementById('bandChat') as HTMLInputElement | null;
  if (n) { n.value = txt; if (focus) n.focus(); }
}
function act(a: string, k: string) {
  if (a === 'track') { P.track = k; snd(800, 0.06, 'sine', 0.03, 200); }
  if (a === 'adrop') { if (confirmDrop('auf:' + k)) aufgabeAbbrechen(k); }
  if (a === 'route') { P.route = k === P.sector ? null : k; snd(700, 0.08, 'sine', 0.04, 200); }
  if (a === 'mdrop') { const m = (P.missions || []).find(x => x.id === k); if (m && confirmDrop(m.id)) { abandonMission(m); if (P.track === m.id) P.track = undefined; } }
  if (a === 'drop') { const c = P.contracts.find(x => x.id === k); if (c && confirmDrop(c.id)) { abandon(c); if (P.track === c.id) P.track = undefined; } }
  if (a === 'ship') fleetSel = +k;
  if (a === 'abwurf') { const [w, n] = k.split(':'); radio('SYSTEM', abwerfen(w as ItemId, +n)); saveGame(); }
  if (a === 'app') { setApp(k as App); return; }
  if (invAct(a, k)) { saveGame(); $('bandCr').textContent = `${fmtN(P.credits)} Cr`; render(); return; }
  if (a.startsWith('tr') || a.startsWith('gf')) { tradeAct(a, k); return; }
  saveGame();
  render();
}
let dropArm = '';
function confirmDrop(id: string) { if (dropArm === id) { dropArm = ''; return true; } dropArm = id; setTimeout(() => { if (dropArm === id) { dropArm = ''; if (app === 'auftraege') render(); } }, 3000); return false; }

// ---------- Übersicht ----------
function startApp() {
  return `<div class="bo">${jetztKarte()}${schiffKarte()}${ortKarte()}${aufKarte()}${rufKarte()}${funkKarte()}${bilanzKarte()}</div>`;
}
const kurzZeit = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`; };
const vorZeit = (t: number) => { const a = Math.max(0, Math.round(G.time - t)); return a < 60 ? 'gerade' : a < 3600 ? `vor ${Math.round(a / 60)} min` : `vor ${Math.floor(a / 3600)} h`; };
const bal = (v: number, max: number, col?: string) => `<div class="bbalk"><i style="width:${Math.max(0, Math.min(100, v / Math.max(1, max) * 100))}%${col ? `;background:${col}` : ''}"></i></div>`;
const routeInfo = () => {
  if (!P.route || !SECTOR[P.route] || P.route === P.sector) return '';
  const j = (findRoute(P.sector, P.route)?.length || 1) - 1;
  return `<div class="ziel"><div class="bmk">Route</div><b>${esc(SECTOR[P.route].name)}</b><span>${j} ${j === 1 ? 'Sprung' : 'Sprünge'}${P.sector !== P.route ? ' · J springt' : ''}</span></div>`;
};
// Was jetzt ansteht: Schritt der Geschichte, sonst der verfolgte Lieferauftrag
function jetztKarte() {
  const so = storyObjective(), c = trackedContract();
  if (so) {
    const [kap, ...rest] = so.title.split(' · '), st = storyStand();
    let akt = false;
    const li = so.lines.map(([t, done, sub]) => {
      const z = String(t).match(/^(.*?)\s*·\s*<b>([^<]*\d[^<]*)<\/b>\s*$/);      // Zähler am Ende („· <b>3/5</b>“) rechtsbündig
      const cls = done ? 'ok' : sub ? 'sub' : !akt ? (akt = true, 'akt') : '';
      return `<li class="${cls}"><span class="t">${z ? z[1] : t}</span>${z ? `<span class="z">${z[2]}</span>` : ""}</li>`;
    }).join('');
    return `<section class="bk jetzt"><div class="bmk">${prologActive() ? 'Prolog' : 'Hauptgeschichte · ' + esc(kap)}${st ? `<span class="r">Schritt ${st.n} von ${st.von}</span>` : ''}</div>
      <h2>${esc(rest.join(' · ') || kap)}</h2>
      <ul class="bSchritte">${li}</ul>
      <div class="unten"><button class="${P.route && P.route !== P.sector ? '' : 'pri'}" data-a="app" data-k="auftraege">Alle Aufträge</button><button data-a="app" data-k="karte">Karte öffnen</button>${routeInfo()}</div></section>`;
  }
  if (c) {
    const an = Math.min(P.cargo[c.item], c.amount);
    return `<section class="bk jetzt"><div class="bmk">Lieferauftrag · verfolgt</div><h2>${c.amount}× ${esc(ITEMS[c.item].n)}</h2>
      <div class="ab">nach ${esc(c.stName)}, ${esc(SECTOR[c.sector]?.name || '')} · Lohn <b class="amb">${fmtN(c.reward)} Cr</b></div>
      <ul class="bSchritte"><li class="${an >= c.amount ? 'ok' : 'akt'}">Ware an Bord nehmen<span class="z">${an} / ${c.amount}</span></li><li class="${an >= c.amount ? 'akt' : ''}">Bei ${esc(c.stName)} abliefern</li></ul>
      <div class="unten">${c.sector !== P.sector ? `<button class="${P.route === c.sector ? '' : 'pri'}" data-a="route" data-k="${c.sector}">${P.route === c.sector ? 'Route steht' : 'Route setzen'}</button>` : ''}<button data-a="app" data-k="auftraege">Alle Aufträge</button>${routeInfo()}</div></section>`;
  }
  return `<section class="bk jetzt"><div class="bmk">Gerade frei</div><h2>Kein Auftrag verfolgt</h2>
    <div class="ab">Lieferaufträge, Missionen und Aufgaben gibt es an den Auftragsbrettern der Stationen. Bergbau und Handel gehen immer.</div>
    <div class="unten"><button class="pri" data-a="app" data-k="auftraege">Aufträge ansehen</button><button data-a="app" data-k="karte">Karte öffnen</button>${routeInfo()}</div></section>`;
}
// Schattenriss eines Schiffs aus SIL (hud.ts) als SVG. quer: Bug nach rechts (Fuhrpark), sonst nach oben. hull: Anteil der Hülle (färbt bei Schaden)
export function silSvg(cls: string, quer = false, hull = 1) {
  const sil = SIL[cls] || SIL.milan;
  const pt = ([x, y]: number[]) => (quer ? [-y, x] : [x, y]);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const poly of sil.body) for (const p of poly) { const [x, y] = pt(p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0, h = y1 - y0, pad = Math.max(w, h) * 0.06, sw = Math.max(w, h) / 260;
  const d = (poly: number[][]) => 'M' + poly.map(p => pt(p).map(v => v.toFixed(2)).join(' ')).join('L') + 'Z';
  const col = hull < 0.35 ? '#ff8a7a' : hull < 0.75 ? '#ffcf70' : '#f1f6fa';
  const body = sil.body.map(p => `<path d="${d(p)}"/>`).join(''), lite = (sil.lite || []).map(p => `<path d="${d(p)}"/>`).join('');
  // Düsen knapp vor der Heckkante: die SIL-Punkte liegen teils hinter dem Rumpfende und ragten sonst aus dem Umriss
  let heck = -1e9; for (const poly of sil.body) for (const p of poly) heck = Math.max(heck, p[1]);
  const er = sw * 3.2, eng = sil.eng.map(p => { const [x, y] = pt([p[0], Math.min(p[1], heck) - er * 1.8]); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${er.toFixed(2)}"/>`; }).join('');
  return `<svg viewBox="${(x0 - pad).toFixed(2)} ${(y0 - pad).toFixed(2)} ${(w + pad * 2).toFixed(2)} ${(h + pad * 2).toFixed(2)}" preserveAspectRatio="xMidYMid meet">
    <defs><linearGradient id="silG${quer ? 'q' : ''}" x1="0" y1="0" x2="${quer ? 1 : 0}" y2="${quer ? 0 : 1}"><stop offset="0" stop-color="${col}" stop-opacity=".2"/><stop offset="1" stop-color="${col}" stop-opacity=".06"/></linearGradient></defs>
    <g fill="url(#silG${quer ? 'q' : ''})" stroke="${col}" stroke-opacity=".78" stroke-width="${sw.toFixed(3)}" stroke-linejoin="round">${body}</g>
    <g fill="#9fd8ff" fill-opacity=".14" stroke="#f1f6fa" stroke-opacity=".5" stroke-width="${(sw * 0.8).toFixed(3)}">${lite}</g>
    <g fill="#f1f6fa" fill-opacity=".55">${eng}</g></svg>`;
}
function schiffKarte() {
  const S = stats(), h = P.hull / Math.max(1, S.maxHull), cu = cargoUsed();
  const hc = h < 0.35 ? 'var(--bad)' : h < 0.75 ? 'var(--hZiel)' : undefined;
  const klein = [[S.max, 'm/s'], [S.dmg, 'Schaden'], [S.laser ? (S.laserRate * S.beams).toFixed(1).replace('.', ',') : '—', 'E/s Laser'], [S.maxCharges || S.drones || '—', S.maxCharges ? 'Ladungen' : 'Drohnen']];
  return `<section class="bk schiff"><div class="bmk">Aktives Schiff<span class="r">Fuhrpark<kbd>5</kbd></span></div>
    <div class="kopf"><h3>${esc(P.shipName)}</h3><span class="kl">${esc(SHIPS[P.cls].role)}</span></div>
    <div class="mitte"><div class="bPlan">${silSvg(P.cls, false, h)}</div>
      <div class="bWerte">
        <div><div class="w">Hülle<b>${Math.ceil(P.hull)} / ${S.maxHull}</b></div>${h < 0.999 ? `<div class="hinw">${h < 0.35 ? 'Schwer beschädigt' : 'Beschädigt'} · Werkstatt repariert</div>` : ''}${bal(P.hull, S.maxHull, hc)}</div>
        <div><div class="w">Schild<b>${Math.ceil(P.shield)} / ${S.maxShield}</b></div>${bal(P.shield, S.maxShield, '#9fd8ff')}</div>
        <div><div class="w">Fracht<b>${cu} / ${S.cargo}</b></div>${bal(cu, S.cargo)}</div>
        <div class="klein">${klein.map(([v, n]) => `<div><b>${v}</b><span>${n}</span></div>`).join('')}</div>
      </div></div></section>`;
}
// kleine Sektorkarte: echte Lage und Verbindungen (data/galaxy.ts), aktueller Sektor groß, Route gestrichelt
function miniKarte() {
  const here = SECTOR[P.sector], [cx, cy] = here.map, besucht = new Set(P.visited);
  const fc = (id: string) => FACTION[SECTOR[id].faction].c;
  const r = P.route && SECTOR[P.route] && P.route !== P.sector ? findRoute(P.sector, P.route) : null;
  let h = '';
  const done = new Set<string>();
  for (const s of SECTORS) for (const l of s.links) { const k = [s.id, l].sort().join(); if (done.has(k) || !SECTOR[l]) continue; done.add(k);
    const [x1, y1] = s.map, [x2, y2] = SECTOR[l].map; h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c4d3de" stroke-opacity=".16" stroke-width="2.5"/>`; }
  if (r && r.length > 1) h += `<polyline points="${r.map(id => SECTOR[id].map.join(',')).join(' ')}" fill="none" stroke="#ffcf70" stroke-width="4" stroke-dasharray="10 8" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (const s of SECTORS) { const on = s.id === P.sector, [x, y] = s.map, b = besucht.has(s.id);
    h += `<circle cx="${x}" cy="${y}" r="${on ? 13 : 8}" fill="${b ? fc(s.id) : '#0b141c'}" fill-opacity="${b ? 0.85 : 1}" stroke="${fc(s.id)}" stroke-opacity=".8" stroke-width="2.5"/>`;
    if (on) h += `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="#f1f6fa" stroke-width="2.5" stroke-opacity=".8"/>`; }
  if (r && r.length > 1) { const [x, y] = SECTOR[P.route!].map; h += `<text x="${x}" y="${y - 26}" text-anchor="middle" style="font:600 24px 'Saira Condensed',sans-serif;letter-spacing:3px" fill="#ffcf70">${esc(SECTOR[P.route!].name.toUpperCase())}</text>`; }
  const vx = cx - 300, vy = cy - 150;
  h += `<defs><linearGradient id="bOrtAb" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#0a121a" stop-opacity="0"/><stop offset="1" stop-color="#0a121a" stop-opacity=".85"/></linearGradient></defs><rect x="${vx - 1200}" y="${vy}" width="3160" height="300" fill="url(#bOrtAb)"/>`;
  return `<svg class="karte" viewBox="${vx} ${vy} 760 300" preserveAspectRatio="xMidYMid meet">${h}</svg>`;
}
function ortKarte() {
  const sec = SECTOR[P.sector], fac = FACTION[sec.faction];
  const dots = Array.from({ length: 5 }, (_, i) => `<i${i < sec.danger ? ` style="background:${sec.danger >= 4 ? '#ff8a7a' : sec.danger >= 2 ? '#ffcf70' : '#f1f6fa'}"` : ''}></i>`).join('');
  return `<section class="bk ort">${miniKarte()}<div class="bmk">Standort<span class="r">Karte<kbd>4</kbd></span></div>
    <div class="text"><h3>${esc(sec.name)}</h3><div class="fr"><i style="width:.47em;height:.47em;border-radius:50%;background:${fac.c}"></i>${esc(fac.n)} · Gefahr <span class="bPunkte">${dots}</span></div></div></section>`;
}
// offene Aufträge: Aufgaben, Missionen, Lieferaufträge (die ersten zwei)
function aufKarte() {
  const e: string[] = [];
  for (const x of aufgabenListe()) e.push(`<div class="e"><div class="wer">${esc(x.wer)} · ${esc(x.ort)}</div><div class="was">${esc(x.titel)}</div><div class="lohn">${fmtN(x.lohn)}<small>CR</small></div>${bal(x.n, x.max, '#9fd8ff')}</div>`);
  for (const m of P.missions || []) e.push(`<div class="e"><div class="wer">${esc(REP[m.fac].n)} · ${missionTypeName(m.type)}</div><div class="was">${esc(m.title)}</div><div class="lohn">${fmtN(m.reward)}<small>+ ${m.rep} RUF</small></div>${bal(m.got, m.n, REP[m.fac].c)}</div>`);
  for (const c of P.contracts) { const an = Math.min(P.cargo[c.item], c.amount); e.push(`<div class="e"><div class="wer">Lieferauftrag · ${esc(c.stName)}</div><div class="was">${c.amount}× ${esc(ITEMS[c.item].n)}</div><div class="lohn">${fmtN(c.reward)}<small>CR</small></div>${bal(an, c.amount, '#9fd8ff')}</div>`); }
  return `<section class="bk auf"><div class="bmk">Aufträge<span class="r">${e.length ? `${e.length} offen` : ''}<kbd>3</kbd></span></div>
    ${e.length ? e.slice(0, 2).join('') : '<p class="leer">Keine offenen Aufträge. Du findest sie an den Auftragsbrettern der Stationen.</p>'}</section>`;
}
function rufKarte() {
  return `<section class="bk ruf"><div class="bmk">Ruf<span class="r"><kbd>7</kbd></span></div>${REP_IDS.map(id => { const nx = nextRank(id);
    return `<div class="f"><div class="w">${esc(REP[id].n)}<span>${esc(rankName(id))}</span></div>${bal(nx ? Math.max(0, nx.frac) * 100 : 100, 100, REP[id].c)}</div>`; }).join('')}</section>`;
}
function funkKarte() {
  const on = NET.status === 'online' ? NET.roster.length : 0;
  const z = radioLog.slice(-3).reverse().map(m => `<div class="zl" style="--c:${m.col}"><b>${esc(m.who)}</b><span>${esc(m.text)}</span><time>${vorZeit(m.t)}</time></div>`).join('');
  return `<section class="bk funk"><div class="bmk">Funk<span class="r">${on ? `${on} ${on === 1 ? 'Pilot' : 'Piloten'} online · ` : ''}Verlauf<kbd>9</kbd></span></div>${z || '<p class="leer">Noch keine Funkmeldungen.</p>'}</section>`;
}
function bilanzKarte() {
  const t = [[kurzZeit(P.playtime), 'Flugzeit'], [fmtN(P.earned), 'Cr verdient'], [String(P.kills), 'Ferrox'], [`${P.visited.length} / ${SECTORS.length}`, 'Sektoren']];
  return `<section class="bk bilanz"><div class="bmk">Bilanz</div><div class="reihe">${t.map(([v, n]) => `<div><b>${v}</b><span>${n}</span></div>`).join('')}</div></section>`;
}

// ---------- Aufträge ----------
function jobsApp() {
  // Hauptgeschichte (Prolog, Kapitel) ganz oben
  const so = storyObjective();
  const story = so ? `<div class="bcard" style="max-width:820px;margin-bottom:18px;border-left:3px solid #ffd27a"><h4 style="color:#ffd27a">Hauptgeschichte</h4><div class="bbig" style="font-size:1.3em">${esc(so.title)}</div>${so.lines.map(([t, done, sub]) => `<div class="obj${done ? ' done' : ''}${sub ? ' sub' : ''}" style="margin-top:6px">${sub ? '' : '<i></i>'}<span>${t}</span></div>`).join('')}</div>` : '';
  const al = aufgabenListe();
  const auf = al.length ? `<h4 class="bh">STATIONS- UND BODENAUFGABEN</h4><div class="blist" style="margin-bottom:18px">${al.map(x => {
    const on = P.track === 'auf:' + x.id;
    return `<div class="bitem${on ? ' on' : ''}" style="cursor:default;align-items:flex-start;border-left:3px solid #9fd8ff">
      <div style="flex:1;min-width:0"><div class="sm" style="color:#9fd8ff">${esc(x.wer)} · ${esc(x.ort)}</div><div class="nm">${esc(x.titel)}</div>
        <div class="sm">${x.n}/${x.max}${x.rest !== null ? ` · noch ${Math.max(0, Math.ceil(x.rest / 60))} min` : ''}</div>${meter(x.n, x.max, '#9fd8ff')}
        <div class="btnRow" style="justify-content:flex-start;margin-top:6px"><button data-a="track" data-k="auf:${x.id}" ${on ? 'disabled' : ''}>${on ? 'Wird verfolgt' : 'Im HUD verfolgen'}</button>
          <button data-a="adrop" data-k="${x.id}">${dropArm === 'auf:' + x.id ? 'Wirklich abbrechen?' : 'Abbrechen'}</button></div></div>
      <div style="text-align:right"><div class="bLohn">${fmtN(x.lohn)} Cr</div><div class="sm">+${x.ruf} Ruf</div></div></div>`;
  }).join('')}</div>` : '';
  const ms = P.missions || [];
  const mis = ms.length ? `<h4 class="bh">FRAKTIONSMISSIONEN (${ms.length}/2)</h4><div class="blist" style="margin-bottom:18px">${ms.map(m => {
    const on = P.track === m.id, ml = missionLines(m), r = findRoute(P.sector, m.tgt), j = r ? r.length - 1 : 0;
    return `<div class="bitem${on ? ' on' : ''}" style="cursor:default;align-items:flex-start;border-left:3px solid ${REP[m.fac].c}">
      <div style="flex:1;min-width:0"><div class="sm" style="color:${REP[m.fac].c}">${esc(REP[m.fac].n)} · ${missionTypeName(m.type)}</div><div class="nm">${esc(m.title)}</div>
        <div class="sm">${esc(SECTOR[m.tgt].name)} · ${m.tgt === P.sector ? 'hier' : `${j} ${j === 1 ? 'Sprung' : 'Sprünge'}`} · ${m.got}/${m.n}</div>
        ${meter(m.got, m.n, REP[m.fac].c)}
        <div class="btnRow" style="justify-content:flex-start;margin-top:6px">
          <button data-a="track" data-k="${m.id}" ${on ? 'disabled' : ''}>${on ? 'Wird verfolgt' : 'Im HUD verfolgen'}</button>
          ${m.tgt !== P.sector ? `<button data-a="route" data-k="${m.tgt}" class="${P.route === m.tgt ? '' : 'pri'}">${P.route === m.tgt ? 'Route steht' : 'Route setzen'}</button>` : ''}
          <button data-a="mdrop" data-k="${m.id}">${dropArm === m.id ? 'Wirklich abbrechen?' : 'Abbrechen'}</button></div></div>
      <div style="text-align:right"><div class="bLohn">${fmtN(m.reward)} Cr</div><div class="sm">+${m.rep} Ruf</div></div></div>`;
  }).join('')}</div>` : '';
  if (!P.contracts.length) return story + auf + mis + (ms.length ? '' : `<div class="bcard" style="max-width:560px;margin-bottom:12px"><h4>Keine Missionen</h4><p>Fraktionsmissionen bekommst du an Stationen, am Tresen für Missionen. Sie bringen viel Ruf.</p></div>`) + `<div class="bcard" style="max-width:560px"><h4>Keine Aufträge</h4><p>Lieferaufträge nimmst du an Stationen an: Stationsmenü → Aufträge. Angenommene Aufträge erscheinen hier und rechts oben im HUD.</p></div>`;
  const tr = trackedContract();
  return story + auf + mis + `<h4 class="bh">LIEFERAUFTRÄGE</h4><div class="blist">${P.contracts.map(c => {
    const have = Math.min(P.cargo[c.item], c.amount), r = findRoute(P.sector, c.sector), j = r ? r.length - 1 : 0, on = tr === c;
    const st = c.sector === P.sector ? world.stations.find(s => s.id === c.station) : null;
    return `<div class="bitem${on ? ' on' : ''}" style="cursor:default;align-items:flex-start">
      <div style="padding-top:2px">${itemIcon(c.item, 30)}</div>
      <div style="flex:1;min-width:0"><div class="nm">${c.amount}× ${ITEMS[c.item].n} → ${esc(c.stName)}</div>
        <div class="sm">${esc(SECTOR[c.sector]?.name || '')} · ${c.sector === P.sector ? (st ? fmtD(d3(st.x, st.y, st.z, P.x, P.y, P.z)) : 'hier') : `${j} ${j === 1 ? 'Sprung' : 'Sprünge'}`} · an Bord ${have}/${c.amount}</div>
        ${meter(have, c.amount, have >= c.amount ? 'var(--grn)' : undefined)}
        <div class="btnRow" style="justify-content:flex-start;margin-top:6px">
          <button data-a="track" data-k="${c.id}" ${on ? 'disabled' : ''}>${on ? 'Wird verfolgt' : 'Im HUD verfolgen'}</button>
          ${c.sector !== P.sector ? `<button data-a="route" data-k="${c.sector}" class="${P.route === c.sector ? '' : 'pri'}">${P.route === c.sector ? 'Route steht' : 'Route setzen'}</button>` : ''}
          <button data-a="drop" data-k="${c.id}">${dropArm === c.id ? 'Wirklich aufgeben?' : 'Aufgeben'}</button></div></div>
      <div style="text-align:right"><div class="bLohn">${fmtN(c.reward)} Cr</div><div class="sm">Belohnung</div></div></div>`;
  }).join('')}</div>`;
}

// ---------- Fuhrpark ----------
interface FleetEntry { cls: ShipId; name: string; up: Record<string, number>; hull: number; cargo: Record<ItemId, number>; loc: string; sector: string; active: boolean; gear?: Record<string, string | undefined> }
function fleetList(): FleetEntry[] {
  const here = G.dockedAt ? G.dockedAt.name : where();
  return [{ cls: P.cls, name: P.shipName, up: P.up, hull: P.hull, cargo: P.cargo, loc: here, sector: P.sector, active: true, gear: P.shipGear },
    ...P.fleet.map((r: ShipRec) => { const s = stationName(r.loc.station); return { cls: r.cls, name: r.name, up: r.up, hull: r.hull, cargo: r.cargo, loc: s.name, sector: r.loc.sector, active: false, gear: r.gear }; })];
}
function fleetApp() {
  const L = fleetList(); if (fleetSel >= L.length) fleetSel = 0;
  const e = L[fleetSel], S = computeStats(e.cls, e.up as Up, shipMods(e.gear)), used = ITEM_IDS.reduce((a, k) => a + (e.cargo[k] || 0), 0), ups = upgFor(e.cls);
  return `<div class="split">
    <div class="blist">${L.map((x, i) => `<div class="bitem${i === fleetSel ? ' on' : ''}" data-a="ship" data-k="${i}"><div><div class="nm">${esc(x.name)}</div><div class="sm">${esc(SHIPS[x.cls].role)} · ${esc(x.loc)}</div></div>${x.active ? '<span class="lock">● AKTIV</span>' : ''}</div>`).join('')}
      <p class="hint" style="margin-top:6px">Schiffe kaufst und wechselst du in der Werft und im Hangar einer Station.</p></div>
    <div style="display:flex;flex-direction:column;gap:12px;min-width:0">
      <div class="bBau"><div class="bmk">${esc(e.name)} · ${esc(SHIPS[e.cls].role)}</div>${silSvg(e.cls, true, e.hull / Math.max(1, S.maxHull))}<div class="len">${SHIPS[e.cls].len ? `${(+SHIPS[e.cls].len).toFixed(1).replace(".", ",")} m` : ""}</div></div>
      <div class="bgrid">
        <div class="bcard"><h4>${esc(e.name)}</h4>
          <div class="row"><span>Klasse</span><b>${esc(SHIPS[e.cls].role)}</b></div>
          <div class="row"><span>Standort</span><b>${esc(e.loc)}</b></div>
          <div class="row"><span>Hülle</span><b>${Math.ceil(e.hull)}/${S.maxHull}</b></div>${meter(e.hull, S.maxHull)}
          <div class="row"><span>Fracht</span><b>${used}/${S.cargo}</b></div>${meter(used, S.cargo, 'linear-gradient(90deg,#c87a20,#ffb347)')}
          ${!e.active && e.sector !== P.sector ? `<div class="btnRow" style="justify-content:flex-start"><button class="pri" data-a="route" data-k="${e.sector}">Route zum Standort</button></div>` : ''}</div>
        <div class="bcard"><h4>Werte</h4>
          <div class="row"><span>Tempo</span><b>${S.max} m/s</b></div><div class="row"><span>Schild</span><b>${S.maxShield}</b></div>
          <div class="row"><span>Kanonen</span><b>${S.dmg} Schaden</b></div>
          <div class="row"><span>Bergbaulaser</span><b>${S.laser ? `${(S.laserRate * S.beams).toFixed(1).replace('.', ',')} E/s` : '—'}</b></div>
          <div class="row"><span>Sprengladungen</span><b>${S.maxCharges || '—'}</b></div><div class="row"><span>Drohnen</span><b>${S.drones || '—'}</b></div></div>
        <div class="bcard"><h4>Ausbau</h4>${ups.map(k => `<div class="row"><span>${esc(UPG[k].n)}</span><span class="lv">${Array.from({ length: MAXLV }, (_, i) => `<i class="${i < (e.up[k] || 0) ? 'f' : ''}"></i>`).join('')}</span></div>`).join('')}</div>
      </div></div></div>`;
}
// ---------- Fracht ----------
function cargoTable(c: Partial<Record<ItemId, number>>, abwurf = false) {
  const ks = ITEM_IDS.filter(k => c[k]);
  if (!ks.length) return '<p class="hint">leer</p>';
  // im Flug: Fracht in Normkisten abwerfen (kisten.ts), der Traktorstrahl holt sie nach 8 s wieder
  const ab = (k: ItemId) => abwurf ? `<td><button class="mini" data-a="abwurf" data-k="${k}:10">10 ab</button> <button class="mini" data-a="abwurf" data-k="${k}:${c[k]}">alles ab</button></td>` : '';
  return `<table><tbody>${ks.map(k => `<tr><td>${itemIcon(k, 20)}${ITEMS[k].n}</td><td class="num">${c[k]}</td>${ab(k)}</tr>`).join('')}</tbody></table>${abwurf ? '<p class="hint">Abgeworfene Fracht treibt in Normkisten hinter dem Heck. Der Traktorstrahl holt sie nach 8 s wieder, wenn du langsam bist.</p>' : ''}`;
}
function cargoApp() {
  const S = stats(), rover = P.rover && ITEM_IDS.some(k => P.rover![k]) ? P.rover : null;
  const stores = Object.entries(P.storage || {}).filter(([, v]) => ITEM_IDS.some(k => (v as any)[k]));
  return `<div class="bgrid">
    <div class="bcard"><h4>Frachtraum · ${esc(P.shipName)}</h4><div class="row"><span>Belegt</span><b>${cargoUsed()}/${S.cargo}</b></div>${meter(cargoUsed(), S.cargo, 'linear-gradient(90deg,#c87a20,#ffb347)')}${cargoTable(P.cargo, prevMode === 'play' && !world.surface && !G.dockedAt)}</div>
    ${rover ? `<div class="bcard"><h4>Rover</h4>${cargoTable(rover)}</div>` : ''}
    ${P.fleet.filter(r => ITEM_IDS.some(k => r.cargo[k])).map(r => `<div class="bcard"><h4>${esc(r.name)} (geparkt)</h4><div class="hint" style="margin-bottom:6px">${esc(stationName(r.loc.station).name)}</div>${cargoTable(r.cargo)}</div>`).join('')}
    ${stores.map(([id, v]) => { const s = stationName(id); return `<div class="bcard"><h4>Lager · ${esc(s.name)}</h4><div class="hint" style="margin-bottom:6px">${esc(SECTOR[s.sector]?.name || '')}</div>${cargoTable(v as any)}</div>`; }).join('')}
    ${!stores.length ? '<div class="bcard"><h4>Stationslager</h4><p class="hint">Noch nichts eingelagert. Lagern kannst du am Lager-Tresen einer Station.</p></div>' : ''}
  </div>`;
}

// ---------- Handel ----------
function tradeAct(a: string, k: string) {
  if (a === 'trAsk') requestTrade(+k);
  else if (a === 'trYes') acceptTrade();
  else if (a === 'trNo') declineTrade();
  else if (a === 'trBack') withdrawTrade();
  else if (a === 'trCancel') cancelTrade();
  else if (a === 'trReady') setReady(!TRADE.readyMe);
  else if (a === 'trSet') { const [item, n] = k.split(':'); setOffer(item as ItemId, +n); }
  else if (a === 'gfStart') { const r = nahePiloten().find(q => q.id === +k); if (r) giftStart(r.id, r.name); }
  else if (a === 'gfSet') { const [item, n] = k.split(':'); giftSet(item as ItemId, +n); }
  else if (a === 'gfSend') giftSend();
  else if (a === 'gfBack') giftCancel();
  render();
}
const offerList = (o: Offer) => {
  const ks = ITEM_IDS.filter(k => o.items[k]);
  if (!ks.length && !o.cr) return '<p class="hint">Noch nichts angeboten.</p>';
  return `<table><tbody>${ks.map(k => `<tr><td>${itemIcon(k, 20)}${ITEMS[k].n}</td><td class="num">${o.items[k]}</td></tr>`).join('')}${o.cr ? `<tr><td>Credits</td><td class="num amb">${fmtN(o.cr)} Cr</td></tr>` : ''}</tbody></table>`;
};
function tradeApp() {
  if (!isOnline()) return '<div class="bcard" style="max-width:620px"><h4>Handel</h4><p>Handeln geht nur mit einem Mehrspieler-Server (Pausenmenü → Mehrspieler).</p></div>';
  const last = TRADE.last ? `<div class="msg" style="border-color:var(--amb);max-width:860px;margin-bottom:12px">${esc(TRADE.last)}</div>` : '';
  if (TRADE.open) {
    const ks = ITEM_IDS.filter(k => P.cargo[k] > 0 || TRADE.mine.items[k]);
    const space = cargoSpaceAfter(), ok = offerCovered();
    const btn = (k: string, n: number, label: string, on: boolean) => `<button class="mini" data-a="trSet" data-k="${k}:${n}" ${on ? '' : 'disabled'}>${label}</button>`;
    const rows = ks.map(k => {
      const n = TRADE.mine.items[k] || 0, have = P.cargo[k] || 0;
      return `<tr><td>${itemIcon(k, 20)}${ITEMS[k].n}<div class="sm">an Bord ${have}</div></td>
        <td class="trQ">${btn(k, 0, '0', n > 0)}${btn(k, n - 10, '−10', n > 0)}${btn(k, n - 1, '−1', n > 0)}<b class="${n > have ? 'bad' : ''}">${n}</b>${btn(k, n + 1, '+1', n < have)}${btn(k, n + 10, '+10', n < have)}${btn(k, have, 'Alles', n < have)}</td></tr>`;
    }).join('');
    const mine = `<div class="bcard"><h4>Dein Angebot</h4>
      ${ks.length ? `<table class="trT"><tbody>${rows}</tbody></table>` : '<p class="hint">Dein Frachtraum ist leer. Waren aus dem Stationslager holst du vorher am Lager-Tresen an Bord.</p>'}
      <div class="row" style="margin-top:12px;align-items:center"><span>Credits (du hast ${fmtN(P.credits)})</span><input id="trCr" type="number" min="0" max="${Math.floor(P.credits)}" step="10" value="${TRADE.mine.cr}" style="width:130px;text-align:right"></div>
      <div class="row"><span>Richtwert der Waren</span><b>${fmtN(tradeValue(TRADE.mine))} Cr</b></div>
      ${ok ? '' : '<p class="bad">Dein Angebot ist nicht mehr gedeckt (Frachtraum oder Credits geändert).</p>'}</div>`;
    const theirs = `<div class="bcard"><h4>Angebot von ${esc(TRADE.withName)}</h4>${offerList(TRADE.theirs)}
      <div class="row" style="margin-top:12px"><span>Richtwert der Waren</span><b>${fmtN(tradeValue(TRADE.theirs))} Cr</b></div>
      ${offerCount(TRADE.theirs) && space < 0 ? `<p class="hint">${-space} Einheiten passen nicht in deinen Frachtraum und kommen ins Lager dieser Station.</p>` : ''}</div>`;
    const st = (who: string, r: boolean) => `<div class="row"><span>${esc(who)}</span><b style="color:${r ? 'var(--grn)' : 'var(--mut)'}">${r ? '✔ bestätigt' : 'noch nicht bestätigt'}</b></div>`;
    return `${last}<div class="bgrid trade">${mine}${theirs}</div>
      <div class="bcard" style="margin-top:12px;max-width:860px"><h4>Abschluss</h4>
        ${st('Du', TRADE.readyMe)}${st(TRADE.withName, TRADE.readyThem)}
        <p class="hint">Der Handel gilt, sobald beide denselben Stand bestätigt haben. Jede Änderung hebt beide Bestätigungen auf. Schließen des Flottenbands bricht den Handel ab.</p>
        <div class="btnRow" style="justify-content:flex-start"><button class="${TRADE.readyMe ? '' : 'pri'}" data-a="trReady">${TRADE.readyMe ? 'Bestätigung zurücknehmen' : 'Handel bestätigen'}</button><button data-a="trCancel">Abbrechen</button></div></div>`;
  }
  const now = performance.now();
  const ask = TRADE.ask && now - TRADE.ask.at < 90000 ? `<div class="bcard" style="border-color:var(--amb)"><h4>Handelsanfrage</h4><p><b>${esc(TRADE.ask.name)}</b> möchte mit dir handeln.</p>
    <div class="btnRow" style="justify-content:flex-start"><button class="pri" data-a="trYes">Annehmen</button><button data-a="trNo">Ablehnen</button></div></div>` : '';
  const sent = TRADE.sent && now - TRADE.sent.at < 90000 ? `<div class="bcard"><h4>Anfrage gesendet</h4><p>Warte auf Antwort von <b>${esc(TRADE.sent.name)}</b> …</p>
    <div class="btnRow" style="justify-content:flex-start"><button data-a="trBack">Zurückziehen</button></div></div>` : '';
  // Geben (seit 2026-12-01): ohne Anfrage und Bestätigung an einen Piloten in der Nähe; der Tausch mit Bestätigung bleibt für echte Geschäfte
  const nahe = nahePiloten();
  if (GIFT.to && !nahe.some(r => r.id === GIFT.to) && !GIFT.wait) giftCancel();
  let geben = '';
  if (GIFT.to) {
    const ks = ITEM_IDS.filter(k => P.cargo[k] > 0 || GIFT.items[k]), zu = !!GIFT.wait;
    const btn = (k: string, n: number, label: string, on: boolean) => `<button class="mini" data-a="gfSet" data-k="${k}:${n}" ${on && !zu ? '' : 'disabled'}>${label}</button>`;
    const rows = ks.map(k => { const n = GIFT.items[k] || 0, have = P.cargo[k] || 0;
      return `<tr><td>${itemIcon(k, 20)}${ITEMS[k].n}<div class="sm">an Bord ${have}</div></td><td class="trQ">${btn(k, 0, '0', n > 0)}${btn(k, n - 10, '−10', n > 0)}${btn(k, n - 1, '−1', n > 0)}<b>${n}</b>${btn(k, n + 1, '+1', n < have)}${btn(k, n + 10, '+10', n < have)}${btn(k, have, 'Alles', n < have)}</td></tr>`; }).join('');
    geben = `<div class="bcard" style="border-color:var(--amb)"><h4>An ${esc(GIFT.name)} abgeben</h4>
      ${ks.length ? `<table class="trT"><tbody>${rows}</tbody></table>` : '<p class="hint">Dein Frachtraum ist leer. Credits kannst du trotzdem geben.</p>'}
      <div class="row" style="margin-top:12px;align-items:center"><span>Credits (du hast ${fmtN(P.credits)})</span><input id="gfCr" type="number" min="0" max="${Math.floor(P.credits)}" step="10" value="${GIFT.cr}" ${zu ? 'disabled' : ''} style="width:130px;text-align:right"></div>
      <p class="hint">${esc(GIFT.name)} bekommt es sofort, ohne Rückfrage. Was dort nicht in den Frachtraum passt, bleibt bei dir (in einer Station geht es in das Lager des Empfängers).</p>
      <div class="btnRow" style="justify-content:flex-start"><button class="pri" data-a="gfSend" ${zu ? 'disabled' : ''}>${zu ? 'Wird übergeben …' : 'Abgeben'}</button><button data-a="gfBack">Abbrechen</button></div></div>`;
  }
  const liste = nahe.length ? nahe.map(r => `<div class="row" style="align-items:center"><span><b style="color:var(--grn)">${esc(r.name)}</b> <span class="sm">${r.wo}</span></span><span>${TRADE.ask?.id === r.id ? '<span class="amb">fragt dich an </span>' : ''}<button class="pri mini" data-a="gfStart" data-k="${r.id}">Geben</button>${r.station && TRADE.ask?.id !== r.id ? ` <button class="mini" data-a="trAsk" data-k="${r.id}" ${TRADE.sent?.id === r.id ? 'disabled' : ''}>Tauschen</button>` : ''}</span></div>`).join('')
    : '<p class="hint">Gerade ist kein anderer Pilot in der Nähe. Geben geht in derselben Station, an Bord desselben Schiffs oder auf weniger als 1 km Abstand.</p>';
  return `${last}<div class="bgrid">${ask}${sent}${geben}<div class="bcard"><h4>Piloten in der Nähe</h4>${liste}</div>
    <div class="bcard"><h4>So geht's</h4><p><b>Geben:</b> Pilot wählen, Menge wählen, abgeben. Der andere bekommt es sofort. Zu Fuß reicht <kbd>T</kbd> bei einem Piloten.</p><p><b>Tauschen:</b> für Geschäfte auf Gegenseitigkeit, nur in derselben Station. Beide legen ihr Angebot hin und bestätigen, erst dann wird getauscht.</p></div></div>`;
}

// ---------- Ruf ----------
const EMBLEM: Record<RepId, string> = {
  rat: '<path d="M12 2 21 6v6c0 5-4 9-9 10C7 21 3 17 3 12V6z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v10M7.5 11h9" stroke="currentColor" stroke-width="1.8"/>',
  wacht: '<path d="M12 2 20 5v7c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V5z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 12l3 3 5-6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  gilde: '<path d="M4 20 14 10M14 10l-2-2 4-5 5 5-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="6" cy="18" r="1.6"/>',
};
function repApp() {
  const cards = REP_IDS.map(id => {
    const f = REP[id], l = level(id), nx = nextRank(id), v = repOf(id);
    const pips = RANKS.map((r, i) => `<i class="${l >= i && l >= 0 ? 'f' : ''}" title="${r.n} ab ${r.at}"></i>`).join('');
    const now = l > 0 ? f.perk(l) : [];
    const next = nx && l >= 0 ? f.perk(l + 1) : [];
    return `<div class="bcard repC" style="--rc:${f.c}">
      <div style="display:flex;gap:12px;align-items:center"><svg viewBox="0 0 24 24" width="38" height="38" fill="currentColor" style="color:${f.c};flex:none">${EMBLEM[id]}</svg>
        <div><h4 style="color:${f.c};margin:0">${esc(f.n)}</h4><div class="bbig" style="font-size:1.3em">${esc(rankName(id))}</div></div></div>
      <div class="hint" style="margin:8px 0">${esc(f.desc)}</div>
      <div class="row"><span>Ruf</span><b>${fmtN(Math.floor(v))}${nx ? ` / ${fmtN(nx.at)}` : ''}</b></div>
      ${meter(nx ? Math.max(0, nx.frac) * 100 : 100, 100, f.c)}
      <div class="lv" style="margin:6px 0 10px">${pips}</div>
      ${l < 0 ? `<p class="bad">Misstrauisch: Aufträge dieser Fraktion zahlen 15 % weniger${id === 'rat' ? ', Service kostet 15 % mehr' : ''}. Noch ${Math.ceil(-v)} Punkte bis „Neutral“.</p>` : ''}
      <div class="bsub" style="margin-top:.6em">VORTEILE JETZT</div>
      ${now.length ? `<ul class="repL">${now.map(p => `<li>${esc(p)}</li>`).join('')}${l >= TRUST_LV ? '<li>Vertrauensaufträge an ihren Stationen</li>' : ''}</ul>` : '<p class="hint" style="margin:4px 0 8px">Noch keine. Ab „Bekannt“ geht es los.</p>'}
      ${nx ? `<div class="bsub" style="margin-top:.6em">NÄCHSTER RANG: ${esc(nx.n.toUpperCase())} · NOCH ${fmtN(nx.need)}</div>
        ${next.length ? `<ul class="repL dim">${next.map(p => `<li>${esc(p)}</li>`).join('')}${l + 1 === TRUST_LV ? '<li>Vertrauensaufträge an ihren Stationen</li>' : ''}</ul>` : ''}` : '<p class="good" style="margin:4px 0 8px">Höchster Rang erreicht.</p>'}
      <div class="bsub" style="margin-top:.6em">FREIGESCHALTET JE RANG</div>
      <ul class="repL">${unlocks(id).map(u => `<li class="${l >= u.lv ? '' : 'dim'}">${l >= u.lv ? '✓' : '🔒'} ${esc(RANKS[u.lv].n)}: ${esc(u.t)}</li>`).join('')}</ul>
      <div class="bsub" style="margin-top:.6em">SO STEIGT DEIN RUF</div>
      <ul class="repL dim">${f.how.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
    </div>`;
  }).join('');
  return `<div class="bgrid rep">${cards}</div><p class="hint" style="margin-top:12px;max-width:900px">Ränge: ${RANKS.map(r => `${r.n} (${r.at})`).join(' · ')}. Abgebrochene Aufträge kosten Ruf bei der Fraktion, die sie vergeben hat.</p>`;
}

// ---------- Funk ----------
function funkApp() {
  const now = G.time;
  const chat = isOnline() ? `<div style="display:flex;gap:8px;margin-bottom:12px;max-width:820px"><input id="bandChat" maxlength="200" placeholder="Nachricht an alle Piloten" style="flex:1" autocomplete="off"><button class="pri" id="bandChatGo">Senden</button></div>` : '<p class="hint">Chat gibt es, sobald du mit einem Mehrspieler-Server verbunden bist (Pausenmenü → Mehrspieler). Im Flug öffnet <kbd>Enter</kbd> die Chat-Zeile.</p>';
  if (!radioLog.length) return chat + '<p class="hint">Noch keine Funkmeldungen.</p>';
  return chat + `<div style="max-width:820px">${[...radioLog].reverse().map(m => { const ago = Math.max(0, Math.round(now - m.t)); return `<div class="msg" style="--c:${m.col}"><span class="zt">vor ${ago < 60 ? ago + ' s' : Math.round(ago / 60) + ' min'}</span><b style="color:${m.col}">${esc(m.who)}</b>${esc(m.text)}</div>`; }).join('')}</div>`;
}

radioHooks.added = () => bandRadioChanged();

repHooks.changed = () => { if (bandOpen() && (app === 'ruf' || app === 'start')) render(); };
missionHooks.completed = () => { if (bandOpen() && (app === 'auftraege' || app === 'ruf' || app === 'start')) render(); };
