# Schaubild der Kasinodinge: blender [-b] asset-src/neu/kasinodinge/Kasinodinge.blend --python kd_studio.py -- <ziel.png> [marken|bar|deko]
import bpy, math, sys, os, json
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; ZIEL = A[0]; WAS = A[1]; TW = os.path.join(os.path.dirname(bpy.data.filepath), '..', '..', 'tex-world')
D = json.load(open(os.path.join(TW, '..', 'data', 'kasinodinge.json')))['innen']
sc = bpy.context.scene; C = sc.collection; vorlage = {o.name: o for o in bpy.data.objects}
for o in vorlage.values(): o.hide_render = o.hide_viewport = True
def P(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def setz(n, **k):
    m = bpy.data.materials.get('kd_' + n)
    if not m: return
    b = P(m)
    for a, v in k.items():
        s = b.inputs[{'c': 'Base Color', 'r': 'Roughness', 'm': 'Metallic', 't': 'Transmission Weight', 'i': 'IOR', 's': 'Subsurface Weight', 'e': 'Emission Strength', 'ec': 'Emission Color'}[a]]; s.default_value = (*v, 1) if isinstance(v, tuple) else v
for n, k in {'stahl': dict(c=(.62, .62, .63), r=.2, m=1.), 'gold': dict(c=(.83, .58, .25), r=.2, m=1.), 'glas': dict(c=(1, 1, 1), r=0., t=1., i=1.5), 'glas_matt': dict(c=(.85, .95, 1), r=.28, t=1.), 'glas_braun': dict(c=(.32, .10, .02), r=.03, t=1.), 'glas_gruen': dict(c=(.05, .25, .09), r=.03, t=1.), 'eis': dict(c=(.96, .99, 1), r=.07, t=1., i=1.31), 'gummi': dict(c=(.015, .015, .017), r=.6), 'holz': dict(c=(.24, .10, .04), r=.4), 'kork': dict(c=(.55, .33, .16), r=.9), 'lack': dict(c=(.01, .01, .012), r=.15), 'leder': dict(c=(.14, .035, .03), r=.5), 'porzellan': dict(c=(.9, .88, .83), r=.12), 'schaum': dict(c=(.86, .72, .5), r=.7, s=.4), 'frucht': dict(r=.35, s=.15), 'blatt': dict(r=.5, s=.1),
             'saft_bernstein': dict(c=(.75, .27, .03), r=0., t=1., i=1.33), 'saft_glut': dict(c=(.85, .13, .02), r=0., t=1., i=1.33), 'saft_klar': dict(c=(.86, .96, 1), r=0., t=1., i=1.33), 'saft_malz': dict(c=(.10, .03, .01), r=0., t=1., i=1.33), 'saft_honig': dict(c=(.9, .55, .07), r=0., t=1., i=1.33)}.items(): setz(n, **k)
def bild(n, datei, ziel='Base Color', nc=False, nor=False):
    m = bpy.data.materials['kd_' + n]; t = m.node_tree; b = P(m); i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(os.path.join(TW, datei)); i.interpolation = 'Cubic'
    if nc: i.image.colorspace_settings.name = 'Non-Color'
    if nor: q = t.nodes.new('ShaderNodeNormalMap'); t.links.new(i.outputs[0], q.inputs[1]); t.links.new(q.outputs[0], b.inputs['Normal'])
    elif ziel == 'orm': s = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(i.outputs[0], s.inputs[0]); t.links.new(s.outputs[1], b.inputs['Roughness']); t.links.new(s.outputs[2], b.inputs['Metallic'])
    else: t.links.new(i.outputs[0], b.inputs[ziel])
bild('marke', 'kd_marken_c.png'); bild('marke', 'kd_marken_n.png', nc=True, nor=True); bild('marke', 'kd_marken_orm.png', 'orm', True); bild('karte', 'kd_karten_c.png'); bild('etikett', 'kd_etiketten_c.png'); setz('karte', r=.4); setz('etikett', r=.55)
for n in ('frucht', 'blatt'): m = bpy.data.materials['kd_' + n]; v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; m.node_tree.links.new(v.outputs[0], P(m).inputs['Base Color'])
def stell(n, ort, rot=(0, 0, 0), eltern=None):
    o = vorlage[n].copy(); C.objects.link(o); o.hide_render = o.hide_viewport = False
    if eltern: o.parent = eltern; o.location = ort; o.rotation_euler = rot
    else: o.parent = None; o.location = ort; o.rotation_euler = rot
    for k in vorlage[n].children: q = stell(k.name, k.location, k.rotation_euler, o)
    return o
def uvneu(o, f): o.data = o.data.copy(); [setattr(l, 'uv', f(*l.uv)) for l in o.data.uv_layers[0].data]
def marke(i, ort, rot=(0, 0, 0)):
    o = stell('marke', ort, rot); uvneu(o, lambda u, v: ((i % 4 + u) / 4, 1 - (i // 4 + 1 - v) / 2) if u < 1.5 else ((3 + (u - 2)) / 4, 1 - (512 + (i + 1 - v) * 73) / 1024)); return o
def karte(i, ort, rot=(0, 0, 0)):
    b = 52; o = stell('karte', ort, rot); z = lambda k, u, v: ((k % 8 + u) / 8, 1 - (k // 8 + 1 - v) / 7); uvneu(o, lambda u, v: z(i, u, v) if u < 1.5 else z(b, u - 2, v) if u < 3.5 else z(0, .5, .5)); return o
def saft(glas, ort, c, voll, m='saft_x'):
    import bmesh; p = D[glas]['p']; h = D[glas]['h'] * voll; Q = [(r, z) for r, z in p if z < h]; a, b = Q[-1], next(q for q in p if q[1] >= h); t = (h - a[1]) / max(1e-6, b[1] - a[1]); Q += [(a[0] + (b[0] - a[0]) * t, h), (0, h)]; Q = [(0, Q[0][1])] + Q
    bm = bmesh.new(); R = [[bm.verts.new((max(1e-5, r) * math.cos(k / 48 * 2 * math.pi), max(1e-5, r) * math.sin(k / 48 * 2 * math.pi), z)) for k in range(48)] for r, z in Q]
    [bm.faces.new((a[k], a[(k + 1) % 48], b[(k + 1) % 48], b[k])) for a, b in zip(R, R[1:]) for k in range(48)]; me = bpy.data.meshes.new('saft'); bm.to_mesh(me); [setattr(q, 'use_smooth', True) for q in me.polygons]; me.set_sharp_from_angle(angle=.6); o = bpy.data.objects.new('saft', me); C.objects.link(o); o.location = ort
    M = bpy.data.materials.new('s'); M.use_nodes = True; me.materials.append(M); q = P(M); q.inputs['Base Color'].default_value = (*c, 1); q.inputs['Transmission Weight'].default_value = 1; q.inputs['Roughness'].default_value = 0; q.inputs['IOR'].default_value = 1.33
def flaeche(c, r, m=0.):
    me = bpy.data.meshes.new('f'); me.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('f', me); C.objects.link(o); M = bpy.data.materials.new('f'); M.use_nodes = True; me.materials.append(M); P(M).inputs['Base Color'].default_value = (*c, 1); P(M).inputs['Roughness'].default_value = r
def licht(ort, ziel, w, e, c=(1, .9, .78)):
    l = bpy.data.lights.new('l', 'AREA'); l.size = w; l.energy = e; l.color = c; o = bpy.data.objects.new('l', l); C.objects.link(o); o.location = ort; o.rotation_euler = (Vector(ziel) - Vector(ort)).to_track_quat('-Z', 'Y').to_euler()
def kam(ort, ziel, mm):
    k = bpy.data.cameras.new('k'); k.lens = mm; k.dof.use_dof = False; o = bpy.data.objects.new('k', k); C.objects.link(o); o.location = ort; o.rotation_euler = (Vector(ziel) - Vector(ort)).to_track_quat('-Z', 'Y').to_euler(); k.clip_start = .01; sc.camera = o
import random; R = random.Random(3)
if WAS == 'marken':
    flaeche((.006, .05, .045), .95)
    for i in range(7):
        x = (i - 3) * .052
        for k in range((5, 9, 12, 7, 6, 4, 3)[i]): marke(i, (x + R.uniform(-.0004, .0004), .045, k * .0034), (0, 0, R.uniform(0, 6)))
        marke(i, (x, -.022, .0), (0, 0, R.uniform(-.3, .3)))
    marke(2, (.21, -.03, .012), (1.15, 0, .5))
    for q, i in enumerate((12, 23, 37, 49)): karte(i, (-.11 + q * .072, -.115, q * .0006), (0, 0, R.uniform(-.06, .06)))
    karte(52, (.185, -.115, .0), (math.pi, 0, .1)); kam((.0, -.42, .30), (0, -.035, 0), 48)
elif WAS == 'bar':
    flaeche((.02, .017, .016), .12); x = -.42
    for n in ('kernschmelze', 'schichtende', 'kaltstart', 'grubenmalz', 'zapfenstreich', 'goldregen', 'bordbitter'): stell('flasche_' + n, (x, .13, 0), (0, 0, R.uniform(-.15, .15))); x += .125
    stell('karaffe', (.47, .13, 0)); stell('shaker', (-.42, -.03, 0)); stell('eiskuebel', (.44, -.03, 0)); [stell('eis%d' % (1 + k % 3), (.44 + R.uniform(-.04, .04), -.03 + R.uniform(-.04, .04), .09 + R.uniform(0, .03)), (R.uniform(0, 3), R.uniform(0, 3), 0)) for k in range(26)]; stell('messbecher', (-.335, -.05, 0)); stell('barloeffel', (-.335, -.0, .003), (math.pi / 2, 0, .9)); stell('schneidbrett', (.27, -.13, 0), (0, 0, .1))
    for i, (g, c, v) in enumerate((('glas_tumbler', (.8, .33, .05), .6), ('glas_long', (.95, .42, .06), .84), ('glas_kelch', (.95, .10, .03), .8), ('glas_kurz', (.75, .93, 1), .82), ('glas_krug', (.10, .03, .01), .8), ('glas_wasser', (.93, .98, 1), .8))):
        X = -.21 + i * .105; y = -.09 - .02 * (i % 2); stell('untersetzer', (X, y, 0)); z = .0028; stell(g, (X, y, z)); saft(g, (X, y, z), c, v)
        if i == 0: stell('eiskugel', (X, y, z + .016)); stell('zeste', (X + .026, y, z + .062), (.5, .4, 0))
        if i == 1: [stell('eis%d' % (1 + k % 3), (X + (.007 if k % 2 else -.007), y, z + .018 + k * .021), (.3 * k, .5, k)) for k in range(5)]; stell('orange', (X - .034, y, z + .138), (math.pi / 2, 0, .3)); stell('halm', (X + .012, y + .004, z + .016), (0, .10, 0))
        if i == 2: stell('kirsche', (X + .012, y - .004, z + .092), (.2, .3, 0))
        if i == 4: stell('schaum', (X, y, z + .094))
        if i == 5: stell('eis1', (X, y, z + .06), (.4, .2, 0)); stell('zitrone', (X + .033, y, z + .104), (math.pi / 2, 0, .4))
    kam((.02, -.92, .40), (.02, -.0, .085), 44)
else:
    flaeche((.02, .017, .016), .2)
    for i, n in enumerate(('orange', 'zitrone', 'limette', 'gurke', 'zeste', 'minze', 'basilikum', 'kirsche', 'himbeere', 'eis1', 'eis2', 'eiskugel')): stell(n, (-.15 + (i % 6) * .06, .03 - (i // 6) * .065, .002 if i < 4 else .01 if n in ('minze', 'basilikum') else 0))
    kam((0, -.30, .22), (0, -.005, 0), 45)
licht((-.8, -.5, 1.2), (0, 0, 0), .5, 14); licht((.9, .3, .9), (0, 0, 0), .4, 10, (.8, .9, 1)); licht((0, .9, .8), (0, 0, .05), .9, 12, (1, .75, .5)); sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.06, .055, .05, 1)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 1600, 900; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .5
try: p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; sc.cycles.device = 'GPU'
except Exception as e: print(e)
sc.render.filepath = ZIEL; bpy.ops.render.render(write_still=True)
