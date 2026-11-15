"""Correct source-model sphere levels using published level ranges; preserve full height.
The smooth transitions between surveyed height ranges remain visual estimates.
"""
import bpy,json,math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_walk_v003.blend'))
s=bpy.context.scene;a=json.loads((root/'scenes/shanghai_alignment_v003.json').read_text())
axisraw=Vector((*a['axes']['04-dongfangmingzhu']['xy'],0));r=a['rotation_row'];k=a['scale_xy'];t=a['translation_xy']
e=k*(axisraw.x*r[0][0]+axisraw.y*r[1][0])+t[0]+210
n=k*(axisraw.x*r[0][1]+axisraw.y*r[1][1])+t[1]+100
theta=math.radians(14);axis=Vector((math.cos(theta)*e+math.sin(theta)*n,-math.sin(theta)*e+math.cos(theta)*n,0))
lo,hi=a['axes']['04-dongfangmingzhu']['zrange'];h=hi-lo
raw=[lo,80,160,270,340,350,370,hi]
old=[(z-lo)*468/h for z in raw];target=[0,68,118,250,295,335,349,468]
def warp(p):
 z=p.z
 for i in range(len(old)-1):
  if old[i]<=z<=old[i+1]:
   z=target[i]+(z-old[i])/(old[i+1]-old[i])*(target[i+1]-target[i]);break
 # Width correction of major spheres; blending shoulders are trial parameters.
 rawz=p.z*h/468+lo
 factor=1
 if 68<rawz<175:
  weight=min(1,(rawz-68)/12,(175-rawz)/15);factor=1-.24*max(0,weight)
 elif 260<rawz<345:
  weight=min(1,(rawz-260)/10,(345-rawz)/5);factor=1-.10*max(0,weight)
 return Vector((axis.x+(p.x-axis.x)*factor,axis.y+(p.y-axis.y)*factor,z))
ob=bpy.data.objects['04-dongfangmingzhu'];inv=ob.matrix_world.inverted()
for v in ob.data.vertices:v.co=inv@warp(ob.matrix_world@v.co)
for poly in ob.data.polygons:
 z=(ob.matrix_world@poly.center).z
 poly.material_index=1 if 68<z<118 or 250<z<295 else 0
ob.data.update()
cu=bpy.data.objects['Pearl glazed-sphere lattice']
for sp in cu.data.splines:
 for p in sp.points:
  v=warp(Vector(p.co[:3]));p.co=(*v,1)
s['pearl_reference_correction']='Lower sphere 68-118m; upper sphere 250-295m; capsule 335-349m; between-range warp and sphere-width blend are estimates'
report=json.loads((root/'scenes/shanghai_v003_reference_changes.json').read_text())
report['pearl_level_correction']={'lower_sphere_m':[68,118],'upper_sphere_m':[250,295],'capsule_m':[335,349],
 'source':'https://www.china.com.cn/newphoto/2013-10/29/content_30430734.htm',
 'method':'Piecewise vertical correction of source geometry, plus estimated sphere-width blend; not an exact engineering reconstruction'}
(root/'scenes/shanghai_v003_reference_changes.json').write_text(json.dumps(report,indent=2),encoding='utf8')
s.camera=bpy.data.objects['CAM_walk_river']
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_walk_v003.blend'))
s.render.filepath=str(root/'renders/shanghai_walk_v003_river.png');bpy.ops.render.render(write_still=True)
print('PEARL_REFERENCE_CORRECTED')
