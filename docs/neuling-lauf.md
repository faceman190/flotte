# Neuling-Lauf: Prolog und Kapitel 1

Stand 1.12.2026, Alpha 1.71 (Entwicklungsserver, Stand von `main`). Roadmap-Punkt 1 aus `docs/roadmap.md`: einmal vom Menü bis zum Ende von
Kapitel 1 spielen, wie es jemand täte, der das Spiel nicht kennt, und jede Stolperstelle aufschreiben.

Der Lauf kam ohne Fehlermeldung bis „KAPITEL 1 ABGESCHLOSSEN“. Er fand **einen Hänger** (Frachtraum im Prolog) und **sechs störende Stellen**,
fast alle beim Reisen im großen Heimstatt-Sektor.

## Behoben am 1.12.2026 (Roadmap-Punkt 3, auf test)

Nr. 1 bis 7 sind behoben. Geprüft im Testfenster mit gezielten Skripten und mit dem Bot (`scripts/probelauf.js`, Prolog bis Kapitel 5 ohne Hänger),
nicht von einem Menschen nachgespielt. Die Kleinigkeiten ab Nr. 8 stehen im nächsten Abschnitt.

| Nr. | Was jetzt gilt | Wo | Geprüft |
|---|---|---|---|
| 1 | Im Prolog zählt jedes Roherz, verlangt sind 8 („Erz abbauen · 8/8“). Verkauft werden muss alles Roherz. | `story.ts` (`roherz`, `PROLOG_ERZ`) | 5 Eisen + 3 Kupfer schließen den Schritt ab |
| 2 | Verspricht die Leiste „N · Kurs auf <Ziel>“, setzt N dieses Ziel. Ein anderer Ort gilt nur, wenn die Nase auf 5° genau auf ihn zeigt. | `schnellflug.ts` `pickNav` | 12° neben der Alten Werft → Eisenerzfeld; 2° daneben → Alte Werft |
| 3 | Das Navigationsziel verfällt bei der Ankunft und wenn es vom Auftrag kam und der Auftrag weiterzieht. | `navTarget` (`navZiel`, `navFern`) | im Feld angekommen: kein Ziel mehr |
| 4 | Die Späher erscheinen beim Frachter nur, wenn er näher als 3 km ist, sonst 1,4 km vor dem Spieler (dann meldet die Bastion statt des Frachters). | `story.ts` Prolog 5 | 1,4 und 1,5 km |
| 5 | Wen man angesprochen hat, der ist kein Ziel des Wegweisers mehr. Liegt das Ziel des Schritts draußen im All, zeigt der Wegweiser aufs eigene Schiff („MILAN · EINSTEIGEN“). | `interior.ts` `currentWalkGoal`, `story.ts` `zumSchiff` | Prolog 2 im Hangar |
| 6 | Der Autopilot des Kurzsprungs weicht Verkehr auf seiner Bahn aus. Der freie Schnellflug ohne Ziel tut das nicht. | `schnellflug.ts` `updateSchnellflug` | Frachter genau auf der Bahn: 310 m Abstand, Schild unberührt |
| 7 | Der Aufzug „Hangarbuchten“ fährt gleich in die eigene Bucht, wenn kein anderer Pilot an der Station und keine Einladung offen ist. | `interior.ts` | nur gelesen, nicht im Spiel gefahren |

## Kleinigkeiten behoben am 1.12.2026 (zweite Runde, auf test)

Von den 17 Kleinigkeiten (Nr. 8 bis 24) waren in dieser Runde 16 erledigt; Nr. 24 kam am selben Tag in einer dritten Runde dazu. Geprüft im Testfenster mit gezielten Skripten und mit dem Bot
(Prolog bis Kapitel 5 ohne Eingriff, ohne Fehlermeldung), nicht von einem Menschen nachgespielt. Im verborgenen Testfenster läuft kein Ton:
Wie die geänderte Reihenfolge der Sätze mit den Aufnahmen klingt (Nr. 9, Nr. 20), ist nicht gehört.

