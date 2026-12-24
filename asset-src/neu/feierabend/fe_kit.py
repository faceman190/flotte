# Salon-Baukasten der „Feierabend“ (24.12.2026, docs/kasino.md): Innenräume eines alten Passagierschiffs, auf dem sich die Schichtarbeiter treffen.
# Läuft nach ../huette/hk_kit.py und ../eiswerk/ew_kit.py im selben Namensraum (fe_lauf.py): dasselbe 6-m-Raster, dieselben Wandmaße und
# Anschlüsse ans Spiel, aber eigene Hüllen.
#   Look    Speisesaal eines Liniendampfers, dreißig Jahre später: dunkles Nussholz bis Brusthöhe, darüber weinroter Stoff, Messing, vergilbte
#           Kassettendecke, runde Milchglaslampen, Teppich mit Rauten. Alles gebraucht: Laufspuren, blanke Stellen, Flecken. Kein Neon.
#   Bezug   Wandfläche bei x = −W, Blick nach +x, y entlang der Wand, Füllungen 2,7 m breit bei y = ±1,55 (wie in der Hütte)
import bpy, math, random
from mathutils import Vector, Matrix

LAMPE = (1.0, 0.72, 0.44)
WARM = LAMPE; SODIUM = LAMPE; ICE = LAMPE
M.update(
    nuss=mk('Nussholz', (0.050, 0.024, 0.013), 0.0, 0.36, var=0.3, rvar=0.12, scale=5.0, bump=0.12, bscale=60.0),
    nuss2=mk('Nussholz hell', (0.085, 0.043, 0.022), 0.0, 0.36, var=0.3, rvar=0.12, scale=5.0, bump=0.12, bscale=60.0),
    nuss3=mk('Nussholz dunkel', (0.026, 0.013, 0.008), 0.0, 0.42, var=0.25, scale=5.0, bump=0.12, bscale=60.0),
    parkett=mk('Parkett', (0.075, 0.040, 0.021), 0.0, 0.34, var=0.4, rvar=0.2, scale=3.0, bump=0.12, bscale=50.0),
    wandstoff=mk('Wandstoff weinrot', (0.078, 0.017, 0.018), 0.0, 0.88, var=0.22, rvar=0.05, scale=2.2, streak=0.25, bump=0.25, bscale=260.0),
    creme=mk('Salonwand', (0.33, 0.265, 0.185), 0.0, 0.62, var=0.2, rvar=0.08, scale=1.6, streak=0.3, bump=0.12, bscale=90.0),
    creme2=mk('Salondecke', (0.40, 0.33, 0.24), 0.0, 0.7, var=0.18, rvar=0.06, scale=1.2, bump=0.1, bscale=90.0),
    teppich=mk('Teppich weinrot', (0.070, 0.014, 0.017), 0.0, 0.95, var=0.3, rvar=0.04, scale=1.5, bump=0.5, bscale=320.0),
    teppich2=mk('Teppich nacht', (0.017, 0.015, 0.028), 0.0, 0.95, var=0.25, rvar=0.04, scale=1.5, bump=0.5, bscale=320.0),
    teppich3=mk('Teppich gold', (0.19, 0.115, 0.038), 0.0, 0.95, var=0.3, rvar=0.04, scale=1.5, bump=0.5, bscale=320.0),
    filz=mk('Spielfilz', (0.010, 0.062, 0.038), 0.0, 0.95, var=0.2, rvar=0.03, scale=3.0, bump=0.4, bscale=380.0),
    leder=mk('Leder braun', (0.070, 0.028, 0.014), 0.0, 0.46, var=0.35, rvar=0.15, scale=4.0, bump=0.4, bscale=120.0),
    leder2=mk('Leder weinrot', (0.085, 0.014, 0.014), 0.0, 0.46, var=0.35, rvar=0.15, scale=4.0, bump=0.4, bscale=120.0),
    samt=mk('Vorhang', (0.062, 0.010, 0.013), 0.0, 0.95, var=0.25, rvar=0.03, scale=3.0, bump=0.3, bscale=200.0),
    marmor=mk('Thekenstein', (0.055, 0.045, 0.040), 0.0, 0.16, var=0.5, rvar=0.1, scale=2.5),
    spiegel=mk('Spiegel', (0.42, 0.38, 0.33), 1.0, 0.09, var=0.12, rvar=0.05, scale=1.5, grime=False),
    lackrot=mk('Automatenlack', (0.13, 0.016, 0.013), 0.25, 0.3, var=0.2, rvar=0.12, bump=0.12, wear=0.9),
    lackgr=mk('Automat dunkel', (0.022, 0.022, 0.025), 0.6, 0.36, var=0.2, wear=0.8),
    walze=mk('Walzenband', (0.52, 0.46, 0.34), 0.0, 0.42, var=0.12, scale=6.0, grime=False),
    gruen17=mk('Salongruen', (0.013, 0.040, 0.030), 0.1, 0.4, var=0.2, bump=0.15, wear=0.5),
    porz=mk('Porzellan', (0.55, 0.52, 0.45), 0.0, 0.25, var=0.1, grime=False),
    fl1=mk('Flasche braun', (0.10, 0.040, 0.010), 0.0, 0.08, var=0.1, grime=False),
    fl2=mk('Flasche gruen', (0.015, 0.065, 0.025), 0.0, 0.08, var=0.1, grime=False),
    fl3=mk('Flasche bernstein', (0.30, 0.13, 0.02), 0.0, 0.08, var=0.1, grime=False),
    papier=mk('Papier', (0.50, 0.44, 0.33), 0.0, 0.8, var=0.15, scale=3.0, grime=False),
    papier2=mk('Papier nacht', (0.028, 0.034, 0.055), 0.0, 0.8, var=0.15, scale=3.0, grime=False),
    e_opal=mk('Milchglaslampe', (1.0, 0.8, 0.55), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.74, 0.46), es=4.0, grime=False),
    e_voute=mk('Voutenlicht', (1.0, 0.72, 0.42), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.66, 0.36), es=1.6, grime=False),
    e_klein=mk('Gluehlampe', (1.0, 0.75, 0.45), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.66, 0.34), es=5.0, grime=False),
    e_schrift=mk('Leuchtschrift', (1.0, 0.62, 0.28), 0, 0.3, var=0, rvar=0, emit=(1.0, 0.56, 0.2), es=2.2, grime=False),
)
# geerbte Teile (Kartentisch, Löschposten, Pflanzen) im Look des Schiffs
M.update(oxid=M['nuss'], oxid2=M['nuss3'], petrol=M['gruen17'], petrol2=M['gruen17'], holz=M['nuss2'], hwand=M['nuss'], hwand2=M['nuss2'], hwand3=M['nuss3'], e_sod=M['e_opal'], e_sod2=M['e_voute'])
M['schirm'] = stripes('Bildschirm warm', (0.95, 0.60, 0.22), (0.06, 0.03, 0.005), 30, emit=0.7, direction='Z', duty=0.4)
if 'sterne' not in M:      # Blick ins All: im Spiel ein eigener Himmel (deck.ts, ausblickMat), hier nur eine dunkle Fläche
    _au = bpy.data.materials.new('Ausblick'); _au.use_nodes = True; M['ausblick'] = _au
    _b = next(n for n in _au.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); _b.inputs['Base Color'].default_value = (0.004, 0.005, 0.01, 1)

H_SOCKEL = 1.15      # Oberkante der Holzvertäfelung
H_GANG = 4.3         # Gangdecke
H_SAAL = 5.9         # Saaldecke

# =====================================================================================
# Wände
# =====================================================================================
def vertaefelung(y0, y1, seed=0):      # Nussholz bis Brusthöhe: Felder mit Rahmen, Sockelleiste, Messingleiste oben
    ln = y1 - y0; n = max(1, int(round(ln / 0.95))); w = ln / n
    box('Taefelgrund', 0.05, ln, H_SOCKEL, -W - 0.005, (y0 + y1) / 2, H_SOCKEL / 2, M['nuss'], 0)
    box('Sockelleiste', 0.05, ln, 0.16, -W + 0.045, (y0 + y1) / 2, 0.08, M['nuss3'], 0.008)
    for i in range(n):
        yc = y0 + (i + 0.5) * w; box('Taefelfeld', 0.03, w - 0.2, H_SOCKEL - 0.42, -W + 0.03, yc, 0.62, M['nuss2' if (i + seed) % 3 else 'nuss'], 0.014)
    box('Taefelkante', 0.07, ln, 0.05, -W + 0.05, (y0 + y1) / 2, H_SOCKEL + 0.02, M['nuss3'], 0.01)
    box('Messingleiste', 0.012, ln, 0.02, -W + 0.09, (y0 + y1) / 2, H_SOCKEL + 0.02, M['brass'], 0)
