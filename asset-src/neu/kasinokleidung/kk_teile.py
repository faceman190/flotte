# Baugruppen: Kragen, Manschette, Fliege, Hose fertig, Schuhe, Schild
from kk_detail import *
def netz_setzen(o,mat_liste,sub=1,dicke=0.0,offset=1):
    """Grundteil: Stoffe je Schnittteil, geglättet, Stoffstärke"""
    n=list(o['teile']); o.data.materials.clear(); fac=[mat_liste[t] for t in n]; u=[]
    for m in fac:
        if m not in u: u.append(m)
    for m in u: o.data.materials.append(m)
    at=np.empty(len(o.data.polygons),int); o.data.attributes['teil'].data.foreach_get('value',at); o.data.polygons.foreach_set('material_index',[u.index(fac[a]) for a in at])
    o.hide_render=False; o.hide_viewport=False
    if sub: s=o.modifiers.new('Sub','SUBSURF'); s.levels=s.render_levels=sub
    if dicke: s=o.modifiers.new('Dicke','SOLIDIFY'); s.thickness=dicke; s.offset=offset; s.use_even_offset=False
    TEILE.append(o)
def baum(*obs):
    dg=bpy.context.evaluated_depsgraph_get(); return [BVHTree.FromObject(o,dg) for o in obs]
def strahl(B,p,d,weit=3):
    """äußerster Treffer von außen: p Startpunkt, d Richtung nach innen"""
    b=None
    for t in B:
        h=t.ray_cast(Vector(p),Vector(d),weit)
        if h[0] is not None and (b is None or h[3]<b[3]): b=h
    return None if b is None else (np.array(b[0]),np.array(b[1]))
def armrohr(ss,luft,k,w0=0,w1=2*math.pi):
    G=[];alt=None
    for s in ss:
        c,d=armachse(s); u=np.array([0,0,1.])-d*d[2]; u/=np.linalg.norm(u); v=np.cross(d,u); v=-v if v[1]>0 else v; ww=np.linspace(w0,w1,k); R=[]
        for w in ww:
            h=FORM['K'].ray_cast(Vector(c),Vector(-u*math.cos(w)+v*math.sin(w)),.1); R.append((np.array(h[0])-c)@(-u*math.cos(w)+v*math.sin(w)) if h[0] is not None else np.nan)
        R=np.array(R); g=np.isfinite(R)
        if g.sum()<k*.8: R=alt.copy()
        else: R=np.interp(np.arange(k),np.arange(k)[g],R[g])
        for _ in range(3): R[1:-1]=.25*R[:-2]+.5*R[1:-1]+.25*R[2:]
        alt=R; G.append([c+(-u*math.cos(w)+v*math.sin(w))*(r+luft(s,w)) for w,r in zip(ww,R)])
    return np.array(G)
def schneide(o,z,unten=True):
    """Teil unterhalb von z abschneiden (steckt in der Hose)"""
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if max(v.co.z for v in f.verts)<z],context='FACES'); bm.to_mesh(o.data); bm.free()
def umarm(B,s0,s1,ab,k=48,reihen=5,glatt=6):
    """Band um den Ärmel, liegt auf dem Stoff auf (Strahl von außen)"""
    G=[]
    for s in np.linspace(s0,s1,reihen):
        c,d=armachse(s); u=np.array([0,0,1.])-d*d[2]; u/=np.linalg.norm(u); v=np.cross(d,u); R=[];Q=[]
        for a in np.linspace(0,2*math.pi,k,endpoint=False):
            r=u*math.cos(a)+v*math.sin(a); h=None
            for t in B:
                e=t.ray_cast(Vector(c+r*.012),Vector(r),.13)
                if e[0] is not None: h=(np.array(e[0])-c)@r
            R.append(h or np.nan); Q.append(r)
        R=np.array(R); g=np.isfinite(R); R=np.interp(np.arange(k),np.arange(k)[g],R[g],period=k)
        for _ in range(glatt): R=np.maximum(R*.6,.25*np.roll(R,1)+.5*R+.25*np.roll(R,-1))
        G.append(c+np.array(Q)*(R+ab)[:,None])
    return np.array(G)
def band(name,K,breite,mat,dicke=.002,N=None,garn=None,sub=1,spalten=5):
    """flacher Streifen entlang K"""
    K=np.array(K,float); T=np.gradient(K,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=sdf(K)[1] if N is None else np.array(N,float)
    for _ in range(4): N[1:-1]=.25*N[:-2]+.5*N[1:-1]+.25*N[2:]
    N=N-T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]; B=np.cross(T,N); G=np.stack([K+B*breite*q for q in np.linspace(-.5,.5,spalten)],1); fl(name,G,mat,dicke,sub=sub)
    if garn:
        for q in (-.38,.38): naht('Naht_B',K+B*breite*q+N*(dicke+.0002),garn,.003,.002)
    return G,N
