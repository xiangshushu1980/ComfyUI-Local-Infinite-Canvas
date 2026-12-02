import { useState } from 'react';
import { Workflow } from 'lucide-react';
import type { PluginCanvasSideTab, PluginContext } from '@infinite-canvas/plugin-sdk';
import { Button } from '@infinite-canvas/plugin-sdk/ui/button';
import { useCatalog } from '../components/use-catalog';

function CatalogPanel({ ctx }: { ctx: PluginContext }) {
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
export const catalogTab: PluginCanvasSideTab = { title: 'Gateway', icon: <Workflow size={16} />, Content: CatalogPanel };
