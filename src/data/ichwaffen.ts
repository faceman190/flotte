// =====================================================================================
// Ich-Sicht je Waffenmodell (docs/ichsicht.md): Haltung, Griffe der linken Hand und Bewegungen, von Hand gestellt.
// Zwei Räume:
//  · Waffe:  x = Lauf nach vorn, y = links, z = oben, Nullpunkt am Griff (wie überall bei den Handwaffen), Meter.
//  · Kamera: x = rechts, y = oben, z = zum Auge hin, Meter. Drehungen in Grad: nick (Mündung hoch +), gier (Mündung nach links +),
//            roll (Oberkante nach links +).
// =====================================================================================
/** Lage der linken Hand: Ort der Handmitte an der Waffe, Richtung der Finger, Blick der Handfläche; Winkel der Finger stehen in GRIFF_L */
export interface HandLage { nur?: string[]; mit?: 'rechts'; xs?: number[]; wie?: object; gleich?: string; ab?: [number, number, number]; bei: [number, number, number]; finger: [number, number, number]; flaeche: [number, number, number]; rechts?: true; zeige?: { ziel: [number, number, number]; richt: [number, number, number] }; daumen?: { ziel: [number, number, number]; richt: [number, number, number]; eng?: number[]; zug?: number; gerade?: number; glatt?: number[] } }      // daumen: Ort seiner Kuppe und Richtung des Endglieds; zeige: Zeigefinger neben dem Abzug; nur: gerechnet gegen diese Teile allein, mit: die rechte Hand ist auch im Weg, xs: diese Verschiebungen längs probieren, wie: Spielraum beim Rechnen, gleich: gerechnet unter diesem Namen
/** Bezug einer Handlage: an der Waffe, am Magazin, am Spannhebel, an einem anderen Teil oder frei vor der Kamera */
export type Bezug = 'waffe' | 'magazin' | 'hebel' | 'kamera' | 'teil';      // teil: an einem beweglichen Teil des Modells (HandLage.teil), auch wenn ihn dessen eigener Clip bewegt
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
  rechts?: HandSchritt[];           // rechte Hand; ohne: Sie bleibt am Griff
  magazin?: LageSchritt[];          // Magazin gegenüber seinem Platz, Raum der Waffe (nick um y, gier um z, roll um x)
  weg?: [number, number][];         // in diesen Zeiten ist kein Magazin zu sehen
  hebel?: [number, number][];       // Spannhebel: Zeit, Anteil gezogen
  leer?: number;                    // war das Magazin leer, steht der Spannhebel (Schlitten) bis zu dieser Zeit offen
  teile?: Record<string, { wie: LageSchritt[]; um?: [number, number, number]; zu?: string; weg?: [number, number][] }>;      // weitere Teile des Modells wie magazin; um: Drehpunkt, zu: bewegt sich mit diesem Teil mit, weg: unsichtbar
  clip?: [number, number][];        // Zeit, Stelle im Ladeclip des Modells (Anteil): anderer Takt beim Nachladen, beim Ansehen Teile aus dem Ladeclip zeigen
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
  hebel?: { ort: [number, number, number]; weg: number; teile?: string[] };      // Knauf des Spannhebels, Zugweg nach hinten; teile: was sich mitbewegt (sonst spannhebel und verschluss)
  mag?: { um?: [number, number, number]; teile?: string[] };      // Drehpunkt des Magazins, Namen im Modell (sonst magazin, magazin_lang …)
  lagen: Record<string, HandLage & { an: Bezug; teil?: string }>;
  nach?: Bewegung;                  // nach jedem Schuss von Hand: Repetieren, Pumpen, Hebel. dauer in s, im Takt des Schussclips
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
    vorn: { an: 'waffe', bei: [0.246, 0.009, 0.062], finger: [0.669, -0.727, -0.155], flaeche: [0, -0.208, 0.978], daumen: { ziel: [0.303, 0.039, 0.095], richt: [0.98, -0.14, 0.10], eng: [2, 2, 1.5], zug: 0.3, gerade: 2500, glatt: [0.20, 0.39, 0.088, 0.112, 0.029] } },
    // Kurzlauf ohne Vordergriff: Die Seitenschiene sitzt unter dem Daumen, er liegt flach darauf
    'vorn_ka68#k': { an: 'waffe', bei: [0.198, 0.010, 0.063], finger: [0.669, -0.727, -0.155], flaeche: [0, -0.208, 0.978], daumen: { ziel: [0.252, 0.047, 0.092], richt: [0.98, -0.14, 0.10], eng: [1, 2, 2], zug: 0.3, gerade: 2500, glatt: [0.215, 0.30, 0.078, 0.108, 0.035] } },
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
      [0, 0, 0, 0, 0, 0, 0], [0.075, -0.060, 0.027, -0.03, 14, 25, -4], [0.13, -0.080, 0.038, -0.05, 18, 38, -8], [0.27, -0.076, 0.035, -0.045, 15, 42, -11],
      [0.335, -0.060, 0.042, -0.03, 23, 8, 4], [0.40, -0.050, 0.075, -0.05, 30, -30, 52], [0.55, -0.055, 0.070, -0.045, 26, -35, 57], [0.625, -0.035, 0.036, 0.01, 16, -4, 2],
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

// ---------- Bausteine für die übrigen Waffen ----------
type V3 = [number, number, number];
type Lagen = IchWaffe['lagen'];
const { griff: GRIFF, mag: MAG, tasche: TASCHE } = KA68.lagen;
/** linke Hand am Vorderschaft: Mitte x, Unterkante z, halbe Breite b (m). Daumen flach an der Seite nach vorn, vier Finger darum */
const vorn = (x: number, z: number, b: number, o: Partial<Lagen['']> = {}): Lagen[''] => ({ an: 'waffe', bei: [x - 0.029, 0.009, z - 0.010], xs: [0, -0.012, 0.012], finger: [0.669, -0.727, -0.155], flaeche: [0, -0.208, 0.978], daumen: { ziel: [x + 0.028, b + 0.015, z + 0.023], richt: [0.98, -0.14, 0.10], eng: [2, 2, 1.5], zug: 0.3, gerade: 2500 }, ...o });
/** linke Hand von der Seite am Kastenmagazin: Mitte x, halbe Breite b, Höhe z */
const mag = (x: number, b: number, z: number, o: Partial<Lagen['']> = {}): Lagen[''] => ({ ...MAG, bei: [x, b + 0.009, z], ...o });
/** von unten links um eine Trommel oder einen Kasten */
const unten = (x: number, y: number, z: number, o: Partial<Lagen['']> = {}): Lagen[''] => ({ an: 'magazin', bei: [x, y, z], finger: [0.55, -0.80, 0.10], flaeche: [0, -0.30, 0.95], ...o });
/** rechte Hand hakt einen Spannhebel rechts am Gehäuse (Lage gegenüber dem Knauf) */
const HAKEN_R: Lagen[''] = { an: 'hebel', rechts: true, bei: [0.022, -0.034, -0.020], finger: [0.40, 0.85, 0.30], flaeche: [-0.9, 0.4, 0.05] };
/** rechte Hand am Schafthals alter Gewehre (Unterkante u, Oberkante o): von rechts unten herum, vier Finger um den Hals, Daumen rechts oben entlang. Über dem Hals läge er in der Visierlinie. */
const schaft = (u: number, o: number, x = -0.045): Lagen[''] => ({ an: 'waffe', rechts: true, bei: [x, -0.034, (u + o) / 2 - 0.020], finger: [0.93, 0.15, -0.25], flaeche: [0, 0.93, 0.25], daumen: { ziel: [x + 0.050, -0.020, o - 0.004], richt: [0.97, 0.2, 0.05], eng: [0.5, 0.8, 2], zug: 0.3 }, zeige: { ziel: [0.074, -0.021, 0.056], richt: [1, 0.08, 0] },
  wie: { weg: [10, 10, 7], dreh: 0.25, suche: { von: [-10, -8, -7, -0.25, -0.25, -0.25], bis: [10, 8, 5, 0.25, 0.25, 0.25], mal: 60, beste: 2 } } });
