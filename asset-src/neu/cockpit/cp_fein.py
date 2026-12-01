# Feinbaukasten (nach cp_lib.py und cp_teile.py laden): Teile für Cockpits mit mehr Form (seit 01.12.2026, Würger-Studie).
# Anlass: Der Look guter Cockpits kommt aus der Form, nicht aus Texturen: weiche, mehrstufige Fasen an jedem Teil, ein sichtbares Tragwerk in
# Akzentfarbe mit verschraubten Knoten, geschichtete Felder, geformte Griffe, Aufkleber. Rahmen wie im Baukasten: X rechts, Y vorn, Z oben.
ATLAS = json.load(open(os.path.join(B, 'cp-aufkleber.json'), encoding='utf-8')) if os.path.exists(os.path.join(B, 'cp-aufkleber.json')) else None

def block(m, g, ort=(0, 0, 0), r=0.01, seg=3, rx=0.0, ry=0.0, rz=0.0):
    """Quader mit weicher, mehrstufiger Fase"""
    quader(m, g, ort, r, seg, rx, ry, rz)

def profil(m, umriss, tiefe, ort=(0, 0, 0), r=0.008, seg=2, rx=0.0, ry=0.0, rz=0.0, achse='Y'):
    prisma(m, umriss, tiefe, ort, r, seg, rx, ry, rz, achse)

def balken(m, p0, p1, b, h, r=0.008, seg=2, dreh=0.0):
    stab(m, p0, p1, b, h, r, seg, dreh)

