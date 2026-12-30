# Bilder der losen Munition (mun_*.png) fuer Laden und Rucksack. Aufruf: blender -b <modular.blend> --python mun_bilder.py -- <zielordner>
import bpy, sys, math, os
from mathutils import Vector, Matrix, Euler
ziel = sys.argv[sys.argv.index('--') + 1]
R = math.radians
# id: (Namensanfaenge, Aufstellung, Blickrichtung)
SATZ = {
  'mun_hr58': (['HR58.Patronen_'], None, (-0.9, -0.75, 0.55)),
  'mun_hu38': (['HU38.Patrone_'], 'stehend5', (0.35, -1, 0.5)),
  'mun_hf16': (['HF16.Patronen_'], 'stehend4', (0.35, -1, 0.5)),
  'mun_hl90': (['HL90.Patrone_'], 'stehend3', (0.35, -1, 0.5)),
  'mun_hg75': (['HG75.Teller', 'HG75.Tellerpatronen_'], None, (0.35, -0.75, 0.75)),
  'mun_kg86': (['KG86.Kasten', 'KG86.Gurt_'], None, (0.75, -1, 0.45)),
  'mun_40mm': (['Aufsaetze.Granate_'], 'stehend3', (0.35, -1, 0.5)),
}
alle = list(bpy.data.objects)
for name, (pre, auf, blick) in SATZ.items():
    qu = [o for o in alle if o.type == 'MESH' and any(o.name.startswith(p) for p in pre) and not o.name.startswith(('HG75.Tellerauflage', 'HG75.Tellerhalter'))]
    if not qu: continue
    sc = bpy.data.scenes.new(name); dg = bpy.context.evaluated_depsgraph_get()
    teile = []
    for o in qu:
        c = o.copy(); c.parent = None; c.matrix_world = o.matrix_world.copy(); c.hide_render = False; c.hide_viewport = False
        for k in list(c.constraints): c.constraints.remove(k)
        teile.append(c)
    def huelle(ob): return [o.matrix_world @ Vector(b) for o in ob for b in o.bound_box]
    if auf:
        # Zwei Patronen im Satz (HF16): nur die eine Haelfte behalten geht nicht, darum das Paar als Einheit
        P = huelle(teile); mi = Vector([min(p[i] for p in P) for i in range(3)]); ma = Vector([max(p[i] for p in P) for i in range(3)])
        mitte = (mi + ma) / 2; g = ma - mi; n = int(auf[-1])
        # Spitze: Schwerpunkt der Kupferteile gegen die Mitte
        kup = [o for o in teile if o.name.split('.')[1].startswith(('Patrone_copper', 'Patronen_copper', 'Granate_hully'))]
        ks = sum(huelle(kup), Vector()) / (8 * len(kup)) if kup else mitte
        vorn = 1 if ks.x >= mitte.x else -1
        if name == 'mun_hf16': vorn = -vorn    # Zuendhuetchen unten
        steh = Matrix.Rotation(R(-90 * vorn), 4, 'Y'); b = max(g.y, g.z) * (0.74 if name == 'mun_hf16' else 1.12)
        fertig = []
        lage = [(i - (n - 2) / 2, 0.0) for i in range(n - 1)]
        for i, (x, y) in enumerate(lage):
            M = Matrix.Translation((x * b, (i % 2) * b * 0.35, g.x / 2)) @ Matrix.Rotation(R(17 * i), 4, 'Z') @ steh @ Matrix.Translation(-mitte)
            for o in teile: c = o.copy(); c.matrix_world = M @ o.matrix_world; fertig.append(c)
        M = Matrix.Translation((b * 0.1, -b * 1.15, g.z / 2)) @ Matrix.Rotation(R(-14), 4, 'Z') @ Matrix.Translation(-mitte)
        for o in teile: c = o.copy(); c.matrix_world = M @ o.matrix_world; fertig.append(c)
        teile = fertig
    for o in teile: sc.collection.objects.link(o)
    P = huelle(teile); mi = Vector([min(p[i] for p in P) for i in range(3)]); ma = Vector([max(p[i] for p in P) for i in range(3)])
    m = (mi + ma) / 2; r = (ma - mi).length / 2; d = Vector(blick).normalized()
    cam = bpy.data.objects.new('k', bpy.data.cameras.new('k')); cam.data.type = 'ORTHO'; cam.data.clip_end = 10000
    cam.matrix_world = Matrix.Translation(m + d * r * 6) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    inv = cam.matrix_world.inverted(); Q = [inv @ p for p in P]
    bx = max(abs(max(q.x for q in Q)), abs(min(q.x for q in Q))); by = max(abs(max(q.y for q in Q)), abs(min(q.y for q in Q)))
    cam.data.ortho_scale = 2 * max(bx, by) * 1.04; sc.collection.objects.link(cam); sc.camera = cam
    w = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.6, 0.68, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.55; sc.world = w
    seite = d.cross(Vector((0, 0, 1))).normalized()
    for ri, st, gr in ((d * 1.0 - seite * 1.6 + Vector((0, 0, 1.6)), 60, 1.3), (d * 0.4 + seite * 2.0 + Vector((0, 0, 0.5)), 34, 0.7), (-d * 1.6 + Vector((0, 0, 1.4)), 70, 0.9)):
        L = bpy.data.lights.new('l', 'AREA'); L.size = r * gr * 1.6; L.energy = st * r * r * 1.1; lo = bpy.data.objects.new('l', L)
        lo.matrix_world = Matrix.Translation(m + ri.normalized() * r * 3.2) @ ri.to_track_quat('Z', 'Y').to_matrix().to_4x4(); sc.collection.objects.link(lo)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.cycles.use_denoising = True
    sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 512; sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.render.filepath = os.path.join(ziel, name + '.png'); bpy.ops.render.render(write_still=True, scene=sc.name); print('BILD', name, len(teile))
