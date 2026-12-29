# Hintergrundmusik für die „Feierabend“

**Entschieden und eingebaut am 29.12.2026: Weg B mit zwei Stücken** (Auswahl des Nutzers). Weg A bleibt als Vorschlag stehen, dafür ist nichts erzeugt.

| Datei | Stück | Länge | Quelle | Lizenz |
|---|---|---|---|---|
| `public/music/lobby-time.mp3` | „Lobby Time“, Kevin MacLeod | 3:13 | incompetech.com | CC BY 4.0, unverändert |
| `public/music/airport-lounge.mp3` | „Airport Lounge“, Kevin MacLeod | 5:08 | incompetech.com | CC BY 4.0, unverändert |

- **Die Nennung unter „Über das Spiel“ (index.html) ist Pflicht** und muss bleiben, solange die Stücke im Spiel sind.
- Die Stücke wechseln sich auf der ganzen Station ab (`TRACKS.kasino` und `kasinoMusik` in `src/core/audio.ts`, geschaltet von `lebenAn` und `lebenAus`). Im All und im Hauptmenü läuft wieder die gewohnte Musik. Es gilt der Regler „Musik“.
- Lautheit −19,7 und −18,7 LUFS, wie die Weltraummusik; bei Werkseinstellung liegen die Stimmen rund 10 dB darüber.

## Weg A: ElevenLabs (Empfehlung)
- **Rechte** (Music Terms, Stand 09.10.2026, https://elevenlabs.io/eleven-music-model-specific-terms): Indie-Spiele sind im Starter-Tarif erlaubt, ohne Namensnennung. Indie heißt: Das Spiel hat unter 500.000 $
  eingenommen, das Studio mit allen Spielen im letzten Geschäftsjahr unter 1.000.000 $. Darüber braucht es einen anderen Tarif. Verboten: Musik-Streamingdienste, Film, TV, Radio.
- **Grenzen im Starter-Tarif:** 17 Minuten erzeugen und 30 Minuten herunterladen je Monat.
- **Kosten:** laut Preisseite etwa 900 Credits je Minute. Vier Stücke zu je 3 Minuten, je eine Fassung: 12 Minuten, höchstens etwa 11.000 Credits (mit dem Rabatt über den Connector vermutlich weniger).
- Erst schätzen lassen, dann erzeugen. Über 12.000 Credits oder bei mehr als einer Fassung je Stück anhalten und fragen. Modell `eleven_music_v2_5`, nur instrumental, 180 Sekunden, Ablage `asset-src/musik/kasino/<Kennung>.mp3`.

| Kennung | Wo und wann | Auftrag |
|---|---|---|
| `km_ankommen` | Grundstimmung | `Modern casino lounge, instrumental. Warm Rhodes electric piano, round upright bass, soft brushed drums, a touch of clean analog synth pad. Relaxed, elegant, inviting. 92 bpm, steady level, no big build-ups, no solo in the foreground, works as background under speech. No vocals.` |
| `km_spaet` | ruhiger | `Late-night downtempo lounge aboard a luxury starship, instrumental. Mellow vibraphone, deep soft sub bass, slow brushed groove, wide airy synths, subtle vinyl warmth. Calm, a little mysterious, never sad. 78 bpm, even dynamics, background music under speech. No vocals.` |
| `km_tische` | etwas mehr Schwung | `Nu-jazz with discreet cyberpunk flavour, instrumental. Tight dry drum kit, plucky double bass, muted trumpet far back in the room, short Rhodes chords, gentle pulsing synth. Confident, playful, sophisticated. 104 bpm, constant energy, background music under speech. No vocals.` |
| `km_glanz` | freundlich, hell | `Elegant electro-swing-free lounge funk, instrumental. Clean guitar chops, round electric bass, light percussion, silky synth strings. Friendly, bright, unhurried. 98 bpm, no drops, no risers, background music under speech. No vocals.` |

## Weg B: freie Stücke von Kevin MacLeod
Alle CC BY 4.0: kostenlos, auch in Spielen, aber mit sichtbarer Nennung im Spiel („Titel“ Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/).
Sie laufen auch in vielen Videos und anderen Spielen. Nach der Beschreibung ausgesucht, nicht angehört: Space Jazz (6:10), Backed Vibes (3:48), Lobby Time (3:13), Airport Lounge (5:08), Intractable (4:28).
CC0-Stücke (OpenGameArt, HoliznaCC0) gibt es auch, sie gehen aber eher Richtung Lo-Fi oder Saloon.

## Einbau von Weg A, falls später gewünscht
Neue Dateien in `TRACKS.kasino` eintragen, Lautheit bei etwa −19 LUFS. Fallen die beiden Stücke von Kevin MacLeod weg, kann auch die Nennung weg.
