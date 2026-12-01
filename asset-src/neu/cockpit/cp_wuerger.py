# Würger: Cockpit für die Ich-Sicht im Flug – Studie „Form statt Textur“ (01.12.2026, ersetzt die erste Fassung vom 30.11.).
# Wunsch des Nutzers: der Look guter Jäger-Cockpits (weiche Fasen überall, sichtbares Tragwerk in Akzentfarbe, geschichtete Felder, Mechanik zum
# Anfassen, Aufkleber). Eigener Entwurf in dieser Art, kein Nachbau eines fremden Cockpits:
#   - rotes Fachwerk (Rumpfrot des Würgers) aus Holmen, Pfosten und Streben mit verschraubten Knotenblechen; dunkle Haut dahinter
#   - Instrumententräger im roten Bogen: drei Anzeigen in achteckigen Gehäusen mit geriffelten Rändern, darunter Ziel und Antrieb, Drehgeber
#   - links die Schubeinheit: Gehäuse aus blankem Metall mit Kulisse, Hebel mit geformtem Griff (beweglich); rechts Bediengeräte
#   - Mittelknüppel mit geformtem Griff auf einem Kugelgelenk mit Balg (beweglich)
#   - Schleudersitz: Schale, zweifarbige Polster, Kopfkasten mit Zuggriff, Gurte, Bastion-Zeichen
#   - Aufkleber aus dem eigenen Atlas (Warndreieck, Streifen, Rettung, Schilder, Kennung)
# Rahmen und Glas der Kanzel kommen aus dem Rumpfmodell.
import bpy, sys, os, json
B = os.path.dirname(os.path.abspath(__file__))
for f in ('cp_lib.py', 'cp_teile.py', 'cp_fein.py'): exec(open(os.path.join(B, f), encoding='utf-8').read())
NAME, LAENGE = 'Wuerger', 24.8
AUGE = Vector((0.0, 6.33, 1.17))      # Bau-Koordinaten; Spiel: (0, 1.17, −6.33)
BODEN = -1.31                         # Boden der Wanne unter dem Auge
RING = [(0.75, -1.45, -0.27), (0.77, -0.45, -0.31), (0.77, 0.95, -0.40), (0.68, 2.35, -0.55), (0.45, 3.55, -0.70), (0.0, 4.35, -0.78)]      # Unterkante des Glases (cp_glas.py)
WB = 0.64                             # halbe lichte Breite der Wanne
ROT, DKL, HELL, ALU = 'Akzent', 'Formteil', 'Formteil hell', 'Formteil alu'
def sill(y):
    for a, b in zip(RING, RING[1:]):
        if a[1] <= y <= b[1]: t = (y - a[1]) / (b[1] - a[1]); return a[2] + (b[2] - a[2]) * t
    return RING[0][2] if y < RING[0][1] else RING[-1][2]

