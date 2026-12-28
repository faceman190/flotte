# Schnittmuster: Schnittteile (Coons-Flächen) auf die Schneiderpuppe legen, vernähen, Stoff simulieren
import bpy, numpy as np, math, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from kk_basis import HIER
FORM={}
def formen():
    """Formen aus formen.blend holen (Koerperform bleibt als Kollision in der Szene)"""
    with bpy.data.libraries.load(HIER+'/formen.blend') as (a,b): b.objects=['Koerperform','Rumpfform','Kollision']
    for o in b.objects:
        bpy.context.scene.collection.objects.link(o); o.hide_render=True; o.location=(0,0,0)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    for o in b.objects: FORM[o.name]=o; FORM[o.name[0] if o.name!='Kollision' else 'Koll']=BVHTree.FromObject(o,dg)
def _r(f,o,d):
    h=FORM[f].ray_cast(Vector(o),Vector(d)); 
    if h[0] is None: raise Exception('kein Treffer %s %s'%(o,d))
    return np.array(h[0])
vorn=lambda x,z,f='R': _r(f,(x,-1,z),(0,1,0))
hint=lambda x,z,f='R': _r(f,(x,1,z),(0,-1,0))
seit=lambda y,z,f='R': _r(f,(1,y,z),(-1,0,0))
oben=lambda x,y,f='K': _r(f,(x,y,1.62),(0,0,-1))
def kurve(P,n,g=None):
    """Catmull-Rom durch P, n Punkte gleichmäßig nach Länge"""
    P=np.array(P,float)
    if len(P)==2: return P[0]+(P[1]-P[0])*np.linspace(0,1,n)[:,None]
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); D=[]
    for i in range(1,len(Q)-2):
        p0,p1,p2,p3=Q[i-1:i+3]
        for t in np.linspace(0,1,24,endpoint=False): D.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    D.append(P[-1]); D=np.array(D); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(D,axis=0),axis=1))]; u=np.linspace(0,s[-1],n)
    if g is not None: u=s[-1]*np.array(g)
    return np.stack([np.interp(u,s,D[:,k]) for k in range(3)],1)
def reihe(*teile):
    """Kurvenstücke hintereinander; gemeinsame Endpunkte nur einmal"""
    return np.vstack([teile[0]]+[t[1:] for t in teile[1:]])
def coons(oben,unten,links,rechts):
    m,n=len(links),len(oben); u=np.linspace(0,1,n)[None,:,None]; v=np.linspace(0,1,m)[:,None,None]
    A=(1-v)*oben[None]+v*unten[None]; B=(1-u)*links[:,None]+u*rechts[:,None]
    C=(1-u)*(1-v)*oben[0]+u*(1-v)*oben[-1]+(1-u)*v*unten[0]+u*v*unten[-1]; return A+B-C
def naechst(f,P):
    Q=np.empty_like(P); N=np.empty_like(P)
    for i,p in enumerate(P.reshape(-1,3)):
        q,n,_,_=FORM[f].find_nearest(Vector(p)); Q.reshape(-1,3)[i]=q; N.reshape(-1,3)[i]=n
    return Q,N
def anlegen(G,f,luft,glatt=25,rand=True):
    """Fläche auf die Form legen (Abstand luft: Zahl oder Feld), im Inneren glätten"""
    G=G.copy()
    for k in range(glatt+1):
        Q,N=naechst(f,G); L=luft(Q) if callable(luft) else luft; Z=Q+N*(L[...,None] if isinstance(L,np.ndarray) else L)
        if k==glatt: return Z
        G=Z; I=G[1:-1,1:-1]; G[1:-1,1:-1]=I*.5+.125*(G[:-2,1:-1]+G[2:,1:-1]+G[1:-1,:-2]+G[1:-1,2:])
