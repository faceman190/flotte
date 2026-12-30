# Munition zu Fuß

Seit Alpha 1.83 ist Munition ein echter Gegenstand. Jedes Nachladen nimmt ein Magazin aus dem Rucksack. Ist keins mehr da und die Waffe leer, schießt sie nicht mehr.

## Regeln

- **Magazine** sind Gegenstände der Art `magazin`, stapelbar (3 bis 20 je Platz). Wo eine Waffe Wechselmagazine hat, ist es dasselbe Teil wie an der Werkbank (`wt_ka68_magazin`), sonst eine eigene Munition (`mun_hf16`, `mun_40mm` …).
- **Nur der Rucksack zählt.** Was im Spind liegt, fehlt unterwegs.
- **Halbvoll gewechselt:** Die restlichen Schuss gehen nicht verloren. Sie sammeln sich als lose Schuss (`P.munRest`); reicht es für ein ganzes Magazin, liegt wieder eines im Rucksack. Ohne volles Magazin lädt die Waffe den Rest.
- **Geladen bleibt geladen:** Weglegen und Anlegen füllt eine Waffe nicht auf (`P.geladen`).
- **Granatwerfer** unter dem Lauf (Taste N): eine 40-mm-Granate je Schuss.
- **Ohne Munition:** nur Schneidbrenner K-12 und Splitterwerfer.
- **Werkbank:** Ein anderes Magazin kommt voll in die Waffe, das alte geht samt Rest zurück in den Rucksack.

## Woher

- Ausrüster, Kategorie „Munition“: einzeln oder im Fünferpack, Magazine der eigenen Waffen stehen oben. Für eigene Waffen braucht man nie einen Rang (`kaufSperre`).
- Beute (`muniFund`): Drohnen und Plünderer (30 bis 45 %), Kisten (35 bis 50 %), Anführer und große Kisten immer.
- Neue Piloten starten mit KM-24 und gefüllten Magazinen.

## Ältere Spielstände

`waffenUmzug` in `src/game/munition.ts` läuft einmal beim Laden: Die neun Waffen ohne Hersteller werden getauscht, für jede eigene Waffe gibt es einen Anfangsvorrat (sechs Magazine für die Waffe in der Hand, je drei für die anderen).

| alt | neu |
|---|---|
| P-7 | KP-29 |
| SP-12 | KP-29 T |
| SM-4 | KM-24 |
| AR-39 | KA-68 |
| KG-30 | KA-68 D |
| Enterflinte | KF-12 |
| TF-8 | KF-12 T |
| Impulsgewehr | VA-60 P |
| GW-40 | KA-68 G, dazu 1.480 Cr und sechs 40-mm-Granaten |

Die Quelldateien der alten Modelle liegen in `asset-src/alt/waffen`, ausgeliefert werden sie nicht mehr.

## Aufbau

- `src/data/munition.ts`: welche Munition zu welcher Waffe gehört (`muniVon`, `MUN_INFO`). Preise und Stapel: `magPreis`, `magStapel` in `src/data/werkbank.ts`.
- `src/game/munition.ts`: Vorrat, Nachladen, Reste, Funde, Umzug. `src/game/footgun.ts`: Waffe in der Hand.
- Anzeige: `src/ui/footHud.ts` (Schuss, Magazine, „Keine Munition“).
- Bilder der losen Munition: `asset-src/neu/mun_bilder.py` in Blender, danach `node scripts/build-handwaffen.mjs bilder`.
