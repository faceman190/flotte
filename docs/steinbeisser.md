# Steinbeißer

Bergbauschiff für eine Person, eingebaut am 24.12.2026. **Entwurf und Modell von Face** (`miner.glb`, 87 MB, 903 000 Dreiecke, 99 Bilder, sieben
Bewegungen). Auftrag: „im blender ordner ist ein miner.glb. einfügen“. Der Name steht als Beschriftung auf dem Rumpf („STEINBEISSER“, Nummer 12).
Aufbereitung im Ordner `expedition-tern/miner` (neben `letzte-flotte`).

![Steinbeißer im Hangar der Bastion](bilder/steinbeisser-hangar.jpg)

| | |
|---|---|
| Maße | 22,6 × 15,2 × 7,2 m |
| Spielwerte | `steinbeisser` in `src/data/ships.ts`: 19.500 Cr, Hülle 290, Schild 90, Tempo 215, Fracht 160, Bergbaulaser 2,4 (Elster 1,7), 6 Sprengladungen (alles vorläufig) |
| Nahmodell | `asset-src/fertig/nah/Steinbeisser.glb`, 858 000 Dreiecke, 34 MB, auf Abruf geladen |
| Fernmodell | `asset-src/glb/ship/Steinbeisser.glb`, 102 000 Dreiecke, 2,7 MB gepackt |
| Begehbar | ganz: Cockpit, Kabine, Erzanlage, Schleuse (`asset-src/walk/Steinbeisser.json`, Raster 0,1 m) |

## So funktioniert es
- **Bewegungen aus der Datei:** Anders als bei den übrigen Schiffen sind die Bewegungen nicht im Programm nachgebaut, sondern stammen aus dem Modell.
  Die langen Abläufe („Start“, „Landung“, „Bergbaulaser“ …) sind in Gruppen zerlegt: `fw` Fahrwerk und Kühler, `rampe` Hecktreppe mit Tür, `lift`
  Bodenlift, `d1` bis `d3` und `nass` Schiebetüren, `arm` Bergbauarm. `gltfShips.ts` stellt sie nach dem Fortschritt der Gruppe (`clips`, `spurenVon`).
- **Hecktreppe:** Haupteingang, wird bedient wie die Laderampen (Schalter in der Schleuse und am Fuß der Treppe), nur für Personen.
- **Bodenlift** (`bordlift.ts`): [E] auf der Bühne fährt durch zwei Bauchklappen auf den Boden und zurück, unten läuft man hinaus und wieder hinauf. Neben
  dem Schacht und draußen unter dem Rumpf kann man ihn rufen. Nur am Boden, vor dem Start fährt er ein.
- **Schiebetüren:** gehen auf, wenn man davorsteht, und schließen dahinter.
- **Bergbauarm** (`bergarm.ts`): klappt aus, sobald der Laser gewählt ist, erst dann feuert er. Der Strahl kommt aus dem Laserkopf, die Brechwalzen drehen.
- **Triebwerksgondeln:** schwenken beim Steigen und in Bodennähe nach unten wie in der Startbewegung des Entwurfs, die Rotoren drehen mit dem Schub.
- **Cockpitsicht (Taste K):** das echte Cockpit aus dem Modell (`cockpit.ts`: `BRUECKEN`), wie bei der Krake.

## Bilder
| | |
|---|---|
| ![Bergbaulaser](bilder/steinbeisser-laser.jpg) | ![Schwebeflug mit geschwenkten Gondeln](bilder/steinbeisser-schweben.jpg) |
| ![Gelandet, Treppe und Lift unten](bilder/steinbeisser-planet.jpg) | ![Cockpitsicht](bilder/steinbeisser-cockpit.jpg) |
| ![Schleuse mit Bodenlift](bilder/steinbeisser-schleuse.jpg) | ![Erzanlage](bilder/steinbeisser-erzanlage.jpg) |
| ![Kabine](bilder/steinbeisser-kabine.jpg) | |

## Im Spiel geprüft (24.12.2026, eigener Testbrowser, Einzelspieler)
- Hangar der Bastion: Treppe hinauf und hinunter, Schalter der Treppe, alle Schiebetüren, Lift an Bord und von draußen gerufen, durch alle Räume bis zum Sitz.
- Abheben, Fahrwerk, Kanonen, Bergbaulaser an einem Asteroiden, Cockpitsicht, im Flug aufstehen und wieder ans Steuer (Lift und Treppe sind dann gesperrt).
- Zurück in den Hangar gelandet; auf einem Planeten im freien Gelände gelandet, über den Lift hinaus, über die Treppe an Bord, wieder gestartet.
- Werft: Eintrag, Bild und Werte. Fernmodell aus rund 230 m.
- Bildrate im selben Testlauf ähnlich wie bei Milan und Krake (Halle 39 bis 42, All 43 bis 55 Bilder/s; nebenher lief ein anderes Spiel).

## Nicht geprüft, offen, weggelassen
- Mehrspieler nicht geprüft. Bergbauarm, Bodenlift und Gondeln werden nicht zu den anderen Spielern übertragen.
- Aus der Datei nicht übernommen: Werkzeugwechsel des Arms (Greifer, Sonde), Entladen der Erzbehälter, Drehen des Sitzes, Dachluke.
- Die Schirme im Cockpit zeigen feste Bilder aus dem Modell, keine Spielwerte; keine eigenen Hände am Steuer.
- Kein Platz für ein Bodenfahrzeug. Spielwerte und Preis sind vorläufig.

## Neu erzeugen
Schritte in `expedition-tern/miner/EINBAU.md`. Danach `npm run assets` und **immer** `node scripts/build-gesicht.mjs`.

## Strahlen

Triebwerke, Laser und Licht: `docs/strahlen.md`. Beim Schweben arbeiten die Haupttriebwerke mit (`HUB.k`), ihre Strahlen schwenken mit den Gondeln.
