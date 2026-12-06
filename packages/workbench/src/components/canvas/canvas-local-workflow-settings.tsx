import { useId } from "react";
import { telaFrameChoices, telaRecommendedFrames, telaProfileSelection, telaPerformance, telaWindowFrames, telaSizeTier, telaSelectedSize } from "@infinite-canvas/shared/tela-performance";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, SlidersHorizontal } from "lucide-react";
import {
    nativeWorkflowOptions, reconcileNativeValues, validWorkflowValue,
    type NativeWorkflowCatalog, type NativeWorkflowSelection, type WorkflowField, type WorkflowValue,
} from "@infinite-canvas/shared/local-workflow";
import { Popover, PopoverContent, PopoverTrigger } from "@infinite-canvas/plugin-sdk/ui/popover";
import { Button } from "@infinite-canvas/plugin-sdk/ui/button";
import { comfyH3Presets, comfyH3SizeLabel, comfyH3FrameLabel } from "@workbench/lib/canvas/comfy-h3-presets";
import { nativeRoleLabel } from "@workbench/lib/canvas/native-workflow-request";
import { normalizeGenerationOptions } from "@workbench/lib/generation-options";
import { useConfigStore } from "@workbench/stores/use-config-store";
import { h3VideoOptions, h3SizeValidator, preferredH3Frames, type H3SizePreference } from "@workbench/lib/canvas/h3-video-options";
import { models } from "@workbench/services/api/models/runtime";

export function useNativeWorkflowCatalog(kind: "image" | "video" | undefined, selection: NativeWorkflowSelection | undefined) {
    const query = useQuery({
        queryKey: ["native-workflow-catalog"],
        enabled: !!kind && !!models.localWorkflows,
        queryFn: ({ signal }) => models.localWorkflows!.catalog(signal),
        retry: false,
    });
    const options = kind ? nativeWorkflowOptions(query.data, kind) : [];
    const descriptor = options.find(item => item.id === selection?.workflowId);
    return { query, options, descriptor, status: workflowStatus(query.data, descriptor, query.isError, query.isFetching) };
}

function workflowStatus(
    catalog: NativeWorkflowCatalog | undefined,
    descriptor: ReturnType<typeof nativeWorkflowOptions>[number] | undefined,
    failed: boolean, loading: boolean,
) {
    if (!models.localWorkflows) return "本地工作流需要在本地工作台执行。";
    if (failed) return "无法读取本地工作流目录。";
    if (!catalog && loading) return "正在读取本地工作流目录…";
    if (!descriptor) return "所选工作流已停用或不可用。";
    if (!catalog?.executionAvailable) return "本地工作流执行当前不可用。";
    if (descriptor.startable && descriptor.resourceState === "unknown") return "ComfyUI 按需启动，生成前核验资源。";
    if (descriptor.resourceState !== "ready") return descriptor.missingResources.join("；") || "工作流资源未就绪。";
}

