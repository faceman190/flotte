# Meridian „Vesper“

Reiseyacht für zwei Piloten und vier Gäste, eingebaut am 2.12.2026. **Eigenes Modell** von Face, gebaut per Python in Blender 5.3 im
eigenen Projekt `expedition-tern/vesper` (Ordner neben `letzte-flotte`, Skripte `v_*.py`). Auftrag: „Bereite die Vesper zum Export und
Einbau in meinem Browser-Spiel vor“, dann „Ja, einbauen“. Eigener Entwurf, kein Schiff aus einem anderen Spiel nachgebaut.

![Vesper schräg von vorn (Blender-Bild)](bilder/vesper-schraeg.jpg)

| | |
|---|---|
| Maße | 36,6 × 18,6 × 6,8 m (Länge, Breite über die Ausleger, Höhe auf dem Fahrwerk) |
| Besatzung | 2 Piloten, 4 Gäste |
| Spielwerte | `vesper` in `src/data/ships.ts`: 52.000 Cr, Rumpf 230, Schild 180, Tempo 300, Fracht 40, Scanner 2400, keine Flugkörper (vorläufig) |
| Modell | `asset-src/glb/ship/Vesper.glb` 287 000 Dreiecke (3,8 MB gepackt, mit den Musterbildern), `VesperFern.glb` 43 500 (0,5 MB) |
| Begehbar | ja, Laufkarte `asset-src/walk/Vesper.json` (Raster 0,1 m), 114 m² von der Rampe bis in die Kanzel |

## Aufbau
- Außen: zwei flache Schalen mit durchgehendem Glasband, geschlossener Glasbug, Schulterschilde mit Goldfuge, Deckaufbau mit Oberlicht,
  zwei Ausleger an Armen, Seitentür an Backbord (geschlossen gebaut, ohne Bewegung).
- Innen: Kanzel (Boden 0,45 m tiefer) mit Blick durch den Glasbug, Eingang mit Küche, Salon mit Kartentisch unter dem Oberlicht,
  Mittelgang, zwei Suiten mit Bad und Ankleide, Heckfoyer mit Spinden und Werkbank, Heckrampe.
- Antrieb: zwei flache Hecktriebwerke, zwei an den Auslegern, vier Hubdüsen unter den Auslegern, zwölf Gruppen Lagedüsen (36 Düsen).

![Spielmodell, Bug](bilder/vesper-spielmodell-bug.jpg)

## Muster (seit 2026-12-02, zweiter Schritt)
Holz, Leder, Stoff, Teppich, Marmor und die Bildschirmbilder sind im Nahmodell Bilder (512 px). Sie sind aus den berechneten
Blender-Mustern gebacken (`expedition-tern/vesper/skripte/v_spiel.py`) und liegen in echter Größe auf den Flächen: Texturkoordinaten
in Metern / 2, gespiegelt wiederholt. Die Bildschirme nutzen ihre eigenen Texturkoordinaten. `gltfShips.ts` überschreibt bei diesen
Materialien (Name mit „(Spiel)“ oder mit Relief-/Leuchtbild) Metall und Rauheit nicht mehr mit den Werten für Lackierungen.
Licht und Spiegelungen bleiben die des Spiels; die Blender-Bilder mit 39 Lampen und Dunst erreicht es nicht.

## Bewegliche Teile (`DOORS.Vesper` in `src/models/gltfShips.ts`)
- `rampe`: Heckrampe schwenkt um 21,8° nach unten (Scharnier z −10,2 in der GLB).
- `fwn`: Bugbein klappt nach vorn in den Bugschacht (Gelenk y −0,8, z 10,25).
- `fwh`: beide Hauptbeine um eine gemeinsame Querachse nach hinten in ihre Schächte (y −0,35, z −7).
- Nachgemessen (Blender und im Spiel): eingefahren liegt nichts außerhalb der Unterseite und nichts über dem Kabinenboden.
  Es gibt keine Schachtklappen; im Flug sind die Schächte offen.

## Im Code
- `src/data/ships.ts` (`vesper`), `src/models/gltfShips.ts` (`DOORS`, `RAMP_ENTRY`: Tür 11,122, Fuß 17,27, halbe Breite 1,63),
  `src/game/ausstieg.ts` (Ausstieg über die Rampe), `src/game/laderaum.ts` (nur das Foyer, ohne Kistenreihen und Stellplatz),
  `src/models/playerShips.ts` (vier Triebwerke, verdeckte Kanone unter dem Kinn), `src/game/hilfsduesen.ts` (Hub- und Steuerdüsen),
  `src/ui/hud.ts` (Umriss).
- Noch nicht: Ich-Sicht (`cockpit.ts`), Verkehr (`city.ts NPC_CLS`), eigene Klänge.

## Neu erzeugen
1. In `expedition-tern`: Schiff bauen (`vesper/skripte/vesper.py`), dann `sh ../letzte-flotte/asset-src/neu/vesper/vesper_spiel.sh`
   (Export mit Mustern `v_spiel.py`, `scripts/simplify-hard.mjs`, `scripts/build-walkmap.mjs`;
   Zahlen in `asset-src/neu/vesper/vesper-spiel.json`).
2. `Vesper.glb`, `VesperFern.glb`, `Vesper.look.json` nach `asset-src/glb/ship/`, `Vesper.walk.json` nach `asset-src/walk/Vesper.json`.
3. `npm run assets`, danach **`node scripts/build-gesicht.mjs`** (der volle Lauf löscht sonst die Gesichtsteile `lazy/Gesicht_*` aus der Paketliste).
4. Gelenke in `DOORS.Vesper` mit `vesper-spiel.json` → `gelenke` vergleichen.

![Laufkarte (blau begehbar, Nase oben)](bilder/vesper-laufkarte.png)
