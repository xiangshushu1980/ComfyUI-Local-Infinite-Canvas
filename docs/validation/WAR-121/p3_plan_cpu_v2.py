#!/usr/bin/env python3
"""WAR-121 P3: CPU 2D A* from R2 automatically recovered geometry; capsule XY swept clearance.
Floor support from sampled Gaussian; raw R2 colliders frozen. No manual waypoints for route.
"""
import json,math,time,heapq,hashlib
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from PIL import Image,ImageDraw
SRC=Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')
OUT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123');OUT.mkdir(exist_ok=True)
T=json.loads((SRC/'r2_auto_segmentation_3d.json').read_text())['table']
D=json.loads((SRC/'r2_geometry_opening.json').read_text())['auto']
cx,cy,cz=T['centerXYZ'];dw,dh=T['dimsXY'];yaw=math.radians(T['yawPcaDeg'])
wx=D['xWallM'];ylo=D['yMinM'];yhi=D['yMaxM'];top=D['openingTopZEstimateM'];ymid=(ylo+yhi)/2
PLY=Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply')
with PLY.open('rb') as f:
 while not f.readline().startswith(b'end_header'):pass
 points=np.fromfile(f,dtype='<f4',count=500000*17).reshape(500000,17)[:,:3]
floor=points[(points[:,2]>=-.04)&(points[:,2]<=.075)]
tree=cKDTree(floor[:,:2])
grid=.10;xs=np.arange(-.8,4.71,grid);ys=np.arange(-3.0,.61,grid)
X,Y=np.meshgrid(xs,ys,indexing='ij');coords=np.column_stack((X.ravel(),Y.ravel()))
counts=tree.query_ball_point(coords,.23,return_length=True)
floorok=(counts>=18).reshape(X.shape)
def box_dist(px,py,x,y,w,h,angle=0):
 dx=px-x;dy=py-y;ca=math.cos(angle);sa=math.sin(angle)
 a=dx*ca+dy*sa;b=-dx*sa+dy*ca
 return math.hypot(max(abs(a)-w/2,0),max(abs(b)-h/2,0))
# proxies: approximate table full vertical clearance, doorway wall segments, doorframe.
wallLow=(-3.0,ylo);wallHigh=(yhi,.60)
obstacles=[
 {'name':'AutoTable_01','xyz':[cx,cy,cz],'dims':[dw,dh,.07],'yawDeg':T['yawPcaDeg'],'xyCenter':[cx,cy],'xyDims':[dw,dh],'angle':yaw,'zRange':[cz-.07,cz]},
 {'name':'WallLeft_01','xyCenter':[wx,(wallLow[0]+wallLow[1])/2],'xyDims':[.15,wallLow[1]-wallLow[0]],'angle':0.,'zRange':[0,top]},
 {'name':'WallRight_01','xyCenter':[wx,(wallHigh[0]+wallHigh[1])/2],'xyDims':[.15,wallHigh[1]-wallHigh[0]],'angle':0.,'zRange':[0,top]},
 ]
def block(pt,r,foot_z=0,height=1.70):
 px,py=pt
 for o in obstacles:
  if not (foot_z+height < o['zRange'][0] or foot_z > o['zRange'][1]):
   if box_dist(px,py,*o['xyCenter'],*o['xyDims'],o['angle']) <= r+0.14:
    return o['name']
 return None
start=np.array([wx+1.05,ymid]);end=np.array([cx-(dw/2+.85),cy])
goals={'person':{'start':start,'end':end,'radius':.28,'height':1.70},'camera':{'start':start,'end':np.array([cx-(dw/2+.60),cy+.85]),'radius':.20,'height':.40}}
results={}
def nearest_valid(target,ok,limit=.32):
 matches=np.argwhere(ok); pts=np.column_stack((xs[matches[:,0]],ys[matches[:,1]]));d=np.linalg.norm(pts-target,axis=1);at=np.argmin(d)
 if d[at]>limit:raise RuntimeError('No traversable cell near '+str(target)+' best='+str(d[at]))
 return tuple(map(int,matches[at])),float(d[at])
