# Baukasten der „Feierabend“, dritte Fassung (27.12.2026, docs/kasino.md), Teil 1: Farben, Materialien, Bauhelfer.
# Läuft nach ../huette/hk_kit.py und ../eiswerk/ew_kit.py im selben Namensraum (fe_lauf.py, fe_studio.py).
# Wunsch des Nutzers zur zweiten Fassung (Neon überall): „ein bisschen zu bunt … normale, moderne Casino-Vibes, 'n bisschen Cyberpunk … wesentlich mehr
# Details, wirklich, Triple-A-Niveau … Modelle der Maschinen, der Tische, Wände, Boden, Accessoires.“
#   Farben   rund vier Fünftel dunkel und ruhig (schwarzer Marmor, Nussbaum, Anthrazit, Leder), dazu Champagner-Metall und warmes Licht (3000 K).
#            Neon nur als Akzent: je Raum eine Farbe, dünne Linien, nie ganze Flächen.
#   Bilder   Marmor, Holz, Leder, Metall, Tuch, Stoff, Teppich sind Materialbilder (fe_tex.py); das Spiel legt sie in Metern auf (src/game/neon.ts, „bild“).
#            In Blender steht zum Backen nur die mittlere Farbe, in der Vorschau (FE_BILD=1) liegt das Bild auf.
#   Bezug    Wandfläche bei x = −W, Blick nach +x, y entlang der Wand, Füllungen 2,7 m breit bei y = ±1,55; Objekte mit Vorderseite nach −y
import bpy, math, random, json as _js
from mathutils import Vector, Matrix

# ---------- Farben (linear) ----------
WARM = (1.0, 0.70, 0.42); WEICH = (1.0, 0.82, 0.62); KALT = (0.80, 0.88, 1.0)
PINK, CYAN, VIOL, AMBER, TURK, ROT = (1.0, 0.05, 0.38), (0.05, 0.55, 1.0), (0.36, 0.10, 1.0), (1.0, 0.45, 0.10), (0.04, 0.72, 0.66), (1.0, 0.08, 0.05)
SODIUM = ICE = LAMPE = WEICH
FARBE = {'warm': WARM, 'weiss': (1.0, 0.92, 0.82), 'amber': AMBER, 'pink': PINK, 'viol': VIOL, 'cyan': CYAN, 'turk': TURK, 'rot': ROT}
VORSCHAU = os.environ.get('FE_BILD') == '1'
BILD = {'marmor_s': (2.6, (0.0132, 0.0127, 0.0149)), 'marmor_w': (2.6, (0.566, 0.552, 0.529)), 'nuss': (2.0, (0.055, 0.0286, 0.0153)), 'teppich': (2.7, (0.0254, 0.0139, 0.0128)), 'onyx': (2.2, (0.58, 0.30, 0.114)),
        'metall': (0.4, 0.68), 'leder': (0.7, 0.625), 'filz': (0.35, 0.72), 'stoff': (0.5, 0.58), 'putz': (1.6, 0.66)}      # Kachelgröße in m, mittlere Farbe oder Helligkeit
TEXORDNER = os.path.abspath(os.path.join(HERE, '..', '..', 'tex-world')); _BILDER = {}
def zusatz(m, **kw): d = _js.loads(m['bk']); d.update(kw); m['bk'] = _js.dumps(d); return m
def lit(name, col, metal, rough, muster=None, **kw):
    m = mk(name, col, metal, rough, **kw); return zusatz(m, muster=muster) if muster else m
def _bild(b, k):
    if (b, k) not in _BILDER:
        f = next(f for f in os.listdir(TEXORDNER) if f.startswith('feierabend_%s_%s@' % (b, k))); im = bpy.data.images.load(os.path.join(TEXORDNER, f)); im.colorspace_settings.name = 'sRGB' if k == 'c' else 'Non-Color'; _BILDER[(b, k)] = im
    return _BILDER[(b, k)]
def tex(name, bild, col, metal, rough, gr=None, nk=0.8, rk=0.6, quer=0, **kw):
    # Material mit Bild: col = Zielfarbe (None: Farbe des Bildes, Zahl: Helligkeit dazu), gr = Kachelgröße in m, nk = Relief, rk = Schwankung der Rauheit, quer = 1: Bild um 90° gedreht
    g, mi = BILD[bild]; gr = gr or g; bunt = isinstance(mi, tuple)
    if bunt: f = (1.0, 1.0, 1.0) if col is None else (col,) * 3 if isinstance(col, (int, float)) else tuple(col); c = tuple(a * b for a, b in zip(f, mi))
    else: c = tuple(col); f = tuple(a / mi for a in c)
    kw.setdefault('var', 0.0); kw.setdefault('rvar', 0.0); kw.setdefault('grime', False); m = mk(name, c, metal, rough, **kw); zusatz(m, muster=dict(t='bild', b=bild, s=round(1 / gr, 5), c2=[round(v, 5) for v in f], h=nk, q=rk, pf=quer))
    if VORSCHAU:
        nt = m.node_tree; N, K = nt.nodes, nt.links; p = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); geo = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); K.new(geo.outputs['Object'], mp.inputs['Vector']); I(mp, 'Scale').default_value = (1 / gr,) * 3
        if quer: I(mp, 'Rotation').default_value = (PI / 2, 0, PI / 2)
        def img(k): t = N.new('ShaderNodeTexImage'); t.image = _bild(bild, k); t.projection = 'BOX'; t.projection_blend = 0.05; K.new(mp.outputs[0], t.inputs['Vector']); return t.outputs[0]
        mu = N.new('ShaderNodeMixRGB'); mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; mu.inputs[2].default_value = (*f, 1); K.new(img('c'), mu.inputs[1]); K.new(mu.outputs[0], I(p, 'Base Color')); sp = N.new('ShaderNodeSeparateColor'); K.new(img('n'), sp.inputs[0])
        rr = N.new('ShaderNodeMapRange'); I(rr, 'From Min').default_value = 0; I(rr, 'From Max').default_value = 1; I(rr, 'To Min').default_value = max(0.03, rough - rk * 0.5); I(rr, 'To Max').default_value = min(1, rough + rk * 0.5); K.new(sp.outputs[2], I(rr, 'Value')); K.new(rr.outputs[0], I(p, 'Roughness'))
    return m
