# Mauersegler, zweiter Teil: Öffnungen, Fahrwerk, Leiter, Waffen, Schwalbenschwanz, Kleinteile, Beschriftung (wird aus ms_kit.py geladen)
# =====================================================================================
# 5. Öffnungen in die Haut schneiden; die Normalen kommen danach von der unverletzten Fläche (sonst knickt die Spiegelung am Rand)
# =====================================================================================
def normalen_retten(ob, quelle):      # quelle: bmesh der unverletzten Fläche
    quelle.normal_update(); bv = BVHTree.FromBMesh(quelle); quelle.faces.ensure_lookup_table(); me = ob.data; N = []
    from mathutils.interpolate import poly_3d_calc
    for v in me.vertices:
        co, no, idx, d = bv.find_nearest(v.co)
        if idx is None or d > 0.02: N.append(tuple(v.normal)); continue
        f = quelle.faces[idx]; w = poly_3d_calc([x.co for x in f.verts], co); n = Vector((0, 0, 0))
        for x, k in zip(f.verts, w): n += x.normal * k
        N.append(tuple(n.normalized()))
    me.normals_split_custom_set_from_vertices(N)
def loch(bm, x0, x1, y0, y1, zmin, zmax):      # rechteckige Öffnung (Draufsicht) in Flächen zwischen zmin und zmax
    bm.normal_update()
    def drin(f, r=0.25): c = f.calc_center_median(); return f.normal.z < 0 and x0 - r < c.x < x1 + r and y0 - r < c.y < y1 + r and zmin < c.z < zmax
    for co, no in (((x0, 0, 0), (1, 0, 0)), ((x1, 0, 0), (1, 0, 0)), ((0, y0, 0), (0, 1, 0)), ((0, y1, 0), (0, 1, 0))):
        g = [f for f in bm.faces if drin(f)]; g = g + list({e for f in g for e in f.edges}) + list({v for f in g for v in f.verts}); bmesh.ops.bisect_plane(bm, geom=g, plane_co=co, plane_no=no, dist=1e-5)
    dead = [f for f in bm.faces if f.normal.z < 0 and x0 < f.calc_center_median().x < x1 and y0 < f.calc_center_median().y < y1 and zmin < f.calc_center_median().z < zmax]
    bmesh.ops.delete(bm, geom=dead, context='FACES')
def loch_kanzel(bm):      # Cockpitöffnung genau entlang der Dichtung ausschneiden (Draufsicht), nicht nach ganzen Flächen
    rand = lambda x: max(0.0, canopy_yb(x) - 0.004) if x < CX1 else 0.0
    XK = [CX0 - 0.06] + [CX0 + (CX1 - CX0) * math.sin(PI / 2 * i / 40) for i in range(41)]; bm.normal_update()
    def oben(x0, x1, r=0.0): return [f for f in bm.faces if f.normal.z > 0 and min(v.co.z for v in f.verts) > 2.3 and max(v.co.x for v in f.verts) > x0 - r and min(v.co.x for v in f.verts) < x1 + r and min(abs(v.co.y) for v in f.verts) < 0.8]
    voll = lambda g: g + list({e for f in g for e in f.edges}) + list({v for f in g for v in f.verts})
    for x in XK: bmesh.ops.bisect_plane(bm, geom=voll(oben(x, x, 0.001)), plane_co=(x, 0, 0), plane_no=(1, 0, 0), dist=1e-5)
    dead = set()
    for a, b in zip(XK, XK[1:]):
        for s in (1, -1):
            band = lambda: [f for f in oben(a, b) if a < f.calc_center_median().x < b and f.calc_center_median().y * s > -1e-4]
            p, q = Vector((a, s * rand(max(a, CX0 + 0.001)), 0)), Vector((b, s * rand(max(b, CX0 + 0.001)), 0)); d = q - p; n = Vector((-d.y, d.x, 0)).normalized(); n = n if n.y * s > 0 else -n
            bmesh.ops.bisect_plane(bm, geom=voll(band()), plane_co=p, plane_no=n, dist=1e-6)
            dead.update(f for f in band() if (f.calc_center_median() - p).dot(n) < 0)
    bmesh.ops.delete(bm, geom=[f for f in dead if f.is_valid], context='FACES')
def kanzelboden():      # Innenrand unter der Dichtung und dunkle Ablage vor dem Blendschutz: kein Blick mehr in den hohlen Rumpf
    CUR[0] = C_PART; XK = [CX0 + 0.03 + (CX1 - 0.02 - CX0 - 0.03) * math.sin(PI / 2 * i / 60) for i in range(61)]; z = lambda x, y: top_z(x, y)
    for s in (1, -1):
        bm = bmesh.new(); R = []
        for x in XK:
            y = canopy_yb(min(x, CX1 - 0.002)); zt = z(x, y); R.append([bm.verts.new((x, s * (y + 0.004), zt + 0.002)), bm.verts.new((x, s * max(0.0, y - 0.012), zt - 0.03)), bm.verts.new((x, s * max(0.0, y - 0.016), zt - 0.10))])
        for a, b in zip(R, R[1:]):
            for k in range(2):
                f = [a[k], b[k], b[k + 1], a[k + 1]]; bm.faces.new(f if s > 0 else f[::-1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); mesh_obj('Kanzelinnenrand', bm, [M['rubber']], True, C_PART)
    bm = bmesh.new(); R = []; XB = [x for x in XK if x > -0.42]
    for x in XB:
        y = canopy_yb(min(x, CX1 - 0.002)); zt = z(x, y) - 0.05; R.append([bm.verts.new((x, y * k, zt)) for k in (1, 0.5, 0, -0.5, -1)])
    for a, b in zip(R, R[1:]):
        for k in range(4): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5); bm.normal_update()
    if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    mesh_obj('Ablage vor dem Blendschutz', bm, [M['rubber']], True, C_PART)
def strahl(bv, x, y, unten=True):
    h = bv.ray_cast(Vector((x, y, -5.0 if unten else 9.0)), Vector((0, 0, 1.0 if unten else -1.0))); return (h[0], h[1]) if h[0] else (None, None)
