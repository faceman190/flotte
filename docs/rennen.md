# Rennen

Stand 24.12.2026, auf test. Rennen gibt es im All (Ringparcours in Heimstatt) und auf acht Planeten (Buggystrecken).

## Ablauf

1. Zum Start fliegen oder fahren. Rechts steht die Tafel der Strecke mit Bestzeit, Abzeichen und Bestenliste.
2. `E` drücken. Ist niemand sonst im Gebiet, geht es gleich los. Sonst läuft 25 s die Anmeldung; wer sie eröffnet hat, startet mit `E` sofort.
3. Alle stehen in der Startaufstellung (höchstens 12) und werden bis zum Start festgehalten.
4. Tore der Reihe nach, am Ende noch einmal durch das Starttor.

| Taste | Wirkung |
|---|---|
| `E` | am Start: anmelden, mitmachen, sofort starten |
| `L` | am Start: Geist wählen (Bestzeit, Rekord, aus) · Anmeldung: abmelden · im Rennen zweimal: aufgeben |
| `U` | Buggy: zurück zum letzten Tor, die Uhr läuft weiter |
| `X` | am Start: Rennbuggy abgeben |

- **Buggy:** Alle fahren denselben Leih-Buggy. Das eigene Fahrzeug steht nach der Rückgabe wieder da. Zurück geht er mit `X`, beim Einsteigen ins Schiff oder von selbst, wenn man ohne Rennen wegfährt (320 m).
- **Klassen im All:** leicht (unter 26 m Schiffslänge) und schwer.
- **Abzeichen** (nur Buggy): Bronze, Silber, Gold mit 150, 300 und 600 Credits, je Strecke einmal. Gold ist die Zeit des Testfahrers. Für Siege gegen andere gibt es keine Credits, sie werden nur gezählt: Sonst könnte man sie sich mit einem zweiten Konto holen.
- **Nicht gewertet:** Zeitlupe oder Unverwundbarkeit aus dem Testlabor.
- **Ausscheiden:** Tod, Schnellflug, Verlassen des Buggys oder des Gebiets, 150 s ohne Tor.
- **Verbindung weg:** Das Rennen läuft allein zu Ende, die Zeit zählt nur bei einem selbst.

## Technik

| Datei | Inhalt |
|---|---|
| `server/strecken.json` | Strecken: Tore, Weg, Länge, Goldzeit. Spiel und Server lesen dieselbe Datei |
| `server/rennen.mjs` | Anmeldung, Start, Prüfung der Zeiten, Bestenlisten (Woche und insgesamt), Rekordgeister |
| `src/game/rennen.ts` | Ablauf im Spiel, Uhr, Tore, Geist, Leih-Buggy |
| `src/game/rennstrecke.ts` | Tore, Leitpfosten und Lampen auf dem Planeten |
| `src/ui/rennHud.ts`, `src/ui/rennApp.ts` | Anzeige im Rennen, App „Rennen“ im Flottenband |
| `src/game/fahrlicht.ts` | Scheinwerfer des eigenen Fahrzeugs bei Dunkelheit |

- **Zeit:** Jeder Client misst selbst, zwischen zwei Bildern genau gerechnet. Der Server nimmt die Zeit, wenn sie höchstens 3 s von seiner Uhr abweicht, und verwirft unmöglich schnelle. Vor dem Start gleicht das Spiel seine Uhr mehrmals mit dem Server ab: Die Uhr aus der Begrüßung ging im Test bis zu 1 s nach.
- **Geist:** alle 0,2 s Ort und Lage. Die eigene Bestfahrt liegt im Browser (`lc_geist_…`), der Rekord auf dem Server. Gegen echte Gegner fährt kein Geist mit.
- **Speicher des Servers:** `data/rennen.json` und `data/rennen-geister.json` (oder Postgres), wie die übrigen Daten.
- **Freie Bahn:** Felsen, Bäume und Bodenaufgaben halten die Strecke frei (`keep.ts` `aufBahn`).

## Neue oder geänderte Strecken

Die Buggystrecken sucht `scripts/strecken-bauen.js` im Browser aus dem Gelände. **Ändert sich das Gelände oder die Lage einer Basis, muss die Strecke des Planeten neu gebaut und abgefahren werden.** Danach die Goldzeit in `strecken.json` neu setzen.

## Prüfen

`scripts/renntest.js` fährt und fliegt mit einem Bot, der nur die Tasten eines Spielers benutzt. Gemessen am 24.12.:

| Strecke | Länge | Zeit des Bots |
|---|---|---|
| Talrunde (Heimstatt) | 5,1 km | 2:58 |
| Lichtwall-Runde | 4,5 km | 2:37 |
| Eisrunde (Eisgarten) | 5,2 km | 3:50, davon zweimal ein Tor verfehlt und zurückgesetzt |
| Neonrunde (Neuhafen) | 4,1 km | 2:34 |
| Sonnenrunde (Sonnenfeld) | 4,3 km | 2:28 |
| Kraterrunde (Kupferbucht) | 4,5 km | 2:38 |
| Rotfels-Runde | 5,4 km | 3:22 |
| Lavarunde (Schlacke) | 4,7 km | 2:41 |
| Ringparcours (Milan ohne Ausbau) | 8,5 km | 1:02 |

Zu zweit: zwei Spiele auf einer Seite (`RT.zwei`) am lokalen Server. Geprüft sind Anmeldung, gemeinsamer Start, Rangliste, Ziel, Bestenliste, Rekordgeist, Aufgeben und Verbindungsabbruch.

## Offen

- Mit Menschen gefahren ist noch nichts. Die Abzeichenzeiten sind deshalb geschätzt.
- Rennen nur für einen Schiffstyp, Wetten, feste Rennabende (`docs/konzept-feierabend.md`).
