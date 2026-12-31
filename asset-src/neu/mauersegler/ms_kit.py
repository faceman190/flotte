# Mauersegler (30.12.2026): eigener Abfangjäger aus blankem Metall. Wunsch des Nutzers: „bau für mich so einen Flieger im Spiel, top Qualität“
# mit einem Bild als Vorlage für den Look (poliertes Metall, große runde Triebwerke an den Flügelenden, Nadelhecks), danach „technik zu“:
# alle Triebwerke und der Rumpf sind geschlossen verkleidet.
# Eigener Entwurf, nicht das Vorbild: Sichelflügel mit Möwenknick (daher der Name), Schnabelnase, Schwalbenschwanz, Ringspaltdüsen um den
# Nadelkegel, Kopfhutze mit Glaskuppel, eigene Maße und eigene Beschriftung.
#
# Achsen wie Milan: +X nach vorn, +Y Backbord, +Z oben, Boden z = 0. Maße in Metern.
# Poliertes Metall zeigt jeden Knick. Deshalb sind alle großen Flächen Formeln ohne Krümmungssprünge:
#   Rumpf (Superellipsen), Flügel (Profile), Hohlkehlen (Hermite-Streifen, tangential an Rumpf, Flügel und Gondel), Gondeln (Drehkörper).
# Werkzeuge kommen aus ../milan/mil_kit.py (und darüber Elster, Würger, Bastion).
import bpy, bmesh, math, random, os, json
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
NUR_HELFER_MILAN = True
_mk = os.path.join(os.path.dirname(bpy.data.filepath), '..', 'milan', 'mil_kit.py')
exec(compile(open(_mk, encoding='utf-8').read(), 'mil_kit.py', 'exec'))
# Cockpit für den Blick von außen: das des Milan (mil_cockpit.py), verschoben. Muss vor den eigenen Maßen gebaut werden, weil es die des Milan liest.
CDX, CDZ = -3.95, -0.20
def cp_kanzel_innen(): pass
with Part('Cockpit', T(CDX, 0, CDZ), C_ROOM): cockpit()
bpy.context.view_layer.update()
AUGE = Vector((AUGE.x + CDX, 0.0, AUGE.z + CDZ))
HIER = os.path.dirname(bpy.data.filepath); ANCH = {}; GELENKE.clear(); GRUPPEN.clear(); PIVOTS.clear()

def glatt5(t): t = max(0.0, min(1.0, t)); return t * t * t * (t * (6 * t - 15) + 10)
def nadel(e, q=1.5): e = max(0.0, min(1.0, e)); return (1 - e) ** q * (1 + q * e)      # läuft weich an und spitz wie eine Nadel aus
def weich(xs, ys, sig, n=600):      # Tabelle → glatte Kurve ohne Krümmungssprünge (pchip, dann mit Gauß geglättet; an den Enden gespiegelt)
    f = pchip(xs, ys); a, b = xs[0], xs[-1]; h = (b - a) / n; P = [f(a + i * h) for i in range(n + 1)]; K = max(1, int(3 * sig / h))
    w = [math.exp(-0.5 * (k * h / sig) ** 2) for k in range(-K, K + 1)]; sw = sum(w)
    def g(i):
        if i < 0: return 2 * P[0] - P[min(n, -i)]
        if i > n: return 2 * P[n] - P[max(0, 2 * n - i)]
        return P[i]
    Q = [sum(w[k + K] * g(i + k) for k in range(-K, K + 1)) / sw for i in range(n + 1)]
    def out(x):
        t = (min(max(x, a), b) - a) / h; i = min(int(t), n - 1); u = t - i
        p0, p1, p2, p3 = Q[max(i - 1, 0)], Q[i], Q[i + 1], Q[min(i + 2, n)]
        return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)
    return out

# =====================================================================================
# 1. Rumpf: ein Hauptspant bei X0, davor eine Ogive, dahinter die Nadel
# =====================================================================================
X0, XT, XE = 1.0, 5.75, -9.7
W0, H0 = 1.0, 1.5
def params(x):
    if x >= X0: e = min(1.0, (x - X0) / (XT - X0)); g = max(0.0, 1 - e * e); fw, fh = g ** 0.66, g ** 0.60; n = 2.3 - 0.3 * glatt5(e)
    else: e = ((X0 - x) / (X0 - XE)) ** 1.3; fw = 0.03 + 0.97 * nadel(e, 1.75); fh = 0.04 + 0.96 * nadel(e, 1.75); n = 2.3 - 0.3 * glatt5(e)
    zc = 2.13 - 0.24 * glatt5((x - 0.6) / 5.6) + 0.30 * glatt5((-1.5 - x) / 8.5)
    return W0 * fw, zc + 0.52 * H0 * fh, zc - 0.48 * H0 * fh, n
