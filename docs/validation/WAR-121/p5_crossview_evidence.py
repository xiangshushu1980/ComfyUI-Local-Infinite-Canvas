"""P5 three-source 2D-chair evidence ledger. Outputs no new collision geometry."""
from pathlib import Path
import numpy as np,json
O=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P5-20261123')
R4=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P4-20261123')
p4=json.load(open(R4/'p4_multiview_furniture_candidates.json'))['candidates']
orbit=json.load(open(O/'p5_orbit75_furniture_candidates.json'))['candidates']
strong=json.load(open(O/'p5_strong105_furniture_candidates.json'))['candidates']
def evidence(c,source):
 xy=np.array(c['centerFootXY'])
 obs=sorted(c['perView'],key=lambda q:q['frame'])
 jumps=[float(np.linalg.norm(np.array(q['contactXY'])-np.array(p['contactXY']))) for p,q in zip(obs,obs[1:])]
 crop=int(c['croppedObservations']);n=len(obs)
 return {'source':source,'id':c['id'],'class':c['class'],
  'centerFootXY':xy.tolist(),'frames':c['frames'],'frameCount':n,
  'croppedViews':crop,'croppedFraction':crop/n,'floorSupportPoints':c['floorSupportPoints'],
  'maskVotedPointsN':c['maskVotedPointsN'],'footSpreadP90M':c['xySpreadP90M'],
  'maxAdjacentContactJumpM':max(jumps) if jumps else None,
  'originalAutoPass':bool(c['highConfidenceGeometrySeed']),
  'strictAutoPass':bool(n>=4 and crop/n<=1/3 and c['floorSupportPoints']>=18
   and c['xySpreadP90M']<=.30 and c['maskVotedPointsN']>=100
   and (max(jumps) if jumps else 999.)<.45)}
refs=[]
for c in p4:
 if c['class'] not in ('chair','couch'):continue
 ref=evidence(c,'P4-Orbit45')
 closest=[]
 for title,ls in [('P5-Orbit75',orbit),('P5-StrongDolly',strong)]:
  candidates=[x for x in ls if x['class']==c['class']]
  if candidates:
   x=min(candidates,key=lambda q:np.linalg.norm(np.array(q['centerFootXY'])-np.array(c['centerFootXY'])))
   data=evidence(x,title)
   data['xyDistanceFromP4M']=float(np.linalg.norm(np.array(x['centerFootXY'])-np.array(c['centerFootXY'])))
   # Association is not an identity proof; separate objects can project near each other.
   data['tentativeMatch']=data['xyDistanceFromP4M']<=.50
   closest.append(data)
 refs.append({'reference':ref,'otherSources':closest})
 for x in closest:
  print('CORRESPONDENCE',ref['id'],x['source'],x['id'],'deltaM',round(x['xyDistanceFromP4M'],3),
   'strict',x['strictAutoPass'],'crop',x['croppedViews'],'/',x['frameCount'],
   'maxJumpM',round(x['maxAdjacentContactJumpM'],3),flush=True)
out={'status':'SECOND_CHAIR_NOT_ACCEPTED_FOR_ACTIVE_COLLIDER',
 'dataSources':['P4 existing Orbit45 7 stills','P5 existing Orbit75 13 video frames','P5 existing StrongDolly 13 rendered stills'],
 'sourceEvidence':refs,
 'strictAdmissionRule':{'minFrames':4,'maxClippedFraction':1/3,'minFloorSupport':18,
  'maxFootP90SpreadM':.3,'min3DVotePoints':100,'maxAdjacentContactJumpM':.45},
 'conclusion':'ChairA strong cross-view location support, ChairB position tentative but heavy truncation and discontinuous floor-contact sequence; sofa consistently edge-clipped and no floor support; preserve as unverified, no new active collider.',
 'limitations':['P4/75/Strong views use one common 3DGS and are not independent ground truth',
 'Closest-centroid matching can merge distinct chairs; identity is tentative unless instance correspondence supported in multiple clean views',
 'Unclipped detection bounding boxes still may represent occluded geometry',
 'Do not infer high precision 3D dimensions from these contacts.']}
(O/'p5_three_view_evidence_decision.json').write_text(json.dumps(out,indent=2))
print('P5_CROSS_DONE',len(refs),flush=True)
