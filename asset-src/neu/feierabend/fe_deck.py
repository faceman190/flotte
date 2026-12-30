# Deck der „Feierabend“ (dritte Fassung, 27.12.2026, docs/kasino.md). Läuft nach hk_kit.py, ew_kit.py, fe_mat.py, fe_spiel.py, fe_kit.py und fe_einrichtung.py (fe_lauf.py).
# Vom Hangar in die Passage; links erst die Markenkasse, dann der Preisschalter, rechts das Spieldeck, am Ende die Bar.
# Karte: G Passage · H Tor zum Hangar · . Schiffskörper · Großbuchstabe Raumzelle, Kleinbuchstabe mit Tür
#   K Markenkasse (Auskunft, Bordservice) · V Preisschalter mit Vitrinen · S Spieldeck (48 × 18 m; im Westen Roulette und Tisch A3) · B Bar mit Panoramafenster
# Ausgabe: asset-src/data/deck_feierabend.json und lm2_feierabend.json (Teile für ../bastion/lm2_raum.py).
import json
NUR_HELFER = True
exec(compile(open(os.path.join(HERE, '..', 'huette', 'hk_plan.py'), encoding='utf-8').read(), 'hk_plan.py', 'exec'))
KARTE = [
    '.KKK.VVV....',
    '.KkK.VvV....',
    'HGGGGGGGG...',
    'SSSsSSsSGBBB',
    'SSSSSSSsGbBB',
    'SSSSSSSSGBBB',
]
NAMES = {'K': 'MARKENKASSE', 'V': 'PREISSCHALTER', 'S': 'SPIELDECK', 'B': 'BAR', 'H': 'HANGAR', '.': 'HANGAR'}
ORT = {'K': 'Markenkasse', 'V': 'Preisschalter', 'S': 'Spieldeck', 'B': 'Bar', 'G': 'Passage', 'H': 'Passage'}
TEIL = {'K': 'kasse', 'V': 'preise', 'S': 'spieldeck', 'B': 'bar'}      # die zwei westlichen Spalten des Spieldecks sind ein eigenes Teil (salon)
OFFEN = 'H'
def kat(r, c): return KARTE[r][c] if 0 <= r < len(KARTE) and 0 <= c < len(KARTE[0]) else '.'
PLAN = [''.join('G' if ch == 'g' else ch.upper() for ch in row) for row in KARTE]; DOORS = set(); BULK = set(); ROOM = {}
for r, row in enumerate(KARTE):
    for c, ch in enumerate(row):
        if ch.islower():
            for (dr, dc) in DIRS:
                # die Tür zur Bar und die zum Spieldeck gehen beide auf die Promenade, sonst nach Norden oder Süden
                if kat(r + dr, c + dc) in 'GgH' and not (dc and kat(r - 1, c) in 'GH'): DOORS.add(frozenset(((r + dr, c + dc), (r, c))))
for r, row in enumerate(PLAN):
    for c, ch in enumerate(row):
        if ch in '.GH' or (r, c) in ROOM: continue
        cells = [(r, c)]; seen = {(r, c)}
        for (a, b) in cells:
            for (dr, dc) in DIRS:
                p = (a + dr, b + dc)
                if p not in seen and at(*p) == ch: seen.add(p); cells.append(p)
        box_ = (min(a for a, b in cells), max(a for a, b in cells), min(b for a, b in cells), max(b for a, b in cells))
        for p in cells: ROOM[p] = box_
states_h = states
def states(r, c):
    st = states_h(r, c)
    if at(r, c) == 'B' and st[1] == 'W': st[1] = 'F'      # Panoramafenster nach Osten
    return st
def pr(a, b): return [(a, -1.55), (b, 1.55)]
PROMENADE = {(2, 1, 2): ('erfrischung', 'neon2'), (2, 2, 2): ('konsolen', 'bank'), (2, 4, 0): ('schaufenster', 'kunst3'), (2, 4, 2): ('kaffee', 'dienst'), (2, 5, 2): ('kunst2', 'erfrischung'), (2, 7, 2): ('schaufenster', 'wegweiser'),
             (2, 1, 0): ('wegweiser', 'bank'), (2, 3, 0): ('led1', 'dienst'), (2, 5, 0): ('garten', 'bank'), (2, 7, 0): ('konsolen', 'kunst1'), (2, 8, 0): ('garten', 'led2'), (2, 8, 1): ('onyx', 'erfrischung'),
             (3, 8, 1): ('schaufenster', 'garten'), (3, 8, 3): ('neon3', 'dienst'), (5, 8, 2): ('led1', 'kunst3'), (5, 8, 1): ('bank', 'kunst2'), (5, 8, 3): ('dienst', 'kaffee')}
