# Handwaffen: Kolbrück, Voltmark und Holtbrand

Drei Waffenlinien, 26 Modelle, 62 Ausführungen. **Kolbrück** baut Waffen für Patronen, **Voltmark** Energiewaffen, **Holtbrand** alte Mechanik aus Holz, Stahl und Messing mit glühenden Patronen.

| Kolbrück | Voltmark | Art |
|---|---|---|
| KP-29 | VL-15 | Pistole |
| KM-24 | VM-35 | Maschinenpistole |
| KA-68 | VA-60 | Sturmgewehr |
| KF-12 | VF-90 | Schrotflinte |
| KS-86 | VS-300 | Scharfschützengewehr |
| KG-86 | VG-120 | Maschinengewehr |
| KE-40 (Schienengewehr) | VB-80 (Bogenwerfer) | Schwere Sonderwaffe |

Ein Buchstabe hinter dem Namen (KA-68 G, VA-60 P …) ist eine Ausführung: anderes Magazin, andere Aufsätze, andere Farbe.

## Holtbrand

| Modell | Art | Schuss | Ausführung | Legende |
|---|---|---|---|---|
| HR-58 | Revolver | 6 | K: Trichter, Glimmvisier | „Galgenfrist“ |
| HM-32 | Maschinenpistole | 24 (Trommel 50) | T: Trommel, Ringvisier, Holzgriff | „Kassensturz“ |
| HU-38 | Unterhebelkarabiner | 8 | J: Fernrohr, Laterne | „Letztes Wort“ |
| HF-16 | Doppelflinte | 2 | K: abgesägt, ohne Schaft | „Letzter Gruß“ |
| HL-90 | Langbüchse, Einzellader | 1 | S: Fernrohr, Lederdämpfer, Zweibein | „Stiller Zeuge“ |
| HG-75 | Tellergewehr | 40 | F: Schlitzbremse, Linsenvisier | „Zapfenstreich“ |

- Die **Legenden** haben eigene Modelle (`HR58L` …) mit eigenem Farbbild, eigener Glut und eigener Schussfarbe. Seltenheit 3, nie im Laden, nur Beute. Ihre `farbe` steht nur in `HW_LEUCHT`, nicht in `HW_FARBEN`; Aufsätze bleiben in `nuss`.
- **HF-16**: zwei Bewegungen für den Schuss, `fire` (rechter Hahn) und `fire2` (linker Hahn), im Wechsel (`driveLyraGun`).
- **`loch: [x, r]`**: feste Lochkimme der Waffe (HL-90, HG-75), x der Scheibe und Halbmesser des Durchblicks in Metern. **`scheibe`**: x des Glases beim Glimmvisier.
- Blanker Stahl spiegelt den Himmel viel stärker als Lack. Damit ein grüner Nebel die Waffe nicht einfärbt, nehmen die Stoffe von Holtbrand der Spiegelung die Farbe (`hwBlank` in `src/game/handwaffen.ts`).

## Dateien

- `src/data/handwaffen.ts`: Tabelle aller Ausführungen (Teile, Aufsätze, Mündung, Visier, Griff, Farbe, Schusswerte, Magazin) und die Gegenstände `HW_GEAR`.
- `src/game/handwaffen.ts`: lädt Modell, Aufsätze und Farbbild und setzt daraus die Waffe zusammen; Aussparung für den Durchblick.
- `src/game/zielblick.ts`: Zielen in der Ich-Sicht (Abstand des Auges, Linse, Strichbilder, Leuchtpunkte).
- `src/game/lyraGuns.ts`: meldet jede Ausführung als eigene Art an. Figur, Mitspieler, Vorschau und Anzeige laufen darüber.
- `asset-src/glb/lazy/Kolbrueck_*.glb`, `Voltmark_*.glb`, `Holtbrand_*.glb`: je Modell eine Datei mit allen Wechselteilen, je Firma eine mit allen Aufsätzen.
- `asset-src/lazy/<Satz>_<Farbe>.webp`: Farbwelten. Die erste Farbwelt je Firma steckt in der GLB.
- `asset-src/tex-world/aus_<ausführung>.png`: Bilder für Laden und Rucksack.

Nach Änderungen an diesen Dateien: `node scripts/build-handwaffen.mjs` (wenige Sekunden) statt des vollen `npm run assets`.

