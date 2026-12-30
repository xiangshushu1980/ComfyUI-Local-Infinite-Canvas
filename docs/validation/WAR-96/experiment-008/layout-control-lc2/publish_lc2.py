#!/usr/bin/env python3
"""008-LC2 official Canvas Agent publication: prompt+two reference diagrams, nine real Qwen outputs, 3x3 montage."""
from pathlib import Path
from PIL import Image
import json,hashlib,requests,base64,io,datetime,time
R=Path(__file__).resolve().parent;P=R.parent;LC1=P/'layout-control-lc1-v2'
REG=P.parent/'canvas-index/experiment-number-registry-v2.json'
req=json.loads((R/'request-frozen.json').read_text())
seeds=req['seeds'];modes=list(req['groups'])
assert seeds==[96111921,96111922,96111923] and modes==['P','C','D']
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(p,j):
 p=Path(p);assert not p.exists(),str(p)
 p.write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n')
def image_meta(p,large=False):
 im=Image.open(p).convert('RGB')
 if large:im.thumbnail((1960,1300),Image.Resampling.LANCZOS)
 b=io.BytesIO();im.save(b,'JPEG',quality=78 if large else 85,optimize=True)
 raw=b.getvalue()
 assert len(raw)<800000,('Image too large',len(raw))
 return {'content':'data:image/jpeg;base64,'+base64.b64encode(raw).decode(),'mimeType':'image/jpeg',
 'naturalWidth':im.width,'naturalHeight':im.height,'status':'success',
 'sourcePngPath':str(p),'sourcePngSha256':sha(p),'previewJpegSha256':hashlib.sha256(raw).hexdigest()}
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token'];apiurl=cfg['url'].rstrip('/')+'/api/tools'
def api(name,data):
 r=s.post(apiurl,json={'name':name,'input':data},timeout=120)
 r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j['result']
def state():
 a=api('canvas_get_state',{})
 assert a['projectId']=='BjDW-xgNb_3E5WpH1QZj3'
 return a
def apply_and_check(ops,addIds,receipt,updateMain=False):
 before=state();old={n['id']:n for n in before['nodes']}
 assert all(i not in old for i in addIds)
 intent=receipt.with_name(receipt.stem+'-intent.json')
 save(intent,{'atUtc':now(),'oldNodes':len(old),'oldEdges':len(before['connections']),'addIds':addIds,'mainUpdated':updateMain})
 api('canvas_apply_ops',{'ops':ops})
 after=state();new={n['id']:n for n in after['nodes']}
 assert len(new)==len(old)+len(addIds)
 assert all(i in new for i in addIds)
 assert all(new[k]==v for k,v in old.items() if not(updateMain and k=='war96-008-main-markdown'))
 assert len(after['connections'])==len(before['connections'])+sum(o['type']=='connect_nodes' for o in ops)
 save(receipt,{'status':'PASS_OFFICIAL_CANVAS_API','atUtc':now(),'oldNodes':len(old),
 'newNodes':len(new),'addIds':addIds,'oldNodesPreserved':True,
 'oldEdgesPreserved':True,'browserPixelsVerified':False})
 print('LC2_CANVAS_PUBLISHED',receipt.name,len(new),flush=True)
 return after
main='war96-008-main-markdown'
snap=state();old={n['id']:n for n in snap['nodes']}
source=(P/'main-markdown-source-v9.md').read_text().rstrip('\n')
assert old[main]['type']=='markdown:doc'
assert old[main]['metadata']['content']==source[:120]+'...','Main changed; inspect first'
assert not any(n['id'].startswith('war96-008-lc2-') for n in snap['nodes'])
x0=old[main]['position']['x']+10800
base={'experimentSequenceNo':8,'experimentKey':'WAR-96-008-MEETING-ROOM',
'issueId':'WAR-96','subExperimentId':'008-LC2','studyOnly':True,'formalApproval':False}
inputIds=['war96-008-lc2-prompt','war96-008-lc2-reference-c','war96-008-lc2-reference-d']
ops=[{'type':'add_node','id':inputIds[0],'nodeType':'text',
'title':'008-LC2｜新版共同 Prompt（比例/通道/Blocking）',
'x':x0,'y':80,'width':850,'height':750,
'metadata':dict(base,content=req['prompt'],fontSize=16,promptSha256=req['promptSha256'],
 stageId='LC2_prompt_input',seedList=seeds)}]
for j,name in enumerate(['C-anchor-only-topdown.png','D-minimal-view-scaffold.png']):
 path=LC1/name;assert sha(path)==req['references'][j]['sha256']
 ops.append({'type':'add_node','id':inputIds[j+1],'nodeType':'image',
 'title':'008-LC2｜'+('C/D 共用的抽象俯视输入' if j==0 else 'D 额外输入：极简透视线框'),
 'x':x0,'y':880+j*550,'width':850,'height':480,
 'metadata':dict(base,**image_meta(path),stageId='LC2_reference_input',referenceFor=['C','D'] if j==0 else ['D'])})
