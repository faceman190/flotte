import { P } from './state';
import { SECTOR } from '../data/galaxy';
import { radio } from '../ui/radio';
import { snd, sfx } from '../core/audio';

// =====================================================================================
// Ruf bei den Fraktionen der Crew
//  - Flottenrat: regiert den Menschenraum von der Bastion aus (Stationen im Menschenraum)
//  - Grenzwacht: hält das Grenzgebiet gegen die Ferrox (Stationen im Grenzgebiet)
//  - Bergbaugilde: Schürfer und Planetenbasen
// Ruf steigt mit Aufträgen, Ferrox-Abschüssen und Erzverkauf und sinkt mit abgebrochenen Aufträgen.
// Jeder Rang bringt Vorteile; ab „Vertraut“ vergibt die Fraktion an ihren Stationen einen Vertrauensauftrag.
// =====================================================================================
export type RepId = 'rat' | 'wacht' | 'gilde';
export const REP_IDS: RepId[] = ['rat', 'wacht', 'gilde'];
export const REP: Record<RepId, { n: string; c: string; desc: string; how: string[]; perk: (l: number) => string[] }> = {
  rat: {
    n: 'Flottenrat', c: '#7cc4ff',
    desc: 'Regiert den Menschenraum von der Bastion aus und hält die Versorgung der Flotte am Laufen.',
    how: ['Lieferaufträge an Stationen im Menschenraum', 'Ferrox im Menschenraum abschießen'],
    perk: l => [`Service (Reparatur, Munition, Raketen, Ladungen) −${4 * l} %`, `Neue Schiffe −${2 * l} %`, `Aufträge im Menschenraum +${5 * l} % Lohn`],
  },
  wacht: {
    n: 'Grenzwacht', c: '#f2d36b',
    desc: 'Die Freiwilligen an der Grenze. Sie zahlen für jeden Ferrox, der nicht durchkommt.',
    how: ['Ferrox im Grenz- und Ferrox-Gebiet abschießen', 'Lieferaufträge an Stationen im Grenzgebiet', 'Ferrox-Schrott verkaufen'],
    perk: l => [`Kopfgeld +${10 * l} %`, `Aufträge im Grenzgebiet +${5 * l} % Lohn`],
  },
  gilde: {
    n: 'Bergbaugilde', c: '#ffb347',
    desc: 'Die Schürfer der Crew. Ihr gehören die Planetenbasen, und sie kennt jeden, der Erz liefert.',
    how: ['Erz und Barren an Stationen verkaufen', 'In der Raffinerie veredeln', 'Lieferaufträge an Planetenbasen'],
    perk: l => [`Verkaufspreise für Erz und Barren +${(1.5 * l).toFixed(1).replace('.', ',')} %`, `Raffineriegebühr −${10 * l} %`, `Aufträge an Planetenbasen +${5 * l} % Lohn`],
  },
};
// Ränge: Schwelle (Rufpunkte) und Name; unter 0 „Misstrauisch“
export const RANKS = [
  { at: 0, n: 'Neutral' }, { at: 50, n: 'Bekannt' }, { at: 150, n: 'Geschätzt' },
  { at: 400, n: 'Vertraut' }, { at: 900, n: 'Angesehen' }, { at: 2000, n: 'Ehrenmitglied' },
];
export const TRUST_LV = 3;   // ab hier gibt es Vertrauensaufträge

export const repOf = (id: RepId) => (P.rep && P.rep[id]) || 0;
export function level(id: RepId) {
  const v = repOf(id);
  if (v < 0) return -1;
  let l = 0;
  for (let i = 0; i < RANKS.length; i++) if (v >= RANKS[i].at) l = i;
  return l;
}
export const rankName = (id: RepId) => (level(id) < 0 ? 'Misstrauisch' : RANKS[level(id)].n);
// Fortschritt zum nächsten Rang (0–1) und Punkte bis dahin
export function nextRank(id: RepId) {
  const l = level(id), v = repOf(id);
  if (l < 0) return { n: RANKS[0].n, at: 0, need: -v, frac: 0 };
  const nx = RANKS[l + 1];
  if (!nx) return null;
  return { n: nx.n, at: nx.at, need: Math.ceil(nx.at - v), frac: (v - RANKS[l].at) / (nx.at - RANKS[l].at) };
}

// Wem gehört eine Station? Planetenbasen und Gildehütten (Eisenkrone) der Gilde, sonst nach Zone des Sektors
export function stationFaction(stationId: string, sectorId: string): RepId | null {
  if (stationId.endsWith('_base') || SECTOR[sectorId]?.stations.some(s => s.id === stationId && s.gilde)) return 'gilde';      // Planetenbasen und Gildehütten
  const f = SECTOR[sectorId]?.faction;
  return f === 'core' ? 'rat' : f === 'border' ? 'wacht' : null;
}
// Fraktion, die Ferrox-Abschüsse in einem Sektor belohnt
export const killFaction = (sectorId: string): RepId => (SECTOR[sectorId]?.faction === 'core' ? 'rat' : 'wacht');

