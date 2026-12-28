# Spielfassung eines Outfits: grobe Netze (Knochengewichte bleiben), Farbe / Rauheit+Metall / Normalen / Schatten aus dem feinen Modell gebacken.
# blender -b --factory-startup -P j_backen.py -- geber|kasse|bar   →  spiel/<name>_<kleid|schuh|haut>.{json,bin}, _c/_n/_orm.png
import bpy,bmesh,sys,os,json,math,time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
N=sys.argv[sys.argv.index('--')+1]; HIER=os.path.dirname(os.path.abspath(__file__)); AUS=HIER+'/spiel/'; t0=time.time()
bpy.ops.wm.open_mainfile(filepath=HIER+'/outfit_%s.blend'%N); S=bpy.context.scene; C=bpy.context
b0=lambda o:o.name.split('.')[0]
WEG=('Schild','Schild_E','Schild_L','Name'); KOERPER=('koerper','haende','kopf')
for o in bpy.data.objects:
    if o.type=='MESH':
        for m in o.modifiers:
            if m.type=='ARMATURE': m.show_viewport=m.show_render=False
        o.hide_render=False; o.hide_set(False)
alle=[o for o in bpy.data.objects if o.type=='MESH' and b0(o) not in KOERPER and not o.name.startswith(('haar','Hohl','Plane')) and len(o.data.polygons)]
schild=[o for o in alle if b0(o)=='Schild'][0]; sx=np.array([schild.matrix_world@v.co for v in schild.data.vertices])
schildE=[o for o in alle if b0(o)=='Schild_E'][0]; ex=np.array([schildE.matrix_world@v.co for v in schildE.data.vertices])
fein=[o for o in alle if b0(o) not in WEG]
# ---- Ziele: Grundteil → Dreiecke; alles andere ist Feinteil und wird auf das nächste Grundteil gebacken
ZIEL={'Hemd_Geber':6200,'Hemd_Bar':5200,'Jacke':7000,'Hose':4200,'Weste':3000,'Schuerze':3200,'Kragen':520,'Kragensteg':240,'Hemdkragen':220,'Manschette':300,'Umschlag':240,'Fliege':170,'Knoten':90,'Bund':260,'Knopfleiste':120,
 'Aermelhalter':160,'Aermelband':160,'Uebertritt':500,'Untertritt':90,'Tasche':190,'Riemen':300,'Taillenriemen':240,'Armband':160,'Uhrband':160,'Uhr':200,'Uhrglas':60,'Satinstreifen':120,'Unterarm':420,'Schuh':900,'Kappe':110,'Sohle':150}
grund=[o for o in fein if b0(o) in ZIEL]
def gruppe(o): b=b0(o); return 'schuh' if b in('Schuh','Kappe','Sohle') else 'haut' if b=='Unterarm' else 'kleid'
def aktiv(*os_):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_: o.select_set(True)
    C.view_layer.objects.active=os_[-1]
dg=C.evaluated_depsgraph_get()
# Feinteile den Grundteilen zuordnen (Mitte zur nächsten Oberfläche; Knöpfe und Nähte liegen auf)
B={g:BVHTree.FromObject(g,dg) for g in grund}; zu={g:[g] for g in grund}
for o in fein:
    if o in zu: continue
    X=np.array([o.matrix_world@v.co for v in o.data.vertices]); X=X[np.linspace(0,len(X)-1,min(len(X),40)).astype(int)]
    best=min(grund,key=lambda g:np.mean([ (B[g].find_nearest(g.matrix_world.inverted()@Vector(p)) or (0,0,0,9))[3] for p in X])); zu[best].append(o)
print("Zuordnung %.0f s"%(time.time()-t0),flush=True)
schuhf=[o for o in fein if gruppe(o)=='schuh']
# ---- grobe Netze
grob={}
for g in grund:
    q=g.copy(); q.data=g.data.copy(); q.name='G_'+g.name; S.collection.objects.link(q)
    for m in list(q.modifiers):
        if m.type!='SUBSURF' : q.modifiers.remove(m)
        else: m.levels=1
    aktiv(q); bpy.ops.object.convert(target='MESH')      # eine Unterteilung übernehmen, dann ausdünnen: Falten bleiben an der richtigen Stelle
    q.data.calc_loop_triangles(); n=len(q.data.loop_triangles); z=ZIEL[b0(g)]
    if n>z: m=q.modifiers.new('D','DECIMATE'); m.ratio=z/n; m.use_collapse_triangulate=True; bpy.ops.object.modifier_apply(modifier='D')
    q.data.materials.clear(); grob[g]=q
    if not q.data.uv_layers or gruppe(g)=='schuh':
        while q.data.uv_layers: q.data.uv_layers.remove(q.data.uv_layers[0])
        q.data.uv_layers.new(name='UV'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.01,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    while len(q.data.uv_layers)>1: q.data.uv_layers.remove(q.data.uv_layers[-1])
    q.data.uv_layers[0].name='UV'; q.data.uv_layers.active=q.data.uv_layers[0]
    # Texelgröße angleichen: UV-Fläche = Fläche in m²
    me=q.data; me.calc_loop_triangles(); uv=np.empty(len(me.loops)*2); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); T=np.array([t.loops[:] for t in me.loop_triangles]); a=uv[T]; fu=abs((a[:,1,0]-a[:,0,0])*(a[:,2,1]-a[:,0,1])-(a[:,2,0]-a[:,0,0])*(a[:,1,1]-a[:,0,1])).sum()/2; fw=sum(t.area for t in me.loop_triangles)
    k=math.sqrt(fw/max(fu,1e-9))*(1.35 if b0(g) in('Weste','Kragen','Fliege','Knoten','Uhr','Uhrglas','Satinstreifen','Uebertritt') else .82 if b0(g)=='Hose' else 1); me.uv_layers[0].data.foreach_set('uv',(uv*k).ravel())
    at=me.attributes.new('bak_nr','INT','FACE'); at.data.foreach_set('value',np.full(len(me.polygons),grund.index(g)))
    for f in me.polygons: f.use_smooth=True
