import { P, G } from './state';
import { serviceFactor } from './reputation';
import { addItem, gearStock, invCount, invHooks, takeItem } from './inventory';
import { kaufSperre, munUmbau } from './munition';
import { HW } from '../data/handwaffen';
import { SECTOR } from '../data/galaxy';
import { gearDef } from '../data/gear';
import { WB_NAME, WB_PLAETZE, teilVon, vmVon, wbKennt, wbPasst, wbStandItem, type WbPlatzId, type WbStand } from '../data/werkbank';

// =====================================================================================
// Teilelager der Waffenwerkbank (docs/werkbank.md): P.wteile zählt die losen Teile, P.wnamen kennt die eigenen Namen.
// Magazine sind Munition und liegen im Rucksack (munition.ts): Ein Umbau nimmt ein volles heraus, das alte kommt mit seinem Rest zurück.
// Ein Umbau nimmt die neuen Teile aus dem Lager und legt die alten hinein. Er kostet nichts, nur fehlende Teile werden gekauft.
// =====================================================================================
const istMagazin = (id: string) => gearDef(id)?.kind === 'magazin';
export const teilZahl = (id: string) => (istMagazin(id) ? invCount(id) : P.wteile?.[id] || 0);
export function teilDazu(id: string, n = 1) {
  if (istMagazin(id)) { if (n > 0) addItem(id, n); else takeItem(id, -n); return; }
  const t = (P.wteile ||= {}); t[id] = Math.min(99, (t[id] || 0) + n); if (t[id] <= 0) delete t[id]; }
export const teilPreis = (id: string) => Math.round((gearDef(id)?.val || 0) * serviceFactor());
export const teilErloes = (id: string) => Math.round((gearDef(id)?.val || 0) * 0.45);
/** Rang, der hier zum Kauf fehlt (null: frei). Wie bei fertigen Waffen: seltene Teile ab „Bekannt“, Spitzenteile ab „Vertraut“. Eigene und gefundene Teile brauchen keinen Rang. */
export const teilSperre = (id: string) => kaufSperre(id);
/** führt der Ausrüster dieser Station die Waffe? Die KA-68 gibt es an jeder Werkbank. */
export const waffeHier = (id: string) => id === 'waffe_ka68' || gearStock(G.dockedAt?.id || '', SECTOR[P.sector]?.danger ?? 1).includes(id);
WB_NAME.von = vm => P.wnamen?.[vm] || '';

/** Waffe im Besitz, die an die Werkbank passt: ort −1 = in der Hand, sonst Platz im Rucksack */
export interface WbWahl { ort: number; id: string }
export function wbWaffen(): WbWahl[] {
  const l: WbWahl[] = []; if (wbStandItem(P.gear?.waffe)) l.push({ ort: -1, id: P.gear.waffe! });
  P.inv.forEach((it, i) => { if (wbStandItem(it.id)) l.push({ ort: i, id: it.id }); });
  return l;
}
/** was ein Umbau von alt nach neu braucht (positiv) und zurückgibt (negativ): Kennung → Zahl */
export function wbBedarf(alt: WbStand, neu: WbStand): Record<string, number> {
  const b: Record<string, number> = {};
  for (const { id: p } of WB_PLAETZE) {
    if (alt.teile[p] === neu.teile[p]) continue;
    const a = teilVon(alt.waffe, p, alt.teile[p]), n = teilVon(neu.waffe, p, neu.teile[p]);
    if (n) b['wt_' + n.id] = (b['wt_' + n.id] || 0) + 1; if (a) b['wt_' + a.id] = (b['wt_' + a.id] || 0) - 1;
  }
  return b;
}
/** fehlende Teile und ihr Preis */
export function wbFehlt(alt: WbStand, neu: WbStand) {
  const l: { id: string; n: number; cr: number }[] = []; let cr = 0;
  for (const [id, n] of Object.entries(wbBedarf(alt, neu))) { const f = n - teilZahl(id); if (f > 0) { const p = f * teilPreis(id); l.push({ id, n: f, cr: p }); cr += p; } }
  return { l, cr };
}
/** Umbau ausführen; kaufen: fehlende Teile dabei bezahlen. Rückgabe: Fehlermeldung oder '' */
export function wbUmbauen(w: WbWahl, neu: WbStand, name: string, kaufen: boolean): string {
  const id = w.ort < 0 ? P.gear.waffe : P.inv[w.ort]?.id, alt = wbStandItem(id);
  if (!alt || id !== w.id || alt.waffe !== neu.waffe) return 'Die Waffe liegt nicht mehr auf der Werkbank.';
  for (const p of ['lauf', 'unten', 'seite', 'magazin'] as WbPlatzId[]) { const g = wbPasst(neu, p, neu.teile[p]); if (g) return g; }
  const f = wbFehlt(alt, neu);
  if (f.l.length) {
    if (!kaufen) return 'Es fehlen Teile.';
    if (f.l.some(t => teilSperre(t.id))) return 'Dafür reicht dein Ruf hier noch nicht.';
    if (P.credits < f.cr) return 'Zu wenig Credits.';
    P.credits -= f.cr; for (const t of f.l) if (!istMagazin(t.id)) teilDazu(t.id, t.n);      // ein gekauftes Magazin geht gleich in die Waffe, auch bei vollem Rucksack
  }
  const vm = vmVon(neu); if (!wbKennt(vm)) return 'Diese Zusammenstellung geht nicht.';
  const gekauft = new Set(f.l.map(t => t.id));
  for (const [t, n] of Object.entries(wbBedarf(alt, neu))) if (!istMagazin(t)) teilDazu(t, -n); else if (n > 0 && !gekauft.has(t)) takeItem(t, n);
  const N = (P.wnamen ||= {}), alteVm = id!.slice(6), nm = name.replace(/[<>&"]/g, '').trim().slice(0, 24);
  const neuId = 'waffe_' + vm;
  munUmbau(id!, neuId, HW[alteVm]?.mag ?? 0);
  if (w.ort < 0) P.gear.waffe = neuId; else P.inv[w.ort] = { id: neuId, n: 1 };
  if (nm && vm.includes('~')) N[vm] = nm; else delete N[vm];
  if (alteVm !== vm && !besitzt('waffe_' + alteVm)) delete N[alteVm];
  invHooks.changed();
  return '';
}
const besitzt = (id: string) => P.gear?.waffe === id || P.inv.some(i => i.id === id) || P.locker.some(i => i.id === id);
export function teilVerkaufen(id: string): number {
  if (teilZahl(id) < 1) return 0;
  const cr = teilErloes(id); teilDazu(id, -1); P.credits += cr; P.earned += cr; invHooks.changed(); return cr;
}
