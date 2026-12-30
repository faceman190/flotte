# Ich-Sicht mit ganzem Körper

Stand 24.11.2026. Zu Fuß gibt es nur noch **eine** Figur für beide Ansichten: dieselbe Spielerfigur, dieselben Bewegungen, dieselbe
Waffe in der Hand. Die Außensicht (Taste V) schaut ihr über die Schulter, die Ich-Sicht sitzt in ihrem Kopf. Grundlagen der Figur:
[manny.md](manny.md), Waffen und Haltungen: [lyra.md](lyra.md).

## Woher die Lösung kommt

`FirstPerson.zip` im OneDrive-Ordner `Blender` ist Unreals **First-Person-Vorlage** (UE 5.8, Blueprint). Sie arbeitet so:

- Die Figur hat **ein Skelett und eine Animation**. Das volle Netz ist für den Besitzer unsichtbar (`bOwnerNoSee`), wirft aber den
  Schatten.
- Ein zweites Netz (`FirstPersonMesh`, nur für den Besitzer) **kopiert die Pose** (`ABP_FP_Copy`: Copy Pose From Mesh). Ein Control Rig
  (`CtrlRig_FPWarp`) zieht darin die Wirbelsäule zurück und bindet den Kopf an die Kamera, damit der Körper nicht in die Kamera ragt.
- Dieses Netz wird als „First Person“ gezeichnet: mit eigenem Sichtfeld und zur Kamera hin verkleinert, damit Arme und Waffe nicht in
  Wände ragen.

So machen es viele Spiele, in denen man zwischen den Ansichten wechselt (zum Beispiel Star Citizen, ARMA, PUBG): ein Körper,
die Kamera im Kopf, dazu ein Trick gegen das Durchdringen von Wänden. Der ältere Weg – in der Ich-Sicht nur schwebende Arme mit eigener
Waffe und eigenen Bewegungen (so war es hier bis jetzt) – verdoppelt jede Waffe und jede Bewegung und passt nie ganz zur Außensicht.

Vom Inhalt des Projekts selbst ist wenig neu: Die Animationen sind eine Teilmenge des Lyra-Pakets (dazu Lauf-Clips in den Diagonalen,
ein Nahkampf-Satz, Dash, Wandsprung). Als `.uasset` lassen sie sich hier nicht lesen; sie müssten wie das Lyra-Paket aus Unreal
exportiert werden. Übernommen ist die **Methode**.

## Wie es hier gebaut ist

- **Die Figur läuft immer mit.** `onfoot.ts`, `dungeon.ts` und `interior.ts` rufen `driveAvatar` auch in der Ich-Sicht (`fp: true`),
  sobald die neue Figur geladen ist (`avatar.ts` `bodyView`). Bis dahin – und mit `?manny=0` – gilt die alte Ich-Sicht (Waffe allein
  vor der Kamera, `mineArt.ts` `buildViewModel`).
- **Kopf an die Kamera** (`mannyAvatar.ts` `mannyFirstPerson`, aufgerufen aus den Kamerafunktionen, wenn die Kamera des Bildes steht):
  Die ganze Figur wird so verschoben, dass ihr Halsansatz (`neck_01`) hinter und unter dem Auge liegt, gerechnet im Raum der Kamera
  (`FP.back`, `FP.down`). Die Kamera neigt sich also mit dem Blick um den Hals: Beim Blick nach unten wandert sie über die Brust, man
  sieht Bauch, Beine und Füße. Der Kopf wird ausgeblendet (Knochen `head` auf Größe 0,001).
- **Eigener Zeichendurchgang** (`core/engine.ts` `bodyPass`): In der Ich-Sicht liegt die Figur auf der Ebene `BODY_LAYER`. Das
  Hauptbild zeichnet sie nicht; danach wird dieselbe Szene noch einmal nur mit dieser Ebene gezeichnet, mit gelöschter Tiefe und der
  Nahgrenze 3 cm. Folgen: Arme und Waffe ragen nie in Wände, die Figur steht im Licht der Szene, und die Nahgrenze des Hauptbilds
  (0,5 m auf Planeten) schneidet die Hände nicht ab. Schatten und Lagen kommen vom Hauptbild (kein zweiter Schattendurchgang).
