#!/usr/bin/env python3
"""R2f B/C 3D candidate clustering using unchanged R1d parameters; not 3D identity truth."""
from pathlib import Path
from collections import Counter,defaultdict
import hashlib,json,numpy as np
import r1d_scenemap_store as store
R=Path(__file__).parent
d=json.loads((R/'r2f-bc-lift-results.json').read_text())
out=[]
for depth in ['0.20','0.40','0.80','1.60']:
 obs={}
 for o in d['observations']:
  x=o['byBand'][depth]
  indices=np.fromfile(x['indicesPath'],dtype='<u4')
  if len(indices)==0:continue
  obs[o['observationId']]=dict(observationId=o['observationId'],frame=o['cameraKey'],label=o['label'],selectedSplatCount=len(indices),centroidBlenderXYZ=x['centroidBlenderXYZ'],indicesSha256=hashlib.sha256(indices.tobytes()).hexdigest(),indicesZlibB64=store.encode_indices(indices))
 groups=store.partition(obs)
 clusters=[]
 for i,ids in enumerate(groups):
  xs=[obs[x] for x in ids];c=np.median(np.asarray([v['centroidBlenderXYZ'] for v in xs]),axis=0)
  assert len({x['frame'] for x in xs})==len(xs)
  assert len({x['label'] for x in xs})==1
  clusters.append(dict(id=f'candidate-{i:02d}',label=xs[0]['label'],views=len(ids),shots=sorted(set(x['frame'].split(':')[0] for x in xs)),members=ids,medianXYZ_BU=c.tolist(),physicalObjectVerified=False))
 out.append(dict(depthBandBU=float(depth),nInputs=len(obs),nGroups=len(groups),multiView=sum(x['views']>=2 for x in clusters),crossShot=sum(len(x['shots'])>1 for x in clusters),byLabel=dict(Counter(x['label'] for x in clusters)),bridgeViews=sorted((x['views'] for x in clusters if x['label']=='small stone bridge'),reverse=True),lanternViews=sorted((x['views'] for x in clusters if x['label']=='stone lantern'),reverse=True),fenceViews=sorted((x['views'] for x in clusters if x['label']=='bamboo fence'),reverse=True),roofViews=sorted((x['views'] for x in clusters if x['label']=='traditional tiled roof'),reverse=True),clusters=clusters))
res=dict(stage='WAR126 R2f B/C real upstream segment-3gs lift plus unchanged R1d candidate association',nInputMasks=35,groundTruthObjectIDs=None,validForNavigation=False,units='unscaled Blender BU, not meters',bands=out)
(R/'r2f-bc-3d-identity-qa.json').write_text(json.dumps(res,indent=2,ensure_ascii=False)+'\n')
for x in out:print({k:v for k,v in x.items() if k!='clusters'})
