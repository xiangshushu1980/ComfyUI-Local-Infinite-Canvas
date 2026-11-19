"""WAR-96/014 research-only LIVE phased Canvas publisher (011 Qwen/DA3 reused).
Usage: python3 docs/validation/WAR-96/scripts/publish_layered_canvas.py 11 init|da3|initial|moved|review
No production changes; node IDs and registry group always derived from experimentNo.
"""
from pathlib import Path
import json,hashlib,base64,io,sys,datetime,time
from PIL import Image
import requests
ROOT=Path(__file__).resolve().parents[1]
SEQ=int(sys.argv[1]);STAGE=sys.argv[2]
assert SEQ==14 and STAGE in ('init','da3','s3','initial','moved','review')
dirs=list(ROOT.glob(f'experiment-{SEQ:03d}-*-props'));assert len(dirs)==1
R=dirs[0]
REQ=json.loads((R/'request-frozen.json').read_text())
OBS=json.loads((R/'semantic-observations.json').read_text())
PROP=json.loads((R/'scene-proposal-v1-support-corrected.json').read_text())
REG=ROOT/'canvas-index/experiment-number-registry-v2.json'
PREFIX=f'war96-{SEQ:03d}'
MAIN=PREFIX+'-main-markdown'
assert REQ['experimentSequenceNo']==SEQ and OBS['experimentNo']==SEQ and PROP['experimentNo']==SEQ
CFG=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
S=requests.Session();S.headers['x-canvas-agent-token']=CFG['token']
def utc():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(p,obj):
 p=Path(p);assert not p.exists(),str(p)
 p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
def api(name,body):
 resp=S.post(CFG['url'].rstrip('/')+'/api/tools',json={'name':name,'input':body},timeout=120)
 resp.raise_for_status();j=resp.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j['result']
def state():
 v=api('canvas_get_state',{})
 assert v['projectId']=='BjDW-xgNb_3E5WpH1QZj3'
 return v
def events(id):
 return next(j for j in reversed([json.loads(x) for x in (R/'stage-events.jsonl').read_text().splitlines() if x.strip()]) if j.get('stageId')==id)
def md_source(version,text):
 p=R/f'canvas-main-source-v{version}.md'
 assert not p.exists();p.write_text(text.rstrip()+'\n')
 return text.rstrip()
def previous(version):
 return (R/f'canvas-main-source-v{version}.md').read_text().rstrip()
BASE={'experimentSequenceNo':SEQ,'issueId':'WAR-96','studyOnly':True,'formalApproval':False,
 'experimentKey':f'WAR-96-{SEQ:03d}-{REQ["scene"].upper()}-PROPS'}
def photo(id,title,path,x,y,stage,extra=None,w=880,h=500):
 path=Path(path)
 im=Image.open(path).convert('RGB');im.thumbnail((1600,1080),Image.Resampling.LANCZOS)
 stream=io.BytesIO();im.save(stream,'JPEG',quality=83,optimize=True)
 b=stream.getvalue();assert len(b)<900000,(path,len(b))
 meta=dict(BASE,content='data:image/jpeg;base64,'+base64.b64encode(b).decode(),
  mimeType='image/jpeg',naturalWidth=im.width,naturalHeight=im.height,status='success',
  sourcePath=str(path),sourceSha256=sha(path),stageId=stage,
  previewSha256=hashlib.sha256(b).hexdigest())
 if extra:meta.update(extra)
 return {'type':'add_node','id':id,'nodeType':'image','title':title,
  'x':int(x),'y':int(y),'width':w,'height':h,'metadata':meta}
def text_node(id,title,body,x,y,stage,width=860,height=700):
 return {'type':'add_node','id':id,'nodeType':'text','title':title,
  'x':int(x),'y':int(y),'width':width,'height':height,
  'metadata':dict(BASE,content=body,stageId=stage,fontSize=17)}
