import * as THREE from 'three';
import { scene } from '../core/engine';
import { snd, sfx } from '../core/audio';
import { esc, fmtN } from '../core/util';
import { P, G, saveGame, stats } from './state';
import { world } from './world';
import { SHARED } from './shared';
import { sendMsg, isOnline, netHooks, NET } from './net';
import { SF } from './schnellflug';
import { TESTF, RINGRENNEN } from './testflags';
import { AKADEMIE, AK_MITTE, RING_RADIUS, ringZeit } from './akademie';
import { ROVER, groundAt, nearShip, fahrzeugSetzen, fahrzeugStellen } from './surface';
import { FOOT, enterRover, footAt, footNearShip } from './onfoot';
import { BODEN_OBST } from './bodenaufgaben';
import { ortePrompt, orteKey } from './orte';
import { STRECKEN, BAHN, TOR_B, bahnLichter } from './rennstrecke';
import { radio } from '../ui/radio';
import { SHIPS, type ShipId } from '../data/ships';
import { SHIP } from './player';
import { buildShipModel } from '../models/playerShips';
import { buildFahrzeug, fzLaden, fzBereit, type FzId } from '../models/rover';

// =====================================================================================
// Rennen (seit 2026-12-24, docs/rennen.md): Ringparcours im All und Buggystrecken auf den Planeten
//  · Am Start [E]. Sind andere Piloten im selben Gebiet, öffnet der Server eine Anmeldung (25 s), sonst geht es gleich los.
//    Alle stehen in der Startaufstellung, bis die Uhr null zeigt; dann zählt die Zeit. Tore der Reihe nach, zum Schluss wieder durch das Starttor.
//  · Ohne Server läuft alles genauso allein, nur ohne Bestenliste.
//  · Auf den Planeten fahren alle denselben Leih-Buggy (gleiche Bedingungen). Wer ihn nicht mehr braucht: [X] am Start, oder einfach wegfahren.
//  · Geist: durchscheinende Wiederholung der eigenen besten oder der Rekordfahrt. Aufzeichnung alle 0,2 s (Ort, Lage).
// Die Zeit misst jeder Client selbst (genau auf den Durchflug), der Server prüft sie (server/rennen.mjs).
// =====================================================================================
export interface Teil { id: number; name: string; k: string; fz: string; slot: number; n: number; tn: number; z: number; aus?: string }
export interface Eintrag { name: string; z: number; fz: string; g: number }
export interface Liste { w: Eintrag[]; a: Eintrag[]; v: Eintrag[]; geist: { name: string; z: number } | null; at: number }
interface Geist { name: string; z: number; a: string; fz: string; p: number[]; tore: number[] }
type Phase = '' | 'anmeldung' | 'start' | 'rennen' | 'ende';
export interface Ergebnis { z: number; neu: boolean; alt: number; med: number; lohn: number; platz: number; von: number; w: number; a: number; ohne: boolean }

export const RN = {
  ph: '' as Phase, s: '', k: '', online: false, id: 0, wartet: 0,      // wartet: Sekunden, bis ohne Antwort des Servers allein gestartet wird
  bis: 0, t0: 0, chef: false, slot: 0, n: 0, t: 0, teil: [] as Teil[],
  tore: [] as number[], delta: 0, deltaT: 0, verfehlt: 0, still: 0, aufgeben: 0,
  erg: null as null | Ergebnis, ergT: 0,
  angebot: null as null | { s: string; bis: number; wer: string; n: number },      // offene Anmeldung eines anderen in diesem Gebiet
  test: false,
};
export const LISTEN: Record<string, Liste> = {};
export const MED_NAME = ['', 'Bronze', 'Silber', 'Gold'];
/** Klassen: im All leichte (unter 26 m Länge) und schwere Schiffe, am Boden nur der Leih-Buggy */
export const KLASSEN: Record<string, string> = { l: 'Leichte Klasse', s: 'Schwere Klasse', w: 'Rennbuggy' };
export const klasse = (s: string) => (STRECKEN[s]?.art === 'boden' ? 'w' : (SHIPS[P.cls]?.len || 0) < 26 ? 'l' : 's');
export const fmtZ = (s: number) => { const h = Math.round(s * 100); return `${Math.floor(h / 6000)}:${String(Math.floor(h / 100) % 60).padStart(2, '0')},${String(h % 100).padStart(2, '0')}`; };
export const rennStand = () => (P.rennen ||= { z: {}, med: {}, siege: 0, fahrten: 0 });
// Abzeichen der Buggystrecken: Gold ist die Zeit des Testfahrers (scripts/renntest.js) je Strecke, Silber und Bronze mit Zuschlag; Lohn einmal je Abzeichen
const AUFSCHLAG = [1.5, 1.2, 1], LOHN = [150, 300, 600];
export const medZeit = (s: string, m: number) => Math.round((STRECKEN[s].gold || STRECKEN[s].laenge / 28) * AUFSCHLAG[m - 1]);