netze={}
for art,gr in (('kleid',2048),('schuh',1024),('haut',512)):
    L=[grob[g] for g in grund if gruppe(g)==art]
    if not L: continue
    aktiv(*L); bpy.ops.object.join(); q=C.view_layer.objects.active; q.name='SPIEL_'+art
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=.0035,shape_method='CONVEX'); bpy.ops.object.mode_set(mode='OBJECT'); q.data.calc_loop_triangles(); netze[art]=(q,gr); print('NETZ',N,art,len(q.data.loop_triangles))
print("UV %.0f s"%(time.time()-t0),flush=True)
# ---- backen
S.render.engine='CYCLES'; p=C.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
for d in p.devices: d.use=d.type=='OPTIX'
S.cycles.device='GPU'; S.cycles.use_denoising=False; S.render.bake.use_selected_to_active=True; S.render.bake.use_clear=False; S.render.bake.margin=5; S.render.bake.margin_type='EXTEND'
mats={m for o in fein for m in o.data.materials if m}; alt={}
def quelle(m,art):      # Farbe bzw. (0, Rauheit, Metall) als Leuchten ausgeben
    T=m.node_tree; Nn=T.nodes; Lk=T.links; bs=[n for n in Nn if n.type=='BSDF_PRINCIPLED'][0]; out=[n for n in Nn if n.type=='OUTPUT_MATERIAL'][0]
    if m not in alt: alt[m]=out.inputs[0].links[0].from_socket
    e=Nn.get('BACK') or Nn.new('ShaderNodeEmission'); e.name='BACK'
    for l in list(e.inputs[0].links): Lk.remove(l)
    if art=='n': Lk.new(alt[m],out.inputs[0]); return
    def ein(i,ziel):
        if i.links: Lk.new(i.links[0].from_socket,ziel)
        elif ziel.type=='RGBA': v=i.default_value; ziel.default_value=(v,v,v,1) if isinstance(v,float) else tuple(v)
        else: ziel.default_value=i.default_value
    if art=='c':
        em=bs.inputs['Emission Strength'].default_value
        ein(bs.inputs['Emission Color'] if em>0 and 'Leucht' in m.name else bs.inputs['Base Color'],e.inputs[0])
    else:
        k=Nn.get('BACKK') or Nn.new('ShaderNodeCombineColor'); k.name='BACKK'; k.inputs[0].default_value=1
        ein(bs.inputs['Roughness'],k.inputs[1]); ein(bs.inputs['Metallic'],k.inputs[2]); Lk.new(k.outputs[0],e.inputs[0])
    Lk.new(e.outputs[0],out.inputs[0])
bilder={}
for art,(q,gr) in netze.items():
    m=bpy.data.materials.new('Ziel_'+art); m.use_nodes=True; tn=m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active=tn; tn.select=True; q.data.materials.clear(); q.data.materials.append(m)
    for k in ('c','orm','n','ao'):
        im=bpy.data.images.new('%s_%s_%s'%(N,art,k),gr,gr,alpha=False,float_buffer=False,is_data=k!='c'); im.generated_color=(0,0,0,1) if k!='n' else (.5,.5,1,1); im.colorspace_settings.name='sRGB' if k=='c' else 'Non-Color'; bilder[art,k]=(im,tn)
for o in bpy.data.objects:
    if o.type=='MESH': o.hide_render=True
# Teile einzeln ausschneiden
def schnitt(q,nr):
    w=q.copy(); w.data=q.data.copy(); S.collection.objects.link(w); bm=bmesh.new(); bm.from_mesh(w.data); la=bm.faces.layers.int['bak_nr']; bmesh.ops.delete(bm,geom=[f for f in bm.faces if f[la]!=nr],context='FACES'); bm.to_mesh(w.data); bm.free(); return w
