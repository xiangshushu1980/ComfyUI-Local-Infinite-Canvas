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
# same complexity and identical bounds, with fixed random seeds for reproducibility.
fits={}
for name,lam in (("A_mask_only",0),("B_mask_plus_DA3",4.0)):
    def objective(p):return silhouette_loss(p)+lam*anchor_loss(p)
    opts=differential_evolution(objective,bounds,seed=101,maxiter=60,popsize=7,
                              tol=.002,polish=False,workers=1,updating="immediate")
    # Include previous conditional fit as a seed, without using its result as ground truth.
    from scipy.optimize import minimize
    best=opts.x
    polish=minimize(objective,best,method="Powell",bounds=bounds,
                    options={"maxiter":70,"xtol":.0002,"ftol":.0001})
    if polish.success and objective(polish.x)<objective(best):best=polish.x
    r=raster(best);v=r*valid
    iou=float(np.count_nonzero((v==1)&(target==1))/max(np.count_nonzero((v==1)|(target==1)),1))
    dist=np.linalg.norm(predict_anchors(best)-anchors,axis=1)
    # no true metric scale; dimensions below are relative DA3 units of assumed model.
    x,y,yaw,scale=best
    fits[name]={"pose":{"floorFrameXYZRelative":[float(x),float(y),0.],
                "yawDeg":float(np.degrees(yaw)),
                "proxyScaleRelativeUnitsPerAssumedMeter":float(scale),
                "chairDimensionsAssumed":list(map(float,[.53*scale,.52*scale,1.045*scale]))},
           "YOLOVisibleMaskIoU":iou,"silhouetteLoss":float(silhouette_loss(best)),
           "DA3AnchorRMSERelativeUnits":float(np.sqrt(np.mean(dist**2))),
           "DA3AnchorDistancesRelativeUnits":dist.tolist(),
           "objective":float(objective(best)),"optimizer":{"differentialEvoNfev":int(opts.nfev)},
           "params":best.tolist()}
# Image contact sheet: original with YOLO outline and rendered proxy mask; no claim that a 3D photo exists.
src=np.asarray(Image.open(SRC).convert("RGB"))
def save_overlay(key,record):
    p=np.array(record["params"])
    r=raster(p,highres=True)
    paint=src.astype(np.float32).copy()
    # yellow = YOLO mask contour; proxy = blue-green mask; original still visible beneath.
    col=np.array([0,194,232]) if key.startswith("A") else np.array([233,66,192])
    paint[r>0]=.48*paint[r>0]+.52*col
    contours,_=cv2.findContours(mask.copy(),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    pic=np.uint8(np.clip(paint,0,255))
    cv2.drawContours(pic,contours,-1,(255,232,22),2)
    im=Image.fromarray(pic)
    draw=ImageDraw.Draw(im)
    draw.rectangle((4,4,500,32),fill=(15,15,15))
    draw.text((10,10),key+"  IoU "+format(record["YOLOVisibleMaskIoU"],".3f")+"  yaw "+
              format(record["pose"]["yawDeg"],".1f")+" deg",fill=(255,255,255))
    im.save(H/(key+"_overlay.png"))
for k,v in fits.items():save_overlay(k,v)
a=Image.open(H/"A_mask_only_overlay.png")
b=Image.open(H/"B_mask_plus_DA3_overlay.png")
out=Image.new("RGB",(W*2,H0+38),(25,25,25))
out.paste(a,(0,38));out.paste(b,(W,38))
dr=ImageDraw.Draw(out);dr.text((12,12),"A: image mask only | yellow: YOLO contour",fill="white")
dr.text((W+12,12),"B: image mask + DA3 local back anchors",fill="white")
out.save(H/"A_vs_B_original_camera.png")
repro={"status":"SINGLE_CHAIR_MASK_VS_MASK_PLUS_DA3_FIT",
 "source":"WAR-96 012 Qwen source / DA3 GLB / WAR-101 S7 YOLO11m / S3 frozen local anchors",
 "inputSHA256":{"QwenSource":hashlib.sha256(SRC.read_bytes()).hexdigest(),
               "DA3GLB":hashlib.sha256(GLB.read_bytes()).hexdigest(),
               "YOLOmask":hashlib.sha256((S7/item["maskFile"]).read_bytes()).hexdigest()},
 "chairSelected":"front-left YOLO chair_01 confidence 0.9583",
 "frozenProxyDimsMetersAssumed":{"width":.53,"depth":.52,"height":1.045},
 "floorPlaneDA3":{"normal":n.tolist(),"offset":offset,"origin":origin.tolist(),
                 "frameBasis":basis.tolist()},
 "cameraDA3":{k:float(J["da3SelfCameraFit"][k]) for k in ("fx","fy","cx","cy")},
 "occlusionHandling":"YOLO dining_table mask excluded from silhouette scoring; source image crop",
 "DA3Anchors":{"names":obs_names,"groundFrameXYZ":anchors.tolist(),"modelLocalProxyPoints":model_anchor.tolist(),
               "warning":"manual local sampled DA3 anchors, not true object keypoint GT"},
 "fits":fits,"wallTimeSec":round(time.perf_counter()-t0,2),
 "disclaimer":["2D mask silhouette match does not validate true pose or 3D metric size",
               "one rendered viewpoint, no 3D GT, unknown full chair occlusion",
               "A uses mask geometry but floor/camera from DA3 for consistent common coordinates",
               "B uses same mask plus frozen DA3 3D local anchors; improvement in anchor error is not independent GT",
               "low polygon proxy shape is designed manually, not inferred from true 3D"]}
result=H/"result.json";assert not result.exists();result.write_text(json.dumps(repro,ensure_ascii=False,indent=2)+"\n")
print("WAR101_S9_RESULT",json.dumps({k:{"IoU":v["YOLOVisibleMaskIoU"],
     "anchorRMSE":v["DA3AnchorRMSERelativeUnits"],"pose":v["pose"]} for k,v in fits.items()},ensure_ascii=False),flush=True)
print("elapsed",repro["wallTimeSec"],flush=True)