// ---------- Tore und Lage ----------
export interface TorL { x: number; y: number; z: number; nx: number; ny: number; nz: number }
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
let torListe: TorL[] = [], lokal = 0;
const istBoden = (s: string) => STRECKEN[s]?.art === 'boden';
const boden = () => istBoden(RN.s);
function toreVon(s: string): TorL[] {
  if (istBoden(s)) return BAHN.id === s && world.surface ? BAHN.tore.map(t => ({ x: t.x, y: t.y, z: t.z, nx: t.dx, ny: 0, nz: t.dz })) : [];
  if (world.surface || !AKADEMIE.root) return [];
  return AKADEMIE.rings.map(r => ({ x: AK_MITTE.x + r.p.x, y: AK_MITTE.y + r.p.y, z: AK_MITTE.z + r.p.z, nx: r.n.x, ny: r.n.y, nz: r.n.z }));
}
/** Tore der laufenden Strecke (rennHud.ts) */
export const rennTore = () => torListe;
export const torZahl = () => STRECKEN[RN.s]?.n || 0;
/** Uhr der Rennen: online die Serverzeit, sonst die eigene Spielzeit (steht in der Pause) */
export const rennUhr = () => (RN.online ? performance.now() / 1000 + versatz : lokal);
// Abgleich mit der Serveruhr vor jedem Rennen: Die Uhr aus der Begrüßung (net.ts) ging im Test bis zu 1 s nach, wenn das Laden sie verzögerte.
// Deshalb bis zum Start mehrere kurze Anfragen; es zählt die mit der kürzesten Laufzeit.
let versatz = 0, guete = 9, abgleichT = 0;
const ort = () => (world.surface ? (FOOT.active ? FOOT : ROVER) : P);

/** Strecke, an deren Start man gerade steht ('' = keine) */
export function rennZone(): string {
  if (!P.name || G.dead || !world.def) return '';
  if (world.surface) {
    if (G.mode !== 'rover' || !BAHN.id || !(ROVER.active || FOOT.active) || (FOOT.active ? footNearShip() || FOOT.prompt || FOOT.act : nearShip())) return '';      // zu Fuß geht alles in Griffweite vor (Einsteigen, Fundstück)
    const o = ort(), t = BAHN.tore[0]; return Math.hypot(o.x - t.x, o.z - t.z) < 48 ? BAHN.id : '';
  }
  if (G.mode !== 'play' || world.def.id !== 'heimstatt' || !AKADEMIE.rings.length || (AKADEMIE.run && Math.hypot(P.vx, P.vy, P.vz) > 40)) return '';      // mitten in der Übung keine Tafel
  const r = AKADEMIE.rings[0].p;
  return Math.hypot(P.x - AK_MITTE.x - r.x, P.y - AK_MITTE.y - r.y, P.z - AK_MITTE.z - r.z) < 700 ? 'ring' : '';
}
export const inRennen = () => RN.ph === 'start' || RN.ph === 'rennen';

