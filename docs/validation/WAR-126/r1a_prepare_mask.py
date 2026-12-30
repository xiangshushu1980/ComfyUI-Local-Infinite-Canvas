#!/usr/bin/env python3
"""WAR-126 R1a: derive one binary 2D instance mask from frozen WAR-121 PNG (read-only).
Produces temporary files consumed by r1a_single_view_lift.ts. No inference or GPU.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
source = Path("/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123/yolo_table_0001_inst03.png")
mask = ((np.asarray(Image.open(source).convert("L")) > 127).astype(np.uint8) * 255)
ys,xs = np.nonzero(mask)
assert mask.shape == (540,960) and len(xs)>0
base = Path("/tmp/war126-r1a-table-f1-mask")
mask.tofile(base.with_suffix(".bin"))
meta = {"width":960,"height":540,"bbox":[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)],"active":int(len(xs)),"maskSource":str(source)}
base.with_suffix(".json").write_text(json.dumps(meta,indent=2)+"\n")
print(json.dumps(meta,ensure_ascii=False))
