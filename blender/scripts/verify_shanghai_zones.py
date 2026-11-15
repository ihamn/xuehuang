import bpy,sys,json
from pathlib import Path
root=Path(__file__).resolve().parents[1];sys.path.insert(0,str(root/'scripts'))
from shanghai_zone_loader import ShanghaiZoneLoader
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_partition_v001.blend'))
assert 'Text' not in bpy.context.scene.objects
manifest=json.loads((root/'scenes/shanghai_zones.json').read_text(encoding='utf8'))
assert manifest['source_city_polygons']==manifest['partition_city_polygons']
assert all((root/z['file']).exists() for z in manifest['zones'])
bpy.ops.wm.read_factory_settings(use_empty=True)
loader=ShanghaiZoneLoader(root)
# Diagnostic coordinate only, not the final shop location.
position=(-3000,1800)
loader.request('work',position)
while not loader.tick(8):pass
work=len(loader.loaded)
loader.request('exit',position);loader.tick(2)
loader.request('work',position)
while not loader.tick(8):pass
assert len(loader.loaded)==work
loader.request('outdoors',position)
while not loader.tick(8):pass
assert len(loader.loaded)==len(manifest['zones'])
full=len(loader.loaded)
loader.request('work',position)
while not loader.tick(8):pass
assert len(loader.loaded)==work
assert len(bpy.context.scene.collection.children)==work
report={'reopen_ok':True,'no_label_mesh':True,'polygon_conservation':True,'all_zone_files_exist':True,
 'work_loaded_zones':work,'outdoors_loaded_zones':full,'cancel_exit_and_return_ok':True,
 'position_is_diagnostic_only':True,'game_validation':False}
(root/'scenes/shanghai_zone_validation.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print('ZONE_VALIDATION',json.dumps(report))
