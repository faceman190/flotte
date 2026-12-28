# Feinteile: Kragen, Knöpfe, Nähte, Paspeln, Manschetten, Schuhe; Stoffe
from kk_schnitt import *
from kk_basis import *
def gn(G):
    """Normalen eines Gitters (m,n,3), nach außen vom Körper"""
    u=np.gradient(G,axis=1); v=np.gradient(G,axis=0); N=np.cross(u,v); N/=np.linalg.norm(N,axis=2)[...,None].clip(1e-9)
    e,M=sdf(G.reshape(-1,3)); s=np.sign((N.reshape(-1,3)*M).sum(1).mean() or 1); return N*s
def bi(G,i,j):
    m,n=G.shape[:2]; i=np.clip(i,0,m-1.0001); j=np.clip(j,0,n-1.0001); a,b=int(i),int(j); f,g=i-a,j-b
    return (G[a,b]*(1-f)*(1-g)+G[a+1,b]*f*(1-g)+G[a,b+1]*(1-f)*g+G[a+1,b+1]*f*g)
def auf(P,ab):
    """Punkte auf festen Abstand zum Körper"""
    P=np.array(P,float); f=P.reshape(-1,3)
    for _ in range(4): d,N=sdf(f); f=f+N*(np.broadcast_to(ab,P.shape[:-1]).ravel()-d)[:,None]
    return f.reshape(P.shape)
TEILE=[]
def obj(name,V,F,mat,UV=None,glatt=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(map(float,v)) for v in V],[],[list(map(int,f)) for f in F]); me.polygons.foreach_set('use_smooth',[glatt]*len(me.polygons))
    if UV is not None: u=me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv',np.array(UV,float).ravel())
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); me.materials.append(mat); TEILE.append(o); return o
def fl(name,G,mat,dicke=0,rund=False,sub=0,offset=1,um=False):
    """Gitter als Fläche; rund: in j-Richtung geschlossen; dicke: Stoffstärke nach außen"""
    m,n=G.shape[:2]; I=np.arange(m*n).reshape(m,n); J=np.concatenate([I,I[:,:1]],1) if rund else I; Gg=np.concatenate([G,G[:,:1]],1) if rund else G
    lu=np.concatenate([np.zeros((m,1)),np.cumsum(np.linalg.norm(np.diff(Gg,axis=1),axis=2),1)],1); lv=np.concatenate([np.zeros((1,Gg.shape[1])),np.cumsum(np.linalg.norm(np.diff(Gg,axis=0),axis=2),0)],0)
    F=[];UV=[]
    N=gn(Gg); q=np.cross(Gg[1:,:-1]-Gg[:-1,:-1],Gg[:-1,1:]-Gg[:-1,:-1]); vor=(q*N[:-1,:-1]).sum()>0
    if um: vor=not vor
    for i in range(m-1):
        for j in range(J.shape[1]-1):
            c=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]; c=c if vor else c[::-1]; F.append([J[a] for a in c]); UV+=[(lu[a],-lv[a]) for a in c]
    o=obj(name,G.reshape(-1,3),F,mat,UV)
    if sub: s=o.modifiers.new('Sub','SUBSURF'); s.levels=s.render_levels=sub
    if dicke: s=o.modifiers.new('Dicke','SOLIDIFY'); s.thickness=dicke; s.offset=offset; s.use_even_offset=False
    return o
