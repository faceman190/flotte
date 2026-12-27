# Materialbilder der „Feierabend“ (dritte Fassung, 27.12.2026, docs/kasino.md): Marmor, Nussbaum, gebürstetes Metall, Leder, Teppich, Filz, Stoff, Putz.
# Alles selbst gerechnet (Leder: Poly Haven leather_white, CC0, liegt schon im Projekt). Jedes Bild kachelt nahtlos.
#   blender.exe -b --python fe_tex.py [-- marmor_s nuss …]
# Ausgabe: asset-src/tex-world/feierabend_<art>_c@<größe>.png (Farbe, sRGB) und _n@<größe>.png (R, G Gefälle, B Rauheit; 0,5 = neutral).
# Der Shader (src/game/neon.ts, Muster „bild“) nimmt sie in Metern; die Kachelgröße steht am Material (fe_mat.py, BILD).
import bpy, os, sys, math, time
import numpy as np
B = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(B, '..', '..', '..')); OUT = os.path.join(ROOT, 'asset-src', 'tex-world')
want = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []

def rng(s): return np.random.default_rng(s)
def spektrum(n, seed, beta=2.0, lo=1, hi=None, ax=1.0, ay=1.0, dreh=0.0):      # nahtloses Rauschen über die Frequenzen: beta = Abfall, lo…hi = Wellen je Kachel, ax/ay strecken
    w = np.fft.rfft2(rng(seed).standard_normal((n, n))); fy = np.fft.fftfreq(n)[:, None] * n / ay; fx = np.fft.rfftfreq(n)[None, :] * n / ax; f0 = fy * ay, fx * ax; c, d = math.cos(dreh), math.sin(dreh); fx, fy = (f0[1] * c + f0[0] * d) / ax, (f0[0] * c - f0[1] * d) / ay; f = np.sqrt(fx * fx + fy * fy); a = np.where(f > 0, np.maximum(f, 1e-6) ** (-beta / 2), 0)
    a *= 1 / (1 + (lo / np.maximum(f, 1e-6)) ** 6)
    if hi: a *= np.exp(-(f / hi) ** 2)
    r = np.fft.irfft2(w * a, s=(n, n)); r -= r.mean(); return (r / r.std()).astype(np.float32)
def norm01(x, lo=2.2): return np.clip(x / (2 * lo) + 0.5, 0, 1)
def gucken(img, u, v):      # Bild an verschobener Stelle lesen (bilinear, mit Umlauf); u, v in Bildpunkten
    n = img.shape[0]; x0 = np.floor(u).astype(np.int64); y0 = np.floor(v).astype(np.int64); fx = (u - x0).astype(np.float32); fy = (v - y0).astype(np.float32); x0 %= n; y0 %= n; x1 = (x0 + 1) % n; y1 = (y0 + 1) % n
    if img.ndim == 3: fx = fx[..., None]; fy = fy[..., None]
    return (img[y0, x0] * (1 - fx) + img[y0, x1] * fx) * (1 - fy) + (img[y1, x0] * (1 - fx) + img[y1, x1] * fx) * fy
