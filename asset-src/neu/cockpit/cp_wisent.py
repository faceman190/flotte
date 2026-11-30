# Wisent: Cockpit für die Ich-Sicht im Flug (Stil 2, eigene Form).  blender -b --python cp_wisent.py -- [bild:spiel bild:oben …]
# Wunsch des Nutzers (30.11.2026): „Weiter mit Wisent. Gib dir dort richtig Mühe, nicht so simpel wie bisher, sehr detailreich.“
# Der Wisent ist ein schwerer Frachter mit großer Brücke (13 m breit). Die Ich-Sicht sitzt im linken Pilotensitz. Neu gebaut wird alles,
# was der Pilot vor sich hat; die hintere Brücke (Kommandantenplatz, Seitenstationen, Rückwand) und Innenhaut, Fensterrahmen und Glas
# kommen aus dem Schiffsmodell (gebackenes Licht wie der Rest). Neu:
#   - je Pilot ein Flugpult mit Blendschutz, drei Anzeigen mit Tasten rundum, Flugführungsleiste, Ersatzinstrumenten, Kniebrett, Pedalbox
#   - Steuerhorn auf einer Säule (linke Hand, beweglich: Rollen/Nicken), Schubgriff vorn auf der inneren Armlehne (rechte Hand, beweglich)
#   - Mittelkonsole mit vier Triebwerkshebeln, Trimmrädern, zwei Bordrechnern, Funkteil, Fahrwerkshebel, Mittelanzeigen
#   - Deckenpaneel über den Köpfen mit Schalterfeldern (Kippschalter mit Schutzklappen, Drehregler, Melder, Sicherungen)
#   - Sitze mit weißen Schalen und roter Kante wie im Modell, Gurte, Armlehnen mit Bedienköpfen, Schienen, Gasfeder
#   - Seitenkonsolen mit Bugradlenkung, Tablet, Sauerstoffmaske, Kopfhörer; Sonnenblenden, Kompass, HUD-Glas, Fugen in der Innenhaut
# Bezug: Bau-Koordinaten des Baukastens (X rechts, Y vorn, Z oben) = Schiff (x, −z, y). Hier gilt der Rahmen O (Mitte zwischen den Piloten,
# Augenhöhe); Maße darin relativ. Sitzplätze an der Stelle der alten Sitze, damit deren rote Teile (Lack, aus dem Rumpf nicht ausblendbar) bedeckt sind.
import bpy, sys, os, json, re, math, random
B = os.path.dirname(os.path.abspath(__file__))
for f in ('cp_lib.py', 'cp_teile.py'): exec(open(os.path.join(B, f), encoding='utf-8').read())
from mathutils.bvhtree import BVHTree
NAME, LAENGE = 'Wisent', 83.3
O = Vector((0.0, 31.30, 2.66))          # Mitte zwischen den Piloten in Augenhöhe (Bau-Koordinaten)
PX = 1.25                               # Piloten bei x = ∓1,25
AUGE = O + Vector((-PX, 0.0, 0.0))
F = 1.0275 - O.z                        # Brückenboden relativ (−1,63)
YT = 29.9                               # Bau-Y: davor neu gebaut, dahinter die Brücke aus dem Modell
RND2 = random.Random(12)

# =====================================================================================
# Kleinteile (lokaler Rahmen: Fläche in X/Z bei y = 0, Teile ragen nach −Y zum Betrachter)
# =====================================================================================
def dzus(x, z):
    zyl('Metall', 0.0048, 0.002, (x, -0.001, z), 'Y', 6); quader('Schrift dunkel', (0.0062, 0.0006, 0.0011), (x, -0.0022, z), 0, ry=35)

def kipp(x, z, schutz=False, oben=True, m='Metall blank'):
    zyl('Metall', 0.0062, 0.0035, (x, -0.0018, z), 'Y', 8)
    tip = Vector((x, -0.022, z + (0.008 if oben else -0.008)))
    rohr(m, [(x, -0.006, z), tip], 0.0017, 5); kugel(m, 0.003, tip, 6)
    if schutz:      # rote Schutzklappe (hochgeklappt, wenn der Schalter „ein“ ist)
        quader('Warnrot', (0.021, 0.028, 0.0022), (x, -0.014, z + 0.0135), 0.0007)
        for sx in (-1, 1): quader('Warnrot', (0.0022, 0.028, 0.022), (x + sx * 0.0098, -0.014, z + 0.0025), 0.0005)
        zyl('Metall', 0.0018, 0.022, (x, -0.0015, z + 0.0135), 'X', 6)

def knopf(x, z, r=0.011, m='Formteil'):
    zyl('Formteil hell', r * 1.5, 0.0025, (x, -0.0012, z), 'Y', 20)
    zyl(m, r, 0.014, (x, -0.0095, z), 'Y', 18, 0.0018)
    zyl(m, r * 0.78, 0.004, (x, -0.0185, z), 'Y', 16, 0.001)
    quader('Schrift', (0.0016, 0.0008, r * 0.7), (x, -0.0208, z + r * 0.38), 0)
    for k in range(7):
        a = math.radians(-135 + k * 45); quader('Schrift', (0.0012, 0.0006, 0.004), (x + math.sin(a) * r * 1.85, -0.0006, z + math.cos(a) * r * 1.85), 0, ry=-math.degrees(a))

def segment(x, z, text, b=0.05, h=0.018, m='Licht Kalt'):
    quader('Formteil', (b + 0.008, 0.006, h + 0.008), (x, -0.001, z), 0.002)
    quader('Schirmglas', (b, 0.002, h), (x, -0.0045, z), 0)
    schrift(text, h * 0.68, (x, -0.0058, z), m)

def melder(x, z, m, text='', b=0.034, h=0.018):
    quader('Formteil', (b + 0.008, 0.008, h + 0.008), (x, 0.0, z), 0.002)
    quader(m, (b, 0.003, h), (x, -0.0055, z), 0.001)
    if text: schrift(text, 0.0058, (x, -0.0072, z), 'Schrift dunkel')

def druck(x, z, licht='Licht Kalt', b=0.018, h=0.013):
    quader('Taste', (b, 0.008, h), (x, -0.004, z), 0.0015)
    if licht: quader(licht, (b * 0.7, 0.0008, h * 0.18), (x, -0.0085, z + h * 0.24), 0)

def sicherung(x, z, gezogen=False):
    zyl('Formteil', 0.0043, 0.016 if gezogen else 0.009, (x, -(0.008 if gezogen else 0.0045), z), 'Y', 6)
    zyl('Schrift', 0.0045, 0.0012, (x, -0.0025, z), 'Y', 6)

def modul(b, h, titel, art, seed=0):
    """Schalterfeld im Paneel: Platte mit Schnellverschlüssen, Titel, Inhalt je Art"""
    r = random.Random(seed)
    quader('Formteil grau', (b - 0.005, 0.01, h - 0.005), (0, 0.005, 0), 0.0025)
    for sx in (-1, 1):
        for sz in (-1, 1): dzus(sx * (b / 2 - 0.011), sz * (h / 2 - 0.011))
    schild(titel, (0, -0.0004, h / 2 - 0.021), 0.0085)
    quader('Schrift', (b * 0.62, 0.0006, 0.0011), (0, -0.0003, h / 2 - 0.0305), 0)
    z0, z1 = -h / 2 + 0.022, h / 2 - 0.042
    if art == 'kipp':
        nx = max(2, int((b - 0.04) / 0.042)); rows = 2 if z1 - z0 > 0.09 else 1
        for j in range(rows):
            z = z1 - 0.03 - j * (z1 - z0) / rows
            for i in range(nx):
                x = -b / 2 + 0.03 + i * (b - 0.06) / max(1, nx - 1)
                kipp(x, z, schutz=r.random() < 0.18, oben=r.random() < 0.7)
                if i % 2 == 0: schrift(r.choice(('P1', 'P2', 'EIN', 'AUTO', 'A', 'B', 'HPT', 'RES', 'L', 'R', 'NOT')), 0.0052, (x, -0.0004, z + 0.023))
            if r.random() < 0.7:
                for i in range(min(nx, 4)): melder(-b / 2 + 0.03 + i * 0.042, z - 0.03, r.choice(('Licht Gruen', 'Licht Warm', 'Licht Kalt')), '', 0.026, 0.01)
    elif art == 'dreh':
        n = max(2, int((b - 0.03) / 0.065))
        for i in range(n):
            x = -b / 2 + 0.035 + i * (b - 0.07) / max(1, n - 1); knopf(x, z0 + 0.03, 0.012 if i % 2 else 0.009)
            segment(x, z1 - 0.012, r.choice(('118.4', '070', '1250', '12.5', '000', '-2.0', '450')), 0.05, 0.016, r.choice(('Licht Kalt', 'Licht Warm')))
    elif art == 'sich':
        nx = int((b - 0.03) / 0.017); nz = max(2, int((z1 - z0) / 0.024))
        for j in range(nz):
            for i in range(nx): sicherung(-b / 2 + 0.02 + i * 0.017, z0 + 0.008 + j * 0.024, r.random() < 0.05)
    elif art == 'melder':
        nx = max(2, int((b - 0.03) / 0.046)); nz = max(2, int((z1 - z0) / 0.026))
        for j in range(nz):
            for i in range(nx): melder(-b / 2 + 0.032 + i * 0.046, z0 + 0.01 + j * 0.026, r.choice(('Licht Gruen', 'Licht Kalt', 'Licht Warm', 'Formteil hell', 'Formteil hell')), r.choice(('', 'PMP', 'VLV', 'GEN', 'BUS')))
    elif art == 'not':
        zc = (z0 + z1) / 2; quader('Warngelb', (0.07, 0.002, 0.07), (0, -0.0008, zc), 0.001)
        for k in range(5): quader('Schrift dunkel', (0.012, 0.0012, 0.09), (-0.03 + k * 0.015, -0.0015, zc), 0, ry=45)
        quader('Formteil', (0.05, 0.004, 0.05), (0, -0.003, zc), 0.002)
        kipp(0, zc, schutz=True, m='Warnrot'); melder(-b / 2 + 0.03, zc, 'Licht Rot', '', 0.024, 0.014); melder(b / 2 - 0.03, zc, 'Licht Warm', '', 0.024, 0.014)
    elif art == 'tasten':
        tastenfeld(max(3, int(b / 0.03)), max(2, int((z1 - z0) / 0.022)), b - 0.03, z1 - z0, (0, 0, (z0 + z1) / 2), 0.45)