def verdeckt(o,f):
    """vom Überteil verdeckte Flächen entfernen (wie im Spiel): f(x,y,z) wahr = weg"""
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[q for q in bm.faces if f(q.calc_center_median())],context='FACES'); bm.to_mesh(o.data); bm.free()
def halb2(G):
    """linke Hälfte (Spalte 0 = vorn, letzte = hinten Mitte) mit Spiegelbild zu einem Gitter"""
    return np.concatenate([G,spiegel(G[:,-2::-1])],1)
def kragen(W,IX,haut,M,mat,garn,ab=.017,spitze=(.052,1.458),umschlag=True,steg=(1.540,1.600),luft=.0065,dicke=.002,offen=0):
    V=W[IX['V0']]; H=W[IX['H0']]; b=np.concatenate([V[14::-1,0],H[1:15,0]]); n=len(b); t=np.linspace(0,1,n); g=t*t*(3-2*t); c=np.array([0,.035,0]); top=[]
    for p,q in zip(b,g):
        a=math.atan2(p[0],-(p[1]-c[1])); z=steg[0]+(steg[1]-steg[0])*q; d=np.array([math.sin(a),-math.cos(a),0]); h=strahl(haut,c+[0,0,z]+d*.3,-d,.3); r=(h[0]-c)@d if h else .09; top.append((a,z,r))
    top=np.array(top); r=top[:,2]
    for _ in range(4): r[1:-1]=.25*r[:-2]+.5*r[1:-1]+.25*r[2:]; r[0]=r[1]; r[-1]=r[-2]
    r=r+luft; o=np.stack([np.sin(top[:,0])*r,c[1]-np.cos(top[:,0])*r,top[:,1]],1); o[0,0]=.002; o[-1,0]=0
    b=b.copy(); b[0,0]=.002; b[-1,0]=0
    bn=sdf(b)[1]; u=b+bn*.001-[0,0,.004]
    St=np.array([u*(1-s)+o*s for s in np.linspace(0,1,7)]); fl('Kragensteg',halb2(St),mat,.0016,sub=1)
    R={'steg':St}
    if umschlag:
        d=o-[0,.035,0]; d[:,2]=0; d/=np.linalg.norm(d,axis=1)[:,None]; k0=o+d*.0012+[0,0,.0016]; k1=o+d*.0046+[0,0,.0006]
        P=auf([[spitze[0],-.13,spitze[1]]],ab)[0]; sch=lambda x,y: np.array(strahl([FORM['K']],(x,y,1.62),(0,0,-1))[0])
        A=kurve([P,*auf([[.078,-.075,1.497],sch(.098,-.005),sch(.103,.045),sch(.085,.085),[.045,.115,1.540],[0,.122,1.543]],ab)],n); A[-1,0]=0
        k1[0]=k1[0]+[.004+offen,0,-.001]; ke=kurve([k1[0],(k1[0]*.5+P*.5)+[.002,-.004,0],P],13); G=coons(k1,A,ke,kurve([k1[-1],(k1[-1]+A[-1])/2+[0,.004,0],A[-1]],13))
        for _ in range(6):
            G[1:-1,1:-1]=G[1:-1,1:-1]*.5+.125*(G[:-2,1:-1]+G[2:,1:-1]+G[1:-1,:-2]+G[1:-1,2:]); e,N=sdf(G.reshape(-1,3)); m=np.repeat(np.interp(np.arange(13),[0,3,12],[.002,.008,ab]),n); G=(G.reshape(-1,3)+N*np.clip(m-e,0,None)[:,None]).reshape(G.shape)
        G=np.concatenate([k0[None],G]); G[:,-1,0]=0; GG=halb2(G); fl('Kragen',GG,mat,dicke,sub=1); R['kragen']=GG
        N=gn(GG); D=GG+N*(dicke+.0001); m,q=GG.shape[:2]; j0=.62; i1=m-1.55
        st=[bi(D,i,j0) for i in np.linspace(2,i1,14)]+[bi(D,i1,j) for j in np.linspace(j0,q-1-j0,150)][1:-1]+[bi(D,i,q-1-j0) for i in np.linspace(i1,2,14)]
        naht('Kragennaht',np.array(st),garn)
    return R
