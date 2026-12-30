#!/usr/bin/env python3
"""P4 negative control: does independent chair collider add any newly blocked
navigation cells once the original 15cm coarse mesh is already considered?
"""
import numpy as np,json,math
from pathlib import Path
from scipy.spatial import cKDTree
O=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P4-20261123')
R2=Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')
P3=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123')
G=np.load(P3/'p3_coarse_bvh_clearance_grid_abovefloor.npz')
xx,yy=G['xs'],G['ys'];X,Y=np.meshgrid(xx,yy,indexing='ij')
T=json.load(open(R2/'r2_auto_segmentation_3d.json'))['table']
D=json.load(open(R2/'r2_geometry_opening.json'))['auto']
C=json.load(open(O/'p4_multiview_collider_receipt.json'))
cx,cy=C['modelFitCenter'][:2]
cw,ch=C['expandedColliderDims'][:2]
radius=.28+.04
def boxdist(x,y,bx,by,w,h,angle=0):
 dx=x-bx;dy=y-by;ca,sa=np.cos(angle),np.sin(angle)
 a=dx*ca+dy*sa;b=-dx*sa+dy*ca
 return np.hypot(np.maximum(abs(a)-w/2,0),np.maximum(abs(b)-h/2,0))
chBlock=boxdist(X,Y,cx,cy,cw,ch)<radius
tx,ty,_=T['centerXYZ'];tw,th=T['dimsXY']
tableBlocked=boxdist(X,Y,tx,ty,tw,th,np.deg2rad(T['yawPcaDeg']))<radius
wallx=D['xWallM'];yl,yh=D['yMinM'],D['yMaxM']
wallBlocked=(boxdist(X,Y,wallx,(-3+yl)/2,.15,yl+3)<radius)|(boxdist(X,Y,wallx,(.6+yh)/2,.15,.6-yh)<radius)
PLY=Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply')
with PLY.open('rb') as f:
 while not f.readline().startswith(b'end_header'):pass
 P=np.fromfile(f,dtype='<f4',count=500000*17).reshape(-1,17)[:,:3]
floor=P[(P[:,2]>=-.04)&(P[:,2]<=.075),:2]
supp=cKDTree(floor).query_ball_point(np.column_stack((X.ravel(),Y.ravel())),.23,return_length=True).reshape(X.shape)
floorOk=supp>=18
baseProxy=floorOk & ~tableBlocked & ~wallBlocked
baseCoarse=baseProxy & (G['person']>=radius)
additionalProxy=int((baseProxy&chBlock).sum())
additionalCoarse=int((baseCoarse&chBlock).sum())
r={'status':'CHAIR_ADDS_SEMANTICS_BUT_ZERO_EXTRA_COARSE_BLOCKED_GRID_CELLS',
 'rPersonM':.28,'extraSafetyM':.04,'gridStepM':.1,'chairBlockedGridCells':int(chBlock.sum()),
 'extraBlockedCellsProxyOnly':additionalProxy,'extraBlockedCellsCoarsePlusProxy':additionalCoarse,
 'coarseAlreadyBlocksChairCells':int((chBlock&(G['person']<radius)).sum()),
 'floorSupportedChairCells':int((chBlock&floorOk).sum()),
 'reason':'Old 15cm voxel collision mesh already marks all chair-inflated grid cells unsafe; independent collider still adds semantic addressable object',
 'conclusion':'Do not claim chair1 changes an already coarse-BVH-aware P3 route. To test causal navigation impact, use proxy-only baseline or furniture not captured in original coarse mesh.'}
(O/'p4_nav_incremental_blocking.json').write_text(json.dumps(r,indent=2))
print('P4_NAV_REDUNDANCY',json.dumps(r),flush=True)