// ---------- Leih-Buggy ----------
let vorher: null | { kind: FzId; leih: boolean; ohne: boolean; modell: boolean; fuss: boolean } = null;
export const rennbuggy = () => !!vorher;
function buggyHolen() {
  if (!FOOT.active && ROVER.model && ROVER.kind === 'wiesel') return;      // eigener Wiesel: baugleich, darf mit
  const o = ort(), yaw = FOOT.active ? FOOT.yaw : ROVER.yaw, fuss = FOOT.active;
  if (!vorher || !(ROVER.leih && ROVER.kind === 'wiesel')) vorher = { kind: ROVER.kind, leih: ROVER.leih, ohne: ROVER.ohne, modell: !!ROVER.model, fuss };
  fzLaden('wiesel'); fahrzeugSetzen('wiesel', true, false, true, o.x, o.z, yaw);
  if (fuss) enterRover();
}
/** Leih-Buggy zurück: Das vorige Fahrzeug steht an derselben Stelle, wer zu Fuß kam, steht wieder zu Fuß da */
export function buggyZurueck(sagen = true): boolean {
  const v = vorher; if (!v) return false;
  vorher = null;
  if (ROVER.kind !== 'wiesel' || !ROVER.leih) return false;      // inzwischen am Schiff getauscht
  const fuss = v.fuss || !v.modell, da = ROVER.active && G.mode === 'rover' && !FOOT.active, { x, z, yaw } = ROVER;
  fahrzeugSetzen(v.kind, v.leih, v.ohne, v.modell && G.mode !== 'play', x, z, yaw);      // schon abgehoben: nichts mehr hinstellen, das eigene Fahrzeug ist an Bord
  if (!v.modell) { ROVER.x = ROVER.ship.x; ROVER.z = ROVER.ship.z; ROVER.y = groundAt(ROVER.x, ROVER.z); }      // stand im Laderaum, oder es gab keins
  if (da && fuss) footAt(x + Math.cos(yaw) * (v.modell ? 3.2 : 0), z - Math.sin(yaw) * (v.modell ? 3.2 : 0), yaw);
  if (sagen) radio('RENNLEITUNG', v.modell ? 'Leih-Buggy zurückgegeben. Dein Fahrzeug steht wieder bereit.' : 'Leih-Buggy zurückgegeben.', '#9fd8ff');
  return true;
}

// ---------- Anmelden, Start, Ende ----------
const angebotHier = (s: string) => (RN.angebot && RN.angebot.s === s && RN.angebot.bis > SHARED.now() ? RN.angebot : null);
function anmelden(s: string) {
  RN.s = s; RN.k = klasse(s); RN.erg = null; RN.test = TESTF.gott || TESTF.zeit !== 1; RN.id = 0; RN.teil = [];
  if (istBoden(s)) buggyHolen();
  holeGeist(s + ':' + RN.k);
  sfx('ui_confirm', 0.5, 1, () => snd(880, 0.12, 'sine', 0.04, 200));
  if (!isOnline()) { alleinStarten(); return; }
  versatz = SHARED.now() - performance.now() / 1000; guete = 9; abgleichT = 0;
  RN.online = true; RN.ph = 'anmeldung'; RN.bis = RN.t0 = 0; RN.wartet = 3; RN.chef = false;
  sendMsg({ t: 'rn', op: 'an', s, k: RN.k, fz: istBoden(s) ? 'wiesel' : P.cls, x: RN.test });
}
function alleinStarten() { RN.online = false; RN.id = 0; RN.chef = true; RN.wartet = 0; RN.teil = []; aufstellen(0, lokal + 5); }
function aufstellen(slot: number, t0: number) {
  torListe = toreVon(RN.s);
  if (torListe.length !== torZahl()) { abbrechen('Die Strecke ist hier nicht aufgebaut.'); return; }
  if (boden()) {
    if (G.mode === 'map' || G.mode === 'pause') { /* Band oder Pause offen: das Fahrzeug steht trotzdem bereit */ }
    else if (G.mode !== 'rover') { abbrechen('Das Rennen startet ohne dich.'); return; }
    if (!(ROVER.active && ROVER.model && ROVER.kind === 'wiesel' && !FOOT.active)) { buggyHolen(); if (FOOT.active) enterRover(); }
  }
  RN.ph = 'start'; RN.slot = slot; RN.t0 = t0; RN.n = 0; RN.tore = []; RN.t = rennUhr() - t0;
  RN.deltaT = RN.verfehlt = RN.still = RN.aufgeben = 0; RN.erg = null;
  seite = undefined; piep = 9; AUF.p = []; AUF.k = 0; tPrev = 0;
  halten(); if (boden()) fahrzeugStellen(ROVER.x, ROVER.z, ROVER.yaw); else G.camInit = false;
  geistBauen();
}
// Platz in der Startaufstellung: am Boden zwei Spalten, im All je Ebene sechs Schiffe
function halten() {
  const t = torListe[0], i = RN.slot;
  if (boden()) {
    const q = i % 2 ? 4.5 : -4.5, d = 8 + Math.floor(i / 2) * 9;
    ROVER.x = t.x - t.nx * d - t.nz * q; ROVER.z = t.z - t.nz * d + t.nx * q; ROVER.yaw = Math.atan2(-t.nx, -t.nz); ROVER.y = groundAt(ROVER.x, ROVER.z);
    ROVER.vx = ROVER.vz = ROVER.vy = ROVER.speed = ROVER.yr = 0; ROVER.air = false;
    return;
  }
  const d = 220 + Math.floor(i / 6) * 90, quer = (i % 3 - 1) * 50, hoch = i % 6 < 3 ? -28 : 28, l = Math.hypot(t.nx, t.nz) || 1;
  P.x = t.x - t.nx * d - t.nz / l * quer; P.y = t.y - t.ny * d + hoch; P.z = t.z - t.nz * d + t.nx / l * quer;
  P.yaw = Math.atan2(-t.nx, -t.nz); P.pitch = Math.asin(Math.max(-1, Math.min(1, t.ny))); P.vx = P.vy = P.vz = 0;
  G.cruise = false;
}
function beenden() { RN.ph = ''; RN.id = 0; RINGRENNEN.an = false; geistWeg(); if (BAHN.id) bahnLichter(-1, G.time); }
export function abbrechen(warum: string, melden = true) {
  if (!RN.ph) return;
  if (RN.online && melden && RN.ph !== 'ende') sendMsg({ t: 'rn', op: 'ab' });
  const lief = inRennen(); beenden(); RN.erg = null;
  radio('RENNLEITUNG', warum, lief ? '#ff9b7a' : '#9fd8ff'); if (lief) snd(300, 0.3, 'sine', 0.03, -120);
}
function ziel(zeit: number) {
  const z = Math.round(zeit * 1000) / 1000, key = RN.s + ':' + RN.k, st = rennStand(), alt = st.z[key] || 0, neu = !RN.test && (!alt || z < alt), S = STRECKEN[RN.s];
  const g: Geist = { name: P.name, z, a: S.art, fz: boden() ? 'wiesel' : P.cls, p: AUF.p, tore: [...RN.tore, z] };
  let med = 0, lohn = 0;
  if (boden()) for (let m = 1; m <= 3; m++) if (z <= medZeit(RN.s, m)) med = m;
  if (!RN.test) {
    st.fahrten++;
    if (neu) { st.z[key] = z; geistMerken(key, g); }
    if (boden()) {
      const had = st.med[RN.s] || 0; for (let m = had + 1; m <= med; m++) lohn += LOHN[m - 1];
      if (med > had) st.med[RN.s] = med;
      P.credits += lohn; P.earned += lohn;
    } else { const runde = z - RN.tore[0]; if (!P.akademie?.ring || runde < P.akademie.ring) ringZeit(runde); }      // ab dem Startring gemessen wie die Übung
  }
  RN.ph = 'ende'; RN.t = z; RN.ergT = 14; RINGRENNEN.next = -1;      // die Übung ruht noch, sonst begänne sie mit der Zieldurchfahrt
  RN.erg = { z, neu, alt, med, lohn, platz: 0, von: 1, w: 0, a: 0, ohne: RN.test };
  letzte = { key, g };
  if (RN.online) sendMsg({ t: 'rn', op: 'ziel', id: RN.id, z, x: RN.test });
  sfx('pickup', 0.8, 1, () => snd(880, 0.3, 'triangle', 0.05, 400)); snd(1320, 0.5, 'sine', 0.05, 0);
  saveGame();
}
let letzte: null | { key: string; g: Geist } = null;

