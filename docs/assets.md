# Spieldaten: Modelle, Texturen, Klänge

## Wie die Spieldaten zum Spieler kommen

- Alle Spieldaten liegen als einzelne Dateien unter `public/assets/`, jede mit einer Prüfsumme im Namen, z. B. `ship/Wisent.5903a7644e.glb`.
- `public/assets/manifest.json` ist die Paketliste: jede Datei mit Größe und Paket.
  - **core**: wird vor dem Hauptmenü geladen (Ladebalken). Enthält Schiffe, Stationen, Figuren, Oberflächen, Klänge und den Nebel von Heimstatt.
  - **world**: weitere Nebel, Planetenkarten und Bodentexturen. Wird nach dem Start still im Hintergrund geholt. Braucht das Spiel eine Datei früher, lädt es sie sofort selbst.
  - **lazy**: nur auf Anforderung, nie im Hintergrund (Testfigur Manny aus `asset-src/glb/lazy/`, siehe `docs/manny.md`).
- Der Service Worker (`public/sw.js`) legt jede Datei dauerhaft im Browser ab. Ab dem zweiten Start kommt alles vom Gerät, auch ohne Netz (Einzelspieler).
  Er legt nur ab, was zur Prüfsumme im Namen passt (SHA-1, 10 Stellen), und holt abgebrochene Dateien bis zu zweimal neu. Beim Start vergleicht
  `src/core/assets.ts` zusätzlich die Länge jeder gespeicherten Datei mit der Paketliste und lädt unvollständige neu (seit 23.12.2026; vorher
  blieb ein abgebrochener Download für immer im Browser).
- Ändert sich eine Datei, bekommt sie einen neuen Namen. Der Browser lädt dann nur diese eine neu, alte Dateien räumt das Spiel nach dem Start auf (`src/core/assets.ts`).
- Der Server (`server/server.mjs`) sagt dem Browser, dass Dateien mit Prüfsumme sich nie ändern, und komprimiert Text, Code und Modelle (Brotli/gzip).

## Neue Modelle als GLB (der übliche Weg)

1. GLB-Datei in `asset-src/neu/` legen (Export-Tipps: `asset-src/neu/LIESMICH.md`) und sagen, was es sein soll.
2. Claude prüft Größe, Ausrichtung, Polygonzahl und Texturen und legt die Datei nach `asset-src/glb/<Art>/<Name>.glb`
   (Art: `ship`, `station`, `char`, `deco`). Gleichnamige Modelle ersetzen die bisherigen.
3. `npm run assets` komprimiert sie und nimmt sie in die Paketliste auf (`ship/<Name>`, `station/<Name>` …);
   danach wird das Modell im Spielcode eingebunden (Schiffsklasse, Stationsart, Figur, Dekoration).

## Schwere Modelle spieltauglich machen (Beispiel: Pfeil / Carbine Arrow)

Gekaufte Modelle sind oft für Renderbilder gemacht (Millionen Dreiecke, Innenräume, Materialien nur in der FBX).
Werkzeuge in `scripts/`:

1. `inspect-glb.mjs <datei.glb>`: Aufbau, Dreiecke, Texturen, Materialien, Abmessungen.
2. `fbx-materials.mjs <datei.fbx> <karte.json>`: liest aus der FBX, welches Teil welches Material hat (falls die GLB alles weiß zeigt).
3. `measure-decks.mjs <datei.glb> [Raster] [x0,x1,z0,z1]`: misst Raumhöhen, um den Maßstab zu prüfen (2,2–2,6 = Meter).
4. `split-visible.mjs <ein.glb> <außen.glb> <teile.json> --mat=<karte.json>`: per Sichtstrahlen nur die von außen
   sichtbaren Teile behalten (Flugmodell); die verdeckten Teile (Innenräume) stehen in `teile.json`.
5. `simplify-hard.mjs <ein.glb> <aus.glb> [Anteil] [Fehler] [Knick] --rotY=<Grad>`: stark vereinfachen (ohne Nähte),
   Normalen mit Knickwinkel neu, Transformationen einrechnen, Nase nach +Z drehen.
6. Ergebnis nach `asset-src/glb/ship/<Name>.glb`, dann `npm run assets`.

Der Pfeil: `split-visible` (3 Mio. → 2,3 Mio. sichtbare Dreiecke) und `simplify-hard 0.03 0.002 35 --rotY=90`
(→ 78.000 Dreiecke, 1,5 MB komprimiert). Spielwerte in `src/data/ships.ts`. Vorschau: `/modelview.html?f=…`.

## Ältere Wege: Rohdaten und Erzeugungsskripte

1. Rohdaten ablegen wie bisher:
   - Schiffe: nur noch als GLB (siehe oben). Das alte Gratis-Paket (Quaternius „Ultimate Spaceships“, `models/`,
     `scripts/build-ships.mjs`, `asset-src/legacy/ships.js`) wurde 2026-11-18 entfernt, siehe „Entfernte Schiffe“ unten.
   - Stationen: `assets/stations/*.glb` → `node scripts/build-stations.mjs`
   - Figuren: `assets/chars/*.glb` → `node scripts/build-stations.mjs chars`
   - Oberflächen, Nebel, Planeten: `assets/tex`, `assets/nebula`, `assets/planet`, `assets/ground` → `node scripts/build-textures.mjs`
   - Klänge: `sounds/` → `node scripts/build-sounds.mjs`
   Diese Skripte schreiben Quellpakete nach `asset-src/legacy/`.
2. `npm run assets` ausführen. Das wandelt die Quellpakete in die fertigen Dateien unter `public/assets/` um:
   - Modelle mit Meshopt-Geometriekompression und WebP-Texturen (höchstens 1024 px)
   - Bilder als WebP, wenn das kleiner ist
   - neue Paketliste
3. Committen und pushen. Spieler laden beim nächsten Start nur die neuen oder geänderten Dateien.

Ein neues Paket für eine Region (z. B. nur beim ersten Besuch laden) lässt sich in `scripts/build-assets.mjs` über den dritten Wert von `put()` bzw. `image()`/`model()` festlegen.

## App-Symbol

`node scripts/build-icon.mjs` erzeugt `public/icon-192.png` und `public/icon-512.png` (für „App installieren“).

## Artifact auf claude.ai

claude.ai stellt keine `.glb`-Dateien bereit. Für das Artifact gibt es deshalb eine eigene Fassung:
`npm run build`, dann `node scripts/artifact-pack.mjs`. Das legt `dist-artifact/` an, bündelt die Modelle in
`assets/models.json` und vermerkt das in der Paketliste („embed“). Veröffentlicht wird `dist-artifact/`.

## Begehbare Innenräume aus Modellen (Pfeil)
Das Schiffsmodell ist das **vollständige** Modell (innen und außen in einer Datei, asset-src/glb/ship/<Modell>.glb); es wird nicht mehr
in Hülle und Innenteile getrennt. (Die Trennung per split-visible hatte Rumpfschalen und die Glaskanzel fälschlich nach innen sortiert,
weil deren Flächen nach innen zeigen.)
1. Kaufmodell direkt verarbeiten (Materialien setzen, Teile entfernen, vereinfachen):
   `node --max-old-space-size=14000 scripts/simplify-hard.mjs asset-src/neu/Carbine_Arrow_0.50.glb asset-src/glb/ship/Pfeil.glb 0.25 0.0004 35 --rotY=90 --mat=asset-src/glb/ship/Pfeil.materials.json --look=asset-src/glb/ship/Pfeil.look.json`
   - `Pfeil.materials.json`: Teil → Material aus der FBX (scripts/fbx-materials.mjs).
   - `Pfeil.look.json`: entfernte Teile (geschlossene Türen) und Materialien nach Teilnamen (Sofa, Kissen, Rohre, Böden, Leuchten …).
   - Teile an einer Stelle finden: `node scripts/list-parts.mjs <kauf.glb> <materials.json> x0,x1,y0,y1,z0,z1 [maxDickeZ]` (Schiffskoordinaten).
