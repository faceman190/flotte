# Kasino: das Schiff „Feierabend“

Stand: 30.12.2026. Wunsch des Nutzers: „ein Casino-Schiff oder Planeten, was besser passt, zu erstellen. Wie das funktionieren soll auf diesem
Casino-Planeten, welche Spiele man spielt, Automaten, wie man das umsetzt.“ Baut auf `docs/konzept-feierabend.md` auf (Punkte C1 und C2).

Gebaut ist die erste spielbare Fassung auf dem Zweig `kasino-feierabend`: das Schiff zum Andocken, ein begehbares Deck, der Automat, Siebzehn und
Vier, die Markenkasse und der Preisschalter mit sieben Schaustücken. Seit dem 30.12.2026 kommen der Roulettetisch und der Tisch A3 mit dem Spiel
„1024“ dazu. Poker und alles Weitere stehen unter „Reihenfolge“.

**Die Regeln für Marken hat der Nutzer am 24.12.2026 bestätigt** („Ja, Regeln passen, bring das Kasino auf test“). **Am 30.12.2026 hat er sie geändert:** kein Tageslimit mehr, höhere Einsätze,
keine Spielhinweise in den Fenstern („Diese gelben Hinweise bei der Kasse, an den Tischen, am Automat. Entferne die alle.“).

## Schiff oder Planet?

Entscheidung: **ein Schiff.** Die „Feierabend“ ist ein ausgemusterter Fahrgastkreuzer, 212 m lang, mit sechs gläsernen Decks und drei Türmen obenauf. Er liegt in Heimstatt, dem sicheren
Startsektor, rund 12 km von der Bastion.

| | Schiff | Stadt auf einem Planeten |
| --- | --- | --- |
| Hinkommen | anfliegen, andocken, aussteigen; schon in der ersten Stunde möglich | Sprung, Anflug, Landung; für Neulinge ein langer Weg |
| Technik | gleicher Weg wie beim Pumpwerk: Station, Hangar, Deck, gebackenes Licht, Speichern der Position, Mitspieler sehen | eigenes Außenmodell (die Talstadt hat 300.000 bis 628.000 Dreiecke), Gelände, Schatten, Tor zum Hangar (`docs/staedte.md`) |
| Fernwirkung | erleuchtetes Schiff vor dem Nebel, auf 2,5 km gut zu erkennen | aus dem All nur ein Lichtfleck |
| Geschichte | 6.000 Menschen wollen nach der Schicht irgendwo hin; ein altes Fahrgastschiff passt dazu | eine ganze Vergnügungsstadt passt nicht zu den letzten 6.000 |
| Wachsen | weitere Decks sind je ein eigener Raum (Kino, Bühne, Tanz) | jede Erweiterung verändert die Stadt außen und innen |

Ein Planet lohnt sich, wenn später ein großer Ort mit Rennstrecke, Straßen und Häusern entstehen soll. Das Kasino braucht das nicht.

## Stimmung

Dritte Fassung (27.12.2026) auf Wunsch des Nutzers: „normale, moderne Casino-Vibes, ’n bisschen Cyberpunk, aber nicht zu bunt“, dazu „wesentlich
mehr Details“ an Automaten, Tischen, Wänden, Böden und Einrichtung. Die erste Fassung (Holz und Messing) war ihm zu altmodisch, die zweite (Neon in
vielen Farben) zu bunt und zu einfach gebaut.

- **Werkstoffe führen, nicht das Licht.** Schwarzer und heller Marmor, Nussbaum, Champagner-Metall, Onyx, Leder, Samt, gemusterter Teppich. Weinrot ist
  die Hausfarbe, das Licht ist warm.
- **Cyberpunk nur als dünne Linie:** schmale Lichtleisten in Rosé und Eisblau in der Passage, ruhige Leuchtwände, Petrol an der Bar. Je Raum höchstens
  eine kühle Farbe.
- **Jeder Raum hat ein eigenes Gesicht:** Passage mit Marmorboden, Holzfeldern und Schaukästen; Kasse hell mit Onyxtresen, Tresortür und Ringleuchtern;
  Preisschalter mit Parkett und Stoffwänden; Spieldeck in Weinrot mit Kronleuchtern, Glocke in der Mitte, Klangbühne mit Flügel; Bar mit Onyxtresen,
  beleuchtetem Regal, Aquarien und Fensterfront.
- **Details, die man aus der Nähe sieht:** Automaten mit Gehäuse, Bedienpult, Tasten, Münzschacht und Schirmrahmen; Tische mit Polsterrand,
  Markenschale, Kartenschuh und bedrucktem Filz; Türen mit Bullaugen, Griffen und Trittblech.
- **Bewegung bleibt ruhig:** Walzen auf den Schirmen, langsame Leuchtwände. Wer im Betriebssystem „weniger Bewegung“ eingestellt hat, bekommt ruhiges Licht.
- **Was trotzdem gilt:** Die Schirme im Raum ziehen ihre Felder so zufällig wie das echte Spiel und zeigen keine erfundenen Gewinne. Ein zurückgezahlter
  Einsatz wird nicht gefeiert. An der Bar gibt es neben Säften und Wasser vier erfundene starke Drinks (Abschnitt „Bar“). Namen, Schilder und Zeichen sind eigene Entwürfe.

## Rundgang

