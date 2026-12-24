# Neon-Baukasten der „Feierabend“ (zweite Fassung, 24.12.2026, docs/kasino.md): Innenräume des Spielschiffs.
# Läuft nach ../huette/hk_kit.py und ../eiswerk/ew_kit.py im selben Namensraum (fe_lauf.py): dasselbe 6-m-Raster, dieselben Wandmaße und
# Anschlüsse ans Spiel, aber eigene Hüllen. Wunsch des Nutzers zur ersten Fassung (Speisesaal eines alten Dampfers): „zu altmodisch. Ich möchte ein
# einladendes, vielfältiges, farbfrohes, Cyberpunk-mäßiges Design, das wirklich zum Spielen einlädt. Gib dir richtig Mühe mit Texturen, Details.“
#   Look    dunkle, glatte Grundflächen (Klavierlack, Lochblech, nasser Asphalt) und darauf Farbe: gebogene Neonröhren, Leuchtwände, Lauflichter,
#           Hologramme. Jeder Ort hat eigene Farben, eigenen Boden und eigene Decke:
#             Promenade      Neonmeile: Straße mit Läden, Automaten, Imbiss, Kabeln, Laternen; je Zelle wechselt die Farbe
#             Markenkasse    Tresorraum in Violett und Gold, Sechsecke
#             Preisschalter  heller Laden in Perlweiß, Türkis und Pink, bunter Terrazzo
#             Spieldeck      Pink, Violett, Cyan; bunter Teppich, Welle aus Lichtstäben an der Decke, Leuchtwand rundum
#             Bar            Tiefsee: blaue Kacheln, Blasensäulen, Sternenhimmel an der Decke
#   Muster  Material mit Angabe „muster“ (Teppich, Sechseckplatten, Stepp, Kacheln …) rechnet das Spiel (src/game/neon.ts); in Blender steht dort nur die
#           mittlere Farbe. Leuchten mit Angabe „neon“ bewegen sich im Spiel (Puls, Lauflicht, Farbwelle, Leuchtwand).
#   Bezug   Wandfläche bei x = −W, Blick nach +x, y entlang der Wand, Füllungen 2,7 m breit bei y = ±1,55 (wie in der Hütte)
import bpy, math, random, json as _js
from mathutils import Vector, Matrix

# ---------- Farben (linear) ----------
PINK, CYAN, VIOL, AMBER, LIME, TURK, ROT = (1.0, 0.045, 0.36), (0.04, 0.62, 1.0), (0.36, 0.09, 1.0), (1.0, 0.42, 0.05), (0.42, 1.0, 0.08), (0.03, 1.0, 0.58), (1.0, 0.10, 0.05)
WEICH = (0.86, 0.78, 1.0)      # neutrales Füll-Licht mit einem Hauch Violett: Gesichter und Farben bleiben lesbar
WARM = SODIUM = ICE = LAMPE = WEICH
FARBE = {'pink': PINK, 'cyan': CYAN, 'viol': VIOL, 'amber': AMBER, 'lime': LIME, 'turk': TURK, 'rot': ROT, 'weiss': (0.92, 0.9, 1.0)}
def zusatz(m, **kw): d = _js.loads(m['bk']); d.update(kw); m['bk'] = _js.dumps(d); return m
def lit(name, col, metal, rough, muster=None, **kw):
    m = mk(name, col, metal, rough, **kw); return zusatz(m, muster=muster) if muster else m
def glow(name, col, es, modus, g=1.0, **kw):      # Leuchte: es = Stärke beim Backen, g = Stärke im Spiel, modus = Bewegung im Spiel (neon.ts)
    m = mk(name, col, 0, 0.3, var=0, rvar=0, emit=col, es=es, grime=False); return zusatz(m, neon=dict(m=modus, g=g, **kw))
SCHRIFT = [bpy.data.fonts.load(os.path.abspath(os.path.join(HERE, '..', '..', '..', 'public', 'fonts', f + '.woff2'))) for f in ('saira-condensed-latin-700-normal', 'rajdhani-latin-700-normal')]
M.update(
    lack=lit('Klavierlack', (0.012, 0.012, 0.020), 0.15, 0.11, var=0.25, rvar=0.07, scale=2.0, grime=False),
    anthra=lit('Anthrazit', (0.030, 0.031, 0.042), 0.55, 0.4, var=0.2, bump=0.2, wear=0.55, streak=0.2),
    graphit=lit('Graphit', (0.060, 0.062, 0.080), 0.5, 0.36, var=0.18, bump=0.2, wear=0.7),
    chrom=lit('Chrom', (0.25, 0.25, 0.32), 1.0, 0.14, var=0.12, rvar=0.06, grime=False), gold=lit('Neongold', (0.44, 0.20, 0.035), 1.0, 0.17, var=0.2, rvar=0.06, grime=False), chromv=lit('Chrom violett', (0.25, 0.11, 0.46), 1.0, 0.16, var=0.12, rvar=0.06, grime=False),
    loch=lit('Lochblech', (0.045, 0.046, 0.060), 0.75, 0.38, dict(t='loch', s=26.0, c2=[0.004, 0.004, 0.007]), var=0.15, wear=0.4),
    welle=lit('Rippenblech', (0.050, 0.050, 0.070), 0.7, 0.34, dict(t='rippe', s=9.0, c2=[0.02, 0.02, 0.03], h=0.9), var=0.15),
    perl=lit('Perllack', (0.52, 0.50, 0.58), 0.05, 0.2, var=0.08, rvar=0.06, scale=1.4, grime=False), perl2=lit('Perllack rosa', (0.60, 0.30, 0.42), 0.05, 0.22, var=0.08, rvar=0.06, scale=1.4, grime=False),
    lpink=lit('Lack pink', (0.42, 0.014, 0.14), 0.2, 0.2, var=0.15, rvar=0.08, wear=0.4), lcyan=lit('Lack cyan', (0.010, 0.17, 0.26), 0.2, 0.2, var=0.15, rvar=0.08, wear=0.4), lviol=lit('Lack violett', (0.095, 0.022, 0.30), 0.2, 0.2, var=0.15, rvar=0.08, wear=0.4),
    lamber=lit('Lack bernstein', (0.50, 0.17, 0.014), 0.2, 0.22, var=0.15, rvar=0.08, wear=0.4), lturk=lit('Lack tuerkis', (0.010, 0.24, 0.17), 0.2, 0.2, var=0.15, rvar=0.08, wear=0.4), lrot=lit('Lack feuer', (0.40, 0.030, 0.014), 0.2, 0.22, var=0.15, rvar=0.08, wear=0.5),
    stviol=lit('Stepp violett', (0.080, 0.026, 0.20), 0.0, 0.36, dict(t='stepp', s=5.2, c2=[0.020, 0.006, 0.06], h=1.0), var=0.12, bump=0.25, bscale=150.0),
    stpink=lit('Stepp pink', (0.26, 0.016, 0.10), 0.0, 0.36, dict(t='stepp', s=5.2, c2=[0.07, 0.004, 0.03], h=1.0), var=0.12, bump=0.25, bscale=150.0),
    stpetrol=lit('Stepp petrol', (0.010, 0.095, 0.13), 0.0, 0.36, dict(t='stepp', s=5.2, c2=[0.003, 0.025, 0.035], h=1.0), var=0.12, bump=0.25, bscale=150.0),
    ledv=lit('Polster violett', (0.10, 0.030, 0.26), 0.0, 0.4, var=0.2, bump=0.35, bscale=120.0), ledp=lit('Polster pink', (0.34, 0.018, 0.12), 0.0, 0.4, var=0.2, bump=0.35, bscale=120.0), ledt=lit('Polster tuerkis', (0.010, 0.16, 0.17), 0.0, 0.4, var=0.2, bump=0.35, bscale=120.0), leda=lit('Polster orange', (0.42, 0.12, 0.012), 0.0, 0.4, var=0.2, bump=0.35, bscale=120.0),
    strasse=lit('Strasse nass', (0.030, 0.031, 0.040), 0.1, 0.2, dict(t='hex', s=1.35, c2=[0.008, 0.008, 0.012], h=0.5, pf=1.0), var=0.3, rvar=0.16, scale=2.2, bump=0.3, bscale=90.0),
    teppich=lit('Teppich Neon', (0.042, 0.015, 0.066), 0.0, 0.92, dict(t='truchet', s=1.7, c2=[0.155, 0.007, 0.075], c3=[0.005, 0.066, 0.11], c4=[0.155, 0.052, 0.007], c0=[0.010, 0.005, 0.027]), var=0.3, rvar=0.03, scale=1.1, bump=0.5, bscale=320.0),
    goldhex=lit('Tresorboden', (0.028, 0.018, 0.045), 0.2, 0.14, dict(t='hexgold', s=1.25, c2=[0.34, 0.155, 0.028], h=0.3), var=0.25, rvar=0.06, scale=2.0, grime=False),
    terrazzo=lit('Terrazzo bunt', (0.42, 0.41, 0.46), 0.0, 0.2, dict(t='terrazzo', s=9.0, c2=[0.62, 0.05, 0.24], c3=[0.02, 0.36, 0.40], c4=[0.66, 0.30, 0.04]), var=0.06, rvar=0.06, scale=1.5, grime=False),
    schuppe=lit('Schuppenboden', (0.006, 0.024, 0.050), 0.35, 0.12, dict(t='schuppe', s=3.6, c2=[0.006, 0.070, 0.095], c3=[0.022, 0.014, 0.085], h=0.5), var=0.2, rvar=0.08, scale=2.0, grime=False),
    kachel=lit('Kachel blau', (0.010, 0.085, 0.16), 0.05, 0.16, dict(t='kachel', s=11.0, c2=[0.004, 0.012, 0.022], c3=[0.02, 0.18, 0.20], h=0.8), var=0.15, rvar=0.08, grime=False),
    kachelp=lit('Kachel pink', (0.30, 0.03, 0.12), 0.05, 0.18, dict(t='kachel', s=11.0, c2=[0.03, 0.008, 0.02], c3=[0.42, 0.10, 0.05], h=0.8), var=0.15, rvar=0.08, grime=False),
    filzv=lit('Filz violett', (0.075, 0.018, 0.21), 0.0, 0.95, var=0.12, rvar=0.03, scale=3.0, bump=0.4, bscale=380.0), filzp=lit('Filz pink', (0.23, 0.010, 0.085), 0.0, 0.95, var=0.12, rvar=0.03, scale=3.0, bump=0.4, bscale=380.0), filzt=lit('Filz tuerkis', (0.006, 0.115, 0.105), 0.0, 0.95, var=0.12, rvar=0.03, scale=3.0, bump=0.4, bscale=380.0),
    rollo=lit('Rolltor', (0.075, 0.078, 0.095), 0.6, 0.42, dict(t='rippe', s=7.0, c2=[0.03, 0.03, 0.04], h=1.0, q=1.0), var=0.25, streak=0.45, wear=0.4),
    plak1=lit('Plakat pink', (0.55, 0.03, 0.2), 0.0, 0.6, var=0.2, grime=False), plak2=lit('Plakat gelb', (0.66, 0.36, 0.03), 0.0, 0.6, var=0.2, grime=False), plak3=lit('Plakat blau', (0.02, 0.14, 0.42), 0.0, 0.6, var=0.2, grime=False), plak4=lit('Plakat creme', (0.6, 0.55, 0.45), 0.0, 0.6, var=0.2, grime=False),
    porz=lit('Kartenweiss', (0.62, 0.60, 0.62), 0.0, 0.25, var=0.06, grime=False), sand=lit('Aquariumkies', (0.30, 0.24, 0.30), 0.0, 0.8, var=0.4, scale=20.0, bump=0.6, bscale=60.0, grime=False),
    kabel=lit('Kabelmantel', (0.012, 0.012, 0.014), 0.0, 0.5, var=0.1), markise=stripes('Markise', (0.55, 0.05, 0.20), (0.52, 0.48, 0.52), 1.6, direction='X'),
    txtn=lit('Schrift schwarz', (0.012, 0.010, 0.02), 0.0, 0.5, var=0.1, grime=False), txtp=lit('Schrift perl', (0.75, 0.72, 0.80), 0.0, 0.5, var=0.1, grime=False),
)
for k, c in FARBE.items():
    M['n_' + k] = glow('Neon ' + k, c, 7.0, 'roehre', 1.0); M['f_' + k] = glow('Flaeche ' + k, c, 1.1, 'flaeche', 0.75); M['s_' + k] = glow('Schwach ' + k, c, 0.35, 'flaeche', 0.26)
    M['l_' + k] = glow('Lauf ' + k, c, 3.0, 'lauf', 1.0); M['p_' + k] = glow('Puls ' + k, c, 5.0, 'puls', 1.0)
M.update(n_defekt=glow('Neon defekt', PINK, 5.0, 'flacker', 1.0), regen=glow('Farbwelle', (0.55, 0.25, 0.95), 2.4, 'welle', 1.0), staebe=glow('Lichtstab', (0.6, 0.22, 0.9), 1.3, 'staebe', 0.9), sternp=glow('Sternpunkt', (0.75, 0.85, 1.0), 2.0, 'stern', 1.3),
    led_fluss=glow('Leuchtwand Fluss', (0.55, 0.16, 0.75), 0.9, 'fluss', 0.55), led_regen=glow('Leuchtwand Regen', (0.08, 0.5, 0.6), 0.6, 'regen', 0.75), led_balken=glow('Leuchtwand Balken', (0.65, 0.18, 0.5), 0.7, 'balken', 0.8, z0=1.0, h=2.0), led_tunnel=glow('Leuchtwand Ringe', (0.6, 0.3, 0.6), 0.8, 'ringe', 0.7), wasser=glow('Blasenwasser', (0.06, 0.55, 0.85), 0.9, 'blasen', 0.55))
M.update(blatt=lit('Blattgruen', (0.13, 0.36, 0.08), 0.0, 0.42, var=0.4, rvar=0.12, scale=8.0, bump=0.3, bscale=60.0, grime=False), blatt2=lit('Blattgruen hell', (0.27, 0.54, 0.12), 0.0, 0.4, var=0.4, rvar=0.12, scale=8.0, grime=False))
# geerbte Namen (Kartentisch, Löschposten, Pflanzen) im neuen Look
M.update(oxid=M['graphit'], oxid2=M['anthra'], petrol=M['lviol'], petrol2=M['lcyan'], holz=M['graphit'], hwand=M['anthra'], hwand2=M['graphit'], hwand3=M['lack'], brass=M['chrom'], brass2=M['chromv'], e_sod=M['f_weiss'], e_sod2=M['f_viol'], e_schrift=M['n_pink'])
M['schirm'] = stripes('Bildschirm neon', (0.20, 0.75, 1.0), (0.05, 0.01, 0.10), 30, emit=0.8, direction='Z', duty=0.4)
if 'sterne' not in M:      # Blick ins All: im Spiel ein eigener Himmel (deck.ts, ausblickMat)
    _au = bpy.data.materials.new('Ausblick'); _au.use_nodes = True; M['ausblick'] = _au
    _b = next(n for n in _au.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); _b.inputs['Base Color'].default_value = (0.004, 0.005, 0.01, 1)
M['lk1'] = lit('Muster Salonrot', (0.30, 0.024, 0.032), 0.35, 0.28, var=0.1, grime=False); M['lk2'] = lit('Muster Nachtblau', (0.026, 0.05, 0.145), 0.35, 0.28, var=0.1, grime=False)

H_GANG = 4.3         # Gangdecke
H_SAAL = 5.9         # Saaldecke
SPOTFARBE = {}

# =====================================================================================
# Helfer: Neon
# =====================================================================================
def ring(name, R, r, loc, axis, m, n=28):      # sparsamer Ring (die Kreise des Baukastens haben zu viele Seiten für so viele Leuchtringe)
    k = 5 if r >= 0.015 else 4; Z = Vector(axis).normalized(); X = (Vector((0, 0, 1)) if abs(Z.z) < 0.9 else Vector((1, 0, 0))).cross(Z).normalized(); Y = Z.cross(X); L = Vector(loc); n = max(10, int(n * 0.7) if R < 0.3 else int(n * 0.85)); bm = bmesh.new(); V = []
    for i in range(n):
        a = i * 2 * PI / n; d = X * math.cos(a) + Y * math.sin(a); V.append([bm.verts.new(L + d * (R + r * math.cos(b * 2 * PI / k)) + Z * r * math.sin(b * 2 * PI / k)) for b in range(k)])
    for i in range(n):
        for b in range(k): bm.faces.new((V[i][b], V[(i + 1) % n][b], V[(i + 1) % n][(b + 1) % k], V[i][(b + 1) % k])).smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); return link(bpy.data.objects.new(name, me))
def cable(a, b, r, m, sag=0.08, n=9, name='Kabel'):
    a, b = Vector(a), Vector(b); return pipe(name, [a.lerp(b, k / n) - Vector((0, 0, sag * 4 * (k / n) * (1 - k / n))) for k in range(n + 1)], r, m, res=0)
def strahl(name, loc, rot, sx, sy, watt, farbe): return area(name, loc, rot, sx, sy, watt, FARBE.get(farbe, WEICH) if isinstance(farbe, str) else farbe)
def zur_wand(loc, sx, sy, watt, farbe, kipp=-75): return strahl('Wandschein', loc, (0, math.radians(kipp), 0), sx, sy, watt, farbe)      # Fläche leuchtet von der Wand in den Raum
def roehre(pts, m, r=0.013, zyk=False, rad=0.0): return pipe('Neonroehre', pts, r, M[m] if isinstance(m, str) else m, rad, res=1, cyclic=zyk)
def tinte(s, size, o, xd, yd, m, align='LEFT', f=0, sp=1.04):      # flache Schrift in der Spielschrift
    ob = text(s, size, o, xd, yd, M[m] if isinstance(m, str) else m, align, sp=sp); ob.data.font = SCHRIFT[f]; ob.data.resolution_u = 2; return ob