def stoffwand(y0, y1, z0, z1):      # Stoffbespannung mit dünner Messingeinfassung
    yc, zc = (y0 + y1) / 2, (z0 + z1) / 2; box('Wandstoff', 0.05, y1 - y0, z1 - z0, -W - 0.015, yc, zc, M['wandstoff'], 0)
def gesims(z, ln, licht=True, y=0.0):      # Kranzgesims mit verdecktem Licht nach oben
    box('Gesims', 0.12, ln, 0.1, -W + 0.06, y, z, M['nuss'], 0.012); box('Gesims oben', 0.2, ln, 0.06, -W + 0.1, y, z + 0.08, M['nuss2'], 0.012)
    box('Gesims Messing', 0.012, ln, 0.018, -W + 0.206, y, z + 0.08, M['brass'], 0)
    if licht: box('Voute', 0.06, ln, 0.02, -W + 0.06, y, z + 0.122, M['e_voute'], 0)
def pilaster(y, h, lampe=True, zl=2.15):      # Wandpfeiler mit Messingfuß, Kapitell und Wandleuchte
    box('Pilaster', 0.12, 0.34, h, -W + 0.06, y, h / 2, M['nuss'], 0.012); box('Pilasterspiegel', 0.02, 0.18, h - 1.9, -W + 0.125, y, (h - 1.9) / 2 + 1.35, M['nuss2'], 0.006)
    box('Pilasterfuss', 0.17, 0.42, 0.22, -W + 0.08, y, 0.11, M['nuss3'], 0.012); box('Pilasterband', 0.135, 0.355, 0.03, -W + 0.068, y, 0.24, M['brass'], 0.004)
    box('Kapitell', 0.18, 0.42, 0.12, -W + 0.09, y, h - 0.16, M['nuss2'], 0.014); box('Kapitellband', 0.135, 0.355, 0.03, -W + 0.068, y, h - 0.25, M['brass'], 0.004)
    if lampe:
        cyl('Leuchterteller', 0.075, 0.025, -W + 0.14, y, zl, M['brass'], 'X', n=20, bev=0.004); pipe('Leuchterarm', [(-W + 0.14, y, zl), (-W + 0.27, y, zl - 0.05), (-W + 0.27, y, zl + 0.06)], 0.012, M['brass'], 0.04)
        cyl('Leuchterschale', 0.045, 0.05, -W + 0.27, y, zl + 0.07, M['brass'], 'Z', n=20, bev=0.004, r2=0.075); cyl('Leuchterglas', 0.07, 0.17, -W + 0.27, y, zl + 0.18, M['e_opal'], 'Z', n=20, bev=0.012, r2=0.05)
        area('Leuchterlicht', (-W + 0.4, y, zl + 0.2), (0, math.radians(-75), 0), 0.25, 0.25, 9, LAMPE)
def gang_wall(seed):
    vertaefelung(-HALF, HALF, seed); stoffwand(-HALF, HALF, H_SOCKEL, 3.25); box('Oberwand', 0.05, CELL, H_GANG - 3.3 + 0.2, -W - 0.01, 0, (H_GANG + 3.5) / 2, M['creme'], 0)
    gesims(3.3, CELL); pilaster(0.0, 3.3)
    streak((-W + 0.012, -1.4 + (seed % 3) * 1.1, 3.2), LEFT_X, LEFT_Y, 0.7, 1.5, 'spur')
def rahmen_tuer(h_ob, seed=3):      # Wand mit Türöffnung 3,2 × 3,4 m: Zarge, Türverdachung, Schwelle
    hw, hh = DOOR_W / 2, DOOR_H
    for sy in (-1, 1):
        a, b = (hw, HALF) if sy > 0 else (-HALF, -hw)
        vertaefelung(a, b, seed); stoffwand(a, b, H_SOCKEL, hh + 0.35)
        prism('Laibung', [(sy * hw, 0.0), (sy * (hw + 0.05), 0.0), (sy * (hw + 0.05), hh), (sy * hw, hh)], -HALF, -W, M['nuss2'], 'X', 0)
        box('Zarge', 0.09, 0.24, hh + 0.02, -W + 0.045, sy * (hw + 0.12), (hh + 0.02) / 2, M['nuss'], 0.014); box('Zargenleiste', 0.012, 0.03, hh, -W + 0.095, sy * (hw + 0.12), hh / 2, M['brass'], 0)
        box('Zargenfuss', 0.13, 0.3, 0.3, -W + 0.065, sy * (hw + 0.12), 0.15, M['nuss3'], 0.012)
    box('Sturz', HALF - W, DOOR_W + 0.1, h_ob - hh, -(HALF + W) / 2, 0, (hh + h_ob) / 2, M['nuss3'], 0)
    box('Oberwand', 0.05, CELL, h_ob - hh - 0.3, -W - 0.01, 0, (hh + 0.3 + h_ob) / 2, M['creme'], 0)
    box('Tuerverdachung', 0.035, DOOR_W + 0.6, 0.44, -W + 0.0175, 0, hh + 0.24, M['nuss3'], 0.006); box('Verdachung oben', 0.2, DOOR_W + 0.8, 0.07, -W + 0.1, 0, hh + 0.5, M['nuss2'], 0.014)
    box('Verdachung Messing', 0.012, DOOR_W + 0.8, 0.02, -W + 0.206, 0, hh + 0.5, M['brass'], 0)
    for sy in (-1, 1): cyl('Schriftlampe Arm', 0.012, 0.18, -W + 0.12, sy * 1.0, hh + 0.44, M['brass'], 'X', n=8, bev=0); cyl('Schriftlampe', 0.03, 0.4, -W + 0.2, sy * 1.0, hh + 0.42, M['brass'], 'Y', n=12, bev=0.004)
    area('Schriftlicht', (-W + 0.2, 0, hh + 0.4), (0, math.radians(-150), 0), 0.05, 2.6, 5, LAMPE)
    box('Schwelle', HALF - W + 0.1, DOOR_W, 0.02, -(HALF + W) / 2, 0, 0.01, M['teppich2'], 0); box('Schwellenleiste', 0.05, DOOR_W, 0.026, -W + 0.03, 0, 0.013, M['brass2'], 0.004)
    cyl('Durchgangslampe', 0.11, 0.04, -(HALF + W) / 2, 0, hh - 0.02, M['e_opal'], 'Z', n=28, bev=0.012); area('Durchgangslicht', (-(HALF + W) / 2, 0, hh - 0.06), (0, 0, 0), 0.4, 1.2, 16, LAMPE)
def door_frame(closed, sign_text=''):
    rahmen_tuer(H_GANG + 0.1); hw, hh = DOOR_W / 2, DOOR_H; lw = hw + 0.05
    for sy in (-1, 1):      # gepolsterte Schwingtüren mit Bullauge, offen in die Wand gefahren
        yc = sy * lw / 2 if closed else sy * (hw + 0.55); box('Torblatt', 0.1, lw if closed else 0.9, hh - 0.04, -HALF + 0.35, yc, (hh - 0.04) / 2, M['leder2'], 0.02)
        if closed:
            cyl('Tuerbullauge', 0.22, 0.03, -HALF + 0.41, yc, 1.75, M['brass'], 'X', n=28, bev=0.006); cyl('Tuerglas', 0.17, 0.01, -HALF + 0.43, yc, 1.75, M['glass'], 'X', n=28, bev=0)
            box('Trittblech', 0.012, lw - 0.1, 0.3, -HALF + 0.405, yc, 0.2, M['brass2'], 0.004); pipe('Tuergriff', [(-HALF + 0.42, sy * 0.16, 0.9), (-HALF + 0.48, sy * 0.16, 0.95), (-HALF + 0.48, sy * 0.16, 1.3), (-HALF + 0.42, sy * 0.16, 1.35)], 0.016, M['brass'], 0.03)
def bulkhead(): pass
def gang_floor_side(is_open): pass
def corner_pillar():      # Innenecke: Holzpfeiler bis zur Decke
    s = HALF - W + 0.05; c = -HALF + s / 2
    box('Ecksaeule', s, s, H_GANG + 0.1, c, c, H_GANG / 2, M['nuss'], 0.012); box('Eckfuss', s + 0.05, s + 0.05, 0.22, c, c, 0.11, M['nuss3'], 0.012); box('Eckband', s + 0.02, s + 0.02, 0.03, c, c, 0.24, M['brass'], 0.004)
    box('Eckkapitell', s + 0.06, s + 0.06, 0.12, c, c, 3.14, M['nuss2'], 0.014); box('Eckband', s + 0.02, s + 0.02, 0.03, c, c, 3.05, M['brass'], 0.004)

