# Baukasten der „Feierabend“, Teil 5 (30.12.2026): Roulettetisch und Tisch A3. Läuft nach fe_einrichtung.py im selben Namensraum.
# Ursprung am Boden in der Tischmitte, der Croupier steht im Norden (+y), die Gäste rundum. Drehkessel, Kugel, Marken, Anzeige, Zeichenblatt und Münze
# baut und bewegt das Spiel (src/game/kasinoTische.ts). Die Maße hier und dort müssen zueinander passen:
#   Tischfläche 0,90 m · Kessel bei (−1,04 | 0), Drehteil bis Halbmesser 0,322 · Zahlenfeld ab x = −0,26, 12 Spalten zu 0,118, 3 Reihen zu 0,135 ab y = 0,30 nach unten
#   Anzeige bei (−1,34 | 0,66), 0,40 × 0,66 m, Mitte 1,72 m · Blatt A3: 2,10 × 1,485 m bei z = 0,906
ROT = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}
RX, RY, RB, RH = -0.26, 0.30, 0.118, 0.135      # Zahlenfeld: linke Kante der ersten Spalte, obere Kante, Zellmaße
def feldlinie(x0, y0, x1, y1, z, b=0.0032): bx('Druck', abs(x1 - x0) + b, abs(y1 - y0) + b, 0.0012, (x0 + x1) / 2, (y0 + y1) / 2, z + 0.0006, 'druck')
def ampel(w, h, z, name, fa='warm', r=0.10):      # Hängeleuchte: gerundeter Metallrahmen mit Lichtband unten, auf beiden Langseiten der Name des Tisches
    P = [(x, y, z) for x, y in rundrect(w, h, r, 6)]
    zug('Leuchtenrahmen', [(-0.022, 0), (-0.022, 0.150), (-0.016, 0.158), (0.016, 0.158), (0.022, 0.150), (0.022, 0)], P, 'lack', zyk=True, winkel=50); [zug('Leuchtenkante', [(-0.026, 0), (-0.026, 0.010), (0.026, 0.010), (0.026, 0)], [(a, b, c + dz) for a, b, c in P], 'champ', zyk=True, winkel=50) for dz in (-0.004, 0.152)]
    zug('Leuchtenglas', [(-0.017, 0), (0.017, 0), (0.017, 0.004), (-0.017, 0.004)], [(a, b, c - 0.0075) for a, b, c in P], 'f_' + fa, zyk=True, winkel=50)
    for sg in (-1, 1):
        lettern(name, 0.115, (0, sg * (h / 2 + 0.022), z + 0.036), (-sg, 0, 0), (0, 0, 1), 'champ', fa, 'CENTER', 0.018, 0.010, 1.18)
        for sx in (-1, 1): x, y = sx * (w / 2 - 0.16), sg * h / 2; pipe('Leuchtenseil', [(x, y, z + 0.155), (x * 0.86, y * 0.6, H_SAAL - 0.13)], 0.0024, M['stahl'], res=0); zyl('Seilhalter', 0.008, 0.026, x, y, z + 0.168, 'champ', n=8)
    [bx('Leuchtensteg', 0.020, h - 0.04, 0.020, sx * w * 0.22, 0, z + 0.10, 'satin', 0.003) for sx in (-1, 1)]
