import { FELD_EXTRA } from '../game/fieldfight';
import { look } from '../core/input';
import { $, esc } from '../core/util';
import { P, G, stats, settings } from '../game/state';
import { world } from '../game/world';
import { nearDock } from '../game/player';
import { landInfo, nearShip, ROVER } from '../game/surface';
import { IN, nearestOther } from '../game/interior';
import { SITZ } from '../game/kasinoSitz';
import { TRADE } from '../game/trade';
import { isOnline } from '../game/net';
import { MINE } from '../game/mining';
import { DUN } from '../game/dungeon';
import { SF, navTarget, goalNav, sfBlock, sfFar, sfLahm } from '../game/schnellflug';
import { nextHop } from './hud';
import { SECTOR } from '../data/galaxy';
import { FOOT } from '../game/onfoot';
import { grenadeCount } from '../game/granate';
import { GUN, gunVorrat } from '../game/footgun';
import { ICH } from '../game/ichsicht';
import { aufstehGrund } from '../game/bordflug';
import { RN, inRennen, rennZone, rennPrompt, rennbuggy } from '../game/rennen';

// Steuerungsleiste links unten: nur was gerade wichtig ist (seit Alpha 1.51, Wunsch des Spielers).
// Keine Grundtasten mehr (W/S, Maus, A/D, V, Mausrad, Laufen, Springen …): die sind in jedem Spiel ähnlich und stehen unter Esc → Steuerung.
// Es bleiben Aktionen, die jetzt gehen (Andocken, Landen, Rakete, Abbauen, Kurzsprung …), und Tasten, die man in der Lage braucht und nicht
// errät (Bergbaulaser im Feld, Scannen, Sprung entlang der Route). Nur in den ersten zehn Spielminuten kommen ein paar Spieltasten dazu.
// Ohne Zeilen verschwindet die Leiste ganz. Hervorgehoben (hi) ist, was jetzt sofort möglich ist.
type Row = [string, string, boolean?];   // Taste, Aktion, hervorgehoben
let last = '', t = 0;

