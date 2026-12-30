// Waffenwerkbank: Steckplätze, Teile, Lacke und die Kennung einer selbst zusammengestellten Waffe, siehe docs/werkbank.md
// Die KA-68 steht hier, die übrigen 19 Modelle in werkbankWaffen.ts.
// Eine umgebaute Waffe beschreibt sich selbst: Gegenstand „waffe_ka68~<Code>“, Modell „ka68~<Code>“. Der Code nennt Teile und Lack, deshalb
// laufen Spielstand, Rucksack, Spind und die Anzeige bei Mitspielern ohne eigenen Weg. Er wird beim ersten Lesen in die Waffentabelle eingetragen.
import { GRIFFE } from './griffe';
import { HW, HW_FARBEN, HW_GEAR, HW_MODELLE, HW_NEU, type HwWaffe } from './handwaffen';
import type { GearDef } from './gear';
import { WB_WEITERE, WERK_WEITERE } from './werkbankWaffen';

export type WbPlatzId = 'lauf' | 'muendung' | 'visier' | 'magazin' | 'unten' | 'seite' | 'schaft';
export const WB_PLAETZE: { id: WbPlatzId; n: string }[] = [
  { id: 'lauf', n: 'Lauf' }, { id: 'muendung', n: 'Mündung' }, { id: 'visier', n: 'Visier' }, { id: 'magazin', n: 'Magazin' },
  { id: 'unten', n: 'Unterlauf' }, { id: 'seite', n: 'Licht/Laser' }, { id: 'schaft', n: 'Schaft' },
];
/** Lackzonen in der Reihenfolge des Codes */
export const WB_ZONEN = ['Gehäuse', 'Vorderschaft', 'Schaft', 'Magazin', 'Aufsätze'];

