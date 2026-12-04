import {z} from "zod";
import type {PluginStorage} from "@infinite-canvas/plugin-sdk";
export const connectionKey="directorReadConnection";
export const connectionSchema=z.object({endpoint:z.string(),token:z.string().regex(/^[A-Za-z0-9_-]{32,128}$/)}).strict();
export const ownerKey="directorOwnerAuthorization";
const ownerSchema=z.object({endpoint:z.string(),token:z.string().regex(/^[A-Za-z0-9_-]{32,128}$/)}).strict();
/** Local plugin settings only; never return this value from an Agent command. */
export async function savedOwner(storage:PluginStorage):Promise<string|null>{
    const read=connectionSchema.safeParse(await storage.get(connectionKey));
    const owner=ownerSchema.safeParse(await storage.get(ownerKey));
    if(!read.success||!owner.success||read.data.token===owner.data.token)return null;
    try{return localEndpoint(read.data.endpoint)===localEndpoint(owner.data.endpoint)?owner.data.token:null;}catch{return null;}
}
export async function saveOwner(storage:PluginStorage,token:string){
    const read=connectionSchema.parse(await storage.get(connectionKey));
    const owner=ownerSchema.parse({endpoint:localEndpoint(read.endpoint),token:token.trim()});
    if(owner.token===read.token)throw Error("请使用 Owner 令牌，而不是只读令牌");
    await storage.set(ownerKey,owner);
}
export const kind=z.enum(["story","scene","plan","shot","segment","task","attempt","take","batch","blocking"]);
export const listInput=z.object({kind:kind.optional(),history:z.boolean().optional(),offset:z.number().int().min(0).max(100000).optional(),limit:z.number().int().min(1).max(100).optional()}).strict();
export const refInput=z.object({ref:z.string().min(1).max(128),expected:kind.optional()}).strict();
export const inspectInput=refInput.extend({ref:z.string().min(1).max(160)}).strict();
const bindingSchema=z.object({projectId:z.string(),canvasId:z.string(),sceneId:z.string(),storyShortId:z.string().optional(),sceneShortId:z.string().optional()});
export const observation=z.object({binding:bindingSchema,observationOnly:z.literal(true),authorityGranted:z.literal(false)}).passthrough();
export const listOutput=observation.extend({binding:z.object({projectId:z.string(),canvasId:z.string(),sceneId:z.string(),storyShortId:z.string().optional(),sceneShortId:z.string().optional()}),items:z.array(z.object({kind,ref:z.string(),current:z.boolean().optional(),status:z.string().optional(),versionRef:z.string().optional()})),total:z.number().int(),nextOffset:z.number().int().nullable()});
export function localEndpoint(value:string){
    const u=new URL(value.trim());
    if(u.protocol!=="http:"||!["127.0.0.1","localhost","[::1]"].includes(u.hostname)||u.username||u.password||u.pathname!=="/"||u.search||u.hash||!u.port)throw Error("请输入明确的本地 Director 地址");
    return u.origin;
}
export async function readDirector(config:unknown,canvasId:string,route:"list"|"resolve"|"inspect"|"context",input:object,signal:AbortSignal){
    signal.throwIfAborted();
    const {endpoint,token}=connectionSchema.parse(config);
    const res=await fetch(localEndpoint(endpoint)+"/director/read/"+route,{method:"POST",headers:{"content-type":"application/json","x-director-read-token":token},body:JSON.stringify({...input,canvasId}),signal,credentials:"omit",redirect:"error",cache:"no-store"});
    const data=await res.json();
    signal.throwIfAborted();
    if(!res.ok||data.ok!==true)throw Error(data.error==="STORY_NOT_BOUND"?"当前画布未绑定 Story":"Director 读取失败");
    const value=route==="list"?listOutput.parse(data.value):observation.parse(data.value);
    if(value.binding.canvasId!==canvasId)throw Error("Director scope mismatch");
    return value;
}
