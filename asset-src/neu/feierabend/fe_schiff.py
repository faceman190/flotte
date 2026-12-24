# Außenmodell der „Feierabend“ (24.12.2026, docs/kasino.md): altes Passagierschiff, 212 m, zum Treffpunkt der Schichtarbeiter umgebaut. Eigener Entwurf.
#   blender.exe -b --python fe_schiff.py -- [seite|schraeg|heck|bug|fern ...]      baut Feierabend.blend, rendert Ansichten nach schiff-<ansicht>.jpg
#   danach: blender.exe -b Feierabend.blend --python fe_export.py                  schreibt asset-src/glb/deco/Feierabend.glb und FeierabendFern.glb
# Achsen: +X Heck mit dem nachgerüsteten Hangartor (dort wird angedockt), −X Bug, Z oben; 1 Einheit = 1 m. Tormitte bei (92, 0, −4).
import bpy, os, sys, math, random, bmesh, time
from mathutils import Vector
B = os.path.dirname(os.path.abspath(__file__)); a_ = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; T0 = time.time()
bpy.ops.wm.read_homefile(use_empty=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'Feierabend.blend'))
exec(compile(open(os.path.join(B, '..', 'huette', 'hk_kit.py'), encoding='utf-8').read(), 'hk_kit.py', 'exec'))
SC = bpy.context.scene
C_S = bpy.data.collections.new('Schiff'); C_L = bpy.data.collections.new('Lichter')
for c in (C_S, C_L): SC.collection.children.link(c)
CUR[0] = C_S; REC[0] = None; RND = random.Random(12)
M.update(
    unten=mk('Rumpf rotbraun', (0.085, 0.022, 0.017), 0.3, 0.6, var=0.3, streak=0.5, wear=0.8), nacht=mk('Rumpf nachtblau', (0.022, 0.028, 0.045), 0.3, 0.5, var=0.25, streak=0.5, wear=0.8),
    weiss=mk('Aufbau creme', (0.36, 0.31, 0.235), 0.15, 0.55, var=0.25, streak=0.6, wear=0.5), weiss2=mk('Aufbau grau', (0.25, 0.225, 0.18), 0.2, 0.6, var=0.25, streak=0.6), flick=mk('Flickblech', (0.13, 0.125, 0.115), 0.5, 0.55, var=0.3, streak=0.4),
    messing=mk('Zierstreifen', (0.42, 0.27, 0.09), 0.85, 0.4, var=0.2), fuge=mk('Rumpffuge', (0.012, 0.012, 0.014), 0.3, 0.7, grime=False), deck=mk('Decksbelag', (0.085, 0.055, 0.035), 0.05, 0.7, var=0.3), schorn=mk('Schornstein weinrot', (0.13, 0.02, 0.018), 0.25, 0.5, var=0.25, streak=0.5),
    russ=mk('Schornstein Rand', (0.014, 0.013, 0.013), 0.3, 0.75), boot=mk('Rettungsboot', (0.36, 0.12, 0.03), 0.15, 0.5, var=0.3, streak=0.4), dunkel=mk('Kabine dunkel', (0.018, 0.02, 0.026), 0.1, 0.2, grime=False), grau=mk('Technik grau', (0.09, 0.09, 0.092), 0.6, 0.5, var=0.25), tor=mk('Hangartor', (0.05, 0.052, 0.056), 0.6, 0.5, var=0.3),
    f_warm=mk('Kabinenlicht', (1.0, 0.7, 0.38), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.62, 0.28), es=1.7, grime=False), f_matt=mk('Kabinenlicht matt', (0.9, 0.55, 0.28), 0, 0.3, var=0, rvar=0, emit=(0.8, 0.42, 0.17), es=0.7, grime=False),
    f_saal=mk('Kuppellicht', (1.0, 0.66, 0.34), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.56, 0.22), es=1.1, grime=False), f_fern=mk('Fensterband', (0.9, 0.58, 0.3), 0, 0.3, var=0, rvar=0, emit=(0.95, 0.55, 0.24), es=0.8, grime=False),
    schrift=mk('Leuchtname', (1.0, 0.66, 0.3), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.58, 0.2), es=2.6, grime=False), birne=mk('Lichterkette', (1.0, 0.76, 0.45), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.66, 0.32), es=6.0, grime=False), torlicht=mk('Torlicht', (1.0, 0.86, 0.66), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.82, 0.58), es=5.0, grime=False),
)
def ob_from(name, verts, faces, mats, idx):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); [me.materials.append(M[m]) for m in mats]
    for p, i in zip(me.polygons, idx): p.material_index = i
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.01); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); return link(bpy.data.objects.new(name, me))
# ---------- Rumpf: Spanten (x, halbe Breite, Kiel, Deck) ----------
SP = [(-114, 0.25, -1.5, 8.6), (-110, 2.2, -5.0, 8.3), (-102, 5.6, -8.6, 7.8), (-92, 9.2, -11.0, 7.3), (-80, 12.6, -12.8, 6.7), (-68, 15.2, -13.7, 6.3), (-56, 16.6, -14.0, 6.0), (-44, 17.0, -14.0, 6.0), (74, 17.0, -14.0, 6.0), (84, 16.4, -13.6, 6.0), (92, 15.4, -12.6, 6.0)]
PR = [(0.0, 0.0), (0.5, 0.0), (0.78, 0.07), (0.95, 0.2), (1.0, 0.36), (1.0, 0.47), (1.0, 0.49), (1.0, 1.0)]      # Halbschnitt: Anteil Breite, Anteil Höhe
BAND = [0, 0, 0, 0, 0, 1, 2]      # Unterschiff, Messingstreifen, Nachtblau
def rumpf():
    v, f, idx = [], [], []; n = len(PR)
    for (x, w, k, d) in SP:
        half = [(w * a, k + (d - k) * b) for a, b in PR]; v += [(x, y, z) for y, z in half] + [(x, -y, z) for y, z in half]
    for s in range(len(SP) - 1):
        for side in (0, n):
            for i in range(n - 1): a, b = s * 2 * n + side + i, (s + 1) * 2 * n + side + i; f.append((a, a + 1, b + 1, b)); idx.append(BAND[i])
        a, b = s * 2 * n + n - 1, (s + 1) * 2 * n + n - 1; f.append((a, a + n, b + n, b)); idx.append(3)
    e = (len(SP) - 1) * 2 * n; f.append(tuple([e + i for i in range(n)] + [e + n + i for i in range(n - 1, 0, -1)])); idx.append(2)
    ob = ob_from('Rumpf', v, f, ['unten', 'messing', 'nacht', 'deck'], idx)
    for p in ob.data.polygons: p.use_smooth = False
