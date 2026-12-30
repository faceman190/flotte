import type { GearDef } from './gear';
import type { Platz } from '../game/figur';

// =====================================================================================
// Rüstungen, Rucksäcke und Kleidung der eigenen Hersteller (docs/ausruestung.md): TORNHAGEN (Raumrüstungen, Feldrucksäcke), HALVORSUND (leichter
// Raumanzug, Hartschalen) und OSTRIEG (Lederjacken, Mäntel, Ponchos, Helme). Die Modelle packt scripts/build-ausruestung.mjs; dort stehen dieselben Kennungen.
// =====================================================================================

/** Platz an der Figur je Teil (ergänzt FIGUR_TEILE, game/figur.ts) */
const satz = (k: string): Record<string, Platz> => ({ [k + '_helm']: 'helm', [k + '_weste']: 'weste', [k + '_anzug']: 'overall', [k + '_handschuh']: 'handschuh', [k + '_stiefel']: 'stiefel', [k + '_rucksack']: 'rucksack' });
export const AR_TEILE: Record<string, Platz> = {
  ...satz('pa12'), ...satz('pa30'), ...satz('lr7'),
  rs15: 'rucksack', rs40: 'rucksack', rs90: 'rucksack', lg120: 'rucksack', tr20: 'rucksack', tr55: 'rucksack',
  og_a_anzug: 'overall', og_a_stiefel: 'stiefel',
  og_b_helm: 'helm', og_b_anzug: 'overall', og_b_handschuh: 'handschuh',
  og_c_helm: 'helm', og_c_anzug: 'overall', og_c_handschuh: 'handschuh', og_c_stiefel: 'stiefel',
  og_d_helm: 'helm', og_d_anzug: 'overall', og_d_handschuh: 'handschuh', og_d_stiefel: 'stiefel',
  og_e_helm: 'helm', og_e_anzug: 'overall', og_e_handschuh: 'handschuh', og_e_stiefel: 'stiefel',
};
/** Helme, unter denen vom Kopf nichts zu sehen ist: Er wird ausgeblendet, damit Nase, Bart und Ohren jeder Figur darunter Platz haben */
export const AR_ZU = new Set(['pa12_helm', 'pa30_helm', 'og_b_helm', 'og_c_helm', 'og_e_helm']);
/** Waffe in der Halterung: so viel weiter vom Körper weg, [am Rücken, am Oberschenkel] in Metern (figur.ts HALTER_TIEFE) */
export const AR_HALTER: Record<string, [number, number]> = {
  pa12_weste: [0.11, 0], pa30_weste: [0.14, 0], lr7_weste: [0.09, 0], pa12_anzug: [0.02, 0.05], pa30_anzug: [0.03, 0.07], lr7_anzug: [0.02, 0.04],
  og_a_anzug: [0.03, 0.03], og_b_anzug: [0.05, 0.05], og_c_anzug: [0.05, 0.07], og_d_anzug: [0.08, 0.04], og_e_anzug: [0.05, 0.06],
};