/** Wirkung eines Teils: Faktoren auf den Wert der Waffe, tempo in Prozentpunkten, mag und werfer/licht fest */
export interface WbWirkung { schaden?: number; hueft?: number; ziel?: number; rueck?: number; zeit?: number; laden?: number; laerm?: number; tempo?: number; mag?: number }
export interface WbTeil {
  id: string;                    // Gegenstand im Teilelager: 'wt_' + id
  n: string; desc: string; val: number; rar: 0 | 1 | 2 | 3; w: WbWirkung;
  netz?: string;                 // Name des Wechselteils oder Aufsatzes in der Modelldatei
  x0?: number; xm?: number; ring?: string; hand?: number[];                    // Lauf: Vorderkante des Handschutzes, Mündung (cm), Ring ohne Aufsatz, linke Hand ohne Vordergriff
  lang?: number;                 // Mündungsaufsatz: so weit verlängert er den Lauf (m)
  sicht?: { visier: number; auge: number; okular?: number[]; scheibe?: number };                 // Visier: Höhe der Visierlinie, Ort des Auges, Linse (m)
  bei?: number; griff?: number[]; zahl?: string;                               // Unterlauf: Lage (cm), linke Hand; Kennbuchstabe des berechneten Griffs
  // Waffen aus werkbankWaffen.ts
  bei3?: number[]; quer?: boolean;             // Lage am Modell (cm); quer: an der linken Seite statt unten
  griffe?: string; mx?: number;                // Griff aus GRIFFE; Lauf: Mündung ohne Aufsatz im Rahmen des Waffenknochens (m)
}
export interface WbWaffe {
  modell: string; basis: string; dazu: string;                  // dazu: Datei mit weiteren Schäften
  teile: Record<WbPlatzId, WbTeil[]>;
  std: Record<WbPlatzId, number>;                               // Werkszustand, −1 = leer
  griffe: Record<string, string>;                               // „Lauf.Unterlauf“ → Eintrag in GRIFFE (data/griffe.ts), mit + eigener Griff neben Laser oder Licht
  neu?: { ux: number; mx?: number; optik?: [number, number]; ring?: string; kimme?: string; offen?: { teil: string; bei: number[] }[]; fest?: string; eine?: boolean; eng?: [string, string] };      // Angaben für wbBauNeu (werkbankWaffen.ts); ohne: KA-68
}
const K = 'k_', A = 'ka68_';
export const WB: Record<string, WbWaffe> = {
  ka68: {
    modell: 'KA68', basis: 'ka68', dazu: 'lazy/Kolbrueck_KA68S',
    teile: {
      lauf: [
        { id: A + 'front', n: 'Standardlauf 14,5″', desc: 'Ausgewogen, mit geschlossenem Handschutz.', val: 320, rar: 0, w: {}, netz: 'front', x0: -33.5, xm: -40.5, ring: 'ring_front', hand: [0.275, 0.072, 0.024] },
        { id: A + 'front_kurz', n: 'Kurzlauf 10″', desc: 'Schnell im Anschlag, streut auf Entfernung.', val: 420, rar: 1, w: { schaden: 0.94, hueft: 0.85, ziel: 1.18, rueck: 1.1, zeit: 0.84, tempo: 3 }, netz: 'front_kurz', x0: -22.8, xm: -28, ring: 'ring_front_kurz', hand: [0.25, 0.072, 0.024] },
        { id: A + 'front_lang', n: 'Präzisionslauf 20″', desc: 'Mehr Wucht und ein enger Trefferkreis, dafür träge.', val: 560, rar: 2, w: { schaden: 1.12, hueft: 1.2, ziel: 0.72, rueck: 0.92, zeit: 1.16, tempo: -2 }, netz: 'front_lang', x0: -42.5, xm: -57, ring: 'ring_front_lang', hand: [0.28, 0.072, 0.024] },
      ],
      muendung: [
        { id: K + 'feuerdaempfer', n: 'Feuerdämpfer', desc: 'Verteilt das Mündungsfeuer. Leicht ruhiger beim Zielen.', val: 140, rar: 0, w: { ziel: 0.92, laerm: 0.9 }, netz: 'feuerdaempfer', lang: 0.0435 },
        { id: K + 'kompensator', n: 'Kompensator', desc: 'Drückt den Lauf nach unten.', val: 240, rar: 1, w: { rueck: 0.76, hueft: 1.06 }, netz: 'kompensator', lang: 0.0345 },
        { id: K + 'muendungsbremse', n: 'Mündungsbremse', desc: 'Schluckt am meisten Rückstoß, ist aber weit zu hören.', val: 280, rar: 1, w: { rueck: 0.62, laerm: 1.3 }, netz: 'muendungsbremse', lang: 0.0565 },
        { id: K + 'schalldaempfer', n: 'Schalldämpfer', desc: 'Gegner hören dich erst aus der Nähe.', val: 620, rar: 2, w: { laerm: 0.35, schaden: 0.94, rueck: 0.92, zeit: 1.08 }, netz: 'schalldaempfer', lang: 0.1635 },
        { id: K + 'brecherkrone', n: 'Brecherkrone', desc: 'Gezackte Krone für den Nahkampf. Hält den Lauf aus der Hüfte ruhig.', val: 260, rar: 1, w: { hueft: 0.86, schaden: 1.04, ziel: 1.08 }, netz: 'brecherkrone', lang: 0.036 },
      ],
      visier: [
        { id: K + 'visier_offen', n: 'Klappvisier', desc: 'Kimme und Korn. Fällt nie aus.', val: 80, rar: 0, w: {}, netz: '', sicht: { visier: 0.1735, auge: -0.126 } },
        { id: K + 'reflex', n: 'Reflexvisier', desc: 'Kleiner Leuchtpunkt, freie Sicht.', val: 260, rar: 0, w: { zeit: 0.92, ziel: 0.95 }, netz: 'reflex', sicht: { visier: 0.1544, auge: -0.0454 } },
        { id: K + 'holo', n: 'Holovisier', desc: 'Großes Fenster mit Kreis und Punkt.', val: 380, rar: 1, w: { zeit: 0.96, ziel: 0.9 }, netz: 'holo', sicht: { visier: 0.1653, auge: -0.0609 } },
        { id: K + 'prisma', n: 'Prismenvisier 2,5×', desc: 'Kurze Optik für mittlere Entfernung.', val: 520, rar: 1, w: { zeit: 1.08, ziel: 0.86 }, netz: 'prisma', sicht: { visier: 0.161, auge: 0, okular: [0.007, 0.0128, 0.0128, 1] } },
        { id: K + 'zf', n: 'Zielfernrohr 4×', desc: 'Holt weit entfernte Ziele heran.', val: 780, rar: 2, w: { zeit: 1.25, ziel: 0.78 }, netz: 'zf', sicht: { visier: 0.1675, auge: 0, okular: [-0.075, 0.0172, 0.0172, 1] } },
        { id: K + 'waerme', n: 'Wärmebildvisier 3×', desc: 'Zeigt Körperwärme im Dunkeln.', val: 1450, rar: 3, w: { zeit: 1.3, ziel: 0.82 }, netz: 'waerme', sicht: { visier: 0.1625, auge: 0, okular: [-0.003, 0.015, 0.012, 0] } },
      ],
      magazin: [
        { id: A + 'magazin', n: 'Magazin 30', desc: 'Das Standardmagazin.', val: 60, rar: 0, w: { mag: 30 }, netz: 'magazin' },
        { id: A + 'magazin_kurz', n: 'Kurzmagazin 20', desc: 'Leicht und schnell gewechselt.', val: 60, rar: 0, w: { mag: 20, laden: 0.78, zeit: 0.94, tempo: 1 }, netz: 'magazin_kurz' },
        { id: A + 'magazin_lang', n: 'Langmagazin 40', desc: 'Zehn Schuss mehr, etwas sperriger.', val: 180, rar: 1, w: { mag: 40, laden: 1.12, zeit: 1.05 }, netz: 'magazin_lang' },
        { id: A + 'trommel', n: 'Trommel 75', desc: 'Für lange Feuerstöße. Schwer und langsam zu wechseln.', val: 540, rar: 2, w: { mag: 75, laden: 1.55, zeit: 1.2, rueck: 0.92, tempo: -3 }, netz: 'trommel' },
      ],
      unten: [
        { id: K + 'griff_senkrecht', n: 'Senkrechter Griff', desc: 'Die Faust hält dagegen: weniger Rückstoß.', val: 180, rar: 0, w: { rueck: 0.8 }, netz: 'griff_senkrecht', bei: -25.1, griff: [0.316, 0.022, 0.017, 1], zahl: 's' },
        { id: K + 'griff_winkel', n: 'Winkelgriff', desc: 'Bringt die Waffe schneller ins Ziel.', val: 200, rar: 1, w: { zeit: 0.87, rueck: 0.93 }, netz: 'griff_winkel', bei: -22.1, griff: [0.2985, 0.026, 0.022], zahl: 'w' },
        { id: K + 'zweibein', n: 'Zweibein', desc: 'Schwer vorn, dadurch sehr ruhig. Passt nicht an den Kurzlauf.', val: 260, rar: 1, w: { ziel: 0.82, rueck: 0.78, zeit: 1.14, tempo: -1 }, netz: 'zweibein', bei: -35.6, griff: [0.28, 0.072, 0.024], zahl: 'z' },
        { id: K + 'granatwerfer', n: 'Granatwerfer 40 mm', desc: 'Eine Granate unter dem Lauf. Mit [N] umschalten. Passt nicht an den Kurzlauf.', val: 1650, rar: 3, w: { zeit: 1.15, rueck: 0.92, tempo: -3 }, netz: 'granatwerfer', bei: -22.1, griff: [0.335, 0.002, 0.031], zahl: 'g' },
      ],
      seite: [
        { id: K + 'laser', n: 'Ziellaser', desc: 'Engere Streuung aus der Hüfte.', val: 320, rar: 1, w: { hueft: 0.7 }, netz: 'laser' },
        { id: K + 'licht', n: 'Waffenlicht', desc: 'Verstärkt dein Licht in Stollen und Wracks.', val: 160, rar: 0, w: { zeit: 1.02 }, netz: 'licht' },
      ],
      schaft: [
        { id: A + 'schaft', n: 'Standardschaft', desc: 'Verstellbar, mit Wangenauflage.', val: 140, rar: 0, w: {}, netz: 'schaft' },
        { id: A + 'schaft_leicht', n: 'Rahmenschaft KS-L', desc: 'Offener Rahmen: leicht und schnell, schluckt wenig.', val: 260, rar: 1, w: { zeit: 0.86, rueck: 1.18, tempo: 2 }, netz: 'schaft_leicht' },
        { id: A + 'schaft_praez', n: 'Präzisionsschaft KS-P', desc: 'Wange und Kappe auf Maß gestellt. Ruhig, aber schwer.', val: 480, rar: 2, w: { rueck: 0.8, ziel: 0.84, zeit: 1.14, tempo: -1 }, netz: 'schaft_praez' },
      ],
    },
    std: { lauf: 0, muendung: -1, visier: 0, magazin: 0, unten: -1, seite: -1, schaft: 0 },
    griffe: { '0.0+': 'ka68#dl', '0.-1': 'ka68', '2.-1': 'ka68', '1.-1': 'ka68#k', '0.0': 'ka68_d', '2.0': 'ka68_d', '1.0': 'ka68#ks', '0.1': 'ka68#w', '2.1': 'ka68#w', '1.1': 'ka68_k', '2.2': 'ka68_p', '0.2': 'ka68_p', '0.3': 'ka68_g', '2.3': 'ka68_g' },
  },
};
Object.assign(WB, WB_WEITERE);
/** Nur die KA-68 hat Farbmasken und lässt sich frei lackieren, die übrigen wechseln den Werkslack */
export const wbLackierbar = (waffe: string) => !WB[waffe].neu;
/** Kurzlauf: Handschutz 12 cm. Dort sitzen die Griffe weiter hinten. */
const KURZ_BEI: Record<string, [number, number[]]> = { griff_senkrecht: [-19.75, [0.2625, 0.022, 0.017, 1]], griff_winkel: [-16.75, [0.245, 0.026, 0.022]] };