def haut_flicken(name, bv, x0, x1, y0, y1, m, unten=True, lift=0.0, nx=14, ny=6, thick=0.02, col=None, uvn=None):      # Klappe, die genau der Haut folgt
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('Atlas'); R = []
    for i in range(nx + 1):
        row = []
        for j in range(ny + 1):
            p, n = strahl(bv, x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, unten); row.append(bm.verts.new(p + Vector((0, 0, -lift if unten else lift))))
        R.append(row)
    for i in range(nx):
        for j in range(ny): f = bm.faces.new((R[i][j], R[i + 1][j], R[i + 1][j + 1], R[i][j + 1])); f.smooth = True
    bm.normal_update()
    if (sum(f.normal.z for f in bm.faces) > 0) == unten: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    if uvn:
        for f in bm.faces:
            for lp in f.loops: lp[uvl].uv = uvn(lp.vert.co)
    ob = mesh_obj(name, bm, [m], True, col); so = ob.modifiers.new('Dicke', 'SOLIDIFY'); so.thickness = thick; so.offset = -1.0; return ob

# =====================================================================================
# 6. Beinhüllen unter den Gondeln (geschlossene Verkleidung, darin die Hauptbeine), vorn je zwei Raketenrohre
# =====================================================================================
HX_0, HX_1, HZ = -0.75, 2.42, 0.98
_HB = weich([-0.75, -0.3, 0.3, 1.0, 1.7, 2.42], [0.012, 0.115, 0.185, 0.215, 0.215, 0.185], 0.16); _HH = weich([-0.75, -0.3, 0.3, 1.0, 1.7, 2.42], [0.02, 0.17, 0.27, 0.305, 0.29, 0.235], 0.16)
def huelle_pt(x, a):      # a = 0 unten, positiv nach außen
    b, h = _HB(x), _HH(x); p = 2 / 2.5; ca, sa = math.cos(a), math.sin(a); zt = GZ - 0.80 * _GR(x); HZ = 0.98 + (GZ - 0.93 * _GR(x) - 0.98) * glatt5((0.75 - x) / 1.45)
    return Vector((x, GY + b * math.copysign(abs(sa) ** p, sa), HZ - h * math.copysign(abs(ca) ** p, ca) if ca > 0 else HZ + (zt - HZ) * abs(ca) ** p))
