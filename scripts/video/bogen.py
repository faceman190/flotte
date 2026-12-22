# Kontaktbogen aus einzelnen Dateien: -- ziel datei1 datei2 ...
import bpy, sys, array
a = sys.argv[sys.argv.index('--')+1:]
ziel, files = a[0], a[1:]
W, H = 640, 360; cols = 3; rows = (len(files)+cols-1)//cols
buf = array.array('f', [0.0]) * (W*cols*H*rows*4)
for n, f in enumerate(files):
    im = bpy.data.images.load(f); im.scale(W, H)
    px = array.array('f', [0.0]) * (W*H*4); im.pixels.foreach_get(px)
    cx, cy = n % cols, rows-1-n//cols
    for y in range(H):
        o = ((cy*H+y)*W*cols + cx*W)*4
        buf[o:o+W*4] = px[y*W*4:(y+1)*W*4]
out = bpy.data.images.new('k', W*cols, H*rows); out.pixels.foreach_set(buf)
out.filepath_raw = ziel; out.file_format = 'JPEG'; out.save()