def glow(name, col, es, modus, g=1.0, **kw):      # Leuchte: es = Stärke beim Backen, g = Stärke im Spiel, modus = Bewegung im Spiel (neon.ts)
    m = mk(name, col, 0, 0.3, var=0, rvar=0, emit=col, es=es, grime=False); return zusatz(m, neon=dict(m=modus, g=g, **kw))
SCHRIFT = [bpy.data.fonts.load(os.path.abspath(os.path.join(HERE, '..', '..', '..', 'public', 'fonts', f + '.woff2'))) for f in ('saira-condensed-latin-700-normal', 'rajdhani-latin-700-normal')]
G = dict(grime=False)
M.update(
    # Stein und Holz
    marmor=tex('Marmor schwarz', 'marmor_s', None, 0.0, 0.10, rk=0.10, nk=0.15), marmorh=tex('Marmor hell', 'marmor_w', 0.78, 0.0, 0.13, rk=0.10, nk=0.15), marmork=tex('Marmor schwarz klein', 'marmor_s', 1.25, 0.0, 0.12, gr=1.3, rk=0.10, nk=0.15),
    nuss=tex('Nussbaum', 'nuss', 1.0, 0.0, 0.34, rk=0.35, nk=0.5), nussd=tex('Nussbaum dunkel', 'nuss', 0.55, 0.0, 0.30, rk=0.35, nk=0.5), nussq=tex('Nussbaum quer', 'nuss', 0.9, 0.0, 0.22, rk=0.25, nk=0.35, quer=1),
    # Lack und Kunststoff
    lack=lit('Klavierlack', (0.0085, 0.0082, 0.0100), 0.0, 0.07, var=0.15, rvar=0.03, scale=2.0, **G), satin=lit('Satinschwarz', (0.0150, 0.0145, 0.0160), 0.0, 0.42, var=0.12, rvar=0.06, bump=0.12, bscale=420.0, **G),
    anthra=lit('Anthrazit', (0.034, 0.033, 0.036), 0.35, 0.42, var=0.14, bump=0.15, bscale=300.0, wear=0.25, **G), graphit=lit('Graphit', (0.070, 0.068, 0.072), 0.55, 0.36, var=0.12, bump=0.12, wear=0.3, **G),
    weinl=lit('Weinlack', (0.075, 0.0065, 0.0125), 0.0, 0.10, var=0.12, rvar=0.04, scale=2.0, **G), elfen=lit('Elfenbein', (0.56, 0.51, 0.43), 0.0, 0.30, var=0.05, rvar=0.04, **G), gummi=lit('Gummi schwarz', (0.011, 0.011, 0.012), 0.0, 0.72, var=0.1, **G),
    # Metall
    champ=tex('Champagner gebuerstet', 'metall', (0.64, 0.50, 0.345), 1.0, 0.26, rk=0.16, nk=0.25), bronze=tex('Bronze gebuerstet', 'metall', (0.27, 0.165, 0.085), 1.0, 0.33, rk=0.30, nk=0.35), stahl=tex('Stahl gebuerstet', 'metall', (0.50, 0.495, 0.49), 1.0, 0.30, rk=0.30, nk=0.35), stahld=tex('Stahl dunkel', 'metall', (0.105, 0.102, 0.105), 1.0, 0.32, rk=0.30, nk=0.35),
    gold=lit('Messing poliert', (0.78, 0.50, 0.19), 1.0, 0.13, var=0.08, rvar=0.05, **G), chrom=lit('Chrom', (0.66, 0.66, 0.68), 1.0, 0.07, var=0.05, rvar=0.03, **G), loch=lit('Lochblech', (0.055, 0.052, 0.050), 0.8, 0.36, dict(t='loch', s=60.0, c2=[0.003, 0.003, 0.003]), var=0.08, **G),
    # Leder, Tuch, Stoff, Teppich, Putz
    lederw=tex('Leder wein', 'leder', (0.092, 0.0125, 0.0185), 0.0, 0.40, rk=0.35, nk=1.1), leders=tex('Leder schwarz', 'leder', (0.0190, 0.0178, 0.0182), 0.0, 0.38, rk=0.35, nk=1.1), lederc=tex('Leder cognac', 'leder', (0.215, 0.080, 0.030), 0.0, 0.42, rk=0.35, nk=1.1), ledert=tex('Leder petrol', 'leder', (0.0100, 0.0500, 0.0560), 0.0, 0.40, rk=0.35, nk=1.1), ledera=tex('Leder aubergine', 'leder', (0.050, 0.0130, 0.040), 0.0, 0.40, rk=0.35, nk=1.1),
    filz1=tex('Tuch petrol', 'filz', (0.0060, 0.0500, 0.0460), 0.0, 0.92, rk=0.1, nk=0.8), filz2=tex('Tuch wein', 'filz', (0.082, 0.0078, 0.0150), 0.0, 0.92, rk=0.1, nk=0.8), filz3=tex('Tuch nachtblau', 'filz', (0.0120, 0.0260, 0.0850), 0.0, 0.92, rk=0.1, nk=0.8), filzs=tex('Tuch schwarz', 'filz', (0.016, 0.015, 0.017), 0.0, 0.94, rk=0.1, nk=0.8),
    stoffg=tex('Wandstoff sand', 'stoff', (0.205, 0.158, 0.112), 0.0, 0.85, rk=0.1, nk=1.0), stoffa=tex('Wandstoff aubergine', 'stoff', (0.052, 0.018, 0.034), 0.0, 0.82, rk=0.1, nk=1.0), stoffd=tex('Wandstoff anthrazit', 'stoff', (0.040, 0.037, 0.039), 0.0, 0.85, rk=0.1, nk=1.0),
    teppich=tex('Saalteppich', 'teppich', 0.9, 0.0, 0.96, rk=0.1, nk=0.9), putz=tex('Feinputz dunkel', 'putz', (0.030, 0.0275, 0.0290), 0.0, 0.62, rk=0.3, nk=0.5), putzh=tex('Feinputz sand', 'putz', (0.36, 0.295, 0.225), 0.0, 0.66, rk=0.2, nk=0.2), decke=tex('Deckenputz', 'putz', (0.017, 0.0158, 0.0170), 0.0, 0.70, rk=0.2, nk=0.2),
    # Karten, Marken, Druck
    porz=lit('Kartenweiss', (0.42, 0.405, 0.38), 0.0, 0.25, var=0.03, **G), rotk=lit('Kartenrot', (0.42, 0.012, 0.016), 0.0, 0.3, var=0.04, **G), mblau=lit('Marke blau', (0.018, 0.045, 0.20), 0.0, 0.32, var=0.05, **G), mrot=lit('Marke rot', (0.30, 0.012, 0.018), 0.0, 0.32, var=0.05, **G), mgruen=lit('Marke gruen', (0.012, 0.115, 0.050), 0.0, 0.32, var=0.05, **G), mschw=lit('Marke schwarz', (0.014, 0.014, 0.016), 0.0, 0.32, var=0.05, **G),
    druck=lit('Aufdruck hell', (0.60, 0.50, 0.35), 0.0, 0.8, var=0.05, **G), txtn=lit('Schrift schwarz', (0.012, 0.010, 0.012), 0.0, 0.5, var=0.1, **G), txtp=lit('Schrift hell', (0.70, 0.64, 0.54), 0.0, 0.5, var=0.05, **G),
    sand=lit('Zierkies', (0.24, 0.21, 0.18), 0.0, 0.85, var=0.4, scale=20.0, bump=0.6, bscale=60.0, **G), kabel=lit('Kabelmantel', (0.012, 0.012, 0.012), 0.0, 0.5, var=0.1), blatt=lit('Blattgruen', (0.040, 0.115, 0.030), 0.0, 0.40, var=0.4, rvar=0.12, scale=8.0, bump=0.3, bscale=60.0, **G), blatt2=lit('Blattgruen hell', (0.085, 0.185, 0.045), 0.0, 0.38, var=0.4, rvar=0.12, scale=8.0, **G),
    fl_g=lit('Flasche gruen', (0.010, 0.050, 0.020), 0.0, 0.06, var=0.0, rvar=0.0, **G), fl_b=lit('Flasche braun', (0.085, 0.026, 0.006), 0.0, 0.06, var=0.0, rvar=0.0, **G), fl_k=lit('Flasche klar', (0.30, 0.31, 0.30), 0.0, 0.05, var=0.0, rvar=0.0, **G), fl_r=lit('Flasche rot', (0.13, 0.010, 0.012), 0.0, 0.06, var=0.0, rvar=0.0, **G), fl_t=lit('Flasche blau', (0.010, 0.045, 0.110), 0.0, 0.06, var=0.0, rvar=0.0, **G),
)
# Leuchten: n_ Linie oder Röhre, f_ helle Fläche (Strahlerglas, Leuchtschirm), s_ schwach hinterleuchtet, l_ ruhiges Lauflicht, p_ Atmen
for k, c in FARBE.items():
    M['n_' + k] = glow('Neon ' + k, c, 5.0, 'roehre', 0.9); M['f_' + k] = glow('Flaeche ' + k, c, 1.6, 'flaeche', 0.85); M['s_' + k] = glow('Schwach ' + k, c, 0.30, 'flaeche', 0.22); M['l_' + k] = glow('Lauf ' + k, c, 2.6, 'lauf', 0.85); M['p_' + k] = glow('Puls ' + k, c, 3.5, 'puls', 0.85)
