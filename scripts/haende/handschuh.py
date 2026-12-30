import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import bmesh
H=ROH;N=2048;J,B,par,W=skelett();P=lambda n:np.array(B[n].to_translation(),'f4')
half=lambda n:(lambda x:(x[::2,::2]+x[1::2,::2]+x[::2,1::2]+x[1::2,1::2])/4)(np.load(H+n+'.npy').astype('f4'))
nor,pos=half('nor'),half('pos');mask=np.load(H+'mask.npy');D=json.load(open(H+'dichte.json'))['dichte'];pmm=N*D/1000
fy=np.fft.fftfreq(N)[:,None];fx=np.fft.rfftfreq(N)[None]
gau=lambda x,s:np.fft.irfft2(np.fft.rfft2(x)*np.exp(-2*(np.pi*s)**2*(fx*fx+fy*fy)),s=(N,N)).astype('f4')
gm=lambda x,s:gau(x*mask,s)/np.maximum(gau(mask,s),.02)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)).astype('f4')
rng=np.random.default_rng(8)
def rausch(s): x=gau(rng.standard_normal((N,N)).astype('f4'),s);return x/x.std()
f=P('middle_01_l')-P('hand_l');f/=np.linalg.norm(f);q=P('index_01_l')-P('pinky_01_l');q-=f*(q@f);q/=np.linalg.norm(q);back=np.cross(f,q);back*=np.sign(back[0]);h0=P('hand_l')
u=P('lowerarm_l')-h0;u/=np.linalg.norm(u)
# Inseln der Textur aus dem Netz: Handrücken und Handfläche, genau bis zum Rand (die gebackenen Bilder haben einen Überstand)
bpy.ops.wm.open_mainfile(filepath=H+'haende1.blend');me=bpy.data.objects['haende_l'].data;me.calc_loop_triangles();uvd=me.uv_layers['UVMap'].data
UVs=[tuple(round(z,5) for z in x.uv) for x in uvd];eltern={}
def wz(x):
    while eltern.setdefault(x,x)!=x: eltern[x]=eltern[eltern[x]];x=eltern[x]
    return x
key=[(me.loops[i].vertex_index,UVs[i]) for i in range(len(UVs))]
for p_ in me.polygons:
    l=list(p_.loop_indices)
    for i in l[1:]: eltern[wz(key[i])]=wz(key[l[0]])
gruppe={};lab=np.zeros((N,N),np.int16)
for t_ in me.loop_triangles:
    g=gruppe.setdefault(wz(key[t_.loops[0]]),[len(gruppe)+1,[]]);g[1].append(t_.vertices[0])
    p3=np.array([UVs[i] for i in t_.loops])*N-.5;lo=np.maximum(np.floor(p3.min(0)).astype(int),0);hi=np.minimum(np.ceil(p3.max(0)).astype(int)+1,N)
    X_,Y_=np.meshgrid(np.arange(lo[0],hi[0]),np.arange(lo[1],hi[1]));d0,d1=p3[1]-p3[0],p3[2]-p3[0];de=d0[0]*d1[1]-d0[1]*d1[0]
    if abs(de)<1e-9: continue
    a_=((X_-p3[0,0])*d1[1]-(Y_-p3[0,1])*d1[0])/de;b_=(d0[0]*(Y_-p3[0,1])-d0[1]*(X_-p3[0,0]))/de;s_=(a_>=-.02)&(b_>=-.02)&(a_+b_<=1.02);lab[Y_[s_],X_[s_]]=g[0]
nv_=np.array([x.vector[:] for x in me.vertex_normals])
inf=[(len(v),i,float((nv_[v]@back).mean()),float(np.mean([(np.array(me.vertices[k].co)-h0)@f for k in v])*1e3)) for i,v in gruppe.values()];print('INSELN',sorted(inf)[::-1][:6])
mask=(lab>0).astype('f4');hand=[x for x in inf if x[0]>800 and x[3]>20];pal=min(hand,key=lambda x:x[2])[1]
innen=(lab==pal).astype('f4');ruecken=mask*(1-innen)
d=np.where(mask>0,99,0).astype('f4')
for i in range(int(4*pmm)):
    m=np.minimum(np.minimum(np.roll(d,1,0),np.roll(d,-1,0)),np.minimum(np.roll(d,1,1),np.roll(d,-1,1)))+1;d=np.minimum(d,m)
