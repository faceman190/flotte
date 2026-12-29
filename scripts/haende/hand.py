import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import bmesh
bpy.ops.wm.read_factory_settings(use_empty=True)
J,B,par,W=skelett();H=ROH
bpy.ops.import_scene.fbx(filepath=MH+r"\body_LOD0.fbx")
o=[o for o in bpy.data.objects if o.type=='MESH'][0];a=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
A=a.data.bones;MW={b.name:a.matrix_world@b.matrix_local for b in A}
def nrm(M): return Matrix.LocRotScale(M.to_translation(),M.to_quaternion(),None)
MW={k:nrm(v) for k,v in MW.items()};BM={k:nrm(v) for k,v in B.items()}
# --- Unterarm abschneiden
o.data.transform(o.matrix_world);o.parent=None;o.matrix_world=Matrix.Identity(4)
for m in list(o.modifiers): o.modifiers.remove(m)
names=[g.name for g in o.vertex_groups]
wr=MW['hand_l'].to_translation();ax=(MW['lowerarm_l'].to_translation()-wr).normalized()
arm=re.compile('^(hand|lowerarm|index|middle|ring|pinky|thumb|wrist)_.*_?l$')
bm=bmesh.new();bm.from_mesh(o.data);dl=bm.verts.layers.deform.verify()
def anteil(v): return sum(w for g,w in v[dl].items() if arm.match(names[g]) and 'toe' not in names[g])
bmesh.ops.delete(bm,geom=[v for v in bm.verts if anteil(v)<.5 or v.co.x<.2 or v.co.z<.8],context='VERTS')
bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=wr+ax*.050,plane_no=ax,clear_outer=True)
# --- Gewichte umrechnen: Hilfsgelenke auf ihr Hauptgelenk, Zwischengelenke bleiben
FIN=[n for n in J if re.match('^(index|middle|ring|pinky|thumb)_',n) and n.endswith('_l')]
HALB={n[:-2]+'_half_l':n for n in FIN if re.search(r'_0[123]_l$',n) and n!='thumb_01_l'};HALB['hand_half_l']='hand_l'
ZIEL=set(FIN)|{'hand_l','lowerarm_l','lowerarm_twist_01_l','lowerarm_twist_02_l'}|set(HALB)
def ziel(n):
    if n.startswith('wrist_'): return 'hand_half_l'
    b=A.get(n)
    while b and b.name not in ZIEL: b=b.parent
    return b.name if b else None
zm=[ziel(n) for n in names]
new={}
for v in bm.verts:
    w={}
    for g,x in v[dl].items():
        if zm[g]: w[zm[g]]=w.get(zm[g],0)+x
    t=sorted(w.items(),key=lambda x:-x[1])[:4];s=sum(x for _,x in t);new[v.index]=[(n,x/s) for n,x in t]
# --- von der Ruhehaltung des MetaHuman in die des Spielskeletts
KIND={};DICK=1.055
for n in FIN+['lowerarm_l']:
    c={'lowerarm_l':'hand_l'}.get(n) or (re.sub(r'metacarpal_l$','01_l',n) if 'metacarpal' in n else re.sub(r'_0(\d)_l$',lambda m:f'_0{int(m[1])+1}_l',n))
    if c in BM and c!=n: KIND[n]=c
def mat(n):
    k=KIND.get(n);sx=DICK
    if k: sx=(BM[k].to_translation()-BM[n].to_translation()).length/(MW[k].to_translation()-MW[n].to_translation()).length
    if n=='hand_l': sx=1.10
    if n.startswith('lowerarm_twist'): sx=mat.arm
    if n=='lowerarm_l': mat.arm=sx
    return BM[n],Matrix.Diagonal((sx,DICK,DICK,1)),MW[n].inverted(),sx
mat.arm=1.03;mat('lowerarm_l')
D={}
for n in ZIEL-set(HALB): b,s,i,sx=mat(n);D[n]=b@s@i;print('SX',n,round(sx,3))
for h,n in HALB.items():
    p=par[n];b0=D[n];rel=D[p].to_quaternion().rotation_difference(D[n].to_quaternion()) if p in D else Quaternion()
    b,s,i,sx=mat(n);Rp=D[p].to_quaternion();Rn=D[n].to_quaternion();q=Rp.slerp(Rn,.5)
    piv=MW[n].to_translation();Zz=BM[n].to_translation();M3=(q@Rn.inverted()).to_matrix().to_4x4()
    D[h]=Matrix.Translation(Zz)@M3@Matrix.Translation(-Zz)@D[n]