def manschette(A,seite,mat,garn,M,von=ARML-.060,bis=ARML+.010,luft=(.0125,.0105),knopf_mat=None):
    w0=math.pi*1.42; ss=np.linspace(von,bis,9); L=lambda s,w: np.interp(s,[von,bis],luft)+.0022*np.interp((w-w0)/(2*math.pi+.42),[0,.06,.94,1],[0,0,1,1])
    G=armrohr(ss,L,46,w0,w0+2*math.pi+.42); G=spiegel(G) if seite else G; e=np.array([armachse(s)[0] for s in ss]); e=spiegel(e) if seite else e; kn=(G-e[:,None]); kn/=np.linalg.norm(kn,axis=2)[...,None]
    V=np.concatenate([G[:1]-kn[:1]*.004,G,G[-1:]-kn[-1:]*.0022,G[-3:-2]-kn[-3:-2]*.0022]); fl('Manschette',V,mat,0,sub=1)
    N=kn
    for r in (.55,7.45): naht('Naht_M',np.array([bi(G+N*.0002,r,j) for j in np.linspace(1,44.4,60)]),garn)
    naht('Naht_M',np.array([bi(G+N*.0002,r,44.4) for r in np.linspace(.55,7.45,12)]),garn)
    p=bi(G,4,43.2); n=bi(N,4,43.2); n/=np.linalg.norm(n)
    if knopf_mat: dreh('Manschettenknopf',p-n*.0005,n,[(.0062,0),(.0066,.0008),(.0066,.0026),(.0058,.0032),(.0056,.0027),(.0052,.0027),(.0001,.0034)],knopf_mat)
    else: knopf('Knopf_M',p,n,.0052,M['perlmutt'],garn)
    return G
def fliege(p,M,mat,breit=.058):
    """gebundene Fliege: zwei Lagen Flügel mit Raffung und Knoten"""
    p=np.array(p,float)
    for lage,(b,h0,h1,dy,dr) in enumerate(((breit,.0085,.0215,0,0),(breit*.93,.008,.0225,.0065,.04))):
        for s in (-1,1):
            m,n=26,19; G=np.empty((n,m,3)); 
            for i in range(m):
                u=i/(m-1); h=h0+(h1-h0)*min(1,(u/.78))**1.25*(1-.10*max(0,(u-.78)/.22)); x=.004+u*b; dick=.0052*math.sin(math.pi*min(1,.12+u*.9))**.6+.0008
                for j in range(n):
                    v=j/(n-1)*2-1; fa=(math.cos(v*math.pi*2.5)*.0021)*math.exp(-u*3.2); y=-(dick*(1-abs(v)**2.6)+fa)+.010*u*u+dy; G[j,i]=p+np.array([s*x,y,-v*h+s*u*dr*.05-(.003*u*u)])
            fl('Fliege',G if s>0 else G,mat,.0011,sub=1)
            R=np.concatenate([G[:,-1]]); 
    K=[]; n=15
    for i in range(n):                                                            # Knoten
        a=math.pi*2*i/n; K.append([p+np.array([x,-.0045-math.cos(a)*.0068*(1-.25*(x/.008)**2)+.0015,math.sin(a)*.0105*(1-.10*(x/.008)**2)+math.sin(x*900)*.0003]) for x in np.linspace(-.0078,.0078,9)])
    fl('Knoten',np.array(K).transpose(1,0,2),mat,0,rund=True,sub=1)
