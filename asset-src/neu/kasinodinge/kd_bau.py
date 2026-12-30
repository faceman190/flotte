# Kasinodinge (docs/kasino.md): Marke, Karte, Barzubehoer, Glaeser, Flaschen, Eis und Deko fuer die Naehe. Alles eigene Formen.
#   blender -b --python asset-src/neu/kasinodinge/kd_bau.py [-- bild]
# Schreibt asset-src/glb/deco/Kasinodinge.glb und asset-src/data/kasinodinge.json (Innenformen der Glaeser fuer die Fluessigkeit).
# Masse in Metern, z oben, Ursprung immer unten in der Mitte. Werkstoffe tragen nur Namen; die Farben setzt src/game/kasinoModelle.ts.
import bpy, bmesh, math, json, os, sys, random
from mathutils import Vector, Matrix, noise
HIER = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.normpath(os.path.join(HIER, '..', '..')); PI = math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(4)
MAT = {}; DATEN = {'innen': {}}
def mat(n):
    if n not in MAT: MAT[n] = bpy.data.materials.new('kd_' + n); MAT[n].use_nodes = True
    return MAT[n]
def smooth(x, a, b): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def ob(name, me, eltern=None, ort=(0, 0, 0), rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location = ort; o.rotation_euler = rot
    if eltern: o.parent = eltern
    return o
def leer(name): o = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(o); return o
def fertig(bm, name, m, eltern=None, glatt=35, ort=(0, 0, 0), rot=(0, 0, 0), zu=True):
    if zu: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mat(m))
    for p in me.polygons: p.use_smooth = True
    o = ob(name, me, eltern, ort, rot)
    if glatt: me.set_sharp_from_angle(angle=math.radians(glatt))
    return o
def fein(P, n):      # Profil aus Ecken; ('r', x, z, rad) rundet die Ecke
    out = []; Q = [(p[-3], p[-2], p[-1]) if p[0] == 'r' else (p[0], p[1], 0) for p in P]
    for i, (x, z, r) in enumerate(Q):
        if r <= 0 or i in (0, len(Q) - 1): out.append((x, z)); continue
        a, b, c = Vector(Q[i - 1][:2]), Vector((x, z)), Vector(Q[i + 1][:2]); d1, d2 = (a - b), (c - b); t = min(r, d1.length * .49, d2.length * .49); p1, p2 = b + d1.normalized() * t, b + d2.normalized() * t
        for k in range(n + 1): u = k / n; q = p1 * (1 - u) ** 2 + b * 2 * u * (1 - u) + p2 * u * u; out.append((q.x, q.y))
    return out
def teile(P, l):      # lange Stuecke unterteilen (fuer Muster)
    out = [P[0]]
    for a, b in zip(P, P[1:]):
        n = max(1, math.ceil(math.dist(a, b) / l)); out += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(1, n + 1)]
    return out
def kreis(w): return (math.cos(w), math.sin(w))
def eckig(n, ax=1.0, ay=1.0):      # Superellipse
    def f(w): c, s = math.cos(w), math.sin(w); return (ax * math.copysign(abs(c) ** (2 / n), c), ay * math.copysign(abs(s) ** (2 / n), s))
    return f
def dreh(P, seg, name, m, eltern=None, form=kreis, muster=None, uvs=None, glatt=35, ort=(0, 0, 0), rot=(0, 0, 0), zu=True, w0=0.0, w1=2 * PI):
    """Drehkoerper aus Profil (Radius, Hoehe). form: Querschnitt, muster(w, z, r): Zuschlag auf den Radius"""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); ring = []; voll = abs(w1 - w0 - 2 * PI) < 1e-6; N = seg if voll else seg + 1
    L = [0]; [L.append(L[-1] + math.dist(a, b)) for a, b in zip(P, P[1:])]
    for r, z in P:
        if r < 1e-6: ring.append([bm.verts.new((0, 0, z))]); continue
        R = []
        for i in range(N): w = w0 + (w1 - w0) * i / seg; rr = r + (muster(w, z, r) if muster else 0); fx, fy = form(w); R.append(bm.verts.new((fx * rr, fy * rr, z)))
        ring.append(R)
    for j in range(len(P) - 1):
        a, b = ring[j], ring[j + 1]
        for i in range(seg):
            k = (i + 1) % N; vs = [a[0], b[i], b[k]] if len(a) == 1 else [a[i], a[k], b[0]] if len(b) == 1 else [a[i], a[k], b[k], b[i]]
            if len(a) == 1 and len(b) == 1: continue
            f = bm.faces.new(vs); U = {a[0]: ((i + .5) / seg, L[j])} if len(a) == 1 else {}
            for lo in f.loops:
                v = lo.vert; oben = v in b and not (v in a); u = (i + (1 if (v is (b[k] if len(b) > 1 else None) or v is (a[k] if len(a) > 1 else None)) else 0)) / seg
                lo[uv].uv = uvs(u, L[j + 1] if oben else L[j], v.co) if uvs else (u, (L[j + 1] if oben else L[j]) / L[-1])
    return fertig(bm, name, m, eltern, glatt, ort, rot, zu)
def rohr(W, r, name, m, eltern=None, seg=12, zu=False, glatt=50, ort=(0, 0, 0), rot=(0, 0, 0), flach=1.0, up=(0, 0, 1)):      # Rohr entlang eines Wegs; r Zahl oder Funktion(t)
    bm = bmesh.new(); W = [Vector(w) for w in W]; n = len(W); ring = []; U = Vector(up)
    for i, p in enumerate(W):
        t = (W[(i + 1) % n] - W[i - 1]) if zu else (W[min(n - 1, i + 1)] - W[max(0, i - 1)]); t.normalize(); s = t.cross(U); s = s.normalized() if s.length > 1e-4 else Vector((1, 0, 0)); u = s.cross(t); rr = r(i / (n - 1)) if callable(r) else r
        ring.append([bm.verts.new(p + s * math.cos(k / seg * 2 * PI) * rr + u * math.sin(k / seg * 2 * PI) * rr * flach) for k in range(seg)])
    for i in range(n if zu else n - 1):
        a, b = ring[i], ring[(i + 1) % n]
        for k in range(seg): bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    if not zu: bm.faces.new(ring[0]); bm.faces.new(ring[-1])
    return fertig(bm, name, m, eltern, glatt, ort, rot)
