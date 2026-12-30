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
prompts=["stone lantern","bamboo fence","traditional tiled roof","small stone bridge","stone pathway","trimmed pine tree"]
samples=[("A_push",48),("A_push",96),("D_truck",48),("D_truck",96)]
output=[]
for shot,frame in samples:
 src=Path(f"/mnt/i/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121/{shot}/frames/frame_{frame:04d}.png")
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
(ROOT/"r2c-florence-middle-frames-gpu-grounding.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
print("FLORENCE_GPU_MULTIVIEW_COMPLETE",len(output),report['totalSeconds'],flush=True)