def mfd(art, b, h, ort, rx=0.0, rz=0.0):
    """Anzeige mit Tasten rundum, bündig in einer Fläche (Schirm <art>, UV 0…1)"""
    with Platz(ort, rx, 0, rz):
        r = 0.03; gb, gh = b + 2 * r, h + 2 * r
        quader('Formteil', (gb, 0.02, gh), (0, 0.006, 0), 0.006)
        quader('Formteil hell', (b + 0.012, 0.004, h + 0.012), (0, -0.005, 0), 0.002)
        quader('Schirmglas', (b + 0.004, 0.003, h + 0.004), (0, -0.006, 0), 0)
        flaeche('Schirm ' + art, [(-b / 2, -0.0078, -h / 2), (b / 2, -0.0078, -h / 2), (b / 2, -0.0078, h / 2), (-b / 2, -0.0078, h / 2)], uv=True)
        for k in range(6):
            x = -b / 2 + b * (k + 0.5) / 6
            for z in (h / 2 + r * 0.55, -h / 2 - r * 0.55): druck(x, z, 'Licht Kalt' if k % 3 == 0 else None, 0.02, 0.012)
        for k in range(4):
            z = -h / 2 + h * (k + 0.5) / 4
            for x in (b / 2 + r * 0.55, -b / 2 - r * 0.55): druck(x, z, None, 0.012, 0.02)
        for sx in (-1, 1): zyl('Metall', 0.0075, 0.012, (sx * (gb / 2 - 0.011), -0.008, -gh / 2 + 0.011), 'Y', 12, 0.0015)
        quader('Licht Warm', (0.008, 0.001, 0.0028), (gb / 2 - 0.012, -0.0045, gh / 2 - 0.009), 0)
        for sx in (-1, 1):
            for sz in (-1, 1): schraube((sx * (gb / 2 - 0.006), -0.004, sz * (gh / 2 - 0.006)), 0.0028)

def rundinstrument(x, z, r=0.032, art=0):
    zyl('Formteil hell', r + 0.008, 0.026, (x, 0.008, z), 'Y', 28, 0.004)
    zyl('Schirmglas', r, 0.003, (x, -0.006, z), 'Y', 28)
    for k in range(24):
        a = k * PI / 12; quader('Schrift', (0.0014, 0.0008, 0.006 if k % 2 else 0.009), (x + math.sin(a) * r * 0.82, -0.0078, z + math.cos(a) * r * 0.82), 0, ry=-math.degrees(a))
    if art == 1:      # künstlicher Horizont: Himmel/Boden
        prisma('Licht Kalt', [(-r * 0.7, 0), (r * 0.7, 0), (r * 0.5, r * 0.5), (-r * 0.5, r * 0.5)], 0.001, (x, -0.0072, z), fase=0, achse='Y')
        quader('Warngelb', (r * 0.9, 0.001, 0.0025), (x, -0.0082, z), 0)
    else: stab('Warngelb', (x, -0.0085, z), (x + r * 0.6, -0.0085, z + r * 0.35), 0.0028, 0.0012, 0)
    zyl('Metall', 0.0035, 0.004, (x, -0.0088, z), 'Y', 8)
    zyl('Metall', 0.006, 0.01, (x + r * 0.95, -0.004, z - r * 0.95), 'Y', 10, 0.001)

# =====================================================================================
# Brücke aus dem Schiffsmodell: Innenhaut, Fensterrahmen, Glas, hinterer Teil; Außenhaut als Schattenwerfer
# =====================================================================================
KARTE = [(r'^ext_pan_innen', 'Bruecke haut'), (r'^ext_pan_boden', 'Formteil boden'), (r'^Kunststoff Weiss', 'Bruecke weiss'), (r'^Pult Schwarz', 'Formteil'),
         (r'^Pult Grau', 'Bruecke grau'), (r'^Lichtband|^Bodenlicht|^Leuchte', 'Licht Kalt'), (r'^Licht Rot', 'Licht Rot'), (r'^Lack Signalrot', 'Akzent'),
         (r'^Sitzleder', 'Stoff'), (r'^Gurt|^Gummi', 'Gummi'), (r'^Taste', 'Taste'), (r'^Anzeige', 'Anzeige fern'), (r'^Kolbenstange', 'Metall blank'),
         (r'^Fuge', 'Fuge'), (r'^Sichtbandglas', 'Glas')]
AUSSEN = re.compile(r'^(ext_pan_(graphit|grau|schwarz)|Lack (Graphit|Mittelgrau|Schwarz|Hellgrau)|Gussgrau|Schwarzmetall)')
def bruecke_uebernehmen(netze):
    tris = lambda me, p: [me.vertices[i].co for i in p.vertices]
    # Abstandsbäume: Außenhaut und Glas der Brücke
    def baum(test):
        V, Fc = [], []
        for o in netze:
            me = o.data; b0 = len(V); V += [v.co.copy() for v in me.vertices]
            for p in me.polygons:
                n = me.materials[p.material_index].name if me.materials else ''
                c = p.center
                if 21.0 < c.y < 43.0 and abs(c.x) < 8 and test(n): Fc.append([b0 + i for i in p.vertices])
        return BVHTree.FromPolygons(V, Fc)
    haut = baum(lambda n: bool(AUSSEN.search(n))); glas = baum(lambda n: n.startswith('Sichtbandglas'))
    ziel = {}; zahl = {}
    for o in netze:
        me = o.data; vmap = {}
        for p in me.polygons:
            n = me.materials[p.material_index].name if me.materials else ''
            c = p.center
            if not (22.8 < c.y < 43.0 and abs(c.x) < 6.5 and -0.5 < c.z < 5.5): continue
            if AUSSEN.search(n):      # Außenhaut: nur als dunkler Schattenwerfer, nicht vor dem Fenster (dort sieht man den echten Rumpf)
                if c.y > 33.8 or min(glas.find_nearest(me.vertices[i].co)[3] for i in p.vertices) < 0.5: continue
                t = 'Rumpf innen'
            else:
                t = next((tt for pat, tt in KARTE if re.search(pat, n)), None)
                if t is None or not (0.8 < c.z < 4.3 and abs(c.x) < 5.0): continue
                if t != 'Glas' and c.y >= YT:      # vorn: nur Innenhaut, Fensterrahmen, Lichtband, Wandteile, Boden
                    yd = 34.27 - 1.15 * (c.x / 3.3) ** 2      # altes Hauptpult (Vorderkante), 1,1 m tief, bis z 2,1
                    if t != 'Bruecke haut' and abs(c.x) < 3.36 and yd - 1.15 < c.y < yd + 0.06 and c.z < 2.12: continue
                    dn = min(haut.find_nearest(me.vertices[i].co)[3] for i in p.vertices)
                    if t == 'Formteil boden': pass
                    elif t in ('Bruecke haut', 'Bruecke weiss', 'Licht Kalt'):
                        if dn > 0.45: continue
                    elif t in ('Formteil', 'Bruecke grau'):
                        if dn > 0.34: continue
                        if t == 'Bruecke grau' and min(glas.find_nearest(me.vertices[i].co)[3] for i in p.vertices) < 0.36: t = 'Bruecke weiss'      # Fensterlaibung hell
                    else: continue
                    if t != 'Bruecke haut' and abs(c.x) < 0.62 and 29.2 < c.y < 32.49 and c.z > 2.6: continue      # alte Deckenkonsole
            bm = ziel.setdefault(t, bmesh.new()); vs = []
            for vi in p.vertices:
                k = (t, vi)
                if k not in vmap: vmap[k] = bm.verts.new(me.vertices[vi].co)
                vs.append(vmap[k])
            try: bm.faces.new(vs); zahl[t] = zahl.get(t, 0) + 1
            except Exception: pass
    # vorn fein teilen (das Licht steckt in den Eckfarben; die Export-Teilung lässt diese Materialien aus, damit der hintere Teil grob bleibt)
    for t in ('Bruecke haut', 'Bruecke weiss', 'Bruecke grau'):
        bm = ziel.get(t)
        if not bm: continue
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        for _ in range(6):
            lang = [e for e in bm.edges if e.calc_length() > 0.13 and all(v.co.y > YT - 1.2 for v in e.verts)]
            if not lang: break
            bmesh.ops.subdivide_edges(bm, edges=lang, cuts=1, use_grid_fill=False)
            bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    for t, bm in ziel.items(): _ab(bm, t)
    print('UEBERNOMMEN', zahl)
    # Tür zum Mannschaftsgang geschlossen (die Gänge sind in der Ich-Sicht ausgeblendet)
    yd = 23.29
    with Platz((0, yd, 1.0275)):
        quader('Formteil weiss', (1.52, 0.07, 2.26), (0, 0, 1.13), 0.02)
        quader('Formteil grau', (0.04, 0.075, 2.2), (0, 0.002, 1.13), 0.004)
        for s in (-1, 1):
            quader('Akzent', (0.012, 0.074, 1.9), (s * 0.7, 0.003, 1.1), 0.002)
            quader('Formteil', (0.1, 0.06, 0.24), (s * 0.12, 0.04, 1.05), 0.01); quader('Licht Kalt', (0.04, 0.003, 0.012), (s * 0.12, 0.071, 1.13), 0)
        quader('Schirmglas', (0.3, 0.01, 0.42), (-0.4, 0.03, 1.55), 0.01); quader('Schirmglas', (0.3, 0.01, 0.42), (0.4, 0.03, 1.55), 0.01)
        with Platz((0, 0.04, 1.95), 0, 0, 180): schild('MANNSCHAFTSGANG', (0, 0, 0), 0.03, m='Akzent')

