"""Original editable counter study. Run with Blender 4.5 --background --python.
All dimensions are design estimates except the E02 external size reference.
No external model or image textures. Chinese font is packed on save.
"""
import bpy, math, random, json, sys
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
VERSION = 'counter_v001'
random.seed(21)
for folder in ('scenes', 'renders', 'exports'):
    (ROOT / folder).mkdir(exist_ok=True)
# Operates only in this newly started background process.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = True
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'CUDA'
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == 'CUDA'
    if any(d.use for d in prefs.devices): scene.cycles.device = 'GPU'
except Exception as e:
    print('GPU fallback', e)
scene.render.resolution_x = 1440
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.world.color = (.22, .22, .22)
scene.view_settings.view_transform = 'AgX'
scene.view_settings.exposure = -.8
scene.render.image_settings.file_format = 'PNG'
scene.render.film_transparent = False
scene.render.fps = 24
scene.frame_end = 80
fontpath = Path('C:/Windows/Fonts/msyh.ttc')
font = bpy.data.fonts.load(str(fontpath)) if fontpath.exists() else None

def coll(name):
    c = bpy.data.collections.new(name); scene.collection.children.link(c); return c
architecture = coll('01_Architecture')
furniture = coll('02_Counters_Storage')
equipment = coll('03_Equipment')
props = coll('04_Service_Props')
signage = coll('05_Signage_Lighting')
checks = coll('CHECK_Clearance')
plan = coll('CHECK_Flow_Overlay')
active = architecture

def move(o):
    for c in list(o.users_collection): c.objects.unlink(o)
    active.objects.link(o)
    return o
def mat(name, color, metal=0, rough=.45):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
    return m
ivory=mat('Warm mineral plaster',(.70,.66,.57),rough=.78)
stone=mat('Fine warm terrazzo',(.7,.66,.57),rough=.47)
steel=mat('Brushed stainless steel',(.43,.49,.51),.83,.31)
dark=mat('Graphite powder coat',(.035,.044,.047),.35,.42)
red=mat('Oxide red enamel',(.25,.035,.032),.25,.32)
rubber=mat('Rubber seals',(.012,.016,.017),rough=.8)
cream=mat('Warm porcelain',(.86,.80,.66),rough=.32)
paper=mat('Cup paper',(.85,.79,.64),rough=.65)
amber=mat('Tea amber',(.22,.07,.018),rough=.25)
blue=mat('Cool blue indicator',(.13,.55,.7),rough=.25)
wood=mat('Smoked oak',(.19,.105,.055),rough=.5)
glass=mat('PET clear plastic',(.85,.94,.93),rough=.13)
glass.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value=.85
glass.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value=1.46
film=mat('Translucent sealing film',(.73,.77,.68),metal=.15,rough=.25)
# Procedural textures use object coordinates at a measured meter scale.
for material, scale, strength in [(steel,180,.055),(ivory,48,.12),(wood,8,.11)]:
    n=material.node_tree.nodes; l=material.node_tree.links
    tex=n.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value=scale
    bump=n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value=strength
    bump.inputs['Distance'].default_value=.001
    l.new(tex.outputs['Fac'],bump.inputs['Height']); l.new(bump.outputs['Normal'],n.get('Principled BSDF').inputs['Normal'])
n=stone.node_tree.nodes; l=stone.node_tree.links
coord=n.new('ShaderNodeTexCoord'); vor=n.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value=155
l.new(coord.outputs['Object'],vor.inputs['Vector'])
ramp=n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position=.12
ramp.color_ramp.elements[0].color=(.12,.10,.08,1); ramp.color_ramp.elements[1].position=.24
ramp.color_ramp.elements[1].color=(.71,.67,.58,1)
l.new(vor.outputs['Distance'],ramp.inputs[0]); l.new(ramp.outputs[0],n.get('Principled BSDF').inputs['Base Color'])

def finish(o,name,material,bevel=0):
    move(o); o.name=name
    if material: o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new('Manufactured edge radius','BEVEL'); mod.width=bevel; mod.segments=3
        mod=o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL')
    return o
def box(name,loc,size,material,bevel=.008):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object
    o.dimensions=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,name,material,bevel)
def cyl(name,loc,r,depth,material,axis='Z',r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=r,radius2=r if r2 is None else r2,depth=depth,location=loc)
    o=bpy.context.object
    if axis=='X': o.rotation_euler[1]=math.pi/2
    if axis=='Y': o.rotation_euler[0]=math.pi/2
    finish(o,name,material,.0015)
    for p in o.data.polygons: p.use_smooth=True
    return o
