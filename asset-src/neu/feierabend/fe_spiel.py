# Baukasten der „Feierabend“, dritte Fassung, Teil 2: Automaten, Stühle, Spieltische. Läuft nach fe_mat.py im selben Namensraum.
# Vorderseite nach −y, Ursprung am Boden. Die Lage der Schirme am Automaten muss zu src/game/neonDeko.ts passen.
class Ebene:      # schräge Arbeitsfläche: Ursprung c, Achsen X und Y, Z zeigt zum Betrachter
    def __init__(s, c, X, Y): s.X, s.Y = Vector(X).normalized(), Vector(Y).normalized(); s.Z = s.X.cross(s.Y); s.c = Vector(c); s.mw = Matrix((s.X, s.Y, s.Z)).transposed().to_4x4(); s.mw.translation = s.c
    def p(s, u, v, d=0.0): return s.c + s.X * u + s.Y * v + s.Z * d
    def leg(s, ob, u=0, v=0, d=0, dreh_=0.0): ob.matrix_basis = s.mw @ Matrix.Translation((u, v, d)) @ Matrix.Rotation(dreh_, 4, 'Z'); return ob
    def weg(s, P, d=0.0): return [s.p(u, v, d) for u, v in P]
def rundpoly(P, rad, n=5):      # geschlossenes Vieleck mit gerundeten Ecken (rad: Zahl oder Liste je Ecke)
    out = []; k = len(P); rad = rad if isinstance(rad, (list, tuple)) else [rad] * k
    for i in range(k): a, b, c = Vector((*P[i - 1], 0)), Vector((*P[i], 0)), Vector((*P[(i + 1) % k], 0)); Q = fillet([(a + b) / 2, b, (b + c) / 2], rad[i], n); out += [(q.x, q.y) for q in Q[1:-1]]
    return out
def fase_rahmen(E, w, h, r, prof, m, d=0.0, name='Blende', n=4): return zug(name, prof, E.weg(rundrect(w, h, r, n), d), m, E.Z, True, 32)      # Rahmen um ein Rechteck; Profil: u nach außen, v zum Betrachter
def leuchttaste(E, u, v, w, h, m, text_='', d=0.0, t=0.012):      # beleuchtete Taste in Chromfassung
    fase_rahmen(E, w, h, 0.008, [(-0.001, 0), (-0.001, t * 0.55), (0.004, t * 0.75), (0.008, t * 0.35), (0.008, 0)], 'chrom', d, 'Tastenfassung', 2) if not (u or v) else zug('Tastenfassung', [(-0.001, 0), (-0.001, t * 0.55), (0.004, t * 0.75), (0.008, t * 0.35), (0.008, 0)], [E.p(u + a, v + b, d) for a, b in rundrect(w, h, 0.008, 2)], 'chrom', E.Z, True, 40)
    o = netz('Taste', [(a * k, b * k, z) for z, k in ((0, 0.98), (t * 0.8, 0.98), (t, 0.90)) for a, b in rundrect(w, h, 0.008, 2)], [], m) if False else rb('Taste', w - 0.004, h - 0.004, t, 0, 0, 0, m, 0.003, 2); E.leg(o, u, v, d + t * 0.5)
    if text_: tinte(text_, h * 0.52, E.p(u, v - h * 0.18, d + t + 0.0006), E.X, E.Y, 'txtn', 'CENTER')
