# Ort und Richtung des Namensschilds aus den drei Outfits: blender -b --factory-startup -P i_schild.py
import bpy,os,json,numpy as np
HIER=os.path.dirname(os.path.abspath(__file__))
for N in('geber','kasse','bar'):
    bpy.ops.wm.open_mainfile(filepath=HIER+'/outfit_%s.blend'%N); b0=lambda o:o.name.split('.')[0]
    f=lambda n:np.array([list(o.matrix_world@v.co) for o in [o for o in bpy.data.objects if o.type=='MESH' and b0(o)==n][:1] for v in o.data.vertices])
    sx,ex=f('Schild'),f('Schild_E'); c=sx.mean(0); n=ex.mean(0)-c; n/=np.linalg.norm(n); print(N,c,n,sx.max(0)-sx.min(0))
    json.dump({'p':[float(x) for x in(c[0],c[2],-c[1])],'n':[float(x) for x in(n[0],n[2],-n[1])]},open(HIER+'/spiel/'+N+'_schild.json','w'))