// ---------- Aufzeichnung und Geist ----------
const AUF = { p: [] as number[], k: 0 }, DT = 0.2, MAX_PUNKTE = 2990;
const vor = { x: 0, y: 0, z: 0, t: 0 };
const eigene: Record<string, Geist | null> = {}, rekorde: Record<string, Geist> = {};
let geist: null | { g: THREE.Object3D; d: Geist } = null;
const geistMat = new THREE.MeshBasicMaterial({ color: 0x9fd0ea, transparent: true, opacity: 0.2, depthWrite: false });
function geistMerken(key: string, g: Geist) { eigene[key] = g; try { localStorage.setItem('lc_geist_' + key, JSON.stringify(g)); } catch { /* Speicher voll: nur für diese Sitzung */ } }
function eigenerGeist(key: string): Geist | null {
  if (key in eigene) return eigene[key];
  let g: Geist | null = null;
  try { const j = JSON.parse(localStorage.getItem('lc_geist_' + key) || 'null'); if (j && Array.isArray(j.p) && Array.isArray(j.tore)) g = j; } catch { /* kaputt: ohne Geist */ }
  return (eigene[key] = g);
}
function holeGeist(key: string) { const l = LISTEN[key]; if (isOnline() && l?.geist && rekorde[key]?.z !== l.geist.z) sendMsg({ t: 'rn', op: 'gibgeist', key }); }
/** Wahl am Start [L]: eigene Bestzeit, Streckenrekord oder kein Geist */
export const geistWahl = () => rennStand().geist || 'ich';
export function geistVon(key: string): { d: Geist; art: string } | null {
  const w = geistWahl(); if (w === 'aus') return null;
  const e = eigenerGeist(key), r = rekorde[key];
  if (r && (w === 'rekord' || !e)) return { d: r, art: 'Rekord' };
  return e ? { d: e, art: 'Bestzeit' } : null;
}
function geistBauen() {
  geistWeg();
  if (RN.online && RN.teil.length > 1) return;      // gegen echte Gegner ohne Geist
  const v = geistVon(RN.s + ':' + RN.k); if (!v) return;
  const o = boden() ? buildFahrzeug('wiesel')?.g : SHIPS[v.d.fz as ShipId] ? buildShipModel(v.d.fz as ShipId).g : null; if (!o) return;
  o.traverse((q: any) => { const m = q.isMesh && (Array.isArray(q.material) ? q.material[0] : q.material); if (q.isSprite || q.isLight || q.isPoints || (m && (m.transparent || m.blending !== THREE.NormalBlending || !m.visible))) q.visible = false; else if (m) { q.material = geistMat; q.castShadow = q.receiveShadow = false; } });
  o.visible = false; o.name = 'Renngeist'; scene.add(o); geist = { g: o, d: v.d };
}
function geistWeg() { if (geist) { scene.remove(geist.g); geist = null; } }
function geistZeigen(t: number) {
  if (!geist) return;
  const p = geist.d.p, n = p.length / 7, f = t / DT, i = Math.floor(f), g = geist.g;
  if (t < 0.4 || i >= n - 1) { g.visible = false; return; }
  const a = i * 7, b = a + 7, k = f - i, l = (o: number) => (p[a + o] + (p[b + o] - p[a + o]) * k) / 10;
  if (boden()) { const x = l(0), z = l(2); g.position.set(x, groundAt(x, z) + l(1), z); }
  else g.position.set(AK_MITTE.x + l(0), AK_MITTE.y + l(1), AK_MITTE.z + l(2));
  g.quaternion.copy(_q.set(p[a + 3], p[a + 4], p[a + 5], p[a + 6]).normalize().slerp(_q2.set(p[b + 3], p[b + 4], p[b + 5], p[b + 6]).normalize(), k));
  // dicht am eigenen Fahrzeug ausblenden, sonst verdeckt er die Sicht
  const o = ort(), d = g.position.distanceTo(_v.set(o.x, o.y, o.z)), r = boden() ? 5 : stats().radius * 1.6;
  geistMat.opacity = 0.2 * Math.max(0, Math.min(1, (d - r) / r)); g.visible = geistMat.opacity > 0.01;
}
export const geistOrt = () => (geist?.g.visible ? geist.g.position : null);
const lage = (o: { x: number; y: number; z: number }) => (boden() ? { x: o.x, y: o.y - groundAt(o.x, o.z), z: o.z } : { x: o.x - AK_MITTE.x, y: o.y - AK_MITTE.y, z: o.z - AK_MITTE.z });
function aufzeichnen(t: number) {
  const l = lage(ort()), q = boden() ? ROVER.model?.g.quaternion : SHIP.g.quaternion;
  while (AUF.k * DT <= t && AUF.k < MAX_PUNKTE) {
    const f = t > vor.t ? Math.max(0, Math.min(1, (AUF.k * DT - vor.t) / (t - vor.t))) : 1;
    AUF.p.push(Math.round((vor.x + (l.x - vor.x) * f) * 10), Math.round((vor.y + (l.y - vor.y) * f) * 10), Math.round((vor.z + (l.z - vor.z) * f) * 10), ...(q ? [q.x, q.y, q.z, q.w].map(v => Math.round(v * 1000)) : [0, 0, 0, 1000]));
    AUF.k++;
  }
  Object.assign(vor, l, { t });
}

