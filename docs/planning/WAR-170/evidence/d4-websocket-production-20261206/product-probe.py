import urllib.request,json,time,concurrent.futures,sqlite3,pathlib,sys
BASE='http://127.0.0.1:3000'
P='war170-e1-last-letter'
def api(path,body=None):
 r=urllib.request.Request(BASE+path,data=None if body is None else json.dumps(body,ensure_ascii=False).encode(),headers={'Host':'canvas.localhost','Content-Type':'application/json'})
 with urllib.request.urlopen(r,timeout=20) as f:return json.load(f)
def log(x): print(json.dumps(x,ensure_ascii=False),flush=True)
def domain():
 p='/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/human-acceptance-20261202/stories/war170-e1-story/domain.sqlite'
 with sqlite3.connect('file:'+p+'?mode=ro',uri=True) as db:
  return {t:db.execute('select count(*) from '+t).fetchone()[0] for t in ['tasks','attempts','versions','knowledge_document_versions','professional_work_versions','creative_decisions','publications']}
def chat(thread,prompt,label,expected=None):
 r=api('/api/models/director-agents/chat',{'projectId':P,'threadId':thread,'prompt':prompt,'allowCanvas':False})
 log({'label':label,'submitted':r['runId'],'thread':thread})
 end=time.monotonic()+240
 while time.monotonic()<end:
  s=api('/api/models/director-text/'+P+'/'+thread)
  if s.get('runId')==r['runId'] and s.get('status')!='running':break
  time.sleep(1)
 else: raise RuntimeError('poll timeout '+label)
 u=s.get('usage') or {}
 log({'label':label,'status':s.get('status'),'error':s.get('error'),'usage':{k:u.get(k) for k in ['inputTokens','outputTokens','cacheReadTokens','contextTokens']},'steps':[{'input':x.get('inputTokens'),'cached':x.get('cacheReadTokens'),'tools':x.get('toolsCalled')} for x in u.get('steps',[])]})
 assert s.get('status')=='completed',label
 a=api('/api/storage/chats/'+thread)['value']
 last=[x for x in a['items'] if x.get('role')=='assistant'][-1]
 txt=last.get('text','')
 if expected:assert expected in txt,(label,txt[:200])
 log({'label':label,'expected_reply':expected,'match':expected is None or expected in txt,'archive_messages':len(a['contextMessages']),'last_reply':txt[:220]})
 return s
before=domain();log({'business_before':before})
agents=api('/api/models/director-agents/'+P)
main=next(a for a in agents if a['role']=='script' and not a.get('parentThreadId') and not a.get('archived'))['threadId']
chat(main,'【传输验收，仅讨论】这是技术测试，不修改作品或画布，不调用工具。请记住本轮测试代号 FIR-731，只回复 FIR-731。','main-1','FIR-731')
chat(main,'【仅讨论】不要调用工具，不改作品或画布。请复述上一轮的传输验收测试代号，只回复代号。','main-2','FIR-731')
side=api('/api/models/director-agents/spawn',{'projectId':P,'role':'script','parentThreadId':main})['threadId']
log({'side_created':side})
chat(side,'【仅讨论】不要调用任何工具、不保存或修改作品或画布。本分支的测试代号现在改为 SIDE-842，只回复 SIDE-842。','side-1','SIDE-842')
with concurrent.futures.ThreadPoolExecutor(2) as ex:
 fs=[ex.submit(chat,main,'【仅讨论】不要调用工具，不改作品。请复述主会话测试代号，只回复代号。','main-3','FIR-731'),ex.submit(chat,side,'【仅讨论】不要调用工具，不改作品。请复述本分支测试代号，只回复代号。','side-2','SIDE-842')]
 for f in fs:f.result()
chat(main,'【仅讨论，专业工具只读验收】请先调用 knowledge_catalog 查询当前作品知识目录，再用 knowledge_read 读取当前剧本 N 的 overall 摘要。仅简短说明当前剧本版本和叙事主题，不创建候选、不保存、不修订、不调整画布。','main-read-tools')
after=domain();log({'business_after':after,'unchanged':before==after})
assert before==after
log({'result':'PRODUCT_PASS','main':main,'side':side})
