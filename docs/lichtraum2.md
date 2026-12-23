# Lichtraum 2: Material im Spiel, gebacken wird nur das Licht

Probe seit Alpha 1.29 (16.11.2026) am Raum **Spinde** der Bastion. Anlass: Der Nutzer war mit Backzeiten und Aussehen der Lichträume
(docs/lichtraum.md) unzufrieden. Schalter zum Vergleich: `deckTune.scharf` (deck.ts). Vergleichsbild: `docs/bilder/lichtraum2-probe-spinde.jpg`.

## Was am bisherigen Weg falsch war

`lm_raum.py` backt Farbe, Rauheit und Relief je Raum in ein eigenes Bild. Nachgemessen (Fläche der Modelle gegen belegte Bildfläche):

| Raum | Fläche | Schärfe der Farbe |
| --- | --- | --- |
| Leitstand | 1.530 m² | 78 Bildpunkte je Meter |
| Werkstatt, Lager, Krankenstation | rund 1.600 m² | 70 bis 71 |
| Treffpunkt | 2.059 m² | 58 |
| Besprechung, Spinde, kleines Quartier | 742 bis 2.632 m² | 51 bis 54 |

Üblich sind etwa 500. Die Flächen wirken aus der Nähe verwaschen (Lüftungsschlitze, Schrift, Kanten). Das Lichtbild war mit 25 bis 39
Bildpunkten je Meter dagegen feiner als nötig und kostete mit 1536 Abtastungen den Großteil der Backzeit.

## Der neue Weg

Die Materialien des Baukastens sind in Blender reine Rechenmuster (`bk_lib.mk`): fleckige Helligkeit und Rauheit, Schmutz in Bodennähe,
Laufspuren, feines Korn, Kantenabrieb. Das Spiel rechnet sie jetzt selbst, nach der Lage der Fläche und beliebig scharf. Bilder für
Farbe, Rauheit, Relief und Leuchten gibt es nicht mehr.

**Blender** (`asset-src/neu/bastion/lm2_raum.py`, Aufruf über `lm_lauf.py … lm2_bastion.json lm2_raum.py`):

1. Bausteine der Zellen auflösen wie bisher; die Materialien bleiben je Fläche erhalten.
2. Materialtabelle: `bk_lib.mk` legt seine Angaben am Material ab (Eigenschaft `bk`); dazu die Art (lit, glow, screen, stars, glass).
3. Licht ohne Farbe in zwei Formen:
   - große Flächen (ab 0,03 m², bei den Spinden 970 Flächen mit 94 % der Fläche): eine grobe Lichtkarte, 1024 Punkte, 256 Abtastungen;
   - alle Flächen: Licht je Eckpunkt. Das Spiel nimmt es für die Kleinteile, deren Abwicklung bei x = −1 liegt.
4. Im Alphakanal der Eckfarben: Ist die Fläche ein schmaler Streifen (Breite unter 13 mm)? Das sind die Fasen, dort sitzt der Kantenabrieb.
5. Ausgabe: Modell mit Materialnamen `ext_l2_<Material>`, `tex-world/l2_<raum>_lit@1024.png`, `data/lichtraum2_<deck>.json`.

**Spiel** (`src/game/deck.ts`, Abschnitt „Lichtraum 2“):

- Zwei kleine Rauschbilder (256 Punkte, kachelbar, beim Start gerechnet): Flecken, Korn, Gefälle des Korns.
- Je Material ein Shader mit den Angaben aus der Tabelle als feste Zahlen. Das Muster liegt entlang der beiden Achsen, die in der
  Fläche liegen (nach der größten Komponente der Flächenrichtung); eine Abwicklung braucht es dafür nicht.
- Licht: Lichtkarte oder Eckpunkt, dieselbe Kodierung wie bisher. Strahler, Raumspiegelung, Figurenschatten und Speicherfreigabe des
  Lichtraums gelten unverändert (dieselbe Lichtschleife, dieselben Schalter).
- Leuchten sind feste Farben aus der Tabelle, gedeckelt wie bisher.