def breite(x):      # halbe Breite des Rumpfs auf Höhe des Decks
    for a, b in zip(SP, SP[1:]):
        if a[0] <= x <= b[0]: t = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t
    return 0
rumpf()
for i, x in enumerate(range(-40, 74, 8)):      # Plattenstöße und Flickbleche auf den geraden Seiten
    for s in (-1, 1): box('Rumpffuge', 0.12, 0.06, 13.0, x, s * 17.0, -0.6, M['fuge'], 0)
for z in (-1.2, 2.4): [box('Rumpffuge', 118, 0.06, 0.1, 15, s * 17.0, z, M['fuge'], 0) for s in (-1, 1)]
for q in range(26): s = RND.choice((-1, 1)); box('Flickblech', RND.uniform(2, 6), 0.12, RND.uniform(1.4, 3.2), RND.uniform(-40, 70), s * 17.0, RND.choice((-6.0, -4.6, 0.6, 4.2)), M[RND.choice(('flick', 'nacht', 'unten'))], 0.03)
# ---------- Aufbauten: drei Stufen mit rundem Bug ----------
def form(x0, x1, hw, n=14, k=1.25):      # vorn (−X) rund, hinten gerade mit gebrochenen Ecken
    r = hw * k; p = [(x0 + r - math.sin(a * PI / n) * r, math.cos(a * PI / n) * hw) for a in range(n + 1)]; return p + [(x1 - 3, -hw), (x1, -hw + 3), (x1, hw - 3), (x1 - 3, hw)]
