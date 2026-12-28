# Tonmodell-Ansicht: blender -b --python ton.py -- out teil1,teil2 winkel… [nah=x,y,z,abst]
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *
a=sys.argv[sys.argv.index('--')+1:]; leer(); arm,T=figur(); 
for n in a[1].split(','):
    with bpy.data.libraries.load(HIER+'/teil_%s.blend'%n) as (q,z): z.objects=[x for x in q.objects if 'form' not in x and x not in('Kamera','Kollision')]
    for i,o in enumerate(z.objects):
        bpy.context.scene.collection.objects.link(o); o.hide_render=False
        if o.type=='MESH' and not o.data.materials:
            m=bpy.data.materials.new('ton'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value={'Hose':(.16,.17,.2,1),'Weste':(.32,.1,.12,1)}.get(n,(.55,.54,.52,1)); b.inputs['Roughness'].default_value=.75; o.data.materials.append(m)
studio(); b=[]
B=bpy.data.objects.new('Buehne',None); bpy.context.scene.collection.objects.link(B)
for o in bpy.data.objects:
    if o.type=='LIGHT' or o.name=='Hohlkehle': o.parent=B
nah=[x for x in a if x.startswith('nah=')]; kw=dict(ziel=(0,0,.93)) 
if nah: q=[float(v) for v in nah[0][4:].split(',')]; kw=dict(ziel=q[:3],abst=q[3],gr=(900,900))
for w in [float(x) for x in a[2:] if not x.startswith('nah')]: B.rotation_euler.z=math.radians(w); bild(HIER+'/aus/%s_%d.jpg'%(a[0],w),w,samples=40,**kw)
