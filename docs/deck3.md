# Bastion: Weg vom Hangar und Deck 3, vierte Fassung

Seit dem 23.12.2026. Ersetzt das Forum (`docs/deck3-forum.md`). Der Nutzer: „Der Hangar sieht wirklich sehr gut aus, viel besser als zuvor. Das
gleiche auch mit dem weg zu den Aufzügen und das Deck. Das Deck ist jetzt auch noch nicht gut durchdacht, teilweise blöde wege zum laufen, objekte
im weg vor den shops. Das deck vom detailgrad texturen mindestens auf das niveau des neuen hangars und aufteilung design ist dir überlassen.“

![Plan](bilder/deck4-plan.jpg)

## Regeln des Grundrisses

- **Ein gerader Weg.** Hangar, Schleuse, Vorhalle, Aufzüge, Ankunft, Halle und Kantine liegen auf einer Achse. Aus der Kabine sieht man die Halle
  bis zum Fenster der Kantine.
- **Die Mitte bleibt frei.** Keine Marktstände, Bänke oder Pflanzen in der Mittelbahn (8,4 m breit). Pflanzkübel stehen nur an den Rippen, dort, wo
  ohnehin niemand läuft.
- **Vor jedem Laden ist Platz.** Portale 9,4 bis 10,2 m breit, Auslagen nur in Schaufenstern und an den Seitenwänden. Vom Eingang führt eine freie Bahn
  gerade auf den Tresen.
- **Man findet alles von selbst.** Leuchtschrift, Schild am Rahmen, Farbe je Laden, Bodenschrift und Wegtafel an den Aufzügen.
- Das Prüfskript `d4_plan.mjs` misst das nach: jeder Kunde erreichbar, freie Breite auf dem Weg mindestens 1,7 m, Wege der Läufer frei.

## Bereiche

Maße: u ist der Abstand zur Rückwand des Hangars, X die Lage quer dazu (links vom Aufzug aus gesehen ist −X).

| Ebene | Bereich | Lage | Inhalt |
|---|---|---|---|
| Hangar (`h`) | Schleuse | u 0–12 | achteckiger Gang mit Rippen, Technik an den Wänden |
| Hangar (`h`) | Vorhalle | u 12–26 | Sitzbänke, Abflugtafel, Automat, Wegtafel |
| beide | zwei Aufzugkabinen | u 26–29,6, X ±3,2 | links DECK 3 / HANGAR, rechts QUARTIERE; Türen nach beiden Seiten |
| Deck 3 (`d`) | Ankunft | u 29,6–39 | links Krankenstation (Marek), rechts Fensterplatz |
| Deck 3 (`d`) | Halle | u 39–80, 18 m breit, 11 m hoch | Rippen, Oberlichter, Galerie mit Pflanzen; hängendes Modell der Kranich |
| Deck 3 (`d`) | links | | WERFT (Werft, Werkstatt, Service) · GALAXIEKARTE · HANDELSKONTOR (Markt, Lager) |
| Deck 3 (`d`) | rechts | | AUSRÜSTER · INFORMATION · EINSATZZENTRALE (Aufträge, Missionen, dahinter Besprechung) |
| Deck 3 (`d`) | Kantine | u 80–95 | Theke, Tische, Sitznischen vor der Fensterfront, draußen der Planet |

Die Regeln der zwei Ebenen (Netz, Spielstand, Läufer, Wegweiser) sind geblieben, siehe `docs/deck3-forum.md`. Neu: Die Aufzüge sind begehbare
Kabinen. Man steht beim Losfahren und beim Ankommen in derselben Kabine und schaut in Fahrtrichtung weiter.

## Material und Licht

Dasselbe Material wie im Hangar (`src/game/hangar3.ts`, `docs/hangar.md`): Bilderstapel nach der Lage im Raum, Lichtkarte und Richtungskarte je Raum,
Spiegelung auf den Kasten des Raums bezogen. Dazu gekommen sind Holz, Leder, Teppich, Terrazzo und sechs Tafelbilder (Innenwände, Technikwände,
Decken), ein zweites Blatt für Aufkleber (`d4_decals`) und eins für Bildschirme (`d4_schirme`). Hangar und Deck teilen sich die Stapel im Speicher.

## Dateien (`asset-src/neu/bastion/d4/`)

| Datei | Inhalt |
|---|---|
| `d4_tex.py`, `d4_decals.mjs`, `d4_schirme.mjs` | Oberflächen, Schilder und Plakate, Bildschirminhalte |
| `d4_lib.py`, `d4_teile.py`, `d4_teile2.py`, `d4_bau.py` | Werkstoffe, Wände, Tresen, Pflanzen, Möbel, Puppen, Waffen |
| `d4_raeume.py`, `d4_raeume2.py`, `d4_raeume3.py` | die Räume |
| `d4_plan.py`, `d4_plan.mjs` | Lauf- und Standflächen, daraus `asset-src/data/deck_bastion4.json`; Laufprüfung |
| `d4_probe.py` | Vorschaubilder einzelner Räume |
| `d4_backen.py` | Licht backen und ausgeben (`schnell` für die Probe, `weiter`, `--nur=raum`) |

Ablauf: `blender -b --python d4_backen.py` → `node d4_plan.mjs` → `node scripts/pack-deck4.mjs` (nur Licht: `… licht glb werte`).

## Im Spiel

- `deck.ts`: `loadDeck4` lädt Räume und Material, `buildRund` baut Lauf- und Standflächen, `ausblickMat` malt den Planeten vor die Kantinenfenster.
- `interior.ts`: Beschriftung und Ansage des Aufzugs.
- Fehlen `data/deck4` oder `base/Deck4`, gibt es kein Deck 3, sondern Korridor und Promenade wie an den anderen Stationen.


## Geprüft (23.12.2026)

- `d4_plan.mjs`: alle Ansprechpunkte erreichbar, überall mindestens 1,7 m frei, beide Kabinen auf beiden Ebenen begehbar.
- Im Spiel: alle zwölf Ansprechpartner erreichbar und mit richtiger Beschriftung; Hangarebene und Deck 3 sind gegeneinander dicht.
- Fahrten: Hangarebene ↔ Deck 3, Quartier von beiden Ebenen über den Knopf im Aufzugfenster und zurück auf dieselbe Ebene.
- Gerader Lauf vom Hangar in die Vorhalle und von der Ankunft bis in die Kantine ohne Hängenbleiben.
- Das alte Deck (Modell 43,8 MB, 17 Lichtkarten) ist aus dem Spiel entfernt.

## Offen

- Mit zwei Spielern gleichzeitig nicht geprüft (Aufzug, Sichtbarkeit je Ebene).
- Das Innere der Quartiere ist unverändert und wirkt neben dem neuen Deck dunkler und einfacher.
- Die Galerie und die Räume hinter ihren Fenstern sind Kulisse.
- Die Artifact-Fassung lässt Deck und Hangar dieser Runde weg (`scripts/artifact-pack.mjs`), sie sind zu groß dafür.

![Halle](bilder/deck4-halle.jpg)
![Vorhalle](bilder/deck4-vorhalle.jpg)
![Werft](bilder/deck4-werft.jpg)
![Kantine](bilder/deck4-kantine.jpg)