- **Zielen** (rechte Maustaste): Die Figur wird um wenige Grad gedreht, bis der Lauf genau in Blickrichtung zeigt, und so verschoben,
  dass die Visierlinie der Waffe durchs Auge geht (`gun.sight`, `gun.fwd`). Bei den Lyra-Waffen ist das die Kimme; bei den älteren
  Waffen der höchste Punkt des Modells (man schaut über das Zielfernrohr hinweg).
- **Mündung**: Leuchtspur und Mündungsfeuer kommen in beiden Ansichten aus der Waffe der Figur (`avatarMuzzle`).

## Eigene Haltung für Waffe und Arme (seit 30.12.2026)

Bis dahin hielt die Figur die Waffe in der Ich-Sicht so wie in der Außensicht: klein am Bildrand, Nachladen mit den Bewegungen eines
fremden Gewehrs. Für Modelle in `src/data/ichwaffen.ts` (`ICH_WAFFEN`, bisher nur die KA-68 als Muster) stellt `src/game/ichsicht.ts`
beides selbst. Körper, Kleidung und Handschuhe bleiben die der Figur; Mitspieler und Außensicht sehen weiter deren Bewegungen. Ein Modell
ohne Eintrag läuft über den alten Weg.

- **Waffe im Raum der Kamera:** `ort`, `dreh`, `weite` (eigener Blickwinkel des Körperbilds), `lauf` (Sprint). Dazu Federn für Rückstoß
  (`rueck`, mit langsamer Schulterfeder, die sich im Dauerfeuer aufbaut), Umsehen, Schritte und Landung (`gewicht`).
- **Arme:** Beide Hände greifen in die `lagen` (rechts `griff`; fehlt sie, gilt der Griff aus `data/griffe.ts`). Eine Lage nennt den Punkt der
  Handfläche, die Richtung der Finger und wohin die Fläche zeigt, bezogen auf Waffe, Magazin, Hebel oder Kamera. Reicht der Arm nicht,
  rückt die Schulter außerhalb des Bildes nach (`ichZurueck` stellt sie vor der nächsten Bewegung wieder her).
- **Nachladen** (`laden`) und **Ansehen** (`ansehen`, Taste F): Schritte für Waffe, linke Hand, Magazin und Hebel in einer Zeit.
  `klang` legt die vorhandenen Ladeklänge auf die Augenblicke, in denen die Hand zieht, einsetzt und durchlädt. Ansehen bricht bei
  Schuss, Zielen, Nachladen, Sprint und zweitem F ab. Am Rover heißt F weiter „einsteigen“.
- **Zwei Blickwinkel:** Körperbild und Hauptbild haben verschiedene. `ichMuendung` rechnet die Mündung für das Hauptbild um; was im
  Körperbild liegt (Feuer an der Mündung, eigene Hülsen in der ersten halben Sekunde), bekommt den Ort über `NAHBILD` (`schussfx.ts`).

### Licht auf Waffe und Armen

- `core/himmelslicht.ts`: Umgebung aus Himmel und Boden des Planeten (unter Tage: Fels) statt des Weltraumnebels, nur im Körperbild.
- `userData.nah` an einem Punktlicht (Deckenlampen der Mine): Näher als dieser Abstand wird es für das Körperbild nicht mehr heller.
- `core/skelettnah.ts`: Die Minen liegen bei y = −60 000. Knochen in Weltkoordinaten sind dort nur auf 4 bis 8 mm genau, Hände wurden
  zackig. Figuren in der Tiefe rechnen jetzt von dieser Höhe aus. Gilt für alle Figuren, auch Mitspieler.
- Enge Ärmel: Innerhalb des Ärmels ist die Haut der Hände schmaler (`figur.ts` `engeHaut`), sonst käme sie bei stark gebeugtem
  Handgelenk durch den Stoff.

### Griffe rechnen

Die Finger beider Hände schließt `scripts/ichgriffe.js` (im Spiel ausführen, baut auf `scripts/grifftest.js` auf): Die Lage aus
`ichwaffen.ts` rückt wenige mm an die Waffe, dann beugt sich jeder Finger, bis die Haut anliegt, einmal für die bloße Hand, einmal für
den Handschuh. Das Ergebnis steht in `scripts/ichgriffe.json`; `node scripts/ichgriffe-schreiben.mjs` macht daraus
`src/data/ichgriffe.ts`. Vordere Griffe der Werkbank (Senkrechtgriff und andere) nehmen die Hand aus `data/griffe.ts`.

