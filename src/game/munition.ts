import { P, G } from './state';
import { gearDef } from '../data/gear';
import { MUN_40, MUN_INFO, muniFuer } from '../data/munition';
import { addItem, canAdd, invCount, takeItem, BASE_SLOTS, LOCKER_SLOTS, type InvItem } from './inventory';
import { gearLock } from './reputation';

// =====================================================================================
// Munitionsvorrat zu Fuß (docs/munition.md). Magazine liegen als Gegenstände im Rucksack, jedes Nachladen nimmt eines heraus.
//   P.geladen  Schuss in der Waffe, je Waffe (fehlt: voll) – Weglegen und wieder Anlegen füllt sie nicht auf
//   P.munRest  lose Schuss aus halbvoll gewechselten Magazinen, je Magazinart. Reicht es für ein ganzes Magazin, liegt wieder eines im
//              Rucksack; ist kein volles mehr da, lädt die Waffe den Rest.
// =====================================================================================
export { MUN_40 };
export const munRest = (id: string) => P.munRest?.[id] || 0;
/** Magazine im Rucksack */
export const munZahl = (id: string) => (id ? invCount(id) : 0);
/** Schuss, die nach dem Magazin in der Waffe noch übrig sind */
export const munSchuss = (id: string) => (id ? munZahl(id) * (MUN_INFO[id]?.schuss || 0) + munRest(id) : 0);
export const geladen = (waffe: string, max: number) => Math.max(0, Math.min(max, P.geladen?.[waffe] ?? max));
export function setGeladen(waffe: string, n: number) { if (waffe) (P.geladen ||= {})[waffe] = n; }
/** lose Schuss dazulegen; volle Magazine kommen in den Rucksack, solange dort Platz ist */
export function munDazu(id: string, n: number) {
  const R = (P.munRest ||= {}), voll = MUN_INFO[id]?.schuss || 0; if (!voll) return;
  let r = (R[id] || 0) + n;
  while (r >= voll && canAdd(id)) { addItem(id, 1); r -= voll; }
  if (r > 0) R[id] = r; else delete R[id];
}
/** Nachladen: rest = Schuss, die noch in der Waffe waren. Rückgabe: Schuss danach */
export function munLaden(id: string, rest: number, max: number): number {
  if (takeItem(id, 1)) { munDazu(id, rest); return max; }
  const da = rest + munRest(id), n = Math.min(max, da);
  if (P.munRest) delete P.munRest[id];
  if (da > n) munDazu(id, da - n);
  return n;
}
/** Umbau an der Werkbank: Die Schuss gehen mit; ein anderes Magazin ist voll und das alte kommt mit seinem Rest zurück */
export function munUmbau(alt: string, neu: string, altMax: number) {
  const a = muniFuer(alt), n = muniFuer(neu), g = geladen(alt, altMax);
  if (a === n) setGeladen(neu, g); else { if (a) munDazu(a, g); if (P.geladen) delete P.geladen[neu]; }
  if (P.geladen?.[alt + '#40'] !== undefined) setGeladen(neu + '#40', P.geladen[alt + '#40']);
}
const waffenVon = (p: { gear?: any; inv?: any[]; locker?: any[] }): string[] => [p.gear?.waffe, ...(p.inv || []).map(i => i?.id), ...(p.locker || []).map(i => i?.id)].filter(id => typeof id === 'string' && id.startsWith('waffe_'));
/** Rang, der zum Kauf fehlt (null: frei). Munition für eine eigene Waffe braucht nie einen Rang. */
export function kaufSperre(id: string, station = G.dockedAt?.id || '', sektor = P.sector): string | null {
  const d = gearDef(id);
  if (d?.kind === 'magazin' && (d.rar === 0 || id === MUN_40 || waffenVon(P).some(w => muniFuer(w) === id))) return null;
  return gearLock(d, station, sektor);
}
/** Fund unterwegs: mit Wahrscheinlichkeit k Magazine für die Waffe in der Hand (oder eine andere eigene). Rückgabe: Text oder '' */
export function muniFund(k: number): string {
  if (Math.random() > k) return '';
  const id = muniFuer(P.gear?.waffe) || waffenVon(P).map(muniFuer).find(Boolean) || ''; if (!id) return '';
  const s = MUN_INFO[id].schuss, n = s <= 2 ? 3 + Math.floor(Math.random() * 3) : s >= 50 ? 1 : 1 + Math.floor(Math.random() * 2);
  if (!canAdd(id, n) || !addItem(id, n)) return '';
  return `${n > 1 ? n + ' × ' : ''}${gearDef(id)!.n}`;
}

