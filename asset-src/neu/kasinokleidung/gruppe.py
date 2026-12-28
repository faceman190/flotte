import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kk_teile import *
bpy.ops.wm.open_mainfile(filepath=HIER+'/outfit_geber.blend')
def ordne(obs,x,w,p,extra):
    arm=[o for o in obs if o.type=='ARMATURE'][0]; pose(p+'.json',arm)
    if extra: 
        for k,v in extra: richte(arm,k,v)
    e=bpy.data.objects.new('Stand',None); bpy.context.scene.collection.objects.link(e); bpy.context.view_layer.update()
    for o in obs:
        if o.type in('MESH','ARMATURE') and not o.parent: o.parent=e
    e.location.x=x; e.rotation_euler.z=math.radians(w)
ordne([o for o in bpy.data.objects],0,-6,'pose_idle',[('upperarm_l',(.32,-.42,-.86)),('lowerarm_l',(-.38,-.92,-.02)),('upperarm_r',(-.36,-.55,-.76)),('lowerarm_r',(.10,-.98,.12))])
for n,x,w,p in (('kasse',-.98,8,'pose_idle'),('bar',.98,-22,'pose_break')):
    with bpy.data.libraries.load(HIER+'/outfit_%s.blend'%n) as (a,b): b.objects=[o for o in a.objects]
    neu=[o for o in b.objects if o and o.type in('MESH','ARMATURE')]; 
    for o in neu: bpy.context.scene.collection.objects.link(o)
    ordne(neu,x,w,p,None)
studio(); 
for o in bpy.data.objects:
    if o.name=='Hohlkehle': o.scale=(2.2,1.5,1.5)
    if o.type=='LIGHT': o.location*=1.35; o.data.energy*=1.5
bild(HIER+'/aus/gruppe.jpg',0,ziel=(0,0,.95),abst=8.3,gr=(1920,1200),samples=96)
