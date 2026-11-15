import bpy
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='D:/moniji/blender/scenes/shanghai_walk_v010.blend')
for o in bpy.context.scene.objects:
 if o.name.startswith(('Pickup','Front counter','Sealer_CONCEPT_ROOT','Sealer_CUP_DRAWER','Cup carrier','95mm')):
  print('INSPECT',o.name,list(o.matrix_world.translation),list(o.dimensions),list(o.matrix_world.to_euler()))
