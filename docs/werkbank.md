# Waffenwerkbank

Waffen aus Einzelteilen umbauen und lackieren. Stand 30.12.2026: alle 20 Modelle von Kolbrück, Voltmark und Holtbrand, dazu 94 Waffenteile als Ware. Die KA-68 steht in `src/data/werkbank.ts`, die übrigen 19 in `src/data/werkbankWaffen.ts`.

## Im Spiel

- **Wo:** Werkbank im Schiff (Technikraum, Taste E) und beim Ausrüster auf Stationen („Waffenwerkbank“). Hülle flicken geht weiter an der Schiffswerkbank, als Knopf oben rechts.
- **Ansicht:** Ziehen dreht die Waffe, das Mausrad holt sie heran. Steckplätze: Lauf, Mündung, Visier, Magazin, Unterlauf, Licht/Laser, Schaft. Jede Waffe zeigt nur die Plätze, die sie hat.
- **Modell ansehen:** Die Auswahl links zeigt jede Waffe als Vorführung, auch ohne sie zu besitzen. Führt der Ausrüster das Modell, kann man es dort kaufen.
- **Vorschau:** Darüberfahren zeigt ein Teil sofort an der Waffe, die Balken links zeigen besser (türkis) und schlechter (rot). Ein Klick merkt es vor, erst „Umbauen“ führt alles aus.
- **Kosten:** Umbauen und Lackieren sind frei. Fehlende Teile kauft man nur an einer Station (auch an Bord, wenn das Schiff dort liegt). Ausgebaute Teile kommen ins Teilelager und lassen sich an Stationen verkaufen.
- **Ränge:** Kaufen verlangt denselben Ruf wie fertige Waffen (`gearLock`, Fraktion der Station): Stufe 2 (Schalldämpfer, Zielfernrohr, Präzisionslauf, Trommel, Präzisionsschaft) ab „Bekannt“, Stufe 3 (Wärmebildvisier, Granatwerfer) ab „Vertraut“. Ansehen, vormerken und Teile aus dem Lager anbauen geht immer. Die Stufe steht als `rar` in `src/data/werkbank.ts`.
- **Laden:** Jeder Ausrüster führt alle Teile (Kategorie „Waffenteile“, Filter nach Steckplatz und „Passt zu“). Gekauftes liegt im Teilelager, der Verkauf geht dort ebenfalls. Magazine sind Munition und liegen im Rucksack (`docs/munition.md`).
- **Finden:** Teile liegen in Beute und bei Plünderern. Sie brauchen keinen Platz im Rucksack. `beuteTopf` (`src/data/gear.ts`) begrenzt sie auf acht je Ziehung, sonst bestünde Beute fast nur aus Teilen.
- **Granatwerfer:** Taste N wechselt zu Fuß zwischen Gewehr und Werfer.
- **Lack:** fünf Bereiche (Gehäuse, Vorderschaft, Schaft, Magazin, Aufsätze), je zwei Farben, fünf Oberflächen, zehn Muster, dazu Abnutzung für die ganze Waffe. Das gibt es nur für die KA-68 (`wbLackierbar`), die anderen Waffen tragen ihre Werkslacke.
- **Ohne Wechselmagazin:** KG-86 (Gurtkasten), HR-58 (Trommel), HU-38 und HL-90 (Röhre), HF-16 (Kipplauf), HG-75 (Teller).
- **Legendäre Holtbrand-Waffen** (`_l`) sind Einzelstücke und lassen sich nicht umbauen.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `src/data/werkbank.ts` | Teile, Werte, Preise, Farben, Kennung, Regeln (`wbPasst`) |
| `src/data/werkbankWaffen.ts` | Teile der Firmen (`A`) und Aufbau der 19 weiteren Waffen (`BAU`), Werksausführungen (`WERK_WEITERE`) |
| `src/game/werkbankLager.ts` | Teilelager `P.wteile`, Namen `P.wnamen`, Umbauen und Bezahlen |
| `src/game/waffenlack.ts` | Shader für Lack, Muster und Abnutzung |
| `src/game/handwaffen.ts` | setzt die Waffe zusammen (`hwBauen`), Lackzonen (`lackZone`) |
| `src/ui/werkbank.ts`, `src/ui/werkbankBild.ts` | Tafeln und 3D-Bild |

**Kennung:** Ein Eigenbau heißt `<waffe>~` und 24 Zeichen: 7 Teile, Werkslack, Abnutzung, 5 × 3 Zeichen Lack. Die Kennung beschreibt die Waffe vollständig. Sie steht im Spielstand und geht so an Mitspieler, die daraus dieselbe Waffe bauen (`wbKennt` prüft sie). Der Server lässt 32 Zeichen je Gegenstand zu. Deshalb Teile in `WB` nur **hinten anfügen**, nie umsortieren. Der eigene Name bleibt beim Besitzer.

**Werte:** Die Werksausführungen (`ka68_g` …) rechnen mit denselben Teilen. Gleicher Aufbau hat gleiche Werte, egal ob gekauft oder gebaut.

**Ladenbilder:** `asset-src/tex-world/wt_<teil>.png`, 256 Pixel, ohne Hintergrund. Sie entstehen im laufenden Spiel aus den echten Modellen (`teilBild` in `src/ui/werkbankBild.ts`). Nach dem Ablegen packt `node scripts/build-handwaffen.mjs bilder` sie ein.

**Lack:** `lazy/<Satz>_maske` trennt Hauptfarbe (rot), Zweitfarbe (grün) und Kunststoff (blau). Kratzer, blankes Metall und Aufdrucke fehlen in der Maske und bleiben deshalb unter jedem Lack. Muster entstehen im Raum der Waffe und laufen ohne Naht über alle Teile.

**Bild:** `BUEHNE.fn` (`src/core/engine.ts`) ersetzt die Spielwelt, solange die Werkbank offen ist. Der Spielmodus ist dabei `map` wie beim Flottenband, `bandGast.zu` hält das Band geschlossen.

**Importe:** `state.ts` und `dock.ts` dürfen die Werkbank nicht direkt importieren (Kreis über `net.ts`, das Spiel startet dann nicht). Der Weg führt über `dockHooks.werkbank` und `interiorHooks.werkbank` in `main.ts`.

## Neue Waffe aufnehmen

1. Eintrag in `BAU` (`src/data/werkbankWaffen.ts`) mit Teilen je Steckplatz, Magazinen und Griffen.
2. Nur für freie Farben: Farbmasken `<Satz>_maske.webp` nach `asset-src/lazy`, dann `node scripts/build-handwaffen.mjs`.
3. Fehlende Griffe rechnen (`docs/haende.md`): Schlüssel mit `#` stehen für Kombinationen, die es ab Werk nicht gibt.
4. Die vollste Kombination soll unter 100.000 Dreiecken bleiben. Mehrere Waffen liegen mit allen großen Teilen darüber, am höchsten die VA-60 mit 116.190.
5. Ladenbilder der neuen Teile erzeugen (siehe oben).