def kasten(w, d, h, f, name, m, eltern=None, seg=3, ort=(0, 0, 0), rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * w, v.co.y * d, (v.co.z + .5) * h))) for v in bm.verts]
    if f: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=f, segments=seg, profile=.5, affect='EDGES')
    return fertig(bm, name, m, eltern, 35, ort, rot)
def farbe(o, f):      # Eckfarben: f(ko) -> (r, g, b) sRGB
    me = o.data; a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); lin = lambda c: ((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92
    for i, v in enumerate(me.vertices): a.data[i].color = (*[lin(x) for x in f(v.co)], 1)
    return o
def misch(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def hexf(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))

# ---------- Marke: gefraester Rand, Metallring, vertiefte Einlage ----------
MR, MH = 0.0198, 0.0034
def marke(name, seg):
    # Profil von unten Mitte nach oben Mitte. v der Kante laeuft von 0 bis 1 ueber die Seite; Flaechen in Feldkoordinaten 0..1
    P = [(0, .00032), (.01245, .00032), (.0128, .00012), (.0144, .00012), (.0147, .0004), (.0188, .0004), (.0195, .0007), (MR, .00125)]
    P += [(r, MH - z) for r, z in P[::-1]]; k = 0.0198 / .5
    def uvs(u, l, co):      # u: Umfang; Seite liegt bei x >= 2 (kasinoModelle.ts verteilt auf die Werte)
        if math.hypot(co.x, co.y) > MR - 1e-5: return (2 + u, (co.z - .00125) / (MH - .0025))
        s = 1 if co.z > MH / 2 else -1; return (.5 + s * co.x / MR * .5, .5 + co.y / MR * .5)
    o = dreh(P, seg, name, 'marke', uvs=uvs, glatt=24)
    # Die Kantenfase zwischen Flaeche und Seite gehoert zur Flaeche: gemischte Dreiecke geradeziehen
    uv = o.data.uv_layers[0].data
    for p in o.data.polygons:
        U = [uv[i].uv[0] for i in p.loop_indices]
        if max(U) >= 2 and min(U) < 2:
            for i in p.loop_indices:
                co = o.data.vertices[o.data.loops[i].vertex_index].co; s = 1 if co.z > MH / 2 else -1; uv[i].uv = (.5 + s * co.x / MR * .5, .5 + co.y / MR * .5)
    return o
marke('marke', 60); marke('marke_fern', 20)
# ---------- Karte: runde Ecken, leicht gewoelbt ----------
def karte():
    w, h, r, d = .0635 / 2, .0889 / 2, .0035, .00028; bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); R = []
    for (cx, cy, a) in ((w - r, h - r, 0), (-w + r, h - r, 1), (-w + r, -h + r, 2), (w - r, -h + r, 3)): R += [(cx + r * math.cos((a + k / 5) * PI / 2), cy + r * math.sin((a + k / 5) * PI / 2)) for k in range(6)]
    for s in (1, -1):
        vs = [bm.verts.new((x, y, d / 2 * s + d / 2)) for x, y in R]; f = bm.faces.new(vs if s > 0 else vs[::-1])
        for l in f.loops: x, y = l.vert.co.x, l.vert.co.y; l[uv].uv = ((.5 + x / w / 2, .5 + y / h / 2) if s > 0 else (2 + .5 - x / w / 2, .5 + y / h / 2))
    bm.verts.ensure_lookup_table(); n = len(R)
    for i in range(n):
        f = bm.faces.new((bm.verts[n + i], bm.verts[n + (i + 1) % n], bm.verts[(i + 1) % n], bm.verts[i]))
        for l in f.loops: l[uv].uv = (4.5, .5)
    return fertig(bm, 'karte', 'karte', glatt=30, zu=False)
karte()

# ---------- Glaeser: aussen und innen in einem Stueck; Innenform geht als Liste an das Spiel ----------
def glas(name, aussen, innen, seg=48, muster=None, voll=.8, form=kreis):
    P = fein(aussen + innen, 4); ob_ = dreh(teile(P, .0045) if muster else P, seg, name, 'glas', muster=muster, form=form, glatt=22 if muster else 40)
    I = sorted([(z, r) for r, z in fein(innen, 6)]); DATEN['innen'][name] = {'p': [[round(r - .0004, 5), round(z, 5)] for z, r in I], 'voll': voll, 'h': max(p[1] if len(p) == 2 else p[2] for p in aussen)}; return ob_
dz = lambda x: abs((x % 1) - .5) * 2      # Dreieck 0..1
def kristall(w, z, r):      # Rautenschliff, oben mit Rille begrenzt; nur aussen
    if r < .0385: return 0
    m = smooth(z, .010, .014) * (1 - smooth(z, .056, .060)); a = w / (2 * PI) * 16; b = z / .0205; k = max(dz(a + b), dz(a - b)); return -m * .0021 * smooth(k, .25, 1.0) - .0010 * (1 if .0615 < z < .0655 else 0)
glas('glas_tumbler', [(0, .0006), (.030, .0006), ('r', .0385, .0004, .003), (.0405, .006), ('r', .0422, .092, .0014)], [('r', .0392, .092, .0014), (.0372, .020), ('r', .0355, .0135, .006), (0, .0125)], 96, kristall, .60)
def riffel(w, z, r): return 0 if r < .0300 or z > .052 else -.0011 * (1 - smooth(z, .040, .050)) * smooth(z, .003, .008) * abs(math.sin(w * 9))
glas('glas_long', [(0, .0008), (.024, .0008), ('r', .0305, .0004, .003), ('r', .0350, .136, .0012)], [('r', .0326, .136, .0012), (.0290, .020), ('r', .0276, .0145, .005), (0, .0135)], 72, riffel, .84)
glas('glas_kelch', [(0, .0005), ('r', .0340, .0005, .0010), ('r', .0338, .0018, .0008), (.012, .0044), ('r', .0042, .0085, .006), ('r', .0034, .040, .02), ('r', .0042, .074, .006), ('r', .024, .0840, .012), ('r', .0440, .1010, .012), ('r', .0465, .1310, .0008)], [('r', .0451, .1310, .0008), ('r', .0427, .1022, .012), ('r', .0228, .0860, .012), (.004, .0820), (0, .0815)], 64, None, .80)
def hexa(w, z, r): return 0 if r < .0186 else -r * (1 - math.cos(PI / 8) / math.cos((w % (PI / 4)) - PI / 8)) * .75 * (1 - smooth(z, .030, .040)) * smooth(z, .001, .004)
glas('glas_kurz', [(0, .0005), (.016, .0005), ('r', .0195, .0004, .002), ('r', .0245, .062, .001)], [('r', .0227, .062, .001), (.0185, .020), ('r', .0176, .0165, .004), (0, .0155)], 64, hexa, .82)
def dellen(w, z, r):
    if r < .0375: return 0
    v = (z - .016) / .0235; k = math.floor(v)
    if v < 0 or k > 2: return 0
    a = ((w / (2 * PI) * 10 + (k % 2) * .5) % 1 - .5) * 2; b = (v - k - .5) * 2; d = a * a + b * b; return -.0030 * (1 - d) if d < 1 else 0
glas('glas_krug', [(0, .0010), (.034, .0010), ('r', .0400, .0004, .003), (.0415, .008), ('r', .0410, .1180, .0018)], [('r', .0374, .1180, .0018), (.0366, .020), ('r', .0350, .0125, .005), (0, .0115)], 80, dellen, .80)
HW = [(.0405, 0, .100), (.052, 0, .106), (.066, 0, .101), (.0725, 0, .086), (.0720, 0, .060), (.066, 0, .037), (.054, 0, .027), (.0405, 0, .028)]
def spline(P, n):
    P = [Vector(p) for p in P]; out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n): t = k / n; out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]
