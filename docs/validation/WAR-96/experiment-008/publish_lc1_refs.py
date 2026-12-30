#!/usr/bin/env python3
"""008 LC1 reference image publication; current Canvas official Agent API only."""
from pathlib import Path
from PIL import Image
import hashlib,io,base64,json,requests,time,datetime
R=Path(__file__).resolve().parent
LC=R/'layout-control-lc1-v2'
REG=R.parent/'canvas-index/experiment-number-registry-v2.json'
def sh(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token'];url=cfg['url'].rstrip('/')
def call(n,i):
 r=s.post(url+'/api/tools',json={'name':n,'input':i},timeout=120);r.raise_for_status();v=r.json()
 if not v.get('ok'):raise RuntimeError(str(v.get('error')))
 return v['result']
start=now();t0=time.perf_counter_ns()
manifest=json.loads((LC/'reference-manifest.json').read_text())
reg=json.loads(REG.read_text());assert reg['lastAllocated']==8 and reg['nextSequence']==9
group=next(g for g in reg['groups'] if g['no']==8)
before=call('canvas_get_state',{})
assert before['projectId']==reg['projectId']
old={x['id']:x for x in before['nodes']}
main='war96-008-main-markdown';prompt='war96-008-frozen-raw-prompt'
ids=['war96-008-lc1-c-anchor-layout','war96-008-lc1-d-view-scaffold']
assert all(x not in old and x not in group['memberNodeIds'] for x in ids)
existing=(R/'main-markdown-source-v5.md').read_text().rstrip('\n')
assert old[main]['type']=='markdown:doc' and old[main]['metadata']['content']==existing[:120]+'...'
ops=[]
baseX=old[main]['position']['x']
for j,(nid,fn) in enumerate(zip(ids,['C-anchor-only-topdown.png','D-minimal-view-scaffold.png'])):
 p=LC/fn;image=Image.open(p).convert('RGB')
 record=next(z for z in manifest['images'] if z['path'].endswith('/'+fn))
 assert sh(p)==record['sha256'] and image.size==(1024,576)
 b=io.BytesIO();image.save(b,'JPEG',quality=92,optimize=True);raw=b.getvalue()
 assert len(raw)<400000
 meta={'content':'data:image/jpeg;base64,'+base64.b64encode(raw).decode(),
 'mimeType':'image/jpeg','naturalWidth':1024,'naturalHeight':576,'status':'success',
 'experimentSequenceNo':8,'experimentKey':'WAR-96-008-MEETING-ROOM',
 'issueId':'WAR-96','subExperimentId':'008-LC1','stageId':'LC1_candidate_input',
 'sourcePngPath':str(p),'sourcePngSha256':sh(p),'previewJpegSha256':hashlib.sha256(raw).hexdigest(),
 'frozenSceneSha256':manifest['inputSceneSha256'],
 'referenceMode':'C_topdown_anchors' if j==0 else 'D_extra_sparse_view',
 'notGeneratedByQwen':True,'qwenRunsThisStage':0,'studyOnly':True,'formalApproval':False,
 'reviewStatus':'AWAITING_USER_REVIEW','createdAtUtc':manifest['startedAtUtc']}
 ops.append({'type':'add_node','id':nid,'nodeType':'image','title':('008-LC1 · C 输入｜空间锚点' if j==0 else '008-LC1 · D 追加｜视角关系'),
             'x':baseX+4780+j*950,'y':90,'width':900,'height':510,'metadata':meta})
 ops.append({'type':'connect_nodes','fromNodeId':prompt,'toNodeId':nid})
ops.append({'type':'connect_nodes','fromNodeId':ids[0],'toNodeId':ids[1]})
section=(
 '\n\n## 008-LC1 · Qwen 弱布局控制图（等待审阅）\n'
 '- 本阶段仅制作/发布两张 CPU 程序输入图；Qwen C/D 尚未运行，没有 GPU 消耗。\n'
 '- **强控制**：东墙单门、中央会议桌区、四个椅位、朝向、通道意图。\n'
 '- **弱控制**：家具精确尺寸、相对间距、镜头角度；仅为功能占位锚点。\n'
 '- **Qwen 自由**：家具具体轮廓、款式、材料、颜色、装修、灯光、真实摄影表现。\n'
 '- 杯子和笔只在文字提示词中，不在参考图中画形状。\n'
 '- **C**：纯俯视锚点图（圆圈=座位，箭头=朝向，虚线区域=桌子大致位置，不是桌子外形）。\n'
 '- **D**：复用 C 图，追加极简视角关系图，无任何家具立体模型。\n'
 '- 参考图基于冻结的场景布局假设，而非 DA3 测得的米制数据。\n'
 '- CPU 绘制：'+manifest['startedAtUtc']+' → '+manifest['endedAtUtc']+'；'+str(manifest['wallDurationMs'])+'ms。\n'
 '- C 图片 SHA256：'+manifest['images'][0]['sha256']+'\n'
 '- D 图片 SHA256：'+manifest['images'][1]['sha256']+'\n'
 '- 结论：输入候选已制作；**尚未验证实际 Qwen 控制效果**。需要用户审阅后运行。\n')
text=existing+section
md=R/'main-markdown-source-v6.md'
assert not md.exists();md.write_text(text+'\n')
ops.append({'type':'update_node','id':main,'metadata':{'content':text,'stageId':'LC1_candidate_input','lastUpdatedAtUtc':now()}})
intent=LC/'canvas-publish-intent.json'
intent.write_text(json.dumps({'stage':'008-LC1-C-D','atUtc':now(),'oldNodeCount':len(old),'plannedNodes':ids,'existingMarkdownSha':sh(R/'main-markdown-source-v5.md')},ensure_ascii=False,indent=2)+'\n')
call('canvas_apply_ops',{'ops':ops})
after=call('canvas_get_state',{})
new={x['id']:x for x in after['nodes']}
assert len(new)==len(old)+2
assert new[main]['type']=='markdown:doc' and new[main]['metadata']['content']==text[:120]+'...'
assert all(new[x]==value for x,value in old.items() if x!=main)
assert len(after['connections'])==len(before['connections'])+3
for j,nid in enumerate(ids):assert new[nid]['type']=='image' and new[nid]['metadata']['sourcePngSha256']==manifest['images'][j]['sha256']
group['memberNodeIds']+=ids;group['latestStage']='LC1_candidate_input_review'
REG.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
receipt={'status':'PASS_API_AWAITING_USER_INPUT_REVIEW','oldNodeCount':len(old),'newNodeCount':len(new),
'addedNodeIds':ids,'newEdges':3,'oldNodesPreserved':True,'oldConnectionsPreserved':True,
'browserPixelVerified':False,'qwenRuns':0,'referenceImages':manifest['images'],
'startedAtUtc':start,'endedAtUtc':now(),'publicationWallDurationMs':round((time.perf_counter_ns()-t0)/1e6),
'registrySha256':sh(REG)}
p=LC/'canvas-publish-receipt.json';p.write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
with (R/'stage-events.jsonl').open('a') as f:
 f.write(json.dumps({'experimentNo':8,'stageId':'LC1_canvas_ref_publish','attemptNo':1,'event':'publish_weak_layout_reference_candidates',
 'startedAtUtc':start,'endedAtUtc':now(),'wallDurationMs':receipt['publicationWallDurationMs'],'status':'PASS_API_ONLY',
 'inputPathsWithSha256':manifest['images'],'outputPathsWithSha256':[{'path':str(p.relative_to(R)),'sha256':sh(p)}],
 'toolOrModel':'Canvas Agent official API','gpuInferenceMs':None,'agentThinkingMs':None,'notes':'No Qwen run; browser pixels unverified'},ensure_ascii=False)+'\n')
print('008_LC1_PUBLISHED',json.dumps(receipt,ensure_ascii=False))