def fugen(mname, ebenen, breite=0.007, hub=0.0022):
    """Plattenfugen auf die übernommene Innenhaut: das Netz an Ebenen schneiden und an den Schnittkanten dunkle Streifen legen"""
    bm = SAM.bm.get(MAT[mname].name)
    if bm is None: return 0
    st = bmesh.new(); n = 0
    for co, no in ebenen:
        r = bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), dist=1e-5, plane_co=Vector(co), plane_no=Vector(no))
        bm.normal_update()
        for e in [g for g in r['geom_cut'] if isinstance(g, bmesh.types.BMEdge)]:
            if not e.link_faces: continue
            nn = Vector((0, 0, 0))
            for f in e.link_faces: nn += f.normal
            if nn.length < 1e-6: continue
            nn.normalize(); a, b = e.verts[0].co.copy(), e.verts[1].co.copy()
            if (b - a).length < 1e-5: continue
            d = nn.cross((b - a).normalized()) * (breite / 2); o = nn * hub
            vs = [st.verts.new(p) for p in (a + o - d, b + o - d, b + o + d, a + o + d)]
            f = st.faces.new(vs); f.normal_update()
            if f.normal.dot(nn) < 0: f.normal_flip()
            n += 1
    _ab(st, 'Fuge'); return n

# =====================================================================================
# Flugpult je Pilot: Körper, Blendschutz, Anzeigen, Flugführung, Kniebrett, Pedalbox
# =====================================================================================
PROFIL = [(0.88, -0.70), (1.30, -0.80), (1.30, F), (2.18, F), (2.18, -0.64), (1.04, -0.19), (0.90, -0.19), (0.885, -0.205), (0.90, -0.222), (1.00, -0.24)]
def flugpult(px, s, aktiv):
    """px: Mitte des Piloten (relativ O), s: Richtung zur Mitte (+1 links sitzender Pilot)"""
    with Platz((px, 0, 0)):
        aussen, innen = -s * 0.62, s * 0.55 + (0.70 - 0.55) * s      # Pult reicht von außen −0,62 bis zur Mittelkonsole (±0,55 absolut)
        xa, xi = min(aussen, s * 0.70), max(aussen, s * 0.70)
        # Körper: Hauptteil und außen ein niedrigerer Flügel (das Glas reicht dort tiefer)
        xm = -s * 0.42
        lo, hi = (min(xm, s * 0.70), max(xm, s * 0.70))
        prisma('Formteil', PROFIL, hi - lo, ((lo + hi) / 2, 0, 0), fase=0.012, achse='X')
        prof2 = [(y, z - (0.1 if z > -0.3 else 0.0)) for y, z in PROFIL]
        l2, h2 = (min(xm, -s * 0.62), max(xm, -s * 0.62))
        prisma('Formteil', prof2, h2 - l2, ((l2 + h2) / 2, 0, 0), fase=0.012, achse='X')
        # Blendschutz: weiche Auflage oben, Lichtkante unter der Lippe, Polster vorn
        quader('Gummi', (hi - lo - 0.04, 0.12, 0.012), ((lo + hi) / 2, 0.97, -0.184), 0.005)
        lichtleiste('Licht Kalt', (lo + 0.03, 0.892, -0.212), (hi - 0.03, 0.892, -0.212), 0.004, 0.003)
        quader('Formteil hell', (hi - lo - 0.02, 0.006, 0.018), ((lo + hi) / 2, 0.887, -0.198), 0.002)
        # Oberseite hinter dem Blendschutz: HUD-Projektor, Lüftungsschlitze zum Glas, Kompass auf dem Brett
        # Oberseite des Blendschutzes: Lüftungsschlitze zum Glas, Halter des HUD-Glases, gepolsterte Kante
        for k in range(10): quader('Fuge', (0.05, 0.012, 0.004), (lo + 0.1 + k * (hi - lo - 0.2) / 9, 1.0, -0.1885), 0.001)
        for k in range(10): quader('Metall', (0.044, 0.003, 0.002), (lo + 0.1 + k * (hi - lo - 0.2) / 9, 1.0, -0.187), 0)
        for sx in (-1, 1): quader('Metall', (0.03, 0.05, 0.012), (sx * 0.315, 0.905, -0.184), 0.003)
        schild('WS 12', ((lo + hi) / 2 + s * 0.4, 1.05, -0.1885), 0.012, rx=-90)
        with Platz((0, 1.32, -0.33), 19, 0, 0):
            quader('Formteil hell', (0.26, 0.2, 0.06), (0, 0, 0.03), 0.012)
            quader('Schirmglas', (0.18, 0.12, 0.004), (0, 0, 0.0615), 0.002)
        for k in range(14):
            x = lo + 0.06 + k * (hi - lo - 0.12) / 13
            with Platz((x, 1.85, -0.55), 19, 0, 0): quader('Fuge', (0.035, 0.12, 0.004), (0, 0, 0.001), 0.001)
        # Vorderfläche (um 14,6° zurückgeneigt), Mitte bei y 0,94, z −0,47
        with Platz((0, 0.94, -0.47), -14.6, 0, 0):
            W = hi - lo; cx = (lo + hi) / 2
            quader('Formteil hell', (W - 0.02, 0.008, 0.46), (cx, 0.002, 0), 0.004)
            # Flugführung oben: Kursband, Drehregler, Tasten, Ziffern
            zf = 0.196
            quader('Formteil', (W - 0.06, 0.012, 0.06), (cx, -0.004, zf), 0.003)
            quader('Schirmglas', (0.25, 0.003, 0.05), (0, -0.0105, zf), 0)
            flaeche('Schirm Band', [(-0.12, -0.0122, zf - 0.024), (0.12, -0.0122, zf - 0.024), (0.12, -0.0122, zf + 0.024), (-0.12, -0.0122, zf + 0.024)], uv=True)
            for k, (x, t) in enumerate(((-0.2, 'FAHRT'), (-0.31, 'KURS'), (0.2, 'HÖHE'), (0.31, 'SINK'))):
                with Platz((x * 1.0, -0.01, zf - 0.006)): knopf(0, 0, 0.0105); schild(t, (0, -0.002, 0.024), 0.006)
            for k in range(6): druck(-0.11 + k * 0.044, zf - 0.04, 'Licht Kalt' if k in (1, 4) else 'Licht Gruen' if k == 2 else None, 0.03, 0.012)
            # Hauptwarnung und Vorsicht außen
            with Platz((-s * 0.37, -0.016, zf - 0.004)):
                quader('Formteil', (0.06, 0.01, 0.07), (0, 0.002, 0), 0.004)
                quader('Licht Rot', (0.046, 0.006, 0.024), (0, -0.004, 0.015), 0.003); schrift('WARNUNG', 0.0062, (0, -0.0075, 0.015), 'Schrift dunkel')
                quader('Licht Warm', (0.046, 0.006, 0.024), (0, -0.004, -0.016), 0.003); schrift('ACHTUNG', 0.0062, (0, -0.0075, -0.016), 'Schrift dunkel')
            # Anzeigenreihe: außen Systeme, Mitte Lage, innen Antrieb
            zm = 0.03
            mfd('Systeme', 0.22, 0.155, (-s * 0.305, -0.012, zm))
            mfd('Lage', 0.27, 0.159, (0.0, -0.012, zm))
            mfd('Antrieb', 0.19, 0.15, (s * 0.29, -0.012, zm))
            for x, t in ((-s * 0.305, 'SYSTEME'), (0.0, 'LAGE · 3 KM'), (s * 0.29, 'ANTRIEB')): schild(t, (x, -0.004, zm - 0.112), 0.0062)
            # Leiste unter den Anzeigen: kleine Wahlschalter, Melder, Trennfugen
            for k in range(7): kipp(-0.42 * s + s * k * 0.035 if False else (-0.135 + k * 0.045), zm - 0.135, False, k % 2 == 0)
            for k in range(4): melder(0.2 + k * 0.04 if s > 0 else -0.32 + k * 0.04, zm - 0.135, ('Licht Gruen', 'Formteil hell', 'Licht Warm', 'Formteil hell')[k], '', 0.028, 0.012)
            for x in (-s * 0.155, s * 0.15): quader('Fuge', (0.004, 0.003, 0.3), (x, -0.0045, zm - 0.03), 0)
            quader('Fuge', (W - 0.06, 0.003, 0.004), (cx, -0.0045, zm - 0.105), 0); quader('Fuge', (W - 0.06, 0.003, 0.004), (cx, -0.0045, zf - 0.028), 0)
            for k in range(9): schraube((cx - W / 2 + 0.03 + k * (W - 0.06) / 8, -0.004, 0.222), 0.003)
            # Ersatzinstrumente innen
            for k in range(3): rundinstrument(s * 0.495, zm + 0.075 - k * 0.075, 0.03, 1 if k == 0 else 0)
            schild('ERSATZ', (s * 0.495, -0.004, zm + 0.12), 0.0062)
            # Kniebrett: Energie außen, Schalterfelder, Säulenaustritt in der Mitte, Funk innen
            zk = -0.16
            mfd('Energie', 0.12, 0.068, (-s * 0.3, -0.012, zk))
            with Platz((-s * 0.135, -0.002, zk)): modul(0.13, 0.11, 'LICHT', 'kipp', 3 + int(s))
            with Platz((s * 0.15, -0.002, zk)): modul(0.15, 0.11, 'FUNK · BORDNETZ', 'dreh', 7 + int(s))
            mfd('Funk', 0.13, 0.054, (s * 0.38, -0.012, zk)) if aktiv else mfd('Funk2', 0.12, 0.068, (s * 0.38, -0.012, zk))
            # Säulenaustritt mit Balg
            zyl('Formteil hell', 0.06, 0.02, (0, -0.006, -0.2), 'Y', 28, 0.004)
            for k in range(4): zyl('Gummi', 0.05 - k * 0.006, 0.012, (0, -0.02 - k * 0.011, -0.2), 'Y', 24, 0.003)
            for sx in (-1, 1):
                for sz in (-1, 1): schraube((sx * (W / 2 - 0.02) + cx, -0.002, sz * 0.215), 0.0035)
        # Pedalbox: erhöhter Fußraum (der Pilot sitzt hoch), zwei Pedale mit Bremsklappe, Verstellkurbel
        with Platz((0, 0, 0)):
            prisma('Formteil grau', [(0.55, F), (1.3, F), (1.3, -1.07), (0.62, -1.07), (0.55, -1.12)], 0.62, (0, 0, 0), fase=0.01, achse='X')
            platten('Bodenrost', (-0.28, 0.62, -1.069), (0.28, 0.62, -1.069), (0.28, 1.28, -1.069), (-0.28, 1.28, -1.069), 2, 3, 0.006, 0.006, 0.002)
            quader('Licht Warm', (0.5, 0.005, 0.006), (0, 0.56, -1.1), 0)
            for sx in (-1, 1):
                with Platz((sx * 0.15, 0.9, -1.05), -58, 0, 0):
                    quader('Metall', (0.03, 0.02, 0.22), (0, 0.03, 0.06), 0.004)
                    prisma('Formteil', [(-0.055, -0.07), (0.055, -0.07), (0.06, 0.06), (-0.06, 0.06)], 0.025, (0, 0.0, 0.1), fase=0.006, achse='Y')
                    for k in range(5): quader('Gummi', (0.1, 0.004, 0.012), (0, -0.0135, 0.05 + k * 0.022), 0.002)
                    quader('Metall', (0.11, 0.02, 0.03), (0, 0.0, 0.17), 0.004)
            zyl('Metall', 0.02, 0.03, (s * 0.26, 1.29, -0.95), 'Y', 14, 0.003); stab('Warngelb', (s * 0.26, 1.27, -0.95), (s * 0.26, 1.2, -0.9), 0.012, 0.012, 0.003)