def stufe(x0, x1, hw, z0, z1, mat, reihen, fx0=None):
    p = form(x0, x1, hw); prism('Aufbau', p, z0, z1 - 0.35, M[mat], 'Z', 0); prism('Deckskante', form(x0 - 0.9, x1 + 0.9, hw + 0.9), z1 - 0.35, z1, M['weiss2'], 'Z', 0); prism('Decksbelag', form(x0 - 0.6, x1 + 0.6, hw + 0.6), z1, z1 + 0.05, M['deck'], 'Z', 0)
    g = form(x0 - 0.75, x1 + 0.75, hw + 0.75)
    for h in (0.6, 1.15): pipe('Reling', [(x, y, z1 + h) for x, y in g], 0.05, M['messing'], res=1, cyclic=True)
    for i in range(len(g)):
        a, b = Vector(g[i]), Vector(g[(i + 1) % len(g)]); m = max(1, int((b - a).length / 4))
        for q in range(m): c = a.lerp(b, q / m); box('Relingpfosten', 0.07, 0.07, 1.15, c.x, c.y, z1 + 0.57, M['messing'], 0)
    for z in reihen:
        xa = x0 + hw * 1.25 + 0.8
        for s in (-1, 1):
            x = xa
            while x < x1 - 4: box('Fenster', 1.35, 0.12, 1.25, x, s * (hw + 0.02), z, M[RND.choices(('f_warm', 'f_matt', 'dunkel'), (5, 3, 3))[0]], 0); x += 2.35
            box('Fern Fensterband', x1 - 4 - xa, 0.1, 0.8, (xa + x1 - 4) / 2, s * (hw + 0.04), z, M['f_fern'], 0)
        for q in range(1, 14):      # Fenster im runden Bug
            t = q * PI / 14; r = hw * 1.25; box('Fenster', 0.14, 1.5, 1.25, x0 + r - math.sin(t) * (r + 0.02), math.cos(t) * (hw + 0.02), z, M['f_warm' if q % 4 else 'f_matt'], 0, (0, 0, math.atan2(math.cos(t) * r, -math.sin(t) * hw)))
stufe(-78, 72, 14.6, 6.0, 10.2, 'weiss', (8.0,)); stufe(-60, 60, 12.6, 10.2, 14.2, 'weiss', (12.1,)); stufe(-44, 47, 10.4, 14.2, 18.0, 'weiss', (16.0,))
# Brücke mit Nocken, Mast, Schüssel
prism('Bruecke', form(-41, -27, 9.2, k=0.5), 18.0, 21.6, M['weiss'], 'Z', 0); prism('Brueckendach', form(-42, -26.4, 10.0, k=0.5), 21.6, 22.0, M['weiss2'], 'Z', 0); box('Brueckennock', 4, 31, 0.4, -34, 0, 18.3, M['weiss2'], 0.05); box('Nockreling', 4, 31, 0.9, -34, 0, 18.9, M['weiss'], 0.05)
for q in range(1, 12): t = q * PI / 12; box('Brueckenfenster', 0.14, 1.9, 1.3, -41 + 4.6 - math.sin(t) * 4.64, math.cos(t) * 9.24, 20.2, M['f_matt'], 0, (0, 0, math.atan2(math.cos(t) * 4.6, -math.sin(t) * 9.2)))
cyl('Mast', 0.4, 13, -31, 0, 28.3, M['weiss2'], 'Z', n=12, bev=0, r2=0.18); box('Rah', 0.25, 9, 0.25, -31, 0, 30.5, M['weiss2'], 0); cyl('Schuessel', 0.3, 1.0, -30, 0, 26, M['grau'], 'X', n=20, bev=0, r2=2.0)
# Salonkuppel über dem Spieldeck: Messingrippen, warmes Glas
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=8.4); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.01], context='VERTS')
me = bpy.data.meshes.new('Kuppel'); bm.to_mesh(me); bm.free(); me.materials.append(M['f_saal']); ob = link(bpy.data.objects.new('Kuppel', me)); ob.location = (-8, 0, 18.6); ob.scale = (1.35, 1, 0.62)
cyl('Kuppelring', 8.8, 0.7, 0, 0, 0, M['messing'], 'Z', n=48, bev=0); ob = C_S.objects[-1]; ob.location = (-8, 0, 18.35); ob.scale = (1.35, 1, 1)
for q in range(8):
    t = q * PI / 8; pipe('Kuppelrippe', [(-8 + math.cos(t) * math.cos(u * PI / 12) * 8.5 * 1.35, math.sin(t) * math.cos(u * PI / 12) * 8.5, 18.6 + math.sin(u * PI / 12) * 8.5 * 0.62) for u in range(13)], 0.14, M['messing'], res=1)
