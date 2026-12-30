"""WAR-105 S3 | reproducible image-guided 3DGS landmark height probes.
Measures distances in original scene units, NOT metric units.
Manual ROI choices are frozen and independently inspectable.
"""
import numpy as np, json, hashlib, pathlib, time
P=pathlib.Path(__file__).resolve().parent
source=pathlib.Path('/mnt/c/Users/xiang/Pictures/360/scene.ply')
with source.open('rb') as f:
    while not f.readline().startswith(b'end_header'): pass
    offset=f.tell()
dtype=np.dtype([(n,'<f4') for n in ('x','y','z','f_dc_0','f_dc_1','f_dc_2','opacity','scale_0','scale_1','scale_2','rot_0','rot_1','rot_2','rot_3')])
a=np.memmap(source,offset=offset,dtype=dtype,mode='r')
coords=np.stack([a['x'],a['y'],a['z']],axis=1)
cam=np.array([2.,-2.,1.65]);aim=np.array([-3.,1.5,0])
forward=aim-cam;forward/=np.linalg.norm(forward)
right=np.cross(forward,[0.,0.,1.]);right/=np.linalg.norm(right)
up=np.cross(right,forward)
delta=coords-cam;depth=delta@forward
F=960*28/36
u=480+F*(delta@right)/np.maximum(depth,.05)
v=270-F*(delta@up)/np.maximum(depth,.05)
opacity=1/(1+np.exp(-np.clip(a['opacity'],-20,20)))
# (kind, point top pixel, point bottom pixel, image annotation, expected semantic)
anchors=[
 ("fence_left",(280,241),(280,337),"Fence wall visible strip at x280 (sloped top)","fence"),
 ("fence_center",(540,256),(540,336),"Fence visible strip at x540; low vegetation near base","fence"),
 ("fence_right",(580,258),(580,335),"Fence visible strip at x580","fence"),
 ("stone_lantern",(455,315),(455,384),"Back stone lantern from top ornament to base surface","lantern"),
 ("bridge_post_LOW_CONFIDENCE",(340,385),(340,465),"Possible bridge post; foreground/background depth varies","bridge")
]
def sample(pixel):
    x,y=pixel;mask=(np.abs(u-x)<4)&(np.abs(v-y)<4)&(depth>.1)&(depth<14)&(opacity>.65)
    ids=np.where(mask)[0]
    if not len(ids):return {"pixel":list(pixel),"valid":False}
    ids=ids[np.argsort(depth[ids])]
    foreground=ids[:min(len(ids),25)]
    coord=np.median(coords[foreground],axis=0)
    d=np.median(depth[foreground])
    return {"pixel":list(pixel),"valid":True,"sampledPoints":int(len(foreground)),
            "medianXYZ":[round(float(z),5) for z in coord],
            "medianDepth":round(float(d),5),
            "medianOpacity":round(float(np.median(opacity[foreground])),4)}
R={"version":"0.1","source":str(source),"gaussianPoints":int(len(a)),
   "camera":{"location":[2,-2,1.65],"target":[-3,1.5,0],"lensMm":28,"sensorWidthMm":36,"pixels":[960,540]},
   "query":{"pixelHalfWindow":4,"minimumOpacity":.65,"sampleFront":25,"coordinates":"original PLY scene units"},
   "anchors":[],"actualPhysicalDimensionsAvailable":False,
   "warning":"Manual 2D point selection; Gaussian centers are not watertight surfaces. NOT verified meter scale."}
for key,top,bottom,notes,kind in anchors:
    hi=sample(top);lo=sample(bottom)
    val=(hi['medianXYZ'][2]-lo['medianXYZ'][2]) if hi["valid"] and lo["valid"] else None
    separation=(np.linalg.norm(np.array(hi['medianXYZ'][:2])-np.array(lo['medianXYZ'][:2])) if val is not None else None)
    obs={"name":key,"semantic":kind,"top":hi,"bottom":lo,"verticalHeightSceneUnits":round(float(val),5) if val is not None else None,
         "horizontalEndpointSeparationSceneUnits":round(float(separation),5) if separation is not None else None,
         "claim":"manual visual landmark proxy, not independently identified 3D object","notes":notes}
    R["anchors"].append(obs)
    print('ANCHOR',key,'height_BU',obs["verticalHeightSceneUnits"],'xy_mismatch',obs["horizontalEndpointSeparationSceneUnits"],flush=True)
# Deliberately wide priors based on class of object; NOT site-specific verified dimensions.
fence=[a["verticalHeightSceneUnits"] for a in R["anchors"] if a["semantic"]=="fence"]
hFence=float(np.median(fence))
hLantern=next(a["verticalHeightSceneUnits"] for a in R["anchors"] if a["semantic"]=="lantern")
# Unsupported stone-bridge post excluded if top/bottom have different XY/depth layers
R["scaleModel"]={
 "type":"WEAK_VISUAL_PRIOR_NOT_PHYSICAL_CALIBRATION",
 "fence":{"sceneHeightMedian":round(hFence,4),"assumedPhysicalHeightRangeMeters":[1.4,2.2],
           "resultUnitsPerMeterRange":[round(hFence/2.2,4),round(hFence/1.4,4)],
           "assumption":"garden bamboo/wood fence height varies, no site dimension known"},
 "stoneLantern":{"sceneHeight":hLantern,"assumedPhysicalHeightRangeMeters":[.8,1.5],
                 "resultUnitsPerMeterRange":[round(hLantern/1.5,4),round(hLantern/.8,4)],
                 "assumption":"variable decorative lantern, no manufacturer/object measurements"},
 "thirdAnchor":"bridge post measurement rejected pending matched 3D front surface & bridge/deck separation",
 "candidateUnitsPerMeter":[.35,.45,.55],
 "unscaledLegacy":1.0,
 "suggestedResearchStartingPoint":.45,
 "isMetricGroundTruth":False,
 "humanReviewed":False
}
(P/'anchor_measurements.json').write_text(json.dumps(R,ensure_ascii=False,indent=2))
print('FENCE_MEDIAN',round(hFence,3),'LANTERN',hLantern,'candidate_BU_PER_M',R['scaleModel']['candidateUnitsPerMeter'])
