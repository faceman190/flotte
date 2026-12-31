# Cockpits und Cockpit-Sicht im Flug

Taste K schaltet im Flug zwischen Verfolgersicht und Cockpit (bleibt gespeichert). V mit der Maus dreht den Kopf. Radar und Schiffsanzeige des HUD sind in der Cockpit-Sicht aus, sie stehen auf den Anzeigen.

| Schiff | Stil | Datei | Bauskript |
|---|---|---|---|
| Mauersegler | 2, Milan mit eigener Kanzel, Blech und Leder, Bernstein | `MauerseglerCockpit.glb` | `asset-src/neu/cockpit/cp_mauersegler.py` |
| Milan | 2, eigene Form, Bernstein | `MilanCockpit.glb` | `asset-src/neu/cockpit/cp_milan.py` (bis 01.12.2026 Stil 1 aus `asset-src/neu/milan/mil_cockpit.py`) |
| Dohle | 2 | `DohleCockpit.glb` | `asset-src/neu/cockpit/cp_dohle.py` |
| Kormoran | 2 | `KormoranCockpit.glb` | `asset-src/neu/cockpit/cp_kormoran.py` |
| Kranich | 2 | `KranichCockpit.glb` (Teile stecken auch im Schiffsmodell) | `asset-src/neu/kranich/kra_cockpit.py`, siehe `docs/kranich.md` |
| Möwe | 2 | `MoeweCockpit.glb` (Teile stecken auch im Schiffsmodell) | `asset-src/neu/moewe/moe_cockpit.py`, siehe `docs/moewe.md` |
| Harpyie | 2 | `HarpyieCockpit.glb` (Teile stecken auch im Schiffsmodell) | `asset-src/neu/harpyie/har_cockpit.py`, siehe `docs/harpyie.md` |
| Würger | 2, eigene Form, Bernstein | `WuergerCockpit.glb` | `asset-src/neu/cockpit/cp_wuerger.py` |
| Elster | 2, eigene Form, Petrol | `ElsterCockpit.glb` | `asset-src/neu/cockpit/cp_elster.py` |
| Wisent | 2, Brücke, Weiß | `WisentCockpit.glb` (Brücke hinten aus dem Modell) | `asset-src/neu/cockpit/cp_wisent.py` |

## Milan auf dem Stand des Würgers (seit 01.12.2026)

Roadmap-Punkt 5: Der Milan ist das Startschiff, sein Cockpit war das älteste (Stil 1). Neu gebaut mit dem Feinbaukasten, aber mit eigenem Charakter
(leichter Jäger und Schulmaschine der Bastion: Taubengrau, Graphit, Signalorange, Anzeigen in Bernstein).

| Was | Wie |
|---|---|
| Bauskript | `asset-src/neu/cockpit/cp_milan.py`. Es liest `cp_wuerger.py` ein und benutzt dessen Bausteine mit (Sitz RS-3, `deck`/`schraege`/`bedienfeld`, `schweif`, `am_glas`); Maße und Aufteilung sind eigene. Änderungen an diesen Bausteinen im Würger wirken also auch hier. |
| Maße aus dem Rumpf | `mil_kit.py` schreibt `asset-src/neu/milan/mil-kanzel.json`: das Glas als Punktgitter (71 Stationen, 73 Punkte je Bogen) und die alte Wanne. `kpt`/`knorm` lesen das Gitter; Umrechnung Y = x − 0,283, Z = z − 2,14, X = −y. `pruefe_rumpf()` druckt beim Bau, wie breit der Rumpf an der Wand ist (die Wand muss innen bleiben, sonst sieht man sie durch das Glas). |
| Kabine | breiter als die Kanzelöffnung (halbe Breite 0,68 m gegen 0,60 m am Auge): Die Konsolen liegen unter der Brüstung. Graue Spanten mit Kopfblechen und Stringer statt Fachwerk, gesteppte Wandmatten, Lichtleisten unter der Brüstung. Boden mit Rampe zum 14 cm höheren Fußraum (wie im Rumpf). |
| Wände | links Notentriegelung der Kanzel (gelber Zuggriff) und Kanzelhebel in der Kulisse; rechts Sicherungsfeld, Sauerstoffanschluss, Leselampe. Am Schott hinter dem Sitz Feuerlöscher und Notpaket. |
| Tafel | geschlossene Tafel (beim Würger schweben die Geräte vor Tragschienen): drei Anzeigen mit Tastenrand ringsum (`mfd()`: Systeme, Lage, Ziel), darüber das Kursband (`Schirm Band`), links Melderfeld und Fahrwerk, rechts Kabinenhöhe und Notinstrumente. Darunter die Mittelkonsole zwischen den Schienbeinen: Waffenanzeige, Funkzeile, Ziffernblock. Gepolsterter Blendschutz mit Wulst und Steppnaht, Sichtgerät an zwei Armen. |
| Steuerung | rechts Seitenknüppel auf der Konsole (`seitenknueppel()`: Handteller-Auflage, Fingermulden, Kegelschalter, Abzug in Signalorange) mit Armauflage; links zwei Schubhebel für die zwei Düsen mit geteiltem Griff (`schub_zwilling()`). Drehpunkte beider Hebel stehen in `cp-milan.json` (`fuss_l`, `fuss_r`). |
| Kanzel | Glas, Bügel, hinterer Rahmen und Schienen aus dem Gitter; drei Rückspiegel am Bügel, oranger Haltebügel hinten, Sprengschnur als Zickzack über dem Kopf (nur dort, nach vorn bleibt die Sicht frei). |
| Aufkleber | vier neue Felder im Atlas (`typ_ml`, `kennung_ml`, `checkliste_ml`, `schub_ml`) auf freien Plätzen. Die alten Felder liegen unverändert, der Würger musste nicht neu gebaut werden. |
| Bauen | `blender -b --python cp_milan.py [-- bild:vorn …]`, dann `blender -b CockpitMilan.blend --python cp_export.py -- Milan 0.09 3`. `mil_spiel.sh` ruft beides nach dem Rumpf auf; `mil_export_cockpit.py` (alte Fassung) wird nicht mehr aufgerufen. |