| Nr. | Was jetzt gilt | Wo | Geprüft |
|---|---|---|---|
| 8 | Solange das Erzfeld weit weg ist, steht im Auftrag „Das Feld liegt 22,7 km entfernt: N setzt den Kurs, H springt hin“. Ein gesprochener Satz von Achterberg ist es nicht: Dafür bräuchte es eine neue Aufnahme. | `story.ts` Prolog 4 | Text am Start und im Feld |
| 9 | Brummers Startfreigabe kommt beim Abheben im Hangar, Achterbergs „W gibt Schub, mit der Maus lenkst du“ gleich nach dem Tor. Derselbe Satz steht sofort im Auftrag. Die erste Boje liegt 900 m statt 650 m vor dem Tor. | `story.ts` Prolog 2 und 3 | Achterberg spricht 0,9 s nach dem Tor (ohne Ton gemessen) |
| 10 | Das Feld heißt überall „Eisengürtel“: Marke, Funk, Navigationsziel. Marke und Ziel sind ein Punkt, kein zweites Schild. Das Scan-Schild des gesuchten Erzes hebe ich nicht hervor: Seit Nr. 1 zählt jedes Erz. | `story.ts`, `schnellflug.ts` `goalNav` | Marke „EISENGÜRTEL“, Ziel „Eisengürtel“ |
| 11 | Der Frachter in Not heißt im All „Kompass“, wie im Funkspruch und in der Aufnahme. Navigationsziele schreiben jedes Wort groß („Ferrox-Späher“). | `story.ts` Prolog 5, `schnellflug.ts` `schoen` | Frachter „Lotte“ wird „Kompass“ |
| 12 | Das Flottenband zeigt bis zur Vereidigung „Kadett · letzter Ausbildungstag“ und unter „Aktueller Auftrag“ den Schritt der Geschichte. Achterberg spricht erst weiter, wenn das Band wieder zu ist. Alle neun Bereiche bleiben sichtbar. | `band.ts`, `story.ts` Prolog 1 | Band offen: Schritt bleibt stehen |
| 13 | Startwerte aus den Schiffsdaten (schon in Alpha 1.73). | `state.ts` `newPlayer` | Hülle 115, Schild 45 |
| 14 | Nach dem Melden lässt sich Achterberg nicht noch einmal ansprechen, die Zeile „E · Bei Hauptfrau Achterberg melden“ verschwindet. | `interior.ts` `storyNpc` (`einmal`) | kein Ansprechziel mehr |
| 15 | In den ersten 6 s nach dem Ablegen gibt es kein Andocken und keinen Andock-Hinweis. Die Absage auf J („Zu nah an einer Station“) bleibt, sie erklärt sich selbst. | `player.ts` `nearDock` | bei 0 s und 3 s nein, bei 6,5 s ja |
| 16 | Führt der Weg zum Ziel durch ein Feld oder dicht an Hindernissen vorbei, schlägt die Leiste „Umschalt · Navigationsflug → Ziel“ vor statt des Kurzsprungs. Geschätzt wird die Flugzeit beider Wege. | `schnellflug.ts` `sfLahm`, `controls.ts` | Tor → Sonnenwacht (5,7 km): Umschalt; Bastion → Eisengürtel: weiter N und H |
| 17 | Die Peilpunkte liegen in der Reihenfolge des Wegs: 0,6 km von der Sonnenwacht, dann je 2,8 km weiter. Gilt für neue Spielstände; wer Kapitel 1 schon begonnen hat, behält seine Punkte. | `chapter1.ts` `places` | Abstände gemessen |
| 18 | Das Beutestück der Ferrox heißt „Ferrox-Speicher“ statt „Datenkern“. | `data/gear.ts` | nur gelesen |
| 19 | Ein Treffer auf ein friedliches Schiff bleibt ohne Warnung, wenn Ferrox näher als 1,2 km an diesem Schiff sind. Der Schaden bleibt, ein Abschuss zählt voll. Das gilt überall, nicht nur in der Geschichte. | `recht.ts` `rechtTat` | mit Ferrox keine Warnung, ohne: Warnung, dann Stufe 1 |
| 20 | Kapitel 1 wartet nach „Kern gelöst!“, bis Tamm ausgeredet hat (4,8 s ohne Ton), dann spricht Hollweg. Das Licht im Kernstück geht dabei aus. Die Zeile heißt überall „Route steht, J springt“. | `chapter1.ts` Schritt 6 bis 8 | Ablauf mitgeschrieben |
| 21 | Wer durch ein Tor nach Heimstatt kommt, hört „Torwache Sonnenfeld an ankommendes Schiff. Willkommen in Heimstatt. Gute Heimkehr, Pilot.“ Der alte Gruß bleibt für den Abflug. Je Tor ein fester Satz, nicht vertont. | `sektor3.ts` `TW_ANKUNFT` | Ankunft und Abflug |
| 22 | Der Wegweiser zeigt auf den Platz vor dem Tresen und führt um Möbel herum, die im Weg stehen. Kurz hinter einer Tür zeigt er nicht mehr zurück auf die Tür. | `interior.ts` `umHindernis`, `deck.ts` `routeZ` | sieben Startpunkte im Handelskontor: am Tresen angekommen, kein Tisch berührt. Mit einem Skript in gerader Linie gegangen, nicht mit der Spielfigur. |
| 23 | Ursache war gefunden und am selben Tag behoben: Die Übungsdrohnen der Akademie standen rechnerisch in der Bastion, die Raketenerfassung sprang auf sie an. | `akademie.ts` | nicht neu geprüft |
| 24 | Behoben am 1.12. (dritte Runde, live seit Alpha 1.75). Die weißen Punkte waren die Fassungen der Bodenfeuer und andere Kleinteile vor dem Hangartor: Sie tragen das Licht ihrer Lampe (über 16, der Boden daneben 2 bis 4) und sind dort kleiner als ein Bildpunkt. Jetzt ist ihr Licht in der Ferne gedeckelt. Dazu ein zweiter Fehler: Am Rand der Bodenflächen holte sich ein Bildpunkt das Licht einer fremden Stelle der Lichtkarte (dunkle und helle Striche). Die türkisen Bodenfeuer selbst bleiben, sie sind gewollt. Einzelheiten: `docs/lichtraum2.md`, „Flimmern am Hangarboden“. | `deck.ts` `l2Materials` | Einzelbilder mit Schritten von 6 cm, vorher und nachher; Bot ohne Fehler. Nicht im sichtbaren Fenster in Bewegung gesehen. |

