#!/usr/bin/env python3
"""WAR-96 008: new room proposal, two CPU control references, immutable Qwen A/B request."""
import math, json, hashlib, time, datetime
from pathlib import Path
from PIL import Image, ImageDraw
from itertools import product
import numpy as np
R=Path(__file__).resolve().parent
OUT=R/'references';OUT.mkdir(exist_ok=True)
def utc():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sh(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def js(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
t0=time.perf_counter_ns();start=utc()
SCENE={
 'identity':'WAR-96-008-MEETING-ROOM','scope':'unoccupied meeting room, no people',
 'axes':'X east/right, Y north/back, Z up',
 'room_assumed_m':[5.5,4.2,2.8],
 'table':{'id':'central_table','center':[0,0,0.77],'size':[2.35,1.0,0.76]},
 'east_door':{'id':'east_door','wall':'east x=+2.75','center_y':-0.85,'clear_width_m':0.9,'height_m':2.05,'count':1},
 'chairs':[
  {'id':'chair_w','center':[-1.68,0,0],'faces':'+X toward table','back_outward':'-X'},
  {'id':'chair_e','center':[1.68,0,0],'faces':'-X toward table','back_outward':'+X'},
  {'id':'chair_n','center':[0,1.14,0],'faces':'-Y toward table','back_outward':'+Y'},
  {'id':'chair_s','center':[0,-1.14,0],'faces':'+Y toward table','back_outward':'-Y'}],
 'props':[{'id':'red_mug','count':1,'on':'central_table','at_xy':[0.55,0.14],'color':'red'}, {'id':'pen','count':1,'on':'central_table','at_xy':[-0.4,-0.15]}],
 'hard_constraints':['one single room','one central long table','one single EAST wall door','exactly four chairs all facing INWARD','exactly one red mug and one pen visible ON tabletop','no humans','walkable clear space'],
 'limitations':'All meter sizes and camera locations are initial Agent layout hypotheses, not Qwen/DA3 measured ground truth.'
}
prompt=("ONE single realistic cinematic interior photograph, empty contemporary SMALL MEETING ROOM, NO PEOPLE. "
"Camera at southwest corner eye height 1.6 m looking northeast, showing NORTH/back wall and EAST/right wall in a believable 16:9 wide-angle human-eye view. "
"The room has ONE centrally positioned rectangular long conference table with realistic wood and metal materials, approximately 2.35 m long, 1 m wide, normal 0.76 m height. "
"Exactly FOUR independent modern meeting chairs: one WEST/left of table, one EAST/right, one NORTH/far side, one SOUTH/near side; EVERY chair is turned INWARD and faces the TABLE, with the chair BACKREST on the OUTER/FAR SIDE away from the table. "
"An OPEN single doorway is on the EAST/right wall, NOT on the back/north wall, and the walkable floor to it is clear. "
"On the tabletop put EXACTLY ONE visibly RED CERAMIC COFFEE MUG near the right half, and EXACTLY ONE thin PEN near the left half, both separate, clearly recognizable and correctly scaled; NO additional cups or pens. "
"Warm natural daylight, harmonious realistic furniture proportions, contemporary tasteful office decor with uncluttered walls, precise perspective, clear floor and readable table/chair silhouettes, realistic photography rather than CGI. "
"Honor spatial relationships and furniture facing directions above. No second table, no duplicate door, no reversed chairs, no people, no text, labels, CAD drawing, wireframe, floorplan inset, collage, fish-eye, extra mug or pen.")
seed=96111908
request={'experimentNo':8,'scene':SCENE,'prompt':prompt,'seed':seed,'width':1024,'height':576,'steps':8,'cfg':1,'sampler':'euler','scheduler':'simple','qwen':'qwen_image_2.1_turbo_int8_convrot.safetensors','model_role':'identical prompt+seed A(no image) B(two image reference)','reference_role':'approx spatial layout, do not adopt proxy appearance','createdAtUtc':start}
assert not (R/'request-frozen.json').exists(),'Input previously frozen, do not overwrite'
js(R/'request-frozen.json',request)
# CPU diagram topdown. W/H 1024/576, N is up, E right.
W,H=1024,576
COL={'room':(232,235,235),'wall':(91,97,105),'table':(163,138,111),'seat':(81,115,142),'chairback':(44,69,93),'mug':(208,36,43),'pen':(24,33,39)}
S=108;CX=512;CY=285
def pp(x,y):return int(CX+x*S),int(CY-y*S)
plan=Image.new('RGB',(W,H),(248,249,250));dr=ImageDraw.Draw(plan)
dr.rectangle([pp(-2.75,2.1),pp(2.75,-2.1)],fill=COL['room'])
def rect(b,fill,outline=(67,72,77)):
 x1,y1,x2,y2=b
 dr.rectangle([pp(x1,y2),pp(x2,y1)],fill=fill,outline=outline,width=3)
rect((-1.175,-.5,1.175,.5),COL['table'])
# seat and chair backs with outward position
for c in SCENE['chairs']:
 x,y,_=c['center']
 rect((x-.24,y-.24,x+.24,y+.24),COL['seat'])
 if c['id']=='chair_w':rect((x-.31,y-.25,x-.23,y+.25),COL['chairback'])
 if c['id']=='chair_e':rect((x+.23,y-.25,x+.31,y+.25),COL['chairback'])
 if c['id']=='chair_n':rect((x-.25,y+.23,x+.25,y+.31),COL['chairback'])
 if c['id']=='chair_s':rect((x-.25,y-.31,x+.25,y-.23),COL['chairback'])
x,y=pp(.55,.14);dr.ellipse([x-10,y-10,x+10,y+10],fill=COL['mug'],outline=(110,25,25),width=2)
x,y=pp(-.4,-.15);dr.line([(x-17,y+4),(x+17,y-4)],fill=COL['pen'],width=5)
for a,b in [((-2.75,2.1),(2.75,2.1)),((-2.75,-2.1),(-2.75,2.1)),((-2.75,-2.1),(2.75,-2.1)),((2.75,2.1),(2.75,-.4)),((2.75,-1.3),(2.75,-2.1))]:
 dr.line([pp(*a),pp(*b)],fill=COL['wall'],width=13)
dr.line([pp(2.75,-.4),pp(2.75,-1.3)],fill=(60,171,115),width=5)
plan.save(OUT/'topdown-control.png',optimize=True)
# Orthographic-like perspective with explicit painted 3D volumes; reference is NOT measured image evidence.
im=Image.new('RGB',(W,H),(246,247,248))
polygons=[]
eye=np.array([-4.6,-6.4,3.0]);target=np.array([0.,0.,1.05]); fw=target-eye;fw/=np.linalg.norm(fw)
right=np.cross(fw,np.array([0.,0.,1.]));right/=np.linalg.norm(right)
up=np.cross(right,fw); fl=900
def project(p):
 v=np.array(p)-eye
 depth=float(np.dot(v,fw))
 return (int(W/2+fl*np.dot(v,right)/depth),int(H/2-fl*np.dot(v,up)/depth)),depth
def poly(coords,color,edge=(91,100,110)):
 pts=[project(p) for p in coords]
 depth=sum(i[1] for i in pts)/len(pts)
 polygons.append((depth,[xy for xy,d in pts],color,edge))
def facebox(lo,hi,cols):
 x1,y1,z1=lo;x2,y2,z2=hi
 v={(i,j,k):(x1 if i==0 else x2,y1 if j==0 else y2,z1 if k==0 else z2) for i,j,k in product((0,1),repeat=3)}
 faces=[[(0,0,0),(1,0,0),(1,1,0),(0,1,0)],[(0,0,1),(1,0,1),(1,1,1),(0,1,1)],[(0,0,0),(1,0,0),(1,0,1),(0,0,1)],[(0,1,0),(1,1,0),(1,1,1),(0,1,1)],[(0,0,0),(0,1,0),(0,1,1),(0,0,1)],[(1,0,0),(1,1,0),(1,1,1),(1,0,1)]]
 for i,ids in enumerate(faces):poly([v[t] for t in ids],cols[i] if isinstance(cols,list) else cols)
facebox((-2.75,-2.1,-.05),(2.75,2.1,0),[(212,215,216)]*6)
facebox((-2.75,2.08,0),(2.75,2.11,2.8),[(217,218,213)]*6)
# Doorway opening on east wall in three discrete wall segments, no physical mesh claim.
facebox((2.73,1.3,0),(2.77,2.1,2.8),[(214,221,224)]*6)
facebox((2.73,-2.1,0),(2.77,-1.3,2.8),[(214,221,224)]*6)
facebox((2.73,-1.3,2.07),(2.77,-.4,2.8),[(214,221,224)]*6)
facebox((2.73,-.4,0),(2.77,1.3,2.8),[(214,221,224)]*6)
# Actual opening intended y=-1.3...-.4
poly([(2.765,-1.3,0),(2.765,-.4,0),(2.765,-.4,2.07),(2.765,-1.3,2.07)],(100,127,136))
# table top, legs
for x in (-1.02,1.02):
 for y in (-.35,.35):facebox((x-.055,y-.055,0),(x+.055,y+.055,.75),[(100,101,104)]*6)
facebox((-1.175,-.5,.735),(1.175,.5,.78),[(153,127,100),(181,154,122),(153,127,100),(147,126,101),(142,120,96),(166,139,107)])
for ch in SCENE['chairs']:
 x,y,_=ch['center']
 facebox((x-.24,y-.24,.42),(x+.24,y+.24,.49),[(71,99,124),(101,137,164),(73,107,135),(79,114,145),(79,114,145),(79,114,145)])
 for dx in (-.17,.17):
  for dy in (-.17,.17):facebox((x+dx-.025,y+dy-.025,0),(x+dx+.025,y+dy+.025,.45),(51,65,79))
 if ch['id']=='chair_w':lo=(x-.31,y-.23,.48);hi=(x-.24,y+.23,.93)
 if ch['id']=='chair_e':lo=(x+.24,y-.23,.48);hi=(x+.31,y+.23,.93)
 if ch['id']=='chair_n':lo=(x-.23,y+.24,.48);hi=(x+.23,y+.31,.93)
 if ch['id']=='chair_s':lo=(x-.23,y-.31,.48);hi=(x+.23,y-.24,.93)
 facebox(lo,hi,[(40,63,86)]*6)
facebox((.48,.08,.78),(.63,.22,.93),[(169,34,40),(205,40,45),(173,36,43),(173,36,43),(173,36,43),(173,36,43)])
facebox((-.56,-.165,.78),(-.24,-.142,.797),[(31,38,45)]*6)
paint=ImageDraw.Draw(im)
for _,pts,col,edge in sorted(polygons,key=lambda x:-x[0]):
 paint.polygon(pts,fill=col);paint.line(pts+[pts[0]],fill=edge,width=1)
im.save(OUT/'perspective-control.png',optimize=True)
request['references']=[{'role':'main_perspective_CPU_proxy','path':str(OUT/'perspective-control.png'),'sha256':sh(OUT/'perspective-control.png')},{'role':'north_up_plan_CPU_proxy','path':str(OUT/'topdown-control.png'),'sha256':sh(OUT/'topdown-control.png')}]
# Refreeze file with full reference SHAs, only once above had been written
js(R/'request-frozen.json',request)
js(R/'stage0-manifest.json',{'stage':'00_input','startAtUtc':start,'endAtUtc':utc(),'cpuPrepDurationMs':round((time.perf_counter_ns()-t0)/1e6),'requestSha256':sh(R/'request-frozen.json'),'promptSha256':hashlib.sha256(prompt.encode()).hexdigest(),'referenceFiles':[{**r,'bytes':Path(r['path']).stat().st_size} for r in request['references']],'sceneAssumptionsNotTruth':True})
with (R/'stage-events.jsonl').open('a') as f:f.write(json.dumps({'experimentNo':8,'stageId':'00_input_freeze','attemptNo':1,'event':'CPU_references_and_prompt_freeze','startedAtUtc':start,'endedAtUtc':utc(),'wallDurationMs':round((time.perf_counter_ns()-t0)/1e6),'status':'PASS_CPU_PREP','inputPathsWithSha256':[],'outputPathsWithSha256':[{'path':x,'sha256':sh(R/x)} for x in ['request-frozen.json','references/perspective-control.png','references/topdown-control.png']],'toolOrModel':'Python PIL CPU layout diagrams','agentThinkingMs':None,'gpuInferenceMs':None,'renderMs':None,'notes':'spatial diagrams generated from assumptions; no Blender/DA3 inference'},ensure_ascii=False)+'\n')
print('INPUT_FROZEN',json.dumps({'promptLen':len(prompt),'seed':seed,'refShas':[r['sha256'] for r in request['references']],'cpuPrepMs':round((time.perf_counter_ns()-t0)/1e6)},ensure_ascii=False))