# ---------- Boden: Parkett am Rand, Teppich mit Bordüre, wo man geht (offene Seiten laufen durch) ----------
def boden(st, rand):
    box('Unterboden', CELL, CELL, 0.4, 0, 0, -0.24, M['nuss3'], 0)
    for q in range(4):
        for p in range(2): box('Parkettfeld', 1.494, 2.994, 0.03, -2.25 + q * 1.5, -1.5 + p * 3.0, -0.015, M['parkett'], 0)
    auf = [s in 'OB' for s in st[:4]]      # Nord, Ost, Süd, West
    x0, x1 = (-HALF if auf[3] else -W + rand), (HALF if auf[1] else W - rand); y0, y1 = (-HALF if auf[2] else -W + rand), (HALF if auf[0] else W - rand)
    box('Teppich', x1 - x0, y1 - y0, 0.012, (x0 + x1) / 2, (y0 + y1) / 2, 0.006, M['teppich'], 0)
    for (an, vert, at_, sg) in ((auf[3], True, x0, 1), (auf[1], True, x1, -1), (auf[2], False, y0, 1), (auf[0], False, y1, -1)):
        if an: continue
        for (d, w, m) in ((0.11, 0.16, 'teppich2'), (0.24, 0.035, 'teppich3')):
            if vert: box('Bordure', w, y1 - y0, 0.004, at_ + sg * d, (y0 + y1) / 2, 0.0145 + w * 0.005, M[m], 0)
            else: box('Bordure', x1 - x0, w, 0.004, (x0 + x1) / 2, at_ + sg * d, 0.0145 + w * 0.005, M[m], 0)
    for i in range(6):
        for j in range(6):
            x, y = -2.5 + i, -2.5 + j
            if x0 + 0.42 < x < x1 - 0.42 + (0.5 if auf[1] else 0) and y0 + 0.42 < y < y1 - 0.42 + (0.5 if auf[0] else 0):
                box('Raute', 0.17, 0.17, 0.004, x, y, 0.0145, M['teppich3' if (i + j) % 2 else 'teppich2'], 0, (0, 0, PI / 4))
    R = random.Random(sum(ord(q) * (i + 3) for i, q in enumerate(st)) + int(rand * 100))
    spot((R.uniform(-1.2, 1.2), R.uniform(-1.6, 1.6), 0.024), 0.5, 'fleck')
def kassette(h, felder):      # Kassettendecke: helle Felder zwischen Holzbalken
    box('Deckenfeld', CELL, CELL, 0.06, 0, 0, h + 0.13, M['creme2'], 0); s = CELL / felder
    for i in range(felder):
        c = -HALF + i * s
        box('Balken', 0.18, CELL, 0.18, c, 0, h + 0.02, M['nuss'], 0.014); box('Balken', CELL, 0.18, 0.176, 0, c, h + 0.02, M['nuss'], 0.014)
def opal(x, y, z, r, watt):      # runde Milchglaslampe mit Messingring
    cyl('Lampenring', r + 0.05, 0.08, x, y, z + 0.05, M['brass'], 'Z', n=36, bev=0.012); cyl('Lampenglas', r, 0.09, x, y, z - 0.02, M['e_opal'], 'Z', n=36, bev=0.03, r2=r * 0.94)
    area('Deckenlicht', (x, y, z - 0.09), (0, 0, 0), r * 1.5, r * 1.5, watt, LAMPE)
def gang_ceiling(ns, st):
    kassette(H_GANG, 2); opal(-1.5, 1.5, H_GANG + 0.02, 0.2, 85); opal(1.5, -1.5, H_GANG + 0.02, 0.2, 85)
def build_gang(st, cm, cd):
    CUR[0] = cm; ns = st[0] != 'W' or st[2] != 'W'; boden(st, 0.75)
    if len(st) > 4:
        for i, (_a, _b, ang) in enumerate(CORNERS):
            if st[4 + i] == 'k': REC[0] = []; corner_pillar(); objs = REC[0]; REC[0] = None; rotz(objs, ang)
    for k in range(4): on_side(k, gang_side, st[k], k, k + len(st))
    CUR[0] = cd; REC[0] = []; gang_ceiling(ns, st); REC[0] = None

# ---------- Säle ----------
def oberwand(z0):      # helle Wandfelder über dem Stoff
    box('Oberwand', 0.05, CELL, H_SAAL - z0 + 0.15, -W - 0.01, 0, (z0 + H_SAAL + 0.15) / 2, M['creme'], 0)
    for y in (-1.55, 1.55):
        a, b, z1 = 1.12, 0.03, H_SAAL - 0.35
        for (sy, sz, dy, dz) in ((2 * a, b, 0, z0 + 0.35), (2 * a, b, 0, z1)): box('Feldleiste', 0.02, sy, sz, -W + 0.025, y + dy, dz, M['creme2'], 0.004)
        for sg in (-1, 1): box('Feldleiste', 0.02, b, z1 - z0 - 0.35, -W + 0.025, y + sg * a, (z0 + 0.35 + z1) / 2, M['creme2'], 0.004)
def raum_side(st, k):
    if st == 'F': window_wall(k); return
    if st == 'W':
        vertaefelung(-HALF, HALF, k); stoffwand(-HALF, HALF, H_SOCKEL, 3.45); oberwand(3.5); gesims(3.5, CELL); pilaster(0.0, H_SAAL - 0.1, True, 2.25)
        streak((-W + 0.03, 1.2 - k * 0.7, 5.6), LEFT_X, LEFT_Y, 0.6, 1.8, 'spur')
    elif st == 'X': rahmen_tuer(H_SAAL + 0.15, k + 5)
def room_corner():
    box('Eckpfeiler', 0.3, 0.3, H_SAAL, -W + 0.15, -W + 0.15, H_SAAL / 2, M['nuss'], 0.014); box('Eckfuss', 0.36, 0.36, 0.22, -W + 0.15, -W + 0.15, 0.11, M['nuss3'], 0.012); box('Eckband', 0.32, 0.32, 0.03, -W + 0.15, -W + 0.15, 0.24, M['brass'], 0.004)
def window_wall(k):      # Panoramafenster der Bar: niedrige Brüstung mit Polsterbank, hohe Scheiben in Messingsprossen, dahinter das All
    zb, zt = 0.62, 4.5
    box('Bruestung', 0.12, CELL, zb, -W - 0.02, 0, zb / 2, M['nuss'], 0); box('Fensterbank', 0.5, CELL, 0.05, -W - 0.12, 0, zb + 0.02, M['nuss2'], 0.012); box('Bank Messing', 0.012, CELL, 0.02, -W + 0.135, 0, zb + 0.02, M['brass'], 0)
    box('Fenstersturz', 0.6, CELL, H_SAAL + 0.15 - zt, -W - 0.28, 0, (zt + H_SAAL + 0.15) / 2, M['creme'], 0); gesims(zt + 0.12, CELL)
    for (y, w) in ((-HALF, 0.34), (HALF, 0.34), (0.0, 0.2)): box('Fensterpfeiler', 0.42, w, zt - zb, -W - 0.16, y, (zb + zt) / 2, M['nuss'], 0.014)
    for y in (-1.5, 1.5): box('Sprosse', 0.08, 0.05, zt - zb, -W - 0.2, y, (zb + zt) / 2, M['brass2'], 0.008)
    box('Sprosse', 0.08, CELL, 0.05, -W - 0.2, 0, 3.4, M['brass2'], 0.008)
    box('Ausblick', 0.02, CELL, zt - zb + 0.1, -W - 0.42, 0, (zb + zt) / 2, M['ausblick'], 0)
    area('Sternenlicht', (-W + 0.1, 0, 2.6), (0, math.radians(-80), 0), 3.0, 5.0, 14, (0.6, 0.75, 1.0))
def build_raum(st, cm, cd):
    CUR[0] = cm; boden(st, 0.95)
    for i, (a, b, ang) in enumerate(CORNERS):
        if st[a] in 'WF' and st[b] in 'WF': REC[0] = []; room_corner(); objs = REC[0]; REC[0] = None; rotz(objs, ang)
    for k in range(4): on_side(k, raum_side, st[k], k)
    CUR[0] = cd; REC[0] = []; kassette(H_SAAL, 3); opal(0, 0, H_SAAL - 0.02, 0.42, 190)
    for (x, y) in ((-2.0, -2.0), (2.0, 2.0)): opal(x, y, H_SAAL + 0.04, 0.16, 26)
    REC[0] = None

# =====================================================================================
# Wandfüllungen
# =====================================================================================
def rahmen(y, z, w, h, m='brass', d=0.03, b=0.05):      # Bilderrahmen auf der Wand
    x = X0 + 0.03
    for sg in (-1, 1): box('Rahmen', d, w + b * 2, b, x, y, z + sg * (h / 2 + b / 2), M[m], 0.008); box('Rahmen', d, b, h, x, y + sg * (w / 2 + b / 2), z, M[m], 0.008)
