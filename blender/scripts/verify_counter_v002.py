"""Validate edit-specific geometry, reload saved file and round-trip GLB."""
import bpy,json
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'scenes/counter_v002.blend'))
s=bpy.context.scene;s.frame_set(1);bpy.context.view_layer.update()
report={'blend_opened':True,'objects':len(s.objects),'font_objects':sum(o.type=='FONT' for o in s.objects)}
assert report['font_objects']==0
assert not any(o.name.startswith(('Stock canister','Canister lid','Supply bag','Counter carcass')) for o in s.objects)
panes=[o for o in s.objects if o.name.startswith('Transparent cabinet door')]
assert len(panes)==6
assert all(o.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value==1 for o in panes)
report['clear_glass_doors']=len(panes)
report['recesses']=[]
top=bpy.data.objects['Stainless recessed worktop'].evaluated_get(bpy.context.evaluated_depsgraph_get())
for x in [-1.87,-1.46,-1.05]:
    for y in [.51,.91]:
        origin=top.matrix_world.inverted()@Vector((x,y,1.1))
        hit,loc,normal,index=top.ray_cast(origin,Vector((0,0,-1)),distance=1)
        assert not hit, 'Ingredient well is blocked by worktop geometry'
        report['recesses'].append({'centre':[x,y],'worktop_open':True})
# Check a representative clear assembly surface really remains solid.
hit,loc,normal,index=top.ray_cast(top.matrix_world.inverted()@Vector((0,.5,1.1)),Vector((0,0,-1)),distance=1)
assert hit
report['flat_mix_surface_retained']=True
urns=[o for o in s.objects if o.name.startswith('Tea urn insulated body')]
assert len(urns)==2 and all(o.location.z>2.0 for o in urns)
report['upper_urns']=len(urns)
report['icecream_levers']=len([o for o in s.objects if o.name.startswith('ICE_CREAM_LEVER_')])
assert report['icecream_levers']==3
assert 'ICE_CREAM_MACHINE_ROOT' in s.objects
report['door_pose_checks']={}
for f in [1,80]:
    s.frame_set(f);bpy.context.view_layer.update()
    o=bpy.data.objects['Transparent cabinet door 03']
    report['door_pose_checks'][f]=list(o.matrix_world.translation)
report['limitations']=['Original machine concept; no manufacturer model claimed','No game import or complete collision/operation test','GLB procedural surfaces not baked']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT/'exports/counter_v002.glb'))
report['glb_imported_meshes']=sum(o.type=='MESH' for o in bpy.context.scene.objects)
assert report['glb_imported_meshes']>100
(ROOT/'scenes/counter_v002_validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print('VALIDATION_PASSED',report)
