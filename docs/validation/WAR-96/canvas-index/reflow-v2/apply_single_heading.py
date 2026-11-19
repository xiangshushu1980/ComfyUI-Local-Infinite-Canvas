#!/usr/bin/env python3
"""WAR-96 canvas-index v2: update existing experiment heading nodes in-place,
remove ONLY 6 redundant numbered TXT labels. Preserves all experiment evidence.
"""
from pathlib import Path
import json,hashlib,datetime,requests
HERE=Path(__file__).resolve().parent
INDEX=HERE.parent
V1=INDEX/'experiment-number-registry-v1.json'
V2=INDEX/'experiment-number-registry-v2.json'
assert not V2.exists(),'Do not overwrite v2 registry'
paths=[HERE/x for x in ['pre-title-nodes.json','change-intent.json','post-verification.json']]
assert not any(x.exists() for x in paths),'Do not replay or overwrite an attempted canvas reflow'
reg=json.loads(V1.read_text())
project=reg['projectId']
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token']
base=cfg['url'].rstrip('/')
def call(name, data):
 r=s.post(base+'/api/tools',json={'name':name,'input':data},timeout=60);r.raise_for_status()
 j=r.json()
 if not j.get('ok'):raise RuntimeError(f'{name}: {str(j.get("error"))[:350]}')
 return j['result']