Raster 6 m, ein Buchstabe ist ein Feld. Norden ist oben, der Hangar liegt im Westen.

```
.KKK.VVV....      K  Markenkasse, dazu Auskunft und Service
.KkK.VvV....      V  Preisschalter mit vier Vitrinen
HGGGGGGGG...      H  Tor zum Hangar     G  Passage
SSSsSSsSGBBB      S  Spieldeck, 48 × 18 m: Automaten, 3 Kartentische, Roulette, Tisch A3, Glocke, Klangbühne
SSSSSSSsGbBB      B  Bar mit Galaxiekarte und Panoramafenster
SSSSSSSSGBBB      kleine Buchstaben: Türen
```

So läuft ein Besuch ab:

1. „Feierabend“ auf der Sektorkarte wählen, hinfliegen, andocken, aus dem Schiff steigen.
2. Durch das Tor in die Passage. Links die Markenkasse, daneben der Preisschalter, rechts das Spieldeck, am Ende die Bar.
3. An der Kasse Credits gegen Marken tauschen, mit E an einen Automaten gehen, sich an einen Kartentisch setzen oder an Roulette und Tisch A3 stellen.
4. Übrige Marken an der Kasse zurückgeben oder am Preisschalter gegen ein Schaustück tauschen. Kleidung liegt im Rucksack, Lacke trägt man an jedem Hangar-Terminal auf, Quartierstücke
   stehen im eigenen Quartier auf der Bastion.

Die Feierabend hat keinen Markt, keine Werft und keine Aufträge. Hangar, Service und Auskunft gibt es wie überall.

### Platz zum Laufen (seit 29.12.2026)

Der Nutzer blieb an Hockern und unsichtbaren Kästen hängen und fand die Gänge zwischen Tischen und Automaten zu eng. Seitdem gilt:

- Zwischen Tischen, Automaten und Bühne sind mindestens 2,4 m frei. Lose Hocker, Säulen und Trennwände stehen nicht mehr mitten im Raum.
- Jedes Möbel sperrt nach seinem wirklichen Umriss (`umrisse` in `deck_feierabend.json`, gerechnet von `standflaechen()` in `fe_deck.py`), nicht mehr mit einem Kasten.
  Die Umrisse sind konvex: Nischen zwischen Hocker und Tisch wären Fallen. Bei Stühlen zählt nur der Fuß.
- Die Figur ist an diesen Umrissen 26 cm statt 45 cm breit (halbe Breite, `koerper`) und gleitet an Rundungen und Ecken vorbei (`gleiten()` in `interior.ts`).
  Nur frontal vor einer geraden Fläche bleibt sie stehen. Andere Decks sind unverändert.
- Die Außenkamera sieht über Stühle und Tische hinweg, statt an ihnen nach vorn zu springen.

Prüfen: `KT.lauftest()` in `scripts/kasinotest.js` läuft kreuz und quer durch Spieldeck, Bar und Kasse und zählt, wo die Figur hängenbleibt.

Am 30.12.2026 ist das Spieldeck um zwei Felder nach Westen gewachsen. Dort stehen Roulettetisch und Tisch A3, die Automaten der Westwand sind mitgerückt.
Die Regel mit 2,4 m gilt auch dort.

## Marken

| Regel | Wert | Warum |
| --- | --- | --- |
| Echtes Geld | nirgends | Grundregel, gilt auch für später |
| Kurs | 1 Marke = 5 Credits | kleine Zahlen am Tisch |
| Zurück in Credits | an der Kasse, 1 Marke = 5 Credits, ohne Abzug (seit 30.12.2026) | Entscheidung des Nutzers. Weil das Haus im Mittel gewinnt, ist das Kasino auf Dauer keine Geldquelle; ein glücklicher Abend bringt aber Credits. Übungsmarken lassen sich nicht zurückgeben |
| Tageslimit | keins (bis 30.12.2026: 200 Marken), je Kauf 10 bis 5.000 Marken | Entscheidung des Nutzers |
| Geschenkte Marken, Tagesbonus | keine | kein Druck, jeden Tag zu kommen |
| Automatisches Weiterspielen | keins, mindestens 2,2 Sekunden je Zug | jeder Zug ist eine eigene Entscheidung |
| Chancen | Gewinntafel am Automaten, Leiter am Tisch A3, eigene Bilanz an der Kasse; Rechnung hier | keine Erklärtexte in den Fenstern |
| „Einsatz zurück“ | wird so genannt und nicht als Gewinn gefeiert | ein Nullspiel ist kein Gewinn |
| Schaustücke | reine Zierde, ohne Vorteil im Spiel, jedes auch ohne Glück zu haben | wer nicht spielen will, kauft Marken und tauscht |

### Preisschalter

| Schaustück | Marken | Credits | Wo es landet |
| --- | --- | --- | --- |
| Erste Marke (im Glas, mit Leuchtring) | 60 | 300 | Regal im Quartier |
| Gerahmtes Blatt | 180 | 900 | Wand im Quartier |
| Bordoverall „Feierabend“ | 260 | 1.300 | Kleidung, ohne Schutz |
| Schichtglocke | 420 | 2.100 | Regal im Quartier |
| Geberweste | 480 | 2.400 | Kleidung, ohne Schutz |
| Lack „Salonrot“ | 800 | 4.000 | alle Schiffe außer der Krake |
| Lack „Nachtschicht“ | 1.200 | 6.000 | alle Schiffe außer der Krake |

