import {GitCommitHorizontal,GitFork,ArrowUpRight,CircleHelp} from "lucide-react";
import type {ProfessionalAgent} from "@workbench/stores/use-professional-agent-store";
const inheritanceIcons={
    same:{Icon:GitCommitHorizontal,title:"保持：主会话仍与创建时继承的前缀一致",color:"#64748b"},
    advanced:{Icon:ArrowUpRight,title:"新进度：主会话在继承前缀后继续，分支保持独立",color:"#0d9488"},
    edited:{Icon:GitFork,title:"Edit：主会话已切换或改写继承历史，分支保留原历史",color:"#d97706"},
    unknown:{Icon:CircleHelp,title:"继承来源暂不可核对",color:"#64748b"},
};
export function InheritanceIcon({status}:{status?:ProfessionalAgent["inheritanceStatus"]}){
    const {Icon,title,color}=inheritanceIcons[status??"unknown"];
    return <span title={title} aria-label={title} className="inline-flex shrink-0" style={{color}}><Icon className="size-3"/></span>;
}
