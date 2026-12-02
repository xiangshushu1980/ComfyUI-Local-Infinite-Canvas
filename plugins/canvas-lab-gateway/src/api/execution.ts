import type { CanvasNodeContext, ReadonlyCanvasNode } from '@infinite-canvas/plugin-sdk';
import { endpointKey, GatewayClient, localEndpoint } from './client';
import { planWorkflow, planFree, type WorkflowConfig, type FreeConfig, type Media } from './request-plan';

export type SourceRef = { nodeId:string; kind:Media['kind']; storageKey:string; title:string };
export type Output = { slot:string; kind:'image'|'video'; mime:string; bytes:number; sha256:string };
export type Run = { projectId:string; nodeId:string; runId:string; endpoint:string; phase:'submitting'|'queued'|'completed'|'failed'|'unknown'; taskId?:string; error?:string; outputs?:Output[] };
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
export async function executeMock(ctx:CanvasNodeContext,config:WorkflowConfig|FreeConfig,refs:SourceRef[],report:(message:string)=>void) {
    const signal=ctx.plugin.signal;
    const projectId=ctx.getSnapshot().projectId,nodeId=ctx.node.id;
    const current=()=>ctx.getNode(nodeId);
    const node=current();
    if(!node||node.type!==ctx.node.type||locked(runOf(node)))throw Error('节点不存在或已有未解决任务');
    // This stage is deliberately NOT a production execution path.
    if(location.origin!=='http://127.0.0.1:17379')throw Error('本阶段仅允许隔离 CLI 模拟执行');
    const base=localEndpoint(await ctx.storage.get<string>(endpointKey)??'');
    if(base!=='http://127.0.0.1:18199')throw Error('本阶段禁止连接非隔离 Gateway');
    const get=async(route:string,init?:RequestInit)=>{
        const r=await fetch(base+route,{...init,credentials:'omit',redirect:'error',cache:'no-store',signal});
        if(!r.ok)throw Error('Gateway HTTP '+r.status+' '+(await r.text()).slice(0,400));
        return r;
    };
    const marker=await (await get('/__war169_mock_execution')).json();
    if(marker?.fixture!=='WAR169-P5b-2b'||marker?.synthetic!==true)throw Error('缺少模拟执行许可标记');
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
    const own=()=>{signal.throwIfAborted();const n=current();if(ctx.getSnapshot().projectId!==projectId||!n||n.type!==ctx.node.type||runOf(n)?.runId!==run.runId)throw Error('任务归属已变化');return n;};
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
            const route='/v1/videos/'+encodeURIComponent(response.id);
            let complete=false;
            for(let i=0;i<100;i++){
                own();const s=await (await get(route)).json();if(s.id!==run.taskId)throw Error('任务回执不匹配');
                report('模拟任务 '+s.status);
                if(s.status==='completed'){complete=true;break;}
                if(s.status==='failed'||s.status==='cancelled'){run.phase='failed';throw Error(s.error?.message||s.status);}
                await sleep(150);
            }
            if(!complete)throw Error('轮询超时，保留任务回执');
            routes=[route+'/content'];
        }else{
            if(!Array.isArray(response.data)||!response.data.length)throw Error('图片回执为空');
            routes=response.data.map((d:{url:string})=>{
                const u=new URL(d.url,base);
                if(u.origin!==base||!/^\/files\/[a-zA-Z0-9_.-]+$/.test(u.pathname)||u.search||u.hash)throw Error('结果 URL 不在隔离 Gateway');
                return u.pathname;
            });
        }
        const files:{key:string;file:Blob}[]=[],outputs:Output[]=[];
        for(const [i,route] of routes.entries()){
            own();const blob=await (await get(route)).blob();
            if(!blob.size||!blob.type.startsWith(kind+'/'))throw Error('结果类型不匹配');
            const slot='gateway-'+run.runId+'-'+(i+1);
            files.push({key:slot,file:blob});outputs.push({slot,kind,mime:blob.type,bytes:blob.size,sha256:await digest(blob)});
        }
        const owner=own();
        run.phase='completed';run.outputs=outputs;
        // Keep previous attachment slots; a fresh run has unique slots.
        const receipt=await ctx.updateMetadata({gatewayRun:{...run}}, {keys:[...(owner.metadata?.attachments??[]).map(a=>a.slot),...files.map(f=>f.key)],files});
        await ctx.plugin.canvas().flush();
        if(receipt.projectId!==projectId||!receipt.nodes.find(n=>n.id===nodeId)?.metadata?.attachments?.some(a=>a.slot===outputs[0].slot))throw Error('结果持久化回执不匹配');
        report('模拟结果已保存');
    }catch(e){
        // Network uncertainty is NOT safe to retry. Keep owner/run and task ID.
        if(!signal.aborted){
            try{own();run.phase=run.phase==='failed'?'failed':run.taskId?'queued':'unknown';run.error=String(e);await ctx.updateMetadata({gatewayRun:{...run}});await ctx.plugin.canvas().flush();}catch{}
        }
        throw e;
    }
}