def hose_fertig(M,mat,streifen=None,garn=None,bund=True,guertel=None):
    o,IX=laden('Hose'); W=lies(o)
    for s in (0,1):
        for k,q,st in (('V',13,.0042),('H',14,.0038)):
            I=IX['%s%d'%(k,s)]; G=W[I]; N=gn(G); a=np.interp(np.arange(len(I)),[8,34,100,len(I)-1],[0,1,1,.8])[:,None]*st       # Bügelfalte
            W[I[:,q]]+=N[:,q]*a; W[I[:,q-1]]+=N[:,q-1]*a*.12; W[I[:,q+1]]+=N[:,q+1]*a*.12
    setze(o,W); netz_setzen(o,{'vorn':mat,'hinten':mat},1,.0016)
    for s in (0,1):
        V=W[IX['V%d'%s]]; H=W[IX['H%d'%s]]; Nv,Nh=gn(V),gn(H)
        if streifen:
            S=np.stack([V[:,-1]*.05+V[:,-2]*.95,V[:,-1]*.5+V[:,-2]*.5,V[:,-1],H[:,-1]*.5+H[:,-2]*.5,H[:,-1]*.05+H[:,-2]*.95],1); N=gn(S); fl('Galon',S[4:-1]+N[4:-1]*.0019,streifen,.0006,sub=1)
        T=[V[r,-3-(0 if r<3 else 0)] for r in range(3)]
        K=np.array([bi(V+Nv*.0021,r,c) for r,c in zip(np.linspace(3,19,24),np.linspace(17.5,23.3,24))]); roehre('Tascheneingriff',K,.0011,mat,6)
        naht('Naht_T',np.array([bi(V+Nv*.0019,r,c) for r,c in zip(np.linspace(3,19,24),np.linspace(16.9,22.7,24))]),garn or M['garns'])
    if bund:
        z=[np.concatenate([W[IX['V0'][r,:-1]],W[IX['H0'][r,::-1]],W[IX['H1'][r,1:-1]],W[IX['V1'][r,:0:-1]]]) for r in range(5)]; z=np.array(z); N=sdf(z.reshape(-1,3))[1].reshape(z.shape); B=np.concatenate([z[:1]+[0,0,.008],z])+np.concatenate([N[:1],N])*.0022
        fl('Bund',B,mat,.0014,rund=True,sub=1)
        if guertel:
            G=B[1:4]+N[0:3]*.0036; G=np.array([G[0]*(1-t)+G[2]*t for t in np.linspace(0,1,5)])-[0,0,.001]; fl('Guertel',G,guertel,.0028,rund=True,sub=1)
            for q in (.3,3.7): naht('Naht_G',np.array([bi(G+N[1]*.0031,q,j) for j in np.linspace(0,G.shape[1]-1.01,260)]),M['garns'],.003,.002)
            p=(G[2,0]); 
            for a in (-1,1): quader('Schnalle',p+[a*.0215,-.0035,0],(0,-1,0),(0,0,1),(.005,.040,.0036),M['gold'],.0012)
            for a in (-1,1): quader('Schnalle',p+[0,-.0035,a*.0175],(0,-1,0),(0,0,1),(.046,.005,.0036),M['gold'],.0012)
            quader('Dorn',p+[.004,-.006,0],(0,-1,0),(0,0,1),(.034,.0036,.0025),M['gold'],.001)
        n=B.shape[1]
        for f in (.10,.27,.40,.60,.73,.90):                                       # Gürtelschlaufen
            j=f*n; R=np.array([[bi(B+np.concatenate([N[:1],N])*(.0085 if guertel else .0032),r,j+d) for d in (-.7,0,.7)] for r in np.linspace(.4,4.4,6)]); fl('Schlaufe',R,mat,.0016,sub=1)
    return o,W,IX
