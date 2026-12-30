import bpy,json,struct,math,re
import numpy as np
from mathutils import Vector,Matrix,Quaternion
import os
REPO=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ROH=os.path.join(REPO,'asset-src','neu','haende','')      # Rohdaten und Ergebnisse (nicht im Repository)
LAZY=os.path.join(REPO,'asset-src','glb','lazy','')
MH=os.environ.get('METAHUMAN',r"C:\EXTRA\UnrealProjects\MetaHuman\WebExport\metahuman_lod0")      # Körper aus dem eigenen Unreal-Projekt
os.makedirs(ROH,exist_ok=True)
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))   # glTF -> Blender
def skelett(f=LAZY+'Skelett.glb'):
    b=open(f,'rb').read();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);bo=20+n+8
    N=j['nodes'];W={};par={}
    def loc(q):
        if 'matrix' in q: m=q['matrix'];return Matrix([m[i::4] for i in range(4)])
        r=q.get('rotation',[0,0,0,1]);return Matrix.LocRotScale(Vector(q.get('translation',[0,0,0])),Quaternion((r[3],r[0],r[1],r[2])),Vector(q.get('scale',[1,1,1])))
    def go(i,M,p):
        A=M@loc(N[i]);W[N[i].get('name')]=A;par[N[i].get('name')]=p
        for c in N[i].get('children',[]): go(c,A,N[i].get('name'))
    for r in j['scenes'][0]['nodes']: go(r,Matrix.Identity(4),None)
    J=[N[i]['name'] for i in j['skins'][0]['joints']]
    a=j['accessors'][j['skins'][0]['inverseBindMatrices']];v=j['bufferViews'][a['bufferView']];o=bo+v.get('byteOffset',0)+a.get('byteOffset',0)
    I=np.frombuffer(b,'<f4',16*len(J),o).reshape(-1,4,4).transpose(0,2,1)
    B={n:Matrix(I[k].tolist()).inverted() for k,n in enumerate(J)}
    return J,{n:C@m for n,m in B.items()},par,W
