import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *; from kk_schnitt import *
import time
KURZ='krempel' in sys.argv      # hochgekrempelte Ärmel (Bar)
WESTE='weste' in sys.argv      # liegt unter einer Weste eng an
JACKE='jacke' in sys.argv
name='Jacke' if JACKE else 'Hemd_Bar' if KURZ else 'Hemd_Geber' if WESTE else 'Hemd'
leer(); formen(); S=Stueck()
nA,nS,nO=27,46,15        # Reihen Armloch, Seite, Spalten (halbe Breite)
luft=lambda Q: np.interp(Q[...,2],[.9,1.0,1.12,1.25,1.4,1.5,1.6],[.006,.010,.022,.016,.009,.007,.006])
if WESTE: luft=lambda Q: np.full(Q.shape[:-1],.0068)
if KURZ: luft=lambda Q: np.interp(Q[...,2],[.9,1.045,1.075,1.13,1.25,1.4,1.5,1.6],[.0025,.0025,.009,.020,.016,.009,.007,.006])
if JACKE: luft=lambda Q: np.interp(Q[...,2],[.9,1.0,1.1,1.2,1.3,1.4,1.5,1.6],[.016,.017,.021,.020,.017,.0145,.013,.010])
N=oben(.076,.044); SP=oben(.172,.030)
U=seit(.018,1.325); saum=.978 if JACKE else .955
schulter=kurve([N,oben(.12,.040),SP],nO*2-1)
halsV=kurve([N,vorn(.062,1.533),vorn(.036,1.513),vorn(0,1.503)],15); halsH=kurve([N,hint(.05,1.553),hint(0,1.557)],15)
nr=nA+nS-1
mV=reihe(halsV,kurve([vorn(0,z) for z in np.linspace(1.503,saum,9)],nr-14)); mH=reihe(halsH,kurve([hint(0,z) for z in np.linspace(1.557,saum,9)],nr-14))
lochV=kurve([SP,vorn(.160,1.478),vorn(.150,1.43),vorn(.156,1.375),U],nA); lochH=kurve([SP,hint(.166,1.47),hint(.161,1.42),hint(.168,1.365),U],nA)
seite=kurve([U,seit(.004,1.25),seit(-.012,1.15),seit(-.02,1.05),seit(-.02,saum)],nS)
sV=kurve([vorn(0,saum),vorn(.05,saum),vorn(.1,saum),vorn(.14,saum),seit(-.02,saum)],nO*2-1); sH=kurve([hint(0,saum),hint(.05,saum),hint(.1,saum),hint(.14,saum),seit(-.02,saum)],nO*2-1)
V=anlegen(coons(schulter,sV,mV,reihe(lochV,seite)),'R',luft); H=anlegen(coons(schulter,sH,mH,reihe(lochH,seite)),'R',luft)
# Schulter und Seitennaht sind für beide Teile dieselben Punkte
H[0]=V[0]; H[nA-1:,-1]=V[nA-1:,-1]=(V[nA-1:,-1]+H[nA-1:,-1])/2; V[:,0,0]=0; H[:,0,0]=0; V[14:,0,0]=0
H[14:,0,0]=0; V[0:15,0]=anlegen(halsV[:,None].repeat(3,1),'K',.007,0)[:,1]; H[0:15,0]=anlegen(halsH[:,None].repeat(3,1),'K',.007,0)[:,1]; V[14:,0,0]=0; H[14:,0,0]=0; H[0]=V[0]
loch=np.vstack([V[:nA,-1][::-1],H[1:nA-1,-1]])      # unter der Achsel → vorn hoch → Schulter → hinten runter
ende=.345 if KURZ else ARML-.010 if JACKE else ARML-.012
al=lambda t,w: np.interp(t,[0,.15,.4,.6,.8,.93,1],[.014,.016,.017,.022,.019,.013,.007] if not KURZ else [.014,.016,.017,.016,.014,.012,.010])*(1+.15*math.cos(w))+(.0045 if JACKE else 0)
A=aermel(loch,ende,al,74 if not KURZ else 50); A=np.concatenate([A,A[:,:1]],1)
IDX={}
for sp in (0,1):
    f=spiegel if sp else (lambda g:g)
    IDX['V%d'%sp]=S.teil(f(V),'vorn',(2*sp,0),bool(sp)); IDX['H%d'%sp]=S.teil(f(H),'hinten',(1+2*sp,0),not sp); IDX['A%d'%sp]=S.teil(f(A),'aermel',(4+sp,0),bool(sp))
