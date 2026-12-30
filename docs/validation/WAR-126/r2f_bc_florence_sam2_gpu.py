#!/usr/bin/env python3
"""WAR-126 R2c GPU A/B against immutable CPU records; offline weight, isolated process.
Requires Hive GPU lease passed in environment by supervisor; uses no production UI.
"""
import os,sys,types,importlib,time,hashlib,json
os.environ["CUDA_VISIBLE_DEVICES"]="0"
os.environ["HF_HUB_OFFLINE"]="1"
os.environ["TRANSFORMERS_OFFLINE"]="1"
os.environ["OMP_NUM_THREADS"]="8"
os.environ["OPENBLAS_NUM_THREADS"]="8"
sys.argv=[sys.argv[0]]
if not os.environ.get("WAR126_HIVE_LEASE_ID"): raise RuntimeError("Must acquire Hive gpu:0 lease before GPU inference")
sys.path.insert(0,"/home/sean/projects/ComfyUI")
import torch
import numpy as np
from pathlib import Path
from PIL import Image
from safetensors.torch import load_file
import comfy.options
comfy.options.enable_args_parsing()
import comfy.ops
ROOT=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")
SRC=Path("/home/sean/projects/ComfyUI/custom_nodes/ComfyUI-Florence2")
MODEL=Path("/home/sean/projects/models/llm/comfyui/Florence-2-base-ft")
IMG=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121/A_push/frames/frame_0001.png")
for name,p in [("war126_florence",SRC),("war126_florence.model",SRC/"model")]:
 module=types.ModuleType(name);module.__path__=[str(p)];sys.modules[name]=module
from war126_florence.model.config import Florence2Config
from war126_florence.model.model import Florence2
from war126_florence.model.processing import Processor
torch.set_num_threads(8)
assert torch.cuda.is_available() and torch.cuda.device_count()==1
DEVICE=torch.device("cuda:0")
start=time.perf_counter()
print("FLORENCE_NATIVE_START",flush=True)
config=Florence2Config.from_json(str(MODEL/"config.json"))
model=Florence2(config,dtype=torch.float32,device="cpu",operations=comfy.ops.manual_cast)
sd=load_file(str(MODEL/"model.safetensors"),device="cpu")
for key in ["language_model.model.encoder.embed_tokens.weight","language_model.model.decoder.embed_tokens.weight"]:
 if key in sd and "language_model.model.shared.weight" in sd:sd.pop(key,None)
missing,unexpected=model.load_state_dict(sd,strict=False)
print("WEIGHTS",len(missing),len(unexpected),round(time.perf_counter()-start,3),flush=True)
model.language_model.tie_weights()
model=model.to(DEVICE).eval()
torch.cuda.synchronize()
print("GPU_MODEL_READY",torch.cuda.get_device_name(0),round(time.perf_counter()-start,3),flush=True)
processor=Processor(str(MODEL))
im=Image.open(IMG).convert("RGB")
a=np.asarray(im,dtype=np.float32)/255.0
tensor=torch.from_numpy(a).permute(2,0,1).unsqueeze(0)
task="<CAPTION_TO_PHRASE_GROUNDING>"
prompts=["stone lantern","bamboo fence","traditional tiled roof","small stone bridge"]
samples=[("B_pull",1),("B_pull",72),("B_pull",144),("C_pan",1),("C_pan",72),("C_pan",144)]
output=[]
for shot,frame in samples:
 src=Path(f"/home/sean/projects/canvas-lab/docs/validation/WAR-105/s4-camera-basics-20261121/{shot}_preflight_{frame:04d}.png")
 assert src.is_file(),src
 image=Image.open(src).convert("RGB")
 array=np.asarray(image,dtype=np.float32)/255.0
 pix=torch.from_numpy(array).permute(2,0,1).unsqueeze(0)
 for phrase in prompts:
  torch.cuda.synchronize()
  t=time.perf_counter()
  inp=processor(text=task+" "+phrase,images=pix)
  with torch.inference_mode():
   output_ids=model.generate(input_ids=inp["input_ids"].to(DEVICE),pixel_values=inp["pixel_values"].to(DEVICE),
      max_new_tokens=180,num_beams=1,do_sample=False)
  torch.cuda.synchronize()
  output_text=processor.batch_decode(output_ids,skip_special_tokens=False)[0]
  parsed=processor.post_process_generation(output_text,task=task,image_size=image.size)
  item={"shot":shot,"frame":frame,"prompt":phrase,"image":str(src),
   "imageSha256":hashlib.sha256(src.read_bytes()).hexdigest(),
   "rawText":output_text[:600],"boxes":parsed[task]["bboxes"],
   "labels":parsed[task]["labels"],"seconds":round(time.perf_counter()-t,3)}
  output.append(item)
  print("FLORENCE_MULTIVIEW",json.dumps({k:item[k] for k in ['shot','frame','prompt','boxes','seconds']},ensure_ascii=False),flush=True)