rand=d/pmm
rel=pos-h0;ab,af,aq=rel@back,rel@f,rel@q;tw=(rel@u)*1e3   # tw: mm vom Handgelenk zum Ellbogen
# Fingerkoordinaten
FIN=('index','middle','ring','pinky','thumb');seg={};best=np.full((N,N),9.,'f4');wer=np.full((N,N),-1,int)
for a,F in enumerate(FIN):
    J3=[P(f'{F}_0{i}_l') for i in(1,2,3)];J3.append(J3[2]+(J3[2]-J3[1])*(.95 if F!='thumb' else 1.15))
    for i in range(3):
        if F=='thumb' and i==0: continue
        dr=J3[i+1]-J3[i];L=np.linalg.norm(dr);dr/=L;bk=back if F!='thumb' else (q*.55+back*.8);bk=bk-dr*(bk@dr);bk/=np.linalg.norm(bk);sd=np.cross(dr,bk)
        r=pos-J3[i];s=(r@dr)/L;e=r-np.clip(s,0,1)[:,:,None]*L*dr;ds=np.sqrt((e*e).sum(2));ok=(ds<best)&(ds<.0145)&(s>(-.02 if i==0 else -.4))
        best[ok]=ds[ok];wer[ok]=a*3+i;seg[a*3+i]=(s,r@sd*1e3,r@bk*1e3,L*1e3)
hoehe=np.zeros((N,N),'f4');M={}
def kasten(x,y,hx,hy,r):      # abgerundetes Rechteck, Abstand in mm (< 0 innen)
    a=np.abs(x)-hx+r;b=np.abs(y)-hy+r;return np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0)-r
gummi=np.zeros((N,N),'f4');stich=np.zeros((N,N),'f4');rille=np.zeros((N,N),'f4');polster=np.zeros((N,N),'f4')
# Knöchelschutz
kp=[P(F+'_01_l')-h0 for F in FIN[:4]];kq=np.array([k@q for k in kp])*1e3;kf=np.array([k@f for k in kp])*1e3;o=np.argsort(kq)
v0=np.interp(aq*1e3,kq[o],kf[o]);mq=(kq.max()+kq.min())/2;hw=(kq.max()-kq.min())/2+9.5
dk=kasten(aq*1e3-mq,af*1e3-v0+1.5,hw,10.5,5.5);kn=ruecken*sm(.45,-.45,dk)*(ab>0);prof=3.3*sm(.4,-4.5,dk)**.6
z=np.zeros((N,N),'f4')
for a,b in zip(np.sort(kq)[:-1],np.sort(kq)[1:]): z=np.maximum(z,np.exp(-((aq*1e3-(a+b)/2)/1.15)**2))
for k in range(4):
    x=aq*1e3-kq[k];y=af*1e3-kf[k]+1.5;ra=kasten(x,y,5.4,5.6,2.6);prof+=1.15*sm(.35,-.9,ra);sl=np.maximum(np.exp(-((y-1.9)/.55)**2),np.exp(-((y+1.9)/.55)**2))*(np.abs(x)<3.4);prof-=.9*sl;rille=np.maximum(rille,sl*kn)
hoehe+=kn*(prof-2.3*z);rille=np.maximum(rille,z*kn);gummi=np.maximum(gummi,kn)
stich=np.maximum(stich,ruecken*np.exp(-((dk-1.6)/.27)**2)*(ab>0))
# Fingerpolster und Rippen
for a,F in enumerate(FIN):
    for i in range(3):
        if a*3+i not in seg or F=='thumb': continue      # Daumen bleibt glatt
        s,l,b,L=seg[a*3+i];w=(wer==a*3+i)*ruecken*(b>1.5)
        if (i==0) or (F=='thumb' and i==1):
            dk=kasten(l,(s-.56)*L,5.3 if F!='pinky' else 4.5,L*.235,3.2);p=w*sm(.4,-.4,dk);g3=sum(np.exp(-(((s-.56)*L-o_)/.6)**2) for o_ in(-4.6,0,4.6));hoehe+=p*(1.9*sm(.4,-3,dk)**.6-1.0*g3);gummi=np.maximum(gummi,p);rille=np.maximum(rille,p*g3);stich=np.maximum(stich,w*np.exp(-((dk-1.4)/.26)**2))
        elif i==1:
            dk=kasten(l,(s-.52)*L,4.6,L*.30,2.6);p=w*sm(.4,-.4,dk);g3=.5+.5*np.cos(2*np.pi*(s-.52)*L/2.5);hoehe+=p*(.55+.75*g3);polster=np.maximum(polster,p);stich=np.maximum(stich,w*np.exp(-((dk-1.2)/.26)**2))
# Handrücken: Prägelinien, Softshell
hr=ruecken*(af*1e3<kf.min()-12)*(tw<2)
for c0,sl in((-15,.16),(15,-.10)):
    ln=np.exp(-((aq*1e3-mq-c0-sl*(af*1e3-40))/.6)**2)*hr;hoehe-=.7*ln;rille=np.maximum(rille,ln*.7)
