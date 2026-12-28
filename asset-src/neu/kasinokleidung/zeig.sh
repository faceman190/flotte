#!/bin/bash
# zeig.sh name teile [nah=…]: drei Ansichten als Tonmodell nebeneinander
cd "$(dirname "$0")"; w=${WINKEL:-0 90 180}; bash r.sh ton.py $1 $2 $w $3 | grep -iE "error|line"; f=""; for a in $w; do f="$f aus/$1_$a.jpg"; done; node kb.mjs aus/$1.jpg 1000 $f