def neontext(s, size, o, xd, yd, farbe, align='CENTER', f=0, r=None, grund=True, m=None):      # Schrift als gebogene Röhre, dahinter schwach leuchtende Fläche
    ob = tinte(s, size, o, xd, yd, m or ('n_' + farbe), align, f, 1.12); cu = ob.data; cu.fill_mode = 'NONE'; cu.bevel_depth = r or max(0.006, size * 0.026); cu.bevel_resolution = 0; cu.resolution_u = 2
    Z = Vector(xd).cross(Vector(yd)).normalized(); ob.location = ob.location + Z * 0.02
    if grund: tinte(s, size, o, xd, yd, 's_' + farbe, align, f, 1.12)
    return ob
def bogen(cx, cy, r, a0, a1, n=12): return [(cx + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, cy + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1)]
def _pik(k=1.0): return [(0, 0.95)] + [(-0.18, 0.62), (-0.55, 0.28), (-0.72, -0.05), (-0.6, -0.36), (-0.3, -0.42), (-0.08, -0.22), (-0.12, -0.55), (-0.3, -0.75), (0.3, -0.75), (0.12, -0.55), (0.08, -0.22), (0.3, -0.42), (0.6, -0.36), (0.72, -0.05), (0.55, 0.28), (0.18, 0.62)]
FORM = {      # Zeichen aus Röhren in Einheiten von −1 bis 1: (Farbe, geschlossen, Punkte)
    'glocke': [('amber', True, [(-0.8, -0.5), (-0.62, -0.3), (-0.52, 0.2)] + bogen(0, 0.25, 0.5, 170, 10, 8) + [(0.52, 0.2), (0.62, -0.3), (0.8, -0.5)]), ('pink', True, bogen(0, -0.68, 0.14, 0, 330, 8)), ('amber', False, bogen(0, 0.84, 0.1, -40, 220, 6)), ('cyan', False, bogen(0, 0, 1.0, 20, 60, 5)), ('cyan', False, bogen(0, 0, 1.0, 120, 160, 5))],
    'pik': [('cyan', True, _pik())],
    'herz': [('pink', True, [(0, -0.85), (-0.55, -0.25), (-0.85, 0.2), (-0.75, 0.6), (-0.4, 0.75), (-0.12, 0.6), (0, 0.35), (0.12, 0.6), (0.4, 0.75), (0.75, 0.6), (0.85, 0.2), (0.55, -0.25)])],
    'karo': [('rot', True, [(0, 0.9), (0.6, 0), (0, -0.9), (-0.6, 0)]), ('rot', True, [(0, 0.55), (0.36, 0), (0, -0.55), (-0.36, 0)])],
    'kreuz': [('lime', True, bogen(0, 0.45, 0.36, -60, 240, 10) + bogen(-0.42, -0.12, 0.36, 60, 330, 10) + [(-0.05, -0.3), (-0.2, -0.8), (0.2, -0.8), (0.05, -0.3)] + bogen(0.42, -0.12, 0.36, 210, 480, 10))],
    'wuerfel': [('turk', True, [(-0.7, -0.35), (0, -0.75), (0.7, -0.35), (0.7, 0.4), (0, 0.8), (-0.7, 0.4)]), ('turk', False, [(-0.7, 0.4), (0, 0.02), (0.7, 0.4)]), ('turk', False, [(0, 0.02), (0, -0.75)]), ('weiss', True, bogen(0, 0.42, 0.1, 0, 330, 7)), ('weiss', True, bogen(-0.5, 0.0, 0.08, 0, 330, 7)), ('weiss', True, bogen(-0.2, -0.38, 0.08, 0, 330, 7)), ('weiss', True, bogen(0.36, -0.2, 0.09, 0, 330, 7))],
    'becher': [('turk', True, [(-0.6, 0.35), (0.6, 0.35), (0.12, -0.25), (0.05, -0.78), (0.42, -0.85), (-0.42, -0.85), (-0.05, -0.78), (-0.12, -0.25)]), ('pink', False, [(0.1, 0.1), (0.5, 0.95)]), ('amber', True, bogen(-0.42, 0.5, 0.2, 0, 330, 9)), ('cyan', False, [(-0.38, 0.12), (0.38, 0.12)])],
    'rakete': [('cyan', True, [(0, 1.0), (0.24, 0.6), (0.3, 0.1), (0.26, -0.4), (-0.26, -0.4), (-0.3, 0.1), (-0.24, 0.6)]), ('pink', False, [(0.29, -0.05), (0.62, -0.5), (0.26, -0.4)]), ('pink', False, [(-0.29, -0.05), (-0.62, -0.5), (-0.26, -0.4)]), ('weiss', True, bogen(0, 0.3, 0.12, 0, 330, 8)), ('amber', False, [(-0.16, -0.5), (0, -1.0), (0.16, -0.5)])],
    'planet': [('viol', True, bogen(0, 0, 0.55, 0, 345, 20)), ('amber', True, [(math.cos(a * PI / 12) * 1.0, math.sin(a * PI / 12) * 0.24 + math.cos(a * PI / 12) * 0.3) for a in range(24)])],
    'blitz': [('amber', True, [(0.15, 0.95), (-0.45, 0.05), (-0.05, 0.05), (-0.2, -0.95), (0.5, 0.15), (0.08, 0.15)])],
    'stern': [('amber', True, [(math.sin(i * PI / 5) * (0.95 if i % 2 == 0 else 0.42), math.cos(i * PI / 5) * (0.95 if i % 2 == 0 else 0.42)) for i in range(10)])],
    'schale': [('rot', True, [(-0.8, 0.0)] + bogen(0, 0.0, 0.8, 190, 350, 12) + [(0.8, 0.0)]), ('amber', False, [(-0.55, 0.12), (-0.4, 0.32), (-0.25, 0.12), (-0.1, 0.32), (0.05, 0.12), (0.2, 0.32), (0.35, 0.12), (0.5, 0.32)]), ('weiss', False, [(0.1, 0.35), (0.75, 1.0)]), ('weiss', False, [(0.3, 0.3), (0.92, 0.86)]), ('cyan', False, [(-0.4, 0.5), (-0.5, 0.65), (-0.38, 0.8), (-0.48, 0.95)])],
    'palme': [('lime', False, [(0, 0.3), (-0.4, 0.7), (-0.85, 0.5)]), ('lime', False, [(0, 0.3), (0.4, 0.75), (0.85, 0.55)]), ('lime', False, [(0, 0.3), (-0.5, 0.35), (-0.75, 0.0)]), ('lime', False, [(0, 0.3), (0.5, 0.35), (0.75, 0.05)]), ('lime', False, [(0, 0.3), (0.0, 0.7), (0.15, 0.95)]), ('pink', False, [(0, 0.3), (-0.08, -0.2), (0.05, -0.85)]), ('cyan', False, [(-0.7, -0.85), (-0.4, -0.75), (-0.1, -0.85), (0.2, -0.75), (0.5, -0.85), (0.8, -0.75)])],
    'fisch': [('turk', True, [(-0.85, 0.0), (-0.45, 0.38), (0.1, 0.42), (0.45, 0.08), (0.9, 0.4), (0.78, 0.0), (0.9, -0.4), (0.45, -0.08), (0.1, -0.42), (-0.45, -0.38)]), ('pink', True, bogen(-0.5, 0.08, 0.08, 0, 330, 6)), ('viol', False, bogen(-0.35, 0.0, 0.3, -60, 60, 6))],
    'auge': [('viol', True, [(-0.95, 0.0), (-0.5, 0.45), (0, 0.58), (0.5, 0.45), (0.95, 0.0), (0.5, -0.45), (0, -0.58), (-0.5, -0.45)]), ('cyan', True, bogen(0, 0, 0.36, 0, 340, 16)), ('pink', True, bogen(0, 0, 0.14, 0, 330, 8))],
}
def form(name, c, xd, yd, R, r=None, ab=0.05):      # Zeichen in der Ebene (xd, yd) um den Punkt c
    X, Y = Vector(xd).normalized(), Vector(yd).normalized(); Z = X.cross(Y); c = Vector(c) + Z * ab; r = r or max(0.008, R * 0.03)
    for (fa, zu, P) in FORM[name]: roehre([c + X * u * R + Y * v * R for u, v in P], 'n_' + fa, r, zu)
    for q in (-0.5, 0.5): cyl_z(c + X * q * R, Z, ab)
def cyl_z(p, Z, ln):      # Halter einer Neonröhre (kurzer Stift zur Wand)
    pipe('Neonhalter', [p - Z * ln, p], 0.005, M['chrom'], res=0)
def plant(x, y, z, h, R, m, n=5):      # Pflanze aus gebogenen, gefalteten Blättern, die zur Spitze schmal werden
    bm = bmesh.new()
    for k in range(int(n * 1.5)):
        a = k * 2.4 + R.uniform(-0.3, 0.3); hh = h * R.uniform(0.65, 1.05); aus = hh * R.uniform(0.25, 0.75); br = max(0.011, min(0.045, h * 0.045)) * R.uniform(0.8, 1.2); u = Vector((math.cos(a), math.sin(a), 0)); q = Vector((-u.y, u.x, 0)); V = []
        for i in range(6):
            t = i / 5; c = Vector((x, y, z)) + u * (aus * t ** 1.7 + 0.01) + Vector((0, 0, hh * (math.sin(t * 1.9) / 0.95 if t < 0.85 else 0.97 - 0.5 * (t - 0.8)))); w = br * (0.45 + 1.1 * math.sin(min(1.0, t * 1.25) * PI * 0.5)) * (1 - t ** 3) + 0.001
            V.append([bm.verts.new(c + q * w + Vector((0, 0, w * 0.5))), bm.verts.new(c), bm.verts.new(c - q * w + Vector((0, 0, w * 0.5)))])
        for i in range(5):
            for b in (0, 1): f = bm.faces.new((V[i][b], V[i + 1][b], V[i + 1][b + 1], V[i][b + 1])); f.smooth = True; bm.faces.new([bm.verts.new(v.co - Vector((0, 0, 0.0015))) for v in reversed(f.verts)]).smooth = True
    me = bpy.data.meshes.new('Blatt'); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(m); return link(bpy.data.objects.new('Blatt', me))
def dose(x, y, z, r, h, m): cyl('Dose', r, h, x, y, z, m, 'Z', n=14, bev=0); [cyl('Dosenrand', r * 0.94, 0.012, x, y, z + sg * (h / 2 + 0.005), M['chrom'], 'Z', n=14, bev=0) for sg in (-1, 1)]; cyl('Banderole', r * 1.012, h * 0.3, x, y, z, M['porz'], 'Z', n=14, bev=0)
def leuchtkasten(y, z, w, h, m='f_pink', tief=0.12, x=None, rahmen_='anthra'):      # Kasten an der Wand mit leuchtender Front
    x = X0 if x is None else x; box('Kasten', tief, w, h, x + tief / 2, y, z, M[rahmen_], 0.012); box('Kastenfront', 0.008, w - 0.06, h - 0.06, x + tief + 0.004, y, z, M[m] if isinstance(m, str) else m, 0)
def led_linie(y0, y1, z, m, x=None, b=0.018): x = -W + 0.02 if x is None else x; box('LED-Linie', 0.014, y1 - y0, b, x, (y0 + y1) / 2, z, M[m], 0)
def led_senk(y, z0, z1, m, x=None, b=0.018): x = -W + 0.02 if x is None else x; box('LED-Linie', 0.014, b, z1 - z0, x, y, (z0 + z1) / 2, M[m], 0)
def rahmen(y, z, w, h, m='chrom', d=0.03, b=0.03, x=None):
    x = (X0 if x is None else x) + d / 2 + 0.005
    for sg in (-1, 1): box('Rahmen', d, w + b * 2, b, x, y, z + sg * (h / 2 + b / 2), M[m], 0.006); box('Rahmen', d, b, h, x, y + sg * (w / 2 + b / 2), z, M[m], 0.006)
def kabelbund(y0, y1, z, n=5, seed=1):      # Kabel mit Durchhang entlang der Wand
    R = random.Random(seed)
    for i in range(n): cable((-W + 0.07 + i * 0.035, y0, z + R.uniform(-0.05, 0.05)), (-W + 0.07 + i * 0.035, y1, z + R.uniform(-0.05, 0.05)), R.uniform(0.008, 0.017), M[('kabel', 'kabel', 'lpink', 'lcyan', 'kabel')[i % 5]], sag=R.uniform(0.03, 0.14), n=10)

# =====================================================================================
# Türen, Ecken (alle Räume)
# =====================================================================================
TUERFARBE = {'gang0': ('pink', 'cyan'), 'gang1': ('viol', 'turk'), 'gang2': ('cyan', 'amber'), 'raumK': ('amber', 'viol'), 'raumV': ('turk', 'pink'), 'raumS': ('pink', 'cyan'), 'raumB': ('cyan', 'turk')}
ART = ['gang0']
def rahmen_tuer(h_ob):      # Wand mit Türöffnung 3,2 × 3,4 m: Portal aus Chrom mit doppelter Neonröhre
    hw, hh = DOOR_W / 2, DOOR_H; fa, fb = TUERFARBE[ART[0]]; hell = ART[0] == 'raumV'; g = 'perl' if hell else 'lack'
    for sy in (-1, 1):
        a, b = (hw, HALF) if sy > 0 else (-HALF, -hw); yc = (a + b) / 2
        box('Wandgrund', 0.05, b - a, h_ob, -W - 0.015, yc, h_ob / 2, M[g], 0)
        prism('Laibung', [(sy * hw, 0.0), (sy * (hw + 0.05), 0.0), (sy * (hw + 0.05), hh), (sy * hw, hh)], -HALF, -W, M['welle'], 'X', 0)
        box('Portal', 0.16, 0.34, hh + 0.3, -W + 0.08, sy * (hw + 0.17), (hh + 0.3) / 2, M['anthra'], 0.02); box('Portalkante', 0.18, 0.03, hh + 0.02, -W + 0.09, sy * (hw + 0.015), hh / 2, M['chrom'], 0.006)
        roehre([(-W + 0.18, sy * (hw + 0.12), 0.12), (-W + 0.18, sy * (hw + 0.12), hh + 0.12), (-W + 0.18, 0, hh + 0.12)], 'n_' + fa, 0.014, rad=0.1); roehre([(-W + 0.18, sy * (hw + 0.22), 0.12), (-W + 0.18, sy * (hw + 0.22), hh + 0.22), (-W + 0.18, 0, hh + 0.22)], 'n_' + fb, 0.01, rad=0.14)
        for z in (0.9, 2.3): box('Roehrenklemme', 0.03, 0.16, 0.025, -W + 0.17, sy * (hw + 0.17), z, M['chrom'], 0.004)
        zur_wand((-W + 0.24, sy * (hw + 0.17), 1.8), 2.8, 0.1, 9, fa)
        for z in (0.5, 1.0, 1.5): box('Laibungslicht', 0.36, 0.012, 0.02, -(HALF + W) / 2, sy * (hw - 0.007), z * 1.9, M['l_' + fb], 0)
    box('Sturz', HALF - W, DOOR_W + 0.1, h_ob - hh, -(HALF + W) / 2, 0, (hh + h_ob) / 2, M['anthra'], 0); box('Wandgrund', 0.05, DOOR_W, h_ob - hh, -W - 0.015, 0, (hh + h_ob) / 2, M[g], 0)
    box('Portal', 0.16, DOOR_W + 0.68, 0.3, -W + 0.08, 0, hh + 0.15, M['anthra'], 0.02)
    box('Tuerschild', 0.1, 2.5, 0.52, -W + 0.12, 0, hh + 0.62, M['lack'], 0.02); rahmen(0, hh + 0.62, 2.5, 0.52, 'chrom', 0.12, 0.02, -W + 0.06)
    zur_wand((-W + 0.4, 0, hh + 0.6), 0.4, 2.3, 10, fa, -60)
    box('Schwelle', HALF - W + 0.1, DOOR_W, 0.02, -(HALF + W) / 2, 0, 0.01, M['graphit'], 0)
    for dx in (0.05, 0.6): box('Schwellenlicht', 0.03, DOOR_W, 0.024, -W + 0.03 - dx, 0, 0.012, M['l_' + fa], 0)
    box('Durchgangslampe', 0.3, 2.4, 0.02, -(HALF + W) / 2, 0, hh - 0.01, M['f_' + fa], 0); strahl('Durchgangslicht', (-(HALF + W) / 2, 0, hh - 0.06), (0, 0, 0), 0.4, 2.2, 22, fa)
def door_frame(closed, sign_text=''): rahmen_tuer(H_GANG + 0.1)
def corner_pillar():      # Innenecke der Promenade: schwarzer Pfeiler mit umlaufendem Leuchtband
    s = HALF - W + 0.05; c = -HALF + s / 2; fa, fb = TUERFARBE[ART[0]]
    box('Ecksaeule', s, s, H_GANG + 0.1, c, c, H_GANG / 2, M['lack'], 0.03); box('Eckfuss', s + 0.05, s + 0.05, 0.16, c, c, 0.08, M['graphit'], 0.012)
    for z, m in ((0.9, 'l_' + fa), (1.02, 'l_' + fb), (3.0, 'l_' + fa), (3.12, 'l_' + fb)): box('Eckband', s + 0.012, s + 0.012, 0.03, c, c, z, M[m], 0)