dp=kasten(aq*1e3-mq-1,af*1e3-38,11,15,4);pl=hr*sm(.4,-.4,dp);hoehe+=pl*(.9*sm(.4,-2,dp));polster=np.maximum(polster,pl*.6);stich=np.maximum(stich,hr*np.exp(-((dp-1.3)/.26)**2))
# Handfläche: Verstärkung, Noppen
kuppe=np.zeros((N,N),'f4')
for a in range(5):
    s,l,b,L=seg[a*3+2];kuppe=np.maximum(kuppe,(wer==a*3+2)*sm(.02,.06,s))
leder=np.maximum(innen,kuppe*((wer%3==2)*1.)*sm(3.2,2.4,np.where(wer>=0,0,9))*0+innen)
ve=innen*(af*1e3>8)*(af*1e3<kf.min()+2);dv=np.where(ve>0,np.minimum(rand,9),0);dv=kasten(aq*1e3-mq-2,af*1e3-kf.min()+24,31,20,8);vs=innen*sm(.4,-.4,dv)*(wer<0);hoehe+=.55*vs;stich=np.maximum(stich,innen*(wer<0)*np.exp(-((dv+1.5)/.26)**2))
ge=(rel@q)*1e3;gf=af*1e3
def hexa(x,y,p):
    x=x/p;y=y/p/.866;r_=np.floor(y+.5);x=x+.5*(r_%2);return np.hypot(x-np.floor(x+.5),(y-r_)*.866)*p
no=np.zeros((N,N),'f4');nh=sm(1.05,.75,hexa(ge,gf,3.1))*vs*sm(-2.5,-3.5,dv);no=np.maximum(no,nh)
for a in range(5):
    for i in(0,1,2):
        if a*3+i in seg:
            s,l,b,L=seg[a*3+i];no=np.maximum(no,(wer==a*3+i)*innen*(b<0)*sm(.95,.65,hexa(l,s*L,2.7))*sm(.16,.24,s)*sm(.86,.78,s)*(np.abs(l)<5.2))
hoehe+=.32*no
# Naht rundum, Stulpe am Handgelenk
na=np.exp(-(rand/.55)**2)*(tw<8);hoehe-=.6*na;kap=np.exp(-((rand-1.5)/.26)**2)*(tw<8);stich=np.maximum(stich,kap)
st=mask*sm(9.5,10.2,tw);hoehe+=.9*st*sm(10,12,tw);stich=np.maximum(stich,mask*np.exp(-((tw-12.2)/.26)**2))
strick=st*sm(13.4,14,tw)
# Stiche als kurze Striche: Phase aus dem Raum
ph=((pos@(f+.37*q+.21*back))*1e3/2.3)%1;sti=stich*(np.abs(ph-.5)<.31);stig=gau(sti,.6);hoehe-=.30*stich;hoehe+=.35*stig
# Falten aus der Haut, nur die groben
nx,ny=nor[:,:,0]*2-1,nor[:,:,1]*2-1;fl=np.stack([gm(nx,3.2),gm(ny,3.2)],2)*(1.35*(1-gummi))[:,:,None]
# Mikrostruktur
yy,xx=np.mgrid[0:N,0:N].astype('f4');xm,ym=xx/pmm,yy/pmm
web=np.sin(2*np.pi*xm/1.05+np.sin(2*np.pi*ym/1.05)*.6)*np.sin(2*np.pi*ym/1.05)
lk=rausch(1.7);lk=np.abs(lk)*.7+rausch(4)*.25
rip=np.sin(2*np.pi*((rel@np.cross(u,back))*1e3)/2.2)
stoff=np.clip(1-gummi-innen-polster,0,1)*mask
mik=.075*web*stoff+.055*web*polster*.6+(-.055*lk)*innen*(1-no)+.02*rausch(1.1)*gummi+strick*.25*rip
# --- Netz aufblasen
bpy.ops.wm.open_mainfile(filepath=H+'haende1.blend');o=bpy.data.objects['haende_l'];me=o.data;gn=[g.name for g in o.vertex_groups]
bm=bmesh.new();bm.from_mesh(me)
nb=[[e.other_vert(v).index for e in v.link_edges] for v in bm.verts];rd=np.array([v.is_boundary for v in bm.verts]);V=np.array([v.co[:] for v in bm.verts],'f8');bm.free()
def lap(V): return np.array([V[n].mean(0) if n else V[i] for i,n in enumerate(nb)])
for it in range(5):
    for l_ in(.5,-.52): D_=lap(V)-V;D_[rd]=0;V=V+l_*D_