/** linke Hand zur rechten an der Pistole: füllt die freie Seite des Griffs, Finger über den Fingern der rechten, Daumen nach vorn */
const beide = (x = 0): Lagen[''] => ({ an: 'waffe', mit: 'rechts', bei: [x + 0.018, 0.032, 0.024], finger: [0.80, -0.42, -0.42], flaeche: [0.25, -0.90, 0.30], daumen: { ziel: [x + 0.072, 0.024, 0.062], richt: [1, -0.05, 0.05], eng: [0.5, 1, 1.5], zug: 0.3, gerade: 600 },
  wie: { weg: [12, 8, 12], dreh: 0.25, suche: { von: [-12, -4, -12, -0.25, -0.25, -0.25], bis: [12, 10, 12, 0.25, 0.25, 0.25], mal: 120, beste: 3 } } });
/** Handballen drückt von unten gegen den Boden des Magazins (Pistolen) */
const druck = (x: number, z: number): Lagen[''] => ({ an: 'magazin', bei: [x, 0.004, z - 0.012], finger: [0.72, -0.62, 0.30], flaeche: [0.28, 0.05, 0.96], wie: { fest: true, folgt: DRUCK } });
const DRUCK = { 0: [0.1, 0.1, 0.2, 0.2], 1: [0, 0.15, 0.25, 0.15], 2: [0, 0.2, 0.3, 0.2], 3: [0, 0.25, 0.35, 0.2], 4: [0, 0.3, 0.4, 0.2] };
/** linke Hand von oben über den Schlitten: Handfläche oben, Finger rechts, Daumen links hinten */
const schlitten = (o: Partial<Lagen['']> = {}): Lagen[''] => ({ an: 'hebel', nur: ['schlitten'], bei: [-0.012, 0.010, 0.030], finger: [0.30, -0.95, -0.10], flaeche: [0, -0.10, -1], wie: { weg: [6, 10, 16], dreh: 0.25, suche: { von: [-4, -8, -16, -0.2, -0.2, -0.2], bis: [4, 8, 4, 0.2, 0.2, 0.2], mal: 80, beste: 3 } }, ...o });
const pistolenMag = (x: number, b: number, z: number): Lagen[''] => ({ an: 'magazin', nur: ['magazin'], bei: [x, b + 0.008, z], finger: [0.80, -0.35, 0.45], flaeche: [0, -1, -0.05], wie: { weg: [8, 8, 8], dreh: 0.2, suche: { von: [-6, -6, -8, -0.2, -0.2, -0.2], bis: [6, 6, 8, 0.2, 0.2, 0.2], mal: 60, beste: 2 } } });
/** linke Faust um einen senkrechten Griff unter dem Lauf */
const faust = (x: number, z: number): Lagen[''] => ({ an: 'waffe', bei: [x - 0.030, 0.026, z], finger: [0.9655, -0.258, -0.022], flaeche: [0.25, -0.951, -0.1], daumen: { ziel: [x + 0.020, -0.004, z + 0.02], richt: [0.7, -0.6, 0.1], eng: [0.5, 0.8, 2], zug: 0.2 }, wie: { weg: [10, 10, 10], dreh: 0.25, suche: { von: [-10, -8, -10, -0.25, -0.25, -0.25], bis: [10, 8, 10, 0.25, 0.25, 0.25], mal: 100, beste: 3 } } });
const ZWICK = { 0: [0.1, 0.35, 0.35, 0.3], 1: [0, 0.75, 0.6, 0.3], 2: [0, 0.85, 0.7, 0.35], 3: [0, 1.0, 0.9, 0.5], 4: [0, 1.05, 1.0, 0.5] };      // Patrone zwischen Daumen und zwei Fingern