def ledger_update(ids,create=False):
 reg=json.loads(REG.read_text())
 if create:
  assert reg['lastAllocated']==SEQ-1 and reg['nextSequence']==SEQ,(SEQ,reg['nextSequence'])
  reg['lastAllocated']=SEQ;reg['nextSequence']=SEQ+1
  reg['groups'].append({'no':SEQ,'key':BASE['experimentKey'],'issue':'WAR-96',
   'title':f'{SEQ:03d} · {REQ["title"]}',
   'headingNodeId':MAIN,'memberNodeIds':ids,'formalApproval':False,
   'evidencePath':f'../{R.name}/README.md','latestStage':STAGE,'createdAtUtc':utc()})
 else:
  g=next(z for z in reg['groups'] if z['no']==SEQ)
  assert all(id.startswith(PREFIX) and id not in g['memberNodeIds'] for id in ids)
  g['memberNodeIds']+=ids;g['latestStage']=STAGE
 assert len(set(z['no'] for z in reg['groups']))==len(reg['groups'])
 assert all(i.startswith(PREFIX) for i in next(g for g in reg['groups'] if g['no']==SEQ)['memberNodeIds'])
 tmp=REG.with_name('registry-temp-layered.json')
 assert not tmp.exists();tmp.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
 tmp.replace(REG)
def publish(ops,ids,newtext=None,create=False):
 t=time.perf_counter();old=state();old_nodes={z['id']:z for z in old['nodes']}
 assert all(id not in old_nodes and id.startswith(PREFIX) for id in ids)
 if not create:
  assert MAIN in old_nodes and old_nodes[MAIN]['type']=='markdown:doc'
  assert newtext is not None
  ops.append({'type':'update_node','id':MAIN,
   'metadata':{'content':newtext,'stageId':STAGE,'lastUpdatedAtUtc':utc()}})
 intent=R/f'canvas-{STAGE}-intent.json'
 save(intent,{'experimentNo':SEQ,'stage':STAGE,'startedAtUtc':utc(),
  'nodeIds':ids,'oldNodeCount':len(old_nodes),'oldEdgeCount':len(old['connections']),'opsCount':len(ops)})
 api('canvas_apply_ops',{'ops':ops})
 after=state();nn={z['id']:z for z in after['nodes']}
 assert len(nn)==len(old_nodes)+len(ids),(len(nn),len(old_nodes),len(ids))
 assert all(i in nn for i in ids)
 assert all(nn[i]==v for i,v in old_nodes.items() if i!=MAIN)
 old_edges={json.dumps(k,sort_keys=True) for k in old['connections']}
 new_edges={json.dumps(k,sort_keys=True) for k in after['connections']}
 assert old_edges.issubset(new_edges)
 assert len(new_edges)==len(old_edges)+sum(x['type']=='connect_nodes' for x in ops)
 if create:
  assert nn[MAIN]['type']=='markdown:doc'
  assert (R/'canvas-main-source-v1.md').exists()
  content=newtext
 else:content=newtext
 assert nn[MAIN]['metadata']['content']==content[:120]+'...'
 receipt=R/f'canvas-{STAGE}-receipt.json'
 save(receipt,{'status':'PASS_OFFICIAL_API_READBACK',
  'experimentNo':SEQ,'stage':STAGE,'completedAtUtc':utc(),
  'wallDurationMs':round((time.perf_counter()-t)*1000),
  'newNodeCount':len(nn),'oldNodesUnchangedExceptOwnMain':True,
  'oldConnectionsUnchanged':True,'publishedNodeIds':ids,'browserPixelVerified':False})
 ledger_update(ids,create=create)
 with (R/'stage-events.jsonl').open('a') as f:
  f.write(json.dumps({'experimentNo':SEQ,'stageId':'S7_canvas_'+STAGE,
   'startedAtUtc':json.loads(intent.read_text())['startedAtUtc'],
   'endedAtUtc':utc(),'wallDurationMs':json.loads(receipt.read_text())['wallDurationMs'],
   'status':'PUBLISHED_API','receiptSha256':sha(receipt)},ensure_ascii=False)+'\n')
 print('CANVAS_LAYERED_PUBLISHED',SEQ,STAGE,'nodes',len(nn),'new',len(ids),flush=True)
