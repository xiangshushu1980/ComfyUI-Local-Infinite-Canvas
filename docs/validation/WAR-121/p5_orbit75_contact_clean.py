#!/usr/bin/env python3
"""WAR121 P4: automatic 2D YOLO chair/couch contacts -> multiview clustered object candidates;
 project existing 500k Gaussian into instance masks to estimate bounded spatial extent.
 Source of truth: exact R2 7 camera poses, no manually supplied furniture coordinates.
"""
from pathlib import Path
import numpy as np,json,math
from PIL import Image
from scipy.spatial import cKDTree
R2=Path("/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123")
P4=Path("/mnt/i/BlenderAssets/Incoming/WAR121-P5-20261123")
C={k['frame']:k for k in json.loads(Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/studio11_orbit75_141f_camera.json").read_text())['frames']}
D=json.loads((P4/"p5_orbit75_yolo_instances.json").read_text())
D["results"]=[{**q,"frame":fr["frame"],"label":q["class"],"confidence":q["conf"]}
 for fr in D["res"] for q in fr["items"]]
D["modelSHA256"]=D["sourceModelSHA256"]
PLY=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply")
def rot(q):
 w,x,y,z=q
 return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
 [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
 [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def floor_ray(f,u,v,height=.012):
 cam=C[f];o=np.array(cam['loc']);r=rot(cam['quat'])
 focal=480/math.tan(cam['fov_x_rad']/2)
 d=r@np.array([(u-480)/focal,-(v-270)/focal,-1.])
 if d[2]>=-.0001:return None
 t=(height-o[2])/d[2]
 if t<0:return None
 return (o+d*t)[:2]
def proj(f,world):
 cam=C[f];r=rot(cam['quat']);q=(world-np.array(cam['loc']))@r
 depth=-q[:,2];focal=480/math.tan(cam['fov_x_rad']/2)
 return np.column_stack((480+focal*q[:,0]/depth,270-focal*q[:,1]/depth)),depth
with PLY.open('rb') as f:
 while not f.readline().startswith(b'end_header'):pass
 P=np.fromfile(f,dtype='<f4',count=500000*17).reshape(-1,17)[:,:3].copy()
floor_pts=P[(P[:,2]>=-.04)&(P[:,2]<=.075),:2]
floor_tree=cKDTree(floor_pts)
obs=[]
for det in D['results']:
 if det['label'] not in ('chair','couch'):continue
 box=det['box']
 if det['confidence']<.29 or det['maskPixels']<850 or box[3]-box[1]<45:continue
 mask=np.asarray(Image.open(P4/det['maskFile']).convert('L'))>127
 y,x=np.nonzero(mask)
 if len(y)<100:continue
 bottom=np.percentile(y,98)
 bottom_x=np.median(x[y>=bottom-9])
 foot=floor_ray(det['frame'],float(bottom_x),float(bottom))
 if foot is None:continue
 # only local room where the source Gaussian actually supplies floor samples.
 support=floor_tree.query_ball_point(foot,.23,return_length=True)
 clipped=bool(box[0]<5 or box[3]>535)
 r={**det,'contactXY':foot.tolist(),'maskFootPixel':[float(bottom_x),float(bottom)],
    'floorSupportPoints':int(support),'cropped':clipped}
 if not np.all(np.isfinite(foot)):continue
 obs.append(r)
 print("CONTACT",r['frame'],r['label'],r['instance'],f"{r['confidence']:.2f}",np.round(foot,2).tolist(),"support",support,"crop",clipped,flush=True)
# Union find same-label 2D floor estimates within .40m; duplicates in same frame reduced by top confidence later.
parent=list(range(len(obs)))
def find(i):
 while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
 return i
for i in range(len(obs)):
 for j in range(i+1,len(obs)):
  if obs[i]['label']==obs[j]['label'] and np.linalg.norm(np.array(obs[i]['contactXY'])-obs[j]['contactXY'])<.40:
   a,b=find(i),find(j)
   if a!=b:parent[b]=a
groups={}
for i,v in enumerate(obs):groups.setdefault(find(i),[]).append(v)
all_candidates=[]
for idx,g in enumerate(sorted(groups.values(),key=lambda z:-len(set(x['frame'] for x in z))),1):
 by_frame={}
 for v in g:
  if v['frame'] not in by_frame or v['confidence']>by_frame[v['frame']]['confidence']:by_frame[v['frame']]=v
 keep=list(by_frame.values())
 if len(keep)<2:continue
 xy=np.array([r['contactXY'] for r in keep]);con=np.array([r['confidence'] for r in keep])
 center=np.average(xy,axis=0,weights=con)
 spread=np.linalg.norm(xy-center,axis=1)
 sx,sy=center
 support=int(floor_tree.query_ball_point(center,.25,return_length=True))
 reliable=(len(keep)>=3 and float(np.percentile(spread,90))<.35 and support>=18)
 # 2D support restrictions keep partial sofa out of active navigation.
 if any(v["cropped"] for v in keep):
  reliable=bool(reliable and sum(not v["cropped"] for v in keep)>=3)
 info={'id':f'P5_{keep[0]["label"].title()}_Cluster_{idx:02d}',
  'class':keep[0]['label'],'frames':sorted(by_frame),'perView':keep,'centerFootXY':center.tolist(),
  'medianScore':float(np.median(con)),'xySpreadP90M':float(np.percentile(spread,90)),
  'floorSupportPoints':support,'highConfidenceGeometrySeed':reliable,
  'croppedObservations':sum(v['cropped'] for v in keep)}
 # Collect nearby Gaussian points that project into same instance masks in >=2 views.
 radial=.85 if keep[0]['label']=='chair' else 1.35
 nearby=P[(np.linalg.norm(P[:,:2]-center,axis=1)<radial)&(P[:,2]>=.08)&(P[:,2]<=1.25)]
 votes=np.zeros(len(nearby),np.int16)
 for k in keep:
  mask=np.asarray(Image.open(P4/k['maskFile']).convert('L'))>127
  pix,depth=proj(k['frame'],nearby)
  pix=np.round(pix).astype(int)
  valid=(depth>.05)&(pix[:,0]>=0)&(pix[:,0]<960)&(pix[:,1]>=0)&(pix[:,1]<540)
  ix=np.where(valid)[0];votes[ix]+=mask[pix[ix,1],pix[ix,0]]
 valid_pts=nearby[votes>=max(2,int(len(keep)*.32))]
 info['maskVotedPointsN']=int(len(valid_pts));info['volumeSearchRadiusM']=radial
 if len(valid_pts)>60:
  lo,hi=np.percentile(valid_pts,[8,92],axis=0)
  info['maskMatchedBoundsXYZ']=[lo.tolist(),hi.tolist()]
  info['maskMatchedDimensionsXYZ']=(hi-lo).tolist()
  info['maskMatchedPointMedianXYZ']=np.median(valid_pts,axis=0).tolist()
  # Dataset mixed table/chairs, evaluate uncertainty; dimensions should be plausible.
  xywidth=hi[:2]-lo[:2]
  if keep[0]['label']=='chair':
   info['highConfidenceGeometrySeed']=bool(info['highConfidenceGeometrySeed'] and
        np.min(xywidth)>.24 and np.max(xywidth)<1.25 and hi[2]>.45 and lo[2]<.7)
 else:info['highConfidenceGeometrySeed']=False
 all_candidates.append(info)
 print('CAND',info['id'],'views',len(keep),'support',support,'center',np.round(center,3).tolist(),
       'reliable',info['highConfidenceGeometrySeed'],'n3D',info['maskVotedPointsN'],
       'bbox',np.round(info.get('maskMatchedDimensionsXYZ',[0,0,0]),2).tolist(),flush=True)
report={'method':'Automatic YOLO segmentation, camera-to-floor ray, local contact clustering, multi-view 500k splat voting. No manual object XY.',
 'inputModelSha':D['modelSHA256'],'observations':obs,'candidates':all_candidates,
 'thresholds':{'confidence':.29,'maskPixels':850,'bboxMinHeightPixels':45,'clusterEpsM':.40,
 'minValidFrames':3,'floorSampleRadiusM':.25,'floorMinCount':18,'votingRequires':'>=max(2,32% of member frames)'},
 'warnings':['Visible surface Gaussian positions are not independent semantic instance point labels.',
 'A detection with clipped object or mixed table/chair overlap cannot establish full object volume.',
 'Footpoint assumes observed mask bottom is at z=0.012m; sofa crop and occlusion may violate.']}
(P4/'p5_orbit75_furniture_candidates.json').write_text(json.dumps(report,indent=2))
print('SUMMARY',len(obs),'observations',len(all_candidates),'groups',sum(v['highConfidenceGeometrySeed'] for v in all_candidates),'high confidence',flush=True)