def schuhe(M,mat):
    k=FORM['Koerperform']; 
    for s in (0,1):
        o=k.copy(); o.data=k.data.copy(); o.modifiers.clear(); bpy.context.scene.collection.objects.link(o); o.name='Schuh'; bm=bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z>.125 or (v.co.x<0)!=bool(s)],context='VERTS'); bm.normal_update()
        for _ in range(14): bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bm.normal_update()
        for v in bm.verts: v.co+=v.normal*.0058; v.co.z=max(v.co.z,-.001); v.co.y-=max(0,(-.10-v.co.y))*.22; mx_=.150*(-1 if s else 1); v.co.x+=(mx_-v.co.x)*.20*min(1,max(0,(-.07-v.co.y)/.09))      # Spitze etwas länger
        bm.to_mesh(o.data); bm.free(); o.data.materials.clear(); o.data.materials.append(mat); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); o.hide_render=False; TEILE.append(o)
        P=lies(o); Q=P[P[:,2]<.026]; c=np.array([np.median(Q[:,0]),(Q[:,1].min()+Q[:,1].max())/2]); d=Q[:,:2]-c; a=np.arctan2(d[:,0],-d[:,1]); r=np.linalg.norm(d,axis=1); n=96; A=np.linspace(-math.pi,math.pi,n,endpoint=False); R=np.array([r[np.abs((a-x+math.pi)%(2*math.pi)-math.pi)<.09].max() for x in A])
        for _ in range(5): R=.25*np.roll(R,1)+.5*R+.25*np.roll(R,-1)
        R=R-.009*np.clip((np.abs(A)-2.2)/.6,0,1)
        def ring(e,z): return np.stack([c[0]+np.sin(A)*(R+e),c[1]-np.cos(A)*(R+e),np.full(n,z)],1)
        pr=[(-.022,.0120),(-.004,.0085),(.0004,.0072),(.0018,.0062),(.0019,.0030),(.0008,.0022),(.0012,.0014),(.0008,-.0050),(-.0004,-.0058),(-.05,-.0058)]
        L=np.array([ring(e,z) for e,z in pr]); fl('Sohle',L,M['sohle'],0,rund=True)
        yh=c[1]+(P[:,1].max()-c[1])*.42; H_=[]
        for e,z in ((.0006,-.0050),(.0002,-.0125),(-.0008,-.0135),(-.04,-.0135)):
            q=ring(e,z); g=q[:,1]>=yh; q[~g,0]=np.clip(q[~g,0],q[g,0].min(),q[g,0].max()); q[:,1]=np.maximum(q[:,1],yh); H_.append(q)
        fl('Sohle',np.array(H_),M['sohle'],0,rund=True)
        naht('Naht_S',np.vstack([ring(.0004,.0072),ring(.0004,.0072)[:1]]),M['garns'],.0032,.0018,.0004,.0002)
        B=baum(o)
        def linie(f,n=40):
            K=[]
            for u in np.linspace(-1,1,n):
                x,y=f(u); h=strahl(B,(x,y,.3),(0,0,-1)); 
                if h and h[0][2]>.006: K.append(h[0]+h[1]*.0003)
            return np.array(K)
        v=1 if not s else -1; zy=P[:,1].min(); mx=c[0]+v*.004
        for e in (0,.0035): K=linie(lambda u: (mx+u*.062,zy+.072+e+.012*u*u)); naht('Naht_S',K,M['garns'],.0024,.0014,.0003)
        K=linie(lambda u: (mx+u*.062,zy+.070+.012*u*u)); roehre('Kappe',K,.0007,mat,6)
        for e in ():
            K=linie(lambda u: (c[0]-v*.004+e*(.013+.004*(u+1)),zy+.128+.035*(u+1))); 
            if len(K)>4: naht('Naht_S',K,M['garns'],.0024,.0014,.0003); roehre('Blatt',K-sdf(K)[1]*0,.0008,mat,6)
        for q in range(0):
            y=zy+.136+q*.0125; a=linie(lambda u: (c[0]-v*.004+u*.016,y+.0015*u),13); 
            if len(a)>4: roehre('Senkel',a+[0,0,.0014],.0014,M['tuch'],6)
def schild(p,n,text,M):
    """Namensschild: Emaille im Goldrahmen, feine Leuchtkante"""
    x,u,w=rahmen(n); quader('Schild',p,n,(0,0,1),(.056,.0175,.0026),M['gold'],.0010); quader('Schild_E',np.array(p)+w*.0012,n,(0,0,1),(.0528,.0143,.0018),M['emaille'],.0006)
    quader('Schild_L',np.array(p)+w*.0025-u*.0052,n,(0,0,1),(.046,.0010,.0007),M['licht'],.0002)
    c=bpy.data.curves.new('Name','FONT'); c.body=text; c.size=.0092; c.extrude=.00025; c.align_x='CENTER'; c.align_y='CENTER'; c.space_character=1.18
    o=bpy.data.objects.new('Name',c); bpy.context.scene.collection.objects.link(o); R=Matrix((x,u,w)).transposed().to_4x4(); o.matrix_world=Matrix.Translation(Vector(np.array(p)+w*.0031+u*.0012))@R; aktiv(o); bpy.ops.object.convert(target='MESH'); o=bpy.context.object; o.data.transform(o.matrix_world); o.matrix_world=Matrix(); o.data.materials.append(M['schrift']); TEILE.append(o)
def buehne():
    B=bpy.data.objects.new('Buehne',None); bpy.context.scene.collection.objects.link(B)
    for o in bpy.data.objects:
        if o.type=='LIGHT' or o.name=='Hohlkehle': o.parent=B
    return B
def haarfarbe(T,farbe):
    for k,o in T.items():
        if k.startswith('haar'):
            for m in o.data.materials:
                for n in m.node_tree.nodes:
                    if n.type=='BSDF_PRINCIPLED':
                        for l in list(n.inputs['Base Color'].links): m.node_tree.links.remove(l)
                        n.inputs['Base Color'].default_value=(*farbe,1); n.inputs['Roughness'].default_value=.55
