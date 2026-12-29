import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils.geometry import convex_hull_2d
from mathutils.kdtree import KDTree
H=ROH;J,B,par,W=skelett()
P=lambda n:np.array(B[n].to_translation());h=P('hand_l');u=P('lowerarm_l')-h;u/=np.linalg.norm(u)
b=np.array([.6557,-.1141,.7463]);b-=u*(b@u);b/=np.linalg.norm(b);q=np.cross(u,b)
def koerper(f):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f)
    o=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.vertices));V=np.array([(o.matrix_world@v.co)[:] for v in o.data.vertices]);V=V[(V[:,0]>.2)&(np.linalg.norm(V-h,axis=1)<.16)];return V
K={'a':koerper(H+'gk.glb'),'b':koerper(LAZY+'Koerper1.glb')}
bpy.ops.wm.open_mainfile(filepath=H+'haende1.blend');o=bpy.data.objects['haende_l'];me=o.data
HV=np.array([v.co[:] for v in me.vertices]);gn=[g.name for g in o.vertex_groups]
kd=KDTree(len(HV));[kd.insert(Vector(p),i) for i,p in enumerate(HV)];kd.balance()
def schnitt(V,t,br=.005):
    d=V-h;s=abs(d@u-t)<br;return np.stack([d[s]@b,d[s]@q],1)
NA=72;ang=np.linspace(0,2*np.pi,NA,endpoint=False)
def rad(pts,c):
    ix=convex_hull_2d([Vector(p) for p in pts]);g=np.array([pts[i] for i in ix])-c;r=np.zeros(NA)
    for i,a in enumerate(ang):
        d=np.array([np.cos(a),np.sin(a)])
        for p0,p1 in zip(g,np.roll(g,-1,0)):
            e=p1-p0;m=np.array([[d[0],-e[0]],[d[1],-e[1]]]);D=np.linalg.det(m)
            if abs(D)<1e-12: continue
            s=np.linalg.solve(m,p0)
            if s[0]>0 and -1e-6<=s[1]<=1+1e-6: r[i]=max(r[i],s[0])
    f=np.fft.rfft(r);f[10:]=0;return np.fft.irfft(f,NA)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# Profil: t (mm vom Handgelenk zum Ellbogen), Abstand über der Hülle (mm)