![Milan, Blick nach vorn unten](bilder/milan-cockpit-vorn.jpg)
![Milan, rechte Konsole mit Seitenknüppel](bilder/milan-cockpit-rechts.jpg)
![Milan, linke Konsole mit Schubhebeln](bilder/milan-cockpit-links.jpg)

Im Spiel (`COCKPITS.milan`): Stil 2, `farbe: 'bernstein'`, `ui: 'fein'`. Die feinen Anzeigen hatten nur Blau-Weiß; `cockpitUiFein.ts` hat seitdem zwei Farbsätze
(`feinFarbe()`, von `cockpit.ts` mit der Farbe des Cockpits aufgerufen). Die rechte Hand greift den Seitenknüppel mit `hand: [0.05, 0, 0.09]` und `handDreh: 0.8`
(sechs Lagen im Spiel verglichen; der Griffpunkt in `cp-milan.json` ist die echte Griffmitte, beim Würger liegt er 4,5 cm dahinter, deshalb dort ein anderer Versatz).
Geprüft am 01.12.2026 im Testfenster in Heimstatt aus 19 Blickrichtungen, ohne Konsolenfehler; nicht geprüft: Flug mit Sonne von der Seite, Mehrspieler.

Der Rumpf des Milan ist unverändert: Von außen sieht man durch die Kanzel weiter das grobe alte Cockpit (Materialien ` ~cp`).
Der Code für Stil 1 in `cockpit.ts` hat seitdem kein Schiff mehr.

## Würger-Studie „Form statt Textur“ (seit 01.12.2026, ersetzt die Fassung unten)

Der Nutzer war mit dem Look noch nicht zufrieden und zeigte ein Jäger-Cockpit aus Star Citizen als Maßstab. Ein fremdes Cockpit wird nicht 1:1 nachgebaut; übernommen sind die Mittel, die den Look ausmachen (auf dem Vorbild sind kaum Texturen zu sehen): weiche, mehrstufige Fasen, ein sichtbares Tragwerk in Akzentfarbe, geschichtete Felder mit Schrauben, Mechanik zum Anfassen, Aufkleber, dunkle Kabine.

![Würger-Studie, Blick nach links](bilder/wuerger-studie-links.jpg)
![Würger-Studie, Blick nach unten](bilder/wuerger-studie-unten.jpg)

| Was | Wie |
|---|---|
| Feinbaukasten | `asset-src/neu/cockpit/cp_fein.py`: `block`/`profil`/`balken` (mehrstufige Fasen), `koerper` (geformte Körper aus Superellipsen-Schnitten: Griffe, Gehäuse), `traeger` mit Langlöchern, `knoten` (Knotenblech mit Bolzen), `bolzen`, `bolzenreihe`, `feld` (eingelassen), `rippen` (geriffelter Rand), `drehgeber`, `kabelbaum`, `aufkleber` |
| Aufkleber | `scripts/build-cockpit-aufkleber.mjs` zeichnet einen Atlas (SVG → `asset-src/tex-world/cp_aufkleber@2048.png`, 29 eigene Zeichen: Warndreiecke, Streifen, Rettung, Schilder, Bastion-Zeichen, Kennung) und `cp-aufkleber.json` mit den Feldern. Im Spiel Material „Aufkleber“ (Textur mit Alpha, knapp über der Fläche). |
| Tragwerk | rotes Fachwerk aus Holmen, Pfosten, Streben und Knotenblechen an beiden Seiten, roter Bogen um den Instrumententräger; dunkle Haut mit eingelassenen Feldern dahinter; Konsolen hängen an Rohren am Fachwerk statt als Kästen bis zum Boden |
| Instrumente | drei Anzeigen in achteckigen Gehäusen mit geriffelten Rändern (Waffen, Lage, Systeme), darunter Ziel und Antrieb, Funkzeile mit Tastenblock, vier Drehgeber mit Leuchtring, Melderzeile |
| Steuerung | Schubeinheit: Gehäuse in Aluminiumgrau mit Kulisse, Hebel mit quer liegendem Griff (beweglich); Mittelknüppel mit geformtem Griff auf Kugelgelenk mit Balg (beweglich) |
| Sitz | Schale, zweifarbige Polster (Anthrazit und Rot), Kopfkasten mit gelb-schwarzer Zugschlaufe, Gurte, Bastion-Zeichen |
| Licht | `lampen`: Bernstein von den Anzeigen, weiches Weiß von oben, zwei Konsolenlichter; `fill` niedrig (dunkle Kabine) |

