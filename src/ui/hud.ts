import * as THREE from 'three';
import { camera, ux, view, gl } from '../core/engine';
import { mouse, keys, look } from '../core/input';
import { clamp, d3, fmtD, fmtN, $ } from '../core/util';
import { flightMax, P, G, stats, cargoUsed, settings } from '../game/state';
import { world } from '../game/world';
import { fwd, nearDock } from '../game/player';
import { SECTOR, FACTION, findRoute } from '../data/galaxy';
import { ITEMS, ITEM_IDS } from '../data/items';
import { MINE, COOL_WIN, droneInfo } from '../game/mining';
import { landInfo, parkMarkers } from '../game/surface';
import { kistenMarker, TRAKTOR } from '../game/kisten';
import { NET, remoteMarkers } from '../game/net';
import { trackedMission, missionLines, missionMarkers } from '../game/missions';
import { aufgabeObjective, aufgabenMarkers } from '../game/aufgaben';
import { rechtDock } from '../game/recht';
import { stationFaction } from '../game/reputation';
import { begegnungMarkers } from '../game/begegnungen';
import { storyObjective, storyMarkers } from '../game/story';
import { floats } from '../game/fx';
import { PLANETS, planetBaseId } from '../data/planets';
import { SF, SF_MAX, navTarget, sfEta, goalNav, sfBlock } from '../game/schnellflug';
import { hauptZeile } from './controls';
import { ORTE, orteHud, ortePrompt } from '../game/orte';
import { COCKPIT } from '../game/cockpit';

const TAU = Math.PI * 2;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
function proj(x: number, y: number, z: number) {
  _v.set(x, y, z);
  _v2.copy(_v).applyMatrix4(camera.matrixWorldInverse);
  const behind = _v2.z > 0;
  _v.project(camera);
  return { x: (_v.x + 1) / 2 * view.W, y: (1 - _v.y) / 2 * view.H, behind, cx: _v2.x, cy: _v2.y, d: -_v2.z };
}
const onScreen = (p: any, m = 0) => !p.behind && p.x > m && p.x < view.W - m && p.y > m && p.y < view.H - m;
let labelSlots: number[][] = [];
// ---------- Beschriftungen in der Welt (seit 2026-11-26) ----------
// Nutzer: Namen von Stationen und Toren schlecht lesbar, zu viele, teils übereinander. Jetzt: Weit entfernte Orte zeigen nur ein Symbol
// (Raute Station, Ring Tor/Anflug, Quadrat Ort); der Name erscheint in der Nähe, nahe am Fadenkreuz, für Ziel und nächstes Tor der Route
// immer, mit gehaltener Alt-Taste für alle. Namen stehen auf einem dunklen Schild (Name groß, Entfernung klein darunter) und werden pro
// Bild nach Wichtigkeit gesetzt: Was keinen freien Platz findet, bleibt beim Symbol (außer always).
interface Tag { x: number; y: number; name: string; sub: string; col: string; prio: number; d: number; always?: boolean; icon?: '' | 'dia' | 'ring' | 'sq'; bold?: boolean; mehr?: number }
let tags: Tag[] = [];
const NAH = 6000;      // Meter: bis hierher steht der Name immer da
const alleNamen = () => !!(keys.AltLeft || keys.AltRight);
// Navigationsflug (G.cruise, Umschalt) oder Schnellflug: dann stehen die Stationsmarken da (seit 2026-11-28)
export const navMarken = () => !!G.cruise || SF.phase === 'fly' || SF.phase === 'spool';
const amKreuz = (p: { x: number; y: number }) => Math.hypot(p.x - view.W / 2, p.y - view.H / 2) < Math.min(view.W, view.H) * 0.13;
const tag = (t: Tag) => { tags.push(t); };
const FONT_M = '"IBM Plex Sans","Segoe UI",sans-serif';
function symbol(t: Tag, k: number) {
  const r = 5 * k; ux.strokeStyle = t.col; ux.lineWidth = 1.5; ux.globalAlpha = 0.9; ux.beginPath();
  if (t.icon === 'dia') { ux.moveTo(t.x, t.y - r); ux.lineTo(t.x + r, t.y); ux.lineTo(t.x, t.y + r); ux.lineTo(t.x - r, t.y); ux.closePath(); }
  else if (t.icon === 'ring') ux.arc(t.x, t.y, r, 0, TAU);
  else ux.rect(t.x - r * 0.8, t.y - r * 0.8, r * 1.6, r * 1.6);
  ux.stroke(); ux.globalAlpha = 1;
}
function drawTags() {
  const k = clamp(settings.hud, 0.7, 1.6), fN = Math.round(13 * k), fS = Math.round(11 * k), pad = Math.round(5 * k), W = view.W;
  tags.sort((a, b) => b.prio - a.prio || a.d - b.d);
  for (const t of tags) if (t.icon) symbol(t, k);
  const H = view.H, kr = 30 * k, placed: number[][] = [[W / 2 - kr, H / 2 - kr, W / 2 + kr, H / 2 + kr]];      // Mitte frei: Schilder nicht über dem Fadenkreuz
  const frei = (r: number[]) => !placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
  // Entzerren (seit 2026-12-01, Spieltest: „überlappende Ziele, unübersichtlich“):
  //  - Beschriftungen der Randpfeile zählen als belegt (sie wurden vorher gezeichnet und lagen unter den Schildern)
  //  - Marken, die im Bild fast aufeinander liegen, teilen sich ein Schild: das wichtigste bleibt, die anderen stehen als „+2“ dabei
  //  - ein Schild, das stehen muss (always), sucht weiter oben und unten Platz, statt sich über ein anderes zu legen
  for (const q of labelSlots) placed.push([q[0] - 110, q[1] - 12, q[0] + 110, q[1] + 4]);
  const eng = 30 * k, gezeigt: Tag[] = [];
  for (const t of tags) {
    if (!t.name) continue;
    const g = t.always ? null : gezeigt.find(q => Math.abs(q.x - t.x) < eng && Math.abs(q.y - t.y) < eng);
    if (g) g.mehr = (g.mehr || 0) + 1; else gezeigt.push(t);
  }
  ux.textAlign = 'left'; ux.textBaseline = 'alphabetic';
  for (const t of gezeigt) {
    if (t.mehr) t.sub = (t.sub ? t.sub + ' · ' : '') + '+' + t.mehr;
    ux.font = `700 ${fN}px ${FONT_M}`; const wN = ux.measureText(t.name).width;
    ux.font = `${fS}px ${FONT_M}`; const wS = t.sub ? ux.measureText(t.sub).width : 0;
    const w = Math.max(wN, wS) + pad * 2 + 2, h = (t.sub ? fN + fS + 4 : fN) + pad * 1.4, off = (t.icon ? 7 * k : 0) + 3;
    const x0 = clamp(t.x - w / 2, 4, W - w - 4);
    let r: number[] | null = null;
    const sx = 8 * k + off, xr = clamp(t.x + sx, 4, W - w - 4), xl = clamp(t.x - sx - w, 4, W - w - 4);      // über, unter, rechts, links, dann weiter oben/unten
    for (const [cx, y0] of [[x0, t.y - off - h], [x0, t.y + off], [xr, t.y - h / 2], [xl, t.y - h / 2], [x0, t.y - off - 2 * h - 3], [x0, t.y + off + h + 3]]) { const c = [cx, y0, cx + w, y0 + h]; if (frei(c)) { r = c; break; } }
    if (!r && t.always) for (let n = 2; n <= 6 && !r; n++) for (const y0 of [t.y - off - n * (h + 3), t.y + off + (n - 1) * (h + 3)]) { const c = [x0, y0, x0 + w, y0 + h]; if (y0 > 4 && y0 + h < H - 4 && frei(c)) { r = c; break; } }
    if (!r) { if (!t.always) continue; r = [x0, t.y - off - h, x0 + w, t.y - off]; }
    placed.push(r);
    ux.fillStyle = 'rgba(5,12,20,.66)'; ux.fillRect(r[0], r[1], w, h);
    ux.fillStyle = t.col; ux.fillRect(r[0], r[1], 2, h);      // Farbstreifen links: Art und Fraktion
    ux.fillStyle = t.col; ux.font = `${t.bold === false ? '' : '700 '}${fN}px ${FONT_M}`; ux.fillText(t.name, r[0] + pad + 2, r[1] + pad * 0.7 + fN * 0.9);
    if (t.sub) { ux.fillStyle = 'rgba(205,220,230,.78)'; ux.font = `${fS}px ${FONT_M}`; ux.fillText(t.sub, r[0] + pad + 2, r[1] + pad * 0.7 + fN + 3 + fS * 0.9); }
  }
  tags = [];
  ux.textAlign = 'center';
}
function radarSize() { return Math.round(clamp(view.W * 0.11, 92, 150) * settings.hud); }
function edgeArrow(p: any, col: string, label: string) {
  const W = view.W, H = view.H;
  // Richtung in Kamerakoordinaten (y nach oben): s > 0 heißt oben am Rand. Bis 2026-12-09 stand hier atan2(−cy, cx): Ziele über einem zeigte der
  // Pfeil unten an und umgekehrt (Spieltest: „Marker am Fensterrand ganz komisch und irreführend“). Genau dahinter: unten (umdrehen).
  let a = Math.atan2(p.cy, p.cx);
  if (p.behind && Math.abs(p.cx) < 1 && Math.abs(p.cy) < 1) a = -Math.PI / 2;
  const m = 40, mb = (s: number) => (s < 0 ? 84 : m);
  const c = Math.cos(a), s = Math.sin(a), k = Math.min((W / 2 - m) / Math.abs(c || 1e-6), (H / 2 - mb(s)) / Math.abs(s || 1e-6));
  const x = W / 2 + c * k, y = H / 2 - s * k;
  ux.save(); ux.translate(x, y); ux.rotate(-a); ux.fillStyle = col;
  ux.beginPath(); ux.moveTo(11, 0); ux.lineTo(-6, -7); ux.lineTo(-6, 7); ux.closePath(); ux.fill(); ux.restore();
  if (label) {
    const lx = clamp(x - c * 22, 90, W - 90);
    let ly = clamp(y + s * 22 + 4, 20, H - 10);
    for (let t = 0; t < 8 && labelSlots.some(q => Math.abs(q[0] - lx) < 150 && Math.abs(q[1] - ly) < 14); t++) ly += ly > H / 2 ? -15 : 15;
    labelSlots.push([lx, ly]);
    ux.fillStyle = col; ux.font = '11px "IBM Plex Sans","Segoe UI",sans-serif'; ux.textAlign = 'center'; ux.fillText(label, lx, ly);
  }
}
function brackets(p: any, r: number, col: string, lw = 1.5) {
  ux.strokeStyle = col; ux.lineWidth = lw;
  const L = r * 0.4;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ux.beginPath(); ux.moveTo(p.x + sx * r, p.y + sy * (r - L)); ux.lineTo(p.x + sx * r, p.y + sy * r); ux.lineTo(p.x + sx * (r - L), p.y + sy * r); ux.stroke();
  }
}
function hpCol(f: number) { return f < 0.3 ? '#ff6b5b' : f < 0.6 ? '#ffb347' : '#8fd18f'; }
function sBar(x: number, y: number, w: number, f: number, col: string) { ux.fillStyle = '#0e1e28'; ux.fillRect(x, y, w, 5); ux.fillStyle = col; ux.fillRect(x, y, w * clamp(f, 0, 1), 5); }

export function nextHop(): string | null {
  if (!P.route || P.route === P.sector) return null;
  const r = findRoute(P.sector, P.route);
  return r && r.length > 1 ? r[1] : null;
}

