# Weltleben im All (seit 2026-11-20, Testserver)

Code: `src/game/weltLeben.ts` (Funk, Schürfer, Frachtkisten, Notrufe), Liegeplätze im Verkehr `src/game/npc.ts`. Aufgerufen aus `main.ts`
(`initWeltLeben` bei jedem Sektoraufbau neben `initTraffic`, `updateWeltLeben` jedes Bild nach `updateTraffic`).

## Frachter legen außen an (seit 2026-12-02)
- Jeder ankommende Frachter fliegt an einen **Liegeplatz** außen an der Station: seitlich und hinter der Ausflugrichtung des Hangartors
  (115° und 155° zu beiden Seiten), R + 260 m vom Mittelpunkt. Dort liegt er 50 bis 120 s und fliegt dann zu einem Tor.
- Höchstens zwei Frachter je Station (Anflug und Liegen zusammen). Ist nirgends ein Platz frei, fliegt ein neuer Frachter von Tor zu Tor durch.
- **Sperrzonen** (Kugeln, um die der Verkehr herumfliegt): jede Station (R + 150 m), ihre Startschneise (zwei Kugeln von 380 m vor dem
  Hangartor, bis gut 1,5 km hinaus) und was die Geschichte meldet (`verkehrSperre` in `npc.ts`). Im Prolog meldet `story.ts` bis zum Ende
  von Schritt 3 die drei Übungsbojen und die Mitte zwischen je zweien (je 420 m).
- Ausweichen: Der Frachter zielt auf den Rand der nächsten Kugel, die sein gerader Weg schneidet. Überlappen Kugeln, nimmt er den nächsten
  freien Randpunkt rund um seinen Weg. Wer in einer Kugel steckt, fliegt zuerst hinaus. Frachter halten untereinander Abstand.
- Schiffe der Geschichte (Kapitel 4 und 5) fliegen wie bisher.
- **Vorher (20.11. bis 2.12.2026):** Frachter flogen einen Punkt 700 m vor dem Hangartor an und dann durchs Tor in den Hangar; nach 60 bis
  150 s legten sie durchs Tor wieder ab. Der Punkt lag in der Startschneise des Piloten, im Prolog 200 m vor der ersten Übungsboje, und die
  Frachter flogen durch den Hangar, in dem der Pilot steht oder abhebt. Das Ereignis `k` für Mitspieler wird nicht mehr gesendet.
- Nicht dazu gehört die Flotte aus Kapitel 5: Die acht Kolonieschiffe und die Anna liegen nach der Schlacht fest vor Anker (1,5 bis 2,5 km
  von der Bastion, `SLOTS` in `chapter5.ts`). Das ist Kulisse der Geschichte, kein Verkehr.

## Funk im Hintergrund
- Alle 55 bis 100 s eine Zeile im Funkfeld, nur im Flug, nicht im Ferrox-Gebiet, nicht bei Ferrox im Umkreis von 3 km, nicht während
  die Geschichte spricht. In Heimstatt spricht Lotse Brummer, sonst die Station.
- Arten: Freigabe für einen Frachter, der gerade an seinen Liegeplatz geht (mit Antwort), Abflug, Gespräch zweier Frachter, Patrouille,
  Schürfer, Angebot des Marktes (echte Ware unter dem Grundpreis, echter Preis), Leitstelle an alle. Alles mit den Namen der Schiffe,
  die gerade im Sektor fliegen.

## Schürfer
- Zwei Elster (Kernsektoren) bzw. eine (Grenze) arbeiten an großen Brocken der Felder: orangefarbener Strahl, Glutpunkt am Gestein,
  Splitter. Alle 50 bis 110 s ziehen sie zum nächsten Brocken. Nur Kulisse: kein Treffer, kein Netz, jeder Spieler hat eigene.

## Treibende Frachtkiste
- Alle 5 bis 9 Minuten (60 %) meldet die Station eine verlorene Kiste „zwischen dem Tor nach … und …“, mit blinkendem Licht weithin sichtbar.
  Auf 60 m heran: Die Ladung (drei Packen raffinierte Ware oder Erz, je 2 bis 6) schwebt heraus und wird wie Beute eingesammelt. 10 Minuten.

## Notruf
- Alle 7 bis 13 Minuten (50 %, nur ohne Ferrox im Sektor, nur ab Gefahr 1, nie in Heimstatt): Drei Ferrox (vier ab Gefahr 3) fallen über
  einen Frachter im Umkreis von 9 km her, Funk „NOTRUF“. Sind die Angreifer weg und der Pilot war in der Nähe (4 km): 350 bis 700 Credits
  und 12 Ruf bei der Fraktion der Station. Geht der Frachter verloren, meldet es die Leitstelle wie bisher.

## Geprüft
- Neuhafen im Testfenster, 26 Minuten Spielzeit: ganzer Kreislauf Anflug → Tor → Hangar → Ablegen → Sprung bei elf Frachtern, Funkzeilen
  aller Arten, Kistenmeldung; Kiste geborgen (13 Teile), Notruf mit Dank und 360 Credits; Bild vom Schürfer mit Strahl.
- Liegeplätze (2.12.2026), im Testfenster ohne Bild gerechnet: Heimstatt 15 Minuten im Prolog (32 Frachter angelegt, 31 gesprungen, keiner
  mehr als 60 m in einer Sperrzone, keiner hängt, höchstens zwei je Station); 24 Frachter quer durch die Bastion geschickt (alle kommen an,
  keiner in einer Sperrzone); Neuhafen 10 Minuten (8 angelegt, 17 gesprungen).
- Nicht geprüft: von Hand geflogen (nur gesetzte Positionen), Mitspieler, die Bastion in Heimstatt (großer Sektor, Schnellflug der Frachter).
