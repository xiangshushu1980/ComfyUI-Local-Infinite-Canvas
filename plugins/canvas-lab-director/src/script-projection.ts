import type {CanvasSnapshot,CanvasSessionCapability} from "@infinite-canvas/plugin-sdk";
type Op=Parameters<CanvasSessionCapability["transact"]>[0]["ops"][number];
type Knowledge={
  ref:string;sha256:string;status?:string;
  candidate:{
    sourceSha?:string;
    overall:{story:string;theme:string;arc:string;structure:string;reveal:string};
    chapters:{ref:string;title:string;function:string;scenes:string[]}[];
    scenes:{ref:string;chapter:string;title:string;location:string;seconds:number;goal:string;conflict:string;turn:string;inState:string;outState:string;continuity:string;evidence:{quote:string;start:number;end:number}[]}[];
    events:{ref:string;kind:string;text:string;scene:string;causes:string[]}[];
    reveal:{ref:string;kind:string;text:string;scene:string}[];
    gaps:{ref:string;kind:string;text:string}[];
    analysis:{ref:string;kind:string;text:string}[];
  };
};
export type ScriptKnowledge=Knowledge;
export const scriptProjectionId=(ref:string)=>"war170-script-"+ref;
const key=scriptProjectionId;
export type PresentationScope="summary"|"existing"|"related";
export type ScriptRange={chapters:boolean;expanded:string[]};
export function rangeAfterAction(range:ScriptRange,action:{ref:string;action:"expand"|"collapse"},k:Knowledge):ScriptRange{
    if(action.ref==="overall")return action.action==="expand"?{...range,chapters:true}:{chapters:false,expanded:[]};
    if(!k.candidate.chapters.some(c=>c.ref===action.ref))throw Error("章引用不存在");
    return {chapters:true,expanded:action.action==="expand"?[...new Set([...range.expanded,action.ref])]:range.expanded.filter(r=>r!==action.ref)};
}
export function collapsedScriptIds(snapshot:CanvasSnapshot,k:Knowledge,range:ScriptRange){
    return snapshot.nodes.filter(n=>{
        const ref=n.metadata?.war170Projection,group=n.metadata?.war170ProjectionGroup;
        if(!range.chapters)return (typeof ref==="string"&&ref!=="overall")||typeof group==="string";
        const chapter=k.candidate.scenes.find(s=>s.ref===ref)?.chapter??n.metadata?.scriptChapterRef;
        return typeof chapter==="string"&&!range.expanded.includes(chapter)||typeof group==="string"&&!range.expanded.includes(group);
    }).map(n=>n.id);
}
export function projectScript(snapshot:CanvasSnapshot,sourceNodeId:string,knowledge:Knowledge,scope:PresentationScope="related",latestRef=knowledge.ref,range?:ScriptRange):Op[]{
    const nodes=new Map(snapshot.nodes.map(n=>[n.id,n]));
    const source=nodes.get(sourceNodeId);if(!source)throw Error("找不到原文节点");
    const k=knowledge.candidate,ops:Op[]=[];
    const historical=knowledge.ref!==latestRef;
    const rendered=new Set<string>();
    const label=knowledge.status==="disputed"?"争议成果":knowledge.status==="superseded"?"历史成果":"候选";
    const x=Math.max(source.position.x+source.width+100,...snapshot.nodes.filter(n=>!n.id.startsWith("war170-script-")).map(n=>n.position.x+n.width+80));
    const y=source.position.y;
    function card(ref:string,title:string,content:string,dx:number,dy:number,detail=content){
        const id=key(ref),old=nodes.get(id);
        rendered.add(id);
        if(range&&ref!=="overall"){
            const ch=k.chapters.find(c=>c.ref===ref);
            const sc=k.scenes.find(s=>s.ref===ref);
            if(!range.chapters||sc&&!range.expanded.includes(sc.chapter))return;
            if(!ch&&!sc)return;
        }
        if(ref!=="overall"&&(scope==="summary"||scope==="existing")&&!old)return;
        if(ref!=="overall"&&scope==="summary")return;
        const metadata={scriptChapterRef:k.scenes.find(s=>s.ref===ref)?.chapter??null,businessProjection:"script:"+ref,projectionVersion:knowledge.ref,projectionLatest:latestRef,projectionStatus:"present",projectionOwner:"script",content,scriptDetail:detail,format:"markdown",status:"success" as const,war170Projection:ref,war170Knowledge:knowledge.ref,war170Source:"S@1",war170KnowledgeSha:knowledge.sha256,war170KnowledgeStatus:knowledge.status??"candidate"};
        if(old){
            if(old.metadata?.war170Projection!==ref)throw Error("投影标识冲突");
            if(old.metadata?.businessProjection!==metadata.businessProjection||old.metadata?.projectionStatus!==metadata.projectionStatus||old.metadata?.projectionLatest!==latestRef||old.metadata?.content!==content||old.metadata?.scriptDetail!==detail||old.title!==title||old.metadata?.war170Knowledge!==knowledge.ref||old.metadata?.war170KnowledgeSha!==knowledge.sha256||old.metadata?.war170KnowledgeStatus!==metadata.war170KnowledgeStatus)ops.push({type:"update_node",id,patch:{title},metadata});
        }else ops.push({type:"add_node",node:{id,type:"multi-format-renderer:document",title,position:{x:x+dx,y:y+dy},width:420,height:350,metadata}});
    }
    const claims=(a:{ref:string;kind:string;text:string}[])=>a.map(e=>"- "+e.ref+" · "+e.kind+"："+e.text).join("\n");
    card("overall","剧本分析 · "+knowledge.ref+(historical?" · 历史":" · 最新"),["# 剧本分析成果",label+" · 未批准 · S@1 · "+knowledge.ref+(historical?"（历史）":"（最新）"),k.chapters.length+" 章 · "+k.scenes.length+" 场 · "+k.events.length+" 个事件", "## 主题",k.overall.theme.slice(0,240),"## 故事摘要",k.overall.story.slice(0,500),"在工具栏展开章节；选择任意版本可恢复已展开范围。"].join("\n\n"),0,0,["# 叙事总览 · "+knowledge.ref,"## 故事",k.overall.story,"## 主题",k.overall.theme,"## 弧光",k.overall.arc,"## 结构",k.overall.structure,"## 揭示",k.overall.reveal,"## 分析",claims(k.analysis),"## 未知与缺口",claims(k.gaps)].join("\n\n"));
    k.chapters.forEach((ch,i)=>{
        const cx=520+i*540;
        card(ch.ref,ch.ref+" · "+ch.title+" · "+knowledge.ref,"# "+ch.title+"\n\n"+ch.function+"\n\n"+ch.scenes.join(" · "),cx,0,["# "+ch.title,"## 章节功能",ch.function,"## 场次目录",...ch.scenes.map(ref=>ref+" · "+(k.scenes.find(s=>s.ref===ref)?.title??"未知"))].join("\n\n"));
        ch.scenes.forEach((ref,j)=>{
            const s=k.scenes.find(v=>v.ref===ref);if(!s)throw Error("场次引用缺失");
            card(ref,ref+" · "+s.title+" · "+knowledge.ref,["# "+s.title,s.location+" · "+s.seconds+" 秒",s.turn.slice(0,240),"## 关键事件",claims(k.events.filter(e=>e.scene===ref)).slice(0,400),"详情中查看正文与原文依据。"].join("\n\n"),cx,410+j*410,["# "+s.title,s.location+" · "+s.seconds+" 秒 · "+knowledge.ref+" 未批准","## 目标与冲突",s.goal,s.conflict,"## 转折及状态",s.turn,"进入："+s.inState,"离开："+s.outState,"承接："+s.continuity,"## 事件与因果",claims(k.events.filter(e=>e.scene===ref)),...k.events.filter(e=>e.scene===ref&&e.causes.length).map(e=>e.ref+" 关联："+e.causes.join("、")),"## 揭示",claims(k.reveal.filter(e=>e.scene===ref)),"## 原文依据 S@1",...s.evidence.map(a=>"> "+a.quote+"\n\n范围 "+a.start+"–"+a.end)].join("\n\n"));
        });
        const group=key("group-"+ch.ref),existingGroup=nodes.get(group);
        if(scope!=="related"||range&&(!range.chapters||!range.expanded.includes(ch.ref)))return;
        const members=[key(ch.ref),...ch.scenes.map(key)].filter(id=>!nodes.get(id)?.metadata?.groupId||nodes.get(id)?.metadata?.groupId===group);
        if(existingGroup&&(existingGroup.type!=="group"||(existingGroup.metadata?.war170ProjectionGroup!==ch.ref&&!snapshot.nodes.some(n=>n.metadata?.groupId===group&&n.metadata?.war170Projection===ch.ref))))throw Error("分组标识冲突");
        if(!existingGroup&&members.length>=2){
            ops.push({type:"group_nodes",ids:members,id:group,title:ch.ref+" · "+ch.title});
            ops.push({type:"update_node",id:group,metadata:{war170ProjectionGroup:ch.ref}});
        }else if(existingGroup&&members.some(id=>nodes.get(id)?.metadata?.groupId!==group)){
            const existing=snapshot.nodes.filter(n=>n.metadata?.groupId===group).map(n=>n.id);
            ops.push({type:"set_group_members",groupId:group,nodeIds:[...new Set([...existing,...members])]});
        }
    });
    if(scope!=="summary")for(const n of snapshot.nodes){
        const ref=n.metadata?.war170Projection;
        if(typeof ref!=="string"||rendered.has(n.id))continue;
        const content="此对象不在 "+knowledge.ref+" 中。历史数据保留；可切换相应版本。";
        if(n.metadata?.projectionStatus!=="absent"||n.metadata?.projectionVersion!==knowledge.ref||n.metadata?.projectionLatest!==latestRef)
            ops.push({type:"update_node",id:n.id,patch:{title:ref+" · "+knowledge.ref+" · 不适用"},metadata:{businessProjection:"script:"+ref,projectionOwner:"script",projectionVersion:knowledge.ref,projectionLatest:latestRef,projectionStatus:"absent",war170Knowledge:knowledge.ref,war170KnowledgeSha:knowledge.sha256,content,scriptDetail:content}});
    }
    return ops;
}
