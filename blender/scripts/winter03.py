"""Winter salon W03. Metres, Z up, front faces -Y. No imports from game."""
import bpy as b, math, random, os, sys, csv
from math import pi,sin,cos
from mathutils import Vector
from pathlib import Path
R=Path(__file__).resolve().parents[1]; out=R/'renders'/'winter03';out.mkdir(exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES';s.cycles.samples=12;s.cycles.max_bounces=4;s.cycles.use_denoising=True
try:
 p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='CUDA';p.get_devices()
 for d in p.devices:d.use=d.type=='CUDA'
 if any(d.use for d in p.devices):s.cycles.device='GPU'
except Exception as e:print(e)
s.world=b.data.worlds.new('Night');s.world.color=(.1,.14,.33)
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.exposure=-1.12
s.render.resolution_x=1600;s.render.resolution_y=960;s.render.resolution_percentage=100
random.seed(18);rnd=random.uniform
def rgb(h):return tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
def mat(n,h,metal=0,rough=.46,glow=0,tone=None,freq=4):
 m=b.data.materials.new(n);m.use_nodes=True;m.diffuse_color=rgb(h)
 nd=m.node_tree.nodes;link=m.node_tree.links.new;bs=nd.get('Principled BSDF');v=bs.inputs
 v['Base Color'].default_value=rgb(h);v['Metallic'].default_value=metal;v['Roughness'].default_value=rough
 if glow:v['Emission Color'].default_value=rgb(h);v['Emission Strength'].default_value=glow
 if tone:
  tex=nd.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=freq;tex.inputs['Detail'].default_value=3
  link(nd.new('ShaderNodeTexCoord').outputs['Object'],tex.inputs[0])
  ramp=nd.new('ShaderNodeValToRGB');a,c=ramp.color_ramp.elements;a.position=.26;c.position=.7;a.color=rgb(tone);c.color=rgb(h)
  link(tex.outputs[0],ramp.inputs[0]);link(ramp.outputs[0],v['Base Color'])
 return m
wall=mat('Frost plaster','e0e4fc',tone='c0bbda',freq=1.7);iv=mat('Ivory','fff2db',tone='c6c7e1')
tile=mat('Cloud marble','e6e5fb',tone='adb3d0',freq=2);blue=mat('Enamel','6593a2',.23,.32,tone='385677')
ink=mat('Indigo','1d2c50',.28);dark=mat('Steel shadow','354668',.56)
gold=mat('Champagne','d6a762',.58,.29);silver=mat('Satin','d5e9ff',.77,.235,tone='96a4c1',freq=4)
white=mat('Snow','fffaf9',0,.34);red=mat('Garnet','872245',.32,.28);ruby=mat('Apple','ee2343',.08,.24)
wood=mat('Walnut','884b48',tone='46243e');cream=mat('Light','ffad42',0,.36,3.6);ice=mat('Frost','71daff',.1,.28,1.07)
pearl=mat('Pearl','fff6d3',0,.4,2);navy=mat('Velvet','344d86',tone='273363')
fruit=[mat('Fruit',h,0,.27) for h in ['ddb260','bf2654','705987','71915c','df8463','492646']]
def group(n):
 global col
 col=b.data.collections.new(n);s.collection.children.link(col)
def obj(n,data,pos,rot=(0,0,0)):
 o=b.data.objects.new(n,data);col.objects.link(o);o.location=pos;o.rotation_euler=rot;return o
cache={}
def mesh(n,v,f,m,pos=(0,0,0),rot=(0,0,0),bev=0,key=None):
 if key not in cache:
  d=b.data.meshes.new(n);d.from_pydata(v,[],f);d.materials.append(m);d.update()
  if key:cache[key]=d
 else:d=cache[key]
 o=obj(n,d,pos,rot)
 if bev:
  mod=o.modifiers.new('Rounded edge','BEVEL');mod.width=bev;mod.segments=3;mod.harden_normals=True
 return o
def B(x,y,z,w,d,h,m,r=0,n='Panel',rot=(0,0,0)):
 v=[(i*w/2,j*d/2,k*h/2) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 return mesh(n,v,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],m,(x,y,z),rot,r,(w,d,h,m))
def lat(x,y,z,profile,m,n='Turned',rot=(0,0,0),k=24):
 v=[(a*cos(i*2*pi/k),a*sin(i*2*pi/k),h) for a,h in profile for i in range(k)]
 t=len(v)-k;f=[tuple(reversed(range(k))),tuple(range(t,t+k))]
 for i in range(t):
  j=i+1 if (i+1)%k else i+1-k;f.append((i,j,j+k,i+k))
 return mesh(n,v,f,m,(x,y,z),rot,key=(tuple(profile),k,m))
def C(x,y,z,r,h,m,n='Drum',front=False,k=32):
 a=min(.009,r*.13,h*.2)
 return lat(x,y,z,[(r-a,-h/2),(r,a-h/2),(r,h/2-a),(r-a,h/2)],m,n,(pi/2 if front else 0,0,0),k)
def S(x,y,z,r,m,n='Bead',sy=1,sz=1):
 o=lat(x,y,z,[(r*max(.001,cos(i*pi/12)),r*sin(i*pi/12)) for i in range(-6,7)],m,n,k=20);o.scale=(1,sy,sz);return o
def line(pts,r,m,n='Trim'):
 d=b.data.curves.new(n,'CURVE');d.dimensions='3D';d.bevel_depth=r;d.bevel_resolution=2;d.use_fill_caps=True
 t=d.splines.new('POLY');t.points.add(len(pts)-1)
 for p,a in zip(t.points,pts):p.co=(*a,1)
 d.materials.append(m);return obj(n,d,(0,0,0))
def star(x,y,z,r,m):
 v=[(x+r*cos(i*pi/4)*(.3 if i%2 else 1),y,z+r*sin(i*pi/4)*(.3 if i%2 else 1)) for i in range(8)]
 mesh('Polar star',v,[tuple(range(8))],m)
def frame(x,y,z,w,h,m,t=.02):
 for i in [-1,1]:
  B(x+i*w/2,y,z,t,t,h,m);B(x,y,z+i*h/2,w+t,t,t,m)
def light(x,y,z,power,size,color,target=None):
 d=b.data.lights.new('Pool','AREA' if target else 'POINT');d.energy=power;d.color=rgb(color)[:3]
 o=obj('Light',d,(x,y,z))
 if target:d.shape='DISK';d.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 else:d.shadow_soft_size=size
group('01 | Architecture')
B(0,-1.5,-.12,12,9,.18,dark)
for i in range(12):
 for j in range(9):B(i-5.5,j-5.5,-.03,.997,.997,.06,tile,.008,'Marble')
B(0,-1.5,5.86,12.3,9.1,.2,wall);B(-6,-1.5,2.9,.2,9,5.8,wall)
B(-3,3,2.9,6,.22,5.8,wall)
for i in [-1,1]:B(i*3.55,-6,2.9,5,.2,5.8,wall)
B(0,-6,4.4,2.2,.22,3,wall)
for x in [-1.04,1.04]:B(x,-5.93,1.47,.13,.25,2.94,gold)
for y in [-4.6,-1.6,1.4]:
 for z,w,h in [(2.8,2.7,4.6),(2.8,2.5,4.4)]:
  for a in [-1,1]:
   B(-5.86,y+a*w/2,z,.07,.06,h,iv);B(-5.86,y,z+a*h/2,.07,w,.06,iv)
def window(x,y,ang):
 def xyz(u,v,h):return (x+u*cos(ang)-v*sin(ang),y+u*sin(ang)+v*cos(ang),h)
 def block(u,v,z,w,d,h,m,r=0):B(*xyz(u,v,z),w,d,h,m,r,rot=(0,0,ang))
 block(0,0,.4,3,.26,.8,wall);block(0,-.08,.83,3,.38,.09,iv,.02)
 block(0,0,5.25,3,.25,1.1,wall)
 for side in [-1,1]:
  block(1.35*side,0,2.77,.3,.26,3.96,wall)
  block(side*1.2,-.04,2.1,.095,.18,2.6,ink)
  if (ang==0 and side==1 and x<4) or (ang!=0 and side==-1):continue
  for z,w,h,m in [(2.73,.31,4.8,iv),(.35,.5,.7,iv),(.72,.52,.06,gold),(4.81,.48,.19,iv),(4.69,.4,.045,gold)]:
   block(side*1.5,-.17,z,w,.35 if h>1 else .409,h,m,.018)
  block(side*1.5,-.35,2.7,.035,.02,3.7,gold)
 for j in range(32):
  a=pi*j/32;c=pi*(j+1)/32
  v=[xyz(u,0,z) for u,z in [(1.2*cos(a),3.4+1.2*sin(a)),(1.2*cos(a),4.76),(1.2*cos(c),4.76),(1.2*cos(c),3.4+1.2*sin(c))]]
  mesh('Arch',v,[(0,1,2,3)],wall)
 for rad,m,r in [(1.2,ink,.06),(1.29,iv,.07),(1.37,gold,.018)]:
  line([xyz(rad*cos(i*pi/40),-.1,3.4+rad*sin(i*pi/40)) for i in range(41)],r,m)
 for u in [-.6,0,.6]:
  h=3.4+math.sqrt(1.44-u*u);block(u,0,(h+.8)/2,.047,.07,h-.8,ink)
 for z in [1.5,3.34]:block(0,0,z,2.45,.08,.055,ink)
 for j in [-1,0,1]:
  line([xyz(j*.6+u,-.05,h) for u,h in [(0,3.34),(.3,3.79),(0,4.24),(-.3,3.79),(0,3.34)]],.024,ink)
  block(j*.6,-.06,3.79,.09,.08,.16,gold)
for x in (1.5,4.5):window(x,3,0)
for y in (-4.5,-1.5,1.5):window(6,y,-pi/2)
for z,h,d,m in [(5,.16,.32,iv),(5.14,.045,.36,gold),(5.55,.32,.51,iv),(5.34,.08,.42,blue)]:
 B(0,2.94,z,12,d,h,m);B(5.94,-1.5,z,d,9,h,m);B(-5.94,-1.5,z,d,9,h,m)
for x in [-5.68,-.58]:
 B(x,2.76,2.6,.31,.23,4.9,iv,.035);B(x,2.63,2.6,.04,.03,4.5,gold)

group('02 | Night skyline')
sky=mat('Blue hour','244dc8',glow=1.65);snow=mat('Moonlit snow','96b6ff',glow=.55);roof=mat('Slate','253566',glow=.69)
B(0,19,6,55,.1,32,sky);B(20,0,6,.1,42,32,sky);B(0,9,-.55,39,30,.2,snow)
for j in range(34):
 x,y=(rnd(-8,18),rnd(9,17)) if j<20 else (rnd(11,18),rnd(-7,8))
 h=rnd(1.4,3.75);r=rnd(.5,1.25)
 C(x,y,h/2-.4,r,h+.8,roof,k=8)
 lat(x,y,h,[(r*1.11,0),(r*1.12,.12),(r*.28,r*.87)],snow,k=8)
 if j%3==0:
  lat(x,y,h+r*.7,[(r*.36,0),(r*.52,.33),(r*.48,.57),(.04,1.26)],blue)
  S(x,y,h+r*.7+1.3,.08,cream)
 for a in [-2.75,-1.96,-1.18,-.39]:
  for z in [.05,.8,1.55,2.3]:
   if z<h-.18:B(x+r*.93*cos(a),y+r*.93*sin(a),z,.15,.1,.31,cream,.025,rot=(0,0,a+pi/2))
for j in range(970):
 x,y=(rnd(-5,16),rnd(4,17)) if j<300 else (rnd(7,17),rnd(-6,6))
 S(x,y,rnd(.2,10),rnd(.009,.038),pearl if j%4 else ice)
for x in [1.1,4.7,8.3]:
 C(x,5.3,1.2,.055,2.4,ink);C(x,5.3,2.45,.17,.41,cream,k=6)
 lat(x,5.3,2.65,[(.28,0),(.05,.25)],ink,k=6)
group('03 | Island and storage')
def counter(x,y,w,d):
 B(x,y,.49,w,d,.92,blue,.075,'Enamel case')
 for z,h,ex,m in [(.09,.14,.025,ink),(.16,.035,.045,gold),(.89,.055,.04,dark),(.935,.024,.055,cream),(.995,.10,.12,iv)]:
  B(x,y,z,w+ex,d+ex,h,m,.022)
 for a in [-1,1]:
  for j in range(4):
   u=x+w*((j+.5)/4-.5);v=y+a*(d/2+.005)
   frame(u,v,.53,w/4-.12,.56,gold,.014)
   if a<0:
    B(u,v-.012,.53,w/4-.16,.027,.518,tile,.014)
   else:B(u,v,.78,.29,.05,.028,gold,.012)
counter(0,-.42,7.1,1.12);counter(-.52,2.22,8.85,.91)
for j in range(4):
 x=-4.25+j*1.56
 B(x,1.744,.53,1.49,.065,.71,silver,.03)
 B(x,1.697,.53,1.36,.035,.56,blue if j else ice,.015,'Frost drawer')
 B(x,1.65,.72,.46,.065,.046,dark,.015)
 if not j:
  for i in range(9):star(x+rnd(-.58,.58),1.67,rnd(.33,.61),rnd(.03,.082),white)
def bottle(x,y,z,m):
 lat(x,y,z,[(.06,0),(.071,.028),(.071,.235),(.029,.284),(.029,.37)],m)
 C(x,y,z+.137,.072,.105,iv);C(x,y,z+.366,.037,.038,gold);C(x,y,z+.4,.012,.046,dark)
 B(x+.04,y,z+.43,.11,.022,.02,gold,.005)
def cup(x,y,z,m=white):
 lat(x,y,z,[(.047,0),(.066,.166),(.07,.17),(.068,.18),(.06,.18),(.04,.015)],m)
 C(x,y,z+.086,.06,.051,blue);star(x,y-.061,z+.086,.023,pearl)
group('04 | Tea, water and syrups')
for j in range(4):
 x=-1.6+j*.66;y=2.24
 for a in [-1,1]:B(x+a*.16,y,1.12,.055,.35,.15,dark,.01)
 lat(x,y,1.18,[(.225,0),(.257,.045),(.257,.71),(.245,.755),(.12,.81)],silver,'Tea urn '+str(j))
 for z,r,h,m in [(1.24,.265,.075,ink),(1.304,.263,.026,gold),(1.81,.264,.024,gold),(1.91,.27,.052,dark),(2,.07,.04,gold)]:C(x,y,z,r,h,m)
 C(x,y-.26,1.58,.109,.029,gold,front=True);C(x,y-.28,1.58,.087,.02,fruit[j],front=True);star(x,y-.294,1.58,.059,white)
 C(x,1.92,1.35,.039,.19,silver,front=True);C(x,1.83,1.316,.035,.09,dark);B(x,1.828,1.436,.05,.032,.13,ink,.01)
 B(x,1.84,1.06,.39,.23,.03,dark,.012)
for z in [1.36]:
 B(1.48,2.56,z,1.69,.22,.04,wood,.01)
 for i in range(7):bottle(.82+i*.213,2.55,z+.02,fruit[(i+2)%6])
for x in [.69,2.28]:B(x,2.59,1.21,.04,.055,.33,silver)
B(2.83,2.34,1.52,.62,.54,.95,silver,.055,'Water')
B(2.83,2.06,1.46,.51,.05,.65,dark,.024)
for x in (2.7,2.96):C(x,2,1.68,.05,.15,ice,front=True)
B(3.54,2.12,1.045,.63,.56,.033,dark,.016,'Wash basin')
line([(3.54,2.46,1.05),(3.54,2.46,1.44),(3.54,2.23,1.44),(3.54,2.23,1.35)],.024,silver)
group('05 | Triple soft serve')
B(-3.96,2.3,1.71,1.24,.71,1.32,silver,.09)
B(-3.96,1.934,1.72,1.09,.08,1.15,ink,.04)
for z,h,m in [(2.22,.24,blue),(2.37,.053,gold),(1.1,.09,silver),(1.89,.23,silver)]:
 B(-3.96,1.815,z,1.22,.44,h,m,.024)
for i in range(3):
 x=-4.31+.35*i
 C(x,1.57,2.22,.059,.039,ice,front=True)
 C(x,1.57,1.9,.093,.11,dark,front=True)
 C(x,1.51,2,.024,.21,gold);S(x,1.51,2.11,.046,red)
 lat(x,1.75,1.61,[(.041,0),(.087,.10),(.086,.2)],silver)
 C(x,1.75,1.606,.046,.022,ice)
group('06 | Pictogram menu')
menu=mat('Midnight menu','225686',glow=.56)
B(-2.98,2.76,3.39,4.8,.15,1.38,menu,.06)
frame(-2.98,2.67,3.39,4.73,1.31,gold,.045);frame(-2.98,2.65,3.39,4.59,1.18,ice,.015)
for j in range(6):
 x=-4.84+j*.744
 line([(x+u,2.59,3.37+h) for u,h in [(-.18,.19),(-.117,-.24),(.117,-.24),(.18,.19),(-.18,.19)]],.013,pearl)
 B(x,2.598,3.31,.222,.023,.24,fruit[j],.01)
 line([(x,2.57,3.46),(x+.09,2.57,3.71),(x+.16,2.57,3.71)],.015,ice)
 if j%2:S(x-.09,2.585,3.59,.102,fruit[j],sy=.2)
 else:
  for a in range(3):S(x,2.58,3.59+.059*a,.13-a*.032,white,sy=.2,sz=.47)
 star(x,2.56,3.32,.066,pearl)
 for i in range(3):B(x+(i-1)*.074,2.59,2.99,.045,.02,.018,ice)
for x in [-5.15,-.81]:
 for z in [2.95,3.83]:star(x,2.595,z,.105,pearl)
group('07 | Espresso')
x=.53;y=-.38
B(x,y,1.11,1.54,.74,.125,dark,.045)
B(x,y+.23,1.5,1.48,.27,.76,blue,.07)
for a in [-1,1]:
 B(x+a*.705,y,1.5,.12,.68,.79,silver,.055)
 line([(x+a*.702,y-.35,1.19),(x+a*.702,y-.35,1.79)],.016,gold)
B(x,y,1.824,1.57,.755,.329,silver,.076)
B(x,y-.38,1.83,1.42,.04,.214,ink,.021)
B(x,y,2,1.44,.66,.055,gold,.02)
for a in [-1,1]:
 u=x+a*.29
 C(u,y-.415,1.83,.099,.054,gold,front=True);C(u,y-.447,1.83,.08,.02,iv,front=True)
 line([(u,y-.46,1.83),(u+.042*a,y-.46,1.878)],.006,ink)
 C(u,y-.18,1.61,.119,.112,dark);C(u,y-.18,1.54,.06,.05,gold)
 line([(u,y-.18,1.585),(u+.113*a,y-.51,1.585)],.031,wood)
 cup(u,y-.18,1.175)
 for i in range(3):C(x+a*(.47+i*.068),y-.415,1.83,.019,.04,ice,front=True)
for i in [0,1,4,5]:cup(x-.54+i*.214,y,2.035)
group('08 | Double reel sealer')
x=2.05
B(x,-.35,1.128,.897,.754,.14,red,.042)
B(x,-.13,1.54,.79,.31,.86,red,.047)
for a in [-1,1]:
 B(x+a*.356,-.425,1.53,.093,.48,.72,silver,.02)
 B(x+a*.356,-.679,1.53,.042,.026,.67,gold,.01)
B(x,-.431,1.86,.89,.63,.34,red,.054)
B(x,-.752,1.86,.566,.03,.181,ink,.014);star(x,-.774,1.86,.073,ice)
for i in [-1,1]:C(x+i*.19,-.78,1.86,.034,.034,cream,front=True)
for a in [-1,1]:
 u=x+a*.257
 B(u,-.215,2.094,.092,.1,.37,dark,.02)
 C(u,-.458,2.24,.188,.302,iv,'Film',True)
 for v in [-.626,-.289]:C(u,v,2.24,.214,.035,silver,'Reel',True)
 for j in range(6):C(u+.132*cos(j*pi/3),-.649,2.24+.132*sin(j*pi/3),.043,.014,dark,front=True)
 C(u,-.666,2.24,.06,.07,gold,'Hub',True)
 B(x+a*.446,-.46,1.955,.007,.295,.57,iv,n='Film feed')
 C(x+a*.446,-.46,1.665,.028,.34,gold,'Guide',True)
B(x,-.46,1.644,.89,.294,.009,iv,n='Film web')
C(x,-.46,1.609,.152,.057,silver,'Press')
C(x,-.712,1.222,.173,.05,ink,'Sliding tray')
cup(x,-.712,1.251)

group('09 | Prep and reagent corner')
for i in range(3):
 x=-3.25+i*.25
 lat(x,-.29,1.05,[(.08,0),(.104,.048),(.101,.184),(.036,.282),(.036,.39),(.046,.398)],fruit[i*2])
 C(x,-.29,1.465,.039,.045,wood);C(x,-.29,1.18,.106,.083,iv)
 C(x,-.68,1.23,.047,.36,ice);C(x,-.68,1.062,.083,.022,dark)
 for j in range(7):B(x,-.729,1.11+j*.037,.04 if j%2 else .022,.008,.006,ink)
for i in range(3):cup(2.645+i*.152,-.54,1.067)
S(-2.9,-1.66,.109,.121,ruby,'Dropped apple',sz=.91)
line([(-2.9,-1.66,.19),(-2.86,-1.66,.272)],.012,wood)
S(-2.816,-1.66,.248,.057,fruit[3],sy=.54,sz=.33)
group('10 | Frost regent')
x=3.18;y=-.856
lat(x,y,1.055,[(.31,0),(.305,.07),(.19,.351)],red,'Cape')
S(x,y-.091,1.264,.208,white,sz=1.08)
for a in [-1,1]:
 S(x+a*.093,y-.25,1.06,.073,white,sy=1.35,sz=.86)
 S(x+a*.205,y-.146,1.26,.075,white)
 S(x+a*.078,y-.283,1.31,.063,red,sy=.35)
S(x,y-.305,1.302,.038,gold)
S(x,y,1.569,.277,white,'Snow',sz=.88)
for a in [-1,1]:
 line([(x+a*.093+t*.008,y-.269,1.563+.021*cos(t*pi/8)) for t in range(-4,5)],.008,ink)
 S(x+a*.153,y-.23,1.52,.035,fruit[4],sy=.2,sz=.42)
line([(x-.028,y-.277,1.526),(x,y-.277,1.512),(x+.028,y-.277,1.526)],.006,wood)
C(x,y,1.776,.182,.04,gold)
for i in range(10):
 a=i*pi/5;lat(x+.151*cos(a),y+.151*sin(a),1.789,[(.028,0),(.053,.066),(.002,.153+.061*(i%2))],ice,k=5)
star(x,y-.194,1.813,.083,pearl)
C(x+.279,y-.19,1.345,.016,.647,gold)
lat(x+.279,y-.19,1.594,[(.015,0),(.081,.115)],gold)
for j in range(4):S(x+.279+.012*sin(j),y-.19,1.725+.034*j,.079-.015*j,white,sz=.56)
group('11 | Seating')
for x,y in [(4.46,-2.87),(4.46,-4.97),(-4.46,-3.51)]:
 C(x,y,.74,.55,.076,iv);C(x,y,.693,.536,.028,gold);C(x,y,.37,.066,.67,dark);C(x,y,.052,.31,.089,ink)
 for a in [-1,1]:
  u=x+a*.8
  C(u,y,.449,.279,.128,navy);C(u,y,.383,.277,.027,gold)
  for i in [-1,1]:
   for j in [-1,1]:C(u+i*.157,y+j*.157,.185,.023,.37,dark)
  cup(x+.29*a,y,.783)
 lat(x,y,.78,[(.07,0),(.1,.12),(.041,.19)],blue)
 for i in range(4):
  u=x+rnd(-.13,.13);z=rnd(1.06,1.22);line([(x,y,.92),(u,y,z)],.006,fruit[3]);S(u,y,z,.05,white)
group('12 | Luminaires')
for x in [-5.59,-.58,0.1,3,5.76]:
 if x==.1:continue
 z=3.02
 B(x,2.55,z,.17,.2,.51,gold,.033)
 lat(x,2.35,z,[(.079,-.228),(.142,.168),(.125,.192)],cream,k=6)
 for h in [-.239,.208]:C(x,2.35,z+h,.163 if h>0 else .097,.061,gold,k=6)
 light(x,2.19,z,92,.21,'ffba68')
group('Pendant')
for x in [-2.04,2.04]:
 C(x,-.42,4.68,.017,2.16,gold)
 S(x,-.42,3.59,.081,gold)
 lat(x,-.42,3,[(.001,0),(.057,.143),(.015,.255)],ice,k=5)
B(0,-.42,3.421,4.57,.316,.162,cream,.05)
for z in [3.3,3.542]:B(0,-.42,z,4.708,.388,.079,gold,.036)
for x in [-2.25,0,2.25]:
 B(x,-.42,3.42,.061,.386,.263,gold,.014);star(x,-.624,3.421,.178,gold);star(x,-.626,3.421,.084,pearl)
 light(x,-.42,3.23,158,1.27,'ffd3a1',(x,-.42,1))
for part in col.objects:part.location.z+=.52
group('Bounce')
light(-2,0,4.8,82,3,'ffe0be',(-2,1,1))
light(4.9,-1,3.6,305,3,'879fff',(0,-.64,.8))
light(2,2.34,3.65,275,3,'96b6ff',(1,-2,1))
light(-1,-4.8,3.9,81,4,'ffe4cf',(0,0,1))
light(-4,1.53,1.58,6,.26,'65cfff')
light(0,-1.45,.78,15,2,'ffcf88',(0,0,.34))
group('Party | Carved details')
for x in [-3.45,-1.775,0,1.775,3.45]:
 B(x,-1,.526,.089,.101,.722,iv,.019)
 for z in [.21,.84]:B(x,-1,z,.145,.134,.058,gold,.01)
for i in range(4):
 x=-1.6+i*.66
 for j in [-1,1]:
  B(x+j*.16,2.023,1.565,.021,.024,.389,gold,.009)
  line([(x+j*.239,2.24,1.77),(x+j*.308,2.24,1.77),(x+j*.308,2.24,1.58),(x+j*.24,2.24,1.58)],.014,dark)
 for z in [1.37,1.764]:C(x,2.24,z,.259,.012,gold)
for j in range(3):
 x=-4.31+.35*j
 for t in range(4):star(x+rnd(-.058,.058),1.729,1.554-.083*t,.024,ice)
for i in range(4):
 x=-2.544+i*.173
 for j in range(2):
  z=1.05+.42*j
  C(x,2.35,z+.14,.077,.28,fruit[(j+i)%6]);C(x,2.35,z+.291,.083,.037,gold);C(x,2.35,z+.16,.078,.09,iv)
for z in [1.44,1.86]:B(-2.28,2.35,z,.78,.35,.05,wood,.012)
for x in [-2.62,-1.94]:B(x,2.5,1.45,.046,.044,.82,gold)
for x in [1.58,3.28,5.56]:
 y=7.3;z=2.52+(x%1)*.84
 C(x,y,z/2,.48,z,blue,k=12)
 for j in range(7):
  a=pi*j/7
  B(x+.49*cos(a),y-.49*sin(a),z-.36,.085,.086,.303,cream)
 lat(x,y,z,[(.64,0),(.55,.12),(.37,.18),(.58,.43),(.635,.59),(.56,.76),(.37,.94),(.05,1.31)],roof)
 lat(x,y,z,[(.61,.71),(.54,.83),(.32,1.06),(.038,1.36)],snow)
 C(x,y,z+1.48,.018,.38,gold);S(x,y,z+1.67,.054,cream)
for i in range(0):
 m=mat('Aurora','%02x%02xff'%(44,122+12*i),glow=1.2)
 line([(a*.35-7,14,6.13+i*.081+.88*sin(a*.19)+.27*sin(a*.38)) for a in range(65)],.055,m)
for j in range(10):
 a=pi*j/9;S(3.18+.185*cos(a),-.86-.173*sin(a),1.377,.045,white)
for o in s.objects:
 if o.type=='MESH' and o.name.startswith(('Bead','Snow','Drum','Turned')):
  for f in o.data.polygons:
   if len(f.vertices)==4 and abs(f.normal.z)<.99:f.use_smooth=True
# Midnight horizon, violet skylight and painted reflections
group('14 | Midnight')
def gradient(m,z,stops):
 nd=m.node_tree.nodes;ln=m.node_tree.links.new
 sep=nd.new('ShaderNodeSeparateXYZ');ln(nd.new('ShaderNodeTexCoord').outputs['Generated'],sep.inputs[0])
 ramp=nd.new('ShaderNodeValToRGB');ln(sep.outputs[z],ramp.inputs[0]);el=ramp.color_ramp.elements;el.remove(el[1])
 for i,(p,h) in enumerate(stops):
  e=el[0] if not i else el.new(p);e.position=p;e.color=rgb(h)
 bs=nd.get('Principled BSDF')
 ln(ramp.outputs[0],bs.inputs['Base Color'])
 if m==sky:ln(ramp.outputs[0],bs.inputs['Emission Color'])
gradient(sky,2,[(0,'b899f1'),(.395,'bc91e3'),(.46,'586fcf'),(.515,'283fa5'),(.58,'111657'),(1,'09103f')])
gradient(silver,0,[(0,'465371'),(.08,'9facca'),(.15,'fff5da'),(.21,'b5c2d6'),(.37,'7688ac'),(.59,'c2d6e7'),(.72,'fff8e7'),(.79,'b7cde3'),(.92,'64708f'),(1,'d8e8fa')])
gradient(blue,2,[(0,'253653'),(.13,'47637f'),(.78,'628f9e'),(1,'32445f')])
gradient(red,2,[(0,'420f2f'),(.23,'761738'),(.85,'b32747'),(1,'f3665a')])
for i in range(16):
 a=i/15;m=mat('Northern veil','%02x%02x%02x'%(32+int(12*a),int(188-127*a),int(184-22*a)),glow=1.52)
 line([(j*.21-5,17,6.2+.095*i+1.17*sin(j*.096)+.33*sin(j*.18+a)) for j in range(116)],.075,m)
for side in [0,1]:
 def pt(u,z):return (6.93,u,z) if side else (u,4.45,z)
 for j in range(53):
  u=j*.232-5.8;w=pt(u,.545)
  C(*w,.021,.99,ink,k=8)
  if not j%5:
   C(*pt(u,.64),.062,1.28,ink,k=8);S(*pt(u,1.32),.087,snow)
 for h,m,r in [(1.07,ink,.057),(1.12,snow,.042),(.74,ink,.02)]:line([pt(-6,h),pt(7,h)],r,m)
for x in [3,5.76,-5.59,-.58]:
 y=2.35
 for j in range(6):
  a=j*pi/3;line([(x+.079*cos(a),y+.079*sin(a),2.78),(x+.145*cos(a),y+.145*sin(a),3.215)],.011,wood)
 lat(x,y,3.22,[(.183,0),(.134,.063),(.046,.104),(.011,.19)],gold,k=6)
 lat(x,y,2.64,[(.015,0),(.106,.145)],gold,k=6)
for x in [0,3]:
 for u in [-1,1]:
  line([(x+u*.15,2.611,4.72),(x+u*.244,2.611,4.65),(x+u*.32,2.611,4.47),(x+u*.45,2.611,4.44)],.019,iv)
 star(x,2.59,4.43,.132,gold);star(x,2.58,4.43,.072,ice)
for x in [1.5,4.5]:
 for u in [-1,1]:
  line([(x+u*1.1*cos(i*pi/64),2.925,3.4+1.1*sin(i*pi/64)) for i in range(33)],.013,gold)
 star(x,2.846,4.42,.132,gold);star(x,2.832,4.42,.081,pearl)
group('15 | Constellation')
def flake(x,y,z,r,m):
 for j in range(6):
  a=j*pi/3;u=cos(a);v=sin(a)
  line([(x,y,z),(x+u*r,y,z+v*r)],r*.038,m)
  for sign in [-1,1]:
   line([(x+.57*u*r,y,z+.57*v*r),(x+(.76*u+sign*.21*v)*r,y,z+(.76*v-sign*.21*u)*r)],r*.032,m)
for x in [-5.133,-.836]:
 for z in [2.99,3.79]:flake(x,2.526,z,.144,pearl)
for j in range(6):
 x=-4.84+j*.744
 for i in range(3):S(x+(i-1)*.057,2.55,3.24+.02*(i%2),.018,ink)
 for i in [-1,1]:star(x+i*.207,2.55,3.68+i*.095,.035,ice)
B(0,-1.018,.939,6.99,.024,.014,cream,.006)
for x in [-2.25,0,2.25]:
 star(x,-.665,3.946,.185,wood);star(x,-.67,3.946,.139,gold);star(x,-.68,3.946,.08,pearl)
for x in [-2.33,2.33]:
 for j in [-1,1]:
  line([(x,-.61,3.932+j*.145),(x*1.047,-.54,3.932+j*.084),(x*1.066,-.42,3.932)],.028,gold)
for j in range(3):
 x=-4.31+.35*j
 for a in [-1,1]:C(x+.112*a,1.577,2.22,.015,.04,gold,front=True)
 for k in range(6):B(x,1.554,1.119+.024*k,.19,.013,.009,ink,.003)
col=b.data.collections['07 | Espresso']
for x in [.24,.82]:
 for i in range(9):
  a=i*pi/8
  line([(x+.06*cos(a),-.843,1.83+.06*sin(a)),(x+.071*cos(a),-.843,1.83+.071*sin(a))],.003,ink)
for j in range(29):B(-.084+.044*j,-.618,1.176,.016,.247,.009,silver,.003)
col=b.data.collections['08 | Double reel sealer']
for x in [1.793,2.307]:
 C(x,-.71,2.24,.036,.025,ink,front=True)
 C(x,-.727,2.24,.021,.014,gold,front=True)
for a in [-1,1]:
 for i in range(5):B(2.05+.354*a,-.756,1.798+.031*i,.079,.014,.011,wood,.003)
group('17 | Service')
for j in range(7):
 a=pi*(.14+.12*j);u=3.18+.275*cos(a);v=-.856-.275*sin(a)
 star(u,v-.012,1.111,.026,iv)
# products on the pickup counter
for j in range(3):
 x=2.645+j*.152
 C(x,-.54,1.253,.074,.019,fruit[j])
 C(x,-.54,1.33,.006,.157,gold)
for x in [-3.25,-3,-2.75]:
 C(x,-.29,1.214,.107,.009,gold);C(x,-.29,1.144,.107,.009,gold)
 star(x,-.4,1.18,.027,blue)
for j in range(4):
 x=-1.6+j*.66
 for i in range(7):B(x-.143+.048*i,1.84,1.077,.021,.188,.008,silver,.003)
for j in range(12):
 a=j*pi/6;u,v=cos(a),sin(a)
 line([(u*r+v*t,-3.38+v*r-u*t,.004) for r,t in [(.32,0),(.61,.097),(.99 if j%2==0 else .76,0),(.61,-.097),(.32,0)]],.011,gold)
for r,m in [(1.091,blue),(1.13,gold),(.31,blue)]:
 line([(r*cos(i*pi/48),-3.38+r*sin(i*pi/48),.004) for i in range(97)],.013,m)
for x in [-2.1,0,2.1]:
 light(x,-1.24,.857,8,.58,'ffbd62',(x,-1,.3))
light(-3,2.15,2.65,41,1.7,'74bdff',(-3,2.38,3.4))
light(2.9,-2.1,2.4,27,1.1,'ffda9d',(3,-.89,1.3))
# Guest-facing shop identity
group('16 | Snow boutique')
# lit display in left guest alcove
B(-5.81,-1.49,1.63,.16,2.31,2.68,navy,.06)
for z in [.36,1.04,1.64,2.24,2.92]:
 B(-5.62,-1.49,z,.54,2.4,.08,iv,.02)
 B(-5.345,-1.49,z,.024,2.4,.045,gold,.01)
 B(-5.42,-1.49,z-.056,.038,2.28,.024,cream)
 if z>1:light(-5.43,-1.49,z-.09,13,1.3,'ffd297',(-5.66,-1.49,z-.55))
for j in range(6):
 y=-2.42+j*.37
 for z in [.4,1.68]:
  m=[blue,red,iv][j%3]
  B(-5.56,y,z+.195,.255,.301,.388,m,.021)
  B(-5.56,y,z+.31,.269,.314,.025,gold)
  C(-5.422,y,z+.182,.054,.015,gold,front=True).rotation_euler.y=pi/2
 for k in range(2):
  C(-5.56,y,1.192+.22*k,.112,.209,fruit[(j+k)%6]);C(-5.56,y,1.292+.22*k,.115,.02,gold)
 bottle(-5.57,y,2.29,fruit[j])
# Counter pastry cloche and service paper
x=-2.56;y=-.675
C(x,y,1.074,.19,.043,navy);C(x,y,1.096,.191,.013,gold)
for k in range(2):
 z=1.114+.161*k
 C(x,y,z,.18-k*.047,.017,iv);C(x,y,z+.008,.18-k*.047,.006,gold)
 for i in range(6):
  a=i*pi/3;u=x+(.117-k*.034)*cos(a);v=y+(.117-k*.034)*sin(a)
  lat(u,v,z+.013,[(.031,0),(.04,.046)],wood,k=10)
  S(u,v,z+.066,.039,iv,sz=.76);S(u,v,z+.098,.016,fruit[(i+k)%6])
C(x,y,1.278,.012,.344,gold);S(x,y,1.451,.025,gold)
# a ribbon of light under the kickplate
B(0,-1.003,.113,6.92,.015,.017,cream)
for x in [-2.4,0,2.4]:light(x,-1.065,.109,4,1.42,'ffb955',(x,-1.31,0))




# Rotate the entire assembly with its cups, mechanical parts, dial ticks and Bezier lines.
from mathutils import Matrix
for name,cx,cy in [('07 | Espresso',.53,-.38),('08 | Double reel sealer',2.05,-.42)]:
 col=b.data.collections[name];parts=list(col.objects)
 root=obj('Staff facing '+name,None,(cx,cy,0))
 for o in parts:
  o.parent=root;o.location-=Vector((cx,cy,0))
 root.rotation_euler.z=pi
group('18 | Customer-facing service panels')
for x,y,w,z in [(.53,-.788,1.38,1.53),(2.05,-.88,.749,1.5)]:
 B(x,y,z,w,.042,.618,dark if x<1 else red,.044)
 frame(x,y-.024,z,w-.094,.551,gold,.009)
 for a in [-1,1]:
  for j in range(8):B(x+a*(w*.32),y-.028,z-.113+j*.032,w*.173,.012,.013,ink,.005)
 C(x,y-.038,z,.118,.026,gold,front=True);C(x,y-.06,z,.106,.023,ink,front=True)
 flake(x,y-.077,z,.079,iv)
for x in [1.793,2.307]:
 C(x,-.582,2.24,.059,.049,dark,front=True)
 for j in range(6):
  a=j*pi/3;C(x+.132*cos(a),-.574,2.24+.132*sin(a),.042,.008,dark,front=True)
# guest side is always -Y
group('19 | Label and bench')
paper=mat('Slip','ffefd5');rubber=mat('Rubber','26334b',0,.75)
B(-3.31,-.015,1.157,.314,.287,.222,ink,.036,'Sticker printer')
B(-3.31,-.015,1.254,.316,.274,.066,silver,.026)
B(-3.31,.132,1.198,.209,.016,.032,rubber,.006)
B(-3.31,.156,1.147,.134,.006,.122,paper,.002,rot=(-.22,0,0))
for x in [-3,-2.79]:
 C(x,-.012,1.066,.095,.042,ink)
 for j in range(7):cup(x,-.012,1.09+.031*j)
 for a in [-1,1]:C(x+a*.086,-.035,1.193,.007,.27,gold)
B(-2.4,-.018,1.057,.403,.338,.024,rubber,.014,'Muddle')
C(-2.39,-.036,1.221,.079,.302,silver)
C(-2.39,-.036,1.444,.024,.26,wood)
B(-1.33,-.006,1.054,1.52,.302,.018,navy,.008,'Cup rail')
for i in range(4):
 x=-1.91+i*.307
 cup(x,.005,1.063)
 B(x,.068,1.161,.086,.008,.069,paper,.003,'Ticket '+str(i+1))
 for j in range(4):B(x+.009,.073,1.142+.01*j,.046,.002,.003,ink)
 for j in range(i+1):B(x+.024-j*.013,.073,1.184,.007,.002,.01,red)
 for j in range(3):C(x,.004,1.095+j*.013,.042,.011,fruit[0])
# twin rows with translucent lids and spoon rests
glass=mat('Tinted cover','aed4df',.1,.25)
glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.24
for row in range(2):
 for i in range(6):
  x=-2.154+i*.303;y=-.364-row*.292
  B(x,y,1.073,.294,.285,.064,dark,.014)
  B(x,y,1.102,.272,.266,.012,fruit[(i+row*2)%6],.005)
  for j in range(13):
   S(x+rnd(-.099,.099),y+rnd(-.096,.096),1.111,.019,fruit[(i+row*2)%6])
  for a in [-1,1]:
   B(x+.14*a,y,1.135,.013,.28,.034,silver,.005)
   B(x,y+a*.135,1.135,.28,.012,.034,silver,.005)
  if row or i in [1,4]:
   B(x,y,1.155,.276,.267,.009,glass,.004)
   B(x,y,1.17,.061,.017,.024,dark,.006)
  else:line([(x,y,1.12),(x+.09,y+.124,1.21)],.009,silver)
for j in range(2):
 x=-.443+.161*j
 lat(x,-.07,1.045,[(.055,0),(.076,.219),(.071,.219),(.052,.01)],glass)
 for t in range(5):B(x,.001,1.106+.022*t,.049-.005*(t%2),.005,.004,ink)
 line([(x+.063,-.08,1.245),(x+.095,-.08,1.241),(x+.094,-.08,1.127),(x+.065,-.08,1.127)],.007,silver)
group('20 | Ice and pickup')
B(1.44,2.091,1.064,1.38,.61,.038,dark,.018,'Ice well')
for a in [-1,1]:
 B(1.44+a*.69,2.091,1.088,.045,.639,.062,silver,.012)
 B(1.44,2.091+a*.302,1.088,1.38,.042,.062,silver,.012)
for j in range(124):B(rnd(.828,2.05),rnd(1.857,2.32),rnd(1.086,1.115),.079,.072,.065,white if j%4 else tile,.012,rot=(rnd(0,1),rnd(0,1),rnd(0,1)))
B(1.106,2.09,1.163,.676,.597,.021,silver,.01)
B(1.354,2.081,1.195,.039,.206,.049,dark,.009)
B(1.867,2.11,1.176,.177,.27,.046,blue,.021)
C(1.867,1.883,1.18,.023,.239,dark,front=True)
B(2.853,-.546,1.055,.617,.319,.02,navy,.008,'Finished tray')
B(2.738,-.081,1.149,.222,.18,.207,ink,.018)
for j in range(19):C(2.664+.027*(j%6),-.126+.027*(j//6),1.295,.009,rnd(.219,.328),iv if j%3 else red)
for j in range(8):B(3.196,-.09,1.056+.013*j,.374,.224,.012,paper,.004,rot=(0,0,rnd(-.04,.04)))

# Softer indirect light, differentiated materials and architectural shadows
group('21 | Reflected light')
light(1.13,1.405,2.56,64,2.5,'c2d8ff',(1,-.4,1.52))
light(-1.7,.56,2.4,38,1.8,'ffdfbd',(-1.7,-.4,1))
light(3.93,1.65,3.22,165,1.25,'858eea',(-1,-1,.5))
for m,f,amp in [(wall,4,.105),(tile,6,.11),(silver,45,.048),(iv,9,.064)]:
 nd=m.node_tree.nodes;ln=m.node_tree.links.new
 noise=nd.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=f
 bump=nd.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.022;bump.inputs['Strength'].default_value=amp
 ln(nd.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs[0]);ln(noise.outputs[0],bump.inputs['Height']);ln(bump.outputs[0],nd.get('Principled BSDF').inputs['Normal'])
# reduce saturation and control shadow hue
s.view_settings.exposure=-1.24


group('22 | Arrival')
for x in [-.49,.49]:
 B(x,-6,1.45,.976,.11,2.90,ink,.018)
 B(x,-5.924,1.72,.817,.05,2.025,sky,.02)
 frame(x,-5.884,1.72,.842,2.061,gold,.016)
 frame(x,-5.91,.36,.772,.45,blue,.036)
 for h in [1.15,2.19]:B(x,-5.88,h,.823,.04,.034,ink)
 B(x,-5.88,1.72,.036,.04,2.035,ink)
 C(.19 if x>0 else -.19,-5.8,1.11,.017,.36,gold)
for x in [-4.43,-2.23,2.23,4.43]:
 frame(x,-5.861,2.69,1.97,4.55,iv,.05)
 frame(x,-5.852,2.69,1.80,4.34,gold,.011)
 B(x,-5.797,2.78,.14,.138,.53,wood,.04)
 C(x,-5.652,2.815,.094,.357,cream,k=8)
 light(x,-5.46,2.84,67,.26,'ffbc70')
# Veined stone, turbulence modulated across the counter
stone=mat('Glacial calcite','c1c8d9',.06,.34)
nd=stone.node_tree.nodes;ln=stone.node_tree.links.new
tex=nd.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=2.25;tex.inputs['Detail'].default_value=5
vec=nd.new('ShaderNodeVectorMath');vec.operation='MULTIPLY';vec.inputs[1].default_value=(1,1,.54)
ln(nd.new('ShaderNodeTexCoord').outputs['Object'],vec.inputs[0]);ln(vec.outputs[0],tex.inputs[0])
ramp=nd.new('ShaderNodeValToRGB');el=ramp.color_ramp.elements;el.remove(el[1])
for i,(pos,color) in enumerate([(.18,'9aabba'),(.414,'d6dce6'),(.425,'8998b0'),(.434,'abb9c4'),(.48,'ece7e4'),(.625,'b3bbd1'),(.63,'eef2ff'),(.69,'9cabc3')]):
 e=el[0] if not i else el.new(pos);e.position=pos;e.color=rgb(color)
ln(tex.outputs[0],ramp.inputs[0]);ln(ramp.outputs[0],nd.get('Principled BSDF').inputs['Base Color'])
for o in b.data.collections['03 | Island and storage'].objects:
 if o.active_material==tile:o.data.materials[0]=stone
for x in [-2.66,-.889,.889,2.66]:
 B(x,-1.024,.249,1.658,.042,.103,blue,.014)
 B(x,-1.051,.31,1.655,.012,.013,gold)
for a in [-1,1]:
 B(.53+a*.687,-.831,1.53,.037,.04,.623,silver,.009)
 B(2.05+a*.374,-.903,1.5,.032,.047,.618,silver,.009)
group('13 | Views')
cams=[]
def camera(n,p,t,lens):
 d=b.data.cameras.new(n);d.lens=lens;o=obj(n,d,p);o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler();cams.append(o)
camera('Salon',(-.73,-5.88,1.83),(-.02,.17,1.96),20)
camera('Work',(-2.87,.135,1.725),(-1.64,2.2,1.48),21)
camera('Reels',(1.43,1.52,1.74),(2.03,-.335,1.705),27)
camera('Barista',(-.24,1.53,1.73),(.7,-.4,1.47),16)
camera('Prep',(-1.9,1.31,1.76),(-1.918,-.31,1.17),17)
camera('Wash',(1.62,.38,1.72),(2.02,2.21,1.25),19)
camera('Corner',(-4.12,-5.57,1.68),(-.38,.12,1.96),23)
camera('Queue',(3.69,-5.46,1.61),(-1.27,.19,1.985),24)
camera('Plan',(0,-1.5,5.68),(0,-1.5,0),24);cams[-1].data.type='ORTHO';cams[-1].data.ortho_scale=15.3
s.camera=cams[0]
for ar in b.context.screen.areas:
 if ar.type=='VIEW_3D':ar.spaces.active.region_3d.view_perspective='CAMERA';ar.spaces.active.shading.color_type='MATERIAL'
s.use_nodes=True;nd=s.node_tree.nodes;g=nd.new('CompositorNodeGlare');g.glare_type='FOG_GLOW';g.threshold=1.5;g.size=6;g.mix=-.54
s.node_tree.links.new(nd.get('Render Layers').outputs[0],g.inputs[0]);s.node_tree.links.new(g.outputs[0],nd.get('Composite').inputs[0])
b.context.view_layer.update()
assert b.data.objects['Sliding tray'].matrix_world.translation.y>b.data.objects['Press'].matrix_world.translation.y
for name in ['07 | Espresso','08 | Double reel sealer']:
 assert abs(b.data.objects['Staff facing '+name].rotation_euler.z-pi)<.001
with open(out/'inventory.csv','w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['group','name','material','x','y','z'])
 for o in s.objects:w.writerow([o.users_collection[0].name,o.name,o.active_material.name if o.active_material else '',*o.matrix_world.translation])
b.ops.wm.save_as_mainfile(filepath=str(R/'scenes'/'winter03.blend'))
args=sys.argv[sys.argv.index('--')+1:]
if 'draft' in args:s.render.resolution_percentage=56;s.cycles.samples=4
for c in cams:
 if c.name in args:
  b.data.collections['Pendant'].hide_render=c.name=='Plan'
  s.camera=c;s.render.filepath=str(out/(c.name+'.png'));b.ops.render.render(write_still=True)
b.data.collections['Pendant'].hide_render=False
s.camera=cams[0]
if 'export' in args:b.ops.export_scene.gltf(filepath=str(R/'exports'/'winter03.glb'),export_cameras=True,export_lights=True)