2. Materialwerte stehen in `LOOK` (scripts/glb-lib.mjs). Die Kaufdateien der Pfeil enthalten keine Texturen und nur sieben einfarbige
   Platzhalter; die Werte sind den Verkaufsbildern nachempfunden. Nach Änderungen: `node scripts/relook.mjs asset-src/glb/ship/<Modell>.glb`.
3. Laufkarte: `node --max-old-space-size=12000 scripts/build-walkmap.mjs <modell.glb> <modell.glb> asset-src/walk/<Modell>.json`
   (20-cm-Zellen, mehrere Decks, Treppen bis 45 cm, Türen gelten als offen, Gitterroste werden geschlossen; Einstieg, Sitz, Koje usw.
   und acht Lampen werden automatisch gesetzt). Pfeil: `--start=1.7,-4.3,10 --minY=-6.4 --doors=0` (Türen sind im Modell entfernt).
   Kontrolle: `node scripts/walkmap-image.mjs …` (Draufsicht) und `node scripts/slice-image.mjs <modell.glb> <modell.glb> bild.png <x> [walk.json]` (Längsschnitt).
4. `npm run assets`. Nicht ausführen, während jemand im Entwicklungsfenster spielt (Dateinamen ändern sich).
Im Spiel (src/game/meshRoom.ts) bleibt das Schiffsmodell beim Betreten stehen; der Raum bringt Licht, Spiegelungen und die Laufkarte mit.

## Kormoran (eigenes Modell aus Blender)
Volles Modell mit Innenraum, gebaut von Skripten in `asset-src/neu/kormoran/` (docs/kormoran.md). Weg ins Spiel:
`sh asset-src/neu/kormoran/kor_spiel.sh` (Blender-Bau, Export mit schlichten Materialien und Fahrwerk als `gear`, simplify-hard,
Laufkarte mit Auslösern aus `asset-src/glb/ship/Kormoran.look.json`), danach `npm run assets`. Schiffsklasse `kormoran` in
src/data/ships.ts, Triebwerks- und Kanonenpunkte in src/models/playerShips.ts.

## Würger (eigener Jäger aus Blender)
Einsitziger schwerer Jäger, gebaut von Skripten in `asset-src/neu/wuerger/` (docs/wuerger.md). Unter 30 m: kein Innenraum, keine Laufkarte.
Weg ins Spiel: `sh asset-src/neu/wuerger/wue_spiel.sh` (Blender-Bau, Export `wue_export.py` mit schlichten Materialien, Fahrwerk und Leiter
als `gear`, simplify-hard 0.6), danach `npm run assets`. Schiffsklasse `wuerger` in src/data/ships.ts, Triebwerks- und Kanonenpunkte in
src/models/playerShips.ts, Silhouette `SIL.wuerger` in src/ui/hud.ts. Achtung: simplify-hard legt gleiche Materialien zusammen; „gear“
muss sich von allen anderen unterscheiden (sonst bleibt das Fahrwerk im Flug sichtbar).

## Venom (Startschiff)
Kaufmodell „Venom X Spaceship“ (asset-src/neu/venom-x-spaceship, ohne Texturen, ein graues Material). Weg ins Spiel:
1. `node scripts/obj-to-glb.mjs asset-src/neu/venom-x-spaceship/Venom_obj.obj asset-src/neu/_test/venom_raw.glb` (OBJ → GLB mit benannten Teilen)
2. `node scripts/simplify-hard.mjs asset-src/neu/_test/venom_raw.glb asset-src/glb/ship/Venom.glb 1 0.0001 35 --mat=asset-src/glb/ship/Venom.materials.json --look=asset-src/glb/ship/Venom.look.json`
   (keine Vereinfachung nötig: 150.000 Dreiecke; Farben nach Teilnamen in Venom.look.json)
3. `npm run assets`. Schiffsklasse `venom` in src/data/ships.ts, Startschiff in src/game/state.ts (newPlayer).

## Fahrwerk
Teile mit dem Material `gear` (Regel in <Modell>.look.json) bilden ein eigenes Mesh; `setGear()` in src/models/gltfShips.ts blendet es im Flug aus.
Auslöser im Innenraum: `spots` in <Modell>.look.json, an die Laufkarte übergeben mit `--spots=<Modell>.look.json`.

## Einzelne Aufnahmen (Schritte, Klicks, Türen, Grundgeräusche)
Dateien unter asset-src/sound/<name>.ogg kommen mit `npm run assets` ins Startpaket und sind im Spiel über `sfx('<name>')` bzw.
`ambience('<name>')` (src/core/audio.ts) abspielbar. Herkunft und Lizenz stehen in asset-src/sound/QUELLEN.txt.
Die heruntergeladenen Pakete liegen in asset-src/sound-packs/ (nicht im Repository): Kenney Sci-Fi, Interface und Impact Sounds, alle CC0.

## Asteroidenfelder (Alpha 0.54)
- Felsmodell: `asset-src/data/Rock.json` (990 Dreiecke) für abbaubare Asteroiden, `RockLo.json` (rund 300 Dreiecke,
  erzeugt mit `node scripts/rock-lo.mjs 0.3`) für Geröll und Brocken. Bilder: `asset-src/tex/rock_d.png`, `rock_n.png`.
- Aufbau in `src/game/world.ts`: `fieldRock` (abbaubar, Größen 16–92 m, die Hälfte in zwei bis drei dichten Kernen je Feld)
  und `buildDeco` (Kulisse als InstancedMesh, sechs Stücke je Feld: Geröll 1–5 m zerplatzt am Rumpf, Brocken 6–22 m sind fest;
  nicht abbaubar, nicht im Netz geteilt, auf jedem Gerät gleich aus dem Feldnamen erzeugt).
- Sektorgröße: Grundwerte in `src/data/galaxy.ts`, einmalig gestreckt mit `STRETCH` (1,3; Feldradius ×1,4; Anzahl ×1,6),
  Tore bei `GATE_DIST` 6000 m, Grenze `SECTOR_RADIUS` 8000 m.
- Vorspann: `clearRocks` räumt den Raum um das Halden-Tor und den Keil dahinter frei (`src/game/intro.ts`, `placeGate`).

## Bewegungen der Figuren aus FBX-Dateien (Alpha 0.55/0.56)
- Rohdateien in asset-src/neu/ (nicht im Git). Alle Clips neu erzeugen: `sh scripts/anims.sh`, danach `npm run assets`.
  Einzeln: `node scripts/fbx-anim.mjs <datei.fbx> <figur>_<art> --figure=merchant|worker [--inplace] [--in=s --out=s] [--alt=s] [--fps=20]`;
  ohne Namen zeigt das Skript nur, was in der Datei steckt.
- Arten je Figur: `idle`, `walk` (Schleife, auf der Stelle), `start` (Anlaufen), `stop` (Abbremsen), `talk1`, `talk2`.
  Ergebnis: asset-src/data/anim_<figur>_<art>.json mit `meta` (Tempo in m/s, Tempo je Bild, zweiter Einstieg).
- Im Spiel: src/models/charModels.ts lädt die Clips (`DATAFILES.anim_…`) und führt jede Figur über `animStep`
  (Stehen → Anlaufen → Gehen → Abbremsen → Stehen, dazwischen Sprechen über `animTalk`). Beim Anlaufen und Abbremsen
  gibt der Clip das Tempo vor, damit die Füße nicht rutschen. `npcSpeak(name, sekunden)` in src/game/interior.ts lässt eine Figur gebärden;
  die Geschichte ruft es für jede gesprochene Zeile auf (src/game/story.ts, speak).
- Mixamo: die eigene Figur dort hochladen und die Bewegung „mit Skin“ laden. Dann steht die Hülle in beiden Skeletten gleich,
  und das Skript überträgt die Drehungen ohne Angleichen (seit Alpha 0.71 zusätzlich mit --limbs, siehe unten). `--align` nur bei Bewegungen auf einem fremden Körper (Mixamo-Standardfigur).
  Die jetzigen Dateien beruhen auf dem Händler-Körper; auf den Arbeiter passen sie über die gleiche Grundhaltung.