def hashj(value):return hashlib.sha256(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def writex(p,obj):
 with p.open('x') as f:json.dump(obj,f,ensure_ascii=False,indent=2);f.write('\n')
health=s.get(base+'/health',timeout=10).json()
assert health.get('ok') and health.get('hasCanvas') and health.get('clients')==1 and not health.get('codexBusy'),health
before=call('canvas_get_state',{})
assert before.get('projectId')==project, 'Wrong canvas project opened'
nodes={n['id']:n for n in before['nodes']}
assert len(nodes) in (53,54),'Unexpected node count; inspect before modifying'
titles=[
 ('001','001 · WAR-37｜导演预览\nStory / Beat / Shot · 初版审阅'),
 ('002','002 · WAR-42｜Blender / Shot R2\n白模四镜与链路复核'),
 ('003','003 · WAR-96｜B1 结构化布局\nBlender 三视 / 遮罩 / 轮廓'),
 ('004','004 · WAR-96｜A1 Qwen 自由生图\n原始办公室图与盲视觉核对'),
 ('005','005 · WAR-96｜X1 空间一致性\nCPU 参考体 / 四视图 / 深度'),
 ('006','006 · WAR-96｜X2 布局受控 Qwen\n双参考控制图 / 真实结果 / A1 对照')
]
by_label=dict(titles)
assert len(reg['groups'])==6 and len(by_label)==6
old_ids=set()
changed={}
ops=[]
for row in reg['groups']:
 label=f"{row['no']:03d}"
 assert label in by_label
 nid=row['idNodeId'];hid=row['titleNodeId']
 assert nid in nodes and hid in nodes,(label,nid,hid)
 numeral=nodes[nid];title=nodes[hid]
 assert numeral['type']=='text' and title['type']=='text'
 assert (numeral.get('metadata') or {}).get('experimentSequenceNo')==row['no']
 assert (title.get('metadata') or {}).get('experimentSequenceNo')==row['no']
 assert numeral['metadata']['content']==label, 'Numeric TXT was edited by somebody; refuse'
 assert title['metadata'].get('role')=='experiment-title-large-text'
 assert nid not in old_ids and hid not in old_ids
 old_ids.update([nid,hid]);changed[nid]=numeral;changed[hid]=title
 newtitle=f'{label}｜{row["issue"]} · 实验索引'
 newmeta={'content':by_label[label],'fontSize':32,
          'role':'experiment-single-heading-v2',
          'experimentDisplayNo':label,'experimentSequenceNo':row['no'],
          'experimentKey':row['key'],'issueId':row['issue'],
          'replacesLegacyNumericNodeId':nid,
          'experimentIndexVersion':'v2',
          'indexRegistry':'docs/validation/WAR-96/canvas-index/experiment-number-registry-v2.json'}
 ops.append({'type':'update_node','id':hid,
    'patch':{'title':newtitle,'position':numeral['position'],
             'width':title['width']+255,'height':190},
    'metadata':newmeta})
# Applying updates before deleting the redundant numbers is reversible by replaying
# the saved pre-title-nodes. Never delete any actual experiment image/review node.
for row in reg['groups']:
 ops.append({'type':'delete_node','id':row['idNodeId']})
assert len(ops)==12
other={id:n for id,n in nodes.items() if id not in old_ids}
assert len(other)>=41,('unexpected remaining node count',len(other))
pre={
 'atUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),
 'projectId':project,'clientId':before.get('clientId'),
 'preNodeCount':len(nodes),'preConnectionCount':len(before['connections']),
 'preViewport':before.get('viewport'),'preSelectedNodeIds':before.get('selectedNodeIds'),
 'affectedOriginalNodes':changed,
 'otherIds':sorted(other),'otherNodesCanonicalSha256':hashj(other),
 'connections':before['connections'],
 'restoreNote':'If explicitly authorized to roll back: add six original number nodes and update six original title nodes from affectedOriginalNodes. All 41+ other nodes untouched.'
}
writex(paths[0],pre)
writex(paths[1],{'atUTC':pre['atUTC'],'projectId':project,'ops':ops,
      'expectedNodeCount':len(nodes)-6,'oldOtherNodesHash':hashj(other)})
call('canvas_apply_ops',{'ops':ops})
after=call('canvas_get_state',{})
nn={n['id']:n for n in after['nodes']}
assert after['projectId']==project and after.get('clientId')==before.get('clientId')
assert len(nn)==len(nodes)-6,(len(nodes),len(nn))
assert after.get('connections')==before.get('connections'),'Connections changed'
assert {id:n for id,n in nn.items() if id in other}==other,'Non-title nodes unexpectedly changed'
assert set(nn)==(set(nodes)-{r['idNodeId'] for r in reg['groups']})
for row in reg['groups']:
 l=f"{row['no']:03d}"; n=nn[row['titleNodeId']]
 assert n['type']=='text' and n['metadata']['content']==by_label[l]
 assert n['metadata']['fontSize']==32 and n['position']==changed[row['idNodeId']]['position']
 assert n['metadata']['experimentSequenceNo']==row['no']
# no need to move viewport: user may be looking at a different area right now.
out={
 'status':'VERIFIED_SINGLE_HEADING_V2',
 'atUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),
 'projectId':project,'preNodeCount':len(nodes),'postNodeCount':len(nn),
 'modifiedTitleCount':6,'removedRedundantNumberCount':6,
 'originalExperimentMediaAndReviewNodesPreserved':True,
 'connectionsPreserved':True,'unrelatedNodesPreserved':True,
 'viewportPreserved':after.get('viewport')==before.get('viewport'),
 'browserScreenshotVerified':False,
 'currentHeadingIds':[row['titleNodeId'] for row in reg['groups']],
 'deletedNumericNodeIds':[row['idNodeId'] for row in reg['groups']],
 'unrelatedNodeCount':len(other),
}
writex(paths[2],out)
v2={
 'schemaVersion':'2.0','projectId':project,'sourceRegistry':'experiment-number-registry-v1.json',
 'lastAllocated':reg['lastAllocated'],'nextSequence':reg['nextSequence'],
 'assignmentPolicy':reg['assignmentPolicy'],
 'currentPresentation':'one native text heading per experiment with embedded three-digit number',
 'pre':str(paths[0].relative_to(INDEX)),'verification':str(paths[2].relative_to(INDEX)),
 'versionOneHistoricalNotOverwritten':True,
 'groups':[{'no':row['no'],'key':row['key'],'issue':row['issue'],
  'title':by_label[f"{row['no']:03d}"],
  'headingNodeId':row['titleNodeId'],
  'memberNodeIds':row['existingMemberIds'],
  'legacyNumericNodeId':row['idNodeId'],
  'legacyNumericNodeStatus':'removed_after_snapshot',
  'headingFontSizePx':32} for row in reg['groups']]
}
writex(V2,v2)
print('SINGLE_HEADING_UPDATE_COMPLETE',json.dumps({
 'oldCount':len(nodes),'newCount':len(nn),'oldOthers':len(other),
 'groupNumbers':[f"{r['no']:03d}" for r in reg['groups']],
 'registrySha256':hashlib.sha256(V2.read_bytes()).hexdigest()
},ensure_ascii=False),flush=True)
