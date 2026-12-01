# Milan: leichter Jäger, das Startschiff

Gebaut am 25.11.2026. Wunsch des Nutzers: Die Venom (gekauftes Modell) soll raus und durch ein eigenes Schiff ersetzt werden. Vorgaben:
- kleiner Jäger mit einem Sitz und Cockpit
- plausibel, also mit Einstieg
- Platz für ein bisschen Fracht, etwa eine Kiste mit 10 Einheiten hinten mit Öffnung
- ausfahrbares Fahrwerk
- „besser als alles bisher“

Es ist ein eigener Entwurf ohne Vorbild. Der Name passt zu den anderen Greifvögeln der Bastion (Würger, Elster, Kormoran).

![Bauplan](bilder/milan-bauplan.jpg)
![Schräg](bilder/milan-schraeg.jpg)
![Hangar](bilder/milan-hangar.jpg)
![Frachtfach](bilder/milan-fracht.jpg)
![Landebeine im Spiel](bilder/milan-spiel-fuss.jpg)
![Bugbein](bilder/milan-fahrwerk.jpg)

## Maße und Aufbau

15,8 × 11,6 × 4,3 m (Fahrwerk ausgefahren). Achsen wie bei Würger und Elster: +X nach vorn, +Y Backbord, +Z oben, Boden bei z = 0. Rund 205.000 Dreiecke in Blender.

- **Rumpf:** Superellipsen-Spanten aus der Tabelle `TBL` mit Ogivnase und dunklem Radom. Breiter Mittelrumpf mit Seitenkante, flaches Heck mit zwei Schubdüsen. Oben Taubengrau, unten Graphit, wenige orangene Akzente. Plattenfugen und Nieten im Shader (UV „Platten“, wie bei der Elster).
- **Seiteneinläufe:**
  - Schaufel mit schräger Mündung
  - Grenzschichtspalt mit Splitterplatte, Abstandshaltern und Lochfeld
  - Lippe, dunkler Kanal und Verdichterrad tief im Kanal
- **Kanzel:** einteilige Blase mit Bügel, hinterem Rahmen und Schienen. Sie ist hinten angeschlagen und klappt vorn hoch. Darunter das Cockpit:
  - Schleudersitz mit Gurtzeug und Zuggriff
  - Tafel mit drei Anzeigen, Blendschutz und HUD
  - Mittelknüppel, Schubhebel, Seitenkonsolen, Pedale, Avionikkasten
- **Rückengrat mit Frachtfach:** Im Heck des Grats liegt ein Fach für genau eine Normkiste (1,2 × 0,8 × 0,8 m = 10 E). Es hat Zurrschienen, eine Leuchte und eine Heckklappe, die oben angeschlagen ist und nach oben aufklappt.
- **Flügel:** Schulterflügel mit Wurzelleiste über den Einläufen, echtem Profil (NACA, 5 → 4 %), Klappen- und Querruderfugen, Ruderantrieben, Kantenleiste und Laufweg. An den Spitzen sitzen Startschienen mit Flugkörpern, Positionslichtern und orangen Spitzenbändern.
- **Leitwerke:** zwei Seitenleitwerke, 21° nach außen geneigt, mit Ruderfuge, Licht und Zeichen der Bastion. Dazu zwei Bauchflossen.
- **Fahrwerk (einziehbar), seit 25.11.2026 Landebeine mit Füßen statt Rädern.** Der Nutzer: Raumschiffe starten senkrecht. Bauteile `bein_fuss()` und `foot()` in `mil_kit.py`, dieselben wie bei der Dohle:
  - **Bugbein:** fährt nach hinten in einen Schacht. Federbein mit Kolben, Gabel, Drehmomentlenker, Landescheinwerfer, Lenkzylinder und zwei Schachtklappen. Fuß 0,54 × 0,38 m.
  - **Hauptbeine:** fahren nach vorn in die Rumpfseiten. Knickstrebe mit Verriegelung, Beinklappe hinter dem Bein (deckt eingefahren den Schacht) und vordere Klappe. Fuß 0,64 × 0,38 m.
  - Fuß: Gummisohle, Warnkante, Teller mit Rippen, Querbolzen (der Fuß kippt), zwei Federdämpfer, Bodenkontaktfühler.
  - Gelenke unverändert; die Füße passen in die alten Radschächte.
- **Einstieg:** Bordleiter links unter der Kanzel hinter einer Klappe, dazu Trittmulde und Haltegriff.
- **Sonst:**
  - Werkzeuglaser als Kugelkopf unter dem Kinn
  - zwei Kanonen an den Rumpfseiten
  - IR-Sensor vor der Kanzel, Staurohr, Anstellwinkelgeber
  - Steuerdüsen, NACA-Einlass, Wartungsklappen, Tankstutzen, Antennen
  - Formations-, Blitz- und Hecklichter
  - Beschriftung: ML 01, MILAN, RETTUNG, EINSTIEG, TREIBSTOFF, FRACHTFACH, GEFAHR ANSAUGUNG, NICHT BETRETEN
  - Gebrauchsspuren

