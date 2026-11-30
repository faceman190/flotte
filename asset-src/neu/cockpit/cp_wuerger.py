# Würger: Cockpit für die Ich-Sicht im Flug (Stil 2, eigene Form).  blender -b --python cp_wuerger.py -- [bild:vorn bild:links …]
# Wunsch des Nutzers (30.11.2026): Cockpits sollen nicht in jedem Schiff gleich aussehen. Der Würger ist ein einsitziger schwerer Jäger:
#   - enge Wanne unter der Blasenkanzel, der Pilot sitzt tief und leicht zurückgelehnt in einem Schleudersitz
#   - Mittelknüppel zwischen den Knien, Schubhebel links (statt zwei Seitenknüppeln wie in Dohle, Möwe, Harpyie)
#   - schmales Instrumentenbrett mit drei Anzeigen in Rahmen mit Tastenreihen rundum, Eingabefeld, Warnleuchten, HUD-Glas auf dem Blendschutz
#   - Seitenkonsolen mit Kippschaltern unter Schutzklappen; Licht: Bernstein und Rot statt Blau (Palette im Spiel: cockpit.ts farbe)
# Rahmen und Glas kommen aus dem Rumpfmodell (passen zur Außenansicht), alles andere ist neu.
import bpy, sys, os, json
B = os.path.dirname(os.path.abspath(__file__))
for f in ('cp_lib.py', 'cp_teile.py'): exec(open(os.path.join(B, f), encoding='utf-8').read())
NAME, LAENGE = 'Wuerger', 24.8
AUGE = Vector((0.0, 6.33, 1.17))      # Bau-Koordinaten; Spiel: (0, 1.17, −6.33)
BODEN = -1.31                         # Boden der Wanne unter dem Auge (Spiel y −0.14)
# Unterkante der Verglasung (rechte Seite, von hinten nach vorn), relativ zum Auge; gemessen mit cp_glas.py
RING = [(0.75, -1.45, -0.27), (0.77, -0.45, -0.31), (0.77, 0.95, -0.40), (0.68, 2.35, -0.55), (0.45, 3.55, -0.70), (0.0, 4.35, -0.78)]
WB = 0.64                             # halbe lichte Breite der Wanne
def sill(y):
    """Höhe der Brüstung (relativ zum Auge) an der Stelle y"""
    for a, b in zip(RING, RING[1:]):
        if a[1] <= y <= b[1]: t = (y - a[1]) / (b[1] - a[1]); return a[2] + (b[2] - a[2]) * t
    return RING[0][2] if y < RING[0][1] else RING[-1][2]

def huelle(netze):
    with Platz((0, 0, 0)):
        # Streben: ohne die Mittelstrebe im Blickfeld nach vorn (stünde vor dem Fadenkreuz) und ohne die Streben der Spitze vor dem
        # Frontbogen (sie liefen im Bild wie ein Spinnennetz zusammen); über Kopf, an den Seiten und die Brüstung bleiben
        def frei(c):
            y = c.y - AUGE.y
            if abs(c.x) < 0.1 and y > 0.3 and c.z < AUGE.z + 0.25: return False
            if y > 2.0 and c.z > AUGE.z + sill(y) + 0.06: return False
            return True
        rumpf_teile(netze, 'Schwarzmetall', ((-0.95, AUGE.y - 1.6, AUGE.z - 0.85), (0.95, AUGE.y + 4.5, AUGE.z + 0.6)), 'Rahmen', innen=frei)
        # Glas ohne die alte HUD-Scheibe (kleine Fläche bei y 8,4)
        def glas(c): return not (abs(c.x) < 0.2 and 8.25 < c.y < 8.55)
        rumpf_teile(netze, 'Schauglas', ((-0.95, AUGE.y - 1.6, AUGE.z - 0.85), (0.95, AUGE.y + 4.5, AUGE.z + 0.6)), 'Glas', innen=glas)
        # Außenhaut rund um die Kabine (schließt Lücken, wirft den Sonnenschatten); nicht im Raum der Kabine selbst
        def aussen(c):
            if abs(c.x) < 0.8 and AUGE.y - 1.55 < c.y < AUGE.y + 4.4 and c.z > AUGE.z + BODEN - 0.05: return False
            return True
        rumpf_teile(netze, r'^(?!.*(Schauglas|Cockpit|Sitz|Gurt|Taste|Warnstreifen|Anzeige|LED|Licht|Gummi|Sensorglas)).*', ((-2.6, AUGE.y - 2.2, AUGE.z - 1.9), (2.6, AUGE.y + 5.0, AUGE.z + 0.7)), 'Rumpf innen', innen=aussen)

