# Handwaffen: Kolbrück und Voltmark

Zwei Waffenlinien, 14 Modelle, 44 Ausführungen. **Kolbrück** baut Waffen für Patronen, **Voltmark** Energiewaffen.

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

## Dateien

- `src/data/handwaffen.ts`: Tabelle aller Ausführungen (Teile, Aufsätze, Mündung, Visier, Griff, Farbe, Schusswerte, Magazin) und die Gegenstände `HW_GEAR`.
- `src/game/handwaffen.ts`: lädt Modell, Aufsätze und Farbbild und setzt daraus die Waffe zusammen; Durchblick durch Zielfernrohre.
- `src/game/lyraGuns.ts`: meldet jede Ausführung als eigene Art an. Figur, Mitspieler, Vorschau und Anzeige laufen darüber wie bei KG-30 und SP-12.
- `asset-src/glb/lazy/Kolbrueck_*.glb`, `Voltmark_*.glb`: je Modell eine Datei mit allen Wechselteilen, je Firma eine mit allen Aufsätzen.
- `asset-src/lazy/<Satz>_<Farbe>.webp`: Farbwelten. Die erste Farbwelt je Firma steckt in der GLB.
- `asset-src/tex-world/aus_<ausführung>.png`: Bilder für Laden und Rucksack.

Nach Änderungen an diesen Dateien: `node scripts/build-handwaffen.mjs` (wenige Sekunden) statt des vollen `npm run assets`.

Alles liegt im Paket `lazy` und wird erst geladen, wenn jemand die Waffe trägt. Nur die 44 kleinen Bilder sind im Paket `world`.

## Ansehen

`npm run dev`, dann `http://localhost:5179/handwaffen-schau.html`: alle Waffen, alle Farben, Schuss und Nachladen.

## Ändern

- **Schaden, Preis, Seltenheit, Laden**: in `HW_GEAR` (`st.schaden`, `val`, `rar`, `shop`).
- **Feuerrate, Streuung, Kugeln, Strahlfarbe**: `schuss` der Ausführung (`iv` = Sekunden je Schuss).
- **Magazin, Nachladezeit**: `mag`, `laden`.
- **Farbe einer Ausführung**: `farbe`. Kolbrück: `rot`, `wueste`, `frost`, `nacht`. Voltmark: `keramik`, `graphit`, `signal`, `nebel`.
- **Neue Ausführung**: Zeile in `HW` kopieren, Kennung, Name, `ohne`, `aufsaetze` und `farbe` anpassen, dazu eine Zeile in `HW_GEAR` und ein Bild `aus_<kennung>.png`. `bei` ist die Lage des Aufsatzes in cm (x nach hinten, y nach oben); gleiche Sockel haben gleiche Werte.

Ausführungen tragen `variante: true`: Sie sind nicht in der Beute, der Laden zeigt je Station rund vier davon (`gearStock` in `inventory.ts`). Die 14 Grundmodelle sind normale Beute und Ware.

## Gut zu wissen

- Beim Zielen in der Ich-Sicht lässt der Shader der Waffe das Fenster der Optik frei (`okular`, `hwDurchblick`). Die Szene wird nicht doppelt gezeichnet. Einen eigenen Zoom je Zielfernrohr gibt es nicht, es gilt der Zoom des Spiels.
- Licht, Laser und die Werfer unter dem Lauf sind Zierde: Sie leuchten und schießen nicht.
- Energiewaffen haben kein `kind` und klingen deshalb wie das Impulsgewehr.