# =====================================================================================
# Neonmeile (Promenade)
# =====================================================================================
def rinne(m, y0=-HALF, y1=HALF): box('Bodenrinne', 0.07, y1 - y0, 0.012, -W + 0.42, (y0 + y1) / 2, 0.006, M['chrom'], 0); box('Bodenlicht', 0.035, y1 - y0, 0.016, -W + 0.42, (y0 + y1) / 2, 0.008, M[m], 0)
def gang_wall(seed):
    fa, fb = TUERFARBE[ART[0]]; v = int(ART[0][-1])
    box('Wandgrund', 0.05, CELL, H_GANG + 0.1, -W - 0.015, 0, H_GANG / 2, M['anthra'], 0)
    box('Sockelblech', 0.05, CELL, 0.34, -W + 0.02, 0, 0.17, M['loch'], 0.006); led_linie(-HALF, HALF, 0.36, 'l_' + fa, -W + 0.045, 0.02)
    for y in (-1.55, 1.55): box('Wandtafel', 0.02, 2.66, 2.7, -W + 0.012, y, 1.72, M[('kachelp', 'kachel', 'lack')[(v + seed) % 3]], 0.004)
    # Lisene in der Mitte mit senkrechtem Doppelrohr und Klemmkasten
    box('Lisene', 0.2, 0.3, H_GANG, -W + 0.1, 0, H_GANG / 2, M['graphit'], 0.02); box('Lisenenblende', 0.02, 0.16, 2.5, -W + 0.205, 0, 1.75, M['loch'], 0.004)
    for sg in (-1, 1): roehre([(-W + 0.225, sg * 0.1, 0.5), (-W + 0.225, sg * 0.1, 3.05)], 'n_' + (fa if sg < 0 else fb), 0.012)
    for z in (0.75, 1.75, 2.8): box('Roehrenklemme', 0.03, 0.26, 0.03, -W + 0.22, 0, z, M['chrom'], 0.004)
    # Band aus Leuchtkästen über den Läden, darüber Rohre und Kabel
    box('Schildtraeger', 0.16, CELL, 0.06, -W + 0.08, 0, 3.1, M['graphit'], 0.008); R = random.Random(seed * 7 + v)
    y = -2.9
    for w in ((1.15, 0.75, 0.95), (0.85, 1.25, 0.75))[seed % 2]:
        fc = R.choice([fa, fb, 'viol', 'amber', 'turk']); leuchtkasten(y + w / 2, 3.42, w - 0.05, 0.5, 's_' + fc, 0.13); 
        for q in range(R.randint(2, 4)): box('Schildstrich', 0.006, R.uniform(0.12, w - 0.35), 0.035, -W + 0.142, y + w / 2 + R.uniform(-0.08, 0.08), 3.3 + q * 0.085, M['n_' + (fc if q else 'weiss')], 0)
        y += w
    leuchtkasten(1.62, 3.42, 2.55, 0.5, 's_' + fa, 0.13); neontext(('NEONMEILE', 'FEIERABEND', 'GLÜCK AUF')[(v + seed) % 3], 0.34, (-W + 0.14, 1.62, 3.31), LEFT_X, LEFT_Y, fb, grund=False)
    kabelbund(-HALF, HALF, 3.95, 5, seed + v); pipe('Leitung', [(-W + 0.2, -HALF, 4.1), (-W + 0.2, HALF, 4.1)], 0.06, M['graphit'], res=3); pipe('Leitung', [(-W + 0.34, -HALF, 4.13), (-W + 0.34, HALF, 4.13)], 0.035, M['chromv'], res=2)
    zur_wand((-W + 0.3, -1.5, 3.0), 0.5, 2.4, 26, fa, -50); zur_wand((-W + 0.3, 1.5, 3.0), 0.5, 2.4, 26, fb, -50)
    streak((-W + 0.03, -2.4 + (seed % 3) * 1.6, 3.0), LEFT_X, LEFT_Y, 0.6, 1.8, 'spur')
def boden_grund(m): box('Unterboden', CELL, CELL, 0.4, 0, 0, -0.2, M[m], 0)
def gang_ceiling(ns, st):
    fa, fb = TUERFARBE[ART[0]]; v = int(ART[0][-1]); box('Decke', CELL, CELL, 0.06, 0, 0, H_GANG + 0.13, M['lack'], 0); prev = REC[0]; REC[0] = []
    # alles im Bezug „Gang läuft entlang y“: Lichtbogen aus drei Röhren in der Zellmitte, Laternen, Kabel mit Lämpchen
    b = W - 0.24
    for (dy, m, rr) in ((-0.16, 'n_' + fa, 0.016), (0.0, 'regen', 0.024), (0.16, 'n_' + fb, 0.016)): roehre([(-b, dy, 3.2), (-b, dy, 3.72), (-b + 0.5, dy, 4.06), (b - 0.5, dy, 4.06), (b, dy, 3.72), (b, dy, 3.2)], m, rr)
    box('Bogentraeger', 2 * b - 0.9, 0.46, 0.05, 0, 0, 4.13, M['graphit'], 0.012)
    for sg in (-1, 1): box('Bogentraeger', 0.78, 0.46, 0.05, sg * (b - 0.2), 0, 3.96, M['graphit'], 0.012, (0, sg * math.radians(34), 0))
    for y in (-1.5, 1.5):
        for x in (-1.2, 0.0, 1.2): box('Deckenrost', 1.0, 2.0, 0.03, x, y, 4.2, M['loch'], 0.004)
    R = random.Random(40 + v)
    for (x, y) in ((-0.9, -1.9), (0.7, -1.2), (-0.5, 1.1), (0.95, 1.9)):      # Papierlaternen in Bonbonfarben
        z = R.uniform(3.05, 3.4); r = R.uniform(0.15, 0.22); fc = R.choice([fa, fb, 'amber', 'pink', 'turk']); pipe('Laternenschnur', [(x, y, 4.2), (x, y, z + r)], 0.005, M['kabel'], res=0)
        kugel('Laterne', r, x, y, z, M['f_' + fc], (1, 1, 0.82)); 
        for q in (-0.5, 0, 0.5): ring('Laternenreif', r * math.sqrt(1 - q * q) + 0.004, 0.004, (x, y, z + q * r * 0.82), (0, 0, 1), M['anthra'], 16)
        for sg in (-1, 1): cyl('Laternenkappe', r * 0.4, 0.03, x, y, z + sg * r * 0.82, M['anthra'], 'Z', n=12, bev=0)
        point('Laternenschein', (x, y, z - r - 0.1), 7, FARBE[fc], 0.1)
    for q in range(2):
        a, e = Vector((-b, -2.8 + q * 3.2, 3.9)), Vector((b, -0.6 + q * 3.0, 3.9)); cable(a, e, 0.006, M['kabel'], sag=0.16)
        for i in range(1, 12): t = i / 12; p = a.lerp(e, t); cyl('Birnchen', 0.018, 0.045, p.x, p.y, p.z - 0.64 * t * (1 - t) - 0.03, M['l_' + ('amber' if i % 2 else fa)], 'Z', n=6, bev=0)
    strahl('Bogenlicht', (-0.8, 0, 3.95), (0, 0, 0), 1.4, 0.5, 75, fa); strahl('Bogenlicht', (0.8, 0, 3.95), (0, 0, 0), 1.4, 0.5, 75, fb); strahl('Fuell-Licht', (0, 1.6, 4.1), (0, 0, 0), 1.5, 1.0, 34, 'weich'); strahl('Fuell-Licht', (0, -1.6, 4.1), (0, 0, 0), 1.5, 1.0, 34, 'weich')
    objs = REC[0]; REC[0] = prev
    if not ns: rotz(objs, PI / 2)
    if REC[0] is not None: REC[0].extend(objs)
def kugel(name, r, x, y, z, m, k=(1, 1, 1), n=16):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    ob = link(bpy.data.objects.new(name, me)); ob.location = (x, y, z); ob.scale = k; return ob
def build_gang(st, cm, cd):
    CUR[0] = cm; ns = st[0] != 'W' or st[2] != 'W'; fa, fb = TUERFARBE[ART[0]]; box('Strasse', CELL, CELL, 0.4, 0, 0, -0.2, M['strasse'], 0)
    for k in range(4):
        if st[k] == 'W': REC[0] = []; rinne('regen'); objs = REC[0]; REC[0] = None; rotz(objs, ANG[k])
    if len(st) > 4:
        for i, (_a, _b, ang) in enumerate(CORNERS):
            if st[4 + i] == 'k': REC[0] = []; corner_pillar(); objs = REC[0]; REC[0] = None; rotz(objs, ang)
    for k in range(4): on_side(k, gang_side, st[k], k, k + len(st))
    R = random.Random(sum(ord(q) * (i + 3) for i, q in enumerate(st))); spot((R.uniform(-1.2, 1.2), R.uniform(-1.6, 1.6), 0.014), 0.5, 'fleck')
    CUR[0] = cd; REC[0] = []; gang_ceiling(ns, st); REC[0] = None

# =====================================================================================
# Säle: je Raum eigener Boden, eigene Wand, eigene Decke
# =====================================================================================
def sechseck(name, r, x, y, z, m, tief=0.03, bev=0.006): return prism(name, [(y + math.cos(a * PI / 3) * r, z + math.sin(a * PI / 3) * r) for a in range(6)], x, x + tief, M[m], 'X', bev)
def wand_K(k):      # Tresorraum: Sechseckplatten in Klavierlack und Gold, ein Teil leuchtet
    box('Wandgrund', 0.05, CELL, H_SAAL + 0.15, -W - 0.015, 0, H_SAAL / 2, M['lack'], 0); box('Sockelblech', 0.06, CELL, 0.3, -W + 0.03, 0, 0.15, M['gold'], 0.008); led_linie(-HALF, HALF, 0.32, 'l_amber', -W + 0.05, 0.02)
    r = 0.42; R = random.Random(5 + k); dy, dz = r * 1.5, r * math.sqrt(3); n = 0
    for i in range(-4, 5):
        for j in range(0, 8):
            y, z = i * dy, 0.72 + j * dz + (dz / 2 if i % 2 else 0)
            if abs(y) > HALF - r * 0.6 or z > H_SAAL - 0.4: continue
            q = R.random(); m = 'f_amber' if q < 0.07 and z > 2.0 else 'f_viol' if q < 0.15 and z > 2.0 else 'gold' if q < 0.27 else 'lviol' if q < 0.5 else 'graphit' if q < 0.72 else 'lack'
            t = 0.02 + 0.05 * R.random(); sechseck('Wabe', r - 0.022, -W, y, z, m, t, 0 if m[1] == '_' else 0.012); n += 1
            if m[1] == '_': roehre([(-W + t + 0.012, y + math.cos(a * PI / 3) * (r - 0.05), z + math.sin(a * PI / 3) * (r - 0.05)) for a in range(6)], 'n_' + m[2:], 0.008, True)
    for z in (4.95,): box('Goldband', 0.1, CELL, 0.06, -W + 0.05, 0, z, M['gold'], 0.01); led_linie(-HALF, HALF, z + 0.05, 'n_amber', -W + 0.09)
    zur_wand((-W + 0.35, 0, 4.6), 0.6, 5.0, 60, 'amber', -40); zur_wand((-W + 0.35, 0, 0.7), 0.4, 5.0, 24, 'viol', -110)
def wand_V(k):      # Preisschalter: perlweiße Wölbungen, dahinter türkises und pinkes Licht
    box('Wandgrund', 0.05, CELL, H_SAAL + 0.15, -W - 0.015, 0, H_SAAL / 2, M['perl'], 0)
    for i in range(4):      # senkrechte Paneele mit Lichtfuge
        y = -2.25 + i * 1.5; box('Perltafel', 0.09, 1.36, 3.0, -W + 0.045, y, 1.78, M['perl' if (i + k) % 3 else 'perl2'], 0.05); led_senk(y + 0.75, 0.3, 3.28, 'n_turk' if i % 2 else 'n_pink', -W + 0.02, 0.05)
    box('Sockelblech', 0.1, CELL, 0.24, -W + 0.05, 0, 0.12, M['chrom'], 0.01)
    for (z, d, m) in ((3.5, 0.5, 'n_turk'), (4.2, 0.36, 'n_pink'), (4.9, 0.22, 'n_viol')): box('Welle', d, CELL, 0.2, -W + d / 2, 0, z, M['perl'], 0.07); box('LED-Linie', 0.02, CELL, 0.02, -W + d - 0.08, 0, z + 0.11, M[m], 0)
    zur_wand((-W + 0.3, 0, 3.9), 0.4, 5.4, 34, 'turk', -100); zur_wand((-W + 0.25, 0, 4.6), 0.4, 5.4, 34, 'pink', -100); zur_wand((-W + 0.5, 0, 3.3), 0.3, 5.0, 26, 'weich', -20)
def wand_S(k):      # Spieldeck: Steppleder, Chromrippen, darüber die Leuchtwand, die durch den ganzen Saal läuft
    v = ART[0][-1]; fa, fb, pol = {'S': ('pink', 'viol', 'stviol'), 'a': ('pink', 'amber', 'stpink'), 'b': ('viol', 'cyan', 'stviol'), 'c': ('cyan', 'lime', 'stpetrol')}[v]
    box('Wandgrund', 0.05, CELL, H_SAAL + 0.15, -W - 0.015, 0, H_SAAL / 2, M['lack'], 0); box('Sockelblech', 0.06, CELL, 0.22, -W + 0.03, 0, 0.11, M['chrom'], 0.008)
    for y in (-1.5, 1.5): box('Steppfeld', 0.07, 2.92, 0.95, -W + 0.035, y, 0.72, M[pol], 0.03)
    box('Chromleiste', 0.1, CELL, 0.05, -W + 0.05, 0, 1.24, M['chrom'], 0.012); led_linie(-HALF, HALF, 1.285, 'n_' + fa, -W + 0.08, 0.02)
    for i in range(12):      # Lamellen, dazwischen farbiger Schein
        y = -2.75 + i * 0.5; box('Lamelle', 0.16, 0.05, 1.9, -W + 0.08, y, 2.28, M['graphit'], 0.012); box('Lamellengrund', 0.02, 0.44, 1.9, -W + 0.012, y + 0.25, 2.28, M['welle' if i % 2 else 'loch'], 0); led_senk(y + 0.25, 1.42 + 0.16 * (i % 3), 3.16 - 0.2 * (i % 4), ('n_' if i % 2 else 'l_') + (fa if i % 4 < 2 else fb), -W + 0.03, 0.03)
    box('Chromleiste', 0.2, CELL, 0.06, -W + 0.1, 0, 3.28, M['chrom'], 0.014); led_linie(-HALF, HALF, 3.33, 'l_' + fb, -W + 0.17, 0.03)
    box('Wandrahmen', 0.12, CELL, 1.95, -W + 0.06, 0, 4.42, M['anthra'], 0); box('Leuchtwand', 0.01, CELL, 1.75, -W + 0.127, 0, 4.42, M['led_fluss'], 0)
    for z in (3.5, 5.34): box('Chromleiste', 0.16, CELL, 0.05, -W + 0.08, 0, z, M['chrom'], 0.01)
    for y in (-HALF, 0.0, HALF): box('Rippe', 0.24, 0.12, 2.1, -W + 0.12, y, 4.4, M['graphit'], 0.02) if y == 0 else None
    zur_wand((-W + 0.3, 0, 4.4), 1.6, 5.4, 42, fa, -70); zur_wand((-W + 0.3, 0, 2.4), 1.6, 5.4, 22, fb, -90)
def wand_B(k):      # Bar: blaue Kacheln, Bullaugen und Blasenrohre
    box('Wandgrund', 0.05, CELL, H_SAAL + 0.15, -W - 0.015, 0, H_SAAL / 2, M['lack'], 0); box('Kachelwand', 0.03, CELL, 3.25, -W + 0.015, 0, 1.75, M['kachel'], 0); box('Sockelblech', 0.06, CELL, 0.2, -W + 0.03, 0, 0.1, M['chrom'], 0.008)
    for q, (z, m) in enumerate(((3.42, 'turk'), (3.62, 'cyan'), (3.82, 'viol'))): pipe('Wellenrohr', [(-W + 0.12, -HALF + i * 0.25, z + math.sin(i * PI / 6 + q) * 0.07) for i in range(25)], 0.016, M['n_' + m], res=1)
    box('Kachelkante', 0.1, CELL, 0.06, -W + 0.05, 0, 3.24, M['chrom'], 0.012); box('Oberfeld', 0.04, CELL, 1.7, -W + 0.02, 0, 4.98, M['stpetrol'], 0)
    zur_wand((-W + 0.3, 0, 3.6), 0.5, 5.4, 44, 'cyan', -80); zur_wand((-W + 0.3, 0, 0.5), 0.3, 5.4, 16, 'turk', -115)
def raum_side(st, k):
    if st == 'F': window_wall(k); return
    if st == 'W': {'K': wand_K, 'V': wand_V, 'B': wand_B}.get(ART[0][4], wand_S)(k)
    elif st == 'X':
        rahmen_tuer(H_SAAL + 0.15)
        if ART[0][4] == 'S': box('Leuchtwand', 0.01, CELL, 0.95, -W + 0.127, 0, 4.86, M['led_fluss'], 0); box('Wandrahmen', 0.12, CELL, 1.1, -W + 0.06, 0, 4.86, M['anthra'], 0); zur_wand((-W + 0.3, 0, 4.8), 0.9, 5.4, 26, 'pink', -70)
