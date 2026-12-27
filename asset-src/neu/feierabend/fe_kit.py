# Baukasten der „Feierabend“, dritte Fassung, Teil 3: Türen, Wände, Decken, Böden, Wandfüllungen, Einrichtung. Läuft nach fe_mat.py und fe_spiel.py.
#   Passage       schwarzer Marmor, Nussbaum, Champagner; Lichtvoute, dünne Akzentlinie
#   Markenkasse   heller Marmor, hinterleuchteter Onyx, Messing
#   Preisschalter Sandstoff, Nussbaumparkett, Schaukapseln wie beim Juwelier
#   Spieldeck     Saalteppich, geriffelter Nussbaum, Lederwülste, Kassettendecke mit Lüstern; oben ein ruhiges Leuchtband
#   Bar           dunkle Holzleisten, Petrol-Leder, Onyxtheke, Flaschenwand, Panoramafenster

# =====================================================================================
# Türen, Ecken (alle Räume)
# =====================================================================================
AKZENT = {'gang0': 'pink', 'gang1': 'cyan', 'gang2': 'pink', 'raumK': 'amber', 'raumV': 'weiss', 'raumS': 'pink', 'raumB': 'turk'}
ART = ['gang0']
def akz(): return AKZENT.get(ART[0], AKZENT.get(ART[0][:5], 'warm'))
def wanduhr(x, y, z, r=0.2):
    dreh('Uhrring', [(r * 0.9, 0), (r * 1.02, 0), (r * 1.05, 0.012), (r, 0.030), (r * 0.94, 0.026), (r * 0.92, 0.012)], x, y, z, 'champ', 40, 'X'); zyl('Zifferblatt', r * 0.93, 0.008, x + 0.008, y, z, 'elfen', 'X', 40)
    for i in range(12): a = i * PI / 6; bx('Stundenstrich', 0.003, 0.008, r * (0.16 if i % 3 == 0 else 0.09), x + 0.0135, y + math.sin(a) * r * 0.78, z + math.cos(a) * r * 0.78, 'txtn', 0, (-a, 0, 0))
    for (a, l, b) in ((-1.0, 0.5, 0.012), (0.9, 0.72, 0.008)): bx('Zeiger', 0.003, b, r * l, x + 0.017, y + math.sin(a) * r * l * 0.42, z + math.cos(a) * r * l * 0.42, 'txtn', 0, (-a, 0, 0))
    zyl('Zeigernabe', 0.012, 0.012, x + 0.018, y, z, 'gold', 'X', 14)
def portal(h_ob):      # Tür 3,2 × 3,4 m: gestuftes Marmorportal mit Metallkanten, Lichtsaum dahinter, Leibung aus Nussbaum, Strahler im Sturz
    hw, hh = DOOR_W / 2, DOOR_H; hell = ART[0] in ('raumK', 'raumV'); st = 'marmorh' if hell else 'marmor'; fa = akz()
    for sy in (-1, 1):
        prism('Leibung', [(sy * hw, 0.0), (sy * (hw + 0.05), 0.0), (sy * (hw + 0.05), hh + 0.05), (sy * hw, hh + 0.05)], -HALF, -W, M['nussd'], 'X', 0)
        for x in (-W - 0.06, -W - 0.36, -HALF + 0.06): bx('Leibungsleiste', 0.018, 0.012, hh, x, sy * (hw - 0.005), hh / 2, 'champ')
        bx('Leibungssockel', HALF - W, 0.014, 0.16, -(HALF + W) / 2, sy * (hw - 0.006), 0.08, 'stahld')
        rb('Portalsockel', 0.19, 0.40, 0.24, -W + 0.095, sy * (hw + 0.185), 0.12, st, 0.008, 2); bx('Sockelleiste', 0.196, 0.406, 0.012, -W + 0.095, sy * (hw + 0.185), 0.246, 'gold', 0.002)
    A = [(0, 0), (0, 0.10), (0.018, 0.13), (0.06, 0.13), (0.07, 0.145), (0.25, 0.145), (0.26, 0.13), (0.30, 0.13), (0.318, 0.10), (0.318, 0)]; pf = lambda d, x=0.0: [(-W + x, -hw - d, 0.24), (-W + x, -hw - d, hh + d), (-W + x, hw + d, hh + d), (-W + x, hw + d, 0.24)][::-1]
    zug('Portalrahmen', A, pf(0.0), st, (1, 0, 0), winkel=25); [zug('Portalkante', [(-0.006, 0), (-0.006, 0.010), (0.006, 0.010), (0.006, 0)], pf(d, z), 'gold', (1, 0, 0), winkel=30) for d, z in ((0.012, 0.122), (0.306, 0.122))]; zug('Portallicht', [(-0.004, 0), (-0.004, 0.006), (0.004, 0.006), (0.004, 0)], pf(0.159, 0.145), 'n_' + ('warm' if hell else fa), (1, 0, 0), winkel=30)
    bx('Sturz', HALF - W, DOOR_W + 0.1, h_ob - hh - 0.02, -(HALF + W) / 2, 0, (hh + h_ob) / 2 + 0.01, 'nussd')
    rb('Tuerschild', 0.10, 2.7, 0.44, -W + 0.12, 0, hh + 0.60, 'lack', 0.012, 3); rahmen(0, hh + 0.60, 2.66, 0.40, 'champ', 0.012, 0.016, -W + 0.168); [bx('Schildlinie', 0.004, 2.5, 0.004, -W + 0.172, 0, hh + 0.60 + s * 0.17, 'gold') for s in (-1, 1)]
    for y in (-1.0, -0.33, 0.33, 1.0): lampe_ein(-(HALF + W) / 2, y, hh, 9)
    bx('Schwelle', HALF - W + 0.24, DOOR_W, 0.006, -(HALF + W) / 2 + 0.06, 0, 0.003, 'marmorh' if not hell else 'marmor'); [bx('Schwellenleiste', 0.018, DOOR_W, 0.008, x, 0, 0.004, 'gold') for x in (-W + 0.17, -HALF + 0.05)]
    strahl('Portalschein', (-W + 0.25, 0, hh + 0.36), (0, math.radians(20), 0), 0.1, 2.5, 5, 'warm')