// =============== Zeichnen pro Bild ===============
// Systemstart nach „Weiterspielen“ (ui/startfx.ts): Die Teile der Anzeige schalten sich nacheinander ein – erst das Schiffsfeld, dann Radar,
// Kompass, Fadenkreuz, zuletzt die Marken in der Welt. Gezeichnet wird wie immer; zwischen den Teilen wird das bisher Gezeichnete so weit
// ausgedünnt (destination-out), dass am Ende jedes Teil seine eigene Deckkraft hat. Das geht auf, weil später Gezeichnetes früher einschaltet.
let bootT0 = -1e9;
export function hudBootStart() { bootT0 = performance.now(); }
const BOOT = [1.75, 1.35, 0.95, 0.55, 0.2];      // Beginn in s: Marken, Fadenkreuz, Kompass, Radar, Schiffsfeld
const bootA = (i: number) => { const k = clamp(((performance.now() - bootT0) / 1000 - BOOT[i]) / 0.45, 0, 1); return k * k * (3 - 2 * k); };
function bootCut(i: number) {      // nach Teil i: auf das Verhältnis zur Deckkraft des nächsten Teils ausdünnen
  const a = bootA(i), b = i + 1 < BOOT.length ? bootA(i + 1) : 1, f = b > 0 ? Math.min(1, a / b) : 0;
  if (f >= 1) return;
  ux.save(); ux.globalCompositeOperation = 'destination-out'; ux.globalAlpha = 1 - f; ux.fillStyle = '#000'; ux.fillRect(0, 0, view.W, view.H); ux.restore();
}
export function drawHUD() {
  const W = view.W, H = view.H;
  ux.clearRect(0, 0, W, H);
  const booting = performance.now() - bootT0 < 2600;
  labelSlots = [];
  if (!world.def || (G.mode !== 'play' && G.mode !== 'jump')) return;
  ux.textAlign = 'center';
  const hop = nextHop();
  // Stationen: Symbol immer, Name in der Nähe, am Fadenkreuz, als Ziel oder mit Alt; Randpfeil nur für Ziel und Heimathafen.
  // Seit 2026-11-28 (Wunsch des Spielers): Stations- und Ortsmarken nur im Navigationsflug (Umschalt) oder Schnellflug. Im normalen Flug
  // bleiben nur das gewählte Ziel (N, Karte, Auftrag), Alt (alle Namen) und der Andockrahmen; so bleibt das Bild im Gefecht frei.
  const nt = navTarget(), alle = alleNamen(), navi = navMarken();
  // Namen ohne Zutun nur für die drei nächsten Orte (seit 2026-12-01; vorher für alles näher als 6 km, an der Bastion ein Dutzend Schilder).
  // Alle anderen zeigen ihr Symbol; der Name kommt am Fadenkreuz, als Ziel oder mit Alt.
  const nahD = [...world.stations.map(q => d3(q.x, q.y, q.z, P.x, P.y, P.z)), ...ORTE.map(q => d3(q.x, q.y, q.z, P.x, P.y, P.z)), ...world.gates.map(q => d3(q.x, q.y, q.z, P.x, P.y, P.z))].sort((a, b) => a - b)[2] ?? Infinity;
  const nah = (d: number) => d < NAH && d <= nahD;
  const marken = [...storyMarkers(), ...missionMarkers(), ...aufgabenMarkers(), ...begegnungMarkers(), ...parkMarkers(), ...kistenMarker()];
  for (const s of world.stations) {
    const p = proj(s.x, s.y + s.R * 0.9, s.z), d = d3(s.x, s.y, s.z, P.x, P.y, P.z), ziel = nt?.kind === 'st' && nt.id === s.id;
    if (!navi && !ziel && !alle) { /* nur Andockrahmen (unten) */ }
    else if (onScreen(p, 20)) {
      const name = alle || ziel || nah(d) || amKreuz(p);
      tag({ x: p.x, y: p.y, name: name ? s.name.toUpperCase() : '', sub: fmtD(d), col: '#5fd0ff', prio: ziel ? 95 : d < NAH ? 60 : 40, d, always: ziel, icon: 'dia' });
    } else if (!ziel && navi && s.id === P.home.station) edgeArrow(p, '#5fd0ff', `⌂ ${s.name} · ${fmtD(d)}`);
    const dd = d3(s.dock.x, s.dock.y, s.dock.z, P.x, P.y, P.z);
    if (dd < 900 && !G.dead) {
      const q = proj(s.dock.x, s.dock.y, s.dock.z);
      if (onScreen(q)) {
        const r = clamp(3600 / Math.max(dd, 1), 8, 60);
        ux.strokeStyle = dd < 90 ? '#8fd18f' : 'rgba(95,208,255,.8)'; ux.lineWidth = 1.5; ux.strokeRect(q.x - r, q.y - r * 0.5, r * 2, r);
        ux.fillStyle = ux.strokeStyle; ux.font = '11px "IBM Plex Sans","Segoe UI",sans-serif'; ux.fillText('ANDOCKEN', q.x, q.y - r * 0.5 - 6);
      }
    }
  }
  // Orte im Sektor (Übungsgelände, Werft, Torwachen): wie Stationen, solange man nicht mitten drin ist; dann die Hinweise des Orts selbst
  for (const o of ORTE) {
    const d = d3(o.x, o.y, o.z, P.x, P.y, P.z);
    if (d < o.R * 0.6) continue;
    const p = proj(o.x, o.y + Math.min(o.R * 0.3, 400), o.z), ziel = nt?.kind === 'ort' && nt.id === o.id;
    if (!navi && !ziel && !alle) continue;
    if (onScreen(p, 20)) tag({ x: p.x, y: p.y, name: alle || ziel || nah(d) || amKreuz(p) ? o.name.toUpperCase() : '', sub: fmtD(d), col: '#a8c8d8', prio: ziel ? 95 : d < NAH ? 50 : 30, d, always: ziel, icon: 'sq' });
  }
  for (const h of orteHud) h({ proj, onScreen, edgeArrow, brackets });
  ux.textAlign = 'center';
  // Anflugzone zum Planeten
  if (world.orbit) {
    const o = world.orbit, p = proj(o.x, o.y + 100, o.z), d = d3(o.x, o.y, o.z, P.x, P.y, P.z), ziel = nt?.kind === 'orbit';
    if (onScreen(p, 20)) tag({ x: p.x, y: p.y, name: alle || ziel || d < NAH * 1.5 || amKreuz(p) ? `ANFLUG → ${o.name.toUpperCase()}` : '', sub: fmtD(d), col: '#7cc4ff', prio: ziel ? 95 : 55, d, always: ziel, icon: 'ring' });
    else if (d < 2500) edgeArrow(p, '#7cc4ff', `Anflug → ${o.name} · ${fmtD(d)}`);
  }
  // Sprungtore: nächstes Tor der Route immer beschriftet (fett, ▶, Klammern, Randpfeil)
  for (const g of world.gates) {
    const p = proj(g.x, g.y + 100, g.z), d = d3(g.x, g.y, g.z, P.x, P.y, P.z), col = FACTION[g.faction].c, isHop = g.to === hop, ziel = nt?.kind === 'gate' && nt.id === g.to;
    const label = `${isHop ? '▶ ' : ''}TOR → ${g.name.toUpperCase()}`;
    if (onScreen(p, 20)) {
      tag({ x: p.x, y: p.y, name: alle || isHop || ziel || nah(d) || amKreuz(p) ? label : '', sub: fmtD(d), col, prio: ziel ? 95 : isHop ? 90 : d < NAH ? 65 : 45, d, always: isHop || ziel, icon: 'ring' });
      if (isHop) { const c = proj(g.x, g.y, g.z); if (onScreen(c)) brackets(c, clamp(9000 / Math.max(d, 1), 12, 90), col, 2); }
    } else if (isHop && !ziel) edgeArrow(p, col, `${label} · ${fmtD(d)}`);
  }
  // Navigationsziel (N oder Sektorkarte): Klammern um den Ort, am Rand ein Pfeil
  if (nt) {
    const p = proj(nt.x, nt.y, nt.z), d = d3(nt.x, nt.y, nt.z, P.x, P.y, P.z), col = '#bfe6ff';
    if (onScreen(p, 20)) {
      const br = clamp(nt.R * 260 / Math.max(d, 1), 14, 80);
      brackets(p, br, col, 1.5);
      // Stationen, Tore, Orte und Anflugzone tragen schon ihren Namen: dann nur die Klammern. Felder und Aufträge haben keine eigene Beschriftung.
      // Steht dort schon die Marke eines Auftrags (dieselbe Stelle), reicht deren Schild: kein zweites daneben
      const doppelt = marken.some(mk => d3(mk.x, mk.y, mk.z, nt.x, nt.y, nt.z) < Math.max(400, nt.R));
      if ((nt.kind === 'field' || nt.kind === 'mark') && !doppelt) tag({ x: p.x, y: p.y + br + 4, name: `◇ ZIEL · ${nt.name.toUpperCase()}`, sub: fmtD(d), col, prio: 96, d, always: true });
    } else edgeArrow(p, col, `◇ ${nt.name} · ${fmtD(d)}`);
  }
  // Verkehr
  for (const s of world.traffic) {
    const d = d3(s.x, s.y, s.z, P.x, P.y, P.z), p = proj(s.x, s.y + 35, s.z), f = s.hp / s.maxhp, col = s.hitT > 0 ? '#ff6b5b' : '#d0c8f0';
    if (onScreen(p, 20) && d < 2600) {
      tag({ x: p.x, y: p.y - 8, name: s.name, sub: '', col, prio: s.hitT > 0 ? 70 : 20, d, bold: false });      // Verkehr: kleiner Rang, weicht aus oder entfällt
      if (f < 0.999) { ux.fillStyle = '#221f1a'; ux.fillRect(p.x - 30, p.y + 5, 60, 4); ux.fillStyle = hpCol(f); ux.fillRect(p.x - 30, p.y + 5, 60 * f, 4); }
    } else if (s.alertT > 8) edgeArrow(p, '#ff6b5b', `${s.name} ⚠ · ${fmtD(d)}`);
  }
  // Ferrox
  // Auf Entfernung besser zu erkennen (seit 2026-11-18): Mindestgröße 12 Bildpunkte, ab 700 m die Entfernung darunter; wer gerade auf dich
  // anfliegt, bekommt einen rötlichen Rahmen und einen Randpfeil bis 2,5 km (sonst 1,3 km).
  for (const e of world.enemies) {
    const p = proj(e.x, e.y, e.z), d = d3(e.x, e.y, e.z, P.x, P.y, P.z);
    const onMe = !!(e as any).target?.player, inbound = onMe && (e as any).run === 'in';
    if (onScreen(p)) {
      const base = e.type === 'mother' ? 9000 : e.type === 'bomber' ? 2600 : 1700, r = clamp(base / Math.max(d, 1), 12, e.type === 'mother' ? 160 : 50);
      const locked = e === G.lockT;
      brackets(p, r, locked ? '#ffd27a' : inbound ? '#ff6f8f' : '#c070ff', locked ? 2 : 1.5);
      if (d > 700 && e.type === 'drone' && !locked) { ux.fillStyle = inbound ? 'rgba(255,111,143,.8)' : 'rgba(208,160,255,.65)'; ux.font = '10px "IBM Plex Sans","Segoe UI",sans-serif'; ux.fillText(fmtD(d), p.x, p.y + r + 12); }
      if (e.hp < e.maxhp || e.type !== 'drone') { ux.fillStyle = '#0e1e28'; ux.fillRect(p.x - r, p.y - r - 9, r * 2, 4); ux.fillStyle = '#c070ff'; ux.fillRect(p.x - r, p.y - r - 9, r * 2 * e.hp / e.maxhp, 4); }
      if (e.type !== 'drone') { ux.fillStyle = '#d0a0ff'; ux.font = '10px "IBM Plex Sans","Segoe UI",sans-serif'; ux.fillText(e.type === 'mother' ? 'FERROX-BIENENSTOCK' : 'BOMBER', p.x, p.y + r + 12); }
      if (locked) {
        ux.save(); ux.translate(p.x, p.y); ux.rotate(G.time * 2); ux.strokeStyle = '#ffd27a'; ux.lineWidth = 1; ux.strokeRect(-r - 6, -r - 6, (r + 6) * 2, (r + 6) * 2); ux.restore();
        ux.fillStyle = '#ffd27a'; ux.font = '10px "IBM Plex Sans","Segoe UI",sans-serif'; ux.fillText(P.rockets > 0 ? 'ERFASST · RECHTSKLICK: RAKETE' : 'ERFASST', p.x, p.y - r - 14);
      }
    } else if (d < 1300 || e.type === 'mother' || (onMe && d < 2500)) edgeArrow(p, inbound ? '#ff6f8f' : '#c070ff', e.type === 'mother' ? `BIENENSTOCK · ${fmtD(d)}` : onMe && d >= 1300 ? fmtD(d) : '');
  }
  for (const b of world.ebullets) if (b.torp && b.life > 0) {
    const p = proj(b.x, b.y, b.z);
    if (onScreen(p)) { ux.strokeStyle = '#ff5b9b'; ux.lineWidth = 1.5; ux.beginPath(); ux.arc(p.x, p.y, 10, 0, TAU); ux.stroke(); ux.fillStyle = '#ff5b9b'; ux.font = '9px "IBM Plex Sans","Segoe UI",sans-serif'; ux.fillText('TORPEDO', p.x, p.y - 14); }
  }
  // andere Piloten (Mehrspieler): Name und Entfernung, Pfeil am Rand bis 4 km
  for (const r of remoteMarkers()) {
    const p = proj(r.x, r.y + 12, r.z), d = d3(r.x, r.y, r.z, P.x, P.y, P.z), label = `${r.name} · ${fmtD(d)}`;
    if (onScreen(p, 20)) {
      tag({ x: p.x, y: p.y, name: r.name, sub: fmtD(d), col: '#7fe0a0', prio: 85, d, always: true });
      const c = proj(r.x, r.y, r.z); if (onScreen(c)) brackets(c, clamp(2600 / Math.max(d, 1), 8, 40), 'rgba(127,224,160,.8)', 1.2);
    } else if (d < 4000) edgeArrow(p, '#7fe0a0', label);
  }
  for (const w of world.allies) if (w.alive) {
    const p = proj(w.x, w.y + 6, w.z);
    const dw = d3(w.x, w.y, w.z, P.x, P.y, P.z);
    if (onScreen(p) && dw < 1500) tag({ x: p.x, y: p.y, name: w.name, sub: '', col: w.col, prio: 15, d: dw, bold: false });
  }
  // Missionsziele (Messpunkte, Wrackfeld, Kapseln)
  for (const mk of marken) {
    const p = proj(mk.x, mk.y, mk.z), d = d3(mk.x, mk.y, mk.z, P.x, P.y, P.z), label = `◆ ${mk.label} · ${fmtD(d)}`;
    if (onScreen(p, 20)) {
      const r = clamp((mk.big ? 9000 : 1600) / Math.max(d, 1), 8, mk.big ? 70 : 26);
      ux.strokeStyle = mk.col; ux.lineWidth = 1.6; ux.beginPath(); ux.moveTo(p.x, p.y - r); ux.lineTo(p.x + r, p.y); ux.lineTo(p.x, p.y + r); ux.lineTo(p.x - r, p.y); ux.closePath(); ux.stroke();
      if (mk.big || d < 900 || alle || amKreuz(p)) tag({ x: p.x, y: p.y - r, name: '◆ ' + mk.label, sub: fmtD(d), col: mk.col, prio: mk.big ? 75 : 55, d, always: !!mk.big });
    } else if ((mk.big || d < 700) && !(nt && d3(mk.x, mk.y, mk.z, nt.x, nt.y, nt.z) < Math.max(400, nt.R))) edgeArrow(p, mk.col, label);      // ist die Marke zugleich Navigationsziel, zeigt nur dessen Pfeil hin
  }
  drawTags();
  // Gescannte Asteroiden: Haupterz und Restertrag
  const scanned = world.asteroids.filter(a => a.scanT > 0).map(a => ({ a, d: d3(a.x, a.y, a.z, P.x, P.y, P.z) })).filter(o => o.d < 1800).sort((x, y) => x.d - y.d).slice(0, 28);
  for (const { a, d } of scanned) {
    const p = proj(a.x, a.y, a.z);
    if (!onScreen(p, 10) || a === MINE.target) continue;
    const m = a.comp[0], col = ITEMS[m.k].c, fade = Math.min(1, a.scanT / 8);
    ux.globalAlpha = fade * (d < 900 ? 1 : 0.7);
    ux.strokeStyle = col; ux.lineWidth = 1.2;
    ux.beginPath(); ux.moveTo(p.x, p.y - 5); ux.lineTo(p.x + 5, p.y); ux.lineTo(p.x, p.y + 5); ux.lineTo(p.x - 5, p.y); ux.closePath(); ux.stroke();
    ux.fillStyle = col; ux.font = '10px "IBM Plex Sans","Segoe UI",sans-serif'; ux.textAlign = 'left';
    ux.fillText(`${ITEMS[m.k].short} ${Math.round(m.p * 100)}%${a.comp[1] ? ' +' + a.comp.slice(1).map(o => ITEMS[o.k].short).join('/') : ''} · ${a.yld}E`, p.x + 8, p.y + 3);
  }
  ux.globalAlpha = 1; ux.textAlign = 'center';
  // Schwebende Zahlen (+1 FE, +15 Cr): steigen auf und verblassen
  if (floats.length) {
    ux.font = '700 13px "IBM Plex Sans","Segoe UI",sans-serif';
    for (const f of floats) {
      const p = proj(f.x, f.y, f.z);
      if (p.behind) continue;
      const a = clamp(f.t < 0.15 ? f.t / 0.15 : 1 - (f.t - 0.8) / 0.5, 0, 1);
      ux.globalAlpha = a; ux.fillStyle = 'rgba(0,0,0,.55)';
      // Erz links vom Laserpunkt (rechts stehen die Angaben zum Asteroiden), Kopfgeld mittig über dem Wrack
      const txt = '+' + fmtN(f.n) + ' ' + f.unit, ore = f.key.startsWith('ore'), y = p.y - (ore ? 6 : 18) - f.t * 26, x = ore ? p.x - 34 : p.x;
      ux.textAlign = ore ? 'right' : 'center';
      ux.fillText(txt, x + 1, y + 1); ux.fillStyle = f.col; ux.fillText(txt, x, y);
    }
    ux.globalAlpha = 1; ux.textAlign = 'center';
  }
  if (booting) bootCut(0);
  // Fadenkreuz
  if (!G.dead && G.mode === 'play') {
    const f = fwd(), a = proj(P.x + f.x * 500, P.y + f.y * 500, P.z + f.z * 500);
    if (!a.behind) {
      if (P.tool === 'laser' || P.tool === 'charge') drawLaserReticle(a.x, a.y);
      else {
        ux.strokeStyle = ux.fillStyle = G.hitMark > 0 ? '#ff6b5b' : MODUS[flugModus().k]; ux.lineWidth = 1.25; ux.lineCap = 'round';
        ux.beginPath(); ux.arc(a.x, a.y, 12, 0, TAU); ux.stroke();
        ux.beginPath(); ux.arc(a.x, a.y, 1.4, 0, TAU); ux.fill();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ux.beginPath(); ux.moveTo(a.x + dx * 17, a.y + dy * 17); ux.lineTo(a.x + dx * 23, a.y + dy * 23); ux.stroke(); }
        ux.lineCap = 'butt';
      }
      if (G.hitMark > 0) { ux.lineWidth = 2; for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { ux.beginPath(); ux.moveTo(a.x + dx * 6, a.y + dy * 6); ux.lineTo(a.x + dx * 12, a.y + dy * 12); ux.stroke(); } }
      drawFlugKranz(a.x, a.y);      // Tempo, Modus, Schild, Hülle und die Hinweiszeile (seit 2026-12-01)
      ux.textAlign = 'center';
    }
    // direkte Lenkung (seit 2026-11-18): kein Kreis, kein Lenkzeiger; „Klick ins Bild“ steht seit 2026-12-01 in der Hinweiszeile (flugHinweis)
    if (settings.steer === 'zeiger') {
      ux.strokeStyle = 'rgba(255,255,255,.12)'; ux.lineWidth = 1;
      ux.beginPath(); ux.arc(W / 2, H / 2, W / 2 * 0.05, 0, TAU); ux.stroke();
    }
    if (!look.free && settings.steer === 'zeiger') {   // freie Kamera: kein Lenkzeiger
      ux.beginPath(); ux.moveTo(W / 2, H / 2); ux.lineTo(mouse.x, mouse.y); ux.stroke();
      ux.fillStyle = 'rgba(255,255,255,.85)'; ux.save(); ux.translate(mouse.x, mouse.y); ux.rotate(Math.PI / 4); ux.fillRect(-3.5, -3.5, 7, 7); ux.restore();
    }
  }
  if (booting) bootCut(1);
  drawCompass();
  if (booting) bootCut(2);
  if (!COCKPIT.schirme) drawRadar();      // Cockpit-Sicht (game/cockpit.ts): Radar und Schiffsanzeige stehen dort auf den Schirmen der Tafel
  if (booting) bootCut(3);
  if (!COCKPIT.schirme) drawShipPanel();
  if (G.mode === 'play' && !G.dead) drawModusReihe();
  if (booting) bootCut(4);
  if (G.dead > 0) {
    ux.fillStyle = 'rgba(0,0,0,.35)'; ux.fillRect(0, 0, W, H);
    ux.textAlign = 'center'; ux.fillStyle = '#ff6b5b'; ux.font = '700 30px "IBM Plex Sans","Segoe UI",sans-serif'; ux.fillText('JÄGER ZERSTÖRT', W / 2, H / 2 - 10);
    ux.fillStyle = '#e4eef5'; ux.font = '15px "IBM Plex Sans","Segoe UI",sans-serif'; ux.fillText(`Neuer Jäger im Heimathafen in ${Math.ceil(G.dead)} …`, W / 2, H / 2 + 22);
  }
}

