import bpy
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
s=bpy.context.scene
broken=bpy.data.objects.get('CITY_Shanghai-07_-12_8')
if broken:bpy.data.objects.remove(broken,do_unlink=True)
s.camera=bpy.data.objects['CAM_walk_shop']
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
s.camera=bpy.data.objects['CAM_walk_street'];s.render.filepath=str(root/'renders/shanghai_walk_v001_street.png')
bpy.ops.render.render(write_still=True)
print('FINAL_ARTIFACT_REMOVED')