// ---------- Ältere Spielstände ----------
// Die neun alten Waffen ohne Hersteller sind seit 30.12.2026 aus dem Spiel: Jede wird gegen das nächstliegende Modell von Kolbrück oder Voltmark getauscht.
const TAUSCH: Record<string, string> = {
  waffe_pistole: 'waffe_kp29', waffe_sp12: 'waffe_kp29_t', waffe_smg: 'waffe_km24', waffe_karabiner: 'waffe_ka68', waffe_kg30: 'waffe_ka68_d',
  waffe_flinte: 'waffe_kf12', waffe_tf8: 'waffe_kf12_t', waffe_impuls: 'waffe_va60_p', waffe_gw40: 'waffe_ka68_g',
};
const ALT_N: Record<string, string> = {
  waffe_pistole: 'P-7', waffe_sp12: 'SP-12', waffe_smg: 'SM-4', waffe_karabiner: 'AR-39', waffe_kg30: 'KG-30', waffe_flinte: 'Enterflinte', waffe_tf8: 'TF-8', waffe_impuls: 'Impulsgewehr', waffe_gw40: 'GW-40',
};
const GW_ERSTATTUNG = 1480;      // die GW-40 war teurer als die KA-68 G
/** vor sanitizeInv (das wirft Unbekanntes weg): alte Waffen tauschen, Anfangsvorrat an Munition geben. start: der Stand kannte noch keine Munition. Rückgabe: Hinweis für den Funk */
export function waffenUmzug(p: any, start: boolean): string {
  const weg: string[] = []; let cr = 0, gw = 0;
  const neu = (id: any) => { const n = TAUSCH[id]; if (!n) return id; weg.push(`${ALT_N[id]} → ${gearDef(n)!.n.replace(/^.* (?=[A-Z]{2}-)/, '')}`); if (id === 'waffe_gw40') { cr += GW_ERSTATTUNG; gw += 6; } return n; };
  if (p.gear?.waffe) p.gear.waffe = neu(p.gear.waffe);
  for (const l of [p.inv, p.locker]) if (Array.isArray(l)) for (const it of l) if (it?.id) it.id = neu(it.id);
  if (cr) { p.credits += cr; p.earned = (p.earned || 0) + cr; }
  if (!start && !gw) return weg.length ? umzugText(weg, cr, false) : '';
  const inv: InvItem[] = (p.inv = Array.isArray(p.inv) ? p.inv : []), spind: InvItem[] = (p.locker = Array.isArray(p.locker) ? p.locker : []), plaetze = BASE_SLOTS + (gearDef(p.gear?.rucksack || '')?.st?.plaetze || 0);
  const legen = (id: string, n: number) => {
    const max = gearDef(id)!.stack || 1;
    for (const [l, cap] of [[inv, plaetze], [spind, LOCKER_SLOTS]] as [InvItem[], number][]) {
      for (const it of l) if (it.id === id && it.n < max && n > 0) { const m = Math.min(n, max - it.n); it.n += m; n -= m; }
      while (n > 0 && l.length < cap) { const m = Math.min(n, max); l.push({ id, n: m }); n -= m; }
    }
  };
  if (start) {
    const da = new Set<string>(), hand = muniFuer(p.gear?.waffe);
    for (const w of waffenVon(p)) { const id = muniFuer(w); if (!id || da.has(id)) continue; da.add(id); const s = MUN_INFO[id].schuss; legen(id, (id === hand ? 6 : 3) * (s <= 2 ? 3 : 1)); }
    for (const [id, n] of Object.entries(p.wteile || {})) if (gearDef(id)?.kind === 'magazin') { legen(id, Math.min(20, 2 * (n as number))); delete p.wteile[id]; }      // Magazine lagen bisher als Teile im Teilelager
  }
  if (gw) legen(MUN_40, gw);
  return umzugText(weg, cr, start);
}
function umzugText(weg: string[], cr: number, start: boolean): string {
  return [weg.length ? `Zeugmeister der Bastion: Die alten Waffen sind ausgemustert. Getauscht: ${weg.join(', ')}.` : '', cr ? `Erstattet: ${cr.toLocaleString('de-DE')} Cr.` : '',
    start ? 'Ab jetzt zählt jedes Magazin: Ein Vorrat liegt im Rucksack, Nachschub hat jeder Ausrüster.' : ''].filter(Boolean).join(' ');
}
/** nach sanitizeInv: nur Bekanntes behalten */
export function munOrdnen(p: any) {
  const da = new Set(waffenVon(p)), g: Record<string, number> = {}, r: Record<string, number> = {};
  for (const [k, n] of Object.entries(p.geladen || {})) if (da.has(k.split('#')[0]) && (n as number) >= 0) g[k] = Math.floor(n as number);
  for (const [k, n] of Object.entries(p.munRest || {})) if (MUN_INFO[k] && (n as number) > 0) r[k] = Math.min(9999, Math.floor(n as number));
  p.geladen = g; p.munRest = r;
}
