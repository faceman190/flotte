# Milan: Cockpit für die Ich-Sicht im Flug in Feinausführung (01.12.2026). Ersetzt asset-src/neu/milan/mil_cockpit.py für die Ich-Sicht
# (das Schiffsmodell behält sein grobes Cockpit für den Blick von außen). Wunsch des Nutzers: „Milan cockpit auf neuesten Stand“ (Stand = Würger).
# Eigener Charakter gegenüber dem Würger (leichter Jäger und Schulmaschine der Bastion: Taubengrau, Graphit, Signalorange):
#   - graue Spanten und Stringer statt rotem Fachwerk, dazwischen gesteppte Wandmatten; die Kabine ist breiter als die Kanzelöffnung, die
#     Konsolen liegen unter der Brüstung
#   - geschlossene Instrumententafel: drei Anzeigen mit Tastenrand ringsum, darüber das Kursband, links Fahrwerk, rechts Notinstrumente;
#     darunter eine Mittelkonsole zwischen den Schienbeinen (Waffenanzeige, Funk, Ziffernblock)
#   - Seitenknüppel rechts auf der Konsole mit Armauflage, links zwei Schubhebel (zwei Düsen) mit geteiltem Griff
#   - Blasenkanzel aus den Maßen des Rumpfs (asset-src/neu/milan/mil-kanzel.json): Glas, Bügel, Rahmen, Schienen, Sprengschnur im Scheitel
# Gemeinsame Bausteine (Sitz RS-3, Bedienfelder, Feinbaukasten) kommen aus cp_wuerger.py und cp_fein.py.
import bpy, sys, os, json
B = os.path.dirname(os.path.abspath(__file__))
_g = globals(); _n = _g.get('__name__'); _g['__name__'] = 'cp_wuerger_teile'      # nur die Bausteine, nicht den Hauptteil ausführen
exec(compile(open(os.path.join(B, 'cp_wuerger.py'), encoding='utf-8').read(), os.path.join(B, 'cp_wuerger.py'), 'exec'), _g)
_g['__name__'] = _n
NAME, LAENGE = 'Milan', 15.82
AUGE = Vector((0.0, 2.077, 1.08))     # Bau-Koordinaten; Spiel: (0, 1.08, −2.077)
BODEN = -1.17                         # Boden der Wanne unter dem Auge (vorn 14 cm höher: Fußrampe)
WB = 0.68                             # halbe lichte Breite der Kabine (breiter als die Kanzelöffnung)
ROT, DKL, HELL, ALU = 'Akzent', 'Formteil', 'Formteil hell', 'Formteil alu'      # ROT heißt hier Signalorange (Name aus den gemeinsamen Bausteinen)

# =====================================================================================
# Kanzel: Punkte des Glases aus dem Rumpf-Bausatz (x vorn, y Backbord, z oben) → Bau-Koordinaten (X rechts, Y vorn, Z oben)
# =====================================================================================
MK = json.load(open(os.path.join(B, '..', 'milan', 'mil-kanzel.json'), encoding='utf-8'))
GL = MK['glas']; NK = len(GL[0][1]) - 1; X0, X1 = GL[0][0], GL[-1][0]
KDY, KDZ = -0.283, -2.14              # Y = x + KDY, Z = z + KDZ (Mitte der Hüllbox des Rumpfs)
def kpt(x, th):
    """Punkt auf dem Glas: th = 0 rechts unten … π links unten (zwischen den Stützstellen linear)"""
    x = min(max(x, X0), X1); i = len(GL) - 2; t = 1.0
    for k in range(len(GL) - 1):
        if x <= GL[k + 1][0]: i = k; t = (x - GL[k][0]) / (GL[k + 1][0] - GL[k][0]); break
    a = min(max((PI - th) / PI * NK, 0.0), NK); j = min(int(a), NK - 1); u = a - j
    def P(i, j): return Vector((-GL[i][1][j][0], 0.0, GL[i][1][j][1]))
    p = (P(i, j) * (1 - u) + P(i, j + 1) * u) * (1 - t) + (P(i + 1, j) * (1 - u) + P(i + 1, j + 1) * u) * t
    return Vector((p.x, x + KDY, p.z + KDZ))
def knorm(x, th):
    th = min(max(th, 0.03), PI - 0.03); a = kpt(x, th + 0.03) - kpt(x, th - 0.03); b = kpt(min(x + 0.03, X1), th) - kpt(max(x - 0.03, X0), th)
    n = a.cross(b).normalized(); m = kpt(x, 0.0)
    return -n if n.dot(kpt(x, th) - Vector((0, m.y, m.z))) < 0 else n