## Gemessen an den Spinden

| | bisher | Lichtraum 2 |
| --- | --- | --- |
| Backen (nur Cycles) | 126 s | 42 s (Lichtkarte 34 s, Eckpunkte 8 s) |
| Bilder zum Herunterladen | 1,42 MB (fünf Bilder) | 0,12 MB (ein Bild) |
| Grafikspeicher der Bilder (gerechnet) | rund 43 MB | rund 5 MB |
| Schärfe | 54 Bildpunkte je Meter | unbegrenzt (gerechnet statt gebacken) |
| Bildzeit (1280 × 720, Testfenster) | 4,0 bis 4,8 ms | 4,4 bis 4,7 ms |

Der ganze Lauf dauerte 159 s. Davon entfallen 24 s auf den Deckbau und rund 90 s auf das Ende (Materialien zuweisen, Modell ausgeben);
warum die Ausgabe so lange braucht, ist noch nicht untersucht.

## Was anders aussieht

- Der Raum ist im Mittel etwa 20 % dunkler und kontrastreicher. Im alten Bild verschmierte der helle Kantenabrieb über die groben
  Bildpunkte in die Flächen und hellte sie auf.
- Schmutz in Ecken (in Blender über die Umgebungsverdeckung) fehlt; Schmutz in Bodennähe ist da.
- Was beim ersten Blick falsch war: Die Flecken waren wolkig (unser Rauschen streut breiter als das von Blender, jetzt gestaucht), und
  die Abwicklung blieb leer („uv.select_all“ wählt ohne Fenster alle Flächen des Netzes aus; die kleinen Flächen werden jetzt ausgeblendet).

## Offen

- Nur ein Raum. Warnschraffur, Bildschirme mit Zeilenmuster, Noppenblech und Glas sind im neuen Material erst einfach umgesetzt
  (feste Farbe) oder fehlen; die Spinde brauchen sie nicht.
- Gänge und Hangar: dieselbe Technik, noch nicht gebaut.
- Die alten Lichträume und ihre Bilder bleiben, bis die Entscheidung gefallen ist.

## Ganzes Deck der Bastion (Alpha 1.30)

Der Nutzer hat die Probe freigegeben („Ja super. Ganzes Deck“). Deck 3 der Bastion ist jetzt ganz Lichtraum 2: neun Räume und acht
Gangstücke, 105 Zellen. Vergleich: `docs/bilder/lichtraum2-130-deck.jpg`.

**Backen.** `lm2_bastion.json` entsteht aus der Karte: ein Teil je Bereich des Spiels (`zoneOf` in deck.ts: Räume = zusammenhängende
Zellen eines Buchstabens, Gänge = Blöcke von 6 × 5 Zellen). So gilt die Sichtprüfung des Decks unverändert. Lichtkarte 1024, ab zehn
Zellen 1536. Gemessen für das ganze Deck: 30 Minuten, davon 20 Minuten Auflösen der Bausteine und 10,5 Minuten Backen (17 Teile).
Der alte Weg hätte für dasselbe gut zwei Stunden gebraucht (hochgerechnet aus 62 Minuten für die neun Räume).

**Geometrie.** Volle Fasen: 2,4 Mio. Dreiecke, gepackt 62 MB. Eine schlankere Fassung (`OPT['slim']`, Fasen mit einer Stufe, etwa 60 %
der Dreiecke) ist vorbereitet; der Nutzer hat sich für die volle entschieden („Warum sind 62 MB zu groß, nimm diese“).

**Neu im Material:** Warnschraffur und Bildschirmzeilen (`bk_lib.stripes` legt seine Angaben wie `mk` am Material ab; das Spiel rechnet
die Bänder, in der Ferne fließen sie zur Mischfarbe), Noppenblech (Raster von 42 Noppen je Meter als Gefälle), Sternenfenster und Glas
wie im alten Lichtraum.