def rahmen_tuer(h_ob):
    if ART[0].startswith('gang'): f = lambda a, b: (gang_unten(a, b), gang_oben(a, b)); o = gang_oben
    else: u, o = RAUMWAND[ART[0][4]]; f = lambda a, b: (u(a, b), o(a, b))
    bx('Wandgrund', 0.05, HALF - 1.6, h_ob, -W - 0.015, -(HALF + 1.6) / 2, h_ob / 2, 'satin'); bx('Wandgrund', 0.05, HALF - 1.6, h_ob, -W - 0.015, (HALF + 1.6) / 2, h_ob / 2, 'satin'); bx('Wandgrund', 0.05, 3.2, h_ob - DOOR_H, -W - 0.015, 0, (h_ob + DOOR_H) / 2, 'satin'); f(-HALF, -1.92); f(1.92, HALF); o(-1.92, 1.92); portal(h_ob)
def door_frame(closed, sign_text=''): rahmen_tuer(H_GANG + 0.1)
def corner_pillar():      # Innenecke der Passage: Pfeiler aus Marmor mit Metallkanten und schmaler Lichtfuge
    s = HALF - W + 0.05; c = -HALF + s / 2; e = -HALF + s; rb('Ecksaeule', s, s, H_GANG + 0.1, c, c, H_GANG / 2, 'marmor', 0.012, 2); rb('Eckfuss', s + 0.05, s + 0.05, 0.18, c, c, 0.09, 'marmorh', 0.008, 2); bx('Eckring', s + 0.056, s + 0.056, 0.012, c, c, 0.186, 'gold')
    for z in (3.10, 3.16): bx('Eckring', s + 0.016, s + 0.016, 0.014, c, c, z, 'champ')
    for (dx, dy) in ((0.004, -0.12), (-0.12, 0.004)): bx('Ecklicht', 0.010, 0.010, 2.4, e + dx, e + dy, 1.75, 'n_' + akz()); [bx('Ecklichtkappe', 0.022, 0.022, 0.03, e + dx, e + dy, z, 'champ', 0.003) for z in (0.54, 2.96)]
def wandleuchte(x, y, z, h=0.62, fa='warm', watt=9):      # schlanke Wandleuchte: Rückplatte, zwei Halter, geriffelter Glasstab, Kappen
    rb('Leuchtenplatte', 0.014, 0.10, h * 0.72, x + 0.007, y, z, 'champ', 0.005, 2); [zyl('Leuchtenhalter', 0.012, 0.075, x + 0.045, y, z + s * h * 0.30, 'champ', 'X', 10) for s in (-1, 1)]; [dreh('Halterring', [(0.026, -0.010), (0.031, -0.006), (0.031, 0.006), (0.026, 0.010)], x + 0.085, y, z + s * h * 0.30, 'champ', 16) for s in (-1, 1)]
    n = 24; prism('Leuchtenstab', [(x + 0.085 + math.cos(i * 2 * PI / n) * (0.024 if i % 2 else 0.021), y + math.sin(i * 2 * PI / n) * (0.024 if i % 2 else 0.021)) for i in range(n)], z - h / 2, z + h / 2, M['f_' + fa], 'Z', 0)
    for s in (-1, 1): dreh('Leuchtenkappe', [(0, 0), (0.026, 0), (0.028, 0.006), (0.027, 0.030), (0.014, 0.040), (0.006, 0.052), (0, 0.054)][::1 if s > 0 else 1], x + 0.085, y, z + s * h / 2, 'champ', 16).rotation_euler = (0 if s > 0 else PI, 0, 0)
    if watt: strahl('Leuchtenschein', (x + 0.16, y, z), (0, math.radians(-90), 0), h, 0.12, watt, fa); wandfluter((x + 0.10, y, z + h / 2 + 0.08), 0.06, 0.10, watt * 0.6, fa, True); wandfluter((x + 0.10, y, z - h / 2 - 0.08), 0.06, 0.10, watt * 0.6, fa)
def feld(y0, y1, z0, z1, m, x=-W, tief=0.022, leiste_='champ', rand=0.09):      # Wandtafel: erhabene Platte, eingelassener Rahmenstab
    w, h, y, z = y1 - y0, z1 - z0, (y0 + y1) / 2, (z0 + z1) / 2; rb('Tafel', tief, w - 0.012, h - 0.012, x + tief / 2, y, z, m, 0.004, 2)
    if leiste_ and w > 0.4: rahmen(y, z, w - rand * 2, h - rand * 2, leiste_, 0.012, 0.016, x + tief)

# =====================================================================================
# Passage
# =====================================================================================
def gang_unten(a, b):
    L = b - a; m = (a + b) / 2; leiste(P_SOCKEL(0.20), a, b, 0, 'marmorh', name='Sockel'); leiste(P_STAB, a, b, 0.20, 'gold')
    rb('Marmortafel', 0.026, L, 0.72, -W + 0.013, m, 0.575, 'marmor', 0.003, 2); leiste([(0, 0), (0.034, 0), (0.050, 0.012), (0.050, 0.030), (0.036, 0.042), (0, 0.042)], a, b, 0.935, 'champ'); bx('Fugenlicht', 0.006, L, 0.006, -W + 0.036, m, 0.930, 'n_warm')
    n = max(1, round(L / 1.45)); s = L / n
    for i in range(n): feld(a + i * s + 0.02, a + (i + 1) * s - 0.02, 0.99, 3.00, 'nuss', rand=0.10)
    leiste([(0, 0), (0.03, 0), (0.06, 0.02), (0.06, 0.05), (0.075, 0.06), (0.075, 0.08), (0, 0.08)], a, b, 3.02, 'nussd'); leiste(P_STAB, a, b, 3.10, 'champ')
def gang_oben(a, b):
    L = b - a; m = (a + b) / 2; bx('Fries', 0.02, L, 0.80, -W + 0.01, m, 3.52, 'putz'); bx('Akzentrinne', 0.030, L, 0.030, -W + 0.015, m, 3.30, 'champ'); bx('Akzentlinie', 0.012, L, 0.010, -W + 0.030, m, 3.30, 'l_' + akz())
    leiste(P_GESIMS, a, b, 3.86, 'nussd', name='Gesims'); bx('Voutenlicht', 0.02, L, 0.012, -W + 0.09, m, 4.0, 'n_warm'); strahl('Voutenschein', (-W + 0.10, m, 4.03), (PI, 0, 0), 0.05, L * 0.95, 5 * L)
