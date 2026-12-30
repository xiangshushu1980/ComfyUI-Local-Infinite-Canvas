import json,urllib.request,time,pathlib,hashlib,sqlite3
e=pathlib.Path(__file__).parent; inp=json.loads((e/'input.json').read_text());cid=inp['canvasId']
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def get(path):
 with op.open(urllib.request.Request('http://127.0.0.1:3000'+path,headers={'Host':'canvas.localhost'}),timeout=5) as r:return json.load(r)
def call(path,extra={}):
 with op.open(urllib.request.Request('http://127.0.0.1:17380/director/operator/'+path,data=json.dumps({'canvasId':cid,**extra}).encode(),headers={'Origin':'http://canvas.localhost','Content-Type':'application/json'}),timeout=5) as r:return json.load(r)['value']['result']
state=call('script/state'); print('TASKS',[(t['id'],t['status'],t.get('reason')) for t in state['tasks']])
a=next(x for x in get('/api/models/director-agents/'+cid) if x['role']=='script' and not x.get('parentThreadId'))
v=get('/api/models/director-text/'+cid+'/'+a['threadId'])
print('RUN',v['runId'],v['status'],v.get('model'),v.get('activity'),round(((v.get('finishedAt') or time.time()*1000)-v['startedAt'])/1000,1),'s',v.get('error'))
print('DRAFT',[(k,len(x) if isinstance(x,list) else bool(x)) for k,x in v.get('scriptDraft',{}).get('candidate',{}).items()])
for t in v.get('diagnostics',{}).get('tools',[]):
 o=t.get('toolOutput');print('TOOL',t.get('toolName'),t.get('status'),{k:o[k] for k in ('status','errors') if k in o} if isinstance(o,dict) else '')
if v['status']!='running':
 (e/'run.json').write_text(json.dumps({k:v.get(k) for k in ['runId','threadId','model','status','error','startedAt','finishedAt','execution','toolCalls','scriptDraft','diagnostics','usage','stagedScript']},ensure_ascii=False,indent=2))
 print('USAGE',{k:(v.get('usage') or {}).get(k) for k in ['inputTokens','outputTokens','cacheReadTokens','reasoningTokens','contextTokens']})
latest=call('script/latest')
if latest:
 c=latest['candidate'];src=call('script/source');assert src['sha256']==inp['sourceSha']==c['sourceSha']
 (e/'knowledge.json').write_text(json.dumps(latest,ensure_ascii=False,indent=2));obj=call('script/objects');(e/'objects.json').write_text(json.dumps(obj,ensure_ascii=False,indent=2))
 print('N',latest['ref'],latest['sha256'],'objects',len(obj))
 print('COUNTS',[(k,len(c[k])) for k in ['chapters','scenes','events','reveal','gaps','analysis']])
 print('OVERALL',json.dumps(c['overall'],ensure_ascii=False))
 print('CHAPTERS',[(x['ref'],x['title'],x['scenes']) for x in c['chapters']])
 print('SCENES',[(x['ref'],x['title'],x.get('storyTime'),x.get('eventDuration'),x.get('narrativeMode'),x.get('seconds')) for x in c['scenes']])
 raw=src['text'].encode('utf-16-le');count=0
 for k in ('scenes','events','reveal','gaps','analysis'):
  for x in c[k]:
   if k!='scenes':print(k,x['ref'],x['kind'],x['text'])
   for an in x.get('evidence',[]):
    assert raw[2*an['start']:2*an['end']].decode('utf-16-le')==an['quote'];count+=1
 print('EXACT ANCHORS',count)
 assert all('seconds' not in x for x in c['scenes'])
 print('REPEATED QUOTE ANCHORS',[(x['ref'],an['start'],an['quote']) for k in ('scenes','events','reveal','gaps','analysis') for x in c[k] for an in x.get('evidence',[]) if '别开门' in an['quote']])
 project=get('/api/storage/projects/'+cid)['value'];print('PROJECT',project['title'],'nodes',len(project['nodes']),[(n['title'],n.get('metadata',{}).get('scriptObjectVersion')) for n in project['nodes']])
 for n in project['nodes']:
  md=n.get('metadata',{})
  if md.get('war170ScriptRole')=='source': print('SOURCE TERMS',md.get('scriptSemanticTerms'))
 (e/'summary.json').write_text(json.dumps({'ref':latest['ref'],'sha':latest['sha256'],'objects':len(obj),'anchors':count,'counts':{k:len(c[k]) for k in ['chapters','scenes','events','reveal','gaps','analysis']},'nodes':len(project['nodes'])},ensure_ascii=False,indent=2))
