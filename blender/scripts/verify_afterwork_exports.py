import bpy, json
from pathlib import Path
root=Path(__file__).resolve().parents[2]
folder=root/'playtest/assets'
manifest=json.loads((folder/'manifest.json').read_text())
results={}
for key in ['work','outside']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(folder/(key+'.glb')))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    assert len(meshes)==1,(key,len(meshes))
    ob=meshes[0]
    assert len(ob.data.vertices)>10000
    assert all(len(p.vertices)==3 for p in ob.data.polygons)
    assert len(ob.data.materials)==manifest[key]['materials']
    results[key]={'mesh_objects':len(meshes),'vertices':len(ob.data.vertices),
        'triangles':len(ob.data.polygons),'materials':len(ob.data.materials),
        'dimensions':list(ob.dimensions),'reopened':True}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/'equipment.glb'))
required=['Sealer_CUP_DRAWER_Y','Sealer_HEAT_HEAD_Z','Sealer_SUPPLY_REEL_X','Sealer_WASTE_REEL_X']
assert all(bpy.data.objects.get(name) for name in required)
expected_taps=4 if any(v in manifest['source'] for v in ['v008','v009','v010','v011']) else 2
assert len([o for o in bpy.context.scene.objects if o.name.startswith('Tea tap lever')])==expected_taps
results['equipment']={'reopened':True,'sealer_pivots':required,'tea_tap_levers':expected_taps,'objects':len(bpy.context.scene.objects)}
scene_path=root/'blender/scenes'/manifest['source']
if scene_path.exists():
    bpy.ops.wm.open_mainfile(filepath=str(scene_path))
    floor=bpy.data.objects['Deep shop floor'];assert abs(floor.dimensions.y-9.8)<.001
    sealer=bpy.data.objects['Sealer_CONCEPT_ROOT'];p=sealer.matrix_world.translation
    if 'v011' in manifest['source']:
        assert abs(p.x-.15)<.001 and abs(p.y+.28)<.001 and abs(p.z-1.165)<.001,list(p)
        cap=bpy.data.objects['Stainless pickup cap']
        assert abs(cap.dimensions.y-2.24)<.001
        drawer=bpy.data.objects['Sealer_CUP_DRAWER_Y'].matrix_world.translation
        assert abs(drawer.x-.15)<.001 and abs(drawer.y+.07)<.001,list(drawer)
        results['front_counter']={'width':cap.dimensions.y,'sealer_faces_staff':True,'drawer':list(drawer)}
    else:
        assert abs(p.x-2.05)<.001 and abs(p.y-1.32)<.001,list(p)
    if 'v006' in manifest['source'] or any(v in manifest['source'] for v in ['v008','v009','v010','v011']):
        from mathutils import Vector
        shelf=bpy.data.objects['v006 restored urn load-bearing shelf'];top=max((shelf.matrix_world@Vector(v)).z for v in shelf.bound_box)
        feet=[o for o in bpy.data.objects if o.name.startswith('Urn foot')]
        assert len(feet)==(8 if expected_taps==4 else 4)
        gaps=[min((o.matrix_world@Vector(v)).z for v in o.bound_box)-top for o in feet]
        assert all(abs(g)<.001 for g in gaps),gaps
        if any(v in manifest['source'] for v in ['v010','v011']):
            assert abs(shelf.dimensions.y-3.3)<.001
            assert abs(shelf.location.y-2.4)<.001
            results['extended_shelf']={'front_y':.75,'rear_y':4.05,'top_z':top}
        results['urn_support']={'source_reopened':True,'foot_gaps_m':gaps}
    if expected_taps==4:
        urns=[o for o in bpy.data.objects if o.name.startswith('Tea urn insulated body')]
        assert len(urns)==4
        if any(v in manifest['source'] for v in ['v009','v010','v011']):
            assert all(abs(o.matrix_world.translation.x-2.28)<.001 for o in urns)
            assert all(1.89<o.matrix_world.translation.y<3.71 for o in urns)
            assert not any(o.name.startswith('Front drink line') for o in bpy.data.objects)
        else:
            assert all(abs(o.matrix_world.translation.x+2.45)<.001 for o in urns)
        results['front_drink_line']={'urns':len(urns),'centres':[list(o.matrix_world.translation) for o in urns]}
    results['layout']={'source_reopened':True,'floor_dimensions':list(floor.dimensions),'sealer_position':list(p)}
(folder/'validation.json').write_text(json.dumps(results,indent=2),encoding='utf8')
print('AFTERWORK_GLB_REOPEN_OK',json.dumps(results))
