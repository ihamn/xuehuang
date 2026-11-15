import bpy,json,math
from pathlib import Path
from mathutils import Matrix,Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_partition_v001.blend'))
a=json.loads((root/'scenes/shanghai_alignment.json').read_text())
r=a['rotation_row'];k=a['scale_xy'];t=a['translation_xy']
m=Matrix(((k*r[0][0],k*r[1][0],0,t[0]),(k*r[0][1],k*r[1][1],0,t[1]),(0,0,1,0),(0,0,0,1)))
for ob in bpy.context.scene.objects:
 if ob.type=='MESH':ob.matrix_world=m@ob.matrix_world
s=bpy.context.scene;s['georeference']='Approximate East/North, Peace Hotel coordinate origin; four landmark fit; residuals 10-54m; no surveyed accuracy'
cam=s.camera;cam.location=(-150,0,1500);cam.rotation_euler=(0,0,0);cam.data.ortho_scale=1200
s.render.resolution_x=1300;s.render.resolution_y=1100;s.render.resolution_percentage=100
s.render.filepath=str(root/'renders/shanghai_bund_top_check.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_aligned_v001.blend'))
bpy.ops.render.render(write_still=True)
cam.location=(600,0,3000);cam.data.ortho_scale=3200
s.render.filepath=str(root/'renders/shanghai_geography_top.png');bpy.ops.render.render(write_still=True)