class Stueck:
    """sammelt Schnittteile; gleiche Punkte werden vernäht"""
    def __init__(s): s.V=[]; s.F=[]; s.UV=[]; s.T=[]; s.K={}; s.idx={}
    def punkt(s,p,ein=True):
        k=tuple(np.round(p/2e-5).astype(int)); 
        for d in ((0,0,0),(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)):
            i=s.idx.get((k[0]+d[0],k[1]+d[1],k[2]+d[2]))
            if i is not None: return i
        s.V.append(p); s.idx[k]=len(s.V)-1; return len(s.V)-1
    def teil(s,G,name,uv0=(0,0),dreh=False,offen=None):
        """Gitter (m,n,3) dazu; liefert die Nummern der Ecken (m,n)"""
        m,n=G.shape[:2]; I=np.array([[s.punkt(G[i,j]) for j in range(n)] for i in range(m)])
        lu=np.zeros((m,n)); lv=np.zeros((m,n))
        lu[:,1:]=np.cumsum(np.linalg.norm(np.diff(G,axis=1),axis=2),1); lv[1:]=np.cumsum(np.linalg.norm(np.diff(G,axis=0),axis=2),0); lu-=lu[:,:1]; lv=np.repeat(lv.mean(1)[:,None],n,1)
        for i in range(m-1):
            for j in range(n-1):
                q=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]
                if dreh: q=q[::-1]
                f=[int(I[a]) for a in q]
                if len(set(f))<3: continue
                if len(set(f))==3:
                    k=[t for t in range(4) if f[t]!=f[t-1]]; f=[f[t] for t in k]; q=[q[t] for t in k]
                s.F.append(f); s.UV.append([(uv0[0]+(lu[a] if not dreh else -lu[a]),uv0[1]-lv[a]) for a in q]); s.T.append(name)
        s.K.setdefault(name,[]).append(I); return I
    def netz(s,name):
        me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in s.V],[],s.F); uv=me.uv_layers.new(name='UVMap')
        a=np.array([c for f in s.UV for c in f],float).ravel(); uv.data.foreach_set('uv',a); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update()
        o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
        namen=sorted(set(s.T)); at=me.attributes.new('teil','INT','FACE'); at.data.foreach_set('value',[namen.index(t) for t in s.T]); o['teile']=namen
        return o
def spiegel(G): return G*np.array([-1,1,1])
def aktiv(o):
    bpy.ops.object.select_all(action='DESELECT'); o.hide_set(False); o.select_set(True); bpy.context.view_layer.objects.active=o
def setze(o,V): o.data.vertices.foreach_set('co',np.asarray(V,float).ravel()); o.data.update()
def lies(o): a=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
def stoff(o,pin,rest=None,bilder=45,masse=.25,steif=12,biege=.4,schwer=1.0,dicke=.003,selbst=True,kollision=('Kollision',),luft=1.0,innen=3,druck=None,guete=7,schub=16):
    """Stoffsimulation; pin: {Ecke:Gewicht}; rest: Punkte der zugeschnittenen (größeren) Form"""
    aktiv(o); s=bpy.context.scene; s.frame_start=1; s.frame_end=bilder; s.frame_set(1); s.gravity=(0,0,-9.81)
    for n in kollision:
        c=bpy.data.objects[n]
        if not any(m.type=='COLLISION' for m in c.modifiers): c.modifiers.new('Koll','COLLISION')
        c.collision.thickness_outer=.0025; c.collision.thickness_inner=.05; c.collision.cloth_friction=8
    g=o.vertex_groups.new(name='pin'); 
    for i,w in pin.items(): g.add([int(i)],float(w),'REPLACE')
    if rest is not None:
        ziel=lies(o); setze(o,rest); o.shape_key_add(name='Zuschnitt'); k=o.shape_key_add(name='Koerper'); k.data.foreach_set('co',np.asarray(ziel,float).ravel())
        for f,w in ((1,0),(schub,1)): k.value=w; k.keyframe_insert('value',frame=f)
    m=o.modifiers.new('Stoff','CLOTH'); c=m.settings; c.quality=guete; c.mass=masse; c.tension_stiffness=steif; c.compression_stiffness=steif; c.shear_stiffness=steif*.4; c.bending_stiffness=biege; c.bending_model='ANGULAR'
    c.tension_damping=8; c.compression_damping=8; c.shear_damping=5; c.bending_damping=.5; c.air_damping=luft; c.vertex_group_mass='pin'; c.pin_stiffness=1; c.effector_weights.gravity=schwer
    if druck: c.use_pressure=True; c.uniform_pressure_force=druck
    k=m.collision_settings; k.collision_quality=innen; k.distance_min=dicke; k.use_self_collision=selbst; k.self_distance_min=dicke*.9; k.self_friction=5
    m.point_cache.frame_start=1; m.point_cache.frame_end=bilder
    import time; t0=time.time()
    for f in range(1,bilder+1):
        s.frame_set(f)
        if f in (3,10) or f%25==0: print('  Bild',f,'%.0f s'%(time.time()-t0),flush=True)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); V=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',V); V=V.reshape(-1,3).copy(); e.to_mesh_clear()
    o.modifiers.remove(m); 
    if o.data.shape_keys: o.data.shape_keys.animation_data_clear(); o.shape_key_clear()
    s.frame_set(1); setze(o,V); return V
