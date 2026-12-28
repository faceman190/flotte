import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *; from kk_schnitt import *
import time
leer(); formen(); S=Stueck(); K=FORM['K']
nF,nB=25,27; rC=26; nR=118; zW,zC,zS=1.045,.838,.048
def achse(z): return np.array([np.interp(z,[.05,.503,.84],[.146,.123,.104]),np.interp(z,[.05,.3,.503,.84],[.012,.022,-.018,-.034]),z])
C=np.array([0,-.022,zC])
def ring(z,n,a0,a1):
    c=achse(z); R=[]
    for a in np.linspace(a0,a1,n):
        d=(-math.cos(a),-math.sin(a),0); h=K.ray_cast(Vector(c),Vector(d),.2); R.append(np.linalg.norm(np.array(h[0])-c) if h[0] is not None else .06)
    R=np.array(R); e=np.interp(z,[.05,.3,.5,.65,.84],[.008,.010,.012,.011,.009]); des=np.interp(z,[.05,.3,.5,.62,.84],[.078,.079,.083,.080,.05]); R=R+e; k=.012; R=k*np.log(np.exp(R/k)+np.exp(des/k))-.0025 if z<.75 else np.maximum(R,des)
    A=np.linspace(a0,a1,n); return np.stack([c[0]-np.cos(A)*R,c[1]-np.sin(A)*R,np.full(n,z)],1)
ZL=np.linspace(zC,zS,nR-rC+1); 
F=np.array([ring(z,nF,0,math.pi) for z in ZL]); B=np.array([ring(z,nB,2*math.pi,math.pi) for z in ZL])
# Innennaht läuft vom Schritt weich ans Bein
for G in (F,B):
    n=G.shape[1]
    for i in range(16):
        g=(1-i/16)**2
        zi=C+np.array([0,0,ZL[i]-zC]); d=zi-G[i,0]; G[i]+=d*g*np.interp(np.arange(n),[0,n*.45],[1,0])[:,None]**1.5
F[:,0]=B[:,0]; F[:,-1]=B[:,-1]
for G in (F,B): G[:,:,0]=np.maximum(G[:,:,0],.0015*(np.arange(len(G))>0)[:,None])
vK=kurve([vorn(0,zW),vorn(0,1.0),vorn(0,.95),vorn(0,.90),(0,-.098,.855),C],rC+1); po=lambda z: np.array([0,hint(.045,z)[1]-.004,z])
hK=kurve([hint(0,zW),po(1.0),po(.95),po(.91),(0,.058,.866),C],rC+1)
naht=kurve([seit(-.02,zW),seit(-.025,1.0),seit(-.03,.95),seit(-.03,.9),F[0,-1]],rC+1)
luft=lambda Q: np.interp(Q[...,2],[.84,.92,1.0,1.045],[.009,.009,.006,.004])
bV=kurve([vorn(0,zW),vorn(.05,zW),vorn(.1,zW),vorn(.135,zW),seit(-.02,zW)],nF); bH=kurve([hint(0,zW),hint(.05,zW),hint(.1,zW),hint(.13,zW),seit(-.02,zW)],nB)
oV=anlegen(coons(bV,F[0],vK,naht),'K',luft,12); oH=anlegen(coons(bH,B[0],hK,naht),'K',luft,12)
Qh,Nh=naechst('K',hK); 
oV[-1]=F[0]; oH[-1]=B[0]; oV[:,0,0]=0; oH[:,0,0]=0; oH[1:,0,1]=np.maximum(oH[1:,0,1],hK[1:,1]+.006); m=(oV[:,-1]+oH[:,-1])/2; oV[:,-1]=oH[:,-1]=m
# Gesäß: Stoff spannt über die Mitte
for i in range(1,rC):
    for j in range(1,8): oH[i,j,1]=max(oH[i,j,1],oH[i,8,1]*(j/8)+oH[i,0,1]*(1-j/8))
V=np.concatenate([oV,F[1:]]); H=np.concatenate([oH,B[1:]])
# Anzughose: vorn flach über den Schritt, hinten fällt der Stoff gerade vom Gesäß
for i in range(1,rC+14):
    yc=V[min(i,rC-7),0,1]; x=V[i,:,0]; t=np.clip(x/.125,0,1); t=t*t*(3-2*t); k=np.interp(i,[0,4,rC,rC+14],[0,1,1,0]); y=V[i,:,1]; ziel=np.minimum(y,yc*(1-t)+y*t)
    r=np.clip(np.arange(nF)/5,0,1) if i>rC-7 else 1; V[i,:,1]=y+(ziel-y)*k*r
def fall(G,sg,i0,st):
    for j in range(2,G.shape[1]-1):
        y=G[i0,j,1]; ye=G[-1,j,1]; z0=G[i0,j,2]; w=math.sin(math.pi*min(1,j/(G.shape[1]-1)))**.7
        for i in range(i0,len(G)-1):
            u=(z0-G[i,j,2])/(z0-zS); l=y+(ye-y)*u; d=max(0,(l-G[i,j,1])*sg); G[i,j,1]+=sg*d*st*w
fall(H,1,15,.75); fall(V,-1,20,.45)
for G in (V,H):
    for _ in range(6): G[3:-2,1:-1]=G[3:-2,1:-1]*.5+.125*(G[2:-3,1:-1]+G[4:-1,1:-1]+G[3:-2,:-2]+G[3:-2,2:])
IDX={}
for sp in (0,1):
    f=spiegel if sp else (lambda g:g); IDX['V%d'%sp]=S.teil(f(V),'vorn',(2*sp,0),bool(sp)); IDX['H%d'%sp]=S.teil(f(H),'hinten',(1+2*sp,0),not sp)
o=S.netz('Hose'); P=lies(o); print('Hose',len(P),len(o.data.polygons),np.isnan(P).sum())
Z=P.copy(); z=P[:,2]; L=np.interp(z,[.0,.2,.35,.48,.56,.7,.84],[1.04,1.012,1.004,1.014,1.008,1.004,1.0]); g=np.linspace(.0,1.1,400); zz=np.interp(g,[.0,.2,.35,.48,.56,.7,.84,1.1],[1.04,1.012,1.004,1.014,1.008,1.004,1.0,1.0]); cum=np.r_[0,np.cumsum(zz[:-1]*np.diff(g))]; cum+=1.1-cum[-1]; Z[:,2]=np.interp(z,g,cum)
pin={}
for sp in (0,1):
    for k in 'VH':
        for r,w in ((0,1),(1,1),(2,1),(3,.7),(4,.4),(5,.2)):
            for i in IDX['%s%d'%(k,sp)][r]: pin[i]=w
for sp in (0,1):
    for k in 'VH':
        for r,w in ((-1,1),(-2,.8),(-3,.4)):
            for i in IDX['%s%d'%(k,sp)][r]: pin[i]=w
Z=unruhe(P,Z,.006); W=falten(o,P,Z,pin,biege=.9,weit=.045,schwer=.05)
W=raus(glaetten(o,W,2,list(pin)),ab=.003); print(np.isnan(W).sum()); setze(o,W)
print('Schritt',W[IDX['V0'][[8,14,18,22],0]].round(3).tolist())
for k,I in IDX.items(): o['ix_'+k]=[int(x) for x in I.ravel()]; o['sh_'+k]=list(I.shape)
for q in list(bpy.data.objects):
    if q!=o: q.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=HIER+'/teil_Hose.blend')
