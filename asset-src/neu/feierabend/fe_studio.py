# Fotostudio: einzelne Objekte oder Wandfüllungen der „Feierabend“ rendern (Vorschau mit Materialbildern).
#   FE_BILD=1 blender.exe -b --python fe_studio.py -- <Ausgabe.jpg> <Name>[@Winkel[@Abstand[@Höhe[@Zielhöhe]]]] …      (mehrere Namen: nebeneinander; „wand:<füllung>“ an einer Wand)
import bpy, os, sys, time, math
B = os.path.dirname(os.path.abspath(__file__)); a = sys.argv[sys.argv.index('--') + 1:]; aus, namen = a[0], a[1:]; t0 = time.time()
STUDIO = os.path.join(B, 'Studio-%d.blend' % os.getpid()); bpy.ops.wm.read_homefile(use_empty=True); bpy.ops.wm.save_as_mainfile(filepath=STUDIO); os.remove(STUDIO)
ns = {'__name__': '__main__', 'NUR_HELFER': True}
for p in (os.path.join(B, '..', 'huette', 'hk_kit.py'), os.path.join(B, '..', 'eiswerk', 'ew_kit.py'), *[os.path.join(B, f) for f in ('fe_mat.py', 'fe_spiel.py', 'fe_kit.py', 'fe_einrichtung.py')], os.path.join(B, '..', 'huette', 'hk_plan.py')):
    if not os.path.exists(p) or (os.path.basename(p) in ('fe_kit.py', 'fe_einrichtung.py') and os.environ.get('FE_NUR') == '1'): continue
    exec(compile(open(p, encoding='utf-8').read(), p, 'exec'), ns)
ns['HERE'] = B; ns['cycles'](int(os.environ.get('HK_SAMPLES', '48'))); SC = bpy.context.scene; Vector = ns['Vector']; W = ns['W']
SC.world = bpy.data.worlds.new('Studio'); SC.world.use_nodes = True; SC.world.node_tree.nodes['Background'].inputs[0].default_value = (0.9, 0.85, 0.8, 1); SC.world.node_tree.nodes['Background'].inputs[1].default_value = 0.10
b0 = int(os.environ.get('HK_BREIT', '900')); bilder = []
for i, n in enumerate(namen):
    n, *z = n.split('@'); win, ab, ho, zi = [float(v) for v in z + ['25', '3.2', '1.6', '1.05'][len(z):]]; col = bpy.data.collections.new('Buehne%d' % i); SC.collection.children.link(col); ns['CUR'][0] = col; ns['REC'][0] = None
    wand = n.startswith('wand:'); ns['box']('Boden', 14, 14, 0.1, 0, 0, -0.05, ns['M']['marmor'], 0)
    if wand:
        nm = n[5:]; ns['box']('Rueckwand', 0.1, 9, 5, -W - 0.05, 0, 2.5, ns['M']['putz'], 0); ns['DRESS'][nm]() if nm in ns['DRESS'] else ns[nm](); wi = math.radians(win); loc = Vector((-W + math.cos(wi) * ab, math.sin(wi) * ab, ho)); tgt = Vector((-W, 0, zi)); li = Vector((-W + 2.6, 0, 3.8))
    else: ns['PROP'][n](); wi = math.radians(win); loc = Vector((math.sin(wi) * ab, -math.cos(wi) * ab, ho)); tgt = Vector((0, 0, zi)); li = Vector((0, -1.0, 3.8))
    for (dx, dy, s, w, c) in ((0, 0, 1.4, 70, (1, 0.84, 0.66)), (2.6, -1.2, 0.5, 35, (1, 0.8, 0.6)), (-2.6, -1.0, 0.5, 35, (0.8, 0.85, 1.0))): ns['area']('Studio', li + Vector((dx, dy, 0) if not wand else (-dy * 0.3, dx, 0)), (0, 0, 0), s, s, w, c)
    cd = bpy.data.cameras.new('K'); cd.lens = 40; k = bpy.data.objects.new('K', cd); col.objects.link(k); k.location = loc; k.rotation_euler = (tgt - loc).to_track_quat('-Z', 'Y').to_euler()
    for j, c in enumerate(bilder): c[0].hide_render = True
    SC.camera = k; SC.render.resolution_x = b0; SC.render.resolution_y = int(b0 * float(os.environ.get('HK_SEIT', '1.15'))); SC.render.resolution_percentage = 100; f = aus.replace('.jpg', '-%d.jpg' % i); SC.render.filepath = f; dg = bpy.context.evaluated_depsgraph_get(); tr = 0
    for o in col.all_objects:
        if o.type in ('MESH', 'CURVE', 'FONT'): me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); tr += len(me.loop_triangles); o.evaluated_get(dg).to_mesh_clear()
    SC.view_settings.exposure = 0.3; bpy.ops.render.render(write_still=True); bilder.append((col, f)); print('STUDIO %s %d Dreiecke %.0f s' % (n, tr, time.time() - t0))
