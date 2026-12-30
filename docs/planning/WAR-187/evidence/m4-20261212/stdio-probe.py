import json,os,pathlib,select,subprocess,tempfile
root=pathlib.Path('/home/sean/projects/canvas-lab-worktrees/war-187-maintenance-20261212')
e=pathlib.Path(__file__).parent
with tempfile.TemporaryDirectory(prefix='war187-mcp-home-') as home:
 env=dict(os.environ,HOME=home)
 cmd=['node','--import','tsx','apps/cli/src/index.ts','mcp','--url']
 p=subprocess.Popen(cmd+['http://127.0.0.1:3000'],cwd=root,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,bufsize=0)
 def send(method,params=None,id=None):
  d={'jsonrpc':'2.0','method':method}
  if params is not None:d['params']=params
  if id is not None:d['id']=id
  p.stdin.write((json.dumps(d)+'\n').encode());p.stdin.flush()
 def receive():
  assert select.select([p.stdout],[],[],12)[0], 'response timeout'
  return json.loads(p.stdout.readline())
 try:
  send('initialize',{'protocolVersion':'2025-03-26','capabilities':{},'clientInfo':{'name':'war187-isolated-probe','version':'1'}},1)
  init=receive();assert init.get('result',{}).get('serverInfo',{}).get('name')=='infinite-canvas',init
  send('notifications/initialized')
  send('tools/list',{},2)
  tools=receive();assert 'result' in tools,tools;actual=tools['result']['tools'];formal=json.loads((e/'formal-mcp-tools.json').read_text())['result']['tools']
  assert actual==formal,[(t['name']) for t in actual]
  assert len(actual)==13
  print('STDIO_EXPLICIT_URL: 13/13 schemas and annotations equal formal HTTP MCP')
  send('tools/call',{'name':'canvas_get_state','arguments':{'projectId':'war187-no-such-project'}},3)
  result=receive()['result'];assert result['isError'];assert json.loads(result['content'][0]['text'])['code']=='CANVAS_DISCONNECTED'
  print('STDIO_DISCONNECTED: typed error, no write')
  assert not pathlib.Path(home,'.infinite-canvas','canvas-mcp.json').exists()
  print('NO_GLOBAL_CONFIG_CREATED')
 finally:
  p.stdin.close();p.terminate();p.wait(timeout=5)
 for url in ['https://canvas.localhost','http://example.com','http://user:password@localhost','http://localhost/mcp','http://localhost/?x=1']:
  x=subprocess.run(cmd+[url],cwd=root,env=env,capture_output=True,text=True,timeout=10)
  assert x.returncode==1 and 'MCP 地址必须' in x.stderr,(url,x.returncode,x.stderr)
 print('INVALID_LOCAL_URL: 5/5 rejected before connecting')