def room_corner():
    a = ART[0][4]; m, n = {'K': ('gold', 'n_amber'), 'V': ('perl', 'n_turk'), 'B': ('graphit', 'n_cyan')}.get(a, ('graphit', 'n_pink')); x = -W + 0.16
    box('Eckpfeiler', 0.32, 0.32, H_SAAL, x, x, H_SAAL / 2, M[m], 0.06); roehre([(x + 0.18, x + 0.18, 0.3), (x + 0.18, x + 0.18, H_SAAL - 0.3)], n, 0.014)
    if a == 'B':      # Blasensäule in der Ecke
        cyl('Blasenrohr', 0.2, 4.6, x + 0.42, x + 0.42, 2.6, M['wasser'], 'Z', n=24, bev=0); [cyl('Blasenfassung', 0.24, 0.18, x + 0.42, x + 0.42, z, M['chrom'], 'Z', n=24, bev=0.02) for z in (0.24, 4.95)]; cyl('Blasensockel', 0.28, 0.16, x + 0.42, x + 0.42, 0.08, M['graphit'], 'Z', n=24, bev=0.02); point('Blasenschein', (x + 0.75, x + 0.75, 2.4), 26, CYAN, 0.2)
def window_wall(k):      # Panoramafenster der Bar: niedrige Bank, hohe Scheiben, dahinter das All
    zb, zt = 0.62, 4.5
    box('Bruestung', 0.12, CELL, zb, -W - 0.02, 0, zb / 2, M['stpetrol'], 0); box('Fensterbank', 0.5, CELL, 0.05, -W - 0.12, 0, zb + 0.02, M['lack'], 0.012); led_linie(-HALF, HALF, zb - 0.04, 'n_turk', -W + 0.05, 0.02)
    box('Fenstersturz', 0.6, CELL, H_SAAL + 0.15 - zt, -W - 0.28, 0, (zt + H_SAAL + 0.15) / 2, M['anthra'], 0); led_linie(-HALF, HALF, zt + 0.05, 'n_cyan', -W + 0.03, 0.025); led_linie(-HALF, HALF, zt + 0.14, 'n_viol', -W + 0.03, 0.018)
    for (y, w) in ((-HALF, 0.34), (HALF, 0.34), (0.0, 0.16)): box('Fensterpfeiler', 0.42, w, zt - zb, -W - 0.16, y, (zb + zt) / 2, M['graphit'], 0.02)
    for y in (-1.5, 1.5): box('Sprosse', 0.06, 0.04, zt - zb, -W - 0.2, y, (zb + zt) / 2, M['chrom'], 0.008)
    box('Ausblick', 0.02, CELL, zt - zb + 0.1, -W - 0.42, 0, (zb + zt) / 2, M['ausblick'], 0); strahl('Sternenlicht', (-W + 0.1, 0, 2.6), (0, math.radians(-80), 0), 3.0, 5.0, 22, (0.5, 0.7, 1.0)); zur_wand((-W + 0.3, 0, 4.6), 0.3, 5.0, 24, 'viol', -70)
def decke_K():
    box('Decke', CELL, CELL, 0.06, 0, 0, H_SAAL + 0.13, M['lack'], 0)
    for (r, z, m) in ((2.5, 5.75, 'n_amber'), (1.8, 5.55, 'n_viol'), (1.1, 5.35, 'n_amber')):      # hängende Sechsecke, ineinander gestaffelt
        P = [(math.cos(a * PI / 3) * r, math.sin(a * PI / 3) * r) for a in range(6)]; Q = [(x * 0.92, y * 0.92) for x, y in P]
        for i in range(6): (a, b), (c, d) = P[i], P[(i + 1) % 6]; (e, f), (g, h) = Q[i], Q[(i + 1) % 6]; prism('Deckenwabe', [(a, b), (c, d), (g, h), (e, f)], z, z + 0.14, M['gold'], 'Z', 0.006)
        roehre([(x * 0.96, y * 0.96, z - 0.02) for x, y in P], m, 0.016, True)
    sechsk = [(math.cos(a * PI / 3) * 0.8, math.sin(a * PI / 3) * 0.8) for a in range(6)]; prism('Deckenleuchte', sechsk, 5.4, 5.44, M['f_weiss'], 'Z', 0)
    strahl('Saallicht', (0, 0, 5.3), (0, 0, 0), 1.4, 1.4, 150, (1.0, 0.8, 0.62)); strahl('Saallicht', (1.9, 1.9, 5.5), (0, 0, 0), 0.8, 0.8, 62, 'amber'); strahl('Saallicht', (-1.9, -1.9, 5.5), (0, 0, 0), 0.8, 0.8, 90, 'viol')
def decke_V():
    box('Decke', CELL, CELL, 0.06, 0, 0, H_SAAL + 0.13, M['perl'], 0)
    for (x, y, r, z, m) in ((-1.2, 1.1, 1.25, 5.5, 'f_weiss'), (1.5, -0.8, 0.95, 5.3, 'f_pink'), (0.9, 1.9, 0.6, 5.1, 'f_turk'), (-1.6, -1.7, 0.75, 5.2, 'f_turk'), (-2.4, 0.0, 0.3, 5.0, 'f_amber')):      # Scheiben wie Bonbons
        cyl('Deckenscheibe', r, 0.1, x, y, z + 0.06, M['perl'], 'Z', n=48, bev=0.03); cyl('Scheibenlicht', r * 0.86, 0.02, x, y, z, M[m], 'Z', n=48, bev=0); ring('Scheibenring', r + 0.02, 0.012, (x, y, z + 0.06), (0, 0, 1), M['chrom'], 40); pipe('Scheibenseil', [(x, y, H_SAAL + 0.1), (x, y, z + 0.1)], 0.008, M['chrom'], res=1)
        strahl('Scheibenschein', (x, y, z - 0.05), (0, 0, 0), r * 1.4, r * 1.4, {'f_weiss': 130, 'f_pink': 62, 'f_turk': 42, 'f_amber': 12}[m], m[2:] if m != 'f_weiss' else (1.0, 0.94, 0.98))
def decke_S():      # Welle aus hängenden Lichtstäben unter schwarzem Spiegel; Farbe und Helligkeit laufen im Spiel als Welle durch den Saal
    v = ART[0][-1]; fa, fb = {'S': ('pink', 'viol'), 'a': ('pink', 'amber'), 'b': ('viol', 'cyan'), 'c': ('cyan', 'lime')}[v]
    box('Decke', CELL, CELL, 0.06, 0, 0, H_SAAL + 0.13, M['lack'], 0); n = 7; s = CELL / n
    for i in range(n):
        for j in range(n):
            x, y = -HALF + (i + 0.5) * s, -HALF + (j + 0.5) * s
            ln = 0.34 + 0.2 * math.sin(2 * PI * (x + HALF) / CELL) * math.cos(2 * PI * (y + HALF) / CELL) + 0.08 * math.cos(4 * PI * (x + HALF) / CELL); zt = H_SAAL - 0.18 - 0.32 * (0.5 + 0.5 * math.cos(2 * PI * (y + HALF) / CELL))
            cyl('Lichtstab', 0.022, ln, x, y, zt - ln / 2, M['staebe'], 'Z', n=6, bev=0); cyl('Stabhuelse', 0.028, 0.05, x, y, zt + 0.02, M['chrom'], 'Z', n=6, bev=0); cyl('Stabseil', 0.004, H_SAAL + 0.1 - zt, x, y, (H_SAAL + 0.1 + zt) / 2, M['kabel'], 'Z', n=3, bev=0)
    for c in (-HALF, ): box('Deckenschiene', 0.1, CELL, 0.06, c, 0, H_SAAL + 0.07, M['chrom'], 0.01); box('Deckenschiene', CELL, 0.1, 0.06, 0, c, H_SAAL + 0.07, M['chrom'], 0.01); box('Schienenlicht', 0.03, CELL, 0.012, c, 0, H_SAAL + 0.034, M['l_' + fa], 0); box('Schienenlicht', CELL, 0.03, 0.012, 0, c, H_SAAL + 0.034, M['l_' + fb], 0)
    strahl('Saallicht', (-1.6, 1.2, 4.9), (0, 0, 0), 1.6, 1.6, 135, fa); strahl('Saallicht', (1.6, -1.2, 4.9), (0, 0, 0), 1.6, 1.6, 135, fb); strahl('Saallicht', (0, 0, 5.0), (0, 0, 0), 2.4, 2.4, 105, 'weich')
def decke_B():      # Sternenhimmel aus Lichtpunkten, darunter Quallen aus Glas
    box('Decke', CELL, CELL, 0.06, 0, 0, H_SAAL + 0.13, M['lack'], 0); R = random.Random(9)
    for q in range(70): cyl('Sternpunkt', R.choice([0.01, 0.014, 0.014, 0.022]), 0.012, R.uniform(-2.9, 2.9), R.uniform(-2.9, 2.9), H_SAAL + 0.096, M['sternp'], 'Z', n=6, bev=0)
    for (x, y, z, r, fc) in ((-1.3, 0.9, 4.5, 0.42, 'cyan'), (1.2, -1.2, 4.75, 0.32, 'viol'), (1.7, 1.6, 4.3, 0.26, 'pink')):
        n = 24; prof = ((0.02, 1.0), (0.45, 0.93), (0.8, 0.65), (0.98, 0.25), (1.0, 0.0), (0.9, -0.06)); bm = bmesh.new(); rg = [[bm.verts.new((x + math.cos(a * 2 * PI / n) * r * p, y + math.sin(a * 2 * PI / n) * r * p, z + r * 0.8 * q)) for a in range(n)] for p, q in prof]
        for a, b in zip(rg, rg[1:]):
            for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new('Qualle'); bm.to_mesh(me); bm.free(); me.materials.append(M['f_' + fc]); [setattr(p, 'use_smooth', True) for p in me.polygons]; link(bpy.data.objects.new('Qualle', me))
        ring('Quallenrand', r * 0.98, 0.012, (x, y, z), (0, 0, 1), M['n_' + fc], 24); pipe('Quallenseil', [(x, y, H_SAAL + 0.1), (x, y, z + r * 0.8)], 0.006, M['kabel'], res=0)
        for a in range(9):
            t = a * 2 * PI / 9; rr = r * (0.75 if a % 2 else 0.4); ln = r * R.uniform(1.4, 2.6); pipe('Faden', [(x + math.cos(t + i * 0.15) * rr * (1 - i * 0.05), y + math.sin(t + i * 0.15) * rr * (1 - i * 0.05), z - ln * i / 6) for i in range(7)], 0.005, M['p_' + fc if a % 2 else 'n_' + fc], res=0)
        point('Quallenschein', (x, y, z - r), 34 * r / 0.3, FARBE[fc], r)
    strahl('Saallicht', (0, 0, 5.6), (0, 0, 0), 2.6, 2.6, 120, (0.62, 0.78, 1.0)); strahl('Saallicht', (-1.8, -1.8, 5.5), (0, 0, 0), 1.0, 1.0, 60, 'cyan'); strahl('Saallicht', (1.8, 1.8, 5.5), (0, 0, 0), 1.0, 1.0, 70, 'viol')
def boden_raum(st):
    a = ART[0][4]; m, rand, fa = {'K': ('goldhex', 'lack', 'n_amber'), 'V': ('terrazzo', 'perl', 'n_turk'), 'B': ('schuppe', 'lack', 'n_cyan')}.get(a, ('teppich', 'lack', 'regen'))
    box('Boden', CELL, CELL, 0.4, 0, 0, -0.2, M[m], 0)
    for k in range(4):
        if st[k] in 'WF':
            REC[0] = []; box('Bodenrand', 0.36, CELL, 0.012, -W + 0.18, 0, 0.006, M[rand], 0); box('Bodenleiste', 0.03, CELL, 0.018, -W + 0.38, 0, 0.009, M['chrom'], 0); box('Bodenlicht', 0.03, CELL, 0.014, -W + 0.41, 0, 0.007, M[fa], 0); objs = REC[0]; REC[0] = None; rotz(objs, ANG[k])
def build_raum(st, cm, cd):
    CUR[0] = cm; boden_raum(st)
    for i, (a, b, ang) in enumerate(CORNERS):
        if st[a] in 'WF' and st[b] in 'WF': REC[0] = []; room_corner(); objs = REC[0]; REC[0] = None; rotz(objs, ang)
    for k in range(4): on_side(k, raum_side, st[k], k)
    CUR[0] = cd; REC[0] = []; {'K': decke_K, 'V': decke_V, 'B': decke_B}.get(ART[0][4], decke_S)(); REC[0] = None
def shell(kind, st):      # wie hk_kit.shell, aber die Art (gang0 … 2, raumK, raumSa …) wählt Farben und Hülle
    key = kind + ' ' + ''.join(st)
    if key not in SHELLS:
        cm = bpy.data.collections.new('Huelle ' + key); cd = bpy.data.collections.new('Decke ' + key); SHELLS[key] = (cm, cd); prev = CUR[0]; ART[0] = kind; TUERFARBE.setdefault(kind, TUERFARBE.get(kind[:5], ('pink', 'cyan')))
        try: (build_gang if kind.startswith('gang') else build_raum)(st, cm, cd)
        finally: CUR[0] = prev
    return SHELLS[key]

# =====================================================================================
# Wandfüllungen (2,7 m breit)
# =====================================================================================
def d_leer(): pass
def tafel(w=2.5, h=1.9, z=2.0, m='lack'): box('Schildtafel', 0.05, w, h, X0 + 0.06, 0, z, M[m], 0.02); rahmen(0, z, w, h, 'chrom', 0.03, 0.02, X0 + 0.055)
def neonschild(zeichen, wort, farbe, dazu='', fb='cyan'):
    tafel(); form(zeichen, (X0 + 0.09, -0.68, 2.08), LEFT_X, LEFT_Y, 0.55); n = len(wort); sz = min(0.46, 1.45 / max(3, n) * 2.1)
    neontext(wort, sz, (X0 + 0.09, 0.52, 2.06), LEFT_X, LEFT_Y, farbe)
    if dazu: neontext(dazu, 0.15, (X0 + 0.09, 0.52, 1.72), LEFT_X, LEFT_Y, fb, grund=False)
    roehre([(X0 + 0.11, -1.17, 1.12), (X0 + 0.11, 1.17, 1.12), (X0 + 0.11, 1.17, 2.88), (X0 + 0.11, -1.17, 2.88)], 'n_' + fb, 0.01, True, 0.12); zur_wand((X0 + 0.35, 0, 2.0), 1.6, 2.2, 30, farbe, -90)
def d_n_glueck(): neonschild('kreuz', 'GLÜCK', 'lime', 'GIBT ES HIER OFFEN', 'turk')
def d_n_karten(): neonschild('pik', '21', 'cyan', 'SIEBZEHN & VIER', 'pink')
def d_n_glocke(): neonschild('glocke', 'DING!', 'amber', 'DIE SCHICHT IST AUS', 'pink')
def d_n_bar(): neonschild('becher', 'BAR', 'pink', 'EISTEE UND SPRUDEL', 'turk')
def d_n_rakete(): neonschild('rakete', 'ABFLUG', 'cyan', 'MORGEN. HEUTE BLEIBST DU', 'pink')
def d_n_planet(): neonschild('planet', 'TANZ', 'viol', 'JEDE NACHT IM ORBIT', 'amber')
def d_ledwand():      # Leuchtwand im Rahmen
    box('Schirmkasten', 0.1, 2.6, 2.1, X0 + 0.05, 0, 1.95, M['anthra'], 0.02); box('Leuchtwand', 0.01, 2.46, 1.96, X0 + 0.107, 0, 1.95, M['led_regen'], 0); rahmen(0, 1.95, 2.6, 2.1, 'chrom', 0.05, 0.03, X0 + 0.06); zur_wand((X0 + 0.3, 0, 1.9), 1.8, 2.3, 26, 'cyan', -90)
