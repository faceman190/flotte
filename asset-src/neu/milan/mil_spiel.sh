#!/bin/sh
# Milan fürs Spiel: Blender-Modell neu bauen, exportieren, vereinfachen (Aufruf aus beliebigem Ordner). Danach im Projektordner: npm run assets
# Zwei Stufen: Milan.glb (nah, alle Teile) und MilanFern.glb (stark vereinfacht; src/models/gltfShips.ts modelInstance schaltet ab sechs Längen um).
set -e
D="$(cd "$(dirname "$0")" && pwd)"; R="$D/../../.."; BL="C:/EXTRA/Blender 5.3/blender.exe"
cd "$D"
"$BL" -b --python mil_lauf.py > mil-konsole.txt 2>&1; tail -1 mil.txt
"$BL" -b Milan.blend --python mil_export.py > mil-konsole-export.txt 2>&1; cat mil-export.txt
# Cockpit für die Ich-Sicht im Flug: seit 01.12.2026 aus dem Cockpit-Baukasten (cp_milan.py liest mil-kanzel.json und Milan.glb, also nach dem Rumpf bauen).
# mil_export_cockpit.py (alte Fassung, Stil 1) wird nicht mehr aufgerufen: es würde MilanCockpit.glb überschreiben.
cd "$R"
node --max-old-space-size=8000 scripts/simplify-hard.mjs asset-src/neu/milan/Milan_roh.glb asset-src/glb/ship/Milan.glb 0.5 0.0004 35 --rotY=-90 2>&1 | tail -1
node --max-old-space-size=8000 scripts/simplify-hard.mjs asset-src/neu/milan/Milan_roh.glb asset-src/glb/ship/MilanFern.glb 0.1 0.003 35 --rotY=-90 2>&1 | tail -1
cd "$D/../cockpit"
"$BL" -b --python cp_milan.py > cp-konsole-milan.txt 2>&1; tail -1 cp-konsole-milan.txt
"$BL" -b CockpitMilan.blend --python cp_export.py -- Milan 0.09 3 > cp-konsole-milan-export.txt 2>&1; cat cp-milan-export.txt
