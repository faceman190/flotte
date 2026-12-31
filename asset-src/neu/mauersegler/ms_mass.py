import bpy, os
B = os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.read_homefile(use_empty=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'mass.blend'))
ns = {'__name__': '__main__'}; p = os.path.join(B, 'ms_kit.py'); exec(compile(open(p, encoding='utf-8').read(), p, 'exec'), ns); globals().update(ns)
BV = make_bvh([rumpf_bm(), fluegel_bm(1)])
def u(x, y): h = BV.ray_cast(Vector((x, y, -5)), Vector((0, 0, 1))); return h[0].z if h[0] else None
def o(x, y): h = BV.ray_cast(Vector((x, y, 9)), Vector((0, 0, -1))); return h[0].z if h[0] else None
print('MASS unten/oben')
for y in (0, 0.25, 0.7, 0.95, 1.05, 1.2, 1.35, 1.5, 1.7, 2.0, 2.4): print('MASS y%.2f ' % y, ' '.join('%s/%s' % ('%.2f' % u(x, y) if u(x, y) else '--', '%.2f' % o(x, y) if o(x, y) else '--') for x in (3.5, 2.5, 1.5, 0.75, 0, -0.75, -1.5, -2.2, -3)))
print('MASS yb', [(x, round(canopy_yb(x), 2), round(top_z(x, 0.6), 2), round(params(x)[0], 2)) for x in (0.9, 0.5, 0, -0.5, -1, -1.5, -2, -2.4, -3, -4)])