// ---------- Kompassband (oben Mitte): Kurs und Richtung zu Stationen, Toren, Anflugzone ----------
const _cd = new THREE.Vector3();
function drawCompass() {
  const W = view.W, cw = Math.round(clamp(W * 0.34, 260, 520) * settings.hud), x0 = W / 2 - cw / 2, y0 = 30, h = 26, span = 120;
  // Sektorname klein über dem Kompass (seit Alpha 1.51 die einzige feste Ortsangabe; auf Planeten der Name des Planeten)
  if (world.def) {
    const nm = world.surface ? (PLANETS[world.def.id]?.name || world.def.name) : world.def.name;
    ux.save(); ux.textAlign = 'center'; ux.font = '600 13px Rajdhani, "IBM Plex Sans", sans-serif'; (ux as any).letterSpacing = '2px';
    ux.fillStyle = 'rgba(205,218,228,.62)'; ux.shadowColor = 'rgba(0,0,0,.8)'; ux.shadowBlur = 6; ux.fillText(nm.toUpperCase(), W / 2, y0 - 8);
    ux.restore();
  }
  camera.getWorldDirection(_cd);
  const head = Math.atan2(_cd.x, -_cd.z) * 180 / Math.PI;
  const rel = (deg: number) => { let r = deg - head; r = ((r + 540) % 360) - 180; return r; };
  const xOf = (r: number) => W / 2 + r / (span / 2) * (cw / 2);
  ux.save();
  const gr = ux.createLinearGradient(x0, 0, x0 + cw, 0);
  gr.addColorStop(0, 'rgba(10,12,16,0)'); gr.addColorStop(0.15, 'rgba(10,12,16,.72)'); gr.addColorStop(0.85, 'rgba(10,12,16,.72)'); gr.addColorStop(1, 'rgba(10,12,16,0)');
  ux.fillStyle = gr; ux.fillRect(x0, y0, cw, h);
  const lg = ux.createLinearGradient(x0, 0, x0 + cw, 0);
  lg.addColorStop(0, 'rgba(95,208,255,0)'); lg.addColorStop(0.5, 'rgba(95,208,255,.55)'); lg.addColorStop(1, 'rgba(95,208,255,0)');
  ux.fillStyle = lg; ux.fillRect(x0, y0 + h, cw, 1);
  ux.beginPath(); ux.rect(x0, y0 - 4, cw, h + 30); ux.clip();
  // Skala
  ux.textAlign = 'center'; ux.font = '10px "IBM Plex Sans","Segoe UI",sans-serif';
  const start = Math.ceil((head - span / 2) / 5) * 5;
  for (let dg = start; dg <= head + span / 2; dg += 5) {
    const x = xOf(dg - head), n = ((dg % 360) + 360) % 360, edge = 1 - Math.abs(dg - head) / (span / 2);
    ux.globalAlpha = clamp(edge * 1.6, 0, 1);
    ux.fillStyle = 'rgba(236,230,218,.55)';
    const big = n % 30 === 0;
    ux.fillRect(x, y0 + h - (big ? 8 : 4), 1, big ? 8 : 4);
    if (big) { ux.fillStyle = 'rgba(236,230,218,.7)'; ux.fillText(String(n).padStart(3, '0'), x, y0 + 11); }
  }
  ux.globalAlpha = 1;
  // Ziele
  const hop = nextHop();
  const mark = (x: number, z: number, col: string, shape: 'dia' | 'tri' | 'ring', strong: boolean) => {
    const r = rel(Math.atan2(x - P.x, -(z - P.z)) * 180 / Math.PI);
    const clamped = Math.abs(r) > span / 2;
    const px = xOf(clamp(r, -span / 2 + 2, span / 2 - 2)), py = y0 + h - 3;
    ux.globalAlpha = clamped ? 0.45 : 1; ux.fillStyle = col; ux.strokeStyle = col; ux.lineWidth = 1.6;
    ux.beginPath();
    if (shape === 'dia') { ux.moveTo(px, py - 9); ux.lineTo(px + 5, py - 4); ux.lineTo(px, py + 1); ux.lineTo(px - 5, py - 4); ux.closePath(); ux.fill(); }
    else if (shape === 'tri') { ux.moveTo(px, py - 10); ux.lineTo(px + 6, py); ux.lineTo(px - 6, py); ux.closePath(); strong ? ux.fill() : ux.stroke(); }
    else { ux.arc(px, py - 4, 5, 0, TAU); ux.stroke(); }
    if (strong && !clamped) { ux.shadowColor = col; ux.shadowBlur = 8; ux.fill(); ux.shadowBlur = 0; }
  };
  for (const s of world.stations) mark(s.x, s.z, '#5fd0ff', 'dia', s.id === P.home.station);
  for (const g of world.gates) mark(g.x, g.z, FACTION[g.faction].c, 'tri', g.to === hop);
  if (world.orbit) mark(world.orbit.x, world.orbit.z, '#7cc4ff', 'ring', true);
  ux.globalAlpha = 1;
  ux.restore();
  // Kursanzeige
  ux.save();
  ux.fillStyle = '#5fd0ff'; ux.beginPath(); ux.moveTo(W / 2, y0 + h + 1); ux.lineTo(W / 2 - 5, y0 + h + 7); ux.lineTo(W / 2 + 5, y0 + h + 7); ux.closePath(); ux.fill();
  ux.font = '700 12px "IBM Plex Sans","Segoe UI",sans-serif'; ux.textAlign = 'center';
  const hd = String(Math.round(((head % 360) + 360) % 360) % 360).padStart(3, '0');
  ux.fillStyle = 'rgba(10,12,16,.85)'; ux.fillRect(W / 2 - 20, y0 + h + 8, 40, 15);
  ux.fillStyle = '#5fd0ff'; ux.fillText(hd, W / 2, y0 + h + 19);
  ux.restore();
}

// ---------- Laser-Fadenkreuz: Reichweite, Hitze, Ziel-Zusammensetzung ----------
function drawLaserReticle(x: number, y: number) {
  const kk = kranzK(), tx = x + (KRANZ_R + 16) * kk, ty = y + 58 * kk;      // rechte Spalte des Flugkranzes
  const st = stats(), t = MINE.target, hc = G.overheat ? '#ff6b5b' : G.heat > 70 ? '#ffb347' : '#ff9a40', ch = P.tool === 'charge';
  ux.strokeStyle = ch ? (t ? 'rgba(255,107,91,.95)' : 'rgba(255,107,91,.5)') : t ? 'rgba(255,154,64,.95)' : 'rgba(255,154,64,.5)'; ux.lineWidth = 1.5;
  ux.setLineDash([4, 4]); ux.beginPath(); ux.arc(x, y, 16, 0, TAU); ux.stroke(); ux.setLineDash([]);
  ux.beginPath(); ux.arc(x, y, 2, 0, TAU); ux.fillStyle = ux.strokeStyle; ux.fill();
  if (!ch) { ux.strokeStyle = 'rgba(255,255,255,.12)'; ux.lineWidth = 3; ux.beginPath(); ux.arc(x, y, 24, Math.PI * 0.75, Math.PI * 2.25); ux.stroke(); }
  // Kühlfenster: dünner Abschnitt außen am Bogen; im Fenster wird der Bogen hellblau (jetzt loslassen = Schnellkühlung)
  const inWin = !G.overheat && G.heat >= COOL_WIN[0] && G.heat <= COOL_WIN[1];
  if (!ch) { ux.strokeStyle = inWin ? 'rgba(159,232,255,.9)' : 'rgba(159,232,255,.35)'; ux.lineWidth = 1.5; ux.beginPath(); ux.arc(x, y, 28, Math.PI * 0.75 + Math.PI * 1.5 * COOL_WIN[0] / 100, Math.PI * 0.75 + Math.PI * 1.5 * COOL_WIN[1] / 100); ux.stroke(); ux.lineWidth = 3; }
  if (G.heat > 0 && !ch) { ux.strokeStyle = inWin && MINE.firing ? '#9fe8ff' : MINE.vent > 0 ? '#9fe8ff' : hc; ux.beginPath(); ux.arc(x, y, 24, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * G.heat / 100); ux.stroke(); }
  ux.lineWidth = 1; ux.textAlign = 'left'; ux.font = '11px "IBM Plex Sans","Segoe UI",sans-serif';
  // „Überhitzt“ steht seit 2026-12-01 in der Hinweiszeile unter dem Fadenkreuz
  if (MINE.vent > 0 && !ch) { ux.fillStyle = 'rgba(159,232,255,' + Math.min(1, MINE.vent * 2) + ')'; ux.fillText('SCHNELLKÜHLUNG', tx, ty); }
  if (t) {
    let ly = ty + (MINE.vent > 0 && !ch ? 14 : 0);
    ux.fillStyle = '#e4eef5'; ux.font = '700 11px "IBM Plex Sans","Segoe UI",sans-serif'; ux.fillText(`ASTEROID · ${Math.round(MINE.dist)} m`, tx, ly); ly += 14;
    ux.font = '11px "IBM Plex Sans","Segoe UI",sans-serif';
    for (const o of t.comp) { ux.fillStyle = ITEMS[o.k].c; ux.fillText(`${ITEMS[o.k].n} ${Math.round(o.p * 100)} %`, tx, ly); ly += 13; }
    ux.fillStyle = '#8aa0b0'; ux.fillText(`Ertrag ${t.yld}/${t.max} E`, tx, ly);
    sBar(tx, ly + 4, 90, t.yld / t.max, ch ? '#ff6b5b' : '#ff9a40');
    if (ch) { ux.fillStyle = '#ff6b5b'; ux.fillText(P.charges ? `[Klick] Ladung werfen · ${P.charges} übrig` : 'Keine Ladungen mehr', tx, ly + 22); }
  } else { ux.fillStyle = ch ? 'rgba(255,107,91,.7)' : 'rgba(255,154,64,.6)'; ux.fillText(ch ? `Sprengladung · Reichweite 500 m · ${P.charges} übrig` : `Reichweite ${st.laserRange} m`, tx, ty); }
  ux.textAlign = 'center';
}

