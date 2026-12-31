# Mauersegler bauen und rendern: blender -b --python ms_lauf.py -- [ansicht[:fw,leiter,kanzel] … | nichts]   (KOR_SAMPLES, BREITE)
import bpy, os, sys, time, traceback, json
B = os.path.dirname(os.path.abspath(__file__)); a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; t0 = time.time()
try:
    bpy.ops.wm.read_homefile(use_empty=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'Mauersegler.blend'))
    ns = {'__name__': '__main__'}
    for n in ('ms_kit.py', 'ms_teile.py', 'ms_waffen.py', 'ms_metall.py'):
        p = os.path.join(B, n)
        if os.path.exists(p): exec(compile(open(p, encoding='utf-8').read(), p, 'exec'), ns)
    ns['bauen'](); 
    if 'metall_an' in ns: ns['metall_an']()
    bpy.ops.wm.save_mainfile(); print('MS gebaut %.0f s' % (time.time() - t0), json.dumps(ns['extents']()), 'Dreiecke', ns['tris'](), flush=True)
    if a == ['ecken']: ns['ecken_backen'](); a = []
    if a:
        ns['cycles'](int(os.environ.get('KOR_SAMPLES', '48'))); b = int(os.environ.get('BREITE', '1280'))
        for v in a:
            v, _, z = v.partition(':'); ns['werfer_auf'](1.0 if v.endswith('!') else 0.0); v = v.rstrip('!'); ns['zustand2'](*[float(q) for q in z.split(',')]) if z else ns['zustand2'](0, 1, 0)
            ns['probe'](v, os.path.join(B, 'probe-' + v + ('-' + z.replace(',', '_') if z else '') + '.jpg'), (b, b * 9 // 16)); print('MS', v, '%.0f s' % (time.time() - t0), flush=True)
except Exception: print('MS FEHLER', traceback.format_exc()[-2500:])
