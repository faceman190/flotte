# Außenmodell der „Feierabend“ (zweite Fassung, 24.12.2026, docs/kasino.md): 212 m, ein dunkler, glatter Rumpf, auf dem eine Neonstadt steht. Eigener Entwurf.
# Wunsch des Nutzers zur ersten Fassung (altes Passagierschiff): „zu altmodisch … einladend, vielfältig, farbenfroh, Cyberpunk-mäßig“.
#   blender.exe -b --python fe_schiff.py -- [seite|schraeg|heck|bug|nah ...]      baut Feierabend.blend, rendert Ansichten nach schiff-<ansicht>.jpg
#   danach: blender.exe -b Feierabend.blend --python fe_export.py                  schreibt asset-src/glb/deco/Feierabend.glb und FeierabendFern.glb
# Achsen: +X Heck mit dem Hangartor (dort wird angedockt), −X Bug, Z oben; 1 Einheit = 1 m. Tormitte bei (92, 0, −4).
# Leuchten heißen „FE <Art> <Farbe>“: Das Spiel (src/models/feierabend.ts) macht daraus bewegtes Licht (src/game/neon.ts). „FE stadt <Ton>“ sind Hauswände, ihre
# Fenster rechnet das Spiel; in den Vorschaubildern hier sind sie nur glatte Flächen.
import bpy, os, sys, math, random, bmesh, time
from mathutils import Vector, Matrix
B = os.path.dirname(os.path.abspath(__file__)); a_ = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; T0 = time.time()
bpy.ops.wm.read_homefile(use_empty=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'Feierabend.blend'))
exec(compile(open(os.path.join(B, '..', 'huette', 'hk_kit.py'), encoding='utf-8').read(), 'hk_kit.py', 'exec'))
SC = bpy.context.scene
C_S = bpy.data.collections.new('Schiff'); C_L = bpy.data.collections.new('Lichter')
for c in (C_S, C_L): SC.collection.children.link(c)
CUR[0] = C_S; REC[0] = None; RND = random.Random(12)
FARBE = {'pink': (1.0, 0.045, 0.36), 'cyan': (0.04, 0.62, 1.0), 'viol': (0.36, 0.09, 1.0), 'amber': (1.0, 0.42, 0.05), 'lime': (0.42, 1.0, 0.08), 'turk': (0.03, 1.0, 0.58), 'rot': (1.0, 0.10, 0.05), 'weiss': (0.92, 0.9, 1.0)}
def gl(name, c, es): return mk(name, c, 0, 0.3, var=0, rvar=0, emit=c, es=es, grime=False)
for k, c in FARBE.items(): M['n_' + k] = gl('FE roehre ' + k, c, 6.0); M['l_' + k] = gl('FE lauf ' + k, c, 4.0); M['f_' + k] = gl('FE flaeche ' + k, c, 1.0); M['p_' + k] = gl('FE puls ' + k, c, 4.0)
for k, c in (('fluss', (0.5, 0.15, 0.7)), ('balken', (0.6, 0.15, 0.45)), ('ringe', (0.55, 0.25, 0.55)), ('regen', (0.06, 0.4, 0.5))): M['w_' + k] = gl('FE wand ' + k, c, 0.9)
M['welle'] = gl('FE welle bunt', (0.55, 0.25, 0.95), 2.4)
for k, c in (('kalt', (0.10, 0.16, 0.3)), ('warm', (0.28, 0.14, 0.08)), ('pink', (0.26, 0.05, 0.16)), ('gruen', (0.05, 0.2, 0.15))): M['h_' + k] = gl('FE stadt ' + k, c, 0.5)
M.update(
    rumpf=mk('Rumpf schwarzviolett', (0.022, 0.020, 0.036), 0.55, 0.34, var=0.2, streak=0.2, wear=0.4), rumpf2=mk('Rumpf graphit', (0.045, 0.045, 0.062), 0.6, 0.36, var=0.2, streak=0.2, wear=0.5), kante=mk('Rumpf Chrom', (0.30, 0.29, 0.36), 0.95, 0.24, var=0.1),
    lackp=mk('Rumpf pink', (0.24, 0.012, 0.085), 0.35, 0.3, var=0.15, wear=0.4), lackt=mk('Rumpf petrol', (0.008, 0.085, 0.11), 0.35, 0.3, var=0.15, wear=0.4), fuge=mk('Rumpffuge', (0.006, 0.006, 0.010), 0.3, 0.7, grime=False), deck=mk('Decksbelag', (0.035, 0.035, 0.048), 0.3, 0.5, var=0.3),
    grau=mk('Technik grau', (0.075, 0.075, 0.09), 0.6, 0.45, var=0.25), dach=mk('Dachflaeche', (0.030, 0.030, 0.042), 0.4, 0.55, var=0.3), tor=mk('Hangartor', (0.04, 0.042, 0.052), 0.6, 0.45, var=0.3), laub=mk('Laub', (0.03, 0.14, 0.04), 0.0, 0.7, var=0.4), laub2=mk('Laub hell', (0.10, 0.22, 0.04), 0.0, 0.7, var=0.4), schwarz=mk('Schildgrund', (0.008, 0.008, 0.014), 0.2, 0.3, grime=False),
    glasm=mk('Kuppelglas', (0.6, 0.7, 0.75), 0.0, 0.05, trans=0.9),
)
FONT = [bpy.data.fonts.load(os.path.abspath(os.path.join(B, '..', '..', '..', 'public', 'fonts', f + '.woff2'))) for f in ('saira-condensed-latin-700-normal', 'rajdhani-latin-700-normal')]
def ring(name, R, r, c, normal, m, n=28):
    nz = Vector(normal).normalized(); ax = nz.orthogonal().normalized(); ay = nz.cross(ax); c = Vector(c); return pipe(name, [c + ax * math.cos(k * 2 * PI / n) * R + ay * math.sin(k * 2 * PI / n) * R for k in range(n)], r, m, res=1, cyclic=True)
