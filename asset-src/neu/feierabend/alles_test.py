import bpy, os, sys, traceback
B = os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.read_homefile(use_empty=True); p = os.path.join(B, 'Studio-t.blend'); bpy.ops.wm.save_as_mainfile(filepath=p); os.remove(p)
ns = {'__name__': '__main__', 'NUR_HELFER': True}
for p in ('../huette/hk_kit.py', '../eiswerk/ew_kit.py', 'fe_mat.py', 'fe_spiel.py', 'fe_kit.py', 'fe_einrichtung.py'): p = os.path.join(B, p); exec(compile(open(p, encoding='utf-8').read(), p, 'exec'), ns)
class D(dict):
    def __missing__(s, k): print('FEHLT-MATERIAL', k); s[k] = s['champ']; return s[k]
ns['M'] = D(ns['M'])
def t(n, f):
    c = bpy.data.collections.new(n); bpy.context.scene.collection.children.link(c); ns['CUR'][0] = c; ns['REC'][0] = None
    try: f()
    except Exception: print('FEHLER', n, traceback.format_exc().strip().split('\n')[-5:])
    ns['REC'][0] = None; dg = bpy.context.evaluated_depsgraph_get(); tr = 0
    for o in c.all_objects:
        if o.type in ('MESH', 'CURVE', 'FONT'): e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); tr += len(me.loop_triangles); e.to_mesh_clear()
    print('TEIL', n, tr); bpy.data.collections.remove(c)
own = lambda f: f.__code__.co_filename.endswith(('fe_kit.py', 'fe_einrichtung.py', 'fe_spiel.py', 'fe_mat.py'))
for n, f in ns['DRESS'].items(): t('d ' + n, f)
for n, f in ns['PROP'].items(): t('p ' + n, f)
for k in ('gang0', 'gang1', 'raumK', 'raumV', 'raumS', 'raumSa', 'raumSb', 'raumB'):
    ns['ART'][0] = k
    if k[0] == 'g': t(k, lambda: ns['build_gang'](['W', 'D', 'W', 'O', 'k', 'x', 'x', 'x'], ns['CUR'][0], ns['CUR'][0]))
    else: t(k, lambda: ns['build_raum'](['W', 'F' if k == 'raumB' else 'W', 'X', 'O'], ns['CUR'][0], ns['CUR'][0])); 