AUTO_FARBE = {'a': ('champ', 'gold', 'warm', 'amber'), 'b': ('stahl', 'chrom', 'pink', 'weiss'), 'c': ('bronze', 'gold', 'amber', 'warm'), 'd': ('stahl', 'chrom', 'weiss', 'pink')}      # gebürstet, poliert, Lichtkante, Tasten
def automat_(v):      # Automat „Schichtglocke“: geschichtetes Gehäuse, zwei gewölbte Schirme (Bild im Spiel), Glaspult mit gefassten Tasten, Glocke im Lichtkranz
    mb, mp, fa, fb = AUTO_FARBE[v]
    front = [(-0.30, 0.05), (-0.335, 0.46), (-0.545, 0.695), (-0.56, 0.80), (-0.315, 0.955), (-0.225, 1.50), (-0.262, 1.565), (-0.205, 2.08), (-0.05, 2.235)]; rf = [0.01, 0.10, 0.05, 0.035, 0.09, 0.05, 0.05, 0.14, 0.03]
    umriss = rundpoly(front + [(0.34, 2.235), (0.34, 0.05)], rf + [0.02, 0.01]); vorne = fillet([(0, y, z) for y, z in front], 0.06, 5)
    # Sockel: Stellfüße, zurückgesetzter Kasten, Trittblech, Lichtfuge
    bx('Sockel', 0.70, 0.54, 0.07, 0, 0.05, 0.045, 'satin', 0.004); bx('Trittblech', 0.72, 0.008, 0.075, 0, -0.226, 0.047, 'stahld', 0.002); bx('Lichtfuge', 0.70, 0.006, 0.008, 0, -0.245, 0.092, 'n_' + fa)
    bx('Rumpf', 0.72, 0.46, 2.10, 0, 0.10, 1.15, 'satin', 0)
    for sg in (-1, 1):
        prism('Wange', umriss, sg * 0.362, sg * 0.402, M['lack'], 'X', 0.006); X = sg * 0.402
        # Zierkante, Lichtband und zweite Kante laufen vorn am Gehäuse hoch
        for (dx, m, b, h) in ((0.394, mp, 0.007, 0.010), (0.3805, 'l_' + fa, 0.012, 0.006), (0.367, mb, 0.007, 0.010)): zug('Zierkante', [(-b / 2, -0.004), (-b / 2, h * 0.7), (-b * 0.3, h), (b * 0.3, h), (b / 2, h * 0.7), (b / 2, -0.004)], [(sg * dx, p.y, p.z) for p in vorne], m, zyk=False, up=(1, 0, 0)) if False else streifen('Zierkante', vorne, sg * dx, b, h, m)
        innen = rundpoly([(-0.245, 0.14), (-0.262, 0.50), (-0.47, 0.72), (-0.47, 0.775), (-0.235, 0.915), (-0.145, 1.50), (-0.18, 1.575), (-0.13, 2.02), (-0.02, 2.13), (0.27, 2.13), (0.27, 0.14)], [0.02, 0.08, 0.04, 0.03, 0.08, 0.05, 0.05, 0.10, 0.05, 0.03, 0.02], 4)
        prism('Wangenfeld', innen, X, X + sg * 0.006, M['anthra'], 'X', 0.002); zug('Feldkante', [(-0.0025, 0), (-0.0025, 0.004), (0.0025, 0.004), (0.0025, 0)], [(X + sg * 0.004, y, z) for y, z in innen], mb, (sg, 0, 0), True, 30)
        for (c, w, h) in ((1.86, 0.24, 0.26),): dreh('Lautsprecherring', [(0.118, 0), (0.120, 0.006), (0.108, 0.010), (0.100, 0.004)], X + sg * 0.012, 0.075, c, mb, 32, 'X').scale = (sg, 1, 1); zyl('Lautsprecher', 0.103, 0.004, X + sg * 0.014, 0.075, c, 'loch', 'X', 32)
        for q in range(9): bx('Lueftung', 0.008, 0.26, 0.010, X + sg * 0.009, 0.08, 0.26 + q * 0.024, 'satin', 0.002, (0, sg * 0.5, 0))
        rb('Griffmulde', 0.006, 0.16, 0.05, X + sg * 0.007, 0.10, 0.80, 'satin', 0.003, 2); bx('Griffstange', 0.010, 0.12, 0.012, X + sg * 0.013, 0.10, 0.80, mp, 0.003); [schraube(X + sg * 0.006, y, z, 'X', 0.006, mb) for y, z in ((-0.215, 0.18), (0.24, 0.18), (0.24, 2.09), (0.0, 2.09), (0.24, 1.15))]
        zeichen('glocke', (X + sg * 0.007, 0.08, 1.36), (0, sg, 0), (0, 0, 1), 0.105, mp, 0.003)
        bx('Typenschild', 0.003, 0.09, 0.05, X + sg * 0.007, 0.10, 0.60, 'stahl', 0); tinte('SG-7', 0.022, (X + sg * 0.009, 0.10, 0.592), (0, sg, 0), (0, 0, 1), 'txtn', 'CENTER')
    # Unterteil: Tür mit Bauchglas, Schloss und Bändern
    Eb = Ebene((0, -0.322, 0.275), (1, 0, 0), (0, 0.085, 1)); Eb.leg(rb('Tuer', 0.700, 0.350, 0.024, 0, 0, 0, 'lack', 0.008, 3), 0, 0, 0); fase_rahmen(Eb, 0.56, 0.235, 0.02, [(0, 0), (0.002, 0.007), (0.008, 0.009), (0.014, 0.004), (0.014, 0)], mb, 0.012)
    Eb.leg(bx('Bauchglas', 0.565, 0.24, 0.004, 0, 0, 0, 's_' + fa), 0, 0, 0.013); Eb.leg(bx('Bauchglas dunkel', 0.545, 0.22, 0.003, 0, 0, 0, 'lack'), 0, 0, 0.0165); zeichen('glocke', Eb.p(0, 0.012, 0.018), Eb.X, Eb.Y, 0.062, mp, 0.003)
    for sg in (-1, 1):
        for q in range(4): Eb.leg(bx('Bauchlinie', 0.150 - q * 0.030, 0.0035, 0.003, 0, 0, 0, mb), sg * (0.18 - q * 0.013 + 0.0), 0.030 - q * 0.020, 0.019)
        Eb.leg(zyl('Tuerband', 0.008, 0.05, 0, 0, 0, mb, 'Y', 10), -0.352, sg * 0.12, 0.010)
    Eb.leg(dreh('Schloss', [(0.016, 0), (0.016, 0.004), (0.012, 0.007), (0.0085, 0.007), (0.008, 0.004), (0, 0.004)], 0, 0, 0, 'chrom', 18), 0.315, 0.0, 0.012); Eb.leg(bx('Schluesselschlitz', 0.002, 0.008, 0.002, 0, 0, 0, 'satin'), 0.315, 0, 0.0165)
    # Schürze: Lautsprecherschlitze unter dem Pult
    Es = Ebene((0, -0.440, 0.580), (1, 0, 0), (0, -0.205, 0.225)); Es.leg(bx('Schuerze', 0.716, 0.30, 0.02, 0, 0, 0, 'lack', 0), 0, 0, -0.012); fase_rahmen(Es, 0.52, 0.17, 0.03, [(0, 0), (0.002, 0.006), (0.007, 0.007), (0.012, 0.002), (0.012, 0)], mb, -0.002); Es.leg(bx('Schalltuch', 0.52, 0.17, 0.004, 0, 0, 0, 'loch'), 0, 0, -0.001)
    for q in range(6): Es.leg(rb('Schalllamelle', 0.50, 0.012, 0.012, 0, 0, 0, 'satin', 0.004, 2), 0, -0.065 + q * 0.026, 0.005)
    # Pult: Grundkörper, Handauflage aus Leder, Glasplatte, Tasten, Einzüge
    prism('Pult', rundpoly([(-0.545, 0.712), (-0.558, 0.775), (-0.52, 0.822), (-0.262, 0.940), (-0.20, 0.940), (-0.20, 0.70)], [0.015, 0.02, 0.02, 0.01, 0.005, 0.005], 3), -0.358, 0.358, M['lack'], 'X', 0); dreh('Handauflage', [(0, 0), (0.018, 0.0), (0.028, 0.004), (0.033, 0.014), (0.034, 0.03), (0.034, 0.60), (0.033, 0.616), (0.028, 0.626), (0.018, 0.63), (0, 0.63)], -0.315, -0.548, 0.795, 'leders', 20, 'X')
    for x in (-0.327, 0.327): dreh('Auflagenkappe', [(0.0, -0.010), (0.030, -0.010), (0.037, -0.006), (0.037, 0.006), (0.030, 0.010), (0, 0.010)], x, -0.548, 0.795, mp, 20, 'X')
    for x in (-0.16, 0.16): ring('Naht', 0.0345, 0.0014, (x, -0.548, 0.795), (1, 0, 0), 'champ', 20, 4)
    Ep = Ebene((0, -0.392, 0.8815), (1, 0, 0), (0, 0.258, 0.118)); Ep.leg(rb('Pultglas', 0.690, 0.225, 0.008, 0, 0, 0, 'lack', 0.003, 2), 0, 0, 0.004); fase_rahmen(Ep, 0.690, 0.225, 0.012, [(-0.001, 0), (-0.001, 0.008), (0.003, 0.010), (0.007, 0.006), (0.007, 0)], mb, 0)
    for i, t in enumerate(('1', '5', '10', '50', '100')): leuchttaste(Ep, -0.262 + i * 0.092, -0.052, 0.074, 0.044, 'f_' + fb, t, 0.008)
    tinte('EINSATZ IN MARKEN', 0.013, Ep.p(-0.03, -0.012, 0.0088), Ep.X, Ep.Y, 'druck', 'CENTER'); linie3 = [Ep.p(u, w, 0.0085) for u, w in ((-0.21, -0.018), (-0.21, -0.008), (0.15, -0.008), (0.15, -0.018))]; pipe('Pultlinie', linie3, 0.0008, M[mb], res=0)
    Ep.leg(dreh('Startfassung', [(0.066, 0), (0.066, 0.006), (0.060, 0.013), (0.052, 0.014), (0.048, 0.008)], 0, 0, 0, 'chrom', 32), 0.258, -0.035, 0.008); Ep.leg(dreh('Startlicht', [(0.0485, 0.006), (0.0485, 0.0125), (0.043, 0.0135), (0.041, 0.010)], 0, 0, 0, 'n_' + fa, 32), 0.258, -0.035, 0.008); Ep.leg(dreh('Startknopf', [(0.0415, 0.006), (0.0415, 0.020), (0.039, 0.024), (0.030, 0.0265), (0.015, 0.028), (0, 0.0285)], 0, 0, 0, 'p_' + fa, 32), 0.258, -0.035, 0.008); tinte('START', 0.021, Ep.p(0.258, -0.042, 0.0372), Ep.X, Ep.Y, 'txtn', 'CENTER')
    Ep.leg(rb('Markeneinzug', 0.135, 0.050, 0.034, 0, 0, 0, 'satin', 0.008, 3), 0.255, 0.076, 0.020); Ep.leg(bx('Einzugschlitz', 0.085, 0.006, 0.004, 0, 0, 0, 'chrom', 0.001), 0.255, 0.076, 0.0365); Ep.leg(bx('Einzuglicht', 0.095, 0.004, 0.003, 0, 0, 0, 'l_' + fb), 0.255, 0.060, 0.0365)
    Ep.leg(rb('Kartenleser', 0.085, 0.040, 0.022, 0, 0, 0, 'satin', 0.006, 3), -0.275, 0.070, 0.014); Ep.leg(bx('Kartenschlitz', 0.060, 0.004, 0.003, 0, 0, 0, 'n_cyan'), -0.275, 0.074, 0.0255); Ep.leg(bx('Zaehlwerk', 0.250, 0.052, 0.004, 0, 0, 0, 's_' + fa), -0.03, 0.062, 0.009); tinte('SCHICHTGLOCKE', 0.026, Ep.p(-0.03, 0.053, 0.0115), Ep.X, Ep.Y, 'f_' + fb, 'CENTER')
    # Schirme: Rückwanne, geschichtete Blenden, Mittelsteg mit Lüftung, Kamera und Sensor
    Eh = Ebene((0, -0.224, 1.225), (1, 0, 0), (0, math.sin(0.183), math.cos(0.183))); Ek = Ebene((0, -0.188, 1.845), (1, 0, 0), (0, math.sin(0.107), math.cos(0.107)))
    for (E, h) in ((Eh, 0.53), (Ek, 0.52)):
        E.leg(bx('Schirmwanne', 0.722, h + 0.05, 0.02, 0, 0, 0, 'satin'), 0, 0, -0.040); fase_rahmen(E, 0.652, h - 0.004, 0.022, [(0, -0.030), (0, 0.004), (0.004, 0.008), (0.010, 0.008), (0.013, 0.004), (0.013, -0.030)], 'satin', 0, 'Schirmblende', 4); fase_rahmen(E, 0.680, h + 0.022, 0.030, [(0, -0.030), (0, 0.010), (0.003, 0.013), (0.008, 0.012), (0.011, 0.006), (0.011, -0.030)], mb, 0, 'Schirmrahmen', 5)
    rb('Mittelsteg', 0.722, 0.05, 0.075, 0, -0.205, 1.537, 'lack', 0.012, 3); bx('Steglicht', 0.60, 0.004, 0.005, 0, -0.2315, 1.537, 'n_' + fa); [bx('Stegleiste', 0.64, 0.005, 0.004, 0, -0.2315, 1.537 + s * 0.012, mb) for s in (-1, 1)]; [schraube(sg * 0.335, -0.231, 1.537, 'Y', 0.005, mb) for sg in (-1, 1)]
    # Kopf: Lichtfuge, Sockel, Bogen mit Schrift, Glocke im Kranz
    bx('Kopfleiste', 0.60, 0.40, 0.012, 0, 0.08, 2.241, mb, 0.003); bx('Kopflicht', 0.57, 0.30, 0.012, 0, 0.06, 2.253, 'n_' + fa); rb('Kopfsockel', 0.62, 0.34, 0.035, 0, 0.07, 2.276, 'lack', 0.010, 3)
    B = [(-0.31, 2.293)] + [(math.cos(PI - i * PI / 20) * 0.31, 2.405 + math.sin(i * PI / 20) * 0.185) for i in range(21)] + [(0.31, 2.293)]; prism('Kopfbogen', B, 0.03, 0.11, M['lack'], 'Y', 0.006); zug('Bogenkante', [(-0.006, -0.006), (-0.006, 0.012), (0.006, 0.012), (0.006, -0.006)], [(x, 0.03, z) for x, z in B], mp, (0, -1, 0)); zug('Bogenlicht', [(-0.0035, -0.004), (-0.0035, 0.005), (0.0035, 0.005), (0.0035, -0.004)], [(x * 0.945, 0.03, 2.293 + (z - 2.293) * 0.95 + 0.004) for x, z in B[1:-1]], 'l_' + fa, (0, -1, 0))
    tinte('SCHICHTGLOCKE', 0.058, (0, 0.030, 2.338), FX, FY, mp, 'CENTER', dick=0.008, sp=1.12); glocke(0, 0.012, 2.415, 0.056, 'gold', 24); ring('Glockenkranz', 0.092, 0.0045, (0, 0.022, 2.452), (0, 1, 0), 'n_' + fa, 32); pipe('Glockenstuhl', [(-0.0, 0.03, 2.53), (0, 0.012, 2.53), (0, 0.012, 2.49)], 0.004, M[mp], res=1)
    for sg in (-1, 1): dreh('Meldelampe', [(0.018, 0), (0.018, 0.01), (0.014, 0.014), (0.014, 0.05), (0.010, 0.058), (0, 0.06)], sg * 0.27, 0.17, 2.293, 'f_' + ('weiss' if sg < 0 else fa), 14); ring('Lampenring', 0.0165, 0.003, (sg * 0.27, 0.17, 2.306), (0, 0, 1), mp, 14)
    strahl('Schirmschein', (0, -0.34, 1.4), (math.radians(80), 0, 0), 0.6, 0.9, 9, (1.0, 0.72, 0.62)); strahl('Fussschein', (0, -0.32, 0.085), (0, 0, 0), 0.6, 0.05, 1.2, fa)