// ---------- 3D-Radar: Flugrichtung oben, Stiele zeigen Höhe ----------
// Seit 2026-12-02 links oben unter der Mehrspieler-Zeile, auf einer Glasfläche (Wunsch des Nutzers); vorher unten in der Mitte über der Modusreihe.
// Die Stiele sind dafür kürzer (0,45 R statt 1,1 R) und enden am Rand der Fläche.
const RADAR_X = 14, RADAR_Y = 74;
function drawRadar() {
  const R = radarSize(), T = 0.42, pad = 12, fs = Math.round(11 * clamp(R / 125, 0.9, 1.25)), kopf = fs + 14, fuss = fs + 13, stiel = R * 0.45;
  const pw = R * 2 + pad * 2, ph = kopf + stiel + R * T * 2 + stiel * 0.55 + fuss;
  const mx = RADAR_X + pad + R, my = RADAR_Y + kopf + stiel + R * T, range = stats().radar;
  ux.save(); glas(RADAR_X, RADAR_Y, pw, ph, 12); rund(RADAR_X, RADAR_Y, pw, ph, 12); ux.clip(); ux.lineWidth = 1;
  ux.fillStyle = 'rgba(6,16,26,.42)'; ux.strokeStyle = 'rgba(95,208,255,.6)'; ux.lineWidth = 1.3;
  ux.beginPath(); ux.ellipse(mx, my, R, R * T, 0, 0, TAU); ux.fill(); ux.stroke();
  ux.lineWidth = 1; ux.strokeStyle = 'rgba(95,208,255,.16)';
  for (const f of [0.25, 0.5, 0.75]) { ux.beginPath(); ux.ellipse(mx, my, R * f, R * T * f, 0, 0, TAU); ux.stroke(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ux.beginPath(); ux.moveTo(mx + Math.cos(a) * R * 0.25, my + Math.sin(a) * R * T * 0.25); ux.lineTo(mx + Math.cos(a) * R, my + Math.sin(a) * R * T); ux.stroke(); }
  const fh = Math.min(1.3, Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect));
  ux.fillStyle = 'rgba(255,210,122,.07)'; ux.beginPath(); ux.moveTo(mx, my); ux.ellipse(mx, my, R, R * T, 0, -Math.PI / 2 - fh, -Math.PI / 2 + fh); ux.closePath(); ux.fill();
  const sw = (G.time * 1.7) % TAU;
  for (let i = 0; i < 10; i++) { const a0 = sw - (i + 1) * 0.07, a1 = sw - i * 0.07; ux.fillStyle = `rgba(95,208,255,${0.11 * (1 - i / 10)})`; ux.beginPath(); ux.moveTo(mx, my); ux.ellipse(mx, my, R, R * T, 0, a0, a1); ux.closePath(); ux.fill(); }
  ux.strokeStyle = 'rgba(255,200,120,.55)'; ux.beginPath(); ux.moveTo(mx, my); ux.lineTo(mx + Math.cos(sw) * R, my + Math.sin(sw) * R * T); ux.stroke();
  const cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), blips: any[] = [];
  const add = (x: number, y: number, z: number, col: string, size: number, shape: string, keep = false) => {
    const dx = x - P.x, dz = z - P.z;
    let px = (dx * cy - dz * sy) / range, py = (dx * sy + dz * cy) / range;
    const l = Math.hypot(px, py);
    if (l > 0.97) { if (!keep) return; px *= 0.97 / l; py *= 0.97 / l; }
    const h = shape === 'rock' ? 0 : clamp((y - P.y) / range, -1, 1) * stiel;
    blips.push({ sx: mx + px * R, sy: my + py * R * T, h, col, size, shape });
  };
  const hop = nextHop();
  for (const a of world.asteroids) add(a.x, a.y, a.z, a.scanT > 0 ? ITEMS[a.comp[0].k].c : a.kind === 'crystal' ? '#8a5ab0' : a.kind === 'ice' ? '#5a6a78' : '#4a5c6a', a.scanT > 0 ? 2 : 1.4, 'rock');
  for (const p of world.pickups) add(p.x, p.y, p.z, ITEMS[p.k].c, 1.6, 'dot');
  for (const s of world.stations) add(s.x, s.y, s.z, '#5fd0ff', 5, 'sq', true);
  for (const g of world.gates) add(g.x, g.y, g.z, FACTION[g.faction].c, g.to === hop ? 5 : 4, 'ring', g.to === hop);
  if (world.orbit) add(world.orbit.x, world.orbit.y, world.orbit.z, '#7cc4ff', 4.5, 'ring', true);
  for (const s of world.traffic) add(s.x, s.y, s.z, s.hitT > 0 ? '#ff6b5b' : '#8fd18f', 3.2, 'sq');
  for (const r of remoteMarkers()) add(r.x, r.y, r.z, '#7fe0a0', 4.2, 'ring', true);
  for (const w of world.allies) if (w.alive) add(w.x, w.y, w.z, w.col, 2.6, 'tri');
  for (const e of world.enemies) add(e.x, e.y, e.z, e === G.lockT ? '#ffd27a' : '#c070ff', e.type === 'mother' ? 6.5 : e.type === 'bomber' ? 3.8 : 2.8, 'dia', e.type === 'mother');
  for (const b of world.ebullets) if (b.torp && b.life > 0) add(b.x, b.y, b.z, '#ff5b9b', 2.2, 'dot');
  blips.sort((a, b) => a.sy - b.sy);
  for (const b of blips) {
    let d = (sw - Math.atan2((b.sy - my) / T, b.sx - mx)) % TAU; if (d < 0) d += TAU;
    const glow = Math.max(0, 1 - d / 2.2), sm = b.shape === 'dot' || b.shape === 'rock';
    ux.globalAlpha = sm ? 0.55 + 0.45 * glow : 0.7 + 0.3 * glow;
    const tx = b.sx, ty = b.sy - b.h;
    if (b.shape !== 'rock' && Math.abs(b.h) > 2) {
      ux.strokeStyle = b.col; ux.globalAlpha *= 0.6;
      ux.beginPath(); ux.moveTo(b.sx, b.sy); ux.lineTo(tx, ty); ux.stroke();
      ux.fillStyle = b.col; ux.fillRect(b.sx - 1.5, b.sy - 0.5, 3, 1); ux.globalAlpha /= 0.6;
    }
    ux.fillStyle = b.col; ux.strokeStyle = b.col;
    const z = b.size;
    ux.beginPath();
    if (b.shape === 'sq') ux.rect(tx - z, ty - z, z * 2, z * 2);
    else if (b.shape === 'dia') { ux.moveTo(tx, ty - z * 1.3); ux.lineTo(tx + z, ty); ux.lineTo(tx, ty + z * 1.3); ux.lineTo(tx - z, ty); ux.closePath(); }
    else if (b.shape === 'tri') { ux.moveTo(tx, ty - z * 1.4); ux.lineTo(tx + z, ty + z); ux.lineTo(tx - z, ty + z); ux.closePath(); }
    else if (b.shape === 'ring') { ux.lineWidth = 2; ux.ellipse(tx, ty, z, z * 0.7, 0, 0, TAU); ux.stroke(); ux.lineWidth = 1; continue; }
    else ux.arc(tx, ty, z, 0, TAU);
    ux.fill();
    if (b.col === '#ffd27a') ux.strokeRect(tx - z - 3, ty - z - 3, z * 2 + 6, z * 2 + 6);
  }
  ux.globalAlpha = 1;
  ux.fillStyle = '#fff'; ux.beginPath(); ux.moveTo(mx, my - 7); ux.lineTo(mx - 5, my + 4); ux.lineTo(mx, my + 2); ux.lineTo(mx + 5, my + 4); ux.closePath(); ux.fill();
  // Kopf und Fuß der Fläche: Reichweite, Ferrox, Verkehr
  ux.font = `600 ${fs}px ${F_MARKE}`; sperr(1.4); ux.textAlign = 'left'; ux.fillStyle = MATT;
  ux.fillText('RADAR', RADAR_X + pad + 2, RADAR_Y + fs + 6);
  ux.textAlign = 'right'; ux.fillText(`${(range / 1000).toFixed(1).replace('.', ',')} KM`, RADAR_X + pw - pad - 2 + 1.4, RADAR_Y + fs + 6);
  const nE = world.enemies.length, yf = RADAR_Y + ph - 9;
  ux.textAlign = 'left'; ux.fillStyle = nE ? '#d0a0ff' : 'rgba(196,211,222,.5)'; ux.fillText(nE ? `FERROX ${nE}` : 'KEINE FERROX', RADAR_X + pad + 2, yf);
  ux.textAlign = 'right'; ux.fillStyle = '#9be3ad'; ux.fillText(`VERKEHR ${world.traffic.length}`, RADAR_X + pw - pad - 2 + 1.4, yf);
  sperr(0); ux.restore();
}