def gitter(n): return np.meshgrid(np.arange(n, dtype=np.float32), np.arange(n, dtype=np.float32))
def glatt(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def misch(a, b, t): t = t[..., None] if (np.ndim(a) == 3 or np.ndim(b) == 3 or np.ndim(a) == 1) and np.ndim(t) == 2 else t; return np.asarray(a, dtype=np.float32) * (1 - t) + np.asarray(b, dtype=np.float32) * t
def gefaelle(h, k):      # Höhe (in Bildpunkten) → R, G
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5 * k; return np.clip(0.5 - gx * 0.5, 0, 1), np.clip(0.5 - gy * 0.5, 0, 1)
def weich(x, s):      # Weichzeichner mit Umlauf
    n = x.shape[0]; fy = np.fft.fftfreq(n)[:, None]; fx = np.fft.rfftfreq(n)[None, :]; return np.fft.irfft2(np.fft.rfft2(x) * np.exp(-2 * (math.pi * s) ** 2 * (fx * fx + fy * fy)), s=x.shape).astype(np.float32)
def sichern(art, col, r, g, rauh):      # col linear, Zeile 0 = unten
    n = col.shape[0]; s = np.where(col <= 0.0031308, col * 12.92, 1.055 * np.maximum(col, 1e-7) ** (1 / 2.4) - 0.055)
    for k, a in (('c', s), ('n', np.stack([r, g, np.broadcast_to(rauh, r.shape)], -1))):
        im = bpy.data.images.new('t', n, n, alpha=False); im.colorspace_settings.name = 'Non-Color'; px = np.ones((n, n, 4), np.float32); px[..., :3] = np.clip(a, 0, 1); im.pixels.foreach_set(px.ravel())
        for alt in os.listdir(OUT):
            if alt.startswith('feierabend_%s_%s@' % (art, k)): os.remove(os.path.join(OUT, alt))
        im.filepath_raw = os.path.join(OUT, 'feierabend_%s_%s@%d.png' % (art, k, n)); im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
    print('BILD %s %d Mittel %s' % (art, n, [round(float(v), 4) for v in col.reshape(-1, 3).mean(0)]))

def adern(n, seed, wellen, verz, schaerfe, luecke=0.4, dreh=0.7, zug=0.22):      # Marmoradern: Nulllinien eines verzerrten Rauschens, unterschiedlich kräftig
    X, Y = gitter(n); q = n / 1024; wx, wy = spektrum(n, seed + 1, 3.0, 2, 40), spektrum(n, seed + 2, 3.0, 2, 40); fx, fy = spektrum(n, seed + 5, 2.6, 10, 90), spektrum(n, seed + 6, 2.6, 10, 90)
    b = gucken(spektrum(n, seed, 4.6, wellen, wellen * 3, ax=1.0, ay=zug, dreh=dreh), X + (wx * verz + fx * 4) * q, Y + (wy * verz + fy * 4) * q); gy, gx = np.gradient(b); d = np.abs(b) / np.maximum(np.hypot(gx, gy), 1e-5) / q      # Abstand zur Linie in Bildpunkten (bei 1024)
    st = glatt(luecke, luecke + 0.5, norm01(spektrum(n, seed + 3, 3.0, 2, 12))); br = 0.4 + 1.0 * norm01(spektrum(n, seed + 4, 3.0, 3, 24)); return np.exp(-(d / (schaerfe * br)) ** 1.15) * st
def t_marmor_s():      # schwarzer Marmor mit feinen hellen und goldenen Adern
    n = 2048; w = norm01(spektrum(n, 11, 3.2, 2, 200)); g = norm01(spektrum(n, 12, 2.0, 30, 900)); col = misch(np.array([0.0052, 0.0052, 0.0068]), np.array([0.021, 0.021, 0.026]), w * w * 0.9 + 0.12 * g)
    a1, a2, a3 = adern(n, 21, 3.0, 26, 1.5, 0.45), adern(n, 31, 5.0, 24, 0.8, 0.46, 0.45), adern(n, 41, 9, 16, 0.45, 0.42, -0.6, 0.3); hof = weich(a1, 9) * 1.6
    col = misch(col, np.array([0.062, 0.058, 0.060]), np.clip(hof, 0, 1) * 0.5); col = misch(col, np.array([0.30, 0.215, 0.115]), a1 * 0.85); col = misch(col, np.array([0.34, 0.32, 0.31]), a2 * 0.6); col = misch(col, np.array([0.16, 0.15, 0.15]), a3 * 0.5)
    r, gg = gefaelle(spektrum(n, 13, 2.0, 60, 700) * 0.06, 0.5); sichern('marmor_s', col, r, gg, 0.42 + 0.16 * w + 0.12 * a1)
def t_marmor_w():      # heller Marmor (Calacatta): breite graue Bänder, goldene Kerne
    n = 2048; w = norm01(spektrum(n, 51, 3.4, 2, 120)); g = norm01(spektrum(n, 52, 2.2, 20, 600)); col = misch(np.array([0.50, 0.485, 0.46]), np.array([0.66, 0.65, 0.63]), w * 0.8 + 0.2 * g)
    a1, a2, a3 = adern(n, 61, 2.6, 34, 6.0, 0.42, 0.85), adern(n, 71, 4.0, 30, 1.3, 0.44, 0.95), adern(n, 81, 8, 18, 0.6, 0.42, 0.3, 0.3); hof = np.clip(weich(a1, 16) * 1.8, 0, 1)
    col = misch(col, np.array([0.33, 0.325, 0.33]), hof * 0.6); col = misch(col, np.array([0.17, 0.165, 0.17]), a1 * 0.62 * (0.5 + 0.5 * g)); col = misch(col, np.array([0.36, 0.235, 0.115]), a2 * 0.72); col = misch(col, np.array([0.26, 0.24, 0.23]), a3 * 0.45)
    r, gg = gefaelle(spektrum(n, 53, 2.0, 60, 700) * 0.06, 0.5); sichern('marmor_w', col, r, gg, 0.44 + 0.14 * w)
def t_nuss():      # Räuchernuss: Fladern in der Mitte, Streifen außen, Poren; Maserung läuft hochkant (v)
    n = 2048; X, Y = gitter(n); x = X / n; yy = Y / n; tb = 4; k = np.floor(x * tb).astype(int) % tb; f = x * tb - np.floor(x * tb)      # vier gestürzte Furnierblätter je Kachel (gespiegelt, also ohne Naht)
    f = np.where(k % 2 == 0, f, 1 - f); lang = spektrum(n, 91, 3.0, 1, 30, ax=1.0, ay=0.14); fein = spektrum(n, 92, 2.4, 6, 400, ax=2.2, ay=0.06); X2 = f * n / tb; wl = gucken(lang, X2, Y); wf = gucken(fein, X2, Y)
    blume = (f - 1.0) ** 2 * 26 + 1.15 * np.cos(2 * np.pi * yy + 0.6) * np.exp(-((1 - f) * 2.3) ** 2) * 2.2 + 0.36 * np.cos(4 * np.pi * yy + 2.0) + wl * 0.42; ja = 0.5 + 0.5 * np.sin(blume * 5.2 + wf * 0.55); ja2 = glatt(0.55, 1.0, ja)
    ton = norm01(gucken(spektrum(n, 95, 3.0, 1, 6, ax=1.4, ay=0.4), X2, Y)); col = misch(np.array([0.030, 0.0145, 0.0078]), np.array([0.105, 0.056, 0.030]), np.clip(0.55 * ja + 0.28 * ton + 0.17 * norm01(wf), 0, 1)); col *= (1 - 0.45 * ja2)[..., None]
    pore = glatt(1.35, 2.4, spektrum(n, 93, 1.0, 40, 1000, ax=3.0, ay=0.045)); col *= (1 - 0.6 * pore)[..., None]; schimmer = norm01(gucken(spektrum(n, 94, 2.5, 3, 60, ax=0.5, ay=1.0), X2, Y)); col *= (0.86 + 0.28 * schimmer)[..., None]
    fuge = np.minimum(np.abs(x * tb - np.round(x * tb)), 1) * n / tb; col *= (1 - 0.35 * np.exp(-(fuge / 1.3) ** 2))[..., None]; r, gg = gefaelle(-pore * 0.9 + 0.12 * wf, 0.55); sichern('nuss', col, r, gg, 0.46 + 0.2 * pore + 0.1 * ja2)
def t_metall():      # gebürstet: feine Striche entlang u
    n = 1024; a, b, c = spektrum(n, 101, 0.4, 8, 900, ax=0.02, ay=2.0), spektrum(n, 102, 1.4, 2, 200, ax=0.03, ay=1.0), spektrum(n, 103, 2.6, 2, 60); v = 0.5 + 0.040 * a + 0.018 * b + 0.012 * c; col = np.repeat(np.clip(v + 0.18, 0.2, 1)[..., None], 3, -1)
    r, g = gefaelle(a * 0.55 + b * 0.5, 0.5); kr = glatt(2.7, 3.6, spektrum(n, 104, 0.6, 20, 700, ax=0.08, ay=1.2)); sichern('metall', col, r, g, np.clip(0.5 + 0.09 * a + 0.05 * c + 0.18 * kr, 0, 1))
def t_leder():      # Narbung und Farbabweichung aus leather_white, entfärbt
    n = 1024; P = os.path.join(ROOT, 'asset-src', 'tex-src', 'polyhaven', 'leather_white')
    def laden(f):
        im = bpy.data.images.load(os.path.join(P, f)); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]; k = w // n; return a[:n * k, :n * k].reshape(n, k, n, k, 3).mean((1, 3))
    c, no, ro = laden('ao.jpg'), laden('nor.jpg'), laden('rough.jpg'); l = (c ** 2.2).mean(-1); l /= weich(l, 60); l = np.clip(l / l.mean(), 0.4, 1.6); s = lambda q: np.clip(0.5 + (q - q.mean()) * 1.25, 0, 1)
    sichern('leder', np.repeat((np.clip(0.62 * l ** 1.5, 0, 1))[..., None], 3, -1), s(no[..., 0]), s(no[..., 1]), np.clip(0.5 + (ro[..., 0] - ro.mean()) * 1.3, 0, 1))
