import json,hashlib,io,base64,requests,time,datetime
from PIL import Image
from pathlib import Path
R=Path(__file__).resolve().parent; ROOT=R.parent
regp=ROOT/'canvas-index/experiment-number-registry-v2.json'
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token'];base=cfg['url'].rstrip('/')
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def call(n,i={}):
 r=s.post(base+'/api/tools',json={'name':n,'input':i},timeout=110);r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j['result']
t0=time.perf_counter_ns();start=now()
req=json.loads((R/'request-frozen.json').read_text())
man=json.loads((R/'stage0-manifest.json').read_text())
reg=json.loads(regp.read_text())
assert (reg['lastAllocated'],reg['nextSequence'])==(7,8)
assert not any(g['no']==8 for g in reg['groups'])
before=call('canvas_get_state',{})
assert before['projectId']==reg['projectId']
old={n['id']:n for n in before['nodes']}
main='war96-008-main-markdown'
assert old[main]['type']=='markdown:doc'
x=old[main]['position']['x']
pnode='war96-008-frozen-raw-prompt'
refids=['war96-008-ref-perspective','war96-008-ref-topdown']
assert not any(i in old for i in [pnode]+refids)
meta={'experimentSequenceNo':8,'issueId':'WAR-96','stageId':'00_input','studyOnly':True,'formalApproval':False}
ops=[{'type':'add_node','id':pnode,'nodeType':'text','title':'008 / Qwen A+B 原始提示词输入','x':x+840,'y':80,'width':880,'height':770,'metadata':dict(meta,content=req['prompt'],fontSize=17,promptSha256=hashlib.sha256(req['prompt'].encode()).hexdigest(),seed=req['seed'])}]
for i,r in enumerate(req['references']):
 p=Path(r['path']);assert sha(p)==r['sha256']
 im=Image.open(p).convert('RGB');b=io.BytesIO();im.save(b,'JPEG',quality=88,optimize=True);raw=b.getvalue()
 ops.append({'type':'add_node','id':refids[i],'nodeType':'image','title':'008 / Qwen B 实际输入图 '+('①主透视' if i==0 else '②北上俯视'),'x':x+1760,'y':930+i*540,'width':870,'height':490,'metadata':dict(meta,content='data:image/jpeg;base64,'+base64.b64encode(raw).decode(),mimeType='image/jpeg',naturalWidth=1024,naturalHeight=576,status='success',sourcePngPath=r['path'],sourcePngSha256=r['sha256'],previewJpegSha256=hashlib.sha256(raw).hexdigest(),usedBy='Qwen B two references')})
code=chr(96)*3
body=(
 '# 008 · WAR-96｜会议室端到端实验\n\n## 0. 冻结场景、CPU 参考（非生成图）\n'
 '- 中央桌 / 东墙单门 / 四椅朝桌 / 唯一红杯与笔 / 无人物\n'
 '- 假设房间 5.5 × 4.2 × 2.8 m；北↑、东→；米数为候选非测量真值\n'
 '- Qwen A/B 固定同一 prompt + seed '+str(req['seed'])+'；1024×576 / 8 steps\n'
 '- B 真正使用两张 CPU 参考：主透视 '+req['references'][0]['sha256'][:12]+'… / 俯视 '+req['references'][1]['sha256'][:12]+'…\n'
 '- CPU 参考构造 '+man['startAtUtc']+' → '+man['endAtUtc']+'；'+str(man['cpuPrepDurationMs'])+'ms；PASS\n'
 '- 主 Markdown 类型与更新 API 已证实；浏览器像素及完整内容保真 UNKNOWN\n'
 '\n## Qwen A+B 原始完全相同提示词\n'+code+'text\n'+req['prompt']+'\n'+code+'\n'
 '\n## 1. Qwen A/B：待执行\n## 2. DA3：待执行\n## 3. Blender 共享多视 + 修订：待执行\n## 4. 人工审核：未批准\n')
(R/'main-markdown-source-v2.md').write_text(body)
ops.append({'type':'update_node','id':main,'metadata':{'content':body,'stageId':'00_input','lastUpdatedAtUtc':now()}})
intent={'time':now(),'priorCount':len(old),'oldNodeIds':list(old),'addIds':[pnode]+refids,'updateId':main,'registryBeforeSha':sha(regp)}
(R/'canvas-stage0-submit-intent.json').write_text(json.dumps(intent,ensure_ascii=False,indent=2))
call('canvas_apply_ops',{'ops':ops})
after=call('canvas_get_state',{})
new={n['id']:n for n in after['nodes']}
assert len(new)==len(old)+3
assert new[main]['type']=='markdown:doc' and new[main]['metadata']['content']==body[:120]+'...'
assert new[pnode]['metadata']['content']==req['prompt'][:120]+'...'
assert all(new[k]['type']=='image' for k in refids)
assert all(new[k]==v for k,v in old.items() if k!=main)
assert before['connections']==after['connections']
receipt={'status':'PASS_API_PUBLISH_VISUAL_UNKNOWN','startedAtUtc':start,'endedAtUtc':now(),'beforeNodeCount':len(old),'afterNodeCount':len(new),'mainNodeId':main,'inputNodeIds':[pnode]+refids,'oldNodesPreserved':True,'oldConnectionsPreserved':True,'requestSha':sha(R/'request-frozen.json'),'refShas':[r['sha256'] for r in req['references']],'browserPixelVerified':False}
(R/'canvas-stage0-publication.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
reg['lastAllocated']=8;reg['nextSequence']=9
reg['currentPresentation']='001–006 native text; 007 six images, Markdown blocked; 008 Markdown via public add(text)->update(type), browser pixel UNKNOWN'
reg['groups'].append({'no':8,'key':'WAR-96-008-MEETING-ROOM','issue':'WAR-96','title':'008 · WAR-96｜会议室端到端','mainMarkdownNodeId':main,'mainMarkdownStatus':'API_VERIFIED_BROWSER_VISUAL_UNKNOWN','memberNodeIds':[main,pnode]+refids,'evidencePath':'../experiment-008/canvas-stage0-publication.json','formalApproval':False,'createdAtUtc':now()})
regp.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
end=now();ms=round((time.perf_counter_ns()-t0)/1e6)
event={'experimentNo':8,'stageId':'00_canvas_publish','attemptNo':1,'event':'input_publication_and_number_allocation','startedAtUtc':start,'endedAtUtc':end,'wallDurationMs':ms,'status':'PASS_API_ONLY','inputPathsWithSha256':[{'path':'request-frozen.json','sha256':sha(R/'request-frozen.json')}],'outputPathsWithSha256':[{'path':'canvas-stage0-publication.json','sha256':sha(R/'canvas-stage0-publication.json')},{'path':'../canvas-index/experiment-number-registry-v2.json','sha256':sha(regp)}],'toolOrModel':'Canvas Agent','queueWaitMs':None,'gpuInferenceMs':None,'renderMs':None,'agentThinkingMs':None,'notes':'001–007 preserved; browser pixel UNKNOWN'}
with (R/'stage-events.jsonl').open('a') as f:f.write(json.dumps(event,ensure_ascii=False)+'\n')
print('STAGE0_PUBLISHED',json.dumps({'before':len(old),'after':len(new),'registryNext':9,'main':main,'durationMs':ms,'registrySha':sha(regp)},ensure_ascii=False))
