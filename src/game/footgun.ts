import * as THREE from 'three';
import { snd, sfx, sfxAny, gunSounds, gunPart, type GunKind } from '../core/audio';
import { mouse } from '../core/input';
import { clamp } from '../core/util';
import { warmFlips } from './footfx';
import { LYRA_ITEM, lyraGunReady } from './lyraGuns';
import { P } from './state';
import { HW, HW_NEU, type HwWaffe } from '../data/handwaffen';
import { zielRuhe } from './zielblick';
import { ICH, ichKlang } from './ichsicht';
import { hwLaden, hwStill, hwLadeSchritte, hwSchrittTon, type Schritt } from './hwTon';
import { muniFuer } from '../data/munition';
import { MUN_40, geladen, munLaden, munRest, munZahl, setGeladen } from './munition';

// Magazin der Handwaffe zu Fuß (seit Alpha 1.54, mit der neuen Ringanzeige): Planeten und Minen teilen sich denselben Stand.
// Seit 30.12.2026 verbraucht jedes Nachladen ein Magazin aus dem Rucksack (munition.ts, docs/munition.md). Leer lädt die Waffe von selbst
// nach, R lädt früher nach. Ist nichts mehr da, schießt sie nicht. Ohne Vorrat laufen nur der Schneidbrenner (Energie, kein Magazin) und der
// Splitterwerfer (Ferrox-Technik, füllt sich selbst).
const MAG: Record<string, number> = { waffe_splitter: 20 };
const RELOAD: Record<string, number> = { waffe_splitter: 1.9 };
// Patronenwaffen laden hörbar nach (Aufnahmen des Lyra-Pakets, audio.ts): Magazin heraus, Magazin hinein, Verschluss – zu den Zeitpunkten,
// an denen die Figur in der Außensicht danach greift (Anteil der Nachladezeit). Energiewaffen behalten die alten Töne.
const KIND: Record<string, GunKind> = {};
const eintragen = (k: string, w: HwWaffe) => { const id = 'waffe_' + k; MAG[id] = w.mag; RELOAD[id] = w.laden; if (w.schuss.kind) KIND[id] = w.schuss.kind; };      // Kolbrück, Voltmark
for (const k in HW) eintragen(k, HW[k]);
HW_NEU.push(eintragen);
/** Werte der Waffe in der Hand, die ihre Teile bestimmen (data/werkbank.ts); undefined: Waffe ohne Werkbank */
export const gunWert = () => HW[(P.gear?.waffe || '').slice(6)]?.wert;
/** Streuung des nächsten Schusses (Abweichung nach jeder Seite, rad); base: der feste Wert der Waffe */
export const gunSpread = (base: number): number => { const k = aimK(); return base * (1 + (0.65 * (GUN.werfer ? 1 : gunWert()?.ziel ?? 1) - 1) * k) * (k > 0 ? zielRuhe() : 1); };
/**
 * Richtung einer Kugel: d (Länge 1) um höchstens sp (rad) abgelenkt, gleichmäßig um die Achse verteilt. Der Abstand von der Mitte ist
 * Zufall · sp wie in Lyra (VRandConeNormalDistribution) – jede Kugel bleibt im Kreis, den das Fadenkreuz zeigt. Vorher wurden Nick-
 * und Gierwinkel einzeln gewürfelt: ein Quadrat, dessen Ecken um 41 % außerhalb der Anzeige lagen.
 */