def holo(px):
    with Platz((px, 0, 0)):
        flaeche('Schirm Holo', [(-0.3, 0.78, -0.1), (0.3, 0.78, -0.1), (0.3, 0.78, 0.1), (-0.3, 0.78, 0.1)], uv=True)
        # Glasträger: zwei schlanke Pfosten aus dem Blendschutz, oben ein Steg
        for sx in (-1, 1): stab('Metall', (sx * 0.315, 0.9, -0.19), (sx * 0.315, 0.785, 0.105), 0.008, 0.008, 0.002)
        stab('Metall', (-0.315, 0.785, 0.105), (0.315, 0.785, 0.105), 0.006, 0.006, 0.002)
        flaeche('Glas', [(-0.31, 0.79, -0.12), (0.31, 0.79, -0.12), (0.31, 0.79, 0.1), (-0.31, 0.79, 0.1)])

# =====================================================================================
# Steuerhorn und Schubgriff
# =====================================================================================
def steuerhorn(px, marke):
    nabe = Vector((px, 0.50, -0.575)); aus = Vector((px, 0.885, -0.665))
    rohr('Metall blank', [aus, nabe + (aus - nabe).normalized() * 0.04], 0.022, 16)
    for k in range(3): rohr('Metall', [aus + (nabe - aus) * (0.25 + k * 0.22), aus + (nabe - aus) * (0.27 + k * 0.22)], 0.026, 16)
    with Platz(nabe, -13.0, 0, 0), Marke(marke):
        prisma('Formteil', [(-0.06, -0.045), (0.06, -0.045), (0.07, 0.03), (0.04, 0.055), (-0.04, 0.055), (-0.07, 0.03)], 0.075, (0, 0.012, 0), fase=0.012, achse='Y')
        quader('Formteil hell', (0.1, 0.006, 0.07), (0, -0.027, 0.004), 0.003)
        quader('Schirmglas', (0.05, 0.003, 0.022), (0, -0.031, 0.02), 0.001); quader('Licht Kalt', (0.036, 0.001, 0.008), (0, -0.0328, 0.02), 0)
        druck(-0.025, -0.012, 'Licht Warm', 0.016, 0.011); druck(0.025, -0.012, None, 0.016, 0.011)
        schild('WISENT', (0, -0.0305, -0.03), 0.0065)
        for sx in (-1, 1):
            # Arm von der Nabe zum Griff, Griff leicht nach außen geneigt, Kappe oben mit Schaltern
            stab('Formteil', (sx * 0.06, 0.0, -0.025), (sx * 0.165, -0.005, -0.045), 0.036, 0.034, 0.008)
            with Platz((sx * 0.18, -0.006, 0.01), 0, sx * 9, 0):
                zyl('Gummi', 0.019, 0.13, (0, 0, 0.0), 'Z', 14, 0.004, r2=0.021)
                for k in range(4): zyl('Formteil', 0.0205, 0.005, (0, 0, -0.045 + k * 0.026), 'Z', 14, 0.0012)
                zyl('Formteil', 0.023, 0.025, (0, 0, -0.07), 'Z', 14, 0.004)
                with Platz((0, 0, 0.075)):
                    prisma('Formteil', [(-0.024, -0.01), (0.024, -0.01), (0.028, 0.012), (0.012, 0.03), (-0.012, 0.03), (-0.028, 0.012)], 0.05, (0, 0, 0), fase=0.005, achse='Y')
                    zyl('Metall', 0.006, 0.01, (-sx * 0.01, -0.028, 0.012), 'Y', 10, 0.002); zyl('Gummi', 0.0045, 0.006, (-sx * 0.01, -0.035, 0.012), 'Y', 8)      # Trimmschalter
                    zyl('Warnrot', 0.0065, 0.006, (sx * 0.012, -0.026, 0.0), 'Y', 12, 0.0015)      # Autopilot trennen
                    quader('Taste', (0.016, 0.01, 0.008), (0, 0.0, 0.03), 0.002)      # Funktaste oben
                prisma('Warnrot', [(0, 0), (0.018, 0.004), (0.02, 0.026), (0.004, 0.03)], 0.012, (0, 0.022, 0.03), fase=0.002, achse='X')      # Abzug hinten
        gl = welt((-0.18, -0.01, 0.0))
    return gl, nabe

def schubgriff(ort, s, marke):
    """vorn auf der inneren Armlehne; s: Richtung zur Mitte. Liefert Griffpunkt und Drehpunkt."""
    with Platz(ort):
        quader('Formteil', (0.085, 0.14, 0.012), (0, 0, 0.006), 0.004)
        quader('Schirmglas', (0.014, 0.11, 0.004), (s * 0.025, 0, 0.0125), 0.001)
        for k in range(8): quader('Schrift', (0.008, 0.0012, 0.0008), (s * 0.025 + s * 0.012, -0.05 + k * 0.0143, 0.0125), 0)
        for t, y in (('SCHUB', 0.06), ('0', -0.062)): schrift(t, 0.0055, (-s * 0.022, y, 0.0128), 'Schrift', rx=0)
        with Platz((0, 0, 0.012), 0, 0, 0), Marke(marke):
            zyl('Metall', 0.008, 0.03, (0, 0, 0.015), 'Z', 10)
            prisma('Formteil', [(-0.045, 0.03), (0.03, 0.03), (0.05, 0.07), (0.035, 0.12), (-0.03, 0.125), (-0.05, 0.085)], 0.05, (0, 0, 0), fase=0.008, achse='X')
            quader('Gummi', (0.012, 0.06, 0.06), (-s * 0.029, -0.002, 0.08), 0.005)      # Daumen-/Handballenauflage außen
            with Platz((0, 0.0, 0.123)):
                zyl('Metall', 0.007, 0.006, (0, -0.012, 0.004), 'Z', 10, 0.0015); zyl('Gummi', 0.005, 0.008, (0, -0.012, 0.01), 'Z', 8)
                quader('Taste', (0.012, 0.012, 0.006), (s * 0.014, 0.01, 0.004), 0.0015); zyl('Warnrot', 0.006, 0.006, (-s * 0.014, 0.012, 0.004), 'Z', 10, 0.0015)
            zyl('Gummi', 0.012, 0.012, (s * 0.027, 0.03, 0.09), 'X', 14, 0.002)      # Daumenrad
            quader('Licht Kalt', (0.002, 0.03, 0.003), (s * 0.026, -0.01, 0.105), 0)
        g = welt((0, 0.0, 0.095)); p = welt((0, 0, 0.012))
    return g, p

