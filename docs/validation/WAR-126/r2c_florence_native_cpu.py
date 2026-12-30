#!/usr/bin/env python3
"""WAR-126 R2c CPU-only Florence2 native ComfyUI plugin code, offline weights.
Uses isolated subprocess with --cpu, NOT ComfyUI server or its GPU allocator.
"""
import os,sys,types,importlib,time,hashlib,json
os.environ["CUDA_VISIBLE_DEVICES"]=""
os.environ["HF_HUB_OFFLINE"]="1"
os.environ["TRANSFORMERS_OFFLINE"]="1"
os.environ["OMP_NUM_THREADS"]="8"
os.environ["OPENBLAS_NUM_THREADS"]="8"
sys.argv=[sys.argv[0],"--cpu"]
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
model.eval()
processor=Processor(str(MODEL))
im=Image.open(IMG).convert("RGB")
a=np.asarray(im,dtype=np.float32)/255.0
tensor=torch.from_numpy(a).permute(2,0,1).unsqueeze(0)
tasks=[
 ("<CAPTION_TO_PHRASE_GROUNDING>","stone lantern"),
 ("<REFERRING_EXPRESSION_SEGMENTATION>","stone lantern"),
 ("<CAPTION_TO_PHRASE_GROUNDING>","bamboo fence"),
 ("<CAPTION_TO_PHRASE_GROUNDING>","traditional tiled roof"),
 ("<CAPTION_TO_PHRASE_GROUNDING>","small stone bridge")
]
out=[]
for task,prompt in tasks:
 t=time.perf_counter()
 inputs=processor(text=task+" "+prompt,images=tensor)
 with torch.inference_mode():
  ids=model.generate(input_ids=inputs["input_ids"],pixel_values=inputs["pixel_values"],
   max_new_tokens=170,num_beams=1,do_sample=False)
 txt=processor.batch_decode(ids,skip_special_tokens=False)[0]
 parsed=processor.post_process_generation(txt,task=task,image_size=im.size)
 data={"task":task,"prompt":prompt,"rawText":txt[:500],"parsed":parsed,"seconds":round(time.perf_counter()-t,3)}
 out.append(data);print("FLORENCE_NATIVE_RESULT",json.dumps(data,ensure_ascii=False)[:1800],flush=True)
report={"stage":"R2c","pipeline":"ComfyUI Florence2 native plugin Python modules, directly imported without starting server",
 "modelPath":str(MODEL),"modelSha256":hashlib.sha256((MODEL/"model.safetensors").read_bytes()).hexdigest(),
 "source":str(IMG),"tasks":out,"cpuOnly":True,"download":False,
 "totalSeconds":round(time.perf_counter()-start,3),"groundTruthAvailable":False}
(ROOT/"r2c-florence-native-cpu.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print("FLORENCE_NATIVE_COMPLETE",len(out),report["totalSeconds"])
