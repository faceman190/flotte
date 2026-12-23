# Krake

Schwerer Minenleger, eingebaut am 23.12.2026. **Entwurf und Modell von Face** (`krake.glb`, 199 MB, 3,76 Mio. Dreiecke). Auftrag: „Füge das Schiff
hinzu, versuche möglichst die Details zu behalten. 50 MB sind okay. Füge Rampe hinzu, mache dir Gedanken über den Aufzug, wie der funktioniert für
die verschiedenen Decks. Entferne SCU.“ Umbau in Blender im Ordner `expedition-tern/krake` (neben `letzte-flotte`, Skripte `k_*`).

![Krake vor der Bastion (im Spiel)](bilder/krake-flug.jpg)

| | |
|---|---|
| Maße | 125 × 70 × 21 m (Länge, Breite, Höhe), drei Decks |
| Spielwerte | `krake` in `src/data/ships.ts`: 118.000 Cr, Hülle 820, Schild 340, Tempo 185, Fracht 300, Munition 1000, 24 Raketen (alles vorläufig) |
| Nahmodell | `asset-src/fertig/nah/Krake.glb`, 2,49 Mio. Dreiecke, 45,2 MB, schon fertig gepackt. Entfernt sind nur Flächen, die nie jemand sieht |
| Fernmodell | `asset-src/glb/ship/Krake.glb`, 249 000 Dreiecke, 4,6 MB gepackt |
| Begehbar | ganz, Laufkarte `asset-src/walk/Krake.json` (Raster 0,15 m, 78 Lampen, 17 Bereiche) |

![Brücke, Taste K](bilder/krake-bruecke.jpg)
![Rampe](bilder/krake-rampe.jpg)

## So funktioniert es
- **Laden:** Das Spiel lädt zuerst nur das Fernmodell. Das große Nahmodell kommt auf Abruf, sobald das Schiff nah ist oder man an Bord geht
  (`gltfShips.ts`: `NAH`, `nahLaden`, `nahBereit`). Räume, die man gerade nicht sehen kann, sind ausgeblendet (Bereich im Materialnamen `~bruecke`).
- **Rampe:** Zwei Bauchklappen öffnen, dann senkt sich ein Stück Boden im Backbord-Laderaum, am Ende fährt ein Auszug bis zum Boden. Geschlossen ist
  sie Laderaumboden, auf dem man läuft; man kann auch darauf stehen, während sie fährt. Schalter im Laderaum.
- **Fahrwerk:** Bugbein und vier Hauptbeine mit Klappen. Gelandet liegen die oberen und unteren Minenwerfer an, im Flug richten sie sich auf.
  Start und Landung im Hangar dauern bei Schiffen über 100 m länger, damit das Fahrwerk vor dem Aufsetzen ganz draußen ist.
- **Aufzug** (`src/game/aufzug.ts`): eine Bühne, drei Halte (Laderaum, Hauptdeck, Minendeck). Schiebetüren sind nur dort offen, wo die Bühne steht,
  sonst sperren sie den Schacht. Auf der Bühne: Tasten 1 bis 3, oder [E] (vom Hauptdeck dorthin, wohin man blickt). Neben jeder Tür eine Ruftafel.
  Wer über die Rampe kommt, findet die Bühne unten, wer vom Pilotensitz aufsteht, auf dem Hauptdeck.
- **SCU:** Alle SCU-Kisten und Beschriftungen sind weg. Im Steuerbord-Laderaum stehen dafür die Kisten des Spiels, je nach echter Fracht.
- **Brückensicht (Taste K):** kein eigenes Cockpitmodell, sondern die echte Brücke, Blick vom Steuerstand in der Mitte (`cockpit.ts`: `BRUECKEN`).
- **Licht:** acht Punktlichter wandern zu den nächsten der 78 Lampen (`meshRoom.ts`).

![Gelandet auf Heimstatt II](bilder/krake-planet.jpg)

## Nebenbei behoben (gilt für alle Schiffe)
- Auf Planeten hob die Tageslicht-Anpassung die Dämpfung der Innenleuchten wieder auf, es blendete an Bord (`interior.ts` `dimRoomGlow`).
- Schiff mit Laderaum, aber ohne Stellplatz (Dohle, Neuntöter, Krake): [E] vom Fahrzeug aus ging nicht an Bord (`main.ts`); stand doch ein Fahrzeug
  darin, brach jedes Bild mit einem Fehler ab (`laderaum.ts`, `fahrzeuge.ts`, auch alte Spielstände werden beim Laden gerichtet).

## Im Spiel geprüft (23.12.2026)
Hangar, Rampe hinauf, hinab, öffnen, schließen und mitfahren, Aufzug mit Tasten, [E] und Ruftafel, gesperrte Schachttür, alle Decks, Pilotensitz,
Start, Flug, Kanonen, Brückensicht, Aufstehen im Flug, Andocken, Kisten, Landung im Gelände, Rampe ins Gras, Abheben, Werft, Probebau.
Nicht geprüft: Mehrspieler, Handy, Raketen, Bildrate auf anderen Rechnern (Zeichenaufwand je Bild hier wie beim Neuntöter).

## Offen
- Sie legt noch keine Minen. Die Türme bewegen sich nicht, geschossen wird aus der Doppelkanone am Bug.
- Kein Bodenfahrzeug an Bord: Die Rampe endet zwischen den Bauchklappen.
- Der Aufzug läuft bei jedem Spieler für sich, er wird im Mehrspieler nicht abgeglichen.
- Brückensicht ohne Hände und ohne laufende Schirme, die Anzeigen am Bildrand bleiben an.
- Preis und Werte sind Vorschläge. Keine Schadenszustände, keine eigenen Klänge.

## Neu erzeugen
Schritte in `expedition-tern/krake/EINBAU.md`. Danach `npm run assets` und **immer** `node scripts/build-gesicht.mjs`.
