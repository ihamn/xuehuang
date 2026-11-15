"""Derived runtime assets from v004; never save changes over the art scene."""
import bpy, json
from pathlib import Path
from mathutils import Vector
root = Path(__file__).resolve().parents[1]
out = root.parent / 'playtest' / 'assets'
out.mkdir(exist_ok=True, parents=True)
source='shanghai_walk_v011.blend' if (root/'scenes/shanghai_walk_v011.blend').exists() else 'shanghai_walk_v010.blend' if (root/'scenes/shanghai_walk_v010.blend').exists() else 'shanghai_walk_v009.blend' if (root/'scenes/shanghai_walk_v009.blend').exists() else 'shanghai_walk_v008.blend' if (root/'scenes/shanghai_walk_v008.blend').exists() else 'shanghai_walk_v006.blend' if (root/'scenes/shanghai_walk_v006.blend').exists() else 'shanghai_walk_v005.blend' if (root/'scenes/shanghai_walk_v005.blend').exists() else 'shanghai_walk_v004.blend'
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes'/source))
scene = bpy.context.scene
# glTF cannot serialize arbitrary Blender procedural graphs. Use the authored
# constant base color as a restrained fallback, instead of exporter-white blocks.
fallbacks=[]
for material in bpy.data.materials:
    if not material.use_nodes: continue
    p=material.node_tree.nodes.get('Principled BSDF')
    if p and p.inputs['Base Color'].is_linked:
        for link in list(p.inputs['Base Color'].links):material.node_tree.links.remove(link)
        fallbacks.append(material.name)
dynamic_roots=[ob for ob in scene.objects if ob.name.startswith(('Sealer_CUP_DRAWER_Y','Sealer_HEAT_HEAD_Z','Sealer_SUPPLY_REEL_X','Sealer_WASTE_REEL_X','ICE_CREAM_LEVER_'))]
dynamic_roots += [ob for ob in scene.objects if ob.name.startswith(('Shop front','Shop warm canopy','Canopy light','Tea tap lever'))]
dynamic=set(dynamic_roots)
for ob in dynamic_roots:dynamic.update(ob.children_recursive)
decor=('Cup at sealer','Serving cone','Soft serve swirl','Syrup bottle','Bottle cap','Pump bottle','Pump spout','Pump stem','Shaker body','Shaker shoulder','Shaker cap','Finished cup','Sealed film lid','Ready cup','Mixing cup')
work, outside, excluded = [], [], []
for ob in scene.objects:
    if ob.type not in {'MESH','CURVE'} or ob.hide_render:
        continue
    if ob in dynamic or ob.name.startswith(decor):
        excluded.append(ob.name)
        continue
    if any(slot.material and any(n.type == 'OUTPUT_MATERIAL' and n.inputs['Volume'].is_linked for n in slot.material.node_tree.nodes)
           for slot in ob.material_slots if slot.material and slot.material.use_nodes):
        excluded.append(ob.name)
        continue
    pts = [ob.matrix_world @ Vector(p) for p in ob.bound_box]
    lo = [min(v[i] for v in pts) for i in range(3)]
    hi = [max(v[i] for v in pts) for i in range(3)]
    center = [(a+b)/2 for a,b in zip(lo,hi)]
    shop = any(c.name in {'WALK_ShopDetail','01_Architecture','02_Counters_Storage','03_Equipment','04_Service_Props'} for c in ob.users_collection)
    near = abs(center[0]) <= 54 and abs(center[1]) <= 65 and hi[2] < 45
    # The single extended paving remains base; keeps a continuous traversable surface.
    base = shop or near or ob.name.startswith('Replacement street paving')
    (work if base else outside).append(ob)

report = {'source': source, 'game_import_verified': False, 'excluded': excluded, 'constant_color_fallbacks':fallbacks}
moving=[ob for ob in dynamic if not ob.name.startswith('Cup at sealer')]
bpy.ops.object.select_all(action='DESELECT')
for ob in moving:ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'equipment.glb'),export_format='GLB',use_selection=True,
    export_cameras=False,export_lights=False,export_animations=False,export_apply=True,export_yup=True)
report['equipment']={'source_objects':len(moving),'pivots':[o.name for o in dynamic_roots],'bytes':(out/'equipment.glb').stat().st_size}
depsgraph = bpy.context.evaluated_depsgraph_get()
for key, objects in [('work',work),('outside',outside)]:
    # Static derivative: consolidate by material for fewer browser draw calls.
    # Source .blend objects and pivots are untouched and remain editable.
    vertices, faces, face_materials, smooth = [], [], [], []
    materials, lookup = [], {}
    for ob in objects:
        evaluated = ob.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        offset = len(vertices)
        vertices.extend(tuple(ob.matrix_world @ v.co) for v in mesh.vertices)
        remap = {}
        for i, mat in enumerate(mesh.materials):
            if mat not in lookup:
                lookup[mat] = len(materials); materials.append(mat)
            remap[i] = lookup[mat]
        for poly in mesh.polygons:
            faces.append(tuple(offset+i for i in poly.vertices))
            face_materials.append(remap.get(poly.material_index,0))
            smooth.append(poly.use_smooth)
        evaluated.to_mesh_clear()
    merged_mesh = bpy.data.meshes.new(key+'_runtime')
    merged_mesh.from_pydata(vertices,[],faces)
    for mat in materials: merged_mesh.materials.append(mat)
    for poly, material, shading in zip(merged_mesh.polygons,face_materials,smooth):
        poly.material_index=material;poly.use_smooth=shading
    merged = bpy.data.objects.new(key+'_runtime',merged_mesh)
    scene.collection.objects.link(merged)
    bpy.ops.object.select_all(action='DESELECT')
    merged.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(out/(key+'.glb')),export_format='GLB',use_selection=True,
        export_cameras=False,export_lights=False,export_animations=False,export_apply=True,
        export_extras=False,export_yup=True)
    report[key] = {'source_objects':len(objects),'runtime_objects':1,'materials':len(materials),'vertices':len(vertices),'faces':len(faces),'bytes':(out/(key+'.glb')).stat().st_size}
    bpy.data.objects.remove(merged,do_unlink=True)
    bpy.data.meshes.remove(merged_mesh)
(out/'manifest.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print('AFTERWORK_EXPORT_OK',json.dumps(report))