**Im Spiel.**
- Wo ein Satz der neuen Art da ist, lädt das Deck die alten Sätze nicht mehr. Der alte Satz der Bastion (Treffpunkt, Lager) bleibt nur
  als Rückfall für die Artifact-Fassung; die Bilder und Modelle der sieben Räume aus Alpha 1.28 sind entfernt.
- Raumspiegelung: 256 statt 512 je Seite (6 statt 25 MB je Bereich), sie wird mit den Bildern des Bereichs freigegeben. Aufgenommen
  wird in der Zelle, die der Mitte des Bereichs am nächsten liegt (Gänge knicken ab, ihre Mitte kann in einer Wand liegen).
- Später Umbau: Ist das Deck ohne Lichträume gebaut worden, weil die Daten noch luden, tauscht der Innenraum es aus, sobald sie da
  sind (`deck.stale()`). Im Test: Start mit Bausteinen, Umschalten nach einer Sekunde.

**Gemessen** (RTX 3060 Ti, 1280 × 720, Testfenster; Bausteine → Lichtraum 2):

| Blick | Bildzeit | Dreiecke je Bild |
| --- | --- | --- |
| Gang | 3,3 bis 3,5 → 5,5 ms | 0,66 → 1,46 Mio. |
| Treffpunkt | 2,4 bis 2,5 → 4,9 bis 5,4 ms | 0,76 → 1,66 Mio. |
| Werkstatt | 3,7 → 5,1 bis 5,7 ms | 0,64 → 1,35 Mio. |
| Besprechung | 4,1 bis 4,3 → 5,0 bis 5,1 ms | 0,58 → 1,03 Mio. |

Herunterzuladen: Deckmodell 62 MB und 17 Lichtkarten mit zusammen 3 MB (vorher 48 MB für die neun Räume in der alten Art).

**Geprüft:** Lückensuche über alle 105 Zellen ohne Fund, Begehbarkeit wie vorher, Story-Durchlauf sauber.

**Artifact-Fassung.** Das Deckmodell passt nicht (gebündelt 82 MB, Grenze 256 MiB je Fassung). Dort bleibt die Bastion beim Stand von
Alpha 1.27: Treffpunkt und Lager in der alten Art, sonst Bausteine.

**Offen:** Hangar und Eisenkrone sind noch nicht umgestellt. Schmutz in Ecken fehlt weiter. Das Deckmodell ist eine einzige große
Datei; es in Teile zu zerlegen, würde den ersten Besuch beschleunigen.

## Standbilder beim Andocken und im Deck (Alpha 1.31)

Meldung des Nutzers zu Alpha 1.30 (mit Leistungsbericht, RTX 3060 Ti): „Einige Ruckler, Standbilder, wenn ich durch die Gänge laufe,
langes Standbild, wenn ich im Hangar andocke.“ Die Bildrate war hoch (145 bis 170), einzelne Bilder dauerten aber 155 bis 2186 ms.

**Ursachen**, nachgemessen mit `scripts/rucktest.js`:

1. Jedes der 49 Materialien hatte einen eigenen Shader (seine Angaben standen als feste Zahlen im Quelltext). three übersetzt einen
   Shader erst, wenn sein Material zum ersten Mal ins Bild kommt, und wartet dabei auf den Grafiktreiber: bis zu einer halben Sekunde
   je Shader. Dazu kam jede Fassung zweimal (für das Bild und, ohne Lampen, für die Aufnahme der Raumspiegelung) und ein drittes Mal,
   sobald ein Raum seine Spiegelung bekam (ihr Format steht im Shader).
2. Beim Andocken ändert sich die Lichtlage (die Strahler des Decks kommen dazu): Auch Hangar, Schiff und Figuren brauchen dann neue
   Fassungen ihrer Shader, alle im ersten Bild.
3. Die Raumspiegelung wurde beim ersten Blick in einen Bereich aufgenommen, mit einem jedes Mal neu gebauten Filter.
4. Am Ende der Landung kamen alle Netze und Lichtkarten des Decks auf einmal in den Grafikspeicher (0,6 s).

**Was jetzt anders ist:**