def torus(name,loc,major,minor,material,axis='Z'):
    bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=10,location=loc,major_radius=major,minor_radius=minor)
    o=bpy.context.object
    if axis=='X': o.rotation_euler[1]=math.pi/2
    if axis=='Y': o.rotation_euler[0]=math.pi/2
    return finish(o,name,material)
def pipe(name,points,radius,material):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.resolution_u=12
    cu.bevel_depth=radius; cu.bevel_resolution=3
    sp=cu.splines.new('POLY'); sp.points.add(len(points)-1)
    for p,co in zip(sp.points,points): p.co=(*co,1)
    ob=bpy.data.objects.new(name,cu); active.objects.link(ob); cu.materials.append(material); return ob
def text(name,body,loc,size,material,rotation=(math.pi/2,0,0),align='LEFT'):
    cu=bpy.data.curves.new(name,'FONT'); cu.body=body; cu.size=size; cu.align_x=align; cu.extrude=.0006
    if font: cu.font=font
    ob=bpy.data.objects.new(name,cu); active.objects.link(ob); ob.location=loc; ob.rotation_euler=rotation; cu.materials.append(material); return ob
def empty(name,loc):
    o=bpy.data.objects.new(name,None); active.objects.link(o); o.location=loc; o.empty_display_size=.06; return o
def parent(o,p):
    bpy.context.view_layer.update()
    world=o.matrix_world.copy(); o.parent=p
    o.matrix_parent_inverse=p.matrix_world.inverted()
    o.matrix_world=world
def cup(name,x,y,z,material=paper,drink=False):
    # Open vessel: outer wall, lip, inner wall and base, not a solid cone.
    N=48; verts=[]
    for radius,height in [(.031,0),(.047,.145),(.045,.145),(.029,.003)]:
        verts += [(x+radius*math.cos(i*2*math.pi/N),y+radius*math.sin(i*2*math.pi/N),z+height) for i in range(N)]
    faces=[]
    for ring in range(3):
        for i in range(N): faces.append((ring*N+i,ring*N+(i+1)%N,(ring+1)*N+(i+1)%N,(ring+1)*N+i))
    faces.append(tuple(range(3*N,4*N)))
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(verts,[],faces); mesh.update()
    o=bpy.data.objects.new(name,mesh); active.objects.link(o); mesh.materials.append(material)
    for p in mesh.polygons:p.use_smooth=True
    torus(name+'_rolled_lip',(x,y,z+.145),.046,.002,material)
    if drink: cyl(name+'_tea',(x,y,z+.058),.029,.110,amber,r2=.041)
    return o
def light(name,loc,power,color,size,target):
    d=bpy.data.lights.new(name,'AREA'); d.energy=power; d.color=color; d.shape='DISK'; d.size=size
    o=bpy.data.objects.new(name,d); signage.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o
def camera(name,loc,target,lens=42,ortho=None):
    d=bpy.data.cameras.new(name); o=bpy.data.objects.new(name,d); scene.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.lens=lens
    if ortho:d.type='ORTHO';d.ortho_scale=ortho
    return o

# Architectural slice, open to the viewer; not an approved full store footprint.
box('Floor slab',(0,-.65,-.09),(5.8,4.4,.18),dark)
for ix in range(10):
    for iy in range(8):
        box('Floor porcelain tile',(-2.61+ix*.58,-2.56+iy*.55,.006),(.575,.545,.025),ivory,.002)
box('Back plaster wall',(0,1.35,1.45),(5.8,.14,2.9),ivory)
box('Left return wall',(-2.85,.40,1.45),(.13,1.9,2.9),ivory)
box('Red skirting',(0,1.25,.09),(5.65,.035,.14),red)
for ix in range(29):
    for iz in range(4):
        box('Glazed backsplash',(-2.7+ix*.194,1.265,1.02+iz*.15),(.189,.023,.145),cream,.003)
