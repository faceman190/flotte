# Abstandsfeld um den Körper (8 mm Raster) für den Faltenlöser: abstand.npz
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_basis import *; from kk_schnitt import *
import time
leer(); formen(); t=time.time(); h=.008; lo=np.array([-.60,-.34,-.03]); n=np.array([151,68,202]); T=FORM['K']
D=np.full(n,.09,np.float32); X=[lo[k]+h*np.arange(n[k]) for k in range(3)]
for i,x in enumerate(X[0][:76]):                # linke Hälfte rechnen, spiegeln
    for j,y in enumerate(X[1]):
        for k,z in enumerate(X[2]):
            q,m,_,d=T.find_nearest((x,y,z),.09)
            if q is not None: D[i,j,k]=d if (Vector((x,y,z))-q).dot(m)>0 else -d
D[75:]=np.minimum(D[75:],9); D[76:]=D[:75][::-1]
np.savez(HIER+'/abstand.npz',D=D,lo=lo,h=h); print('%.0f s'%(time.time()-t),D.min(),(D<0).mean())