## Methode und was sie nicht abdeckt

- Eigenes Fenster im eingebauten Browser, neues Spiel über „Neues Spiel“ → Rufzeichen → „Dienst antreten“, Vorspann nicht übersprungen.
  Spielstände wurden nicht geschrieben (`setItem` abgefangen), ein alter Stand im Fenster war ausgeblendet.
- Das Fenster war verborgen. Das Spiel lief deshalb nicht über die eigene Bildschleife, sondern Bild für Bild über `lf.tick(0,05)`:
  1 Spielsekunde je Wandsekunde, auf langen Flügen und in der letzten Szene bis vierfach. Alle Zeiten unten sind **Spielsekunden**.
- **Tasten** kamen als echte Tastenereignisse an (E, B, N, H, J, R, 1, 2, W, S). **Lenken** nicht mit der Maus: Der Zeiger ließ sich im
  verborgenen Fenster nicht einfangen. Im Flug hat ein Skript die Mausbewegung in die Lenkung eingespeist (höchstens 900 Bildpunkte je Sekunde),
  zu Fuß den Blick mit höchstens 2,5 rad/s gedreht. Das Skript lenkt genauer als ein Mensch.
- Nichts wurde versetzt, gutgeschrieben oder direkt ausgeschaltet. Geflogen, abgebaut und geschossen hat das Spiel selbst.
- **Nicht gespielt, nur gemessen:** die beiden Gefechte. Ein Zielskript ohne Vorhalt hat geschossen. Was ein Mensch dort erlebt, steht unten
  als Messwert und als nachgestellter Versuch mit absichtlich schlechtem Zielen, nicht als Spielerfahrung.
