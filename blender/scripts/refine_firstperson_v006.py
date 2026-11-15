"""v006: restore a missing load-bearing shelf and seat urn feet on it."""
import bpy, math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v005.blend'))
scene=bpy.context.scene
prefixes=('Urn ','Tea urn','Tea spout','Tea tap','Drip grate')
parts={o for o in scene.objects if o.name.startswith(prefixes)}
for o in parts:
 if o.parent not in parts:o.location.z-=.16
steel=bpy.data.materials['Brushed stainless steel']
bpy.ops.mesh.primitive_cube_add(size=1,location=(2.23,3.12,1.81))
shelf=bpy.context.object;shelf.name='v006 restored urn load-bearing shelf';shelf.dimensions=(.80,2.25,.035)
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
shelf.data.materials.append(steel)
bevel=shelf.modifiers.new('Folded steel edge softness','BEVEL');bevel.width=.003;bevel.segments=3
scene['version']='shanghai_walk_v006_supported_urns'
scene['v006_note']='Shelf restored from v002 dimensions; urn assemblies lowered 160 mm so feet meet shelf top. Estimated layout.'
scene.camera.location=(.70,2.65,1.72);scene.camera.rotation_euler=(Vector((2.1,3.4,1.43))-scene.camera.location).to_track_quat('-Z','Y').to_euler();scene.camera.data.lens=26
scene.render.resolution_x=1200;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.cycles.samples=16;scene.cycles.use_denoising=True
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v006.blend'))
scene.render.filepath=str(root/'renders/shanghai_walk_v006_firstperson.png')
bpy.ops.render.render(write_still=True)
print('SUPPORTED_URNS_V006_OK')