- Helle Farben brennen aus: Der Shader verstärkt das gebackene Licht siebenfach (für fast schwarze Flächen ausgelegt). Aluminiumgrau deshalb mit Grundfarbe 0,05, Rot 0,15. Blankes Metall spiegelt die Umgebung und wird fast weiß.
- 325.000 Dreiecke, Export mit Glätten (`cp_export.py -- Wuerger 0.09 3`).
- Zweite Runde (01.12.2026) nach Rückmeldung „Formen, Farben und Material, Bildschirme“:
  - **Bildschirme**: neue Bedienoberfläche `src/game/cockpitUiFein.ts` (`ui: 'fein'` in `COCKPITS`): dünne Linien, kleine Schrift, Kästen mit Eckwinkeln, Segmentbalken, Bogenanzeigen, Kontaktliste, Draufsicht mit Aufhängungen, Betriebsarten; kühles Blau-Weiß, Bernstein und Rot nur für Warnungen. Das Kabinenlicht ist dafür blau-weiß statt Bernstein (kein `farbe`).
  - **Farben und Material**: Rot dunkler und matt (Grundfarbe 0,07, Rauheit 0,66), Formteile matter, Spiegelung schwächer (`SPIEGEL_TUNE.staerke` 0,6), Polster aus feinem Gewebe (Muster 5 „Stoff fein“ im Shader: Rauten von 4 mm statt der großen Waben).
  - **Formen**: `traeger()` baut gefräste Doppel-T-Träger (Gurte, Steg, Rippen, Erleichterungslöcher) statt Kästen, Knotenbleche mit Nabe; Anzeigen als einzelne Geräte mit Schattenfuge und Abstandshaltern vor einer Rückwand mit Tragschienen; Rippen und Rohr auf der Wandhaut.
- Dritte Runde (01.12.2026) nach Rückmeldung „mehr Mühe mit den Seitenpanels und dem Stick“:
  - **Seitenkonsolen**: statt einzelner Kästen an Rohren je Seite eine durchgehende Wanne am Fachwerk (`konsole(s)` in `cp_wuerger.py`), vorn 18° zum Piloten ansteigend, Rahmen aus hellem Aluminium, rote Laschen zu den Pfosten, Kabelbaum mit Steckern darunter. Darauf je fünf Bedienfelder mit eigener Frontplatte (`bedienfeld()`), Schattenfuge, Schnellverschlüssen, Beschriftung und Feldnummer. Links: Fahrwerk (Hebel mit Radgriff, drei grüne Melder, Bremsgriff), Triebwerk (Wahlschalter, Zündung unter Klappen, Starttasten), Schubeinheit, Trimmung und Licht (Trimmrad, Schieber, Drehknöpfe), Ablage mit Prüfliste. Rechts: Eingabegerät, Funk, Klima mit zwei Rundinstrumenten, Sicherungen (vier Hauptschalter unter Klappen, achtzehn Sicherungen), Kanzel-Notabwurf mit Zuggriff.
  - **Kleinteile** in `cp_fein.py`: `frontplatte`, `kipp` (mit Schutzklappe), `knopf` (Schürze, Riffelung, Skalenring), `leuchttaste`, `sicherung`, `uhr` (Rundinstrument mit Zifferblatt aus dem Atlas), `griff_t`, `verschluss`. Alle liegen in der X/Z-Ebene und zeigen nach −Y; auf dem Deck stellt `deck(s, y)` bzw. `schraege(s, l)` den Rahmen.
  - **Aufkleber**: Atlas jetzt 2048 × 2048 mit 73 Zeichen: 24 Beschriftungen (`l_<name>`), Skalenringe, drei Zifferblätter, Stufenskala, Schieberskala, Prüfliste, Kanzel-Warnung, Feldnummern. Nach jeder Änderung am Atlas müssen alle Cockpits, die Aufkleber tragen, neu gebaut werden (die Texturkoordinaten stehen im Netz).
  - **Knüppel**: Kardangehäuse mit Faltenbalg und Stecker, Schaft mit Klemmring, Griff aus 30 Querschnitten (`griffschnitte()`: Handauflage, drei Fingermulden, Handballenwölbung, kantiger Kopf mit geneigter Rückseite), Trennfuge, Gummieinlagen, Abzug, Hebel vor den Fingern, Daumenauflage; auf dem Kopf eine Bedienfläche mit Kreuzschalter, Kegelschalter, Daumenstick, roter Auslösung. Säule mit Fußflansch, Rippen, Wartungsdeckel und Klemmband.
  - **Hand am Knüppel**: Die rechte Hand lag bisher mit der Handfläche nach oben neben dem Griff. `COCKPITS` kennt jetzt je Hand `hand` (Versatz des Handgelenks) und `handDreh` (Eindrehen, `Sitz.handDrehJe` in `fahrer.ts`); beim Würger rechts `[0.05, 0.035, 0.045]` und 0,8: Hand umfasst den Griff, Daumen an den Schaltern. Andere Cockpits sind unverändert.
  - Warnrot und Warngelb für den Würger dunkler (Schutzklappen leuchteten sonst flach). 368.000 Dreiecke.

