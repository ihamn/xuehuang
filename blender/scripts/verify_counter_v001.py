"""Reopen editable artifact; inspect motion, render closed tray, round-trip GLB."""
import bpy, json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'scenes/counter_v001.blend'))
s=bpy.context.scene
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='CUDA';prefs.get_devices()
    for d in prefs.devices:d.use=d.type=='CUDA'
    if any(d.use for d in prefs.devices):s.cycles.device='GPU'
except Exception:
    s.cycles.device='CPU'
report={'blend_opened':True,'objects':len(s.objects),'frames':{},'limitations':['No game import test','No full collision simulation','GLB uses approximate flat PBR materials, not baked procedural textures; text, curves and animation omitted']}
for frame in (1,40,80):
    s.frame_set(frame);bpy.context.view_layer.update()
    values={}
    for name in ('Sealer_CUP_DRAWER_Y','Sealer_HEAT_HEAD_Z','Cup at sealer','Fridge_Door_03_HINGE'):
        o=bpy.data.objects[name]
        values[name]={'world_origin':list(o.matrix_world.translation),'rotation':list(o.rotation_euler)}
    ring=bpy.data.objects['95mm cup support'];cup=bpy.data.objects['Cup at sealer']
    verts=[cup.matrix_world@v.co for v in cup.data.vertices]
    values['cup_rim_z']=max(v.z for v in verts)
    values['ring_z']=ring.matrix_world.translation.z
    front=bpy.data.objects['Drawer front']
    front_back=max((front.matrix_world@Vector(c)).y for c in front.bound_box)
    rail_clearances=[]
    for rail in [o for o in s.objects if o.name.startswith('Drawer guide rail')]:
        rail_front=min((rail.matrix_world@Vector(c)).y for c in rail.bound_box)
        rail_clearances.append(rail_front-front_back)
    assert all(gap>0 for gap in rail_clearances), 'Guide rail protrudes through drawer front'
    values['guide_rails_behind_front_panel_m']=rail_clearances
    report['frames'][frame]=values
s.frame_set(40)
s.camera=bpy.data.objects['CAM_03_sealer']
s.render.filepath=str(ROOT/'renders/counter_v001_sealer_closed.png')
bpy.ops.render.render(write_still=True)
s.frame_set(1)
# Reopen GLB into an isolated empty scene so exported geometry is actually parsed.
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'exports/counter_v001.glb'))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
report['glb_imported_meshes']=len(meshes)
report['glb_size_bytes']=(ROOT/'exports/counter_v001.glb').stat().st_size
assert len(meshes)>100
assert abs(report['frames'][1]['Sealer_CUP_DRAWER_Y']['world_origin'][1]-.44)<.0001
assert abs(report['frames'][40]['Sealer_CUP_DRAWER_Y']['world_origin'][1]-.628)<.0001
assert abs(report['frames'][40]['cup_rim_z']-1.220)<.0001
(ROOT/'scenes/counter_v001_validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print('VALIDATION_PASSED',report['objects'],len(meshes))
