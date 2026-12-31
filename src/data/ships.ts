// Schiffsklassen: jede Klasse hat eigene Grundwerte; Ausbaustufen wirken prozentual darauf
export interface ShipClass {
  n: string; role: string; price: number; desc: string;
  hull: number; shield: number; speed: number; acc: number; turn: number;
  cargo: number; ammo: number; rockets: number; dmg: number;
  laser: number;        // Förderleistung als Faktor (0 = kein Bergbaulaser)
  beams: number;        // Anzahl Laserstrahlen
  laserRange: number; heat: number;
  scan: number; charges: number; drones: number;
  radius: number;       // Kollisionsradius
  camUp: number; camBack: number; // Kameraposition hinter dem Schiff
  upMul: number;        // Kostenfaktor für Ausbauten
  col: number;          // Markierungsfarbe
  model: string; len: number; // 3D-Modell (models/) und Länge in Metern
  bolt?: 'segler';      // eigenes Geschoss der Bordkanonen (game/bolts.ts)
  legendaer?: boolean;  // nicht käuflich und nicht verkäuflich; wer es haben darf: game/fleet.ts legendeFrei
}

export const SHIPS = {
  // Eigenes Modell (asset-src/neu/milan, Blender-Skripte, docs/milan.md): 15,8 × 11,6 × 4,3 m, einsitziger leichter Jäger mit Blasenkanzel,
  // Seiteneinläufen, einziehbarem Fahrwerk, Bordleiter und Frachtfach für eine Normkiste im Rückengrat. Startschiff seit 2026-11-25 (ersetzt die Venom).
  milan: {
    n: 'Milan', role: 'Leichter Jäger', price: 0, desc: 'Leichter Jäger der Bastion: wendig, zwei Kanonen, zwei Flugkörper, ein Werkzeuglaser unter dem Kinn und ein Frachtfach für zwei Normkisten. Das Schiff, auf dem jeder Pilot anfängt.',
    hull: 115, shield: 45, speed: 290, acc: 530, turn: 1.05, cargo: 20, ammo: 300, rockets: 2, dmg: 1,
    laser: 1, beams: 1, laserRange: 220, heat: 1, scan: 1300, charges: 0, drones: 0, radius: 6.5, camUp: 6, camBack: 23, upMul: 1, col: 0xd8892a, model: 'Milan', len: 15.82,
  },
  // Eigenes Modell (asset-src/neu/dohle, Blender-Skripte, docs/dohle.md): 16,7 × 8,2 × 5,5 m, kleiner einsitziger Frachter mit Rundumverglasung,
  // Tür mit Treppe, Laderaum mit Heckrampe (Paletten und Kisten stehen sichtbar darin), Gondeln an Pylonen, Fahrwerk in seitlichen Wülsten.
  // Der Frachter für Einsteiger, das Gegenstück zum Milan (seit 2026-11-25).
  dohle: {
    n: 'Dohle', role: 'Kleiner Frachter', price: 1500, desc: 'Kleiner einsitziger Frachter: Laderaum mit Heckrampe für Paletten und Kisten, Tür mit Treppe, zwei Gondeln, Werkzeuglaser unter dem Kinn. Gutmütig, aber kaum bewaffnet. Für den Einstieg in den Handel.',
    hull: 150, shield: 40, speed: 235, acc: 400, turn: 0.75, cargo: 60, ammo: 200, rockets: 0, dmg: 0.6,
    laser: 0.7, beams: 1, laserRange: 200, heat: 1, scan: 1400, charges: 0, drones: 0, radius: 8.5, camUp: 8, camBack: 30, upMul: 1.05, col: 0xd8a02a, model: 'Dohle', len: 16.7,
  },
  // Eigenes Modell (asset-src/neu/elster, Blender-Skripte, docs/elster.md), Fassung 2: 23,1 × 8,5 × 6,6 m, runder Rumpf mit Glaskuppel, Kugel-
  // Bergbaulaser unter dem Kinn, vier Erzkanister in Rundklammern, Manteltriebwerke; Fernmodell ElsterFern
  elster: {
    n: 'Elster', role: 'Prospektor', price: 3200, desc: 'Kleines Bergbauschiff mit starkem Laser unter dem Kinn, vier Erzkanistern, weitreichendem Scanner und Sprengladungen. Schwach bewaffnet.',
    hull: 140, shield: 35, speed: 235, acc: 430, turn: 0.85, cargo: 70, ammo: 200, rockets: 2, dmg: 0.7,
    laser: 1.7, beams: 1, laserRange: 270, heat: 0.85, scan: 1900, charges: 4, drones: 0, radius: 8, camUp: 12, camBack: 38, upMul: 1.15, col: 0x3fb7a0, model: 'Elster', len: 23.1,
  },
  // Modell: „Arrow Carbine Spaceship“ (CGTrader, Royalty-Free), maßstabsgetreu 93 m, mit begehbaren Innenräumen
  pfeil: {
    n: 'Pfeil', role: 'Langstreckenkreuzer', price: 45000, desc: 'Großer Allzweck-Kreuzer mit Wohndeck, Frachtraum und Cockpit. Kräftig, gut gepanzert, mit Bergbaulaser und Drohne. Innen begehbar.',
    hull: 400, shield: 160, speed: 240, acc: 360, turn: 0.7, cargo: 220, ammo: 450, rockets: 6, dmg: 1.2,
    laser: 1.2, beams: 1, laserRange: 300, heat: 0.9, scan: 2000, charges: 4, drones: 1, radius: 22, camUp: 46, camBack: 150, upMul: 2, col: 0xff8a2a, model: 'Pfeil', len: 93,
  },
  // Eigenes Modell (asset-src/neu/kormoran, Blender-Skripte, docs/kormoran.md): 46 × 34 × 8 m, innen begehbar
  kormoran: {
    n: 'Kormoran', role: 'Korvette', price: 26000, desc: 'Schwere Korvette mit Laderaum und Heckrampe, drei Kabinen, Sanität, Messe und Technik. Zwei Kanonen, Rückenturm, sechs Flugkörper. Innen begehbar.',
    hull: 330, shield: 130, speed: 250, acc: 400, turn: 0.75, cargo: 150, ammo: 450, rockets: 6, dmg: 1.35,
    laser: 0, beams: 0, laserRange: 0, heat: 1, scan: 1700, charges: 0, drones: 0, radius: 15, camUp: 24, camBack: 78, upMul: 1.7, col: 0x4a86d8, model: 'Kormoran', len: 46,
  },
  // Eigenes Modell (asset-src/neu/kranich, Blender-Skripte, docs/kranich.md): 32,1 × 15,1 × 8 m, Mehrzweckschiff für zwei (seit 2026-11-26).
  // Laderaum mit Heckrampe (ein Wiesel passt hinein), Technik mit Energiekern, Wohnteil mit Kojen, Kombüse und Waschzelle, volles Cockpit im Modell.
  // Antrieb: zwei Haupttriebwerke, vier Hubdüsen unten (senkrechter Start), zehn Steuerdüsenblöcke; alles innen begehbar.
  kranich: {
    n: 'Kranich', role: 'Mehrzweckschiff', price: 14500, desc: 'Mehrzweckschiff für zwei: Laderaum mit Heckrampe für einen Wiesel und Kisten, Kabine mit Kojen, Kombüse, Technik mit Energiekern und ein Cockpit mit Rundumsicht. Hubdüsen für senkrechte Starts, Steuerdüsen für feines Manövrieren, starker Scanner auf dem Rücken. Innen begehbar.',
    hull: 240, shield: 105, speed: 262, acc: 470, turn: 0.86, cargo: 110, ammo: 400, rockets: 4, dmg: 1.15,
    laser: 0, beams: 0, laserRange: 0, heat: 1, scan: 2100, charges: 0, drones: 0, radius: 11, camUp: 14, camBack: 52, upMul: 1.4, col: 0x8fc0d8, model: 'Kranich', len: 32.12,
  },
  // Eigenes Modell (asset-src/neu/moewe, Blender-Skripte, docs/moewe.md): 36,88 × 26,8 × 12,2 m, Fahrzeugtransporter (seit 2026-11-26).
  // Durchfahrt-Laderaum für zwei Dachs (Bugtor mit Haube und Bugrampe, Heckrampe in der Schräge), Treppe hinauf in die Kabine mit sechs Sitzen,
  // Cockpit im Aufbau mit großer Frontscheibe; vier schwere Landebeine, zwei Mantelrotoren an den Flügelspitzen, zwei Heckrotoren, Hubdüsen.
  moewe: {
    n: 'Möwe', role: 'Fahrzeugtransporter', price: 30500, desc: 'Schwerer Fahrzeugtransporter: Laderaum zum Durchfahren für zwei Dachs, Bugtor mit Haube und Rampe, Heckrampe, Kistenbahnen an den Wänden. Eine Treppe führt in die Kabine mit sechs Sitzen und ins Cockpit mit großer Frontscheibe. Mantelrotoren und Hubdüsen für senkrechte Starts, vier schwere Landebeine. Innen begehbar.',
    hull: 420, shield: 150, speed: 205, acc: 330, turn: 0.6, cargo: 260, ammo: 300, rockets: 0, dmg: 0.9,
    laser: 0, beams: 0, laserRange: 0, heat: 1, scan: 1500, charges: 0, drones: 0, radius: 15, camUp: 20, camBack: 70, upMul: 1.6, col: 0xd8d2c4, model: 'Moewe', len: 36.88,
  },
  // Eigenes Modell (asset-src/neu/harpyie, Blender-Skripte, docs/harpyie.md): 37,57 × 19,7 × 10,2 m, schweres Landungsschiff (seit 2026-11-26).
  // Eigener Entwurf nach Bildern eines Landungsschiffs aus einem anderen Spiel (nicht kopiert): Truppenraum mit zwölf Sitzen und Heckrampe, Oberdeck (Kojen, Messe, Schützenplatz), Waffenkammer, Technikraum,
  // seitliche Panzerwülste mit Fahrwerk, Kanzelbuckel, Profilflügel, Rückenturm, vier schwenkbare Triebwerksgondeln.
  harpyie: {
    n: 'Harpyie', role: 'Landungsschiff', price: 38000, desc: 'Schweres, gepanzertes Landungsschiff: Truppenraum mit zwölf Klappsitzen und Heckrampe, Stellplatz für einen Dachs. Darüber ein Mannschaftsdeck mit Kojen, Messe, Kombüse und Schützenplatz, darunter Waffenkammer und Technikraum. Rückenturm mit Doppelrohr, Kinnkanonen, Raketenbehälter. Vier schwenkbare Triebwerksgondeln für senkrechte Starts. Innen begehbar.',
    hull: 480, shield: 180, speed: 230, acc: 380, turn: 0.68, cargo: 140, ammo: 600, rockets: 8, dmg: 1.3,
    laser: 0, beams: 0, laserRange: 0, heat: 1, scan: 1600, charges: 0, drones: 0, radius: 14, camUp: 18, camBack: 64, upMul: 1.5, col: 0x3c3f44, model: 'Harpyie', len: 37.57,
  },
  // Eigenes Modell (Projekt expedition-tern/vesper, Export asset-src/neu/vesper, EINBAU.md): 36,6 × 18,6 × 6,8 m, Reiseyacht (seit 2026-12-02).
  // Zwei flache Schalen mit Glasband, geschlossener Glasbug, Salon mit Oberlicht, zwei Suiten mit Bad, Heckfoyer mit Rampe, zwei Ausleger;
  // vier Triebwerke, vier Hubdüsen, zwölf Gruppen Steuerdüsen; innen begehbar. Spielwerte vorläufig (Vorschlag aus EINBAU.md).
  vesper: {
    n: 'Vesper', role: 'Reiseyacht', price: 52000, desc: 'Schnelle Reiseyacht für zwei Piloten und vier Gäste: Kanzel mit Glasbug, Salon mit Oberlicht, zwei Suiten mit Bad, Heckrampe. Kaum bewaffnet, dafür schnell, mit starkem Schild und weitem Scanner. Innen begehbar.',
    hull: 230, shield: 180, speed: 300, acc: 450, turn: 0.78, cargo: 40, ammo: 150, rockets: 0, dmg: 0.6,
    laser: 0, beams: 0, laserRange: 0, heat: 1, scan: 2400, charges: 0, drones: 0, radius: 13, camUp: 15, camBack: 60, upMul: 1.9, col: 0xc9a14a, model: 'Vesper', len: 36.62,
  },
  // Eigenes Modell (Projekt expedition-tern/neuntoeter, Export asset-src/neu/neuntoeter, EINBAU.md): 19,3 m lang, 26,1 m Spannweite (gelandet geklappt 16,8 m), 6,3 m hoch.
  // Kampfkanonenboot für zwei: Kanzel mit zwei Plätzen hintereinander, Mannschaftsraum, Technikgang, Laderaum mit zweiteiliger Heckrampe;
  // Kinnturm, zwei schwere Kanonen, Flügelkanonen, Raketen. Innen begehbar trotz unter 30 m Länge (KLEIN_BEGEHBAR). Spielwerte vorläufig.
  neuntoeter: {
    n: 'Neuntöter', role: 'Kanonenboot', price: 29500, desc: 'Schweres, gepanzertes Kanonenboot für zwei Personen: Kinnturm mit Drehrohrkanone, zwei schwere Kanonen, Flügelkanonen und Raketenträger. Rahmenkanzel mit zwei Plätzen hintereinander, dahinter Kojen, Kombüse, Technikgang und ein kleiner Laderaum mit Heckrampe. Die Außenflügel klappen beim Landen ein. Innen begehbar.',
    hull: 380, shield: 150, speed: 250, acc: 450, turn: 0.8, cargo: 30, ammo: 800, rockets: 12, dmg: 1.75,
    laser: 0, beams: 0, laserRange: 0, heat: 1, scan: 1700, charges: 0, drones: 0, radius: 10, camUp: 11, camBack: 42, upMul: 1.6, col: 0x5b6470, model: 'Neuntoeter', len: 19.31,
  },
  // Eigenes Modell (asset-src/neu/mauersegler, Blender-Skripte, docs/mauersegler.md): 16,5 × 12 × 3,8 m, Abfangjäger aus blankem Metall mit zwei
  // großen Gondeln an den Flügelenden (Ringspaltdüsen um einen Nadelkegel), Blasenkanzel mit Suchkuppel dahinter, Landebeine in den Gondelhüllen (30.12.2026)
  mauersegler: {
    n: 'Mauersegler', role: 'Abfangjäger', price: 0, legendaer: true, bolt: 'segler', desc: 'Legendärer Einsitzer aus blankem Metall, schneller als alles, was eine Werft baut. Zwei Spulenkanonen SK-20 und vier Schwarmraketen SR-5: Jede zerfällt vor dem Ziel in fünf kleine Segler. Kaum Panzerung, kaum Fracht. Zu kaufen gibt es ihn nirgends.',
    hull: 145, shield: 120, speed: 320, acc: 620, turn: 1.15, cargo: 10, ammo: 480, rockets: 4, dmg: 1.4,
    laser: 0.8, beams: 1, laserRange: 200, heat: 1, scan: 1900, charges: 0, drones: 0, radius: 7, camUp: 6, camBack: 24, upMul: 1.45, col: 0xd8a52a, model: 'Mauersegler', len: 16.52,
  },
  // Eigenes Modell (asset-src/neu/wuerger, Blender-Skripte, docs/wuerger.md): 24,8 × 26,2 × 5 m, einsitzig, kein Innenraum
  wuerger: {
    n: 'Würger', role: 'Schwerer Jäger', price: 16000, desc: 'Einsitziger schwerer Jäger der Bastion: Schienenkanone unter dem Rumpf, zwei Flügelkanonen, vier Flugkörper, dicke Panzerung. Kaum Fracht, kein Bergbau.',
    hull: 260, shield: 110, speed: 275, acc: 510, turn: 0.9, cargo: 18, ammo: 600, rockets: 4, dmg: 1.85,
    laser: 0, beams: 0, laserRange: 0, heat: 1, scan: 1500, charges: 0, drones: 0, radius: 10, camUp: 11, camBack: 40, upMul: 1.5, col: 0xc8282a, model: 'Wuerger', len: 24.8,
  },
  // Eigenes Modell (asset-src/neu/wisent, Blender-Skripte, docs/wisent.md): 83 × 66 × 20 m, Brücke, Mannschaftsgang und Laderaum begehbar,
  // Heckrampe öffnet sich im Hangar; über die offene Rampe geht man ohne Taste an Bord und von Bord (game/interior.ts)
  wisent: {
    n: 'Wisent', role: 'Schwerer Frachter', price: 68000, desc: 'Großer Frachter mit viel Feuerkraft: sechs Doppeltürme, Kinnkanone, 20 Raketenzellen, 45 m Laderaum mit Heckrampe. Brücke, Gang und Laderaum begehbar.',
    hull: 560, shield: 240, speed: 210, acc: 290, turn: 0.5, cargo: 340, ammo: 900, rockets: 20, dmg: 1.8,
    laser: 0, beams: 0, laserRange: 0, heat: 1, scan: 1900, charges: 0, drones: 0, radius: 34, camUp: 38, camBack: 140, upMul: 2.1, col: 0xc0302a, model: 'Wisent', len: 83.3,
  },
  // Entwurf des Nutzers (krake.glb, Ausbau in expedition-tern/krake, docs/krake.md): 125 × 70 × 21 m, drei Decks mit Aufzug, Bodenrampe im Backbord-Laderaum,
  // Brücke, Quartiere, zwei Maschinenräume, Minenlager und Minenleitstände. Minen legt sie im Spiel noch nicht. Spielwerte vorläufig.
  krake: {
    n: 'Krake', role: 'Minenleger', price: 118000, desc: 'Schwerer Minenleger, 125 m lang: vier Minenwerfer, Doppelkanone unter dem Bug, zwei Seitentürme und ein Bauchturm. Drei Decks mit Aufzug: unten zwei Laderäume mit Bodenrampe, in der Mitte Brücke, Mannschaftsquartiere, Kapitänskabine und zwei Maschinenräume, oben Minenlager und Leitstände. Ganz begehbar.',
    hull: 820, shield: 340, speed: 185, acc: 230, turn: 0.4, cargo: 300, ammo: 1000, rockets: 24, dmg: 1.9,
    laser: 0, beams: 0, laserRange: 0, heat: 1, scan: 2200, charges: 0, drones: 0, radius: 42, camUp: 48, camBack: 200, upMul: 2.4, col: 0xc23a2e, model: 'Krake', len: 125,
  },
  // Entwurf und Modell des Nutzers (miner.glb, Aufbereitung in expedition-tern/miner, docs/steinbeisser.md): 22,6 × 15,2 × 7,2 m, Bergbauschiff.
  // Bergbauarm unter dem Bug mit Laserkopf, zwei Erzschlünde mit Brechwalzen, vier Erzbehälter; innen Cockpit, Kabine, Erzanlage und Schleuse mit
  // Bodenlift und Hecktreppe. Innen begehbar trotz unter 30 m Länge (KLEIN_BEGEHBAR). Spielwerte vorläufig.
  steinbeisser: {
    n: 'Steinbeißer', role: 'Bergbauschiff', price: 19500, desc: 'Schweres Bergbauschiff für eine Person auf langer Schicht: Laserkopf an einem ausfahrbaren Arm unter dem Bug, zwei Erzschlünde mit Brechwalzen, vier große Erzbehälter, starker Scanner und Sprengladungen. Innen Cockpit mit Rundumsicht, Kabine mit Koje, Kombüse und Nasszelle, Erzanlage mit Schmelze und eine Schleuse mit Bodenlift und Hecktreppe. Kaum bewaffnet. Innen begehbar.',
    hull: 290, shield: 90, speed: 215, acc: 360, turn: 0.7, cargo: 160, ammo: 200, rockets: 0, dmg: 0.6,
    laser: 2.4, beams: 1, laserRange: 300, heat: 0.75, scan: 2200, charges: 6, drones: 0, radius: 9.5, camUp: 11, camBack: 42, upMul: 1.45, col: 0xb23a32, model: 'Steinbeisser', len: 22.6,
  },
} satisfies Record<string, ShipClass>;
export type ShipId = keyof typeof SHIPS;
// Seit 2026-11-18 entfernt (Fremdmodelle aus dem alten Gratis-Paket), seit 2026-11-25 auch die Venom (gekauftes Modell, ersetzt durch den Milan):
// Spielstände mit diesen Klassen bekommen das Startschiff und den Kaufpreis zurück (state.ts loadGame)
export const STARTER = 'milan' as const;
export const RETIRED: Record<string, { n: string; price: number }> = {
  falke: { n: 'Falke', price: 0 }, habicht: { n: 'Habicht', price: 9500 }, maulwurf: { n: 'Maulwurf', price: 14000 }, kaerrner: { n: 'Kärrner', price: 8000 }, venom: { n: 'Venom', price: 0 },
};
// Kleine Flieger (unter 30 m) haben keinen begehbaren Innenraum: man steigt ein und fliegt los. Ausnahmen: der Neuntöter (19,3 m, Heckrampe und Räume bis zur Kanzel) und der Steinbeißer (22,6 m, vier Räume, Lift und Treppe)
const KLEIN_BEGEHBAR = ['neuntoeter', 'steinbeisser'];
export const hasInterior = (cls: string) => ((SHIPS as any)[cls]?.len || 0) >= 30 || KLEIN_BEGEHBAR.includes(cls);
export const SHIP_IDS = Object.keys(SHIPS) as ShipId[];