def choose(ch, r, c, k):
    if ch in 'GH': return pr(*PROMENADE.get((r, c, k), ('leer', 'kunst1')))
    r0, r1, c0, c1 = ROOM[(r, c)]; i = (c - c0) if k in (0, 2) else (r - r0)
    if ch == 'K': return {0: [pr('leer', 'onyx'), pr('leer', 'leer'), pr('onyx', 'leer')], 1: [pr('leer', 'kunst1'), pr('leer', 'leer')], 3: [[('tresor', 0.0)], pr('bank', 'leer')], 2: [pr('leer', 'bank'), pr('leer', 'leer'), pr('leer', 'leer')]}[k][i]
    if ch == 'V': return {0: [pr('leer', 'schaufenster'), pr('leer', 'leer'), pr('schaufenster', 'leer')], 1: [pr('leer', 'spiegel'), pr('garten', 'leer')], 3: [pr('spiegel', 'leer'), pr('leer', 'garten')], 2: [pr('bank', 'leer'), pr('leer', 'leer'), pr('leer', 'bank')]}[k][i]
    if ch == 'S':
        if k == 0: return [pr('leer', 'kunst3'), pr('neon2', 'leer'), pr('kunst2', 'leer'), pr('leer', 'leer'), pr('led2', 'kunst1'), pr('neon1', 'spiegel'), pr('leer', 'leer'), pr('onyx', 'leer')][i]
        if k == 1: return [pr('leer', 'kunst3'), pr('leer', 'leer'), pr('led1', 'leer')][i]
        if k == 3 and r == 5: return [('tafel', 0.0)]
        return pr('leer', 'leer')
    if ch == 'B':
        if k == 0: return pr('barregal', 'barregal') if i < 2 else pr('aquarium', 'kunst3')
        if k == 3: return [pr('leer', 'onyx'), pr('leer', 'leer'), pr('aquarium', 'leer')][i]
        return [pr('leer', 'bank'), pr('kunst2', 'aquarium'), pr('bank', 'leer')][i]
    return pr('leer', 'leer')
def art(ch, r, c):      # welche Hülle: die Promenade wechselt die Farben von Zelle zu Zelle, das Spieldeck hat vier Viertel
    if ch in 'GH': return 'gang%d' % ((c + r) % 3)
    if ch == 'S': return 'raumS' if r == 5 else 'raumSa' if c < 4 else 'raumSb' if c < 6 else 'raumSc'
    return 'raum' + ch
VOR = {'G': 0.045, 'H': 0.045, 'K': 0.032, 'V': 0.045, 'S': 0.10, 'B': 0.045}      # so weit stehen die Füllungen vor der Wandfläche (die Wände sind verschieden dick)
def assemble():
    n = 0
    for r, row in enumerate(PLAN):
        for c, ch in enumerate(row):
            if ch == '.': continue
            st = states(r, c); cm, cd = shell(art(ch, r, c), st); loc = cellpos(r, c); inst(cm, loc, 0, C_DECK); inst(cd, loc, 0, C_CEIL); n += 1
            for k in range(4):
                if st[k] == 'W':
                    for (name, b) in choose(ch, r, c, k):
                        if name != 'leer': inst(dress(name), loc + Matrix.Rotation(ANG[k], 3, 'Z') @ Vector((VOR.get(ch, 0.0), b, 0)), ANG[k], C_DECK)
                elif st[k] in 'DX': sign(NAMES.get(at(r + DIRS[k][0], c + DIRS[k][1]), '') if st[k] == 'D' else 'PASSAGE', k, loc)
    return n
def sign(s, k, loc):      # Name über der Tür in Metallbuchstaben mit Lichtsaum
    prev = CUR[0]; CUR[0] = C_SIGN; REC[0] = []; lettern(s, 0.24, (-W + 0.172, 0, DOOR_H + 0.60 - 0.086), LEFT_X, LEFT_Y, 'champ', 'warm', ab=0.02, dick=0.014)
    objs = REC[0]; REC[0] = None; CUR[0] = prev; rotz(objs, ANG[k], loc)