for u in (0.3, 0.62): pipe('Kuppelreif', [(-8 + math.cos(t * PI / 16) * math.cos(u * PI / 2) * 8.5 * 1.35, math.sin(t * PI / 16) * math.cos(u * PI / 2) * 8.5, 18.6 + math.sin(u * PI / 2) * 8.5 * 0.62) for t in range(32)], 0.1, M['messing'], res=1, cyclic=True)
# zwei schräge Schornsteine
def schornstein(x):
    n = 28; rings = [(0, 1.0, 'schorn'), (7.2, 0.96, 'messing'), (8.2, 0.955, 'schorn'), (11.0, 0.93, 'russ'), (12.8, 0.92, 'russ')]; v, f, idx = [], [], []; names = ['schorn', 'messing', 'russ']
    for (h, k, m) in rings: v += [(x + h * 0.24 + math.cos(a * 2 * PI / n) * 4.6 * k, math.sin(a * 2 * PI / n) * 3.0 * k, 18.0 + h) for a in range(n)]
    for i in range(len(rings) - 1):
        for a in range(n): b = (a + 1) % n; f.append((i * n + a, i * n + b, (i + 1) * n + b, (i + 1) * n + a)); idx.append(names.index(rings[i][2]))
    f.append(tuple((len(rings) - 1) * n + a for a in range(n))); idx.append(2); ob_from('Schornstein', v, f, names, idx)
    for s in (-1, 1): pipe('Abdampfrohr', [(x + 1 + 4.9, s * 1.2, 18.0), (x + 4 + 4.7, s * 1.2, 29.4)], 0.28, M['messing'], res=2)
schornstein(12); schornstein(27)
R2 = random.Random(5)
for q in range(34): x = R2.uniform(-20, 44); box('Dachkasten', R2.uniform(1, 3), R2.uniform(1, 2.4), R2.uniform(0.6, 1.8), x, R2.choice((-1, 1)) * R2.uniform(5.2, 8.6), 18.6, M[R2.choice(('weiss2', 'grau', 'flick'))], 0.05) if abs(x + 8) > 12 else None
# Rettungsboote an Davits
for s in (-1, 1):
    for x in (-26, -11, 4, 19, 34):
        cyl('Rettungsboot', 1.35, 7.2, x, s * 15.4, 13.2, M['boot'], 'X', n=16, bev=0.9); box('Bootsband', 6.4, 2.78, 0.22, x, s * 15.4, 13.2, M['weiss'], 0)
        for d in (-2.4, 2.4): pipe('Davit', [(x + d, s * 13.6, 10.3), (x + d, s * 13.6, 15.4), (x + d, s * 15.4, 15.8), (x + d, s * 15.4, 14.4)], 0.16, M['weiss2'], 0.5, res=2)
# Bullaugen im Rumpf, zwei Reihen
for z in (1.0, 4.0):
    for s in (-1, 1):
        x = -41.0
        while x < 74: cyl('Bullaugenring', 0.62, 0.14, x, s * 17.0, z, M['messing'], 'Y', n=12, bev=0); cyl('Bullauge', 0.45, 0.2, x, s * 17.02, z, M[RND.choices(('f_warm', 'f_matt', 'dunkel'), (4, 3, 4))[0]], 'Y', n=12, bev=0); x += 3.2
        box('Fern Fensterband', 114, 0.1, 0.4, 16, s * 17.06, z, M['f_fern'], 0)
# Schiffsname, Kennzeichen
for s in (-1, 1): text('FEIERABEND', 5.4, (-6, s * 17.12, -6.2), (-s, 0, 0), (0, 0, 1), M['schrift'], 'CENTER')
# ---------- Heck: nachgerüstetes Hangartor ----------
box('Torblock', 5, 31, 19, 90.5, 0, -3.4, M['flick'], 0.25); box('Tor', 0.3, 23, 14, 93.0, 0, -4, M['tor'], 0)
for y in range(-9, 10, 3): box('Torlamelle', 0.2, 0.25, 14, 93.2, y, -4, M['fuge'], 0)
for (sy, sz, y, z) in ((1.2, 15.6, 12.2, -4), (1.2, 15.6, -12.2, -4), (25.6, 1.2, 0, 3.6), (25.6, 1.2, 0, -11.6)): box('Torrahmen', 1.0, sy, sz, 93.3, y, z, M['messing'], 0.08)
for s in (-1, 1):
    for z in (-10, -6, -2, 2): box('Torleuchte', 0.3, 0.5, 1.8, 93.9, s * 12.2, z, M['torlicht'], 0)