def roehre(name,K,r,mat,seiten=8,zu=False,flach=1.0,N=None):
    """Rundschnur entlang K (n,3); flach<1: plattgedrückt entlang N"""
    K=np.array(K,float); n=len(K); T=np.gradient(K,axis=0) if not zu else np.roll(K,-1,0)-np.roll(K,1,0); T/=np.linalg.norm(T,axis=1)[:,None].clip(1e-9)
    if N is None: N=sdf(K)[1]
    N=N-T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None].clip(1e-9); B=np.cross(T,N); r=np.broadcast_to(r,(n,)); V=[]
    for i in range(n):
        for k in range(seiten): a=2*math.pi*k/seiten; V.append(K[i]+(B[i]*math.cos(a)+N[i]*math.sin(a)*flach)*r[i])
    F=[]
    for i in range(n if zu else n-1):
        for k in range(seiten): a,b=i*seiten,(i+1)%n*seiten; F.append((a+k,a+(k+1)%seiten,b+(k+1)%seiten,b+k))
    if not zu: F+=[tuple(range(seiten))[::-1],tuple((n-1)*seiten+k for k in range(seiten))]
    return obj(name,V,F,mat)
def abtasten(K,schritt):
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(K,axis=0),axis=1))]; u=np.arange(schritt/2,s[-1],schritt); return np.stack([np.interp(u,s,K[:,c]) for c in range(3)],1)
def naht(name,K,mat,laenge=.0026,luecke=.0014,r=.00028,hoch=.00015):
    """Steppstiche entlang K"""
    K=np.array(K,float); K=K[np.isfinite(K).all(1)]; P=abtasten(K,laenge+luecke) if len(K)>1 else []
    if len(P)<3: return
    T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None].clip(1e-9); N=sdf(P)[1]; N=N-T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None].clip(1e-9); B=np.cross(T,N); V=[];F=[]
    for p,t,nn,b in zip(P,T,N,B):
        o=len(V)
        for u,h,w in ((-1,-.4,.7),(-.6,.7,1),(.6,.7,1),(1,-.4,.7)):
            c=p+t*u*laenge/2+nn*(h*r+hoch)
            for a in range(5): q=2*math.pi*a/5; V.append(c+(b*math.cos(q)+nn*math.sin(q))*r*w)
        for s in range(3):
            for a in range(5): F.append((o+s*5+a,o+s*5+(a+1)%5,o+s*5+5+(a+1)%5,o+s*5+5+a))
    return obj(name,V,F,mat)
def rahmen(n,hoch=(0,0,1)):
    n=np.array(n,float); n/=np.linalg.norm(n); u=np.array(hoch,float); u=u-n*(u@n); u/=np.linalg.norm(u); return np.cross(u,n),u,n
def dreh(name,p,n,prof,mat,seg=28):
    """Drehkörper: prof = [(radius, höhe)…] entlang der Normalen n"""
    x,u,w=rahmen(n); V=[];F=[]
    for r,h in prof:
        for k in range(seg): a=2*math.pi*k/seg; V.append(np.array(p)+(x*math.cos(a)+u*math.sin(a))*r+w*h)
    for i in range(len(prof)-1):
        for k in range(seg): F.append((i*seg+k,i*seg+(k+1)%seg,(i+1)*seg+(k+1)%seg,(i+1)*seg+k))
    F.append(tuple(range(seg))[::-1]); F.append(tuple((len(prof)-1)*seg+k for k in range(seg))); return obj(name,V,F,mat)
def knopf(name,p,n,r,mat,faden=None):
    h=r*.42; dreh(name,p,n,[(r*.9,0),(r,h*.35),(r*.99,h*.7),(r*.92,h),(r*.8,h*1.0),(r*.7,h*.72),(r*.3,h*.6),(r*.02,h*.6)],mat)
    if faden:
        x,u,w=rahmen(n); q=r*.2; c=np.array(p)+w*h*.62
        for a in (-1,1): K=np.array([c+x*q*a*1+u*q,c+x*q*a*.5+u*q*.5+w*r*.07,c+x*q*a*-.5-u*q*.5+w*r*.07,c-x*q*a-u*q]); roehre(name+'_faden',K,r*.055,faden,5,N=np.repeat(w[None],4,0))
