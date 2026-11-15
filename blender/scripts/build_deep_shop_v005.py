"""Deep shop layout candidate, preserving v004 and the exterior street alignment."""
import bpy, math, json
from pathlib import Path
from mathutils import Matrix, Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v004.blend'))
s=bpy.context.scene
# Original counter becomes the right-hand production line. Preserve equipment sizes.
counter_cols={'01_Architecture','02_Counters_Storage','03_Equipment','04_Service_Props'}
objects={o for c in bpy.data.collections if c.name in counter_cols for o in c.all_objects}
remove=('Floor slab','Floor porcelain tile','Back plaster wall','Left return wall')
for o in list(objects):
    if o.name.startswith(remove):objects.remove(o);bpy.data.objects.remove(o,do_unlink=True)
transform=Matrix.Translation((1.4,2,0))@Matrix.Rotation(-math.pi/2,4,'Z')
for o in objects:
    if o.parent not in objects:o.matrix_world=transform@o.matrix_world
for name in ['Shop ceiling','Shop right wall','Shop left wall']:
    o=bpy.data.objects.get(name)
    if o:bpy.data.objects.remove(o,do_unlink=True)
col=bpy.data.collections.new('WALK_DeepShop_v005');s.collection.children.link(col)
def mat(name,color,rough=.65,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
plaster=mat('v005 warm plaster',(.52,.48,.40),.85)
floor=mat('v005 light stone',(.34,.33,.29),.72)
oak=mat('v005 warm oak',(.20,.105,.047),.65)
steel=bpy.data.materials['Brushed stainless steel'];dark=bpy.data.materials['Graphite powder coat']
def box(name,loc,size,material,bevel=0):
    verts=[(x*size[0]/2,y*size[1]/2,z*size[2]/2) for x,y,z in [(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]]
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)]);me.materials.append(material)
    o=bpy.data.objects.new(name,me);col.objects.link(o);o.location=loc
    if bevel:b=o.modifiers.new('Soft edges','BEVEL');b.width=bevel;b.segments=2
    return o
# Estimated 5.8 m x 9.8 m shell; full-height interior is readable from the entrance.
box('Deep shop floor', (0,1.95,.065),(5.8,9.8,.19),floor)
box('Deep shop ceiling',(0,1.95,3.25),(5.9,9.9,.12),plaster)
for x in [-2.93,2.93]:box('Deep shop side wall',(x,1.95,1.7),(.14,9.9,3.4),plaster)
box('Deep shop rear wall',(0,6.90,1.7),(5.9,.14,3.4),plaster)
for y in [i*.6-2.9 for i in range(17)]:box('Floor depth joint',(0,y,.162),(5.8,.008,.002),dark)
for x in [-2.4,-1.8,-1.2,-.6,0,.6,1.2,1.8,2.4]:box('Floor long joint',(x,1.95,.162),(.008,9.8,.002),dark)
# Left bank: replenishment / storage, kept clear of the central work aisle.
for y in [1.4,2.35,3.3,4.25,5.2]:
    box('Left storage cabinet',(-2.43,y,.57),(.72,.91,.80),steel,.012)
    box('Left prep worktop',(-2.40,y,1.00),(.83,.94,.055),steel,.008)
    box('Left cabinet face',(-2.055,y,.57),(.028,.85,.71),oak,.008)
    box('Left cabinet pull',(-2.02,y,.82),(.025,.25,.018),dark,.004)
for z in [1.75,2.25]:
    box('Supply shelf',(-2.48,3.25,z),(.58,4.8,.035),oak,.006)
    for y in [1.2,3.2,5.2]:box('Supply shelf support',(-2.68,y,z-.12),(.06,.035,.27),dark)
for y in [1.3,2.0,3.2,4.0,5.1]:
    for dx in [-.15,.10]:box('Unbranded supply carton',(-2.4+dx,y,1.91),(.20,.30,.28),plaster,.01)
box('Rear prep table',(1.1,6.35,1.00),(2.3,.75,.055),steel,.008)
for x in [.1,2.1]:box('Rear table leg',(x,6.35,.57),(.045,.65,.85),steel)
box('Rear service door',(-.65,6.80,1.34),(1.0,.065,2.36),oak,.008)
box('Rear door inset',(-.65,6.75,1.65),(.68,.02,.72),dark,.006)
box('Rear door pull',(-.27,6.70,1.25),(.025,.04,.22),steel,.003)
# Quiet front window perch, separate from the production aisle.
box('Window ledge',(-1.75,-2.55,1.03),(1.75,.45,.055),oak,.012)
for x in [-2.15,-1.35]:
    box('Window stool seat',(x,-1.95,.68),(.38,.38,.055),oak,.015)
    for dx in [-.13,.13]:box('Window stool support',(x+dx,-1.95,.42),(.035,.30,.48),dark)
def area(name,loc,target,power,size):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=(1,.84,.65);d.shape='RECTANGLE';d.size=size;d.size_y=.45
    o=bpy.data.objects.new(name,d);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for y in [-1.0,1.7,4.4]:
    area('Deep shop ceiling light',(0,y,3.12),(0,y,.7),190,2.8)
    box('Ceiling lighting housing',(0,y,3.16),(2.4,.22,.045),steel,.01)
    lightmat=mat('v005 light diffuser '+str(y),(.8,.73,.58),.5);p=lightmat.node_tree.nodes['Principled BSDF'];p.inputs['Emission Color'].default_value=(1,.8,.55,1);p.inputs['Emission Strength'].default_value=2
    box('Ceiling light diffuser',(0,y,3.13),(2.3,.17,.012),lightmat)
camera=bpy.data.cameras.new('CAM_deep_shop');ob=bpy.data.objects.new('CAM_deep_shop',camera);s.collection.objects.link(ob);ob.location=(-.8,-2.15,1.85);ob.rotation_euler=(Vector((1.0,3.7,1.4))-ob.location).to_track_quat('-Z','Y').to_euler();camera.lens=22;s.camera=ob
s['version']='shanghai_walk_v005_deep_shop';s['layout_note']='Estimated 5.8x9.8m shell; longitudinal right production bank, left replenishment, front handoff.'
s.render.resolution_x=1200;s.render.resolution_y=900;s.render.resolution_percentage=100;s.cycles.samples=24;s.cycles.use_denoising=True
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v005.blend'))
layout={'version':5,'translation':[1.4,0,-2],'rotation_y':-math.pi/2,'shop_width':5.8,'shop_depth':9.8,'camera':[ -.8,1.85,2.15],'target':[1,1.4,-3.7]}
(root.parent/'playtest/assets/layout.json').write_text(json.dumps(layout,indent=2),encoding='utf8')
s.render.filepath=str(root/'renders/shanghai_walk_v005_shop.png');bpy.ops.render.render(write_still=True)
print('DEEP_SHOP_V005_OK')