M.update(strahler=glow('Strahlerglas', (1.0, 0.84, 0.64), 8.0, 'flaeche', 1.5), voute=glow('Lichtvoute', WARM, 1.2, 'flaeche', 0.62), band_s=glow('Leuchtband Saal', (0.72, 0.13, 0.20), 0.9, 'fluss', 0.55), bild_r=glow('Leuchtbild Regen', (0.05, 0.22, 0.26), 0.35, 'regen', 0.5), bild_b=glow('Leuchtbild Balken', (0.45, 0.16, 0.22), 0.45, 'balken', 0.6, z0=1.0, h=2.0), bild_t=glow('Leuchtbild Ringe', (0.30, 0.14, 0.20), 0.4, 'ringe', 0.5), wasser=glow('Blasenwasser', (0.02, 0.20, 0.23), 0.45, 'blasen', 0.32),
         onyx=zusatz(tex('Onyx hinterleuchtet', 'onyx', 0.75, 0.0, 0.16, rk=0.1, nk=0.1, emit=(0.95, 0.46, 0.15), es=0.55), schein=0.62))
# geerbte Namen (Löschposten, Pflanzen, Kartentisch) im neuen Look
M.update(oxid=M['graphit'], oxid2=M['anthra'], petrol=M['ledert'], petrol2=M['stahld'], holz=M['nuss'], hwand=M['anthra'], hwand2=M['graphit'], hwand3=M['lack'], brass=M['champ'], brass2=M['bronze'], e_sod=M['f_warm'], e_sod2=M['f_weiss'], e_schrift=M['n_warm'])
M.update(staebe=glow('Glasstaebe', (1.0, 0.74, 0.46), 0.75, 'flaeche', 0.46), karte=glow('Kartenbild', (0.02, 0.16, 0.17), 0.30, 'flaeche', 0.25), sternp=glow('Sternpunkt', (1.0, 0.82, 0.60), 3.0, 'flaeche', 0.9)) if 'staebe' not in M else None
M['schirm'] = stripes('Bildschirm neon', (1.0, 0.72, 0.42), (0.02, 0.012, 0.012), 30, emit=0.55, direction='Z', duty=0.4)
if 'sterne' not in M:      # Blick ins All: im Spiel ein eigener Himmel (deck.ts, ausblickMat)
    _au = bpy.data.materials.new('Ausblick'); _au.use_nodes = True; M['ausblick'] = _au
    _b = next(n for n in _au.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); _b.inputs['Base Color'].default_value = (0.004, 0.005, 0.01, 1)