- Finger hat unser Skelett (24 Knochen) nicht; Fingerbewegungen entfallen.

## Bastion (Alpha 0.58)
Seit dem 17.11.2026 ersetzt durch **Bastion 2** (`asset-src/neu/bastion2`, docs/bastion2.md: echte Meter, `CARRIER_K` = 1, Pipeline `bas_spiel.sh`). Der folgende Abschnitt beschreibt die alte Fassung, deren Quelle unverändert in `asset-src/neu/bastion/Bastion.blend` liegt.
- Quelle: `asset-src/neu/bastion/Bastion.blend` (in Blender per Skript gebaut; die Hilfsfunktionen liegen als Text `bastion_lib` in der Datei).
  Export fürs Spiel: alle Netze der Sammlung „Bastion“ zu einem Netz verbunden → `asset-src/glb/station/Carrier.glb`, dann `npm run assets`.
- Im Spiel: `buildCarrierModel()` in `src/models/stationModels.ts`. Maßstab `CARRIER_K` 1,9 (Rumpf rund 975 m, doppelt so lang wie die alte Bastion).
  Punkte sind dort in Blender-Koordinaten notiert (`B(x, y, z)`): Andockpunkt über der Plattform an Steuerbord, Startpunkt in der Mitte der
  Hangaröffnung (dort schließt der begehbare Hangar an), Kollisionskugeln, Lauflichter, Triebwerksglühen.
- Materialnamen `bastion_*` steuern im Spiel Leuchtstärke und Durchsicht (Hangarfeld). Fehlt die Datei, erscheint die alte Bastion aus Grundformen.

## Figuren aus Bildern, gebaut in Blender (Alpha 0.59)
- Quelle: `asset-src/neu/figuren/Figuren.blend`. Je Figur drei Bilder im selben Ordner: `<name>_vorn.png`, `<name>_hinten.png`, `<name>_seite.png`
  (Higgsfield, Modell gpt_image_2_6, 0,25 Credits je Bild; Rück- und Seitenansicht mit der Frontansicht als Vorlage erzeugt).
- Die Skripte liegen als Textblöcke in der Blender-Datei: `figur_lib` (Bilder laden, Umriss erkennen), `figur_build` mit
  `build_figure(Name, Größe)` (Körper aus den Umrissen: je Bildzeile ein elliptischer Querschnitt, Tiefe aus der Seitenansicht;
  Voxel-Verschmelzung, Glättung, 9.000 Dreiecke; Textur aus allen drei Ansichten weich überblendet und in ein Bild gebacken)
  und `rig_figure(P)` (Händler-Skelett einpassen, automatische Gewichte, Körper in die T-Haltung des Skeletts bringen).
- Export: Skelett `Armature` und Netz auswählen → `asset-src/glb/char/<name>.glb` (ohne Animation), dann `npm run assets`.
- Im Spiel: Größe in `HEIGHT` und Skelett-Vorbild in `RIG_OF` (src/models/charModels.ts). Weil das Skelett mit dem des Händlers
  übereinstimmt, laufen alle Händler-Bewegungen ohne Umrechnung. Story-Figuren wählen das Modell über `NpcLook.model` (src/game/interior.ts).
- Grenzen der Methode: einfache Körperform (keine Nase, Fäustlinge statt Finger), an Kopfseite und Körperflanken leicht verwischte Textur.

## Figuren von Meshy (Alpha 0.60)
- Erzeugt über Higgsfield (`multi_image_to_3d`, Vorder- und Rückansicht, Textur und Skelett, 35 Credits je Figur).
  Rohdatei: `asset-src/neu/figuren/<name>_meshy.glb` (15.000 Dreiecke, Textur 2048 px, Skelett mit denselben Knochennamen wie Händler und Arbeiter).
- Das Skelett von Meshy hat je Figur eine andere Grundhaltung. Damit die Händler-Bewegungen passen, wird die Figur in Blender
  (`Figuren.blend`) umgestellt: jeden Knochen so drehen, dass er wie der Händler-Knochen in Ruhe zeigt, das Netz in dieser Haltung
  einfrieren und die Haltung als neue Ruhelage übernehmen. Gewichte und Knochenlagen von Meshy bleiben erhalten.
- Export wie bei den Blender-Figuren nach `asset-src/glb/char/<name>.glb`; im Spiel `HEIGHT` und `RIG_OF` in src/models/charModels.ts.
- Achterberg nutzt seit Alpha 0.60 die Meshy-Fassung; die aus Bildern gebaute Fassung liegt ausgeblendet in der Blender-Datei.
- Alpha 0.61: Mechaniker (1,78 m) und Lagerarbeiter (1,86 m) kommen ebenfalls von Meshy. Umstellen und Export erledigt
  `meshy_to_merchant(Name)` (Textblock `figur_build` in `Figuren.blend`). Im Spiel rechnet `fit()` in src/models/charModels.ts
  die Hüftspur geliehener Clips auf die Beinlänge der Figur um. Einsatz: Hangarmeister = Mechaniker, die Leute auf den Gängen
  gemischt aus Arbeiter, Lagerarbeiter und Mechaniker (`buildPerson(..., model)` in src/game/interior.ts).
- **Alpha 0.97: Umstellung berichtigt (`meshy_to_merchant2(Name, curl=…)`, ersetzt `meshy_to_merchant`).** Die alte Fassung gab jedem
  Knochen die volle Lage des Händler-Knochens, samt Drehung um die eigene Achse. Die war bei Meshy aber beliebig: Die Hände standen
  eine Vierteldrehung falsch (Handflächen nach vorn oder hinten statt zum Oberschenkel), und weil Ober- und Unterschenkel einzeln
  ausgerichtet wurden, standen die Figuren mit gebeugten Knien (Achterberg 19°). Jetzt:
  1. Nur schwenken: Jeder Knochen dreht sich auf dem kürzesten Weg in die Richtung der Händlerin. Arme und Beine als Ganzes
     (Schulter → Handgelenk, Hüftgelenk → Knöchel, Tabelle `SWING_CHILD`); Ellbogen, Knie und Hand behalten ihre Lage von Meshy.
  2. Haltung einfrieren, dann im Bearbeitungsmodus die Knochenachsen der Händlerin setzen. Die Hülle bewegt sich dabei nicht.
  3. Wahlweise `relax_fingers` (zwei weiche Knicke zur Handfläche; nur bei Achterberg nötig, `curl=dict(a1=12, a2=16)`) und
     `twist_hand` zum Nachdrehen einer Hand um die Unterarmachse.
  Prüfen: alle Figuren nebeneinander über `charInstance` aufstellen, `animInit` aufrufen (sonst stehen sie in der T-Haltung) und
  Stehen, Gehen und Sprechen von vorn und von der Seite ansehen. Vergleichsbilder: `docs/bilder/figuren-vorher.jpg`, `figuren-097-*.jpg`.
- Fingerknochen gibt es weiterhin nicht (24 Knochen); die Finger bewegen sich nicht einzeln.
- Umrechner `fbx-anim.mjs`: Mit `--limbs` übernimmt die Hand jetzt die Ausrichtung des Unterarms. Vorher knickte das Handgelenk um
  rund 10°, weil nur der Unterarm nachgerichtet wurde.

## Figuren von Tripo (Alpha 1.02)
- Der Spieleentwickler erzeugt die Figuren selbst mit Tripo (Bildvorlage: Blatt mit Vorder-, Seiten- und Rückansicht in T-Haltung) und legt sie
  als GLB in seinen OneDrive-Ordner `Dokumente/Blender`. Arbeitskopie: `asset-src/neu/figuren/<name>_tripo.glb` (nicht im Repository).
- Was Tripo liefert: Körperhöhe 1, ein Netz mit 30.000 bis 46.000 Dreiecken, ein Bild 2048 px (bei Tamm zusätzlich Relief und Rauheit),
  Skelett im Mixamo-Aufbau (`mixamorig:…`, 65 Knochen mit Fingern), meist T-Haltung (Achterberg kam in A-Haltung).
