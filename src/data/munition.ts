// Munition der Handwaffen (docs/munition.md): welches Magazin zu welcher Waffe gehört, dazu die Munition der Modelle ohne wechselbares Magazin.
// Ein Magazin ist ein Gegenstand im Rucksack (Art 'magazin', stapelbar). Jedes Nachladen verbraucht eines. Für Modelle mit Steckplatz „Magazin“
// ist es dasselbe Teil wie an der Werkbank (wt_ka68_magazin …), sonst ein eigener Eintrag (mun_…).
import type { GearDef } from './gear';
import { HW } from './handwaffen';
import { WB, standDer, magPreis, magStapel } from './werkbank';

/** 40-mm-Granate für den Granatwerfer unter dem Lauf */
export const MUN_40 = 'mun_40mm';
const LOSE: Record<string, [string, string, number]> = {
  kg86: ['Gurtkasten 100', 'Kasten mit einem Gurt aus 100 Patronen.', 1],
  hr58: ['Schnelllader 6', 'Sechs Patronen in einer Hülse, alle auf einmal in die Trommel.', 0],
  hu38: ['Patronenriegel 8', 'Acht Patronen für das Röhrenmagazin.', 0],
  hf16: ['Patronenpaar Kaliber 16', 'Zwei Schrotpatronen, eine für jeden Lauf.', 0],
  hl90: ['Patrone 9 × 76', 'Eine einzelne, sehr große Patrone. Mehr passt nicht in den Lauf.', 1],
  hg75: ['Tellermagazin 40', 'Flacher Teller mit 40 Patronen, wird oben aufgesetzt.', 1],
};
export const MUN_GEAR: Record<string, GearDef> = {
  [MUN_40]: { n: '40-mm-Granate', kind: 'magazin', rar: 1, val: 90, desc: 'Für den Granatwerfer unter dem Lauf. Mit [N] umschalten.', stack: 6, shop: 0, img: MUN_40 },
};
/** Munition → passende Grundwaffen und Schuss je Stück */
export const MUN_INFO: Record<string, { waffen: string[]; schuss: number }> = { [MUN_40]: { waffen: Object.keys(WB).filter(k => WB[k].teile.unten.some(t => t.netz === 'granatwerfer' || t.netz === 'werfer')), schuss: 1 } };
for (const k in LOSE) {
  const [n, desc, rar] = LOSE[k], id = 'mun_' + k, schuss = HW[k].mag;
  MUN_GEAR[id] = { n: `${n} · ${HW[k].name}`, kind: 'magazin', rar: rar as 0 | 1, val: magPreis(k, schuss, rar), desc, stack: magStapel(schuss), shop: 0, img: id };
  MUN_INFO[id] = { waffen: [k], schuss };
}
for (const k in WB) for (const t of WB[k].teile.magazin) (MUN_INFO['wt_' + t.id] ||= { waffen: [], schuss: t.w.mag! }).waffen.push(k);

const bekannt: Record<string, string> = {};
/** Munition zur Modellkennung (ka68, ka68_d, ka68~…); '' = braucht keine (Schneidbrenner, Splitterwerfer) */
export function muniVon(vm: string): string {
  if (vm in bekannt) return bekannt[vm];
  const w = HW[vm]; if (!w) return '';
  const s = standDer(vm), k = s?.waffe ?? vm.split('_')[0], T = WB[k]?.teile.magazin;
  const t = !T?.length ? null : s ? T[s.teile.magazin] : T.find(x => x.w.mag === w.mag) || T[WB[k].std.magazin];      // Einzelstücke (hm32_l …) stehen nicht auf der Werkbank: Magazin nach der Schusszahl
  return (bekannt[vm] = t ? 'wt_' + t.id : LOSE[k] ? 'mun_' + k : '');
}
/** Munition einer Waffe im Rucksack oder in der Hand („waffe_…“) */
export const muniFuer = (id: string | undefined) => (id?.startsWith('waffe_') ? muniVon(id.slice(6)) : '');
