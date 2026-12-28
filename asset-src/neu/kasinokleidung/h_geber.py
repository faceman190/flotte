import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_teile import *
leer(); formen(); arm,T=figur(['frisur_zurueckgekaemmt','brauen_dicht']); gesicht(T,'#8a6236',dict(kopf_breite=-.3,nase_laenge=.4)); M=mats(); haut=baum(T['kopf'],T['koerper'])
# ---- Hemd
h,IX=laden('Hemd_Geber'); W=lies(h); netz_setzen(h,{'vorn':M['weiss'],'hinten':M['weiss'],'aermel':M['weiss']},1)
def knopfleiste(W,IX,mat,garn,kn,zeilen,breit=2.3):
    L=np.concatenate([W[IX['V1'][:,3:0:-1]],W[IX['V0'][:,:4]]],1)[14:]; N=gn(L); L=L+N*.0012; S=np.stack([[bi(L,i,3+c) for c in (-breit,-1.2,0,1.2,breit)] for i in range(len(L)) if L[i,3,2]>1.03]); fl('Knopfleiste',S,mat,.0012,sub=1); Ns=gn(S)
    for c in (.35,3.65): naht('Naht_K',np.array([bi(S+Ns*.0014,i,c) for i in np.linspace(.3,len(S)-1.2,90)]),garn)
    for z in zeilen:
        i=np.interp(-z,-S[:,2,2],np.arange(len(S))); p=bi(S+Ns*.0012,i,2); knopf('Knopf',p,bi(Ns,i,2),.0055,kn,garn)
knopfleiste(W,IX,M['weiss'],M['garnw'],M['perlmutt'],(1.44,1.365,1.29))
kragen(W,IX,haut,M,M['weiss'],M['garnw'])
for s in (0,1): manschette(None,s,M['weiss'],M['garnw'],M,knopf_mat=M['gold'])
# Ärmelhalter
Bh=baum(h)
for s in (0,1):
    G=aermelring(W,IX['A%d'%s],.158,.174,.0012); fl('Aermelhalter',G,M['satin'],.0014,rund=True,sub=1)
    for r in (0,4): c=G[r].mean(0); q=G[r]-c; roehre('Halterkante',G[r]+q/np.linalg.norm(q,axis=1)[:,None]*.0010,.0009,M['goldschnur'],6,zu=True,N=q)
schneide(h,1.02)
# ---- Hose, Schuhe
hose_fertig(M,M['tuch'],M['satin']); schuhe(M,M['lack'])
# ---- Weste
w,IX=laden('Weste'); W=lies(w); nV=30
V0,V1,H0,H1=[W[IX[k]] for k in('V0','V1','H0','H1')]; N1=gn(V1); N0=gn(V0)
for j,a in enumerate((.0030,.0024,.0012)): W[IX['V0'][nV:,j]]+=N0[nV:,j]*a*np.clip(np.arange(len(V0)-nV)/3,0,1)[:,None]
W0=W[IX['V0']]
# rechte Hälfte endet unter der linken: Mittelkante der rechten Seite von der linken trennen
setze(w,W); bm=bmesh.new(); bm.from_mesh(w.data); bm.verts.ensure_lookup_table(); lay=bm.faces.layers.int['teil']; mitte=set(int(i) for i in IX['V0'][nV-1:,0]); rechts=set(int(i) for i in IX['V1'][:,1])
ed=[e for e in bm.edges if e.verts[0].index in mitte and e.verts[1].index in mitte]; bmesh.ops.split_edges(bm,edges=ed); bm.verts.ensure_lookup_table()
bm.to_mesh(w.data); bm.free()
netz_setzen(w,{'vorn':M['wein'],'hinten':M['satin']},1,.0026)
n0=len(V0)-nV+1; U=[]
for c in range(4):
    t=c/3; R=[]
    for r in range(nV-1,len(V0)):
        g=min(1,(r-nV+1)/4)**.6; R.append(bi(V1,r,t*1.75*g)+bi(N1,r,t*1.75*g)*.0030*min(1,(r-nV+1)/3))
    U.append(R)
