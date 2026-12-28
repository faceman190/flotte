# grobe Kollisionsform (rund 10 000 Ecken) zu formen.blend
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *
bpy.ops.wm.open_mainfile(filepath=HIER+'/formen.blend')
if 'Kollision' in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects['Kollision'])
k=bpy.data.objects['Koerperform']; o=k.copy(); o.data=k.data.copy(); o.name='Kollision'; bpy.context.scene.collection.objects.link(o)
bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.016; m=o.modifiers.new('w','SHRINKWRAP'); m.target=k
for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
print('Kollision',len(o.data.vertices)); bpy.ops.wm.save_mainfile()
