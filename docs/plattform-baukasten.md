# Plattform-Baukasten und Übungsplattform 07

Stand: 20.11.2026. Schaumodell in Blender nach einem Konzeptblatt des Nutzers (orbitale Leitplattform für die Pilotenausbildung, 70 m).
Wunsch: „Da auch einen Baukasten erstellen. Ohne Schiffe natürlich.“ Noch nicht im Spiel.

![Übungsplattform 07](bilder/plattform-blatt.jpg)

## Übungsplattform 07

71 × 55 m (Deck sechseckig mit abgefasten Ecken, Spitzen links und rechts), von der Mastspitze bis zum Reaktoranschluss rund 69 m hoch;
etwa 190.000 Dreiecke. Achsen: X Breite, Y Tiefe (Leitstand hinten bei +Y), Oberkante Deck bei z = 0.

- **Deck:** Plattenbelag mit Fugen, umlaufender gelber Rahmen, zwei Landefelder **01** und **02** (15 m, Eckwinkel, Mittelkreuz),
  Zielkreis dazwischen, Haltelinie, gestrichelte Sicherheitslinie „ABSTAND HALTEN“ vor dem Leitstand, schraffierte Abstellfläche.
  Geländer rundum, rote Eckfeuer. Die Schiffe aus dem Bild sind weggelassen.
- **Leitstand:** zweigeschossig, umlaufendes nach außen geneigtes Fensterband mit Sprossen, Pulte und Figuren dahinter, Dach mit Überstand,
  Geräten, Radarkuppel und Stabantennen; Front mit „07“, „LEITSTAND“, zwei Türen, Gerätekästen und Leitungen. Technikblock rechts daneben.
- **Funkmast** auf dem Dach: dreibeiniger Gittermast (22 m + Spitze), Sektorantennen, zwei Richtfunkschüsseln, Bühnen, rote Feuer.
- **Zieldrohnen:** Regal links hinten (3 × 2) und an der rechten Schrägkante (3 übereinander), Drohnen grau mit gelben Bändern und Leitwerk.
- **Deckausstattung:** drei Flutlichtmasten, Deckschlepper mit Ladung, Kistenstapel, Technikschränke, Tankanschluss mit Schlauchtrommel.
- **Rumpf:** Oberplatte mit schräger Kante (Warnstreifen an den Schrägseiten, Front und Heck schlicht), zurückgesetztes Technikband
  (Ringleitungen, Stützen in Feldern, Maschinenmodule, Tanks, Leitern), Unterplatte mit Schräge, Beschriftung „ÜBUNGSPLATTFORM 07“.
- **Unterseite:** Trägerrost, Reaktormodul (zwölfeckig, Kragen, Bänder, Kegel, Bodenkappe, Lampen, „REAKTOR R-07“, Speiseleitungen),
  vier Kühlflügel-Gruppen mit Lamellen, zwei Druckbehälter, Kühlmittelleitungen, Arbeitslampen.

Dateien in `asset-src/neu/plattform/`: `pf_lib.py` (Baukasten), `pf_bau.py` (Zusammenbau, Kameras), `pf_lauf.py -- alle` (Bau und Bilder),
`pf_blatt.py` (Übersichtsblatt). Ausgabe `Uebungsplattform.blend`, Bilder `pf-<ansicht>.jpg` (schraeg, unten, seite, draufsicht, bruecke,
drohnen, deck, reaktor, mast, rumpf, weltraum), Ankerpunkte `pf-anker.json`.

## Der Baukasten (`pf_lib.py`)

Baut auf dem Orbitalwerft-Baukasten auf (`../raumwerft/ow_lib.py`, Teileliste in `docs/orbitalwerft-baukasten.md`: truss, block, catwalk,
ladder, lamp, tank, greebles, habitat, gantry, containers, sign, face_frame …) und damit auf den gemeinsamen Helfern (box, obox, ocyl,
pipe, ring, text, inset, mk, M). Einbinden aus einer `.blend`, die in einem Geschwisterordner von `raumwerft` liegt:

```python
exec(compile(open(os.path.join(os.path.dirname(bpy.data.filepath), '..', 'plattform', 'pf_lib.py'), encoding='utf-8').read(), 'pf_lib.py', 'exec'))
```

Alle Maße in Metern, Z oben; Grundrisse sind 2D-Vielecke gegen den Uhrzeigersinn.

| Gruppe | Funktion | Zweck |
|---|---|---|
| Grundriss | `ngon(rx, ry, n, rot)`, `chamfer_poly(poly, c)`, `poly_ccw`, `poly_span(poly, axis, c)`, `edge_walk(poly, step, margin)` | Vielecke bauen, Ecken abfasen, Schnitte, Punkte mit Außennormale entlang der Kanten |
| Rumpf | `loft_poly(name, rings, bands, mats, top, bottom)` | Körper aus Ringen (Grundriss + Höhe), Material je Band oder je Kante |
| | `deck_hull(name, poly, …, warn_edges)` | Deck in drei Lagen; gibt Höhen und Grundriss zurück (Dict `H`) |
| | `tech_band(H, seed, bay)` | Technik im zurückgesetzten Band |
| | `utility_box(c, normal, size, seed)` | Gerätekasten an einer Wand (Lüfter, Fuge, Griff, Schrift) |
| | `railing_poly(poly, z)`, `corner_lights(poly, z)`, `underside_beams(H, step)` | Geländer, Eckfeuer, Trägerrost |
| Deckfarbe | `paint_line`, `paint_loop`, `paint_ring`, `paint_text`, `landing_pad(c, size, number)`, `skid_marks` | Markierungen knapp über dem Deck |
| Aufbauten | `control_tower(name, c, w, d, h_base, h_glass, number)` | Leitstand mit Fensterband, Dach, Front; gibt `roof_z` zurück |
| | `lattice_mast(name, base, height)` | Gittermast mit Antennen |
| | `floodlight`, `drone`, `drone_rack`, `tug`, `crates`, `figure_simple` | Deckausstattung |
| Unterseite | `radiator`, `radiator_cluster`, `reactor(name, c, r, h, label)` | Kühlflügel (Lamellen per Array), Reaktormodul |

Materialien: `pf_deck`, `pf_rumpf`, `pf_rumpf2` (Plattenfugen im Shader), `pf_warn`, `pf_gelbfarbe`, `pf_weissfarbe`, `pf_kunst`,
`pf_drohne`, `pf_fenster`, `pf_innen`, `pf_gummi`, dazu alle `ow_*` aus dem Werft-Baukasten.

## Offen

- Spielfassung (LOD, Platzierung, Landefelder als echte Landepunkte, Drohnenstarts aus den Regalen).
