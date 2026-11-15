"""Replace distorted independent sphere components with exact spherical shells.
Preserve v003 and all unrelated scenery. Geometry controls are not engineering drawings.
"""
import bpy,bmesh,math,json
from pathlib import Path
from collections import defaultdict
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v003.blend'))
s=bpy.context.scene;o=bpy.data.objects['04-dongfangmingzhu'];mesh=o.data
parent=list(range(len(mesh.vertices)))
def find(i):
 while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
 return i
for e in mesh.edges:
 a,b=map(find,e.vertices)
 if a!=b:parent[b]=a
parts=defaultdict(list)
for v in mesh.vertices:parts[find(v.index)].append(v.index)
remove=set();removed=[];centers=[]
for key,ids in parts.items():
 pts=[o.matrix_world@mesh.vertices[i].co for i in ids]
 lo=[min(p[j] for p in pts) for j in range(3)];hi=[max(p[j] for p in pts) for j in range(3)]
 inside=any(lo[2]>=a and hi[2]<=b for a,b in [(65,120),(250,295),(334,350)])
 if inside:
  remove.update(ids);removed.append({'id':key,'vertices':len(ids),'lo':lo,'hi':hi})
  if hi[0]-lo[0]>45 and lo[2]<120:centers.append(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2))
assert centers,'Lower sphere component must be identified before changing the source'
axis=Vector((sum(x for x,y in centers)/len(centers),sum(y for x,y in centers)/len(centers),0))
bm=bmesh.new();bm.from_mesh(mesh);bm.verts.ensure_lookup_table()
bmesh.ops.delete(bm,geom=[bm.verts[i] for i in sorted(remove)],context='VERTS');bm.to_mesh(mesh);bm.free();mesh.update()
old=bpy.data.objects.get('Pearl glazed-sphere lattice')
if old:bpy.data.objects.remove(old,do_unlink=True)
col=bpy.data.collections.new('WALK_v004_PearlSpheres');s.collection.children.link(col)
assembly=bpy.data.objects.new('Pearl_Assembly_v004',None);col.objects.link(assembly)
assembly['scope']='Editable main sphere shells and glazing lattice; existing source tower preserved'
def mat(name,color,rough,metal,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF']
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 p.inputs['Coat Weight'].default_value=.25;p.inputs['Coat Roughness'].default_value=.16
 p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emit;return m
rose=mat('v004 muted rose glazed panels',(.22,.055,.082),.29,.32,.035)
window=mat('v004 observation glazing band',(.10,.16,.19),.18,.50,.012)
silver=mat('v004 warm silver glazing frame',(.45,.41,.34),.33,.65)
concrete=mat('v004 warm concrete tower columns',(.40,.40,.36),.65,.05)
steel=mat('v004 antenna steel',(.20,.23,.25),.38,.60)
# Retained columns inherited alternating rose slots from the old height mask.
# Give the structure its own material instead of classifying long faces by height.
o.data.materials.clear();o.data.materials.append(concrete);o.data.materials.append(steel)
for p in o.data.polygons:p.material_index=1 if (o.matrix_world@p.center).z>349 else 0
def curves(name,paths,depth,m):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=depth;cu.bevel_resolution=1;cu.resolution_u=1
 for path in paths:
  sp=cu.splines.new('POLY');sp.points.add(len(path)-1)
  for p,v in zip(sp.points,path):p.co=(*v,1)
 ob=bpy.data.objects.new(name,cu);col.objects.link(ob);cu.materials.append(m);ob.parent=assembly;return ob
def sphere(name,z,r,segments=128,rings=64):
 verts=[(0,0,-r)]
 for j in range(1,rings):
  lat=-math.pi/2+math.pi*j/rings
  verts.extend([(r*math.cos(lat)*math.cos(math.tau*i/segments),r*math.cos(lat)*math.sin(math.tau*i/segments),r*math.sin(lat)) for i in range(segments)])
 north=len(verts);verts.append((0,0,r));faces=[]
 for i in range(segments):faces.append((0,1+(i+1)%segments,1+i))
 for j in range(rings-2):
  start=1+j*segments;nextrow=start+segments
  for i in range(segments):faces.append((start+i,start+(i+1)%segments,nextrow+(i+1)%segments,nextrow+i))
 last=1+(rings-2)*segments
 for i in range(segments):faces.append((last+i,last+(i+1)%segments,north))
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();me.materials.append(rose);me.materials.append(window)
 ob=bpy.data.objects.new(name,me);col.objects.link(ob);ob.parent=assembly;ob.location=(axis.x,axis.y,z)
 ob['radius_m']=r;ob['center_height_m']=z;ob['shape']='Exact sphere; unit object scale; band is material only'
 for p in me.polygons:p.use_smooth=True;p.material_index=1 if abs(p.center.z)<r*.08 else 0
 paths=[]
 count=36 if r>10 else 20
 for direction in [-1,1]:
  for j in range(count):
   path=[]
   for k in range(97):
    lat=-1.45+2.9*k/96;theta=math.tau*j/count+direction*lat*1.6;rr=r+.035
    path.append((axis.x+rr*math.cos(lat)*math.cos(theta),axis.y+rr*math.cos(lat)*math.sin(theta),z+rr*math.sin(lat)))
   paths.append(path)
 curves(name+' diagonal glazing lattice',paths,.055 if r>10 else .035,silver)
 paths=[]
 for lat in [-.08,.08]:
  rr=r+.045;paths.append([(axis.x+rr*math.cos(lat)*math.cos(math.tau*i/192),axis.y+rr*math.cos(lat)*math.sin(math.tau*i/192),z+rr*math.sin(lat)) for i in range(193)])
 curves(name+' observation belt rims',paths,.075 if r>10 else .04,silver)
 return ob
lower=sphere('Pearl_MainSphere_Lower_v004',93,25)
upper=sphere('Pearl_MainSphere_Upper_v004',272.5,22.5)
capsule=sphere('Pearl_SpaceCapsule_v004',342,7,96,48)
report={'version':'v004','removed_source_components':removed,'axis_xy':list(axis)[:2],
 'spheres':[{'name':ob.name,'radius':ob['radius_m'],'center_z':ob['center_height_m'],'scale':list(ob.scale)} for ob in [lower,upper,capsule]],
 'known_dimensions':'Main sphere diameters 50m and 45m; capsule diameter 14m. Center heights use midpoints of the previously cited level ranges.',
 'estimated_details':'Glazing count, frame thickness, belt appearance and connection treatment are visual estimates, not construction detailing.',
 'game_validation':False}
s['version']='shanghai_walk_v004';s['scope']='Exact sphere shell repair; preserved v003 city and tower; no whole-band sphere compression'
s.camera=bpy.data.objects['CAM_walk_river'];s.cycles.samples=40
(root/'scenes/pearl_v004_changes.json').write_text(json.dumps(report,indent=2),encoding='utf8')
s.render.filepath=str(root/'renders/shanghai_walk_v004_river.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v004.blend'))
s.render.filepath=str(root/'renders/shanghai_walk_v004_river.png');bpy.ops.render.render(write_still=True)
# An orthographic inspection makes shape independent of perspective and viewpoint.
keep={o.name,assembly.name}|{x.name for x in col.objects}
for ob in s.objects:
 if ob.type in {'MESH','CURVE'} and ob.name not in keep:ob.hide_render=True
w=bpy.data.worlds.new('v004 neutral inspection world');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.24,.27,.30,1);w.node_tree.nodes['Background'].inputs[1].default_value=.65;s.world=w
ld=bpy.data.lights.new('v004 sphere inspection softbox','AREA');ld.energy=140000;ld.shape='DISK';ld.size=100
light=bpy.data.objects.new(ld.name,ld);s.collection.objects.link(light)
cd=bpy.data.cameras.new('v004 orthographic sphere inspection');cd.type='ORTHO';cd.clip_end=2000;cd.ortho_scale=65
cam=bpy.data.objects.new(cd.name,cd);s.collection.objects.link(cam);s.camera=cam
s.render.resolution_x=960;s.render.resolution_y=960;s.render.resolution_percentage=100;s.cycles.samples=32
for name,ob in [('lower',lower),('upper',upper)]:
 target=ob.location.copy();cam.location=target+Vector((-180,-50,0));cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
 light.location=target+Vector((-90,-70,65));light.rotation_euler=(target-light.location).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=str(root/'renders'/f'pearl_v004_{name}_shape_check.png');bpy.ops.render.render(write_still=True)
print('PEARL_V004_COMPLETE')
