# Außenmodell der „Feierabend“ (dritte Fassung, 27.12.2026, docs/kasino.md): 212 m, ein dunkler Rumpf mit einer Hotelstadt obenauf, warmes Licht, Rosé nur am Namen,
# am Tor und an wenigen Kanten. Eigener Entwurf. Zweite Fassung (Neonstadt in allen Farben): dem Nutzer „zu bunt“ und „viel zu einfach“.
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
FARBE = {'pink': (0.95, 0.09, 0.32), 'cyan': (1.0, 0.66, 0.36), 'viol': (1.0, 0.58, 0.30), 'amber': (1.0, 0.48, 0.14), 'lime': (1.0, 0.72, 0.42), 'turk': (0.05, 0.44, 0.50), 'rot': (1.0, 0.10, 0.05), 'weiss': (1.0, 0.90, 0.78)}      # Namen der zweiten Fassung, Farben ruhig (wie FARBE in feierabend.ts)
def gl(name, c, es): return mk(name, c, 0, 0.3, var=0, rvar=0, emit=c, es=es, grime=False)
for k, c in FARBE.items(): M['n_' + k] = gl('FE roehre ' + k, c, 6.0); M['l_' + k] = gl('FE lauf ' + k, c, 4.0); M['f_' + k] = gl('FE flaeche ' + k, c, 1.0); M['p_' + k] = gl('FE puls ' + k, c, 4.0)
for k, c in (('fluss', (0.42, 0.05, 0.10)), ('balken', (0.7, 0.36, 0.14)), ('ringe', (0.45, 0.22, 0.12)), ('regen', (0.05, 0.30, 0.34))): M['w_' + k] = gl('FE wand ' + k, c, 0.9)
M['welle'] = gl('FE welle bunt', (0.85, 0.30, 0.24), 2.0)
for k, c in (('kalt', (0.10, 0.12, 0.16)), ('warm', (0.32, 0.19, 0.10)), ('pink', (0.22, 0.10, 0.08)), ('gruen', (0.12, 0.13, 0.11))): M['h_' + k] = gl('FE stadt ' + k, c, 0.5)
M.update(
    rumpf=mk('Rumpf schwarzviolett', (0.024, 0.023, 0.025), 0.55, 0.34, var=0.2, streak=0.2, wear=0.4), rumpf2=mk('Rumpf graphit', (0.050, 0.047, 0.046), 0.6, 0.36, var=0.2, streak=0.2, wear=0.5), kante=mk('Rumpf Chrom', (0.42, 0.30, 0.18), 0.95, 0.24, var=0.1),
    lackp=mk('Rumpf pink', (0.085, 0.009, 0.016), 0.35, 0.3, var=0.15, wear=0.4), lackt=mk('Rumpf petrol', (0.012, 0.034, 0.036), 0.35, 0.3, var=0.15, wear=0.4), fuge=mk('Rumpffuge', (0.006, 0.006, 0.010), 0.3, 0.7, grime=False), deck=mk('Decksbelag', (0.040, 0.037, 0.036), 0.3, 0.5, var=0.3),
    grau=mk('Technik grau', (0.080, 0.076, 0.073), 0.6, 0.45, var=0.25), dach=mk('Dachflaeche', (0.032, 0.030, 0.030), 0.4, 0.55, var=0.3), tor=mk('Hangartor', (0.04, 0.042, 0.052), 0.6, 0.45, var=0.3), laub=mk('Laub', (0.03, 0.14, 0.04), 0.0, 0.7, var=0.4), laub2=mk('Laub hell', (0.10, 0.22, 0.04), 0.0, 0.7, var=0.4), schwarz=mk('Schildgrund', (0.008, 0.008, 0.014), 0.2, 0.3, grime=False),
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
WORTE = [('BAR', 'pink'), ('HOTEL', 'cyan'), ('SPIEL', 'amber'), ('BÜHNE', 'pink'), ('ORBIT', 'cyan'), ('KARTEN', 'amber')]; WI = [0]
FAR = ['cyan', 'amber', 'viol', 'cyan', 'pink', 'lime']
def schild_hoch(x, y, z, s, nx=0, ny=1):      # hochkantes Schild an der Hauskante: Buchstaben untereinander, beide Seiten lesbar
    wort, fc = WORTE[WI[0] % len(WORTE)]; WI[0] += 1; g = s; h = len(wort) * g * 0.92 + 1.0; tief = Vector((nx, ny, 0)); q = Vector((ny, -nx, 0)); c = Vector((x, y, z)) + tief * (g * 0.62 + 0.3)
    b = box('Schildkasten', (g * 1.15 if nx else 0.5), (0.5 if nx else g * 1.15), h, c.x, c.y, c.z, M['schwarz'], 0.08); u = tief * (g * 0.62)
    for sg in (-1, 1):
        o = c + q * sg * 0.28; rohr([o + u - Vector((0, 0, h / 2 - 0.2)), o + u + Vector((0, 0, h / 2 - 0.2)), o - u + Vector((0, 0, h / 2 - 0.2)), o - u - Vector((0, 0, h / 2 - 0.2))], 'l_' + fc, 0.07, True)
        for i, ch in enumerate(wort): neon(ch, g * 1.05, o + Vector((0, 0, h / 2 - 0.5 - (i + 0.5) * g * 0.92)), tuple(tief * (1 if (tief.cross(Vector((0, 0, 1))).dot(q * sg) > 0) else -1)), (0, 0, 1), fc, g * 0.035)
    for dz in (-h * 0.3, h * 0.3): p = Vector((x, y, z + dz)); pipe('Schildarm', [p - tief * 0.2, p + tief * 0.5], 0.1, M['kante'], res=0)
R = random.Random(31)
FEIN = {}
def fein(m, x, y, z, a, b, c, dreh=0.0, wz=0.0): FEIN.setdefault(m, []).append((x, y, z, a, b, c, dreh, wz))      # Mitte, Maße, Neigung um X, Drehung um Z; gesammelt zu einem Netz je Material (feinteile)
def grund(x0, x1, w, p=2.6, n=56, xw=0.42):      # geschwungener Grundriss: runde Enden, der Bug spitzer; Umlauf gegen den Uhrzeigersinn
    out = []; m = x0 + (x1 - x0) * (1 - xw)
    for i in range(n):
        t = 2 * PI * i / n; c, sn = math.cos(t), math.sin(t); ex = 2 / p; X = math.copysign(abs(c) ** ex, c); Y = math.copysign(abs(sn) ** ex, sn)
        out.append((m + X * (x1 - m) if X > 0 else m + X * (m - x0), Y * w * (1 if X > 0 else 1 - 0.28 * abs(X) ** 2.2)))
    return out
def versetzt(P, d):      # Umriss um d nach außen
    n = len(P); out = []
    for i in range(n): a, b = Vector(P[i - 1]), Vector(P[(i + 1) % n]); t = (b - a).normalized(); out.append((P[i][0] + t.y * d, P[i][1] - t.x * d))
    return out
def entlang(P, schritt, zu=True):      # Punkte im gleichen Abstand auf dem Umriss: (x, y, Richtung)
    L = []; rest = 0.0; n = len(P)
    for i in range(n if zu else n - 1):
        a, b = Vector(P[i]), Vector(P[(i + 1) % n]); l = (b - a).length; d = (b - a) / max(l, 1e-6); s_ = rest
        while s_ < l: q = a + d * s_; L.append((q.x, q.y, math.atan2(d.y, d.x))); s_ += schritt
        rest = s_ - l
    return L
def geschoss(P, z0, z1, ton, rand_=1.3, relings=True, pfosten=3.0, licht_='n_cyan', lam=0.0):      # ein Geschoss: Glasband, Deckenplatte mit Champagnerkante, Licht darunter, Reling, Pfosten
    prism('Glasband', P, z0, z1 - 0.35, M['h_' + ton], 'Z', 0); A = versetzt(P, rand_); prism('Deckplatte', A, z1 - 0.45, z1 - 0.04, M['rumpf2'], 'Z', 0); prism('Deckbelag', versetzt(P, rand_ - 0.12), z1 - 0.05, z1, M['deck'], 'Z', 0)
    pipe('Deckkante', [(x, y, z1 - 0.2) for x, y in versetzt(P, rand_ + 0.02)], 0.13, M['kante'], res=1, cyclic=True); rohr([(x, y, z1 - 0.52) for x, y in versetzt(P, rand_ - 0.25)], licht_, 0.06, True)
    if relings:
        for h in (0.55, 1.05): pipe('Handlauf', [(x, y, z1 + h) for x, y in versetzt(P, rand_ - 0.12)], 0.035 if h > 1 else 0.018, M['kante'], res=0, cyclic=True)
        for x, y, r in entlang(versetzt(P, rand_ - 0.12), 1.5): fein('kante', x, y, z1 + 0.52, 0.05, 0.05, 1.05, wz=r)
    for x, y, r in entlang(versetzt(P, 0.12), pfosten): fein('kante', x, y, (z0 + z1) / 2 - 0.2, 0.16, 0.30, z1 - z0 - 0.4, wz=r)
    if lam:      # senkrechte Lamellen vor dem Glas
        for x, y, r in entlang(versetzt(P, rand_ * 0.8), lam): fein('rumpf2', x, y, (z0 + z1) / 2 - 0.2, 0.09, 0.55, z1 - z0 - 0.4, wz=r)
def dachgarten(P, z, n, R):      # Kübel, Liegen, Schirme auf einer Terrasse (Punkte innerhalb des Umrisses, außerhalb des nächsten Geschosses)
    for q in range(n):
        x, y, r = R.choice(P); k = R.random()
        if k < 0.42: fein('schwarz', x, y, z + 0.3, 1.5, 0.6, 0.6, wz=r); [fein(R.choice(('laub', 'laub2')), x + R.uniform(-0.5, 0.5), y + R.uniform(-0.15, 0.15), z + 0.75 + R.uniform(0, 0.3), 0.5, 0.45, R.uniform(0.4, 0.9), R.uniform(-0.5, 0.5), R.uniform(0, 3)) for _ in range(5)]
        elif k < 0.7: fein('kante', x, y, z + 0.2, 1.9, 0.62, 0.12, wz=r); fein('f_weiss', x, y, z + 0.29, 1.8, 0.54, 0.07, wz=r) if R.random() < 0.0 else fein('grau', x, y, z + 0.29, 1.8, 0.54, 0.10, wz=r)
        else: fein('kante', x, y, z + 1.2, 0.07, 0.07, 2.4); cyl('Schirm', 1.25, 0.45, x, y, z + 2.5, M['lackp'], 'Z', n=10, bev=0, r2=0.1); fein('grau', x, y, z + 0.7, 0.8, 0.8, 0.08)
def reklame(x, y, z, w, h, s, art_, fc):      # Leuchtwand an einer Längsseite, tief im Rahmen
    box('Reklamerahmen', w + 1.0, 0.7, h + 1.0, x, y, z, M['rumpf2'], 0.1); box('Leuchtwand', w, 0.1, h, x, y + s * 0.38, z, M['w_' + art_], 0)
    for dx in (-1, 1): box('Reklameleiste', 0.22, 0.3, h + 1.0, x + dx * (w / 2 + 0.3), y + s * 0.4, z, M['kante'], 0.04)
    for dz in (-1, 1): box('Reklameleiste', w + 0.8, 0.3, 0.22, x, y + s * 0.4, z + dz * (h / 2 + 0.3), M['kante'], 0.04)
# Hauptkörper: sechs Decks, die sich nach oben zurücknehmen
DECKS = [(-64, 77, 12.4, 10.2, 15.4), (-57, 66, 11.6, 15.4, 18.4), (-50, 60, 10.7, 18.4, 21.4), (-42, 53, 9.6, 21.4, 24.4), (-14, 47, 8.4, 24.4, 27.4), (-8, 39, 7.2, 27.4, 30.4)]
for k, (x0, x1, w, z0, z1) in enumerate(DECKS):
    P = grund(x0, x1, w - 1.3); geschoss(P, z0, z1, ('warm', 'kalt', 'warm', 'kalt', 'warm', 'kalt')[k], 1.3, True, 3.0 if k else 4.2, 'n_pink' if k == 0 else 'n_cyan', 0.0)
    if k < 5:
        N = DECKS[k + 1]; frei = [(x, y, r) for x, y, r in entlang(versetzt(P, 0.1), 1.1) if x > N[1] + 1.0 or x < N[0] - 0.5]; dachgarten([(x + (x0 + x1 - 2 * x) * 0.012, y * R.uniform(0.2, 0.95), r) for x, y, r in frei] or [(0, 0, 0)], z1, 16 if frei else 0, R)
# Pool auf dem Heckdeck
prism('Poolrand', grund(68.0, 74.6, 5.0, 3.0, 40, 0.5), 15.4, 15.75, M['kante'], 'Z', 0); prism('Poolwasser', grund(68.5, 74.1, 4.5, 3.0, 40, 0.5), 15.5, 15.80, M['f_turk'], 'Z', 0)
def ovalturm(x, a, b, z0, stock, ton, dreh=0.0, kr=0.0, licht2='n_cyan'):      # schlanker Turm: ovaler Grundriss, jedes Geschoss mit auskragender Platte, Lamellen, zwei Rippen bis zum Dach
    for i in range(stock):
        t = i / max(1, stock - 1); f = 1 - kr * t * t; P = [(x + math.cos(u) * a * f, math.sin(u) * b * f) for u in [2 * PI * j / 40 for j in range(40)]]
        geschoss(P, z0 + i * 3, z0 + i * 3 + 3, ton if i % 4 else 'warm', 0.55 + 0.35 * (i % 2), False, 1.6, licht2 if i % 3 == 2 else 'n_cyan', 0.8 if i % 4 != 3 else 0.0)
    zt = z0 + stock * 3; f = 1 - kr; prism('Turmdach', [(x + math.cos(u) * a * f * 0.7, math.sin(u) * b * f * 0.7) for u in [2 * PI * j / 32 for j in range(32)]], zt, zt + 1.6, M['rumpf2'], 'Z', 0)
    for q in range(7): fein(R.choice(('grau', 'rumpf2', 'kante')), x + R.uniform(-0.5, 0.5) * a * f, R.uniform(-0.45, 0.45) * b * f, zt + 1.9, R.uniform(0.8, 2.0), R.uniform(0.6, 1.4), R.uniform(0.5, 1.2))
    for s in (-1, 1): pipe('Segelrippe', [(x + s * (a + 5.5 - 5.0 * math.sin(j / 12 * PI / 2) - a * kr * (j / 12) ** 2), 0, z0 - 2 + (zt + 3.5 - z0 + 2) * j / 12) for j in range(13)], 0.38, M['kante'], res=2); rohr([(x + s * (a + 5.9 - 5.0 * math.sin(j / 12 * PI / 2) - a * kr * (j / 12) ** 2), 0, z0 - 2 + (zt + 3.5 - z0 + 2) * j / 12) for j in range(13)], 'n_pink' if licht2 == 'n_pink' else 'n_cyan', 0.09)
    cyl('Antenne', 0.14, 8, x, 0, zt + 5, M['kante'], 'Z', n=8, bev=0, r2=0.03); cyl('Antennenlicht', 0.24, 0.4, x, 0, zt + 9.1, M['p_rot'], 'Z', n=8, bev=0); return zt
ovalturm(-32, 7.6, 5.4, 24.4, 5, 'kalt', kr=0.14); ovalturm(53 - 9, 6.4, 5.0, 27.4, 5, 'kalt', kr=0.16)
for s in (-1, 1):      # Leuchtwände an den Seitentürmen, zwei hochkante Schilder
    reklame(-32, s * 6.7, 32.4, 7.0, 10.5, s, 'ringe', 'cyan'); schild_hoch(-47, s * 10.6, 15.9, 1.5, 0, s); schild_hoch(57.5, s * 10.8, 15.9, 1.5, 0, s)
# Glockenturm in der Mitte: offener Schaft aus vier Trägern, oben der Kranz; die Glocke selbst ist ein Hologramm (feierabend.ts, bei x = 14, Höhe 66)
TX = 14.0; HT = 54.0
ovalturm(TX, 9.4, 6.2, 30.4, 8, 'kalt', kr=0.36, licht2='n_pink')
cyl('Turmkanzel', 3.2, 3.4, TX, 0, HT + 1.2, M['rumpf2'], 'Z', n=28, bev=0.1, r2=6.6); cyl('Kanzelglas', 6.4, 2.6, TX, 0, HT + 4.1, M['h_warm'], 'Z', n=28, bev=0); cyl('Kanzeldach', 7.4, 0.8, TX, 0, HT + 5.7, M['kante'], 'Z', n=28, bev=0.1, r2=6.0); cyl('Strahler', 4.2, 0.3, TX, 0, HT + 6.3, M['f_cyan'], 'Z', n=28, bev=0)
for (rr, z, m, r) in ((7.6, HT + 5.7, 'l_amber', 0.2), (6.9, HT + 2.6, 'n_pink', 0.16), (9.6, HT + 9.0, 'welle', 0.22), (8.4, HT + 14.5, 'n_viol', 0.16)): ring('Kranz', rr, r, (TX, 0, z), (0, 0, 1), M[m], 40)
for q in range(4): t = q * PI / 2 + PI / 4; pipe('Kranzarm', [(TX + math.cos(t) * 6.4, math.sin(t) * 6.4, HT + 5.8), (TX + math.cos(t) * 9.6, math.sin(t) * 9.6, HT + 9.0), (TX + math.cos(t) * 8.4, math.sin(t) * 8.4, HT + 14.5)], 0.16, M['kante'], res=1)
for x0, x1, z in ((-25, 7, 33.0), (21, 38, 36.0)):      # Glasbrücken zwischen den Türmen
    xm, l = (x0 + x1) / 2, x1 - x0; box('Brueckenboden', l, 3.4, 0.35, xm, 0, z, M['rumpf2'], 0.05); box('Brueckenglas', l, 2.8, 2.3, xm, 0, z + 1.35, M['h_warm'], 0); box('Brueckendach', l, 3.4, 0.3, xm, 0, z + 2.6, M['kante'], 0.05)
    for s in (-1, 1): rohr([(x0, s * 1.75, z), (x1, s * 1.75, z)], 'n_cyan', 0.07); [fein('kante', x0 + (i + 0.5) * l / 12, s * 1.45, z + 1.35, 0.1, 0.1, 2.3) for i in range(12)]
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
    x = -90 - q * 4.6; w, z = rand(x); w *= 0.86; rohr([(x, -w, z)] + [(x, -math.cos(t * PI / 12) * w, z + math.sin(t * PI / 12) * w * 0.9) for t in range(1, 12)] + [(x, w, z)], 'n_cyan', 0.13)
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
# ---------- Feinteile der Außenhaut: viele Quader je Material in einem Netz ----------
RF = random.Random(77)
for s in (-1, 1):
    for q in range(230):      # Plattenlagen über Band und Bug, jede eine Spur anders dick
        x = -84 + q * 0.735; w, _ = rand(x, 0.7)
        if -26 < x < 50: continue
        for z, h in ((-2.2, 1.5), (-0.6, 1.5), (1.1, 1.5), (4.0, 1.0)):
            if RF.random() < 0.16: fein(RF.choice(('rumpf2', 'rumpf', 'rumpf2', 'grau')), x, s * (rand(x, 0.7)[0] + 0.02), z, RF.uniform(0.9, 2.8), RF.uniform(0.10, 0.22), h * RF.uniform(0.7, 0.96))
    for q in range(158):      # Bullaugenreihen: Rahmen, warmes Glas
        x = -76 + q * 1.05
        if -26.5 < x < 50.5 and q % 1 == 0: zs = (5.05,)
        else: zs = (5.05, -5.75)
        for z in zs:
            w = rand(x, (z + 14) / 20.0)[0]; fein('kante', x, s * w, z, 0.62, 0.16, 0.46); fein('f_cyan' if RF.random() < 0.72 else 'schwarz', x, s * (w + 0.03), z, 0.46, 0.16, 0.30)
    for q in range(60):      # Kielzone: Kühlrippen, Klappen, Rohre
        x = -36 + q * 1.8; w = rand(x, 0.3)[0]
        if q % 5 < 3:
            for k in range(5): fein('fuge' if k % 2 else 'grau', x + k * 0.3 - 0.6, s * (w * 0.985), -9.2, 0.16, 0.5, 2.6)
        else: fein('rumpf2', x, s * (w * 0.985), -9.2, 1.5, 0.4, 2.4); fein('kante', x, s * (w * 0.985 + 0.2), -8.3, 0.5, 0.1, 0.12)
        fein('kante', x, s * (w * 1.0), -7.2, 1.7, 0.16, 0.10); fein('grau', x, s * (w * 0.97), -11.0, 1.74, 0.5, 0.34)
    for q in range(30):      # Steuerdüsen, Poller, Laternen auf dem Schandeck
        x = -70 + q * 5.0; w, z = rand(x, 1.0); fein('kante', x, s * (w * 0.93 - 0.5), z + 0.35, 0.5, 0.5, 0.7); fein('f_cyan', x, s * (w * 0.93 - 0.5), z + 0.75, 0.34, 0.34, 0.14)
        if q % 4 == 0:
            fein('rumpf2', x + 2, s * rand(x + 2, 0.7)[0], 2.8, 1.8, 0.6, 1.2)
            for dx in (-0.5, 0.5):
                for dz in (-0.28, 0.28): fein('fuge', x + 2 + dx, s * (rand(x + 2, 0.7)[0] + 0.3), 2.8 + dz, 0.5, 0.12, 0.34)
    for q in range(100):      # Reling am Vorschiff und auf der Terrasse
        x = -106 + q * 0.62; w, z = rand(x, 1.0); fein('kante', x, s * w * 0.90, z + 0.55, 0.05, 0.05, 1.1)
    for q in range(16):      # Gondel: Plattenstöße, Lufteinlässe
        x = 35 + q * 1.8
        for t in (0.25, 1.2, 1.94, 2.9, 4.2, 5.2): fein('rumpf2' if q % 2 else 'grau', x, s * 27 + math.cos(t) * 4.22, -8 + math.sin(t) * 4.22, 1.5, 0.2, 1.6, t - PI / 2 + PI / 2)
    for q in range(46):      # Ladenzeile im Sockel: Pfeiler, Markisen, Lampen darüber
        x = -80 + q * 3.35; w = rand(x)[0] * 0.93 - 1.6; fein('kante', x, s * (w + 0.12), 7.9, 0.28, 0.4, 3.7); fein('rumpf2', x + 1.67, s * (w + 0.5), 9.1, 2.7, 1.0, 0.14); fein('f_cyan', x + 1.67, s * (w + 0.75), 9.0, 2.4, 0.12, 0.08)
def feinteile():
    ecken = [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]; fl = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    for m, L in FEIN.items():
        v, f = [], []
        for (x, y, z, a, b, c, d, wz) in L:
            n = len(v); cd, sd = math.cos(d), math.sin(d); cw, sw = math.cos(wz), math.sin(wz)
            for ex, ey, ez in ecken: px, py, pz = ex * a / 2, ey * b / 2, ez * c / 2; qy = py * cd - pz * sd; v.append((x + px * cw - qy * sw, y + px * sw + qy * cw, z + py * sd + pz * cd))
            f += [tuple(n + i for i in q) for q in fl]
        me = bpy.data.meshes.new('Feinteile ' + m); me.from_pydata(v, [], f); me.materials.append(M[m]); link(bpy.data.objects.new('Feinteile ' + m, me))
    print('Feinteile', sum(len(L) for L in FEIN.values()))
feinteile()
# ---------- Vorschau ----------
def licht():
    s = bpy.data.lights.new('Sonne', 'SUN'); s.energy = 2.0; o = bpy.data.objects.new('Sonne', s); C_L.objects.link(o); o.rotation_euler = (math.radians(52), 0, math.radians(-40)); w = SC.world or bpy.data.worlds.new('Welt'); SC.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.03, 0.03, 0.05, 1); bg.inputs[1].default_value = 0.8
licht(); bpy.ops.wm.save_mainfile()
KAM = {'schraeg': ((165, -190, 62), (6, 0, 14), 40), 'seite': ((0, -320, 20), (-8, 0, 18), 45), 'heck': ((190, -60, 20), (60, 0, 6), 40), 'bug': ((-190, -110, 40), (-20, 0, 12), 40), 'nah': ((46, -74, 30), (0, -8, 18), 30)}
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
