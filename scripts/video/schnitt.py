# Schnitt in Blender (Sequenzer): Bildfolgen + Texttafeln → MP4
# blender -b --factory-startup --python schnitt.py -- plan.json
# plan.json: { "fps": 60, "w": 1920, "h": 1080, "out": "...mp4", "root": "...video",
#   "clips": [ { "dir": "s03", "von": 120, "bis": 420, "blende": 12 } ... ],      # Bilder von..bis (ohne bis), Überblendung in Bildern
#   "texte": [ { "png": "tafeln/t01.png", "ab": 30, "dauer": 150 } ... ],        # ab = Bild im fertigen Film
#   "schwarz_anfang": 20, "schwarz_ende": 40 }
import bpy, sys, json, os

plan = json.load(open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8'))
fps, W, H, root = plan['fps'], plan['w'], plan['h'], plan['root']
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.render.fps = fps
sc.view_settings.view_transform = 'Standard'   # sonst färbt AgX die fertigen sRGB-Bilder dunkel und flau
sc.view_settings.look = 'None'
se = sc.sequence_editor_create()
# Hochformat aus 16:9: Bild füllt den Rahmen, die Mitte bleibt (Blender 5: Einstellung gilt beim Anlegen der Spur)
sc.tool_settings.sequencer_tool_settings.fit_method = 'FILL' if plan.get('fill') else 'FIT'
strips = se.strips if hasattr(se, 'strips') else se.sequences

def bildfolge(name, ordner, von, bis, kanal, start):
    files = sorted(f for f in os.listdir(ordner) if f.lower().endswith('.jpg'))[von:bis]
    s = strips.new_image(name=name, filepath=os.path.join(ordner, files[0]), channel=kanal, frame_start=start)
    s.directory = ordner + os.sep
    for f in files[1:]:
        s.elements.append(f)
    s.frame_final_duration = len(files)
    return s

t = 1 + plan.get('schwarz_anfang', 0)
letzte = None
for i, c in enumerate(plan['clips']):
    bl = c.get('blende', 0) if letzte else 0
    start = t - bl
    kanal = 1 + i      # jeder Clip eine Spur hoeher: der neue liegt beim Ueberblenden oben
    s = bildfolge(f"c{i:02d}_{c['dir']}", os.path.join(root, c['dir']), c['von'], c['bis'], kanal, start)
    if bl:
        # weiche Überblendung: Deckkraft des neuen Clips 0 → 1
        s.blend_type = 'ALPHA_OVER'
        s.blend_alpha = 0.0; s.keyframe_insert('blend_alpha', frame=start)
        s.blend_alpha = 1.0; s.keyframe_insert('blend_alpha', frame=start + bl)
    if i == 0 and plan.get('einblenden', 0):
        n = plan['einblenden']
        s.color_multiply = 0.0; s.keyframe_insert('color_multiply', frame=start)
        s.color_multiply = 1.0; s.keyframe_insert('color_multiply', frame=start + n)
    letzte = s
    t = start + (c['bis'] - c['von'])
ende_bild = t
if plan.get('ausblenden', 0) and letzte:
    n = plan['ausblenden']
    letzte.color_multiply = 1.0; letzte.keyframe_insert('color_multiply', frame=ende_bild - n)
    letzte.color_multiply = 0.0; letzte.keyframe_insert('color_multiply', frame=ende_bild)

for j, tx in enumerate(plan.get('texte', [])):
    ab = 1 + plan.get('schwarz_anfang', 0) + tx['ab']
    s = strips.new_image(name=f"t{j:02d}", filepath=os.path.join(root, tx['png']), channel=40 + j, frame_start=ab)
    s.frame_final_duration = tx['dauer']
    s.blend_type = 'ALPHA_OVER'
    f = tx.get('blende', 14)
    for fr, a in ((ab, 0.0), (ab + f, 1.0), (ab + tx['dauer'] - f, 1.0), (ab + tx['dauer'], 0.0)):
        s.blend_alpha = a; s.keyframe_insert('blend_alpha', frame=fr)

sc.frame_start = 1
sc.frame_end = ende_bild + plan.get('schwarz_ende', 0)
r = sc.render
try:
    r.image_settings.media_type = 'VIDEO'
except Exception:
    pass
r.image_settings.file_format = 'FFMPEG'
r.ffmpeg.format = 'MPEG4'
r.ffmpeg.codec = 'H264'
r.ffmpeg.constant_rate_factor = plan.get('qualitaet', 'HIGH')
r.ffmpeg.ffmpeg_preset = 'GOOD'
r.ffmpeg.audio_codec = 'NONE'
r.filepath = plan['out']
r.use_file_extension = False
bpy.ops.render.render(animation=True)
print('FERTIG', plan['out'], sc.frame_end, 'Bilder')
