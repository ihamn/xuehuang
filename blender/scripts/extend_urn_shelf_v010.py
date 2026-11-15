"""Extend only the existing urn shelf towards the entrance for drinking water."""
import bpy
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v009.blend'))
s=bpy.context.scene
rack=bpy.data.objects['v006 restored urn load-bearing shelf']
# Keep the back edge at 4.05 m; extend the front edge from 1.55 to .75 m.
rack.location.y=2.40
rack.dimensions.y=3.30
top=max((rack.matrix_world@Vector(v)).z for v in rack.bound_box)
steel=bpy.data.materials['Brushed stainless steel']
for name,position,size in [
 ('v010 shelf extension wall upright',(2.58,1.10,1.67),(.035,.035,.27)),
 ('v010 shelf extension support arm',(2.23,1.10,1.775),(.73,.035,.035))]:
 bpy.ops.mesh.primitive_cube_add(size=1,location=position)
 ob=bpy.context.object;ob.name=name;ob.dimensions=size
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 ob.data.materials.append(steel)
 bevel=ob.modifiers.new('Steel edge softness','BEVEL');bevel.width=.003;bevel.segments=3
s['version']='shanghai_walk_v010_extended_urn_shelf'
s['drink_line']='Four original urns; shelf extends .8 m toward entrance for runtime drinking-water dispenser'
s['drinking_water_shelf_top']=top
s.camera.location=(-.10,-.90,1.90)
s.camera.rotation_euler=(Vector((2.1,2.1,1.85))-s.camera.location).to_track_quat('-Z','Y').to_euler()
s.camera.data.lens=20
s.render.resolution_x=1200;s.render.resolution_y=850;s.render.resolution_percentage=100
s.cycles.samples=16;s.cycles.use_denoising=True
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v010.blend'))
s.render.filepath=str(root/'renders/shanghai_walk_v010_extended_shelf.png')
bpy.ops.render.render(write_still=True)
print('EXTENDED_URN_SHELF_V010_OK',top)
