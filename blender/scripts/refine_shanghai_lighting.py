import bpy
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
s=bpy.context.scene
m=bpy.data.materials['Walk city limestone with window bands'];n=m.node_tree.nodes;l=m.node_tree.links
n.clear();out=n.new('ShaderNodeOutputMaterial');p=n.new('ShaderNodeBsdfPrincipled');l.new(p.outputs[0],out.inputs['Surface'])
p.inputs['Base Color'].default_value=(.055,.075,.105,1);p.inputs['Metallic'].default_value=.3;p.inputs['Roughness'].default_value=.4
p.inputs['Emission Color'].default_value=(1,.64,.30,1)
g=n.new('ShaderNodeNewGeometry');xyz=n.new('ShaderNodeSeparateXYZ');l.new(g.outputs['Position'],xyz.inputs[0])
norm=n.new('ShaderNodeSeparateXYZ');l.new(g.outputs['Normal'],norm.inputs[0])
def mathnode(op,a,b=None):
 q=n.new('ShaderNodeMath');q.operation=op
 if hasattr(a,'node'):l.new(a,q.inputs[0])
 else:q.inputs[0].default_value=a
 if b is not None:
  if hasattr(b,'node'):l.new(b,q.inputs[1])
  else:q.inputs[1].default_value=b
 return q.outputs[0]
face=mathnode('GREATER_THAN',mathnode('ABSOLUTE',norm.outputs['X']),.5)
axis=mathnode('ADD',mathnode('MULTIPLY',face,xyz.outputs['Y']),mathnode('MULTIPLY',mathnode('SUBTRACT',1,face),xyz.outputs['X']))
rows=mathnode('LESS_THAN',mathnode('FRACT',mathnode('MULTIPLY',xyz.outputs['Z'],.28)),.48)
cols=mathnode('LESS_THAN',mathnode('FRACT',mathnode('MULTIPLY',axis,.29)),.40)
noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=.14;noise.inputs['Detail'].default_value=0;l.new(g.outputs['Position'],noise.inputs['Vector'])
lit=mathnode('GREATER_THAN',noise.outputs['Fac'],.53)
strength=mathnode('MULTIPLY',mathnode('MULTIPLY',rows,cols),mathnode('MULTIPLY',lit,1.8));l.new(strength,p.inputs['Emission Strength'])
# An original stylized light treatment, not a reproduction of a scheduled light show.
def material(name,color,emit):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF']
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=.45;p.inputs['Roughness'].default_value=.35
 p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=emit;return m
pearl=bpy.data.objects['04-dongfangmingzhu'];pearl.data.materials.clear()
pearl.data.materials.append(material('Pearl silver blue',(.10,.20,.32),.25))
pearl.data.materials.append(material('Pearl rose illumination',(.65,.055,.24),.8))
for poly in pearl.data.polygons:
 z=(pearl.matrix_world@poly.center).z
 poly.material_index=1 if 80<z<150 or 255<z<335 else 0
water=bpy.data.materials['Walk Huangpu night water'];wn=water.node_tree.nodes;wl=water.node_tree.links
noise=next(x for x in wn if x.type=='TEX_NOISE');geo=wn.new('ShaderNodeNewGeometry');wl.new(geo.outputs['Position'],noise.inputs['Vector']);noise.inputs['Scale'].default_value=.5
water.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.27
s.camera=bpy.data.objects['CAM_walk_shop'];s.cycles.samples=32
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v001.blend'))
for name in ['shop','street','river']:
 s.camera=bpy.data.objects['CAM_walk_'+name];s.render.filepath=str(root/'renders'/('shanghai_walk_v001_'+name+'.png'));bpy.ops.render.render(write_still=True)
print('LIGHTING_REFINED')