def bildlampe(y, z, w):
    pipe('Bildlampe Arm', [(X0 + 0.02, y, z), (X0 + 0.2, y, z + 0.05), (X0 + 0.24, y, z)], 0.01, M['brass'], 0.05); cyl('Bildlampe', 0.028, w, X0 + 0.24, y, z - 0.01, M['brass'], 'Y', n=12, bev=0.004)
    area('Bildlicht', (X0 + 0.25, y, z - 0.05), (0, math.radians(35), 0), 0.05, w, 5, LAMPE)
def d_leer(): pass
def d_bild():      # Rissbild der „Feierabend“ im Messingrahmen
    box('Bildgrund', 0.02, 1.9, 0.95, X0 + 0.02, 0, 2.25, M['papier2'], 0); rahmen(0, 2.25, 1.9, 0.95); xx = X0 + 0.033; T = M['txtb']
    pipe('Riss', [(xx, -0.8, 2.2), (xx, -0.72, 2.12), (xx, 0.55, 2.12), (xx, 0.82, 2.24), (xx, 0.55, 2.33), (xx, 0.3, 2.36), (xx, 0.22, 2.46), (xx, -0.4, 2.46), (xx, -0.5, 2.36), (xx, -0.74, 2.34)], 0.006, T, cyclic=True, res=2)
    for q in range(12): box('Riss Fenster', 0.004, 0.035, 0.02, xx, -0.55 + q * 0.09, 2.26, T, 0)
    text('T.S. FEIERABEND', 0.085, (xx, -0.42, 1.93), LEFT_X, LEFT_Y, T); text('SALONSCHIFF · 412 KABINEN · STAPELLAUF VOR DEM RISS', 0.036, (xx, -0.62, 1.85), LEFT_X, LEFT_Y, T); bildlampe(0, 2.95, 0.8)
def d_plakat():      # zwei Aushänge aus dem Bordleben
    for (y, m, t, L) in ((-0.68, 'papier', 'txtd', ('SCHICHT', 'AUS?', 'SPIELDECK OFFEN')), (0.68, 'papier2', 'txtb', ('SIEBZEHN', '& VIER', 'DREI TISCHE'))):
        box('Plakat', 0.012, 0.9, 1.3, X0 + 0.018, y, 2.2, M[m], 0); rahmen(y, 2.2, 0.9, 1.3, 'nuss3', 0.03, 0.04); xx = X0 + 0.026
        text(L[0], 0.155, (xx, y - 0.4, 2.52), LEFT_X, LEFT_Y, M[t]); text(L[1], 0.2, (xx, y - 0.4, 2.26), LEFT_X, LEFT_Y, M[t]); box('Plakatstrich', 0.004, 0.7, 0.012, xx, y, 2.12, M['txtr'], 0)
        text(L[2], 0.075, (xx, y - 0.4, 1.98), LEFT_X, LEFT_Y, M[t]); text('Zum Zeigen, nicht zum Reichwerden.', 0.04, (xx, y - 0.4, 1.72), LEFT_X, LEFT_Y, M[t])
def d_spiegel():      # großer, angelaufener Spiegel, darunter Konsole mit Vase
    box('Spiegelglas', 0.015, 1.5, 1.5, X0 + 0.025, 0, 2.2, M['spiegel'], 0); rahmen(0, 2.2, 1.5, 1.5, 'brass2', 0.05, 0.08)
    box('Konsole', 0.38, 1.4, 0.05, X0 + 0.24, 0, 0.92, M['marmor'], 0.01); box('Konsolzarge', 0.32, 1.3, 0.12, X0 + 0.21, 0, 0.84, M['nuss2'], 0.008)
    for y in (-0.55, 0.55): box('Konsolbein', 0.06, 0.06, 0.8, X0 + 0.33, y, 0.4, M['nuss'], 0.01)
    cyl('Vase', 0.09, 0.3, X0 + 0.24, 0.35, 1.1, M['porz'], 'Z', n=20, bev=0.02, r2=0.05); plant(X0 + 0.24, 0.35, 1.22, 0.38, random.Random(7), M['blatt'], 7)
def d_sitzbank():      # Polsterbank an der Wand
    box('Banksockel', 0.5, 2.3, 0.3, X0 + 0.3, 0, 0.17, M['nuss3'], 0.012); box('Banksitz', 0.56, 2.34, 0.16, X0 + 0.32, 0, 0.4, M['leder2'], 0.05)
    for q in range(4): box('Banklehne', 0.12, 0.56, 0.5, X0 + 0.12, -0.87 + q * 0.58, 0.8, M['leder2'], 0.05)
def d_heizung():      # Rippenheizkörper mit Ventil, darüber Handlauf
    for q in range(14): box('Heizrippe', 0.13, 0.05, 0.7, X0 + 0.17, -0.85 + q * 0.13, 0.5, M['creme'], 0.022)
    for z in (0.22, 0.78): cyl('Heizrohr', 0.022, 2.1, X0 + 0.17, 0, z, M['creme'], 'Y', n=12, bev=0)
    cyl('Heizventil', 0.035, 0.09, X0 + 0.17, 1.05, 0.22, M['brass'], 'Y', n=12, bev=0.004); pipe('Heizleitung', [(X0 + 0.17, 1.08, 0.22), (X0 + 0.17, 1.2, 0.22), (X0 + 0.17, 1.2, 0.0)], 0.016, M['brass2'], 0.03)
def d_vorhang():      # schwerer Vorhang in Falten, von der Stange bis zum Boden, mit Raffband
    cyl('Vorhangstange', 0.025, FW, X0 + 0.16, 0, 3.12, M['brass'], 'Y', n=12, bev=0)
    for q in range(18): cyl('Vorhangfalte', 0.085, 3.0, X0 + 0.14 + (0.03 if q % 2 else 0), -1.24 + q * 0.146, 1.6, M['samt'], 'Z', n=12, bev=0)
    box('Raffband', 0.02, FW - 0.1, 0.05, X0 + 0.255, 0, 1.25, M['teppich3'], 0.004)
def d_barregal():      # Rückwand der Bar: Flaschen und Gläser vor angelaufenem Spiegel, Unterschrank
    box('Barschrank', 0.5, FW, 0.95, X0 + 0.25, 0, 0.475, M['nuss2'], 0.012); box('Barplatte', 0.56, FW + 0.02, 0.05, X0 + 0.27, 0, 0.975, M['marmor'], 0.008)
    for q in range(4): box('Schranktuer', 0.02, FW / 4 - 0.06, 0.72, X0 + 0.505, -FW / 2 + FW / 4 * (q + 0.5), 0.5, M['nuss'], 0.01); cyl('Schrankknopf', 0.016, 0.03, X0 + 0.525, -FW / 2 + FW / 4 * (q + 0.5) + (0.22 if q % 2 == 0 else -0.22), 0.62, M['brass'], 'X', n=10, bev=0)
    box('Barspiegel', 0.015, FW - 0.1, 1.85, X0 + 0.03, 0, 2.0, M['spiegel'], 0)
    for sg in (-1, 1): box('Barwange', 0.28, 0.06, 1.95, X0 + 0.15, sg * (FW / 2 - 0.03), 1.98, M['nuss'], 0.01)
    box('Barkranz', 0.32, FW + 0.04, 0.1, X0 + 0.17, 0, 2.99, M['nuss2'], 0.014); R = random.Random(5)
    for z in (1.42, 1.95, 2.48):
        box('Bord', 0.24, FW - 0.12, 0.025, X0 + 0.14, 0, z, M['glass'], 0.004); box('Bordlicht', 0.012, FW - 0.16, 0.016, X0 + 0.265, 0, z, M['e_voute'], 0); y = -1.2
        while y < 1.2:
            r = R.uniform(0.032, 0.045); h = R.uniform(0.2, 0.3); m = M[R.choice(['fl1', 'fl2', 'fl3', 'fl1', 'porz'])]
            cyl('Flasche', r, h, X0 + 0.14, y, z + 0.0125 + h / 2, m, 'Z', n=12, bev=0.008); cyl('Flaschenhals', r * 0.36, 0.1, X0 + 0.14, y, z + 0.06 + h, m, 'Z', n=8, bev=0); y += R.uniform(0.1, 0.17)
    area('Barlicht', (X0 + 0.5, 0, 2.85), (0, math.radians(20), 0), 0.1, 2.4, 14, LAMPE)
