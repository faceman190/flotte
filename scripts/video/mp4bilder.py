# Einzelbilder aus einem fertigen Film: blender -b --factory-startup --python mp4bilder.py -- film.mp4 ziel.jpg 100,500,...
import bpy, sys
a = sys.argv[sys.argv.index('--') + 1:]
film, ziel, nums = a[0], a[1], [int(x) for x in a[2].split(',')]
sc = bpy.context.scene
sc.view_settings.view_transform = 'Standard'
se = sc.sequence_editor_create()
strips = se.strips if hasattr(se, 'strips') else se.sequences
m = strips.new_movie(name='f', filepath=film, channel=1, frame_start=1)
sc.render.resolution_x, sc.render.resolution_y = m.elements[0].orig_width if hasattr(m, 'elements') and m.elements else 1920, 1080
w, h = (1920, 1080)
try:
    w = m.elements[0].orig_width; h = m.elements[0].orig_height
except Exception:
    pass
cols = 4; rows = (len(nums) + cols - 1) // cols
cw, ch = 480, int(480 * h / w)
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
sc.render.image_settings.file_format = 'JPEG'
import os
bilder = []
for i, n in enumerate(nums):
    sc.frame_set(n)
    p = os.path.join(os.path.dirname(ziel), f'_mp4_{i}.jpg')
    sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    bilder.append(p)
out = bpy.data.images.new('bogen', cols * cw, rows * ch)
px = [0.0] * (cols * cw * rows * ch * 4)
for i, p in enumerate(bilder):
    im = bpy.data.images.load(p); im.scale(cw, ch); src = list(im.pixels)
    cx, cy = (i % cols) * cw, (rows - 1 - i // cols) * ch
    for y in range(ch):
        o = ((cy + y) * cols * cw + cx) * 4; s = y * cw * 4
        px[o:o + cw * 4] = src[s:s + cw * 4]
out.pixels = px
out.filepath_raw = ziel; out.file_format = 'JPEG'; out.save()
print('BOGEN', ziel, sc.frame_end)
