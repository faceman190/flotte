# Kasino-Stimmen aufnehmen (Auftrag für eine frische Sitzung)

Ziel: die 392 Sätze aus `src/data/kasinoSprueche.ts` mit dem ElevenLabs-Connector aufnehmen und als `asset-src/voice/kasino/<Kennung>.mp3` ablegen.
Arbeitsordner: `C:\Users\seeli\Desktop\CLAUDE\lf-kasino`, Zweig `kasino-feierabend` (eigener git-Worktree).

Freigabe des Nutzers vom 29.12.2026: Vertonung „Ja“ (23.221 Credits genannt), danach „Nimm credits so viele du brauchst. Wir haben 77.000“.

1. Kostenlos prüfen: `creative_generate_speech` muss getypte Felder haben (`generations_count` Zahl, `estimate_only` Ja/Nein). Steht im Schema nur
   `{"type":"object"}`, kommen die Werte als Text an und werden abgelehnt: nichts aufnehmen, melden.
2. `node scripts/kasino-stimmen.mjs _liste.json` schreibt die fehlenden Aufträge `{id, wer, voice_id, prompt}`. Je Stimme einmal `estimate_only: true`
   (Modell `eleven_v4`). Beim Test kosteten 13 Zeichen 6 Credits je Fassung (50 % Rabatt). Über 30.000 Credits Gesamtsumme: aufhören und fragen.
3. Flow `lZWV5hBihjvxajcIhoed` nutzen, je Satz ein Aufruf mit `generations_count: 1`, Text unverändert. Erst drei Sätze samt Abholen prüfen, dann
   Gruppen. Nie blind wiederholen; Zuordnung Kennung → `session_id`/`generation_id` laufend in `_auftraege.json` festhalten.
4. Dateien laden (Links laufen nach etwa 24 Stunden ab) und prüfen: 392 echte MP3, nicht leer, Länge passt zum Text.
5. `npm run assets`, `npx tsc --noEmit`, `npx vite build`. Im Browser (`kasino-dev`, Port 5190, `/?dev=1`) mit `scripts/kasinotest.js` und
   `scripts/kasinoleben.js` prüfen, dass die Sätze zu hören sind (Klang `v_<Kennung>`) und keine Fehler kommen. `Storage.prototype.setItem` stummschalten.
6. `docs/kasino.md` und `docs/sound/erzeugt.md` ergänzen, `_liste.json` und `_auftraege.json` entfernen, nur eigene Dateien auf `kasino-feierabend` committen.

Grenzen: nicht pushen (weder `main` noch `test`), kein stash, reset, force oder Zweigwechsel. `letzte-flotte` nur lesen. `node_modules` ist eine
Verknüpfung: nichts installieren oder löschen. Sonst nichts erzeugen, was Credits kostet.
