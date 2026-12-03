import type { CanvasNodeContext, ReadonlyCanvasNode } from '@infinite-canvas/plugin-sdk';
import { canvasInsertAsset } from '@infinite-canvas/plugin-sdk/builtin';
import type { Parameter, Value } from './client';
import { sourceOf } from './execution';

export type Role = { role:string;kind:'image'|'video'|'audio';min:number;max:number;label?:string };
export type Descriptor = {configurationError?:string;nativeGeneration?:{enabled:boolean;kind:"image"|"video";label:string};id:string;revision:string;label:string;description:string;parameters:(Parameter&{required?:boolean})[];inputs:Role[];output:{kind:'image'|'video';nodeId:string;field:string};loras:string[];resourceState:'unknown'|'ready'|'missing';missingResources:string[]};
export type Management = {enabled:boolean;sources:{relative:string;name:string;format:string}[];imported:{id:string;name:string;sourceRel:string;sourceChanged:boolean;sourceMissing:boolean;warnings:string[]}[]};
export type NativeCatalog = {executionAvailable:boolean;catalog:Descriptor[];management?:Management};
export const manageCatalog=(signal:AbortSignal,action:{op:'import';source:string}|{op:'sync';id:string})=>nativeRequest<{id:string;changed:boolean}>(route+'/manage',signal,action);
export type Ref = {role:string;nodeId:string;kind:Role['kind'];storageKey:string};
export type Config = {workflowId:string;revision:string;parameters:Record<string,Value|{name:string;strength:number}[]>;refs:Ref[]};
export type Asset = {collection:'images'|'media';key:string;mimeType:string};
type Target = {page:'canvas';projectId:string;nodeId:string;slotId:string};
type Snapshot = {taskId:string;target?:Target;status:'running'|'completed'|'paused'|'failed'|'interrupted'|'cancelled';result?:Asset|Asset[];message?:string;code?:string};
export type Run = {taskId:string;target:Target;phase:'submitting'|Snapshot['status']|'unknown';config:Config;asset?:Asset;error?:string};
export const nativeConfigOf=(n:ReadonlyCanvasNode|null)=>n?.metadata?.localWorkflowConfig as Config|undefined;
export const nativeRunOf=(n:ReadonlyCanvasNode|null)=>n?.metadata?.localWorkflowRun as Run|undefined;
export const pending=(r:Run|undefined)=>!!r&&['submitting','running','paused','unknown'].includes(r.phase);
export const assetUrl=(a:Asset)=>'/api/assets/'+a.collection+'/'+encodeURIComponent(a.key);
const route='/api/models/local-workflow';
class NativeRequestError extends Error {constructor(message:string,readonly admitted?:boolean){super(message)}}
export async function nativeRequest<T>(path:string,signal:AbortSignal,body?:unknown):Promise<T>{
    const response=await fetch(path,{signal,credentials:'same-origin',redirect:'error',cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)})});
    const data=await response.json().catch(()=>null);
    if(!response.ok)throw new NativeRequestError(data?.error?.message||data?.error?.code||'HTTP '+response.status,data?.admitted===false?false:undefined);
    return data as T;
}
export const getCatalog=(signal:AbortSignal)=>nativeRequest<NativeCatalog>(route+'/catalog',signal);
const taskPath=(r:Run)=>'/api/models/task/'+encodeURIComponent(r.taskId);
const signalOf=(ctx:CanvasNodeContext)=>AbortSignal.any([ctx.scope.signal,ctx.plugin.signal]);
function owns(ctx:CanvasNodeContext,r:Run){
    const n=ctx.getNode(r.target.nodeId);
    return !!n&&ctx.node.id===r.target.nodeId&&ctx.getSnapshot().projectId===r.target.projectId&&nativeRunOf(n)?.taskId===r.taskId;
}
function check(ctx:CanvasNodeContext,r:Run){signalOf(ctx).throwIfAborted();if(!owns(ctx,r))throw Error('任务已不属于当前节点');}
async function persist(ctx:CanvasNodeContext,r:Run){
    check(ctx,r);await ctx.updateMetadata({localWorkflowRun:r});await ctx.plugin.canvas().flush();
}
function assertReceipt(r:Run,s:Snapshot){
    if(s.taskId!==r.taskId||s.target?.page!=='canvas'||s.target.projectId!==r.target.projectId||s.target.nodeId!==r.target.nodeId||s.target.slotId!==r.target.slotId)throw Error('任务回执归属不匹配');
}
async function read(ctx:CanvasNodeContext,r:Run,s:Snapshot){
    check(ctx,r);assertReceipt(r,s);
    const next:Run={...r,phase:s.status,error:s.message||s.code};
    if(s.status==='completed'){
        const a=Array.isArray(s.result)?(s.result.length===1?s.result[0]:null):s.result;
        if(!a||!['images','media'].includes(a.collection)||typeof a.key!=='string'||!a.mimeType?.startsWith(a.collection==='images'?'image/':'video/'))throw Error('结果素材契约不匹配');
        next.asset=a;
    }
    await persist(ctx,next);
    return next;
}
const active=new Set<string>();
async function exclusive(ctx:CanvasNodeContext,fn:()=>Promise<void>){
    const key=ctx.getSnapshot().projectId+':'+ctx.node.id;
    if(active.has(key))throw Error('当前节点已有任务操作');
    active.add(key);try{await fn()}finally{active.delete(key)}
}
async function poll(ctx:CanvasNodeContext,r:Run,report:(m:string)=>void){
    // Video inference may take minutes. Observe the original task until it
    // reaches a different state or this node/project scope closes. The
    // server owns execution and leases; observation never re-submits.
    while(true){
        check(ctx,r);
        const s=await nativeRequest<Snapshot>(taskPath(r),signalOf(ctx));
        assertReceipt(r,s);
        if(s.status!=='running'||r.phase!=='running'||r.error!==(s.message||s.code)){
            r=await read(ctx,r,s);report('任务 '+r.phase);
        }
        if(r.phase!=='running')return;
        await new Promise(resolve=>setTimeout(resolve,1000));
    }
}
export async function readNativeImage(key:string,signal:AbortSignal) {
    const res=await fetch(assetUrl({collection:'images',key,mimeType:'image/png'}),{credentials:'same-origin',redirect:'error',signal});
    if(!res.ok)throw Error('无法读取原始图片');
    const bitmap=await createImageBitmap(await res.blob());
    if(signal.aborted){bitmap.close();signal.throwIfAborted()}
    return bitmap;
}
async function verifyEditInputs(ctx:CanvasNodeContext,config:Config){
    const mode=config.workflowId;
    if(mode!=='image-qwen21:inpaint'&&mode!=='image-qwen21:outpaint')return;
    const source=config.refs.find(r=>r.role==='source');
    if(!source)throw Error('缺少原图');
    const signal=signalOf(ctx);
    const image=await readNativeImage(source.storageKey,signal);
    const {width,height}=image;image.close();
    if(mode==='image-qwen21:inpaint'){
        const ref=config.refs.find(r=>r.role==='mask');if(!ref)throw Error('缺少黑白蒙版');
        const linkedSource=ctx.getNode(ref.nodeId)?.metadata?.maskSourceKey;
        if(linkedSource&&linkedSource!==source.storageKey)throw Error('蒙版不属于当前原图');
        const bitmap=await readNativeImage(ref.storageKey,signal);
        try{
            if(bitmap.width!==width||bitmap.height!==height)throw Error('黑白蒙版尺寸必须与原图一致');
            const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
            const c=canvas.getContext('2d',{willReadFrequently:true});if(!c)throw Error('无法检查蒙版');
            c.drawImage(bitmap,0,0);
            const pixels=c.getImageData(0,0,width,height).data;
            let nonempty=false;
            for(let i=0;i<pixels.length;i+=4){
                const v=pixels[i];if(v!==pixels[i+1]||v!==pixels[i+2]||pixels[i+3]!==255)throw Error('需要不透明灰度蒙版，不能使用蓝色标注原图');
                nonempty ||= v>0;
            }
            if(!nonempty)throw Error('蒙版没有待修改区域');
        }finally{bitmap.close()}
    }else{
        const p=config.parameters;
        const w=width+Number(p.left??0)+Number(p.right??0),h=height+Number(p.top??0)+Number(p.bottom??0);
        const targetW=Number(p.outpaintWidth),targetH=Number(p.outpaintHeight);
        if(w===width&&h===height)throw Error('至少扩展一个方向');
        if(Math.abs(targetW*h-targetH*w)>Math.max(w,h))throw Error('最终尺寸需保持扩展后比例，避免拉伸');
    }
    signal.throwIfAborted();
}
export const sourceList=(ctx:CanvasNodeContext)=>ctx.getSnapshot().nodes.map(sourceOf).filter(r=>r!==null);
export function executeNative(ctx:CanvasNodeContext,config:Config,descriptor:Descriptor,report:(m:string)=>void){
    return exclusive(ctx,async()=>{
        const n=ctx.getNode(ctx.node.id);
        if(!n||pending(nativeRunOf(n)))throw Error('存在未解决任务');
        if(config.workflowId!==descriptor.id||config.revision!==descriptor.revision)throw Error('请刷新并确认工作流版本');
        const inputs=config.refs.map(ref=>{
            const current=ctx.getNode(ref.nodeId),source=current&&sourceOf(current);
            if(!source||source.kind!==ref.kind||source.storageKey!==ref.storageKey)throw Error('参考素材已变化，请重新选择');
            return {kind:ref.kind,role:ref.role,collection:ref.kind==='image'?'images':'media',key:ref.storageKey};
        });
        await verifyEditInputs(ctx,config);
        for(const ref of config.refs){const current=ctx.getNode(ref.nodeId);if(!current||sourceOf(current)?.storageKey!==ref.storageKey)throw Error('参考素材已变化')}
        const taskId=crypto.randomUUID(),target:Target={page:'canvas',projectId:ctx.getSnapshot().projectId,nodeId:n.id,slotId:taskId};
        let run:Run={taskId,target,phase:'submitting',config};
        await ctx.updateMetadata({localWorkflowConfig:config,localWorkflowRun:run});await ctx.plugin.canvas().flush();
        try{
            check(ctx,run);
            const s=await nativeRequest<Snapshot>(route+'/task',signalOf(ctx),{taskId,target,request:{workflowId:config.workflowId,revision:config.revision,parameters:config.parameters,inputs}});
            run=await read(ctx,run,s);if(run.phase==='running')await poll(ctx,run,report);
        }catch(e){
            if(!signalOf(ctx).aborted&&owns(ctx,run)){
                // A failed HTTP response may have lost the acknowledgement.
                // Keep the exact task ID; never automatically submit again.
                const current=nativeRunOf(ctx.getNode(n.id))!;
                if(pending(current))await persist(ctx,{...current,phase:e instanceof NativeRequestError&&e.admitted===false&&current.phase==='submitting'?'failed':'unknown',error:String(e)});
            }
            throw e;
        }
    });
}
export function resumeNative(ctx:CanvasNodeContext,report:(m:string)=>void){
    return exclusive(ctx,async()=>{
        const r=nativeRunOf(ctx.getNode(ctx.node.id));if(!r||!pending(r))throw Error('没有可查询任务');check(ctx,r);
        const s=await nativeRequest<Snapshot>(taskPath(r),signalOf(ctx));assertReceipt(r,s);
        if(s.status==='paused'){
            const response=await fetch(taskPath(r)+'/resume',{method:'POST',signal:signalOf(ctx),credentials:'same-origin',redirect:'error'});
            if(!response.ok)throw Error('恢复查询失败 HTTP '+response.status);
        }
        await poll(ctx,r,report);
    });
}
export async function exportNative(ctx:CanvasNodeContext){
    const r=nativeRunOf(ctx.getNode(ctx.node.id));if(!r||r.phase!=='completed'||!r.asset)throw Error('没有完成素材');
    check(ctx,r);const a=r.asset,signal=signalOf(ctx);
    const response=await fetch(assetUrl(a),{signal,credentials:'same-origin',redirect:'error'});
    if(!response.ok)throw Error('素材读取失败');
    const blob=await response.blob();
    let width=0,height=0;
    if(a.collection==='images'){const bitmap=await createImageBitmap(blob);width=bitmap.width;height=bitmap.height;bitmap.close()}
    else{
        const video=document.createElement('video'),url=URL.createObjectURL(blob);
        try{
            await new Promise<void>((resolve,reject)=>{
                const timer=setTimeout(()=>reject(Error('视频元数据读取超时')),10000);
                video.onloadedmetadata=()=>{clearTimeout(timer);resolve()};
                video.onerror=()=>{clearTimeout(timer);reject(Error('视频不可播放'))};
                video.preload='metadata';video.src=url;
            });
            width=video.videoWidth;height=video.videoHeight;
            if(!width||!height)throw Error('视频尺寸不可用');
        }finally{video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
    }
    check(ctx,r);const n=ctx.getNode(ctx.node.id)!;
    await ctx.commands.execute(canvasInsertAsset,{asset:{kind:a.collection==='images'?'image':'video',title:n.title,storageKey:a.key,width,height,bytes:blob.size,mimeType:a.mimeType},position:{x:n.position.x+n.width+200,y:n.position.y+n.height/2}},{scope:ctx.scope,signal});
    await ctx.plugin.canvas().flush();
}