def gang_wall(seed):
    bx('Wandgrund', 0.05, CELL, H_GANG + 0.1, -W - 0.015, 0, H_GANG / 2, 'satin'); gang_unten(-HALF, HALF); gang_oben(-HALF, HALF)
    # Pilaster in der Mitte: Marmor mit Metallkanten, darauf eine Wandleuchte
    rb('Pilaster', 0.12, 0.30, 3.62, -W + 0.06, 0, 1.99, 'marmork', 0.006, 2); rb('Pilasterfuss', 0.16, 0.36, 0.24, -W + 0.08, 0, 0.12, 'marmorh', 0.008, 2); bx('Pilasterring', 0.168, 0.368, 0.012, -W + 0.084, 0, 0.246, 'gold')
    for s in (-1, 1): bx('Pilasterkante', 0.012, 0.012, 3.5, -W + 0.118, s * 0.144, 2.02, 'champ')
    for z in (3.66, 3.72, 3.80): bx('Kapitell', 0.13 + (z - 3.6) * 0.2, 0.31 + (z - 3.6) * 0.4, 0.030, -W + 0.066 + (z - 3.6) * 0.1, 0, z, 'champ', 0.005)
    wandleuchte(-W + 0.12, 0, 2.02, 0.70, 'warm', 14)
    for y in (-1.5, 1.5): wandfluter((-W + 0.45, y, 3.85), 0.3, 1.6, 14, WEICH)
def deckenfeld(cx, cy, w, h, zu, zo, m='decke', rand='champ', licht='warm', watt=60, tief=0.16):      # abgehängter Rahmen mit Lichtvoute: Licht streift die höhere Decke darüber
    K = lambda d: [(cx - w / 2 - d, cy - h / 2 - d, 0), (cx - w / 2 - d, cy + h / 2 + d, 0), (cx + w / 2 + d, cy + h / 2 + d, 0), (cx + w / 2 + d, cy - h / 2 - d, 0)]; Z = lambda P, z: [(x, y, z) for x, y, _ in P]
    zug('Voutenrand', [(0, 0), (0, 0.11), (0.02, 0.11), (0.02, 0.05), (tief, 0.05), (tief, 0)], Z(K(0), zu), 'lack', zyk=True, winkel=30); zug('Voutenkante', [(-0.006, 0), (-0.006, 0.012), (0.008, 0.012), (0.008, -0.004), (0, -0.004)], Z(K(0), zu), rand, zyk=True, winkel=30); zug('Voutenlicht', [(0, 0), (0, 0.012), (0.03, 0.012), (0.03, 0)], Z(K(0.05), zu + 0.06), 'voute', zyk=True, winkel=30)
    for (x, y, sx, sy) in ((cx - w / 2 - 0.06, cy, 0.05, h), (cx + w / 2 + 0.06, cy, 0.05, h), (cx, cy - h / 2 - 0.06, w, 0.05), (cx, cy + h / 2 + 0.06, w, 0.05)): strahl('Voutenschein', (x, y, zu + 0.09), (PI, 0, 0), sx, sy, watt / 4, licht)
def luftschlitz(x, y, z, l, quer=False):      # Schlitzauslass der Lüftung
    sx, sy = (0.13, l) if not quer else (l, 0.13); bx('Schlitzrahmen', sx, sy, 0.008, x, y, z - 0.004, 'champ', 0.002); bx('Schlitzgrund', sx - 0.03 if not quer else l - 0.03, sy - 0.03 if not quer else 0.10, 0.004, x, y, z - 0.009, 'satin')
    for q in (-0.028, 0, 0.028): bx('Schlitzlamelle', *((0.006, l - 0.04, 0.012) if not quer else (l - 0.04, 0.006, 0.012)), x + (0 if quer else q), y + (q if quer else 0), z - 0.012, 'stahld', 0, (0, 0.5, 0) if not quer else (0.5, 0, 0))
def deckenkleinkram(x, y, z, art_):
    if art_ == 'kamera': dreh('Kamerafuss', [(0.0, 0), (0.075, 0), (0.078, -0.006), (0.074, -0.030), (0.062, -0.036)][::-1], x, y, z, 'stahl', 24); dreh('Kamerakuppel', [(0.060, -0.034), (0.056, -0.055), (0.042, -0.076), (0.022, -0.089), (0, -0.093)][::-1], x, y, z, 'lack', 24)
    elif art_ == 'sprinkler': dreh('Sprinklerrosette', [(0.0, 0), (0.034, 0), (0.030, -0.008), (0.012, -0.012), (0.008, -0.040), (0.018, -0.046), (0.018, -0.049), (0, -0.05)][::-1], x, y, z, 'champ', 16)
    elif art_ == 'laut': dreh('Lautsprecherrand', [(0.105, 0), (0.125, 0), (0.127, -0.005), (0.118, -0.010), (0.106, -0.006)][::-1], x, y, z, 'champ', 32); zyl('Lautsprecher', 0.108, 0.004, x, y, z - 0.003, 'loch', n=32)
    elif art_ == 'melder': dreh('Rauchmelder', [(0.0, 0), (0.048, 0), (0.050, -0.012), (0.040, -0.024), (0.018, -0.030), (0, -0.030)][::-1], x, y, z, 'elfen', 20); zyl('Melderlicht', 0.003, 0.003, x + 0.025, y, z - 0.029, 'f_rot', n=6)
