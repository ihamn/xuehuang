import bpy
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v003.blend'))
s=bpy.context.scene
d=bpy.data.cameras.new('CAM_v003_south_bund_study');d.lens=32;d.clip_end=10000
o=bpy.data.objects.new(d.name,d);s.collection.objects.link(o);o.location=(265,-200,1.7)
o.rotation_euler=(Vector((1500,-550,180))-o.location).to_track_quat('-Z','Y').to_euler()
o['status']='Alternative viewpoint study ~180m south in shop-local frame; not a verified reachable player position'
s.camera=o;s.cycles.samples=32;s.render.filepath=str(root/'renders/shanghai_walk_v003_south_view.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v003.blend'))
bpy.ops.render.render(write_still=True)
print('SOUTH_VIEW_CHECK_READY')