Jedes Stück gibt es je Pilot einmal. Verlorene Kleidung gibt der Preisschalter kostenlos noch einmal aus. Kleidung vom Kasino kommt weder in Läden
noch in Beute vor und lässt sich nicht verkaufen.

## Spiele und Chancen

Alle Zahlen stammen aus `server/kasinoRegeln.mjs`. Dieselbe Datei rechnet am Server und beschriftet die Tafeln, sie können also nicht auseinanderlaufen.
Nachrechnen: `node scripts/kasino-quoten.mjs [Automatenzüge] [Kartenrunden]`.

### Automat „Schichtglocke“ (gebaut)

Drei gleiche Walzen mit je 20 Feldern, eine Linie. Der Server zieht drei Felder, jedes gleich wahrscheinlich. Einsatz 1, 5, 10, 50 oder 100 Marken.

| Auf der Linie | Felder je Walze | Auszahlung | Chance |
| --- | --- | --- | --- |
| 3 × Schichtglocke | 1 | 300 × | 1 zu 8.000 |
| 3 × Kristall | 2 | 80 × | 1 zu 1.000 |
| 3 × Zahnrad | 3 | 30 × | 1 zu 296 |
| 3 × Erz | 4 | 15 × | 1 zu 125 |
| 3 × Becher | 5 | 8 × | 1 zu 64 |
| 3 × Schraube | 5 | 5 × | 1 zu 64 |
| genau 2 × Schraube | | 2 × | 1 zu 7 |
| genau 2 × Becher | | Einsatz zurück | 1 zu 7 |

- **Rückgabe exakt 96,375 %**, ausgezählt über alle 8.000 Stellungen. Das Haus behält 3,625 %.
- 18,44 % der Züge gewinnen, 14,06 % geben den Einsatz zurück, 67,5 % verlieren.
- Gespielt mit dem Zufall des Servers: 100 Mio. Züge, 96,456 % ± 0,049 %.
- Kein Zähler, kein „gleich ist es so weit“: Jeder Zug ist neu, und das steht auch da.

### Siebzehn und Vier (gebaut)

Sechs Kartenspiele, vor jeder Runde frisch gemischt; Mitzählen bringt also nichts. Bis zu vier Piloten, jeder nur gegen den Geber. Einsatz ist, was im Kreis
liegt: jeder ganze Betrag von 2 bis 1.000 Marken. Bei ungeraden Beträgen rundet 3 zu 2 auf ganze Marken ab.

- Bilder zählen 10, das Ass 11 oder 1. Über 21 ist verloren, auch wenn sich der Geber danach überkauft.
- Der Geber zieht bis 16 und steht ab 17, auch wenn ein Ass dabei ist. Er sieht sofort nach, ob er Ass und Zehner hat.
- Gewinn 1 zu 1, Ass und Zehner mit den ersten zwei Karten 3 zu 2, Gleichstand gibt den Einsatz zurück.
- Verdoppeln mit den ersten zwei Karten: genau eine Karte dazu. Kein Teilen und keine Versicherung; das hält den Tisch einfach.

| Spielweise | Hausvorteil | Grundlage |
| --- | --- | --- |
| bestes Spiel | rund 0,99 % | 20 Mio. Runden: 0,988 % ± 0,025 %; eine zweite Probe mit 8 Mio.: 0,936 % ± 0,039 % |
| einfache Faustregel (ab 17 stehen, ab 12 gegen 2 bis 6) | rund 1,2 % | 8 Mio. Runden: 1,196 % ± 0,038 % |
| wie der Geber (bis 16 ziehen) | rund 5,6 % | Vergleich |
| nie überkaufen (ab 12 halten) | rund 8,0 % | Vergleich |

Der Hausvorteil ist auf den ersten Einsatz bezogen. „±“ ist ein Standardfehler.

**„Die Bank gewinnt sehr oft“ (Rückmeldung vom 30.12.2026), nachgerechnet mit 1 Mio. Runden und dem Zufall des Servers:** Bei klugem Spiel gewinnt die Bank
48,1 % der Runden, der Spieler 43,3 %, 8,6 % enden gleich. Die Bank hat in 10,9 % der Runden 21, also etwa jede neunte Runde, davon 4,8 % mit den ersten zwei
Karten. Sie überkauft sich in 23,3 %. Alle 13 Kartenwerte fallen gleich oft. Kein Fehler gefunden, an den Regeln ist nichts geändert.

### Roulette (gebaut 30.12.2026)

Ein Kessel für alle: Tisch `r1`, Croupier Enzo, bis zu acht Piloten legen gleichzeitig. Jeder hat eine eigene Farbe, alle sehen dieselben Marken auf dem Filz.

- Eine Null, Felder 0 bis 36. Wetten: Zahl (35 zu 1), zwei Nachbarn (17 zu 1), vier um eine Ecke (8 zu 1), Dutzend und Reihe (2 zu 1), Rot, Schwarz, Gerade,
  Ungerade, 1–18, 19–36 (1 zu 1). Der Hausvorteil ist überall 1/37 = **2,70 %**.
- Marken zu 1, 5, 10, 50, 100 und 500, beliebig viele je Feld.
- Ablauf: 40 s setzen, 11 s rollt die Kugel, 7 s Ergebnis, also rund eine Kugel je Minute. Haben alle am Tisch „Kugel rollen“ gedrückt, geht es sofort los.
  Allein muss man also nie warten.