- Umstellen und Export: `tripo_to_merchant(Name, Größe, tris=30000)` im Textblock `figur_tripo` von `Figuren.blend`
  (vorher `figur_lib` und `figur_build` ausführen). Schritte:
  1. Knochen umbenennen: `Spine → Spine02`, `Spine1 → Spine01`, `Spine2 → Spine`, `Neck → neck`, `HeadTop_End → head_end`, sonst nur die Vorsilbe weg.
     Finger- und Zehenspitzen (Endknochen) entfallen. Die übrigen Fingerknochen bleiben (54 Knochen); kein Clip bewegt sie bisher.
  2. Auf höchstens 30.000 Dreiecke vereinfachen, auf die Körpergröße bringen (Angaben in Zentimetern, Skelett-Objekt mit Maßstab 0,01).
  3. Nur Arme und Beine schwenken. Rumpf, Kopf, Schultern und Füße bleiben, wie sie sind: Dort setzt Tripo die Gelenke anders als Meshy,
     und ein Angleichen der Gelenkrichtungen würde die Hülle verbiegen. **Arme:** Die Richtung wird an der Hülle gemessen (Mitte des Ärmels in zwei
     Abschnitten, `limb_line`), bei der Figur und bei der Händlerin, nicht an den Gelenken. Tripo setzt das Schultergelenk hinten und das Handgelenk
     vorn an; nach den Gelenken ausgerichtet standen die Arme 8° zu tief und zu weit hinten. Der Schwerpunkt der Punkte taugt auch nicht (bei Tamm
     12° daneben, weil das Netz an Handschuhen dichter ist). `arm_drop=6` legt die Arme 6° tiefer als bei der Händlerin: Deren Bewegungen halten die
     Arme für einen weiten Mantel vom Körper weg. **Beine:** nur die Spreizung nach den Gelenken, von vorn gesehen; der Fuß dreht zurück und bleibt flach.
  4. Finger entspannen: je Gelenk ein kleiner Knick zur Handfläche (14°, 18°, 12°; Daumen 8°).
  5. Haltung einfrieren, Knochenachsen der Händlerin setzen, Hilfsknochen `headfront` ergänzen. Kontrolle: `rest_deviation_deg` muss 0 sein.
- Export nach `asset-src/glb/char/<name>.glb`, dann `npm run assets` (gepackt 0,6 bis 1 MB je Figur). Im Spiel: `HEIGHT` und `RIG_OF` in
  src/models/charModels.ts, `NpcLook.model` und der Ersatz `NPC_FALLBACK` in src/game/interior.ts.
- Stand Alpha 1.02: Achterberg (neu, ersetzt die Meshy-Fassung), Hollweg (1,86 m), Roth (1,72 m), Tamm (1,70 m).
- Alpha 1.03: Kessler (1,80 m; Kapitel 2) und Ilvar Brandt (1,76 m; steht in Neonhafen hinter dem Tresen, `updateBrandt` in src/game/chapter3.ts).
- Alpha 1.04: Krull (1,66 m; Kapitel 1, 2 und 4). Varga hat keine Figur im Spiel (nur Funk und Aufnahme). Bilder: `docs/bilder/figuren-102-reihe.jpg`, `figuren-102-hangar.jpg`.
- Alpha 1.05: **Gesicht fest am Kopfknochen** (`rigid_head` in `figur_tripo`, läuft in `tripo_to_merchant` nach dem Vereinfachen). Tripo verteilt das Gesicht als
  langen Übergang auf Kopf und Hals (Kinn und Mund 12 bis 27 % Hals, Nase und Augen 3 bis 13 %). Die Kopfdrehung des Spiels (`lookStep`, bis 60°,
  40 % Hals und 60 % Kopf) zog dadurch Kinn und Stirn auseinander. Jetzt hängt jeder Punkt mit Kopfanteil ab 45 % ganz am Kopf, unter 18 % bleibt er,
  dazwischen ein weicher Übergang am Hals. Bärte und Haare gehen mit, Kragen bleiben stehen. Alle sieben Figuren neu exportiert (`export_figur`).
  Vergleich vorher/nachher: `docs/bilder/figuren-105-gesicht.jpg` (Zeilen 1 und 3 vorher, 2 und 4 nachher).
- Alpha 1.06: **Fehler behoben, der seit 1.02 bestand:** Der Export nahm die Lage des Skelett-Objekts in Blender mit (die Figuren stehen dort in einer Reihe).
  Im Spiel standen sie deshalb seitlich neben ihrem Standort: Achterberg 4,75 m, Hollweg 2,85 m, Roth 0,95 m, Tamm 0,95 m, Kessler 2,85 m, Brandt 4,75 m, Krull 6,65 m.
  `export_figur` stellt die Figur jetzt für den Export in den Ursprung, und `loadCharModels` setzt die Lage der obersten Knoten zusätzlich auf null.
  Prüfen nach jedem Export: `charInstance(name)`, Kopfknochen in der Welt muss bei x ≈ 0 liegen.

## Mixamo-Skelett der Tripo-Figuren (Alpha 1.07)
- **Warum:** Bis 1.06 trugen die Tripo-Figuren das Skelett der Händlerin (24 Knochen) und liehen sich deren Bewegungen. Diese stammen zwar von Mixamo,
  sind aber für den Händler-Körper gerechnet; dazu musste die Ruhehaltung jeder Figur umgebogen werden, und die Finger blieben starr.
- **Hindernis:** Tripo liefert jedes Skelett mit denselben Namen (mixamorig, 65 Knochen), aber mit anders gedrehten Knochenachsen (rechter Arm bis 170°
  Unterschied zwischen zwei Figuren). Eine Mixamo-Bewegung passt deshalb nur auf die Figur, für die sie bei Mixamo geladen wurde.
- **Lösung:** `tripo_to_mixamo(Name, Größe)` (Text `figur_mixamo` in Figuren.blend) gibt jeder Figur die Knochenachsen und die Grundhaltung des Vorbilds
  `Arm_MixamoRef`. Das ist das Skelett aus den Bewegungsdateien des Mixamo-Pakets „Female Basic Locomotion Pack“ (hochgeladen wurde Tamm), also Mixamos
  eigene T-Haltung. Angeglichen werden nur Arme, Hände, Finger und Beine nach den Gelenken (3 bis 18°, bei Achterberg 64° wegen der A-Haltung);
  Rumpf, Kopf, Schultern und Füße bleiben. Ergebnis: 53 Knochen mit Fingern, Namen wie bei Mixamo ohne Vorsilbe, nur der Hals heißt `neck`.
- **Bewegungen:** Familie `tamm` in `RIG_OF` (src/models/charModels.ts). `tamm_idle` und `tamm_walk` kommen unverändert aus dem Paket:
  `export_clip('mx_idle', pfad)` schreibt eine GLB, `node scripts/glb-anim.mjs` macht daraus den Clip. `tamm_talk1/2` sind mit
  `scripts/fbx-anim.mjs --rig=mixamo --limbs` von den Händler-Dateien übertragen (Finger fest aus dem Stehen). Alles zusammen: `sh scripts/anims.sh`.
  Die Hüftspur steht in Tamms Maßstab; andere Figuren rechnet `fit()` über die Hüfthöhe um.
- **Offen:** Anlaufen und Abbremsen fehlen für diese Familie (animStep blendet direkt). Die Männer (Hollweg, Kessler, Brandt) nutzen das weibliche Paket.
  Eigene Sprech-Animationen von Mixamo für Tamm würden die übertragenen ersetzen. Neue Mixamo-Dateien müssen für Tamm geladen sein (gleiches Skelett).
- Der alte Weg `tripo_to_merchant` bleibt im Text `figur_tripo`, wird aber nicht mehr benutzt. Bild: `docs/bilder/figuren-107-mixamo.jpg`
  (Zeilen: Stehen, Gehen von vorn, Gehen von der Seite, Sprechen).
