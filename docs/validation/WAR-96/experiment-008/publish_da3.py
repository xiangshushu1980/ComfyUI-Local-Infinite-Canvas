from pathlib import Path
import requests,base64,hashlib,io,json,datetime,time
from PIL import Image
R=Path(__file__).resolve().parent
D=R/'da3_b_run_01'
regp=R.parent/'canvas-index/experiment-number-registry-v2.json'
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token'];base=cfg['url'].rstrip('/')
def call(n,i):
 r=s.post(base+'/api/tools',json={'name':n,'input':i},timeout=120)
 r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j['result']
start=now();t0=time.perf_counter_ns()
result=json.loads((D/'result.json').read_text())
event=[json.loads(x) for x in (R/'stage-events.jsonl').read_text().splitlines() if x.strip()]
event=[e for e in event if e.get('stageId')=='02_da3_qwen_b'][-1]
assert event['status']=='SUCCESS'
before=call('canvas_get_state',{})
old={n['id']:n for n in before['nodes']}
main='war96-008-main-markdown'
ids=['war96-008-da3-depth','war96-008-da3-confidence']
assert main in old and all(i not in old for i in ids)
x=old[main]['position']['x']+3700
ops=[]
for j,(kind,fn) in enumerate([('depth','depth.png'),('confidence','confidence.png')]):
 p=D/fn;im=Image.open(p).convert('RGB')
 b=io.BytesIO();im.save(b,'JPEG',quality=82,optimize=True);raw=b.getvalue()
 assert len(raw)<400000
 meta={'content':'data:image/jpeg;base64,'+base64.b64encode(raw).decode(),'mimeType':'image/jpeg','naturalWidth':im.width,'naturalHeight':im.height,'status':'success','experimentSequenceNo':8,'experimentKey':'WAR-96-008-MEETING-ROOM','issueId':'WAR-96','stageId':'02_da3_b','sourcePngPath':str(p),'sourcePngSha256':sha(p),'sourceInputSha256':result['source_png_sha256'],'glbSourceSha256':sha(D/'surface.glb'),'previewJpegSha256':hashlib.sha256(raw).hexdigest(),'startAtUtc':event['startedAtUtc'],'endAtUtc':event['endedAtUtc'],'wallDurationMs':event['wallDurationMs'],'gpuInferenceMs':None,'evidenceKind':'DA3 mono normalized '+kind,'studyOnly':True,'formalApproval':False}
 ops.append({'type':'add_node','id':ids[j],'nodeType':'image','title':'008 · DA3 Base '+kind+'（B 图实际分析）','x':x,'y':880+j*520,'width':870,'height':490,'metadata':meta})
 ops.append({'type':'connect_nodes','fromNodeId':'war96-008-qwen-b','toNodeId':ids[j]})
body=(R/'main-markdown-source-v4.md').read_text().rstrip('\n')
body+=('\n\n## 2 · DA3 Base / Qwen B\n'
'- 状态 **SUCCESS**；输入 Qwen B sha '+result['source_png_sha256'][:18]+'…\n'
'- 开始 '+event['startedAtUtc']+'；结束 '+event['endedAtUtc']+'；总时长 '+str(event['wallDurationMs'])+'ms\n'
'- 真实 depth / confidence / 单视角 GLB 已冻结；GLB sha '+sha(D/'surface.glb')+'\n'
'- 观察：大块墙/地/桌/四椅/门有可见深度，小红杯与笔缺少可靠独立几何；俯视形变留 Blender 审核\n'
'- 限制：未恢复可用的绝对尺度、背面、唯一小件实例；纯 GPU 推理 UNKNOWN\n')
p=R/'main-markdown-source-v5.md';assert not p.exists();p.write_text(body+'\n')
ops.append({'type':'update_node','id':main,'metadata':{'content':body,'stageId':'02_da3_b','lastUpdatedAtUtc':now()}})
intent={'status':'about_to_submit','atUtc':now(),'beforeCount':len(old),'plannedIds':ids,'sha':[sha(D/'depth.png'),sha(D/'confidence.png')],'glbSha':sha(D/'surface.glb')}
(R/'canvas-da3-submit-intent.json').write_text(json.dumps(intent,ensure_ascii=False,indent=2)+'\n')
call('canvas_apply_ops',{'ops':ops})
after=call('canvas_get_state',{})
n={v['id']:v for v in after['nodes']}
assert len(n)==len(old)+2 and len(after['connections'])==len(before['connections'])+2
assert n[main]['type']=='markdown:doc' and n[main]['metadata']['content']==body[:120]+'...'
assert all(n[k]==v for k,v in old.items() if k!=main)
for k in ids:assert n[k]['type']=='image'
report={'status':'PASS_CANVAS_API','before':len(old),'after':len(n),'newNodeIds':ids,'oldNodesPreserved':True,'oldConnectionsPreserved':True,'glbSha':sha(D/'surface.glb'),'browserPixelVerified':False,'finishedAtUtc':now(),'durationMs':round((time.perf_counter_ns()-t0)/1e6)}
rec=R/'canvas-da3-publication.json';rec.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
reg=json.loads(regp.read_text());group=[g for g in reg['groups'] if g['no']==8][0]
assert all(k not in group['memberNodeIds'] for k in ['war96-008-qwen-a','war96-008-qwen-b']+ids)
group['memberNodeIds']+=['war96-008-qwen-a','war96-008-qwen-b']+ids
group['latestStage']='02_da3_b'
regp.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
with (R/'stage-events.jsonl').open('a') as f:
 f.write(json.dumps({'experimentNo':8,'stageId':'02_canvas_publish','attemptNo':1,'event':'depth_confidence_incremental_publication','startedAtUtc':start,'endedAtUtc':now(),'wallDurationMs':report['durationMs'],'status':'PASS_API_ONLY','inputPathsWithSha256':[{'path':str(D/'surface.glb'),'sha256':sha(D/'surface.glb')}],'outputPathsWithSha256':[{'path':str(rec),'sha256':sha(rec)}],'toolOrModel':'Canvas Agent','notes':'GLB path+sha in metadata; actual GLB preview requires Blender; browser pixels UNKNOWN'},ensure_ascii=False)+'\n')
print('008_DA3_CANVAS_PASS',json.dumps(report,ensure_ascii=False))