# ---------- Wanne: Boden, Seitenwände, Brüstung, Schott ----------
def wanne():
    with Platz(AUGE):
        yh, yv = -0.82, 0.95      # Schott hinter dem Sitz, Stirnwand des Fußraums
        # Boden: Trittroste vor dem Sitz, Formteil daneben; Grund darunter
        platten('Bodenrost', (-0.2, 0.25, BODEN), (0.2, 0.25, BODEN), (0.2, yv, BODEN), (-0.2, yv, BODEN), 1, 3, 0.016, 0.006, 0.004)
        for s in (-1, 1):
            a, b, c, d = (s * 0.2, yh, BODEN), (s * WB, yh, BODEN), (s * WB, yv, BODEN), (s * 0.2, yv, BODEN)
            if s > 0: platten('Formteil hell', a, b, c, d, 1, 5, 0.016, 0.006, 0.004)
            else: platten('Formteil hell', b, a, d, c, 1, 5, 0.016, 0.006, 0.004)
        quader('Rumpf innen', (1.6, 2.2, 0.02), (0, 0.1, BODEN - 0.024), 0)
        # Fußraum: Stirnwand schräg nach vorn oben unter das Instrumentenbrett
        platten('Verkleidung', (-0.42, yv, BODEN), (0.42, yv, BODEN), (0.42, yv + 0.1, BODEN + 0.42), (-0.42, yv + 0.1, BODEN + 0.42), 2, 2, 0.014, 0.005)
        pedale((0, 0.86, BODEN + 0.04), 0.14)
        for s in (-1, 1):
            # Seitenwand vom Boden bis an die Brüstung: unten Felder, Brüstungsholm oben
            xw = s * WB
            for i in range(5):
                ya, yb = yh + i * (yv + 0.2 - yh) / 5, yh + (i + 1) * (yv + 0.2 - yh) / 5
                za, zb = BODEN, min(sill(ya), sill(yb)) - 0.07
                A = [Vector((xw, ya, za)), Vector((xw, yb, za)), Vector((xw, yb, zb)), Vector((xw, ya, zb))]
                if s > 0: platten('Verkleidung', A[0], A[1], A[2], A[3], 1, 3, 0.014, 0.005, hub=0.004, abwechselnd='Formteil hell')
                else: platten('Verkleidung', A[1], A[0], A[3], A[2], 1, 3, 0.014, 0.005, hub=0.004, abwechselnd='Formteil hell')
            # Brüstungsholm an der Unterkante des Glases, mit Dichtung; Haltegriffe für das Einsteigen
            R = [Vector((s * (x - 0.03), y, z - 0.035)) for x, y, z in RING if y < 3.0]
            rohr('Rahmen', R, 0.032, 6)
            rohr('Gummi', [p + Vector((s * 0.015, 0, 0.03)) for p in R], 0.007, 6)
            griffleiste((s * 0.7, -0.35, sill(-0.35) - 0.09), (s * 0.7, 0.15, sill(0.15) - 0.1), n=(-s, 0, 0))
            lichtleiste('Licht Warm', (s * (WB - 0.02), yh + 0.1, BODEN + 0.02), (s * (WB - 0.02), yv, BODEN + 0.02), 0.006, 0.004)
        # Schott hinter dem Sitz: Geräteträger, Sauerstoff, Schilder
        platten('Verkleidung', (WB, yh, BODEN), (-WB, yh, BODEN), (-WB, yh, sill(yh) + 0.05), (WB, yh, sill(yh) + 0.05), 3, 3, 0.014, 0.005, hub=0.004, abwechselnd='Formteil hell')
        for s in (-1, 1):
            with Platz((s * 0.42, yh + 0.07, BODEN + 0.55)):
                quader('Formteil', (0.2, 0.12, 0.42), (0, 0, 0), 0.012)
                for k in range(4): quader('Metall', (0.16, 0.005, 0.01), (0, -0.062, -0.14 + k * 0.08), 0.001)
                quader('Licht Gruen' if s > 0 else 'Licht Warm', (0.02, 0.002, 0.008), (0.06, -0.063, 0.18), 0)
                kabel('Kabel', [(-s * 0.08, -0.06, 0.2), (-s * 0.1, -0.1, 0.26), (-s * 0.15, -0.1, 0.4)], 0.006)
        zyl('Warnrot', 0.045, 0.34, (0.2, yh + 0.06, BODEN + 0.25), 'Z', 16, 0.01); zyl('Metall', 0.018, 0.05, (0.2, yh + 0.06, BODEN + 0.44), 'Z', 10, 0.004)
        with Platz((-0.15, yh + 0.01, BODEN + 0.92), 0, 0, 180): schild('SAUERSTOFF · NOTVERSORGUNG', (0, 0, 0), 0.012); warndreieck((0, 0, -0.05), 0.035)
        # Kanzelbügel hinter dem Kopf: Formteil mit zwei Rückspiegeln
        with Platz((0, -1.4, 0.2)):
            for s in (-1, 1):
                with Platz((s * 0.36, 0.0, 0.08), 0, 0, s * 15):
                    quader('Formteil', (0.16, 0.02, 0.06), (0, 0, 0), 0.008); quader('Schirmglas', (0.14, 0.004, 0.045), (0, 0.012, 0), 0.002)