def neon(s, size, o, xd, yd, farbe, r=None, grund='f_', f=0, align='CENTER', lauf='n_', sp=1.1):      # Leuchtschrift: Röhre um den Buchstaben, dahinter leuchtende Fläche
    Z = Vector(xd).cross(Vector(yd)).normalized()
    for art_ in ((0, 1) if grund else (0,)):
        cu = bpy.data.curves.new('Neonschrift', 'FONT'); cu.body = s; cu.size = size; cu.align_x = align; cu.align_y = 'CENTER'; cu.space_character = sp; cu.font = FONT[f]; cu.resolution_u = 2; ob = link(bpy.data.objects.new('Neonschrift', cu)); X, Y = Vector(xd).normalized(), Vector(yd).normalized()
        mw = Matrix((X, Y, Z)).transposed().to_4x4(); mw.translation = Vector(o) + Z * (0.25 if art_ == 0 else 0.08); ob.matrix_world = mw
        if art_ == 0: cu.fill_mode = 'NONE'; cu.bevel_depth = r or size * 0.028; cu.bevel_resolution = 0; cu.materials.append(M[lauf + farbe])
        else: cu.materials.append(M[grund + farbe])
def ob_from(name, verts, faces, mats, idx):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); [me.materials.append(M[m]) for m in mats]
    for p, i in zip(me.polygons, idx): p.material_index = i
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.01); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); return link(bpy.data.objects.new(name, me))
def rohr(pts, m, r=0.14, zyk=False, rad=0.0): return pipe('Neonrohr', pts, r, M[m], rad, res=1, cyclic=zyk)
# ---------- Rumpf: Spanten (x, halbe Breite, Kiel, Deck) ----------
SP = [(-114, 0.4, -2.5, 4.4), (-108, 3.6, -5.4, 5.0), (-100, 7.0, -8.2, 5.4), (-90, 10.4, -10.6, 5.7), (-78, 13.4, -12.4, 5.9), (-66, 15.6, -13.5, 6.0), (-54, 16.8, -14.0, 6.0), (-44, 17.0, -14.0, 6.0), (74, 17.0, -14.0, 6.0), (84, 16.4, -13.6, 6.0), (92, 15.4, -12.6, 6.0)]
PR = [(0.0, 0.0), (0.42, 0.0), (0.74, 0.10), (0.94, 0.30), (1.0, 0.44), (0.955, 0.475), (0.955, 0.53), (1.0, 0.565), (1.0, 0.86), (0.93, 1.0)]      # Halbschnitt: Anteil Breite, Anteil Höhe; Kerbe in der Mitte für das Lichtband
BAND = [0, 0, 0, 1, 2, 3, 2, 0, 1]      # Rumpf, Graphit, Chromkante, Lichtband
def rumpf():
    v, f, idx = [], [], []; n = len(PR)
    for (x, w, k, d) in SP:
        half = [(w * a, k + (d - k) * b) for a, b in PR]; v += [(x, y, z) for y, z in half] + [(x, -y, z) for y, z in half]
    for s in range(len(SP) - 1):
        for side in (0, n):
            for i in range(n - 1): a, b = s * 2 * n + side + i, (s + 1) * 2 * n + side + i; f.append((a, a + 1, b + 1, b)); idx.append(BAND[i])
        a, b = s * 2 * n + n - 1, (s + 1) * 2 * n + n - 1; f.append((a, a + n, b + n, b)); idx.append(4)
    e = (len(SP) - 1) * 2 * n; f.append(tuple([e + i for i in range(n)] + [e + n + i for i in range(n - 1, 0, -1)])); idx.append(0); f.append(tuple([i for i in range(n)] + [n + i for i in range(n - 1, 0, -1)])); idx.append(1)
    ob = ob_from('Rumpf', v, f, ['rumpf', 'rumpf2', 'kante', 'welle', 'deck'], idx)
    for p in ob.data.polygons: p.use_smooth = False
