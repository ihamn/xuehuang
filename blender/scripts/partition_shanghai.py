"""Spatial asset preparation, not a Miliastra runtime integration.
Connected components stay intact at tile boundaries; material indices and UVs preserved.
"""
import bpy, json, math
from collections import defaultdict
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.open_mainfile(filepath=str(root/'scenes/shanghai_inspection_v001.blend'))
s=bpy.context.scene
out=root/'assets-local/shanghai/zones';out.mkdir(parents=True,exist_ok=True)
registry=[];seen=set();source_faces=0;output_faces=0
def register(col,kind):
    pts=[ob.matrix_world@Vector(v) for ob in col.objects if ob.type=='MESH' for v in ob.bound_box]
    record={'id':col.name,'kind':kind,'file':str((out/(col.name+'.blend')).relative_to(root)),
      'objects':len(col.objects),'polygons':sum(len(ob.data.polygons) for ob in col.objects if ob.type=='MESH'),
      'bounds':[[min(v[i] for v in pts) for i in range(3)],[max(v[i] for v in pts) for i in range(3)]]}
    registry.append(record);bpy.data.libraries.write(str(out/(col.name+'.blend')),{col})
def collection(name):
    c=bpy.data.collections.new(name);s.collection.children.link(c);return c
def move(ob,c):
    for old in list(ob.users_collection):old.objects.unlink(ob)
    c.objects.link(ob)
for ob in list(s.objects):
    if ob.type!='MESH':continue
    if ob.name=='Text':
        # Preserve the source text in the original file only, no labels in playable scenery.
        bpy.data.objects.remove(ob,do_unlink=True);continue
    if not ob.name.startswith('Shanghai-0') or ob.name.endswith(('River','Floor')):
        c=collection('LANDMARK_'+ob.name if ob.name[:2] in ['01','02','03','04'] else 'BASE_'+ob.name)
        move(ob,c);register(c,'landmark' if c.name.startswith('LANDMARK') else 'base');continue
    mesh=ob.data;parent=list(range(len(mesh.vertices)))
    def find(x):
        while parent[x]!=x:parent[x]=parent[parent[x]];x=parent[x]
        return x
    for e in mesh.edges:
        a,b=map(find,e.vertices)
        if a!=b:parent[b]=a
    sums={};counts=defaultdict(int)
    for v in mesh.vertices:
        key=find(v.index);p=ob.matrix_world@v.co
        if key not in sums:sums[key]=Vector()
        sums[key]+=p;counts[key]+=1
    tile={k:(math.floor((p.x/counts[k])/250),math.floor((p.y/counts[k])/250)) for k,p in sums.items()}
    groups=defaultdict(list)
    for p in mesh.polygons:groups[tile[find(p.vertices[0])]].append(p)
    source_faces+=len(mesh.polygons)
    for (x,y),faces in groups.items():
        name=f'CITY_{ob.name}_{x}_{y}';c=collection(name)
        ids=sorted({i for p in faces for i in p.vertices});mapping={v:i for i,v in enumerate(ids)}
        new=bpy.data.meshes.new(name);new.from_pydata([tuple(ob.matrix_world@mesh.vertices[i].co) for i in ids],[],[[mapping[i] for i in p.vertices] for p in faces]);new.update()
        for m in mesh.materials:new.materials.append(m)
        for old,p in zip(faces,new.polygons):p.material_index=old.material_index;p.use_smooth=old.use_smooth
        for uv in mesh.uv_layers:
            dest=new.uv_layers.new(name=uv.name)
            for old,p in zip(faces,new.polygons):
                for oldli,newli in zip(old.loop_indices,p.loop_indices):dest.data[newli].uv=uv.data[oldli].uv
        no=bpy.data.objects.new(name,new);c.objects.link(no);output_faces+=len(new.polygons)
        register(c,'city_detail')
    bpy.data.objects.remove(ob,do_unlink=True)
assert source_faces==output_faces
s['version']='shanghai_partition_v001';s['scope']='250m component-preserving tiles; original coordinates; no verified geographic registration or game import'
manifest={'tile_size_model_units':250,'coordinates':'Original FBX coordinates; metre scale and north not calibrated',
 'license':'CC BY 4.0','author':'Michael Zhang (@beyond.zht)',
 'source':'https://sketchfab.com/3d-models/city-shanghai-sandboxie-3eab4438b9b34ceeaa35367429732970',
 'changes':'Removed Text mesh; grouped connected components by centroid in 250-unit cells; preserved materials and UV layers',
 'source_city_polygons':source_faces,'partition_city_polygons':output_faces,'zones':registry}
(root/'scenes/shanghai_zones.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False),encoding='utf8')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'scenes/shanghai_partition_v001.blend'))
s.render.filepath=str(root/'renders/shanghai_partition_overview.png');bpy.ops.render.render(write_still=True)
print('PARTITION_OK',len(registry),source_faces,output_faces)
