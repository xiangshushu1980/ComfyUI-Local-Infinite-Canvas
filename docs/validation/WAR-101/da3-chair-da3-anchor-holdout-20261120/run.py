#!/usr/bin/env python3
"""WAR-101 S9: single front-left chair, YOLO silhouette only vs YOLO + DA3 local anchors.
CPU, frozen assets only; no DA3/YOLO inference or GPU. No GT 3D implied.
"""
import json,hashlib,time,math
from pathlib import Path
import numpy as np,cv2
from scipy.optimize import differential_evolution
from PIL import Image,ImageDraw
H=Path(__file__).resolve().parent; ROOT=H.parents[3]
S7=ROOT/"docs/validation/WAR-101/da3-yolo-modelscope-segmentation-20261120/yolo11m-seg"
S3=ROOT/"docs/validation/WAR-101/da3-chair-mask-pose-cpu-20261120"
SRC=ROOT/"docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png"
GLB=ROOT/"docs/validation/WAR-96/experiment-012-dining-props/da3_run_01/surface.glb"
D=json.loads((S7/"result.json").read_text()); J=json.loads((S3/"result.json").read_text())
item=next(i for i in D["detections"] if i.get("index")==1 and i.get("className")=="chair")
assert item["maskFile"]=="chair_01.png" and D["size"]==[1024,576]
from PIL import Image as PI
mask=(np.asarray(PI.open(S7/item["maskFile"]).convert("L"))>127).astype(np.uint8)
table=next(i for i in D["detections"] if i.get("className")=="dining table")
tablemask=(np.asarray(PI.open(S7/table["maskFile"]).convert("L"))>127).astype(np.uint8)
W,H0=1024,576;factor=2;w,h=W//factor,H0//factor
T=cv2.resize(mask,(w,h),interpolation=cv2.INTER_NEAREST)
OCC=cv2.resize(tablemask,(w,h),interpolation=cv2.INTER_NEAREST)
# Exclude identified tabletop from silhouette matching; missing backside is not penalized.
valid=(1-OCC).astype(np.uint8)
target=T*valid
floor=J["floorPlane"];n=np.asarray(floor["normalDA3"],float);n/=np.linalg.norm(n)
offset=float(floor["offset"]);origin=-offset*n
e1=np.array([1.,0.,0.]);e1=e1-n*(e1@n);e1/=np.linalg.norm(e1)
e2=np.cross(n,e1);basis=np.array([e1,e2,n])
def ground(p): return (np.asarray(p)-origin)@basis.T
def camera(p): return np.asarray(p)@basis+origin
fx,fy,cx,cy=(J["da3SelfCameraFit"][k] for k in ("fx","fy","cx","cy"))
def projection(P):
    P=np.asarray(P);z=-P[...,2]
    if np.any(z<=.015):return None
    return np.stack([fx*P[...,0]/z+cx, -fy*P[...,1]/z+cy],axis=-1)
# Explicit rule-based chair prior; wooden slatted back rather than old solid slab.
# dimensions are assumed proxy meters, NOT recovered metric from DA3.
boxes=[]
def box(name,center,size):boxes.append((name,np.array(center,float),np.array(size,float)))
box("seat",(0,0,.455),(.48,.48,.075))
for x in (-.175,.175):
  for y in (-.18,.18):box("leg_"+str(x)+"_"+str(y),(x,y,.21),(.045,.045,.42))
for x in (-.225,.225):
  box("back_post_"+str(x),(x,-.257,.735),(.045,.058,.56))
box("top_back_rail",(0,-.258,1.01),(.53,.065,.07))
box("bottom_back_rail",(0,-.258,.64),(.47,.044,.046))
for x in (-.11,0,.11):
  box("back_slat_"+str(x),(x,-.258,.83),(.037,.042,.33))
