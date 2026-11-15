"""Map/control-point and reference-driven skyline correction. No photo textures."""
import bpy,math,json
from pathlib import Path
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v002.blend'))
s=bpy.context.scene
old=json.loads((root/'scenes/shanghai_alignment.json').read_text());new=json.loads((root/'scenes/shanghai_alignment_v003.json').read_text())
def geo(a):
 r=a['rotation_row'];k=a['scale_xy'];t=a['translation_xy']
 return Matrix(((k*r[0][0],k*r[1][0],0,t[0]),(k*r[0][1],k*r[1][1],0,t[1]),(0,0,1,0),(0,0,0,1)))
shop=Matrix.Rotation(-math.radians(14),4,'Z')@Matrix.Translation(Vector((210,100,0)))
delta=shop@geo(new)@geo(old).inverted()@shop.inverted()
names=new['names'];source_names=['Shanghai-08-River','Shanghai-09-Floor','Object001','Object002']
for ob in s.objects:
 if ob.type=='MESH' and (ob.name.startswith('CITY_') or ob.name in names+source_names):ob.matrix_world=delta@ob.matrix_world
col=bpy.data.collections.new('WALK_v003_LandmarkFacade');s.collection.children.link(col)
def material(name,color,rough,metal,emit=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF']
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emit;return m
silver=material('v003 brushed aluminium mullions',(.40,.44,.46),.35,.75)
gold=material('v003 Jin Mao warm silver',(.36,.33,.26),.4,.6)
glass=material('v003 curtainwall pale blue glass',(.14,.23,.30),.20,.65,.018)
def curve(name,paths,r,mat):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=0;cu.resolution_u=1
 for path in paths:
  if len(path)<2:continue
  sp=cu.splines.new('POLY');sp.points.add(len(path)-1)
  for p,v in zip(sp.points,path):p.co=(*v,1)
 ob=bpy.data.objects.new(name,cu);col.objects.link(ob);cu.materials.append(mat);return ob
targets={'04-dongfangmingzhu':468,'01-shanghaizhongxindasha':632,'03-jinmaodasha':420.5,'02-huanqiujinrongzhongxin':492}
height_report=[]
for name,height in targets.items():
 ob=bpy.data.objects[name];points=[ob.matrix_world@v.co for v in ob.data.vertices];lo=min(v.z for v in points);hi=max(v.z for v in points)
 ratio=height/(hi-lo)
 ob.matrix_world=Matrix.Diagonal((1,1,ratio,1))@Matrix.Translation((0,0,-lo))@ob.matrix_world
 height_report.append({'name':name,'height_before':hi-lo,'height_after':height,'source':'Published official total height; normalized source ground to zero','z_scale':ratio})

# Use the actual source surfaces: horizontal intersections and surface-following
# vertical mullions, instead of arbitrary world-space glowing rectangles.
facade_report=[]
for name,spacing,count in [('01-shanghaizhongxindasha',4.5,72),('02-huanqiujinrongzhongxin',4.5,52),('03-jinmaodasha',4.5,48)]:
 ob=bpy.data.objects[name];points=[ob.matrix_world@v.co for v in ob.data.vertices];height=targets[name]
 ob.data.materials.clear();ob.data.materials.append(glass if not name.startswith('03') else gold)
 for p in ob.data.polygons:p.material_index=0
 edges=[(points[e.vertices[0]],points[e.vertices[1]]) for e in ob.data.edges]
 rings=[]
 # Intersect triangles with planes. Using edge intersections per face preserves
 # the profile even on coarse meshes whose vertical edges span many floors.
 for zi in range(2,int(height/spacing)):
  z=zi*spacing
  for face in ob.data.polygons:
   ids=face.vertices;hits=[]
   for ia,ib in zip(ids,list(ids[1:])+[ids[0]]):
    a,b=points[ia],points[ib]
    if (a.z-z)*(b.z-z)<0:hits.append(a+(b-a)*((z-a.z)/(b.z-a.z)))
   if len(hits)==2 and (hits[0]-hits[1]).length>.15:rings.append(hits)
 curve(name+' floor spandrel lines',rings,.10,silver)
 # The fitted map axis is independent of the asymmetric low-rise podium.
 raw_axis=Vector((*new['axes'][name]['xy'],0));axis=shop@geo(new)@raw_axis
 bvh=BVHTree.FromPolygons(points,[list(p.vertices) for p in ob.data.polygons],all_triangles=False)
 paths=[]
 for j in range(count):
  path=[]
  for zi in range(3,int(height/spacing)-2):
   z=zi*spacing;theta=math.tau*j/count
   if name.startswith('01'):theta+=math.radians(120)*z/height
   radial=Vector((math.cos(theta),math.sin(theta),0));center=Vector((axis.x,axis.y,z))
   hit,normal,idx,distance=bvh.ray_cast(center+radial*220,-radial,220)
   if hit is not None:path.append(hit+radial*.14)
  if len(path)>3:paths.append(path)
 curve(name+' surface mullions',paths,.12,silver)
 facade_report.append({'name':name,'floor_spacing_trial_m':spacing,'horizontal_segments':len(rings),'vertical_paths':len(paths),'notes':'Added visual approximation, not construction detailing; Shanghai Tower spacing/twist informed by design paper'})

# The Pearl is a lattice-glazed landmark rather than a solid pink ornament.
pearl=bpy.data.objects['04-dongfangmingzhu']
frame=material('v003 pearl champagne structure',(.42,.38,.31),.45,.45)
rose=material('v003 pearl muted rose glazing',(.22,.065,.10),.28,.35,.05)
pearl.data.materials.clear();pearl.data.materials.append(frame);pearl.data.materials.append(rose)
for p in pearl.data.polygons:
 z=(pearl.matrix_world@p.center).z;p.material_index=1 if 86<z<168 or 295<z<355 else 0
 p.use_smooth=True
# Very fine diamond lattice follows the surface of the imported main spheres.
raw_axis=Vector((*new['axes']['04-dongfangmingzhu']['xy'],0));axis=shop@geo(new)@raw_axis
points=[pearl.matrix_world@v.co for v in pearl.data.vertices]
bvh=BVHTree.FromPolygons(points,[list(p.vertices) for p in pearl.data.polygons],all_triangles=False)
lattice=[]
for zlo,zhi in [(88,168),(295,355)]:
 for direction in [-1,1]:
  for j in range(36):
   path=[]
   for zi in range(int(zlo),int(zhi)+1,2):
    theta=math.tau*j/36+direction*(zi-zlo)/38;rad=Vector((math.cos(theta),math.sin(theta),0));center=Vector((axis.x,axis.y,zi))
    hit,normal,idx,distance=bvh.ray_cast(center+rad*90,-rad,90)
    if hit is not None:path.append(hit+rad*.12)
   if len(path)>3:lattice.append(path)
curve('Pearl glazed-sphere lattice',lattice,.095,silver)

# Enrich the local viewpoint without relocating the opposite bank to suit a photo.
# Sizes below are trial dimensions, not a measured railing reconstruction.
bronze=material('v003 promenade dark metal',(.045,.048,.05),.42,.7)
curve('Promenade infill bars',[[Vector((313,y,.28)),Vector((313,y,1.22))] for y in [i*.32-56 for i in range(230)]],.018,bronze)
wm=bpy.data.materials['Walk Huangpu night water'];p=wm.node_tree.nodes['Principled BSDF'];p.inputs['Roughness'].default_value=.31
noise=next(x for x in wm.node_tree.nodes if x.type=='TEX_NOISE');noise.inputs['Scale'].default_value=.24;noise.inputs['Detail'].default_value=3
s['version']='shanghai_walk_v003';s['scope']='Reference-driven skyline refinement; estimated facade details; simplified surrounding city remains'
s['map_fit_residuals_m']=new['residuals_m']
s.camera=bpy.data.objects['CAM_walk_river'];s.cycles.samples=48
s.render.resolution_x=1440;s.render.resolution_y=960;s.render.resolution_percentage=100
(root/'scenes/shanghai_v003_reference_changes.json').write_text(json.dumps({'heights':height_report,'facades':facade_report,'map_residuals_m':new['residuals_m'],'source_geo_method':new['method']},indent=2),encoding='utf8')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v003.blend'))
s.render.filepath=str(root/'renders/shanghai_walk_v003_river.png');bpy.ops.render.render(write_still=True)
print('REFERENCE_V003_READY')