def gang_ceiling(ns, st):
    prev = REC[0]; REC[0] = []; bx('Decke', CELL, CELL, 0.06, 0, 0, H_GANG + 0.13, 'decke')
    zd = 4.08
    for sg in (-1, 1): bx('Deckenstreifen', W - 1.0, CELL, 0.03, sg * (1.0 + (W - 1.0) / 2 + 0.02), 0, zd + 0.015, 'decke'); bx('Deckenkante', 0.014, CELL, 0.10, sg * 1.02, 0, zd + 0.05, 'champ'); bx('Voutenlicht', 0.03, CELL, 0.012, sg * 1.10, 0, zd + 0.045, 'voute'); strahl('Voutenschein', (sg * 1.10, 0, zd + 0.07), (PI, sg * 0.4, 0), 0.05, CELL * 0.98, 26); bx('Akzentlinie', 0.008, CELL, 0.008, sg * 1.45, 0, zd - 0.002, 'n_' + akz()); [bx('Linienkante', 0.006, CELL, 0.008, sg * 1.45 + d, 0, zd - 0.003, 'champ') for d in (-0.012, 0.012)]
    for y in (-HALF, 0.0): rb('Deckenrippe', 2.02, 0.16, 0.10, 0, y, zd + 0.10, 'nussd', 0.006, 2); [bx('Rippenkante', 2.02, 0.008, 0.010, 0, y + s * 0.077, zd + 0.052, 'champ') for s in (-1, 1)]
    for y in (-2.0, 0.0, 2.0):
        for sg in (-1, 1): lampe_ein(sg * 1.85 if y else sg * 1.85, y, zd, 17)
    luftschlitz(-1.66, 1.0, zd, 1.1); luftschlitz(1.66, -1.0, zd, 1.1); deckenkleinkram(-1.25, -1.0, zd, 'melder'); deckenkleinkram(1.25, 1.1, zd, 'sprinkler'); deckenkleinkram(1.25, 2.5, zd, 'laut'); deckenkleinkram(-1.25, -2.4, zd, 'kamera')
    for y in (-1.5, 1.5):      # Ringleuchte zwischen den Rippen
        dreh('Ringleuchte', [(0.36, 0.0), (0.36, -0.045), (0.385, -0.045), (0.385, -0.038), (0.435, -0.038), (0.435, -0.045), (0.46, -0.045), (0.46, 0.0)][::-1], 0, y, zd + 0.02, 'champ', 48); dreh('Ringglas', [(0.384, -0.041), (0.436, -0.041)], 0, y, zd + 0.02, 'f_warm', 48); [zyl('Ringstab', 0.004, 0.16, math.cos(t) * 0.41, y + math.sin(t) * 0.41, zd + 0.10, 'champ', n=6) for t in (0.5, 2.6, 4.7)]; strahl('Ringschein', (0, y, zd - 0.04), (0, 0, 0), 0.7, 0.7, 34, WEICH)
    objs = REC[0]; REC[0] = prev
    if not ns: rotz(objs, PI / 2)
    if REC[0] is not None: REC[0].extend(objs)
def bodenband(x0, x1, y0, y1, m, h=0.004): bx('Bodeneinlage', x1 - x0, y1 - y0, h, (x0 + x1) / 2, (y0 + y1) / 2, h / 2, m)
def raute(cx, cy, r, m, rand='gold', h=0.0045):      # Einlage im Boden; liegt eine in der anderen, braucht jede ihre eigene Höhe
    P = [(cx + r, cy), (cx, cy + r), (cx - r, cy), (cx, cy - r)]; prism('Raute', P, 0, h, M[m], 'Z', 0); zug('Rautenkante', [(-0.007, 0), (-0.007, h + 0.0012), (0.007, h + 0.0012), (0.007, 0)], [(x, y, 0) for x, y in P], rand, zyk=True, winkel=30)
def build_gang(st, cm, cd):
    CUR[0] = cm; ns = st[0] != 'W' or st[2] != 'W'; bx('Boden', CELL, CELL, 0.4, 0, 0, -0.2, 'marmor')
    raute(0, 0, 0.95, 'marmorh'); raute(0, 0, 0.42, 'marmork', h=0.0075)
    for (x, y) in ((-3, 0), (0, -3)): raute(x, y, 0.20, 'marmorh') if False else None
    for k in range(4):
        if st[k] == 'W': REC[0] = []; bodenband(-W + 0.52, -W + 0.78, -HALF, HALF, 'marmorh'); [bodenband(-W + x, -W + x + 0.014, -HALF, HALF, 'gold', 0.0055) for x in (0.506, 0.78)]; objs = REC[0]; REC[0] = None; rotz(objs, ANG[k])
    if len(st) > 4:
        for i, (_a, _b, ang) in enumerate(CORNERS):
            if st[4 + i] == 'k': REC[0] = []; corner_pillar(); objs = REC[0]; REC[0] = None; rotz(objs, ang)
    for k in range(4): on_side(k, gang_side, st[k], k, k + len(st))
    CUR[0] = cd; REC[0] = []; gang_ceiling(ns, st); REC[0] = None

# =====================================================================================
# Säle: Wände in zwei Teilen (unten bis 3,4 m, oben bis zur Decke), damit auch die Türwände fertig verkleidet sind
# =====================================================================================
def gesims(a, b, z=5.42, m='nussd', watt=6):
    leiste(P_GESIMS, a, b, z, m, name='Gesims'); leiste(P_STAB, a, b, z - 0.03, 'champ'); bx('Voutenlicht', 0.02, b - a, 0.012, -W + 0.09, (a + b) / 2, z + 0.137, 'n_warm'); strahl('Voutenschein', (-W + 0.11, (a + b) / 2, z + 0.17), (PI, 0, 0), 0.05, (b - a) * 0.95, watt * (b - a))
def teilung(a, b, s): n = max(1, round((b - a) / s)); return [(a + i * (b - a) / n, a + (i + 1) * (b - a) / n) for i in range(n)]
def S_unten(a, b):      # Spieldeck: Riffelholz, Handlauf, Lederwülste, Pilaster mit Leuchten
    L = b - a; m = (a + b) / 2; leiste(P_SOCKEL(0.18), a, b, 0, 'marmor', name='Sockel'); leiste(P_STAB, a, b, 0.18, 'gold'); rippen('Riffelholz', L, 0.86, -W, a, 0.20, 'nuss', 0.052, 0.022); leiste([(0, 0), (0.04, 0), (0.065, 0.018), (0.075, 0.045), (0.065, 0.072), (0.04, 0.085), (0, 0.085)], a, b, 1.06, 'nussd', name='Handlauf'); leiste([(0.074, 0.040), (0.078, 0.040), (0.078, 0.050), (0.074, 0.050)], a, b, 1.06, 'gold')
    polster('Lederwand', L, 1.86, -W, a, 1.16, 'ledera' if ART[0][-1] in 'b' else 'lederw', 0.30, 0.065, 'kanal', 6); leiste([(0, 0), (0.05, 0), (0.085, 0.02), (0.095, 0.05), (0.095, 0.08), (0.12, 0.10), (0.12, 0.13), (0, 0.13)], a, b, 3.03, 'nussd', name='Leiste'); leiste(P_STAB, a, b, 3.16, 'champ', -W + 0.10)
    for y in ((-HALF + 0.0, 0.0) if L > 5 else ()):
        if y == -HALF: continue
        pil(y)
    if L > 5: pil(-1.5 - 1.5 + 0.0) if False else None