- Die Zahl zieht der Server beim Anlaufen der Kugel. Kessel, Kugel, Marken, Dolly und die Anzeige über dem Tisch laufen in der 3D-Welt nach der Uhr des
  Servers, auch für alle, die nur vorbeigehen.
- Wer aufsteht, dessen Marken bleiben liegen und werden abgerechnet.

### 1024 am Tisch A3 (gebaut 30.12.2026)

Für die Klasse 1024 des Nutzers, die gern auf einem A3-Blatt gespielt hat. Zwei Dinge treffen sich: 1024 ist 2 hoch 10, und ein A3-Blatt, zehnmal halbiert,
ergibt genau 1024 Teile (A3 → A13). So ist das Blatt auf dem Tisch gezeichnet: Jede Halbierung ist ein Feld der Leiter.

- Eine Münze mit A auf der einen und 3 auf der anderen Seite. Wer richtig liegt, verdoppelt und rückt ein Feld weiter, von 2 bis 1024. Nach jedem Treffer
  darf man aussteigen und mitnehmen. Falsch getippt: Einsatz weg.
- Bis zu acht spielen gleichzeitig, jeder auf seiner eigenen Leiter, aber alle mit derselben Münze. Sie fliegt, wenn alle gewählt haben, spätestens 12 s nach
  der ersten Wahl. Wer nicht wählt, riskiert nichts.
- Einsatz 1, 5, 10, 50 oder 100. Zehn Treffer in Folge zahlen das 1024-Fache, Chance 1 zu 1024. **Das Spiel ist genau fair**, das Haus behält nichts.
- Wer mit mindestens fünf Treffern aussteigt, steht mit Namen auf dem Blatt (die besten acht, bleibt gespeichert, Eintrag `#a3`).

### Poker (später)

Poker spielen Menschen gegeneinander. Mit Marken könnte man sich absprechen und Marken verschieben, und allein ist es kein Spiel. Vorschlag: ein Tisch
mit eigenen Tischpunkten, die nur für den Abend gelten, und einer Bestenliste. Erst sinnvoll, wenn abends regelmäßig mehrere Piloten da sind.

## Allein, zu mehreren, ohne Verbindung

- **Allein:** Alles geht allein. Sitzt niemand sonst am Tisch, beginnt die Runde sofort nach dem Einsatz.
- **Zu mehreren:** Bis zu vier an einem Tisch sehen dieselben Karten. Nach dem ersten Einsatz wartet der Tisch 12 Sekunden auf die anderen, je Zug hat
  man 25 Sekunden, danach wird gehalten. Wer aufsteht oder die Verbindung verliert, dessen Blatt wird zu Ende gespielt und gutgeschrieben.
- **Roulette und 1024:** Alle am Tisch spielen gleichzeitig mit derselben Kugel und derselben Münze (Zeiten siehe oben).
- **Ohne Pilotenkonto oder ohne Verbindung: Übungsspiel.** 200 Übungsmarken, beliebig oft aufgefüllt, ohne Wert und nicht gespeichert. Regeln und
  Chancen sind dieselben. Gäste sitzen mit am Tisch und sind als „Übung“ gekennzeichnet. Kasse und Preisschalter bleiben zu.

Warum so: Ein Markenstand auf dem eigenen Rechner ließe sich in einer Minute ändern, dann wäre kein Schaustück etwas wert. Ein Konto ist kostenlos.
Wer keins will, kann trotzdem alles spielen und verpasst nur Zierde.

## Was der Server macht

`server/kasino.mjs` entscheidet alles: Zufall (`crypto.randomInt`), Karten, Einsätze, Auszahlung, Markenstand, Schaustücke. Die großen Tische stehen in `server/kasinoTische.mjs`. Der Browser
schickt Wünsche und zeigt an. Die verdeckte Karte des Gebers wird erst verschickt, wenn sie aufgedeckt wird.

- Je Konto ein eigener Eintrag im Speicher (`kasino#<Konto>`): `m` Marken, `cr` alle je fälligen Credits, `offen`
  Einsatz auf dem Tisch, `st` Schaustücke, `z` Bilanz. Getrennt vom Spielstand, damit dessen Speichern ihn nie überschreibt.
- Startet der Server mitten in einer Runde neu, kommt der offene Einsatz zurück.
- Gespielt wird nur, wenn der Pilot an der Feierabend angedockt ist (Ort aus der Standmeldung des Spiels).

**Schwachstelle, die bleibt:** Credits liegen wie überall im Spiel beim Spieler. Der Server zählt mit, was er für Marken verlangt hat, und das Spiel
zieht die Differenz beim nächsten Kontakt ab. Wer seinen Spielstand fälscht, bekommt Marken umsonst, seit dem Wegfall des Limits beliebig viele. Zu holen gibt
es dafür nur Zierde, Marken werden nie wieder Credits. Ganz dicht wird das erst, wenn der Server auch die Credits führt (Roadmap, „Server rechnet mit“).

### Netznachrichten

Alle haben `t: 'ka'`.

