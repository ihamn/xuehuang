"""Native primitive equipment study; preserve the accepted v001 calibration.

Uses the existing inspected XingGou exporter, not the external GPT2GIA Skill.
All dimensions are design estimates, not measured appliance specifications.
"""
import copy
import hashlib
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
ENGINE = ROOT / 'blender/assets-local/xinggou-research/full'
REVISION = 'ca85231e6399fb6cccb2934e933d84eb90885f54'
if subprocess.check_output(['git', '-C', str(ENGINE), 'rev-parse', 'HEAD'], text=True).strip() != REVISION:
    raise RuntimeError('Inspect changed exporter sources before rebuilding')
sys.path.insert(0, str(ENGINE))
from core.catalog import Catalog
from core.scene import validate, flatten
from core.gia import export_scene, check

OUT = ROOT / 'dist/miliastra-v002'
PREVIEW = ROOT / 'playtest/assets/native-v002'
OUT.mkdir(parents=True, exist_ok=True)
PREVIEW.mkdir(parents=True, exist_ok=True)
base = json.loads((ROOT / 'dist/miliastra-v001/shop-calibration.starscene.json').read_text(encoding='utf8'))
scene = copy.deepcopy(base)
scene['name'] = '雪皇门店·设备细化v002'
# Remove only explicitly replaced components and the calibration interaction cubes.
scene['nodes'] = [n for n in scene['nodes'] if not (
    n['name'].endswith('桶占位') or n['name'] in ['封口机占位', '延长筒架']
    or n['name'].startswith('接取点·') or n['name'] == '1米校验块')]
scene['notes'] = [
    'Equipment geometry study, not a finished playable native level.',
    'All dimensions estimated; primitive geometry and colors only, no PBR mesh import.',
    'Static geometry export; motion-parts.json is a handoff, not executable animation.',
    'Existing room and appliance locations retained; other equipment placeholders remain.'
]
motion = {}
anchors = {}
STEEL = '#a3b5be'
EDGE = '#cad5d5'
DARK = '#344b57'
RUBBER = '#263940'
CREAM = '#eee5ce'
CORAL = '#bd5855'


def add(name, p, size, color, shape='10009001', rotation=None, group='茶水区', collision=False):
    ident = 'detail_' + str(len(scene['nodes']) + 1)
    scene['nodes'].append(dict(id=ident, assetId=shape, name=name, position=p,
                               scale=size, rotation=rotation or [0, 0, 0],
                               color=color, visible=True, locked=False, layer=group,
                               collision=collision))
    return ident


def box(name, p, size, color=STEEL, **kw):
    return add(name, p, size, color, **kw)


def cyl(name, p, diameter, length, color=STEEL, axis='Y', **kw):
    return add(name, p, [diameter, length, diameter], color, '10009008',
               rotation={'Y': [0, 0, 0], 'X': [0, 0, -90], 'Z': [90, 0, 0]}[axis], **kw)


def sphere(name, p, size, color=STEEL, **kw):
    return add(name, p, size, color, '10009002', **kw)


# The original 3.3m shelf is retained in the same place, with a clear folded edge.
box('筒架·承重台面', [2.23, 1.81, -2.4], [.8, .035, 3.3], STEEL, collision=True)
box('筒架·前折边', [1.835, 1.775, -2.4], [.025, .07, 3.3], EDGE)
box('筒架·背挡边', [2.615, 1.85, -2.4], [.025, .10, 3.3], EDGE)
for z in [-.88, -2.4, -3.92]:
    box('筒架·支柱', [2.53, 1.45, z], [.035, .69, .035], DARK)
    box('筒架·支脚', [2.38, 1.12, z], [.34, .025, .055], DARK)
    box('筒架·斜撑', [2.37, 1.57, z], [.43, .027, .027], STEEL, rotation=[0, 0, 40])