// ---------- pro Bild ----------
let seite: number | undefined, piep = 9, letzterRaum = '', listeT = 0, listeKey = '', tPrev = 0;
export function updateRennen(dt: number) {
  lokal += dt; listeT -= dt;
  for (const k of ['deltaT', 'verfehlt', 'aufgeben'] as const) if (RN[k] > 0) RN[k] -= dt;
  const raum = world.def && G.mode !== 'menu' ? world.def.id + (world.surface ? ':planet' : '') : '';
  if (raum !== letzterRaum) {
    letzterRaum = raum; RN.angebot = null; vorher = null; if (RN.ph) abbrechen('Rennen beendet.');
    if (raum && isOnline()) setTimeout(() => sendMsg({ t: 'rn', op: 'da' }), 1500);      // läuft hier gerade eine Anmeldung?
  }
  if (!raum) return;
  if (RN.online && (RN.ph === 'anmeldung' || (RN.ph === 'start' && RN.t < -1.2)) && (abgleichT -= dt) <= 0) { abgleichT = 0.5; sendMsg({ t: 'rn', op: 'uhr', c: performance.now() }); }
  // Masten der nahen Tore sind fest (surface.ts liest BODEN_OBST beim nächsten Bild)
  if (world.surface && BAHN.id && ROVER.active) for (const m of BAHN.masten) if (Math.abs(m.x - ROVER.x) < 40 && Math.abs(m.z - ROVER.z) < 40) BODEN_OBST.push({ x: m.x, z: m.z, r: 0.2 });
  if (vorher && !RN.ph) {
    const o = ort(), t = BAHN.tore[0];
    if (ROVER.kind !== 'wiesel' || !ROVER.leih) vorher = null;
    else if (G.mode === 'walk' || G.mode === 'dungeon' || G.mode === 'play' || (t && G.mode === 'rover' && Math.hypot(o.x - t.x, o.z - t.z) > 320)) buggyZurueck(G.mode === 'rover');
  }
  // Bestenliste (und danach den Rekordgeist) holen, sobald man am Start steht
  const zo = RN.ph ? '' : rennZone();
  if (zo) { if (world.surface && !fzBereit('wiesel')) fzLaden('wiesel'); const key = zo + ':' + klasse(zo); if (listeT <= 0 || key !== listeKey) { listeT = 20; listeKey = key; listeHolen(key); } }
  if (RN.ph === 'anmeldung' && RN.wartet > 0 && (RN.wartet -= dt) <= 0) alleinStarten();      // Server antwortet nicht: allein fahren
  if (world.surface && BAHN.id && !inRennen()) bahnLichter(-1, G.time);
  if (!RN.ph) return;
  if (RN.ph === 'ende') { geistZeigen(rennUhr() - RN.t0); if ((RN.ergT -= dt) <= 0) { beenden(); RN.erg = null; } return; }
  if (RN.ph === 'anmeldung') {
    const o = ort(), t = toreVon(RN.s)[0];
    if (!t || G.dead || Math.hypot(o.x - t.x, o.z - t.z) > (boden() ? 260 : 4000)) abbrechen('Abgemeldet: zu weit vom Start.');
    return;
  }
  // Rennen: Gründe zum Ausscheiden
  const m = G.mode as string;
  if (G.dead) { abbrechen('Rennen beendet.'); return; }
  if (m === 'pause' || m === 'map') return;      // Menü oder Flottenband offen: online läuft die Uhr weiter
  if (boden() ? !(m === 'rover' && ROVER.active && !FOOT.active && ROVER.kind === 'wiesel') : !(m === 'play' && SF.phase === 'off')) { abbrechen(boden() ? 'Rennen beendet: Du hast den Buggy verlassen.' : 'Rennen beendet.'); return; }
  if (TESTF.gott || TESTF.zeit !== 1) RN.test = true;
  const t = rennUhr() - RN.t0; RN.t = t;
  RINGRENNEN.an = !boden(); RINGRENNEN.next = RN.n; if (boden()) bahnLichter(RN.n, G.time);
  if (RN.ph === 'start') {
    halten(); Object.assign(vor, lage(ort()), { t: 0 }); tPrev = 0;
    const s = Math.ceil(-t); if (s < piep && s <= 3 && s >= 1) { piep = s; snd(520, 0.16, 'square', 0.03, 0); }
    if (t < 0) return;
    RN.ph = 'rennen'; snd(1040, 0.6, 'square', 0.04, 0);
  }
  aufzeichnen(t); geistZeigen(t);
  // Durchfahrt: Vorzeichenwechsel vor der Torebene, Zeitpunkt zwischen den beiden Bildern
  const T = torListe[RN.n % torListe.length], o = ort(), dx = o.x - T.x, dy = boden() ? 0 : o.y - T.y, dz = o.z - T.z, s = dx * T.nx + dy * T.ny + dz * T.nz;
  if (seite !== undefined && seite < 0 && s >= 0) {
    const z = tPrev + (t - tPrev) * seite / (seite - s), quer = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - s * s)), b = boden() ? TOR_B : RING_RADIUS;
    if (quer <= b) { tPrev = t; durch(z); return; }
    if (quer < b + (boden() ? 70 : 420)) { RN.verfehlt = 5; snd(220, 0.25, 'sawtooth', 0.04, -60); }
  }
  seite = s; tPrev = t;
  if ((RN.still += dt) > 150) abbrechen('Rennen beendet: zu lange kein Tor.');
}
function durch(z: number) {
  const g = geistVon(RN.s + ':' + RN.k)?.d;
  seite = undefined; RN.still = 0; RN.verfehlt = 0;
  if (RN.n === torZahl()) { if (g) { RN.delta = z - g.z; RN.deltaT = 8; } else RN.deltaT = 0; ziel(z); return; }
  RN.n++; RN.tore.push(Math.round(z * 1000) / 1000);
  if (RN.online) sendMsg({ t: 'rn', op: 'tor', id: RN.id, n: RN.n, z });
  if (g && RN.n > 1 && g.tore[RN.n - 1] !== undefined) { RN.delta = z - g.tore[RN.n - 1]; RN.deltaT = 3.2; }
  snd(1180, 0.08, 'sine', 0.05, 200);
}
export function listeHolen(key: string) { if (isOnline()) sendMsg({ t: 'rn', op: 'liste', key }); }