# =====================================================================================
# Sitz
# =====================================================================================
def sitz_wisent(px, s):
    zs = -0.81
    with Platz((px, 0, 0)):
        # Schienen mit Zahnleisten und Lichtstreifen, Schlitten, Säule mit Gasfeder und Balg
        for sx in (-1, 1):
            quader('Metall', (0.05, 1.05, 0.03), (sx * 0.2, -0.05, F + 0.015), 0.004)
            for k in range(16): quader('Metall blank', (0.02, 0.012, 0.006), (sx * 0.2, -0.55 + k * 0.066, F + 0.032), 0.001)
            quader('Licht Kalt', (0.006, 1.0, 0.004), (sx * 0.235, -0.05, F + 0.004), 0)
        quader('Formteil grau', (0.5, 0.52, 0.08), (0, -0.04, F + 0.07), 0.012)
        zh = (zs - 0.14) - (F + 0.11)
        zyl('Metall', 0.085, zh, (0, -0.04, F + 0.11 + zh / 2), 'Z', 22, 0.006)
        for k in range(5): zyl('Gummi', 0.1 - (k % 2) * 0.012, 0.03, (0, -0.04, zs - 0.16 - k * 0.028), 'Z', 22, 0.006)
        rohr('Metall', [(0.1, 0.12, F + 0.13), (0.1, 0.06, zs - 0.18)], 0.018, 12); rohr('Metall blank', [(0.1, 0.075, zs - 0.4), (0.1, 0.06, zs - 0.18)], 0.009, 10)
        stab('Warngelb', (-0.2, 0.2, F + 0.16), (-0.24, 0.32, F + 0.2), 0.014, 0.014, 0.004)
        # Sitzwanne, weiße Seitenschalen mit roter Kante, Polster in Feldern
        prisma('Formteil', [(-0.27, -0.1), (0.27, -0.1), (0.31, 0.0), (-0.31, 0.0)], 0.58, (0, 0.13, zs - 0.05), fase=0.012, achse='Y')
        for sx in (-1, 1):
            prof = [(-0.18, -0.17), (0.44, -0.17), (0.46, -0.06), (0.4, 0.03), (-0.18, 0.06)]
            prisma('Formteil weiss', [(y, z) for y, z in prof], 0.035, (sx * 0.31, 0, zs), fase=0.01, achse='X')
            stab('Akzent', (sx * 0.31, 0.4, zs + 0.035), (sx * 0.31, -0.17, zs + 0.065), 0.037, 0.012, 0.003)
        for k, (y, t) in enumerate(((-0.08, 0.17), (0.1, 0.17), (0.28, 0.14))):
            quader('Stoff', (0.46, t, 0.055), (0, y, zs + 0.015), 0.016, 2)
            quader('Fuge', (0.42, 0.004, 0.004), (0, y + t / 2 + 0.002, zs + 0.04), 0)
        for sx in (-1, 1): quader('Stoff', (0.07, 0.5, 0.085), (sx * 0.255, 0.12, zs + 0.03), 0.022, 2)
        # Lehne (8° zurück), Wangen bis neben den Kopf, Kopfstütze mit Rettungsscheibe
        with Platz((0, -0.30, zs + 0.02), 8, 0, 0):
            prisma('Formteil', [(-0.26, 0.0), (0.26, 0.0), (0.29, 0.25), (0.27, 0.62), (0.2, 0.76), (-0.2, 0.76), (-0.27, 0.62), (-0.29, 0.25)], 0.14, (0, -0.1, 0), fase=0.016, achse='Y')
            for k in range(5): quader('Stoff', (0.38, 0.05, 0.115), (0, -0.01, 0.08 + k * 0.128), 0.016, 2)
            for sx in (-1, 1):
                quader('Stoff', (0.065, 0.1, 0.55), (sx * 0.23, 0.0, 0.36), 0.02, 2)
                prof = [(-0.2, 0.05), (0.06, 0.05), (0.22, 0.42), (0.24, 0.8), (0.16, 1.2), (-0.2, 1.2)]
                prisma('Formteil weiss', prof, 0.1, (sx * 0.29, 0, 0), fase=0.012, achse='X')
                rohr('Akzent', [(sx * 0.3, 0.065, 0.06), (sx * 0.3, 0.225, 0.42), (sx * 0.3, 0.245, 0.8), (sx * 0.3, 0.165, 1.19)], 0.012, 8)
                stab('Gummi', (sx * 0.11, 0.025, 0.9), (sx * 0.09, 0.03, 0.15), 0.048, 0.004, 0.001)      # Schultergurte
                zyl('Metall', 0.013, 0.03, (sx * 0.11, 0.02, 0.91), 'X', 10, 0.002)
                stab('Gummi', (sx * 0.2, 0.12, 0.0), (sx * 0.06, 0.2, 0.05), 0.044, 0.004, 0.001)      # Beckengurte
            zyl('Metall', 0.032, 0.012, (0, 0.2, 0.06), 'Y', 20, 0.003); zyl('Warnrot', 0.016, 0.006, (0, 0.192, 0.06), 'Y', 16, 0.002)      # Gurtschloss
            prisma('Formteil', [(-0.15, 0.0), (0.15, 0.0), (0.17, 0.12), (0.13, 0.26), (-0.13, 0.26), (-0.17, 0.12)], 0.1, (0, -0.06, 0.84), fase=0.018, achse='Y')
            quader('Stoff', (0.22, 0.045, 0.16), (0, -0.002, 0.96), 0.016, 2)
            rohr('Akzent', [(0.12 * math.cos(a * PI / 12), -0.12, 0.96 + 0.12 * math.sin(a * PI / 12)) for a in range(25)], 0.008, 8, kappen=False)
            zyl('Formteil grau', 0.11, 0.02, (0, -0.115, 0.96), 'Y', 28, 0.003)
            quader('Formteil weiss', (0.4, 0.04, 0.5), (0, -0.19, 0.4), 0.02)
            quader('Warngelb', (0.12, 0.003, 0.03), (0, -0.212, 0.5), 0.0008); schrift('RETTUNGSSITZ', 0.011, (0, -0.214, 0.5), 'Schrift dunkel', rx=90, rz=180)
        # Armlehnen mit Polster, weißer Schale und Bedienkopf vorn
        for sx in (-1, 1):
            xa = sx * 0.37
            stab('Metall', (sx * 0.29, -0.15, zs - 0.06), (xa, -0.1, -0.64), 0.03, 0.04, 0.006)
            quader('Formteil weiss', (0.09, 0.68, 0.06), (xa, 0.08, -0.615), 0.016)
            quader('Stoff', (0.075, 0.36, 0.03), (xa, -0.06, -0.574), 0.01, 2)
            quader('Akzent', (0.004, 0.66, 0.012), (xa + sx * 0.046, 0.08, -0.6), 0.001)
            with Platz((xa, 0.49, -0.62)):      # Bedienkopf (bedeckt die alten Griffknöpfe des Modells)
                prisma('Formteil', [(-0.09, -0.06), (0.08, -0.06), (0.09, 0.03), (0.06, 0.065), (-0.08, 0.065)], 0.1, (0, 0, 0), fase=0.01, achse='X')
                quader('Schirmglas', (0.06, 0.07, 0.003), (0, 0.0, 0.065), 0.002, rx=-20)
                quader('Licht Kalt', (0.044, 0.05, 0.001), (0, 0.0, 0.0665), 0, rx=-20)
                for k in range(3): druck(0, 0, None) if False else quader('Taste', (0.018, 0.012, 0.006), (-0.024 + k * 0.024, -0.05, 0.04), 0.0015, rx=-60)
                quader('Licht Warm' if sx == s else 'Licht Gruen', (0.05, 0.001, 0.003), (0, -0.0605, 0.0), 0)
        # Fußstütze, Sitzverstellung
        quader('Metall', (0.36, 0.03, 0.03), (0, 0.42, zs - 0.15), 0.006)
        for k in range(3): quader('Taste', (0.02, 0.03, 0.012), (-s * 0.33, 0.25 - k * 0.035, zs - 0.03), 0.002)

