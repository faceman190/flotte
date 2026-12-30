# Rüstungen, Rucksäcke und Kleidung

Stand 2026-12-30. Drei eigene Hersteller, alles selbst in Blender gebaut (keine fremden Modelle, keine echten Marken).

| Hersteller | Was | Teile (Kennung in `asset-src/glb/lazy/Teil_<id>.glb`) |
| --- | --- | --- |
| TORNHAGEN | Raumrüstung PA-12, schwere Pionierrüstung PA-30, Rucksäcke RS-15/40/90, Lastengestell LG-120 | `pa12_*`, `pa30_*`, `rs15`, `rs40`, `rs90`, `lg120` |
| HALVORSUND | Leichter Raumanzug LR-7, Hartschalen TR-20/55 | `lr7_*`, `tr20`, `tr55` |
| OSTRIEG | Kleidung für draußen, fünf Outfits | `og_a_*` Lederjacke, `og_b_*` Ledermantel, `og_c_*` Langweste mit Kapuze, `og_d_*` Regenponcho, `og_e_*` Steppjacke mit Umhang |

## Wo was steht
- `src/data/ausruestung.ts`: Platz an der Figur, Ladenwerte (Name, Preis, Schutz, Tempo, Plätze) und ein Merkmal: `AR_ZU` (geschlossene Helme, der Kopf darunter wird ausgeblendet). `gear.ts` und `game/figur.ts` übernehmen beides.
- `scripts/build-ausruestung.mjs <Ordner mit den Quellen> [Kennungen]`: vereinfacht die Netze, verkleinert die Bilder, legt mehrere Kleidungsstücke auf ein Skelett und packt sie. Die Quellen (Blender-Dateien, GLB je Stück) liegen nicht im Repository.
- `scripts/build-itembilder.mjs aus_<Kennung>`: Bild für Laden und Rucksack.

## Regeln beim Bauen
- Skelett: 161 Knochen der Spielfigur, jeder Punkt braucht ein Gewicht. Punkte ohne Gewicht lassen den Export ein Zusatzgelenk anlegen, dann bricht `build-ausruestung` mit „anderes Skelett“ ab.
- Der Anzug (`overall`) enthält Jacke, Hose und Hemd als ein Teil. Helm, Handschuhe und Stiefel sind einzeln tragbar und mischbar.

## Verkauf
Der Ausrüster der Bastion führt alles mit `linie`. Andere Läden zeigen je Station eine feste Auswahl (gut ein Viertel, `inventory.ts gearStock`).