for name, z, accent in [('红茶', -1.9, '#b8654c'), ('绿茶', -2.5, '#709575'),
                         ('热水', -3.1, '#8aaebe'), ('四季春', -3.7, '#acaa68')]:
    prefix = name + '桶·'
    x = 2.28
    # Layered cylinders describe a continuous insulated vessel, not a faceted voxel stack.
    cyl(prefix + '防滑底座', [x, 1.855, z], .405, .05, RUBBER)
    cyl(prefix + '下收边', [x, 1.895, z], .425, .03, EDGE)
    cyl(prefix + '桶身', [x, 2.105, z], .41, .40, STEEL, collision=True)
    cyl(prefix + '上收边', [x, 2.307, z], .427, .024, EDGE)
    lid_parts = [cyl(prefix + '桶盖压边', [x, 2.331, z], .445, .026, DARK),
                 cyl(prefix + '桶盖', [x, 2.349, z], .425, .018, EDGE)]
    # Lid handle is an open U, visibly separate from the vessel.
    for dz in [-.044, .044]:
        lid_parts.append(box(prefix + '盖把立脚', [x, 2.374, z + dz], [.025, .04, .018], RUBBER))
    lid_parts.append(box(prefix + '盖把横梁', [x, 2.396, z], [.03, .018, .106], RUBBER))
    # Side carrying handles: bracket + two short standoffs, not solid slabs.
    for side in [-1, 1]:
        hz = z + side * .236
        for dx in [-.047, .047]:
            box(prefix + '提把连接', [x + dx, 2.18, z + side * .211], [.018, .022, .042], DARK)
        box(prefix + '提把握柄', [x, 2.18, hz], [.115, .026, .025], RUBBER)
    # Simple color badge is geometry, without branding or instruction labels on the model.
    box(prefix + '品类色牌', [2.071, 2.167, z], [.012, .074, .113], accent)
    box(prefix + '色牌上沿', [2.063, 2.211, z], [.01, .009, .13], EDGE)
    # Faucet projects toward the aisle (-X). Exporter handles the native X mirror.
    cyl(prefix + '阀座', [2.067, 1.984, z], .063, .04, DARK, axis='X')
    cyl(prefix + '出水管', [2.015, 1.984, z], .032, .094, EDGE, axis='X')
    sphere(prefix + '弯头', [1.965, 1.984, z], [.038, .038, .038], EDGE)
    cyl(prefix + '下出水嘴', [1.965, 1.961, z], .03, .044, EDGE)
    cyl(prefix + '嘴口暗面', [1.965, 1.937, z], .023, .003, DARK)
    cyl(prefix + '阀轴', [2.036, 2.007, z], .026, .043, DARK)
    lever = box(prefix + '独立扳柄', [2.012, 2.04, z], [.084, .019, .025], RUBBER)
    motion[name + '桶扳柄'] = dict(children=[lever], pivot=[2.036, 2.028, z],
                                rotationAxis=[0, 0, 1], suggestedRangeDegrees=[0, 28],
                                status='design_only_static_in_this_gia')
    motion[name + '桶盖'] = dict(children=lid_parts, pivot=[x, 2.349, z],
                              translationAxis=[0, 1, 0], status='design_only_static_in_this_gia')
    # Existing counter receiving location is recorded separately from the outlet.
    anchors[name] = dict(nozzle=[1.965, 1.937, z], counterCup=[1.965, 1.223, z],
                         legacyCounterTarget=[1.78, 1.223, z],
                         note='Outlet and existing counter target are separate; pouring alignment requires native interaction validation.')
    # Counter-level drip tray: shallow recess expressed as a dark bed and raised edges.
    box(prefix + '接水盘底', [1.99, 1.119, z], [.30, .018, .24], DARK)
    for dz in [-.12, .12]:
        box(prefix + '接水盘侧沿', [1.99, 1.135, z + dz], [.30, .022, .012], EDGE)
    for xx in [1.84, 2.14]:
        box(prefix + '接水盘端沿', [xx, 1.135, z], [.012, .022, .24], EDGE)
    for dz in [-.08, -.04, 0, .04, .08]:
        box(prefix + '沥水格栅', [1.99, 1.132, z + dz], [.27, .008, .009], STEEL)

# Film sealer faces staff (-Z); preserve front/street counter placement.
# Dimensions are estimated from the established 0.32 x 0.40 x 0.61m design.
sx, sy, sz = .15, 1.165, .28
def sb(name, p, size, color=STEEL):
    return box('封口机·' + name, [sx + p[0], sy + p[1], sz + p[2]], size, color, group='封口机')
def sc(name, p, d, h, color=STEEL, axis='Y'):
    return cyl('封口机·' + name, [sx + p[0], sy + p[1], sz + p[2]], d, h, color, axis, group='封口机')

sb('底座', [0, .035, 0], [.32, .05, .40], DARK)
for x in [-.123, .123]:
    for z in [-.155, .155]:
        sc('橡胶脚', [x, .008, z], .033, .016, RUBBER)
for x in [-.138, .138]:
    sb('立柱', [x, .235, .05], [.037, .35, .25], CORAL)
    sb('立柱金属前边', [x, .24, -.08], [.038, .32, .014], EDGE)
sb('背板', [0, .225, .164], [.245, .32, .028], STEEL)
sb('顶横梁', [0, .425, .035], [.32, .08, .29], CORAL)
sb('控制面板', [0, .437, -.116], [.235, .05, .018], DARK)
sb('小显示窗', [-.058, .437, -.127], [.07, .023, .005], '#a4bfc0')
for x, color in [(.025, '#d9b365'), (.064, '#7b9f87'), (.101, CORAL)]:
    sc('面板按钮', [x, .437, -.129], .018, .008, color, axis='Z')