- Nach mehreren Läufen in Blender `bpy.data.orphans_purge(do_recursive=True)` aufrufen, bevor gespeichert wird: Sonst bleiben die Bilder
  verworfener Läufe in der Datei (90 MB statt 34 MB; GitHub nimmt höchstens 100 MB je Datei).

## Varga und Sander aus Mixamo-Paketen, eigene Clips der Männer (Alpha 1.18)

- **Was der Entwickler geliefert hat:** `VargaAnimated.zip` und `EmilAnimated.zip` im OneDrive-Ordner. Er hat die Tripo-Figuren bei Mixamo hochgeladen
  und von dort geladen: je eine Figur als FBX mit Hülle (rund 54.000 Dreiecke, ein Bild 4096 px, 65 Knochen `mixamorig:`), dazu Stehen, Gehen,
  Rennen, Springen, Seitschritte, Drehungen (ohne Hülle) und Sprech-Gebärden (mit Hülle). Arbeitskopie: `asset-src/neu/figuren/varga_mixamo/`
  und `sander_mixamo/` (nicht im Repository).
- **Figur umrechnen:** `tripo_to_mixamo(Name, Größe, src='varga_mixamo/Varga.fbx')`. Mit `src` liest die Funktion die FBX statt der Tripo-GLB:
  Die Drehung des Skelett-Objekts (90° um X, Maßstab 0,01) geht in die Daten, das Bild wird auf 2048 px verkleinert, danach läuft alles wie bisher.
  Die Knochenachsen der Finger weichen bei jeder Mixamo-Figur um 95 bis 120° vom Vorbild ab (Mixamo richtet sie nach der Handhaltung der Figur);
  das Angleichen an `Arm_MixamoRef` hebt das auf (`rest_deviation_deg` 0). Varga 1,76 m, Sander 1,84 m, je 30.000 Dreiecke.
- **Clips der Männer (Familie `varga`):** `varga_idle`, `varga_walk` (1,71 m/s), `varga_talk1` bis `varga_talk3` aus Vargas Paket, erzeugt in
  `scripts/anims.sh` mit `fbx-anim.mjs --rig=mixamo --figure=varga --limbs`. Hollweg, Kessler, Brandt und Sander nutzen sie über `RIG_OF`;
  Achterberg, Roth und Krull bleiben bei Tamms Paket. `charInstance` nimmt jetzt bis zu drei Sprech-Gebärden.
- **Neuer Schalter `--skin=<datei.fbx>`** in `fbx-anim.mjs`: Die Paketdateien haben keine Hülle; Grundhaltung, Körpergröße und Hüftlage kommen dann
  aus einer Datei derselben Figur mit Hülle. `Varga.fbx` selbst liest der FBX-Leser von three.js nicht („Unknown property type“), eine der
  Sprech-Dateien tut es genauso.
- Die Finger bleiben in allen Clips fest (entspannte Hand aus `tamm_idle`), wie bisher.
- **Noch nicht genutzt:** Rennen, Springen, Seitschritte und Drehungen aus beiden Paketen (das Spiel hat dafür bei den Figuren in den Stationen
  keine Verwendung). Sanders Sprech-Dateien sind dieselben Gebärden wie zwei von Vargas.
- Geprüft im Testfenster: Stehen, Gehen, Sprechen von vorn und von der Seite (`docs/bilder/figuren-118-clips.jpg`, `figuren-118-spiel.jpg`),
  Szene im Hangar der Bastion mit Kopfdrehung und Gespräch (`figuren-118-hangar.jpg`), Grundhaltung in Blender (`figuren-118-blender.jpg`).

## Drehen auf der Stelle, Bewegungen als eine Datei (Alpha 1.19)

- **Dreh-Clips:** je Skelett-Familie (merchant, worker, tamm, varga) vier Clips: `turnl`, `turnr` (Vierteldrehung, 0,93 s) und `turnl2`, `turnr2`
  (halbe Drehung, 1,63 s), alle aus Vargas Mixamo-Paket (`left turn 90.fbx`, `left turn.fbx` und die rechten). Erzeugt am Ende von
  `scripts/anims.sh`.
- **`fbx-anim.mjs --turn`:** misst je Bild die Drehung der Hüfte um die Hochachse gegenüber dem ersten Bild, dreht die ganze Quelle um diesen
  Winkel zurück und legt den Verlauf als `meta.yaw` ab (Bogenmaß, positiv = nach links), den Endwert als `meta.turn`. Der Clip selbst bleibt in
  Blickrichtung und endet in der Haltung, in der er beginnt. Die rechte Vierteldrehung des Pakets dreht 102,6°, die linke 90,0°; im Spiel
  zählt nur der gewünschte Winkel.
- **Im Spiel:** `animTurn(a, winkel)` startet den passenden Clip (über 120° die halbe Drehung) und merkt sich den Maßstab; `animStep` überträgt
  den Verlauf nach jedem Bild auf `a.root.rotation.y`. Aufrufer: `turnStep` in `interior.ts` (siehe `docs/stationsleben.md`).
- **Für Händlerin und Arbeiter** ist Vargas Körper ein fremder Körper; übertragen wurde mit `--limbs` wie die übrigen Mixamo-Dateien. Im Bild
  geprüft an der Deckmeisterin (Händlerin) und am Lagerarbeiter: Schritte sauber, Füße bleiben am Boden.
- **Eine Datei statt 37:** `build-assets.mjs` bündelt alle `anim_*.json` zu `data/anims`. Grund: Das Artifact fasst höchstens 511 Dateien je
  Fassung, und mit den 16 Dreh-Clips wären es 516 geworden. Nebenbei sind 20 Plätze frei geworden.

## Hangar (Alpha 0.62)
- Quelle: `asset-src/neu/hangar/Hangar.blend` (per Skript gebaut; Textblöcke `hangar_lib` und `hangar_build` mit `build_shell`, `build_details`, `build_props`).
  Gebaut in den Maßen aus `src/game/interior.ts` (184 × 162 × 42 m, Tor 124 × 32 m, drei Stellplätze). Koordinaten im Skript sind Spielkoordinaten.
- Export: alle Netze der Sammlung „Hangar“ verbunden → `asset-src/glb/station/Hangar.glb`, dann `npm run assets`.
  Die Standflächen der Requisiten schreibt das Skript nach `hangar_blocks.json`; daraus entsteht `src/data/hangarBlocks.ts` (im Spiel nicht begehbar).
- Im Spiel: `addHangarModel()` in `src/game/interior.ts` ersetzt die Grundformen des Hangars (Korridor und Promenade bleiben wie bisher).
  Materialnamen `hangar_*`: Boden und Wand nehmen Farbe und Rumpfbild des Stationstyps, `hangar_accent` dessen Akzentfarbe, Leuchtflächen strahlen von selbst.
- Der Streifen hinter dem mittleren Stellplatz (x −30 … 30, z −41 … −24,5) bleibt frei: Dort kommt der Spieler an, dort stehen die Story-Figuren.

## Hangar: Oberflächen und vorberechnetes Licht (Alpha 0.63)
- Oberflächen: `node scripts/make-hangar-tex.mjs` erzeugt vier kachelbare Bilder nach `asset-src/tex/` (`hangar_floor`, `hangar_wall`, `hangar_metal`, `hangar_paint`).
  Das Relief dazu rechnet das Spiel selbst aus der Helligkeit (src/core/textures.ts). Die Kachelgröße je Material steht in `addHangarModel()` (Meter je Wiederholung).
- Licht: In `Hangar.blend` liegt die Sammlung `Hangar_Export` mit zwei Netzen. `Hangar_Huelle` (Boden, Wände, Decke; ohne unsichtbare Flächen)
  hat einen zweiten Satz Texturkoordinaten `Lightmap`; darauf rechnet Cycles das Licht der Deckenleuchten (Bild `Hangar_Lichtkarte`, 2048 px) und die
  Verdeckung durch nahe Gegenstände (Bild `Hangar_Verdeckung`, Reichweite 3,5 m). Beides zusammen wird `asset-src/tex/hangar_lightmap@2048.png`.
  `Hangar_Rest` (Details, Requisiten) trägt sein Licht in den Eckpunktfarben (`Col`).