// ---------- Schiffsanzeige (unten rechts) ----------
// Draufsicht-Silhouetten je Schiffsklasse (Bug oben). body = Hauptformen, eng = Triebwerke, s = Maßstab
export const SIL: Record<string, { s: number; body: number[][][]; lite?: number[][][]; eng: number[][]; guns: number[][] }> = {
  // Milan (Startschiff, eigenes Modell; Maße in Metern aus mil-anker.json) und Ersatz für Klassen ohne eigene Silhouette: Rumpf, Flügel mit Wurzelleiste
  milan: {
    s: 4.6,
    body: [[[0, -7.47], [0.34, -7.02], [0.56, -6.32], [0.7, -5.12], [0.85, -3.92], [0.99, -2.52], [1.22, -1.12], [1.56, 0.28], [1.79, 1.88], [1.8, 3.68], [1.68, 5.28], [1.52, 6.38], [1.31, 7.23], [-1.31, 7.23], [-1.52, 6.38], [-1.68, 5.28], [-1.8, 3.68], [-1.79, 1.88], [-1.56, 0.28], [-1.22, -1.12], [-0.99, -2.52], [-0.85, -3.92], [-0.7, -5.12], [-0.56, -6.32], [-0.34, -7.02]],
      [[0.88, -3.32], [1.18, -2.12], [1.45, -0.92], [1.62, 0.17], [5.55, 3.18], [5.55, 4.98], [1.5, 5.33], [0.9, 5.33]], [[-0.88, -3.32], [-0.9, 5.33], [-1.5, 5.33], [-5.55, 4.98], [-5.55, 3.18], [-1.62, 0.17], [-1.45, -0.92], [-1.18, -2.12]]],
    lite: [[[0, -4.57], [0.4, -4.1], [0.6, -3.3], [0.64, -2.5], [0.55, -1.6], [0.3, -1.1], [-0.3, -1.1], [-0.55, -1.6], [-0.64, -2.5], [-0.6, -3.3], [-0.4, -4.1]]],
    eng: [[-0.8, 7.83], [0.8, 7.83]], guns: [[-1.04, -2.6], [1.04, -2.6]],
  },
  // Mauersegler (Abfangjäger): Rumpf, Sichelflügel, Gondeln mit Nadelkegel, Schwalbenschwanz; Maße in Metern aus ms_kit.py
  mauersegler: {
    s: 4.4,
    body: [[[0, -7.54], [0.32, -7.09], [0.57, -6.39], [0.82, -5.19], [0.97, -3.79], [1, -2.29], [0.97, -0.79], [0.89, 0.71], [0.74, 2.21], [0.54, 3.71], [0.31, 5.21], [0.11, 6.71], [0.03, 7.91], [-0.03, 7.91], [-0.11, 6.71], [-0.31, 5.21], [-0.54, 3.71], [-0.74, 2.21], [-0.89, 0.71], [-0.97, -0.79], [-1, -2.29], [-0.97, -3.79], [-0.82, -5.19], [-0.57, -6.39], [-0.32, -7.09]], [[0.8, -5.5], [1.3, -5.21], [1.8, -4.94], [2.4, -4.69], [3, -4.48], [3.6, -4.25], [4.4, -3.9], [4.4, -1.85], [3.6, -1.38], [3, -0.83], [2.4, -0.14], [1.8, 0.66], [1.3, 1.37], [0.8, 2.1]], [[-0.8, -5.5], [-1.3, -5.21], [-1.8, -4.94], [-2.4, -4.69], [-3, -4.48], [-3.6, -4.25], [-4.4, -3.9], [-4.4, -1.85], [-3.6, -1.38], [-3, -0.83], [-2.4, -0.14], [-1.8, 0.66], [-1.3, 1.37], [-0.8, 2.1]],
      [[5.79, -5.34], [5.94, -4.79], [5.99, -3.79], [5.98, -2.79], [5.91, -1.79], [5.74, -0.84], [5.54, 0.4], [5.32, 2.2], [5.15, 4.1], [4.92, 2.2], [4.7, 0.4], [4.5, -0.84], [4.33, -1.79], [4.26, -2.79], [4.25, -3.79], [4.3, -4.79], [4.45, -5.34]], [[-5.79, -5.34], [-5.94, -4.79], [-5.99, -3.79], [-5.98, -2.79], [-5.91, -1.79], [-5.74, -0.84], [-5.54, 0.4], [-5.32, 2.2], [-5.15, 4.1], [-4.92, 2.2], [-4.7, 0.4], [-4.5, -0.84], [-4.33, -1.79], [-4.26, -2.79], [-4.25, -3.79], [-4.3, -4.79], [-4.45, -5.34]], [[0.2, 5.4], [1.35, 6.5], [1.2, 7], [0.1, 6.6]], [[-0.2, 5.4], [-1.35, 6.5], [-1.2, 7], [-0.1, 6.6]]],
    lite: [[[0, -2.77], [0.35, -2.4], [0.55, -1.6], [0.62, -0.6], [0.6, 0.6], [-0.6, 0.6], [-0.62, -0.6], [-0.55, -1.6], [-0.35, -2.4]]],
    eng: [[-5.12, -0.4], [5.12, -0.4]], guns: [[-1.93, -6.49], [1.93, -6.49]],
  },
  // Dohle (kleiner Frachter, Maße in Metern aus doh-anker.json): Rumpf, Gondeln, Fahrwerkswülste
  dohle: {
    s: 4.2,
    body: [[[0, -8.35], [0.6, -8.1], [1.0, -7.4], [1.06, -7.0], [1.2, -6.0], [1.28, -4.8], [1.36, -3.6], [1.55, -2.4], [1.78, -0.8], [1.86, 1.6], [1.86, 5.0], [1.82, 7.0], [1.77, 7.4],
      [-1.77, 7.4], [-1.82, 7.0], [-1.86, 5.0], [-1.86, 1.6], [-1.78, -0.8], [-1.55, -2.4], [-1.36, -3.6], [-1.28, -4.8], [-1.2, -6.0], [-1.06, -7.0], [-1.0, -7.4], [-0.6, -8.1]],
      [[2.35, 1.4], [3.55, 1.4], [3.55, 7.7], [2.35, 7.7]], [[-3.55, 1.4], [-2.35, 1.4], [-2.35, 7.7], [-3.55, 7.7]]],
    lite: [[[0, -7.9], [0.55, -7.6], [0.85, -6.9], [0.9, -6.2], [0.6, -5.5], [-0.6, -5.5], [-0.9, -6.2], [-0.85, -6.9], [-0.55, -7.6]]],
    eng: [[-2.95, 8.15], [2.95, 8.15]], guns: [[-1.0, -6.81], [1.0, -6.81]],
  },
  // Elster (eigenes Modell, Fassung 2, rund): Maße in Metern, Rumpf, Gondeln, Erzkanister
  elster: {
    s: 3.3,
    body: [[[0, -11.55], [0.69, -11.35], [1.1, -10.95], [1.46, -10.25], [1.7, -9.25], [1.77, -8.15], [1.8, -6.35], [1.76, -4.35], [1.5, -2.65], [1.34, -1.35], [1.32, 1.85], [1.47, 3.35], [1.74, 4.85], [1.8, 7.25], [1.66, 9.25], [1.36, 10.05], [0.5, 10.45], [-0.5, 10.45], [-1.36, 10.05], [-1.66, 9.25], [-1.8, 7.25], [-1.74, 4.85], [-1.47, 3.35], [-1.32, 1.85], [-1.34, -1.35], [-1.5, -2.65], [-1.76, -4.35], [-1.8, -6.35], [-1.77, -8.15], [-1.7, -9.25], [-1.46, -10.25], [-1.1, -10.95], [-0.69, -11.35]],
      [[2.09, 3.8], [4.21, 3.8], [4.21, 11.25], [2.09, 11.25]], [[-4.21, 3.8], [-2.09, 3.8], [-2.09, 11.25], [-4.21, 11.25]]],
    lite: [[[1.42, -1.9], [3.04, -1.9], [3.04, 2.7], [1.42, 2.7]], [[-3.04, -1.9], [-1.42, -1.9], [-1.42, 2.7], [-3.04, 2.7]]],
    eng: [[-3.15, 11.25], [3.15, 11.25]], guns: [[-1.32, -10.49], [1.32, -10.49]],
  },
  pfeil: {
    s: 1.0,
    body: [[[0, -46], [6, -38], [9, -20], [10, 0], [12, 15], [11, 32], [9, 45], [-9, 45], [-11, 32], [-12, 15], [-10, 0], [-9, -20], [-6, -38]],
      [[-11, 8], [-21, 20], [-21, 30], [-11, 30]], [[11, 8], [21, 20], [21, 30], [11, 30]]],
    lite: [[[-5, -30], [5, -30], [6, -16], [-6, -16]]],
    eng: [[-8, 46], [-3, 46], [3, 46], [8, 46]], guns: [[-4, -30], [4, -30]],
  },
  // Kranich: Maße in Metern aus dem Blender-Modell (Rumpf, Stummelflügel, Gondeln), Nase oben
  kranich: {
    s: 2.5,
    body: [[[0, -16.06], [1.14, -15.06], [1.51, -14.06], [1.56, -13.66], [2.15, -11.56], [2.38, -9.06], [2.24, -6.06], [2.5, -2.56], [3.16, 0.94], [3.35, 4.94], [3.35, 10.94], [3.25, 14.84], [3.09, 15.54],
      [-3.09, 15.54], [-3.25, 14.84], [-3.35, 10.94], [-3.35, 4.94], [-3.16, 0.94], [-2.5, -2.56], [-2.24, -6.06], [-2.38, -9.06], [-2.15, -11.56], [-1.56, -13.66], [-1.51, -14.06], [-1.14, -15.06]],
      [[3.3, 5.0], [4.9, 4.2], [4.9, 12.5], [3.3, 13.0]], [[-3.3, 5.0], [-4.9, 4.2], [-4.9, 12.5], [-3.3, 13.0]],
      [[4.85, 3.1], [7.45, 3.1], [7.4, 15.3], [4.9, 15.3]], [[-7.45, 3.1], [-4.85, 3.1], [-4.9, 15.3], [-7.4, 15.3]]],
    lite: [[[-1.6, -13.4], [1.6, -13.4], [1.9, -10.4], [-1.9, -10.4]]],
    eng: [[-6.15, 15.9], [6.15, 15.9]], guns: [[-3.55, 0.8], [3.55, 0.8]],
  },
  // Möwe: Maße in Metern aus dem Blender-Modell (Rumpf, Trapezflügel, Mantelrotoren, Heckrotoren), Nase oben
  moewe: {
    s: 2.0,
    body: [[[0, -18.44], [2.85, -18.44], [3.95, -17.01], [4.4, -15.41], [4.4, 11.19], [4, 17.59], [-4, 17.59], [-4.4, 11.19], [-4.4, -15.41], [-3.95, -17.01], [-2.85, -18.44]],
      [[1.9, -7.01], [8.0, -6.01], [8.0, -3.61], [1.9, -2.61]], [[-1.9, -7.01], [-8.0, -6.01], [-8.0, -3.61], [-1.9, -2.61]],
      [[13.3, -4.81], [12.92, -3.41], [11.9, -2.39], [10.5, -2.01], [9.1, -2.39], [8.08, -3.41], [7.7, -4.81], [8.08, -6.21], [9.1, -7.23], [10.5, -7.61], [11.9, -7.23], [12.92, -6.21]], [[-7.7, -4.81], [-8.08, -3.41], [-9.1, -2.39], [-10.5, -2.01], [-11.9, -2.39], [-12.92, -3.41], [-13.3, -4.81], [-12.92, -6.21], [-11.9, -7.23], [-10.5, -7.61], [-9.1, -7.23], [-8.08, -6.21]], [[8.2, 16.49], [7.94, 17.46], [7.23, 18.18], [6.25, 18.44], [5.28, 18.18], [4.56, 17.46], [4.3, 16.49], [4.56, 15.51], [5.27, 14.8], [6.25, 14.54], [7.23, 14.8], [7.94, 15.51]], [[-4.3, 16.49], [-4.56, 17.46], [-5.27, 18.18], [-6.25, 18.44], [-7.22, 18.18], [-7.94, 17.46], [-8.2, 16.49], [-7.94, 15.51], [-7.23, 14.8], [-6.25, 14.54], [-5.27, 14.8], [-4.56, 15.51]]],
    lite: [[[-2.9, -18.36], [2.9, -18.36], [3.1, -17.11], [-3.1, -17.11]]],
    eng: [[-2.4, 17.79], [2.4, 17.79]], guns: [[-3.98, -17.36], [3.98, -17.36]],
  },
  // Harpyie: Maße in Metern aus dem Blender-Modell (Rumpf, Wülste, Flügel, Gondeln), Nase oben
  harpyie: {
    s: 2.1,
    body: [[[0, -17.41], [1.35, -17.41], [2, -16.11], [2.75, -13.11], [3.2, -9.41], [3.2, 13.09], [2.9, 17.59], [-2.9, 17.59], [-3.2, 13.09], [-3.2, -9.41], [-2.75, -13.11], [-2, -16.11], [-1.35, -17.41]], [[3.1, -14.31], [5.05, -14.31], [5.25, -12.31], [5.25, 6.49], [3.1, 8.49]], [[-3.1, -14.31], [-5.05, -14.31], [-5.25, -12.31], [-5.25, 6.49], [-3.1, 8.49]], [[2.3, -12.81], [8.1, -8.41], [8.1, -5.41], [2.3, -1.91]], [[-2.3, -12.81], [-8.1, -8.41], [-8.1, -5.41], [-2.3, -1.91]], [[2.5, 0.69], [8, 5.99], [8, 9.99], [2.5, 12.09]], [[-2.5, 0.69], [-8, 5.99], [-8, 9.99], [-2.5, 12.09]],
      [[6.7, -10.31], [8.7, -10.31], [8.7, -6.31], [6.7, -6.31]], [[-8.7, -10.31], [-6.7, -10.31], [-6.7, -6.31], [-8.7, -6.31]], [[7.6, 5.89], [9.6, 5.89], [9.6, 9.89], [7.6, 9.89]], [[-9.6, 5.89], [-7.6, 5.89], [-7.6, 9.89], [-9.6, 9.89]]],
    lite: [[[-1.3, -17.11], [1.3, -17.11], [1.7, -15.21], [-1.7, -15.21]]],
    eng: [[-7.7, -6.61], [7.7, -6.61], [-8.6, 9.59], [8.6, 9.59]], guns: [[-0.8, -18.71], [0.8, -18.71]],
  },
  // Vesper: Maße in Metern aus dem Blender-Modell (Oberschale, Ausleger, Arme; vesper-spiel.json „hud“), Nase oben; hell: Oberlicht und Glasbug
  vesper: {
    s: 2.2,
    body: [[[0, -18.38], [0.68, -17.28], [1.45, -16.08], [2.6, -14.08], [3.8, -11.08], [4.9, -7.08], [5.6, -3.08], [6, 0.92], [6.1, 4.92], [5.6, 8.92], [4.6, 12.92], [3.6, 16.42], [3, 17.92], [0, 18.47], [-3, 17.92], [-3.6, 16.42], [-4.6, 12.92], [-5.6, 8.92], [-6.1, 4.92], [-6, 0.92], [-5.6, -3.08], [-4.9, -7.08], [-3.8, -11.08], [-2.6, -14.08], [-1.45, -16.08], [-0.68, -17.28]], [[6.8, 3.52], [8.6, 3.52], [9.2, 17.52], [6.2, 17.52]], [[-6.8, 3.52], [-8.6, 3.52], [-9.2, 17.52], [-6.2, 17.52]], [[4.9, 2.42], [6.7, 4.32], [6.7, 11.32], [4.9, 11.72]], [[-4.9, 2.42], [-6.7, 4.32], [-6.7, 11.32], [-4.9, 11.72]]],
    lite: [[[-1.25, -6.28], [1.25, -6.28], [1.25, -1.28], [-1.25, -1.28]], [[0, -18.45], [0.62, -17.7], [0.95, -16.4], [-0.95, -16.4], [-0.62, -17.7]]],
    eng: [[-7.7, 17.82], [7.7, 17.82], [-1.15, 18.22], [1.15, 18.22]], guns: [[-0.9, -13.5], [0.9, -13.5]],
  },
  // Krake: Umrisse in Metern aus der Draufsicht (Rumpf mit Heckgabel, Schwenkgondeln, Bugkanone, Seitentürme), Nase oben; hell: Brückenfenster
  krake: {
    s: 0.55,
    body: [[[0, -55.5], [5.5, -55.5], [9, -44], [12.3, -34.3], [19.5, -20.2], [19.5, -8.8], [26, -6], [30, 3.2], [27.4, 8.1], [27.9, 26.5], [18.2, 30], [21.8, 43.3], [22, 58], [19.5, 62], [11.5, 49], [11.2, 36], [3.6, 36.5], [0, 36.5], [-3.6, 36.5], [-11.2, 36], [-11.5, 49], [-19.5, 62], [-22, 58], [-21.8, 43.3], [-18.2, 30], [-27.9, 26.5], [-27.4, 8.1], [-30, 3.2], [-26, -6], [-19.5, -8.8], [-19.5, -20.2], [-12.3, -34.3], [-9, -44], [-5.5, -55.5]], [[30.6, 5], [33, 4.7], [35, 10], [35, 23], [34.6, 28.7], [31, 28.7], [30.6, 20]], [[-30.6, 20], [-31, 28.7], [-34.6, 28.7], [-35, 23], [-35, 10], [-33, 4.7], [-30.6, 5]], [[2.6, -61.5], [4.1, -61.5], [4.1, -54], [2.6, -54]], [[-2.6, -54], [-4.1, -54], [-4.1, -61.5], [-2.6, -61.5]], [[19.5, -15], [27.5, -15], [27.5, -9.5], [19.5, -9.5]], [[-19.5, -9.5], [-27.5, -9.5], [-27.5, -15], [-19.5, -15]]],
    lite: [[[-4.5, -55], [4.5, -55], [5.6, -50], [-5.6, -50]]],
    eng: [[-9, 53], [-6.2, 53], [6.2, 53], [9, 53], [-32.4, 28.7], [32.4, 28.7]], guns: [[-3.4, -61.6], [3.4, -61.6], [-25.8, -16], [25.8, -16]],
  },
  // Neuntöter: Umrisse aus dem Blender-Modell in Metern (neuntoeter-spiel.json „hud“), Flügel im Flug ausgeklappt, Nase oben
  neuntoeter: {
    s: 3.2,
    body: [[[0.8, -9.16], [1.18, -8.36], [1.56, -6.16], [1.74, -4.16], [1.88, -0.61], [1.88, 4.39], [1.62, 7.49], [1.34, 9.29], [-1.34, 9.29], [-1.62, 7.49], [-1.88, 4.39], [-1.88, -0.61], [-1.74, -4.16], [-1.56, -6.16], [-1.18, -8.36], [-0.8, -9.16]], [[-3.51, 3.08], [-3.45, -0.69], [-3.16, -2.77], [-2.89, -2.9], [-2.17, -2.91], [-2.03, -2.71], [-1.81, -1.73], [-1.77, 3.08], [-1.86, 5.29], [-2.01, 6.34], [-3.17, 6.34], [-3.33, 5.31]], [[1.77, 3.08], [1.83, -1.55], [2.04, -2.85], [2.21, -2.9], [2.94, -2.89], [3.16, -2.77], [3.42, -1.75], [3.48, 0.96], [3.51, 3.09], [3.33, 5.31], [3.17, 6.34], [2, 6.34], [1.85, 5.17]], [[-7.08, 0.93], [-6.95, 0.55], [-6.54, 0.25], [-4.38, -0.87], [-1.53, -1.76], [-1.5, -0.75], [-1.5, 1.9], [-1.53, 4.14], [-7.05, 3.06], [-7.08, 2.08]], [[1.5, -0.75], [1.58, -1.76], [4.42, -0.85], [7.07, 0.5], [7.08, 2.08], [7.03, 3.04], [1.55, 4.15], [1.53, 4.14], [1.5, 1.9]], [[-6.01, 1.2], [-5.86, 0.71], [-3.59, -0.57], [-2.72, -0.95], [-2.66, -0.09], [-2.65, 2.21], [-2.78, 4.13], [-5.94, 3.46], [-6.01, 2.42]], [[2.65, 2.21], [2.66, -0.09], [2.78, -0.94], [3.64, -0.54], [5.97, 0.74], [6.01, 1.2], [6.01, 2.42], [5.91, 3.07], [5.61, 3.5], [2.76, 4.15], [2.72, 4.14]], [[-12.92, 3.34], [-11.19, 2.43], [-7.41, 1.18], [-6.15, 0.82], [-6.14, 2.43], [-6.19, 3.41], [-12.89, 4.56]], [[6.14, 2.43], [6.19, 0.82], [7.41, 1.18], [11.2, 2.43], [12.92, 3.34], [12.92, 4.54], [6.18, 3.43], [6.15, 3.41]]],
    lite: [[[0.5, -8.36], [0.6, -6.16], [0.6, -4.21], [-0.6, -4.21], [-0.6, -6.16], [-0.5, -8.36]]],
    eng: [[-2.58, 6.745], [2.58, 6.745]], guns: [],
  },
  // Steinbeißer: Rumpf mit Glasbug, seitliche Erzausleger (Schlund vorn, zwei Behälter), Triebwerksgondeln; Nase oben
  steinbeisser: {
    s: 2.8,
    body: [[[-0.75, -11.3], [0.75, -11.3], [2.5, -6.2], [2.6, 9.2], [1.4, 10.3], [-1.4, 10.3], [-2.6, 9.2], [-2.5, -6.2]], [[2.75, -4.6], [4.7, -4.6], [5.1, -3.6], [5.1, 6.6], [2.75, 6.6]], [[-2.75, 6.6], [-5.1, 6.6], [-5.1, -3.6], [-4.7, -4.6], [-2.75, -4.6]], [[5.4, 1.7], [7.4, 1.7], [7.4, 6.4], [7, 8.4], [5.8, 8.4], [5.4, 6.4]], [[-5.4, 6.4], [-5.8, 8.4], [-7, 8.4], [-7.4, 6.4], [-7.4, 1.7], [-5.4, 1.7]]],
    lite: [[[-0.7, -10.9], [0.7, -10.9], [2.1, -6.4], [-2.1, -6.4]]],
    eng: [[-6.4, 8.4], [6.4, 8.4]], guns: [[-0.95, -11.3], [0.95, -11.3]],
  },
  // Wisent: Maße in Metern (Rumpf, Knickflügel, Gondeln), Nase oben
  wisent: {
    s: 0.8,
    body: [[[0, -41.7], [2.4, -33], [4.6, -22], [6.9, -14.7], [8.3, -8.7], [9.2, 1.3], [9.3, 9.3], [9.0, 21.3], [8.0, 31.3], [5.8, 41.3], [-5.8, 41.3], [-8.0, 31.3], [-9.0, 21.3], [-9.3, 9.3], [-9.2, 1.3], [-8.3, -8.7], [-6.9, -14.7], [-4.6, -22], [-2.4, -33]],
      [[-5, -14.7], [-31.5, 11.8], [-31.5, 25.4], [-5, 32.3]], [[5, -14.7], [31.5, 11.8], [31.5, 25.4], [5, 32.3]],
      [[-13.3, -5.2], [-20.7, -5.2], [-20.7, 34.3], [-13.3, 34.3]], [[13.3, -5.2], [20.7, -5.2], [20.7, 34.3], [13.3, 34.3]]],
    eng: [[-17, 35], [17, 35]], guns: [[-10.5, -9], [10.5, -9], [0, -16]],
  },
  // Würger: Maße in Metern aus dem Blender-Modell (Rumpf, gestufte Flügel, Gondeln am Rumpf)
  wuerger: {
    s: 3.6,
    body: [[[0, -11.9], [1.3, -8.2], [1.85, -3], [1.85, 3], [1.3, 10.4], [-1.3, 10.4], [-1.85, 3], [-1.85, -3], [-1.3, -8.2]],
      [[0.6, -7], [12.6, 3.1], [13, 4], [13, 6.2], [9.6, 8.2], [9.1, 7], [4.6, 9.8], [0.6, 9.8]],
      [[-0.6, -7], [-12.6, 3.1], [-13, 4], [-13, 6.2], [-9.6, 8.2], [-9.1, 7], [-4.6, 9.8], [-0.6, 9.8]],
      [[1.8, -1], [4.3, -1], [4.3, 12.4], [1.8, 12.4]], [[-1.8, -1], [-4.3, -1], [-4.3, 12.4], [-1.8, 12.4]]],
    eng: [[-3.05, 12.6], [3.05, 12.6]], guns: [[-4.9, -5.2], [4.9, -5.2], [0, -12.3]],
  },
};