# ---------- Angaben für das Spiel (x nach Osten, y nach Norden, Zellmitte = Spalte · 6, −Zeile · 6) ----------
SPOTS = []; STELLEN = []
def staff(tab, x, y, face, tx, ty): SPOTS.append({'tab': tab, 'x': x, 'y': y, 'face': face, 'tx': tx, 'ty': ty})
def meister(tab, x, y, face, tx, ty, titel, satz): SPOTS.append({'tab': tab, 'x': x, 'y': y, 'face': face, 'tx': tx, 'ty': ty, 'titel': titel, 'satz': satz})
def stop(x, y, face, t, p, who=None): return [x, y, {'face': face, 't': t, 'p': p, 'who': who}]
def hin_und_her(n): return n + n[-2:0:-1]
ROUTES = [
    # Kasse ↔ Automaten an der Südwand (Westtür des Spieldecks)
    hin_und_her([stop(13.0, -3.4, 90, [6, 12], 0.8, 'ka_kasse'), [12.0, -7.0], [12.0, -11.6], [17.6, -12.4], [18.0, -17.4], [16.2, -20.0], [16.2, -27.4], stop(17.0, -29.9, -90, [16, 34], 1.0)]),
    # Bar ↔ Spieldeck: zuschauen am mittleren Tisch
    hin_und_her([stop(58.4, -21.4, 90, [10, 20], 0.9), [55.0, -24.0], [47.6, -24.0], [43.0, -24.0], [39.4, -24.2], stop(37.9, -26.4, 180, [12, 24], 0.9)]),
    # Preisschalter ↔ Automaten im Westen
    hin_und_her([stop(37.0, -2.8, 90, [8, 16], 0.9, 'ka_preise'), [36.0, -7.0], [35.6, -11.8], [24.0, -12.2], [18.4, -12.2], [18.0, -17.4], [14.6, -19.0], stop(10.2, -20.8, 180, [14, 30], 0.9)]),
    # Runde über die Promenade
    [[7.0, -12.4], [20.0, -12.4], [34.0, -12.4], [47.4, -12.2], [48.4, -18.0], [48.2, -28.0], stop(48.0, -30.2, -90, [6, 12], 0.7), [47.6, -20.0], [47.4, -11.8], [30.0, -11.6], [12.0, -11.6], stop(7.0, -11.4, 90, [4, 8], 0.4)],
    # Bargäste
    hin_und_her([stop(64.8, -20.0, 0, [14, 28], 0.9), [63.4, -23.2], [57.4, -23.9], stop(56.4, -29.4, 180, [10, 22], 0.9)]),
]
CHATS = [[64.6, -25.0, 2], [23.6, -26.8, 2], [45.6, -14.0, 2], [0.4, -30.2, 2]]
KARTE_XY = [54.6, -29.6]
MASSE = {'wand': W, 'tuer': 1.45, 'tuerSicht': 1.9, 'schott': [1.7, 0.25], 'eck': W - 0.05, 'decke': [H_GANG - 0.35, H_SAAL - 1.1], 'spot': [H_SAAL - 0.5, 11.0], 'weg': 1.5}
def automat(x, y, ang, steh, v):      # Automat (Farbe v) mit Sessel; steh = Abstand des Spielers vom Gerät
    put('automat_' + v, x, y, ang); d = Vector((math.sin(ang), -math.cos(ang))); put('stuhl', x + d.x * 0.82, y + d.y * 0.82, ang)
    STELLEN.append({'art': 'auto', 'x': x, 'y': y, 'g': round(ang, 4), 'tx': round(x + d.x * steh, 2), 'ty': round(y + d.y * steh, 2)})
def tisch(i, x, y, wer, satz):
    put('tischinsel', x, y - 0.25); put('spieltisch_%d' % i, x, y, 0.0); meister('ka_t%d' % i, x, y + 0.85, -90, x, y - 2.25, wer, satz)