SPL = -3.4      # hier ist die Abwicklung des Rumpfs geteilt
def x_samples():
    xs = [XE + 0.02]; x = -9.4
    while x < -3.4: xs.append(x); x += 0.2 if x < -5 else 0.12
    while x < 3.0: xs.append(x); x += 0.1
    K = 34
    for k in range(K): xs.append(3.0 + (XT - 0.0004 - 3.0) * math.sin(k / (K - 1) * PI / 2))
    return sorted(set([round(v, 5) for v in xs] + [SPL]))
NR = 96
def grid_mesh(P, UV, mat, closed_v=False, flip=False, bm=None, uvl=None, mi=0):      # Gitter P[i][j] mit Abwicklung UV[i][j] (Meter)
    neu = bm is None
    if neu: bm = bmesh.new(); uvl = bm.loops.layers.uv.new('Atlas')
    V = [[bm.verts.new(p) for p in r] for r in P]; F = []
    for i in range(len(P) - 1):
        for j in range(len(P[0]) - 1):
            idx = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if flip: idx.reverse()
            vs = [V[a][b] for a, b in idx]
            if len({tuple(round(c, 6) for c in v.co) for v in vs}) < 3: continue
            f = bm.faces.new(vs); f.smooth = True; f.material_index = mi; F.append(f)
            for lp, (a, b) in zip(f.loops, idx): lp[uvl].uv = UV[a][b]
    return bm, uvl, V, F

# Abwicklungsblatt: 4096 × 4096 Bildpunkte, AT Meter breit. Jede Insel: Verschiebung (ox, oy) und Drehung; eine Hälfte, die andere ist gespiegelt.
AT = 11.6
INSELN = {      # Name: (Mitte x, Mitte y im Blatt, Drehung in Grad, u-Mitte, v-Mitte)
}
def atlas(name, u, v):
    cx, cy, rot, um, vm = INSELN[name]; a = math.radians(rot); du, dv = u - um, v - vm
    return ((cx + du * math.cos(a) - dv * math.sin(a)) / AT, (cy + du * math.sin(a) + dv * math.cos(a)) / AT)
UMRISS = {}
def merke(name, UVm):      # Umriss der Insel in ihren eigenen Metern (für die Zeichnung der Platten)
    r = [UVm[0][j] for j in range(len(UVm[0]))] + [row[-1] for row in UVm[1:]] + [p for p in reversed(UVm[-1][:-1])] + [row[0] for row in reversed(UVm[1:-1])]
    UMRISS.setdefault(name, []).append([[round(a, 3), round(b, 3)] for a, b in r])

INSELN.update({'rumpf_v': (4.9, 1.45, 0, 1.25, 1.33), 'rumpf_h': (3.3, 4.05, 0, -6.5, 1.05), 'fl_oben': (3.9, 7.0, 0, 0.1, 2.75), 'fl_unten': (7.7, 6.35, 180, 0.1, 2.75),
               'gondel': (2.75, 9.1, 0, 0.9, 2.4), 'dorn': (8.0, 10.2, 0, -3.5, 1.5), 'hutze': (8.4, 3.55, 0, -4.4, 0.6)})
_ij = os.path.join(os.path.dirname(bpy.data.filepath), 'ms-inseln.json')      # gepackte Lage (ms_packen.mjs)
if os.path.exists(_ij): _q = json.load(open(_ij)); AT = _q['AT']; INSELN.update({k: tuple(v) for k, v in _q['inseln'].items()})
KEHLE = {}      # Schleife der Hohlkehle auf dem Rumpf (x-Mitte, x-Halbachse, Höhe oben, Höhe unten) für das Ausschneiden
def rumpf_bm():
    XS = x_samples(); bm = None; uvl = None
    for s in (1, -1):
        for nm, xs in (('rumpf_h', [x for x in XS if x <= SPL]), ('rumpf_v', [x for x in XS if x >= SPL])):
            P, U = [], []; J = NR // 2
            for x in xs:
                r = [hull_point(x, s * PI * j / J) for j in range(J + 1)]; arc = [0.0]
                for a, b in zip(r, r[1:]): arc.append(arc[-1] + (b - a).length)
                P.append(r); U.append([(x, a) for a in arc])
            if s > 0: merke(nm, U)
            bm, uvl, V, F = grid_mesh(P, [[atlas(nm, *q) for q in r] for r in U], None, flip=s > 0, bm=bm, uvl=uvl)
    tip = [v for v in bm.verts if v.co.x > XT - 0.001]
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0005)
    return bm

