# zeig2.py outfit name winkel… [nah=x,y,z,abst] [s=samples] [gr=b,h]
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_teile import *
a=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.open_mainfile(filepath=HIER+'/outfit_%s.blend'%a[0]); studio(); B=buehne()
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for x in a[2:]:
    if x.startswith('pose='):
        p=x[5:].split(','); pose(p[0]+'.json',arm)
        if len(p)>1 and p[1]=='geben':
            richte(arm,'upperarm_l',(.32,-.42,-.86)); richte(arm,'lowerarm_l',(-.38,-.92,-.02)); richte(arm,'upperarm_r',(-.36,-.55,-.76)); richte(arm,'lowerarm_r',(.10,-.98,.12))
        if len(p)>1 and p[1]=='tablett':
            richte(arm,'upperarm_l',(.30,-.25,-.92)); richte(arm,'lowerarm_l',(-.12,-.95,.10))

kw=dict(ziel=(0,0,.93),abst=5.3); s=64; g=None
for x in a[2:]:
    if x.startswith('nah='): q=[float(v) for v in x[4:].split(',')]; kw=dict(ziel=q[:3],abst=q[3],gr=(1000,1000),hoehe=.02)
    if x.startswith('s='): s=int(x[2:])
    if x.startswith('gr='): g=tuple(int(v) for v in x[3:].split(','))
if g: kw['gr']=g
for w in [float(x) for x in a[2:] if '=' not in x]: B.rotation_euler.z=math.radians(w); bild(HIER+'/aus/%s_%d.jpg'%(a[1],w),w,samples=s,**kw)