M['lk1'] = lit('Muster Salonrot', (0.10, 0.008, 0.014), 0.3, 0.18, var=0.05, **G); M['lk2'] = lit('Muster Nachtblau', (0.014, 0.026, 0.075), 0.3, 0.18, var=0.05, **G)
H_GANG = 4.3         # Gangdecke
H_SAAL = 5.9         # Saaldecke
SPOTFARBE = {}
FX, FY = (1, 0, 0), (0, 0, 1)      # Schrift auf der Vorderseite (Blick nach +y)
def mat(m): return M[m] if isinstance(m, str) else m

# =====================================================================================
# Bauhelfer
# =====================================================================================
def netz(name, V, F, m, winkel=35, glatt=True):      # Netz aus Punkten und Flächen; weiche Schattierung bis zum angegebenen Knick
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); me.materials.append(mat(m)); ob = link(bpy.data.objects.new(name, me))
    if glatt:
        for p in me.polygons: p.use_smooth = True
        ob.modifiers.new('Kanten', 'EDGE_SPLIT').split_angle = math.radians(winkel)
    return ob
def rb(name, sx, sy, sz, x, y, z, m, bev=0.02, seg=4, rot=None):      # Kasten mit fein gerundeten Kanten
    ob = box(name, sx, sy, sz, x, y, z, mat(m), 0, rot); return finish(ob, bev, seg)
def bx(name, sx, sy, sz, x, y, z, m, bev=0.0, rot=None): return box(name, sx, sy, sz, x, y, z, mat(m), bev, rot)
def zyl(name, r, ln, x, y, z, m, axis='Z', n=24, bev=0.0, r2=None): return cyl(name, r, ln, x, y, z, mat(m), axis, n, bev, r2)
def kreis(r, k, a0=0.0): return [(math.cos(a0 + i * 2 * PI / k) * r, math.sin(a0 + i * 2 * PI / k) * r) for i in range(k)]
def rundrect(w, h, r, n=3):      # Rechteck mit runden Ecken um den Ursprung
    P = []
    for (cx, cy, a) in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)): P += [(cx + math.cos(math.radians(a + 90 * i / n)) * r, cy + math.sin(math.radians(a + 90 * i / n)) * r) for i in range(n + 1)]
    return P
def zug(name, prof, pts, m, up=(0, 0, 1), zyk=False, winkel=35, offen=False):      # Profil (u nach rechts der Laufrichtung, v nach oben) entlang eines Weges, Ecken auf Gehrung
    P = [Vector(p) for p in pts]; n = len(P); U = Vector(up).normalized(); V = []; k = len(prof); F = []
    for i in range(n):
        a = (P[i] - P[i - 1]).normalized() if i or zyk else None; b = (P[(i + 1) % n] - P[i]).normalized() if i < n - 1 or zyk else None; a = a or b; b = b or a; t = (a + b).normalized(); s = t.cross(U).normalized(); sa = a.cross(U).normalized(); q = 1 / max(0.3, s.dot(sa)); V += [P[i] + s * u * q + U * v for u, v in prof]
    for i in range(n if zyk else n - 1):
        j = (i + 1) % n
        for e in range(k if not offen else k - 1): F.append((i * k + e, i * k + (e + 1) % k, j * k + (e + 1) % k, j * k + e))
    if not zyk and not offen: F.append(tuple(reversed(range(k)))); F.append(tuple((n - 1) * k + e for e in range(k)))
    ar = sum(prof[e][0] * prof[(e + 1) % k][1] - prof[(e + 1) % k][0] * prof[e][1] for e in range(k))
    if ar > 0: F = [tuple(reversed(f)) for f in F]
    F = [tuple(reversed(f)) for f in F]; return netz(name, V, F, m, winkel)