# =====================================================================================
# 2. Flügel: Sichel mit Möwenknick, Profile entlang y; Hohlkehlen zum Rumpf und zur Gondel
# =====================================================================================
YB, YT = 1.62, 3.78                       # Beginn der inneren und der äußeren Hohlkehle
GY, GZ = 5.12, 1.93                       # Achse der Gondel
le = weich([0.8, 1.6, 2.4, 3.2, 4.0, 4.8], [3.75, 3.2, 2.9, 2.62, 2.30, 1.95], 0.45)
te = weich([0.8, 1.6, 2.4, 3.2, 4.0, 4.8], [-3.9, -2.72, -1.62, -0.72, -0.08, 0.35], 0.45)
wzm = weich([0.8, 1.6, 2.4, 3.2, 4.0, 4.8], [2.10, 2.25, 2.28, 2.19, 2.05, 1.93], 0.45)
wth = weich([0.8, 1.6, 2.4, 3.2, 4.0, 4.8], [0.56, 0.44, 0.34, 0.275, 0.24, 0.23], 0.45)      # größte Dicke in Metern
NC = 56
THW = [PI * i / NC for i in range(NC + 1)]      # 0 = Vorderkante … π = Hinterkante
def prof(c, t):      # Halbdicke bei Profiltiefe c, t = Dicke in Metern (Hinterkante 6 mm dick)
    return max(0.0, 5 * t * (0.2969 * math.sqrt(max(c, 0.0)) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4)) + 0.003 * min(1.0, c * 8)
def fl(y, th, top):      # Punkt auf dem Flügel (Backbord)
    c = 0.5 - 0.5 * math.cos(th); a, b = le(y), te(y); h = prof(c, wth(y)) * (1.0 if top else 0.82)
    return Vector((a - c * (a - b), y, wzm(y) + (h if top else -h)))
def gon_r(x): return _GR(x)
def gondel_punkt(x, a): r = _GR(x); return Vector((x, GY - r * math.cos(a), GZ + r * math.sin(a)))      # a = 0 zeigt zum Rumpf
_GG = weich([-0.95, -0.45, 0.25, 1.0, 1.8, 2.6, 3.65], [0.66, 0.735, 0.815, 0.862, 0.872, 0.86, 0.84], 0.28)
GXS, GXV, GRM = 2.0, 3.55, 0.672      # Beginn der Lippenrundung, Vorderkante, Radius der Vorderkante
def _GR(x):
    if x <= GXS: return _GG(x)
    e = min(1.0, (x - GXS) / (GXV - GXS)); return GRM + (_GG(x) - GRM) * math.sqrt(max(0.0, 1 - e ** 2.6))
def schleife_rumpf(th, top):      # Fußpunkt der Hohlkehle auf dem Rumpf und Richtung ins Innere der Schleife (auf der Fläche)
    xm, xa = 0.18, 4.55; x = xm + xa * math.cos(th); s = math.sin(th) ** 0.8
    def P(x_, k):      # k: Höhe über der Flügelebene
        zt = 2.17 + 0.04 * glatt5((x_ + 4) / 4) + k
        W, za, zb, n = params(x_); t = t_for_z(x_, zt, 1); return hull_point(x_, t)
    k = (0.43 if top else -0.40) * s; p = P(x, k)
    def in_(f): return P(xm + xa * math.cos(th) * f, k * f)      # zur Mitte der Schleife hin
    return p, (in_(0.985) - p).normalized()
def schleife_gondel(th, top):
    xm, xa = 1.14, 1.60; x = xm + xa * math.cos(th); s = math.sin(th) ** 0.85; k = (0.36 if top else -0.33) * s
    def P(x_, k_): return gondel_punkt(x_, 0.06 + k_)
    p = P(x, k); q = P(xm + xa * math.cos(th) * 0.985, k * 0.985); return p, (q - p).normalized()
def hermite(p0, t0, p1, t1, u):
    u2, u3 = u * u, u * u * u; return p0 * (2 * u3 - 3 * u2 + 1) + t0 * (u3 - 2 * u2 + u) + p1 * (-2 * u3 + 3 * u2) + t1 * (u3 - u2)
