"""008 initial controlled Canvas API compatibility test; no production changes.
Uses public add(text) + update(type=markdown:doc) and readback.
"""
import json,time,datetime,hashlib,requests
from pathlib import Path
D=Path(__file__).resolve().parent
config=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=config['token']
base=config['url'].rstrip('/')
PROJECT='BjDW-xgNb_3E5WpH1QZj3'
ID='war96-008-main-markdown'
def now():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def sha(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def call(name,inp):
 r=s.post(base+'/api/tools',json={'name':name,'input':inp},timeout=100)
 r.raise_for_status();j=r.json()
 if not j.get('ok'):raise RuntimeError(str(j.get('error'))[:500])
 return j['result']
def record(event,start,end,status,**more):
 with (D/'stage-events.jsonl').open('a') as f:
  f.write(json.dumps(dict(experimentNo=8,stageId='00_canvas_markdown_preflight',attemptNo=1,event=event,startedAtUtc=start[0],endedAtUtc=end[0],wallDurationMs=round((end[1]-start[1])/1e6),status=status,inputPathsWithSha256=[],outputPathsWithSha256=[],parentRevisionId=None,revisionId='008-S0-v1',toolOrModel='Canvas Agent public canvas_apply_ops',**more),ensure_ascii=False)+'\n')
def stamp():return (now(),time.perf_counter_ns())
start=stamp()
before=None
try:
 health=s.get(base+'/health',timeout=15).json()
 assert health.get('hasCanvas') and health.get('clients')==1 and not health.get('codexBusy'),str({k:health.get(k) for k in ['hasCanvas','clients','codexBusy']})
 before=call('canvas_get_state',{})
 assert before['projectId']==PROJECT,before.get('projectId')
 old={x['id']:sha(x) for x in before['nodes']}
 assert ID not in old
 assert all('canvas-lab-experiment-heading-'+f'{n:03d}' in old for n in range(1,7))
 assert all('war96-007-'+x in old for x in ['depth','confidence','graybox-main','graybox-top','views','da3-top'])
 right=max(x.get('position',{}).get('x',0)+x.get('width',0) for x in before['nodes'])
 content='# 008 · WAR-96 / 会议室端到端实验\n\n## Stage 0 · 场景输入（候选）\n- 状态：准备中；不代表实验完成\n- 北↑、东→；中央长桌、东墙单门\n- 四把椅子均朝向桌子；桌面唯一红色马克杯、唯一一支笔\n- Qwen：相同 prompt / seed，纯文本 vs 两张布局参考\n- DA3：只验证可见面深度与结构，不视为完整米制几何\n- Blender：共享几何三视与有界家具朝向修订\n\n## Stage 1–5 · 待发布\n各阶段完成即追加时间、输入、输出与候选修订。'
 D.joinpath('main-markdown-source-v1.md').write_text(content+'\n')
 x=round(right+240)
 intent={'projectId':PROJECT,'priorNodeCount':len(old),'priorNodeSha256ById':old,'mainId':ID,'markdownContentSha256':hashlib.sha256(content.encode()).hexdigest(),'createdAtUtc':start[0],'x':x}
 D.joinpath('preflight-intent.json').write_text(json.dumps(intent,ensure_ascii=False,indent=2))
 call('canvas_apply_ops',{'ops':[{'type':'add_node','id':ID,'nodeType':'text','title':'008 · WAR-96｜全流程审阅','x':x,'y':80,'width':780,'height':760,'metadata':{'content':content,'experimentSequenceNo':8,'experimentKey':'WAR-96-008-MEETING-ROOM','issueId':'WAR-96','studyOnly':True,'formalApproval':False}}, {'type':'update_node','id':ID,'patch':{'type':'markdown:doc'}}]})
 middle=call('canvas_get_state',{})
 nodes={n['id']:n for n in middle['nodes']}
 assert nodes[ID]['type']=='markdown:doc',nodes[ID]['type']
 assert nodes[ID]['metadata']['content']==content
 assert len(nodes)==len(old)+1
 assert all(sha(nodes[nid])==hash_ for nid,hash_ in old.items()),'Preexisting node mutation!'
 assert middle['connections']==before['connections']
 revised=content.replace('状态：准备中','状态：Stage 0 预检通过（API 回读）')
 call('canvas_update_node',{'id':ID,'metadata':{'content':revised}})
 after=call('canvas_get_state',{})
 nd={n['id']:n for n in after['nodes']}
 assert nd[ID]['type']=='markdown:doc'
 assert nd[ID]['metadata']['content']==revised
 assert all(sha(nd[nid])==hash_ for nid,hash_ in old.items())
 assert after['connections']==before['connections']
 D.joinpath('main-markdown-source-v1.md').write_text(revised+'\n')
 report={'status':'API_MARKDOWN_TYPE_AND_UPDATE_READBACK_PASS_BROWSER_VISUAL_UNKNOWN','projectId':PROJECT,'beforeCount':len(old),'afterCount':len(after['nodes']),'nodeId':ID,'type':nd[ID]['type'],'contentSha256':hashlib.sha256(revised.encode()).hexdigest(),'oldNodesPreserved':True,'oldConnectionsPreserved':True,'browserVisualVerified':False,'method':'public add(text) then public update_node type, generic update metadata; no direct DB or source editing','startAtUtc':start[0],'endAtUtc':now(),'x':x}
 D.joinpath('canvas-markdown-preflight.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 end=stamp();record('main_markdown_creation_update',start,end,'PASS_API_ONLY',notes='Browser screenshot and Markdown rendered pixel not independently verified')
 print('MARKDOWN_PREFLIGHT_PASS',json.dumps(report,ensure_ascii=False))
except Exception as e:
 end=stamp();record('main_markdown_creation_update',start,end,'FAIL',notes=str(e)[:500])
 D.joinpath('preflight-error.json').write_text(json.dumps({'error':str(e),'at':now(),'beforeCount':len(before.get('nodes',[])) if before else None},ensure_ascii=False,indent=2))
 print('MARKDOWN_PREFLIGHT_FAIL',str(e))
 raise