# =====================================================================================
# Mittelkonsole: Triebwerkshebel, Trimmräder, Bordrechner, Funk, Fahrwerk, Mittelanzeigen
# =====================================================================================
def mittelkonsole():
    # hinterer Block (bedeckt die alten roten Kanten bei x ±0,37), Hebelbuckel, Vorderteil im Profil der Flugpulte
    prisma('Formteil', [(-0.55, F), (0.55, F), (0.55, -1.0), (0.5, -0.94), (-0.5, -0.94), (-0.55, -1.0)], 1.25, (0, -0.15, 0), fase=0.012, achse='Y')
    prisma('Formteil', [(-0.32, -0.95), (0.32, -0.95), (0.32, -0.56), (0.27, -0.5), (-0.27, -0.5), (-0.32, -0.56)], 0.5, (0, 0.71, 0), fase=0.012, achse='Y')
    prisma('Formteil', [(y, z) for y, z in PROFIL], 1.1, (0, 0, 0), fase=0.012, achse='X')
    keil('Formteil', (1.1, 0.06), (0.64, 0.06), 0.42, (0, 0.67, -0.98), fase=0.01)
    for sx in (-1, 1):
        quader('Akzent', (0.006, 1.2, 0.012), (sx * 0.553, -0.15, -1.02), 0.002)
        quader('Licht Kalt', (0.004, 1.2, 0.004), (sx * 0.556, -0.15, -1.06), 0)
        for k in range(6): quader('Fuge', (0.004, 0.03, 0.24), (sx * 0.553, -0.65 + k * 0.08, -1.3), 0)
    # Hebelbuckel: vier Triebwerkshebel (1, 2 rot, 3, 4 weiß wie im Modell), Rastenplatte, Umkehrhebel, Bremsklappe, Stufenhebel
    with Platz((0, 0.71, -0.5)):
        quader('Formteil hell', (0.5, 0.42, 0.01), (0, 0, 0.005), 0.003)
        for k, x in enumerate((-0.18, -0.06, 0.06, 0.18)):
            quader('Fuge', (0.016, 0.34, 0.004), (x, 0, 0.011), 0)
            for j in range(9): quader('Schrift', (0.008, 0.0015, 0.0008), (x + 0.018, -0.15 + j * 0.0375, 0.0105), 0)
            with Platz((x, 0.13 + (0.01 if k % 2 else 0.0), 0.0), -30 + k * 3, 0, 0):
                zyl('Metall blank', 0.007, 0.13, (0, 0, 0.065), 'Z', 10)
                quader('Akzent' if k >= 2 else 'Formteil weiss', (0.07, 0.09, 0.05), (0, 0, 0.15), 0.014)
                quader('Formteil', (0.072, 0.02, 0.012), (0, -0.035, 0.155), 0.003)
                quader('Licht Kalt', (0.05, 0.001, 0.003), (0, -0.0455, 0.162), 0)
                zyl('Metall', 0.006, 0.02, (0, 0.0, 0.11), 'Y', 8) if k in (1, 2) else None
            schrift(str(k + 1), 0.016, (x, -0.17, 0.0108), 'Schrift', rx=0)
        schild('TRIEBWERKE', (0, -0.195, 0.0108), 0.008, rx=-90)
        for sx in (-1, 1):      # Seitenflächen des Buckels: Fugen, Schilder, Schrauben
            for k in range(3): quader('Fuge', (0.004, 0.44, 0.004), (sx * 0.322, 0, -0.08 - k * 0.12), 0)
            for k in range(4): zyl('Metall', 0.004, 0.004, (sx * 0.323, -0.18 + k * 0.12, -0.03), 'X', 6)
            with Platz((sx * 0.323, 0.12, -0.1), 0, 0, 90 * sx): schild('SCHUBUMKEHR' if sx < 0 else 'BREMSKLAPPE', (0, 0, 0), 0.008, platte='Warngelb', breite=0.1)
        quader('Licht Kalt', (0.48, 0.004, 0.003), (0, -0.212, 0.002), 0); quader('Licht Kalt', (0.48, 0.004, 0.003), (0, 0.212, 0.002), 0)
        for sx in (-1, 1):
            with Platz((sx * 0.26, 0.05, 0.0), -10, 0, 0):
                zyl('Metall', 0.006, 0.12, (0, 0, 0.06), 'Z', 8); quader('Formteil hell' if sx < 0 else 'Warngelb', (0.03, 0.04, 0.025), (0, 0, 0.125), 0.008)
        # Trimmräder an den Seiten des Buckels
        for sx in (-1, 1):
            with Platz((sx * 0.325, -0.05, -0.2)):
                zyl('Formteil', 0.11, 0.035, (0, 0, 0), 'X', 32, 0.006)
                for k in range(24): quader('Formteil hell', (0.037, 0.006, 0.012), (0, math.cos(k * PI / 12) * 0.11, math.sin(k * PI / 12) * 0.11), 0.001, rx=-k * 15)
                quader('Formteil weiss', (0.038, 0.02, 0.006), (0, 0.0, 0.112), 0.001)
                zyl('Metall', 0.03, 0.04, (0, 0, 0), 'X', 16, 0.004)
            schild('TRIMM', (sx * 0.321, -0.05, -0.05), 0.008, rz=90 * sx)
    # Oberseite hinten (geneigt): zwei Bordrechner, Funkteil, Parkbremse, Notgriff
    with Platz((0, -0.25, -0.94), -10, 0, 0):
        quader('Formteil hell', (1.04, 0.95, 0.008), (0, 0, 0.004), 0.003)
        for sx in (-1, 1):
            with Platz((sx * 0.27, 0.12, 0.008), -90 + 30, 0, 0):      # Bordrechner zum Piloten gekippt
                quader('Formteil', (0.4, 0.024, 0.3), (0, 0.012, 0), 0.006)
                mfd('Fracht' if sx < 0 else 'Ziel', 0.17, 0.116, (0, -0.002, 0.06))
                tastenfeld(10, 4, 0.33, 0.08, (0, -0.002, -0.095), 0.3)
                for k in range(6): druck(-0.15 + k * 0.06, -0.135, 'Licht Kalt' if k % 2 else None, 0.04, 0.012)
                schild('BORDRECHNER %d' % (1 if sx < 0 else 2), (0, -0.004, 0.137), 0.007)
        with Platz((0, -0.25, 0.008), -90, 0, 0):
            modul(0.22, 0.2, 'FUNK', 'dreh', 41)
        with Platz((0, -0.36, 0.008), -90, 0, 0):
            quader('Warngelb', (0.12, 0.004, 0.05), (0, 0, 0), 0.002)
            for k in range(5): quader('Schrift dunkel', (0.01, 0.005, 0.06), (-0.04 + k * 0.02, -0.001, 0), 0, ry=40)
        stab('Formteil', (-0.42, -0.38, 0.05), (-0.42, -0.28, 0.07), 0.04, 0.04, 0.008); schild('PARKBREMSE', (-0.42, -0.42, 0.012), 0.007, rx=-90)
    # Vorderfläche der Mitte: Karte, Fracht, Fahrwerkshebel mit drei grünen Meldern, Uhr
    with Platz((0, 0.94, -0.47), -14.6, 0, 0):
        quader('Formteil hell', (1.08, 0.008, 0.46), (0, 0.002, 0), 0.004)
        mfd('Karte', 0.26, 0.173, (0, -0.012, 0.07))
        mfd('Schiff', 0.15, 0.106, (-0.36, -0.012, 0.09))
        with Platz((0.37, -0.004, 0.06)):
            quader('Formteil', (0.16, 0.012, 0.24), (0, 0.004, 0), 0.004)
            quader('Fuge', (0.016, 0.004, 0.16), (0, -0.004, 0), 0)
            stab('Metall blank', (0, -0.006, -0.04), (0, -0.07, 0.05), 0.012, 0.012, 0.003)
            zyl('Formteil weiss', 0.024, 0.026, (0, -0.075, 0.055), 'Y', 20, 0.006)      # Radknopf
            zyl('Formteil', 0.026, 0.006, (0, -0.075, 0.055), 'Y', 20, 0.001)
            for k in range(3): melder(-0.045 + k * 0.045, 0.098, 'Licht Gruen', '', 0.026, 0.014)
            schild('FAHRWERK', (0, -0.002, -0.1), 0.0075); schild('AUS', (0.05, -0.002, 0.06), 0.006); schild('EIN', (0.05, -0.002, -0.05), 0.006)
        quader('Schirmglas', (0.14, 0.004, 0.04), (-0.36, -0.006, -0.02), 0.002); flaeche('Schirm Funk2', [(-0.065, -0.0085, -0.037), (0.065, -0.0085, -0.037), (0.065, -0.0085, -0.003), (-0.065, -0.0085, -0.003)], uv=True)
        with Platz((-0.3, -0.002, -0.15)): modul(0.24, 0.12, 'AUTOPILOT', 'tasten', 51)
        with Platz((0.15, -0.002, -0.16)): modul(0.3, 0.1, 'WARNUNGEN', 'melder', 52)
        schild('WS 12 · WISENT', (0, -0.002, -0.215), 0.008)

