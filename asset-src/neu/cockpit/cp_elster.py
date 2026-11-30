# Elster: Cockpit für die Ich-Sicht im Flug (Stil 2, eigene Form).  blender -b --python cp_elster.py -- [bild:spiel bild:spiel_l …]
# Wunsch des Nutzers (30.11.2026): Cockpits sollen nicht in jedem Schiff gleich aussehen. Die Elster ist ein einsitziges Bergbauschiff der Gilde:
#   - große Glasblase: Rundumsicht ist ihr Merkmal. Der Pilot sitzt hoch und aufrecht auf einer Säule (Auge 1,70 m über dem Rumpfboden),
#     damit er über die Brüstung nach unten auf den Felsen sieht
#   - vorn ein flaches Scanner-Pult mit großer Scanner-Anzeige, nur zwei kleine Anzeigen an Armen, die Sicht nach vorn bleibt frei
#   - rechts ein Knüppel mit Laser-Abzug; links kein zweiter Knüppel, sondern die Abbaukonsole (Laserleistung, Fokus, Sprengladungen)
#   - an der linken Wand vier Füllstandsröhren der Erzkanister
#   - hellere Kabine in Altweiß mit Petrol, Anzeigen türkis (Palette im Spiel: cockpit.ts farbe 'petrol')
# Rahmen und Glas kommen aus dem Rumpfmodell (eigene Materialien Kanzelrahmen und Kuppelglas), alles andere ist neu.
import bpy, sys, os, json
B = os.path.dirname(os.path.abspath(__file__))
for f in ('cp_lib.py', 'cp_teile.py'): exec(open(os.path.join(B, f), encoding='utf-8').read())
NAME, LAENGE = 'Elster', 23.1
AUGE = Vector((0.0, 8.3, 1.70))       # Bau-Koordinaten; Spiel: (0, 1.70, −8.3)
DECK = -1.30                          # Kabinenboden (Plattform) unter dem Auge
# Unterkante der Kuppel (rechte Seite, von vorn nach hinten), relativ zum Auge; gemessen mit cp_glas.py
RING = [(0.0, 2.46, -0.47), (0.53, 2.44, -0.47), (1.21, 1.77, -0.48), (1.41, 1.34, -0.49), (1.53, 0.87, -0.45), (1.56, 0.40, -0.35), (1.54, 0.16, -0.27),
        (1.47, -0.16, -0.14), (1.36, -0.45, 0.01), (1.19, -0.70, 0.16), (1.04, -0.83, 0.26), (0.86, -0.93, 0.34), (0.64, -1.01, 0.40), (0.38, -1.06, 0.44), (0.0, -1.07, 0.45)]

def umfaerben(name, col, metal=None, rough=None):
    m = MAT[name]; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); d = json.loads(m['cp'])
    b.inputs['Base Color'].default_value = (*col, 1); d['col'] = list(col)
    if metal is not None: b.inputs['Metallic'].default_value = metal; d['metal'] = metal
    if rough is not None: b.inputs['Roughness'].default_value = rough; d['rough'] = rough
    m['cp'] = json.dumps(d)

def huelle(netze):
    with Platz((0, 0, 0)):
        zone = ((-1.85, AUGE.y - 1.4, AUGE.z - 1.0), (1.85, AUGE.y + 2.8, AUGE.z + 0.6))
        rumpf_teile(netze, 'Kanzelrahmen', zone, 'Rahmen')
        def glas(c): return not (abs(c.x) < 0.25 and 9.2 < c.y < 9.6 and c.z < 1.05)      # ohne die alte HUD-Scheibe
        rumpf_teile(netze, 'Kuppelglas', zone, 'Glas', innen=glas)
        def aussen(c):      # nicht im Raum der Kabine (unter der Kuppel)
            return not (abs(c.x) < 1.6 and AUGE.y - 1.2 < c.y < AUGE.y + 2.6 and c.z > AUGE.z + DECK - 0.6)
        rumpf_teile(netze, r'^(?!.*(Kuppelglas|Kanzelrahmen|Cockpit|Sitzbezug|Gurt|Taste|Anzeige|Leuchte|Sensorglas|Laserlinse)).*', ((-2.6, AUGE.y - 2.0, AUGE.z - 2.6), (2.6, AUGE.y + 3.4, AUGE.z + 0.8)), 'Rumpf innen', innen=aussen)

