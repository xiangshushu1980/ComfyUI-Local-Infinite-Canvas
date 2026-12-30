#!/usr/bin/env python3
"""WAR-96 009 research-only Canvas publication through official Canvas Agent API.
One shot per stage; frozen receipts, no historical-node mutation except our Markdown.
"""
import sys,json,hashlib,base64,io,time,datetime
from pathlib import Path
from PIL import Image
import requests
R=Path(__file__).resolve().parent
REG=R.parent/'canvas-index/experiment-number-registry-v2.json'
ID='war96-009-main-markdown'
def utc():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(p,data):
 p=Path(p)
 assert not p.exists(),str(p)
 p.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def event(stage):
 xs=[json.loads(x) for x in (R/'stage-events.jsonl').read_text().splitlines() if x.strip()]
 return next((x for x in reversed(xs) if x.get('stageId')==stage),{})
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token']
def api(name,data):
 z=s.post(cfg['url'].rstrip('/')+'/api/tools',json={'name':name,'input':data},timeout=120)
 z.raise_for_status();j=z.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error')))
 return j['result']
def state():
 v=api('canvas_get_state',{})
 assert v['projectId']=='BjDW-xgNb_3E5WpH1QZj3'
 return v
def preview(p,stage):
 p=Path(p);im=Image.open(p).convert('RGB')
 im.thumbnail((1600,1080),Image.Resampling.LANCZOS)
 b=io.BytesIO();im.save(b,'JPEG',quality=84,optimize=True)
 raw=b.getvalue();assert len(raw)<900000,(p,len(raw))
 return {'content':'data:image/jpeg;base64,'+base64.b64encode(raw).decode(),
  'mimeType':'image/jpeg','status':'success','naturalWidth':im.width,
  'naturalHeight':im.height,'sourcePath':str(p),'sourceSha256':sha(p),
  'previewJpegSha256':hashlib.sha256(raw).hexdigest(),'stageId':stage}
BASE={'experimentSequenceNo':9,'experimentKey':'WAR-96-009-MEETING-PROPS',
 'issueId':'WAR-96','studyOnly':True,'formalApproval':False}
def img(nid,title,path,x,y,stage,extra=None):
 return {'type':'add_node','id':nid,'nodeType':'image','title':title,
 'x':int(x),'y':int(y),'width':850,'height':490,
 'metadata':dict(BASE,**preview(path,stage),**(extra or {}))}
def textnode(nid,title,body,x,y,stage):
 return {'type':'add_node','id':nid,'nodeType':'text','title':title,
 'x':int(x),'y':int(y),'width':850,'height':620,
 'metadata':dict(BASE,content=body,fontSize=18,stageId=stage)}
def publish(stage,ops,ids,mainText=None,register=False):
 pre=state();old={n['id']:n for n in pre['nodes']}
 assert all(i not in old for i in ids)
 if mainText is not None:
  assert ID in old and old[ID]['type']=='markdown:doc'
  ops.append({'type':'update_node','id':ID,'metadata':{'content':mainText,
              'lastUpdatedAtUtc':utc(),'stageId':stage}})
 intent=R/('canvas-'+stage+'-intent.json')
 save(intent,{'startedUtc':utc(),'before':len(old),'addIds':ids,
  'oldEdges':len(pre['connections']), 'opsCount':len(ops)})
 t=time.perf_counter()
 api('canvas_apply_ops',{'ops':ops})
 after=state();nodes={n['id']:n for n in after['nodes']}
 assert len(nodes)==len(old)+len(ids),(len(nodes),len(old),ids)
 assert all(i in nodes for i in ids)
 assert all(nodes[k]==v for k,v in old.items() if k!=ID)
 assert len(after['connections'])==len(pre['connections'])+sum(o['type']=='connect_nodes' for o in ops)
 if mainText is not None:assert nodes[ID]['metadata']['content']==mainText[:120]+'...'
 rec=R/('canvas-'+stage+'-receipt.json')
 save(rec,{'status':'PASS_OFFICIAL_API_READBACK','stage':stage,'before':len(old),'after':len(nodes),
  'addIds':ids,'oldNodesUnchanged':True,'oldConnectionsUnchanged':True,
  'browserPixelVerified':False,'finishedUtc':utc(),'wallDurationMs':round((time.perf_counter()-t)*1000)})
 reg=json.loads(REG.read_text())
 if register:
  assert reg['lastAllocated']==8 and reg['nextSequence']==9
  reg['lastAllocated']=9;reg['nextSequence']=10
  reg['groups'].append({'no':9,'key':'WAR-96-009-MEETING-PROPS','issue':'WAR-96',
    'title':'009 · 会议室大结构 + 小道具分层恢复',
    'headingNodeId':ID,'memberNodeIds':ids,
    'evidencePath':'../experiment-009-meeting-props/README.md',
    'formalApproval':False,'latestStage':stage,'createdAtUtc':utc()})
 else:
  g=next(x for x in reg['groups'] if x['no']==BASE['experimentSequenceNo'])
  assert all(i not in g['memberNodeIds'] for i in ids)
  g['memberNodeIds']+=ids;g['latestStage']=stage
 REG.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
 with (R/'stage-events.jsonl').open('a') as f:
  f.write(json.dumps({'experimentNo':9,'stageId':'canvas_'+stage,'startedAtUtc':json.loads(intent.read_text())['startedUtc'],
   'endedAtUtc':utc(),'wallDurationMs':json.loads(rec.read_text())['wallDurationMs'],
   'status':'PASS_API_ONLY','receiptSha256':sha(rec)},ensure_ascii=False)+'\n')
 print('CANVAS_009_PUBLISHED',stage,len(nodes),'new',len(ids),flush=True)
 return after
