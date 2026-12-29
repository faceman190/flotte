import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
H=ROH;N=2048
J,B,par,W=skelett();P=lambda n:np.array(B[n].to_translation(),'f4')
half=lambda n:(lambda x:(x[::2,::2]+x[1::2,::2]+x[::2,1::2]+x[1::2,1::2])/4)(np.load(H+n+'.npy').astype('f4'))
bc,srm,nor,pos=half('bc'),half('srm'),half('nor'),half('pos')
mask=(bc.sum(2)>.05).astype('f4')
fy=np.fft.fftfreq(N)[:,None];fx=np.fft.rfftfreq(N)[None]
def gau(x,s): return np.fft.irfft2(np.fft.rfft2(x)*np.exp(-2*(np.pi*s)**2*(fx*fx+fy*fy)),s=(N,N)).astype('f4')
def gm(x,s): return gau(x*mask,s)/np.maximum(gau(mask,s),.02)      # nur über die Haut mitteln
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
rng=np.random.default_rng(5)
def rausch(s): x=gau(rng.standard_normal((N,N)).astype('f4'),s);return x/x.std()
nx,ny=nor[:,:,0]*2-1,nor[:,:,1]*2-1
lap=-(np.gradient(nx,axis=1)+np.gradient(ny,axis=0))      # > 0: Vertiefung
cav=np.zeros((N,N),'f4')
for s,g in((1.0,.55),(2.5,1.6),(6,3.4)): cav+=gm(lap,s)*g
cav*=.25+.75*sm(.80,.99,gau(mask,10))
sd=cav[mask>0].std();falte=np.clip(cav/sd,0,4)/4;grat=np.clip(-cav/sd,0,3)/3
nagel=sm(.8,.95,srm[:,:,0])*sm(.62,.55,srm[:,:,1])*mask;nagel=np.clip(gau(nagel,1.2)*1.3,0,1)
# Handrücken: Richtung vom Knochen nach aussen
f=P('middle_01_l')-P('hand_l');f/=np.linalg.norm(f);q=P('index_01_l')-P('pinky_01_l');q-=f*(q@f);q/=np.linalg.norm(q)
back=np.cross(f,q);back*=np.sign(back[0]);print('back',back)
rot=np.zeros((N,N),'f4')
def fleck(c,r,k,seite=1):
    d=pos-c;h=d@back*seite
    return k*np.exp(-(d*d).sum(2)/(2*r*r))*sm(-.004,.006,h)
for F in('index','middle','ring','pinky'):
    for i,r,k in((1,.0085,.75),(2,.0062,1.0),(3,.0055,.55)): rot+=fleck(P(f'{F}_0{i}_l')+back*.008,r,k)
    e=P(f'{F}_03_l')+(P(f'{F}_03_l')-P(f'{F}_02_l'))*.75;d=pos-e;rot+=.6*np.exp(-(d*d).sum(2)/(2*.0085**2))
for i,r,k in((2,.009,.7),(3,.007,.8)): rot+=fleck(P(f'thumb_0{i}_l'),r,k)
rot*=mask*(1-nagel)
# Adern auf dem Handrücken und am Unterarm: Linien im Raum, längs der Handrückenrichtung ignoriert
def kn(a,b,t=.5): return P(a+'_01_l')*(1-t)+P(b+'_01_l')*t
h0=P('hand_l');u=(P('lowerarm_l')-h0);u/=np.linalg.norm(u)
def pk(v,w): return h0+f*v+q*w
L=[[kn('index','middle')-f*.006,pk(.062,.010),pk(.040,.013),pk(.018,.016),pk(-.01,.019),pk(-.05,.016),pk(-.10,.018)],
   [kn('middle','ring')-f*.006,pk(.066,-.004),pk(.048,-.002),pk(.040,.013)],
   [kn('ring','pinky')-f*.006,pk(.060,-.020),pk(.040,-.017),pk(.020,-.014),pk(-.005,-.016),pk(-.045,-.010),pk(-.10,-.013)],
   [pk(.048,-.002),pk(.034,-.009),pk(.020,-.014)],
   [pk(.052,.032),pk(.035,.026),pk(.018,.016)],[pk(-.01,.019),pk(-.03,.004),pk(-.045,-.010)]]
def glatt(pts,n=10):
    p=np.array([pts[0]]+list(pts)+[pts[-1]]);o=[]
    for i in range(1,len(p)-2):
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*((2*p[i])+(-p[i-1]+p[i+1])*t+(2*p[i-1]-5*p[i]+4*p[i+1]-p[i+2])*t*t+(-p[i-1]+3*p[i]-3*p[i+1]+p[i+2])*t**3))
    return np.array(o+[pts[-1]])