def band(top, bot, m):
    bm = bmesh.new(); va = [bm.verts.new(p) for p in top]; vb = [bm.verts.new(p) for p in bot]
    for i in range(len(va) - 1): bm.faces.new((va[i], va[i + 1], vb[i + 1], vb[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _ab(bm, m); return bm

# ---------- Kabine: Plattform, Wände bis an die Kuppel, Brüstung, Rückwand ----------
def kabine():
    with Platz(AUGE):
        # Plattform: Trittroste in der Mitte, helle Felder außen; darunter Grund
        platten('Bodenrost', (-0.32, -0.75, DECK), (0.32, -0.75, DECK), (0.32, 1.2, DECK), (-0.32, 1.2, DECK), 1, 4, 0.016, 0.006, 0.004)
        for s in (-1, 1):
            a, b, c, d = (s * 0.32, -0.95, DECK), (s * 1.3, -0.95, DECK), (s * 1.3, 1.5, DECK), (s * 0.32, 1.5, DECK)
            if s > 0: platten('Formteil hell', a, b, c, d, 2, 5, 0.016, 0.006, 0.004)
            else: platten('Formteil hell', b, a, d, c, 2, 5, 0.016, 0.006, 0.004)
            lichtleiste('Licht Warm', (s * 0.33, -0.6, DECK + 0.012), (s * 0.33, 1.1, DECK + 0.012), 0.006, 0.004)
        quader('Rumpf innen', (3.0, 3.6, 0.02), (0, 0.4, DECK - 0.024), 0)
        # Wand rundum: von der Unterkante der Kuppel senkrecht hinunter auf die Plattform (rechts, dann gespiegelt links)
        for s in (1, -1):
            top = [Vector((s * (x - 0.03), y - (0.02 if y < 0 else -0.0), z - 0.04)) for x, y, z in RING]
            bot = [Vector((s * min(x * 0.92, 1.3), y * 0.96, DECK)) for x, y, z in RING]
            bm_ = bmesh.new(); va = [bm_.verts.new(p) for p in top]; vb = [bm_.verts.new(p) for p in bot]
            for i in range(len(va) - 1):
                f = bm_.faces.new((va[i], va[i + 1], vb[i + 1], vb[i]) if s > 0 else (va[i + 1], va[i], vb[i], vb[i + 1]))
            bmesh.ops.recalc_face_normals(bm_, faces=bm_.faces)
            # Normalen zur Kabine hin (nach innen)
            if sum((f.calc_center_median().x * s) * (f.normal.x * s) for f in bm_.faces) > 0: bmesh.ops.reverse_faces(bm_, faces=bm_.faces)
            _ab(bm_, 'Verkleidung')
            # Brüstungsholm an der Kuppel, Dichtung, Lichtband darunter
            rohr('Rahmen', [Vector((s * (x - 0.035), y, z - 0.03)) for x, y, z in RING], 0.03, 6)
            rohr('Gummi', [Vector((s * (x - 0.012), y, z + 0.0)) for x, y, z in RING[:9]], 0.007, 6)
            rohr('Licht Kalt', [Vector((s * (x - 0.07), y, z - 0.09)) for x, y, z in RING[2:9]], 0.005, 6)
        # Rückwand unter der hinteren Kuppelkante: Schott mit Durchstieg zum Rumpf, Spind, Feuerlöscher
        yr = -1.03
        platten('Verkleidung', (1.2, yr, DECK), (-1.2, yr, DECK), (-1.2, yr, 0.42), (1.2, yr, 0.42), 4, 4, 0.014, 0.005, hub=0.004, abwechselnd='Formteil hell')
        quader('Formteil', (0.7, 0.04, 1.35), (0.0, yr + 0.03, DECK + 0.72), 0.03)      # Durchstieg (geschlossen)
        quader('Akzent', (0.7, 0.045, 0.03), (0.0, yr + 0.035, DECK + 1.42), 0.004)
        quader('Schirmglas', (0.24, 0.01, 0.14), (0.0, yr + 0.055, DECK + 1.1), 0.008)
        with Platz((0.0, yr + 0.06, DECK + 1.27), 0, 0, 180): schild('LADERAUM · SCHLEUSE', (0, 0, 0), 0.016)
        with Platz((0.24, yr + 0.06, DECK + 0.72), 0, 0, 180):
            quader('Formteil hell', (0.1, 0.02, 0.15), (0, 0, 0), 0.006); tastenfeld(2, 3, 0.06, 0.09, (0, -0.01, -0.01), 0.5)
        for s in (-1, 1):
            with Platz((s * 0.82, yr + 0.15, DECK + 0.6)):
                quader('Formteil hell', (0.42, 0.26, 1.2), (0, 0, 0), 0.02)      # Spind
                quader('Formteil', (0.4, 0.004, 1.16), (0, -0.131, 0), 0.004)
                for k in range(6): quader('Metall', (0.24, 0.004, 0.008), (0, -0.134, 0.42 + k * 0.025), 0.001)
                zyl('Metall', 0.012, 0.03, (s * -0.15, -0.14, 0.0), 'Y', 10, 0.003)
        zyl('Warnrot', 0.05, 0.36, (0.55, yr + 0.12, DECK + 0.25), 'Z', 16, 0.012); zyl('Metall', 0.02, 0.05, (0.55, yr + 0.12, DECK + 0.46), 'Z', 10, 0.004)
        # Bergbauhelm am Haken neben dem Durchstieg
        kugel('Formteil hell', 0.13, (-0.5, yr + 0.18, DECK + 1.3), 16, (1, 1.1, 0.95)); quader('Schirmglas', (0.2, 0.05, 0.09), (-0.5, yr + 0.31, DECK + 1.29), 0.03)
        zyl('Licht Warm', 0.022, 0.03, (-0.5, yr + 0.18, DECK + 1.44), 'Y', 12, 0.004)

# ---------- Füllstandsröhren der Erzkanister (linke Wand) ----------
def kanister_roehren():
    with Platz(AUGE):
        with Platz((-1.16, -0.42, DECK + 0.62), 0, 0, 78):      # Rahmen an der Wand, zum Sitz gedreht
            quader('Formteil hell', (0.5, 0.06, 0.58), (0, 0.03, 0), 0.02)
            for k in range(4):
                x = -0.18 + k * 0.12
                zyl('Metall', 0.034, 0.03, (x, -0.01, 0.24), 'Z', 16, 0.004); zyl('Metall', 0.034, 0.03, (x, -0.01, -0.24), 'Z', 16, 0.004)
                zyl('Schirmglas', 0.026, 0.45, (x, -0.01, 0.0), 'Z', 16)
                h = 0.12 + 0.07 * k
                zyl('Licht Kalt', 0.0275, h, (x, -0.01, -0.21 + h / 2), 'Z', 16)
                schrift(('FE', 'CU', 'TI', 'KR')[k], 0.022, (x, -0.04, -0.285), 'Schrift')
            schild('ERZKANISTER 1 – 4', (0, -0.002, 0.31), 0.014)

# ---------- Sitz: hoher Arbeitssessel auf einer Säule ----------
# ---------- rechte Wand: Probenfach und Notabwurf der Fracht ----------
def wand_rechts():
    with Platz(AUGE):
        with Platz((1.17, -0.25, DECK + 0.78), 0, 0, -78):      # zum Sitz gedreht
            quader('Formteil hell', (0.52, 0.06, 0.4), (0, 0.03, 0), 0.02)
            quader('Formteil', (0.46, 0.02, 0.22), (0, -0.005, 0.05), 0.006)
            for k in range(6):      # Probenröhrchen im Fach hinter Glas
                x = -0.19 + k * 0.076
                zyl('Metall', 0.016, 0.02, (x, -0.02, 0.15), 'Z', 12, 0.003)
                zyl(('Licht Kalt', 'Licht Warm', 'Licht Kalt', 'Licht Gruen', 'Licht Warm', 'Licht Kalt')[k], 0.012, 0.11, (x, -0.02, 0.07), 'Z', 12)
            schild('PROBEN', (0, -0.002, 0.18), 0.014)
            # Notabwurf: gelb-schwarzer Griff unter einer Klappe
            quader('Warngelb', (0.16, 0.02, 0.08), (0.12, -0.012, -0.13), 0.006)
            stab('Warnrot', (0.06, -0.04, -0.13), (0.18, -0.04, -0.13), 0.022, 0.022, 0.006)
            schild('FRACHT ABWERFEN', (-0.1, -0.002, -0.13), 0.012)
            lichtleiste('Licht Kalt', (-0.24, -0.002, -0.19), (0.24, -0.002, -0.19), 0.004, 0.003)

def sitz_saeule():
    with Platz(AUGE):
        with Platz((0, -0.02, -0.78)):      # Mitte der Sitzfläche oben
            # Säule mit Drehkranz und Fußstütze
            zyl('Formteil hell', 0.2, 0.06, (0, 0, DECK + 0.78 + 0.03), 'Z', 28, 0.01)
            zyl('Metall', 0.075, 0.5, (0, 0, DECK + 0.78 + 0.3), 'Z', 20, 0.006)
            zyl('Formteil', 0.13, 0.05, (0, 0, -0.12), 'Z', 24, 0.008)
            rohr('Metall', [(-0.2, 0.42, -0.42), (-0.2, 0.3, -0.2), (0.2, 0.3, -0.2), (0.2, 0.42, -0.42)], 0.014, 8, rund=0.04)      # Fußstütze vorn
            # Sitzschale: hell, mit petrolfarbenen Polstern; Lehne aufrecht (8°), hohe Kopfstütze, Seitenwangen
            prisma('Formteil hell', [(-0.26, -0.08), (0.26, -0.08), (0.28, 0.03), (-0.28, 0.03)], 0.5, (0, 0.03, -0.04), fase=0.014, achse='Y')
            quader('Stoff', (0.42, 0.44, 0.06), (0, 0.04, 0.01), 0.018, 2)
            for s in (-1, 1): quader('Stoff', (0.07, 0.42, 0.08), (s * 0.24, 0.04, 0.03), 0.022, 2)
            with Platz((0, -0.23, 0.0), 8, 0, 0):
                prisma('Formteil hell', [(-0.25, 0.0), (0.25, 0.0), (0.27, 0.3), (0.22, 0.7), (-0.22, 0.7), (-0.27, 0.3)], 0.07, (0, -0.045, 0), fase=0.016, achse='Y')
                for k in range(3): quader('Stoff', (0.36, 0.045, 0.17), (0, 0.006, 0.12 + k * 0.19), 0.016, 2)
                for s in (-1, 1): stab('Gummi', (s * 0.1, 0.035, 0.6), (s * 0.08, 0.04, 0.16), 0.045, 0.004, 0.001)
                prisma('Formteil hell', [(-0.14, 0.0), (0.14, 0.0), (0.16, 0.12), (0.12, 0.22), (-0.12, 0.22), (-0.16, 0.12)], 0.08, (0, -0.04, 0.72), fase=0.018, achse='Y')
                quader('Stoff', (0.22, 0.04, 0.14), (0, 0.006, 0.82), 0.016, 2)
                quader('Akzent', (0.3, 0.004, 0.025), (0, -0.082, 0.5), 0.002)

# ---------- Armlehnen: rechts Knüppel mit Laser-Abzug, links Abbaukonsole ----------
def armlehnen():
    with Platz(AUGE):
        ya, yb, zo = -0.3, 0.38, -0.64
        for s in (-1, 1):
            # Lehnenkonsole am Sitz: Träger von der Säule, Kasten mit Polster hinten
            prisma('Formteil hell', [(-0.07, -0.18), (0.07, -0.18), (0.08, 0.0), (-0.08, 0.0)], yb - ya, (s * 0.37, (ya + yb) / 2, zo), fase=0.012, achse='Y')
            quader('Stoff', (0.14, 0.22, 0.04), (s * 0.37, ya + 0.13, zo + 0.02), 0.014, 2)
            stab('Metall', (s * 0.37, ya + 0.3, zo - 0.18), (s * 0.12, ya + 0.32, zo - 0.45), 0.04, 0.05, 0.006)
            quader('Licht Kalt', (0.004, yb - ya - 0.08, 0.004), (s * 0.29, (ya + yb) / 2, zo - 0.03), 0)
        # rechts: Steuerknüppel
        gr = knueppel((0.37, 0.2, zo + 0.001), 1, 6.0, 2)
        quader('Formteil', (0.12, 0.1, 0.01), (0.37, 0.02, zo + 0.005), 0.003); tastenfeld(3, 1, 0.1, 0.02, (0.37, 0.02, zo + 0.012), 0.4)
        # links: Abbaukonsole – zwei große Drehregler (Leistung, Fokus), Hitzeband, vier Tasten unter Klappen (Sprengladungen), Handballenauflage
        with Platz((-0.37, 0.0, zo + 0.002)):
            quader('Formteil', (0.15, 0.36, 0.012), (0, 0.12, 0.006), 0.004)
            for k, (y, t) in enumerate(((0.24, 'LEISTUNG'), (0.13, 'FOKUS'))):
                zyl('Formteil hell', 0.036, 0.016, (0, y, 0.02), 'Z', 24, 0.004); zyl('Metall', 0.024, 0.03, (0, y, 0.04), 'Z', 20, 0.004)
                quader('Akzent', (0.004, 0.02, 0.002), (0, y + 0.012, 0.056), 0)
                for a in range(9): quader('Schrift', (0.002, 0.008, 0.0008), (math.sin(math.radians(-120 + a * 30)) * 0.046, y + math.cos(math.radians(-120 + a * 30)) * 0.046, 0.0125), 0, rz=120 - a * 30)
            for k in range(4):
                x, y = -0.042 + k * 0.028, 0.035
                quader('Formteil', (0.022, 0.03, 0.008), (x, y, 0.016), 0.002); quader('Warnrot', (0.02, 0.026, 0.004), (x, y + 0.004, 0.028), 0.002, rx=-30)
            quader('Licht Kalt', (0.012, 0.16, 0.002), (0.06, 0.18, 0.0125), 0)      # Hitzeband
            quader('Gummi', (0.1, 0.1, 0.03), (0, -0.09, 0.02), 0.012)      # Handballenauflage
        gl = welt((-0.37, -0.09, zo + 0.04))
    return gl, gr

# ---------- Scanner-Pult vor den Füßen, zwei Anzeigen an Armen, Sichtgerät ----------
def pult():
    with Platz(AUGE):
        # Pultkörper: von der Plattform bis knapp unter die Sichtlinie, Oberfläche zum Piloten geneigt
        # oben das Pult, darunter ein schmaler Sockel weit vorn: Fußraum für die langen Beine des hoch sitzenden Piloten
        prisma('Formteil hell', [(-0.55, -0.98), (0.55, -0.98), (0.55, -0.66), (0.5, -0.6), (-0.5, -0.6), (-0.55, -0.66)], 0.5, (0, 1.08, 0), fase=0.014, achse='Y')
        prisma('Formteil', [(-0.45, DECK), (0.45, DECK), (0.45, -0.97), (-0.45, -0.97)], 0.18, (0, 1.24, 0), fase=0.01, achse='Y')
        quader('Licht Warm', (0.8, 0.004, 0.006), (0, 0.84, -0.99), 0)
        with Platz((0, 0.98, -0.57), -52, 0, 0):
            quader('Formteil', (1.04, 0.03, 0.44), (0, 0.016, 0), 0.012)
            # große Scanner-Anzeige mit Rahmen
            quader('Formteil hell', (0.56, 0.012, 0.35), (0, -0.002, 0.02), 0.008)
            quader('Schirmglas', (0.5, 0.004, 0.29), (0, -0.009, 0.02), 0)
            flaeche('Schirm Scanner', [(-0.245, -0.0115, -0.12), (0.245, -0.0115, -0.12), (0.245, -0.0115, 0.165), (-0.245, -0.0115, 0.165)], uv=True)
            for sx in (-1, 1):
                tastenfeld(2, 4, 0.08, 0.2, (sx * 0.38, -0.002, 0.02), 0.35)
                zyl('Metall', 0.016, 0.016, (sx * 0.38, -0.01, -0.16), 'Y', 14, 0.003)
            quader('Licht Kalt', (0.5, 0.002, 0.004), (0, -0.01, -0.19), 0)
            schild('SCANNER · REICHWEITE 1900 M', (0, -0.009, 0.205), 0.012)
        # Fußraum: Pedale vor dem Pult
        pedale((0, 0.62, DECK + 0.03), 0.15)
        quader('Verkleidung', (2.9, 0.02, 0.72), (0, 1.34, (DECK - 0.6) / 2), 0.004)      # Stirnwand unter dem vorderen Deck
        # Deck unter der vorderen Kuppel: vom Pult nach vorn bis an die Unterkante des Glases
        vorn = [Vector((x - 0.03, y - 0.02, z - 0.05)) for x, y, z in RING if y > 0.85]
        hinten = [Vector((x, 1.33, -0.6 - abs(x) * 0.05)) for x in (-1.45, -1.0, -0.55, 0.0, 0.55, 1.0, 1.45)]
        rechts = sorted(vorn, key=lambda p: p.x)      # Mitte → außen
        links = [Vector((-p.x, p.y, p.z)) for p in reversed(rechts[1:])]
        bogen = links + rechts
        vr = [bogen[int(round(i * (len(bogen) - 1) / 6))] for i in range(7)]
        bm = bmesh.new(); va = [bm.verts.new(p) for p in hinten]; vb = [bm.verts.new(p) for p in vr]
        for i in range(6): bm.faces.new((va[i], va[i + 1], vb[i + 1], vb[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        _ab(bm, 'Verkleidung')
        # zwei kleine Anzeigen an schlanken Armen neben der Sicht nach vorn: links Erzkanister, rechts Systeme
        for s, art in ((-1, 'Kanister'), (1, 'Systeme')):
            fuss = Vector((s * 0.5, 1.02, -0.6)); kopf = Vector((s * 0.5, 0.86, -0.27))
            stab('Metall', fuss, kopf, 0.025, 0.03, 0.006); zyl('Metall', 0.022, 0.05, kopf, 'X', 12, 0.004)
            with Platz(kopf + Vector((0, -0.02, 0.06)), -12, 0, -s * 28):
                quader('Formteil hell', (0.25, 0.04, 0.18), (0, 0.02, 0), 0.012)
                quader('Schirmglas', (0.22, 0.004, 0.15), (0, -0.002, 0.0), 0)
                flaeche('Schirm ' + art, [(-0.105, -0.0045, -0.07), (0.105, -0.0045, -0.07), (0.105, -0.0045, 0.07), (-0.105, -0.0045, 0.07)], uv=True)
                quader('Licht Kalt', (0.18, 0.002, 0.003), (0, -0.001, -0.085), 0)
        # Sichtgerät über dem Pult (im Spiel additiv: Laser-Zielmarke und Kurs)
        flaeche('Schirm Holo', [(-0.42, 1.6, -0.28), (0.42, 1.6, -0.28), (0.42, 1.6, 0.0), (-0.42, 1.6, 0.0)], uv=True)
        schild('ELSTER · PROSPEKTOR EL-4', (0, 1.335, -0.598), 0.014, rx=0)

def baue():
    sc = neu_szene(); stil_materialien(akzent=(0.0, 0.33, 0.31), kalt=(0.3, 0.95, 0.85), warm=(1.0, 0.82, 0.58))
    # helle Gilde-Kabine: Altweiß und Hellgrau statt fast schwarz, Polster dunkles Petrol
    umfaerben('Formteil hell', (0.2, 0.21, 0.2), 0.1, 0.5); umfaerben('Verkleidung', (0.11, 0.12, 0.12), 0.05, 0.62)
    umfaerben('Formteil', (0.07, 0.08, 0.08), 0.2, 0.45); umfaerben('Stoff', (0.02, 0.09, 0.09), 0.0, 0.8)
    for n in ('Scanner', 'Kanister', 'Systeme'): mat('Schirm ' + n, (0.0, 0.0, 0.0), 0.0, 0.2, (0.3, 0.95, 0.85), 2.2)
    mat('Schirm Holo', (0, 0, 0), 0.0, 0.1, alpha=0.0)
    coll, netze = rumpf_laden(os.path.join(B, '..', '..', 'glb', 'ship', NAME + '.glb'), LAENGE)
    cp = bpy.data.collections.new('Cockpit'); sc.collection.children.link(cp)
    huelle(netze); kabine(); kanister_roehren(); wand_rechts(); sitz_saeule(); gl, gr = armlehnen(); pult()
    SAM.fertig(cp, 'cp')
    g = lambda v: [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
    json.dump({'schiff': NAME, 'laenge': LAENGE, 'auge': g(AUGE), 'griff_l': g(gl), 'griff_r': g(gr), 'fuss_l': g(gl)}, open(os.path.join(B, 'cp-elster.json'), 'w'), indent=1)
    return coll, cp

if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    coll, cp = baue()
    for o in list(coll.objects):      # altes Innenleben, Kanzelrahmen und Glas des Rumpfs für die Bilder ausblenden
        me = o.data; n = me.materials[0].name if me.materials else ''
        if n.startswith(('Cockpit', 'Sitzbezug', 'Gurt', 'Taste', 'Anzeige', 'Kuppelglas', 'Kanzelrahmen')): o.hide_render = True
    AN = {'spiel': (0, 0), 'spiel_l': (-45, -10), 'spiel_r': (45, -10), 'unten': (0, -45), 'hinten': (165, -5), 'links': (-80, -25), 'weit': (0, -20, 100)}
    for a in arg:
        if a.startswith('bild:'):
            k = a[5:]; cam = kamera(k, AUGE, *AN[k]); bild(os.path.join(B, 'cp-elster-%s.jpg' % k), cam, 1280, 720, 48, welt=5.0, sonne=((0.5, 0.35, 0.6), 4.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'CockpitElster.blend'))
    print('FERTIG', sum(len(o.data.polygons) for o in cp.objects), 'Flächen')