const _sr = new THREE.Vector3(), _su = new THREE.Vector3();
export function spreadDir(d: THREE.Vector3, sp: number, out: THREE.Vector3): THREE.Vector3 {
  if (sp <= 0) return out.copy(d);
  const r = Math.tan(sp * Math.random()), ph = Math.random() * Math.PI * 2;
  if (Math.abs(d.y) > 0.99) _sr.set(1, 0, 0); else _sr.set(-d.z, 0, d.x).normalize();
  _su.crossVectors(_sr, d);
  return out.copy(d).addScaledVector(_sr, r * Math.cos(ph)).addScaledVector(_su, r * Math.sin(ph)).normalize();
}
const PARTS: ['out' | 'in' | 'end', number][] = [['out', 0.12], ['in', 0.55], ['end', 0.86]];
export const gunHooks = { sync: () => {} };      // Waffe gewechselt oder zum ersten Mal zu Fuß: weitere Modelle vorab laden (granate.ts)
// weg: die Waffe steckt in ihrer Halterung am Körper (Taste H; Rücken oder Oberschenkel, manny/WeaponLayer.js HOLSTER) · zieh: so lange
// dauert das Ziehen noch (s) – erst danach fällt der Schuss
// werfer: Granatwerfer unter dem Lauf gewählt (Taste N); mag, max und reload gelten dann für ihn, rest merkt sich das andere Magazin
// mun: Munition im Rucksack, die gerade geladen wird ('' = braucht keine) · leer: Zeitpunkt des letzten Abzugs ohne Munition (Anzeige)
export const GUN = { mun: '', leer: -1e9, id: '?', mag: 0, max: 0, reload: 0, reloadT: 1.5, kind: undefined as GunKind | undefined, part: 0, weg: false, zieh: 0, werfer: false, rest: 0 };
const WERFER_LADEN = 2.6;
let schritte: Schritt[] | null = null;      // eigene Nachladeklänge der Waffe (hwTon.ts), solange sie lädt
/** zwischen Lauf und Granatwerfer umschalten; false: diese Waffe hat keinen */
export function gunWerfer(): boolean {
  gunSync();
  if (!gunWert()?.werfer || GUN.weg) return false;
  const w = !GUN.werfer, m = GUN.mag;
  GUN.werfer = w; GUN.mag = GUN.rest; GUN.rest = m; GUN.reload = 0; GUN.part = 0; GUN.zieh = 0.25;
  GUN.mun = w ? MUN_40 : muniFuer(GUN.id); GUN.max = w ? 1 : MAG[GUN.id] ?? 0; GUN.reloadT = w ? WERFER_LADEN : RELOAD[GUN.id] ?? 1.5;
  sfxAny('w_x_swap', 3, 0.4);
  return true;
}
/** Nachladen für die Figur (0..1, −1 = lädt nicht): Der Werfer lässt das Magazin in Ruhe */
export const reloadBild = () => (GUN.reload > 0 && !GUN.werfer ? 1 - GUN.reload / GUN.reloadT : -1);
const ZIEH = 0.6;      // Griff zur Halterung 0,24 s + Schwung in den Anschlag 0,36 s (WeaponLayer TUNE.reachT, swingT): erst dann zeigt der Lauf aufs Ziel
/**
 * Waffe wegstecken oder ziehen (Taste H; ohne Wert: umschalten). Schießen und Zielen ziehen sie von selbst. Ohne Waffe (Schneidbrenner)
 * gibt es nichts wegzustecken. Ein laufendes Nachladen bricht ab, das Magazin bleibt, wie es war.
 */
export function gunHolster(weg = !GUN.weg) {
  gunSync();
  if (!P.gear?.waffe) { GUN.weg = false; return; }
  if (GUN.weg === weg) return;
  GUN.weg = weg; GUN.zieh = weg ? 0 : ZIEH;
  if (weg) { GUN.reload = 0; hwStill(); }
  sfxAny('w_x_swap', 3, 0.4);
}