rohr(spline(HW, 5), lambda t: .0062 + .0022 * abs(2 * t - 1) ** 4, 'krug_henkel', 'glas', bpy.data.objects['glas_krug'], 12, flach=1.35, up=(0, 1, 0))
glas('glas_wasser', [(0, .0006), (.026, .0006), ('r', .0310, .0004, .002), ('r', .0360, .052, .06), ('r', .0340, .1020, .0010)], [('r', .0320, .1020, .0010), ('r', .0341, .052, .06), (.0296, .013), ('r', .0275, .0085, .004), (0, .0078)], 56, None, .80)
# Schaum fuer das Malzbier: gewoelbte Haube mit Blasen
def schaum():
    P = [(0, .0145), (.016, .0142), (.028, .0128), (.0355, .0085), (.0368, .004), (.0368, 0), (0, 0)]; o = dreh(teile(P, .004), 48, 'schaum', 'schaum', glatt=60)
    for v in o.data.vertices:
        if v.co.z > .003: v.co += Vector((0, 0, .0017 * noise.noise(v.co * 160) + .0008 * noise.noise(v.co * 420)))
schaum()

# ---------- Shaker, Messbecher, Sieb, Loeffel, Karaffe ----------
S = leer('shaker')
def flut(w, z, r): return 0 if r < .034 else -.0009 * abs(math.sin(w * 18)) * smooth(z, .030, .034) * (1 - smooth(z, .078, .082))
P = fein([(0, .0014), (.028, .0014), ('r', .0318, 0, .001), ('r', .0345, .0012, .002), (.0356, .020), ('r', .0366, .0225, .0004), ('r', .0362, .0240, .0004), ('r', .0370, .0255, .0004), ('r', .0420, .090, .0004), ('r', .0416, .0915, .0004), ('r', .0424, .0930, .0004), (.0438, .1200), ('r', .0450, .1222, .0008), ('r', .0450, .1262, .0012), (.0432, .1262)], 3)
dreh(teile(P, .004), 144, 'shaker_becher', 'stahl', S, muster=flut, glatt=40)
dreh(fein([(.0415, .1180), (.0428, .1250), ('r', .0436, .1265, .0006), ('r', .0436, .1310, .001), ('r', .0420, .1330, .001), ('r', .0400, .1500, .010), ('r', .0300, .1690, .012), ('r', .0225, .1755, .002), ('r', .0222, .1850, .0008), (.0190, .1850), (.0186, .172)], 5), 72, 'shaker_haube', 'stahl', S)
dreh(fein([(.0232, .1756), ('r', .0243, .1758, .0005), ('r', .0243, .1782, .0006), (.0234, .1800), ('r', .0222, .2030, .003), ('r', .0190, .2115, .006), ('r', .0080, .2140, .010), (0, .2145)], 5), 72, 'shaker_kappe', 'gold', S)
J = leer('messbecher')
dreh(fein([(.0195, .0004), ('r', .0212, .0002, .0006), ('r', .0212, .0016, .0004), (.0205, .0030), ('r', .0070, .0400, .003), ('r', .0070, .0430, .003), (.0215, .0860), ('r', .0224, .0875, .0004), ('r', .0224, .0892, .0006), (.0208, .0888), ('r', .0055, .0445, .002), (0, .0440)], 4), 56, 'mb_koerper', 'stahl', J); dreh([(.0072, .0388), (.0092, .0400), (.0096, .0415), (.0092, .0430), (.0072, .0442)], 48, 'mb_ring', 'gold', J)
B = leer('barloeffel'); bm = bmesh.new(); ring = []      # Laenge 0.30, gedrehter Vierkant, Loeffel unten, Kugel oben
for i in range(121):
    z = .028 + i / 120 * .245; w = i / 120 * 2 * PI * 9 * smooth(z, .06, .10) * 1; r = .0016 + .0003 * math.sin(i); r = .0017
    ring.append([bm.verts.new((r * math.sqrt(2) * math.cos(w + k * PI / 2), r * math.sqrt(2) * math.sin(w + k * PI / 2), z)) for k in range(4)])