U=np.array(U).transpose(1,0,2); U[:,0]=W0[nV-1:,0]; fl('Untertritt',U,M['wein'],.0026,sub=1)
NU=gn(U)
# Paspel: Halsausschnitt, V, vordere Kante
kr=np.concatenate([V0[nV-1::-1,0],H0[1:12,0]]); kl=spiegel(kr[-2::-1]); P=np.concatenate([kr,kl]); N=sdf(P)[1]; roehre('Paspel',P+N*.0016,.0015,M['goldschnur'],8)
P=U[:,-1]+NU[:,-1]*.0013; roehre('Paspel',np.vstack([U[0,0]+NU[0,0]*.0016,P]),.0014,M['goldschnur'],8)
B=baum(w)
fr=lambda x,z,e=0: (lambda q:q[0]+q[1]*e)(strahl(B,(x,-1,z),(0,1,0))); hi=lambda x,z,e=0: (lambda q:q[0]+q[1]*e)(strahl(B,(x,1,z),(0,-1,0)))
for G in (V0,V1):
    N=gn(G); m,n=G.shape[:2]; D=G+N*.0028
    naht('Naht_W',np.array([bi(D,r,.75) for r in np.linspace(1,nV-2,80)]),M['garnr']); naht('Naht_W',np.array([bi(D,r,n-1.8) for r in np.linspace(1,27,70)]),M['garnr']); naht('Naht_W',np.array([bi(D,m-2.0,c) for c in np.linspace(1,n-1.1,60)]),M['garnr'])
    # Abnäher
    c=n*.46; K=np.array([bi(D,r,c+(r-34)*.02) for r in np.linspace(34,m-3,40)]); roehre('Abnaeher',K-N[34,5]*.0002,.0005,M['wein'],5)
for G in (H0,H1): N=gn(G); naht('Naht_W',np.array([bi(G+N*.0028,r,G.shape[1]-1.8) for r in np.linspace(1,27,70)]),M['garns']); 
for z in (1.272,1.222,1.172,1.122,1.072):
    i=np.interp(-z,-U[:,1,2],np.arange(len(U))); p=bi(U+NU*.0026,i,1.4); knopf('Knopf_W',p,bi(NU,i,1.4),.0078,M['gold'],M['garns'])
# Taschenleisten
for s in (-1,1):
    for (x0,z0,x1,z1,hh) in ((.050,1.088,.122,1.103,.0135),):
        G=np.array([[fr(s*x,zz+q*hh,.0010) for x,zz in zip(np.linspace(x0,x1,15),np.linspace(z0,z1,15))] for q in np.linspace(1,0,5)]); fl('Taschenleiste',G,M['satinwein'],.0022,sub=1); N=gn(G)
        naht('Naht_L',np.array([bi(G+N*.0024,3.6,c) for c in np.linspace(.4,13.6,40)]),M['garnr']); roehre('Schlitz',G[0]+N[0]*.0004+[0,0,.0009],.0009,M['garns'],6)
# Uhrkette vom Knopf zur linken Tasche
i=np.interp(-1.172,-U[:,1,2],np.arange(len(U))); a=bi(U+NU*.006,i,1.4); b=fr(.064,1.1045,.004); K=[]
for t in np.linspace(0,1,60): x=a[0]*(1-t)+b[0]*t; z=a[2]*(1-t)+b[2]*t-.052*4*t*(1-t)*.42; K.append(fr(x,z,.0036 if t<.94 else .0036-(t-.94)*.09))
K=abtasten(np.array(K),.0040); Tt=np.gradient(K,axis=0); Tt/=np.linalg.norm(Tt,axis=1)[:,None]
for q,(p,t) in enumerate(zip(K,Tt)):
    n=np.array([0,-1,0.]); n=n-t*(n@t); n/=np.linalg.norm(n); s=np.cross(t,n); e=n if q%2 else s; c=[p+t*math.cos(g)*.0030+e*math.sin(g)*.0017 for g in np.linspace(0,2*math.pi,12,endpoint=False)]; roehre('Kette',c,.00062,M['gold'],5,zu=True,N=np.repeat(np.cross(t,e)[None],12,0))
# Riegel im Rücken
for s in (-1,1):
    G=np.array([[hi(s*x,1.135+q*.011-.0+0.01*x/.12,.0032) for x in np.linspace(.012 if s>0 else -.02,.128,18)] for q in (1,.5,0,-.5,-1)]); fl('Riegel',G,M['satin'],.0014,sub=1); N=gn(G)
    for r in (.5,3.5): naht('Naht_R',np.array([bi(G+N*.0016,r,c) for c in np.linspace(.4,16.6,50)]),M['garns'])
p=hi(.012,1.137,.0052)
for a_ in (-1,1): quader('Schliesse',p+[a_*.0115,0,0],(0,1,0),(0,0,1),(.0028,.030,.002),M['gold'],.0006); quader('Schliesse',p+[0,0,a_*.0138],(0,1,0),(0,0,1),(.0258,.0028,.002),M['gold'],.0006)
quader('Schliesse',p,(0,1,0),(0,0,1),(.0022,.028,.002),M['gold'],.0006)
fliege((0,-.098,1.513),M,M['satin'])
q=strahl(B,(.098,-1,1.385),(0,1,0)); schild(q[0]+q[1]*.0004,q[1],'MAREK',M)
haut_unterarm(T,ARML-.10); print('Teile',len(TEILE)); 
for o in TEILE: o['kleid']=1
fertig('geber',T)