def raus(V,f='K',ab=.002):
    """Punkte, die unter der Haut liegen, nach außen schieben"""
    Q,N=naechst(f,V); d=((V-Q)*N).sum(1); nah=np.linalg.norm(V-Q,axis=1)<.06; k=(d<ab)&nah; V=V.copy(); V[k]=Q[k]+N[k]*ab; return V
def nachbarn(o):
    n=len(o.data.vertices); e=np.empty(len(o.data.edges)*2,int); o.data.edges.foreach_get('vertices',e); return e.reshape(-1,2),n
def glaetten(o,V,it,fest=(),k=.5):
    E,n=nachbarn(o); g=np.bincount(E.ravel(),minlength=n)[:,None].clip(1); w=np.ones(n)*k; w[list(fest)]=0
    for _ in range(it):
        S=np.zeros_like(V); np.add.at(S,E[:,0],V[E[:,1]]); np.add.at(S,E[:,1],V[E[:,0]]); V=V+(S/g-V)*w[:,None]
    return V
# ---------- gemeinsame Grundschnitte ----------
ARM=[np.array(p) for p in ((.19,.026,1.436),(.35,.019,1.209),(.478,-.157,1.045))]
def armachse(t):
    """Punkt und Richtung auf der Armachse, t in Metern ab Schulter; Ellbogen gerundet"""
    a,b,c=ARM; L1=np.linalg.norm(b-a); f=lambda s: a+(b-a)*s/L1 if s<L1 else b+(c-b)*(s-L1)/np.linalg.norm(c-b)
    p=sum(f(t+d) for d in (-.05,-.025,0,.025,.05))/5; r=f(t+.05)-f(t-.05); return p,r/np.linalg.norm(r)