active=furniture
# 4.4m preparation run; refrigerator has real inset doors and hinge pivots.
box('Toe kick',(0,.75,.10),(4.45,.54,.18),rubber)
box('Counter carcass',(0,.76,.49),(4.5,.68,.77),dark)
box('Terrazzo worktop',(0,.70,.915),(4.62,.86,.055),stone,.018)
box('Steel upstand',(0,1.10,.98),(4.5,.025,.10),steel,.005)
doors=[]
for i,x in enumerate([-1.85,-1.11,-.37,.37,1.11,1.85]):
    pivot=empty('Fridge_Door_%02d_HINGE'%i,(x-.352,.398,.46))
    door=box('Cold storage door %02d'%i,(x,.385,.49),(.716,.055,.69),steel)
    handle=box('Recessed pull %02d'%i,(x,.346,.75),(.36,.028,.022),dark,.009)
    parent(door,pivot);parent(handle,pivot);doors.append(pivot)
    for j in range(5):box('Lower ventilation',(x-.20+j*.10,.351,.19),(.065,.005,.009),rubber,.002)
    text('Storage ID','0'+str(i+1),(x-.27,.351,.61),.027,dark)
doors[3].rotation_euler[2]=0;doors[3].keyframe_insert('rotation_euler',frame=1)
doors[3].rotation_euler[2]=-math.radians(85);doors[3].keyframe_insert('rotation_euler',frame=80)
doors[3].rotation_euler[2]=0
# Customer handoff counter on the right, keeps worktop visible.
box('Pickup plinth',(2.28,-.58,.10),(.69,1.35,.20),dark)
box('Pickup cabinet',(2.28,-.58,.52),(.76,1.44,.83),red,.025)
for i in range(13):box('Pickup vertical seam',(1.889,-1.24+i*.105,.49),(.008,.008,.71),dark,.002)
box('Pickup stone cap',(2.28,-.58,.97),(.86,1.54,.07),stone,.024)
active=signage
text('Pickup sign','取 餐',(2.28,-1.313,.64),.105,cream,align='CENTER')
text('Pickup subline','PICK UP / 03',(2.28,-1.314,.55),.033,cream,align='CENTER')
box('Menu casing',(.72,1.17,2.20),(2.58,.12,.59),dark,.018)
box('Menu ivory face',(.72,1.10,2.20),(2.50,.015,.51),paper,.006)
text('Brand','雪皇的后厨',(-2.12,1.16,2.27),.23,red)
text('Brand subtitle','XUE HUANG / TEA LAB',(-2.10,1.16,2.14),.052,dark)
for x,title,sub in [(-.40,'干冰干柠檬水','30  /  AIR TO ICE'),(.43,'现萃速溶咖啡','24  /  FRESH INSTANT'),(1.26,'白芝麻火麒麟','32  /  FIRE CONE')]:
    text('Menu item',title,(x,1.079,2.25),.07,dark)
    text('Menu details',sub,(x,1.079,2.10),.029,red)
box('Equipment shelf',(-.10,1.01,1.81),(4.25,.30,.035),steel)
for x in [-1.8,0,1.8]:box('Shelf bracket',(x,1.14,1.71),(.025,.18,.19),dark)
glow=mat('Warm LED diffuser',(1,.78,.46),rough=.3)
bs=glow.node_tree.nodes['Principled BSDF'];bs.inputs['Emission Color'].default_value=(1,.70,.38,1);bs.inputs['Emission Strength'].default_value=3
box('Under shelf light',(-.1,.87,1.786),(4.0,.025,.012),glow,.003)
light('Task light',(-.1,.75,1.75),100,(1,.82,.62),2.5,(0,.45,.9))
for x in [-1.3,1.3]:
    cyl('Pendant cable',(x,-.6,2.65),.005,.55,dark)
    cyl('Pendant shade',(x,-.6,2.35),.16,.13,dark,r2=.09)
    cyl('Pendant diffuser',(x,-.6,2.28),.13,.008,glow)
    light('Pendant pool',(x,-.6,2.25),100,(1,.79,.57),.28,(x,-.3,.5))
light('Large soft daylight',(-3,-3,4.7),950,(.76,.87,1),4,(0,.5,1))
light('Warm side bounce',(4,-.5,3.5),650,(1,.83,.65),3,(.5,.5,1))
light('Camera fill',(1,-4,2.6),220,(.85,.92,1),3,(0,.6,1))

