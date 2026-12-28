import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *; from kk_schnitt import *
leer(); formen(); S=Stueck()
nV,nK,nO=30,34,14        # Reihen Ausschnitt, Knopfleiste; Spalten
nA=28; nr=nV+nK-1; nS=nr-nA+1
ab=lambda Q: np.interp(Q[...,2],[.95,1.05,1.12,1.2,1.3,1.5],[.013,.015,.020,.018,.0155,.0145])
N=oben(.086,.042); SP=oben(.150,.032); U=seit(.015,1.29)
sch=kurve([N,oben(.12,.040),SP],nO*2-1); zK=1.292
halsV=kurve([N,vorn(.083,1.50),vorn(.066,1.42),vorn(.036,1.345),vorn(0,zK)],nV); halsH=kurve([N,hint(.055,1.542),hint(0,1.545)],12)
spitze=vorn(.052,.952); cfu=vorn(0,.990); eck=seit(-.02,1.0)
mV=reihe(halsV,kurve([vorn(0,z) for z in np.linspace(zK,.990,8)],nK)); mH=reihe(halsH,kurve([hint(0,z) for z in np.linspace(1.545,1.0,9)],nr-11))
lochV=kurve([SP,vorn(.146,1.47),vorn(.138,1.42),vorn(.146,1.35),U],nA); lochH=kurve([SP,hint(.150,1.47),hint(.146,1.42),hint(.152,1.35),U],nA)
seite=kurve([U,seit(.002,1.22),seit(-.012,1.13),seit(-.02,1.05),eck],nS)
sV=reihe(kurve([cfu,vorn(.022,.972),spitze],9),kurve([spitze,vorn(.105,.972),vorn(.142,.988),eck],nO*2-1-8)); sH=kurve([hint(0,1.0),hint(.05,1.0),hint(.1,1.0),hint(.14,1.0),eck],nO*2-1)
V=anlegen(coons(sch,sV,mV,reihe(lochV,seite)),'R',ab,20); H=anlegen(coons(sch,sH,mH,reihe(lochH,seite)),'R',ab,20)
H[0]=V[0]; m=(V[nA-1:,-1]+H[nA-1:,-1])/2; V[nA-1:,-1]=H[nA-1:,-1]=m; V[nV-1:,0,0]=0; H[11:,0,0]=0
IDX={}
for sp in (0,1):
    f=spiegel if sp else (lambda g:g); IDX['V%d'%sp]=S.teil(f(V),'vorn',(2*sp,0),bool(sp)); IDX['H%d'%sp]=S.teil(f(H),'hinten',(1+2*sp,0),not sp)
o=S.netz('Weste'); P=lies(o); print('Weste',len(P),len(o.data.polygons),np.isnan(P).sum())
z=P[:,2]; q=np.interp(z,[.95,1.0,1.1,1.2,1.35],[0,.004,.010,.004,0]); Z=P.copy(); g=np.linspace(.9,1.7,400); f=np.interp(g,[.95,1.02,1.09,1.16,1.25,1.4],[1.0,1.012,1.045,1.035,1.01,1.0]); cum=np.r_[0,np.cumsum(f[:-1]*np.diff(g))]; cum+=1.7-cum[-1]; Z[:,2]=np.interp(z,g,cum); Z[:,:2]*=(1+q)[:,None]
pin={}
for sp in (0,1):
    for i in list(IDX['V%d'%sp][0])+list(IDX['H%d'%sp][:12,0])+list(IDX['V%d'%sp][:nV,0]): pin[i]=1
    for i in list(IDX['V%d'%sp][-1])+list(IDX['H%d'%sp][-1]): pin[i]=.9
    for r in range(nV,nr,1): pin[IDX['V%d'%sp][r,0]]=.5
    for i in list(IDX['V%d'%sp][:nA,-1])+list(IDX['H%d'%sp][:nA,-1]): pin[i]=.7
Z=unruhe(P,Z,.004,.10,3)
W=falten(o,P,Z,pin,biege=.9,schwer=.02,ab=ab(P)-.001,weit=ab(P)+.010); W=glaetten(o,W,2,list(pin)); setze(o,W); print(np.isnan(W).sum()); sichern(o,IDX)