report={"stage":"WAR126 R2c Florence2 multi-view open vocabulary grounding",
 "source":"WAR105 S4 existing frames, no rendering; GPU with Hive lease",
 "model":str(MODEL),"modelSha256":hashlib.sha256((MODEL/"model.safetensors").read_bytes()).hexdigest(),
 "task":task,"GPUUsed":True,"noDownload":True,"results":output,
 "device":str(DEVICE),"torchMaxMemoryAllocatedMiB":round(torch.cuda.max_memory_allocated(DEVICE)/2**20,2),
 "torchMaxMemoryReservedMiB":round(torch.cuda.max_memory_reserved(DEVICE)/2**20,2),
 "totalSeconds":round(time.perf_counter()-start,3),
 "boxesNotMasks":True,"semanticGroundTruthIndependent":False,
 "identityNotEstablished":True}
(ROOT/"r2f-bc-florence-grounding.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
print("FLORENCE_GPU_MULTIVIEW_COMPLETE",len(output),report['totalSeconds'],flush=True)

# SAM2 forward only: the Florence boxes are frozen before fine-mask step.
import sys
sys.path.insert(0,"/home/sean/.cache/war126-sam2/source")
sys.path.insert(0,"/home/sean/.cache/war126-sam2/deps")
from sam2.build_sam import build_sam2
from sam2.sam2_image_predictor import SAM2ImagePredictor
sam=build_sam2("configs/sam2.1/sam2.1_hiera_t.yaml","/home/sean/.cache/war126-sam2/weights/sam2.1_hiera_tiny.pt",device="cuda:0",mode="eval")
pred=SAM2ImagePredictor(sam)
masks_out=ROOT/"r2f-bc-sam2-masks"
masks_out.mkdir(exist_ok=True)
outrows=[]
from collections import defaultdict
groups=defaultdict(list)
for v in output:
 groups[(v["shot"],v["frame"])].append(v)
for (shot,frame),rows in sorted(groups.items()):
 im=Image.open(rows[0]["image"]).convert("RGB")
 assert im.size==(960,540)
 pred.set_image(np.asarray(im))
 for row in rows:
  for k,bb0 in enumerate(row["boxes"]):
   bb=np.asarray(bb0,dtype=np.float32)
   bb[0::2]=np.clip(bb[0::2],0,959)
   bb[1::2]=np.clip(bb[1::2],0,539)
   if bb[2]-bb[0]<3 or bb[3]-bb[1]<3:continue
   with torch.inference_mode():m,q,_=pred.predict(box=bb,multimask_output=False)
   seg=m[0].astype(np.uint8)
   name=f'{shot}_f{frame:04d}_{row["prompt"].replace(" ","-")}_b{k:02d}'
   mp=masks_out/(name+".png")
   Image.fromarray(seg*255).save(mp)
   outrows.append(dict(observationId=name,shot=shot,frame=frame,label=row["prompt"],inputBBox=bb.tolist(),maskPng=str(mp),pixelCount=int(seg.sum()),modelPredictedIoU=float(q[0]),sourcePng=row["image"],imageSha256=row["imageSha256"],humanAnchorUsed=False,pixelGTAvailable=False))
result=dict(stage="R2f B_pull C_pan 6 frame Florence2 SAM2 2D",nFrames=len(groups),nMasks=len(outrows),results=outrows,modelScoreIsNotGT=True)
(ROOT/"r2f-bc-sam2-masks.json").write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n")
print("R2F_BC_SAM2_COMPLETE",len(groups),len(outrows),flush=True)