def fertig(name,T):
    gewichte(T); dg=bpy.context.evaluated_depsgraph_get(); print('Dreiecke',sum(sum(len(p.vertices)-2 for p in o.evaluated_get(dg).data.polygons) for o in TEILE))
    for k in ('Koerperform','Rumpfform','Kollision'): bpy.data.objects.remove(bpy.data.objects[k])
    for o in T.values(): o.hide_render=False
    k=T['kopf']; bm=bmesh.new(); bm.from_mesh(k.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<1.512 or (v.co.z<1.55 and abs(v.co.x)>.075)],context='VERTS'); bm.to_mesh(k.data); bm.free()
    k=T['koerper']; bm=bmesh.new(); bm.from_mesh(k.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<1.50 or abs(v.co.x)>.075],context='VERTS'); bm.to_mesh(k.data); bm.free()   # verdeckter Körper weg, wie im Spiel
    bpy.ops.wm.save_as_mainfile(filepath=HIER+'/outfit_%s.blend'%name)
def haut_unterarm(T,s0=.24,s1=None):
    """Unterarm mit Haut (der Körper trägt dort den Anzug), läuft in die Hand über"""
    s1=s1 or ARML-.018; o=T['haende']; dg=bpy.context.evaluated_depsgraph_get(); B=[BVHTree.FromObject(o,dg)]; H=umarm(B,ARML-.024,ARML-.014,0,48,3,2); c,d=armachse(ARML-.019); Rh=np.linalg.norm(H[1]-c,axis=1)
    im=[n.image for m in o.data.materials for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and 'BC' in n.image.name][0]; w,h=im.size; px=np.array(im.pixels[:],dtype=np.float32).reshape(h,w,-1)
    P=lies(o); L=np.empty(len(o.data.loops),int); o.data.loops.foreach_get('vertex_index',L); U=np.empty(len(L)*2); o.data.uv_layers.active.data.foreach_get('uv',U); U=U.reshape(-1,2); m=(np.linalg.norm(P[L]-armachse(ARML-.01)[0],axis=1)<.05); u=U[m]; f=px[(u[:,1]%1*(h-1)).astype(int),(u[:,0]%1*(w-1)).astype(int),:3].mean(0); print('Hautfarbe',f)
    f=np.where(f<=.04045,f/12.92,((f+.055)/1.055)**2.4) if im.colorspace_settings.name=='sRGB' and not im.is_float else f
    G=[]; ss=np.linspace(s0,s1,40); alt=None
    for s in ss:
        c,d=armachse(s); u=np.array([0,0,1.])-d*d[2]; u/=np.linalg.norm(u); v=np.cross(d,u); R=[];Q=[]
        for a in np.linspace(0,2*math.pi,48,endpoint=False):
            r=u*math.cos(a)+v*math.sin(a); e=FORM['K'].ray_cast(Vector(c),Vector(r),.1); R.append((np.array(e[0])-c)@r-.0035 if e[0] is not None else np.nan); Q.append(r)
        R=np.array(R); g=np.isfinite(R); R=np.interp(np.arange(48),np.arange(48)[g],R[g],period=48) if g.sum()>30 else alt
        for _ in range(3): R=.25*np.roll(R,1)+.5*R+.25*np.roll(R,-1)
        alt=R; t=np.clip((s-(s1-.11))/.10,0,1); t=t*t*(3-2*t); G.append(c+np.array(Q)*(R*(1-t)+(Rh+.0004)*t)[:,None])
    G=np.array(G); m=stoffmat('Haut',tuple(float(x) for x in f),.52,sheen=0,muster='leder',koernung=.0012,stark=.10); I=m.node_tree.nodes['Principled BSDF'].inputs; I['Subsurface Weight'].default_value=.12; I['Subsurface Radius'].default_value=(.01,.004,.002)
    for sp in (0,1): fl('Unterarm',spiegel(G) if sp else G,m,0,rund=True,sub=1)
def aufnahe(B,K,ab=.0015,runden=8):
    """Weg auf die Kleidung legen; -> Punkte, Normalen"""
    K=np.array(K,float)
    for r in range(runden+1):
        N=[]
        for i,p in enumerate(K):
            b=None
            for t in B:
                h=t.find_nearest(Vector(p),.2)
                if h[0] is not None and (b is None or h[3]<b[3]): b=h
            n=np.array(b[1]); g=sdf(p[None])[1][0]; n=n if n@g>0 else -n; K[i]=np.array(b[0])+n*ab; N.append(n)
        if r<runden: K[1:-1]=.25*K[:-2]+.5*K[1:-1]+.25*K[2:]
    return K,np.array(N)
def niete(p,n,r,mat): dreh('Niete',np.array(p),n,[(r,0),(r*1.02,r*.18),(r*.86,r*.45),(r*.5,r*.62),(.0001,r*.66)],mat,18)
def rechteck(name,p,n,hoch,b,h,st,mat,d=.0026):
    x,u,w=rahmen(n,hoch); p=np.array(p)
    for a in (-1,1): quader(name,p+x*a*(b-st)/2,n,hoch,(st,h,d),mat,.0007); quader(name,p+u*a*(h-st)/2,n,hoch,(b,st,d),mat,.0007)