def pil(y, z1=3.03, m='lack', leuchte=True):
    rb('Pilaster', 0.10, 0.26, z1 - 0.20, -W + 0.05, y, (z1 + 0.20) / 2, m, 0.006, 2); [bx('Pilasterkante', 0.010, 0.010, z1 - 0.22, -W + 0.099, y + s * 0.123, (z1 + 0.20) / 2, 'champ') for s in (-1, 1)]; rb('Pilasterfuss', 0.13, 0.32, 0.21, -W + 0.065, y, 0.105, 'marmor', 0.006, 2); bx('Pilasterring', 0.136, 0.326, 0.012, -W + 0.068, y, 0.216, 'gold')
    if leuchte: wandleuchte(-W + 0.10, y, 2.02, 0.74, 'warm', 15)
def S_oben(a, b):
    L = b - a; m = (a + b) / 2; bx('Bandgrund', 0.05, L, 0.62, -W + 0.025, m, 3.56, 'lack'); rippen('Bandriffel', L, 0.13, -W + 0.05, a, 3.30, 'nussd', 0.052, 0.020); rippen('Bandriffel', L, 0.13, -W + 0.05, a, 3.69, 'nussd', 0.052, 0.020); bx('Leuchtband', 0.008, L, 0.11, -W + 0.062, m, 3.56, 'band_s'); [leiste(P_STAB, a, b, z, 'champ', -W + 0.05) for z in (3.46, 3.625)]
    for (y0, y1) in teilung(a, b, 1.5): feld(y0, y1, 3.88, 5.38, 'stoffa', leiste_='champ', rand=0.12)
    gesims(a, b); strahl('Bandschein', (-W + 0.12, m, 3.56), (0, math.radians(-90), 0), 0.10, L * 0.95, 1.1 * L, (1.0, 0.16, 0.45))
def K_unten(a, b):      # Kasse: helle Marmorplatten mit Messingfugen
    leiste(P_SOCKEL(0.16), a, b, 0, 'marmor', name='Sockel'); leiste(P_STAB, a, b, 0.16, 'gold')
    for (y0, y1) in teilung(a, b, 1.5):
        rb('Marmorplatte', 0.03, y1 - y0 - 0.016, 1.96, -W + 0.015, (y0 + y1) / 2, 1.165, 'marmorh', 0.004, 2); rb('Marmorplatte', 0.03, y1 - y0 - 0.016, 1.08, -W + 0.015, (y0 + y1) / 2, 2.70, 'marmorh', 0.004, 2); bx('Messingfuge', 0.022, 0.012, 3.1, -W + 0.011, y0, 1.72, 'gold')
    bx('Messingfuge', 0.022, b - a, 0.012, -W + 0.011, (a + b) / 2, 2.152, 'gold'); leiste([(0, 0), (0.05, 0), (0.08, 0.02), (0.08, 0.06), (0, 0.06)], a, b, 3.25, 'champ')
def K_oben(a, b):
    bx('Oberwand', 0.02, b - a, 2.1, -W + 0.01, (a + b) / 2, 4.36, 'stoffd'); rippen('Metallstaebe', b - a, 2.02, -W + 0.02, a, 3.36, 'nussd', 0.12, 0.05, 'leiste', 3); gesims(a, b); wandfluter((-W + 0.45, (a + b) / 2, 5.35), 0.2, (b - a) * 0.9, 9 * (b - a), WEICH)
def V_unten(a, b):      # Preisschalter: Sandstoff in Metallrahmen über Nussbaumsockel
    leiste(P_SOCKEL(0.16), a, b, 0, 'nussd', name='Sockel'); leiste(P_STAB, a, b, 0.16, 'gold')
    for (y0, y1) in teilung(a, b, 1.5): feld(y0 + 0.02, y1 - 0.02, 0.20, 0.96, 'nuss', rand=0.08); feld(y0 + 0.02, y1 - 0.02, 1.06, 3.20, 'stoffg', rand=0.05)
    leiste([(0, 0), (0.04, 0), (0.055, 0.02), (0.055, 0.05), (0.03, 0.065), (0, 0.065)], a, b, 0.98, 'nussd'); leiste([(0, 0), (0.05, 0), (0.08, 0.02), (0.08, 0.06), (0, 0.06)], a, b, 3.25, 'champ'); [wandfluter((-W + 0.35, (y0 + y1) / 2, 3.2), 0.08, 1.0, 9, WEICH) for y0, y1 in teilung(a, b, 1.5)]
def V_oben(a, b): bx('Oberwand', 0.02, b - a, 2.1, -W + 0.01, (a + b) / 2, 4.36, 'putzh'); [rahmen((y0 + y1) / 2, 4.36, y1 - y0 - 0.3, 1.5, 'champ', 0.012, 0.016, -W + 0.02) for y0, y1 in teilung(a, b, 1.5)]; gesims(a, b, m='nussd')
def B_unten(a, b):      # Bar: senkrechte Holzleisten bis oben, Lederstreifen
    leiste(P_SOCKEL(0.16), a, b, 0, 'marmor', name='Sockel'); leiste(P_STAB, a, b, 0.16, 'gold'); rippen('Leistenwand', b - a, 3.02, -W + 0.012, a, 0.18, 'nussd', 0.075, 0.03, 'leiste', 4); bx('Leistengrund', 0.012, b - a, 3.02, -W + 0.006, (a + b) / 2, 1.69, 'satin')
    leiste([(0, 0), (0.05, 0), (0.08, 0.02), (0.08, 0.06), (0, 0.06)], a, b, 3.21, 'champ'); bx('Akzentlinie', 0.010, b - a, 0.008, -W + 0.07, (a + b) / 2, 3.20, 'n_turk'); strahl('Akzentschein', (-W + 0.10, (a + b) / 2, 3.18), (0, math.radians(15), 0), 0.04, (b - a) * 0.95, 1.6 * (b - a), 'turk')
