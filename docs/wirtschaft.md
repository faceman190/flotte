# Verdienst und Preise

Gemessen am 21. und 22. Dezember 2026 (Roadmap Punkt 6) mit `scripts/verdienst.js`. Ein Testpilot fliegt mit der echten Spielphysik im Testfenster,
baut ab, kämpft, nimmt Missionen an, dockt und verkauft.

## So sind die Zahlen zu lesen

- **Credits je Minute Spielzeit** für den ganzen Kreislauf: ablegen, hinfliegen, arbeiten, zurück, andocken, verkaufen.
- **Der Testpilot fliegt besser als ein Mensch.** Er zielt genau, sucht nie und macht keine Pause. Im Neulings-Lauf vom 1. Dezember waren es mit dem Milan
  55 Credits je Minute (`neuling-lauf.md`, kleiner Frachtraum, nur Eisen), hier rund 220. Die Zahlen taugen zum Vergleich der Tätigkeiten, nicht als Vorhersage
  für einen Spieler.
- **Angenommen, nicht gemessen:** 35 bis 45 s zu Fuß und am Terminal je Halt, 38 Credits je Schrott, 45 % des Werts für Fundstücke.
- **Streuung:** je Zeile ein bis drei Läufe. Zwei gleiche Läufe lagen um bis zu ein Fünftel auseinander, bei Gefechten mehr.
- Beim Bergbau sind 2 Credits je verlorenem Hüllenpunkt für die Reparatur abgezogen, bei Kampf und Missionen nichts.
- Alles ohne Ruf, Schiffsausbau und Ausrüstung. Der Handel ist mit den Preisfunktionen des Spiels gerechnet, nicht geflogen.

## Credits je Minute

„Nah“ nimmt immer den nächsten Brocken, „wertvoll“ sucht nach dem Scan die teuersten aus. Fünf Fuhren hintereinander im selben Feld, Barren geschmolzen.

| Bergbau | Gefahr | vorher nah / wertvoll | jetzt nah / wertvoll |
|---|---|---|---|
| Milan, Eisenkrone | 0 | 195 / 241 | 196 / 248 |
| Dohle, Eisenkrone | 0 | 331 / 441 | 368 / 384 |
| Elster, Eisenkrone | 0 | 450 / 553 | 527 / 649 |
| Elster, Sonnenwacht | 0 | 585 / 631 | 587 / 599 |
| Milan, Splitter-Mine | 3 | 319 / 1.149 | 343 / 507 |
| Elster, Splitter-Mine | 3 | 657 / 1.770 | 1.078 / 1.110 |
| Elster, Tess-Vorposten und Grauzone | 3 | 1.827 / 2.327 | 1.244 / 1.768 |
| Pfeil, Splitter-Mine | 3 | 1.264 / 1.407 | 1.647 / 2.119 |

| Freie Jagd (12 min, ohne Mission) | Gefahr | vorher | jetzt | Hinweis |
|---|---|---|---|---|
| Milan, Neuhafen | 1 | 22 | 67 | 11 der 12 Minuten kein Gegner in der Nähe |
| Milan, Rotfels | 2 | 118 | 286 | |
| Milan, Splitter | 3 | 233 | 287 | |
| Würger, Splitter | 3 | 264 | 367 | |
| Würger, Schwarzglas | 4 | 468 | 749 | |
| Würger, Kristallbruch | 5 | 621 | 918 | Der Testpilot verlor sechs- bis siebenmal die ganze Hülle. Allein kaum zu halten. |

| Missionen (jetzt, geflogen, mit Kopfgeld) | Läufe | Credits je Minute |
|---|---|---|
| Milan, Bergung, Platz 1 | 3 | 226 |
| Milan, Vermessung, Platz 1 | 3 | 351 |
| Milan, Säuberung, Platz 1 | 3 | 444 |
| Würger, Säuberung, Platz 2 | 2 | 729 |
| Würger, Bergung, Platz 3 | 2 | 633 (Hülle mehrfach verloren) |
| Würger, Säuberung, Platz 3 | 2 | 1.763 (1.087 in der Grauzone, 2.832 im Ferrox-Kern) |

| Handel im Dauerbetrieb (beste Route) | vorher | jetzt |
|---|---|---|
| Milan, 20 Fracht, 2.000 Credits Einsatz | 14 | 130 |
| Dohle, 60 Fracht, 4.000 Credits Einsatz | 13 | 242 |
| 110 Fracht | 13 | 513 |
| Kormoran, 150 Fracht | 13 | 557 |
| 260 Fracht | 13 | 550 |
| Wisent, 340 Fracht | 13 | 596 (erste Fahrt 1.211) |

Beste Routen: Titanbarren von der Splitter-Mine zur Lichtwall-Werft, Zellen und Kupferbarren von der Eisenkrone zur Splitter-Mine.

**Lieferaufträge und Aufgaben** (Lohn aus vielen Angeboten gemittelt, nicht geflogen): Lieferaufträge zahlen rund 1.180 bis 1.380 Credits für Ware im Marktwert von
etwa 700. Stationsaufgaben zahlen 520 bis 1.200 (20 Minuten Pause je Figur), Bodenaufgaben 930 bis 1.540 (8 Minuten Pause). Sie sind ein guter Zuverdienst,
aber durch die Pausen keine Dauerquelle.

## Minuten bis zu jedem Schiff