def streifen(name, P, x, b, h, m):      # flaches Band auf der Vorderkante der Wange: folgt dem Umriss P (y, z), b breit in x, h hoch nach außen
    V, F = [], []; n = len(P)
    for i, p in enumerate(P):
        a = P[max(0, i - 1)]; c = P[min(n - 1, i + 1)]; t = Vector((0, c.y - a.y, c.z - a.z)).normalized(); N_ = Vector((0, -t.z, t.y)); N_ = N_ if True else -N_
        for (dx, dh) in ((-b / 2, -0.004), (-b / 2, h * 0.7), (-b * 0.28, h), (b * 0.28, h), (b / 2, h * 0.7), (b / 2, -0.004)): V.append(Vector((x + dx, p.y, p.z)) + N_ * dh)
    for i in range(n - 1):
        for e in range(5): F.append((i * 6 + e, i * 6 + e + 1, (i + 1) * 6 + e + 1, (i + 1) * 6 + e))
    return netz(name, V, F, m, 32)

def stuhl(x=0.0, y=0.0, ang=0.0, leder='lederw', holz='nussd', metall='champ', h=0.62):      # Drehstuhl: gedrehter Fuß, Fußring, Sitz mit Keder, gebogene Lehne mit Wülsten; wer sitzt, schaut nach +y
    T = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(ang, 4, 'Z'); prev = REC[0]; REC[0] = []
    dreh('Stuhlfuss', [(0.0, 0.0), (0.235, 0.0), (0.240, 0.005), (0.236, 0.012), (0.215, 0.018), (0.12, 0.030), (0.065, 0.045), (0.042, 0.075), (0.034, 0.12), (0.032, h - 0.20), (0.042, h - 0.19), (0.044, h - 0.17), (0.044, h - 0.10), (0.090, h - 0.075), (0.092, h - 0.066)], 0, 0, 0, metall, 32, winkel=40)
    ring('Fussring', 0.175, 0.011, (0, 0, 0.235), (0, 0, 1), metall, 32, 8); [pipe('Ringstrebe', [(math.cos(a) * 0.03, math.sin(a) * 0.03, 0.235), (math.cos(a) * 0.175, math.sin(a) * 0.175, 0.235)], 0.007, M[metall], res=1) for a in (0.5, 0.5 + 2 * PI / 3, 0.5 + 4 * PI / 3)]; dreh('Ringnabe', [(0.040, 0.215), (0.044, 0.222), (0.044, 0.248), (0.040, 0.255)], 0, 0, 0, metall, 20)
    rb('Sitzschale', 0.43, 0.42, 0.030, 0, 0, h - 0.052, holz, 0.014, 3); kissen('Sitzpolster', 0.47, 0.455, 0.092, 0, 0, h + 0.008, leder, 0.040, 0.018, n=5); zug('Keder', kreis(0.0052, 5), [(a, b, h + 0.034) for a, b in rundrect(0.468, 0.452, 0.045, 4)], 'leders' if leder != 'leders' else 'lederc', (0, 0, 1), True, 80); [zug('Sitznaht', [(-0.0018, 0), (0.0018, 0), (0.0018, 0.003), (-0.0018, 0.003)], [(sx * 0.078, -0.17 + q * 0.34 / 6, h + 0.0535 + 0.0165 * (1 - abs((-0.17 + q * 0.34 / 6) / 0.2275) ** 2.5) * (1 - (0.078 / 0.235) ** 2.5)) for q in range(7)], 'leders') for sx in (-1, 1)]
    # Lehne: Schale aus Holz hinten, Polster mit fünf senkrechten Wülsten vorn, Metallrahmen dazwischen
    zb, hb = h + 0.115, 0.43
    def ort(u, v, d): br = 0.228 - 0.022 * v ** 3; X_ = br * u; Y_ = -0.235 - 0.055 * v + 0.085 * u * u * (1 - 0.25 * v); nx = 2 * 0.085 * u / br; l = math.hypot(nx, 1); return Vector((X_ - nx / l * d, Y_ + d / l, zb + hb * v - (0.05 * u ** 4 if v > 0.9 else 0) * v))
    def flaeche(name, m, d, nu, nv, um, winkel=80):
        V = [ort(-1 + 2 * i / nu, j / nv, d(-1 + 2 * i / nu, j / nv)) for j in range(nv + 1) for i in range(nu + 1)]; F = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]; return netz(name, V, F if um else [f[::-1] for f in F], m, winkel)
    rnd = lambda t: min(1.0, max(0.0, 1 - abs(t)) / 0.10) ** 0.5
    flaeche('Lehnenpolster', leder, lambda u, v: 0.004 + (0.022 + 0.020 * abs(math.cos(PI * (u * 2.5))) ** 0.6) * rnd(u) * rnd(2 * v - 1), 30, 10, False); flaeche('Lehnenschale', holz, lambda u, v: -0.010 - 0.008 * rnd(u) * rnd(2 * v - 1), 12, 6, True)
    R_ = [ort(u, 0, -0.003) for u in [-1 + i / 6 for i in range(13)]] + [ort(1, v / 6, -0.003) for v in range(1, 6)] + [ort(1 - i / 6, 1, -0.003) for i in range(13)] + [ort(-1, 1 - v / 6, -0.003) for v in range(1, 6)]; pipe('Lehnenrahmen', R_, 0.009, M[metall], res=1, cyclic=True)
    for sg in (-1, 1): pipe('Lehnenbuegel', [(sg * 0.13, -0.10, h - 0.060), (sg * 0.14, -0.235, h - 0.055), (sg * 0.14, -0.262, h + 0.10), ort(sg * 0.6, 0.30, -0.018)], 0.009, M[metall], 0.05, res=1)
    pipe('Lehnengriff', [ort(-0.35, 0.86, -0.016), ort(-0.33, 0.86, -0.045), ort(0.33, 0.86, -0.045), ort(0.35, 0.86, -0.016)], 0.007, M[metall], 0.02, res=1)
    objs = REC[0]; REC[0] = prev
    for o in objs: o.matrix_basis = T @ o.matrix_basis
    if prev is not None: prev.extend(objs)

