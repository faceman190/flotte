# Schneiderpuppen: glatte Formen, auf die die Schnittteile gelegt werden (formen.blend)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *
import bmesh
leer(); arm,T=figur()
def kopie(o,name):
    n=o.copy(); n.data=o.data.copy(); n.name=name; bpy.context.scene.collection.objects.link(n); n.modifiers.clear(); m=n.matrix_world.copy(); n.parent=None; n.matrix_world=Matrix(); n.data.transform(m); n.data.materials.clear(); return n
def glatt(o,vox,it,raus=0.0):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4)
    ed=[e for e in bm.edges if e.is_boundary]; bmesh.ops.holes_fill(bm,edges=ed,sides=0); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; m=o.modifiers.new('s','LAPLACIANSMOOTH' if 0 else 'SMOOTH'); m.factor=.5; m.iterations=it
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    for p in o.data.polygons: p.use_smooth=True
    print(o.name,len(o.data.vertices))
def zone(o,quelle,pred):
    nur(o,pred)
B=T['koerper']
K=kopie(B,'Koerperform'); glatt(K,.006,6)                      # Kollision und Ärmel, Beine
ARM=('upperarm','lowerarm','hand','thumb','index','middle','ring','pinky','wrist','clavicle_out')
P=kopie(B,'Rumpfform'); 
for g,s in zip(P.vertex_groups,B.vertex_groups): pass
nur(P,lambda n: not n.startswith(ARM)); glatt(P,.007,30)       # Rumpf ohne Arme
for o in list(bpy.data.objects):
    if o not in (K,P): bpy.data.objects.remove(o)
from mathutils.bvhtree import BVHTree
dg=bpy.context.evaluated_depsgraph_get()
for o in (K,P):
    t=BVHTree.FromObject(o,dg); print(o.name)
    for z in (1.56,1.54,1.52,1.50,1.46,1.42,1.38,1.34,1.3,1.25,1.2,1.15,1.1,1.05,1.0,.95,.9,.87,.8,.7,.6,.5,.4,.3,.2,.1):
        r=[]
        for x in (0,.04,.08,.12,.16,.2):
            a=t.ray_cast(Vector((x,-1,z)),Vector((0,1,0)))[0]; b=t.ray_cast(Vector((x,1,z)),Vector((0,-1,0)))[0]; r.append((round(a.y,3),round(b.y,3)) if a and b else '-')
        s=t.ray_cast(Vector((1,0,z)),Vector((-1,0,0)))[0]; print(z,'seite x=%s'%(round(s.x,3) if s else None),r)
bpy.ops.wm.save_as_mainfile(filepath=HIER+'/formen.blend')
studio(); 
K.location.x=.6; P.location.x=-.5
bild(HIER+'/aus/form.jpg',20,samples=24,gr=(1100,900),abst=6)
