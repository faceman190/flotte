# Flug-HUD: Tempo, Modus und Bestand am Fadenkreuz

Stand 1.12.2026. Anlass (Face): „Das komplette UI im Fliegen ist noch nicht perfekt. Man erkennt immer schlecht, in welchem Modus man ist,
wie man umschaltet, wie schnell man fliegt, Bestand der Raketen, Munition usw.“ Zwei Entwürfe als Zeichnung, dazu ein Vergleich mit anderen
Weltraumspielen; gebaut ist der zweite Entwurf („Blick bleibt in der Mitte“). Aus dem Vergleich stammen nur die Mittel (Modus als Wort an der
Tempoanzeige, Werte als Bögen am Fadenkreuz, eine feste Zeile für Hinweis und Warnung, Flugmodi als Reihe mit Tasten, Werkzeuge als Plätze
mit Ring) – Formen und Anordnung sind eigene, kein Nachbau eines bestimmten Spiels.

![Manöverflug](bilder/flughud-manoever.jpg)

## Was wo steht (`src/ui/hud.ts`)

| Ort | Inhalt | Funktion |
|---|---|---|
| links am Fadenkreuz | Tempo als Bogen (voll = Höchsttempo des Modus), Zahl, Einheit mit Höchsttempo, Modus als Wort; über Planeten die Höhe | `drawFlugKranz` |
| rechts am Fadenkreuz | Schild (äußerer Bogen) und Hülle (innerer Bogen) mit Zahl, darunter das gewählte Werkzeug mit Bestand (Kanonen: Schuss, Laser: Hitze, Ladung: Stück); beim Laser darunter die Angaben zum Asteroiden | `drawFlugKranz`, `drawLaserReticle` |
| unter dem Fadenkreuz | genau eine Hinweiszeile; bei Ladevorgängen füllt sich die Fläche. Seit 2.12.2026 steht hier auch „E · Andocken“ (siehe unten) | `flugHinweis`, `aufforderung` |
| unten Mitte | Modusreihe: Manöver · Umschalt Navigation · H Schnellflug · J Sprung | `drawModusReihe` |
| unten rechts | Werkzeugplätze 1 Kanonen, 2 Laser, 3 Ladung, 4 Drohnen mit Ring (Bestand oder Hitze), darunter Raketen als Striche und Fracht mit Farbstreifen; seit 2.12.2026 auf einer Glasfläche | `drawShipPanel` |
| oben links, unter der Mehrspieler-Zeile | Radar auf einer Glasfläche (seit 2.12.2026, vorher unten in der Mitte) | `drawRadar` |

Der frühere Schiffsring unten rechts (Schild, Hülle, Schattenriss) und die Tempozeile unten in der Mitte (`#speed`) sind entfallen;
ihre Angaben stehen jetzt am Fadenkreuz.

## Stil (zweite Fassung vom selben Tag)

Rückmeldung von Face zur ersten Fassung: „Es schaut so alt aus, nicht modern.“ Ursachen: Schreibmaschinenschrift (Share Tech Mono) in
Großbuchstaben für alles, eckige Kästen mit Rahmen und gestrichelten Linien, dicke Bögen, harter Schlagschatten unter der Schrift.
Dieselbe Rückmeldung gab es schon zur Schiffsanzeige vor Alpha 1.51 („schlichter, nicht so altmodisch“) – für künftige HUD-Teile gilt
deshalb dieser Stil:

- **Schrift:** Zahlen in Rajdhani (`F_ZAHL`), Marken klein, gesperrt und in Großbuchstaben in Saira Condensed (`F_MARKE`), Sätze in
  normaler Schreibung in IBM Plex Sans (`F_TEXT`). In `hud.ts` gibt es keine Share Tech Mono mehr (auch Kompass, Radar und Marken).
- **Linien:** dünne Bögen (Spur 1,2 px, gefüllter Teil 2 bis 3 px) mit weichem Schein statt dicker Balken; feine Teilstriche.
- **Flächen:** abgerundet und halbtransparent (`FLAECHE`), höchstens eine hauchdünne Kante; nichts Gestricheltes. Gesperrtes ist blass.
- **Tasten:** kleine Tastenkappen (`kappe`), nicht „H · Text“.
- **Rangordnung:** Wert groß und hell, Marke klein und matt; Farbe nur für Modus und Warnung.
- **Lesbarkeit:** weicher dunkler Saum um die Schrift (`schrift`), in der Cockpit-Sicht eine abgerundete dunkle Unterlage.

