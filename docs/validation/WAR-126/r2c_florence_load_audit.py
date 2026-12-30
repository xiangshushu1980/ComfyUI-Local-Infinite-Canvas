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
print("LOAD_AUDIT",json.dumps({"missing":missing,"unexpected":unexpected},ensure_ascii=False),flush=True)

report={"missing":missing,"unexpected":unexpected,"modelPath":str(MODEL),"status":"CPU_LOAD_INDEPENDENT_AUDIT"}
(ROOT/"r2c-model-load-audit.json").write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
print("LOAD_AUDIT_COMPLETE",flush=True)