## Bewegliche Teile

Die Teile hängen in Blender an Gelenken (`gelenk()` in `mil_kit.py`). `zustand(fw, fracht, leiter, kanzel)` stellt jeden Zustand. `mil_export.py` gibt ihren Materialien die Endung „ |<kennung>“ und rechnet die Gelenke in die Koordinaten der GLB-Datei um (Blender (x, y, z) → Datei (y, z, x)). Ergebnis: `mil-gelenke.json`.

| Gruppe | Teile | im Spiel |
|---|---|---|
| fw (0 unten … 1 eingefahren, 3,2 s) | Bugbein, zwei Bugklappen, zwei Hauptbeine mit Beinklappe, zwei vordere Klappen | `setGear` in `src/models/gltfShips.ts`: im Flug eingefahren, im Landeanflug und am Boden ausgefahren |
| fracht (1,6 s) | Heckklappe | `setDoors`: am Boden offen, im Hangar mit dem Rampenschalter, im Flug, wenn der Traktorstrahl eine Kiste heranzieht |
| leiter (2,2 s) | Leiterklappe, Leiter (gleitet aus dem Schacht) | `setDoors`, aber nur bei ausgefahrenem Fahrwerk (`boden`) |
| Kanzel | Glas, Bügel, Rahmen | `setKanzel` (Gelenk am hinteren Rahmen, 0,62 rad) |

Neu in `gltfShips.ts` dafür:
- Drehachsen in allen drei Richtungen (`axis`) und Teile, die geöffnet gebaut sind (`inv`)
- Gruppen nur am Boden (`boden`)
- je Fassung (Nah- und Fernmodell) eigene Gelenke
- Fahrwerk, das wirklich ein- und ausfährt; die Landehöhe wird vor dem ersten Einfahren gemessen

## Im Spiel

- Klasse `milan` (`src/data/ships.ts`) ist das Startschiff (`STARTER`). Werte: Hülle 115, Schild 45, Tempo 290, Wendigkeit 1,05, Fracht 10, Munition 300, 2 Flugkörper, Bergbaulaser 1.
- Die Venom ist entfernt: Klasse, Modell und Dateien. Spielstände mit einer Venom bekommen einen Milan (`RETIRED`, `state.ts` `retireShips`). Ladung über 10 E geht ins Stationslager.
- Anker in Schiffskoordinaten (Mitte des Modells 0,283 / 0 / 2,14):
  - Düsen ±0,8 / 0,16 / 7,83
  - Kanonen ±1,04 / 0,6 / −2,6
  - Laser 0 / −0,46 / −5,74
  - Ladepunkt hinter der Heckklappe 0 / 1,11 / 8,28 (`kisten.ts` `KLAPPE`)
- HUD-Umriss `SIL.milan` (`src/ui/hud.ts`). Der Bordrechner hängt beim Milan keine Leiter an die Kanzel, er hat seine eigene (`eigeneLeiter`).
- Weg: `sh asset-src/neu/milan/mil_spiel.sh`, danach `npm run assets`.
  - `Milan.glb`: 205.000 → 116.000 Dreiecke
  - `MilanFern.glb`: 33.000 Dreiecke

## Cockpit und Ich-Sicht im Flug

**Seit 01.12.2026 kommt das Cockpit der Ich-Sicht aus `asset-src/neu/cockpit/cp_milan.py` (Stil 2, siehe `docs/cockpits.md`, Abschnitt „Milan auf dem Stand des Würgers“).** Der Rest dieses Abschnitts beschreibt die erste Fassung (Stil 1); `mil_cockpit.py` liefert weiter das grobe Cockpit im Schiffsmodell für den Blick von außen.

Taste K schaltet im Flug in die Cockpit-Sicht (Einstellung `cockpit`, bleibt gespeichert). V mit der Maus dreht den Kopf. Radar und Schiffsanzeige des HUD sind dann aus, sie stehen auf den Anzeigen der Tafel. Andere Schiffe haben noch kein Cockpit, dort meldet der Funk das.

- **Modell:** `mil_cockpit.py` (wird von `mil_kit.py` ausgeführt, Sammlung „Cockpit“).
  - Wanne mit Spanten, Stringern und Wandfeldern, Schleudersitz, Tafel mit drei Anzeigen, Mittelkonsole, Blendschutz mit Sichtgerät, Seitenkonsolen (links Schub, rechts Steuerknüppel), Kanzel innen.
  - Helfer im Tafel-Raster: `platte`, `schild`, `kipp`, `knopf`, `taste`, `leuchte`, `anzeige`, `rund`, `leuchtfeld`, `plakette`, `duese`, `sicherung`.
  - Augpunkt `AUGE` (2,36 / 0 / 3,22), im Spiel 0 / 1,08 / −2,077. Die Tafel steht 1,0 m vor dem Auge.
  - Prüfbilder: `mil_lauf.py -- cp_pilot cp_links cp_rechts cp_tafel cp_konsole cp_oben`.