## Farben der Flugmodi (`MODUS`)

| Modus | Farbe | Wann |
|---|---|---|
| Manöver | Bernstein `#ffcf70` | normaler Flug |
| Navigation | Blau `#6cc4ff` | `G.cruise` (Umschalt) |
| Schnellflug / Kurzsprung | Türkis `#7ff0cf` | `SF.phase` lädt oder fliegt (H) |
| Sprung | Violett `#c4adff` | `G.jd` lädt (J) |

Die Farbe trägt Fadenkreuz, Tempobogen, die Modusmarke unter dem Tempo und den aktiven Platz der Modusreihe; die Tempozahl bleibt weiß. Bei einem Treffer wird das Fadenkreuz
wie bisher kurz rot.

## Hinweiszeile: Rangfolge

Es steht immer nur eine Sache da. Von oben nach unten, das erste Zutreffende gewinnt:

1. „Klick ins Bild, um zu steuern“ (Maus nicht gefangen, direkte Lenkung)
2. Sprung lädt: Ziel, Restzeit, „J bricht ab“; die Fläche füllt sich mit dem Ladestand
3. Kurzsprung oder Schnellflug lädt (Fläche füllt sich) bzw. läuft (Ziel und Restzeit)
4. Warnungen: Hülle kritisch (unter 25 %), Laser überhitzt, Schild aus, danach Ziel erfasst · Rechtsklick: Rakete, Munition leer, Frachtraum voll
5. die nächste sinnvolle Taste: die erste hervorgehobene Zeile der Steuerungsleiste (`hauptZeile` aus `controls.ts`), z. B.
   „H · Kurzsprung → Bastion“, „N · Kurs auf … setzen“, „E · Andocken“, „Klick halten · Abbauen“

## Modusreihe

Die Reihe ist eine abgerundete Fläche; der laufende Modus ist darin in seiner Farbe gefüllt. Was gerade nicht geht, ist blass, der Grund steht in einer Zeile darunter:
beim Schnellflug der Text aus `sfBlock()` („erst weg von der Station“ …), über Planeten „nur im All“, beim Sprung „keine Route gesetzt
(Karte: M)“.

## Steuerungsleiste links (`controls.ts`)

In den ersten zehn Spielminuten (`fresh()`) bleibt die Liste vollständig. Danach entfallen die Zeilen, die das HUD selbst zeigt
(H, J, N, Umschalt, Rechtsklick) und die Zeile, die gerade in der Hinweiszeile steht.

## Aufgaben, Funk und Steuerung im selben Stil (2.12.2026)

Wunsch des Nutzers: „Mit der Anzeige in der Mitte, Flugmodus usw. bin ich eher zufrieden. Jetzt noch oben rechts die Notifications
überarbeiten und unten links die Steuerung.“ Beides ist HTML (`index.html`, `style.css`), nicht gezeichnet. Es folgt jetzt dem Stil
der Mitte: abgerundete, halbtransparente Flächen ohne Rahmen und ohne Eckschnitt; Marken in Saira Condensed, Sätze in IBM Plex Sans.

- **Aufgaben** (`#objBox` im Flug, `#storyObj` zu Fuß, Klasse `.holo`): Titel als kleine gesperrte Marke mit bernsteinfarbenem Strich,
  Zeilen mit Ring, erledigte mit grünem Punkt und matter Schrift.
- **Funk** (`.rl`, `radio.ts`): eine Fläche je Meldung, links ein Strich in der Farbe des Sprechers (`--c`), Name als Marke.
  Neue Meldungen leuchten kurz auf, ältere treten schrittweise zurück (80, 62, 46 % Deckkraft).
- **Steuerung** (`#ctrlP`, `controls.ts`): Tastenkappen wie in der Hinweiszeile, in einem gemeinsamen Raster (Kappen rechtsbündig an
  den Texten, Texte in einer Flucht). Was jetzt geht, hat eine helle, gefüllte Kappe. In Fenstern unter 1250 px Breite rückt die Liste
  im Flug über die Modusreihe; vorher lag sie dort auf dem Platz „Manöver“.
- Inhalte und Regeln (welche Zeilen wann erscheinen) sind unverändert.
- Nicht umgestellt: das Gesprächsfeld (`#dlg`), die Aufforderung in der Mitte (`#prompt`), Flottenband und Menüs.

