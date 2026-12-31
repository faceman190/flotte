# Schnelle Formprobe: blender -b --python ms_probe.py -- <ansicht …>   (nur große Flächen, blankes Metall, Himmelsspiegelung)
import bpy, os, sys, time
B = os.path.dirname(os.path.abspath(__file__)); a = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_homefile(use_empty=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'Mauersegler.blend'))
ns = {'__name__': '__main__', 'NUR_FORM': True}; p = os.path.join(B, 'ms_kit.py'); exec(compile(open(p, encoding='utf-8').read(), p, 'exec'), ns)
globals().update(ns)
mesh_obj('Rumpf', rumpf_bm(), HULLM, True, C_HULL)
for s in (1, -1): mesh_obj('Fluegel ' + ('links' if s > 0 else 'rechts'), fluegel_bm(s), HULLM, True, C_HULL); gondel(s)
canopy(); hutze()
studio()
cycles(48)
for v in a: probe(v, os.path.join(B, 'probe-' + v + '.jpg'))
print('OK', extents())