box('Namensbrett', 0.4, 22, 2.4, 93.2, 0, 5.0, M['nacht'], 0.05); text('T.S. FEIERABEND', 1.7, (93.45, 0, 4.35), (0, 1, 0), (0, 0, 1), M['schrift'], 'CENTER')
# ---------- Triebwerksgondeln, stillgelegt ----------
for s in (-1, 1):
    y = s * 27; cyl('Gondel', 4.4, 30, 48, y, -8, M['nacht'], 'X', n=32, bev=0.5); cyl('Gondel Bug', 2.0, 7, 29.5, y, -8, M['messing'], 'X', n=32, bev=0, r2=4.3); cyl('Duese', 3.4, 5, 65.4, y, -8, M['russ'], 'X', n=32, bev=0, r2=4.2); cyl('Duese innen', 3.6, 0.3, 67.9, y, -8, M['fuge'], 'X', n=32, bev=0)
    for x in (36, 44, 52, 60): ring('Gondelband', 4.45, 0.22, (x, y, -8), (1, 0, 0), M['messing' if x in (36, 60) else 'grau'], 32)
    prism('Pylon', [(38, -9.6), (60, -9.6), (56, -6.4), (42, -6.4)], s * 16.6, s * 23.6, M['nacht'], 'Y', 0.1); pipe('Pylonrohr', [(41, s * 16.8, -5.6), (41, s * 24, -5.6)], 0.4, M['grau'])
# Unterschiff: Kielkasten, Leitungen
box('Kielkasten', 90, 6, 1.4, 14, 0, -14.5, M['grau'], 0.15)
for s in (-1, 1): pipe('Kielrohr', [(-28, s * 5, -14.2), (58, s * 5, -14.2)], 0.45, M['flick'], res=2)
for q in range(40): box('Kielgeraet', R2.uniform(1, 4), R2.uniform(1, 2.4), R2.uniform(0.6, 1.6), R2.uniform(-28, 58), R2.uniform(-8, 8), -14.4, M[R2.choice(('grau', 'flick', 'unten'))], 0.05)
# Lichterkette über alles: Bug – Mast – Schornsteine – Heck
def kette(a, b, durch, n):
    a, b = Vector(a), Vector(b); P = [a.lerp(b, i / n) - Vector((0, 0, math.sin(PI * i / n) * durch)) for i in range(n + 1)]; pipe('Kettenseil', P, 0.05, M['fuge'], res=1)
    for p in P[1:-1]: cyl('Birne', 0.24, 0.42, p.x, p.y, p.z - 0.2, M['birne'], 'Z', n=8, bev=0)
kette((-110, 0, 9.6), (-31, 0, 34.5), 5, 30); kette((-31, 0, 34.5), (15, 0, 31.4), 3, 18); kette((30, 0, 31.4), (91, 0, 7.6), 5, 24)
box('Bugstock', 0.2, 0.2, 2.4, -110, 0, 9.2, M['messing'], 0)
# ---------- Vorschau ----------
def licht():
    s = bpy.data.lights.new('Sonne', 'SUN'); s.energy = 3.0; o = bpy.data.objects.new('Sonne', s); C_L.objects.link(o); o.rotation_euler = (math.radians(52), 0, math.radians(-40)); w = SC.world or bpy.data.worlds.new('Welt'); SC.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.05, 0.055, 0.07, 1); bg.inputs[1].default_value = 0.8
licht(); bpy.ops.wm.save_mainfile()
KAM = {'schraeg': ((150, -170, 60), (0, 0, 2), 40), 'seite': ((0, -320, 10), (-8, 0, 4), 45), 'heck': ((190, -60, 20), (60, 0, 0), 40), 'bug': ((-190, -110, 30), (-20, 0, 4), 40), 'nah': ((30, -60, 24), (0, -10, 9), 35)}
if a_:
    SC.render.engine = 'CYCLES'; SC.cycles.samples = 48; SC.cycles.use_denoising = True; SC.render.resolution_x, SC.render.resolution_y = 1600, 900; SC.render.image_settings.file_format = 'JPEG'; SC.view_settings.exposure = 1.0
    try: p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; SC.cycles.device = 'GPU'
    except Exception as e: print(e)
    for o in C_S.objects:
        if o.name.startswith('Fern '): o.hide_render = True
    for v in a_:
        loc, at_, f = KAM[v]; c = bpy.data.cameras.new(v); c.lens = f; c.clip_end = 2000; o = bpy.data.objects.new(v, c); C_L.objects.link(o); o.location = loc; o.rotation_euler = (Vector(at_) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); SC.camera = o
        SC.render.filepath = os.path.join(B, 'schiff-' + v + '.jpg'); bpy.ops.render.render(write_still=True)
print('SCHIFF fertig', len(C_S.objects), 'Objekte', round(time.time() - T0), 's')
