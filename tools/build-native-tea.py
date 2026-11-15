"""Build independent v003 moving tea props alongside an unmodified v002.

Never edits .gil. Native movement/input still require editor component bindings.
"""
import copy
import hashlib
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys

ROOT=Path(__file__).resolve().parents[1]
ENGINE=ROOT/'blender/assets-local/xinggou-research/full'
if subprocess.check_output(['git','-C',str(ENGINE),'rev-parse','HEAD'],text=True).strip()!='ca85231e6399fb6cccb2934e933d84eb90885f54':
    raise RuntimeError('Exporter revision changed')
sys.path.insert(0,str(ENGINE))
from core.catalog import Catalog
from core.scene import flatten,validate,empty
from core.gia import export_scene,check
from core.coordinates import native_object
from core.math3d import rotation,mv,mm,euler
from miliastra_core.export.decoration import build_decorated_gia,DecorationGroup

OUT=ROOT/'dist/miliastra-v003'
PREVIEW=ROOT/'playtest/assets/native-v003'
OUT.mkdir(parents=True,exist_ok=True)
PREVIEW.mkdir(parents=True,exist_ok=True)
scene=json.loads((ROOT/'dist/miliastra-v002/shop-detail.starscene.json').read_text(encoding='utf8'))
scene['name']='雪皇门店·接茶固定部分v003'
lever=next(n for n in scene['nodes'] if n['name']=='绿茶桶·独立扳柄')
scene['nodes']=[n for n in scene['nodes'] if n['id']!=lever['id']]
# Clear the vertical pouring line: the v002 0.8m deep shelf crossed the spouts.
# Keep its 3.3m length and all four urn positions. A 0.56m deep deck supports
# the 0.41m urn bodies while leaving the outlets in front of the shelf edge.
for node in scene['nodes']:
    if node['name']=='筒架·承重台面':
        node['position'][0]=2.28;node['scale'][0]=.56
    elif node['name']=='筒架·前折边':node['position'][0]=1.995
    elif node['name']=='筒架·背挡边':node['position'][0]=2.555
if 1.965+.006/2 >= 1.995-.025/2:
    raise RuntimeError('Pouring jet must clear the shelf front edge')
# Sloped cup magazine, independent of the tea receiving position.
def fixed(name,p,size,color='#a3b5be',rot=None,asset='10009001'):
    scene['nodes'].append(dict(id='chute_'+str(len(scene['nodes'])),name=name,assetId=asset,
      position=p,scale=size,rotation=rot or [0,0,0],color=color,visible=True,locked=False,
      layer='斜槽杯架',collision=False))
# m' = -1/m: 34 degrees -> -56 degrees. Rotate the trough and cup stack
# clockwise by 90 degrees; rebuild the vertical feet to meet the counter.
chute_slope=math.tan(math.radians(-56))
assert math.isclose(chute_slope*math.tan(math.radians(34)),-1,abs_tol=1e-12)
for z in [-2.25,-2.15]:
    fixed('杯槽·斜底导轨',[2.18,1.36,z],[.55,.014,.015],rot=[0,0,-56])
for z in [-2.278,-2.122]:
    fixed('杯槽·侧护边',[2.205,1.377,z],[.55,.06,.012],rot=[0,0,-56])
fixed('杯槽·前挡唇',[2.05,1.59,-2.20],[.02,.035,.17],'#344b57',rot=[0,0,-56])
for x in [2.07,2.29]:
    y=1.36+(x-2.18)*chute_slope
    fixed('杯槽·支脚',[x,(y+1.11)/2,-2.20],[.025,y-1.11,.025],'#344b57')
    fixed('杯槽·脚垫',[x,1.119,-2.20],[.06,.018,.14],'#344b57')
chute_rotation=rotation([0,0,34])
def chute_point(local,base):return [v+base[j] for j,v in enumerate(mv(chute_rotation,local))]
rack=[2.184,1.44,-2.20]
# Three reserve cups, genuinely tapered so their shells can nest without
# coplanar overlapping cylinder walls. The front fourth cup is the active one.
for index in range(1,4):
    base=chute_point([0,-index*.042,0],rack)
    for segment in range(16):
        a=math.tau*segment/16
        local=[.039*math.cos(a),.075,.039*math.sin(a)]
        point=chute_point(local,base)
        # Local upright wall leans radially from a 34mm base to 44mm mouth.
        slope=.010/.15;k=1/math.sqrt(1+slope*slope);s=slope*k
        matrix=[[math.cos(a)*k,math.cos(a)*s,-math.sin(a)],[-s,k,0],[math.sin(a)*k,math.sin(a)*s,math.cos(a)]]
        rot=euler(mm(chute_rotation,matrix))
        fixed('杯槽·余杯壁',point,[.002,.1504,.018],'#ece5d2',rot=rot)
        rim=chute_point([.044*math.cos(a),.147,.044*math.sin(a)],base)
        rimrot=euler(mm(chute_rotation,rotation([0,-segment*22.5,0])))
        fixed('杯槽·余杯口',rim,[.005,.007,.019],'#f5efdc',rot=rimrot)
catalog=Catalog(path=OUT/'no-asset-library')
scene=validate(scene,catalog)
result=export_scene(scene,catalog,OUT/'native-export')
static=Path(result['giaUrl'].replace('/download/',str(OUT/'native-export')+'/'))
shutil.copyfile(static,OUT/'01-shop-fixed-v003.gia')
fixed_objects,blocked=flatten(scene,catalog)
if blocked:raise RuntimeError('Unbound fixed objects')
fixed_report=check(static.read_bytes(),fixed_objects,expected_space='editor')