def d_nische():      # beleuchtete Wandnische mit Pokalen vergangener Bordfeste
    box('Nischengrund', 0.03, 1.8, 1.5, X0 + 0.03, 0, 2.15, M['wandstoff'], 0); rahmen(0, 2.15, 1.8, 1.5, 'nuss2', 0.3, 0.08)
    for z in (1.75, 2.35):
        box('Nischenbord', 0.24, 1.78, 0.03, X0 + 0.15, 0, z, M['nuss2'], 0.006)
        for (y, h) in ((-0.55, 0.24), (0.0, 0.32), (0.55, 0.2)): cyl('Pokalfuss', 0.06, 0.05, X0 + 0.16, y, z + 0.04, M['nuss3'], 'Z', n=16, bev=0.004); cyl('Pokalschaft', 0.014, h * 0.5, X0 + 0.16, y, z + 0.06 + h * 0.25, M['brass'], 'Z', n=10, bev=0); cyl('Pokal', 0.03, h * 0.5, X0 + 0.16, y, z + 0.06 + h * 0.7, M['brass'], 'Z', n=20, bev=0.004, r2=0.085)
    box('Nischenlicht', 0.03, 1.7, 0.02, X0 + 0.26, 0, 2.88, M['e_voute'], 0); area('Nischenlicht', (X0 + 0.24, 0, 2.86), (0, 0, 0), 0.1, 1.6, 7, LAMPE)
DRESS.update({'leer': d_leer, 'bild': d_bild, 'plakat': d_plakat, 'spiegel': d_spiegel, 'sitzbank': d_sitzbank, 'heizung': d_heizung, 'vorhang': d_vorhang, 'barregal': d_barregal, 'nische': d_nische})

