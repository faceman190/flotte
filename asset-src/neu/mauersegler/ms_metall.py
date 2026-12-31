# Mauersegler, dritter Teil: das Metall. Dieselbe Rechnung steckt im Spiel im Shader (src/models/blankmetall.ts):
#   ms-hoehe.png  Fugen, Nieten, Klappen (128 = Haut)      ms-ton.png    Ton je Blech
#   ms-farbe.png  wie viel vom alten gelben Lack noch hält  ms-matt.png   Blendschutz und Trittflächen
#   ms-ecken.png  Umgebungsverdeckung (Schmutz in Ecken), hier gebacken (ecken_backen)
def bild(n):
    p = os.path.join(HIER, n)
    if not os.path.exists(p): return None
    i = bpy.data.images.load(p); i.colorspace_settings.name = 'Non-Color'; return i
def metall_an():
    m = M['blank']; nt = m.node_tree; N, K = nt.nodes, nt.links
    for n in list(N): N.remove(n)
    out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled'); K.new(b.outputs[0], out.inputs[0]); uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'Atlas'; tc = N.new('ShaderNodeTexCoord')
    def tex(n):
        q = N.new('ShaderNodeTexImage'); q.image = bild(n); K.new(uv.outputs[0], q.inputs[0]); return q.outputs[0]
    def ma(op, a, c=0.0, d=None):
        q = N.new('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((a, c, d)):
            if v is None: continue
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: K.new(v, q.inputs[i])
        return q.outputs[0]
    def stufe(x, a, c, lo=0.0, hi=1.0):
        q = N.new('ShaderNodeMapRange'); q.interpolation_type = 'SMOOTHSTEP'; K.new(x, q.inputs['Value'])
        for k, v in (('From Min', a), ('From Max', c), ('To Min', lo), ('To Max', hi)):
            if isinstance(v, (int, float)): q.inputs[k].default_value = v
            else: K.new(v, q.inputs[k])
        return q.outputs[0]
    def rausch(sc, det=4.0, dim=(1, 1, 1), rough=0.55):
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = dim; K.new(tc.outputs['Object'], mp.inputs[0]); q = N.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = sc; q.inputs['Detail'].default_value = det; q.inputs['Roughness'].default_value = rough; K.new(mp.outputs[0], q.inputs['Vector']); return q.outputs[0]
    def misch(a, c, f):
        q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'
        for i, v in ((6, a), (7, c)):
            if isinstance(v, tuple): q.inputs[i].default_value = (*v, 1)
            else: K.new(v, q.inputs[i])
        K.new(f, q.inputs[0]) if not isinstance(f, (int, float)) else setattr(q.inputs[0], 'default_value', f); return q.outputs[2]
    h, ton, farbe, matt, eck = tex('ms-hoehe.png'), tex('ms-ton.png'), tex('ms-farbe.png'), tex('ms-matt.png'), (tex('ms-ecken.png') if os.path.exists(os.path.join(HIER, 'ms-ecken.png')) else None)
    fuge = stufe(h, 0.47, 0.30); wolke = rausch(0.9, 5); fein = rausch(6.0, 5); strich = rausch(3.0, 4, (0.35, 14, 14)); kratz = rausch(9.0, 3, (0.12, 30, 22), 0.7)
    # Schmutz: in Ecken, an Fugen, in Wolken
    schmutz = ma('MULTIPLY', stufe(eck, 0.86, 0.35) if eck else ma('ADD', 0.0, 0.0), stufe(fein, 0.25, 0.6, 0.55, 1.0)); schmutz = ma('MAXIMUM', schmutz, fuge)
    hell = ma('ADD', ma('MULTIPLY', ton, 0.62), ma('ADD', 0.36, ma('MULTIPLY', wolke, 0.16)))
    met = N.new('ShaderNodeCombineColor'); K.new(ma('MULTIPLY', hell, 1.0), met.inputs[0]); K.new(ma('MULTIPLY', hell, 1.012), met.inputs[1]); K.new(ma('MULTIPLY', hell, 1.03), met.inputs[2])
    rau = ma('ADD', ma('ADD', 0.34, ma('MULTIPLY', ton, -0.34)), ma('ADD', ma('MULTIPLY', stufe(fein, 0.35, 0.75), 0.12), ma('MULTIPLY', stufe(strich, 0.4, 0.7), 0.08)))
    # Farbreste: der Lack hält dort, wo das Feld über dem Rauschen liegt; Rand mit heller Grundierung
    q = ma('ADD', ma('MULTIPLY', rausch(3.2, 8, (0.6, 1, 1), 0.72), 1.0), ma('MULTIPLY', kratz, 0.45)); d = ma('SUBTRACT', farbe, ma('ADD', q, -0.24)); lack = stufe(d, 0.0, 0.015); rand = ma('SUBTRACT', stufe(d, -0.03, -0.012), lack)
    c1 = misch(met.outputs[0], (0.045, 0.040, 0.036), ma('MULTIPLY', schmutz, 0.92)); c2 = misch(c1, (0.30, 0.29, 0.27), ma('MULTIPLY', rand, 0.7)); c3 = misch(c2, (0.60, 0.36, 0.035), lack); mt = ma('MULTIPLY', matt, stufe(fein, 0.20, 0.34)); c4 = misch(c3, (0.022, 0.023, 0.024), stufe(mt, 0.35, 0.5))
    K.new(c4, b.inputs['Base Color']); nl = ma('MAXIMUM', lack, stufe(mt, 0.35, 0.5)); K.new(ma('SUBTRACT', 1.0, ma('MAXIMUM', nl, ma('MULTIPLY', schmutz, 0.55))), b.inputs['Metallic'])
    K.new(ma('MAXIMUM', ma('ADD', rau, ma('MULTIPLY', schmutz, 0.3)), ma('MULTIPLY', nl, 0.55)), b.inputs['Roughness'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.8; bp.inputs['Distance'].default_value = 0.006; K.new(ma('ADD', h, ma('MULTIPLY', lack, 0.05)), bp.inputs['Height']); bp2 = N.new('ShaderNodeBump'); bp2.inputs['Strength'].default_value = 0.10; bp2.inputs['Distance'].default_value = 0.02; K.new(rausch(1.6, 2), bp2.inputs['Height']); K.new(bp2.outputs[0], bp.inputs['Normal']); K.new(bp.outputs[0], b.inputs['Normal'])
def ecken_backen(gr=2048, proben=48):      # Verdeckung ins Abwicklungsblatt backen (nur Backbord: beide Hälften teilen sich das Blatt)
    img = bpy.data.images.new('ecken', gr, gr); img.generated_color = (1, 1, 1, 1); mt = bpy.data.materials.new('Backen'); mt.use_nodes = True; n = mt.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; mt.node_tree.nodes.active = n
    cycles(proben); SC.cycles.use_denoising = False; w = SC.world; w.light_settings.distance = 0.7; bpy.data.objects['Boden Studio'].hide_render = True
    for o in list(C_GEAR.all_objects) + list(C_DECAL.all_objects): o.hide_render = True      # Schrift nicht mitbacken: Steuerbord teilt sich das Blatt, sie stünde dort gespiegelt
    ziele = [o for o in C_HULL.all_objects if o.type == 'MESH' and not o.name.endswith('rechts') and 'Atlas' in o.data.uv_layers and M['blank'] in list(o.data.materials)]
    for o in bpy.data.objects: o.select_set(False)
    for o in ziele: o.data.materials[0] = mt; o.data.uv_layers.active = o.data.uv_layers['Atlas']; o.select_set(True)
    bpy.context.view_layer.objects.active = ziele[0]; SC.render.bake.margin = 12; SC.render.bake.use_clear = False
    bpy.ops.object.bake(type='AO', uv_layer='Atlas'); img.filepath_raw = os.path.join(HIER, 'ms-ecken.png'); img.file_format = 'PNG'; img.save(); print('MS Ecken', [o.name for o in ziele])
