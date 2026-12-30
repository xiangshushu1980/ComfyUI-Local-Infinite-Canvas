#!/usr/bin/env python3
"""WAR121 P4: check whether actual Gaussian support under table can identify solid pedestal,
rather than invent four table legs. CPU-only.
"""
from pathlib import Path
import numpy as np,json,math
from PIL import Image
from scipy.ndimage import label
R2=Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')
P4=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P4-20261123')
T=json.loads((R2/'r2_auto_segmentation_3d.json').read_text())['table']
c=np.array(T['centerXYZ']);dims=T['dimsXY'];a=math.radians(T['yawPcaDeg'])
frames={f['frame']:f for f in json.loads(Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json').read_text())['frames']}
def rot(q):
 w,x,y,z=q
 return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
 [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
 [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def project(fr,P):
 cam=frames[fr];r=rot(cam['quat']);p=(P-np.array(cam['loc']))@r
 depth=-p[:,2];fx=480/math.tan(cam['fov_x_rad']/2)
 return np.column_stack((480+fx*p[:,0]/depth,270-fx*p[:,1]/depth)),depth
PLY=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply")
with PLY.open('rb') as f:
 while not f.readline().startswith(b'end_header'):pass
 P=np.fromfile(f,dtype='<f4',count=500000*17).reshape(-1,17)[:,:3].copy()
# Own table coordinates, exclude floor and tabletop by height
du=P[:,:2]-c[:2];cs,ss=math.cos(a),math.sin(a)
u=du[:,0]*cs+du[:,1]*ss;v=-du[:,0]*ss+du[:,1]*cs
volume=(np.abs(u)<dims[0]/2-.10)&(np.abs(v)<dims[1]/2-.04)&(P[:,2]>.13)&(P[:,2]<.76)
Q=P[volume];U=u[volume];V=v[volume]
print('UNDER_TABLE_POINTS',len(Q),'rangeZ',np.percentile(Q[:,2],[10,50,90]).tolist(),flush=True)
vote=np.zeros(len(Q),dtype=np.uint8)
selection={}
for fr in (1,24,48,71,94):
 d=T if False else json.loads((R2/'yolo_cpu_detection.json').read_text())
 rec=next(x for x in d['results'] if x['frame']==fr)
 best=max([x for x in rec['detections'] if x['label']=='dining table' and x['maskPresent']],key=lambda x:x['confidence'])
 mask=np.asarray(Image.open(R2/f"yolo_table_{fr:04d}_inst{best['instance']:02d}.png").convert('L'))>127
 pixels,depth=project(fr,Q);px=np.round(pixels).astype(int)
 ok=(depth>.05)&(px[:,0]>=0)&(px[:,0]<960)&(px[:,1]>=0)&(px[:,1]<540)
 ids=np.where(ok)[0];vote[ids]+=mask[px[ids,1],px[ids,0]]
select=vote>=3
print('UNDER_TABLE_VOTED',int(select.sum()),'of',len(Q),flush=True)
U,V,Z=U[select],V[select],Q[select,2]
binsU=np.arange(-dims[0]/2,dims[0]/2+.1,.1);binsV=np.arange(-dims[1]/2,dims[1]/2+.1,.1)
H,e1,e2=np.histogram2d(U,V,bins=[binsU,binsV])
candidates=[]
for i,j in zip(*np.where(H>np.percentile(H,80))):
 candidates.append({"u":round(float((e1[i]+e1[i+1])/2),3),"v":round(float((e2[j]+e2[j+1])/2),3),"count":int(H[i,j])})
candidates.sort(key=lambda x:-x['count'])
# calculate 3D z span and centre of most dense inner support points
core=(np.abs(U)<.35)&(np.abs(V)<.3)
coreZ=Z[core];otherZ=Z[~core]
info={"method":"Pure Gaussian lower-surface points, inside YOLO table OBB, five-view table-mask vote>=3",
"input_points":int(len(Q)),"selected_points":int(len(Z)),"inner_core_points":int(core.sum()),
"inner_core_Z_quantiles":np.percentile(coreZ,[5,25,50,75,95]).tolist() if len(coreZ)>10 else None,
"outer_Z_quantiles":np.percentile(otherZ,[5,25,50,75,95]).tolist() if len(otherZ)>10 else None,
"top_bins":candidates[:20],
"status":"CANDIDATE_ONLY_NO_LEG_MESH_LABEL","note":"No proof the selected lower points are table supports rather than chair occlusion or table underside; no collider to be activated based only on this."}
(P4/'p4_table_support_inspection.json').write_text(json.dumps(info,indent=2))
print('TABLE_SUPPORT',json.dumps(info)[:3500],flush=True)
