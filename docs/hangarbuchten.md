# Hangarbuchten

Seit dem 26.11.2026. Der Nutzer: „wenn man zum Beispiel sich in der Bastion trifft, hat ja jeder sein Schiff im Hangar stehen. Aber ich kann ja dann nicht im Schiff meines Freundes einsteigen. Wie lösen wir das? Wollen wir zum Beispiel für jeden einen einzelnen Hangar machen, wie auch das Quartier ähnlich, und damit Aufzug hoch Richtung Deck?“ Entschieden: eigene Bucht je Pilot, Zutritt per Einladung.

![Das Schiff des Gastgebers in seiner Bucht](bilder/hangarbucht-gast.jpg)

## Regeln

- **Jeder Pilot hat an jeder Station seine eigene Hangarbucht.** Wer andockt oder vom Deck durch die Schleuse in den Hangar geht, steht in seiner Bucht bei seinen Schiffen.
- **Bastion, seit dem 27.11.2026: Die Bucht hat kein Deck.** Der Nutzer: „Bei dem Hangar für die Spieler. Dort soll kein Deck sein, nur Hangarzugang und die beiden Aufzüge. Nicht nochmal Treffpunkt und Läden“. Zur Bucht gehören Hangar, Korridor und die Vorhalle mit den zwei Aufzügen (Hangarebene). Zum Forum fährt der Aufzug DECK 3, zurück der Aufzug HANGARBUCHTEN auf Deck 3 (`docs/deck3.md`, Abschnitt „Zwei Ebenen“).
- **Im Hangar sieht man nur Piloten, die in derselben Bucht stehen.** Auf dem Deck und der Promenade sehen sich alle wie bisher. Auf der Bastion gilt das für die ganze Hangarebene, also auch für Korridor und Vorhalle der Bucht.
- **In eine fremde Bucht kommt nur, wen der Besitzer einlädt.** Die Einladung gilt 15 Minuten und nur, solange beide an derselben Station angedockt sind.
- **Dort steht das Schiff des Besitzers** mit offener Rampe. Am Schiff [E]: an Bord gehen (nur Schiffe mit begehbarem Innenraum).
- **Legt der Besitzer ab, fliegt der Gast mit** (Mitflug, siehe [harpyie.md](harpyie.md)). Sein eigenes Schiff bleibt angedockt und folgt per Autopilot, wenn die beiden woanders andocken oder der Gast auf einem Planeten aussteigt.
- **Wer die fremde Bucht durch die Schleuse zum Deck verlässt,** kommt beim nächsten Mal wieder in die eigene. Auf der Bastion: wer mit dem Aufzug nach Deck 3 fährt.

## Bedienung

| Wo | Was |
|---|---|
| Buchtenwahl an der Rückwand jedes Hangars | Gäste in die eigene Bucht einladen, Einladungen annehmen, zurück in die eigene Bucht |
| Aufzug „Hangarbuchten“ auf Deck 3 der Bastion (Südwand der Vorhalle, seit dem neuen Deck 3 vom 26.11.2026, `docs/deck3-forum.md`) | dieselbe Auswahl; der Aufzug „Quartiere“ gegenüber führt nur noch zu den Quartieren |
| Schiff des Gastgebers | [E] an Bord gehen, an der Luke [E] wieder von Bord |

Der Wechsel in eine Bucht ist eine kurze Fahrt mit Blende (wie beim Quartier). Wer an der Buchtenwahl im Hangar wechselt, kommt an der Rückwand des Hangars an; wer auf Deck 3 der Bastion in den Aufzug steigt, am Aufzug der Hangarebene.

## Technik

