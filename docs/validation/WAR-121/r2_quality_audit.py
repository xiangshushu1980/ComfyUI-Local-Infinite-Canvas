#!/usr/bin/env python3
"""R2 QA: independent YOLO mask vs hand R1 ground-plane ROIs, robust outlier rejection on R1 doorway observations."""
import numpy as np,math,json,itertools,ast
from pathlib import Path
from PIL import Image,ImageDraw
R=Path('/mnt/i/BlenderAssets/Incoming/WAR121-first-round-20261123')
O=Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')
P=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-121/r1_cpu_analysis.py')
tree=ast.parse(P.read_text())
manual=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(q,ast.Name) and q.id=='top_polys' for q in n.targets))
ds=json.loads((O/'r2_auto_segmentation_3d.json').read_text())
ass=ds['detections']
stats=[]
for f,poly in manual.items():
 a=np.asarray(Image.open(O/f"yolo_table_{f:04d}_inst{ass[str(f)]['instance']:02d}.png").convert('L'))>127
 b=Image.new('L',(960,540),0);ImageDraw.Draw(b).polygon(poly,fill=255);b=np.asarray(b)>127
 inter=(a&b).sum(); uni=(a|b).sum()
 stats.append({'frame':f,'confidence':ass[str(f)]['confidence'],'IoU_tableMask_vs_manualTopROI':round(float(inter/uni),4),'manualTopROICoverage':round(float(inter/b.sum()),4),'maskPrecisionToManualTop':round(float(inter/a.sum()),4),'maskArea':int(a.sum()),'manualArea':int(b.sum())})
cams={v['frame']:v for v in json.load(open("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json"))['frames']}
def rot(q):
 w,x,y,z=q;return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],[2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],[2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def camray(f,pix):
 C=np.array(cams[f]['loc']);R=rot(cams[f]['quat']);fx=480/math.tan(cams[f]['fov_x_rad']/2)
 u,v=pix;d=R@np.array([(u-480)/fx,-(v-270)/fx,-1])
 return C,d/np.linalg.norm(d)
def proj(f,X):
 C=np.array(cams[f]['loc']);R=rot(cams[f]['quat']);q=(X-C)@R
 fx=480/math.tan(cams[f]['fov_x_rad']/2)
 return np.array([480+fx*q[0]/(-q[2]),270-fx*q[1]/(-q[2])])
def solve(obs):
 A=np.zeros((3,3));b=np.zeros(3)
 for a in obs:
  C,d=camray(a['frame'],a['px']);Q=np.eye(3)-np.outer(d,d);A+=Q;b+=Q@C
 return np.linalg.solve(A,b)
raw=json.load(open(R/'r1_cpu_mask_triage.json'))['doorway']
door={}
for name in ('left_lintel','right_lintel'):
 obs=raw[name]['observations']; best=None
 for ix in itertools.combinations(range(len(obs)),3):
  X=solve([obs[j] for j in ix])
  errors=np.array([np.linalg.norm(proj(a['frame'],X)-a['px']) for a in obs])
  inliers=[j for j,x in enumerate(errors) if x<4.]
  if len(inliers)<3:continue
  X=solve([obs[j] for j in inliers])
  err=np.array([np.linalg.norm(proj(a['frame'],X)-a['px']) for a in obs])
  fit={'pos':[round(float(x),4) for x in X],'inliers':[obs[j]['frame'] for j in inliers],
       'rejected':[obs[j]['frame'] for j in range(len(obs)) if j not in inliers],
       'error_px':{str(a['frame']):round(float(err[j]),2) for j,a in enumerate(obs)},
       'max_inlier_error_px':round(float(max(err[inliers])),2)}
  crit=(len(inliers),-max(err[inliers]))
  if best is None or crit>best[0]:best=(crit,fit)
 assert best,name
 door[name]=best[1]
L=np.array(door['left_lintel']['pos']);Q=np.array(door['right_lintel']['pos'])
door['width_xy_m']=round(float(np.linalg.norm(Q[:2]-L[:2])),4)
door['center_top_xyz']=[round(float(x),4) for x in (L+Q)/2]
door['source']='human semantic corner selections from R1, RANSAC automatic outlier rejection; NOT SAM semantic doorway detection'
qa={'status':'QA_COMPLETE','maskVsManualTopRoi':stats,'doorwayRobust':door}
(O/'r2_quality_audit.json').write_text(json.dumps(qa,indent=2))
print('QA',json.dumps(qa),flush=True)
