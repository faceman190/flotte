# Mauersegler, Waffen (31.12.2026). Nutzer: „mehr Mühe für das Design der Waffen, der Kanonen und der Raketen“ und „was Cooles für die Raketen“.
#   Spulenkanone SK-20: glattes Gehäuse, davor ein polierter Laufmantel; durch schmale Schlitze sieht man Kupferspulen und Glut,
#     vorn eine dreizackige Mündung. „Technik zu“ gilt auch hier: nichts liegt offen.
#     Der ganze Lauf ist ein eigenes Teil (rohr_l, rohr_r) und läuft beim Schuss 17 cm zurück (src/game/segler.ts).
#   Raketenwerfer: spitze Hüllnasen aus zwei Schalen (rkl_a, rkl_i, rkr_a, rkr_i). Sie sind im Flug bündig zu und klappen auf, sobald ein Ziel erfasst ist.
#     Darin je zwei Schwarmraketen SR-5 (fk_l1, fk_l2, fk_r1, fk_r2); verschossene verschwinden.
M['glut'] = mk('Seglerglut', (0.35, 0.75, 1.0), 0, 0.3, var=0, rvar=0, emit=(0.16, 0.55, 1.0), es=2.6, grime=False)
M['spule'] = mk('Spulenkupfer', (0.72, 0.33, 0.14), 1.0, 0.24, var=0.05, rvar=0.05, grime=False)
M['fkweiss'] = mk('Flugkoerper hell', (0.62, 0.63, 0.63), 0.25, 0.32, var=0.03, rvar=0.04, grime=False)
M['nase'] = mk('Huellnase poliert', (0.60, 0.605, 0.615), 1.0, 0.20, var=0.04, rvar=0.04, grime=False)
def lathe(name, prof_, m, n=40):      # Drehkörper um die X-Achse: prof_ = (x, r)
    bm = bmesh.new(); R = [[bm.verts.new((x, r * math.cos(2 * PI * j / n), r * math.sin(2 * PI * j / n))) for j in range(n)] for x, r in prof_]
    for A, B in zip(R, R[1:]):
        for j in range(n): bm.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return mesh_obj(name, bm, [m], True)
def zug(name, stationen, m):      # Körper aus Querschnitten: stationen = (x, [(y, z) …]) mit gleich vielen Punkten, Enden geschlossen
    bm = bmesh.new(); R = [[bm.verts.new((x, y, z)) for y, z in q] for x, q in stationen]; n = len(R[0])
    for A, B in zip(R, R[1:]):
        for j in range(n): bm.faces.new((A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]))
    bm.faces.new(R[0]); bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return mesh_obj(name, bm, [m], True)
def schiene(a, r, d, b):      # Querschnitt einer Schiene bei Winkel a: Abstand r, Dicke d, Breite b, Kanten gebrochen
    f = 0.28 * min(d, b); q = [(-d / 2 + f, -b / 2), (d / 2 - f, -b / 2), (d / 2, -b / 2 + f), (d / 2, b / 2 - f), (d / 2 - f, b / 2), (-d / 2 + f, b / 2), (-d / 2, b / 2 - f), (-d / 2, -b / 2 + f)]
    return [((r + u) * math.cos(a) - v * math.sin(a), (r + u) * math.sin(a) + v * math.cos(a)) for u, v in q]