export function CanvasLocalWorkflowSettings({ selection, catalog, onChange }: {
    selection: NativeWorkflowSelection;
    catalog: ReturnType<typeof useNativeWorkflowCatalog>;
    onChange: (selection: NativeWorkflowSelection) => void;
}) {
    const { descriptor, status, query } = catalog;
    const generationOptions=useConfigStore(state=>state.config.generationOptions);
    const preferences=normalizeGenerationOptions(generationOptions);
    const fields = descriptor?.parameters.filter(field => field.key !== "prompt") ?? [];
    const compatible = reconcileNativeValues(fields, selection.values);
    const incompatible = [...compatible.incompatible, ...compatible.removed];
    const changed = descriptor && descriptor.revision !== selection.revision;
    const isTela=selection.workflowId==="tela-h3-ref2va";
    const comfy=selection.workflowId==="h3-fast-v1"?comfyH3Presets(fields,compatible.values,preferences.videoFrames.map(o=>Number(o.value))):undefined;
    const performance=isTela?telaPerformance(compatible.values):undefined;
    const telaSize=telaSelectedSize(compatible.values.size);
    const telaMode=compatible.values.mode==="window"?"window":"direct";
    const telaFrame=typeof compatible.values.frames==="number"?compatible.values.frames:243;
    const recommended=telaRecommendedFrames(telaSize,telaMode);
    const radioOptions=(field:WorkflowField)=> {
        const choices=field.key==="frames"?preferredH3Frames(telaFrameChoices(telaSize,telaMode,telaFrame).filter(v=>field.options?.includes(v)),preferences,telaFrame,recommended):field.options??[];
        return choices.map(value=>({
            value,
            label:field.key==="frames"&&typeof value==="number"?value+" 帧（"+(value/24).toFixed(2)+"s）"+(value===recommended?" · 推荐":"")
                :field.key==="mode"?(value==="direct"?"直出":"固定窗口")
                :field.key==="audio"?(({auto:"自动",generate:"重新生成",forced:"保留原音",external:"外部音频",none:"无声"} as Record<string,string>)[String(value)]??String(value))
                :String(value).toUpperCase(),
            warn:field.key==="frames"&&typeof value==="number"&&telaMode==="direct"&&value>telaWindowFrames(telaSize),
        }));
    };
    const orderedFields=comfy?fields.filter(f=>!["width","height","length"].includes(f.key)):isTela?[...fields].filter(f=>f.key!=="size").sort((a,b)=>["size","mode","frames","text","audio","seed"].indexOf(a.key)-["size","mode","frames","text","audio","seed"].indexOf(b.key)):fields;
    const promptHelp = descriptor?.parameters.find(field => field.key === "prompt")?.description;
    const update = (key: string, value?: WorkflowValue) => {
        if(isTela&&value!==undefined&&(key==="size"||key==="mode")){
            onChange({...selection,values:telaProfileSelection(compatible.values,key,value)});
            return;
        }
        const values = { ...selection.values };
        if (value === undefined) delete values[key];
        else values[key] = value;
        onChange({ ...selection, values });
    };

    return <Popover>
        <PopoverTrigger asChild>
            <Button type="button" variant="ghost" className="shrink-0" aria-label="本地工作流参数" title={status}>
                <SlidersHorizontal className="size-4" />参数
            </Button>
        </PopoverTrigger>
        <PopoverContent data-canvas-no-zoom side="top" className="z-[1200] w-72 space-y-2 overflow-y-auto max-h-[min(65dvh,var(--radix-popover-content-available-height))]"
            onPointerDown={event => event.stopPropagation()} onMouseDown={event => event.stopPropagation()} onWheel={event => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">本地工作流参数</span>
                {models.localWorkflows && <Button type="button" variant="ghost" size="icon-sm" aria-label="刷新工作流目录" disabled={query.isFetching} onClick={() => void query.refetch()}>
                    <RefreshCw className="size-4" />
                </Button>}
            </div>
            {status && <p role="status" className="text-xs text-muted-foreground">{status}</p>}
            {changed && <p role="status" className="text-xs text-muted-foreground">工作流版本已更新，请确认参数。</p>}
            {incompatible.length > 0 && <p role="alert" className="text-xs text-destructive">请重设参数 {incompatible.join("、")}</p>}
            {descriptor && (changed || incompatible.length > 0) && <Button type="button" size="sm" variant="outline" onClick={() => {
                const reset = reconcileNativeValues(fields, compatible.values);
                onChange({ ...selection, revision: descriptor.revision, values: reset.values });
            }}>{incompatible.length ? "重设失效参数并确认" : "保留兼容值并确认"}</Button>}
            {descriptor && <div className="space-y-1 border-b border-border pb-2 text-xs text-muted-foreground">
                <p>提示词在节点中编辑{descriptor.parameters.find(field => field.key === "prompt")?.required ? "（必填）" : ""}</p>
                {descriptor.inputs.length ? descriptor.inputs.map(role => <p key={role.role}>
                    {nativeRoleLabel(role)} · {role.min}–{role.max} 个 · {role.min ? "必填" : "可选"}
                </p>) : <p>文件输入无</p>}
            </div>}
            {promptHelp && <p className="text-xs text-muted-foreground">{promptHelp}</p>}
            {performance && <p className="text-xs text-muted-foreground">{performance.summary}{performance.reference?" · "+performance.reference:""}{performance.warning&&<span className="block text-amber-600 dark:text-amber-400">{performance.warning}</span>}</p>}
            {(comfy||isTela&&fields.some(f=>f.key==="size"))&&<H3SizeRadio
                size={comfy?.selectedSize??telaSize}
                options={h3VideoOptions(comfy?.selectedSize??telaSize,preferences,h3SizeValidator(isTela,fields),selection.sizePreference)}
                onChange={(value,sizePreference)=>{
                    if(isTela){
                        const values=telaSizeTier(telaSize)===telaSizeTier(value)
                            ? {...selection.values,size:value}
                            : telaProfileSelection(compatible.values,"size",value);
                        onChange({...selection,values,sizePreference});
                    }else{
                        const [width,height]=value.split("x").map(Number);
                        onChange({...selection,values:{...selection.values,width,height},sizePreference});
                    }
                }}/>}
            {comfy && <WorkflowRadio label="帧数" value={comfy.selectedFrame} options={preferredH3Frames(comfy.frames,preferences,comfy.selectedFrame).map(value=>({value,label:comfyH3FrameLabel(value),warn:false}))} onChange={value=>update("length",value)}/>}
            {orderedFields.map(field => (isTela||comfy)&&field.type==="select"
                ? <WorkflowRadio key={field.key} label={field.key==="frames"?"帧数":field.label??field.key} value={compatible.values[field.key]??field.default} options={isTela?radioOptions(field):(field.options??[]).map(value=>({value,label:String(value),warn:false}))} onChange={value=>update(field.key,value)}/>
                : <WorkflowParameter key={field.key} field={field} value={selection.values[field.key] ?? field.default} onChange={value => update(field.key, value)} />)}
        </PopoverContent>
    </Popover>;
}

function H3SizeRadio({size,options,onChange}:{size:string;options:ReturnType<typeof h3VideoOptions>;onChange:(size:string,preference:H3SizePreference)=>void}){
    const {resolution,ratio,resolve}=options;
    const change=(nextResolution:string,nextRatio:string)=>{
        const next=resolve(nextResolution,nextRatio);
        if(next)onChange(next,{resolution:nextResolution,ratio:nextRatio});
    };
    return <div className="space-y-2">
        <WorkflowRadio label="分辨率" value={resolution} options={options.resolutions.map(o=>({value:o.value,label:o.label,warn:false}))} onChange={value=>change(String(value),ratio)}/>
        <WorkflowRadio label="长宽比" value={ratio} options={options.ratios.map(o=>({value:o.value,label:o.label,warn:false}))} onChange={value=>change(resolution,String(value))}/>
        <p className="text-xs text-muted-foreground">实际输出 · {comfyH3SizeLabel(size)}</p>
    </div>;
}

function WorkflowRadio({label,value,options,onChange}:{label:string;value?:WorkflowValue;options:{value:WorkflowValue;label:string;warn:boolean}[];onChange:(value:WorkflowValue)=>void}){
    const name=useId();
    return <fieldset className="min-w-0 space-y-1 text-xs">
        <legend className="mb-1">{label}</legend>
        <div className="flex flex-wrap gap-x-3 gap-y-1">
            {options.map(option=><label key={String(option.value)} className={"flex cursor-pointer items-center gap-1.5 "+(option.warn?"text-amber-600 dark:text-amber-400":"")}>
                <input type="radio" name={name} value={String(option.value)} checked={value===option.value} onChange={()=>onChange(option.value)} className="accent-current"/>
                <span>{option.label}</span>
            </label>)}
        </div>
    </fieldset>;
}

function WorkflowParameter({ field, value, onChange }: { field: WorkflowField; value?: WorkflowValue; onChange: (value?: WorkflowValue) => void }) {
    const fieldClass = "w-full rounded border border-input bg-background px-2 py-1 text-sm";
    const invalid = value === undefined ? field.required : !validWorkflowValue(field, value);
    const name = field.label ?? field.key;
    const limits = field.type === "number" ? [
        field.min !== undefined ? `最小 ${field.min}` : "",
        field.max !== undefined ? `最大 ${field.max}` : "",
        field.step !== undefined ? `步进 ${field.step}` : "",
    ].filter(Boolean) : [];
    const help = [...limits, field.default !== undefined ? `默认 ${String(field.default)}` : "", field.description].filter(Boolean).join(" · ");
    return <label className="block space-y-1 text-xs">
        <span>{name}{field.required && <span className="ml-1 text-muted-foreground">必填</span>}</span>
        {field.type === "select" ? <select aria-label={name} className={fieldClass} value={field.options?.indexOf(value!) ?? -1}
            onChange={event => onChange(field.options?.[Number(event.target.value)])} aria-invalid={invalid}>
            <option value={-1} disabled>请选择</option>
            {field.options?.map((option, index) => <option value={index} key={index}>{field.key==="frames"&&typeof option==="number"?(option/24).toFixed(2)+"s ("+option+" 帧)":String(option)}</option>)}
        </select> : field.type === "boolean" ? <input aria-label={name} type="checkbox" className="ml-2" checked={value === true} onChange={event => onChange(event.target.checked)} />
            : field.type === "textarea" ? <textarea aria-label={name} className={fieldClass} value={String(value ?? "")} onChange={event => onChange(event.target.value)} aria-invalid={invalid} />
            : <input aria-label={name} className={fieldClass} value={String(value ?? "")} type={field.type} min={field.min} max={field.max} step={field.step ?? "any"}
                onChange={event => onChange(field.type === "number" ? event.target.value === "" ? undefined : event.target.valueAsNumber : event.target.value)}
                aria-invalid={invalid} />}
        {help && <span className="block text-muted-foreground">{help}</span>}
    </label>;
}