# ---------- Schleudersitz ----------
def schleudersitz():
    with Platz(AUGE):
        with Platz((0, 0.04, -0.72)):      # Mitte der Sitzfläche oben
            # Sitzwanne mit Kissen (Fallschirm-Notpaket darunter), Vorderkante mit Zuggriff
            prisma('Formteil', [(-0.27, -0.12), (0.27, -0.12), (0.29, -0.02), (0.29, 0.03), (-0.29, 0.03), (-0.29, -0.02)], 0.46, (0, 0.03, 0), fase=0.012, achse='Y')
            quader('Stoff', (0.42, 0.42, 0.06), (0, 0.04, 0.035), 0.016, 2)
            quader('Formteil hell', (0.46, 0.44, 0.1), (0, 0.03, -0.18), 0.01)      # Notpaket
            rohr('Warngelb', [(-0.07, 0.29, -0.05), (-0.07, 0.33, -0.08), (0.07, 0.33, -0.08), (0.07, 0.29, -0.05)], 0.011, 8, rund=0.02)      # Zuggriff
            for k in range(4): quader('Schrift dunkel', (0.012, 0.004, 0.022), (-0.045 + k * 0.03, 0.335, -0.08), 0)
            # Lehne: 18° zurückgelehnt, mit Seitenschienen, Gurten und dem hohen Kopfkasten des Rettungssitzes
            with Platz((0, -0.21, 0.02), 18, 0, 0):
                prisma('Formteil', [(-0.24, 0.0), (0.24, 0.0), (0.26, 0.25), (0.24, 0.62), (-0.24, 0.62), (-0.26, 0.25)], 0.07, (0, -0.04, 0), fase=0.012, achse='Y')
                for k in range(4): quader('Stoff', (0.34, 0.045, 0.13), (0, 0.004, 0.09 + k * 0.14), 0.014, 2)
                for s in (-1, 1):
                    quader('Stoff', (0.065, 0.08, 0.5), (s * 0.215, 0.012, 0.31), 0.02, 2)
                    stab('Metall', (s * 0.29, -0.06, -0.08), (s * 0.29, -0.06, 0.95), 0.04, 0.06, 0.006)      # Schiene
                    for k in range(6): zyl('Metall blank', 0.005, 0.01, (s * 0.316, -0.06, 0.02 + k * 0.16), 'X', 8)
                    stab('Gummi', (s * 0.1, 0.035, 0.6), (s * 0.08, 0.04, 0.14), 0.045, 0.004, 0.001)      # Schultergurt
                    zyl('Metall', 0.012, 0.03, (s * 0.1, 0.03, 0.62), 'X', 10, 0.002)
                quader('Metall', (0.06, 0.014, 0.04), (0, 0.045, 0.13), 0.004); zyl('Warnrot', 0.014, 0.008, (0, 0.036, 0.13), 'Y', 12, 0.002)
                # Kopfkasten: breiter Block über der Lehne, Polster vorn, Zuggriff oben (zweiter Auslöser), Warnschild
                quader('Formteil hell', (0.44, 0.2, 0.36), (0, -0.07, 0.83), 0.02)
                quader('Stoff', (0.24, 0.05, 0.18), (0, 0.045, 0.76), 0.018, 2)
                rohr('Warngelb', [(-0.12, 0.02, 1.0), (-0.12, 0.07, 1.04), (0.12, 0.07, 1.04), (0.12, 0.02, 1.0)], 0.01, 8, rund=0.02)
                quader('Warngelb', (0.16, 0.003, 0.035), (0, 0.032, 0.95), 0.0008); schrift('RETTUNG · ZIEHEN', 0.011, (0, 0.034, 0.95), 'Schrift dunkel', rx=90)
                for s in (-1, 1): warndreieck((s * 0.17, 0.032, 0.95), 0.03, rx=90)
            # Sockel und Schienen am Boden
            quader('Metall', (0.2, 0.22, 0.3), (0, -0.05, -0.38), 0.012)
            for s in (-1, 1): quader('Metall', (0.03, 0.6, 0.025), (s * 0.18, -0.02, BODEN + 0.72 + 0.012 - 0.0), 0.004)