for a, b in zip(ring, ring[1:]): [bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k])) for k in range(4)]
fertig(bm, 'bl_stiel', 'stahl', B, 30); dreh([(0, .270), (.0030, .270), (.0036, .272), (.0036, .275), (.0052, .279), (.0058, .284), (.0050, .2895), (.0026, .2925), (0, .293)], 24, 'bl_kopf', 'gold', B)
bm = bmesh.new(); G = [[bm.verts.new((math.cos(a) * .0108 * r, -.0042 * (1 - r * r), .0170 + math.sin(a) * .0165 * r)) for a in [k / 24 * 2 * PI for k in range(24)]] for r in (.25, .5, .75, .92, 1)]; mm = bm.verts.new((0, -.0042, .0170))
[bm.faces.new((mm, G[0][k], G[0][(k + 1) % 24])) for k in range(24)]; [bm.faces.new((a[k], b[k], b[(k + 1) % 24], a[(k + 1) % 24])) for a, b in zip(G, G[1:]) for k in range(24)]
bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.0009); fertig(bm, 'bl_laffe', 'stahl', B, 50)
K = leer('karaffe')      # Wasserkaraffe mit senkrechtem Schliff und Glasstopfen
def kfl(w, z, r): return -.0016 * abs(math.sin(w * 8)) * smooth(z, .008, .014) * (1 - smooth(z, .118, .136)) if r > .0425 else 0
AK = [(0, .0010), (.036, .0010), ('r', .0430, .0004, .004), (.0455, .020), ('r', .0465, .120, .030), ('r', .0230, .180, .030), ('r', .0195, .215, .02), ('r', .0250, .2500, .0012)]; IK = [('r', .0228, .2500, .0012), ('r', .0170, .215, .02), ('r', .0205, .180, .030), ('r', .0420, .120, .030), (.0415, .020), ('r', .0390, .0105, .006), (0, .0095)]
dreh(teile(fein(AK + IK, 6), .0085), 80, 'karaffe_glas', 'glas', K, muster=kfl, glatt=30); DATEN['innen']['karaffe'] = {'p': [[round(r - .0005, 5), round(z, 5)] for z, r in sorted((z, r) for r, z in fein(IK, 7))], 'voll': .60, 'h': .25}
E_ = leer('eiskuebel')      # gehaemmerter Edelstahl, zwei Griffe, Zange
def hammer(w, z, r): return 0 if r < .068 else -.0011 * max(0, 1 - 2.2 * math.hypot((w / (2 * PI) * 26 + (math.floor(z / .0125) % 2) * .5) % 1 - .5, (z / .0125) % 1 - .5)) * smooth(z, .012, .018) * (1 - smooth(z, .108, .114))
dreh(teile(fein([(0, .0020), (.058, .0020), ('r', .0650, 0, .003), (.0690, .010), ('r', .0760, .122, .0006), ('r', .0785, .1240, .0010), ('r', .0785, .1280, .0014), ('r', .0745, .1280, .0010), (.0675, .010), (0, .008)], 4), .0044), 120, 'ek_kuebel', 'stahl', E_, muster=hammer, glatt=50)
for s in (-1, 1): rohr(spline([(s * .0745, -.022, .104), (s * .088, -.021, .106), (s * .0985, -.014, .100), (s * .1015, 0, .097), (s * .0985, .014, .100), (s * .088, .021, .106), (s * .0745, .022, .104)], 5), .0034, 'ek_griff', 'gold', E_, 12)
for s in (-1, 1): rohr(spline([(s * .004, 0, .150), (s * .011, 0, .115), (s * .013, 0, .080), (s * .0095, 0, .030), (s * .0035, 0, .004)], 7), lambda t: .0022 + .0010 * abs(2 * t - 1), 'zange', 'stahl', leer('eiszange') if s < 0 else bpy.data.objects['eiszange'], 10, flach=2.2, up=(1, 0, 0))
rohr([(-.004 * math.cos(a), 0, .150 + .004 * math.sin(a)) for a in [k / 10 * PI for k in range(11)]], .0024, 'zange_bogen', 'stahl', bpy.data.objects['eiszange'], 10, flach=2.0, up=(0, 1, 0))

# ---------- Eis ----------
def wuerfel(name, s, saat):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.10, segments=3, affect='EDGES'); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .4], cuts=5, use_grid_fill=True)
    for v in bm.verts:
        c = v.co; d = sum(1 for q in c if abs(q) > .49); n = noise.noise(c * 2.1 + Vector((saat, 0, 0))); m = max(abs(c.x), abs(c.y), abs(c.z)); delle = sum((.25 - q * q) * 4 for q in c if abs(q) < .49) / 2 if d == 1 else 0; v.co = c * s * (1 - .075 * delle + .05 * n); v.co.z += s / 2
    return fertig(bm, name, 'eis', None, 45)
[wuerfel(f'eis{i + 1}', .0235 + i * .0012, i * 7.3) for i in range(3)]
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=.0275); [setattr(v, 'co', v.co * (1 + .012 * noise.noise(v.co * 60)) + Vector((0, 0, .0275))) for v in bm.verts]; fertig(bm, 'eiskugel', 'eis', None, 0)

