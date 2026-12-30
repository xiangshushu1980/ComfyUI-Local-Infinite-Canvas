#!/usr/bin/env python3
"""Build separate identity-blind input and held-out P4 evaluation labels.
The tracking implementation must never load the evaluation file.
"""
import json, hashlib, collections
from pathlib import Path
root=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")
frozen=json.loads(Path("/tmp/war126-r1b-masks/manifest.json").read_text())
seq=sorted(frozen['observations'],key=lambda m:(m['frame'],m['label'],(m['bbox'][0]+m['bbox'][2])/2,-m['score']))
items=[]; eval_labels={}; perframe=collections.Counter()
for o in seq:
    key=(o['frame'],o['label']);n=perframe[key];perframe[key]+=1
    label=o['label'].replace(' ','-')
    id=f"f{o['frame']:04d}-{label}-{n:02d}"
    assert id not in eval_labels
    src=Path(o['maskFile'])
    assert src.is_file(), src
    item={k:o[k] for k in ['frame','label','score','maskPixels','bbox','binaryPath','maskFile','maskSha256']}
    item['observationId']=id
    # Geometry input uses only 2D camera/mask + Gaussian, not P4 contactXY or cluster.
    item['edgeCropped']=bool(item['bbox'][0]<=2 or item['bbox'][1]<=2 or item['bbox'][2]>=958 or item['bbox'][3]>=538)
    items.append(item)
    eval_labels[id]={'referenceGroup':o['group'],'referenceClassification':'WAR-121 P4 candidates (no independent GT)' if o['label']!='dining table' else 'WAR-121 R2 table candidate'}
out={'schema':'WAR126-R1c-blind-observations-v1','source':'WAR-121 frozen masks; no new inference', 'width':960,'height':540,'observations':items}
(root/'r1c-observations-blind.json').write_text(json.dumps(out,indent=2)+'\n')
(root/'r1c-evaluation-reference.json').write_text(json.dumps({'source':'P4/R2 evaluation-only. Must never be loaded by auto-clustering.', 'labels':eval_labels},indent=2)+'\n')
print('BLIND_READY',len(items),'confident',sum(x['score']>=.5 for x in items),'ids', [x['observationId'] for x in items][:7])
