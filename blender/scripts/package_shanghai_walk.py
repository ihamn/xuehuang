import bpy,json,math,sys
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1];sys.path.insert(0,str(root/'scripts'))
from shanghai_zone_loader import ShanghaiZoneLoader
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
s=bpy.context.scene;out=root/'assets-local/shanghai/walk-zones';out.mkdir(exist_ok=True)
chunks={}
for cname in ['WALK_StreetShell','WALK_StreetDetail']:
 col=bpy.data.collections[cname]
 for ob in list(col.objects):
  if ob.type=='LIGHT' and ob.data.type=='SUN':continue
  if ob.type=='MESH' and max(ob.dimensions)>100:continue
  key=f'WALK_CHUNK_{math.floor(ob.location.x/40)}'
  if key not in chunks:
   c=bpy.data.collections.new(key);s.collection.children.link(c);chunks[key]=c
  col.objects.unlink(ob);chunks[key].objects.link(ob)
registry=[]
for col in list(s.collection.children):
 pts=[ob.matrix_world@Vector(v) for ob in col.all_objects if ob.type=='MESH' for v in ob.bound_box]
 if not pts:continue
 kind='city_detail' if col.name.startswith(('CITY_','WALK_CHUNK_')) or col.name=='WALK_RiverDetail' else 'base'
 registry.append({'id':col.name,'kind':kind,'file':str((out/(col.name+'.blend')).relative_to(root)),
 'bounds':[[min(v[i] for v in pts) for i in range(3)],[max(v[i] for v in pts) for i in range(3)]],'objects':len(col.all_objects)})
 bpy.data.libraries.write(str(out/(col.name+'.blend')),{col})
(root/'scenes/shanghai_walk_zones.json').write_text(json.dumps({'coordinates':'Shop-local; fictional street','work_radius':50,'zones':registry},indent=2),encoding='utf8')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
bpy.ops.wm.read_factory_settings(use_empty=True)
loader=ShanghaiZoneLoader(root,'shanghai_walk_zones.json');loader.request('work',(0,0),50)
while not loader.tick(10):pass
work=len(loader.loaded);workobjects=len(bpy.context.scene.objects)
loader.request('exit',(0,0),50);loader.tick(2);loader.request('work',(0,0),50)
while not loader.tick(10):pass
assert len(loader.loaded)==work
loader.request('outdoors',(0,0),50)
while not loader.tick(10):pass
full=len(loader.loaded);fullobjects=len(bpy.context.scene.objects);assert full==len(registry)
loader.request('work',(0,0),50)
while not loader.tick(10):pass
assert len(loader.loaded)==work and len(bpy.context.scene.objects)==workobjects
report={'work_zones':work,'outdoors_zones':full,'work_objects':workobjects,'outdoors_objects':fullobjects,'cancel_and_return_passed':True,'game_validation':False}
(root/'scenes/shanghai_walk_loading_validation.json').write_text(json.dumps(report,indent=2),encoding='utf8')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_work_preview.blend'))
print('WALK_LOADING_OK',json.dumps(report))