- **Daumen:** Er hat einen eigenen Winkel für die Drehung um seine Längsachse (letzter Wert eines Griffs). Ohne sie klappt er nur zur
  Handkante und liegt nie um den Griff. In `ichwaffen.ts` nennt `daumen` das Ziel der Kuppe und ihre Richtung.
- **Linker Daumen gestreckt:** `gerade` hält seine drei Glieder in einer Linie, `richt` zeigt nach vorn und leicht nach oben. Die Hand ist
  gut 20° um den Lauf gerollt (`flaeche` zeigt nach oben und rechts), so liegt der Ballen an der unteren linken Kante, der Daumen flach an
  der Seite und die vier Finger unten herum. Seitliche Schienen meiden (Hand davor enden lassen), sonst liegt er schief.
- **Gleicher oder anderer Vorderschaft:** `auch` nennt Ausführungen, die die Haltung von `grund` mitbenutzen. Eine eigene Lage heißt
  `vorn_<Eintrag>` (Beispiel `vorn_ka68#k`, Kurzlauf). Ohne beides gilt `data/griffe.ts`.
- **Suche:** Handfläche, Finger und Daumen werden gemeinsam gesucht (`I.wie`), nicht nacheinander. Sonst bleibt Luft in der Daumenbeuge.
- **Handgelenk prüfen:** Winkel zwischen Unterarm und Mittelhand unter etwa 60° halten. Der Griff steht nur 15° zum Lauf gedreht, die
  rechte Schulter der Ich-Sicht liegt hinter der Kamera (`SCHULTER` in `ichsicht.ts`).

### Ärmel

`scripts/aermel.mjs` schneidet die Ärmel gerade ab und setzt ein rundes, umgeschlagenes Bündchen an. Lose Kleinteile am Saum fallen weg,
alle Punkte des Bündchens hängen gleich am Skelett, das Muster kommt aus dem Stoff daneben. Benutzt von `build-ausruestung.mjs` (Maße je
Datei in `AERMEL`) und `build-aermel.mjs` (ältere Anzüge `Teil_overall_*`). Der Einsatzhandschuh wird im Ärmel schmaler wie die Haut.

### Neues Modell

Eintrag in `ICH_WAFFEN` anlegen, Lagen stellen, Griffe rechnen, Zeiten von `laden` an die Klänge legen, dann alle Ausführungen und
mindestens ein enges und ein dickes Kleidungsstück ansehen. Revolver, Unterhebler und Doppelflinte brauchen eigene Abläufe.

## Kleidung (seit 24.11.2026)

Die Figur trägt jetzt, was der Pilot angelegt hat ([spielcharakter.md](spielcharakter.md)): In der Ich-Sicht sieht man Handschuhe, Ärmel,
Weste, Beine und Stiefel. Helm, Kopf und Haare hängen am Kopfknochen und verschwinden mit ihm.

## Offen

- **Kein eigener Schatten** in der Ich-Sicht (die Figur fehlt im Hauptbild und damit im Schattendurchgang).
- **Füße**: Weil die ganze Figur zum Kopf hin verschoben wird, weichen sie beim Laufen um wenige Zentimeter vom Boden ab. Unreal zieht
  stattdessen nur die Wirbelsäule zurück.
- **Kamera wippt nicht mit dem Kopf der Figur**, sondern wie bisher mit der Laufbewegung der Kapsel; Arme und Waffe bewegen sich
  dagegen. Gefühl im Spiel ungeprüft.
- **Zielen mit den älteren Waffen**: Blick über das Modell hinweg, keine echte Kimme. Bräuchte je Waffe einen Visierpunkt.
- ~~Mündungslicht und Waffenlampe der Mine~~ (behoben am 24.11.2026): Beide sitzen an der Kamera, also mitten in Hand und Waffe der
  Figur, und überstrahlten sie aus wenigen Zentimetern; die hellen Flecken wanderten mit jeder kleinen Bewegung (Flackern). Lichter mit
  `userData.noBody` beleuchten den Körper der Ich-Sicht nicht mehr (`engine.ts` `renderBody`); in der Mine bekommt er zwei eigene
  Lichter (`dungeon.ts` `bodyLamp`, `bodyFlash`; `engine.ts` `bodyOnly`).
- Tod in der Ich-Sicht: Die Figur wird ausgeblendet, die Kamera sinkt wie bisher.
