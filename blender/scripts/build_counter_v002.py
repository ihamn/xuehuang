"""Revise v001 in a separate process; preserve the original editable scene."""
import bpy, math, json, random
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
VERSION='counter_v002'
bpy.ops.wm.open_mainfile(filepath=str(ROOT/'scenes/counter_v001.blend'))
scene=bpy.context.scene;scene.frame_set(1)
random.seed(32)
furniture=bpy.data.collections['02_Counters_Storage']
equipment=bpy.data.collections['03_Equipment']
props=bpy.data.collections['04_Service_Props']
signage=bpy.data.collections['05_Signage_Lighting']
checks=bpy.data.collections['CHECK_Clearance']
active=furniture
steel=bpy.data.materials['Brushed stainless steel']
dark=bpy.data.materials['Graphite powder coat']
rubber=bpy.data.materials['Rubber seals']
cream=bpy.data.materials['Warm porcelain']
red=bpy.data.materials['Oxide red enamel']
paper=bpy.data.materials['Cup paper']

def delete(o):bpy.data.objects.remove(o,do_unlink=True)
def finish(o,name,m,bevel=0):
    for c in list(o.users_collection):c.objects.unlink(o)
    active.objects.link(o);o.name=name
    if m:o.data.materials.append(m)
    if bevel:
        b=o.modifiers.new('Edge radius','BEVEL');b.width=bevel;b.segments=3
        o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def box(name,loc,size,m,bevel=.006):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(o,name,m,bevel)
def cyl(name,loc,r,h,m,axis='Z',r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=48,radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc)
    o=bpy.context.object
    if axis=='X':o.rotation_euler[1]=math.pi/2
    if axis=='Y':o.rotation_euler[0]=math.pi/2
    finish(o,name,m,.0015)
    for p in o.data.polygons:p.use_smooth=True
    return o
def empty(name,loc):
    o=bpy.data.objects.new(name,None);active.objects.link(o);o.location=loc;o.empty_display_size=.04;return o
def parent(o,p):
    bpy.context.view_layer.update();w=o.matrix_world.copy();o.parent=p
    o.matrix_parent_inverse=p.matrix_world.inverted();o.matrix_world=w
def mat(name,color,rough=.4,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1)
    p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return m
def camera(name,loc,target,lens):
    d=bpy.data.cameras.new(name);o=bpy.data.objects.new(name,d);scene.collection.objects.link(o)
    o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();d.lens=lens;return o