# ---------- Anzeige mit Tastenrahmen (Jäger-Art: Tasten rundum, keine Haube) ----------
def mfd(art, b, h, ort, rx=-18.0, rz=0.0):
    with Platz(ort, rx, 0, rz):
        r = 0.032; gb, gh = b + 2 * r, h + 2 * r
        keil('Formteil', (gb, gh), (gb + 0.02, gh + 0.02), 0.06, (0, 0.036, 0), fase=0.006)
        quader('Formteil hell', (gb, 0.012, gh), (0, 0.0, 0), 0.006)
        quader('Schirmglas', (b + 0.006, 0.004, h + 0.006), (0, -0.0035, 0), 0)
        flaeche('Schirm ' + art, [(-b / 2, -0.0062, -h / 2), (b / 2, -0.0062, -h / 2), (b / 2, -0.0062, h / 2), (-b / 2, -0.0062, h / 2)], uv=True)
        # Tasten: fünf oben und unten, vier links und rechts
        for k in range(5):
            x = -b / 2 + b * (k + 0.5) / 5
            for z in (h / 2 + r / 2, -h / 2 - r / 2): quader('Taste', (0.022, 0.008, 0.014), (x, -0.008, z), 0.002)
        for k in range(4):
            z = -h / 2 + h * (k + 0.5) / 4
            for x in (b / 2 + r / 2, -b / 2 - r / 2): quader('Taste', (0.014, 0.008, 0.022), (x, -0.008, z), 0.002)
        for sx in (-1, 1):      # Drehregler unten in den Ecken (Helligkeit, Kontrast)
            zyl('Metall', 0.009, 0.012, (sx * (gb / 2 - 0.012), -0.011, -gh / 2 + 0.012), 'Y', 12, 0.002)
        quader('Licht Warm', (0.008, 0.001, 0.003), (gb / 2 - 0.012, -0.0068, gh / 2 - 0.009), 0)

def warnleuchte(ort, m, b=0.05, h=0.03, text=''):
    quader('Formteil', (b + 0.012, 0.014, h + 0.012), (ort[0], ort[1] + 0.007, ort[2]), 0.003)
    quader(m, (b, 0.004, h), (ort[0], ort[1] - 0.002, ort[2]), 0.002)
    if text: schrift(text, 0.008, (ort[0], ort[1] - 0.0045, ort[2]), 'Schrift dunkel')

def rundinstrument(ort, r=0.035):
    zyl('Formteil hell', r + 0.008, 0.03, (ort[0], ort[1] + 0.012, ort[2]), 'Y', 24, 0.004)
    zyl('Schirmglas', r, 0.004, (ort[0], ort[1] - 0.003, ort[2]), 'Y', 24)
    for k in range(12):
        a = k * PI / 6; quader('Schrift', (0.0018, 0.001, 0.007 if k % 3 else 0.011), (ort[0] + math.sin(a) * r * 0.8, ort[1] - 0.006, ort[2] + math.cos(a) * r * 0.8), 0, ry=-math.degrees(a))
    stab('Warngelb', (ort[0], ort[1] - 0.007, ort[2]), (ort[0] + r * 0.55, ort[1] - 0.007, ort[2] + r * 0.4), 0.003, 0.0015, 0)

