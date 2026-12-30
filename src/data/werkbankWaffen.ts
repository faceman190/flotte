// Teile der Waffen von Kolbrück (ohne KA-68), Voltmark und Holtbrand für Werkbank und Laden, siehe docs/werkbank.md
// Aufsätze gelten für alle Waffen einer Firma, auf die sie passen (k_ Kolbrück, v_ Voltmark, h_ Holtbrand); Magazine, Läufe und Schäfte tragen die
// Kennung ihrer Waffe. Listen nur hinten ergänzen, nie umsortieren: Die Nummer eines Teils steht im Code jeder umgebauten Waffe.
import type { WbPlatzId, WbTeil, WbWaffe, WbWirkung } from './werkbank';

/** Aufsatz einer Firma. visier: Höhe der Visierlinie über der Schiene, Abstand Schiene–Auge (Gewehr, Pistole), Linse (Hinterkante, halbe Breite und Höhe, rund), Glas (alles cm) */
interface Aufsatz { n: string; desc: string; val: number; rar: 0 | 1 | 2 | 3; w: WbWirkung; platz: WbPlatzId; lang?: number; visier?: { h: number; auge?: [number, number]; okular?: [number, number, number, number]; glas?: number } }
const A: Record<string, Record<string, Aufsatz>> = {
  k: {
    feuerdaempfer: { platz: 'muendung', n: 'Feuerdämpfer', desc: 'Verteilt das Mündungsfeuer. Leicht ruhiger beim Zielen.', val: 140, rar: 0, w: { ziel: 0.92, laerm: 0.9 }, lang: 6.3 },
    kompensator: { platz: 'muendung', n: 'Kompensator', desc: 'Drückt den Lauf nach unten.', val: 240, rar: 1, w: { rueck: 0.76, hueft: 1.06 }, lang: 5.4 },
    muendungsbremse: { platz: 'muendung', n: 'Mündungsbremse', desc: 'Schluckt am meisten Rückstoß, ist aber weit zu hören.', val: 280, rar: 1, w: { rueck: 0.62, laerm: 1.3 }, lang: 7.6 },
    schalldaempfer: { platz: 'muendung', n: 'Schalldämpfer', desc: 'Gegner hören dich erst aus der Nähe.', val: 620, rar: 2, w: { laerm: 0.35, schaden: 0.94, rueck: 0.92, zeit: 1.08 }, lang: 18.3 },
    brecherkrone: { platz: 'muendung', n: 'Brecherkrone', desc: 'Gezackte Krone für den Nahkampf. Hält den Lauf aus der Hüfte ruhig.', val: 260, rar: 1, w: { hueft: 0.86, schaden: 1.04, ziel: 1.08 }, lang: 5.4 },
    visier_offen: { platz: 'visier', n: 'Klappvisier', desc: 'Kimme und Korn. Fällt nie aus.', val: 80, rar: 0, w: {}, visier: { h: 4.35 } },
    reflex: { platz: 'visier', n: 'Reflexvisier', desc: 'Kleiner Leuchtpunkt, freie Sicht.', val: 260, rar: 0, w: { zeit: 0.92, ziel: 0.95 }, visier: { h: 2.24, auge: [11.64, 25.14] } },
    holo: { platz: 'visier', n: 'Holovisier', desc: 'Großes Fenster mit Kreis und Punkt.', val: 380, rar: 1, w: { zeit: 0.96, ziel: 0.9 }, visier: { h: 3.33, auge: [13.19, 26] } },
    prisma: { platz: 'visier', n: 'Prismenvisier 2,5×', desc: 'Kurze Optik für mittlere Entfernung.', val: 520, rar: 1, w: { zeit: 1.08, ziel: 0.86 }, visier: { h: 2.9, okular: [6.4, 1.28, 1.28, 1] } },
    zf: { platz: 'visier', n: 'Zielfernrohr 4×', desc: 'Holt weit entfernte Ziele heran.', val: 780, rar: 2, w: { zeit: 1.25, ziel: 0.78 }, visier: { h: 3.55, okular: [14.6, 1.72, 1.72, 1] } },
    waerme: { platz: 'visier', n: 'Wärmebildvisier 3×', desc: 'Zeigt Körperwärme im Dunkeln.', val: 1450, rar: 3, w: { zeit: 1.3, ziel: 0.82 }, visier: { h: 3.05, okular: [7.4, 1.5, 1.2, 0] } },
    griff_senkrecht: { platz: 'unten', n: 'Senkrechter Griff', desc: 'Die Faust hält dagegen: weniger Rückstoß.', val: 180, rar: 0, w: { rueck: 0.8 } },
    griff_winkel: { platz: 'unten', n: 'Winkelgriff', desc: 'Bringt die Waffe schneller ins Ziel.', val: 200, rar: 1, w: { zeit: 0.87, rueck: 0.93 } },
    zweibein: { platz: 'unten', n: 'Zweibein', desc: 'Schwer vorn, dadurch sehr ruhig.', val: 260, rar: 1, w: { ziel: 0.82, rueck: 0.78, zeit: 1.14, tempo: -1 } },
    laser: { platz: 'seite', n: 'Ziellaser', desc: 'Engere Streuung aus der Hüfte.', val: 320, rar: 1, w: { hueft: 0.7 } },
    licht: { platz: 'seite', n: 'Waffenlicht', desc: 'Verstärkt dein Licht in Stollen und Wracks.', val: 160, rar: 0, w: { zeit: 1.02 } },
  },
  v: {
    daempfer: { platz: 'muendung', n: 'Strahldämpfer', desc: 'Schluckt das Knistern der Entladung. Gegner hören dich erst aus der Nähe.', val: 680, rar: 2, w: { laerm: 0.35, schaden: 0.94, zeit: 1.08 }, lang: 15.2 },
    verstaerker: { platz: 'muendung', n: 'Verstärker', desc: 'Lädt den Strahl an der Mündung nach: mehr Schaden, mehr Rückstoß.', val: 460, rar: 1, w: { schaden: 1.08, rueck: 1.15, zeit: 1.05 }, lang: 10.9 },
    fokus: { platz: 'muendung', n: 'Fokuslinse', desc: 'Bündelt den Strahl für weite Schüsse.', val: 520, rar: 2, w: { ziel: 0.72, hueft: 1.1, zeit: 1.06 }, lang: 10 },
    streuer: { platz: 'muendung', n: 'Streukopf', desc: 'Kurzer Kopf für enge Gänge. Ruhig aus der Hüfte, ungenau auf Entfernung.', val: 300, rar: 1, w: { hueft: 0.78, ziel: 1.12, zeit: 0.94 }, lang: 6.9 },
    schockgabel: { platz: 'muendung', n: 'Schockgabel', desc: 'Zwei Pole, die den Strahl aufladen. Laut und kräftig.', val: 480, rar: 2, w: { schaden: 1.1, laerm: 1.3, ziel: 1.06 }, lang: 10.88 },
    reflex: { platz: 'visier', n: 'Kreuzvisier', desc: 'Leuchtkreuz auf rundem Glas, freie Sicht.', val: 290, rar: 0, w: { zeit: 0.92, ziel: 0.95 }, visier: { h: 2.75, auge: [11.29, 24.79] } },
    holo: { platz: 'visier', n: 'Winkelvisier', desc: 'Großes Fenster mit leuchtendem Winkel.', val: 400, rar: 1, w: { zeit: 0.96, ziel: 0.9 }, visier: { h: 3.61, auge: [9.45, 24] } },
    digital: { platz: 'visier', n: 'Digitalvisier 3×', desc: 'Kamera und Bildschirm, zeigt Entfernung und Ladung.', val: 640, rar: 1, w: { zeit: 1.1, ziel: 0.84 }, visier: { h: 2.9, okular: [5.6, 1.5, 1.2, 0] } },
    fern: { platz: 'visier', n: 'Fernvisier 8×', desc: 'Für Ziele, die andere nicht einmal sehen.', val: 980, rar: 2, w: { zeit: 1.32, ziel: 0.72 }, visier: { h: 3.7, okular: [14.9, 1.75, 1.75, 1] } },
    spektral: { platz: 'visier', n: 'Spektralvisier 6×', desc: 'Hebt Wärme und Ladung aus dem Bild heraus.', val: 1650, rar: 3, w: { zeit: 1.28, ziel: 0.76 }, visier: { h: 3.5, okular: [6.4, 1.5, 1.25, 0] } },
    griff_senkrecht: { platz: 'unten', n: 'Haltegriff', desc: 'Die Faust hält dagegen: weniger Rückstoß.', val: 200, rar: 0, w: { rueck: 0.8 } },
    griff_winkel: { platz: 'unten', n: 'Keilgriff', desc: 'Bringt die Waffe schneller ins Ziel.', val: 220, rar: 1, w: { zeit: 0.87, rueck: 0.93 } },
    zweibein: { platz: 'unten', n: 'Zweibein', desc: 'Schwer vorn, dadurch sehr ruhig.', val: 280, rar: 1, w: { ziel: 0.82, rueck: 0.78, zeit: 1.14, tempo: -1 } },
    werfer: { platz: 'unten', n: 'Granatwerfer VW-40', desc: 'Eine Sprengkapsel unter dem Lauf. Mit [N] umschalten.', val: 1750, rar: 3, w: { zeit: 1.15, rueck: 0.92, tempo: -3 } },
    laser: { platz: 'seite', n: 'Leitstrahl', desc: 'Engere Streuung aus der Hüfte.', val: 340, rar: 1, w: { hueft: 0.7 } },
    licht: { platz: 'seite', n: 'Handstrahler', desc: 'Verstärkt dein Licht in Stollen und Wracks.', val: 170, rar: 0, w: { zeit: 1.02 } },
  },
  h: {
    trichter: { platz: 'muendung', n: 'Trichter', desc: 'Weite Mündung aus Messing. Ruhig aus der Hüfte und weit zu hören.', val: 180, rar: 0, w: { hueft: 0.84, laerm: 1.2, ziel: 1.05 }, lang: 8.05 },
    schlitzbremse: { platz: 'muendung', n: 'Schlitzbremse', desc: 'Gefräste Schlitze lenken den Rückstoß zur Seite.', val: 260, rar: 1, w: { rueck: 0.68, laerm: 1.25 }, lang: 6.8 },
    daempfer: { platz: 'muendung', n: 'Lederdämpfer', desc: 'Mit Leder umwickeltes Rohr. Gegner hören dich erst aus der Nähe.', val: 540, rar: 2, w: { laerm: 0.4, schaden: 0.95, rueck: 0.92, zeit: 1.08 }, lang: 19.3 },
    zinkenkrone: { platz: 'muendung', n: 'Zinkenkrone', desc: 'Glühende Zinken halten den Lauf ruhig.', val: 320, rar: 1, w: { ziel: 0.9, rueck: 0.88 }, lang: 12.31 },
    bajonett: { platz: 'muendung', n: 'Bajonett', desc: 'Schwere Klinge vor der Mündung. Der Lauf steht aus der Hüfte ruhiger, das Zielen dauert länger.', val: 220, rar: 1, w: { hueft: 0.8, zeit: 1.08 }, lang: 0 },
    ringvisier: { platz: 'visier', n: 'Ringvisier', desc: 'Großer Messingring, schnell im Ziel.', val: 160, rar: 0, w: { zeit: 0.9 }, visier: { h: 3.6, auge: [19, 40] } },
    glimmvisier: { platz: 'visier', n: 'Glimmvisier', desc: 'Glas mit glimmendem Faden.', val: 300, rar: 1, w: { zeit: 0.94, ziel: 0.92 }, visier: { h: 3, auge: [15.5, 42.5], glas: 1.55 } },
    linsenvisier: { platz: 'visier', n: 'Linsenvisier 2×', desc: 'Geschliffene Linse im Klapprahmen.', val: 460, rar: 1, w: { zeit: 1.06, ziel: 0.88 }, visier: { h: 3.4, okular: [1.9, 1.31, 1.31, 1] } },
    fernrohr: { platz: 'visier', n: 'Messingfernrohr 6×', desc: 'Langes Rohr mit klarem Glas für weite Schüsse.', val: 820, rar: 2, w: { zeit: 1.28, ziel: 0.75 }, visier: { h: 3, okular: [14.4, 1.5, 1.5, 1] } },
    holzgriff: { platz: 'unten', n: 'Holzgriff', desc: 'Gedrechselter Griff: weniger Rückstoß.', val: 160, rar: 0, w: { rueck: 0.8 } },
    zweibein: { platz: 'unten', n: 'Schmiedezweibein', desc: 'Schwer vorn, dadurch sehr ruhig.', val: 260, rar: 1, w: { ziel: 0.82, rueck: 0.78, zeit: 1.14, tempo: -1 } },
    laterne: { platz: 'seite', n: 'Laterne', desc: 'Verstärkt dein Licht in Stollen und Wracks.', val: 150, rar: 0, w: { zeit: 1.02 } },
    laser: { platz: 'seite', n: 'Glutlaser', desc: 'Engere Streuung aus der Hüfte.', val: 320, rar: 1, w: { hueft: 0.7 } },
  },
};
const KIMME = 'Kimme und Korn';
/** eigenes Teil einer Waffe: Netz, Name, Beschreibung, Preis, Stufe, Wirkung, weitere Angaben */
type Eigen = [string, string, string, number, 0 | 1 | 2 | 3, WbWirkung, Partial<WbTeil>?];
interface Bau {
  basis: string; modell: string; firma: 'k' | 'v' | 'h';
  ux: number; hoehe: number;                                    // Nullpunkt der Modelldatei im Rahmen des Waffenknochens: x und Höhe der Laufachse (m)
  mx?: number;                                                  // Mündung (cm); mit mehreren Läufen steht sie am Lauf
  optik?: [number, number];                                     // Schiene: x, y (cm)
  muendung?: string[]; visier?: string[]; unten?: Record<string, { bei: number[]; griff?: number[]; griffe?: string }>; seite?: Record<string, { bei: number[]; griff?: number[]; griffe?: string; quer?: boolean }>;
  lauf?: Eigen[]; magazin?: Eigen[]; schaft?: Eigen[];
  std?: Partial<Record<WbPlatzId, number>>;
  ring?: string; kimme?: string;                                // Teile, die unter Mündungsaufsatz und Optik wegfallen
  offen?: { teil: string; bei: number[] }[];                    // Klappvisier aus zwei Teilen
  eng?: [string, string];                                       // Magazin und Unterlauf, die sich im Weg sind: Für die Hand bliebe kein Platz
  fest?: string;                                                // Name der eingebauten Visierung
  eine?: boolean;                                               // nur eine Schiene unter dem Lauf: Griff oder Licht/Laser
}
const kurz = (mag: number): WbWirkung => ({ mag, laden: 0.8, zeit: 0.94, tempo: 1 }), lang = (mag: number): WbWirkung => ({ mag, laden: 1.12, zeit: 1.05 }), trommel = (mag: number): WbWirkung => ({ mag, laden: 1.5, zeit: 1.18, rueck: 0.92, tempo: -3 });
const KURZLAUF: WbWirkung = { schaden: 0.93, hueft: 0.85, ziel: 1.25, rueck: 1.1, zeit: 0.84, tempo: 2 };

