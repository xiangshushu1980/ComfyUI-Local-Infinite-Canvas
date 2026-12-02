import { useEffect, useState } from 'react';
import { Workflow } from 'lucide-react';
import type { CanvasNodeDefinition, CanvasNodePanelProps } from '@infinite-canvas/plugin-sdk';
import { Button } from '@infinite-canvas/plugin-sdk/ui/button';
import { Input } from '@infinite-canvas/plugin-sdk/ui/input';
import { Textarea } from '@infinite-canvas/plugin-sdk/ui/textarea';
import { familyLoras, type Schema, type Value, type Parameter } from '../api/client';
import { useCatalog } from '../components/use-catalog';
import { isRunLocked, runOf } from '../api/execution';
import { NativePanel, NativeContent } from './native-workflow';
import { ExecutionPanel, ResultContent } from '../components/execution-panel';

import type { WorkflowConfig as Config } from '../api/request-plan';
const empty: Config = { modelId: '', workflowId: '', variant: '', params: {}, loras: [] };
const selectClass = 'w-full rounded-md border bg-background px-2 py-1';
function Panel({ ctx, onClose }: CanvasNodePanelProps) {
    const { catalog, client, loading, error, refresh } = useCatalog(ctx.plugin);
    const [config, setConfig] = useState<Config>(() => (ctx.node.metadata?.gatewayConfig as Config | undefined) ?? empty);
    const [loaded, setLoaded] = useState<{ modelId: string; schema: Schema } | null>(null);
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);
    const model = catalog?.models.find(m => m.id === config.modelId);
    const workflow = catalog?.workflows.find(w => w.id === model?.metadata.workflowId);
    useEffect(() => {
        let active = true;
        setLoaded(null);
        if (client && model) void client.schema(model.metadata.workflowId).then(({schema}) => {
            if (active) setLoaded({ modelId: model.id, schema });
        }).catch(e => { if (active) setMessage(String(e)); });
        return () => { active = false; };
    }, [client, model]);
    const schema = loaded?.modelId === config.modelId ? loaded.schema : null;
    const change = (key: string, value: Value) => setConfig(c => ({ ...c, params: { ...c.params, [key]: value } }));
    const rawParams: Parameter[] = schema ? [
        ...model!.metadata.parameters,
        ...schema.fields.filter(f => !['image','video','audio','params.frameMode'].includes(f.from ?? '') && !model!.metadata.parameters.some(p => p.key === f.key)).map(f => ({
            key: f.key, label: f.key === 'length' && f.from === 'seconds' ? '工作流帧长度（执行映射待验）' : f.key,
            default: f.default, type: f.key === 'prompt' || f.key === 'negative' ? 'textarea' : typeof f.default === 'number' || f.random ? 'number' : 'text',
        })),
        ...(schema.id === 'video-h3-frames' ? [{ key: 'frameMode', label: '首尾帧模式', type: 'select', options: ['first', 'last', 'both'] }] : []),
    ] : [];
    const params:Parameter[] = rawParams.filter(p=>!(schema?.id.startsWith('video-h3-')&&['length','task_type'].includes(p.key))&&!(schema?.id==='image-qwen21'&&['width','height'].includes(p.key))).map(p=>{
        if(schema?.id==='image-z-image-turbo'&&p.key==='steps')return {...p,label:'步数（原 Gateway 预设）',options:[6,8,10,12,16],default:10};
        if(schema?.id==='image-z-image-turbo'&&p.key==='cfg')return {...p,options:[1],default:1};
        return p;
    });
    if(schema?.id==='image-qwen21'&&['t2i','edit'].includes(config.variant)){
        for(const key of ['width','height'])params.push({key,label:key==='width'?'输出宽度（可选）':'输出高度（可选）',type:'number',min:1,step:1});
    }
    if(schema?.id.startsWith('video-h3-'))params.push({key:'seconds',label:'时长（秒）',type:'number',default:5,min:0.1,max:15});
    if(schema?.id==='image-qwen21'&&config.variant==='outpaint')for(const key of ['left','top','right','bottom','feathering','megapixels','outpaintWidth','outpaintHeight'])if(!params.some(p=>p.key===key))params.push({key,type:'number',default:({feathering:40,megapixels:1.5,outpaintWidth:1024,outpaintHeight:1024} as Record<string,number>)[key]??0,min:0});
    const normalized={...config,params:Object.fromEntries(params.map(p=>[p.key,config.params[p.key]??(p.key==='seconds'&&typeof config.params.length==='number'?config.params.length/24:p.default)]).filter(([,v])=>v!==undefined&&v!==''))} as Config;
    const invalid = params.filter(p => {
        const value = normalized.params[p.key];
        if (value === undefined || value === '') return ['frameMode','prompt'].includes(p.key) || Boolean(schema?.fields.find(f => f.key === p.key)?.required);
        if (p.options?.length && !p.options.includes(value)) return true;
        if (p.type !== 'number') return false;
        if (typeof value !== 'number' || !Number.isFinite(value) || (p.min !== undefined && value < p.min) || (p.max !== undefined && value > p.max)) return true;
        return Boolean(p.step && Math.abs((value - (p.min ?? 0)) / p.step - Math.round((value - (p.min ?? 0)) / p.step)) > 1e-7);
    });
    const incompleteSize=schema?.id==='image-qwen21'&&['t2i','edit'].includes(config.variant)&&((normalized.params.width===undefined)!==(normalized.params.height===undefined));
    const variants = schema?.variantModes ?? [];
    const variantValid = !variants.length || Boolean(config.variant && workflow?.availability.variants?.[config.variant]?.available);
    const loras = schema && catalog ? familyLoras(schema, catalog.loras) : [];
    const available = Boolean(schema && workflow?.availability.available && model?.metadata.availability.available && variantValid);
    return <div data-canvas-no-zoom className="space-y-2 p-3 max-h-96 overflow-auto text-sm">
        <Button size="sm" variant="outline" onClick={refresh} disabled={loading || saving}>刷新参数</Button>
        {loading && <p>正在读取工作流…</p>}{error && <p role="alert">{error}</p>}
        <label>可见模型<select aria-label="可见模型" className={selectClass} value={config.modelId} onChange={e => {
            const selected = catalog?.models.find(m => m.id === e.target.value);
            setConfig({ ...empty, modelId: selected?.id ?? '', workflowId: selected?.metadata.workflowId ?? '' }); setMessage('');
        }}><option value="">请选择</option>
            {config.modelId && !model && <option value={config.modelId}>{config.modelId}（不可用）</option>}
            {catalog?.models.map(m => <option key={m.id} value={m.id}>{m.metadata.label}</option>)}
        </select></label>
        {config.modelId && !model && catalog && <p role="alert">已选模型不可用：{catalog.workflows.find(w => w.id === config.workflowId)?.availability.problems.map(p => p.message).join('；') || '未出现在可见模型目录'}</p>}
        {schema && <>
            <p>{schema.label} · {workflow?.availability.available ? '可用' : '不可用'}</p>
            {variants.length > 0 && <label>模式<select aria-label="模式" className={selectClass} value={config.variant} onChange={e => setConfig(c => ({...c, variant:e.target.value}))}>
                <option value="">请选择</option>
                {variants.map(v => <option key={v} value={v} disabled={!workflow?.availability.variants?.[v]?.available}>{schema.variantLabels[v] || v}{workflow?.availability.variants?.[v]?.available ? '' : '（不可用）'}</option>)}
            </select></label>}
            {!variantValid && config.variant && <p role="alert">{workflow?.availability.variants?.[config.variant]?.problems.map(p => p.message).join('；') || '模式不可用'}</p>}
            {schema.id === 'video-h3-frames' && <p>首帧/尾帧需要 1 张图；首尾帧按添加顺序绑定 2 张图。</p>}
            {params.map(p => {
                const v = normalized.params[p.key] ?? '';
                return <label key={p.key} className="block">{p.label || p.key}
                    {p.options?.length ? <select aria-label={p.key} className={selectClass} value={String(v)} onChange={e => change(p.key, p.options!.find(o => String(o) === e.target.value) ?? e.target.value)}>
                        <option value="">未设置</option>{p.options.map(o => <option key={String(o)} value={String(o)}>{String(o)}</option>)}
                    </select> : p.type === 'textarea' ? <Textarea aria-label={p.key} value={String(v)} onChange={e => change(p.key,e.target.value)} /> :
                    <Input aria-label={p.key} type={p.type === 'number' ? 'number' : 'text'} min={p.min} max={p.max} step={p.step} value={String(v)} onChange={e => change(p.key,p.type === 'number' && e.target.value !== '' ? e.target.valueAsNumber : e.target.value)} />}
                    {p.description && <span className="text-muted-foreground">{p.description}</span>}
                </label>;
            })}
            {schema.lora && <fieldset><legend>工作流 LoRA</legend>{loras.map(name => <label key={name} className="block break-all">
                <input type="checkbox" checked={config.loras.some(l => l.name === name)} onChange={e => setConfig(c => ({ ...c, loras: e.target.checked ? [...c.loras, {name, strength: 1}] : c.loras.filter(l => l.name !== name) }))} /> {name}
                {config.loras.some(l => l.name === name) && <Input aria-label={'强度 ' + name} type="number" step="any" value={String(config.loras.find(l => l.name === name)?.strength ?? '')} onChange={e => setConfig(c => ({...c, loras:c.loras.map(l => l.name === name ? {...l, strength:e.target.valueAsNumber} : l)}))} />}
            </label>)}</fieldset>}
        </>}
        <p role="status">{message}</p>{incompleteSize&&<p role="alert">尺寸宽高必须同时填写或同时留空。</p>}{invalid.length > 0 && <p role="alert">请检查参数：{invalid.map(p => p.label || p.key).join("、")}</p>}
        <Button disabled={!!isRunLocked(runOf(ctx.node)) || !available || saving || incompleteSize || invalid.length > 0 || config.loras.some(l => !loras.includes(l.name) || !Number.isFinite(l.strength))} onClick={() => {
            setSaving(true); setMessage('');
            void ctx.updateMetadata({ gatewayConfig: normalized }).then(async () => { await ctx.plugin.canvas().flush(); setMessage('已保存配置'); }).catch(e => setMessage(String(e))).finally(() => setSaving(false));
        }}>保存工作流配置</Button>
        <Button variant="ghost" onClick={onClose}>关闭</Button>
        <ExecutionPanel ctx={ctx} config={normalized} disabled={!available||saving||incompleteSize||invalid.length>0||config.loras.some(l=>!loras.includes(l.name)||!Number.isFinite(l.strength))}/>
    </div>;
}
// Preserve existing legacy nodes and their isolated mock receipts. Newly
// created nodes use the native host path; no automatic gateway fallback.
function legacy(node:CanvasNodePanelProps['ctx']['node']) {
    return !!node.metadata?.gatewayRun || !!(node.metadata?.gatewayConfig as Config|undefined)?.modelId;
}
export const workflowNode: CanvasNodeDefinition = {
    type: 'canvas-lab-gateway:workflow', title: 'ComfyUI 工作流', icon: <Workflow size={16} />,
    description: '配置本地 ComfyUI 工作流', defaultSize: { width: 260, height: 120 },
    defaultMetadata: { localWorkflowConfig: {workflowId:'',revision:'',parameters:{},refs:[]} },
    Content: props=>legacy(props.ctx.node)?<ResultContent {...props}/>:<NativeContent {...props}/>,
    Panel: props=>legacy(props.ctx.node)?<Panel {...props}/>:<NativePanel {...props}/>, onDoubleClick: ctx => { ctx.openPanel(); return true; },
};
