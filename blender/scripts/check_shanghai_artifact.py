import bpy
from pathlib import Path
from mathutils import Vector
root=Path(r'D:/moniji/blender')
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
s=bpy.context.scene;c=bpy.data.objects['CAM_walk_street'];deps=bpy.context.evaluated_depsgraph_get();proj=c.calc_matrix_camera(deps,x=1440,y=960).inverted()
for x,y in [(600,215),(580,220),(565,205),(550,200)]:
 p=proj@Vector((2*x/1440-1,1-2*y/960,-1,1));p=p.xyz/p.w;d=c.matrix_world.to_3x3()@p
 hit,pos,n,ix,ob,m=s.ray_cast(deps,c.location,d.normalized(),distance=10000)
 print('PIXEL_HIT',x,y,ob.name if hit else None,ix,list(pos))