def initial():
 snap=state()
 assert MAIN not in {i['id'] for i in snap['nodes']}
 x=max(n['position']['x']+n.get('width',800) for n in snap['nodes'])+650;y=90
 qevt=events(REQ['scene'].upper()+'_qwen_P_'+str(REQ['seeds'][0]))
 assert qevt['status'] in ('SUCCESS','REUSED_FROZEN')
 image=R/'qwen_source.png';assert image.exists()
 direct='\n'.join('- '+e['id']+': '+e['visibleState']+' / '+e['description'] for e in OBS['observedObjects'])
 observed='图像可见性（不能以 Prompt 当观察）:\n'+direct+'\nPrompt mismatch:\n'+'\n'.join(OBS['promptMismatch'])
 msg=md_source(1,
  f'# {SEQ:03d} · WAR-96 / {REQ["title"]}\n\n'
  '## S0–S1 · 冻结 Prompt 与真实 Qwen 图\n'
  f'- 模型: Qwen Image 2.1 Turbo INT8，seed {REQ["seeds"][0]}，1024×576 / 8 steps，纯文本无参考图。\n'
  f'- 原图 SHA256: {sha(image)}。\n'
  f'- **014 复用 012 冻结图片，未运行新 Qwen**。原 012 Qwen UTC: {qevt["startedAtUtc"]} → {qevt["endedAtUtc"]}，总墙钟 {qevt["wallDurationMs"]} ms（非 GPU-only）。\n'
  '- **图像合规：部分通过，但存在冲突**；图像关键身份可辨，失败不抹去。\n'
  +''.join('- '+z+'\n' for z in OBS['promptMismatch'])+
  '- 初步白模尺寸为 Agent 假设，既非 Qwen 像素真值也非 DA3 米制重建；导演视觉批准待审。')
 ops=[text_node(MAIN,f'{SEQ:03d} · 主 Markdown / 研究候选',msg,x,y,'S0_main',width=900,height=900),
 text_node(PREFIX+'-prompt',f'{SEQ:03d}｜冻结原始 Qwen Prompt',REQ['prompt'],x+980,y,'S0_prompt',height=870),
 photo(PREFIX+'-qwen',f'{SEQ:03d}｜真正 Qwen 输入图',image,x+1950,y,'S1_qwen',{'seed':REQ['seeds'][0],'promptSha256':REQ['promptSha256'],'qwenWallDurationMs':qevt['wallDurationMs']}),
 text_node(PREFIX+'-semantic',f'{SEQ:03d}｜图像观察 VS 假设/冲突',observed,x+1950,y+650,'S1_semantic',height=950)]
 ids=[a['id'] for a in ops]
 ops.append({'type':'update_node','id':MAIN,'patch':{'type':'markdown:doc'}})
 ops.append({'type':'connect_nodes','fromNodeId':PREFIX+'-prompt','toNodeId':PREFIX+'-qwen'})
 # Initial already wrote v1; publication must not clobber it.
 oldpath=R/'canvas-main-source-v1.md';assert oldpath.exists()
 # create initial record without invoking md_source again
 publish(ops,ids,newtext=msg,create=True)