def kanone(s):
    se = 'l' if s > 0 else 'r'
    gb = weich([0.55, 1.0, 1.6, 2.2, 2.62], [0.012, 0.070, 0.116, 0.122, 0.098], 0.14); go = weich([0.55, 1.0, 1.6, 2.2, 2.62], [-0.15, 0.02, 0.105, 0.114, 0.094], 0.14)
    def quer(x, k=1.0, N=32):
        q = []
        for j in range(N): a = 2 * PI * j / N; ca, sa = math.cos(a), math.sin(a); p = 2 / 2.5; q.append((k * gb(x) * math.copysign(abs(sa) ** p, sa), k * go(x) * abs(ca) ** p if ca > 0 else -0.17 * abs(ca) ** p))
        return q
    with Part('Kanone', T(0, s * KY, KZ), C_WPN):
        zug('Kanonengehaeuse', [(0.55 + 2.07 * i / 48, quer(0.55 + 2.07 * i / 48)) for i in range(49)], M['stahl'])
        zug('Lackband', [(x, quer(x, 1.012)) for x in (2.36, 2.37, 2.40, 2.43, 2.44)], M['gelb'])
        for x in (2.325, 2.475): zug('Bandnaht', [(x - 0.004, quer(x, 1.008)), (x + 0.004, quer(x, 1.008))], M['dunkel'])
        # Rücken: polierter Kiel mit Deckel, davor Kühlschlitze
        zug('Kiel', [(0.98 + 1.28 * i / 24, [(w * (0.020 + 0.012 * math.sin(PI * i / 24)), go(0.98 + 1.28 * i / 24) + h * math.sin(PI * i / 24) ** 0.5 - 0.004) for w, h in ((-1, 0), (-0.8, 0.014), (-0.3, 0.019), (0.3, 0.019), (0.8, 0.014), (1, 0))]) for i in range(1, 24)], M['chrom2'])
        for x in (1.40, 1.86):
            for sy in (1, -1): cyl('Deckelschraube', 0.0085, 0.010, x, sy * 0.055, go(x) - 0.004, M['chrom'], 'Z', n=6, bev=0)
        for sy in (1, -1):
            for k in range(6): x = 1.18 + k * 0.062; ob = box('Kuehllamelle', 0.012, 0.010, 0.085, 0, 0, 0, M['dunkelstahl'], 0.003); ob.matrix_basis = T(x, sy * (gb(x) - 0.001), 0.005) @ RY(0.45)
            # Ladefenster: drei schräge Leuchtstreifen in dunkler Mulde
            box('Fenstermulde', 0.30, 0.006, 0.058, 2.02, sy * (gb(2.02) - 0.0005), 0.010, M['dunkelstahl'], 0.003)
            for k in range(3): ob = box('Ladefenster', 0.070, 0.006, 0.030, 0, 0, 0, M['glut'], 0.002); ob.matrix_basis = T(1.93 + k * 0.09, sy * (gb(2.02) + 0.0026), 0.010) @ Matrix.Shear('XZ', 4, (0.55, 0))
            text('SK-20', 0.040, (1.62 + (0.075 if sy > 0 else -0.075), sy * (gb(1.62) + 0.002), 0.0), (-sy, 0, 0), (0, 0, 1), M['txt'] if 'txt' in M else M['dunkel'], align='LEFT', name='Kanonenschrift')
        # feststehende Hülse vor dem Gehäuse: poliert, mit sechs Leuchtschlitzen
        lathe('Stirnhuelse', [(2.585, 0.060), (2.585, 0.099), (2.60, 0.104), (2.635, 0.104), (2.65, 0.098), (2.655, 0.090), (2.95, 0.082), (2.965, 0.086), (2.985, 0.086), (2.995, 0.081), (2.995, 0.062), (2.70, 0.060)], M['chrom2'], 56)
        for k in range(10): a = 2 * PI * k / 10 + 0.2; cyl('Stirnschraube', 0.0065, 0.008, 2.655, 0.094 * math.cos(a), 0.094 * math.sin(a), M['dunkelstahl'], 'X', n=6, bev=0)
        for k in range(6):
            for nm, l, w, h, r, m in (('Schlitzrahmen', 0.205, 0.026, 0.006, 0.0855, M['dunkelstahl']), ('Leuchtschlitz', 0.180, 0.011, 0.006, 0.0870, M['glut'])):
                ob = box(nm, l, w, h, 0, 0, 0, m, 0.002); ob.matrix_basis = T(2.80, 0, 0) @ RX(2 * PI * k / 6 + PI / 6) @ T(0, 0, r - 0.0005) @ RY(math.radians(1.5))
    with Gruppe('rohr_' + se):
        with Part('Lauf', T(0, s * KY, KZ), C_WPN):
            k_ = weich([2.4, 3.0, 3.8, 4.6, 5.3], [1.06, 1.0, 0.90, 0.80, 0.78], 0.2)
            cyl('Seelenkern', 0.0120, 2.20, 3.80, 0, 0, M['glut'], 'X', n=20, bev=0)
            rc = weich([2.4, 4.55, 4.76, 4.94, 5.10, 5.24], [0.043, 0.043, 0.048, 0.056, 0.047, 0.027], 0.05); rd = weich([2.4, 4.6, 4.95, 5.24], [0.018, 0.018, 0.024, 0.006], 0.05); rb = weich([2.4, 4.6, 4.92, 5.24], [0.030, 0.030, 0.044, 0.008], 0.05)
            xs = [2.45 + 0.35 * i for i in range(6)] + [4.5 + 0.0308 * i for i in range(25)]
            for j in range(3):
                a = PI / 2 + 2 * PI * j / 3; zug('Schiene', [(x, schiene(a, rc(x) * (k_(x) if x < 4.6 else k_(4.6)), rd(x), rb(x))) for x in xs], M['chrom2'])
                ob = box('Zackenglut', 0.15, 0.006, 0.004, 0, 0, 0, M['glut'], 0.001); ob.matrix_basis = T(5.0, 0, 0) @ RX(2 * PI * j / 3) @ T(0, 0, 0.0325)
            for i in range(7):      # Kupferspulen unter dem Mantel, dazwischen Glut
                x = 3.12 + 0.212 * i; k = k_(x); n = 9
                lathe('Wicklung', [(x - 0.058 + 0.116 * q / (3 * n), k * (0.0600 if q % 3 == 1 else 0.0598 if q % 3 == 2 else 0.0545)) for q in range(3 * n + 1)], M['spule'], 24)
                cyl('Spulenglut', 0.0535 * k, 0.074, x + 0.106, 0, 0, M['glut'], 'X', n=24, bev=0)
            # Mantel: schlanker Kegel mit drei Reihen schmaler Schlitze
            NM = 72; XM = sorted(set([2.93, 2.97, 4.60, 4.635] + [round(3.06 + 0.31 * (i + f), 4) for i in range(5) for f in (0.10, 0.90)])); bm = bmesh.new(); G = [[bm.verts.new((x, 0.0665 * k_(x) * math.cos(2 * PI * (j + 0.5) / NM), 0.0665 * k_(x) * math.sin(2 * PI * (j + 0.5) / NM))) for j in range(NM)] for x in XM]
            def schlitz(x, j):      # Reihen bei 30°, 150°, 270°, je fünf Grad-Felder breit, Stege alle 0,31 m
                w = (j + 1) % 24; q = (x - 3.06) / 0.31; return 3.06 < x < 4.57 and w in (6, 7, 8) and 0.10 < q - math.floor(q) < 0.90
            for i in range(len(XM) - 1):
                for j in range(NM):
                    if not schlitz((XM[i] + XM[i + 1]) / 2, j): bm.faces.new((G[i][j], G[i][(j + 1) % NM], G[i + 1][(j + 1) % NM], G[i + 1][j]))
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); aussen(bm, lambda p: Vector((p.x, 0, 0))); ob = mesh_obj('Laufmantel', bm, ['chrom2'], True); so = ob.modifiers.new('Dicke', 'SOLIDIFY'); so.thickness = 0.0045; so.offset = -1.0
            for x in (3.045, 3.665, 4.285): ring('Mantelring', 0.0668 * k_(x), 0.0032, (x, 0, 0), (1, 0, 0), M['stahl'], 44)
            lathe('Muendungskragen', [(4.625, 0.036), (4.625, 0.057), (4.64, 0.064), (4.70, 0.066), (4.735, 0.060), (4.75, 0.050), (4.75, 0.036)], M['stahl'], 48)
            ring('Kragenring', 0.0655, 0.0045, (4.67, 0, 0), (1, 0, 0), M['gelb'], 44)
    gelenk('rohr_' + se, (0, 0, 0), None, 0.0, 'rohr_' + se, 0.0, 1.0, slide=(-0.17, 0, 0))
    ANCH['kanone%d' % s] = Vector((5.24, s * KY, KZ))

