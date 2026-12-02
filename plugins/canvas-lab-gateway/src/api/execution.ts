import type { CanvasNodeContext, ReadonlyCanvasNode } from '@infinite-canvas/plugin-sdk';
import { canvasImportMedia } from '@infinite-canvas/plugin-sdk/builtin';
import { endpointKey, GatewayClient, localEndpoint } from './client';
import { planWorkflow, planFree, type WorkflowConfig, type FreeConfig, type Media } from './request-plan';

export type SourceRef = { nodeId:string; kind:Media['kind']; storageKey:string; title:string };
export type Output = { slot:string; kind:'image'|'video'; mime:string; bytes:number; sha256:string };
export type Run = { projectId:string; nodeId:string; runId:string; endpoint:string; phase:'submitting'|'queued'|'completed'|'failed'|'cancelled'|'unknown'; taskId?:string; progress?:number; error?:string; outputs?:Output[] };
export const runOf=(node:ReadonlyCanvasNode|null)=>node?.metadata?.gatewayRun as Run|undefined;
export function sourceOf(n:ReadonlyCanvasNode):SourceRef|null {
    if(n.type!=='image'&&n.type!=='video'&&n.type!=='audio')return null;
    const key=n.type==='image'?(n.metadata?.images?.find(i=>i.id===n.metadata?.primaryImageId)?.storageKey??n.metadata?.storageKey):n.metadata?.storageKey;
    return key?{nodeId:n.id,kind:n.type,storageKey:key,title:n.title}:null;
}
const digest=async(b:Blob)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await b.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
function sameSource(a:SourceRef,b:SourceRef|null){return !!b&&a.nodeId===b.nodeId&&a.storageKey===b.storageKey&&a.kind===b.kind;}
const locked=(r:Run|undefined)=>r&&['submitting','queued','unknown'].includes(r.phase);
export const isRunLocked=locked;
type Request = (route:string,init?:RequestInit)=>Promise<Response>;
type Preview = (blob:Blob|null)=>void;
const active=new Set<string>();
export function ownsRun(ctx:CanvasNodeContext,r:Run){return r.projectId===ctx.getSnapshot().projectId&&r.nodeId===ctx.node.id;}
async function connection(ctx:CanvasNodeContext){
    const signal=AbortSignal.any([ctx.plugin.signal,ctx.scope.signal]);
    if(location.origin!=='http://127.0.0.1:17379')throw Error('本阶段仅允许隔离 CLI 模拟执行');
    const base=localEndpoint(await ctx.storage.get<string>(endpointKey)??'');
    if(base!=='http://127.0.0.1:18199')throw Error('本阶段禁止连接非隔离 Gateway');
    const get:Request=async(route,init)=>{
        const r=await fetch(base+route,{...init,credentials:'omit',redirect:'error',cache:'no-store',signal});
        if(!r.ok)throw Error('Gateway HTTP '+r.status+' '+(await r.text()).slice(0,400));
        return r;
    };
    const marker=await (await get('/__war169_mock_execution')).json();
    if(marker?.fixture!=='WAR169-P5b-2b'||marker?.synthetic!==true)throw Error('缺少模拟执行许可标记');
    return {base,get,signal};
}
function owner(ctx:CanvasNodeContext,run:Run){
    ctx.scope.signal.throwIfAborted();
    const n=ctx.getNode(run.nodeId);
    if(!ownsRun(ctx,run)||!n||n.type!==ctx.node.type||runOf(n)?.runId!==run.runId||(runOf(n)?.taskId!==undefined&&runOf(n)?.taskId!==run.taskId))throw Error('任务归属已变化');
    return n;
}
async function persist(ctx:CanvasNodeContext,run:Run){
    owner(ctx,run);await ctx.updateMetadata({gatewayRun:{...run}});await ctx.plugin.canvas().flush();
}
async function saveResults(ctx:CanvasNodeContext,run:Run,get:Request,routes:string[],kind:'image'|'video',report:(m:string)=>void){
    const files:{key:string;file:Blob}[]=[],outputs:Output[]=[];
    for(const [i,route] of routes.entries()){
        owner(ctx,run);const blob=await (await get(route)).blob();
        if(!blob.size||!blob.type.startsWith(kind+'/'))throw Error('结果类型不匹配');
        const slot='gateway-'+run.runId+'-'+(i+1);
        files.push({key:slot,file:blob});outputs.push({slot,kind,mime:blob.type,bytes:blob.size,sha256:await digest(blob)});
    }
    const n=owner(ctx,run);const done:Run={...run,phase:'completed',progress:1,outputs};delete done.error;
    const keys=[...new Set([...(n.metadata?.attachments??[]).map(a=>a.slot),...files.map(f=>f.key)])];
    const receipt=await ctx.updateMetadata({gatewayRun:done},{keys,files});
    await ctx.plugin.canvas().flush();
    if(receipt.projectId!==run.projectId||!receipt.nodes.find(n=>n.id===run.nodeId)?.metadata?.attachments?.some(a=>a.slot===outputs[0].slot))throw Error('结果持久化回执不匹配');
    report('模拟结果已保存');
}
function taskRoute(run:Run){if(!run.taskId||!/^task_[a-zA-Z0-9-]+$/.test(run.taskId))throw Error('无明确任务回执');return '/v1/videos/'+encodeURIComponent(run.taskId);}
async function poll(ctx:CanvasNodeContext,run:Run,get:Request,report:(m:string)=>void,preview?:Preview){
    const route=taskRoute(run);let lastPreview='';
    for(let i=0;i<120;i++){
        owner(ctx,run);const s=await (await get(route)).json();if(s.id!==run.taskId)throw Error('任务回执不匹配');
        owner(ctx,run);
        const progress=Number.isFinite(s.progress)?Math.max(0,Math.min(1,s.progress)):0;
        const steps=s.steps&&Number.isFinite(s.steps.step)&&Number.isFinite(s.steps.total)&&s.steps.total>0?' · '+s.steps.step+'/'+s.steps.total+' 步':'';
        report('模拟任务 '+s.status+' '+Math.round(progress*100)+'%'+steps);
        // Use only the preview URL bound to this server receipt's prompt.
        if(preview&&['queued','running','cancelling'].includes(s.status)&&typeof s.prompt_id==='string'&&s.preview?.url){
            const path='/api/previews/'+encodeURIComponent(s.prompt_id);
            const candidate=new URL(s.preview.url,run.endpoint);
            if(candidate.origin===run.endpoint&&candidate.pathname===path&&!candidate.hash&&candidate.href!==lastPreview){
                try{
                    const blob=await (await get(candidate.pathname+candidate.search)).blob();
                    owner(ctx,run);
                    if(blob.type.startsWith('image/')&&blob.size){preview(blob);lastPreview=candidate.href;}
                }catch{owner(ctx,run);/* preview is best effort */}
            }
        }
        if(s.status==='completed'){preview?.(null);await saveResults(ctx,run,get,[route+'/content'],'video',report);return;}
        if(s.status==='failed'||s.status==='cancelled'){
            preview?.(null);run.phase=s.status;run.error=s.error?.message||s.status;run.progress=progress;
            await persist(ctx,run);report('任务 '+s.status);return;
        }
        if(!['queued','running','cancelling'].includes(s.status))throw Error('未知服务端状态');
        if(run.progress!==progress){run.progress=progress;await persist(ctx,run);}
        await sleep(200);
    }
    throw Error('轮询超时，保留任务回执');
}
async function exclusive(ctx:CanvasNodeContext,fn:()=>Promise<void>){
    const key=ctx.getSnapshot().projectId+':'+ctx.node.id;
    if(active.has(key))throw Error('该节点已有执行或查询');
    active.add(key);try{await fn();}finally{active.delete(key);}
}
export async function resumeMock(ctx:CanvasNodeContext,report:(m:string)=>void,preview?:Preview){
    return exclusive(ctx,async()=>{
        const r=runOf(ctx.getNode(ctx.node.id));if(!r||r.phase!=='queued'||!r.taskId||!ownsRun(ctx,r))throw Error('无可恢复的本节点任务');
        const run={...r};const {base,get}=await connection(ctx);if(base!==run.endpoint)throw Error('Gateway 地址已变化');
        await poll(ctx,run,get,report,preview);
    });
}
export async function cancelMock(ctx:CanvasNodeContext,report:(m:string)=>void){
    const r=runOf(ctx.getNode(ctx.node.id));if(!r||r.phase!=='queued'||!r.taskId||!ownsRun(ctx,r))throw Error('无可取消的本节点任务');
    const {base,get}=await connection(ctx);if(base!==r.endpoint)throw Error('Gateway 地址已变化');
    owner(ctx,r);const result=await (await get(taskRoute(r)+'/cancel',{method:'POST'})).json();
    if(result.id!==r.taskId)throw Error('取消回执不匹配');
    report('已请求取消，终态以查询为准');
}
export async function executeMock(ctx:CanvasNodeContext,config:WorkflowConfig|FreeConfig,refs:SourceRef[],report:(message:string)=>void,preview?:Preview) {
    return exclusive(ctx,()=>submit(ctx,config,refs,report,preview));
}
async function submit(ctx:CanvasNodeContext,config:WorkflowConfig|FreeConfig,refs:SourceRef[],report:(message:string)=>void,preview?:Preview) {
    const projectId=ctx.getSnapshot().projectId,nodeId=ctx.node.id;
    const current=()=>ctx.getNode(nodeId);
    const node=current(),previous=runOf(node);
    if(!node||node.type!==ctx.node.type||locked(previous)||(previous&&!ownsRun(ctx,previous)))throw Error('节点不存在、归属不符或已有未解决任务');
    const {base,get,signal}=await connection(ctx);
    const catalog=await new GatewayClient(base,signal).catalog();
    const media:Media[]=[];
    for(const ref of refs){
        const n=ctx.getNode(ref.nodeId);
        if(!n||!sameSource(ref,sourceOf(n)))throw Error('参考素材已修改或删除，请重新选择');
        const blob=await (ref.kind==='image'?ctx.images:ctx.media).read(ref.storageKey,undefined,signal);
        const extension=blob.type.split('/')[1]?.replace('jpeg','jpg').split(';')[0]||'bin';
        media.push({kind:ref.kind,file:new File([blob],ref.title.replace(/[^a-zA-Z0-9._-]/g,'_')+'.'+extension,{type:blob.type})});
    }
    const plan='modelId' in config?await planWorkflow(config,catalog,media):planFree(config,catalog.free.find(e=>e.id===config.id)??(()=>{throw Error('自由工作流不存在');})(),media);
    for(const ref of refs){const n=ctx.getNode(ref.nodeId);if(!n||!sameSource(ref,sourceOf(n)))throw Error('参考素材在读取期间发生变化');}
    signal.throwIfAborted();
    if(ctx.getSnapshot().projectId!==projectId||!current()||locked(runOf(current())))throw Error('任务归属已变化');
    const run:Run={projectId,nodeId,runId:crypto.randomUUID(),endpoint:base,phase:'submitting'};
    const own=()=>owner(ctx,run);
    await ctx.updateMetadata({...('modelId'in config?{gatewayConfig:config}:{gatewayFreeConfig:config}),gatewayRefs:refs,gatewayRun:run});
    await ctx.plugin.canvas().flush();
    own();
    try{
        // Revalidate the frozen references after the persistence boundary.
        for(const ref of refs){const n=ctx.getNode(ref.nodeId);if(!n||!sameSource(ref,sourceOf(n))){run.phase='failed';throw Error('发送前参考素材已变化，未提交');}}
        report('正在提交模拟任务');
        const response=await (await get(plan.route,{method:'POST',headers:plan.headers,body:plan.body})).json();
        own();
        const kind=plan.route.endsWith('/videos')?'video':'image';
        let routes:string[];
        if(kind==='video'){
            if(typeof response.id!=='string'||!/^task_[a-zA-Z0-9-]+$/.test(response.id))throw Error('视频回执异常');
            run.taskId=response.id;run.phase='queued';await ctx.updateMetadata({gatewayRun:{...run}});await ctx.plugin.canvas().flush();
            await poll(ctx,run,get,report,preview);return;
        }else{
            if(!Array.isArray(response.data)||!response.data.length)throw Error('图片回执为空');
            routes=response.data.map((d:{url:string})=>{
                const u=new URL(d.url,base);
                if(u.origin!==base||!/^\/files\/[a-zA-Z0-9_.-]+$/.test(u.pathname)||u.search||u.hash)throw Error('结果 URL 不在隔离 Gateway');
                return u.pathname;
            });
        }
        await saveResults(ctx,run,get,routes,'image',report);
    }catch(e){
        // Network uncertainty is NOT safe to retry. Keep owner/run and task ID.
        if(!signal.aborted){
            try{const n=own();if(runOf(n)?.phase!=='completed'){run.phase=run.phase==='failed'?'failed':run.taskId?'queued':'unknown';run.error=String(e);await persist(ctx,run);}}catch{}
        }
        throw e;
    }
}

