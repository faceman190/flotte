# Strahlen: Triebwerke, Bergbaulaser, Kanonen, Licht (zweite Runde, seit 2026-12-24)

Alles in `src/game/strahl.ts`, seit dem 24.12.2026 für alle Schiffe (zuerst am Steinbeißer erprobt). Die alten Kegel und Zylinder sind entfernt.
Kanonen: `src/game/kanonen.ts` und `src/game/bolts.ts`. Offen aus dem Vorschlag: Hitzeflimmern.

## Düsenstrahl
- `machJet`/`stellJet`: Der Shader läuft je Bildpunkt durch ein Volumen (Kern, Stoßknoten, Mantel mit laufenden Wirbeln). In der Luft schlanker als im
  All. Eine Düse hat zwei Halbachsen (`rx`, `ry`), breite Gitter bekommen also flache Strahlen.
- Farben (`ARTEN`): `heiss` (blau, unsere Schiffe), `kalt` (Steuerdüsen), `warm` (Frachter, Tanker, Passagierschiffe), `ferrox` (violett).
- Der Glühpunkt (Sprite in `glows`) trägt Strahl und Licht (`triebwerkAn`); das übrige Spiel schaltet und schwenkt ihn wie bisher.
  `triebwerkStellen` läuft je Bild, `triebwerkeAn(glows, schub)` für Computerschiffe, mit `sofort` für Schiffe, die nur einmal eingestellt werden.
- **Lage der Düsen:** Tabelle `DUESEN` in `playerShips.ts`, je Modell gemessen. **Neues Schiff:** Düsenende und Halbachsen dort eintragen.
- Große Schiffe haben längere Strahlen (Faktor `lang` aus der Schiffslänge), große Düsen reagieren träger.
- Harpyie: Strahlen klappen mit den Gondeln (`HAR_GELENK`, Gruppe „fw“). Steinbeißer: Gondeln schwenken beim Schweben (`bergarm.ts`).

## Bergbaulaser
- `laserZeigen`: eigenes Schiff. Kopf glüht auf, dann bricht der Strahl los; Breite nach Schiffsgröße.
- `laserFremd`: Schürfer (Elster) und Bergbaudrohnen, je Schlüssel ein Strahl mit Funken am Fels, ohne Licht und ohne Schmelzfleck.
- `felsTreffer`: Der Einschlag sitzt genau auf dem Gesteinsnetz (gezielt wird mit einer Kugel).
- Schmelzfleck (`mining.ts`, `uGl`/`uGr`): zehn Plätze je Brocken; der alte Fleck kühlt als Spur ab und hinterlässt Ruß.

## Kanonen
- **Geschosse** (`BOLTS` in `bolts.ts`): kürzer und dichter, vorn weißheiß, hinten reißt der Schweif farbig ab. Schaden, Tempo und Feuerrate unverändert.
- **Mündungsfeuer** (`muendung`): Flamme entlang des Rohrs, Stern von vorn, Funken, etwas Rauch, in der Farbe der Waffe. Läuft in `fireBullet`,
  gilt also für alle: eigene Kanonen, Rückenturm, Patrouillen, Ferrox, Mitspieler. `extra.mv` = Fahrt des Schützen, `extra.eigen` = Licht und Rückstoß.
- **Einschläge** (`einschlag`): Metall (Blitz, schnelle Funken, Glut, dunkler Rauch), Ferrox (dazu violette Funken und bis zu vier Glutflecke, die
  auskühlen; vorher glühte das ganze Schiff), Fels nach Gestein (Staub, Splitter), Boden auf Planeten. Neu auch an Stationen.
- **Einschlagpunkt:** kleine Modelle mit Strahltest (`netzTreffer`), eigenes Schiff und Ferrox-Jäger über rund 3 000 gemerkte Hüllenpunkte
  (`rumpfTreffer`, 0,2 ms statt 8–11 ms). An einem Brocken, dessen Trefferkugel größer ist als das Gestein, fliegt ein Fehlschuss jetzt weiter.
  Auf Planeten enden Schüsse am Boden.
- **Schildtreffer** (`shieldRipple` in `fx.ts`): Wabennetz auf der Blase, eine Welle läuft vom Einschlag nach außen. Aus dem Cockpit schwächer.
- **Rückstoß** (`STOSS`): Kamera höchstens rund 20 cm gerade zurück, nie gedreht. Einstellungen → „Kanonen: leichter Rückstoß der Kamera“.
- Im Cockpit ist das Mündungsfeuer kleiner und ohne Rauch, damit es die Sicht nicht nimmt.
- Unverändert: Raketen, Torpedos und Schiffsexplosionen (noch die alten Partikel).

## Licht
Nur das eigene Schiff beleuchtet seine Umgebung: je Seite ein Punktlicht an der größten Düse, eins am Laserkopf, eins am Einschlag, alle ohne Schatten
(höchstens vier im Lichtsatz). Dazu je ein Licht an der Mündung und am Einschlag der eigenen Kanonen. Im Schiff und in der Cockpitansicht aus, sonst schiene es durch die Wände.

## Bilder
`bilder/kanonen-vorher-nachher.jpg`, `bilder/kanonen-neu.jpg`,
`bilder/strahlen-milan.jpg` (vorher/nachher), `bilder/strahlen-schiffe.jpg`, `bilder/strahlen-andere.jpg`, `bilder/strahlen-vorher-nachher.jpg` und
`bilder/strahlen-steinbeisser.jpg`.
