"""Approximate 2D similarity fit; run with system Python + NumPy.
Public landmark coordinates are reference points, not survey control.
"""
import numpy as np,json,math
from pathlib import Path
root=Path(__file__).resolve().parents[1]
c=json.loads((root/'scenes/shanghai_centers.json').read_text())
names=['04-dongfangmingzhu','01-shanghaizhongxindasha','03-jinmaodasha','02-huanqiujinrongzhongxin']
pages=['Oriental_Pearl_Tower','Shanghai_Tower','Jin_Mao_Tower','Shanghai_World_Financial_Center']
ll=np.array([[31.2416694,121.4947167],[31.2355,121.501],[31.237222222222,121.50138888889],[31.236666666667,121.50277777778]])
origin=np.array([31.241083,121.484583])
target=(ll-origin)[:,::-1]*[111320*math.cos(math.radians(31.24)),111320]
a=np.array([c[n][:2] for n in names]);ac=a-a.mean(0);bc=target-target.mean(0)
u,d,vt=np.linalg.svd(ac.T@bc);r=u@vt
assert np.linalg.det(r)>0,'Unexpected reflection; investigate before applying'
scale=d.sum()/(ac**2).sum();t=target.mean(0)-scale*a.mean(0)@r
report={'names':names,'lat_lon':ll.tolist(),'origin_lat_lon':origin.tolist(),
 'rotation_row':r.tolist(),'scale_xy':float(scale),'translation_xy':t.tolist(),
 'residuals_m':np.linalg.norm(scale*a@r+t-target,axis=1).tolist(),
 'sources':['https://en.wikipedia.org/wiki/'+p for p in pages+['Peace_Hotel']],
 'method':'Planar equirectangular approximate east/north + similarity fit of model XY bounding-box centers; Z unchanged',
 'limitations':'Bounding box centers differ from tower axes; original layout approximate; not surveyed. Do not mix GCJ02 or BD09 coordinates without conversion.'}
(root/'scenes/shanghai_alignment.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print('Alignment residuals metres:',report['residuals_m'])
