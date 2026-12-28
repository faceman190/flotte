import bpy,sys
f=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.open_mainfile(filepath=f)
s=0
for o in sorted(bpy.data.objects,key=lambda o:o.name):
    if o.type!='MESH':print('--',o.name,o.type);continue
    o.data.calc_loop_triangles();n=len(o.data.loop_triangles);s+=n
    print(o.name,n,[m.name for m in o.data.materials if m],[m.type for m in o.modifiers],len(o.data.uv_layers),'hid' if o.hide_render else '')
print('SUM',s)
