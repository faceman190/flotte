# Einstieg: Wegweiser zu Fuß und Hilfe beim Reisen

Stand 26.11.2026. Anlass: Beim Spieltest mit Freunden fand einer Ratsherr Hollweg in der Bastion nicht, ein anderer kam im All mit Reiseflug
und Kurzsprung nicht zurecht.

## Wegweiser zu Fuß (`interior.ts`, `deck.ts`, `wegweiser.ts`)

- In Stationen zeigt eine Marke mit Entfernung den Weg, außerhalb des Bildes ein Pfeil oben in der Mitte. Ziele, in dieser Reihenfolge:
  Figuren der Geschichte (stehen meist im Hangar), das Ziel des aktuellen Schritts (`walk` am Schritt, z. B. der Markt-Tresen im Prolog),
  die Abgabe einer erledigten Stationsaufgabe (`aufgabeAbgabe`).
- Auf dem Deck führt der Pfeil um Ecken: `Deck.route(x, z, tx, tz)` gibt den nächsten Wegpunkt und die Weglänge. Rundhalle: aus Buchten und
  Flügeln erst in die Halle, zwischen Halle und Hangar durch den Korridor. Raster-Decks (Eisenkrone, Pumpwerk): Breitensuche durch Zellen und Türen.
- Nah und sichtbar (unter 14 m) reicht der Name über der Figur; die Marke verschwindet.
- Prüfen: `T.INT.walkGoalDebug()` im Testfenster (scripts/probelauf.js).

## Reisen im All (`schnellflug.ts`, `ui/controls.ts`, `main.ts`)

- **N ohne Ort im Fadenkreuz** setzt Kurs auf das Ziel des Auftrags (`goalNav`: Geschichte, dann Stationsaufgabe, dann Auftrag; liegt die
  Marke an einer Station, ist die Station das Ziel). Danach sagt der Funk einmal, wie es weitergeht (bis der Schnellflug einmal benutzt wurde).
- **Steuerungsleiste:** Ist das Ziel weit weg und kein Kurs gesetzt, steht „N · Kurs auf …“ hervorgehoben da. Mit Kurs „H · Kurzsprung → …“;
  geht er gerade nicht, steht der Grund dabei (`sfBlock`: Gefecht, Feld, Station). „Umschalt · Navigationsflug“ (damals „Reiseflug“) bleibt stehen, solange ein Ziel
  weiter als 1,5 km entfernt ist (vorher nur in den ersten zehn Spielminuten).
- **J** schaltet den Navigationsflug selbst ein (vorher: Absage „nur im Reiseflug“). Die Auftragszeile „Springe ins …“ sagt jetzt „J springt“.
- **Esc → Steuerung** beginnt mit einem Absatz „Reisen im All, drei Stufen“.

## Navigationsflug und Stationsmarken (28.11.2026, `ui/hud.ts`, `ui/controls.ts`)

Wunsch von Face: Die Marken der Stationen sollen nur im Reisemodus erscheinen; der Reiseflug heißt seitdem **Navigationsflug**
(Umschalt, Code weiter `G.cruise`).

- Im normalen Flug (Manöverflug) zeichnet das HUD keine Stations- und Ortsmarken (Raute, Quadrat) und keinen Randpfeil zum Heimathafen mehr.
  Im Navigationsflug und im Schnellflug (`navMarken()` in `hud.ts`) stehen sie wie vorher da.
- Immer sichtbar bleiben: das gesetzte Navigationsziel (N, Sektorkarte, Kurs auf den Auftrag) samt Name und Klammern, die Marken der Aufträge
  und der Geschichte, Sprungtore, die Anflugzone zum Planeten, der Andockrahmen „ANDOCKEN“ unter 900 m und mit **Alt** alle Namen.
  So funktionieren die Reisehilfen aus dem Spieltest (N → H, „Kurs auf …“) unverändert.
- Die Steuerungsleiste zeigt „Umschalt · Navigationsflug: Stationsmarken, schneller“ jetzt auch, solange kein Navigationsziel gesetzt ist
  (nicht im Gefecht, nicht am Dock); im Navigationsflug „Umschalt · Navigationsflug aus“.
- HUD: Der Modus steht seit 1.12.2026 als Wort und Farbe am Fadenkreuz und in der Modusreihe unten (siehe [flughud.md](flughud.md));
  Cockpit weiter „NAV“ / „NAVIGATION“.
- Das Radar zeigt die Stationen bewusst immer (so von Face bestätigt, 28.11.2026).

## Spieltest zu zweit (01.12.2026)

Rückmeldungen des Nutzers aus einem Abend mit einem Freund, und was daraus wurde. Stand: auf test, nicht veröffentlicht.