Reine Bergbauzeit des Testpiloten bei jeweils dem Mittel aus „nah“ und „wertvoll“. Dohle und Elster mit dem Milan ab Eisenkrone (222 je Minute), alles Weitere mit der
Elster. Ohne Geschichte (Kapitel 1 bis 5 zahlen zusammen gut 18.000 Credits), Reparatur und Munition. Wer halb so schnell verdient, braucht doppelt so lang.

| Schiff | Preis | Heimstatt, vorher → jetzt | Splitter, vorher → jetzt | Grauzone, vorher → jetzt |
|---|---|---|---|---|
| Dohle | 1.500 | 7 → 7 (Milan) | | |
| Elster | 3.200 | 15 → 14 (Milan) | | |
| Kranich | 14.500 | 29 → 25 | 12 → 13 | 7 → 10 |
| Würger | 16.000 | 32 → 27 | 13 → 15 | 8 → 11 |
| Kormoran | 26.000 | 52 → 44 | 21 → 24 | 13 → 17 |
| Möwe | 30.500 | 61 → 52 | 25 → 28 | 15 → 20 |
| Harpyie | 38.000 | 76 → 65 | 31 → 35 | 18 → 25 |
| Pfeil | 45.000 | 90 → 77 | 37 → 41 | 22 → 30 |
| Vesper | 52.000 | 104 → 88 | 43 → 48 | 25 → 35 |
| Wisent | 68.000 | 136 → 116 | 56 → 62 | 33 → 45 |

Die Schiffspreise sind unverändert. Würger, Kormoran, Pfeil und Wisent brauchen zusätzlich einen Rang.

## Ausreißer und was sich geändert hat

| Befund | Änderung | Datei |
|---|---|---|
| Ganze Iridiumbrocken im Splittergürtel: eine Fuhre der Elster brachte bis zu 8.300 Credits, im Einzelversuch 9.200 | Außerhalb des Ferrox-Gebiets ist Iridium nur noch Beimischung, höchstens 10 % eines Brockens | `world.ts`, `makeComp` |
| Ferrit und Iridium ließen sich in Mengen fast ohne Preisverfall verkaufen | Roherz über 40 Credits sättigt den Markt entsprechend schneller (Ferrit 1,4 %, Iridium 2,4 % je Einheit statt 0,6 %) | `economy.ts`, `satStep` |
| Handel lohnte nie: 14 Credits je Minute, gleich mit welchem Frachter | Barren und Zellen: 6 % statt 20 % Aufschlag beim Einkauf, der Preis gibt kaum noch nach (0,025 % je Einheit) | `economy.ts` |
| Freie Jagd brachte im selben Sektor weit weniger als Bergbau | Kopfgeld verdoppelt: Jäger 60, Bomber 180. Bienenstock 1.500 statt 600 | `combat.ts`, `BOUNTY` |
| Säuberungen schickten Piloten nach Neuhafen und Kupferbucht, wo kaum Ferrox sind | Säuberungen nur noch in Sektoren ab Gefahr 2 | `missions.ts` |
| Mit vollem Gildenbonus kaufte eine Station Roherz 1 Credit teurer an, als sie es verkaufte (die Lücke bestand schon vorher) | Der Ankauf bleibt immer unter dem Einkaufspreis derselben Station | `economy.ts`, `unitPrice` |

Die Barrenpreise heben auch den Bergbau, weil geschmolzenes Erz jetzt seinen Preis hält. Darum stieg die Elster an der Splitter-Mine bei „nah“ und fiel bei „wertvoll“.

**Kreisprobe:** An derselben Station Erz kaufen, schmelzen und verkaufen bringt nur am Schmelzwerk Zwölf (3 Erz zu 2 Barren) etwas, höchstens 67 Credits je Minute und
Ware mit allen Boni (vorher 57), also weniger als jeder Bergbau.

## Offen

- Das Ferrox-Gebiet bleibt mit der Elster gut zweieinhalbmal so einträglich wie Heimstatt. Der Testpilot nahm dort kaum Schaden. Ob das für Menschen auch gilt, zeigt erst ein Spieltest.
- Den Bienenstock schafft der Testpilot nicht allein (er verlor in drei Minuten zehnmal die Hülle). Ob rund 14.500 Credits Missionslohn dafür passen, ist nicht gemessen.
- Bodenaufgaben, Rover-Bergbau und Lieferaufträge sind nicht geflogen worden.
- Online teilen sich alle Piloten einen Markt. Wie schnell teures Erz dort mit mehreren Piloten sättigt, ist nicht gemessen.

## Nachmessen

Dev-Server starten, http://localhost:5179/ im **eigenen Testfenster** öffnen (das Skript schaltet das Speichern ab), bis zum Menü warten, dann in der Konsole:

```js
(0, eval)((await import('/scripts/verdienst.js?raw&x=' + Date.now())).default); await __V.start();
__V.reihe('test', [
  () => __V.schicht({ cls: 'elster', sektor: 'splitter', station: 'splittermine', feld: 0, fuss: 35, fuhren: 5, schmelzen: true, wahl: 'nah' }),
  () => __V.kampf({ cls: 'milan', sektor: 'rotfels', min: 12 }),
  () => __V.mission({ cls: 'milan', sektor: 'rotfels', station: 'rotrelais', platz: 0, typ: 'jagd', nr: 0 }),
]);
while (await __V.weiter(20000) !== 'fertig'); __V.res.test
__V.handel(340)      // beste Routen für 340 Fracht, sofort
```

Feld in einem Nachbarsektor: `feldSektor: 'grauzone', feld: 1` zusammen mit `sektor: 'schlacke', station: 'tess'`.