// ---------- Bewegungen ----------
type Sechs = [number, number, number, number, number, number];
const NULL6: Sechs = [0, 0, 0, 0, 0, 0];
/** Magazinphase: Waffe hoch und nach rechts gekippt, der Schacht zeigt zur linken Hand (Ort m, Drehung Grad) */
const HOCH: Sechs = [-0.030, 0.050, 0.045, 15, 9, -26];
/** rechte Seite zum Auge: Die rechte Hand arbeitet am Spannhebel */
const RECHTS: Sechs = [-0.050, 0.052, 0.010, 10, -10, 24];
/** Blick über den Schaft auf das Gehäuse: rechts arbeiten an Waffen mit dickem Schaft */
const UEBER: Sechs = [-0.020, -0.050, -0.160, 2, 8, 30];
/** Weg eines Magazins: heraus, in die Tasche, zurück, hinein. s: Zeitmaß (1 = drin bei 0,68), raus: Richtung aus dem Schacht je Meter, tief: so weit steckt es drin */
const magWeg = (s: number, o: { raus?: [number, number, number]; tief?: number; tasche?: [number, number, number]; kipp?: number } = {}): LageSchritt[] => {
  const [rx, ry, rz] = o.raus ?? [0, 0, -1], t = o.tief ?? 0.09, [tx, ty, tz] = o.tasche ?? [-0.12, 0.16, -0.42], k = o.kipp ?? 1, p = (z: number, l: number, n = 0, g = 0, r = 0, x = 0): LageSchritt => [z * s, rx * l + x, ry * l + 0.004, rz * l, n * k, g * k, r * k];
  return [[0, ...NULL6], [0.150 * s, ...NULL6], p(0.20, t * 0.8, 4), [0.27 * s, rx * t * 1.5 - 0.02, ry * t * 1.5 + 0.045, rz * t * 1.5 - 0.075, 14 * k, 10 * k, 14 * k], [0.36 * s, tx, ty, tz, 30 * k, 20 * k, 30 * k], [0.42 * s, tx, ty, tz, 30 * k, 20 * k, 30 * k],
    [0.54 * s, rx * t * 1.4 - 0.02, ry * t * 1.4 + 0.045, rz * t * 1.4 - 0.05, 8 * k, 6 * k, 12 * k], p(0.61, t, -5, 0, 2, 0.004), p(0.645, t * 0.58, 0, 0, 0, 0.002), [0.680 * s, ...NULL6], [1, ...NULL6]];
};
type Danach = 'links' | 'rechts' | 'pumpe' | 'selbst';
/** Nachladen mit Kastenmagazin: rein = Zeit, zu der es sitzt; danach: durchladen mit links, mit rechts, mit der Pumpe (z: auf und zu im Clip) oder von selbst; z = Zeiten des Spannhebels (greifen, hinten, los, vorn) */
const kasten = (o: { rein: number; danach: Danach; z?: [number, number, number, number]; hoch?: Sechs; weg?: Parameters<typeof magWeg>[1]; durch?: Sechs; leer?: boolean; schlag?: number }): Bewegung => {
  const r = o.rein, s = r / 0.68, H = o.hoch ?? HOCH, k = o.schlag ?? 1, m = (f: number, d: Sechs = NULL6) => H.map((v, i) => v * f + d[i]) as Sechs, z = o.z ?? [0.795, 0.838, 0.850, 0.866], D = o.durch ?? (o.danach === 'rechts' ? RECHTS : o.danach === 'links' ? [-0.030, 0.046, 0.035, 10, 6, 6] : o.danach === 'pumpe' ? [-0.020, 0.022, 0.020, 7, 4, -8] : [-0.012, 0.018, 0.018, 6, 3, -7]) as Sechs;
  return {
    dauer: 1,
    waffe: [[0, ...NULL6], [0.10 * s, ...m(0.62, [0, 0, 0, 0, 0, 1])], [0.20 * s, ...m(1)], [0.32 * s, ...m(0.86)], [0.52 * s, ...m(1, [0, 0.002, 0, 1, 0, -1])], [r + 0.02, ...m(1, [0, 0.010, 0, 2, 0, -1])], [z[0] - 0.015, ...D], [z[3] - 0.006, D[0] + 0.004, D[1] - 0.006, D[2] - 0.005, D[3] - 2, D[4] - 1, D[5] + 2], [1, ...NULL6]],
    hand: [[0, 'vorn'], [0.135 * s, 'mag', [-0.02, -0.03, 0.03]], [0.36 * s, 'mag'], [0.40 * s, 'mag'], [r + 0.015, 'mag'], ...(o.danach === 'links' ? [[z[0] - 0.005, 'hebel', [-0.05, 0.03, 0.03]], [z[2], 'hebel'], [1, 'vorn', [-0.05, -0.02, 0.04]]] : [[Math.min(z[0] - 0.02, r + 0.15), 'vorn', [-0.04, -0.03, 0.03]], [1, 'vorn']]) as HandSchritt[]],
    ...(o.danach === 'rechts' ? { rechts: [[0, 'griff'], [Math.max(r - 0.02, z[0] - 0.13), 'griff'], [z[0] - 0.008, 'hebel_r', [0.04, 0.02, 0.02]], [z[2], 'hebel_r'], [Math.min(0.985, z[3] + 0.095), 'griff', [0.035, 0.0, 0.03]], [1, 'griff']] as HandSchritt[] } : {}),
    magazin: magWeg(s, o.weg),
    ...(o.danach === 'links' || o.danach === 'rechts' ? { hebel: [[z[0], 0], [z[1], 1], [z[2], 1], [z[3], 0]] as [number, number][] } : {}),
    ...(o.leer ? { leer: z[2] } : {}),
    stoss: [[0.150 * s, 0, -0.10 * k, 0, -30 * k, 0, 10 * k], [r, 0, 0.42 * k, 0.05, 90 * k, 0, -40 * k], ...(o.danach === 'selbst' ? [[z[1], 0, 0, 0.12, 22, 0, 12]] : [[z[1], 0, 0, 0.35 * k, 30 * k, 25 * k, 20 * k], [z[3], 0, 0, -0.45 * k, -45 * k, -10 * k, -25 * k]]) as Stoss[]],
    kamera: [[0, 0, 0], [0.2 * s, -0.8, 0.7], [r - 0.02, -1.1, 0.9], [r + 0.02, 0.5, 0.2], [z[1] + 0.01, -0.3, -0.5], [1, 0, 0]],
  };
};
/** Pistole: leeres Magazin fällt heraus, neues aus der Tasche, Handballen drückt es fest; danach Schlitten von Hand oder von selbst. raus: Neigung des Griffs */
const pistole = (o: { rein: number; schlitten?: [number, number, number, number]; neigung: number }): Bewegung => {
  const r = o.rein, n = o.neigung, z = o.schlitten ?? [0.80, 0.83, 0.85, 0.87], g = (t: number, l: number, dreh = 0, y = 0): LageSchritt => [t, -n * l, y, -l, dreh, 0, 0];
  return {
    dauer: 1,
    waffe: [[0, ...NULL6], [0.09, -0.012, 0.030, 0.050, 16, 8, -16], [0.18, -0.026, 0.052, 0.085, 24, 14, -28], [0.42, -0.024, 0.044, 0.080, 20, 12, -24], [r, -0.028, 0.056, 0.085, 25, 14, -28], [r + 0.045, -0.028, 0.064, 0.080, 27, 13, -26],
      ...(o.schlitten ? [[z[0] - 0.015, -0.040, 0.050, 0.070, 10, 16, -4], [z[2], -0.038, 0.046, 0.076, 8, 15, 0]] : [[0.84, -0.010, 0.018, 0.030, 8, 5, -8]]) as LageSchritt[], [1, ...NULL6]],
    hand: [[0, 'vorn'], [0.05, 'vorn'], [0.36, 'mag', [-0.06, -0.10, 0.04]], [r - 0.045, 'mag'], [r - 0.005, 'druck', [-0.01, -0.03, 0.01]], [r + 0.03, 'druck'], ...(o.schlitten ? [[z[0] - 0.005, 'hebel', [-0.07, 0.02, 0.02]], [z[2], 'hebel'], [0.99, 'vorn', [-0.05, 0.01, 0.03]], [1, 'vorn']] : [[0.92, 'vorn', [-0.05, -0.03, 0.03]], [1, 'vorn']]) as HandSchritt[]],
    magazin: [[0, ...NULL6], [0.075, ...NULL6], g(0.12, 0.05), g(0.17, 0.16, -4), g(0.235, 0.46, -14), [0.30, -0.10, 0.16, -0.36, 10, 12, 20], [0.38, -0.10, 0.16, -0.36, 10, 12, 20], [r - 0.13, -n * 0.15 - 0.015, 0.035, -0.17, 4, 4, 8], g(r - 0.075, 0.100, -3, 0.003), g(r - 0.04, 0.045), g(r - 0.012, 0.014), [r, ...NULL6], [1, ...NULL6]],
    weg: [[0.23, 0.31]],
    ...(o.schlitten ? { hebel: [[z[0], 0], [z[1], 1], [z[2], 1], [z[3], 0]] as [number, number][], leer: z[2] } : {}),
    stoss: [[0.075, 0, 0.05, 0, 20, 0, 0], [r, 0, 0.36, 0.03, 70, 0, -20], ...(o.schlitten ? [[z[1], 0, 0, 0.25, 30, 10, 10], [z[3], 0, 0, -0.35, -50, -6, -14]] : [[0.82, 0, 0, 0.08, 16, 0, 8]]) as Stoss[]],
    kamera: [[0, 0, 0], [0.2, -0.7, 0.6], [r - 0.02, -1.0, 0.8], [r + 0.02, 0.4, 0.2], [1, 0, 0]],
  };
};
/** Ansehen wie bei der KA-68: links, über die Schiene, rechts, Blick ins Magazin. ohneMag: hört nach der rechten Seite auf */
const schauen = (o: { mag?: Parameters<typeof magWeg>[1]; ohneMag?: true; versatz?: [number, number, number]; dreh?: number } = {}): IchWaffe['ansehen'] => {
  const A = KA68.ansehen, [vx, vy, vz] = o.versatz ?? [0, 0, 0], d = o.dreh ?? 1, verschiebe = (w: LageSchritt[]): LageSchritt[] => w.map((p, i) => (i && i < w.length - 1 ? [p[0], p[1] + vx, p[2] + vy, p[3] + vz, p[4], p[5] * d, p[6] * d] : p));
  if (o.ohneMag) { const f = 0.72, w = A.waffe.filter(p => p[0] <= 0.56).map(p => [p[0] / f, ...p.slice(1)] as LageSchritt); return { dauer: A.dauer * f, waffe: verschiebe([...w, [0.88, -0.020, 0.030, 0.0, 12, -8, 14], [1, ...NULL6]]), hand: [[0, 'vorn'], [1, 'vorn']], stoss: [[0.10, 0, 0, 0, -8, 0, 0], [0.55, 0, 0, 0, 0, -8, 12]], kamera: [[0, 0, 0], [0.2, -0.6, 0.8], [0.48, -0.4, -0.3], [0.7, -0.6, -1.0], [1, 0, 0]] }; }
  const [rx, ry, rz] = o.mag?.raus ?? [0, 0, -1], l = o.mag?.tief ?? 0.09, k = o.mag?.kipp ?? 1;
  return { ...A, waffe: verschiebe(A.waffe), magazin: [[0, ...NULL6], [0.700, ...NULL6], [0.735, rx * l * 0.8, ry * l * 0.8 + 0.005, rz * l * 0.8, 5 * k, 0, 4 * k], [0.765, rx * l * 0.85 - 0.025, ry * l * 0.85 + 0.035, rz * l * 0.85, -34 * k, -6 * k, -22 * k], [0.815, rx * l * 0.83 - 0.025, ry * l * 0.83 + 0.035, rz * l * 0.83, -37 * k, -6 * k, -25 * k], [0.848, rx * l * 0.75, ry * l * 0.75 + 0.004, rz * l * 0.75, 2 * k, 0, 2 * k], [0.872, ...NULL6], [1, ...NULL6]] };
};
/** Pistole ansehen: linke Seite, rechte Seite, Schlitten ein Stück zurück und Blick in die Kammer */
const pistoleSchauen = (schlitten: boolean): IchWaffe['ansehen'] => ({
  dauer: schlitten ? 5.8 : 4.6,
  waffe: schlitten ? [[0, ...NULL6], [0.09, -0.040, 0.040, 0.050, 12, 30, -6], [0.24, -0.046, 0.042, 0.055, 10, 44, -10], [0.32, -0.046, 0.050, 0.060, 24, 6, 6], [0.40, -0.050, 0.070, 0.050, 22, -34, 40], [0.55, -0.052, 0.068, 0.055, 18, -42, 46], [0.65, -0.044, 0.056, 0.075, 12, 14, -8], [0.86, -0.044, 0.058, 0.080, 13, 15, -12], [1, ...NULL6]]
    : [[0, ...NULL6], [0.12, -0.040, 0.040, 0.050, 12, 30, -6], [0.36, -0.046, 0.042, 0.055, 10, 44, -10], [0.47, -0.046, 0.050, 0.060, 24, 6, 6], [0.58, -0.050, 0.070, 0.050, 22, -34, 40], [0.80, -0.052, 0.068, 0.055, 18, -42, 46], [1, ...NULL6]],
  hand: schlitten ? [[0, 'vorn'], [0.03, 'vorn'], [0.11, 'frei', [-0.03, -0.02, 0.02]], [0.57, 'frei'], [0.675, 'hebel', [-0.05, 0.03, 0.02]], [0.85, 'hebel'], [0.97, 'vorn', [-0.05, 0, 0.03]], [1, 'vorn']] : [[0, 'vorn'], [0.03, 'vorn'], [0.13, 'frei', [-0.03, -0.02, 0.02]], [0.84, 'frei'], [0.97, 'vorn', [-0.03, -0.02, 0.02]], [1, 'vorn']],
  ...(schlitten ? { hebel: [[0.69, 0], [0.73, 0.42], [0.81, 0.42], [0.835, 0]] as [number, number][] } : {}),
  stoss: schlitten ? [[0.835, 0, 0, -0.2, -26, 0, -8]] : [], kamera: [[0, 0, 0], [0.2, -0.5, 0.7], [0.48, -0.5, -0.9], [0.75, -0.8, 0.4], [1, 0, 0]],
});
/** Repetieren nach dem Schuss: Waffe sinkt und kippt leicht, bis die Hand zurück ist */
const repetiert = (dauer: number, von: number, bis: number, o: Partial<Bewegung> & { kipp?: number; auf?: number; zu?: number }): Bewegung => { const k = o.kipp ?? 1; return {
  dauer, waffe: [[0, ...NULL6], [von, 0, -0.004, 0.010, 3, -k, 6 * k], [(von + bis) / 2, 0, -0.007, 0.018, 5, -1.5 * k, 8 * k], [bis, 0, -0.004, 0.008, 2, -k, 5 * k], [1, ...NULL6]], hand: [[0, 'vorn'], [1, 'vorn']],
  stoss: [[o.auf ?? von, 0, 0, 0.22, 26, 0, 10], [o.zu ?? bis, 0, 0, -0.28, -34, 0, -10]], ...o }; };