MARKENFARBE = ('mrot', 'mblau', 'mgruen', 'mschw', 'gold')
def markenstapel(x, y, z, k, m, R=None, achse='Z', r=0.0195):      # Stapel aus k Marken mit weißen Randfeldern und Prägung
    h = 0.0034 * k; prev = REC[0]; REC[0] = []; zyl('Marken', r, h, 0, 0, h / 2, m, n=18)
    for q in range(6): a = q * PI / 3 + 0.2; bx('Randfeld', 0.0016, 0.0075, h * 0.98, math.cos(a) * (r - 0.0004), math.sin(a) * (r - 0.0004), h / 2, 'porz', 0, (0, 0, a))
    zyl('Praegung', r * 0.66, 0.0006, 0, 0, h + 0.0003, 'porz', n=14); zyl('Praegung', r * 0.56, 0.0006, 0, 0, h + 0.0007, m, n=14)
    objs = REC[0]; REC[0] = prev; D = Matrix.Translation((x, y, z)) @ (Matrix.Rotation((R.uniform(0, 1) if R else 0), 4, 'Z') if achse == 'Z' else Matrix.Rotation(PI / 2, 4, 'X'))
    for o in objs: o.matrix_basis = D @ o.matrix_basis
    if prev is not None: prev.extend(objs)
