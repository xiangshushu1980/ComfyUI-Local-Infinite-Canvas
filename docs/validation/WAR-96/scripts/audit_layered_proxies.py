"""WAR-96 S6: independent CPU-only proxy/support/matrix audit for 011/012.
LIMITED_PROXY only; this is NOT full-mesh collision or director approval.
"""
from pathlib import Path
import sys,json,math,hashlib,datetime
R=Path(__file__).resolve().parents[1]
seq=int(sys.argv[1]);assert 11 <= seq < 1000
dirs=list(R.glob(f'experiment-{seq:03d}-*-props'));assert len(dirs)==1
D=dirs[0];P=json.loads((D/'scene-proposal-v1-support-corrected.json').read_text())
M=json.loads((D/'blender_run/prop-motion-audit.json').read_text())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def utc():return datetime.datetime.now(datetime.timezone.utc).isoformat()
assert M['stage']['status']=='SUCCESS' and M['stage']['stationaryWorldMatricesUnchanged']
assert M['actualSceneObjectsChanged']==[P['action']['moveId']]
# Tabletop support and limits are checked against ASSUMED surface height.
tab=P['table'];cx,cy=tab['centerAssumed'];width,depth,height=tab['sizeAssumed']
problems=[];support=[]
for prop in P['props']:
 x,y,z=[float(v) for v in prop['initialPoseAssumed']]
 sx,sy,sz=[float(v) for v in prop['sizeAssumed']]
 if prop['shape']=='box':radius_z=sz/2
 elif prop['id']=='fork':radius_z=sx/2
 else:radius_z=sz/2
 minz=z-radius_z
 if prop.get('supportObjectId'):
  support=next(p for p in P['props'] if p['id']==prop['supportObjectId'])
  expected=support['initialPoseAssumed'][2]+support['sizeAssumed'][2]/2
 elif prop['id']=='tv_remote' and any(p['id']=='magazine' for p in P['props']):
  magazine=next(p for p in P['props'] if p['id']=='magazine')
  expected=magazine['initialPoseAssumed'][2]+magazine['sizeAssumed'][2]/2
 else:expected=height
 clearance=round(minz-expected,4)
 if abs(clearance)>.02:problems.append(('support_initial',prop['id'],clearance))
 if x-sx/2<cx-width/2 or x+sx/2>cx+width/2 or y-sy/2<cy-depth/2 or y+sy/2>cy+depth/2:
  problems.append(('table_footprint_initial',prop['id']))
 support.append({'id':prop['id'],'initialContactDeltaM':clearance,
  'contactSource':'ASSUMED_MAGAZINE' if prop['id']=='tv_remote' else 'ASSUMED_TABLE'})
action=P['action'];ob=next(p for p in P['props'] if p['id']==action['moveId'])
x,y,z=map(float,action['targetPositionAssumed'])
sx,sy,sz=map(float,ob['sizeAssumed'])
dy=sy/2
if x-sx/2<cx-width/2 or x+sx/2>cx+width/2 or y-dy<cy-depth/2 or y+dy>cy+depth/2:
 problems.append(('table_footprint_target',ob['id']))
if abs(z-sz/2-height)>.02:problems.append(('support_target',ob['id'],round(z-sz/2-height,4)))
radius=float(P['personRadiusAssumed'])
w,h,_=P['roomDimensionsAssumed']
table_rect=(cx,cy,width/2,depth/2)
rects=[('table',*table_rect)]
for f in P['furniture']:
 x0,y0=map(float,f['centerAssumed']);sx,sy,_=f['sizeAssumed']
 rects.append((f['id'],x0,y0,sx/2,sy/2))
for f in P['chairs']:
 x0,y0=map(float,f['centerAssumed'])
 rects.append((f['id'],x0,y0,.28,.28))
route=P['routeAssumed'];hits=[];samples=0
for a,b in zip(route[:-1],route[1:]):
 steps=max(1,math.ceil(math.dist(a,b)/.025))
 for i in range(steps+1):
  t=i/steps;x=a[0]+t*(b[0]-a[0]);y=a[1]+t*(b[1]-a[1]);samples+=1
  if abs(x)>w/2+.0001 or abs(y)>h/2+.0001:
   hits.append(('outside_room',round(x,3),round(y,3)))
  for name,rx,ry,hx,hy in rects:
   if abs(x-rx)<hx+radius and abs(y-ry)<hy+radius:
    hits.append((name,round(x,3),round(y,3)))
if hits:problems.append(('proxy_route_intersects',hits[:8]))
door=P['door']
if door['clearWidthAssumed'] < 2*radius:problems.append(('assumed_door_width_less_than_person_diameter',))
observation=json.loads((D/'semantic-observations.json').read_text())
status='LIMITED_PROXY_PASS_WITH_IMAGE_CONFLICT' if not problems else 'PROXY_FAIL_WITH_IMAGE_CONFLICT'
out={'experimentNo':seq,'stageId':'S6_proxy_review','utc':utc(),'status':status,
'pixelSourceStatus':observation['status'],'imagePromptFailures':observation['promptMismatch'],
'metricRecoveryClaim':False,'tableSupportChecks':support,'supportOrRouteIssues':problems,
'assumedPersonRadiusMeters':radius,'assumedDoorWidthM':door['clearWidthAssumed'],
'assumedRoute':route,'proxyRouteSamples':samples,'simplifiedObstacles':rects,
'actionId':action['moveId'],'otherPropMatricesUnchanged':True,
'fullMeshCollision':None,'directorReviewApproved':False,'browserPixelReview':None,
'limits':['Simplified 2D AABB not Blender mesh contact','All metric dimensions Agent assumptions',
'No physical human rig or camera feasibility check','Partial Qwen prompt compliance failure remains recorded']}
path=D/'blocking-proxy-audit.json';assert not path.exists()
path.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
with (D/'stage-events.jsonl').open('a') as f:
 f.write(json.dumps({'experimentNo':seq,'stageId':'S6_proxy_review','startedAtUtc':out['utc'],
 'endedAtUtc':out['utc'],'status':status,'outputSha256':sha(path)},ensure_ascii=False)+'\n')
print('WAR96_LAYERED_PROXY',seq,status,'issueCount',len(problems),'samples',samples)
if problems:print('ISSUES',json.dumps(problems,ensure_ascii=False))