PR=[(50,-4),(56,-1),(57.5,.8),(57,2.4),(55,3.0),(52,2.6),(48,2.3),(43,2.3),(38,2.3),(34.5,2.3),(34,4.2),(33,4.8),(30,5.0),(25,5.0),(20,5.0),(15,4.9),(14,4.3),(13.5,2.4),(11,2.3),(8,2.4),(5.5,2.6),(4,1.9),(4.2,.7),(6,-.8),(10,-3)]
A={}
for key,KV in K.items():
    pos=[];uv=[]
    ln=np.cumsum([0]+[np.hypot(x1[0]-x0[0],x1[1]-x0[1]) for x0,x1 in zip(PR,PR[1:])]);ln=ln/ln[-1]
    for j,(t,e) in enumerate(PR):
        hh=schnitt(HV,t/1e3);c=(hh.max(0)+hh.min(0))/2;r=rad(hh,c)
        k=sm(26,46,t)
        if k>0: rr=rad(np.concatenate([hh,schnitt(KV,t/1e3)]),c);r=r*(1-k)+rr*k
        # Falten im Strick
        fa=0 if 13<t<35 else .35*np.sin(3*ang+t*.22)*np.sin(t*.45)
        if 14<=t<=34 and e>3: r=r+.0009*sm(.9,1.0,np.cos(ang-1.1))*0
        r=r+(e+fa+(1.3*float(sm(24,34,t)) if key=='a' and e>0 else 0))/1e3
        for i in range(NA+1):
            a=ang[i%NA];x=c+r[i%NA]*np.array([np.cos(a),np.sin(a)]);pos.append(h+u*t/1e3+b*x[0]+q*x[1]);uv.append((i/NA,ln[j]))
    pos=np.array(pos);tri=[]
    for j in range(len(PR)-1):
        for i in range(NA):
            p0=j*(NA+1)+i;p1=p0+1;p2=p0+NA+1;p3=p2+1;tri+=[(p0,p2,p1),(p1,p2,p3)]
    tri=np.array(tri);fn=np.cross(pos[tri[:,1]]-pos[tri[:,0]],pos[tri[:,2]]-pos[tri[:,0]])
    m=pos[tri[len(tri)//2]].mean(0)
    aus=fn[len(tri)//2]@((m-h)-u*((m-h)@u))
    if aus<0: tri=tri[:,::-1];fn=-fn
    n=np.zeros_like(pos);[np.add.at(n,tri[:,k],fn) for k in range(3)]
    for j in range(len(PR)): a0=j*(NA+1);s=n[a0]+n[a0+NA];n[a0]=s;n[a0+NA]=s
    n/=np.linalg.norm(n,axis=1)[:,None]
    wv=[]
    for p in pos:
        w={}
        for co,i,d in kd.find_n(Vector(p),8):
            for g in me.vertices[i].groups: w[gn[g.group]]=w.get(gn[g.group],0)+g.weight/(d+.002)
        t=sorted(w.items(),key=lambda x:-x[1])[:4];s=sum(x for _,x in t);wv.append([(a,x/s) for a,x in t])
    A['buendchen_'+key]=dict(pos=pos.tolist(),nor=n.tolist(),uv=uv,tri=tri.ravel().tolist(),w=wv);print('BUND',key,len(pos),len(tri),'PR-v',[round(x,3) for x in ln])
# Hand
uvl=me.uv_layers['UVMap'].data;cn=me.corner_normals;me.calc_loop_triangles();ix={};pos=[];nor=[];uv=[];wv=[];tri=[]
gw=[[(gn[g.group],g.weight) for g in v.groups] for v in me.vertices]
for t in me.loop_triangles:
    for l in t.loops:
        v=me.loops[l].vertex_index;U=uvl[l].uv;k=(v,round(U[0],5),round(U[1],5))
        if k not in ix: ix[k]=len(pos);pos.append(list(HV[v]));nor.append(list(cn[l].vector));uv.append((U[0],U[1]));wv.append(gw[v])
        tri.append(ix[k])
A['haende']=dict(pos=pos,nor=nor,uv=uv,tri=tri,w=wv);print('HAND',len(pos),len(tri)//3)
json.dump(A,open(H+'netze.json','w'))
# --- Textur des Bündchens
X,Y=2048,512;U,V=np.meshgrid((np.arange(X)+.5)/X,(np.arange(Y)+.5)/Y);ln=[0]+list(np.cumsum([np.hypot(b1[0]-a1[0],b1[1]-a1[1]) for a1,b1 in zip(PR,PR[1:])]));L_=ln[-1];mm=V*L_
v_=lambda i:ln[i]
s0,s1=v_(10),v_(17);umf=235.
um=U*umf;rng=np.random.default_rng(3)
strap=sm(s0-.3,s0+.3,mm)*(1-sm(s1-.3,s1+.3,mm))
rip=np.abs(np.sin(np.pi*um/2.94))**.7;masche=.5+.5*np.sin(2*np.pi*(mm/1.05+.35*np.abs(((um/1.47)%1)-.5)*2))
hs=rip*.55+masche*.12*rip
gurt=.10*(np.sin(2*np.pi*um/1.0)*np.sin(2*np.pi*mm/.9))+.05*np.sin(2*np.pi*um/.5)
yr=(mm-s0)/(s1-s0);naht=np.zeros_like(U)
def stich(d,l,per=2.6): return np.exp(-(d/.28)**2)*(np.abs(((l/per)%1)-.5)<.33)
naht=np.maximum(stich((yr-.14)*(s1-s0),um),stich((yr-.86)*(s1-s0),um))
# Klettriegel mit Gummilasche
ue=72.;lb=38.;dx=np.abs(um-ue)-lb/2;dy=np.abs(yr-.5)*(s1-s0)-(s1-s0)*.40;ec=np.hypot(np.maximum(dx+3,0),np.maximum(dy+3,0))-3+np.minimum(np.maximum(dx,dy)+3,0)*0
la=(1-sm(-.35,.35,np.where((dx<-3)&(dy<-3),-3,ec)))*strap
ril=sum(np.exp(-((um-(ue+lb/2-5-2.4*i))/.55)**2) for i in range(4))*(np.abs(yr-.5)<.27)*la
hz=hs*(1-strap)+strap*(.9+gurt*(1-la)-.25*naht*(1-la))+la*(.75+.35*ril)-.4*la*stich((dx+2.2),mm,2.4)*0
rn=rng.standard_normal((Y,X));hz=hz+rn*.015
ppx=X/umf;ppy=Y/L_
gx=np.gradient(hz,axis=1)*ppx;gy=np.gradient(hz,axis=0)*ppy;k=.55;n=np.stack([-gx*k,-gy*k,np.ones_like(gx)],2);n/=np.linalg.norm(n,axis=2)[:,:,None]
col=np.array([.200,.213,.232])[None,None]*(.62+.45*rip+.10*masche)[:,:,None]
cs=np.array([.150,.158,.170])[None,None]*(1+.55*gurt)[:,:,None];cs=cs*(1-naht[:,:,None]*.8)+np.array([.36,.37,.38])*naht[:,:,None]*.8
cl=np.array([.105,.110,.118])[None,None]*(1+.45*ril)[:,:,None]
col=col*(1-strap[:,:,None])+cs*strap[:,:,None];col=col*(1-la[:,:,None])+cl*la[:,:,None]
rand=np.exp(-(np.minimum(abs(mm-s0),abs(mm-s1))/.8)**2);col*=(1-.45*rand)[:,:,None];col*=(1+.05*rn)[:,:,None]
ro=.92*(1-strap)+strap*.80;ro=ro*(1-la)+la*.58;ao=1-.5*rand-.25*(1-rip)*(1-strap)
def sp(nm,x):
    im=bpy.data.images.new(nm,X,Y);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(np.concatenate([np.clip(x,0,1),np.ones((Y,X,1))],2).astype('f4').ravel());im.filepath_raw=H+nm+'.png';im.file_format='PNG';im.save()
sp('bund_bc',col);sp('bund_n',n*.5+.5);sp('bund_orm',np.stack([np.clip(ao,0,1),ro,np.zeros_like(ro)],2))