// Die Schiffsanzeige unten rechts (Ring mit Schild, Hülle und Schattenriss, seit Alpha 1.51) ist am 1.12.2026 den Werkzeugplätzen gewichen;
// Schild und Hülle stehen seitdem am Fadenkreuz. Der Schattenriss SIL bleibt für das Radar und andere Anzeigen.
// =====================================================================================
// Flug-HUD, Entwurf 2 (seit 2026-12-01). Nutzer: „Man erkennt immer schlecht, in welchem Modus man ist, wie man umschaltet, wie schnell man
// fliegt, Bestand der Raketen, Munition usw.“ Zwei Entwürfe als Zeichnung, gewählt: der zweite („Blick in der Mitte“). Die Mittel stammen aus
// dem Vergleich anderer Weltraumspiele (Modus als Wort an der Tempoanzeige, Werte als Bögen am Fadenkreuz, eine feste Zeile für Hinweis und
// Warnung, Flugmodi als Reihe mit Tasten, Werkzeuge als Plätze mit Ring); Formen und Anordnung sind eigene.
//  - Flugkranz am Fadenkreuz: links Tempo als Bogen bis zur Höchstgeschwindigkeit des Modus, Zahl und Modus als Wort in der Farbe des Modus;
//    rechts Schild (außen) und Hülle (innen) als Bögen mit Zahl, darunter das gewählte Werkzeug mit seinem Bestand
//  - Hinweiszeile darunter: genau eine Sache – Warnung, Erfassung, Ladebalken oder die nächste sinnvolle Taste (controls.ts hauptZeile)
//  - Modusreihe unten in der Mitte: Manöver · Navigation (Umschalt) · Schnellflug (H) · Sprung (J); gesperrte gestrichelt, mit Grund
//  - Werkzeugplätze rechts unten (früher Schiffsring mit Werten): 1 Kanonen, 2 Laser, 3 Ladung, 4 Drohnen mit Ring für Bestand oder Hitze,
//    darunter Raketen und Fracht. Schild und Hülle stehen jetzt am Fadenkreuz.
// =====================================================================================
// Stil (zweite Fassung, 1.12.2026 – Rückmeldung zur ersten: „es schaut so alt aus, nicht modern“): keine Schreibmaschinenschrift und keine
// eckigen Kästen mit Rahmen mehr. Zahlen in Rajdhani, Marken in Saira Condensed (gesperrt, klein), Sätze in IBM Plex Sans in normaler
// Schreibung; dünne Bögen mit weichem Schein statt dicker Balken; Hinweis und Modusreihe als abgerundete, halbtransparente Flächen;
// Tasten als kleine Tastenkappen.
const MODUS = { man: '#ffcf70', nav: '#6cc4ff', sf: '#7ff0cf', spr: '#c4adff' };
const KRANZ_R = 76;
const F_ZAHL = 'Rajdhani, "IBM Plex Sans", sans-serif', F_MARKE = '"Saira Condensed", Rajdhani, sans-serif', F_TEXT = '"IBM Plex Sans", "Segoe UI", sans-serif';
const HELL = '#f1f6fa', MATT = 'rgba(196,211,222,.72)', FLAECHE = 'rgba(8,14,21,.58)', ROT = '#ff6f61', GELB = '#ffb857';
const kranzK = () => clamp(settings.hud, 0.8, 1.4);
const sperr = (px: number) => { (ux as any).letterSpacing = px + 'px'; };      // Sperrung der Marken (ältere Browser: ohne Wirkung)
/** Glasfläche wie im Glascockpit: leicht durchsichtig, oben etwas heller, feine helle Kante (style.css --glas für die HTML-Teile) */
function glas(x: number, y: number, w: number, hh: number, r: number) {
  const g = ux.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, 'rgba(34,52,70,.46)'); g.addColorStop(0.4, 'rgba(12,21,31,.5)'); g.addColorStop(1, 'rgba(8,14,21,.56)');
  rund(x, y, w, hh, r); ux.fillStyle = g; ux.fill();
  rund(x + 0.5, y + 0.5, w - 1, hh - 1, r); ux.lineWidth = 1; ux.strokeStyle = 'rgba(190,220,240,.16)'; ux.stroke();
}
function rund(x: number, y: number, w: number, hh: number, r: number) { ux.beginPath(); if ((ux as any).roundRect) (ux as any).roundRect(x, y, w, hh, r); else ux.rect(x, y, w, hh); }
/** Schrift mit weichem dunklem Saum: lesbar vor hellem Nebel und Wolken, ohne den harten Schlagschatten */
function schrift(t: string, x: number, y: number, col: string) {
  ux.lineJoin = 'round'; ux.lineWidth = 3; ux.strokeStyle = 'rgba(4,9,14,.5)'; ux.strokeText(t, x, y); ux.fillStyle = col; ux.fillText(t, x, y);
}
function flugModus(): { k: keyof typeof MODUS; name: string } {
  if (G.jd) return { k: 'spr', name: 'SPRUNG' };
  if (SF.phase !== 'off') return { k: 'sf', name: SF.auto ? 'KURZSPRUNG' : 'SCHNELLFLUG' };
  return G.cruise ? { k: 'nav', name: 'NAVIGATION' } : { k: 'man', name: 'MANÖVER' };
}
/** die eine Zeile unter dem Fadenkreuz. Teile: 'k' Tastenkappe, 't' Aussage (in der Farbe c), 'd' Nebensatz (matt). f: Fortschritt 0…1 */
type HwTeil = ['k' | 't' | 'd', string];
function flugHinweis(): { p: HwTeil[]; c: string; f?: number; punkt?: boolean } | null {
  const st = stats(), komma = (v: number) => Math.max(0, v).toFixed(1).replace('.', ',');
  if (settings.steer !== 'zeiger' && document.pointerLockElement !== gl && !look.free) return { p: [['k', 'Klick'], ['t', 'ins Bild, um zu steuern']], c: HELL };
  if (G.jd) return { p: [['t', `Sprung nach ${SECTOR[G.jdTo || '']?.name || '…'} · ${komma(G.jd)} s`], ['k', 'J'], ['d', 'bricht ab']], c: MODUS.spr, f: 1 - G.jd / 6 };
  if (SF.phase === 'spool') {
    const p: HwTeil[] = [['t', `${SF.auto ? 'Kurzsprung' : 'Schnellflug'} lädt · ${komma(SF.t)} s`]];
    if (SF.auto && SF.t <= 0) p.push(['d', 'auf das Ziel ausrichten']); else p.push(['k', 'S'], ['d', 'bricht ab']);
    return { p, c: MODUS.sf, f: 1 - SF.t / 3.5 };
  }
  if (SF.phase === 'fly') {
    const nt = navTarget(), eta = sfEta();
    return SF.auto && nt ? { p: [['t', `Kurzsprung nach ${nt.name}${eta != null ? ' · ' + Math.ceil(eta) + ' s' : ''}`], ['k', 'S'], ['d', 'beendet']], c: MODUS.sf }
      : { p: [['t', 'Schnellflug'], ['k', 'S'], ['d', 'oder'], ['k', 'H'], ['d', 'beendet']], c: MODUS.sf };
  }
  const auf = aufforderung(); if (auf) return auf;
  if (P.hull / st.maxHull < 0.25) return { p: [['t', 'Hülle kritisch']], c: ROT, punkt: true };
  if (P.tool === 'laser' && G.overheat) return { p: [['t', 'Laser überhitzt'], ['d', 'kühlt ab']], c: ROT, punkt: true };
  if (st.maxShield > 0 && P.shield <= 0 && G.sinceHit < 6) return { p: [['t', 'Schild aus']], c: ROT, punkt: true };
  if (G.lockT && P.rockets > 0) return { p: [['t', 'Ziel erfasst'], ['k', 'Rechtsklick'], ['d', 'Rakete']], c: MODUS.man, punkt: true };
  if (P.tool === 'guns' && P.ammo <= 0) return { p: [['t', 'Munition leer'], ['d', 'an einer Station nachladen']], c: ROT, punkt: true };
  if (P.tool === 'laser' && cargoUsed() >= st.cargo) return { p: [['t', 'Frachtraum voll']], c: GELB, punkt: true };
  const z = hauptZeile;
  return z ? { p: [['k', z[0]], ['t', z[1]]], c: HELL } : null;
}
/** Was man an dieser Stelle tun kann: Andocken, Landen, Bergen, Traktorstrahl. Bis 2026-12-02 stand das zusätzlich in einem eigenen Feld
 *  („[E] An „Bastion“ andocken“, #prompt) unter der Hinweiszeile; der Nutzer wollte nur noch die Hinweiszeile. Texte der Form „[E] …“
 *  (landInfo, ortePrompt) werden zu Tastenkappe und Satz. */
