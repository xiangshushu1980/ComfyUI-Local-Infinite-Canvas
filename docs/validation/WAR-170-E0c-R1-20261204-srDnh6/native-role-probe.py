# Independent native host role/skill probe; not a Coordinator test.
import urllib.request,json,time,uuid,pathlib
base='http://127.0.0.1:3000'
project='c6hGX_2qeNf2YRsKGjoPG'
def call(path,body=None):
    req=urllib.request.Request(base+path,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=6) as r:return json.load(r)
assert call('/api/storage/projects/'+project)['value']['id']==project
group=next(g['id'] for c in call('/api/channels')['channels'] for g in c['groups'] if any(m['name']=='gpt-6-luna' and m.get('scriptId')=='canvas-lab-siwc-preview' for m in g['models']))
roles={'script':'区分事件事实和动机推断','entity':'区分故事世界状态和人物知情','director':'区分 Intent 和 Beat'}
out=[]
for role,q in roles.items():
    thread=str(uuid.uuid4())
    payload={'projectId':project,'threadId':thread,'runId':str(uuid.uuid4()),'role':role,'groupId':group,'model':'gpt-6-luna','prompt':f'这是只读专业方法验证，不修改作品。调用 {role}_skill 读取 SKILL.md，然后用两句话说明：{q}。'}
    start=time.monotonic()
    state=call('/api/models/director-text',payload)
    print(role,'accepted',state['status'],flush=True)
    assert state['role']==role
    for i in range(135):
        state=call('/api/models/director-text/'+project+'/'+thread)
        if state['status']!='running':break
        time.sleep(1)
    print(role,state['status'],state.get('error'),flush=True)
    assert state['status']=='completed'
    archive=call('/api/storage/chats/'+thread)['value']
    assert archive['managedRole']==role and archive['projectId']==project
    assert state['toolCalls'] and all(c['sha256']==state['skillSha'] for c in state['toolCalls'])
    assert any(m['role']=='tool' for m in archive['messages'])
    evidence={'role':role,'run':state,'text':archive['items'][-1]['text'],'messageRoles':[m['role'] for m in archive['messages']],'elapsed':round(time.monotonic()-start,3)}
    out.append(evidence)
    pathlib.Path(__file__).with_name('native-role-probe-result.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
    print(role,'PASS',evidence['elapsed'],state.get('usage'),evidence['text'],flush=True)
assert len({x['run']['threadId'] for x in out})==3
