"""瘦身：从 walk 场景里删掉上海城市/街区，只留门店，另存一份给远端。

原始 .blend **不动**（用户要求城市留在这台电脑上），只新增一份 *_shoponly.blend。

保留的集合（都是店内）：
    01_Architecture / 02_Counters_Storage / 03_Equipment / 04_Service_Props
    WALK_DeepShop_v005 / WALK_OriginalDrinkline_v009 / WALK_ShopDetail / WALK_StreetShell
其余（WALK_CHUNK_*、CITY_*、LANDMARK_*、WALK_RealismDetail、WALK_RiverDetail 等）整组删除，
再把没人用的 mesh/material/image 递归清掉，最后压缩保存。
"""
import bpy, os, sys, time

KEEP = {
    '01_Architecture', '02_Counters_Storage', '03_Equipment', '04_Service_Props',
    'WALK_DeepShop_v005', 'WALK_OriginalDrinkline_v009', 'WALK_ShopDetail', 'WALK_StreetShell',
}

src = sys.argv[sys.argv.index('--') + 1]
dst = sys.argv[sys.argv.index('--') + 2]
t0 = time.time()

bpy.ops.wm.open_mainfile(filepath=src)
print('OPENED', os.path.basename(src), 'objects', len(bpy.data.objects), flush=True)

kept_objs = set()
for cname in KEEP:
    c = bpy.data.collections.get(cname)
    if not c:
        print('MISSING', cname, flush=True)
        continue
    for ob in c.all_objects:
        kept_objs.add(ob.name)
print('KEEP_OBJECTS', len(kept_objs), flush=True)

removed = 0
for ob in list(bpy.data.objects):
    if ob.name in kept_objs:
        continue
    bpy.data.objects.remove(ob, do_unlink=True)
    removed += 1
print('REMOVED_OBJECTS', removed, flush=True)

# 删空集合
for c in list(bpy.data.collections):
    if len(c.all_objects) == 0 and len(c.children) == 0:
        bpy.data.collections.remove(c)

# 递归清掉孤立数据（mesh / material / image / node group）
for _ in range(4):
    bpy.ops.outliner.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)

print('AFTER objects', len(bpy.data.objects), 'meshes', len(bpy.data.meshes),
      'materials', len(bpy.data.materials), 'images', len(bpy.data.images), flush=True)

os.makedirs(os.path.dirname(dst), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=dst, compress=True)
size = os.path.getsize(dst)
print('SAVED', dst, round(size / 1024 / 1024, 2), 'MB', round(time.time() - t0, 1), 's', flush=True)
