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
const layoutVersion="right-v1";
const edgePrefix="war170-hierarchy:";
const edgeId=(from:string,to:string)=>edgePrefix+encodeURIComponent(from)+":"+encodeURIComponent(to);
export function legacyScriptGroups(snapshot:CanvasSnapshot){
 return snapshot.nodes.filter(n=>n.type==="group"&&typeof n.metadata?.war170ProjectionGroup==="string"&&n.id===key("group-"+n.metadata.war170ProjectionGroup)&&snapshot.nodes.filter(m=>m.metadata?.groupId===n.id).every(m=>typeof m.metadata?.war170Projection==="string")&&!snapshot.connections.some(e=>e.kind!=="business"&&(e.fromNodeId===n.id||e.toNodeId===n.id))).map(n=>n.id);
}
export type PresentationScope="summary"|"existing"|"related";
export type ScriptRange={chapters:boolean;expanded:string[]};
export function rangeAfterAction(range:ScriptRange,action:{ref:string;action:"expand"|"collapse"},k:Knowledge):ScriptRange{
    if(action.ref==="overall")return action.action==="expand"?{...range,chapters:true}:{chapters:false,expanded:[]};
    if(!k.candidate.chapters.some(c=>c.ref===action.ref))throw Error("章引用不存在");
    return {chapters:true,expanded:action.action==="expand"?[...new Set([...range.expanded,action.ref])]:range.expanded.filter(r=>r!==action.ref)};
}
export function collapsedScriptIds(snapshot:CanvasSnapshot,k:Knowledge,range:ScriptRange){
    return snapshot.nodes.filter(n=>{
        const ref=n.metadata?.war170Projection,group=legacyScriptGroups(snapshot).includes(n.id)?n.metadata?.war170ProjectionGroup:undefined;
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
    const legacyGroups=new Set(legacyScriptGroups(snapshot));
    if(legacyGroups.size)ops.push({type:"delete_node",ids:[...legacyGroups]});
    const managed=(n:typeof source)=>typeof n.metadata?.war170Projection==="string";
    const inRange=(ref:unknown)=>ref==="overall"||scope!=="summary"&&(k.chapters.some(c=>c.ref===ref)&&(!range||range.chapters)||k.scenes.some(s=>s.ref===ref&&(!range||range.chapters&&range.expanded.includes(s.chapter))));
    const canRelayout=(n:typeof source)=>managed(n)&&inRange(n.metadata?.war170Projection)&&n.metadata?.scriptLayout!==layoutVersion&&(!n.metadata?.groupId||legacyGroups.has(n.metadata.groupId));
    const occupied=snapshot.nodes.filter(n=>!legacyGroups.has(n.id)&&!canRelayout(n)).map(n=>({id:n.id,x:n.position.x,y:n.position.y,w:n.width,h:n.height}));
    const placed=new Map<string,{x:number;y:number;width:number;height:number}>();
    const expectedEdges=new Map<string,{id:string;fromNodeId:string;toNodeId:string;kind:"business"}>();
    const link=(from:string,to:string)=>{const id=edgeId(from,to);expectedEdges.set(id,{id,fromNodeId:from,toNodeId:to,kind:"business"});};
    const x=source.position.x+source.width+120,y=source.position.y;
    function position(id:string,old:typeof source|undefined,px:number,py:number){
        const w=old?.width??420,h=old?.height??350;
        if(old&&!canRelayout(old)){placed.set(id,{x:old.position.x,y:old.position.y,width:w,height:h});return old.position;}
        let dest={x:px,y:py};
        // Keep user content and earlier placed siblings intact; move the new card down until free.
        while(true){const collisions=occupied.filter(r=>r.id!==id&&dest.x<r.x+r.w+40&&dest.x+w+40>r.x&&dest.y<r.y+r.h+40&&dest.y+h+40>r.y);
            if(!collisions.length)break;dest={x:dest.x,y:Math.max(...collisions.map(r=>r.y+r.h+70))};}
        occupied.push({id,x:dest.x,y:dest.y,w,h});placed.set(id,{...dest,width:w,height:h});return dest;
    }
    function card(ref:string,title:string,content:string,px:number,py:number,detail=content,parent=sourceNodeId){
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
        const pos=position(id,old,px,py);if(nodes.has(parent)||placed.has(parent))link(parent,id);
        const metadata={scriptLayout:layoutVersion,scriptObjectKind:ref==="overall"?"overall":k.chapters.some(c=>c.ref===ref)?"chapter":"scene",scriptChapterRef:k.scenes.find(s=>s.ref===ref)?.chapter??null,businessProjection:"script:"+ref,projectionVersion:knowledge.ref,projectionLatest:latestRef,projectionStatus:"present",projectionOwner:"script",content,scriptDetail:detail,format:"markdown",status:"success" as const,war170Projection:ref,war170Knowledge:knowledge.ref,war170Source:"S@1",war170KnowledgeSha:knowledge.sha256,war170KnowledgeStatus:knowledge.status??"candidate"};
        if(old){
            if(old.metadata?.war170Projection!==ref)throw Error("投影标识冲突");
            if(old.metadata?.scriptLayout!==layoutVersion||old.metadata?.businessProjection!==metadata.businessProjection||old.metadata?.projectionStatus!==metadata.projectionStatus||old.metadata?.projectionLatest!==latestRef||old.metadata?.content!==content||old.metadata?.scriptDetail!==detail||old.title!==title||old.metadata?.war170Knowledge!==knowledge.ref||old.metadata?.war170KnowledgeSha!==knowledge.sha256||old.metadata?.war170KnowledgeStatus!==metadata.war170KnowledgeStatus)ops.push({type:"update_node",id,patch:{title,...(canRelayout(old)?{position:pos}:{})},metadata});
        }else ops.push({type:"add_node",node:{id,type:"multi-format-renderer:document",title,position:pos,width:420,height:350,metadata}});
    }
    const claims=(a:{ref:string;kind:string;text:string}[])=>a.map(e=>"- "+e.ref+" · "+e.kind+"："+e.text).join("\n");
    card("overall","剧本分析 · "+knowledge.ref+(historical?" · 历史":" · 最新"),["# 剧本分析成果",label+" · 未批准 · S@1 · "+knowledge.ref+(historical?"（历史）":"（最新）"),k.chapters.length+" 章 · "+k.scenes.length+" 场 · "+k.events.length+" 个事件", "## 主题",k.overall.theme.slice(0,240),"## 故事摘要",k.overall.story.slice(0,500),"在工具栏展开章节；选择任意版本可恢复已展开范围。" ].join("\n\n"),x,y,["# 叙事总览 · "+knowledge.ref,"## 故事",k.overall.story,"## 主题",k.overall.theme,"## 弧光",k.overall.arc,"## 结构",k.overall.structure,"## 揭示",k.overall.reveal,"## 分析",claims(k.analysis),"## 未知与缺口",claims(k.gaps)].join("\n\n"));
    const overview=placed.get(key("overall"))??{x,y,width:420,height:350};
    const cx=overview.x+overview.width+120;
    let chapterY=overview.y;
    k.chapters.forEach((ch,i)=>{
        const cy=chapterY;
        card(ch.ref,ch.ref+" · "+ch.title+" · "+knowledge.ref,"# "+ch.title+"\n\n"+ch.function+"\n\n"+ch.scenes.join(" · "),cx,cy,["# "+ch.title,"## 章节功能",ch.function,"## 场次目录",...ch.scenes.map(ref=>ref+" · "+(k.scenes.find(s=>s.ref===ref)?.title??"未知"))].join("\n\n"),key("overall"));
        const chapter=placed.get(key(ch.ref))??{x:cx,y:cy,width:420,height:350};
        let sceneY=chapter.y;
        ch.scenes.forEach((ref,j)=>{
            const s=k.scenes.find(v=>v.ref===ref);if(!s)throw Error("场次引用缺失");
            card(ref,ref+" · "+s.title+" · "+knowledge.ref,["# "+s.title,s.location+" · "+s.seconds+" 秒",s.turn.slice(0,240),"## 关键事件",claims(k.events.filter(e=>e.scene===ref)).slice(0,400),"详情中查看正文与原文依据。"].join("\n\n"),chapter.x+chapter.width+120,sceneY,["# "+s.title,s.location+" · "+s.seconds+" 秒 · "+knowledge.ref+" 未批准","## 目标与冲突",s.goal,s.conflict,"## 转折及状态",s.turn,"进入："+s.inState,"离开："+s.outState,"承接："+s.continuity,"## 事件与因果",claims(k.events.filter(e=>e.scene===ref)),...k.events.filter(e=>e.scene===ref&&e.causes.length).map(e=>e.ref+" 关联："+e.causes.join("、")),"## 揭示",claims(k.reveal.filter(e=>e.scene===ref)),"## 原文依据 S@1",...s.evidence.map(a=>"> "+a.quote+"\n\n范围 "+a.start+"–"+a.end)].join("\n\n"),key(ch.ref));
            const scene=placed.get(key(ref));
            sceneY=(scene?.y??sceneY)+(scene?.height??350)+70;
        });
        chapterY=Math.max(chapter.y+chapter.height+70,sceneY);
    });
    if(scope!=="summary")for(const n of snapshot.nodes){
        const ref=n.metadata?.war170Projection;
        if(typeof ref!=="string"||rendered.has(n.id))continue;
        const content="此对象不在 "+knowledge.ref+" 中。历史数据保留；可切换相应版本。";
        if(n.metadata?.projectionStatus!=="absent"||n.metadata?.projectionVersion!==knowledge.ref||n.metadata?.projectionLatest!==latestRef)
            ops.push({type:"update_node",id:n.id,patch:{title:ref+" · "+knowledge.ref+" · 不适用"},metadata:{businessProjection:"script:"+ref,projectionOwner:"script",projectionVersion:knowledge.ref,projectionLatest:latestRef,projectionStatus:"absent",war170Knowledge:knowledge.ref,war170KnowledgeSha:knowledge.sha256,content,scriptDetail:content}});
    }
    const oldEdges=snapshot.connections.filter(e=>!legacyGroups.has(e.fromNodeId)&&!legacyGroups.has(e.toNodeId));
    const stale=oldEdges.filter(e=>e.kind==="business"&&e.id.startsWith(edgePrefix)&&!expectedEdges.has(e.id));
    if(stale.length)ops.push({type:"delete_connections",ids:stale.map(e=>e.id)});
    for(const edge of expectedEdges.values()){
        const old=oldEdges.find(e=>e.id===edge.id);
        if(old&&(old.kind!=="business"||old.fromNodeId!==edge.fromNodeId||old.toNodeId!==edge.toNodeId))throw Error("业务连线标识冲突");
        if(!oldEdges.some(e=>e.kind==="business"&&e.fromNodeId===edge.fromNodeId&&e.toNodeId===edge.toNodeId))ops.push({type:"connect_nodes",connection:edge});
    }
    return ops;
}
