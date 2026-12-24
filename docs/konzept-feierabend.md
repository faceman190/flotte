# Konzept: Feierabend – die Welt als Treffpunkt

Stand 24.12.2026. **Entwurf, nichts davon ist gebaut oder freigegeben.** Auftrag des Nutzers mit Blick auf die Oasis aus „Ready Player One“:
„die Welt an sich, Treffpunkt, die verschiedensten Möglichkeiten, die du hast, die du machen kannst, Aktivitäten, Sachen wie eine
Casino-Welt, Rennen fahren und vieles mehr.“

## Die Idee

Man loggt sich ein, auch wenn man gerade keinen Auftrag fliegen will: um Leute zu treffen, ein Rennen zu fahren, Karten zu spielen oder
etwas herzuzeigen.

Letzte Crew handelt von Schichtdienst, Erz und Zusammenhalt. Was dieser Welt fehlt, ist der Feierabend. Das ist der Rahmen für alles hier:
rund 6.000 Menschen, die hart arbeiten und danach irgendwo hin wollen. So passen Kasino und Rennen in die Geschichte, ohne dass das Spiel
zu einer bunten Sammlung ohne Zusammenhang wird. Aus dem Film übernehmen wir nur das Gefühl, keine Namen, Figuren oder fremden Marken.

## Drei Regeln

1. **Alles geht auch allein.** Noch sind selten viele Piloten gleichzeitig da, und ein leerer Treffpunkt wirkt trauriger als keiner. Jede
   Aktivität braucht deshalb Gegner oder Ziele ohne Mitspieler: Geister, Bestenlisten, Figuren am Tisch. Mitspieler machen es besser.
2. **Gewinne sind zum Zeigen, nicht zum Reichwerden.** Lacke, Titel, Pokale fürs Quartier. Sonst wird die Freizeit zur besten
   Geldquelle, und die Preise aus `docs/wirtschaft.md` stimmen nicht mehr.
3. **Erst mit dem bauen, was da ist.** Neue große Orte kommen, wenn eine Aktivität schon Spaß macht.

## Was es schon gibt

| Baustein | Stand | Fehlt für den Treffpunkt |
|---|---|---|
| Akademie bei der Bastion (`akademie.ts`) | Ringparcours mit zwölf Ringen, Schießstand, Bestzeiten, Abzeichen | jeder fliegt für sich, Zeiten nur im eigenen Spielstand |
| Buggy Wiesel, bis 158 km/h, springt | auf Planeten, bei Mitspielern sichtbar | keine Strecke, keine Zeitnahme |
| Kantine auf Deck 3 mit Theke und Sitznischen | begehbar | man kann dort nichts tun |
| Talstadt mit Kneipe „Zur Schleuse“ | begehbar, Passanten | Kneipe ist nur ein Auftragsmenü |
| Quartier und Hangarbucht, Besuch auf Einladung | da | Quartier lässt sich nicht selbst einrichten |
| Drei Figuren, Ausrüstung, Gesichtseditor, Fotomodus | da | keine Gesten |
| Chat, Pilotenliste, Tausch zwischen Piloten | da | kein Chat nur für die Umgebung, keine Freunde, keine Gruppen, kein Stummschalten |

## Ideenliste

Aufwand: **klein** = baut fast nur auf Vorhandenem auf, **mittel** = neue Spielregeln oder Netzteile, **groß** = neuer Ort mit Modell und Licht.

### A. Zusammenkommen

| Nr. | Idee | Aufwand |
|---|---|---|
| A1 | **Gesten:** winken, salutieren, klatschen, zeigen, tanzen. Auswahlrad auf einer Taste, für alle sichtbar | mittel (Bewegungen müssen beschafft werden) |
| A2 | **Hinsetzen** in Kantine, Kneipe und Quartier | mittel |
| A3 | **Freunde und „Hin da“:** Freundesliste, Navigationsziel auf einen Piloten, Einladung mit einem Klick | mittel |
| A4 | **Gruppen** mit eigenem Chat und gemeinsamem Lohn (steht schon als Punkt 4 in der Roadmap) | mittel |
| A5 | **Umgebungschat** mit Sprechblase, dazu Stummschalten und Melden | klein |
| A6 | **Schwarzes Brett „Was ist los?“** an der Information auf Deck 3: laufende Rennen, nächster Termin, Wochenwertung | klein |