// Selection is a slot within the latest completed, owned run; old attachments
// remain retained but are not automatically reinterpreted as current results.
export function selectedOutput(n:ReadonlyCanvasNode,projectId:string){
    const run=runOf(n);
    if(run?.phase!=='completed'||run.projectId!==projectId||run.nodeId!==n.id)return undefined;
    return run.outputs?.find(o=>o.slot===n.metadata?.gatewaySelectedSlot)??run.outputs?.[0];
}
export async function exportSelected(ctx:CanvasNodeContext,slot:string){
    const n=ctx.getNode(ctx.node.id),run=runOf(n);
    if(!n||!run||run.phase!=='completed'||!ownsRun(ctx,run))throw Error('没有属于本节点的完成结果');
    const output=run.outputs?.find(o=>o.slot===slot),attachment=n.metadata?.attachments?.find(a=>a.slot===slot);
    if(!output||!attachment)throw Error('结果附件不存在');
    const signal=AbortSignal.any([ctx.plugin.signal,ctx.scope.signal]);
    const blob=await ctx.media.read(attachment.storageKey,undefined,signal);
    if(blob.size!==output.bytes||blob.type!==output.mime||await digest(blob)!==output.sha256)throw Error('结果附件校验失败');
    const latest=owner(ctx,run);
    if(runOf(latest)?.phase!=='completed'||latest.metadata?.attachments?.find(a=>a.slot===slot)?.storageKey!==attachment.storageKey)throw Error('结果已变化');
    const extension=output.kind==='video'?'mp4':blob.type==='image/jpeg'?'jpg':blob.type==='image/webp'?'webp':'png';
    const file=new File([blob],'Gateway-'+run.runId.slice(0,8)+'-'+(run.outputs!.findIndex(o=>o.slot===slot)+1)+'.'+extension,{type:blob.type});
    return ctx.commands.execute(canvasImportMedia,{sourceNodeId:n.id,files:[file]},{scope:ctx.scope,signal});
}
export async function copyConfiguration(ctx:CanvasNodeContext,config:WorkflowConfig|FreeConfig,refs:SourceRef[]){
    const n=ctx.getNode(ctx.node.id);
    if(!n||n.type!==ctx.node.type)throw Error('源节点不存在');
    const id=n.type+'-'+crypto.randomUUID();
    const metadata=JSON.parse(JSON.stringify({...('modelId'in config?{gatewayConfig:config}:{gatewayFreeConfig:config}),gatewayRefs:refs}));
    const receipt=await ctx.transact([{type:'add_node',node:{id,type:n.type,title:n.title+' · 配置副本',position:{x:n.position.x+n.width+48,y:n.position.y+48},width:n.width,height:n.height,metadata}}]);
    await ctx.plugin.canvas().flush();
    if(!receipt.nodes.some(x=>x.id===id&&!runOf(x)))throw Error('配置副本回执异常');
    return id;
}
