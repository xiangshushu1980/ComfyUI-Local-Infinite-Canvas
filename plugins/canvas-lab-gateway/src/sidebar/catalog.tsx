import { useEffect,useState } from 'react';
import { Workflow } from 'lucide-react';
import type { PluginCanvasSideTab, PluginContext } from '@infinite-canvas/plugin-sdk';
import { Button } from '@infinite-canvas/plugin-sdk/ui/button';
import { getCatalog,manageCatalog,type NativeCatalog } from '../api/native-workflow';
import { useCatalog } from '../components/use-catalog';

function LegacyCatalogPanel({ ctx }: { ctx: PluginContext }) {
    const { catalog, client, error, loading, refresh } = useCatalog(ctx);
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const mutate = async (action: () => Promise<string>) => {
        setBusy(true); setMessage('');
        try { setMessage(await action()); refresh(); }
        catch (e) { setMessage(String(e)); }
        finally { setBusy(false); }
    };
    return <div className="h-full overflow-y-auto space-y-3 p-3 text-sm">
        <Button variant="outline" disabled={loading || busy} onClick={refresh}>刷新 Gateway</Button>
        {loading && <p>正在读取工作流…</p>}{error && <p role="alert">{error}</p>}
        <p role="status">{message}</p>
        {catalog && client && <>
            <h3 className="font-medium">可见模型（{catalog.models.length}）</h3>
            {catalog.models.map(m => <div key={m.id}>{m.metadata.label} · {m.id}</div>)}
            <h3 className="font-medium">工作流状态（{catalog.workflows.length}）</h3>
            {catalog.workflows.map(w => <details key={w.id}>
                <summary>{w.label} · {w.availability.available ? '可用' : '不可用'}</summary>
                {w.availability.problems.map((p, i) => <p key={i}>{p.message}</p>)}
                {Object.entries(w.availability.variants ?? {}).map(([name, v]) => <div key={name}><p>{name} · {v.available ? '可用' : '不可用'}</p>{v.problems.map((p,i)=><p key={i}>{p.message}</p>)}</div>)}
            </details>)}
            <h3 className="font-medium">自由工作流来源</h3>
            {catalog.sources.map(s => <div key={s.relative} className="flex items-center justify-between gap-2">
                <span className="break-all">{s.relative} · {s.format}</span>
                <Button size="sm" variant="outline" disabled={busy || s.format === 'invalid'} onClick={() => void mutate(async () => {
                    const { workflow } = await client.importSource(s.relative);
                    return '已导入 ' + workflow.name;
                })}>导入</Button>
            </div>)}
            <h3 className="font-medium">已导入自由工作流</h3>
            {catalog.free.map(w => <details key={w.id}>
                <summary>{w.name}</summary>
                <p>{w.sourceRel}</p>
                <p>输出：{w.outputType || "未知"} · 图片输入：{w.imageInputs} · {w.sourceMissing ? "源缺失" : w.sourceChanged ? "源已变化" : "源一致"}</p>
                {w.textInputs.map(t => <p key={t.node + ":" + t.input}>{t.label} · {t.node}:{t.input}</p>)}
                {w.warnings.map((warning, i) => <p key={i}>{warning}</p>)}
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void mutate(async () => {
                    const result = await client.sync(w.id);
                    return result.changed ? '已同步 ' + w.name : '源未变化';
                })}>同步来源</Button>
            </details>)}
        </>}
    </div>;
}
function CatalogPanel({ctx}:{ctx:PluginContext}){
    const [data,setData]=useState<NativeCatalog|null>(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0),[legacy,setLegacy]=useState(false);
    useEffect(()=>{
        const ac=new AbortController();
        setError('');
        void getCatalog(AbortSignal.any([ac.signal,ctx.signal])).then(setData).catch(e=>{if(!ac.signal.aborted){setData(null);setError(String(e))}});
        return()=>ac.abort();
    },[ctx.signal,refresh]);
    const mutate=(action:Parameters<typeof manageCatalog>[1])=>{
        setBusy(true);setMessage('');
        void manageCatalog(ctx.signal,action).then(r=>{setMessage(r.changed?'工作流已保存':'工作流未变化');setRefresh(x=>x+1)}).catch(e=>setMessage(String(e))).finally(()=>setBusy(false));
    };
    if(legacy)return <><Button variant="ghost" onClick={()=>setLegacy(false)}>返回本地工作流</Button><LegacyCatalogPanel ctx={ctx}/></>;
    const m=data?.management;
    return <div className="h-full overflow-y-auto space-y-3 p-3 text-sm">
        <Button variant="outline" disabled={busy} onClick={()=>setRefresh(x=>x+1)}>刷新 ComfyUI 目录</Button>
        {error&&<p role="alert">{error}</p>}
        <p role="status">{message}</p>
        {data&&<>
            <h3 className="font-medium">本地工作流</h3>
            {data.catalog.map(d=><details key={d.id}><summary>{d.label} · {d.resourceState==='ready'?'可用':'未就绪'}</summary><p>{d.description}</p>{d.nativeGeneration&&<p>原生{d.nativeGeneration.kind==='image'?'图片':'视频'}入口：{d.nativeGeneration.enabled?'启用':'停用'} · {d.revision.slice(0,12)}</p>}{d.missingResources.map(x=><p key={x}>{x}</p>)}</details>)}
            {m?.enabled&&<>
                <h3 className="font-medium">ComfyUI 工作流来源</h3>
                {m.sources.map(s=><div key={s.relative} className="flex items-center gap-2"><span className="flex-1 break-all">{s.relative} · {s.format}</span><Button size="sm" disabled={busy||!data.executionAvailable||s.format==='invalid'||m.imported.some(i=>i.sourceRel===s.relative)} onClick={()=>mutate({op:'import',source:s.relative})}>导入</Button></div>)}
                <h3 className="font-medium">已导入工作流</h3>
                {m.imported.map(w=><details key={w.id}><summary>{w.name} · {w.sourceMissing?'源缺失':w.sourceChanged?'源已变化':'源一致'}</summary><p>{w.sourceRel}</p>{!data.catalog.some(d=>d.id==='free:'+w.id)&&<p>当前输出或素材类型尚不支持执行</p>}{w.warnings.map((s,i)=><p key={i}>{s}</p>)}<Button size="sm" disabled={busy||!data.executionAvailable||w.sourceMissing} onClick={()=>mutate({op:'sync',id:w.id})}>同步来源</Button></details>)}
            </>}
        </>}
        <Button variant="ghost" onClick={()=>setLegacy(true)}>旧 Gateway 目录（历史节点）</Button>
    </div>;
}
export const catalogTab: PluginCanvasSideTab = { title: 'ComfyUI', icon: <Workflow size={16} />, Content: CatalogPanel };