def area(name,loc,target,power,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='RECTANGLE';d.size=size;d.size_y=.10
    o=bpy.data.objects.new(name,d);signage.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();return o

# No scene lettering, numeric display, fake receipt strokes or abandoned labels.
remove_prefixes=('Stock canister','Canister lid','Supply bag','Bag label','Menu casing','Menu ivory face',
                 'Ticket rail','Order slip','Receipt ink','Tea barrel label','Pump bottle label',
                 'Ingredient tray','Ingredient pan','Ingredient contents','Topping pearl','Lower ventilation')
for o in list(scene.objects):
    if o.type=='FONT' or o.name.startswith(remove_prefixes):delete(o)
for curve in list(bpy.data.curves):
    if curve.users==0:bpy.data.curves.remove(curve)
for font in list(bpy.data.fonts):
    if font.users==0 and font.name!='Bfont':bpy.data.fonts.remove(font)
# Old flow is no longer representative. The new plan is an unlabelled inspection view.
for o in list(bpy.data.collections['CHECK_Flow_Overlay'].objects):delete(o)

# Move both complete urn assemblies to a deeper upper rack; no new tiny shelf stock.
for o in scene.objects:
    if o.name.startswith(('Urn ','Tea urn','Tea spout','Tea tap','Drip grate')):
        o.location.y+=.12;o.location.z+=.885
shelf=bpy.data.objects['Equipment shelf'];shelf.location=(-1.12,.83,1.81);shelf.dimensions=(2.25,.80,.035)
for o in list(scene.objects):
    if o.name.startswith('Shelf bracket'):delete(o)
active=furniture
for x in [-2.08,-1.12,-.16]:
    box('Upper rack wall upright',(x,1.19,1.65),(.035,.035,.32),steel)
    box('Upper rack horizontal support',(x,.84,1.77),(.035,.73,.04),steel)
    # Sloped rear braces, with no obstruction under the urn spigots.
    o=box('Upper rack diagonal brace',(x,1.03,1.64),(.025,.36,.025),steel)
    o.rotation_euler.x=math.radians(35)
led=bpy.data.objects['Under shelf light'];led.location=(-1.12,.48,1.786);led.dimensions=(2.10,.025,.012)
bpy.data.objects['Task light'].location=(-1.12,.45,1.75)

# Stainless replacement worktops, including side handoff surface.
top=bpy.data.objects['Terrazzo worktop'];top.name='Stainless recessed worktop'
top.data.materials.clear();top.data.materials.append(steel)
for mod in list(top.modifiers):top.modifiers.remove(mod)
pickup=bpy.data.objects['Pickup stone cap'];pickup.name='Stainless pickup cap'
pickup.data.materials.clear();pickup.data.materials.append(steel)
# Open the cabinet carcass, so clear doors show real interior instead of a solid block.
delete(bpy.data.objects['Counter carcass'])
delete(bpy.data.objects['Stock crate'])
box('Cabinet inner rear',(0,1.077,.48),(4.5,.025,.72),steel)
box('Cabinet inner floor',(0,.755,.155),(4.50,.65,.035),steel)
for x in [-2.25,-1.48,-.74,0,.74,1.48,2.25]:
    box('Cabinet vertical divider',(x,.755,.48),(.025,.65,.67),steel)
for z in [.36,.60]:box('Cabinet storage shelf',(0,.755,z),(4.47,.63,.018),steel)
for x in [-1.85,-1.11,-.37,.37,1.11,1.85]:
    box('Cabinet upper front rail',(x,.43,.84),(.72,.035,.075),steel)

# Six actual rectangular openings, in only the left ingredient zone.
# All wells have independent removable liners and sit BELOW the work surface.
well_positions=[(x,y) for x in [-1.87,-1.46,-1.05] for y in [.51,.91]]
for i,(x,y) in enumerate(well_positions):
    cutter=box('Temporary well cut',(x,y,.925),(.32,.29,.30),None,.012)
    bpy.context.view_layer.objects.active=cutter
    for mod in list(cutter.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.context.view_layer.objects.active=top
    mod=top.modifiers.new('Rectangular inset %02d'%i,'BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cutter
    bpy.ops.object.modifier_apply(modifier=mod.name);delete(cutter)
    root=empty('TOPPING_WELL_%02d_REMOVABLE'%i,(x,y,.94))
    before=set(scene.objects)
    box('Well bottom %02d'%i,(x,y,.772),(.306,.276,.012),steel,.008)
    for dx in [-.153,.153]:box('Well side %02d'%i,(x+dx,y,.852),(.008,.276,.16),steel,.003)
    for dy in [-.138,.138]:box('Well end %02d'%i,(x,y+dy,.852),(.306,.008,.16),steel,.003)
    for dx in [-.165,.165]:box('Well rim side %02d'%i,(x+dx,y,.945),(.018,.316,.007),steel,.003)
    for dy in [-.152,.152]:box('Well rim end %02d'%i,(x,y+dy,.945),(.348,.018,.007),steel,.003)
    for o in set(scene.objects)-before:parent(o,root)
    root['estimated_opening_m']=[.32,.29];root['estimated_depth_m']=.17
mod=top.modifiers.new('Inset edge roll','BEVEL');mod.width=.003;mod.segments=3
top.modifiers.new('Worktop normals','WEIGHTED_NORMAL')
# Keep two wells visibly empty; the remaining contents are well below rim level.
active=props
pearls=mat('Dark tapioca',(.055,.017,.008),.22)
jelly=mat('Golden jelly',(.56,.22,.025),.28)
fruit=mat('Berry topping',(.34,.018,.025),.35)
for i,(x,y) in enumerate(well_positions):
    if i in [1,4]:continue
    m=[pearls,jelly,fruit,cream][i%4]
    box('Recessed ingredient portion',(x,y,.807),(.27,.24,.052),m,.008)
    for j in range(24):
        px=x+random.uniform(-.115,.115);py=y+random.uniform(-.10,.10)
        if i%2:cyl('Ingredient pieces',(px,py,.842),.010,.014,m)
        else:box('Ingredient cubes',(px,py,.842),(.017,.018,.016),m,.004)

# Thin, truly transmissive glass plus a metal frame around every hinged door.
clear=mat('Clear cabinet glass',(.96,.99,.98),.035)
p=clear.node_tree.nodes['Principled BSDF'];p.inputs['Transmission Weight'].default_value=1;p.inputs['IOR'].default_value=1.45
active=furniture
for i,x in enumerate([-1.85,-1.11,-.37,.37,1.11,1.85]):
    delete(bpy.data.objects['Cold storage door %02d'%i])
    pivot=bpy.data.objects['Fridge_Door_%02d_HINGE'%i]
    pane=box('Transparent cabinet door %02d'%i,(x,.384,.49),(.636,.008,.59),clear,.002);parent(pane,pivot)
    for dx in [-.339,.339]:parent(box('Glass door vertical frame',(x+dx,.384,.49),(.038,.038,.69),steel),pivot)
    for z in [.164,.816]:parent(box('Glass door horizontal frame',(x,.384,z),(.716,.038,.038),steel),pivot)
    # Containers give visible depth and scale through the door.
    active=props
    for j in range(3):
        xx=x-.20+j*.20
        box('Chilled ingredient box',(xx,.76,.455),(.16,.28,.15),cream,.012)
        box('Chilled box lid',(xx,.76,.537),(.17,.29,.016),dark,.006)
        cyl('Cold milk bottle',(xx,.76,.255),.052,.15,paper)
        cyl('Cold bottle neck',(xx,.76,.342),.026,.023,dark)
    area('Cabinet interior light %02d'%i,(x,.95,.70),(x,.45,.32),6,.50)
    active=furniture

# Place previously stacked cups away from the new machine footprint.
for o in scene.objects:
    if o.name.startswith('Nested takeaway cup'):
        # Cup walls have baked world-space vertices; rims are centred primitives.
        if 'rolled_lip' in o.name:o.location.x-=.22
        else:o.location.x-=.22
    if o.name.startswith('Ready cup') or o.name.startswith('Sealed film lid'):
        # The leftmost finished cup must not obstruct the machine drip tray.
        centre=o.matrix_world@Vector(o.bound_box[0]) if o.type=='MESH' else Vector((0,0,0))
        if .9<centre.x<1.6:o.location.x-=.25;o.location.y-=.12

# Original countertop soft-serve machine, with no brand or assumed recipe changes.
active=equipment
mx,my,mz=1.77,.72,.945
root=empty('ICE_CREAM_MACHINE_ROOT',(mx,my,mz));before=set(scene.objects)
def mb(name,loc,size,m,bevel=.008):return box(name,(mx+loc[0],my+loc[1],mz+loc[2]),size,m,bevel)
def mc(name,loc,r,h,m,axis='Z',r2=None):return cyl(name,(mx+loc[0],my+loc[1],mz+loc[2]),r,h,m,axis,r2)
mb('Ice cream base',(0,0,.035),(.66,.62,.055),dark,.015)
for x in [-.265,.265]:
    for y in [-.23,.23]:mc('Machine adjustable foot',(x,y,.012),.027,.025,rubber)
mb('Ice cream rear service body',(0,.125,.42),(.64,.36,.77),steel,.025)
for x in [-.282,.282]:mb('Ice cream side pillar',(x,-.13,.23),(.075,.25,.35),steel,.015)
mb('Ice cream upper housing',(0,-.075,.63),(.66,.47,.40),steel,.028)
mb('Ice cream dark fascia',(0,-.315,.62),(.57,.018,.29),dark,.018)
mb('Ice cream blank display',(0,-.327,.72),(.19,.008,.055),rubber,.006)
for x in [-.18,.18]:mc('Ice cream indicator',(x,-.328,.72),.010,.008,bpy.data.materials['Cool blue indicator'],'Y')
# Twin hopper lids and separate handles for later fill/replace animation.
for x in [-.16,.16]:
    lid=empty('ICE_CREAM_HOPPER_LID',(mx+x,my+.07,mz+.836))
    for ob in [mb('Hopper lid',(x,.07,.836),(.282,.39,.018),steel,.018),
               mb('Hopper lid grip',(x,.07,.865),(.10,.025,.04),dark)]:parent(ob,lid)
# Three independently pivoted dispensing handles; centre is reserved for a mixed output.
for j,x in enumerate([-.17,0,.17]):
    mc('Dispensing valve body',(x,-.333,.52),.041,.075,steel,'Y')
    mc('Downward dispensing nozzle',(x,-.365,.455),.020,.055,steel,r2=.026)
    mc('Nozzle dark opening',(x,-.365,.426),.016,.002,rubber)
    lever=empty('ICE_CREAM_LEVER_%02d_X'%j,(mx+x,my-.38,mz+.545))
    for ob in [mb('Dispensing lever stem',(x,-.39,.60),(.018,.023,.12),steel),
               mc('Dispensing handle',(x,-.395,.682),.022,.065,dark)]:parent(ob,lever)
    lever['future_action']='Rotate about local X; no game behaviour assigned'
mb('Ice cream drip tray',(0,-.30,.074),(.56,.27,.035),dark,.012)
for j in range(14):mb('Ice cream drip grate',(-.25+j*.038,-.30,.095),(.014,.24,.008),steel,.003)
for j in range(10):mb('Ice cream side vent',(.332,.12,.31+j*.027),(.004,.21,.010),rubber,.003)
for x in [-.26,.26]:
    for z in [.40,.77]:mc('Machine fascia fastener',(x,-.328,z),.005,.005,steel,'Y')
for o in set(scene.objects)-before:
    if o.parent is None:parent(o,root)
root['dimensions_estimated_m']=[.66,.62,.90]
root['scope']='Original soft-serve prop; levers, hopper lids and outlets separated for future parody. No mechanics or recipe changes.'
# A small original cone below one nozzle makes its function legible without writing.
active=props
cone=mat('Wafer cone',(.55,.28,.08),.65)
mc('Serving cone',(-.17,-.365,.20),.007,.20,cone,r2=.043)
# Soft-serve silhouette: a continuous decreasing-radius helix.
cu=bpy.data.curves.new('Soft serve swirl','CURVE');cu.dimensions='3D';cu.bevel_depth=.012;cu.bevel_resolution=4
sp=cu.splines.new('POLY');sp.points.add(143)
for i,p in enumerate(sp.points):
    t=i/143;r=.030*(1-t)+.001;angle=t*math.pi*8
    p.co=(mx-.17+r*math.cos(angle),my-.365+r*math.sin(angle),mz+.30+t*.075,1)
ob=bpy.data.objects.new('Soft serve swirl',cu);active.objects.link(ob);cu.materials.append(cream)
# Render a material/shape study only; do not leave obsolete path arrows in the plan.
scene.cycles.samples=64;scene.cycles.transmission_bounces=10;scene.cycles.max_bounces=12
try:
    prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='CUDA';prefs.get_devices()
    for d in prefs.devices:d.use=d.type=='CUDA'
    scene.cycles.device='GPU' if any(d.use for d in prefs.devices) else 'CPU'
except Exception:scene.cycles.device='CPU'
cams={k:bpy.data.objects[v] for k,v in {'overall':'CAM_01_overall','employee':'CAM_02_employee','plan':'CAM_04_plan'}.items()}
cams['details']=camera('CAM_05_worktop_glass',(-3.1,-2.8,2.6),(-.85,.62,.77),52)
cams['icecream']=camera('CAM_06_icecream',(3.0,-1.5,2.05),(1.77,.65,1.38),62)
scene.camera=cams['overall'];scene['version']=VERSION
scene['scope']='User-directed revision: no lettering, elevated urns, recessed steel worktop, glass doors, original soft-serve machine'
assert not any(o.type=='FONT' for o in scene.objects)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'scenes'/f'{VERSION}.blend'))
for name,cam in cams.items():
    scene.camera=cam;scene.render.filepath=str(ROOT/'renders'/f'{VERSION}_{name}.png')
    bpy.ops.render.render(write_still=True)
scene.camera=cams['overall']
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'scenes'/f'{VERSION}.blend'))
inventory={c.name:[o.name for o in c.objects] for c in scene.collection.children}
(ROOT/'scenes'/f'{VERSION}_objects.json').write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf-8')
bpy.ops.object.select_all(action='DESELECT')
for c in [bpy.data.collections['01_Architecture'],furniture,equipment,props]:
    for o in c.objects:
        if o.type in {'MESH','CURVE'}:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(ROOT/'exports'/f'{VERSION}.glb'),use_selection=True,export_format='GLB',export_animations=False)
print('DELIVERY_COMPLETE',VERSION)