// ---------- Lack ----------
export const WB_FARBEN: [string, string][] = [
  ['Graphit', '#24262a'], ['Schwarz', '#101113'], ['Schiefer', '#3d434a'], ['Stahlgrau', '#6b7178'], ['Silber', '#a9adb2'], ['Weiß', '#dcdcd6'],
  ['Sand', '#b89b6c'], ['Khaki', '#8a7a52'], ['Erdbraun', '#5a4430'], ['Oliv', '#4c5232'], ['Waldgrün', '#2c4230'], ['Moos', '#6f7a3d'],
  ['Signalrot', '#b3201c'], ['Weinrot', '#5e1420'], ['Orange', '#d2601a'], ['Bernstein', '#d99a22'], ['Gelb', '#d8bd2a'], ['Giftgrün', '#69b12c'],
  ['Türkis', '#1f9a8c'], ['Eisblau', '#7fb4cc'], ['Kobalt', '#1f4fa8'], ['Marine', '#1a2c4e'], ['Violett', '#5a3796'], ['Magenta', '#a82a78'],
  ['Rosa', '#d08aa4'], ['Kupfer', '#a4603a'], ['Messing', '#a98a45'], ['Gold', '#c79a32'],
];
export const WB_ARTEN = ['Matt', 'Seidenmatt', 'Glanz', 'Metallic', 'Eloxiert'];
export const WB_MUSTER = ['Einfarbig', 'Flecken', 'Digital', 'Splitter', 'Tiger', 'Waben', 'Karbon', 'Verlauf', 'Wechselglanz', 'Streifen'];
/** eine Lackzone: Farbe 1 (Hauptflächen), Farbe 2 (Zweitflächen, Kunststoff, Muster); −1 = Werkslack */
export interface WbLack { f1: number; f2: number; art: number; muster: number }
export interface WbStand { waffe: string; teile: Record<WbPlatzId, number>; farbe: number; abnutzung: number; lack: WbLack[] }
export const lackFrei = (l: WbLack) => l.f1 < 0 && l.f2 < 0;
export const ABNUTZUNG = 3;      // Werkszustand; 0 neuwertig bis 9 abgekämpft