def furnish():
    # Markenkasse (x 3,7 … 20,3, y 2,3 … −8,3; Tür bei x = 12)
    put('kasse', 12.0, -1.2); meister('ka_kasse', 12.0, -0.2, -90, 12.0, -2.9, 'Zahlmeister', 'Marken hast du schon. Dann ab nach drüben, die Glocke läutet sich nicht von allein.')
    put('auskunft', 17.8, -5.0, -PI / 2); staff('info', 18.9, -4.4, 180, 16.4, -4.4); staff('service', 18.9, -5.6, 180, 16.4, -5.8)
    put('absperrkordel', 9.6, -3.4, PI / 2); put('absperrkordel', 14.4, -3.4, PI / 2); put('kuebel', 4.6, 1.4); put('kuebel', 19.4, 1.4)
    # Preisschalter (x 27,7 … 44,3)
    put('preise', 36.0, -0.8); meister('ka_preise', 36.0, 0.2, -90, 36.0, -2.4, 'Hüter der Schaustücke', 'Alles hier drin hat schon jemand anderes haben wollen. Such dir in Ruhe etwas aus.')
    put('teppich_preise', 36.0, -5.4); put('vit_glocke', 30.2, -2.2, PI / 2 * 0); put('vit_blatt', 30.2, -5.2); put('vit_lack', 41.8, -2.2); put('vit_kleid', 41.8, -5.2); put('kuebel', 28.6, 1.4); put('kuebel', 43.4, 1.4)
    # Spieldeck (x −2,3 … 44,3, y −15,7 … −32,3; Türen bei x = 18 und 36 im Norden, y = −24 im Osten)
    for i in range(7): automat(13.0 + i * 2.0, -31.5, PI, 1.6, 'abcdabc'[i])
    for i in range(4): automat(-1.5, -17.8 - i * 2.1, PI / 2, 1.6, 'cbda'[i])
    # Westflügel (30.12.2026): Roulette und Tisch A3, beide von allen Seiten frei zugänglich
    put('rouletteinsel', 6.6, -20.8); put('roulette', 6.6, -20.8); meister('ka_r1', 6.35, -19.57, -90, 6.6, -22.45, 'Croupier', 'Der Kessel dreht jede Minute. Rot, Schwarz oder deine Glückszahl.')
    for (x, y) in ((5.3, -22.45), (7.9, -22.45), (9.1, -20.8), (4.1, -20.8)): STELLEN.append({'art': 'r1', 'x': 6.6, 'y': -20.8, 'g': 0, 'tx': x, 'ty': y})
    put('a3insel', 5.6, -27.8); put('a3tisch', 5.6, -27.8)
    for (x, y) in ((4.9, -29.25), (6.3, -29.25), (4.9, -26.35), (6.3, -26.35), (3.8, -27.8), (7.4, -27.8)): STELLEN.append({'art': 'a3', 'x': 5.6, 'y': -27.8, 'g': 0, 'tx': x, 'ty': y})
    put('rondell', 21.0, -22.6); put('rondellring', 21.0, -22.6)
    for (x, a, v) in ((26.2, PI, 'b'), (28.0, PI, 'a')): automat(x, -25.76, a, 1.6, v)
    for (x, a, v) in ((26.2, 0.0, 'c'), (28.0, 0.0, 'd')): automat(x, -26.64, a, 1.6, v)
    # Laufwege (29.12.2026): zwischen Tischen, Automaten und Bühne überall mindestens 2,4 m frei; keine losen Hocker, Säulen oder Trennwände mitten im Raum
    tisch(1, 28.0, -20.2, 'Geber', 'Karten kommen gleich. Setz dich, wenn du willst.'); tisch(2, 34.6, -25.8, 'Geber', 'Hier wird leise gespielt und ordentlich gemischt.'); tisch(3, 40.2, -20.2, 'Geber', 'Platz ist genug. Zuschauen kostet nichts.')
    put('buehne', 30.6, -31.2, PI); put('sitzgruppe_wein', 40.6, -30.6, PI); put('kuebel', 43.4, -31.4); put('kuebel', -1.5, -16.5); put('kuebel', -1.5, -31.5); put('kuebel', 10.4, -31.4); put('kuebel', 43.4, -16.6)
    put('stele', 14.6, -16.2); put('stele', 26.6, -16.2); put('stele', 35.4, -31.8)
    # Bar (x 51,7 … 68,3; Tür im Westen bei y = −24, Fenster im Osten)
    put('bartresen', 57.0, -18.6); meister('barmann', 57.4, -17.4, -90, 57.4, -20.3, 'Barmann', 'Kräutersprudel, Eistee, Malz aus der Hydrokultur. Wer noch fliegt, kriegt hier nichts anderes.')
    for y, f in ((-19.4, 'petrol'), (-23.4, 'cognac'), (-28.6, 'petrol')): put('sitzgruppe_' + f, 66.2, y, -PI / 2)
    put('sitzgruppe_schwarz', 60.4, -29.9, PI); put('kartentisch', KARTE_XY[0], KARTE_XY[1]); put('teppich_bar', 61.4, -26.7); put('stehtisch', 59.2, -26.2); put('stehtisch', 62.7, -25.8, 1.0); put('kuebel', 52.6, -16.8); put('kuebel', 67.4, -31.4)
    put('schleuse', 0.0, -12.0, 0.0)
    put('aufsteller', 14.4, -7.8, 0.35); put('aufsteller', 38.4, -16.2, -0.2); put('abfall', 11.0, -16.3); put('abfall', 45.1, -13.6); put('abfall', 28.2, -13.8)
    put('stele', 21.0, -13.9); put('stele', 33.0, -10.1); put('kuebel', 45.0, -10.2)