# =====================================================================================
# Seitenkonsolen, Deckenpaneel, Sonnenblenden, Kompass, Lüfter, Boden
# =====================================================================================
def seitenkonsole(px, s):
    xa = px - s * 0.72
    with Platz((xa, 0, 0)):
        prisma('Formteil', [(-0.24, F), (0.24, F), (0.24, -0.74), (0.2, -0.7), (-0.2, -0.7), (-0.24, -0.74)], 1.3, (0, 0.1, 0), fase=0.012, achse='Y')
        quader('Formteil hell', (0.44, 1.24, 0.008), (0, 0.1, -0.696), 0.003)
        quader('Licht Kalt', (0.004, 1.2, 0.004), (s * 0.243, 0.1, -0.76), 0); quader('Akzent', (0.006, 1.2, 0.012), (s * 0.243, 0.1, -0.79), 0.002)
        # Bugradlenkung vorn
        with Platz((0, 0.6, -0.69), 0, 0, 0):
            zyl('Formteil hell', 0.07, 0.012, (0, 0, 0.006), 'Z', 24, 0.003)
            with Platz((0, 0, 0.04), 25, 0, 0):
                zyl('Metall', 0.02, 0.05, (0, 0, -0.005), 'Z', 12)
                rohr('Formteil', [(0.09 * math.cos(a * PI / 12), 0.09 * math.sin(a * PI / 12), 0.02) for a in range(25)], 0.012, 10, kappen=False)
                stab('Formteil', (-0.09, 0, 0.02), (0.09, 0, 0.02), 0.02, 0.012, 0.003); zyl('Gummi', 0.014, 0.04, (s * 0.07, 0.03, 0.04), 'Z', 12, 0.003)
            schild('BUGRAD', (0, -0.09, 0.0085), 0.007, rx=-90)
        # Schalterfeld, Becherhalter, Sauerstoffmaske, Lampe im Halter, Kopfhörer am Haken
        with Platz((0, 0.25, -0.69), -90, 0, 0): modul(0.4, 0.2, 'KLIMA · SAUERSTOFF', 'kipp', 61 + int(s))
        zyl('Formteil hell', 0.045, 0.06, (s * 0.12, -0.05, -0.72), 'Z', 20, 0.004); zyl('Schirmglas', 0.036, 0.004, (s * 0.12, -0.05, -0.689), 'Z', 18)
        with Platz((-s * 0.06, -0.2, -0.69)):
            quader('Formteil grau', (0.22, 0.2, 0.08), (0, 0, 0.04), 0.012); quader('Warngelb', (0.2, 0.004, 0.012), (0, -0.101, 0.06), 0.001)
            schrift('O2', 0.03, (0, -0.103, 0.03), 'Schrift'); quader('Formteil', (0.16, 0.14, 0.006), (0, 0.01, 0.083), 0.004)
        with Platz((s * 0.235, -0.35, -0.86)): zyl('Formteil', 0.02, 0.2, (0, 0, 0), 'Y', 14, 0.003); zyl('Licht Warm', 0.017, 0.004, (0, -0.101, 0), 'Y', 14)
        with Platz((s * 0.25, -0.15, -0.95), 0, 0, 0):
            stab('Metall', (0, 0, 0), (s * 0.04, 0, 0), 0.012, 0.012, 0.002)
            rohr('Formteil', [(s * 0.04 + s * 0.02, 0.09 * math.cos(a * PI / 8), 0.09 * math.sin(a * PI / 8)) for a in range(-1, 10)], 0.008, 8)
            for sy in (-1, 1): zyl('Gummi', 0.04, 0.03, (s * 0.06, sy * 0.09, -0.01), 'X', 18, 0.006)
        # Tablet am Arm über der Konsole
        stab('Metall', (0, -0.45, -0.69), (0, -0.4, -0.5), 0.025, 0.025, 0.005)
        with Platz((0, -0.38, -0.46), -55, 0, s * 25):
            quader('Formteil', (0.25, 0.018, 0.18), (0, 0.009, 0), 0.008)
            quader('Schirmglas', (0.22, 0.003, 0.15), (0, -0.002, 0), 0)
            flaeche('Schirm Funk2' if s < 0 else 'Schirm Energie', [(-0.105, -0.004, -0.07), (0.105, -0.004, -0.07), (0.105, -0.004, 0.07), (-0.105, -0.004, 0.07)], uv=True)

def deckenpaneel():
    """über den Köpfen: Schalterfelder von außen links bis außen rechts, nach unten gewandt"""
    y0, y1, zu0, zu1 = -0.78, 0.36, 0.38, 0.33
    prisma('Formteil weiss', [(y0, zu0 + 0.02), (y1, zu1 + 0.02), (y1 + 0.05, zu1 + 0.1), (y1 + 0.05, 0.6), (y0, 0.62)], 3.3, (0, 0, 0), fase=0.02, achse='X')
    prisma('Formteil', [(y0 + 0.02, zu0), (y1 - 0.02, zu1), (y1 - 0.02, zu1 + 0.03), (y0 + 0.02, zu0 + 0.03)], 3.2, (0, 0, 0), fase=0.006, achse='X')
    for sx in (-1, 1):
        quader('Licht Kalt', (3.2, 0.006, 0.006), (0, y1 + 0.03, zu1 + 0.04), 0) if sx > 0 else None
    arten = ['kipp', 'melder', 'kipp', 'dreh', 'sich', 'kipp', 'not', 'kipp', 'dreh', 'melder', 'sich', 'kipp']
    titel = ['TRIEBWERK 1', 'TRIEBWERK 2', 'PUMPEN', 'SCHILD', 'SICHERUNGEN A', 'LEBENSERHALTUNG', 'SPRUNG', 'BELEUCHTUNG', 'SENSOREN', 'TÜREN · RAMPE',
             'SICHERUNGEN B', 'WAFFEN', 'TRIEBWERK 3', 'TRIEBWERK 4', 'KÜHLUNG', 'NOTSTROM', 'FUNK', 'ABWEHR']
    ncol, nrow = 12, 4; w = 3.1 / ncol; d = (y1 - y0 - 0.06) / nrow; k = 0
    for i in range(ncol):
        for j in range(nrow):
            x = -1.55 + w * (i + 0.5); y = y0 + 0.03 + d * (j + 0.5); z = zu0 + (zu1 - zu0) * (y - y0) / (y1 - y0) - 0.009
            a = arten[(i * nrow + j) % len(arten)]
            if (i, j) in ((5, 1), (6, 1)): a = 'not'
            with Platz((x, y, z), 90, 0, 0): modul(w - 0.012, d - 0.012, titel[k % len(titel)], a, 100 + k)
            k += 1
    # Lüfterdüsen und Leselampen an der Hinterkante, Haltegriffe
    for x in (-1.6, -0.9, 0.9, 1.6):
        with Platz((x, y0 + 0.01, zu0 + 0.01), 90 + 60, 0, 0): lueftung((0, 0, 0), 0.026)
    for x in (-1.25, 1.25):
        with Platz((x + 0.25, y0 + 0.08, zu0 - 0.002), 90, 0, 0):
            zyl('Formteil hell', 0.028, 0.02, (0, 0.0, 0), 'Y', 18, 0.003); zyl('Licht Kalt', 0.018, 0.004, (0, -0.011, 0), 'Y', 16)
    for x in (-2.0, 2.0): griffleiste((x * 0.9, -0.6, 0.45), (x * 0.9, 0.2, 0.42), 0.012, (0, 0, -1))

def decke_vorn():
    """zwischen Deckenpaneel und Fensteroberkante: Sonnenblenden auf Schienen, Kompass, Lautsprecher"""
    for px in (-PX, PX):
        for sx in (-1, 1): quader('Metall', (0.012, 0.9, 0.012), (px + sx * 0.3, 0.85, 0.27), 0.002)
        with Platz((px, 1.05, 0.24), 70, 0, 0):
            quader('Formteil', (0.62, 0.012, 0.26), (0, 0, 0), 0.004)
            quader('Schirmglas', (0.58, 0.004, 0.22), (0, -0.007, 0), 0.002)
            quader('Formteil grau', (0.08, 0.02, 0.03), (0, -0.01, -0.12), 0.006)
    with Platz((0, 1.1, 0.27)):
        quader('Formteil weiss', (1.2, 0.34, 0.1), (0, 0.05, 0.06), 0.02)
        quader('Formteil', (1.16, 0.3, 0.012), (0, 0.05, 0.006), 0.004)
        for sx in (-1, 1):
            with Platz((sx * 0.38, 0.05, 0.0), 90, 0, 0): modul(0.34, 0.24, 'NAVIGATION' if sx < 0 else 'BELEUCHTUNG BRÜCKE', 'kipp' if sx > 0 else 'dreh', 300 + sx)
        quader('Formteil weiss', (0.22, 0.12, 0.06), (0, 0, 0.03), 0.012)
        with Platz((0, -0.06, 0.0), 15, 0, 0):
            zyl('Formteil', 0.04, 0.03, (0, 0.0, -0.01), 'Y', 24, 0.004); zyl('Schirmglas', 0.032, 0.003, (0, -0.016, -0.01), 'Y', 22)
            schrift('N', 0.014, (0, -0.0175, 0.002), 'Licht Warm'); quader('Warngelb', (0.002, 0.001, 0.05), (0, -0.018, -0.01), 0)
        for sx in (-1, 1):
            with Platz((sx * 0.075, -0.061, 0.03)): segment(0, 0, '12:40' if sx < 0 else 'BZ', 0.045, 0.016, 'Licht Warm')
    for px in (-PX, PX):
        with Platz((px * 1.45, 0.55, 0.36), 90, 0, 0):
            zyl('Formteil hell', 0.06, 0.012, (0, 0, 0), 'Y', 24, 0.003)
            for k in range(5): zyl('Fuge', 0.05 - k * 0.01, 0.002, (0, -0.007, 0), 'Y', 20)