![Runde 3, Blick über den Knüppel](bilder/wuerger-runde3-vorn.jpg)
![Runde 3, linke Konsole](bilder/wuerger-runde3-links.jpg)
![Runde 3, rechte Konsole](bilder/wuerger-runde3-rechts.jpg)
- Vierte Runde (01.12.2026) nach Rückmeldung „Canopy schöner, Glas und Streben sind sehr einfach, eckig“:
  - **Ursache**: Die Kanzel des Rumpfs (`asset-src/neu/wuerger/wue_kit.py`) war ein Loft aus 5 Querschnitten mit je 7 Punkten, die Streben ein Drahtgitter über allen Kanten (WIREFRAME); das Glas hatte im Spiel 66 Dreiecke. Das Cockpit kopierte beides aus dem Rumpfmodell.
  - **Rumpf**: `canopy()` baut jetzt eine glatt gewölbte Haube. Querschnitt als Superellipse (`ring_pts`, Exponent aus dem Verhältnis obere/untere Breite, `canopy_e`), Breite, Scheitel und Wölbung laufen als glatte Kurven (`spl`, überschwingt nicht) durch die alten fünf Stationen, vorn rund auslaufend. Statt des Gitters zwei Spanten (`bogen()`: Windschutzbogen bei x = 7,1 und Spant hinter dem Kopf) und Schienen an der Unterkante (`schlauch()`), alles im eigenen Material „Kanzelrahmen“. Die Verkleidung hinter der Kanzel nutzt denselben Querschnitt. Der Rumpf baut in 2 s, danach `wue_export.py` und `simplify-hard.mjs` wie in `wue_spiel.sh` (Blender-Pfad dort auf 5.3 gestellt). 65.400 Dreiecke (vorher 62.700).
  - **Maße für das Cockpit**: `wue_kit.py` schreibt `wue-kanzel.json` (Stationen alle 5 cm: x, halbe Breite, z unten, z Scheitel, Exponent; Lage der Spanten). `cp_wuerger.py` liest sie (`kz`, `kpt`, `knorm`; Umrechnung Y = x + 0,375, Z = z − 2,4885) und baut daraus in `kanzel()` das Glas (Material „Kanzel Glas“, 36 Teilungen) und den feinen Rahmen: Spanten mit Steg und Flanschen (`schweif()`), Schraubenreihen (`am_glas()` stellt den Rahmen auf die Glasfläche), Gummidichtungen, Fußplatten, drei Rückspiegel und zwei Haltegriffe am Windschutzbogen, Stellzylinder und Riegel am hinteren Spant, Schienen mit Innenstufe, Dichtwulst und Schrauben. `RING`/`sill()` (Höhe der Glasunterkante für das Fachwerk) kommen aus denselben Maßen.
  - **Im Spiel**: `aus` des Würgers blendet „Kanzelrahmen“ des Rumpfs aus. „Kanzel Glas“ bekommt einen eigenen Shader-Zusatz (`GLAS_TUNE`): geradeaus fast klar (Deckkraft 0,035), bei flachem Blick dichter, stärkere Spiegelung und ein schwacher kühler Schimmer. „Spiegel“ ist dunkles Metall mit starker Spiegelung der Kabine (heller Grundton leuchtete wie eine Lampe).
  - Nebenbei: Die Aufkleber an der Stirnseite des Kopfkastens standen spiegelverkehrt (gewendet). 388.000 Dreiecke.
  - Wer die Kanzel des Rumpfs ändert, muss danach Rumpf **und** Cockpit neu bauen und exportieren (das Cockpit liest `wue-kanzel.json`).

![Runde 4, Blick nach vorn](bilder/wuerger-runde4-vorn.jpg)
![Runde 4, Blick nach links oben](bilder/wuerger-runde4-hoch.jpg)

## Würger: eigene Jäger-Form (erste Fassung, 30.11.2026)

Wunsch des Nutzers: „Sie sollen nicht in jedem Flieger gleich aussehen, ergibt auch keinen Sinn, alle sind verschieden groß.“ Dohle, Möwe und Harpyie
sahen aus dem Sitz fast gleich aus (dieselben vier Anzeigen, zwei Seitenknüppel, blaue Palette). Der Würger ist das erste Cockpit mit eigener Form:

![Würger im Spiel](bilder/wuerger-cockpit-spiel.jpg)

| Was | Wie |
|---|---|
| Raum | enge Wanne unter der Blasenkanzel (lichte Breite 1,28 m), Brüstung 31–40 cm unter dem Auge; Augpunkt über dem Schleudersitz des Außenmodells |
| Sitz | Schleudersitz, 18° zurückgelehnt: hoher Kopfkasten mit zweitem Zuggriff, Seitenschienen, gelber Zuggriff vorn an der Sitzwanne |
| Steuerung | Mittelknüppel zwischen den Knien (rechte Hand), Schubhebel in einer Längskulisse links (linke Hand, eigener Drehpunkt `fuss` in `COCKPITS`) |
| Anzeigen | drei Anzeigen mit Tasten rundum direkt unter dem Blendschutz: Waffen (neu: Munition, Wärme, Flugkörper, Erfassung), Lage, Systeme; Eingabefeld darunter, Warnleuchten und Ersatzinstrumente außen, HUD-Glas auf dem Blendschutz |
| Konsolen | links Triebwerksschalter und Fahrwerkshebel, rechts Kippschalter unter roten Schutzklappen, Funkteil mit Drehschaltern |
| Licht | `farbe: 'bernstein'`: Anzeigen und gebackenes Anzeigenlicht bernstein, Bodenleisten rot (`lichtFarbe`, `palette` in cockpit.ts) |

