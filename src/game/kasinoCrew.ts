import * as THREE from 'three';
import { FremdFigur } from './fremdFigur';
import { gesichtCode, neuesGesicht, HAAR } from '../data/gesicht';
import { GEAR } from '../data/gear';
import type { Tracht } from './figur';

// ---------- Decksmannschaft der „Feierabend“ (docs/kasino.md) ----------
// Sechs feste Leute an Kasse, Preisschalter, Tischen und Bar, in Hauskleidung und mit eigenem Gesicht aus dem Gesichts-Editor. Es sind dieselben
// Figuren wie die der Spieler (fremdFigur.ts). Ansprechen, Drehen und Sprechblasen laufen weiter über die gewöhnliche Figur aus interior.ts:
// Sie bleibt an ihrem Platz und wird nur ausgeblendet, sobald die neue Figur geladen ist. Fehlt etwas, steht wie bisher die alte dort.
interface Mitglied { name: string; frisur: string; haar: string; haut: number; iris: string; form: Record<string, number>; bart?: string; weste?: boolean }
const LEUTE: Record<string, Mitglied> = {
  ka_kasse: { name: 'Runa', frisur: 'bob_locken', haar: '#5a2a1c', haut: 30, iris: '#5f8a5a', form: { kiefer_breite: -0.7, kinn_breite: -0.6, lippen_volumen: 0.6, augen_groesse: 0.5, nase_breite: -0.5 } },
  ka_preise: { name: 'Lorenz', frisur: 'zurueckgekaemmt', haar: '#c9c2b6', haut: 42, iris: '#7da6c9', bart: 'spitzbart', form: { kinn_laenge: 0.4, wangenknochen: 0.5, nasenruecken: 0.4 }, weste: true },
  ka_t1: { name: 'Falk', frisur: 'undercut', haar: '#241a16', haut: 55, iris: '#c08a2a', form: { kiefer_breite: 0.4, nase_breite: 0.2 }, weste: true },
  ka_t2: { name: 'Yara', frisur: 'bob_locken', haar: '#17110f', haut: 72, iris: '#7b5a3a', form: { kiefer_breite: -0.7, kinn_breite: -0.5, lippen_volumen: 0.7, wangenknochen: 0.5, nase_breite: -0.2, augen_groesse: 0.4 }, weste: true },
  ka_t3: { name: 'Marek', frisur: 'zurueckgekaemmt', haar: '#8a6236', haut: 22, iris: '#8d949b', form: { kopf_breite: -0.3, nase_laenge: 0.4 }, weste: true },
  barmann: { name: 'Bosse', frisur: 'undercut', haar: '#3a2418', haut: 85, iris: '#3e2a1c', bart: 'vollbart_kurz', form: { kiefer_breite: 0.6, wangen_fuelle: 0.5 } },
};
export const kasinoName = (tab: string): string | null => LEUTE[tab]?.name || null;
const nr = (p: 'frisur' | 'bart' | 'brauen', id: string) => HAAR[p].opts.findIndex(o => o[0] === `haar_${p}_${id}`) + 1;
function tracht(m: Mitglied): Tracht {
  const g = neuesGesicht(); Object.assign(g.form, m.form); g.haut = m.haut; g.iris = m.iris; g.wahl = { frisur: nr('frisur', m.frisur), bart: m.bart ? nr('bart', m.bart) : 0, schnurr: 0, brauen: nr('brauen', 'dicht') };
  const t: Tracht = { figur: 1, teile: {}, ton: {}, gesicht: gesichtCode(g), haarfarbe: m.haar };
  const an = (platz: 'overall' | 'weste' | 'stiefel', id: string) => { const d = GEAR[id]; if (!d?.teil) return; t.teile[platz] = d.teil; if (d.ton) t.ton![platz] = d.ton as [number, number, number]; };
  an('stiefel', 'stiefel_kampf'); an('overall', m.weste ? 'anzug_feld' : 'anzug_feierabend'); if (m.weste) an('weste', 'weste_feierabend');
  return t;
}
interface Platzhalter { alt: THREE.Group; halter: THREE.Group; fig: FremdFigur; t: Tracht; nah: boolean }
// Eine Figur mit eigenem Gesicht hat rund 160 000 Dreiecke. Deshalb wirft sie keinen Schatten (das Licht des Decks ist gebacken), Zähne, Wimpern und
// Tränen fehlen ab 5 m, und ab 15 m steht wieder die einfache Figur da (mit 2 m Spielraum, damit nichts hin- und herspringt).
const NAH = 13, FERN = 15, FEIN = 5, KLEIN = /zaehne|wimpern|traenen|augen_huelle/;
let crew: Platzhalter[] = [];
/** neue Figur zu einer Figur des Personals (alt: ihre Gruppe im Raum) */
export function kasinoCrewDazu(tab: string, alt: THREE.Group) {
  const m = LEUTE[tab], raum = alt.parent; if (!m || !raum) return;
  const halter = new THREE.Group(); halter.position.copy(alt.position); raum.add(halter);
  const fig = new FremdFigur(); fig.onDress = root => root.traverse((o: any) => { if (o.isMesh) o.castShadow = false; });
  crew.push({ alt, halter, fig, t: tracht(m), nah: false });
}
export function kasinoCrewUpdate(dt: number, x: number, z: number) {
  for (const c of crew) {
    const p = c.alt.position, d = Math.hypot(p.x - x, p.z - z); if (d < NAH) c.nah = true; else if (d > FERN) c.nah = false;
    c.halter.visible = c.alt.visible && c.nah;
    if (!c.halter.visible) { for (const k of c.alt.children) k.visible = true; continue; }
    c.halter.rotation.y = c.alt.rotation.y;
    const m = c.fig.model; if (m) for (const k of m.children) if (KLEIN.test(((k as THREE.Mesh).material as THREE.Material)?.name || '')) k.visible = d < FEIN;
    if (c.fig.drive(c.halter, c.alt.children[0], dt, { x: p.x, y: p.y, z: p.z, yaw: c.alt.rotation.y - Math.PI, vx: 0, vz: 0, tracht: c.t })) for (const k of c.alt.children) k.visible = false;
  }
}
export function kasinoCrewWeg() { for (const c of crew) { c.fig.dispose(); c.halter.removeFromParent(); } crew = []; }
