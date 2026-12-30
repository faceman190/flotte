# Salondeck der „Feierabend“ ohne Fenster bauen, Daten schreiben, rendern oder backen:
#   blender.exe -b --python fe_lauf.py -- [Ansicht ... | alle | backen]
# Baut FeierabendDeck.blend neu (../huette/hk_kit.py, ../eiswerk/ew_kit.py, fe_kit.py, fe_deck.py), schreibt asset-src/data/deck_feierabend.json und lm2_feierabend.json.
# Mit Ansichten: Vorschaubilder deck-<ansicht>.jpg. Mit „backen“: danach ../bastion/lm2_raum.py (Lichtraum 2) mit lm2_feierabend.json; die Datei
# wird dann nicht mehr gespeichert (lm2_raum.py löst die Bausteine auf). Fortschritt in fe-deck.txt, beim Backen zusätzlich lm2-feierabend.txt.
import bpy, os, sys, json, time, traceback
B = os.path.dirname(os.path.abspath(__file__))
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
TEIL_ = os.environ.get('FE_TEIL', ''); mark = os.path.join(B, 'fe-deck%s.txt' % TEIL_); LOG = []      # FE_TEIL=2: zweiter Lauf nebenher (nur Ansichten)
def note(s): LOG.append(s); open(mark, 'w', encoding='utf-8').write('\n'.join(LOG))
t0 = time.time()
try:
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'FeierabendDeck%s.blend' % TEIL_))
    ns = {'__name__': '__main__'}
    for p in (os.path.join(B, '..', 'huette', 'hk_kit.py'), os.path.join(B, '..', 'eiswerk', 'ew_kit.py'), *[os.path.join(B, f + '.py') for f in ('fe_mat', 'fe_spiel', 'fe_kit', 'fe_einrichtung', 'fe_tische', 'fe_deck')]):
        exec(compile(open(p, encoding='utf-8').read(), p, 'exec'), ns)
    bpy.ops.wm.save_mainfile()
    note('gebaut %s in %.0f s' % (json.dumps(ns['result'], ensure_ascii=False), time.time() - t0))
    note('Dreiecke %s' % json.dumps(ns['tris']()))
    views = [v for v in a if v != 'backen']
    if views:
        ns['cycles'](int(os.environ.get('HK_SAMPLES', '48'))); bpy.context.scene.render.use_persistent_data = True
        for v in (list(ns['CAMS']) if views == ['alle'] else views):
            tv = time.time(); ns['view'](v, os.path.join(B, 'deck-' + v.split(' ')[0].lower() + '.jpg'), (int(os.environ.get('HK_BREIT', '1600')), int(os.environ.get('HK_BREIT', '1600')) * 9 // 16))
            note('%s in %.0f s' % (v, time.time() - tv))
    if 'backen' in a:
        bpy.app.timers.register = lambda fn, first_interval=0, persistent=False: fn()
        opt = json.load(open(os.path.join(B, 'lm2_feierabend.json'), encoding='utf-8'))
        p = os.path.join(B, '..', 'bastion', 'lm2_raum.py'); exec(compile(open(p, encoding='utf-8').read(), p, 'exec'), {'__name__': '__main__', 'OPT': opt})
    note('FERTIG nach %.0f s' % (time.time() - t0))
except Exception:
    note('FEHLER ' + traceback.format_exc()[-3000:])