- **Nicht abgedeckt:** Ton und Vertonung, bewegte Übergänge und Blenden (im verborgenen Fenster stehen sie), Bildrate, Mausgefühl, das Zielen
  von Hand, Tod und Neustart, Laden über „Weiterspielen“ (das prüft der Bot aus `docs/probelauf.md`), Mehrspieler, alles ab Kapitel 2.
- Bilder: nur die 3D-Ansicht und die gezeichnete Fluganzeige. Aufgabenfeld, Steuerungsleiste, Funk und Gespräch sind HTML und fehlen darin;
  ihre Texte stammen aus dem Mitschnitt des Laufs.

## Befunde

### Hänger

| Nr. | Schritt | Was passiert ist | Beleg | Vorschlag |
|---|---|---|---|---|
| 1 | Prolog 4, „Eisenerz abbauen · 10/10“ | Der Milan fasst 10 Einheiten, der Auftrag verlangt 10 Eisenerz. Der nächste Brocken im markierten „Eisenerzfeld“ enthielt 68 % Eisen und 32 % Kupfer. Nach 10 s Abbau war der Frachtraum mit 7 Eisenerz und 3 Kupfererz voll, der Auftrag stand bei 7/10. Der Funk sagt nur „Frachtraum voll! An einer Station verkaufen, einlagern oder raffinieren.“ Die Bastion liegt 21 km entfernt. Abwerfen geht über Flottenband → Fracht, das sagt niemand. Wer am Brocken stehen bleibt, bekommt die abgeworfene Kiste nach 8 s vom Traktorstrahl zurück („Kiste geladen: 3 Kupfererz“). | Mitschnitt 288–322 s. 72 von 110 Brocken im Feld enthalten Kupfer, 34 sind reines Eisenerz. [Bild](bilder/neuling-4-frachtraum-voll.jpg) | Im Prolog zählt jedes Erz, oder das Feld des Prologs liefert nur Eisenerz, oder der Auftrag verlangt weniger, als in den Frachtraum passt. |

### Störend

