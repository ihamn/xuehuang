import bpy,json
from pathlib import Path
from mathutils import Vector
r=Path(r'D:/moniji/blender');bpy.ops.wm.open_mainfile(filepath=str(r/'assets-local/shanghai/shanghai_original.blend'))
res={}
for name in ['04-dongfangmingzhu','01-shanghaizhongxindasha','03-jinmaodasha','02-huanqiujinrongzhongxin']:
 o=bpy.data.objects[name];p=[o.matrix_world@v.co for v in o.data.vertices];lo=min(v.z for v in p);hi=max(v.z for v in p)
 height=lo+(hi-lo)*(.96 if name.startswith('04') else .5);q=[]
 for edge in o.data.edges:
  a,b=[p[i] for i in edge.vertices]
  if (a.z-height)*(b.z-height)<0:q.append(a+(b-a)*((height-a.z)/(b.z-a.z)))
 res[name]={'xy':[(min(v[i] for v in q)+max(v[i] for v in q))/2 for i in range(2)],'zrange':[lo,hi],'sample_count':len(q)}
(r/'scenes/shanghai_landmark_axes.json').write_text(json.dumps(res,indent=2))
print('LANDMARK_AXES',json.dumps(res))
