#!/usr/bin/env python3
"""WAR-126 R2e SAM2.1 Tiny Florence bbox->model mask, standalone GPU.
Requires Hive Resource lease ID from wrapper. NO historical human 3D anchor,
no R2c seeded mask, no SAM2 video tracking, no modifying ComfyUI services.
"""
import os
if not os.environ.get("WAR126_HIVE_LEASE_ID"):
    raise RuntimeError("Must acquire Hive gpu:0 lease before SAM2 infer")
os.environ["HF_HUB_OFFLINE"]="1"
os.environ["TRANSFORMERS_OFFLINE"]="1"
os.environ["CUDA_VISIBLE_DEVICES"]="0"
import json,hashlib,time,argparse,collections
from pathlib import Path
import torch,numpy as np
from PIL import Image
from sam2.build_sam import build_sam2
from sam2.sam2_image_predictor import SAM2ImagePredictor
parser=argparse.ArgumentParser()
parser.add_argument("--probe",action="store_true")
args=parser.parse_args()
torch.set_num_threads(8)
assert torch.cuda.is_available(),"CUDA not available"
ROOT=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")
BASE=Path("/home/sean/.cache/war126-sam2")
CHECKPOINT=BASE/"weights/sam2.1_hiera_tiny.pt"
REF=ROOT/"r2d-anchorless-2d-mask-qa.json"
assert CHECKPOINT.stat().st_size==156008466
checkpointSHA="7402e0d864fa82708a20fbd15bc84245c2f26dff0eb43a4b5b93452deb34be69"
assert hashlib.sha256(CHECKPOINT.read_bytes()).hexdigest()==checkpointSHA,"checkpoint changed"
raw=json.loads(REF.read_text())["candidates"]
assert len(raw)==44
raw=sorted(raw,key=lambda r:(r["shot"],r["frame"],r["label"],r["observationId"]))
if args.probe:
    raw=[x for x in raw if x["shot"]=="A_push" and x["frame"]==1][:3]
outBase=ROOT/("r2e-sam2-probe-masks" if args.probe else "r2e-sam2-masks")
outBase.mkdir(exist_ok=True)
start=time.perf_counter()
model=build_sam2("configs/sam2.1/sam2.1_hiera_t.yaml",str(CHECKPOINT),device="cuda:0",mode="eval")
predictor=SAM2ImagePredictor(model)
torch.cuda.synchronize()
loading=round(time.perf_counter()-start,3)
print("SAM2_MODEL_READY","load_s",loading,"GPU",torch.cuda.get_device_name(0),flush=True)
byframe=collections.defaultdict(list)
for row in raw:byframe[(row["shot"],row["frame"])].append(row)
result=[]
with torch.inference_mode():
 for (shot,frame),observations in sorted(byframe.items()):
    imagePath=Path(observations[0]["sourcePng"])
    assert imagePath.is_file()
    originalBytes=imagePath.read_bytes()
    imageSHA=hashlib.sha256(originalBytes).hexdigest()
    assert all(x["sourceImageSha256"]==imageSHA for x in observations)
    img=Image.open(imagePath).convert("RGB")
    imageArray=np.asarray(img)
    assert img.size==(960,540)
    s=time.perf_counter()
    predictor.set_image(imageArray)
    torch.cuda.synchronize()
    embeddingSeconds=time.perf_counter()-s
    print("SAM2_EMBEDDED",shot,frame,round(embeddingSeconds,3),"boxes",len(observations),flush=True)
    for row in observations:
       bb=np.asarray(row["bbox"],dtype=np.float32)
       assert np.all(np.isfinite(bb))
       bb[0::2]=np.clip(bb[0::2],0,959)
       bb[1::2]=np.clip(bb[1::2],0,539)
       t=time.perf_counter()
       masks,qualities,_=predictor.predict(box=bb,multimask_output=False)
       torch.cuda.synchronize()
       seg=(masks[0]>0).astype(np.uint8)
       assert seg.shape==(540,960)
       pixelCount=int(seg.sum())
       qual=float(qualities[0])
       name=row["observationId"]
       maskP=outBase/(name+".png")
       binP=outBase/(name+".bin")
       Image.fromarray(seg*255).save(maskP)
       (seg*255).tofile(binP)
       boxArea=max(1,float((bb[2]-bb[0])*(bb[3]-bb[1])))
       x0,y0,x1,y1=map(int,bb)
       outsidePixels=int(pixelCount-seg[y0:y1+1,x0:x1+1].sum())
       safe=bool(pixelCount>=25 and qual>=0.5 and pixelCount<(540*960*.8))
       r={
        "observationId":name,"shot":shot,"frame":frame,"cameraKey":f"{shot}:{frame}",
        "label":row["label"],"inputBBox":bb.astype(float).tolist(),
        "sourcePng":str(imagePath),"sourceImageSHA256":imageSHA,
        "originalR2dGrabcutStatus":row["status"],
        "maskMethod":"SAM2.1 Tiny image model with Florence2 BBox, no points",
        "humanAnchorUsed":False,"pixelCount":pixelCount,
        "modelPredictedIoU":round(qual,6),
        "predictedIoUIsNotGroundTruth":True,
        "maskPixelsVsBBoxArea":round(pixelCount/boxArea,4),
        "outsideOriginalBBoxPixels":outsidePixels,
        "maskPng":str(maskP),"maskBinary":str(binP),
        "maskSHA256":hashlib.sha256(maskP.read_bytes()).hexdigest(),
        "eligibleForExploratoryLift":safe,
        "validForPhysicalGeometry":False,"colliderCertified":False,
        "bboxInferenceSeconds":round(time.perf_counter()-t,4)
       }
       result.append(r)
       print("SAM2_MASK",name,pixelCount,"prediou",round(qual,3),"explore",safe,flush=True)
torch.cuda.synchronize()
out={
 "stage":"WAR126 R2e SAM2.1 Tiny true fine mask test",
 "probe":args.probe,"source":"Meta SAM2 official fixed source at commit 2b90b9f5ceec907a1c18123530e92e794ad901a4",
 "checkpoint":str(CHECKPOINT),"checkpointSHA256":checkpointSHA,
 "masksGeneratedBySAM2Model":True,"legacyHumanAnchorUsed":False,
 "torch":torch.__version__,"gpu":"RTX4090",
 "nFrames":len(byframe),"nFlorenceBoxes":len(raw),
 "maskModelPredictedIoUIsNotPixelGroundTruth":True,
 "nBasicQcAccepted":sum(x["eligibleForExploratoryLift"] for x in result),
 "nEmpty":sum(x["pixelCount"]==0 for x in result),
 "nGeometryCertified":0,"nCollidersCertified":0,
 "modelLoadAndStartupSeconds":loading,
 "totalSeconds":round(time.perf_counter()-start,3),
 "torchMaxMemoryAllocatedMiB":round(torch.cuda.max_memory_allocated("cuda:0")/2**20,2),
 "torchMaxMemoryReservedMiB":round(torch.cuda.max_memory_reserved("cuda:0")/2**20,2),
 "results":result,
 "limitations":["No independent labeled pixel segmentation GT","SAM2 pred IOU self-estimate is not GT",
   "Similar S4 camera paths from same 3DGS","No Room/Portal/Floor or collider certification"]
}
p=ROOT/("r2e-sam2-probe.json" if args.probe else "r2e-sam2-masks.json")
p.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print("SAM2_DONE",json.dumps({k:out[k] for k in ("nFrames","nFlorenceBoxes","nBasicQcAccepted","nEmpty","totalSeconds","torchMaxMemoryAllocatedMiB")},ensure_ascii=False),flush=True)