for v in bm.verts:
    p=Vector((0,0,0));c=v.co.to_4d()
    for n,x in new[v.index]: p+=x*(D[n]@c).to_3d()
    v.co=p
bm.to_mesh(o.data);bm.free();o.vertex_groups.clear()
for n in sorted(ZIEL): o.vertex_groups.new(name=n)
gi={g.name:g.index for g in o.vertex_groups}
for i,l in new.items():
    for n,x in l: o.vertex_groups[gi[n]].add([i],x,'REPLACE')
for x in list(bpy.data.objects):
    if x is not o: bpy.data.objects.remove(x)
o.name='haende_l';me=o.data
me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
try: bpy.context.view_layer.objects.active=o;bpy.ops.mesh.customdata_custom_splitnormals_clear()
except Exception as e: print(e)
# --- UV
alt=me.uv_layers[0];alt.name='alt';neu=me.uv_layers.new(name='UVMap');me.uv_layers.active=neu;neu.active_render=True
o.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(rotate=True,margin=.006,shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
neu=me.uv_layers['UVMap'];me.uv_layers.active=neu;neu.active_render=True
me.calc_loop_triangles();U=np.zeros(len(me.loops)*2,'f');neu.data.foreach_get('uv',U);U=U.reshape(-1,2)
ar=sum(abs((U[t.loops[1]]-U[t.loops[0]])[0]*(U[t.loops[2]]-U[t.loops[0]])[1]-(U[t.loops[1]]-U[t.loops[0]])[1]*(U[t.loops[2]]-U[t.loops[0]])[0])/2 for t in me.loop_triangles)
FL=sum(t.area for t in me.loop_triangles);json.dump({'dichte':float((ar/FL)**.5)},open(H+'dichte.json','w'))
print('NETZ',len(me.vertices),len(me.loop_triangles),'UV',U.min(0),U.max(0),'Belegung %.2f'%ar,'Flaeche %.4f'%sum(t.area for t in me.loop_triangles))
bpy.ops.wm.save_as_mainfile(filepath=H+'haende1.blend')
# --- backen
mt=bpy.data.materials.new('haut');mt.use_nodes=True;nt=mt.node_tree;b=nt.nodes['Principled BSDF'];me.materials.clear();me.materials.append(mt)
uv=nt.nodes.new('ShaderNodeUVMap');uv.uv_map='alt'
def tex(n,nc):
    t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(MH+'\\textures\\'+n+'.png');t.image.colorspace_settings.name='Non-Color';nt.links.new(uv.outputs[0],t.inputs[0]);return t
c=tex('T_Body_BC_VT',0);n=tex('T_Body_N_VT',1);r=tex('T_Body_SRMF_VT',1)
nm=nt.nodes.new('ShaderNodeNormalMap');nm.uv_map='alt';nt.links.new(n.outputs[0],nm.inputs['Color']);nt.links.new(nm.outputs[0],b.inputs['Normal'])
em=nt.nodes.new('ShaderNodeEmission');out=nt.nodes['Material Output']
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=4;sc.render.bake.margin=24
p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices();[setattr(d,'use',True) for d in p.devices];sc.cycles.device='GPU'
tn=nt.nodes.new('ShaderNodeTexImage');nt.nodes.active=tn
geo=nt.nodes.new('ShaderNodeNewGeometry')
def bake(name,typ,src=None,f=False):
    im=bpy.data.images.new(name,4096,4096,float_buffer=f,is_data=True);im.colorspace_settings.name='Non-Color';tn.image=im
    if src: nt.links.new(src,em.inputs[0]);nt.links.new(em.outputs[0],out.inputs[0])
    else: nt.links.new(b.outputs[0],out.inputs[0])
    bpy.ops.object.bake(type=typ,**({'normal_space':'TANGENT'} if typ=='NORMAL' else {}))
    x=np.empty(4096*4096*4,'f');im.pixels.foreach_get(x);np.save(H+name+'.npy',x.reshape(4096,4096,4)[:,:,:3].astype('f4' if f else 'f2'))
bake('bc','EMIT',c.outputs[0]);bake('srm','EMIT',r.outputs[0]);bake('nor','NORMAL');bake('pos','EMIT',geo.outputs['Position'],True)
print('FERTIG')