Alles liegt im Paket `lazy` und wird erst geladen, wenn jemand die Waffe trägt. Nur die 62 kleinen Bilder sind im Paket `world`.

## Ansehen

`npm run dev`, dann `http://localhost:5179/handwaffen-schau.html`: alle Waffen, alle Farben, Schuss und Nachladen.

## Ändern

- **Schaden, Preis, Seltenheit, Laden**: in `HW_GEAR` (`st.schaden`, `val`, `rar`, `shop`).
- **Feuerrate, Streuung, Kugeln, Strahlfarbe**: `schuss` der Ausführung (`iv` = Sekunden je Schuss).
- **Magazin, Nachladezeit**: `mag`, `laden`.
- **Farbe einer Ausführung**: `farbe`. Kolbrück: `rot`, `wueste`, `frost`, `nacht`. Voltmark: `keramik`, `graphit`, `signal`, `nebel`. Holtbrand: `nuss`, `kohle`.
- **Neue Ausführung**: Zeile in `HW` kopieren, Kennung, Name, `ohne`, `aufsaetze` und `farbe` anpassen, dazu eine Zeile in `HW_GEAR` und ein Bild `aus_<kennung>.png`. `bei` ist die Lage des Aufsatzes in cm (x nach hinten, y nach oben); gleiche Sockel haben gleiche Werte.

Ausführungen tragen `variante: true`: Sie sind nicht in der Beute, der Laden zeigt je Station rund vier davon (`gearStock` in `inventory.ts`). Die 20 Grundmodelle sind normale Beute und Ware.

## Zielen

Rechte Maustaste in der Ich-Sicht: Das Auge rückt an das Visier, die Waffe steht groß im Bild, das Fadenkreuz blendet aus.

| Visier | Vergrößerung | Zeichen |
|---|---|---|
| `prisma` | 2,5× | Hufeisen mit Punkt, leuchtet rot |
| `zf` | 4× | Strichkreuz mit Marken, Mitte leuchtet rot |
| `fern` | 8× | feines Strichkreuz, Mitte in der Leuchtfarbe |
| `digital`, `waerme` | 3× | Bildschirm; `waerme` in Grautönen |
| `spektral` | 6× | Bildschirm in der Leuchtfarbe |
| `fernrohr` | 6× | drei Balken und feiner Faden, Mitte glüht |
| `linsenvisier` | 2× | Glühfaden als Kreuz mit Ring |
| `reflex`, `holo`, `glimmvisier` | keine | Leuchtpunkt auf klarem Glas |
| `ringvisier` | keine | Metallring mit Kreuz, Teil des Modells |
| Kimme und Korn | keine | kleiner Punkt bleibt als Hilfe |

- **Ändern**: Vergrößerung, Größe und Augenabstand je Optik in `OPTIK`, Leuchtpunkte in `PUNKT`, Zeichnung der Strichbilder in `strichbild` (alles in `zielblick.ts`). Bei Leuchtpunkt und Kimme steht der Ort des Auges als `auge` in der Waffentabelle.
- **Kosten**: Nur Optiken mit Vergrößerung zeichnen die Welt ein zweites Mal, mit engem Blick und nur in Linsengröße (`lupe` in `engine.ts`). Was näher als 1,6 m liegt, fehlt darin (eigener Mündungsqualm).
- **Maus und Streuung**: Durch eine Optik dreht die Maus langsamer (`zielMaus`), und die Schüsse streuen weniger (`zielRuhe`). Sonst lägen sie sichtbar neben dem Strichbild.
- Das Strichbild steht fest in der Bildmitte, dorthin geht der Schuss. Die Entfernungsmarken sind Zierde: Geschosse fallen im Spiel nicht. `waerme` und `spektral` färben das Bild nur um, sie zeigen keine echte Wärme.

## Klang

`src/game/hwTon.ts` (seit 30.12.2026). Jedes der 20 Modelle hat einen eigenen Schuss in zwei bis drei Fassungen, Legenden klingen etwas tiefer. Waffen mit Schalldämpfer oder
Dämpfer (auch von der Werkbank) nehmen den gedämpften Schuss ihres Kalibers: Pistole, Gewehr, schwer, Energie. Die Lautstärke folgt dem Wert `laerm` der Werkbank.