### B. Rennen und Sport

| Nr. | Idee | Aufwand |
|---|---|---|
| B1 | (gebaut am 24.12., `docs/rennen.md`) **Ringrennen:** der vorhandene Parcours mit gemeinsamem Start, Bestenliste für alle und dem Geist der Bestzeit | mittel |
| B2 | (gebaut am 24.12., `docs/rennen.md`) **Buggyrennen** auf Planeten: Tore im Gelände, Sprünge, Staub, Wetter als Gegner. Je Planet eine Strecke | mittel |
| B3 | **Klassen:** ein Rennen nur für Milane, eins nur für Frachter. Der Wisent durch den Ringparcours ist ein Spaß für sich | klein, nach B1 |
| B4 | **Schrottrennen:** Slalom durch das Trümmerfeld der Alten Werft | mittel |
| B5 | **Arena:** Übungskampf Schiff gegen Schiff ohne Verlust, 1 gegen 1 bis 4 gegen 4 | groß (Treffer zwischen Piloten gehören auf den Server) |
| B6 | **Schützenmeisterschaft** zu Fuß: Wertung nach Zeit und Treffern | mittel |
| B7 | **Schwebeball:** Ballspiel in der Schwerelosigkeit mit den Düsen vom Außeneinsatz, zwei Tore, drei gegen drei | groß |

### C. Das Freizeitschiff „Feierabend“

Ein ausgedientes Passagierschiff bei Heimstatt, das die Crew zum Vergnügungsschiff umgebaut hat. Warmes Licht, Leuchtschrift,
abgewetzter Prunk, kein Las Vegas. Es ist die „Casino-Welt“ und das Zuhause für vieles aus dieser Liste.

| Nr. | Idee | Aufwand |
|---|---|---|
| C1 | **Kasinodeck:** Roulette, Siebzehn und Vier, Automaten, Pokertisch. Figuren der Crew spielen mit, wenn sonst niemand da ist | groß (Ort), je Spiel mittel |
| C2 | **Bar und Bühne:** Musik für alle gleichzeitig, Tanzfläche, Musikautomat mit eigenen Liedern | mittel, wenn der Ort steht |
| C3 | **Wettschalter:** auf laufende Rennen tippen | mittel, nach B1 |
| C4 | **Spielhalle:** kleine Automaten im Stil der Crew, zum Beispiel „Ferrox-Alarm“ | mittel |
| C5 | **Preisschalter:** Marken gegen Lacke, Kleidung und Möbel | klein |

### D. Herzeigen und gestalten

| Nr. | Idee | Aufwand |
|---|---|---|
| D1 | **Quartier einrichten:** Möbel, Pokale, Bilder aus dem Fotomodus an die Wand | mittel |
| D2 | **Schiffstreffen:** Ausstellungsfläche, auf der Piloten ihr Schiff abstellen; die anderen geben Sterne | mittel |
| D3 | **Crew-Verbände** mit Name, Abzeichen und gemeinsamem Raum | groß |
| D4 | **Fotowettbewerb** mit Wochenthema; die Sieger hängen auf Deck 3 | klein (Einsendung über Discord) |

### E. Ereignisse für alle

| Nr. | Idee | Aufwand |
|---|---|---|
| E1 | **Fester Feierabend:** ein Abend in der Woche mit Rennen und Ansage im Funk. Das bringt wenige Piloten zur selben Zeit zusammen | klein |
| E2 | **Die große Suche:** ein Rätsel über Sektoren, Stationen und Wracks, Hinweise nur in der Welt. Wer es zuerst löst, steht dauerhaft auf einer Tafel | mittel |
| E3 | **Gemeinschaftswerk:** Alle liefern Erz und Barren, bis etwas Sichtbares fertig ist, zum Beispiel die „Feierabend“ | mittel |
| E4 | **Schwarmalarm:** angekündigter Großangriff, den nur viele Piloten zusammen abwehren | groß |
| E5 | **Feste:** Tag des Eids, Jahreswende, Lichterflug der Flotte | klein |

