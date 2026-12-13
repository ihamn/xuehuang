import bpy as b,random,math,csv
from math import pi,sin,cos
from mathutils import Vector,Matrix
from pathlib import Path
R=Path(__file__).resolve().parents[1];out=R/'renders/winter09'
b.ops.wm.open_mainfile(filepath=str(R/'scenes/prep08-review.blend'))
s=b.context.scene;M=b.data.materials
base=(R/'scripts/winter03.py').read_text(encoding='utf8')
exec(base[base.index('def rgb'):base.index('wall=mat')])
exec(base[base.index('def group'):base.index("group('01")])
def audit():
 print('AUDIT',len(s.objects),sum(len(o.data.polygons) for o in s.objects if o.type=='MESH'),[round(o.data.energy) for o in s.objects if o.type=='LIGHT'],flush=True)
audit()
drop=[];machines=[[],[]]
for o in list(s.objects):
 k=o.users_collection[0].name[:2]
 if o.type=='LIGHT':
  if o.data.color.b>o.data.color.r and o.data.energy>100:drop.append(o)
  elif k=='Pe':o.data.energy=310;o.data.color=(1,.68,.36)
  continue
 if o.type=='CAMERA':continue
 v=o.matrix_world@ (sum(map(Vector,o.bound_box),Vector())/8) if o.type!='EMPTY' else o.location
 x,y,z=v
 if k in ('02','24','14','06','15','18','20') or o.hide_render or k=='Pa' and (y>3 or x<-3 and 1.25<z<1.6) or k=='16' and x>-4 and z>1 or k=='17' and z>1.04 and x<2.95 or k=='04' and (x>.64 or abs(z-1.58)<.012) or k=='03' and x<-3.46 and 1.6<y<1.8 and .22<z<.85 or k=='09' and z>.35 or k=='19' and not (-.5<y<-.061 and -2.31<x<-.49) or k=='22' and -.99<y<-.8 and z>1.1:
  drop.append(o);continue
 if k=='09':o.location.x-=.96;o.location.y+=.72
 if k in ('07','08','23'):
  machines[int(k=='08' or k=='23' and x>1.39)].append(o)
 if k=='01' or k=='Pa' and z>3.5:
  if o.type=='MESH':
   o.data=o.data.copy();inv=o.matrix_world.inverted()
   for p in o.data.vertices:
    q=o.matrix_world@p.co;q.z+=1.2*min(1,max(0,(q.z-1)/2.3));p.co=inv@q
  elif z>3.3:o.location.z+=1.2
 if k=='Pe' and z>5:o.scale.z*=1.56;o.location.z+=.6
b.data.batch_remove(drop)
for j,ls in enumerate(machines):
 center=Vector((.53 if not j else 2.05,-.38 if not j else -.42,1.045))
 dest=Vector((1.44 if not j else 2.66,2.21,1.045))
 tr=Matrix.Translation(dest)@Matrix.Rotation(pi,4,'Z')@Matrix.Scale(.68 if not j else .78,4)@Matrix.Translation(-center)
 for o in ls:
  if not o.parent:o.matrix_world=tr@o.matrix_world
for n,h in [('Frost plaster','edeae4'),('Ivory','fff6e6')]:
 v=M[n].node_tree.nodes.get('Principled BSDF').inputs['Base Color']
 for l in list(v.links):M[n].node_tree.links.remove(l)
 v.default_value=rgb(h)
