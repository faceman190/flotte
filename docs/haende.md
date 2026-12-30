# Hände, Bündchen und taktische Handschuhe (seit 2026-12-29)

Alle Figuren (Figur 1–3, eigenes Gesicht, Wachen, Plünderer, Mitspieler, Kasino) tragen dieselben Hände aus `lazy/Haende`. Vorher hatte
jeder Körper eigene: stark verkleinerte MetaHuman-Hände oder die groben Hände der Tripo-Körper, dazu nur rund 120 Bildpunkte Textur je Hand.

| Datei | Netze | Dreiecke (beide Seiten) | Bilder |
|---|---|---|---|
| `lazy/Haende` | `haende` (Hand mit 5 cm Unterarm) | 20.416 | 2048 × 2048 Farbe, Normalen, ORM |
| | `buendchen_a` (weiter Anzug: eigenes Gesicht, Figur 3), `buendchen_b` (schmal: Figur 1 und 2) | je 6.912 | 2048 × 512 |
| `lazy/Teil_handschuh_01` | `handschuh` (Gegenstand `hand_takt`, auch Wachen und Plünderer) | 20.416 | 2048 × 2048 |

## Im Spiel (`src/game/figur.ts`)
- `haende(bund, haut)` hängt Hände und passendes Bündchen an den Körper. `ARM_AB` blendet den Körper ab 22,8 cm unter dem Ellbogen aus.
- **Hautton:** mit eigenem Gesicht der des Kopfes, sonst ein fester Faktor je Figur (`TON1`, `TON3`).
- **Halbgelenke:** Gelenke mit `_half` gibt es im Manny-Skelett nicht. `HandSkelett` legt sie auf das Gelenk gleichen Namens und dreht sie
  halb mit; so behalten Knöchel und Fingerbeugen ihr Volumen. Die Bewegungen bleiben unverändert.
- **Handschuh an:** `haende` ist aus, der Handschuh reicht selbst bis in den Ärmel. **Overall an:** Die Bündchen sind aus, der Ärmel deckt sie.
- Wie die Hand die Waffe greift: nächster Abschnitt.

## Finger an der Waffe
Beide Hände haben je Waffe einen berechneten Griff, getrennt für bloße Hand und Handschuh (`src/data/griffe.ts`, erzeugt). Gerechnet wird
mit der Haut, nicht mit den Knochen, deshalb stimmt der Abstand auch beim dickeren Handschuh.

1. Aus dem echten Netz der Waffe entsteht ein Abstandsfeld im 1,5-mm-Raster. Außen ist, wohin eine Kugel mit 5 mm Halbmesser kommt;
   schmale Schlitze und das hohle Innere zählen als fest.
2. Die Handfläche wird angelegt. Viele Ausgangslagen werden grob bewertet, die besten verfeinert.
3. Jeder Finger schließt sich vom Grundgelenk zur Spitze und hält, sobald seine Haut anliegt (Spiel 0,7 mm für weiche Haut). Der rechte
   Zeigefinger zielt auf den Abzug (Teil `abzug` im Modell) und darf ihn 3 mm eindrücken; außerhalb des Anschlags liegt er daneben.
4. Bei Pistolen ist auch die rechte Hand ein Hindernis für die linke.

Im Spiel wird nichts gerechnet: `Griff` in `ForeGrip.js` setzt nur die Werte, `WeaponLayer` rückt Hand und Arm zurecht (`_rechteHand`,
`_foreHand`). Die Waffe bleibt, wo die Haltung sie hat. Ob ein Handschuh getragen wird, melden `mannyAvatar.ts` und `fremdFigur.ts` über `setHaut`.

**Nach jeder neuen oder geänderten Waffe:** Entwicklungsserver starten (`npm run dev`), Seite öffnen und in die Konsole:
`(0, eval)(await (await fetch('/scripts/grifftest.js')).text()); await GTbereit;` Das Skript lädt die Figur selbst (Fuß auf Eisgarten,
speichert nichts). Dann:
- `await GT.pruefe()`: Test über alle Waffen, bloße Hand und Handschuh, Tabelle in mm und Liste der Stellen über 2 mm (einige Minuten);
  `GT.pruefe(['ka68'])` nur einzelne. Stand Dezember 2026: 54 Waffen, größte Tiefe 3,5 mm, 98 % der Werte bis 2 mm (vorher bis 39,9 mm). Die 18 Waffen von Holtbrand (30.12.2026): größte Tiefe 4,3 mm (HU-38 mit Handschuh, rechter Handballen), sonst bis 2,3 mm.
- `GT.messen(id)` nach `await GT.nimm(id)`: Tiefe in mm je Finger, positiv = durch die Waffe, dazu die Zahl der Hautpunkte tiefer als 1,5 mm.
- `await GT.bogen(['ka68'])`: Bild mit rot markierten Stellen.
- `node scripts/build-griffe.mjs`, dann in der Seite `await GT.alles(['ka68'])`: rechnen und speichern. Ohne Liste alle Waffen (rund 20 min).

## Neu bauen
Quelle ist der volle MetaHuman-Körper (`body_LOD0.fbx`) aus dem eigenen Unreal-Projekt; Ort über die Umgebungsvariable `METAHUMAN`.
Zwischenstände und Bilder liegen in `asset-src/neu/haende/` (nicht im Repository). Für die Lizenz gilt dasselbe wie für die übrigen
MetaHuman-Teile (docs/manny.md).

1. `node scripts/haende/vorbereiten.mjs`
2. Blender (`blender -b --python …`), in dieser Reihenfolge: `scripts/haende/hand.py` (Netz, Gewichte, Backen), `haut.py` (Hautbilder),
   dann `buendchen.py` und `handschuh.py`. Zur Ansicht: `faust.py` bzw. `faust.py -- handschuh` rendert Hand und Faust.
3. `node scripts/build-haende.mjs` spiegelt nach rechts, packt und trägt beide Dateien in die Paketliste ein.
4. `node scripts/build-itembilder.mjs aus_handschuh_01` für das Bild im Laden.

## Eigenbauten der Werkbank

Umgebaute Waffen teilen sich Griffe: `HW.griffe` nennt den Eintrag in `GRIFFE`. Schlüssel mit `#` (`ka68#k`, `ka68#ks`, `ka68#w`, `ka68#dl`) stehen für Kombinationen, die es ab Werk nicht gibt. `ka68#dl` gilt für den senkrechten Griff neben Laser oder Licht, dort braucht der Daumen Platz. `GT.alles([kennung])` nimmt auch Kennungen von Eigenbauten.

Bei den 19 Waffen aus `werkbankWaffen.ts` stehen die Griffe der Werksausführungen direkt am Teil (`griffe`). Für Kombinationen, die es ab Werk nicht gibt, sucht `wbGriffName` einen Eintrag wie `vm35#laser_trommel` (Lauf, Unterlauf, Licht/Laser, Magazin; danach ohne Magazin). Kommt ein neues Teil dazu: alle Kombinationen mit `GT.pruefe` messen, bei mehr als 5 mm einen Eintrag rechnen. Trommel und Vordergriff der KM-24 schließen sich aus (`eng`), dort passt keine Hand dazwischen.