- Kodierung: Helligkeit L → v = x / (1 + x) mit x = L / 0,2647, gespeichert als sRGB. Die Kontaktschatten sind absichtlich kräftiger als gerechnet
  (v · (1 − 0,75 · Verdeckung^0,6)), sonst gehen sie unter den vielen Deckenleuchten unter. Stärke im Spiel: `HANGAR_LIGHT` in src/game/interior.ts.
- Pipeline: Ein Bild `name@2048.png` in `asset-src/tex/` darf bis zu dieser Größe bleiben (sonst höchstens 1024 px). Modelle mit zweitem Satz
  Texturkoordinaten behalten ihn beim Packen (scripts/build-assets.mjs), sonst ginge die Zuordnung zur Lichtkarte verloren.
- Nach Änderungen am Hangar in Blender: beide Netze neu erzeugen, Licht und Verdeckung neu rechnen, Bild und GLB neu schreiben, `npm run assets`.
  Das Spiel leuchtet den Hangar dann nicht mehr selbst aus; fehlt die Lichtkarte, bekommen die Flächen wieder ein schwaches Eigenleuchten.

## Planetenböden von Poly Haven (Alpha 0.64)
- Quelle: polyhaven.com, Lizenz CC0. Rohdateien in `asset-src/tex-src/polyhaven/<Name>/` (col.jpg, nor.jpg in OpenGL-Ausrichtung, rough.jpg; je 2k).
  Welche Textur zu welchem Planetentyp gehört, steht in `asset-src/tex-src/polyhaven/ground.json`:
  Fels `rocks_ground_02`, Wüste `sand_01`, Eis `snow_02`, Vulkan `dark_rock`, Asche `moon_01`, Kristall `dark_rock_02`.
- `npm run assets` macht daraus `planet/ground/<Typ>` (Farbe), `planet/groundn/<Typ>` (Relief) und `planet/groundr/<Typ>` (Rauheit), je 1024 px WebP.
  Sie ersetzen die früheren KI-Bodenbilder gleichen Namens.
- Im Spiel (`groundShader` in src/game/surface.ts, Tabelle `GROUND`): Das Bild liegt in der eingescannten Größe (m), aus drei Richtungen projiziert,
  damit es an Hängen nicht verzerrt. Mit der Entfernung gröbere Stufen (7,3- und 41-fach) mit weniger Kontrast, dazu grobe Flecken gegen Wiederholung;
  bei flachem Blickwinkel weniger Kontrast (sonst Streifen). `tint` zieht die Fotofarbe zur Bodenfarbe des Planetentyps (planets.ts, ground[1]).
- Neue Textur: Ordner mit den drei Bildern anlegen, in ground.json eintragen, in `GROUND` Größe und Färbung setzen, `npm run assets`.

## Außenposten auf den Planeten (Alpha 0.65)
- Quelle: `asset-src/neu/aussenposten/Aussenposten.blend`, gebaut per Skript `asset-src/neu/aussenposten/posten_build.py` (in der Datei als Textblock `posten_build`,
  Aufruf `build_all()`). Maße in Metern, Vorderseite nach −Y, Ursprung = Boden in der Mitte des Hauptgebäudes.
  Hauptgebäude mit Tor und Rampe, schräge Flügel mit gelben Trägern, Turm mit Antenne und Schüssel, Geschütz; drumherum Lichtmasten, Fässer in Käfigen,
  Lader, Wagen, zwei Ladeplattformen, Tanks, Funkbake, Markierungspfosten, Abwehrgeschütz und ein Landefeld (PAD = (−62, −38)).
- Export: Kopien aller Teile der Sammlung „Posten“ zu einem Netz verbunden (Sammlung „Posten_Export“, ein Teilnetz je Material) →
  `asset-src/glb/station/Aussenposten.glb`, dann `npm run assets`.
- Im Spiel: `buildBaseModel()` in src/models/stationModels.ts ersetzt für alle Planetenbasen das frühere KI-Modell. Materialnamen `posten_*`
  bekommen die Hangarbilder (Metall, Lack, Boden); waagrechte Flächen tragen Staub bzw. Schnee in der Bodenfarbe des Planeten (`setOutpostDust` in surface.ts).
  Andockpunkt 12 m über dem Landefeld; Kollision nur für Teile über 1 m Höhe, damit das Landefeld frei bleibt.

## Baukasten (Alpha 0.66)
Gebäude und Umgebungen entstehen ab jetzt mit dem Baukasten: gemeinsames Texturblatt, Aufkleber-Atlas und eine Bibliothek von Bauteilen in Blender.
Alles dazu steht in `docs/baukasten.md`. Der Außenposten der Planeten ist das erste Gebäude daraus (`asset-src/neu/aussenposten/posten_kit.py`);
das frühere Skript `posten_build.py` bleibt nur als Vorgänger liegen. Auf Planeten nimmt das Gegenlicht jetzt die Farbe des Himmels am Horizont
(src/core/sky.ts), statt des blauen Raumlichts.

## Planetenoberflächen: Gelände, Himmel, Bewuchs (Alpha 0.69)

Alles entsteht im Spiel, ohne neue Dateien.

- **Gelände bis zum Horizont** (`src/game/surface.ts`): Die Höhenformel `hfun` gilt für die bespielbare Karte (8 × 8 km) und für ein grobes Netz drumherum (34 km, 125 m je Feld). Außerhalb der Karte läuft das Gelände als Bergland weiter; unter der Karte liegt das ferne Netz 70 m tiefer, am Rand schließt es an. Die Flüssigkeitsfläche reicht ebenso weit.
- **Bodenauflage** (im Bodenmaterial): Schnee, Sand, Asche, blankes Eis oder Reif liegen in Flecken auf flachen Stellen, mit der Höhe zunehmend. Auf dem Felsplaneten färbt eine Wiesenschicht die tiefen, flachen Lagen. Dunst sammelt sich in den Tälern und wächst mit der Entfernung. Die Werte je Planetentyp stehen in `SKYLOOK`.
- **Himmel** (`src/core/sky.ts`, `ATM_FS`): Verlauf mit Dunst am Horizont, Sonnenschein, ziehende Wolken aus Rauschen, Sterne im Zenit und ein Nachbarplanet als beleuchtete Sichel, bei manchen Sektoren mit Ring (Richtung, Größe und Farbe stehen je Sektor fest: `skyBody`). Aufruf über `setSurfaceSky` mit `clouds`, `cloudCol`, `stars`, `body`.
- **Bewuchs und Felsen** (`src/game/flora.ts`): Felsbrocken und Felsnadeln stehen fest über die Karte verteilt. Gras, Büsche und Bäume entstehen nur rund um die Kamera und ziehen mit; eine feste Zufallszahl je Zelle entscheidet über Ort und Größe, so steht jede Pflanze immer an derselben Stelle. Die Bilder für Gras, Busch und Nadelbaum werden einmal auf eine Zeichenfläche gemalt. Was wächst, steht je Planetentyp in `FLORA`.
- Seen spiegeln die Himmelsfarbe statt des Weltraums.

## Figuren: aufrechte Haltung, ruhiges Gehen, Blick zum Spieler (Alpha 0.71)

- **Fehler in der Umrechnung behoben** (`scripts/fbx-anim.mjs`, Schalter `--limbs`, in `scripts/anims.sh` überall gesetzt): Mixamo legt sein
  Skelett nach Markierungen in den Körper; Knie und Ellbogen sitzen dabei nicht genau in der Achse von Bein und Arm (bei der Händlerin
  steht der Unterschenkelknochen in Ruhe 11° schräg, obwohl das Bein gerade ist). Die Bewegung ist aber für die Knochen gerechnet: Deren
  Richtungen ergeben die natürliche Haltung (Knie beim Gehen 3–72°). Bisher wurde nur die Drehung gegenüber der Ruhe übertragen; die
  Schräge blieb als dauernde Beugung im Körper (10–17° zu viel im Knie, geduckter Gang, Stehen mit gebeugten Knien).
  Mit `--limbs` folgt die Achse des Beins (Hüftgelenk → Knöchel) und des Arms (Schulter → Handgelenk) der Knochenrichtung der Quelle;
  die Hüfte wird je Bild so nachgeführt, dass der tragende Fuß so hoch steht wie in der Quelle.
  Für neue Mixamo-Dateien gilt: immer `--limbs` angeben. Wie genau die Markierungen bei Mixamo sitzen, spielt dann kaum noch eine Rolle.