def draht(name, pts, r, m, k=8, up=(0, 0, 1), zyk=False): return zug(name, kreis(r, k), pts, m, up, zyk, 60)      # Rundstab in einer Ebene quer zu up
def dreh(name, prof, x, y, z, m, n=32, axis='Z', winkel=35):      # Drehteil: Profil (Halbmesser, Höhe) von unten nach oben
    V, F = [], []; A = {'Z': lambda a, b, c: (a, b, c), 'Y': lambda a, b, c: (a, -c, b), 'X': lambda a, b, c: (c, a, b)}[axis]; k = len(prof)      # Y: Höhe zeigt nach vorn (−y), X: nach +x
    for i in range(n):
        c, s = math.cos(i * 2 * PI / n), math.sin(i * 2 * PI / n); V += [A(c * r, s * r, h) for r, h in prof]
    for i in range(n):
        j = (i + 1) % n
        for e in range(k - 1):
            q = [i * k + e, j * k + e, j * k + e + 1, i * k + e + 1]
            if prof[e][0] < 1e-6: q = [i * k + e, j * k + e + 1, i * k + e + 1]
            elif prof[e + 1][0] < 1e-6: q = [i * k + e, j * k + e, i * k + e + 1]
            F.append(tuple(q))
    ob = netz(name, V, F, m, winkel); ob.location = (x, y, z); return ob
def flach(name, pts, m, z=0.0): return netz(name, [(x, y, z) for x, y in pts], [tuple(range(len(pts)))], m, glatt=False)
def linie(pts, b, z, m, zyk=False, name='Druck'):      # flaches Band auf waagerechter Fläche (Aufdruck, Einlage)
    return zug(name, [(-b / 2, 0), (b / 2, 0), (b / 2, 0.0012), (-b / 2, 0.0012)], [(x, y, z) for x, y in pts], m, zyk=zyk)
def kissen(name, sx, sy, sz, x, y, z, m, r=0.05, woelb=0.02, rot=None, n=7):      # Polster: runde Kanten, gewölbte Oberseite (Mitte des Kissens = Ursprung)
    def pro(s, k): t = [-1 + 2 * i / k for i in range(k + 1)]; return t
    def pt(d):
        h = Vector((sx / 2, sy / 2, sz / 2)); c = Vector((max(-h.x + r, min(h.x - r, d.x)), max(-h.y + r, min(h.y - r, d.y)), max(-h.z + min(r, h.z * 0.98), min(h.z - min(r, h.z * 0.98), d.z)))); q = d - c; rr = min(r, h.z * 0.98); p = c + (q.normalized() * rr if q.length > 1e-6 else q); u, v = 2 * d.x / sx, 2 * d.y / sy; w = (1 - abs(u) ** 2.5) * (1 - abs(v) ** 2.5); p.z += woelb * w * (1 if d.z > 0 else -0.2) * abs(2 * d.z / sz); return p
    bm = bmesh.new(); h = (sx / 2, sy / 2, sz / 2); fl = lambda s, rr: sorted(set([-s, -s + rr * 0.3, -s + rr, *[(-s + rr) + (2 * s - 2 * rr) * i / n for i in range(1, n)], s - rr, s - rr * 0.3, s])); X, Y, Z = fl(h[0], r), fl(h[1], r), sorted(set([-h[2], -h[2] + min(r, h[2]) * 0.3, -h[2] + min(r, h[2] * 0.98), h[2] - min(r, h[2] * 0.98), h[2] - min(r, h[2]) * 0.3, h[2]])); C = {}
    def ve(a, b, c): k = (round(a, 5), round(b, 5), round(c, 5)); C[k] = C.get(k) or bm.verts.new(pt(Vector((a, b, c)))); return C[k]
    for (A, B, f) in ((X, Y, lambda a, b, s: (a, b, s * h[2])), (Y, Z, lambda a, b, s: (s * h[0], a, b)), (Z, X, lambda a, b, s: (b, s * h[1], a))):
        for s in (-1, 1):
            for i in range(len(A) - 1):
                for j in range(len(B) - 1):
                    q = [ve(*f(A[i], B[j], s)), ve(*f(A[i + 1], B[j], s)), ve(*f(A[i + 1], B[j + 1], s)), ve(*f(A[i], B[j + 1], s))]; q = q if s > 0 else q[::-1]
                    if len(set(q)) == 4:
                        try: bm.faces.new(q).smooth = True
                        except ValueError: pass
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(mat(m)); ob = link(bpy.data.objects.new(name, me)); ob.location = (x, y, z)
    if rot: ob.rotation_euler = rot
    return ob
def polster(name, w, h, x, y0, z0, m, teil=0.16, dick=0.05, art='kanal', fein=6, knopf=None):      # Wandpolster in der Ebene x (Blick nach +x), linke untere Ecke (y0, z0): 'kanal' senkrechte Wülste, 'raute' geknöpfte Rauten
    if art == 'kanal':
        nk = max(1, round(w / teil)); b = w / nk; Q = [(j + i / fein) * b for j in range(nk) for i in range(fein)] + [w]; f = lambda u, v: abs(math.sin(PI * u / b)) ** 0.55; R = sorted({0, 0.012, 0.045, 0.045 + min(0.10, h * 0.12), h - 0.045 - min(0.10, h * 0.12), h - 0.045, h - 0.012, h} | {0.045 + (h - 0.09) * i / 5 for i in range(1, 5)})
    else:
        nk = max(1, round(w / teil)); b = w / nk; nz = max(1, round(h / teil)); c = h / nz; Q = [w * i / (nk * fein) for i in range(nk * fein + 1)]; R = [h * i / (nz * fein) for i in range(nz * fein + 1)]
        def f(u, v): a, d = u / b, v / c; return (abs(math.sin(PI * (a + d) / 2)) * abs(math.sin(PI * (a - d) / 2))) ** 0.42
    rnd = lambda v, g: min(1.0, max(0.0, min(v, g - v)) / 0.03) ** 0.5 if min(v, g - v) < 0.03 else 1.0
    V = [(x + dick * (0.25 + 0.75 * f(u, v)) * rnd(v, h) * rnd(u, w), y0 + u, z0 + v) for v in R for u in Q]; k = len(Q); F = [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(len(R) - 1) for i in range(k - 1)]; ob = netz(name, V, F, m, 80)
    if art == 'raute' and knopf:
        for i in range(0, nk + 1):
            for j in range(0, nz + 1):
                if (i + j) % 2 == 0 and 0 < i < nk and 0 < j < nz: dreh('Polsterknopf', [(0.011, 0), (0.010, 0.005), (0.005, 0.0085), (0, 0.009)], x + dick * 0.22, y0 + i * b, z0 + j * c, knopf, 8, 'X')
    return ob
