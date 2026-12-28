import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *; from mathutils.bvhtree import BVHTree
leer(); arm,T=figur(); dg=bpy.context.evaluated_depsgraph_get()
ts=[BVHTree.FromObject(T[k],dg) for k in ('kopf','koerper')]
for z in (1.48,1.5,1.52,1.54,1.56,1.58,1.60,1.62,1.64):
    c=Vector((0,.035,z)); r=[]
    for a in range(0,181,30):
        d=Vector((math.sin(math.radians(a)),-math.cos(math.radians(a)),0)); m=0
        for t in ts:
            h=t.ray_cast(c+d*.3,-d); 
            if h[0]: m=max(m,(h[0]-c).dot(d))
        r.append(round(m,3))
    print(z,r)