# =====================================================================================
# Objekte (Ursprung am Boden, Vorderseite nach −y)
# =====================================================================================
FX, FY = (1, 0, 0), (0, 0, 1)      # Schrift auf der Vorderseite (Blick nach +y)
def mitte(s, size, y, z, m, x=0.0): return text(s, size, (x, y, z), FX, FY, m, 'CENTER')
def glocke(x, y, z, r, m='brass'):      # Messingglocke, z = Unterkante
    h = r * 1.5
    prof = ((1.0, 0.0), (0.93, 0.08), (0.78, 0.25), (0.66, 0.55), (0.56, 0.8), (0.34, 0.95), (0.0001, 1.0)); n = 28; bm = bmesh.new(); ringe = [[bm.verts.new((x + math.cos(a * 2 * PI / n) * r * p, y + math.sin(a * 2 * PI / n) * r * p, z + h * q)) for a in range(n)] for (p, q) in prof]
    for a, b in zip(ringe, ringe[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(list(reversed(ringe[0]))); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0005); me = bpy.data.meshes.new('Glocke'); bm.to_mesh(me); bm.free(); me.materials.append(M[m])
    for p in me.polygons: p.use_smooth = True
    ob = link(bpy.data.objects.new('Glocke', me)); ob.modifiers.new('Kanten', 'EDGE_SPLIT').split_angle = math.radians(50)
    ring('Glockenrand', r * 0.99, r * 0.045, (x, y, z + r * 0.03), (0, 0, 1), M[m], 28); ring('Glockenreif', r * 0.75, r * 0.02, (x, y, z + h * 0.32), (0, 0, 1), M[m], 28)
    cyl('Kloeppel', r * 0.13, r * 0.26, x, y, z - r * 0.02, M['guss'], 'Z', n=12, bev=0.004); return z + h
def p_automat():      # Walzenautomat „Schichtglocke“: Gehäuse, Walzenfenster, Tafel, Münzschale, Hebel, Glocke obenauf
    box('Automatensockel', 0.72, 0.6, 0.62, 0, 0.02, 0.31, M['nuss'], 0.014); box('Sockelblende', 0.6, 0.02, 0.4, 0, -0.285, 0.33, M['nuss2'], 0.01); box('Trittleiste', 0.74, 0.62, 0.08, 0, 0.02, 0.04, M['brass2'], 0.008)
    prism('Automatenkoerper', [(-0.36, 0.62), (0.32, 0.62), (0.32, 1.72), (-0.16, 1.72), (-0.24, 1.6), (-0.24, 0.98), (-0.36, 0.86)], -0.37, 0.37, M['lackrot'], 'X', 0.016)
    for sg in (-1, 1): prism('Automatenwange', [(-0.375, 0.6), (0.33, 0.6), (0.33, 1.74), (-0.17, 1.74), (-0.255, 1.61), (-0.255, 0.985), (-0.375, 0.865)], sg * 0.37, sg * 0.4, M['brass2'], 'X', 0.008)
    box('Walzenschacht', 0.6, 0.02, 0.3, 0, -0.243, 1.24, M['lackgr'], 0.006)
    for sg in (-1, 1): box('Walzenrahmen', 0.64, 0.035, 0.025, 0, -0.255, 1.24 + sg * 0.155, M['brass'], 0.006); box('Walzenrahmen', 0.025, 0.035, 0.32, sg * 0.31, -0.255, 1.24, M['brass'], 0.006)
    for i, (a, b, c) in enumerate((('7', 'E', 'S'), ('S', 'G', 'B'), ('Z', 'K', 'S'))):
        x = -0.19 + i * 0.19; box('Walze', 0.165, 0.012, 0.27, x, -0.256, 1.24, M['walze'], 0.004)
        for (dz, sym) in ((0.09, i), (0.0, i + 1), (-0.09, i + 2)):      # Bildzeichen als einfache Körper: Schraube, Zahnrad, Becher, Kristall
            k = sym % 4; y = -0.266; z = 1.24 + dz
            if k == 0: cyl('Zeichen', 0.03, 0.006, x, y, z, M['guss'], 'Y', n=6, bev=0); cyl('Zeichen', 0.013, 0.008, x, y, z, M['walze'], 'Y', n=12, bev=0)
            elif k == 1: glocke(x, y + 0.004, z - 0.024, 0.026)
            elif k == 2: box('Zeichen', 0.036, 0.006, 0.042, x, y, z, M['txtr'], 0.004)
            else: box('Zeichen', 0.036, 0.006, 0.036, x, y, z, M['blau'], 0, (0, PI / 4, 0))
    box('Gewinnlinie', 0.62, 0.004, 0.006, 0, -0.276, 1.24, M['red'], 0)
    box('Leuchttafel', 0.62, 0.03, 0.17, 0, -0.25, 1.505, M['e_schrift'], 0.006, (0.0, 0, 0)); mitte('SCHICHTGLOCKE', 0.058, -0.267, 1.485, M['txtd'])
    box('Zahltafel', 0.56, 0.012, 0.1, 0, -0.248, 1.03, M['papier'], 0.003); mitte('3 GLOCKEN ZAHLEN 300-FACH', 0.026, -0.256, 1.02, M['txtd'])
    box('Pult', 0.7, 0.16, 0.03, 0, -0.3, 0.92, M['brass2'], 0.008, (0.45, 0, 0))
    for (x, m) in ((-0.2, 'e_signal'), (-0.08, 'e_schrift'), (0.04, 'e_schrift')): cyl('Knopf', 0.024, 0.02, x, -0.31, 0.945, M[m], 'Z', n=16, bev=0)
    box('Muenzschale', 0.4, 0.14, 0.06, 0, -0.42, 0.7, M['brass'], 0.014); box('Schalenboden', 0.34, 0.09, 0.02, 0, -0.42, 0.727, M['lackgr'], 0)
    cyl('Hebelnabe', 0.06, 0.06, 0.43, -0.02, 1.1, M['brass'], 'X', n=20, bev=0.006); pipe('Hebel', [(0.46, -0.02, 1.1), (0.46, -0.06, 1.55)], 0.014, M['steel']); cyl('Hebelkugel', 0.038, 0.07, 0.46, -0.063, 1.585, M['red'], 'Z', n=16, bev=0.024)
    glocke(0, 0.06, 1.77, 0.12); cyl('Glockenfuss', 0.05, 0.05, 0, 0.06, 1.75, M['brass2'], 'Z', n=16, bev=0.004)
    area('Tafelschein', (0, -0.3, 1.5), (math.radians(60), 0, 0), 0.5, 0.15, 3, (1.0, 0.6, 0.25))
def hocker(x, y, m='leder2', h=0.62):
    cyl('Hockerfuss', 0.2, 0.03, x, y, 0.03, M['brass2'], 'Z', n=20, bev=0.006); cyl('Hockerrohr', 0.028, h - 0.05, x, y, h / 2, M['brass2'], 'Z', n=12, bev=0); ring('Fussring', 0.16, 0.01, (x, y, h * 0.38), (0, 0, 1), M['brass'], 20); cyl('Hockersitz', 0.19, 0.09, x, y, h + 0.03, M[m], 'Z', n=24, bev=0.03)
def p_hocker(): hocker(0, 0)
def p_spieltisch():      # Halbrunder Tisch für Siebzehn und Vier: vier Plätze an der Rundung (−y), der Geber steht an der geraden Seite (+y)
    n = 24; R_ = 1.35; pts = [(math.cos(PI + a * PI / n) * R_, 0.35 + math.sin(PI + a * PI / n) * R_ * 0.92) for a in range(n + 1)]; f = 0.9
    prism('Tischzarge', [(x * 0.93, 0.35 + (y - 0.35) * 0.93) for x, y in pts], 0.8, f - 0.03, M['nuss'], 'Z', 0.008); prism('Tischfilz', [(x * 0.95, 0.35 + (y - 0.35) * 0.95) for x, y in pts], f - 0.03, f, M['filz'], 'Z', 0)
    pipe('Tischpolster', [(x, y, f + 0.01) for x, y in pts], 0.075, M['leder'], res=5); pipe('Tischmessing', [(x * 0.925, 0.35 + (y - 0.35) * 0.925, f + 0.004) for x, y in pts], 0.008, M['brass'], res=2)
    box('Geberkante', 2 * R_ + 0.1, 0.1, 0.09, 0, 0.4, f - 0.01, M['nuss2'], 0.02)
    for (x, y) in ((-0.55, -0.1), (0.55, -0.1)): cyl('Tischsaeule', 0.13, 0.78, x, y, 0.41, M['nuss2'], 'Z', n=20, bev=0.01, r2=0.1); cyl('Tischfuss', 0.3, 0.06, x, y, 0.03, M['nuss3'], 'Z', n=24, bev=0.014)
    for i in range(4):      # Einsatzkreise und Kartenfelder vor jedem Platz
        a = PI + (i + 0.5) * PI / 4; ux, uy = math.cos(a), math.sin(a) * 0.92
        ring('Einsatzkreis', 0.085, 0.004, (ux * 1.02, 0.35 + uy * 1.02, f + 0.002), (0, 0, 1), M['txtb'], 24)
        for q in range(2): box('Karte', 0.063, 0.088, 0.002, ux * 0.74 + q * 0.035, 0.35 + uy * 0.74 + q * 0.02, f + 0.003 + q * 0.002, M['porz'], 0, (0, 0, a + PI / 2))
        hocker(ux * 1.82, 0.35 + uy * 1.86, 'leder', 0.58)
    text('SIEBZEHN UND VIER ZAHLT 3 : 2', 0.062, (0, -0.06, f + 0.002), (1, 0, 0), (0, 1, 0), M['txtb'], 'CENTER'); text('GEBER BLEIBT AB 17 STEHEN', 0.045, (0, -0.17, f + 0.002), (1, 0, 0), (0, 1, 0), M['txtb'], 'CENTER')
    box('Kartenschuh', 0.16, 0.28, 0.12, 0.72, 0.16, f + 0.06, M['nuss3'], 0.02); box('Markenfach', 0.62, 0.16, 0.03, -0.1, 0.24, f + 0.01, M['lackgr'], 0.006)
    for q in range(7): cyl('Markenrolle', 0.021, 0.12, -0.36 + q * 0.087, 0.24, f + 0.035, M[('brass', 'txtr', 'filz', 'papier2')[q % 4]], 'Y', n=14, bev=0)
    for (x, y, k) in ((0.35, -0.5, 4), (-0.45, -0.42, 3), (-0.38, -0.46, 2)): cyl('Marken', 0.02, 0.005 * k, x, y, f + 0.0025 * k, M['brass'], 'Z', n=16, bev=0)
    pipe('Tischlampe Pendel', [(0, -0.15, H_SAAL), (0, -0.15, 2.6)], 0.01, M['brass2']); cyl('Tischlampe Schirm', 0.46, 0.24, 0, -0.15, 2.5, M['gruen17'], 'Z', n=32, bev=0.008, r2=0.14); cyl('Tischlampe Glas', 0.4, 0.02, 0, -0.15, 2.385, M['e_opal'], 'Z', n=32, bev=0); ring('Tischlampe Ring', 0.46, 0.012, (0, -0.15, 2.385), (0, 0, 1), M['brass'], 32)
    area('Tischlicht', (0, -0.15, 2.36), (0, 0, 0), 0.7, 0.7, 65, LAMPE)
def tresenkoerper(ln, tag, felder):      # Tresen mit Steinplatte und Schild
    box('Tresen', ln, 0.7, 1.04, 0, 0, 0.52, M['nuss'], 0.016); box('Tresenplatte', ln + 0.12, 0.84, 0.05, 0, 0, 1.065, M['marmor'], 0.012); box('Tresensockel', ln + 0.03, 0.73, 0.14, 0, 0, 0.07, M['nuss3'], 0.01); box('Tresenkante', ln + 0.02, 0.012, 0.03, 0, -0.356, 0.98, M['brass'], 0)
    w = ln / felder
    for i in range(felder): box('Tresenfeld', w - 0.16, 0.03, 0.62, -ln / 2 + (i + 0.5) * w, -0.36, 0.56, M['nuss2'], 0.014)
    if tag: box('Tresentafel', ln * 0.78, 0.02, 0.26, 0, -0.385, 0.6, M['nuss3'], 0.008); mitte(tag, 0.115, -0.398, 0.56, M['txtb'])
def schild(s, ln, z=3.05, y=0.0):      # Messingschild mit Leuchtschrift auf zwei Pfosten
    box('Schildbrett', ln, 0.08, 0.5, 0, y, z, M['nuss3'], 0.02)
    for sg in (-1, 1): box('Schildleiste', ln + 0.04, 0.1, 0.03, 0, y, z + sg * 0.25, M['brass'], 0.006)
    mitte(s, 0.27, y - 0.045, z - 0.09, M['e_schrift'])
def p_kasse():      # Markenkasse: Schalter mit Messinggitter wie im alten Zahlmeisterbüro
    tresenkoerper(5.0, '1 MARKE  ·  5 CREDITS  ·  KEIN RÜCKTAUSCH', 5)
    for x in (-2.44, -0.85, 0.85, 2.44): box('Gitterpfosten', 0.1, 0.1, 1.85, x, 0.05, 1.98, M['nuss'], 0.012); box('Pfostenband', 0.11, 0.11, 0.03, x, 0.05, 1.16, M['brass'], 0.004)
    for (a, b) in ((-2.39, -0.9), (0.9, 2.39)):
        for q in range(12): cyl('Gitterstab', 0.009, 1.55, a + (b - a) * (q + 0.5) / 12, 0.05, 1.86, M['brass'], 'Z', n=8, bev=0)
        for z in (1.35, 2.0): cyl('Gitterriegel', 0.011, b - a, (a + b) / 2, 0.05, z, M['brass'], 'X', n=8, bev=0)
    box('Schalterbogen', 1.7, 0.1, 0.12, 0, 0.05, 2.58, M['brass2'], 0.012); box('Kassenbalken', 5.0, 0.16, 0.12, 0, 0.05, 2.72, M['nuss2'], 0.014); schild('MARKENKASSE', 4.2, 3.1, 0.05)
    box('Zahlteller', 0.5, 0.3, 0.02, 0, -0.18, 1.1, M['brass'], 0.006)
    for (x, k) in ((-0.13, 9), (-0.07, 6), (0.0, 11), (0.09, 4)): cyl('Marken', 0.024, 0.006 * k, x, -0.15, 1.11 + 0.003 * k, M['brass2'], 'Z', n=16, bev=0)
    box('Kassenapparat', 0.5, 0.36, 0.36, -1.5, 0.1, 1.27, M['brass2'], 0.03); box('Kassentasten', 0.42, 0.18, 0.04, -1.5, -0.12, 1.2, M['lackgr'], 0.01, (0.4, 0, 0)); box('Kassenschirm', 0.4, 0.02, 0.18, -1.5, -0.09, 1.38, M['schirm'], 0)
    area('Kassenlicht', (0, -0.1, 2.55), (0, 0, 0), 3.5, 0.15, 30, LAMPE)
def p_preise():      # Preisschalter: Tresen mit Glasauslage
    tresenkoerper(4.4, 'GEWONNEN WIRD ZUM ZEIGEN', 4); schild('PREISSCHALTER', 4.2, 3.1, 0.2)
    for sg in (-1, 1): box('Schildpfosten', 0.1, 0.1, 2.25, sg * 2.0, 0.2, 2.2, M['nuss'], 0.012)
    box('Auslage', 2.0, 0.5, 0.02, -0.6, -0.05, 1.1, M['wandstoff'], 0)
    for (x, r) in ((-1.4, 0.05), (-1.2, 0.05), (-1.0, 0.05)): cyl('Marke gefasst', r, 0.012, x, -0.05, 1.12, M['brass'], 'Z', n=24, bev=0.003)
    glocke(-0.45, -0.05, 1.115, 0.09); box('Auftragsbuch', 0.34, 0.24, 0.04, 0.9, -0.08, 1.11, M['leder'], 0.008); area('Preislicht', (0, -0.1, 2.75), (0, 0, 0), 3.5, 0.15, 30, LAMPE)
def vitrine():      # Glasvitrine auf Holzsockel, oben beleuchtet
    box('Vitrinensockel', 1.0, 0.7, 0.8, 0, 0, 0.4, M['nuss'], 0.014); box('Vitrinenfeld', 0.8, 0.02, 0.5, 0, -0.35, 0.42, M['nuss2'], 0.012); box('Vitrinenboden', 0.96, 0.66, 0.02, 0, 0, 0.81, M['wandstoff'], 0)
    for sx in (-1, 1):
        for sy in (-1, 1): box('Vitrinenkante', 0.03, 0.03, 1.2, sx * 0.485, sy * 0.335, 1.42, M['brass'], 0.004)
        box('Vitrinenglas', 0.008, 0.64, 1.16, sx * 0.485, 0, 1.42, M['lens'], 0)
    for sy in (-1, 1): box('Vitrinenglas', 0.94, 0.008, 1.16, 0, sy * 0.335, 1.42, M['lens'], 0)
    box('Vitrinendach', 1.02, 0.72, 0.08, 0, 0, 2.05, M['nuss2'], 0.014); box('Vitrinenleuchte', 0.8, 0.5, 0.01, 0, 0, 2.005, M['e_voute'], 0); area('Vitrinenlicht', (0, 0, 1.98), (0, 0, 0), 0.8, 0.5, 9, LAMPE)
def preisschild(n, p): box('Preisschild', 0.42, 0.02, 0.11, 0, -0.27, 0.88, M['papier'], 0.003, (-0.3, 0, 0)); text(n, 0.034, (0, -0.283, 0.892), FX, FY, M['txtd'], 'CENTER'); text('%s Marken' % p, 0.034, (0, -0.283, 0.848), FX, FY, M['txtd'], 'CENTER')
def p_vit_glocke(): vitrine(); cyl('Ausstellteller', 0.2, 0.06, 0, 0.03, 0.85, M['nuss3'], 'Z', n=28, bev=0.008); pipe('Glockenbock', [(-0.24, 0.03, 0.88), (-0.24, 0.03, 1.42), (0.24, 0.03, 1.42), (0.24, 0.03, 0.88)], 0.014, M['brass2'], 0.06); glocke(0, 0.03, 1.0, 0.17); cyl('Aufhaengung', 0.012, 0.18, 0, 0.03, 1.33, M['brass2'], 'Z', n=8, bev=0); preisschild('Schichtglocke', 420)
def p_vit_blatt():
    vitrine(); box('Blattstaffel', 0.62, 0.03, 0.72, 0, 0.1, 1.28, M['nuss2'], 0.01, (-0.12, 0, 0)); box('Blattgrund', 0.52, 0.012, 0.6, 0, 0.078, 1.28, M['filz'], 0, (-0.12, 0, 0))
    for (x, s, m, r) in ((-0.11, 'A', 'txtd', 0.08), (0.11, 'K', 'txtr', -0.08)): box('Schaukarte', 0.2, 0.006, 0.29, x, 0.066, 1.28, M['porz'], 0.002, (-0.12, r, 0)); text(s, 0.15, (x, 0.056, 1.23), FX, FY, M[m], 'CENTER')
    preisschild('Gerahmtes Blatt', 180)
def p_vit_lack():      # Lackmuster: zwei Rumpfbleche in Salonrot und Nachtschicht mit Messingkante
    vitrine()
    for (x, m) in ((-0.21, 'lk1'), (0.21, 'lk2')): box('Musterblech', 0.36, 0.03, 0.62, x, 0.06, 1.24, M[m], 0.03, (-0.2, 0, 0)); box('Musterkante', 0.36, 0.034, 0.05, x, 0.085, 0.98, M['brass'], 0.006, (-0.2, 0, 0))
    preisschild('Schiffslack', '800 und 1.200')
def p_vit_kleid():      # Schneiderpuppe mit der Geberweste
    vitrine(); cyl('Bueste', 0.13, 0.42, 0, 0.03, 1.32, M['leder2'], 'Z', n=24, bev=0.05, r2=0.17); cyl('Bueste Schulter', 0.17, 0.12, 0, 0.03, 1.58, M['leder2'], 'Z', n=24, bev=0.03, r2=0.07); cyl('Bueste Hals', 0.05, 0.08, 0, 0.03, 1.67, M['porz'], 'Z', n=16, bev=0.01); cyl('Buestenfuss', 0.02, 0.3, 0, 0.03, 0.97, M['brass'], 'Z', n=10, bev=0)
    for q in range(4): cyl('Westenknopf', 0.012, 0.012, 0, -0.115 - q * 0.004, 1.2 + q * 0.08, M['brass'], 'Y', n=10, bev=0)
    preisschild('Weste und Overall', '480 und 260')
M['lk1'] = mk('Muster Salonrot', (0.11, 0.012, 0.016), 0.35, 0.28, var=0.1, grime=False); M['lk2'] = mk('Muster Nachtblau', (0.012, 0.018, 0.045), 0.35, 0.28, var=0.1, grime=False)
def p_bartresen():      # Bartheke, 7 m, mit Fußreling, Zapfsäule, Gläsern und Hockern
    ln = 7.0; tresenkoerper(ln, '', 7); cyl('Fussreling', 0.025, ln - 0.2, 0, -0.52, 0.2, M['brass'], 'X', n=14, bev=0)
    for q in range(6): pipe('Relinghalter', [(-3.0 + q * 1.2, -0.36, 0.2), (-3.0 + q * 1.2, -0.52, 0.2)], 0.012, M['brass2']); hocker(-3.0 + q * 1.2, -0.95, 'leder', 0.74)
    for x in (-0.6, -0.42, -0.24): cyl('Zapfhahn', 0.014, 0.2, x, -0.02, 1.52, M['nuss3'], 'Z', n=10, bev=0.004)
    box('Zapfsaeule', 0.56, 0.1, 0.1, -0.42, 0.05, 1.38, M['brass'], 0.02); cyl('Saeulenrohr', 0.045, 0.3, -0.42, 0.05, 1.22, M['brass'], 'Z', n=18, bev=0.006); box('Tropfblech', 0.6, 0.24, 0.015, -0.42, -0.12, 1.098, M['steel'], 0.004); R = random.Random(8)
    for x in (-2.7, -1.7, 0.7, 1.6, 2.8): cyl('Glas', 0.034, 0.12, x, -0.2 + R.uniform(-0.05, 0.05), 1.15, M['fl3'], 'Z', n=14, bev=0, r2=0.04)
    for x in (-2.3, 0.0, 2.3): pipe('Bar Pendel', [(x, -0.1, H_SAAL), (x, -0.1, 2.75)], 0.008, M['brass2']); cyl('Bar Schirm', 0.2, 0.18, x, -0.1, 2.68, M['brass2'], 'Z', n=24, bev=0.006, r2=0.06); cyl('Bar Glas', 0.165, 0.02, x, -0.1, 2.592, M['e_opal'], 'Z', n=24, bev=0); area('Barpendel', (x, -0.1, 2.57), (0, 0, 0), 0.3, 0.3, 22, LAMPE)
def sessel(x, y, ang):
    prev = REC[0]; REC[0] = []
    box('Sesselsitz', 0.72, 0.7, 0.28, 0, 0, 0.32, M['leder'], 0.08); box('Sessellehne', 0.74, 0.18, 0.55, 0, 0.32, 0.66, M['leder'], 0.08)
    for sg in (-1, 1): box('Sesselarm', 0.16, 0.7, 0.4, sg * 0.4, 0.02, 0.46, M['leder'], 0.07); box('Sesselfuss', 0.07, 0.6, 0.1, sg * 0.3, 0, 0.09, M['nuss3'], 0.01)
    objs = REC[0]; REC[0] = prev; rotz(objs, ang, (x, y, 0))
def p_sitzgruppe():      # zwei Sessel am runden Tisch mit Lampe
    sessel(-1.05, 0, PI / 2); sessel(1.05, 0, -PI / 2)
    cyl('Beistelltisch', 0.42, 0.04, 0, 0, 0.6, M['marmor'], 'Z', n=32, bev=0.01); cyl('Beistellsaeule', 0.04, 0.56, 0, 0, 0.3, M['brass2'], 'Z', n=16, bev=0); cyl('Beistellfuss', 0.24, 0.04, 0, 0, 0.02, M['nuss3'], 'Z', n=28, bev=0.01)
    cyl('Lampenfuss', 0.06, 0.02, 0.1, 0.12, 0.63, M['brass'], 'Z', n=18, bev=0.004); cyl('Lampenstab', 0.01, 0.26, 0.1, 0.12, 0.76, M['brass'], 'Z', n=8, bev=0); cyl('Lampenschirm', 0.13, 0.15, 0.1, 0.12, 0.95, M['e_opal'], 'Z', n=24, bev=0.006, r2=0.08); point('Tischlampe', (0.1, 0.0, 1.12), 7, LAMPE, 0.08)
    for (x, y) in ((-0.2, -0.1), (0.18, -0.2)): cyl('Glas', 0.032, 0.1, x, y, 0.67, M['fl3'], 'Z', n=14, bev=0, r2=0.036)
def p_klavier():      # Bordklavier, der Deckel offen, Noten auf dem Pult
    box('Klavierkorpus', 1.5, 0.4, 1.22, 0, 0.12, 0.65, M['nuss3'], 0.016); box('Klaviertisch', 1.5, 0.34, 0.1, 0, -0.22, 0.68, M['nuss3'], 0.012); box('Tasten', 1.3, 0.17, 0.02, 0, -0.29, 0.74, M['porz'], 0)
    for q in range(34):
        if q % 7 not in (2, 6): box('Taste schwarz', 0.018, 0.1, 0.014, -0.62 + q * 0.0375, -0.255, 0.755, M['lackgr'], 0)
    for sg in (-1, 1): box('Klavierbein', 0.09, 0.09, 0.62, sg * 0.68, -0.34, 0.31, M['nuss3'], 0.012); cyl('Klavierleuchter', 0.03, 0.1, sg * 0.55, -0.12, 1.12, M['brass'], 'Z', n=12, bev=0.004)
    box('Noten', 0.44, 0.012, 0.3, 0, -0.1, 0.98, M['papier'], 0, (-0.2, 0, 0)); box('Klavierbank', 0.8, 0.34, 0.09, 0, -0.85, 0.5, M['leder'], 0.03)
    for (x, y) in ((-0.33, -0.98), (0.33, -0.98), (-0.33, -0.72), (0.33, -0.72)): box('Bankbein', 0.05, 0.05, 0.46, x, y, 0.23, M['nuss3'], 0.006)
def p_rondell():      # Mitte des Spieldecks: runde Polsterbank um die Säule, darüber die große Schichtglocke im Messingkranz
    cyl('Rondellsockel', 1.35, 0.26, 0, 0, 0.15, M['nuss3'], 'Z', n=40, bev=0.014); cyl('Rondellsitz', 1.45, 0.18, 0, 0, 0.38, M['leder2'], 'Z', n=40, bev=0.06); cyl('Rondelllehne', 0.8, 0.6, 0, 0, 0.75, M['leder2'], 'Z', n=36, bev=0.06, r2=0.62)
    cyl('Rondellkranz', 0.66, 0.06, 0, 0, 1.08, M['nuss2'], 'Z', n=36, bev=0.012)
    for a in range(6): plant(math.cos(a * PI / 3) * 0.4, math.sin(a * PI / 3) * 0.4, 1.08, 0.5, random.Random(7), M['blatt' if a % 2 else 'blatt2'], 7)
    cyl('Glockensaeule', 0.15, 3.0, 0, 0, 2.5, M['nuss'], 'Z', n=24, bev=0); ring('Saeulenring', 0.17, 0.02, (0, 0, 1.4), (0, 0, 1), M['brass'], 24); ring('Saeulenring', 0.17, 0.02, (0, 0, 3.2), (0, 0, 1), M['brass'], 24)
    for a in range(4): t = a * PI / 2 + PI / 4; sbox('Glockenarm', (0, 0, 3.9), (math.cos(t) * 1.3, math.sin(t) * 1.3, 4.3), 0.06, 0.1, M['nuss2'])
    ring('Leuchterkranz', 1.32, 0.045, (0, 0, 4.34), (0, 0, 1), M['brass'], 48); ring('Leuchterkranz', 1.32, 0.02, (0, 0, 4.5), (0, 0, 1), M['brass'], 48)
    for a in range(16): t = a * PI / 8; cyl('Kranzlampe', 0.05, 0.16, math.cos(t) * 1.32, math.sin(t) * 1.32, 4.6, M['e_opal'], 'Z', n=14, bev=0.012, r2=0.035)
    top = glocke(0, 0, 4.35, 0.62); cyl('Glockenjoch', 0.05, H_SAAL - top + 0.1, 0, 0, (H_SAAL + top) / 2, M['brass2'], 'Z', n=14, bev=0); area('Kranzlicht', (0, 0, 4.25), (0, 0, 0), 2.0, 2.0, 60, LAMPE)
def p_absperrkordel():      # zwei Messingpfosten mit Kordel
    for x in (-0.75, 0.75): cyl('Pfostenfuss', 0.15, 0.03, x, 0, 0.03, M['brass2'], 'Z', n=24, bev=0.008); cyl('Pfosten', 0.022, 0.9, x, 0, 0.48, M['brass'], 'Z', n=14, bev=0); cyl('Pfostenknauf', 0.04, 0.07, x, 0, 0.96, M['brass'], 'Z', n=16, bev=0.018)
    cable((-0.75, 0, 0.88), (0.75, 0, 0.88), 0.018, M['samt'], sag=0.2, name='Kordel')
def p_kuebel(): cyl('Pflanzkuebel', 0.24, 0.5, 0, 0, 0.26, M['brass2'], 'Z', n=28, bev=0.012, r2=0.3); cyl('Kuebelerde', 0.27, 0.02, 0, 0, 0.5, M['erde'], 'Z', n=24, bev=0); plant(0, 0, 0.5, 1.1, random.Random(11), M['blatt'], 11); plant(0, 0, 0.5, 0.7, random.Random(9), M['blatt2'], 9)
def p_schleuse():      # Rahmen zum Hangar mit dem Schiffsnamen
    xa, xb = -HALF - 0.12, -HALF + 0.02; hw, hh = DOOR_W / 2, DOOR_H
    prism('Schleusenrahmen', [(-3.2, 0.0), (-hw - 0.05, 0.0), (-hw - 0.05, hh + 0.05), (hw + 0.05, hh + 0.05), (hw + 0.05, 0.0), (3.2, 0.0), (3.2, 4.9), (-3.2, 4.9)], xa, xb, M['nuss3'], 'X', 0.02)
    box('Schleuse Schild', 0.04, 3.4, 0.5, xa - 0.02, 0, hh + 0.6, M['nuss'], 0.01); text('FEIERABEND', 0.3, (xa - 0.042, 0, hh + 0.49), RIGHT_X, RIGHT_Y, M['e_schrift'], 'CENTER')
    for sy in (-1, 1): box('Schleuse Leiste', 0.012, 0.05, hh, xa - 0.006, sy * (hw + 0.2), hh / 2, M['brass'], 0); cyl('Schleuse Leuchte', 0.09, 0.06, xa - 0.03, sy * (hw + 0.55), 2.6, M['e_opal'], 'X', n=20, bev=0.01)
PROP.update({n[2:]: f for n, f in list(globals().items()) if n.startswith('p_') and callable(f) and n[2:] in ('automat', 'hocker', 'spieltisch', 'kasse', 'preise', 'vit_glocke', 'vit_blatt', 'vit_lack', 'vit_kleid', 'bartresen', 'sitzgruppe', 'klavier', 'rondell', 'absperrkordel', 'kuebel', 'schleuse')})
def p_auskunft(): tresenkoerper(2.2, 'BORDSERVICE', 2); box('Schirmgehaeuse', 0.5, 0.05, 0.34, -0.6, 0.1, 1.28, M['nuss3'], 0.012, (0.25, 0, 0)); box('Schirmbild', 0.44, 0.006, 0.28, -0.6, 0.128, 1.285, M['schirm'], 0, (0.25, 0, 0)); glocke(0.5, -0.1, 1.09, 0.06)
PROP['auskunft'] = p_auskunft
def p_kartentisch():      # Galaxiekarte: runder Tisch mit Messingrand und leuchtender Platte
    cyl('Kartensaeule', 0.3, 0.8, 0, 0, 0.4, M['nuss2'], 'Z', n=28, bev=0.01, r2=0.22); cyl('Kartenfuss', 0.55, 0.06, 0, 0, 0.03, M['nuss3'], 'Z', n=32, bev=0.014); cyl('Kartentisch', 1.0, 0.1, 0, 0, 0.85, M['nuss'], 'Z', n=40, bev=0.012)
    ring('Kartenrand', 0.98, 0.03, (0, 0, 0.905), (0, 0, 1), M['brass'], 40); cyl('Kartenbild', 0.9, 0.01, 0, 0, 0.9, M['schirm'], 'Z', n=40, bev=0)
    for q in range(3): ring('Kartenring', 0.25 + q * 0.2, 0.004, (0, 0, 1.2 + q * 0.1), (0, 0, 1), M['e_schrift'], 36)
    point('Kartenschein', (0, 0, 1.4), 10, (1.0, 0.6, 0.25), 0.2)
PROP['kartentisch'] = p_kartentisch