// ---------- Tasten (main.ts) ----------
/** E am Start: anmelden, beitreten oder als Erster der Anmeldung sofort starten */
export function rennE(): boolean {
  if (RN.ph === 'anmeldung') { if (RN.chef && RN.id) sendMsg({ t: 'rn', op: 'los' }); return true; }
  if (inRennen()) return true;
  const s = rennZone(); if (!s) return false;
  if (RN.ph === 'ende') { beenden(); RN.erg = null; }
  anmelden(s); return true;
}
/** L: im Rennen zweimal = aufgeben, in der Anmeldung abmelden, am Start den Geist wählen */
export function rennL(): boolean {
  if (RN.ph === 'anmeldung') { abbrechen('Abgemeldet.'); return true; }
  if (inRennen()) { if (RN.aufgeben > 0) abbrechen('Rennen aufgegeben.'); else RN.aufgeben = 3; return true; }
  const s = rennZone(); if (!s) return false;
  const w = ['ich', 'rekord', 'aus'] as const; rennStand().geist = w[(w.indexOf(geistWahl()) + 1) % 3]; holeGeist(s + ':' + klasse(s)); snd(760, 0.05, 'sine', 0.03, 120); return true;
}
/** U: am Boden zurück zum letzten Tor (die Uhr läuft weiter) */
export function rennU(): boolean {
  if (RN.ph !== 'rennen' || !boden()) return false;
  if (!RN.n) { halten(); fahrzeugStellen(ROVER.x, ROVER.z, ROVER.yaw); }
  else { const t = torListe[RN.n - 1]; fahrzeugStellen(t.x + t.nx * 2, t.z + t.nz * 2, Math.atan2(-t.nx, -t.nz)); }
  seite = undefined; RN.verfehlt = 0; snd(420, 0.2, 'sine', 0.04, -160); return true;
}
/** X am Start: Leih-Buggy abgeben */
export const rennX = () => !!vorher && !inRennen() && RN.ph !== 'anmeldung' && !!rennZone() && buggyZurueck();
/** Hinweis am Start (Hinweiszeile im All, eigene Zeile am Boden) */
export function rennPrompt(): string | null {
  if (RN.ph === 'anmeldung') return RN.chef && RN.id ? '[E] Rennen sofort starten' : null;
  if (inRennen()) return null;
  const s = rennZone(); if (!s) return null;
  const a = angebotHier(s); if (a) return `[E] Beim Rennen von ${a.wer} mitmachen`;
  return `[E] Rennen starten: ${STRECKEN[s].name}`;
}
ortePrompt.push(() => (world.surface ? null : rennPrompt()));
orteKey.push(() => !world.surface && rennE());