const TASCHE_R: Lagen[''] = { an: 'kamera', rechts: true, bei: [0.22, -0.44, -0.20], finger: [-0.4, -0.3, 0.8], flaeche: [-0.2, -1, 0.1] };      // rechte Hand holt Patronen
const FREI: Lagen[''] = { an: 'kamera', bei: [-0.16, -0.36, -0.30], finger: [0.45, 0.35, -0.8], flaeche: [0.5, 0.6, 0.3] };      // linke Hand wartet unter dem Bild
const stoss = (zurueck: number, hoch: number, seite: number, roll: number, heben: number) => ({ zurueck, hoch, seite, roll, heben });
const gewehr = (o: Partial<IchWaffe> & { lagen: Lagen }): IchWaffe => ({ ...KA68, auch: undefined, hebel: undefined, ...o, lagen: { griff: GRIFF, tasche: TASCHE, tasche_r: TASCHE_R, frei: FREI, ...o.lagen } });

const KP29 = gewehr({ grund: 'kp29', ort: [0.062, -0.128, -0.400], dreh: [0.6, 1.4, -1.5], gewicht: 0.6, rueck: stoss(0.8, 170, 34, 60, 0.10), laden: pistole({ rein: 0.60, neigung: 0.30, schlitten: [0.800, 0.832, 0.848, 0.864] }), klang: [0.07, 0.59, 0.826], ansehen: pistoleSchauen(true), auch: ['kp29_t', 'kp29_s'], hebel: { ort: [0, 0, 0.095], weg: 0.033, teile: ['schlitten'] }, lagen: { vorn: beide(), mag: pistolenMag(-0.022, 0.015, -0.002), druck: druck(-0.028, -0.031), hebel: schlitten() } });
const KM24 = gewehr({ grund: 'km24', gewicht: 0.8, rueck: stoss(0.7, 72, 26, 50, 0.10), laden: kasten({ rein: 0.68, danach: 'links', weg: { raus: [-0.16, 0, -0.98], tief: 0.09 } }), klang: [0.13, 0.65, 0.822], ansehen: schauen({ mag: { raus: [-0.16, 0, -0.98] } }), auch: ['km24_m'], hebel: { ort: [0.0725, 0.035, 0.110], weg: 0.046 }, lagen: { vorn: vorn(0.218, 0.057, 0.023), mag: mag(0.127, 0.013, -0.05), mag_kurz: mag(0.122, 0.013, -0.012), mag_trommel: unten(0.125, 0.022, -0.096), hebel: KA68.lagen.hebel } });
const KF12 = gewehr({ grund: 'kf12', zurueck: 0.13, gewicht: 1.2, rueck: stoss(2.0, 250, 40, 110, 0.30), laden: kasten({ rein: 0.56, danach: 'pumpe', z: [0.745, 0.79, 0.86, 0.905] }), klang: [0.11, 0.54, 0.755, 0.86], ansehen: schauen(), nach: repetiert(0.95, 0.40, 0.84, { auf: 0.45, zu: 0.80, kipp: -0.7 }), auch: ['kf12_t', 'kf12_j'], lagen: { vorn: vorn(0.33, 0.062, 0.028, { an: 'teil', teil: 'pumpe' }), mag: mag(0.132, 0.017, -0.055), mag_trommel: unten(0.123, 0.030, -0.126, { finger: [0.35, -0.93, 0], flaeche: [0, -0.12, 1] }) } });
const KS86 = gewehr({ grund: 'ks86', gewicht: 1.3, rueck: stoss(2.3, 240, 30, 90, 0.30), laden: { ...kasten({ rein: 0.48, danach: 'rechts', z: [0.655, 0.745, 0.79, 0.87] }), hebel: undefined, leer: undefined, rechts: [[0, 'griff'], [0.53, 'griff'], [0.635, 'riegel', [0.04, 0.02, 0.02]], [0.90, 'riegel'], [0.99, 'griff', [0.035, 0, 0.03]], [1, 'griff']], clip: [[0, 0], [0.64, 0.68], [0.675, 0.73], [0.74, 0.81], [0.785, 0.87], [0.86, 0.952], [0.895, 0.992], [1, 1]] }, klang: [0.10, 0.46, 0.66, 0.80], ansehen: schauen({ mag: { tief: 0.075 } }),
  nach: repetiert(1.65, 0.20, 0.80, { auf: 0.42, zu: 0.73, rechts: [[0, 'griff'], [0.05, 'griff'], [0.175, 'riegel', [0.035, 0.015, 0.02]], [0.855, 'riegel'], [0.985, 'griff', [0.03, 0, 0.025]], [1, 'griff']] }), auch: ['ks86_s', 'ks86_k'], lagen: { griff: { ...GRIFF, ab: [0.004, 0, -0.014] }, vorn: vorn(0.335, 0.065, 0.024), mag: unten(0.158, 0.018, -0.006), mag_lang: unten(0.158, 0.018, -0.067),
  riegel: { an: 'teil', teil: 'verschluss', rechts: true, bei: [-0.012, -0.075, 0.062], finger: [0.75, 0.30, 0.58], flaeche: [-0.25, 0.92, -0.2], wie: { weg: [8, 8, 8], dreh: 0.2 }, nur: ['verschluss'] } } });
