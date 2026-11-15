"""Move complete sealer assembly to the existing street-facing handoff counter."""
import bpy,math
from mathutils import Vector,Matrix
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v010.blend'))
s=bpy.context.scene
# Extend the existing counter .70 m to the left; preserve its right edge.
for name in ['Pickup plinth','Pickup cabinet','Stainless pickup cap']:
 o=bpy.data.objects[name]
 o.location.x-=.35
 o.dimensions.y+=.70  # local Y runs across the shop after the original rotation
for o in list(s.objects):
 if o.name.startswith('Pickup vertical seam') and o.name.count('.')==0:
  for i in range(1,7):
   n=o.copy();n.data=o.data.copy();o.users_collection[0].objects.link(n);n.location.x-=i*.105
sealer=bpy.data.objects['Sealer_CONCEPT_ROOT']
sealer.matrix_world=Matrix.Translation((.15,-.28,1.165))@Matrix.Rotation(math.pi,4,'Z')
s['version']='shanghai_walk_v011_street_counter_sealer'
s['layout_note']='Existing street-facing counter extended .70 m; sealer faces the staff aisle, complete moving assembly preserved.'
s.camera.location=(-1.15,1.8,1.95)
s.camera.rotation_euler=(Vector((.6,-.28,1.3))-s.camera.location).to_track_quat('-Z','Y').to_euler();s.camera.data.lens=24
s.render.resolution_x=1200;s.render.resolution_y=850;s.render.resolution_percentage=100
s.cycles.samples=16;s.cycles.use_denoising=True
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v011.blend'))
s.render.filepath=str(root/'renders/shanghai_walk_v011_front_sealer.png');bpy.ops.render.render(write_still=True)
print('FRONT_SEALER_V011_OK')