| Nr. | Schritt | Was passiert ist | Beleg | Vorschlag |
|---|---|---|---|---|
| 2 | Prolog 4, Flug zum Erzfeld | Die Leiste zeigt hervorgehoben „N · Kurs auf Eisenerzfeld setzen“. N setzte den Kurs aber auf die **Alte Werft** (40 km, falsche Richtung), danach stand „H · Kurzsprung → Alte Werft“ da. N nimmt zuerst den Ort, der im Umkreis von 20° um das Fadenkreuz liegt, und nur ohne solchen Ort das Ziel des Auftrags. Die Alte Werft lag 19° neben der Nase, das Erzfeld 45°. | Funk 251 s: „Kurs auf Alte Werft gesetzt. Jetzt H drücken …“. Bei der Rückkehr nach Heimstatt (Kapitel 1, Schritt 7) lagen sieben Orte innerhalb von 20° um die Nase. | Zeigt die Leiste „Kurs auf X“, setzt N genau X. Der Ort im Fadenkreuz gilt nur, wenn er näher als wenige Grad liegt. |
| 3 | Prolog 5 und 6, nach dem Erzfeld | Das alte Navigationsziel bleibt stehen. Für die Ferrox-Späher (16 km) und die Bastion (29 km) zeigt die Leiste deshalb kein „N · Kurs auf …“, sondern hervorgehoben „H · Kurzsprung → Eisengürtel“: zurück ins Erzfeld. Erst ein N ins Leere löscht das Ziel (ohne Meldung), ein zweites setzt das richtige. | Leiste 425 s und 490 s; N, N bei 499 s und 501 s. [Bild](bilder/neuling-5-spaeher-weit.jpg) | Am Ziel angekommen oder mit neuem Schritt der Geschichte das Navigationsziel löschen. |
| 4 | Prolog 5, „Ferrox-Späher abschießen“ | Die Späher entstehen beim nächsten Frachter, hier 16,8 km entfernt. Achterberg sagt nur „Taste 1 für die Kanonen. Hol sie dir!“. Wer der Marke mit W folgt, fliegt 104 s durch leeren Raum. Im Erzfeld geht kein Kurzsprung („erst aus dem Feld“), und wegen Nr. 3 schlägt die Leiste keinen vor. Der Frachter war bei der Ankunft schon weg. | 380–484 s: 16,0 km bis auf 1,5 km mit 145 m/s. | Die Späher in Sichtweite des Spielers erscheinen lassen (1 bis 2 km). |
| 5 | Prolog 2 und Kapitel 1, Schritt 2 | Nach dem Gespräch zeigt der Wegweiser weiter auf die Figur („◆ ACHTERBERG · 22 m“, später „RIKA TAMM“), obwohl der Auftrag „Geh an Bord deiner Milan“ heißt. Zum Schiff führt keine Marke. Achterberg sagt „Hier drüben, bei deiner Milan“ und steht 65 m von ihr entfernt; das Schiff ist von dort ein kleiner dunkler Umriss am anderen Ende der Halle, sein Name erscheint erst ab 26 m. | [Bild](bilder/neuling-1-wegweiser.jpg) | Nach dem Gespräch den Wegweiser auf das eigene Schiff legen. Achterberg näher ans Schiff stellen oder den Satz ändern. |
| 6 | Kapitel 1, Schritt 7, Rückflug | Der Kurzsprung vom Tor Sonnenfeld zur Bastion (50 km) endete nach 10 s mit „Treffer: Schnellflug beendet“: Der Autopilot flog 2,6 km vom Tor entfernt in den Frachter „Möwe“. Schild von 45 auf 8. Frachter und Kurzsprung nutzen dieselbe Gerade zwischen Tor und Bastion. | 1049–1060 s. [Bild](bilder/neuling-6-kurzsprung-frachter.jpg) | Der Autopilot weicht Verkehr aus, oder der Kurzsprung startet nicht, solange ein Schiff in der Bahn liegt. |
| 7 | Prolog 7, Rückweg zur Vereidigung | Hinauf reicht ein E („Aufzug · Deck 3“). Hinunter heißt der Aufzug „Hangarbuchten“ und öffnet eine ganze Seite „QUARTIER · BASTION“ mit Einladungen und Mitfliegen für den Mehrspieler. Der Neuling muss darin den Knopf „In meine Hangarbucht“ finden. | Terminaltext bei 652 s. | Ist niemand eingeladen und keine Einladung offen, fährt E direkt in die eigene Bucht. |

### Kleinigkeiten

