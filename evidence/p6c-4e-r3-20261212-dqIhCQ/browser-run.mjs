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
    if(url.pathname==="/api/models/director-agents/chat")return route.fulfill({status:409,json:{error:"STALE_OR_INCOMPATIBLE_THREAD"}});
    if(url.pathname==="/api/models/director-agents/manage")return route.fulfill({status:409,json:{error:"MODEL_CONFIG_CHANGED"}});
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
 await waitStatus("状态未知");assert.equal(await release.count(),0);record("R3 initial 503 shows unknown without release");
 statusError=false;await refresh();await eq(()=>page.getByLabel("Canvas 自有 Strata 资源").count(),0);
 assert.equal(await option().isDisabled(),true);assert.equal(await release.count(),0);record("default remote, disabled local, idle status hidden");
 statusError=true;await refresh();await waitStatus("状态未知");assert.equal(await release.count(),0);record("R3 idle then 503 shows unknown without release");
 statusError=false;status={state:"invalid",canRelease:false};await refresh();await waitStatus("状态未知");assert.equal(await release.count(),0);record("R3 malformed 200 stays unknown");
 status={state:"idle",canRelease:false};await refresh();await eq(()=>page.getByLabel("Canvas 自有 Strata 资源").count(),0);

 admitted=true;health="resource-busy";await refresh();await eq(()=>option().textContent().then(t=>t.includes("资源占用")),true);assert.equal(await option().isDisabled(),true);record("busy local remains disabled");
 health="ready";await refresh();await eq(()=>option().isDisabled(),false);
 page.once("dialog",d=>d.dismiss());await select.selectOption(key);await eq(()=>page.getByTestId("calls").textContent(),"0");assert.equal(await select.inputValue(),rkey);record("cancelled switch leaves bound model untouched");
 page.once("dialog",d=>d.accept());await select.selectOption(key);await eq(()=>page.getByTestId("bound").textContent(),local.model);await eq(()=>select.inputValue(),key);record("confirmed switch updates bound model exactly once");
 for(const mode of ["Side","Node","History"]){await page.getByRole("button",{name:mode,exact:true}).click();await eq(()=>select.count(),0);assert.ok(await page.getByText("Strata · 512K",{exact:true}).isVisible());record(mode+" is read-only binding");}
 await page.getByRole("button",{name:"Main",exact:true}).click();await eq(()=>select.inputValue(),key);
 await page.getByRole("button",{name:"Busy toggle"}).click();assert.equal(await select.isDisabled(),true);await page.getByRole("button",{name:"Busy toggle"}).click();
 await page.getByRole("button",{name:"Failure toggle"}).click();page.once("dialog",d=>d.accept());await select.selectOption(rkey);await page.getByRole("alert").filter({hasText:"模型切换未确认"}).waitFor();assert.equal(await page.getByTestId("bound").textContent(),local.model);assert.equal(await select.inputValue(),key);record("busy and failed replacement do not change binding");
 await page.getByRole("button",{name:"Failure toggle"}).click();page.once("dialog",d=>d.accept());await select.selectOption(rkey);await eq(()=>page.getByTestId("bound").textContent(),remote.model);await eq(()=>select.inputValue(),rkey);
 remoteIdentity="new-a";await refresh();await eq(()=>select.inputValue(),"");assert.match(await select.locator("option:checked").textContent(),/绑定待核对/);record("configuration drift is visible; no automatic rebind");
 status={state:"busy",leaseId:"owned",canRelease:false};await refresh();await waitStatus("执行中");assert.equal(await release.count(),0);record("busy resource cannot be released");
 status={state:"resident",leaseId:"owned",canRelease:true};await refresh();await waitStatus("驻留");await release.waitFor();
 page.once("dialog",d=>d.dismiss());await release.click();assert.equal(posts,0);record("cancel release does not send request");
 statusError=true;await refresh();await waitStatus("状态未知");assert.equal(await release.count(),0);record("stale status cannot release");
 statusError=false;releaseError=true;await refresh();await release.waitFor();page.once("dialog",d=>d.accept());await release.click();await page.getByRole("alert").filter({hasText:"租约已变化"}).waitFor();assert.equal(posts,1);record("release conflict visible; no automatic retry");
 releaseError=false;status={state:"resident",leaseId:"next-owned",canRelease:true};await refresh();await release.waitFor();page.once("dialog",d=>d.accept());await release.click();await eq(()=>release.count(),0);await eq(()=>page.getByLabel("Canvas 自有 Strata 资源").count(),0);assert.equal(posts,2);record("exact newly displayed lease release succeeds; idle hides");
 status={state:"faulted",leaseId:"faulted",canRelease:true};await refresh();await waitStatus("归属待确认");assert.equal(await release.isVisible(),true);record("faulted custody is visible");
 assert.match(await page.getByTestId("local-error").textContent(),/本地认证失败/);assert.match(await page.getByTestId("warning").textContent(),/不需要重跑/);record("local auth error and completed-answer resource warning");
 const errors=await page.evaluate(()=>window.r1aStoreFixture());
 assert.equal(errors.length,4);assert.ok(errors.slice(0,3).every(x=>x.includes("会话配置或状态已经改变")));assert.match(errors[3],/模型配置已变化/);
 const chats=report.requests.filter(r=>r.path==="/api/models/director-agents/chat").map(r=>JSON.parse(r.body));
 assert.equal(chats.length,2);assert.equal(chats[0].expectedRunId,"visible-old");assert.equal(chats[0].prompt,"draft");assert.equal(chats[1].expectedRunId,"visible-old");assert.equal(chats[1].edit.itemId,"item");
 record("actual store preserves visible run through flush; already stale rejects; edit CAS retained");
 const manage=report.requests.filter(r=>r.path==="/api/models/director-agents/manage").map(r=>JSON.parse(r.body));
 assert.equal(manage.length,1);assert.equal(manage[0].expectedRunId,"visible-old");assert.deepEqual(manage[0].selection,{groupId:"s",model:local.model,expectedExecutionIdentity:"b"});
 record("actual store transmits selected execution identity with replace");
 assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.blocked,[]);
 await page.screenshot({path:resolve(E,"browser-faulted.png")});
 report.result="PASS";
}catch(error){report.result="FAIL";report.error=String(error?.stack??error);throw error;}
finally{if(browser)await browser.close();if(server)await server.close();writeFileSync(resolve(E,"browser-result.json"),JSON.stringify(report,null,2));}