def p_roulette():
    f = 0.9; L, B, R_ = 1.62, 0.755, 0.42      # halbe Länge, halbe Breite, Eckradius
    ecken = lambda d, n=9: rundrect(2 * (L + d), 2 * (B + d), R_ + d, n); w3 = lambda P, z: [(x, y, z) for x, y in P]
    # offener Weg um die drei Seiten der Gäste: von der Croupierseite links über Süden nach rechts
    def bogen3(d, n=9): x0 = 1.18; P = ecken(d, n); q = [(x, y) for x, y in P if not (y > B + d - 0.02 and abs(x) < x0)]; k = n + 1; e = P; return [(-x0, B + d)] + e[k:2 * k] + e[2 * k:3 * k] + e[3 * k:4 * k] + e[0:k] + [(x0, B + d)]
    prism('Tischzarge', ecken(-0.02), 0.755, f - 0.012, M['nussd'], 'Z', 0); [zug('Zargenleiste', kreis(0.006, 6), w3(ecken(-0.016), z), 'champ', zyk=True, winkel=60) for z in (0.767, 0.852)]; zug('Tischlicht', [(-0.006, -0.004), (0.006, -0.004), (0.006, 0.004), (-0.006, 0.004)], w3(ecken(-0.06), 0.750), 'n_warm', zyk=True)
    prism('Tischtuch', ecken(-0.13), f - 0.02, f, M['filz1'], 'Z', 0); zug('Laufbahn', [(-0.066, -0.02), (-0.066, 0.010), (-0.060, 0.013), (0.060, 0.013), (0.066, 0.010), (0.066, -0.02)], w3(ecken(-0.075), f), 'nussq', zyk=True, winkel=50); [zug('Einlage', [(-0.0025, 0), (-0.0025, 0.0142), (0.0025, 0.0142), (0.0025, 0)], w3(ecken(d), f), 'gold', zyk=True, winkel=50) for d in (-0.120, -0.030)]
    PR = [(0.080 * math.cos(a), 0.012 + (0.052 if math.sin(a) > 0 else 0.046) * math.sin(a)) for a in [i * 2 * PI / 14 for i in range(14)]]; zug('Armlehne', PR, w3(bogen3(0.055), f - 0.012), 'lederw', winkel=80); [draht('Keder', w3(bogen3(d), z), 0.0045, 'leders', 5) for d, z in ((-0.008, f + 0.012), (0.132, f - 0.016))]
    for sg in (-1, 1): rb('Lehnenende', 0.030, 0.175, 0.115, sg * 1.166, B + 0.055, f - 0.006, 'champ', 0.012, 3)
    rb('Geberkante', 2.32, 0.085, 0.055, 0, B + 0.028, f - 0.012, 'nussd', 0.010, 3); bx('Kantenleiste', 2.32, 0.006, 0.006, 0, B - 0.012, f + 0.0145, 'gold')
    for (x, y) in ((-1.30, -0.685), (-0.45, -0.685), (0.45, -0.685), (1.30, -0.665), (1.545, 0.0)): dreh('Becherhalter', [(0.0, 0.0145), (0.034, 0.0145), (0.0355, 0.018), (0.040, 0.0205), (0.046, 0.0195), (0.0475, 0.013)], x, y, f, 'champ', 24); zyl('Becherboden', 0.033, 0.0006, x, y, f + 0.0152, 'filzs', n=20)
    glas(-0.45, -0.685, f + 0.0155, 'fl_k'); glas(1.545, 0.0, f + 0.0155, 'fl_b')
    # Kessel: Holzschüssel mit Metallrand, schräge Kugelbahn, acht Rauten; die Mitte ist offen für das Drehteil
    cx, cy = -1.04, 0.0; dreh('Kessel', [(0.485, 0.0), (0.490, 0.020), (0.482, 0.090), (0.470, 0.112), (0.448, 0.118), (0.432, 0.112)], cx, cy, f, 'nussd', 72, winkel=50); dreh('Kesselbahn', [(0.432, 0.112), (0.428, 0.090), (0.420, 0.078), (0.402, 0.070), (0.345, 0.040), (0.322, 0.030), (0.322, -0.010)][::1], cx, cy, f, 'nuss', 72, winkel=50); dreh('Kesselgrund', [(0.322, 0.0), (0, 0.0)], cx, cy, f, 'satin', 48)
    for (r, z, k) in ((0.490, 0.014, 0.006), (0.459, 0.117, 0.0055), (0.430, 0.111, 0.0035), (0.3235, 0.031, 0.0030)): ring('Kesselring', r, k, (cx, cy, f + z), (0, 0, 1), 'gold', 72, 8)
    for q in range(8):
        a = q * PI / 4 + 0.2; o = netz('Raute', [(0.030 if q % 2 else 0.018, 0, 0), (0, 0.009 if q % 2 else 0.018, 0), (-0.030 if q % 2 else -0.018, 0, 0), (0, -0.009 if q % 2 else -0.018, 0), (0, 0, 0.011)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'chrom', glatt=False); o.matrix_basis = Matrix.Translation((cx + math.cos(a) * 0.372, cy + math.sin(a) * 0.372, f + 0.0555)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(-0.48, 4, 'Y')
    # Aufdruck: Zahlenfeld, Dutzende, einfache Chancen
    z = f; x1, y1 = RX + 12 * RB, RY - 3 * RH; n36 = lambda c, r: c * 3 + 3 - r      # Reihe 0 (oben) trägt 3, 6, 9 …
    for c in range(12):
        for r in range(3):
            n = n36(c, r); x, y = RX + (c + 0.5) * RB, RY - (r + 0.5) * RH; bx('Zahlenfeld', RB - 0.012, RH - 0.012, 0.0006, x, y, z + 0.0003, 'rotk' if n in ROT else 'txtn'); tinte(str(n), 0.062, (x, y - 0.021, z - 0.0010), (1, 0, 0), (0, 1, 0), 'txtp', 'CENTER')
    [feldlinie(RX + c * RB, y1, RX + c * RB, RY, z) for c in range(14)]; [feldlinie(RX, RY - r * RH, x1 + RB, RY - r * RH, z) for r in range(4)]
    zug('Druck', [(-0.0016, 0), (0.0016, 0), (0.0016, 0.0012), (-0.0016, 0.0012)], [(RX, RY, z), (RX - 0.075, RY, z), (RX - 0.115, RY - 0.06, z), (RX - 0.115, y1 + 0.06, z), (RX - 0.075, y1, z), (RX, y1, z)], 'druck'); netz('Zahlenfeld', [(x, y, z + 0.0005) for x, y in ((RX - 0.008, RY - 0.008), (RX - 0.072, RY - 0.008), (RX - 0.107, RY - 0.063), (RX - 0.107, y1 + 0.063), (RX - 0.072, y1 + 0.008), (RX - 0.008, y1 + 0.008))], [tuple(range(6))], 'mgruen', glatt=False); tinte('0', 0.085, (RX - 0.055, (RY + y1) / 2 - 0.030, z - 0.0010), (1, 0, 0), (0, 1, 0), 'txtp', 'CENTER')
    for r in range(3): tinte('2:1', 0.046, (x1 + RB / 2, RY - (r + 0.5) * RH - 0.016, z - 0.0014), (1, 0, 0), (0, 1, 0), 'druck', 'CENTER')
    y2, y3 = y1 - 0.105, y1 - 0.215; [feldlinie(RX, y, x1, y, z) for y in (y2, y3)]
    for q, t in enumerate(('1. DUTZEND', '2. DUTZEND', '3. DUTZEND')): tinte(t, 0.048, (RX + (q * 4 + 2) * RB, y1 - 0.069, z - 0.0014), (1, 0, 0), (0, 1, 0), 'druck', 'CENTER')
    [feldlinie(RX + q * 4 * RB, y2, RX + q * 4 * RB, y1, z) for q in range(4)]; [feldlinie(RX + q * 2 * RB, y3, RX + q * 2 * RB, y2, z) for q in range(7)]
    for q, t in enumerate(('1-18', 'GERADE', '', '', 'UNGERADE', '19-36')):
        x, y = RX + (q * 2 + 1) * RB, (y2 + y3) / 2
        if t: tinte(t, 0.046, (x, y - 0.015, z - 0.0014), (1, 0, 0), (0, 1, 0), 'druck', 'CENTER')
        else: netz('Zahlenfeld', [(x + a, y + b, z + 0.0005) for a, b in ((0.085, 0), (0, 0.040), (-0.085, 0), (0, -0.040))], [(0, 1, 2, 3)], 'rotk' if q == 2 else 'txtn', glatt=False)
    zeichen('glocke', (1.33, -0.50, z + 0.0002), (1, 0, 0), (0, 1, 0), 0.06, 'druck', 0.0008)
    # Croupier: Markenbank, Rechen, Schild
    rb('Markenbank', 0.66, 0.165, 0.018, 0.40, 0.545, f + 0.006, 'stahl', 0.006, 3); bx('Bankmulde', 0.63, 0.140, 0.003, 0.40, 0.545, f + 0.0155, 'satin')
    for q in range(9): x = 0.40 - 0.28 + q * 0.07; bx('Bankrippe', 0.004, 0.135, 0.016, x - 0.035, 0.545, f + 0.021, 'stahl', 0.001); [markenstapel(x, 0.545 + 0.062 - s_ * 0.054, f + 0.030, 15, MARKENFARBE[(q // 2) % 5], None, 'Y', 0.0195) for s_ in range(2)]
    pipe('Rechenstiel', [(-0.42, 0.52, f + 0.012), (0.0, 0.60, f + 0.012)], 0.007, M['nuss'], res=1); rb('Rechen', 0.012, 0.13, 0.024, -0.425, 0.519, f + 0.012, 'champ', 0.004, 2, (0, 0, 0.19))
    bx('Schildfuss', 0.13, 0.05, 0.008, 1.20, 0.52, f + 0.004, 'champ', 0.002); rb('Tischschild', 0.19, 0.012, 0.105, 1.20, 0.52, f + 0.062, 'lack', 0.005, 2, (-0.2, 0, 0)); tinte('ROULETTE', 0.036, (1.20, 0.506, f + 0.068), FX, (0, 0.2, 1), 'f_warm', 'CENTER'); tinte('EIN KESSEL FÜR ALLE', 0.020, (1.20, 0.5135, f + 0.036), FX, (0, 0.2, 1), 'txtp', 'CENTER')
    # Anzeige der letzten Zahlen: Säule mit Gehäuse, die Schirmfläche malt das Spiel
    ax, ay, az = -1.34, 0.66, 1.72; dreh('Anzeigefuss', [(0, 0), (0.060, 0), (0.062, 0.006), (0.050, 0.014), (0.020, 0.024), (0.0165, 0.05), (0.0165, 0.52)], ax, ay, f + 0.010, 'champ', 24)
    rb('Anzeigegehaeuse', 0.46, 0.050, 0.74, ax, ay, az, 'lack', 0.014, 4); zug('Anzeigerahmen', [(0, 0), (0.001, 0.006), (0.006, 0.008), (0.011, 0.004), (0.011, 0)], [(ax + u, ay - 0.025, az + v) for u, v in rundrect(0.408, 0.668, 0.012, 3)], 'champ', (0, -1, 0), True, 32); bx('Anzeigegrund', 0.404, 0.003, 0.664, ax, ay - 0.0245, az, 'satin'); zeichen('glocke', (ax, ay + 0.026, az), (-1, 0, 0), (0, 0, 1), 0.10, 'gold', 0.004)
    # Unterbau
    for x in (-0.92, 0.92): trommel(x, 0.0, 0.25, 0.075, 0.755, 'nuss', 28)
    rb('Verbindung', 1.36, 0.22, 0.50, 0, 0, 0.44, 'lack', 0.01, 2); zeichen('glocke', (0, -0.112, 0.46), FX, FY, 0.10, 'gold', 0.005); [bx('Verbindungsleiste', 1.24, 0.006, 0.008, 0, -0.112, z_, 'champ') for z_ in (0.24, 0.66)]
    P = lambda d: rundpoly([(-1.24 - d, -0.33 - d), (1.24 + d, -0.33 - d), (1.24 + d, 0.33 + d), (-1.24 - d, 0.33 + d)], 0.20, 7); prism('Fussplatte', P(0), 0.0, 0.055, M['lack'], 'Z', 0.012); prism('Fussplattenring', P(0.015), 0.008, 0.024, M['champ'], 'Z', 0.004)
    ampel(2.9, 0.95, 2.86, 'ROULETTE'); strahl('Tischlampe', (0.25, 0, 2.84), (0, 0, 0), 2.3, 0.8, 120, (1.0, 0.82, 0.62)); strahl('Kessellampe', (-1.04, 0, 2.84), (0, 0, 0), 0.5, 0.5, 38, (1.0, 0.86, 0.68))
def p_rouletteinsel(): inselfeld(5.6, 4.1)
def p_a3insel(): inselfeld(4.7, 4.1)
def inselfeld(w, h):      # dunkler Flor mit Marmorband und Messingkanten unter den großen Tischen
    prism('Inselflor', rundrect(w, h, 0.6, 10), 0.0, 0.005, M['filzs'], 'Z', 0); zug('Inselring', [(-0.13, 0), (-0.13, 0.0065), (0.13, 0.0065), (0.13, 0)], [(x, y, 0) for x, y in rundrect(w + 0.26, h + 0.26, 0.73, 10)], 'marmor', zyk=True, winkel=30); [zug('Inselkante', kreis(0.007, 6), [(x, y, 0.004) for x, y in rundrect(w + 2 * d, h + 2 * d, 0.6 + d, 10)], 'gold', zyk=True, winkel=60) for d in (0.0, 0.26)]
def p_a3tisch():      # Zeichentisch: Leuchtplatte im Seitenverhältnis A3, fünffach vergrößert, auf zwei Böcken; das Blatt und die Münze zeichnet das Spiel
    f = 0.9; w, h = 2.10, 1.485
    zug('Tischrahmen', [(0, -0.055), (0, 0.004), (0.004, 0.008), (0.112, 0.008), (0.122, 0.000), (0.122, -0.045), (0.112, -0.055)][::-1], [(x, y, f) for x, y in rundrect(w, h, 0.004, 1)][::-1], 'nuss', zyk=True, winkel=30) if False else rahmenholz(w, h, f)
    bx('Leuchtplatte', w + 0.004, h + 0.004, 0.030, 0, 0, f - 0.018, 'elfen'); bx('Blattlicht', w - 0.02, h - 0.02, 0.002, 0, 0, f - 0.002, 'f_weiss'); [zug('Rahmeneinlage', [(-0.0025, 0), (-0.0025, 0.0095), (0.0025, 0.0095), (0.0025, 0)], [(x, y, f) for x, y in rundrect(w + 2 * d, h + 2 * d, r, 4)], 'champ', zyk=True, winkel=50) for d, r in ((0.010, 0.010), (0.100, 0.045))]
    # Zeichenzeug am Rand: Lineal, Stifte, Zirkel, Klebeband in den Ecken des Blatts hält das Spiel fest
    rb('Lineal', 0.60, 0.040, 0.004, -0.55, h / 2 + 0.058, f + 0.011, 'champ', 0.001, 2); [bx('Teilstrich', 0.0012, 0.010 if q % 5 else 0.016, 0.0006, -0.84 + q * 0.0145, h / 2 + 0.070, f + 0.0133, 'txtn') for q in range(41)]
    for q, m in enumerate(('mrot', 'gold', 'mblau')): x = 0.36 + q * 0.03; y = h / 2 + 0.040 + q * 0.018; zyl('Stift', 0.0042, 0.16, x, y, f + 0.0125, m, 'X', 6); dreh('Stiftspitze', [(0.0042, 0), (0.0012, 0.014), (0, 0.016)], x + 0.08, y, f + 0.0125, 'elfen', 6, 'X')
    # Böcke: je zwei schräge Stützenpaare aus Metall, Traverse und Fußleiste aus Nussbaum
    for sg in (-1, 1):
        x = sg * 0.74
        for sy in (-1, 1): pipe('Bockbein', [(x - 0.12, sy * 0.52, 0.02), (x, sy * 0.38, 0.80)], 0.021, M['champ'], res=2); pipe('Bockbein', [(x + 0.12, sy * 0.52, 0.02), (x, sy * 0.38, 0.80)], 0.021, M['champ'], res=2); bx('Bockstrebe', 0.17, 0.018, 0.026, x, sy * 0.462, 0.34, 'nussd', 0.004); [dreh('Bockfuss', [(0, 0), (0.030, 0), (0.032, 0.006), (0.026, 0.024), (0, 0.030)], x + a, sy * 0.524, 0, 'satin', 16) for a in (-0.123, 0.123)]
        rb('Bockholm', 0.075, 1.22, 0.060, x, 0, 0.816, 'nuss', 0.010, 3); rb('Bocklatte', 0.045, 0.86, 0.045, x, 0, 0.34, 'nuss', 0.008, 3)
    rb('Laengsholm', 1.42, 0.050, 0.075, 0, 0, 0.33, 'nuss', 0.010, 3); rb('Schaltkasten', 0.36, 0.20, 0.10, 0, 0, 0.785, 'satin', 0.012, 3); [bx('Lueftung', 0.20, 0.004, 0.006, 0, -0.1005, 0.76 + q * 0.014, 'stahld') for q in range(4)]
    # Münzteller auf der Nordhälfte: Metallring, in dem die Münze liegt
    dreh('Muenzteller', [(0.150, 0.004), (0.154, 0.010), (0.166, 0.013), (0.176, 0.010), (0.180, 0.004)], 0, 0.02, f, 'gold', 48); ring('Muenzlicht', 0.146, 0.0025, (0, 0.02, f + 0.006), (0, 0, 1), 'n_warm', 48)
    ampel(2.2, 1.2, 2.80, 'TISCH A3', 'warm'); strahl('Tischlampe', (0, 0, 2.78), (0, 0, 0), 1.9, 1.0, 70, (1.0, 0.88, 0.74))
def rahmenholz(w, h, f):      # vier Leisten auf Gehrung
    b = 0.120
    for sg in (-1, 1): prism('Rahmenleiste', [(-w / 2, sg * h / 2), (w / 2, sg * h / 2), (w / 2 + b, sg * (h / 2 + b)), (-w / 2 - b, sg * (h / 2 + b))][::sg], f - 0.058, f + 0.008, M['nuss'], 'Z', 0.004); prism('Rahmenleiste', [(sg * w / 2, -h / 2), (sg * (w / 2 + b), -h / 2 - b), (sg * (w / 2 + b), h / 2 + b), (sg * w / 2, h / 2)][::sg], f - 0.058, f + 0.008, M['nussq'], 'Z', 0.004)
def d_tafel():      # Schultafel: Holzrahmen, dunkelgrüner Grund, Kreideschrift, Ablage mit Kreide und Schwamm
    x = X0 + 0.02; rb('Tafelrahmen', 0.045, 2.62, 1.52, x, 0, 1.93, 'nuss', 0.010, 3); bx('Tafelgrund', 0.004, 2.46, 1.36, x + 0.0235, 0, 1.93, 'tafelgruen'); xs = x + 0.0262
    tinte('1024', 0.40, (xs, 0, 2.22), LEFT_X, LEFT_Y, 'kreide', 'CENTER', 1); tinte('KLASSE 1024 · TISCH A3', 0.085, (xs, 0, 2.08), LEFT_X, LEFT_Y, 'kreide', 'CENTER', 1)
    for i, t in enumerate(('2', '4', '8', '16', '32', '64', '128', '256', '512', '1024')):
        yy = -1.06 + i * 0.236; hh = 0.022 + i * 0.030; tinte(t, 0.066, (xs, yy, 1.36 + hh + 0.022), LEFT_X, LEFT_Y, 'kreide', 'CENTER', 1); [bx('Kreidestrich', 0.0015, 0.17, 0.008, xs, yy, 1.36 + a, 'kreide') for a in (0, hh)]; [bx('Kreidestrich', 0.0015, 0.007, hh, xs, yy + s * 0.083, 1.36 + hh / 2, 'kreide') for s in (-1, 1)]
    rb('Kreideablage', 0.10, 2.40, 0.022, x + 0.055, 0, 1.155, 'nussd', 0.006, 3); [zyl('Kreide', 0.007, 0.075, x + 0.070, -0.5 + q * 0.13, 1.174, 'kreide' if q % 3 else 'mrot', 'Y', 10) for q in range(4)]; rb('Schwamm', 0.055, 0.13, 0.045, x + 0.062, 0.62, 1.189, 'sand', 0.010, 3); wandfluter((X0 + 0.45, 0, 3.0), 0.12, 2.2, 16, WEICH)
M['kreide'] = lit('Kreide', (0.62, 0.62, 0.58), 0.0, 0.9, var=0.25, scale=60.0, **G); M['tafelgruen'] = lit('Tafelgruen', (0.012, 0.040, 0.028), 0.0, 0.62, var=0.25, scale=3.0, **G)
PROP.update(roulette=p_roulette, rouletteinsel=p_rouletteinsel, a3insel=p_a3insel, a3tisch=p_a3tisch); DRESS['tafel'] = d_tafel