cube_signs=np.array([[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],
                     [-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],float)
vertices=np.array([c+cube_signs*s/2 for _,c,s in boxes])
names=[v[0] for v in boxes]
parts={k:i for i,k in enumerate(names)}
obs_names=["near_rail","near_post_left","near_post_right"]
anchors=np.array([ground(J["parts"][nm]["medianDA3"]) for nm in obs_names])
model_anchor=np.array([[0,-.258,1.01],[-.225,-.257,.755],[.225,-.257,.755]])
prior=json.loads((S3/"proxy-pose-result.json").read_text())["B"]["pose"]
# Search ground XY, yaw, uniform length scale. Camera calibrated ONLY to DA3 GLB.
def xyz(params):
    x,y,yaw,s=params;c=np.cos(yaw);sn=np.sin(yaw)
    M=np.array([[c,-sn,0],[sn,c,0],[0,0,1.]])
    transformed=(vertices*s)@M.T+np.array([x,y,0.])
    return camera(transformed.reshape(-1,3)).reshape(len(boxes),8,3)
def predict_anchors(params):
    x,y,yaw,s=params;c=np.cos(yaw);sn=np.sin(yaw)
    M=np.array([[c,-sn,0],[sn,c,0],[0,0,1.]])
    return (model_anchor*s)@M.T+np.array([x,y,0])
def raster(params,highres=False):
    pts=projection(xyz(params).reshape(-1,3))
    if pts is None: return None
    shape=(H0,W) if highres else (h,w)
    out=np.zeros(shape,np.uint8)
    pts=pts.reshape(len(boxes),8,2)
    k=1 if highres else factor
    for c in pts:
        points=np.rint(c/k).astype(np.int32)
        if np.max(np.abs(points))>100000:return None
        hull=cv2.convexHull(points)
        cv2.fillConvexPoly(out,hull,1)
    return out
def silhouette_loss(p):
    r=raster(p)
    if r is None:return 3.
    view=r*valid; intersection=np.count_nonzero((view==1)&(target==1))
    union=np.count_nonzero((view==1)|(target==1))
    if union==0:return 3.
    iou=intersection/union
    yp,xp=np.nonzero(view);yt,xt=np.nonzero(target)
    if len(xp)==0:return 3.
    center_err=np.linalg.norm([float(xp.mean()-xt.mean())/w,float(yp.mean()-yt.mean())/h])
    # Soft size/center regularizer discourages exploiting occlusion alone.
    return 1-iou+.5*center_err
def anchor_loss(p):
    v=predict_anchors(p)-anchors
    # scale: typical chair span ~0.3 DA3-relative units; robust against bad seat depth.
    dist=np.linalg.norm(v,axis=1)
    delta=.05
    huber=np.where(dist<delta,dist**2/(2*delta),dist-delta/2)
    return float(np.mean(huber))
seed=np.array([float(v) for v in prior["rootDA3FloorFrame"][:2]]
              +[math.radians(float(prior["yawDegInDA3FloorFrame"])),
                 float(prior["uniformScaleInDA3RelativeUnitsPerProxyMeter"])])
bounds=[(-.7,.35),(.1,1.2),(-np.pi,np.pi),(.22,.70)]
t0=time.perf_counter()

from scipy.optimize import minimize
saved=json.loads((ROOT/"docs/validation/WAR-101/da3-chair-yolo-spatial-pose-20261120/result.json").read_text())
base={k:v for k,v in saved["fits"].items()}
exp={}
for hold in range(3):
    support=[i for i in range(3) if i!=hold]
    def objective(p):
        d=np.linalg.norm(predict_anchors(p)[support]-anchors[support],axis=1)
        delta=.05
        huber=np.where(d<delta,d*d/(2*delta),d-delta/2)
        return silhouette_loss(p)+4*float(np.mean(huber))
    from scipy.optimize import differential_evolution
    opt=differential_evolution(objective,bounds,seed=110+hold,maxiter=60,popsize=7,tol=.002,polish=False)
    best=opt.x
    for point in [best,np.array(base["A_mask_only"]["params"]),np.array(base["B_mask_plus_DA3"]["params"])]:
        sol=minimize(objective,point,method="Powell",bounds=bounds,options={"maxiter":70,"xtol":.0002,"ftol":.0001})
        if objective(sol.x)<objective(best):best=sol.x
    d=np.linalg.norm(predict_anchors(best)-anchors,axis=1)
    rendered=raster(best)
    visible=rendered*valid
    iou=float(np.count_nonzero((visible==1)&(target==1))/max(np.count_nonzero((visible==1)|(target==1)),1))
    exp[obs_names[hold]]={"supportAnchorNames":[obs_names[i] for i in support],
        "holdoutDistanceRelative":float(d[hold]),"supportDistancesRelative":[float(d[i]) for i in support],
        "allAnchorDistancesRelative":d.tolist(),"YOLOMaskIoU":iou,
        "xyRelative":list(map(float,best[:2])),"yawDeg":float(np.rad2deg(best[2])),"scaleRelativePerAssumedMeter":float(best[3])}
    print("HOLDOUT",obs_names[hold],exp[obs_names[hold]],flush=True)
out={"status":"S11_LEAVE_ONE_DA3_ANCHOR_OUT_DIAGNOSTIC","scope":"same front-left chair and frozen 2D mask, same camera+floor+proxy; three local DA3 hand-selected back anchors. Not 3D GT.",
     "fullAnchorFit":{k:{"IoU":v["YOLOVisibleMaskIoU"],"anchorRMSE":v["DA3AnchorRMSERelativeUnits"],"xyRelative":v["pose"]["floorFrameXYZRelative"][:2],"yawDeg":v["pose"]["yawDeg"],"scale":v["pose"]["proxyScaleRelativeUnitsPerAssumedMeter"]} for k,v in base.items()},
     "holdoutTests":exp,"note":"holdout DA3 points were not used in each fit but originate from same noisy GLB and are NOT independent geometry ground truth"}
path=H/"result.json"
assert not path.exists()
path.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print("S11_DONE",str(path),flush=True)