def d_ledringe(): box('Schirmkasten', 0.1, 2.6, 2.1, X0 + 0.05, 0, 1.95, M['anthra'], 0.02); box('Leuchtwand', 0.01, 2.46, 1.96, X0 + 0.107, 0, 1.95, M['led_tunnel'], 0); rahmen(0, 1.95, 2.6, 2.1, 'chromv', 0.05, 0.03, X0 + 0.06); zur_wand((X0 + 0.3, 0, 1.9), 1.8, 2.3, 26, 'pink', -90)
def d_getraenke():      # zwei Getränkeautomaten mit bunten Dosen
    R = random.Random(3)
    for (y, m, fa, w) in ((-0.68, 'lpink', 'pink', 'KNALL'), (0.68, 'lcyan', 'cyan', 'EISIG')):
        box('Dosenautomat', 0.72, 1.2, 2.2, X0 + 0.38, y, 1.12, M[m], 0.04); x = X0 + 0.745
        box('Automatenfenster', 0.02, 0.86, 1.25, x, y - 0.1, 1.42, M['s_weiss'], 0)
        for z in (0.95, 1.28, 1.61, 1.94):
            box('Dosenbord', 0.05, 0.86, 0.02, x + 0.02, y - 0.1, z - 0.105, M['chrom'], 0)
            for q in range(7): dose(x + 0.035, y - 0.46 + q * 0.12, z, 0.042, 0.15, M[R.choice(['lpink', 'lcyan', 'lamber', 'lturk', 'lviol', 'lrot'])])
        neontext(w, 0.2, (x + 0.015, y, 2.09), LEFT_X, LEFT_Y, fa, grund=False); roehre([(x + 0.03, y - 0.55, 0.75), (x + 0.03, y + 0.35, 0.75), (x + 0.03, y + 0.35, 2.05), (x + 0.03, y - 0.55, 2.05)], 'n_' + fa, 0.009, True, 0.05)
        box('Ausgabefach', 0.03, 0.8, 0.26, x, y - 0.1, 0.45, M['lack'], 0.02); box('Bedienfeld', 0.02, 0.14, 0.5, x + 0.005, y + 0.47, 1.5, M['lack'], 0.008); box('Zahlfeld', 0.01, 0.1, 0.1, x + 0.018, y + 0.47, 1.65, M['f_lime'], 0)
        for q in range(6): box('Taste', 0.012, 0.035, 0.03, x + 0.018, y + 0.445 + (q % 2) * 0.05, 1.5 - (q // 2) * 0.05, M['f_weiss'], 0)
        zur_wand((x + 0.2, y, 1.4), 1.2, 0.9, 18, fa, -90)
def d_rolltor():      # Rolltor eines geschlossenen Ladens, besprüht, davor ein Neonzeichen, das flackert
    box('Rolltor', 0.05, 2.5, 2.55, X0 + 0.04, 0, 1.4, M['rollo'], 0); box('Rolltorkasten', 0.26, 2.6, 0.3, X0 + 0.13, 0, 2.8, M['graphit'], 0.02)
    for sg in (-1, 1): box('Rolltorschiene', 0.1, 0.07, 2.65, X0 + 0.05, sg * 1.28, 1.35, M['graphit'], 0.008)
    R = random.Random(21)
    for q in range(7): form_flach(R.choice(['blitz', 'stern', 'herz', 'auge', 'fisch']), (X0 + 0.068, R.uniform(-0.9, 0.9), R.uniform(0.7, 2.2)), R.uniform(0.14, 0.34), ('plak1', 'plak2', 'plak3', 'plak4')[q % 4])
    tinte('BIN SPIELEN', 0.42, (X0 + 0.07, -1.02, 1.35), LEFT_X, LEFT_Y, 'plak2', f=1); tinte('KOMME NICHT WIEDER', 0.15, (X0 + 0.07, -1.0, 1.12), LEFT_X, LEFT_Y, 'plak1', f=1)
    neontext('ZU', 0.3, (X0 + 0.27, 0.0, 2.7), LEFT_X, LEFT_Y, 'pink', m='n_defekt', grund=False); zur_wand((X0 + 0.4, 0, 2.6), 0.4, 1.4, 12, 'pink', -40)
def form_flach(name, c, R, m):      # dasselbe Zeichen gesprüht: dünne Farblinie auf der Fläche
    for (fa, zu, P) in FORM[name]: pipe('Sprueher', [(c[0], c[1] + u * R, c[2] + v * R) for u, v in P], 0.012, M[m], res=0, cyclic=zu)
def d_imbiss():      # Nudelstand: Theke, Markise, Laternen, Töpfe, Hocker
    box('Imbisstheke', 0.62, 2.5, 0.98, X0 + 0.42, 0, 0.5, M['kachelp'], 0.02); box('Thekenplatte', 0.78, 2.6, 0.05, X0 + 0.44, 0, 1.02, M['chrom'], 0.014); led_linie(-1.2, 1.2, 0.93, 'n_amber', X0 + 0.745, 0.02)
    box('Standrueckwand', 0.03, 2.5, 1.7, X0 + 0.03, 0, 1.95, M['kachel'], 0); box('Standbord', 0.24, 2.4, 0.03, X0 + 0.15, 0, 2.2, M['chrom'], 0.004); R = random.Random(4)
    for q in range(13): hd = R.uniform(0.12, 0.22); dose(X0 + 0.15, -1.1 + q * 0.18, 2.228 + hd / 2, 0.05, hd, M[R.choice(['lpink', 'lamber', 'lturk', 'lviol', 'lrot'])])
    for (y, r) in ((-0.8, 0.2), (-0.3, 0.17), (0.75, 0.22)): cyl('Topf', r, 0.26, X0 + 0.28, y, 1.18, M['chrom'], 'Z', n=28, bev=0.01); ring('Topfrand', r, 0.012, (X0 + 0.28, y, 1.31), (0, 0, 1), M['chrom'], 28); [ring('Topfgriff', 0.045, 0.009, (X0 + 0.28, y + sg * (r + 0.02), 1.24), (1, 0, 0), M['lack'], 14) for sg in (-1, 1)]; cyl('Suppe', r * 0.9, 0.01, X0 + 0.28, y, 1.3, M['lamber'], 'Z', n=20, bev=0)
    for y in (-0.45, 0.2, 0.55): cyl('Schale', 0.05, 0.07, X0 + 0.62, y, 1.085, M['lrot'], 'Z', n=14, bev=0, r2=0.09); cyl('Nudeln', 0.07, 0.01, X0 + 0.62, y, 1.115, M['plak2'], 'Z', n=12, bev=0)
    prism('Markise', [(X0 + 0.02, 2.92), (X0 + 1.05, 2.58), (X0 + 1.05, 2.42), (X0 + 1.02, 2.42), (X0 + 1.02, 2.55), (X0 + 0.02, 2.88)], -1.32, 1.32, M['markise'], 'Y', 0)
    for q in range(5):      # kleine Laternen mit Rippen, Deckel und Quaste
        y = -1.0 + q * 0.5; kugel('Laterne', 0.09, X0 + 0.9, y, 2.28, M['f_' + ('rot', 'amber')[q % 2]], (1, 1, 1.25), 18); pipe('Laternenfaden', [(X0 + 0.9, y, 2.5), (X0 + 0.9, y, 2.38)], 0.003, M['kabel'], res=0); pipe('Quaste', [(X0 + 0.9, y, 2.17), (X0 + 0.9, y, 2.07)], 0.006, M['lrot'], res=0)
        for (dz, rr) in ((-0.06, 0.076), (-0.02, 0.0895), (0.02, 0.0895), (0.06, 0.076)): ring('Laternenrippe', rr, 0.0025, (X0 + 0.9, y, 2.28 + dz), (0, 0, 1), M['lack'], 20)
        for dz in (-0.112, 0.112): cyl('Laternendeckel', 0.035, 0.02, X0 + 0.9, y, 2.28 + dz, M['lack'], 'Z', n=12, bev=0)
    form('schale', (X0 + 0.06, 0.0, 1.72), LEFT_X, LEFT_Y, 0.3); neontext('NUDELN', 0.2, (X0 + 0.05, -0.75, 1.68), LEFT_X, LEFT_Y, 'pink', grund=False); neontext('HEISS', 0.2, (X0 + 0.05, 0.75, 1.68), LEFT_X, LEFT_Y, 'amber', grund=False)
    zur_wand((X0 + 0.5, 0, 2.35), 0.3, 2.2, 46, (1.0, 0.62, 0.3), 0); point('Laternenschein', (X0 + 1.1, 0, 2.2), 14, AMBER, 0.2)
def d_konsolen():      # zwei Spielkonsolen aus der alten Zeit, nur zum Ansehen
    for (y, m, fa, led) in ((-0.68, 'lviol', 'viol', 'led_tunnel'), (0.68, 'lturk', 'turk', 'led_balken')):
        prism('Konsolenkoerper', [(X0 + 0.02, 0.02), (X0 + 0.8, 0.02), (X0 + 0.8, 0.9), (X0 + 0.62, 1.08), (X0 + 0.48, 1.62), (X0 + 0.72, 1.82), (X0 + 0.72, 2.12), (X0 + 0.02, 2.12)], y - 0.5, y + 0.5, M[m], 'Y', 0.02)
        for sg in (-1, 1): prism('Konsolenwange', [(X0 + 0.02, 0.0), (X0 + 0.84, 0.0), (X0 + 0.84, 0.93), (X0 + 0.66, 1.1), (X0 + 0.53, 1.62), (X0 + 0.77, 1.82), (X0 + 0.77, 2.16), (X0 + 0.02, 2.16)], y + sg * 0.5, y + sg * 0.535, M['lack'], 'Y', 0.01)
        box('Konsolenschirm', 0.012, 0.82, 0.54, X0 + 0.556, y, 1.35, M[led], 0, (0, math.radians(-14.5), 0)); box('Konsolentafel', 0.012, 0.92, 0.24, X0 + 0.728, y, 1.97, M['s_' + fa], 0); neontext(('STERNJAGD', 'TAKTWERK')[y > 0], 0.17, (X0 + 0.735, y, 1.91), LEFT_X, LEFT_Y, fa, grund=False)
        cyl('Steuerknueppel', 0.012, 0.12, X0 + 0.72, y - 0.22, 1.05, M['chrom'], 'Z', n=8, bev=0); kugel('Knauf', 0.032, X0 + 0.72, y - 0.22, 1.12, M['lrot'], n=10)
        for q in range(4): cyl('Knopf', 0.024, 0.02, X0 + 0.68 + (q % 2) * 0.07, y + 0.08 + (q // 2) * 0.12, 1.035 - (q % 2) * 0.06, M['f_' + ('rot', 'lime', 'amber', 'cyan')[q]], 'Z', n=12, bev=0)
        box('Muenzklappe', 0.02, 0.34, 0.4, X0 + 0.805, y, 0.5, M['anthra'], 0.01); [box('Muenzschlitz', 0.012, 0.06, 0.09, X0 + 0.82, y + sg * 0.08, 0.56, M['f_rot'], 0) for sg in (-1, 1)]
        zur_wand((X0 + 0.9, y, 1.5), 0.5, 0.7, 12, fa, -80)
def d_schaufenster():      # Schaufenster mit übergroßen Würfeln, Marken und Karten
    box('Fensterkasten', 0.03, 2.5, 1.9, X0 + 0.02, 0, 1.75, M['stviol'], 0)
    for (sy, sz, y, z) in ((2.6, 0.12, 0, 0.78), (2.6, 0.12, 0, 2.72), (0.1, 1.9, -1.27, 1.75), (0.1, 1.9, 1.27, 1.75)): box('Fensterrahmen', 0.5, sy, sz, X0 + 0.25, y, z, M['graphit'], 0.014)
    for (y, s, r, m) in ((-0.75, 0.34, 0.4, 'lpink'), (-0.35, 0.24, -0.3, 'lcyan')):
        z = 0.84 + s / 2; box('Grosswuerfel', s, s, s, X0 + 0.28, y, z, M[m], s * 0.12, (0, 0, r))
        for (dy, dz) in ((-0.25, -0.25), (0.25, 0.25), (0, 0), (-0.25, 0.25), (0.25, -0.25)): v = Matrix.Rotation(r, 3, 'Z') @ Vector((s * 0.502, dy * s, dz * s)); cyl('Auge', s * 0.075, 0.006, X0 + 0.28 + v.x, y + v.y, z + v.z, M['porz'], 'X', n=12, bev=0)
    for (y, r, s, m) in ((0.25, 0.16, 'A', 'txtn'), (0.52, -0.05, 'K', 'plak1'), (0.8, -0.22, '7', 'txtn')): c = box('Grosskarte', 0.012, 0.36, 0.54, X0 + 0.2 + y * 0.06, y, 1.24, M['porz'], 0.004, (r, 0, 0)); tinte(s, 0.36, (X0 + 0.21 + y * 0.06, y, 1.13), LEFT_X, LEFT_Y, m, 'CENTER')
    for (y, z, r) in ((0.95, 0.92, 0.0), (0.98, 0.98, 0.0), (0.94, 1.04, 0.0)): cyl('Grossmarke', 0.17, 0.05, X0 + 0.34, y, z - 0.05, M['gold'], 'Z', n=28, bev=0.01)
    form('stern', (X0 + 0.05, -0.1, 2.15), LEFT_X, LEFT_Y, 0.3); form('herz', (X0 + 0.05, -0.85, 2.15), LEFT_X, LEFT_Y, 0.24); form('karo', (X0 + 0.05, 0.75, 2.12), LEFT_X, LEFT_Y, 0.26)
    box('Schauglas', 0.008, 2.4, 1.8, X0 + 0.47, 0, 1.75, M['lens'], 0); led_linie(-1.2, 1.2, 2.62, 'n_pink', X0 + 0.42, 0.03); strahl('Fensterlicht', (X0 + 0.3, 0, 2.6), (0, 0, 0), 0.25, 2.2, 34, 'weich'); zur_wand((X0 + 0.55, 0, 1.7), 1.6, 2.2, 14, 'pink', -90)
def d_lounge():      # Wandbank mit Unterlicht, darüber schmale Leuchtstreifen
    box('Banksockel', 0.46, 2.4, 0.26, X0 + 0.27, 0, 0.17, M['lack'], 0.012); led_linie(-1.18, 1.18, 0.05, 'n_pink', X0 + 0.51, 0.03)
    for q in range(4): y = -0.9 + q * 0.6; box('Banksitz', 0.56, 0.58, 0.18, X0 + 0.32, y, 0.4, M[('ledp', 'ledv')[q % 2]], 0.06); box('Banklehne', 0.16, 0.58, 0.62, X0 + 0.12, y, 0.82, M[('ledv', 'ledp')[q % 2]], 0.06)
    for q in range(9): h = 0.5 + 0.7 * abs(math.sin(q * 0.9)); box('Leuchtstreifen', 0.03, 0.05, h, X0 + 0.04, -1.12 + q * 0.28, 2.2, M['regen'], 0)
    strahl('Bankschein', (X0 + 0.6, 0, 0.12), (0, 0, 0), 0.2, 2.2, 6, 'pink')
def d_garten():      # senkrechter Garten unter Wachstumslicht
    box('Gartenwand', 0.06, 2.5, 2.3, X0 + 0.03, 0, 1.75, M['anthra'], 0.01); R = random.Random(14)
    for z in (0.75, 1.3, 1.85, 2.4):
        box('Gartenrinne', 0.2, 2.44, 0.1, X0 + 0.14, 0, z, M['graphit'], 0.02); box('LED-Linie', 0.01, 2.4, 0.014, X0 + 0.245, 0, z - 0.02, M['n_lime'], 0)
        for q in range(12): plant(X0 + 0.16, -1.12 + q * 0.2, z + 0.05, R.uniform(0.2, 0.42), R, M['blatt' if R.random() < 0.6 else 'blatt2'], 6)
    for y in (-1.3, 1.3): roehre([(X0 + 0.34, y, 0.6), (X0 + 0.34, y, 2.8)], 'n_pink', 0.014)
    neontext('ATMEN', 0.26, (X0 + 0.32, 0, 2.86), LEFT_X, LEFT_Y, 'lime', grund=False); zur_wand((X0 + 0.7, 0, 2.6), 0.4, 2.4, 40, (1.0, 0.45, 0.8), 60)
def d_technik():      # Straßenecke: Klemmkästen, Lüfter, Kabel, Aushänge übereinander
    R = random.Random(31); box('Schaltkasten', 0.24, 0.7, 1.0, X0 + 0.13, -0.9, 1.4, M['graphit'], 0.02); tinte('HOCHSPIELUNG', 0.09, (X0 + 0.255, -1.2, 1.62), LEFT_X, LEFT_Y, 'plak2'); form_flach('blitz', (X0 + 0.255, -0.9, 1.3), 0.17, 'plak2')
    cyl('Luefterkranz', 0.36, 0.14, X0 + 0.08, 0.9, 2.35, M['graphit'], 'X', n=28, bev=0.01); cyl('Luefterlicht', 0.31, 0.01, X0 + 0.155, 0.9, 2.35, M['s_amber'], 'X', n=28, bev=0)
    for a in range(5): box('Luefterblatt', 0.012, 0.1, 0.3, X0 + 0.17, 0.9 + math.sin(a * 1.2566) * 0.16, 2.35 + math.cos(a * 1.2566) * 0.16, M['lack'], 0, (-a * 1.2566, 0, 0))
    for q in range(8): w, h = R.uniform(0.35, 0.6), R.uniform(0.45, 0.8); y, z = -0.3 + R.uniform(-0.15, 1.3), R.uniform(0.9, 1.75); m = ('plak1', 'plak2', 'plak3', 'plak4')[q % 4]; box('Plakat', 0.004, w, h, X0 + 0.026 + q * 0.004, y, z, M[m], 0, (R.uniform(-0.07, 0.07), 0, 0)); tinte(R.choice(['HEUTE', 'TANZ', '300×', 'LOS!', 'GEHT NOCH', 'NACHT', 'WOW']), w * 0.36, (X0 + 0.03 + q * 0.004, y - w * 0.42, z + h * 0.1), LEFT_X, LEFT_Y, 'txtn' if m != 'plak3' else 'txtp', f=q % 2)
    for q in range(5): pipe('Steigkabel', [(X0 + 0.06 + q * 0.03, -1.15 + q * 0.11, 1.9), (X0 + 0.06 + q * 0.03, -1.15 + q * 0.11, 2.4 + q * 0.06), (X0 + 0.06 + q * 0.03, -0.2 + q * 0.2, 2.75 + q * 0.04)], 0.012, M[('kabel', 'lcyan', 'kabel', 'lpink', 'kabel')[q]], 0.12, res=1)
    zur_wand((X0 + 0.4, 0.9, 2.3), 0.5, 0.5, 9, 'amber', -90)
def d_wabenlicht():
    for (i, (y, z, r, fc)) in enumerate(((-0.8, 2.3, 0.42, 'viol'), (-0.1, 1.9, 0.34, 'amber'), (0.62, 2.4, 0.46, 'pink'), (0.75, 1.45, 0.28, 'viol'), (-0.7, 1.4, 0.3, 'amber'))): roehre([(X0 + 0.16, y + math.cos(a * PI / 3) * r, z + math.sin(a * PI / 3) * r) for a in range(6)], 'n_' + fc, 0.014, True); roehre([(X0 + 0.14, y + math.cos(a * PI / 3) * r * 0.72, z + math.sin(a * PI / 3) * r * 0.72) for a in range(6)], 'p_' + fc, 0.008, True)
    zur_wand((X0 + 0.4, 0, 2.0), 1.4, 2.2, 22, 'viol', -90)
def d_tresor():      # runde Tresortür mit Bolzenkranz und Speichenrad
    c = (X0, 0, 1.72); cyl('Tresorring', 1.18, 0.12, X0 + 0.06, 0, 1.72, M['graphit'], 'X', n=56, bev=0.02); cyl('Tresortuer', 1.0, 0.2, X0 + 0.14, 0, 1.72, M['chrom'], 'X', n=56, bev=0.04); cyl('Tresorplatte', 0.72, 0.06, X0 + 0.26, 0, 1.72, M['gold'], 'X', n=48, bev=0.02); ring('Tresorlicht', 1.09, 0.02, (X0 + 0.13, 0, 1.72), (1, 0, 0), M['l_amber'], 56)
    for a in range(16): t = a * PI / 8; cyl('Bolzen', 0.05, 0.05, X0 + 0.255, math.cos(t) * 0.86, 1.72 + math.sin(t) * 0.86, M['graphit'], 'X', n=12, bev=0.008)
    ring('Handrad', 0.36, 0.028, (X0 + 0.42, 0, 1.72), (1, 0, 0), M['chrom'], 32); cyl('Radnabe', 0.08, 0.2, X0 + 0.36, 0, 1.72, M['chrom'], 'X', n=18, bev=0.01)
    for a in range(5): t = a * 2 * PI / 5; pipe('Speiche', [(X0 + 0.42, 0, 1.72), (X0 + 0.42, math.cos(t) * 0.46, 1.72 + math.sin(t) * 0.46)], 0.018, M['chrom'], res=2); kugel('Speichenknauf', 0.036, X0 + 0.42, math.cos(t) * 0.48, 1.72 + math.sin(t) * 0.48, M['lack'], n=10)
    zur_wand((X0 + 0.7, 0, 2.9), 0.2, 1.6, 22, 'amber', 40)
def d_barregal():      # Flaschenwand: jedes Fach in einer anderen Farbe hinterleuchtet
    box('Barschrank', 0.5, FW, 0.95, X0 + 0.25, 0, 0.475, M['lack'], 0.02); box('Barplatte', 0.56, FW + 0.02, 0.05, X0 + 0.27, 0, 0.975, M['chrom'], 0.008); led_linie(-FW / 2, FW / 2, 0.93, 'n_turk', X0 + 0.51, 0.02); R = random.Random(5); farben = ['pink', 'amber', 'lime', 'turk', 'cyan', 'viol']
    for j, z in enumerate((1.2, 1.75, 2.3, 2.85)):
        for i in range(4):
            y = -1.0 + i * 0.667; fc = farben[(i + j * 2) % 6]; box('Fachlicht', 0.012, 0.62, 0.48, X0 + 0.02, y, z + 0.22, M['s_' + fc], 0); box('Fachkante', 0.012, 0.62, 0.014, X0 + 0.265, y, z - 0.012, M['n_' + fc], 0); yy = y - 0.24
            while yy < y + 0.26: r = R.uniform(0.03, 0.042); h = R.uniform(0.18, 0.28); m = M[R.choice(['lpink', 'lamber', 'lturk', 'lcyan', 'lviol', 'chrom', 'gold'])]; cyl('Flasche', r, h, X0 + 0.14, yy, z + h / 2, m, 'Z', n=10, bev=0); cyl('Flaschenhals', r * 0.36, 0.1, X0 + 0.14, yy, z + 0.05 + h, m, 'Z', n=6, bev=0); yy += R.uniform(0.09, 0.14)
        box('Bord', 0.27, FW, 0.02, X0 + 0.14, 0, z - 0.012, M['chrom'], 0)
    for i in range(5): box('Fachwand', 0.27, 0.025, 2.2, X0 + 0.14, -1.333 + i * 0.667, 2.27, M['chrom'], 0.004)
    zur_wand((X0 + 0.4, 0, 2.2), 1.8, 2.4, 34, (0.9, 0.55, 0.9), -90)
def d_aquarium():      # Wandbecken mit Leuchtpflanzen und Fischen
    box('Beckenrahmen', 0.42, 2.6, 0.5, X0 + 0.21, 0, 0.7, M['graphit'], 0.02); box('Beckenrahmen', 0.42, 2.6, 0.24, X0 + 0.21, 0, 2.62, M['graphit'], 0.02); [box('Beckenrahmen', 0.42, 0.1, 1.6, X0 + 0.21, sg * 1.25, 1.72, M['graphit'], 0.02) for sg in (-1, 1)]
    box('Beckenwasser', 0.01, 2.42, 1.56, X0 + 0.05, 0, 1.72, M['wasser'], 0); box('Kies', 0.3, 2.4, 0.08, X0 + 0.2, 0, 0.98, M['sand'], 0.01); R = random.Random(6)
    for q in range(16): y = R.uniform(-1.1, 1.1); h = R.uniform(0.3, 0.9); fc = R.choice(['pink', 'lime', 'turk', 'viol']); pipe('Leuchtpflanze', [(X0 + R.uniform(0.12, 0.3), y + math.sin(i * 0.9 + q) * 0.035, 1.0 + h * i / 6) for i in range(7)], R.uniform(0.006, 0.014), M['p_' + fc], res=0)
    for q in range(9): y, z = R.uniform(-1.0, 1.0), R.uniform(1.25, 2.35); m = M['f_' + R.choice(['amber', 'pink', 'cyan', 'rot'])]; kugel('Fisch', 0.05, X0 + 0.22, y, z, m, (0.35, 1.5, 0.8), 8); prism('Schwanz', [(y + 0.06, z), (y + 0.13, z + 0.05), (y + 0.13, z - 0.05)], X0 + 0.215, X0 + 0.225, m, 'X', 0)
    box('Beckenglas', 0.01, 2.4, 1.56, X0 + 0.4, 0, 1.72, M['lens'], 0); led_linie(-1.2, 1.2, 2.48, 'n_cyan', X0 + 0.36, 0.03); zur_wand((X0 + 0.5, 0, 1.7), 1.4, 2.2, 34, 'cyan', -90)
def d_spruch(): 
    tafel(2.5, 1.5, 2.1, 'stviol'); neontext('BLEIB NOCH', 0.42, (X0 + 0.09, 0, 2.3), LEFT_X, LEFT_Y, 'pink'); neontext('EINE RUNDE', 0.42, (X0 + 0.09, 0, 1.8), LEFT_X, LEFT_Y, 'cyan'); zur_wand((X0 + 0.35, 0, 2.0), 1.2, 2.2, 24, 'pink', -90)
def d_balken():      # Leuchtbalken im Takt
    box('Schirmkasten', 0.1, 2.6, 2.2, X0 + 0.05, 0, 2.0, M['anthra'], 0.02); box('Leuchtwand', 0.01, 2.46, 2.06, X0 + 0.107, 0, 2.0, M['led_balken'], 0); rahmen(0, 2.0, 2.6, 2.2, 'chromv', 0.05, 0.03, X0 + 0.06); zur_wand((X0 + 0.3, 0, 1.6), 1.2, 2.3, 26, 'pink', -90)
DRESS.clear(); DRESS.update({n[2:]: f for n, f in list(globals().items()) if n.startswith('d_') and callable(f) and f.__code__.co_filename.endswith('fe_kit.py')})

# =====================================================================================
# Objekte (Ursprung am Boden, Vorderseite nach −y)
# =====================================================================================
FX, FY = (1, 0, 0), (0, 0, 1)      # Schrift auf der Vorderseite (Blick nach +y)
def glocke(x, y, z, r, m='gold'):      # Glocke, z = Unterkante
    h = r * 1.5
    prof = ((1.0, 0.0), (0.93, 0.08), (0.78, 0.25), (0.66, 0.55), (0.56, 0.8), (0.34, 0.95), (0.0001, 1.0)); n = 28; bm = bmesh.new(); ringe = [[bm.verts.new((x + math.cos(a * 2 * PI / n) * r * p, y + math.sin(a * 2 * PI / n) * r * p, z + h * q)) for a in range(n)] for (p, q) in prof]
    for a, b in zip(ringe, ringe[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(list(reversed(ringe[0]))); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0005); me = bpy.data.meshes.new('Glocke'); bm.to_mesh(me); bm.free(); me.materials.append(M[m])
    for p in me.polygons: p.use_smooth = True
    ob = link(bpy.data.objects.new('Glocke', me)); ob.modifiers.new('Kanten', 'EDGE_SPLIT').split_angle = math.radians(50); ring('Glockenrand', r * 0.99, r * 0.045, (x, y, z + r * 0.03), (0, 0, 1), M[m], 28); return z + h
def vorn(pts, m, r=0.01, zyk=True, rad=0.0): return roehre(pts, m, r, zyk, rad)
AUTO_FARBE = {'a': ('lpink', 'pink', 'cyan'), 'b': ('lcyan', 'cyan', 'pink'), 'c': ('lamber', 'amber', 'viol'), 'd': ('lviol', 'viol', 'lime')}
def automat_(v):      # Automat „Schichtglocke“: zwei gewölbte Schirme (Bild kommt im Spiel, src/game/neon.ts), Leuchtkanten, Tastenpult, Glocke obenauf
    la, fa, fb = AUTO_FARBE[v]
    prism('Automatensockel', [(-0.34, 0.02), (0.34, 0.02), (0.34, 0.7), (-0.4, 0.7), (-0.4, 0.55), (-0.3, 0.42)], -0.36, 0.36, M['lack'], 'X', 0.014); box('Sockelgitter', 0.56, 0.012, 0.26, 0, -0.31, 0.24, M['loch'], 0.004, (-0.1, 0, 0)); box('Fusslicht', 0.66, 0.02, 0.02, 0, -0.32, 0.05, M['n_' + fb], 0)
    prism('Automatenpult', [(-0.5, 0.72), (-0.5, 0.8), (-0.24, 0.92), (0.34, 0.92), (0.34, 0.7), (-0.4, 0.7)], -0.38, 0.38, M[la], 'X', 0.014)
    prism('Automatenruecken', [(-0.235, 0.92), (-0.13, 1.5), (-0.17, 1.56), (-0.12, 2.12), (0.02, 2.2), (0.34, 2.2), (0.34, 0.92)], -0.36, 0.36, M['lack'], 'X', 0.01)
    prof = [(-0.53, 0.7), (-0.53, 0.82), (-0.285, 0.95), (-0.18, 1.52), (-0.225, 1.57), (-0.165, 2.15), (-0.02, 2.27)]
    for sg in (-1, 1):
        prism('Automatenwange', prof + [(0.36, 2.27), (0.36, 0.02), (-0.36, 0.02), (-0.34, 0.42)], sg * 0.36, sg * 0.41, M[la], 'X', 0.012)
        prism('Wangenfeld', [(-0.3, 0.98), (-0.13, 1.5), (-0.15, 1.6), (-0.1, 2.08), (0.0, 2.17), (0.28, 2.17), (0.28, 0.3), (-0.26, 0.3), (-0.26, 0.62), (-0.42, 0.74), (-0.42, 0.84)], sg * 0.41, sg * 0.414, M['lack'], 'X', 0)
        pipe('Wangenlinie', [(sg * 0.417, y, z) for y, z in ((-0.27, 0.99), (-0.1, 1.5), (-0.12, 1.6), (-0.07, 2.06), (0.02, 2.14), (0.25, 2.14), (0.25, 0.33), (-0.23, 0.33), (-0.23, 0.64), (-0.39, 0.75), (-0.39, 0.83))], 0.004, M['n_' + fb], res=0, cyclic=True)
        form('glocke', (sg * 0.414, 0.08, 1.62), (0, sg, 0), (0, 0, 1), 0.15, 0.006, 0.012); box('Lueftungsfeld', 0.006, 0.34, 0.3, sg * 0.416, 0.06, 0.62, M['loch'], 0); [box('Wangenbalken', 0.005, 0.3 - q * 0.05, 0.022, sg * 0.416, 0.06 + q * 0.0, 1.0 + q * 0.055, M['l_' + fa], 0) for q in range(5)]
        vorn([(sg * 0.385, y - 0.012, z + 0.006) for y, z in prof] + [(sg * 0.385, 0.2, 2.285)], 'l_' + fa, 0.013, False)
    # Hauptschirm (0,64 × 0,52, um 10,5° geneigt) und Kopfschirm (0,64 × 0,52, 5,5°): Lage muss zu neon.ts passen
    box('Schirmgrund', 0.68, 0.02, 0.56, 0, -0.19, 1.225, M['s_' + fb], 0, (-0.183, 0, 0)); box('Schirmgrund', 0.68, 0.02, 0.54, 0, -0.155, 1.845, M['s_' + fa], 0, (-0.107, 0, 0)); box('Mittelleiste', 0.72, 0.06, 0.05, 0, -0.185, 1.545, M['chrom'], 0.012); box('LED-Linie', 0.66, 0.01, 0.014, 0, -0.218, 1.545, M['l_' + fb], 0)
    for i in range(5): x = -0.26 + i * 0.11; box('Taste', 0.085, 0.05, 0.02, x, -0.4, 0.862, M['f_' + ('weiss', 'cyan', 'amber', 'lime', 'pink')[i]], 0.006, (0.43, 0, 0))
    cyl('Startknopf', 0.052, 0.035, 0.28, -0.385, 0.885, M['p_' + fa], 'Z', n=24, bev=0.01); ring('Knopfring', 0.058, 0.008, (0.28, -0.385, 0.875), (0, 0, 1), M['chrom'], 24)
    box('Markenschlitz', 0.12, 0.012, 0.05, 0.22, -0.502, 0.76, M['chrom'], 0.006); box('Schlitzlicht', 0.08, 0.008, 0.008, 0.22, -0.51, 0.76, M['f_lime'], 0); box('Ausgabeschale', 0.36, 0.09, 0.05, -0.1, -0.49, 0.7, M['chrom'], 0.014)
    cyl('Glockenteller', 0.17, 0.05, 0, 0.12, 2.3, M['chrom'], 'Z', n=28, bev=0.012); ring('Tellerlicht', 0.175, 0.012, (0, 0.12, 2.3), (0, 0, 1), M['l_' + fa], 28); glocke(0, 0.12, 2.33, 0.12)
    strahl('Schirmschein', (0, -0.34, 1.4), (math.radians(80), 0, 0), 0.6, 0.9, 12, fb); strahl('Kopfschein', (0, -0.3, 1.9), (math.radians(70), 0, 0), 0.6, 0.4, 7, fa); strahl('Fussschein', (0, -0.38, 0.12), (0, 0, 0), 0.6, 0.1, 2.5, fb)
def hocker(x, y, m='ledv', h=0.62, fc='pink'):
    cyl('Hockerfuss', 0.21, 0.03, x, y, 0.025, M['chrom'], 'Z', n=24, bev=0.008); cyl('Hockerrohr', 0.03, h - 0.05, x, y, h / 2, M['chrom'], 'Z', n=12, bev=0); ring('Fussring', 0.16, 0.011, (x, y, h * 0.38), (0, 0, 1), M['chrom'], 20)
    cyl('Sitzschale', 0.2, 0.05, x, y, h - 0.02, M['lack'], 'Z', n=24, bev=0.01); ring('Sitzlicht', 0.203, 0.007, (x, y, h - 0.02), (0, 0, 1), M['n_' + fc], 24); cyl('Hockersitz', 0.19, 0.09, x, y, h + 0.045, M[m], 'Z', n=24, bev=0.035)
def spieltisch_(filz, fa, fb, pol):      # Tisch für Siebzehn und Vier: vier Plätze an der Rundung (−y), der Geber steht an der geraden Seite (+y)
    n = 28; R_ = 1.35; pts = [(math.cos(PI + a * PI / n) * R_, 0.35 + math.sin(PI + a * PI / n) * R_ * 0.92) for a in range(n + 1)]; f = 0.9; sk = lambda k: [(x * k, 0.35 + (y - 0.35) * k) for x, y in pts]
    prism('Tischzarge', sk(0.93), 0.76, f - 0.03, M['lack'], 'Z', 0.008); prism('Tischfilz', sk(0.95), f - 0.03, f, M[filz], 'Z', 0); pipe('Tischpolster', [(x, y, f + 0.01) for x, y in pts], 0.075, M[pol], res=5)
    pipe('Tischlicht', [(x, y, f + 0.006) for x, y in sk(0.93)], 0.011, M['n_' + fa], res=1); pipe('Zargenlicht', [(x, y, 0.79) for x, y in sk(0.965)], 0.013, M['l_' + fb], res=1); box('Geberkante', 2 * R_ + 0.1, 0.1, 0.09, 0, 0.4, f - 0.01, M['chrom'], 0.02); box('Geberlicht', 2 * R_, 0.02, 0.02, 0, 0.345, f + 0.012, M['n_' + fb], 0)
    prism('Tischfuss', [(-0.85, -0.3), (0.85, -0.3), (0.5, 0.25), (-0.5, 0.25)], 0.05, 0.76, M['graphit'], 'Z', 0.03); box('Fusslicht', 1.5, 0.02, 0.4, 0, -0.312, 0.42, M['led_fluss'], 0); prism('Tischplatte unten', [(-1.0, -0.42), (1.0, -0.42), (0.7, 0.32), (-0.7, 0.32)], 0.0, 0.06, M['chrom'], 'Z', 0.014)
    for i in range(4):
        a = PI + (i + 0.5) * PI / 4; ux, uy = math.cos(a), math.sin(a) * 0.92; ring('Einsatzkreis', 0.09, 0.006, (ux * 1.02, 0.35 + uy * 1.02, f + 0.003), (0, 0, 1), M['p_' + fb], 24)
        for q in range(2): box('Karte', 0.063, 0.088, 0.002, ux * 0.74 + q * 0.035, 0.35 + uy * 0.74 + q * 0.02, f + 0.003 + q * 0.002, M['porz'], 0, (0, 0, a + PI / 2))
        hocker(ux * 1.82, 0.35 + uy * 1.86, pol, 0.58, fa)
    tinte('SIEBZEHN UND VIER ZAHLT 3 : 2', 0.075, (0, -0.05, f + 0.002), (1, 0, 0), (0, 1, 0), 'txtp', 'CENTER'); tinte('GEBER BLEIBT AB 17 STEHEN', 0.055, (0, -0.17, f + 0.002), (1, 0, 0), (0, 1, 0), 'txtp', 'CENTER')
    box('Kartenschuh', 0.16, 0.28, 0.12, 0.72, 0.16, f + 0.06, M['lack'], 0.03); box('Schuhlicht', 0.12, 0.01, 0.02, 0.72, 0.015, f + 0.07, M['n_' + fa], 0); box('Markenfach', 0.62, 0.16, 0.03, -0.1, 0.24, f + 0.01, M['lack'], 0.006)
    for q in range(7): cyl('Markenrolle', 0.021, 0.12, -0.36 + q * 0.087, 0.24, f + 0.035, M[('gold', 'lpink', 'lturk', 'lviol')[q % 4]], 'Y', n=14, bev=0)
    for (x, y, k) in ((0.35, -0.5, 4), (-0.45, -0.42, 3), (-0.38, -0.46, 2)): cyl('Marken', 0.02, 0.005 * k, x, y, f + 0.0025 * k, M['gold'], 'Z', n=16, bev=0)
    # Lichtkranz über dem Tisch: zwei Ringe, dazwischen Fransen aus Lichtstäben
    for (r, z, m, rr) in ((1.45, 3.05, 'n_' + fa, 0.022), (1.45, 3.22, 'regen', 0.018), (1.02, 2.86, 'n_' + fb, 0.018)): ring('Kranzrohr', r, rr, (0, -0.2, z), (0, 0, 1), M[m], 48)
    bm_ring('Kranzband', 1.38, 1.52, 3.08, 3.19, (0, -0.2), M['graphit']); bm_ring('Kranzband', 0.97, 1.07, 2.89, 2.97, (0, -0.2), M['graphit'])
    for q in range(36): t = q * PI / 18; ln = 0.16 + 0.1 * math.sin(q * PI / 3); cyl('Franse', 0.009, ln, math.cos(t) * 1.45, -0.2 + math.sin(t) * 1.45, 3.02 - ln / 2, M['staebe'], 'Z', n=5, bev=0)
    for q in range(3): t = q * 2 * PI / 3; pipe('Kranzseil', [(math.cos(t) * 1.4, -0.2 + math.sin(t) * 1.4, 3.18), (math.cos(t) * 0.7, -0.2 + math.sin(t) * 0.7, H_SAAL)], 0.006, M['chrom'], res=0); pipe('Kranzseil', [(math.cos(t) * 1.02, -0.2 + math.sin(t) * 1.02, 2.96), (math.cos(t) * 1.4, -0.2 + math.sin(t) * 1.4, 3.1)], 0.006, M['chrom'], res=0)
    strahl('Tischlampe', (0, -0.2, 2.84), (0, 0, 0), 1.2, 1.2, 85, (1.0, 0.92, 0.98)); strahl('Kranzschein', (0, -0.2, 2.8), (0, 0, 0), 2.0, 2.0, 38, fa)
def bm_ring(name, r0, r1, z0, z1, c, m, n=48):      # flacher Ring mit rechteckigem Querschnitt
    bm = bmesh.new(); P = [[bm.verts.new((c[0] + math.cos(a * 2 * PI / n) * r, c[1] + math.sin(a * 2 * PI / n) * r, z)) for a in range(n)] for r, z in ((r0, z0), (r1, z0), (r1, z1), (r0, z1))]
    for q in range(4):
        A, B = P[q], P[(q + 1) % 4]
        for i in range(n): bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); return link(bpy.data.objects.new(name, me))
def tresenkoerper(ln, tag, m='lack', fa='pink', fb='cyan', front='stviol'):      # Tresen mit gestepptem Feld, Leuchtkanten und Schrift
    box('Tresen', ln, 0.7, 1.02, 0, 0, 0.53, M[m], 0.03); box('Tresenplatte', ln + 0.16, 0.86, 0.05, 0, 0, 1.065, M['lack'], 0.014); box('Plattenkante', ln + 0.18, 0.88, 0.014, 0, 0, 1.03, M['chrom'], 0); box('Tresenlicht', ln + 0.02, 0.02, 0.024, 0, -0.37, 1.0, M['n_' + fa], 0); box('Tresensockel', ln - 0.1, 0.6, 0.1, 0, 0, 0.05, M['graphit'], 0); box('Sockellicht', ln - 0.06, 0.02, 0.03, 0, -0.34, 0.06, M['l_' + fb], 0)
    box('Tresenfeld', ln - 0.24, 0.05, 0.72, 0, -0.36, 0.55, M[front], 0.02); strahl('Tresenschein', (0, -0.5, 0.95), (math.radians(20), 0, 0), ln - 0.3, 0.1, 10 * ln / 4, fa); strahl('Sockelschein', (0, -0.42, 0.14), (0, 0, 0), ln - 0.3, 0.12, 5, fb)
    if tag: box('Tresentafel', ln * 0.84, 0.02, 0.3, 0, -0.395, 0.56, M['lack'], 0.008); tinte(tag, 0.17, (0, -0.408, 0.5), FX, FY, 'f_' + fa, 'CENTER')
def schild(s, ln, z=3.1, y=0.0, fa='amber', fb='viol', zeichen=None, sz=0.46):      # großes Neonschild auf schwarzem Träger
    box('Schildtraeger', ln, 0.12, 0.86, 0, y, z, M['lack'], 0.04)
    for sg in (-1, 1): box('Schildkante', ln - 0.06, 0.14, 0.02, 0, y, z + sg * 0.4, M['chrom'], 0.004)
    vorn([(-ln / 2 + 0.06, y - 0.085, z - 0.36), (ln / 2 - 0.06, y - 0.085, z - 0.36), (ln / 2 - 0.06, y - 0.085, z + 0.36), (-ln / 2 + 0.06, y - 0.085, z + 0.36)], 'l_' + fb, 0.013, True, 0.12); neontext(s, sz, (0, y - 0.066, z - sz * 0.34), FX, FY, fa)
    if zeichen:
        for sg in (-1, 1): form(zeichen, (sg * (ln / 2 - 0.42), y - 0.066, z), FX, FY, 0.26)
    strahl('Schildschein', (0, y - 0.35, z), (math.radians(80), 0, 0), ln * 0.9, 0.6, 42, fa)
def p_kasse():      # Markenkasse: goldener Schalter, links und rechts Röhren voller Marken
    tresenkoerper(5.0, '1 MARKE = 5 CREDITS  ·  KEIN RÜCKTAUSCH', 'gold', 'amber', 'viol', 'stviol'); schild('MARKENKASSE', 5.2, 3.3, 0.05, 'amber', 'viol', 'stern', 0.5); R = random.Random(2)
    for sg in (-1, 1):
        x = sg * 2.2; cyl('Markenrohr Fuss', 0.3, 0.16, x, 0.05, 1.17, M['gold'], 'Z', n=32, bev=0.02); cyl('Markenrohr Kopf', 0.3, 0.16, x, 0.05, 2.8, M['gold'], 'Z', n=32, bev=0.02); cyl('Markenrohr', 0.25, 1.5, x, 0.05, 2.0, M['lens'], 'Z', n=32, bev=0); cyl('Rohrlicht', 0.03, 1.5, x, 0.05, 2.0, M['n_amber'], 'Z', n=8, bev=0)
        for q in range(130): a, r = R.uniform(0, 2 * PI), R.uniform(0.06, 0.2); cyl('Marke', 0.045, 0.01, x + math.cos(a) * r, 0.05 + math.sin(a) * r, 1.28 + 0.75 * (q / 130) + R.uniform(0, 0.05), M['gold' if q % 5 else 'chromv'], 'Z', n=10, bev=0).rotation_euler = (R.uniform(-0.9, 0.9), R.uniform(-0.9, 0.9), 0)
        point('Rohrschein', (x * 0.88, -0.35, 2.1), 14, AMBER, 0.15)
        for z in (1.3, 1.65, 2.0, 2.35, 2.7): ring('Rohrreif', 0.262, 0.008, (x, 0.05, z), (0, 0, 1), M['gold'], 28)
    box('Schalterglas', 3.6, 0.012, 0.9, 0, 0.0, 1.75, M['lens'], 0); [box('Glashalter', 0.05, 0.05, 1.75, sg * 1.82, 0.0, 1.95, M['chrom'], 0.01) for sg in (-1, 1)]; box('Glaskante', 3.6, 0.02, 0.016, 0, 0.0, 2.21, M['n_viol'], 0)
    box('Zahlteller', 0.5, 0.3, 0.02, 0, -0.18, 1.1, M['gold'], 0.006); box('Kassenschirm', 0.5, 0.03, 0.32, -1.1, 0.12, 1.36, M['lack'], 0.02, (-0.2, 0, 0)); box('Schirmbild', 0.45, 0.004, 0.27, -1.1, 0.1, 1.36, M['schirm'], 0, (-0.2, 0, 0))
    for (x, k) in ((-0.13, 9), (-0.07, 6), (0.0, 11), (0.09, 4)): cyl('Marken', 0.024, 0.006 * k, x, -0.15, 1.11 + 0.003 * k, M['gold'], 'Z', n=16, bev=0)
    strahl('Kassenlicht', (0, -0.3, 2.8), (0, 0, 0), 3.5, 0.3, 60, (1.0, 0.86, 0.75))
def p_preise():      # Preisschalter: runde Perltheke mit Glasauslage, darüber das Schild
    tresenkoerper(4.4, 'GEWONNEN WIRD ZUM ZEIGEN', 'perl', 'pink', 'turk', 'stpink'); schild('PREISE', 4.4, 3.35, 0.2, 'pink', 'turk', 'herz', 0.56); [box('Schildpfosten', 0.08, 0.08, 1.9, sg * 1.95, 0.2, 2.0, M['chrom'], 0.02) for sg in (-1, 1)]
    box('Auslage', 2.4, 0.5, 0.02, -0.6, -0.05, 1.1, M['s_pink'], 0); [cyl('Marke gefasst', 0.06, 0.014, x, -0.05, 1.12, M['gold'], 'Z', n=24, bev=0.003) for x in (-1.5, -1.3, -1.1)]; glocke(-0.45, -0.05, 1.115, 0.1)
    box('Schirmkasten', 0.56, 0.04, 0.36, 1.2, 0.1, 1.36, M['perl'], 0.03, (-0.2, 0, 0)); box('Schirmbild', 0.5, 0.004, 0.3, 1.2, 0.078, 1.36, M['schirm'], 0, (-0.2, 0, 0)); strahl('Preislicht', (0, -0.2, 2.85), (0, 0, 0), 3.5, 0.3, 60, (1.0, 0.95, 0.98))
def vitrine(fa):      # Schaukapsel: runder Sockel, Glaszylinder, leuchtender Deckel
    cyl('Kapselsockel', 0.5, 0.74, 0, 0, 0.38, M['perl'], 'Z', n=40, bev=0.05, r2=0.44); ring('Kapsellicht', 0.47, 0.016, (0, 0, 0.8), (0, 0, 1), M['n_' + fa], 40); cyl('Kapselteller', 0.44, 0.03, 0, 0, 0.8, M['lack'], 'Z', n=40, bev=0.006); cyl('Kapselglas', 0.43, 1.2, 0, 0, 1.42, M['lens'], 'Z', n=40, bev=0)
    cyl('Kapseldeckel', 0.46, 0.16, 0, 0, 2.1, M['perl'], 'Z', n=40, bev=0.05); cyl('Deckellicht', 0.36, 0.01, 0, 0, 2.015, M['f_weiss'], 'Z', n=36, bev=0); ring('Kapsellicht', 0.465, 0.012, (0, 0, 2.05), (0, 0, 1), M['l_' + fa], 40); ring('Fusslicht', 0.5, 0.014, (0, 0, 0.04), (0, 0, 1), M['n_' + fa], 40)
    strahl('Kapselspot', (0, 0, 2.0), (0, 0, 0), 0.5, 0.5, 26, (1.0, 0.95, 0.98)); point('Kapselschein', (0, -0.62, 0.3), 5, FARBE[fa], 0.1)
def preisschild(n, p): box('Preisschild', 0.46, 0.02, 0.15, 0, -0.5, 0.62, M['lack'], 0.01, (-0.14, 0, 0)); tinte(n, 0.05, (0, -0.514, 0.635), FX, FY, 'txtp', 'CENTER'); tinte('%s Marken' % p, 0.05, (0, -0.522, 0.575), FX, FY, 'f_amber', 'CENTER')
def p_vit_glocke(): vitrine('amber'); pipe('Glockenbock', [(-0.24, 0.03, 0.81), (-0.24, 0.03, 1.42), (0.24, 0.03, 1.42), (0.24, 0.03, 0.81)], 0.014, M['chrom'], 0.06); glocke(0, 0.03, 1.0, 0.17); cyl('Aufhaengung', 0.012, 0.18, 0, 0.03, 1.33, M['chrom'], 'Z', n=8, bev=0); preisschild('Schichtglocke', 420)
def p_vit_blatt():
    vitrine('pink'); box('Blattstaffel', 0.56, 0.03, 0.66, 0, 0.1, 1.24, M['chromv'], 0.01, (-0.12, 0, 0)); box('Blattgrund', 0.5, 0.012, 0.6, 0, 0.078, 1.24, M['filzv'], 0, (-0.12, 0, 0))
    for (x, s, m, r) in ((-0.11, 'A', 'txtn', 0.08), (0.11, 'K', 'plak1', -0.08)): box('Schaukarte', 0.2, 0.006, 0.29, x, 0.066, 1.24, M['porz'], 0.002, (-0.12, r, 0)); tinte(s, 0.19, (x, 0.056, 1.18), FX, FY, m, 'CENTER')
    preisschild('Gerahmtes Blatt', 180)
def p_vit_lack():      # Lackmuster: zwei Rumpfbleche in Salonrot und Nachtschicht
    vitrine('cyan'); [box('Musterblech', 0.3, 0.03, 0.62, x, 0.04, 1.2, M[m], 0.03, (-0.2, 0, 0)) for x, m in ((-0.17, 'lk1'), (0.17, 'lk2'))]; preisschild('Schiffslack', '800 und 1.200')
def p_vit_kleid():      # Schneiderpuppe mit der Geberweste
    vitrine('turk'); cyl('Bueste', 0.13, 0.42, 0, 0.03, 1.32, M['ledp'], 'Z', n=24, bev=0.05, r2=0.17); cyl('Bueste Schulter', 0.17, 0.12, 0, 0.03, 1.58, M['ledp'], 'Z', n=24, bev=0.03, r2=0.07); cyl('Bueste Hals', 0.05, 0.08, 0, 0.03, 1.67, M['porz'], 'Z', n=16, bev=0.01); cyl('Buestenfuss', 0.02, 0.3, 0, 0.03, 0.97, M['chrom'], 'Z', n=10, bev=0); [cyl('Westenknopf', 0.012, 0.012, 0, -0.115 - q * 0.004, 1.2 + q * 0.08, M['gold'], 'Y', n=10, bev=0) for q in range(4)]; preisschild('Weste und Overall', '480 und 260')
def p_bartresen():      # Bartheke, 7 m: Front aus leuchtendem Stein, Zapfsäule, Gläser, Hocker
    ln = 7.0; tresenkoerper(ln, '', 'lack', 'cyan', 'turk', 'lack')
    for q in range(7): box('Leuchtstein', 0.92, 0.03, 0.66, -3.0 + q * 1.0, -0.372, 0.55, M['wasser' if q % 2 else 'led_fluss'], 0); box('Steinfuge', 0.03, 0.05, 0.72, -2.5 + q * 1.0, -0.375, 0.55, M['chrom'], 0.006) if q < 6 else None
    cyl('Fussreling', 0.025, ln - 0.2, 0, -0.56, 0.2, M['chrom'], 'X', n=14, bev=0)
    for q in range(6): pipe('Relinghalter', [(-3.0 + q * 1.2, -0.36, 0.2), (-3.0 + q * 1.2, -0.56, 0.2)], 0.012, M['chrom'], res=1); hocker(-3.0 + q * 1.2, -0.98, ('ledt', 'ledv', 'ledp', 'leda')[q % 4], 0.74, ('turk', 'viol', 'pink', 'amber')[q % 4])
    box('Zapfsaeule', 0.7, 0.12, 0.12, -0.42, 0.05, 1.42, M['chrom'], 0.04); cyl('Saeulenrohr', 0.05, 0.34, -0.42, 0.05, 1.24, M['chrom'], 'Z', n=18, bev=0.006); R = random.Random(8)
    for q, x in enumerate((-0.66, -0.5, -0.34, -0.18)): cyl('Zapfhahn', 0.016, 0.2, x, -0.02, 1.56, M['f_' + ('pink', 'amber', 'lime', 'cyan')[q]], 'Z', n=10, bev=0)
    for q, x in enumerate((-2.7, -2.5, -1.7, 0.7, 0.9, 1.6, 2.8)): fc = ('pink', 'cyan', 'amber', 'lime', 'viol', 'turk', 'rot')[q]; y = -0.2 + R.uniform(-0.05, 0.05); cyl('Glas', 0.034, 0.12, x, y, 1.15, M['f_' + fc], 'Z', n=14, bev=0, r2=0.044); pipe('Strohhalm', [(x, y, 1.12), (x + 0.03, y, 1.32)], 0.004, M['txtp'], res=0)
    for q in range(3):      # Ringe über der Theke
        x = -2.3 + q * 2.3; fc = ('turk', 'viol', 'cyan')[q]; ring('Barring', 0.42, 0.02, (x, -0.1, 2.75), (0, 0, 1), M['n_' + fc], 36); ring('Barring', 0.28, 0.014, (x, -0.1, 2.62), (0, 0, 1), M['regen'], 30); [pipe('Bar Pendel', [(x + math.cos(t) * 0.42, -0.1 + math.sin(t) * 0.42, 2.76), (x, -0.1, 3.6), (x, -0.1, H_SAAL)], 0.005, M['chrom'], res=0) for t in (0, 2.09, 4.19)]; strahl('Barpendel', (x, -0.1, 2.6), (0, 0, 0), 0.6, 0.6, 34, (0.9, 0.9, 1.0))
def p_sitzgruppe_(pol, fc):      # Sitzmuschel: gebogenes Sofa um einen leuchtenden Tisch
    n = 9
    for i in range(n):
        a = PI * 0.0 + (i + 0.5) * PI / n; x, y = math.cos(a) * 1.02, math.sin(a) * 0.85 - 0.25; r = a + PI / 2
        box('Sofasitz', 0.42, 0.62, 0.24, x, y, 0.34, M[pol], 0.06, (0, 0, r)); box('Sofalehne', 0.42, 0.2, 0.6, math.cos(a) * 1.3, math.sin(a) * 1.1 - 0.25, 0.7, M[pol], 0.07, (0, 0, r)); box('Sofasockel', 0.4, 0.5, 0.14, x * 1.04, y * 1.02, 0.13, M['lack'], 0.01, (0, 0, r))
    pipe('Sofalicht', [(math.cos(i * PI / 20) * 0.75, math.sin(i * PI / 20) * 0.6 - 0.25, 0.1) for i in range(21)], 0.014, M['n_' + fc], res=1)
    cyl('Leuchttisch', 0.4, 0.04, 0, -0.2, 0.56, M['lens'], 'Z', n=36, bev=0.008); cyl('Tischkern', 0.12, 0.5, 0, -0.2, 0.29, M['p_' + fc], 'Z', n=20, bev=0, r2=0.2); cyl('Tischteller', 0.3, 0.04, 0, -0.2, 0.02, M['chrom'], 'Z', n=28, bev=0.01); ring('Tischring', 0.4, 0.01, (0, -0.2, 0.56), (0, 0, 1), M['chrom'], 36); point('Tischschein', (0, -0.2, 0.85), 14, FARBE[fc], 0.15)
    for (x, y, f2) in ((-0.18, -0.12, 'amber'), (0.16, -0.3, 'pink')): cyl('Glas', 0.034, 0.11, x, y, 0.635, M['f_' + f2], 'Z', n=12, bev=0, r2=0.042)
def p_buehne():      # Klangbühne: Pult, Boxentürme, Leuchtwand mit Balken im Takt, Traverse
    prism('Buehnenboden', [(-2.4, -1.1), (2.4, -1.1), (2.7, -0.7), (2.7, 0.9), (-2.7, 0.9), (-2.7, -0.7)], 0.0, 0.24, M['lack'], 'Z', 0.02); vorn([(-2.72, 0.88, 0.2), (-2.72, -0.71, 0.2), (-2.41, -1.12, 0.2), (2.41, -1.12, 0.2), (2.72, -0.71, 0.2), (2.72, 0.88, 0.2)], 'l_pink', 0.014, False)
    box('Schirmkasten', 3.6, 0.12, 2.6, 0, 0.84, 1.75, M['anthra'], 0.02); box('Leuchtwand', 3.46, 0.01, 2.46, 0, 0.775, 1.75, M['led_balken'], 0)
    prism('Klangpult', [(-1.0, -0.35), (1.0, -0.35), (0.8, 0.12), (-0.8, 0.12)], 0.24, 1.16, M['graphit'], 'Z', 0.02); prism('Pultfront', [(-0.98, -0.372), (0.98, -0.372), (0.98, -0.352), (-0.98, -0.352)], 0.34, 1.06, M['led_tunnel'], 'Z', 0); box('Pultplatte', 2.0, 0.6, 0.05, 0, -0.1, 1.18, M['lack'], 0.014)
    for sg in (-1, 1): cyl('Plattenteller', 0.17, 0.03, sg * 0.62, -0.1, 1.22, M['chrom'], 'Z', n=32, bev=0.004); ring('Tellerlicht', 0.175, 0.008, (sg * 0.62, -0.1, 1.225), (0, 0, 1), M['n_cyan'], 28); cyl('Platte', 0.15, 0.01, sg * 0.62, -0.1, 1.24, M['lack'], 'Z', n=32, bev=0)
    for q in range(24): box('Regler', 0.022, 0.022, 0.03, -0.3 + (q % 8) * 0.085, -0.24 + (q // 8) * 0.1, 1.215, M['f_' + ('pink', 'cyan', 'lime', 'amber', 'viol')[q % 5]], 0)
    for sg in (-1, 1):
        for z in (0.62, 1.38, 2.14): box('Boxenturm', 0.78, 0.7, 0.74, sg * 2.2, 0.4, z, M['anthra'], 0.02); cyl('Membranring', 0.29, 0.03, sg * 2.2, 0.04, z, M['chrom'], 'Y', n=32, bev=0.006); cyl('Membran', 0.25, 0.04, sg * 2.2, 0.035, z, M['lack'], 'Y', n=32, bev=0, r2=0.1); ring('Boxenlicht', 0.31, 0.01, (sg * 2.2, 0.03, z), (0, 1, 0), M['p_' + ('pink' if sg < 0 else 'cyan')], 32)
        roehre([(sg * 2.68, 0.0, 0.3), (sg * 2.68, 0.0, 3.4)], 'regen', 0.022)
    for (y, z) in ((0.0, 3.4), (0.3, 3.4), (0.15, 3.66)): cyl('Traverse', 0.025, 5.4, 0, y, z, M['chrom'], 'X', n=8, bev=0)
    for q in range(18): x = -2.6 + q * 0.3; pipe('Strebe', [(x, 0.0, 3.4), (x + 0.15, 0.15, 3.66), (x + 0.3, 0.3, 3.4)], 0.01, M['chrom'], res=0)
    for q in range(5): x = -2.0 + q; fc = ('pink', 'viol', 'cyan', 'turk', 'amber')[q]; cyl('Scheinwerfer', 0.09, 0.26, x, 0.0, 3.2, M['lack'], 'Z', n=16, bev=0.01, r2=0.06); cyl('Linse', 0.08, 0.01, x, 0.0, 3.065, M['f_' + fc], 'Z', n=16, bev=0); strahl('Scheinwerferlicht', (x, -0.05, 3.03), (math.radians(-28), 0, 0), 0.16, 0.16, 38, fc)
    strahl('Wandschein', (0, 0.6, 1.7), (math.radians(90), 0, 0), 3.2, 2.0, 55, 'pink')
def p_rondell():      # Mitte des Spieldecks: der Glockenturm. Leuchtsäule, runde Bank, darüber der Kranz und die große Glocke (Hologramm im Spiel)
    cyl('Rondellsockel', 1.4, 0.2, 0, 0, 0.12, M['lack'], 'Z', n=48, bev=0.014); ring('Sockellicht', 1.41, 0.018, (0, 0, 0.05), (0, 0, 1), M['l_pink'], 56); cyl('Rondellsitz', 1.45, 0.2, 0, 0, 0.36, M['ledv'], 'Z', n=48, bev=0.07); cyl('Rondelllehne', 0.86, 0.56, 0, 0, 0.72, M['stpink'], 'Z', n=48, bev=0.04, r2=0.72); ring('Lehnenlicht', 0.73, 0.018, (0, 0, 1.02), (0, 0, 1), M['n_cyan'], 48)
    cyl('Leuchtsaeule', 0.46, 1.7, 0, 0, 1.85, M['led_fluss'], 'Z', n=48, bev=0); [bm_ring('Saeulenband', 0.44, 0.52, z, z + 0.07, (0, 0), M['chrom']) for z in (1.0, 1.55, 2.1, 2.66)]; cyl('Saeulenkopf', 0.8, 0.14, 0, 0, 2.8, M['chrom'], 'Z', n=48, bev=0.03, r2=0.55); cyl('Strahlerteller', 0.5, 0.02, 0, 0, 2.885, M['f_cyan'], 'Z', n=40, bev=0)
    for (r, z, m, rr) in ((1.7, 4.75, 'l_amber', 0.03), (1.7, 4.95, 'regen', 0.022), (2.05, 5.2, 'n_pink', 0.024), (1.35, 4.55, 'n_cyan', 0.02)): ring('Kranz', r, rr, (0, 0, z), (0, 0, 1), M[m], 64)
    bm_ring('Kranzband', 1.62, 1.78, 4.79, 4.91, (0, 0), M['chrom'], 64); bm_ring('Kranzband', 1.97, 2.13, 5.24, 5.34, (0, 0), M['graphit'], 64)
    for a in range(48): t = a * PI / 24; ln = 0.3 + 0.14 * math.sin(a * PI / 4); cyl('Franse', 0.011, ln, math.cos(t) * 2.05, math.sin(t) * 2.05, 5.16 - ln / 2, M['staebe'], 'Z', n=5, bev=0)
    for a in range(6): t = a * PI / 3; pipe('Kranzseil', [(math.cos(t) * 1.7, math.sin(t) * 1.7, 4.9), (math.cos(t) * 2.05, math.sin(t) * 2.05, 5.3), (math.cos(t) * 2.05, math.sin(t) * 2.05, H_SAAL)], 0.008, M['chrom'], res=0)
    strahl('Kranzlicht', (0, 0, 4.5), (0, 0, 0), 2.6, 2.6, 120, (1.0, 0.72, 0.5)); point('Turmschein', (0, 0, 3.3), 60, CYAN, 0.4); [point('Saeulenschein', (math.cos(t) * 1.0, math.sin(t) * 1.0, 1.9), 9, PINK, 0.2) for t in (0.8, 2.9, 5.0)]
def p_absperrkordel():      # zwei Leuchtpfosten mit Lichtseil
    for x in (-0.75, 0.75): cyl('Pfostenfuss', 0.15, 0.03, x, 0, 0.03, M['chrom'], 'Z', n=24, bev=0.008); cyl('Pfosten', 0.03, 0.85, x, 0, 0.46, M['lack'], 'Z', n=14, bev=0); ring('Pfostenlicht', 0.033, 0.007, (x, 0, 0.7), (0, 0, 1), M['n_amber'], 14); kugel('Pfostenknauf', 0.05, x, 0, 0.92, M['f_amber'], n=14)
    cable((-0.75, 0, 0.84), (0.75, 0, 0.84), 0.014, M['l_viol'], sag=0.2, name='Lichtseil')
def p_kuebel():      # Pflanzkübel mit Leuchtrand und großen Blättern
    prism('Pflanzkuebel', [(math.cos(a * PI / 3) * 0.3, math.sin(a * PI / 3) * 0.3) for a in range(6)], 0.02, 0.5, M['lack'], 'Z', 0.02); roehre([(math.cos(a * PI / 3) * 0.31, math.sin(a * PI / 3) * 0.31, 0.44) for a in range(6)], 'n_turk', 0.01, True); cyl('Kuebelerde', 0.25, 0.02, 0, 0, 0.5, M['erde'], 'Z', n=12, bev=0)
    plant(0, 0, 0.5, 1.3, random.Random(11), M['blatt'], 13); plant(0, 0, 0.5, 0.85, random.Random(9), M['blatt2'], 11); point('Kuebelschein', (0.0, 0, 0.68), 7, (0.5, 1.0, 0.7), 0.05)
def p_schleuse():      # Eingang vom Hangar: großes Neonportal mit dem Schiffsnamen
    xa, xb = -HALF - 0.14, -HALF + 0.02; hw, hh = DOOR_W / 2, DOOR_H
    prism('Schleusenrahmen', [(-3.4, 0.0), (-hw - 0.05, 0.0), (-hw - 0.05, hh + 0.05), (hw + 0.05, hh + 0.05), (hw + 0.05, 0.0), (3.4, 0.0), (3.4, 4.9), (3.0, 5.3), (-3.0, 5.3), (-3.4, 4.9)], xa, xb, M['lack'], 'X', 0.03)
    for (d, m, r) in ((0.12, 'n_pink', 0.02), (0.26, 'regen', 0.026), (0.4, 'n_cyan', 0.02)): roehre([(xa - 0.03, -hw - d, 0.1), (xa - 0.03, -hw - d, hh + d), (xa - 0.03, hw + d, hh + d), (xa - 0.03, hw + d, 0.1)], m, r, False, 0.2)
    neontext('FEIERABEND', 0.72, (xa - 0.01, 0, hh + 0.72), RIGHT_X, RIGHT_Y, 'pink'); neontext('SPIEL · MUSIK · NACHT', 0.24, (xa - 0.01, 0, hh + 1.45), RIGHT_X, RIGHT_Y, 'cyan', grund=False)
    for sg, z_ in ((-1, 'glocke'), (1, 'wuerfel')): form(z_, (xa - 0.01, sg * 2.72, 2.4), RIGHT_X, RIGHT_Y, 0.42)
def p_auskunft(): tresenkoerper(2.2, 'BORDSERVICE', 'lviol', 'viol', 'amber', 'stviol'); box('Schirmgehaeuse', 0.56, 0.05, 0.38, -0.55, 0.1, 1.3, M['lack'], 0.02, (0.25, 0, 0)); box('Schirmbild', 0.5, 0.006, 0.32, -0.55, 0.128, 1.305, M['schirm'], 0, (0.25, 0, 0)); glocke(0.5, -0.1, 1.09, 0.06)
def p_kartentisch():      # Galaxiekarte: leuchtender Tisch, darüber das Hologramm der Sektoren (im Spiel)
    cyl('Kartensaeule', 0.3, 0.8, 0, 0, 0.4, M['graphit'], 'Z', n=28, bev=0.01, r2=0.5); cyl('Kartenfuss', 0.6, 0.06, 0, 0, 0.03, M['chrom'], 'Z', n=36, bev=0.014); cyl('Kartentisch', 1.0, 0.1, 0, 0, 0.85, M['lack'], 'Z', n=48, bev=0.02); ring('Kartenrand', 0.98, 0.018, (0, 0, 0.905), (0, 0, 1), M['n_cyan'], 48); ring('Kartenrand', 0.7, 0.01, (0, 0, 0.906), (0, 0, 1), M['l_viol'], 48); cyl('Kartenbild', 0.66, 0.01, 0, 0, 0.9, M['s_cyan'], 'Z', n=48, bev=0); point('Kartenschein', (0, 0, 1.4), 26, CYAN, 0.2)
def p_wuerfelsitz():      # Leuchtwürfel als Hocker
    box('Leuchtwuerfel', 0.46, 0.46, 0.46, 0, 0, 0.24, M['lack'], 0.05); [box('Wuerfelauge', 0.09, 0.006, 0.09, dx, -0.232, 0.24 + dz, M['f_turk'], 0) for dx, dz in ((-0.12, -0.12), (0.12, 0.12), (0, 0))]; [box('Wuerfelauge', 0.006, 0.09, 0.09, sg * 0.232, dy, 0.24 + dz, M['f_pink'], 0) for sg in (-1, 1) for dy, dz in ((-0.12, 0.12), (0.12, -0.12))]
def p_boje_():      # frei stehende Reklamesäule in der Straße
    cyl('Saeulenfuss', 0.34, 0.12, 0, 0, 0.06, M['chrom'], 'Z', n=32, bev=0.02); cyl('Reklamesaeule', 0.28, 1.9, 0, 0, 1.08, M['led_fluss'], 'Z', n=36, bev=0); [bm_ring('Saeulenband', 0.26, 0.32, z, z + 0.05, (0, 0), M['chrom'], 36) for z in (0.12, 1.05, 2.0)]; cyl('Saeulendach', 0.36, 0.1, 0, 0, 2.1, M['lack'], 'Z', n=32, bev=0.03, r2=0.2); point('Saeulenschein', (0.5, 0, 1.2), 9, PINK, 0.2)
PROP.clear(); PROP.update({n[2:]: f for n, f in list(globals().items()) if n.startswith('p_') and callable(f) and f.__code__.co_filename.endswith('fe_kit.py') and n != 'p_sitzgruppe_'})
PROP['saeule'] = PROP.pop('boje_')
PROP.update({'automat_' + v: (lambda v=v: automat_(v)) for v in AUTO_FARBE}); PROP['hocker'] = lambda: hocker(0, 0)
PROP.update({'spieltisch_1': lambda: spieltisch_('filzv', 'pink', 'cyan', 'ledv'), 'spieltisch_2': lambda: spieltisch_('filzt', 'turk', 'amber', 'ledt'), 'spieltisch_3': lambda: spieltisch_('filzp', 'viol', 'lime', 'ledp')})
PROP.update({'sitzgruppe_' + k: (lambda p=p, f=f: p_sitzgruppe_(p, f)) for k, p, f in (('pink', 'ledp', 'pink'), ('turk', 'ledt', 'turk'), ('viol', 'ledv', 'viol'), ('amber', 'leda', 'amber'))})