me.vertices.foreach_set('co',V.astype('f4').ravel());me.update();n0=np.array([x.vector[:] for x in me.vertex_normals])
gross=gm(hoehe,1.6*pmm);uvl=me.uv_layers['UVMap'].data;su=np.zeros(len(V));an=np.zeros(len(V));gz=gross*mask
for l in me.loops:
    x,y=uvl[l.index].uv;x=min(N-1,int(x*N));y=min(N-1,int(y*N));su[l.vertex_index]+=gross[y,x];an[l.vertex_index]+=1
hv=su/np.maximum(an,1)
tv=((V-h0)@u)*1e3;gr0=1.15+.35*sm(0,-20,tv)
V2=V+n0*((gr0+hv)[:,None]/1e3);me.vertices.foreach_set('co',V2.astype('f4').ravel());me.update()
fein=hoehe-gross+mik;ff=fein;gx=np.gradient(gau(ff,.55),axis=1)*pmm;gy=np.gradient(gau(ff,.55),axis=0)*pmm
gx*=mask;gy*=mask;k_=np.clip(rand/.35,0,1);n=np.stack([fl[:,:,0]-gx*k_,fl[:,:,1]-gy*k_,np.ones((N,N),'f4')],2);n/=np.linalg.norm(n,axis=2)[:,:,None]
# --- Farben
c=np.zeros((N,N,3),'f4')
def lage(z,m): global c;m=np.clip(m,0,1)[:,:,None];c=c*(1-m)+np.array(z,'f4')*m
lage([.205,.211,.220],mask);c*=(1+.20*web*stoff)[:,:,None]
lage([.150,.153,.160],polster);lage([.285,.268,.238],innen);c*=(1-.10*np.clip(lk,-1,2)*innen)[:,:,None];lage([.215,.205,.187],vs*.8);lage([.120,.122,.126],no*.9)
lage([.088,.091,.097],gummi);lage([.150,.153,.160],st);lage([.045,.046,.050],rille*.8);lage([.10,.10,.10],na*.7)
lage([.40,.395,.375],np.clip(stig*1.5,0,1)*.75)
kante=np.clip(gau(np.clip(hoehe-gau(hoehe,1.2*pmm),0,None),1),0,1.2);ab_=np.clip(kante*(.5+.5*np.clip(rausch(5),-1,1.5)),0,1);lage([.30,.30,.30],ab_*gummi*.45);lage([.36,.345,.31],ab_*innen*.3)
c*=(1+.045*rausch(22)+.03*rausch(5))[:,:,None]
vert=np.clip(gau(hoehe,1.0*pmm)-hoehe,0,1.2);ao=np.clip(1-.55*vert,.35,1);c*=(1-.35*np.clip(vert,0,1))[:,:,None]
r=np.full((N,N),.88,'f4');r=r*(1-innen)+(.66+.05*rausch(9))*innen;r=r*(1-gummi)+(.47+.05*rausch(7))*gummi;r=r*(1-no)+.55*no-.10*ab_*gummi;r=r*(1-np.clip(stig,0,1))+.7*np.clip(stig,0,1)
def fuell(x):
    y=x*mask[:,:,None];m=mask.copy()
    for s in(2,6,20,80):
        w=gau(m,s);z=np.stack([gau(y[:,:,k],s) for k in range(3)],2)/np.maximum(w,1e-3)[:,:,None];fr=((m<=0)&(w>.02));y[fr]=z[fr];m=np.where(fr,1,m).astype('f4')
    y[m<=0]=x[mask>0].mean(0);return y
def sp(nm,x):
    im=bpy.data.images.new(nm,N,N);im.colorspace_settings.name='Non-Color';im.pixels.foreach_set(np.concatenate([np.clip(fuell(x),0,1),np.ones((N,N,1),'f4')],2).ravel());im.filepath_raw=H+nm+'.png';im.file_format='PNG';im.save()
sp('handschuh_bc',c);sp('handschuh_n',n*.5+.5);sp('handschuh_orm',np.stack([ao,np.clip(r,.2,1),np.zeros_like(r)],2))
o.name='haende_l';bpy.ops.wm.save_as_mainfile(filepath=H+'handschuh.blend')
cn=me.corner_normals;me.calc_loop_triangles();ix={};A=dict(pos=[],nor=[],uv=[],tri=[],w=[]);gw=[[(gn[g.group],g.weight) for g in v.groups] for v in me.vertices]
for t in me.loop_triangles:
    for l in t.loops:
        v=me.loops[l].vertex_index;U=uvl[l].uv;k=(v,round(U[0],5),round(U[1],5))
        if k not in ix: ix[k]=len(A['pos']);A['pos'].append(V2[v].tolist());A['nor'].append(list(cn[l].vector));A['uv'].append((U[0],U[1]));A['w'].append(gw[v])
        A['tri'].append(ix[k])
json.dump({'handschuh':A},open(H+'netze_handschuh.json','w'));print('HANDSCHUH',len(A['pos']),len(A['tri'])//3)