def t_filz():      # Tuch: kurze wirre Fasern
    n = 512; f = np.zeros((n, n), np.float32)
    for i in range(6): a = i * math.pi / 6; X, Y = gitter(n); q = spektrum(n, 120 + i, 0.8, 10, 240, ax=0.25, ay=2.0); f = np.maximum(f, gucken(q, X + 26 * np.sin(2 * np.pi * Y / n * (1 + i % 3)), Y + 26 * np.cos(2 * np.pi * X / n * (1 + i % 2))) if i % 2 else np.maximum(f, q.T))
    f = (f - f.mean()) / f.std(); v = np.clip(0.72 + 0.12 * f + 0.05 * spektrum(n, 130, 2.5, 2, 40), 0.3, 1); r, g = gefaelle(f * 0.5, 0.55); sichern('filz', np.repeat(v[..., None], 3, -1), r, g, np.full((n, n), 0.62, np.float32))
def t_stoff():      # Wandstoff: grobe Leinenbindung mit unregelmäßigen Fäden
    n = 1024; X, Y = gitter(n); z = 64; u, v = X / n * z, Y / n * z; dx, dy = spektrum(n, 141, 2.5, 6, 200) * 0.10, spektrum(n, 142, 2.5, 6, 200) * 0.10; u, v = u + dx, v + dy; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u - iu, v - iv; oben = (iu + iv) % 2 == 0
    kett = np.sin(np.pi * fu) ** 0.7 * (0.55 + 0.45 * np.sin(np.pi * fv)); schuss = np.sin(np.pi * fv) ** 0.7 * (0.55 + 0.45 * np.sin(np.pi * fu)); h = np.where(oben, kett, schuss); R = rng(143).uniform(0.72, 1.12, (2, z)); ton = np.where(oben, R[0][iu % z], R[1][iv % z]); fa = np.where(oben, spektrum(n, 144, 0.8, 30, 500, ax=2, ay=0.2), spektrum(n, 145, 0.8, 30, 500, ax=0.2, ay=2))
    val = np.clip((0.28 + 0.6 * h) * ton * (1 + 0.1 * fa), 0, 1); r, g = gefaelle(h * 3.2 + fa * 0.12, 0.55); sichern('stoff', np.repeat(val[..., None], 3, -1), r, g, np.full((n, n), 0.6, np.float32))
