import {useEffect,useRef,useState} from "react";
import type {PluginContext,PluginSettings,PluginCanvasSideTab} from "@infinite-canvas/plugin-sdk";
import {connectionKey,connectionSchema,localEndpoint,listOutput,ownerKey,savedOwner,saveOwner} from "./client";
import {list,inspect} from "./tools";
import type {z} from "zod";
import {Operator} from "./operator";
function Connection({ctx}:{ctx:PluginContext}){
    const [endpoint,setEndpoint]=useState(""),[token,setToken]=useState(""),[status,setStatus]=useState("");
    const [owner,setOwner]=useState(""),[configured,setConfigured]=useState(false),[busy,setBusy]=useState(false);
    useEffect(()=>{let active=true;void (async()=>{
        const c=connectionSchema.safeParse(await ctx.storage.get(connectionKey));
        const has=!!await savedOwner(ctx.storage);
        if(active){if(c.success){setEndpoint(c.data.endpoint);setToken(c.data.token);}setConfigured(has);}
    })().catch(()=>{if(active)setStatus("读取本地配置失败");});return()=>{active=false;};},[ctx]);
    async function run(fn:()=>Promise<void>){if(busy)return;setBusy(true);try{await fn();}catch{setStatus("保存失败，请检查本地地址及令牌格式");}finally{setBusy(false);}}
    async function save(){await run(async()=>{const c=connectionSchema.parse({endpoint:localEndpoint(endpoint),token});await ctx.storage.set(connectionKey,c);setConfigured(!!await savedOwner(ctx.storage));setStatus("已保存本地只读连接");});}
    async function authorize(){await run(async()=>{await saveOwner(ctx.storage,owner);setOwner("");setConfigured(!!await savedOwner(ctx.storage));setStatus("本地 Owner 已保存；首次 Process 时由 Director 验证");});}
    async function clear(){await run(async()=>{await ctx.storage.remove(ownerKey);setConfigured(false);setOwner("");setStatus("已清除本地 Owner 授权");});}
    return <div className="space-y-5 text-sm">
        <section className="space-y-2">
            <h3 className="font-medium">本地创作授权</h3>
            <p>{configured?"已保存本地 Owner 授权":"尚未保存本地 Owner 授权"}</p>
            <p className="text-muted-foreground">首次配置后，剧本 Process 无需再次输入令牌。仅保存于当前本地插件配置；不写入画布、聊天或 Agent 工具。保存不代表服务端验证成功。</p>
            <label className="block">Owner 令牌<input aria-label="本地 Owner 令牌" autoComplete="off" className="w-full border rounded p-2" type="password" value={owner} onChange={e=>setOwner(e.target.value)}/></label>
            <div className="flex gap-2"><button className="rounded border px-3 py-1.5" disabled={busy||!owner.trim()} onClick={()=>void authorize()}>保存本地授权</button><button className="rounded border px-3 py-1.5" disabled={busy||!configured} onClick={()=>void clear()}>清除授权</button></div>
        </section>
        <details className="border rounded p-3"><summary>高级：Director 连接</summary>
            <div className="space-y-2 pt-2"><label>Director 地址<input className="w-full border rounded p-1" value={endpoint} onChange={e=>setEndpoint(e.target.value)}/></label><label>只读连接令牌<input className="w-full border rounded p-1" type="password" value={token} onChange={e=>setToken(e.target.value)}/></label><button disabled={busy} onClick={()=>void save()}>保存连接</button></div>
        </details>
        <p role="status">{status}</p>
    </div>;
}
function Story({ctx}:{ctx:PluginContext}){
    const [data,setData]=useState<z.infer<typeof listOutput>|null>(null),[detail,setDetail]=useState<Record<string,unknown>|null>(null),[status,setStatus]=useState("");
    const revision=useRef(0);
    async function refresh(){const seq=++revision.current;setDetail(null);setData(null);try{const value=await ctx.commands.execute(list,{limit:100},{scope:ctx.scope,signal:ctx.signal});if(seq===revision.current&&!ctx.signal.aborted){setData(value);setStatus("");}}catch{if(seq===revision.current&&!ctx.signal.aborted){setData(null);setStatus("当前画布未连接或未绑定 Story");}}}
    useEffect(()=>{void refresh();return()=>{revision.current++;};},[ctx]);
    async function show(ref:string){const seq=++revision.current;setDetail(null);try{const value=await ctx.commands.execute(inspect,{ref},{scope:ctx.scope,signal:ctx.signal});if(seq===revision.current&&!ctx.signal.aborted){setDetail(value);setStatus("");}}catch{if(seq===revision.current&&!ctx.signal.aborted)setStatus("读取对象失败");}}
    const info=detail?.identity as {shortId?:string;kind?:string;current?:boolean;versionShortId?:string;sha256?:string}|undefined;
    const details=detail?.details as {contentSummary?:{purpose?:string;description?:string;seconds?:number};assessments?:{kind:string;verdict:string}[];choices?:{verdict:string;current_choice:number}[]}|undefined;
    const summary=details?.contentSummary;
    return <div className="p-3 space-y-2 text-sm overflow-y-auto h-full"><button onClick={()=>void refresh()}>刷新 Story</button><p role="status">{status}</p>{data&&<><h3 className="font-medium">{data.binding.storyShortId??"Story"} · {data.binding.sceneShortId??"Scene"}</h3>{data.items.map(x=><button className="block text-left" key={x.ref+":"+x.kind} onClick={()=>void show(x.versionRef??x.ref)}>{x.ref} · {x.kind}{x.status?" · "+x.status:""}</button>)}<p>显示 {data.items.length}/{data.total}</p></>}{detail!==null&&<section className="border rounded p-2 space-y-2"><h4 className="font-medium">{info?.versionShortId??info?.shortId??"对象详情"}</h4>{info?.current!==undefined&&<p>{info.current?"当前版本":"历史版本"}</p>}{summary?.purpose&&<p>{summary.purpose}</p>}{summary?.description&&<p>{summary.description}</p>}{summary?.seconds!==undefined&&<p>{summary.seconds} 秒</p>}{details?.assessments?.map((a,i)=><p key={i}>{a.kind} · {a.verdict}</p>)}{details?.choices?.filter(x=>x.current_choice).map((a,i)=><p key={i}>当前选择 · {a.verdict}</p>)}{info?.sha256&&<button title="复制完整 SHA" onClick={()=>void navigator.clipboard.writeText(info.sha256!)}>SHA {info.sha256.slice(0,8)}</button>}</section>}<Operator key={ctx.scope.projectId} ctx={ctx} onChange={()=>void refresh()}/></div>;
}
export const connection:PluginSettings={id:"canvas-lab-director:connection",title:"Director 连接",Content:Connection};
export const storyTab:PluginCanvasSideTab={title:"AI Director",hidden:true,Content:Story};
