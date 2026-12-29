import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
H=ROH;bpy.ops.wm.open_mainfile(filepath=H+(sys.argv[-1]+'.blend' if sys.argv[-1]=='handschuh' else 'haende1.blend'));J,B,par,W=skelett()
o=bpy.data.objects['haende_l'];o.data.uv_layers.active=o.data.uv_layers['UVMap'];o.data.uv_layers['UVMap'].active_render=True
mt=bpy.data.materials.new('haut');mt.use_nodes=True;nt=mt.node_tree;b=nt.nodes['Principled BSDF'];o.data.materials.clear();o.data.materials.append(mt)
def tex(n,nc):
    t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(H+(n.replace('haut','handschuh') if sys.argv[-1]=='handschuh' else n)+'.png');t.image.colorspace_settings.name='Non-Color' if nc else 'sRGB';return t
c=tex('haut_bc',0);nt.links.new(c.outputs[0],b.inputs['Base Color']);r=tex('haut_orm',1);sp=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(r.outputs[0],sp.inputs[0]);nt.links.new(sp.outputs[1],b.inputs['Roughness'])
n=tex('haut_n',1);nm=nt.nodes.new('ShaderNodeNormalMap');nm.uv_map='UVMap';nt.links.new(n.outputs[0],nm.inputs['Color']);nt.links.new(nm.outputs[0],b.inputs['Normal'])
b.inputs['Subsurface Weight'].default_value=0 if sys.argv[-1]=='handschuh' else .25;b.inputs['Subsurface Radius'].default_value=(1,.35,.2);b.inputs['Subsurface Scale'].default_value=.006
me=o.data;V0=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',V0);V0=V0.reshape(-1,3).copy()
gn=[g.name for g in o.vertex_groups]
P=lambda n:B[n].to_translation()
f=(P('middle_01_l')-P('hand_l')).normalized();q=(P('index_01_l')-P('pinky_01_l')).normalized();back=f.cross(q).normalized();back*=1 if back.x>0 else -1
def beugen(k,dk,halb=True):
    M={n:Matrix.Identity(4) for n in ['hand_l','lowerarm_l','lowerarm_twist_01_l','lowerarm_twist_02_l','hand_half_l']}
    def dreh(pa,n,ax,w):
        p=P(n);T=lambda x:pa@Matrix.Translation(p)@Matrix.Rotation(x,4,ax)@Matrix.Translation(-p)
        M[n]=T(w);M[n[:-2]+'_half_l']=T(w/2) if halb else M[n]
    for F in('index','middle','ring','pinky'):
        M[F+'_metacarpal_l']=Matrix.Identity(4);pa=Matrix.Identity(4)
        for i in(1,2,3):
            x=f'{F}_0{i}_l';dr=(P(f'{F}_0{min(i+1,3)}_l')-P(f'{F}_0{min(i,2)}_l')).normalized();dreh(pa,x,dr.cross(back).normalized(),-k[i-1]);pa=M[x]
    pa=Matrix.Identity(4);
    for i in(1,2,3):
        x=f'thumb_0{i}_l';dr=(P(f'thumb_0{min(i+1,3)}_l')-P(f'thumb_0{min(i,2)}_l')).normalized();ax=dr.cross((q*.75+back*.65).normalized()).normalized();dreh(pa,x,ax,-dk[i-1]);pa=M[x]
    A=[np.array(M[n]) for n in gn];V=np.zeros_like(V0)
    for v in me.vertices:
        p=np.append(V0[v.index],1);V[v.index]=sum(g.weight*(A[g.group]@p)[:3] for g in v.groups)
    me.vertices.foreach_set('co',V.ravel());me.update()
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=32;sc.cycles.use_denoising=True;sc.render.resolution_x=sc.render.resolution_y=640
p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices();[setattr(d,'use',True) for d in p.devices];sc.cycles.device='GPU'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.5,.55,.6,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam;cam.data.lens=85
L=bpy.data.objects.new('l',bpy.data.lights.new('l','AREA'));L.data.energy=8;L.data.size=.25;sc.collection.objects.link(L)
ctr=P('middle_01_l')-f*.01
def foto(name,d,ab=.62):
    d=d.normalized();cam.location=ctr+d*ab;cam.rotation_euler=(ctr-cam.location).to_track_quat('-Z','Y').to_euler()
    L.location=ctr+(d+q*1.2-f*.4)*.5;L.rotation_euler=(ctr-L.location).to_track_quat('-Z','Y').to_euler();sc.render.filepath=H+name+'.png';bpy.ops.render.render(write_still=True)
foto('f1',back+q*.2);foto('f2',-back+q*.2)
beugen([1.2,1.45,.8],[.3,.5,.6]);foto('f3',back+q*.3);foto('f4',q+back*.25+f*.2);foto('f5',f+back*.35)
beugen([1.2,1.45,.8],[.3,.5,.6],False);foto('f6',q+back*.25+f*.2)
