import {useState} from "react";
import {BookOpen} from "lucide-react";
import type {PluginMenu,PluginMenuItemContentProps} from "@infinite-canvas/plugin-sdk";
import {Popover,PopoverContent,PopoverTrigger} from "@infinite-canvas/plugin-sdk/ui/popover";
import {Tooltip,TooltipContent,TooltipTrigger} from "@infinite-canvas/plugin-sdk/ui/tooltip";
import {MarkdownReadOnly} from "./markdown";
import {isProfessionalView,professionalHeading} from "./professional";

function ProfessionalDetail({canvas,target,theme}:PluginMenuItemContentProps){
    const [open,setOpen]=useState(false);
    const node=target.location==="canvas.nodeToolbar"?canvas.getNodes().find(n=>n.id===target.nodeId):undefined;
    if(!node||!isProfessionalView(node))return null;
    const m=node.metadata,detail=typeof m?.scriptDetail==="string"?m.scriptDetail:String(m?.content??"");
    return <Popover open={open} onOpenChange={setOpen}>
      <Tooltip><TooltipTrigger asChild><PopoverTrigger asChild><button type="button" aria-label="阅读详情与依据" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"><BookOpen size={16}/></button></PopoverTrigger></TooltipTrigger><TooltipContent>阅读详情与依据</TooltipContent></Tooltip>
      <PopoverContent side="top" align="center" className="p-0" aria-label="节点详情" data-professional-detail={node.id} data-canvas-no-zoom data-canvas-shortcuts-ignore style={{width:"min(540px, 90vw)",maxHeight:"min(68vh, 620px)",display:"flex",flexDirection:"column",background:theme.toolbar.panel,borderColor:theme.toolbar.border,color:theme.node.text}} onMouseDown={e=>e.stopPropagation()} onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}>
        <div className="px-4 py-3 border-b flex items-center gap-2"><BookOpen size={16}/><span className="min-w-0 flex-1 truncate font-semibold" title={node.title}>{professionalHeading(node).title}</span><span className="text-xs opacity-70">{String(m?.projectionVersion??"")} · 只读</span></div>
        <div style={{minHeight:0,flex:"1 1 auto",overflowY:"auto"}}><MarkdownReadOnly node={node} color={theme.node.text} sourceOverride={detail} omitTitle/></div>
      </PopoverContent>
    </Popover>;
}
export const professionalDetailMenu:PluginMenu={
 id:"multi-format-renderer:professional-detail",locations:["canvas.nodeToolbar"],
 transform:({canvas,target,items})=>{
    if(target.location!=="canvas.nodeToolbar")return items;
    const node=canvas.getNodes().find(n=>n.id===target.nodeId);
    if(!node||node.type!=="multi-format-renderer:document"||!isProfessionalView(node))return items;
    return [...items,{id:"multi-format-renderer:professional-detail:"+node.id,type:"content",title:"阅读详情与依据",Content:ProfessionalDetail}];
 }
};
