# Kontaktbogen: einige Bilder eines Ordners nebeneinander (Blender-Python, ohne PIL)
import bpy, sys, os
a = sys.argv[sys.argv.index('--')+1:]
ordner, ziel = a[0], a[1]
idx = [int(x) for x in a[2].split(',')]
files = sorted(f for f in os.listdir(ordner) if f.endswith('.jpg'))
imgs = [bpy.data.images.load(os.path.join(ordner, files[min(i, len(files)-1)])) for i in idx]
W, H = 640, 360
cols = 3; rows = (len(imgs)+cols-1)//cols
out = bpy.data.images.new('k', W*cols, H*rows)
import array
buf = array.array('f', [0.0]) * (W*cols*H*rows*4)
for n, im in enumerate(imgs):
    im.scale(W, H)
    px = array.array('f', [0.0]) * (W*H*4); im.pixels.foreach_get(px)
    cx, cy = n % cols, rows-1-n//cols
    for y in range(H):
        o = ((cy*H+y)*W*cols + cx*W)*4
        buf[o:o+W*4] = px[y*W*4:(y+1)*W*4]
out.pixels.foreach_set(buf)
out.filepath_raw = ziel; out.file_format = 'JPEG'; out.save()