- **Wenige gemeinsame Shader.** Die Angaben der Materialien sind Uniformen. Es gibt drei Shader für beleuchtete Flächen (einfach,
  mit Schraffur, mit Laufspuren/Abrieb/Korn/Noppen), einen für Leuchten, einen für Bildschirme (`l2Materials`,
  `customProgramCacheKey`). Die Rechnung ist dieselbe: Zwölf Vergleichsansichten weichen im Mittel um höchstens 0,4 von 255 ab
  (wo keine Figur durchs Bild läuft).
- **Vorwärmen hinter einer Blende** (`warmScene` in `src/core/engine.ts`, aufgerufen am Ende von `enterInterior` und beim späten
  Umbau des Decks). Ablauf: schwarze Blende, das Spiel steht (`warm.hold`, die Hauptschleife fragt es ab); das Deck nimmt alle
  Raumspiegelungen auf und gibt sie den Materialien (`deck.prime`); dann übersetzt der Treiber alle Shader der Szene nebenläufig
  (`compileFor`, mit gebundenem Zwischenbild, damit die Fassung zum Bild passt); ein Bild ohne Sichtkegelprüfung lädt alle Netze und
  Bilder hoch (`primeFrame`); nach zwei fertigen Bildern geht die Blende auf, und die Landung beginnt. Dauert es länger als eine
  halbe Sekunde, zeigt die Blende ein Wort („Andocken“, „Eintreten“). Notbremse nach 9 s.
- `compileFor` fragt selbst nach, ob die Shader fertig sind. `renderer.compileAsync` wirft, wenn ein Material inzwischen entsorgt
  wurde, und meldet dann nie mehr „fertig“ (im Story-Durchlauf aufgefallen).
- Die Shader-Fassungen für die Aufnahme der Raumspiegelung werden gleich nach dem Laden der Lichträume übersetzt (`lmPrecompile`).
- Ein Filter für alle Raumspiegelungen (`LM_PM`). Lichtraum 2 behält Lichtkarten und Spiegelungen auch nach dem Verlassen (zusammen
  rund 200 MB Grafikspeicher): Das zweite Andocken braucht keine Vorarbeit mehr.

**Gemessen** (Testfenster, RTX 3060 Ti; ein „Bild“ ist ein von Hand gerechnetes Bild mit `gl.finish()`):

| | Alpha 1.30 | Alpha 1.31 |
| --- | --- | --- |
| Andocken, längste Bilder | 4,8 s, 25 s und 15,8 s (Shader zum ersten Mal übersetzt; beim Nutzer bis 2,2 s) | keines über 22 ms |
| Blende beim ersten Andocken | – | 1,1 bis 2,5 s |
| Blende beim erneuten Andocken | – | 0,5 bis 1,1 s |
| Rundgang durch alle 105 Zellen | 16 Bilder über 25 ms, bis 1,3 s | keines über 39 ms |
| zweiter Rundgang | ein Bild mit 1,2 s | keines über 24 ms |
| Shader in der Sitzung | 191 | 93 |

**Geprüft:** Story-Durchlauf (65 Schritte, kein Fehler), Begehbarkeit Bastion und Eisenkrone wie vorher, Heimring, die Stadt auf der Oberfläche (heimstatt_base),
Leitstand der Eisenkrone (alte Art) mit Blende.

**Nicht behoben:** In der ersten Minute nach dem Start, solange im Hintergrund Modelle nachladen, hält die Speicherbereinigung des
Browsers im Testfenster vereinzelt 0,3 bis 2 s an (ein- bis zweimal je Lauf). Das Spiel selbst fordert je Bild praktisch keinen
Speicher an (0,03 MB, gemessen im Stand und im Rundgang); im eingeschwungenen Zustand (neun Runden, 1.900 Bilder) trat keine Pause
mehr auf. Ob das im sichtbaren Fenster des Nutzers auch vorkommt, ist nicht gemessen. Die Netzdaten nach dem Hochladen freizugeben
(190 MB) hat daran nichts geändert und ist wieder ausgebaut.

