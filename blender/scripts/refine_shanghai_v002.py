"""A separate, more restrained material/depth candidate; preserve v001."""
import bpy,math,random,json
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
s=bpy.context.scene;random.seed(72)
details=bpy.data.collections.new('WALK_RealismDetail');s.collection.children.link(details)
def mat(name,color,rough=.5,metal=0,emit=0,transmission=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF']
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emit;p.inputs['Transmission Weight'].default_value=transmission
 return m
stone=mat('v002 pale sandstone',(.42,.37,.29),.76)
wood=mat('v002 interior oak',(.18,.085,.032),.55)
bronze=mat('v002 bronze window frame',(.075,.055,.035),.32,.68)
glass=mat('v002 storefront glass',(.80,.89,.95),.09,0,0,1)
warmwall=mat('v002 shop interior plaster',(.55,.43,.28),.8)
def box(name,loc,size,m):
 verts=[(x*size[0]/2,y*size[1]/2,z*size[2]/2) for x,y,z in [(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)])
 mesh.materials.append(m);o=bpy.data.objects.new(name,mesh);details.objects.link(o);o.location=loc;return o
def area(name,loc,target,energy,color,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=energy;d.color=color;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);details.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def replace(ob,m):ob.data.materials.clear();ob.data.materials.append(m)

# Real depth behind the former luminous window panels.
for ob in list(s.objects):
 if ob.name.startswith('Street facade mass'):
  top=ob.location.z+ob.dimensions.z/2;ob.dimensions.z=top-3.5;ob.location.z=(top+3.5)/2
  x,y=ob.location.x,ob.location.y;side=1 if y>0 else -1;front=y-side*6
  box('v002 interior back wall',(x,front+side*3.6,1.75),(16,.14,3.5),warmwall)
  box('v002 interior floor',(x,front+side*1.8,.09),(16,3.6,.16),stone)
  box('v002 interior ceiling',(x,front+side*1.8,3.45),(16,3.6,.12),warmwall)
  for xx in [x-6,x-2,x+2,x+6]:
   box('v002 interior display table',(xx,front+side*1.9,.8),(1.6,.7,.1),wood)
   for dx in [-.6,.6]:box('v002 display leg',(xx+dx,front+side*1.9,.42),(.07,.5,.75),bronze)
   for j in range(3):box('v002 display object',(xx-.45+j*.45,front+side*1.9,1.02),(.25,.30,.35),stone)
  area('v002 shop interior light',(x,front+side*1.9,3.2),(x,front+side*1.8,0),140,(1,.80,.56),4)
 if ob.name.startswith('Ground shop surround'):
  x,y,z=ob.location;w,d,h=ob.dimensions
  for dx in [-w/2+.055,w/2-.055]:box('v002 storefront jamb',(x+dx,y,z),(.11,d,h),bronze)
  for dz in [-h/2+.055,h/2-.055]:box('v002 storefront transom',(x,y,z+dz),(w,d,.11),bronze)
  bpy.data.objects.remove(ob,do_unlink=True)
 elif ob.name.startswith('Ground shop warm glass'):replace(ob,glass)
 elif ob.name.startswith('Upper window dark pane'):
  replace(ob,mat('v002 upper window %03d'%random.randrange(1000),(.10,.15,.19),.24,.3,random.choice([0,0,0,.03])))

# Subtle stone variation; colour changes remain much weaker than the geometry.
for name in ['Walk pale limestone','Walk cornice stone','Walk stone paving']:
 m=bpy.data.materials[name];n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
 p.inputs['Roughness'].default_value=.72
 tex=n.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=3.5;tex.inputs['Detail'].default_value=2
 coord=n.new('ShaderNodeTexCoord');l.new(coord.outputs['Object'],tex.inputs['Vector'])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.13;bump.inputs['Distance'].default_value=.018
 l.new(tex.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],p.inputs['Normal'])

