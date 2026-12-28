import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_teile import *
leer(); formen(); arm,T=figur(['frisur_bob_locken','brauen_duenn']); gesicht(T,'#5a2a1c',dict(kiefer_breite=-.7,kinn_breite=-.6,lippen_volumen=.6,augen_groesse=.5,nase_breite=-.5)); M=mats(); haut=baum(T['kopf'],T['koerper'])
j,IX=laden('Jacke'); W=lies(j); netz_setzen(j,{'vorn':M['jacke'],'hinten':M['jacke'],'aermel':M['jacke']},1,.0028); hose_fertig(M,M['tuch'],M['satin']); schuhe(M,M['lack'])
R=kragen(W,IX,haut,M,M['jacke'],M['garns'],umschlag=False,steg=(1.545,1.604),luft=.0095)
o=[x for x in TEILE if x.name.startswith('Kragensteg')][0]; o.modifiers['Dicke'].thickness=.0032
St=halb2(R['steg']); D=St[-1]; c=np.array([0,.035,0]); q=D-c; q[:,2]=0; q/=np.linalg.norm(q,axis=1)[:,None]
roehre('Paspel',D+q*.0016+[0,0,.0008],.0013,M['goldschnur'],8)
fl('Hemdkragen',np.stack([D-q*.0045-[0,0,.022],D-q*.0045,D-q*.0040+[0,0,.0045],D-q*.0025+[0,0,.0048],D-q*.0018+[0,0,.002]]),M['weiss'],.0008,sub=1)
B=baum(j); fr=lambda x,z,e=0:treff(B,x,z,-1,e); hi=lambda x,z,e=0:treff(B,x,z,1,e)
zt=lambda x: np.interp(abs(x),[0,.036,.062,.08],[1.503,1.513,1.531,1.546])-.0035
kan=lambda z: np.interp(z,[.97,1.05,1.2,1.33,1.42,1.50,1.56],[.034,.036,.044,.058,.062,.050,.040]); pri=lambda z: np.interp(z,[.97,1.05,1.15,1.3,1.4,1.46,1.52],[-.082,-.080,-.078,-.088,-.098,-.104,-.108])
n,m=26,70; zu=min(P for P in W[IX['V0'][-1]][:,2])+.0004; G=np.empty((m,n,3))
for a in range(n):
    f=a/(n-1); xt=kan(1.50)*(1-f)-.062*f; top=zt(xt)
    for b in range(m): z=top+(zu-top)*b/(m-1); x=kan(z)*(1-f)+np.interp(z,[.97,1.05,1.15,1.3,1.4,1.46,1.54],[-.082,-.080,-.078,-.086,-.086,-.075,-.060])*f; G[b,a]=fr(x,z,.0007)
for _ in range(2): G[1:-1,1:-1]=G[1:-1,1:-1]*.5+.125*(G[:-2,1:-1]+G[2:,1:-1]+G[1:-1,:-2]+G[1:-1,2:])
fl('Uebertritt',G,M['jacke'],.0024,sub=1); N=gn(G); Dd=G+N*.0026
roehre('Paspel',G[:,0]+N[:,0]*.0014,.0014,M['goldschnur'],8)
S=np.stack([[bi(G+N*.0026,b,c) for c in (.7,1.6,2.5)] for b in range(m)]); fl('Satinstreifen',S,M['satinwein'],.0005,sub=1)
naht('Naht',np.array([bi(Dd,b,3.4) for b in np.linspace(.5,m-1.5,300)]),M['garns']); naht('Naht',np.array([bi(Dd,b,n-1.8) for b in np.linspace(.5,m-1.5,300)]),M['garns'])
Kr=np.array([fr(-pri(z)*.92,z,.0002) for z in np.linspace(1.47,zu+.002,60)]); roehre('Teilnaht',Kr,.0007,M['jacke'],6); naht('Naht',np.array([fr(-pri(z)*.92-.004,z,.0001) for z in np.linspace(1.47,zu+.003,120)]),M['garns'])
for z in (1.455,1.365,1.275,1.185,1.095):
    b=np.interp(-z,-G[:,3,2],np.arange(m)); p=bi(G+N*.0024,b,4.6); nn=bi(N,b,4.6); dreh('Knopf_G',p,nn,[(.0088,0),(.0094,.0012),(.0094,.0030),(.0084,.0040),(.0078,.0034),(.0070,.0034),(.0040,.0044),(.0001,.0046)],M['gold'])
for s in (-1,1):                                                                      # Paspeltaschen
    A=np.array([fr(s*x,z,.0008) for x,z in zip(np.linspace(.066,.132,18),np.linspace(1.066,1.078,18))])
    for e in (-.0035,.0035): band('Paspeltasche',A+[0,0,e],.0052,M['satin'],.0012,sub=1,spalten=3)
    roehre('Schlitz',A+[0,0,0],.0008,M['horn'],5); x=.130
Hh=lambda i,sp: W[IX['%s%d'%(i,sp)]]
for sp in (0,1):
    for k in 'VH': g=Hh(k,sp); Nn=gn(g); naht('Saum',np.array([bi(g+Nn*.0030,len(g)-3.2,c) for c in np.linspace(0,g.shape[1]-1.01,110)]),M['garns'])
Rk=np.array([hi(0,z,.0002) for z in np.linspace(1.53,zu+.03,60)]); roehre('Rueckennaht',Rk,.0006,M['jacke'],6)
for e in (-.004,.004): naht('Naht',Rk+[e,0,.0],M['garns'])
for s in (-1,1): K=np.array([hi(s*x,z,.0002) for x,z in zip(np.interp(np.linspace(0,1,60),[0,.3,.7,1],[.150,.105,.082,.088]),np.linspace(1.40,zu+.003,60))]); roehre('Teilnaht',K,.0007,M['jacke'],6); naht('Naht',K+[-s*.004,0,0],M['garns'])
for s in (0,1):
    manschette(None,s,M['weiss'],M['garnw'],M,von=ARML-.035,bis=ARML+.006,luft=(.0055,.0065),knopf_mat=M['gold'])
    A=aermelring(W,IX['A%d'%s],ARML-.062,ARML-.046,.0036); fl('Aermelband',A,M['satinwein'],.0009,rund=True,sub=1)
    for r in (0,4): c=A[r].mean(0); q=A[r]-c; roehre('Bandkante',A[r]+q/np.linalg.norm(q,axis=1)[:,None]*.0010,.0010,M['goldschnur'],6,zu=True,N=q)
q=strahl(B,(.112,-1,1.375),(0,1,0)); schild(q[0]+q[1]*.0004,q[1],'RUNA',M)
haut_unterarm(T,ARML-.10); print('Teile',len(TEILE)); fertig('kasse',T)