RING = [(abs(g[1][0][0]), g[0] + KDY - AUGE.y, g[1][0][1] + KDZ - AUGE.z) for g in GL]      # Unterkante des Glases, bezogen auf das Auge: halbe Breite, y, z
def rand(y):
    """halbe Breite der Kanzelöffnung an der Stelle y (vor dem Auge)"""
    for a, b in zip(RING, RING[1:]):
        if a[1] <= y <= b[1]: t = (y - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * t
    return RING[0][0] if y < RING[0][1] else RING[-1][0]
def dach(y): return sill(y) - 0.045      # Unterseite der Rumpfdecke neben der Kanzel
def wand(y): return WB + 0.02      # Wandkopf (geprüft mit pruefe_rumpf: der Rumpf ist dort überall mindestens 0,75 m breit)
def _zu(bm, ziel=None, hoch=None):
    """Flächen so wenden, dass sie zur Kabine zeigen (ziel: Punkt, zu dem sie schauen; hoch: feste Richtung)"""
    bm.normal_update()
    for f in bm.faces:
        c = f.calc_center_median(); r = Vector(hoch) if hoch else Vector((0, c.y, ziel)) - c
        if f.normal.dot(r) < 0: f.normal_flip()

def kanzel():
    with Platz((0, 0, 0)):
        # Glas: die ganze Blase, an beiden Enden läuft sie auf dem Rumpf aus
        bm = bmesh.new(); R = [[bm.verts.new(kpt(g[0], PI * k / NK)) for k in range(NK + 1)] for g in GL]
        for A, C in zip(R, R[1:]):
            for k in range(NK): bm.faces.new((A[k], A[k + 1], C[k + 1], C[k]))
        for Rr, dx in ((R[0], -0.02), (R[-1], 0.02)):
            m = (Rr[0].co + Rr[-1].co) / 2; tip = bm.verts.new((0, m.y + dx, m.z))
            for k in range(NK): bm.faces.new((tip, Rr[k], Rr[k + 1]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces: f.smooth = True
        _ab(bm, 'Kanzel Glas')
        # Bügel hinter der Frontscheibe und Rahmen hinten: außen das Band wie am Rumpf, innen ein breiterer Flansch mit Steg, Schrauben, Dichtungen
        for bg in MK['bogen']:
            x, b, d = bg['x'], bg['b'], bg['d']; bi = b + 0.034; st = 0.04; k = d * 0.5
            schweif('Rahmen', x, [(-b / 2, d * 0.5), (-b / 2 + k, d), (b / 2 - k, d), (b / 2, d * 0.5), (b / 2, 0.0), (bi / 2, -0.004), (bi / 2, -0.014), (bi / 2 - 0.012, -st),
                                 (-bi / 2 + 0.012, -st), (-bi / 2, -0.014), (-bi / 2, -0.004), (-b / 2, 0.0)], 0.0, PI, 72)
            for su in (-1, 1):
                schweif('Gummi', x + su * (bi / 2 + 0.008), [(-0.008, 0.0), (0.008, 0.0), (0.008, -0.006), (-0.008, -0.006)], 0.03, PI - 0.03, 60)
                for j in range(1, 30):
                    with am_glas(x + su * (bi / 2 - 0.006), PI * j / 30, 0.0135): bolzen((0, 0, 0), 0.0034, 'Y', 'Metall', False, 0.0025)
            for th in (0.12, PI - 0.12):      # Fußstücke am Übergang zur Schiene
                with am_glas(x, th, st - 0.004):
                    block('Rahmen', (0.13, 0.016, bi + 0.06), (0, 0.004, 0), 0.006, 2)
                    for sx in (-1, 1):
                        for sz in (-1, 1): bolzen((sx * 0.048, -0.004, sz * (bi / 2 + 0.016)), 0.0045, 'Y', 'Metall')
        # vorderer Bügel: drei Rückspiegel
        xb = MK['bogen'][0]['x']; auge = Vector(AUGE)
        for th, br in ((PI / 2, 0.16), (PI * 0.32, 0.12), (PI * 0.68, 0.12)):
            p = kpt(xb - 0.03, th) - knorm(xb - 0.03, th) * 0.1; r = (auge + Vector((0, -0.6, 0.05)) - p).normalized(); r = ((auge - p).normalized() + r).normalized()
            zz = Vector((0, 0, 1)); zz = (zz - r * zz.dot(r)).normalized(); xx = zz.cross(r)
            M = Matrix((xx, -r, zz)).transposed().to_4x4(); M.translation = p
            q = kpt(xb, th) - knorm(xb, th) * 0.035; rohr('Metall', [q, p + (q - p).normalized() * 0.012], 0.006, 8)
            with Platz(m=M):
                block(DKL, (br, 0.022, 0.055), (0, 0.004, 0), 0.01, 3); quader('Spiegel', (br - 0.014, 0.002, 0.042), (0, -0.0078, 0), 0.006, 2); kugel('Metall', 0.011, (0, 0.016, 0), 10)
        # Sprengschnur im Scheitel (trennt das Glas beim Ausstieg): dünne Zickzacklinie innen auf der Scheibe
        zz = []; x = 1.95; k = 0
        while x < 3.05: th = PI / 2 + (0.1 if k % 2 else -0.1); zz.append(kpt(x, th) - knorm(x, th) * 0.0035); x += 0.09; k += 1
        rohr('Gummi', zz, 0.0026, 5)
        for x in (1.95, 3.03): zyl('Metall', 0.012, 0.012, kpt(x, PI / 2) - knorm(x, PI / 2) * 0.008, 'Z', 10, 0.002)
        # hinterer Rahmen: Stellzylinder der Haube, zwei Riegel, oranger Haltebügel
        xh = MK['bogen'][1]['x']; top = kpt(xh, PI / 2) - knorm(xh, PI / 2) * 0.05
        rohr('Metall', [top, top + Vector((0, 0.09, -0.16))], 0.02, 12); rohr('Metall blank', [top + Vector((0, 0.09, -0.16)), top + Vector((0, 0.16, -0.3))], 0.012, 10)
        with am_glas(xh, PI / 2, 0.05): block(ALU, (0.09, 0.03, 0.07), (0, -0.01, 0), 0.008, 2); zyl('Metall', 0.01, 0.1, (0, -0.012, 0), 'X', 10)
        for th in (PI * 0.16, PI * 0.84):
            with am_glas(xh, th, 0.05): block('Metall', (0.05, 0.03, 0.08), (0, -0.012, 0.02), 0.008, 2); block('Warngelb', (0.026, 0.012, 0.03), (0, -0.03, 0.03), 0.004, 2)
        xg = xh + 0.2; ga = [kpt(xg, PI / 2 + w) - knorm(xg, PI / 2 + w) * (0.012 if abs(w) > 0.3 else 0.07) for w in (-0.42, -0.3, 0.0, 0.3, 0.42)]
        rohr(ROT, ga, 0.011, 10, rund=0.03)
        for p in (ga[0], ga[-1]): kugel(ALU, 0.016, p, 10)
        # Schienen an der Unterkante, innen eine Stufe mit Dichtwulst und Schrauben
        prof = [(-0.05, -0.03), (0.024, -0.035), (0.034, -0.01), (0.034, 0.04), (0.02, 0.068), (-0.02, 0.078), (-0.036, 0.07), (-0.05, 0.046)]
        for s in (1, -1):
            bm = bmesh.new(); Rr = []; wulst = []; schr = []
            for a, g in enumerate(GL):
                hw = abs(g[1][0][0])
                if hw < 0.3: continue
                x = g[0]; ga_, gb_ = GL[max(a - 1, 0)], GL[min(a + 1, len(GL) - 1)]; dy = (abs(gb_[1][0][0]) - abs(ga_[1][0][0])) / (gb_[0] - ga_[0])
                U = Vector((s, -dy, 0)).normalized(); P = Vector((s * hw, x + KDY, g[1][0][1] + KDZ))
                Rr.append([bm.verts.new(P + U * u + Vector((0, 0, v))) for u, v in prof]); wulst.append(P + U * -0.03 + Vector((0, 0, 0.08)))
                if a % 3 == 0: schr.append((P + U * -0.05 + Vector((0, 0, 0.012)), U))
            k = len(prof)
            for A, C in zip(Rr, Rr[1:]):
                for i in range(k): bm.faces.new((A[i], A[(i + 1) % k], C[(i + 1) % k], C[i]))
            bm.faces.new(Rr[0]); bm.faces.new(Rr[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _ab(bm, 'Rahmen')
            rohr('Gummi', wulst, 0.008, 6)
            for P, U in schr:
                zz = Vector((0, 0, 1)); M = Matrix((U.cross(zz), U, zz)).transposed().to_4x4(); M.translation = P
                with Platz(m=M): bolzen((0, 0, 0), 0.0038, 'Y', 'Metall', False, 0.0025)

def huelle(netze):
    with Platz((0, 0, 0)):
        def aussen(c):
            if abs(c.x) < WB + 0.06 and AUGE.y - 1.0 < c.y < AUGE.y + 1.2 and AUGE.z + BODEN - 0.05 < c.z < AUGE.z - 0.1: return False
            return True
        rumpf_teile(netze, r'^(?!.*(~cp|glas|Kanzelrahmen|Licht|LED|Leuchte)).*', ((-2.2, AUGE.y - 2.0, AUGE.z - 1.6), (2.2, AUGE.y + 3.4, AUGE.z + 0.9)), 'Rumpf innen', innen=aussen)

# =====================================================================================
# Spanten, Wände, Boden
# =====================================================================================
SPY = (-0.5, 0.0, 0.5, 1.04)          # Spanten (y vor dem Auge)
YH, YV = -0.9, 1.1                    # Schott hinter dem Sitz, Stirnwand des Fußraums
def an_wand(s, y, z):
    """Rahmen an der Seitenwand: Fläche X/Z, −Y zeigt in die Kabine, X nach hinten (rechts) bzw. nach vorn (links): Schrift von innen lesbar"""
    return Platz((s * (WB + 0.012), y, z), 0, 0, -90 * s)
def matte(b, h):
    """gesteppte Wandmatte mit Druckknöpfen"""
    block('Stoff fein', (b, 0.02, h), (0, -0.004, 0), 0.012, 3)
    for k in range(1, int(b / 0.1)): quader('Fuge', (0.002, 0.0015, h - 0.03), (-b / 2 + k * b / int(b / 0.1), -0.0145, 0), 0)
    for sx in (-1, 1):
        for sz in (-1, 1): zyl('Metall', 0.0055, 0.004, (sx * (b / 2 - 0.025), -0.015, sz * (h / 2 - 0.022)), 'Y', 10, 0.001)

def tragwerk():
    with Platz(AUGE):
        zu = BODEN + 0.3
        for s in (-1, 1):
            xw = s * (WB + 0.02); xa = s * (WB - 0.012); ach = 'X' if s < 0 else '-X'
            # Haut: Fußschräge, Wand, Decke unter der Brüstung bis an die Schiene
            ys = [YH + (YV - YH) * i / 24 for i in range(25)]; bm = bmesh.new()
            Q = [[bm.verts.new(p) for p in ((s * 0.5, y, BODEN), (xw, y, zu), (s * min(WB + 0.02, wand(y)), y, dach(y) - 0.045), (s * (rand(y) - 0.045), y, dach(y) + 0.012))] for y in ys]
            for A, C in zip(Q, Q[1:]):
                for i in range(3): bm.faces.new((A[i], A[i + 1], C[i + 1], C[i]))
            _zu(bm, -0.62); _ab(bm, 'Verkleidung')
            # Spanten mit Kopfblech, Stringer unten (gefräst) und oben (schmal), Lichtleiste unter der Brüstung
            for y in SPY:
                traeger(ALU, (xa, y, zu), (xa, y, dach(y) - 0.012), 0.045, 0.06, 0)
                knoten((xa - s * 0.03, y, dach(y) - 0.062), 0.085, ach, ALU); knoten((xa - s * 0.03, y, zu), 0.085, ach, ALU)
            for ya, yb in zip(SPY, SPY[1:]):
                traeger(ALU, (xa, ya, zu), (xa, yb, zu), 0.042, 0.06, 2)
                balken(ALU, (s * (WB - 0.004), ya + 0.03, dach(ya) - 0.03), (s * (WB - 0.004), yb - 0.03, dach(yb) - 0.03), 0.02, 0.026, 0.004, 2)
            lichtleiste('Licht Kalt', (s * (WB - 0.03), -0.46, dach(-0.46) - 0.008), (s * (WB - 0.03), -0.04, dach(-0.04) - 0.008), 0.006, 0.004)
            lichtleiste('Licht Kalt', (s * (WB - 0.03), 0.04, dach(0.04) - 0.008), (s * (WB - 0.03), 0.46, dach(0.46) - 0.008), 0.006, 0.004)
            lichtleiste('Licht Warm', (s * 0.47, -0.8, BODEN + 0.03), (s * 0.47, 0.42, BODEN + 0.03), 0.006, 0.004)
            # Gerätekästen unter den Konsolen, Leitungen am unteren Stringer
            for y, l in ((-0.26, 0.4), (0.28, 0.36)):
                block(DKL, (0.17, l, 0.26), (s * (WB - 0.075), y, BODEN + 0.44), 0.012, 2)
                for dy in (-l / 2 + 0.05, l / 2 - 0.05): zyl('Metall', 0.012, 0.03, (s * (WB - 0.17), y + dy, BODEN + 0.47), 'X', 12, 0.002)
            kabelbaum([(s * (WB - 0.03), -0.84, zu + 0.07), (s * (WB - 0.03), -0.5, zu + 0.07), (s * (WB - 0.03), 0.0, zu + 0.07), (s * (WB - 0.03), 0.5, zu + 0.07), (s * (WB - 0.03), 1.0, zu + 0.07)], 3)
            # Matte im vorderen Fach neben der Tafel
            zo = min(dach(SPY[2]), dach(SPY[3])) - 0.05; zn = ZO + 0.12
            with an_wand(s, (SPY[2] + SPY[3]) / 2, (zo + zn) / 2): matte(SPY[3] - SPY[2] - 0.09, zo - zn)
        # ---- linke Wand: Notentriegelung der Kanzel (hinten), Kanzelhebel (vorn) ----
        zo = min(dach(SPY[0]), dach(SPY[1])) - 0.045; zn = ZO + 0.035; zm = (zo + zn) / 2; hh = zo - zn
        with an_wand(-1, -0.25, zm):
            block(HELL, (0.4, 0.012, hh), (0, -0.006, 0), 0.006, 2)
            for sx in (-1, 1):
                for sz in (-1, 1): verschluss(sx * 0.187, sz * (hh / 2 - 0.012))
            with Platz((0, -0.012, 0)):
                aufkleber('leiste', 0.26, (0.05, 0, hh / 2 - 0.024), hub=0.0007)
                zyl('Fuge', 0.034, 0.0016, (-0.13, -0.0008, -0.012), 'Y', 24); griff_t(-0.13, -0.012, 0.062)
                aufkleber('pfeil_gelb', 0.022, (-0.06, 0, -0.03), hub=0.0007); aufkleber('n3', 0.022, (0.16, 0, -0.03), hub=0.0007)
                kipp(0.05, -0.03, True); kipp(0.09, -0.03, True, oben=False)
        zo = min(dach(SPY[1]), dach(SPY[2])) - 0.045; zm = (zo + zn) / 2; hh = zo - zn
        with an_wand(-1, 0.25, zm):
            block(HELL, (0.4, 0.012, hh), (0, -0.006, 0), 0.006, 2)
            for sx in (-1, 1):
                for sz in (-1, 1): verschluss(sx * 0.187, sz * (hh / 2 - 0.012))
            with Platz((0, -0.012, 0)):
                aufkleber('l_kanzel', 0.07, (0.135, 0, hh / 2 - 0.016), hub=0.0007)
                langloch((-0.02, -0.0004, -0.012), 0.24, 0.014, 'X')
                for x, t in ((-0.13, 'AUF'), (0.09, 'ZU')): quader('Schrift', (0.002, 0.0006, 0.02), (x, -0.0003, -0.012), 0)
                balken('Metall', (-0.1, 0.0, -0.012), (-0.1, -0.05, -0.006), 0.014, 0.008, 0.002, 1)
                koerper(ROT, [(-0.036, -0.1, -0.058, 0.014, 0.012), (-0.03, -0.1, -0.058, 0.02, 0.017), (0.03, -0.1, -0.058, 0.02, 0.017), (0.036, -0.1, -0.058, 0.014, 0.012)], 14, 2.6)
                for k in range(4): zyl('Gummi', 0.0205, 0.005, (-0.1, -0.058, -0.021 + k * 0.014), 'Z', 14, 0.001)
        # ---- rechte Wand: Sicherungsfeld (hinten), Sauerstoffanschluss und Leselampe (vorn) ----
        zo = min(dach(SPY[0]), dach(SPY[1])) - 0.045; zm = (zo + zn) / 2; hh = zo - zn
        with an_wand(1, -0.25, zm):
            frontplatte(0.4, hh, 'l_sicherungen', None, HELL, 0.012)
            with Platz((0, -0.012, 0)):
                for j in range(2):
                    quader('Schrift', (0.3, 0.0006, 0.001), (-0.035, -0.0003, 0.0 - j * 0.032), 0)
                    for i in range(11): sicherung(-0.172 + i * 0.0275, 0.013 - j * 0.032, (i, j) in ((3, 0), (8, 1)))
                kipp(0.15, 0.008, True); kipp(0.175, 0.008, True, oben=False); aufkleber('aus_ein', 0.01, (0.1625, 0, -0.03), hub=0.0007)
        zo = min(dach(SPY[1]), dach(SPY[2])) - 0.05; zm = (zo + zn + 0.01) / 2; hh = zo - zn - 0.01
        with an_wand(1, 0.25, zm):
            matte(0.4, hh)
            with Platz((0.1, -0.016, 0)):
                zyl(ALU, 0.03, 0.012, (0, -0.004, 0), 'Y', 24, 0.003); zyl('Metall', 0.02, 0.03, (0, -0.02, 0), 'Y', 18, 0.003); zyl('Gummi', 0.014, 0.012, (0, -0.038, 0), 'Y', 14, 0.002)
                aufkleber('schild_o2', 0.085, (0.1, 0.0, 0.0), hub=0.0012)
            with Platz((-0.13, -0.016, 0.0)):      # Leselampe am Schwanenhals
                zyl(ALU, 0.016, 0.01, (0, -0.004, 0), 'Y', 16, 0.002); rohr('Metall', [(0, -0.008, 0), (0, -0.05, 0.012), (-0.03, -0.085, 0.0)], 0.005, 8, rund=0.03)
                zyl(DKL, 0.016, 0.034, (-0.036, -0.094, -0.004), 'X', 14, 0.004, 0.011, 0, 0, 30); quader('Licht Warm', (0.002, 0.016, 0.016), (-0.052, -0.103, -0.004), 0, rz=30)
        # ---- Schott hinter dem Sitz: Spanten, Matten mit Zeichen, Feuerlöscher rechts, Notpaket links ----
        quader('Verkleidung', (2 * WB + 0.1, 0.02, 1.2), (0, YH - 0.01, BODEN + 0.58), 0)
        with Platz((0, YH, 0), 0, 0, 180):
            for sx in (-1, 1):
                traeger(ALU, (sx * 0.36, -0.02, BODEN + 0.02), (sx * 0.36, -0.02, dach(YH) - 0.02), 0.045, 0.05, 0)
                with Platz((sx * 0.52, -0.004, BODEN + 0.68)): matte(0.22, 0.34)
            traeger(ALU, (-WB, -0.02, BODEN + 0.3), (WB, -0.02, BODEN + 0.3), 0.045, 0.05, 4)
            with Platz((0, -0.004, BODEN + 0.62)): matte(0.56, 0.3)
            aufkleber('bastion_gross', 0.15, (0, -0.0195, BODEN + 0.62)); aufkleber('text2', 0.18, (0.52, -0.0195, BODEN + 0.7)); aufkleber('gefahr', 0.07, (-0.52, -0.0195, BODEN + 0.74))
            with Platz((-0.54, -0.07, BODEN + 0.32)):      # Feuerlöscher (im Bild rechts, weil das Schott nach vorn schaut)
                zyl(ROT, 0.05, 0.3, (0, 0, 0), 'Z', 22, 0.012); zyl('Metall', 0.022, 0.05, (0, 0, 0.17), 'Z', 14, 0.004); block(DKL, (0.05, 0.03, 0.02), (0, -0.02, 0.2), 0.004, 2)
                rohr('Gummi', [(0.02, 0, 0.19), (0.05, 0, 0.16), (0.055, 0, 0.02)], 0.007, 8, rund=0.02)
                for z in (-0.08, 0.08): zyl('Metall', 0.053, 0.018, (0, 0, z), 'Z', 22, 0.002); block('Metall', (0.02, 0.07, 0.018), (0, 0.04, z), 0.003, 1)
                aufkleber('warn', 0.04, (0, -0.0508, 0.0))
            with Platz((0.54, -0.05, BODEN + 0.3)):        # Notpaket
                block(HELL, (0.2, 0.09, 0.24), (0, 0, 0), 0.014, 3); block('Gummi', (0.205, 0.094, 0.03), (0, 0, 0.04), 0.004, 1)
                block('Metall', (0.04, 0.012, 0.035), (0, -0.05, 0.04), 0.003, 1); aufkleber('rettung', 0.13, (0, -0.0458, -0.05))
        # Deck unter dem Glas hinter dem Schott
        bm = bmesh.new(); ys = [RING[0][1] - 0.02] + [YH - 0.11 + 0.03 * i for i in range(5)]
        Q = [[bm.verts.new((sx * max(0.01, rand(y) - 0.03), y, sill(y) - 0.03)) for sx in (-1, 1)] for y in ys]
        for A, C in zip(Q, Q[1:]): bm.faces.new((A[0], A[1], C[1], C[0]))
        _zu(bm, hoch=(0, 0, 1)); _ab(bm, 'Verkleidung')
        # ---- Boden: Trittplatten, Rampe zum Fußraum, Pedale, Stirnwand ----
        quader('Rumpf innen', (1.5, 2.1, 0.02), (0, 0.1, BODEN - 0.01), 0)
        for k in range(7): block(HELL, (0.36, 0.05, 0.012), (0, -0.14 + k * 0.085, BODEN + 0.012), 0.004, 1)
        for s in (-1, 1):
            platten(DKL, (s * 0.2, YH, BODEN), (s * 0.5, YH, BODEN), (s * 0.5, 0.44, BODEN), (s * 0.2, 0.44, BODEN), 1, 4, 0.014, 0.006, 0.004) if s > 0 else \
                platten(DKL, (s * 0.5, YH, BODEN), (s * 0.2, YH, BODEN), (s * 0.2, 0.44, BODEN), (s * 0.5, 0.44, BODEN), 1, 4, 0.014, 0.006, 0.004)
        wr = math.degrees(math.atan2(0.14, 0.35)); lr = math.hypot(0.14, 0.35)
        with Platz((0, 0.44, BODEN), wr, 0, 0):
            quader(DKL, (1.0, lr, 0.02), (0, lr / 2, 0.0), 0.004)
            for k in range(6): block(HELL, (0.6, 0.022, 0.008), (0, 0.04 + k * 0.058, 0.012), 0.003, 1)
        quader(DKL, (1.0, 0.34, 0.02), (0, 0.95, BODEN + 0.13), 0.004)
        quader('Verkleidung', (2 * WB + 0.1, 0.02, 1.0), (0, YV, BODEN + 0.5), 0)
        for s in (-1, 1):
            with Platz((s * 0.15, 0.92, BODEN + 0.2), -62, 0, 0):
                block('Metall', (0.03, 0.022, 0.26), (0, 0.03, 0.05), 0.005, 2)
                profil(DKL, [(-0.055, -0.07), (0.055, -0.07), (0.062, 0.06), (0.04, 0.085), (-0.04, 0.085), (-0.062, 0.06)], 0.022, (0, 0.0, 0.1), 0.006, 2, achse='Y')
                for k in range(6): block('Gummi', (0.1, 0.005, 0.01), (0, -0.0125, 0.045 + k * 0.022), 0.002, 1)
                zyl('Metall blank', 0.012, 0.13, (0, 0.03, -0.07), 'X', 12, 0.002)

# =====================================================================================
# Anzeigen und Instrumententafel
# =====================================================================================
def mfd(art, b, h, ort, rz=0.0, nx=5, nz=4, r=0.032):
    """Mehrzweckanzeige: flache Blende mit runden Ecken, Tasten an allen vier Seiten mit Strichmarken, Rahmenlippe um das Glas"""
    with Platz(ort, 0, 0, rz):
        gb, gh = b + 2 * r, h + 2 * r
        block(DKL, (gb * 0.92, 0.07, gh * 0.9), (0, 0.045, 0), 0.01, 2)
        block('Fuge', (gb + 0.006, 0.004, gh + 0.006), (0, 0.011, 0), 0.012, 1)
        block('Formteil matt', (gb, 0.018, gh), (0, 0.0, 0), 0.012, 3)
        for sz in (-1, 1): block('Formteil matt', (b + 0.016, 0.006, 0.005), (0, -0.0105, sz * (h / 2 + 0.0045)), 0.0015, 1)
        for sx in (-1, 1): block('Formteil matt', (0.005, 0.006, h + 0.016), (sx * (b / 2 + 0.0045), -0.0105, 0), 0.0015, 1)
        quader('Schirmglas', (b + 0.004, 0.004, h + 0.004), (0, -0.0075, 0), 0)
        flaeche('Schirm ' + art, [(-b / 2, -0.0098, -h / 2), (b / 2, -0.0098, -h / 2), (b / 2, -0.0098, h / 2), (-b / 2, -0.0098, h / 2)], uv=True)
        for k in range(nx):
            x = -b / 2 + b * (k + 0.5) / nx
            for z in (h / 2 + r * 0.6, -h / 2 - r * 0.6):
                block('Taste', (b / nx * 0.58, 0.008, 0.012), (x, -0.011, z), 0.002, 1); quader('Schrift', (0.0012, 0.0006, 0.004), (x, -0.0093, z - math.copysign(0.0095, z)), 0)
        for k in range(nz):
            z = -h / 2 + h * (k + 0.5) / nz
            for x in (b / 2 + r * 0.6, -b / 2 - r * 0.6):
                block('Taste', (0.012, 0.008, h / nz * 0.58), (x, -0.011, z), 0.002, 1); quader('Schrift', (0.004, 0.0006, 0.0012), (x - math.copysign(0.0095, x), -0.0093, z), 0)
        for sx in (-1, 1):
            for sz in (-1, 1): bolzen((sx * (gb / 2 - 0.009), -0.009, sz * (gh / 2 - 0.009)), 0.003, 'Y', 'Metall', False, 0.002)

def instrumente():
    with Platz(AUGE):
        yf, zt, zu = 0.66, -0.17, -0.66
        # Träger und gepolsterter Blendschutz mit Wulst, darunter die Lichtleiste der Tafel
        profil(DKL, [(-0.52, zu), (0.52, zu), (0.54, zu + 0.16), (0.52, zt - 0.02), (0.46, zt + 0.02), (-0.46, zt + 0.02), (-0.52, zt - 0.02), (-0.54, zu + 0.16)], 0.32, (0, yf + 0.2, 0), 0.016, 3, achse='Y')
        kante = [(-0.53, yf - 0.06), (-0.4, yf - 0.125), (-0.2, yf - 0.15), (0.2, yf - 0.15), (0.4, yf - 0.125), (0.53, yf - 0.06)]
        profil('Stoff fein', kante + [(0.53, yf + 0.21), (-0.53, yf + 0.21)], 0.05, (0, 0, zt + 0.022), 0.018, 3, achse='Z')
        rohr('Gummi', [(x, y - 0.004, zt + 0.02) for x, y in kante], 0.014, 10, rund=0.08)
        for sx in (-1, 1): rohr('Fuge', [(sx * 0.48, yf - 0.07, zt + 0.0478), (sx * 0.36, yf - 0.1, zt + 0.0478), (sx * 0.19, yf - 0.115, zt + 0.0478), (0, yf - 0.115, zt + 0.0478)], 0.0018, 5)      # Steppnaht
        for sx in (-1, 1): block(ALU, (0.03, 0.3, 0.012), (sx * 0.5, yf + 0.03, zt + 0.049), 0.004, 2); bolzenreihe((sx * 0.5, yf - 0.09, zt + 0.055), (sx * 0.5, yf + 0.15, zt + 0.055), 3, 0.004, 'Z')
        lichtleiste('Licht Kalt', (-0.46, yf - 0.1, zt - 0.006), (0.46, yf - 0.1, zt - 0.006), 0.004, 0.003)
        with Platz((0, yf, (zt + zu) / 2), -14, 0, 0):
            H = zt - zu - 0.04
            block(DKL, (1.0, 0.012, H), (0, 0.05, 0), 0.008, 2)
            block(HELL, (1.0, 0.01, H), (0, 0.016, 0), 0.006, 2)      # geschlossene Tafel, darauf die Geräte
            for x in (-0.195, 0.195): quader('Fuge', (0.003, 0.002, H - 0.02), (x, 0.0105, 0), 0)
            for sx in (-1, 1): bolzenreihe((sx * 0.485, 0.011, -H / 2 + 0.02), (sx * 0.485, 0.011, H / 2 - 0.02), 6, 0.004)
            bolzenreihe((-0.4, 0.011, -H / 2 + 0.012), (0.4, 0.011, -H / 2 + 0.012), 9, 0.004)
            # oben: Kursband in der Mitte, links Melderfeld mit Hauptwarnung, rechts Kabinenhöhe und Melder
            with Platz((0, 0.0, 0.18)):
                block('Formteil matt', (0.31, 0.016, 0.082), (0, 0.004, 0), 0.008, 2); quader('Schirmglas', (0.274, 0.004, 0.0715), (0, -0.003, 0), 0)
                flaeche('Schirm Band', [(-0.135, -0.0054, -0.03375), (0.135, -0.0054, -0.03375), (0.135, -0.0054, 0.03375), (-0.135, -0.0054, 0.03375)], uv=True)
                for sx in (-1, 1): bolzen((sx * 0.147, -0.004, 0.032), 0.003, 'Y', 'Metall', False, 0.002); bolzen((sx * 0.147, -0.004, -0.032), 0.003, 'Y', 'Metall', False, 0.002)
            with Platz((0, 0.011, 0)):
                for j in range(2):
                    for i in range(4): melder(-0.455 + i * 0.052, 0.198 - j * 0.028, (('Licht Rot', HELL, 'Licht Warm', HELL), (HELL, 'Licht Gruen', HELL, 'Licht Warm'))[j][i], 0.04, 0.016)
                    for i in range(3): melder(0.35 + i * 0.052, 0.198 - j * 0.028, ((HELL, 'Licht Gruen', HELL), ('Licht Warm', HELL, 'Licht Rot'))[j][i], 0.04, 0.016)
                leuchttaste(-0.215, 0.184, 0.032, 0.032, 'Licht Warm'); uhr(0.26, 0.184, 0.034, 'uhr_druck', 20.0)
                # unten: Fahrwerk links, Drehgeber und Typenschild in der Mitte, Notinstrumente rechts
                zl = -0.165
                with Platz((-0.345, 0, zl)), bedienfeld(0.25, 0.1, 'l_fahrwerk', None):
                    block(ALU, (0.03, 0.004, 0.07), (-0.085, -0.002, -0.008), 0.003, 1); langloch((-0.085, -0.0042, -0.008), 0.05, 0.012, 'Z')
                    rohr('Metall', [(-0.085, -0.002, 0.008), (-0.085, -0.05, 0.014)], 0.004, 8)
                    zyl(ROT, 0.019, 0.016, (-0.085, -0.056, 0.015), 'X', 18, 0.005); zyl(ALU, 0.01, 0.018, (-0.085, -0.056, 0.015), 'X', 12, 0.002)
                    for x, z in ((0.0, 0.004), (-0.027, -0.026), (0.027, -0.026)): leuchttaste(x, z, 0.022, 0.016, 'Licht Gruen')
                    aufkleber('l_bremse', 0.06, (0.085, 0, 0.012), hub=0.0007); kipp(0.085, -0.022, True)
                for k, x in enumerate((-0.12, -0.04, 0.04, 0.12)): drehgeber((x, 0.0, zl + 0.012), 0.02 if k in (1, 2) else 0.016, 'Licht Warm' if k in (1, 2) else 'Licht Kalt')
                aufkleber('typ_ml', 0.13, (0, 0, zl - 0.042), hub=0.0008)
                with Platz((0.345, 0, zl)), bedienfeld(0.25, 0.1, None, None):
                    uhr(-0.075, -0.002, 0.036, 'uhr_temp', 25.0); uhr(0.01, -0.002, 0.036, 'uhr_o2', -40.0)
                    aufkleber('aus_ein', 0.01, (0.068, 0, -0.004), hub=0.0007); kipp(0.085, -0.004); kipp(0.108, -0.004, oben=False)
            # Mitte: drei Anzeigen mit Tastenrand
            z0 = 0.02
            mfd('Systeme', 0.185, 0.13, (-0.335, -0.006, z0), 6); mfd('Lage', 0.26, 0.153, (0.0, -0.006, z0)); mfd('Ziel', 0.185, 0.13, (0.335, -0.006, z0), -6)
        # Mittelkonsole zwischen den Schienbeinen: Waffenanzeige, Funkzeile, Ziffernblock
        with Platz((0, 0.5, -0.746), -45, 0, 0):
            block(DKL, (0.19, 0.1, 0.3), (0, 0.056, 0), 0.012, 2); block(HELL, (0.182, 0.01, 0.292), (0, 0.005, 0), 0.006, 2)
            for sx in (-1, 1): bolzenreihe((sx * 0.083, 0.0, -0.13), (sx * 0.083, 0.0, 0.13), 4, 0.0035)
            mfd('Waffen', 0.12, 0.0844, (0, -0.008, 0.083), 0, 4, 3, 0.02)
            block('Formteil matt', (0.136, 0.008, 0.056), (0, -0.001, -0.022), 0.004, 2); quader('Schirmglas', (0.118, 0.004, 0.042), (0, -0.0045, -0.022), 0); flaeche('Schirm Funk', [(-0.0552, -0.007, -0.045), (0.0552, -0.007, -0.045), (0.0552, -0.007, 0.001), (-0.0552, -0.007, 0.001)], uv=True)
            for i in range(4):
                for j in range(3): block('Taste' if i < 3 else 'Formteil alu', (0.028, 0.008, 0.02), (-0.054 + i * 0.036, -0.004, -0.072 - j * 0.026), 0.003, 1)
            quader('Licht Gruen', (0.012, 0.0008, 0.003), (0.054, -0.0085, -0.098), 0)
        # HUD: Projektor im Blendschutz, Sichtscheibe an zwei Armen
        block(DKL, (0.26, 0.15, 0.05), (0, yf + 0.03, zt + 0.07), 0.014, 3); zyl('Schirmglas', 0.045, 0.006, (0, yf + 0.03, zt + 0.096), 'Z', 24)
        zyl(ALU, 0.052, 0.006, (0, yf + 0.03, zt + 0.094), 'Z', 24, 0.002)
        with Platz((0, yf + 0.085, zt + 0.092), 30, 0, 0):
            for sx in (-1, 1): balken('Metall', (sx * 0.155, 0, -0.01), (sx * 0.155, 0, 0.2), 0.012, 0.016, 0.003, 2); zyl(ALU, 0.011, 0.02, (sx * 0.155, 0, 0.0), 'X', 12, 0.002)
            balken('Metall', (-0.155, 0, 0.2), (0.155, 0, 0.2), 0.012, 0.016, 0.003, 2)
            flaeche('Glas', [(-0.149, 0.0, 0.008), (0.149, 0.0, 0.008), (0.149, 0.0, 0.194), (-0.149, 0.0, 0.194)])
            flaeche('Schirm Holo', [(-0.135, -0.002, 0.056), (0.135, -0.002, 0.056), (0.135, -0.002, 0.146), (-0.135, -0.002, 0.146)], uv=True)
        # Deck unter der Scheibe bis zur Spitze der Kanzel; Mittelrippe, Notkompass, Lüftungslamellen
        ya = yf + 0.2; ytip = RING[-1][1] + 0.02; n = 18; bm = bmesh.new(); Q = []
        for i in range(n + 1):
            y = ya + (ytip - ya) * i / n; t = min(1.0, (y - ya) / 0.2); t = t * t * (3 - 2 * t); w = max(0.012, 0.53 * (1 - t) + (rand(y) - 0.04) * t)
            Q.append([bm.verts.new((w * k / 4, y, (zt + 0.03 - abs(w * k / 4) * 0.1) * (1 - t) + (sill(y) - 0.035 + 0.03 * (1 - (k / 4) ** 2)) * t)) for k in range(-4, 5)])
        for A, C in zip(Q, Q[1:]):
            for k in range(8): bm.faces.new((A[k], A[k + 1], C[k + 1], C[k]))
        _zu(bm, hoch=(0, 0, 1))
        for f in bm.faces: f.smooth = True
        _ab(bm, 'Verkleidung')
        for y0, y1 in ((ya + 0.12, 1.6), (1.95, 2.3)):
            balken(DKL, (0, y0, sill(y0) + 0.0), (0, y1, sill(y1) + 0.0), 0.07, 0.02, 0.006, 2)
        with Platz((0, 1.3, sill(1.3) + 0.012)):
            block(DKL, (0.1, 0.1, 0.05), (0, 0, 0.022), 0.012, 3); kugel('Schirmglas', 0.038, (0, -0.01, 0.055), 16); zyl(ALU, 0.04, 0.008, (0, -0.01, 0.05), 'Z', 20, 0.002)
            quader('Licht Warm', (0.03, 0.001, 0.004), (0, -0.0505, 0.022), 0)
        for s in (-1, 1):
            for k in range(6): block('Metall', (0.16, 0.012, 0.004), (s * 0.3, ya + 0.14 + k * 0.04, sill(ya + 0.14 + k * 0.04) + 0.0 - 0.004), 0.0015, 1)

# =====================================================================================
# Seitenkonsolen: links zwei Schubhebel, rechts Seitenknüppel mit Armauflage
# =====================================================================================
KB, KX, ZO = 0.198, 0.55, -0.5
KY0, KY1, KYR, KW = -0.56, 0.665, 0.40, 18.0
PD = 0.006

def konsole_m(s):
    """Seitenkonsole unter der Brüstung: Wanne an den Spanten, vorn zum Piloten ansteigend; Rahmen in Taubengrau, dazwischen die Bedienfelder"""
    cx = s * KX; xi = cx - s * KB / 2; xa = cx + s * KB / 2; h = KB / 2
    L = (KY1 - KYR) / math.cos(math.radians(KW)); dz = (KY1 - KYR) * math.tan(math.radians(KW))
    profil(DKL, [(-s * h, 0.0), (-s * h, -0.05), (-s * (h - 0.07), -0.13), (s * h, -0.13), (s * h, 0.0)], KY1 - KY0, (cx, (KY0 + KY1) / 2, ZO - PD), 0.008, 2, achse='Y')
    profil(DKL, [(KYR - 0.004, -0.04), (KY1, -0.04), (KY1, dz), (KYR - 0.004, 0.0)], KB, (cx, 0, ZO - PD), 0.006, 2, achse='X')
    for sx in (-1, 1):
        x = cx + sx * (h - 0.007)
        balken(ALU, (x, KY0, ZO - 0.002), (x, KYR + 0.002, ZO - 0.002), 0.014, 0.018, 0.005, 2)
        with Platz((0, KYR, ZO - PD), KW, 0, 0): balken(ALU, (x, -0.002, 0.004), (x, L, 0.004), 0.014, 0.018, 0.005, 2)
    block(ALU, (KB, 0.016, 0.02), (cx, KY0 + 0.004, ZO - 0.003), 0.006, 2)
    with Platz((0, KYR, ZO - PD), KW, 0, 0): block(ALU, (KB, 0.016, 0.02), (cx, L - 0.004, 0.003), 0.006, 2)
    for y in (KY0 + 0.012, KYR - 0.02, 0.1, -0.24): bolzen((cx - s * (h - 0.007), y, ZO + 0.007), 0.0035, 'Z', 'Metall', False, 0.002); bolzen((cx + s * (h - 0.007), y, ZO + 0.007), 0.0035, 'Z', 'Metall', False, 0.002)
    for y, hz in ((SPY[0] + 0.02, 0.0), (SPY[1], 0.0), (SPY[2], 0.03)):      # orange Laschen an den Spanten
        block(ROT, (0.05, 0.08, 0.036), (xa + s * 0.014, y, ZO - 0.036 + hz), 0.007, 2)
        for dy in (-0.022, 0.022): bolzen((xa + s * 0.016, y + dy, ZO - 0.018 + hz), 0.0055, 'Z')
    ach = '-X' if s > 0 else 'X'
    bolzenreihe((xi, KY0 + 0.04, ZO - 0.048), (xi, KYR + 0.2, ZO - 0.048), 9, 0.0035, ach)
    with Platz((xi - s * 0.0006, 0.06, ZO - 0.026), 0, 0, -90 * s): aufkleber('kennung_ml' if s > 0 else 'typ_ml', 0.12, (0, 0, 0))
    for k in range(5): langloch((xi - s * 0.0004, -0.34 + k * 0.03, ZO - 0.026), 0.022, 0.006, 'Z', 'Fuge', 0.0012, 'X')
    xk = cx - s * (h - 0.03) - s * 0.012
    kabelbaum([(xk, KY0 + 0.03, ZO - 0.105), (xk, -0.2, ZO - 0.105), (xk, 0.2, ZO - 0.105), (xk, KY1 - 0.03, ZO - 0.105)], 3, 0.0045)

def schub_zwilling(ort):
    """zwei Schubhebel nebeneinander (zwei Düsen) im gerundeten Gehäuse; die Griffhälften liegen zusammen in der Hand. Liefert Griffpunkt und Drehpunkt."""
    with Platz(ort):
        koerper(ALU, [(0.008, 0.01, 0.02, 0.07, 0.15, 4.0), (0.02, 0.01, 0.02, 0.074, 0.156, 4.0), (0.075, 0.01, 0.02, 0.074, 0.156, 4.0), (0.092, 0.01, 0.02, 0.066, 0.148, 4.0), (0.098, 0.01, 0.02, 0.05, 0.13, 4.0)], 24)
        for dx in (-0.012, 0.032): block('Fuge', (0.013, 0.22, 0.004), (dx, 0.02, 0.099), 0.002, 1)
        aufkleber('schub_ml', 0.2, (-0.04, 0.02, 0.0992), rx=-90, rz=90)
        for sx in (-1, 1): bolzenreihe((0.01 + sx * 0.076, -0.09, 0.07), (0.01 + sx * 0.076, 0.13, 0.07), 3, 0.005, 'X' if sx > 0 else '-X', 'Metall')
        zyl('Formteil matt', 0.02, 0.012, (0.092, -0.07, 0.068), 'X', 18, 0.003)
        for k in range(12): quader(DKL, (0.012, 0.004, 0.003), (0.092, -0.07 + math.sin(k * PI / 6) * 0.02, 0.068 + math.cos(k * PI / 6) * 0.02), 0.0008, rx=-k * 30)
        for k in range(2): zyl(ROT, 0.006, 0.01, (0.089, 0.08 + k * 0.03, 0.072), 'X', 10, 0.0015)      # Schnellstopp je Triebwerk
        for k in range(2): block('Taste', (0.022, 0.02, 0.006), (-0.006 + k * 0.03, 0.148, 0.097), 0.002, 1)
        quader('Licht Warm', (0.05, 0.004, 0.0015), (0.01, 0.128, 0.0985), 0)
        p = welt((0.01, 0.02, 0.05))
        with Platz((0.01, 0.02, 0.05), -8, 0, 0), Marke(1):
            for dx in (-0.022, 0.022): block('Metall', (0.006, 0.026, 0.13), (dx, 0, 0.075), 0.003, 1)
            zyl('Metall', 0.012, 0.064, (0, 0, 0.0), 'X', 14, 0.002)
            with Platz((0.0, 0.0, 0.158), 0, 90, 0):
                for z0 in (-0.057, 0.003):
                    koerper(DKL, [(z0, 0, 0, 0.017, 0.021), (z0 + 0.007, 0, 0, 0.025, 0.031), (z0 + 0.027, 0.002, 0, 0.027, 0.034), (z0 + 0.047, 0, 0, 0.025, 0.031), (z0 + 0.054, 0, 0, 0.017, 0.021)], 16, 2.4)
                    for k in range(3): zyl('Gummi', 0.0285, 0.006, (0.001, 0, z0 + 0.013 + k * 0.014), 'Z', 16, 0.0015)
                zyl(ROT, 0.007, 0.006, (-0.012, -0.03, 0.03), 'Y', 10, 0.0015); block('Taste', (0.012, 0.008, 0.016), (0.008, -0.031, 0.03), 0.002, 1)
                zyl('Metall', 0.009, 0.01, (0.0, -0.032, -0.03), 'Y', 10, 0.002); zyl('Gummi', 0.0055, 0.008, (0.0, -0.04, -0.03), 'Y', 8)
            g = welt((0.0, 0.0, 0.158))
    return g, p

def seitenknueppel(ort):
    """Seitenknüppel: flacher Sockel mit Faltenbalg, kurzer Griff mit Handteller-Auflage und Fingermulden, Kopf mit Kegelschalter, Abzug in Signalorange.
    Liefert Griffpunkt und Drehpunkt."""
    with Platz(ort):
        koerper(HELL, [(0.0, 0, 0, 0.06, 0.066, 5.0), (0.008, 0, 0, 0.064, 0.07, 5.0), (0.022, 0, 0, 0.064, 0.07, 5.0), (0.03, 0, 0, 0.054, 0.06, 5.0)], 28)
        for sx in (-1, 1):
            for sy in (-1, 1): bolzen((sx * 0.046, sy * 0.052, 0.029), 0.005, 'Z')
        zyl(ALU, 0.046, 0.008, (0, 0, 0.033), 'Z', 28, 0.002)
        koerper('Gummi', [(0.036 + k * 0.0045, 0, 0, (0.038 - k * 0.0026) - (0.006 if k % 2 else 0), (0.038 - k * 0.0026) - (0.006 if k % 2 else 0), 2.0) for k in range(8)], 22)
        p = welt((0, 0, 0.05))
        with Platz((0, 0, 0.05), -12, 0, 0), Marke(2):
            zyl('Metall', 0.01, 0.04, (0, 0, 0.012), 'Z', 12)
            S = [(0.024, 0.004, -0.004, 0.022, 0.026), (0.032, 0.012, -0.008, 0.044, 0.042, 3.2), (0.041, 0.014, -0.008, 0.046, 0.044, 3.2), (0.048, 0.006, -0.005, 0.03, 0.034, 2.8)]
            for i in range(17):
                t = i / 16; z = 0.053 + t * 0.082; a = 0.0195 + 0.0016 * math.sin(PI * t); yh = -0.025 - 0.003 * math.sin(PI * t); yv = 0.0225 + 0.004 * math.cos(2 * PI * t * 3) - 0.002 * t
                S.append((z, 0.0, (yv + yh) / 2 + 0.006 * t, a, (yv - yh) / 2, 2.4))
            S += [(0.143, 0.0, 0.006, 0.0225, 0.026, 2.8), (0.155, 0.0, 0.008, 0.029, 0.031, 3.2), (0.171, 0.0, 0.012, 0.031, 0.031, 3.4), (0.19, 0.0, 0.016, 0.029, 0.027, 3.4), (0.2, 0.0, 0.018, 0.02, 0.018, 2.8)]
            koerper(DKL, S, 22, 2.6)
            koerper('Fuge', [(z, cx, cy, 0.0007, b + 0.0005, 2.0) for z, cx, cy, a, b, *_ in S[4:]], 22, 2.0)
            for sx in (-1, 1): block('Gummi', (0.006, 0.028, 0.06), (sx * 0.0186, 0.0, 0.095), 0.0028, 2)
            profil(ROT, [(y + 0.008, z - 0.046) for y, z in ((0.022, 0.19), (0.04, 0.184), (0.047, 0.166), (0.042, 0.148), (0.031, 0.144), (0.035, 0.16), (0.031, 0.173), (0.02, 0.178))], 0.014, (0, 0, 0), 0.002, 1, achse='X')
            zyl('Metall', 0.003, 0.03, (0, 0.034, 0.141), 'X', 8)
            zyl(ALU, 0.0245, 0.004, (0, 0.005, 0.1395), 'Z', 20, 0.001)
            zyl('Metall', 0.0095, 0.004, (-0.004, 0.012, 0.201), 'Z', 14, 0.001); zyl(ALU, 0.0078, 0.009, (-0.004, 0.012, 0.207), 'Z', 12, 0.0, 0.0035)      # Kegelschalter oben
            zyl('Warnrot', 0.0065, 0.006, (-0.031, 0.01, 0.174), 'X', 12, 0.0015); block('Taste', (0.006, 0.014, 0.01), (-0.03, 0.012, 0.157), 0.002, 1)
            zyl(ALU, 0.006, 0.006, (0.031, 0.012, 0.172), 'X', 10, 0.0015)
            balken('Metall', (0, 0.02, 0.057), (0, 0.046, 0.062), 0.012, 0.004, 0.0015, 1); balken('Metall', (0, 0.0455, 0.061), (0, 0.049, 0.098), 0.012, 0.004, 0.0015, 1)
            g = welt((0, -0.001, 0.094))
    return g, p

def konsole_links():
    s = -1; konsole_m(s)
    # L1 auf der Schräge: Licht (drei Regler) und Trimmung (Rad, Schalter)
    with schraege(s, 0.142), bedienfeld(0.168, 0.255, 'l_licht', None):
        for k, x in enumerate((-0.052, 0.0, 0.052)): knopf(x, 0.068, 0.0115, 'ring', zeiger=(60.0, -20.0, 100.0)[k])
        aufkleber('l_trimmung', 0.06, (-0.045, 0, 0.022), hub=0.0007)
        langloch((-0.04, -0.0004, -0.04), 0.074, 0.02, 'Z')
        zyl('Formteil matt', 0.034, 0.014, (-0.04, 0.006, -0.04), 'X', 26, 0.002)
        for k in range(-5, 6):
            a = math.radians(k * 15); quader(DKL, (0.014, 0.003, 0.0045), (-0.04, 0.006 - math.cos(a) * 0.034, -0.04 + math.sin(a) * 0.034), 0.0008, rx=-k * 15)
        aufkleber('trimm', 0.028, (0.0, 0, -0.04), hub=0.0007)
        aufkleber('aus_ein', 0.011, (0.036, 0, -0.04), hub=0.0007); kipp(0.054, -0.04); aufkleber('pfeil', 0.02, (0.05, 0, -0.1), hub=0.0007)
    # L2: Triebwerk – Wahlschalter mit Stufen, je Triebwerk Zündung unter der Klappe und Starttaste
    with deck(s, 0.307), bedienfeld(0.168, 0.174, 'l_triebwerk', None):
        aufkleber('stufen', 0.07, (-0.04, 0, 0.034), hub=0.0007); knopf(-0.04, -0.006, 0.014, None, zeiger=55.0)
        aufkleber('l_zuendung', 0.058, (0.047, 0, 0.044), hub=0.0007); kipp(0.03, 0.004, True); kipp(0.064, 0.004, True)
        aufkleber('l_start', 0.05, (-0.044, 0, -0.037), hub=0.0007)
        leuchttaste(-0.054, -0.06, 0.024, 0.016, 'Licht Gruen'); leuchttaste(-0.022, -0.06, 0.024, 0.016, 'Licht Gruen'); leuchttaste(0.03, -0.06, 0.024, 0.016, 'Licht Warm'); leuchttaste(0.062, -0.06, 0.024, 0.016, None)
    with deck(s, 0.047): frontplatte(0.168, 0.334, None, None, dick=PD)
    # L3: Kraftstoff – drei Pumpenschalter, Wahlschalter, Schieber für den Abgleich
    with deck(s, -0.228), bedienfeld(0.168, 0.204, 'l_kraftstoff', None):
        for k in range(3): aufkleber('aus_ein', 0.011, (-0.062 + k * 0.042, 0, 0.03), hub=0.0007); kipp(-0.045 + k * 0.042, 0.03, oben=k != 1)
        knopf(-0.04, -0.045, 0.0125, 'ring_punkte', zeiger=45.0)
        aufkleber('schieber', 0.013, (0.03, 0, -0.045), hub=0.0007); langloch((0.048, -0.0004, -0.045), 0.05, 0.005, 'Z'); block('Taste', (0.02, 0.009, 0.009), (0.048, -0.0045, -0.035), 0.002, 1)
    # L4: Ablage mit Prüfliste unter dem Gummiband
    with deck(s, -0.4375):
        for sz in (-1, 1): block('Formteil matt', (0.168, 0.012, 0.014), (0, -0.006, sz * 0.0945), 0.004, 2)
        for sx in (-1, 1): block('Formteil matt', (0.014, 0.012, 0.175), (sx * 0.077, -0.006, 0), 0.004, 2)
        quader('Fuge', (0.14, 0.002, 0.175), (0, -0.001, 0), 0)
        with Platz((0.004, -0.003, -0.004), 0, 5, 0):
            quader('Verkleidung', (0.112, 0.002, 0.166), (0, 0, 0), 0.0006); aufkleber('checkliste_ml', 0.108, (0, -0.001, 0), hub=0.0006)
            block('Metall', (0.05, 0.007, 0.014), (0, -0.004, 0.076), 0.002, 1)
        block('Gummi', (0.15, 0.003, 0.012), (0, -0.0065, -0.04), 0.001, 1)

def konsole_rechts():
    s = 1; konsole_m(s)
    # R1 auf der Schräge: Klima und Sauerstoff – zwei Rundinstrumente, Regler, Schalter
    with schraege(s, 0.142), bedienfeld(0.168, 0.255, 'l_klima', None):
        uhr(-0.042, 0.062, 0.028, 'uhr_druck', 62.0); uhr(0.042, 0.062, 0.028, 'uhr_o2', -48.0)
        aufkleber('l_sauerstoff', 0.07, (-0.04, 0, 0.012), hub=0.0007)
        knopf(-0.048, -0.03, 0.012, 'ring', zeiger=45.0); knopf(0.0, -0.03, 0.012, 'ring_punkte', zeiger=-30.0)
        aufkleber('aus_ein', 0.011, (0.036, 0, -0.03), hub=0.0007); kipp(0.054, -0.03)
        leuchttaste(-0.05, -0.092, 0.024, 0.015, 'Licht Gruen'); leuchttaste(-0.018, -0.092, 0.024, 0.015, None); kipp(0.05, -0.092, True)
    # R2: Sensoren – vier Betriebsarten, zwei Regler
    with deck(s, 0.307), bedienfeld(0.168, 0.174, 'l_sensoren', None):
        for k in range(4): leuchttaste(-0.054 + k * 0.036, 0.034, 0.024, 0.016, ('Licht Kalt', None, 'Licht Warm', None)[k])
        knopf(-0.04, -0.03, 0.013, 'ring', zeiger=-50.0); knopf(0.04, -0.03, 0.013, 'ring', zeiger=80.0)
    # Feld um den Seitenknüppel, Feld unter der Armauflage
    with deck(s, 0.105): frontplatte(0.168, 0.22, None, None, dick=PD)
    with deck(s, -0.19): frontplatte(0.168, 0.36, None, None, dick=PD)
    # R5: Notstrom – Schalter unter der Klappe, zwei Steckdosen
    with deck(s, -0.4575), bedienfeld(0.168, 0.165, 'l_notstrom', None):
        aufkleber('hand', 0.066, (-0.036, 0, 0.018), hub=0.0007); kipp(0.045, 0.018, True)
        for x in (-0.04, 0.02): zyl(ALU, 0.016, 0.006, (x, -0.003, -0.04), 'Y', 18, 0.002); zyl('Fuge', 0.011, 0.002, (x, -0.0065, -0.04), 'Y', 14)
        aufkleber('n2', 0.022, (0.06, 0, -0.04), hub=0.0007)

def steuerung():
    with Platz(AUGE):
        gl, pl = schub_zwilling((-KX - 0.01, 0.027, ZO - 0.045))
        gr, pr = seitenknueppel((KX + 0.004, 0.115, ZO))
        # Armauflage hinter dem Seitenknüppel: Polster auf zwei verstellbaren Stützen
        with Platz((KX + 0.008, -0.19, ZO)):
            for y in (-0.11, 0.11):
                block(ALU, (0.05, 0.03, 0.07), (0, y, 0.03), 0.006, 2); langloch((-0.0254, y, 0.032), 0.032, 0.006, 'Z', 'Fuge', 0.0012, 'X'); bolzen((-0.026, y, 0.045), 0.004, 'X')
            block(DKL, (0.12, 0.33, 0.018), (0, 0, 0.068), 0.008, 2)
            block('Stoff fein', (0.106, 0.31, 0.03), (0, 0, 0.088), 0.014, 3)
        konsole_links(); konsole_rechts()
    return gl, gr, pl, pr

def baue():
    sc = neu_szene(); stil_materialien(akzent=(0.115, 0.03, 0.004), kalt=(0.5, 0.78, 1.0), warm=(1.0, 0.62, 0.22))
    umfaerben('Akzent', metal=0.0, rough=0.6); umfaerben('Formteil', rough=0.58); umfaerben('Formteil hell', (0.03, 0.032, 0.035), rough=0.55); umfaerben('Verkleidung', (0.02, 0.021, 0.024), rough=0.75)
    umfaerben('Warnrot', (0.2, 0.014, 0.01), rough=0.5); umfaerben('Warngelb', (0.42, 0.28, 0.015))
    mat('Stoff fein', (0.03, 0.032, 0.036), 0.0, 0.95); mat('Stoff fein rot', (0.09, 0.024, 0.004), 0.0, 0.95)      # „rot“ ist beim Milan Signalorange (Name aus dem gemeinsamen Sitz)
    mat('Formteil matt', (0.03, 0.031, 0.034), 0.05, 0.62); mat('Fuge', (0.01, 0.01, 0.012), 0.2, 0.8); mat('Spiegel', (0.09, 0.095, 0.1), 1.0, 0.05)
    mat('Kanzel Glas', (0.5, 0.6, 0.65), 0.0, 0.04, alpha=0.08); mat('Formteil alu', (0.06, 0.063, 0.068), 0.4, 0.4)      # Taubengrau, dunkel gewählt (der Shader verstärkt das gebackene Licht)
    a = mat('Aufkleber', (0.8, 0.8, 0.78), 0.0, 0.6)
    try:
        img = bpy.data.images.load(os.path.join(B, '..', '..', 'tex-world', 'cp_aufkleber@2048.png')); t = a.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        bs = next(n for n in a.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); a.node_tree.links.new(t.outputs['Color'], bs.inputs['Base Color']); a.node_tree.links.new(t.outputs['Alpha'], bs.inputs['Alpha'])
        for k, v in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
            try: setattr(a, k, v)
            except Exception: pass
    except Exception as ex: print('Atlas fehlt:', ex)
    for n in ('Lage', 'Systeme', 'Ziel', 'Band', 'Waffen', 'Funk'): mat('Schirm ' + n, (0.0, 0.0, 0.0), 0.0, 0.2, (1.0, 0.6, 0.2), 2.2)
    mat('Schirm Holo', (0, 0, 0), 0.0, 0.1, alpha=0.0)
    coll, netze = rumpf_laden(os.path.join(B, '..', '..', 'glb', 'ship', NAME + '.glb'), LAENGE)
    print('RUMPF-MATERIALIEN', sorted({m.name for o in netze for m in o.data.materials if m}))
    pruefe_rumpf(netze)
    cp = bpy.data.collections.new('Cockpit'); sc.collection.children.link(cp)
    huelle(netze); kanzel(); tragwerk(); schleudersitz(); instrumente(); gl, gr, pl, pr = steuerung()
    SAM.fertig(cp, 'cp')
    g = lambda v: [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
    json.dump({'schiff': NAME, 'laenge': LAENGE, 'auge': g(AUGE), 'griff_l': g(gl), 'griff_r': g(gr), 'fuss_l': g(pl), 'fuss_r': g(pr)}, open(os.path.join(B, 'cp-milan.json'), 'w'), indent=1)
    return coll, cp

def pruefe_rumpf(netze):
    """Kontrolle: Wie breit ist der Rumpf innen an der Wand, und liegt das Glas des Bausatzes auf dem des Rumpfmodells?"""
    from mathutils.bvhtree import BVHTree
    V = []; F = []; G = []
    for o in netze:
        me = o.data; n0 = len(V); glas = {i for i, m in enumerate(me.materials) if m and ('glas' in m.name.lower() or ' ~cp' in m.name)}
        V += [v.co.copy() for v in me.vertices]; F += [[n0 + i for i in p.vertices] for p in me.polygons if p.material_index not in glas]
        G += [me.vertices[i].co.copy() for p in me.polygons if p.material_index in glas for i in p.vertices]
    T = BVHTree.FromPolygons(V, F)
    for i in range(11):
        y = -0.9 + 0.2 * i; z = []
        for h in (BODEN + 0.3, -0.6, dach(y) - 0.12, dach(y) - 0.045, dach(y) + 0.012):
            r = T.ray_cast(AUGE + Vector((0.2, y, h)), Vector((1, 0, 0))); z.append(round(r[0].x, 3) if r[0] else None)
        print('RUMPFBREITE y=%.2f Fuß/Mitte/unter Kopf/Kopf/Decke' % y, z, 'Wandkopf', round(wand(y), 3), 'Rand', round(rand(y), 3))
    if G:
        d = []
        for th in (0.4, PI / 2, 2.4):
            for x in (1.9, 2.8, 3.8): p = kpt(x, th); d.append(round(min((p - q).length for q in G), 3))
        print('GLAS-ABSTAND zum Rumpfmodell (m)', d)

if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    coll, cp = baue()
    for o in list(coll.objects):
        me = o.data; n = me.materials[0].name if me.materials else ''
        if ' ~cp' in n or 'glas' in n.lower(): o.hide_render = True
    AN = {'ecke': (-22, -22, 24), 'vorn': (0, -12), 'spiel': (0, 0), 'spiel_l': (-35, -8), 'spiel_r': (35, -8), 'links': (-55, -30), 'rechts': (55, -30), 'unten': (0, -48), 'hinten': (160, -12), 'oben': (0, 30), 'oben_l': (-60, 30), 'oben_h': (150, 25),
          'kl': (-52, -50), 'kr': (52, -50), 'kl2': (-80, -55), 'kr2': (80, -55), 'st1': (-43, -24), 'st2': (0, -32), 'st3': (150, -20), 'st4': (40, -24)}
    ORT = {'st1': Vector((0.3, 0.18, -0.5)), 'st2': Vector((0.0, 0.05, -0.4)), 'st3': Vector((-0.16, 0.8, -0.55)), 'st4': Vector((-0.3, 0.18, -0.5))}; FOV = {'st1': 46, 'st2': 46, 'st3': 46, 'st4': 46, 'kl': 62, 'kr': 62, 'kl2': 62, 'kr2': 62}
    for a in arg:
        if a.startswith('bild:'):
            k = a[5:]; cam = kamera(k, AUGE + ORT.get(k, Vector((0, 0, 0))), *AN[k][:2], FOV.get(k, 76.0)); bild(os.path.join(B, 'cp-milan-%s.jpg' % k), cam, 1280, 720, 64, welt=6.0 if k in ORT else 1.2, sonne=((0.3, 0.2, 0.9), 3.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'CockpitMilan.blend'))
    print('FERTIG', sum(len(o.data.polygons) for o in cp.objects), 'Flächen')