active=equipment
# Tea urns: barrel bodies, removable lids, handles and spigots with cup clearance.
for idx,x in enumerate([-1.72,-1.15]):
    for dx in [-.13,.13]:box('Urn foot',(x+dx,.75,.97),(.045,.20,.055),rubber)
    cyl('Tea urn insulated body',(x,.76,1.23),.19,.48,steel)
    cyl('Urn lower trim',(x,.76,1.015),.195,.045,dark)
    cyl('Urn lid',(x,.76,1.48),.201,.027,steel)
    box('Urn lid handle',(x,.76,1.515),(.10,.033,.045),dark)
    for dx in [-.213,.213]:box('Urn side handle',(x+dx,.76,1.33),(.045,.085,.08),dark)
    pipe('Tea spout',[(x,.58,1.11),(x,.49,1.11),(x,.49,1.075)],.012,steel)
    box('Tea tap lever',(x,.51,1.17),(.024,.025,.08),dark)
    box('Tea barrel label',(x,.566,1.30),(.13,.007,.065),paper,.003)
    text('Tea label',['红茶','乌龙'][idx],(x,.559,1.285),.035,dark,align='CENTER')
    box('Urn drip tray',(x,.46,.956),(.31,.23,.022),dark)
    for j in range(8):box('Drip grate',(x-.13+j*.037,.46,.970),(.012,.20,.004),steel,.001)

# Original sealer concept: E02 overall reference 32/40/60cm; internal routing is a study.
sx,sy,sz=.68,.65,.945
sealer=empty('Sealer_CONCEPT_ROOT',(sx,sy,sz))
before=set(bpy.data.objects)
def sb(name,loc,size,m,bevel=.006):return box(name,(sx+loc[0],sy+loc[1],sz+loc[2]),size,m,bevel)
def sc(name,loc,r,d,m,axis='Z'):return cyl(name,(sx+loc[0],sy+loc[1],sz+loc[2]),r,d,m,axis)
sb('Sealer base',(0,0,.025),(.32,.40,.05),dark)
for x in [-.135,.135]:
    for y in [-.16,.16]:sc('Sealer rubber foot',(x,y,.006),.018,.012,rubber)
sb('Rear service enclosure',(0,.135,.135),(.29,.10,.19),steel)
for x in [-.137,.137]:sb('Sealer side column',(x,.015,.22),(.045,.23,.36),steel)
sb('Sealer control housing',(0,.005,.415),(.32,.27,.115),red,.016)
sb('Display bezel',(-.063,-.137,.429),(.115,.009,.043),dark,.004)
text('Sealer temperature','165',(sx-.107,sy-.143,sz+.421),.025,blue)
for x,m in [(.034,blue),(.083,cream),(.124,red)]:sc('Control button',(x,-.138,.427),.012,.008,m,'Y')
sb('Control legend',(0,-.136,.382),(.24,.005,.006),cream,.001)
# Open chamber; platen is above the film, cup enters beneath it.
head=empty('Sealer_HEAT_HEAD_Z',(sx,sy-.022,sz+.327))
o=sc('Heat platen',(0,-.022,.327),.061,.032,steel);parent(o,head)
o=sc('Heater shaft',(0,-.022,.36),.018,.036,dark);parent(o,head)
rails=[sc('Drawer guide rail',(x,-.115,.233),.007,.19,steel,'Y') for x in [-.095,.095]]
drawer=empty('Sealer_CUP_DRAWER_Y',(sx,sy-.21,sz+.252))
for rail in rails:parent(rail,drawer)
parts=[]
parts.append(sb('Cup drawer frame',(0,-.21,.09),(.235,.19,.025),steel))
# Actual opening in cup carrier, no opaque block crossing the cup.
plate=parts.pop();bpy.data.objects.remove(plate,do_unlink=True)
for x in [-.091,.091]:parts.append(sb('Cup carrier side',(x,-.21,.252),(.045,.19,.025),steel))
for y in [-.286,-.134]:parts.append(sb('Cup carrier cross',(0,y,.252),(.14,.037,.025),steel))
parts.append(torus('95mm cup support',(sx,sy-.21,sz+.265),.0485,.006,steel))
parts.append(sb('Drawer front',(0,-.315,.242),(.25,.025,.065),red))
parts.append(sb('Drawer pull',(0,-.34,.247),(.12,.028,.023),dark))
for o in parts:parent(o,drawer)
# A cup on the extended carrier, rim above support; body passes through ring.
old=set(bpy.data.objects);cup('Cup at sealer',sx,sy-.21,sz+.130,paper,True)
for o in set(bpy.data.objects)-old:parent(o,drawer)
drawer.keyframe_insert('location',frame=1)
drawer.location.y+=.188;drawer.keyframe_insert('location',frame=40)
drawer.location.y-=.188;drawer.keyframe_insert('location',frame=80)
head.keyframe_insert('location',frame=1)
head.location.z-=.036;head.keyframe_insert('location',frame=40)
head.location.z+=.036;head.keyframe_insert('location',frame=80)
# Two overhead X-axis reels; supports and visible continuous guide path.
for y,r,title in [(.115,.089,'Supply'),(-.12,.055,'Waste')]:
    for x in [-.13,.13]:sb(title+' reel bracket',(x,y,.49),(.018,.033,.15),dark)
    sc(title+' axle',(0,y,.535),.009,.32,steel,'X')
    reel=empty('Sealer_'+title.upper()+'_REEL_X',(sx,sy+y,sz+.535))
    old=set(bpy.data.objects)
    sc(title+' film reel',(0,y,.535),r,.115,film,'X')
    for x in [-.062,.062]:
        sc(title+' flange',(x,y,.535),r+.004,.004,paper,'X')
        sc(title+' hub',(x*1.15,y,.535),.021,.015,dark,'X')
    for o in set(bpy.data.objects)-old:parent(o,reel)
    reel.keyframe_insert('rotation_euler',frame=1);reel.rotation_euler.x=math.pi;reel.keyframe_insert('rotation_euler',frame=80)