for typ,v in goals.items():
 t0=time.perf_counter();r=v['radius'];height=v['height']
 # camera travels at optical height 1.60m; effective sphere-like height extent 0.4 -> [1.4,1.8]
 z=0 if typ=='person' else 1.4
 blocked=np.array([block(pt,r,z,height) is not None for pt in coords]).reshape(X.shape)
 valid=floorok & ~blocked
 si,so=nearest_valid(v['start'],valid);gi,go=nearest_valid(v['end'],valid)
 dirs=[(di,dj,math.hypot(di,dj)) for di in (-1,0,1) for dj in (-1,0,1) if di or dj]
 def h(p):return math.hypot(p[0]-gi[0],p[1]-gi[1])
 q=[(h(si),0,si)];froms={};best={si:0};expanded=0
 while q:
  f,g,now=heapq.heappop(q)
  if g>best.get(now,1e20)+1e-8:continue
  expanded+=1
  if now==gi:break
  for a,b,step in dirs:
   nxt=(now[0]+a,now[1]+b)
   if not (0<=nxt[0]<len(xs) and 0<=nxt[1]<len(ys)):continue
   if not valid[nxt]:continue
   if a and b and (not valid[now[0]+a,now[1]] or not valid[now[0],now[1]+b]):continue
   # continuous XY segment clearance at middle (not only cell endpoints)
   mid=(np.array([xs[now[0]],ys[now[1]]])+np.array([xs[nxt[0]],ys[nxt[1]]]))*.5
   if block(mid,r,z,height):continue
   cost=g+step+max(0,90-counts[np.ravel_multi_index(nxt,X.shape)])/1000
   if cost<best.get(nxt,float('inf')):
    best[nxt]=cost;froms[nxt]=now;heapq.heappush(q,(cost+h(nxt),cost,nxt))
  else:continue
  break
 else:
  raise RuntimeError('A* path not found for '+typ+' start='+str(si)+' goal='+str(gi)+' valid='+str(valid.sum()))
 route=[];node=gi
 while True:
  route.append([float(xs[node[0]]),float(ys[node[1]])])
  if node==si:break
  node=froms[node]
 route.reverse()
 # line-of-sight prune only when all points and midpoints are clear, plus floor support
 def visible(a,b):
  steps=max(2,int(np.linalg.norm(np.array(a)-np.array(b))/.045)+1)
  for s in np.linspace(0,1,steps):
   pt=np.array(a)*(1-s)+np.array(b)*s
   if block(pt,r,z,height):return False
   if tree.query_ball_point(pt,.23,return_length=True)<18:return False
  return True
 smooth=[route[0]];p=0
 while p<len(route)-1:
  for e in range(len(route)-1,p,-1):
   if visible(route[p],route[e]):break
  smooth.append(route[e]);p=e
 # resample 0.035 m for continuous collision + floor check
 pts=[np.array(smooth[0])]
 for a,b in zip(smooth,smooth[1:]):
  a,b=np.array(a),np.array(b)
  count=max(1,int(np.linalg.norm(b-a)/.035)+1)
  pts.extend(a+(b-a)*s for s in np.linspace(0,1,count+1)[1:])
 pts=np.stack(pts)
 support=tree.query_ball_point(pts,.23,return_length=True)
 hits=[{'index':i,'point':p.tolist(),'object':block(p,r,z,height)} for i,p in enumerate(pts) if block(p,r,z,height)]
 # min clearance for all obstacle boundaries: signed dist minus radius+margin
 distances=np.array([[box_dist(px,py,*o['xyCenter'],*o['xyDims'],o['angle'])-r-.14 if not (z+height < o['zRange'][0] or z > o['zRange'][1]) else 999.0 for o in obstacles] for px,py in pts])
 cross=np.where((pts[:-1,0]-wx)*(pts[1:,0]-wx)<=0)[0]
 portal=[{'x':float(p[0]),'y':float(p[1])} for p in pts[cross]]
 result={'status':'PASS_PROXY_GEOMETRY' if not hits and min(support)>=18 and len(cross)>0 else 'FAIL',
 'startRequested':v['start'].tolist(),'endRequested':v['end'].tolist(),'startSnapM':so,'endSnapM':go,
 'radiusM':r,'heightM':height,'footOrOpticalZ':z,'AStarExpanded':expanded,'floorNodeFraction':float(floorok.mean()),
 'blockedCellCount':int(blocked.sum()),'waypointCount':len(smooth),'waypoints':smooth,'samples':int(len(pts)),
 'minFloorSupportSplats':int(min(support)),'medianFloorSupportSplats':float(np.median(support)),
 'minProxyClearanceM':float(distances.min()),'minClearanceByObject':dict(zip([o['name'] for o in obstacles],[None if v>900 else v for v in distances.min(axis=0).tolist()])),
 'collisionCount':len(hits),'collisionExamples':hits[:8],'doorCrossings':portal,
 'sampledPolylineXY':pts.tolist(),'processingSec':round(time.perf_counter()-t0,3),
 'assumptions':['2D floor support from existing 500k splat positions (no physics-confirmed floor mesh)',
 'Walls only in doorway local cross-section, not entire room','Table top treated as full-height occupancy for person/camera horizontal route',
 'Desk legs, chairs, sofas and unclassified interior objects NOT included in avoidance']}
 print('PLANNED',typ,json.dumps({k:vv for k,vv in result.items() if k not in ['sampledPolylineXY','assumptions']})[:1900],flush=True)
 results[typ]=result
 assert result['status']=='PASS_PROXY_GEOMETRY'
# render top-down proof, no Blender render/GPU
im=Image.new('RGB',(1100,740),(15,18,24));dr=ImageDraw.Draw(im)
def scr(p):
 return (int((p[0]-xs[0])/.10*17)+45, int((ys[-1]-p[1])/.10*17)+40)
for i in range(len(xs)):
 for j in range(len(ys)):
  x,y=scr((xs[i],ys[j]));color=(56,65,64) if floorok[i,j] else (28,28,30)
  dr.rectangle((x,y,x+16,y+16),fill=color)
  if block((xs[i],ys[j]),.28):dr.rectangle((x,y,x+16,y+16),fill=(121,64,57))
for typ,clr in [('person',(0,235,155)),('camera',(255,180,30))]:
 pts=results[typ]['sampledPolylineXY']
 dr.line([scr(p) for p in pts],fill=clr,width=4)
 for p in (pts[0],pts[-1]):
  x,y=scr(p);dr.ellipse((x-6,y-6,x+6,y+6),fill=clr)
dr.text((35,10),'WAR-121 P3 / floor gray / wall-table red / person green / camera yellow',fill='white')
im.save(OUT/'p3_path_topdown_proxy_v2.png')
artifact={'status':'PROXY_PATHS_PASS_NOT_PHYSICAL_NAVIGATION','gridStepM':grid,'floorZRangeM':[-.04,.075],
 'floorRadiusM':.23,'floorMinSampleCount':18,'safetyBufferM':.14,'wallFromAutoGeometry':D,
 'tableFromAutoYOLO':T,'obstacles':obstacles,'results':results}
(OUT/'p3_cpu_routes_v2.json').write_text(json.dumps(artifact,indent=2))
print('P3_CPU_COMPLETE',OUT/'p3_cpu_routes_v2.json',flush=True)
