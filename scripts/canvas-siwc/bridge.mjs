// Independent, local-only Canvas Lab channel adapter. No credential export or API-key fallback.
import http from 'node:http';
import {timingSafeEqual} from 'node:crypto';
import {once} from 'node:events';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=process.env.SIWC_DEPENDENCY_ROOT || join(homedir(),'.local/share/canvas-lab/siwc');
const {validateRawRequest}=await import(pathToFileURL(join(root,'devkit/packages/local/dist/raw-responses.js')));
const {ChatGPTError}=await import(pathToFileURL(join(root,'devkit/packages/local/dist/index.js')));

export function createBridge({client, localSecret, port=17390,onAuthFailure=()=>{},isReady=()=>false}){
 if(typeof localSecret!=='string'||localSecret.length<32)throw Error('local channel secret required');
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('fixed local port required');
 const expected=Buffer.from('Bearer '+localSecret);
 const authorized=req=>{const v=Buffer.from(req.headers.authorization??'');return v.length===expected.length&&timingSafeEqual(v,expected)};
 const send=(res,status,data)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(data))};
 const requiresLogin=e=>e instanceof ChatGPTError&&(e.status===401||["sign_in_required","invalid_grant","invalid_refresh_token","token_expired","refresh_token_expired","refresh_token_invalidated","refresh_token_reused"].includes(e.code));
 const errorBody=(e)=>({error:{type:'api_error',code:e instanceof ChatGPTError?e.code:'connection_error',message:e instanceof ChatGPTError?e.message:'Local subscription request failed.'}});
 const server=http.createServer(async(req,res)=>{
  if(req.headers.host!=='127.0.0.1:'+port||req.headers.origin||!authorized(req)){send(res,401,{error:{message:'Local channel authorization required.'}});return;}
  const controller=new AbortController();
  res.once('close',()=>controller.abort());
  try{
   if(req.method==='GET'&&req.url==='/v1/session-status'){
    const session=await client.getSession();
    send(res,200,{ready:isReady()&&session.status==='connected'&&!!session.sharing});return;
   }
   if(req.method==='GET'&&req.url==='/v1/models'){
    const models=await client.listModels({signal:controller.signal});
    send(res,200,{object:'list',data:models.map(m=>({id:m.slug,object:'model',owned_by:'chatgpt-subscription'}))});return;
   }
   if(req.method!=='POST'||req.url!=='/v1/responses'){send(res,404,{error:{message:'Route not supported.'}});return;}
   if(req.headers['content-type']?.split(';')[0]!=='application/json'){send(res,415,{error:{message:'JSON required.'}});return;}
   let size=0;const chunks=[];
   for await(const chunk of req){size+=chunk.length;if(size>16*1024*1024)throw new ChatGPTError('invalid_request','Request too large.',false,413);chunks.push(chunk);}
   let body;try{body=validateRawRequest(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch(e){throw e instanceof ChatGPTError?e:new ChatGPTError('invalid_request','Invalid JSON request.',false,400)}
   const s=await client.getSession();
   if(s.status!=='connected'||!s.sharing)throw new ChatGPTError('sign_in_required','Sign in and enable ChatGPT plan sharing.',false,401);
   let terminal=false;
   const sessionKey=req.headers['x-canvas-siwc-session'];
   const affinityHeader=req.headers['x-canvas-siwc-affinity'];
   const affinity=process.env.SIWC_CACHE_AFFINITY!=='off'&&typeof affinityHeader==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/.test(affinityHeader)?affinityHeader:undefined;
   const useWs=process.env.SIWC_WS_MODE!=='http'&&typeof client.streamWsResponse==='function'&&typeof sessionKey==='string'&&/^[a-f0-9]{64}$/.test(sessionKey);
   const stream=useWs?client.streamWsResponse.bind(client):client.streamRawResponse.bind(client);
   await stream({body,sessionKey,affinity,signal:controller.signal,onEvent:async e=>{
    controller.signal.throwIfAborted();
    if(!res.headersSent)res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store','x-accel-buffering':'no'});
    if(!res.write('data: '+JSON.stringify(e)+'\n\n'))await once(res,'drain',{signal:controller.signal});
    if(e.type==='response.completed')terminal=true;
   }});
   if(!terminal)throw new ChatGPTError('stream_interrupted','The response ended before completion.',true);
   res.end();
  }catch(e){
   if(controller.signal.aborted||res.destroyed)return;
   if(requiresLogin(e))onAuthFailure();
   if(res.headersSent)res.end('data: '+JSON.stringify({type:'error',...errorBody(e)})+'\n\n');
   else send(res,requiresLogin(e)?401:e instanceof ChatGPTError?(e.status??502):502,errorBody(e));
  }
 });
 server.once('close',()=>client.closeWsResponses?.());
 server.requestTimeout=30_000;server.headersTimeout=10_000;
 return {server,listen:()=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.off('error',reject);resolve();})})};
}
