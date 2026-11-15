"""User-directed front drink line: red tea, green tea, hot water; preserve v006."""
import bpy,math
from mathutils import Matrix,Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v006.blend'))
s=bpy.context.scene
col=bpy.data.collections.new('WALK_FrontDrinkline_v008');s.collection.children.link(col)
prefix=('Urn ','Tea urn','Tea spout','Tea tap','Drip grate')
parts=[o for o in s.objects if o.name.startswith(prefix)]
def centre(o):return sum((o.matrix_world@Vector(v) for v in o.bound_box),Vector())/8
old=[[],[]]
for o in parts:old[0 if centre(o).y>3.435 else 1].append(o)
def transform(source,target):return Matrix.Translation(Vector(target))@Matrix.Rotation(math.pi,4,'Z')@Matrix.Translation(-Vector(source))
# Duplicate the second complete assembly before transforming the originals.
for target_y,drink in [(.90,'hot_water'),(1.50,'spring_tea')]:
 T=transform((2.28,3.15,0),(-2.45,target_y,0))
 for o in old[1]:
  n=o.copy();n.data=o.data.copy() if o.data else None;n.parent=None;col.objects.link(n);n.matrix_world=T@o.matrix_world;n['drink']=drink
for index,(source,target,drink) in enumerate([((2.28,3.72,0),(-2.45,-.30,0),'red_tea'),((2.28,3.15,0),(-2.45,.30,0),'green_tea')]):
 T=transform(source,target);group=set(old[index])
 for o in old[index]:
  if o.parent not in group:o.matrix_world=T@o.matrix_world
  o['drink']=drink
T=transform((2.23,3.12,0),(-2.40,.30,0))
for o in list(s.objects):
 if o.name.startswith(('Upper rack','Under shelf light')) or o.name=='v006 restored urn load-bearing shelf':o.matrix_world=T@o.matrix_world
# Widen the rack for four barrels and clear the former replenishment shelf from their space.
rack=bpy.data.objects['v006 restored urn load-bearing shelf'];rack.location.y=.60;rack.dimensions.y=2.85
for o in list(s.objects):
 if o.name.startswith('Supply shelf') and not o.name.startswith('Supply shelf support'):
  o.location.y=3.75;o.dimensions.y=3.80
 elif o.name.startswith('Supply shelf support') and o.location.y<1.85:bpy.data.objects.remove(o,do_unlink=True)
 elif o.name.startswith('Unbranded supply carton') and o.location.y<1.85:bpy.data.objects.remove(o,do_unlink=True)
steel=bpy.data.materials['Brushed stainless steel'];dark=bpy.data.materials['Graphite powder coat'];glass=bpy.data.materials['Clear cabinet glass']
def box(name,loc,size,mat,bevel=.005):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 for c in list(o.users_collection):c.objects.unlink(o)
 col.objects.link(o);o.data.materials.append(mat)
 if bevel:b=o.modifiers.new('Soft folded edges','BEVEL');b.width=bevel;b.segments=2
 return o
box('Front drink line worktop',(-2.43,-.35,1.00),(.82,2.58,.055),steel)
box('Front drink line rear',(-2.80,-.35,.58),(.025,2.56,.82),steel)
for y in [-1.62,-.78,.06,.90]:box('Front drink line divider',(-2.43,y,.58),(.76,.025,.82),steel)
box('Front drink line bottom',(-2.43,-.35,.18),(.76,2.56,.03),steel)
for y in [-1.20,-.36,.48]:
 box('Front drink line glass door',(-2.045,y,.58),(.008,.78,.73),glass,.001)
 for z in [.215,.945]:box('Front drink line door rail',(-2.04,y,z),(.02,.80,.026),steel)
 box('Front drink line door handle',(-2.015,y+.29,.80),(.025,.17,.018),dark)
 for z in [.40,.65]:box('Front drink line internal shelf',(-2.43,y,z),(.70,.78,.015),steel)
s['version']='shanghai_walk_v008_front_three_urns'
s['front_urns']='red_tea, green_tea, hot_water, spring_tea; positions and dimensions are layout estimates'
s.camera.location=(-.65,-1.7,1.85);s.camera.rotation_euler=(Vector((-2.40,.3,1.60))-s.camera.location).to_track_quat('-Z','Y').to_euler();s.camera.data.lens=23
s.render.resolution_x=1200;s.render.resolution_y=850;s.render.resolution_percentage=100;s.cycles.samples=16;s.cycles.use_denoising=True
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v008.blend'))
s.render.filepath=str(root/'renders/shanghai_walk_v008_front_urns.png');bpy.ops.render.render(write_still=True)
print('FRONT_FOUR_URNS_V008_OK')
