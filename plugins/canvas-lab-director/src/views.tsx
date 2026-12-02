import {useEffect,useRef,useState} from "react";
import type {PluginContext,PluginSettings,PluginCanvasSideTab} from "@infinite-canvas/plugin-sdk";
import {connectionKey,connectionSchema,localEndpoint,listOutput} from "./client";
import {list,inspect} from "./tools";
import type {z} from "zod";
import {Operator} from "./operator";
function Connection({ctx}:{ctx:PluginContext}){
    const [endpoint,setEndpoint]=useState(""),[token,setToken]=useState(""),[status,setStatus]=useState("");
    useEffect(()=>{let active=true;void ctx.storage.get(connectionKey).then(v=>{const c=connectionSchema.safeParse(v);if(active&&c.success){setEndpoint(c.data.endpoint);setToken(c.data.token);}});return()=>{active=false;};},[ctx]);
    async function save(){try{const c=connectionSchema.parse({endpoint:localEndpoint(endpoint),token});await ctx.storage.set(connectionKey,c);setStatus("已保存本地只读连接");}catch{setStatus("地址或只读令牌无效");}}
    return <div className="space-y-2"><label>Director 地址<input className="w-full border rounded p-1" value={endpoint} onChange={e=>setEndpoint(e.target.value)}/></label><label>只读连接令牌<input className="w-full border rounded p-1" type="password" value={token} onChange={e=>setToken(e.target.value)}/></label><button onClick={()=>void save()}>保存</button><p role="status">{status}</p></div>;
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
export const storyTab:PluginCanvasSideTab={title:"AI Director",Content:Story};
