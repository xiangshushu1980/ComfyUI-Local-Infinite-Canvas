#!/usr/bin/env python3
"""WAR121 R2 CPU-only geometric opening candidate; x search seeded ONLY by automatically detected table pose.
No R1 doorway coordinates are used during detection; reference comparison is post-fit QA.
"""
import numpy as np,json,math
from pathlib import Path
from scipy.ndimage import binary_closing
from PIL import Image,ImageDraw,ImageFont
O=Path("/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123")
T=json.load(open(O/'r2_auto_segmentation_3d.json'))['table']
xc,yc,zc=T['centerXYZ']
PLY=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply")
with PLY.open('rb') as f:
 while not f.readline().startswith(b'end_header'):pass
 P=np.fromfile(f,dtype='<f4',count=500000*17).reshape(-1,17)[:,:3].copy()
# Candidate wall scan in a limited annulus beside table. No human doorway pose or image corners.
region=P[(P[:,0]>=xc+.8)&(P[:,0]<=xc+2.3)&(P[:,1]>=yc-1.5)&(P[:,1]<=yc+2.15)&(P[:,2]>=1.5)&(P[:,2]<=2.55)]
xx=np.arange(xc+.8,xc+2.3,.05)
hist,xe=np.histogram(region[:,0],bins=xx)
peakid=int(hist.argmax());wall_x=float((xe[peakid]+xe[peakid+1])/2)
print('AUTO_WALL_PEAK',wall_x,'N',int(hist[peakid]),'next',[(round(float((xe[i]+xe[i+1])/2),3),int(hist[i])) for i in np.argsort(hist)[-5:][::-1]],flush=True)
def detect(slab):
 P0=P[np.abs(P[:,0]-wall_x)<slab]
 yedges=np.arange(yc-1.5,yc+2.15,.05)
 levels=[]
 ratios=[]
 lows=[];highs=[]
 for y0,y1 in zip(yedges[:-1],yedges[1:]):
  zs=P0[(P0[:,1]>=y0)&(P0[:,1]<y1),2]
  low=int(((zs>=.18)&(zs<2.02)).sum())
  upper=int(((zs>=2.25)&(zs<2.65)).sum())
  ratio=(low/1.84)/((upper+.01)/.40)
  lows.append(low);highs.append(upper);ratios.append(ratio)
 good=(np.array(ratios)<.25)&(np.array(highs)>=22)
 good=binary_closing(good,structure=np.array([1,1,1]))
 groups=[];st=None
 for i,g in enumerate(list(good)+[False]):
  if g and st is None:st=i
  elif not g and st is not None:
   if (i-st)*.05>.65:groups.append((st,i))
   st=None
 if not groups: return {'slab':slab,'status':'NO_ELIGIBLE_GAP','low':lows,'high':highs,'ratios':ratios}
 groups.sort(key=lambda v:v[1]-v[0],reverse=True)
 a,b=groups[0]
 yl,yh=float(yedges[a]),float(yedges[b])
 in_gap=P0[(P0[:,1]>=yl+.13)&(P0[:,1]<yh-.13)&(P0[:,2]>=1.65)&(P0[:,2]<=2.6),2]
 if len(in_gap)<50:return {'slab':slab,'status':'TOO_FEW_TOP_POINTS'}
 ztop=float(np.percentile(in_gap,1.5))
 return {'slabM':slab,'status':'GEOMETRIC_GAP_FOUND','yOpenMin':yl,'yOpenMax':yh,'widthM':yh-yl,'upperZPercentile1p5':ztop,
         'middleY':(yl+yh)/2,'nTopRegion':int(len(in_gap)),'lowCounts':lows,'highCounts':highs,'ratios':ratios,'yEdges':yedges.tolist()}
checks=[detect(x) for x in (.09,.13,.18)]
for q in checks:print('GAP_CHECK',q.get('slabM'),q['status'],{k:round(q[k],4) for k in ['yOpenMin','yOpenMax','widthM','upperZPercentile1p5'] if k in q},flush=True)
valid=[x for x in checks if x['status']=='GEOMETRIC_GAP_FOUND']
assert valid,'No geometry-derived opening in local scene'
r=valid[1] if len(valid)>=2 else valid[0]
auto={'xWallM':wall_x,'yMinM':r['yOpenMin'],'yMaxM':r['yOpenMax'],'widthM':r['widthM'],'openingTopZEstimateM':r['upperZPercentile1p5'],
      'centerTopXYZ':[wall_x,(r['yOpenMin']+r['yOpenMax'])/2,r['upperZPercentile1p5']]}
ref=json.load(open(O/'r2_quality_audit.json'))['doorwayRobust']
auto['postFitManualReferenceComparison']={'manualWidthM':ref['width_xy_m'],'widthDeltaM':r['widthM']-ref['width_xy_m'],
      'topHeightDeltaM':r['upperZPercentile1p5']-ref['center_top_xyz'][2],
      'manualPlaneXM':ref['center_top_xyz'][0],'planeDeltaXM':wall_x-ref['center_top_xyz'][0]}
out={'status':'GEOMETRIC_GAP_CANDIDATE_NOT_FULL_NAVIGATION','source':'sampled 500k Gaussian positions + YOLO auto table seed; no human doorway corners for detection',
     'wallPlaneDetection':{'xSearchM':[xc+.8,xc+2.3],'ySearchM':[yc-1.5,yc+2.15],'planePeakCount':int(hist[peakid]),'xPeakM':wall_x},
     'thresholds':{'lowZ':[.18,2.02],'highZ':[2.25,2.65],'lowToHighDensityRatioMax':.25,'yStepM':.05,'xSlabTestM':[.09,.13,.18]},
     'checks':checks,'auto':auto,'cautions':['Only one wall slab near semantic table was scanned; not a scene-wide discovery','Empty splat regions can reflect missing reconstruction, not guaranteed traversability',
 'R1 camera/mesh ground truth absent; no physical through-portal capsule test','Top height is 1.5th percentile of mid-gap upper points, not exact sill or clearance']}
(O/'r2_geometry_opening.json').write_text(json.dumps(out,indent=2))
# 2D occupancy image, columns y, rows z
slab=P[np.abs(P[:,0]-wall_x)<.13]
hb,yb,zb=np.histogram2d(slab[:,1],slab[:,2],bins=[np.arange(yc-1.5,yc+2.15,.05),np.arange(0,3.01,.05)])
norm=np.log1p(hb.T);norm=(norm/max(1,norm.max())*255).astype(np.uint8)
im=Image.fromarray(norm[::-1,:],mode='L').resize((700,600))
im.convert('RGB').save(O/'r2_wall_splat_occupancy.png')
print('AUTO_PORTAL_CANDIDATE',json.dumps(auto),flush=True)
