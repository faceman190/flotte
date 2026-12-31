# Mauersegler fürs Spiel exportieren: blender -b Mauersegler.blend --python ms_export.py   (nach ../milan/mil_export.py)
# Ganzes Modell in einer Datei (unter 30 m: kein begehbarer Innenraum; das Cockpit bleibt durch die Kanzel sichtbar).
# Die Außenhaut heißt ext_ms_blank: Das Spiel rechnet das blanke Metall im Shader (src/models/blankmetall.ts) aus dem Abwicklungsblatt „Atlas“.
#   Texturkoordinaten: Nachkommateil = Ort auf dem Blatt; u + 1 = Steuerbord (eigene Kratzer trotz gemeinsamem Blatt), v + 1 = Insel um 90° gedreht (Schliffrichtung).
# Alle anderen Materialien werden schlichte PBR-Materialien aus ihren Angaben (m['bk']).
# Bewegliche Teile: Endung „ |<kennung>“. Kanzel: Materialien „Kuppelglas (Spiel)“ und „Kanzelrahmen … (Spiel)“ (gltfShips.ts KANZEL).
# Ausgabe: Mauersegler_roh.glb, ms-export.txt, ms-gelenke.json (Gelenke in den Koordinaten der GLB-Datei: (y, z, x) aus Blender)
import bpy, json, os
B = os.path.dirname(bpy.data.filepath); SC = bpy.context.scene
A = json.load(open(os.path.join(B, 'ms-anker.json'))); AN = A['anker']; UM = json.load(open(os.path.join(B, 'ms-umriss.json')))
TAGS = [g['tag'] for g in A['gelenke']]; CACHE = {}
GLASS = {'Kanzelglas', 'Schauglas', 'Kuppelglas'}
def exp_mat(m, tag, cp, kanzel):
    if m is None: return None
    key = (m.name, tag, cp, kanzel)
    if key in CACHE: return CACHE[key]
    bk = json.loads(m['bk']) if 'bk' in m.keys() else {}
    col = [(a + c) / 2 for a, c in zip(bk['a'], bk['c'])] if bk.get('stripes') else (bk.get('col') or [0.05, 0.06, 0.1])
    metal, rough, emit, es = float(bk.get('metal', 0.3)), float(bk.get('rough', 0.5)), bk.get('emit'), float(bk.get('es', 0.0))
    if bk.get('stripes') and es: emit = col
    if tag: rough = min(1.0, rough + 0.0013 * (1 + TAGS.index(tag)))      # winzig andere Rauheit: simplify-hard legt gleiche Materialien sonst zusammen
    if cp: rough = min(1.0, rough + 0.0007)
    if kanzel: rough = min(1.0, rough + 0.0005)
    if m.name == 'Blankmetall': name = 'ext_ms_blank'
    elif kanzel: name = 'Kuppelglas (Spiel)' if m.name.split('.')[0] in GLASS else 'Kanzelrahmen %s (Spiel)' % m.name
    else: name = m.name + ' (Spiel)'
    e = bpy.data.materials.new(name + (' ~cp' if cp else '') + (' |' + tag if tag else '')); e.use_nodes = True
    b = next(n for n in e.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col[:3], 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if emit and es: b.inputs['Emission Color'].default_value = (*emit[:3], 1); b.inputs['Emission Strength'].default_value = min(3.0, es * 0.3)
    if m.name.split('.')[0] in GLASS:
        b.inputs['Base Color'].default_value = (0.22, 0.27, 0.3, 1); b.inputs['Alpha'].default_value = 0.2; b.inputs['Roughness'].default_value = 0.04; b.inputs['Metallic'].default_value = 0.0
        for k, v in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
            try: setattr(e, k, v)
            except Exception: pass
    CACHE[key] = e; return e
def kette(o):
    while o is not None: yield o; o = o.parent
# Drehung je Insel an der Lage auf dem Blatt erkennen: Umrisse aufs Blatt legen, Punkt-in-Vieleck
import math
def aufs_blatt(n, q):
    cx, cy, r, um, vm = UM['inseln'][n]; a = math.radians(r); du, dv = q[0] - um, q[1] - vm
    return ((cx + du * math.cos(a) - dv * math.sin(a)) / UM['AT'], (cy + du * math.sin(a) + dv * math.cos(a)) / UM['AT'])
POLY = [(UM['inseln'][n][2] % 180 != 0, [aufs_blatt(n, q) for q in p]) for n in UM['umriss'] for p in UM['umriss'][n]]
def quer(u, v):
    best, bd = False, 1e9
    for dreh, P in POLY:
        c = False
        for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1]):
            if (y0 > v) != (y1 > v) and u < x0 + (x1 - x0) * (v - y0) / (y1 - y0): c = not c
        if c: return dreh
        d = min((x - u) ** 2 + (y - v) ** 2 for x, y in P)
        if d < bd: best, bd = dreh, d
    return best
