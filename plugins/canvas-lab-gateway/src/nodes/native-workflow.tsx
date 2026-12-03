import { useEffect,useState,useSyncExternalStore,useRef } from 'react';
import type { CanvasNodePanelProps,CanvasNodeContentProps } from '@infinite-canvas/plugin-sdk';
import { Button } from '@infinite-canvas/plugin-sdk/ui/button';
import { Input } from '@infinite-canvas/plugin-sdk/ui/input';
import { Textarea } from '@infinite-canvas/plugin-sdk/ui/textarea';
import { getCatalog,nativeConfigOf,nativeRunOf,pending,sourceList,executeNative,resumeNative,exportNative,assetUrl,readNativeImage,type NativeCatalog,type Config,type Ref } from '../api/native-workflow';
import type { Value } from '../api/client';
const empty:Config={workflowId:'',revision:'',parameters:{},refs:[]};
const roleLabels:Record<string,string>={source:'原图 / 目标图',mask:'黑白蒙版',reference:'参考图'};
const selectClass='w-full rounded-md border bg-background px-2 py-1';
export function NativePanel({ctx,onClose}:CanvasNodePanelProps){
    const snap=useSyncExternalStore(ctx.subscribe,ctx.getSnapshot);
    const n=snap.nodes.find(n=>n.id===ctx.node.id)??ctx.node;
    const run=nativeRunOf(n);
    const [config,setConfig]=useState<Config>(()=>JSON.parse(JSON.stringify(nativeConfigOf(ctx.node)??empty)));
    const [data,setData]=useState<NativeCatalog|null>(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0);
    const [sourceSize,setSourceSize]=useState<{width:number;height:number}|null>(null);
    const [selected,setSelected]=useState<Record<string,string>>({});
    const active=useRef(false);
    useEffect(()=>{const ac=new AbortController();setError('');void getCatalog(AbortSignal.any([ac.signal,ctx.plugin.signal,ctx.scope.signal])).then(setData).catch(e=>{if(!ac.signal.aborted){setData(null);setError(String(e))}});return()=>ac.abort()},[refresh,ctx.plugin.signal,ctx.scope.signal]);
    const d=data?.catalog.find(d=>d.id===config.workflowId);
    const outpaint=config.workflowId==='image-qwen21:outpaint';
    const sourceKey=outpaint?config.refs.find(r=>r.role==='source')?.storageKey:undefined;
    useEffect(()=>{
        setSourceSize(null);
        if(!sourceKey)return;
        const ac=new AbortController();
        void readNativeImage(sourceKey,AbortSignal.any([ac.signal,ctx.scope.signal,ctx.plugin.signal])).then(bitmap=>{
            if(!ac.signal.aborted)setSourceSize({width:bitmap.width,height:bitmap.height});
            bitmap.close();
        }).catch(e=>{if(!ac.signal.aborted)setMessage(String(e))});
        return()=>ac.abort();
    },[sourceKey,ctx.scope.signal,ctx.plugin.signal]);
    const locked=pending(run)||busy;
    const stale=!!d&&d.revision!==config.revision;
    const refs=sourceList(ctx);
    const loras=Array.isArray(config.parameters.loras)?config.parameters.loras:[];
    const update=(key:string,value:Value)=>setConfig(c=>({...c,parameters:{...c.parameters,[key]:value}}));
    const select=(id:string)=>{
        const desc=data?.catalog.find(d=>d.id===id);
        setConfig(desc?{workflowId:desc.id,revision:desc.revision,parameters:Object.fromEntries(desc.parameters.filter(p=>p.default!==undefined).map(p=>[p.key,p.default!])),refs:[]}:empty);
    };
    const padded=outpaint&&sourceSize?{width:sourceSize.width+Number(config.parameters.left??0)+Number(config.parameters.right??0),height:sourceSize.height+Number(config.parameters.top??0)+Number(config.parameters.bottom??0)}:null;
    const normalized:Config={...config,parameters:Object.fromEntries(Object.entries(config.parameters).filter(([k,v])=>v!==''||d?.parameters.some(p=>p.key===k&&['text','textarea'].includes(p.type??''))))};
    if(padded){normalized.parameters.outpaintWidth=normalized.parameters.outpaintWidth??padded.width;normalized.parameters.outpaintHeight=normalized.parameters.outpaintHeight??padded.height;}
    const h3NeedsRef=config.workflowId==='video-h3-frames-novdn'||config.workflowId==='video-h3-ref2va-novdn';
    const valid=(!h3NeedsRef||config.refs.length>0)&&!!d&&!stale&&data?.executionAvailable&&d.resourceState==='ready'&&d.inputs.every(role=>{const count=config.refs.filter(r=>r.role===role.role).length;return count>=role.min&&count<=role.max})&&d.parameters.every(p=>!p.required||normalized.parameters[p.key]!==undefined&&normalized.parameters[p.key]!=='');
    const action=(fn:()=>Promise<unknown>)=>{if(active.current)return;active.current=true;setBusy(true);setMessage('');void fn().catch(e=>setMessage(String(e))).finally(()=>{active.current=false;setBusy(false)})};
    const add=(role:string,id:string)=>{
        const src=refs.find(r=>r.nodeId===id);
        if(!src||!d)return;
        const next:Ref={role,nodeId:src.nodeId,kind:src.kind,storageKey:src.storageKey};
        setConfig(c=>({...c,refs:[...c.refs,next].sort((a,b)=>d.inputs.findIndex(r=>r.role===a.role)-d.inputs.findIndex(r=>r.role===b.role))}));setSelected(s=>({...s,[role]:''}));
    };
    return <div data-canvas-no-zoom className="space-y-2 p-3 text-sm" style={{maxHeight:360,overflowY:"auto",overscrollBehavior:"contain"}}>
        <p className="font-medium">ComfyUI 本地工作流</p>
        <Button size="sm" variant="outline" disabled={busy} onClick={()=>setRefresh(x=>x+1)}>刷新工作流目录</Button>
        {error&&<p role="alert">{error}（本地工作流模块需由宿主启用）</p>}
        {data&&!data.executionAvailable&&<p role="alert">当前工作区未取得本地执行权。</p>}
        <label>工作流<select aria-label="ComfyUI 工作流" className={selectClass} disabled={locked} value={config.workflowId} onChange={e=>select(e.target.value)}><option value="">请选择</option>{data?.catalog.map(d=><option key={d.id} value={d.id}>{d.label} · {d.id.split(':').at(-1)}{d.resourceState!=='ready'?'（资源未就绪）':''}</option>)}</select></label>
        {stale&&<div role="alert">工作流已更新，请确认新参数版本。<Button size="sm" disabled={locked} onClick={()=>select(config.workflowId)}>采用新版本</Button></div>}
        {d&&<>
            <p>{d.description}</p>
            {d.resourceState!=='ready'&&<p role="alert">{d.missingResources.join('；')||'资源状态未知'}</p>}
            {padded&&<div className="space-y-1"><p>原图 {sourceSize!.width} × {sourceSize!.height} · 扩展后 {padded.width} × {padded.height}</p><Button size="sm" variant="outline" disabled={locked} onClick={()=>setConfig(c=>{const parameters={...c.parameters};delete parameters.outpaintWidth;delete parameters.outpaintHeight;return {...c,parameters}})}>输出尺寸跟随扩展画布</Button></div>}
            {d.parameters.map(p=>{
                const value=normalized.parameters[p.key]??p.default??'';
                return <label key={p.key} className="block">{p.label||p.key}
                    {p.options?.length?<select aria-label={p.key} className={selectClass} disabled={locked} value={String(value)} onChange={e=>update(p.key,p.options!.find(x=>String(x)===e.target.value)??e.target.value)}><option value="">请选择</option>{p.options.map(x=><option key={String(x)} value={String(x)}>{String(x)}</option>)}</select>:p.type==='textarea'?<Textarea aria-label={p.key} disabled={locked} value={String(value)} onChange={e=>update(p.key,e.target.value)}/>:p.type==='boolean'?<input type="checkbox" disabled={locked} checked={value===true} onChange={e=>update(p.key,e.target.checked)}/>:<Input aria-label={p.key} disabled={locked} type={p.type==='number'?'number':'text'} min={p.min} max={p.max} step={p.step} value={String(value)} onChange={e=>update(p.key,p.type==='number'&&e.target.value!==''?e.target.valueAsNumber:e.target.value)}/>}
                    {p.description&&<span className="text-muted-foreground">{p.description}</span>}
                </label>
            })}
            {d.inputs.map(role=>{
                const chosen=config.refs.filter(r=>r.role===role.role);
                return <fieldset key={role.role} className="space-y-1"><legend>{role.label||roleLabels[role.role]||role.role} · {role.min}–{role.max}</legend>
                    {chosen.map((r,i)=><div key={r.nodeId} className="flex items-center gap-1"><span className="flex-1 truncate">{i+1}. {refs.find(s=>s.nodeId===r.nodeId)?.title||r.nodeId}</span>{role.max>1&&<Button size="sm" variant="ghost" disabled={locked||i===0} aria-label={'参考图上移 '+(i+1)} onClick={()=>setConfig(c=>{const refs=[...c.refs],a=refs.findIndex(x=>x===r),b=refs.findIndex(x=>x===chosen[i-1]);if(a>=0&&b>=0)[refs[a],refs[b]]=[refs[b],refs[a]];return {...c,refs}})}>↑</Button>}<Button size="sm" variant="ghost" disabled={locked} onClick={()=>setConfig(c=>({...c,refs:c.refs.filter(s=>s!==r)}))}>移除</Button></div>)}
                    {chosen.length<role.max&&<div className="flex gap-1"><select aria-label={role.role} className={selectClass} disabled={locked} value={selected[role.role]??''} onChange={e=>setSelected(s=>({...s,[role.role]:e.target.value}))}><option value="">选择画布素材</option>{refs.filter(r=>r.kind===role.kind&&!config.refs.some(x=>x.nodeId===r.nodeId)).map(r=><option key={r.nodeId} value={r.nodeId}>{r.title}</option>)}</select><Button size="sm" disabled={locked||!selected[role.role]} onClick={()=>add(role.role,selected[role.role])}>添加</Button></div>}
                </fieldset>
            })}
            {!!d.loras.length&&<fieldset><legend>LoRA</legend>{d.loras.map(name=><label key={name} className="block break-all"><input type="checkbox" disabled={locked} checked={loras.some(l=>l.name===name)} onChange={e=>setConfig(c=>({...c,parameters:{...c.parameters,loras:e.target.checked?[...loras,{name,strength:1}]:loras.filter(l=>l.name!==name)}}))}/>{name}{loras.some(l=>l.name===name)&&<Input type="number" min={-4} max={4} step={0.1} disabled={locked} value={loras.find(l=>l.name===name)?.strength??1} onChange={e=>setConfig(c=>({...c,parameters:{...c.parameters,loras:loras.map(l=>l.name===name?{...l,strength:e.target.valueAsNumber}:l)}}))}/>}</label>)}</fieldset>}
        </>}
        <p role="status">{message}</p>
        {run&&<p>任务状态：{run.phase} · {run.taskId.slice(0,8)}</p>}
        {run?.error&&<p role="alert">{run.error}</p>}
        <div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" disabled={!d||stale||locked} onClick={()=>action(async()=>{await ctx.updateMetadata({localWorkflowConfig:normalized});await ctx.plugin.canvas().flush();setMessage('已保存配置')})}>保存配置</Button><Button size="sm" disabled={!valid||locked} onClick={()=>d&&action(()=>executeNative(ctx,normalized,d,setMessage))}>执行本地工作流</Button></div>
        {pending(run)&&<Button size="sm" disabled={busy} onClick={()=>action(()=>resumeNative(ctx,setMessage))}>查询 / 恢复原任务</Button>}
        {run?.phase==='completed'&&run.asset&&<Button size="sm" disabled={busy} onClick={()=>action(()=>exportNative(ctx))}>插入原生素材节点</Button>}
        <Button size="sm" variant="ghost" onClick={onClose}>关闭</Button>
    </div>
}
export function NativeContent({ctx}:CanvasNodeContentProps){
    const r=nativeRunOf(ctx.node);
    const asset=r?.phase==='completed'&&r.target.nodeId===ctx.node.id&&r.target.projectId===ctx.getSnapshot().projectId?r.asset:undefined;
    return <div className="h-full flex flex-col p-1 overflow-hidden" style={{color:ctx.theme.node.text}}>
        <p className="truncate">{ctx.node.title} · {r?.phase??'未执行'}</p>
        {asset&&(asset.collection==='images'?<img alt="ComfyUI 图片结果" className="min-h-0 flex-1 w-full object-contain" src={assetUrl(asset)}/>:<video aria-label="ComfyUI 视频结果" className="min-h-0 flex-1 w-full object-contain" src={assetUrl(asset)} controls muted preload="metadata" onPointerDown={e=>e.stopPropagation()}/>)}
    </div>
}