TS={}
for i,g in enumerate(grund): TS[g]=schnitt(netze[gruppe(g)][0],i); print(g.name,len(TS[g].data.polygons),[o.name for o in zu[g]][1:9])
FEIN={}
dg=C.evaluated_depsgraph_get()
for g in grund:
    H=[]
    for o in zu[g]:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); H.append((me,o.matrix_world.copy()))
    L=[]
    for me,mw in H:
        while len(me.uv_layers)>1: me.uv_layers.remove(me.uv_layers[-1])
        if me.uv_layers: me.uv_layers[0].name='UV'
        q=bpy.data.objects.new('F',me); q.matrix_world=mw; L.append(q)
    FEIN[g]=L
for o in list(S.collection.all_objects):
    for c in list(o.users_collection): c.objects.unlink(o)
for g in grund:
    for q in FEIN[g]: S.collection.objects.link(q)
    aktiv(*FEIN[g])
    if len(FEIN[g])>1: bpy.ops.object.join()
    q=C.view_layer.objects.active; q.name='FEIN_'+g.name; FEIN[g]=q; S.collection.objects.unlink(q)
print('Fein %.0f s'%(time.time()-t0),flush=True)
for k in ('c','orm','n'):
    for m in mats: quelle(m,k)
    S.cycles.samples=6 if k!='n' else 10
    for g in grund:
        if not len(TS[g].data.polygons): continue
        art=gruppe(g); w=TS[g]; im,tn=bilder[art,k]; tn.image=im; H=[FEIN[g]]
        for o in H+[w]: S.collection.objects.link(o); o.hide_render=False
        aktiv(*H,w); d=.012 if b0(g) in('Riemen','Taillenriemen','Uhr','Tasche') else .007
        bpy.ops.object.bake(type='NORMAL' if k=='n' else 'EMIT',use_selected_to_active=True,cage_extrusion=d,max_ray_distance=d*2.6,margin=5,use_clear=False)
        for o in H+[w]: S.collection.objects.unlink(o)
    print(k,'%.0f s'%(time.time()-t0),flush=True)
print('Karten %.0f s'%(time.time()-t0))
# Schatten in den Falten: die groben Netze untereinander samt Körper
for m in mats: quelle(m,'n')
for o in [o for o in bpy.data.objects if o.type=='MESH' and (b0(o) in KOERPER or o.name in('SPIEL_kleid','SPIEL_schuh','SPIEL_haut'))]: S.collection.objects.link(o); o.hide_render=False
S.world=S.world or bpy.data.worlds.new('W'); S.world.light_settings.distance=.16; S.cycles.samples=96
for art,(q,gr) in netze.items():
    if art=='haut': continue
    im,tn=bilder[art,'ao']; tn.image=im; aktiv(q); bpy.ops.object.bake(type='AO',use_selected_to_active=False,margin=5,use_clear=True)
for (art,k),(im,tn) in bilder.items():
    if art=='haut' and k=='ao': continue
    im.filepath_raw=AUS+im.name+'.png'; im.file_format='PNG'; im.save()
# ---- Netze ausgeben: Ecken aufgelöst nach Punkt+UV+Normale, vier Knochen je Ecke
for art,(q,gr) in netze.items():
    me=q.data; me.calc_loop_triangles(); nl=len(me.loops); vi=np.empty(nl,int); me.loops.foreach_get('vertex_index',vi); co=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    Mw=np.array(q.matrix_world); co=co@Mw[:3,:3].T+Mw[:3,3]; no=np.empty(nl*3); me.corner_normals.foreach_get('vector',no); no=no.reshape(-1,3); uv=np.empty(nl*2); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
    gn=[g.name for g in q.vertex_groups]; J=np.zeros((len(co),4),int); W=np.zeros((len(co),4))
    for v in me.vertices:
        gs=sorted(((g.weight,g.group) for g in v.groups if g.weight>.003),reverse=True)[:4]
        for i,(w,g) in enumerate(gs): J[v.index,i]=g; W[v.index,i]=w
    if (W.sum(1)<=0).any(): print('OHNE GEWICHT',art,(W.sum(1)<=0).sum())
    W/=W.sum(1).clip(1e-9)[:,None]
    key=np.concatenate([vi[:,None],np.round(uv*1e5),np.round(no*200)],1).astype(int); u,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    P=co[vi[ix]][:,[0,2,1]]*[1,1,-1]; Nn=no[ix][:,[0,2,1]]*[1,1,-1]; Uv=uv[ix]*[1,-1]+[0,1]; T=inv[np.array([t.loops[:] for t in me.loop_triangles])]
    d=[P.astype('<f4'),Nn.astype('<f4'),Uv.astype('<f4'),J[vi[ix]].astype('<u2'),W[vi[ix]].astype('<f4'),T.astype('<u4')]
    open(AUS+N+'_'+art+'.bin','wb').write(b''.join(x.tobytes() for x in d)); json.dump({'n':len(ix),'t':len(T),'knochen':gn},open(AUS+N+'_'+art+'.json','w'))
c=sx.mean(0); n=ex.mean(0)-c; n/=np.linalg.norm(n); json.dump({'p':[float(x) for x in(c[0],c[2],-c[1])],'n':[float(x) for x in(n[0],n[2],-n[1])]},open(AUS+N+'_schild.json','w'))
print('FERTIG',N,'%.0f s'%(time.time()-t0))
