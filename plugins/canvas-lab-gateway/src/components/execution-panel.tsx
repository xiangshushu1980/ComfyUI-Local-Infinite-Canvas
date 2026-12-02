import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CanvasNodeContext, CanvasNodeContentProps } from '@infinite-canvas/plugin-sdk';
import { Button } from '@infinite-canvas/plugin-sdk/ui/button';
import { executeMock, resumeMock, cancelMock, ownsRun, isRunLocked, runOf, sourceOf, selectedOutput, exportSelected, copyConfiguration, type SourceRef } from '../api/execution';
import type { WorkflowConfig,FreeConfig } from '../api/request-plan';

export function ResultContent({ctx}:CanvasNodeContentProps) {
    const run=runOf(ctx.node),output=selectedOutput(ctx.node,ctx.getSnapshot().projectId);
    const attachment=ctx.node.metadata?.attachments?.find(a=>a.slot===output?.slot);
    const [preview,setPreview]=useState('');
    useEffect(()=>{
        setPreview('');if(!attachment||!output)return;
        const ac=new AbortController();let url='';
        void ctx.media.read(attachment.storageKey,undefined,ac.signal).then(blob=>{
            if(ac.signal.aborted)return;
            url=URL.createObjectURL(blob);setPreview(url);
        }).catch(()=>{});
        return()=>{ac.abort();if(url)URL.revokeObjectURL(url);};
    },[ctx.media,attachment?.storageKey,output?.slot]);
    return <div className="h-full flex flex-col p-1 overflow-hidden" style={{color:ctx.theme.node.text}}>
        <p className="truncate">{ctx.node.title} · {run?.phase??'未执行'}</p>
        {preview&&(output?.kind==='video'?<video aria-label="Gateway 视频结果" className="min-h-0 flex-1 w-full object-contain" src={preview} muted preload="metadata"/>:<img alt="Gateway 图片结果" className="min-h-0 flex-1 w-full object-contain" src={preview}/>)}
    </div>;
}
export function ExecutionPanel({ctx,config,disabled}:{ctx:CanvasNodeContext;config:WorkflowConfig|FreeConfig;disabled:boolean}) {
    const snap=useSyncExternalStore(ctx.subscribe,ctx.getSnapshot);
    const node=snap.nodes.find(n=>n.id===ctx.node.id);
    const run=runOf(node??null);
    const [refs,setRefs]=useState<SourceRef[]>(()=>JSON.parse(JSON.stringify(ctx.node.metadata?.gatewayRefs??[])));
    const [selection,setSelection]=useState('');
    const [message,setMessage]=useState('');
    const [busy,setBusy]=useState(false);
    const [cancelling,setCancelling]=useState(false);
    const [localBusy,setLocalBusy]=useState(false);
    const selected=node?selectedOutput(node,snap.projectId):undefined;
    const localAction=(fn:()=>Promise<unknown>,success:string)=>{setLocalBusy(true);void fn().then(()=>setMessage(success)).catch(e=>setMessage(String(e))).finally(()=>setLocalBusy(false));};
    const [frame,setFrame]=useState<Blob|null>(null);
    const [frameUrl,setFrameUrl]=useState('');
    useEffect(()=>{
        if(!frame){setFrameUrl('');return;}
        const url=URL.createObjectURL(frame);setFrameUrl(url);
        return()=>URL.revokeObjectURL(url);
    },[frame]);
    const foreign=!!(run&&!ownsRun(ctx,run));
    const inFlight=useRef(false);
    const available=snap.nodes.map(sourceOf).filter((r):r is SourceRef=>!!r&&!refs.some(x=>x.nodeId===r.nodeId));
    return <section className="space-y-2 border-t pt-2" data-canvas-no-zoom>
        <p className="font-medium">隔离模拟执行（非生产）</p>
        <p>按添加顺序绑定当前画布的本地素材。Qwen 编辑第一项为目标图；局部重绘依次为原图、蒙版；H3 首尾帧依次为首帧、尾帧。</p>
        <select aria-label="Gateway 参考素材" className="w-full border bg-background" disabled={busy||!!isRunLocked(run)} value={selection} onChange={e=>setSelection(e.target.value)}>
            <option value="">选择画布素材</option>{available.map(r=><option key={r.nodeId} value={r.nodeId}>{r.title} · {r.kind}</option>)}
        </select>
        <Button size="sm" variant="outline" disabled={!selection||busy||!!isRunLocked(run)} onClick={()=>{const r=available.find(r=>r.nodeId===selection);if(r)setRefs(rs=>[...rs,r]);setSelection('');}}>添加参考素材</Button>
        {refs.map((r,i)=><div key={r.nodeId} className="flex items-center gap-1"><span className="flex-1 truncate">{i+1}. {r.title} · {r.kind}</span><Button size="sm" variant="ghost" disabled={busy||!!isRunLocked(run)} onClick={()=>setRefs(rs=>rs.filter(x=>x.nodeId!==r.nodeId))}>移除 {i+1}</Button></div>)}
        {foreign&&<p role="alert">此节点的执行回执属于其他节点或项目，不能查询、取消或复用。</p>}
        {run&&<p>任务状态：{run.phase}{run.taskId?' · '+run.taskId:''}{run.progress!==undefined?' · '+Math.round(run.progress*100)+'%':''}</p>}
        {run?.phase==='completed'&&!foreign&&<p>已保存 {run.outputs?.length} 个结果</p>}
        {selected&&<>
            <label>当前结果<select aria-label="Gateway 当前结果" className="w-full border bg-background" value={selected.slot} disabled={busy||localBusy} onChange={e=>{const slot=e.target.value;localAction(async()=>{await ctx.updateMetadata({gatewaySelectedSlot:slot});await ctx.plugin.canvas().flush();},'已选择结果');}}>
                {run?.outputs?.map((o,i)=><option key={o.slot} value={o.slot}>结果 {i+1} · {o.kind}</option>)}
            </select></label>
            <Button variant="outline" disabled={busy||localBusy} onClick={()=>localAction(()=>exportSelected(ctx,selected.slot),'已生成原生素材节点')}>将当前结果转为素材节点</Button>
        </>}
        <Button variant="outline" disabled={localBusy||disabled||busy} onClick={()=>localAction(()=>copyConfiguration(ctx,config,refs),'已新建配置副本')}>新建配置副本</Button>
        {run?.error&&<p role="alert">{run.error}</p>}
        <p role="status">{message}</p>
        {frameUrl&&!foreign&&run?.phase==='queued'&&<img alt="Gateway 实时预览" className="w-full max-h-40 object-contain" src={frameUrl}/>}
        <Button disabled={disabled||busy||localBusy||!!isRunLocked(run)||!!(run&&!ownsRun(ctx,run))} onClick={()=>{
            if(inFlight.current)return;inFlight.current=true;setBusy(true);setMessage('');
            void executeMock(ctx,config,refs,setMessage,setFrame).catch(e=>setMessage(String(e))).finally(()=>{inFlight.current=false;setBusy(false);});
        }}>{run?.phase==='failed'||run?.phase==='cancelled'?'显式重试':'执行隔离模拟'}</Button>
        {run?.phase==='queued'&&run.taskId&&ownsRun(ctx,run)&&<>
            <Button disabled={busy} onClick={()=>{if(inFlight.current)return;inFlight.current=true;setBusy(true);void resumeMock(ctx,setMessage,setFrame).catch(e=>setMessage(String(e))).finally(()=>{inFlight.current=false;setBusy(false);});}}>查询并恢复原任务</Button>
            <Button variant="outline" disabled={cancelling} onClick={()=>{setCancelling(true);void cancelMock(ctx,setMessage).then(()=>{if(!inFlight.current){inFlight.current=true;setBusy(true);return resumeMock(ctx,setMessage,setFrame).finally(()=>{inFlight.current=false;setBusy(false);});}}).catch(e=>setMessage(String(e))).finally(()=>setCancelling(false));}}>取消本任务</Button>
        </>}
        {isRunLocked(run)&&<p>未解决任务禁止重复提交。无回执的未知提交不可自动恢复。</p>}
    </section>;
}
