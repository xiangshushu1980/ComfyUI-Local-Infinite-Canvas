"""Four tabletop props: A=2D masks+DA3 common table/camera, B=add per-object DA3 visible-face height.
No metric GT, CPU only; output parameter evidence and outlines.
"""
import json,math,hashlib
from pathlib import Path
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont
from scipy.optimize import minimize_scalar
H=Path(__file__).resolve().parent;ROOT=H.parents[3]
IN=json.loads((H/"inspect-result.json").read_text())
SOURCE=ROOT/"docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png"
W,H0=1024,576
n=np.asarray(IN["tablePlane"]["normal"],float);P=np.asarray(IN["tablePlane"]["point"],float)
e1=np.array([1.,0,0]);e1-=n*(n@e1);e1/=np.linalg.norm(e1)
e2=np.cross(n,e1);e2/=np.linalg.norm(e2)
basis=np.array([e1,e2,n])
fx,fy,cx,cy=718.20271666,719.297542956,512.500971,288.50174
def ray(points):
 p=np.asarray(points,dtype=float)
 return np.stack([(p[...,0]-cx)/fx,-(p[...,1]-cy)/fy,-np.ones(p.shape[:-1])],axis=-1)
def planar(points):
 rays=ray(points);den=np.einsum("...j,j->...",rays,n)
 depth=(n@P)/den
 return depth[...,None]*rays
def proj(points):
 q=np.asarray(points)
 dep=-q[...,2]
 return np.stack([fx*q[...,0]/dep+cx,-fy*q[...,1]/dep+cy],axis=-1)
def local(point):return (np.asarray(point)-P)@basis.T
def world(local_point):return np.asarray(local_point)@basis+P
rng=np.random.default_rng(101)
masks={nm:np.asarray(Image.open(H/(nm+"_candidate_mask.png")).convert("L"))>127
       for nm in ("napkin","plate","fork","cup")}
properties={}
draw_pics={}
for name, mask in masks.items():
  xys=np.column_stack(np.nonzero(mask))[:,::-1]
  if len(xys)>9000:xys=xys[rng.choice(len(xys),9000,replace=False)]
  if name=="cup":
     allpts=np.column_stack(np.nonzero(mask))[:,::-1]
     bottom=allpts[allpts[:,1]>=np.quantile(allpts[:,1],.94)]
     xy2=(np.mean(bottom[:,0]),np.mean(bottom[:,1]))
  else:xy2=np.mean(xys,axis=0)
  center_xyz=planar(xy2);centerlocal=local(center_xyz)
  foot=local(planar(xys))[:,:2]
  # Orient elongated fork/napkin by principal axes, plate/cup use table-local axes.
  if name in ("fork","napkin"):
     cov=np.cov(foot.T);evalues,evectors=np.linalg.eigh(cov)
     principal=evectors[:,np.argmax(evalues)]
     theta=math.atan2(principal[1],principal[0])
  else:theta=0.
  cc,ss=math.cos(theta),math.sin(theta)
  rotation=np.array([[cc,-ss],[ss,cc]])
  off=(foot-centerlocal[:2])@rotation
  dims=np.quantile(off,[.02,.98],axis=0)
  sizes=dims[1]-dims[0]
  # keep robust oriented center from footprint bounds but retain image pixel centroid for reference
  delta=np.mean(dims,axis=0)
  centerlocal[:2]+=delta@rotation.T
  if name=="cup":
      # Mask includes entire glass profile; tabletop base footprint is only bottom cross-section.
      whole=np.column_stack(np.nonzero(mask))[:,::-1]
      bottom=whole[whole[:,1]>=np.quantile(whole[:,1],.94)]
      width_px=float(np.quantile(whole[:,0],.99)-np.quantile(whole[:,0],.01))
      pbase=np.array(xy2)
      # backproject pixel width at estimated table base
      a=local(planar([pbase+[-width_px*.38,0],pbase+[width_px*.38,0]]))
      rad=float(np.linalg.norm(a[1,:2]-a[0,:2])/2)
      sizes=np.array([2*rad,2*rad])
      upper=whole[whole[:,1]<=np.quantile(whole[:,1],.015)]
      pt_u=np.array([np.mean(upper[:,0]),np.mean(upper[:,1])])
      # camera silhouette estimates height independently of DA3 object depth; use image top/base.
      f=lambda h:float(np.linalg.norm(proj(world([*centerlocal[:2],h]))-pt_u))
      opt=minimize_scalar(f,bounds=(0,.19),method="bounded")
      height_A=float(opt.x)
  else:
      # 2D-only has explicit minimal prior thickness; not inferred real-world size.
      height_A={"napkin":.002,"plate":.004,"fork":.001}[name]
  q=IN["objects"][name]["planeSignedHeightDistributionRelativeUnits"]
  # B uses observed local DA3 90th-percentile height relative to fitted table,
  # with no image-fitting after adding depth.
  height_B=float(np.clip(q[4],0,.20))
  poses={}
  for mode,hh in (("A_2D_on_table",height_A),("B_plus_DA3",height_B)):
    poses[mode]={"centerTableXY":[float(z) for z in centerlocal[:2]],"yawRad":float(theta),
      "dimensionsXYTableRelative":[float(z) for z in sizes],"heightDA3Relative":float(hh),
      "centerWorldDA3":world([*centerlocal[:2],0]).tolist()}
  properties[name]={"label":name,"maskSource":IN["objects"][name]["maskKind"],
     "maskPixels":int(mask.sum()),"maskPixelCentroid":np.mean(xys,axis=0).tolist(),
     "DA3VisibleSurfaceSignedHeightP10P50P90":[q[0],q[2],q[4]],
     "poses":poses,"A_heightMethod":"2D cup top pixel alignment" if name=="cup" else "type-specific minimal thickness prior",
     "B_heightMethod":"DA3 visible surface 90th percentile; not true physical max height"}
  if name=="cup":
      properties[name]["A_imageCupTopResidualPixels"]=f(height_A)
      properties[name]["B_imageCupTopResidualPixels"]=f(height_B)
  print(name,"XY footprint",np.round(sizes,4), "A height",round(height_A,4),"B height",round(height_B,4),
        "cup top px error" if name=="cup" else "",round(f(height_A),1) if name=="cup" else "")
out={"status":"A_B_TABLETOP_PROXY_PARAMETERS_DONE","source":IN["sourceGLBSHA"],
    "sharedBaseline":"same DA3 self-camera and DA3-derived tabletop plane in BOTH A and B",
    "A":"2D image mask footprints backprojected onto table plane, cup height inferred from 2D top/base; other 3 thicknesses assumed",
    "B":"keep identical 2D footprint location/dimensions/yaw, replace vertical surface height with per-object DA3 sample p90",
    "tablePlane":IN["tablePlane"],"frame":{"origin":P.tolist(),"rowBasis":basis.tolist()},
    "objects":properties,
    "limits":["Cannot claim 3D accuracy without 3D GT","Not pure non-DA3 baseline: A uses DA3-derived common plane/camera",
              "Object masks are manually outlined; cup and fork bounded by existing YOLO detections",
              "DA3 local height p90 is not mesh envelope or physical thickness",
              "Comparison isolates added per-object DA3 height; cannot test added benefit to XY or yaw"]}
f=H/"compare-result.json";assert not f.exists();f.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print("COMPARISON DONE",f)
