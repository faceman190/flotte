# Schusseffekte der Handwaffen

Jede Bauart hat seit Alpha 1.83 ihr eigenes Mündungsfeuer, Geschoss und ihren eigenen Einschlag. Alles steht in `src/game/schussfx.ts`.

| Bauart | Waffen | Mündung | Flug | Einschlag |
|---|---|---|---|---|
| `kugel` | KP-29, KM-24, KA-68, KG-86 | Feuerstern, Hülse | kurze Leuchtspur | Funken oder Staub, Loch |
| `schrot` | KF-12, HF-16 | breiter Feuerball, Druckring | viele kurze Spuren | Lochmuster |
| `praezision` | KS-86 | großer Stern, Druckring | schnelle Spur, Luftwirbel bleibt stehen | großes Loch |
| `pulver` | HR-58, HM-32, HU-38, HL-90, HG-75 | orange Flamme, Glut, viel Rauch | warme Spur | Funken, Loch |
| `schiene` | KE-40 | blauer Blitz | gerader Strahl mit Wendel | glühender Krater, kühlt ab |
| `strahl` | VL-15, VA-60, VF-90, VS-300, VG-120 | Strahlenkranz | Laserstrahl | glühender Punkt, Brandrand |
| `puls` | VM-35 | Kranz, Ring | fliegender Energieball | glühender Punkt |
| `blitz` | VB-80 | Lichtbogen | verzweigter Blitz | Überschläge, Brandfleck |
| `splitter` | Splitterwerfer | violetter Kranz | Splitter | Splitter |

- **Aufsätze** ändern das Bild (`schussStil`): Dämpfer fast ohne Feuer, Bremsen lenken es zur Seite oder nach oben. Energiewaffen und Legenden schießen in ihrer Leuchtfarbe.
- **Dauerfeuer:** Der Lauf raucht nach, wenn er heiß ist (`laufHitze`).
- **Einschlag** erst, wenn das Geschoss ankommt (`schussSpur` gibt die Zeit zurück).
- **Ich-Sicht:** eigenes Mündungsfeuer in der Waffenebene (`BODY_LAYER`), damit es an der Waffe sitzt. Beim Zielen kleiner.
- **Mitspieler** sehen denselben Effekt: Die Meldung `fs` trägt die Waffe im Feld `wf`. Plünderer nutzen `fremdSchuss`.
- **Kein neues Licht.** Das vorhandene Mündungslicht bekommt nur die Farbe der Waffe (`stilLicht`).
- **Außenposten:** Schüsse treffen Platte und Wände (`baseStrahl` in `src/game/basewalk.ts`, rund 0,1 ms je Strahl).

Falle: `groundShade.ts` zeichnet auf Ebene 9. Auf Ebene 7 (`BODY_LAYER`) übermalte der Boden des Außenpostens alle Effekte in der Ich-Sicht.