def huelle(netze):
    with Platz((0, 0, 0)):
        def frei(c):
            y = c.y - AUGE.y
            if abs(c.x) < 0.1 and y > 0.3 and c.z < AUGE.z + 0.25: return False
            if y > 2.0 and c.z > AUGE.z + sill(y) + 0.06: return False
            return True
        rumpf_teile(netze, 'Schwarzmetall', ((-0.95, AUGE.y - 1.6, AUGE.z - 0.85), (0.95, AUGE.y + 4.5, AUGE.z + 0.6)), 'Rahmen', innen=frei)
        def glas(c): return not (abs(c.x) < 0.2 and 8.25 < c.y < 8.55)
        rumpf_teile(netze, 'Schauglas', ((-0.95, AUGE.y - 1.6, AUGE.z - 0.85), (0.95, AUGE.y + 4.5, AUGE.z + 0.6)), 'Glas', innen=glas)
        def aussen(c):
            if abs(c.x) < 0.8 and AUGE.y - 1.55 < c.y < AUGE.y + 4.4 and c.z > AUGE.z + BODEN - 0.05: return False
            return True
        rumpf_teile(netze, r'^(?!.*(Schauglas|Cockpit|Sitz|Gurt|Taste|Warnstreifen|Anzeige|LED|Licht|Gummi|Sensorglas)).*', ((-2.6, AUGE.y - 2.2, AUGE.z - 1.9), (2.6, AUGE.y + 5.0, AUGE.z + 0.7)), 'Rumpf innen', innen=aussen)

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
            R = [Vector((s * (x - 0.035), y, z - 0.03)) for x, y, z in RING if y < 3.0]
            rohr('Rahmen', R, 0.03, 8); rohr('Gummi', [p + Vector((s * 0.016, 0, 0.028)) for p in R], 0.007, 6)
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
                aufkleber('rettung', 0.17, (0, 0.0262, 0.94)); aufkleber('gefahr', 0.07, (-0.17, 0.0262, 0.92)); aufkleber('schild_sich', 0.09, (0.17, 0.0262, 0.93))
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
# Schubeinheit, Knüppel, Bediengeräte
# =====================================================================================
def schubeinheit(ort):
    """links: Gehäuse aus blankem Metall auf zwei Rohren am Fachwerk, Kulisse oben, Hebel mit geformtem Griff. Liefert Griffpunkt und Drehpunkt."""
    with Platz(ort):
        # Tragrohre zum Fachwerk, Grundplatte
        for y in (-0.1, 0.12): rohr('Metall', [(-0.02, y, 0.0), (-0.13, y, 0.0)], 0.012, 10); bolzen((-0.02, y, 0.014), 0.006, 'Z')
        block(DKL, (0.15, 0.42, 0.02), (0.01, 0.02, 0.0), 0.006, 2)
        # Gehäuse: gerundeter Block aus blankem Metall, oben die Kulisse (dunkler Schlitz), Rastmarken, Schrift
        koerper(ALU, [(0.008, 0.01, 0.02, 0.07, 0.15, 4.0), (0.02, 0.01, 0.02, 0.074, 0.156, 4.0), (0.075, 0.01, 0.02, 0.074, 0.156, 4.0), (0.092, 0.01, 0.02, 0.066, 0.148, 4.0), (0.098, 0.01, 0.02, 0.05, 0.13, 4.0)], 24)
        block('Fuge', (0.02, 0.22, 0.004), (0.01, 0.02, 0.099), 0.002, 1)
        aufkleber('schub', 0.2, (-0.036, 0.02, 0.0992), rx=-90, rz=90)
        for sx in (-1, 1): bolzenreihe((0.01 + sx * 0.076, -0.09, 0.05), (0.01 + sx * 0.076, 0.13, 0.05), 3, 0.005, 'X' if sx > 0 else '-X', 'Metall')
        # Tastenleiste vor dem Gehäuse: blanke Blende mit drei Tasten und Kontrolllicht
        block(ALU, (0.11, 0.1, 0.014), (0.01, 0.24, 0.016), 0.005, 2)
        for k in range(3): block('Taste', (0.024, 0.03, 0.008), (-0.02 + k * 0.03, 0.245, 0.025), 0.003, 1)
        quader('Licht Warm', (0.07, 0.006, 0.002), (0.01, 0.203, 0.0235), 0)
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

def knueppel_fein(ort):
    """Mittelknüppel: Sockel, Kugelgelenk mit Balg, geformter Griff mit Daumenauflage, Abzug und Schaltern (beweglich). Liefert den Griffpunkt."""
    with Platz(ort):
        zyl(HELL, 0.07, 0.014, (0, 0, 0.007), 'Z', 28, 0.004)
        for a in range(6): bolzen((0.058 * math.cos(a * PI / 3), 0.058 * math.sin(a * PI / 3), 0.014), 0.005, 'Z')
        kugel('Metall', 0.046, (0, 0, 0.03), 18, (1, 1, 0.8))
        for k in range(5): zyl('Gummi', 0.05 - k * 0.006, 0.012, (0, 0, 0.03 + k * 0.011), 'Z', 22, 0.004)
        with Platz((0, 0, 0.06), -10, 0, 0), Marke(2):
            zyl('Metall', 0.012, 0.05, (0, 0, 0.02), 'Z', 12)
            # Griff: unten Handballenauflage, Mitte tailliert mit Fingermulden, oben Kopf nach vorn geneigt
            koerper(DKL, [(0.04, 0.0, 0.004, 0.03, 0.036), (0.052, 0.0, 0.006, 0.034, 0.042), (0.062, 0.0, 0.004, 0.026, 0.032), (0.085, 0.0, 0.0, 0.021, 0.026), (0.12, 0.0, -0.002, 0.02, 0.025), (0.15, 0.0, -0.004, 0.022, 0.027),
                          (0.17, 0.0, -0.008, 0.027, 0.03), (0.2, 0.0, -0.014, 0.031, 0.032), (0.222, 0.0, -0.018, 0.027, 0.028), (0.232, 0.0, -0.02, 0.016, 0.018)], 18, 2.6)
            for k in range(4): zyl('Gummi', 0.0225, 0.007, (0, -0.001 - k * 0.0006, 0.092 + k * 0.016), 'Z', 16, 0.002)
            block('Gummi', (0.05, 0.05, 0.012), (0.0, 0.012, 0.05), 0.005, 2)      # Handballenauflage
            with Platz((0, -0.016, 0.2), 12, 0, 0):
                zyl('Metall', 0.009, 0.012, (-0.012, -0.03, 0.008), 'Y', 12, 0.002); zyl('Gummi', 0.006, 0.008, (-0.012, -0.038, 0.008), 'Y', 8)      # Daumenstick
                zyl('Warnrot', 0.0065, 0.006, (0.014, -0.03, 0.012), 'Y', 12, 0.0015)
                block('Taste', (0.012, 0.006, 0.008), (0.012, -0.03, -0.008), 0.0015, 1); block('Taste', (0.012, 0.006, 0.008), (-0.012, -0.03, -0.014), 0.0015, 1)
                quader('Licht Warm', (0.018, 0.001, 0.0025), (0, -0.0305, -0.026), 0)
            profil('Warnrot', [(0, 0), (0.02, 0.004), (0.022, 0.03), (0.004, 0.034)], 0.012, (0, 0.022, 0.155), 0.002, 1, achse='X')      # Abzug
        g = welt((0, -0.004 - math.sin(math.radians(10)) * 0.12, 0.06 + 0.115))
    return g