def spant(x):
    for a, b in zip(SP, SP[1:]):
        if a[0] <= x <= b[0]: t = (x - a[0]) / (b[0] - a[0]); return [a[i] + (b[i] - a[i]) * t for i in range(4)]
    return list(SP[-1] if x > 0 else SP[0])
def rand(x, h=1.0, a=1.0): _, w, k, d = spant(x); return w * a, k + (d - k) * h
rumpf()
for (h, a, m, r) in ((0.30, 0.94, 'l_cyan', 0.16), (0.10, 0.74, 'l_viol', 0.14), (1.0, 0.93, 'n_pink', 0.16)):      # Lichtlinien entlang der Kanten
    for s in (-1, 1): rohr([(x, s * (rand(x, h, a)[0] + 0.1), rand(x, h, a)[1]) for x in (-113, -108, -100, -90, -78, -66, -54, -44, 74, 84, 91.5)], m, r)
for x in range(-52, 74, 6):      # Plattenstöße, versetzte Platten, Luken
    for s in (-1, 1):
        w = rand(x, 0.7)[0]; box('Rumpffuge', 0.14, 0.08, 5.6, x, s * w, 0.3, M['fuge'], 0); box('Rumpffuge', 0.12, 0.08, 5.0, x + 3, s * (w - 0.35), -8.0, M['fuge'], 0) if x > -40 else None
        if RND.random() < 0.5: box('Rumpfplatte', RND.uniform(3, 5.4), 0.24, RND.uniform(1.2, 2.2), x + 3, s * w, RND.uniform(-2.2, 2.2), M[RND.choice(('rumpf2', 'rumpf', 'grau', 'lackp', 'lackt'))], 0.05)
        if RND.random() < 0.35: box('Luke', 1.6, 0.3, 1.0, x + 3, s * w, 3.6, M['kante'], 0.08); box('Lukenlicht', 1.1, 0.32, 0.12, x + 3, s * w, 2.9, M['f_amber'], 0)
# Schiffsname auf beiden Seiten, daneben Leuchtwände
for s in (-1, 1):
    box('Leuchtwandrahmen', 74, 1.4, 8.2, 12, s * 16.7, 0.2, M['rumpf2'], 0.25); box('Leuchtwand', 72.6, 0.1, 6.9, 12, s * 17.44, 0.2, M['w_fluss'], 0)
    rohr([(-24.6, s * 17.55, -3.7), (48.6, s * 17.55, -3.7), (48.6, s * 17.55, 4.1), (-24.6, s * 17.55, 4.1)], 'l_cyan', 0.17, True)
    box('Schriftgrund', 58, 0.12, 5.6, 12, s * 17.53, 0.2, M['schwarz'], 0); neon('FEIERABEND', 7.4, (12, s * 17.6, 0.2), (-s, 0, 0), (0, 0, 1), 'pink', 0.17, sp=1.95)
# ---------- Sockelgeschoss: Ladenzeile rundum ----------
def linie(x0, x1, e=0.0, n=1): return [(x, rand(x)[0] * 0.93 - 1.6 + e) for x in [x0 + (x1 - x0) * i / 18 for i in range(19)]]
ZP = 10.2      # Oberkante Sockel
def sockel(x0, x1, z0, z1, e, wand, krone):
    L_ = linie(x0, x1, e); P = [(x, -y) for x, y in L_] + [(x, y) for x, y in reversed(L_)]; prism('Sockel', P, z0, z1 - 0.5, M[wand], 'Z', 0); L2 = linie(x0 - 0.8, x1 + 0.8, e + 0.9); P2 = [(x, -y) for x, y in L2] + [(x, y) for x, y in reversed(L2)]; prism('Sockelkante', P2, z1 - 0.5, z1, M['kante'], 'Z', 0); prism('Terrasse', [(x, y * 0.985) for x, y in P2], z1, z1 + 0.06, M['deck'], 'Z', 0)
    for s in (-1, 1): rohr([(x, s * (y + 0.12), z1 - 0.25) for x, y in L2], krone, 0.15); pipe('Gelaender', [(x, s * (y - 0.3), z1 + 1.1) for x, y in L2], 0.05, M['kante'], res=0)
