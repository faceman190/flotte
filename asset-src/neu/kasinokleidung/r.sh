#!/bin/bash
# r.sh skript [args]   Blender ohne Fenster, nur wichtige Zeilen
cd "$(dirname "$0")"; "/c/EXTRA/Blender 5.3/blender.exe" -b --python "$1" -- "${@:2}" 2>&1 | grep -vE "cycles|^Blender|glTF|INFO|^$|\| (read|render|blend)|HIPEW|Info: Saved|^Read" 