def steuerung():
    with Platz(AUGE):
        # Sockel des Knüppels: schlanke Säule mit Kabelschutz, Schild
        ys = 0.5
        profil(DKL, [(-0.055, 0.0), (0.055, 0.0), (0.042, 0.46), (-0.042, 0.46)], 0.2, (0, ys, BODEN), 0.01, 2, achse='Y')
        block(HELL, (0.11, 0.17, 0.014), (0, ys, BODEN + 0.467), 0.005, 2)
        kabelbaum([(0.05, ys + 0.1, BODEN + 0.02), (0.05, ys + 0.1, BODEN + 0.25), (0.03, ys + 0.09, BODEN + 0.44)], 2, 0.005)
        aufkleber('warn', 0.04, (0, ys - 0.101, BODEN + 0.36)); aufkleber('n1', 0.035, (0, ys - 0.101, BODEN + 0.3))
        gr = knueppel_fein((0, ys, BODEN + 0.474))
        zo = -0.5
        # links: Schubeinheit auf Rohren am Fachwerk; dahinter ein schmales Trimmfeld
        gl, pl = schubeinheit((-0.5, 0.03, zo - 0.07))
        with Platz((-0.5, -0.36, zo)):
            for y in (-0.08, 0.08): rohr('Metall', [(-0.02, y, 0.0), (-0.13, y, 0.0)], 0.011, 10)
            block(DKL, (0.15, 0.24, 0.03), (0.01, 0, 0.004), 0.008, 2)
            with Platz((0.01, 0, 0.0195), -90, 0, 0): drehgeber((-0.035, 0, 0.05), 0.02, 'Licht Warm'); drehgeber((0.035, 0, 0.05), 0.02, 'Licht Kalt')
            for k in range(3): block('Taste', (0.03, 0.03, 0.008), (-0.03 + k * 0.035, -0.06, 0.022), 0.003, 1)
            aufkleber('skala', 0.12, (0.01, 0.005, 0.0195), rx=-90)
        # Fahrwerkshebel links vorn: Hebel mit Radgriff in einer blanken Blende
        with Platz((-0.5, 0.44, zo)):
            rohr('Metall', [(-0.02, 0, 0.0), (-0.13, 0, 0.0)], 0.011, 10)
            block(ALU, (0.1, 0.12, 0.02), (0.01, 0, 0.004), 0.006, 2); block('Fuge', (0.014, 0.08, 0.003), (0.01, 0, 0.0145), 0.002, 1)
            balken('Metall', (0.01, 0.02, 0.012), (0.01, 0.035, 0.1), 0.012, 0.012, 0.003, 1); zyl('Warngelb', 0.02, 0.022, (0.01, 0.036, 0.112), 'X', 16, 0.005)
            for k in range(3): melder(-0.02 + k * 0.03, 0, 'Licht Gruen', 0.018, 0.01) if False else quader('Licht Gruen', (0.016, 0.01, 0.002), (-0.02 + k * 0.03, -0.045, 0.0145), 0)
        # rechts: Geräteträger auf Rohren: Eingabeblock, Schalterreihe unter Klappen, Funkgerät
        with Platz((0.5, 0.05, zo)):
            for y in (-0.3, -0.05, 0.25): rohr('Metall', [(0.02, y, 0.0), (0.13, y, 0.0)], 0.011, 10); bolzen((0.02, y, 0.012), 0.006, 'Z')
            block(DKL, (0.17, 0.78, 0.022), (-0.005, -0.02, 0.0), 0.007, 2)
            # Eingabeblock: abgesetztes Gehäuse mit Ziffern und Anzeigezeile, zum Piloten geneigt
            with Platz((-0.005, 0.2, 0.011), -90 + 22, 0, 0):
                block(HELL, (0.15, 0.03, 0.2), (0, 0.006, 0.02), 0.01, 3)
                quader('Schirmglas', (0.11, 0.004, 0.03), (0, -0.011, 0.09), 0); quader('Licht Kalt', (0.09, 0.001, 0.012), (0, -0.0135, 0.09), 0)
                for i in range(4):
                    for j in range(4): block('Taste', (0.024, 0.008, 0.022), (-0.042 + i * 0.028, -0.012, 0.05 - j * 0.028), 0.003, 1)
                for sx in (-1, 1): bolzen((sx * 0.066, -0.009, 0.108), 0.0035); bolzen((sx * 0.066, -0.009, -0.068), 0.0035)
            # Schalterreihe: vier Kippschalter unter roten Klappen, Schild
            for k in range(4):
                x, y = -0.05 + k * 0.032, -0.06
                block(DKL, (0.026, 0.04, 0.008), (x - 0.005, y, 0.015), 0.002, 1); zyl('Metall blank', 0.0038, 0.022, (x - 0.005, y - 0.004, 0.03), 'Z', 8)
                block('Warnrot', (0.026, 0.036, 0.004), (x - 0.005, y + 0.006, 0.04), 0.0015, 1, -32)
            aufkleber('f_reihe', 0.1, (-0.005, -0.115, 0.0115), rx=-90)
            # Funkgerät: drei Drehgeber, Leuchtzeile
            with Platz((-0.005, -0.26, 0.011), -90, 0, 0):
                for k in range(3): drehgeber((-0.05 + k * 0.05, 0, 0.0), 0.017, 'Licht Kalt' if k != 1 else 'Licht Warm')
                quader('Licht Kalt', (0.12, 0.002, 0.018), (0, -0.001, 0.045), 0)
            aufkleber('pfeil_gelb', 0.03, (-0.06, -0.37, 0.0115), rx=-90); aufkleber('n2', 0.03, (0.04, -0.37, 0.0115), rx=-90)
    return gl, gr, pl

