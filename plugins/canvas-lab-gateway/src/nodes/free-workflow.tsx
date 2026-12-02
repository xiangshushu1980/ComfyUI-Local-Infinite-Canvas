import { useState } from 'react';
import { Workflow } from 'lucide-react';
import type { CanvasNodeDefinition, CanvasNodePanelProps } from '@infinite-canvas/plugin-sdk';
import { Button } from '@infinite-canvas/plugin-sdk/ui/button';
import { Input } from '@infinite-canvas/plugin-sdk/ui/input';
import { Textarea } from '@infinite-canvas/plugin-sdk/ui/textarea';
import { useCatalog } from '../components/use-catalog';
import { isRunLocked, runOf } from '../api/execution';
import { ExecutionPanel, ResultContent } from '../components/execution-panel';

import type { FreeConfig } from '../api/request-plan';
const empty: FreeConfig = {id:'',revision:'',texts:[]};
function Panel({ctx,onClose}: CanvasNodePanelProps) {
    const {catalog, loading, error, refresh} = useCatalog(ctx.plugin);
    const [config,setConfig] = useState<FreeConfig>(() => (ctx.node.metadata?.gatewayFreeConfig as FreeConfig | undefined) ?? empty);
    const [message,setMessage] = useState('');
    const [busy,setBusy] = useState(false);
    const entry = catalog?.free.find(w => w.id === config.id);
    const invalid = Boolean(config.size && (![config.size.width,config.size.height].every(n=>Number.isInteger(n)&&n>0))) ||
        Boolean(config.count!==undefined && (!Number.isInteger(config.count)||config.count<1||config.count>15)) ||
        Boolean(config.seedFixed && (!config.seed || !Number.isSafeInteger(Number(config.seed)) || Number(config.seed)<=0)) ||
        Boolean(config.ratio && !entry?.aspectRatios.includes(config.ratio));
    const stale = !!entry && (entry.archived || entry.sourceChanged || entry.sourceMissing || entry.updatedAt !== config.revision);
    function bind(id: string) {
        const w = catalog?.free.find(w => w.id === id);
        setConfig(w ? {id,revision:w.updatedAt,texts:w.textInputs.map(t => ({node:t.node,input:t.input,value:t.default})), ...(w.size ? {size:w.size}:{}), ...(w.aspectRatio ? {ratio:w.aspectRatio}:{}), ...(w.count != null ? {count:w.count}:{}), ...(w.hasSeed ? {seed:w.seed ?? '',seedFixed:false}:{})} : empty);
        setMessage('');
    }
    return <div data-canvas-no-zoom className="space-y-2 p-3 max-h-96 overflow-auto text-sm">
        <Button variant="outline" disabled={loading || busy} onClick={refresh}>刷新自由工作流</Button>
        {error && <p role="alert">{error}</p>}
        <label>自由工作流<select aria-label="自由工作流" className="w-full rounded-md border bg-background" value={config.id} onChange={e=>bind(e.target.value)}>
            <option value="">请选择</option>
            {config.id && !entry && <option value={config.id}>{config.id}（不可用）</option>}
            {catalog?.free.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}
        </select></label>
        {entry && <>
            {entry.archived && <p role="alert">工作流已归档，禁止执行。</p>}
            <p>{entry.sourceRel} · 输出：{entry.outputType || '未知'} · 图片输入：{entry.imageInputs}</p>
            {entry.warnings.map((w,i)=><p key={i}>{w}</p>)}
            {stale && <p role="alert">来源已变化或缺失，请在侧栏同步后重新绑定。</p>}
            {entry.updatedAt !== config.revision && !entry.sourceChanged && !entry.sourceMissing && <Button variant="outline" onClick={()=>bind(entry.id)}>重新绑定</Button>}
            {entry.size && config.size && <div className="grid grid-cols-2 gap-2">
                {(['width','height'] as const).map(k=><label key={k}>{k === 'width'?'宽度':'高度'}<Input aria-label={'自由 '+k} type="number" min={1} step={1} value={Number.isFinite(config.size![k])?config.size![k]:''} onChange={e=>setConfig(c=>({...c,size:{...c.size!,[k]:e.target.valueAsNumber}}))}/></label>)}
            </div>}
            {!!entry.aspectRatios.length && <label>宽高比<select aria-label="自由宽高比" className="w-full border bg-background" value={config.ratio??''} onChange={e=>setConfig(c=>({...c,ratio:e.target.value}))}><option value="">原工作流</option>{entry.aspectRatios.map(r=><option key={r} value={r}>{r}</option>)}</select></label>}
            {entry.count!==null && <label>批量<Input aria-label="自由批量" type="number" min={1} max={15} step={1} value={Number.isFinite(config.count)?config.count:''} onChange={e=>setConfig(c=>({...c,count:e.target.valueAsNumber}))}/></label>}
            {entry.hasSeed && <div><label><input type="checkbox" checked={config.seedFixed??false} onChange={e=>setConfig(c=>({...c,seedFixed:e.target.checked}))}/> 固定种子</label>{config.seedFixed&&<Input aria-label="自由种子" type="number" min={1} step={1} value={config.seed??''} onChange={e=>setConfig(c=>({...c,seed:e.target.value}))}/>}</div>}
            {invalid && <p role="alert">请检查自由工作流参数</p>}
            {config.texts.map(t=><label key={t.node+':'+t.input} className="block">{entry.textInputs.find(x=>x.node===t.node && x.input===t.input)?.label || t.input}
                <Textarea aria-label={'文本 '+t.node+':'+t.input} value={t.value} onChange={e=>setConfig(c=>({...c,texts:c.texts.map(x=>x.node===t.node && x.input===t.input ? {...x,value:e.target.value}:x)}))}/>
            </label>)}
        </>}
        <p role="status">{message}</p>
        <Button disabled={!!isRunLocked(runOf(ctx.node)) || busy || !['image','video'].includes(entry?.outputType??'') || invalid || stale || config.texts.some(t=>!entry?.textInputs.some(x=>x.node===t.node && x.input===t.input))} onClick={()=>{
            setBusy(true);setMessage('');
            void ctx.updateMetadata({gatewayFreeConfig:config}).then(async()=>{await ctx.plugin.canvas().flush();setMessage('已保存自由工作流配置');}).catch(e=>setMessage(String(e))).finally(()=>setBusy(false));
        }}>保存自由工作流配置</Button>
        <Button variant="ghost" onClick={onClose}>关闭</Button>
        <ExecutionPanel ctx={ctx} config={config} disabled={busy||!['image','video'].includes(entry?.outputType??'')||invalid||stale}/>
    </div>;
}
export const freeWorkflowNode: CanvasNodeDefinition = {
    type:'canvas-lab-gateway:free-workflow',title:'Gateway 自由工作流',icon:<Workflow size={16}/>,
    defaultSize:{width:260,height:120},defaultMetadata:{gatewayFreeConfig:empty},
    Content:ResultContent,
    Panel,onDoubleClick:ctx=>{ctx.openPanel();return true;},
};
