// Bedienstellen der „Feierabend“ im Innenraum (docs/kasino.md): was am Schalter, am Automaten und an den Tischen in der Eingabezeile steht und
// welches Terminal sich öffnet. Die Orte selbst kommen aus dem Deck (deck_feierabend.json: personal und stellen, Kennungen ka_…).
import { hinsetzen, spiele } from './kasinoSitz';
export const spielOrte = { oeffnen: (_tab: string, _sub?: string) => {} };      // setzt ui/dock.ts
const ORTE: Record<string, [string, string, string?]> = {      // Kennung → Text, Terminal, Tisch
  ka_kasse: ['Markenkasse', 'ka_kasse'], ka_preise: ['Preisschalter', 'ka_preise'], ka_auto: ['Automat „Schichtglocke“ spielen', 'ka_auto'],
  ka_t1: ['Platz nehmen · Siebzehn und Vier', 'ka_tisch', 't1'], ka_t2: ['Platz nehmen · Siebzehn und Vier', 'ka_tisch', 't2'], ka_t3: ['Platz nehmen · Siebzehn und Vier', 'ka_tisch', 't3'],
  ka_r1: ['An den Roulettetisch', 'ka_roul', 'r1'], ka_a3: ['An den Tisch A3 · Spiel „1024“', 'ka_blatt', 'a3'],
};
/** Text der Eingabezeile, leer für alle anderen Orte */
export const spielLabel = (tab: string, name: string) => { const o = ORTE[tab]; return !o ? '' : name && !o[2] ? `${name} ansprechen · ${o[0]}` : o[0]; };
/** Terminal öffnen; false für alle anderen Orte */
export function spielAct(tab: string, _name: string) { const o = ORTE[tab]; if (!o) return false; if (o[2] && spiele[o[2]]) { hinsetzen(o[2]); return true; } spielOrte.oeffnen(o[1], o[2]); return true; }