- **Zwei Dateien:**
  - `Milan.glb` trägt vom Cockpit nur Teile ab 14 cm (Materialname mit ` ~cp`), für den Blick von außen.
  - `MilanCockpit.glb` (`mil_export_cockpit.py`, Ordner `deco`) trägt alles in voller Auflösung: 108.000 Dreiecke, 1,7 MB im Spiel. Dazu Kanzel und Dichtung.
  - Eckfarben sind Daten: R = Verdeckung (Cycles), G = Kantenabrieb (1 auf Fasen an scharfen Kanten).
- **Im Spiel:** `src/game/cockpit.ts`.
  - Das Cockpit hängt am Schiff und wird im zweiten Durchgang gezeichnet (wie der eigene Körper zu Fuß, eigene Tiefe, nah 3 cm). Die groben Cockpitteile und die Kanzel des Schiffsmodells sind solange aus.
  - Anzeigen sind Zeichenflächen: Systeme, Lage (Radar 3 km), Ziel, Bordrechner, Sichtgerät.
  - Shader: Verdeckung, Kantenabrieb, Kabinenlicht, Schein der Anzeigen, beleuchtete Beschriftung.
  - Sonne fällt nur durch die Kanzelöffnung: Die Öffnung ist als Ebene mit Umriss beschrieben, der Shader prüft je Bildpunkt, ob der Weg zur Sonne hindurchführt. So wandern Lichtflecken durch die Wanne, wenn das Schiff dreht.
  - Stellwerte `CP_TUNE` (Kabinenlicht im All und über Planeten, Abrieb, Verdeckung, Schein).
- **Neues Cockpit für ein anderes Schiff:** Eintrag in `COCKPITS` (Datei, Augpunkt, Länge) und die Maße der Kanzelöffnung im Shader (bisher fest für den Milan).

## Dateien

`asset-src/neu/milan/`:
- `mil_kit.py` (Bau; Helfer aus `../elster/els_kit.py`)
- `mil_lauf.py` (ohne Fenster bauen und rendern)
- `mil_cockpit.py` (Cockpit), `mil_export_cockpit.py` (Cockpit-Datei fürs Spiel)
- `mil_export.py`, `mil_spiel.sh`
- Bilder `mil-*.jpg`

```bash
cd asset-src/neu/milan && /c/EXTRA/Blender/blender.exe -b --python mil_lauf.py -- alle
cd asset-src/neu/milan && /c/EXTRA/Blender/blender.exe -b --python mil_lauf.py -- bauplan
```

Ansichten: schraeg, draufsicht, seite, front, heck, hangar, cockpit, detail, weltraum, unten, fahrwerk, fahrwerk2, fracht, leiter, einstieg, halb (Fahrwerk halb eingefahren).

## Gelernt

- Beim Umhängen an ein Gelenk die Lage über `matrix_parent_inverse` halten. `matrix_world` gleich nach dem Setzen der Eltern rechnet noch mit der alten Lage des Gelenks, und alles war doppelt verschoben.
- Die Haupträder fuhren zuerst nach innen und hätten sich in der Mitte berührt. Nach vorn eingefahren bleiben sie nebeneinander.
- Cockpit: Abrieb aus Eckpunkten lief über ganze Flächen und fleckte Griffe schwarz-weiß. Jetzt zählt nur die Fase an einer scharfen Kante.
- Cockpit: GLTFLoader schaltet bei Eckfarben `vertexColors` ein. Trägt die Farbe Daten, muss das aus, und der Shader liest das Attribut selbst.
- Cockpit: Ohne Schatten wirkte die Wanne flach und hell. Der Sonneneinfall durch die Öffnung (Rechnung im Shader) macht das meiste aus.
- Der Mitteldecker schnitt mit der Wurzelleiste in die Einlaufmündung. Als Schulterflügel liegt die Leiste über den Einläufen.
- Schrift auf Wölbungen (Einlauf, Grat, Flügelunterseite) taucht ein und wirft einen Schatten. Abhilfe: in ein Netz wandeln und per Shrinkwrap auflegen (`wrap_text`).

## Offen

- Cockpit: Pilot (Arme, Beine) ist in der Ich-Sicht nicht zu sehen. Steuerknüppel und Schubhebel bewegen sich nicht mit.
- Cockpit: Teile im Inneren (Sitz, Tafel) werfen keinen Schatten.
- Rückmeldung des Nutzers.
- Lackierungen aus der Werft greifen nicht (eigene Materialien wie bei allen eigenen Modellen).
- Die Fracht von 10 E ist knapp für Stationsaufgaben mit 15 bis 25 Einheiten (Ausbau oder größeres Schiff nötig).