def raketenkopf(tag):      # Schwarmrakete im Rohr: fünf Seglerspitzen in einem hellen Mantel mit gelbem Band
    lathe('Fk Mantel', [(-0.16, 0.074), (0.045, 0.074), (0.060, 0.070), (0.064, 0.062), (0.050, 0.060)], M['fkweiss'], 40); cyl('Fk Band', 0.0748, 0.022, 0.012, 0, 0, M['gelb'], 'X', n=40, bev=0.001); cyl('Fk Boden', 0.061, 0.01, 0.045, 0, 0, M['dunkel'], 'X', n=32, bev=0)
    for k in range(5):
        y, z = (0, 0) if k == 0 else (0.038 * math.cos(PI / 4 + k * PI / 2), 0.038 * math.sin(PI / 4 + k * PI / 2)); L = 0.125 if k == 0 else 0.095
        zug('Fk Spitze', [(0.045 + L * e, [(y + 0.0185 * (1 - e ** 1.7) * math.cos(2 * PI * j / 16) + 1e-5, z + 0.0185 * (1 - e ** 1.7) * math.sin(2 * PI * j / 16)) for j in range(16)]) for e in (0, 0.2, 0.4, 0.6, 0.78, 0.9, 0.97)], M['chrom2'])
        ring('Fk Auge', 0.0160, 0.0014, (0.045 + L * 0.40, y, z), (1, 0, 0), M['glut'], 18)
