"""Four urns on the original production counter; no added opposite-side counter."""
import bpy,math
from mathutils import Matrix,Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v006.blend'))
s=bpy.context.scene
col=bpy.data.collections.new('WALK_OriginalDrinkline_v009');s.collection.children.link(col)
prefix=('Urn ','Tea urn','Tea spout','Tea tap','Drip grate')
parts=[o for o in s.objects if o.name.startswith(prefix)]
def centre(o):return sum((o.matrix_world@Vector(v) for v in o.bound_box),Vector())/8
old=[[],[]]
for o in parts:old[0 if centre(o).y>3.435 else 1].append(o)
for target_y,drink in [(3.10,'hot_water'),(3.70,'spring_tea')]:
 T=Matrix.Translation((0,target_y-3.15,0))
 for o in old[1]:
  n=o.copy();n.data=o.data.copy() if o.data else None;n.parent=None;col.objects.link(n);n.matrix_world=T@o.matrix_world;n['drink']=drink
for index,delta,drink in [(0,1.90-3.72,'red_tea'),(1,2.50-3.15,'green_tea')]:
 group=set(old[index]);T=Matrix.Translation((0,delta,0))
 for o in old[index]:
  if o.parent not in group:o.matrix_world=T@o.matrix_world
  o['drink']=drink
for o in s.objects:
 if o.name.startswith(('Upper rack','Under shelf light')) or o.name=='v006 restored urn load-bearing shelf':o.location.y-=.37
rack=bpy.data.objects['v006 restored urn load-bearing shelf'];rack.location.y=2.80;rack.dimensions.y=2.50
s['version']='shanghai_walk_v009_original_counter_four_urns'
s['drink_line']='Original right production bank: red, green, hot water, spring; no additional counter bank'
s.camera.location=(-.10,-.90,1.90);s.camera.rotation_euler=(Vector((2.1,2.7,1.7))-s.camera.location).to_track_quat('-Z','Y').to_euler();s.camera.data.lens=20
s.render.resolution_x=1200;s.render.resolution_y=850;s.render.resolution_percentage=100;s.cycles.samples=16;s.cycles.use_denoising=True
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v009.blend'))
s.render.filepath=str(root/'renders/shanghai_walk_v009_original_counter.png');bpy.ops.render.render(write_still=True)
print('ORIGINAL_COUNTER_FOUR_URNS_V009_OK')
