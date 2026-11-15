import bpy,json
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
s=bpy.context.scene;deps=bpy.context.evaluated_depsgraph_get()
samples=[]
for x in range(0,306,5):
 hit,pos,normal,index,ob,m=s.ray_cast(deps,Vector((x,-12,100)),Vector((0,0,-1)),distance=200)
 samples.append({'x':x,'z':pos.z if hit else None,'object':ob.name if hit else None})
report={'reopened':True,'objects':len(s.objects),'route_ground_samples':samples,
 'route_obstacles':[p for p in samples if p['z'] is None or p['z']>1],
 'has_counter':any(o.name.startswith('Ice cream') for o in s.objects),
 'cameras':[o.name for o in s.objects if o.type=='CAMERA'],
 'game_validation':False}
(root/'scenes/shanghai_walk_validation.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print('WALK_VALIDATION',report['objects'],report['route_obstacles'])