def cameras():
    w, h = len(PLAN[0]) * CELL, len(PLAN) * CELL
    ocam('Plan', (w / 2 - 3, -h / 2 + 3, 90), (w / 2 - 3, -h / 2 + 3.001, 0), max(w, h * 16 / 9) + 3)
    cam('A Promenade', (1.6, -12.4, 1.7), (40.0, -12.0, 2.0), 20)
    cam('B Kasse', (12.0, -8.0, 1.7), (12.4, 0.0, 1.7), 17)
    cam('C Spieldeck', (12.4, -17.2, 1.75), (36.0, -28.0, 1.6), 17)
    cam('D Automaten', (20.6, -26.6, 1.7), (12.0, -31.6, 1.3), 18)
    cam('E Tisch', (30.8, -23.6, 1.7), (27.6, -19.6, 1.0), 20)
    cam('F Bar', (53.0, -30.0, 1.75), (66.0, -19.0, 1.7), 16)
    cam('G Preise', (36.0, -8.0, 1.7), (36.0, 0.0, 1.6), 16)
    cam('H Automat', (16.2, -29.4, 1.65), (15.0, -31.5, 1.2), 28)
    cam('I Buehne', (33.6, -24.6, 1.75), (29.0, -31.4, 1.9), 17)
    cam('J Turm', (15.6, -17.0, 1.75), (24.0, -24.0, 2.8), 16)
    cam('K Ankunft', (-1.6, -12.0, 1.75), (12.0, -12.0, 2.3), 18)
    cam('L Imbiss', (12.4, -12.6, 1.7), (8.0, -8.9, 1.7), 20)
    cam('N Roulette', (9.6, -24.2, 1.75), (6.0, -20.4, 1.0), 22)
    cam('O A3', (8.6, -31.0, 1.8), (4.8, -27.2, 1.0), 20)
    cam('P Salon', (17.0, -24.6, 1.75), (3.0, -24.0, 1.5), 17)
    cam('Q Kessel', (5.6, -21.9, 1.95), (6.1, -20.75, 0.95), 26)
    cam('M Osten', (48.0, -30.6, 1.7), (47.6, -12.0, 2.0), 20)
EXPO['Plan'] = 1.2
for _n in list(CAMS): EXPO.setdefault(_n, 0.2)
def mod_blocks():      # Standflächen je Baustein: Umriss der Teile zwischen 0,2 und 1,9 m Höhe
    dg = bpy.context.evaluated_depsgraph_get(); first = {}
    for e in C_DECK.objects:
        if e.type == 'EMPTY' and e.instance_collection and e.instance_collection.name.startswith(('Wand ', 'Objekt ')) and e.instance_collection.name not in first: first[e.instance_collection.name] = e
    box_ = {n: None for n in first}; skip = ('Schablone', 'Schrift', 'Laufspur', 'Rostspur', 'Staubspur', 'Fleck', 'Abrieb')
    inv = {n: e.matrix_world.inverted() for n, e in first.items()}; byparent = {e.name: n for n, e in first.items()}
    for it in dg.object_instances:
        if not it.is_instance or it.parent is None: continue
        n = byparent.get(it.parent.original.name)
        if not n or n == 'Objekt schleuse': continue
        ob = it.object
        if ob.type != 'MESH' or ob.original.name.split('.')[0] in skip: continue
        T = inv[n] @ it.matrix_world; pts = [T @ Vector(c) for c in ob.bound_box]; z0, z1 = min(p.z for p in pts), max(p.z for p in pts)
        if z1 < 0.2 or z0 > 1.9: continue
        xs, ys = [p.x for p in pts], [p.y for p in pts]; b = box_[n]; nb = [min(xs), max(xs), min(ys), max(ys)]
        box_[n] = nb if b is None else [min(b[0], nb[0]), max(b[1], nb[1]), min(b[2], nb[2]), max(b[3], nb[3])]
    for n, b in box_.items():
        if b and n.startswith('Wand '):
            if b[1] < -W + 0.3: box_[n] = None; continue
            b[0] = -W - 0.02
    return box_
