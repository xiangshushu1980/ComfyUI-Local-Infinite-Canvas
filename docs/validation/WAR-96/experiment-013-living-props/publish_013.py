"""WAR-96/013 research-only LIVE phased Canvas publisher (011 Qwen/DA3 reused).
Usage: python3 docs/validation/WAR-96/scripts/publish_layered_canvas.py 11 init|da3|initial|moved|review
No production changes; node IDs and registry group always derived from experimentNo.
"""
from pathlib import Path
import json,hashlib,base64,io,sys,datetime,time
from PIL import Image
import requests
ROOT=Path(__file__).resolve().parents[1]
SEQ=int(sys.argv[1]);STAGE=sys.argv[2]
assert SEQ==13 and STAGE in ('init','da3','initial','moved','review','support')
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
  f'- **013 复用 011 冻结图片，未运行新 Qwen**。原 011 Qwen UTC: {qevt["startedAtUtc"]} → {qevt["endedAtUtc"]}，总墙钟 {qevt["wallDurationMs"]} ms（非 GPU-only）。\n'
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
   f'- **013 复用 011 DA3，未运行新 DA3**。原 011 UTC {ev["startedAtUtc"]} → {ev["endedAtUtc"]}，原 011 墙钟 {ev["wallDurationMs"]} ms。\n'
   f'- GLB SHA256 {glb}；保留为独立未米制配准参考，不可恢复遮挡小道具/隐藏面。')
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
   'fromNodeId':PREFIX+('-da3-depth' if initialStage else '-initial-main'),
   'toNodeId':ids[0]})
  if initialStage:
   mapping='\n'.join('- '+p['id']+' / '+p['sourceKind']+': '+p['observedRelation'] for p in PROP['props'])
   sem=PREFIX+'-scene-proposal'
   ops.insert(0,text_node(sem,f'{SEQ:03d}｜S3 Agent 对象拓扑（含来源）',
    f'对象位置与尺寸是 Agent 假设，不是 DA3 米制恢复。\n\n关键道具:\n{mapping}\n\nC/A 增补椅子:\n'
    +'\n'.join(z['id']+': '+z['sourceKind']+' '+z.get('note','') for z in PROP['chairs']),
    x+4000,y+2400,'S3_proposal',width=900,height=720))
   ids=[sem]+ids
  desc=(f'关键物体 ID 独立可编辑；真实同一 Blender 场景 4 视图，初版 .blend SHA {ev["blendSha256"]}。'
    if initialStage else f'剧情目标 {ev["targetId"]} 已单独移动；其他指定道具变换不变，移动版 SHA {ev["blendSha256"]}。')
  txt=md_source(3 if initialStage else 4,previous(2 if initialStage else 3)+
    ('\n\n## S3–S4 · 语义假设 → Blender 独立白模\n' if initialStage else '\n\n## S5 · 道具变化 / 保持矩阵冻结\n')+
    f'- {desc}\n- 实测 Blender Workbench 脚本内耗时 {ev["wallDurationMs"]} ms；相机 main/top/reverse/detail。'
    +('\n- 源图不符合的空间关系和未知物体仍以 S1 冲突记录为准。' if initialStage else ''))
 elif STAGE=='support':
  original=json.loads((R/'scene-proposal.json').read_text())
  revised=json.loads((R/'scene-proposal-v1-support-corrected.json').read_text())
  oldProps={p['id']:p for p in original['props']}
  delta=[]
  for p in revised['props']:
   old=oldProps[p['id']]['initialPoseAssumed'];new=p['initialPoseAssumed']
   if old!=new:delta.append(f"- {p['id']}: {old} → {new} / only Agent A contact-support correction")
  assert delta
  stageEvent=events('S3_support_correction')
  ids=[PREFIX+'-support-correction']
  body=('修订发生于 S3 语义提案阶段，但本次为执行完 Blender 后的补充发布。\n'
    '所有尺寸和位置都是 A 假设，不是图像测量或 DA3 公制恢复。\n'
    '原始 proposal 与修正 v1 都完整冻结。\n'+ '\n'.join(delta)+
    '\n初始提案SHA256: '+sha(R/'scene-proposal.json')+
    '\n修订提案SHA256: '+sha(R/'scene-proposal-v1-support-corrected.json'))
  ops=[text_node(ids[0],f'{SEQ:03d}｜S3 物体接触修订前后（补证）',body,x+3970,y+3240,
    'S3_support_revision',width=1000,height=780)]
  ops.append({'type':'connect_nodes','fromNodeId':PREFIX+'-semantic','toNodeId':ids[0]})
  txt=md_source(6,previous(5)+'\n\n## S3 补充｜真实场景构建前的支撑修订历史\n'
    + '\n'.join(delta)+'\n- 本轮是后补 Canvas 展示，底层 Stage S3 UTC 见 stage-events.jsonl；'
    '未伪装为实时发布。')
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
  txt=md_source(5,previous(4)+'\n\n## S6–S8 · 代理 Blocking 与复盘\n'
   f'- Proxy: {ev["status"]}，检查 {ev["proxyRouteSamples"]} 个位置点，简化碰撞问题 {len(ev["supportOrRouteIssues"])}。\n'
   '- 图片仍有 Prompt 违例，完整网格、真实人物/摄影机 Blocking 与用户导演审阅均未通过或未做。\n'
   '- Canvas 公共 API 回读通过后可称发布，但用户浏览器像素审阅仍 UNKNOWN。')
 else:raise ValueError(STAGE)
 publish(ops,ids,txt,create=False)
if __name__=='__main__':
 if STAGE=='init':initial()
 else:other()
