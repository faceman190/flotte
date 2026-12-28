import bpy, os, mathutils
R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))
bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(p):
    a=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(R,p)); return [o for o in bpy.data.objects if o not in a]
for p in ['asset-src/glb/gesicht/'+n for n in os.listdir(R+'/asset-src/glb/gesicht') if 'koerper' in n or 'kopf' in n]+['asset-src/glb/lazy/Koerper2.glb','asset-src/glb/lazy/Koerper1.glb','asset-src/glb/lazy/Teil_weste_01.glb']:
    for o in imp(p):
        if o.type=='MESH':
            bb=[o.matrix_world@v.co for v in o.data.vertices]
            lo=[min(c[i] for c in bb) for i in range(3)]; hi=[max(c[i] for c in bb) for i in range(3)]
            print('MESH',p,o.name,len(o.data.vertices),len(o.data.polygons),[round(x,3) for x in lo+hi],[m.name for m in o.data.materials],len(o.vertex_groups),len(o.data.shape_keys.key_blocks) if o.data.shape_keys else 0, o.data.uv_layers.keys())
        elif o.type=='ARMATURE': print('ARM',o.name,len(o.data.bones),[tuple(round(c,3) for c in (o.matrix_world@o.data.bones[b].head_local)) for b in ('pelvis','spine_05','neck_01','head','upperarm_l','lowerarm_l','hand_l','thigh_l','calf_l','foot_l','ball_l') if b in o.data.bones])