def standflaechen():
    # Unsichtbare Sperren nach der wirklichen Form (29.12.2026): der konvexe Umriss jedes Möbels, von oben gesehen (Höhen 0,15 … 1,75 m), dazu die Höhe (die Außenkamera
    # sieht über Stühle und Tische hinweg). Blätter, Sitze und Lehnen der Stühle zählen nicht: Dort sperrt nur der Fuß. Konvex, weil Nischen zwischen Hocker und Tisch
    # beim Laufen Fallen wären; ein Automat zählt zusammen mit seinem Stuhl, Lücken zwischen Nachbarautomaten sind zu.
    import numpy as np
    Z0, Z1, TIEF = 0.15, 1.75, 1.30; dg = bpy.context.evaluated_depsgraph_get(); first, alle = {}, []
    WEG = ('Schablone', 'Schrift', 'Laufspur', 'Rostspur', 'Staubspur', 'Fleck', 'Abrieb', 'Blatt', 'Sitz', 'Keder', 'Lehnen')
    for e in C_DECK.objects:
        if e.type == 'EMPTY' and e.instance_collection and e.instance_collection.name.startswith(('Wand ', 'Objekt ')) and e.instance_collection.name != 'Objekt schleuse':
            n = e.instance_collection.name; first.setdefault(n, e); alle.append((n, e.matrix_world.copy()))
    par = {e.name: n for n, e in first.items()}; inv = {n: np.array(e.matrix_world.inverted()) for n, e in first.items()}; punkte = {n: [] for n in first}; netze = {}
    for it in dg.object_instances:
        if not it.is_instance or it.parent is None: continue
        n = par.get(it.parent.original.name); ob = it.object
        if not n or ob.type not in ('MESH', 'CURVE', 'FONT') or ob.original.name.startswith(WEG): continue
        k = ob.original.name
        if k not in netze:
            me = ob.to_mesh(); me.calc_loop_triangles(); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); t = np.empty(len(me.loop_triangles) * 3, dtype=np.int64); me.loop_triangles.foreach_get('vertices', t); netze[k] = (v.reshape(-1, 3), t.reshape(-1, 3)); ob.to_mesh_clear()
        v, t = netze[k]
        if not len(t): continue
        T = inv[n] @ np.array(it.matrix_world); q = (v @ T[:3, :3].T + T[:3, 3])[t]; q = q[(q[:, :, 2].max(1) > Z0) & (q[:, :, 2].min(1) < Z1)]
        if not len(q): continue
        L = np.linalg.norm(q - np.roll(q, 1, axis=1), axis=2).max(1); s = np.clip(np.ceil(L / 0.035), 1, 200).astype(int)
        for m in np.unique(s):
            w = q[s == m]; ij = np.array([(i, j) for i in range(m + 1) for j in range(m + 1 - i)]) / m; b = np.column_stack((ij, 1 - ij.sum(1))); p = np.einsum('kc,tcd->tkd', b, w).reshape(-1, 3); punkte[n].append(p[(p[:, 2] > Z0) & (p[:, 2] < Z1)])
    def welt(n, mw):
        if not punkte[n]: return np.zeros((0, 3))
        p = np.concatenate(punkte[n]); T = np.array(mw)
        return (p[p[:, 0] > -W - 0.05] if n.startswith('Wand ') else p) @ T[:3, :3].T + T[:3, 3]
    def huelle(p):      # konvexer Umriss gegen den Uhrzeigersinn
        q = sorted(set(map(tuple, np.round(p[:, :2], 3).tolist()))); u = []
        for lauf in (q, q[::-1]):
            h = []
            for a in lauf:
                while len(h) > 1 and (h[-1][0] - h[-2][0]) * (a[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (a[0] - h[-2][0]) <= 0: h.pop()
                h.append(a)
            u += h[:-1]
        return u
    teile = []; auto = [(n, mw, welt(n, mw)) for n, mw in alle if 'automat' in n]; sitz = [welt(n, mw) for n, mw in alle if n == 'Objekt stuhl']
    for n, mw, w in auto: teile.append((n, np.concatenate([w] + [q for q in sitz if math.hypot(q[:, 0].mean() - mw.translation.x, q[:, 1].mean() - mw.translation.y) < 1.0])))
    for i, (n, a, wa) in enumerate(auto):
        for (_, b, wb) in auto[i + 1:]:
            if (a.translation - b.translation).length < 2.2 and abs(math.remainder(a.to_euler().z - b.to_euler().z, 2 * PI)) < 0.1: teile.append((n, np.concatenate((wa, wb))))
    teile += [(n, welt(n, mw)) for n, mw in alle if 'automat' not in n and n != 'Objekt stuhl']
    aus = []
    for n, w in teile:
        if not len(w): continue
        u = huelle(w)
        while len(u) > 4:      # Ecken weglassen, die kaum 1 cm ausmachen
            d = [abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / max(1e-6, math.hypot(c[0] - a[0], c[1] - a[1])) for a, b, c in zip(u[-1:] + u[:-1], u, u[1:] + u[:1])]; k = d.index(min(d))
            if d[k] > 0.01: break
            u.pop(k)
        h = float(w[:, 2].max()); aus.append([0 if h > TIEF else round(max(0.5, h), 2)] + [round(v, 2) for q in u for v in q])
    return aus
def daten_schreiben():
    blocks = mod_blocks(); flaechen = standflaechen(); order = sorted(blocks); inst_ = []
    for e in C_DECK.objects:
        if e.type != 'EMPTY' or not e.instance_collection or e.instance_collection.name not in blocks: continue
        mw = e.matrix_world; inst_.append([order.index(e.instance_collection.name), round(mw.translation.x, 3), round(mw.translation.y, 3), round(mw.to_euler('XYZ').z, 4), 0, round(mw.translation.z, 3)])
    data = {'cell': CELL, 'karte': KARTE, 'ort': ORT, 'tueren': sorted([sorted(list(d)) for d in DOORS]), 'schotte': [], 'offen': OFFEN,
            'personal': SPOTS, 'stellen': STELLEN, 'wege': ROUTES, 'gruppen': CHATS, 'karte_xy': KARTE_XY, 'masse': MASSE,
            'koerper': 0.26, 'umrisse': flaechen, 'mod': [{'n': n, 'o': '', 'block': None} for n in order], 'inst': inst_}
    root = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
    open(os.path.join(root, 'asset-src', 'data', 'deck_feierabend.json'), 'w', encoding='utf-8').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    parts = {}
    for r, row in enumerate(PLAN):
        for c, ch in enumerate(row):
            if ch != '.': parts.setdefault('feierabend_' + ('salon' if ch == 'S' and c < 2 else TEIL[ch] if ch in TEIL else 'gang_%d_%d' % (c // 6, r // 5)), []).append([r, c])
    rooms = [{'name': n, 'cells': cs, 'lm': 2048 if len(cs) >= 9 else 1536 if len(cs) >= 6 else 1024} for n, cs in parts.items()]
    json.dump({'rooms': rooms, 'cell': CELL, 'glb': 'Lichtraum2Feierabend.glb', 'json': 'lichtraum2_feierabend.json', 'mark': 'lm2-feierabend.txt', 'vsamples': 96,
               'clamp_direct': 2.0, 'clamp_indirect': 0.5, 'deflicker': 2.5, 'vsmooth': 0.25, 'big': 0.05, 'samples': 192, 'hide_colls': ['Blatt', 'Kameras'], 'spuren': True},
              open(os.path.join(HERE, 'lm2_feierabend.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return {'sperren': len(flaechen), 'einsaetze': len(inst_), 'teile': len(rooms)}
N_CELLS = assemble(); furnish(); cameras(); bpy.context.view_layer.update(); INFO = daten_schreiben()
result = {'zellen': N_CELLS, 'bausteine': len(MOD), 'instanzen': len(C_DECK.objects) + len(C_CEIL.objects), 'tueren': len(DOORS), 'personal': len(SPOTS), 'stellen': len(STELLEN), **INFO}
