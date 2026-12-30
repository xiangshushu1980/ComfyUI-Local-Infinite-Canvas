#!/usr/bin/env python3
"""WAR-126 R2c Florence-2 CPU-only offline test. Model already on Eric.
Never downloads, uses GPU, or modifies model/project production files.
"""
import os,time,json,hashlib,argparse,traceback
os.environ["CUDA_VISIBLE_DEVICES"]=""
os.environ["HF_HUB_OFFLINE"]="1"
os.environ["TRANSFORMERS_OFFLINE"]="1"
os.environ["HF_HUB_DISABLE_TELEMETRY"]="1"
os.environ["OMP_NUM_THREADS"]="8"
import torch
from transformers import AutoProcessor,AutoModelForCausalLM
from PIL import Image
from pathlib import Path
ROOT=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")
MODEL=Path("/home/sean/projects/models/llm/comfyui/Florence-2-base-ft")
IMG=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121/A_push/frames/frame_0001.png")
assert MODEL.is_dir() and (MODEL/"model.safetensors").is_file() and IMG.is_file()
torch.set_num_threads(8)
t0=time.perf_counter()
print("FLORENCE_CPU_LOADING",MODEL,torch.__version__,flush=True)
processor=AutoProcessor.from_pretrained(str(MODEL),trust_remote_code=True,local_files_only=True)
print("PROCESSOR_OK",round(time.perf_counter()-t0,2),flush=True)
model=AutoModelForCausalLM.from_pretrained(str(MODEL),trust_remote_code=True,local_files_only=True,torch_dtype=torch.float32,attn_implementation="eager").to("cpu").eval()
print("MODEL_LOADED",round(time.perf_counter()-t0,2),flush=True)
image=Image.open(IMG).convert("RGB")
samples=[
 ("<CAPTION_TO_PHRASE_GROUNDING>","stone lantern"),
 ("<REFERRING_EXPRESSION_SEGMENTATION>","stone lantern"),
 ("<CAPTION_TO_PHRASE_GROUNDING>","bamboo fence"),
 ("<CAPTION_TO_PHRASE_GROUNDING>","traditional tiled roof"),
 ("<CAPTION_TO_PHRASE_GROUNDING>","small stone bridge"),
]
results=[]
for task,prompt in samples:
  ti=time.perf_counter()
  inp=processor(text=task+prompt,images=image,return_tensors="pt")
  with torch.inference_mode():
    gen=model.generate(input_ids=inp["input_ids"],pixel_values=inp["pixel_values"],
    max_new_tokens=180,num_beams=1,do_sample=False)
  generated=processor.batch_decode(gen,skip_special_tokens=False)[0]
  parsed=processor.post_process_generation(generated,task=task,image_size=image.size)
  row={"task":task,"phrase":prompt,"generated":generated[:1000],"result":parsed,"seconds":round(time.perf_counter()-ti,3)}
  results.append(row)
  print("FLORENCE_RESULT",json.dumps(row,ensure_ascii=False)[:1400],flush=True)
data={"stage":"WAR-126 R2c","scope":"Old courtyard single-view CPU open vocabulary baseline","model":"Florence-2-base-ft", "modelPath":str(MODEL),"modelSha256":hashlib.sha256((MODEL/"model.safetensors").read_bytes()).hexdigest(),
"image":str(IMG),"imageSha256":hashlib.sha256(IMG.read_bytes()).hexdigest(),"tasks":results,"totalSeconds":round(time.perf_counter()-t0,3),
"gpuUsed":False,"modelDownloaded":False,"segmentation3DVerified":False}
(ROOT/"r2c-florence-cpu-initial.json").write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n")
print("FLORENCE_COMPLETE",len(results),data["totalSeconds"],flush=True)