| Nr. | Schritt | Was passiert ist | Vorschlag |
|---|---|---|---|
| 8 | Prolog 4 | Das Erzfeld liegt 21,6 km vom Start. Achterberg erklärt Scanner und Laser, nicht den Weg dorthin. Die Hilfe kommt nur über Leiste und Funk (N, dann H). Mit W allein wären es gut 2,5 Minuten. [Bild](bilder/neuling-2-erzfeld-weit.jpg) | Achterberg einen Satz zum Kurzsprung geben. |
| 9 | Prolog 3 | „W gibt Schub, mit der Maus lenkst du“ kommt 6,7 s nach dem Start, hinter Brummers Zeile. Das Schiff verlässt den Hangar mit 140 m/s, die erste Boje war nach 4 s durchflogen. | Achterbergs Satz zuerst, oder langsamer aus dem Hangar. |
| 10 | Prolog 4 | Das Ziel heißt im Auftrag „Eisenerzfeld“, im Funk und als Navigationsziel „Eisengürtel“. Beide Marken stehen übereinander. Die Scan-Schilder nennen „FE“ und „CU“, der Auftrag „Eisenerz“. [Bild](bilder/neuling-3-scan.jpg) | Ein Name. Scan-Schild des gesuchten Erzes hervorheben. |
| 11 | Prolog 5 | Der Notruf steht unter dem Namen „Frachter ‚Kompass‘“, im Text meldet sich „Frachter ‚Morgenrot‘“. Das Navigationsziel heißt „Ferrox-späher“ (kleines s). | Namen aus derselben Quelle nehmen. |
| 12 | Prolog 1 | Achterberg übergibt ein Flottenband „mit Kadettenstatus“. Das Band zeigt „PILOT DER CREW“ und alle neun Bereiche. Unter „Aktueller Auftrag“ steht „Kein Auftrag angenommen“, während der Prolog läuft. Ihre nächste Zeile beginnt, während das Band noch offen ist. | Rang „Kadett“ bis zur Vereidigung, Auftrag der Geschichte im Band zeigen. |
| 13 | Start | Der neue Pilot beginnt mit Hülle 100 von 115, Schild 40 von 45 und 4 Raketen bei 2 Plätzen. Die Startwerte passen nicht zum Milan. | Startwerte aus den Schiffsdaten nehmen. |
| 14 | Prolog 0 bis 2 | Nach dem Melden bleibt „E · Bei Hauptfrau Achterberg melden“ hervorgehoben stehen; E tut dann nichts mehr. | Ansprechpunkt nach dem Gespräch entfernen. |
| 15 | Prolog 3, Kapitel 1 | Direkt nach dem Ablegen steht „[E] An ‚Bastion‘ andocken“ da. Wer E drückt, landet wieder. In Kapitel 1 kommt auf J die Absage „Zu nah an einer Station“; nach 7 s Flug geht es. | Andock-Hinweis einige Sekunden nach dem Ablegen unterdrücken. |
| 16 | Kapitel 1, Schritt 1 | Der Kurzsprung zur Sonnenwacht brauchte 32 s für 4,3 km (133 m/s): Er führt durch das Trümmerfeld und fliegt dort so langsam wie der Manöverflug. Die Leiste hebt ihn trotzdem hervor. | In kleinen Sektoren „Umschalt · Navigationsflug“ vorschlagen. |
| 17 | Kapitel 1, Schritt 3 | Peilpunkt 1 liegt 3,8 km, Peilpunkt 2 nur 1,0 km von der Sonnenwacht. Die Reihenfolge erzwingt den Weg hinaus, zurück und wieder hinaus. | Punkte nach Entfernung ordnen. |
| 18 | Kapitel 1, Schritt 5 | Während des Gefechts meldet der Funk „Fundstück geborgen: Datenkern“ (Zufallsbeute eines Ferrox). Unmittelbar danach soll man den Datenkern des Tors erst bergen. | Beutestück umbenennen. |
| 19 | Kapitel 1, Schritt 5 | Die Ferrox greifen den Tanker „Nordstern“ an, der mitten im Gefecht fliegt. Ein Streuschuss brachte „GRENZWACHT: Sie haben den Frachter ‚Nordstern‘ getroffen … das ist eine Warnung“. Ein zweiter Treffer binnen 25 s macht den Piloten zum Gesuchten. Geschossen hat hier das Zielskript. | In Gefechten der Geschichte keine Fahndung für Streuschüsse. |
| 20 | Kapitel 1, Schritt 6 und 7 | Tamms „Kern gelöst! … Bring ihn zur Bastion, schnell.“ steht 1,2 s, dann verdrängt sie Hollwegs Zeile. Der Auftrag heißt hier „Route gesetzt“, in Schritt 0 „Route steht, J springt“. | Schritt 7 wartet, bis Tamm ausgeredet hat. Gleicher Wortlaut. |
| 21 | Kapitel 1, Schritt 7 | Die Torwache grüßt den Ankommenden mit „an anfliegendes Schiff … Grüßen Sie die Sonnenwacht von uns“. Er kommt gerade von dort. | Eigener Gruß für Ankünfte. |
| 22 | Prolog 6, Handelskontor | Der Wegweiser führt in gerader Linie zum Markt-Tresen, davor steht ein Schautisch. Ein Mensch geht außen herum, das Skript blieb hängen. Der Tresen ist gut zu sehen. [Bild](bilder/neuling-7-markt-tisch.jpg) | Wegpunkt neben den Tisch legen. |
| 23 | Prolog 6 | Nach dem Kurzsprung zur Bastion stand 6 s lang hervorgehoben „Rechtsklick · Rakete abfeuern“ in der Leiste, bei „KEINE FERROX“ im Radar. Worauf die Erfassung lag, habe ich nicht geklärt. | Prüfen. |
| 24 | Hangar | Am Hallenboden flimmern in der Ferne helle Bildpunkte (in drei Bildern zu sehen). Kann am Einzelbild ohne Bewegung liegen; im laufenden Spiel nicht geprüft. | Im sichtbaren Fenster ansehen. |