const KG86 = gewehr({ grund: 'kg86', gewicht: 1.6, rueck: stoss(1.05, 80, 34, 70, 0.12), laden: {
    dauer: 1, waffe: [[0, ...NULL6], [0.05, -0.012, 0.010, 0.010, -2, 6, -5], [0.11, -0.020, 0.012, 0.015, -4, 8, -8], [0.18, -0.024, 0.040, 0.030, 10, 9, -20], [0.30, -0.020, 0.034, 0.030, 9, 8, -17], [0.50, -0.026, 0.044, 0.030, 11, 9, -21], [0.60, -0.020, 0.014, 0.015, -3, 8, -9], [0.675, -0.018, 0.010, 0.010, -4, 7, -6], [0.785, ...UEBER], [0.88, -0.020, -0.054, -0.154, 1, 8, 32], [1, ...NULL6]],
    hand: [[0, 'vorn'], [0.055, 'deckel', [-0.05, 0.05, 0.03]], [0.115, 'deckel'], [0.185, 'mag', [-0.06, -0.02, 0.02]], [0.32, 'mag'], [0.35, 'mag'], [0.535, 'mag'], [0.605, 'deckel', [-0.06, 0.05, 0.02]], [0.68, 'deckel'], [0.775, 'vorn', [-0.05, 0.02, 0.02]], [1, 'vorn']],
    rechts: [[0, 'griff'], [0.70, 'griff'], [0.79, 'hebel_r', [0.04, 0.02, 0.02]], [0.855, 'hebel_r'], [0.965, 'griff', [0.035, 0, 0.03]], [1, 'griff']],
    magazin: [[0, ...NULL6], [0.190, ...NULL6], [0.225, 0, 0.035, -0.015, 0, 0, 8], [0.265, -0.02, 0.09, -0.12, 6, 6, 14], [0.32, -0.10, 0.16, -0.42, 14, 12, 20], [0.36, -0.10, 0.16, -0.42, 14, 12, 20], [0.44, -0.02, 0.10, -0.13, 6, 6, 14], [0.48, 0, 0.045, -0.020, 0, 0, 8], [0.505, 0, 0.020, 0, 0, 0, 3], [0.525, ...NULL6], [1, ...NULL6]],
    teile: { gurt: { wie: [[0, ...NULL6], [1, ...NULL6]], zu: 'kasten' } }, hebel: [[0.795, 0], [0.836, 1], [0.850, 1], [0.866, 0]],
    clip: [[0, 0], [0.058, 0.004], [0.112, 0.10], [0.150, 0.101], [0.612, 0.702], [0.665, 0.79], [0.795, 0.825], [0.836, 0.878], [0.850, 0.917], [0.866, 0.947], [1, 1]],
    stoss: [[0.110, 0, 0.06, 0.08, 26, 0, 10], [0.192, 0, 0.12, 0, 30, 0, 14], [0.525, 0, 0.30, 0, 60, 0, -36], [0.664, 0, -0.42, 0, -70, 0, -14], [0.836, 0, 0, 0.40, 30, -20, -18], [0.866, 0, 0, -0.5, -45, 10, 22]], kamera: [[0, 0, 0], [0.12, -0.9, 0.4], [0.30, -1.0, 0.8], [0.52, -1.1, 0.9], [0.68, -1.0, 0.2], [0.85, -0.3, -0.6], [1, 0, 0]],
  }, klang: [0.075, 0.185, 0.505, 0.55, 0.655, 0.82, 0.862], ansehen: { ...schauen({ ohneMag: true }), dauer: 7.2, waffe: [[0, ...NULL6], [0.08, -0.055, 0.020, -0.03, 12, 22, -4], [0.24, -0.070, 0.028, -0.045, 14, 38, -10], [0.32, -0.050, 0.036, -0.03, 20, 6, 6], [0.39, -0.048, 0.060, -0.05, 26, -28, 46], [0.54, -0.050, 0.056, -0.045, 22, -33, 50], [0.63, -0.020, 0.006, 0.010, -6, 8, -6], [0.88, -0.018, 0.004, 0.012, -8, 9, -9], [1, ...NULL6]], hand: [[0, 'vorn'], [0.56, 'vorn'], [0.645, 'deckel', [-0.05, 0.05, 0.03]], [0.865, 'deckel'], [0.97, 'vorn', [-0.05, 0.03, 0.03]], [1, 'vorn']], clip: [[0, 0], [0.655, 0.004], [0.715, 0.10], [0.80, 0.10], [0.855, 0.004], [0.86, 0], [1, 0]], stoss: [[0.71, 0, 0.05, 0.06, 20, 0, 8], [0.855, 0, -0.35, 0, -60, 0, -12]] }, auch: ['kg86_b'], hebel: { ort: [0.195, -0.050, 0.1115], weg: 0.08 }, mag: { teile: ['kasten'], um: [0.157, 0.01, 0.06] }, lagen: { vorn: vorn(0.345, 0.064, 0.029), mag: unten(0.157, 0.050, -0.062), hebel_r: HAKEN_R,
  deckel: { an: 'teil', teil: 'deckel', bei: [0.10, 0.030, 0.172], finger: [0.35, -0.93, 0.05], flaeche: [0, -0.15, -1] } } });
