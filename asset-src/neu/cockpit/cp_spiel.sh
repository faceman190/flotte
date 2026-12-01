#!/bin/sh
# Cockpits (Stil 2) fürs Spiel: bauen, exportieren (Aufruf aus beliebigem Ordner). Danach im Projektordner: npm run assets
# Zweites Argument von cp_export.py: längste Kante nach dem Teilen (Kormoran gröber, die Brücke ist groß).
set -e
D="$(cd "$(dirname "$0")" && pwd)"; BL="${BLENDER:-C:/EXTRA/Blender 5.3/blender.exe}"
cd "$D"
"$BL" -b --python cp_dohle.py > cp-konsole-dohle.txt 2>&1
"$BL" -b CockpitDohle.blend --python cp_export.py -- Dohle >> cp-konsole-dohle.txt 2>&1; cat cp-dohle-export.txt
"$BL" -b --python cp_kormoran.py > cp-konsole-kormoran.txt 2>&1
"$BL" -b CockpitKormoran.blend --python cp_export.py -- Kormoran 0.14 >> cp-konsole-kormoran.txt 2>&1; cat cp-kormoran-export.txt
"$BL" -b --python cp_wuerger.py > cp-konsole-wuerger.txt 2>&1
"$BL" -b CockpitWuerger.blend --python cp_export.py -- Wuerger 0.09 3 >> cp-konsole-wuerger.txt 2>&1; cat cp-wuerger-export.txt
"$BL" -b --python cp_elster.py > cp-konsole-elster.txt 2>&1
"$BL" -b CockpitElster.blend --python cp_export.py -- Elster >> cp-konsole-elster.txt 2>&1; cat cp-elster-export.txt
"$BL" -b --python cp_wisent.py > cp-konsole-wisent.txt 2>&1
"$BL" -b CockpitWisent.blend --python cp_export.py -- Wisent 0.18 3 >> cp-konsole-wisent.txt 2>&1; cat cp-wisent-export.txt
# danach im Projektordner: npm run assets && node scripts/build-gesicht.mjs (build-assets kennt die Gesichtsdateien nicht und entfernt sie sonst)