# ---------- Deko: Eckfarben statt Bilder ----------
def scheibe(name, schale, haut, fleisch, r=.0225, d=.0042, spalt=True):      # Zitrusscheibe mit zehn Kammern, eingeschnitten zum Aufstecken
    n = 120; P = [(0, 0), (.12, 0), (.45, 0), (.78, 0), (.80, 0), (.89, 0), (.905, 0), (1, .0002), (1.0, d - .0002)]; a0 = -PI / 2 + (.05 if spalt else 0); R = [q * r for q in (.03, .10, .25, .40, .55, .70, .785, .81, .89, .905, .985)]
    bm = bmesh.new(); S_ = []
    for s in (1, -1):
        A = []
        for q in R:
            row = []
            for i in range(n + 1):
                w = a0 + (2 * PI - (.10 if spalt else 0)) * i / n; k = (w - a0) / (2 * PI) * 10; steg = min(abs((k % 1)), abs(1 - (k % 1))); innen = .11 * r < q < .80 * r; h = d / 2 + (.00055 * smooth(steg, .03, .16) if innen else (.0002 if q > .9 * r else 0)); row.append(bm.verts.new((q * math.cos(w), q * math.sin(w), s * h)))
            A.append(row)
        S_.append(A)
        for a, b in zip(A, A[1:]): [bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]) if s > 0 else (a[i], b[i], b[i + 1], a[i + 1])) for i in range(n)]
    o1, u1 = S_[0][-1], S_[1][-1]; aus = [bm.verts.new((r * math.cos(a0 + (2 * PI - (.10 if spalt else 0)) * i / n), r * math.sin(a0 + (2 * PI - (.10 if spalt else 0)) * i / n), 0)) for i in range(n + 1)]
    for i in range(n): bm.faces.new((o1[i], o1[i + 1], aus[i + 1], aus[i])); bm.faces.new((aus[i], aus[i + 1], u1[i + 1], u1[i]))
    o = fertig(bm, name, 'frucht', None, 60)
    def f(c):
        q = math.hypot(c.x, c.y) / r; k = ((math.atan2(c.y, c.x) - a0) % (2 * PI)) / (2 * PI) * 10; steg = min(k % 1, 1 - k % 1)
        if q > .97: return schale
        if q > .80: return misch(haut, schale, smooth(q, .90, .97))
        if q < .10: return haut
        return misch(haut, misch(fleisch, tuple(min(1, x * 1.18) for x in fleisch), .5 + .5 * noise.noise(Vector((c.x * 900 * math.cos(k), c.y * 900, 0)))), smooth(steg, .02, .085))
    return farbe(o, f)
scheibe('orange', hexf('#e8771a'), hexf('#fbe6bd'), hexf('#f39a28')); scheibe('zitrone', hexf('#efc51f'), hexf('#fbf3cf'), hexf('#f3dc62'), .0205); scheibe('limette', hexf('#3f8a2c'), hexf('#e6efc4'), hexf('#a9cf5a'), .0185); scheibe('gurke', hexf('#2c6a2a'), hexf('#cfe3a4'), hexf('#d9ecb6'), .0175, .0030)
def zeste():      # gedrehter Streifen Orangenschale
    bm = bmesh.new(); A = []; n = 70
    for i in range(n + 1):
        t = i / n; w = t * 2 * PI * 1.6; m = Vector((.0085 * math.cos(w), .0085 * math.sin(w), .001 + t * .040)); q = Vector((math.cos(w) * .35, math.sin(w) * .35, 1)).normalized(); b = .0052 * smooth(t, 0, .1) * (1 - smooth(t, .88, 1)) + .0008; aus = Vector((math.cos(w), math.sin(w), -.35)).normalized() * .0009
        A.append([bm.verts.new(m - q * b + aus), bm.verts.new(m + q * b + aus), bm.verts.new(m + q * b - aus), bm.verts.new(m - q * b - aus)])
    for a, b in zip(A, A[1:]): [bm.faces.new((a[k], a[(k + 1) % 4], b[(k + 1) % 4], b[k])) for k in range(4)]
    bm.faces.new(A[0]); bm.faces.new(A[-1]); innen = set(); o = fertig(bm, 'zeste', 'frucht', None, 30); aus = [i % 4 < 2 for i in range(len(o.data.vertices))]; a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(o.data.vertices): a.data[i].color = (.80, .20, .015, 1) if aus[i] else (.95, .72, .38, 1)
zeste()
def blatt(L, B_, grund, biege, rand=.0):      # Blatt mit Mittelrippe und Seitenadern
    bm = bmesh.new(); n, m = 16, 8; V = []
    for i in range(n + 1):
        t = i / n; b = B_ * math.sin(PI * min(1, t * .97 + .03) ** .72) * (1 - .12 * math.sin(t * 60) * rand); V.append([bm.verts.new((s / m * b, t * L, -biege * t * t * L + abs(s / m) * b * .45 + .0006 * math.sin((t * 11 - abs(s / m) * 2.2) * 2 * PI) * (1 - abs(s) / m * .3))) for s in range(-m, m + 1)])
    for a, b in zip(V, V[1:]): [bm.faces.new((a[k], a[k + 1], b[k + 1], b[k])) for k in range(2 * m)]
    return bm, (n, m)
def zweig(name, teile_, farb1, farb2, L, B_, rand):
    alle = bmesh.new(); 
    for (hoch, w, neig, k) in teile_:
        bm, _ = blatt(L * k, B_ * k, None, .5, rand); bm.transform(Matrix.Translation((0, 0, hoch)) @ Matrix.Rotation(w, 4, 'Z') @ Matrix.Rotation(neig, 4, 'X')); me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); alle.from_mesh(me); bpy.data.meshes.remove(me)
    o = fertig(alle, name, 'blatt', None, 60, zu=False); farbe(o, lambda c: misch(farb1, farb2, .5 + .5 * noise.noise(c * 190))); return o