# Strip passes under upper assembly into sealing plane and up to waste spool.
route=[(.115,.448),(.16,.42),(.16,.275),(-.115,.275),(-.17,.36),(-.17,.49)]
vs=[(sx+x,sy+y,sz+z) for y,z in route for x in [-.057,.057]]
mesh=bpy.data.meshes.new('Film web path');mesh.from_pydata(vs,[],[(i*2,i*2+1,i*2+3,i*2+2) for i in range(len(route)-1)])
web=bpy.data.objects.new('FILM_WEB_concept_pending_manual',mesh);active.objects.link(web);mesh.materials.append(film)
for y,z in [(.16,.42),(.16,.275),(-.115,.275),(-.17,.36)]:sc('Film guide roller',(0,y,z),.009,.15,steel,'X')
for x in [-.14,.14]:
    for z in [.14,.31]:sc('Case screw',(x,-.105,z),.004,.004,dark,'Y')
for j in range(6):sb('Side cooling slot',(.161,.06,.14+j*.018),(.004,.065,.005),rubber,.001)
for o in set(bpy.data.objects)-before:
    if o.parent is None:parent(o,sealer)
sealer['reference']='E02 exterior 32/40/60cm; original concept, not a SY950 replica'
sealer['film_route_status']='Estimated; manufacturer threading diagram not yet verified'

active=props
# Pump bottles and shaker on a washable bar mat.
box('Bar mat',(-.28,.48,.951),(.71,.40,.014),rubber,.008)
for x in [-.48,-.29]:
    cyl('Syrup bottle',(x,.78,1.09),.052,.27,amber,r2=.046)
    cyl('Bottle cap',(x,.78,1.236),.033,.022,dark)
    pipe('Pump stem',[(x,.78,1.25),(x,.78,1.32),(x,.67,1.32),(x,.67,1.30)],.007,steel)
    box('Pump bottle label',(x,.727,1.09),(.065,.006,.082),paper,.002)
    text('Pump label','糖浆',(x,.722,1.075),.023,dark,align='CENTER')
for x,y in [(-.32,.40),(-.07,.57)]:
    cyl('Shaker body',(x,y,1.04),.038,.17,steel,r2=.05)
    cyl('Shaker shoulder',(x,y,1.15),.051,.045,steel,r2=.026)
    cyl('Shaker cap',(x,y,1.185),.027,.025,dark)
cup('Mixing cup',-.05,.33,.963,glass,True)
# Cup stacks and completed drinks at handoff.
for x in [1.23,1.43]:
    for j in range(7):cup('Nested takeaway cup',x,.88,.947+j*.013)
for x,y in [(1.31,.42),(2.25,-.75),(2.28,-.40)]:
    cup('Ready cup',x,y,1.009 if x>2 else .946,paper,True)
    z=1.009 if x>2 else .946
    cyl('Sealed film lid',(x,y,z+.148),.048,.0018,film)
    text('Cup brand','雪皇',(x,y-.044,z+.07),.024,red,align='CENTER')