- Höhen nach dem Blick des Spiels: Die Cockpitkamera schaut geradeaus mit 76° senkrecht, alles tiefer als etwa 35° unter dem Auge liegt außerhalb. Die erste Fassung hatte die Anzeigen bei 40° (in Blender-Bildern mit −12° Neigung sahen sie gut aus). Prüfbild `bild:spiel` (Kamera geradeaus).
- Die Kanzelstreben vorn laufen zur Spitze zusammen. Sie gehören zum Außenmodell (Material `Schwarzmetall`, das auch große Teile des Rumpfs trägt) und lassen sich in der Cockpit-Sicht nicht getrennt ausblenden.
- Nach `npm run assets` immer `node scripts/build-gesicht.mjs`: build-assets kennt die Dateien des Gesichts-Editors nicht und nimmt sie sonst aus der Paketliste.

## Elster: Bergbau-Glasblase der Gilde (seit 30.11.2026)

Einsitziges Bergbauschiff, Rundumsicht ist ihr Merkmal. Rahmen und Glas der Kuppel kommen aus dem Rumpfmodell (eigene Materialien `Kanzelrahmen` und `Kuppelglas`, ohne die alte HUD-Scheibe), alles darunter ist neu.

![Elster im Spiel](bilder/elster-cockpit-spiel.jpg)

| Was | Wie |
|---|---|
| Raum | Plattform 1,30 m unter dem Auge, Wand senkrecht von der Unterkante der Kuppel hinunter (Ring mit cp_glas.py gemessen), Brüstung 0,3–0,5 m unter dem Auge; Rückwand mit Durchstieg zum Laderaum, zwei Spinde, Helm am Haken |
| Sitz | hoher, aufrechter Arbeitssessel auf einer Säule mit Drehkranz und Fußstütze (Auge 1,70 m über dem Rumpfboden), damit der Pilot über die Brüstung auf den Fels sieht |
| Steuerung | rechts Knüppel mit Laser-Abzug in der Armlehne (`griff[1]`); links kein Knüppel, sondern die Abbaukonsole: Drehregler LEISTUNG und FOKUS, Hitzeband, vier Tasten unter roten Klappen (Sprengladungen), Handballenauflage (`fuss` = `griff[0]`, die Hand ruht) |
| Anzeigen | flaches Pult mit Fußraum darunter: große Anzeige `Schirm Scanner` (Felsen von oben in der Farbe ihres Hauptbestandteils, rechts der Fels im Laser mit Zusammensetzung und Restertrag); zwei kleine Anzeigen an Armen: `Schirm Kanister` (vier Röhren der häufigsten Rohstoffe, Laserwärme mit Kühlfenster, Sprengladungen) und `Schirm Systeme`; Sichtgerät über dem Pult |
| Wände | links vier leuchtende Füllstandsröhren der Erzkanister, rechts Probenfach und gelb-roter Griff FRACHT ABWERFEN |
| Licht | `farbe: 'petrol'`: Anzeigen türkis, gebackenes Anzeigenlicht türkis, Bodenlicht warmweiß. Helle Kabine: Formteile und Verkleidung im Bauskript über `umfaerben()` aufgehellt (statt `mat()` neu aufzurufen, das legt Doppel an) |

- In der Sonne ist die Kabine unter der Glasblase hell; das kommt vom Sonnenlicht, `fill` ändert daran kaum etwas.
- Die Beine des Piloten sind für den hohen Sitz lang: Das Pult hat unten einen schmalen Sockel weit vorn, die Füße stehen darunter.

## Wisent: Pilotenplatz auf der großen Brücke (seit 30.11.2026)

Wunsch: „richtig Mühe, nicht so simpel wie bisher, sehr detailreich“. Die Ich-Sicht sitzt im linken Pilotensitz der 13 m breiten Brücke. Neu gebaut ist alles, was der Pilot vor sich hat; die hintere Brücke (Kommandantenplatz, Seitenstationen, Rückwand) sowie Innenhaut, Fensterrahmen und Glas kommen aus dem Schiffsmodell.

![Wisent im Spiel](bilder/wisent-cockpit-spiel.jpg)
![Wisent, Blick nach unten in der Kurve](bilder/wisent-cockpit-unten.jpg)

