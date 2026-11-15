import bpy,bmesh,json
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
s=bpy.context.scene
# The first strip cut left a disconnected roof on this source tile.
# Exclude the damaged tile from the art candidate; original import is preserved.
broken=bpy.data.objects.get('CITY_Shanghai-07_-12_8')
if broken:bpy.data.objects.remove(broken,do_unlink=True)
# A retained source block obstructed the final approach at x=270. Clear only the
# local arrival strip; preserve its remaining architecture outside this insert.
for ob in list(s.objects):
 if not ob.name.startswith('CITY_'):continue
 bm=bmesh.new();bm.from_mesh(ob.data);faces=[]
 for f in bm.faces:
  points=[ob.matrix_world@v.co for v in f.verts]
  if any(250<p.x<320 and -30<p.y<10 for p in points):faces.append(f)
 bmesh.ops.delete(bm,geom=faces,context='FACES');bm.to_mesh(ob.data);bm.free()
if 'Walk arrival pavement' not in s.objects:
 mesh=bpy.data.meshes.new('Walk arrival pavement');mesh.from_pydata([(250,-25,.14),(315,-25,.14),(315,0,.14),(250,0,.14)],[],[(0,1,2,3)])
 mesh.materials.append(bpy.data.materials['Walk stone paving']);ob=bpy.data.objects.new('Walk arrival pavement',mesh);bpy.data.collections['WALK_StreetShell'].objects.link(ob)
s.camera=bpy.data.objects['CAM_walk_shop'];s.cycles.samples=24
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
for name in ['shop','street','river']:
 s.camera=bpy.data.objects['CAM_walk_'+name];s.render.filepath=str(root/'renders'/('shanghai_walk_v001_'+name+'.png'))
 bpy.ops.render.render(write_still=True)
print('WALK_RENDER_RECOVERED')
