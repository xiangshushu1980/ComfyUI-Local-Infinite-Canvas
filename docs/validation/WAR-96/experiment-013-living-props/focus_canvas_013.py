"""WAR-96/013: focus user canvas on just-published 013 nodes, verify no node/edge modifications."""
from pathlib import Path
import json,requests,datetime,hashlib,time
ROOT=Path(__file__).parent
CFG=json.loads((Path.home()/'.infinite-canvas/canvas-agent.json').read_text())
S=requests.Session(); S.headers['x-canvas-agent-token']=CFG['token']
def api(n,p):
 r=S.post(CFG['url'].rstrip('/')+'/api/tools',json={'name':n,'input':p},timeout=50)
 r.raise_for_status();j=r.json();assert j.get('ok'),str(j.get('error'));return j['result']
def snapshot():
 v=api('canvas_get_state',{})
 assert v['projectId']=='BjDW-xgNb_3E5WpH1QZj3'
 return v
a=snapshot(); nodes={x['id']:x for x in a['nodes']}
main=nodes['war96-013-main-markdown']
assert len([n for n in nodes if n.startswith('war96-013')])==16
k=0.22
newview={'x':round(90-(main['position']['x']+300)*k,3),'y':72,'k':k}
start=datetime.datetime.now(datetime.timezone.utc).isoformat()
t=time.perf_counter()
api('canvas_set_viewport',{'viewport':newview})
b=snapshot()
assert b['viewport']==newview,(b['viewport'],newview)
assert a['nodes']==b['nodes'] and a['connections']==b['connections']
out={'experimentNo':13,'startedAtUtc':start,'endedAtUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),
'wallMs':round((time.perf_counter()-t)*1000),
'priorViewport':a['viewport'],'newViewport':newview,'projectId':a['projectId'],
'nodeCount':len(a['nodes']),'experimentNodeCount':16,
'nodesAndEdgesUnchanged':True,'browserPixelVerified':False}
path=ROOT/'canvas-focus-013-receipt.json';assert not path.exists()
path.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('013_FOCUS_PASS',out['nodeCount'],out['experimentNodeCount'],'viewport',newview,flush=True)