## Die Gefechte: gemessen, nicht gespielt

- **Prolog, zwei Späher** (je 24 Lebenspunkte): Das Zielskript brauchte 5,3 s und 25 Schuss. Die Späher schossen nicht auf den Spieler, Schild
  blieb bei 45.
- **Kapitel 1, vier Jäger und ein Bomber** (zusammen 340 Lebenspunkte, Kanone 6 Schaden je Treffer, 11 Schuss je Sekunde): Das Zielskript
  brauchte 10,2 s und 90 Schuss, Schaden am Spieler 0. Die Ferrox waren mit dem Tor und dem Tanker beschäftigt.
- **Nachgestellt mit schlechtem Zielen** (dieselben fünf Gegner am selben Ort, außerhalb der Geschichte, Munition 275): Zielfehler 3° und
  langsame Maus: 21 s, 103 Schuss, 12 Schaden. Zielfehler 7° und sehr langsame Maus: 59 s, 89 Schuss, 16 Schaden, Hülle unberührt.
- Daraus: Das Gefecht in Kapitel 1 überfordert einen Neuling nach diesen Zahlen nicht, die Munition reicht. Ob es sich von Hand gut anfühlt
  und ob man die kleinen Ziele trifft, sagen die Zahlen nicht.

## Was gut funktioniert hat

- Der erste Blick im Hangar fällt genau auf Achterberg, mit Namen und Marke; nach 7 m steht „E“ in der Leiste.
- Zu Fuß zum Markt: Begrüßung „Durch die Schleuse an der Rückwand geht es zu den Aufzügen“, Wegweiser „MARKT · ERZ VERKAUFEN · 106 m“ um
  die Ecken bis zum Tresen, Aufzug mit einem Tastendruck. Verkaufen mit zwei Klicks („Alle“, „Abschließen“).
- Der Sprung mit J erklärt sich selbst: „Zu nah an einer Station … Flieg ein Stück hinaus“, dann „Sprungantrieb lädt … Kurs halten“.
- Der Scanner beschriftet jeden Brocken mit Erz und Menge; die Anzeige am Ziel nennt „Eisenerz 68 % · Kupfererz 32 % · Ertrag 16/26 E“.
- Vereidigung und Auswertung beginnen erst beim Ansprechen und laufen sauber durch. Kapitel 1 und 2 kündigen sich mit Titel an.
- Kein Fehler in der Konsole, kein Schritt blieb technisch stehen.

## Zeit und Credits je Schritt

Zeit ist reine Spielzeit der Handlung, ohne meine Denkpausen. Das Skript fliegt und läuft ohne Umwege; ein Mensch braucht länger.

