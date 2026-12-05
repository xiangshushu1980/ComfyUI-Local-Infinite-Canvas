import {useEffect,useState} from "react";
import type {PluginContext,PluginMenu,PluginMenuItemContentProps} from "@infinite-canvas/plugin-sdk";
import {Popover,PopoverTrigger,PopoverContent} from "@infinite-canvas/plugin-sdk/ui/popover";
import {Tooltip,TooltipTrigger,TooltipContent} from "@infinite-canvas/plugin-sdk/ui/tooltip";
import {request} from "./operator";
import {scriptPresent} from "./tools";
export type RecycleItem={kind:string;ref:string;deletedAt:number;objectType:string;title:string};
export const recycleEvent="canvas-lab:recycle-changed";
export function RecycleGlyph({name}:{name:"trash"|"restore"|"refresh"}){
 const path={trash:"M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",restore:"M3 12a9 9 0 1 1 3 6.7M3 5v7h7",refresh:"M20 7a9 9 0 0 0-15 3M20 3v4h-4M4 17a9 9 0 0 0 15-3M4 21v-4h4"}[name];
 return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>;
}
export async function changeRecycle(ctx:PluginContext,ref:string,action:"recycle"|"restore",kind:"knowledge-version"|"professional-work"="knowledge-version"){
 const result=await request(ctx,"recycle/change",{kind,ref,action});
 window.dispatchEvent(new CustomEvent(recycleEvent,{detail:{projectId:ctx.scope.projectId}}));
 return result;
}
function RecyclePanel({ctx}:PluginMenuItemContentProps){
 const [open,setOpen]=useState(false),[items,setItems]=useState<RecycleItem[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function refresh(){
  setBusy(true);setError("");
  try{const data=await request(ctx,"recycle/list",{});if(!Array.isArray(data))throw Error("回收站响应不可用");setItems(data);}
  catch(e){setError(e instanceof Error?e.message:"读取回收站失败");}
  finally{setBusy(false);}
 }
 useEffect(()=>{if(!open)return;void refresh();
  const change=(e:Event)=>{if((e as CustomEvent).detail?.projectId===ctx.scope.projectId)void refresh();};
  window.addEventListener(recycleEvent,change);return()=>window.removeEventListener(recycleEvent,change);
 },[open,ctx.scope.projectId]);
 async function restore(item:RecycleItem){
  if(busy)return;setBusy(true);setError("");
  try{await changeRecycle(ctx,item.ref,"restore",item.kind==="professional-work"?"professional-work":"knowledge-version");if(item.kind==="professional-work")await ctx.commands.execute(scriptPresent,{ref:item.ref,mode:"manual"},{scope:ctx.scope,signal:ctx.signal});await refresh();}
  catch(e){setError(e instanceof Error?e.message:"恢复失败");setBusy(false);}
 }
 return <Popover open={open} onOpenChange={setOpen}>
   <Tooltip><TooltipTrigger asChild><PopoverTrigger asChild><button type="button" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10" aria-label="回收站"><RecycleGlyph name="trash"/></button></PopoverTrigger></TooltipTrigger><TooltipContent>回收站</TooltipContent></Tooltip>
   <PopoverContent side="top" align="center" aria-label="回收站" className="w-[340px] max-w-[90vw] p-2" data-canvas-no-zoom data-canvas-shortcuts-ignore onMouseDown={e=>e.stopPropagation()} onPointerDown={e=>e.stopPropagation()}>
    {error?<p role="alert" className="text-xs text-destructive p-2">{error}</p>:null}
    <div className="grid grid-cols-3 gap-2 max-h-[45vh] overflow-y-auto" data-recycle-grid>
      {items.map(item=><Tooltip key={item.kind+":"+item.ref}><TooltipTrigger asChild><button type="button" data-recycle-tile className="aspect-square min-w-0 flex items-center justify-center rounded-lg border bg-muted/20 p-2 text-center text-xs break-all hover:bg-accent hover:border-foreground/30 disabled:opacity-40" aria-label={"恢复 "+item.ref} disabled={busy||!["knowledge-version","professional-work"].includes(item.kind)} onClick={()=>void restore(item)}><span className="line-clamp-3">{item.title} · {item.ref}</span></button></TooltipTrigger><TooltipContent>点击恢复 {item.ref}</TooltipContent></Tooltip>)}
    </div>
    {!items.length&&!error?<p className="text-center py-5 text-xs text-muted-foreground" role="status">{busy?"读取中…":"空"}</p>:null}
   </PopoverContent>
 </Popover>;
}
export const recycleMenu:PluginMenu={id:"canvas-lab-director:recycle",locations:["canvas.toolbar"],transform:({items})=>[...items,{id:"canvas-lab-director:recycle-panel",type:"content",title:"回收站",Content:RecyclePanel}]};