def other():
 snap=state();anchor=next(z for z in snap['nodes'] if z['id']==MAIN)
 x=anchor['position']['x'];y=anchor['position']['y']
 if STAGE=='da3':
  ev=events('02_da3_'+REQ['scene']);assert ev['status'] in ('SUCCESS','REUSED_FROZEN')
  d=R/'da3_run_01';glb=sha(d/'surface.glb')
  ids=[PREFIX+'-da3-depth',PREFIX+'-da3-confidence']
  ops=[photo(ids[0],f'{SEQ:03d}｜DA3 Base 相对深度',d/'depth.png',x+2960,y,'S2_da3',{'glbSha256':glb,'wallDurationMs':ev['wallDurationMs']}),
    photo(ids[1],f'{SEQ:03d}｜DA3 Base 置信图',d/'confidence.png',x+2960,y+660,'S2_da3',{'glbSha256':glb})]
  ops.append({'type':'connect_nodes','fromNodeId':PREFIX+'-qwen','toNodeId':ids[0]})
  txt=md_source(2,previous(1)+f'\n\n## S2 · DA3 真深度 / 可见 2.5D GLB\n'
   f'- **014 复用 012 DA3，未运行新 DA3**。原 012 UTC {ev["startedAtUtc"]} → {ev["endedAtUtc"]}，原 012 墙钟 {ev["wallDurationMs"]} ms。\n'
   f'- GLB SHA256 {glb}；保留为独立未米制配准参考，不可恢复遮挡小道具/隐藏面。')
 elif STAGE=='s3':
  assert not (R/'blender_run').exists(), 'S3 must be published before fresh Blender build'
  assert not (R/'canvas-s3-intent.json').exists()
  st=utc();t0=time.perf_counter()
  visible=[c for c in PROP['chairs'] if c['sourceKind']=='O+A']
  added=[c for c in PROP['chairs'] if c['sourceKind']=='C+A']
  assert len(visible)==3 and len(added)==1, (len(visible),len(added))
  assert added[0]['id']=='chair_right_far'
  assert OBS['status']=='PARTIAL_IMAGE_PASS_WITH_GAPS'
  assert sha(R/'qwen_source.png')==OBS['sourceSha256']==PROP['sourceImageSha256']
  assert len(OBS['promptMismatch'])>=1
  propsrc=' / '.join(p['id']+' ('+p['sourceKind']+') '+p['observedRelation'] for p in PROP['props'])
  chairs='\n'.join('- '+c['id']+' / '+c['sourceKind']+': '+c.get('note','') for c in PROP['chairs'])
  # This is rechecking frozen 012 manual semantics, NOT independent 014 image understanding.
  body=('先于 014 Blender 构建独立发布 S3；沿用并再次核验 012 已冻结的人工视觉观察。\n'
        '图像证据 O：三把椅子可见（O+A 为概略位置/尺寸）；第四把 chair_right_far 由剧情 C + Agent 假设 A 补足。\n'
        '**不允许将第四把椅子写为图像重建。**\n'
        '原图 Prompt mismatch：'+ ' / '.join(OBS['promptMismatch'])+
        '\n\n四椅来源清单：\n'+chairs+
        '\n\n物件关系：\n'+propsrc+
        '\n\nS3 proposal SHA256: '+sha(R/'scene-proposal-v1-support-corrected.json')+
        '\n原始 Qwen 图 SHA256: '+sha(R/'qwen_source.png')+
        '\nDA3 不提供可靠房间米制，全部 assumedXYZ / heading 属 A 假设。')
  ev={'experimentNo':SEQ,'stageId':'S3_semantic_provenance_014',
      'startedAtUtc':st,'endedAtUtc':utc(),
      'wallDurationMs':round((time.perf_counter()-t0)*1000),
      'status':'REVALIDATED_FROZEN_012_SEMANTICS',
      'newQwenOrDa3Inference':False,'newVisualRecognition':False,
      'sourceExperimentNo':12,'chairsObservedOPlusA':len(visible),
      'chairsConstraintCPlusA':len(added),'constraintChairId':added[0]['id'],
      'proposalSha256':sha(R/'scene-proposal-v1-support-corrected.json'),
      'imageSha256':sha(R/'qwen_source.png'),'promptMismatch':OBS['promptMismatch']}
  save(R/'s3-freeze.json',ev)
  with (R/'stage-events.jsonl').open('a') as f:
   f.write(json.dumps(ev,ensure_ascii=False)+'\n')
  ids=[PREFIX+'-s3-proposal']
  ops=[text_node(ids[0],f'{SEQ:03d}｜S3 独立发布：三把 O+A ／第四 C+A',body,
      x+3990,y,'S3_provenance_live',width=1050,height=1250)]
  ops.extend([{'type':'connect_nodes','fromNodeId':PREFIX+'-semantic','toNodeId':ids[0]},
              {'type':'connect_nodes','fromNodeId':PREFIX+'-da3-depth','toNodeId':ids[0]}])
  txt=md_source(3,previous(2)+'\n\n## S3 · Blender 建模前独立审阅与发布\n'
   '- 复核 012 冻结视觉观察：三把椅子 O+A，第四 chair_right_far C+A，保留图像数量违例。\n'
   '- 新 S3 检查 UTC '+ev['endedAtUtc']+'；S3 发布时间另见 canvas-s3-receipt.json。\n'
   '- S3 proposal SHA256 '+ev['proposalSha256']+'，所有度量姿态是 Agent 假设。')
 elif STAGE in ('initial','moved'):
  initialStage=STAGE=='initial';prefix='initial' if initialStage else 'moved'
  ev=events('S4_blender_initial' if initialStage else 'S5_prop_moved')
  assert ev['status']=='SUCCESS'
  x0=x+(4100 if initialStage else 5230)
  ids=[PREFIX+'-'+prefix+'-'+v for v in ['main','top','reverse','detail']]
  ops=[photo(node,f'{SEQ:03d}｜{prefix}｜{v}',R/'blender_run'/(prefix+'_'+v+'.png'),
    x0,y+j*580,'S4_initial' if initialStage else 'S5_moved',
    {'wallDurationMs':ev['wallDurationMs'],'revisionId':prefix},w=840,h=480)
    for j,(node,v) in enumerate(zip(ids,['main','top','reverse','detail']))]
  ops.append({'type':'connect_nodes',
   'fromNodeId':PREFIX+('-s3-proposal' if initialStage else '-initial-main'),
   'toNodeId':ids[0]})
  desc=(f'关键物体 ID 独立可编辑；真实同一 Blender 场景 4 视图，初版 .blend SHA {ev["blendSha256"]}。'
    if initialStage else f'剧情目标 {ev["targetId"]} 已单独移动；其他指定道具变换不变，移动版 SHA {ev["blendSha256"]}。')
  txt=md_source(4 if initialStage else 5,previous(3 if initialStage else 4)+
    ('\n\n## S3–S4 · 语义假设 → Blender 独立白模\n' if initialStage else '\n\n## S5 · 道具变化 / 保持矩阵冻结\n')+
    f'- {desc}\n- 实测 Blender Workbench 脚本内耗时 {ev["wallDurationMs"]} ms；相机 main/top/reverse/detail。'
    +('\n- 源图不符合的空间关系和未知物体仍以 S1 冲突记录为准。' if initialStage else ''))
 elif STAGE=='review':
  ev=json.loads((R/'blocking-proxy-audit.json').read_text())
  assert ev['stageId']=='S6_proxy_review'
  ids=[PREFIX+'-comparison']
  ops=[photo(ids[0],f'{SEQ:03d}｜Blender 初始/移动 6 视对照',
      R/'blender_run/comparison-preview.jpg',x+6350,y,'S6_visual_review',
      {'proxyStatus':ev['status'],'fullMeshCollisionVerified':False,'userVisualApproval':False},
      w=1160,h=640)]
  ops.extend([{'type':'connect_nodes','fromNodeId':PREFIX+'-initial-detail','toNodeId':ids[0]},
   {'type':'connect_nodes','fromNodeId':PREFIX+'-moved-detail','toNodeId':ids[0]}])
  txt=md_source(6,previous(5)+'\n\n## S6–S8 · 代理 Blocking 与复盘\n'
   f'- Proxy: {ev["status"]}，检查 {ev["proxyRouteSamples"]} 个位置点，简化碰撞问题 {len(ev["supportOrRouteIssues"])}。\n'
   '- 图片仍有 Prompt 违例，完整网格、真实人物/摄影机 Blocking 与用户导演审阅均未通过或未做。\n'
   '- Canvas 公共 API 回读通过后可称发布，但用户浏览器像素审阅仍 UNKNOWN。')
 else:raise ValueError(STAGE)
 publish(ops,ids,txt,create=False)
if __name__=='__main__':
 if STAGE=='init':initial()
 else:other()