sockel(-86, 76, 6.0, ZP, 0.0, 'h_warm', 'l_amber')
# ---------- Neonstadt ----------
WORTE = [('BAR', 'pink'), ('TANZ', 'viol'), ('21', 'cyan'), ('GLÜCK', 'lime'), ('NACHT', 'pink'), ('SPIEL', 'amber'), ('ORBIT', 'cyan'), ('LUX', 'turk'), ('TRAUM', 'viol'), ('LOS', 'rot'), ('DING', 'amber'), ('ZEIT', 'turk'), ('WOW', 'pink'), ('HOCH', 'cyan')]; WI = [0]
FAR = ['pink', 'cyan', 'viol', 'amber', 'turk', 'lime']
def schild_hoch(x, y, z, s, nx=0, ny=1):      # hochkantes Schild an der Hauskante: Buchstaben untereinander, beide Seiten lesbar
    wort, fc = WORTE[WI[0] % len(WORTE)]; WI[0] += 1; g = s; h = len(wort) * g * 0.92 + 1.0; tief = Vector((nx, ny, 0)); q = Vector((ny, -nx, 0)); c = Vector((x, y, z)) + tief * (g * 0.62 + 0.3)
    b = box('Schildkasten', (g * 1.15 if nx else 0.5), (0.5 if nx else g * 1.15), h, c.x, c.y, c.z, M['schwarz'], 0.08); u = tief * (g * 0.62)
    for sg in (-1, 1):
        o = c + q * sg * 0.28; rohr([o + u - Vector((0, 0, h / 2 - 0.2)), o + u + Vector((0, 0, h / 2 - 0.2)), o - u + Vector((0, 0, h / 2 - 0.2)), o - u - Vector((0, 0, h / 2 - 0.2))], 'l_' + fc, 0.07, True)
        for i, ch in enumerate(wort): neon(ch, g * 1.05, o + Vector((0, 0, h / 2 - 0.5 - (i + 0.5) * g * 0.92)), tuple(tief * (1 if (tief.cross(Vector((0, 0, 1))).dot(q * sg) > 0) else -1)), (0, 0, 1), fc, g * 0.035)
    for dz in (-h * 0.3, h * 0.3): p = Vector((x, y, z + dz)); pipe('Schildarm', [p - tief * 0.2, p + tief * 0.5], 0.1, M['kante'], res=0)
def dachzeug(x, y, z, a, b, R):      # Dach: Brüstung, Kästen, Lüfter, Antennen
    for (sx, sy, dx, dy) in ((a, 0.25, 0, b / 2), (a, 0.25, 0, -b / 2), (0.25, b, a / 2, 0), (0.25, b, -a / 2, 0)): box('Bruestung', sx + 0.3, sy + 0.3, 0.9, x + dx, y + dy, z + 0.3, M['rumpf2'], 0)
    for q in range(R.randint(3, 6)): h = R.uniform(0.6, 2.0); box('Dachkasten', R.uniform(0.9, 2.2), R.uniform(0.9, 2.0), h, x + R.uniform(-0.32, 0.32) * a, y + R.uniform(-0.32, 0.32) * b, z + h / 2, M[R.choice(('grau', 'rumpf2', 'dach', 'lackt', 'lackp'))], 0.06)
    if R.random() < 0.6: h = R.uniform(4, 9); px, py = x + R.uniform(-0.25, 0.25) * a, y + R.uniform(-0.25, 0.25) * b; cyl('Antenne', 0.1, h, px, py, z + h / 2, M['kante'], 'Z', n=6, bev=0, r2=0.03); cyl('Antennenlicht', 0.22, 0.4, px, py, z + h, M['p_rot'], 'Z', n=8, bev=0)
    if R.random() < 0.4: px, py = x - 0.2 * a, y + 0.2 * b; cyl('Schuessel', 0.2, 0.7, px, py, z + 1.8, M['grau'], 'X', n=16, bev=0, r2=1.3); cyl('Schuesselfuss', 0.1, 1.6, px, py, z + 0.8, M['grau'], 'Z', n=6, bev=0)