def quader(name,p,n,hoch,masse,mat,rund=.0008,wahl=None):
    """abgerundeter Quader; masse = Breite, Höhe, Dicke"""
    x,u,w=rahmen(n,hoch); bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.name=name; V=lies(o)*np.array(masse)+np.array([0,0,masse[2]/2]); setze(o,np.array(p)+V@np.stack([x,u,w])); o.data.materials.append(mat)
    m=o.modifiers.new('b','BEVEL'); m.width=rund; m.segments=3; m.limit_method='NONE'; o.data.polygons.foreach_set('use_smooth',[True]*6); TEILE.append(o); return o
# ---------- Stoffe ----------
def stoffmat(name,farbe,rauh=.8,glanz=0.0,sheen=.3,metall=0,muster=None,farbe2=None,koernung=.0012,stark=.12,lack=0,licht=None,knitter=.22):
    m=bpy.data.materials.new(name); m.use_nodes=True; T=m.node_tree; N=T.nodes; L=T.links; b=N['Principled BSDF']; I=b.inputs
    I['Base Color'].default_value=(*farbe,1); I['Roughness'].default_value=rauh; I['Metallic'].default_value=metall
    if not metall: I['Sheen Weight'].default_value=sheen; I['Sheen Roughness'].default_value=.45; I['Specular IOR Level'].default_value=.35
    if glanz: I['Anisotropic'].default_value=glanz
    if lack: I['Coat Weight'].default_value=lack; I['Coat Roughness'].default_value=.06
    if licht: I['Emission Color'].default_value=(*licht[:3],1); I['Emission Strength'].default_value=licht[3]
    if metall and not muster:
        n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=90; r=N.new('ShaderNodeMapRange'); r.inputs[3].default_value=max(.05,rauh-.08); r.inputs[4].default_value=rauh+.12; L.new(n.outputs[0],r.inputs[0]); L.new(r.outputs[0],I['Roughness']); return m
    uv=N.new('ShaderNodeUVMap'); 
    def mth(op,a,c=None,v=None):
        q=N.new('ShaderNodeMath'); q.operation=op; L.new(a,q.inputs[0]); 
        if c is not None: L.new(c,q.inputs[1])
        if v is not None: q.inputs[1].default_value=v
        return q.outputs[0]
    sp=N.new('ShaderNodeSeparateXYZ'); L.new(uv.outputs[0],sp.inputs[0]); u,v=sp.outputs[0],sp.outputs[1]; w=2*math.pi/koernung
    if muster=='koeper': g=mth('SINE',mth('MULTIPLY',mth('ADD',u,v),v=w*.7))                                 # Köper: schräge Rippen
    elif muster=='leder':
        n=N.new('ShaderNodeTexVoronoi'); n.inputs['Scale'].default_value=1/koernung; L.new(uv.outputs[0],n.inputs['Vector']); g=n.outputs['Distance']
    else: g=mth('MULTIPLY',mth('SINE',mth('MULTIPLY',u,v=w)),mth('SINE',mth('MULTIPLY',v,v=w)))              # Leinwandbindung
    bu=N.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=stark; bu.inputs['Distance'].default_value=.0004; L.new(g,bu.inputs['Height']); L.new(bu.outputs[0],I['Normal'])
    if sheen>0:                                                                   # feine Knitter
        co=N.new('ShaderNodeTexCoord'); kn=N.new('ShaderNodeTexNoise'); kn.inputs['Scale'].default_value=22; kn.inputs['Detail'].default_value=5; kn.inputs['Roughness'].default_value=.6; L.new(co.outputs['Object'],kn.inputs['Vector']); b2=N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=knitter; b2.inputs['Distance'].default_value=.006; L.new(kn.outputs[0],b2.inputs['Height']); L.new(b2.outputs[0],bu.inputs['Normal'])
    if muster in('karo','fein','streifen'):
        if muster=='karo':       # Rauten Ton in Ton
            k=2*math.pi/.0125; a=mth('ABSOLUTE',mth('SINE',mth('MULTIPLY',mth('ADD',u,mth('MULTIPLY',v,v=.62)),v=k/2))); c=mth('ABSOLUTE',mth('SINE',mth('MULTIPLY',mth('SUBTRACT',u,mth('MULTIPLY',v,v=.62)),v=k/2))); f=mth('LESS_THAN',mth('MINIMUM',a,c),v=.13)
        else: f=mth('LESS_THAN',mth('ABSOLUTE',mth('SINE',mth('MULTIPLY',u,v=math.pi/.011))),v=.10)
        x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=(*farbe,1); x.inputs[7].default_value=(*farbe2,1); L.new(f,x.inputs[0]); L.new(x.outputs[2],I['Base Color'])
        r=N.new('ShaderNodeMapRange'); r.inputs[3].default_value=rauh; r.inputs[4].default_value=max(.25,rauh-.17); L.new(f,r.inputs[0]); L.new(r.outputs[0],I['Roughness'])
    return m
