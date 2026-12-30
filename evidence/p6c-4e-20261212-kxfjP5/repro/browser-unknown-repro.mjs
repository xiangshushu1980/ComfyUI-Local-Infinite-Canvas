import {createServer} from "vite";
import react from "@vitejs/plugin-react";
import {createRequire} from "node:module";
import {readFileSync,writeFileSync} from "node:fs";
import {resolve,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url);
const {chromium}=require("/home/sean/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright");
const E=process.argv[2],fixture=dirname(fileURLToPath(import.meta.url)),repo=resolve(fixture,"../../..");
const report={checks:[],pageErrors:[],requests:[],blocked:[]};
const record=(name)=>{report.checks.push(name);console.log("PASS",name);};
let server,browser;
try{
 server=await createServer({configFile:false,root:fixture,cacheDir:resolve(E,"vite-cache"),plugins:[react()],resolve:{alias:{"@workbench":resolve(repo,"packages/workbench/src")},dedupe:["react","react-dom","@tanstack/react-query"]},server:{host:"127.0.0.1",port:0,strictPort:true,fs:{allow:[repo]},hmr:false,watch:null,preTransformRequests:false},define:{__APP_VERSION__:JSON.stringify("fixture"),__APP_RELEASES__:"[]"}});
 await server.listen();const port=server.httpServer.address().port,origin="http://127.0.0.1:"+port;
 browser=await chromium.launch({headless:true,executablePath:"/home/sean/.cache/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-linux64/chrome-headless-shell",args:["--no-sandbox","--disable-gpu","--disable-dev-shm-usage","--disable-background-networking"]});
 const page=await browser.newPage({viewport:{width:1120,height:720}});
 page.on("pageerror",e=>{report.pageErrors.push(e.message);console.log("PAGE_ERROR",e.message);});
 let admitted=false,health="ready",status={state:"idle",canRelease:false},statusError=true,releaseError=false,posts=0;
 let remoteIdentity="a";
 const remote={groupId:"r",model:"gpt-6-luna",providerId:"chatgpt-siwc",label:"Luna",admitted:true,isDefault:true,health:"ready",executionIdentity:"a"};
 const local={groupId:"s",model:"qwen4-35b-a3b-ud-iq4_xs",providerId:"strata",label:"Strata",isDefault:false,executionIdentity:"b"};
 await page.route("**/*",async route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin!==origin){report.blocked.push(url.origin);return route.abort();}
    if(!url.pathname.startsWith("/api/"))return route.continue();
    report.requests.push({path:url.pathname+url.search,method:request.method(),body:request.postData()});
    if(url.pathname==="/api/models/professional-candidates"){
        assert.equal(url.searchParams.get("role"),"entity");assert.equal(url.searchParams.get("purpose"),"interactive");
        return route.fulfill({json:[{...remote,executionIdentity:remoteIdentity},{...local,admitted,health}]});
    }
    if(url.pathname==="/api/models/strata/status")return route.fulfill({status:statusError?503:200,json:statusError?{error:"STRATA_STATUS_UNAVAILABLE"}:status});
    if(url.pathname==="/api/models/strata/release"){
        posts++;assert.equal(request.method(),"POST");assert.deepEqual(request.postDataJSON(),{expectedLeaseId:status.leaseId});
        if(releaseError)return route.fulfill({status:409,json:{error:"STRATA_LEASE_CHANGED"}});
        status={state:"idle",canRelease:false};
        return route.fulfill({json:status});
    }
    return route.fulfill({status:404,json:{error:"fixture only"}});
 });
 const eq=async(fn,expected)=>{for(let i=0;i<100;i++){const actual=await fn();if(actual===expected)return;await new Promise(r=>setTimeout(r,50));}assert.equal(await fn(),expected);};
 const select=page.getByRole("combobox",{name:"专业主会话模型"});
 const release=page.getByRole("button",{name:"释放 Strata 资源"});
 const key=JSON.stringify(["s",local.model,"b"]),rkey=JSON.stringify(["r",remote.model,"a"]);
 const option=()=>select.locator('option').filter({hasText:"Strata"});
 const refresh=async()=>{await page.getByRole("button",{name:"Refresh fixture"}).click();};
 const waitStatus=async(txt)=>{await page.getByLabel("Canvas 自有 Strata 资源").getByText(txt,{exact:false}).waitFor({state:"visible"});};
 await page.goto(origin,{waitUntil:"domcontentloaded",timeout:45000});
 await select.waitFor({timeout:45000});await eq(()=>select.inputValue(),rkey);
 await eq(()=>report.requests.filter(r=>r.path==="/api/models/strata/status").length>0,true);
 await page.waitForTimeout(300);
 assert.equal(await page.getByLabel("Canvas 自有 Strata 资源").count(),0);record("REPRO P2-3 initial status 503 hidden");
 statusError=false;await refresh();await page.waitForTimeout(300);
 assert.equal(await page.getByLabel("Canvas 自有 Strata 资源").count(),0);
 statusError=true;await refresh();await page.waitForTimeout(300);
 assert.equal(await page.getByLabel("Canvas 自有 Strata 资源").count(),0);record("REPRO P2-3 idle to 503 hidden");
 assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.blocked,[]);
 await page.screenshot({path:resolve(E,"browser-faulted.png")});
 report.result="PASS";
}catch(error){report.result="FAIL";report.error=String(error?.stack??error);throw error;}
finally{if(browser)await browser.close();if(server)await server.close();writeFileSync(resolve(E,"browser-result.json"),JSON.stringify(report,null,2));}
