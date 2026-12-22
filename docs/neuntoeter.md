# KG-9 „Neuntöter“

Schweres Kampfkanonenboot für zwei Personen, eingebaut am 22.12.2026. **Eigenes Modell** von Face, gebaut per Python in Blender 5.3 im
eigenen Projekt `expedition-tern/neuntoeter` (Ordner neben `letzte-flotte`, Skripte `n_*.py`). Auftrag: „ja, bau ihn ein“.

![Neuntöter vor der Bastion (im Spiel)](bilder/neuntoeter-flug.jpg)

| | |
|---|---|
| Maße | im Flug 19,31 × 26,12 × 5,91 m (Länge, Breite, Höhe), gelandet mit geklappten Außenflügeln 16,75 m breit, 6,33 m hoch |
| Spielwerte | `neuntoeter` in `src/data/ships.ts`: 29.500 Cr, Hülle 380, Schild 150, Tempo 250, Fracht 30, Munition 800, 12 Raketen (vorläufig) |
| Modell | `asset-src/glb/ship/Neuntoeter.glb` 316 497 Dreiecke (5,7 MB gepackt), `NeuntoeterFern.glb` 29 838 (0,65 MB) |
| Cockpit (Taste K) | `asset-src/glb/deco/NeuntoeterCockpit.glb`, rund 421 000 Dreiecke (6,0 MB), Licht eingebacken, fünf laufende Schirme |
| Begehbar | ja, Laufkarte `asset-src/walk/Neuntoeter.json` (Raster 0,1 m): Laderaum, Technikgang, Mannschaftsraum bis zur Kanzeltür |

![Cockpit](bilder/neuntoeter-cockpit.jpg)
![Laderaum mit Kisten](bilder/neuntoeter-laderaum.jpg)

## Im Code
- `src/data/ships.ts`: Klasse und `KLEIN_BEGEHBAR` (Schiffe unter 30 m waren sonst nie begehbar).
- `src/models/gltfShips.ts`: `DOORS` (Heckklappe, zweiteilige Rampe, Fahrwerk mit Klappen, Außenflügel klappen mit dem Fahrwerk),
  `RAMP_ENTRY`. `src/models/playerShips.ts`: Düsen, Kanonen, Zusatzkanonen ab Stufe 2.
- `src/game/cockpit.ts`, `hilfsduesen.ts` (8 Hub-, 28 Lagedüsen), `laderaum.ts` (eine Reihe Kisten, kein Fahrzeug), `ausstieg.ts`,
  `src/ui/hud.ts` (Umriss).

## Im Spiel geprüft (22.12.2026)
Halle, zu Fuß hinein und hinaus, Ablegen, Andocken, Cockpit, Kisten im Laderaum, Kanonen (mit Ausbaustufe 2) und Raketen gegen Ferrox,
Kauf in der Werft. Nicht geprüft: Mehrspieler, Handy.

## Offen
- Kinnturm und Rückenturm bewegen sich nicht und feuern nicht; der Platz des Schützen hat keine Funktion.
- Raketen starten an der allgemeinen Stelle (`player.ts`), nicht sichtbar aus den Trägern unter den Flügeln (`RAKETEN`).
- Die Kanzel ist zu Fuß nicht begehbar, der Einstieg läuft über die Kanzeltür.
- Kein Schmutz und Abrieb auf der Hülle, keine Schadenszustände, keine eigenen Klänge.

## Neu erzeugen
Siehe `asset-src/neu/neuntoeter/EINBAU.md`. Nach jedem Neubau der Laufkarte muss `laufkarte_nach.mjs` gelaufen sein: Die fertige Karte hat
**vier** Lampen und den Raumnamen „Mannschaftsraum“. Mit acht Lampen und „Wohndeck“ ist es die Rohfassung, darin sind die Schotttüren zu eng.

![Laufkarte (blau begehbar)](bilder/neuntoeter-laufkarte.png)
