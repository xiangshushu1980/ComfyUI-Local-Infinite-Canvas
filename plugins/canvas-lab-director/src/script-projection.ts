import type {CanvasSnapshot,CanvasSessionCapability} from "@infinite-canvas/plugin-sdk";
type Op=Parameters<CanvasSessionCapability["transact"]>[0]["ops"][number];
type Knowledge={
  ref:string;sha256:string;status?:string;sourceHead?:{ref:string;length:number};objectVersions?:Record<string,string>;
  candidate:{
    sourceSha?:string;sourceRef?:string;coverage?:{sourceLength:number;chapters:{range:{start:number;end:number}}[]};
    overall:{story:string;theme:string;arc:string;structure:string;reveal:string};
    chapters:{ref:string;title:string;function?:string;functionRef?:string;scenes:string[]}[];
    scenes:{ref:string;chapter:string;title:string;location:string;seconds?:number;storyTime?:string;eventDuration?:string;narrativeMode?:string;goal?:string;conflict?:string;turn?:string;inState?:string;outState?:string;continuity?:string;functionRef?:string;evidence:{quote:string;start:number;end:number}[]}[];
    events:{ref:string;kind:string;text:string;scene:string;causes:string[];details?:{status:string}}[];
    reveal:{ref:string;kind:string;text:string;scene:string}[];
    gaps:{ref:string;kind:string;text:string}[];
    analysis:{ref:string;kind:string;text:string;document?:{status:string;ref?:string;sha256?:string}}[];
  };
};
export type ScriptKnowledge=Knowledge;
export const scriptProjectionId=(ref:string)=>"war170-script-"+ref;
const key=scriptProjectionId;
export const layoutVersion="right-v2";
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
export type SemanticTerm={kind:"person"|"location"|"time"|"event";text:string};
export function sceneSourceTime(evidence:{quote:string}[]){
 for(const {quote} of evidence){
   const match=/^\s*(?:[-*]\s*)?(?:SC|S)[0-9]+\s+[^\r\n/]+\/([^/\r\n]+)\/\s*\d+(?:\.\d+)?\s*秒[：:]/.exec(quote);
   if(match)return match[1].trim();
 }
 return "";
}
export function scriptSemanticTerms(knowledge:Knowledge,hints:SemanticTerm[]=[]):SemanticTerm[]{
 const k=knowledge.candidate,terms:SemanticTerm[]=[...hints];
 for(const sc of k.scenes){
  for(const loc of [sc.location,...sc.location.split(/[，、,；;]/).map(s=>s.trim())])if(loc)terms.push({kind:"location",text:loc});
  const time=sc.storyTime??sceneSourceTime(sc.evidence);if(time&&time!=="未知")terms.push({kind:"time",text:time});
  if(sc.eventDuration&&sc.eventDuration!=="未知")terms.push({kind:"time",text:sc.eventDuration});
  if(sc.seconds!==undefined)terms.push({kind:"time",text:sc.seconds+" 秒"},{kind:"time",text:sc.seconds+"秒"});
 }
 for(const e of k.events)terms.push({kind:"event",text:e.ref});
 return [...new Map(terms.filter(t=>t.text.trim()&&t.text.length<=100).map(t=>[t.kind+":"+t.text,t])).values()];
}
export function projectScript(snapshot:CanvasSnapshot,sourceNodeId:string,knowledge:Knowledge,scope:PresentationScope="related",latestRef=knowledge.ref,range?:ScriptRange,hints:SemanticTerm[]=[]):Op[]{
    const nodes=new Map(snapshot.nodes.map(n=>[n.id,n]));
    const source=nodes.get(sourceNodeId);if(!source)throw Error("找不到原文节点");
    const k=knowledge.candidate,ops:Op[]=[];
    const sourceRef=k.sourceRef??"S@1";
    const functionLink=(ref:string|undefined,legacy:string|undefined)=>{
        if(!ref)return legacy??"";
        const item=k.analysis.find(a=>a.ref===ref);
        if(item?.document?.status!=="bound"||!item.document.ref)throw Error("专业文档精确绑定缺失");
        return item.text+"\n\n专业正文："+item.document.ref;
    };
    const covered=k.coverage?.chapters.at(-1)?.range.end;
    const headLength=knowledge.sourceHead?.length??k.coverage?.sourceLength;
    const coverageText=k.coverage?"已分析原文范围 0–"+covered+" / "+headLength+(covered!==headLength?" · 尾部未分析":" · 当前源版本已覆盖")+(knowledge.sourceHead&&knowledge.sourceHead.ref!==sourceRef?" · 当前原文 "+knowledge.sourceHead.ref+"（成果绑定 "+sourceRef+"）":""):"";
    const historical=knowledge.ref!==latestRef;
    const validRefs=new Set(["overall",...k.chapters.map(c=>c.ref),...k.scenes.map(s=>s.ref)]);
    const staleNodes=new Set(snapshot.nodes.filter(n=>typeof n.metadata?.war170Projection==="string"&&!validRefs.has(n.metadata.war170Projection)).map(n=>n.id));
    if(staleNodes.size)ops.push({type:"delete_node",ids:[...staleNodes]});
    const semanticTerms=scriptSemanticTerms(knowledge,hints);
    const label=knowledge.status==="disputed"?"争议成果":knowledge.status==="superseded"?"历史成果":"专业分析";
    const legacyGroups=new Set(legacyScriptGroups(snapshot));
    if(legacyGroups.size)ops.push({type:"delete_node",ids:[...legacyGroups]});
    const managed=(n:typeof source)=>typeof n.metadata?.war170Projection==="string";
    const inRange=(ref:unknown)=>ref==="overall"||scope!=="summary"&&(k.chapters.some(c=>c.ref===ref)&&(!range||range.chapters)||k.scenes.some(s=>s.ref===ref&&(!range||range.chapters&&range.expanded.includes(s.chapter))));
    const canRelayout=(n:typeof source)=>managed(n)&&inRange(n.metadata?.war170Projection)&&n.metadata?.scriptLayout!==layoutVersion&&(!n.metadata?.groupId||legacyGroups.has(n.metadata.groupId));
    const occupied=snapshot.nodes.filter(n=>!legacyGroups.has(n.id)&&!staleNodes.has(n.id)&&!canRelayout(n)).map(n=>({id:n.id,x:n.position.x,y:n.position.y,w:n.width,h:n.height}));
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
        if(range&&ref!=="overall"){
            const ch=k.chapters.find(c=>c.ref===ref);
            const sc=k.scenes.find(s=>s.ref===ref);
            if(!range.chapters||sc&&!range.expanded.includes(sc.chapter))return;
            if(!ch&&!sc)return;
        }
        if(ref!=="overall"&&(scope==="summary"||scope==="existing")&&!old)return;
        if(ref!=="overall"&&scope==="summary")return;
        const pos=position(id,old,px,py);if(nodes.has(parent)||placed.has(parent))link(parent,id);
        const objectVersion=knowledge.objectVersions?.[ref==="overall"?"N":ref];
        const functionRef=(k.chapters.find(c=>c.ref===ref)??k.scenes.find(s=>s.ref===ref))?.functionRef;
        const functionDocument=k.analysis.find(a=>a.ref===functionRef)?.document;
        const metadata={scriptFunctionDocument:functionDocument?.status==="bound"?functionDocument.ref??null:null,scriptObjectVersion:objectVersion??null,scriptLayout:layoutVersion,scriptSemanticTerms:semanticTerms,scriptObjectKind:ref==="overall"?"overall":k.chapters.some(c=>c.ref===ref)?"chapter":"scene",scriptChapterRef:k.scenes.find(s=>s.ref===ref)?.chapter??null,businessProjection:"script:"+ref,projectionVersion:knowledge.ref,projectionLatest:latestRef,projectionStatus:"present",projectionOwner:"script",content,scriptDetail:detail,format:"markdown",status:"success" as const,war170Projection:ref,war170Knowledge:knowledge.ref,war170Source:sourceRef,war170KnowledgeSha:knowledge.sha256,war170KnowledgeStatus:knowledge.status??"candidate"};
        if(old){
            if(old.metadata?.war170Projection!==ref)throw Error("投影标识冲突");
            if(old.metadata?.scriptFunctionDocument!==metadata.scriptFunctionDocument||old.metadata?.scriptLayout!==layoutVersion||old.metadata?.scriptObjectVersion!==(objectVersion??null)||JSON.stringify(old.metadata?.scriptSemanticTerms)!==JSON.stringify(semanticTerms)||old.metadata?.businessProjection!==metadata.businessProjection||old.metadata?.projectionStatus!==metadata.projectionStatus||old.metadata?.projectionLatest!==latestRef||old.metadata?.content!==content||old.metadata?.scriptDetail!==detail||old.title!==title||old.metadata?.war170Source!==sourceRef||old.metadata?.war170Knowledge!==knowledge.ref||old.metadata?.war170KnowledgeSha!==knowledge.sha256||old.metadata?.war170KnowledgeStatus!==metadata.war170KnowledgeStatus)ops.push({type:"update_node",id,patch:{title,...(canRelayout(old)?{position:pos}:{})},metadata});
        }else ops.push({type:"add_node",node:{id,type:"multi-format-renderer:document",title,position:pos,width:420,height:350,metadata}});
    }
    const claims=(a:{ref:string;kind:string;text:string;details?:{status:string}}[])=>a.map(e=>"- **"+e.ref+" · "+({occurred:"已发生",reported:"转述",hypothetical:"假设",inferred:"推断",unknown:"未知"}[e.details?.status??""]??({fact:"事实",inference:"推断",candidate:"候选",unknown:"未知"}[e.kind]??e.kind))+"**："+e.text).join("\n");
    card("overall",knowledge.objectVersions?.N?"剧本分析":"剧本分析 · "+knowledge.ref+(historical?" · 历史":" · 最新"),["# 剧本分析成果",knowledge.objectVersions?.N?label:label+" · "+sourceRef+" · "+knowledge.ref+(historical?"（历史）":"（最新）"),sourceRef+" · "+k.chapters.length+" 章 · "+k.scenes.length+" 场 · "+k.events.length+" 个事件",coverageText, "## 主题",k.overall.theme.slice(0,240),"## 故事摘要",k.overall.story.slice(0,500),knowledge.objectVersions?.N?"在工具栏收合或展开；各对象独立保留历史。":"在工具栏收合或展开；选择版本恢复完整分支。" ].join("\n\n"),x,y,[knowledge.objectVersions?.N?"# 叙事总览":"# 叙事总览 · "+knowledge.ref,"## 故事",k.overall.story,"## 主题",k.overall.theme,"## 弧光",k.overall.arc,"## 结构",k.overall.structure,"## 揭示",k.overall.reveal,"## 分析",claims(k.analysis),"## 未知与缺口",claims(k.gaps)].join("\n\n"));
    const overview=placed.get(key("overall"))??{x,y,width:420,height:350};
    const cx=overview.x+overview.width+120;
    let chapterY=overview.y;
    k.chapters.forEach((ch,i)=>{
        const cy=chapterY;
        card(ch.ref,knowledge.objectVersions?.[ch.ref]?ch.title:ch.ref+" · "+ch.title+" · "+knowledge.ref,"# "+ch.title+"\n\n"+functionLink(ch.functionRef,ch.function)+"\n\n"+"**场次：** "+ch.scenes.join(" · "),cx,cy,["# "+ch.title,"## 章节功能",functionLink(ch.functionRef,ch.function),"## 场次目录",...ch.scenes.map(ref=>ref+" · "+(k.scenes.find(s=>s.ref===ref)?.title??"未知"))].join("\n\n"),key("overall"));
        const chapter=placed.get(key(ch.ref))??{x:cx,y:cy,width:420,height:350};
        let sceneY=chapter.y;
        ch.scenes.forEach((ref,j)=>{
            const s=k.scenes.find(v=>v.ref===ref);if(!s)throw Error("场次引用缺失");
            const sceneTime=s.storyTime??sceneSourceTime(s.evidence);
            const header=["**地点：** "+s.location,...(sceneTime?["**时间：** "+sceneTime]:[]),...(s.eventDuration?["**事件持续时间：** "+s.eventDuration]:[]),...(s.seconds!==undefined?["**原有播放时长约束：** "+s.seconds+" 秒"]:[]),...(s.narrativeMode?["**叙事类型：** "+({present:"当前",memory:"回忆",reported:"转述",hypothetical:"假设",unknown:"未知"} as Record<string,string>)[s.narrativeMode]]:[])].join("\n\n");
            card(ref,knowledge.objectVersions?.[ref]?s.title:ref+" · "+s.title+" · "+knowledge.ref,["# "+s.title,header,s.functionRef?functionLink(s.functionRef,undefined):"**转折：** "+(s.turn??"").slice(0,240),"## 关键事件",claims(k.events.filter(e=>e.scene===ref)).slice(0,400),"详情中查看正文与原文依据。"].join("\n\n"),chapter.x+chapter.width+120,sceneY,["# "+s.title,knowledge.objectVersions?.[ref]?header:header+"\n\n"+knowledge.ref,...(s.functionRef?["## 场次功能",functionLink(s.functionRef,undefined)]:["## 目标与冲突",s.goal??"",s.conflict??"","## 转折及状态",s.turn??"",s.inState?"进入："+s.inState:"",s.outState?"离开："+s.outState:"",s.continuity?"承接："+s.continuity:""]),"## 事件与因果",claims(k.events.filter(e=>e.scene===ref)),...k.events.filter(e=>e.scene===ref&&e.causes.length).map(e=>e.ref+" 关联："+e.causes.join("、")),"## 揭示",claims(k.reveal.filter(e=>e.scene===ref)),"## 原文依据 "+sourceRef,...s.evidence.map(a=>"> "+a.quote+"\n\n范围 "+a.start+"–"+a.end)].join("\n\n"),key(ch.ref));
            const scene=placed.get(key(ref));
            sceneY=(scene?.y??sceneY)+(scene?.height??350)+70;
        });
        chapterY=Math.max(chapter.y+chapter.height+70,sceneY);
    });
    const oldEdges=snapshot.connections.filter(e=>!legacyGroups.has(e.fromNodeId)&&!legacyGroups.has(e.toNodeId)&&!staleNodes.has(e.fromNodeId)&&!staleNodes.has(e.toNodeId));
    const stale=oldEdges.filter(e=>e.kind==="business"&&e.id.startsWith(edgePrefix)&&!expectedEdges.has(e.id));
    if(stale.length)ops.push({type:"delete_connections",ids:stale.map(e=>e.id)});
    for(const edge of expectedEdges.values()){
        const old=oldEdges.find(e=>e.id===edge.id);
        if(old&&(old.kind!=="business"||old.fromNodeId!==edge.fromNodeId||old.toNodeId!==edge.toNodeId))throw Error("业务连线标识冲突");
        if(!oldEdges.some(e=>e.kind==="business"&&e.fromNodeId===edge.fromNodeId&&e.toNodeId===edge.toNodeId))ops.push({type:"connect_nodes",connection:edge});
    }
    return ops;
}