| Rückmeldung | Ursache | Lösung | Geprüft |
|---|---|---|---|
| Schiffe stehen im Hangar zu tief oder zu hoch | Die Standhöhe wurde am Modell gemessen, wie es gerade dastand: Fahrwerk noch eingezogen → bis 1,9 m zu tief (Möwe), Rampe offen → bis 2,2 m zu hoch (Möwe; Harpyie 1,1 m, Milan 1,4 m zu tief) | `inStandlage()` in `gltfShips.ts` stellt das Modell zum Messen kurz in die Standlage (Fahrwerk aus, Rampen, Luken, Leiter zu); `measure()` in `interior.ts` misst nur noch so | Messung an neun Schiffen in drei Zuständen: immer derselbe Wert; Bilder von Möwe und Harpyie im Hangar |
| Schüsse und Einschläge der Mitspieler am Planeten sieht und hört man nicht | Übertragen wurde nur die Schussbewegung der Figur | Koop-Meldung `fs` aus `fieldfight.ts`: Start und Ende jeder Kugel, Trefferart, Waffe. Empfänger zeichnen Leuchtspur und Einschlag und spielen den Schuss nach Entfernung leiser (bis 280 m); Granatwerfer-Geschosse fliegen ohne Schaden mit. Felder der Meldung dürfen nicht `k` oder `t` heißen (Art der Meldung) | Meldung im Testfenster zu Fuß empfangen, kein Fehler; die Leuchtspur ist zu kurz für ein Einzelbild, mit zwei Spielern nicht angesehen |
| Frachtraum des Milan auf 20 | – | `ships.ts`. Das Frachtfach im Modell zeigt weiter eine Kiste | Anzeige 0/20 |
| Auftrag nennt „Schmelzwerk Zwölf“, der Spieler weiß nicht, wo das ist | Der Auftrag der Geschichte nannte nur den Sektor; im Zielsektor gab es keinen Hinweis auf den Planeten | Zielführung in `hud.ts` (`wegSub`, `anflugSub`): unter jedem Auftrag der nächste Schritt mit Taste („Weg nach Kupferbucht: 2 Sprünge, zuerst nach Neuhafen · J springt“, im Zielsektor „Anflugpunkt von Brocken · 7,8 km · N setzt Kurs, H springt hin …“). `goalNav()` liefert den Anflugpunkt, wenn der Schritt eine Landung verlangt (`storyWillLanden()` liest das aus der offenen Zeile: „landen“ oder „Orbit“) oder ein Lieferauftrag zur Basis auf dem Planeten führt | Kapitel 3 Schritt 6 in Heimstatt und Kupferbucht |
| Navigationsflug: überlappende Ziele, unübersichtlich | Namen standen für alles näher als 6 km, Schilder der Randpfeile zählten nicht als belegt, Pflichtschilder legten sich übereinander, Ziel und Auftragsmarke am selben Ort bekamen zwei Schilder | `hud.ts`: Namen ohne Zutun nur für die drei nächsten Orte; Marken, die im Bild aufeinander liegen, teilen sich ein Schild („+2“); Pflichtschilder suchen weiter oben und unten Platz; kein zweites Zielschild neben der Auftragsmarke | ein Bild im Navigationsflug an der Bastion |
| Mit N die Bastion markiert, und die Rakete erfasst etwas | Die Zieldrohnen der Akademie standen bis zum ersten Besuch des Übungsgeländes rechnerisch im Ursprung des Sektors, also in der Bastion. Mit N hatte es nichts zu tun | `placeDrone()` in `akademie.ts` setzt die Lage sofort | Anflug auf die Bastion: keine Erfassung mehr (vorher bei 1,4 km) |
| Handel zwischen Spielern sehr umständlich | Anfrage, Annahme, zwei Angebote, zwei Bestätigungen, nur in derselben Station | „Geben“ (`trade.ts`, Flottenband → Handel, zu Fuß `T` bei einem Piloten): Pilot wählen, Menge wählen, abgeben, ohne Ja der Gegenseite. Erlaubt in derselben Station, an Bord desselben Schiffs oder näher als 1 km (`nahePiloten()` in `net.ts`). Ablauf über Koop-Meldungen `gf`/`gk`: Der Empfänger bucht, was Platz hat, erst danach bucht der Geber genau das ab; ohne Antwort binnen 6 s bleibt alles beim Geber. Server unverändert. Der Tausch mit beidseitiger Bestätigung bleibt | zwei Fenster gegen lokalen Server: 9 Eisenerz, 4 Kupfererz, 250 Cr kamen an und wurden beim Geber abgebucht. Das Fenster im Flottenband habe ich nicht angesehen |
