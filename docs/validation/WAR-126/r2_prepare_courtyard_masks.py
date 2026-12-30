#!/usr/bin/env python3
"""WAR126 R2 old courtyard deterministic PNG->binary masks for CPU segment-3gs lift.
Never changes source PNG and never runs models.
"""
from pathlib import Path
import hashlib,json
import numpy as np
from PIL import Image
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
m=json.loads((R/'r2-courtyard-yolo-cpu.json').read_text())
out=Path('/tmp/war126-r2-courtyard-masks')
out.mkdir(exist_ok=True)
results=[]
for x in m['detections']:
    a=np.asarray(Image.open(x['maskFile']).convert('L'))>127
    assert a.shape==(540,960)
    bn=f"{x['shot']}_f{x['frame']:04d}_{x['label'].replace(' ','-')}_i{x['instance']:02d}.bin"
    p=out/bn;(a.astype(np.uint8)*255).tofile(p)
    assert int(a.sum())==x['maskPixelCount']
    results.append({**x,'maskBinary':str(p),'sourceMaskSHA256':hashlib.sha256(Path(x['maskFile']).read_bytes()).hexdigest()})
manifest={'resolution':[960,540],'maskEncoding':'uint8 255 foreground',
 'sourceModelSha256':m['modelSHA256'],'classScoresAreCOCOUncalibrated':True,
 'instances':results}
(R/'r2-courtyard-mask-input.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('MASK_READY',len(results),'binaryDir',out)