o=S.netz(name); P=lies(o)
print(name,len(P),len(o.data.polygons),'offene Kanten ok')
# Zuschnitt: Ärmel länger und etwas weiter, Rumpf weiter -> Falten
Z=P.copy(); mitte=np.array([0,-.01,0]); rumpf=np.unique(np.r_[IDX['V0'].ravel(),IDX['H0'].ravel(),IDX['V1'].ravel(),IDX['H1'].ravel()])
b=np.interp(P[rumpf,2],[.95,1.0,1.15,1.35,1.5],[1.0,1.03,1.045,1.03,1.0]); Z[rumpf,0]*=b; Z[rumpf,1]=(P[rumpf,1]+.01)*b-.01
for sp in (0,1):
    I=IDX['A%d'%sp][:, :-1]; C=P[I].mean(1); D=np.diff(C,axis=0); C2=C.copy(); L=np.interp(np.linspace(0,1,len(D)),[0,.2,.45,.6,.85,1],[1.02,1.05,1.12,1.17,1.10,1.07] if not KURZ else [1.02,1.05,1.09,1.12,1.10,1.05])
    for i in range(len(D)): C2[i+1]=C2[i]+D[i]*L[i]
    W=np.interp(np.linspace(0,1,len(C)),[0,.1,.5,.9,1],[1.0,1.0,1.0,1.0,1.0])
    Z[I]=C2[:,None]+(P[I]-C[:,None])*W[:,None,None]; 
hb=np.interp(P[rumpf,2],[.955,1.02,1.15,1.3],[.03,.02,.006,0]); Z[rumpf,2]-=hb
pin={}
for sp in (0,1):
    for i in list(IDX['V%d'%sp][:15,0])+list(IDX['H%d'%sp][:15,0]): pin[i]=1
    for r,w in ((-1,1),(-2,1),(-3,.6)):
        for i in IDX['V%d'%sp][r]: pin[i]=w
        for i in IDX['H%d'%sp][r]: pin[i]=w
        for i in IDX['A%d'%sp][r]: pin[i]=w
if JACKE: Z=P+(Z-P)*np.where(np.isin(np.arange(len(P)),rumpf),.35,.42)[:,None]
Z=unruhe(P,Z,.004 if JACKE else .006); wt=np.interp(P[:,2],[.95,1.1,1.2,1.5],[.022,.03,.034,.03])
for sp in (0,1): I=IDX['A%d'%sp]; wt[I[-9:]]=.0095
if WESTE: wt[rumpf]=.0095
if JACKE: wt=np.interp(P[:,2],[.95,1.1,1.2,1.5],[.028,.034,.034,.03])
W=falten(o,P,Z,pin,biege=1.1 if JACKE else .3,ab=.010 if JACKE else .004,schwer=.04,weit=wt)
W=raus(glaetten(o,W,2,list(pin)),ab=.003); print(np.isnan(W).sum()); setze(o,W)
for k,I in IDX.items(): o['ix_'+k]=[int(x) for x in I.ravel()]; o['sh_'+k]=list(I.shape)
for q in list(bpy.data.objects):
    if q!=o: q.hide_render=True; q.hide_viewport=False
bpy.ops.wm.save_as_mainfile(filepath=HIER+'/teil_%s.blend'%name)
