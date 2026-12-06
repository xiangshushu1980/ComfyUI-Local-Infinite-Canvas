import http from "node:http";
import {randomBytes} from "node:crypto";
import {readFile} from "node:fs/promises";
import {homedir} from "node:os";
import {pathToFileURL} from "node:url";
import {join} from "node:path";
import {persistentEncryption} from "./persistent-encryption.mjs";
const dependencyRoot=process.env.SIWC_DEPENDENCY_ROOT || join(homedir(),".local/share/canvas-lab/siwc");
const {createChatGPT}=await import(pathToFileURL(join(dependencyRoot,"devkit/packages/local/dist/index.js")));
const {createBridge}=await import("./bridge.mjs");
const webPort=17392,callbackPort=17393,bridgePort=17390;
const origin="http://127.0.0.1:"+webPort,canvas="http://127.0.0.1:3000";
const dataDir=join(homedir(),".local/state/canvas-lab/siwc");
const {encryption:sessionEncryption,localSecret}=await persistentEncryption(dataDir);
const csrf=randomBytes(32).toString("hex");
let phase="configuring",detail="",models=[],authorizationReady=null,loginActive=false;
const client=createChatGPT({appName:"Canvas Lab",appId:"canvas-lab-siwc-preview",redirectPort:callbackPort,storageDir:dataDir,credentialEncryption:sessionEncryption,openBrowser(url){
 const u=new URL(url);
 if(u.protocol!=="https:"||u.hostname!=="auth.openai.com"||!["/authorize","/api/accounts/authorize"].includes(u.pathname))throw Error("Unexpected authorization destination");
 if(!authorizationReady)throw Error("No pending local login");
 authorizationReady(url);
}});
const {server:bridge,listen}=createBridge({client,localSecret,port:bridgePort,isReady:()=>phase==="ready",onAuthFailure(){if(!loginActive&&phase!=="configuring"){phase="error";detail="sign_in_required"}}});
await listen();
function safeError(e){return typeof e?.code==="string"&&/^[a-z0-9_]{1,100}$/.test(e.code)?e.code:"connection_error"}
async function canvasJSON(path,options){
 const r=await fetch(canvas+path,{...options,signal:AbortSignal.timeout(8000),redirect:"error"});
 if(!r.ok)throw Error("Canvas local configuration failed: "+r.status);
 return r.json();
}
async function connectCanvas(){
 const session=await client.getSession();
 if(session.status!=="connected"||!session.sharing)throw Object.assign(Error("Sharing not enabled"),{code:"sharing_not_enabled"});
 models=await client.listModels();
 if(!models.length)throw Object.assign(Error("No eligible models"),{code:"no_eligible_models"});
 const scriptId="canvas-lab-siwc-preview";
 const script={id:scriptId,name:"ChatGPT 订阅 Responses",description:"本地官方 OAuth 订阅，仅原生聊天",capability:"text",source:await readFile(new URL("./call-script.js",import.meta.url),"utf8")};
 const existing=await canvasJSON("/api/storage/scripts/state");
 const current=existing?.value?.state??{scripts:[],pluginScripts:[],removedBuiltinIds:[]};
 const next={...current,scripts:[...current.scripts.filter(s=>s.id!==scriptId),script]};
 const write={method:"PUT",headers:{"content-type":"application/json"}};
 await canvasJSON("/api/storage/scripts/state",{...write,body:JSON.stringify({value:{state:next,version:1},clientId:"war169-siwc-preview"})});
 const existingChannels=await canvasJSON("/api/channels");
 const previous=existingChannels?.channels??[];
 const channel={id:"canvas-lab-siwc-preview",name:"ChatGPT 订阅",baseUrl:"http://127.0.0.1:"+bridgePort,groups:[{id:"canvas-lab-siwc-preview-group",name:"ChatGPT Plan",apiKey:localSecret,models:models.map(m=>({agentSettings:{reasoningEffort:"medium",autoCompact:false},...previous.find(c=>c.id===scriptId)?.groups?.find(g=>g.id==="canvas-lab-siwc-preview-group")?.models?.find(v=>v.name===m.slug),name:m.slug,capability:"text",scriptId}))}]};
 await canvasJSON("/api/channels",{...write,body:JSON.stringify({channels:[...previous.filter(c=>c.id!==channel.id),channel],clientId:"war169-siwc-preview"})});
 phase="ready";detail="";
 console.log("CHANNEL_CONFIGURED model_count="+models.length);
}
function json(res,status,value){res.writeHead(status,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(JSON.stringify(value))}
function html(res){
 const nonce=randomBytes(18).toString("base64");
 res.writeHead(200,{"content-type":"text/html; charset=utf-8","cache-control":"no-store","content-security-policy":`default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self' https://auth.openai.com; base-uri 'none'; frame-ancestors 'none'`,"referrer-policy":"same-origin","x-content-type-options":"nosniff"});
 res.end(`<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Canvas Lab · ChatGPT 订阅体验</title><style>body{font:16px/1.65 system-ui,sans-serif;max-width:680px;margin:9vh auto;padding:24px;background:#f7f7f5;color:#222}main{padding:30px;border:1px solid #ddd;border-radius:15px;background:white}button{font:inherit;background:#181818;color:white;padding:12px 20px;border:0;border-radius:8px;cursor:pointer}button:disabled{opacity:.5}a{color:#145cbb}small{color:#666}#status{white-space:pre-wrap}h1{font-size:24px}</style><main><h1>Canvas Lab · ChatGPT 订阅体验</h1><p>通过 OpenAI 官方授权使用符合条件的 ChatGPT 订阅额度。不需要 API Key，不会自动使用付费 API。</p><button id="login" type="button">使用 ChatGPT 登录</button><p id="status" role="status">读取连接状态…</p><p><a id="canvas" hidden href="http://canvas.localhost/canvas">打开新版画布（刷新后选择 ChatGPT 订阅模型）</a></p><small>新版正式访问入口 · 登录与持久会话。订阅登录保存在本机，重启后自动恢复；如果授权失效，请重新登录。不会读取或修改原 Codex 登录。请在官方授权页完成操作。</small></main><script nonce="${nonce}">const status=document.getElementById('status'),login=document.getElementById('login'),canvas=document.getElementById('canvas');let actionError='';async function refresh(){try{const r=await fetch('/status',{headers:{'x-canvas-login':'${csrf}'},cache:'no-store'}),s=await r.json();status.textContent=actionError||({disconnected:'尚未登录',connecting:'请在新标签页完成 ChatGPT 授权',configuring:'授权成功，正在同步模型',ready:'已连接。可用模型：'+s.models.join('、'),error:'连接未完成，请重新登录或检查本地凭据：'+s.detail})[s.phase]||s.phase;login.disabled=['connecting','configuring'].includes(s.phase);login.textContent=s.phase==='ready'?'重新登录 ChatGPT':'使用 ChatGPT 登录';canvas.hidden=s.phase!=='ready'}catch{status.textContent='本地连接暂不可用'}}login.addEventListener('click',async()=>{actionError='';login.disabled=true;status.textContent='正在启动官方授权…';try{const r=await fetch('/start',{method:'POST',headers:{'x-canvas-login':'${csrf}'},credentials:'same-origin',cache:'no-store'});const data=await r.json();if(!r.ok||!data.url){actionError=data.error||'启动授权失败';status.textContent=actionError;login.disabled=false;return}const u=new URL(data.url);if(u.origin!=='https://auth.openai.com')throw Error('Unexpected authorization destination');window.location.assign(u.href)}catch{actionError='启动授权失败，请刷新页面后重试';status.textContent=actionError;login.disabled=false}});refresh();setInterval(refresh,1000);</script></html>`);
}
const web=http.createServer(async(req,res)=>{
 if(req.headers.host!=="127.0.0.1:"+webPort){res.writeHead(403);res.end();return;}
 if(req.method==="GET"&&new URL(req.url,origin).pathname==="/"){html(res);return}
 if(req.method==="GET"&&req.url==="/status"&&req.headers["x-canvas-login"]===csrf){json(res,200,{phase,detail,models:models.map(m=>m.slug)});return}
 if(req.method==="GET"&&req.url==="/favicon.ico"){res.writeHead(204);res.end();return}
 if(req.url!=="/start"){json(res,404,{error:"Local route not found."});return}
 if(req.method!=="POST"){json(res,405,{error:"Use the login button on the local page."});return}
 const suppliedOrigin=req.headers.origin;
 const suppliedSite=req.headers["sec-fetch-site"];
 if((suppliedOrigin&&suppliedOrigin!==origin&&suppliedOrigin!=="null")||(suppliedSite&&suppliedSite!=="same-origin")||req.headers["x-canvas-login"]!==csrf){console.log("LOGIN_ACTION_REJECTED",JSON.stringify({origin:suppliedOrigin===origin?"same":suppliedOrigin==="null"?"null":suppliedOrigin?"other":"absent",site:suppliedSite==="same-origin"?"same":suppliedSite?"other":"absent",tokenMatch:req.headers["x-canvas-login"]===csrf}));json(res,403,{error:"Local login check failed. Reload the login page."});return}
 let raw="";for await(const b of req){raw+=b;if(raw.length>4096){json(res,400,{error:"Invalid form"});return}}
 if(loginActive||phase==="configuring"){json(res,409,{error:"Login is not available"});return}
 loginActive=true;phase="connecting";detail="";
 let resolveURL,rejectURL;
 const urlPromise=new Promise((resolve,reject)=>{resolveURL=resolve;rejectURL=reject});
 authorizationReady=resolveURL;
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),300000);
 const work=(async()=>{try{
   await client.signIn({signal:ctrl.signal});
   phase="configuring";await connectCanvas();
 }catch(e){detail=safeError(e);phase="error";rejectURL(Error("Login failed"));console.log("LOGIN_ERROR "+detail)}
 finally{clearTimeout(timer);authorizationReady=null;loginActive=false}})();
 try{const url=await urlPromise;json(res,200,{url})}
 catch{json(res,502,{error:"Unable to start official authorization. Check the local status."})}
 void work;
});
await new Promise((resolve,reject)=>{web.once("error",reject);web.listen(webPort,"127.0.0.1",resolve)});
console.log("LOGIN_READY http://127.0.0.1:"+webPort);
// systemd ordering is not HTTP readiness. Only restore a saved session; never
// initiate browser authorization or model inference on startup.
async function restore(){
 const s=await client.getSession();
 if(s.status!=="connected"||!s.sharing){phase=s.status==="reauth_required"?"error":"disconnected";detail=s.error?.code??"";return}
 phase="configuring";
 // Wait for local Canvas readiness without repeatedly contacting the OAuth provider.
 for(let i=0;i<12;i++){
  try{await canvasJSON("/health");break}catch(e){if(i===11)throw e;await new Promise(r=>setTimeout(r,2500))}
 }
 await connectCanvas();
}
void restore().catch(e=>{phase="error";detail=safeError(e)});

async function stop(){client.cancelSignIn();client.closeWsResponses?.();web.closeAllConnections();bridge.closeAllConnections();await Promise.all([new Promise(r=>web.close(r)),new Promise(r=>bridge.close(r))]);process.exit(0)}
process.once("SIGTERM",()=>void stop());process.once("SIGINT",()=>void stop());
