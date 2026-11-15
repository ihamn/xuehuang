"""Art candidate: a fictional shop/street insert in approximately aligned Shanghai.
Source city is kept outside the local replacement strip. Not a surveyed reconstruction.
"""
import bpy,math,json,random,bmesh
from pathlib import Path
from mathutils import Matrix,Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_aligned_v001.blend'))
s=bpy.context.scene;random.seed(31)
angle=math.radians(14);anchor=Vector((-210,-100,0))
world_to_local=Matrix.Rotation(-angle,4,'Z')@Matrix.Translation(-anchor)
for ob in list(s.objects):
 if ob.type=='MESH':ob.matrix_world=world_to_local@ob.matrix_world
 elif ob.type in {'LIGHT','CAMERA'}:bpy.data.objects.remove(ob,do_unlink=True)
# Remove source faces in the explicitly fictional replacement street strip only.
removed=0
for col in list(s.collection.children):
 if not col.name.startswith('CITY_'):continue
 for ob in list(col.objects):
  bm=bmesh.new();bm.from_mesh(ob.data)
  faces=[]
  for f in bm.faces:
   p=ob.matrix_world@f.calc_center_median()
   if -65<p.x<260 and -44<p.y<38:faces.append(f)
  removed+=len(faces);bmesh.ops.delete(bm,geom=faces,context='FACES');bm.to_mesh(ob.data);bm.free()

def coll(name):
 c=bpy.data.collections.new(name);s.collection.children.link(c);return c
active=coll('WALK_StreetShell')
def mat(name,color,rough=.5,metal=0,emit=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if emit:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emit
 return m
stone=mat('Walk pale limestone',(.39,.32,.23));trim=mat('Walk cornice stone',(.60,.50,.34));dark=mat('Walk dark bronze',(.025,.035,.045),.3,.65)
paving=mat('Walk stone paving',(.13,.15,.16),.65);warm=mat('Walk warm shop windows',(1,.55,.22),.4,0,1.4)
blue=mat('Walk skyline blue',(.035,.10,.16),.26,.5);gold=mat('Walk warm light',(1,.65,.29),.3,0,4)
def box(name,loc,size,m,bevel=0):
 verts=[(x*size[0]/2,y*size[1]/2,z*size[2]/2) for x,y,z in [(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)])
 o=bpy.data.objects.new(name,mesh);o.location=loc;active.objects.link(o);mesh.materials.append(m)
 if bevel:b=o.modifiers.new('Rounded edges','BEVEL');b.width=bevel;b.segments=2
 return o
def cylinder(name,loc,r,h,m):
 verts=[(r*math.cos(i*math.tau/16),r*math.sin(i*math.tau/16),z) for z in [-h/2,h/2] for i in range(16)]
 faces=[tuple(reversed(range(16))),tuple(range(16,32))]+[(i,(i+1)%16,(i+1)%16+16,i+16) for i in range(16)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);o=bpy.data.objects.new(name,mesh);o.location=loc;active.objects.link(o);mesh.materials.append(m);return o
def area(name,loc,target,energy,color,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);active.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def camera(name,loc,target,lens):
 d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc
 o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.lens=lens;d.clip_end=10000;return o

# Shared skyline material: restrained luminous windows, no external textures.
citymat=mat('Walk city limestone with window bands',(.28,.30,.32),.6)
nodes=citymat.node_tree.nodes;links=citymat.node_tree.links;p=nodes.get('Principled BSDF')
geo=nodes.new('ShaderNodeNewGeometry');sep=nodes.new('ShaderNodeSeparateXYZ');links.new(geo.outputs['Position'],sep.inputs[0])
mult=nodes.new('ShaderNodeMath');mult.operation='MULTIPLY';mult.inputs[1].default_value=.31;links.new(sep.outputs['Z'],mult.inputs[0])
fract=nodes.new('ShaderNodeMath');fract.operation='FRACT';links.new(mult.outputs[0],fract.inputs[0])
less=nodes.new('ShaderNodeMath');less.operation='LESS_THAN';less.inputs[1].default_value=.16;links.new(fract.outputs[0],less.inputs[0])
p.inputs['Emission Color'].default_value=(.8,.53,.24,1);links.new(less.outputs[0],p.inputs['Emission Strength'])
for ob in s.objects:
 if ob.type!='MESH':continue
 if ob.name.startswith('CITY_'):
  ob.data.materials.clear();ob.data.materials.append(citymat)
  for p in ob.data.polygons:p.material_index=0
 elif ob.name[:2] in ['01','02','03','04']:
  ob.data.materials.clear();ob.data.materials.append(citymat)
  for p in ob.data.polygons:p.material_index=0
 elif ob.name.endswith('River'):
  water=mat('Walk Huangpu night water',(.008,.035,.05),.2,.65)
  n=water.node_tree.nodes;l=water.node_tree.links;noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.8
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.3;bump.inputs['Distance'].default_value=.13
  l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],n.get('Principled BSDF').inputs['Normal'])
  ob.data.materials.clear();ob.data.materials.append(water)

# Actual counter_v002, kept in original relative dimensions.
before=set(s.objects)
with bpy.data.libraries.load(str(root/'scenes/counter_v002.blend'),link=False) as (src,dst):
 dst.collections=[n for n in src.collections if n in ['01_Architecture','02_Counters_Storage','03_Equipment','04_Service_Props']]
shop=coll('WALK_ShopDetail')
for c in dst.collections:shop.children.link(c)
for o in set(s.objects)-before:
 if o.parent is None:o.location.z+=.16