| Was | Wie |
|---|---|
| Lage | Augpunkt über dem alten linken Sitz (−1,25 / 2,66 / −31,3). Die neuen Sitze stehen genau an der Stelle der alten, denn deren rote Teile (`Lack Signalrot`, auch außen am Rumpf) lassen sich nicht ausblenden und müssen bedeckt sein: Lehnenwangen, Bedienköpfe vorn an den Armlehnen, rote Triebwerkshebel 1/2 auf dem Buckel der Mittelkonsole |
| Flugpult je Pilot | Blendschutz bei −12° (das Glas beginnt vorn bei −10°), Flugführungsleiste mit Kursband (`Schirm Band`), Drehreglern, Tasten, WARNUNG/ACHTUNG; drei Anzeigen mit Tasten rundum (Systeme, Lage, Antrieb), drei Ersatzinstrumente, Kniebrett (Energie, Funk, Schalterfelder), erhöhte Pedalbox mit Gitterrost |
| Steuerung | Steuerhorn auf einer Säule mit Balg (linke Hand, `joch` in `COCKPITS`: Hebel 0 rollt und nickt, dreht sich in der Kurve kräftig um die Säule), Schubgriff vorn auf der inneren Armlehne (rechte Hand, nur Schub) |
| Mittelkonsole | vier Triebwerkshebel in Kulissen, Umkehr- und Bremsklappenhebel, Trimmräder, zwei Bordrechner mit Tastatur (Fracht, Ziel), Funkteil, Parkbremse, Fahrwerkshebel mit drei grünen Meldern, Karte, Schiff, Bordzeit, Autopilot- und Warnfelder |
| Decke | Deckenpaneel mit 48 Schalterfeldern (Kippschalter mit roten Schutzklappen, Drehregler mit Ziffern, Melder, Sicherungsreihen, SPRUNG unter gelb-schwarzer Klappe), eigene Deckenverkleidung vor den Köpfen (`himmel()`, schmiegt sich 3 cm unter die Innenhaut), Lichtbänder, Lüfter, Sonnenblenden auf Schienen, Augenbrauen-Paneel mit Kompass und Uhr |
| Sitze und Seiten | weiße Schalen mit roter Kante wie im Modell, Wabenpolster, Gurte mit Schloss, Kopfstütze mit Rettungsscheibe, Schienen mit Zahnleisten, Gasfeder; Seitenkonsolen mit Bugradlenkung, Schalterfeld, Sauerstoffmaske, Kopfhörer, Lampe, Tablet am Arm; Feuerlöscher und Notausstieg an den Wänden |
| Licht | `farbe: 'weiss'`: weißes Anzeigen- und Lichtbandlicht, warme Fußleisten |

- Übernahme aus dem Modell (`bruecke_uebernehmen`): vor Bau-Y 29,9 nur, was an der Außenhaut liegt (Innenhaut, Rahmen, Lichtband, Wandgitter; gemessen am nächsten Eckpunkt, nicht an der Flächenmitte, sonst fehlt jedes zweite Dreieck), dahinter alles. Das alte Hauptpult und die alte Deckenkonsole bleiben draußen. Die Fensterlaibung wird hell. Die Tür zum Mannschaftsgang ist zu, denn im Rumpf sind in der Ich-Sicht alle Innenmaterialien ausgeblendet (`aus`).
- Plattenfugen auf der übernommenen Haut: Netz an Ebenen schneiden, an den Schnittkanten dunkle Streifen (`fugen()`).
- Gebackenes Licht: Die Eckwerte waren je Dreieck verrauscht, auf Weiß sah das fleckig aus. `cp_export.py` hat dafür ein drittes Argument (Glätten über die Kanten, Wisent: 3). Die übernommenen Brückenteile heißen `Bruecke haut/weiss/grau`; der Export teilt sie nicht, `cp_wisent.py` teilt sie vorn selbst fein. Ergebnis: 454.000 Dreiecke, 5,5 MB im Spiel.
- Die begehbare Brücke hat seit 30.11.2026 dieselbe Einrichtung (asset-src/neu/wisent/wis_cockpit.py, docs/wisent.md).

## Oberflächen und Licht näher an Star Citizen (Prototyp seit 01.12.2026)

Wunsch: der Look eines Star-Citizen-Schiffs. Der Abstand lag weniger an der Zahl der Teile als an Material und Licht: einfarbige Flächen, Licht nur gebacken in den Ecken der Dreiecke, keine Glanzlichter. Erste Hebel, ohne neu zu modellieren (alle Stil-2-Cockpits bekommen die Oberflächen, die Lampen bisher nur der Wisent):

| Was | Wie |
|---|---|
| Detailtexturen | `scripts/build-cockpit-detail.mjs` → `asset-src/tex-world/cpd_<art>_nrm.png` (512², R/G Normale, B Rauheit, A Vertiefung). Selbst erzeugt: Lack mit feinen Kratzern, gebürstetes Metall, Carbon (Köper 2/2), Gummi, Guss, Tränenblech, Stoff. Von Poly Haven (CC0, `asset-src/tex-src/polyhaven/`, siehe LIESMICH): `blue_metal_plate` → Lackstahl, `leather_white` → Leder, `metal_plate` → Blech. Zusammen 1,1 MB im Spiel. |
| Zuordnung | `DETAILS` in `src/game/cockpitStil2.ts` nach Materialname: schwarze Formteile Lackstahl, abgesetzte Felder Carbon, Schalterplatten Lackstahl fein, weiße Schalen Lack, Decken und Wände kaum Kratzer, Böden Blech, Metall gebürstet, Polster Leder (zusätzlich zu den Waben), Gummi genarbt. |
| Shader | dreiachsig aus der Lage im Cockpit (keine Texturkoordinaten nötig); Normale, Rauheit und Schmutz in Vertiefungen. Das Relief wirkt auch aufs gebackene Licht, sonst sähe man es nur in der Sonne. |
| Kabinenlampen | `lampen` in `COCKPITS` (bis zu vier, Modellkoordinaten, Farbe, Stärke): eigene Lichtrechnung im Shader mit Glanzlicht, nicht über die Lampen von three (dann gälte der Sonnenschatten auch für sie). Wisent: Licht der Bildschirme links und rechts, Deckenband, warmes Fußlicht. Erst die Glanzlichter machen Kratzer, Carbon und Lack sichtbar. |
| Spiegelungen | Nach dem Einsteigen wird das Cockpit einmal vom Augpunkt als Würfelbild aufgenommen (`spiegelAufnehmen` in cockpit.ts): glänzende Flächen und die Scheibe spiegeln Anzeigen und Lichtleisten. Metall spiegelt schwächer (sonst färbt das Kabinenlicht die Rahmen). |
| Bildschirme | feines Bildpunkt-Raster aus der Nähe (blendet aus, sobald ein Bildpunkt kleiner als ein Pixel ist), zum Rand etwas dunkler. |