- **Ruhiges Gehen ohne Zeitlupe** (`animStep` in `src/models/charModels.ts`): Der Gehclip ist für 2,1 m/s gemacht, die Leute in den Stationen
  gehen 1,5 m/s. Statt den Clip langsamer abzuspielen, werden Schrittfolge und Schrittlänge gleichmäßig verringert; kürzere Schritte
  entstehen, indem das Stehen mit kleinem Gewicht mitläuft (`under`).
- **Blick zum Spieler** (`lookStep`): Hals und Kopf drehen sich zum Punkt `anim.look` (die Kamera), wenn er näher als 7 m und nicht hinter
  der Figur liegt; höchstens 60° zur Seite und 20° nach oben oder unten, weich nachgeführt. Die Drehung kommt nach dem Clip dazu.
  Achtung: Der Mischer von three.js schreibt einen Knochen nur neu, wenn sich der Clip-Wert ändert; `lookStep` merkt sich deshalb die
  Clip-Haltung, damit sich die Blickdrehung nicht aufaddiert.
- Prüfen: Figur im Testfenster über `charInstance` aufstellen, `animStep` schrittweise aufrufen und Bildfolgen rendern (Seite und vorn).

### Was noch fehlt (braucht neue Mixamo-Dateien)
Ein gemächlicher Gehclip (rund 1,4 m/s), Joggen und Rennen für die Figuren anderer Piloten, Drehen auf der Stelle, Sitzen, Anlehnen,
Arbeiten an der Konsole, Kiste tragen, weitere Gesprächsgesten. Herunterladen als FBX „mit Skin“, 30 Bilder je Sekunde, bei Gehclips „In Place“ aus.

## Fernmodell des Soldaten (Alpha 1.09)

Wachen in Städten sind die Soldatenfigur des Spielers (`buildSoldier`, sichtbar rund 17.500 Dreiecke; die 59.000 der Datei zählen alle acht Köpfe mit). Ab 45 m tauscht das Spiel die Netze gegen eine einfache Fassung mit rund 4.400 Dreiecken (`lod` an `SoldierVis`, Aufruf in `city.ts`; zurück unter 45 m, hin über 50 m). Die einfache Fassung kommt aus derselben Blender-Datei: `export_lod()` in `asset-src/neu/soldier/soldat_tp.py` schreibt `asset-src/glb/station/Soldat_lod.glb` (Decimate je Netz, gleiches Skelett, keine Bewegungen; die Blender-Datei bleibt unverändert). Das Spiel prüft beim ersten Wechsel, ob die Knochenliste beider Dateien gleich ist, und bleibt sonst beim vollen Modell. Nach einem neuen Export des Soldaten auch `export_lod()` neu ausführen.

## Ferrox-Jäger (Alpha 1.11)

Der Jäger der Ferrox ist das erste Modell nach dem Entwurf „Werkzeug, nicht Waffe“ (`docs/ferrox-entwurf.md`). Quelle: `asset-src/neu/ferrox/jaeger_kit.py` in `Ferrox.blend`, gebaut mit dem Baukasten; Ausgabe `asset-src/glb/station/Ferrox_Jaeger.glb` und `asset-src/data/kit_Ferrox_Jaeger.json` (Leuchtpunkte `fxeye`, `fxengine`). Im Spiel: `ferroxDrone()` in `src/models/ferrox.ts` holt die Vorlage, setzt die Materialien aus `ferroxMaterials()` und ein kleines Leuchten am Schneidkopf; `spawnEnemy` in `combat.ts` merkt sich die beiden Armknoten und bewegt sie in `updateEnemies`. Solange die Vorlage nicht geladen ist, fliegt der alte Jäger aus Grundformen (`DRONE_T`). Maßstab und Trefferkugel sind unverändert (Faktor 1,6, 13 m). Helligkeit: Das Blatt ist für Blender mit Umgebungslicht gemacht; im Spiel wird es aufgehellt (Farbe × 1,3, kühl getönt), bekommt weniger Metall und mehr Rauheit (sonst brennt die Sonne auf den Platten weiß aus) und ein schwaches Eigenlicht, damit die Schattenseite nicht im Schwarz verschwindet.

## Materialsatz für Böden (Alpha 1.12, zuerst auf Heimstatt II)

Anlass: der Artikel über Gelände und Texturen von Star Citizen (Bodenmaterial in Sätzen, die zusammenpassen, statt einer Textur je Gelände, mit Höhenkarten für saubere Übergänge).

- **Was der Geländeshader jetzt kann** (`groundShader` in `src/game/surface.ts`): drei Böden mischen. „fine“ liegt in Flecken auf flachen Stellen (bis etwa 14 Grad), „scree“ ist die Decke des sanften Geländes (bis etwa 20 Grad), das bisherige Bodenbild des Planetentyps bleibt für Hänge und für Flecken dazwischen; darüber wie bisher der Fels der Steilwände. Oberhalb der Schneegrenze endet der Bewuchs.
- **Übergänge nach Höhe:** Jeder Boden bringt seine Höhenkarte im Alphakanal des Farbbilds mit. Im Übergang gewinnt, was höher liegt: Steine ragen aus dem Gras, das Geröll liegt in Rinnen. Ohne Höhenkarte entscheiden allein die Anteile.
- **Eintragen:** je Sektor ein Satz in `GROUNDSET` (Bild, Kachelgröße in Metern, Zielfarbe, Stärke der Färbung). Ohne Eintrag bleibt der Shader, wie er war. Der Regler `gSetK` blendet einen Satz im laufenden Spiel aus (Vergleichsbilder; später für eine sparsame Grafikstufe).
- **Heimstatt II:** Wiese mit Steinnestern (`rocky_terrain_02`, ein Luftbild über 90 m, hier auf 12 m gelegt) in den Ebenen, Waldboden mit Gras und Zweigen (`forrest_ground_01`, 2 m) als Decke, Geröll (`rocks_ground_02`) an den Hängen. Beide Grasböden sind zur selben Farbe gezogen, sonst stehen die Wiesenflecken aus der Luft als dunkle Flächen im helleren Waldboden. Die frühere Wiesenfärbung des Bodens ist dort auf 15 % zurückgenommen.
- **Bilder im Asset-Weg:** `asset-src/tex-src/polyhaven/ground.json`, Schlüssel mit `l_` (`l_wald`, `l_gras`) sind weitere Böden, keine Planetentypen. Liegt im Ordner eine `disp.jpg`, schreibt `scripts/build-assets.mjs` sie als Höhe in den Alphakanal (auf 24 bis 255 gestaucht, weil WebP die Farbe unter Alpha 0 verwirft). Im Spiel lädt `groundLayer()` in `src/core/planetVis.ts` sie ohne Verdrängung.
- **Quellen:** polyhaven.com, CC0, je 2k; am 14.11.2026 mit Freigabe des Nutzers geladen (neun Dateien, 19,8 MB).
- **Vergleichsbilder:** `docs/bilder/boden-112-ebene.jpg`, `boden-112-hang.jpg`, `boden-112-luft.jpg` (je links vorher, rechts nachher, gleiche Kamera).

**Erste Probe ohne neue Bilder (verworfen):** Mit den Böden, die schon im Spiel lagen (Mondstaub als Erde, dunkler Fels als Schutt), wurde die Ebene nur eintönig braun und der Hang kaum anders. Ein Satz braucht Böden, die füreinander gewählt sind.

