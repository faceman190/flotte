# Flottenband

Der Armbandrechner des Piloten: B oder F1 öffnet die Übersicht, M die Karte, I die Ausrüstung; dieselbe Taste noch einmal schließt. Seit 2026-12-02 im Glasstil der Randanzeigen
(siehe `docs/flughud.md`, Abschnitt „Stil“), ausgelegt auf 1920 × 1080.

- Entwurf: `docs/entwurf/flottenband.html` (eigenständige Seite, Hintergrund `hangar.jpg`), Bild `docs/bilder/band-entwurf-uebersicht.png`.
- So sieht es im Spiel aus: `docs/bilder/band-spiel-uebersicht.png`.

## Aufbau

- **Leiste links** (`aside.bandRail`): Marke, Pilotenkarte (Name, Rang, Credits), die neun Apps mit Tastenkappe, unten Esc / Tab.
- **Kopf** (`.bandHead`): Titel und Untertitel der App, rechts drei Chips: Lage (grün angedockt, gelb auf der Oberfläche, blau im Flug),
  Sektor mit Fraktion in Fraktionsfarbe, Bordzeit (Ortszeit des Rechners).
- **Übersicht** (`startApp()` in `src/ui/band.ts`): Raster mit 12 Spalten.
  - Jetzt: verfolgter Story-Schritt mit Kapitel, Zeilen des Ziels (erste offene hervorgehoben), „Schritt n von m“ (`storyStand()` in `story.ts`),
    Route. Ohne Story der verfolgte Auftrag, sonst „Kein Auftrag verfolgt“.
  - Aktives Schiff: Schattenriss aus `SIL` (`silSvg()`), Hülle, Schild, Fracht, vier Werte.
  - Standort: Minikarte aller Sektoren (besucht gefüllt, aktueller beringt, Route gestrichelt), Gefahr in Punkten.
  - Aufträge (die ersten zwei), Ruf, die letzten drei Funkmeldungen, Bilanz.
- Die übrigen Apps (Ausrüstung, Aufträge, Karte, Fuhrpark, Fracht, Ruf, Handel, Funk) behalten ihren Inhalt und bekommen den Stil über
  `#band …`-Regeln in `src/style.css`. Fuhrpark zeigt den Schattenriss quer statt der alten Blaupause im Canvas.

## Bedienung

- Tasten 1–9 wählen die App, Tab blättert weiter, Umschalt+Tab zurück. Nicht, solange ein Eingabefeld den Fokus hat (Chat, Handel).
- Esc schließt.

## Größen

- Schrift `#band` mit `clamp(14px, .89vw, 17.5px)`, alles andere in em. Rahmenabstand und Leistenbreite wachsen mit der Fensterbreite.
- Unter 820 px Höhe oder 1180 px Breite wird die Übersicht zur scrollenden Spalte (geprüft bei 1280 × 720).

## Karte (`src/ui/galaxyMap.ts`)

Seit 2026-12-02 im selben Stil gezeichnet:
- Schriften wie im HUD (Namen IBM Plex Sans, Zahlen Rajdhani, Marken Saira Condensed). Der Faktor `fk` folgt der Bandschrift,
  bei 1920 px Breite etwa 1,2; Zeichen und Abstände wachsen mit.
- Bernstein nur für Route, Ziel und Ziellinie, Weiß für die eigene Position, Fraktionsfarben für Sektoren und Tore.
- Beschriftungen weichen einander aus (`platz()`: Kandidatenplätze der Reihe nach). Ziel und Hover haben Vorrang, dann Stationen,
  Orte, Tore, Felder; Ringzahlen nur, wo Platz bleibt. Was keinen Platz findet, steht nur in der Liste rechts.
- Galaxie zoomt auf die bekannten Sektoren (`fitGal()`, höchstens 2,4fach), statt die ganze 1000 × 600 große Karte zu zeigen.
- Legende als Glasleiste unten (`#mapLeg`, HTML mit SVG-Zeichen), gleiche Zeichen wie auf der Karte (`ico()` / `icoSvg()`).
- Seitenleiste mit Marken, Zahlen rechts, wählbare Zeilen (`.row.wahl`), Ziel in Bernstein.

## Offen

- Die Jetzt-Karte hat bei Zielen mit nur einer Zeile viel Leerraum.
- Im kleinen Fenster (1280 × 720) bleiben Feldnamen auf der Sektorkarte oft ohne Platz; sie stehen dann nur in der Liste.

## Prüfen

Bilder bei 1920 × 1080 aus dem laufenden Spiel: `#band` samt Stil als HTML kopieren (Canvas als Bild ersetzen) und mit Chrome headless
rendern. Das Fensterbild im Browserbereich ist zu klein, um Schriftgrößen zu beurteilen.