const Z = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', zu = (n: number) => (n < 0 ? '-' : Z[n]), ab = (c: string | undefined) => (c === '-' || c === undefined ? -1 : Z.indexOf(c));
const P7 = WB_PLAETZE.map(p => p.id);
export const werkStand = (waffe: string): WbStand => ({ waffe, teile: { ...WB[waffe].std }, farbe: 0, abnutzung: ABNUTZUNG, lack: WB_ZONEN.map(() => ({ f1: -1, f2: -1, art: 1, muster: 0 })) });
export const kopie = (s: WbStand): WbStand => ({ ...s, teile: { ...s.teile }, lack: s.lack.map(l => ({ ...l })) });
export const codeVon = (s: WbStand) => P7.map(p => zu(s.teile[p])).join('') + zu(s.farbe) + zu(s.abnutzung) + s.lack.map(l => (lackFrei(l) ? '---' : zu(l.f1) + zu(l.f2) + zu(l.art * 10 + l.muster))).join('');
/** Passt das Teil zu den übrigen? Rückgabe: Grund oder '' */
export function wbPasst(s: WbStand, platz: WbPlatzId, i: number): string {
  if (i < 0) return '';
  const W = WB[s.waffe];
  if (W.neu) {
    const E = W.neu.eng;
    if (E && (platz === 'magazin' || platz === 'unten')) {
      const m = W.teile.magazin[platz === 'magazin' ? i : s.teile.magazin], u = W.teile.unten[platz === 'unten' ? i : s.teile.unten];
      if (m?.netz === E[0] && u?.netz === E[1]) return `Erst ${(platz === 'unten' ? m : u).n} abbauen: Zusammen bleibt für die Hand kein Platz.`;
    }
    if (!W.neu.eine || (platz !== 'unten' && platz !== 'seite')) return '';
    const p = platz === 'unten' ? 'seite' : 'unten', j = s.teile[p];
    return j >= 0 ? `Erst ${W.teile[p][j].n} abbauen: Unter dem Lauf ist nur eine Schiene.` : '';
  }
  const lauf = platz === 'lauf' ? i : s.teile.lauf, unten = platz === 'unten' ? i : s.teile.unten;
  return unten >= 0 && !(`${lauf}.${unten}` in W.griffe) ? `${W.teile.unten[unten].n} braucht einen längeren Handschutz.` : '';
}
/** Code lesen und prüfen; null, wenn er nicht stimmt */
export function standVon(vm: string): WbStand | null {
  const i = vm.indexOf('~'); if (i < 1) return null;
  const waffe = vm.slice(0, i), c = vm.slice(i + 1), W = Object.prototype.hasOwnProperty.call(WB, waffe) ? WB[waffe] : null;
  if (!W || c.length !== 24) return null;
  const s = werkStand(waffe);
  for (let k = 0; k < 7; k++) { const p = P7[k], n = ab(c[k]); if (c[k] !== '-' && (n < 0 || n >= W.teile[p].length)) return null; if (n < 0 && W.std[p] >= 0) return null; s.teile[p] = n; }
  s.farbe = ab(c[7]); s.abnutzung = ab(c[8]);
  if (s.farbe < 0 || s.farbe >= HW_FARBEN[HW_MODELLE[W.modell].satz].length || s.abnutzung < 0 || s.abnutzung > 9 || (W.neu && s.abnutzung !== ABNUTZUNG) || wbPasst(s, W.neu ? 'unten' : 'lauf', W.neu ? s.teile.unten : s.teile.lauf)) return null;
  for (let k = 0; k < WB_ZONEN.length; k++) {
    const t = c.slice(9 + k * 3, 12 + k * 3); if (t === '---') continue;
    if (W.neu) return null;
    const f1 = ab(t[0]), f2 = ab(t[1]), am = ab(t[2]);
    if ((t[0] !== '-' && (f1 < 0 || f1 >= WB_FARBEN.length)) || (t[1] !== '-' && (f2 < 0 || f2 >= WB_FARBEN.length)) || am < 0 || am >= WB_ARTEN.length * 10) return null;
    s.lack[k] = { f1, f2, art: Math.floor(am / 10), muster: am % 10 };
  }
  return s;
}
/** Werksausführungen als Stand: Umbauen beginnt bei ihnen */
const WERK: Record<string, [string, Partial<Record<WbPlatzId, number>>, number]> = {
  ka68: ['ka68', {}, 0],
  ka68_k: ['ka68', { lauf: 1, muendung: 0, visier: 2, magazin: 1, unten: 1 }, 2],
  ka68_p: ['ka68', { lauf: 2, muendung: 2, visier: 4, magazin: 1, unten: 2 }, 1],
  ka68_g: ['ka68', { muendung: 1, visier: 3, magazin: 2, unten: 3, seite: 0 }, 3],
  ka68_d: ['ka68', { muendung: 2, visier: 5, magazin: 3, unten: 0 }, 0],
};
for (const k in WERK_WEITERE) {
  const [w, netze] = WERK_WEITERE[k], t: Partial<Record<WbPlatzId, number>> = {};
  for (const n of netze.split(' ')) for (const p of P7) { const i = n ? WB[w].teile[p].findIndex(x => x.netz === n) : -1; if (i >= 0) t[p] = i; }
  WERK[k] = [w, t, HW_FARBEN[HW_MODELLE[WB[w].modell].satz].indexOf(HW[k].farbe)];
}
const werkCode: Record<string, string> = {};
export function standDer(vm: string): WbStand | null {
  const w = WERK[vm]; if (!w) return standVon(vm);
  const s = werkStand(w[0]); Object.assign(s.teile, w[1]); s.farbe = w[2]; return s;
}
for (const k in WERK) werkCode[WERK[k][0] + '~' + codeVon(standDer(k)!)] = k;
/** Modellkennung zu einem Stand; gleicht er einer Werksausführung, dann deren Kennung */
export function vmVon(s: WbStand): string { const c = s.waffe + '~' + codeVon(s); return werkCode[c] || c; }
/** lässt sich dieser Gegenstand an der Werkbank umbauen? */
export const wbStandItem = (id: string | undefined): WbStand | null => (id?.startsWith('waffe_') ? standDer(id.slice(6)) : null);

