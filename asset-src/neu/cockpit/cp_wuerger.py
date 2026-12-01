# Würger: Cockpit für die Ich-Sicht im Flug – Studie „Form statt Textur“ (01.12.2026, ersetzt die erste Fassung vom 30.11.).
# Wunsch des Nutzers: der Look guter Jäger-Cockpits (weiche Fasen überall, sichtbares Tragwerk in Akzentfarbe, geschichtete Felder, Mechanik zum
# Anfassen, Aufkleber). Eigener Entwurf in dieser Art, kein Nachbau eines fremden Cockpits:
#   - rotes Fachwerk (Rumpfrot des Würgers) aus Holmen, Pfosten und Streben mit verschraubten Knotenblechen; dunkle Haut dahinter
#   - Instrumententräger im roten Bogen: drei Anzeigen in achteckigen Gehäusen mit geriffelten Rändern, darunter Ziel und Antrieb, Drehgeber
#   - Seitenkonsolen (Runde 3): durchgehende Wannen am Fachwerk, vorn zum Piloten ansteigend, Rahmen aus hellem Aluminium, je fünf Bedienfelder mit
#     eigener Frontplatte, Schnellverschlüssen und Beschriftung (links Fahrwerk, Triebwerk, Schubeinheit, Trimmung/Licht, Ablage mit Prüfliste;
#     rechts Eingabegerät, Funk, Klima mit Rundinstrumenten, Sicherungen, Kanzel-Notabwurf)
#   - Mittelknüppel (Runde 3): Kardangehäuse mit Faltenbalg, Griff mit Fingermulden, Handauflage, Abzug und Hebel, Kopf mit schräger Bedienfläche
#   - Schleudersitz: Schale, zweifarbige Polster, Kopfkasten mit Zuggriff, Gurte, Bastion-Zeichen
#   - Aufkleber aus dem eigenen Atlas (Warndreieck, Streifen, Rettung, Schilder, Kennung)
# Rahmen und Glas der Kanzel kommen aus dem Rumpfmodell.
import bpy, sys, os, json
B = os.path.dirname(os.path.abspath(__file__))
for f in ('cp_lib.py', 'cp_teile.py', 'cp_fein.py'): exec(open(os.path.join(B, f), encoding='utf-8').read())
NAME, LAENGE = 'Wuerger', 24.8
AUGE = Vector((0.0, 6.33, 1.17))      # Bau-Koordinaten; Spiel: (0, 1.17, −6.33)
BODEN = -1.31                         # Boden der Wanne unter dem Auge
RING = []                             # Unterkante des Glases bezogen auf das Auge: (halbe Breite, y, z), aus wue-kanzel.json (siehe Abschnitt Kanzel)
WB = 0.64                             # halbe lichte Breite der Wanne
ROT, DKL, HELL, ALU = 'Akzent', 'Formteil', 'Formteil hell', 'Formteil alu'
def sill(y):
    for a, b in zip(RING, RING[1:]):
        if a[1] <= y <= b[1]: t = (y - a[1]) / (b[1] - a[1]); return a[2] + (b[2] - a[2]) * t
    return RING[0][2] if y < RING[0][1] else RING[-1][2]

# =====================================================================================
# Kanzel (Runde 4): Glas und Rahmen aus den Maßen des Rumpfs (asset-src/neu/wuerger/wue-kanzel.json), fein nachgebaut
# =====================================================================================
KANZEL = json.load(open(os.path.join(B, '..', 'wuerger', 'wue-kanzel.json'), encoding='utf-8'))
KDY, KDZ = 0.375, -2.4885            # Rumpf-Bausatz (x vorn, z oben, Boden z = 0) → Bau-Koordinaten des Cockpits: Y = x + KDY, Z = z + KDZ
KST = KANZEL['stationen']            # je Station: x, halbe Breite unten, z unten, z Scheitel, Exponent
def kz(x):
    """Querschnitt der Kanzel bei x (Rumpfmaß): zwischen den Stationen linear"""
    if x <= KST[0][0]: return KST[0][1:]
    if x >= KST[-1][0]: return KST[-1][1:]
    for a, b in zip(KST, KST[1:]):
        if a[0] <= x <= b[0]: t = (x - a[0]) / (b[0] - a[0]); return [a[i] + (b[i] - a[i]) * t for i in range(1, 5)]
def kpt(x, th):
    """Punkt auf dem Glas in Bau-Koordinaten: th = 0 rechts unten … π links unten"""
    yb, zb, zt, e = kz(x); c, s = math.cos(th), math.sin(th)
    return Vector((yb * math.copysign(abs(c) ** (2 / e), c), x + KDY, zb + (zt - zb) * abs(s) ** (2 / e) + KDZ))
def knorm(x, th):
    th = min(max(th, 0.03), PI - 0.03); a = kpt(x, th + 0.02) - kpt(x, th - 0.02); b = kpt(min(x + 0.02, KST[-1][0]), th) - kpt(max(x - 0.02, KST[0][0]), th)
    n = a.cross(b).normalized(); yb, zb, zt, e = kz(x)
    return -n if n.dot(kpt(x, th) - Vector((0, x + KDY, zb + KDZ))) < 0 else n
RING = [(s[1], s[0] + KDY - AUGE.y, s[2] + KDZ - AUGE.z) for s in KST] + [(0.0, KANZEL['spitze'][0] + KDY - AUGE.y, KANZEL['spitze'][2] + KDZ - AUGE.z - 0.06)]      # Unterkante des Glases, bezogen auf das Auge

