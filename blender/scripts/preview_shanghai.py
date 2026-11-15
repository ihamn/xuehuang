import bpy, math, json
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'assets-local/shanghai/shanghai_original.blend'))
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=24
try:
 p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='CUDA';p.get_devices()
 for d in p.devices:d.use=d.type=='CUDA'
 s.cycles.device='GPU'
except Exception:pass
s.world=bpy.data.worlds.new('Inspection daylight');s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.32,.43,.60,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.6
d=bpy.data.lights.new('Sun','SUN');d.energy=3;d.angle=.15
o=bpy.data.objects.new('Sun',d);s.collection.objects.link(o);o.rotation_euler=(.4,-.5,-.4)
d=bpy.data.cameras.new('Overview');o=bpy.data.objects.new('Overview',d);s.collection.objects.link(o)
o.location=(2200,-2600,3300);o.rotation_euler=(Vector((-1750,1750,100))-o.location).to_track_quat('-Z','Y').to_euler()
d.type='ORTHO';d.ortho_scale=5200;d.clip_end=20000;s.camera=o
s.render.resolution_x=1400;s.render.resolution_y=1100;s.render.resolution_percentage=100
s.render.filepath=str(root/'renders/shanghai_import_overview.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_inspection_v001.blend'))
bpy.ops.render.render(write_still=True)
centers={ob.name:list(ob.matrix_world@ (sum((Vector(v) for v in ob.bound_box),Vector())/8)) for ob in s.objects if ob.type=='MESH'}
(root/'scenes/shanghai_centers.json').write_text(json.dumps(centers,indent=2),encoding='utf8')