INSELN.setdefault('huelle', (8.35, 8.0, 0, 0.8, 0.0)); INSELN.setdefault('schwanz', (10.35, 3.9, 0, -7.9, 0.55))
def huelle_bm(s):
    XS = [HX_0 + (HX_1 - HX_0) * i / 44 for i in range(45)]; NA = 40; P, U = [], []
    for x in XS:
        r = [huelle_pt(x, -PI * 0.86 + 1.72 * PI * j / NA) for j in range(NA + 1)]; arc = [0.0]
        for a, b in zip(r, r[1:]): arc.append(arc[-1] + (b - a).length)
        P.append([Vector((p.x, s * p.y, p.z)) for p in r]); U.append([(x, q - arc[NA // 2]) for q in arc])
    if s > 0: merke('huelle', U)
    bm, uvl, V, F = grid_mesh(P, [[atlas('huelle', *q) for q in r] for r in U], None, flip=s < 0); return aussen(bm, lambda p: Vector((p.x, s * GY, HZ)))
BB = (0.18, 1.52, 0.135)      # Beinschacht: x hinten, x vorn, halbe Breite
def beinhuelle(s):
    bm = huelle_bm(s); ganz = bm.copy(); bv = BVHTree.FromBMesh(ganz); yc = s * GY
    loch(bm, BB[0], BB[1], yc - BB[2], yc + BB[2], 0.4, 0.9); ob = mesh_obj('Beinhuelle ' + ('links' if s > 0 else 'rechts'), bm, HULLM, True, C_HULL); normalen_retten(ob, ganz); ob['form'] = 1
    CUR[0] = C_PART
    u = lambda x, y: strahl(bv, x, y)[0].z + 0.004
    open_box('Beinschacht', BB[0], BB[1], yc - BB[2], yc + BB[2], 0, 1.16, M['schacht'], '-z', C_PART, floor=u)
    for k in range(5): box('Schachtrippe', 0.03, 2 * BB[2] - 0.02, 0.04, BB[0] + 0.16 + k * (BB[1] - BB[0] - 0.32) / 4, yc, 1.135, M['mittel'], 0.004)
    for sg in (1, -1): pipe('Schachtleitung', [Vector((BB[0] + 0.08, yc + sg * (BB[2] - 0.025), 1.10)), Vector((BB[1] - 0.08, yc + sg * (BB[2] - 0.025), 1.10))], 0.008, M['rubber'])
    seite = 'l' if s > 0 else 'r'
    for sg in (1, -1):      # zwei Klappen, außen angeschlagen
        tag = 'bk%s%s' % (seite, 'a' if sg > 0 else 'i'); hy = yc + sg * BB[2]; xm = (BB[0] + BB[1]) / 2; hz = u(xm, hy)
        with Gruppe(tag):
            ob = haut_flicken('Beinklappe', bv, BB[0] + 0.008, BB[1] - 0.008, yc + sg * 0.003, yc + sg * (BB[2] - 0.003), M['stahl_k'], True, 0.0, 14, 5, 0.014, C_GEAR)
            for x in (BB[0] + 0.25, xm, BB[1] - 0.25): box('Klappenrippe', 0.03, BB[2] * 0.8, 0.012, x, yc + sg * BB[2] * 0.52, strahl(bv, x, yc + sg * BB[2] * 0.5)[0].z + 0.022, M['mittel'], 0.003)
            bpy.context.view_layer.update()
            for o in REC[0]: o.matrix_world = T(xm, hy, hz) @ RX(sg * math.radians(96)) @ T(-xm, -hy, -hz) @ o.matrix_world
        gelenk(tag, (xm, hy, hz), 'X', -sg * math.radians(96), 'fw', 0.74, 1.0)
    # Bein: kurzes Federbein, klappt nach hinten in die Hülle
    P0 = Vector((1.34, yc, 0.99)); Ap = Vector((1.36, yc, 0.20)); tag = 'bein_' + seite
    with Gruppe(tag):
        with Part('Hauptbein', T(0, 0, 0), C_GEAR):
            E, A2 = bein_fuss('Haupt', P0, Ap, 0.062, 0.23, 0.17, -1)
            rod('Lagerachse', P0 - Vector((0, 0.125, 0)), P0 + Vector((0, 0.125, 0)), 0.04, M['chrom'], 20)
            for sg in (1, -1): rod('Lagerbock', P0 + Vector((0, sg * 0.085, 0)), P0 + Vector((0, sg * 0.125, 0)), 0.065, M['gun'], 20)
            rod('Einziehzylinder', P0 + Vector((-0.40, 0.055, 0.06)), P0.lerp(Ap, 0.30) + Vector((-0.05, 0.055, 0)), 0.024, M['gun'], 14); rod('Einziehkolben', P0 + Vector((-0.22, 0.055, -0.03)), P0.lerp(Ap, 0.32) + Vector((-0.02, 0.055, 0)), 0.014, M['chrom'], 12)
            pipe('Hydraulikleitung', [P0 + Vector((0.055, -0.06, 0.02)), P0.lerp(A2, 0.2) + Vector((0.06, -0.05, 0)), E + Vector((0.06, -0.05, 0.05))], 0.008, M['rubber'], rad=0.04)
            text('FW %d' % (2 if s > 0 else 3), 0.036, tuple(P0.lerp(Ap, 0.34) + Vector((0.064, 0, 0))), (0, -1, 0), (0, 0, 1), M['txtw'], align='CENTER', name='Beinschrift')
    gelenk(tag, tuple(P0), 'Y', math.radians(91), 'fw', 0.0, 0.72)
    raketenwerfer(s)      # Werfer in der Nase der Hülle: ms_waffen.py
    ANCH['hauptrad'] = Ap + Vector((0, 0, 0.2))

# =====================================================================================
# 7. Bugbein, Leiter in der Mulde unter dem Flügel
# =====================================================================================
NB2 = (3.52, 1.55, 0.20)
def bugbein(bv):
    P0 = Vector((3.38, 0, 1.84)); A = Vector((3.50, 0, 0.23)); x0, x1, hw = NB2[1], NB2[0], NB2[2]
    with Gruppe('fwn'):
        with Part('Bugfahrwerk', T(0, 0, 0), C_GEAR):
            bein_fuss('Bug', P0, A, 0.066, 0.25, 0.165, 1)
            rod('Lagerachse', P0 - Vector((0, 0.18, 0)), P0 + Vector((0, 0.18, 0)), 0.045, M['chrom'], 20)
            for sg in (1, -1): rod('Achskappe', P0 + Vector((0, sg * 0.14, 0)), P0 + Vector((0, sg * 0.185, 0)), 0.065, M['gun'], 20)
            rod('Lenkzylinder', P0.lerp(A, 0.2) + Vector((-0.06, 0.075, 0)), P0.lerp(A, 0.36) + Vector((0.04, 0.085, 0)), 0.02, M['gun'], 12)
            with Part('Landescheinwerfer', T(*(P0.lerp(A, 0.34) + Vector((0.075, 0, 0)))), C_GEAR):
                box('Lampenhalter', 0.05, 0.12, 0.04, 0, 0, 0, M['gun'], 0.006)
                for sg in (1, -1): rod('Scheinwerfer', (0, sg * 0.042, 0.0), (0.065, sg * 0.042, 0.0), 0.034, M['stahl'], 20); cyl('Lampe', 0.027, 0.006, 0.066, sg * 0.042, 0, M['blitz'], 'X', n=16)
            pipe('Hydraulikleitung', [P0 + Vector((-0.08, -0.06, 0.02)), P0.lerp(A, 0.25) + Vector((-0.075, -0.07, 0)), P0.lerp(A, 0.52) + Vector((-0.065, -0.07, 0))], 0.009, M['rubber'], rad=0.05)
            text('FW 1', 0.042, tuple(P0.lerp(A, 0.24) + Vector((0.068, 0, 0))), (0, -1, 0), (0, 0, 1), M['txtw'], align='CENTER', name='Beinschrift')
            rod('Einziehzylinder', P0.lerp(A, 0.12) + Vector((-0.06, 0, 0)), P0.lerp(A, 0.12) + Vector((-0.42, 0, 0.1)), 0.028, M['gun'], 14)
    gelenk('fwn', tuple(P0), 'Y', math.radians(93), 'fw', 0.05, 0.72); CUR[0] = C_PART; u = lambda x, y: strahl(bv, x, y)[0].z + 0.004
    open_box('Bugschacht', x0, x1, -hw, hw, 0, 2.12, M['schacht'], '-z', C_PART, floor=u)
    for k in range(6): box('Schachtrippe', 0.03, 2 * hw - 0.02, 0.05, x0 + 0.18 + k * (x1 - x0 - 0.36) / 5, 0, 2.09, M['mittel'], 0.004)
    for sg in (1, -1): pipe('Schachtleitung', [Vector((x0 + 0.1, sg * (hw - 0.04), 2.04)), Vector((x1 - 0.1, sg * (hw - 0.04), 2.04))], 0.01, M['rubber'])
    for sg in (1, -1):
        tag = 'fwnk_' + ('l' if sg > 0 else 'r'); hy = sg * hw; xm = (x0 + x1) / 2; hz = u(xm, hw)
        with Gruppe(tag):
            haut_flicken('Bugklappe', bv, x0 + 0.01, x1 - 0.01, 0.003 * sg, (hw - 0.003) * sg, M['stahl_k'], True, 0.0, 18, 5, 0.016, C_GEAR)
            for x in (x0 + 0.3, xm, x1 - 0.3): box('Klappenrippe', 0.035, hw * 0.8, 0.014, x, sg * hw * 0.52, strahl(bv, x, sg * hw * 0.5)[0].z + 0.026, M['mittel'], 0.003)
            bpy.context.view_layer.update()
            for o in REC[0]: o.matrix_world = T(xm, hy, hz) @ RX(sg * math.radians(88)) @ T(-xm, -hy, -hz) @ o.matrix_world
        gelenk(tag, (xm, hy, hz), 'X', -sg * math.radians(88), 'fw', 0.74, 1.0)
    ANCH['bugrad'] = Vector((A.x, 0, 0.15))
LB = (-2.55, -0.52, 1.20, 1.56)      # Leitermulde: x hinten, x vorn, y innen, y außen
def leiter(bv):
    x0, x1, y0, y1 = LB; CUR[0] = C_PART; ym = (y0 + y1) / 2; u = lambda x, y: strahl(bv, x, y)[0].z + 0.003
    bmm = bmesh.new(); NX = 18; rand_ = []      # Mulde: folgt der Unterseite, 7 cm tief (hinten flacher)
    def tief(x): return 0.03 + 0.05 * min(1.0, (x - x0) / 0.5)
    for i in range(NX + 1):
        x = x0 + (x1 - x0) * i / NX; za, zb = u(x, y0), u(x, y1); zt = max(za, zb) + tief(x); rand_.append([bmm.verts.new(p) for p in ((x, y0, za), (x, y0, zt), (x, y1, zt), (x, y1, zb))])
    for a, b in zip(rand_, rand_[1:]):
        for j in range(3): bmm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
    bmm.faces.new(rand_[0]); bmm.faces.new(rand_[-1][::-1]); bmm.normal_update()
    if sum(f.normal.z for f in bmm.faces) > 0: bmesh.ops.reverse_faces(bmm, faces=bmm.faces[:])
    mesh_obj('Leitermulde', bmm, ['schacht'], False, C_PART)
    top = Vector((x0 + 0.05, ym, u(x0 + 0.05, ym) + 0.022)); fu = Vector((-3.05, ym, 0.02)); ax = fu - top
    with Gruppe('leiter'):
        CUR[0] = C_GEAR
        for sy in (1, -1):
            rod('Leiterholm', top + Vector((0, sy * 0.155, 0)), fu + Vector((0, sy * 0.155, 0)), 0.015, M['chrom'], 12); rod('Leiterfuss', fu + Vector((0, sy * 0.155, -0.01)), fu + Vector((0, sy * 0.155, 0.05)), 0.024, M['rubber'], 12)
        for k in range(1, 8): p = top + ax * (k / 7.6); slab('Sprosse', p, ax, (0, 1, 0), (0.022, 0.31, 0.05), M['stahl'], 0.004); slab('Sprossengummi', p, ax, (0, 1, 0), (0.027, 0.26, 0.036), M['rubber'], 0.003)
        rod('Leiterachse', top - Vector((0, 0.185, 0)), top + Vector((0, 0.185, 0)), 0.017, M['chrom'], 14)
    zf = u(x1, ym) + 0.045; w0 = math.atan2(ax.z, ax.x); w1 = math.atan2(zf - top.z, x1 - top.x); gelenk('leiter', tuple(top), 'Y', -(w1 - w0), 'leiter', 0.0, 1.0, inv=True)
    ANCH['leiter'] = fu + Vector((0, 0.05, 0.9))

# =====================================================================================
# 8. Kanonen auf der Flügelwurzel: halb versenktes Gehäuse, Kühlmantel, langer Lauf mit Mündungsbremse
# =====================================================================================
KY, KZ = 1.93, 2.505
# Kanonen und Raketenwerfer: ms_waffen.py

# =====================================================================================
# 9. Schwalbenschwanz: zwei schmale, gepfeilte Flossen am Heck
# =====================================================================================
def schwanz(s):
    V_ = math.radians(17); w = weich([0.0, 0.3, 0.7, 1.15], [-6.25, -6.95, -7.62, -8.45], 0.12); h = weich([0.0, 0.3, 0.7, 1.15], [-7.85, -8.0, -8.28, -8.72], 0.12); N1, N2 = 22, 22; bm = uvl = None
    for top in (True, False):
        P, U = [], []
        for i in range(N1 + 1):
            q = 1.15 * i / N1; a, b = w(q), h(q); zc_ = 0.0; d = (0.075 - 0.045 * q / 1.15) * math.sqrt(max(0.0, 1 - (q / 1.155) ** 8)); r, v = [], []
            for j in range(N2 + 1):
                c = 0.5 - 0.5 * math.cos(PI * j / N2); t = prof(c, d); x = a - c * (a - b); y0 = 0.09; z0 = params(x)[1] * 0.45 + params(x)[2] * 0.55; zz = params(-7.4)[1] * 0.45 + params(-7.4)[2] * 0.55 + 0.02
                p = Vector((x, y0 + q * math.cos(V_), zz + q * math.sin(V_))) + Vector((0, -math.sin(V_), math.cos(V_))) * (t if top else -t); r.append(Vector((p.x, s * p.y, p.z))); v.append((x, q))
            P.append(r); U.append(v)
        if s > 0 and top: merke('schwanz', U)
        bm, uvl, VV, F = grid_mesh(P, [[atlas('schwanz', *q) for q in r] for r in U], None, flip=(s > 0) == top, bm=bm, uvl=uvl)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0003); mesh_obj('Schwanzflosse ' + ('links' if s > 0 else 'rechts'), bm, HULLM, True, C_HULL)
    ANCH['schwanz%d' % s] = Vector((-8.2, s * 0.9, 2.7))

# =====================================================================================
# 10. Kleinteile
# =====================================================================================
def auf_gondel(x, a, s, lift=0.0):      # Matrix auf der Gondelhaut: X nach vorn, Z nach außen; a = 0 zum Rumpf, π/2 oben, π außen
    r = _GR(x); d = 0.004; sl = (_GR(x + d) - _GR(x - d)) / (2 * d); n = Vector((-sl, -s * math.cos(a), math.sin(a))).normalized(); X = (Vector((1, 0, 0)) - n * n.x).normalized(); Y = n.cross(X)
    m = Matrix((X, Y, n)).transposed().to_4x4(); m.translation = Vector((x, s * (GY - r * math.cos(a)), GZ + r * math.sin(a))) + n * lift; return m
def auf_haut(bv, x, y, lift=0.0, unten=False):
    p, n = strahl(bv, x, y, unten); n = Vector(n)
    if (n.z > 0) == unten: n = -n
    X = (Vector((1, 0, 0)) - n * n.x).normalized(); Y = n.cross(X); m = Matrix((X, Y, n)).transposed().to_4x4(); m.translation = p + n * lift; return m
def gondel_teile(s):
    for x, w in ((GXL - 0.004, 0.012), (0.42, 0.022)):      # Fuge der Lippe, Spannband
        dreh('Lippenfuge' if x > 2 else 'Spannband', [(x + w, _GR(x + w) + 0.001), (x + w * 0.7, _GR(x) + (0.005 if x < 2 else 0.002)), (x - w * 0.7, _GR(x) + (0.005 if x < 2 else 0.002)), (x - w, _GR(x - w) + 0.001)], s, ['stahl' if x < 2 else 'dunkelstahl'], 96)
    for k in range(40):      # Senkschrauben hinter der Lippe
        with Part('Lippenschraube', auf_gondel(GXL - 0.05, 2 * PI * k / 40, s), C_PART): cyl('Kopf', 0.011, 0.005, 0, 0, 0.001, M['stahl'], 'Z', n=12, bev=0.001)
    for a in (math.radians(228), math.radians(150)):      # Spannverschlüsse längs der Haubennaht (außen unten und außen oben)
        for x in (0.75, 1.15, 1.55, 1.95, 2.35):
            with Part('Haubenverschluss', auf_gondel(x, a, s), C_PART):
                box('Verschlussplatte', 0.10, 0.05, 0.006, 0, 0, 0.002, M['stahl'], 0.002); box('Verschlusshebel', 0.075, 0.018, 0.008, 0.004, 0, 0.008, M['chrom2'], 0.003); cyl('Verschlussachse', 0.006, 0.04, -0.036, 0, 0.007, M['dunkelstahl'], 'Y', n=10, bev=0)
    for a in (math.radians(172), math.radians(108)):      # Kühlkiemen: sieben Schlitze mit hochgezogener Lippe
        for k in range(8):
            with Part('Kieme', auf_gondel(-0.12 + k * 0.062, a, s), C_PART):
                box('Kiemenschlitz', 0.022, 0.22, 0.004, 0, 0, 0.0005, M['dunkel'], 0); prism('Kiemenlippe', [(0.030, 0.0), (0.0, 0.013), (-0.004, 0.011), (0.012, 0.0)], -0.115, 0.115, M['stahl'], 'Y', 0.001)
    with Part('Oeldeckel', auf_gondel(1.35, math.radians(118), s), C_PART):
        cyl('Deckel', 0.062, 0.006, 0, 0, 0.001, M['stahl'], 'Z', n=36); ring('Deckelring', 0.066, 0.005, (0, 0, 0.002), (0, 0, 1), M['dunkelstahl'], 40); box('Deckelschlitz', 0.06, 0.010, 0.004, 0, 0, 0.004, M['dunkel'], 0.001)
    with Part('Hakenauge', auf_gondel(1.75, PI / 2, s), C_PART): cyl('Augenplatte', 0.05, 0.008, 0, 0, 0.003, M['stahl'], 'Z', n=24); ring('Auge', 0.028, 0.007, (0, 0, 0.022), (0, 1, 0), M['chrom2'], 24)
    # Positionslicht außen in einer Tropfenfassung, Formationslicht als schmales Band
    with Part('Positionsleuchte', auf_gondel(1.62, PI, s), C_LITE):
        o1 = sphere('Leuchtenfassung', 0.06, 0, 0, -0.012, M['stahl'], 24); o1.scale = (2.4, 1, 0.55); o2 = sphere('Positionslicht', 0.046, 0.02, 0, 0.0, M['nav_r' if s > 0 else 'nav_g'], 20); o2.scale = (2.0, 0.9, 0.7)
    xs = [1.05 - 0.05 * i for i in range(11)]; mm = [auf_gondel(x, PI, s) for x in xs]; CUR[0] = C_LITE; band3('Formationsleuchte', [m.translation for m in mm], [m.to_3x3().col[2] for m in mm], 0.014, 0.003, M['formlicht'])
    CUR[0] = C_PART      # Nadelspitze: Statikableiter mit Blitzlicht
    rod('Ableiter', (DX1 + 0.01, s * GY, GZ), (DX1 - 0.32, s * GY, GZ), 0.008, M['chrom2'], 10, 0.002); sphere('Blitzlicht Heck', 0.02, DX1 + 0.16, s * GY, GZ + 0.012, M['blitz'], 12)
    for x in (-1.75, -3.2):      # Ringe auf dem Nadelkegel
        dreh('Kegelring', [(x + 0.03, dorn_r(x + 0.03) + 0.0005), (x + 0.02, dorn_r(x) + 0.006), (x - 0.02, dorn_r(x) + 0.006), (x - 0.03, dorn_r(x - 0.03) + 0.0005)], s, ['titan' if x > -2 else 'stahl'], 48)
def rumpf_teile_(bv):
    CUR[0] = C_PART; zt = params(XT)[1]
    rod('Staurohr', (XT - 0.05, 0, zt), (XT + 0.42, 0, zt - 0.01), 0.016, M['chrom2'], 16, 0.011); rod('Staurohr Spitze', (XT + 0.42, 0, zt - 0.01), (XT + 0.72, 0, zt - 0.016), 0.007, M['stahl'], 12); cyl('Staurohr Kragen', 0.032, 0.05, XT - 0.01, 0, zt, M['dunkelstahl'], 'X', n=24, r2=0.02)
    for x in (4.72, SPL - 0.62, -6.35, -8.15): hull_band('Spantring', [(x, 2 * PI * i / 120) for i in range(120)], 0.011 if x > 0 else 0.016, 0.004, M['stahl' if x < 0 else 'dunkelstahl'], True, 0.0005)
    rod('Heckableiter', (XE + 0.03, 0, params(XE)[1] - 0.03), (XE - 0.35, 0, params(XE)[1] - 0.02), 0.009, M['chrom2'], 10, 0.002); sphere('Hecklicht', 0.028, -9.25, 0, params(-9.25)[1] + 0.012, M['blitz'], 12)
    for s in (1, -1):
        with Part('NACA-Einlass', auf_haut(bv, 1.75, s * 0.46, 0.0015), C_PART): prism('Mulde', [(0.24, 0.0), (0.05, 0.022), (-0.2, 0.06), (-0.24, 0.062), (-0.24, -0.062), (-0.2, -0.06), (0.05, -0.022)], -0.008, 0.001, M['dunkel'], 'Z', 0.0); box('Lippe', 0.03, 0.14, 0.012, -0.25, 0, 0.002, M['stahl'], 0.004)
        with Part('Haltegriff', auf_haut(bv, -1.45, s * 0.745), C_PART): pipe('Griff', [Vector((-0.13, 0, -0.01)), Vector((-0.10, 0, 0.05)), Vector((0.10, 0, 0.05)), Vector((0.13, 0, -0.01))], 0.011, M['chrom2'], rad=0.03); [cyl('Grifffuss', 0.022, 0.008, sx * 0.128, 0, 0.002, M['stahl'], 'Z', n=16) for sx in (1, -1)]
        with Part('Tankstutzen', auf_haut(bv, 0.6, s * 2.75, 0.0), C_PART): cyl('Stutzendeckel', 0.07, 0.008, 0, 0, 0.001, M['stahl'], 'Z', n=32); ring('Stutzenring', 0.077, 0.006, (0, 0, 0.002), (0, 0, 1), M['dunkelstahl'], 36); box('Stutzenschlitz', 0.07, 0.012, 0.004, 0, 0, 0.005, M['dunkel'], 0.001)
        for x, y in ((4.95, 0.20), (4.95, -0.02)):      # Steuerdüsen im Bug: schräg oben und seitlich
            t = s * (0.75 if y > 0 else 1.65)
            with Part('Steuerduese', place(x, t, 0.0), C_PART):
                box('Duesenfeld', 0.15, 0.09, 0.008, 0, 0, -0.001, M['dunkelstahl'], 0.003); [cyl('Duesenloch', 0.018, 0.006, -0.048 + j * 0.048, 0, 0.003, M['dunkel'], 'Z', n=14, bev=0) for j in range(3)]
        for t in (0.8, 2.3):
            with Part('Steuerduese hinten', place(-5.65, s * t, 0.0), C_PART): box('Duesenfeld', 0.12, 0.07, 0.008, 0, 0, -0.001, M['dunkelstahl'], 0.003); [cyl('Duesenloch', 0.014, 0.006, -0.03 + j * 0.03, 0, 0.003, M['dunkel'], 'Z', n=12, bev=0) for j in range(3)]
        for y in (2.35, 3.25):      # Klappenantriebe unter der Hinterkante
            p, n = strahl(bv, te(y) + 0.42, s * y, True); ob = sphere('Klappenantrieb', 0.05, p.x, p.y, p.z - 0.004, M['stahl'], 20); ob.scale = (4.6, 0.75, 0.8)
    with Part('Klingenantenne', T(-4.55, 0, canopy_top(-4.55) - 0.006), C_PART): prism('Antenne', [(0.17, 0.0), (-0.12, 0.0), (-0.24, 0.21), (-0.15, 0.21)], -0.008, 0.008, M['stahl'], 'Y', 0.003)
    with Part('Klingenantenne', T(-0.2, 0, params(-0.2)[2] + 0.004), C_PART): prism('Antenne', [(0.15, 0.0), (-0.1, 0.0), (-0.2, -0.16), (-0.12, -0.16)], -0.008, 0.008, M['stahl'], 'Y', 0.003)
    CUR[0] = C_LITE; sphere('Blitzlicht unten', 0.04, -1.6, 0, params(-1.6)[2] - 0.004, M['nav_r'], 14); sphere('Blitzlicht oben', 0.032, -5.25, 0, params(-5.25)[1] + 0.02 + canopy_h(-5.25), M['nav_r'], 14)
    zl = params(4.25)[2]      # Werkzeuglaser: kleine Kugel unter dem Kinn
    with Part('Werkzeuglaser', T(4.25, 0, zl + 0.03), C_PART):
        cyl('Lasersockel', 0.115, 0.06, 0, 0, -0.025, M['stahl'], 'Z', n=32); ring('Sockelring', 0.115, 0.008, (0, 0, -0.05), (0, 0, 1), M['dunkelstahl'], 32); sphere('Laserkugel', 0.088, 0, 0, -0.085, M['chrom2'], 28)
        cyl('Laserrohr', 0.026, 0.17, 0.11, 0, -0.10, M['dunkelstahl'], 'X', n=18); ring('Fokusring', 0.030, 0.006, (0.17, 0, -0.10), (1, 0, 0), M['titan'], 20); cyl('Laserlinse', 0.021, 0.008, 0.197, 0, -0.10, M['laser'], 'X', n=16)
    ANCH['laser'] = Vector((4.45, 0, zl - 0.07))

# =====================================================================================
# 11. Beschriftung und eigenes Zeichen (ein Mauersegler im Sturzflug)
# =====================================================================================
VOGEL = [(1.0, 0.0), (0.86, 0.075), (0.62, 0.10), (0.50, 0.17), (0.40, 0.36), (0.16, 0.66), (-0.22, 0.92), (-0.62, 1.06), (-0.30, 0.80), (-0.02, 0.50), (0.08, 0.26), (0.02, 0.13), (-0.30, 0.085), (-0.66, 0.16), (-0.98, 0.28), (-0.80, 0.10), (-0.70, 0.0)]
def wrap_text(o, target, off=0.0045):      # wie im Milan, aber fein unterteilt: lange Buchstabenkanten tauchen sonst in die runde Gondel ein
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bm = bmesh.new(); bm.from_mesh(me)
    for _ in range(3): bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 0.05], cuts=1)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(o.name, me)); ob.matrix_world = o.matrix_world.copy(); bpy.data.objects.remove(o, do_unlink=True)
    # jeder Punkt per Strahl von außen auf die oberste Fläche (Ziel, Rumpf oder Flügel): unabhängig davon, wohin deren Normalen zeigen
    n = ob.matrix_world.to_3x3().col[2].normalized(); Wi = ob.matrix_world.inverted(); tb = bmesh.new(); tb.from_mesh(target.data); tb.transform(target.matrix_world); bvs = [BVHTree.FromBMesh(tb), globals()['BV_ALLE']]; tb.free()
    for v in ob.data.vertices:
        p = ob.matrix_world @ v.co; h = [q for q in (b.ray_cast(p + n * 0.12, -n, 0.3) for b in bvs) if q[0] is not None]
        if h: q = min(h, key=lambda q: q[3]); nn = q[1] if q[1].dot(n) > 0 else -q[1]; v.co = Wi @ (q[0] + nn * off)
    return ob
