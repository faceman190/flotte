# Mauersegler: Abfangjäger aus blankem Metall

Gebaut am 30.12.2026. Wunsch des Nutzers: „bau für mich so einen Flieger im Spiel, top Qualität“ (Bild: polierter Jäger mit großen runden Gondeln und gelben Lackresten), danach „Technik zu“ (keine offene Mechanik).
Eigener Entwurf in diesem Look, nicht das Vorbild: Sichelflügel mit Möwenknick, Schnabelnase, Schwalbenschwanz, Ringspaltdüsen um Nadelkegel.

![Im Flug](bilder/mauersegler-flug-planet.jpg)
![Hangar](bilder/mauersegler-hangar.jpg)
![Cockpit](bilder/mauersegler-cockpit.jpg)

- **Maße:** 16,5 × 12 × 3,8 m, nah 305.000 Dreiecke, fern 67.000 (ab sechs Schiffslängen).
- **Werte:** `src/data/ships.ts`. 320 m/s, Hülle 145, Schild 120, Fracht 10, vier Schwarmraketen. Legendär, siehe unten.
- **Beweglich:** Bugbein und zwei Beine in den Hüllen unter den Gondeln mit je zwei Klappen, Leiter, Kanzel (`DOORS`, `KANZEL` in gltfShips.ts). Eingefahren schließt alles bündig.

## Waffen (31.12.2026)

Wunsch: „mehr Mühe für das Design der Kanonen und der Raketen“, „eigene VFX“, „was Cooles für die Raketen“. Modell `ms_waffen.py` und `ms_rakete.py`, Spiel `src/game/segler.ts`.

![Schuss](bilder/mauersegler-schuss.jpg)
![Schwarm](bilder/mauersegler-schwarm.jpg)

- **Spulenkanone SK-20:** polierter Laufmantel, durch schmale Schlitze sieht man Kupferspulen und Glut, dreizackige Mündung. Der Lauf (`rohr_l`, `rohr_r`) läuft beim Schuss 17 cm zurück, die Glut (Material `Seglerglut`) pulst mit.
- **Schuss:** Geschossart `segler` in bolts.ts mit eigenem Netz: Nadel, zwei Lichtflügel, Doppelwendel blau und gold. Mündung mit Stern, drei Ringen und Funkenbögen; Einschlag mit Ring und Bögen über der Hülle.
- **Schwarmrakete SR-5:** Hüllnasen (`rkl_*`, `rkr_*`) klappen auf, solange ein Ziel erfasst ist. Kalter Ausstoß, Zündung nach 0,3 s, 430 m vor dem Ziel zerfällt sie in fünf Segler. Sie fächern auf und schlagen nacheinander ein; weitere Gegner im Umkreis von 380 m bekommen eigene Segler. Schaden je Segler 36 + 5 je Kanonenstufe (zusammen 180, gewöhnliche Rakete 150).
- Blitze, Ringe, Bögen und Schein sind ein Netz (`fx`), Spuren ein zweites (`band`). Mitspieler sehen die Schüsse, die Raketen (wie bei allen Schiffen) nicht.

## Legendär

`legendaer: true` in ships.ts: nicht käuflich, nicht verkäuflich, keine NPC fliegen es. Wer es übernehmen darf, entscheidet `legendeFrei()` in fleet.ts:

- der Spielleiter. Der Server prüft das Konto bei der Anmeldung: Namen in der Umgebungsvariable `LC_ADMIN` (mit Komma getrennt) oder sha256 des kleingeschriebenen Namens in `server/admin.json`.
- wer es freigeschaltet hat: `P.legenden` (vorbereitet für Mission, Fund oder Eigenbau, noch vergibt es nichts).

Die Prüfung sitzt im Spiel, der Spielstand selbst wird vom Server nicht darauf geprüft.

## Blankes Metall (`src/models/blankmetall.ts`)

Material `ext_ms_blank`. Zwei Bilder auf dem Abwicklungsblatt (12,32 m Kante): `ms_hoehe` (Fugen, Nieten, Klappen) und `ms_maske` (Ton, Verdeckung, Lackreste). Schliff, Kratzer und Lackkanten rechnet der Shader in Metern.

Was sich spiegelt, bestimmt `schiffsSpiegel()` in `src/core/himmelslicht.ts`:

| Ort | Umgebung | `himmel` | `grund` |
|---|---|---|---|
| Planet | Himmel und Gelände des Planeten statt des Nebels | 0,35 | 0 |
| Hangar | Hallenbild | 0,6 | 0,05 |
| All | Nebel (entsättigt) plus gerechnete Lichtkante | 1 | 0,2 |
| Werftvorschau | wie All | 1 | 0,45 |

Die anderen Stahlteile (Lippen, Rohre, Rahmen) nehmen dieselbe Spiegelung über `spiegelStahl()`.

## Bauen (`asset-src/neu/mauersegler`)

1. `node ms_packen.mjs` (nur wenn sich Umrisse ändern) → `ms-inseln.json`
2. `blender -b --python ms_lauf.py -- ecken` → `Mauersegler.blend`, `ms-ecken.png`, `ms-kanzel.json`
3. `blender -b Mauersegler.blend --python ms_export.py` und `node ms_platten.mjs spiel`
4. `node scripts/simplify-hard.mjs … ship/Mauersegler.glb 0.3 0.00018 35 --rotY=-90 "--fest=^ext_ms|^Lippe|^Kuppelglas|^Schrift"`; fern: `0.1 0.003 35 --rotY=-90`. `--fest` nimmt Materialien vom Vereinfachen aus (poliertes Metall zeigt jede Delle).
5. Cockpit: `blender -b --python cp_mauersegler.py`, dann `blender -b CockpitMauersegler.blend --python cp_export.py -- Mauersegler 0.09 3`. Es übernimmt den Rumpfrand aus `ship/Mauersegler.glb`, also immer nach Schritt 4.

## Merken

- Schrift nicht mit in die Verdeckung backen: Steuerbord teilt sich das Blatt, der Abdruck stünde dort gespiegelt.
- Öffnungen genau an der Kante schneiden (`loch_kanzel`), nicht ganze Flächen löschen.
- `npm run assets` packt alles neu und entfernt Dateien, deren Rohdaten nicht auf dem Rechner liegen. Danach nur die eigenen Einträge übernehmen.
