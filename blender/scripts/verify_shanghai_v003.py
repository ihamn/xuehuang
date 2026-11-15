import bpy,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v003.blend'))
s=bpy.context.scene
targets={'04-dongfangmingzhu':468,'01-shanghaizhongxindasha':632,'03-jinmaodasha':420.5,'02-huanqiujinrongzhongxin':492}
checks=[]
for name,height in targets.items():
 ob=bpy.data.objects[name];zs=[(ob.matrix_world@v.co).z for v in ob.data.vertices];actual=max(zs)-min(zs)
 checks.append({'name':name,'target_height':height,'actual_height':actual,'height_pass':abs(actual-height)<.05})
assert all(v['height_pass'] for v in checks)
assert 'Pearl glazed-sphere lattice' in s.objects
inventory={c.name:[o.name for o in c.all_objects] for c in s.collection.children}
(root/'scenes/shanghai_walk_v003_inventory.json').write_text(json.dumps(inventory,indent=2),encoding='utf8')
(root/'scenes/shanghai_walk_v003_validation.json').write_text(json.dumps({'reopen_ok':True,'heights':checks,'facade_curves':len(bpy.data.collections['WALK_v003_LandmarkFacade'].objects),'game_validation':False},indent=2),encoding='utf8')
print('V003_VALIDATION_OK',checks)