def B_oben(a, b):
    for (y0, y1) in teilung(a, b, 1.5): polster('Lederfeld', y1 - y0 - 0.10, 1.92, -W, y0 + 0.05, 3.38, 'ledert', 0.24, 0.06, 'kanal', 6); bx('Feldsteg', 0.05, 0.05, 2.0, -W + 0.025, y0, 4.34, 'nussd', 0.006)
    gesims(a, b); wandfluter((-W + 0.45, (a + b) / 2, 5.35), 0.2, (b - a) * 0.9, 6 * (b - a), WEICH)
RAUMWAND = {'S': (S_unten, S_oben), 'K': (K_unten, K_oben), 'V': (V_unten, V_oben), 'B': (B_unten, B_oben)}
def raum_side(st, k):
    if st == 'F': window_wall(k); return
    u, o = RAUMWAND[ART[0][4]]
    if st == 'W': bx('Wandgrund', 0.05, CELL, H_SAAL + 0.15, -W - 0.015, 0, H_SAAL / 2, 'satin'); u(-HALF, HALF); o(-HALF, HALF)
    elif st == 'X': rahmen_tuer(H_SAAL + 0.15)
def room_corner():
    a = ART[0][4]; x = -W + 0.15; m, f = {'K': ('marmorh', 'marmor'), 'V': ('nuss', 'nussd'), 'B': ('nussd', 'marmor')}.get(a, ('marmork', 'marmorh')); rb('Eckpfeiler', 0.30, 0.30, H_SAAL - 0.3, x, x, H_SAAL / 2 - 0.1, m, 0.010, 2); rb('Eckfuss', 0.38, 0.38, 0.24, x, x, 0.12, f, 0.008, 2); bx('Eckring', 0.386, 0.386, 0.012, x, x, 0.246, 'gold')
    for (dx, dy) in ((0.15, -0.144), (0.15, 0.144), (-0.144, 0.15)): bx('Pfeilerkante', 0.012, 0.012, H_SAAL - 0.6, x + dx, x + dy, H_SAAL / 2 - 0.05, 'champ')
    for z in (3.22, 3.30, 5.28): bx('Eckring', 0.330, 0.330, 0.018, x, x, z, 'champ', 0.004)
    if a == 'B':      # Blasensäule
        c = x + 0.44; dreh('Saeulenfuss', [(0, 0), (0.30, 0), (0.30, 0.05), (0.27, 0.08), (0.25, 0.22), (0.235, 0.26), (0.20, 0.28)], c, c, 0, 'champ', 32); zyl('Blasenrohr', 0.185, 4.7, c, c, 2.62, 'wasser', n=28); zyl('Blasenglas', 0.20, 4.7, c, c, 2.62, 'lens', n=28); dreh('Saeulenkopf', [(0.20, 4.94), (0.235, 4.96), (0.25, 5.0), (0.27, 5.14), (0.30, 5.18), (0.30, 5.30), (0, 5.30)], c, c, 0, 'champ', 32); [ring('Rohrring', 0.203, 0.008, (c, c, z), (0, 0, 1), 'champ', 28) for z in (1.35, 2.45, 3.55)]; point('Blasenschein', (c + 0.35, c + 0.35, 2.4), 16, TURK, 0.2)
def window_wall(k):      # Panoramafenster der Bar: gepolsterte Brüstung, Marmorbank, hohe Scheiben, dahinter das All
    zb, zt = 0.62, 4.5
    bx('Bruestung', 0.12, CELL, zb, -W - 0.02, 0, zb / 2, 'nussd'); polster('Bruestungspolster', CELL, 0.36, -W + 0.04, -HALF, 0.16, 'ledert', 0.30, 0.04); leiste(P_SOCKEL(0.14), -HALF, HALF, 0, 'marmor', -W + 0.02); rb('Fensterbank', 0.54, CELL, 0.045, -W - 0.12, 0, zb + 0.02, 'marmor', 0.008, 2); bx('Bankkante', 0.008, CELL, 0.012, -W + 0.152, 0, zb + 0.02, 'gold'); bx('Banklicht', 0.02, CELL, 0.008, -W + 0.10, 0, zb - 0.008, 'n_warm')
    bx('Fenstersturz', 0.6, CELL, H_SAAL + 0.15 - zt, -W - 0.28, 0, (zt + H_SAAL + 0.15) / 2, 'nussd'); leiste([(0, 0), (0.03, 0), (0.05, 0.03), (0.05, 0.08), (0, 0.10)], -HALF, HALF, zt, 'champ', -W + 0.02); bx('Sturzlicht', 0.012, CELL, 0.008, -W + 0.03, 0, zt - 0.004, 'n_turk'); gesims(-HALF, HALF)
    for (y, w) in ((-HALF, 0.30), (HALF, 0.30), (0.0, 0.16)): rb('Fensterpfeiler', 0.42, w, zt - zb, -W - 0.16, y, (zb + zt) / 2, 'nussd', 0.012, 2); [bx('Pfeilerkante', 0.012, 0.010, zt - zb, -W + 0.048, y + s * (w / 2 - 0.006), (zb + zt) / 2, 'champ') for s in (-1, 1)]
    for y in (-1.5, 1.5): bx('Sprosse', 0.06, 0.035, zt - zb, -W - 0.2, y, (zb + zt) / 2, 'champ', 0.006)
    for z in (1.9, 3.2): bx('Sprosse', 0.05, CELL, 0.03, -W - 0.2, 0, z, 'champ', 0.006)
    bx('Ausblick', 0.02, CELL, zt - zb + 0.1, -W - 0.42, 0, (zb + zt) / 2, 'ausblick'); strahl('Sternenlicht', (-W + 0.1, 0, 2.6), (0, math.radians(-80), 0), 3.0, 5.0, 18, (0.55, 0.72, 1.0))
def balken():      # Balken auf den Zellgrenzen (jede Zelle baut West- und Südseite), unten Metallkanten
    for q in (0, 1): B = lambda sx, sy, sz, x, y, z, m, bev=0.0: bx('Deckenbalken', *((sx, sy) if q == 0 else (sy, sx)), sz, *((x, y) if q == 0 else (y, x)), z, m, bev); B(0.46, CELL, 0.40, -HALF, 0, H_SAAL - 0.04, 'nussd'); B(0.30, CELL, 0.03, -HALF, 0, H_SAAL - 0.253, 'lack'); [B(0.010, CELL, 0.014, -HALF + s * 0.225, 0, H_SAAL - 0.243, 'champ') for s in (-1, 1)]