const tradeAsk = () => (TRADE.ask && performance.now() - TRADE.ask.at < 90000 ? TRADE.ask.name : '');
const fresh = () => (P.playtime || 0) < 600;
const near = (x: number, y: number, z: number, d: number) => Math.hypot(x - P.x, y - P.y, z - P.z) < d;
// Die wichtigste Taste des Augenblicks im Flug (erste hervorgehobene Zeile): Das Flug-HUD zeigt sie in der Hinweiszeile unter dem Fadenkreuz (hud.ts).
export let hauptZeile: Row | null = null;
// Was das Flug-HUD seit 2026-12-01 selbst zeigt (Modusreihe, Hinweiszeile), steht nach den ersten zehn Spielminuten nicht mehr zusätzlich in der Liste
const HUD_TASTEN = ['H', 'J', 'N', 'Umschalt', 'Rechtsklick'];
function rowsFor(): { title: string; rows: Row[] } | null {
  hauptZeile = null;
  const m = G.mode;
  if (G.dead) return null;
  if (m === 'walk') {
    if (SITZ.an) return null;      // am Spieltisch steht alles unten in der Zeile (kasinoSitz.ts)
    const r: Row[] = [];
    if (IN.target?.label()) r.push(['E', IN.target.label(), true]);
    const ask = tradeAsk(), other = isOnline() ? nearestOther() : null;
    if (ask) r.push(['T', `Handelsanfrage von ${ask}`, true]);
    else if (other) r.push(['T', `Handel mit ${other.name} anbieten`, true]);
    if (fresh()) r.push(['I', 'Ausrüstung'], ['B', 'Flottenband']);
    return { title: IN.ship ? 'An Bord' : 'Zu Fuß', rows: r };
  }
  if ((m as string) === 'dungeon') {
    const r: Row[] = [];
    if (DUN.prompt) r.push(['E', DUN.prompt, true]);
    if (GUN.max && GUN.reload <= 0 && GUN.mag < GUN.max * 0.5 && gunVorrat()) r.push(['R', 'Nachladen']);
    if (fresh()) r.push(['Rechtsklick halten', 'Zielen']);
    if (fresh() && ICH.aktiv) r.push(['F', 'Waffe ansehen']);
    if (P.gear?.waffe && (fresh() || GUN.weg)) r.push(['H', GUN.weg ? 'Waffe ziehen' : 'Waffe wegstecken']);
    if (grenadeCount() > 0) r.push(['G', 'Granate werfen']);
    if (fresh()) r.push(['Q / E halten', 'Zur Seite lehnen']);
    return { title: DUN.e ? DUN.e.name : 'Mine', rows: r };
  }
  if (m === 'rover' && FOOT.active) {
    const r: Row[] = [];
    if (FOOT.prompt) r.push(['E', FOOT.prompt, true]);
    if (FOOT.act === 'rover' && !FOOT.prompt) r.push(['F', 'In den Rover steigen', true]);   // steht die Aufforderung schon da (E), nicht doppelt
    if (GUN.max && GUN.reload <= 0 && GUN.mag < GUN.max * 0.5 && gunVorrat()) r.push(['R', 'Nachladen']);
    if (fresh()) r.push(['Rechtsklick halten', 'Zielen']);
    if (fresh() && ICH.aktiv && FOOT.act !== 'rover') r.push(['F', 'Waffe ansehen']);
    if (P.gear?.waffe && (fresh() || GUN.weg)) r.push(['H', GUN.weg ? 'Waffe ziehen' : 'Waffe wegstecken']);
    if (grenadeCount() > 0) r.push(['G', 'Granate werfen']);
    if (fresh() || FELD_EXTRA.kampf()) r.push(['Q / E halten', 'Zur Seite lehnen']);      // lehnen.ts
    return { title: 'Zu Fuß', rows: r };
  }
  // Rennen (rennen.ts)
  if (inRennen()) return { title: 'Rennen', rows: [...(m === 'rover' ? [['Umschalt', 'Schnell fahren'], ['Q', 'Handbremse'], ['U', 'Zurück zum letzten Tor', RN.verfehlt > 0], ['V', 'Kamera wechseln']] as Row[] : []), ['L', 'Aufgeben (zweimal)']] };
  if (RN.ph === 'anmeldung') return { title: 'Rennen', rows: [...(RN.chef && RN.id ? [['E', 'Sofort starten', true] as Row] : []), ['L', 'Abmelden']] };
  if (m === 'rover') {
    const r: Row[] = [];
    if (nearShip()) r.push(['E', `An Bord der ${P.shipName}`, true]);
    if (ROVER.target) r.push(['Klick halten', 'Bohren', true]);
    r.push(['Q', ROVER.kind === 'wiesel' ? 'Handbremse (auch Leertaste)' : 'Handbremse'], ['V', ROVER.view ? 'Verfolgerkamera' : ROVER.kind === 'wiesel' ? 'Fahrersicht' : 'Motorhaubensicht']);
    r.push(['F', 'Aussteigen']);
    if (rennZone()) { r.unshift(['E', 'Rennen starten', true]); if (rennbuggy()) r.push(['X', 'Rennbuggy abgeben']); }
    return { title: 'Rover', rows: r };
  }
  if (m === 'play') {
    const r: Row[] = [], st = stats();
    if (tradeAsk()) r.push(['T', `Handelsanfrage von ${tradeAsk()}`, true]);
    const dock = nearDock(), li = !dock ? landInfo() : null;
    if (!world.surface && rennPrompt()) r.push(['E', 'Rennen starten', true], ['L', 'Geist wählen']);
    if (dock) r.push(['E', world.surface && settings.walk ? `Landen · ${dock.name}` : `Andocken · ${dock.name}`, true]);
    else if (li && li.ok) r.push(['E', 'Landen', true]);
    if (G.lockT && P.rockets > 0) r.push(['Rechtsklick', 'Rakete abfeuern', true]);
    // Werkzeug passend zur Lage: im Feld der Laser, bei Ferrox in der Nähe die Kanonen
    const inField = world.fields.some(f => near(f.x, f.y, f.z, f.r + 400)), foes = world.enemies.some(e => near(e.x, e.y, e.z, 1600));
    if (P.tool === 'laser') {
      if (MINE.target) r.push(['Klick halten', 'Abbauen', true]);
      if (foes) r.push(['1', 'Kanonen', true]);
      else if (inField) r.push(['R', 'Scannen']);
    } else if (st.laser && inField && !foes) r.push(['2', 'Bergbaulaser']);
    // Reisen: Sprung entlang der Route, Kurzsprung zum Ziel; in großen Sektoren fern von allem auch Ziel wählen und Schnellflug
    if (G.jd) r.push(['J', 'Sprung abbrechen', true]);
    else if (!world.surface) { const hop = nextHop(); if (hop) r.push(['J', `Sprung → ${SECTOR[hop]?.name || hop}`]); }
    // Seit 2026-11-26 (Spieltest: Reiseflug, heute Navigationsflug, und Kurzsprung fand man nicht): Ist das Ziel des Auftrags weit weg, steht „N · Kurs auf …“ da;
    // mit gesetztem Ziel der Kurzsprung, und wenn er gerade nicht geht, warum. Für nahe Ziele der Navigationsflug.
    let far = false;
    if (!world.surface) {
      const nt = navTarget(), goal = nt ? null : goalNav();
      if (SF.phase === 'fly') r.push(['H', 'Schnellflug beenden', true]);
      else if (SF.phase === 'spool') r.push(['H', 'Schnellflug abbrechen', true]);
      // Seit 2026-12-01: Führt der Weg durch ein Feld, ist der Kurzsprung langsamer als der Navigationsflug. Dann steht Umschalt da, nicht H oder N
      // (im Sonnenfeld hob die Leiste den Kurzsprung zur Sonnenwacht hervor: 32 s für 4,3 km; neuling-lauf.md Nr. 16)
      else if (nt && sfFar(nt) && sfLahm(nt) && !G.cruise) r.push(['Umschalt', `Navigationsflug → ${nt.name}`, true]);
      else if (nt && sfFar(nt)) { const b = sfBlock(); r.push(['H', b ? `Kurzsprung → ${nt.name} · ${b}` : `Kurzsprung → ${nt.name}`, !b && !sfLahm(nt)]); }
      else if (goal && sfFar(goal) && !dock && sfLahm(goal)) { if (!G.cruise) r.push(['Umschalt', `Navigationsflug → ${goal.name}`, true]); }
      else if (goal && sfFar(goal) && !dock) r.push(['N', `Kurs auf ${goal.name} setzen`, true]);
      else if (world.def?.size && !world.stations.some(s => near(s.x, s.y, s.z, 5000)) && !foes) r.push(['N', 'Ziel im Fadenkreuz wählen'], ['H', 'Schnellflug']);
      const t = nt || goal; far = !!t && !near(t.x, t.y, t.z, t.R + 1500);
    }
    if (!aufstehGrund()) r.push(['G', 'Aufstehen, Autopilot fliegt']);      // begehbare Schiffe im All (bordflug.ts)
    if (look.free) r.push(['V', 'Freie Kamera beenden', true]);
    // Seit 2026-11-28 zeigt nur der Navigationsflug die Stationsmarken: darum steht Umschalt auch da, solange kein Ziel gesetzt ist
    if (SF.phase === 'off' && !dock && !foes && !r.some(q => q[0] === 'Umschalt') && (fresh() || G.cruise || (far && !inField) || (!world.surface && !navTarget())))
      r.push(['Umschalt', G.cruise ? 'Navigationsflug aus' : 'Navigationsflug: Stationsmarken, schneller']);
    if (fresh()) r.push(['B', 'Flottenband'], ['M', 'Karte']);
    if (fresh()) r.push(['K', 'Cockpit-Sicht']);
    if (!world.surface) r.push(['Alt', 'halten: alle Namen']);      // Beschriftungen im All (hud.ts, seit 2026-11-26)
    hauptZeile = r.find(q => q[2]) || null;
    const rest = fresh() ? r : r.filter(q => q !== hauptZeile && !HUD_TASTEN.includes(q[0]));
    return { title: 'Flug', rows: rest.slice(0, 8) };
  }
  return null;
}

export function updateControls(dt: number, scale: number) {
  t -= dt;
  if (t > 0) return;
  t = 0.15;
  const el = $('ctrlP'), d = rowsFor();
  if (!d || !d.rows.length) { if (last !== '') { el.classList.add('hidden'); last = ''; } return; }   // nichts Wichtiges: Leiste weg
  const key = d.title + d.rows.map(r => r.join('|')).join('/');
  if (key === last) return;
  last = key;
  el.classList.remove('hidden');
  el.style.transform = `scale(${scale})`;
  el.innerHTML = `<div class="ct">${esc(d.title)}</div>` + d.rows.map(([k, a, hi]) => `<div class="cr${hi ? ' hi' : ''}"><kbd>${esc(k)}</kbd><span>${esc(a)}</span></div>`).join('');
}
