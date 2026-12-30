#!/usr/bin/env python3
from pathlib import Path
from PIL import Image
import json,requests,base64,hashlib,io,datetime,time
R=Path(__file__).resolve().parent
LC=R/'layout-control-lc1-v2'
REG=R.parent/'canvas-index/experiment-number-registry-v2.json'
NODE='war96-008-lc1-abcd-compare'
MAIN='war96-008-main-markdown'
PNG=LC/'A-B-C-D-real-Qwen-outputs-contact-sheet.png'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
session=requests.Session();session.headers['x-canvas-agent-token']=cfg['token'];url=cfg['url'].rstrip('/')
def call(name,params):
 res=session.post(url+'/api/tools',json={'name':name,'input':params},timeout=120)
 res.raise_for_status();v=res.json()
 if not v.get('ok'):raise RuntimeError(str(v.get('error')))
 return v['result']
start=now();t0=time.perf_counter_ns()
manifest=json.loads((LC/'ABCD-contact-sheet-manifest.json').read_text())
assert sha(PNG)==manifest['outputSha256']
for item in manifest['input']:assert sha(R/item['path'])==item['sha256']
reg=json.loads(REG.read_text())
assert reg['lastAllocated']==8 and reg['nextSequence']==9
group=next(g for g in reg['groups'] if g['no']==8)
before=call('canvas_get_state',{})
assert before['projectId']==reg['projectId']
old={x['id']:x for x in before['nodes']}
required=['war96-008-qwen-'+v.lower() for v in 'ABCD']
assert all(i in old for i in required+[MAIN]) and NODE not in old
previous=(R/'main-markdown-source-v8.md').read_text().rstrip('\n')
assert old[MAIN]['type']=='markdown:doc' and old[MAIN]['metadata']['content']==previous[:120]+'...'
events=[json.loads(x) for x in (R/'stage-events.jsonl').read_text().splitlines() if x.strip()]
es={}
for v in 'CD':
 es[v]=next(e for e in reversed(events) if e.get('stageId')=='01_qwen_'+v and e.get('status')=='SUCCESS')