def zeichen(name, poly, gr, abb, m, k=5):      # Vieleck (Meter) fein vernetzt und auf eine Fläche abgebildet: abb(u, v) → Punkt
    bm = bmesh.new(); pts = []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        for i in range(k): pts.append((a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k))
    vs = [bm.verts.new((p[0] * gr, p[1] * gr, 0)) for p in pts]; es = [bm.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    bmesh.ops.triangle_fill(bm, edges=es, use_beauty=True)
    for _ in range(2): bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 0.05], cuts=1)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for v in bm.verts: v.co = abb(v.co.x, v.co.y)
    bm.normal_update(); return mesh_obj(name, bm, [m], True, C_DECAL)
def beschriftung(bv):
    voll = VOGEL + [(x, -y) for x, y in VOGEL[-2:0:-1]]; rumpf = bpy.data.objects['Rumpf']
    for s in (1, -1):
        def abb(x0, a0, dreh_=0.0, fl_=1):
            def f(u, v):
                c, d = math.cos(dreh_), math.sin(dreh_); x = x0 + u * c - v * d; w = u * d + v * c; r = _GR(x) + 0.0045; a = a0 + w / _GR(x); return Vector((x, s * (GY - r * math.cos(a)), GZ + r * math.sin(a)))
            return f
        ob = zeichen('Seglerzeichen', voll, 0.24, abb(1.42, math.radians(196), 0.35), M['txtd_m']); ob.data.flip_normals() if ob.data.polygons[0].normal.dot(Vector((0, s, 0))) < 0 else None
        g = bpy.data.objects['Gondelverkleidung ' + ('links' if s > 0 else 'rechts')]
        def gtext(s_, size, x, a, m='txtd_m'):
            mm = auf_gondel(x, a, s); n = mm.to_3x3().col[2]; surf_text(s_, size, mm.translation, n, (0, 0, 1), m, g)
        gtext('MS 01', 0.17, 2.3, math.radians(196)); gtext('GEFAHR · ANSAUGUNG', 0.034, 2.62, math.radians(178), 'txto_m'); gtext('VERSCHLUSS 1–5', 0.024, 1.55, math.radians(221)); gtext('ÖL', 0.034, 1.35, math.radians(127)); gtext('HEISS', 0.04, -0.52, math.radians(183), 'txto_m')
        p, n = strahl(bv, -1.15, s * 0.80, False); surf_text('RETTUNG · GLAS ABWERFEN', 0.034, p, n, (0, -s, 0.3), 'txto_m', rumpf)
        w = bpy.data.objects['Fluegel ' + ('links' if s > 0 else 'rechts')]
        for x, y, t_, sz in ((1.05, 2.75, 'TREIBSTOFF', 0.034), (1.95, 3.1, 'NICHT BETRETEN', 0.05), (-0.35, 2.75, 'KLAPPE', 0.034)): p, n = strahl(bv, x, s * y, False); surf_text(t_, sz, p, n, (1, 0, 0), 'txtd_m', w)
        p, n = strahl(bv, 0.55, s * 2.85, True); surf_text('MAUERSEGLER', 0.24, p, n, (1, 0, 0), 'txtd_m', w)
        label_on(4.25, s * 1.35, 'MS 01', 0.085, 'txtd_m')