def t_putz():      # gespachtelter Feinputz (dunkle Decken und obere Wände)
    n = 1024; X, Y = gitter(n); a = spektrum(n, 151, 2.6, 3, 90, ax=0.5, ay=1.4); b = spektrum(n, 152, 2.6, 3, 90, ax=1.4, ay=0.5); m = glatt(-0.6, 0.6, spektrum(n, 153, 3.5, 2, 12)); s = a * m + b * (1 - m); k = spektrum(n, 154, 1.2, 60, 500); v = np.clip(0.66 + 0.022 * s + 0.018 * k, 0.2, 1)
    r, g = gefaelle(s * 1.0 + k * 0.10, 0.45); sichern('putz', np.repeat(v[..., None], 3, -1), r, g, np.clip(0.5 - 0.07 * s, 0, 1))
def flor(n, seed, zelle=4):      # Teppichflor: Noppen im versetzten Raster, jede etwas anders hoch
    X, Y = gitter(n); m = n // zelle; q = m * zelle; u, v = X / n * m, Y / n * m * 1.0; ze = np.floor(v); u = u + 0.5 * (ze % 2); iu, iv = np.floor(u).astype(int) % m, ze.astype(int) % m; fu, fv = u - np.floor(u) - 0.5, v - ze - 0.5; R = rng(seed); hh = R.uniform(0.6, 1.0, (m, m)); ox, oy = R.uniform(-0.18, 0.18, (m, m)), R.uniform(-0.18, 0.18, (m, m))
    d = np.hypot(fu - ox[iv, iu], fv - oy[iv, iu]); return np.clip(1 - (d / 0.62) ** 2, 0, 1) * hh[iv, iu], iu, iv, m
