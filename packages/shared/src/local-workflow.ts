import type { TelaTimingSample } from "./tela-performance.js";
import { z } from "zod";

export const telaWorkflowId = "tela-h3-ref2va";

const identifier=z.string().min(1).max(200);
export const workflowValueSchema=z.union([z.string(),z.number().finite(),z.boolean()]);
export type WorkflowValue=z.infer<typeof workflowValueSchema>;
export const nativeWorkflowSelectionSchema=z.object({
    enabled:z.boolean(),workflowId:identifier,revision:identifier,
    values:z.record(workflowValueSchema),
}).strict();
export type NativeWorkflowSelection=z.infer<typeof nativeWorkflowSelectionSchema>;

export const localWorkflowInputSchema = z.object({
    kind: z.enum(["image", "video", "audio"]),
    role: identifier,
    collection: z.enum(["images", "media"]),
    key: identifier,
}).strict();
export const localWorkflowRequestSchema = z.object({
    workflowId: identifier,
    revision: identifier,
    entryPoint: z.literal("native").optional(),
    parameters: z.record(z.unknown()).default({}),
    inputs: z.array(localWorkflowInputSchema).default([]),
}).strict();
export type LocalWorkflowRequest = z.infer<typeof localWorkflowRequestSchema>;

export const nativeWorkflowRequestSchema = localWorkflowRequestSchema.extend({
    entryPoint: z.literal("native"),
    parameters: z.record(workflowValueSchema),
    inputs: z.array(localWorkflowInputSchema),
});
export type NativeWorkflowRequest = z.infer<typeof nativeWorkflowRequestSchema>;

export type WorkflowField={
    key:string;label?:string;description?:string;type:"number"|"text"|"textarea"|"select"|"boolean";
    default?:WorkflowValue;min?:number;max?:number;step?:number;options?:WorkflowValue[];required?:boolean;
};
export type WorkflowRole={role:string;kind:"image"|"video"|"audio";min:number;max:number;label?:string};
export type NativeWorkflowDescriptor={
    id:string;revision:string;label:string;description:string;
    nativeGeneration?:{enabled:boolean;kind:"image"|"video";label:string};
    parameters:WorkflowField[];inputs:WorkflowRole[];promptFormat?:"h3-ref2va";
    output:{kind:"image"|"video";nodeId:string;field:string};
    loras:string[];startable?:boolean;resourceState:"unknown"|"ready"|"missing";missingResources:string[];configurationError?:string;
};
export type NativeWorkflowCatalog={executionAvailable:boolean;catalog:NativeWorkflowDescriptor[];telaSamples?:TelaTimingSample[]};
export function nativeWorkflowOptions(catalog:NativeWorkflowCatalog|undefined,kind:"image"|"video"){
    return (catalog?.catalog??[]).filter(d=>d.nativeGeneration?.enabled&&d.nativeGeneration.kind===kind&&d.output.kind===kind&&!d.configurationError);
}
export function validWorkflowValue(field:WorkflowField,value:unknown):value is WorkflowValue{
    if(field.options?.length&&!field.options.includes(value as WorkflowValue))return false;
    if(field.type==="number"){
        if(typeof value!=="number"||!Number.isFinite(value)||field.min!==undefined&&value<field.min||field.max!==undefined&&value>field.max)return false;
        const step=(value-(field.min??0))/(field.step??1);
        return field.step===undefined||Math.abs(step-Math.round(step))<=1e-7;
    }
    if(field.type==="boolean")return typeof value==="boolean";
    if(field.type==="select")return !!field.options?.includes(value as WorkflowValue);
    return typeof value==="string"&&(!field.required||!!value);
}
/** Explicit revision migration; never silently discard or replace a supplied value.
 * The caller must display incompatible and removed keys, and only apply a reset
 * after the user acknowledges it. Prompt is native composer state, not duplicated. */
export function reconcileNativeValues(fields:readonly WorkflowField[],previous:Readonly<Record<string,WorkflowValue>>){
    const values:Record<string,WorkflowValue>={}, incompatible:string[]=[],removed:string[]=[];
    for(const field of fields){
        if(field.key==="prompt")continue;
        if(Object.hasOwn(previous,field.key)){
            const v=previous[field.key];
            if(validWorkflowValue(field,v))values[field.key]=v;
            else incompatible.push(field.key);
        }else if(field.default!==undefined&&validWorkflowValue(field,field.default))values[field.key]=field.default;
    }
    for(const key of Object.keys(previous))if(key!=="prompt"&&!fields.some(f=>f.key===key))removed.push(key);
    return {values,incompatible,removed};
}

export const h3PromptSections = ["subject_definitions", "summary", "retention_analysis", "detailed_description", "overall_soundscape", "non_diegetic_music"] as const;
const h3Headings = new RegExp("^(" + h3PromptSections.join("|") + "):\\s*", "gm");

export function h3PromptIssue(prompt: string, referenceCount: number) {
    const headings = [...prompt.matchAll(h3Headings)].map(match => match[1]);
    if (headings.join("|") !== h3PromptSections.join("|")) return "H3 Ref2VA 需要六段式有序提示词";
    const indices = [...prompt.matchAll(/<Picture (\d+)>/g)].map(match => Number(match[1]));
    if (indices.some(index => !Number.isSafeInteger(index) || index < 1 || index > referenceCount)) return "提示词包含越界参考图编号";
    for (let index = 1; index <= referenceCount; index++) {
        if (!indices.includes(index)) return `提示词缺少有序参考图 <Picture ${index}>`;
    }
}

export type LocalWorkflowReading<T> =
    | { state: "available" | "stale"; at: string; value: T }
    | { state: "unavailable" };

export type LocalWorkflowStatus = {
    backend?: "comfy" | "tela";
    service?: "idle" | "starting" | "running" | "unavailable";
    hive?: "free" | "busy" | "unavailable";
    active?: boolean;
    checkedAt: string;
    comfy: "available" | "unavailable" | "disabled";
    queue: LocalWorkflowReading<{ running: number; pending: number }>;
    gpu: LocalWorkflowReading<{ name: string; usedBytes: number; totalBytes: number }>;
    allocator: LocalWorkflowReading<{ usedBytes: number; reservedBytes: number }>;
};