def himmel(netze):
    """eigene Deckenverkleidung über den Piloten (Bau-Koordinaten): folgt der Innenhaut 3 cm darunter und endet vor dem Fensterrahmen.
    Von so nah zeigte die übernommene Haut Falten und Flecken. Dazu Plattenfugen, zwei Lichtbänder je Seite und Lüfter."""
    V, Fc, FM = [], [], []
    for o in netze:
        me = o.data; b0 = len(V); V += [v.co.copy() for v in me.vertices]
        for p in me.polygons:
            n = me.materials[p.material_index].name if me.materials else ''
            c = p.center
            if not (27.5 < c.y < 35.5 and abs(c.x) < 4.6 and c.z > 2.5): continue
            if not re.search(r'^(ext_pan_innen|Kunststoff Weiss|Pult Grau|Sichtbandglas|Lichtband)', n): continue
            if not n.startswith('ext_pan_innen') and abs(c.x) < 0.62 and 29.2 < c.y < 32.49: continue      # alte Deckenkonsole
            Fc.append([b0 + i for i in p.vertices]); FM.append(n)
    bvh = BVHTree.FromPolygons(V, Fc)
    def decke(x, y):
        h = bvh.ray_cast(Vector((x, y, 2.75)), Vector((0, 0, 1)))
        return h[0].z if h[0] is not None and FM[h[2]].startswith('ext_pan_innen') else None
    XS = [-2.6 + 0.2 * i for i in range(27)]; YS = [O.y - 0.8 + 0.1 * k for k in range(29)]
    P = {}
    for i, x in enumerate(XS):
        k0 = 0 if abs(x) > 1.62 else 12      # über dem Deckenpaneel erst ab dessen Vorderkante
        run = []
        for k in range(k0, len(YS)):
            z = decke(x, YS[k])
            if z is None: break
            run.append((k, z))
        for k, z in run[:-1]: P[(i, k)] = Vector((x, YS[k], z - 0.03))      # letzten Punkt vor dem Rahmen weglassen
    bm = bmesh.new(); vm = {}
    def v(key):
        if key not in vm: vm[key] = bm.verts.new(P[key])
        return vm[key]
    for (i, k) in list(P):
        q = [(i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1)]
        if all(t in P for t in q):
            try: bm.faces.new([v(t) for t in q])
            except Exception: pass
    bm.normal_update()
    if sum(f.normal.z for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    _ab(bm, 'Himmel')
    fugen('Himmel', [((0, O.y + 0.3 + 0.55 * k, 0), (0, 1, 0)) for k in range(4)] + [((x, 0, 0), (1, 0, 0)) for x in (-2.3, -1.7, -0.6, 0.6, 1.7, 2.3)], 0.006, 0.002)
    # Lichtbänder entlang der Spalten bei x ±1,0 und ±2,0
    for xl in (-2.0, -1.0, 1.0, 2.0):
        i = min(range(len(XS)), key=lambda j: abs(XS[j] - xl)); pts = [P[(i, k)] for k in range(len(YS)) if (i, k) in P]
        for a, b in zip(pts, pts[1:]):
            for m, w, dz in (('Formteil hell', 0.05, 0.004), ('Licht Kalt', 0.026, 0.0075)):
                st = bmesh.new(); vs = [st.verts.new(p) for p in (a + Vector((-w / 2, 0, -dz)), b + Vector((-w / 2, 0, -dz)), b + Vector((w / 2, 0, -dz)), a + Vector((w / 2, 0, -dz)))]
                f = st.faces.new(vs); f.normal_update()
                if f.normal.z > 0: f.normal_flip()
                _ab(st, m)
    for xl, yl in ((-1.6, 0.75), (-0.9, 0.75), (0.9, 0.75), (1.6, 0.75), (-2.3, -0.2), (2.3, -0.2)):
        z = decke(xl, O.y + yl)
        if z is None: continue
        with Platz((xl, O.y + yl, z - 0.035), 90, 0, 0): lueftung((0, 0, 0), 0.03)

def boden():
    # Plattenfeld im Cockpit, Lichtbänder an den Rändern, Warnmarken vor den Konsolen
    platten('Formteil boden', (-2.2, -1.1, F + 0.004), (2.2, -1.1, F + 0.004), (2.2, 2.25, F + 0.004), (-2.2, 2.25, F + 0.004), 8, 6, 0.01, 0.008, 0.002, niete=True)
    for sx in (-1, 1):
        quader('Licht Kalt', (0.012, 3.3, 0.004), (sx * 2.2, 0.6, F + 0.008), 0)
        for k in range(8): quader('Warngelb' if k % 2 else 'Schrift dunkel', (0.08, 0.06, 0.002), (sx * 1.85 + (k - 3.5) * 0.08, -1.05, F + 0.012), 0)
    with Platz((0, -0.95, F + 0.0125), -90, 0, 0): schild('BRÜCKE · PILOTEN', (0, 0, 0), 0.04, m='Akzent')

# =====================================================================================
# Wände neben den Piloten: Feuerlöscher, Notausstieg, Kabelkanal unter der Fensterkante
# =====================================================================================
def waende():
    for s in (-1, 1):
        with Platz((s * 3.95, -0.2, -1.36), 0, 0, -90 * s):
            zyl('Warnrot', 0.06, 0.42, (0, 0, 0), 'Z', 20, 0.012); zyl('Metall', 0.025, 0.05, (0, 0, 0.23), 'Z', 12, 0.004)
            stab('Metall', (0, -0.06, 0.25), (0, -0.12, 0.28), 0.012, 0.012, 0.002); rohr('Gummi', [(0.04, -0.03, 0.24), (0.08, -0.04, 0.1), (0.07, -0.03, -0.1)], 0.008, 8)
            for k in (-1, 1): quader('Metall', (0.14, 0.012, 0.02), (0, 0.06, k * 0.12), 0.003)
            schild('LÖSCHER', (0, -0.062, 0.05), 0.012, m='Schrift')
        with Platz((s * 3.62, 0.9, -1.3), 0, 0, -90 * s):
            quader('Warngelb', (0.3, 0.01, 0.2), (0, 0, 0), 0.004)
            for k in range(6): quader('Schrift dunkel', (0.02, 0.012, 0.26), (-0.12 + k * 0.05, -0.001, 0), 0, ry=40)
            quader('Formteil', (0.22, 0.02, 0.1), (0, -0.01, 0), 0.006); stab('Warnrot', (-0.08, -0.03, 0), (0.08, -0.03, 0), 0.02, 0.02, 0.006)
            schild('NOTAUSSTIEG', (0, -0.006, 0.075), 0.014, platte='Schrift')

def baue():
    sc = neu_szene(); stil_materialien(akzent=(0.32, 0.016, 0.01), kalt=(0.85, 0.93, 1.0), warm=(1.0, 0.72, 0.45))
    mat('Formteil weiss', (0.55, 0.56, 0.57), 0.0, 0.36); mat('Formteil grau', (0.11, 0.115, 0.12), 0.35, 0.42)
    mat('Formteil boden', (0.03, 0.032, 0.036), 0.55, 0.42); mat('Bruecke haut', (0.5, 0.51, 0.52), 0.0, 0.5)
    mat('Bruecke weiss', (0.55, 0.56, 0.57), 0.0, 0.36); mat('Bruecke grau', (0.11, 0.115, 0.12), 0.35, 0.42)
    mat('Himmel', (0.56, 0.57, 0.58), 0.0, 0.45); mat('Fuge', (0.02, 0.021, 0.024), 0.2, 0.7); mat('Anzeige fern', (0.0, 0.0, 0.0), 0.0, 0.3, (0.3, 0.75, 0.95), 1.6)
    for n in ('Systeme', 'Lage', 'Antrieb', 'Band', 'Energie', 'Funk', 'Funk2', 'Karte', 'Schiff', 'Fracht', 'Ziel'):
        mat('Schirm ' + n, (0.0, 0.0, 0.0), 0.0, 0.2, (0.45, 0.75, 1.0), 2.0)
    mat('Schirm Holo', (0, 0, 0), 0.0, 0.1, alpha=0.0)
    coll, netze = rumpf_laden(os.path.join(B, '..', '..', 'glb', 'ship', NAME + '.glb'), LAENGE)
    cp = bpy.data.collections.new('Cockpit'); sc.collection.children.link(cp)
    bruecke_uebernehmen(netze); himmel(netze)
    nf = fugen('Bruecke haut', [((0, 23.6 + 1.25 * k, 0), (0, 1, 0)) for k in range(12)] + [((x, 0, 0), (1, 0, 0)) for x in (-2.25, -0.95, 0.95, 2.25)])
    print('FUGEN', nf)
    with Platz(O):
        gl = gr = nabe = piv = None
        for px, s in ((-PX, 1), (PX, -1)):
            aktiv = px < 0
            flugpult(px, s, aktiv); holo(px); sitz_wisent(px, s); seitenkonsole(px, s)
            g, n = steuerhorn(px, 1 if aktiv else 0)
            q, p = schubgriff((px + s * 0.37, 0.28, -0.585), s, 2 if aktiv else 0)
            if aktiv: gl, nabe, gr, piv = g, n.copy(), q, p
        mittelkonsole(); deckenpaneel(); decke_vorn(); boden(); waende()
        nabe = welt(nabe)
    SAM.fertig(cp, 'cp')
    g = lambda v: [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
    json.dump({'schiff': NAME, 'laenge': LAENGE, 'auge': g(AUGE), 'griff_l': g(gl), 'griff_r': g(gr), 'fuss_l': g(nabe), 'fuss_r': g(piv)}, open(os.path.join(B, 'cp-wisent.json'), 'w'), indent=1)
    return coll, cp

if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    coll, cp = baue()
    for o in list(coll.objects): o.hide_render = True      # der Rumpf liegt als Kopie im Cockpit; das Original nur für Bilder ausblenden
    AN = {'spiel': (0, 0), 'spiel_l': (-45, -10), 'spiel_r': (45, -10), 'unten': (0, -45), 'oben': (0, 60), 'links': (-80, -25), 'rechts': (70, -20), 'hinten': (165, -5),
          'mitte': (60, -35), 'horn': (0, -60)}
    for a in arg:
        if a.startswith('bild:'):
            k = a[5:]; cam = kamera(k, AUGE, *AN[k][:2]); bild(os.path.join(B, 'cp-wisent-%s.jpg' % k), cam, 1280, 720, 48, welt=5.0, sonne=((0.5, 0.35, 0.6), 4.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'CockpitWisent.blend'))
    print('FERTIG', sum(len(o.data.polygons) for o in cp.objects), 'Flächen')