export function gunSync() {
  const id = P.gear?.waffe || '';
  if (id === GUN.id) return;
  GUN.id = id; GUN.max = MAG[id] ?? 0; GUN.mun = muniFuer(id); GUN.mag = GUN.mun ? geladen(id, GUN.max) : GUN.max; GUN.reload = 0; GUN.reloadT = RELOAD[id] ?? 1.5; GUN.werfer = false; GUN.rest = geladen(id + '#40', 1);
  if (GUN.id !== '?' && GUN.kind !== KIND[id]) sfxAny('w_x_swap', 3, 0.4);      // andere Waffe in der Hand
  GUN.kind = KIND[id]; gunSounds(GUN.kind); hwLaden(id); warmFlips();
  if (LYRA_ITEM[id]) lyraGunReady(LYRA_ITEM[id]);      // Modell schon laden
  gunHooks.sync();
}
// darf jetzt geschossen werden? (leeres Magazin startet das Nachladen)
export function gunReady(): boolean {
  gunSync();
  if (GUN.weg) { gunHolster(false); return false; }      // weggesteckt: erst ziehen
  if (GUN.zieh > 0 || GUN.reload > 0) return false;
  if (GUN.max && GUN.mag <= 0) { gunReload(); if (GUN.reload <= 0) trocken(); return false; }
  return true;
}
/** Abzug ohne Munition: Klicken, Anzeige „Keine Munition“ */
function trocken() { const t = performance.now(); if (t - GUN.leer > 350) snd(1500, 0.03, 'square', 0.035, -900); GUN.leer = t; }
/** ist noch etwas zum Laden da? */
export const gunVorrat = () => !GUN.mun || munZahl(GUN.mun) > 0 || munRest(GUN.mun) > 0;
/** Magazin leer und nichts mehr im Rucksack */
export const gunLeer = () => GUN.max > 0 && GUN.mag <= 0 && GUN.reload <= 0 && !gunVorrat();
const merken = () => { if (GUN.mun) setGeladen(GUN.werfer ? GUN.id + '#40' : GUN.id, GUN.mag); };
export function gunFired() { if (GUN.max) { GUN.mag = Math.max(0, GUN.mag - 1); merken(); if (GUN.mag === 0) gunReload(); } }
export function gunReload() {
  gunSync();
  if (!GUN.max || GUN.weg || GUN.reload > 0 || GUN.mag >= GUN.max || !gunVorrat()) return;
  GUN.reload = GUN.reloadT; GUN.part = 0; ICH.leer = GUN.mag <= 0; hwStill(); schritte = GUN.werfer ? null : hwLadeSchritte(GUN.id);
  const ik = schritte && ichKlang(GUN.id.slice(6)); if (ik) schritte = schritte!.map((s, i) => { const n = [...s] as Schritt; n[1] = ik[i] ?? s[1]; return n; });      // Ich-Sicht: Klänge im Takt der Hand (ichwaffen.ts)
  if (GUN.werfer) sfx('gw_lade_a0', 0.4, 1.25, () => sfx('gear', 0.25, 1.6));
  else if (!GUN.kind && !schritte) sfx('gear', 0.25, 1.6, () => snd(260, 0.08, 'triangle', 0.03, -60));
}
export function gunUpdate(dt: number) {
  gunSync();      // läuft zu Fuß in jedem Bild: Die Aufnahmen der Waffe sind so vor dem ersten Schuss geladen
  GUN.zieh = Math.max(0, GUN.zieh - dt);
  if (GUN.weg && !P.gear?.waffe) GUN.weg = false;
  if (GUN.reload <= 0) return;
  GUN.reload -= dt;
  if (GUN.werfer) { if (GUN.reload <= 0.62 && GUN.part === 0) { GUN.part = 1; sfx('gw_lade_b0', 0.45, 1.1); } }
  else if (schritte) { const p = 1 - GUN.reload / GUN.reloadT; while (GUN.part < schritte.length && p >= schritte[GUN.part][1]) hwSchrittTon(schritte[GUN.part++]); }
  else if (GUN.kind) { const p = 1 - GUN.reload / GUN.reloadT; while (GUN.part < PARTS.length && p >= PARTS[GUN.part][1]) gunPart(GUN.kind, PARTS[GUN.part++][0]); }
  if (GUN.reload <= 0) { GUN.reload = 0; GUN.mag = GUN.mun ? munLaden(GUN.mun, GUN.mag, GUN.max) : GUN.max; merken(); if (!GUN.kind && !schritte) snd(520, 0.05, 'triangle', 0.025, 80); }
}
export const gunMode = (w: { n: number; auto: boolean; gw?: boolean }) => (w.gw ? 'Granaten' : w.n > 1 ? 'Schrot' : w.auto ? 'Dauerfeuer' : 'Einzelfeuer');