for _k, _c in (('txtd_m', (0.02, 0.021, 0.024)), ('txto_m', (0.42, 0.07, 0.012))): M[_k] = mk('Schrift ' + ('dunkel' if _k == 'txtd_m' else 'rot'), _c, 0.0, 0.45, var=0, rvar=0, grime=False)
M['stahl_k'] = mk('Klappenstahl', (0.60, 0.61, 0.62), 1.0, 0.28, var=0.05, rvar=0.05, grime=False)

# =====================================================================================
# 12. Zusammenbau
# =====================================================================================
def in_kehle(p):      # liegt der Punkt des Rumpfs unter der Hohlkehle?
    u = (p.x - 0.18) / 4.55
    if abs(u) >= 1: return False
    k = p.z - (2.17 + 0.04 * glatt5((p.x + 4) / 4)); s = (1 - u * u) ** 0.4; return abs(p.y) > 0.3 and -0.40 * s < k < 0.43 * s
def aussen(bm, mitte):      # Flächen so wenden, dass sie nach außen zeigen (mitte(p) = Punkt im Inneren)
    bm.normal_update()
    if sum(f.normal.dot(f.calc_center_median() - mitte(f.calc_center_median())) * f.calc_area() for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.normal_update()
    return bm
def bauen():
    rb = aussen(rumpf_bm(), lambda p: Vector((p.x, 0, 2.1))); fb = {s: aussen(fluegel_bm(s), lambda p: Vector((p.x, p.y, wzm(abs(p.y))))) for s in (1, -1)}; ganz = rb.copy(); fganz = {s: fb[s].copy() for s in fb}; BV_ALLE = make_bvh([ganz] + list(fganz.values()))
    globals()['BV_ALLE'] = BV_ALLE
    # Rumpf: verdeckte Flächen unter den Hohlkehlen und der Hutze weg, Öffnungen für Cockpit und Bugschacht
    dead = []
    for f in rb.faces:
        if all(in_kehle(v.co) for v in f.verts): dead.append(f); continue
        c = f.calc_center_median()
        if c.z > 2.3 and HX1 + 0.6 < c.x < CX0 - 0.03 and all(abs(v.co.y) < canopy_yb(v.co.x) - 0.004 and v.co.x < CX1 for v in f.verts): dead.append(f)
    bmesh.ops.delete(rb, geom=dead, context='FACES'); loch_kanzel(rb); loch(rb, NB2[1], NB2[0], -NB2[2], NB2[2], 1.0, 1.75)
    ob = mesh_obj('Rumpf', rb, HULLM, True, C_HULL); normalen_retten(ob, ganz)
    for s in (1, -1):
        bvw = BVHTree.FromBMesh(fganz[s])
        if s > 0: loch(fb[s], LB[0], LB[1], LB[2], LB[3], 1.8, 9)
        ob = mesh_obj('Fluegel ' + ('links' if s > 0 else 'rechts'), fb[s], HULLM, True, C_HULL)
        if s > 0: normalen_retten(ob, fganz[s])
        gondel(s); beinhuelle(s); kanone(s); schwanz(s); gondel_teile(s)
    canopy(); kanzelboden(); hutze(); bugbein(BV_ALLE); leiter(BV_ALLE); rumpf_teile_(BV_ALLE); beschriftung(BV_ALLE)
    # Cockpitteile, die über die Haut ragen würden, unter die Haut drücken
    for o in C_ROOM.all_objects:
        if o.type != 'MESH': continue
        W = o.matrix_world.copy(); Wi = W.inverted(); ch = False
        for v in o.data.vertices:
            p = W @ v.co; yb = canopy_yb(min(p.x, CX1 - 0.002)) if p.x > CX0 else 0.0
            if abs(p.y) > yb - 0.05 or p.x > CX1 - 0.1 or p.x < CX0 - 0.02:
                zg = top_z(min(p.x, XT - 0.1), min(abs(p.y), params(p.x)[0] * 0.98)) - 0.035
                if p.z > zg: p.z = zg; v.co = Wi @ p; ch = True
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE', 'FONT'):
            b = [o.matrix_world @ Vector(c) for c in o.bound_box]
            if max(abs(p.y) for p in b) > 6.2 or max(p.z for p in b) > 4.3 or min(p.z for p in b) < -0.2: print('MS WEIT', o.name, o.parent and o.parent.name, [round(q, 2) for q in b[0]])
    for o in C_HULL.all_objects:
        if o.type == 'MESH': n = sum((o.matrix_world.to_3x3() @ p.normal).z * (o.matrix_world @ p.center).z * p.area for p in o.data.polygons); o['nz'] = n
    gelenke_anlegen(); ANCH['auge'] = AUGE.copy(); studio(); waffen_kameras(); zustand2(0, 1, 0)
    ys = [round(0.8 + 0.05 * i, 3) for i in range(81)]; xs = sorted(x_samples())
    bogen_ = lambda x: sum((hull_point(x, PI * (j + 1) / 48) - hull_point(x, PI * j / 48)).length for j in range(48))
    json.dump({'AT': AT, 'inseln': INSELN, 'umriss': UMRISS, 'y': ys, 'le': [round(le(y), 4) for y in ys], 'te': [round(te(y), 4) for y in ys], 'x': xs, 'bogen': [round(bogen_(x), 4) for x in xs]}, open(os.path.join(HIER, 'ms-umriss.json'), 'w'))
    # Anker und Gelenke fürs Spiel (ms_export.py), Kanzelglas für das Cockpit der Ich-Sicht (cockpit/cp_mauersegler.py)
    json.dump({'anker': {k: [round(q, 4) for q in v] for k, v in ANCH.items()}, 'gelenke': GELENKE, 'kanzel_winkel': KANZEL_WINKEL}, open(os.path.join(HIER, 'ms-anker.json'), 'w'), indent=1)
    NK = 72; xs = [CX0 + 0.02] + [round(CX0 + 0.05 * i, 3) for i in range(1, int((CX1 - CX0) / 0.05))] + [CX1 - 0.02]
    json.dump({'achsen': 'x vorn, y Backbord, z oben; glas: je Station x und NK+1 Punkte [y, z] von Backbord nach Steuerbord', 'glas': [[round(x, 4), [[round(q, 4) for q in canopy_pt(x, PI * j / NK, 0.006)[1:]] for j in range(NK + 1)]] for x in xs],
               'bogen': [{'name': 'Windschutzbogen', 'x': BOGEN[0][0], 'b': 2 * BOGEN[0][1], 'd': BOGEN[0][2]}, {'name': 'Kanzelrahmen', 'x': round(BOGEN[1][0], 3), 'b': 2 * BOGEN[1][1], 'd': BOGEN[1][2]}], 'kanzel': [CX0, CX1]}, open(os.path.join(HIER, 'ms-kanzel.json'), 'w'))
def zustand2(fw=0.0, leiter=1.0, kanzel=0.0):      # Waffenteile (rohr_*, rk*, fk_*) stellt ms_waffen.py
    alle = GELENKE[:]; GELENKE[:] = [g for g in alle if g['grp'] in ('fw', 'leiter')]
    try: zustand(fw, 0.0, leiter, kanzel)
    finally: GELENKE[:] = alle