| Abschnitt | Was | Dauer | Credits danach |
|---|---|---|---|
| Vorspann | sechs Tafeln, mit Esc überspringbar | 51 s | 300 |
| Prolog 0–1 | 7 m zu Achterberg, drei Zeilen zuhören, B | 35 s | 300 |
| Prolog 2 | 52 m zum Milan (13,5 s), einsteigen, Start (5,6 s) | 20 s | 300 |
| Prolog 3 | drei Bojen, 1,9 km | 15 s | 300 |
| Prolog 4 | zuhören 18 s, Kurzsprung 17,6 km in 15 s, 1,7 km zum Brocken 12 s, 10 s Abbau bis voll, Abwerfen und zweiter Brocken rund 40 s | 95 s ohne Irrwege, 134 s im Lauf | 300 |
| Prolog 5 | 104 s Anflug, 5 s Gefecht | 122 s | 360 |
| Prolog 6 | Kurzsprung 28,6 km in 17 s, Andocken 16 s, zu Fuß zum Markt 35 s | 90 s | 496 |
| Prolog 7 | zurück in den Hangar 30 s, Szene 52 s | 82 s | 796 |
| Pause | bis „KAPITEL 1“ | 22 s | 796 |
| Kapitel 1, 0 | zuhören, 62 m zum Schiff 17 s, Start, 7 s hinausfliegen, Sprung lädt 6 s | 61 s | 796 |
| Kapitel 1, 1 | Kurzsprung 32 s, Andocken 19 s | 48 s | 796 |
| Kapitel 1, 2 | zu Tamm 4 s, drei Zeilen 29 s, zum Schiff 17 s, Start | 59 s | 796 |
| Kapitel 1, 3 | drei Peilungen, rund 7 km | 70 s | 796 |
| Kapitel 1, 4–5 | 1,3 km Anflug, Gefecht 10 s | 20 s | 976 |
| Kapitel 1, 6 | zuhören, 635 m in den Lichtkern | 17 s | 976 |
| Kapitel 1, 7 | Sprung 15 s, Kurzsprung abgebrochen (10 s), zweiter 26 s für 46 km, Andocken 16 s | rund 70 s | 976 |
| Kapitel 1, 8 | 3 s zu Hollweg, Szene 92 s | 95 s | 2.476 |

- Prolog vom ersten Schritt bis zur Aufnahme: rund 11 Minuten. Kapitel 1: knapp 8 Minuten (`docs/story.md` nennt 20 bis 30).
- Die Spielzeit laut Spielstand lag am Ende von Kapitel 1 bei 16 min 41 s.

### Für Roadmap-Punkt 6 (Verdienst und Preise)

- Einnahmen in 19 Minuten: 2.176 Credits. Davon 1.800 Belohnung der Geschichte (300 und 1.500), 240 Kopfgeld (zwei Späher je 30, Kapitel-1-Gefecht 180),
  136 für 10 Eisenerz (Ankauf 14, der Preis fiel beim Verkauf leicht).
- Unverkauft im Gepäck: 1 Datenkern (Listenwert 350), 3 Ferrox-Schrott (Ankauf Bastion 59 je Stück). In den nachgestellten Gefechten fiel
  außerdem ein Ferrox-Relikt (Listenwert 1.400): ein Zufallsfund, der mehr wert ist als alles andere zusammen außer der Kapitelbelohnung.
- Ein voller Frachtraum des Milan bringt 136 Credits. Hin und zurück mit Kurzsprung, Abbau, Andocken und Weg zum Tresen dauert das rund
  2,5 Minuten: etwa 55 Credits je Minute. Am 18.11. lag der Bergbau bei 370 je Minute, damals mit einem größeren Frachtraum.
- Nach Kapitel 1 reicht das Geld für die Dohle (1.500). Für die Elster (3.200) fehlen 724.
- Nach Kapitel 1: Hülle 98,6 von 115, Munition 185 von 300. Auf Reparatur und Nachladen weist nichts hin, außer der Rufmeldung „Service −4 %“.