out = bpy.data.collections.new('Export'); SC.collection.children.link(out)
dg = bpy.context.evaluated_depsgraph_get(); n_obj = n_tri = 0; lo = [1e9] * 3; hi = [-1e9] * 3; ohne = set()
WEG = {'Boden Studio'}
for o in list(bpy.data.objects):
    if o.type not in ('MESH', 'CURVE', 'FONT') or o.name in WEG or o.hide_render or o.name.startswith('Schraubenkopf'): continue
    if o.instance_type == 'FACES' or (o.parent and o.parent.instance_type == 'FACES') or any(c.name.startswith(('Studio', 'Kamera')) for c in o.users_collection): continue
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    if not me.polygons: bpy.data.meshes.remove(me); continue
    me.transform(o.matrix_world); ks = list(kette(o)); tag = next((k['tag'] for k in ks if 'tag' in k.keys()), None); kanzel = any(k.name == 'Gelenk kanzel' for k in ks)
    if o.matrix_world.determinant() < 0: me.flip_normals()
    cp = any(c.name == bpy.data.collections['Cockpit'].name for c in o.users_collection) if 'Cockpit' in bpy.data.collections else False
    if cp:
        xs = [v.co for v in me.vertices]; ext = max(max(c[k] for c in xs) - min(c[k] for c in xs) for k in range(3))
        if o.type == 'FONT' or ext < 0.14: bpy.data.meshes.remove(me); continue
    for v in me.vertices:
        for k in range(3): lo[k] = min(lo[k], v.co[k]); hi[k] = max(hi[k], v.co[k])
    blank = any(m and m.name == 'Blankmetall' for m in me.materials)
    if blank and 'Atlas' not in me.uv_layers: ohne.add(o.name)
    for l in [l.name for l in me.uv_layers if not (blank and l.name == 'Atlas')]: me.uv_layers.remove(me.uv_layers[l])
    if blank and 'Atlas' in me.uv_layers:
        uv = me.uv_layers['Atlas'].data; merk = {}
        for p in me.polygons:
            c = [sum(uv[l].uv[k] for l in p.loop_indices) / p.loop_total for k in (0, 1)]; kz = (round(c[0] * 60), round(c[1] * 60))
            if kz not in merk: merk[kz] = quer(*c)
            d = quer(*c) if any(merk.get((kz[0] + a, kz[1] + b), merk[kz]) != merk[kz] for a in (-1, 0, 1) for b in (-1, 0, 1)) else merk[kz]
            for l in p.loop_indices: uv[l].uv = (uv[l].uv[0] + (1 if p.center.y < 0 else 0), uv[l].uv[1] + (1 if d else 0))
    for i, m in enumerate(me.materials): me.materials[i] = exp_mat(m, tag, cp and tag is None, kanzel)
    out.objects.link(bpy.data.objects.new(o.name, me)); n_obj += 1; n_tri += sum(len(p.vertices) - 2 for p in me.polygons)
for o in SC.objects: o.select_set(False)
for o in out.objects: o.select_set(True)
path = os.path.join(B, 'Mauersegler_roh.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_yup=True, export_materials='EXPORT', export_cameras=False, export_lights=False, export_animations=False, export_extras=False)
mitte = [round((a + b) / 2, 4) for a, b in zip(lo, hi)]; AX = {'X': 'z', 'Y': 'x', 'Z': 'y'}; F = lambda v: [round(v[1], 4), round(v[2], 4), round(v[0], 4)]; gel = []
for g in A['gelenke']:
    d = dict(tag=g['tag'], grp=g['grp'], t0=g['t0'], t1=g['t1'], hinge=F(g['hinge']))
    if g['axis']: d.update(axis=AX[g['axis']], angle=g['angle'])
    if g.get('slide'): d['slide'] = F(g['slide'])
    if g.get('inv'): d['inv'] = True
    gel.append(d)
schiff = lambda v: [round(-(v[1] - mitte[1]), 3), round(v[2] - mitte[2], 3), round(-(v[0] - mitte[0]), 3)]      # Schiffskoordinaten (Nase −Z)
json.dump({'gelenke': gel, 'kanzel_gelenk': F(AN['kanzel_gelenk']), 'mitte': mitte, 'laenge': round(hi[0] - lo[0], 3), 'schiff': {k: schiff(v) for k, v in AN.items()}}, open(os.path.join(B, 'ms-gelenke.json'), 'w'), indent=1)
open(os.path.join(B, 'ms-export.txt'), 'w', encoding='utf-8').write('Objekte %d · Dreiecke %d · Materialien %d · %.1f MB\nGrenzen %s bis %s · Mitte %s · Länge %.3f\nBlankmetall ohne Blatt: %s\n' % (n_obj, n_tri, len(CACHE), os.path.getsize(path) / 1e6, [round(v, 3) for v in lo], [round(v, 3) for v in hi], mitte, hi[0] - lo[0], sorted(ohne)))
