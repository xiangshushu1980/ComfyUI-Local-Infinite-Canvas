import json,urllib.request,sys,hashlib
from pathlib import Path
e=Path(__file__).parent
phase=sys.argv[1]
def get(url,data=None):
    r=urllib.request.Request(url,data=json.dumps(data).encode() if data else None,headers={'Content-Type':'application/json','Origin':'http://canvas.localhost'} if data else {})
    return json.load(urllib.request.urlopen(r,timeout=5))
for pid in ['war170-e1-last-letter','c6hGX_2qeNf2YRsKGjoPG']:
    a=get('http://127.0.0.1:3000/api/models/director-agents/'+pid)
    assert all(x['status']!='running' for x in a)
    p=get('http://127.0.0.1:3000/api/storage/projects/'+pid)['value']
    status=get('http://127.0.0.1:17380/director/operator/status',{'canvasId':pid})['value']['result']
    tasks=[(x.get('shortId'),x.get('status')) for x in status.get('tasks',[])]
    assert all(x[1] not in ('active','waiting','running') for x in tasks),tasks
    proof={'project_sha256':hashlib.sha256(json.dumps(p,sort_keys=True).encode()).hexdigest(),'agents':[{k:x.get(k) for k in ['threadId','runId','role','parentThreadId','status','archived']} for x in a],'tasks':tasks}
    if pid=='war170-e1-last-letter':proof['catalog']=get('http://127.0.0.1:17380/director/operator/knowledge/catalog',{'canvasId':pid})['value']['result']
    (e/(pid+'-'+phase+'.json')).write_text(json.dumps(proof,ensure_ascii=False,indent=2))
    if phase=='after':
        assert json.loads((e/(pid+'-before.json')).read_text())==json.loads((e/(pid+'-after.json')).read_text()),pid
        print(pid,'project/agent/task/catalog unchanged')
    else: print(pid,'no active runs/tasks',len(a),tasks,proof['project_sha256'])
