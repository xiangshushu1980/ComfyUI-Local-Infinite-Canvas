// Mapping for the frozen WAR-169 workflows only. No dispatch, storage or retries.
import type { Catalog, FreeWorkflow, Value } from './client';

export type WorkflowConfig = { modelId:string; workflowId:string; variant:string; params:Record<string,Value>; loras:{name:string;strength:number}[] };
export type FreeConfig = { id:string; revision:string; texts:{node:string;input:string;value:string}[]; size?:{width:number;height:number}; ratio?:string; count?:number; seed?:string; seedFixed?:boolean };
export type Media = {kind:'image'|'video'|'audio'; file:File};
export type RequestPlan = {route:string; body:FormData|string; headers:Record<string,string>};
type Body = Record<string,unknown>;
const fail=(message:string):never=>{throw new Error(message);};
const positiveInt=(v:unknown)=>typeof v==='number' && Number.isSafeInteger(v) && v>0;
function requireSize(width:unknown,height:unknown) {
    if (!positiveInt(width)||!positiveInt(height)) fail('尺寸必须为正整数');
    return width+'x'+height;
}
function makePlan(route:string, body:Body, media:Media[], multipart:boolean):RequestPlan {
    if (!multipart) return {route,body:JSON.stringify(body),headers:{'Content-Type':'application/json'}};
    const form=new FormData();
    for (const [k,v] of Object.entries(body)) if(v!==undefined) form.append(k,typeof v==='object'?JSON.stringify(v):String(v));
    let images=0;
    for (const m of media) {
        if (!m.file.size || !m.file.type.startsWith(m.kind+'/')) fail('素材类型或内容错误');
        const field=m.kind==='image'?'image'+(++images):m.kind;
        form.append(field,m.file,m.file.name);
    }
    return {route,body:form,headers:{}};
}
export async function planWorkflow(c:WorkflowConfig,catalog:Catalog,media:Media[]):Promise<RequestPlan> {
    const m=catalog.models.find(m=>m.id===c.modelId), w=catalog.workflows.find(w=>w.id===c.workflowId);
    if (!m||m.metadata.workflowId!==c.workflowId||!m.metadata.availability.available||!w?.availability.available) fail('工作流或模型不可用');
    const p=c.params;
    if(typeof p.prompt!=='string'||!p.prompt.trim()) fail('提示词必填');
    if(c.loras.some(l=>!catalog.loras.includes(l.name)||!Number.isFinite(l.strength))) fail('LoRA 不可用或强度无效');
    const family:Record<string,RegExp>={'image-z-image-turbo':/Z-Image|ZIT|Kook_Zimage/i,'image-qwen21':/Qwen21|qwen_image_2.1|Qwen-Image-2.1/i,'video-h3-ref2va':/H3|minimax_h3|TaoMate-H3/i,'video-h3-frames':/H3|minimax_h3|TaoMate-H3/i,'video-h3-t2v':/H3|minimax_h3|TaoMate-H3/i};
    const filter=family[c.workflowId];
    if(!filter||c.loras.some(l=>!filter.test(l.name))) fail('不支持该工作流或 LoRA 家族不匹配');
    const i=media.filter(m=>m.kind==='image').length,v=media.filter(m=>m.kind==='video').length,a=media.filter(m=>m.kind==='audio').length;
    const params:Body={loras:c.loras};
    const body:Body={model:c.modelId,prompt:p.prompt,params};
    const pick=(keys:string[])=>{for(const key of keys) if(p[key]!==undefined&&p[key]!=='') params[key]=p[key];};
    if(p.seed!==undefined&&(!positiveInt(p.seed)||Number(p.seed)>2147483647)) fail('种子超范围');
    for(const param of m!.metadata.parameters) {
        const val=p[param.key]; if(val===undefined||val==='')continue;
        if(param.options?.length&&!param.options.includes(val))fail('参数选项无效：'+param.key);
        if(param.type==='number'){
            if(typeof val!=='number'||!Number.isFinite(val)||(param.min!==undefined&&val<param.min)||(param.max!==undefined&&val>param.max))fail('参数范围无效：'+param.key);
            if(param.step && Math.abs((Number(val)-(param.min??0))/param.step-Math.round((Number(val)-(param.min??0))/param.step))>1e-7)fail('参数步长无效：'+param.key);
        }
    }
    if(c.workflowId==='image-z-image-turbo'){
        if(media.length||c.variant) fail('Z-Image 仅支持文生图');
        const quality:Record<string,string>={'6':'low','8':'medium','10':'high','12':'xhigh','16':'max'};
        const q=quality[String(p.steps??10)];
        if(!q||(p.cfg!==undefined&&p.cfg!==1))fail('Z-Image 仅支持原 Gateway 步数预设与 CFG=1');
        body.quality=q;body.size=requireSize(p.width??832,p.height??1216);
        const batch=p.batch??1;if(!positiveInt(batch)||Number(batch)>15)fail('批量必须为 1–15');body.n=batch;
        pick(['seed','sampler','scheduler','unet']);body.response_format='url';
        return makePlan('/v1/images/generations',body,media,false);
    }
    if(c.workflowId==='image-qwen21'){
        if(!w?.availability.variants?.[c.variant]?.available)fail('Qwen 模式不可用');
        if(v||a||!['t2i','edit','inpaint','outpaint'].includes(c.variant))fail('Qwen 素材类型或模式错误');
        if(c.variant==='t2i'?i!==0:c.variant==='edit'?i<1||i>4:c.variant==='inpaint'?i!==2:i!==1)fail('Qwen 参考图数量错误');
        body.mode=c.variant;body.negative=p.negative;body.response_format='url';body.n=1;
        pick(['seed','cfg','steps','resolution']);
        if(c.variant==='outpaint')pick(['left','top','right','bottom','feathering','megapixels','outpaintWidth','outpaintHeight']);
        if(p.width!==undefined||p.height!==undefined){
            if(c.variant==='t2i')body.size=requireSize(p.width,p.height);
            else if(c.variant==='edit')params.editCanvasSize=requireSize(p.width,p.height);
            else fail('该模式不接受直接尺寸');
        }
        return makePlan(c.variant==='t2i'?'/v1/images/generations':'/v1/images/edits',body,media,c.variant!=='t2i');
    }
    if(c.variant)fail('H3 不接受图像模式');
    // The original Gateway deduplicates image uploads by content. Reject rather
    // than silently change a user-selected frame/reference list.
    const hashes=new Set<string>();
    for(const item of media.filter(m=>m.kind==='image')){
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await item.file.arrayBuffer()))).map(b=>b.toString(16).padStart(2,'0')).join('');
        if(hashes.has(digest))fail('H3 参考图内容重复：Gateway 会合并相同字节');
        hashes.add(digest);
    }
    if(c.workflowId==='video-h3-ref2va'){
        if(i>6||v>1||a>2||i+v+a<1)fail('H3 多参素材数量错误');
        body.mode='reference';
    }else if(c.workflowId==='video-h3-frames'){
        if(v||a||!['first','last','both'].includes(String(p.frameMode))||i!==(p.frameMode==='both'?2:1))fail('H3 首尾帧素材数量或模式错误');
        params.frameMode=p.frameMode;body.mode='frames';
    }else{
        if(media.length)fail('H3 文生视频不接受参考素材');
        body.mode='text';
    }
    body.size=requireSize(p.width??1344,p.height??768);
    // Older isolated config stored graph frame count, not seconds.
    if(p.seconds!==undefined&&p.length!==undefined)fail('不能同时指定秒数和旧帧数');
    if(p.length!==undefined&&(!positiveInt(p.length)||Number(p.length)<5||(Number(p.length)-5)%17!==0))fail('旧 H3 帧数必须符合 17n+5');
    const seconds=p.seconds??(p.length!==undefined?Number(p.length)/24:5);
    if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<=0||seconds>15)fail('H3 时长需在 0–15 秒内');
    body.seconds=seconds;
    pick(['seed','steps','cfg','transition_step','lowres_scale','rho','w_min','w_max']);
    params.interpolation='off';
    return makePlan('/v1/videos',body,media,true);
}
export function planFree(c:FreeConfig,entry:FreeWorkflow,media:Media[]):RequestPlan {
    if(c.id!==entry.id||c.revision!==entry.updatedAt||entry.sourceChanged||entry.sourceMissing||entry.archived)fail('自由工作流来源已变化、归档或过期');
    if(!['image','video'].includes(entry.outputType??''))fail('不支持该输出类型');
    if(media.some(m=>m.kind!=='image')||media.length!==entry.imageInputs)fail('自由工作流图片数量不匹配');
    const key=(t:{node:string;input:string})=>JSON.stringify([t.node,t.input]);
    const keys=c.texts.map(key);
    if(new Set(keys).size!==keys.length||keys.length!==entry.textInputs.length||keys.some(k=>!entry.textInputs.some(t=>key(t)===k)))fail('文本绑定不匹配');
    const primary=entry.textInputs.find(t=>t.role==='prompt')??entry.textInputs[0];
    const prompt=primary?c.texts.find(t=>key(t)===key(primary))?.value:'';
    if(entry.prompt&&!prompt?.trim())fail('自由工作流提示词必填');
    const body:Body={prompt:prompt??'',texts:c.texts,response_format:'url'};
    if(c.size){if(!entry.size)fail('不支持尺寸');body.size=requireSize(c.size.width,c.size.height);}
    if(c.ratio){if(!entry.aspectRatios.includes(c.ratio))fail('不支持宽高比');body.ratio=c.ratio;}
    if(c.count!==undefined){if(entry.count===null||!positiveInt(c.count)||c.count>15)fail('批量无效');body.n=c.count;}
    if(c.seedFixed){if(!entry.hasSeed||!positiveInt(Number(c.seed)))fail('固定种子无效');body.seed=c.seed;body.seedFixed=true;}
    return makePlan('/v1/free-workflows/'+encodeURIComponent(c.id)+(entry.outputType==='image'?'/images':'/videos'),body,media,true);
}
