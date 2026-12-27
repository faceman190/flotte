# ansicht.sh "A Promenade" "B Kasse" …   zwei Blender nebeneinander, kleine Vorschau
cd "$(dirname "$0")"; export FE_BILD=1 HK_BREIT=${HK_BREIT:-960} HK_SAMPLES=${HK_SAMPLES:-12}; a=(); b=(); i=0; for v in "$@"; do if [ $((i%2)) = 0 ]; then a+=("$v"); else b+=("$v"); fi; i=$((i+1)); done
"/c/EXTRA/Blender 5.3/blender.exe" -b --python fe_lauf.py -- "${a[@]}" >/dev/null 2>&1 &
[ ${#b[@]} -gt 0 ] && FE_TEIL=2 "/c/EXTRA/Blender 5.3/blender.exe" -b --python fe_lauf.py -- "${b[@]}" >/dev/null 2>&1 &
wait; tail -c 900 fe-deck.txt; [ ${#b[@]} -gt 0 ] && tail -c 500 fe-deck2.txt; rm -f FeierabendDeck2.blend FeierabendDeck2.blend1