def write_md(version,txt):
 p=R/('main-source-'+version+'.md');assert not p.exists();p.write_text(txt+'\n')
 return txt
def cur_md(prev):
 return (R/('main-source-'+prev+'.md')).read_text().rstrip()
def initial():
 pre=state();old={n['id']:n for n in pre['nodes']}
 assert ID not in old
 x=max(n['position']['x']+n.get('width',900) for n in pre['nodes'])+650
 y=60
 now=utc()
 manifest=json.loads((R/'input-manifest.json').read_text())
 markdown=write_md('v1',
 '# 009 · WAR-96 / 会议室分层恢复\n\n'
 '## 00 · 冻结输入（复用008-LC2，不重生成）\n'
 '- Qwen D / seed 96111922。原图 SHA256 '+manifest['sourceSha256']+'。\n'
 '- 输入 Prompt + C 抽象俯视锚点 + D 极简透视图均在右侧逐张保留。\n'
 '- 图像直接观察：中央桌，四椅，右侧门，桌面红杯和笔。\n'
 '- 非图像真值：房间米制尺寸、门洞净宽及隐藏面需要可标记假设。\n'
 '- 时间：'+now+'（阶段冻结）。\n'
 '- 状态：进行中；未获用户视觉批准。')
 prompt=json.loads((R.parent/'experiment-008/layout-control-lc2/request-frozen.json').read_text())['prompt']
 ops=[
  textnode(ID,'009 · 会议室分层恢复 主审阅卡',markdown,x,y,'00_main'),
  textnode('war96-009-input-prompt','009｜真实 Qwen Prompt',prompt,x+980,y,'00_prompt_input'),
  img('war96-009-input-qwen','009｜复用 008-LC2 D22 真正输入图',R/'qwen_source.png',x+1960,y,'00_qwen_input',{'reused':True,'seed':96111922}),
  img('war96-009-input-ref-c','009｜Qwen 原参考 C 抽象俯视',R.parent/'experiment-008/layout-control-lc1-v2/C-anchor-only-topdown.png',x+980,y+750,'00_ref_c'),
  img('war96-009-input-ref-d','009｜Qwen 原参考 D 透视线框',R.parent/'experiment-008/layout-control-lc1-v2/D-minimal-view-scaffold.png',x+1960,y+750,'00_ref_d'),
 ]
 ids=[o['id'] for o in ops]
 # Type conversion is an official API update, already verified in 008.
 intent=R/'canvas-init-intent.json'
 save(intent,{'startedUtc':utc(),'oldCount':len(old),'ids':ids})
 api('canvas_apply_ops',{'ops':ops})
 s1=state();assert len(s1['nodes'])==len(old)+len(ids)
 api('canvas_apply_ops',{'ops':[{'type':'update_node','id':ID,'patch':{'type':'markdown:doc'},
                                'metadata':{'content':markdown}}]})
 s2=state();nd={n['id']:n for n in s2['nodes']}
 assert nd[ID]['type']=='markdown:doc' and nd[ID]['metadata']['content']==markdown[:120]+'...'
 assert all(nd[k]==v for k,v in old.items())
 assert len(s2['connections'])==len(pre['connections'])
 save(R/'canvas-init-receipt.json',{'status':'PASS_OFFICIAL_API','atUtc':utc(),'before':len(old),
   'after':len(nd),'ids':ids,'markdownMainVerified':True,'oldNodesUnchanged':True,
   'browserPixelVerified':False,'startX':x})
 reg=json.loads(REG.read_text());assert reg['nextSequence']==9 and reg['lastAllocated']==8
 reg['nextSequence']=10;reg['lastAllocated']=9
 reg['groups'].append({'no':9,'key':'WAR-96-009-MEETING-PROPS','issue':'WAR-96',
   'title':'009 · 会议室大结构 + 小道具分层恢复','headingNodeId':ID,
   'memberNodeIds':ids,'evidencePath':'../experiment-009-meeting-props/README.md',
   'formalApproval':False,'latestStage':'init','createdAtUtc':utc()})
 REG.write_text(json.dumps(reg,ensure_ascii=False,indent=2)+'\n')
 print('009_INIT_PASS',len(nd),'startX',x,flush=True)
