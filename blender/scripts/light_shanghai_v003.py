import bpy
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v003.blend'))
s=bpy.context.scene
s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.65
bpy.data.lights['v002 broad sky fill'].energy=6500000
for name in ['v003 curtainwall pale blue glass','v002 landmark blue glass']:
 if name in bpy.data.materials:
  p=bpy.data.materials[name].node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.19,.27,.34,1)
s['reference_lighting_note']='Brighter blue-hour fill to reveal facade structure; artistic exposure, not calibrated photographic lighting'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v003.blend'))
s.camera=bpy.data.objects['CAM_walk_river'];s.render.filepath=str(root/'renders/shanghai_walk_v003_river.png')
bpy.ops.render.render(write_still=True)
print('V003_LIGHT_FINAL')