**Fallen:**

- Testhelfer, die das Zeichnen abschalten (`DT.enter`, `T.stub` im Probelauf), dürfen dabei keine Raumspiegelung aufnehmen lassen:
  Sie bliebe schwarz. Während des Vorwärmens nimmt das Deck deshalb nichts auf, und `DT.enter` schaltet die Mischform so lange aus.
  Nach `DT.enter()` mit `await DT.ready()` auf das Ende des Vorwärmens warten.
- Im versteckten Testfenster läuft `requestAnimationFrame` nicht; das Vorwärmen hat dafür Zeitgeber als Ersatz. Die echte
  Bildschleife (Blende im laufenden Spiel) ist deshalb nur über von Hand gerechnete Bilder geprüft (`warm.strict`).
- `rucktest.js` zählt mit `opt.profil` jede Art von Grafikaufruf mit; der Aufsatz erzeugt selbst Abfall für die Speicherbereinigung.

## Alpha 1.32: Online ließ sich kein Spiel mehr starten

Alpha 1.31 hatte das Deckmodell in Hilfsfäden entpacken lassen (`MeshoptDecoder.useWorkers(2)`). Der Entpacker baut seinen Hilfsfaden aus
dem Quelltext zweier Funktionen und ruft sie darin unter ihrem ursprünglichen Namen auf (`self.onmessage = workerProcess`). Der
Verkleinerer der gebauten Fassung benennt die Funktionen um: Der Faden bricht mit „workerProcess is not defined“ ab und antwortet nie.
Da alle Modelle denselben Entpacker benutzen, hing danach jedes weitere Laden. Online lud nur noch das Menü.

Nicht aufgefallen ist es, weil der Entwicklungsserver nichts verkleinert und die Artifact-Fassung das Deckmodell auslässt (der Aufruf
kam dort nie dran). Der Aufruf ist wieder entfernt; einen messbaren Gewinn hatte er nicht gezeigt.

**Lehre:** Vor dem Veröffentlichen die gebaute Fassung prüfen, wie sie online läuft (`dist`, Vorschau „lf-dist“ auf Port 5180):
neues Spiel über das Menü starten, in den Innenraum laufen, Konsole lesen. Ein Test auf dem Entwicklungsserver und der Blick ins
Menü der Artifact-Fassung reichen nicht.

## Hangar der Bastion (Alpha 1.33)

Seit dem 27.11.2026 gibt es eine zweite Runde mit mehr Detail und dichterer Lichtkarte (`verdeckt`, `teilen`, `schmal`, `fern`, Standflächen
aus dem Backlauf): `docs/hangar.md`. Die Zahlen in diesem Abschnitt gelten für die erste Runde.

Seit dem 23.12.2026 ist der Hangar in einer dritten Runde neu gebaut, mit eigenem Shader (`src/game/hangar3.ts`), siehe `docs/hangar.md`.
Dieser Abschnitt beschreibt den Stand davor.

Der Nutzer hat die Umstellung freigegeben („Check mach das“). Der Hangar der Bastion ist jetzt auch Lichtraum 2. Vergleichsbild:
`docs/bilder/lichtraum2-133-hangar.jpg` (links Alpha 1.32, rechts Alpha 1.33).

**Backen.** `asset-src/neu/bastion/lm2_hangar_lauf.py` baut den Hangar in der Fassung fürs Spiel (`SPIEL = True`, `bk_hangar.py`,
`bk_halle.py`) frisch in `Lichtraum2Hangar.blend` und ruft `lm2_raum.py` mit `lm2_hangar.json` auf. Neu in `lm2_raum.py`:

- `OPT['split'] = 'hangar'`: Teile nach Lage statt nach Deckzellen, wie die Bereiche im Spiel. `hangar_h<i><j>`: Halle in 3 × 3 Feldern,
  Lichtkarte 2048. `hangar_k<i><j>`: Wandfüllungen und Kleinteile des Gang-Baukastens in denselben Feldern, Lichtkarte 1024 (das Spiel
  blendet sie ab 85 m aus). `hangar_dach`: Dach, 1024. Freie Objekte (Schriften an Wand und Boden) werden mit aufgelöst.