| Richtung | `a` | Inhalt |
| --- | --- | --- |
| zum Server | `stand` | Konto anfragen |
| | `kauf` | `n` Marken |
| | `frisch` | Übungsmarken auffüllen |
| | `auto` | `e` Einsatz |
| | `sitz`, `auf` | `id` t1 bis t3, r1, a3; aufstehen |
| | `schau` | `an`: auf dem Spieldeck, will Kessel und Münze sehen |
| | `rsetz` | `f` Feld, `n` Marke |
| | `rzurueck`, `rweg`, `rnoch`, `rfertig` | letzte Marke nehmen, abräumen, wie zuletzt, Kugel rollen |
| | `a3setz`, `a3wahl`, `a3raus` | `e` Einsatz; `s` A oder 3; mitnehmen |
| | `setz` | `e` Einsatz am Tisch |
| | `karte`, `halt`, `doppelt` | Zug |
| | `preis` | `id` Schaustück |
| zum Spiel | `stand` | `m`, `cr`, `uebung`, `st`, `z`, dazu `gekauft` oder `neu` |
| | `auto` | `felder`, `wert`, `e`, `zahl`, `m` |
| | `tisch` | ganzer Tisch: `phase`, `runde`, `rest`, `dran`, `geber`, `plaetze` |
| | `roul` | `phase`, `runde`, `rest`, `zahl`, `verlauf`, `plaetze` mit `f` (Feld → Marken) |
| | `a3` | `phase`, `runde`, `rest`, `seite`, `blatt`, `plaetze` mit `stufe`, `wahl`, `art`, `zahl` |
| | `nein` | `warum`: Satz für den Spieler |

## Personal, Bewegungen und Sprüche

Sieben Leute arbeiten an Bord: Ruben (Markenkasse), Lorenz (Preisschalter), Falk, Jaro und Marek (Tische 1 bis 3), Enzo (Roulette), Bosse (Bar). Alle tragen Hauskleidung
aus Blender (`asset-src/neu/kasinokleidung`, Teile `haus_geber`, `haus_kasse`, `haus_bar`, dazu Lack- und Cognacschuhe).

- **Bewegungen** sind gerechnet, nicht aufgenommen: `haltung.ts` legt Arme, Hände, Kopf und Gesicht über den ruhigen Stand, `kasinoAkte.ts` beschreibt jede
  Handlung mit wenigen Schlüsselbildern (mischen, geben, Fächer, aufdecken, auszahlen, Marke über die Finger; polieren, mixen, einschenken; tippen, zählen;
  Schaustück prüfen und überreichen; Gebärden beim Reden). `kasinoDinge.ts` hält Karten, Marken, Glas, Shaker und Tuch in der Hand.
- **Auslöser** stehen in `kasinoLeben.ts`: Begrüßung (neu oder schon einmal da), Warten, Kauf, jede Lage am Tisch, Gewinn und Pech, Bestellung,
  Schaustück, Abschied, Gespräche unter dem Personal, Zurufe von Gästen, große Glocke, Durchsagen. Es redet immer nur einer, dazwischen ist Ruhe.
- **Texte** stehen in `src/data/kasinoSprueche.ts` (439 Sätze), die Sprecherliste in `docs/voice/kasino.md` schreibt `scripts/kasino-stimmen.mjs`. Aufnahmen
  liegen in `asset-src/voice/kasino/<Kennung>.mp3` (390, ElevenLabs, siehe `docs/sound/erzeugt.md`). Ohne Aufnahme steht der Satz still in der Sprechblase; das gilt für alle Sätze von Enzo und die neuen von Bosse.
  Kein Satz drängt zum Weiterspielen.
- **Stimmen ins Spiel bringen:** `node scripts/pack-feierabend.mjs stimmen`. Nicht `npm run assets` in diesem Worktree: Das baut `public/assets` ganz neu, und die
  rohen Decks `Lichtraum2HuetteEk` und `Lichtraum2Pumpwerk` (nicht im Repository) fehlen hier, sie fielen aus der Paketliste.
- **Blick durchs Terminal:** Kartentisch, Kasse und Preisschalter haben ein Fenster (`.kaF`). `kasinoBlick.ts` fährt die Kamera vor die Person, damit man sie
  beim Spielen arbeiten sieht; was sie sagt, steht daneben (`#kaRede`).
- **An der Bar** kann man mit E bestellen, siehe „Bar“.

## Spielen am Tisch (seit 30.12.2026)

Kartentische, Roulette und Tisch A3 haben kein Fenster mehr: Man sitzt oder steht am Tisch, schaut sich frei um und spielt mit den eigenen Händen.
Zu sehen sind nur kleine Zahlen am Tisch und eine Tastenzeile unten. Mit E oder Esc geht man weg.

| Tisch | Klick | Rechtsklick | Tasten |
| --- | --- | --- | --- |
| Siebzehn und Vier | auf den eigenen Stapel: Marke in den Kreis; am Zug: Karte | Marke zurück; am Zug: Halten | Leertaste Karten, V Verdoppeln, R letzter Einsatz |
| Roulette | auf den Stapel: Wert wählen (auch Mausrad); aufs Feld, eine Linie oder Ecke: setzen | Marke zurück | Leertaste Kugel rollen, R wie zuletzt, X abräumen |
| 1024 | auf den Stapel: Einsatz; auf A oder 3: wählen | Einsatz zurück, nach einem Treffer mitnehmen | R noch einmal |

- **Ablauf in der Welt:** Die eigene Hand legt die Marke, der Geber wirft echte Karten, deckt auf, schiebt Gewinne herüber und räumt ab. Die Rechnung bleibt beim
  Server; das Bild läuft hinterher und holt vor der nächsten Runde auf.