### F. Weitere Welten (später)

Jede hat genau ein Thema, damit man weiß, warum man hinfliegt:

- **Rennwelt:** ein Wüstenplanet mit großer Rennstadt, Tribünen und Boxengasse
- **Eiswelt der Stille:** Gleiten, Angeln unter dem Eis, Berghütte
- **Unterwelt der Grauzone:** Schwarzmarkt, verbotene Straßenrennen, Hehler (passt zu Fahndung und Ruf)
- **Museum der Altwelten:** ein betretbares Gedächtnis der Heimat, das mit Fundstücken der Spieler wächst

## Reihenfolge

| Stufe | Inhalt | Fertig heißt |
|---|---|---|
| 1. **Rennabend** | B1, A5, A6, E1 | Zwei Piloten starten den Ringparcours gemeinsam und sehen dasselbe Ergebnis. Wer allein ist, fliegt gegen den Geist der Bestzeit und steht in der Wochenliste |
| 2. **Buggy und Beisammensein** | B2, B3, A1, A2, A3 | Eine Strecke auf Heimstatt II; danach sitzt man zusammen in Talstadt und prostet sich zu |
| 3. **Die „Feierabend“** | E3 (die Spieler bauen sie mit auf), C1, C2, C5 | Das Schiff ist begehbar, zwei Kasinospiele laufen allein und zu mehreren |
| 4. **Die große Suche** | E2, D1 | Ein Rätsel von mehreren Wochen, das ohne Hilfe von außen lösbar ist |
| 5. **Mehr davon** | was in den Stufen vorher am besten ankam | |

Stufe 1 zuerst, weil Strecke, Zeitnahme und Orte schon stehen und weil sich daran zeigt, ob Piloten überhaupt zum Treffen kommen. Erst danach
lohnt ein großer neuer Ort. Der Meilenstein „erste Spielstunden rund“ aus `docs/roadmap.md` bleibt davor wichtig: Wer im Prolog
aufgibt, kommt nie zum Rennen.

## Was technisch dahintersteckt

- **Bestenlisten und Termine** gehören auf den Server. Er speichert heute nur Konten und Spielstände, dafür kommt ein eigener Speicher dazu.
- **Zeiten sind Vertrauenssache:** Der Browser misst sie selbst. Der Server kann nur Unmögliches aussortieren. Für Ruhm reicht das, für hohe
  Preise nicht.
- **Kasino erst mit Zufall vom Server.** Heute bucht jeder Browser seine Credits selbst (Roadmap, „Server rechnet mit“). Karten und Kugel muss
  der Server ziehen, und er muss auch die Marken führen.
- **Viele an einem Ort:** Jeder schickt seinen Stand an alle im selben Raum. Wie viele Figuren an einem Ort flüssig laufen, ist nie gemessen.
  Vor Stufe 3 messen, notfalls in Gruppen aufteilen.
- **Chat mit Fremden** braucht Stummschalten und Melden, bevor viele kommen. Beides gibt es nicht.

## Kasino: Vorschlag für saubere Regeln

- Kein echtes Geld, an keiner Stelle: Man kann weder Credits noch Marken kaufen noch auszahlen.
- Credits werden zu **Marken**, Marken nur zu Schaustücken, **nie zurück zu Credits**. Das nimmt den Sog heraus und schützt die Wirtschaft.
- Tageslimit für den Umtausch, die Gewinnchancen stehen offen am Tisch.
- Auch Glücksspiel ohne echtes Geld kann die Altersfreigabe anheben. Vor dem Bau von Stufe 3 bei der USK oder jemand Fachkundigem prüfen
  lassen; das hier ist keine Rechtsberatung.
- Musik nur selbst erzeugt oder mit Lizenz.

## Offene Entscheidungen

1. Mit dem Rennabend (Stufe 1) anfangen, oder lieber gleich mit dem Freizeitschiff?
2. Marken nur gegen Schaustücke, oder sollen Kasinogewinne Credits bringen? Vorschlag: nur Schaustücke.
3. Gefällt der Name „Feierabend“ für das Schiff?
