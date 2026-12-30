// =====================================================================================
// Ich-Sicht je Waffenmodell (docs/ichsicht.md): Haltung, Griffe der linken Hand und Bewegungen, von Hand gestellt.
// Zwei Räume:
//  · Waffe:  x = Lauf nach vorn, y = links, z = oben, Nullpunkt am Griff (wie überall bei den Handwaffen), Meter.
//  · Kamera: x = rechts, y = oben, z = zum Auge hin, Meter. Drehungen in Grad: nick (Mündung hoch +), gier (Mündung nach links +),
//            roll (Oberkante nach links +).
// =====================================================================================
/** Lage der linken Hand: Ort der Handmitte an der Waffe, Richtung der Finger, Blick der Handfläche; Winkel der Finger stehen in GRIFF_L */
export interface HandLage { bei: [number, number, number]; finger: [number, number, number]; flaeche: [number, number, number]; rechts?: true; zeige?: { ziel: [number, number, number]; richt: [number, number, number] }; daumen?: { ziel: [number, number, number]; richt: [number, number, number]; eng?: number[]; zug?: number; gerade?: number; glatt?: number[] } }      // daumen: Ort seiner Kuppe und Richtung des Endglieds; zeige: Zeigefinger neben dem Abzug
/** Bezug einer Handlage: an der Waffe, am Magazin, am Spannhebel oder frei vor der Kamera */
export type Bezug = 'waffe' | 'magazin' | 'hebel' | 'kamera';
/** Zeit (Anteil 0..1), Lage, danach Bogen der Hand auf dem Weg dorthin (Kameraraum) */
export type HandSchritt = [number, string, [number, number, number]?];
/** Zeit, Ort x y z (m), Drehung nick gier roll (Grad) */
export type LageSchritt = [number, number, number, number, number, number, number];
/** Zeit, Stoß auf die Waffe: Ort x y z (m/s), Drehung nick gier roll (Grad/s) */
export type Stoss = [number, number, number, number, number, number, number];
export interface Bewegung {
  dauer: number;                    // s (Nachladen: die Nachladezeit der Waffe gilt)
  waffe: LageSchritt[];             // Lage gegenüber der Haltung, Kameraraum
  hand: HandSchritt[];              // linke Hand
  magazin?: LageSchritt[];          // Magazin gegenüber seinem Platz, Raum der Waffe (nick um y, gier um z, roll um x)
  weg?: [number, number][];         // in diesen Zeiten ist kein Magazin zu sehen
  hebel?: [number, number][];       // Spannhebel: Zeit, Anteil gezogen
  stoss?: Stoss[];
  kamera?: [number, number, number][];      // Zeit, Kopfbewegung nick und roll (Grad)
}
export interface IchWaffe {
  grund: string;                    // Eintrag in data/griffe.ts, bei dem die linke Hand am nackten Vorderschaft liegt
  auch?: string[];                  // weitere Einträge mit demselben Vorderschaft: linke Hand wie bei grund (sonst eigene Lage vorn_<Eintrag>, sonst data/griffe.ts)
  ort: [number, number, number];    // Nullpunkt der Waffe vor dem Auge
  dreh: [number, number, number];   // nick, gier, roll
  weite: number;                    // Blickwinkel für Waffe und Arme (Grad, senkrecht)
  zurueck: number;                  // beim Zielen über Kimme oder Leuchtpunkt: so weit weiter hinten liegt das Auge
  lauf: { ort: [number, number, number]; dreh: [number, number, number] };      // Sprint, gegenüber ort und dreh
  gewicht: number;                  // 1 = Sturmgewehr: schwerer zieht länger nach
  rueck: { zurueck: number; hoch: number; seite: number; roll: number; heben: number };      // Stoß je Schuss
  hebel: { ort: [number, number, number]; weg: number };      // Knauf des Spannhebels, Zugweg nach hinten
  lagen: Record<string, HandLage & { an: Bezug }>;
  laden: Bewegung; klang: number[];      // klang: Zeiten der Ladeklänge (Anteil), passend zur Bewegung
  ansehen: Bewegung & { klang?: [number, number][] };      // klang: Zeit, welcher Ladeklang der Waffe (0 Magazin raus, 1 rein, 2 durchladen)
}

