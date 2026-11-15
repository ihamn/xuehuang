"""Import the authorized download into a new, isolated Blender scene."""
import bpy, json, zipfile, hashlib
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
archive=Path(r'D:\netease\Downloads\city-shanghai-sandboxie.zip')
target=root/'assets-local/shanghai/source-original'
target.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    with z.open('source/ShanghaiModel.fbx') as src:
        (target/'ShanghaiModel.fbx').write_bytes(src.read())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=str(target/'ShanghaiModel.fbx'))
scene=bpy.context.scene
meshes=[o for o in scene.objects if o.type=='MESH']
pts=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
lo=[min(v[i] for v in pts) for i in range(3)]
hi=[max(v[i] for v in pts) for i in range(3)]
report={'archive_sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'bounds':[lo,hi],
 'objects':len(scene.objects),'meshes':len(meshes),'materials':len(bpy.data.materials),
 'images':[{'name':i.name,'path':i.filepath} for i in bpy.data.images],
 'inventory':[{'name':o.name,'vertices':len(o.data.vertices),'polygons':len(o.data.polygons),'location':list(o.location),'dimensions':list(o.dimensions)} for o in meshes],
 'source':'https://sketchfab.com/3d-models/city-shanghai-sandboxie-3eab4438b9b34ceeaa35367429732970',
 'author':'Michael Zhang (@beyond.zht)','license':'CC BY 4.0','status':'Original import; scale and geographic alignment not yet verified'}
(root/'scenes/shanghai_import_audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8')
scene['source']=report['source'];scene['author']=report['author'];scene['license']='https://creativecommons.org/licenses/by/4.0/'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets-local/shanghai/shanghai_original.blend'))
print('SHANGHAI_AUDIT',json.dumps({k:report[k] for k in ['bounds','objects','meshes','materials','images']}))