| vorher | nachher | zu Fuß |
|---|---|---|
| ![vorher](bilder/hud-rand-vorher.jpg) | ![nachher](bilder/hud-rand-nachher.jpg) | ![zu Fuß](bilder/hud-rand-zufuss.jpg) |

Geprüft im Testfenster (1024 × 768): Flug mit drei Funkmeldungen, zu Fuß im Prolog, hervorgehobene Zeile und lange Tastenkappen
(„Rechtsklick halten“). Dazu der Flug bei 1920 × 1080: Flächen in den Ecken, nichts überlappt. Nicht geprüft: Cockpit-Sicht, Rover und Mine, helle Hintergründe (Planet am Tag).

## Zweite Runde am Rand (2.12.2026, Rückmeldung bei 1920 × 1080)

Face mit Bild: „Alles bisschen zu klein am Rand. Vergrößere die Nachrichten, die Tasten unten links auch größer. Entferne das alte
E Andocken und lass das neue, ein wenig größer. Unten rechts die Anzeigen auch größer, leicht transparenter Hintergrund, glascockpitmäßig.
Das Radarbild oben links unterhalb der Mehrspieler-Anzeige. Chatnachrichten in einem kleinen Fenster rechts mittig, wenn Nachrichten
geschrieben oder empfangen werden, auch Glascockpit, leicht transparent.“

- **Glasfläche:** leicht durchsichtig, oben etwas heller, feine helle Kante. In `style.css` als `--glas` für Aufgaben, Funk, Steuerung und
  Chat, in `hud.ts` als `glas()` für Radar und Werkzeugplätze.
- **Größe am Rand:** Die Schrift von Aufgaben, Funk, Steuerung und Chat wächst mit der Fensterbreite (13,5 px bei 1024, rund 16,5 px bei
  1920), alle Maße darunter in em. Die Werkzeugplätze wachsen bis Faktor 1,45 statt 1,15 (bei 1920 × 1080 gut ein Fünftel größer).
- **Andocken:** Das Feld „[E] An „Bastion“ andocken“ (`#prompt`) ist entfallen. Andocken, Landen, Bergen und Traktorstrahl stehen in der
  Hinweiszeile unter dem Fadenkreuz (`aufforderung`), die ein Fünftel größer ist. Ein verweigertes Andocken (Bußgeld) steht dort rot,
  ein Landehindernis gelb. Vorrang haben nur „Klick ins Bild“, Sprung und Schnellflug; Warnungen wie „Hülle kritisch“ kommen danach.
  Die Marke „ANDOCKEN“ am Hangartor selbst ist geblieben.
- **Radar:** oben links (14 px vom Rand, 74 px von oben), Kopfzeile mit Reichweite, Fußzeile mit Ferrox und Verkehr. Die Stiele für die
  Höhe sind kürzer (0,45 R statt 1,1 R) und enden am Rand der Fläche. Randpfeile lassen unten nur noch Platz für die Modusreihe.
- **Chat:** `#chatWin` rechts auf 56 % der Höhe, enthält die Zeilen und das Eingabefeld. Sichtbar nur, solange Zeilen da sind (je 15 s)
  oder geschrieben wird (reines CSS mit `:has`). Vorher: Zeilen links oben, Eingabe über die Breite links unten.
- **Kleine Fenster** (unter 850 px Höhe oder 1250 px Breite): höchstens drei Funkmeldungen, sonst reicht der Stapel ins Chatfenster.

| ganze Anzeige (1920 × 1080) | Radar | Aufgaben und Funk | Andocken in der Hinweiszeile |
|---|---|---|---|
| ![ganz](bilder/hud-glas-ganz.jpg) | ![Radar](bilder/hud-glas-radar.jpg) | ![Funk](bilder/hud-glas-funk.jpg) | ![Andocken](bilder/hud-glas-andocken.jpg) |

Geprüft im Testfenster bei 1920 × 1080 und 1024 × 768: Flug mit Funk und zwei Chatzeilen, Andocken an der Bastion in der Hinweiszeile.
Nicht geprüft: Chat im echten Mehrspiel und das Eingabefeld beim Schreiben, Landen und Bergen in der Hinweiszeile, Cockpit-Sicht, Rover,
Mine, helle Hintergründe.

## Dritte Runde: zu Fuß, Gespräch, Mehrspieler-Zeile (2.12.2026)

