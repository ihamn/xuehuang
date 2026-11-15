"""Build a native GIA calibration stage using inspected, pinned XingGou sources.
No external mesh import, game save mutation or unverified template guessing.
"""
import sys,json,hashlib,subprocess,shutil
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
ENGINE=ROOT/'blender/assets-local/xinggou-research/full'
EXPECTED='ca85231e6399fb6cccb2934e933d84eb90885f54'
actual=subprocess.check_output(['git','-C',str(ENGINE),'rev-parse','HEAD'],text=True).strip()
if actual!=EXPECTED:raise RuntimeError('XingGou source revision changed; inspect it before rebuilding')
sys.path.insert(0,str(ENGINE))
from core.catalog import Catalog
from core.scene import empty,validate,flatten
from core.gia import export_scene,check

out=ROOT/'dist/miliastra-v001';out.mkdir(parents=True,exist_ok=True)
scene=empty('雪皇门店·尺寸校准v001');anchors=json.loads((out/'interaction-anchors.json').read_text('utf8'))
scene['settings']['groundHeight']=.16
scene['notes']=['Native primitives for dimensions only; not approved final art.', 'Right-handed preview coordinates; exporter mirrors X for native coordinates.', 'No Lua or interaction is embedded in this GIA.']
def add(name,p,size,color,shape='10009001',collision=True):
 scene['nodes'].append(dict(id='cal_'+str(len(scene['nodes'])+1),assetId=shape,name=name,position=p,rotation=[0,0,0],scale=size,color=color,visible=True,locked=False,layer='尺寸校准',collision=collision))
add('地面', [0,.065,-1.95],[5.8,.19,9.8],'#c9d0cc')
for x in [-2.93,2.93]:add('侧墙',[x,1.7,-1.95],[.14,3.4,9.9],'#e4dfcf')
add('后墙',[0,1.7,-6.9],[5.9,3.4,.14],'#e4dfcf')
# Fixed counter volumes; equipment is explicitly labelled as a placeholder.
add('制作台体',[2.23,.64,-2.45],[.8,.93,4.5],'#91a7af')
add('制作台面',[2.23,1.09,-2.45],[.86,.04,4.5],'#91a7af')
add('朝街前台体',[.47,.68,.28],[2.14,.83,.76],'#c95550')
add('朝街前台面',[.47,1.13,.28],[2.24,.07,.86],'#91a7af')
add('延长筒架',[2.23,1.81,-2.4],[.8,.035,3.3],'#91a7af')
for y in [1.4,2.35,3.3,4.25,5.2]:
 add('左侧储物台',[-2.43,.57,-y],[.72,.80,.91],'#a38969')
 add('左侧储物台面',[-2.40,1.,-y],[.83,.055,.94],'#91a7af')
for name,y in [('红茶',1.9),('绿茶',2.5),('热水',3.1),('四季春',3.7)]:add(name+'桶占位',[2.28,2.115,-y],[.42,.5,.42],'#91a7af','10009008')
add('封口机占位',[.15,1.47,.28],[.32,.61,.4],'#c95550')
add('直饮水机占位',[2.28,2.08,-1.1],[.34,.50,.38],'#91a7af')
add('冰淇淋机占位',[1.75,1.45,-.25],[.6,.68,.55],'#91a7af')
for key,d in anchors['devices'].items():
 p=d['world'];add('接取点·'+d['name'],[p[0],p[1],p[2]],[.07,.07,.07],'#e5c176',collision=False)
add('1米校验块',[-1.5,.66,-5.6],[1,1,1],'#699ab2')
catalog=Catalog(path=out/'no-asset-library')
scene=validate(scene,catalog)
(out/'shop-calibration.starscene.json').write_text(json.dumps(scene,ensure_ascii=False,indent=2),'utf8')
result=export_scene(scene,catalog,out/'native-export')
gia=Path(result['giaUrl'].replace('/download/',str(out/'native-export')+'/'))
objects,blocked=flatten(scene,catalog)
if blocked:raise RuntimeError('Unbound template references')
report=check(gia.read_bytes(),objects,expected_space='editor')
shutil.copyfile(gia,out/'xuehuang-shop-calibration.gia')
(out/'native-validation.json').write_text(json.dumps(dict(xinggouCommit=actual,gia=str(gia.relative_to(out)),sha256=hashlib.sha256(gia.read_bytes()).hexdigest(),checks=report,nativeEditorAccepted=False),ensure_ascii=False,indent=2),'utf8')
print(json.dumps(dict(objects=len(scene['nodes']),gia='dist/miliastra-v001/xuehuang-shop-calibration.gia',worldTransforms=report.get('worldTransforms'),coordinateConversion=report.get('coordinateConversion'),nativeEditorAccepted=False)))