s.world.color=(.21,.23,.29)
s.view_settings.exposure=-.84
steel=M['Satin'];dark=M['Gunmetal'];gold=M['Champagne'];glass=M['Tinted cover'];glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.17;iv=M['Ivory']
def panel(n,x,y,z,w,h,rot=0,power=.32):
 m=mat(n,'ffffff');g=m.node_tree;t=g.nodes.new('ShaderNodeTexImage');t.image=b.data.images.load(str(out/(n+'.png')),check_existing=True)
 bs=g.nodes.get('Principled BSDF');bs.inputs['Emission Strength'].default_value=power
 for a in ['Base Color','Emission Color']:g.links.new(t.outputs[0],bs.inputs[a])
 o=mesh(n,[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[(0,1,2,3)],m,(x,y,z),(0,0,rot))
 uv=o.data.uv_layers.new()
 for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=q
 return o
group('09 skyline')
panel('sky',2,9,5,28,15,0,1.65);panel('sky',10,-2,5,24,15,-pi/2,1.65)
group('09 service')
B(-2.98,2.74,3.46,4.66,.12,1.24,gold,.02);panel('menu',-2.98,2.674,3.46,4.58,1.16,0,1.05)
for j,n in enumerate(['red','green','spring','water']):panel(n,-1.6+j*.66,1.976,1.585,.235,.083)
for i in range(2):
 x=-1.8+i*.23
 lat(x,.046,1.045,[(.046,0),(.069,.18),(.064,.18),(.041,.014)],iv)
 panel('order',x,.108,1.145,.099,.037,pi)
panel('coffee',.765,1.896,1.154,.146,.19)
B(.765,1.91,1.15,.147,.024,.207,M['Garnet'],.006)
group('09 cryo')
x=-2.94
B(x,2.31,1.48,.57,.21,.86,dark,.045)
for z in (1.1,1.85):C(x,2, z,.296,.11,steel)
C(x,2,1.74,.123,.16,dark)
C(x,2,1.455,.214,.58,glass)
lat(x,2,1.16,[(.062,0),(.089,.24),(.081,.24),(.054,.012)],iv)
panel('dry',x,1.699,1.85,.235,.078)
fog=mat('Cold vapour','bbecff');g=fog.node_tree;dst=g.nodes.get('Material Output')
g.links.remove(dst.inputs[0].links[0]);vol=g.nodes.new('ShaderNodeVolumePrincipled');vol.inputs['Color'].default_value=(.45,.82,1,1)
noise=g.nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=2
mul=g.nodes.new('ShaderNodeMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=6
g.links.new(noise.outputs[0],mul.inputs[0]);g.links.new(mul.outputs[0],vol.inputs['Density']);g.links.new(vol.outputs[0],dst.inputs['Volume'])
S(x,1.97,1.41,.25,fog,sz=.38)
fogtree=g
group('09 kiln')
panel('fire',-3.96,1.584,1.89,.27,.09)
flame=mat('Amber flame','ff7214',glow=5)
for j in range(3):
 lat(-3.96+.048*(j-1),1.75,1.155,[(.022,0),(.048,.09),(.018,.18),(.001,.28+.08*(j==1))],flame)
group('09 lab')
B(3.49,2.19,1.1,.67,.48,.11,steel,.014)
amber=mat('Amber','ff850e',glow=.42)
for j in range(2):
 x=3.34+j*.29;r=.119 if not j else .056
 lat(x,2.19,1.16,[(r*.7,0),(r,.11),(r,.18),(.041,.291),(.041,.43),(.054,.44)],glass)
 lat(x,2.19,1.17,[(r*.66,0),(r*.94,.11),(r*.94,.16)],amber)
panel('gold',3.49,1.944,1.1,.19,.066)
group('09 cold')
B(-4.24,1.616,.528,1.33,.019,.568,glass,.005)
peach=mat('Peach','ff916c')
for i in range(5):
 x=-4.72+i*.235
 for a in (-1,1):S(x+.026*a,1.68,.438,.081,peach,sy=.58,sz=1.15)
 S(x+.036,1.678,.536,.047,M['Fruit.003'],sy=.46,sz=.32)
panel('frost',-4.24,1.602,.676,.329,.109)
light(0,-.42,4.45,390,2.2,'ffdbab',(0,-1.72,0))
light(0,-4,4.8,360,5,'fff3df',(0,1,1.4))
s.cycles.samples=6;s.render.resolution_percentage=62
p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='CUDA';p.get_devices()
for d in p.devices:d.use=d.type=='CUDA'
if any(d.use for d in p.devices):s.cycles.device='GPU'
g=fogtree
# Smooth density falloff at the fog boundary
coord=g.nodes.new('ShaderNodeTexCoord');dist=g.nodes.new('ShaderNodeVectorMath');dist.operation='DISTANCE';dist.inputs[1].default_value=(.5,.5,.5)
g.links.new(coord.outputs['Generated'],dist.inputs[0])
fade=g.nodes.new('ShaderNodeMapRange');fade.inputs[1].default_value=.06;fade.inputs[2].default_value=.5;fade.inputs[3].default_value=13;fade.inputs[4].default_value=0
g.links.new(dist.outputs['Value'],fade.inputs[0]);g.links.new(fade.outputs[0],mul.inputs[1])
frame(-4.24,1.599,.528,1.326,.57,steel,.034)
B(-4.24,1.596,.318,1.31,.15,.026,iv,.005)
B(-4.24,1.57,.776,.42,.045,.031,dark,.004)
for x in [-4.86,-3.62]:B(x,1.61,.532,.058,.014,.51,iv,.009)
exec(base[base.index('def bottle'):base.index('def cup')])
group('09 side bench')
B(4.57,2.18,.516,1.34,.92,1.032,dark,.016)
B(4.57,2.18,1.036,1.37,.951,.055,steel,.009)
B(4.56,2.04,1.069,1.21,.48,.021,dark,.005)
B(4.56,2.04,1.083,1.17,.44,.012,glass,.003)
for i in range(5):bottle(4.09+.23*i,2.46,1.066,M['Fruit.00'+str(i+1)])
# floor image and soft stepped tonal response
m=M['Cloud marble'];g=m.node_tree;nd=g.nodes;ln=g.links.new
t=nd.new('ShaderNodeTexImage');t.image=next(q.image for q in M['Glacier'].node_tree.nodes if q.type=='TEX_IMAGE')
t.projection='BOX';ln(nd.new('ShaderNodeTexCoord').outputs['Generated'],t.inputs[0])
v=nd.get('Principled BSDF').inputs['Base Color'];mix=nd.new('ShaderNodeMixRGB');mix.inputs[0].default_value=.72
ln(v.links[0].from_socket,mix.inputs[1]);ln(t.outputs[0],mix.inputs[2]);ln(mix.outputs[0],v)
# consolidate fixed pieces by material, preserve moving assemblies
b.context.view_layer.update()
import collections
for idx,ls in enumerate(machines):
 sets=collections.defaultdict(list)
 for o in ls:
  if o.type=='MESH' and len(o.data.materials)==1 and not o.hide_render and not o.children and not o.name.startswith(('Sliding','Nest','Press','Film','Switch')) and (not o.parent or o.parent.name.startswith('Staff facing')):
   sets[(o.active_material,o.parent)].append(o)
 for (m,parent),objs in sets.items():
  if len(objs)<3:continue
  b.ops.object.select_all(action='DESELECT')
  for o in objs:o.data=o.data.copy();o.select_set(True)
  b.context.view_layer.objects.active=objs[0]
  b.ops.object.convert(target='MESH')
  b.ops.object.join()
  b.context.object.name=('Espresso' if not idx else 'Sealer')+' fixed '+m.name
b.context.view_layer.update()

def render(n,pos,t,lens):
 c=obj(n,b.data.cameras.new(n),pos);c.rotation_euler=(Vector(t)-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=lens;s.camera=c
 s.render.filepath=str(out/(n+'.png'));b.ops.render.render(write_still=True)
audit()
render('Shop',(0,-5.66,1.62),(0,1.8,2.85),19)
render('Left',(-2.93,.04,1.44),(-3.4,2.12,1.26),20)
render('Right',(2,.06,1.54),(2.13,2.22,1.45),21)

render('Corner',(4.69,-4.87,1.65),(-.63,.65,2.12),20)
render('Work',(-.6,1.52,1.48),(-1.13,-.38,1.12),20)
s.camera=b.data.objects['Shop'];s.render.filepath='//../renders/winter09/Shop.png'
b.ops.file.pack_all()
b.ops.outliner.orphans_purge(do_recursive=True)
b.ops.wm.save_as_mainfile(filepath=str(R/'scenes/shop09.blend'),compress=True)
b.ops.wm.open_mainfile(filepath=str(R/'scenes/shop09.blend'));s=b.context.scene;audit()
with (out/'inventory.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['collection','name','material'])
 for o in s.objects:w.writerow([o.users_collection[0].name,o.name,o.active_material.name if o.active_material else ''])
