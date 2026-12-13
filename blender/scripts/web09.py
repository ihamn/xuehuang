import bpy as b
from pathlib import Path
s=b.context.scene
for m in b.data.materials:
 if not m.use_nodes:continue
 g=m.node_tree;bs=g.nodes.get('Principled BSDF')
 if not bs:continue
 for name in ['Base Color','Emission Color','Normal']:
  v=bs.inputs[name]
  for l in list(v.links):
   if l.from_node.type!='TEX_IMAGE':g.links.remove(l)
 if m.name in ('Satin','Brushed','Spun nickel','Champagne','Gunmetal'):bs.inputs['Metallic'].default_value=.48
 if m.name=='Cold vapour':
  for o in s.objects:
   if o.active_material==m:o.hide_render=True
for o in list(s.objects):
 if o.hide_render:b.data.objects.remove(o,do_unlink=True)
b.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[2]/'playtest/assets/shop09.glb'),export_apply=True,export_cameras=False,export_lights=False,export_yup=True)