Nach Alpha 1.76 („mache weiter“): die übrigen Teile im alten Stil auf denselben Glasstil gebracht.

- **Gemeinsame Helfer** in `ui/footHud.ts`: `glasFlaeche`, `tastenkappe`, `glasZeile`, `randK` (Größe nach Fensterbreite und HUD-Größe).
- **Aufforderung zu Fuß** (`drawPrompt`, Station, Planet, Mine): Glaszeile mit heller Kappe „E“ wie die Hinweiszeile im Flug.
- **Namen über Figuren, Wegweiser, Gesprochenes, Sprechblasen** (`interior.ts`, `footHud.ts`): runde Glasflächen, Namen in Saira
  Condensed, Sätze in IBM Plex Sans statt Schreibmaschinenschrift und eckiger Kästen.
- **„Klick: Maus einfangen“** (`drawMausHinweis`): kleine Glaszeile mit Kappe „Klick“.
- **Gesprächsfeld** (`#dlg`): Glasfläche, Strich links in der Farbe des Sprechers (`--c`, `story.ts`), Name als Marke, Schrift wächst
  mit der Fensterbreite (17 px bei 1024, gut 20 px bei 1920).
- **Mehrspieler-Zeile** (`#netBar`): kleine runde Glasfläche.
- Nicht umgestellt: Anzeigen in Akademie, Alter Werft, Bodenaufgaben, Mine, Außenbord (eigene Schrift in Share Tech Mono), Flottenband, Menüs.

| zu Fuß | Gespräch (1920 × 1080) |
|---|---|
| ![zu Fuß](bilder/hud-glas-zufuss.jpg) | ![Gespräch](bilder/hud-glas-gespraech.jpg) |

Geprüft im Testfenster bei 1024 × 768 und 1920 × 1080: Hangardeck im Prolog mit Name, Wegweiser, Aufforderung und Gespräch, Flug mit Funk.
Nicht geprüft: Planet und Mine (gleicher Helfer), Sprechblasen der Crew im Bild, Mehrspieler-Zeile im echten Mehrspiel.

Nachtrag (Alpha 1.77, Rückmeldung „unten links die Tastenvorschläge noch größer, normal spielen alle auf mindestens 1920 × 1080“):
die Steuerung unten links `font-size:clamp(14px,1.02vw,22px)` statt `clamp(13px,.84vw,17px)`, bei 1920 also 19,6 px statt 16 px.
Auslegung der Randanzeigen ab jetzt auf 1920 × 1080; kleinere Fenster müssen nur noch funktionieren.

## Cockpit-Sicht

Das Fadenkreuz mit seinen Bögen, die Hinweiszeile und die Modusreihe bleiben auch in der Cockpit-Sicht (K); die Schrift bekommt dort eine
dunkle Unterlage. Radar und Werkzeugplätze entfallen wie bisher, sie stehen auf den Schirmen der Tafel.

## Größe

Alles folgt der Einstellung „HUD-Größe“ (`settings.hud`): der Flugkranz mit 0,8 bis 1,4, die Modusreihe mit 0,8 bis 1,3, die
Werkzeugplätze wie früher das Schiffsfeld (Fenstergröße × Einstellung).

## Bilder

| Kurzsprung lädt | Gefecht | Bergbau |
|---|---|---|
| ![Kurzsprung](bilder/flughud-kurzsprung.jpg) | ![Gefecht](bilder/flughud-gefecht.jpg) | ![Bergbau](bilder/flughud-bergbau.jpg) |

## Nebenbei behoben

Neue Piloten starteten mit Hülle 100 von 115 und Schild 40 von 45 (`newPlayer` in `state.ts` hatte noch die Werte des früheren Startschiffs).
Jetzt gelten die vollen Werte des Milan.

## Geprüft, nicht geprüft

- Geprüft im Testfenster (beide Fassungen): Manöver, Navigation, Kurzsprung (lädt und fliegt), Sprung lädt, Gefecht (Schild fast leer,
  Ziel erfasst), Bergbau (Laser mit Hitze und Asteroid), Pfeil mit Ladungen, Drohnen und sechs Raketen, Cockpit-Sicht (Milan),
  Planetenflug (Höhe); Story-Probelauf ohne Eingriff.
- Nicht geprüft: sehr breite und sehr schmale Fenster, HUD-Größe außerhalb 1,0, die Cockpits von Würger und Kranich.