res={v:json.loads((R/('qwen_'+v.lower()+'_run_01/result.json')).read_text()) for v in 'ABCD'}
img=Image.open(PNG).convert('RGB')
img.thumbnail((1800,1200),Image.Resampling.LANCZOS)
out=io.BytesIO();img.save(out,'JPEG',quality=83,optimize=True);raw=out.getvalue()
assert len(raw)<700000
positionX=old[MAIN]['position']['x']+7000
metadata={'content':'data:image/jpeg;base64,'+base64.b64encode(raw).decode(),
'mimeType':'image/jpeg','naturalWidth':img.width,'naturalHeight':img.height,'status':'success',
'experimentSequenceNo':8,'experimentKey':'WAR-96-008-MEETING-ROOM','subExperimentId':'008-LC1',
'issueId':'WAR-96','stageId':'LC1_ABCD_comparison','sourcePngPath':str(PNG),
'sourcePngSha256':sha(PNG),'previewJpegSha256':hashlib.sha256(raw).hexdigest(),
'originalSourcesSha256':{v:res[v]['sha256'] for v in 'ABCD'},'seed':96111908,
'studyOnly':True,'formalApproval':False,'reviewStatus':'PENDING_USER',
'note':'One image per condition; no proof of statistical superiority'}
lines=[
'',
'## 008-LC1｜Qwen A/B/C/D 四组对照（实际生成）',
'- **A/B** 是 008 原有结果；**C/D** 是本轮 Qwen 真实新增结果；四组原始图片均有独立节点与冻结 PNG。',
'- 四组相同原始 prompt、seed 96111908、8 steps、1024×576；**唯一变化是参考图**：A 无图，B 白模+俯视，C 抽象俯视，D 抽象俯视+极简视角线。',
'- C：SUCCESS；起点 '+es['C']['startedAtUtc']+'；终点 '+es['C']['endedAtUtc']+'；阶段耗时 '+str(es['C']['wallDurationMs'])+' ms；PNG SHA256 '+res['C']['sha256']+'。',
'- D：SUCCESS；起点 '+es['D']['startedAtUtc']+'；终点 '+es['D']['endedAtUtc']+'；阶段耗时 '+str(es['D']['wallDurationMs'])+' ms；PNG SHA256 '+res['D']['sha256']+'。',
'- **目视单次观察**：B 有明显白模/CG 空间风格；A/C/D 更接近室内摄影。C 可见四椅，但不是严格的东西南北各一把；D 明确可见三椅，第四把无法确认。',
'- 四组均有中央桌、右侧开门区域、红色杯子和笔；但椅子朝向、深度尺度并未进行三维标定。',
'- **初步结论**：本场景 C 更值得进一步测试，但 C 未证明优于纯文本 A；D 没有显示更可靠的椅子数量。',
'- **实验局限**：仅每组一张；原始文字里仍规定具体米数与木/金属材质，尚未单独验证彻底放松外观限制。GPU 纯推理时间 UNKNOWN。',
'- 状态：**等待用户审阅四图对照**，不是正式批准；本轮未进行新 DA3/Blender/H3。']
body=previous+'\n'+'\n'.join(lines)+'\n'
md=R/'main-markdown-source-v9.md'
assert not md.exists();md.write_text(body)
ops=[{'type':'add_node','id':NODE,'nodeType':'image','title':'008-LC1 · Qwen A/B/C/D 真实四图对照',
'x':positionX,'y':760,'width':1890,'height':1200,'metadata':metadata}]
for nid in required:ops.append({'type':'connect_nodes','fromNodeId':nid,'toNodeId':NODE})
ops.append({'type':'update_node','id':MAIN,'metadata':{'content':body,'stageId':'LC1_ABCD_comparison','lastUpdatedAtUtc':now()}})
intent=LC/'comparison-canvas-submit-intent.json'
assert not intent.exists();intent.write_text(json.dumps({'atUtc':now(),'beforeNodeCount':len(old),'plannedId':NODE,'sourceSha256':sha(PNG)},ensure_ascii=False,indent=2)+'\n')
call('canvas_apply_ops',{'ops':ops})
after=call('canvas_get_state',{})
new={n['id']:n for n in after['nodes']}
assert len(new)==len(old)+1 and new[NODE]['metadata']['sourcePngSha256']==sha(PNG)
assert new[MAIN]['type']=='markdown:doc' and new[MAIN]['metadata']['content']==body[:120]+'...'
assert all(new[k]==v for k,v in old.items() if k!=MAIN)
assert len(after['connections'])==len(before['connections'])+4
add=required[2:]+[NODE]
assert all(id not in group['memberNodeIds'] for id in add)
group['memberNodeIds']+=add
group['latestStage']='LC1_ABCD_user_review_pending'
REG.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
receipt={'status':'PASS_API_COMPARISON_PUBLISHED','atUtc':now(),'oldNodeCount':len(old),
'newNodeCount':len(new),'newNodeId':NODE,'newEdges':4,'oldNodesPreserved':True,
'oldConnectionsPreserved':True,'browserPixelsVerified':False,'sourcePngSha256':sha(PNG),
'originalImagesSha256':{v:res[v]['sha256'] for v in 'ABCD'},
'publicationDurationMs':round((time.perf_counter_ns()-t0)/1e6)}
outpath=LC/'comparison-canvas-publication.json'
outpath.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
with (R/'stage-events.jsonl').open('a') as f:
 f.write(json.dumps({'experimentNo':8,'stageId':'LC1_ABCD_compare_publish','attemptNo':1,
 'event':'actual_outputs_comparison_canvas_publication','startedAtUtc':start,'endedAtUtc':now(),
 'wallDurationMs':receipt['publicationDurationMs'],'status':'PASS_API_ONLY',
 'inputPathsWithSha256':[{'path':str(PNG.relative_to(R)),'sha256':sha(PNG)}],
 'outputPathsWithSha256':[{'path':str(outpath.relative_to(R)),'sha256':sha(outpath)}],
 'toolOrModel':'Canvas Agent official API','gpuInferenceMs':None,'notes':'No visual approval yet'},ensure_ascii=False)+'\n')
print('LC1_COMPARISON_PUBLISHED',json.dumps(receipt,ensure_ascii=False),flush=True)
