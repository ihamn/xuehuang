"""Blender-only incremental library loader; not a game integration."""
import bpy, json, math
from pathlib import Path
class ShanghaiZoneLoader:
 def __init__(self,root,manifest='shanghai_zones.json'):
  self.root=Path(root)
  self.zones={z['id']:z for z in json.loads((self.root/'scenes'/manifest).read_text(encoding='utf8'))['zones']}
  self.loaded={};self.pending=[];self.desired=set()
 def request(self,mode,position,radius=300):
  if mode not in {'work','exit','outdoors'}:raise ValueError(mode)
  x,y=position;desired=set()
  for key,z in self.zones.items():
   lo,hi=z['bounds'];distance=math.hypot(max(lo[0]-x,0,x-hi[0]),max(lo[1]-y,0,y-hi[1]))
   if z['kind']!='city_detail' or mode in {'exit','outdoors'} or distance<=radius:desired.add(key)
  self.desired=desired;self.pending=sorted(desired-self.loaded.keys());self._finish()
 def tick(self,budget=2):
  for _ in range(min(budget,len(self.pending))):
   key=self.pending.pop(0)
   with bpy.data.libraries.load(str(self.root/self.zones[key]['file']),link=False) as (src,dst):dst.collections=[key]
   col=dst.collections[0];bpy.context.scene.collection.children.link(col);self.loaded[key]=col
  self._finish();return not self.pending
 def _finish(self):
  if self.pending:return
  for key in list(self.loaded):
   if key in self.desired:continue
   col=self.loaded.pop(key)
   for ob in list(col.all_objects):
    mesh=ob.data if ob.type=='MESH' else None
    bpy.data.objects.remove(ob,do_unlink=True)
    if mesh and mesh.users==0:bpy.data.meshes.remove(mesh)
   bpy.data.collections.remove(col)
 @property
 def ready(self):return not self.pending