def karte(x, y, z, a, s=None, art='pik'):      # Spielkarte, flach; ohne Wert: Rückseite
    E = Ebene((x, y, z), (math.cos(a), math.sin(a), 0), (-math.sin(a), math.cos(a), 0)); netz('Karte', [E.p(u, v, 0.0006) for u, v in rundrect(0.063, 0.088, 0.004, 2)], [tuple(range(12))], 'porz', glatt=False)
    if s: m = 'rotk' if art in ('herz', 'karo') else 'txtn'; tinte(s, 0.024, E.p(-0.026, 0.021, -0.0008), E.X, E.Y, m); zeichen(art, E.p(-0.0195, 0.010, 0.0007), E.X, E.Y, 0.0068, m, 0.0002); zeichen(art, E.p(0.004, -0.010, 0.0007), E.X, E.Y, 0.0175, m, 0.0002)
    else: netz('Kartenrueck', [E.p(u, v, 0.0009) for u, v in rundrect(0.055, 0.080, 0.003, 2)], [tuple(range(12))], 'weinl', glatt=False); zeichen('glocke', E.p(0, 0, 0.0009), E.X, E.Y, 0.014, 'druck', 0.0002)
BREIT = {'I': 0.24, ' ': 0.22, 'M': 0.62, 'W': 0.70, 'J': 0.34, 'L': 0.38, 'E': 0.40, 'F': 0.38, 'T': 0.40, '1': 0.34, ':': 0.22, '·': 0.22}
def bogentext(s, size, r, z, m, cy=0.35, ky=0.92, mitte=1.5 * PI):      # Schrift entlang des Tischbogens, lesbar vom Platz der Spieler aus
    B_ = [BREIT.get(c, 0.46) * size * 1.12 for c in s]; a = mitte - sum(B_) / r / 2
    for c, b in zip(s, B_):
        a += b / 2 / r
        if c != ' ': t = Vector((-math.sin(a), math.cos(a) * ky, 0)).normalized(); tinte(c, size, (math.cos(a) * r, cy + math.sin(a) * r * ky, z - 0.0022), t, (-t.y, t.x, 0), m, 'CENTER')
        a += b / 2 / r