function aufforderung(): { p: HwTeil[]; c: string; punkt?: boolean } | null {
  if (G.mode !== 'play' || G.dead) return null;
  const dock = nearDock();
  if (dock) {
    const rd = rechtDock(dock.name, stationFaction(dock.id, P.sector));
    if (rd.text && !rd.ok) return { p: [['t', rd.text]], c: ROT, punkt: true };
    const p: HwTeil[] = [['k', 'E'], ['t', `${world.surface && settings.walk ? 'Landen' : 'Andocken'} · ${dock.name}`]];
    if (rd.text) p.push(['d', rd.text]);
    return { p, c: HELL };
  }
  const li = landInfo();
  const roh = li ? li.text : ortePrompt.reduce<string | null>((a, f) => a || f(), null)
    || (TRAKTOR.ziel ? `Traktorstrahl: ${TRAKTOR.ziel.n} ${ITEMS[TRAKTOR.ziel.ware].n} zur ${TRAKTOR.rampe ? 'Heckrampe' : 'Frachtklappe'}` : TRAKTOR.hinweis ? `Traktorstrahl · ${TRAKTOR.hinweis}` : null);      // Kisten in der Welt (kisten.ts)
  if (!roh) return null;
  const m = /^\[(.+?)\]\s*(.*)$/.exec(roh);
  if (m) return { p: [['k', m[1]], ['t', m[2]]], c: HELL };
  return { p: [['t', roh]], c: li && !li.ok ? GELB : HELL };
}
/** Tastenkappe: Breite messen (zeichnen = false) oder zeichnen; gibt die Breite zurück */
function kappe(t: string, x: number, mitteY: number, k: number, zeichnen: boolean, dunkel = false, alpha = 1): number {
  ux.font = `600 ${Math.round(11.5 * k)}px ${F_MARKE}`; sperr(0.6 * k);
  const tw = ux.measureText(t.toUpperCase()).width, w = Math.max(18 * k, tw + 10 * k), hh = 17 * k;
  if (zeichnen) {
    ux.globalAlpha = alpha;
    rund(x, mitteY - hh / 2, w, hh, 4 * k); ux.fillStyle = dunkel ? 'rgba(6,14,22,.2)' : 'rgba(255,255,255,.1)'; ux.fill();
    ux.lineWidth = 1; ux.strokeStyle = dunkel ? 'rgba(6,14,22,.45)' : 'rgba(255,255,255,.3)'; ux.stroke();
    ux.textAlign = 'center'; ux.fillStyle = dunkel ? '#08131d' : HELL; ux.fillText(t.toUpperCase(), x + w / 2 + 0.3 * k, mitteY + 4 * k);
    ux.globalAlpha = 1;
  }
  sperr(0); return w;
}
function drawFlugKranz(x: number, y: number) {
  const k = kranzK(), st = stats(), md = flugModus(), col = MODUS[md.k], Ra = KRANZ_R * k, Ri = (KRANZ_R - 9) * k;
  const fast = SF.phase === 'fly', sp = Math.hypot(P.vx, P.vy, P.vz), vm = fast ? SF_MAX : Math.max(1, flightMax());
  const sf = st.maxShield > 0 ? clamp(P.shield / st.maxShield, 0, 1) : 0, hf = clamp(P.hull / st.maxHull, 0, 1);
  ux.save(); ux.textBaseline = 'alphabetic';
  // Bögen: dünne Spur, gefüllter Teil mit weichem Schein. Links von unten nach oben das Tempo, rechts Schild (außen) und Hülle (innen)
  const bogen = (rad: number, f: number, c: string, rechts: boolean, stark: boolean) => {
    const a0 = rechts ? Math.PI * 0.25 : Math.PI * 0.75, dir = rechts ? -1 : 1, a1 = a0 + dir * Math.PI * 0.5, af = a0 + dir * Math.PI * 0.5 * clamp(f, 0, 1);
    ux.lineCap = 'round';
    ux.strokeStyle = 'rgba(4,9,14,.38)'; ux.lineWidth = 4.5 * k; ux.beginPath(); ux.arc(x, y, rad, a0, a1, rechts); ux.stroke();
    ux.strokeStyle = 'rgba(205,222,235,.3)'; ux.lineWidth = 1.2 * k; ux.stroke();
    if (f > 0.004) {
      ux.strokeStyle = c; ux.beginPath(); ux.arc(x, y, rad, a0, af, rechts);
      ux.globalAlpha = 0.2; ux.lineWidth = (stark ? 9 : 7) * k; ux.stroke();
      ux.globalAlpha = 1; ux.lineWidth = (stark ? 2.8 : 2.2) * k; ux.stroke();
    }
    ux.lineCap = 'butt';
  };
  bogen(Ra, sp / vm, col, false, true);
  // feine Teilstriche am Tempobogen: 0, halb, voll
  ux.strokeStyle = 'rgba(205,222,235,.45)'; ux.lineWidth = 1;
  for (const q of [0, 0.5, 1]) { const w = Math.PI * 0.75 + Math.PI * 0.5 * q, c = Math.cos(w), s = Math.sin(w); ux.beginPath(); ux.moveTo(x + c * (Ra + 5 * k), y + s * (Ra + 5 * k)); ux.lineTo(x + c * (Ra + 9 * k), y + s * (Ra + 9 * k)); ux.stroke(); }
  const sCol = sf < 0.25 ? ROT : MODUS.nav, hCol = hf < 0.3 ? ROT : hf < 0.6 ? GELB : '#9be3ad';
  if (st.maxShield > 0) bogen(Ra, sf, sCol, true, true);
  bogen(Ri, hf, hCol, true, false);
  const lx = x - Ra - 16 * k, rx = x + Ra + 16 * k, hoehe = world.ground ? Math.round(P.y - world.ground(P.x, P.z)) : null;
  if (COCKPIT.sicht) {      // Cockpit-Sicht: weiche dunkle Unterlage, damit die Schrift vor Rahmen und Tafel lesbar bleibt
    ux.fillStyle = 'rgba(6,12,19,.5)'; rund(lx - 104 * k, y - 30 * k, 112 * k, (hoehe != null ? 86 : 70) * k, 8 * k); ux.fill(); rund(rx - 8 * k, y - 26 * k, 112 * k, 66 * k, 8 * k); ux.fill();
  }
  // links: Tempo groß, Einheit, Modus als farbige Marke (über einem Planeten dazu die Höhe)
  ux.textAlign = 'right';
  ux.font = `500 ${Math.round(36 * k)}px ${F_ZAHL}`; schrift(fast ? (sp / 1000).toFixed(1).replace('.', ',') : String(Math.round(sp)), lx, y + 6 * k, HELL);
  ux.font = `600 ${Math.round(10.5 * k)}px ${F_MARKE}`; sperr(1.4 * k); schrift(fast ? 'KM/S' : `M/S · MAX ${vm}`, lx + 1.4 * k, y + 20 * k, MATT);
  ux.font = `700 ${Math.round(12 * k)}px ${F_MARKE}`; sperr(1.8 * k);
  { const tw = ux.measureText(md.name).width, pw = tw + 14 * k - 1.8 * k, ph = 18 * k, py = y + 27 * k;
    rund(lx - pw, py, pw, ph, ph / 2); ux.fillStyle = 'rgba(6,12,19,.5)'; ux.fill(); ux.globalAlpha = 0.2; ux.fillStyle = col; ux.fill(); ux.globalAlpha = 1;
    ux.fillStyle = col; ux.fillText(md.name, lx - 7 * k + 1.8 * k, py + ph / 2 + 4.3 * k); }
  if (hoehe != null) { ux.font = `600 ${Math.round(10.5 * k)}px ${F_MARKE}`; sperr(1.4 * k); schrift(`HÖHE ${hoehe} M`, lx + 1.4 * k, y + 60 * k, MATT); }
  sperr(0);
  // rechts: Marke klein und matt, Wert groß in Farbe
  ux.textAlign = 'left';
  const knapp = P.ammo <= 0 || P.ammo < st.maxAmmo * 0.2;
  const wz: [string, string, string] = P.tool === 'guns' ? ['KANONEN', String(P.ammo), knapp ? ROT : HELL] : P.tool === 'laser' ? ['LASER', `${Math.round(G.heat)} %`, G.overheat ? ROT : G.heat > 70 ? GELB : HELL] : ['LADUNG', String(P.charges), P.charges ? HELL : ROT];
  const zeilen: [string, string, string, number][] = [];
  if (st.maxShield > 0) zeilen.push(['SCHILD', String(Math.round(P.shield)), sCol, y - 7 * k]);
  zeilen.push(['HÜLLE', String(Math.ceil(P.hull)), hCol, y + 11 * k], [wz[0], wz[1], wz[2], y + 33 * k]);
  ux.font = `600 ${Math.round(10.5 * k)}px ${F_MARKE}`; sperr(1.4 * k);
  const spalte = Math.max(...zeilen.map(z => ux.measureText(z[0]).width)) + 7 * k;
  for (const z of zeilen) schrift(z[0], rx, z[3], MATT);
  sperr(0); ux.font = `600 ${Math.round(17 * k)}px ${F_ZAHL}`;
  for (const z of zeilen) schrift(z[1], rx + spalte, z[3] + 1 * k, z[2]);
  // Hinweiszeile: abgerundete Fläche, Tasten als Kappen, Ladevorgänge füllen die Fläche
  const hw = flugHinweis();
  if (hw) {
    const kh = k * 1.2;      // seit 2026-12-02 ein Fünftel größer: Hier steht jetzt auch „E · Andocken“, das frühere Feld darunter ist entfallen
    const hh = 27 * kh, lu = 8 * kh, by = y + Ra + 26 * k, mitte = by + hh / 2, fT = `500 ${Math.round(13 * kh)}px ${F_TEXT}`;
    const breit = hw.p.map(q => { if (q[0] === 'k') return kappe(q[1], 0, 0, kh, false); ux.font = fT; return ux.measureText(q[1]).width; });
    const pk = hw.punkt ? 13 * kh : 0, w = breit.reduce((s, b) => s + b, 0) + lu * (hw.p.length - 1) + 28 * kh + pk, x0 = x - w / 2;
    rund(x0, by, w, hh, hh / 2); ux.fillStyle = FLAECHE; ux.fill();
    if (hw.f != null) { ux.save(); ux.clip(); ux.globalAlpha = 0.26; ux.fillStyle = hw.c; ux.fillRect(x0, by, w * clamp(hw.f, 0, 1), hh); ux.restore(); }
    rund(x0 + 0.5, by + 0.5, w - 1, hh - 1, hh / 2); ux.lineWidth = 1; ux.strokeStyle = hw.c; ux.globalAlpha = hw.c === HELL ? 0.16 : 0.4; ux.stroke(); ux.globalAlpha = 1;
    let cx = x0 + 14 * kh;
    if (hw.punkt) { ux.fillStyle = hw.c; ux.beginPath(); ux.arc(cx + 3 * kh, mitte, 3 * kh, 0, TAU); ux.fill(); ux.globalAlpha = 0.25; ux.beginPath(); ux.arc(cx + 3 * kh, mitte, 6 * kh, 0, TAU); ux.fill(); ux.globalAlpha = 1; cx += pk; }
    hw.p.forEach((q, i) => {
      if (q[0] === 'k') kappe(q[1], cx, mitte, kh, true);
      else { ux.font = fT; ux.textAlign = 'left'; ux.fillStyle = q[0] === 't' ? hw.c : MATT; ux.fillText(q[1], cx, mitte + 4.5 * kh); }
      cx += breit[i] + lu;
    });
  }
  ux.restore(); ux.textAlign = 'center';
}
/** Modusreihe unten in der Mitte (unter dem Radar): welcher Flugmodus läuft, mit welcher Taste man wechselt, und was gerade gesperrt ist */
function drawModusReihe() {
  const W = view.W, H = view.H, k = clamp(settings.hud, 0.8, 1.3), md = flugModus();
  const sperre = world.surface ? 'nur im All' : SF.phase === 'off' ? sfBlock() : '', hop = world.surface ? null : nextHop();
  const chips: [string, string, keyof typeof MODUS, boolean][] = [['', 'MANÖVER', 'man', false], ['Umschalt', 'NAVIGATION', 'nav', false], ['H', 'SCHNELLFLUG', 'sf', !!sperre], ['J', 'SPRUNG', 'spr', !hop && !G.jd]];
  ux.save(); ux.textBaseline = 'alphabetic';
  const fM = `700 ${Math.round(11.5 * k)}px ${F_MARKE}`, rand = 11 * k, lu = 6 * k;
  const kw = chips.map(q => q[0] ? kappe(q[0], 0, 0, k, false) : 0);
  ux.font = fM; sperr(1.5 * k);
  const tw = chips.map(q => ux.measureText(q[1]).width - 1.5 * k), ws = chips.map((q, i) => rand * 2 + tw[i] + (kw[i] ? kw[i] + lu : 0));
  const innen = 3 * k, sum = ws.reduce((a, b) => a + b, 0) + innen * 2, hh = 28 * k, y0 = H - 22 * k - hh, mitte = y0 + hh / 2;
  rund(W / 2 - sum / 2, y0, sum, hh, hh / 2); ux.fillStyle = FLAECHE; ux.fill(); ux.lineWidth = 1; ux.strokeStyle = 'rgba(255,255,255,.1)'; ux.stroke();
  let x = W / 2 - sum / 2 + innen;
  chips.forEach((q, i) => {
    const an = q[2] === md.k, c = MODUS[q[2]], zu = q[3] && !an;
    if (an) { rund(x, y0 + innen, ws[i], hh - innen * 2, (hh - innen * 2) / 2); ux.globalAlpha = 0.22; ux.fillStyle = c; ux.fill(); ux.globalAlpha = 1; rund(x + 2 * k, y0 + innen + 2 * k, ws[i] - 4 * k, hh - innen * 2 - 4 * k, (hh - innen * 2 - 4 * k) / 2); ux.fill(); }
    let cx = x + rand;
    if (kw[i]) { kappe(q[0], cx, mitte, k, true, an, zu ? 0.4 : 1); cx += kw[i] + lu; }
    ux.font = fM; sperr(1.5 * k); ux.textAlign = 'left'; ux.fillStyle = an ? '#08131d' : zu ? 'rgba(196,211,222,.36)' : 'rgba(226,236,243,.9)'; ux.fillText(q[1], cx, mitte + 4.2 * k); sperr(0);
    x += ws[i];
  });
  const grund = sperre ? `Schnellflug: ${sperre}` : !hop && !G.jd && !world.surface ? 'Sprung: keine Route gesetzt · Karte mit M' : '';
  if (grund) {
    ux.font = `${Math.round(11.5 * k)}px ${F_TEXT}`; ux.textAlign = 'center';
    if (COCKPIT.sicht) { const gw = ux.measureText(grund).width + 16 * k; rund(W / 2 - gw / 2, H - 19 * k, gw, 16 * k, 8 * k); ux.fillStyle = FLAECHE; ux.fill(); }
    schrift(grund, W / 2, H - 7 * k, 'rgba(196,211,222,.8)');
  }
  ux.restore(); ux.textAlign = 'center';
}
function drawShipPanel() {
  // seit 2026-12-02 bis 1,45 statt 1,15 (bei 1920 × 1080 gut ein Fünftel größer) und auf einer Glasfläche statt eines dunklen Verlaufs
  const W = view.W, H = view.H, st = stats(), k = clamp(Math.min(W / 1250, H / 780), 0.7, 1.45) * settings.hud;
  const pl: { key: string; name: string; an: boolean; f: number; c: string; wert: string }[] = [];
  const knapp = P.ammo <= 0 || P.ammo < st.maxAmmo * 0.2;
  pl.push({ key: '1', name: 'KANONEN', an: P.tool === 'guns', f: st.maxAmmo ? P.ammo / st.maxAmmo : 0, c: knapp ? ROT : MODUS.man, wert: String(P.ammo) });
  if (st.laser) pl.push({ key: '2', name: st.beams > 1 ? 'DOPPELLASER' : 'LASER', an: P.tool === 'laser', f: G.heat / 100, c: G.overheat ? ROT : G.heat > 70 ? GELB : '#ff9a52', wert: G.overheat ? 'heiß' : `${Math.round(G.heat)} %` });
  if (st.maxCharges) pl.push({ key: '3', name: 'LADUNG', an: P.tool === 'charge', f: P.charges / st.maxCharges, c: P.charges ? '#ff8a7a' : ROT, wert: `${P.charges}/${st.maxCharges}` });
  if (st.drones) { const out = droneInfo().filter(d => d !== 'dock').length; pl.push({ key: '4', name: 'DROHNEN', an: !!P.dronesOn, f: P.dronesOn ? out / st.drones : 0, c: '#9be3ad', wert: P.dronesOn ? `${out}/${st.drones}` : 'aus' }); }
  const rr = 20 * k, ab = 66 * k, rand = 16 * k, xr = W - 14 - rand, cy = H - 14 - 106 * k, yz = H - 14 - 20 * k;
  ux.save(); ux.textBaseline = 'alphabetic';
  // Breite der Fläche: die Plätze oder die Zeile darunter (Raketen, Fracht), je nachdem was breiter ist
  const u = cargoUsed(), full = u >= st.cargo, ft = `${u} / ${st.cargo}`;
  ux.font = `600 ${Math.round(15 * k)}px ${F_ZAHL}`; const fw = ux.measureText(ft).width;
  ux.font = `600 ${Math.round(10 * k)}px ${F_MARKE}`; sperr(1.3 * k); const bw = fw + 8 * k + ux.measureText('FRACHT').width - 1.3 * k, rkw = ux.measureText('RAKETEN').width; sperr(0);
  let zeile = bw;
  if (st.maxRockets) { ux.font = `600 ${Math.round(15 * k)}px ${F_ZAHL}`; zeile += 24 * k + rkw + (st.maxRockets > 8 ? ux.measureText(`${P.rockets} / ${st.maxRockets}`).width + 8 * k : st.maxRockets * 8 * k + 4 * k); }
  const breite = Math.max((pl.length - 1) * ab + rr * 2 + 12 * k, zeile) + rand * 2, oben = cy - rr - 14 * k;
  glas(W - 14 - breite, oben, breite, H - 14 - oben, 12 * k);
  const x0 = W - 14 - breite / 2 + (pl.length - 1) * ab / 2;      // Plätze mittig auf der Fläche
  pl.forEach((q, i) => {
    const cx = x0 - (pl.length - 1 - i) * ab, f = clamp(q.f, 0, 1);
    if (q.an) { ux.fillStyle = 'rgba(255,255,255,.07)'; ux.beginPath(); ux.arc(cx, cy, rr - 3 * k, 0, TAU); ux.fill(); }
    ux.lineCap = 'round'; ux.lineWidth = 1.3 * k; ux.strokeStyle = q.an ? 'rgba(205,222,235,.34)' : 'rgba(205,222,235,.2)'; ux.beginPath(); ux.arc(cx, cy, rr, 0, TAU); ux.stroke();
    if (f > 0.004) {
      ux.strokeStyle = q.an ? q.c : 'rgba(196,211,222,.5)'; ux.beginPath(); ux.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + TAU * f);
      if (q.an) { ux.globalAlpha = 0.2; ux.lineWidth = 7 * k; ux.stroke(); ux.globalAlpha = 1; }
      ux.lineWidth = (q.an ? 2.6 : 1.6) * k; ux.stroke();
    }
    ux.lineCap = 'butt'; ux.textAlign = 'center';
    ux.font = `600 ${Math.round(17 * k)}px ${F_ZAHL}`; ux.fillStyle = q.an ? HELL : 'rgba(196,211,222,.55)'; ux.fillText(q.key, cx, cy + 6 * k);
    ux.font = `600 ${Math.round(10 * k)}px ${F_MARKE}`; sperr(1.3 * k); ux.fillStyle = q.an ? 'rgba(226,236,243,.92)' : 'rgba(196,211,222,.5)'; ux.fillText(q.name, cx + 0.65 * k, cy + rr + 15 * k); sperr(0);
    ux.font = `600 ${Math.round(15 * k)}px ${F_ZAHL}`; ux.fillStyle = q.an ? (q.c === MODUS.man || q.c === '#ff9a52' || q.c === '#9be3ad' || q.c === '#ff8a7a' ? HELL : q.c) : 'rgba(196,211,222,.5)'; ux.fillText(q.wert, cx, cy + rr + 30 * k);
  });
  // darunter: Raketen als runde Striche (oder Zahl), Fracht mit Farbstreifen der Ladung
  ux.textAlign = 'right';
  ux.font = `600 ${Math.round(15 * k)}px ${F_ZAHL}`; ux.fillStyle = full ? ROT : HELL; ux.fillText(ft, xr, yz);
  ux.font = `600 ${Math.round(10 * k)}px ${F_MARKE}`; sperr(1.3 * k); ux.fillStyle = MATT; ux.fillText('FRACHT', xr - fw - 8 * k + 1.3 * k, yz - 1 * k); sperr(0);
  rund(xr - bw, yz + 6 * k, bw, 3 * k, 1.5 * k); ux.fillStyle = 'rgba(205,222,235,.2)'; ux.fill();
  { ux.save(); rund(xr - bw, yz + 6 * k, bw, 3 * k, 1.5 * k); ux.clip(); let fx = xr - bw; for (const it of ITEM_IDS) { const wv = bw * P.cargo[it] / Math.max(1, st.cargo); if (wv > 0) { ux.fillStyle = ITEMS[it].c; ux.fillRect(fx, yz + 6 * k, Math.min(wv, xr - fx), 3 * k); fx += wv; } } ux.restore(); }
  if (st.maxRockets) {
    const lx = xr - bw - 24 * k, lock = !!G.lockT && P.rockets > 0;
    let links = lx;
    if (st.maxRockets > 8) { ux.font = `600 ${Math.round(15 * k)}px ${F_ZAHL}`; const rt = `${P.rockets} / ${st.maxRockets}`; ux.fillStyle = P.rockets ? HELL : ROT; ux.fillText(rt, lx, yz); links = lx - ux.measureText(rt).width - 8 * k; }
    else {
      const n = st.maxRockets, sb = 4 * k, sg = 4 * k;
      for (let j = 0; j < n; j++) { rund(lx - (n - j) * (sb + sg) + sg, yz - 12 * k, sb, 13 * k, 2 * k); ux.fillStyle = j < P.rockets ? (lock ? MODUS.man : HELL) : 'rgba(205,222,235,.2)'; ux.fill(); }
      links = lx - n * (sb + sg) - 4 * k;
    }
    ux.font = `600 ${Math.round(10 * k)}px ${F_MARKE}`; sperr(1.3 * k); ux.fillStyle = lock ? MODUS.man : P.rockets ? MATT : ROT; ux.fillText('RAKETEN', links + 1.3 * k, yz - 1 * k); sperr(0);
  }
  ux.restore(); ux.textAlign = 'center';
}

