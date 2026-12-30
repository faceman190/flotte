# Waffenwerkbank

Waffen aus Einzelteilen umbauen und lackieren. Stand 29.12.2026: das Sturmgewehr KA-68 (Kolbrück). Weitere Waffen folgen über neue Einträge in `WB` (`src/data/werkbank.ts`).

## Im Spiel

- **Wo:** Werkbank im Schiff (Technikraum, Taste E) und beim Ausrüster auf Stationen („Waffenwerkbank“). Hülle flicken geht weiter an der Schiffswerkbank, als Knopf oben rechts.
- **Ansicht:** Ziehen dreht die Waffe, das Mausrad holt sie heran. Steckplätze: Lauf, Mündung, Visier, Magazin, Unterlauf, Seite, Schaft.
- **Vorschau:** Darüberfahren zeigt ein Teil sofort an der Waffe, die Balken links zeigen besser (türkis) und schlechter (rot). Ein Klick merkt es vor, erst „Umbauen“ führt alles aus.
- **Kosten:** Umbauen und Lackieren sind frei. Fehlende Teile kauft man nur an einer Station (auch an Bord, wenn das Schiff dort liegt). Ausgebaute Teile kommen ins Teilelager und lassen sich an Stationen verkaufen.
- **Ränge:** Kaufen verlangt denselben Ruf wie fertige Waffen (`gearLock`, Fraktion der Station): Stufe 2 (Schalldämpfer, Zielfernrohr, Präzisionslauf, Trommel, Präzisionsschaft) ab „Bekannt“, Stufe 3 (Wärmebildvisier, Granatwerfer) ab „Vertraut“. Ansehen, vormerken und Teile aus dem Lager anbauen geht immer. Die Stufe steht als `rar` in `src/data/werkbank.ts`.
- **Finden:** Teile liegen in Beute und bei Plünderern. Sie brauchen keinen Platz im Rucksack.
- **Granatwerfer:** Taste N wechselt zu Fuß zwischen Gewehr und Werfer.
- **Lack:** fünf Bereiche (Gehäuse, Vorderschaft, Schaft, Magazin, Aufsätze), je zwei Farben, fünf Oberflächen, zehn Muster, dazu Abnutzung für die ganze Waffe.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `src/data/werkbank.ts` | Teile, Werte, Preise, Farben, Kennung, Regeln (`wbPasst`) |
| `src/game/werkbankLager.ts` | Teilelager `P.wteile`, Namen `P.wnamen`, Umbauen und Bezahlen |
| `src/game/waffenlack.ts` | Shader für Lack, Muster und Abnutzung |
| `src/game/handwaffen.ts` | setzt die Waffe zusammen (`hwBauen`), Lackzonen (`lackZone`) |
| `src/ui/werkbank.ts`, `src/ui/werkbankBild.ts` | Tafeln und 3D-Bild |

**Kennung:** Ein Eigenbau heißt `ka68~` und 24 Zeichen: 7 Teile, Werkslack, Abnutzung, 5 × 3 Zeichen Lack. Die Kennung beschreibt die Waffe vollständig. Sie steht im Spielstand und geht so an Mitspieler, die daraus dieselbe Waffe bauen (`wbKennt` prüft sie). Der Server lässt 32 Zeichen je Gegenstand zu. Deshalb Teile in `WB` nur **hinten anfügen**, nie umsortieren. Der eigene Name bleibt beim Besitzer.

**Werte:** Die Werksausführungen (`ka68_g` …) rechnen mit denselben Teilen. Gleicher Aufbau hat gleiche Werte, egal ob gekauft oder gebaut.

**Lack:** `lazy/<Satz>_maske` trennt Hauptfarbe (rot), Zweitfarbe (grün) und Kunststoff (blau). Kratzer, blankes Metall und Aufdrucke fehlen in der Maske und bleiben deshalb unter jedem Lack. Muster entstehen im Raum der Waffe und laufen ohne Naht über alle Teile.

**Bild:** `BUEHNE.fn` (`src/core/engine.ts`) ersetzt die Spielwelt, solange die Werkbank offen ist. Der Spielmodus ist dabei `map` wie beim Flottenband, `bandGast.zu` hält das Band geschlossen.

**Importe:** `state.ts` und `dock.ts` dürfen die Werkbank nicht direkt importieren (Kreis über `net.ts`, das Spiel startet dann nicht). Der Weg führt über `dockHooks.werkbank` und `interiorHooks.werkbank` in `main.ts`.

## Neue Waffe aufnehmen

1. Farbmasken `<Satz>_maske.webp` nach `asset-src/lazy`, dann `node scripts/build-handwaffen.mjs`.
2. Eintrag in `WB` mit Teilen je Steckplatz und der Tabelle `griffe`.
3. Fehlende Griffe rechnen (`docs/haende.md`): Schlüssel mit `#` stehen für Kombinationen, die es ab Werk nicht gibt.
4. Die vollste Kombination muss unter 100.000 Dreiecken bleiben.