props=empty('接茶活动件v003')
groups={}
def add(name,p,size,color,asset='10009001',rot=None,group='cup'):
    ident='tea_'+str(len(props['nodes'])+1)
    n=dict(id=ident,name=name,assetId=asset,position=p,rotation=rot or [0,0,0],scale=size,color=color,
           visible=True,locked=False,layer=group,collision=False)
    props['nodes'].append(n);groups.setdefault(group,[]).append(n)
    return n

# Straight-sided open tumbler: a bottom and a continuous 16-segment open wall.
# The liquid is a separate thin surface; it fits inside the same wall at any fill height.
for i in range(16):
    a=math.tau*i/16
    p=[rack[0]+.045*math.cos(a),rack[1]+.075,rack[2]+.045*math.sin(a)]
    add('杯壁',p,[.004,.142,.019],'#ece5d2',rot=[0,-i*22.5,0])
    add('杯口', [p[0],rack[1]+.147,p[2]],[.006,.007,.020],'#f5efdc',rot=[0,-i*22.5,0])
    add('杯身色带',[p[0],rack[1]+.055,p[2]],[.0045,.022,.0195],'#c36a60',rot=[0,-i*22.5,0])
add('杯底',[rack[0],rack[1]+.005,rack[2]],[.091,.01,.091],'#e2d8c0','10009008')
for node in groups['cup']:
    relative=[node['position'][j]-rack[j] for j in range(3)]
    node['position']=chute_point(relative,rack)
    node['rotation']=euler(mm(chute_rotation,rotation(node['rotation'])))
liquid_pivot=chute_point([0,.015,0],rack)
add('茶液面',liquid_pivot,[.082,.003,.082],'#a9aa58','10009008',rot=[0,0,34],group='liquid')
add('绿茶水流',[1.965,1.614,-2.5],[.006,.642,.006],'#acb872','10009008',group='stream')
newlever=copy.deepcopy(lever);newlever['id']='tea_lever';newlever['layer']='lever';newlever['collision']=False
props['nodes'].append(newlever);groups['lever']=[newlever]
props=validate(props,catalog)

pivots={'cup':rack,'liquid':liquid_pivot,'stream':[1.965,1.614,-2.5],
        'lever':[2.036,2.028,-2.5]}
names={'cup':'XH_TeaCup','liquid':'XH_TeaSurface','stream':'XH_TeaStream','lever':'XH_TeaLever'}
decor_groups=[]
objects=[]
native_objects=[]
for key,nodes in groups.items():
    sub=empty(key);sub['nodes']=nodes
    expanded,missing=flatten(sub,catalog)
    if missing:raise RuntimeError('Unbound moving objects')
    native=[native_object(o) for o in expanded]
    native_objects.extend(native)
    # Flatten/check preserve group order, matching the decoration serialization order.
    objects.extend(expanded)
    pivot=pivots[key]
    decor_groups.append(DecorationGroup(parent_position=(-pivot[0],pivot[1],pivot[2]),
                       parent_rotation=(0,0,-34) if key in ('cup','liquid') else (0,0,0),
                       parent_scale=(.01,.01,.01),objects=tuple(native),parent_name=names[key]))
moving=OUT/'02-tea-moving-v003.gia'
encoded=build_decorated_gia(objects=native_objects,
    decoration_template_path=ENGINE/'vendor/miliastra_tools/Template/GPT2Gia_decorations.gia',
    output_path=moving,max_per_parent=999,entity_id_start=0x40430000,decoration_id_start=0x40030000,
    wrapper_static=False,wrapper_collision=False,wrapper_climb=False,decoration_groups=decor_groups,
    wrapper_mode='SHRINK_HIDE',wrapper_hidden_scale=.01)
moving_report=check(moving.read_bytes(),objects,expected_space='editor')
for report in [fixed_report,moving_report]:
    if report.get('worldTransforms')!='passed' or report.get('coordinateConversion')!='passed':
        raise RuntimeError('Transform round-trip failed')
def save(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2),encoding='utf8')
save(OUT/'fixed.starscene.json',scene)
save(OUT/'moving.starscene.json',props)
save(OUT/'native-validation.json',dict(fixed=fixed_report,moving=moving_report,
     nativeEditorAccepted=False,gameInteractionVerified=False,
     hashes={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [OUT/'01-shop-fixed-v003.gia',moving]}))
save(OUT/'bindings.json',dict(graphName='_GSTS_TeaStation',graphIdCandidate=1073741825,
  coordinateSpace='Y_UP_LEFT_HANDED',stationName='绿茶桶·桶身',
  actors={key:dict(name=names[key],assetParentId=encoded['parents'][i]['parent_id'],
                  needsRuntimeGuid=True,needsBasicMotionComponent=True,
                  previewPivot=pivots[key]) for i,key in enumerate(groups)},
  note='GIA parent IDs are asset identifiers; do not substitute them for placed entity GUIDs.'))
save(PREVIEW/'fixed.json',scene)
save(PREVIEW/'moving.json',props)
save(PREVIEW/'cup-chute.json',dict(pivot=rack,rotation=[0,0,34],liquidPivot=liquid_pivot,capacity=4,
                               troughAngleDegrees=-56,slope=chute_slope))
print(json.dumps(dict(fixed=len(fixed_objects),moving=len(objects),parents=len(decor_groups),
                     worldTransforms=moving_report['worldTransforms'],coordinateConversion=moving_report['coordinateConversion'])))
