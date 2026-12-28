# Grundszene: Körper mit Unteranzug, Hände, Kopf, Haare am Manny-Skelett. Blender: Blick nach -Y, links = +X, Meter.
import bpy, os, math, sys
from mathutils import Vector, Matrix
HIER=os.path.dirname(os.path.abspath(__file__)); R=os.path.abspath(HIER+'/../../..'); G=R+'/asset-src/glb/'
def leer(): bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(p):
    a=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); n=[o for o in bpy.data.objects if o not in a]
    for o in [o for o in n if o.name.startswith('Icosphere')]: n.remove(o); bpy.data.objects.remove(o)
    return n
HAND=('hand_','thumb_','index_','middle_','ring_','pinky_','wrist_')
def nur(o,pred):
    """Flächen löschen, deren Ecken überwiegend an anderen Knochen hängen"""
    ix={g.index:pred(g.name) for g in o.vertex_groups}
    ok=[sum(g.weight for g in v.groups if ix[g.group])>0.5 for v in o.data.vertices]
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if not all(ok[v.index] for v in f.verts)],context='FACES'); bm.to_mesh(o.data); bm.free()
def figur(haare=()):
    """gibt (Armatur, {name: Netz}) zurück; alle Netze am selben Skelett"""
    arm=None; T={}
    def dazu(p,name,wahl=None):
        nonlocal arm
        n=imp(p); a=[o for o in n if o.type=='ARMATURE'][0]
        for o in n:
            if o.type!='MESH': continue
            if wahl and not o.name.lower().startswith(wahl): bpy.data.objects.remove(o); continue
            T[name if name not in T else name+o.name]=o
            if arm:
                for m in o.modifiers:
                    if m.type=='ARMATURE': m.object=arm
                o.parent=arm
        if arm is None: arm=a; a.name='Skelett'
        else: bpy.data.objects.remove(a)
    dazu(G+'gesicht/koerper.glb','koerper'); nur(T['koerper'],lambda n: not n.startswith(HAND))
    dazu(G+'lazy/Koerper2.glb','haende','koerper'); nur(T['haende'],lambda n: n.startswith(HAND))
    dazu(G+'gesicht/kopf_mh.glb','kopf')
    for h in haare: dazu(G+'gesicht/haar_'+h+'.glb','haar_'+h)
    for k,o in T.items(): o.name=k
    return arm,T
def flaeche(name,loc,ziel,gr,w,col=(1,1,1)):
    l=bpy.data.lights.new(name,'AREA'); l.energy=w; l.size=gr; l.color=col; l.shape='DISK'
    o=bpy.data.objects.new(name,l); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(ziel)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def studio(hell=1.0,boden=True):
    s=bpy.context.scene; s.render.engine='CYCLES'
    p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
    for d in p.devices: d.use=d.type=='OPTIX'
    s.cycles.device='GPU'; s.cycles.samples=96; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    w=bpy.data.worlds.new('W'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.052,.058,1); w.node_tree.nodes['Background'].inputs[1].default_value=1.0
    flaeche('Key',(-1.9,-2.8,2.7),(0,0,1.2),1.1,150*hell,(1,.95,.88)); flaeche('Fill',(2.6,-2.3,1.5),(0,0,1.0),1.8,48*hell,(.82,.9,1))
    flaeche('RimL',(1.8,2.2,2.3),(0,0,1.2),.8,130*hell,(.9,.95,1)); flaeche('RimR',(-2.0,1.9,1.7),(0,0,1.1),.8,80*hell,(1,.88,.76))
    if boden:
        bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.name='Hohlkehle'
        import bmesh; bm=bmesh.new(); pr=[(-6,0)]+[(2.0+1.5*math.sin(a),1.5-1.5*math.cos(a)) for a in [i*math.pi/2/16 for i in range(17)]]+[(3.5,7)]
        vs=[[bm.verts.new((x,y,z-.012)) for y,z in pr] for x in (-9,9)]
        for i in range(len(pr)-1): bm.faces.new((vs[0][i],vs[1][i],vs[1][i+1],vs[0][i+1])).smooth=True
        bm.to_mesh(o.data); bm.free(); m=bpy.data.materials.new('Hohlkehle'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(.09,.092,.1,1); b.inputs['Roughness'].default_value=.6; o.data.materials.append(m)
def bild(pfad,winkel=0,ziel=(0,0,.93),abst=5.2,brenn=85,gr=(700,1100),hoehe=None,samples=None):
    """winkel: 0 von vorn, 90 von der linken Seite der Figur (+X), 180 hinten"""
    s=bpy.context.scene; c=s.camera
    if not c: c=bpy.data.objects.new('Kamera',bpy.data.cameras.new('Kamera')); s.collection.objects.link(c); s.camera=c
    a=math.radians(winkel); z=Vector(ziel); c.location=z+Vector((math.sin(a)*abst,-math.cos(a)*abst,(hoehe if hoehe is not None else 0.12))); c.rotation_euler=(z-c.location).to_track_quat('-Z','Y').to_euler(); c.data.lens=brenn; c.data.clip_start=.01
    s.render.resolution_x,s.render.resolution_y=gr; s.render.image_settings.file_format='PNG' if pfad.endswith('png') else 'JPEG'; s.render.image_settings.quality=93; s.render.filepath=pfad
    if samples: s.cycles.samples=samples
    bpy.ops.render.render(write_still=True)