- `src/game/hangarbucht.ts`: Zustand `HB` (Besitzer der besuchten Bucht, sein Schiff, Einladungen) und die Verbindungen `buchtHooks`.
- Ortskennung im Netz (`quartier.ts ortKennung`): im Hangar `<station>#h:<Besitzer>`. `interior.ts updateWalk` setzt jedes Bild, ob die Figur im Hangar steht (`HB.zone`, z größer als die Rückwand; auf der Bastion: Ebene `h`, `deck.ts EBENE`).
- `interior.ts refreshHangarShips`: in einer fremden Bucht steht statt der eigenen Schiffe das Schiff des Besitzers (Klasse und Lackierung aus seinem Netzstand); `syncParkedShip` blendet das eigene aus. `buchtFahrt` wechselt die Bucht.
- `net.ts`: Einladung als Koop-Meldung `hi` (kein Eingriff am Server), `buchtHooks.fahren` prüft, dass der Besitzer noch hier angedockt ist. Legt er ab oder wechselt er das Schiff, wird die Bucht nachgeführt.
- Ablegen mit Gast (`net.ts gastZiele`, Zweig Hangar): Sobald das Schiff des Besitzers fliegt, verlässt der Gast die Station (`main.ts mitAblegen`) und steht an derselben Stelle an Bord des fliegenden Schiffs. Sein Rückfallort ist die Station, an der sein Schiff steht.
- Anzeige: `ui/dock.ts vQuartier`, Modus `bucht` (Buchtenwahl im Hangar und Aufzug „Hangarbuchten“ auf Deck 3: `interior.ts`, `deck.bucht`).

## An Bord sehen, über die Rampe gehen (01.12.2026)

Spieltest des Nutzers mit einem Freund: Mitfliegen ging, aber an Bord sah man sich nicht, und der Gast musste am Schiff E drücken.

- **Über die Rampe ohne Taste, auch als Gast.** `rampTransit()` in `interior.ts` gilt jetzt für das Schiff, das in der Bucht steht (`hangarSchiff()`:
  das eigene oder das des Gastgebers). Der Gast läuft am Rampenfuß hinein und innen die Rampe hinunter wieder hinaus; hinein meldet er sich wie bisher
  bei [E] an (`mitStart`, `gastAnBord`), hinaus ab (`gastVonBord`). Dafür trägt die Laufkarte die Rampe jetzt auch für Gäste
  (`rampenLokal(Modell)` in `laderaum.ts`; vorher nur für das eigene Schiff, der Gast landete sonst am Startpunkt im Laderaum).
  Der Innenraum des fremden Schiffs lädt im Hintergrund, sobald man in der Bucht steht. [E] am Schiff und die Luke gehen weiter.
- **Rampe wie beim Besitzer.** Das Schiff in der fremden Bucht zeigt die Rampe so, wie der Besitzer sie gerade hat (Feld `z`, `buchtRampe()`);
  vorher stand sie beim Gast immer offen. Ist sie zu, kommt der Gast nur mit [E] an Bord.
- **Sich an Bord sehen.** Wer in einem Schiff steht, schickt im Feld `w` seine Lage in Schiffskoordinaten: `['sb<Besitzer>', x, y, z, Blick]`.
  Wer sein Schiff vom Sitz aus fliegt, schickt `['sp<eigene Kennung>', 0, 0, 0, 0]`. Wer im selben Schiff steht, hängt die Figur in seinen Innenraum
  (`bordFiguren()` in `net.ts`; `bordLokal()`, `bordRaum()` in `interior.ts`), den Piloten am Steuer als Sitzfigur in den Pilotensitz
  (`sitzFuer()` in `cockpit.ts`, über `netSitz` eingehängt). Vorher schickte im Hangar und im Flug an Bord niemand eine Lage.
  Das Feld `w` gab es schon, der Server ist unverändert. Ältere Fassungen des Spiels ignorieren die neuen Kennungen.
- **Geprüft** mit zwei Fenstern gegen einen lokalen Server (Kormoran): Gast läuft hinein, hinaus und wieder hinein; beide sehen die Figur des anderen
  im Laderaum; nach dem Ablegen sieht der Gast den Besitzer im Pilotensitz. Die Fenster waren verborgen, die Rampe des Besitzers ließ sich dort
  nicht prüfen (im Testfenster stand ein falsches Schiffsmodell).
- **Grenzen:** Der Besitzer sieht den Gast nur, wenn er selbst im Schiff steht, nicht vom Pilotensitz aus (Cockpit-Sicht und Außensicht zeichnen den
  Innenraum nicht). Auf Planeten geht der Gast weiter mit [E] an Bord. Schiffe ohne begehbare Rampe (Dohle) bleiben bei [E]. Geprüft ist nur der Kormoran; Wisent, Kranich, Möwe und Harpyie nutzen denselben Weg.

## Offen

- Es steht nur das aktive Schiff des Gastgebers in seiner Bucht, nicht seine abgestellten weiteren Schiffe.
- Wer in einer fremden Bucht steht, während der Besitzer zurückkommt und landet, sieht keine Landung, das Schiff steht einfach wieder da.
