import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_teile import *
leer(); formen(); arm,T=figur(['frisur_undercut','bart_vollbart_kurz','brauen_dicht']); gesicht(T,'#3a2418',dict(kiefer_breite=.6,wangen_fuelle=.5)); M=mats(); haut=baum(T['kopf'],T['koerper'])
h,IX=laden('Hemd_Bar'); W=lies(h); netz_setzen(h,{'vorn':M['schwarzhemd'],'hinten':M['schwarzhemd'],'aermel':M['schwarzhemd']},1)
exec(open(HIER+'/h_geber.py',encoding='utf8').read().split('def knopfleiste')[1].join(['def knopfleiste','']).split('\nknopfleiste(')[0])
knopfleiste(W,IX,M['schwarzhemd'],M['garns'],M['horn'],(1.465,1.41,1.355)); kragen(W,IX,haut,M,M['schwarzhemd'],M['garns'],spitze=(.056,1.452),offen=.003)
haut_unterarm(T); Bh=baum(h)
for s in (0,1):                                                                      # Umschlag
    S0=umarm(Bh,.262,.338,0,56,6,4); c=np.array([armachse(x)[0] for x in np.linspace(.262,.338,6)]); r=S0-c[:,None]; r/=np.linalg.norm(r,axis=2)[...,None]; w=rauschfeld(S0.reshape(-1,3),.03,4).reshape(S0.shape[:2])*.0022
    d=armachse(.33)[1]; L=[S0[0]+r[0]*.0016,S0[0]+r[0]*(.0044+w[0])[:,None],S0[1]+r[1]*(.0052+w[1])[:,None],S0[3]+r[3]*(.0050+w[3])[:,None],S0[5]+r[5]*(.0054+w[5])[:,None],S0[5]+r[5]*.003+d*.0085,S0[5]-r[5]*.0025+d*.006,S0[4]-r[4]*.0035]
    G=np.array(L); G=spiegel(G) if s else G; fl('Umschlag',G,M['schwarzhemd'],0,rund=True,sub=2)
    L=[S0[2]+r[2]*(.006+w[2])[:,None],S0[2]+r[2]*(.0088+w[2])[:,None],S0[3]+r[3]*(.0092+w[4])[:,None],S0[4]+r[4]*(.0092+w[4])[:,None],S0[5]+r[5]*(.0092+w[5])[:,None]+d*.003,S0[5]+r[5]*.0060+d*.0105]
    G=np.array(L); G=spiegel(G) if s else G; fl('Umschlag',G,M['schwarzhemd'],0,rund=True,sub=2)
schneide(h,1.037); ho,Wh,IH=hose_fertig(M,M['tuch'],None,guertel=None); schuhe(M,M['leder'])
# ---- Schürze
B=baum(h,ho); c0=np.array([0,-.005,0]); zo,zu,zt=1.345,.600,1.060; m,n=84,73; Z=np.concatenate([np.linspace(zo,zt,34),np.linspace(zt,zu,m-33)[1:]]); G=np.empty((m,n,3)); alt=None; f=np.linspace(-1,1,n); Rr=[];Th=[]
for i,z in enumerate(Z):
    th=np.interp(z,[.6,1.0,1.045,1.075,1.11,1.16,1.24,1.345],[96,98,97,90,72,56,48,40])*f*math.pi/180; R=[]
    for t in th: d=np.array([math.sin(t),-math.cos(t),0]); q=strahl(B,c0+[0,0,z]+d*.8,-d,1.0); r=(q[0]-c0)@d if q else 0; R.append(r if r>.03 else .03)
    R=np.array(R)
    for _ in range(10): R=np.maximum(R,.25*np.r_[R[0],R[:-1]]+.5*R+.25*np.r_[R[1:],R[-1]])
    if z<zt and alt is not None: R=np.maximum(R,alt)
    alt=R; Rr.append(R); Th.append(th)
Rr=np.array(Rr); Th=np.array(Th)
for _ in range(12): Rr[1:-1]=np.maximum(Rr[1:-1],.25*Rr[:-2]+.5*Rr[1:-1]+.25*Rr[2:]) if _<8 else .25*Rr[:-2]+.5*Rr[1:-1]+.25*Rr[2:]
for i,z in enumerate(Z):
    k=np.clip((1.0-z)/.40,0,1)**1.25; t=Th[i]; w=.0125*k*np.sin(5.2*t+.7+.6*np.sin(2.3*t+z*2))*(.55+.45*np.cos(1.7*t+1))+.004*k*np.sin(11*t+3*z)
    bib=np.clip((z-1.08)/.08,0,1); w=w+.0016*bib*np.array([math.sin(38*z+9*x) for x in t]); r=Rr[i]+.0045+.010*k+w; G[i]=c0+np.stack([np.sin(t)*r,-np.cos(t)*r,np.full(n,z)],1)