![Vorher (links) und nachher (rechts)](bilder/wisent-oberflaechen-vergleich.jpg)

- Stellwerte zum Prüfen: `DETAIL_TUNE` (an, k, r, c), `LAMPEN_TUNE` (an, staerke), `SPIEGEL_TUNE` (an, staerke, glas), `spiegelNeu()`.
- Gelernt: `pow(0, 0)` im Glanz bei ganz rauen Flächen ergibt NaN, der Schutz vor dem Bloom macht daraus schwarze Bildpunkte (das ganze Cockpit war schwarz). Lange Kratzer sahen auf großen hellen Flächen wie Knitter aus.
- Nächste Hebel: Licht in Texturen backen statt in Ecken, Kabinenlampen für die übrigen Cockpits, Formensprache des Baukastens (eingelassene Felder, dicke Fasen, Spanten, Schläuche, Nähte, Aufkleber).

## Stil 2

Wunsch des Nutzers (26.11.2026, zwei Vorbilder aus Star Citizen): Cockpits für Dohle und Kormoran auf diesem Niveau. Übernommen ist der Stil, nicht der Entwurf:

- fast schwarze, seidenmatte Formteile mit Fasen statt heller Blechtafeln
- Anzeigen in dicken Gehäusen mit Haube, blau-weißes Bild; die Anzeigen sind die wichtigste Lichtquelle
- zwei Steuerknüppel auf Seitenkonsolen, die Hände des Piloten liegen darauf
- Sitz mit Wabenstoff, Trittroste mit Lochung, warme Lichtleisten am Boden, kalte an den Konsolen
- Warnmarken, kleine Beschriftungen, Kabel
- Sonne wirft scharfe Schatten der Fensterrahmen in die Kabine

## Baukasten (`asset-src/neu/cockpit/`)

- `cp_lib.py`: Materialien (`stil_materialien`), Grundkörper als bmesh (`quader`, `prisma`, `keil`, `zyl`, `rohr`, `flaeche`, `schrift`), Rahmen (`Platz`), Rumpf laden (`rumpf_laden`, `rumpf_teile`), Kamera und Bild.
- `cp_teile.py`: Bauteile. `anzeige`, `tastenfeld`, `knueppel`, `schubhebel`, `sitz`, `armkonsole`, `pultmodul`, `platten`, `lichtleiste`, `lueftung`, `griffleiste`, `kabel`, `pedale`, `warnkreis`, `warndreieck`, `schild`.
- `cp_dohle.py`, `cp_kormoran.py`: je ein Cockpit. Aufruf mit Bildern: `blender -b --python cp_dohle.py -- bild:vorn bild:rechts`.
- `cp_export.py`: Export fürs Spiel mit gebackenem Licht.
- Messhilfen: `cp_mess.py` (Materialien und Strahlen vom Augpunkt), `cp_zone.py` (Materialien in einer Zone), `cp_glas.py` (Form der Verglasung), `cp_blick.py` (Blick vom Sitz durch den alten Rumpf).

Regeln:

- Gebaut wird in Schiffskoordinaten wie im Spiel: Blender X rechts, Y zur Nase, Z oben, Ursprung = Mitte des Schiffsmodells. `rumpf_laden` legt das Spiel-GLB des Schiffs genau so hin.
- Bauteile liegen in einem Rahmen (`with Platz(ort, rx, ry, rz)`), meist am Augpunkt des Piloten. Der Pilot schaut nach +Y, Flächen zum Piloten zeigen nach −Y.
- Fensterrahmen und Glas werden aus dem Rumpf kopiert (`rumpf_teile`), damit innen und außen zusammenpassen. Die Außenhaut um die Kabine kommt als „Rumpf innen“ dazu: Sie schließt Lücken und wirft den Sonnenschatten.
- Materialnamen sind die Schnittstelle zum Spiel („CP Stoff“, „CP Bodenrost“, „CP Schirm Lage“ …).
- Anzeigen heißen nach ihrem Inhalt: Lage, Systeme, Ziel, Antrieb, Fracht, Band, Energie, Funk, Funk2, Karte, Schiff, Holo (Sichtgerät, additiv).

## Export (`cp_export.py`)

```bash
cd asset-src/neu/cockpit
blender -b --python cp_dohle.py
blender -b CockpitDohle.blend --python cp_export.py -- Dohle
cd ../../.. && npm run assets
```