def schweif(m, x, prof, th0=0.0, th1=PI, n=56):
    """Profil (u entlang der Flugrichtung, v nach außen, negativ = in die Kabine) über den Bogen des Glases ziehen"""
    bm = bmesh.new(); R = []
    for j in range(n + 1):
        th = th0 + (th1 - th0) * j / n; R.append([bm.verts.new(kpt(x + u, th) + knorm(x + u, th) * v) for u, v in prof])
    k = len(prof)
    for A, C in zip(R, R[1:]):
        for i in range(k): bm.faces.new((A[i], A[(i + 1) % k], C[(i + 1) % k], C[i]))
    bm.faces.new(R[0]); bm.faces.new(R[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _ab(bm, m)

def am_glas(x, th, tief=0.0):
    """Rahmen an einer Stelle des Glases: −Y zeigt in die Kabine (Flächen und Bolzen liegen innen auf), Z entlang der Flugrichtung, X entlang des Bogens"""
    n = knorm(x, th); p = kpt(x, th) - n * tief; z = Vector((0, 1, 0)); z = (z - n * z.dot(n)).normalized(); xx = n.cross(z)
    M = Matrix((xx, n, z)).transposed().to_4x4(); M.translation = p
    return Platz(m=M)

def kanzel():
    with Platz((0, 0, 0)):
        # Glas: glatte Haube, innen sichtbar; vorn läuft sie rund zur Spitze aus
        bm = bmesh.new(); N = 36; R = []
        for s in KST: R.append([bm.verts.new(kpt(s[0], PI * k / N)) for k in range(N + 1)])
        for A, C in zip(R, R[1:]):
            for k in range(N): bm.faces.new((A[k], A[k + 1], C[k + 1], C[k]))
        sp = KANZEL['spitze']; tip = bm.verts.new((0, sp[0] + KDY, sp[2] + KDZ))
        for k in range(N): bm.faces.new((tip, R[-1][k + 1], R[-1][k]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces: f.smooth = True
        _ab(bm, 'Kanzel Glas')
        # Spanten: außen das Band wie am Rumpf, innen ein schmalerer Steg mit Flanschen; darauf Schrauben, daneben die Dichtung auf dem Glas
        for bg in KANZEL['bogen']:
            x, b, d = bg['x'], bg['b'], bg['d']; st = 0.05 if x > 6 else 0.06
            schweif('Rahmen', x, [(-b / 2, d * 0.5), (-b / 2 + d * 0.55, d), (b / 2 - d * 0.55, d), (b / 2, d * 0.5), (b / 2, -0.012), (b / 2 - 0.014, -0.014), (b / 2 - 0.026, -st + 0.008), (b / 2 - 0.034, -st),
                                 (-b / 2 + 0.034, -st), (-b / 2 + 0.026, -st + 0.008), (-b / 2 + 0.014, -0.014), (-b / 2, -0.012)])
            for su in (-1, 1):
                schweif('Gummi', x + su * (b / 2 + 0.009), [(-0.009, 0.0), (0.009, 0.0), (0.009, -0.007), (-0.009, -0.007)], 0.02, PI - 0.02, 48)
                for j in range(1, 34):
                    with am_glas(x + su * (b / 2 - 0.007), PI * j / 34, 0.0135): bolzen((0, 0, 0), 0.0036, 'Y', 'Metall', False, 0.0025)
            for th in (0.1, PI - 0.1):      # Fußstücke am Übergang zur Schiene: breitere Platte mit vier Bolzen
                with am_glas(x, th, st - 0.004):
                    block('Rahmen', (0.15, 0.016, b + 0.07), (0, 0.004, 0), 0.006, 2)
                    for sx in (-1, 1):
                        for sz in (-1, 1): bolzen((sx * 0.055, -0.004, sz * (b / 2 + 0.018)), 0.005, 'Y', 'Metall')
            schweif('Fuge', x, [(-0.004, -st - 0.0008), (0.004, -st - 0.0008), (0.004, -st + 0.002), (-0.004, -st + 0.002)], 0.06, PI - 0.06, 48)      # Trennfuge im Steg
        # Windschutzbogen: drei Rückspiegel, zwei Haltegriffe, Notgriff mit Schild
        xb = KANZEL['bogen'][0]['x']; auge = Vector(AUGE)
        for th, br in ((PI / 2, 0.15), (PI * 0.3, 0.11), (PI * 0.7, 0.11)):
            p = kpt(xb - 0.02, th) - knorm(xb - 0.02, th) * 0.1; r = (auge + Vector((0, -0.6, 0.05)) - p).normalized(); r = ((auge - p).normalized() + r).normalized()      # Spiegel zeigt zwischen Auge und Heck
            zz = Vector((0, 0, 1)); zz = (zz - r * zz.dot(r)).normalized(); xx = zz.cross(r)
            M = Matrix((xx, -r, zz)).transposed().to_4x4(); M.translation = p
            q = kpt(xb, th) - knorm(xb, th) * 0.045; rohr('Metall', [q, p + (q - p).normalized() * 0.012], 0.006, 8)
            with Platz(m=M):
                block(DKL, (br, 0.022, 0.05), (0, 0.004, 0), 0.01, 3); quader('Spiegel', (br - 0.014, 0.002, 0.037), (0, -0.0078, 0), 0.006, 2); kugel('Metall', 0.011, (0, 0.016, 0), 10)
        for th in (PI * 0.14, PI * 0.86):
            with am_glas(xb, th, 0.042):
                rohr('Metall blank', [(-0.07, 0, 0), (-0.06, -0.035, 0), (0.06, -0.035, 0), (0.07, 0, 0)], 0.007, 10, rund=0.02)
                for sx in (-1, 1): zyl(ALU, 0.012, 0.006, (sx * 0.07, -0.003, 0), 'Y', 12, 0.0015)
        with am_glas(xb, PI * 0.2, 0.042): block('Warngelb', (0.05, 0.016, 0.02), (0.12, -0.008, 0), 0.004, 2); bolzen((0.12, -0.016, 0), 0.004)
        # hinterer Spant: Stellzylinder der Haube in der Mitte, zwei Verriegelungshaken
        xh = KANZEL['bogen'][1]['x']; top = kpt(xh, PI / 2) - knorm(xh, PI / 2) * 0.055
        rohr('Metall', [top, top + Vector((0, 0.1, -0.2))], 0.022, 12); rohr('Metall blank', [top + Vector((0, 0.1, -0.2)), top + Vector((0, 0.19, -0.38))], 0.013, 10)
        with am_glas(xh, PI / 2, 0.055): block(ALU, (0.09, 0.03, 0.07), (0, -0.01, 0), 0.008, 2); zyl('Metall', 0.01, 0.1, (0, -0.012, 0), 'X', 10)
        for th in (PI * 0.12, PI * 0.88):
            with am_glas(xh, th, 0.055): block('Metall', (0.05, 0.03, 0.09), (0, -0.012, 0.02), 0.008, 2); block('Warngelb', (0.026, 0.012, 0.03), (0, -0.03, 0.03), 0.004, 2)
        # Schienen an der Unterkante: außen wie am Rumpf, innen eine Stufe mit Dichtwulst; Schrauben, Lüftungsschlitze der Scheibenbelüftung vorn
        prof = [(-0.05, -0.03), (0.024, -0.035), (0.034, -0.01), (0.034, 0.04), (0.02, 0.068), (-0.02, 0.078), (-0.036, 0.07), (-0.05, 0.046)]
        for s in (1, -1):
            bm = bmesh.new(); Rr = []; wulst = []; schr = []
            for a, st in enumerate(KST):
                x = st[0]; xa, xe = max(x - 0.02, KST[0][0]), min(x + 0.02, KST[-1][0]); dy = (kz(xe)[0] - kz(xa)[0]) / (xe - xa)
                U = Vector((s, -dy, 0)).normalized(); P = Vector((s * st[1], x + KDY, st[2] + KDZ))
                Rr.append([bm.verts.new(P + U * u + Vector((0, 0, v))) for u, v in prof]); wulst.append(P + U * -0.03 + Vector((0, 0, 0.08)))
                if a % 2 == 0 and st[1] > 0.3: schr.append((P + U * -0.05 + Vector((0, 0, 0.012)), U))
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
        # Glas und Rahmen der Kanzel baut kanzel() selbst (früher Kopien aus dem Rumpfmodell: grobes Gitter)
        def aussen(c):
            if abs(c.x) < 0.8 and AUGE.y - 1.55 < c.y < AUGE.y + 4.4 and c.z > AUGE.z + BODEN - 0.05: return False
            return True
        rumpf_teile(netze, r'^(?!.*(Schauglas|Kanzelrahmen|Cockpit|Sitz|Gurt|Taste|Warnstreifen|Anzeige|LED|Licht|Gummi|Sensorglas)).*', ((-2.6, AUGE.y - 2.2, AUGE.z - 1.9), (2.6, AUGE.y + 5.0, AUGE.z + 0.7)), 'Rumpf innen', innen=aussen)

# =====================================================================================
# Tragwerk und Haut
# =====================================================================================
PFOSTEN = (-0.86, -0.22, 0.42, 1.02)
def tragwerk():
    with Platz(AUGE):
        zu = BODEN + 0.2
        for s in (-1, 1):
            xa = s * (WB + 0.005); ach = 'X' if s < 0 else '-X'
            # dunkle Haut hinter dem Fachwerk: je Fach ein eingelassenes Feld, unten ein Sockelband
            for i, (ya, yb) in enumerate(zip(PFOSTEN, PFOSTEN[1:])):
                zo = min(sill(ya), sill(yb)) - 0.05
                with Platz((s * (WB + 0.035), (ya + yb) / 2, (zu + zo) / 2), 0, 0, -90 * s):
                    quader('Verkleidung', (yb - ya, 0.012, zo - zu + 0.3), (0, 0.006, -0.1), 0)
                    feld(yb - ya - 0.1, (zo - zu) * 0.5, (0, -0.002, (zo - zu) * 0.16), DKL, 'Verkleidung', 0.012, 0.004, True, 0.01)
            for ya, yb in zip(PFOSTEN, PFOSTEN[1:]):      # Rippen auf der Haut und ein Rohr unter dem oberen Holm
                for t in (0.33, 0.67):
                    y = ya + (yb - ya) * t; balken(DKL, (s * (WB + 0.03), y, zu + 0.05), (s * (WB + 0.03), y, sill(y) - 0.16), 0.014, 0.02, 0.004, 1)
                rohr('Metall blank', [(s * (WB + 0.026), ya + 0.04, sill(ya) - 0.165), (s * (WB + 0.026), yb - 0.04, sill(yb) - 0.165)], 0.006, 8)
            # Holme oben und unten, den Pfosten folgend
            for ya, yb in zip(PFOSTEN, PFOSTEN[1:]):
                traeger(ROT, (xa, ya, sill(ya) - 0.105), (xa, yb, sill(yb) - 0.105), 0.042, 0.07, 3)
                traeger(ROT, (xa, ya, zu), (xa, yb, zu), 0.042, 0.06, 2)
            # Pfosten und Streben, Knotenbleche an jedem Knoten
            for i, y in enumerate(PFOSTEN):
                zo = sill(y) - 0.105
                traeger(ROT, (xa, y, zu), (xa, y, zo), 0.04, 0.05, 0)
                for z in (zu, zo): knoten((xa - s * 0.024, y, z), 0.105, ach, ROT)
            for i, (ya, yb) in enumerate(zip(PFOSTEN, PFOSTEN[1:])):
                a, b = ((ya, zu), (yb, sill(yb) - 0.105)) if i % 2 == 0 else ((ya, sill(ya) - 0.105), (yb, zu))
                traeger(ROT, (xa, a[0], a[1]), (xa, b[0], b[1]), 0.032, 0.042, 0)
            # Kanzelschiene auf dem oberen Holm: dunkles Profil mit Dichtung, Warnstreifen, Verriegelungen
            # (die Schiene selbst baut kanzel())
            for y in (-0.6, 0.1, 0.75):
                with Platz((s * (WB + 0.012), y, sill(y) - 0.065), 0, 0, -90 * s):
                    block('Metall', (0.09, 0.03, 0.035), (0, -0.012, 0), 0.006, 2); bolzen((-0.03, -0.027, 0), 0.005); bolzen((0.03, -0.027, 0), 0.005)
                    block('Warngelb', (0.03, 0.012, 0.016), (0, -0.03, 0), 0.003, 2)
            with Platz((s * (WB - 0.018), -0.52, sill(-0.52) - 0.104), 0, 0, -90 * s): aufkleber('streifen', 0.5, (0, 0, 0), kachel=0.5)
            with Platz((s * (WB - 0.018), 0.74, sill(0.74) - 0.104), 0, 0, -90 * s): aufkleber('leiste' if s < 0 else 'streifen_rot', 0.46, (0, 0, 0), kachel=1.0 if s < 0 else 0.5)
            # Geräte in den Fächern: Sicherungskasten, Sauerstoffregler, Leitungen entlang des unteren Holms
            with Platz((s * (WB + 0.022), -0.54, -0.72), 0, 0, -90 * s):
                block(DKL, (0.34, 0.05, 0.2), (0, -0.025, 0), 0.008, 2); block(HELL, (0.3, 0.008, 0.16), (0, -0.052, 0), 0.004, 2)
                for j in range(3):
                    for i in range(8): zyl(DKL, 0.0055, 0.012, (-0.105 + i * 0.03, -0.062, 0.045 - j * 0.045), 'Y', 8); zyl('Schrift', 0.006, 0.0015, (-0.105 + i * 0.03, -0.057, 0.045 - j * 0.045), 'Y', 8)
                aufkleber('schild_v' if s > 0 else 'schild_hyd', 0.12, (0.0, -0.057, -0.105 + 0.03))
                for sx in (-1, 1): bolzen((sx * 0.158, -0.05, 0.085), 0.005); bolzen((sx * 0.158, -0.05, -0.085), 0.005)
            with Platz((s * (WB + 0.022), 0.1, -0.78), 0, 0, -90 * s):
                if s > 0:
                    zyl(DKL, 0.055, 0.05, (0, -0.025, 0), 'Y', 28, 0.006); drehgeber((0, -0.05, 0), 0.03, 'Licht Gruen'); aufkleber('schild_o2', 0.13, (0, -0.004, -0.095))
                    rohr('Metall blank', [(0.055, -0.025, 0), (0.12, -0.025, 0), (0.14, -0.025, -0.05), (0.14, -0.025, -0.3)], 0.008, 8, rund=0.03)
                else:
                    block(DKL, (0.2, 0.04, 0.14), (0, -0.02, 0), 0.008, 2); aufkleber('text', 0.17, (0, -0.041, 0.0))
            kabelbaum([(s * (WB + 0.012), -0.8, zu + 0.075), (s * (WB + 0.012), -0.22, zu + 0.075), (s * (WB + 0.012), 0.42, zu + 0.075), (s * (WB + 0.012), 0.98, zu + 0.075)], 3)
            lichtleiste('Licht Warm', (s * (WB - 0.03), -0.8, BODEN + 0.022), (s * (WB - 0.03), 0.95, BODEN + 0.022), 0.006, 0.004)
        # roter Bogen vorn (trägt die Instrumente), Querträger am Boden, Schott hinter dem Sitz
        yb = PFOSTEN[-1]
        for s in (-1, 1):
            traeger(ROT, (s * 0.58, yb - 0.3, -0.66), (s * 0.58, yb - 0.22, -0.2), 0.05, 0.07, 2)
            knoten((s * 0.553, yb - 0.26, -0.43), 0.09, 'X' if s < 0 else '-X', ROT)
            traeger(ROT, (s * 0.58, yb - 0.3, -0.66), (s * (WB + 0.005), yb, sill(yb) - 0.105), 0.04, 0.05, 0)
        traeger(ROT, (-WB, yb, zu), (WB, yb, zu), 0.06, 0.045, 4)
        traeger(ROT, (-WB, PFOSTEN[0], zu), (WB, PFOSTEN[0], zu), 0.06, 0.045, 4)
        yh = PFOSTEN[0] - 0.03
        quader('Verkleidung', (2 * WB + 0.1, 0.02, 1.3), (0, yh - 0.03, BODEN + 0.62), 0)
        with Platz((0, yh - 0.018, 0), 0, 0, 180):
            for sx in (-1, 1):
                feld(0.42, 0.5, (sx * 0.36, 0, BODEN + 0.45), DKL, 'Verkleidung', 0.014, 0.004, True, 0.012)
            aufkleber('gefahr_gross', 0.2, (0.36, -0.012, BODEN + 0.5)); aufkleber('text2', 0.24, (-0.36, -0.012, BODEN + 0.48)); aufkleber('kennung', 0.26, (-0.36, -0.012, BODEN + 0.28))
        # Boden: gerippte Trittflächen in der Mitte, dunkle Felder außen, Fersenplatten, Pedale
        for k in range(9): block(HELL, (0.38, 0.05, 0.012), (0, 0.22 + k * 0.085, BODEN + 0.012), 0.004, 1)
        quader('Rumpf innen', (1.7, 2.3, 0.02), (0, 0.08, BODEN - 0.01), 0)
        for s in (-1, 1):
            platten(DKL, (s * 0.21, PFOSTEN[0], BODEN), (s * (WB + 0.02), PFOSTEN[0], BODEN), (s * (WB + 0.02), 1.0, BODEN), (s * 0.21, 1.0, BODEN), 1, 4, 0.014, 0.006, 0.004) if s > 0 else \
                platten(DKL, (s * (WB + 0.02), PFOSTEN[0], BODEN), (s * 0.21, PFOSTEN[0], BODEN), (s * 0.21, 1.0, BODEN), (s * (WB + 0.02), 1.0, BODEN), 1, 4, 0.014, 0.006, 0.004)
            # Pedal: Arm aus Metall, Trittplatte mit Rippen, Gelenk
            with Platz((s * 0.15, 0.92, BODEN + 0.06), -62, 0, 0):
                block('Metall', (0.03, 0.022, 0.26), (0, 0.03, 0.05), 0.005, 2)
                profil(DKL, [(-0.055, -0.07), (0.055, -0.07), (0.062, 0.06), (0.04, 0.085), (-0.04, 0.085), (-0.062, 0.06)], 0.022, (0, 0.0, 0.1), 0.006, 2, achse='Y')
                for k in range(6): block('Gummi', (0.1, 0.005, 0.01), (0, -0.0125, 0.045 + k * 0.022), 0.002, 1)
                zyl('Metall blank', 0.012, 0.13, (0, 0.03, -0.07), 'X', 12, 0.002)
        # Stirnwand des Fußraums
        quader('Verkleidung', (0.9, 0.02, 0.5), (0, 1.08, BODEN + 0.24), 0, rx=-12)

# =====================================================================================
# Schleudersitz
# =====================================================================================
def polster(m, b, t, h, ort, r=0.022, rx=0.0):
    block(m, (b, t, h), ort, r, 3, rx)

def schleudersitz():
    with Platz(AUGE):
        with Platz((0, 0.04, -0.72)):
            # Schale: Wanne mit hochgezogenen Seiten, Notpaket darunter, Zuggriff vorn
            profil(DKL, [(-0.3, -0.13), (0.3, -0.13), (0.32, -0.02), (0.31, 0.07), (0.27, 0.075), (0.25, 0.0), (-0.25, 0.0), (-0.27, 0.075), (-0.31, 0.07), (-0.32, -0.02)], 0.5, (0, 0.03, 0), 0.012, 2, achse='Y')
            block(HELL, (0.5, 0.46, 0.11), (0, 0.03, -0.19), 0.014, 2)
            for sx in (-1, 1): bolzenreihe((sx * 0.322, -0.18, -0.06), (sx * 0.322, 0.24, -0.06), 4, 0.005, 'X' if sx > 0 else '-X')
            polster('Stoff fein', 0.26, 0.42, 0.06, (0, 0.04, 0.03)); aufkleber('sitz', 0.2, (0, 0.06, 0.0615), rx=-90)
            for sx in (-1, 1): polster('Stoff fein rot', 0.1, 0.44, 0.085, (sx * 0.185, 0.04, 0.04), 0.03)
            polster('Stoff fein rot', 0.26, 0.1, 0.07, (0, 0.24, 0.03), 0.028)
            rohr('Warngelb', [(-0.08, 0.3, -0.03), (-0.08, 0.345, -0.07), (0.08, 0.345, -0.07), (0.08, 0.3, -0.03)], 0.012, 10, rund=0.025)
            for k in range(5): zyl('Schrift dunkel', 0.0125, 0.014, (-0.056 + k * 0.028, 0.345, -0.07), 'X', 10)
            # Lehne 18° zurück: Schale mit Seitenwangen, Polster zweifarbig, Schienen, Gurte, Kopfkasten
            with Platz((0, -0.21, 0.02), 18, 0, 0):
                profil(DKL, [(-0.27, 0.0), (0.27, 0.0), (0.29, 0.26), (0.27, 0.62), (-0.27, 0.62), (-0.29, 0.26)], 0.08, (0, -0.045, 0), 0.014, 2, achse='Y')
                for k in range(3): polster('Stoff fein', 0.26, 0.05, 0.17, (0, 0.006, 0.11 + k * 0.185), 0.02)
                for sx in (-1, 1):
                    polster('Stoff fein rot', 0.085, 0.1, 0.56, (sx * 0.2, 0.02, 0.32), 0.03)
                    balken('Metall', (sx * 0.31, -0.065, -0.1), (sx * 0.31, -0.065, 0.98), 0.036, 0.06, 0.006, 2)
                    for k in range(7): bolzen((sx * 0.329, -0.065, 0.0 + k * 0.15), 0.006, 'X' if sx > 0 else '-X')
                    balken('Gummi', (sx * 0.1, 0.04, 0.63), (sx * 0.075, 0.045, 0.16), 0.046, 0.005, 0.0015, 1)
                    block('Metall', (0.06, 0.02, 0.03), (sx * 0.1, 0.035, 0.645), 0.004, 2)
                    balken('Gummi', (sx * 0.24, 0.1, -0.02), (sx * 0.05, 0.19, 0.04), 0.044, 0.005, 0.0015, 1)
                zyl('Metall', 0.034, 0.014, (0, 0.2, 0.05), 'Y', 24, 0.003); zyl('Warnrot', 0.017, 0.006, (0, 0.191, 0.05), 'Y', 16, 0.002)
                # Kopfkasten: Block mit Polster, Zugschlaufe gelb-schwarz, Schilder
                block(HELL, (0.46, 0.2, 0.36), (0, -0.075, 0.83), 0.026, 3)
                polster('Stoff fein', 0.24, 0.06, 0.2, (0, 0.042, 0.77), 0.026)
                rohr('Warngelb', [(-0.13, 0.02, 1.0), (-0.13, 0.08, 1.05), (0.13, 0.08, 1.05), (0.13, 0.02, 1.0)], 0.011, 10, rund=0.03)
                for k in range(7): zyl('Schrift dunkel', 0.0115, 0.016, (-0.096 + k * 0.032, 0.08, 1.05), 'X', 10)
                aufkleber('rettung', 0.17, (0, 0.0262, 0.94), rz=180); aufkleber('gefahr', 0.07, (-0.17, 0.0262, 0.92), rz=180); aufkleber('schild_sich', 0.09, (0.17, 0.0262, 0.93), rz=180)      # Stirnseite des Kopfkastens zeigt nach vorn: Aufkleber wenden, sonst steht die Schrift spiegelverkehrt
                for sx in (-1, 1): bolzenreihe((sx * 0.21, 0.0262, 0.68), (sx * 0.21, 0.0262, 0.86), 2, 0.006)
            # Sockel: Treibsatzrohr, Querträger, Schienen am Boden
            zyl('Metall', 0.05, 0.42, (0, -0.3, -0.34), 'Z', 20, 0.008); zyl('Metall blank', 0.035, 0.1, (0, -0.3, -0.08), 'Z', 16, 0.004)
            block('Metall', (0.24, 0.24, 0.26), (0, -0.04, -0.4), 0.014, 2)
            for sx in (-1, 1): block('Metall', (0.032, 0.64, 0.028), (sx * 0.19, -0.02, BODEN + 0.72 + 0.014), 0.005, 2); bolzenreihe((sx * 0.19, -0.3, BODEN + 0.72 + 0.028), (sx * 0.19, 0.28, BODEN + 0.72 + 0.028), 5, 0.005, 'Z')

# =====================================================================================
# Anzeigen
# =====================================================================================
def anzeige8(art, b, h, ort, rx=0.0, rz=0.0, rippe=True, tasten=(5, 4)):
    """Anzeige im achteckigen Gehäuse (Ecken gekappt), Ränder links und rechts geriffelt, Tasten oben und unten"""
    with Platz(ort, rx, 0, rz):
        r = 0.03; gb, gh = b + 2 * r, h + 2 * r; c = 0.02
        um = [(-gb / 2 + c, -gh / 2), (gb / 2 - c, -gh / 2), (gb / 2, -gh / 2 + c), (gb / 2, gh / 2 - c), (gb / 2 - c, gh / 2), (-gb / 2 + c, gh / 2), (-gb / 2, gh / 2 - c), (-gb / 2, -gh / 2 + c)]
        profil(DKL, [(x * 0.94, z * 0.92) for x, z in um], 0.05, (0, 0.03, 0), 0.006, 2, achse='Y')      # Gerätekörper, schmaler als die Blende
        profil('Fuge', [(x * 1.02, z * 1.03) for x, z in um], 0.004, (0, 0.012, 0), 0, 1, achse='Y')      # Schattenfuge
        profil('Formteil matt', um, 0.016, (0, 0.002, 0), 0.005, 3, achse='Y')
        for sx in (-1, 1):
            for sz in (-1, 1): zyl('Metall', 0.006, 0.03, (sx * (gb / 2 - 0.02), 0.03, sz * (gh / 2 - 0.016)), 'Y', 8)
        quader('Schirmglas', (b + 0.008, 0.004, h + 0.008), (0, -0.0035, 0), 0)
        flaeche('Schirm ' + art, [(-b / 2, -0.0062, -h / 2), (b / 2, -0.0062, -h / 2), (b / 2, -0.0062, h / 2), (-b / 2, -0.0062, h / 2)], uv=True)
        for k in range(tasten[0]):
            x = -b / 2 + b * (k + 0.5) / tasten[0]
            for z in (h / 2 + r * 0.52, -h / 2 - r * 0.52): block('Taste', (b / tasten[0] * 0.72, 0.008, 0.012), (x, -0.008, z), 0.002, 1)
        if rippe:
            for sx in (-1, 1): rippen((sx * (b / 2 + r * 0.55), -0.004, -h / 2 + 0.008), (sx * (b / 2 + r * 0.55), -0.004, h / 2 - 0.008), 9, r * 0.6, 0.0045, 0.006, DKL)
        else:
            for k in range(tasten[1]):
                z = -h / 2 + h * (k + 0.5) / tasten[1]
                for x in (b / 2 + r * 0.52, -b / 2 - r * 0.52): block('Taste', (0.012, 0.008, h / tasten[1] * 0.7), (x, -0.008, z), 0.002, 1)
        for sx in (-1, 1):
            for sz in (-1, 1): bolzen((sx * (gb / 2 - 0.014), -0.004, sz * (gh / 2 - 0.006)), 0.0035, 'Y', 'Metall', False, 0.002)
        quader('Licht Warm', (0.01, 0.001, 0.003), (gb / 2 - 0.03, -0.0045, gh / 2 - 0.007), 0)

def melder(x, z, m, b=0.036, h=0.016):
    block(DKL, (b + 0.008, 0.01, h + 0.008), (x, 0.0, z), 0.002, 1); quader(m, (b, 0.003, h), (x, -0.0055, z), 0.001)

def instrumente():
    with Platz(AUGE):
        yf, zt, zu = 0.64, -0.17, -0.66
        # Träger: dunkler Körper zwischen den roten Bogenpfosten, oben der Blendschutz mit weicher Kante
        profil(DKL, [(-0.52, zu), (0.52, zu), (0.54, zu + 0.16), (0.52, zt - 0.02), (0.46, zt + 0.02), (-0.46, zt + 0.02), (-0.52, zt - 0.02), (-0.54, zu + 0.16)], 0.32, (0, yf + 0.2, 0), 0.016, 3, achse='Y')
        profil(DKL, [(-0.53, 0.0), (0.53, 0.0), (0.5, 0.04), (-0.5, 0.04)], 0.3, (0, yf + 0.03, zt + 0.004), 0.012, 3, achse='Y')
        rohr('Gummi', [(-0.5, yf - 0.115, zt + 0.03), (0.5, yf - 0.115, zt + 0.03)], 0.013, 10)
        lichtleiste('Licht Kalt', (-0.46, yf - 0.1, zt - 0.004), (0.46, yf - 0.1, zt - 0.004), 0.004, 0.003)
        with Platz((0, yf, (zt + zu) / 2), -14, 0, 0):
            H = zt - zu - 0.04
            block(DKL, (1.0, 0.012, H), (0, 0.05, 0), 0.008, 2)      # Rückwand des Trägers, Geräte stehen 4 cm davor
            for z in (0.07, -0.135): balken(ALU, (-0.49, 0.036, z), (0.49, 0.036, z), 0.014, 0.03, 0.004, 2)      # Tragschienen hinter den Geräten
            for sx in (-1, 1): balken(ALU, (sx * 0.15, 0.036, -H / 2 + 0.01), (sx * 0.15, 0.036, H / 2 - 0.03), 0.014, 0.024, 0.004, 2)
            for sx in (-1, 1): bolzenreihe((sx * 0.485, -0.003, -H / 2 + 0.02), (sx * 0.485, -0.003, H / 2 - 0.02), 5, 0.0045)
            # Melderzeile unter dem Blendschutz
            for k in range(10): melder(-0.27 + k * 0.06, H / 2 - 0.022, ('Licht Rot', 'Licht Warm', HELL, 'Licht Gruen', HELL, HELL, 'Licht Warm', HELL, 'Licht Gruen', 'Licht Rot')[k], 0.044, 0.014)
            # obere Reihe: Waffen, Lage, Systeme
            zo = 0.07
            anzeige8('Waffen', 0.2, 0.14, (-0.3, -0.012, zo), 0, 6)
            anzeige8('Lage', 0.25, 0.147, (0.0, -0.014, zo))
            anzeige8('Systeme', 0.2, 0.14, (0.3, -0.012, zo), 0, -6)
            # untere Reihe: Ziel und Antrieb außen, in der Mitte Funkzeile mit Tastenblock, dazwischen Drehgeber
            zn = -0.135
            anzeige8('Ziel', 0.15, 0.105, (-0.33, -0.012, zn), 0, 6, False, (4, 3))
            anzeige8('Antrieb', 0.14, 0.11, (0.335, -0.012, zn), 0, -6, False, (4, 3))
            with Platz((0, -0.006, zn)):
                block(DKL, (0.3, 0.02, 0.13), (0, 0.004, 0), 0.008, 2)
                quader('Schirmglas', (0.2, 0.004, 0.034), (0, -0.007, 0.038), 0)
                flaeche('Schirm Funk', [(-0.095, -0.0095, 0.023), (0.095, -0.0095, 0.023), (0.095, -0.0095, 0.053), (-0.095, -0.0095, 0.053)], uv=True)
                for i in range(6):
                    for j in range(2): block('Taste', (0.026, 0.008, 0.02), (-0.08 + i * 0.032, -0.008, -0.012 - j * 0.028), 0.003, 1)
                for sx in (-1, 1): bolzen((sx * 0.138, -0.006, 0.052), 0.004); bolzen((sx * 0.138, -0.006, -0.052), 0.004)
            for sx in (-1, 1): drehgeber((sx * 0.195, -0.004, zn + 0.03), 0.02, 'Licht Kalt'); drehgeber((sx * 0.195, -0.004, zn - 0.035), 0.016, 'Licht Warm')
            aufkleber('typ', 0.2, (0, -0.004, -H / 2 + 0.022))
        # HUD: Projektor im Blendschutz, schräges Glas im Metallrahmen, Sichtbild additiv
        block(DKL, (0.24, 0.14, 0.045), (0, yf + 0.02, zt + 0.062), 0.012, 3)
        quader('Schirmglas', (0.17, 0.08, 0.003), (0, yf + 0.025, zt + 0.086), 0.001)
        with Platz((0, yf + 0.06, zt + 0.086), 34, 0, 0):
            for sx in (-1, 1): balken('Metall', (sx * 0.14, 0, 0.0), (sx * 0.14, 0, 0.19), 0.012, 0.014, 0.003, 2)
            balken('Metall', (-0.14, 0, 0.19), (0.14, 0, 0.19), 0.012, 0.014, 0.003, 2)
            flaeche('Glas', [(-0.134, 0.0, 0.008), (0.134, 0.0, 0.008), (0.134, 0.0, 0.185), (-0.134, 0.0, 0.185)])
            flaeche('Schirm Holo', [(-0.126, -0.002, 0.055), (0.126, -0.002, 0.055), (0.126, -0.002, 0.139), (-0.126, -0.002, 0.139)], uv=True)
        # Deck unter der Scheibe bis an die Unterkante des Glases, Mittelrippe, Lüftungslamellen, Kennung
        bm = bmesh.new()
        vorn = [Vector((max(0.0, x - 0.02), y, z - 0.03)) for x, y, z in RING if y > 0.9]
        pts = [Vector((-p.x, p.y, p.z)) for p in vorn[:-1]] + [vorn[-1]] + list(reversed(vorn[:-1]))
        hinten = [Vector((x, yf + 0.17, zt - 0.01 - abs(x) * 0.08)) for x in (-0.75, -0.5, -0.25, 0.0, 0.25, 0.5, 0.75)]
        vr = [pts[int(round(i * (len(pts) - 1) / 6))] for i in range(7)]
        va = [bm.verts.new(p) for p in hinten]; vb = [bm.verts.new(p) for p in vr]
        for i in range(6): bm.faces.new((va[i], va[i + 1], vb[i + 1], vb[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        _ab(bm, 'Verkleidung')
        profil(DKL, [(-0.06, 0.0), (0.06, 0.0), (0.04, 0.035), (-0.04, 0.035)], 1.3, (0, yf + 0.85, zt - 0.15), 0.008, 2, rx=-8, achse='Y')
        for s in (-1, 1):
            for k in range(6): block('Metall', (0.15, 0.012, 0.004), (s * 0.32, yf + 0.34 + k * 0.04, zt - 0.04 - k * 0.006), 0.0015, 1)
            balken(ROT, (s * 0.15, yf + 0.2, zt - 0.012), (s * 0.15, yf + 1.3, zt - 0.168), 0.01, 0.005, 0.0015, 1)

# =====================================================================================
# Schubeinheit, Knüppel, Seitenkonsolen (Runde 3: durchgehende Konsolen aus einzelnen Bedienfeldern, Knüppel neu geformt)
# =====================================================================================
KB, KX, ZO = 0.198, 0.499, -0.5        # Breite der Seitenkonsole, Mitte (|x|), Höhe des Decks unter dem Auge
KY0, KY1, KYR, KW = -0.56, 0.665, 0.40, 18.0      # Konsole von … bis …; ab KYR steigt das Deck nach vorn an (Winkel KW)
PD = 0.006                             # Dicke der Frontplatten

def deck(s, y):
    """Rahmen eines Bedienfelds auf dem flachen Deck: X quer, Z nach vorn, −Y nach oben"""
    return Platz((s * KX, y, ZO - PD), -90, 0, 0)

def schraege(s, l):
    """Rahmen eines Bedienfelds auf der Schräge vorn; l = Abstand von der Knickkante entlang der Schräge"""
    return Platz(m=Matrix.Translation((s * KX, KYR, ZO - PD)) @ Matrix.Rotation(math.radians(KW), 4, 'X') @ Matrix.Translation((0, l, 0)) @ Matrix.Rotation(math.radians(-90), 4, 'X'))

def bedienfeld(b, h, legende=None, nr=None, lb=None):
    frontplatte(b, h, legende, nr, dick=PD, lb=lb); return Platz((0, -PD, 0))

def konsole(s):
    """Seitenkonsole (s = −1 links, +1 rechts): Wanne am Fachwerk, vorn zum Piloten hin ansteigend; Rahmen aus hellem Aluminium, dazwischen die Bedienfelder"""
    cx = s * KX; xi = cx - s * KB / 2; xa = cx + s * KB / 2; h = KB / 2
    L = (KY1 - KYR) / math.cos(math.radians(KW)); dz = (KY1 - KYR) * math.tan(math.radians(KW))
    # Wanne: innen (zum Sitz) senkrechte Wange, darunter Schräge nach außen
    profil(DKL, [(-s * h, 0.0), (-s * h, -0.05), (-s * (h - 0.07), -0.13), (s * h, -0.13), (s * h, 0.0)], KY1 - KY0, (cx, (KY0 + KY1) / 2, ZO - PD), 0.008, 2, achse='Y')
    profil(DKL, [(KYR - 0.004, -0.04), (KY1, -0.04), (KY1, dz), (KYR - 0.004, 0.0)], KB, (cx, 0, ZO - PD), 0.006, 2, achse='X')
    # Rahmen: Schienen innen und außen, Abschluss hinten und vorn, Querstege zwischen den Feldern setzen die Felder selbst (Schattenfuge)
    for sx in (-1, 1):
        x = cx + sx * (h - 0.007)
        balken(ALU, (x, KY0, ZO - 0.002), (x, KYR + 0.002, ZO - 0.002), 0.014, 0.018, 0.005, 2)
        with Platz((0, KYR, ZO - PD), KW, 0, 0): balken(ALU, (x, -0.002, 0.004), (x, L, 0.004), 0.014, 0.018, 0.005, 2)
    block(ALU, (KB, 0.016, 0.02), (cx, KY0 + 0.004, ZO - 0.003), 0.006, 2)
    with Platz((0, KYR, ZO - PD), KW, 0, 0): block(ALU, (KB, 0.016, 0.02), (cx, L - 0.004, 0.003), 0.006, 2)
    for y in (KY0 + 0.012, KYR - 0.02, 0.1, -0.24): bolzen((cx - s * (h - 0.007), y, ZO + 0.007), 0.0035, 'Z', 'Metall', False, 0.002); bolzen((cx + s * (h - 0.007), y, ZO + 0.007), 0.0035, 'Z', 'Metall', False, 0.002)
    # Halter zum Fachwerk: rote Laschen an den Pfosten, je zwei Bolzen
    for y in (-0.22, 0.1, 0.42):
        block(ROT, (0.052, 0.08, 0.036), (xa + s * 0.02, y, ZO - 0.036), 0.007, 2)
        for dy in (-0.022, 0.022): bolzen((xa + s * 0.022, y + dy, ZO - 0.018), 0.0055, 'Z')
    # Wange zum Sitz: Schraubenreihe, Kennung, Lüftungsschlitze; darunter der Kabelbaum mit Steckern
    ach = '-X' if s > 0 else 'X'
    bolzenreihe((xi, KY0 + 0.04, ZO - 0.048), (xi, KYR + 0.2, ZO - 0.048), 9, 0.0035, ach)
    with Platz((xi - s * 0.0006, 0.06, ZO - 0.026), 0, 0, -90 * s): aufkleber('kennung' if s > 0 else 'typ', 0.12, (0, 0, 0))
    for k in range(5): langloch((xi - s * 0.0004, -0.34 + k * 0.03, ZO - 0.026), 0.022, 0.006, 'Z', 'Fuge', 0.0012, 'X')
    xk = cx - s * (h - 0.03) - s * 0.012
    kabelbaum([(xk, KY0 + 0.03, ZO - 0.105), (xk, -0.2, ZO - 0.105), (xk, 0.2, ZO - 0.105), (xk, KY1 - 0.03, ZO - 0.105)], 3, 0.0045)
    for y in (-0.05, 0.33):
        with Platz((xk, y, ZO - 0.1)): zyl('Metall', 0.011, 0.03, (0, 0, 0), 'Y', 12, 0.002); zyl(ALU, 0.013, 0.01, (0, 0, 0), 'Y', 12, 0.002)

def schubeinheit(ort):
    """links: gerundetes Gehäuse in der Konsole, Kulisse oben, Hebel mit geformtem Griff, Reibrad an der Innenseite. Liefert Griffpunkt und Drehpunkt."""
    with Platz(ort):
        koerper(ALU, [(0.008, 0.01, 0.02, 0.07, 0.15, 4.0), (0.02, 0.01, 0.02, 0.074, 0.156, 4.0), (0.075, 0.01, 0.02, 0.074, 0.156, 4.0), (0.092, 0.01, 0.02, 0.066, 0.148, 4.0), (0.098, 0.01, 0.02, 0.05, 0.13, 4.0)], 24)
        block('Fuge', (0.02, 0.22, 0.004), (0.01, 0.02, 0.099), 0.002, 1)
        aufkleber('schub', 0.2, (-0.036, 0.02, 0.0992), rx=-90, rz=90)
        for sx in (-1, 1): bolzenreihe((0.01 + sx * 0.076, -0.09, 0.07), (0.01 + sx * 0.076, 0.13, 0.07), 3, 0.005, 'X' if sx > 0 else '-X', 'Metall')
        # Reibrad (Gängigkeit des Hebels) und Rastknopf an der Seite zum Piloten
        zyl('Formteil matt', 0.02, 0.012, (0.092, -0.07, 0.068), 'X', 18, 0.003)
        for k in range(12): quader(DKL, (0.012, 0.004, 0.003), (0.092, -0.07 + math.sin(k * PI / 6) * 0.02, 0.068 + math.cos(k * PI / 6) * 0.02), 0.0008, rx=-k * 30)
        zyl('Warnrot', 0.006, 0.01, (0.089, 0.1, 0.072), 'X', 10, 0.0015)
        # zwei Daumentasten vorn auf dem Gehäuse, Kontrolllicht
        for k in range(2): block('Taste', (0.022, 0.02, 0.006), (-0.006 + k * 0.03, 0.148, 0.097), 0.002, 1)
        quader('Licht Warm', (0.05, 0.004, 0.0015), (0.01, 0.128, 0.0985), 0)
        # Hebel: zwei Wangen, oben der Griff quer; beweglich um die Achse im Gehäuse
        p = welt((0.01, 0.02, 0.05))
        with Platz((0.01, 0.02, 0.05), -8, 0, 0), Marke(1):
            for sx in (-1, 1): block('Metall', (0.006, 0.026, 0.13), (sx * 0.008, 0, 0.075), 0.003, 1)
            zyl('Metall', 0.012, 0.03, (0, 0, 0.0), 'X', 14, 0.002)
            with Platz((0.012, 0.0, 0.165), 0, 90, 0):      # Griff quer zur Flugrichtung, liegt in der Hand
                koerper(DKL, [(-0.058, 0.0, 0.0, 0.016, 0.02), (-0.05, 0.0, 0.0, 0.024, 0.03), (-0.02, 0.002, 0.0, 0.027, 0.034), (0.02, 0.002, 0.0, 0.027, 0.034), (0.045, 0.0, 0.0, 0.025, 0.031), (0.058, 0.0, 0.0, 0.017, 0.022)], 16, 2.4)
                for k in range(5): zyl('Gummi', 0.0285, 0.006, (0.001, 0, -0.03 + k * 0.014), 'Z', 16, 0.0015)
                zyl('Warnrot', 0.007, 0.006, (-0.012, -0.03, 0.03), 'Y', 10, 0.0015); block('Taste', (0.012, 0.008, 0.016), (0.008, -0.031, 0.03), 0.002, 1)
                zyl('Metall', 0.009, 0.01, (0.0, -0.032, -0.03), 'Y', 10, 0.002); zyl('Gummi', 0.0055, 0.008, (0.0, -0.04, -0.03), 'Y', 8)
                quader('Licht Warm', (0.003, 0.001, 0.04), (0.022, -0.0335, 0.0), 0)
            g = welt((0.012, 0.0, 0.165))
    return g, p

def konsole_links():
    s = -1; konsole(s)
    # L1 auf der Schräge: Fahrwerk – Hebel mit Radgriff in der Kulisse, drei grüne Melder, Bremsgriff, Notausfahren unter der Klappe
    with schraege(s, 0.142), bedienfeld(0.168, 0.255, 'l_fahrwerk', 'p_l1'):
        block(ALU, (0.034, 0.004, 0.124), (-0.045, -0.002, 0.02), 0.003, 1); langloch((-0.045, -0.0042, 0.02), 0.1, 0.012, 'Z')
        for z in (0.066, -0.026): quader('Schrift', (0.01, 0.0006, 0.0014), (-0.024, -0.0003, z), 0)
        rohr('Metall', [(-0.045, -0.002, 0.05), (-0.045, -0.058, 0.058)], 0.0042, 8)
        zyl('Gummi', 0.02, 0.016, (-0.045, -0.064, 0.059), 'X', 18, 0.005); zyl(ALU, 0.011, 0.018, (-0.045, -0.064, 0.059), 'X', 12, 0.002)
        for x, z in ((0.04, 0.072), (0.016, 0.042), (0.064, 0.042)): leuchttaste(x, z, 0.022, 0.016, 'Licht Gruen')
        aufkleber('l_bremse', 0.07, (0.035, 0, 0.008), hub=0.0007)
        zyl('Fuge', 0.024, 0.0016, (0.035, -0.0008, -0.04), 'Y', 20); griff_t(0.035, -0.04, 0.052, 'Warnrot')
        aufkleber('l_hydraulik', 0.06, (-0.04, 0, -0.06), hub=0.0007); kipp(-0.045, -0.092, True)
        aufkleber('pfeil', 0.02, (0.0, 0, -0.095), hub=0.0007)
    # L2: Triebwerk – Wahlschalter mit Stufen, Zündung unter Klappen, Starttasten
    with deck(s, 0.307), bedienfeld(0.168, 0.174, 'l_triebwerk', 'p_l2'):
        aufkleber('stufen', 0.07, (-0.04, 0, 0.034), hub=0.0007); knopf(-0.04, -0.006, 0.014, None, zeiger=55.0)
        aufkleber('l_zuendung', 0.058, (0.047, 0, 0.044), hub=0.0007); kipp(0.03, 0.004, True); kipp(0.064, 0.004, True, oben=False)
        aufkleber('l_start', 0.05, (-0.044, 0, -0.037), hub=0.0007)
        leuchttaste(-0.054, -0.06, 0.024, 0.016, 'Licht Warm'); leuchttaste(-0.022, -0.06, 0.024, 0.016, 'Licht Gruen'); leuchttaste(0.012, -0.06, 0.024, 0.016, None)
    # Feld um die Schubeinheit
    with deck(s, 0.047): frontplatte(0.168, 0.334, None, None, dick=PD)
    # L3: Trimmung und Licht – Trimmrad halb versenkt, Schieber, zwei Drehknöpfe
    with deck(s, -0.228), bedienfeld(0.168, 0.204, 'l_trimmung', 'p_l3'):
        langloch((-0.05, -0.0004, 0.02), 0.074, 0.02, 'Z')
        zyl('Formteil matt', 0.034, 0.014, (-0.05, 0.006, 0.02), 'X', 26, 0.002)
        for k in range(-5, 6):
            a = math.radians(k * 15); quader(DKL, (0.014, 0.003, 0.0045), (-0.05, 0.006 - math.cos(a) * 0.034, 0.02 + math.sin(a) * 0.034), 0.0008, rx=-k * 15)
        quader('Schrift', (0.004, 0.0034, 0.002), (-0.05, -0.0282, 0.02), 0)
        aufkleber('trimm', 0.028, (-0.012, 0, 0.02), hub=0.0007)
        aufkleber('schieber', 0.013, (-0.06, 0, -0.062), hub=0.0007); langloch((-0.044, -0.0004, -0.062), 0.05, 0.005, 'Z'); block('Taste', (0.02, 0.009, 0.009), (-0.044, -0.0045, -0.052), 0.002, 1)
        aufkleber('aus_ein', 0.011, (-0.021, 0, -0.07), hub=0.0007); kipp(-0.006, -0.07)
        aufkleber('l_licht', 0.055, (0.045, 0, 0.062), hub=0.0007); knopf(0.045, 0.016, 0.0115, 'ring', zeiger=70.0); knopf(0.045, -0.046, 0.0115, 'ring_punkte', zeiger=-60.0)
    # L4: Ablage mit Prüfliste unter dem Gummiband
    with deck(s, -0.4375):
        for sz in (-1, 1): block('Formteil matt', (0.168, 0.012, 0.014), (0, -0.006, sz * 0.0945), 0.004, 2)
        for sx in (-1, 1): block('Formteil matt', (0.014, 0.012, 0.175), (sx * 0.077, -0.006, 0), 0.004, 2)
        quader('Fuge', (0.14, 0.002, 0.175), (0, -0.001, 0), 0)
        with Platz((0.004, -0.003, -0.004), 0, 5, 0):
            quader('Verkleidung', (0.112, 0.002, 0.166), (0, 0, 0), 0.0006); aufkleber('checkliste', 0.108, (0, -0.001, 0), hub=0.0006)
            block('Metall', (0.05, 0.007, 0.014), (0, -0.004, 0.076), 0.002, 1)
        block('Gummi', (0.15, 0.003, 0.012), (0, -0.0065, -0.04), 0.001, 1)

def konsole_rechts():
    s = 1; konsole(s)
    # R1 auf der Schräge: Eingabegerät – Anzeigezeile, Ziffernblock auf eigenem Sockel, Knopf und Tasten
    with schraege(s, 0.142), bedienfeld(0.168, 0.255, 'l_daten', 'p_r1'):
        block(DKL, (0.14, 0.008, 0.038), (0, -0.004, 0.078), 0.003, 2); quader('Schirmglas', (0.126, 0.002, 0.026), (0, -0.0086, 0.078), 0); quader('Licht Kalt', (0.09, 0.0008, 0.007), (-0.012, -0.0098, 0.08), 0)
        block(HELL, (0.13, 0.01, 0.122), (0, -0.005, -0.005), 0.004, 2)
        for i in range(4):
            for j in range(4): block('Taste' if i < 3 else 'Formteil alu', (0.024, 0.008, 0.022), (-0.045 + i * 0.03, -0.013, 0.039 - j * 0.0293), 0.003, 1)
        quader('Licht Gruen', (0.014, 0.0008, 0.003), (0.045, -0.0172, -0.043), 0)
        knopf(-0.044, -0.096, 0.011, 'ring', zeiger=-30.0); leuchttaste(0.0, -0.094, 0.022, 0.015); leuchttaste(0.03, -0.094, 0.022, 0.015, 'Licht Warm')
    # R2: Funk – Frequenzfenster, drei Drehknöpfe mit Skalen, vier Kanaltasten
    with deck(s, 0.3015), bedienfeld(0.168, 0.185, 'l_funk_1', 'p_r2'):
        block(DKL, (0.134, 0.006, 0.028), (0, -0.003, 0.046), 0.003, 2); quader('Schirmglas', (0.124, 0.002, 0.02), (0, -0.0066, 0.046), 0)
        for x in (-0.032, 0.032): quader('Licht Kalt', (0.044, 0.0008, 0.008), (x, -0.0078, 0.046), 0)
        for k, x in enumerate((-0.055, 0.0, 0.055)): knopf(x, -0.002, 0.0115, 'ring', zeiger=(40.0, -75.0, 110.0)[k])
        for k in range(4): leuchttaste(-0.054 + k * 0.036, -0.054, 0.024, 0.014, ('Licht Kalt', 'Licht Warm', None, None)[k])
        aufkleber('l_kennung', 0.05, (-0.046, 0, -0.079), hub=0.0007)
    # R3: Klima – zwei Rundinstrumente, Regler, zwei Kippschalter
    with deck(s, 0.108), bedienfeld(0.168, 0.19, 'l_klima', 'p_r3'):
        uhr(-0.042, 0.018, 0.026, 'uhr_o2', 62.0); uhr(0.042, 0.018, 0.026, 'uhr_druck', -48.0)
        knopf(-0.048, -0.054, 0.011, 'ring_punkte', zeiger=45.0)
        aufkleber('aus_ein', 0.011, (-0.004, 0, -0.052), hub=0.0007); kipp(0.012, -0.052); aufkleber('aus_ein', 0.011, (0.036, 0, -0.052), hub=0.0007); kipp(0.052, -0.052, oben=False)
    # R4: Sicherungen – vier Hauptschalter unter roten Klappen, achtzehn Sicherungen (zwei gezogen), Notstrom
    with deck(s, -0.113), bedienfeld(0.168, 0.24, 'l_sicherungen', 'p_r4'):
        for k in range(4): kipp(-0.054 + k * 0.036, 0.06, True, oben=k != 2)
        for j in range(3):
            quader('Schrift', (0.15, 0.0006, 0.001), (0, -0.0003, 0.003 - j * 0.027), 0)
            for i in range(6): sicherung(-0.0625 + i * 0.025, 0.016 - j * 0.027, (i, j) in ((4, 1), (1, 2)))
        aufkleber('hand', 0.066, (-0.036, 0, -0.088), hub=0.0007); kipp(0.026, -0.092, True)
    # R5: Kanzel-Notabwurf – gelber Zuggriff in der Mulde, Abgasuhr, Notstrom
    with deck(s, -0.389), bedienfeld(0.168, 0.3, None, None):
        aufkleber('warn_kanzel', 0.14, (0, 0, 0.116), hub=0.0007)
        zyl('Fuge', 0.04, 0.0016, (0, -0.0008, 0.05), 'Y', 24); griff_t(0.0, 0.05, 0.074)
        uhr(-0.04, -0.05, 0.026, 'uhr_temp', 25.0)
        aufkleber('l_notstrom', 0.066, (0.036, 0, -0.022), hub=0.0007); kipp(0.04, -0.062, True)
        aufkleber('pfeil_gelb', 0.024, (-0.05, 0, -0.118), hub=0.0007); aufkleber('n2', 0.024, (0.05, 0, -0.118), hub=0.0007)

def griffschnitte():
    """Querschnitte des Knüppelgriffs: Handauflage, Griffstück mit drei Fingermulden vorn und Handballenwölbung hinten, Hals, kantiger Kopf"""
    S = [(0.046, 0.003, -0.003, 0.026, 0.03), (0.052, 0.005, -0.006, 0.04, 0.046), (0.06, 0.005, -0.006, 0.041, 0.047), (0.066, 0.003, -0.004, 0.03, 0.036)]
    for i in range(21):
        t = i / 20; z = 0.07 + t * 0.096
        a = 0.0205 + 0.0018 * math.sin(PI * t); yh = -0.026 - 0.0035 * math.sin(PI * t) - 0.004 * t; yv = 0.0235 + 0.0045 * math.cos(2 * PI * t * 3) - 0.003 * t
        S.append((z, 0.0, (yv + yh) / 2, a, (yv - yh) / 2, 2.4))
    # Kopf: Rückseite um gut 20° nach vorn geneigt (dort sitzt die Bedienfläche), Stirn nach vorn überhängend
    S += [(0.174, 0.0, -0.006, 0.0235, 0.027, 2.8), (0.186, 0.0, -0.008, 0.031, 0.034, 3.4), (0.2, 0.0, -0.004, 0.034, 0.035, 3.8), (0.225, 0.0, 0.004, 0.034, 0.032, 3.8), (0.245, 0.0, 0.01, 0.031, 0.028, 3.6), (0.254, 0.0, 0.012, 0.023, 0.02, 3.0)]
    return S

def knueppel_fein(ort):
    """Mittelknüppel: Kardangehäuse mit Faltenbalg, Schaft mit Klemmring, geformter Griff (beweglich) mit Fingermulden, Handauflage, Abzug, Hebel
    vor dem Griff, Kopf mit schräger Bedienfläche (Kreuzschalter, Daumenstick, rote Auslösung). Liefert den Griffpunkt."""
    with Platz(ort):
        koerper(HELL, [(0.0, 0, 0, 0.07, 0.078, 5.0), (0.01, 0, 0, 0.074, 0.082, 5.0), (0.03, 0, 0, 0.074, 0.082, 5.0), (0.04, 0, 0, 0.064, 0.072, 5.0)], 28)
        for sx in (-1, 1):
            for sy in (-1, 1): bolzen((sx * 0.052, sy * 0.06, 0.039), 0.0055, 'Z')
        zyl(ALU, 0.056, 0.01, (0, 0, 0.044), 'Z', 28, 0.003)
        for k in range(8): bolzen((0.049 * math.cos(k * PI / 4 + 0.4), 0.049 * math.sin(k * PI / 4 + 0.4), 0.048), 0.003, 'Z', 'Metall', False, 0.002)
        koerper('Gummi', [(0.048 + k * 0.0052, 0, 0, (0.046 - k * 0.0028) - (0.007 if k % 2 else 0), (0.046 - k * 0.0028) - (0.007 if k % 2 else 0), 2.0) for k in range(10)], 22)      # Faltenbalg
        zyl('Metall', 0.012, 0.03, (0.07, -0.02, 0.02), 'X', 12, 0.002); rohr('Kabel', [(0.085, -0.02, 0.02), (0.11, -0.02, 0.01), (0.1, 0.03, -0.03)], 0.005, 8, rund=0.02)      # Stecker mit Leitung
        aufkleber('n1', 0.026, (-0.03, -0.0822, 0.02))
        with Platz((0, 0, 0.06), -10, 0, 0), Marke(2):
            zyl('Metall', 0.011, 0.06, (0, 0, 0.03), 'Z', 12)
            zyl(ALU, 0.017, 0.012, (0, 0, 0.04), 'Z', 16, 0.003); bolzen((0.017, 0, 0.04), 0.003, 'X', 'Metall', False, 0.003)
            S = griffschnitte(); koerper(DKL, S, 22, 2.6)
            koerper('Fuge', [(z, cx, cy, 0.0007, b + 0.0005, 2.0) for z, cx, cy, a, b, *_ in S[4:]], 22, 2.0)      # Trennfuge der beiden Halbschalen
            for sx in (-1, 1): block('Gummi', (0.006, 0.03, 0.08), (sx * 0.0196, -0.004, 0.118), 0.0028, 2)      # Griffeinlagen aus Gummi
            for z, x, y in ((0.082, 0.021, 0.008), (0.155, 0.021, 0.008), (0.232, 0.0335, 0.012)): zyl('Fuge', 0.0042, 0.002, (-x, y, z), 'X', 10); zyl('Metall', 0.0026, 0.003, (-x, y, z), 'X', 6)
            # Abzug mit Drehstift, darunter der Hebel vor den Fingern; Daumenauflage links
            profil('Warnrot', [(0.022, 0.19), (0.04, 0.184), (0.047, 0.166), (0.042, 0.148), (0.031, 0.144), (0.035, 0.16), (0.031, 0.173), (0.02, 0.178)], 0.014, (0, 0, 0), 0.002, 1, achse='X')
            zyl('Metall', 0.003, 0.032, (0, 0.027, 0.186), 'X', 8)
            balken('Metall', (0, 0.018, 0.071), (0, 0.047, 0.076), 0.012, 0.004, 0.0015, 1); balken('Metall', (0, 0.0465, 0.075), (0, 0.05, 0.118), 0.012, 0.004, 0.0015, 1)
            zyl('Metall', 0.0045, 0.022, (0, 0.019, 0.071), 'X', 8)
            koerper(DKL, [(0.162, -0.03, -0.012, 0.012, 0.018, 2.6), (0.166, -0.032, -0.012, 0.016, 0.022, 2.6), (0.172, -0.03, -0.012, 0.012, 0.018, 2.6)], 14)
            zyl(ALU, 0.0255, 0.004, (0, -0.0065, 0.1735), 'Z', 20, 0.001)      # heller Ring zwischen Griffstück und Kopf
            # Kopf: Bedienfläche auf der geneigten Rückseite – Kreuzschalter, Kegelschalter, Daumenstick, rote Auslösung, Taste
            with Platz((0, -0.0335, 0.2145), -21.5, 0, 0):
                block('Formteil matt', (0.058, 0.007, 0.06), (0, 0.0015, 0), 0.004, 2)
                for sx in (-1, 1):
                    for sz in (-1, 1): zyl('Metall', 0.002, 0.002, (sx * 0.024, -0.0025, sz * 0.025), 'Y', 6)
                zyl('Metall', 0.0095, 0.005, (-0.012, -0.0045, 0.014), 'Y', 14, 0.0015)
                quader(ALU, (0.018, 0.007, 0.005), (-0.012, -0.009, 0.014), 0.0012); quader(ALU, (0.005, 0.007, 0.018), (-0.012, -0.009, 0.014), 0.0012); zyl(ALU, 0.004, 0.009, (-0.012, -0.01, 0.014), 'Y', 8)
                zyl('Metall', 0.0085, 0.004, (0.013, -0.004, 0.015), 'Y', 14, 0.001); zyl(ALU, 0.0075, 0.008, (0.013, -0.009, 0.015), 'Y', 12, 0.0, 0.0035)
                zyl(ALU, 0.0085, 0.005, (-0.013, -0.0045, -0.011), 'Y', 14, 0.0015); zyl('Gummi', 0.0058, 0.009, (-0.013, -0.008, -0.011), 'Y', 10, 0.002)
                zyl(DKL, 0.009, 0.004, (0.014, -0.004, -0.008), 'Y', 14, 0.001); zyl('Warnrot', 0.0066, 0.007, (0.014, -0.0065, -0.008), 'Y', 14, 0.0018)
                block('Taste', (0.012, 0.006, 0.007), (0.002, -0.005, -0.023), 0.0015, 1)
                quader('Licht Warm', (0.005, 0.0008, 0.002), (0.001, -0.0024, 0.001), 0)
            block('Taste', (0.006, 0.014, 0.012), (-0.035, 0.004, 0.206), 0.002, 1)      # Seitentaste für den Daumen
            zyl(ALU, 0.006, 0.006, (0.0345, 0.004, 0.212), 'X', 10, 0.0015)
        g = welt((0, -0.004 - math.sin(math.radians(10)) * 0.12, 0.06 + 0.115))
    return g

def steuerung():
    with Platz(AUGE):
        # Säule des Knüppels: Fußflansch, kantige Säule mit Knotenrippen, Wartungsdeckel, Klemmband mit Hebel, Leitungen
        ys = 0.5
        with Platz((0, ys, BODEN)):
            block(HELL, (0.2, 0.27, 0.014), (0, 0, 0.007), 0.005, 2)
            for sx in (-1, 1):
                for y in (-0.11, 0, 0.11): bolzen((sx * 0.085, y, 0.014), 0.006, 'Z')
                profil(DKL, [(sx * 0.05, 0.014), (sx * 0.092, 0.014), (sx * 0.05, 0.17)], 0.014, (0, 0, 0), 0.003, 1, achse='Y')
            koerper(DKL, [(0.014, 0, 0, 0.062, 0.1, 4.0), (0.05, 0, 0, 0.058, 0.094, 4.0), (0.3, 0, 0, 0.046, 0.075, 4.0), (0.41, 0, 0, 0.046, 0.075, 4.0), (0.44, 0, 0, 0.06, 0.082, 4.0), (0.46, 0, 0, 0.07, 0.084, 4.0)], 24)
            koerper(ALU, [(0.325, 0, 0, 0.0485, 0.0775, 4.0), (0.33, 0, 0, 0.0495, 0.0785, 4.0), (0.352, 0, 0, 0.0495, 0.0785, 4.0), (0.357, 0, 0, 0.0485, 0.0775, 4.0)], 24)
            balken('Metall', (0.05, -0.03, 0.341), (0.085, -0.06, 0.341), 0.008, 0.008, 0.002, 1); kugel('Warnrot', 0.009, (0.088, -0.063, 0.341), 10)
            with Platz((0, -0.086, 0.2), -4.6, 0, 0):
                frontplatte(0.07, 0.15, None, None, dick=0.004); aufkleber('warn', 0.036, (0, -0.004, 0.03)); aufkleber('n1', 0.03, (0, -0.004, -0.03))
            block(ALU, (0.15, 0.18, 0.014), (0, 0, 0.467), 0.005, 2)
            kabelbaum([(0.064, 0.03, 0.03), (0.058, 0.03, 0.25), (0.062, 0.03, 0.44)], 2, 0.005)
        gr = knueppel_fein((0, ys, BODEN + 0.474))
        gl, pl = schubeinheit((-KX - 0.01, 0.027, ZO - 0.045))
        konsole_links(); konsole_rechts()
    return gl, gr, pl

def baue():
    sc = neu_szene(); stil_materialien(akzent=(0.07, 0.009, 0.008), kalt=(0.5, 0.78, 1.0), warm=(1.0, 0.55, 0.2))
    # matt statt glänzend: Pulverlack rau, Formteile seidenmatt bis matt; Polster aus feinem Gewebe (im Spiel Muster „Stoff fein“)
    umfaerben('Akzent', metal=0.0, rough=0.66); umfaerben('Formteil', rough=0.58); umfaerben('Formteil hell', (0.02, 0.021, 0.023), rough=0.52); umfaerben('Verkleidung', rough=0.75)
    umfaerben('Warnrot', (0.2, 0.014, 0.01), rough=0.5); umfaerben('Warngelb', (0.42, 0.28, 0.015))      # Schutzklappen und Zuggriffe: im Spiel verstärkt der Shader das gebackene Licht, das Rot der Bibliothek leuchtete flach
    mat('Stoff fein', (0.022, 0.023, 0.026), 0.0, 0.95); mat('Stoff fein rot', (0.045, 0.006, 0.006), 0.0, 0.95); mat('Formteil matt', (0.03, 0.031, 0.034), 0.05, 0.62)
    mat('Fuge', (0.01, 0.01, 0.012), 0.2, 0.8); mat('Spiegel', (0.09, 0.095, 0.1), 1.0, 0.05);      # dunkel: der Shader verstärkt das gebackene Licht, ein heller Spiegel leuchtete wie eine Lampe
    mat('Kanzel Glas', (0.5, 0.6, 0.65), 0.0, 0.04, alpha=0.08); mat('Formteil alu', (0.05, 0.052, 0.056), 0.45, 0.36)      # grau lackiertes Aluminium. Dunkel gewählt: der Shader verstärkt das gebackene Licht (für fast schwarze Flächen ausgelegt), mittleres Grau brennt aus; blankes Metall spiegelte die Umgebung weiß
    a = mat('Aufkleber', (0.8, 0.8, 0.78), 0.0, 0.6)
    try:      # für die Blender-Bilder: Atlas als Farbe und Alpha (das Spiel lädt ihn selbst)
        img = bpy.data.images.load(os.path.join(B, '..', '..', 'tex-world', 'cp_aufkleber@2048.png')); t = a.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
        bs = next(n for n in a.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); a.node_tree.links.new(t.outputs['Color'], bs.inputs['Base Color']); a.node_tree.links.new(t.outputs['Alpha'], bs.inputs['Alpha'])
        for k, v in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND')):
            try: setattr(a, k, v)
            except Exception: pass
    except Exception as ex: print('Atlas fehlt:', ex)
    for n in ('Lage', 'Systeme', 'Waffen', 'Funk', 'Ziel', 'Antrieb'): mat('Schirm ' + n, (0.0, 0.0, 0.0), 0.0, 0.2, (1.0, 0.6, 0.2), 2.2)
    mat('Schirm Holo', (0, 0, 0), 0.0, 0.1, alpha=0.0)
    coll, netze = rumpf_laden(os.path.join(B, '..', '..', 'glb', 'ship', NAME + '.glb'), LAENGE)
    cp = bpy.data.collections.new('Cockpit'); sc.collection.children.link(cp)
    huelle(netze); kanzel(); tragwerk(); schleudersitz(); instrumente(); gl, gr, pl = steuerung()
    SAM.fertig(cp, 'cp')
    g = lambda v: [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
    json.dump({'schiff': NAME, 'laenge': LAENGE, 'auge': g(AUGE), 'griff_l': g(gl), 'griff_r': g(gr), 'fuss_l': g(pl)}, open(os.path.join(B, 'cp-wuerger.json'), 'w'), indent=1)
    return coll, cp

if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    coll, cp = baue()
    for o in list(coll.objects):
        me = o.data; n = me.materials[0].name if me.materials else ''
        if n.startswith(('Cockpit', 'Sitzbezug', 'Gurt', 'Taste', 'Warnstreifen', 'Anzeige', 'LED', 'Licht', 'Gummi', 'Schauglas')): o.hide_render = True
    AN = {'ecke': (-22, -22, 24), 'vorn': (0, -12), 'spiel': (0, 0), 'spiel_l': (-35, -8), 'spiel_r': (35, -8), 'links': (-55, -30), 'rechts': (55, -30), 'unten': (0, -48), 'hinten': (160, -12), 'oben': (0, 30), 'weit': (0, -25, 100), 'oben_v': (0, 28), 'oben_l': (-60, 30), 'oben_h': (150, 25), 'kl': (-52, -50), 'kr': (52, -50), 'kl2': (-80, -55), 'kr2': (80, -55), 'knueppel': (0, -58), 'st1': (-43, -24), 'st2': (0, -32), 'st3': (150, -20)}; ORT = {'st1': Vector((0.3, 0.18, -0.5)), 'st2': Vector((0.0, 0.12, -0.45)), 'st3': Vector((-0.16, 0.8, -0.55))}; FOV = {'st1': 42, 'st2': 40, 'st3': 42, 'kl': 62, 'kr': 62, 'kl2': 62, 'kr2': 62, 'knueppel': 50}
    for a in arg:
        if a.startswith('bild:'):
            k = a[5:]; cam = kamera(k, AUGE + ORT.get(k, Vector((0, 0, 0))), *AN[k][:2], FOV.get(k, 76.0)); bild(os.path.join(B, 'cp-wuerger-%s.jpg' % k), cam, 1280, 720, 64, welt=6.0 if k in ORT else 1.2, sonne=((0.3, 0.2, 0.9), 3.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'CockpitWuerger.blend'))
    print('FERTIG', sum(len(o.data.polygons) for o in cp.objects), 'Flächen')