Z_ = zweig('minze', [(0, 0, .25, .9), (0, PI, .3, .95), (.006, PI / 2, .55, .8), (.006, -PI / 2, .5, .85), (.012, .7, .95, .62), (.012, .7 + PI, .95, .62), (.016, 2.2, 1.2, .42), (.016, 2.2 + PI, 1.2, .42)], hexf('#2f7a33'), hexf('#5fae49'), .030, .0095, 1); rohr([(0, 0, -.045), (.001, 0, -.02), (0, 0, .017)], .0011, 'minze_stiel', 'blatt', Z_, 8); farbe(bpy.data.objects['minze_stiel'], lambda c: hexf('#4c7f35'))
zweig('basilikum', [(0, .3, .35, 1), (0, .3 + PI, .4, .9), (.005, 1.9, .8, .7)], hexf('#1f6a2b'), hexf('#4b9a3a'), .026, .011, 0)
def kirsche():
    o = dreh([(0, .0012), (.002, .0004), (.006, .0012), (.0092, .0052), (.0098, .0096), (.0085, .0142), (.0050, .0168), (.0018, .0162), (0, .0150)], 28, 'kirsche', 'frucht', None, glatt=0); farbe(o, lambda c: misch(hexf('#5e0b18'), hexf('#a01a2c'), smooth(c.z, .002, .015))); s = rohr(spline([(0, 0, .0152), (.002, 0, .026), (.007, .002, .038), (.016, .004, .049)], 6), lambda t: .0007 + .0006 * t ** 6, 'kirsche_stiel', 'blatt', o, 7); farbe(s, lambda c: misch(hexf('#5d6b28'), hexf('#7a4a22'), smooth(c.z, .03, .05)))
kirsche()
def beere():
    alle = bmesh.new(); R_ = .0072
    for i in range(34):
        z = 1 - (i + .5) / 34 * 1.72; r = math.sqrt(max(0, 1 - z * z)); a = i * 2.39996; bmesh.ops.create_uvsphere(alle, u_segments=9, v_segments=6, radius=.00225, matrix=Matrix.Translation((r * math.cos(a) * R_ * .92, r * math.sin(a) * R_ * .92, z * R_ * 1.12 + R_ * .95)))
    bmesh.ops.create_uvsphere(alle, u_segments=12, v_segments=8, radius=R_ * .86, matrix=Matrix.Translation((0, 0, R_ * .95))); farbe(fertig(alle, 'himbeere', 'frucht', None, 0), lambda c: misch(hexf('#7e0f2a'), hexf('#c42848'), .5 + .5 * noise.noise(c * 300)))
beere()
rohr([(0, 0, 0), (0, 0, .175)], .0030, 'halm', 'stahl', None, 14); rohr([(0, 0, 0), (0, 0, .085)], .0009, 'spiess', 'gold', None, 8); dreh([(0, .085), (.0022, .0860), (.0034, .0885), (.0022, .0910), (0, .0920)], 16, 'spiess_kopf', 'gold', bpy.data.objects['spiess'])

# ---------- Flaschen ----------
def flasche(name, P, form, werk, innen, voll, feld, z0, z1, breite, deckel, saft):
    """P: Aussenprofil bis zur Muendung. feld: Etikett (Spalte, Zeile). breite: Bogen des Etiketts in rad. deckel(eltern, hoehe)"""
    e = leer('flasche_' + name); Q = fein(P, 6); h = P[-1][-1] if P[-1][0] != 'r' else P[-1][2]; h = max(z for _, z in Q); hals = Q[-1][0]
    rund = lambda z: smooth(z, *innen)      # Querschnitt geht zum Hals hin in den Kreis ueber
    def misch_form(z):
        def f(w): a, b, t = form(w), kreis(w), rund(z); return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        return f
    def koerper(Pr, nam, wst, seg=72, ab=0.0):
        bm = bmesh.new(); ring = []
        for r, z in Pr: f = misch_form(z); ring.append([bm.verts.new((0, 0, z))] if r < 1e-6 else [bm.verts.new((f(k / seg * 2 * PI)[0] * (r - ab), f(k / seg * 2 * PI)[1] * (r - ab), z)) for k in range(seg)])
        for a, b in zip(ring, ring[1:]):
            for k in range(seg):
                l = (k + 1) % seg
                if len(a) == 1: bm.faces.new((a[0], b[l], b[k]))
                elif len(b) == 1: bm.faces.new((a[k], a[l], b[0]))
                else: bm.faces.new((a[k], a[l], b[l], b[k]))
        return fertig(bm, nam, wst, e, 40)
    koerper(Q + [(hals - .003, h), (hals - .003, h - .012)], name + '_glas', werk); zs = voll * h; I = [(r - .0028, max(z, .005)) for r, z in Q if z < zs]; rs = I[-1][0]; koerper([(0, .005)] + [p for p in I if p[0] > 0] + [(rs, zs), (0, zs)], name + '_saft', saft, 48)
    # Etikett folgt der Flaschenform
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); nx, nz = 24, 8; zz = [z0 + (z1 - z0) * j / nz for j in range(nz + 1)]
    def rad(z):
        for (r1, a), (r2, b) in zip(Q, Q[1:]):
            if a <= z <= b and b > a: return r1 + (r2 - r1) * (z - a) / (b - a)
        return Q[-1][0]
    def bogen(z):      # gleich lange Schritte auf dem Querschnitt, damit die Schrift auf eckigen Flaschen nicht verzerrt
        fz, rz = misch_form(z), rad(z) + .0005; A = [Vector([q * rz for q in fz(-PI / 2 + breite * (i / 400 - .5))]) for i in range(401)]; L = [0]; [L.append(L[-1] + (b - a).length) for a, b in zip(A, A[1:])]; out = []; k = 0
        for i in range(nx + 1):
            t = L[-1] * i / nx
            while k < 399 and L[k + 1] < t: k += 1
            out.append(A[k].lerp(A[k + 1], (t - L[k]) / max(1e-9, L[k + 1] - L[k])))
        return out
    G = [[bm.verts.new((*q, z)) for q in bogen(z)] for z in zz]
    for j in range(nz):
        for i in range(nx):
            fc = bm.faces.new((G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]))
            for lo, (a, b) in zip(fc.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))): lo[uv].uv = ((feld[0] + .01 + a / nx * .98) / 4, 1 - (feld[1] + 1 - .01 - b / nz * .98) / 2)
    fertig(bm, name + '_etikett', 'etikett', e, 0, zu=False); deckel(e, h, hals)