def decke_S():      # Kassettendecke: Balken, Lichtvoute, in der Mitte ein Lüster aus Glasstäben
    bx('Decke', CELL, CELL, 0.06, 0, 0, H_SAAL + 0.13, 'decke'); balken(); deckenfeld(0, 0, 3.9, 3.9, H_SAAL - 0.14, H_SAAL + 0.1, watt=74, tief=0.82)
    for (x, y) in ((-2.35, -2.35), (2.35, -2.35), (2.35, 2.35), (-2.35, 2.35), (0, -2.35), (0, 2.35), (-2.35, 0), (2.35, 0)): lampe_ein(x, y, H_SAAL - 0.14, 26)
    luftschlitz(1.2, -2.35, H_SAAL - 0.14, 0.9, True); luftschlitz(-1.2, 2.35, H_SAAL - 0.14, 0.9, True); deckenkleinkram(-1.2, -2.35, H_SAAL - 0.14, 'kamera'); deckenkleinkram(1.2, 2.35, H_SAAL - 0.14, 'laut'); deckenkleinkram(-2.35, 1.2, H_SAAL - 0.14, 'sprinkler'); deckenkleinkram(2.35, -1.2, H_SAAL - 0.14, 'melder')
    z0 = H_SAAL + 0.08; dreh('Luesterteller', [(0, z0 - 0.09), (0.70, z0 - 0.09), (0.72, z0 - 0.08), (0.72, z0 - 0.03), (0.70, z0 - 0.02), (0.60, z0)], 0, 0, 0, 'champ', 48); dreh('Luesterlicht', [(0.0, 0), (0.60, 0)][::-1], 0, 0, z0 - 0.094, 's_warm', 40)
    for (r, n, l) in ((0.62, 26, 0.55), (0.44, 18, 0.78), (0.26, 11, 1.0), (0.09, 4, 1.16)):
        for i in range(n):
            a = i * 2 * PI / n + r; ln = l * (0.93 + 0.07 * math.sin(i * 2.4)); x, y = math.cos(a) * r, math.sin(a) * r; zt = z0 - 0.09; zyl('Luesterhuelse', 0.011, 0.05, x, y, zt - 0.025, 'champ', n=8); zyl('Glasstab', 0.0085, ln, x, y, zt - 0.05 - ln / 2, 'staebe', n=6); dreh('Stabspitze', [(0, -0.030), (0.012, -0.012), (0.012, 0.0), (0.007, 0.010)], x, y, zt - 0.05 - ln, 'gold', 6)
    strahl('Luesterschein', (0, 0, H_SAAL - 0.9), (0, 0, 0), 1.0, 1.0, 105, (1.0, 0.76, 0.50))
def decke_K():
    bx('Decke', CELL, CELL, 0.06, 0, 0, H_SAAL + 0.13, 'putzh'); balken(); deckenfeld(0, 0, 4.0, 4.0, H_SAAL - 0.14, H_SAAL + 0.1, watt=105, tief=0.77)
    for (x, y) in ((-2.35, -2.35), (2.35, -2.35), (2.35, 2.35), (-2.35, 2.35), (0, -2.35), (0, 2.35)): lampe_ein(x, y, H_SAAL - 0.14, 30)
    luftschlitz(1.2, 2.35, H_SAAL - 0.14, 0.9, True); deckenkleinkram(-1.2, -2.35, H_SAAL - 0.14, 'kamera'); deckenkleinkram(2.35, 0.9, H_SAAL - 0.14, 'melder'); deckenkleinkram(-2.35, 0.0, H_SAAL - 0.14, 'laut')
    for (r, z) in ((1.05, 5.05), (0.72, 4.72), (0.42, 4.42)):      # drei Ringe mit Onyxkranz, ineinander gestaffelt
        dreh('Leuchterring', [(r - 0.02, z - 0.10), (r + 0.02, z - 0.10), (r + 0.025, z - 0.09), (r + 0.025, z - 0.075), (r + 0.01, z - 0.075)], 0, 0, 0, 'gold', 56); dreh('Leuchterring', [(r + 0.01, z + 0.075), (r + 0.025, z + 0.075), (r + 0.025, z + 0.095), (r + 0.02, z + 0.10), (r - 0.02, z + 0.10)], 0, 0, 0, 'gold', 56); dreh('Onyxkranz', [(r + 0.012, z - 0.078), (r + 0.012, z + 0.078)], 0, 0, 0, 'onyx', 56); dreh('Kranz innen', [(r - 0.012, z + 0.09), (r - 0.012, z - 0.09)], 0, 0, 0, 'f_warm', 56)
        for q in range(4): t = q * PI / 2 + r; pipe('Leuchterseil', [(math.cos(t) * r, math.sin(t) * r, z + 0.1), (math.cos(t) * r * 0.85, math.sin(t) * r * 0.85, H_SAAL + 0.1)], 0.003, M['gold'], res=0)
    strahl('Leuchterschein', (0, 0, 4.25), (0, 0, 0), 1.6, 1.6, 130, WEICH)
def decke_V():
    bx('Decke', CELL, CELL, 0.06, 0, 0, H_SAAL + 0.13, 'putzh'); balken(); deckenfeld(0, 0, 4.3, 4.3, H_SAAL - 0.14, H_SAAL + 0.1, watt=110, tief=0.62)
    for x in (-1.5, 0.0, 1.5):
        bx('Stromschiene', 0.035, 3.8, 0.03, x, 0, H_SAAL + 0.08, 'satin')
        for y in (-1.4, 0.0, 1.4): zyl('Strahlerarm', 0.006, 0.10, x, y, H_SAAL + 0.02, 'champ', n=8); o = dreh('Schienenstrahler', [(0, 0.10), (0.036, 0.10), (0.042, 0.09), (0.042, -0.05), (0.036, -0.056), (0.030, -0.035)][::-1], x, y, H_SAAL - 0.10, 'champ', 18); o.rotation_euler = (0.3 * (1 if y < 0 else -1), 0, 0); g_ = zyl('Strahlerglas', 0.031, 0.004, x, y - 0.012 * (1 if y < 0 else -1) * -1, H_SAAL - 0.138, 'strahler', n=14); g_.rotation_euler = o.rotation_euler; strahl('Schienenlicht', (x, y, H_SAAL - 0.17), (0, 0, 0), 0.08, 0.08, 24, WEICH)
    deckenkleinkram(2.35, 1.2, H_SAAL - 0.14, 'kamera'); deckenkleinkram(-2.35, -1.2, H_SAAL - 0.14, 'melder'); luftschlitz(0, 2.45, H_SAAL - 0.14, 1.4, True)