// ---------- Werte ----------
export interface WbWerte { schaden: number; hueft: number; ziel: number; rueck: number; zeit: number; mag: number; laden: number; laerm: number; tempo: number }
/** Grundwerte der Waffe: Streuung in Grad (nach jeder Seite), Zielzeit und Nachladen in s, Lärm in m */
const GRUND: Record<string, WbWerte> = {};
const grad = 180 / Math.PI;
for (const k in WB) { const w = HW[k], g = (HW_GEAR as unknown as Record<string, GearDef>)['waffe_' + k]; GRUND[k] = { schaden: g.st!.schaden!, hueft: w.schuss.spread * grad, ziel: w.schuss.spread * 0.65 * grad, rueck: 1, zeit: 0.22, mag: w.mag, laden: w.laden, laerm: 70, tempo: 0 }; }
export function wbWerte(s: WbStand): WbWerte {
  const v = { ...GRUND[s.waffe] };
  for (const p of P7) {
    const w = WB[s.waffe].teile[p][s.teile[p]]?.w; if (!w) continue;
    for (const k of ['schaden', 'hueft', 'ziel', 'rueck', 'zeit', 'laden', 'laerm'] as const) if (w[k]) v[k] *= w[k]!;
    v.tempo += w.tempo || 0; if (w.mag) v.mag = w.mag;
  }
  v.schaden = Math.round(v.schaden * 10) / 10; v.laden = Math.round(v.laden * 100) / 100;
  return v;
}
/** Teile eines Stands als Kennungen im Teilelager */
export const teilVon = (waffe: string, p: WbPlatzId, i: number): WbTeil | null => WB[waffe].teile[p][i] ?? null;
export function wbWert(s: WbStand): number {
  const W = WB[s.waffe]; let v = (HW_GEAR as unknown as Record<string, GearDef>)['waffe_' + s.waffe].val;
  for (const p of P7) v += (W.teile[p][s.teile[p]]?.val || 0) - (W.teile[p][W.std[p]]?.val || 0);
  return v;
}