const KA68: IchWaffe = {
  grund: 'ka68', auch: ['ka68_p'],
  ort: [0.088, -0.172, -0.300], dreh: [0.6, 1.6, -2.5], weite: 52, zurueck: 0.075,
  lauf: { ort: [-0.035, -0.035, 0.05], dreh: [-13, 34, 16] },
  gewicht: 1,
  rueck: { zurueck: 1.0, hoch: 96, seite: 28, roll: 64, heben: 0.13 },
  hebel: { ort: [0.135, 0.030, 0.1152], weg: 0.068 },
  lagen: {
    griff: { an: 'waffe', rechts: true, bei: [-0.036, -0.027, 0.018], finger: [0.9655, -0.258, -0.022], flaeche: [0.25, 0.951, -0.18], daumen: { ziel: [0.016, 0.012, 0.012], richt: [0.75, -0.45, -0.45], eng: [0.5, 0.8, 2.5], zug: 0.3 }, zeige: { ziel: [0.074, -0.021, 0.052], richt: [1, 0.08, 0] } },
    vorn: { an: 'waffe', bei: [0.246, 0.009, 0.062], finger: [0.407, -0.841, -0.357], flaeche: [0, -0.391, 0.921], daumen: { ziel: [0.303, 0.039, 0.095], richt: [0.92, -0.22, 0.32], eng: [2, 2, 1.5], zug: 0.3, gerade: 2500, glatt: [0.20, 0.39, 0.088, 0.112, 0.029] } },
    // Kurzlauf ohne Vordergriff: Die Seitenschiene sitzt unter dem Daumen, er liegt flach darauf
    'vorn_ka68#k': { an: 'waffe', bei: [0.198, 0.010, 0.063], finger: [0.407, -0.828, -0.386], flaeche: [0, -0.423, 0.906], daumen: { ziel: [0.252, 0.047, 0.092], richt: [0.92, -0.2, 0.32], eng: [1, 2, 2], zug: 0.3, gerade: 2500, glatt: [0.215, 0.30, 0.078, 0.108, 0.035] } },
    mag: { an: 'magazin', bei: [0.128, 0.022, -0.055], finger: [0.90, -0.10, 0.42], flaeche: [0.0, -1, -0.05] },
    mag_kurz: { an: 'magazin', bei: [0.128, 0.022, -0.030], finger: [0.90, -0.10, 0.42], flaeche: [0.0, -1, -0.05] },
    mag_trommel: { an: 'magazin', bei: [0.130, 0.030, -0.100], finger: [0.55, -0.80, 0.10], flaeche: [0, -0.30, 0.95] },
    hebel: { an: 'hebel', bei: [0.020, 0.050, -0.022], finger: [0.40, -0.85, 0.30], flaeche: [-0.9, -0.4, 0.05] },
    tasche: { an: 'kamera', bei: [-0.20, -0.44, -0.20], finger: [0.4, -0.3, 0.8], flaeche: [0.2, -1, 0.1] },
  },
  laden: {
    dauer: 2.4,
    waffe: [
      [0, 0, 0, 0, 0, 0, 0], [0.10, -0.018, 0.030, 0.030, 9, 5, -14], [0.20, -0.030, 0.050, 0.045, 15, 9, -26], [0.32, -0.026, 0.040, 0.040, 12, 8, -23],
      [0.52, -0.030, 0.052, 0.045, 16, 9, -27], [0.70, -0.030, 0.060, 0.045, 17, 9, -27], [0.78, -0.030, 0.046, 0.035, 10, 6, 6], [0.86, -0.026, 0.040, 0.030, 8, 5, 8], [1, 0, 0, 0, 0, 0, 0],
    ],
    hand: [[0, 'vorn'], [0.135, 'mag', [-0.02, -0.03, 0.03]], [0.36, 'mag'], [0.40, 'mag'], [0.695, 'mag'], [0.79, 'hebel', [-0.05, 0.03, 0.03]], [0.85, 'hebel'], [1, 'vorn', [-0.05, -0.02, 0.04]]],
    magazin: [
      [0, 0, 0, 0, 0, 0, 0], [0.150, 0, 0, 0, 0, 0, 0], [0.20, 0.004, 0.004, -0.07, 4, 0, 0], [0.27, 0.0, 0.05, -0.20, 14, 10, 14], [0.36, -0.12, 0.16, -0.42, 30, 20, 30],
      [0.42, -0.12, 0.16, -0.42, 30, 20, 30], [0.54, -0.02, 0.05, -0.17, 8, 6, 12], [0.61, 0.006, 0.006, -0.088, -5, 0, 2], [0.645, 0.003, 0.0, -0.052, 0, 0, 0], [0.680, 0, 0, 0.0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0],
    ],
    hebel: [[0.795, 0], [0.838, 1], [0.850, 1], [0.866, 0]],
    stoss: [[0.150, 0, -0.10, 0, -30, 0, 10], [0.680, 0, 0.42, 0.05, 90, 0, -40], [0.838, 0, 0, 0.35, 30, 25, 20], [0.866, 0, 0, -0.45, -45, -10, -25]],
    kamera: [[0, 0, 0], [0.2, -0.8, 0.7], [0.66, -1.1, 0.9], [0.70, 0.5, 0.2], [0.85, -0.3, -0.5], [1, 0, 0]],
  },
  klang: [0.13, 0.65, 0.822],
  ansehen: {
    dauer: 7.4,
    waffe: [      // linke Seite, über die Schiene, rechte Seite, Blick ins Magazin
      [0, 0, 0, 0, 0, 0, 0], [0.075, -0.060, 0.050, -0.03, 22, 24, -16], [0.13, -0.085, 0.075, -0.05, 27, 36, -30], [0.27, -0.080, 0.072, -0.045, 24, 41, -35],
      [0.335, -0.060, 0.080, -0.03, 34, 8, 10], [0.40, -0.050, 0.075, -0.05, 30, -30, 52], [0.55, -0.055, 0.070, -0.045, 26, -35, 57], [0.625, -0.035, 0.060, 0.01, 22, -4, 6],
      [0.70, -0.034, 0.066, 0.030, 20, 13, -30], [0.76, -0.040, 0.072, 0.028, 22, 15, -33], [0.855, -0.038, 0.070, 0.030, 21, 14, -31], [0.92, -0.018, 0.034, 0.018, 10, 6, -13], [1, 0, 0, 0, 0, 0, 0],
    ],
    hand: [[0, 'vorn'], [0.61, 'vorn'], [0.685, 'mag', [-0.03, -0.03, 0.03]], [0.885, 'mag'], [0.975, 'vorn', [-0.03, -0.03, 0.03]], [1, 'vorn']],
    magazin: [
      [0, 0, 0, 0, 0, 0, 0], [0.700, 0, 0, 0, 0, 0, 0], [0.735, 0.004, 0.006, -0.072, 5, 0, 4], [0.765, -0.030, 0.036, -0.075, -34, -6, -22], [0.815, -0.030, 0.036, -0.073, -37, -6, -25],
      [0.848, 0.004, 0.004, -0.066, 2, 0, 2], [0.872, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0],
    ],
    stoss: [[0.075, 0, 0, 0, -8, 0, 0], [0.40, 0, 0, 0, 0, -8, 12], [0.705, 0, -0.08, 0, -24, 0, 8], [0.872, 0, 0.34, 0.04, 70, 0, -32]],
    kamera: [[0, 0, 0], [0.15, -0.6, 0.8], [0.35, -0.4, -0.3], [0.5, -0.6, -1.0], [0.75, -1.2, 0.7], [0.88, -0.8, 0.5], [1, 0, 0]],
    klang: [[0.697, 0], [0.862, 1]],
  },
};
export const ICH_WAFFEN: Record<string, IchWaffe> = { KA68 };