def fluegel_streifen(top):      # Reihen vom Rumpf nach außen: Hohlkehle, Flügel, Hohlkehle zur Gondel; dazu die Abwicklung in Metern
    N1, N2, N3 = 18, 26, 14; Rn = []
    for i in range(N1):
        u = i / N1; row = []
        for th in THW:
            p0, d0 = schleife_rumpf(th, top); p1 = fl(YB, th, top); d1 = (fl(YB + 0.02, th, top) - fl(YB - 0.02, th, top)) / 0.04; L = (p1 - p0).length
            row.append(hermite(p0, d0 * L * 1.15, p1, d1.normalized() * L * 1.05, u))
        Rn.append(row)
    for i in range(N2 + 1): y = YB + (YT - YB) * i / N2; Rn.append([fl(y, th, top) for th in THW])
    for i in range(1, N3 + 1):
        u = i / N3; row = []
        for th in THW:
            p1, d1 = schleife_gondel(th, top); p0 = fl(YT, th, top); d0 = (fl(YT + 0.02, th, top) - fl(YT - 0.02, th, top)) / 0.04; L = (p1 - p0).length
            row.append(hermite(p0, d0.normalized() * L * 1.05, p1, -d1 * L * 1.15, u))
        Rn.append(row)
    # Abwicklung: u = x, v = Bogenlänge quer, gemessen ab der Flügelmitte (dort v = y)
    im = N1 + N2 // 2; U = [[None] * len(THW) for _ in Rn]
    for j in range(len(THW)):
        v = Rn[im][j].y; U[im][j] = (Rn[im][j].x, v)
        for i in range(im + 1, len(Rn)): v += (Rn[i][j] - Rn[i - 1][j]).length; U[i][j] = (Rn[i][j].x, v)
        v = Rn[im][j].y
        for i in range(im - 1, -1, -1): v -= (Rn[i][j] - Rn[i + 1][j]).length; U[i][j] = (Rn[i][j].x, v)
    # Bogenlänge schwankt über die Tiefe: auf die Mitte des Profils mitteln, damit die Zeichnung gerade bleibt
    for i in range(len(Rn)):
        m = sum(U[i][j][1] for j in range(8, NC - 7)) / (NC - 15); U[i] = [(a, m * 0.75 + b * 0.25) for a, b in U[i]]
    return Rn, U
def fluegel_bm(s):
    bm = uvl = None
    for top, nm in ((True, 'fl_oben'), (False, 'fl_unten')):
        R, U = fluegel_streifen(top)
        if s > 0: merke(nm, U)
        P = [[Vector((p.x, s * p.y, p.z)) for p in r] for r in R]
        bm, uvl, V, F = grid_mesh(P, [[atlas(nm, *q) for q in r] for r in U], None, flip=(s > 0) == top, bm=bm, uvl=uvl)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0004)
    return bm

# =====================================================================================
# 3. Gondel: Drehkörper mit Chromlippe, geschlossener Verkleidung, Ringspaltdüse und Nadelkegel
# =====================================================================================
GX0, GX1, GXL = -0.95, 3.55, 2.86       # Ende der Verkleidung, Vorderkante der Lippe, Fuge Lippe/Verkleidung
DX0, DX1 = -0.6, -5.9                    # Nadelkegel
def dorn_r(x): e = (DX0 - x) / (DX0 - DX1); return 0.012 + 0.54 * nadel(e, 2.1)
def dreh(name, prof_, s, mats, n=72, uvn=None, y=None, z=None, um=1.0, a0=0.0):      # prof_: (x, r) oder (x, r, Material-Index), Normalen nach links der Laufrichtung
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('Atlas'); yy, zz = (GY if y is None else y), (GZ if z is None else z); V = []; arc = 0.0; A = []
    for k, q in enumerate(prof_):
        if k: arc += math.hypot(q[0] - prof_[k - 1][0], q[1] - prof_[k - 1][1])
        A.append(arc); V.append([bm.verts.new((q[0], s * (yy - q[1] * math.cos(a0 + 2 * PI * j / n)), zz + q[1] * math.sin(a0 + 2 * PI * j / n))) for j in range(n)])
    for i in range(len(prof_) - 1):
        for j in range(n):
            j2 = (j + 1) % n; idx = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if s < 0: idx.reverse()
            f = bm.faces.new([V[a][b % n] for a, b in idx]); f.smooth = True; f.material_index = prof_[i][2] if len(prof_[i]) > 2 else 0
            for lp, (a, b) in zip(f.loops, idx): lp[uvl].uv = atlas(uvn, prof_[a][0], b / n * 2 * PI * um) if uvn else (A[a], b / n * 2 * PI * 0.7)
    return mesh_obj(name + (' links' if s > 0 else ' rechts'), bm, mats, True)
def lippe_profil():      # innen vom Kanal her, um die Lippe herum, außen bis zur Fuge (gleiche Kurve wie die Verkleidung)
    P = [(2.4, 0.594), (2.6, 0.601), (2.8, 0.608)]
    for k in range(1, 15): a = PI / 2 * k / 14; e = math.sin(a); P.append((2.8 + (GXV - 2.8) * e, GRM - (GRM - 0.608) * math.sqrt(max(0.0, 1 - e ** 2.5))))
    a0 = math.asin((GXL - GXS) / (GXV - GXS))
    for k in range(1, 27): a = PI / 2 + (a0 - PI / 2) * k / 26; x = GXS + (GXV - GXS) * math.sin(a); P.append((x, _GR(x)))
    return P
def verkleidung_profil():
    P = []; x = GXL - 0.008
    while x > GX0 + 0.03: P.append((x, _GR(x))); x -= 0.11
    P += [(GX0 + 0.02, _GR(GX0 + 0.02)), (GX0, _GR(GX0) - 0.006), (GX0 - 0.004, _GR(GX0) - 0.018), (GX0, _GR(GX0) - 0.03), (GX0 + 0.25, _GR(GX0) - 0.04), (GX0 + 0.5, _GR(GX0) - 0.05)]
    return P