**Merken:**
- Der Hangwert im Shader ist `1 − Normale.y`, nicht die Steigung: 0,004 sind 5 Grad, 0,03 sind 14 Grad, 0,05 sind 18 Grad, 0,2 sind 37 Grad.
- Die Wiesenfärbung nimmt die hellen Flecken des groben Musters; ein weiterer Boden, der dieselben Flecken nutzt, liegt unsichtbar darunter.
- Vor dem Laden die Maße eines Poly-Haven-Materials prüfen (`api.polyhaven.com/info/<id>`, `dimensions` in Millimetern): `rocky_terrain_02` ist ein Luftbild und in echter Größe aus der Nähe unscharf.

**Nicht geprüft:** die Bildrate auf schwächeren Grafikkarten (in gemischten Bereichen liest der Shader bis zu einem Dutzend Bildpunkte mehr), und die übrigen Felsplaneten mit eigenem Satz (dort gilt weiter das eine Bodenbild).

## Materialsätze je Planetentyp (Alpha 1.16 und 1.17)

Der Materialsatz von Heimstatt II gilt als Regel für alle Planeten: `TYPESET` in `src/game/surface.ts` nennt je Planetentyp zwei weitere Böden (flache Senken, Decke des sanften Geländes); der bisherige Boden bleibt an den Hängen. Ein Eintrag in `GROUNDSET` für einen Sektor geht vor. `veg: true` heißt Bewuchs, der an der Schneegrenze endet; ohne `veg` gilt der Satz in jeder Höhe. Fehlt ein Bild, bleibt der Planet beim einen Bodenbild.

| Typ | Planeten | Senken | Decke |
|---|---|---|---|
| fels | Heimstatt II, Neuhafen IV (fahler gefärbt) | Wiese (`l_gras`) | Waldboden (`l_wald`) |
| wueste | Lichtwall Prime, Glutsand | rissiger Lehm (`l_lehm`, dry_ground_01) | Kiesebene (`l_kies`, sandy_gravel_02) |
| eis | Frostbiss, Nebelfrost | Eisfeld (`l_eisfeld`, snow_field_aerial auf 30 m) | Harsch (`l_harsch`, snow_01) |
| vulkan | Rotkessel, Schlacke Prime | Lavakruste (`l_kruste`, mud_cracked_dry_03) | Schlacke (`l_schlacke`, rock_ground) |
| asche | Aschewelt | Asche (`l_asche`, ground_grey) | verkohlter Schutt (`l_brand`, burned_ground_01) |
| kristall | Kernkristall | gesprungene Flächen (`l_sprung`, mud_cracked_dry_riverbed_002) | Bruchplatten (`l_bruch`, rocks_ground_06) |
| mond | Brocken | Staub mit Einschlägen (`l_einschlag`, moon_meteor_01) | Regolith (`l_regolith`, moon_02) |

Die Bilder kommen von Poly Haven (CC0): `scripts/fetch-boden-saetze.mjs` lädt sie als 1k-JPG (41 Dateien, 24,8 MB; darunter die Höhenkarten der fünf Hauptböden) und trägt sie in `ground.json` ein. Im Spiel sind das 14,5 MB mehr; sie werden erst beim Anflug des jeweiligen Planeten geladen. Der Mondboden bekam die Höhenkarte seines Ausgangsbilds (rocks_ground_02).

Je links ohne und rechts mit Satz:

| Brocken (Mond) | Rotkessel (Vulkan) |
|---|---|
| ![Mond](bilder/boden-117-mond.jpg) | ![Vulkan](bilder/boden-117-vulkan.jpg) |

| Frostbiss (Eis) | Kernkristall |
|---|---|
| ![Eis](bilder/boden-117-eis.jpg) | ![Kristall](bilder/boden-117-kristall.jpg) |

| Lichtwall Prime (Wüste) | Aschewelt |
|---|---|
| ![Wüste](bilder/boden-117-wueste.jpg) | ![Asche](bilder/boden-117-asche.jpg) |

Neuhafen IV: `bilder/boden-116-neuhafen-ohne.jpg` und `boden-116-neuhafen-mit.jpg`.

**Merken:**
- Die drei Böden eines Planeten müssen im Ton nah beieinander liegen und sich im Muster unterscheiden. Mit deutlichem Farbabstand stehen die Flächen als Pfützen im Gelände (erste Fassung der Wüste).
- `tint` mischt zur Zielfarbe. Auf dunklen Welten muss es fast 1 sein: Bei 0,8 schlug die helle Eigenfarbe des getrockneten Schlamms durch, die Lavakruste war beige.
- Beim Einstellen im Testfenster erst ein Bild rechnen lassen und dann die Werte setzen: Vor dem ersten Bild wird der Shader neu übersetzt und bekommt frische Werte, davor gesetzte gehen verloren (auch der Schalter `gSetK` für den Vergleich).
- Falschfarben (ein Boden rot, einer grün, `tint` 1) zeigen sofort, wo welcher Boden liegt.

**Schwächen:** In der Wüste bringt der Satz am wenigsten; Kies und Lehm haben wenig Zeichnung, die Grenzen zum Sand wirken aus der Nähe noch etwas wie Flecken. Auf der Aschewelt ist der Unterschied gering. Die Bildrate auf schwachen Grafikchips ist nicht gemessen (`gSetK` als Schalter ist da, aber nicht an die Einstellungen angeschlossen).
## Testschiff „Sperber“ (Alpha 1.14)

Eigener Entwurf aus dem Baukasten als Probe für Schiffe: `station/Testschiff` (4.708 Dreiecke, 471 KB, keine eigene Textur), Zusatzangaben `data/kit_Testschiff.json`. Liegt als Schaustück vor der Lichtwall-Werft (`src/game/testship.ts`, Materialien `shipMaterials()` in `src/models/kit.ts`). Bauweise und Lehren: `docs/baukasten.md`, Abschnitt „Schiffe mit dem Baukasten“.

![Sperber von hinten](bilder/testschiff-114-heck.jpg)

## Entfernte Schiffe (2026-11-18)

Auf Wunsch fliegen nur noch eigene Entwürfe (Elster, Kormoran, Würger, Wisent) sowie vorerst Venom (Startschiff, Kaufmodell)
und Pfeil (Kaufmodell). Entfernt wurden die Klassen Falke (Modell Striker), Habicht (Executioner), Maulwurf (Imperial) und
Kärrner (Insurgent) samt dem ganzen Quaternius-Paket. Die Patrouillenjäger der Bastion (vorher Bob, Challenger, Spitfire,
Dispatcher) fliegen jetzt den Würger (`buildAllyModel` in src/models/playerShips.ts).

- Spielstände: `RETIRED` in src/data/ships.ts listet die alten Klassen mit Kaufpreis. `retireShips()` in src/game/state.ts macht
  beim Laden aus jedem solchen Schiff (aktiv oder geparkt) eine Venom, schreibt den Kaufpreis gut, lässt Ausbaustufen und Module
  und legt Ladung, die nicht mehr passt, ins Stationslager (aktives Schiff: Heimatstation). Der Funk meldet das nach dem Laden.
- Ersatz an Stellen, die die alten Klassen nutzten: Wracks in Kapitel 3 (Kormoran, Würger), Bergungswracks auf Planeten
  (Venom, Elster, Würger, Kormoran), Flugverkehr an Städten (Venom, Elster, Würger, Kormoran, Pfeil).
- Lackierungen gab es nur für das alte Paket; die Auswahl im Hangar erscheint erst wieder, wenn ein Modell Farbvarianten hat.

## Kasinoschiff „Feierabend“ (dritte Fassung, 2026-12-27)

Schiff, Deck und Einrichtung sind eigene Modelle aus Blender (`asset-src/neu/feierabend/`, Ablauf in `docs/kasino.md`). Die Oberflächenbilder
`asset-src/tex-world/feierabend_*` rechnet `fe_tex.py` selbst: Marmor, Nussbaum, Onyx, Metall, Stoff, Filz, Teppich, Putz. Nur die Narbung des
Leders stammt aus `leather_white` von Poly Haven (CC0, lag schon im Projekt).