// =============== DOM-Anzeigen (10× pro Sekunde) ===============
let panelT = 0, lastCr: number | null = null, crUntil = 0;
// Credits links oben (seit Alpha 1.51 kein festes Feld mehr): blenden nur nach einer Änderung gut vier Sekunden ein, daneben die aufsteigende Zahl
function creditFloat(diff: number) {
  const row = $('crPop');
  const el = document.createElement('div');
  el.className = 'crFloat';
  el.style.color = diff > 0 ? 'var(--grn)' : 'var(--bad)';
  el.textContent = (diff > 0 ? '+' : '−') + fmtN(Math.abs(diff));
  row.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}
export function updatePanels(dt: number) {
  panelT -= dt;
  if (panelT > 0 || !world.def) return;
  panelT = 0.1;
  const now = performance.now(), cp = $('crPop');
  $('crVal').textContent = fmtN(P.credits) + ' Cr';
  if (lastCr !== null && P.credits !== lastCr) { creditFloat(P.credits - lastCr); crUntil = now + 4200; }
  lastCr = P.credits;
  cp.classList.toggle('on', now < crUntil);
  cp.style.transform = `scale(${settings.hud})`;
  // Netz: nur im Mehrspieler (im Einzelspiel steht dort nichts)
  const np = $('netP'), solo = NET.status !== 'online' && NET.status !== 'verbinde' && NET.status !== 'fehler';
  np.classList.add('hidden'); void solo;      // seit 2026-11-26 zeigt #netBar (ui/mp.ts) den Stand, auch außerhalb des HUD
  if (!solo) np.innerHTML = NET.status === 'online' ? `<span class="good">●</span> online · ${NET.roster.length}` : NET.status === 'verbinde' ? '<span class="acc">●</span> verbinde …' : '<span class="bad">●</span> getrennt';
  np.style.transform = `scale(${settings.hud})`;
  updateObjectives();
  $('objP').style.transform = `scale(${settings.hud})`;
  $('speed').textContent = '';      // Tempo, Modus und Höhe stehen seit 2026-12-01 am Fadenkreuz (drawFlugKranz), unten in der Mitte die Modusreihe
  $('prompt').classList.add('hidden');      // „[E] … andocken“ und die anderen Aufforderungen stehen seit 2026-12-02 in der Hinweiszeile (aufforderung)
}

// ---------- Aufgaben (rechts oben): verfolgter Auftrag mit Teilschritten, sonst die geplante Route ----------
let objKey = '';
export function trackedContract() { return P.contracts.find(c => c.id === P.track) || P.contracts[0] || null; }
function routeLines(target: string) {
  const L: [string, boolean, boolean][] = [];   // Text, erledigt, Unterzeile
  if (target === P.sector) return L;
  const r = findRoute(P.sector, target), hop = r && r.length > 1 ? r[1] : null;
  if (!r || !hop) return L;
  const g = world.gates.find(q => q.to === hop);
  L.push([`Springe nach <b>${SECTOR[target].name}</b> · ${r.length - 1} ${r.length - 1 === 1 ? 'Sprung' : 'Sprünge'} · <b>J</b> springt`, false, false]);
  L.push([`Nächstes Tor: ${SECTOR[hop].name}${g ? ` · <b>${fmtD(d3(g.x, g.y, g.z, P.x, P.y, P.z))}</b>` : ''}`, false, true]);
  return L;
}
// Zielführung (seit 2026-12-01). Spieltest: Der Auftrag nannte „Schmelzwerk Zwölf“, der Spieler wusste nicht, wo das liegt und wie er hinkommt.
// Unter jedem Auftrag steht deshalb der nächste Schritt des Wegs mit seiner Taste: erst die Sprünge, im Zielsektor der Anflug auf den Planeten.
function wegSub(target: string): [string, boolean, boolean][] {
  if (!target || target === P.sector || !SECTOR[target]) return [];
  const r = findRoute(P.sector, target), hop = r && r.length > 1 ? r[1] : null; if (!r || !hop) return [];
  const n = r.length - 1;
  return [[`Weg nach <b>${SECTOR[target].name}</b>: ${n} ${n === 1 ? 'Sprung' : `Sprünge, zuerst nach ${SECTOR[hop].name}`} · <b>J</b> springt`, false, true]];
}
function anflugSub(): [string, boolean, boolean][] {
  if (world.surface || !world.orbit || goalNav()?.kind !== 'orbit') return [];
  const o = world.orbit;
  return [[`Anflugpunkt von <b>${o.name}</b> · ${fmtD(d3(o.x, o.y, o.z, P.x, P.y, P.z))} · <b>N</b> setzt Kurs, <b>H</b> springt hin. Hineinfliegen, die Landung beginnt von selbst.`, false, true]];
}
const aufPlanet = (sector: string, station: string) => (station === planetBaseId(sector) && PLANETS[sector] ? PLANETS[sector].name : '');
function updateObjectives() {
  // verfolgt wird eine Mission (P.track), sonst ein Lieferauftrag, sonst die erste Mission
  const tm = trackedMission(), c = tm ? null : trackedContract(), mm = tm || (!c ? (P.missions || [])[0] : null);
  let title = '', lines: [string, boolean, boolean][] = [];
  const so = storyObjective();   // der Prolog hat Vorrang
  const au = so ? null : aufgabeObjective();      // Stationsaufgabe: wenn verfolgt oder sonst nichts läuft
  if (so) { title = so.title; lines = [...so.lines, ...(P.route ? wegSub(P.route) : []), ...anflugSub()]; }
  else if (au && (String(P.track || '').startsWith('auf:') || (!mm && !c))) { title = au.title; lines = au.lines; }
  else if (mm) {
    const ml = missionLines(mm);
    title = ml.title; lines = ml.lines;
    if (!ml.tgtHere) lines.push(...routeLines(mm.tgt));
    const more = P.contracts.length + (P.missions || []).length - 1;
    lines.push([`Lohn <b>${fmtN(mm.reward)} Cr</b> · +${mm.rep} Ruf${more > 0 ? ` · ${more} weitere im Flottenband` : ''}`, false, true]);
  } else if (c) {
    const it = ITEMS[c.item], have = Math.min(P.cargo[c.item], c.amount), here = c.sector === P.sector && !world.surface;
    title = `Lieferauftrag · ${c.stName}`;
    lines.push([`${c.amount}× ${it.n} laden · <b>${have}/${c.amount}</b>`, have >= c.amount, false]);
    const pl = aufPlanet(c.sector, c.station);      // Ziel ist die Basis auf dem Planeten: dazusagen, wo sie liegt
    if (!here) lines.push(...routeLines(c.sector));
    else if (pl) { lines.push([`Auf <b>${pl}</b> landen`, false, false]); lines.push(...anflugSub()); }
    else {
      const st = world.stations.find(s => s.id === c.station);
      lines.push([`Fliege zu ${c.stName}${st ? ` · <b>${fmtD(d3(st.x, st.y, st.z, P.x, P.y, P.z))}</b>` : ''}`, false, false]);
    }
    lines.push([`Bei ${c.stName}${pl ? ` (auf ${pl}, ${SECTOR[c.sector]?.name || c.sector})` : ''} abliefern`, false, false]);
    lines.push([`Belohnung <b>${fmtN(c.reward)} Cr</b>${P.contracts.length > 1 ? ` · ${P.contracts.length - 1} weitere im Flottenband` : ''}`, false, true]);
  } else if (P.route && P.route !== P.sector) {
    title = `Route · ${SECTOR[P.route].name}`;
    lines = routeLines(P.route);
  }
  const key = title + lines.map(l => l.join('|')).join('/');
  if (key === objKey) return;
  objKey = key;
  const box = $('objBox');
  if (!title) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  $('objT').textContent = title;
  $('objL').innerHTML = lines.map(([t, done, sub]) => `<div class="obj${done ? ' done' : ''}${sub ? ' sub' : ''}">${sub ? '' : '<i></i>'}<span>${t}</span></div>`).join('');
}

let bannerTimer = 0, bannerLast: [string, string, string] | null = null;
/** den letzten Schriftzug noch einmal zeigen (er lief hinter der Abdeckung des Spielstarts ab, ui/startfx.ts) */
export function reBanner() { if (bannerLast) showBanner(...bannerLast); }
export function showBanner(title: string, sub: string, col = '#ffb347') {
  const b = $('banner');
  bannerLast = [title, sub, col];
  $('bannerT').textContent = title;
  $('bannerT').style.color = col;
  $('bannerS').textContent = sub;
  b.style.transition = 'none';
  b.style.opacity = '1';
  clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => { b.style.transition = 'opacity 1.5s'; b.style.opacity = '0'; }, 3500);
}