# Restrained glazing and mostly unlit windows instead of black silhouettes/confetti.
m=bpy.data.materials['Walk city limestone with window bands'];n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
for link in list(p.inputs['Emission Strength'].links):l.remove(link)
p.inputs['Base Color'].default_value=(.13,.19,.24,1);p.inputs['Metallic'].default_value=.48;p.inputs['Roughness'].default_value=.29
p.inputs['Emission Strength'].default_value=.018;p.inputs['Emission Color'].default_value=(.32,.42,.55,1)
# Existing masks become a low contrast surface pattern, not independent glowing squares.
masked=[x for x in n if x.type=='MATH' and x.operation=='MULTIPLY']
if masked:
 mix=n.new('ShaderNodeMixRGB');mix.blend_type='MIX';mix.inputs[1].default_value=(.10,.15,.20,1);mix.inputs[2].default_value=(.20,.25,.28,1)
 l.new(masked[-1].outputs[0],mix.inputs[0]);l.new(mix.outputs[0],p.inputs['Base Color'])

# Give the three recognizable towers a reflective curtain-wall finish.
towerglass=mat('v002 landmark blue glass',(.10,.18,.24),.22,.65,.025)
for name in ['01-shanghaizhongxindasha','02-huanqiujinrongzhongxin','03-jinmaodasha']:
 replace(bpy.data.objects[name],towerglass)
 for poly in bpy.data.objects[name].data.polygons:poly.use_smooth=False
pearl=bpy.data.objects['04-dongfangmingzhu'];pearl.data.materials.clear()
pearl.data.materials.append(mat('v002 pearl metallic structure',(.25,.31,.34),.32,.65,.025))
pearl.data.materials.append(mat('v002 pearl rose glazing',(.27,.055,.10),.27,.35,.14))
for p in pearl.data.polygons:
 z=(pearl.matrix_world@p.center).z;p.material_index=1 if 82<z<158 or 278<z<334 else 0;p.use_smooth=True

# Blue-hour sky with a brighter horizon and darker upper hemisphere.
w=s.world;n=w.node_tree.nodes;l=w.node_tree.links;n.clear();out=n.new('ShaderNodeOutputWorld');bg=n.new('ShaderNodeBackground');l.new(bg.outputs[0],out.inputs[0]);bg.inputs[1].default_value=.55
tex=n.new('ShaderNodeTexSky');tex.sky_type='NISHITA';tex.sun_elevation=math.radians(-2);tex.sun_rotation=math.radians(130);tex.sun_disc=False
tex.air_density=1;tex.dust_density=2;l.new(tex.outputs[0],bg.inputs[0])
for ob in s.objects:
 if ob.type=='LIGHT' and ob.data.type=='SUN':ob.data.energy=.45;ob.data.color=(.55,.66,.82)
area('v002 broad sky fill',(1000,-400,800),(1300,-400,180),1400000,(.45,.62,1),1800)
fog=box('v002 distant aerial perspective',(1500,-500,550),(4000,4000,1400),stone)
fog.data.materials.clear();fm=bpy.data.materials.new('v002 thin blue atmospheric haze');fm.use_nodes=True
n=fm.node_tree.nodes;n.clear();v=n.new('ShaderNodeVolumeScatter');v.inputs['Color'].default_value=(.62,.73,.90,1);v.inputs['Density'].default_value=.00012;v.inputs['Anisotropy'].default_value=.25
out=n.new('ShaderNodeOutputMaterial');fm.node_tree.links.new(v.outputs[0],out.inputs['Volume']);fog.data.materials.append(fm)

s['version']='shanghai_walk_v002';s['scope']='More natural blue-hour material/depth candidate; original simplified geometry still present'
s.cycles.samples=32;s.cycles.use_denoising=True;s.cycles.volume_bounces=1
s.render.resolution_x=1200;s.render.resolution_y=800;s.render.resolution_percentage=100
s.camera=bpy.data.objects['CAM_walk_river'];s.render.filepath=str(root/'renders/shanghai_walk_v002_river.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v002.blend'))
bpy.ops.render.render(write_still=True)
print('V002_RIVER_READY')