const KE40 = gewehr({ grund: 'ke40', gewicht: 1.4, rueck: stoss(2.4, 250, 30, 90, 0.30), laden: kasten({ rein: 0.62, danach: 'rechts', z: [0.80, 0.845, 0.86, 0.878], durch: UEBER }), klang: [0.12, 0.60, 0.835], ansehen: schauen(), auch: ['ke40_w'], hebel: { ort: [0.058, -0.046, 0.1325], weg: 0.044 }, lagen: { vorn: vorn(0.335, 0.072, 0.030), mag: unten(0.143, 0.022, -0.060), mag_lang: unten(0.143, 0.022, -0.129), hebel_r: HAKEN_R } });
const VL15 = gewehr({ grund: 'vl15', ort: [0.062, -0.128, -0.400], dreh: [0.6, 1.4, -1.5], gewicht: 0.55, rueck: stoss(0.55, 120, 24, 44, 0.08), laden: pistole({ rein: 0.64, neigung: 0.30 }), klang: [0.07, 0.63, 0.80], ansehen: pistoleSchauen(false), auch: ['vl15_s', 'vl15_x'], lagen: { vorn: beide(), mag: pistolenMag(-0.02, 0.012, -0.002), druck: druck(-0.022, -0.031) } });
const VM35 = gewehr({ grund: 'vm35', gewicht: 0.8, rueck: stoss(0.55, 54, 20, 40, 0.08), laden: kasten({ rein: 0.70, danach: 'selbst', weg: { raus: [-0.13, 0, -0.99] } }), klang: [0.14, 0.68, 0.84], ansehen: schauen({ mag: { raus: [-0.13, 0, -0.99] } }), lagen: { vorn: vorn(0.238, 0.054, 0.02), 'vorn_vm35_m': vorn(0.238, 0.054, 0.02), 'vorn_vm35_e': vorn(0.238, 0.054, 0.02), mag: mag(0.149, 0.015, -0.045), mag_kurz: mag(0.145, 0.015, -0.005), mag_trommel: mag(0.148, 0.018, -0.025) } });
const VA60 = gewehr({ grund: 'va60', gewicht: 1, rueck: stoss(0.9, 84, 24, 56, 0.12), laden: kasten({ rein: 0.68, danach: 'selbst', hoch: [-0.150, 0.175, -0.175, 28, 24, -30], weg: { tasche: [0.04, 0.18, -0.34] } }), klang: [0.14, 0.66, 0.83], ansehen: schauen({ ohneMag: true }), mag: { um: [-0.177, 0, 0.04] }, lagen: { vorn: vorn(0.255, 0.015, 0.017), 'vorn_va60_p': vorn(0.25, 0.055, 0.02), mag: mag(-0.177, 0.013, -0.035), mag_trommel: mag(-0.177, 0.023, -0.055) } });
const VF90 = gewehr({ grund: 'vf90', zurueck: 0.17, gewicht: 1.3, rueck: stoss(1.8, 230, 36, 95, 0.28), laden: kasten({ rein: 0.56, danach: 'pumpe', z: [0.745, 0.80, 0.86, 0.92], weg: { raus: [0, 0.95, -0.25], tief: 0.075, kipp: 0.6 } }), klang: [0.11, 0.54, 0.755, 0.865], ansehen: schauen({ mag: { raus: [0, 0.95, -0.25], tief: 0.06, kipp: 0.5 } }), nach: repetiert(1.0, 0.38, 0.86, { auf: 0.44, zu: 0.80, kipp: -0.7 }), auch: ['vf90_t', 'vf90_j'], mag: { um: [0.157, 0, 0.05] }, lagen: { vorn: vorn(0.35, 0.056, 0.024, { an: 'teil', teil: 'pumpe' }), mag: unten(0.157, 0.012, 0.005) } });
const VS300 = gewehr({ grund: 'vs300', gewicht: 1.3, rueck: stoss(1.9, 200, 26, 80, 0.26), laden: kasten({ rein: 0.60, danach: 'rechts', z: [0.80, 0.845, 0.86, 0.878], durch: UEBER, weg: { raus: [-0.17, 0, -0.985] } }), klang: [0.12, 0.58, 0.835, 0.89], ansehen: schauen({ mag: { raus: [-0.17, 0, -0.985] } }), auch: ['vs300_f', 'vs300_s'], hebel: { ort: [0.0065, -0.042, 0.1155], weg: 0.037 }, lagen: { vorn: vorn(0.315, 0.053, 0.020), mag: mag(0.151, 0.013, -0.02), mag_lang: mag(0.156, 0.013, -0.06), hebel_r: HAKEN_R } });
const VG120 = gewehr({ grund: 'vg120', gewicht: 1.7, rueck: stoss(0.85, 60, 30, 60, 0.10), laden: kasten({ rein: 0.60, danach: 'selbst', z: [0.80, 0.82, 0.88, 0.95], weg: { tief: 0.10, kipp: 0.6 }, schlag: 1.2 }), klang: [0.12, 0.58, 0.77, 0.93], ansehen: schauen({ ohneMag: true }), auch: ['vg120_b'], mag: { um: [0.152, 0, 0.05] }, lagen: { vorn: vorn(0.33, 0.060, 0.026), mag: unten(0.155, 0.030, -0.068), mag_lang: unten(0.155, 0.030, -0.108) } });
const VB80 = gewehr({ grund: 'vb80', gewicht: 1.8, rueck: stoss(2.6, 250, 40, 110, 0.34), laden: kasten({ rein: 0.66, danach: 'selbst', hoch: [-0.060, 0.060, -0.230, 14, 34, -16], weg: { raus: [-1, 0, 0], tief: 0.13, tasche: [-0.10, 0.20, -0.36], kipp: 0.4 }, schlag: 1.2 }), klang: [0.13, 0.64, 0.80], ansehen: schauen({ ohneMag: true }), auch: ['vb80_x'], mag: { um: [-0.18, 0, 0.123] }, lagen: { vorn: faust(0.243, 0.022), mag: { an: 'magazin', nur: ['magazin'], bei: [-0.262, 0.030, 0.118], finger: [0.25, -0.75, 0.55], flaeche: [0.9, 0.1, -0.35] } } });
const HR58 = gewehr({ grund: 'hr58', ort: [0.066, -0.142, -0.380], dreh: [0.8, 1.4, -1.5], gewicht: 0.75, rueck: stoss(1.6, 330, 34, 90, 0.20), laden: {
    dauer: 1, waffe: [[0, ...NULL6], [0.08, -0.020, 0.030, 0.030, 12, 6, -8], [0.20, -0.036, 0.046, 0.030, 32, 10, -12], [0.32, -0.036, 0.040, 0.010, 40, 10, -14], [0.44, -0.040, -0.006, -0.030, 18, 9, -12], [0.60, -0.040, -0.010, -0.030, 16, 9, -11], [0.74, -0.030, 0.020, 0.010, 14, 8, -9], [0.84, -0.014, 0.020, 0.026, 8, 4, -5], [1, ...NULL6]],
    hand: [[0, 'vorn'], [0.02, 'vorn'], [0.095, 'lauf', [-0.03, -0.01, 0.0]], [0.215, 'lauf'], [0.345, 'tasche', [-0.04, 0, 0.03]], [0.39, 'tasche'], [0.475, 'lader', [-0.04, 0.04, 0.03]], [0.595, 'lader'], [0.695, 'lauf', [-0.05, 0.0, 0.0]], [0.835, 'lauf'], [0.96, 'vorn', [-0.02, -0.01, 0.02]], [1, 'vorn']],
    stoss: [[0.115, 0, 0.05, 0.05, 40, 0, 10], [0.235, 0, 0.12, 0.10, 60, 0, 0], [0.585, 0, -0.16, 0, -36, 0, 0], [0.815, 0, 0.36, -0.10, 80, 0, -20], [0.88, 0, 0, 0.05, 20, 0, 0]], kamera: [[0, 0, 0], [0.2, -0.8, 0.5], [0.32, -1.3, 0.6], [0.58, -1.1, 0.7], [0.82, 0.4, 0.1], [1, 0, 0]],
  }, klang: [0.105, 0.235, 0.50, 0.58, 0.805, 0.88], ansehen: { ...pistoleSchauen(false), dauer: 6.2, waffe: [[0, ...NULL6], [0.09, -0.040, 0.034, 0.040, 12, 30, -6], [0.25, -0.046, 0.036, 0.045, 10, 44, -10], [0.33, -0.046, 0.044, 0.050, 24, 6, 6], [0.40, -0.050, 0.064, 0.040, 22, -34, 40], [0.55, -0.052, 0.062, 0.045, 18, -42, 46], [0.65, -0.030, 0.050, 0.060, 22, 10, -8], [0.74, -0.036, 0.062, 0.070, 32, 11, -12], [0.82, -0.034, 0.060, 0.068, 30, 10, -11], [0.90, -0.016, 0.026, 0.030, 12, 5, -6], [1, ...NULL6]],
    hand: [[0, 'vorn'], [0.03, 'vorn'], [0.10, 'frei', [-0.03, -0.02, 0.02]], [0.55, 'frei'], [0.655, 'lauf', [-0.04, 0.0, 0.0]], [0.895, 'lauf'], [0.98, 'vorn', [-0.02, -0.01, 0.02]], [1, 'vorn']], clip: [[0, 0], [0.665, 0.09], [0.735, 0.205], [0.81, 0.205], [0.86, 0.09], [0.875, 0], [1, 0]], stoss: [[0.70, 0, 0.05, 0.05, 30, 0, 8], [0.862, 0, 0.3, -0.08, 70, 0, -18]] }, auch: ['hr58_k', 'hr58_l'], lagen: { vorn: beide(), lader: { an: 'teil', teil: 'patronen', nur: ['patronen'], bei: [0.030, 0.050, 0.104], finger: [0.25, -0.95, 0.05], flaeche: [0.92, 0.25, 0.10], wie: { fest: true, folgt: ZWICK } }, lauf: { ...vorn(0.215, 0.085, 0.016, { an: 'teil', teil: 'lauf' }) } } });
