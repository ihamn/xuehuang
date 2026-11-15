"""System Python + NumPy: refit from tower axes, excluding asymmetric podiums."""
import json,math,numpy as np
from pathlib import Path
root=Path(__file__).resolve().parents[1];r=root/'scenes'
old=json.loads((r/'shanghai_alignment.json').read_text());axes=json.loads((r/'shanghai_landmark_axes.json').read_text())
a=np.array([axes[n]['xy'] for n in old['names']]);ll=np.array(old['lat_lon'])
target=(ll-old['origin_lat_lon'])[:,::-1]*[111320*math.cos(math.radians(31.24)),111320]
ac=a-a.mean(0);bc=target-target.mean(0);u,d,vt=np.linalg.svd(ac.T@bc);rot=u@vt
assert np.linalg.det(rot)>0
k=d.sum()/(ac**2).sum();t=target.mean(0)-k*a.mean(0)@rot
result=dict(old);result.update(rotation_row=rot.tolist(),scale_xy=float(k),translation_xy=t.tolist(),
 residuals_m=np.linalg.norm(k*a@rot+t-target,axis=1).tolist(),
 method='2D similarity fit of mid-tower section axes (Pearl spire); excludes asymmetric podiums',axes=axes,
 limitations='Four control-point fit only, not independent city-wide validation; reference coordinates approximate. GCJ02/BD09 not mixed into this frame.')
(r/'shanghai_alignment_v003.json').write_text(json.dumps(result,indent=2),encoding='utf8')
print(result['residuals_m'])