- **Nach dem Schuss** (`nach`, Sekunden): Repetieren (KS-86, VS-300), Pumpen (KF-12, VF-90), Unterhebel (HU-38), Aufladen (KE-40, VB-80).
- **Nachladen** (`laden`, Anteil der Nachladezeit): Schritte zu den Bewegungen der Clips, etwa beim KG-86 Deckel, Kasten, Gurt, Deckel, Durchladen. Trommeln und Langmagazine ab der
  Grenze `gross` rasten schwerer ein.
- Geladen wird, was die Waffe in der Hand braucht. Bis dahin und bei den älteren Waffen spielen die Lyra-Aufnahmen beziehungsweise der Laserton.
- **Koop:** Die Schussmeldung trägt im Feld `h` den Namen des Schusses (`s_ka68`, `d_gewehr`); ältere Stände überlesen es und nehmen `wk`.

Neue Waffe: Eintrag in `KLANG`, Aufnahmen `hw_s_<modell>_0…` nach `asset-src/sound-lazy`, dann `node scripts/build-klaenge.mjs hw_`. Herkunft: `docs/sound/erzeugt.md`.

## Linke Hand
**Seit 2026-12-29 haben beide Hände berechnete Griffe aus `src/data/griffe.ts` (docs/haende.md, „Finger an der Waffe“). Nach einer neuen oder
geänderten Waffe neu rechnen.** Das Folgende gilt als Ausgangslage dafür und für Waffen ohne Eintrag.

Die Bewegungen stammen aus Lyra und sind für dessen Gewehr gemacht. Die linke Hand bekommt deshalb je Waffe einen eigenen Platz, eine
eigene Drehung und eigene Finger (`src/game/manny/ForeGrip.js`, eingesetzt in `WeaponLayer.finalize`).
- `griff: [x, z, b]` in `src/data/handwaffen.ts`: Mitte der Handfläche längs des Laufs, Unterkante des Vorderschafts, halbe Breite (Meter,
  Nullpunkt am Pistolengriff). Mit `1` als viertem Wert greift eine Faust um einen senkrechten Vordergriff: x seine Achse, z Mitte der Faust, b Radius.
- Ältere Waffen: `HOLD` in `mannyAvatar.ts` und `LYRA_SPEC` in `lyraGuns.ts`, gleiche Werte. Pistolen haben keinen Griffpunkt.
- Finger schließen sich von selbst, bis sie die Waffe berühren. Handhaltung, Daumen und Ellbogen für alle Waffen: `GRIP` in `ForeGrip.js`.
- `Forearm` verteilt die Drehung der Hand auf den Unterarm, an beiden Armen. Ohne das verdreht sich die Haut nur am Handgelenk.

## Gut zu wissen

- Licht und Laser sind Zierde. Der Granatwerfer unter dem Lauf schießt (Taste N).
- Energiewaffen haben kein `kind` und klingen deshalb wie das Impulsgewehr.

## Werkbank

Alle 20 Modelle lassen sich im Spiel aus Einzelteilen umbauen, siehe `docs/werkbank.md`. Freie Farben gibt es nur für die KA-68. Für sie kamen dazu: `Kolbrueck_KA68S.glb` (Rahmenschaft KS-L, Präzisionsschaft KS-P) und die Farbmasken `*_maske.webp`. Vorderschaft, langes Magazin, Trommel und Zielfernrohr wurden dabei vereinfacht, damit die vollste Kombination unter 100.000 Dreiecken bleibt (97.656).

## Laden und Ausstellung

- Der Ausrüster der Bastion führt immer alle 20 Grundmodelle (`SCHAUWAND_BASTION` in `src/game/inventory.ts`). Für die starken Modelle gilt weiterhin der Rang. Die anderen Stationen verkaufen wie bisher ihre eigene Auswahl.
- Die Waffen an der Wand sind leichte Fassungen aus denselben Modellen. Ändert sich ein Modell oder die Grundfarbe, muss die Wand neu gebaut werden (`docs/deck3.md`, Abschnitt „Waffenwand“).
- Holtbrand liegt auf einem eigenen Waffenstand vor dem Tresen (`lazy/Waffenstand`, `docs/deck3.md`).
- Die alten Waffen ohne Hersteller sind seit Alpha 1.83 aus dem Spiel, Tauschliste in `docs/munition.md`. Geblieben ist nur der Splitterwerfer.
- Schuss und Magazine: `docs/munition.md`. Mündungsfeuer, Strahlen und Einschläge: `docs/schusseffekte.md`.
