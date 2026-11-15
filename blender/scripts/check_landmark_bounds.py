import bpy,json,math
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.open_mainfile(filepath=r'D:/moniji/blender/scenes/shanghai_walk_v002.blend')
r=[]
for name in ['04-dongfangmingzhu','01-shanghaizhongxindasha','03-jinmaodasha','02-huanqiujinrongzhongxin']:
 o=bpy.data.objects[name];p=[o.matrix_world@Vector(v) for v in o.bound_box];lo=[min(v[i] for v in p) for i in range(3)];hi=[max(v[i] for v in p) for i in range(3)];r.append({'name':name,'lo':lo,'hi':hi})
Path(r'D:/moniji/blender/scenes/shanghai_v002_landmark_bounds.json').write_text(json.dumps(r,indent=2))
print('BOUNDS',json.dumps(r))
