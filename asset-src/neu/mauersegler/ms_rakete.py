# Schwarmrakete SR-5 des Mauerseglers im Flug (31.12.2026): blender -b --python ms_rakete.py   → asset-src/glb/deco/Schwarmrakete.glb
# Knoten „Traeger“ (die Rakete) und „Segler“ (die fünf Teile, in die sie zerfällt: Sichelflügel und Gabelschwanz wie der Vogel). Nase +Z im Spiel, 1 m = 1 m.
import bpy, bmesh, math, os
B = os.path.dirname(os.path.abspath(__file__)); PI = math.pi; bpy.ops.wm.read_homefile(use_empty=True); SC = bpy.context.scene
def mk(n, col, me, ro, em=None, es=0.0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = me; b.inputs['Roughness'].default_value = ro
    if em: b.inputs['Emission Color'].default_value = (*em, 1); b.inputs['Emission Strength'].default_value = es
    return m
M = dict(weiss=mk('Fk hell', (.62, .63, .63), .25, .32), chrom=mk('Fk poliert', (.82, .83, .84), 1, .10), gelb=mk('Fk gelb', (.55, .33, .035), .1, .45), dunkel=mk('Fk dunkel', (.03, .03, .035), .5, .5), glut=mk('Fk Glut', (.3, .7, 1), 0, .3, (.2, .6, 1), 3))
OB = []
def netz(n, V, F, m, glatt=True, dicke=0):
    me = bpy.data.meshes.new(n); me.from_pydata(V, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = glatt
    if glatt: me.set_sharp_from_angle(angle=math.radians(35))
    me.materials.append(M[m]); o = bpy.data.objects.new(n, me); SC.collection.objects.link(o); OB.append(o); return o
def dreh(n, prof, m, k=32, c=(0, 0)):
    V = [(x, c[0] + r * math.cos(2 * PI * j / k), c[1] + r * math.sin(2 * PI * j / k)) for x, r in prof for j in range(k)]
    return netz(n, V, [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(prof) - 1) for j in range(k)], m)
def platte(n, umriss, t, m, a=0.0, r0=0.0):      # Flosse: Umriss (x, r) in der Ebene, Dicke t, um a gedreht
    q = []
    for sg in (1, -1): q += [(x, (r + r0) * math.cos(a) - sg * t * math.sin(a) * (1 - .75 * r / max(p[1] for p in umriss)), (r + r0) * math.sin(a) + sg * t * math.cos(a) * (1 - .75 * r / max(p[1] for p in umriss))) for x, r in umriss]
    k = len(umriss); return netz(n, q, [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m, False)
def fertig(name):
    for o in bpy.data.objects: o.select_set(o in OB)
    bpy.context.view_layer.objects.active = OB[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.data.transform(__import__('mathutils').Matrix.Rotation(-PI / 2, 4, 'Z')); o.name = o.data.name = name; OB.clear()
# Träger: 1,5 m
dreh('Mantel', [(-.62, .058), (-.60, .070), (-.40, .074), (.50, .074), (.56, .071), (.565, .062), (.55, .058)], 'weiss'); dreh('Boden', [(.552, .060), (.552, .0001)], 'dunkel')
for x, b in ((.40, .028), (-.36, .012)): dreh('Band', [(x - b, .0742), (x - b, .0756), (x + b, .0756), (x + b, .0742)], 'gelb')
for x in (.18, -.10, .50): dreh('Naht', [(x - .003, .0741), (x - .003, .0746), (x + .003, .0746), (x + .003, .0741)], 'dunkel')
dreh('Duese', [(-.60, .050), (-.70, .056), (-.74, .060), (-.74, .054), (-.66, .034), (-.62, .001)], 'dunkel'); dreh('Duesenglut', [(-.665, .036), (-.665, .0001)], 'glut')
for j in range(4):
    a = PI / 4 + j * PI / 2; platte('Leitflosse', [(-.60, 0), (-.34, 0), (-.50, .14), (-.68, .19), (-.70, .185), (-.64, .10)], .006, 'chrom', a, .070); platte('Vorflosse', [(.26, 0), (.38, 0), (.27, .055), (.235, .055)], .004, 'chrom', a, .072)
for k in range(5):
    c = (0, 0) if k == 0 else (.038 * math.cos(PI / 4 + k * PI / 2), .038 * math.sin(PI / 4 + k * PI / 2)); L = .20 if k == 0 else .15
    dreh('Spitze', [(.55 + L * e, .0185 * (1 - e ** 1.7) + .0002) for e in (0, .2, .4, .6, .78, .9, 1)], 'chrom', 16, c); dreh('Auge', [(.55 + L * .40, .0150), (.55 + L * .40, .0168), (.55 + L * .46, .0160), (.55 + L * .46, .0140)], 'glut', 16, c)
fertig('Traeger')
# Segler: 0,95 m lang, 1,1 m Spannweite
dreh('Rumpf', [(.42 - .84 * e, .046 * (max(0, math.sin(PI * min(1, e * 1.02) ** .62)) ** .8) + .001) for e in [i / 22 for i in range(23)]], 'chrom', 24); dreh('Auge', [(.30, .0275), (.30, .0310), (.275, .0345), (.275, .0310)], 'glut', 24)
def bez(p, n=14): return [tuple(sum(w * q[k] for w, q in zip(((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3), p)) for k in (0, 1)) for t in [i / n for i in range(n + 1)]]
for sg in (1, -1):
    vk = bez(((.16, .0), (.20, .22), (.02, .42), (-.30, .56))); hk = bez(((-.30, .56), (-.06, .36), (-.03, .20), (-.07, .0)))
    o = platte('Fluegel', vk + hk[1:], .011, 'chrom', 0 if sg > 0 else PI, .012)
    for v in o.data.vertices: v.co.z += .22 * v.co.y * v.co.y      # Möwenknick
    hi = [(x + .012, r) for x, r in hk]; g = platte('Hinterkante', [(x - .012, r * .93) for x, r in hk[2:]] + [(x + .004, r * .93) for x, r in hk[2:]][::-1], .008, 'glut', 0 if sg > 0 else PI, .012)
    for v in g.data.vertices: v.co.z += .22 * v.co.y * v.co.y
    platte('Schwanz', [(-.30, 0), (-.40, 0), (-.56, .13), (-.52, .06)], .006, 'gelb', 0 if sg > 0 else PI, .008)
fertig('Segler')
p = os.path.join(B, '..', '..', 'glb', 'deco', 'Schwarmrakete.glb'); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_yup=True, export_apply=True, export_cameras=False, export_lights=False, export_animations=False)
print('FK', {o.name: len(o.data.polygons) for o in bpy.data.objects}, os.path.getsize(p))