# ---------- Instrumentenbrett, Blendschutz, HUD ----------
def pult():
    with Platz(AUGE):
        # Körper des Bretts: Vorderfläche um 14° zurückgeneigt, unten Aussparung für die Knie, oben der Blendschutz.
        # Höhen nach dem Blick des Spiels (Kamera geradeaus, 76° senkrecht): Blendschutz bei −15°, die Anzeigen darunter bis −34°.
        yf, zt, zu = 0.64, -0.17, -0.66
        prisma('Formteil', [(-0.5, zu), (0.5, zu), (0.52, zu + 0.16), (0.5, zt - 0.02), (0.44, zt + 0.02), (-0.44, zt + 0.02), (-0.5, zt - 0.02), (-0.52, zu + 0.16)], 0.34, (0, yf + 0.19, 0), fase=0.012, achse='Y')
        with Platz((0, yf, (zt + zu) / 2), -14, 0, 0):
            quader('Formteil hell', (0.98, 0.012, zt - zu - 0.04), (0, 0, 0), 0.008)
        # Blendschutz: vorgezogene Kante über den Anzeigen, flach nach vorn bis unter das Glas
        prisma('Formteil', [(-0.5, 0.0), (0.5, 0.0), (0.47, 0.035), (-0.47, 0.035)], 0.26, (0, yf + 0.04, zt + 0.005), fase=0.01, achse='Y')
        rohr('Gummi', [(-0.47, yf - 0.085, zt + 0.03), (0.47, yf - 0.085, zt + 0.03)], 0.012, 8)
        # drei Anzeigen direkt unter dem Blendschutz: links Waffen, Mitte Lage (breiter), rechts Systeme
        mfd('Waffen', 0.21, 0.15, (-0.29, yf - 0.03, -0.305), -14, 7)
        mfd('Lage', 0.25, 0.15, (0.0, yf - 0.04, -0.31), -14, 0)
        mfd('Systeme', 0.21, 0.15, (0.29, yf - 0.03, -0.305), -14, -7)
        # Eingabefeld unter der mittleren Anzeige (beim Blick nach unten): Textzeile, Ziffernblock, Wahlschalter
        with Platz((0, yf - 0.02, -0.5), -20, 0, 0):
            quader('Formteil', (0.34, 0.04, 0.11), (0, 0.02, 0), 0.008)
            quader('Schirmglas', (0.2, 0.004, 0.032), (0, -0.002, 0.03), 0)
            flaeche('Schirm Funk', [(-0.095, -0.0045, 0.016), (0.095, -0.0045, 0.016), (0.095, -0.0045, 0.044), (-0.095, -0.0045, 0.044)], uv=True)
            tastenfeld(6, 2, 0.2, 0.045, (0, -0.002, -0.022), 0.25)
            for sx in (-1, 1): zyl('Metall', 0.014, 0.016, (sx * 0.14, -0.006, 0.0), 'Y', 14, 0.003); quader('Schrift', (0.002, 0.001, 0.008), (sx * 0.14, -0.0145, 0.008), 0)
        # Warnleuchten außen neben den Anzeigen (Hauptwarnung rot, Achtung), darunter Ersatzinstrumente
        warnleuchte((-0.465, yf - 0.03, -0.235), 'Licht Rot', 0.055, 0.032, 'FEUER')
        warnleuchte((-0.465, yf - 0.03, -0.28), 'Licht Warm', 0.055, 0.028, 'ACHTUNG')
        warnleuchte((0.465, yf - 0.03, -0.235), 'Licht Warm', 0.055, 0.032, 'SCHILD')
        warnleuchte((0.465, yf - 0.03, -0.28), 'Formteil hell', 0.055, 0.028, 'FAHRWERK')
        for x in (-0.465, 0.465): rundinstrument((x, yf - 0.01, -0.37), 0.03)
        # Kniefelder unter den äußeren Anzeigen: Schalterreihen, Schild
        for s in (-1, 1):
            with Platz((s * 0.29, yf + 0.01, -0.52), -14, 0, 0):
                tastenfeld(4, 1, 0.16, 0.022, (0, -0.004, 0), 0.3)
                schild(('WAFFEN · SICHERUNG', 'BORDNETZ')[s > 0], (0, -0.004, 0.025), 0.008)
        # HUD: flacher Projektor im Blendschutz, darüber das schräge Glas in einem schmalen Rahmen (oben zum Piloten geneigt),
        # Sichtbild additiv (im Spiel „Schirm Holo“)
        quader('Formteil', (0.22, 0.13, 0.04), (0, yf + 0.02, zt + 0.055), 0.01)
        quader('Schirmglas', (0.17, 0.08, 0.003), (0, yf + 0.025, zt + 0.0765), 0.001)
        with Platz((0, yf + 0.06, zt + 0.078), 34, 0, 0):
            for sx in (-1, 1): stab('Metall', (sx * 0.14, 0, 0.0), (sx * 0.14, 0, 0.19), 0.012, 0.014, 0.003)
            stab('Metall', (-0.14, 0, 0.19), (0.14, 0, 0.19), 0.012, 0.014, 0.003)
            flaeche('Glas', [(-0.134, 0.0, 0.008), (0.134, 0.0, 0.008), (0.134, 0.0, 0.185), (-0.134, 0.0, 0.185)])
            flaeche('Schirm Holo', [(-0.126, -0.002, 0.055), (0.126, -0.002, 0.055), (0.126, -0.002, 0.139), (-0.126, -0.002, 0.139)], uv=True)
        # Deck unter der Scheibe: vom Blendschutz nach vorn bis an die Unterkante des Glases
        bm = bmesh.new()
        vorn = [Vector((max(0.0, x - 0.02), y, z - 0.03)) for x, y, z in RING if y > 0.9]      # hinten → vorn, letzter Punkt = Spitze
        pts = [Vector((-p.x, p.y, p.z)) for p in vorn[:-1]] + [vorn[-1]] + list(reversed(vorn[:-1]))      # links hinten → Spitze → rechts hinten
        hinten = [Vector((x, yf + 0.17, zt - 0.01 - abs(x) * 0.08)) for x in (-0.75, -0.5, -0.25, 0.0, 0.25, 0.5, 0.75)]
        vr = [pts[int(round(i * (len(pts) - 1) / 6))] for i in range(7)]
        va = [bm.verts.new(p) for p in hinten]; vb = [bm.verts.new(p) for p in vr]
        for i in range(6): bm.faces.new((va[i], va[i + 1], vb[i + 1], vb[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if sum(f.normal.z for f in bm.faces) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        _ab(bm, 'Verkleidung')
        # auf dem Deck: Mittelrippe mit Sensorkopf, zwei Lüftungsfelder, Kennung
        prisma('Formteil', [(-0.06, 0.0), (0.06, 0.0), (0.04, 0.035), (-0.04, 0.035)], 1.3, (0, yf + 0.85, zt - 0.15), fase=0.008, achse='Y', rx=-8)
        kugel('Schirmglas', 0.035, (0, yf + 1.5, zt - 0.22), 14, (1, 1.4, 0.6))
        for s in (-1, 1):
            for k in range(5): quader('Metall', (0.14, 0.012, 0.003), (s * 0.32, yf + 0.36 + k * 0.04, zt - 0.04 - k * 0.006), 0.001)
            stab('Akzent', (s * 0.15, yf + 0.2, zt - 0.015), (s * 0.15, yf + 1.3, zt - 0.17), 0.008, 0.004, 0.001)
        schild('WR 07 · WÜRGER', (0, yf + 0.2, zt - 0.006), 0.013, rx=0)

# ---------- Steuerung: Mittelknüppel, Schubhebel, Seitenkonsolen ----------
def gashebel(ort):
    """Schubhebel mit großem Griff in einer Längskulisse (Jäger-Art). Gibt Griffpunkt und Drehpunkt zurück."""
    with Platz(ort):
        quader('Formteil hell', (0.11, 0.28, 0.016), (0, 0, 0.008), 0.004)
        quader('Schirmglas', (0.016, 0.22, 0.004), (0, 0, 0.017), 0.001)
        for k in range(9): quader('Schrift', (0.012, 0.0015, 0.0008), (0.03, -0.09 + k * 0.0225, 0.0166), 0)
        quader('Warngelb', (0.03, 0.006, 0.002), (0.03, 0.105, 0.017), 0)      # Nachbrenner-Raste
        with Platz((0, 0.0, 0.016), -10, 0, 0):
            p = welt((0, 0, 0))
            with Marke(1):
                quader('Metall', (0.016, 0.022, 0.09), (0, 0, 0.045), 0.003)
                with Platz((0.008, 0.0, 0.112), 0, -14, 0):
                    prisma('Gummi', [(-0.05, -0.03), (0.035, -0.03), (0.05, 0.0), (0.04, 0.035), (-0.035, 0.042), (-0.055, 0.012)], 0.085, (0, 0, 0), fase=0.01, achse='Y')
                    zyl('Warnrot', 0.007, 0.006, (0.02, -0.045, 0.024), 'Y', 10, 0.0015)
                    quader('Taste', (0.016, 0.008, 0.01), (-0.016, -0.045, 0.024), 0.002)
                    zyl('Metall', 0.01, 0.012, (-0.002, -0.044, -0.004), 'Y', 10, 0.002); zyl('Gummi', 0.006, 0.008, (-0.002, -0.052, -0.004), 'Y', 8)
                    quader('Licht Warm', (0.03, 0.0012, 0.003), (0, -0.0435, 0.036), 0)
                    quader('Taste', (0.008, 0.02, 0.03), (0.052, 0.0, 0.004), 0.002)      # Daumenschalter außen
            g = welt((0.008, 0.0, 0.112))
    return g, p

def steuerung():
    with Platz(AUGE):
        # Mittelknüppel auf einem schmalen Sockel zwischen den Unterschenkeln
        ys = 0.5
        prisma('Formteil', [(-0.05, 0.0), (0.05, 0.0), (0.04, 0.46), (-0.04, 0.46)], 0.2, (0, ys, BODEN), fase=0.008, achse='Y')
        quader('Formteil hell', (0.1, 0.16, 0.012), (0, ys, BODEN + 0.466), 0.004)
        schild('KNÜPPEL · TRIMM', (0, ys - 0.101, BODEN + 0.3), 0.007)
        gr = knueppel((0, ys, BODEN + 0.472), 1, 10.0, 2)
        # Seitenkonsolen auf Armhöhe, vom Sitz bis unter das Brett
        for s in (-1, 1):
            xa, xi, zo = s * WB, s * 0.42, -0.5
            prisma('Formteil', [(-0.11, BODEN), (0.11, BODEN), (0.11, zo), (-0.11, zo)], 1.05, (s * 0.53, 0.02, 0), fase=0.012, achse='Y')
            quader('Formteil hell', (0.22, 1.02, 0.012), (s * 0.53, 0.02, zo + 0.006), 0.004)
            with Platz((s * 0.53, 0.0, zo + 0.012)):
                if s > 0:
                    # rechts: drei Reihen Kippschalter unter Schutzklappen, Funkanzeige, Sauerstoffregler
                    for row in range(3):
                        for k in range(4):
                            x, y = -0.06 + k * 0.04, 0.26 + row * 0.07
                            quader('Formteil', (0.03, 0.04, 0.008), (x, y, 0.004), 0.002)
                            zyl('Metall blank', 0.004, 0.022, (x, y - 0.004, 0.018), 'Z', 8)
                            if row == 0: quader('Warnrot', (0.03, 0.036, 0.004), (x, y + 0.004, 0.03), 0.002, rx=-35)      # Schutzklappe
                    for k in range(3): quader('Schrift', (0.04, 0.012, 0.0008), (-0.06 + k * 0.06, 0.48, 0.001), 0)
                    zyl('Formteil hell', 0.04, 0.03, (0.0, -0.18, 0.015), 'Z', 20, 0.004); zyl('Metall', 0.012, 0.02, (0.0, -0.18, 0.035), 'Z', 12, 0.003)
                    quader('Licht Gruen', (0.015, 0.012, 0.002), (0.05, -0.18, 0.002), 0)
                    tastenfeld(3, 1, 0.12, 0.02, (0.0, -0.36, 0.006), 0.4)
                    # Funkteil: Drehwahlschalter mit Skalenring, Lautstärke, Kanalanzeige als Leuchtfeld
                    quader('Formteil', (0.17, 0.2, 0.012), (0.0, 0.05, 0.006), 0.004)
                    for k, x in enumerate((-0.05, 0.0, 0.05)):
                        zyl('Formteil hell', 0.019, 0.012, (x, 0.0, 0.018), 'Z', 18, 0.003); zyl('Metall', 0.011, 0.02, (x, 0.0, 0.03), 'Z', 12, 0.003)
                        quader('Schrift', (0.002, 0.008, 0.001), (x, 0.012, 0.0405), 0)
                    quader('Licht Kalt', (0.12, 0.028, 0.002), (0.0, 0.1, 0.0125), 0)
                    schild('FUNK · IFF', (0.0, 0.135, 0.0125), 0.008, rx=-90)
                else:
                    # links: Schubhebel, Triebwerksschalter, Fahrwerkshebel (Rad am Griff)
                    pass
            if s < 0:
                gl, pl = gashebel((s * 0.53, 0.05, zo + 0.012))
                with Platz((s * 0.53, 0.0, zo + 0.012)):
                    for k in range(3):
                        quader('Formteil', (0.03, 0.04, 0.008), (0.04 - k * 0.04, 0.32, 0.004), 0.002); zyl('Metall blank', 0.004, 0.022, (0.04 - k * 0.04, 0.316, 0.018), 'Z', 8)
                    schild('TRIEBWERK', (0.0, 0.37, 0.001), 0.008, rx=-90)
                    stab('Metall', (0.06, 0.45, 0.0), (0.06, 0.47, 0.11), 0.012, 0.012, 0.003); zyl('Warngelb', 0.018, 0.02, (0.06, 0.47, 0.12), 'X', 14, 0.004)      # Fahrwerk
                    tastenfeld(3, 1, 0.12, 0.02, (0.0, -0.3, 0.006), 0.4)
            # Wand über der Konsole bis an die Brüstung
            for i in range(3):
                ya, yb = -0.5 + i * 0.36, -0.5 + (i + 1) * 0.36
                A = [Vector((s * (WB - 0.005), ya, zo + 0.02)), Vector((s * (WB - 0.005), yb, zo + 0.02)), Vector((s * (WB - 0.005), yb, min(sill(ya), sill(yb)) - 0.06)), Vector((s * (WB - 0.005), ya, min(sill(ya), sill(yb)) - 0.06))]
                if s > 0: platten('Formteil hell', A[0], A[1], A[2], A[3], 1, 1, 0.012, 0.004)
                else: platten('Formteil hell', A[1], A[0], A[3], A[2], 1, 1, 0.012, 0.004)
            lueftung((s * (WB - 0.02), 0.25, -0.42), 0.035, 0, -s * 90)
            kabel('Gummi', [(s * (WB - 0.03), -0.7, -0.45), (s * (WB - 0.03), -0.2, -0.44), (s * (WB - 0.03), 0.4, -0.46)], 0.007)
    return gl, gr, pl

def baue():
    sc = neu_szene(); stil_materialien(akzent=(0.42, 0.03, 0.02), kalt=(1.0, 0.62, 0.25), warm=(1.0, 0.45, 0.12))
    for n in ('Lage', 'Systeme', 'Waffen', 'Funk'): mat('Schirm ' + n, (0.0, 0.0, 0.0), 0.0, 0.2, (1.0, 0.6, 0.2), 2.2)
    mat('Schirm Holo', (0, 0, 0), 0.0, 0.1, alpha=0.0)
    coll, netze = rumpf_laden(os.path.join(B, '..', '..', 'glb', 'ship', NAME + '.glb'), LAENGE)
    cp = bpy.data.collections.new('Cockpit'); sc.collection.children.link(cp)
    huelle(netze); wanne(); schleudersitz(); pult(); gl, gr, pl = steuerung()
    SAM.fertig(cp, 'cp')
    g = lambda v: [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
    json.dump({'schiff': NAME, 'laenge': LAENGE, 'auge': g(AUGE), 'griff_l': g(gl), 'griff_r': g(gr), 'fuss_l': g(pl)}, open(os.path.join(B, 'cp-wuerger.json'), 'w'), indent=1)
    return coll, cp

if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    coll, cp = baue()
    for o in list(coll.objects):      # altes Innenleben des Rumpfs für die Bilder ausblenden
        me = o.data; n = me.materials[0].name if me.materials else ''
        if n.startswith(('Cockpit', 'Sitzbezug', 'Gurt', 'Taste', 'Warnstreifen', 'Anzeige', 'LED', 'Licht', 'Gummi', 'Schauglas')): o.hide_render = True
    AN = {'ecke': (-22, -22, 24), 'vorn': (0, -12), 'spiel': (0, 0), 'spiel_l': (-35, -8), 'spiel_r': (35, -8), 'links': (-55, -30), 'rechts': (55, -30), 'unten': (0, -48), 'hinten': (160, -12), 'oben': (0, 30), 'weit': (0, -25, 100)}
    for a in arg:
        if a.startswith('bild:'):
            k = a[5:]; cam = kamera(k, AUGE, *AN[k]); bild(os.path.join(B, 'cp-wuerger-%s.jpg' % k), cam, 1280, 720, 48, welt=5.0, sonne=((0.5, 0.35, 0.6), 4.0))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(B, 'CockpitWuerger.blend'))
    print('FERTIG', sum(len(o.data.polygons) for o in cp.objects), 'Flächen')
