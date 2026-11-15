import bpy,math
from pathlib import Path
from collections import defaultdict
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath=r'D:/moniji/blender/scenes/shanghai_walk_v001.blend')
o=bpy.data.objects['04-dongfangmingzhu'];pts=[o.matrix_world@v.co for v in o.data.vertices];c=(sum((Vector(v) for v in o.bound_box),Vector())/8);c=o.matrix_world@c
bins=defaultdict(list)
for p in pts:bins[int(p.z//10)*10].append(math.hypot(p.x-c.x,p.y-c.y))
print('PEARL_PROFILE',[(k,round(max(v),1)) for k,v in sorted(bins.items())])