// =====================================================================================
// Zielen, Kamera und Rückmeldungen zu Fuß (seit 2026-11-23, Planet und Mine gemeinsam). Werte und Aufnahmen aus dem Lyra-Paket (docs/lyra.md).
//  · Zielen: rechte Maustaste halten. Die Kamera rückt in 0,22 s näher an die Schulter (avatar.ts tpCamPos), das Sichtfeld wird im
//    Verhältnis von Lyras Zielkamera enger (dort 80° → 70° waagerecht), die Figur nimmt die Waffe in den Anschlag, die Streuung sinkt
//    auf 65 % (lyra.json, spread.mult.Aiming).
//  · Kamerawackeln: kurzer Stoß bei eigenem Treffer und beim Schuss der Flinte.
//  · Abschüsse in Folge (innerhalb von 4 s) zählen hoch; die Anzeige (ui/footHud.ts) zeigt Doppel-, Dreifach- und Vierfachabschuss.
// =====================================================================================
export const AIM = { k: 0, on: false, shake: 0, at: 0 };
// =====================================================================================
// Zielstrahl (seit 2026-11-27): Geschossen wird dorthin, wo das Fadenkreuz steht – entlang des Strahls der Kamera durch die Bildmitte.
// Vorher lief der Schuss vom Kopf der Figur in Blickrichtung: In der Außensicht steht die Kamera rund 0,5 m rechts über der Schulter,
// die Kugeln schlugen deshalb um diesen Versatz links neben dem Fadenkreuz ein (auf 3 m sind das 9°).
//  · o: Anfang des Strahls. In der Außensicht der Punkt auf dem Kamerastrahl auf Höhe der Figur – was zwischen Kamera und Figur liegt,
//    kann nicht getroffen werden. d: Blickrichtung (Bildmitte).
//  · eye: Kopf der Figur. In der Außensicht prüft der Schuss zusätzlich den Weg von dort zum Zielpunkt: Steht dort eine Wand oder ein
//    Gegner, trifft die Kugel das (die Kamera sieht über die Schulter an Kanten vorbei, die Waffe nicht).
//  · at: Zielpunkt für die Haltung (der Lauf zeigt dorthin, mannyAvatar.ts fitGun). Die Entfernung folgt weich, sonst zuckt die Waffe,
//    wenn das Fadenkreuz über eine Kante wandert; ein Schuss setzt sie sofort.
// =====================================================================================
export const ZIEL = { o: new THREE.Vector3(), d: new THREE.Vector3(0, 0, -1), eye: new THREE.Vector3(), at: new THREE.Vector3(), dist: 30, tp: false, ok: false };
const _zc = new THREE.Vector3();
/**
 * vor dem Schießen in jedem Bild: cam = Kamera des letzten Bildes (ihr Ort: die Schulter samt Wandabstand und Zielen), ex/ey/ez = Kopf der
 * Figur (Welt), yaw/pitch = Blick dieses Bildes. Die Richtung ist der Blick selbst: So dreht die Kamera im Bild des Schusses (kickView
 * ist dort 0), Einschlag und Fadenkreuz liegen übereinander, auch wenn die Maus im selben Bild noch bewegt wurde.
 */