const HM32 = gewehr({ grund: 'hm32', gewicht: 1, rueck: stoss(0.8, 76, 26, 56, 0.11), laden: kasten({ rein: 0.64, danach: 'rechts', z: [0.80, 0.845, 0.86, 0.878], hoch: [-0.010, 0.040, 0.020, 8, 4, 10], weg: { raus: [0, 1, 0], tief: 0.075, tasche: [-0.08, 0.10, -0.42], kipp: 0.7 } }), klang: [0.12, 0.62, 0.835], ansehen: schauen({ ohneMag: true }), auch: ['hm32_l'], hebel: { ort: [0.1485, -0.036, 0.114], weg: 0.072 }, mag: { um: [0.194, 0.02, 0.111] }, lagen: { griff: schaft(0.068, 0.112), vorn: vorn(0.33, 0.088, 0.017), mag: { an: 'magazin', bei: [0.185, 0.130, 0.094], finger: [0.95, -0.2, 0.2], flaeche: [0, 0, 1] }, mag_trommel: { an: 'magazin', bei: [0.185, 0.095, 0.052], finger: [0.90, -0.40, 0.1], flaeche: [0, -0.1, 1] }, hebel_r: HAKEN_R } });
const HU38 = gewehr({ grund: 'hu38', gewicht: 1.1, rueck: stoss(1.8, 220, 30, 90, 0.26), laden: {
    dauer: 1, waffe: [[0, ...NULL6], [0.07, -0.046, 0.046, 0.010, 12, -10, 26], [0.62, -0.050, 0.050, 0.012, 13, -11, 29], [0.72, -0.010, 0.012, 0.014, 5, -2, 9], [0.80, -0.006, 0.006, 0.022, 8, -2, 11], [0.90, -0.004, 0.006, 0.010, 3, -1, 6], [1, ...NULL6]], hand: [[0, 'vorn'], [1, 'vorn']],
    rechts: [[0, 'griff'], [0.095, 'patrone', [0.05, -0.02, 0.02]], [0.655, 'patrone'], [0.735, 'buegel', [0.04, -0.01, 0.02]], [0.945, 'buegel'], [0.946, 'griff'], [1, 'griff']],
    stoss: [[0.165, 0, 0.03, 0, 6, 6, 8], [0.325, 0, 0.03, 0, 6, 6, 8], [0.48, 0, 0.03, 0, 6, 6, 8], [0.635, 0, 0.03, 0, 6, 6, 8], [0.80, 0, 0, 0.25, 30, 0, 10], [0.925, 0, 0, -0.3, -36, 0, -10]], kamera: [[0, 0, 0], [0.1, -0.9, -0.7], [0.62, -1.0, -0.8], [0.8, -0.3, -0.3], [1, 0, 0]],
  }, klang: [0.155, 0.315, 0.47, 0.625, 0.765, 0.875], ansehen: schauen({ ohneMag: true }), nach: repetiert(0.84, 0.28, 0.86, { auf: 0.44, zu: 0.88, rechts: [[0, 'buegel'], [1, 'buegel']] }), auch: ['hu38_j', 'hu38_l'], lagen: { griff: schaft(0.066, 0.110), vorn: vorn(0.31, 0.062, 0.018), patrone: { an: 'teil', teil: 'patrone', rechts: true, bei: [0.095, -0.040, 0.060], finger: [0.70, 0.55, 0.45], flaeche: [-0.3, 0.85, -0.3], wie: { fest: true, folgt: ZWICK } },
  buegel: { ...schaft(0.066, 0.110), an: 'teil', teil: 'hebel', gleich: 'griff' } } });
