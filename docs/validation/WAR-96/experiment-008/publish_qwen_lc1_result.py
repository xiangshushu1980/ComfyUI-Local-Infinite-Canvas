import base64,hashlib,io,json,requests,sys,time,datetime
from pathlib import Path
from PIL import Image
R=Path(__file__).resolve().parent
V=sys.argv[1].upper();assert V in ('C','D')
run=R/('qwen_'+V.lower()+'_run_01')
assert (run/'result.json').exists() and (run/'history.json').exists()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token'];base=cfg['url'].rstrip('/')
def call(n,inp):
 r=s.post(base+'/api/tools',json={'name':n,'input':inp},timeout=110)
 r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j['result']
start=now();t0=time.perf_counter_ns()
before=call('canvas_get_state',{})
assert before['projectId']=='BjDW-xgNb_3E5WpH1QZj3'
old={n['id']:n for n in before['nodes']}
main='war96-008-main-markdown';nid='war96-008-qwen-'+V.lower()
refs=['war96-008-lc1-c-anchor-layout','war96-008-lc1-d-view-scaffold']
assert main in old and nid not in old and all(x in old for x in refs)
request=json.loads((R/'request-frozen.json').read_text())
res=json.loads((run/'result.json').read_text())
assert res['seed']==request['seed'] and sha(run/'output-00.png')==res['sha256']
assert len(res['references'])==(1 if V=='C' else 2)
events=[json.loads(s) for s in (R/'stage-events.jsonl').read_text().splitlines()]
evt=[e for e in events if e['stageId']=='01_qwen_'+V and e['status']=='SUCCESS'][-1]
img=Image.open(run/'output-00.png').convert('RGB')
b=io.BytesIO();img.save(b,'JPEG',quality=82,optimize=True);binary=b.getvalue()
assert len(binary)<500000
x=old[main]['position']['x']+(7000 if V=='C' else 8000);y=100
meta={'content':'data:image/jpeg;base64,'+base64.b64encode(binary).decode(),
'mimeType':'image/jpeg','naturalWidth':img.width,'naturalHeight':img.height,'status':'success',
'experimentSequenceNo':8,'experimentKey':'WAR-96-008-MEETING-ROOM','subExperimentId':'008-LC1',
'issueId':'WAR-96','stageId':'01_qwen_'+V,'sourcePngPath':str(run/'output-00.png'),
'sourcePngSha256':sha(run/'output-00.png'),'previewJpegSha256':hashlib.sha256(binary).hexdigest(),
'requestSha256':sha(R/'request-frozen.json'),'workflowSha256':sha(run/'workflow.json'),
'promptId':res['promptId'],'seed':res['seed'],'referenceCount':len(res['references']),
'startedAtUtc':evt['startedAtUtc'],'endedAtUtc':evt['endedAtUtc'],
'wallDurationMs':evt['wallDurationMs'],'gpuInferenceMs':None,'studyOnly':True,'formalApproval':False}
ops=[{'type':'add_node','nodeType':'image','id':nid,'title':'008-LC1 / Qwen '+V+' 真实生成（对照）',
'x':x,'y':y,'width':900,'height':510,'metadata':meta},
{'type':'connect_nodes','fromNodeId':'war96-008-frozen-raw-prompt','toNodeId':nid}]
ops.append({'type':'connect_nodes','fromNodeId':refs[0],'toNodeId':nid})
if V=='D':
 ops.append({'type':'connect_nodes','fromNodeId':refs[1],'toNodeId':nid})
source=R/('main-markdown-source-v'+('6' if V=='C' else '7')+'.md')
body=source.read_text().rstrip('\n')
body+=('\n\n## 1'+V+' · Qwen '+V+' 实际生成\n'
'- 状态 **SUCCESS**；统一提示词/seed：'+str(request['seed'])+'\n'
'- 输入参考图 '+('1（仅抽象俯视锚点）' if V=='C' else '2（抽象俯视锚点 + 稀疏视角图）')+'\n'
'- 开始 '+evt['startedAtUtc']+'；结束 '+evt['endedAtUtc']+'\n'
'- 本阶段总耗时 '+str(evt['wallDurationMs'])+' ms；纯 GPU 推理时间 UNKNOWN\n'
'- ComfyUI prompt ID '+res['promptId']+'\n'
'- PNG SHA '+res['sha256']+'；独立视觉审阅未完成\n')
version='7' if V=='C' else '8'
md=R/('main-markdown-source-v'+version+'.md')
assert not md.exists()
md.write_text(body+'\n')
ops.append({'type':'update_node','id':main,'metadata':{'content':body,'stageId':'01_qwen_'+V,'lastUpdatedAtUtc':now()}})
intent={'atUtc':now(),'variant':V,'priorCount':len(old),'plannedNode':nid,'imageSha':sha(run/'output-00.png')}
(R/('canvas-qwen-'+V+'-intent.json')).write_text(json.dumps(intent,ensure_ascii=False,indent=2)+'\n')
call('canvas_apply_ops',{'ops':ops})
after=call('canvas_get_state',{})
n={v['id']:v for v in after['nodes']}
assert len(n)==len(old)+1
assert n[nid]['type']=='image' and n[nid]['metadata']['sourcePngSha256']==res['sha256']
assert n[main]['type']=='markdown:doc' and n[main]['metadata']['content']==body[:120]+'...'
assert all(n[k]==v for k,v in old.items() if k!=main)
assert len(after['connections'])==len(before['connections'])+(2 if V=='C' else 3)
receipt={'status':'PUBLISHED_API_ONLY','variant':V,'nodeId':nid,'priorCount':len(old),'afterCount':len(n),'oldNodesPreserved':True,'oldConnectionsPreserved':True,'newConnections':2 if V=='C' else 3,'imageSha':res['sha256'],'browserPixelsVerified':False,'startedAtUtc':start,'endedAtUtc':now(),'durationMs':round((time.perf_counter_ns()-t0)/1e6)}
rec=R/('canvas-qwen-'+V+'-publication.json');rec.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
with (R/'stage-events.jsonl').open('a') as f:
 f.write(json.dumps({'experimentNo':8,'stageId':'01_canvas_publish_'+V,'attemptNo':1,'event':'stage_incremental_publication','startedAtUtc':start,'endedAtUtc':now(),'wallDurationMs':receipt['durationMs'],'status':'PASS_API_ONLY','inputPathsWithSha256':[{'path':str(run/'output-00.png'),'sha256':res['sha256']}],'outputPathsWithSha256':[{'path':str(rec),'sha256':sha(rec)}],'toolOrModel':'Canvas Agent','notes':'Browser pixels not independently verified'},ensure_ascii=False)+'\n')
print('008_QWEN_'+V+'_PUBLISHED',json.dumps(receipt,ensure_ascii=False))