def raketenwerfer(s):
    se = 'l' if s > 0 else 'r'; yc = s * GY; xf = HX_1; CUR[0] = C_WPN; L = 0.66; zm = HZ - 0.03
    zt = min(1.16, GZ - _GR(xf + 0.12) - 0.004); print('MS Werfer: Oberkante', round(zt, 3))
    def rand_(a): p = huelle_pt(xf, a); return Vector((xf, s * p.y, min(p.z, zt)))
    bmf = bmesh.new(); V = [bmf.verts.new(rand_(2 * PI * j / 64)) for j in range(64)]; bmf.faces.new(V); bmf.normal_update()
    if bmf.faces[:][0].normal.x < 0: bmesh.ops.reverse_faces(bmf, faces=bmf.faces[:])
    mesh_obj('Huellenstirn', bmf, ['dunkelstahl'], False)
    for k, dy in ((1, 0.086), (2, -0.086)):
        zz = HZ - 0.068; yk = yc + s * dy
        with Part('Raketenrohr', T(xf, yk, zz) @ Matrix.Scale(0.88, 4), C_WPN):
            lathe('Rohrlippe', [(-0.01, 0.092), (0.030, 0.092), (0.040, 0.088), (0.042, 0.082), (0.036, 0.078), (-0.01, 0.077)], M['chrom2'], 48)
            for j in range(8): a = 2 * PI * j / 8 + 0.39; cyl('Rohrschraube', 0.0045, 0.006, 0.008, 0.0985 * math.cos(a), 0.0985 * math.sin(a), M['chrom'], 'X', n=6, bev=0)
        with Gruppe('fk_%s%d' % (se, k)):
            with Part('Schwarmrakete', T(xf, yk, zz) @ Matrix.Scale(0.88, 4), C_WPN): raketenkopf('fk')
        gelenk('fk_%s%d' % (se, k), (xf, yk, zz), None, 0.0, 'fk', 0.0, 1.0)
    for sg in (1, -1): cyl('Werferlampe', 0.009, 0.012, xf + 0.006, yc, HZ - 0.068 + sg * 0.098, M['l_gelb'], 'X', n=16, bev=0.002)
    # zwei Schalen der Hüllnase; Naht unten und oben, Gelenke an den Seiten
    def P(e, a): r = rand_(a); g = max(0.0, 1 - e * e) ** 0.60; return Vector((xf + 0.004 + L * e, yc + (r.y - yc) * g, zm + (r.z - zm) * g - 0.02 * e * e))
    es = [math.sin(PI / 2 * i / 26) * 0.9995 for i in range(27)]
    for nm, a0, a1, sg in (('a', 0.012, PI - 0.012, 1), ('i', PI + 0.012, 2 * PI - 0.012, -1)):
        tag = 'rk%s_%s' % (se, nm); hy = yc + s * sg * _HB(xf); n = 26
        with Gruppe(tag):
            bm = bmesh.new(); R = [[bm.verts.new(P(e, a0 + (a1 - a0) * j / n)) for j in range(n + 1)] for e in es]
            for A, B in zip(R, R[1:]):
                for j in range(n): bm.faces.new((A[j], A[j + 1], B[j + 1], B[j]))
            aussen(bm, lambda p: Vector((p.x - 0.12, yc, zm))); ob = mesh_obj('Huellnase', bm, ['nase'], True, C_WPN); so = ob.modifiers.new('Dicke', 'SOLIDIFY'); so.thickness = 0.011; so.offset = -1.0
            def band(name, e0, e1, m, lift):
                b = bmesh.new(); q = []
                for i in range(4):
                    e = e0 + (e1 - e0) * i / 3; row = []
                    for j in range(n + 1): p = P(e, a0 + (a1 - a0) * j / n); d = Vector((0.0, p.y - yc, p.z - zm)); row.append(b.verts.new(p + d.normalized() * lift))
                    q.append(row)
                for A, B in zip(q, q[1:]):
                    for j in range(n): b.faces.new((A[j], A[j + 1], B[j + 1], B[j]))
                aussen(b, lambda p: Vector((p.x - 0.12, yc, zm))); mesh_obj(name, b, [m], True, C_WPN)
            band('Nasenband', 0.30, 0.37, M['gelb'], 0.0014); band('Nasennaht', 0.075, 0.083, M['dunkel'], 0.0012); band('Nasennaht', 0.60, 0.607, M['dunkel'], 0.0012)
            for e in (0.10, 0.45): q = P(e, (a0 + a1) / 2); box('Schalenrippe', 0.014, 0.035, 0.13 * (1 - e * e) ** 0.6, q.x, q.y - s * sg * 0.044, zm, M['mittel'], 0.003, None)
        gelenk(tag, (xf, hy, zm), 'Z', s * sg * 1.95, 'rk' + se, 0.0, 1.0)
    ANCH['rakete%d' % s] = Vector((xf + 0.1, yc, HZ - 0.022))

def waffen_kameras():
    for nm, loc, tgt, lens in (('kanone', (6.4, 4.2, 3.35), (3.7, 1.95, 2.48), 60), ('muendung', (6.1, 2.65, 2.75), (4.75, 1.93, 2.5), 62), ('werfer', (5.0, 6.6, 1.25), (2.55, 5.12, 0.98), 55), ('waffen', (9.2, 6.2, 2.9), (2.6, 3.2, 1.9), 48)): cam('P ' + nm, loc, tgt, lens, None)
def werfer_auf(auf=1.0, rueck=0.0):      # für Bilder in Blender
    for g in GELENKE:
        p = PIVOTS.get(g['tag'])
        if p is None: continue
        if g['grp'].startswith('rk'): p.rotation_euler = (0, 0, g['angle'] * auf)
        if g['grp'].startswith('rohr'): p.location = (g['slide'][0] * rueck, 0, 0)
