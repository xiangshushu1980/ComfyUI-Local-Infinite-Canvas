#!/usr/bin/env python3
"""Append-only large numeric ID + title cards per existing experiment group.
Scoped to one Canvas Lab project. Existing 41 nodes and links are untouched.
"""
import json,hashlib,datetime
from pathlib import Path
import requests
R=Path(__file__).resolve().parent
REG=R/'experiment-number-registry-v1.json'
PRE=R/'publication-intent-v1.json'
assert not REG.exists(),'Existing published numbering registry must not be overwritten'
assert not PRE.exists(),'Existing publication intent; inspect before attempting write'
CANVAS='BjDW-xgNb_3E5WpH1QZj3'
groups=[
 {'no':1,'key':'WAR-37-DIRECTOR-PREVIEW','issue':'WAR-37',
  'name':'导演预览 · Story / Beat / Shot','sub':'初版节点与导演可读性审阅',
  'prefixes':['war37-normal-'],'x':-185,'y':-900,'titleWidth':1120},
 {'no':2,'key':'WAR-42-BLENDER-R2','issue':'WAR-42',
  'name':'Blender / Shot R2 白模验证','sub':'链路烟测与四镜视觉复核',
  'prefixes':['war42-'],'x':1300,'y':-900,'titleWidth':1250},
 {'no':3,'key':'WAR-96-B1','issue':'WAR-96',
  'name':'B1 · 结构化 Scene Layout','sub':'Blender 三视 / 遮罩 / 轮廓',
  'prefixes':['war96-b1-review-'],'x':3180,'y':-210,'titleWidth':1380},
 {'no':4,'key':'WAR-96-A1','issue':'WAR-96',
  'name':'A1 · Qwen 自由生图','sub':'办公室图像与盲视觉关系检查',
  'prefixes':['war96-a1-review-'],'x':4940,'y':-210,'titleWidth':1130},
 {'no':5,'key':'WAR-96-X1','issue':'WAR-96',
  'name':'X1 · 空间一致性参考体','sub':'CPU 参考体 / 四视 / 深度（非 DA3）',
  'prefixes':['war96-x1-consistency-'],'x':6500,'y':-210,'titleWidth':1800},
 {'no':6,'key':'WAR-96-X2','issue':'WAR-96',
  'name':'X2 · 布局受控 Qwen 场景','sub':'北桌东门 · 双图参考 · 单图对照',
  'prefixes':['war96-x2-controlled-','war96-x2-result-'],'x':8800,'y':-210,'titleWidth':3490}
]
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session()
s.headers['x-canvas-agent-token']=cfg['token']
base=cfg['url'].rstrip('/')
def call(name,data):
 r=s.post(base+'/api/tools',json={'name':name,'input':data},timeout=60)
 r.raise_for_status()
 v=r.json()
 if not v.get('ok'):raise RuntimeError(f'{name}: {str(v.get("error"))[:300]}')
 return v['result']
health=s.get(base+'/health',timeout=10).json()
assert health.get('ok') and health.get('hasCanvas') and health.get('clients')==1 and not health.get('codexBusy'),health
before=call('canvas_get_state',{})
assert before.get('projectId')==CANVAS
old={n['id']:n for n in before['nodes']}
assert len(old)==41,f'Unexpected canvas size {len(old)}; must audit changed groups before allocating numbers'
assert not any('experimentSequenceNo' in (n.get('metadata') or {}) for n in before['nodes'])
seen=set()
ops=[]
for row in groups:
 label=f"{row['no']:03d}"
 matched=sorted(i for i in old if any(i.startswith(prefix) for prefix in row['prefixes']))
 assert matched,(label,'empty group')
 assert not seen.intersection(matched),(label,'overlapping membership')
 seen.update(matched)
 row['existingMemberIds']=matched
 row['memberCount']=len(matched)
 ix=f"canvas-lab-experiment-number-{label}"
 tx=f"canvas-lab-experiment-heading-{label}"
 row['idNodeId']=ix;row['titleNodeId']=tx
 assert ix not in old and tx not in old
 meta={'status':'success','studyOnly':True,'formalApproval':False,
  'experimentSequenceNo':row['no'],'experimentDisplayNo':label,
  'experimentKey':row['key'],'issueId':row['issue'],
  'experimentIndexVersion':'v1','catalogScope':'one_canvas_project',
  'indexRegistry':'docs/validation/WAR-96/canvas-index/experiment-number-registry-v1.json'}
 ops.append({'type':'add_node','id':ix,'nodeType':'text',
  'title':f'实验编号 · {label}',
  'position':{'x':row['x'],'y':row['y']},'width':235,'height':185,
  'metadata':{**meta,'content':label,'fontSize':56,'role':'experiment-number-large-text'}})
 ops.append({'type':'add_node','id':tx,'nodeType':'text',
  'title':f'{label} · {row["issue"]} / 实验标题',
  'position':{'x':row['x']+255,'y':row['y']},
  'width':row['titleWidth'],'height':185,
  'metadata':{**meta,'content':row['issue']+' · '+row['name']+'\n'+row['sub'],
   'fontSize':28,'role':'experiment-title-large-text',
   'referencedNodeIds':matched}})
assert seen==set(old),(len(seen),len(old),sorted(set(old)-seen))
assert len(ops)==12
payload={
 'schemaVersion':'1.0','projectId':CANVAS,
 'assignmentPolicy':'monotonically increasing project-local experiment numbers; permanent, never reuse; additions within an existing experiment retain the same number',
 'numericScope':'experiment group, not each image/node, not a global number across canvas projects',
 'firstSequence':1,'lastAllocated':6,'nextSequence':7,
 'existingNodesBefore':len(old),'groups':groups,
 'publicationStatus':'INTENT_ONLY_MUST_VERIFY_AFTER_CALL',
 'createdAtUtc':datetime.datetime.now(datetime.timezone.utc).isoformat()
}
PRE.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n')
call('canvas_apply_ops',{'ops':ops})
after=call('canvas_get_state',{})
new={n['id']:n for n in after['nodes']}
assert after['projectId']==CANVAS and after['clientId']==before['clientId']
assert len(new)==len(old)+12
assert len(after.get('connections',[]))==len(before.get('connections',[]))
for k,v in old.items():
 for f in ['type','title','position','metadata']:
  assert new[k][f]==v[f],(k,f)
for op in ops:
 n=new[op['id']]
 assert n['type']=='text' and n['metadata']['experimentSequenceNo'] in range(1,7)
 assert n['metadata']['content']==op['metadata']['content']
# Record actual positions and IDs, never replace an established experiment number.
payload['publicationStatus']='PUBLISHED_AND_READBACK_VERIFIED'
payload['newNodesAfter']=len(new)
payload['newNodeIds']=[op['id'] for op in ops]
payload['existingNodesAndConnectionsPreserved']=True
payload['actualViewport']=after.get('viewport')
payload['independentBrowserVisualPixelCheck']=False
payload['readbackAtUtc']=datetime.datetime.now(datetime.timezone.utc).isoformat()
REG.write_text(json.dumps(payload,ensure_ascii=False,indent=2)+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
print('EXPERIMENT_SEQUENCE_PUBLISHED',json.dumps({
 'projectId':CANVAS,'before':len(old),'after':len(new),'groups':len(groups),
 'next':7,'registrySha256':sha(REG),'idTitles':[(x['no'],x['key']) for x in groups]
},ensure_ascii=False),flush=True)