G=G+np.stack([rauschfeld(G.reshape(-1,3),.07,s) for s in (1,2,3)],1).reshape(G.shape)*.0016
fl('Schuerze',G,M['schuerze'],.0018,sub=1); N=gn(G); Dg=G+N*.0020
rand=[bi(Dg,1.0,x) for x in np.linspace(1.2,n-2.2,120)]; naht('Naht',np.array(rand),M['garng'])
for q in (.55,1.5) : naht('Naht',np.array([bi(Dg,m-1-q*1.3,x) for x in np.linspace(.8,n-1.8,260)]),M['garng'])
for e in (1.2,n-2.2): naht('Naht',np.array([bi(Dg,y,e) for y in np.linspace(1,m-2.2,260)]),M['garng'])
# Taschen: unten breit geteilt, oben schmal mit Leder
def tasche(i0,i1,j0,j1,teil=None,mat='schuerze',ab=.0022):
    P=np.array([[bi(G+N*ab,i,j) for j in np.linspace(j0,j1,25)] for i in np.linspace(i0,i1,17)]); Np=gn(P); P[0]+=Np[0]*.0025; P[1]+=Np[1]*.0012; fl('Tasche',P,M[mat],.0018,sub=1); Np=gn(P); Q=P+Np*.0020; g=M['garng']
    naht('Naht',np.array([bi(Q,y,.5) for y in np.linspace(.4,15.4,90)]+[bi(Q,15.4,x) for x in np.linspace(.6,23.4,140)]+[bi(Q,y,23.5) for y in np.linspace(15.4,.4,90)]),g); naht('Naht',np.array([bi(Q,1.3,x) for x in np.linspace(.6,23.4,140)]),g)
    if teil: naht('Naht',np.array([bi(Q,y,teil) for y in np.linspace(.4,15.4,90)]),g)
    for x in (.7,23.3): niete(bi(Q,.8,x),bi(Np,.8,x),.0036,M['gold'])
    return Q,Np
tasche(41,62,20,52,12.); Q,Np=tasche(13,24,42,58)
P=np.array([[bi(Q+Np*.0004,i,j) for j in np.linspace(5,19,11)] for i in np.linspace(4.5,12.5,7)]); fl('Lederflicken',P,M['leder'],.0016,sub=1)
# Lederriemen über die Schultern, gekreuzt im Rücken
Bs=baum(h)
for s in (-1,1):
    e=G[2,4 if s<0 else n-5]; vor=[e+[0,-.004,-.020],e+[0,-.003,.012]]
    K=kurve([*vor,vorn(s*.107,1.42),vorn(s*.118,1.475),oben(s*.126,.012),oben(s*.120,.060),hint(s*.100,1.455),hint(s*.055,1.36),hint(0,1.262),hint(-s*.055,1.17),hint(-s*.112,1.075)],130)
    q,nn=aufnahe(Bs,K,.0022 if s<0 else .0024,10); kr=np.exp(-((q[:,2]-1.262)/.03)**2)*(q[:,1]>.05)*(s>0)*.0030; q=q+nn*kr[:,None]
    t=np.clip(np.arange(130)/14,0,1)[:,None]; q=q*t+K*(1-t); nn[:14]=nn[:14]*t[:14]+np.array([s*.35,-.93,0])*(1-t[:14])
    Gb,Nb=band('Riemen',q,.024,M['leder'],.0026,nn,M['garns'])
    ii=9; rechteck('Schnalle',q[ii]+Nb[ii]*.003,Nb[ii],q[ii+2]-q[ii],.033,.025,.0042,M['gold'],.0034); quader('Dorn',q[ii]+Nb[ii]*.0045,Nb[ii],q[ii+2]-q[ii],(.003,.026,.0024),M['gold'],.0008)
    for ii in (1,4): niete(q[ii]+Nb[ii]*.0028,Nb[ii],.0042,M['gold'])
    niete(q[-3]+Nb[-3]*.0028,Nb[-3],.0042,M['gold'])
