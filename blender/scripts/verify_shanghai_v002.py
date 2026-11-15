import bpy,json
from pathlib import Path
r=Path(r'D:/moniji/blender');bpy.ops.wm.open_mainfile(filepath=str(r/'scenes/shanghai_walk_v002.blend'))
s=bpy.context.scene
inventory={c.name:[o.name for o in c.all_objects] for c in s.collection.children}
(r/'scenes/shanghai_walk_v002_inventory.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf8')
print('V002_REOPEN_OK',len(s.objects),s['version'])
