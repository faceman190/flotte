# Wisent: Brücke vermessen (Bau-Koordinaten des Baukastens: X rechts, Y vorn, Z oben).  blender -b --python cp_wis_mess.py
import bpy, sys, os, re, math
B = os.path.dirname(os.path.abspath(__file__))
for f in ('cp_lib.py',): exec(open(os.path.join(B, f), encoding='utf-8').read())
from mathutils.bvhtree import BVHTree
neu_szene()
coll, netze = rumpf_laden(os.path.join(B, '..', '..', 'glb', 'ship', 'Wisent.glb'), 83.3)
V = []; F = []; FM = []
for o in netze:
    me = o.data; b0 = len(V); V += [v.co.copy() for v in me.vertices]
    for p in me.polygons:
        n = me.materials[p.material_index].name if me.materials else '-'
        vs = [b0 + i for i in p.vertices]
        for i in range(1, len(vs) - 1): F.append((vs[0], vs[i], vs[i + 1])); FM.append(n)
bvh = BVHTree.FromPolygons(V, F)
def hit(o, d, nur=None):
    o = Vector(o); d = Vector(d).normalized()
    for _ in range(30):
        h = bvh.ray_cast(o, d)
        if h[0] is None: return None, '-'
        n = FM[h[2]]
        if nur and not re.search(nur, n): o = h[0] + d * 0.003; continue
        return h[0], n
    return None, '?'
SKIN = r'ext_pan_innen|Pult Schwarz|Sichtbandglas|Kunststoff|Pult Grau|Lichtband'
E = Vector((-1.25, 31.12, 2.60))
print('BODEN', hit((-0.85, 31.4, 2.0), (0, 0, -1), r'ext_pan_boden|Brueckenboden|boden'))
for y in (28.0, 29.5, 30.5, 31.4, 32.4, 33.4, 34.4, 35.4, 36.4):
    row = []
    for z in (1.2, 1.6, 2.0, 2.3, 2.6, 3.0, 3.4):
        p, n = hit((0, y, z), (1, 0, 0), SKIN); row.append('%.2f%s' % (p.x, n[:3]) if p else '----')
    p, n = hit((0, y, 2.3), (0, 0, 1), r'ext_pan_innen|Kunststoff|Lichtband'); c0 = p.z if p else 0
    p, n = hit((1.5, y, 2.3), (0, 0, 1), r'ext_pan_innen|Kunststoff|Lichtband'); c1 = p.z if p else 0
    print('Y %.1f wand(x bei z 1.2..3.4): %s  decke x0 %.2f x1.5 %.2f' % (y, ' '.join(row), c0, c1))
# Fenster: entlang der Wand von unten nach oben das Glas suchen
for y in (29.0, 30.0, 31.0, 32.0, 33.0, 34.0, 35.0, 36.0, 37.0):
    zs = [1.0 + 0.05 * k for k in range(70)]; g = [z for z in zs if (hit((0, y, z), (1, 0, 0), SKIN)[1].startswith('Sichtband'))]
    print('FENSTER seite Y %.1f: z %.2f .. %.2f' % (y, min(g) if g else 0, max(g) if g else 0))
for x in (-2.5, -1.5, -0.85, 0.0, 0.85, 1.5, 2.5):
    zs = [0.8 + 0.05 * k for k in range(70)]; g = []
    for z in zs:
        p, n = hit((x, 31.4, z), (0, 1, 0), SKIN)
        if n.startswith('Sichtband'): g.append((z, p.y))
    print('FENSTER vorn x %.2f: %s' % (x, ('z %.2f (y %.2f) .. z %.2f (y %.2f)' % (g[0][0], g[0][1], g[-1][0], g[-1][1])) if g else '-'))
for az in (-90, -60, -30, 0, 30, 60, 90):
    row = []
    for el in (-40, -30, -20, -10, 0, 10, 20, 30, 40):
        a, e = math.radians(az), math.radians(el); d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
        p, n = hit(E, d, SKIN + r'|ext_pan_boden'); row.append('%.1f%s' % ((p - E).length, n[:3]) if p else '----')
    print('AUGE az %4d el -40..40: %s' % (az, ' '.join('%-8s' % r for r in row)))
print('---- ohne alte Einbauten ----')
AUS = r'Sichtbandglas|ext_pan|Lack|Gussgrau|Schwarzmetall'
for az in range(-120, 121, 10):
    gl = []; wand = {}
    for el in range(-70, 71, 5):
        a, e = math.radians(az), math.radians(el); d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
        p, n = hit(E, d, AUS)
        if n.startswith('Sichtband'): gl.append((el, p))
        else: wand[el] = (p, n)
    if gl: print('GLAS az %4d: el %3d .. %3d   unten %s  oben %s' % (az, gl[0][0], gl[-1][0], tuple(round(c, 2) for c in gl[0][1]), tuple(round(c, 2) for c in gl[-1][1])))
    else: print('GLAS az %4d: keins' % az)
for y in (30.0, 31.0, 32.0, 33.0, 34.0, 35.0, 36.0, 37.0, 38.0, 39.0, 40.0):
    zs = [0.4 + 0.05 * k for k in range(70)]; g = []; w = []
    for z in zs:
        p, n = hit((0, y, z), (1, 0, 0), AUS)
        if p is None: continue
        (g if n.startswith('Sichtband') else w).append((z, p.x))
    pb, nb = hit((0.5, y, 2.5), (0, 0, -1), r'ext_pan_boden|Lack|ext_pan'); pt, nt = hit((0.5, y, 2.5), (0, 0, 1), AUS)
    print('Y %.1f glas z %s  wand bei z1.2 x %s  boden %.2f decke %.2f' % (y, ('%.2f..%.2f (x %.2f..%.2f)' % (g[0][0], g[-1][0], g[0][1], g[-1][1])) if g else '-', ['%.2f' % x for z, x in w if abs(z - 1.2) < 0.03], pb.z if pb else 0, pt.z if pt else 0))