for _g in ('glas2',): next(n for n in M[_g].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['IOR'].default_value = 1.03      # dünne Scheibe, keine Linse
M['blank'] = mk('Blankmetall', (0.74, 0.75, 0.76), 1.0, 0.22, var=0.05, rvar=0.05, grime=False)      # wird in ms_metall.py durch das Texturmaterial ersetzt
M['chrom2'] = mk('Lippe poliert', (0.82, 0.83, 0.84), 1.0, 0.07, var=0.02, rvar=0.02, grime=False)
M['stahl'] = mk('Stahl gebuerstet', (0.42, 0.42, 0.43), 1.0, 0.32, var=0.08, rvar=0.06, grime=False)
M['dunkelstahl'] = mk('Stahl dunkel', (0.10, 0.10, 0.105), 0.95, 0.38, var=0.1, wear=0.4)
M['titan'] = mk('Titan angelaufen', (0.36, 0.30, 0.25), 1.0, 0.30, var=0.1, rvar=0.06, grime=False)
M['gelb'] = hull_mat('Lack Kraehengelb', (0.55, 0.33, 0.035), 0.1, 0.45, 0.9)
HULLM = ['blank']
def gondel(s):
    CUR[0] = C_HULL
    if s > 0: merke('gondel', [[(x, 2 * PI * b / 72 * 0.845) for b in range(73)] for x, r in [q for q in verkleidung_profil() if q[1] > _GR(GX0) - 0.001 or q[0] > 0]]); merke('dorn', [[(DX0 + (DX1 - DX0) * k / 60, 2 * PI * b / 40 * 0.45) for b in range(41)] for k in range(61)])
    dreh('Gondelverkleidung', verkleidung_profil(), s, HULLM, 96, 'gondel', um=0.845)
    dreh('Einlauflippe', lippe_profil(), s, ['chrom2'], 96)
    dreh('Nadelkegel', [(DX0 + (DX1 - DX0) * (k / 60) ** 1.0, dorn_r(DX0 + (DX1 - DX0) * k / 60)) for k in range(61)][::1], s, HULLM, 56, 'dorn', um=0.45)
    CUR[0] = C_PART
    # Kanal, Verdichter: Nabe mit Haube, 24 verwundene Schaufeln, Leitkranz, Ring mit Streben
    dreh('Einlaufkanal', [(1.8, 0.578), (2.1, 0.585), (2.405, 0.594)], s, ['dunkelstahl'], 64)
    dreh('Verdichterhaube', [(2.6, 0.004), (2.59, 0.045), (2.53, 0.10), (2.42, 0.15), (2.28, 0.18), (2.12, 0.195), (1.85, 0.20)], s, ['chrom2'], 40)
    with Part('Verdichter', T(2.02, s * GY, GZ), C_PART):
        cyl('Verdichterscheibe', 0.583, 0.03, -0.2, 0, 0, M['dunkel'], 'X', n=48)
        for k in range(24):
            bm = bmesh.new(); R = []
            for i in range(7):
                r = 0.185 + (0.573 - 0.185) * i / 6; tw = 0.45 + 0.65 * i / 6; ch = 0.075 + 0.05 * i / 6; row = []
                for u, d in ((-1, 0), (-0.4, 0.007), (0.4, 0.006), (1, 0), (0.4, -0.004), (-0.4, -0.004)):
                    a = u * ch; row.append(bm.verts.new((a * math.cos(tw) - d * math.sin(tw), a * math.sin(tw) + d * math.cos(tw), r)))
                R.append(row)
            for A, B in zip(R, R[1:]):
                for j in range(6): bm.faces.new((A[j], A[(j + 1) % 6], B[(j + 1) % 6], B[j]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ob = mesh_obj('Schaufel', bm, ['stahl'], True); ob.matrix_basis = RX(2 * PI * k / 24)
        for k in range(5):
            ob = box('Leitstrebe', 0.16, 0.018, 0.40, 0, 0, 0, M['dunkelstahl'], 0.006); ob.matrix_basis = RX(2 * PI * k / 5 + 0.3) @ T(0.46, 0, 0.39)
        ring('Leitring', 0.588, 0.012, (0.5, 0, 0), (1, 0, 0), M['stahl'], 64); ring('Leitring', 0.584, 0.009, (0.36, 0, 0), (1, 0, 0), M['titan'], 64)
        for k in range(36): a = 2 * PI * k / 36; ob = box('Haltekralle', 0.05, 0.028, 0.012, 0, 0, 0, M['stahl'], 0.003); ob.matrix_basis = RX(a) @ T(0.56, 0, 0.59)
    # Ringspaltdüse: Innenwand, Leitschaufeln, Glutring; der Nadelkegel steht in der Mitte
    dreh('Glutring', [(-0.56, 0.53), (-0.56, 0.625)], s, ['glut'], 64)
    dreh('Duesenwand', [(-0.5, 0.62), (-0.7, 0.624), (GX0 + 0.02, 0.63)], s, ['duese'], 64)
    with Part('Duesenkranz', T(-0.7, s * GY, GZ), C_PART):
        for k in range(32): ob = box('Leitschaufel', 0.15, 0.008, 0.095, 0, 0, 0, M['titan'], 0.002); ob.matrix_basis = RX(2 * PI * k / 32) @ T(0, 0, 0.578) @ RZ(0.35)
    ANCH['duese%d' % s] = Vector((GX0, s * GY, GZ))

# =====================================================================================
# 4. Kanzel, Kopfhutze mit Glaskuppel (Glas und Hutze sind eine durchgehende Fläche)
# =====================================================================================
CX0, CX1, CW = -2.40, 0.98, 0.625; CPX, CPZ = -1.75, 3.56; CXM = -1.35; HX1 = -6.7
def canopy_yb(x):
    if x > CXM: e = (x - CXM) / (CX1 - CXM); return CW * max(0.0, 1 - e ** 2.3) ** 0.56 if e < 1 else 0.0
    e = (CXM - x) / (CXM - HX1); return 0.02 + (CW - 0.02) * nadel(e * 0.98)
def canopy_h(x):
    hp = CPZ - top_z(CPX, 0)
    if x > CPX: e = (x - CPX) / (CX1 - CPX); return hp * max(0.0, 1 - e ** 2.0) ** 0.80 if e < 1 else 0.0
    e = (CPX - x) / (CPX - HX1); return hp * nadel(e)
def canopy_top(x): return top_z(x, 0) + canopy_h(x)
def canopy_pt(x, a, lift=0.0):
    yb = canopy_yb(x); ca, sa = math.cos(a), math.sin(a); p = 2 / 2.35
    y = yb * math.copysign(abs(ca) ** p, ca); return Vector((x, y, top_z(x, y) + canopy_h(x) * abs(sa) ** p + lift))
def cnorm(x, a):
    a = min(max(a, 0.02), PI - 0.02); n = (canopy_pt(x + 0.01, a) - canopy_pt(x - 0.01, a)).cross(canopy_pt(x, a + 0.01) - canopy_pt(x, a - 0.01)).normalized()
    c = canopy_pt(x, a); return n if n.dot(Vector((0, c.y, max(0.05, c.z - 2.6)))) > 0 else -n
KANZEL_WINKEL = 0.9
BOGEN = [(-0.12, 0.035, 0.03), (CX0 + 0.045, 0.045, 0.034)]      # Bügel: x, halbe Breite, Höhe
def canopy():
    CUR[0] = C_PART
    with Gruppe('kanzel'):
        bm = bmesh.new(); XS = [CX0 + (CX1 - 0.012 - CX0) * math.sin(PI / 2 * i / 44) for i in range(45)]; NA = 52
        P = [[canopy_pt(x, PI * j / NA, 0.006) for j in range(NA + 1)] for x in XS]; R = [[bm.verts.new(p) for p in r] for r in P]
        for i in range(len(R) - 1):
            for j in range(NA): bm.faces.new((R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]))
        bm.normal_update()
        if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        mesh_obj('Kanzelglas', bm, ['glas2'])
        for xb, w, h in BOGEN:
            js = [PI * j / 60 for j in range(61)]; band3('Kanzelbuegel', [canopy_pt(xb, a, 0.006) for a in js], [cnorm(xb, a) for a in js], w, h, M['stahl'])
        for a in (0.03, PI - 0.03):
            xs = [CX0 + 0.03 + (CX1 - 0.16 - CX0) * i / 60 for i in range(61)]; band3('Kanzelschiene', [canopy_pt(x, a, 0.006) for x in xs], [cnorm(x, 0.35 if a < 1 else PI - 0.35) for x in xs], 0.032, 0.03, M['stahl'])
    ANCH['kanzel_gelenk'] = Vector((CX0 + 0.02, 0, canopy_top(CX0) - 0.10)); ANCH['kanzel'] = canopy_pt(-0.6, PI * 0.25, 0.1)
    # Dichtrand am Rumpf: läuft um die Öffnung (vorn rund), hinten an der Hutze
    P, Nn = [], []
    for i in range(141):
        u = i / 140; a = PI * u; x = CX0 + 0.0 + (CX1 - 0.02 - CX0) * math.sin(a) ** 0.9 if True else 0; s = 1 if u < 0.5 else -1
        y = s * max(0.0, canopy_yb(min(x, CX1 - 0.001)) + 0.012); t = t_of_y(x, y if abs(y) > 1e-4 else 1e-4 * s, True); P.append(hull_point(x, t)); Nn.append(hull_normal(x, t))
    strip_mesh('Kanzeldichtung', P, Nn, 0.034, 0.014, M['rubber'], False, 0.002)
def hutze():
    CUR[0] = C_HULL; NA = 40; XS = [CX0 - 0.012 - (CX0 - HX1) * (i / 60) ** 1.15 for i in range(60)] + [HX1 + 0.01]; P, U = [], []
    for x in XS:
        r = [canopy_pt(x, PI / 2 * j / NA, 0.006 if j else -0.02) for j in range(NA + 1)]; arc = [0.0]
        for a, b in zip(r, r[1:]): arc.append(arc[-1] + (b - a).length)
        P.append(r); U.append([(x, arc[-1] - q) for q in arc])
    merke('hutze', U); bm = uvl = None
    for s in (1, -1): bm, uvl, V, F = grid_mesh([[Vector((p.x, s * p.y, p.z)) for p in r] for r in P], [[atlas('hutze', *q) for q in r] for r in U], None, flip=s < 0, bm=bm, uvl=uvl)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0004)
    mesh_obj('Kopfhutze', bm, HULLM, True, C_HULL)
    # Stirnfläche der Hutze hinter dem Sitz (dunkles Schott mit Rand)
    CUR[0] = C_PART; bm = bmesh.new(); x = CX0 - 0.012; V = [bm.verts.new(canopy_pt(x, PI * j / 48, 0.004)) for j in range(49)]; bm.faces.new(V); bm.normal_update()
    if bm.faces[:][0].normal.x < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    mesh_obj('Hutzenschott', bm, ['dunkelstahl'], False, C_PART)
    # Glaskuppel: Fassung, Kugelglas, darin der Suchkopf mit zwei Linsen
    xk = -2.98; zk = canopy_top(xk) - 0.02; n = cnorm(xk, PI / 2); rk = 0.315
    with Part('Suchkuppel', T(xk, 0, zk), C_PART):
        cyl('Fassung', rk + 0.045, 0.16, 0, 0, -0.02, M['stahl'], 'Z', n=56, bev=0.012); ring('Fassungsring', rk + 0.02, 0.016, (0, 0, 0.066), (0, 0, 1), M['chrom2'], 56)
        for k in range(16): a = 2 * PI * k / 16; cyl('Fassungsschraube', 0.011, 0.012, (rk + 0.032) * math.cos(a), (rk + 0.032) * math.sin(a), 0.062, M['schraube'], 'Z', n=6, bev=0)
        bm = bmesh.new(); R = []
        for i in range(15):
            e = PI / 2 * i / 14; R.append([bm.verts.new((rk * math.cos(e) * math.cos(2 * PI * j / 48), rk * math.cos(e) * math.sin(2 * PI * j / 48), 0.065 + rk * 0.96 * math.sin(e))) for j in range(48)] if i < 14 else [bm.verts.new((0, 0, 0.065 + rk * 0.96))])
        for i in range(13):
            for j in range(48): bm.faces.new((R[i][j], R[i][(j + 1) % 48], R[i + 1][(j + 1) % 48], R[i + 1][j]))
        for j in range(48): bm.faces.new((R[13][j], R[13][(j + 1) % 48], R[14][0]))
        mesh_obj('Suchkuppel Glas', bm, ['kuppel'], True)
        cyl('Suchkopfteller', 0.25, 0.03, 0, 0, 0.075, M['dunkelstahl'], 'Z', n=40); cyl('Suchkopfsockel', 0.1, 0.08, 0, 0, 0.12, M['stahl'], 'Z', n=28)
        for s in (1, -1): box('Suchkopfgabel', 0.09, 0.022, 0.15, 0, s * 0.105, 0.2, M['stahl'], 0.008)
        cyl('Suchkopfkoerper', 0.078, 0.18, 0, 0, 0.225, M['dunkelstahl'], 'Y', n=28)
        for s in (1, -1): cyl('Suchlinse', 0.03, 0.05, 0.085, s * 0.04, 0.235, M['dunkel'], 'X', n=20); cyl('Suchlinse Glas', 0.024, 0.006, 0.112, s * 0.04, 0.235, M['linse'], 'X', n=20)
        for k in range(8): a = 2 * PI * k / 8 + 0.2; cyl('Anzeigelampe', 0.008, 0.01, 0.2 * math.cos(a), 0.2 * math.sin(a), 0.095, M['l_gelb' if k % 2 else 'l_blau'], 'Z', n=8, bev=0)
    ANCH['kuppel'] = Vector((xk, 0, zk + 0.4))
M['kuppel'] = mk('Schauglas', (0.86, 0.93, 0.95), 0.0, 0.02, var=0, rvar=0.0, grime=False, trans=1.0)
next(n for n in M['kuppel'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['IOR'].default_value = 1.03
M['linse'] = mk('Suchlinse', (0.05, 0.02, 0.08), 0.2, 0.05, var=0, rvar=0, grime=False)
M['l_gelb'] = mk('Lampe gelb', (1, 0.6, 0.1), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.55, 0.1), es=5, grime=False)
M['l_blau'] = mk('Lampe blau', (0.3, 0.7, 1), 0, 0.3, var=0, rvar=0, emit=(0.25, 0.6, 1.0), es=5, grime=False)

# =====================================================================================
# Studio für blankes Metall: Himmel mit hellem Horizont, dunkler Boden, weiche Lichtwannen (Metall lebt von dem, was sich darin spiegelt)
# =====================================================================================
def studio():
    w = SC.world or bpy.data.worlds.new('Welt'); SC.world = w; w.use_nodes = True; nt = w.node_tree; N, K = nt.nodes, nt.links
    for n in list(N): N.remove(n)
    out = N.new('ShaderNodeOutputWorld'); bg = N.new('ShaderNodeBackground'); K.new(bg.outputs[0], out.inputs[0]); tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); K.new(tc.outputs['Generated'], sp.inputs[0])
    r = N.new('ShaderNodeValToRGB'); mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; mr.inputs['From Max'].default_value = 1; K.new(sp.outputs[2], mr.inputs['Value']); K.new(mr.outputs[0], r.inputs[0])
    E = r.color_ramp.elements; E[0].position, E[0].color = 0.0, (0.03, 0.03, 0.032, 1); E[1].position, E[1].color = 1.0, (0.16, 0.22, 0.32, 1)
    for p, c in ((0.485, (0.05, 0.048, 0.045, 1)), (0.5, (0.55, 0.52, 0.48, 1)), (0.54, (0.62, 0.66, 0.72, 1)), (0.68, (0.30, 0.38, 0.50, 1))): e = E.new(p); e.color = c
    K.new(r.outputs[0], bg.inputs['Color']); bg.inputs['Strength'].default_value = 0.9
    CUR[0] = C_STU
    for nm, loc, sx, sy, watt in (('Wanne oben', (2, 6, 12), 9, 3, 1500), ('Wanne vorn', (15, -3, 6), 2, 8, 700), ('Wanne hinten', (-14, -7, 7), 3, 8, 700)):
        l = bpy.data.lights.new(nm, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy = sx, sy, watt; o = bpy.data.objects.new(nm, l); C_STU.objects.link(o); o.location = loc
        o.rotation_euler = (Vector((0, 0, 2)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=200); mesh_obj('Boden Studio', bm, [mk('Boden Studio', (0.10, 0.10, 0.105), 0.0, 0.35, var=0.03, rvar=0.03, scale=0.2, grime=False)], False, C_STU)
    bpy.data.objects['Boden Studio'].location.z = -0.002
    for nm, loc, tgt, lens, ortho in (('vorn', (13.5, 9.5, 5.6), (-0.9, 0.3, 1.9), 44, None), ('bild', (13.6, 8.6, 5.4), (-1.6, 0.6, 1.9), 40, None), ('heck', (-14.5, 9.0, 5.4), (-1.6, 0, 2.0), 42, None), ('oben', (-1.9, 0, 60), (-1.9, 0, 0), 50, 22),
                                      ('seite', (-1.85, 60, 2.2), (-1.85, 0, 2.2), 50, 17.5), ('front', (60, 0, 2.1), (0, 0, 2.1), 50, 13.5), ('unten', (7, 7.5, -4.5), (-0.8, 0.6, 1.9), 36, None),
                                      ('kanzel', (2.6, 3.6, 4.9), (-1.7, 0.1, 2.95), 40, None), ('gondel', (8.0, 9.4, 2.9), (1.2, 4.9, 1.85), 45, None), ('kehle', (4.6, 4.6, 4.6), (0.3, 1.5, 2.2), 38, None), ('duese', (-4.6, 7.6, 2.9), (-1.0, 5.0, 1.9), 45, None)):
        cam('P ' + nm, loc, tgt, lens, ortho)
        if nm == 'oben': CAMS['P oben'].rotation_euler = (0, 0, -PI / 2)
PROBE_RES = (1280, 720)
def probe(v, path, res=None):
    bod = bpy.data.objects['Boden Studio']; bod.hide_render = v in ('unten', 'oben', 'seite', 'front')
    SC.camera = CAMS['P ' + v]; SC.render.resolution_x, SC.render.resolution_y = res or PROBE_RES; SC.render.resolution_percentage = 100; SC.render.filepath = path; SC.view_settings.exposure = 0.35
    bpy.ops.render.render(write_still=True)