def turm(x, y, a, b, h, ton, fc, R, z=ZP, stufen=True):      # Hochhaus: ein bis drei Stufen, leuchtende Kanten, Fensterwände, manchmal eine Leuchtwand
    z0 = z; top = z + h; k = R.choice((1, 2, 3)) if stufen and h > 14 else 1; zs = [z0] + [z0 + h * t for t in ((1.0,) if k == 1 else (R.uniform(0.55, 0.7), 1.0) if k == 2 else (0.45, 0.76, 1.0))]; aa, bb, xx, yy = a, b, x, y
    for i in range(k):
        za, zb = zs[i], zs[i + 1]; box('Hauswand', aa, bb, zb - za, xx, yy, (za + zb) / 2, M['h_' + ton], 0); box('Hausdach', aa + 0.5, bb + 0.5, 0.35, xx, yy, zb, M['dach'], 0); f2 = fc if i % 2 == 0 else R.choice(FAR)
        for sx in (-1, 1):      # Ecklisenen und Neonkanten
            for sy in (-1, 1): box('Eckprofil', 0.4, 0.4, zb - za, xx + sx * aa / 2, yy + sy * bb / 2, (za + zb) / 2, M['rumpf2'], 0)
        out = 1 if yy >= 0 else -1
        for sx in (-1, 1): rohr([(xx + sx * (aa / 2 + 0.22), yy + out * (bb / 2 + 0.22), za + 0.4), (xx + sx * (aa / 2 + 0.22), yy + out * (bb / 2 + 0.22), zb)], 'n_' + f2, 0.09)
        e = (aa / 2 + 0.4, bb / 2 + 0.4); rohr([(xx - e[0], yy - e[1], zb + 0.1), (xx + e[0], yy - e[1], zb + 0.1), (xx + e[0], yy + e[1], zb + 0.1), (xx - e[0], yy + e[1], zb + 0.1)], ('l_' if i == k - 1 else 'n_') + f2, 0.1, True)
        for q in range(int((zb - za) // 7)): zz = za + 3.5 + q * 7 + R.uniform(-1, 1); box('Gesims', aa + 0.5, bb + 0.5, 0.3, xx, yy, zz, M['rumpf2'], 0)
        if i < k - 1:
            dachzeug(xx, yy, zb, aa, bb, R); na, nb = aa * R.uniform(0.62, 0.8), bb * R.uniform(0.62, 0.8); xx += R.uniform(-0.5, 0.5) * (aa - na); yy += R.uniform(-0.5, 0.5) * (bb - nb); aa, bb = na, nb
    dachzeug(xx, yy, zs[-1], aa, bb, R); return xx, yy, aa, bb
def reklame(x, y, z, w, h, s, art_, fc):      # Leuchtwand an einer Längsseite
    box('Reklamerahmen', w + 0.8, 0.5, h + 0.8, x, y, z, M['rumpf2'], 0.08); box('Leuchtwand', w, 0.1, h, x, y + s * 0.3, z, M['w_' + art_], 0); rohr([(x - w / 2 - 0.2, y + s * 0.42, z - h / 2 - 0.2), (x + w / 2 + 0.2, y + s * 0.42, z - h / 2 - 0.2), (x + w / 2 + 0.2, y + s * 0.42, z + h / 2 + 0.2), (x - w / 2 - 0.2, y + s * 0.42, z + h / 2 + 0.2)], 'l_' + fc, 0.1, True)
R = random.Random(31); TON = ['kalt', 'pink', 'warm', 'kalt', 'gruen', 'pink', 'warm']
def huelle(x): return 9 + 30 * math.exp(-((x - 14) / 34) ** 2) + 8 * math.exp(-((x + 40) / 16) ** 2)      # Höhe der Silhouette
n = 0
for s in (-1, 1):      # zwei Häuserreihen; in der Mitte bleibt die Straße frei
    x = -66.0
    while x < 68:
        a = R.uniform(7.5, 12.5); xc = x + a / 2; b = R.uniform(5.2, 7.6); h = huelle(xc) * R.uniform(0.55, 1.12)
        if abs(xc - 14) < 9 and s > 0: h *= 0.8
        fc = FAR[(n * 2 + (s > 0)) % 6]; ton = TON[n % 7]; yc = s * (12.8 - b / 2 - R.uniform(0, 0.8)); turm(xc, yc, a, b, h, ton, fc, R)
        fy = yc + s * (b / 2)
        if h > 12 and n % 3 == 0: hh = min(h * 0.42, 12); reklame(xc, fy + s * 0.3, ZP + h * 0.30 + 1.5, a * 0.78, hh, s, ('fluss', 'ringe', 'balken', 'regen')[(n // 3) % 4], fc)
        elif h > 9: schild_hoch(xc + R.uniform(-0.3, 0.3) * a, fy, ZP + min(h * 0.45, 13) , R.uniform(1.7, 2.5), 0, s)
        if n % 2: box('Vordach', a * 0.8, 1.6, 0.25, xc, fy + s * 0.8, ZP + 3.2, M['kante'], 0.05); box('Vordachlicht', a * 0.76, 1.3, 0.08, xc, fy + s * 0.8, ZP + 3.02, M['f_' + fc], 0)
        x += a + R.uniform(0.9, 2.6); n += 1
# Glockenturm in der Mitte: offener Schaft aus vier Trägern, oben der Kranz; die Glocke selbst ist ein Hologramm (feierabend.ts, bei x = 14, Höhe 66)
TX = 14.0; HT = 54.0
turm(TX, 0, 8.5, 6.4, 24, 'pink', 'amber', R, stufen=False)
for sx in (-1, 1):
    for sy in (-1, 1): pipe('Turmtraeger', [(TX + sx * 4.4, sy * 3.4, ZP), (TX + sx * 3.4, sy * 2.6, 38), (TX + sx * 2.6, sy * 2.2, HT)], 0.45, M['kante'], res=2); rohr([(TX + sx * 4.9, sy * 3.9, ZP + 1), (TX + sx * 3.9, sy * 3.1, 38), (TX + sx * 3.1, sy * 2.7, HT)], 'l_pink' if sx * sy > 0 else 'l_cyan', 0.14)
for q in range(7):      # Aussteifung mit Leuchtringen
    z = 36 + q * 2.9; k = 1 - q * 0.05; pipe('Turmriegel', [(TX - 3.3 * k, -2.6 * k, z), (TX + 3.3 * k, -2.6 * k, z), (TX + 3.3 * k, 2.6 * k, z), (TX - 3.3 * k, 2.6 * k, z)], 0.18, M['kante'], res=1, cyclic=True); ring('Turmring', 4.6 * k, 0.12, (TX, 0, z + 1.4), (0, 0, 1), M['welle'], 28)
cyl('Turmkanzel', 3.2, 3.4, TX, 0, HT + 1.2, M['rumpf2'], 'Z', n=28, bev=0.1, r2=6.6); cyl('Kanzelglas', 6.4, 2.6, TX, 0, HT + 4.1, M['h_warm'], 'Z', n=28, bev=0); cyl('Kanzeldach', 7.4, 0.8, TX, 0, HT + 5.7, M['kante'], 'Z', n=28, bev=0.1, r2=6.0); cyl('Strahler', 4.2, 0.3, TX, 0, HT + 6.3, M['f_cyan'], 'Z', n=28, bev=0)
for (rr, z, m, r) in ((7.6, HT + 5.7, 'l_amber', 0.2), (6.9, HT + 2.6, 'n_pink', 0.16), (9.6, HT + 9.0, 'welle', 0.22), (8.4, HT + 14.5, 'n_viol', 0.16)): ring('Kranz', rr, r, (TX, 0, z), (0, 0, 1), M[m], 40)
for q in range(4): t = q * PI / 2 + PI / 4; pipe('Kranzarm', [(TX + math.cos(t) * 6.4, math.sin(t) * 6.4, HT + 5.8), (TX + math.cos(t) * 9.6, math.sin(t) * 9.6, HT + 9.0), (TX + math.cos(t) * 8.4, math.sin(t) * 8.4, HT + 14.5)], 0.16, M['kante'], res=1)
def rundturm(x, y, r, h, ton, fc):      # runder Turm mit Leuchtreifen und Dachkranz
    cyl('Rundturm', r, h, x, y, ZP + h / 2, M['h_' + ton], 'Z', n=28, bev=0); cyl('Rundkrone', r * 0.8, 2.4, x, y, ZP + h + 1.2, M['rumpf2'], 'Z', n=24, bev=0, r2=r * 0.5); cyl('Rundantenne', 0.14, 9, x, y, ZP + h + 6, M['kante'], 'Z', n=6, bev=0, r2=0.04); cyl('Antennenlicht', 0.25, 0.5, x, y, ZP + h + 10.4, M['p_rot'], 'Z', n=8, bev=0)
    for q in range(int(h // 5)): z = ZP + 3 + q * 5; ring('Rundreif', r + 0.2, 0.13, (x, y, z), (0, 0, 1), M[('l_' if q % 2 else 'n_') + fc], 28)
    ring('Dachkranz', r + 0.9, 0.2, (x, y, ZP + h + 0.4), (0, 0, 1), M['welle'], 32)
rundturm(-6, 0, 3.4, 33, 'gruen', 'turk'); rundturm(41, 0.5, 3.2, 27, 'kalt', 'viol'); rundturm(-34, 0, 3.0, 22, 'pink', 'amber')
# Brücken über die Straße, Kabel mit Laternen
for (x, z, fc) in ((-46, 17.5, 'cyan'), (-22, 20.5, 'pink'), (34, 23, 'turk'), (52, 16.5, 'viol')):
    box('Brueckenboden', 2.6, 13, 0.4, x, 0, z, M['rumpf2'], 0.05); box('Brueckenglas', 2.2, 13, 2.2, x, 0, z + 1.4, M['h_kalt'], 0); box('Brueckendach', 2.8, 13, 0.3, x, 0, z + 2.6, M['kante'], 0.05)
    for sx in (-1, 1): rohr([(x + sx * 1.45, -6.4, z), (x + sx * 1.45, 6.4, z)], 'l_' + fc, 0.1)
for q in range(11):
    x = -60 + q * 11.5; z = ZP + 9 + (q % 3) * 2; P = [Vector((x, -7 + 14 * i / 8, z - math.sin(PI * i / 8) * 1.6)) for i in range(9)]; pipe('Laternenkabel', P, 0.04, M['fuge'], res=0)
    for i in range(1, 8): cyl('Laterne', 0.36, 0.6, P[i].x, P[i].y, P[i].z - 0.45, M['f_' + FAR[(i + q) % 6]], 'Z', n=8, bev=0)
# ---------- Bug: Gartenkuppel und Aussichtsterrasse ----------
cyl('Gartenrund', 9.4, 0.8, -78, 0, ZP + 0.3, M['kante'], 'Z', n=40, bev=0.1); ring('Gartenlicht', 9.5, 0.2, (-78, 0, ZP + 0.6), (0, 0, 1), M['l_turk'], 44); cyl('Gartenboden', 8.8, 0.1, -78, 0, ZP + 0.75, M['laub'], 'Z', n=32, bev=0)
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=8.8); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.01], context='VERTS'); me = bpy.data.meshes.new('Kuppel'); bm.to_mesh(me)
E_ = [(e.verts[0].co.copy(), e.verts[1].co.copy()) for e in bm.edges]; bm.free(); me.materials.append(M['glasm']); ob = link(bpy.data.objects.new('Kuppel', me)); ob.location = (-78, 0, ZP + 0.7); ob.scale = (1, 1, 0.86)
bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=8.9); K_ = [(e.verts[0].co.copy(), e.verts[1].co.copy()) for e in bm.edges if e.verts[0].co.z > -0.01 and e.verts[1].co.z > -0.01]; bm.free()
for i, (p, q) in enumerate(K_): f3 = lambda v: (v.x - 78, v.y, v.z * 0.86 + ZP + 0.7); pipe('Kuppelstab', [f3(p), f3(q)], 0.1, M['n_turk' if i % 5 == 0 else 'kante'], res=0)
for q in range(26):
    t, r = R.uniform(0, 2 * PI), R.uniform(0.5, 7.4); h = R.uniform(1.6, 4.4) * (1 - r / 14); x, y = -78 + math.cos(t) * r, math.sin(t) * r; cyl('Stamm', 0.14, h, x, y, ZP + 0.7 + h / 2, M['grau'], 'Z', n=5, bev=0); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=R.uniform(0.9, 1.7)); me = bpy.data.meshes.new('Krone'); bm.to_mesh(me); bm.free(); me.materials.append(M['laub' if q % 3 else 'laub2']); o = link(bpy.data.objects.new('Krone', me)); o.location = (x, y, ZP + 0.9 + h); o.scale = (1, 1, 0.7)
    if q % 4 == 0: cyl('Gartenlampe', 0.25, 0.5, x + 0.8, y + 0.6, ZP + 1.2, M['p_' + FAR[q % 6]], 'Z', n=8, bev=0)
for q in range(5):      # Bögen über dem Vorschiff, werden zum Bug hin kleiner
    x = -90 - q * 4.6; w, z = rand(x); w *= 0.86; rohr([(x, -w, z)] + [(x, -math.cos(t * PI / 12) * w, z + math.sin(t * PI / 12) * w * 0.9) for t in range(1, 12)] + [(x, w, z)], ('n_pink', 'n_viol', 'n_cyan', 'n_turk', 'n_amber')[q], 0.16)
box('Bugsteg', 24, 1.0, 0.1, -99, 0, 5.75, M['welle'], 0)
# ---------- Heck: Hangartor im Neonbogen ----------
box('Torblock', 5, 31, 19, 90.5, 0, -3.4, M['rumpf2'], 0.25); box('Tor', 0.3, 23, 14, 93.0, 0, -4, M['tor'], 0)
for y in range(-9, 10, 3): box('Torlamelle', 0.2, 0.25, 14, 93.2, y, -4, M['fuge'], 0)
for (sy, sz, y, z) in ((1.2, 15.6, 12.2, -4), (1.2, 15.6, -12.2, -4), (25.6, 1.2, 0, 3.6), (25.6, 1.2, 0, -11.6)): box('Torrahmen', 1.0, sy, sz, 93.3, y, z, M['kante'], 0.08)
for (d, m, r) in ((0.0, 'l_cyan', 0.2), (1.0, 'welle', 0.28), (2.0, 'n_pink', 0.2)): w, zt, zb = 12.2 + d, 3.6 + d, -11.6 - d * 0.4; rohr([(94.0 - d * 0.2, -w, zb), (94.0 - d * 0.2, -w, zt - 2), (94.0 - d * 0.2, -w + 2, zt), (94.0 - d * 0.2, w - 2, zt), (94.0 - d * 0.2, w, zt - 2), (94.0 - d * 0.2, w, zb)], m, r, True)
for s in (-1, 1):
    for z in (-10, -6, -2, 2): box('Torleuchte', 0.3, 0.5, 1.8, 93.9, s * 12.2, z, M['f_weiss'], 0)
    box('Leuchtflanke', 0.2, 2.0, 13, 93.05, s * 14.4, -4, M['w_balken'], 0)
    for q in range(4): rohr([(94 + q * 5.0, s * (13.6 + q * 1.1), -11.8 + q * 0.2), (97.2 + q * 5.0, s * (14.3 + q * 1.1), -11.7 + q * 0.2)], 'l_amber', 0.22); 
    pipe('Leitausleger', [(92, s * 13.4, -12.2), (113, s * 18.1, -11.4)], 0.3, M['kante'], res=1)
prism('Heckkrone', [(-15.2, 5.6), (15.2, 5.6), (13.2, 11.6), (-13.2, 11.6)], 86.5, 91.5, M['rumpf2'], 'X', 0.15); box('Kronengrund', 0.3, 24, 4.6, 91.6, 0, 8.5, M['schwarz'], 0.1); neon('FEIERABEND', 4.6, (91.9, 0, 8.5), (0, 1, 0), (0, 0, 1), 'pink', 0.12, sp=1.35); rohr([(91.9, -12.6, 6.0), (91.9, 12.6, 6.0), (91.9, 12.6, 11.0), (91.9, -12.6, 11.0)], 'l_cyan', 0.14, True)
# ---------- Triebwerksgondeln ----------
for s in (-1, 1):
    y = s * 27; cyl('Gondel', 4.2, 30, 48, y, -8, M['rumpf'], 'X', n=32, bev=0.5); cyl('Gondel Bug', 1.2, 10, 28, y, -8, M['rumpf2'], 'X', n=32, bev=0, r2=4.1); cyl('Duese', 3.4, 5, 65.4, y, -8, M['kante'], 'X', n=32, bev=0, r2=4.2); cyl('Duese innen', 3.5, 0.3, 67.9, y, -8, M['w_ringe'], 'X', n=32, bev=0)
    for x, m in ((34.5, 'n_cyan'), (44, 'welle'), (52, 'welle'), (61.5, 'n_pink')): ring('Gondelband', 4.3, 0.2, (x, y, -8), (1, 0, 0), M[m], 32)
    for t in (0.6, 2.54, 3.74, 5.68): box('Gondelrippe', 22, 0.4, 1.0, 48, y + math.cos(t) * 4.3, -8 + math.sin(t) * 4.3, M['rumpf2'], 0.05, (t + PI / 2, 0, 0))
    prism('Pylon', [(36, -9.8), (60, -9.8), (54, -6.2), (42, -6.2)], s * 16.2, s * 23.6, M['rumpf2'], 'Y', 0.1); rohr([(35.8, s * 16.6, -9.8), (35.8, s * 23.4, -9.8)], 'l_cyan', 0.14); rohr([(60.2, s * 16.6, -9.8), (60.2, s * 23.4, -9.8)], 'l_pink', 0.14)
# Unterschiff
box('Kielkasten', 96, 6, 1.4, 12, 0, -14.5, M['rumpf2'], 0.15); R2 = random.Random(5)
for s in (-1, 1): rohr([(-36, s * 3.2, -14.9), (60, s * 3.2, -14.9)], 'l_viol', 0.18); pipe('Kielrohr', [(-28, s * 5.4, -14.2), (58, s * 5.4, -14.2)], 0.4, M['grau'], res=2)
for q in range(44): box('Kielgeraet', R2.uniform(1, 4), R2.uniform(1, 2.4), R2.uniform(0.6, 1.6), R2.uniform(-28, 58), R2.choice((-1, 1)) * R2.uniform(4, 9), -14.3, M[R2.choice(('grau', 'rumpf2', 'rumpf', 'lackt'))], 0.05)
# ---------- Vorschau ----------
def licht():
    s = bpy.data.lights.new('Sonne', 'SUN'); s.energy = 2.0; o = bpy.data.objects.new('Sonne', s); C_L.objects.link(o); o.rotation_euler = (math.radians(52), 0, math.radians(-40)); w = SC.world or bpy.data.worlds.new('Welt'); SC.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.03, 0.03, 0.05, 1); bg.inputs[1].default_value = 0.8
licht(); bpy.ops.wm.save_mainfile()
KAM = {'schraeg': ((150, -170, 70), (0, 0, 14), 40), 'seite': ((0, -320, 20), (-8, 0, 18), 45), 'heck': ((190, -60, 20), (60, 0, 6), 40), 'bug': ((-190, -110, 40), (-20, 0, 12), 40), 'nah': ((46, -74, 30), (0, -8, 18), 30)}
if a_:
    SC.render.engine = 'CYCLES'; SC.cycles.samples = 24; SC.cycles.use_denoising = True; SC.render.resolution_x, SC.render.resolution_y = 1280, 720; SC.render.image_settings.file_format = 'JPEG'; SC.view_settings.exposure = 0.6
    try: p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; SC.cycles.device = 'GPU'
    except Exception as e: print(e)
    for o in C_S.objects:
        if o.name.startswith('Fern '): o.hide_render = True
    for v in a_:
        loc, at_, f = KAM[v]; c = bpy.data.cameras.new(v); c.lens = f; c.clip_end = 2000; o = bpy.data.objects.new(v, c); C_L.objects.link(o); o.location = loc; o.rotation_euler = (Vector(at_) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); SC.camera = o
        SC.render.filepath = os.path.join(B, 'schiff-' + v + '.jpg'); bpy.ops.render.render(write_still=True)
print('SCHIFF fertig', len(C_S.objects), 'Objekte', round(time.time() - T0), 's')
