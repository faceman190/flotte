# Mauersegler: Cockpit für die Ich-Sicht im Flug (30.12.2026). Baut auf cp_milan.py auf (gleiche Sitzhaltung: Seitenknüppel rechts, zwei Schubhebel links),
# mit eigener Kanzel (../mauersegler/ms-kanzel.json) und eigenem Charakter: blankes Blech statt Taubengrau, braunes Leder an Sitz, Matten und Blendschutz,
# krähengelbe Griffe, runde Triebwerksuhren in der Mitte der Tafel.
#   blender -b --python cp_mauersegler.py -- [bild:spiel …]   →  CockpitMauersegler.blend, cp-mauersegler.json;  danach cp_export.py -- Mauersegler 0.09 3
import bpy, sys, os, json
B = os.path.dirname(os.path.abspath(__file__)); _q = open(os.path.join(B, 'cp_milan.py'), encoding='utf-8').read(); _haupt = __name__
def _e(a, b, n=1):
    global _q
    assert _q.count(a) == n, (a, _q.count(a)); _q = _q.replace(a, b)
_e("NAME, LAENGE = 'Milan', 15.82", "NAME, LAENGE = 'Mauersegler', 16.52"); _e("AUGE = Vector((0.0, 2.077, 1.08))", "AUGE = Vector((0.0, 0.2, 1.132))")
_e("'..', 'milan', 'mil-kanzel.json'", "'..', 'mauersegler', 'ms-kanzel.json'"); _e("KDY, KDZ = -0.283, -2.14", "KDY, KDZ = 1.79, -1.8877")
_e("x = 1.95; k = 0", "x = -1.95; k = 0"); _e("while x < 3.05", "while x < -0.55"); _e("for x in (1.95, 3.03)", "for x in (-1.95, -0.57)"); _e("for x in (1.9, 2.8, 3.8)", "for x in (-2.0, -1.2, -0.2)")
_e("if hw < 0.3: continue", "if hw < 0.16: continue")
_e("'typ_ml'", "'typ_ms'", 2); _e("'kennung_ml'", "'kennung_ms'"); _e("'checkliste_ml'", "'checkliste_ms'"); _e("'cp-milan.json'", "'cp-mauersegler.json'"); _e("'cp-milan-%s.jpg'", "'cp-mauersegler-%s.jpg'"); _e("'CockpitMilan.blend'", "'CockpitMauersegler.blend'")
_e("for k, x in enumerate((-0.12, -0.04, 0.04, 0.12)): drehgeber((x, 0.0, zl + 0.012), 0.02 if k in (1, 2) else 0.016, 'Licht Warm' if k in (1, 2) else 'Licht Kalt')",
   "for x, u, w in ((-0.135, 'uhr_druck', 35.0), (-0.045, 'uhr_temp', -20.0), (0.045, 'uhr_temp', -12.0), (0.135, 'uhr_druck', 48.0)): uhr(x, zl + 0.016, 0.04, u, w)")
_e("aufkleber('typ_ms', 0.13, (0, 0, zl - 0.042), hub=0.0008)", "aufkleber('typ_ms', 0.12, (0, 0, zl - 0.05), hub=0.0008)")
# Farben: Blech, Leder, Gelb
_e("akzent=(0.115, 0.03, 0.004)", "akzent=(0.17, 0.082, 0.005)"); _e("umfaerben('Formteil hell', (0.03, 0.032, 0.035), rough=0.55)", "umfaerben('Formteil hell', (0.105, 0.108, 0.112), metal=0.85, rough=0.36)")
_e("mat('Stoff fein', (0.03, 0.032, 0.036), 0.0, 0.95); mat('Stoff fein rot', (0.09, 0.024, 0.004), 0.0, 0.95)", "mat('Stoff fein', (0.052, 0.022, 0.009), 0.0, 0.62); mat('Stoff fein rot', (0.13, 0.062, 0.004), 0.0, 0.9)")
_e("mat('Formteil alu', (0.06, 0.063, 0.068), 0.4, 0.4)", "mat('Formteil alu', (0.14, 0.143, 0.148), 0.9, 0.3)")
exec(compile(_q, 'cp_milan.py (Mauersegler)', 'exec'), globals())
