# WebGPU-Probe: Leitstand mit echten Lampen (Zweig `webgpu-probe`)

Frage des Nutzers (16.11.2026): Können wir uns mit WebGPU das Backen sparen und echte Lichtberechnung verwenden? Diese Probe prüft das an
einem Raum, dem Leitstand der Eisenkrone. Das Spiel selbst ist unverändert; die Probe ist eine eigene Seite.

**Starten:** `npm run probe` → http://localhost:5182/ (eigener Vite-Aufbau `vite.probe.config.ts`, Ordner `probe/`). Dort steht „three“ für den
WebGPU-Bau von three 0.170. Tasten: WASD laufen, Maus ziehen = umsehen, Z X C V Blickwinkel, 1–7 schalten Schatten, Umgebungslicht,
Verdeckung, Nachleuchten, AgX, Platzhalter-Figur, Lampen. `?aus=schatten,ao` schaltet beim Laden ab.

## Was die Probe tut

- Geometrie und Oberflächenbilder (Farbe, Rauheit, Relief, Leuchten) sind die des Lichtraums (`docs/lichtraum.md`). Das gebackene Licht wird
  **nicht** verwendet.
- Die 50 Lampen aus Blender (`probe/lichter.json`, in Blender aus `EisenkroneDeck.blend` gelesen) sind echte Lichter: 42 Flächenleuchten und
  Strahler ohne Schatten, 7 Punktlichter, 5 Deckenfelder als Strahler mit Schattenkarte.
  Umrechnung der Leistung wie in Cycles: Flächenleuchte Strahldichte = W / (4 · Fläche), Punktlicht W / (4π), Strahler W / 4.
- Indirektes Licht: ein Rundumbild der Szene vom Raummittelpunkt, zweimal gerechnet, als Umgebungslicht. Die Leuchtflächen (Lichtfugen,
  Bildschirme, Deckenfelder) wirken nur darüber.
- Bildnachbearbeitung: Verdeckung (GTAO), Nachleuchten, FXAA; ACES wie im Spiel (Taste 5: AgX).

## Ergebnis

Vergleich: `docs/bilder/webgpu-probe-vergleich.jpg` (Blender, Spiel bisher, Lichtkarten, WebGPU-Probe).

**Besser als Lichtkarten:** echte Glanzlichter der Lampen auf Boden und Metall; Bewegtes (Platzhalter-Figur, Taste 6) steht im selben
Licht und wirft Schatten; kein Backen des direkten Lichts; rund 1,2 MB weniger Download je Raum (kein Lichtbild).

**Schlechter als Lichtkarten:**
- Näher an Blender ist die Lichtkarten-Fassung: weiche Schatten aller Lampen, Licht der Leuchtflächen und Abpraller stimmen dort, hier sind sie
  genähert.
- Zeit je Bild bei 1280 × 720 auf der RTX 3060 Ti: **rund 8 ms** (davon knapp 3 ms im Rechner), Lichtkarten 1,3 bis 1,8 ms. Den Hauptteil
  kosten die 42 Flächenleuchten je Bildpunkt; Schatten etwa 0,3 ms, Verdeckung und Nachleuchten etwa 1 ms.

## Was unterwegs auffiel (three 0.170, WebGPU)

1. **Höchstens 16 Bildabtaster je Shader**, auch auf dieser Grafikkarte. Jede Schattenkarte braucht zwei, Oberfläche, Umgebung und
   Flächenleuchten sechs: Es bleiben **fünf Lampen mit Schatten**. Mehr ginge nur mit einem gemeinsamen Schattenbild (Atlas), das three hier
   nicht mitbringt. Punktlichter können in 0.170 unter WebGPU gar keine Schatten werfen.
2. **Lampen ohne Schatten scheinen durch Wände.** Die Glut der Halle färbte die Decke des Leitstands orange. Abhilfe hier: Strahler mit
   begrenzter Reichweite statt Flächenleuchten. Im ganzen Deck müsste jede Lampe so von Hand begrenzt werden.
3. **Leuchtflächen sind keine Lampen.** In Blender kommt etwa die Hälfte des Lichts im Leitstand von Lichtfugen, Bildschirmen und
   Deckenfeldern. Echtzeit kann das nur über das Rundumbild nähern (ein Standort, keine Schatten). Die Stärke ist von Hand verdoppelt
   (`TUNE.umgebung`), damit die Helligkeit zum Lichtraum passt.
4. Drei Fehler der Bibliothek mussten umgangen werden: Tiefenbild der Verdeckung mit falschem Abtaster (Bindung umgestellt), Wechsel der
   Umgebung wird von fertigen Shadern nicht bemerkt (Materialien neu bauen), Ab- und Anschalten von Schattenkarten stürzt ab (Schalter nimmt
   nur die Stärke). Außerhalb des eigenen Bildtakts rechnet three die Szene nicht neu (`step()` in `probe/main.ts`).
5. Metall: Die Farbbilder sind als Lack gebacken. Mit vollem Metallanteil wurden die Flächen zu dunkel, die Probe nimmt 0,35.

## Einschätzung

WebGPU spart das Backen nicht. Für feste Räume liefern Lichtkarten das bessere Bild zu einem Fünftel der Rechenzeit. Echte Lampen lohnen sich
für das, was sich bewegt oder schaltet: Figuren, Schiffe, Türen, Alarmlicht. Sinnvoll wäre eine Mischung: Lichtkarten für das indirekte und
weiche Licht, dazu wenige echte Lampen (drei bis fünf je Raum) für Glanzlichter und die Schatten bewegter Dinge. Die geht auch mit dem jetzigen
Renderer; ein Umstieg auf WebGPU wäre dafür nicht nötig und brächte in dieser three-Version eher Arbeit an Fehlern als Bildgewinn.
Erneut prüfen lohnt sich mit einer neueren three-Version (Schatten für Punktlichter, mehr Schattenkarten, indirektes Licht im Bild).