ARML=sum(np.linalg.norm(ARM[i+1]-ARM[i]) for i in (0,1))
def aermel(loch,ende,luft,reihen,kopf=.10,ab=0.0):
    """loch: Armlochrunde (k,3), Punkt 0 unter der Achsel, k/2 an der Schulternaht, über vorn. ende: Meter ab Schulter; luft(t in 0..1, w)"""
    k=len(loch); G=np.empty((reihen,k,3)); G[0]=loch; ref=None
    ziel=[]
    for i in range(reihen):
        t=i/(reihen-1); s=kopf*.55+(ende-kopf*.55)*t; c,d=armachse(s)
        u=np.array([0,0,1.])-d*d[2]; u/=np.linalg.norm(u); v=np.cross(d,u)      # u: oben, v: hinten/vorn
        if v[1]>0: v=-v                                                        # v zeigt nach vorn (-y)
        R=[]
        for j in range(k):
            w=2*math.pi*j/k; r=-u*math.cos(w)+v*math.sin(w); h=FORM['K'].ray_cast(Vector(c),Vector(r),.16)
            R.append((np.array(h[0])-c)@r if h[0] is not None else np.nan)
        R=np.array(R); g=np.isfinite(R)&(R<.1)
        if g.sum()>k*.6: x=np.arange(k); R=np.interp(x,np.r_[x[g]-k,x[g],x[g]+k],np.r_[R[g],R[g],R[g]])
        else: R=ziel[-1][3].copy()
        ziel.append((c,u,v,R))
    for i in range(1,reihen):
        c,u,v,R=ziel[i]; t=i/(reihen-1); R=.25*np.roll(R,1)+.5*R+.25*np.roll(R,-1)
        for j in range(k):
            w=2*math.pi*j/k; G[i,j]=c+(-u*math.cos(w)+v*math.sin(w))*(R[j]+luft(t,w))
    nb=max(3,int(reihen*.24)); B=G[nb].copy(); T=(G[nb+2]-G[nb])/2*nb                        # weicher Übergang vom Armloch
    for i in range(1,nb):
        t=i/nb; a=np.cumsum(np.r_[0]); h=(2*t**3-3*t**2+1); g=(-2*t**3+3*t**2); q=(t**3-t**2); G[i]=loch*h+B*g+T*q
    Q,N=naechst('K',G[1:nb]); d=((G[1:nb]-Q)*N).sum(2); f=d<.006; G[1:nb][f]=(Q+N*.006)[f]
    return G
# ---------- eigener Faltenlöser: Stoff mit Übermaß legt sich in Falten (Kantenlängen aus dem Zuschnitt, Biegung, Körper als Abstandsfeld) ----------
_SDF=None
def sdf(P):
    """Abstand zum Körper und Richtung nach außen, trilinear"""
    global _SDF
    if _SDF is None:
        q=np.load(HIER+'/abstand.npz'); D=q['D']; h=float(q['h']); g=np.stack(np.gradient(D,h),-1); _SDF=(np.concatenate([D[...,None],g],-1).astype(np.float32),q['lo'],h)
    F,lo,h=_SDF; u=(P-lo)/h; n=np.array(F.shape[:3]); u=np.clip(u,0,n-1.001); i=u.astype(int); f=(u-i).astype(np.float32); r=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1):
                w=(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2]); r=r+w[:,None]*F[i[:,0]+a,i[:,1]+b,i[:,2]+c]
    N=r[:,1:]; return r[:,0],N/np.linalg.norm(N,axis=1)[:,None].clip(1e-6)
def paare(o):
    """Kanten, Diagonalen und Biegepaare (übernächste Ecken) eines Viereckgitters"""
    me=o.data; E,n=nachbarn(o); F=[tuple(p.vertices) for p in me.polygons]; D=[]; zus={}
    for f in F:
        if len(f)==4: D+=[(f[0],f[2]),(f[1],f[3])]
        for a in range(len(f)): 
            v=f[a]; zus.setdefault(v,set()).add(frozenset((f[a-1],f[(a+1)%len(f)])))
    nb=[[] for _ in range(n)]
    for a,b in E: nb[a].append(b); nb[b].append(a)
    B=[]
    for v in range(n):
        L=nb[v]
        if len(L)==4 or len(L)==3:
            for a in range(len(L)):
                for b in range(a): 
                    if frozenset((L[a],L[b])) not in zus.get(v,()): B.append((L[a],L[b]))
    return E,np.array(D),np.array(B)