qk=hint(0,1.262); h0=strahl(Bs,(0,1,1.262),(0,-1,0)); p=h0[0]+h0[1]*.0085; dreh('Kreuzniete',p,h0[1],[(.008,0),(.0082,.0012),(.0066,.0026),(.0001,.003)],M['gold'])
# Taillenriemen hinten
i=int(np.argmin(abs(Z-1.052))); a,b=G[i,-3],G[i,2]; t0=math.atan2(a[0],-(a[1])); K=[]
for t in np.linspace(t0-.12,2*math.pi-t0+.12,90): d=np.array([math.sin(t),-math.cos(t),0]); q=strahl(B+baum(TEILE[[o.name.split('.')[0] for o in TEILE].index('Schuerze')],*[o for o in TEILE if o.name.startswith('Bund')]),c0+[0,0,1.052]+d*.8,-d,1); K.append(q[0]+d*.0008)
K=np.array(K); 
for _ in range(4): K[1:-1]=.25*K[:-2]+.5*K[1:-1]+.25*K[2:]
dd=K-c0; dd[:,2]=0; dd/=np.linalg.norm(dd,axis=1)[:,None]; K+=dd*.0012; Gb,Nb=band('Taillenriemen',K,.026,M['leder'],.0026,dd,M['garns'])
ii=45; rechteck('Schnalle',K[ii]+Nb[ii]*.0028,Nb[ii],(0,0,1),.030,.036,.0042,M['gold'],.0034); quader('Dorn',K[ii]+Nb[ii]*.0050,Nb[ii],(0,0,1),(.028,.003,.0024),M['gold'],.0008)
for ii in (3,7,82,86): niete(K[ii]+Nb[ii]*.0028,Nb[ii],.0042,M['gold'])
# Armband links, Uhr rechts: liegen auf der Haut
ar=[o for o in TEILE if o.name.startswith('Unterarm')]; Ba=baum(ar[0],T['haende'])
A=umarm(Ba,ARML-.044,ARML-.022,.0008,40,5,5); fl('Armband',A,M['leder'],.0022,rund=True,sub=1)
for r in (.4,3.6): q=np.array([bi(np.concatenate([A,A[:,:1]],1),r,x) for x in np.linspace(0,39.9,150)]); c=q.mean(0); g=q-c; g/=np.linalg.norm(g,axis=1)[:,None]; naht('Naht',q+g*.0024,M['garng'])
A=spiegel(A); fl('Uhrband',A,M['horn'],.0022,rund=True,sub=1); c,d=armachse(ARML-.033); c=spiegel(c[None])[0]; d=spiegel(d[None])[0]; k=int(np.argmax((A[2]-c)@np.array([-.55,-.25,.8]))); p=A[2,k]; nn=p-c; nn-=d*(nn@d); nn/=np.linalg.norm(nn)
dreh('Uhr',p+nn*.0014,nn,[(.0170,0),(.0180,.0015),(.0180,.0060),(.0168,.0076),(.0158,.0076),(.0156,.0070),(.0001,.0070)],M['gold'],40); dreh('Uhrglas',p+nn*.0086,nn,[(.0154,0),(.0152,.0006),(.0001,.0008)],M['emaille'],40); g=np.linspace(0,1.45*math.pi,40); x,u,w=rahmen(nn,d); roehre('Uhrring',[p+nn*.0095+(x*math.cos(a)+u*math.sin(a))*.0120 for a in g],.0006,M['licht'],6,N=np.repeat(nn[None],40,0))
q=strahl(baum(TEILE[[o.name.split('.')[0] for o in TEILE].index('Schuerze')]),(-.062,-1,1.292),(0,1,0)); schild(q[0]+q[1]*.0006,q[1],'BOSSE',M)
# unter der Schürze nichts doppelt
def unter(p):
    if p.z<.70 or p.z>1.27: return False
    w=np.interp(p.z,[.70,.78,1.0,1.045,1.075,1.11,1.16,1.24,1.345],[62,74,80,76,68,52,40,36,30]); return abs(math.degrees(math.atan2(p.x,-(p.y+.005))))<w and p.y<-.012
for q in list(TEILE):
    if q.name.split('.')[0] in ('Bund','Schlaufe','Hose','Hemd_Bar','Knopfleiste','Naht_K','Naht_T','Tascheneingriff','Paspel'): verdeckt(q,unter)
TEILE[:]=[q for q in TEILE if len(q.data.polygons)]
print('Teile',len(TEILE)); fertig('bar',T)
