import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_schnitt import *; from kk_basis import *
leer(); arm,T=figur(); 
for k in ('haende','koerper'):
    o=T[k]; P=lies(o); P=P[P[:,0]>.2]; s=[]
    d=np.array([.478,-.157,1.045])-np.array([.35,.019,1.209]); d/=np.linalg.norm(d); t=(P-np.array([.35,.019,1.209]))@d; print(k,'entlang Unterarm',t.min().round(3),t.max().round(3),[m.name for m in o.data.materials],[ (n.type,n.image.name if n.type=='TEX_IMAGE' and n.image else '') for m in o.data.materials for n in m.node_tree.nodes])