# Ingredients recessed pan tray plus containers at right of preparation run.
box('Ingredient tray',(1.85,.68,.97),(.41,.50,.04),steel)
for x in [1.75,1.95]:
    for y in [.55,.78]:
        box('Ingredient pan',(x,y,1.015),(.18,.20,.07),dark,.015)
        box('Ingredient contents',(x,y,1.049),(.15,.17,.009),amber,.01)
        for j in range(9):cyl('Topping pearl',(x+random.uniform(-.06,.06),y+random.uniform(-.07,.07),1.059),.008,.012,cream)
# Shelf stock, original generic packaging.
for j in range(11):
    x=-1.8+j*.33
    if j%3:
        cyl('Stock canister',(x,1.0,1.94),.065,.22,paper)
        cyl('Canister lid',(x,1.0,2.055),.068,.015,dark)
        text('Stock ID',f'{j+1:02}',(x,.933,1.92),.035,red,align='CENTER')
    else:
        box('Supply bag',(x,1.0,1.96),(.19,.12,.27),wood,.018)
        box('Bag label',(x,.934,1.97),(.11,.005,.09),paper,.002)
# A ticket rail and small order slips.
box('Ticket rail',(1.52,1.23,1.60),(1.05,.025,.025),steel)
for j in range(3):
    x=1.19+j*.23;box('Order slip',(x,1.21,1.51),(.16,.004,.16),paper,.001)
    text('Order number',f'0{j+7}',(x,1.204,1.53),.035,dark,align='CENTER')
    for k in range(3):box('Receipt ink',(x,1.203,1.49-k*.018),(.09,.001,.002),dark,0)

# Left return is a separate wash / prep station; open sink built from walls.
active=furniture
box('Wash station body',(-2.43,.13,.46),(.57,1.33,.76),steel)
for x in [-2.69,-2.17]:box('Sink rim side',(x,.20,.93),(.055,.65,.04),steel)
for y in [-.10,.50]:box('Sink rim end',(-2.43,y,.93),(.52,.055,.04),steel)
box('Sink bottom',(-2.43,.20,.73),(.46,.54,.025),steel)
for x in [-2.665,-2.195]:box('Sink inner wall',(x,.20,.82),(.015,.56,.20),steel)
for y in [-.075,.475]:box('Sink inner end',(-2.43,y,.82),(.46,.015,.20),steel)
cyl('Sink drain',(-2.43,.20,.748),.028,.005,dark)
box('Draining worktop',(-2.43,-.43,.93),(.58,.56,.04),steel)
for j in range(9):box('Drain rib',(-2.65+j*.054,-.43,.954),(.007,.43,.004),steel,.002)
active=equipment
pipe('Swan neck faucet',[(-2.43,.59,.95),(-2.43,.59,1.24),(-2.43,.55,1.29),(-2.43,.37,1.29),(-2.43,.32,1.24),(-2.43,.32,1.20)],.015,steel)
box('Faucet lever',(-2.34,.59,1.02),(.09,.025,.02),steel)
active=props
box('Wash return tub',(-2.43,-.43,.995),(.36,.34,.07),dark,.02)
cyl('Waste bin',(-2.40,-1.00,.28),.19,.53,dark,r2=.22)
cyl('Waste bin lid',(-2.40,-1.00,.56),.23,.035,steel)
box('Stock crate',(-1.65,1.00,.30),(.45,.35,.35),wood) # hidden stock, recorded in inventory
# Prep trolley at left entry.
active=furniture
for x in [-1.84,-1.24]:
    for y in [-1.64,-1.20]:
        cyl('Trolley leg',(x,y,.48),.015,.74,steel)
        cyl('Trolley wheel',(x,y,.10),.055,.035,rubber,'X')
box('Trolley top',(-1.54,-1.42,.87),(.70,.54,.035),steel)
box('Trolley lower shelf',(-1.54,-1.42,.29),(.67,.52,.025),steel)
active=props
for x in [-1.72,-1.43]:
    box('Refill container',(x,-1.42,.985),(.24,.29,.19),cream,.018)
    box('Refill container lid',(x,-1.42,1.085),(.25,.30,.02),dark)
text('Trolley label','补料',(-1.54,-1.70,.73),.06,dark,align='CENTER')