// linie: Hersteller; der Ausrüster der Bastion führt alles davon, andere Läden nur eine Auswahl (inventory.ts gearStock)
const T = 'tornhagen', H = 'halvorsund', O = 'ostrieg';
const g = (d: Omit<GearDef, 'img'>): GearDef => ({ shop: 1, img: 'aus_' + d.teil, ...d });
export const AR_GEAR = {
  // ----- TORNHAGEN PA-12: Raumrüstung -----
  helm_pa12: g({ n: 'Raumhelm PA-12', kind: 'helm', rar: 2, val: 2600, desc: 'Druckhelm von Tornhagen mit dunklem Visier, zwei Lampen und Atemfilter. Dicht im Vakuum.', st: { schutz: 15 }, teil: 'pa12_helm', vakuum: true, linie: T }),
  weste_pa12: g({ n: 'Brustpanzer PA-12', kind: 'weste', rar: 2, val: 2700, desc: 'Brust, Bauch und Rücken aus geschichtetem Stahl. Am besten über dem Anzug PA-12.', st: { schutz: 17 }, teil: 'pa12_weste', linie: T }),
  anzug_pa12: g({ n: 'Raumanzug PA-12', kind: 'anzug', rar: 2, val: 4900, desc: 'Druckfester Anzug mit Platten an Schultern, Armen und Beinen. Das Arbeitspferd von Tornhagen.', st: { schutz: 26, tempo: -2 }, teil: 'pa12_anzug', vakuum: true, linie: T }),
  hand_pa12: g({ n: 'Panzerhandschuhe PA-12', kind: 'handschuh', rar: 1, val: 560, desc: 'Handrücken und jedes Fingerglied einzeln gepanzert.', st: { schutz: 4 }, teil: 'pa12_handschuh', linie: T }),
  stiefel_pa12: g({ n: 'Raumstiefel PA-12', kind: 'stiefel', rar: 1, val: 980, desc: 'Schwere Stiefel mit Knöchelschutz und griffiger Sohle.', st: { schutz: 6 }, teil: 'pa12_stiefel', linie: T }),
  ruck_pa12: g({ n: 'Lebenserhaltung PA-12', kind: 'rucksack', rar: 1, val: 850, desc: 'Zwei Tanks und Schläuche, dazu ein kleines Fach. Gehört zur Rüstung PA-12.', st: { plaetze: 5 }, teil: 'pa12_rucksack', linie: T }),
  // ----- TORNHAGEN PA-30: schwere Pionierrüstung -----
  helm_pa30: g({ n: 'Schlitzvisier PA-30', kind: 'helm', rar: 2, val: 3900, desc: 'Schmaler Sehschlitz, dicker Stahl. Für Leute, die als Erste durch die Tür gehen.', st: { schutz: 19 }, teil: 'pa30_helm', vakuum: true, linie: T }),
  weste_pa30: g({ n: 'Brustpanzer PA-30', kind: 'weste', rar: 3, val: 5200, desc: 'Geschichtete Brustplatte mit Nackenschutz. Schwer, aber kaum zu durchschlagen.', st: { schutz: 24, tempo: -2 }, teil: 'pa30_weste', linie: T }),
  anzug_pa30: g({ n: 'Pionierrüstung PA-30', kind: 'anzug', rar: 3, val: 8400, desc: 'Dicke Schultern, Dämpfer an den Beinen, Fackeln am Arm. Der große Bruder der PA-12.', st: { schutz: 34, tempo: -7 }, teil: 'pa30_anzug', vakuum: true, linie: T }),
  hand_pa30: g({ n: 'Panzerhandschuhe PA-30', kind: 'handschuh', rar: 2, val: 980, desc: 'Lange Stulpen, schwere Knöchelplatten.', st: { schutz: 6 }, teil: 'pa30_handschuh', linie: T }),
  stiefel_pa30: g({ n: 'Pionierstiefel PA-30', kind: 'stiefel', rar: 2, val: 1650, desc: 'Damit steht man auch im Rückstoß sicher.', st: { schutz: 9, tempo: -1 }, teil: 'pa30_stiefel', linie: T }),
  ruck_pa30: g({ n: 'Kühlmodul PA-30', kind: 'rucksack', rar: 1, val: 1100, desc: 'Lüfter und Auspuffrohre halten die Rüstung kühl. Wenig Platz für Gepäck.', st: { plaetze: 4 }, teil: 'pa30_rucksack', linie: T }),
  // ----- HALVORSUND LR-7: leichter Raumanzug -----
  helm_lr7: g({ n: 'Sichtkuppel LR-7', kind: 'helm', rar: 2, val: 2800, desc: 'Große Kuppel mit freiem Blick nach allen Seiten. Dicht im Vakuum.', st: { schutz: 12 }, teil: 'lr7_helm', vakuum: true, linie: H }),
  weste_lr7: g({ n: 'Brustschale LR-7', kind: 'weste', rar: 2, val: 2300, desc: 'Leichte Schalen und bewegliche Lamellen am Bauch.', st: { schutz: 12, tempo: 1 }, teil: 'lr7_weste', linie: H }),
  anzug_lr7: g({ n: 'Raumanzug LR-7', kind: 'anzug', rar: 2, val: 5400, desc: 'Der leichte Anzug für Piloten und Aufklärer. Schützt weniger, läuft schneller.', st: { schutz: 20, tempo: 5 }, teil: 'lr7_anzug', vakuum: true, linie: H }),
  hand_lr7: g({ n: 'Handschuhe LR-7', kind: 'handschuh', rar: 1, val: 600, desc: 'Schlank genug für Schalter und Abzug.', st: { schutz: 3, tempo: 1 }, teil: 'lr7_handschuh', linie: H }),
  stiefel_lr7: g({ n: 'Stiefel LR-7', kind: 'stiefel', rar: 1, val: 1150, desc: 'Leichte Stiefel mit federnder Sohle.', st: { schutz: 4, tempo: 4 }, teil: 'lr7_stiefel', linie: H }),
  ruck_lr7: g({ n: 'Sprungmodul LR-7', kind: 'rucksack', rar: 2, val: 3700, desc: 'Zwei Tanks, Düsen und Leitflächen: freies Fliegen im Außenbordeinsatz.', st: { plaetze: 4 }, teil: 'lr7_rucksack', duesen: true, linie: H }),
  // ----- Rucksäcke -----
  ruck_rs15: g({ n: 'Sturmgepäck RS-15', kind: 'rucksack', rar: 0, val: 620, desc: 'Fünfzehn Liter, eng am Rücken. Für kurze Einsätze.', st: { plaetze: 8 }, teil: 'rs15', linie: T }),
  ruck_rs40: g({ n: 'Feldrucksack RS-40', kind: 'rucksack', rar: 1, val: 1700, desc: 'Vierzig Liter, Seitentaschen und eine Rolle obenauf.', st: { plaetze: 13, tempo: -1 }, teil: 'rs40', linie: T }),
  ruck_rs90: g({ n: 'Expeditionsrucksack RS-90', kind: 'rucksack', rar: 2, val: 4600, desc: 'Neunzig Liter für Wochen im Freien. Man spürt ihn bei jedem Schritt.', st: { plaetze: 19, tempo: -5 }, teil: 'rs90', linie: T }),
  ruck_lg120: g({ n: 'Lastengestell LG-120', kind: 'rucksack', rar: 2, val: 5600, desc: 'Gestell mit festen Kisten. Trägt am meisten und bremst am stärksten.', st: { plaetze: 23, tempo: -9 }, teil: 'lg120', linie: T }),
  ruck_tr20: g({ n: 'Hartschale TR-20', kind: 'rucksack', rar: 1, val: 950, desc: 'Flache, wasserdichte Schale von Halvorsund.', st: { plaetze: 9 }, teil: 'tr20', linie: H }),
  ruck_tr55: g({ n: 'Hartschale TR-55', kind: 'rucksack', rar: 2, val: 2900, desc: 'Dehnbare Schale mit Leuchtstreifen und Sauerstoffflasche.', st: { plaetze: 15, tempo: -2 }, teil: 'tr55', linie: H }),
  // ----- OSTRIEG: Kleidung für draußen -----
  anzug_lj4: g({ n: 'Lederjacke LJ-4', kind: 'anzug', rar: 1, val: 690, desc: 'Abgewetzte Lederjacke über dem Hemd, feste Hose in den Stiefeln.', st: { schutz: 6, tempo: 2 }, teil: 'og_a_anzug', linie: O }),
  stiefel_sb3: g({ n: 'Schnürstiefel SB-3', kind: 'stiefel', rar: 0, val: 340, desc: 'Hohe Lederstiefel, bis oben geschnürt.', st: { schutz: 3, tempo: 2 }, teil: 'og_a_stiefel', linie: O }),
  helm_mk3: g({ n: 'Glatthelm MK-3', kind: 'helm', rar: 2, val: 1700, desc: 'Glatte Stahlschale ohne Gesicht. Nur zwei rote Augen sehen zurück.', st: { schutz: 11 }, teil: 'og_b_helm', linie: O }),
  anzug_lm9: g({ n: 'Ledermantel LM-9', kind: 'anzug', rar: 2, val: 2100, desc: 'Langer Mantel mit Weste und Gurtzeug. So kommt man ungefragt durch jede Bar.', st: { schutz: 11, handel: 1 }, teil: 'og_b_anzug', linie: O }),
  hand_hs5: g({ n: 'Lederstulpen HS-5', kind: 'handschuh', rar: 1, val: 280, desc: 'Lederhandschuhe mit geschnürten Unterarmen.', st: { schutz: 2 }, teil: 'og_b_handschuh', linie: O }),
  helm_gm5: g({ n: 'Kapuze mit Maske GM-5', kind: 'helm', rar: 1, val: 820, desc: 'Kapuze, runde Schutzbrille und Atemmaske gegen Staub und Gas.', st: { schutz: 6, abbau: 2 }, teil: 'og_c_helm', linie: O }),
  anzug_kw7: g({ n: 'Langweste KW-7', kind: 'anzug', rar: 2, val: 1600, desc: 'Lange, geflickte Weste mit Schulterplatten, Patronengurt und vielen Taschen.', st: { schutz: 10, abbau: 3 }, teil: 'og_c_anzug', linie: O }),
  hand_hs6: g({ n: 'Blechstulpen HS-6', kind: 'handschuh', rar: 1, val: 360, desc: 'Feste Handschuhe, dazu Stulpen aus altem Blech.', st: { schutz: 3 }, teil: 'og_c_handschuh', linie: O }),
  stiefel_sb3r: g({ n: 'Schrottlerstiefel SB-3 R', kind: 'stiefel', rar: 0, val: 360, desc: 'Rostbraune Schnürstiefel mit dicker Sohle.', st: { schutz: 4 }, teil: 'og_c_stiefel', linie: O }),
  helm_sh8: g({ n: 'Kurierhelm SH-8', kind: 'helm', rar: 1, val: 940, desc: 'Halbschale mit breiter Brille, Funk am Ohr und Tuch vor dem Gesicht.', st: { schutz: 7, tempo: 1 }, teil: 'og_d_helm', linie: O }),
  anzug_po6: g({ n: 'Regenponcho PO-6', kind: 'anzug', rar: 1, val: 1300, desc: 'Gewachster Poncho, Kuriertasche und Kartenrolle. Hält jeden Sturm ab.', st: { schutz: 7, tempo: 4 }, teil: 'og_d_anzug', linie: O }),
  hand_hs8: g({ n: 'Wickelhandschuhe HS-8', kind: 'handschuh', rar: 0, val: 220, desc: 'Griffige Handschuhe, die Unterarme mit Stoffband umwickelt.', st: { schutz: 2, tempo: 1 }, teil: 'og_d_handschuh', linie: O }),
  stiefel_sb3g: g({ n: 'Kurierstiefel SB-3 G', kind: 'stiefel', rar: 0, val: 380, desc: 'Eingelaufene Schnürstiefel für lange Wege.', st: { schutz: 3, tempo: 3 }, teil: 'og_d_stiefel', linie: O }),
  helm_vh2: g({ n: 'Visierhelm VH-2', kind: 'helm', rar: 2, val: 2000, desc: 'Schwarzer Klapphelm mit bernsteinfarbenem Sehschlitz.', st: { schutz: 13 }, teil: 'og_e_helm', linie: O }),
  anzug_lj7: g({ n: 'Steppjacke LJ-7', kind: 'anzug', rar: 2, val: 2400, desc: 'Gesteppte Lederjacke mit Stehkragen, halbem Umhang und Holstergurt.', st: { schutz: 13, tempo: 1 }, teil: 'og_e_anzug', linie: O }),
  hand_hs7: g({ n: 'Panzerstulpen HS-7', kind: 'handschuh', rar: 1, val: 460, desc: 'Lederhandschuhe mit schwarzen Unterarmplatten.', st: { schutz: 4 }, teil: 'og_e_handschuh', linie: O }),
  stiefel_sb3s: g({ n: 'Jägerstiefel SB-3 S', kind: 'stiefel', rar: 1, val: 480, desc: 'Schwarze Schnürstiefel mit roten Kappen.', st: { schutz: 4, tempo: 1 }, teil: 'og_e_stiefel', linie: O }),
} satisfies Record<string, GearDef>;