const HF16 = gewehr({ grund: 'hf16', gewicht: 1.15, rueck: stoss(2.4, 310, 44, 120, 0.34), laden: {
    dauer: 1, waffe: [[0, ...NULL6], [0.09, -0.020, 0.020, 0.020, 8, 3, -4], [0.21, -0.040, 0.044, 0.030, 24, 6, -4], [0.32, -0.040, 0.052, 0.030, 30, 6, -4], [0.45, -0.040, 0.034, 0.040, 20, 7, -5], [0.62, -0.040, 0.032, 0.040, 19, 7, -5], [0.74, -0.026, 0.026, 0.030, 14, 5, -4], [0.85, -0.010, 0.014, 0.016, 6, 2, -3], [1, ...NULL6]], hand: [[0, 'vorn'], [1, 'vorn']],
    rechts: [[0, 'griff'], [0.20, 'griff'], [0.35, 'tasche_r', [0.03, 0, 0.03]], [0.395, 'tasche_r'], [0.485, 'patronen', [0.04, 0.04, 0.03]], [0.625, 'patronen'], [0.735, 'griff', [0.04, 0.0, 0.03]], [1, 'griff']],
    stoss: [[0.130, 0, 0.05, 0.05, 30, 0, 6], [0.235, 0, 0.10, 0.12, 40, 0, 0], [0.61, 0, -0.10, -0.08, -24, 0, 0], [0.835, 0, 0.45, -0.10, 90, 0, -20]], kamera: [[0, 0, 0], [0.2, -0.9, 0.4], [0.32, -1.3, 0.4], [0.6, -1.0, 0.4], [0.84, 0.5, 0], [1, 0, 0]],
  }, klang: [0.12, 0.235, 0.52, 0.60, 0.825, 0.92, 0.955], ansehen: { ...schauen({ ohneMag: true }), dauer: 6.8, waffe: [[0, ...NULL6], [0.08, -0.060, 0.027, -0.02, 14, 25, -4], [0.25, -0.076, 0.035, -0.035, 15, 42, -11], [0.33, -0.060, 0.042, -0.02, 23, 8, 4], [0.40, -0.050, 0.070, -0.04, 30, -30, 50], [0.55, -0.055, 0.066, -0.035, 26, -35, 54], [0.65, -0.032, 0.034, 0.020, 16, 5, -3], [0.74, -0.040, 0.048, 0.030, 27, 6, -4], [0.82, -0.040, 0.046, 0.030, 26, 6, -4], [0.90, -0.016, 0.020, 0.016, 10, 3, -3], [1, ...NULL6]], clip: [[0, 0], [0.655, 0.10], [0.735, 0.212], [0.815, 0.212], [0.865, 0.10], [0.90, 0], [1, 0]], stoss: [[0.70, 0, 0.05, 0.05, 26, 0, 6], [0.865, 0, 0.4, -0.08, 80, 0, -18]] }, auch: ['hf16_k', 'hf16_l'], lagen: { griff: schaft(0.072, 0.110), griff_hf16_k: schaft(0.066, 0.110), vorn: vorn(0.285, 0.070, 0.031, { an: 'teil', teil: 'vorderschaft' }), patronen: { an: 'teil', teil: 'patronen', rechts: true, bei: [0.048, -0.040, 0.082], finger: [0.72, 0.62, 0.10], flaeche: [-0.25, 0.60, 0.72], nur: ['patronen'], wie: { fest: true, folgt: ZWICK } } } });
const HL90 = gewehr({ grund: 'hl90', gewicht: 1.3, rueck: stoss(2.7, 290, 34, 110, 0.34), laden: {
    dauer: 1, waffe: [[0, ...NULL6], [0.08, -0.004, 0.004, 0.014, 5, -2, 8], [0.18, -0.010, 0.010, 0.024, 9, -2, 10], [0.32, -0.030, 0.036, 0.034, 14, 4, 6], [0.46, -0.034, 0.040, 0.036, 14, 5, 4], [0.68, -0.034, 0.038, 0.036, 13, 5, 4], [0.77, -0.010, 0.012, 0.022, 8, -1, 9], [0.88, -0.004, 0.006, 0.010, 3, -1, 6], [1, ...NULL6]], hand: [[0, 'vorn'], [1, 'vorn']],
    rechts: [[0, 'buegel'], [0.205, 'buegel'], [0.355, 'tasche_r', [0.03, 0, 0.03]], [0.39, 'tasche_r'], [0.475, 'patrone', [0.04, 0.04, 0.03]], [0.675, 'patrone'], [0.765, 'buegel', [0.04, 0, 0.03]], [0.915, 'buegel'], [0.916, 'griff'], [1, 'griff']],
    stoss: [[0.155, 0, 0, 0.18, 26, 0, 8], [0.235, 0, 0.05, 0.10, 20, 0, 0], [0.66, 0, 0, -0.14, -16, 0, 0], [0.865, 0, 0.1, -0.3, -40, 0, -10]], kamera: [[0, 0, 0], [0.2, -0.6, -0.3], [0.45, -1.0, 0.3], [0.66, -0.9, 0.3], [0.87, 0.3, -0.1], [1, 0, 0]],
  }, klang: [0.09, 0.235, 0.62, 0.815, 0.945], ansehen: { ...schauen({ ohneMag: true }), dauer: 6.8, waffe: [[0, ...NULL6], [0.08, -0.060, 0.027, -0.02, 14, 25, -4], [0.25, -0.076, 0.035, -0.035, 15, 42, -11], [0.33, -0.060, 0.042, -0.02, 23, 8, 4], [0.40, -0.050, 0.070, -0.04, 30, -30, 50], [0.55, -0.055, 0.066, -0.035, 26, -35, 54], [0.65, -0.024, 0.024, 0.020, 12, 3, 2], [0.74, -0.030, 0.032, 0.030, 15, 4, 3], [0.82, -0.030, 0.031, 0.030, 15, 4, 3], [0.90, -0.012, 0.014, 0.016, 6, 1, 3], [1, ...NULL6]], rechts: [[0, 'buegel'], [1, 'buegel']], clip: [[0, 0], [0.655, 0.07], [0.735, 0.176], [0.815, 0.176], [0.865, 0.07], [0.90, 0], [1, 0]], stoss: [[0.72, 0, 0, 0.15, 24, 0, 8], [0.875, 0, 0.1, -0.25, -36, 0, -10]] }, auch: ['hl90_s', 'hl90_l'], lagen: { griff: schaft(0.062, 0.112), vorn: vorn(0.34, 0.063, 0.019), patrone: { an: 'teil', teil: 'patrone', rechts: true, bei: [0.115, -0.038, 0.088], finger: [0.75, 0.55, 0.30], flaeche: [-0.2, 0.85, 0.3], nur: ['patrone'], wie: { fest: true, folgt: ZWICK } },
  buegel: { ...schaft(0.062, 0.112), an: 'teil', teil: 'hebel', gleich: 'griff' } } });
const HG75 = gewehr({ grund: 'hg75', gewicht: 1.8, rueck: stoss(1.0, 82, 34, 70, 0.12), laden: kasten({ rein: 0.60, danach: 'rechts', z: [0.79, 0.845, 0.862, 0.885], durch: UEBER, hoch: [-0.020, 0.010, 0.030, -4, 6, -10], weg: { raus: [0, 0.25, 1], tief: 0.05, tasche: [-0.10, 0.24, -0.40], kipp: 0.5 }, schlag: 1.2 }), klang: [0.12, 0.58, 0.80, 0.84], ansehen: schauen({ ohneMag: true }), auch: ['hg75_f', 'hg75_l'], hebel: { ort: [0.054, -0.047, 0.1075], weg: 0.08 }, mag: { teile: ['teller'], um: [0.17, 0, 0.15] }, lagen: { vorn: vorn(0.34, 0.069, 0.026), mag: { an: 'magazin', nur: ['teller'], bei: [0.165, 0.125, 0.130], finger: [0.25, -0.95, 0.1], flaeche: [0, 0, 1] }, hebel_r: HAKEN_R } });

export const ICH_WAFFEN: Record<string, IchWaffe> = { KP29, KM24, KA68, KF12, KS86, KG86, KE40, VL15, VM35, VA60, VF90, VS300, VG120, VB80, HR58, HR58L: HR58, HM32, HM32L: HM32, HU38, HU38L: HU38, HF16, HF16L: HF16, HL90, HL90L: HL90, HG75, HG75L: HG75 };