def korken(m1, m2, r=.0165, hh=.024):
    def f(e, h, hals): dreh([(0, h - .010), (hals - .0032, h - .010), (hals - .0032, h + .001), (0, h + .001)], 28, 'korken', 'kork', e); dreh(fein([(0, h + .0005), ('r', r, h + .0005, .001), ('r', r, h + hh, .002), (0, h + hh)], 4), 36, 'knauf', m1, e); dreh([(r + .0004, h + .003), (r + .0010, h + .004), (r + .0010, h + .007), (r + .0004, h + .008)], 36, 'knaufring', m2, e)
    return f
def kappe(m, l=.035):
    def f(e, h, hals): dreh(fein([(hals + .0004, h - l), ('r', hals + .0014, h - l, .0004), ('r', hals + .0018, h + .0015, .0012), (0, h + .0015)], 3), 40, 'kappe', m, e, muster=lambda w, z, r: -.0004 * abs(math.sin(w * 20)) if h - l * .45 < z < h - .002 and r > hals else 0)
    return f
def glasstopfen(e, h, hals): dreh(fein([(0, h - .012), (hals - .0034, h - .012), (hals - .003, h), ('r', hals + .002, h + .001, .0008), ('r', hals + .002, h + .004, .001), (.006, h + .007), ('r', .0180, h + .017, .006), ('r', .0180, h + .032, .008), ('r', .008, h + .043, .006), (0, h + .044)], 5), 16, 'stopfen', 'glas', e, glatt=8); dreh([(hals + .0008, h - .010), (hals + .0024, h - .009), (hals + .0024, h - .003), (hals + .0008, h - .002)], 36, 'halsring', 'gold', e)
def buegel(e, h, hals):
    dreh(fein([(0, h - .004), (hals - .0034, h - .004), ('r', hals + .001, h + .0005, .001), ('r', hals + .001, h + .008, .003), (0, h + .012)], 4), 28, 'porzellan', 'porzellan', e); dreh([(hals - .002, h - .001), (hals + .0016, h - .0008), (hals + .0016, h + .0012), (hals - .002, h + .001)], 28, 'dichtung', 'gummi', e)
    for s in (-1, 1): rohr(spline([(s * (hals + .001), 0, h - .018), (s * (hals + .0045), -.004, h - .010), (s * (hals + .003), 0, h + .004), (s * .006, 0, h + .008)], 6), .0010, 'draht', 'stahl', e, 7)
    dreh([(hals + .0003, h - .021), (hals + .0016, h - .020), (hals + .0016, h - .016), (hals + .0003, h - .015)], 28, 'drahtring', 'stahl', e)
def pipette(e, h, hals): dreh(fein([(hals + .0002, h - .012), ('r', hals + .0022, h - .012, .0004), ('r', hals + .0022, h + .003, .001), (.0060, h + .003), ('r', .0072, h + .008, .002), ('r', .0072, h + .022, .005), (0, h + .030)], 4), 28, 'pipettenkopf', 'gummi', e)
def ausgiesser(e, h, hals): dreh([(hals - .0032, h - .010), (hals - .0030, h), (hals + .0006, h + .0005), (hals + .0006, h + .004), (.0062, h + .010), (.0045, h + .014)], 28, 'ausgiesser_fuss', 'stahl', e); rohr(spline([(0, 0, h + .010), (0, 0, h + .028), (0, -.006, h + .046), (0, -.018, h + .062)], 6), lambda t: .0046 - .0008 * t, 'ausgiesser', 'stahl', e, 14, up=(1, 0, 0))
Q4 = eckig(4.6)
flasche('schichtende', [(0, .003), (.030, .0015), ('r', .0385, 0, .004), ('r', .0400, .150, .004), ('r', .0390, .176, .020), ('r', .0150, .196, .014), ('r', .0145, .236, .001), ('r', .0165, .238, .0008), ('r', .0165, .248, .0008)], Q4, 'glas', (.176, .196), .60, (1, 0), .030, .118, 1.36, korken('holz', 'gold', .0175), 'saft_bernstein')
flasche('kernschmelze', [(0, .006), (.026, .003), ('r', .0400, 0, .006), ('r', .0530, .040, .030), ('r', .0500, .098, .030), ('r', .0190, .128, .020), ('r', .0145, .150, .012), ('r', .0150, .200, .0010), ('r', .0170, .2015, .0008), ('r', .0170, .2085, .0008)], kreis, 'glas', (.0, .001), .42, (0, 0), .030, .086, 1.05, glasstopfen, 'saft_glut')
flasche('kaltstart', [(0, .004), (.026, .002), ('r', .0325, 0, .003), ('r', .0335, .195, .003), ('r', .0325, .215, .022), ('r', .0140, .238, .014), ('r', .0135, .284, .001), ('r', .0150, .285, .0006), ('r', .0150, .292, .0006)], kreis, 'glas_matt', (.0, .001), .62, (2, 0), .060, .140, 2.3, kappe('stahl', .042), 'saft_klar')
flasche('grubenmalz', [(0, .004), (.026, .002), ('r', .0320, 0, .003), ('r', .0330, .115, .010), ('r', .0310, .140, .020), ('r', .0150, .175, .025), ('r', .0132, .212, .0008), ('r', .0150, .213, .0006), ('r', .0150, .222, .0008)], kreis, 'glas_braun', (.0, .001), .70, (3, 0), .030, .096, 2.0, buegel, 'saft_malz')
flasche('zapfenstreich', [(0, .004), (.032, .002), ('r', .0420, 0, .004), ('r', .0440, .120, .010), ('r', .0400, .158, .026), ('r', .0140, .184, .014), ('r', .0135, .218, .001), ('r', .0152, .219, .0006), ('r', .0152, .228, .0008)], eckig(3.2, 1.0, .66), 'glas_gruen', (.158, .186), .58, (0, 1), .028, .112, 1.75, korken('lack', 'gold', .0165, .020), 'saft_malz')
flasche('goldregen', [(0, .004), (.032, .002), ('r', .0390, 0, .004), ('r', .0410, .090, .012), ('r', .0330, .122, .022), ('r', .0165, .142, .014), ('r', .0160, .170, .001), ('r', .0180, .171, .0006), ('r', .0180, .180, .0008)], kreis, 'glas', (.0, .001), .56, (1, 1), .022, .088, 1.9, ausgiesser, 'saft_honig')
flasche('bordbitter', [(0, .003), (.018, .0015), ('r', .0215, 0, .002), ('r', .0220, .072, .004), ('r', .0190, .086, .010), ('r', .0098, .098, .006), ('r', .0095, .118, .0006)], kreis, 'glas_braun', (.0, .001), .55, (2, 1), .010, .070, 2.6, pipette, 'saft_malz')