sb('压封块', [0, .343, -.055], [.19, .045, .19], EDGE)
sc('压封头', [0, .312, -.075], .115, .020, DARK)
# Source/take-up rolls span the machine width, with spool flanges and distinct cores.
for z, d, color in [(.12, .139, CREAM), (-.12, .108, '#c5bfac')]:
    sc('膜卷轴', [0, .529, z], .026, .365, DARK, axis='X')
    sc('膜卷', [0, .529, z], d, .225, color, axis='X')
    for x in [-.124, .124]:
        sc('卷盘侧缘', [x, .529, z], d + .016, .012, EDGE, axis='X')
        sc('卷盘轴帽', [x * 1.33, .529, z], .043, .018, DARK, axis='X')
    for x in [-.138, .138]:
        sb('卷轴支架', [x, .483, z], [.021, .105, .03], STEEL)
sb('走膜带', [0, .483, .0], [.194, .005, .24], '#d9d2bc')
for z in [-.07, .07]:
    sc('导膜辊', [0, .474, z], .024, .25, EDGE, axis='X')
for x in [-.098, .098]:
    sb('抽屉滑轨', [x, .113, -.052], [.012, .017, .29], EDGE)

# Cup holder has a real opening: segmented annulus, not a solid disk hiding the cup.
tray = []
for i in range(16):
    a = math.tau * i / 16
    tray.append(box('封口机·杯托环', [sx + .061 * math.cos(a), sy + .139, sz - .075 + .061 * math.sin(a)],
                    [.024, .018, .030], STEEL, rotation=[0, -i * 22.5, 0], group='封口机'))
tray.append(sb('杯托前缘', [0, .139, -.166], [.22, .026, .022], CORAL))
tray.append(sb('抽屉把手', [0, .139, -.202], [.115, .023, .026], RUBBER))
for x in [-.095, .095]:
    tray.append(sb('杯托侧梁', [x, .139, -.06], [.023, .018, .21], STEEL))
motion['封口机杯托'] = dict(children=tray, pivot=[sx, sy + .139, sz - .075],
                          translationAxis=[0, 0, -1], suggestedTravel=.15,
                          status='design_only_static_in_this_gia')
anchors['封口机'] = dict(cupSeat=[sx, sy + .14, sz - .075],
                      sealHead=[sx, sy + .302, sz - .075],
                      note='Open cup holder geometry; native input, cup binding and animation are not embedded.')

catalog = Catalog(path=OUT / 'no-asset-library')
scene = validate(scene, catalog)
node_ids = {n['id'] for n in scene['nodes']}
for group in motion.values():
    if not set(group['children']) <= node_ids:
        raise RuntimeError('Motion handoff references missing components')
seat, head = anchors['封口机']['cupSeat'], anchors['封口机']['sealHead']
if abs(seat[0] - head[0]) > 1e-6 or abs(seat[2] - head[2]) > 1e-6:
    raise RuntimeError('Cup holder and seal head must share the vertical axis')
objects, blocked = flatten(scene, catalog)
if blocked:
    raise RuntimeError('Unbound asset IDs')
if len(objects) >= 999:
    raise RuntimeError('This equipment study should remain below one 999-component group')
result = export_scene(scene, catalog, OUT / 'native-export')
gia = Path(result['giaUrl'].replace('/download/', str(OUT / 'native-export') + '/'))
report = check(gia.read_bytes(), objects, expected_space='editor')
if report.get('worldTransforms') != 'passed' or report.get('coordinateConversion') != 'passed':
    raise RuntimeError('Native geometry validation failed')
target = OUT / 'xuehuang-shop-detail-v002.gia'
shutil.copyfile(gia, target)

def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf8')

save(OUT / 'shop-detail.starscene.json', scene)
save(OUT / 'motion-parts.json', dict(coordinateSpace='Y_UP_RIGHT_HANDED',
                                   nativeMapping='position=(-x,y,z); rotation=(rx,-ry,-rz)',
                                   executable=False, groups=motion))
save(OUT / 'equipment-anchors.json', dict(coordinateSpace='Y_UP_RIGHT_HANDED', devices=anchors))
save(OUT / 'native-validation.json', dict(xinggouCommit=REVISION,
     sha256=hashlib.sha256(target.read_bytes()).hexdigest(), checks=report,
     nativeEditorAccepted=False, nativeInteractionImplemented=False))
save(PREVIEW / 'scene.json', scene)
save(PREVIEW / 'before.json', base)
save(PREVIEW / 'anchors.json', dict(devices=anchors))
print(json.dumps(dict(components=len(objects), before=len(base['nodes']), bytes=target.stat().st_size,
                      worldTransforms=report['worldTransforms'], coordinateConversion=report['coordinateConversion'],
                      gia=str(target), preview='http://127.0.0.1:4178/assets/native-v002/index.html')))