def baue():
    sc = neu_szene(); stil_materialien(akzent=(0.07, 0.009, 0.008), kalt=(0.5, 0.78, 1.0), warm=(1.0, 0.55, 0.2))
    # matt statt glänzend: Pulverlack rau, Formteile seidenmatt bis matt; Polster aus feinem Gewebe (im Spiel Muster „Stoff fein“)
    umfaerben('Akzent', metal=0.0, rough=0.66); umfaerben('Formteil', rough=0.58); umfaerben('Formteil hell', (0.02, 0.021, 0.023), rough=0.52); umfaerben('Verkleidung', rough=0.75)
    mat('Stoff fein', (0.022, 0.023, 0.026), 0.0, 0.95); mat('Stoff fein rot', (0.045, 0.006, 0.006), 0.0, 0.95); mat('Formteil matt', (0.03, 0.031, 0.034), 0.05, 0.62)
    mat('Fuge', (0.01, 0.01, 0.012), 0.2, 0.8); mat('Formteil alu', (0.05, 0.052, 0.056), 0.45, 0.36)      # grau lackiertes Aluminium. Dunkel gewählt: der Shader verstärkt das gebackene Licht (für fast schwarze Flächen ausgelegt), mittleres Grau brennt aus; blankes Metall spiegelte die Umgebung weiß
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
    huelle(netze); tragwerk(); schleudersitz(); instrumente(); gl, gr, pl = steuerung()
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
    AN = {'ecke': (-22, -22, 24), 'vorn': (0, -12), 'spiel': (0, 0), 'spiel_l': (-35, -8), 'spiel_r': (35, -8), 'links': (-55, -30), 'rechts': (55, -30), 'unten': (0, -48), 'hinten': (160, -12), 'oben': (0, 30), 'weit': (0, -25, 100)}
    for a in arg:
        if a.startswith('bild:'):
            k = a[5:]; cam = kamera(k, AUGE, *AN[k][:2]); bild(os.path.join(B, 'cp-wuerger-%s.jpg' % k), cam, 1280, 720, 64, welt=1.2, sonne=((0.3, 0.2, 0.9), 3.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'CockpitWuerger.blend'))
    print('FERTIG', sum(len(o.data.polygons) for o in cp.objects), 'Flächen')