# ---------- Barplatz: Matte, Brett mit Fruechten, Untersetzer ----------
MA = leer('barmatte'); kasten(.46, .15, .006, .0025, 'matte', 'gummi', MA); kasten(.440, .130, .0012, .0004, 'mattengrund', 'gummi', MA, 1, (0, 0, .0056))
bm = bmesh.new()
for i in range(44):
    for j in range(12): bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=.0032, radius2=.0024, depth=.0030, matrix=Matrix.Translation((-.215 + i * .01, -.055 + j * .01, .0083)))
fertig(bm, 'mattennoppen', 'gummi', MA, 40)
U_ = leer('untersetzer'); dreh(fein([(0, .0002), ('r', .0455, .0002, .0008), ('r', .0455, .0036, .0010), ('r', .0430, .0036, .0006), ('r', .0425, .0028, .0004), (0, .0028)], 3), 64, 'us_leder', 'leder', U_); dreh([(.0432, .0034), (.0436, .0042), (.0446, .0042), (.0450, .0034)], 64, 'us_ring', 'gold', U_)
BR = leer('schneidbrett'); kasten(.21, .13, .016, .004, 'brett', 'holz', BR, 3)
def halb(name, x, y, r, sch, haut, fl, w):      # halbe Frucht, Schnittflaeche nach oben
    o = dreh([(0, 0), (r * .35, r * .05), (r * .7, r * .24), (r * .94, r * .58), (r, r * .92), (r * .985, r * .955)], 40, name, 'frucht', BR, glatt=0, ort=(x, y, .016), rot=(0, 0, w)); farbe(o, lambda c: sch if not noise.noise(c * 900) > .45 else tuple(q * .92 for q in sch))
    s = scheibe(name + '_schnitt', sch, haut, fl, r * .985, .001, False); s.parent = BR; s.location = (x, y, .016 + r * .95); s.rotation_euler = (0, 0, w)
halb('orangenhaelfte', -.055, .012, .034, hexf('#e8771a'), hexf('#fbe6bd'), hexf('#f39a28'), .4); halb('zitronenhaelfte', .022, .028, .027, hexf('#efc51f'), hexf('#fbf3cf'), hexf('#f3dc62'), 1.2)
def messer():
    bm = bmesh.new(); L_ = [(0, 0, .0016), (.082, 0, .0014), (.104, .010, .0006), (.092, .0165, .0002), (.0, .0185, .0002)]; o_ = [bm.verts.new((x, y, t / 2)) for x, y, t in L_]; u_ = [bm.verts.new((x, y, -t / 2)) for x, y, t in L_]; bm.faces.new(o_); bm.faces.new(u_[::-1]); [bm.faces.new((o_[i], u_[i], u_[(i + 1) % 5], o_[(i + 1) % 5])) for i in range(5)]
    e = leer('messer'); e.parent = BR; e.location = (.0, -.045, .0172); e.rotation_euler = (0, 0, .12); fertig(bm, 'klinge', 'stahl', e, 20); kasten(.080, .017, .013, .004, 'messergriff', 'lack', e, 3, (-.041, .009, -.0065)); [dreh([(0, .0066), (.0022, .0066), (.0022, .0070), (0, .0071)], 12, 'niete', 'gold', e, ort=(-.02 - q * .021, .009, 0)) for q in range(3)]
messer()
# Kerben fuer die Teile, die das Spiel einzeln braucht: nichts verschmelzen. Export.
os.makedirs(os.path.join(SRC, 'glb', 'deco'), exist_ok=True)
for o in bpy.data.objects:
    if o.type == 'MESH' and any(p.loop_total > 4 for p in o.data.polygons): bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(o.data); bm.free()
bpy.ops.export_scene.gltf(filepath=os.path.join(SRC, 'glb', 'deco', 'Kasinodinge.glb'), export_format='GLB', export_yup=True, export_apply=True, export_tangents=False, export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_materials='EXPORT')
json.dump(DATEN, open(os.path.join(SRC, 'data', 'kasinodinge.json'), 'w'), separators=(',', ':'))
dg = {o.name: sum(p.loop_total - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'}; print('DREIECKE', sum(dg.values()), sorted(dg.items(), key=lambda x: -x[1])[:16]); print('TEILE', [o.name for o in bpy.data.objects if not o.parent])
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HIER, 'Kasinodinge.blend'))
