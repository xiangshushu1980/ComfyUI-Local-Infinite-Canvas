from pathlib import Path
p=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-98/scripts/test-stage-b-agent-sse.cjs')
s=p.read_text()
s=s.replace('const api={clients:new Map(),states:[],results:[],httpRequests:[]};','const api={clients:new Map(),states:[],results:[],httpRequests:[],queued:[],delivered:[],streamCalls:0};')
old="""   if(u.hostname==='127.0.0.1'&&u.port===String(port))return route.continue();"""
new="""   if(u.hostname==='127.0.0.1'&&u.port===String(port)){
    const headers={'access-control-allow-origin':'http://canvas.localhost','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type','access-control-allow-private-network':'true'};
    const reply=(body)=>route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify(body)});
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    if(u.pathname==='/events'){
     const clientId=u.searchParams.get('clientId')||'';
     api.clients.set(clientId,true);api.streamCalls++;
     const events=['retry: 400','event: hello','data: '+JSON.stringify({ok:true,clientId,protocolVersion:6,workspace:{activeThreadId:'war98-thread'},conversation,codex:{busy:false,threadId:'war98-thread',turnId:''},pendingApprovals:[]})];
     for(const item of api.queued.splice(0)){events.push('','event: tool_call','data: '+JSON.stringify(item));api.delivered.push(item.requestId);}
     return route.fulfill({status:200,contentType:'text/event-stream',headers,body:events.join('\\n')+'\\n\\n'});
    }
    let payload={};try{payload=route.request().postDataJSON()||{}}catch{}
    if(u.pathname==='/canvas/state')api.states.push({clientId:u.searchParams.get('clientId')||'',projectId:payload.projectId,hasCanvas:payload.hasCanvas,nodes:payload.nodes?.length||0});
    if(u.pathname==='/canvas/result')api.results.push({clientId:u.searchParams.get('clientId')||'',...payload,receivedAt:Date.now()});
    const response=u.pathname==='/config'?{ok:true,protocolVersion:6,url:'',hasToken:true}:
      u.pathname==='/agent/codex/threads'?{ok:true,data:[],workspace:{workspacePath:'/tmp'},conversation}:
      u.pathname==='/agent/codex/threads/reset'?{ok:true,conversation}:
      u.pathname==='/agent/codex/models'?{ok:true,data:[]}:
      u.pathname==='/agent/codex/skills'?{ok:true,data:[],errors:[]}:
      {ok:true,conversation};
    return reply(response);
   }"""
assert s.count(old)==1;s=s.replace(old,new)
old="""   const stream=api.clients.get(result.clientId);
   if(!stream)throw Error('No SSE client');
   const event={requestId,name:'canvas_apply_ops',targetClientId,expectedProjectId,input:{ops:[{type:'add_node',nodeType:'text',id:nodeId,title:nodeId,x:100,y:100,metadata:{content:'WAR-98 Agent smoke'}}]}};
   stream.write('event: tool_call\\ndata: '+JSON.stringify(event)+'\\n\\n');"""
new="""   if(!api.clients.has(result.clientId))throw Error('No SSE client');
   const event={requestId,name:'canvas_apply_ops',targetClientId,expectedProjectId,input:{ops:[{type:'add_node',nodeType:'text',id:nodeId,title:nodeId,x:100,y:100,metadata:{content:'WAR-98 Agent smoke'}}]}};
   api.queued.push(event);"""
assert s.count(old)==1;s=s.replace(old,new)
s=s.replace("result.debug={url:page.url(),body:(await page.locator('body').innerText()).slice(-850),requests:api.httpRequests};","result.debug={url:page.url(),body:(await page.locator('body').innerText()).slice(-400),requests:api.httpRequests};")
s=s.replace("  result.errors=result.errors.slice(0,10);","  result.errors=result.errors.slice(0,10);result.streamCalls=api.streamCalls;result.delivered=api.delivered;result.requests=result.requests?.filter(x=>x.includes('war98-test')).slice(0,8);")
p.write_text(s)
print('browser-intercepted SSE transport configured')