- **Marken** (`kasinoModelle.ts`): 1, 5, 10, 50, 100, 500, jeder Wert mit eigener Farbe, Prägung und Metallring.
- Die alten Fenster (`kasinoUi.ts`, `kasinoGross.ts`) bleiben als Rückfall, falls die Modelle nicht laden.

## Bar (seit 30.12.2026)

E öffnet die Getränkekarte, 1 bis 9 bestellt. Bosse mixt oder schenkt ein und stellt das Glas hin, E nimmt es in die Hand. Jeder Klick ist ein Schluck, fünf
leeren das Glas; X oder E stellt es ab. Kostet nichts.

| Drink | Wirkung je Glas |
| --- | --- |
| Sonnenwende, Roter Zwerg, Grünphase, Goldregen | keine |
| Wasser | −0,6 |
| Grubenmalz, Kaltstart, Schichtende, Kernschmelze | 0,6 · 0,8 · 1,0 · 1,5 |

- **Wirkung** (`rausch.ts`): Ein Pegel von 0 bis 4,2. Zuerst wärmere Farben, dann schwankt der Blick, der Rand wird weich, zuletzt sieht man doppelt und läuft
  Schlangenlinien. Er sinkt um 0,011 je Sekunde, nach dem stärksten Rausch ist man nach gut sechs Minuten wieder klar. Am Tisch ist das Schwanken halbiert, im Cockpit ganz aus.
- Ab Pegel 3,6 schenkt Bosse statt starker Drinks nur noch Wasser aus.
- Die Namen sind erfunden. Alkohol im Spiel gehört mit zur Altersfreigabe, siehe unten.

## Klang (seit 30.12.2026)

Aufnahmen `ka_*` für Karten (geben, aufdecken, mischen, fächern), Marken (eine, Stapel, Kasse), Roulettekugel (Lauf als Schleife, Klacken, Fach), Münze an Tisch A3, Automat (Hebel, Walzen
als Schleife, Halt, Hauptgewinn), Gewinn und Verlust, Jubel, Gong der Durchsage, Tasten und Bar (Glas, Einschenken, Schütteln, Schluck). Dazu das Gemurmel `amb_kasino` als Grundgeräusch.
Geladen werden sie beim Betreten des Spieldecks (`kasinoMusik` in `audio.ts`). `src/core/kasinoTon.ts` führt die Liste mit den Lautstärken; fehlt eine Aufnahme, springt der alte gerechnete Ton ein.
Herkunft und Prompts: `docs/sound/erzeugt.md`.

## Wo was liegt

| Datei | Inhalt |
| --- | --- |
| `server/kasinoRegeln.mjs` | Regeln, Quoten, Preise; ohne Netz und Zeit |
| `server/kasino.mjs` | Konten, Kartentische, Nachrichten |
| `server/kasinoTische.mjs` | Roulette und 1024 |
| `src/game/kasino.ts` | Seite des Spielers, Übungsspiel im Browser, Credits abziehen, Kleidung ausgeben |
| `src/game/kasinoOrte.ts`, `src/ui/kasinoUi.ts` | Eingabezeile und die vier Terminals |
| `src/game/kasinoTische.ts` | Kessel, Kugel, Marken, Anzeige, Blatt und Münze in der 3D-Welt |
| `src/game/kasinoSitz.ts`, `ichSitz.ts` | Platz nehmen, Blick, eigene Arme und Hände am Tisch |
| `src/game/kasinoKarten.ts`, `kasinoGrosse.ts`, `kasinoStapel.ts` | Kartentisch, Roulette und 1024 in First Person; eigene Markenstapel |
| `src/game/kasinoModelle.ts` | Marken, Karten, Gläser und Drinks |
| `src/game/trinken.ts`, `rausch.ts` | Glas in der Hand, Getränkekarte, Wirkung |
| `src/ui/kasinoGross.ts` | Fenster für Roulette und 1024 (Rückfall) |
| `src/models/feierabend.ts` | Schiff außen: gerechnete Fenster und Fassaden, Werbetafeln, Glocke |
| `src/game/neon.ts` | Werkstoffe aus Bildern (Muster `bild`), Spiegelungen je Raum, ruhiges bewegtes Licht als Shader; Schalter ist der Name in `lichtraum2_feierabend.json` |
| `src/game/neonDeko.ts` | Schirme der Automaten, goldene Schriftzüge, Hologramm der Glocke |
| `src/game/kasinoCrew.ts` | Mannschaft: sieben feste Leute mit eigenem Gesicht und Hauskleidung; ab 15 m die einfache Figur |
| `src/game/haltung.ts`, `kasinoAkte.ts`, `kasinoDinge.ts` | Haltung, Handlungen und Dinge in der Hand |
| `src/game/kasinoLeben.ts`, `src/data/kasinoSprueche.ts`, `src/core/kasinoTon.ts` | wann wer was sagt, die Texte, die Wiedergabe |
| `src/game/kasinoBlick.ts` | Kamera hinter den Terminals |
| `src/ui/kasinoSymbole.ts` | die sechs Walzenzeichen, für Terminal, Schirme und Werbetafeln |
| `src/models/kasinoLack.ts`, `kasinoStuecke.ts` | Lacke, Quartierstücke |
| `asset-src/neu/kasinodinge/` | Blender: Marken, Karten, Gläser, Flaschen und Bargerät (`Kasinodinge.glb`) |
| `asset-src/neu/feierabend/` | Blender: `fe_tex.py` (malt die Oberflächenbilder), `fe_mat.py` (Werkstoffe, Grundformen), `fe_spiel.py` (Automat, Tisch), `fe_kit.py` (Wände, Böden, Decken), `fe_einrichtung.py` (Möbel, Theken, Schaukästen), `fe_tische.py` (Roulettetisch, Tisch A3), `fe_deck.py` (Plan, Personal), `fe_schiff.py`, `fe_export.py`, `fe_lauf.py` |
| `scripts/pack-feierabend.mjs` | packt Schiff, Deck, Licht, Bilder und Daten nach `public/assets` |
| `scripts/kasino-quoten.mjs` | Quoten nachrechnen |
| `scripts/kasino-pruefung.mjs` | Ablauf prüfen: Konto, mehrere am Tisch, Roulette, 1024, Aufstehen, Neustart |
| `scripts/kasinotest.js`, `kasinoleben.js`, `kasinositz.js` | Prüfhelfer im Browser, der zweite für Personal und Sprüche, der dritte für Tische und Bar |
| `scripts/kasino-stimmen.mjs` | Sprecherliste und Zeichenzahl |