// ---------- Eintrag in die Waffentabelle ----------
/** Bauanleitung der Waffe für game/handwaffen.ts aus einem Stand */
export function wbBau(s: WbStand): HwWaffe {
  if (WB[s.waffe].neu) return wbBauNeu(s);
  const W = WB[s.waffe], B = HW[W.basis], v = wbWerte(s), t = (p: WbPlatzId) => W.teile[p][s.teile[p]] as WbTeil | undefined;
  const lauf = t('lauf')!, md = t('muendung'), vis = t('visier')!, mag = t('magazin')!, un = t('unten'), se = t('seite'), sch = t('schaft')!, kurz = s.teile.lauf === 1 && un ? KURZ_BEI[un.netz!] : null;
  const alle = [...W.teile.lauf.flatMap(x => [x.netz!, x.ring!]), ...W.teile.magazin.map(x => x.netz!), 'schaft'], da = [lauf.netz, md ? '' : lauf.ring, mag.netz, sch.netz], auf: HwWaffe['aufsaetze'] = [];
  if (md) auf.push({ teil: md.netz!, bei: [lauf.xm!, 0, 0] });
  if (vis.netz) auf.push({ teil: vis.netz, bei: [-0.5, 3, 0] }); else auf.push({ teil: 'visier_h', bei: [10.2, 3, 0] }, { teil: 'visier_v', bei: [lauf.x0! + 2.2, 3, 0] });
  const uBei = kurz ? kurz[0] : un ? (un.netz === 'zweibein' && s.teile.lauf === 0 ? lauf.x0! + 6.9 : un.bei!) : 0;
  if (un) auf.push({ teil: un.netz!, bei: [uBei, -3.35, 0] });
  if (se) auf.push({ teil: se.netz!, bei: [lauf.x0! + 3.2, -0.1, 2.95], seite: 1 });
  const g = GRUND[s.waffe];
  return {
    modell: W.modell, name: B.name, halt: B.halt, farbe: HW_FARBEN[HW_MODELLE[W.modell].satz][s.farbe], ohne: alle.filter(x => !da.includes(x)), aufsaetze: auf,
    dazu: sch.netz === 'schaft' ? undefined : { datei: W.dazu, teil: sch.netz! },
    muendung: [Math.round((0.0855 - lauf.xm! / 100 + (md?.lang || 0)) * 1e4) / 1e4, 0, B.muendung[2]], visier: vis.sicht!.visier, okular: vis.sicht!.okular, auge: vis.sicht!.auge,
    griff: kurz ? kurz[1] : un ? un.griff! : lauf.hand!, griffe: (se && W.griffe[`${s.teile.lauf}.${s.teile.unten}+`]) || W.griffe[`${s.teile.lauf}.${s.teile.unten}`],
    schuss: { ...B.schuss, spread: v.hueft / grad }, mag: v.mag, laden: v.laden, ads: B.ads, dreiecke: 0,
    wert: { ziel: v.ziel / (v.hueft * 0.65), rueck: v.rueck, zeit: v.zeit, laerm: v.laerm / g.laerm, licht: se?.netz === 'licht' ? 1.7 : 1, werfer: un?.netz === 'granatwerfer', leise: md?.netz === 'schalldaempfer' },
    lack: s.lack.some(l => !lackFrei(l)) || s.abnutzung !== ABNUTZUNG ? { zonen: s.lack, abnutzung: s.abnutzung } : undefined,
  };
}
const wertVon = (s: WbStand, v: WbWerte, netze: (string | undefined)[]): HwWaffe['wert'] => ({
  ziel: v.ziel / (v.hueft * 0.65), rueck: v.rueck, zeit: v.zeit, laerm: v.laerm / GRUND[s.waffe].laerm,
  licht: netze.some(n => n === 'licht' || n === 'laterne') ? 1.7 : 1, werfer: netze.some(n => n === 'granatwerfer' || n === 'werfer'), leise: netze.some(n => n === 'schalldaempfer' || n === 'daempfer'),
});
/** Name des eigenen Griffs einer Kombination, die es ab Werk nicht gibt: nur Teile, an die die Hände stoßen können (docs/haende.md) */
export const wbGriffName = (s: WbStand): string => { const W = WB[s.waffe]; return s.waffe + '#' + (['lauf', 'unten', 'seite', 'magazin'] as const).filter(p => s.teile[p] >= 0 && (p === 'unten' || p === 'seite' || s.teile[p] !== W.std[p])).map(p => W.teile[p][s.teile[p]].netz).join('_'); };
/** Bauanleitung der Waffen aus werkbankWaffen.ts: Was kein Teil bestimmt, kommt von der Grundwaffe */
function wbBauNeu(s: WbStand): HwWaffe {
  const W = WB[s.waffe], N = W.neu!, B = HW[W.basis], v = wbWerte(s), t = (p: WbPlatzId) => W.teile[p][s.teile[p]] as WbTeil | undefined;
  const lauf = t('lauf'), md = t('muendung'), vis = t('visier'), un = t('unten'), se = t('seite'), hand = [un, se, lauf].find(x => x?.griff), haltung = [un, se, lauf, t('magazin')].find(x => x?.griffe), kombi = [wbGriffName(s), wbGriffName({ ...s, teile: { ...s.teile, magazin: -1 } })].find(k => k in GRIFFE);
  const ohne: string[] = [], auf: HwWaffe['aufsaetze'] = [];
  for (const p of ['lauf', 'magazin', 'schaft'] as const) W.teile[p].forEach((x, i) => { if (i !== s.teile[p]) ohne.push(x.netz!); });
  if (md && N.ring) ohne.push(N.ring); if (vis && N.kimme) ohne.push(N.kimme);
  const xm = lauf?.xm ?? N.mx!; if (md) auf.push({ teil: md.netz!, bei: [xm, 0, 0] });
  if (vis) { if (vis.netz === 'visier_offen') auf.push(...N.offen!); else auf.push({ teil: vis.netz!, bei: vis.bei3! }); }
  if (un) auf.push({ teil: un.netz!, bei: un.bei3! });
  if (se) auf.push(se.quer ? { teil: se.netz!, bei: se.bei3!, seite: 1 } : { teil: se.netz!, bei: se.bei3! });
  const sicht = vis?.sicht;
  return {
    modell: W.modell, name: B.name, halt: B.halt, farbe: HW_FARBEN[HW_MODELLE[W.modell].satz][s.farbe], ohne, aufsaetze: auf,
    muendung: [md?.lang ? Math.round((N.ux - xm / 100 + md.lang) * 1e4) / 1e4 : lauf?.mx ?? B.muendung[0], 0, B.muendung[2]],
    visier: sicht?.visier ?? B.visier, auge: sicht?.auge ?? B.auge, ...(sicht?.okular ? { okular: sicht.okular } : {}), ...(sicht?.scheibe ? { scheibe: sicht.scheibe } : {}), ...(B.loch && !vis ? { loch: B.loch } : {}),
    griff: hand?.griff ?? B.griff, griffe: kombi || haltung?.griffe || W.basis, schuss: { ...B.schuss, spread: v.hueft / grad }, mag: v.mag, laden: v.laden, ads: B.ads, dreiecke: 0,
    wert: wertVon(s, v, [md?.netz, un?.netz, se?.netz]),
  };
}
/** eigene Namen (Spielstand, game/werkbankLager.ts) */
export const WB_NAME = { von: (_vm: string): string => '' };
const eigen: Record<string, GearDef> = {}; let zahl = 0;
/** Kennung prüfen und eintragen; danach kennen sie alle Tabellen der Waffen. Grenze gegen unsinnig viele Kennungen aus dem Netz. */
export function wbKennt(vm: string): boolean {
  if (HW[vm]) return true;
  const s = standVon(vm); if (!s || zahl > 3000) return false;
  zahl++; const w = wbBau(s); HW[vm] = w; for (const f of HW_NEU) f(vm, w);
  return true;
}
/** Beschreibung einer umgebauten Waffe (data/gear.ts gearDef) */
export function wbGear(id: string): GearDef | undefined {
  if (eigen[id]) return eigen[id];
  const vm = id.slice(6); if (!id.startsWith('waffe_') || !wbKennt(vm)) return undefined;
  const s = standVon(vm)!, B = (HW_GEAR as unknown as Record<string, GearDef>)['waffe_' + s.waffe], v = wbWerte(s);
  const teile = P7.filter(p => s.teile[p] !== WB[s.waffe].std[p]).map(p => teilVon(s.waffe, p, s.teile[p])?.n || `ohne ${p}`), hoch = Math.max(B.rar, ...P7.map(p => teilVon(s.waffe, p, s.teile[p])?.rar ?? 0)) as 0 | 1 | 2 | 3;
  return (eigen[id] = {
    get n() { return WB_NAME.von(vm) || `${B.n} Eigenbau`; }, kind: 'waffe', rar: hoch, val: wbWert(s),
    desc: teile.length ? `An der Werkbank umgebaut: ${teile.join(', ')}.` : 'An der Werkbank lackiert.', st: { schaden: v.schaden, ...(v.tempo ? { tempo: v.tempo } : {}) }, variante: true, img: 'aus_' + vm,
  });
}
// Werksausführungen: dieselben Werte wie ihre Teile, damit ein Umbau nichts verschiebt
for (const k in WERK) {
  const s = standDer(k)!, w = wbBau(s), h = HW[k], g = (HW_GEAR as unknown as Record<string, GearDef>)['waffe_' + k], v = wbWerte(s);
  h.schuss = w.schuss; h.mag = w.mag; h.laden = w.laden; h.wert = w.wert; g.st = { schaden: v.schaden, ...(v.tempo ? { tempo: v.tempo } : {}) };
}
// Magazine sind Verbrauch (data/munition.ts): Preis nach Wucht und Schusszahl statt des hohen Teilepreises, stapelbar im Rucksack
/** Preis eines vollen Magazins; rar: Seltenheit */
export function magPreis(waffe: string, schuss: number, rar: number): number {
  const g = (HW_GEAR as unknown as Record<string, GearDef>)['waffe_' + waffe], v = (8 + 0.025 * g.st!.schaden! * HW[waffe].schuss.n * schuss + 0.005 * g.val) * [1, 1.2, 1.4, 1.6][rar] * (schuss <= 2 ? 0.5 : 1);
  return Math.max(5, Math.round(v / 5) * 5);
}
/** wie viele auf einem Platz im Rucksack liegen */
export const magStapel = (schuss: number) => (schuss <= 2 ? 20 : schuss >= 90 ? 3 : schuss >= 50 ? 5 : 10);
for (const k in WB) for (const t of WB[k].teile.magazin) t.val = magPreis(k, t.w.mag!, t.rar);
// Teile als Gegenstände: Sie kommen nicht in den Rucksack, sondern ins Teilelager (P.wteile). Ausnahme: Magazine
export const WT_GEAR: Record<string, GearDef> = {};
/** Steckplatz und Waffen eines Teils (für Laden und Bilder): platz, dazu je Waffe die Nummer in ihrer Liste */
export const WT_INFO: Record<string, { platz: WbPlatzId; waffen: Record<string, number> }> = {};
for (const k in WB) for (const p of WB_PLAETZE) WB[k].teile[p.id].forEach((t, i) => {
  const id = 'wt_' + t.id, eigenes = t.id.startsWith(k + '_');
  WT_GEAR[id] ||= { n: eigenes ? `${t.n} · ${HW[k].name}` : t.n, kind: p.id === 'magazin' ? 'magazin' : 'waffenteil', rar: t.rar, val: t.val, desc: p.id === 'magazin' ? t.desc : `${p.n}: ${t.desc}`, stack: p.id === 'magazin' ? magStapel(t.w.mag!) : 99, shop: 0, img: 'wt_' + t.id };
  (WT_INFO[id] ||= { platz: p.id, waffen: {} }).waffen[k] = i;
});
/** Wirkung eines Teils in Worten: „Magazin 30“, „Rückstoß −20 %“ */
export function teilWirkung(id: string): string[] {
  const I = WT_INFO[id]; if (!I) return []; const k = Object.keys(I.waffen)[0], w = WB[k].teile[I.platz][I.waffen[k]].w, l: string[] = [];
  const pz = (n: string, v?: number) => { if (v && Math.abs(v - 1) > 0.004) l.push(`${n} ${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)} %`); };
  if (w.mag) l.push(`Magazin ${w.mag} Schuss`);
  pz('Schaden', w.schaden); pz('Streuung beim Zielen', w.ziel); pz('Streuung aus der Hüfte', w.hueft); pz('Rückstoß', w.rueck); pz('Zielzeit', w.zeit); pz('Nachladezeit', w.laden); pz('Lärm', w.laerm);
  if (w.tempo) l.push(`Lauftempo ${w.tempo > 0 ? '+' : '−'}${Math.abs(w.tempo)} %`);
  return l;
}