def rippen(name, w, h, x, y0, z0, m, teil=0.05, tief=0.022, art='stab', hs=4):      # geriffelte Holzfläche (Blick nach +x): 'stab' Halbrundstäbe, 'leiste' eckige Leisten mit Fuge
    n = max(1, round(w / teil)); b = w / n; Q = []
    for i in range(n):
        if art == 'stab': Q += [((i + 0.04) * b, 0.0)] + [((i + 0.5 - 0.44 * math.cos(PI * q / 5)) * b, 0.004 + tief * math.sin(PI * q / 5) ** 0.8) for q in range(6)] + [((i + 0.96) * b, 0.0)]
        else: Q += [((i + 0.02) * b, 0.0), ((i + 0.10) * b, 0.0), ((i + 0.12) * b, tief - 0.003), ((i + 0.17) * b, tief), ((i + 0.83) * b, tief), ((i + 0.88) * b, tief - 0.003), ((i + 0.90) * b, 0.0), ((i + 0.98) * b, 0.0)]
    k = len(Q); V = [(x + d, y0 + u, z0 + h * j / hs) for j in range(hs + 1) for u, d in Q]; F = [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(hs) for i in range(k - 1)]; return netz(name, V, F, m, 50)
def rahmen(y, z, w, h, m='champ', d=0.03, b=0.03, x=None, prof=None):      # Zierrahmen an der Wand, Ecken auf Gehrung; b = Breite nach außen, d = Tiefe
    x = X0 if x is None else x; p = prof or [(0, 0), (0, d * 0.6), (b * 0.18, d), (b * 0.55, d * 0.86), (b * 0.7, d * 0.55), (b, d * 0.5), (b, 0)]
    return zug('Rahmen', [(u, v) for u, v in p], [(x, y - w / 2, z - h / 2), (x, y - w / 2, z + h / 2), (x, y + w / 2, z + h / 2), (x, y + w / 2, z - h / 2)][::-1], m, (1, 0, 0), True, 30)
def leiste(prof, y0, y1, z, m, x=None, name='Leiste'): x = -W if x is None else x; return prism(name, [(x + u, z + v) for u, v in prof], y0, y1, mat(m), 'Y', 0)      # Profil (Tiefe, Höhe) entlang der Wand
P_STAB = [(0, 0), (0.012, 0), (0.018, 0.004), (0.018, 0.012), (0.012, 0.016), (0, 0.016)]
P_SOCKEL = lambda h: [(0, 0), (0.045, 0), (0.045, h - 0.05), (0.038, h - 0.035), (0.026, h - 0.028), (0.026, h - 0.012), (0.018, h), (0, h)]
P_GESIMS = [(0, 0), (0.02, 0), (0.028, 0.01), (0.028, 0.03), (0.055, 0.05), (0.085, 0.062), (0.095, 0.08), (0.095, 0.1), (0.12, 0.112), (0.12, 0.13), (0, 0.13)]
def kopie(ob, x, y, z, rot=None):      # dasselbe Teil noch einmal
    o = bpy.data.objects.new(ob.name.split('.')[0], ob.data); link(o); o.location = (x, y, z); o.rotation_euler = rot if rot else ob.rotation_euler; o.scale = ob.scale
    for mo in ob.modifiers:
        q = o.modifiers.new(mo.name, mo.type)
        for a in ('width', 'segments', 'limit_method', 'angle_limit', 'split_angle', 'keep_sharp', 'weight'):
            if hasattr(mo, a): setattr(q, a, getattr(mo, a))
    return o
def ring(name, R, r, loc, axis, m, n=28, k=None):      # Ring mit wenigen Seiten
    k = k or (8 if r >= 0.02 else 6 if r >= 0.008 else 5); m = mat(m); Z = Vector(axis).normalized(); X = (Vector((0, 0, 1)) if abs(Z.z) < 0.9 else Vector((1, 0, 0))).cross(Z).normalized(); Y = Z.cross(X); L = Vector(loc); bm = bmesh.new(); V = []
    for i in range(n):
        a = i * 2 * PI / n; d = X * math.cos(a) + Y * math.sin(a); V.append([bm.verts.new(L + d * (R + r * math.cos(b * 2 * PI / k)) + Z * r * math.sin(b * 2 * PI / k)) for b in range(k)])
    for i in range(n):
        for b in range(k): bm.faces.new((V[i][b], V[(i + 1) % n][b], V[(i + 1) % n][(b + 1) % k], V[i][(b + 1) % k])).smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); return link(bpy.data.objects.new(name, me))
