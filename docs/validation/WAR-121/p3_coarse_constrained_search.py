#!/usr/bin/env python3
"""P3 corrective experiment: A* requiring original 15cm collision-Mesh BVH clearance, in addition to R2 semantic proxies.
Only a candidate: nearest surface is unsigned and cannot establish inside/outside or exact physics validity.
"""
import numpy as np,math,json,time,heapq
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates
from pathlib import Path
O=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123')
R=Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')
dt=json.load(open(R/'r2_auto_segmentation_3d.json'))['table']
dg=json.load(open(R/'r2_geometry_opening.json'))['auto']
grid=np.load(O/'p3_coarse_bvh_clearance_grid_abovefloor.npz')
xs=grid['xs'];ys=grid['ys'];step=float(xs[1]-xs[0])
cx,cy,z=dt['centerXYZ'];w,h=dt['dimsXY'];theta=math.radians(dt['yawPcaDeg'])
wallx=dg['xWallM'];ylo=dg['yMinM'];yhi=dg['yMaxM'];doorY=(ylo+yhi)/2
ply=Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply')
with ply.open('rb') as f:
 while not f.readline().startswith(b'end_header'):pass
 p=np.fromfile(f,dtype='<f4',count=500000*17).reshape(-1,17)[:,:3]
floor=p[(p[:,2]>=-.04)&(p[:,2]<=.075),:2]
tree=cKDTree(floor)
X,Y=np.meshgrid(xs,ys,indexing='ij')
coords=np.column_stack((X.ravel(),Y.ravel()))
support=tree.query_ball_point(coords,.23,return_length=True).reshape(X.shape)
def boxdist(pt,x,y,w,h,angle=0):
 dx=pt[0]-x;dy=pt[1]-y;ca=math.cos(angle);sa=math.sin(angle)
 a=dx*ca+dy*sa;b=-dx*sa+dy*ca
 return math.hypot(max(abs(a)-w/2,0),max(abs(b)-h/2,0))
def proxy_block(pt,r,typ):
 obs=[
 (cx,cy,w,h,theta),
 (wallx,(-3+ylo)/2,.15,ylo+3,0),
 (wallx,(.6+yhi)/2,.15,.6-yhi,0),
 (wallx,ylo-.06,.15,.12,0),
 (wallx,yhi+.06,.15,.12,0)]
 for k,(px,py,pw,ph,ang) in enumerate(obs):
  if k==0 and typ=='camera':continue # optical height above tabletop
  if boxdist(pt,px,py,pw,ph,ang)<r+.04:return True
 return False
outputs={}
for typ,rr,start,goal in [
 ('person',.28,[wallx+.4,doorY+.2],[cx-w/2-.3,cy+h/2+.7]),
 ('camera',.20,[wallx+.65,doorY+.35],[cx-.75,cy+1.0])]:
 d=grid[typ]
 valid=(support>=18)&(d>=rr+.04)
 proxy=np.array([proxy_block(x,rr,typ) for x in coords]).reshape(X.shape)
 valid &= ~proxy
 def near(pt):
  ii,jj=np.where(valid);arr=np.column_stack((xs[ii],ys[jj]))
  distance=np.linalg.norm(arr-np.array(pt),axis=1)
  k=distance.argmin()
  return (int(ii[k]),int(jj[k])),float(distance[k])
 st,ss=near(start);en,es=near(goal)
 def costheur(v):return math.hypot(v[0]-en[0],v[1]-en[1])
 q=[(costheur(st),0,st)];cost={st:0};prev={};visit=0;solved=False
 neighbors=[(i,j,math.hypot(i,j)) for i in (-1,0,1) for j in (-1,0,1) if i or j]
 while q:
  _,g,at=heapq.heappop(q)
  if g>cost[at]+1e-9:continue
  visit+=1
  if at==en:solved=True;break
  for dx,dy,length in neighbors:
   nb=(at[0]+dx,at[1]+dy)
   if not (0<=nb[0]<len(xs) and 0<=nb[1]<len(ys) and valid[nb]):continue
   if dx and dy and (not valid[at[0]+dx,at[1]] or not valid[at[0],at[1]+dy]):continue
   g2=g+length
   if g2<cost.get(nb,1e10):
    cost[nb]=g2;prev[nb]=at;heapq.heappush(q,(g2+costheur(nb),g2,nb))
  # end neighboring
 if not solved:
  outputs[typ]={'status':'NO_PATH_UNDER_COARSE_BVH','expanded':visit,'startSnap':ss,'endSnap':es,'coarseFreeGridCells':int(valid.sum())}
  print('RESULT',typ,'NO PATH',outputs[typ],flush=True)
  continue
 route=[];at=en
 while True:
  route.append([float(xs[at[0]]),float(ys[at[1]])])
  if at==st:break
  at=prev[at]
 route.reverse()
 # retain nodes to avoid unsafe smoothing, compact exactly collinear runs
 way=[route[0]]
 for idx in range(1,len(route)-1):
  a=np.array(route[idx])-np.array(route[idx-1]);b=np.array(route[idx+1])-np.array(route[idx])
  if abs(a[0]*b[1]-a[1]*b[0])>1e-7:way.append(route[idx])
 way.append(route[-1])
 samples=[np.array(route[0])]
 for aa,bb in zip(route,route[1:]):
  a=np.array(aa);b=np.array(bb)
  steps=max(1,int(np.linalg.norm(b-a)/.025)+1)
  samples.extend(a+(b-a)*t for t in np.linspace(0,1,steps+1)[1:])
 samples=np.asarray(samples)
 i=(samples[:,0]-xs[0])/step;j=(samples[:,1]-ys[0])/step
 interpolated=map_coordinates(d,[i,j],order=1,mode='nearest')
 floor_count=tree.query_ball_point(samples,.23,return_length=True)
 proxy_bad=sum(proxy_block(pt,rr,typ) for pt in samples)
 results={
  'startRequest':start,'endRequest':goal,'startSnapDistanceM':ss,'endSnapDistanceM':es,
  'validGridCount':int(valid.sum()),'expanded':visit,'totalGridPathNodes':len(route),
  'waypoints':way,'rawRoute':route,'radiusM':rr,'minBVHClearanceM':float(interpolated.min()),
  'meshCountBelowRadius':int((interpolated<rr).sum()),'meshCountBelowSafetyMargin':int((interpolated<rr+.04).sum()),
  'minFloorSupportSplats':int(min(floor_count)),'proxyBad':proxy_bad,'sampleCount':len(samples),
  'samplesXY':samples.tolist()}
 results['status']='CANDIDATE_WITH_MIDPOINT_BVH_WARNINGS' if results['meshCountBelowSafetyMargin'] or results['proxyBad'] else 'PASS_COARSE_BVH_GRID_CANDIDATE'
 outputs[typ]=results
 print('RESULT',typ,json.dumps({k:v for k,v in results.items() if k not in ['samplesXY','rawRoute','waypoints']})[:1000],flush=True)
(O/'p3_coarse_constrained_routes.json').write_text(json.dumps({'experiment':'coarse 15cm mesh BVH occupancy + Gaussian floor + AutoTable/door proxies','results':outputs,'limitation':'unsigned BVH nearest-surface, low z=floor excluded'},indent=2))