export const repHooks = { changed: (_id: RepId, _d: number) => {} };
// Ruf ändern; Rangwechsel melden
export function addRep(id: RepId | null, d: number) {
  if (!id || !d) return;
  P.rep = P.rep || {};
  const before = level(id);
  P.rep[id] = Math.round(((P.rep[id] || 0) + d) * 100) / 100;
  const after = level(id);
  if (after > before) {
    const name = rankName(id), perks = after > 0 ? REP[id].perk(after) : [];
    radio('RUF', `${REP[id].n}: Du giltst jetzt als „${name}“.${after === TRUST_LV ? ' Ihre Stationen bieten dir ab sofort Vertrauensaufträge an.' : ''} ${perks[0] ? perks[0] + '.' : ''}`, REP[id].c);
    sfx('rank_up', 0.6, 1, () => snd(660, 0.15, 'triangle', 0.05, 500)); setTimeout(() => snd(990, 0.2, 'triangle', 0.05, 300), 150);
  } else if (after < before) {
    radio('RUF', `${REP[id].n}: Dein Ruf ist gesunken, du giltst nur noch als „${rankName(id)}“.`, '#ff6b5b');
  }
  repHooks.changed(id, d);
}

// ---------- Wirkungen ----------
const pos = (id: RepId) => Math.max(0, level(id));
// Entscheidung am Ende von Kapitel 4 (chapter4.ts): Wer den Leitkristall bekam, dankt es dauerhaft
const keyTo = (f: RepId) => !!P.story && (P.story as any).ch4 === 'done' && (P.story as any).c4?.choice === f;
export const serviceFactor = () => (level('rat') < 0 ? 1.15 : 1 - 0.04 * pos('rat')) * (keyTo('rat') ? 0.92 : 1);
export const shipFactor = () => 1 - 0.02 * pos('rat');
export const bountyFactor = () => 1 + 0.1 * pos('wacht') + (keyTo('wacht') ? 0.15 : 0);
export const sellFactor = () => 1 + 0.015 * pos('gilde') + (keyTo('gilde') ? 0.05 : 0);
export const refineFeeFactor = () => 1 - 0.1 * pos('gilde');
export function contractFactor(stationId: string, sectorId: string) {
  const f = stationFaction(stationId, sectorId);
  if (!f) return 1;
  return level(f) < 0 ? 0.85 : 1 + 0.05 * pos(f);
}
export function trustSlot(stationId: string, sectorId: string) { const f = stationFaction(stationId, sectorId); return !!f && level(f) >= TRUST_LV; }

// ---------- Freischaltungen (seit 2026-11-24): Ruf schaltet Schiffe in der Werft und seltene Ausrüstung frei ----------
// Wer ein Schiff schon besitzt, behält es. Ausrüstung: seltene (Rang 2) ab „Bekannt“, Spitzenstücke (Rang 3) ab „Vertraut“ bei der Fraktion,
// der die Station gehört (Stationen ohne Fraktion sperren nichts). Das Grundsortiment des Ausrüsters (immer) bleibt frei. Anzeige: Werft, Ausrüster (ui/dock.ts), Ruf im Flottenband (ui/band.ts).
export const SHIP_RANG: Record<string, [RepId, number]> = { wuerger: ['wacht', 1], kormoran: ['rat', 1], pfeil: ['rat', 2], wisent: ['gilde', 2] };
export const gearRang = (rar: number) => (rar >= 3 ? 3 : rar >= 2 ? 1 : 0);
const beimBei = (f: RepId) => (f === 'rat' ? 'beim Flottenrat' : `bei der ${REP[f].n}`);
export const rangText = (f: RepId, lv: number) => `ab „${RANKS[lv].n}“ ${beimBei(f)}`;
/** Sperre für ein Schiff in der Werft (null: frei) */
export function shipLock(cls: string, owned: boolean): string | null {
  const r = SHIP_RANG[cls]; if (!r || owned || level(r[0]) >= r[1]) return null;
  return rangText(r[0], r[1]);
}
/** Sperre für Ausrüstung an einer Station (null: frei). Das Grundsortiment (immer: Figurenpaket, Lyra-Waffen) ist nie gesperrt. */
export function gearLock(g: { rar: number; immer?: boolean } | undefined, stationId: string, sectorId: string): string | null {
  if (!g || g.immer) return null;
  const lv = gearRang(g.rar), f = stationFaction(stationId, sectorId);
  if (!lv || !f || level(f) >= lv) return null;
  return rangText(f, lv);
}
/** was die Fraktion je Rang freischaltet (Anzeige im Flottenband) */
export function unlocks(id: RepId): { lv: number; t: string }[] {
  const out: { lv: number; t: string }[] = [];
  for (const [cls, [f, lv]] of Object.entries(SHIP_RANG)) if (f === id) out.push({ lv, t: `Werft: ${cls === 'wuerger' ? 'Würger' : cls === 'kormoran' ? 'Kormoran' : cls === 'pfeil' ? 'Pfeil' : 'Wisent'}` });
  const wo = id === 'rat' ? 'im Menschenraum' : id === 'wacht' ? 'im Grenzgebiet' : 'an Planetenbasen und Gildehütten';
  out.push({ lv: 1, t: `Ausrüster ${wo}: seltene Ausrüstung und Waffenteile` }, { lv: 3, t: `Ausrüster ${wo}: Spitzenausrüstung und Spitzenteile` }, { lv: TRUST_LV, t: 'Vertrauensaufträge an ihren Stationen' });
  return out.sort((a, b) => a.lv - b.lv);
}
