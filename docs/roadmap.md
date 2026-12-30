# Roadmap

Stand 30.12.2026: live ist Alpha 1.81, auf test Alpha 1.82. **Entwurf.** Freigegeben sind bisher Punkt 1 und Punkt 5 („Ja punkt 1 und Milan cockpit auf neuensten Stand“, 1.12.); die übrigen Fragen am Ende sind offen.

Der Fahrplan vom 9.11. (Galaxie, Bergbau, Schiffsklassen, Mehrspieler) ist abgearbeitet. Seitdem ist das Spiel breit geworden:
neun eigene Schiffe, fünf Kapitel, Stationen mit Decks, Planeten mit Aufgaben, Mehrspieler. Die Tiefe ist ungleich.

## Ziel des nächsten Meilensteins: die ersten Spielstunden rund machen

Ein neuer Spieler kommt vom Start bis zum Ende von Kapitel 5, ohne hängen zu bleiben und ohne auf Unfertiges zu stoßen. Zu zweit geht das auch.

Erreicht ist das, wenn alle vier Punkte stimmen:

- Jemand, der das Spiel nicht kennt, spielt Prolog und Kapitel 1 ohne Hilfe von außen durch.
- Prolog bis Kapitel 5 sind durchgehend vertont.
- Zwei Spieler spielen eine Stunde zusammen, ohne dass einer neu laden muss.
- Jedes Schiff aus der Werft hat eine Cockpit-Sicht, und das Startschiff macht einen guten ersten Eindruck.

## Jetzt

Reihenfolge ist mein Vorschlag. Die Spalte „Stand“ sagt, woher ich es weiß: **Code** = heute nachgesehen, **Notiz** = aus meinen Aufzeichnungen, nicht neu geprüft.

| Nr. | Was | Fertig heißt | Stand |
|---|---|---|---|
| 1 | **Erledigt am 1.12. für meinen Teil** (Befunde in `docs/neuling-lauf.md`: ein Hänger, sechs störende Stellen, 17 Kleinigkeiten; der Lauf mit einem Menschen steht aus). **Durchspielen wie ein Neuer.** Ich spiele Prolog und Kapitel 1 im Testfenster in echter Geschwindigkeit und schreibe jede Stolperstelle auf. Du und ein Freund, der das Spiel nicht kennt, tun dasselbe. | Eine Liste der Stolperstellen, nach Schwere sortiert. Sie füllt die Punkte 3 und 6. | Der Bot prüft nur den Ablauf, nicht Schwierigkeit, Flugwege und Kämpfe (docs/probelauf.md). Der Spieltest mit Freunden vom 26.11. brachte Wegweiser und Reisehilfe; ob sie reichen, hat danach niemand Neues geprüft. Notiz |
| 2 | **Kapitel 5 vertonen**, dazu die stummen Funksprüche | Kein Gespräch der Geschichte läuft mehr nur als Untertitel. Der Bot läuft danach fehlerfrei durch. | Kapitel 1–4 sind vertont, für Kapitel 5 gibt es keine Aufnahmen (Code). 61 Zeilen, rund 7.700 Credits, dazu rund 1.060 für sieben Funksprüche. Noch nicht gezählt: Archiv der Gedenkboje, Torwachen, Fernohr, Personal im Pumpwerk. Am 24.11. freigegeben, dann an der ElevenLabs-Anbindung gescheitert (Notiz). Vor dem Erzeugen nenne ich die volle Summe noch einmal. |
| 3 | **Hänger, sechs störende Stellen und alle 17 Kleinigkeiten behoben am 1.12. (16 live seit Alpha 1.74, das Flimmern am Hangarboden seit Alpha 1.75).** **Stolperstellen aus Punkt 1 beheben** | Der Tester aus Punkt 1 kommt beim zweiten Versuch ohne Nachfragen durch. | Liste liegt vor (`docs/neuling-lauf.md`). Am dringendsten: Frachtraum im Prolog (Hänger), Taste N setzt das falsche Ziel, altes Navigationsziel bleibt stehen, Späher 17 km entfernt, Kurzsprung rammt Frachter, Wegweiser zeigt nach dem Gespräch nicht aufs Schiff. |
| 4 | **Mehrspieler: echter Test zu zweit**, danach Gruppen mit gemeinsamen Aufgaben und geteiltem Lohn | Eine Stunde zu zweit auf test.letztecrew.de mit Protokoll; gefundene Fehler behoben. Gruppen: zwei Spieler nehmen eine Aufgabe gemeinsam an und werden beide bezahlt. | Beides steht auf der vereinbarten Restliste vom 25.11. (Notiz). Gruppen gibt es im Code nicht (Code). Zwei Spieler gleichzeitig auf dem neuen Deck 3 sind ungetestet (Notiz). |
| 5 | **Gebaut am 1.12., auf test** (`docs/cockpits.md`). **Cockpit des Milan auf den Stand des Würgers** | Der Milan hat geformte Schalter, Konsolen und Knüppel wie der Würger; im Spiel geprüft. | Der Milan ist das Startschiff und hat das älteste Cockpit (Stil 1). Jeder neue Spieler sieht es zuerst. Der Würger brauchte vier Runden. |
| 6 | **Gemessen und angepasst am 22.12., auf test** (`docs/wirtschaft.md`). **Verdienst und Preise nachmessen** | Eine Tabelle: Credits je Minute für Bergbau, Kampf, Handel und Aufgaben, und wie lange man bis zu jedem Schiff spielt. Ausreißer angepasst. | Ausreißer waren Iridium im Splittergürtel (zu viel), Handel mit Frachtern und freie Jagd (zu wenig). Gemessen hat ein Testpilot, der besser fliegt als ein Mensch. Schiffspreise unverändert. |
| 7 | **Erster Start auf fremden Rechnern** | Auf deinem Rechner und einem schwächeren Laptop steht das Bild beim ersten Start nie länger als eine Sekunde. | Die langen Standbilder sind seit 1.69 behoben. Kurze Aussetzer in der ersten Minute habe ich nur im versteckten Testfenster gesehen, nie in einem sichtbaren gemessen (Notiz). |
| 8 | **Pfeil entscheiden** | Der Pfeil ist entweder ersetzt oder aus der Werft genommen. | Einziges Schiff der Werft ohne Cockpit-Sicht, gekauftes Modell, 45.000 Credits (Code). Du wolltest ihn später ersetzen. |