def bm_ring(name, r0, r1, z0, z1, c, m, n=48):      # flacher Ring mit rechteckigem Querschnitt
    ob = dreh(name, [(r0, z0), (r1, z0), (r1, z1), (r0, z1), (r0, z0)], c[0], c[1], 0, m, n); return ob
def kugel(name, r, x, y, z, m, k=(1, 1, 1), n=16):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(6, n // 2), radius=r); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mat(m))
    for p in me.polygons: p.use_smooth = True
    ob = link(bpy.data.objects.new(name, me)); ob.location = (x, y, z); ob.scale = k; return ob
def cable(a, b, r, m, sag=0.08, n=9, name='Kabel'):
    a, b = Vector(a), Vector(b); return pipe(name, [a.lerp(b, k / n) - Vector((0, 0, sag * 4 * (k / n) * (1 - k / n))) for k in range(n + 1)], r, mat(m), res=1)
def roehre(pts, m, r=0.010, zyk=False, rad=0.0): return pipe('Neonroehre', pts, r, mat(m), rad, res=1, cyclic=zyk)
def strahl(name, loc, rot, sx, sy, watt, farbe='warm'): return area(name, loc, rot, sx, sy, watt, FARBE.get(farbe, WEICH) if isinstance(farbe, str) else farbe)
def zur_wand(loc, sx, sy, watt, farbe='warm', kipp=-75): return strahl('Wandschein', loc, (0, math.radians(kipp), 0), sx, sy, watt, farbe)      # Fläche leuchtet von der Wand in den Raum (kipp −90 waagerecht)
def wandfluter(loc, sx, sy, watt, farbe='warm', hoch=False): return strahl('Wandfluter', loc, (0, math.radians(180 - 25 if hoch else 25), 0), sx, sy, watt, farbe)      # streift die Wand von oben oder unten
def tinte(s, size, o, xd, yd, m, align='LEFT', f=0, sp=1.04, dick=0.0):      # Schrift in der Spielschrift, dick = Tiefe der Buchstaben
    ob = text(s, size, o, xd, yd, mat(m), align, sp=sp); ob.data.font = SCHRIFT[f]; ob.data.resolution_u = 3
    if dick: ob.data.extrude = dick / 2; ob.data.bevel_depth = min(0.0025, size * 0.012); ob.data.bevel_resolution = 0; ob.location = ob.location + Vector(xd).cross(Vector(yd)).normalized() * dick / 2
    return ob
def lettern(s, size, o, xd, yd, m='champ', schein='warm', align='CENTER', ab=0.03, dick=0.018, sp=1.14, watt=0, f=0):      # Metallbuchstaben auf Abstand vor der Wand, dahinter ein Lichtsaum
    Z = Vector(xd).cross(Vector(yd)).normalized(); o = Vector(o); tinte(s, size, o + Z * ab, xd, yd, m, align, f, sp, dick)
    if schein: h = tinte(s, size, o + Z * (ab - 0.012), xd, yd, 'n_' + schein, align, f, sp); h.data.offset = size * 0.018
def neontext(s, size, o, xd, yd, farbe, align='CENTER', f=0, r=None, halter=True, m=None):      # Schrift als gebogene Röhre
    ob = tinte(s, size, o, xd, yd, m or ('n_' + farbe), align, f, 1.12); cu = ob.data; cu.fill_mode = 'NONE'; cu.bevel_depth = r or max(0.005, size * 0.022); cu.bevel_resolution = 1; cu.resolution_u = 3; ob.location = ob.location + Vector(xd).cross(Vector(yd)).normalized() * 0.03; return ob
def pflanze(x, y, z, h, R, m, n=9, breit=1.0, art='schwert'):      # Pflanze: gebogene, längs gefaltete Blätter; 'schwert' schmal und hoch, 'geige' große runde Blätter an Stielen
    V, F = [], []; S = 8
    for k in range(n):
        a = k * 2.39996 + R.uniform(-0.25, 0.25); hh = h * R.uniform(0.62, 1.05); u = Vector((math.cos(a), math.sin(a), 0)); q = Vector((-u.y, u.x, 0))
        if art == 'schwert': aus = hh * R.uniform(0.14, 0.5); br = 0.028 * breit * R.uniform(0.8, 1.2) * (0.6 + h * 0.5); weg = lambda t: u * (0.015 + aus * t ** 2.0) + Vector((0, 0, hh * (t - 0.22 * t ** 3 * (aus / hh) * 2.4))); wb = lambda t: br * (0.55 + 0.75 * math.sin(min(1, t * 1.5) * PI / 2)) * (1 - t ** 4)
        else: aus = hh * R.uniform(0.25, 0.6); br = 0.085 * breit * R.uniform(0.8, 1.2); t0 = 0.55; weg = lambda t: u * (0.01 + aus * t ** 1.5) + Vector((0, 0, hh * (t if t < 0.75 else 0.75 + 0.25 * math.sin((t - 0.75) * 4 * PI / 2) - 0.25 * (t - 0.75)))); wb = lambda t: 0.004 if t < t0 else br * math.sin(min(1.0, (t - t0) / (1 - t0)) ** 0.8 * PI) ** 0.75 + 0.002
        i0 = len(V)
        for i in range(S + 1): t = i / S; c = Vector((x, y, z)) + weg(t); w = wb(t); V += [c + q * w + Vector((0, 0, w * 0.35)), c, c - q * w + Vector((0, 0, w * 0.35))]
        i1 = len(V); V += [Vector(v) - Vector((0, 0, 0.0012)) - u * 0.0008 for v in V[i0:i1]]
        for i in range(S):
            for b in (0, 1): p = i0 + i * 3 + b; F.append((p, p + 3, p + 4, p + 1)); p += i1 - i0; F.append((p, p + 1, p + 4, p + 3))
    return netz('Blatt', V, F, m, 70)
def schraube(x, y, z, axis='X', r=0.006, m='stahl'): return dreh('Schraubenkopf', [(r, 0), (r, 0.0015), (r * 0.8, 0.003), (0, 0.003)], x, y, z, m, 8, axis)
def bogen(cx, cy, r, a0, a1, n=12): return [(cx + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, cy + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1)]
_PIK = [(0, 0.95), (-0.18, 0.62), (-0.55, 0.28), (-0.72, -0.05), (-0.6, -0.36), (-0.3, -0.42), (-0.08, -0.22), (-0.12, -0.55), (-0.3, -0.75), (0.3, -0.75), (0.12, -0.55), (0.08, -0.22), (0.3, -0.42), (0.6, -0.36), (0.72, -0.05), (0.55, 0.28), (0.18, 0.62)]
FORM = {      # Zeichen als Umrisse in Einheiten von −1 bis 1
    'glocke': [[(-0.8, -0.5), (-0.62, -0.3), (-0.52, 0.2)] + bogen(0, 0.25, 0.5, 170, 10, 10) + [(0.52, 0.2), (0.62, -0.3), (0.8, -0.5)], bogen(0, -0.68, 0.14, 0, 330, 10), bogen(0, 0.86, 0.10, 0, 330, 10)],
    'pik': [_PIK], 'herz': [[(0, -0.85), (-0.55, -0.25), (-0.85, 0.2), (-0.75, 0.6), (-0.4, 0.75), (-0.12, 0.6), (0, 0.35), (0.12, 0.6), (0.4, 0.75), (0.75, 0.6), (0.85, 0.2), (0.55, -0.25)]], 'karo': [[(0, 0.9), (0.6, 0), (0, -0.9), (-0.6, 0)]],
    'kreuz': [bogen(0, 0.45, 0.36, -60, 240, 12) + bogen(-0.42, -0.12, 0.36, 60, 330, 12) + [(-0.05, -0.3), (-0.2, -0.8), (0.2, -0.8), (0.05, -0.3)] + bogen(0.42, -0.12, 0.36, 210, 480, 12)],
    'stern': [[(math.sin(i * PI / 5) * (0.95 if i % 2 == 0 else 0.42), math.cos(i * PI / 5) * (0.95 if i % 2 == 0 else 0.42)) for i in range(10)]],
}
def zeichen(name, c, xd, yd, R, m, dick=0.006, linie_=0.0):      # Zeichen als flache Einlage (linie_ = 0) oder als Umriss aus Draht (linie_ = Halbmesser)
    X, Y = Vector(xd).normalized(), Vector(yd).normalized(); Z = X.cross(Y); c = Vector(c)
    for P in FORM[name]:
        Q = [c + X * u * R + Y * v * R for u, v in P]
        if linie_: pipe('Zeichen', [q + Z * linie_ for q in Q], linie_, mat(m), res=1, cyclic=True)
        else: n = len(Q); netz('Zeichen', [q + Z * dick for q in Q] + Q, [tuple(range(n))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], m, glatt=False)
def glocke(x, y, z, r, m='gold', n=36):      # Glocke, z = Unterkante: Schlagring, Taille, Schulter, Krone
    h = r * 1.5; dreh('Glocke', [(r * 0.90, h * 0.02), (r * 0.97, 0), (r * 1.0, h * 0.02), (r * 0.99, h * 0.07), (r * 0.93, h * 0.12), (r * 0.94, h * 0.135), (r * 0.90, h * 0.15), (r * 0.78, h * 0.28), (r * 0.69, h * 0.45), (r * 0.63, h * 0.65), (r * 0.60, h * 0.76), (r * 0.62, h * 0.775), (r * 0.60, h * 0.79), (r * 0.52, h * 0.89), (r * 0.36, h * 0.965), (r * 0.16, h), (0, h)], x, y, z, m, n)
    dreh('Glocke innen', [(r * 0.90, h * 0.02), (r * 0.72, h * 0.28), (r * 0.55, h * 0.7), (0, h * 0.85)][::-1], x, y, z, 'bronze', n); kugel('Kloeppel', r * 0.17, x, y, z - r * 0.02, m, n=14); return z + h
def lampe_ein(x, y, z, watt=0, farbe='warm', r=0.055):      # Einbaustrahler in der Decke, z = Unterkante der Decke: Messingring, tief sitzender Reflektor, Glas
    dreh('Strahlerring', [(r * 0.80, 0.0), (r * 1.18, 0.0), (r * 1.22, -0.004), (r * 1.14, -0.008), (r * 0.86, -0.006), (r * 0.60, 0.035)][::-1], x, y, z, 'champ', 20); zyl('Strahlerglas', r * 0.62, 0.004, x, y, z + 0.033, 'strahler', n=16)
    if watt: strahl('Strahler', (x, y, z - 0.012), (0, 0, 0), r * 1.6, r * 1.6, watt, farbe)
def kette(a, b, m='champ', n=14):      # feine Kette aus Ovalen
    a, b = Vector(a), Vector(b)
    for i in range(n): p = a.lerp(b, (i + 0.5) / n); ring('Kettenglied', (b - a).length / n * 0.55, 0.002, p, (1, 0, 0) if i % 2 else (0, 1, 0), m, 8, 4)
