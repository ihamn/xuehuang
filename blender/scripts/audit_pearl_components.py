import bpy,json
from pathlib import Path
from collections import defaultdict
r=Path(r'D:/moniji/blender');bpy.ops.wm.open_mainfile(filepath=str(r/'scenes/shanghai_walk_v003.blend'))
o=bpy.data.objects['04-dongfangmingzhu'];m=o.data;parent=list(range(len(m.vertices)))
def find(i):
 while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
 return i
for e in m.edges:
 a,b=map(find,e.vertices)
 if a!=b:parent[b]=a
parts=defaultdict(list)
for v in m.vertices:parts[find(v.index)].append(v.index)
records=[]
for key,ids in parts.items():
 pts=[o.matrix_world@m.vertices[i].co for i in ids];lo=[min(p[j] for p in pts) for j in range(3)];hi=[max(p[j] for p in pts) for j in range(3)]
 if len(ids)>20:records.append({'key':key,'vertices':len(ids),'lo':lo,'hi':hi,'size':[hi[j]-lo[j] for j in range(3)]})
records.sort(key=lambda x:x['lo'][2]);(r/'scenes/pearl_component_audit.json').write_text(json.dumps(records,indent=2))
print('COMPONENTS',len(parts))
for v in records:print(v)