def t_teppich():      # Saalteppich 3,6 m: Anthrazit, darin große weiche Bögen in Weinrot und feine Linien in Bronze (Fächer, wie Schallwellen)
    n = 2048; h, iu, iv, m = flor(n, 161); gx, gy = (np.arange(m) + 0.5) / m, (np.arange(m) + 0.5) / m; U, V = np.meshgrid(gx, gy); f = np.zeros((m, m, 3), np.float32) + np.array([0.0125, 0.0120, 0.0155], np.float32)
    grund = norm01(spektrum(1024, 162, 3.0, 2, 14))[::1, ::1]; g2 = grund[(V * 1024).astype(int) % 1024, (U * 1024).astype(int) % 1024]; f *= (0.75 + 0.6 * g2)[..., None]
    # Fächer: versetzte Kreise wie Schuppen (2 × 4 je Kachel), jeder mit gestaffelten Ringen
    best = np.full((m, m), -1.0); rad = np.zeros((m, m)); nr = np.zeros((m, m), int); R0 = 0.25
    for z in range(-1, 9):
        for s in range(-1, 6):
            cx = (s + 0.5 * (z % 2)) * 0.5; cy = z * 0.125; d = np.hypot(U - cx, V - cy); drin = (d < R0) & (V >= cy - 1e-6 - R0) ; ord_ = 100 - z      # untere Reihen liegen obenauf
            neu = drin & (ord_ > best) & (V > cy); best = np.where(neu, ord_, best); rad = np.where(neu, d / R0, rad); nr = np.where(neu, (z % 8) * 2 + (s % 2), nr)
    art = np.array([0, 1, 2, 0, 1, 0, 2, 1, 0, 2, 1, 0, 1, 2, 0, 1])[nr % 16]; wein, wein2, bron, blau = np.array([0.050, 0.0075, 0.0135]), np.array([0.0225, 0.0060, 0.0100]), np.array([0.150, 0.088, 0.038]), np.array([0.0175, 0.0170, 0.0215])
    k = lambda a, b: (rad > a) & (rad < b)
    for (a, b, c, bei) in ((0.955, 0.985, bron, (0, 1, 2)), (0.80, 0.93, wein, (0,)), (0.80, 0.93, wein2, (1,)), (0.80, 0.93, blau, (2,)), (0.745, 0.762, bron, (0, 1, 2)), (0.56, 0.70, wein2, (0, 2)), (0.56, 0.70, blau, (1,)), (0.50, 0.517, bron, (0, 2)), (0.30, 0.44, wein, (1,)), (0.30, 0.44, wein2, (0,)), (0.12, 0.137, bron, (0, 1)), (0.0, 0.07, bron, (2, 1))):
        q = k(a, b) & np.isin(art, bei); f[q] = c
    f *= rng(163).uniform(0.78, 1.22, (m, m, 1)).astype(np.float32); col = f[iv, iu] * (0.35 + 0.95 * h)[..., None]; r, g = gefaelle(h * 2.6, 0.55); sichern('teppich', col, r, g, np.full((n, n), 0.62, np.float32))
def t_onyx():      # hinterleuchteter Onyx (Bar): Bänder von Honig bis Creme, dunkle Adern
    n = 1024; X, Y = gitter(n); wx, wy = spektrum(n, 171, 3.2, 2, 20), spektrum(n, 172, 3.2, 2, 20); b = gucken(spektrum(n, 173, 3.0, 2, 60, ax=0.45, ay=1.3), X + wx * 60, Y + wy * 60); w = 0.5 + 0.42 * np.sin(b * 2.5 + spektrum(n, 174, 2.4, 6, 200) * 0.25)
    col = misch(np.array([0.34, 0.10, 0.018]), np.array([0.86, 0.50, 0.19]), w); col = misch(col, np.array([0.95, 0.74, 0.44]), glatt(0.82, 1.0, w) * 0.8); a = adern(n, 175, 3, 80, 1.8, 0.4); col = misch(col, np.array([0.11, 0.028, 0.006]), a * 0.8); col *= (0.72 + 0.5 * norm01(spektrum(n, 176, 3.0, 2, 10)))[..., None]
    r, g = gefaelle(b * 0.0 + spektrum(n, 177, 2.0, 40, 400) * 0.05, 0.5); sichern('onyx', np.clip(col, 0, 1), r, g, np.full((n, n), 0.5, np.float32))
for name, fn in [(k[2:], v) for k, v in list(globals().items()) if k.startswith('t_') and callable(v)]:
    if want and name not in want: continue
    t = time.time(); fn(); print('fertig', name, round(time.time() - t, 1), 's')