export function zielStrahl(cam: THREE.Camera, ex: number, ey: number, ez: number, yaw: number, pitch: number, tp: boolean) {
  const cp = Math.cos(pitch);
  // Die Kamera steht noch am Ort des letzten Bildes: um den Weg der Figur seitdem weiterrücken (im Lauf sind das 9 cm je Bild)
  _su.set(ex, ey, ez).sub(ZIEL.eye); if (!ZIEL.ok || _su.lengthSq() > 1) _su.set(0, 0, 0);
  ZIEL.eye.set(ex, ey, ez); ZIEL.tp = tp; ZIEL.d.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
  _zc.setFromMatrixPosition(cam.matrixWorld).add(_su);
  if (_zc.distanceTo(ZIEL.eye) > 8) { ZIEL.o.copy(ZIEL.eye); ZIEL.tp = false; return; }      // Kamera noch nicht an der Figur (erstes Bild zu Fuß): vom Kopf aus
  ZIEL.o.copy(_zc).addScaledVector(ZIEL.d, tp ? Math.max(0, _sr.subVectors(ZIEL.eye, _zc).dot(ZIEL.d)) : 0);
}
/** t: Entfernung des Zielpunkts auf dem Strahl ohne Streuung; now: sofort (Schuss) */
export function zielWeite(t: number, dt: number, now = false) {
  const w = clamp(t, 2.5, 80);
  ZIEL.dist = now || !ZIEL.ok ? w : ZIEL.dist + (w - ZIEL.dist) * Math.min(1, dt * 10);
  ZIEL.at.copy(ZIEL.o).addScaledVector(ZIEL.d, ZIEL.dist); ZIEL.ok = true;
}
/** Rückstoß der Kamera (rad) zum Wert kick (1 beim Schuss, fällt mit 7 je Sekunde): setzt erst nach dem Bild des Schusses ein, damit Einschlag und Fadenkreuz dort übereinander liegen */
export const kickView = (k: number) => 0.012 * (GUN.werfer ? 1.8 : gunWert()?.rueck ?? 1) * (k > 0.86 ? (1 - k) / 0.14 : k / 0.86);
const ZOOM = Math.tan(35 * Math.PI / 180) / Math.tan(40 * Math.PI / 180);
/** je Bild, solange zu Fuß gekämpft werden kann; can: nicht gefallen */
export function aimUpdate(dt: number, can: boolean) {
  if (can && mouse.right && GUN.weg) gunHolster(false);      // Zielen zieht die Waffe
  const on = can && mouse.right && GUN.reload <= 0 && !GUN.weg;
  if (on !== AIM.on) { AIM.on = on; sfxAny(on ? 'w_x_zin' : 'w_x_zout', 3, 0.3); }
  AIM.k = clamp(AIM.k + (on ? 1 : -1) * dt / (gunWert()?.zeit ?? 0.22), 0, 1);
  AIM.shake = Math.max(0, AIM.shake - dt * 3.2);
  AIM.at = performance.now();
}
/** Anteil des Zielens 0..1, weich; 0, wenn gerade nicht zu Fuß gekämpft wird (Station, Schiff) */
export const aimK = () => (performance.now() - AIM.at < 250 ? AIM.k * AIM.k * (3 - 2 * AIM.k) : 0);
export const aimFov = (base: number) => 2 * Math.atan(Math.tan(base * Math.PI / 360) * (1 + (ZOOM - 1) * aimK())) * 180 / Math.PI;
export function camShake(a: number) { AIM.shake = Math.min(1, Math.max(AIM.shake, a)); }
/** nach dem Setzen der Kameradrehung aufrufen */
export function aimShake(r: { x: number; y: number; z: number }) {
  const s = AIM.shake * AIM.shake; if (s < 1e-4) return;
  const t = performance.now() / 1000;
  r.x += Math.sin(t * 61) * s * 0.016; r.y += Math.sin(t * 47 + 1.3) * s * 0.014; r.z = Math.sin(t * 53 + 0.7) * s * 0.01;
}
/** eigener Treffer: Aufnahme und Kamerastoß (nur bei einem richtigen Treffer, nicht bei Schaden je Bild wie Gas) */
export function hurtSound(d: number) {
  const old = () => sfx('hull_hit' + Math.floor(Math.random() * 3), 0.5, 1.2, () => snd(120, 0.15, 'sawtooth', 0.06, -40));
  if (d < 1) { old(); return; }
  sfxAny('w_x_hurt', 4, 0.6, 1, old); camShake(0.5);
}
export const KILL = { n: 0, at: -1e9 };
/** eigener Abschuss */
export function noteKill() {
  const now = performance.now();
  KILL.n = now - KILL.at < 4000 ? KILL.n + 1 : 1; KILL.at = now;
  sfxAny('w_x_kill', 4, 0.32);
}
/** ein feindliches Geschoss fliegt dicht vorbei (d: Abstand zum Oberkörper in m): einmal je Geschoss */
export function whiz(b: object, d: number) {
  if (d > 2.4 || (b as any).wz) return;
  (b as any).wz = true; sfxAny('w_x_whiz', 6, 0.45);
}