def falten(o,P,Z,pin,schritte=60,innen=24,biege=.35,scher=.35,schwer=.6,ab=.004,weit=.03,rausch=.0016,seed=1,nachgiebig=.92,extra=None,zeig=False):
    """P: Lage auf dem Körper, Z: Zuschnitt (Längen), pin: {Ecke:Gewicht}; weit: größter Abstand vom Körper (Zahl oder je Ecke)"""
    import time; t0=time.time(); rng=np.random.default_rng(seed); n=len(P); E,D,B=paare(o)
    I=np.concatenate([E[:,0],D[:,0],B[:,0]]); J=np.concatenate([E[:,1],D[:,1],B[:,1]]); K=np.concatenate([np.ones(len(E)),np.full(len(D),scher),np.full(len(B),biege)])
    L=np.linalg.norm(Z[I]-Z[J],axis=1); nn=np.bincount(I,K,n)+np.bincount(J,K,n); nn=nn.clip(1e-6)
    w=np.zeros(n); w[list(pin)]=list(pin.values()); frei=(1-w)[:,None]
    N=sdf(P)[1]; r=rng.normal(size=n)
    for _ in range(3): r=(r+np.bincount(E[:,0],r[E[:,1]],n)+np.bincount(E[:,1],r[E[:,0]],n))/(1+np.bincount(E.ravel(),minlength=n))
    X=P+N*(r/r.std()*rausch)[:,None]*frei; V=np.zeros_like(X); dt=1/60
    d0,_=sdf(P); W=np.broadcast_to(weit,(n,)).copy(); W=np.maximum(W,d0+.001); A=np.minimum(np.broadcast_to(ab,(n,)),d0-.0002)
    for s in range(schritte):
        alt=X.copy(); V[:,2]-=9.81*schwer*dt; X=X+V*dt*frei
        for k in range(innen):
            d=X[J]-X[I]; l=np.linalg.norm(d,axis=1).clip(1e-9); q=(K*.5*(l-L)/l)[:,None]*d
            G=np.stack([np.bincount(I,q[:,c],n)-np.bincount(J,q[:,c],n) for c in range(3)],1)/nn[:,None]*1.7
            X=X+G*frei
            if k%3==2 or k==innen-1:
                e,M=sdf(X); t=np.where(e<A,A-e,np.where(e>W,(W-e)*.5,0)); X=X+M*t[:,None]*frei
            if extra: X=extra(X)
        X=X*frei+P*(1-frei); V=(X-alt)/dt*nachgiebig*.5; v=np.linalg.norm(V,axis=1); V*=np.minimum(1,.6/v.clip(1e-6))[:,None]
        if zeig and s%20==0: print(s,'%.0f s'%(time.time()-t0),np.abs(l/L-1).mean())
    l=np.linalg.norm(X[I]-X[J],axis=1); print('Falten %s: %.0f s, Längenfehler %.3f'%(o.name,time.time()-t0,np.abs(l/L-1)[:len(E)].mean())); return X
def rauschfeld(P,groesse,seed=0):
    """weiches Zufallsfeld -1..1 im Raum: bricht gleichmäßige Falten"""
    from mathutils import noise; return np.array([noise.noise(Vector(p)/groesse+Vector((seed*7.3,seed*3.1,0))) for p in P])
def unruhe(P,Z,staerke,groesse=.12,seed=0): 
    """Übermaß örtlich unterschiedlich verteilen: Zuschnitt leicht verzerren"""
    return Z+np.stack([rauschfeld(P,groesse,seed+k) for k in range(3)],1)*staerke
def sichern(o,IDX):
    for k,I in IDX.items(): o['ix_'+k]=[int(x) for x in I.ravel()]; o['sh_'+k]=list(I.shape)
    for q in list(bpy.data.objects):
        if q!=o: q.hide_render=True
    bpy.ops.wm.save_as_mainfile(filepath=HIER+'/teil_%s.blend'%o.name)
def laden(name):
    """Teil aus seiner Datei holen: Objekt und Gitter {name: Nummern}"""
    with bpy.data.libraries.load(HIER+'/teil_%s.blend'%name) as (a,b): b.objects=[name]
    o=b.objects[0]; bpy.context.scene.collection.objects.link(o); o.vertex_groups.clear(); return o,{k[3:]:np.array(o[k]).reshape(tuple(o['sh_'+k[3:]])) for k in o.keys() if k.startswith('ix_')}