def gesicht(T,hexf,form):
    f=[int(hexf[i:i+2],16)/255 for i in (1,3,5)]; haarfarbe(T,tuple((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4) for x in f))
    for o in T.values():
        if o.data.shape_keys:
            for k,v in form.items():
                b=o.data.shape_keys.key_blocks.get('form_'+k)
                if b: b.slider_min=-1; b.value=v
def treff(B,x,z,y,e=0):
    """Strahl von vorn/hinten; am Saum notfalls etwas höher treffen und zurückschieben"""
    for d in (0,.002,.004,.007,.012,.02):
        q=strahl(B,(x,y,z+d),(0,-y,0))
        if q: p=q[0]+q[1]*e; p[2]-=d; return p
def aermelring(W,I,s0,s1,ab,reihen=5,glatt=5):
    """Band um den Ärmel aus den Ringen des Ärmelschnitts: liegt immer außen auf"""
    A=W[I][:,:-1]; rechts=A[...,0].mean()<0; A=A*np.array([-1,1,1]) if rechts else A; k=A.shape[1]; c=A.mean(1); ss=[]
    pos=[(armachse(s)[0]) for s in np.linspace(.05,ARML,400)]; pos=np.array(pos)
    for q in c: ss.append(np.linspace(.05,ARML,400)[np.argmin(np.linalg.norm(pos-q,axis=1))])
    ss=np.maximum.accumulate(np.array(ss))+np.arange(len(ss))*1e-6; G=[]
    for s in np.linspace(s0,s1,reihen):
        r=np.interp(s,ss,np.arange(len(ss))); a=int(min(r,len(A)-2)); X=np.maximum(0,0)+A[a]*(1-(r-a))+A[a+1]*(r-a); m=X.mean(0); d=X-m; R=np.linalg.norm(d,axis=1); d/=R[:,None]
        nah=[np.linalg.norm(A[b]-A[b].mean(0),axis=1) for b in range(max(0,a-1),min(len(A),a+3))]; R=np.max(nah,0)
        for _ in range(glatt): R=np.maximum(R,.25*np.roll(R,1)+.5*R+.25*np.roll(R,-1))
        G.append(m+d*(R+ab)[:,None])
    return np.array(G)*(np.array([-1,1,1]) if rechts else 1)