const BAU: Bau[] = [
  { basis: 'kp29', modell: 'KP29', firma: 'k', ux: -0.003, hoehe: 0.089, mx: -17.1, optik: [-1.3, 1.68], ring: 'muendungsschutz', fest: KIMME,
    muendung: ['kompensator', 'schalldaempfer', 'feuerdaempfer'], visier: ['reflex'], seite: { licht: { bei: [-12.3, -3.02, 0], griffe: 'kp29_t' }, laser: { bei: [-12.3, -3.02, 0], griffe: 'kp29_s' } },
    magazin: [['magazin', 'Magazin 15', 'Das Standardmagazin.', 35, 0, { mag: 15 }], ['magazin_lang', 'Langmagazin 24', 'Neun Schuss mehr, steht unten über.', 95, 1, lang(24)]] },
  { basis: 'km24', modell: 'KM24', firma: 'k', eng: ['trommel', 'griff_senkrecht'], ux: 0.017, hoehe: 0.097, mx: -24.9, optik: [-3.5, 2.62], ring: 'muendungsschutz', std: { visier: 0 }, offen: [{ teil: 'visier_v', bei: [-16.5, 2.62, 0] }, { teil: 'visier_h', bei: [3.5, 2.62, 0] }],
    muendung: ['schalldaempfer', 'kompensator', 'feuerdaempfer', 'muendungsbremse'], visier: ['visier_offen', 'reflex', 'holo', 'prisma'], unten: { griff_senkrecht: { bei: [-15.9, -4.05, 0], griff: [0.175, 0.012, 0.017, 1], griffe: 'km24_s' } },
    magazin: [['magazin', 'Magazin 30', 'Das Standardmagazin.', 50, 0, { mag: 30 }], ['magazin_kurz', 'Kurzmagazin 20', 'Leicht und schnell gewechselt.', 50, 0, kurz(20)], ['trommel', 'Trommel 60', 'Für lange Feuerstöße. Schwer und langsam zu wechseln.', 420, 2, trommel(60), { griffe: 'km24_m' }]] },
  { basis: 'kf12', modell: 'KF12', firma: 'k', ux: 0.098, hoehe: 0.106, mx: -40.2, optik: [1, 3.1], fest: KIMME,
    muendung: ['brecherkrone'], visier: ['reflex', 'holo', 'prisma'], seite: { licht: { bei: [-35.05, -4.75, 0], griffe: 'kf12_t' }, laser: { bei: [-35.05, -4.75, 0] } },
    magazin: [['magazin', 'Magazin 6', 'Das Standardmagazin.', 70, 0, { mag: 6 }], ['magazin_lang', 'Langmagazin 10', 'Vier Schuss mehr, etwas sperriger.', 210, 1, lang(10)], ['trommel', 'Trommel 20', 'Zwanzig Schuss Schrot am Stück. Schwer und langsam zu wechseln.', 620, 2, trommel(20)]] },
  { basis: 'ks86', modell: 'KS86', firma: 'k', ux: 0.118, hoehe: 0.102, optik: [-0.5, 3], std: { muendung: 0, visier: 0, unten: 0 },
    muendung: ['muendungsbremse', 'schalldaempfer', 'feuerdaempfer', 'kompensator'], visier: ['zf', 'waerme', 'prisma', 'holo'], unten: { zweibein: { bei: [-39, -3.5, 0] }, griff_winkel: { bei: [-29, -3.5, 0], griffe: 'ks86_k' } }, seite: { licht: { bei: [-42.7, -0.1, 2.95], quer: true }, laser: { bei: [-42.7, -0.1, 2.95], quer: true } },
    lauf: [['rohr', 'Standardlauf 26″', 'Voller Lauf für weite Schüsse.', 620, 1, {}, { xm: -75 }], ['rohr_kurz', 'Kurzlauf 20″', 'Handlicher, verliert auf Entfernung.', 540, 1, KURZLAUF, { xm: -58.5 }]],
    magazin: [['magazin', 'Magazin 5', 'Das Standardmagazin.', 120, 0, { mag: 5 }], ['magazin_lang', 'Langmagazin 10', 'Doppelt so viele Schuss, etwas sperriger.', 380, 1, lang(10)]] },
  { basis: 'kg86', modell: 'KG86', firma: 'k', ux: 0.112, hoehe: 0.118, mx: -58, optik: [-4, 4.6], ring: 'ring', fest: KIMME,
    muendung: ['muendungsbremse', 'feuerdaempfer', 'kompensator'], visier: ['holo', 'prisma', 'reflex'], unten: { griff_senkrecht: { bei: [-24, -5.3, 0], griff: [0.351, 0.02, 0.017, 1], griffe: 'kg86_l' } } },
  { basis: 'ke40', modell: 'KE40', firma: 'k', ux: 0.102, hoehe: 0.116, optik: [1, 4.4], std: { visier: 0 },
    visier: ['zf', 'waerme'], unten: { zweibein: { bei: [-49, -5, 0], griffe: 'ke40_w' } },
    magazin: [['magazin', 'Magazin 4', 'Das Standardmagazin.', 260, 0, { mag: 4 }], ['magazin_lang', 'Langmagazin 8', 'Doppelt so viele Geschosse, etwas sperriger.', 780, 2, lang(8)]] },
  { basis: 'vl15', modell: 'VL15', firma: 'v', ux: -0.005, hoehe: 0.093, mx: -14.6, optik: [-4.4, 2.32], ring: 'ring', fest: KIMME,
    muendung: ['daempfer', 'verstaerker', 'fokus'], visier: ['reflex'], seite: { laser: { bei: [-12.7, -3.32, 0], griffe: 'vl15_s' }, licht: { bei: [-13.1, -3.32, 0], griffe: 'vl15_x' } },
    magazin: [['magazin', 'Zelle 14', 'Die Standardzelle.', 45, 0, { mag: 14 }], ['magazin_lang', 'Langzelle 22', 'Acht Schuss mehr, steht unten über.', 120, 1, lang(22)]] },
  { basis: 'vm35', modell: 'VM35', firma: 'v', ux: 0.05, hoehe: 0.101, mx: -24.7, optik: [-5.6, 6.05], ring: 'ring', std: { visier: 0 }, eine: true,
    muendung: ['daempfer', 'streuer', 'schockgabel', 'verstaerker', 'fokus'], visier: ['reflex', 'holo', 'digital'], unten: { griff_senkrecht: { bei: [-18.5, -4.65, 0], griff: [0.233, 0.005, 0.018, 1], griffe: 'vm35_s' } },
    seite: { licht: { bei: [-18.5, -4.65, 0], griff: [0.23, 0.018, 0.02], griffe: 'vm35_m' }, laser: { bei: [-18.5, -4.65, 0], griff: [0.23, 0.021, 0.02], griffe: 'vm35_e' } },
    magazin: [['magazin', 'Zelle 36', 'Die Standardzelle.', 60, 0, { mag: 36 }], ['magazin_kurz', 'Kurzzelle 24', 'Leicht und schnell gewechselt.', 60, 0, kurz(24)], ['trommel', 'Ringspeicher 80', 'Für lange Feuerstöße. Schwer und langsam zu wechseln.', 480, 2, trommel(80)]] },
  { basis: 'va60', modell: 'VA60', firma: 'v', ux: -0.006, hoehe: 0.105, mx: -35.3, optik: [-4, 6.5], ring: 'ring', std: { visier: 0, unten: 0 },
    muendung: ['fokus', 'verstaerker', 'daempfer', 'streuer', 'schockgabel'], visier: ['holo', 'digital', 'reflex', 'fern'],
    unten: { griff_winkel: { bei: [-24, -4.85, 0] }, zweibein: { bei: [-27, -4.85, 0], griff: [0.225, 0.057, 0.022], griffe: 'va60_p' }, werfer: { bei: [-23.5, -4.85, 0], griff: [0.235, -0.007, 0.025], griffe: 'va60_g' }, griff_senkrecht: { bei: [-26, -4.85, 0], griff: [0.252, 0.007, 0.018, 1], griffe: 'va60_d' } },
    magazin: [['magazin', 'Zelle 32', 'Die Standardzelle.', 80, 0, { mag: 32 }], ['magazin_lang', 'Langzelle 48', 'Sechzehn Schuss mehr, etwas sperriger.', 240, 1, lang(48)], ['trommel', 'Ringspeicher 90', 'Für lange Feuerstöße. Schwer und langsam zu wechseln.', 640, 2, trommel(90)]] },
  { basis: 'vf90', modell: 'VF90', firma: 'v', ux: 0.092, hoehe: 0.11, optik: [-1.6, 5.1], fest: KIMME, visier: ['holo', 'digital', 'reflex'],
    magazin: [['magazin', 'Zelle 6', 'Die Standardzelle.', 90, 0, { mag: 6 }], ['magazin_lang', 'Langzelle 10', 'Vier Schuss mehr, etwas sperriger.', 270, 1, lang(10)]] },
  { basis: 'vs300', modell: 'VS300', firma: 'v', ux: 0.094, hoehe: 0.107, optik: [1, 4.5], std: { visier: 0, unten: 0 },
    muendung: ['daempfer', 'fokus', 'verstaerker'], visier: ['fern', 'spektral', 'digital'], unten: { zweibein: { bei: [-29.9, -5.3, 0] }, griff_winkel: { bei: [-26.9, -5.3, 0], griff: [0.285, 0.056, 0.021], griffe: 'vs300_s' } },
    lauf: [['rohr', 'Standardrohr', 'Volle Länge für den gebündelten Strahl.', 720, 1, {}, { xm: -73.4, mx: 0.839 }], ['rohr_kurz', 'Kurzrohr', 'Handlicher, verliert auf Entfernung.', 600, 1, KURZLAUF, { xm: -51.4, mx: 0.619 }]],
    magazin: [['magazin', 'Zelle 5', 'Die Standardzelle.', 140, 0, { mag: 5 }], ['magazin_lang', 'Langzelle 9', 'Vier Schuss mehr, etwas sperriger.', 420, 1, lang(9)]] },
  { basis: 'vg120', modell: 'VG120', firma: 'v', ux: 0.108, hoehe: 0.117, optik: [1, 5.75], fest: KIMME, visier: ['digital', 'holo', 'reflex'], unten: { griff_senkrecht: { bei: [-21.4, -5.6, 0], griff: [0.32, 0.012, 0.018, 1], griffe: 'vg120_l' } },
    magazin: [['magazin', 'Speicher 150', 'Der Standardspeicher.', 220, 0, { mag: 150 }], ['magazin_lang', 'Großspeicher 250', 'Hundert Schuss mehr, schwer zu schleppen.', 820, 2, { mag: 250, laden: 1.25, zeit: 1.12, tempo: -3 }]] },
  { basis: 'vb80', modell: 'VB80', firma: 'v', ux: 0.092, hoehe: 0.127, optik: [5.6, 5.95], fest: KIMME, visier: ['reflex', 'holo', 'digital'],
    magazin: [['magazin', 'Zelle 8', 'Die Standardzelle.', 280, 0, { mag: 8 }], ['magazin_lang', 'Langzelle 14', 'Sechs Schuss mehr, etwas sperriger.', 860, 2, lang(14)]] },
  { basis: 'hr58', modell: 'HR58', firma: 'h', ux: 0.053, hoehe: 0.1235, mx: -22.4, optik: [-13.2, 2.25], ring: 'ring', fest: KIMME, muendung: ['trichter', 'schlitzbremse', 'daempfer'], visier: ['glimmvisier', 'ringvisier'] },
  { basis: 'hm32', modell: 'HM32', firma: 'h', ux: 0.113, hoehe: 0.111, mx: -36.4, optik: [0, 2.88], ring: 'ring', fest: KIMME,
    muendung: ['schlitzbremse', 'trichter', 'daempfer', 'zinkenkrone'], visier: ['ringvisier', 'glimmvisier', 'linsenvisier'], unten: { holzgriff: { bei: [-24, -2.68, 0], griff: [0.353, 0.035, 0.016, 1], griffe: 'hm32_t' } },
    magazin: [['magazin', 'Stangenmagazin 24', 'Das Standardmagazin.', 50, 0, { mag: 24 }], ['trommel', 'Trommel 50', 'Für lange Feuerstöße. Schwer und langsam zu wechseln.', 390, 2, trommel(50)]] },
  { basis: 'hu38', modell: 'HU38', firma: 'h', ux: 0.103, hoehe: 0.105, mx: -57, optik: [-1.6, 2.72], ring: 'ring', fest: KIMME,
    muendung: ['bajonett', 'schlitzbremse', 'daempfer', 'zinkenkrone'], visier: ['fernrohr', 'ringvisier', 'glimmvisier', 'linsenvisier'],
    seite: { laterne: { bei: [-26, -4.55, 0], griff: [0.27, 0.066, 0.018], griffe: 'hu38_j' }, laser: { bei: [-26, -4.55, 0], griff: [0.27, 0.066, 0.018], griffe: 'hu38_j' } } },
  { basis: 'hf16', modell: 'HF16', firma: 'h', ux: 0.077, hoehe: 0.1095, fest: KIMME,
    lauf: [['laeufe', 'Lange Läufe', 'Volle Länge, enge Garbe.', 280, 0, {}, { mx: 0.7376 }], ['laeufe_kurz', 'Gekürzte Läufe', 'Abgesägt: breite Garbe, blitzschnell im Anschlag.', 240, 1, { schaden: 0.95, hueft: 1.15, ziel: 1.25, rueck: 1.15, zeit: 0.76, tempo: 3 }, { mx: 0.4126, griff: [0.25, 0.068, 0.031], griffe: 'hf16_k' }]],
    schaft: [['schaft', 'Nussholzschaft', 'Voller Schaft an der Schulter.', 180, 0, {}], ['griff_kurz', 'Kurzer Griff', 'Ohne Schulterstütze: leicht, aber bockig.', 140, 1, { zeit: 0.86, rueck: 1.22, tempo: 2 }]] },
  { basis: 'hl90', modell: 'HL90', firma: 'h', ux: 0.117, hoehe: 0.1035, mx: -100, optik: [-24, 2.55], ring: 'ring', fest: 'Lochkimme', std: { muendung: 0 },
    muendung: ['zinkenkrone', 'daempfer', 'schlitzbremse'], visier: ['fernrohr'], unten: { zweibein: { bei: [-35, -4.35, 0], griffe: 'hl90_s' } } },
  { basis: 'hg75', modell: 'HG75', firma: 'h', ux: 0.11, hoehe: 0.11, mx: -73, optik: [11, 4.42], ring: 'ring', kimme: 'kimme', fest: 'Lochkimme', muendung: ['schlitzbremse', 'zinkenkrone', 'daempfer'], visier: ['linsenvisier'] },
];

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
function waffe(b: Bau): WbWaffe {
  const pistole = b.basis === 'kp29' || b.basis === 'vl15' || b.basis === 'hr58';
  const fertig = (netz: string, dazu: Partial<WbTeil>): WbTeil => { const a = A[b.firma][netz]; return { id: `${b.firma}_${netz}`, n: a.n, desc: a.desc, val: a.val, rar: a.rar, w: a.w, netz, ...dazu }; };
  const eigen = (l: Eigen[] | undefined): WbTeil[] => (l || []).map(([netz, n, desc, val, rar, w, dazu]) => ({ id: `${b.basis}_${netz}`, n, desc, val, rar, w, netz, ...dazu }));
  const visier = (netz: string) => {
    const v = A[b.firma][netz].visier!, [x, y] = b.optik!, da = b.ux - x / 100;
    return fertig(netz, { bei3: [x, y, 0], sicht: { visier: r4(b.hoehe + (y + v.h) / 100), auge: v.okular ? 0 : netz === 'visier_offen' ? r4(b.ux - b.offen![1].bei[0] / 100 - 0.09) : r4(da - v.auge![pistole ? 1 : 0] / 100), ...(v.okular ? { okular: [r4(da - v.okular[0] / 100), v.okular[1] / 100, v.okular[2] / 100, v.okular[3]] } : {}), ...(v.glas ? { scheibe: r4(da + v.glas / 100) } : {}) } });
  };
  const an = (l: Bau['seite']) => Object.entries(l || {}).map(([netz, o]) => fertig(netz, { bei3: o.bei, griff: o.griff, griffe: o.griffe, quer: o.quer }));
  return {
    modell: b.modell, basis: b.basis, dazu: '', griffe: {},
    teile: { lauf: eigen(b.lauf), muendung: (b.muendung || []).map(n => fertig(n, { lang: A[b.firma][n].lang! / 100 })), visier: (b.visier || []).map(visier), magazin: eigen(b.magazin), unten: an(b.unten), seite: an(b.seite), schaft: eigen(b.schaft) },
    std: { lauf: b.lauf ? 0 : -1, muendung: -1, visier: -1, magazin: b.magazin ? 0 : -1, unten: -1, seite: -1, schaft: b.schaft ? 0 : -1, ...b.std },
    neu: { ux: b.ux, mx: b.mx, optik: b.optik, ring: b.ring, kimme: b.kimme, offen: b.offen, fest: b.fest, eine: b.eine, eng: b.eng },
  };
}
export const WB_WEITERE: Record<string, WbWaffe> = {};
for (const b of BAU) WB_WEITERE[b.basis] = waffe(b);
/** Werksausführungen: Grundwaffe und die Netze ihrer Teile, alles Übrige wie im Werkszustand; „-platz“ lässt einen Steckplatz frei */
export const WERK_WEITERE: Record<string, [string, string]> = {
  kp29: ['kp29', ''], kp29_t: ['kp29', 'reflex licht kompensator magazin_lang'], kp29_s: ['kp29', 'schalldaempfer laser'],
  km24: ['km24', ''], km24_s: ['km24', 'schalldaempfer holo griff_senkrecht magazin_kurz'], km24_m: ['km24', 'reflex kompensator trommel'],
  kf12: ['kf12', ''], kf12_t: ['kf12', 'holo brecherkrone licht trommel'], kf12_j: ['kf12', 'prisma magazin_lang'],
  ks86: ['ks86', ''], ks86_s: ['ks86', 'waerme schalldaempfer rohr_kurz magazin_lang'], ks86_k: ['ks86', 'prisma feuerdaempfer griff_winkel rohr_kurz magazin_lang'],
  kg86: ['kg86', ''], kg86_b: ['kg86', 'prisma muendungsbremse'], kg86_l: ['kg86', 'holo griff_senkrecht'],
  ke40: ['ke40', ''], ke40_w: ['ke40', 'waerme zweibein magazin_lang'],
  vl15: ['vl15', ''], vl15_s: ['vl15', 'daempfer reflex laser'], vl15_x: ['vl15', 'verstaerker reflex licht magazin_lang'],
  vm35: ['vm35', ''], vm35_s: ['vm35', 'daempfer holo griff_senkrecht magazin_kurz'], vm35_m: ['vm35', 'streuer licht trommel'], vm35_e: ['vm35', 'schockgabel holo laser'],
  va60: ['va60', ''], va60_p: ['va60', 'fokus digital zweibein'], va60_g: ['va60', 'digital werfer magazin_lang'], va60_d: ['va60', 'verstaerker reflex griff_senkrecht trommel'],
  vf90: ['vf90', ''], vf90_t: ['vf90', 'holo magazin_lang'], vf90_j: ['vf90', 'digital'],
  vs300: ['vs300', ''], vs300_s: ['vs300', 'spektral daempfer griff_winkel rohr_kurz magazin_lang'], vs300_f: ['vs300', 'spektral fokus magazin_lang'],
  vg120: ['vg120', ''], vg120_b: ['vg120', 'digital magazin_lang'], vg120_l: ['vg120', 'holo griff_senkrecht'],
  vb80: ['vb80', ''], vb80_x: ['vb80', 'reflex magazin_lang'],
  hr58: ['hr58', ''], hr58_k: ['hr58', 'trichter glimmvisier'], hm32: ['hm32', ''], hm32_t: ['hm32', 'schlitzbremse ringvisier holzgriff trommel'], hu38: ['hu38', ''], hu38_j: ['hu38', 'fernrohr laterne'],
  hf16: ['hf16', ''], hf16_k: ['hf16', 'laeufe_kurz griff_kurz'], hl90: ['hl90', ''], hl90_s: ['hl90', 'daempfer fernrohr zweibein'], hg75: ['hg75', ''], hg75_f: ['hg75', 'schlitzbremse linsenvisier'],
};