def mats():
    M={}
    M['weiss']=stoffmat('Popeline weiss',(.70,.69,.67),.72,koernung=.0009,stark=.10,sheen=.12)
    M['schwarzhemd']=stoffmat('Popeline schwarz',(.012,.012,.014),.62,koernung=.0009,stark=.14,sheen=.25)
    M['wein']=stoffmat('Weste weinrot',(.095,.005,.012),.80,muster='karo',farbe2=(.135,.009,.019),koernung=.0011,stark=.12)
    M['tuch']=stoffmat('Tuch schwarz',(.009,.009,.0115),.80,muster='koeper',koernung=.0014,stark=.2,sheen=.18)
    M['satin']=stoffmat('Satin schwarz',(.012,.012,.0145),.50,glanz=.4,sheen=.3,knitter=.05,koernung=.0007,stark=.05)
    M['satinwein']=stoffmat('Satin weinrot',(.11,.005,.013),.46,glanz=.4,sheen=.3,knitter=.05,koernung=.0007,stark=.05)
    M['gold']=stoffmat('Gold',(.83,.56,.24),.24,metall=1)
    M['goldschnur']=stoffmat('Goldpaspel',(.62,.40,.15),.38,metall=1)
    M['lack']=stoffmat('Lackleder',(.008,.008,.009),.22,koernung=.002,stark=.05,sheen=0,lack=1)
    M['leder']=stoffmat('Leder cognac',(.17,.062,.022),.48,muster='leder',koernung=.0022,stark=.35,sheen=0)
    M['sohle']=stoffmat('Sohle',(.014,.012,.011),.6,sheen=0)
    M['perlmutt']=stoffmat('Perlmutt',(.78,.77,.74),.22,sheen=0,lack=.6,stark=0)
    M['horn']=stoffmat('Horn schwarz',(.014,.012,.012),.25,sheen=0,lack=.5,stark=0)
    M['garnw']=stoffmat('Garn weiss',(.62,.61,.58),.8); M['garns']=stoffmat('Garn schwarz',(.03,.03,.034),.7); M['garnr']=stoffmat('Garn weinrot',(.17,.014,.024),.7); M['garng']=stoffmat('Garn gold',(.42,.26,.09),.6)
    M['schuerze']=stoffmat('Leinen petrol',(.010,.040,.044),.85,koernung=.0018,stark=.35,sheen=.4)
    M['jacke']=stoffmat('Jackentuch',(.0085,.0085,.011),.80,muster='koeper',koernung=.0013,stark=.22,sheen=.16,knitter=.12)
    M['emaille']=stoffmat('Emaille',(.012,.008,.010),.12,sheen=0,lack=1,stark=0)
    M['schrift']=stoffmat('Schrift',(.9,.62,.28),.3,metall=1)
    M['licht']=stoffmat('Leuchtkante',(.02,.02,.02),.4,licht=(1,.30,.42,2.2))
    return M
