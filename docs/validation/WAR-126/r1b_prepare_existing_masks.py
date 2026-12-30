#!/usr/bin/env python3
"""WAR-126 R1b: materialize *existing* WAR-121 masks for read-only CPU fusion.
No inference, rendering, source edits, or GPU.
"""
import hashlib, json
from pathlib import Path
import numpy as np
from PIL import Image
R2=Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')
P4=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P4-20261123')
OUT=Path('/tmp/war126-r1b-masks')
OUT.mkdir(exist_ok=True)
r2=json.loads((R2/'yolo_cpu_detection.json').read_text())
p4=json.loads((P4/'p4_multiview_furniture_candidates.json').read_text())
observations=[]
def make(group, label,frame,instance,score,png,cropped=None):
    png=Path(png)
    array=np.asarray(Image.open(png).convert('L'))>127
    assert array.shape==(540,960)
    ys,xs=np.nonzero(array)
    assert len(xs)
    name=f'{group}-f{frame:04d}'
    raw=OUT/(name+'.bin')
    (array.astype('uint8')*255).tofile(raw)
    observations.append(dict(group=group,label=label,frame=frame,instance=instance,score=score,maskFile=str(png),maskSha256=hashlib.sha256(png.read_bytes()).hexdigest(),binaryPath=str(raw),maskPixels=len(xs),bbox=[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)],cropped=cropped))
for row in r2['results']:
    options=[d for d in row['detections'] if d['label']=='dining table' and d.get('maskPresent')]
    assert options,(row['frame'])
    d=max(options,key=lambda x:x['confidence']); f=row['frame']
    make('table','dining table',f,d['instance'],d['confidence'],R2/f"yolo_table_{f:04d}_inst{d['instance']:02d}.png")
for c in p4['candidates']:
    for item in c['perView']:
        make(c['id'],c['class'],item['frame'],item['instance'],item['confidence'],P4/item['maskFile'],item.get('cropped'))
manifest=dict(source='frozen WAR-121 P2/P4 masks',imageSize=[960,540],observations=observations,
  refs={c['id']:{'label':c['class'],'frames':c['frames'],'centerFootXY':c['centerFootXY'],'croppedObservations':c['croppedObservations'],'highConfidenceGeometrySeed':c['highConfidenceGeometrySeed']} for c in p4['candidates']},
  tableReference={'centerXYZ':[1.123944,-1.574955,0.825],'source':'WAR-121 R2 inferred tabletop; not independent ground truth'})
(OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({'observations':len(observations),'byGroup':{g:len([o for o in observations if o['group']==g]) for g in sorted(set(o['group'] for o in observations))},'scoresUnderPoint5':sum(o['score']<.5 for o in observations),'manifest':str(OUT/'manifest.json')},indent=2))
