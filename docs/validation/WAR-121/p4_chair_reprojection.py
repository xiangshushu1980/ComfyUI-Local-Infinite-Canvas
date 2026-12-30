#!/usr/bin/env python3
"""P4 independent cuboid reprojection audit to original YOLO chair instance detections."""
import json,numpy as np,math
from pathlib import Path
from PIL import Image,ImageDraw
O=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P4-20261123')
R1=Path('/mnt/i/BlenderAssets/Incoming/WAR121-first-round-20261123')
C={x['frame']:x for x in json.load(open('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json'))['frames']}
cands=json.loads((O/'p4_multiview_furniture_candidates.json').read_text())['candidates']
p=next(q for q in cands if q['highConfidenceGeometrySeed'])
rec=json.loads((O/'p4_blender_furniture_receipt.json').read_text())
lo,hi=rec['chairBoundingRangeWorld']
v=np.array([[x,y,z] for x in (lo[0],hi[0]) for y in (lo[1],hi[1]) for z in (lo[2],hi[2])])
def rot(q):
 w,x,y,z=q
 return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
 [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
 [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def proj(f,p):
 c=C[f];m=rot(c['quat']);q=(p-np.array(c['loc']))@m
 de=-q[:,2];fx=480/math.tan(c['fov_x_rad']/2)
 return np.column_stack((480+fx*q[:,0]/de,270-fx*q[:,1]/de)),de
def box_iou(a,b):
 x0=max(a[0],b[0]);y0=max(a[1],b[1]);x1=min(a[2],b[2]);y1=min(a[3],b[3])
 inter=max(0,x1-x0)*max(0,y1-y0)
 aarea=max(0,a[2]-a[0])*max(0,a[3]-a[1])
 barea=max(0,b[2]-b[0])*max(0,b[3]-b[1])
 return inter/(aarea+barea-inter) if aarea+barea-inter>0 else 0
rows=[]
for ob in p['perView']:
 f=ob['frame'];projv,d=proj(f,v)
 assert np.all(d>0)
 box=[float(projv[:,0].min()),float(projv[:,1].min()),float(projv[:,0].max()),float(projv[:,1].max())]
 iou=box_iou(box,ob['box'])
 img=Image.open(R1/f'view_{f:04d}.jpg').convert('RGB')
 dd=ImageDraw.Draw(img);dd.rectangle(box,outline='#ff5a18',width=4)
 dd.rectangle(ob['box'],outline='#00e8f1',width=4)
 dd.text((12,16),f"P4 chair1 cube orange | YOLO bbox cyan | IoU={iou:.3f}",fill='#ff5a18')
 img.save(O/f'p4_chair1_3d_overlay_f{f:04d}.jpg',quality=87)
 rows.append({'frame':f,'yoloBBox':ob['box'],'cubeProjectedBBox':box,'boxIoU':round(float(iou),4)})
 print('PROJECT',f,'IoU',round(float(iou),3),'bbox',np.round(box).astype(int).tolist(),flush=True)
r={'method':'Project 3D world-axis aligned chair1 box into original P2 camera and compare YOLO 2D bbox, not mask IoU','rows':rows,
 'medianBBoxIoU':float(np.median([x['boxIoU'] for x in rows])),'minBBoxIoU':min(x['boxIoU'] for x in rows),
 'passPreflight':bool(np.median([x['boxIoU'] for x in rows])>=.16),
 'warning':'Even high bbox IoU is not independent geometric ground truth or proof 3D box encloses chair legs.'}
(O/'p4_chair1_reprojection_qa.json').write_text(json.dumps(r,indent=2))
print('REPROJ',r['medianBBoxIoU'],r['passPreflight'])
