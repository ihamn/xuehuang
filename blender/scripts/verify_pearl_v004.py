import bpy,json,math
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v004.blend'))
s=bpy.context.scene;checks=[]
for name,r,z in [('Pearl_MainSphere_Lower_v004',25,93),('Pearl_MainSphere_Upper_v004',22.5,272.5),('Pearl_SpaceCapsule_v004',7,342)]:
 ob=bpy.data.objects[name];m=ob.data
 radii=[v.co.length for v in m.vertices];ext=[max(v.co[i] for v in m.vertices)-min(v.co[i] for v in m.vertices) for i in range(3)]
 edge_use={}
 for p in m.polygons:
  ids=list(p.vertices)
  for a,b in zip(ids,ids[1:]+ids[:1]):
   key=tuple(sorted((a,b)));edge_use[key]=edge_use.get(key,0)+1
 report={'name':name,'radius':r,'diameter_xyz':ext,'center_z':ob.location.z,'scale':list(ob.scale),
  'radius_max_error':max(abs(v-r) for v in radii),'closed_shell':all(n==2 for n in edge_use.values())}
 assert max(ext)-min(ext)<.0001 and all(abs(v-2*r)<.0001 for v in ext)
 assert report['radius_max_error']<.0001 and report['closed_shell']
 assert abs(ob.location.z-z)<.0001 and all(abs(v-1)<.00001 for v in ob.scale)
 checks.append(report)
assert 'Pearl glazed-sphere lattice' not in s.objects
assert '04-dongfangmingzhu' in s.objects
body=bpy.data.objects['04-dongfangmingzhu'];height=max((body.matrix_world@v.co).z for v in body.data.vertices)
assert abs(height-468)<.01
inventory={c.name:[o.name for o in c.all_objects] for c in s.collection.children}
(root/'scenes/shanghai_walk_v004_inventory.json').write_text(json.dumps(inventory,indent=2),encoding='utf8')
(root/'scenes/pearl_v004_validation.json').write_text(json.dumps({'reopen_ok':True,'sphere_checks':checks,'old_warped_lattice_removed':True,'tower_top':height,'game_validation':False},indent=2),encoding='utf8')
s.render.filepath=str(root/'renders/shanghai_walk_v004_river.png')
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v004.blend'))
print('V004_SPHERES_VALIDATED',checks)