## Wartet auf Veröffentlichung

- **Neue Verdienste und Preise** (Punkt 6, `docs/wirtschaft.md`). Fertig und auf test. Am 24.12. zurückgestellt: erst auf Zuruf veröffentlichen. Der Commit 0581bd5 liegt auf `main` und geht deshalb bei der nächsten Veröffentlichung von `main` mit, wenn man ihn nicht herausnimmt. Vorher nachfragen. Die Ratgeber Handel und Kampf auf der Website gehören dazu.

- **Rennen** (`docs/rennen.md`, 24.12.): Ringparcours im All und acht Buggystrecken auf Planeten, allein oder zusammen, mit Bestenlisten und Geist. Gebaut und auf test.

- **Kasino-Schiff „Feierabend“** (`docs/kasino.md`, 24.12.): Regeln bestätigt, auf test. Vor einer Veröffentlichung die Altersfreigabe (USK) klären.

## Danach

Größere Brocken, die auf den Meilenstein folgen. Reihenfolge offen.

- **Server rechnet mit.** Heute bucht jeder Spieler Credits und Handel selbst, der Server nimmt Spielstände fast ungeprüft an (Code: er prüft nur Form, Größe und Namen). Außerdem simuliert ein Spieler die Welt für alle anderen im Raum. Beides muss sich ändern, bevor Fremde mitspielen. Fertig heißt: Ein veränderter Spielstand bringt keine Credits, und die Welt läuft weiter, wenn der erste Spieler sein Fenster in den Hintergrund legt.
- **Kapitel 6.** Kapitel 5 endet mit einem Haken („Halden hört euch.“), einen Entwurf für die Fortsetzung gibt es nicht.
- **Ferrox: Bomber und Wächter im neuen Aussehen.** Jäger und Mutterschiff sind neu gebaut, der Bomber nicht (Notiz).
- **Übrige Cockpits auf den Stand des Würgers**, in der Reihenfolge, in der man die Schiffe kauft: Dohle, Elster, Kranich, Kormoran, Möwe, Harpyie, Wisent. Möwe und Harpyie sollen sich dabei stärker unterscheiden.
- **Schiffe angleichen.** Steuerdüsen haben nur Kranich, Möwe und Harpyie (Code). Plätze für Schiffsmodule hat nur die Harpyie (Notiz).
- **Stationen.** Eisenkrone: Ofenhalle betretbar, eigener Hangar. Pumpwerk: Personal vertonen.
- **Zu Fuß.** Zweiter Waffenplatz, Waffe auch im Sitzen und im Außeneinsatz sichtbar (Notiz).

## Später

- **Die Welt als Treffpunkt** (`docs/konzept-feierabend.md`, Entwurf vom 24.12.; Rennen und Kasino-Schiff sind gebaut und auf test, der Rest ist nicht freigegeben): Rennen, Freizeitschiff mit Kasino, Gesten, Ereignisse, große Suche. Stufe 1 „Rennabend“ ist klein genug, um früher zu kommen.
- Weitere große Sektoren (bisher ist nur Heimstatt 60 km groß)
- Städte aus dem Hochhaus-Baukasten (liegt nur in Blender vor)
- Gelände mit ausgewaschenen Höhenkarten statt der heutigen Form
- Trockendock 3, Übungsplattform und Wartungsgang ins Spiel bringen (alle drei liegen nur in Blender vor)
- Umstieg auf WebGPU (am 16.11. bewusst zurückgestellt)

## Bewusst nicht jetzt

Damit es nicht verloren geht und trotzdem nicht ablenkt:

- Neue Schiffe
- Neue Schaustücke ohne Platz im Spiel
- Weitere Feinrunden am Würger

## Was du entscheiden musst

1. Passt das Ziel „erste Spielstunden rund“, oder ist dir etwas anderes wichtiger?
2. Pfeil: gleich ersetzen (ein neues Schiff, viel Arbeit) oder bis dahin aus der Werft nehmen?
3. Vertonung: Sind rund 8.800 Credits plus die noch ungezählten Zeilen in Ordnung?
4. Wann sollen Fremde mitspielen können? Davon hängt ab, ob „Server rechnet mit“ schon in den Meilenstein gehört.
5. ~~Milan-Cockpit jetzt (Punkt 5) oder erst nach dem Meilenstein?~~ Entschieden am 1.12.: jetzt.