ys,xs=np.nonzero(mask>0);Q=pos[ys,xs];prj=np.stack([Q@f,Q@q],1);wob=np.stack([rausch(45)[ys,xs],rausch(45)[ys,xs]],1)*.0011
d=np.full(len(Q),9.,'f4')
for l in L:
    g=glatt(l);g=np.stack([g@f,g@q],1)
    for a,b in zip(g[:-1],g[1:]):
        ab=b-a;t=np.clip(((prj+wob-a)@ab)/(ab@ab+1e-12),0,1);e=prj+wob-a-t[:,None]*ab;d=np.minimum(d,np.sqrt((e*e).sum(1)))
import itertools
nrm_h=((Q-h0)@back)
# nur die Rückenseite: Punkte, deren Abstand über der Handmitte liegt
ob=sm(.002,.010,nrm_h+np.clip(-(Q-h0)@f,0,1)*.0)
ader=np.zeros((N,N),'f4');ader[ys,xs]=np.exp(-(d/.0017)**2)*ob
aderw=np.zeros((N,N),'f4');aderw[ys,xs]=np.exp(-(d/.0034)**2)*ob
stark=np.clip(.75+.3*rausch(90),.25,1.2);ader*=stark;aderw*=stark
# --- Farbe (sRGB-Werte)
c=bc.copy();mt=c[mask>0].mean(0)
c=mt+(c-mt)*1.25
def misch(z,k): global c;k=np.clip(k,0,1)[:,:,None];c=c*(1-k)+np.array(z,'f4')*k
misch([.70,.335,.265],rot*.27)
misch([.44,.36,.35],aderw*.15)
fl=rausch(3.5)*.5+rausch(9)*.6+rausch(28)*.7
c*=(1+.012*fl)[:,:,None];c[:,:,0]+=.007*rausch(18);c[:,:,1]-=.004*rausch(14)
sp=np.clip(rausch(1.6)-2.55,0,1)*sm(.0,.01,(pos-h0)@back);misch([.40,.22,.15],np.clip(gau(sp,.8)*1.6,0,.35))
c*=(1-.24*falte)[:,:,None];misch([.33,.19,.14],falte**1.6*.20)
c*=(1+.10*grat)[:,:,None]
# Nägel: heller, rosig, weißer Rand, dunkler Saum
nb=np.clip(gau(nagel,3.5)-nagel,0,1);misch([.42,.24,.19],nb*.9)
misch([.80,.60,.53],nagel*.62)
c=np.clip(c,0,1)
# --- Relief
hoehe=ader*.42      # mm
pmm=N*json.load(open(H+'dichte.json'))['dichte']/1000
gx=np.gradient(gau(hoehe,1.5),axis=1)*pmm;gy=np.gradient(gau(hoehe,1.5),axis=0)*pmm
nx2=nx*1.15-gx*(1-nagel);ny2=ny*1.15-gy*(1-nagel);nz=np.sqrt(np.clip(1-nx2**2-ny2**2,.05,1));l=np.sqrt(nx2**2+ny2**2+nz**2)
n=np.stack([nx2/l,ny2/l,nz/l],2)*.5+.5
# --- Rauheit, Verdeckung
r=srm[:,:,1]*.78+.02;r+=.10*falte-.06*grat+.02*rausch(20);r=r*(1-nagel)+.30*nagel
ao=1-.45*falte
orm=np.stack([np.clip(ao,0,1),np.clip(r,.2,.95),np.zeros_like(r)],2)
def rand(x):
    y=x*mask[:,:,None];m=mask.copy()
    for s in(2,6,20,80):
        w=gau(m,s);z=np.stack([gau(y[:,:,k],s) for k in range(3)],2)/np.maximum(w,1e-3)[:,:,None];fr=((m<=0)&(w>.02));y[fr]=z[fr];m=np.where(fr,1,m).astype('f4')
    y[m<=0]=x[mask>0].mean(0);return y
def sichern(n,x):
    im=bpy.data.images.new(n,N,N);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(np.concatenate([np.clip(rand(x),0,1),np.ones((N,N,1),'f4')],2).ravel());im.filepath_raw=H+n+'.png';im.file_format='PNG';im.save()
sichern('haut_bc',c);sichern('haut_n',n);sichern('haut_orm',orm);np.save(H+'mask.npy',mask)
print('MITTEL',c[mask>0].mean(0),'alt',bc[mask>0].mean(0),'nagel',nagel.sum())