# Clearance volumes are inspectable but absent from beauty renders and exports.
active=checks
for name,loc,size in [
    ('Sealer drawer sweep',(.68,.37,1.08),(.27,.37,.29)),
    ('Sealer reel service',(.68,.65,1.73),(.46,.50,.35)),
    ('Fridge door sweep',(.37,.02,.45),(.75,.77,.75)),
    ('Single operator envelope',(.30,-.50,.88),(.60,.45,1.75)),
    ('Second operator envelope',(-.70,-.55,.88),(.60,.45,1.75))]:
    o=box(name,loc,size,blue,0);o.display_type='WIRE';o.hide_render=True
    o['status']='Design estimate / not a collision simulation'
checks.hide_render=True

active=plan
flowmats=[mat('Flow teal',(.03,.45,.40)),mat('Flow orange',(.95,.30,.035)),mat('Flow red',(.55,.055,.045))]
for m,color in zip(flowmats,[(.003,.09,.065),(.34,.055,.003),(.20,.004,.003)]):
    nodes=m.node_tree.nodes; nodes.clear()
    emit=nodes.new('ShaderNodeEmission');emit.inputs['Color'].default_value=(*color,1)
    out=nodes.new('ShaderNodeOutputMaterial');m.node_tree.links.new(emit.outputs[0],out.inputs['Surface'])
def arrow(name,points,m):
    pipe(name,points,.016,m)
    a,b=Vector(points[-2]),Vector(points[-1]);v=(b-a).normalized(); side=Vector((-v.y,v.x,0))
    pipe(name+' arrow',[b-v*.16+side*.09,b,b-v*.16-side*.09],.016,m)
arrow('Cup flow',[(-1.4,.10,1.68),(-.35,.10,1.68),(.68,.10,1.68),(1.50,-.22,1.68),(2.28,-.60,1.68)],flowmats[0])
arrow('Refill flow',[(-1.54,-1.42,1.68),(-1.05,-1.05,1.68),(-1.05,-.35,1.68),(-.2,-.1,1.68)],flowmats[1])
arrow('Wash return flow',[(-.10,-.30,1.69),(-.70,-.75,1.69),(-2.08,-.75,1.69),(-2.43,-.43,1.69)],flowmats[2])
for label,loc,m in [('制作 → 封杯 → 取餐',(.1,.02,1.73),flowmats[0]),('补料 / 共用员工通道',(-.7,-1.58,1.73),flowmats[1]),('送洗 / 与补料交叉',(-2.1,-.95,1.73),flowmats[2])]:
    text('Flow label',label,loc,.095,m,rotation=(0,0,0))
text('Plan note','局部候选 · 所有通道为试参数 · 非施工图',(-2.5,-2.28,1.73),.105,dark,rotation=(0,0,0))
plan.hide_render=True;plan.hide_viewport=True

cams={
    'overall':camera('CAM_01_overall',(-4.5,-6.5,3.35),(0,.35,1.25),43),
    'employee':camera('CAM_02_employee',(.05,-1.45,1.67),(.10,.69,1.20),25),
    'sealer':camera('CAM_03_sealer',(1.48,-.75,1.80),(.68,.56,1.26),58),
    'plan':camera('CAM_04_plan',(0,-.45,8),(0,-.45,0),ortho=6.4),
}
scene.frame_set(1)
scene.camera=cams['overall']
scene['version']=VERSION
scene['scope']='Local visual candidate, not final shop design; no game import validation'
scene['references']='D01 material relationship; E02 exterior size only; L01/T02 functional relationships'
for a in bpy.data.screens:
    for area in a.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.overlay.show_overlays=False
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'scenes'/f'{VERSION}.blend'))
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'scenes'/f'{VERSION}.blend'))
inventory={c.name:[o.name for o in c.objects] for c in [architecture,furniture,equipment,props,signage,checks,plan]}
(ROOT/'scenes'/f'{VERSION}_objects.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf-8')
for name,cam in cams.items():
    scene.camera=cam
    plan.hide_render=name!='plan';plan.hide_viewport=name!='plan'
    scene.render.filepath=str(ROOT/'renders'/f'{VERSION}_{name}.png')
    bpy.ops.render.render(write_still=True)
plan.hide_render=True;plan.hide_viewport=True
scene.camera=cams['overall']
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'scenes'/f'{VERSION}.blend'))
# Export only renderable meshes, with procedural material approximation noted.
bpy.ops.object.select_all(action='DESELECT')
for c in [architecture,furniture,equipment,props]:
    for o in c.objects:
        if o.type=='MESH':o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'exports'/f'{VERSION}.glb'),use_selection=True,export_format='GLB',export_animations=False)
print('DELIVERY_COMPLETE',VERSION)