def decke_B():      # dunkle Decke mit Sternpunkten, darunter Lamellen und Kugelleuchten
    bx('Decke', CELL, CELL, 0.06, 0, 0, H_SAAL + 0.13, 'lack'); balken(); R = random.Random(9)
    for q in range(60): zyl('Sternpunkt', R.choice([0.006, 0.008, 0.008, 0.013]), 0.010, R.uniform(-2.7, 2.7), R.uniform(-2.7, 2.7), H_SAAL + 0.096, 'sternp', n=6)
    for i in range(9): x = -2.4 + i * 0.6; rb('Deckenlamelle', 0.045, 5.1, 0.20, x, 0, H_SAAL - 0.09, 'nussd', 0.004, 2); bx('Lamellenkante', 0.047, 5.1, 0.006, x, 0, H_SAAL - 0.193, 'champ')
    for (x, y, l, r) in ((-1.5, 1.0, 1.35, 0.13), (-0.9, 0.1, 0.95, 0.10), (-1.8, -0.5, 1.7, 0.09), (1.5, -1.0, 1.25, 0.13), (0.9, -1.8, 0.9, 0.10), (2.1, 0.4, 1.6, 0.09)):      # mundgeblasene Kugeln
        z = H_SAAL - l; pipe('Kugelkabel', [(x, y, H_SAAL + 0.1), (x, y, z + r + 0.05)], 0.004, M['kabel'], res=0); dreh('Kugelfassung', [(0.012, 0.075), (0.026, 0.06), (0.028, 0.015), (0.045, 0.0), (0.045, -0.008)][::-1], x, y, z + r, 'champ', 18); kugel('Glaskugel', r, x, y, z, 'lens', n=22); kugel('Leuchtkern', r * 0.42, x, y, z + r * 0.2, 'f_warm', n=12); point('Kugelschein', (x, y, z - r - 0.05), 17, WARM, r)
    strahl('Saallicht', (0, 0, 5.55), (0, 0, 0), 2.6, 2.6, 70, WEICH); strahl('Akzentschein', (-2.0, -2.0, 5.5), (0, 0, 0), 0.8, 0.8, 16, 'turk')
def boden_raum(st):
    a = ART[0][4]; m = {'K': 'marmorh', 'V': 'satin', 'B': 'marmor'}.get(a, 'teppich'); bx('Boden', CELL, CELL, 0.4, 0, 0, -0.2, m); br = 0.62 if a not in 'KVB' else 0.40; rand = {'K': 'marmor', 'V': 'marmor', 'B': 'marmorh'}.get(a, 'marmor')
    if a == 'V':
        V = {'nuss': [], 'nussq': [], 'nussd': []}; s = CELL / 10; e = 0.0012      # Würfelparkett: je Feld vier Stäbe, die Richtung wechselt
        for i in range(10):
            for j in range(10):
                for q in range(4):
                    A = (i * s, (i + 1) * s, (j + q / 4) * s, (j + (q + 1) / 4) * s) if (i + j) % 2 else ((i + q / 4) * s, (i + (q + 1) / 4) * s, j * s, (j + 1) * s); m = 'nussd' if (i * 7 + j * 3 + q * 5) % 3 == 0 else ('nuss' if (i + j) % 2 else 'nussq'); V[m] += [(-HALF + x, -HALF + y, 0.002) for x, y in ((A[0] + e, A[2] + e), (A[1] - e, A[2] + e), (A[1] - e, A[3] - e), (A[0] + e, A[3] - e))]
        for m, v in V.items(): netz('Parkett', v, [tuple(range(q, q + 4)) for q in range(0, len(v), 4)], m, glatt=False)
    elif a == 'K': raute(0, 0, 1.6, 'marmor'); raute(0, 0, 1.25, 'marmorh', h=0.0070); raute(0, 0, 0.5, 'marmork', h=0.0095)
    elif a == 'B':
        for q in (0, 1):
            for i in range(4): c = -HALF + 0.75 + i * 1.5; bx('Bodenfuge', *((0.008, CELL) if q == 0 else (CELL, 0.008)), 0.003, *((c, 0) if q == 0 else (0, c)), 0.0015, 'gold')
    for k in range(4):
        if st[k] in 'WFX': REC[0] = []; b = br if st[k] != 'X' else br; bodenband(-W, -W + b, -HALF, HALF, rand); bodenband(-W + b, -W + b + 0.022, -HALF, HALF, 'gold', 0.0065); objs = REC[0]; REC[0] = None; rotz(objs, ANG[k])
def build_raum(st, cm, cd):
    CUR[0] = cm; boden_raum(st)
    for i, (a, b, ang) in enumerate(CORNERS):
        if st[a] in 'WF' and st[b] in 'WF': REC[0] = []; room_corner(); objs = REC[0]; REC[0] = None; rotz(objs, ang)
    for k in range(4): on_side(k, raum_side, st[k], k)
    CUR[0] = cd; REC[0] = []; {'K': decke_K, 'V': decke_V, 'B': decke_B}.get(ART[0][4], decke_S)(); REC[0] = None
def shell(kind, st):      # wie hk_kit.shell, aber die Art (gang0 … 2, raumK, raumSa …) wählt Farben und Hülle
    key = kind + ' ' + ''.join(st)
    if key not in SHELLS:
        cm = bpy.data.collections.new('Huelle ' + key); cd = bpy.data.collections.new('Decke ' + key); SHELLS[key] = (cm, cd); prev = CUR[0]; ART[0] = kind
        try: (build_gang if kind.startswith('gang') else build_raum)(st, cm, cd)
        finally: CUR[0] = prev
    return SHELLS[key]