Deck ändern: `fe_deck.py` anpassen, `bash ansicht.sh "A Promenade" "B Kasse"` für Vorschauen, `fe_lauf.py -- backen` für das Licht (35 bis 95 Minuten), dann
`node asset-src/neu/feierabend/fe_nach.mjs` (nimmt die Wandleuchte vor der Tafel am Tisch A3 heraus) und `node scripts/pack-feierabend.mjs deck licht bilder daten`. Nach einem Zusammenführen mit Konflikt in `public/assets/manifest.json`:
`node scripts/pack-feierabend.mjs liste` trägt die Dateien neu ein. Gepackt wiegt das Deck 35,3 MB, dazu Licht und Bilder rund 8 MB; das Schiff von außen 3,7 MB.

**Spiegelungen:** Jeder Raum wird einmal rundum aufgenommen und als Kasten auf Metall und glatten Stein gerechnet (`kastenSpiegel` in `neon.ts`). In
dunklen Ecken nimmt das gebackene Licht die Spiegelung zurück. Aufgenommen wird in der Lage des Modells, weil die Aufnahme schon beim Anflug entstehen
kann. Personen und bewegtes Licht spiegeln sich nicht.

## Reihenfolge

1. **Gebaut:** Schiff, Deck, Automat, Siebzehn und Vier, Kasse, Preisschalter, Roulette, Tisch A3.
2. **Gebaut:** Karten und Marken in der 3D-Welt, Platz am Tisch, Bar mit Drinks. Offen: Walzen in der Welt, Figuren der Crew als Mitspieler.
3. Mehr Schaustücke, auch je Jahreszeit; Lack für die Krake.
4. Bühne mit eigener Musik (nur eigene oder frei lizenzierte Stücke).
5. Pokertisch mit Tischpunkten.

## Was noch einfach ist

- Die Walzen auf den Schirmen im Raum laufen zur Schau; der eigene Zug läuft im Terminal. Mitspieler sieht man stehen, nicht sitzen.
- Der Hangar ist der allgemeine Hangar der kleinen Stationen, ohne eigenen Look.
- **Musik:** „Lobby Time“ und „Airport Lounge“ von Kevin MacLeod (CC BY 4.0, Nennung unter „Über das Spiel“ ist Pflicht), siehe `docs/sound/kasino-musik.md`.
- **Lautstärke der Stimmen:** Die Aufnahmen aus ElevenLabs liegen bis zu 20 dB auseinander (Marek im Mittel −28, Bosse −18 LUFS). `src/core/lautheit.ts` misst jede `ka_`-Aufnahme beim Laden und bringt sie
  auf etwa −20 LUFS, wie die übrigen Stimmen im Spiel; 15 % des Unterschieds bleiben, damit Gemurmel leiser klingt als Jubel. Spitzen enden bei −1 dB. Die Dateien selbst bleiben unverändert.
  Gemessen an allen 392: Sprecher im Mittel −19,3 bis −20,8, einzelne Sätze −18,8 bis −21,8, rund 2 ms je Satz (höchstens 8 ms). Mit dem Ohr nicht geprüft.
- Die echten Karten sieht nur, wer am Tisch sitzt; für Vorbeigehende ist das Geben Schau. Mitspieler sehen die Bewegungen nicht zur gleichen Zeit.
- Die neuen Sätze von Bosse zu den starken Drinks haben noch keine Aufnahme und stehen still in der Sprechblase.
- Die Mannschaft nutzt einen Körperbau für alle (es gibt nur einen Körper zum Gesichts-Editor). Gäste und Läufer sind die allgemeinen Stationsfiguren.

## Was geprüft ist

**First Person an den Tischen, Bar, Rücktausch (30.12.2026):** im Entwicklungsfenster mit `scripts/kasinositz.js` gespielt: Siebzehn und Vier an allen drei Tischen
(Halten, Karte, Verdoppeln, Überkauft, 21 auf Anhieb), Roulette mit fünf Einsätzen, 1024 mit Serien, Verlust und Mitnehmen; die Marken stimmten jedes Mal. An der Bar
Drinks bestellt und getrunken, Wasser, die Grenze bei 3,6, das Nachlassen. `kasino-pruefung.mjs` mit 68 Prüfungen in Ordnung. Noch nicht geprüft: mit dem echten
Spielserver, mit mehreren Menschen an einem Tisch, auf schwächeren Rechnern.