def others(stage):
 st=state();origin=next(n for n in st['nodes'] if n['id']==ID);x=origin['position']['x'];y=origin['position']['y']
 if stage=='da3':
  e=event('02_da3_meeting_d22');assert e.get('status')=='SUCCESS'
  p=R/'da3_run_01';sha3=sha(p/'surface.glb')
  ids=['war96-009-da3-depth','war96-009-da3-confidence']
  ops=[img(ids[0],'009｜真实 DA3 相对深度',p/'depth.png',x+3000,y,'02_depth',
       {'sourceQwenSha256':sha(R/'qwen_source.png'),'glbSha256':sha3,'wallDurationMs':e['wallDurationMs']}),
       img(ids[1],'009｜真实 DA3 置信图',p/'confidence.png',x+3000,y+750,'02_confidence',{'glbSha256':sha3})]
  ops.append({'type':'connect_nodes','fromNodeId':'war96-009-input-qwen','toNodeId':ids[0]})
  md=write_md('v2',cur_md('v1')+'\n\n## 02 · DA3 Base 大结构证据\n'
   '- 真实输入为上方 Qwen 原图；深度/置信图及 2.5D 单视角 GLB 已保存。\n'
   '- UTC 开始：'+e['startedAtUtc']+'；结束：'+e['endedAtUtc']+'；墙钟 '+str(e['wallDurationMs'])+' ms。\n'
   '- GLB SHA256 '+sha3+'。不证明米制尺度/隐藏面/独立杯笔身份，GPU-only 时间未知。')
  return publish(stage,ops,ids,md)
 if stage in ('blender','revision'):
  if stage=='blender':
   variant='initial';prev='v2';nextv='v3';startx=x+4200
   headline='03 · Blender 大结构及语义小道具'
   desc='Agent 依据原图语义和深度线索摆放可编辑桌椅、门、红杯与笔。米制坐标来自标记的布局假设。'
   paths=['initial_main.png','initial_top.png','initial_reverse.png']
   taskids=['war96-009-blender-main','war96-009-blender-top','war96-009-blender-reverse']
  else:
   variant='revision';prev='v3';nextv='v4';startx=x+5400
   headline='04 · 道具状态变化和多机位核验'
   desc='仅 red_mug 移动，pen 不变；保留独立 Blender 版本和矩阵差异检查。'
   paths=['moved_main.png','moved_top.png','moved_reverse.png']
   taskids=['war96-009-moved-main','war96-009-moved-top','war96-009-moved-reverse']
  ev=event('03_blender_initial' if stage=='blender' else '04_prop_move')
  assert ev.get('status')=='SUCCESS'
  ops=[img(n, '009｜'+variant+'｜'+label,R/'blender_run'/fn,startx,y+j*620,
    '03_blender_'+variant,{'stageWallDurationMs':ev['wallDurationMs']})
    for j,(n,fn,label) in enumerate(zip(taskids,paths,['主视','俯视','反打']))]
  links= [('war96-009-da3-depth',taskids[0])] if stage=='blender' else [('war96-009-blender-main',taskids[0])]
  ops +=[{'type':'connect_nodes','fromNodeId':a,'toNodeId':b} for a,b in links]
  md=write_md(nextv,cur_md(prev)+'\n\n## '+headline+'\n- '+desc+'\n'
    '- 开始 '+ev['startedAtUtc']+'；结束 '+ev['endedAtUtc']+'；墙钟 '+str(ev['wallDurationMs'])+' ms。\n'
    '- 三机位真实 Blender Workbench 预览保存在本组；未获导演/用户视觉审阅。')
  return publish(stage,ops,taskids,md)
 raise ValueError(stage)
if __name__=='__main__':
 assert len(sys.argv)==2
 if sys.argv[1]=='init':initial()
 else:others(sys.argv[1])