- Alles wird ein Netz aus Dreiecken, lange Kanten werden bis 9 cm geteilt, damit die Eckfarben Licht tragen.
- Bewegliche Steuerknüppel: Flächen, die in `with Marke(1)` (links) oder `Marke(2)` (rechts) entstehen, kennzeichnet der Export in G (0,3/0,4 und 0,6/0,7).
- Eckfarben sind Daten: R Verdeckung, G Kantenstreifen (Fasen), B kaltes Licht der Anzeigen und Lichtleisten, A warmes Licht der Bodenleuchten. Licht ist als Wurzel gespeichert.
- Dohle: 171.000 Dreiecke (4,0 MB im Spiel), Kormoran: 286.000 (6,6 MB, Kantenlänge 14 cm). Außenhaut und Streben werden nicht geteilt. Alles in einem Schritt: `sh asset-src/neu/cockpit/cp_spiel.sh`. Die Ausgabe `cp-<schiff>-export.txt` nennt Dreiecke und die Verteilung des gebackenen Lichts.

## Im Spiel

- `src/game/cockpit.ts`: Tabelle `COCKPITS` (Datei, Augpunkt, Stil, Griffpunkte, Materialien des Schiffsmodells, die in der Cockpit-Sicht verschwinden), Anzeigen als Zeichenflächen, Kamera.
- `src/game/cockpitStil2.ts`: Shader für Stil 2 und die Schattenkarte.
  - Eigene Schattenkarte nur fürs Cockpit (2048², Tiefenbild aus Sonnenrichtung). Sie wird nur neu gezeichnet, wenn sich die Sonne gegenüber dem Schiff bewegt hat, und hängt nicht an den Lampen von three.
  - Muster aus der Lage im Cockpit: Waben (Stoff), Lochung (Bodenrost), Narbung (Gummi), Körnung (Formteile).
- `src/game/fahrer.ts`: Der Pilot ist dieselbe Sitzfigur wie der Fahrer im Wiesel, mit eigener Tracht. Becken unter dem Auge, Hände per Zwei-Knochen-IK an den Griffpunkten, Finger gekrümmt, Kopf ausgeblendet. Stellwerte `PILOT_TUNE` in `cockpit.ts`.
- Steuerknüppel: `knueppel()` in `cockpit.ts` rechnet je Bild die Neigung (rechts aus Nick- und Gierrate, links aus Schub und A/D). Der Vertex-Shader dreht die gekennzeichneten Flächen um den Fußpunkt, `pilotArme` führt die Hände per IK nach.
- Die Figur des Piloten bekommt eigene Materialien (`pilotMaterial`): Sonne nur, wo die Schattenkarte es erlaubt, gedämpftes Umgebungslicht, etwas kaltes Licht der Anzeigen.
- Anzeigen im Stil 2 werden in 250 Einheiten Höhe gezeichnet (Beschriftung 18, Werte 26 bis 72), damit man sie aus dem Sitz lesen kann.
- HUD: `body.cockpit` (style.css) räumt Andock-Hinweis, Gesprächsfenster und Tastenhilfe nach oben, die Tempozeile entfällt.
- Stellwerte `CP_TUNE`: `fill2` (Grundlicht), `kalt`, `warm` (gebackenes Licht), `blick` (fester Blick für Prüfbilder).

## Neues Cockpit für ein weiteres Schiff

1. Mit `cp_mess.py`, `cp_zone.py` und `cp_glas.py` Augpunkt, Verglasung und Rahmenmaterial des Rumpfs bestimmen.
2. `cp_<schiff>.py` nach dem Muster der Dohle schreiben, Bilder ansehen.
3. Exportieren, `npm run assets`.
4. Eintrag in `COCKPITS`: Augpunkt und Griffpunkte stehen in `cp-<schiff>.json`.

## Gelernt

- Ein Körper hinter gedrehten Anzeigen ragt an deren Außenecke hervor, wenn er nicht weit genug hinten liegt (kleine Rauten vor dem Glas).
- Die Mittelstrebe der Dohle stand genau vor dem Fadenkreuz. Im Cockpit fehlt sie im Blickfeld nach vorn, über Kopf bleibt sie.
- Ohne geschlossene Hülle schien die Sonne durch die Wand. Die kopierte Außenhaut löst das.
- Abrieb an allen Fasen wirkte kalkig. Im Stil 2 leben die Kanten vom Licht, Abrieb ist fast aus.
- Prüfbilder: Der Testaufbau (`T.stub`) zeichnet nicht, die Schattenkarte bleibt dann leer. Für Bilder die Karte von Hand zeichnen (`SCHATTEN_PRUEF` in `cockpitStil2.ts`).
- Das Teilen aller langen Kanten machte aus der Brücke der Kormoran 900.000 Dreiecke. Abhilfe: Außenhaut nicht teilen, Grundplatte als „Rumpf innen“, gröbere Kante.
- JavaScript: `String.replace` deutet `$'` im Ersatztext als „Rest nach dem Treffer“. Ersatztexte mit `$` über `split/join` einsetzen.

## Offen

- Pfeil: kein Cockpit ins gekaufte Modell (Entscheidung des Nutzers 01.12.2026). Er soll später durch ein eigenes Schiff ersetzt werden.
- Schubhebel der Kormoran-Mittelkonsole und die Knüppel des Kopiloten bewegen sich nicht.
- Der Schatten der Steuerknüppel wandert nicht mit (Schattenkarte zeichnet sie in Ruhelage).
