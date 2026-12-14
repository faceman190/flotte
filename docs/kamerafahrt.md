# Kamerafahrt (Fotomodus) und Videoaufnahme

Seit 2026-12-14. Code: `src/game/fotomodus.ts`, Eingabesperre `sperre` in `src/core/input.ts`, Hook in `src/main.ts` (`fotoWeltHook`).

## Bedienung

| Taste | Wirkung |
|---|---|
| F2 | Fotomodus an/aus (Spiel steht still, Anzeigen weg) |
| Klick, Maus | umsehen |
| W A S D, R F, Umschalt | fliegen, hoch/runter, ×10 schneller |
| Q E, Mausrad | neigen, Brennweite |
| P | Kamerapunkt setzen (Lage, Blick, Neigung, Brennweite) |
| Rück / C | letzten Punkt / alle Punkte löschen |
| + / − | Dauer der Fahrt (2–120 s) |
| B | Bezug Welt oder Schiff: am Schiff fahren die Punkte mit, wenn das Schiff fliegt |
| L | Welt beim Abspielen: steht (Standbild-Fahrt) oder läuft (Spiel geht weiter, Tasten gehören wieder dem Spiel) |
| Leertaste | Fahrt abspielen (ab 2 Punkten); Esc beendet sie |
| Enter | Bild in 3840 × 2160 speichern (Bahnlinie ist nicht im Bild) |

Die Bahn ist eine weiche Kurve durch alle Punkte (Catmull-Rom, gleichmäßiges Tempo, sanftes Anfahren und Abbremsen).
Im Bearbeiten zeigt eine hellblaue Linie die Bahn, orange Punkte die Kamerapunkte, kurze Striche die Blickrichtung.
Während der Fahrt sind Hilfeleiste und Linie aus. Am Ende bleibt die Kamera stehen, bis Esc.

## Aufnahme mit OBS

1. OBS: Quelle „Fensteraufnahme“ (Browser) oder „Bildschirmaufnahme“, Ausgabe 1920 × 1080, 60 fps.
2. Im Spiel Vollbild (F11), F2, Punkte setzen, Dauer wählen, H blendet die Hilfeleiste vorher aus.
3. In OBS Aufnahme starten, im Spiel Leertaste, nach dem Stillstand Aufnahme stoppen.
4. Schiff im Flug filmen: B auf „Schiff“, L auf „läuft“, Punkte ums Schiff setzen, Leertaste und dabei selbst fliegen
   (oder Autopilot / Schnellflug), die Kamera hält ihre Bahn am Schiff.
