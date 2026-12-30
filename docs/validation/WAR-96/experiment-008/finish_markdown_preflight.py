import json,requests,time,datetime,hashlib
from pathlib import Path
D=Path(__file__).resolve().parent
cfg=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
s=requests.Session();s.headers['x-canvas-agent-token']=cfg['token']
base=cfg['url'].rstrip('/')
def stamp():return datetime.datetime.now(datetime.timezone.utc).isoformat(),time.perf_counter_ns()
def sha(x):return hashlib.sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
def call(n,i={}):
 r=s.post(base+'/api/tools',json={'name':n,'input':i},timeout=100);r.raise_for_status();j=r.json()
 if not j['ok']:raise RuntimeError(str(j.get('error')))
 return j['result']
start=stamp();intent=json.loads((D/'preflight-intent.json').read_text())
try:
 prior=intent['priorNodeSha256ById'];before=call('canvas_get_state',{})
 nodes={n['id']:n for n in before['nodes']}
 assert before['projectId']==intent['projectId'] and len(nodes)==len(prior)+1
 assert all(sha(nodes[k])==v for k,v in prior.items())
 ID=intent['mainId'];assert nodes[ID]['type']=='markdown:doc'
 original=(D/'main-markdown-source-v1.md').read_text().rstrip('\n')
 assert nodes[ID]['metadata']['content']==original[:120]+'...'
 revised=original.replace('状态：准备中','状态：Stage 0 API 创建/更新已验证')
 assert revised!=original
 call('canvas_update_node',{'id':ID,'metadata':{'content':revised}})
 after=call('canvas_get_state',{})
 nodes2={n['id']:n for n in after['nodes']}
 assert nodes2[ID]['type']=='markdown:doc' and nodes2[ID]['metadata']['content']==revised[:120]+'...'
 assert all(sha(nodes2[k])==v for k,v in prior.items())
 assert before['connections']==after['connections']
 (D/'main-markdown-source-v1.md').write_text(revised+'\n')
 report={'status':'PASS_OFFICIAL_API_TYPE_AND_TRUNCATED_READBACK','mainMarkdownNodeId':ID,'nodeType':'markdown:doc','nodeCountBefore':len(prior),'nodeCountAfter':len(nodes2),'oldNodesUnchanged':True,'oldConnectionsUnchanged':True,'readbackContentPrefixLen':120,'readbackFullContentAvailable':False,'browserPixelVerified':False,'method':'public add_node(text) + public update_node(type=markdown:doc) + update_node(metadata.content)','contentSourceSha256':hashlib.sha256(revised.encode()).hexdigest(),'finishedAtUtc':stamp()[0]}
 (D/'canvas-markdown-preflight.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
 end=stamp()
 with (D/'stage-events.jsonl').open('a') as f:f.write(json.dumps({'experimentNo':8,'stageId':'00_canvas_markdown_preflight','attemptNo':2,'event':'verify_official_markdown_type_update','startedAtUtc':start[0],'endedAtUtc':end[0],'wallDurationMs':round((end[1]-start[1])/1e6),'status':'PASS_API_ONLY','inputPathsWithSha256':[],'outputPathsWithSha256':[{'path':'main-markdown-source-v1.md','sha256':hashlib.sha256((D/'main-markdown-source-v1.md').read_bytes()).hexdigest()}],'parentRevisionId':'008-S0-v1','revisionId':'008-S0-v2','toolOrModel':'Canvas Agent','notes':'Full metadata.content truncated to 120 chars by official get_state; browser pixels UNKNOWN'} ,ensure_ascii=False)+'\n')
 print('MARKDOWN_PASS',json.dumps(report,ensure_ascii=False))
except Exception as e:
 print('MARKDOWN_CHECK_FAILED',str(e));raise