- `big` je Teil (Mindestfläche für die Lichtkarte, Halle 0,25 m²), `hide` und `hide_colls` (Dunstkasten, Sammlung „Draussen“).
- Gegen „Glühwürmchen“: `clamp_direct` 1,5 und `clamp_indirect` 0,5 (Begrenzung der Abtastwerte in Cycles), `deflicker` (Bildpunkte der
  Lichtkarte über dem 2,5-Fachen des Medians ihrer Nachbarn begrenzen), Ausreißer je Fläche im Eckpunkt-Licht (über dem Dreifachen der
  übrigen Ecken), `vsmooth` 0,35 (Eckpunkt-Licht je Würfel von 35 cm und Flächenrichtung gemittelt), 128 Abtastungen je Ecke.

Gemessen: 3,9 Mio. Dreiecke (das Deck hat 2,4 Mio.), Lauf 15 Minuten (Auflösen 4, Abwickeln 2, Backen 9). Gepackt 53 MB, dazu
16 Lichtkarten. Die Lichtkarten der Halle haben nur 7 bis 14 Bildpunkte je Meter (die Halle hat je Feld 24.000 bis 38.000 m² Fläche);
das Licht im Hangar ist weich, das reicht.

**Was beim ersten Blick falsch war.** Erster Lauf ohne Gegenmittel: Die Wände waren voller weißer Glitzerpunkte, aus der Ferne
flimmernd. Ursache (mit einer Diagnoseansicht im Shader gefunden, `deckTune.dbg.value`: 1 nur Licht, 2 nur Farbe, 3 nur Spiegelung):
Zufallstreffer der hundert starken Hallenleuchten beim Backen, je Ecke bei nur 48 Abtastungen und je Bildpunkt der Lichtkarte, bei
9 Bildpunkten je Meter durch das Weichzeichnen zu 40 cm großen Quadraten aufgeblasen. Im Deck fiel das nicht auf (schwächere, nähere
Lampen, vierfache Dichte). Ein Zwischenversuch, Kleinteile im Spiel mit der Entfernung abzudunkeln, machte die Schriften unlesbar und
ist wieder ausgebaut; die Ursache ist beim Backen behoben. Die bräunliche Färbung des Bodens am Tor war die Spiegelung der orangen
Leuchtstreifen: Im Hangar ist die Raumspiegelung halb so stark wie im Deck.

**Flimmern am Hangarboden (1.12.2026).** Vom Stellplatz aus lag vor dem Hangartor, ab rund 50 m, ein Band aus einzelnen hellen und dunklen
Bildpunkten am Boden, das sich bei jedem Schritt änderte (`docs/neuling-lauf.md` Nr. 24). Zwei Ursachen, beide im Material der
beleuchteten Flächen (`l2Materials`):

- **Kleinteile mit Licht je Eckpunkt.** Die Fassungen der Bodenfeuer und andere Kleinteile am Tor tragen das Licht ihrer Lampe: über 16,
  der Boden daneben 2 bis 4. In der Ferne sind sie kleiner als ein Bildpunkt und blitzten weiß auf. Jetzt ist ihr Licht gedeckelt
  (höchstens 4), abhängig davon, wie viel Fläche ein Bildpunkt deckt (ab 25 cm, voll ab 1,2 m) und von der Entfernung (ab 22 m, voll ab
  42 m). Das ist kein Abdunkeln wie beim früheren Zwischenversuch: Was nicht heller als 4 ist, bleibt, wie es war. Die Schilder an den
  Wänden (A7, B9, TOR 1) sind im Vergleichsbild unverändert lesbar; mehr Schriften habe ich nicht verglichen.