def trommel(x, y, r, z0, z1, m, nut=28, tief=0.012):      # geriffelte Säule (Kanneluren), oben und unten Metallringe
    n = nut * 4; V = []; F = []; R_ = [r + tief * abs(math.sin(PI * i / 4 / 1.0)) ** 0.7 if i % 4 else r for i in range(n)]
    for z in (z0, z0 + (z1 - z0) / 3, z0 + 2 * (z1 - z0) / 3, z1): V += [(x + math.cos(i * 2 * PI / n) * R_[i], y + math.sin(i * 2 * PI / n) * R_[i], z) for i in range(n)]
    for j in range(3):
        for i in range(n): k = (i + 1) % n; F.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    netz('Trommel', V, F, m, 55); [dreh('Trommelring', [(r - 0.01, a), (r + tief + 0.010, a), (r + tief + 0.014, a + 0.008), (r + tief + 0.014, a + 0.022), (r + tief + 0.008, a + 0.030), (r - 0.01, a + 0.030)], x, y, 0, 'champ', 40) for a in (z0, z1 - 0.03)]
LEER = True
def spieltisch_(nr, tuch, leder, fa):      # Tisch für Siebzehn und Vier: vier Plätze an der Rundung (−y), der Geber steht an der geraden Seite (+y)
    f = 0.9; cy, ky = 0.35, 0.92; n = 40; bg = lambda r, a0=0.0, a1=1.0, k=n: [(math.cos(PI + PI * (a0 + (a1 - a0) * i / k)) * r, cy + math.sin(PI + PI * (a0 + (a1 - a0) * i / k)) * r * ky) for i in range(k + 1)]; w3 = lambda P, z: [(x, y, z) for x, y in P]
    # Platte: Zarge mit Zierleisten, Tuch, Laufbahn aus Nussbaum mit Messingeinlagen, gepolsterte Armlehne mit Keder
    prism('Tischzarge', bg(1.27) , 0.765, f - 0.012, M['nussd'], 'Z', 0); [draht('Zargenleiste', w3(bg(1.272), z), 0.006, 'champ', 6) for z in (0.775, 0.855)]; zug('Tischlicht', [(-0.006, -0.004), (0.006, -0.004), (0.006, 0.004), (-0.006, 0.004)], w3(bg(1.235), 0.760), 'n_' + fa)
    prism('Tischtuch', bg(1.135), f - 0.02, f, M[tuch], 'Z', 0); zug('Laufbahn', [(-0.066, -0.02), (-0.066, 0.010), (-0.060, 0.013), (0.060, 0.013), (0.066, 0.010), (0.066, -0.02)], w3(bg(1.195), f), 'nussq', winkel=50); [zug('Einlage', [(-0.0025, 0.0), (-0.0025, 0.0142), (0.0025, 0.0142), (0.0025, 0.0)], w3(bg(r), f), 'gold', winkel=50) for r in (1.150, 1.240)]
    PR = [(0.080 * math.cos(a) * (1.0 if math.sin(a) < 0 else 1.0), 0.012 + 0.052 * math.sin(a) if math.sin(a) > 0 else 0.012 + 0.046 * math.sin(a)) for a in [i * 2 * PI / 14 for i in range(14)]]; zug('Armlehne', PR, w3(bg(1.325), f - 0.012), leder, winkel=80); [draht('Keder', w3(bg(r), z), 0.0045, 'leders', 5) for r, z in ((1.262, f + 0.012), (1.402, f - 0.016))]
    for i in range(9): a = PI + (i + 0.5) * PI / 9; ux, uy = math.cos(a), math.sin(a); zug('Lehnennaht', [(-0.0015, 0), (0.0015, 0), (0.0015, 0.0022), (-0.0015, 0.0022)], [(ux * (1.325 + 0.079 * math.cos(t)), cy + uy * ky * (1.325 + 0.079 * math.cos(t)), f + 0.0515 * math.sin(t)) for t in [PI * q / 10 for q in range(1, 10)]], 'leders', winkel=80)
    for sg in (-1, 1): rb('Lehnenende', 0.175, 0.030, 0.115, sg * 1.325, cy + 0.014, f - 0.006, 'champ', 0.012, 3)
    for a in (PI * 1.02, PI * 1.25, PI * 1.5, PI * 1.75, PI * 1.98): x, y = math.cos(a) * 1.195, cy + math.sin(a) * 1.195 * ky; dreh('Becherhalter', [(0.0, 0.0145), (0.034, 0.0145), (0.0355, 0.018), (0.040, 0.0205), (0.046, 0.0195), (0.0475, 0.013)], x, y, f, 'champ', 24); zyl('Becherboden', 0.033, 0.0006, x, y, f + 0.0152, 'filzs', n=20)
    for (a, m) in ((PI * 1.25, 'fl_b'), (PI * 1.98, 'fl_k')): x, y = math.cos(a) * 1.195, cy + math.sin(a) * 1.195 * ky; glas(x, y, f + 0.0155, m)
    # Aufdruck: Bögen mit Schrift, Einsatzfelder
    for r in (0.555, 0.690): linie(bg(r, 0.13, 0.87, 26), 0.004, f, 'druck')
    bogentext('SIEBZEHN UND VIER ZAHLT 3 ZU 2', 0.062, 0.620, f + 0.0008, 'druck', cy, ky); bogentext('GEBER BLEIBT AB 17 STEHEN', 0.040, 0.500, f + 0.0008, 'druck', cy, ky); zeichen('glocke', (0, -0.005, f + 0.0002), (1, 0, 0), (0, 1, 0), 0.075, 'druck', 0.0008); linie(kreis(0.115, 32), 0.003, f, 'druck', True) if False else ring('Druckkreis', 0.115, 0.0018, (0, -0.005, f), (0, 0, 1), 'druck', 36, 4)
    R = random.Random(nr); H = [[('A', 'pik'), ('9', 'herz')], [('K', 'karo'), ('6', 'kreuz')], [('10', 'herz'), ('8', 'pik')], [('7', 'kreuz'), ('D', 'karo')]]
    for i in range(4):
        a = PI + (i + 0.5) * PI / 4; ux, uy = math.cos(a), math.sin(a) * ky; w = a + PI / 2; E = Ebene((ux * 0.985, cy + uy * 0.985, f), (math.cos(w), math.sin(w), 0), (-math.sin(w), math.cos(w), 0))
        zug('Einsatzfeld', [(-0.002, 0), (0.002, 0), (0.002, 0.0012), (-0.002, 0.0012)], E.weg(rundrect(0.17, 0.125, 0.02, 4)), 'druck', (0, 0, 1), True); ring('Einsatzkreis', 0.046, 0.0018, E.p(0, 0, 0), (0, 0, 1), 'druck', 32, 4); zeichen(('pik', 'herz', 'kreuz', 'karo')[i], E.p(0.066, -0.043, 0.0002), E.X, E.Y, 0.010, 'druck', 0.0008)
        # Einsätze, Karten und Stapel vor den Plätzen: seit 30.12.2026 echt im Spiel (kasinoSitz.ts), deshalb hier leer
        if not LEER and i != 2: p = E.p(0, 0); markenstapel(p.x, p.y, f, 3 + (i * 2 + nr) % 5, MARKENFARBE[(i + nr) % 5], R)
        for q, (s, art) in enumerate([] if LEER else H[(i + nr) % 4]): p = E.p(-0.018 + q * 0.030, 0.150 + q * 0.020); karte(p.x, p.y, f + 0.0006 + q * 0.0012, w + R.uniform(-0.05, 0.05), s, art)
        if not LEER and i in (0, 3): p = E.p(-0.15, -0.02); [markenstapel(p.x + q * 0.042 * math.cos(w), p.y + q * 0.042 * math.sin(w), f, R.randint(3, 11), MARKENFARBE[(q + nr) % 4], R) for q in range(3)]
        stuhl(ux * 1.80, cy + uy * 1.84, a + PI / 2, leder, 'nussd', 'champ', 0.62)
    # Platz des Gebers: Kante, Markenbank, Kartenschlitten, Ablage, Schild
    rb('Geberkante', 2.46, 0.07, 0.055, 0, cy + 0.035, f - 0.012, 'nussd', 0.010, 3); bx('Kantenleiste', 2.46, 0.006, 0.006, 0, cy + 0.002, f + 0.0125, 'gold')
    rb('Markenbank', 0.66, 0.205, 0.018, -0.06, 0.235, f + 0.006, 'stahl', 0.006, 3); bx('Bankmulde', 0.63, 0.175, 0.003, -0.06, 0.235, f + 0.0155, 'satin')
    for q in range(9): x = -0.06 - 0.28 + q * 0.07; bx('Bankrippe', 0.004, 0.17, 0.016, x - 0.035, 0.235, f + 0.021, 'stahl', 0.001); m = MARKENFARBE[(q // 2) % 5]; [markenstapel(x, 0.235 + 0.082 - s_ * 0.054, f + 0.030, 15, m, None, 'Y', 0.0195) for s_ in range(3 - (q % 3 == 1))]
    bx('Bankrippe', 0.004, 0.17, 0.016, -0.06 + 0.315, 0.235, f + 0.021, 'stahl', 0.001)
    prism('Kartenschlitten', rundpoly([(0.30, f + 0.002), (0.30, f + 0.118), (0.22, f + 0.122), (0.02, f + 0.046), (0.005, f + 0.03), (0.005, f + 0.002)], 0.012, 3), 0.70, 0.815, M['lack'], 'X', 0.003); prism('Schlittenkarten', [(0.10, f + 0.079), (0.21, f + 0.121), (0.215, f + 0.117), (0.105, f + 0.075)], 0.722, 0.793, M['porz'], 'X', 0); zyl('Schlittenrolle', 0.012, 0.074, 0.7575, 0.075, f + 0.078, 'chrom', 'X', 14); bx('Schlittenkarte', 0.063, 0.05, 0.0012, 0.7575, 0.0, f + 0.010, 'porz', 0, (0.35, 0, 0)); [bx('Schlittenband', 0.117, 0.004, 0.004, 0.7575, y, z, 'champ') for y, z in ((0.012, f + 0.040), (0.298, f + 0.113))]
    for (w_, h_, d_, x, y) in ((0.10, 0.012, 0.13, -0.78, 0.22),): rb('Ablage', w_, d_, h_, x, y, f + 0.006, 'fl_r', 0.003, 2); [rb('Ablagewand', 0.006, d_, 0.085, x + sg * 0.047, y, f + 0.048, 'fl_r', 0.002, 2) for sg in (-1, 1)]; [karte(x, y - 0.005, f + 0.013 + q * 0.004, 0.02 * (q % 3 - 1)) for q in range(5)]
    for (x, y, t, u) in ((-1.0, 0.16, 'TISCH %d' % nr, '2 BIS 1000 MARKEN'),): bx('Schildfuss', 0.13, 0.05, 0.008, x, y, f + 0.004, 'champ', 0.002); rb('Tischschild', 0.15, 0.012, 0.105, x, y, f + 0.062, 'lack', 0.005, 2, (-0.2, 0, 0)); tinte(t, 0.036, (x, y - 0.014, f + 0.068), FX, (0, 0.2, 1), 'f_warm', 'CENTER'); tinte(u, 0.024, (x, y - 0.0065, f + 0.034), FX, (0, 0.2, 1), 'txtp', 'CENTER')
    bx('Muenzschlitz', 0.10, 0.03, 0.006, 0.45, 0.27, f + 0.003, 'chrom', 0.002); bx('Schlitz', 0.07, 0.006, 0.001, 0.45, 0.27, f + 0.0065, 'satin')
    # Unterbau: zwei geriffelte Säulen, Verbindung, Fußplatte, Fußreling
    for x in (-0.46, 0.46): trommel(x, 0.0, 0.21, 0.075, 0.765, 'nuss', 26)
    rb('Verbindung', 0.62, 0.20, 0.50, 0, 0.02, 0.44, 'lack', 0.01, 2); zeichen('glocke', (0, -0.082, 0.46), FX, FY, 0.085, 'gold', 0.005); [bx('Verbindungsleiste', 0.50, 0.006, 0.008, 0, -0.082, z, 'champ') for z in (0.24, 0.66)]
    prism('Fussplatte', rundpoly([(-0.82, -0.28), (0.82, -0.28), (0.82, 0.30), (-0.82, 0.30)], 0.16, 7), 0.0, 0.055, M['lack'], 'Z', 0.012); prism('Fussplattenring', rundpoly([(-0.835, -0.295), (0.835, -0.295), (0.835, 0.315), (-0.835, 0.315)], 0.17, 7), 0.008, 0.024, M['champ'], 'Z', 0.004)
    draht('Fussreling', w3(bg(0.98, 0.10, 0.90, 26), 0.20), 0.017, 'champ', 10); 
    for a in (0.12, 0.31, 0.5, 0.69, 0.88): t = PI + PI * a; x, y = math.cos(t) * 0.98, cy + math.sin(t) * 0.98 * ky; dreh('Relingfuss', [(0.036, 0), (0.038, 0.005), (0.030, 0.012), (0.013, 0.022), (0.011, 0.19), (0.022, 0.198), (0.022, 0.215)], x, y, 0, 'champ', 16)
    # Leuchte: zwei schlanke Metallringe mit warmem Licht nach unten
    for (cx, cy_, r, z, b) in ((0, -0.15, 1.05, 3.05, 0.045), (0.10, -0.05, 0.62, 3.34, 0.038)):
        dreh('Leuchtenring', [(r - b, z + 0.010), (r - b, z), (r - b * 0.75, z), (r - b * 0.75, z + 0.012), (r + b * 0.75, z + 0.012), (r + b * 0.75, z), (r + b, z), (r + b, z + 0.050), (r + b * 0.8, z + 0.062), (r - b * 0.8, z + 0.062), (r - b, z + 0.050), (r - b, z + 0.010)], cx, cy_, 0, 'champ', 56); dreh('Leuchtenglas', [(r - b * 0.74, z + 0.006), (r + b * 0.74, z + 0.006)][::-1], cx, cy_, 0, 'f_warm', 56)
        for q in range(3): t = q * 2 * PI / 3 + r; pipe('Leuchtenseil', [(cx + math.cos(t) * r, cy_ + math.sin(t) * r, z + 0.06), (0.03 * math.cos(t), -0.1 + 0.03 * math.sin(t), H_SAAL - 0.55)], 0.0022, M['stahl'], res=0); zyl('Seilhalter', 0.007, 0.024, cx + math.cos(t) * r, cy_ + math.sin(t) * r, z + 0.072, 'champ', n=8)
    dreh('Leuchtenteller', [(0.0, H_SAAL - 0.57), (0.05, H_SAAL - 0.57), (0.055, H_SAAL - 0.56), (0.012, H_SAAL - 0.53), (0.010, H_SAAL + 0.1)], 0, -0.1, 0, 'champ', 20)
    strahl('Tischlampe', (0, -0.15, 3.02), (0, 0, 0), 1.6, 1.6, 95, (1.0, 0.80, 0.58))
def glas(x, y, z, m='fl_b', h=0.105, r=0.034):      # Trinkglas mit Getränk und Eiswürfel
    dreh('Glas', [(0, 0), (r * 0.86, 0), (r * 0.9, 0.004), (r, h)], x, y, z, 'lens', 16); dreh('Getraenk', [(0, 0.012), (r * 0.86, 0.012), (r * 0.94, h * 0.72), (0, h * 0.72)], x, y, z, m, 14); bx('Eis', 0.020, 0.020, 0.018, x + 0.006, y - 0.004, z + h * 0.74, 'fl_k', 0.003, (0.2, 0.3, 0.6)); bx('Eis', 0.018, 0.018, 0.016, x - 0.010, y + 0.008, z + h * 0.73, 'fl_k', 0.003, (0.5, 0.1, 0.2))
TISCHE = {1: ('filz1', 'leders', 'warm'), 2: ('filz2', 'leders', 'warm'), 3: ('filz3', 'leders', 'warm')}
PROP.clear(); PROP.update({'automat_' + v: (lambda v=v: automat_(v)) for v in AUTO_FARBE}); PROP.update({'spieltisch_%d' % i: (lambda i=i, a=a: spieltisch_(i, *a)) for i, a in TISCHE.items()}); PROP['stuhl'] = lambda: stuhl(); PROP['stuhl_s'] = lambda: stuhl(leder='leders')