def gewichte(T):
    for o in TEILE:
        o.vertex_groups.clear()
        if not np.isfinite(lies(o)).all(): print('NaN in',o.name,(~np.isfinite(lies(o))).any(1).sum())
    """Knochengewichte: Grundteile vom Körper (geglättet), Feinteile von dem Stoff darunter, harte Teile starr"""
    from mathutils.interpolate import poly_3d_calc
    import time; t0=time.time(); P=[];F=[];Wn=[];namen=[]
    nr={}
    for k in ('koerper','haende','kopf'):
        o=T[k]; gn_=[g.name for g in o.vertex_groups]
        for g in gn_: nr.setdefault(g,len(nr))
    for k in ('koerper','haende','kopf'):
        o=T[k]; off=len(P); X=lies(o); idx=[nr[g.name] for g in o.vertex_groups]; w=np.zeros((len(X),len(nr)))
        for v in o.data.vertices:
            for g in v.groups: w[v.index,idx[g.group]]=g.weight
        P+=list(X); Wn.append(w); F+=[[off+i for i in f.vertices] for f in o.data.polygons]
    P=np.array(P); Wq=np.concatenate(Wn); Wq/=Wq.sum(1).clip(1e-6)[:,None]; namen=list(nr)
    def holen(t,F,P,Wq,X):
        R=np.empty((len(X),Wq.shape[1]))
        for i,p in enumerate(X):
            h=t.find_nearest(Vector(p)); f=F[h[2]]; g=np.array(poly_3d_calc([Vector(P[a]) for a in f],h[0])); g=np.clip(g,0,None); R[i]=(Wq[f]*g[:,None]).sum(0)/max(g.sum(),1e-6)
        return R
    t=BVHTree.FromPolygons([Vector(p) for p in P],F); GR=('Sohle','Hemd','Hose','Weste','Jacke','Schuerze','Unterarm','Schuh','Kragen','Kragensteg'); st=[];Pg=[];Fg=[];Wg=[]
    starr=('Knopf','Schild','Name','Uhr','Dorn','Schnalle','Schliesse','Niete','Kreuzniete','Manschettenknopf','Fliege','Knoten','Uhrglas','Uhrring')
    def schreiben(o,w):
        w=np.where(w<.004,0,w); w/=w.sum(1).clip(1e-9)[:,None]
        for j in np.nonzero(w.max(0)>0)[0]:
            g=o.vertex_groups.new(name=namen[j]); 
            for i in np.nonzero(w[:,j])[0]: g.add([int(i)],float(w[i,j]),'REPLACE')
    for o in TEILE:
        b=o.name.split('.')[0]
        if b in GR or b.startswith('Hemd_'):
            X=lies(o); w=holen(t,F,P,Wq,X); e=np.empty(len(o.data.edges)*2,int); o.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2); gr=np.bincount(e.ravel(),minlength=len(X)).clip(1)[:,None]
            if b=='Schuerze':                                                     # Rock der Schürze: beide Beine weich mischen, Becken führt
                k=np.clip((1.0-X[:,2])/.18,0,1)*.08; pe=namen.index('pelvis'); w*=(1-k)[:,None]; w[:,pe]+=k
            if b=='Kragensteg' or b=='Kragen': w[:]=0; f=np.clip((X[:,2]-1.50)/.07,0,1); w[:,namen.index('neck_01')]=f*.75; w[:,namen.index('spine_05')]=1-f*.75
            for _ in range({'Schuerze':28,'Hose':10,'Jacke':8}.get(b,6) if b not in('Schuh','Sohle','Kragen','Kragensteg') else 0):
                q=np.zeros_like(w); np.add.at(q,e[:,0],w[e[:,1]]); np.add.at(q,e[:,1],w[e[:,0]]); w=.4*w+.6*q/gr
            schreiben(o,w); off=len(Pg); Pg+=list(X); Fg+=[[off+i for i in f.vertices] for f in o.data.polygons]; Wg.append(w)
    Pg=np.array(Pg); Wg=np.concatenate(Wg); tg=BVHTree.FromPolygons([Vector(p) for p in Pg],Fg)
    for o in TEILE:
        b=o.name.split('.')[0]
        if not(b in GR or b.startswith('Hemd_')):
            X=lies(o)
            if b in starr or b.startswith('Knopf') and 'faden' not in b: w=np.repeat(holen(tg,Fg,Pg,Wg,X.mean(0)[None]),len(X),0)
            elif b.startswith('Schild') or b.startswith('Uhr') and b!='Uhrband': w=np.repeat(holen(tg,Fg,Pg,Wg,X.mean(0)[None]),len(X),0)
            else: w=holen(tg,Fg,Pg,Wg,X)
            schreiben(o,w)
        o.parent=None; m=o.modifiers.new('Knochen','ARMATURE'); m.object=[a for a in bpy.data.objects if a.type=='ARMATURE'][0]; o.modifiers.move(len(o.modifiers)-1,0)
    print('Gewichte %.0f s'%(time.time()-t0))
def pose(datei,arm):
    """Pose eines Spielclips (a_pose.mjs) auf das Skelett legen"""
    import json; D=json.load(open(HIER+'/'+datei)); pv=arm.pose.bones['pelvis'].bone.matrix_local.translation; pm=D['pelvis']; vx=[pm[0]*pv[0]+pm[4]*pv[2]-pm[8]*pv[1]+pm[12]-pv[0], pm[2]*pv[0]+pm[6]*pv[2]-pm[10]*pv[1]+pm[14]+pv[1]]
    for m in D.values(): m[12]-=vx[0]*m[15]; m[14]-=vx[1]*m[15]
    C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1))); A=arm.matrix_world; Ai=A.inverted()
    def rek(b):
        if b.name in D: m=D[b.name]; M=Matrix([[m[c*4+r] for c in range(4)] for r in range(4)]); b.matrix=(Ai@C@M@C.inverted()@A)@b.bone.matrix_local; bpy.context.view_layer.update()
        for c in b.children: rek(c)
    for b in arm.pose.bones:
        if not b.parent: rek(b)
def richte(arm,knochen,ziel):
    """Knochen (samt Kindern) so drehen, dass er zum Punkt bzw. in die Richtung ziel zeigt"""
    b=arm.pose.bones[knochen]; k=[c for c in b.children if 'twist' not in c.name and 'correct' not in c.name and c.name.split('_')[0] in('lowerarm','hand','calf','foot')][0]; d=(k.head-b.head).normalized(); z=Vector(ziel).normalized(); r=d.rotation_difference(z).to_matrix().to_4x4(); h=Matrix.Translation(b.head); b.matrix=h@r@h.inverted()@b.matrix; bpy.context.view_layer.update()