apply_and_check(ops,inputIds,R/'canvas-input-published.json')
events=[json.loads(x) for x in (R/'stage-events.jsonl').read_text().splitlines() if x.strip()]
sourceMeta={}
for k,seed in enumerate(seeds):
 ops=[];newids=[]
 for j,v in enumerate(modes):
  run=R/('run_'+v+'_'+str(seed))
  data=json.loads((run/'result.json').read_text())
  wf=json.loads((run/'workflow.json').read_text())
  assert data['sha256']==sha(run/'output-00.png') and data['seed']==seed
  assert len(data['references'])==len(req['groups'][v])
  assert wf['5']['inputs']['prompt']==req['prompt'] and wf['7']['inputs']['seed']==seed and wf['7']['inputs']['steps']==8
  lease=json.loads((run/'lease-final.json').read_text())
  assert lease.get('release',{}).get('code')==0
  event=next(x for x in reversed(events) if x.get('stageId')=='LC2_qwen_'+v+'_'+str(seed) and x['status']=='SUCCESS')
  nid='war96-008-lc2-'+v.lower()+'-'+str(seed)
  newids.append(nid)
  meta=dict(base,**image_meta(run/'output-00.png'),stageId='LC2_qwen_'+v+'_'+str(seed),
    seed=seed,promptSha256=req['promptSha256'],referenceCount=len(data['references']),
    startedAtUtc=event['startedAtUtc'],endedAtUtc=event['endedAtUtc'],
    wallDurationMs=event['wallDurationMs'],gpuInferenceMs=None,reviewStatus='AWAITING_USER')
  ops.append({'type':'add_node','id':nid,'nodeType':'image',
  'title':'008-LC2｜'+v+' / seed '+str(seed)+'（真实生成）',
  'x':x0+980+j*960,'y':80+k*630,'width':900,'height':510,'metadata':meta})
  ops.append({'type':'connect_nodes','fromNodeId':inputIds[0],'toNodeId':nid})
  if v!='P':ops.append({'type':'connect_nodes','fromNodeId':inputIds[1],'toNodeId':nid})
  if v=='D':ops.append({'type':'connect_nodes','fromNodeId':inputIds[2],'toNodeId':nid})
  sourceMeta[(v,seed)]={'sha':data['sha256'],'duration':event['wallDurationMs']}
 apply_and_check(ops,newids,R/('canvas-seed-'+str(seed)+'-published.json'))
contact=R/'P-C-D-x3-contact-sheet.png'
assert contact.is_file() and sha(contact)==json.loads((R/'contact-sheet-manifest.json').read_text())['sha256']
contactId='war96-008-lc2-3x3-contact'
lines=['','## 008-LC2 · P/C/D × 三个 seed：真实生成对照',
'- 目的：检查纯提示词是否足以生成比例自然、通道通畅、适合镜头与人物 Blocking 的室内。',
'- 三组使用相同新版工作型 Prompt、相同 seed（96111921/22/23）、Qwen Image 2.1 Turbo INT8、1024×576、8 steps。',
'- P 无参考，C 为抽象俯视图，D 为抽象俯视 + 极简透视线框；新的 Prompt 不限制精确米数或家具材质。',
'- 本轮九张 Qwen 已真实成功并保存，且全都附带 ComfyUI workflow/history、来源、SHA 和时间；GPU-only 时长 UNKNOWN。',
'','| Seed | P 无图耗时 (ms) | C 俯视锚点 (ms) | D 双弱参考 (ms) |',
'| --- | ---: | ---: | ---: |']
for seed in seeds:
 lines.append('| '+str(seed)+' | '+' | '.join(str(sourceMeta[(v,seed)]['duration']) for v in modes)+' |')
lines.extend(['- 9 原图对照 PNG SHA256 '+sha(contact),
'- 这是单一会议室及三个 seed 的小样本；视觉判断、通道实际碰撞、Blender 一致性及导演镜头可用性均等待审阅。',
'- 实际输入、输出和局部对照节点均保留，用户正式批准状态为未批准；未运行新的 DA3、Blender 或 H3。'])
text=source+'\n'+'\n'.join(lines)+'\n'
md=P/'main-markdown-source-v10.md';assert not md.exists();md.write_text(text)
ops=[{'type':'add_node','id':contactId,'nodeType':'image',
'title':'008-LC2｜P/C/D × 3 seed 真实九宫格',
'x':x0+980,'y':2200,'width':2800,'height':1770,
'metadata':dict(base,**image_meta(contact,large=True),stageId='LC2_9_real_output_comparison',
 userReviewStatus='AWAITING_USER',sourceNineSha256=[sourceMeta[(v,seed)]['sha'] for seed in seeds for v in modes])}]
for seed in seeds:
 for v in modes:
  ops.append({'type':'connect_nodes','fromNodeId':'war96-008-lc2-'+v.lower()+'-'+str(seed),'toNodeId':contactId})
ops.append({'type':'update_node','id':main,'metadata':{'content':text,'stageId':'LC2_review_pending','lastUpdatedAtUtc':now()}})
after=apply_and_check(ops,[contactId],R/'canvas-contact-published.json',updateMain=True)
reg=json.loads(REG.read_text())
assert reg['lastAllocated']==8 and reg['nextSequence']==9
group=next(z for z in reg['groups'] if z['no']==8)
added=inputIds+['war96-008-lc2-'+v.lower()+'-'+str(seed) for seed in seeds for v in modes]+[contactId]
assert all(i not in group['memberNodeIds'] for i in added)
group['memberNodeIds']+=added
group['latestStage']='LC2_9_generated_review_pending'
REG.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
readme=R/'README.md';assert not readme.exists()
readme.write_text('# 008-LC2 · Pure Prompt vs Weak Layout\n\nNine Qwen images generated and published to existing Canvas; user review pending.\n\n'
'P text-only; C abstract topdown anchor; D anchor plus sparse perspective. Common prompt, seeds 96111921–23, Qwen Image 2.1 Turbo 8 steps. '
'See request-frozen.json, stage-events.jsonl, run_* directories and P-C-D-x3-contact-sheet.png for immutable inputs, results, model histories, timestamps and SHA. '
'The local nine-image comparison does not prove actual walkability or multiple camera consistency. GPU-only time UNKNOWN. '
'Existing historical nodes preserved, no H3/DA3/Blender run, no production code edits.\n')
print('LC2_FULL_PUBLICATION_PASS',len(after['nodes']),'newIds',len(added),'contactSha',sha(contact),'readmeSha',sha(readme),flush=True)