def koerper(m, schnitte, n=18, exp=2.6, kappen=True):
    """geformter Körper aus Querschnitten entlang Z: (z, cx, cy, a, b[, exp[, drehung in Grad]]) – Superellipsen mit Halbachsen a (X), b (Y).
    Für Griffe, Gehäuse, Polster. Glatt schattiert (Kanten unter 31° gelten im Export als weich)."""
    bm = bmesh.new(); ringe = []
    for s in schnitte:
        z, cx, cy, a, b = s[:5]; e = s[5] if len(s) > 5 else exp; dr = math.radians(s[6]) if len(s) > 6 else 0.0; ring = []
        for k in range(n):
            t = 2 * PI * k / n; c, si = math.cos(t), math.sin(t)
            x = a * math.copysign(abs(c) ** (2 / e), c); y = b * math.copysign(abs(si) ** (2 / e), si)
            ring.append(bm.verts.new((cx + x * math.cos(dr) - y * math.sin(dr), cy + x * math.sin(dr) + y * math.cos(dr), z)))
        ringe.append(ring)
    for a, b in zip(ringe, ringe[1:]):
        for k in range(n): bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    if kappen: bm.faces.new(list(reversed(ringe[0]))); bm.faces.new(ringe[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _ab(bm, m)

def bolzen(ort, r=0.006, achse='Y', m='Metall', scheibe=True, hoch=0.004):
    """Sechskantkopf mit Unterlegscheibe; Achse zeigt aus der Fläche heraus (bei Y: nach −Y)"""
    d = {'Y': (0, -1, 0), 'X': (1, 0, 0), 'Z': (0, 0, 1), '-X': (-1, 0, 0), '-Z': (0, 0, -1), '+Y': (0, 1, 0)}[achse]; a = achse.strip('+-')
    o = Vector(ort); v = Vector(d)
    if scheibe: zyl(m, r * 1.45, 0.0015, o + v * 0.0008, a, 12)
    zyl(m, r, hoch, o + v * (0.0015 + hoch / 2), a, 6, hoch * 0.25)

def bolzenreihe(p0, p1, n, r=0.005, achse='Y', m='Metall'):
    p0, p1 = Vector(p0), Vector(p1)
    for i in range(n): bolzen(p0 + (p1 - p0) * ((i + 0.5) / n), r, achse, m)

def langloch(ort, l, b, achse='X', m='Fuge', hub=0.0012, senkrecht='Y'):
    """dunkles Langloch auf einer Fläche (liest sich als Erleichterungsbohrung); senkrecht: Flächennormale"""
    g = {('X', 'Y'): (l, hub, b), ('Z', 'Y'): (b, hub, l), ('Y', 'X'): (hub, l, b), ('Z', 'X'): (hub, b, l), ('X', 'Z'): (l, b, hub), ('Y', 'Z'): (b, l, hub)}[(achse, senkrecht)]
    quader(m, g, ort, min(l, b) * 0.45, 3)

def traeger(m, p0, p1, b, h, loecher=0, r=0.005, dreh=0.0, felder=None):
    """gefräster Träger (Doppel-T): zwei Gurte, dazwischen ein dünner Steg mit Rippen; loecher > 0: dunkle Erleichterungslöcher in jedem Feld.
    Von der Seite (quer zum Steg) sieht man Gurte, Rippen und Taschen – nicht mehr einen glatten Kasten."""
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; L = d.length
    if L < 1e-6: return
    q = d.to_track_quat('Y', 'Z').to_matrix().to_4x4(); g = h * 0.2; hs = h - 2 * g
    with Platz(m=Matrix.Translation((p0 + p1) / 2) @ q @ Matrix.Rotation(math.radians(dreh), 4, 'Y')):
        for sz in (-1, 1): quader(m, (b, L, g), (0, 0, sz * (h - g) / 2), min(r, g * 0.4), 2)
        quader(m, (b * 0.36, L, hs + 0.002), (0, 0, 0), 0)
        n = felder if felder is not None else max(1, int(round(L / 0.15)))
        for i in range(n + 1):
            y = min(max(-L / 2 + L * i / n, -L / 2 + 0.005), L / 2 - 0.005); quader(m, (b * 0.92, 0.009, hs + 0.002), (0, y, 0), 0.002, 1)
        if loecher:
            for i in range(n):
                y = -L / 2 + L * (i + 0.5) / n; ll = L / n * 0.5
                for sx in (-1, 1): quader('Fuge', (0.0016, ll, hs * 0.5), (sx * b * 0.181, y, 0), hs * 0.2, 3)

def knoten(ort, g=0.09, achse='X', m='Akzent', dicke=0.006, n=4):
    """Knotenblech: achteckige Platte mit Bolzen, liegt mit der Fläche in Richtung der Achse (X: Fläche zeigt nach ±X)"""
    o = Vector(ort); k = g / 2; c = k * 0.42
    um = [(-k + c, -k), (k - c, -k), (k, -k + c), (k, k - c), (k - c, k), (-k + c, k), (-k, k - c), (-k, -k + c)]
    a = achse.strip('+-'); sg = -1 if achse.startswith('-') else 1
    prisma(m, um, dicke, o, 0.0015, 1, achse={'X': 'X', 'Y': 'Y', 'Z': 'Z'}[a])
    zyl(m, g * 0.2, dicke * 2.6, o + Vector({'X': (sg * dicke * 0.8, 0, 0), 'Y': (0, sg * dicke * 0.8, 0), 'Z': (0, 0, sg * dicke * 0.8)}[a]), a, 18, 0.002)      # Nabe
    zyl('Metall', g * 0.1, 0.004, o + Vector({'X': (sg * dicke * 2.2, 0, 0), 'Y': (0, sg * dicke * 2.2, 0), 'Z': (0, 0, sg * dicke * 2.2)}[a]), a, 6, 0.001)
    for i in range(n):
        w = PI / 4 + i * 2 * PI / n; u, v = math.cos(w) * k * 0.62, math.sin(w) * k * 0.62
        p = {'X': (sg * dicke / 2, u, v), 'Y': (u, sg * dicke / 2, v), 'Z': (u, v, sg * dicke / 2)}[a]
        bolzen(o + Vector(p), g * 0.07, ('-' if sg < 0 else '') + a if a != 'Y' else ('Y' if sg < 0 else '+Y'))

def feld(b, h, ort=(0, 0, 0), m='Formteil', grund='Formteil hell', rand=0.012, tief=0.004, schrauben=True, dick=0.012):
    """eingelassenes Feld in der X/Z-Ebene (zeigt nach −Y): Rahmen ringsum, Grund um „tief“ zurückgesetzt"""
    with Platz(ort):
        for s in (-1, 1):
            block(m, (b, dick, rand), (0, 0, s * (h / 2 - rand / 2)), 0.003, 2)
            block(m, (rand, dick, h - 2 * rand), (s * (b / 2 - rand / 2), 0, 0), 0.003, 2)
        quader(grund, (b - 2 * rand, dick * 0.5, h - 2 * rand), (0, tief + dick * 0.25 - dick / 2 + 0.002, 0), 0)
        if schrauben:
            for sx in (-1, 1):
                for sz in (-1, 1): bolzen((sx * (b / 2 - rand / 2), -dick / 2, sz * (h / 2 - rand / 2)), rand * 0.28, 'Y', 'Metall', False, 0.002)

def rippen(p0, p1, n, b, t, h, m='Formteil'):
    """Reihe kleiner Rippen (geriffelter Rand) von p0 nach p1; b quer, t Dicke entlang der Reihe, h Höhe nach −Y"""
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    q = d.to_track_quat('X', 'Z').to_matrix().to_4x4()
    for i in range(n):
        with Platz(m=Matrix.Translation(p0 + d * ((i + 0.5) / n)) @ q): quader(m, (t, h, b), (0, -h / 2, 0), min(t, h) * 0.3, 1)

def aufkleber(name, breite, ort=(0, 0, 0), rx=0.0, ry=0.0, rz=0.0, hub=0.0009, kachel=1.0):
    """Aufkleber aus dem Atlas (scripts/build-cockpit-aufkleber.mjs) als Fläche in der X/Z-Ebene, zeigt nach −Y. breite in Metern, Höhe aus dem
    Seitenverhältnis. kachel: nur dieser Anteil der Breite des Feldes (für Streifen, die kürzer sein sollen)"""
    if not ATLAS or name not in ATLAS['feld']: return
    x, y, w, h = ATLAS['feld'][name]; W, H = ATLAS['breite'], ATLAS['hoehe']; w *= kachel
    hoehe = breite * h / w; u0, u1 = (x + 1.5) / W, (x + w - 1.5) / W; v1, v0 = 1 - (y + 1.5) / H, 1 - (y + h - 1.5) / H
    bm = bmesh.new(); L = bm.loops.layers.uv.new('UVMap')
    vs = [bm.verts.new(p) for p in ((-breite / 2, -hub, -hoehe / 2), (breite / 2, -hub, -hoehe / 2), (breite / 2, -hub, hoehe / 2), (-breite / 2, -hub, hoehe / 2))]
    f = bm.faces.new(vs)
    for lp, t in zip(f.loops, ((u0, v0), (u1, v0), (u1, v1), (u0, v1))): lp[L].uv = t
    with Platz(ort, rx, ry, rz): _ab(bm, 'Aufkleber')

def kabelbaum(pts, n=3, r=0.0045, m=('Gummi', 'Kabel', 'Gummi'), abstand=None):
    """mehrere Leitungen nebeneinander mit Schellen an den Stützpunkten"""
    P = [Vector(p) for p in pts]; ab = abstand or r * 2.2
    for k in range(n):
        off = Vector((0, 0, (k - (n - 1) / 2) * ab)); rohr(m[k % len(m)], [p + off for p in P], r, 8, rund=0.04)
    for p in P[1:-1]: quader('Metall', (r * 3.2, r * 3.2, ab * n + r * 2), p, r * 0.8, 1)

def drehgeber(ort, r=0.022, licht='Licht Kalt'):
    """großer Drehgeber mit geriffeltem Rand, Leuchtring und Druckknopf in der Mitte (Fläche X/Z, zeigt nach −Y)"""
    with Platz(ort):
        zyl('Formteil', r * 1.25, 0.004, (0, -0.002, 0), 'Y', 28, 0.001)
        zyl(licht, r * 1.08, 0.0025, (0, -0.0045, 0), 'Y', 28)
        zyl('Metall', r, 0.014, (0, -0.011, 0), 'Y', 28, 0.003)
        for k in range(18): quader('Formteil', (0.0022, 0.012, 0.004), (math.cos(k * PI / 9) * r, -0.011, math.sin(k * PI / 9) * r), 0.0008, ry=-k * 20)
        zyl('Formteil', r * 0.62, 0.004, (0, -0.02, 0), 'Y', 20, 0.0012); quader('Schrift', (0.002, 0.0008, r * 0.5), (0, -0.0224, r * 0.3), 0)

def umfaerben(name, col=None, metal=None, rough=None):
    """vorhandenes Material ändern (mat() erneut aufzurufen legt ein Doppel an)"""
    m = MAT[name]; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); d = json.loads(m['cp'])
    if col is not None: b.inputs['Base Color'].default_value = (*col, 1); d['col'] = list(col)
    if metal is not None: b.inputs['Metallic'].default_value = metal; d['metal'] = metal
    if rough is not None: b.inputs['Roughness'].default_value = rough; d['rough'] = rough
    m['cp'] = json.dumps(d)