**Roulette, Tisch A3, größeres Deck (30.12.2026):** im Entwicklungsfenster mit `KT.probe()` gespielt: Roulette mit sieben Einsätzen (Kugel lag im Fach der
gezogenen Zahl, Abrechnung stimmte), 1024 mit Treffern, Verlust und Mitnehmen, 17+4 mit 1.000 Marken, Automat mit 100, Kasse. `KT.lauftest()` mit 63 und 105
Läufen: im Spieldeck kein Hängenbleiben, in der Bar zweimal in der Lücke zwischen Tisch und Sitzbank. `kasino-pruefung.mjs` mit 55 Prüfungen in Ordnung,
`kasino-quoten.mjs` ebenso. Noch nicht geprüft: mit mehreren Menschen am Roulettetisch, auf schwächeren Rechnern.


**Stimmen (29.12.2026):** alle 392 Dateien im Browser dekodiert, keine leer oder doppelt, Länge passt zum Text. Im Entwicklungsfenster liefen Begrüßung, Kasse,
eine Runde an Tisch 1, Tisch 3, Bar, Gast, ein Gespräch und eine Durchsage; jedes Mal lud das Spiel die Aufnahme zum gezeigten Satz, ohne Fehler. Nicht geprüft:
jede Aufnahme mit dem Ohr (Aussprache, Betonung).

**Personal und Sprüche (29.12.2026):** im Entwicklungsfenster Begrüßung, Warten, Gespräch, große Glocke, Kasse, Preisschalter mit Tausch, Runden an Tisch 1
und 2, Bestellung an der Bar, Automat und Abflug ohne Fehler; `kasino-pruefung.mjs` mit 27 Prüfungen in Ordnung. Noch nicht geprüft: mit dem echten
Spielserver, zu zweit am Tisch, auf schwächeren Rechnern.

**Dritte Fassung (27.12.2026):** im Entwicklungsfenster alle Räume angesehen, alle 15 Automaten, 3 Tische und 5 Schalter zu Fuß erreichbar
(Flächensuche ab der Schleuse), an Kasse, Automat, Tisch und Preisschalter gespielt (`KT.probe()`), `kasino-pruefung.mjs` mit 27 Prüfungen in Ordnung,
Schiff von außen. Die gebaute Fassung startet ein neues Spiel. An Regeln, Quoten und Preisen ist nichts geändert. Ein Bild braucht im Raum 11 bis 30 ms auf einer RTX 3060 Ti (am längsten in der Passage) bei 1920 × 1080. Noch
nicht geprüft: mit dem echten Spielserver, auf schwächeren Rechnern und mit Menschen auf zwei Rechnern.

**Zweite Fassung (Neon-Look, 24.12.2026):** im Entwicklungsfenster alle Räume angesehen, alle Schalter, Tische und Automaten zu Fuß erreichbar
(Flächensuche ab der Schleuse), Marken gekauft, verloren und gewonnen (mit `KT.probe()`), Schiff von außen aus der Nähe und aus 500 m. Regeln und
Server sind dieselben wie in der ersten Fassung. Danach auf dem Zweig `feierabend-test` mit dem echten Spielserver und zwei Konten: Marken, Automat, ein Tisch zu zweit, Tausch, Neustart des Servers, dazu die gebaute Fassung. Noch nicht geprüft: mit Menschen auf zwei Rechnern.

**Erste Fassung.** Im Entwicklungsfenster gespielt: ein- und aussteigen, alle Orte zu Fuß erreichbar, Automat und Kartentisch im Übungsspiel, Kasse, Tageslimit, alle
Schaustücke, Lack am Schiff, Overall an der Figur, Stücke im Quartier. Für die echten Marken lief dabei dieselbe Serverlogik im Fenster
(`KT.probe()` in `scripts/kasinotest.js`). Die gebaute Fassung startet ein neues Spiel.

**Lauf mit dem echten Spielserver (24.12.2026):** Konto angelegt, Marken gekauft, Automat und Karten gespielt, Schaustück eingetauscht, Server neu
gestartet, Seite neu geladen: Marken, Schaustück und Credits stimmten. Zwei Konten am selben Tisch sahen dieselben Karten; wer mitten in der Runde die
Verbindung verlor, dessen Blatt wurde zu Ende gespielt. Dabei gefunden und behoben: Nach dem Laden konnte die Kasse bei „Einen Moment“ stehen bleiben.
Noch nicht geprüft: mit Menschen auf zwei Rechnern.

## Vor einer Veröffentlichung klären

**Altersfreigabe (USK, PEGI und Regeln der Läden).** Ein Kasino mit Spielwährung kann die Einstufung anheben, auch ohne echtes Geld. Das muss vor der
Veröffentlichung bei der zuständigen Stelle geklärt werden; dieses Dokument ersetzt keine Rechtsauskunft. Bis dahin gehört die Feierabend nur auf den
Testserver. Als Rückfall ließe sich das Übungsspiel allein ausliefern: keine Kasse, keine Schaustücke.