active=shop
box('Shop ceiling',(0,-.65,3.18),(5.9,4.6,.16),stone)
box('Shop right wall',(2.93,-.7,1.65),(.16,4.5,3.3),stone)
box('Shop left wall',(-2.93,-.7,1.65),(.16,4.5,3.3),stone)
box('Shop front lintel',(0,-2.95,2.85),(6,.22,.62),dark,.02)
for x in [-2.85,.7,2.85]:box('Shop front mullion',(x,-2.95,1.45),(.10,.12,2.8),dark,.01)
box('Window low sill',(-1.1,-2.95,.42),(3.45,.16,.75),stone)
# Window opening is intentionally unglazed in this first view candidate; door is open.
box('Shop warm canopy',(0,-3.35,2.64),(6,.85,.12),dark,.03)
box('Canopy light',(0,-3.5,2.565),(5.7,.08,.025),gold)
area('Shop ceiling light',(0,-.6,2.95),(0,.5,.8),220,(1,.78,.52),3)
area('Shop entry light',(0,-2.7,2.5),(0,-5,0),120,(1,.66,.35),2)

active=bpy.data.collections['WALK_StreetShell']
box('Replacement street paving',(95,-10,-.02),(330,62,.30),paving)
# Real size paving joints rather than coarse terrain blocks.
for x in range(-60,261,2):box('Paving transverse seam',(x,-10,.135),(.018,26,.008),dark)
for y in [-22,-18,-14,-10,-6,-3]:box('Paving longitudinal seam',(98,y,.14),(325,.025,.008),dark)
for x in range(-48,250,18):
 for side in [-1,1]:
  if side==1 and abs(x)<12:continue
  cy=8 if side==1 else -33;face=2 if side==1 else -27;h=random.choice([12,15,18]);w=16
  box('Street facade mass',(x,cy,h/2),(w,12,h),stone,.12)
  for z in [3.6,7.3,10.8,h]:box('Facade cornice',(x,face,z),(w+.35,.50,.28),trim,.04)
  for xx in [x-6,x-2,x+2,x+6]:
   box('Ground shop surround',(xx,face,1.75),(3,.3,3.1),dark,.04)
   box('Ground shop warm glass',(xx,face+(-.18 if side==1 else .18),1.7),(2.65,.035,2.7),warm)
   for z in range(5,h-1,3):
    box('Upper window surround',(xx,face,z),(1.8,.22,2.1),trim,.03)
    box('Upper window dark pane',(xx,face+(-.13 if side==1 else .13),z),(1.4,.025,1.75),dark)
  for xx in [x-7.8,x+7.8]:box('Facade pilaster',(xx,face,h/2),(.35,.5,h),trim,.03)
active=coll('WALK_StreetDetail')
for x in range(-30,251,24):
 for y in [-4,-24]:
  cylinder('Streetlamp base',(x,y,.3),.20,.5,dark);cylinder('Streetlamp pole',(x,y,2.1),.055,3.8,dark)
  box('Streetlamp lantern',(x,y,4.08),(.4,.4,.55),gold,.07)
  area('Streetlamp pool',(x,y,4),(x,y,0),160,(1,.66,.32),2)
for x in [12,60,132,204]:
 box('Bench seat',(x,-3,.55),(2,.5,.13),stone,.05)
 for dx in [-.75,.75]:box('Bench foot',(x+dx,-3,.3),(.13,.4,.5),dark)

active=coll('WALK_RiverDetail')
# Candidate observation platform, precise embankment position remains a design estimate.
box('Observation terrace',(305,-20,.05),(18,75,.25),paving)
for y in range(-56,17,3):
 cylinder('River railing post',(313,y,.7),.045,1.3,dark)
for z in [.35,1.25]:box('River railing rail',(313,-20,z),(.07,75,.07),dark,.02)

s.world.node_tree.nodes['Background'].inputs[0].default_value=(.055,.095,.18,1)
s.world.node_tree.nodes['Background'].inputs[1].default_value=.35
active=bpy.data.collections['WALK_StreetShell']
sun=bpy.data.lights.new('Blue hour sky','SUN');sun.energy=.7;sun.color=(.43,.60,1);sun.angle=.25
ob=bpy.data.objects.new('Blue hour sky',sun);active.objects.link(ob);ob.rotation_euler=(.45,-.5,.2)
cams={'shop':camera('CAM_walk_shop',(9,-15,2.7),(0,-.6,1.4),38),
 'street':camera('CAM_walk_street',(0,-12,1.7),(265,-12,14),36),
 'river':camera('CAM_walk_river',(305,-20,1.7),(1400,-450,200),30)}
s.cycles.samples=32;s.render.resolution_x=1440;s.render.resolution_y=960;s.render.resolution_percentage=100
s['scope']='Art candidate; fictional replacement street; approximate geographic alignment; not Miliastra implementation'
s['shop_anchor_east_north']=list(anchor);s['street_rotation_degrees']=14;s['source_faces_removed_for_local_insert']=removed
s.camera=cams['shop'];bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
for name,c in cams.items():
 s.camera=c;s.render.filepath=str(root/'renders'/('shanghai_walk_v001_'+name+'.png'));bpy.ops.render.render(write_still=True)
s.camera=cams['shop'];bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
(root/'scenes/shanghai_walk_v001_inventory.json').write_text(json.dumps({c.name:len(c.all_objects) for c in s.collection.children},indent=2),encoding='utf8')
print('WALK_BUILD_COMPLETE',removed)