- **Lage in der Lichtkarte am Rand der Fläche.** Mit Kantenglättung rechnet die Grafikkarte einen Bildpunkt auch, wenn nur ein Teil von
  ihm im Dreieck liegt, und nimmt die Lage in der Mitte des Bildpunkts, also außerhalb. Bei flachem Blick lag sie um Meter neben der
  Abwicklungsinsel und holte fremdes Licht. `vL2Uv` ist jetzt `centroid`.

Gefunden mit den Prüfansichten (`deckTune.dbg.value` 1 bis 3) und zwei zusätzlichen, die wieder ausgebaut sind (welche Flächen ihr Licht
je Eckpunkt bekommen; Stärke des Lichts in Stufen). Ausgeschlossen hatte ich vorher: Tiefenfehler, Verkleinerungsstufen und stärkere
Filterung der Lichtkarte (beides ohne Wirkung), Fernabblendung der Leuchten, Spiegelung. Gemessen im Testfenster (1024 × 768, fünf
Bilder mit je 6 cm Schritt, Band am Horizont): Bildpunkte, die sich von Bild zu Bild um mehr als 45 Helligkeitsstufen ändern, vorher
rund 4.500 bis 5.200, nachher rund 2.600; der Rest sind Kanten, die sich mit dem Schritt verschieben, und die türkisen Bodenfeuer.

| vorher | nachher |
|---|---|
| ![vorher](bilder/hangar-flimmern-vorher.jpg) | ![nachher](bilder/hangar-flimmern-nachher.jpg) |

**Im Spiel** (`deck.ts`, Abschnitt „Hangar der Bastion als Lichtraum 2“): `loadHangar2` lädt den Satz im Hintergrund, erst nachdem die
Lichträume des Decks geladen sind (beide Modelle zugleich entpackt trieben den Arbeitsspeicher auf 3,1 GB, jetzt 1,8 GB). Bis dahin
steht der alte Hangar; ist man schon drin, tauscht der Innenraum ihn hinter der Blende aus (`HangarBuild.stale`, „Hangar wird geladen“).
Standflächen kommen weiter aus den Daten des alten Hangars (`instBlocks`). Eine Raumspiegelung aus der Hallenmitte in 6 m Höhe mit 260 m
Sichtweite (`prime`, beim Betreten hinter der Blende). Nach dem Hochladen gibt das Spiel die Netzdaten von Deck und Hangar frei
(Arbeitsspeicher im Betrieb rund 700 MB statt 1,3 GB). Neu im Material: Kantenabrieb wird zwischen 12 und 40 m ausgeblendet.

**Gemessen** (RTX 3060 Ti, 1280 × 720, Testfenster; alter Hangar → neuer):

| Blick | Bildzeit | Dreiecke je Bild |
| --- | --- | --- |
| Ankunft, Rückwand | 3,8 → 6,5 ms | 0,89 → 2,32 Mio. |
| vom Tor in die Halle | 3,8 → 6,5 ms | 0,79 → 2,39 Mio. |
| Stellplatz | 4,0 → 5,2 ms | 0,55 → 1,52 Mio. |
| quer durch die Halle | 4,3 → 4,5 ms | 0,42 → 0,87 Mio. |

Die Grafikkarte ist hier von der Menge der Dreiecke begrenzt, nicht von der Auflösung (mit einem Viertel der Bildpunkte gleiche Zeit).
Andocken ohne Standbild (längstes Bild 21 ms, Blende 2 bis 2,3 s), Story-Durchlauf und Begehbarkeit wie vorher.

**Offen:** Der Hangar ist dunkler als vorher, vor allem der Boden zum Tor hin (die Farben aus Blender sind dunkel, und die alte Fassung
hellte den Boden durch grobe Eckpunkt-Verläufe auf). Eine schlankere Fassung (`OPT['slim']`, 2,3 statt 3,9 Mio. Dreiecke) ist
vorbereitet, falls schwächere Rechner zu langsam sind. Die seltenen Pausen der Speicherbereinigung (Alpha 1.31) treten weiter ein- bis
zweimal je Lauf auf. Die Artifact-Fassung behält den alten Hangar (`SKIP_SETS`).