export type Up = Record<'guns' | 'rate' | 'hull' | 'shield' | 'mag' | 'engine' | 'laser' | 'cargo' | 'scanner', number>;

// Alle abgeleiteten Werte eines Schiffs (rein rechnerisch, damit Werkstatt "jetzt → nächste Stufe" zeigen kann)
// Zuschläge der eingebauten Module als Anteil (0,1 = +10 %), siehe game/inventory.ts shipMods
export interface ShipMods { dmg?: number; rate?: number; hull?: number; shield?: number; speed?: number; turn?: number; cargo?: number; laser?: number; scan?: number }
export function computeStats(cls: ShipId, u: Up, m: ShipMods = {}) {
  const c: ShipClass = SHIPS[cls] || SHIPS.milan;
  const f = (k: keyof ShipMods) => 1 + (m[k] || 0);
  return {
    cls: c,
    dmg: Math.round((6 + 3 * u.guns) * c.dmg * f('dmg')), rate: 0.09 * Math.pow(0.9, u.rate) / f('rate'),
    maxHull: Math.round(c.hull * (1 + 0.4 * u.hull) * f('hull')), maxShield: Math.round(c.shield * (1 + 0.6 * u.shield) * f('shield')),
    maxAmmo: c.ammo + 100 * u.mag, maxRockets: c.rockets ? c.rockets + u.mag : 0,
    maxCharges: c.charges ? c.charges + u.mag : 0,
    max: Math.round(c.speed * (1 + 0.107 * u.engine) * f('speed')), acc: c.acc * (1 + 0.105 * u.engine) * f('speed'), turn: c.turn * f('turn'),
    cargo: Math.round(c.cargo * (1 + 0.33 * u.cargo) * f('cargo')), magnet: 90 + 45 * u.cargo + c.radius * 4,
    radar: Math.round((2500 + 400 * u.scanner) * f('scan')), scan: Math.round((c.scan + 250 * u.scanner) * f('scan')),
    laser: c.laser > 0, beams: c.beams,
    laserRate: 1.4 * c.laser * (1 + 0.25 * u.laser) * f('laser'), laserRange: c.laserRange + 25 * u.laser,
    laserHeat: 16 * c.heat * (1 - 0.07 * u.laser), laserCool: 26 + 3 * u.laser,
    drones: c.drones, droneRate: 0.45 * (1 + 0.2 * u.laser),
    radius: c.radius, camUp: c.camUp, camBack: c.camBack,
  };
}
export type Stats = ReturnType<typeof computeStats>;