// ---------- Server ----------
function listeAblegen(m: any) { LISTEN[m.key] = { w: m.w || [], a: m.a || [], v: m.v || [], geist: m.geist || null, at: Date.now() }; }
netHooks.rennen = (m: any) => {
  if (m.op === 'r') {
    const p: Teil[] = Array.isArray(m.p) ? m.p : [], ich = p.find(q => q.id === NET.id), S = STRECKEN[m.s]; if (!S) return;
    if (!ich) {      // Rennen anderer: nur die offene Anmeldung merken
      const war = RN.angebot;
      if (m.ph === 'anmeldung' && p.length) {
        RN.angebot = { s: m.s, bis: m.bis, wer: String(p[0].name), n: p.length };
        if (war?.s !== m.s) { radio('RENNLEITUNG', `${esc(String(p[0].name))} startet ein Rennen: ${S.name}. Anmeldung noch ${Math.max(1, Math.round(m.bis - SHARED.now()))} s am Start.`, '#9fd8ff'); snd(660, 0.2, 'sine', 0.04, 120); }
      } else if (war?.s === m.s) RN.angebot = null;
      return;
    }
    if (!RN.ph || !RN.online || RN.s !== m.s || (RN.id && RN.id !== m.id)) { if (!RN.ph && !ich.aus && !ich.z && m.ph !== 'ende') sendMsg({ t: 'rn', op: 'ab' }); return; }      // Antwort kam an, als man schon weg war
    RN.id = m.id; RN.teil = p; RN.wartet = 0; RN.chef = m.chef === NET.id; RN.bis = m.bis; if (RN.angebot?.s === m.s) RN.angebot = null;
    if (ich.aus && inRennen()) { abbrechen(`Rennen beendet: ${ich.aus}.`, false); return; }
    if (m.ph === 'start' && RN.ph === 'anmeldung') aufstellen(ich.slot, m.t0);
    return;
  }
  if (m.op === 'tor') { const q = m.id === RN.id && RN.teil.find(x => x.id === m.p); if (q) { q.n = m.n; q.tn = m.z; } return; }
  if (m.op === 'fertig') {
    if (m.liste) listeAblegen(m.liste);
    if (m.von > 1 && m.platz === 1 && !RN.test) { rennStand().siege++; saveGame(); }
    if (RN.erg && RN.id === m.id) { RN.erg.platz = m.platz; RN.erg.von = m.von; RN.erg.w = m.w; RN.erg.a = m.a; }
    if (m.geist && letzte) { const g = letzte.g; sendMsg({ t: 'rn', op: 'geist', key: letzte.key, g: { a: g.a, fz: g.fz, p: g.p, tore: g.tore } }); rekorde[letzte.key] = g; }
    return;
  }
  if (m.op === 'uhr') { const j = performance.now(), lz = (j - m.c) / 1000; if (lz >= 0 && lz < guete && RN.ph !== 'rennen') { guete = lz; versatz = m.n - (m.c + j) / 2000; } return; }
  if (m.op === 'liste') { listeAblegen(m); if (rennZone()) holeGeist(m.key); netHooks.changed(); return; }
  if (m.op === 'geist') { if (m.g && Array.isArray(m.g.p) && Array.isArray(m.g.tore)) rekorde[m.key] = { name: String(m.name || ''), z: +m.z, a: m.g.a, fz: m.g.fz, p: m.g.p, tore: m.g.tore }; return; }
  if (m.op === 'rekord') { radio('RENNLEITUNG', `Neuer Streckenrekord: ${esc(String(m.name))} auf ${STRECKEN[m.s]?.name || m.s} in ${fmtZ(+m.z)}.`, '#ffcf70'); return; }
  if (m.op === 'err') { if (RN.ph === 'anmeldung') beenden(); radio('RENNLEITUNG', String(m.why || 'Rennen nicht möglich.'), '#ff9b7a'); }
};
const alteVerbindung = netHooks.lost;
netHooks.lost = () => {
  alteVerbindung(); RN.angebot = null;
  if (!RN.online || !RN.ph) return;
  if (RN.ph === 'anmeldung') { beenden(); radio('RENNLEITUNG', 'Verbindung verloren, die Anmeldung ist weg.', '#ff9b7a'); }
  else { lokal = rennUhr(); RN.online = false; }      // im Rennen: allein zu Ende fahren
};

/** Reihenfolge im Rennen: im Ziel nach Zeit, sonst nach Toren und wer früher dort war; Ausgeschiedene hinten */
export const rangliste = () => [...RN.teil].sort((a, b) => (a.aus ? 1 : 0) - (b.aus ? 1 : 0) || (a.z && b.z ? a.z - b.z : a.z ? -1 : b.z ? 1 : b.n - a.n || a.tn - b.tn));
/** Abzeichen einer Buggystrecke als Text: [Name, Zeit, Lohn] */
export const medaillen = (s: string) => LOHN.map((l, i) => [MED_NAME[i + 1], fmtZ(medZeit(s, i + 1)), `${fmtN(l)} Cr`] as const);
